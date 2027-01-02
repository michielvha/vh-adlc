// Verification rungs (references/loop-settings.md): declared checks with a path condition or `always`,
// and the stages they run at. Each task's verification runs the task-stage rungs; every applicable rung must
// pass at the commit being pushed or delivered, apart from the document-only completion commit ship pushes
// in the run that verified its parent. A failed rung
// always blocks; a rung that could not run, timed out included, blocks unless the owner allowed that exact rung,
// or that exact skipped subcheck, for this run.
import type { LoopSettings } from "./settings";
import { diffPaths, statusEntries } from "./git-paths";

/** Where a rung runs: at each task's verification, and at push, completion and delivery. */
export const RUNG_STAGES = ["task", "completion"] as const;
export type RungStage = typeof RUNG_STAGES[number];
/** What a check's result depends on; a rung that declares it can be answered from a saved pass (saved-pass.ts). */
export type RungInputs = { paths: string[]; except: string[]; commands: string[] };
export type Rung = { name: string; when: "always" | { paths: string[] }; stages: RungStage[]; command?: string; procedure?: string; skipped_pattern?: string; timeout_minutes?: number; inputs?: RungInputs };
export type RungState = "passed" | "failed" | "not run";
export type RungResult = { name: string; state: RungState; reason: string; commit: string; exit_code?: number; skipped?: string[]; timed_out?: true; output?: string; off_commit?: true };

function git(repo: string, args: string[]): string {
  const run = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`);
  return run.stdout.toString();
}

/**
 * The paths a feature changes. Before merge: the branch against its merge base with `base`, plus every
 * uncommitted change in the worktree. After merge: the merge commit against its first parent, which is
 * the feature as it landed.
 */
export function featureDelta(repo: string, from: { base?: string; merge?: string }): { paths: string[]; range: string } {
  if (from.merge) {
    const range = `${from.merge}^1..${from.merge}`;
    return { paths: diffPaths(repo, `${from.merge}^1`, from.merge), range };
  }
  if (!from.base) throw Error("featureDelta needs a base branch or a merge commit");
  const mergeBase = git(repo, ["merge-base", from.base, "HEAD"]).trim();
  const committed = diffPaths(repo, mergeBase, "HEAD");
  const uncommitted = statusEntries(repo, ["--untracked-files=all"]).flatMap(entry => entry.from ? [entry.path, entry.from] : [entry.path]);
  return { paths: [...new Set([...committed, ...uncommitted])], range: `${mergeBase}..HEAD+worktree` };
}

/** The rungs whose path condition holds; at the task stage, only those that also run at the task stage. */
export function applicableRungs(settings: LoopSettings, paths: string[], stage: RungStage): Rung[] {
  return settings.verification_rungs.filter(rung => (stage === "completion" || rung.stages.includes("task")) && (rung.when === "always" ||
    rung.when.paths.some(pattern => { const glob = new Bun.Glob(pattern); return paths.some(path => glob.match(path)); })));
}

/** At the task stage: the rungs whose path condition holds but which run at the completion stage only. */
export function deferredRungs(settings: LoopSettings, paths: string[], stage: RungStage): Rung[] {
  if (stage === "completion") return [];
  return applicableRungs(settings, paths, "completion").filter(rung => !rung.stages.includes("task"));
}

/** Every staged, unstaged or untracked path in the worktree; ignored files do not count. */
export function uncommittedPaths(repo: string): string[] {
  return statusEntries(repo, ["--untracked-files=all"]).map(entry => entry.path);
}

/**
 * Runs the rungs in the worktree and reports them for its HEAD. With `committedOnly`, the completion stage and
 * merge eligibility, the worktree must hold exactly that commit before and after every command: otherwise what
 * was checked says nothing about the commit being pushed, delivered or merged. The command that moved away from
 * it blocks, and so do the rungs after it, written procedures included.
 */
export async function runRungs(repo: string, rungs: Rung[], options: { timeoutMs?: number; committedOnly?: boolean } = {}): Promise<RungResult[]> {
  const commit = git(repo, ["rev-parse", "HEAD"]).trim();
  const drift = () => {
    if (!options.committedOnly) return "";
    const head = git(repo, ["rev-parse", "HEAD"]).trim(), paths = uncommittedPaths(repo);
    if (head !== commit) return `HEAD is at ${head.slice(0, 7)} and not at ${commit.slice(0, 7)}. A check may not switch commits`;
    return paths.length ? `uncommitted changes are not part of ${commit.slice(0, 7)}: ${paths.slice(0, 5).join(", ")}${paths.length > 5 ? ` and ${paths.length - 5} more` : ""}. Commit or undo only what this feature or its checks changed. When any of it is other work, leave it alone and run the stage in a clean worktree at this commit. A report a check generates goes outside the checkout or to an ignored path` : "";
  };
  const results: RungResult[] = [];
  let off = drift();
  for (const rung of rungs) {
    if (off) { results.push({ name: rung.name, state: "not run", off_commit: true, reason: off, commit }); continue; }
    const result = await runRung(repo, rung, commit, options.timeoutMs);
    if (rung.command !== undefined) off = drift();
    results.push(off ? { ...result, state: result.state === "passed" ? "not run" : result.state, off_commit: true, reason: `${result.reason}, but after the command ${off}` } : result);
  }
  return results;
}

async function runRung(repo: string, rung: Rung, commit: string, timeoutMs?: number): Promise<RungResult> {
  if (rung.procedure !== undefined) { return { name: rung.name, state: "not run", reason: "a written procedure; record its result", commit }; }
  // A rung's declared limit wins over the run's; without either, a command gets an hour.
  const limit = rung.timeout_minutes !== undefined ? rung.timeout_minutes * 60_000 : timeoutMs ?? 60 * 60_000;
  const child = Bun.spawn(["bash", "-c", rung.command!], { cwd: repo, stdout: "pipe", stderr: "pipe", stdin: "ignore", detached: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); } }, limit);
  const [stdout, stderr, exit] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  clearTimeout(timer);
  const output = `${stdout}${stderr}`;
  if (timedOut) {
    const seconds = limit / 1000;
    // A timeout is a check that could not finish, not a failed one: it blocks like any rung that did not run.
    return { name: rung.name, state: "not run", timed_out: true, reason: `timed out: stopped at its time limit of ${seconds >= 60 ? `${Math.round(seconds / 60)} min` : `${seconds} s`}; raise timeout_minutes for this rung if the check needs longer`, commit, output };
  }
  if (exit === 126 || exit === 127) { return { name: rung.name, state: "not run", reason: "the command could not run", commit, exit_code: exit, output }; }
  if (exit !== 0) { return { name: rung.name, state: "failed", reason: `exit ${exit}`, commit, exit_code: exit, output }; }
  const skipped = rung.skipped_pattern ? output.split("\n").flatMap(line => {
    const match = new RegExp(rung.skipped_pattern!).exec(line.replace(/\x1b\[[0-9;]*m/g, ""));
    return match ? [(match[1] ?? match[0]).trim()] : [];
  }).flatMap(entry => entry.split(/;\s*/)).filter(Boolean) : [];
  if (skipped.length) { return { name: rung.name, state: "not run", reason: "exit 0 with skipped mandatory subchecks", commit, exit_code: 0, skipped, output }; }
  return { name: rung.name, state: "passed", reason: "exit 0", commit, exit_code: 0, output };
}

/** Whether the results let the stage advance at `head`: a task tick, or a push, completion or delivery. */
export function mayAdvance(results: RungResult[], options: { head: string; declared: boolean; allowances?: string[] }): { advance: boolean; lookup: "rungs" | "agents-md"; blocking: string[] } {
  if (!options.declared) return { advance: true, lookup: "agents-md", blocking: [] };
  const allowed = new Set(options.allowances ?? []);
  const blocking = results.filter(result => {
    if (result.commit !== options.head || result.off_commit) return true;
    if (result.state === "passed") return false;
    if (result.state === "failed") return true;
    if (result.skipped?.length) return !result.skipped.every(sub => allowed.has(`${result.name}/${sub}`));
    return !allowed.has(result.name);
  }).map(result => result.name);
  return { advance: blocking.length === 0, lookup: "rungs", blocking };
}

/** With rungs or a post-merge watch declared, a feature lands by merge commit, so its delta stays one first-parent range. */
export function landingAllowed(settings: LoopSettings, method: "merge" | "fast-forward" | "squash"): { allowed: true } | { allowed: false; reason: string } {
  const strict = settings.verification_rungs.length > 0 || settings.post_merge_watch !== undefined;
  if (method === "squash") return { allowed: false, reason: "feature PRs never squash: reviewed commits must stay reachable" };
  if (strict && method !== "merge") return { allowed: false, reason: "with verification rungs or a post-merge watch declared, a feature lands by merge commit only" };
  return { allowed: true };
}
