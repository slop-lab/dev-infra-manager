import { readFile } from "node:fs/promises";
import path from "node:path";
import { UserError } from "../errors.js";

export async function readInstalledPluginJson(file: string): Promise<unknown> {
  const text = await readFile(file, "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  });
  return text === undefined ? undefined : JSON.parse(text);
}

export async function readInstalledPluginNames(home: string): Promise<readonly string[]> {
  const manifest = await readInstalledPluginJson(path.join(home, "plugins.json"));
  if (manifest === undefined) return [];
  if (!record(manifest) || manifest.schemaVersion !== 1 || !Array.isArray(manifest.plugins)
    || !manifest.plugins.every((name: unknown): name is string => typeof name === "string" && name.length > 0)) {
    throw new UserError("invalid installed DIM plugin manifest");
  }
  return manifest.plugins;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
