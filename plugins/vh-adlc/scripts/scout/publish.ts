// Puts one record and its index on the origin's default branch, without touching the user's checkout or branch.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix, resolve } from "node:path";
import { gitEnvironment } from "../git-read";
import { resolveInside } from "../triage/settings";
import { addedBy, COMMIT_PREFIX, inspect } from "./privacy";
import { blobAt, buildIndex, declaration, defaultTip, fetchBranch, fileAt, type Declaration } from "./project";
import { fail, parseRecord, RECORD_NAME } from "./records";

export type PublishOptions = { record: string; replaces?: string; join: boolean; confirmNames: boolean; skipCI: boolean };
export type Published = { status: string; [detail: string]: unknown };

const JOIN_LINE = "Research sources: docs/research/sources/";
const ATTEMPTS = 3;

/** Where one attempt starts and pushes to: the default branch, or the record's own branch when that one refuses. */
type Target = { base: string; branch: string; side: boolean };
type Push = { result: "pushed" | "raced" | "refused" | "unknown"; output: string };

export function publish(repo: string, options: PublishOptions): Published {
  const file = resolve(options.record);
  try { return publishFile(repo, file, options); }
  catch (error) {
    if (!(error instanceof Error)) throw error;
    return { status: "failed", record: file, reason: error.message };
  }
}

function publishFile(repo: string, file: string, options: PublishOptions): Published {
  const name = basename(file), text = readFileSync(file, "utf8");
  if (!RECORD_NAME.test(name)) fail("a record file is named source-<slug>.md, with lowercase letters, digits and hyphens");
  const title = parseRecord(name, text).title, sideBranch = `docs/${name.slice(0, -".md".length)}`;
  let refused = false, last = "";
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const tip = defaultTip(repo), side = refused ? fetchBranch(repo, sideBranch) : undefined;
    const target: Target = refused ? { base: side ?? tip.commit, branch: sideBranch, side: true } : { base: tip.commit, branch: tip.branch, side: false };
    const present = declaration(fileAt(repo, target.base, "AGENTS.md") ?? "");
    if (!present && !options.join) return { status: "not-joined", record: file };
    const declared = present ?? declaration(JOIN_LINE)!, path = `${declared.folder}/${name}`, current = blobAt(repo, target.base, path);
    const done = (commit: string, extra: object = {}): Published => ({ status: target.side ? "side-branch" : "published", branch: target.branch, commit, path, blob: blobAt(repo, commit, path), left_out: [], ...extra });
    if (current && fileAt(repo, target.base, path) === text) return done(target.base);
    if (current && current !== options.replaces) return { status: "conflict", record: file, path, current, difference: difference(fileAt(repo, target.base, path)!, text) };

    const parent = mkdtempSync(join(realpathSync(tmpdir()), "vh-scout-")), tree = join(parent, "tree");
    try {
      const added = write(repo, ["worktree", "add", "--quiet", "--detach", tree, target.base]);
      if (!added.ok) fail(`the temporary worktree could not be made: ${added.output}`);
      const leftOut = fill(tree, declared, path, text, present === undefined);
      const committed = write(tree, ["commit", "--quiet", "--message", `${COMMIT_PREFIX}${title}${options.skipCI ? " [skip ci]" : ""}`]);
      if (!committed.ok) fail(`the commit failed: ${committed.output}`);
      const commit = write(tree, ["rev-parse", "HEAD"]).output;
      const { refused: findings, names } = inspect(repo, tip.commit, addedBy(repo, target.base, commit));
      if (findings.length) return { status: "refused", record: file, findings };
      if (names.length && !options.confirmNames) return { status: "confirm-names", record: file, names };
      const push = pushCommit(tree, target.branch);
      if (push.result === "pushed") return done(commit, { left_out: leftOut });
      if (push.result === "refused" && target.side) fail(`the origin refuses ${target.branch} too: ${push.output}`);
      // Changing to the side branch is no lost race, so it does not use up an attempt.
      if (push.result === "refused") { refused = true; attempt--; }
      last = push.output;
    } finally {
      write(repo, ["worktree", "remove", "--force", tree]);
      rmSync(parent, { recursive: true, force: true });
      write(repo, ["worktree", "prune"]);
    }
  }
  return { status: "not-pushed", record: file, reason: `the push did not succeed in ${ATTEMPTS} attempts: ${last}` };
}

/** Writes and stages the record, the index and the joining line. Returns the changed files that stay out of the commit. */
function fill(tree: string, declared: Declaration, path: string, text: string, joining: boolean): string[] {
  const wanted = new Set([path]);
  if (joining) {
    const agents = join(tree, "AGENTS.md"), before = existsSync(agents) ? readFileSync(agents, "utf8").trimEnd() : "";
    if (existsSync(agents) && !lstatSync(agents).isFile()) fail("AGENTS.md is not a regular file, so the line has to be added by hand");
    writeFileSync(agents, `${before ? `${before}\n\n` : ""}${JOIN_LINE}\n`);
    wanted.add("AGENTS.md");
  }
  const target = resolveInside(tree, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
  buildIndex(tree, false);
  if (declared.command) {
    const run = Bun.spawnSync(["sh", "-c", declared.command], { cwd: tree, env: environment(), stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 600_000 });
    if (run.exitCode !== 0) fail(`the index command failed: ${tail(run.stdout.toString() + run.stderr.toString())}`);
  } else wanted.add(declared.index);
  const parent = `${posix.dirname(declared.folder)}/`, changes = write(tree, ["status", "--porcelain", "-z", "--untracked-files=all", "--no-renames"]);
  if (!changes.ok) fail("the changed files could not be listed");
  const leftOut: string[] = [];
  for (const entry of changes.raw.split("\0").filter(Boolean)) {
    const changed = entry.slice(3), index = !entry.startsWith("??") && changed.endsWith(".md") && changed.startsWith(parent) && !RECORD_NAME.test(basename(changed));
    if (index) wanted.add(changed); else if (!wanted.has(changed)) leftOut.push(changed);
  }
  const staged = write(tree, ["add", "--", ...wanted]);
  if (!staged.ok) fail(`the record could not be staged: ${staged.output}`);
  return leftOut.sort();
}

function pushCommit(tree: string, branch: string): Push {
  const { ok, output } = write(tree, ["push", "--porcelain", "origin", `HEAD:refs/heads/${branch}`]);
  if (ok) return { result: "pushed", output };
  const reason = /^!\t[^\t]*\t(.*)$/m.exec(output)?.[1] ?? "";
  if (/^\[rejected\]|cannot lock ref|failed to update ref|incorrect old value/.test(reason)) return { result: "raced", output };
  if (/^\[remote rejected\]/.test(reason)) return { result: "refused", output };
  return { result: "unknown", output };
}

function difference(theirs: string, ours: string): string {
  const dir = mkdtempSync(join(tmpdir(), "vh-scout-"));
  try {
    writeFileSync(join(dir, "published"), theirs); writeFileSync(join(dir, "yours"), ours);
    return write(dir, ["diff", "--no-index", "--no-color", "--no-ext-diff", "published", "yours"]).output;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** Git with the user's own configuration and hooks, away from any repository a calling hook selected. */
function write(cwd: string, args: string[]): { ok: boolean; output: string; raw: string } {
  const result = Bun.spawnSync(["git", ...args], { cwd, env: environment(), stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 600_000 }), raw = result.stdout.toString();
  return { ok: result.exitCode === 0, raw, output: args[0] === "diff" ? raw : tail(raw + result.stderr.toString()) };
}
function environment(): Record<string, string | undefined> { return { ...gitEnvironment(), GIT_NO_LAZY_FETCH: undefined, LC_ALL: "C" }; }
function tail(text: string): string { return text.trim().slice(-2000); }
