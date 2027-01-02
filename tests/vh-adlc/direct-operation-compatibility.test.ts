import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const baseline = "b313327b134bc5ecfa7167856d4b567f8701ba06";
// Keep the owner summary, finding rules, drift re-review limit, the proportionality gate
// (michielvha/vh-adlc#148: harm statement and convergence trigger) and the author-added extras
// exception (michielvha/vh-adlc#141) in the spec baseline, and the rules under severity by consequence
// (docs/specs/proportional-review.md), and the acceptance item that closes a spec acceptance request
// (docs/specs/owner-ask-links.md, K-01 and K-02).
// Criterion-verdict reviews (docs/specs/criterion-verdict-review.md, accepted 2026-12-08) add the advisory review
// steps under the new convention and keep the older steps for older ones, in the spec and review skills.
// The hold reply example in K-02 names the reviewed commit (michielvha/vh-adlc#229, R-18 F-06).
const specBaseline = "ed06a3f88725f306cdee49189cca4a70c39beb7e";
const reviewBaseline = "93ca1c4cb42b25d8628cd57539d25b9bd72429c1";
// The proportionality gate (michielvha/vh-adlc#148) adds the harm statement step to investigate.
const investigateBaseline = "e53fe39e7461b95c27b7481514688ee998970e18";
// The owner approved the rule that an agent-behavior proof needs a committed script that reruns it
// (docs/specs/reproducible-agent-proofs.md, parked in favour of this short rule). Keep it as the implement baseline.
const implementBaseline = "8d5a639bf3626a95901a125c0aeeff3e24b0f335";
test.each(["investigate", "spec", "tasks", "implement", "review", "ship", "resume"])("direct %s keeps its approved operation body", (name) => {
  const path = `plugins/vh-adlc/skills/vh-adlc-${name}/SKILL.md`;
  const revision = name === "spec" ? specBaseline : name === "review" ? reviewBaseline : name === "investigate" ? investigateBaseline : name === "implement" ? implementBaseline : baseline;
  const old = Bun.spawnSync(["git", "show", `${revision}:${path}`], { cwd: root, stdout: "pipe", stderr: "pipe" });
  expect(old.exitCode).toBe(0);
  const body = (text: string) => text.slice(text.indexOf("The plugin directory is two levels"));
  let current = readFileSync(join(root, path), "utf8");
  // Loop settings (docs/specs/shared-development-loop.md) add one section; the rest of the body is unchanged.
  const loopStart = current.indexOf("## Loop routes\n");
  expect(loopStart).toBeGreaterThan(0);
  {
    const next = current.indexOf("\n## ", loopStart + 1);
    const loopEnd = next < 0 ? current.length : next + 1;
    const loop = current.slice(loopStart, loopEnd);
    for (const phrase of [".vh-adlc/loop.yaml", "scripts/loop/cli.ts route", "references/loop-settings.md", "host default", "scripts/loop/cli.ts context", "project procedure"]) expect(loop).toContain(phrase);
    if (name === "resume") expect(loop).toContain("--continues");
    if (name === "implement") for (const phrase of ["cli.ts isolation", "enter-host-worktree", "cli.ts claim", "unrelated"]) expect(loop).toContain(phrase);
    if (name === "implement") expect(loop).toContain("replace Enter steps 1 and 6");
    if (name === "ship") expect(loop).toContain("replaces the documentation-only skip-marker rule");
    if (name === "resume") expect(loop).toContain("cli.ts claim");
    if (name === "investigate") for (const phrase of ["findings_document: always", "extend a covering document", "only copy of the findings", "act now, track", "primary sources"]) expect(loop).toContain(phrase);
    if (name === "spec") expect(loop).toContain("lenses");
    if (name === "implement" || name === "ship") for (const phrase of ["verification rungs", "scripts/loop/cli.ts rungs"]) expect(loop).toContain(phrase);
    // Stage-scoped rungs (docs/specs/stage-scoped-verification-rungs.md): exact commands, never the stage-less one.
    const rungs = "`bun scripts/loop/cli.ts rungs --repo <dir> --base <default branch>";
    if (name === "implement") for (const command of [`${rungs} --stage task --run true\``, `${rungs} --stage task\``]) expect(loop).toContain(command);
    if (name === "ship") for (const command of [`${rungs} --stage completion --run true\``, "--merge <merge commit> --stage completion --run true"]) expect(loop).toContain(command);
    // Saved passes (docs/specs/test-once.md): a reused rung counts, and the report says which run it relies on.
    if (name === "implement" || name === "ship") for (const phrase of ["a reused rung", "the commit and date of the run it relies on"]) expect(loop).toContain(phrase);
    if (name === "implement" || name === "ship") expect(current).not.toContain("rungs --repo <dir> --base <default branch> --run true");
    if (name === "ship") for (const phrase of ["--merge", "cli.ts ci", "cli.ts skip", "cli.ts delivery"]) expect(loop).toContain(phrase);
    if (name === "spec" || name === "review") for (const phrase of ["scripts/loop/cli.ts review", "references/review-protocol.md", "pending", "requested model"]) expect(loop).toContain(phrase);
    current = (current.slice(0, loopStart) + current.slice(loopEnd)).replace(/\n+$/, "\n");
  }
  // Shared issue labels (docs/specs/shared-issue-labels.md) add one section to the operations that file issues.
  if (name === "investigate" || name === "spec") {
    const start = current.indexOf("## Issue labels\n");
    expect(start).toBeGreaterThan(0);
    const next = current.indexOf("\n## ", start + 1), end = next < 0 ? current.length : next + 1;
    const section = current.slice(start, end);
    for (const phrase of ["scripts/labels/cli.ts file", "references/issues.md", "--preview", "--approved-digest", "missing labels", `--operation ${name}`]) expect(section).toContain(phrase);
    if (name === "investigate") for (const phrase of ["act now", "--waiting-on prerequisite", "--waiting-on decision", "reject"]) expect(section).toContain(phrase);
    if (name === "spec") expect(section).toContain("no state label");
    current = (current.slice(0, start) + current.slice(end)).replace(/\n+$/, "\n");
  } else expect(current).not.toContain("## Issue labels\n");
  if (name === "implement" || name === "ship") {
    const start = current.indexOf("## Documentation impact\n"), end = current.indexOf("## Start\n", start);
    expect(start).toBeGreaterThan(0); expect(end).toBeGreaterThan(start);
    const section = current.slice(start, end);
    for (const phrase of ["committed HEAD", "roots --repo", "knowledge", "before", "first", "manual", "missing-page", "--metadata-path", "incomplete", "references/docs-impact.md"]) expect(section).toContain(phrase);
    if (name === "implement") expect(section).toContain("before ticking/committing");
    else for (const phrase of ["owner-authorized", "preflight succeeds", "no completion", "review-refresh"]) expect(section).toContain(phrase);
    current = current.slice(0, start) + current.slice(end);
  }
  // Proportional review (docs/specs/proportional-review.md) adds the follow-up review after merge to ship and resume.
  if (name === "ship" || name === "resume") {
    const start = current.indexOf("## Follow-up review after merge\n");
    expect(start).toBeGreaterThan(0);
    const next = current.indexOf("\n## ", start + 1), end = next < 0 ? current.length : next + 1;
    const section = current.slice(start, end).replace(/\s+/g, " ");
    for (const phrase of ["names the product profile as the context for severity", "pending Deferred entries", "On an older revision"]) expect(section).toContain(phrase);
    if (name === "ship") for (const phrase of ["drop, follow-up or gap", "--operation follow-up", "gh issue list --state all", "`docs/follow-up-<slug>`", "never merges the PR itself", "needs no feature writer entry or handoff"]) expect(section).toContain(phrase);
    current = (current.slice(0, start) + current.slice(end)).replace(/\n+$/, "\n");
  } else expect(current).not.toContain("## Follow-up review after merge\n");
  if (name === "ship") {
    const promotionStart = current.indexOf("## Article and promotion handoff\n");
    const promotionEnd = current.indexOf("## After an authorized merge\n", promotionStart);
    expect(promotionStart).toBeGreaterThan(0);
    expect(promotionEnd).toBeGreaterThan(promotionStart);
    const promotion = current.slice(promotionStart, promotionEnd);
    for (const requirement of ["vh-adlc-blog promote", "Internal-only", "Do not invoke", "do not make promotion a feature gate", "PR does not establish"]) expect(promotion).toContain(requirement);
    current = current.slice(0, promotionStart) + current.slice(promotionEnd);
    const start = current.indexOf("## After an authorized merge\n");
    const end = current.indexOf("## Report\n", start);
    expect(start).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(start);
    const cleanup = current.slice(start, end);
    for (const requirement of [
      "delete_branch_on_merge",
      "after-merge",
      "references/branches.md",
      "contained in",
      "does not authorize a",
      // Contract-verified merge (owner direction 2026-12-09): an opted-in repository's mechanical PR merges through its gates.
      "contract-verified merge",
      "merge-eligibility",
    ]) expect(cleanup).toContain(requirement);
    current = current.slice(0, start) + current.slice(end);
  }
  // Orchestration session hygiene (docs/specs/orchestration-session-hygiene.md) adds the orchestration
  // handover to resume's same-feature handoff rule.
  // Resume runs one step and names the next (docs/specs/session-context-rules.md, accepted 2026-12-29 at 972985de).
  if (name === "resume") {
    const oneStep = "The sibling skill paths are relative to this skill's directory.\n\nRun that one step, then end the session's work: run `next` once more and report what it names. When it names\nan operation that needs nothing from the owner first, give the exact command that starts it in a fresh\nsession. For an owner decision, an owner acceptance or `ship`, say what the owner has to do and give no\ncommand that presumes it. For `none`, say that nothing is left. An orchestrated sub-session sends the same\nreport to its orchestrator.";
    expect(current).toContain(oneStep);
    current = current.replace(oneStep, () => "The sibling skill paths are relative to this skill's directory. Carry on step by step, running `next`\nagain after each one, until a step needs the owner or authority you do not have.");
  }
  if (name === "resume") {
    const handover = ", except the orchestration\nhandover in `references/authority.md` (Handoff), where the owner's request to orchestrate is that\nconfirmation.";
    expect(current).toContain(handover);
    current = current.replace(handover, ".");
  }
  // Each approved addition below is matched together with the text around it, so it cannot move elsewhere.
  const removeApproved = (before: string, addition: string, after: string, original = "") => {
    expect(current.split(before + addition + after).length - 1).toBe(1);
    current = current.replace(before + addition + after, before + original + after);
  };
  // Feature guides (docs/specs/feature-guides.md, accepted 2027-01-02) add guide work to resume, in its own
  // section and in two pointers to it. The section applies only with feature_guide: required.
  if (name === "resume") {
    const start = current.indexOf("## Guide work\n");
    expect(start).toBeGreaterThan(0);
    const next = current.indexOf("\n## ", start + 1), end = next < 0 ? current.length : next + 1;
    expect(current.slice(start, end)).toStartWith("## Guide work\n\nThis section applies only when `cli.ts context` prints `feature_guide` as `required`.");
    current = (current.slice(0, start) + current.slice(end)).replace(/\n+$/, "\n");
    removeApproved("the issue and any PR.\n", "   Then look for [Guide work](#guide-work), which needs no feature worktree.\n", "3. Establish the owning worktree.");
    removeApproved("| `none` | Report that nothing is left", ", unless [guide work](#guide-work) is", " |");
  } else expect(current).not.toContain("## Guide work\n");
  // Ship gains its own section, which applies only with the setting, and a sentence on the PR's line. The sections
  // removed above hold the other pointers, which feature-guide.test.ts checks.
  if (name === "ship") {
    const start = current.indexOf("## Feature guide\n");
    expect(start).toBeGreaterThan(current.indexOf("## Deliver\n"));
    const end = current.indexOf("\n## ", start + 1) + 1;
    expect(current.slice(start, end)).toStartWith("## Feature guide\n\nThis section applies only when `cli.ts context` prints `feature_guide` as `required`.");
    current = current.slice(0, start) + current.slice(end);
    removeApproved("`references/authority.md` applies before the first write.", " With `feature_guide: required`, look for\n   [guide work](#feature-guide) of a merged feature before you need that worktree.", "\n3. Before any GitHub write");
    removeApproved("editing the message with `guides/humanize-prose.md`.", " With\n   `feature_guide: required`, this is the feature branch's last commit: word `status_description` so that it stays\n   true after the merge, and name no PR or merge that it waits for.", "\n\nA feature with unmet criteria");
    removeApproved("a residual says `Refs`.", " With `feature_guide: required`, the body also has\n   the `Guide:` line of [Feature guide](#feature-guide).", " Edit the body with `guides/humanize-prose.md`\n   at the revision.");
    removeApproved("merging waits for the owner.", "\nWith `feature_guide: required`, every ship report also lists the open guide PRs whose feature has merged, and what each\none waits for.", "\n");
  } else expect(current).not.toContain("## Feature guide\n");
  if (name === "spec") removeApproved("with a Test Plan row naming a real check.\n",
    "- When `cli.ts context` prints `feature_guide` as `required`, write the `Guide:` line in Scope as\n  `references/spec-reference.md` (The guide line) says.\n", "- Where the design changes state");
  // Public marketplaces and logo (docs/specs/public-marketplaces-and-logo.md) trims vh-adlc-spec/SKILL.md
  // below Antigravity's 24,000-byte load cap by relocating reference blocks into references/spec-reference.md.
  // Restore them before the bounded-spec-review assertions below so step 1 matches verbatim.
  if (name === "spec") {
    const specRef = readFileSync(join(root, "plugins/vh-adlc/references/spec-reference.md"), "utf8");
    expect(specRef).toContain("When the resolved template includes `### Owner summary` inside Context");

    const stepsPointer = "1. Do [Before each review](#before-each-review), then commit the document and dispatch `vh-adlc-reviewer` by following steps 1 and 2 in `references/spec-reference.md` (Older-convention review steps 1 and 2).";
    const stepsOriginal = `1. Do [Before each review](#before-each-review), then commit the document; a review targets an exact
   commit. Call it X. When \`vh-adlc fresh\` shows the
   spec review stale from drift alone (covered changes on the default branch, an unchanged baseline),
   first bring that work in. With a \`branch\` field, run \`git merge origin/<default branch>\` on the feature
   branch in its owning worktree; without one, run \`git merge --ff-only origin/<default branch>\` on the
   default branch. Git keeps unrelated uncommitted work through either. Let Git decide whether it can: if
   it refuses, report its message and stop, never stash or discard anything to get past it. If the merge
   changes the normative baseline, revise instead, as below. X is then the resulting commit. If drift
   alone prompted the re-review of a \`planned\` or \`in-progress\` spec, follow the
   [drift re-review limit](#drift-re-reviews).
2. Dispatch \`vh-adlc-reviewer\` as \`references/review-protocol.md\` describes, with the document, X, kind
   \`spec\`, the docs revision, the binary path, the plugin pin and the scope
   \`bun scripts/loop/cli.ts review-scope\` prints for X. If dispatch is impossible, write the handoff and leave
   the review pending.`;
    expect(current).toContain(stepsPointer);
    expect(specRef).toContain("1. Do Before each review in `skills/vh-adlc-spec/SKILL.md`, then commit the document;");
    expect(specRef).toContain("2. Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes");
    current = current.replace(stepsPointer, stepsOriginal);

    const nitPointer = "   For the nit rule under an older convention (when it applies, same-commit handling, reporting, and fallback), follow `references/spec-reference.md` (Older-convention nit rule).";
    const nitOriginal = `   The nit rule applies when the resolved \`conventions/feature-documents.md\` states it: its Review log
   section says that a baseline nit alone never triggers a revision. A page that only
   lists \`nit\` as a record value does not state it. When it applies, follow it in that same commit: fix
   every nit of the pass, factual or judgement and in any section, only when the pass's blocking or
   should-fix findings change the normative baseline, and never a free-text widening nit. Raise no nit as an Open Question. List every nit you did not apply, from every pass this run
   handled, with its review and finding IDs and one line, in your report and the owner-facing summary, not
   in the document; under [severity by consequence](#under-severity-by-consequence) the summary triages
   them as that section says. When the resolved page does not state it, apply a factual nit like any other factual
   finding and turn a judgement nit into an Open Question, as before the rule, and say in the report that
   the nit rule needs the plugin's own pin from \`knowledge.md\`.`;
    expect(current).toContain(nitPointer);
    expect(specRef).toContain("The nit rule applies when the resolved `conventions/feature-documents.md` states it:");
    current = current.replace(nitPointer, nitOriginal);

    const driftPointer = "## Drift re-reviews\n\nThis section applies only under a convention without the advisory sentence. Read `references/spec-reference.md` (Drift re-reviews) for the one-revision, one-follow-up limit, out-of-scope finding rule, and plain-language blocker report.";
    const driftOriginal = `## Drift re-reviews

This section applies only under a convention without the advisory sentence.

If a clean re-review leaves the accepted baseline intact, keep the acceptance and finish the review.
When a blocking finding requires a revision, revise once against the accepted scope. Limit edits to
what the default-branch changes affect and to defects a finding shows in the feature's behavior or
proof. Apply the same limit to nits.

If a finding calls for a new mechanism or guidance beyond the feature, leave it out of the revision.
This includes new release or publication checks, tool pins and extra procedures. Ask the owner one
question about the extra work and recommend dropping or deferring it. If there is no fix within scope
for a blocking finding, wait for the owner before requesting another review.

After the revision, request one independent follow-up. If it is clean, follow the acceptance step for
any changed baseline. If it still has a blocking finding, record the pass and stop. Wait for the owner
before revising or requesting another review. Say what the feature does, why it is blocked and what
you propose. Usually that means returning to the accepted text with only the fixes the feature needs.
Use plain feature terms in this report, without review IDs, finding codes or convention names.`;
    expect(current).toContain(driftPointer);
    expect(specRef).toContain(driftOriginal);
    current = current.replace(driftPointer, driftOriginal);

    const summaryPointer = "Write every owner question in terms of the feature and the decision the owner needs to make. Keep\nreview IDs, finding codes and convention names with the review details. Follow the checklist in\n`references/spec-reference.md` (Owner-facing summary checklist) whenever you finish spec work or\nbefore each acceptance request.";
    const summaryOriginal = `Write every owner question in terms of the feature and the decision the owner needs to make. Keep
review IDs, finding codes and convention names with the review details.

Whenever you finish spec work, summarize the current spec in the conversation. Before each acceptance
or renewed acceptance request, give the owner enough information to decide without reading the document
end to end or reopening earlier progress updates. Scale the summary to the feature; use plain language
and a few short paragraphs or bullets covering:

- The problem, intended outcome and proposed user-visible behavior.
- What is included, what stays unchanged or local, and what is excluded.
- Significant defaults, side effects, permissions and trade-offs.
- Migration, compatibility and rollback when relevant.
- The validation plan, current review result, and remaining blockers, limitations or deferred tests.
- Exactly what acceptance authorizes and which later actions still need separate approval.

For a revised spec, explain what changed since the last accepted version. Distinguish planned checks
from executed checks and spec review from implementation verification. Link the full document for
details; a link, review verdict or list of criterion IDs does not replace the summary. The document
remains the canonical scope and the existing acceptance and status gates still apply.`;
    expect(current).toContain(summaryPointer);
    expect(specRef).toContain("Whenever you finish spec work, summarize the current spec in the conversation.");
    current = current.replace(summaryPointer, summaryOriginal);
  }
  // The bounded spec review (docs/internal/maintenance/bounded-spec-review.md) moves the sweep and the format
  // checks into one section both review modes point at, and scopes a re-review to the fixes and the diff.
  if (name === "spec") {
    const section = `## Before each review

Do this before every spec review and before you ask for acceptance. The reviewer returns no findings on
format, so this is where format gets checked.

1. Sweep every rule you changed. For each rule, limit, default, ID or term that changed since the last
   review, or while drafting when there has been none, search the whole document for every place that states it, the Owner summary, Tasks and Deferred
   included, and make them agree in the same commit. In your report, name each changed rule and the sections
   you corrected.
2. Run \`vh-adlc lint <doc>\` and fix what it reports until its result is \`pass\`.
3. Settle \`covers\`. Lint's \`data.uncovered_paths\` lists files the normative sections and Tasks name that
   \`covers\` leaves out. Add each one whose change can affect the feature and leave out the ones the document
   only mentions. Compare these yourself, because the list skips them: directories, patterns, files cited with a
   line number, new files at the repository root or without a lowercase extension, and, outside Tasks, new files
   under a new top-level directory. A lint result without that field comes from an older binary: compare every
   path yourself.
4. Read the frontmatter once against the document: \`status_description\`, \`issue\` and \`goal\` are current.

`;
    removeApproved("fix what it reports before committing.\n\n", section, "## Review mode\n");
    removeApproved("from the previous version. Put any of those choices you cannot settle into Open Questions, except\n  a compatibility-only choice the 0.x rule in Start settles.\n", "", "- Put every judgement call",
      "- When you change a rule, limit or default, search the document for every other place that states it and\n  change them all in the same commit.\n");
    removeApproved("you never request a second review on your own.\n\n1. ", "Do [Before each review](#before-each-review), then commit the document; a review targets an exact commit.\n   Call it X. Changes on the default branch alone", "\n   need no new review.",
      "Commit the document first; a review targets an exact commit. Call it X. Changes on the default branch alone");
    removeApproved("list the rest. Do", "\n   [Before each review](#before-each-review) again on the revision. Do not request another review.", "\n5. Present", " not\n   request another review.");
    removeApproved("before the owner accepts it again. It ", "checks the earlier fixes and the diff\n`review-scope` computes, not the whole document again.", " Never ask for renewed", "covers the whole document, and its\ndispatch names the diff `review-scope` computes.");
    removeApproved("even if\nthe spec is now in draft.\n\n1. ", "Do [Before each review](#before-each-review), then commit the document; a review targets an exact\n   commit. Call it X. When `vh-adlc fresh` shows the", "\n   spec review stale", "Commit the document first; a review targets an exact commit. Call it X. When `vh-adlc fresh` shows the");
  }
  // Stored records are compared with the file the review command wrote (michielvha/vh-adlc#438, F-07).
  if (name === "review") removeApproved("isolation (`procedural` unless the host is verified to enforce the reviewer's restrictions). ",
    "Check\n   them with `vh-adlc review check` as `references/review-protocol.md` (Records) describes, and quote its result.",
    "\n3. For every criterion",
    "Save the\n   stored text to a scratch file outside the repository and run\n   `vh-adlc review check <doc> --review R-<n> --returned <file>`. Quote its result.");
  if (name === "spec") {
    removeApproved("with a Review Log row at X, then run\n   `vh-adlc review check` ", "as `references/review-protocol.md` (Records) describes", ". A reply that holds", "against the same text");
    removeApproved("before changing anything. Then run `vh-adlc review check` ", "as\n   `references/review-protocol.md` (Records) describes.", "\n4. Check the", "against the same text.");
  }
  // The native harness feature check (michielvha/vh-adlc#369) adds one sentence beside the harm statement.
  const nativeCheck: Record<string, string> = {
    spec: "\n  When the design would give an agent harness a capability, record the native feature check that section\n  describes and, for a fallback, the supported harnesses that lack the feature and how the fallback is\n  retired.",
    investigate: "\n   When the fix would give an agent harness a capability, include the native feature check that section\n   describes.",
  };
  if (name === "spec") removeApproved("the design in proportion to that harm.", nativeCheck.spec, "\n- Write criteria as end states");
  if (name === "investigate") removeApproved("any findings document and issue.", nativeCheck.investigate, "\n6. Never fix");
  // Version-only freshness (docs/specs/version-only-freshness.md, accepted 2026-12-12) has ship ask
  // `vh-adlc fresh` before obtaining another implementation review.
  if (name === "ship") {
    const fresh = "only its paths. After committing a fix, or any change verification requires, run `vh-adlc fresh`.\n   Obtain a new review only when `vh-adlc fresh` reports the implementation review stale, as\n   `../vh-adlc-review/SKILL.md` describes, against the commit that holds the change. Continue only if it\n   returns every current criterion as `met`. Otherwise report the review and stop.";
    expect(current).toContain(fresh);
    current = current.replace(fresh, "only its paths. A fix under `covers` makes the implementation review stale. Obtain a fresh one in this\n   run, as `../vh-adlc-review/SKILL.md` describes, against the commit that holds the fix. Continue only if\n   it returns every current criterion as `met`. Otherwise report the review and stop. A doc fix outside\n   `covers` needs no new review. The same applies to any covered change verification requires.");
  }
  // The owner's 0.x rule (michielvha/vh-adlc#225, settled 2026-11-28) adds one paragraph to the spec skill's
  // Start section and one exception to its Open Questions step.
  if (name === "spec") {
    const rule = "Apply the 0.x product rule in both author and review mode; it takes precedence over every Open Questions\nrule below. When the repository's `## Product profile` explicitly declares 0.x, settle compatibility\nwith existing installations, upgrade paths and migrations for current users in Design. Record each\nbreaking change and its required operator action in Design, give its changelog entry an acceptance\ncriterion, and plan the entry in Tasks. Compatibility alone warrants no Open Question, including when a\nreviewer raises it. Address security, data-loss and tenant-isolation defects under the existing\nexception rules. The stated goal and criteria still apply.\n\n";
    const exception = ", except\n  a compatibility-only choice the 0.x rule in Start settles.";
    removeApproved("older convention's drift rule began.\n\n", rule, "## Author mode\n");
    removeApproved("Put any of those choices you cannot settle into Open Questions", exception, "\n- When you change a rule", ".");
  }
  const prefix = current.slice(current.indexOf("## Generic intake"), current.indexOf("The plugin directory is two levels"));
  expect(prefix).toBe("## Generic intake\n\nFor generic vh-adlc requests without an operation name, follow `references/lifecycle.md`; then continue here.\n\n");
  // A newer baseline can include sections the test checks separately above.
  let previous = old.stdout.toString();
  for (const heading of ["Loop routes", "Issue labels"]) {
    const start = previous.indexOf(`## ${heading}\n`);
    if (start < 0) continue;
    const next = previous.indexOf("\n## ", start + 1);
    previous = (previous.slice(0, start) + previous.slice(next < 0 ? previous.length : next + 1)).replace(/\n+$/, "\n");
  }
  // A baseline taken after documentation impact landed carries that section too.
  const oldImpact = previous.indexOf("## Documentation impact\n");
  if (oldImpact > 0) previous = previous.slice(0, oldImpact) + previous.slice(previous.indexOf("## Start\n", oldImpact));
  expect(body(current)).toBe(body(previous));
});

test("the loop settings reference documents rung stages", () => {
  const reference = readFileSync(join(root, "plugins/vh-adlc/references/loop-settings.md"), "utf8");
  expect(reference.split("\n").some(line => line.startsWith("| `verification_rungs[].stages` |"))).toBe(true);
  expect(reference).toContain("--stage");
});
