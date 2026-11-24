import { createHash } from "node:crypto";
import { readFile, stat, statfs } from "node:fs/promises";

/** An observation, not a budget or capacity claim. Unsupported means there is no trusted metric source. */
export type WorkspaceRuntimeUsage = {
  readonly status: "available";
  /** Host UTC timestamp of the observation, in ISO 8601 format. */
  readonly observedAt: string;
  /** Opaque counter origin. Derive CPU rates only within the same origin and increasing observation time, with a nondecreasing counter. */
  readonly runtimeGeneration: string;
  /** Cumulative CPU time in exact decimal nanoseconds. Includes descendants within the owned scope. */
  readonly cpuTimeNanoseconds: string | null;
  /** Current charged memory in exact decimal bytes. Includes descendant charges and cache, not just resident process memory. */
  readonly memoryBytes: string | null;
} | { readonly status: "missing" | "stopped" | "unsupported" | "unavailable" };

export type WorkspaceUsage = WorkspaceRuntimeUsage & { readonly workspaceId: string; readonly runtime: string };

/** Only supplied by the runtime adapter after its normal Docker ownership checks. */
export interface OwnedContainerUsageInspection {
  readonly Id: string;
  readonly State: { readonly Running: boolean; readonly Pid?: unknown; readonly StartedAt?: unknown };
}

const cgroupRoot = "/sys/fs/cgroup";
const cgroup2Magic = 0x63677270;

export async function measureContainerWorkspaceUsage(
  inspectOwned: () => Promise<OwnedContainerUsageInspection | undefined>
): Promise<WorkspaceRuntimeUsage> {
  const before = await inspectOwned();
  if (before === undefined) return { status: "missing" };
  const { Id: id, State: { Running: running, Pid: pid, StartedAt: startedAt } } = before;
  if (!running) return { status: "stopped" };
  if (!/^[0-9a-f]{64}$/.test(id) || typeof pid !== "number" || !Number.isSafeInteger(pid) || pid < 1
    || typeof startedAt !== "string" || !(Date.parse(startedAt) > 0)) return { status: "unavailable" };

  // Docker supplies the init PID, but the number may be from another host or
  // PID namespace. Require membership in the stock Moby scope for the full ID.
  // The init process can be in a subgroup; read the Docker root, not that leaf.
  const procFile = `/proc/${pid}/cgroup`;
  const membership = await hostText(procFile);
  if (membership === undefined) return { status: "unavailable" };
  const member = /^0::(\/[^\n]*)$/m.exec(membership)?.[1];
  const systemd = `/system.slice/docker-${id}.scope`, cgroupfs = `/docker/${id}`;
  const root = member === systemd || member?.startsWith(`${systemd}/`) ? systemd
    : member === cgroupfs || member?.startsWith(`${cgroupfs}/`) ? cgroupfs : undefined;
  if (root === undefined) return { status: "unsupported" };
  const filesystem = await statfs(cgroupRoot).catch(() => undefined);
  if (filesystem === undefined) return { status: "unavailable" };
  if (filesystem.type !== cgroup2Magic) return { status: "unsupported" };

  // Use fixed kernel cgroupfs paths, not the process-controlled suffix. A
  // cgroup2 filesystem has no symlinks, and this code never accesses guest FS.
  const group = `${cgroupRoot}${root}`;
  const identity = await groupIdentity(group);
  if (identity === undefined) return { status: "unavailable" };
  const observedAt = new Date().toISOString();
  const [cpu, memory] = await Promise.all([hostText(`${group}/cpu.stat`), hostText(`${group}/memory.current`)]);
  const usageUsec = /^usage_usec[ \t]+([0-9]+)$/m.exec(cpu ?? "")?.[1];
  const cpuTimeNanoseconds = usageUsec === undefined ? null : (BigInt(usageUsec) * 1000n).toString();
  const current = memory?.trim();
  const memoryBytes = current !== undefined && /^[0-9]+$/.test(current) ? BigInt(current).toString() : null;
  if (cpuTimeNanoseconds === null && memoryBytes === null) return { status: "unavailable" };

  const [after, nextMembership, nextIdentity] = await Promise.all([inspectOwned(), hostText(procFile), groupIdentity(group)]);
  if (after === undefined) return { status: "missing" };
  if (!after.State.Running) return { status: "stopped" };
  if (after.Id !== id || after.State.Pid !== pid || after.State.StartedAt !== startedAt
    || nextMembership !== membership || nextIdentity !== identity) return { status: "unavailable" };

  const runtimeGeneration = createHash("sha256").update(`${id}\0${startedAt}\0${identity}`).digest("hex");
  return { status: "available", observedAt, runtimeGeneration, cpuTimeNanoseconds, memoryBytes };
}

function hostText(file: string): Promise<string | undefined> {
  return readFile(file, "utf8").catch(() => undefined);
}

async function groupIdentity(group: string): Promise<string | undefined> {
  const metadata = await stat(group, { bigint: true }).catch(() => undefined);
  return metadata?.isDirectory() ? `${metadata.dev}:${metadata.ino}` : undefined;
}
