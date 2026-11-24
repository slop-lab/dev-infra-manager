import { randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { encodeDimReviewJobAvailableEvent, executionGrantSchema, type ExecutionGrant } from "@slop-lab/dim-contracts-ci/execution";
import * as gateApi from "../../../../packages/control-plane/plugins/git-repositories/src/native-root-read-lifecycle.js";
import * as backend from "../../../../packages/control-plane/plugins/git-repositories/src/backend.js";
import * as queueApi from "../../../../packages/control-plane/plugins/git-repositories/src/repository-mutation-queue.js";
import * as evidence from "../../../../packages/control-plane/plugins/git-ci/src/execution-evidence.js";
import { nativeBundleReviewFixture, publishedReviewEnvelopes } from "./nativeBundleReviewFixture.js";
import { cleanupFinalizeFixtures, closeFinalizeService, generationId } from "../git-repositories/nativeRootImportFinalizeFixture.js";
import { idleNativeConfig } from "../git-repositories/bundleConfigFixture.js";
import { slot } from "../../../contracts/ci/executionFixture.js";

afterEach(async () => { vi.restoreAllMocks(); await cleanupFinalizeFixtures(); });

async function leasedExecutionRead(label: string) {
  const fixture = await nativeBundleReviewFixture(label);
  const envelope = (await publishedReviewEnvelopes(fixture.root))[0];
  if (envelope === undefined) throw new Error("fixture review envelope missing");
  const { events } = envelope;
  const config = idleNativeConfig();
  const headers = (credential: { readonly username: string; readonly password: string }) => ({
    authorization: `Basic ${Buffer.from(`${credential.username}:${credential.password}`).toString("base64")}`,
    "x-dim-generation-id": generationId, "content-type": "application/json"
  });
  async function grantAttempt(jobName = "source") {
    const event = events.find((event) => event.checkName === jobName);
    if (event === undefined) throw new Error(`fixture execution event missing for ${jobName}`);
    const granted = await fetch(`${fixture.service.origin}/v1/execution-grants`, { method: "POST", headers: headers(config.ci.grantIssuer),
      body: JSON.stringify({ executionId: randomUUID(), generationId,
        event: encodeDimReviewJobAvailableEvent(event), workerId: "worker-a", slotId: "primary", profile: slot.profile }) });
    expect(granted.status).toBe(201);
    return executionGrantSchema.parse(await granted.json());
  }
  const issueLease = (grant: ExecutionGrant) => fetch(`${fixture.service.origin}/v1/executions/project-a/root/${grant.executionId}/read-lease`, {
    method: "POST", headers: headers(config.ci.candidateReader), body: "{}"
  });
  async function leaseRead(grant: ExecutionGrant) {
    const leased = await issueLease(grant);
    expect(leased.status).toBe(201);
    const credentials: unknown = await leased.json();
    if (typeof credentials !== "object" || credentials === null || !("username" in credentials) || !("password" in credentials)
      || typeof credentials.username !== "string" || typeof credentials.password !== "string") throw new Error("fixture execution lease missing");
    const leaseHeaders = headers({ username: credentials.username, password: credentials.password });
    return () => fetch(`${fixture.service.origin}/v1/projects/project-a/repositories/root.git/info/refs?service=git-upload-pack`, {
      headers: leaseHeaders
    });
  }
  const grant = await grantAttempt();
  return { fixture, grant, grantAttempt, issueLease, leaseRead, read: await leaseRead(grant) };
}

it("holds execution Git read admission until backend completion so shutdown drains the active stream", async () => {
  // Given a real granted execution and read lease, with observable admission lifetime.
  let active = 0;
  const createGate = gateApi.createRootReadOperationGate;
  vi.spyOn(gateApi, "createRootReadOperationGate").mockImplementation((maximum) => {
    const gate = createGate(maximum);
    return { ...gate, acquire() {
      const release = gate.acquire();
      if (release === undefined) return;
      active += 1; let held = true;
      return () => { if (held) { held = false; active -= 1; release(); } };
    } };
  });
  const { fixture, read } = await leasedExecutionRead("execution-read-drain");
  const entered = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  let activeAtBackend = 0;
  vi.spyOn(backend, "serveGitBackend").mockImplementation(async ({ response }) => {
    activeAtBackend = active; entered.resolve(); await release.promise;
    response.writeHead(200).end("fixture Git stream");
  });
  const reading = read();
  let closing: Promise<void> | undefined;
  try {
    // When the transport remains active and service shutdown starts.
    await entered.promise;
    expect(activeAtBackend).toBeGreaterThan(0);
    let closed = false;
    closing = closeFinalizeService(fixture.service).then(() => { closed = true; });
    await new Promise<void>((resolve) => setImmediate(resolve));
    // Then the stream owns admission until its completion, not just authority inspection.
    expect(closed).toBe(false);
    release.resolve();
    expect(await (await reading).text()).toBe("fixture Git stream");
    await closing;
  } finally { release.resolve(); await reading; await closing; }
});

it("does not enqueue a repository mutation when another execution leases the same source", async () => {
  const createQueue = queueApi.createRepositoryMutationQueue;
  const noteMutation = vi.fn();
  vi.spyOn(queueApi, "createRepositoryMutationQueue").mockImplementation(() => {
    const queue = createQueue();
    return { ...queue, mutate(scope, operation) {
      noteMutation(scope);
      return queue.mutate(scope, operation);
    } };
  });
  const { grantAttempt, leaseRead, read } = await leasedExecutionRead("execution-read-overlap");
  const otherGrant = await grantAttempt("integration");
  expect(noteMutation).toHaveBeenCalledWith({ projectId: "project-a", repositoryId: "root" });
  noteMutation.mockClear();

  const validating = Promise.withResolvers<void>(), release = Promise.withResolvers<void>();
  const assertCurrent = evidence.assertCurrentExecution;
  vi.spyOn(evidence, "assertCurrentExecution").mockImplementationOnce(async (...args) => {
    validating.resolve();
    await release.promise;
    return assertCurrent(...args);
  });
  const first = read();
  try {
    await Promise.race([validating.promise, first.then(({ status }) => { throw new Error(`first read did not wait in validation (${status})`); })]);
    const readOther = await leaseRead(otherGrant);
    const other = await readOther();
    expect(other.status).toBe(200);
    expect((await other.arrayBuffer()).byteLength).toBeGreaterThan(0);
    expect(noteMutation).not.toHaveBeenCalled();
  } finally { release.resolve(); }
  const source = await first;
  expect(source.status).toBe(200);
  expect((await source.arrayBuffer()).byteLength).toBeGreaterThan(0);
});

it("keeps ordered lease reads between the real writes for their repository", async () => {
  const queue = queueApi.createRepositoryMutationQueue();
  const scope = { projectId: "project-a", repositoryId: "root" };
  const release = Promise.withResolvers<void>();
  const order: string[] = [];
  const first = queue.mutate(scope, async () => { order.push("write"); await release.promise; });
  const lease = queue.readInMutationOrder(scope, async () => { order.push("lease"); });
  const following = queue.mutate(scope, async () => { order.push("following write"); });
  try {
    await queue.mutate({ ...scope, repositoryId: "other" }, async () => { order.push("unrelated write"); });
    expect(order).toEqual(["write", "unrelated write"]);
  } finally { release.resolve(); await Promise.all([first, lease, following]); await queue.close(); }
  expect(order).toEqual(["write", "unrelated write", "lease", "following write"]);
});

it("distinguishes a Git backend outage from a superseded execution lease without exposing exceptions", async () => {
  const { grant, grantAttempt, issueLease, read } = await leasedExecutionRead("execution-read-failure");
  const serviceFailure = vi.spyOn(backend, "serveGitBackend").mockRejectedValueOnce(new Error("private Git backend details"));
  const unavailable = await read();
  expect(unavailable.status).toBe(503);
  expect(await unavailable.text()).toBe("");
  serviceFailure.mockRestore();

  const accepted = await read();
  expect(accepted.status).toBe(200);
  expect(accepted.headers.get("content-type")).toBe("application/x-git-upload-pack-advertisement");
  expect((await accepted.arrayBuffer()).byteLength).toBeGreaterThan(0);

  await grantAttempt();
  const refused = await issueLease(grant);
  expect(refused.status).toBe(409);
  expect(await refused.json()).toEqual({ error: "execution source or attempt is stale" });
  const stale = await read();
  expect(stale.status).toBe(409);
  expect(await stale.text()).toBe("");
});
