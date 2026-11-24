import { execFile } from "node:child_process";
import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { afterEach, expect, it } from "vitest";
import { backendProfile, defaultLimits, type RouterConfig } from "../../../packages/control-plane/plugins/llm-router/src/config.ts";

const execute = promisify(execFile);
const script = resolve(import.meta.dirname, "../../../scripts/stage-llm-router-enrollment.ts");
const policyFilename = "llm-router-auto-attach.json";
const issuer = "test-host", project = "product-llm", route = "default";
const configurationSource = "dim://test-project/private-settings";
const workingSource = "dim://test-project/public-product";
const roots: string[] = [];
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))); });

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const save = (path: string, value: unknown) => writeFile(path, json(value), { mode: 0o600 });

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "dim-enroll-router-")); roots.push(root);
  const state = join(root, "workspace-state"), stageParent = join(root, "review");
  const routerPath = join(root, "router.json"), gatewayPath = join(root, "gateway configuration.json"), policyPath = join(state, policyFilename);
  await Promise.all([mkdir(state), mkdir(stageParent)]);
  const router: RouterConfig = {
    schemaVersion: 3, stateDirectory: join(root, "router-state"), listen: { host: "127.0.0.1", port: 8438 },
    backend: backendProfile, limits: defaultLimits,
    operators: [{ id: "reviewer", keyFile: join(root, "operator.key"), role: "read" }],
    accounts: [{ id: "provider", reference: "Provider Label", endpoint: "http://127.0.0.1:8439", keyFile: join(root, "provider.key") }],
    routes: [route, "secondary"].map((id) => ({ id, accountId: "provider", models: "all" as const })),
    hostIssuers: [
      { id: issuer, keyFile: join(root, "issuer-a.key"), projects: [{ id: "existing-project", routeIds: ["secondary"] }] },
      { id: "other-host", keyFile: join(root, "issuer-b.key"), projects: [{ id: project, routeIds: ["secondary"] }] },
    ],
  };
  const gateway = {
    schemaVersion: 1, workspaceStateRoot: state, stateDirectory: join(root, "gateway-state"),
    connection: { schemaVersion: 1, issuerId: issuer, endpoint: "http://127.0.0.1:8438", issuerKeyFile: join(root, "gateway.key") },
    listen: { host: "127.0.0.1", port: 8440 }, publicEndpoint: "http://127.0.0.1:8440",
  };
  const policy = { schemaVersion: 1, sources: [{ source: "dim://legacy/settings", gatewayConfig: join(root, "legacy.json"), projectId: "existing-project", routeId: "secondary" }] };
  await Promise.all([save(routerPath, router), save(gatewayPath, gateway), save(policyPath, policy)]);
  const run = ({ routerFile = routerPath, routeId = route }: { routerFile?: string; routeId?: string | null } = {}) => execute(process.execPath, [
    script, "--router", routerFile, "--gateway", gatewayPath, "--issuer", issuer, "--project", project,
    ...(routeId === null ? [] : ["--route", routeId]), "--source", configurationSource, "--stage-parent", stageParent,
  ]);
  return { stageParent, routerPath, gatewayPath, policyPath, router, gateway, policy, run };
}

it("stages only the acquired configuration repository and exact issuer grant, idempotently", async () => {
  const f = await fixture();
  const { stdout } = await f.run();
  const directory = stdout.trim(), stagedRouter = join(directory, "router.json"), stagedPolicy = join(directory, policyFilename);
  expect(stdout).toBe(`${directory}\n`);
  expect(dirname(directory)).toBe(f.stageParent);
  expect((await stat(directory)).mode & 0o777).toBe(0o700);
  expect((await readdir(directory)).sort()).toEqual([policyFilename, "router.json"]);
  for (const file of [stagedRouter, stagedPolicy]) expect((await stat(file)).mode & 0o777).toBe(0o600);
  const routerText = await readFile(stagedRouter, "utf8"), policyText = await readFile(stagedPolicy, "utf8");
  const [chosen, unrelated] = f.router.hostIssuers;
  expect(JSON.parse(routerText)).toEqual({ ...f.router, hostIssuers: [{ ...chosen, projects: [...chosen!.projects, { id: project, routeIds: [route] }] }, unrelated] });
  expect(JSON.parse(policyText)).toEqual({ ...f.policy, sources: [...f.policy.sources, { source: configurationSource, gatewayConfig: f.gatewayPath, projectId: project, routeId: route }] });
  expect(policyText).not.toContain(workingSource);
  expect(await readFile(f.routerPath, "utf8")).toBe(json(f.router));
  expect(await readFile(f.gatewayPath, "utf8")).toBe(json(f.gateway));
  expect(await readFile(f.policyPath, "utf8")).toBe(json(f.policy));

  await copyFile(stagedPolicy, f.policyPath);
  const repeated = (await f.run({ routerFile: stagedRouter })).stdout.trim();
  expect(repeated).not.toBe(directory);
  expect(await readFile(join(repeated, "router.json"), "utf8")).toBe(routerText);
  expect(await readFile(join(repeated, policyFilename), "utf8")).toBe(policyText);
});

it("preserves other routes on an already scoped project", async () => {
  const f = await fixture();
  const scope = { id: project, routeIds: ["secondary"] };
  f.router.hostIssuers[0]!.projects.push(scope);
  await save(f.routerPath, f.router);
  const directory = (await f.run()).stdout.trim();
  scope.routeIds.push(route);
  expect(await readFile(join(directory, "router.json"), "utf8")).toBe(json(f.router));
});

it.each([{ projectId: "other-project" }, { routeId: "secondary" }, { gatewayConfig: "/other/gateway.json" }])(
  "refuses conflicting source mappings without staging: %j",
  async (conflict) => {
    const f = await fixture();
    f.policy.sources.push({ source: configurationSource, gatewayConfig: f.gatewayPath, projectId: project, routeId: route, ...conflict });
    await save(f.policyPath, f.policy);
    await expect(f.run()).rejects.toMatchObject({ stdout: "", stderr: expect.stringContaining("conflicting existing auto-attach mapping") });
    expect(await readdir(f.stageParent)).toEqual([]);
    expect(await readFile(f.routerPath, "utf8")).toBe(json(f.router));
    expect(await readFile(f.policyPath, "utf8")).toBe(json(f.policy));
  },
);

it("refuses a mismatched gateway issuer before staging", async () => {
  const f = await fixture();
  f.gateway.connection.issuerId = "other-host";
  await save(f.gatewayPath, f.gateway);
  await expect(f.run()).rejects.toMatchObject({ stdout: "", stderr: expect.stringContaining("gateway issuer does not match") });
  expect(await readdir(f.stageParent)).toEqual([]);
});

it.each([null, "unregistered-route"])("refuses an omitted or unknown route (%s)", async (routeId) => {
  const f = await fixture();
  const message = routeId === null ? "Usage:" : "selected route is missing";
  await expect(f.run({ routeId })).rejects.toMatchObject({ stdout: "", stderr: expect.stringContaining(message) });
  expect(await readdir(f.stageParent)).toEqual([]);
});

it.each(["routerPath", "gatewayPath", "policyPath"] as const)("requires private mode for each existing input (%s)", async (input) => {
  const f = await fixture();
  await chmod(f[input], 0o644);
  await expect(f.run()).rejects.toMatchObject({ stdout: "", stderr: expect.stringContaining("owned mode-0600") });
  expect(await readdir(f.stageParent)).toEqual([]);
});

it("stages the first policy without creating it in live workspace state", async () => {
  const f = await fixture();
  await rm(f.policyPath);
  const directory = (await f.run()).stdout.trim();
  const policyText = await readFile(join(directory, policyFilename), "utf8");
  expect(JSON.parse(policyText)).toEqual({ schemaVersion: 1, sources: [{ source: configurationSource, gatewayConfig: f.gatewayPath, projectId: project, routeId: route }] });
  await expect(readFile(f.policyPath, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
});

it("does not report malformed private input contents", async () => {
  const f = await fixture();
  const sentinel = "secret-content-in-invalid-json";
  await writeFile(f.routerPath, `{"test": ${sentinel}}`);
  const result = f.run();
  await expect(result).rejects.toMatchObject({ stdout: "", stderr: expect.stringContaining("router configuration could not be read as JSON") });
  await expect(result).rejects.toMatchObject({ stderr: expect.not.stringContaining(sentinel) });
  expect(await readdir(f.stageParent)).toEqual([]);
});
