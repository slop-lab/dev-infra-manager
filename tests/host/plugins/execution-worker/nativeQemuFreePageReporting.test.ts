import { execFile } from "node:child_process";
import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";

// Opt in with the local ID of a fresh, reviewed ordinary runner image. The
// smoke runs offline; the pinned Ubuntu job image must already be cached.
const runner = process.env.DIM_TEST_NATIVE_QEMU_RUNNER_IMAGE;
const jobImage = "ubuntu@sha256:561618e2c15bf2397621dd04f96926663a3b5616c189cf7e38db7e82f5c538ea";
const exec = promisify(execFile);
const docker = (args: string[]) => exec("docker", args, { timeout: 20_000, maxBuffer: 256 * 1024 });

it.runIf(runner !== undefined)("negotiates free-page reporting and executes a job in the bounded ordinary KVM runner", { timeout: 150_000 }, async () => {
  const uid = process.getuid?.(), gid = process.getgid?.(), kvm = await stat("/dev/kvm");
  if (!runner || !/^sha256:[0-9a-f]{64}$/.test(runner) || !uid || gid === undefined || !kvm.isCharacterDevice()) {
    throw new Error("a local runner image ID, non-root user and real /dev/kvm are required");
  }
  const root = await mkdtemp(join(tmpdir(), "dim-native-qemu-reporting-"));
  const job = join(root, "job"), workspace = join(root, "workspace");
  const containers: string[] = [];
  const create = async (args: string[]) => {
    const id = (await docker(["create", "--pull=never", "--network", "none", ...args])).stdout.trim();
    if (!/^[0-9a-f]{64}$/.test(id)) throw new Error("invalid Docker fixture container id");
    containers.push(id);
    return id;
  };
  try {
    await mkdir(job); await mkdir(workspace);
    for (const [file, contents] of Object.entries({
      "descriptor.json": "{}",
      "working-directory": "/workspace",
      "config-targets": "",
      "job-environment": "",
      script: `set -eu
[[ $(cat /sys/fs/cgroup/dim-job/pids.max) == 32 ]]
features=(/sys/bus/virtio/drivers/virtio_balloon/virtio*/features)
[[ \${#features[@]} -eq 1 ]]
bits=$(cat "\${features[0]}")
[[ \${bits:5:1} == 1 ]]
printf 'candidate retained\\n' > /workspace/result
`
    })) await writeFile(join(job, file), contents, { mode: 0o444 });
    const rootfs = join(job, "rootfs.tar");
    await docker(["export", "--output", rootfs, await create([jobImage])]);
    await chmod(rootfs, 0o444);
    const vm = await create(["--read-only", "--init", "--user", `${uid}:${gid}`, "--group-add", String(kvm.gid),
      "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--device", "/dev/kvm:/dev/kvm", "--cpus", "1",
      "--memory", "805306368", "--pids-limit", "32", "--oom-score-adj", "500", "--tmpfs", "/tmp:rw,noexec,nosuid,nodev,size=16m",
      "--mount", `type=bind,src=${job},dst=/run/dim/job,readonly`, "--mount", `type=bind,src=${workspace},dst=/run/dim/workspace`,
      runner, "/usr/local/bin/dim-native-qemu-run", "/run/dim/job/descriptor.json", "/run/dim/job/script", "/run/dim/workspace",
      jobImage, "1", "536870912", "32"]);
    await docker(["start", vm]);
    const status = (await docker(["wait", vm])).stdout.trim();
    const { stdout, stderr } = await docker(["logs", vm]);
    expect(status, stdout + stderr).toBe("0");
    expect(stdout).toMatch(/^native QEMU free-page reporting: negotiated\r?$/m);
    expect(await readFile(join(workspace, "result"), "utf8")).toBe("candidate retained\n");
  } finally {
    await Promise.all(containers.map(id => docker(["rm", "--force", id])));
    await rm(root, { recursive: true, force: true });
  }
});
