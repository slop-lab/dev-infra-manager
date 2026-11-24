import type { GitCiRuntime } from "./runtime.js";
import { CandidateExecutionError } from "@slop-lab/gs-ci-contracts";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { join } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

import type { GitCiConfig } from "./config.js";
import { authorizeExecution, assertCurrentExecution, readExecutionGrant, recordExecutionEvidence, ExecutionConflictError } from "./execution-evidence.js";
import { executionCandidateLeaseLifetimeMilliseconds, executionGrantRequestSchema, type ExecutionGrant } from "@slop-lab/dim-contracts-ci/execution";
import { AuthoritativeRepositoryError, nativeBasicAuthorized, nativeBasicCredential, RepositoryAccessError } from "@slop-lab/dim-control-plane-plugin-git-repositories/plugin-api";
import { readBoundedJson, sendJson, sendNotFound, NativeGitBundleHttpError } from "@slop-lab/dim-control-plane-plugin-git-repositories/plugin-api";
import { serveGitBackend } from "@slop-lab/dim-control-plane-plugin-git-repositories/plugin-api";
import type { NativeGitRoute } from "@slop-lab/dim-control-plane-plugin-git-repositories/plugin-api";
import type { RepositoryExtensionContext } from "@slop-lab/dim-control-plane-plugin-git-repositories/plugin-api";

type Input = { readonly config: GitCiConfig; readonly runtime: GitCiRuntime;
  readonly stateDirectory: string; readonly mutate: RepositoryExtensionContext["mutate"];
  readonly readInMutationOrder: RepositoryExtensionContext["readInMutationOrder"];
  readonly read: RepositoryExtensionContext["read"]; readonly signal: AbortSignal;
  readonly now?: () => number };
export type ExecutionHttpService = ReturnType<typeof createExecutionHttpService>;
export function createExecutionHttpService(input: Input) {
  const now = input.now ?? Date.now;
  const leases = new Map<string, { password: string; expiresAt: number; grant: ExecutionGrant }>();
  const prune = () => { for (const [id, lease] of leases) if (lease.expiresAt <= now()) leases.delete(id); };
  return {
    close() { leases.clear(); },
    async handle(request: IncomingMessage, response: ServerResponse, url: URL): Promise<boolean> {
      const grantRoute = url.pathname === "/v1/execution-grants";
      const match = /^\/v1\/executions\/([a-z0-9][a-z0-9-]{0,63})\/([a-z0-9][a-z0-9-]{0,63})\/([0-9a-f-]{36})\/(evidence|read-lease)$/.exec(url.pathname);
      if (!grantRoute && match === null) return false;
      if (request.method !== "POST" || url.search !== "") { sendNotFound(response); return true; }
      const role = grantRoute ? input.config.grantIssuer
        : match?.[4] === "evidence" ? input.config.resultReporter : input.config.candidateReader;
      if (!nativeBasicAuthorized(request, role)) { sendJson(response, 401, { error: "unauthorized" }); return true; }
      if (!input.runtime.activated() || request.headers["x-dim-generation-id"] !== input.runtime.expectedGenerationId) {
        sendJson(response, 409, { error: "execution generation is unavailable" }); return true;
      }
      if (input.signal.aborted) { sendJson(response, 503, { error: "execution authority is unavailable" }); return true; }
      try {
        const body = await readBoundedJson(request);
        const grantRequest = grantRoute ? executionGrantRequestSchema.parse(body) : undefined;
        const projectId = grantRequest?.event.projectId ?? match?.[1];
        const repositoryId = grantRequest?.event.repositoryId ?? match?.[2];
        if (projectId === undefined || repositoryId === undefined) throw new NativeGitBundleHttpError("execution selector is missing");
        const action = match?.[4];
        const schedule = action === "read-lease" ? input.readInMutationOrder : input.mutate;
        const result = await schedule({ projectId, repositoryId }, async () => {
          const runtime = { ...input.runtime, authoritativeTargetProofs: new Map() };
          if (grantRequest !== undefined) return authorizeExecution(runtime, grantRequest);
          const executionId = match?.[3];
          if (executionId === undefined || action === undefined) throw new NativeGitBundleHttpError("execution route is invalid");
          const grant = await readExecutionGrant(join(input.stateDirectory, projectId, `${repositoryId}.git`), executionId);
          if (grant === undefined || grant.event.projectId !== projectId || grant.event.repositoryId !== repositoryId) throw new ExecutionConflictError("execution was not found");
          if (action === "evidence") return recordExecutionEvidence(runtime, grant, body);
          z.object({}).strict().parse(body);
          await assertCurrentExecution(runtime, grant);
          if (input.signal.aborted) throw new Error("execution authority is unavailable");
          prune();
          const username = `execution-${randomBytes(18).toString("hex")}`;
          const password = randomBytes(32).toString("base64url");
          const expiresAt = now() + executionCandidateLeaseLifetimeMilliseconds;
          leases.set(username, { password, expiresAt, grant });
          return { username, password, expiresAt };
        });
        sendJson(response, 201, result);
      } catch (error) {
        if (error instanceof z.ZodError || error instanceof NativeGitBundleHttpError) sendJson(response, 400, { error: "execution request is invalid" });
        else if (error instanceof ExecutionConflictError || error instanceof CandidateExecutionError || error instanceof AuthoritativeRepositoryError) {
          sendJson(response, 409, { error: "execution source or attempt is stale" });
        } else if (error instanceof Error) sendJson(response, 503, { error: "execution authority is unavailable" });
        else throw error;
      }
      return true;
    },
    async serveGit(request: IncomingMessage, response: ServerResponse, route: NativeGitRoute): Promise<boolean> {
      const supplied = nativeBasicCredential(request);
      if (supplied === undefined) return false;
      if (input.signal.aborted) { response.writeHead(503).end(); return true; }
      prune();
      const lease = leases.get(supplied.username);
      if (lease === undefined) return false;
      const actual = Buffer.from(supplied.password), expected = Buffer.from(lease.password);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) { response.writeHead(401).end(); return true; }
      if (route.operation !== "read" || route.projectId !== lease.grant.event.projectId || !Object.hasOwn(lease.grant.descriptor.inputs, route.repositoryId)) {
        response.writeHead(403).end(); return true;
      }
      let revalidated = false;
      try {
        await input.read(async () => {
          await assertCurrentExecution({ ...input.runtime, authoritativeTargetProofs: new Map() }, lease.grant);
          revalidated = true;
          if (lease.expiresAt <= now()) { leases.delete(supplied.username); response.writeHead(401).end(); return; }
          await serveGitBackend({ config: { gitExecutable: input.runtime.gitExecutable, storageRoot: input.stateDirectory },
            identity: { role: "reader", username: "execution-reader" }, route, request, response });
        });
      } catch (error) {
        if (response.headersSent) response.destroy();
        else if (error instanceof RepositoryAccessError) response.writeHead(error.status).end();
        else if (!revalidated && (error instanceof ExecutionConflictError || error instanceof CandidateExecutionError || error instanceof AuthoritativeRepositoryError)) {
          response.writeHead(409).end();
        } else response.writeHead(503).end();
      }
      return true;
    }
  };
}
