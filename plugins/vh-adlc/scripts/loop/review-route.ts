// The external command route for the reviewer roles (references/loop-settings.md,
// references/review-protocol.md). It runs a reviewer CLI on one exact commit and decides whether its
// reply may be stored. A read-only spec review reads a read-only export of the commit and is launched from it; an implementation review runs in the owning worktree, which must be
// unchanged afterwards outside the declared scratch directories. Every outcome that is not `ready`
// is `pending`: nothing is stored.
import { createHash } from "node:crypto";
import { chmodSync, closeSync, constants, existsSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { setImmediate } from "node:timers/promises";
import { pidNamespaceAvailable, resolvedPath, runOwnedClient, seatbeltAvailable } from "../triage/owned-process";
import { byteRecords, nulRecords, statusEntries } from "./git-paths";
import { linkTargets, treeEntries, TreeIndex, writeEntries } from "./tree-export";
import { readablePage } from "./pages";
import { gitEnvironment, gitReadArguments, readGitWithEnvironment } from "../git-read";

export type ReviewKind = "spec" | "implementation" | "maintenance";
export type ReviewOutcome =
  /** `thread_id` is the Codex thread whose session log attested the model, on a `codex-session` route. */
  | { status: "ready"; model: string; thread_id?: string; target: string; records: string; isolation: "procedural"; reply: string }
  | { status: "pending"; reason: string; reply?: string; exit_code?: number };
export type Cleanup = (result: { survivors: number[]; confirmed: boolean }) => Promise<{ confirmed: boolean; survivors: number[] }>;

export type ReviewRequest = {
  repo: string; commit: string; since?: string; kind: ReviewKind; document: string;
  route: { model: string; argv: string[]; model_attestation?: "codex-session" }; prompt: string;
  scratch?: string[]; timeoutMs?: number; env?: Record<string, string>; signal?: AbortSignal;
  /** Test seam: replaces the confirmation of process cleanup. */
  cleanup?: Cleanup;
  /** Test seam: `unavailable` simulates a host with neither a PID namespace nor a sandbox-exec write boundary. */
  boundary?: "auto" | "unavailable";
  /** The resolved `conventions/feature-documents.md`; under the advisory convention a spec review never blocks. */
  convention?: string;
  /** The docs cache directory at the dispatched revision; a reviewer's claim that a page is missing is checked there. */
  pagesDir?: string;
};

/** The sentence only the advisory convention holds (docs/specs/criterion-verdict-review.md, Convention switch). */
export const ADVISORY_SENTENCE = "A spec review is one advisory pass.";

const QUIET_GIT = { GIT_OPTIONAL_LOCKS: "0" };

function git(root: string, args: string[], input?: Uint8Array): Buffer {
  const run = Bun.spawnSync(["git", ...args], { cwd: root, stdin: input, stdout: "pipe", stderr: "pipe", env: { ...process.env, ...QUIET_GIT } });
  if (run.exitCode !== 0) throw Error(`git ${args[0]} failed`);
  return run.stdout as Buffer;
}
/** The Git directory and common directory of `root`, or undefined when Git can't use its metadata, such as a missing HEAD. */
function gitDirectories(root: string): { gitDir: string; commonDir: string } | undefined {
  // Only Git's output terminator goes: a path may end in a space.
  const path = (...args: string[]) => git(root, ["rev-parse", ...args]).toString().replace(/\n$/, "");
  try { return { gitDir: path("--absolute-git-dir"), commonDir: path("--path-format=absolute", "--git-common-dir") }; } catch { return undefined; }
}
/** Why a review of `root` can't start yet, or undefined. The metadata may be back at the next try. */
export function unreadableRepository(root: string): string | undefined {
  return gitDirectories(root) ? undefined : "the repository's Git metadata can't be read, for example because HEAD is missing; retry the review";
}
const digest = (bytes: Uint8Array | string) => createHash("sha256").update(bytes).digest("hex");

function underScratch(path: string | Buffer, scratch: string[]) {
  return scratch.some(dir => {
    if (typeof path === "string") return path === dir || path.startsWith(`${dir.replace(/\/+$/, "")}/`);
    const prefix = Buffer.from(dir.replace(/\/+$/u, ""));
    return path.equals(prefix) || path.subarray(0, prefix.length + 1).equals(Buffer.concat([prefix, Buffer.from("/")]));
  });
}

/** A manifest of an ignored directory tree: each file's path and content hash. */
function treeManifest(root: string, dir: string, scratch: string[]): string[] {
  const out: string[] = [];
  const walk = (path: string) => {
    for (const name of readdirSync(join(root, path))) {
      const child = path ? `${path}/${name}` : name;
      if (underScratch(child, scratch)) continue;
      const info = lstatSync(join(root, child));
      if (info.isDirectory()) walk(child);
      else out.push(`${child}\t${fileDigest(root, child)}`);
    }
  };
  walk(dir.replace(/\/+$/, ""));
  return out;
}

function fileDigest(root: string, path: string): string {
  try {
    const info = lstatSync(join(root, path));
    if (info.isSymbolicLink()) return `link:${readlinkSync(join(root, path))}`;
    if (info.isDirectory()) return "dir";
    return digest(readFileSync(join(root, path)));
  } catch { return "absent"; }
}

function logicalEnvironment() {
  return { PATH: process.env.PATH, HOME: process.env.HOME, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME, LANG: "C", LC_ALL: "C",
    GIT_CONFIG_GLOBAL: process.env.GIT_CONFIG_GLOBAL, GIT_CONFIG_SYSTEM: process.env.GIT_CONFIG_SYSTEM,
    GIT_CONFIG_NOSYSTEM: process.env.GIT_CONFIG_NOSYSTEM };
}
function logicalGit(root: string, args: string[]): Buffer { return readGitWithEnvironment(root, args, logicalEnvironment()); }

/** Hash resolved repository/worktree-local values in memory, preserving each key's multi-value order. `skip` leaves keys out. */
export function repositoryConfigurationDigest(root: string, skip?: RegExp): string {
  const records = byteRecords(logicalGit(root, ["config", "--includes", "--null", "--list", "--show-scope"]));
  if (records.length % 2 !== 0) throw Error("Incomplete repository configuration snapshot");
  const values = new Map<string, string[]>();
  for (let index = 0; index < records.length; index += 2) {
    const scope = records[index].toString("ascii");
    if (scope !== "local" && scope !== "worktree") continue;
    const pair = records[index + 1], separator = pair.indexOf(10);
    const name = separator < 0 ? pair : pair.subarray(0, separator), key = name.toString("hex");
    if (skip?.test(name.toString("latin1"))) continue;
    // Git reads a key without a value as true and one with an empty value as false.
    const value = separator < 0 ? "no value" : digest(pair.subarray(separator + 1));
    values.set(key, [...(values.get(key) ?? []), value]);
  }
  const exclude = logicalGit(root, ["rev-parse", "--path-format=absolute", "--git-path", "info/exclude"]).toString().replace(/\n$/u, "");
  const content = (path: string) => existsSync(path) ? digest(readFileSync(path)) : undefined;
  // Git keeps both files in one directory. Without an attributes file the digest stays what it was before that file counted.
  const ignore = content(exclude) ?? "absent", attributes = content(join(dirname(exclude), "attributes"));
  return digest(JSON.stringify({ values: [...values].sort(([left], [right]) => Buffer.compare(Buffer.from(left, "hex"), Buffer.from(right, "hex"))), ignore, attributes }));
}

function logicalContents(root: string, paths: Buffer[], ignoredPaths: Buffer[], directoryPaths: Buffer[], gitlinks: Set<string>, scope: "full" | "owning", scratch: string[]): string[] {
  const normalized = (path: Buffer) => path.at(-1) === 47 ? path.subarray(0, -1) : path;
  const kept = new Set(paths.map(path => normalized(path).toString("hex")));
  const ignored = new Set(ignoredPaths.map(path => normalized(path).toString("hex")));
  const directories = new Set(directoryPaths.map(path => normalized(path).toString("hex")));
  const ancestors = new Set<string>();
  for (const raw of [...paths, ...directoryPaths]) {
    const path = normalized(raw);
    ancestors.add(path.toString("hex"));
    for (let separator = path.indexOf(47); separator >= 0; separator = path.indexOf(47, separator + 1))
      ancestors.add(path.subarray(0, separator).toString("hex"));
  }
  const rows: string[] = [];
  function visit(path: Buffer, inheritedIgnore = false): void {
    if (path.length && underScratch(path, scratch)) return;
    const identity = path.toString("hex"), full = Buffer.concat([Buffer.from(root + "/"), path]);
    const excluded = !directories.has(identity) && (inheritedIgnore || ignored.has(identity));
    if (excluded && !ancestors.has(identity)) return;
    try {
      const stat = lstatSync(full);
      if (stat.isSymbolicLink()) {
        if (kept.has(identity)) rows.push(`${identity}\tlink\t${readlinkSync(full, { encoding: "buffer" }).toString("hex")}`);
      } else if (stat.isFile()) {
        if (kept.has(identity)) rows.push(`${identity}\tfile\t${stat.mode}\t${digest(readFileSync(full))}`);
      } else if (stat.isDirectory()) {
        rows.push(`${identity}\tdirectory\t${stat.mode}`);
        if (path.length && (gitlinks.has(identity) || kept.has(identity)) && existsSync(Buffer.concat([full, Buffer.from("/.git")]))) {
          const nested = new TextDecoder("utf-8", { fatal: true }).decode(full);
          if (realpathSync(logicalGit(nested, ["rev-parse", "--show-toplevel"]).toString().replace(/\n$/u, "")) !== realpathSync(nested))
            throw Error("Nested Git snapshot root differs from its worktree");
          rows.push(`${identity}\tgitlink\t${digest(JSON.stringify(snapshot(nested, [], scope, { ignored: "exclude" })))}\t${repositoryConfigurationDigest(nested)}`);
        } else for (const name of readdirSync(full, { encoding: "buffer" }).sort(Buffer.compare)) {
          if (name.equals(Buffer.from(".git"))) continue;
          visit(path.length ? Buffer.concat([path, Buffer.from("/"), name]) : name, excluded);
        }
      } else if (kept.has(identity)) throw Error("Unsupported logical snapshot file type");
    } catch (error) {
      if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) rows.push(`${identity}\tabsent`);
      else throw error;
    }
  }
  visit(Buffer.alloc(0));
  return rows;
}

/**
 * Everything a reviewer could change in the owning worktree: HEAD, every ref, index entries with their
 * flags, status, the ignored-file list and the contents of every tracked, untracked and ignored file.
 * Scratch directories are left out.
 */
export function snapshot(root: string, scratch: string[], scope: "full" | "owning" = "full", options: { ignored?: "include" | "exclude" } = {}): Record<string, string> {
  if (options.ignored === "exclude") {
    const index = logicalGit(root, ["ls-files", "--stage", "-v", "-z"]);
    const paths = byteRecords(logicalGit(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]));
    const kept = paths.filter(path => !underScratch(path, scratch));
    const ignoredPaths = byteRecords(logicalGit(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"]));
    const directoryPaths = byteRecords(logicalGit(root, ["ls-files", "--others", "--exclude-standard", "--directory", "-z"])).filter(path => path.at(-1) === 47);
    const gitlinks = new Set(byteRecords(index).filter(row => /^[A-Za-z?] 160000 /u.test(row.toString("ascii")))
      .map(row => row.subarray(row.indexOf(9) + 1).toString("hex")));
    const symbolic = Bun.spawnSync(gitReadArguments(["symbolic-ref", "-q", "HEAD"]), { cwd: root,
      stdout: "pipe", stderr: "pipe", env: gitEnvironment(logicalEnvironment()) });
    if (symbolic.exitCode !== 0 && symbolic.exitCode !== 1) throw Error("Logical snapshot branch unavailable");
    const branch = symbolic.exitCode === 0 ? symbolic.stdout.toString().trim() : "detached";
    return { head: logicalGit(root, ["rev-parse", "HEAD"]).toString().trim(), head_ref: branch,
      refs: scope === "full" ? digest(logicalGit(root, ["for-each-ref", "--format=%(refname) %(objectname)"]))
        : digest(branch === "detached" ? "detached" : branch + " " + logicalGit(root, ["rev-parse", branch]).toString().trim()),
      index: digest(index), status: digest(kept.map(path => path.toString("hex")).sort().join("\n")),
      ignored: digest(""), contents: digest(logicalContents(root, kept, ignoredPaths, directoryPaths, gitlinks, scope, scratch).sort().join("\n")) };
  }
  const keep = (path: string) => !underScratch(path, scratch);
  const entries = statusEntries(root, ["--untracked-files=all", "--ignored=no"]).filter(entry => keep(entry.path));
  const status = entries.map(entry => `${entry.xy}\0${entry.path}\0${entry.from ?? ""}`);
  const changed = entries.flatMap(entry => entry.from ? [entry.path, entry.from] : [entry.path]);
  const ignored = nulRecords(root, ["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"]).filter(keep);
  const index = nulRecords(root, ["ls-files", "--stage", "-v", "-z"]);
  // Every tracked file is hashed, clean or not: Git's stat cache can call a same-size rewrite with a
  // restored modification time clean (for example under core.trustctime=false).
  const tracked = index.map(line => line.slice(line.indexOf("\t") + 1)).filter(keep);
  const contents: string[] = [];
  for (const path of new Set([...changed, ...tracked])) contents.push(`${path}\t${fileDigest(root, path)}`);
  for (const path of ignored) {
    if (path.endsWith("/")) for (const entry of treeManifest(root, path, scratch)) contents.push(`ignored-tree\t${entry}`);
    else contents.push(`${path}\t${fileDigest(root, path)}`);
  }
  const symbolic = Bun.spawnSync(["git", "symbolic-ref", "-q", "HEAD"], { cwd: root, stdout: "pipe", stderr: "pipe", env: { ...process.env, ...QUIET_GIT } });
  return {
    head: git(root, ["rev-parse", "HEAD"]).toString().trim(),
    head_ref: symbolic.exitCode === 0 ? symbolic.stdout.toString().trim() : "detached",
    // In the owning worktree only HEAD and its own branch count: other sessions move the shared refs.
    refs: scope === "full" ? digest(git(root, ["for-each-ref", "--format=%(refname) %(objectname)"]))
      : digest(symbolic.exitCode === 0 ? `${symbolic.stdout.toString().trim()} ${git(root, ["rev-parse", symbolic.stdout.toString().trim()]).toString().trim()}` : "detached"),
    index: digest(index.join("\n")),
    status: digest(status.join("\n")),
    ignored: digest(ignored.join("\n")),
    contents: digest(contents.sort().join("\n")),
  };
}

/** Names, modes and contents below a hooks directory. A linked file counts with what it leads to, because that is what runs. */
function hooksDigest(hooks: string): string {
  const rows: string[] = [];
  const visit = (path: string, name: string) => {
    try {
      const own = lstatSync(path), linked = own.isSymbolicLink(), info = linked ? statSync(path) : own;
      rows.push(JSON.stringify([name, linked ? readlinkSync(path) : "", info.mode, info.isFile() ? digest(readFileSync(path)) : ""]));
      if (info.isDirectory() && (!linked || name === "")) for (const child of readdirSync(path)) visit(join(path, child), `${name}/${child}`);
    } catch (error) { rows.push(JSON.stringify([name, (error as NodeJS.ErrnoException).code ?? "unreadable"])); }
  };
  visit(hooks, "");
  return digest(rows.sort().join("\n"));
}

/**
 * What decides how Git behaves in the owning repository: its local configuration and the hooks in effect for this
 * worktree, in the directory Git itself resolves. Another session's push or new branch writes `branch.*`, so those
 * keys are left out.
 */
const repositoryControls = {
  configuration: (root: string) => repositoryConfigurationDigest(root, /^branch\./),
  hooks: (root: string) => hooksDigest(logicalGit(root, ["rev-parse", "--path-format=absolute", "--git-path", "hooks"]).toString().replace(/\n$/u, "")),
};
type Controls = Record<keyof typeof repositoryControls, string>;
function readControls(root: string): Controls { return { configuration: repositoryControls.configuration(root), hooks: repositoryControls.hooks(root) }; }

/** The controls that differ from `before`. What can no longer be read has changed, and a changed configuration explains unreadable hooks. */
function changedControls(root: string, before: Controls): string[] {
  const read = (name: keyof Controls) => { try { return repositoryControls[name](root); } catch { return undefined; } };
  const configuration = read("configuration"), hooks = read("hooks");
  if (configuration !== before.configuration) return ["configuration", ...(hooks !== undefined && hooks !== before.hooks ? ["hooks"] : [])];
  return hooks === before.hooks ? [] : ["hooks"];
}

/** Exports `commit` read-only, exactly as its tree has it. Fails when it can't, or when a committed symlink points outside the export. */
export function exportCommit(repo: string, commit: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "vh-adlc-review-export-")));
  try {
    const entries = treeEntries(repo, commit), index = new TreeIndex(entries), targets = linkTargets(repo, entries);
    // A link that leads nowhere can't be shown to stay inside, so it counts as escaping too.
    const escaping = entries.filter(entry => entry.mode === "120000" && ["outside", "absent"].includes(index.follow(entry.path, targets).end));
    if (escaping.length) throw Error(`the export holds a committed symlink that escapes it: ${escaping.map(entry => entry.path).join(", ")}`);
    writeEntries(repo, entries, dir);
    if (Bun.spawnSync(["chmod", "-R", "a-w", dir]).exitCode !== 0) throw Error("the export could not be made read-only");
    return dir;
  } catch (error) { removeExport(dir); throw error; }
}
export function removeExport(dir: string) {
  Bun.spawnSync(["chmod", "-R", "u+w", dir]);
  rmSync(dir, { recursive: true, force: true });
}

// A line the record checker skips as blank: Go's strings.TrimSpace leaves nothing of it (unicode.IsSpace).
const BLANK_LINE = /^[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]*$/;

/**
 * Whether a reply body is review records as the record checker reads them (review-protocol.md, Records):
 * its first non-blank line opens a finding or criterion record, or its only non-blank line is NO FINDINGS,
 * ignoring trailing spaces and tabs. Lines end at LF or CRLF; a bare CR stays part of its line.
 */
function isRecords(body: string): boolean {
  const lines = body.split(/\r?\n/).filter(text => !BLANK_LINE.test(text));
  if (/^(?:FINDING:|CRITERION:)/.test(lines[0] ?? "")) return true;
  return lines.length === 1 && lines[0]!.replace(/[ \t]+$/, "") === "NO FINDINGS";
}

/** Whether a reported target is the commit itself, or a prefix of it that Git resolves to that commit and no other. */
function namesCommit(repo: string, target: string, commit: string): boolean {
  if (target === commit || !commit.startsWith(target)) return target === commit;
  try { return git(repo, ["rev-parse", "--verify", "--quiet", "--end-of-options", `${target}^{commit}`]).toString().trim() === commit; } catch { return false; }
}

const FINDING_FIELDS = ["FINDING", "KIND", "SEVERITY", "WHERE", "EVIDENCE", "PROPOSAL"];
const FINDING_VALUES: Record<string, RegExp> = { FINDING: /^F-\d{2,}$/, KIND: /^(?:factual|judgement)$/, SEVERITY: /^(?:blocking|should-fix|nit)$/ };
/**
 * Whether a body is exactly NO FINDINGS or a list of complete finding records: the six fields in order, each with a
 * value, and the listed values where there are any. Only the last three fields may run over several lines. Nothing
 * checks a maintenance record after this, unlike a feature document's.
 */
export function completeFindings(body: string): boolean {
  const lines = body.split(/\r?\n/).filter(text => !BLANK_LINE.test(text)).map(text => text.trimEnd());
  if (lines.length === 1 && lines[0] === "NO FINDINGS") return true;
  const fields: [string, string][] = [];
  for (const line of lines) {
    const field = /^(FINDING|KIND|SEVERITY|WHERE|EVIDENCE|PROPOSAL|CRITERION|VERDICT):[ \t]*(.*)$/.exec(line), last = fields.at(-1);
    if (field) fields.push([field[1]!, field[2]!]);
    else if (!last || FINDING_VALUES[last[0]] || line === "NO FINDINGS") return false;
    else last[1] += line;
  }
  return fields.length > 0 && fields.length % FINDING_FIELDS.length === 0
    && fields.every(([name, value], index) => name === FINDING_FIELDS[index % FINDING_FIELDS.length] && value.trim() !== "" && (FINDING_VALUES[name]?.test(value) ?? true));
}

/**
 * A reviewer that cannot read a convention page from the cache stops on its own line; that is a pending
 * review for the dispatcher, never a record. The marker line is matched leniently: any case and spacing,
 * list or quote markers, emphasis, backticks, a colon, a dash or nothing after the words, code fences, a
 * line of prose before it and trailing text after it. A page given by its path under `pagesDir`, which may hold
 * spaces, is read as the page it names there.
 */
function cacheStop(text: string, pagesDir?: string): { error: string; page?: string } | undefined {
  for (const line of text.split(/\r?\n/).map(part => part.trim()).filter(Boolean)) {
    const stop = /^PAGE\s+NOT\s+CACHED\b[*_`'"]*\s*[:\-\u2013\u2014]?[*_`'"\s]*(.*)$/i.exec(line.replace(/^[\s>*+\-\d.)`'"_]*/, ""));
    if (!stop) continue;
    const page = /(?:\.\/)?[A-Za-z0-9_\/-][A-Za-z0-9._\/-]*/.exec(pagesDir ? stop[1]!.replace(`${pagesDir}/`, "") : stop[1]!)?.[0]?.replace(/\.+$/, "");
    return { error: `the reviewer stopped: page not cached: ${page || "unnamed"}`, ...(page ? { page } : {}) };
  }
  return undefined;
}

/** Splits a reply into its two header lines and the records after them. */
export function parseReply(reply: string, pagesDir?: string): { model: string; target: string; records: string } | { error: string; page?: string } {
  // Only the two header lines and the blank lines around them are removed; the records keep their bytes.
  let at = 0;
  const line = (): string | undefined => {
    while (at < reply.length) {
      const end = reply.indexOf("\n", at), stop = end < 0 ? reply.length : end + 1, text = reply.slice(at, stop);
      at = stop;
      if (text.trim()) return text.trim();
    }
    return undefined;
  };
  const model = /^MODEL: (\S+)$/.exec(line() ?? "");
  const target = model ? /^TARGET: ([0-9a-f]{7,40})$/.exec(line() ?? "") : null;
  if (!model || !target) {
    // Without both header lines a stop line still stops the review, unless the rest is records that quote it.
    const body = reply.split("\n").filter(text => !/^(?:MODEL|TARGET): /.test(text.trim())).join("\n");
    const stop = isRecords(body) ? undefined : cacheStop(body, pagesDir);
    return stop ?? { error: model ? "the reply has no TARGET: line after MODEL:" : "the reply does not open with a MODEL: line" };
  }
  let rest = reply.slice(at);
  // Blank separator lines go, with blank meaning what it means to the record checker.
  for (let end = rest.indexOf("\n"); end >= 0 && BLANK_LINE.test(rest.slice(0, end)); end = rest.indexOf("\n")) rest = rest.slice(end + 1);
  // Records are records even when they quote the stop line. Anything else, such as prose saying the review
  // could not start, is a failed run with nothing to store (#184): a stop when it has a stop line.
  if (!isRecords(rest))
    return cacheStop(rest, pagesDir) ?? { error: "the reply's records are neither FINDING: or CRITERION: records nor a single NO FINDINGS line" };
  return { model: model[1]!, target: target[1]!, records: rest };
}

const PLACEHOLDER = /\{(model|prompt|prompt_file|export_dir)\}/g;
function substitute(argv: string[], values: Record<string, string>): string[] {
  return argv.map(part => part.replace(PLACEHOLDER, (_, name: string) => values[name] ?? ""));
}

/**
 * Whether an output holds text of the document as committed: one line of 40 characters or more, or any line that is
 * not blank when none is that long. A diff's `+` or a line number may stand before it. This does not prove that the
 * whole document was read, or from which file the text came.
 */
function holdsDocument(outputs: string[], document: string): boolean {
  const lines = document.split("\n").map(line => line.trimEnd()).filter(Boolean), long = lines.filter(line => line.length >= 40);
  return (long.length ? long : lines).some(line => outputs.some(output => output.includes(line.trimStart())));
}

/**
 * What Codex's `--json` stream tells: its thread, the final agent message, and whether the reviewer read the
 * document. The commands that ended with exit 0 show that by the text they returned, however they got it.
 */
function codexStream(stdout: string, document = ""): { thread?: string; reply: string; read: boolean } {
  let thread: string | undefined, reply = "";
  const outputs: string[] = [];
  for (const line of stdout.split("\n")) {
    let event: { type?: string; thread_id?: string; item?: { type?: string; text?: string; exit_code?: unknown; aggregated_output?: unknown } } | null;
    try { event = JSON.parse(line); } catch { continue; }
    if (!event) continue;
    if (event.type === "thread.started" && event.thread_id) thread = event.thread_id;
    if (event.type === "item.completed" && event.item?.type === "agent_message" && typeof event.item.text === "string") reply = event.item.text;
    const { type, exit_code: exit, aggregated_output: output } = event.type === "item.completed" ? event.item ?? {} : {};
    if (type === "command_execution" && exit === 0 && typeof output === "string") outputs.push(output);
  }
  return { thread, reply, read: holdsDocument(outputs, document) };
}

/** The text of a regular file. A link is not followed, and a FIFO or device is refused without waiting on it. */
function regularFile(path: string): string {
  const file = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (!fstatSync(file).isFile()) throw Error("it is not a regular file");
    return readFileSync(file, "utf8");
  } finally { closeSync(file); }
}

/** A path with a slash also counts without its extension, as `node tools/review` names it. */
const withoutExtension = (file: string) => file.includes("/") ? file.slice(0, file.length - extname(file).length) : file;

/**
 * The first of `files` whose path an argument contains as text. An argument that is one absolute path, not a command that
 * starts with one, is left to the lookup, so a program elsewhere may have a path that ends like one of these.
 */
export function mentionedFile(argv: string[], files: string[]): string | undefined {
  const texts = argv.filter(part => !/^\/\S*$/.test(part)).map(part => part.replace(PLACEHOLDER, ""));
  return files.find(file => {
    const inDirectory = file.includes("/"), name = withoutExtension(file);
    return texts.some(text => {
      for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1))
        if (!/[\w-]/.test(text[at + name.length] ?? "") && (inDirectory || !/[\w.-]/.test(text[at - 1] ?? ""))) return true;
      return false;
    });
  });
}

/**
 * What a route's `argv` names of the reviewed commit, which could then change what the reviewer runs. This catches common
 * mistakes and proves nothing: whoever writes the route keeps the program, and everything it loads, outside the repository.
 * `cwd` holds the commit's files, and `checkouts` are the directories whose copy of such a file counts too.
 */
function namedRepositoryFile(argv: string[], exportDir: string, commit: string, cwd: string, checkouts: string[], path: string | undefined): string | undefined {
  const program = argv[0]!;
  if (program.includes("/") && !isAbsolute(program)) return program;
  const roots = [cwd, ...checkouts].map(root => realpathSync(root));
  const files = nulRecords(checkouts[0]!, ["ls-tree", "-r", "-z", commit]).filter(row => / blob /.test(row)).map(row => row.slice(row.indexOf("\t") + 1));
  const extensionless = new Set(files.filter(file => file.includes("/")).map(withoutExtension));
  const committed = (name: string) => {
    const literal = resolve(cwd, name);
    // Both the name itself and what it links to count: either can lie in the tree.
    for (const read of [() => join(realpathSync(dirname(literal)), basename(literal)), () => realpathSync(literal)]) try {
      const full = read();
      const inside = roots.filter(root => full.startsWith(root + sep)).map(root => relative(root, full));
      if (inside.some(path => extensionless.has(path) || statSync(join(cwd, path)).isFile())) return true;
    } catch { /* No such file there. */ }
    return false;
  };
  const found = isAbsolute(program) ? program : Bun.which(program, { cwd, ...(path === undefined ? {} : { PATH: path }) });
  if (found && committed(found)) return program;
  return substitute(argv.slice(1), { export_dir: exportDir }).find(part => part && committed(part)) ?? mentionedFile(argv, files);
}

/**
 * Codex's `--json` stream names the thread; its session log under `$HOME/.codex/sessions` records the
 * model that served it. Returns the reply text (the final agent message), the attested model and whether the
 * reviewer read the document whose text is given.
 */
export function codexSession(stdout: string, home: string, codexHome?: string, document?: string): { reply: string; read: boolean; model?: string; thread?: string; error?: string } {
  const { thread, reply, read } = codexStream(stdout, document);
  if (!thread || !/^[0-9a-f-]{16,}$/i.test(thread)) return { reply, read, error: "the Codex stream named no thread id, so the served model cannot be attested" };
  // Codex keeps its sessions under CODEX_HOME when that is set, else under ~/.codex.
  const sessions = codexHome ? join(codexHome, "sessions") : join(home, ".codex", "sessions");
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      // Whatever holds the name counts, so a directory or link beside the log makes the search ambiguous.
      if (name.startsWith("rollout-") && name.endsWith(`-${thread}.jsonl`)) found.push(path);
      else if (lstatSync(path).isDirectory()) walk(path);
    }
  };
  // A partial search can't show that the log is the only one.
  try { walk(sessions); } catch (error) {
    return { reply, read, error: `the Codex session logs could not be searched (${(error as Error).message}), so the served model cannot be attested` };
  }
  if (found.length !== 1) return { reply, read, error: `no single Codex session log for thread ${thread}, so the served model cannot be attested` };
  // Every model the log names must be the same one, and at least one turn must name it. The reasons name the
  // records involved, so a Codex update that changes the log's format fails clearly.
  const refuse = (why: string) => ({ reply, read, error: `${why}, so the served model cannot be attested` });
  const models = new Map<string, string>();
  let turn = false, log: string;
  try { log = regularFile(found[0]!); } catch (error) { return refuse(`the Codex session log could not be read (${(error as Error).message})`); }
  for (const [index, line] of log.split("\n").entries()) {
    if (!line.trim()) continue;
    let entry: { type?: unknown; payload?: { type?: unknown; model?: unknown; guardian?: { model?: unknown } } } | null = null;
    try { entry = JSON.parse(line); } catch { /* refused below */ }
    if (typeof entry?.type !== "string") return refuse(`the Codex session log's line ${index + 1} is not a JSON record with a type`);
    const payload = entry.payload, record = typeof payload?.type === "string" ? `${entry.type} ${payload.type}` : entry.type;
    if (entry.type === "turn_context" && typeof payload?.model === "string" && payload.model) turn = true;
    // Codex asks its own helper to approve some commands and logs that answer in the reviewer's session (#398).
    // Only the name in that exact record is left out; anywhere else it counts as a model like any other.
    const helper = entry.type === "event_msg" && payload?.type === "raw_response_completed" && payload.guardian?.model === "codex-auto-review";
    if (payload && typeof payload === "object" && "guardian" in payload && !helper) return refuse(`the Codex session log holds an approval helper's record the route does not know, in ${record}`);
    const collect = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      for (const [key, inner] of Object.entries(value)) {
        if (key !== "model" || typeof inner !== "string") collect(inner);
        else if (inner && !(helper && value === payload?.guardian) && !models.has(inner)) models.set(inner, record);
      }
    };
    collect(entry);
  }
  if (!turn) return refuse(`the Codex session log records no model for a turn: no turn_context record names a model${models.size ? `; models appear only in ${[...new Set(models.values())].join(", ")}` : ""}`);
  if (models.size !== 1) return refuse(`the Codex session log records several models: ${[...models].map(([model, record]) => `${model} in ${record}`).join(", ")}`);
  return { reply, read, model: [...models.keys()][0], thread };
}

/** An alias matches any ID of its family; a full ID must match exactly; `unknown` never matches. */
export function modelMatches(requested: string, reported: string): boolean {
  if (reported === "unknown") return false;
  if (requested === reported) return true;
  return !/\d/.test(requested) && reported.toLowerCase().split(/[-.]/).includes(requested.toLowerCase());
}

const NO_BOUNDARY = "no process boundary on this host keeps reviewer processes off the owning worktree after the review "
  + "(a PID namespace with its own /proc through unshare on Linux, or a sandbox-exec write boundary on macOS, is required)";

/** Whether this host can enforce a Linux PID namespace or macOS sandbox-exec write boundary for command-route reviews. */
export function reviewBoundaryAvailable(): boolean {
  return pidNamespaceAvailable() || seatbeltAvailable();
}

/**
 * The first regular file under `root`, outside `.git` and the scratch directories, that already has a second
 * hard link. Seatbelt checks the path a write goes through, so such a file could be changed through its
 * other name.
 */
export function protectedLinkCheck(root: string, scratch: string[], extra: string[],
  hooks: { afterList?: (dir: string) => void } = {}): { linked?: string; changed?: string } {
  // Another session may remove or lock a file between the listing and its lstat: that is a retry, not an error.
  const walk = (path: string): { linked?: string; changed?: string } | undefined => {
    let names: string[];
    try { names = readdirSync(join(root, path)); } catch { return { changed: path || "." }; }
    hooks.afterList?.(path);
    for (const name of names) {
      const child = path ? `${path}/${name}` : name;
      if (child === ".git" || underScratch(child, scratch)) continue;
      let info;
      try { info = lstatSync(join(root, child)); } catch { return { changed: child }; }
      if (info.isDirectory()) { const found = walk(child); if (found) return found; }
      else if (info.isFile() && info.nlink > 1) return { linked: child };
    }
    return undefined;
  };
  const found = walk("");
  if (found) return found;
  // The Git metadata comes last, so a file moved away during the walk is seen. A missing one is never taken for
  // a repository that has none yet: nothing tells the two apart. Anything but a regular file is refused too,
  // because a symlink's target may lie outside the protected paths.
  for (const path of extra) {
    let info;
    try { info = lstatSync(path); } catch { return { changed: path }; }
    if (!info.isFile()) return { changed: path };
    if (info.nlink > 1) return { linked: path };
  }
  return {};
}

/**
 * The first scratch allow that would open a protected path: one that resolves to a denied path or a parent
 * of one, into a Git directory, or, through a symlink, to anywhere inside a denied path. The snapshot skips
 * a scratch entry by its declared path, not by what it points at.
 */
export function scratchOverlap(allows: { entry: string; declared: string; resolved: string }[], deny: string[], gitDirs: string[],
  stores: string[] = []): { entry: string; resolved: string } | undefined {
  const inside = (path: string, dir: string) => path === dir || dir === "/" || path.startsWith(`${dir}/`);
  const storeParents = new Set(stores.flatMap(store => {
    const out: string[] = [];
    for (let at = dirname(store); ; at = dirname(at)) { if (existsSync(at)) out.push(at); if (dirname(at) === at) return out; }
  }));
  for (const { entry, declared, resolved } of allows) {
    // A scratch allow comes from the candidate commit: it must never reach a credential store.
    if (stores.some(store => inside(resolved, store) || inside(store, resolved)) || storeParents.has(resolved)) return { entry, resolved };
    if (deny.some(dir => inside(dir, resolved)) || gitDirs.some(dir => inside(resolved, dir))
      || resolved !== declared && deny.some(dir => inside(resolved, dir))) return { entry, resolved };
  }
  return undefined;
}

/**
 * The environment a reviewer CLI gets: an allowlist from the controller's, then `request.env`. The reviewer
 * runs the candidate's tests, often with network access, so it never inherits the controller's credentials.
 */
/** Credential stores under the reviewer's home that the macOS profile refuses to read (owner's choice B, #187). */
const CREDENTIAL_DIRECTORIES = [".ssh", ".aws", ".kube", ".docker", ".config/gh", ".config/gcloud"];
const CREDENTIAL_FILES = [".netrc", ".git-credentials"];
const REVIEWER_ENVIRONMENT = ["PATH", "HOME", "TMPDIR", "USER", "LOGNAME", "SHELL", "LANG", "TERM", "CODEX_HOME",
  "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_DATA_HOME", "XDG_STATE_HOME", "XDG_RUNTIME_DIR"];
function reviewerEnvironment(extra: Record<string, string> | undefined): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [name, value] of Object.entries(process.env))
    if (typeof value === "string" && (REVIEWER_ENVIRONMENT.includes(name) || name.startsWith("LC_"))) env[name] = value;
  return { ...env, ...extra };
}

/** Prepare a private checkout from resolved commit IDs, or return the Git error. */
export function prepareReviewClone(repo: string, cloneDir: string, commit: string, since?: string): string | undefined {
  const run = (...args: string[]) => Bun.spawnSync(["git", ...args], { stdout: "pipe", stderr: "pipe", env: gitEnvironment() });
  const detail = (result: ReturnType<typeof run>) => result.stderr.toString().trim() || `Git exited with status ${result.exitCode}`;
  const promisors = run("-C", repo, "config", "--type=bool", "--get-regexp", "^remote\\..*\\.promisor$");
  const partial = /^.* true$/mu.test(promisors.stdout.toString())
    || run("-C", repo, "config", "--get", "extensions.partialClone").exitCode === 0;
  // Transport avoids copying maintenance files. A partial source may lack old blobs, so copy its
  // available objects and retry once if a file disappears during the copy.
  const clone = () => run("clone", "-q", "--no-checkout", partial ? "--no-hardlinks" : "--no-local", "--", repo, cloneDir);
  let cloned = clone();
  if (partial && cloned.exitCode !== 0) cloned = clone();
  if (cloned.exitCode !== 0) return `Git clone failed (${detail(cloned)})`;

  const cloneGit = (...args: string[]) => run("-C", cloneDir, ...args);
  // A commit named only in a reflog needs a protocol v2 fetch by object ID.
  for (const [label, oid] of [["reviewed commit", commit], ["re-check base", since]] as const) {
    if (!oid || cloneGit("cat-file", "-e", `${oid}^{commit}`).exitCode === 0) continue;
    const fetched = cloneGit("-c", "protocol.version=2", "fetch", "-q", "--no-tags", "--no-recurse-submodules",
      "--no-auto-maintenance", "--no-write-fetch-head", "--", repo, oid);
    if (fetched.exitCode !== 0) return `Git could not fetch the ${label} ${oid} (${detail(fetched)})`;
  }
  const checkedOut = cloneGit("checkout", "-q", "--detach", commit);
  if (checkedOut.exitCode !== 0) return `Git checkout of ${commit} failed (${detail(checkedOut)})`;
}

function cancellationReason(signal: AbortSignal): string {
  const reason: unknown = signal.reason;
  return reason === "SIGTERM" || reason === "SIGINT" || reason === "SIGHUP" ? `the review was stopped by ${reason}` : "the review was cancelled";
}

export async function runReviewRoute(request: ReviewRequest): Promise<ReviewOutcome> {
  const repo = realpathSync(request.repo), scratch = (request.scratch ?? []).map(dir => dir.replace(/\/+$/, ""));
  const directories = gitDirectories(repo);
  if (!directories) return { status: "pending", reason: unreadableRepository(repo) ?? "the repository's Git metadata changed; retry the review" };
  const { gitDir, commonDir } = directories;
  const commit = git(repo, ["rev-parse", "--verify", `${request.commit}^{commit}`]).toString().trim();
  const attested = request.route.model_attestation === "codex-session";
  let text = "";
  if (attested) try { text = git(repo, ["show", `${commit}:${request.document}`]).toString(); } catch {
    return { status: "pending", reason: `${request.document} does not exist at ${commit}` };
  }
  if (attested && !text.trim()) return { status: "pending", reason: `${request.document} holds no text at ${commit}, so there is nothing to review` };
  const work = realpathSync(mkdtempSync(join(tmpdir(), "vh-adlc-review-run-")));
  let exportDir: string | undefined, cloneDir: string | undefined;
  try {
    const namespace = request.boundary !== "unavailable" && pidNamespaceAvailable();
    const seatbelt = request.boundary !== "unavailable" && !namespace && seatbeltAvailable();
    if (!namespace && !seatbelt) return { status: "pending", reason: NO_BOUNDARY };
    // An unset HOME falls back to the account's home. An empty or relative one names no credential stores to protect.
    const reviewerHome = request.env?.HOME ?? process.env.HOME ?? homedir();
    if (!isAbsolute(reviewerHome)) return { status: "pending", reason: `HOME is ${reviewerHome ? "not an absolute path" : "empty"}, so the reviewer's credential stores can't be found and protected; set HOME and retry the review` };
    if (seatbelt) {
      const links = protectedLinkCheck(repo, scratch, [join(gitDir, "index"), join(gitDir, "HEAD")]);
      if (links.changed) return { status: "pending", reason: `a protected file changed while the link check read it (${links.changed}); retry the review` };
      if (links.linked) return { status: "pending", reason: `a protected file already has a second hard link, through which a reviewer could change it after the review: ${links.linked}` };
    }
    if (request.kind === "spec") {
      try { exportDir = exportCommit(repo, commit); } catch (error) { return { status: "pending", reason: (error as Error).message }; }
    } else {
      // An implementation review runs in a private clone of the reviewed commit, with refs of its own.
      cloneDir = join(work, "clone");
      const error = prepareReviewClone(repo, cloneDir, commit, request.since);
      if (error) return { status: "pending", reason: `the private review clone could not be prepared (${error})` };
    }
    // Under the macOS boundary no reviewer process may write what the before-and-after check judges. The
    // profile is built from these resolved paths, after no scratch allow is shown to open a protected one.
    const deny = [repo, gitDir, commonDir, ...(cloneDir ? [cloneDir] : []), ...(exportDir ? [exportDir] : [])].map(resolvedPath);
    // The fixed credential stores under the home the reviewer gets.
    const credentials = { directories: CREDENTIAL_DIRECTORIES.map(path => resolvedPath(join(reviewerHome, path))),
      files: CREDENTIAL_FILES.map(path => resolvedPath(join(reviewerHome, path))) };
    // Each allow is resolved once: the overlap check and the profile see the same path.
    const allows = [...scratch.map(entry => ({ entry, declared: join(repo, entry) })),
      ...(cloneDir ? scratch.map(entry => ({ entry, declared: join(cloneDir!, entry) })) : [])]
      .map(allow => ({ ...allow, resolved: resolvedPath(allow.declared) }));
    if (seatbelt) {
      const overlap = scratchOverlap(allows, deny, [resolvedPath(gitDir), resolvedPath(commonDir)], [...credentials.directories, ...credentials.files]);
      if (overlap) return { status: "pending", reason: `the review_scratch entry ${overlap.entry} resolves onto a protected path (${overlap.resolved}), so allowing writes there would open it` };
    }
    const env = reviewerEnvironment(request.env), cwd = exportDir ?? cloneDir ?? repo;
    const named = namedRepositoryFile(request.route.argv, exportDir ?? "", commit, cwd, [repo, ...(basename(commonDir) === ".git" ? [dirname(commonDir)] : [])], env.PATH);
    if (named) return { status: "pending", reason: `the route's argv names ${named}, and the reviewed commit can change that file. The reviewer's program and everything it loads must lie outside the repository, and instruction text in argv may not name a repository file` };
    const promptFile = join(work, "prompt.md");
    writeFileSync(promptFile, request.prompt);
    chmodSync(promptFile, 0o400);
    const argv = substitute(request.route.argv, { model: request.route.model, prompt: request.prompt, prompt_file: promptFile, export_dir: exportDir ?? "" });
    const controls = readControls(repo), before = snapshot(repo, scratch, "owning"), cloneBefore = cloneDir ? snapshot(cloneDir, scratch, "full") : undefined;
    const stdout = join(work, "stdout"), stderr = join(work, "stderr");
    mkdirSync(dirname(stdout), { recursive: true });
    if (request.signal) {
      // The clone or export and first snapshots are synchronous. Deliver any queued signal before spawning.
      await setImmediate();
      if (request.signal.aborted) return { status: "pending", reason: cancellationReason(request.signal) };
    }
    let result;
    try {
      const writeDeny = { deny, allow: allows.map(allow => allow.resolved), resolved: true, credentials };
      result = await runOwnedClient(argv, { cwd, env, stdout, stderr, pidNamespace: namespace, writeDeny,
        signal: request.signal },
        { timeout_ms: request.timeoutMs ?? 15 * 60_000, grace_ms: 500, reap_ms: 2_000 });
    } catch (error) { return { status: "pending", reason: `the reviewer command could not start: ${(error as Error).message}` }; }
    const cleanup = request.cleanup ? await request.cleanup(result) : result;
    const cleanupReason = () => {
      const unattributed = result.unattributed === "unavailable" ? "this host's processes can't be listed"
        : result.unattributed && `processes that may be the reviewer's: ${result.unattributed.map(({ pid, program, why }) => `${program} (pid ${pid}, ${why})`).join(", ")}`;
      const remaining = cleanup.survivors.length ? `surviving PIDs: ${cleanup.survivors.join(", ")}` : unattributed || "group";
      return `process cleanup could not confirm every reviewer process stopped (${remaining})`;
    };
    if (request.signal?.aborted) {
      const reason = cancellationReason(request.signal);
      return { status: "pending", reason: cleanup.confirmed ? reason : `${reason}. ${cleanupReason()}.` };
    }
    const raw = readFileSync(stdout, "utf8");
    const reply = attested ? codexStream(raw).reply : raw;
    if (result.boundary === "marker") return { status: "pending", reason: NO_BOUNDARY, reply: readFileSync(stdout, "utf8") };
    if (!cleanup.confirmed) return { status: "pending", reason: cleanupReason(), reply };
    // First, because Git may refuse the worktree or ignore files in it after such a change.
    const control = changedControls(repo, controls);
    if (control.length) return { status: "pending", reason: `the reviewer changed the owning worktree: ${control.join(", ")}`, reply };
    const after = snapshot(repo, scratch, "owning"), cloneAfter = cloneDir ? snapshot(cloneDir, scratch, "full") : undefined;
    const changed = [...Object.keys(before).filter(key => before[key] !== after[key]),
      ...(cloneBefore && cloneAfter ? Object.keys(cloneBefore).filter(key => cloneBefore[key] !== cloneAfter[key]).map(key => `private clone ${key}`) : [])];
    if (changed.length) return { status: "pending", reason: `the reviewer changed the owning worktree: ${changed.join(", ")}`, reply };
    if (result.timed_out) return { status: "pending", reason: "the reviewer command timed out", reply };
    if (result.exit_code !== 0) return { status: "pending", reason: `the reviewer command failed with exit ${result.exit_code}`, reply, exit_code: result.exit_code };
    // The session log is opened only now, so nothing about it can keep a cleanup or worktree failure from being reported.
    const attestation = attested ? codexSession(raw, reviewerHome, request.env?.CODEX_HOME ?? process.env.CODEX_HOME, text) : undefined;
    // The served model comes first, then whether the reviewer read the document, and only then what it replied.
    if (attestation) {
      if (attestation.error || !attestation.model) return { status: "pending", reason: `model attestation failed: ${attestation.error ?? "no model"}`, reply };
      if (!modelMatches(request.route.model, attestation.model)) return { status: "pending", reason: `model attestation found ${attestation.model}, not the requested ${request.route.model}`, reply };
    }
    // Codex can end its turn on a first message that no command backs, or get no output from any command (#378).
    // Such a reply is not a review, whatever it says: not even NO FINDINGS or a missing page.
    if (attestation && !attestation.read)
      return { status: "pending", reason: `the route could not verify that the reviewer read ${request.document}: no successful command returned text of it; run the review again`, reply };
    const parsed = parseReply(reply, request.pagesDir);
    if ("error" in parsed) {
      // A model can stop on a page it never tried to read (#378), so the claim holds only when the route cannot read it either.
      const readable = parsed.page && request.pagesDir ? readablePage(request.pagesDir, parsed.page) : undefined;
      return { status: "pending", reason: readable ? `the reviewer stopped without a review: it reported a page as not cached, but the route can read ${readable}; claim rejected, run the review again` : parsed.error, reply };
    }
    let model = parsed.model;
    if (attestation?.model) {
      if (parsed.model !== "unknown" && !modelMatches(request.route.model, parsed.model)) return { status: "pending", reason: `the reviewer reported model ${parsed.model}, which differs from the attested ${attestation.model}`, reply };
      model = attestation.model;
    } else if (!modelMatches(request.route.model, parsed.model)) return { status: "pending", reason: `the reviewer reported model ${parsed.model}, not the requested ${request.route.model}`, reply };
    if (!namesCommit(repo, parsed.target, commit)) return { status: "pending", reason: `the reviewer reported target ${parsed.target}, not ${commit}`, reply };
    if (request.kind === "maintenance" && !completeFindings(parsed.records))
      return { status: "pending", reason: "a maintenance review returns complete finding records or NO FINDINGS, and this reply holds something else", reply };
    // Under the advisory convention a spec reviewer never rates a finding blocking, so such a record is a
    // reviewer error with nothing to store; under an older convention it is a record like any other.
    if (request.kind === "spec" && request.convention?.includes(ADVISORY_SENTENCE) && /^SEVERITY: blocking[ \t]*\r?$/m.test(parsed.records))
      return { status: "pending", reason: "an advisory spec review returned a blocking record", reply };
    return { status: "ready", model, ...(attestation ? { thread_id: attestation.thread } : {}), target: commit, records: parsed.records, isolation: "procedural", reply };
  } finally {
    if (exportDir) removeExport(exportDir);
    rmSync(work, { recursive: true, force: true });
  }
}

