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
  if (name === "resume") {
    const handover = ", except the orchestration\nhandover in `references/authority.md` (Handoff), where the owner's request to orchestrate is that\nconfirmation.";
    expect(current).toContain(handover);
    current = current.replace(handover, ".");
  }
  // Version-only freshness (docs/specs/version-only-freshness.md, accepted 2026-12-12) has ship ask
  // `vh-adlc fresh` before obtaining another implementation review.
  if (name === "ship") {
    const fresh = "only its paths. After committing a fix, or any change verification requires, run `vh-adlc fresh`.\n   Obtain a new review only when `vh-adlc fresh` reports the implementation review stale, as\n   `../vh-adlc-review/SKILL.md` describes, against the commit that holds the change. Continue only if it\n   returns every current criterion as `met`. Otherwise report the review and stop.";
    expect(current).toContain(fresh);
    current = current.replace(fresh, "only its paths. A fix under `covers` makes the implementation review stale. Obtain a fresh one in this\n   run, as `../vh-adlc-review/SKILL.md` describes, against the commit that holds the fix. Continue only if\n   it returns every current criterion as `met`. Otherwise report the review and stop. A doc fix outside\n   `covers` needs no new review. The same applies to any covered change verification requires.");
  }
  // Public marketplaces and logo (docs/specs/public-marketplaces-and-logo.md) trims vh-adlc-spec/SKILL.md
  // below Antigravity's 24,000-byte load cap by relocating three reference blocks into references/spec-reference.md.
  if (name === "spec") {
    const specRef = readFileSync(join(root, "plugins/vh-adlc/references/spec-reference.md"), "utf8");
    const stepsPointer = "1. Follow steps 1 and 2 in `references/spec-reference.md` (Older-convention review steps 1 and 2) to commit X (bringing default-branch drift in first when needed) and dispatch `vh-adlc-reviewer` with `review-scope`.";
    const stepsOriginal = `1. Commit the document first; a review targets an exact commit. Call it X. When \`vh-adlc fresh\` shows the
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
    expect(specRef).toContain("1. Commit the document first; a review targets an exact commit. Call it X.");
    expect(specRef).toContain("2. Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes");
    current = current.replace(stepsPointer, stepsOriginal);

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
