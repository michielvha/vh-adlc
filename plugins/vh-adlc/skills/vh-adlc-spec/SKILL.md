---
name: vh-adlc-spec
description: Author or review a vh-adlc feature document, the single document that is both a feature's spec and its plan. Use only when the owner invokes /vh-adlc-spec or explicitly asks to specify, revise or review a feature with the vh-adlc loop; it is not the entry point for planning in general. Generic vh-adlc requests use lifecycle intake.
---

# vh-adlc-spec

## Saved owner summary

- When the resolved template includes `### Owner summary` inside Context, write that subsection for
  the owner before the background detail. Use its guidance rather than creating a second template.
  On a normative revision, refresh it against the changed scope; before acceptance, reconcile its
  decisions and proof wording with the current document. Keep planned checks distinct from observed
  results. Summary-only corrections do not create acceptance or change the normative baseline.
- Keep the conversation summary below even when the document already contains its saved summary.
  Untouched historical documents need no summary backfill; preserve returned review records exactly.

### Shared domain terminology

- **Authoring.** Apply this step after the entry and writer checks in author mode, including during an authorized normative revision.
- **When to check.** Check a shared user-facing term the feature uses or changes. Check any user-facing term whose competing meanings affect the feature's behavior.
- **Sources.** Read the relevant code, examples and any existing glossary or domain documentation. Cite conflicting evidence and state what each relevant source says.
- **Domain.** Identify the intended domain when a name has valid meanings in more than one domain.
- **Supersession.** Follow a recorded owner rule or a settled Design answer while it applies. A later owner instruction that explicitly supersedes the answer governs the revision. Follow the gated return to draft below before changing normative text. On resume, use the recorded transition and its normative baseline to identify an unfinished revision and reset superseded implementation evidence with the normative edit.
- **Open question.** When a material choice remains open, use Open Questions and illustrate what users would observe under each meaning. Use the ordinary flow for ambiguous feature-local terms.
- **Settled decision.** Record the answer in Design and remove the resolved question. Use the settled meaning in the feature's behavior, examples and criteria. An applicable settled meaning needs no extra question.
- **Agreeing definition.** Link an applicable agreeing definition from the feature glossary. Apply the existing criterion rule for new or changed user-facing glossary terms.
- **Feature glossary.** If no applicable definition agrees, write the settled meaning in the feature glossary and cite the evidence that disagrees.
- **Coverage.** Add applicable tracked sources to `covers` where a change could affect the decision, including a disagreeing tracked source when the owner declines an edit. Cite external sources separately.
- **Implementation.** When the owner agrees to change shared wording, record the target path and wording, add the path to `covers` and plan ordinary feature verification for the change.
- **Draft scope.** During authoring, edit only the feature draft. Shared wording changes land during the authorized implementation.
- **Resume.** Keep the settled decision and glossary entry while they still apply.

## Generic intake

For generic vh-adlc requests without an operation name, follow `references/lifecycle.md`; then continue here.

The plugin directory is two levels above this skill's own directory. Every path below that starts
with `references/` or `scripts/`, and `knowledge.md`, is in that directory.

Two modes: author (`/vh-adlc-spec <issue, goal or document>`) and review (`/vh-adlc-spec review <path>`).
Follow `references/loop.md` for every step it describes, `references/authority.md` for what you may do
without asking, and `references/review-protocol.md` for the review mode.

## Loop routes

Before writing or recording a spec, or bringing default-branch changes into its owning
checkout, follow [feature writer entry](../../references/authority.md#feature-writer-entry). Resolve the issue or final
spec path first. In an adopted repository, pass `--ownership-spec <document>` when filing an
issue from the approved preview. After an uncertain or held tracker result, follow the
recovery steps in the same reference before retrying or continuing the draft.

This operation's loop role and route come from `.vh-adlc/loop.yaml` through
`bun scripts/loop/cli.ts route` (`references/loop-settings.md`); without the file, every role keeps the
host default. Before acting, run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>` and read every file it lists at the version `references/loop-settings.md` (Instruction freshness) names: the repository's instruction
files and its project procedure, whose local rules apply alongside this procedure. If its `plugin.stale` is true, stop before any write and report its `warning`: the session runs an older plugin than the host has installed. If it reports `plugin.binary_warning`, run only the binary `scripts/ensure-vh-adlc.sh` prints, never a `vh-adlc` found on PATH. A spec review also passes the declared lenses to the reviewer. A reviewer role's `command` route runs through `bun scripts/loop/cli.ts review` in place
of the host dispatch described below, as `references/review-protocol.md` (Routes) describes: a `ready`
outcome is stored like a host reviewer's records and checked against the file it names, and a `pending` outcome leaves the review pending. A
`host` route that names a model dispatches with it as a requested model.

## Issue labels

An issue this operation creates under acceptance or request gets one type label and no state label;
the feature document carries its state (`references/issues.md`). Run `bun scripts/labels/cli.ts file
--repo <checkout> --operation spec --type <type label>` with `--title`, `--body-file` and a new
`--output` file. It uses the repository's mapped label names. Show the owner the labels with the
title and body, then create the issue with `--preview <that file> --approved-digest <digest>`. When it
reports missing labels, create nothing and give its next step.

## Start

1. Get the binary and run `vh-adlc knowledge` with `conventions/feature-documents.md`,
   `guides/feature-document-template.md`, `conventions/documentation.md`, `conventions/delivery.md` and
   `guides/humanize-prose.md`. Report the one-line result. Read those pages from the cache before writing.
2. Run `vh-adlc find` with the issue number or the slug. If a document exists, extend it; never create a
   second document or a second issue for the same feature.
3. If the document has a `branch` field, work only on that branch in its owning worktree, and apply the
   handoff rule in `references/authority.md` before the first write. Otherwise work on the default branch
   in a worktree that holds it, without disturbing anyone's changes.
4. When resuming spec work after acceptance, check Git and the Review Log since the last acceptance
   before editing or dispatching a review. [Review mode](#review-mode) says how to continue work that an
   older convention's drift rule began.

Apply the 0.x product rule in both author and review mode; it takes precedence over every Open Questions
rule below. When the repository's `## Product profile` explicitly declares 0.x, settle compatibility
with existing installations, upgrade paths and migrations for current users in Design. Record each
breaking change and its required operator action in Design, give its changelog entry an acceptance
criterion, and plan the entry in Tasks. Compatibility alone warrants no Open Question, including when a
reviewer raises it. Address security, data-loss and tenant-isolation defects under the existing
exception rules. The stated goal and criteria still apply.

## Author mode

- Write from the template page at the resolved revision, into the feature root `vh-adlc knowledge`
  reported. A new document starts at the first status the standard gives; `find` returning nothing is what
  allows creating it.
- Ground every claim in a citation you gathered in this run: a `file:line`, a command and its output, or a
  source you read and list. Measure rather than remember.
- Start Background with the harm statement from `references/loop.md` (Weigh the harm before building
  machinery): the harm, the simplest alternative without machinery, and why the design beats it. Keep
  the design in proportion to that harm.
  When the design would give an agent harness a capability, record the native feature check that section
  describes and, for a fallback, the supported harnesses that lack the feature and how the fallback is
  retired.
- Write criteria as end states, each with a Test Plan row naming a real check.
- Where the design changes state, runs concurrently, or crosses a process or network boundary, state in
  Design what happens under concurrent requests, partial failure, retry or replay, and upgrade or rollback
  from the previous version. Put any of those choices you cannot settle into Open Questions, except
  a compatibility-only choice the 0.x rule in Start settles.
- Put every judgement call into Open Questions in the standard's decision shape, and put each to the owner
  with the host's question tool. Never answer one yourself. Under
  [severity by consequence](#under-severity-by-consequence), this covers only the calls its
  plausible-choice rule names; record every other choice in Design. Fold the owner's answers into the document. When
  the resolved convention states the nit rule, nits from a review pass are not Open Questions; review
  mode handles them under that rule.
- Creating an issue needs explicit authority.
- Run `vh-adlc lint` and fix what it reports before committing.

## Before each review

Do this before every spec review and before you ask for acceptance. The reviewer returns no findings on
format, so this is where format gets checked.

1. Sweep every rule you changed. For each rule, limit, default, ID or term that changed since the last
   review, or while drafting when there has been none, search the whole document for every place that states it, the Owner summary, Tasks and Deferred
   included, and make them agree in the same commit. In your report, name each changed rule and the sections
   you corrected.
2. Run `vh-adlc lint <doc>` and fix what it reports until its result is `pass`.
3. Settle `covers`. Lint's `data.uncovered_paths` lists files the normative sections and Tasks name that
   `covers` leaves out. Add each one whose change can affect the feature and leave out the ones the document
   only mentions. Compare these yourself, because the list skips them: directories, patterns, files cited with a
   line number, new files at the repository root or without a lowercase extension, and, outside Tasks, new files
   under a new top-level directory. A lint result without that field comes from an older binary: compare every
   path yourself.
4. Read the frontmatter once against the document: `status_description`, `issue` and `goal` are current.

## Review mode

Which steps apply depends on the resolved `conventions/feature-documents.md`. When it contains
`A spec review is one advisory pass.`, follow [Advisory review](#advisory-review). Under a convention without
that sentence, follow [Review under an older convention](#review-under-an-older-convention).

### Advisory review

Each draft gets at most one spec review before the owner accepts it. Its findings are advice: the reviewer never
rates one blocking, and you never request a second review on your own.

1. Do [Before each review](#before-each-review), then commit the document; a review targets an exact commit.
   Call it X. Changes on the default branch alone
   need no new review.
2. Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes, with the document, X, kind
   `spec`, the docs revision, the binary path, the plugin pin and the JSON
   `bun scripts/loop/cli.ts review-scope` prints for X, which carries the document's accepted limits. If
   dispatch is impossible, write the handoff and leave the review pending.
3. Apply the model eligibility rules in `references/review-protocol.md` before storing anything, as in step 3 of
   the older steps below. Store the records under the next `### R-<n>` with a Review Log row at X, then run
   `vh-adlc review check` as `references/review-protocol.md` (Records) describes. A reply that holds a `SEVERITY: blocking` record is a reviewer
   error: store nothing and dispatch once more; a second such reply goes to the owner.
4. Apply the findings you agree with as one revision commit. First list the behaviors the design touches and
   every test, scenario and fixture the criteria and Test Plan name, and walk each finding through all of them.
   You may answer a finding with a stated limit or a Deferred entry, as
   [Under severity by consequence](#under-severity-by-consequence) describes. A judgement finding the owner
   could plausibly decide differently becomes an Open Question first; fold the owner's answers into the
   revision the owner accepts. Fix the nits in the sections the revision touches and list the rest. Do
   [Before each review](#before-each-review) again on the revision. Do not request another review.
5. Present the owner-facing summary below. List every finding with its disposition: applied, stated limit,
   deferred, or declined with a one-line reason. Place the acceptance item after it, naming the commit to
   accept. In that item the revision you offer stands where the item below names X: link the document at
   that commit and name it in the exact replies, and name the review and its commit X separately. On
   acceptance in session, append the acceptance row naming the review at the accepted commit, run
   `vh-adlc gate planned`, and on a pass move the status and commit with the gate's line. The owner may ask
   for one more review at that commit; that is the owner's call, never yours.

A normative revision of a `planned` or `in-progress` document, as
[Revising a planned or in-progress document](#revising-a-planned-or-in-progress-document) describes, gets
exactly one more advisory review before the owner accepts it again. It checks the earlier fixes and the diff
`review-scope` computes, not the whole document again. Never ask for renewed acceptance without it, and name that
review in the acceptance item. The binary does not enforce this.

### Review under an older convention

Under a convention without that sentence, follow these steps. If the work began with a
[drift re-review](#drift-re-reviews), continue from the recorded pass and keep the same revision limit, even if
the spec is now in draft.

1. Do [Before each review](#before-each-review), then commit the document; a review targets an exact
   commit. Call it X. When `vh-adlc fresh` shows the
   spec review stale from drift alone (covered changes on the default branch, an unchanged baseline),
   first bring that work in. With a `branch` field, run `git merge origin/<default branch>` on the feature
   branch in its owning worktree; without one, run `git merge --ff-only origin/<default branch>` on the
   default branch. Git keeps unrelated uncommitted work through either. Let Git decide whether it can: if
   it refuses, report its message and stop, never stash or discard anything to get past it. If the merge
   changes the normative baseline, revise instead, as below. X is then the resulting commit. If drift
   alone prompted the re-review of a `planned` or `in-progress` spec, follow the
   [drift re-review limit](#drift-re-reviews).
2. Dispatch `vh-adlc-reviewer` as `references/review-protocol.md` describes, with the document, X, kind
   `spec`, the docs revision, the binary path, the plugin pin and the scope
   `bun scripts/loop/cli.ts review-scope` prints for X. If dispatch is impossible, write the handoff and leave
   the review pending.
3. Apply the model eligibility rules in `references/review-protocol.md` before storing anything.
   A requested model must match; an unrequested default may report `MODEL: unknown`,
   recorded as `unknown` with model identity explicitly not attested. Never infer its ID from the main
   session. If the protocol leaves the review pending, store nothing. Otherwise store the records
   after the header under the next `### R-<n>`, with a Review Log row at X naming the reported model,
   before changing anything. Then run `vh-adlc review check` as
   `references/review-protocol.md` (Records) describes.
4. Check the [drift re-review limit](#drift-re-reviews) and the convergence trigger before applying
   findings. The trigger fires when this pass and the spec review before it both have blocking
   findings, and this pass has at least as many: count the `SEVERITY: blocking` records under each
   `### R-<n>`. For example, R-5 with 12 blocking after R-4 with 11 fires it; R-5 with 9 does not. When
   it fires, revise nothing. Ask the owner one proportionality question that restates the harm
   statement and the simplest alternative, with four choices: keep going, narrow the scope, replace the
   feature with the alternative, or park it. Recommend one. Act on the answer before any further
   revision, and count passes for the trigger only from that answer onward. Otherwise apply the eligible
   findings as one revision. First list the behaviors the design touches and every test, scenario and
   fixture the criteria and Test Plan name. Walk each eligible finding and every change it implies
   through all of them, and re-read each named test or scenario before changing what it checks.
   Turn judgement findings into Open Questions for the owner first, without changing the baseline; when the
   nit rule below applies, nits are the exception, and under
   [severity by consequence](#under-severity-by-consequence) only the findings its plausible-choice rule
   names become questions. Once the owner has answered, apply every factual finding to be applied and every answer in
   one commit. Where a finding can be met by removing a mechanism or by adding one with the same
   behavior, remove it; where they behave differently, the choice is an Open Question recommending
   removal. The exception is an extra the author added on its own initiative: a mechanism, assertion or
   proof step that no criterion, owner decision or public contract requires. When removing it needs no
   follow-up, remove it without an Open Question and record the removal in the Outcome cell of that
   pass's Review Log row, for example `removed author extra: replacement-pod assertion (R-4 F-02)`. A
   removal that touches a criterion, an owner decision or a public contract keeps the Open Question.
   Where a finding traces to a change the previous revision made, revisit that change instead of
   patching on top of it. List the behaviors and checks you walked in the report. A blocking pass is
   cleared only by a new independent pass at the new commit.

   The nit rule applies when the resolved `conventions/feature-documents.md` states it: its Review log
   section says that a baseline nit alone never triggers a revision. A page that only
   lists `nit` as a record value does not state it. When it applies, follow it in that same commit: fix
   every nit of the pass, factual or judgement and in any section, only when the pass's blocking or
   should-fix findings change the normative baseline, and never a free-text widening nit. Raise no nit as an Open Question. List every nit you did not apply, from every pass this run
   handled, with its review and finding IDs and one line, in your report and the owner-facing summary, not
   in the document; under [severity by consequence](#under-severity-by-consequence) the summary triages
   them as that section says. When the resolved page does not state it, apply a factual nit like any other factual
   finding and turn a judgement nit into an Open Question, as before the rule, and say in the report that
   the nit rule needs the plugin's own pin from `knowledge.md`.
5. When a clean review at X exists, Open Questions is empty and acceptance is needed, present the owner-facing summary below and place the acceptance item that section describes after it, followed only by any `All unapplied nits` section. On acceptance in session, append the
   acceptance row at X, run `vh-adlc gate planned`, and on a pass move the status and commit with the
   gate's line.

## Under severity by consequence

These rules apply when the resolved `conventions/feature-documents.md` names the product profile as the
context for severity: its Review log section rates findings by consequence for the repository's product
profile. On an older revision, keep the rules above as they stand: every judgement call goes to Open
Questions, the owner summary lists every unapplied nit, and there is no Deferred section and no cut check.

- **Open Questions.** Raise a judgement call in author mode, or a judgement finding in review mode step 4,
  only under the plausible-choice rule: where the owner could plausibly choose differently, judged against
  the product profile and the files `bun scripts/loop/cli.ts context` lists. Settle every other choice and
  record it in Design with a one-line reason. That includes step 4's remove-or-add choice: where removing
  and adding behave differently, raise it only under the same rule, recommending removal. Step 4's
  exception for an extra you added stays as it is, with its Review Log record. Every option you offer
  meets the goal in full.
- **Stated limits.** You may answer a finding with a stated limit instead of a new mechanism: a Scope line
  `Not handled: <the case>, <why> (R-<n> F-<nn>).` It changes the baseline, so it goes in the revision like
  any other change. It is your call, unless the limit excludes a case the goal, a criterion or a behavior
  Scope promises names; then it is an Open Question.
- **Deferred entries.** Record every deferral as one line in the document's `## Deferred` section, after
  Open Questions: `- D-<nn>: <the item>. From: <source>. Verdict: pending.`, with the next unused ID. The
  source is exactly one of `R-<n> F-<nn>, stated limit` for a stated limit you add, beside its Scope line;
  `R-<n> F-<nn>, deferred at acceptance` for a finding the owner defers when accepting;
  `owner cut on <date>` for an item an owner-directed cut removes; `author cut` for an extra you remove
  under step 4's exception; and `drift re-review R-<n>` for extra work the owner defers in a drift
  re-review. The section is outside the normative baseline, so an entry alone never needs a new review.
- **Cut check.** After every owner-directed deferral (a cut in session, a proportionality answer of
  narrow, a finding deferred at acceptance, extra work deferred in a drift re-review), check each item
  before recording it. An item that is an always-blocking defect (security, data loss, tenant isolation),
  or that the goal or a criterion names, becomes an Open Question instead of a Deferred entry: keep it, or
  drop it knowingly as a stated limit. Put one line in the reply,
  `Cut check: nothing important lost (D-<a> to D-<b> recorded).`, or name the items you turned into
  questions and why. A deferral at acceptance that becomes a question holds the acceptance until the owner
  answers it. The check judges importance only; usefulness waits for ship's follow-up review after merge.
- **Scope.** For every spec review, run
  `bun scripts/loop/cli.ts review-scope --repo <dir> --document <doc> --commit <X>` and pass its JSON to
  the reviewer in the host dispatch. A command route's `review` command computes the same scope itself.
- **Owner-list triage.** The owner-facing summary shows only the unapplied nits the owner's recorded rules
  do not settle, with a count of the rest and where the full list is. The full list, every unapplied nit
  with its review and finding IDs and one line, follows in a section headed `All unapplied nits` at the end
  of the same reply.

## Drift re-reviews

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
Use plain feature terms in this report, without review IDs, finding codes or convention names.

## Owner-facing summary

Write every owner question in terms of the feature and the decision the owner needs to make. Keep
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
remains the canonical scope and the existing acceptance and status gates still apply.

Close every acceptance or renewed acceptance request with one item, followed only by any `All unapplied nits` section, laid out as `references/loop.md` (Link the work you refer to) requires: the feature's name, the document at the reviewed commit X, linked or, when X cannot be linked, located as that section says, what acceptance authorizes and what still needs separate approval, and exact replies that name X, such as `accept <feature> at <X>` and `hold <feature> at <X>: <reason>`.

## Revising a planned or in-progress document

Before changing anything in the normative baseline the standard defines, run `vh-adlc gate draft` and
commit the move to draft on its own, on the feature branch when one is set. Then revise, review and accept
again as above. On a normative revision, reset criterion ticks and remove live evidence and residual lines;
their history stays in Git. Keep checked tasks and add new task IDs for changed requirements.

## Committing and pushing

Edit every prose section, commit message and report with `guides/humanize-prose.md` at the resolved
revision before writing it, and name the page and revision in the report. While the document has no
`branch` field, commit it (with first-run onboarding files) on the default branch and push those
documentation-only commits there, as the delivery convention at the revision describes for such
deliveries. A rejected push is a partial result: keep the commit and ask whether to open a PR instead.

## Report

What changed, the knowledge line, every `vh-adlc` result you acted on (quote its JSON `result` and `line`),
what was verified, what is left, including any review that is pending, and the page and revision used to
edit the prose.
