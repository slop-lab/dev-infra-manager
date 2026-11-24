import { constants } from "node:fs";
import { chmod, lstat, mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { identifier, object, parseConfig, type RouterConfig } from "../packages/control-plane/plugins/llm-router/src/config.ts";
import { parseHostConfig } from "../packages/host/plugins/llm-router/src/config.ts";

const routerLimit = 1024 * 1024;
const policyLimit = 64 * 1024;
const policyName = "llm-router-auto-attach.json";
type Mapping = { source: string; gatewayConfig: string; projectId: string; routeId: string };
type Policy = { schemaVersion: 1; sources: Mapping[] };

async function privateJson(filename: string, label: string, limit: number, optional = false): Promise<unknown> {
  const file = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK).catch((error: NodeJS.ErrnoException) => {
    if (optional && error.code === "ENOENT") return undefined;
    throw new Error(`${label} could not be opened as an owned mode-0600 regular file`);
  });
  if (!file) return undefined;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.nlink !== 1 || stat.uid !== process.geteuid?.() || (stat.mode & 0o7777) !== 0o600 || stat.size > limit) {
      throw new Error(`${label} must be an owned mode-0600 regular file within its size limit`);
    }
    // JSON syntax and URL errors can include portions of their input.
    try { return JSON.parse(await file.readFile("utf8")); }
    catch { throw new Error(`${label} could not be read as JSON`); }
  } finally { await file.close(); }
}

function validate<T>(parse: () => T, message: string): T {
  try { return parse(); } catch { throw new Error(message); }
}

function sourceIdentity(value: unknown): string {
  if (typeof value !== "string" || !value || /[\x00-\x1f\x7f]/.test(value)) throw new Error("invalid acquired source identity");
  return value;
}

function parsePolicy(value: unknown): Policy {
  if (value === undefined) return { schemaVersion: 1, sources: [] };
  const policy = object(value);
  if (policy.schemaVersion !== 1 || Object.keys(policy).sort().join() !== "schemaVersion,sources" || !Array.isArray(policy.sources)) {
    throw new Error("invalid policy schema");
  }
  const seen = new Set<string>();
  for (const value of policy.sources as unknown[]) {
    const row = object(value), source = sourceIdentity(row.source);
    if (Object.keys(row).sort().join() !== "gatewayConfig,projectId,routeId,source" || typeof row.gatewayConfig !== "string"
      || !isAbsolute(row.gatewayConfig) || seen.has(source)) throw new Error("invalid or duplicate source mapping");
    identifier(row.projectId);
    identifier(row.routeId);
    seen.add(source);
  }
  return value as Policy;
}

const flags = {
  router: { type: "string" }, gateway: { type: "string" }, issuer: { type: "string" }, project: { type: "string" },
  route: { type: "string" }, source: { type: "string" }, "stage-parent": { type: "string" },
} as const;
const usage = "Usage: node scripts/stage-llm-router-enrollment.ts --router FILE --gateway FILE --issuer ID --project ID --route ID --source EXACT_SOURCE --stage-parent DIRECTORY";

async function stageEnrollment(): Promise<string> {
  const { values, tokens } = validate(() => parseArgs({ options: flags, tokens: true }), usage);
  const { router, gateway, issuer, project, route, source, "stage-parent": parent } = values;
  if (!router || !gateway || !issuer || !project || !route || !source || !parent || tokens.length !== Object.keys(flags).length) throw new Error(usage);
  validate(() => [identifier(issuer), identifier(project), identifier(route), sourceIdentity(source)], "invalid issuer, project, route, or acquired source");

  const gatewayPath = resolve(gateway);
  const rawRouter = await privateJson(router, "router configuration", routerLimit);
  validate(() => parseConfig(rawRouter), "invalid control-plane router configuration");
  // The parser validates the input; retain its original values and ordering for review.
  const config = rawRouter as RouterConfig;
  const hostIssuance = config.hostIssuers.find(({ id }) => id === issuer);
  if (!hostIssuance) throw new Error("selected issuer is missing from the control-plane router configuration");
  if (!config.routes.some(({ id }) => id === route)) throw new Error("selected route is missing from the control-plane router configuration");

  const rawGateway = await privateJson(gatewayPath, "host gateway configuration", routerLimit);
  const host = validate(() => parseHostConfig(rawGateway), "invalid host gateway configuration");
  if (host.connection.issuerId !== issuer) throw new Error("host gateway issuer does not match the selected issuer");
  const policyInput = await privateJson(join(host.workspaceStateRoot, policyName), "host auto-attach policy", policyLimit, true);
  const policy = validate(() => parsePolicy(policyInput), "invalid host auto-attach policy or duplicate source mapping");
  const mapping = policy.sources.find((entry) => entry.source === source);
  if (mapping && (mapping.gatewayConfig !== gatewayPath || mapping.projectId !== project || mapping.routeId !== route)) {
    throw new Error("acquired source has a conflicting existing auto-attach mapping");
  }

  const scope = hostIssuance.projects.find(({ id }) => id === project);
  if (!scope) hostIssuance.projects.push({ id: project, routeIds: [route] });
  else if (!scope.routeIds.includes(route)) scope.routeIds.push(route);
  if (!mapping) policy.sources.push({ source, gatewayConfig: gatewayPath, projectId: project, routeId: route });

  const artifacts = [
    { filename: "router.json", content: `${JSON.stringify(config, null, 2)}\n`, limit: routerLimit },
    { filename: policyName, content: `${JSON.stringify(policy, null, 2)}\n`, limit: policyLimit },
  ];
  if (artifacts.some(({ content, limit }) => Buffer.byteLength(content) > limit)) throw new Error("enrollment would exceed a configuration size limit");
  const stageParent = resolve(parent), metadata = await lstat(stageParent).catch(() => undefined);
  if (!metadata?.isDirectory() || metadata.uid !== process.geteuid?.() || (metadata.mode & 0o022) !== 0) {
    throw new Error("staging parent must be an owned directory that is not group- or world-writable");
  }
  const directory = await mkdtemp(join(stageParent, "llm-router-enrollment-")).catch(() => { throw new Error("could not create private staging directory"); });
  try {
    await chmod(directory, 0o700);
    for (const { filename, content } of artifacts) {
      const destination = join(directory, filename);
      await writeFile(destination, content, { flag: "wx", mode: 0o600 });
      await chmod(destination, 0o600);
    }
  } catch {
    await rm(directory, { recursive: true, force: true }).catch(() => { throw new Error("could not clean up incomplete private staging directory"); });
    throw new Error("could not stage both enrollment configurations");
  }
  return directory;
}

try { console.log(await stageEnrollment()); }
catch (error) {
  console.error(error instanceof Error ? error.message : "enrollment staging failed");
  process.exitCode = 1;
}
