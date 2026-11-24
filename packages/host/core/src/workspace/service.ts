import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { MissingRecordError, UserError } from "../errors.js";
import type { RunOptions } from "../types.js";
import { workspaceImageReference } from "../workspaceImageReference.js";
import type { AcquiredWorkspaceSource, WorkspaceRecord, WorkspaceResources, WorkspaceSource, WorkspaceView } from "./models.js";
import { WorkspaceStore, validateResources, workspaceName } from "./store.js";
import { validateWorkspacePort } from "./portBridge.js";
import type { WorkspaceRuntimeUsage, WorkspaceUsage } from "./resourceUsage.js";

export interface WorkspaceRuntime {
  inspect(record: WorkspaceRecord): Promise<{ running: boolean } | undefined>;
  /** Read-only measurements for runtime-owned resources. No guest commands or lifecycle hooks. */
  usage?(record: WorkspaceRecord): Promise<WorkspaceRuntimeUsage>;
  create(record: WorkspaceRecord): Promise<void>;
  start(record: WorkspaceRecord): Promise<void>;
  stop(record: WorkspaceRecord): Promise<void>;
  remove(record: WorkspaceRecord, options: { keepData: boolean }): Promise<void>;
  updateResources(record: WorkspaceRecord, resources: WorkspaceResources): Promise<{ recreated: boolean }>;
  seed(record: WorkspaceRecord, directory: string): Promise<void>;
  exec(record: WorkspaceRecord, command: string[], options?: RunOptions): Promise<number>;
  copy?(record: WorkspaceRecord, operation: WorkspaceRuntimeCopy, options?: RunOptions): Promise<number>;
  connect(record: WorkspaceRecord, port: number, options?: WorkspaceConnectOptions): Promise<number>;
  resolveTarget?(record: WorkspaceRecord, target: WorkspaceRuntimeTarget): Promise<ResolvedWorkspaceRuntimeTarget>;
  /** Host address reachable from this guest; used only for scoped service bridges. */
  hostGateway?(record: WorkspaceRecord): Promise<string>;
}

export interface WorkspaceRuntimeTarget {
  readonly containers: readonly string[];
  readonly port: number;
  readonly protocol: "http" | "https" | "tcp";
}

export interface ResolvedWorkspaceRuntimeTarget {
  readonly protocol: WorkspaceRuntimeTarget["protocol"];
  readonly host: string;
  readonly port: number;
  readonly fingerprint: string;
}

export interface WorkspaceConnectOptions extends Pick<RunOptions, "stdin" | "stdout" | "stderr" | "signal"> {
  /** A long-lived forward must not follow a reused workspace name. */
  workspaceId?: string;
}

export interface WorkspaceExecOptions extends RunOptions { workspaceId?: string }
export interface WorkspaceRuntimeCopy { readonly command: string[]; readonly token: string; readonly path: string }
export interface WorkspaceCopyOptions extends RunOptions { workspaceId: string; token: string; path: string }

export interface CreateWorkspaceInput {
  name: string;
  source: WorkspaceSource;
  image?: string;
  runtime?: string;
  resources?: Partial<WorkspaceResources>;
  git?: { name: string; email: string };
}

export type AcquireSource = (input: { source: WorkspaceSource; destination: string }) => Promise<AcquiredWorkspaceSource>;

/** One host-local application path, shared by local, SSH and future UI callers. */
export class WorkspaceService {
  constructor(readonly store: WorkspaceStore, private readonly runtime: WorkspaceRuntime, private readonly acquireSource: AcquireSource) {}

  async list(): Promise<WorkspaceView[]> {
    return Promise.all((await this.store.list()).map((record) => this.observe(record)));
  }
  async show(name: string): Promise<WorkspaceView> { return this.observe(await this.store.read(workspaceName(name))); }

  /** Host-only observation bound to the immutable record ID, even if the name is later reused. */
  async usage(name: string, expectedWorkspaceId?: string): Promise<WorkspaceUsage> {
    const record = await this.store.read(workspaceName(name));
    this.requireIdentity(record, expectedWorkspaceId);
    const sample: WorkspaceRuntimeUsage = await this.runtime.usage?.(record) ?? { status: "unsupported" };
    return { ...sample, workspaceId: record.id, runtime: record.runtime };
  }

  private async observe(record: WorkspaceRecord): Promise<WorkspaceView> {
    try {
      const actual = await this.runtime.inspect(record);
      return { ...record, runtimeStatus: actual === undefined ? "missing" : actual.running ? "running" : "stopped" };
    } catch (error) {
      return { ...record, runtimeStatus: "unavailable", runtimeError: error instanceof Error ? error.message : String(error) };
    }
  }

  async create(input: CreateWorkspaceInput): Promise<WorkspaceRecord> {
    const name = workspaceName(input.name);
    const runtime = input.runtime ?? "container";
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(runtime)) throw new UserError("invalid workspace runtime name");
    const resources = validateResources({ cpuCount: "2", memory: "4g", pidsLimit: "2048", ...input.resources });
    return this.store.withLock(name, async () => {
      try { await this.store.read(name); throw new UserError(`workspace '${name}' already exists`); }
      catch (error) { if (!(error instanceof MissingRecordError)) throw error; }
      await mkdir(path.join(this.store.root, "staging"), { recursive: true, mode: 0o700 });
      const staging = await mkdtemp(path.join(this.store.root, "staging", "source-"));
      try {
        let source: AcquiredWorkspaceSource;
        try { source = await this.stage("acquire source", () => this.acquireSource({ source: input.source, destination: path.join(staging, "checkout") })); }
        catch (error) { throw this.failure("create", name, error); }
        const now = new Date().toISOString();
        let record: WorkspaceRecord = {
          schemaVersion: 10, id: randomUUID(), name, source, runtime,
          image: input.image ?? workspaceImageReference(process.env.DIM_WORKSPACE_IMAGE), resources,
          git: input.git ?? { name: "DIM developer", email: "developer@dim.local" },
          initialized: false, phase: "creating", createdAt: now, updatedAt: now
        };
        await this.store.write(record);
        try {
          await this.stage("create runtime", () => this.runtime.create(record));
          await this.stage("start runtime", () => this.runtime.start(record));
          await this.stage("seed checkout", () => this.runtime.seed(record, path.join(staging, "checkout")));
          record = await this.publish(record, { phase: "running", initialized: true });
          return record;
        } catch (error) { await this.fail(record, error); throw this.failure("create", name, error); }
      } finally { await rm(staging, { recursive: true, force: true }); }
    });
  }

  start(name: string, expectedWorkspaceId?: string): Promise<WorkspaceRecord> {
    return this.change(name, "start", async (record) => {
      await this.stage("start runtime", () => this.runtime.start(record));
      return this.publish(record, { phase: "running" });
    }, (record) => { this.requireInitialized(record); this.requireIdentity(record, expectedWorkspaceId); });
  }

  stop(name: string, expectedWorkspaceId?: string): Promise<WorkspaceRecord> {
    return this.change(name, "stop", async (record) => {
      await this.stage("stop runtime", () => this.runtime.stop(record));
      return this.publish(record, { phase: "stopped" });
    }, (record) => this.requireIdentity(record, expectedWorkspaceId));
  }

  restart(name: string, expectedWorkspaceId?: string): Promise<WorkspaceRecord> {
    return this.change(name, "restart", async (record) => {
      await this.stage("stop runtime", () => this.runtime.stop(record));
      await this.stage("start runtime", () => this.runtime.start(record));
      return this.publish(record, { phase: "running" });
    }, (record) => { this.requireInitialized(record); this.requireIdentity(record, expectedWorkspaceId); });
  }

  recreate(name: string, expectedWorkspaceId?: string): Promise<WorkspaceRecord> {
    return this.change(name, "recreate", async (record) => {
      // Workspace identity/storage remain; the container is replaced. No source reset.
      await this.stage("retain workspace data", () => this.runtime.remove(record, { keepData: true }));
      await this.stage("create replacement runtime", () => this.runtime.create(record));
      await this.stage("start replacement runtime", () => this.runtime.start(record));
      return this.publish(record, { phase: "running" });
    }, (record) => { this.requireInitialized(record); this.requireIdentity(record, expectedWorkspaceId); });
  }

  resources(name: string, changes: Partial<WorkspaceResources>, expectedWorkspaceId?: string): Promise<{ workspace: WorkspaceRecord; recreated: boolean }> {
    let resources: WorkspaceResources;
    return this.change(name, "resources", async (record) => {
      const result = await this.stage("apply resource limits", () => this.runtime.updateResources(record, resources));
      return { workspace: await this.publish(record, { resources }), recreated: result.recreated };
    }, (record) => { this.requireIdentity(record, expectedWorkspaceId); resources = validateResources({ ...record.resources, ...changes }); });
  }

  async discard(name: string, expectedWorkspaceId?: string): Promise<void> {
    await this.change(name, "discard", async (record) => {
      await this.publish(record, { phase: "discarding" });
      await this.stage("remove runtime and workspace data", () => this.runtime.remove(record, { keepData: false }));
      await this.store.remove(name);
    }, (record) => this.requireIdentity(record, expectedWorkspaceId));
  }

  async exec(name: string, command: string[], options: WorkspaceExecOptions = {}): Promise<number> {
    if (!command.length || command.some((argument) => typeof argument !== "string" || argument.includes("\0"))) {
      throw new UserError("provide a command to execute in the workspace");
    }
    const record = await this.store.read(workspaceName(name));
    this.requireIdentity(record, options.workspaceId);
    this.requireInitialized(record);
    if (record.phase !== "running") throw new UserError(`workspace '${name}' is ${record.phase}; run dim start ${name}`);
    return this.runtime.exec(record, command, options);
  }

  async copy(name: string, command: string[], options: WorkspaceCopyOptions): Promise<number> {
    if (!command.length || command.some((argument) => typeof argument !== "string" || argument.includes("\0"))) {
      throw new UserError("workspace copy requires a helper command");
    }
    const selected = workspaceName(name);
    return this.store.withLock(selected, async () => {
      const record = await this.store.read(selected);
      this.requireIdentity(record, options.workspaceId);
      this.requireInitialized(record);
      if (record.phase !== "running") throw new UserError(`workspace '${name}' is ${record.phase}; run dim start ${name}`);
      if (!this.runtime.copy) throw new UserError(`workspace runtime '${record.runtime}' does not support safe copy cancellation`);
      return this.runtime.copy(record, { command, token: options.token, path: options.path }, options);
    });
  }

  async connect(name: string, port: number, options: WorkspaceConnectOptions = {}): Promise<number> {
    validateWorkspacePort(port);
    const record = await this.store.read(workspaceName(name));
    this.requireInitialized(record);
    if (options.workspaceId !== undefined && options.workspaceId !== record.id) {
      throw new UserError(`workspace '${name}' was replaced; restart forwarding to connect to its new identity`);
    }
    if (record.phase !== "running") throw new UserError(`workspace '${name}' is ${record.phase}; run dim start ${name}`);
    return this.runtime.connect(record, port, options);
  }

  private async change<T>(name: string, operation: string, action: (record: WorkspaceRecord) => Promise<T>, validate: (record: WorkspaceRecord) => void = () => {}): Promise<T> {
    workspaceName(name);
    return this.store.withLock(name, async () => {
      const record = await this.store.read(name);
      validate(record);
      try { return await action(record); }
      catch (error) { await this.fail(record, error); throw this.failure(operation, name, error); }
    });
  }

  private requireInitialized(record: WorkspaceRecord): void {
    if (!record.initialized) throw new UserError(`workspace '${record.name}' initialization did not complete; inspect its error before discarding and creating it again`);
  }

  private requireIdentity(record: WorkspaceRecord, expectedWorkspaceId?: string): void {
    if (expectedWorkspaceId !== undefined && record.id !== expectedWorkspaceId) throw new UserError("workspace identity changed; the old session cannot control its replacement");
  }

  private async publish(record: WorkspaceRecord, changes: Partial<WorkspaceRecord>): Promise<WorkspaceRecord> {
    const next = { ...record, ...changes, updatedAt: new Date().toISOString() };
    if (next.initialized) delete next.error;
    await this.store.write(next);
    return next;
  }

  private async fail(record: WorkspaceRecord, error: unknown): Promise<void> {
    await this.store.write({ ...record, phase: "error", error: error instanceof Error ? error.message : String(error), updatedAt: new Date().toISOString() });
  }

  private failure(operation: string, name: string, error: unknown): UserError {
    return new UserError(`workspace ${operation} '${name}': ${error instanceof Error ? error.message : String(error)}`);
  }

  private async stage<T>(name: string, action: () => Promise<T>): Promise<T> {
    try { return await action(); }
    catch (error) { throw new UserError(`at ${name}: ${error instanceof Error ? error.message : String(error)}`, { cause: error }); }
  }
}
