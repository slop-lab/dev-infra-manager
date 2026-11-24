import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { isAbsolute, join, posix } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("../../", import.meta.url));
const usage = "usage: just check-quality [--full | --staged | --working-tree | --changed --base REF [--head REF]] [--format stylish|json]";
const modes = ["full", "staged", "working-tree", "changed"] as const;
type Mode = (typeof modes)[number];

// These are the parts of the reviewed QG API consumed by DIM. QG is installed
// separately, so the main workspace does not resolve its TypeScript declarations.
interface QualityFileSystem {
  exists(path: string): Promise<boolean>;
  isFile(path: string): Promise<boolean>;
  isDirectory(path: string): Promise<boolean>;
  readDirectory(path: string): Promise<{
    name: string;
    path: string;
    type: "file" | "directory" | "symlink" | "other";
  }[]>;
  readFile(path: string): Promise<string>;
  readFileBytes(path: string): Promise<Uint8Array>;
}

interface RunOptions {
  root: string;
  mode: "full" | "changed";
  staged: boolean;
  workingTree: boolean;
  base?: string;
  head?: string;
  rules: readonly unknown[];
  config: unknown;
  fs?: QualityFileSystem;
}

interface RunResult {
  diagnostics: readonly {
    severity: "info" | "warning" | "error";
    path?: string;
    message: string;
    ruleId: string;
  }[];
}

function resolveRange(mode: Mode, base?: string, head?: string): Pick<RunOptions, "base" | "head"> {
  if (mode !== "changed") {
    if (base !== undefined || head !== undefined) throw new Error(usage);
    return {};
  }
  if (!base || head === "") throw new Error(usage);
  const resolveCommit = (ref: string) => execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  return { base: resolveCommit(base), head: resolveCommit(head ?? "HEAD") };
}

function repositoryFiles(fs: QualityFileSystem): QualityFileSystem {
  // Keep tracked files even if ignored, so the Git hygiene rules still report them.
  const paths = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate"], {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
  }).split("\0");
  const visible = new Set(["."]);
  for (const file of paths) {
    if (!file) continue;
    visible.add(file);
    for (let directory = posix.dirname(file); !visible.has(directory); directory = posix.dirname(directory)) {
      visible.add(directory);
    }
  }
  const contains = (path: string) => visible.has(posix.normalize(path));
  const requireVisible = (path: string) => {
    if (!contains(path)) throw new Error(`Quality rule requested a path outside the Git-visible source tree: ${path}`);
  };
  return {
    async exists(path) { return contains(path) && fs.exists(path); },
    async isFile(path) { return contains(path) && fs.isFile(path); },
    async isDirectory(path) { return contains(path) && fs.isDirectory(path); },
    async readDirectory(path) {
      return contains(path) ? (await fs.readDirectory(path)).filter(entry => contains(entry.path)) : [];
    },
    async readFile(path) { requireVisible(path); return fs.readFile(path); },
    async readFileBytes(path) { requireVisible(path); return fs.readFileBytes(path); },
  };
}

async function loadProfile() {
  const installer = process.env.DIM_QG_INSTALLER;
  if (!installer || !isAbsolute(installer) || !existsSync(join(installer, "node_modules/@slop-lab/qg/package.json"))) {
    throw new Error("Quality check requires the reviewed installed QG bundle: set DIM_QG_INSTALLER to its absolute installer directory (see .dim/qg/README.md).");
  }
  const verified = spawnSync("sha256sum", ["--check", "--strict", "--status", "--", join(root, ".dim/qg/installer.sha256")], {
    cwd: installer,
    stdio: "ignore",
  });
  if (verified.error) throw verified.error;
  if (verified.status !== 0) throw new Error("Quality check refused an installer that does not match .dim/qg/installer.sha256.");

  const fromInstaller = createRequire(join(installer, "package.json"));
  const fromQg = createRequire(fromInstaller.resolve("@slop-lab/qg/package.json"));
  // The installer path is selected by the operator, outside the main workspace.
  const importQgDependency = (name: string) => import(pathToFileURL(fromQg.resolve(name)).href);
  const [core, recommended, source] = await Promise.all([
    importQgDependency("@slop-lab/qg-core") as Promise<{
      runQualityGate(options: RunOptions): Promise<RunResult>;
      NodeFileSystemProvider: new (root: string) => QualityFileSystem;
    }>,
    importQgDependency("@slop-lab/qg-rules-recommended") as Promise<{ qualityRecommendedRules: readonly unknown[] }>,
    readFile(join(root, ".dim/qg/source.yaml"), "utf8"),
  ]);
  const { parse } = fromQg("yaml") as { parse(source: string): unknown };
  return {
    runQualityGate: core.runQualityGate, NodeFileSystemProvider: core.NodeFileSystemProvider,
    rules: recommended.qualityRecommendedRules, config: parse(source),
  };
}

async function main() {
  const { values } = parseArgs({ options: {
    full: { type: "boolean" },
    staged: { type: "boolean" },
    "working-tree": { type: "boolean" },
    changed: { type: "boolean" },
    base: { type: "string" },
    head: { type: "string" },
    format: { type: "string", default: "stylish" },
    help: { type: "boolean", short: "h" },
  } });
  if (values.help) {
    console.log(usage);
    return;
  }
  const selected = modes.filter(mode => values[mode]);
  if (selected.length > 1 || (values.format !== "stylish" && values.format !== "json")) throw new Error(usage);
  const mode = selected[0] ?? "full";
  const range = resolveRange(mode, values.base, values.head);
  const { runQualityGate, NodeFileSystemProvider, rules, config } = await loadProfile();
  const result = await runQualityGate({
    root,
    mode: mode === "full" ? "full" : "changed",
    staged: mode === "staged",
    workingTree: mode === "working-tree",
    ...range,
    ...(mode === "staged" ? {} : { fs: repositoryFiles(new NodeFileSystemProvider(root)) }),
    rules,
    config,
  });
  const failed = result.diagnostics.some(({ severity }) => severity === "error");
  if (values.format === "json") {
    console.log(JSON.stringify(result, null, 2));
  } else {
    for (const { severity, path, message, ruleId } of result.diagnostics) {
      console.log(`${severity.toUpperCase()} ${path ? `${path}: ` : ""}${message} (${ruleId})`);
    }
    if (!failed) console.log("PASS");
  }
  process.exitCode = failed ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
});
