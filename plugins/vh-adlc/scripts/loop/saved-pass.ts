// Saved passes (references/loop-settings.md, Inputs of a rung): the note that a rung passed on exact inputs, kept in the
// clone. This file holds the whole definition of the inputs and the form of a saved pass. It computes the hash of a
// rung's inputs, finds a pass with that hash, and saves or removes one.
import { createHash, randomUUID } from "node:crypto";
import { closeSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readlinkSync, readSync, realpathSync, renameSync, rmSync, statSync, writeFileSync, type BigIntStats } from "node:fs";
import { arch, platform, release } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { byteRecords, differsFromCommit } from "./git-paths";
import type { Rung } from "./rungs";

/** Part of every hash: raise it when the definition of the inputs changes. */
const FORMAT = 1;
const MAX_AGE_MS = 30 * 24 * 60 * 60_000;
/** A file changed this shortly before it was read may change again without a new time. */
const SETTLED_NS = 2_000_000_000n;

export type Platform = { system: string; release: string; processor: string };
export type SavedPass = { version: number; hash: string; rung: string; commit: string; uncommitted: boolean; passed_at: string; duration_ms: number };
export type InputsHash = { hash: string } | { unknown: string };

type Listing = { files: Set<string>; repositories: Set<string>; unreadableNames: Set<string> };
/** `mode` holds the permission bits; those of a link mean nothing and differ between systems. */
type FileState = { kind: "file" | "link"; mode: number; content: string };
type CachedFile = { stat: BigIntStats; readAt: bigint; state: FileState };
type CommandOutput = { digest: [string, string] } | { failed: string };
/** What one look at the worktree found. Each rung gets its own look; the bytes of an unchanged file are kept. */
type Look = { listing: Listing; present: Map<string, FileState | undefined>; folders: Map<string, boolean> };

/** An input that cannot be known, so the rung runs and nothing is saved. */
class Unknown extends Error {}

const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");
const matchesAny = (patterns: string[], path: string) => patterns.some(pattern => new Bun.Glob(pattern).match(path));

function git(repo: string, args: string[]): Buffer {
  const run = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } });
  if (run.exitCode !== 0) throw Error(`git ${args.find(arg => /^(ls|rev)-/.test(arg))} failed: ${run.stderr.toString().trim()}`);
  // Git only warns about a folder or an ignore file it cannot read, and then leaves files out of its list.
  if (run.stderr.toString().trim()) throw Error(`git ${args.find(arg => /^(ls|rev)-/.test(arg))} could not read everything: ${run.stderr.toString().trim()}`);
  return Buffer.from(run.stdout);
}

/** Whether `pattern` can match a path below `folder`. A pattern that is hard to split by folder counts as one that can. */
function reaches(pattern: string, folder: string): boolean {
  if (/[{}!\\]/.test(pattern)) return true;
  const parts = pattern.split("/"), names = folder.split("/");
  for (const [index, name] of names.entries()) {
    if (parts[index] === undefined) return false;
    if (parts[index]!.includes("**")) return true;
    if (!new Bun.Glob(parts[index]!).match(name)) return false;
  }
  return true;
}

/** Whether `pattern` covers `folder` itself or everything below it. */
function covers(pattern: string, folder: string): boolean {
  const glob = new Bun.Glob(pattern);
  return glob.match(folder) || (glob.match(`${folder}/\u0001`) && glob.match(`${folder}/\u0001/\u0001`));
}

/** Whether a parsed file is a whole saved pass for `hash`. */
function isSavedPass(pass: SavedPass, hash: string): boolean {
  const at = typeof pass?.passed_at === "string" ? Date.parse(pass.passed_at) : NaN;
  return pass?.version === FORMAT && pass.hash === hash && typeof pass.rung === "string" && pass.rung !== "" &&
    typeof pass.commit === "string" && /^([0-9a-f]{40}|[0-9a-f]{64})$/.test(pass.commit) && typeof pass.uncommitted === "boolean" &&
    Number.isFinite(at) && new Date(at).toISOString() === pass.passed_at && Number.isFinite(pass.duration_ms) && pass.duration_ms >= 0;
}

/** The saved passes of the clone that holds `repo`, and the inputs of its rungs, for one call of the command. */
export class SavedPasses {
  /** The time spent on reading files and running the declared commands. */
  private readingMs = 0;
  private readonly ran: { name: string; ms: number }[] = [];
  /** Run every rung, also one with a saved pass. */
  readonly again: boolean;
  private readonly repo: string;
  private readonly platform: Platform;
  private readonly commandTimeoutMs: number;
  private rootPath?: string;
  private current?: Look;
  private commands = new Map<string, CommandOutput>();
  private compared?: { key: string; differing: string[] };
  private readonly cache = new Map<string, CachedFile>();

  constructor(repo: string, options: { again?: boolean; platform?: Platform; commandTimeoutMs?: number } = {}) {
    this.repo = repo;
    this.again = options.again ?? false;
    this.platform = options.platform ?? { system: platform(), release: release(), processor: arch() };
    this.commandTimeoutMs = options.commandTimeoutMs ?? 60_000;
  }

  /** A check ran, so the files and the output of the declared commands have to be read again. */
  forget() { this.current = undefined; this.commands = new Map(); }

  /** Notes how long a rung with inputs ran, for the report. */
  timedRun(name: string, ms: number) { this.ran.push({ name, ms }); }

  /** The time this call spent on reading, and the rungs that ran in less time than that. */
  report(): { reading_ms: number; faster_than_reading: string[]; advice?: string } {
    const faster = this.ran.filter(run => run.ms < this.readingMs).map(run => run.name);
    return { reading_ms: Math.max(1, Math.round(this.readingMs)), faster_than_reading: faster,
      ...(faster.length ? { advice: "these rungs ran in less time than it took to read the inputs; if that is usual, remove `inputs` from them" } : {}) };
  }

  /** The hash of everything the rung's result depends on, its time limit included, or why that cannot be known. */
  async inputs(rung: Rung, limitMs: number): Promise<InputsHash> {
    return this.timed(async () => {
      try { return { hash: await this.hash(rung, limitMs) }; } catch (error) { return { unknown: (error as Error).message }; }
    });
  }

  /**
   * A value that changes with any file Git does not ignore, whatever the rungs declare, or why there is none. It belongs
   * to the look that `inputs` took last, and is compared within one call only.
   */
  async worktree(): Promise<{ state: string } | { unknown: string }> {
    return this.timed(async () => {
      try {
        const look = this.look();
        return { state: sha256(JSON.stringify(this.everything(look, look.listing))) };
      } catch (error) { return { unknown: `the worktree cannot be read: ${(error as Error).message}` }; }
    });
  }

  /** The files that differ from `commit` in the worktree with this state, also where `git status` was told not to look. */
  async differing(commit: string, state: string): Promise<string[]> {
    return this.timed(async () => {
      const key = `${commit} ${state}`;
      if (this.compared?.key !== key) this.compared = { key, differing: differsFromCommit(this.root, commit) };
      return this.compared.differing;
    });
  }

  /** The saved pass with this hash, unless it is older than 30 days. One that cannot be read or lacks a field counts as absent. */
  find(hash: string): SavedPass | undefined {
    try {
      const pass = JSON.parse(readFileSync(this.path(hash), "utf8")) as SavedPass;
      if (!isSavedPass(pass, hash)) return undefined;
      const age = Date.now() - Date.parse(pass.passed_at);
      return age >= 0 && age <= MAX_AGE_MS ? pass : undefined;
    } catch { return undefined; }
  }

  /** Saves a pass and deletes the ones older than 30 days. Returns why it was not saved, if so. */
  save(pass: Omit<SavedPass, "version">): string | undefined {
    let temporary: string | undefined;
    try {
      const target = this.path(pass.hash), directory = dirname(target);
      mkdirSync(directory, { recursive: true });
      temporary = join(directory, `${pass.hash}.${randomUUID()}.tmp`);
      writeFileSync(temporary, `${JSON.stringify({ version: FORMAT, ...pass })}\n`, { flag: "wx" });
      // Renaming means a reader never sees half a file.
      renameSync(temporary, target);
      for (const name of readdirSync(directory)) {
        const path = join(directory, name);
        try { if (Date.now() - statSync(path).mtimeMs > MAX_AGE_MS) rmSync(path, { force: true }); } catch { /* another session removed it */ }
      }
      return undefined;
    } catch (error) {
      if (temporary) try { rmSync(temporary, { force: true }); } catch { /* the directory cannot be written */ }
      return `the pass could not be written: ${(error as Error).message}`;
    }
  }

  /** Removes the saved pass with this hash. Returns why it is still there, if so. */
  remove(hash: string): string | undefined {
    try { rmSync(this.path(hash), { force: true }); return undefined; }
    catch (error) { return `an earlier saved pass could not be removed: ${(error as Error).message}`; }
  }

  /** In the Git directory that all worktrees of a clone share. */
  private path(hash: string): string {
    return join(resolve(this.repo, git(this.repo, ["rev-parse", "--git-common-dir"]).toString().replace(/\n$/, "")), "vh-adlc", "passes", `${hash}.json`);
  }

  private async timed<T>(work: () => Promise<T>): Promise<T> {
    const start = performance.now();
    try { return await work(); } finally { this.readingMs += performance.now() - start; }
  }

  private get root(): string {
    return this.rootPath ??= realpathSync(git(this.repo, ["rev-parse", "--show-toplevel"]).toString().replace(/\n$/, ""));
  }

  private look(): Look {
    return this.current ??= { listing: this.list(), present: new Map(), folders: new Map() };
  }

  /** The tracked files and the untracked files Git does not ignore, in the repository at `folder`, named from the root. */
  private list(folder = ""): Listing {
    // A file system monitor or an untracked cache could answer from before the check ran.
    const fresh = ["-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false"], cwd = join(this.root, folder), prefix = folder && `${folder}/`;
    const files = new Set<string>(), repositories = new Set<string>(), unreadableNames = new Set<string>();
    const add = (record: Buffer) => {
      const path = record.toString("utf8");
      if (!Buffer.from(path, "utf8").equals(record)) unreadableNames.add(prefix + path);
      // Git lists another repository in the worktree as a folder and not its files.
      else if (path.endsWith("/")) repositories.add(prefix + path.slice(0, -1));
      else files.add(prefix + path);
    };
    for (const record of byteRecords(git(cwd, [...fresh, "ls-files", "--stage", "-z"]))) {
      const tab = record.indexOf(9), path = record.subarray(tab + 1);
      if (record.subarray(0, 6).toString() === "160000") repositories.add(prefix + path.toString("utf8"));
      else add(path);
    }
    for (const record of byteRecords(git(cwd, [...fresh, "ls-files", "--others", "--exclude-standard", "-z"]))) add(record);
    return { files, repositories, unreadableNames };
  }

  /** Every listed file with its state, and the same for each other repository in the worktree. */
  private everything(look: Look, listing: Listing): unknown[] {
    const files = [...listing.files].sort().map(path => {
      try { return [path, this.file(look, path) ?? null]; } catch {
        // Its bytes are out of reach, so its times have to show a change.
        const stat = lstatSync(join(this.root, path), { bigint: true });
        return [path, "unreadable", ...[stat.mode, stat.size, stat.mtimeNs, stat.ctimeNs, stat.ino].map(String)];
      }
    });
    return [files, [...listing.repositories].sort().map(path => [path, this.repository(look, path)]), [...listing.unreadableNames].sort()];
  }

  /** The state of another repository in the worktree: its commit and its files. */
  private repository(look: Look, folder: string): unknown {
    const full = join(this.root, folder);
    let entries: string[];
    try {
      if (!lstatSync(full).isDirectory()) return this.file(look, folder) ?? null;
      entries = readdirSync(full).sort();
    } catch (error) {
      if (["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) return null;
      throw error;
    }
    if (!entries.includes(".git")) {
      // A submodule that was never checked out, which is an empty folder unless something was put there.
      return entries.map(entry => [entry, this.repository(look, `${folder}/${entry}`)]);
    }
    // Git looks further up when `.git` is no repository, and would then list files of another one.
    if (realpathSync(git(full, ["rev-parse", "--show-toplevel"]).toString().replace(/\n$/, "")) !== realpathSync(full)) throw Error(`${folder} is not a Git repository`);
    const head = Bun.spawnSync(["git", "rev-parse", "--verify", "--quiet", "HEAD"], { cwd: full, stdout: "pipe", stderr: "ignore" }).stdout.toString().trim();
    return [head, this.everything(look, this.list(folder))];
  }

  /** What is at `path` now, or undefined when nothing is. The bytes come from the worktree and never from Git. */
  private file(look: Look, path: string): FileState | undefined {
    if (look.present.has(path)) return look.present.get(path);
    // Git still names a tracked file after a link took the place of its folder. The link leads to files Git does not list.
    for (let end = path.indexOf("/"); end > 0; end = path.indexOf("/", end + 1)) {
      const folder = path.slice(0, end);
      let link = look.folders.get(folder);
      if (link === undefined) {
        try { link = lstatSync(join(this.root, folder)).isSymbolicLink(); } catch { link = false; }
        look.folders.set(folder, link);
      }
      if (link) throw new Unknown(`${path} lies below ${folder}, which is a link`);
    }
    const state = this.read(path);
    look.present.set(path, state);
    return state;
  }

  private read(path: string): FileState | undefined {
    const full = join(this.root, path), readAt = BigInt(Date.now()) * 1_000_000n;
    let stat: BigIntStats;
    try { stat = lstatSync(full, { bigint: true }); } catch (error) {
      if (["ENOENT", "ENOTDIR"].includes((error as NodeJS.ErrnoException).code ?? "")) return undefined;
      throw new Unknown(`${path} cannot be read`);
    }
    // A tracked file whose place a folder took is missing; the folder's own files are listed themselves.
    if (stat.isDirectory()) return undefined;
    const known = this.cache.get(path);
    if (known && (["size", "mtimeNs", "ctimeNs", "ino", "dev", "mode"] as const).every(key => known.stat[key] === stat[key]) &&
        [stat.mtimeNs, stat.ctimeNs].every(time => time + SETTLED_NS < known.readAt)) return known.state;
    let state: FileState;
    try {
      if (stat.isSymbolicLink()) state = { kind: "link", mode: 0, content: readlinkSync(full, { encoding: "buffer" }).toString("base64") };
      else if (stat.isFile()) state = { kind: "file", mode: Number(stat.mode & 0o7777n), content: contentHash(full) };
      else throw Error("not a file");
    } catch { throw new Unknown(`${path} cannot be read`); }
    this.cache.set(path, { stat, readAt, state });
    return state;
  }

  private async hash(rung: Rung, limitMs: number): Promise<string> {
    const inputs = rung.inputs!, selecting = rung.when === "always" ? [] : rung.when.paths;
    const outputs: [string, string][] = [];
    for (const command of inputs.commands) {
      const output = await this.output(command);
      if ("failed" in output) throw new Unknown(output.failed);
      outputs.push(output.digest);
    }
    // A file can change while the commands run or an earlier rung is looked at, so this rung does not rely on that look.
    this.current = undefined;
    const look = this.look(), { files, repositories, unreadableNames } = look.listing;
    // A file that can select the rung is always an input: otherwise a change could select the rung and be left out of its hash.
    const isInput = (path: string) => matchesAny(selecting, path) || (matchesAny(inputs.paths, path) && !matchesAny(inputs.except, path));
    for (const path of repositories) {
      if (selecting.some(pattern => reaches(pattern, path)) || (inputs.paths.some(pattern => reaches(pattern, path)) && !inputs.except.some(pattern => covers(pattern, path))))
        throw new Unknown(`${path} is a submodule or another Git repository`);
    }
    for (const path of unreadableNames) if (isInput(path)) throw new Unknown(`the name of ${JSON.stringify(path)} is not valid UTF-8`);
    const selected = [...files].filter(isInput).sort();
    const entries: [string, FileState][] = [];
    for (const path of selected) {
      const state = this.file(look, path);
      if (state) entries.push([path, state]);
    }
    const present = new Set(entries.map(([path]) => path));
    for (const pattern of inputs.paths) {
      const glob = new Bun.Glob(pattern);
      if (!entries.some(([path]) => glob.match(path)) && ![...files].some(path => glob.match(path) && !present.has(path) && this.exists(path)))
        throw new Unknown(`no file matches ${pattern} in inputs.paths`);
    }
    for (const [path, state] of entries) if (state.kind === "link") this.checkLink(path, present);
    return sha256(JSON.stringify({ format: FORMAT, command: rung.command, skipped_pattern: rung.skipped_pattern ?? null, time_limit_ms: limitMs,
      inputs: { paths: inputs.paths, except: inputs.except, commands: inputs.commands }, platform: this.platform, outputs,
      files: entries.map(([path, state]) => [path, state.kind, state.mode, state.content]) }));
  }

  private exists(path: string): boolean {
    try { return !lstatSync(join(this.root, path)).isDirectory(); } catch { return false; }
  }

  /** A link has to lead to an input file, or to a folder whose files are all inputs, over links that are inputs too. */
  private checkLink(link: string, inputs: Set<string>) {
    const outside = () => new Unknown(`${link} is a link to something that is not an input`);
    const inside = (full: string) => full === this.root || full.startsWith(this.root + sep);
    const name = (full: string) => relative(this.root, full).split(sep).join("/");
    let current = join(this.root, dirname(link)), hops = 0;
    const rest = [link.split("/").at(-1)!];
    while (rest.length) {
      const part = rest.shift()!;
      if (part === "" || part === ".") continue;
      const next = part === ".." ? dirname(current) : join(current, part);
      if (!inside(next)) throw outside();
      let target: string | undefined;
      try { if (lstatSync(next).isSymbolicLink()) target = readlinkSync(next); } catch { throw outside(); }
      if (target === undefined) { current = next; continue; }
      if (!inputs.has(name(next)) || ++hops > 40) throw outside();
      if (target.startsWith("/")) {
        if (!inside(target)) throw outside();
        current = this.root; target = target.slice(this.root.length);
      }
      rest.unshift(...target.split("/"));
    }
    const allInputs = (full: string): boolean => {
      if (!lstatSync(full).isDirectory()) return inputs.has(name(full));
      return readdirSync(full).every(entry => allInputs(join(full, entry)));
    };
    let reached = false;
    try { reached = allInputs(current); } catch { /* it cannot be read */ }
    if (!reached) throw outside();
  }

  /** What a declared command prints, as a hash of each of its two outputs. It runs once until a check has run. */
  private async output(command: string): Promise<CommandOutput> {
    const known = this.commands.get(command);
    if (known) return known;
    const child = Bun.spawn(["bash", "-c", command], { cwd: this.repo, stdout: "pipe", stderr: "pipe", stdin: "ignore", detached: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); } }, this.commandTimeoutMs);
    const [stdout, stderr, exit] = await Promise.all([new Response(child.stdout).bytes(), new Response(child.stderr).bytes(), child.exited]);
    clearTimeout(timer);
    const result: CommandOutput = timedOut ? { failed: `the inputs command \`${command}\` took more than ${this.commandTimeoutMs / 1000} seconds` }
      : exit !== 0 ? { failed: `the inputs command \`${command}\` failed with exit ${exit}` }
      : { digest: [sha256(stdout), sha256(stderr)] };
    this.commands.set(command, result);
    return result;
  }
}

function contentHash(path: string): string {
  const hash = createHash("sha256"), buffer = Buffer.allocUnsafe(1 << 20), file = openSync(path, "r");
  try {
    for (let size; (size = readSync(file, buffer, 0, buffer.length, null)) > 0;) hash.update(buffer.subarray(0, size));
    return hash.digest("hex");
  } finally { closeSync(file); }
}
