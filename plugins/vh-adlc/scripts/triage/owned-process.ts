// The controller owns one detached process group. Never signal by process name.
//
// The group the child leads is signalled after the child exits, because even a successful parent can leave a
// driver or helper behind in it. A helper can also leave the group with setsid or setpgid, so every child
// carries an owner marker in its environment, which descendants inherit, and processes that still carry it after
// the group is gone are stopped as well on Linux. Callers can require individual signals to marked processes
// on cancellation. On macOS this uses the direct child spawned with the marker, and other possible client
// processes are reported in `unattributed`. `confirmed` requires the group to be gone and no survivors or suspects.
import { existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { newestProcess, suspectProcesses, type Suspect } from "./macos-processes";

type Signal = "SIGTERM" | "SIGKILL";
export type SignalRecord = { signal: Signal; accepted: boolean; error?: string };
export type OwnedResult = {
  pid: number; exit_code: number; timed_out: boolean; reaped: boolean; signals: SignalRecord[];
  cancelled: string | null; output_limit: boolean; captured?: { stdout: Uint8Array; stderr: Uint8Array };
  group_absent: boolean; survivors: number[]; confirmed: boolean;
  /** Set only when it blocks confirmation: processes that may be the client's, never signalled, or a host that can't be scanned for them. */
  unattributed?: Suspect[] | "unavailable";
  /**
   * `pid-namespace` when the client ran in its own PID namespace, whose every process the kernel stops when
   * the client exits; `seatbelt` when every process it started ran under a sandbox-exec profile that refuses
   * writes to the caller's protected paths.
   */
  boundary: "pid-namespace" | "seatbelt" | "marker";
};
/** Paths no client process may write (with each of their parent directories), and paths inside them it still may. */
export type WriteDeny = {
  deny: string[]; allow: string[];
  /** The caller already resolved and validated every path. */ resolved?: boolean;
  /** Credential stores no process may read, write or rename; their rules come after the allows so none can override them. */
  credentials?: { directories: string[]; files: string[] };
};

export const SANDBOX_EXEC = "/usr/bin/sandbox-exec";
let seatbeltProbe: boolean | undefined;
/**
 * Whether this host can run a client under a sandbox-exec write profile (macOS). The probe must see a write
 * refused, and it fails inside another Seatbelt sandbox, because profiles do not nest.
 */
export function seatbeltAvailable(): boolean {
  if (seatbeltProbe !== undefined) return seatbeltProbe;
  seatbeltProbe = false;
  if (process.platform !== "darwin" || !existsSync(SANDBOX_EXEC)) return seatbeltProbe;
  let dir: string | undefined;
  try {
    dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-adlc-seatbelt-")));
    const target = join(dir, "probe");
    const probe = Bun.spawnSync([SANDBOX_EXEC, "-D", `D0=${dir}`, "-p", '(version 1)(allow default)(deny file-write* (subpath (param "D0")))',
      "/bin/sh", "-c", 'echo x > "$1" 2>/dev/null; [ ! -e "$1" ]', "sh", target], { stdout: "ignore", stderr: "ignore" });
    seatbeltProbe = probe.exitCode === 0 && !existsSync(target);
  } catch { seatbeltProbe = false; } finally { if (dir) rmSync(dir, { recursive: true, force: true }); }
  return seatbeltProbe;
}

/** The resolved path, following symlinks through its longest existing prefix; Seatbelt matches resolved paths. */
export function resolvedPath(path: string): string {
  try { return realpathSync(path); } catch {
    const parent = dirname(path);
    return parent === path ? path : join(resolvedPath(parent), basename(path));
  }
}
function parentsOf(path: string): string[] {
  const out: string[] = [];
  for (let at = dirname(path); ; at = dirname(at)) { out.push(at); if (dirname(at) === at) return out; }
}

/**
 * The sandbox-exec prefix for a write-deny profile. Paths travel as `-D` parameters, never inside the
 * profile text. A `literal` deny on every parent stops a process renaming a parent and writing through the
 * new path, and still lets it create other entries beside the protected paths. Later rules win, so the
 * allows carve scratch directories out of the denies.
 */
export function seatbeltPrefix(writeDeny: WriteDeny): string[] {
  const resolve = writeDeny.resolved ? (path: string) => path : resolvedPath;
  const deny = [...new Set(writeDeny.deny.map(resolve))], allow = [...new Set(writeDeny.allow.map(resolve))];
  const parents = [...new Set(deny.flatMap(parentsOf))];
  const parameters: string[] = [];
  const rules = (prefix: string, kind: "subpath" | "literal", paths: string[]) => paths.map((path, i) => {
    parameters.push("-D", `${prefix}${i}=${path}`);
    return `(${kind} (param "${prefix}${i}"))`;
  }).join(" ");
  let profile = "(version 1)(allow default)";
  if (deny.length) profile += `(deny file-write* ${rules("D", "subpath", deny)})(deny file-write* ${rules("P", "literal", parents)})`;
  if (allow.length) profile += `(allow file-write* ${rules("A", "subpath", allow)})`;
  // Credential stores: refuse reads, and refuse writes on each store and on every existing parent, so a
  // rename can't expose a store under a new path. A missing parent gets no rule: there is nothing to rename.
  const directories = [...new Set((writeDeny.credentials?.directories ?? []).map(resolve))];
  const files = [...new Set((writeDeny.credentials?.files ?? []).map(resolve))];
  if (directories.length || files.length) {
    const stores = [rules("C", "subpath", directories), rules("F", "literal", files)].filter(Boolean).join(" ");
    const storeParents = [...new Set([...directories, ...files].flatMap(parentsOf))].filter(path => existsSync(path));
    profile += `(deny file-read* ${stores})(deny file-write* ${stores})`;
    if (storeParents.length) profile += `(deny file-write* ${rules("Q", "literal", storeParents)})`;
  }
  return [SANDBOX_EXEC, ...parameters, "-p", profile];
}

/**
 * Runs a client in an unprivileged PID namespace with a /proc of its own. Bubblewrap, which Codex's Linux sandbox
 * uses, looks its child up in /proc by the namespace's process number, so with the host's /proc it cannot start (#424).
 */
const PID_NAMESPACE = ["unshare", "--user", "--map-current-user", "--pid", "--fork", "--kill-child", "--mount-proc", "--"];
let namespaceProbe: boolean | undefined;
/** Whether this host can run a client in that namespace (Linux with user namespaces, where mounting /proc is allowed). */
export function pidNamespaceAvailable(): boolean {
  if (namespaceProbe === undefined) {
    // A host without unshare at all, such as macOS, makes the spawn itself throw.
    try {
      const probe = Bun.spawnSync([...PID_NAMESPACE, "true"], { stdout: "ignore", stderr: "ignore" });
      namespaceProbe = probe.exitCode === 0;
    } catch { namespaceProbe = false; }
  }
  return namespaceProbe;
}

export const OWNER_MARKER_VARIABLE = "VH_ADLC_OWNED_PROCESS";

/** Process ids with a readable `marker`. On macOS, cleanup uses the child handle and reports suspects separately. */
export function markedProcesses(marker: string, requireEnvironment = false): number[] {
  if (process.platform === "darwin") return [];
  const needle = `${OWNER_MARKER_VARIABLE}=${marker}`;
  if (existsSync("/proc/self/environ")) {
    const found: number[] = [];
    for (const name of readdirSync("/proc")) {
      if (!/^\d+$/.test(name) || Number(name) === process.pid) continue;
      try {
        if (readFileSync(`/proc/${name}/environ`, "latin1").split("\0").includes(needle)) found.push(Number(name));
      } catch { /* gone, or not ours */ }
    }
    return found;
  }
  // The ps fallback cannot distinguish environment entries from command arguments.
  if (requireEnvironment) return [];
  const ps = Bun.spawnSync(["ps", "-axeww", "-o", "pid=,command="], { stdout: "pipe", stderr: "ignore" });
  return ps.stdout.toString().split("\n").flatMap(line => {
    const match = /^\s*(\d+)\s(.*)$/.exec(line);
    return match && Number(match[1]) !== process.pid && match[2]!.split(/\s+/).includes(needle) ? [Number(match[1])] : [];
  });
}

type Suspects = Suspect[] | "unavailable";
/** Call before the client starts. The returned scan names processes that may be the client's on macOS; elsewhere stopMarked stops them. */
function watchSuspects(marker: string): () => Suspects {
  if (process.platform !== "darwin") return () => [];
  const since = newestProcess();
  return () => since === undefined ? "unavailable" : suspectProcesses(marker, since) ?? "unavailable";
}
/** Scans until one complete scan names nothing or the deadline passes. A failed scan is final: a later one can't make up for it. */
export async function settledSuspects(scan: () => Suspects, deadline: number): Promise<Suspects> {
  let suspects = scan();
  while (suspects !== "unavailable" && suspects.length > 0 && Date.now() < deadline) {
    await Bun.sleep(20);
    if (Date.now() >= deadline) break;
    suspects = scan();
  }
  return suspects;
}

/** What a signal-0 probe of a process group tells: `unknown` when the host forbids the probe (EPERM). */
export function groupProbe(errorCode: string | undefined): "alive" | "gone" | "unknown" {
  if (errorCode === undefined) return "alive";
  return errorCode === "ESRCH" ? "gone" : "unknown";
}
function probeGroup(pgid: number): "alive" | "gone" | "unknown" {
  try { process.kill(-pgid, 0); return groupProbe(undefined); } catch (error) { return groupProbe((error as NodeJS.ErrnoException).code ?? "unknown"); }
}

export const OUTPUT_LIMIT = 16 * 1024 * 1024;

export function outputSize(path: string): number {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error("nonregular owned process output");
    return stat.size;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return 0;
    throw error;
  }
}

/** Completed commands require both their expected exit and confirmed owned-process cleanup. */
export function ownedClientCompleted(value: unknown, expectedExit = 0): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return result.exit_code === expectedExit && Number.isSafeInteger(result.exit_code)
    && result.reaped === true && result.timed_out === false && result.cancelled === null && result.output_limit === false
    && result.confirmed === true && result.group_absent === true
    && Array.isArray(result.survivors) && result.survivors.length === 0
    && (result.boundary === "marker" || result.boundary === "pid-namespace");
}

export type OwnedOptions = {
  cwd: string; env: Record<string, string>; stdout: string; stderr: string;
  started?: (pid: number) => void | false; marker?: string; pidNamespace?: boolean;
  /** Where no PID namespace runs the client, a sandbox-exec profile refusing these writes may (macOS). */
  writeDeny?: WriteDeny;
  capture?: "memory"; watchedOutputs?: string[]; maxOutputBytes?: number; signal?: AbortSignal;
  /** After cancellation, signal individual marked processes on Linux or the child spawned with the marker on macOS. */
  markerOnlyOnShutdown?: boolean;
};

export async function runOwnedClient(argv: string[], options: OwnedOptions,
  limits = { timeout_ms: 12 * 60_000, grace_ms: 500, reap_ms: 2000 }): Promise<OwnedResult> {
  const limit = options.maxOutputBytes ?? (options.capture === "memory" || options.watchedOutputs ? OUTPUT_LIMIT : undefined);
  if ([limits.timeout_ms, limits.grace_ms, limits.reap_ms].some(value => !Number.isSafeInteger(value) || value < 0)
    || limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw Error("invalid owned process bounds");
  if (options.signal?.aborted) throw Error("owned client cancelled before startup");
  const marker = options.marker ?? `${process.pid}-${crypto.randomUUID()}`;
  // Namespace init exit also stops descendants that cleared their inherited marker.
  // Otherwise a write profile keeps every descendant, even one that left the group, off the protected paths.
  const boundary = options.pidNamespace && pidNamespaceAvailable() ? "pid-namespace" as const
    : options.writeDeny && seatbeltAvailable() ? "seatbelt" as const : "marker" as const;
  if (boundary === "pid-namespace") argv = [...PID_NAMESPACE, ...argv];
  if (boundary === "seatbelt") argv = [...seatbeltPrefix(options.writeDeny!), ...argv];
  const suspectsNow = watchSuspects(marker);
  const child = Bun.spawn(argv, { cwd: options.cwd, env: { ...options.env, [OWNER_MARKER_VARIABLE]: marker },
    stdout: options.capture === "memory" ? "pipe" : Bun.file(options.stdout),
    stderr: options.capture === "memory" ? "pipe" : Bun.file(options.stderr), stdin: "ignore", detached: true });
  const signals: SignalRecord[] = [];
  let groupAbsent = false, timedOut = false, outputLimit = false;
  let cancelled: string | null = null;
  const markerOnly = () => options.markerOnlyOnShutdown === true && options.signal?.aborted === true;
  let requestStop: () => void = () => {};
  const stopped = new Promise<null>(resolve => { requestStop = () => resolve(null); });
  const signalGroup = (value: Signal) => {
    if (groupAbsent || markerOnly()) return false;
    try { process.kill(-child.pid, value); signals.push({ signal: value, accepted: true }); return true; } catch (error) {
      const code = (error as NodeJS.ErrnoException).code ?? "unknown";
      if (code === "ESRCH") groupAbsent = true;
      signals.push({ signal: value, accepted: false, error: code });
      return false;
    }
  };
  async function wait(milliseconds: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([child.exited.then(exit => ({ exit })), new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), milliseconds); })]);
    } finally { clearTimeout(timer); }
  }
  async function scanMarked(): Promise<number[]> {
    const live = markedProcesses(marker, markerOnly());
    if (live.length || process.platform !== "linux" || (boundary !== "marker" && !markerOnly())) return live;
    // During exec, /proc can briefly show an empty environment for a live helper.
    await Bun.sleep(20);
    return markedProcesses(marker, markerOnly());
  }
  async function stopMarked(): Promise<number[]> {
    for (const value of ["SIGTERM", "SIGKILL"] as const) {
      const live = await scanMarked();
      if (!live.length) return [];
      for (const pid of live) { try { process.kill(pid, value); } catch { /* already gone */ } }
      await Bun.sleep(value === "SIGTERM" ? limits.grace_ms : 100);
    }
    return scanMarked();
  }
  const readers: ReadableStreamDefaultReader<Uint8Array>[] = [];
  let capturedBytes = 0;
  function cancelReaders() {
    for (const reader of readers) {
      try { reader.cancel().catch(() => {}); } catch { /* reader already released */ }
    }
  }
  async function drain(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
    const chunks: Uint8Array[] = [], reader = stream.getReader();
    readers.push(reader);
    try {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        capturedBytes += next.value.byteLength;
        if (limit !== undefined && capturedBytes > limit) { outputLimit = true; requestStop(); }
        else chunks.push(next.value);
      }
      return Buffer.concat(chunks);
    } finally { reader.releaseLock(); }
  }
  const capturedResult = options.capture === "memory"
    ? Promise.all([drain(child.stdout as ReadableStream<Uint8Array>), drain(child.stderr as ReadableStream<Uint8Array>)])
      .then(value => ({ value }), () => { outputLimit = true; requestStop(); return { value: null }; })
    : null;
  const captureDeadline = capturedResult ? setTimeout(() => {
    outputLimit = true; requestStop(); cancelReaders();
  }, limits.timeout_ms + limits.grace_ms + limits.reap_ms) : undefined;
  const watched = [...(options.watchedOutputs ?? []), ...(options.capture === "memory" ? [] : [options.stdout, options.stderr])];
  const checkOutputs = () => {
    if (limit === undefined) return;
    try {
      if (watched.some(path => outputSize(path) > limit)) { outputLimit = true; requestStop(); }
    } catch { outputLimit = true; requestStop(); }
  };
  const monitor = limit === undefined ? undefined : setInterval(checkOutputs, 50);
  const timeout = setTimeout(() => { timedOut = true; requestStop(); }, limits.timeout_ms);
  const abort = () => {
    const reason: unknown = options.signal?.reason;
    cancelled = reason === "SIGINT" || reason === "SIGTERM" ? reason : "aborted";
    requestStop();
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  let startupFailure: { error: unknown } | undefined;
  try {
    try {
      if (options.started?.(child.pid) === false) { cancelled = "startup-capture"; requestStop(); }
    } catch (error) { startupFailure = { error }; requestStop(); }
    const first = await Promise.race([child.exited.then(exit => ({ exit })), stopped]);
    clearTimeout(timeout);
    if (signalGroup("SIGTERM")) {
      await Bun.sleep(limits.grace_ms);
      signalGroup("SIGKILL");
    }
    let final = first;
    let survivors: number[];
    if (markerOnly() && process.platform === "darwin") {
      // The spawn set this run's marker. Use its handle while the child is live, since macOS can hide the environment.
      for (const [value, milliseconds] of [["SIGTERM", limits.grace_ms], ["SIGKILL", limits.reap_ms]] as const) {
        if (final) break;
        if (child.exitCode === null && child.signalCode === null) {
          try { child.kill(value); signals.push({ signal: value, accepted: true }); } catch (error) {
            signals.push({ signal: value, accepted: false, error: (error as NodeJS.ErrnoException).code ?? "unknown" });
          }
        }
        final = await wait(milliseconds);
      }
      survivors = final ? [] : [child.pid];
    } else {
      if (!final && !markerOnly()) final = await wait(limits.reap_ms);
      survivors = await stopMarked();
      if (!final && markerOnly()) final = await wait(limits.reap_ms);
    }
    // A killed group's last members can still await reaping just after the client exits, longer on
    // a busy host, so wait within the reap window for the group to disappear before judging it.
    let probe = groupAbsent ? "gone" : probeGroup(child.pid);
    const settle = Date.now() + limits.reap_ms;
    // macOS can also refuse the probe (EPERM) for a moment while the group exits, so only there a refusal is asked
    // again. Only "gone" confirms.
    while ((probe === "alive" || probe === "unknown" && process.platform === "darwin") && final !== null && Date.now() < settle) {
      await Bun.sleep(10);
      probe = probeGroup(child.pid);
    }
    const groupGone = probe === "gone";
    if (groupGone) groupAbsent = true;
    // Taken after the group has gone. A process may be about to exit by itself, so it gets the same reap window.
    const unattributed = await settledSuspects(suspectsNow, final === null ? 0 : settle);
    checkOutputs();
    const captured = capturedResult ? await capturedResult : null;
    if (startupFailure) throw startupFailure.error;
    return { pid: child.pid, exit_code: final?.exit ?? -1, timed_out: timedOut, reaped: final !== null, signals,
      cancelled, output_limit: outputLimit,
      ...(captured?.value ? { captured: { stdout: captured.value[0], stderr: captured.value[1] } } : {}),
      group_absent: groupAbsent, survivors, ...(unattributed.length > 0 ? { unattributed } : {}),
      confirmed: final !== null && groupGone && survivors.length === 0 && unattributed.length === 0, boundary };
  } finally {
    clearTimeout(timeout); clearInterval(monitor); clearTimeout(captureDeadline);
    options.signal?.removeEventListener("abort", abort);
    cancelReaders();
    await capturedResult;
  }
}
