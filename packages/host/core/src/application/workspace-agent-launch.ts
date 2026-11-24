import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";

export async function workspaceAgentCommand(workspaceId: string, script: string, file: string): Promise<{ executable: string; args: string[] }> {
  const args = [...process.execArgv, script, file];
  const uid = process.getuid?.();
  if (process.platform !== "linux" || uid === undefined) return { executable: process.execPath, args };
  const cgroups = await readFile("/proc/self/cgroup", "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return "";
    throw error;
  });
  const prefix = `/user.slice/user-${uid}.slice/`;
  const managed = cgroups.split("\n").some((line) => {
    const group = /^(?:0::|\d+:name=systemd:)(\/.*)$/.exec(line)?.[1];
    if (!group?.startsWith(prefix)) return false;
    const unit = group.slice(prefix.length).split("/", 1)[0];
    return unit === `user@${uid}.service` || /^session-[^.]+\.scope$/.test(unit ?? "");
  });
  if (!managed) return { executable: process.execPath, args };
  // setsid does not leave the caller's cgroup. A transient scope keeps the
  // caller's descriptors and environment without passing either to the manager.
  const literalArguments = [process.execPath, ...args];
  const noExpansion = literalArguments.some((argument) => argument.includes("$")) ? ["--expand-environment=no"] : [];
  return { executable: "systemd-run", args: ["--user", "--scope", "--quiet", "--collect", ...noExpansion,
    `--unit=dim-workspace-agent-${workspaceId}-${randomBytes(8).toString("hex")}`, "--", ...literalArguments] };
}
