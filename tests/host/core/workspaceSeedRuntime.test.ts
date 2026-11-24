import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { ProcessRunner } from "../../../packages/host/core/src/runner.js";
import type { StreamingCommandRunner } from "../../../packages/host/core/src/types.js";
import { ContainerWorkspaceRuntime } from "../../../packages/host/core/src/workspace/runtime.js";
import { workspaceRecord } from "../../support/workspaceFixture.js";

it("seeds a real checkout archive when global temporary storage is unavailable", async () => {
  const staging = await mkdtemp(join(tmpdir(), "dim-workspace-seed-test-"));
  try {
    const checkout = join(staging, "checkout"), guest = join(staging, "guest");
    await mkdir(checkout);
    await mkdir(guest);
    const payload = Buffer.from([0, 22, 127, 255]);
    await writeFile(join(checkout, "source.bin"), payload);
    vi.stubEnv("TMPDIR", join(staging, "unavailable"));
    const process = new ProcessRunner();
    const runner: StreamingCommandRunner = {
      run(command, args, options) {
        if (command === "tar") return process.run(command, args, options);
        return Promise.resolve({ command, args, exitCode: 0, stdout: "", stderr: "" });
      },
      runStreaming(_command, _args, options) {
        return process.runStreaming("tar", ["--extract", "--file", "-", "--directory", guest], options);
      }
    };
    class OwnedContainer extends ContainerWorkspaceRuntime {
      override async inspect() { return { id: "exact-fixture-container", running: true }; }
    }
    await new OwnedContainer(runner).seed(workspaceRecord(), checkout);
    expect(await readFile(join(guest, "source.bin"))).toEqual(payload);
    expect((await readdir(staging)).sort()).toEqual(["checkout", "guest"]);
  } finally {
    vi.unstubAllEnvs();
    await rm(staging, { recursive: true, force: true });
  }
});
