// Contract-verified merge (references/authority.md, Contract-verified merge; references/loop-settings.md,
// Contract-verified merge): the mechanical half of deciding whether a PR head may merge without a
// separate owner approval. The policy is read from the default branch, never from the PR, so a PR cannot
// opt itself in. Every changed path must fall inside the selected class, none may touch the gates or a
// declared owner-gated path, and every rung the class names must pass at the exact head, by a run or by a
// saved pass for that head's inputs. The semantic
// conditions (accepted scope, no open question or pending owner decision, no security judgment) are the
// operator's to confirm; this check reports them and never decides them.
import { loadLoopSettingsAt, type LoopSettings } from "./settings";
import { runRungs, type RungResult } from "./rungs";
import { SavedPasses } from "./saved-pass";
import { mergePaths, statusEntries } from "./git-paths";
import { GATE_PATHS, foldCase, gated } from "./gate-paths";
import { existsSync } from "node:fs";
import { posix, resolve } from "node:path";

export type MergeClass = { name: string; contract: string; paths: string[]; rungs: string[] };
export type ContractVerifiedMerge = { classes: MergeClass[]; owner_gated_paths: string[] };

/** What the operator confirms before relying on a mechanically eligible result. */
export const SEMANTIC_CHECKS = [
  "accepted-scope: the change implements accepted scope (an accepted spec, an approved follow-up, a bot update) and decides no open-ended scope, product behavior, UX or design direction",
  "no-pending-decision: no open question and no owner-only decision is pending on the change, its spec or its PR",
  "no-security-judgment: correctness needs no security judgment beyond what the named checks decide",
  "pr-head: the PR's current head is the head checked here, and the forge's required checks and branch protection pass on it",
  "review: every independent review the repository's procedure requires is current at this head with no open finding",
];

export type MergeEligibility = {
  eligible: boolean;
  opted_in: boolean;
  class?: string;
  contract?: string;
  head: string;
  policy_ref: string;
  paths: string[];
  gate_paths: string[];
  owner_gated_paths: string[];
  outside_class: string[];
  results: Omit<RungResult, "output">[];
  /** The time spent on reading inputs, when a named rung declares them. */
  inputs?: ReturnType<SavedPasses["report"]>;
  blocking: string[];
  semantic_checks: string[];
  reason: string;
};

function matches(patterns: string[], path: string): boolean {
  return patterns.some(pattern => new Bun.Glob(pattern).match(path));
}

/** Whether `path` is a gate under `settings`: the built-in list, the project procedure or an instruction file. */
function isGate(settings: LoopSettings, path: string): boolean {
  // The settings name these files literally, so a `[` in a name is no wildcard and `./a` is `a`.
  const named = [...(settings.project_procedure ? [settings.project_procedure] : []), ...settings.instruction_files];
  return gated(GATE_PATHS, path) || named.some(file => foldCase(posix.normalize(file)) === foldCase(path));
}

/**
 * Classifies a delta's paths against one class. Pure, so the policy is testable without Git.
 * `blocking` names every reason the class does not cover the delta; empty means the paths qualify. `links` are the
 * paths that are a symlink or a submodule before or after the delta: they decide which files answer to the paths below
 * them, so each is a gate wherever it is.
 */
export function classifyPaths(settings: LoopSettings, policy: ContractVerifiedMerge, className: string, paths: string[], links: string[] = []) {
  const selected = policy.classes.find(item => item.name === className);
  if (!selected) return { selected: undefined, gate: [], ownerGated: [], outside: [], blocking: [`no class named ${className}`] };
  const gate = paths.filter(path => links.includes(path) || isGate(settings, path));
  const ownerGated = paths.filter(path => gated(policy.owner_gated_paths, path));
  const outside = paths.filter(path => !matches(selected.paths, path));
  const blocking = [
    ...(paths.length === 0 ? ["the change has no paths"] : []),
    ...gate.map(path => `${links.includes(path) ? "link or submodule" : "gate path"} ${path}`),
    ...ownerGated.map(path => `owner-gated path ${path}`),
    ...outside.map(path => `outside class ${selected.name}: ${path}`),
  ];
  return { selected, gate, ownerGated, outside, blocking };
}

function git(repo: string, args: string[]): string {
  const run = Bun.spawnSync(["git", ...args], { cwd: repo, stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } });
  if (run.exitCode !== 0) throw Error(`git ${args.join(" ")} failed: ${run.stderr.toString().trim()}`);
  return run.stdout.toString();
}

/**
 * Whether the checked-out head may merge as a contract-verified change of `className`.
 * `base` is the default branch ref the PR merges into, such as `origin/main`; the policy is read there.
 * `head` is the PR head the operator observed on the forge; the checkout must be exactly that commit,
 * with no uncommitted change. `records` are written-procedure rung results recorded at this head.
 */
export async function mergeEligibility(repo: string, options: { base: string; head: string; className: string; records?: Map<string, { state: "passed" | "failed"; reason: string }>; timeoutMs?: number; again?: boolean }): Promise<MergeEligibility> {
  const policyRef = git(repo, ["rev-parse", "--verify", `${options.base}^{commit}`]).trim();
  const settings = loadLoopSettingsAt(repo, policyRef);
  const head = git(repo, ["rev-parse", "--verify", "HEAD^{commit}"]).trim();
  const empty = { head, policy_ref: policyRef, paths: [], gate_paths: [], owner_gated_paths: [], outside_class: [], results: [], semantic_checks: SEMANTIC_CHECKS };
  const policy = settings.contract_verified_merge;
  if (!policy) return { ...empty, eligible: false, opted_in: false, blocking: ["not opted in"], reason: `the default branch's loop settings declare no contract_verified_merge; every merge needs separate owner approval` };
  const expected = git(repo, ["rev-parse", "--verify", `${options.head}^{commit}`]).trim();
  if (expected !== head) return { ...empty, eligible: false, opted_in: true, blocking: ["head mismatch"], reason: `the checkout is at ${head}, not the PR head ${expected}` };
  const dirty = statusEntries(repo, ["--untracked-files=all"]).map(entry => entry.path);
  if (dirty.length) return { ...empty, eligible: false, opted_in: true, blocking: ["uncommitted changes"], reason: `uncommitted changes are not part of the PR head: ${dirty.join(", ")}` };
  // A shallow boundary or a graft can give another merge base, and with it another set of changed paths.
  if (git(repo, ["rev-parse", "--is-shallow-repository"]).trim() === "true" || existsSync(resolve(repo, git(repo, ["rev-parse", "--git-path", "info/grafts"]).replace(/\n$/, ""))))
    return { ...empty, eligible: false, opted_in: true, blocking: ["incomplete history"], reason: "the clone is shallow or has grafts, so the changed paths can't be determined; run the check in a full clone" };
  const delta = mergePaths(repo, policyRef, head);
  const classified = classifyPaths(settings, policy, options.className, delta.paths, delta.links);
  const base = { head, policy_ref: policyRef, paths: delta.paths, gate_paths: classified.gate, owner_gated_paths: classified.ownerGated,
    outside_class: classified.outside, semantic_checks: SEMANTIC_CHECKS, opted_in: true };
  if (!classified.selected) return { ...base, eligible: false, results: [], blocking: classified.blocking, reason: classified.blocking[0]! };
  const selected = classified.selected;
  const named = selected.rungs.map(name => settings.verification_rungs.find(rung => rung.name === name)!);
  // Paths that need the owner are reported before any check runs, so a long suite is not spent on a change that cannot qualify.
  if (classified.blocking.length) return { ...base, class: selected.name, contract: selected.contract, eligible: false, results: [], blocking: classified.blocking, reason: "the change touches paths this class does not cover" };
  const passes = new SavedPasses(repo, { again: options.again });
  const results = (await runRungs(repo, named, { timeoutMs: options.timeoutMs, committedOnly: true, passes })).map(({ output: _output, ...rest }) => {
    const record = options.records?.get(rest.name);
    return named.find(rung => rung.name === rest.name)?.procedure !== undefined && record && !rest.off_commit ? { ...rest, ...record } : rest;
  });
  // Unlike delivery, no allowance applies: a check that did not pass leaves the decision with the owner.
  const blocking = results.filter(result => result.state !== "passed" || result.off_commit || result.commit !== head).map(result => `rung ${result.name}: ${result.state}`);
  const reused = results.flatMap(({ name, reused }) => reused ? [`${name} (ran at ${reused.commit.slice(0, 7)} on ${reused.passed_at})`] : []);
  const passed = reused.length ? `every named check passed for this head's inputs; reused: ${reused.join(", ")}` : "every named check passed at this head";
  return { ...base, class: selected.name, contract: selected.contract, eligible: blocking.length === 0, results, blocking,
    ...(named.some(rung => rung.inputs) ? { inputs: passes.report() } : {}),
    reason: blocking.length ? "a required check did not pass at this head" : `every changed path is inside the class and ${passed}; confirm the semantic checks before merging` };
}
