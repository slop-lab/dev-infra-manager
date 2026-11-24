import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { openDisposableGit } from "../../../../packages/host/plugins/execution-worker/src/nativeGitCandidateProcess.js";
import type { DisposableGit } from "../../../../packages/host/plugins/execution-worker/src/nativeGitCandidateProcess.js";

const roots: string[] = [];
const sessions: DisposableGit[] = [];
const signal = new AbortController().signal;
const objectId = "a".repeat(40);
const secondId = "b".repeat(40);

afterEach(async () => {
  await Promise.all(sessions.splice(0).map((git) => git.close()));
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), "dim-git-batch-"));
  roots.push(root);
  const temporaryRoot = join(root, "reader");
  await mkdir(temporaryRoot, { mode: 0o700 });
  return { root, temporaryRoot };
}

it("ignores Git replace refs and does not dereference a tag to a blob", async () => {
  const { root, temporaryRoot } = await createFixture();
  const git = await openDisposableGit({ executable: "/usr/bin/git", temporaryRoot, objectFormat: "sha1",
    username: "unused", password: "unused", timeoutMilliseconds: 5_000 }, signal);
  sessions.push(git);
  const binary = Buffer.allocUnsafe(192 * 1024);
  for (let index = 0; index < binary.length; index++) binary[index] = index & 0xff;
  const original = join(root, "original"), replacement = join(root, "replacement"), tag = join(root, "tag");
  await writeFile(original, binary);
  await writeFile(replacement, "replacement\n");
  const hash = async (path: string, type: string) => (await git.run([
    "--git-dir", git.repository, "hash-object", "-w", "-t", type, path
  ], 128, signal)).toString().trim();
  const rawId = await hash(original, "blob"), replacementId = await hash(replacement, "blob");
  await git.run(["--git-dir", git.repository, "update-ref", `refs/replace/${rawId}`, replacementId], 128, signal);
  await writeFile(tag, `object ${rawId}\ntype blob\ntag test\ntagger Test <test@example.invalid> 1 +0000\n\nannotation\n`);
  const tagId = await hash(tag, "tag");

  await expect(git.readObject("blob", tagId, binary.length, signal)).resolves.toBe("wrong-type");
  await expect(git.readObject("blob", objectId, binary.length, signal)).resolves.toBe("missing");
  await expect(git.readObject("blob", rawId, binary.length - 1, signal)).resolves.toBe("byte-limit");
  await expect(git.readObject("blob", rawId, binary.length, signal)).resolves.toEqual(binary);
});

it("rejects oversized responses before requesting contents and keeps valid reads framed", async () => {
  const fixture = await scriptedGit("valid");
  await expect(fixture.git.readObject("blob", objectId, 2, signal)).resolves.toBe("byte-limit");
  await expect(fixture.git.readObject("blob", `${objectId.slice(1)}\n`, 10, signal)).rejects.toThrow("identifier is invalid");
  const [binary, empty] = await Promise.all([
    fixture.git.readObject("blob", objectId, 3, signal), fixture.git.readObject("blob", secondId, 0, signal)
  ]);
  expect(binary).toEqual(Buffer.from([0, 0x0a, 0xff]));
  expect(empty).toEqual(Buffer.alloc(0));
  await fixture.git.close();
  expect((await readFile(fixture.requests, "utf8")).trim().split("\n")).toEqual([
    `info ${objectId}`, `info ${objectId}`, `contents ${objectId}`, `info ${secondId}`, `contents ${secondId}`
  ]);
  await expectReaped(fixture);
});

it.each(["long-header", "other-object", "extra-header-bytes", "changed-size", "bad-trailer", "short-payload"] as const)(
  "rejects %s and reaps the unusable reader", async (mode) => {
    const fixture = await scriptedGit(mode);
    await expect(fixture.git.readObject("blob", objectId, 3, signal)).rejects.toMatchObject({ code: "failed" });
    await expect(fixture.git.readObject("blob", objectId, 3, signal)).rejects.toMatchObject({ code: "failed" });
    await expectReaped(fixture);
  }
);

it.each(["deadline", "abort", "close"] as const)("reaps a stalled batch reader on %s", async (mode) => {
  const fixture = await scriptedGit("stall", mode === "deadline" ? 500 : 5_000);
  const controller = new AbortController();
  const reading = fixture.git.readObject("blob", objectId, 3, controller.signal).catch((error: unknown) => error);
  await expect.poll(async () => (await readFile(fixture.requests, "utf8").catch(() => "")).trim()).toBe(`info ${objectId}`);
  if (mode === "abort") controller.abort();
  if (mode === "close") await Promise.all([fixture.git.close(), fixture.git.close()]);
  expect(await reading).toMatchObject({ code: mode === "deadline" ? "timeout" : "aborted" });
  await expectReaped(fixture);
});

async function scriptedGit(mode: string, timeoutMilliseconds = 5_000) {
  const { root, temporaryRoot } = await createFixture();
  const executable = join(root, "git"), requests = join(root, "requests"), pidFile = join(root, "pid");
  await writeFile(executable, `#!${process.execPath}
const { appendFileSync, writeFileSync } = require("node:fs");
const { createInterface } = require("node:readline");
if (process.argv[2] === "init") process.exit(0);
if (process.env.GIT_ASKPASS || process.env.DIM_NATIVE_GIT_READER_USERNAME || process.env.DIM_NATIVE_GIT_READER_PASSWORD) process.exit(91);
const mode = ${JSON.stringify(mode)};
writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));
createInterface({ input: process.stdin }).on("line", (line) => {
  appendFileSync(${JSON.stringify(requests)}, line + "\\n");
  const [command, id] = line.split(" ");
  const size = id === ${JSON.stringify(secondId)} ? 0 : 3;
  if (command === "info") {
    if (mode === "stall") return;
    if (mode === "long-header") { process.stdout.write("x".repeat(97)); return; }
    if (mode === "other-object") { process.stdout.write(${JSON.stringify(secondId)} + " blob 3\\n"); return; }
    const header = id + " blob " + size + "\\n";
    if (mode === "extra-header-bytes") { process.stdout.write(header + "x"); return; }
    process.stdout.write(header.slice(0, 6), () => process.stdout.write(header.slice(6)));
    return;
  }
  if (mode === "changed-size") { process.stdout.write(id + " blob 4\\n"); return; }
  if (mode === "bad-trailer") { process.stdout.write(id + " blob 3\\n123x"); return; }
  if (mode === "short-payload") { process.stdout.end(id + " blob 3\\n1", () => process.exit(0)); return; }
  process.stdout.write(id + " blob " + size + "\\n", () => {
    if (size === 0) process.stdout.write(Buffer.from([0x0a]));
    else process.stdout.write(Buffer.from([0, 0x0a]), () => process.stdout.write(Buffer.from([0xff, 0x0a])));
  });
});
`, { mode: 0o700 });
  const git = await openDisposableGit({ executable, temporaryRoot, objectFormat: "sha1", username: "secret-user",
    password: "secret-password", timeoutMilliseconds }, signal);
  sessions.push(git);
  return { git, temporaryRoot, requests, pidFile };
}

async function expectReaped(fixture: { readonly pidFile: string; readonly temporaryRoot: string;
  readonly git: DisposableGit }) {
  const pid = Number(await readFile(fixture.pidFile, "utf8"));
  expect(() => process.kill(pid, 0)).toThrow("ESRCH");
  await fixture.git.close();
  expect(await readdir(fixture.temporaryRoot)).toEqual([]);
}
