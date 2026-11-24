#!/usr/bin/env node
import { constants } from "node:fs";
import { open, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startControlPlanePlugins, type ControlPlanePluginEntry } from "./runtime.js";
import type { ControlPlanePlugin, RunningControlPlanePlugin } from "./plugin-api.js";

function object(value: unknown): value is Record<string, unknown> { return value !== null && typeof value === "object" && !Array.isArray(value); }
async function readControlPlaneSelection(path: string): Promise<readonly unknown[]> {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const metadata = await file.stat();
    if (!metadata.isFile() || metadata.uid !== process.geteuid?.() || (metadata.mode & 0o077) !== 0 || metadata.nlink !== 1 || metadata.size > 1024 * 1024) {
      throw new Error("control-plane configuration must be a private user-owned regular file of at most 1 MiB");
    }
    const manifest: unknown = JSON.parse(await file.readFile("utf8"));
    if (!object(manifest) || manifest.schemaVersion !== 1 || Object.keys(manifest).some((key) => !["schemaVersion", "plugins"].includes(key))
      || !Array.isArray(manifest.plugins) || manifest.plugins.length > 32) throw new Error("invalid control-plane configuration");
    return manifest.plugins;
  } finally { await file.close(); }
}

async function readEnabledControlPlanePlugins(home: string): Promise<ReadonlySet<string>> {
  const text = await readFile(join(home, "plugins.json"), "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  });
  if (text === undefined) return new Set();
  const installed: unknown = JSON.parse(text);
  if (!object(installed) || installed.schemaVersion !== 1 || !Array.isArray(installed.plugins)
    || !installed.plugins.every((name: unknown): name is string => typeof name === "string")) throw new Error("invalid installed control-plane plugin manifest");
  return new Set(installed.plugins);
}

export async function startControlPlaneFile(path: string, signal: AbortSignal, environment: NodeJS.ProcessEnv = process.env): Promise<RunningControlPlanePlugin> {
  const plugins = await readControlPlaneSelection(path);
  const home = resolve(environment.DIM_CONTROL_PLANE_PLUGIN_HOME ?? join(environment.DIM_DATA_HOME
    ?? join(environment.XDG_DATA_HOME ?? join(environment.HOME ?? homedir(), ".local", "share"), "dim"), "control-plane", "runtime", "current"));
  if (plugins.length === 0) return startControlPlanePlugins([], signal);
  const enabled = await readEnabledControlPlanePlugins(home);
  const selected: { package: string; config: unknown }[] = [];
  for (const entry of plugins) {
    if (!object(entry) || typeof entry.package !== "string" || !/^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/.test(entry.package)
      || !Object.hasOwn(entry, "config") || Object.keys(entry).some((key) => !["package", "config"].includes(key))) {
      throw new Error("control-plane plugins must select explicitly installed scoped packages and configuration");
    }
    if (!enabled.has(entry.package)) throw new Error(`control-plane plugin '${entry.package}' is not enabled in ${home}`);
    selected.push({ package: entry.package, config: entry.config });
  }
  const entries: ControlPlanePluginEntry[] = [];
  const installed = createRequire(join(home, "package.json"));
  for (const entry of selected) {
    signal.throwIfAborted();
    const plugin = await loadInstalledControlPlanePlugin(home, entry.package, installed);
    entries.push({ plugin, config: entry.config });
  }
  return startControlPlanePlugins(entries, signal);
}

async function loadInstalledControlPlanePlugin(home: string, specifier: string, installed: NodeJS.Require): Promise<ControlPlanePlugin> {
  const packageDirectory = await realpath(join(home, "node_modules", specifier)).catch((cause: unknown) => {
    throw new Error(`control-plane plugin '${specifier}' is not installed in ${home}`, { cause });
  });
  const entryPath = await realpath(installed.resolve(specifier));
  const packageRelative = relative(packageDirectory, entryPath);
  if (packageRelative === ".." || packageRelative.startsWith("../") || isAbsolute(packageRelative)) {
    throw new Error(`control-plane plugin '${specifier}' resolves outside its installed package`);
  }
  // The private manifest selects installed plugins at runtime.
  const module: unknown = await import(pathToFileURL(entryPath).href);
  if (!object(module) || !object(module.controlPlanePlugin) || module.controlPlanePlugin.apiVersion !== 1
    || typeof module.controlPlanePlugin.name !== "string" || typeof module.controlPlanePlugin.configure !== "function") {
    throw new Error(`${specifier} does not export a controlPlanePlugin`);
  }
  return module.controlPlanePlugin as ControlPlanePlugin;
}

export async function runControlPlaneCli(args: readonly string[]): Promise<void> {
  if (args.length !== 2 || args[0] !== "run" || !args[1]) throw new Error("usage: dim-control-plane run FILE");
  const shutdown = new AbortController();
  const stop = () => shutdown.abort();
  process.once("SIGTERM", stop); process.once("SIGINT", stop);
  let service: RunningControlPlanePlugin | undefined;
  try {
    service = await startControlPlaneFile(args[1], shutdown.signal);
    if (!shutdown.signal.aborted) await new Promise<void>((resolve) => shutdown.signal.addEventListener("abort", () => resolve(), { once: true }));
  } finally {
    process.off("SIGTERM", stop); process.off("SIGINT", stop);
    await service?.close();
  }
}
const invoked = process.argv[1];
const invokedPath = invoked === undefined ? undefined : await realpath(invoked).catch(() => undefined);
if (invokedPath !== undefined && invokedPath === await realpath(fileURLToPath(import.meta.url))) {
  runControlPlaneCli(process.argv.slice(2)).catch((error: unknown) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2; });
}
