import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type * as Fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { composeWorkspaceRuntime } from "../../../packages/host/core/src/application/host-plugins.js";
import type { StreamingCommandRunner } from "../../../packages/host/core/src/types.js";
import { workspaceRuntimeResources } from "../../../packages/host/core/src/workspace/runtimeResources.js";
import { WorkspaceService } from "../../../packages/host/core/src/workspace/service.js";
import { WorkspaceStore } from "../../../packages/host/core/src/workspace/store.js";
import { workspaceRecord } from "../../support/workspaceFixture.js";

const host = vi.hoisted(() => ({ text: vi.fn(), metadata: vi.fn(), filesystem: vi.fn() }));
vi.mock("node:fs/promises", async (original) => {
  const fs = await original<typeof Fs>();
  return {
    ...fs,
    readFile: (...args: Parameters<typeof fs.readFile>) => typeof args[0] === "string"
      && (args[0].startsWith("/sys/fs/cgroup/") || /^\/proc\/\d+\/cgroup$/.test(args[0])) ? host.text(args[0]) : fs.readFile(...args),
    stat: (...args: Parameters<typeof fs.stat>) => typeof args[0] === "string" && args[0].startsWith("/sys/fs/cgroup/")
      ? host.metadata(args[0]) : fs.stat(...args),
    statfs: (...args: Parameters<typeof fs.statfs>) => args[0] === "/sys/fs/cgroup" ? host.filesystem() : fs.statfs(...args)
  };
});

const id = "a".repeat(64), pid = 12345;
const systemd = `/system.slice/docker-${id}.scope`, cgroupfs = `/docker/${id}`;
const roots: string[] = [];
beforeEach(() => {
  vi.resetAllMocks();
  host.metadata.mockResolvedValue({ dev: 1n, ino: 2n, isDirectory: () => true });
  host.filesystem.mockResolvedValue({ type: 0x63677270 });
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function fixture(runtime = "container") {
  const root = await mkdtemp(path.join(tmpdir(), "dim-usage-"));
  roots.push(root);
  vi.stubEnv("DIM_PLUGIN_HOME", root);
  const store = new WorkspaceStore(root);
  const record = workspaceRecord("usage-fixture", { runtime });
  await store.write(record);
  const resources = workspaceRuntimeResources(record);
  const container = {
    Id: id,
    Config: { Image: record.image, Labels: { "dim.managed": "true", "dim.workspace-id": record.id, "dim.resource": "container", "dim.workspace-schema": "10" } },
    HostConfig: { Runtime: "sysbox-runc", Privileged: false, OomScoreAdj: 500, NetworkMode: resources.network },
    State: { Running: true, Pid: pid, StartedAt: "2026-10-18T10:35:00.000000001Z" },
    Mounts: ([["home", "/home/dim"], ["checkout", "/workspace"], ["docker", "/var/lib/docker"], ["tmp", "/mnt/dim-tmp"]] as const)
      .map(([role, Destination]) => ({ Type: "volume", RW: true, Destination, Name: resources[role] }))
  };
  const inspect = vi.fn<() => typeof container | undefined>(() => container);
  const runner = {
    async run(command, args) {
      expect(command).toBe("docker");
      expect(args).toEqual(["container", "inspect", resources.container, "--format", "{{json .}}"]);
      const value = inspect();
      return { command, args, stdout: value === undefined ? "" : JSON.stringify(value), stderr: value === undefined ? "No such container" : "", exitCode: value === undefined ? 1 : 0 };
    },
    async runStreaming() { throw new Error("usage must not execute anything in the guest"); }
  } satisfies StreamingCommandRunner;
  const composition = composeWorkspaceRuntime({ runner, cleanupRunner: runner, stateRoot: root });
  const service = new WorkspaceService(store, composition.runtime, async () => { throw new Error("usage must not acquire a source"); });
  return { root, record, container, inspect, usage: () => service.usage(record.name, record.id), service };
}

function cgroup(membership: string, files: Readonly<Record<string, string>>) {
  host.text.mockImplementation(async (file: string) => {
    if (file === `/proc/${pid}/cgroup`) return membership;
    const value = files[file];
    if (value === undefined) throw Object.assign(new Error("not found"), { code: "ENOENT" });
    return value;
  });
}

it.each([systemd, cgroupfs])("samples the owned cgroup root, not just the init process or its leaf under %s", async (group) => {
  const f = await fixture();
  const root = `/sys/fs/cgroup${group}`;
  cgroup(`0::${group}/init.scope\n`, {
    [`${root}/cpu.stat`]: "user_usec 123\nusage_usec 9007199254740993\n",
    [`${root}/memory.current`]: "0\n"
  });
  const sample = await f.usage();
  expect(sample).toEqual({ status: "available", workspaceId: f.record.id, runtime: "container", observedAt: expect.any(String),
    runtimeGeneration: expect.stringMatching(/^[0-9a-f]{64}$/), cpuTimeNanoseconds: "9007199254740993000", memoryBytes: "0" });
  expect(host.text.mock.calls.map(([file]) => file)).toEqual([`/proc/${pid}/cgroup`, `${root}/cpu.stat`, `${root}/memory.current`, `/proc/${pid}/cgroup`]);
  f.container.State.StartedAt = "2026-10-18T10:35:00.000000002Z";
  if (sample.status !== "available") throw new Error("first usage sample was not available");
  const next = await f.usage();
  expect(next).toMatchObject({ status: "available", runtimeGeneration: expect.stringMatching(/^[0-9a-f]{64}$/) });
  expect(next).not.toHaveProperty("runtimeGeneration", sample.runtimeGeneration);
});

it("keeps each missing counter distinct from zero", async () => {
  const f = await fixture();
  cgroup(`0::${systemd}\n`, { [`/sys/fs/cgroup${systemd}/cpu.stat`]: "usage_usec 0\n" });
  await expect(f.usage()).resolves.toMatchObject({ status: "available", cpuTimeNanoseconds: "0", memoryBytes: null });
  cgroup(`0::${systemd}\n`, { [`/sys/fs/cgroup${systemd}/memory.current`]: "16384\n" });
  await expect(f.usage()).resolves.toMatchObject({ status: "available", cpuTimeNanoseconds: null, memoryBytes: "16384" });
  cgroup(`0::${systemd}\n`, {});
  await expect(f.usage()).resolves.toMatchObject({ status: "unavailable" });
});

it("does not substitute an unrelated or unsupported cgroup, or sample a stopped or missing runtime", async () => {
  const f = await fixture();
  for (const membership of [`0::/system.slice/docker-other.scope/docker-${id}.scope\n`, `4:cpu:/docker/${id}\n`]) {
    cgroup(membership, {});
    await expect(f.usage()).resolves.toMatchObject({ status: "unsupported" });
  }
  expect(host.metadata).not.toHaveBeenCalled();
  host.text.mockClear();
  f.container.State.Running = false;
  await expect(f.usage()).resolves.toMatchObject({ status: "stopped" });
  f.inspect.mockReturnValueOnce(undefined);
  await expect(f.usage()).resolves.toMatchObject({ status: "missing" });
  expect(host.text).not.toHaveBeenCalled();
});

it("checks the expected workspace and runtime ownership before accessing host metrics", async () => {
  const f = await fixture();
  await expect(f.service.usage(f.record.name, "different-identity")).rejects.toThrow(/identity changed/);
  expect(f.inspect).not.toHaveBeenCalled();
  f.container.Config.Labels["dim.workspace-id"] = "not-the-workspace";
  await expect(f.usage()).rejects.toThrow(/ownership conflicts/);
  expect(host.text).not.toHaveBeenCalled();
});

it("discards measurements across a runtime restart or cgroup replacement", async () => {
  const f = await fixture();
  cgroup(`0::${systemd}\n`, { [`/sys/fs/cgroup${systemd}/cpu.stat`]: "usage_usec 10000\n" });
  f.inspect.mockReturnValueOnce(f.container).mockReturnValueOnce({ ...f.container,
    State: { ...f.container.State, StartedAt: "2026-10-18T10:35:00.000000002Z" } });
  await expect(f.usage()).resolves.toMatchObject({ status: "unavailable" });
  host.metadata.mockResolvedValueOnce({ dev: 1n, ino: 3n, isDirectory: () => true });
  await expect(f.usage()).resolves.toMatchObject({ status: "unavailable" });
});

it("delegates only to the chosen host runtime and reports when it has no usage capability", async () => {
  const f = await fixture("example-vm");
  const unmeasured = path.join(f.root, "unmeasured.mjs"), measured = path.join(f.root, "measured.mjs");
  await writeFile(unmeasured, `export const hostPlugin={name:'unmeasured',runtime:{name:'example-vm',create:()=>({inspect:()=>{throw new Error('no usage capability')}})}};`);
  await writeFile(measured, `export const hostPlugin={name:'measured',runtime:{name:'example-measured',create:()=>({usage:(record)=>{
    if (record.runtime!=='example-measured') throw new Error('wrong runtime');
    return {status:'stopped'};
  }})}};`);
  await writeFile(path.join(f.root, "plugins.json"), JSON.stringify({ schemaVersion: 1, plugins: [unmeasured, measured] }));
  const other = workspaceRecord("other-fixture", { runtime: "example-measured" });
  await f.service.store.write(other);
  await expect(f.usage()).resolves.toEqual({ status: "unsupported", workspaceId: f.record.id, runtime: "example-vm" });
  await expect(f.service.usage(other.name, other.id)).resolves.toEqual({ status: "stopped", workspaceId: other.id, runtime: other.runtime });
  expect(f.inspect).not.toHaveBeenCalled();
  expect(host.text).not.toHaveBeenCalled();
});
