import { acquisitionOperation, type AcquisitionProcessMetrics } from "./acquisitionDiagnostics.js";
import type { Writable } from "node:stream";
import { spawn, type ChildProcess } from "node:child_process";
import { lstat, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ASKPASS = `#!/bin/sh
case "$1" in
  Username*) printf '%s\\n' "$DIM_NATIVE_GIT_READER_USERNAME" ;;
  Password*) printf '%s\\n' "$DIM_NATIVE_GIT_READER_PASSWORD" ;;
  *) exit 1 ;;
esac
`;

export type GitProcessOptions = {
  readonly executable: string;
  readonly temporaryRoot: string;
  readonly objectFormat: GitObjectFormat;
  readonly username: string;
  readonly password: string;
  readonly timeoutMilliseconds: number;
  readonly diagnostics?: Writable;
  readonly credentialProvider?: (signal: AbortSignal) => Promise<{ readonly username: string; readonly password: string }>;
};

export type GitObjectFormat = "sha1" | "sha256";

export type DisposableGit = {
  readonly repository: string;
  readonly objectFormat: GitObjectFormat;
  readObject(type: GitObjectType, objectId: string, maximumBytes: number, signal: AbortSignal): Promise<GitObjectRead>;
  run(args: readonly string[], maximumOutputBytes: number, signal: AbortSignal): Promise<Buffer>;
  runAuthenticated(args: readonly string[], maximumOutputBytes: number, signal: AbortSignal): Promise<Buffer>;
  close(): Promise<void>;
};

type GitObjectType = "commit" | "tree" | "blob";
type GitObjectRead = Buffer | "missing" | "wrong-type" | "byte-limit";

type GitInvocation = {
  readonly executable: string;
  readonly args: readonly string[];
  readonly environment: NodeJS.ProcessEnv;
  readonly maximumOutputBytes: number;
  readonly timeoutMilliseconds: number;
  readonly signal: AbortSignal;
  readonly authenticated?: boolean;
  readonly metrics?: AcquisitionProcessMetrics;
};

export async function openDisposableGit(options: GitProcessOptions, signal: AbortSignal): Promise<DisposableGit> {
  const rootMetadata = await lstat(options.temporaryRoot);
  if (!rootMetadata.isDirectory() || rootMetadata.isSymbolicLink()
    || rootMetadata.uid !== effectiveUserId() || (rootMetadata.mode & 0o077) !== 0) {
    throw new NativeGitProcessError("native Git temporary root is not private");
  }
  const root = await mkdtemp(join(options.temporaryRoot, "candidate-"));
  const repository = join(root, "objects.git");
  const askpass = join(root, "askpass");
  const lifetime = new AbortController();
  const commands = new Set<Promise<Buffer>>();
  let batch: GitObjectBatch | undefined;
  let cleanup: Promise<void> | undefined;
  const environment = gitEnvironment();
  function command(args: readonly string[], maximumOutputBytes: number, commandSignal: AbortSignal,
    credentials?: Pick<GitProcessOptions, "username" | "password">, metrics?: AcquisitionProcessMetrics): Promise<Buffer> {
    const running = runGit({
      executable: options.executable, args, maximumOutputBytes, signal: commandSignal,
      timeoutMilliseconds: options.timeoutMilliseconds,
      environment: credentials === undefined ? environment : { ...environment, GIT_ASKPASS: askpass,
        DIM_NATIVE_GIT_READER_USERNAME: credentials.username, DIM_NATIVE_GIT_READER_PASSWORD: credentials.password },
      ...(credentials === undefined ? {} : { authenticated: true }),
      ...(metrics === undefined ? {} : { metrics })
    });
    commands.add(running);
    return running.finally(() => { commands.delete(running); });
  }
  const operation = {
    repository,
    objectFormat: options.objectFormat,
    readObject: (type: GitObjectType, objectId: string, maximumBytes: number, operationSignal: AbortSignal) =>
      acquisitionOperation("object-verification", async () => {
        if (lifetime.signal.aborted || operationSignal.aborted) throw abortedGitOperation();
        batch ??= openObjectBatch(options.executable, repository, environment, options.objectFormat, options.timeoutMilliseconds);
        return batch.read(type, objectId, maximumBytes, operationSignal);
      }),
    run: (args: readonly string[], maximumOutputBytes: number, operationSignal: AbortSignal) =>
      acquisitionOperation("object-verification", () => command(args, maximumOutputBytes,
        AbortSignal.any([lifetime.signal, operationSignal]))),
    runAuthenticated: async (args: readonly string[], maximumOutputBytes: number, operationSignal: AbortSignal) => {
      const commandSignal = AbortSignal.any([lifetime.signal, operationSignal]);
      const credential = await acquisitionOperation("credential-acquisition", async () => {
        if (commandSignal.aborted) throw abortedGitOperation();
        return await options.credentialProvider?.(commandSignal) ?? options;
      }, options.diagnostics);
      const metrics: AcquisitionProcessMetrics = { stdoutBytes: 0, stderrBytes: 0, exitCode: null, timeoutMilliseconds: options.timeoutMilliseconds };
      return acquisitionOperation(args.includes("ls-remote") ? "protected-head" : args.includes("--depth=2") ? "source-context-fetch" : "candidate-fetch",
        () => command(args, maximumOutputBytes, commandSignal, credential, metrics), options.diagnostics, metrics);
    },
    close: () => cleanup ??= (async () => {
      lifetime.abort();
      await Promise.all([batch?.close(), Promise.allSettled(commands)]);
      await rm(root, { recursive: true, force: true });
    })()
  } satisfies DisposableGit;
  try {
    await writeFile(askpass, ASKPASS, { encoding: "utf8", flag: "wx", mode: 0o700 });
    await operation.run([
      "init", "--bare", "--quiet", `--object-format=${options.objectFormat}`, repository
    ], 4096, signal);
    return operation;
  } catch (error) {
    await operation.close();
    throw error;
  }
}

function abortedGitOperation(): NativeGitProcessError {
  return new NativeGitProcessError("native Git operation was aborted", "aborted");
}

function killGitProcess(child: ChildProcess): void {
  if (child.pid === undefined) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ESRCH")) child.kill("SIGKILL");
  }
}

type GitObjectBatch = Pick<DisposableGit, "close"> & {
  read(type: GitObjectType, objectId: string, maximumBytes: number, signal: AbortSignal): Promise<GitObjectRead>;
};

/** One in-flight object; check identity, raw type and size before asking Git to emit its bytes. */
function openObjectBatch(executable: string, repository: string, environment: NodeJS.ProcessEnv,
  objectFormat: GitObjectFormat, timeoutMilliseconds: number): GitObjectBatch {
  const child = spawn(executable, ["--no-replace-objects", "--git-dir", repository, "cat-file", "--batch-command"], {
    detached: true, env: environment, stdio: ["pipe", "pipe", "pipe"]
  });
  const objectIdLength = objectFormat === "sha1" ? 40 : 64;
  // At most 64 hex digits, two spaces, a type and a uintmax_t decimal size.
  const header = Buffer.allocUnsafe(96);
  let active: Promise<GitObjectRead> | undefined;
  let pending: { receive(chunk: Buffer): void; reject(error: NativeGitProcessError): void } | undefined;
  let failure: NativeGitProcessError | undefined;
  let errorBytes = 0;
  const stop = (error: NativeGitProcessError): void => {
    if (failure !== undefined) return;
    failure = error;
    killGitProcess(child);
  };
  const invalidFrame = (): void => stop(new NativeGitProcessError("native Git object response is malformed"));
  const closed = new Promise<void>((resolve) => {
    child.once("close", () => {
      failure ??= new NativeGitProcessError("native Git object reader exited");
      pending?.reject(failure);
      pending = undefined;
      resolve();
    });
  });
  child.once("error", () => stop(new NativeGitProcessError("native Git object reader could not start", "process-unavailable")));
  child.stdin.on("error", () => stop(new NativeGitProcessError("native Git object input failed")));
  child.stdout.on("error", () => stop(new NativeGitProcessError("native Git object output failed")));
  child.stderr.on("error", () => stop(new NativeGitProcessError("native Git object error output failed")));
  child.stderr.on("data", (chunk: Buffer) => {
    errorBytes += chunk.length;
    if (errorBytes > 64 * 1024) stop(new NativeGitProcessError("native Git error output exceeded its limit", "output-limit"));
  });
  child.stdout.on("data", (chunk: Buffer) => {
    if (failure !== undefined) return;
    if (pending === undefined) invalidFrame();
    else pending.receive(chunk);
  });

  function request(type: GitObjectType, objectId: string, maximumBytes: number, signal: AbortSignal): Promise<GitObjectRead> {
    return new Promise((resolve, reject) => {
      const abort = () => stop(abortedGitOperation());
      const timer = setTimeout(() => stop(new NativeGitProcessError("native Git operation timed out", "timeout")), timeoutMilliseconds);
      timer.unref();
      signal.addEventListener("abort", abort, { once: true });
      function done(): void {
        pending = undefined;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
      const complete = (value: GitObjectRead): void => { done(); resolve(value); };
      let headerBytes = 0;
      let expectedHeader: string | undefined;
      let size = 0;
      let inContents = false;
      let body: Buffer | undefined;
      let bodyBytes = 0;
      pending = {
        reject(error) { done(); reject(error); },
        receive(chunk) {
          let offset = 0;
          if (!inContents) {
            const newline = chunk.indexOf(0x0a);
            const count = newline === -1 ? chunk.length : newline;
            if (headerBytes + count > header.length) return invalidFrame();
            if (newline === -1 || headerBytes !== 0) {
              chunk.copy(header, headerBytes, 0, count);
              headerBytes += count;
            }
            if (newline === -1) return;
            const line = headerBytes === 0 ? chunk.toString("latin1", 0, count) : header.toString("latin1", 0, headerBytes);
            offset = newline + 1;
            if (expectedHeader === undefined) {
              if (offset !== chunk.length) return invalidFrame();
              if (line === `${objectId} missing`) return complete("missing");
              const match = /^([0-9a-f]+) (commit|tree|blob|tag) (0|[1-9][0-9]*)$/.exec(line);
              if (match?.[1] !== objectId || match[0] !== line) return invalidFrame();
              if (match[2] !== type) return complete("wrong-type");
              size = Number(match[3]);
              if (!Number.isSafeInteger(size) || size > maximumBytes) return complete("byte-limit");
              expectedHeader = line;
              headerBytes = 0;
              child.stdin.write(`contents ${objectId}\n`, "ascii");
              return;
            }
            if (line !== expectedHeader) return invalidFrame();
            inContents = true;
          }
          if (offset === chunk.length) return;
          const available = chunk.length - offset;
          if (body === undefined && available > size) {
            if (available !== size + 1 || chunk[offset + size] !== 0x0a) return invalidFrame();
            return complete(chunk.subarray(offset, offset + size));
          }
          body ??= Buffer.allocUnsafe(size);
          const count = Math.min(size - bodyBytes, available);
          chunk.copy(body, bodyBytes, offset, offset + count);
          bodyBytes += count;
          offset += count;
          if (offset === chunk.length) return;
          if (offset + 1 !== chunk.length || chunk[offset] !== 0x0a) return invalidFrame();
          complete(body);
        }
      };
      child.stdin.write(`info ${objectId}\n`, "ascii");
    });
  }

  return {
    async read(type: GitObjectType, objectId: string, maximumBytes: number, signal: AbortSignal): Promise<GitObjectRead> {
      if (objectId.length !== objectIdLength || /[^0-9a-f]/.test(objectId)) {
        throw new NativeGitProcessError("native Git object identifier is invalid");
      }
      // Serialize callers; never pipeline payloads or retain objects for the next read.
      while (active !== undefined) await active.catch(() => {});
      if (signal.aborted) throw abortedGitOperation();
      if (failure !== undefined) {
        await closed;
        throw failure;
      }
      if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0) return "byte-limit";
      const reading = request(type, objectId, maximumBytes, signal);
      active = reading;
      try { return await reading; }
      finally { active = undefined; }
    },
    close() {
      stop(abortedGitOperation());
      return closed;
    }
  };
}

function gitEnvironment(): NodeJS.ProcessEnv {
  const settings = [
    ["credential.helper", ""],
    ["credential.useHttpPath", "true"],
    ["http.followRedirects", "false"],
    ["protocol.allow", "never"],
    ["protocol.http.allow", "always"],
    ["protocol.https.allow", "always"],
    ["fetch.fsckObjects", "true"],
    ["transfer.fsckObjects", "true"],
    ["core.hooksPath", "/dev/null"],
    ["http.maxRequests", "1"],
    ["protocol.version", "2"]
  ] as const;
  return {
    LC_ALL: "C",
    HOME: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_TERMINAL_PROMPT: "0",
    GIT_PROTOCOL_FROM_USER: "0",
    GIT_CONFIG_COUNT: String(settings.length),
    ...Object.fromEntries(settings.flatMap(([key, value], index) => [
      [`GIT_CONFIG_KEY_${index}`, key],
      [`GIT_CONFIG_VALUE_${index}`, value]
    ]))
  };
}

function runGit(input: GitInvocation): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (input.signal.aborted) {
      if (input.metrics !== undefined) input.metrics.termination = "aborted";
      reject(abortedGitOperation());
      return;
    }
    const child = spawn(input.executable, input.args, {
      detached: true, env: input.environment, stdio: ["ignore", "pipe", "pipe"]
    });
    const output: Buffer[] = [];
    let outputBytes = 0;
    let errorBytes = 0;
    let settled = false;
    let failure: NativeGitProcessError | undefined;
    const errors: Buffer[] = [];
    const terminate = (message: string, code: NativeGitProcessFailure): void => {
      if (settled || failure !== undefined) return;
      failure = new NativeGitProcessError(message, code);
      if (input.metrics !== undefined && (code === "timeout" || code === "aborted" || code === "output-limit" || code === "process-unavailable")) input.metrics.termination = code;
      killGitProcess(child);
    };
    const aborted = (): void => terminate("native Git operation was aborted", "aborted");
    const timer = setTimeout(() => terminate("native Git operation timed out", "timeout"), input.timeoutMilliseconds);
    timer.unref();
    input.signal.addEventListener("abort", aborted, { once: true });
    child.stdout.on("data", (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (input.metrics !== undefined) input.metrics.stdoutBytes = outputBytes;
      if (outputBytes > input.maximumOutputBytes) terminate("native Git output exceeded its limit", "output-limit");
      else output.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      errorBytes += chunk.length;
      if (input.metrics !== undefined) input.metrics.stderrBytes = errorBytes;
      if (errorBytes > 64 * 1024) terminate("native Git error output exceeded its limit", "output-limit");
      else if (input.authenticated === true) errors.push(chunk);
    });
    child.on("error", () => terminate("native Git process could not start", "process-unavailable"));
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      if (input.metrics !== undefined) input.metrics.exitCode = code;
      clearTimeout(timer);
      input.signal.removeEventListener("abort", aborted);
      if (failure !== undefined) reject(failure);
      else if (code === 0) resolve(Buffer.concat(output));
      else reject(new NativeGitProcessError("native Git operation failed",
        input.authenticated === true ? authenticatedFailure(Buffer.concat(errors).toString("utf8"), input.metrics) : "failed"));
    });
  });
}

export function effectiveUserId(): number {
  const userId = process.geteuid?.();
  if (userId === undefined) throw new NativeGitProcessError("native Git candidate reads require Linux user identity");
  return userId;
}

// Inspect bounded stderr in memory only. Neither the error nor its cause retains it.
// These indicate what Git observed, not whether a request is safe to retry.
function remoteFailure(stderr: string): AcquisitionProcessMetrics["remoteFailure"] {
  // Match Git's own C-locale diagnostics, not an error substring in a remote message.
  const discovery = /^fatal: unable to access '[^\r\n]+': The requested URL returned error: ([3-5][0-9]{2})\r?$/m.exec(stderr)?.[1];
  if (discovery !== undefined) return { kind: "http", request: "discovery", status: Number(discovery) };
  const rpc = /^error: RPC failed; HTTP ([3-5][0-9]{2}) curl 22(?: [^\r\n]*)?\r?$/m.exec(stderr)?.[1];
  if (rpc !== undefined) return { kind: "http", request: "rpc", status: Number(rpc) };
  if (/^fatal: (?:protocol error: |remote-curl: )bad line length character: /m.test(stderr)) return { kind: "invalid-protocol" };
  if (/^fatal: repository '[^\r\n]+' not found\r?$/m.test(stderr)) return { kind: "repository-not-found" };
  return undefined;
}

function authenticatedFailure(stderr: string, metrics?: AcquisitionProcessMetrics): NativeGitProcessFailure {
  const remote = metrics === undefined ? undefined : remoteFailure(stderr);
  if (metrics !== undefined && remote !== undefined) metrics.remoteFailure = remote;
  if (/Authentication failed|The requested URL returned error: (?:401|403)\b|could not read (?:Username|Password)/.test(stderr)) return "auth-denied";
  if (/Could not resolve (?:host|proxy):|Failed to connect to |Couldn.t connect to server|Connection (?:reset by peer|refused)|Empty reply from server|The requested URL returned error: (?:408|429|5[0-9]{2})\b|HTTP\/2 stream .* was not closed cleanly|Recv failure:|Send failure:/.test(stderr)) return "transport";
  return "failed";
}

export type NativeGitProcessFailure = "auth-denied" | "transport" | "timeout" | "aborted"
  | "output-limit" | "process-unavailable" | "failed";

export class NativeGitProcessError extends Error {
  readonly name = "NativeGitProcessError";
  constructor(message: string, readonly code: NativeGitProcessFailure = "failed") { super(message); }
}
