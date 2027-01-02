// Entry for the loop operations (references/loop-settings.md, references/review-protocol.md).
//
//   bun scripts/loop/cli.ts route   --repo <dir> --operation <op> [--continues <op>] [--default-branch <branch>]
//   bun scripts/loop/cli.ts context --repo <dir>
//   bun scripts/loop/cli.ts rungs   --repo <dir> (--base <branch> | --merge <sha>) [--stage task|completion] [--allow <rung>[,<rung/subcheck>...]] [--run true]
//                                   [--record <rung>=passed|failed:<what was observed>[;<rung>=...]]
//   bun scripts/loop/cli.ts ci       --repo <dir>
//   bun scripts/loop/cli.ts skip     --repo <dir> --base <branch> --remote-branch <ref> --feature-root <dir> --docs-revision <sha>
//   bun scripts/loop/cli.ts delivery --repo <dir> --merge <sha> --feature-root <dir> --docs-revision <sha>
//   bun scripts/loop/cli.ts isolation --repo <dir> --host-worktree-tool true|false
//   bun scripts/loop/cli.ts claim    --repo <dir> --document <doc> --feature-branch <b> --default-branch <b> --status-description <text>
//                                    --message <text> [--owned <branch>[,<branch>...]] [--client codex|claude|antigravity] [--no-push true]
//   bun scripts/loop/cli.ts review --repo <dir> --document <doc> --commit <sha> --kind spec|implementation|maintenance
//                                  [--outcome <authorized outcome>, for maintenance, whose --document is the record] --docs-revision <sha> --binary <path> --plugin-pin <pin> [--default-branch <branch>] [--timeout-ms <n>]
//                                  [--expected-route host|command [--expected-model <id>]], what `route` answered before
//   bun scripts/loop/cli.ts review-scope --repo <dir> --document <doc> --commit <sha>
//
// --docs-revision takes a conventions source: a bare SHA of vhco-pro/docs, or <owner>/<repo>@<sha>.
//
// `route` prints the role and route an operation runs on; the default branch decides a reviewer's. `review` runs a reviewer role's command
// route and prints its outcome; for a host route it prints the route and runs nothing, because the
// host dispatches its own reviewer. `review-scope` prints the scope of a spec review at the commit: the
// previous spec review, the document diff since it, and whether the pass is full and why. Output is one
// JSON object on stdout.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";
import { loadLoopSettings, loadLoopSettingsAt, routeFor, type LoopOperation } from "./settings";
import { reviewBoundaryAvailable, runReviewRoute, unreadableRepository } from "./review-route";
import { contextReport, loopContext, type LoopContext } from "./procedure";
import { cacheReviewPages, docsCache, sourceName } from "./pages";
import { applicableRungs, deferredRungs, featureDelta, mayAdvance, RUNG_STAGES, runRungs, uncommittedPaths, type RungStage } from "./rungs";
import { ciReport, conventionSupportsSkipPaths, deliveryVerdict, repositoryVisibility, skipMarker } from "./delivery";
import { claim, claimedDocument, isolation } from "./claim";
import { mergeEligibility } from "./merge";
import { reviewerPolicy, reviewerRole } from "./reviewer-policy";
import { diffPaths, rangePaths } from "./git-paths";
import { reviewScope, type ReviewScope } from "./review-scope";
import { execFileSync, execSync } from "node:child_process";
import { readGit } from "../git-read";

const PLUGIN = join(import.meta.dir, "..", "..");

function args(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i]!, value = argv[i + 1];
    if (!flag.startsWith("--") || value === undefined) throw Error(`expected --flag value pairs, got ${flag}`);
    // --record may repeat; every value is kept, separated by a NUL no shell argument can contain.
    out[flag.slice(2)] = flag === "--record" && out.record !== undefined ? `${out.record}\0${value}` : value;
  }
  return out;
}
function need(options: Record<string, string>, name: string): string {
  const value = options[name];
  if (!value) throw Error(`missing --${name}`);
  return value;
}

/** The prompt a command-route reviewer receives: the canonical reviewer instructions and the dispatch identity. */
export function reviewPrompt(input: { repository: string; document: string; commit: string; kind: string; docsRevision: string; binary: string; pluginPin: string; scope?: ReviewScope; recheck?: { criteria: string[]; since: string } }, context?: LoopContext): string {
  const agent = readFileSync(join(PLUGIN, "agents", "vh-adlc-reviewer.agent.md"), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
  return `${agent.trim()}

## Dispatch

- Repository directory: ${input.repository}
- Document: ${input.document}
- Commit: ${input.commit}
- Review kind: ${input.kind}
- Conventions source: ${sourceName(input.docsRevision)}
- vh-adlc binary: ${input.binary}
- Plugin pin: ${input.pluginPin}
${context ? `- Feature guide setting: ${context.feature_guide}\n` : ""}${scopeLines(input.scope)}${input.recheck ? `- Re-check: ${input.recheck.criteria.join(", ")}, changed since ${input.recheck.since}\n` : ""}
${context && context.read.length ? `Repository instructions to check the document against: ${context.read.join(", ")}
` : ""}${context && context.lenses.length ? `Declared lenses, each a check whose failure is a finding at the given severity:
${context.lensText}
` : ""}
Your first action is a command that reads \`${join(docsCache(input.docsRevision), "conventions", "feature-documents.md")}\`.
The dispatcher read every page the repository routes you to in that cache just before starting you. Reply \`PAGE NOT CACHED: <page>\` only after
your own command to read that page's exact path failed in this review; the dispatcher checks the claim.
Read the document itself, or in a repeated review its diff, with a command that prints it.

This dispatch asks for a TARGET line: after the MODEL line, give \`TARGET: ${input.commit}\` with the exact commit you
reviewed, then the records.
${limitLines(input.scope)}`;
}

/** The prompt for a maintenance review: that review's own instructions and its dispatch, without anything for feature reviews. */
export function maintenancePrompt(input: { record: string; commit: string; outcome: string; docsRevision: string }, context: LoopContext): string {
  const references = join(PLUGIN, "references");
  return `${readFileSync(join(references, "maintenance-review.md"), "utf8").trim()}

## Dispatch

- Repository directory: the current directory, a private clone of the reviewed commit
- Maintenance record: ${input.record}
- Commit: ${input.commit}
- Authorized outcome: ${input.outcome}
- Conventions source: ${sourceName(input.docsRevision)}
- Verified page cache for that source: ${docsCache(input.docsRevision)}
- Framework references, with the maintenance procedure in lifecycle.md: ${references}
${context.read.length ? `- Repository instructions: ${context.read.join(", ")}\n` : ""}
The dispatcher read every page the repository routes you to in that cache just before starting you. Reply \`PAGE NOT CACHED: <page>\` only after
your own command to read that page's exact path failed in this review; the dispatcher checks the claim.
Read the maintenance record itself with a command that prints it.

This dispatch asks for a TARGET line: after the MODEL line, give \`TARGET: ${input.commit}\` with the exact commit you
reviewed, then the records.
`;
}

/**
 * The feature_guide value `context` prints, which the spec's author followed. It is information for the
 * reviewer, not review policy, so the default branch's tip may decide it. Undefined when the checkout's
 * settings cannot be read; the reviewed commit's own value then applies.
 */
function printedFeatureGuide(repo: string, defaultBranch?: string): LoopContext["feature_guide"] | undefined {
  try { return contextReport(loadLoopSettings(repo), defaultBranch).feature_guide; } catch { return undefined; }
}

/** The accepted limits a spec review does not raise again; an empty list says so. */
function limitLines(scope?: ReviewScope): string {
  if (!scope?.limits) return "";
  const { scope: stated, deferred } = scope.limits;
  return `
## Accepted limits for this document

Stated limits in Scope:

${stated.length ? stated.join("\n\n") : "(none)"}

Deferred entries:

${deferred || "(none)"}
`;
}

/** The resolved feature-documents convention from the docs cache, which the review command fills first; "" when absent. */
function conventionText(revision: string): string {
  try { return readFileSync(join(docsCache(revision), "conventions", "feature-documents.md"), "utf8"); } catch { return ""; }
}

/** The dispatch lines for a spec review's scope; an implementation review has none. */
function scopeLines(scope?: ReviewScope): string {
  if (!scope) return "";
  if (scope.full) return `- Scope: full pass (${scope.reason})\n`;
  return `- Scope: scoped re-review since the previous spec review at ${scope.previous}; the document diff since then, without its Review Log:

\`\`\`diff
${scope.diff.trimEnd()}
\`\`\`
${scope.reason ? `- Covered or pin files ${scope.reason}\n` : ""}`;
}

/** Written-procedure rung results from --record: one record, or several joined by ";". */
function records(value: string | undefined): Map<string, { state: "passed" | "failed"; reason: string }> {
  const entries = (value ?? "").split("\0").flatMap(item => item.split(/;(?=\s*[a-z0-9-]+=(?:passed|failed):)/)).map(entry => entry.trim()).filter(Boolean);
  return new Map(entries.map(entry => {
    const match = /^([a-z0-9-]+)=(passed|failed):(.+)$/.exec(entry);
    if (!match) throw Error(`--record expects <rung>=passed|failed:<what was observed>, got ${entry}`);
    return [match[1]!, { state: match[2] as "passed" | "failed", reason: `recorded: ${match[3]}` }] as const;
  }));
}

/**
 * Saves a finished review's records as the reviewer returned them, so `review check` compares the document
 * with this file and not with a copy made from the document. A failed write is reported with the review,
 * which is not lost for it.
 */
export function savedRecords(records: string, write = (file: string, text: string) => writeFileSync(file, text, { mode: 0o400, flag: "wx" })): { records_file: string; records_sha256: string } | { records_file_error: string } {
  let directory: string | undefined;
  try {
    directory = mkdtempSync(join(tmpdir(), "vh-adlc-review-records-"));
    const file = join(directory, "records.txt");
    write(file, records);
    return { records_file: file, records_sha256: createHash("sha256").update(records).digest("hex") };
  } catch (error) {
    if (directory) rmSync(directory, { recursive: true, force: true });
    return { records_file_error: `the records could not be saved to a file: ${(error as Error).message}` };
  }
}

export async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const options = args(rest);
  const repo = need(options, "repo");
  // A review takes its reviewer from the default branch and the rest from the reviewed commit, never from the working tree.
  if (command === "review-scope") {
    console.log(JSON.stringify(reviewScope(repo, need(options, "document"), need(options, "commit"))));
    return 0;
  }
  if (command === "merge-eligibility") {
    // The policy comes from the default branch inside mergeEligibility, never from the working tree.
    const result = await mergeEligibility(repo, { base: need(options, "base"), head: need(options, "head"), className: need(options, "class"), records: records(options.record) });
    console.log(JSON.stringify(result)); return result.eligible ? 0 : 3;
  }
  if (command === "route") {
    const operation = need(options, "operation") as LoopOperation;
    // A reviewer's route is the one `review` takes, so neither reads the working tree for it.
    const reviewer = reviewerRole(operation, options.continues as Exclude<LoopOperation, "resume"> | undefined);
    const decided = reviewer ? reviewerPolicy(repo, options["default-branch"]) : { settings: loadLoopSettings(repo) };
    if ("pending" in decided) { console.log(JSON.stringify({ role: reviewer, status: "pending", reason: decided.pending })); return 3; }
    const { settings } = decided, source = "source" in decided ? { reviewer_settings: decided.source } : {};
    const boundaryAvailable = settings.fallback_to_host_without_boundary ? reviewBoundaryAvailable() : undefined;
    console.log(JSON.stringify({ ...routeFor(settings, operation, {
      ...(options.continues ? { continues: options.continues as Exclude<LoopOperation, "resume"> } : {}),
      ...(boundaryAvailable === undefined ? {} : { boundaryAvailable }),
    }), ...source }));
    return 0;
  }
  const settings = command === "review" ? (undefined as unknown as ReturnType<typeof loadLoopSettings>) : loadLoopSettings(repo);
  if (command === "context") { console.log(JSON.stringify(contextReport(settings, options["default-branch"]))); return 0; }
  if (command === "isolation") { console.log(JSON.stringify(isolation(settings, repo, { hostWorktreeTool: options["host-worktree-tool"] === "true" }))); return 0; }
  if (command === "claim") {
    const document = need(options, "document"), featureBranch = need(options, "feature-branch"), description = need(options, "status-description");
    const result = await claim(repo, { document, featureBranch, defaultBranch: need(options, "default-branch"), message: need(options, "message"),
      client: options.client, noPush: options["no-push"] === "true",
      ownedBranches: options.owned ? options.owned.split(",") : [],
      edit: text => claimedDocument(text, { featureBranch, description }) });
    console.log(JSON.stringify(result)); return result.status === "claimed" ? 0 : 3;
  }
  if (command === "ci") {
    const visibility = settings.ci_trigger === "manual" ? "unknown" : repositoryVisibility(repo);
    console.log(JSON.stringify(ciReport(settings, visibility))); return 0;
  }
  if (command === "skip") {
    const base = execSync(`git merge-base ${need(options, "base")} HEAD`, { cwd: repo }).toString().trim();
    const supportsSkipPaths = conventionSupportsSkipPaths(need(options, "docs-revision"));
    // The push range counts every path any outgoing commit touched, so a change reverted later still counts.
    const result = skipMarker(settings, { commit: diffPaths(repo, "HEAD^", "HEAD"), pushRange: rangePaths(repo, `${need(options, "remote-branch")}..HEAD`), prDiff: diffPaths(repo, base, "HEAD") },
      { supportsSkipPaths, featureRoot: need(options, "feature-root") });
    console.log(JSON.stringify(result)); return 0;
  }
  if (command === "delivery") {
    const verdict = await deliveryVerdict(settings, repo, need(options, "merge"), { featureRoot: need(options, "feature-root"), supportsSkipPaths: conventionSupportsSkipPaths(need(options, "docs-revision")) });
    console.log(JSON.stringify(verdict)); return verdict.delivered ? 0 : 3;
  }
  if (command === "rungs") {
    // Without --stage the command checks every applicable rung, so a caller that forgets it never checks less.
    const stage = (options.stage ?? "completion") as RungStage;
    if (!RUNG_STAGES.includes(stage)) throw Error(`--stage must be task or completion, got ${options.stage}`);
    if (stage === "task" && options.merge) throw Error("--stage task does not apply after a merge: delivery is a completion-stage check");
    const declared = settings.verification_rungs.length > 0;
    const delta = featureDelta(repo, options.merge ? { merge: options.merge } : { base: need(options, "base") });
    const applicable = applicableRungs(settings, delta.paths, stage);
    // Reported with or without --run, so implement's Finish can learn what ship still has to run.
    const deferred = deferredRungs(settings, delta.paths, stage).map(rung => rung.name);
    // A procedure rung's result is recorded by the operation that performed it, at the current head.
    // Each --record holds one record or several joined by ";". A ";" splits only where another
    // <rung>=passed|failed: follows, so a record's own text may contain one.
    const recorded = records(options.record);
    const results = options.run === "true" ? (await runRungs(repo, applicable, { committedOnly: stage === "completion" })).map(({ output, ...rest }) => {
      const record = recorded.get(rest.name);
      const procedure = applicable.find(rung => rung.name === rest.name)?.procedure !== undefined;
      return { ...rest, ...(record && procedure && !rest.off_commit ? record : {}), output_tail: output?.slice(-2000) };
    }) : [];
    // After a merge the checks must have run at that merge itself: results from any other checkout
    // (a later repair on the default branch, say) block rather than stand in for it.
    const head = execFileSync("git", ["rev-parse", "--verify", `${options.merge ?? "HEAD"}^{commit}`], { cwd: repo }).toString().trim();
    const verdict = options.run === "true" ? mayAdvance(results, { head, declared, allowances: options.allow ? options.allow.split(",") : [] })
      : { advance: !declared, lookup: declared ? "rungs" : "agents-md", blocking: applicable.map(r => r.name) };
    // A task's checks may run before its commit, so the report names what that commit still has to hold.
    const uncommitted = stage === "task" ? { uncommitted: uncommittedPaths(repo) } : {};
    // Every declared rung is reported; one held back for the completion stage, or whose path condition does
    // not hold, is listed as not run with that reason, and takes no part in the verdict above.
    const report = options.run === "true" ? settings.verification_rungs.map(rung => results.find(result => result.name === rung.name) ?? {
      name: rung.name, state: "not run" as const, commit: head,
      reason: deferred.includes(rung.name) ? "it runs at the completion stage only"
        : `its path condition does not hold for this feature (${rung.when === "always" ? "always" : rung.when.paths.join(", ")})` }) : [];
    console.log(JSON.stringify({ declared, stage, range: delta.range, paths: delta.paths, applicable: applicable.map(r => r.name), deferred, results: report, ...uncommitted, ...verdict }));
    return verdict.advance ? 0 : 3;
  }
  if (command === "review") {
    const kind = need(options, "kind");
    if (kind !== "spec" && kind !== "implementation" && kind !== "maintenance") throw Error("--kind must be spec, implementation or maintenance");
    const unreadable = unreadableRepository(repo);
    if (unreadable) { console.log(JSON.stringify({ status: "pending", reason: unreadable })); return 3; }
    const operation: LoopOperation = kind === "spec" ? "spec review" : kind === "maintenance" ? "maintenance review" : "review";
    const decided = reviewerPolicy(repo, options["default-branch"]);
    if ("pending" in decided) { console.log(JSON.stringify({ role: reviewerRole(operation), status: "pending", reason: decided.pending })); return 3; }
    const policy = decided.settings, source = decided.source ? { reviewer_settings: decided.source } : {};
    const boundaryAvailable = policy.fallback_to_host_without_boundary ? reviewBoundaryAvailable() : undefined;
    const route = routeFor(policy, operation,
      boundaryAvailable === undefined ? {} : { boundaryAvailable });
    // The target is settled before any answer, a host one included; its own settings have no say in the route.
    const resolved = (name: string) => { try { return readGit(repo, "rev-parse", "--verify", "--end-of-options", `${name}^{commit}`).toString().trim(); } catch { return undefined; } };
    const unresolved = (what: string) => { console.log(JSON.stringify({ role: route.role, status: "pending", reason: `Git could not resolve ${what} to a commit`, ...source })); return 3; };
    const asked = need(options, "commit"), commit = resolved(asked);
    if (!commit) return unresolved(asked);
    // A caller that acted on an earlier `route` answer says what it was, because the default branch can change in between.
    const expected = options["expected-route"];
    if (expected === undefined ? options["expected-model"] !== undefined : expected !== "host" && expected !== "command")
      throw Error("--expected-route must be host or command, and --expected-model needs it");
    if (expected !== undefined && (expected !== route.route || options["expected-model"] !== route.model)) {
      const named = (kind: string, model?: string) => `${kind} ${model ? `with model ${model}` : "without a model"}`;
      console.log(JSON.stringify({ role: route.role, status: "pending", reason: `the reviewer's route changed after the caller read it: it was ${named(expected, options["expected-model"])}, and is ${named(route.route, route.model)}`, ...source }));
      return 3;
    }
    if (route.route !== "command" || !route.argv) { console.log(JSON.stringify({ status: "host", ...route, ...source })); return 0; }
    const document = need(options, "document");
    // The reviewer compares the record with what was authorized, so the caller has to say it.
    if (kind === "maintenance" && !options.outcome?.trim()) throw Error("missing --outcome");
    let recheck: { criteria: string[]; since: string } | undefined;
    if (kind === "implementation" && options.recheck) {
      const base = need(options, "since"), since = resolved(base);
      if (!since) return unresolved(`the re-check base ${base}`);
      recheck = { criteria: options.recheck.split(",").map(id => id.trim()).filter(Boolean), since };
    }
    // The reviewer reads every routed page from the cache and may not be able to fetch one itself.
    const pages = cacheReviewPages({ repo, commit, revision: need(options, "docs-revision"), binary: need(options, "binary"), pluginPin: need(options, "plugin-pin") });
    if (pages.reason) {
      const reason = pages.missing.length ? `convention pages the reviewer reads could not be cached: ${pages.missing.join(", ")} (${pages.reason})` : `the conventions source could not be confirmed: ${pages.reason}`;
      console.log(JSON.stringify({ role: route.role, status: "pending", reason, ...source }));
      return 3;
    }
    // What the reviewer reads and judges by is the reviewed commit's, never the working tree's. Nothing else in that
    // commit's settings is read, so a broken role there can't stop the default branch's reviewer.
    const context = loopContext(loadLoopSettingsAt(repo, commit, { overridePath: null, only: kind === "maintenance" ? ["project_procedure", "instruction_files"] : ["project_procedure", "instruction_files", "lenses", "feature_guide"] }));
    const prompt = kind === "maintenance" ? maintenancePrompt({ record: document, commit, outcome: options.outcome!, docsRevision: need(options, "docs-revision") }, context) : reviewPrompt({ repository: kind === "spec" ? "the current directory, a read-only export of the commit" : "the current directory, a private clone of the reviewed commit",
      document, commit, kind, docsRevision: need(options, "docs-revision"), binary: need(options, "binary"), pluginPin: need(options, "plugin-pin"),
      ...(kind === "spec" ? { scope: reviewScope(repo, document, commit) } : {}),
      recheck }, { ...context, feature_guide: printedFeatureGuide(repo, options["default-branch"]) ?? context.feature_guide });
    const cancellation = new AbortController();
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
    const cancel = (signal: typeof signals[number]) => cancellation.abort(signal);
    const stopped = () => ({ status: "pending" as const, reason: `the review was stopped by ${cancellation.signal.reason}` });
    for (const signal of signals) process.on(signal, cancel);
    try {
      let outcome = await runReviewRoute({ repo, commit, since: recheck?.since, kind, document, route: { model: route.model!, argv: route.argv, ...(route.model_attestation ? { model_attestation: route.model_attestation } : {}) }, prompt,
        scratch: policy.review_scratch, timeoutMs: options["timeout-ms"] ? Number(options["timeout-ms"]) : undefined,
        convention: conventionText(need(options, "docs-revision")), pagesDir: docsCache(need(options, "docs-revision")), signal: cancellation.signal })
        .catch(async (error: unknown) => {
          // A terminal can interrupt Git and the controller during a synchronous snapshot.
          await setImmediate();
          if (!cancellation.signal.aborted) throw error;
          return stopped();
        });
      // Keep cancellation details the route already reported. Otherwise deliver queued signals before reporting or saving records.
      if (outcome.status === "ready" || !cancellation.signal.aborted) {
        await setImmediate();
        if (cancellation.signal.aborted) outcome = stopped();
      }
      // The file is what `vh-adlc review check` compares a feature document with; a maintenance record has no such check.
      console.log(JSON.stringify({ role: route.role, ...outcome, ...(outcome.status === "ready" && kind !== "maintenance" ? savedRecords(outcome.records) : {}), ...source }));
      return outcome.status === "ready" ? 0 : 3;
    } finally {
      for (const signal of signals) process.off(signal, cancel);
    }
  }
  throw Error(`unknown command ${command ?? ""}; use route, context, rungs, ci, skip, delivery, isolation, claim, merge-eligibility, review or review-scope`);
}

if (import.meta.main) {
  main(process.argv.slice(2)).then(code => process.exit(code), error => {
    console.log(JSON.stringify({ status: "error", reason: (error as Error).message }));
    process.exit(2);
  });
}
