import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { issuePrincipal, revokePrincipal } from "../../../../packages/host/plugins/llm-router/src/client.js";

it("reports the local principal scope on 403 without exposing upstream data", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dim-principal-denial-"));
  const issuerKeyFile = join(directory, "issuer.key"), key = randomBytes(32).toString("base64url");
  const paths: string[] = [];
  let status = 403;
  const server = createServer((request, response) => {
    paths.push(`${request.method} ${request.url}`);
    request.resume();
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: { message: `untrusted upstream message ${key}` } }));
  });
  try {
    await writeFile(issuerKeyFile, key, { mode: 0o600 });
    await once(server.listen(0, "127.0.0.1"), "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("fixture server did not bind TCP");
    const connection = { schemaVersion: 1 as const, issuerId: "local-host", issuerKeyFile, endpoint: `http://127.0.0.1:${address.port}` };
    const scope = { bindingId: randomUUID(), workspaceId: randomUUID(), workspaceName: "test-workspace", projectId: "codyssey", routeId: "default" };
    const signal = AbortSignal.timeout(5000);
    const denial = "denied (403) for host issuer 'local-host', project 'codyssey', route 'default'; ask the router operator to verify this issuer's project/route grant";
    await expect(issuePrincipal(connection, scope, signal)).rejects.toMatchObject({ message: `router principal issue ${denial}` });
    await expect(revokePrincipal(connection, scope, signal)).rejects.toMatchObject({ message: `router principal revoke ${denial}` });
    status = 401;
    await expect(issuePrincipal(connection, scope, signal)).rejects.toMatchObject({ message: "router principal operation denied (401)" });
    expect(paths).toEqual(["POST /v1/host-principals", "POST /v1/host-principals/revoke", "POST /v1/host-principals"]);
  } finally {
    const { promise, resolve } = Promise.withResolvers<void>();
    server.close(() => resolve());
    server.closeAllConnections();
    await promise;
    await rm(directory, { recursive: true, force: true });
  }
});
