// Instruction freshness (references/loop-settings.md): for the settings file and every file the loop
// context lists, whether the local copy matches origin's default branch tip and which version an
// operation reads. A checkout behind the default branch otherwise hands every operation outdated rules
// without any sign of it (docs/specs/instruction-freshness.md).
//
// The only write is the fetch, which moves `refs/remotes/origin/<branch>` and nothing else: no tags, no
// other mapped or bundle ref, no FETCH_HEAD, no branch, index or working tree. Every failure to reach a tip reports `unverified` with a reason and
// never fails the command.
import { existsSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import { resolveInside } from "../triage/settings";

export type FreshnessState = "current" | "stale" | "edited" | "removed" | "unverified";
/** `reason` is present only when `read` is null for a reason of this entry's own. */
export type FreshnessEntry = { path: string; state: FreshnessState; read: string | null; reason?: string };

export const OUTSIDE_REASON = "the working-tree path resolves outside the checkout or into .git";
export const ABSENT_REASON = "the local copy is absent";
const MAX_LINKS = 40;
export type Freshness = {
  default_branch: string | null; tip: string | null; reason?: string;
  settings: FreshnessEntry & { error?: string }; files: FreshnessEntry[];
};

export const NETWORK_TIMEOUT_MS = 30_000;
const GIT_ENV = { GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0", LC_ALL: "C" };

export function git(repo: string, args: string[], timeout?: number): { ok: boolean; out: string; rawOut: string; err: string } {
  const run = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe",
    env: { ...process.env, ...GIT_ENV }, ...(timeout ? { timeout } : {}) });
  const rawOut = run.stdout.toString();
  return { ok: run.exitCode === 0, out: rawOut.trim(), rawOut, err: run.stderr.toString().trim() };
}

/** Another process is writing the ref, or the list of shallow commits. */
const LOCKED = /cannot lock ref|\.lock': File exists/;
/**
 * Fetches one branch of origin, whose name the caller has checked, and moves only its remote-tracking ref. `locked`
 * says that another process held a lock, so a second try can succeed.
 */
export function fetchBranch(repo: string, branch: string): { tip: string } | { locked: boolean; reason: string } {
  // --refmap= stops the configured fetch mappings from moving other refs, and fetch.bundleURI= stops a
  // configured bundle from importing refs/bundles/*; the rest keeps FETCH_HEAD, other refs and
  // background maintenance untouched (docs/specs/context-freshness-hardening.md).
  const fetch = git(repo, ["-c", "fetch.bundleURI=", "fetch", "-q", "--no-tags", "--no-prune", "--no-recurse-submodules",
    "--no-write-fetch-head", "--no-auto-maintenance", "--refmap=", "origin", "--", `+refs/heads/${branch}:refs/remotes/origin/${branch}`], NETWORK_TIMEOUT_MS);
  if (!fetch.ok) return { locked: LOCKED.test(fetch.err), reason: `fetching origin/${branch} failed${fetch.err ? `: ${fetch.err.split("\n")[0]}` : " (timed out or interrupted)"}` };
  const tip = git(repo, ["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${branch}^{commit}`]);
  return tip.ok ? { tip: tip.out } : { locked: false, reason: `origin/${branch} is missing after the fetch` };
}

/** The tip a checkout compares against: origin's default branch after a fresh fetch, or why there is none. */
export type Tip = { branch: string; tip: string; base: string } | { branch: string | null; reason: string };

export function fetchTip(repo: string, requested?: string): Tip {
  if (!git(repo, ["remote", "get-url", "origin"]).ok) return { branch: requested ?? null, reason: "no origin remote" };
  let branch = requested;
  if (branch === undefined) {
    const symbolic = git(repo, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]);
    if (symbolic.ok && symbolic.out.startsWith("origin/")) branch = symbolic.out.slice("origin/".length);
  }
  if (branch === undefined) {
    // A repository created locally and pushed later often has no origin/HEAD; ask origin itself.
    const remote = git(repo, ["ls-remote", "--symref", "origin", "HEAD"], NETWORK_TIMEOUT_MS);
    const match = remote.ok ? /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(remote.out) : null;
    if (match) branch = match[1];
  }
  if (branch === undefined) return { branch: null, reason: "origin's default branch could not be resolved; pass --default-branch <default branch>" };
  if (!git(repo, ["check-ref-format", "--branch", branch]).ok) return { branch: null, reason: `${JSON.stringify(branch)} is not a valid branch name; pass --default-branch <default branch>` };
  const fetched = fetchBranch(repo, branch);
  if ("reason" in fetched) return { branch, reason: fetched.reason };
  const base = git(repo, ["merge-base", "HEAD", fetched.tip]);
  if (!base.ok) return { branch, reason: `HEAD has no merge base with origin/${branch} (a shallow clone or unrelated history)` };
  return { branch, tip: fetched.tip, base: base.out };
}

/** What a committed side holds at a path: a regular file's blob and resolved path, nothing, or a symlink leaving the tree. */
type Committed = { kind: "file"; path: string; blob: string } | { kind: "absent" } | { kind: "escape" };

/**
 * Resolves a path in a commit one component at a time, following in-tree symlinks, including those in a
 * parent directory. A directory, a submodule or no entry is absent.
 */
export function committed(repo: string, revision: string, path: string): Committed {
  // A listed path may be written as ./a/b; Git's tree paths never are. The listed path itself is read
  // lexically, as the settings validation reads it; a link target's .. is resolved against the
  // directories already resolved, as the file system does.
  const normal = posix.normalize(path);
  if (normal === "." || normal === ".." || normal.startsWith("../") || normal.startsWith("/")) return { kind: "absent" };
  let parts = normal.split("/").filter(part => part !== "");
  const done: string[] = [];
  let links = 0;
  while (parts.length) {
    const [part, ...rest] = parts;
    parts = rest;
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!done.length) return { kind: "escape" };
      done.pop();
      continue;
    }
    const prefix = [...done, part].join("/");
    const listed = git(repo, ["--literal-pathspecs", "ls-tree", "-z", revision, "--", prefix]);
    if (!listed.ok) return { kind: "absent" };
    const record = listed.out.split("\0").map(line => /^(\d+) \w+ ([0-9a-f]+)\t([\s\S]*)$/.exec(line)).find(match => match?.[3] === prefix);
    if (!record) return { kind: "absent" };
    const [, mode, oid] = record;
    if (mode === "120000") {
      if (++links > MAX_LINKS) return { kind: "escape" };
      const target = git(repo, ["cat-file", "blob", oid]);
      if (!target.ok || target.rawOut.startsWith("/")) return { kind: "escape" };
      // cat-file emits the target without a delimiter, so any surrounding whitespace belongs to the path.
      parts = [...target.rawOut.split("/"), ...parts];
      continue;
    }
    if (mode === "040000" && parts.length) { done.push(part); continue; }
    if (!parts.length && (mode === "100644" || mode === "100755")) return { kind: "file", path: prefix, blob: oid };
    return { kind: "absent" };
  }
  return { kind: "absent" };
}

/** The working-tree copy: a regular file's hash, nothing, or a path that leaves the checkout or enters `.git`. */
function local(repo: string, path: string): { kind: "file"; blob: string } | { kind: "absent" } | { kind: "outside" } {
  let resolved: string;
  try { resolved = resolveInside(repo, path); } catch { return existsSync(join(repo, path)) ? { kind: "outside" } : { kind: "absent" }; }
  if (!existsSync(resolved) || !statSync(resolved).isFile()) return { kind: "absent" };
  const hashed = git(repo, ["hash-object", "--", path]);
  return hashed.ok ? { kind: "file", blob: hashed.out } : { kind: "absent" };
}

/** One path's state; an absent file counts as a value, so two absent sides are equal. */
export function classify(repo: string, tip: { tip: string; base: string }, path: string): FreshnessEntry {
  const mine = local(repo, path);
  if (mine.kind === "outside") return { path, state: "unverified", read: null, reason: OUTSIDE_REASON };
  const atTip = committed(repo, tip.tip, path), atBase = committed(repo, tip.base, path);
  for (const [revision, side] of [[tip.tip, atTip], [tip.base, atBase]] as const)
    if (side.kind === "escape") return { path, state: "unverified", read: null, reason: `${revision} holds a symlink on ${path} that leaves the tree` };
  const here = mine.kind === "file" ? mine.blob : null;
  const there = atTip.kind === "file" ? atTip.blob : null, before = atBase.kind === "file" ? atBase.blob : null;
  // A local path is named only when the checkout holds it, so no state points at a missing file.
  const readHere = (state: FreshnessState): FreshnessEntry => here === null ? { path, state, read: null, reason: ABSENT_REASON } : { path, state, read: path };
  if (here === there) return readHere("current");
  if (here !== before) return readHere("edited");
  if (atTip.kind === "file") return { path, state: "stale", read: `${tip.tip}:${atTip.path}` };
  return { path, state: "removed", read: null };
}

export function unverified(path: string): FreshnessEntry {
  return { path, state: "unverified", read: path };
}

/** The settings file's entry. A settings file absent everywhere has nothing to read. */
export function settingsEntry(repo: string, tip: Tip, path: string): FreshnessEntry {
  if (!("tip" in tip)) return { path, state: "unverified", read: local(repo, path).kind === "file" ? path : null };
  const entry = classify(repo, tip, path);
  // No settings file locally, at the merge base or at the tip: nothing to read and nothing wrong.
  if (entry.state === "current" && entry.read === null) return { path, state: "current", read: null };
  return entry;
}
