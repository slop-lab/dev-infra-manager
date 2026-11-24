import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { NativeGitProcessError } from "../../../../packages/host/plugins/execution-worker/src/nativeGitCandidateProcess.js";
import {
  nativeGitCandidateIntegrityFixture,
  type NativeGitCandidateIntegrityFixture
} from "./nativeGitCandidateIntegrityFixture.js";

const fixtures: NativeGitCandidateIntegrityFixture[] = [];

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((fixture) => fixture.close()));
});

describe("native Git candidate integrity", () => {
  it("uses one raw object reader for a candidate tree and its immediate parents", async () => {
    // Given
    const fixture = await startFixture();
    const candidate = await fixture.commitCandidate("candidate.txt", "candidate\n", "without-full-fsck");
    const instrumented = await fixture.instrumentedGit();
    const authority = fixture.openReader(candidate, { gitExecutable: instrumented.executable });
    const destination = join(fixture.destinationParent, "context");

    // When
    const commit = await authority.readCommit(scope(candidate.commit));
    const materialized = join(fixture.destinationParent, "candidate");
    await authority.materializeTree({ ...scope(candidate.commit),
      commitObjectId: candidate.commit, treeObjectId: candidate.tree, destination: materialized });
    await authority.exportSourceContext?.({
      projectId: "project-a",
      repositoryId: "source",
      mode: "candidate-and-immediate-parents",
      destination,
      signal: AbortSignal.timeout(10_000)
    });

    // Then
    expect(commit).toEqual({ objectId: candidate.commit, treeObjectId: candidate.tree });
    await expect(readFile(join(materialized, "candidate.txt"), "utf8")).resolves.toBe("candidate\n");
    await expect(readFile(join(destination, "context.json"), "utf8")).resolves.toContain(candidate.commit);
    const calls = (await readFile(instrumented.calls, "utf8")).trim().split("\n").map((line) => JSON.parse(line) as readonly string[]);
    expect(calls.some((args) => args.includes("fsck"))).toBe(false);
    expect(calls.some((args) => args.includes("verify-pack") || args.includes("--batch-all-objects")
      || args.includes("rev-list") && (args.includes("--all") || args.includes("--objects")))).toBe(false);
    expect(calls.some((args) => args.includes("--depth=1"))).toBe(true);
    expect(calls.some((args) => args.includes("--depth=2"))).toBe(true);
    expect(calls.filter((args) => args.includes("cat-file"))).toEqual([
      ["--no-replace-objects", "--git-dir", expect.any(String), "cat-file", "--batch-command"]
    ]);
  });

  it("rejects a malformed pack received from upload-pack", async () => {
    // Given
    const fixture = await startFixture();
    const candidate = await fixture.commitCandidate("candidate.txt", "candidate\n", "malformed-pack");
    const corruptingServer = await fixture.corruptingEndpoint();
    const authority = fixture.openReader(candidate, { serviceEndpoint: corruptingServer.origin });

    // When
    const read = authority.readCommit(scope(candidate.commit));

    // Then
    await expect(read).rejects.toBeInstanceOf(NativeGitProcessError);
    expect(corruptingServer.corrupted()).toBe(true);
  });
});

async function startFixture(): Promise<NativeGitCandidateIntegrityFixture> {
  const fixture = await nativeGitCandidateIntegrityFixture();
  fixtures.push(fixture);
  return fixture;
}

function scope(objectId: string) {
  return {
    projectId: "project-a",
    repositoryId: "source",
    objectId,
    signal: AbortSignal.timeout(10_000)
  } as const;
}
