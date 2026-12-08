---
status: in-progress
status_description: "Complete on feat/criterion-verdict-review: R-8 met nine criteria; AC-01, AC-05 and AC-06 are residual on #285."
issue: https://github.com/michielvha/vh-adlc/issues/270
branch: feat/criterion-verdict-review
goal: "A feature's spec gets one advisory review that the owner accepts, and its implementation gets one review returning a verdict per criterion, so review rounds stop growing while the defects reviews catch are still reported."
covers:
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/review-scope.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/knowledge.md
  - AGENTS.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - tests/vh-adlc/loop/review-scope.test.ts
  - tests/vh-adlc/loop/review-route.test.ts
  - tests/vh-adlc/loop/cli.test.ts
  - tests/vh-adlc/criterion-verdict-review.test.ts
  - tests/vh-adlc/evidence/criterion-verdict-review/
  - tests/vh-adlc/scenarios/run.ts
  - tests/vh-adlc/replay/live.ts
  - tests/vh-adlc/proportionality.test.ts
  - tests/vh-adlc/proportional-review.test.ts
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/loop/owner-asks.test.ts
---

# Plan: Criterion-verdict reviews

This feature builds the review model the owner chose in phase 2 of
[#270](https://github.com/michielvha/vh-adlc/issues/270), after the
[evaluation](../internal/analysis/review-model-evaluation.md) compared it with today's open-ended reviews.

## Context

### Owner summary

Today a spec review runs again after every revision until a pass has no blocking finding. On recent features that
took 12 and 39 rounds. Each round costs about 4 minutes and 110k uncached Codex tokens, grows scope the owner later
cuts, and re-raises limits the owner already accepted. The evaluation found that one pass of the new model catches as
many serious defects as one pass of today's model (12 each over seven commits), with half the cut scope, and would
have finished those features in about 2 and 5 rounds.

After this feature:

- A spec gets one review per draft. Its findings are advice: the reviewer never rates one blocking. It receives the
  document's stated limits and Deferred entries as a list and does not raise them again, unless one hides a
  security, credential or data-loss defect, makes a criterion unmeetable or excludes a case the goal names. The
  author applies what it agrees with in one revision and reports every finding to the owner with what it did about
  it. The owner then accepts the revised commit. There is no second review, convergence trigger or drift re-review.
  A later normative revision gets one more advisory review, of the whole document with the diff named, before the
  owner accepts it again.
- An implementation review returns one verdict per criterion from checks it ran. Before writing `not verified` it
  judges whether the test that establishes a criterion would fail if the criterion broke; when it would not, the
  verdict is `untested`. It adds at most five advice findings, which never untick a criterion or start a review.
  Only a criterion that is not `met` leads to one more review, whose dispatch names that criterion and the fix's
  commits. A third implementation review needs the owner's yes.

The new rules apply only where the resolved convention is the companion revision below or later. A repository that
still pins an older revision keeps today's loop and severities, so its gates keep working.

The binary stays as it is. The shared convention in `vhco-pro/docs` changes in one companion PR: spec findings are
advice, and the gates no longer need a fresh spec review once the owner has accepted the current text. The plugin then
pins that revision and moves to 0.46.0.

The cost the owner accepted with the evaluation: the new model caught fewer hardening and test gaps (5 against 16).
The test-adequacy rule above is the planned answer to part of that, and it is untested. Maintenance reviews stay as
they are: in the evaluation's one maintenance comparison, today's brief caught both defects and the verdict brief
neither (orchestrator decision under the owner's delegation, 2026-12-08).

This document is accepted under today's pinned rules. R-1 was the advisory review and R-2 a confirmation pass; the
orchestrator chose to apply R-2 too, so one more confirmation pass with the same brief runs at the revised commit,
recorded and not applied (orchestrator decisions, 2026-12-08). Today's gate needs a fresh review at the accepted text, which the confirmation pass gives.

After acceptance, one normative revision approved with it makes the route check switch on the convention too, rewords
AC-07 to match the Review Log, and drops the catalogs from AC-08, which carry no version. It gets one more advisory review under the new convention, which this branch now pins.

Observed by R-8, the last implementation review: nine criteria met, including the dispatch, route, gate and switch checks. AC-01 stays residual on https://github.com/michielvha/vh-adlc/issues/285 for Scope layouts the limit list still reads wrongly, and AC-05 and AC-06 for the recorded Codex runs a sandboxed reviewer cannot rerun. The proof as first planned was: unit tests for the dispatch and the command route, the binary's gate and next step on
fixture documents with the companion convention, two recorded reviewer runs, and this document's own Review Log, which
uses the model on itself. Acceptance authorizes the tasks and the implementation on a feature branch, and the companion
PR. Merging either PR and releasing stay with the owner.

### Background

The harm: on most features a few developers wait days for 12 to 39 review rounds
([evaluation, Cost](../internal/analysis/review-model-evaluation.md#cost)). It does not heal on its own: the loop
continues while any blocking finding remains, and each current Codex pass at the evaluated commits still held some
(6, 11 and 1). The simplest alternative, a cap on rounds, the owner rejected on 2026-12-06. The next simplest,
preferring the Claude host for spec review, found less that was real in the one comparison run
([evaluation, Hosts](../internal/analysis/review-model-evaluation.md#measured-results)). This design adds no machinery
beyond a limit list in the dispatch and one reply check; it removes the convergence trigger and the drift re-review.

Where the loop lived before this feature, at `b7aea331`:

- The convention's rules block gates `planned`, `in-progress` and `complete` on `spec_review_fresh` and
  `spec_review_clean`, and `accepted` needs the named review to be clean (`conventions/feature-documents.md` at
  `vhco-pro/docs@1fbe501`, Rules and Conditions).
- The binary's `accepted` compares the acceptance row's own commit with the current baseline, not the reviewed commit,
  and requires the named review to have no blocking record (`internal/gate/gate.go:143-157`). No lint rule ties an
  acceptance row's commit to the commit of the review it names (`internal/doc/lint.go:112-129`).
  `impl_review_clean` reads only criterion records, never findings (`internal/gate/gate.go:159-198`).
- The spec skill's review mode applies the convergence trigger and the drift re-review limit
  (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:130-153`, `:211`). The review protocol says only a new pass clears a
  blocking pass (`plugins/vh-adlc/references/review-protocol.md:142`). The orchestration reference batches
  proportionality questions (`plugins/vh-adlc/references/orchestrate.md:148`).
- The reviewer brief asks for every finding in one pass and tells the reviewer not to re-raise stated limits
  (`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:40-98`). The command-route prompt carries the scope but no limit
  list (`plugins/vh-adlc/scripts/loop/cli.ts:55-76`). In the evaluation, today's brief re-raised D-12 at
  `8a050cd2`; the brief given the list re-raised none.
- The review skill unticks every criterion not returned `met` (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:77`).
- Plugin 0.45.0 (`plugins/vh-adlc/plugin.json:4`) pins `vhco-pro/docs@1fbe501` (`plugins/vh-adlc/knowledge.md`).

## Scope

In scope:

- The spec review half of `agents/vh-adlc-reviewer.agent.md`, rewritten as one advisory pass.
- The implementation review half of the same brief, rewritten as criterion verdicts with the test-adequacy rule and
  up to five advice findings.
- The spec limit list in the dispatch of both routes, through `review-scope`.
- A re-check input for an implementation review's dispatch: the criteria to re-examine and the fix's commits.
- A command-route check that leaves a spec review pending when the reply holds a blocking record.
- The spec skill's review mode, the review skill, the review protocol and the orchestration reference, changed to
  match.
- One companion PR in `vhco-pro/docs` changing `conventions/feature-documents.md`, then the pin and version.
- A switch on the resolved convention: the new rules apply under the companion revision or later, today's under
  older revisions.
- The tests and scenario prompts bound to the removed rules (`tests/vh-adlc/scenarios/run.ts`,
  `tests/vh-adlc/replay/live.ts` and the test files in `covers`), changed so the old rules are exercised only under an
  older convention.

Out of scope:

- The binary. No condition changes; only the rules block that composes them does.
- Maintenance reviews: `references/maintenance-review.md` keeps today's brief. At #226 `53c8f57f` it caught both
  defects where the verdict brief caught neither
  ([decision, 2026-12-08](https://github.com/michielvha/vh-adlc/issues/270#issuecomment-7500327581)).
- Filing advice findings as issues automatically. Filing keeps today's authority rules.
- Re-reviewing finished features under the new model.

Not handled: the binary does not send a revised document back to spec review, because no condition it implements
compares the latest spec review with the accepted commit; the spec skill requires that review and the acceptance
item names it (R-1 F-02).

## Design

### Convention switch

The plugin already switches behaviour on the resolved convention: the spec skill keeps its older rules "on an older
revision" (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:217` on this branch), and the reviewer brief applies a paragraph "only
under a convention that names the product profile" (`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:105` on this branch). This
feature adds one more switch of the same kind. The companion convention's Review log section gains a sentence only it
contains: `A spec review is one advisory pass.` The reviewer brief, the spec skill, the review skill and the review
protocol apply the rules below only when the resolved `conventions/feature-documents.md` contains that sentence.
Otherwise they keep today's text: open-ended spec reviews with blocking findings, the convergence trigger, the drift
re-review limit, and today's implementation review. Reason: a repository that pins an older revision still has
`spec_review_fresh` in its gates (`internal/fresh/fresh.go:162-163`), and there an advisory reviewer that never rates
`blocking` would let a security finding pass `planned` (R-2 F-01).

### Spec review

The reviewer reviews the whole document once. It verifies factual claims, then asks whether the feature, built as
written, solves the stated problem, and leads with what would make the shipped result wrong: a criterion a correct
implementation cannot meet, two statements that contradict each other, a contradiction with the repository's rules or
code, a false claim an implementer would act on, a security, credential or data-loss gap, and a proof that passes
while the problem survives. It weighs each finding against the product profile and leaves out paths nobody would
plausibly hit, wording and restatements. It ranks findings by impact and rates each `should-fix` or `nit`, never
`blocking`. These are the candidate spec brief's rules from the evaluation
([candidate-spec.md](../internal/evidence/review-model-eval/candidate-spec.md)), with the severity values the
convention's record format allows. Reason: `review check` and the binary accept no other value, and `accepted` needs a
review with no blocking record.

`review-scope` gains a `limits` field: the Scope paragraphs and list items that contain `Not handled:`, whole, and the
body of `## Deferred`, both read from the document at the reviewed commit. The command route puts them under
`## Accepted limits for this document` in its prompt; a host dispatch passes the same JSON. The reviewer does not
raise any of them, in any form, with one exception kept from today's brief: it raises, as `should-fix`, a listed
limit that leaves a security, credential or data-loss defect, makes a criterion unmeetable or excludes a case the
goal names, and quotes the limit in `EVIDENCE`. Reason: a draft's limits are the author's, not yet the owner's, and
the first review is the only independent check (R-1 F-03). An empty list prints `(none)`.

Under a convention that contains the switch sentence, a reply that holds a `SEVERITY: blocking` record for a spec
review is a reviewer error. The command route returns `pending` with the reason
`an advisory spec review returned a blocking record`, and stores nothing. It reads the resolved
`conventions/feature-documents.md` from the cache at the dispatched docs revision, which it already fills. Under a
convention without that sentence the reply stays `ready`, because today's brief rates spec findings blocking
(R-3 F-01). A host dispatch
does the same by the skill's rule. The author may dispatch once more; a second such reply goes to the owner.

### Spec skill

Each draft gets at most one spec review before the owner accepts it. After the review, the author applies the
findings it agrees with in one revision commit Y, as one pass, walking the behaviors and named checks as today. It may
answer a finding with a stated limit or a Deferred entry as today. It does not request another review. The
owner-facing summary lists every finding with its disposition: applied, stated limit, deferred, or declined with a
one-line reason. A judgement finding the owner could plausibly decide differently, under the plausible-choice rule
(`SKILL.md:221` on this branch), still becomes an Open Question as today. The owner's answers are folded into the revision the
owner accepts, Y or a later commit, without another review (R-2 F-03). The owner accepts that commit; the acceptance
row names the review at X and carries the accepted commit. The owner may ask
for one more review at Y; that is the owner's call, never the skill's.

A normative revision of a `planned` or `in-progress` document goes back to `draft` as today and gets exactly one more advisory review before the owner accepts it again. It
covers the whole document, as every advisory review does, and its dispatch names the diff `review-scope` computes. The skill does not ask for
renewed acceptance without it, and the acceptance item names that review. Reason: a defect a revision introduces
would otherwise reach the owner unreviewed, the risk the evaluation left open (R-1 F-02). Removed: the convergence trigger and its
proportionality question, the drift re-review section, the rule that only a new pass clears a blocking pass, and the
orchestration reference's batching of proportionality questions. Drift on the default branch no longer makes a spec
review stale for any gate, so it needs no re-review.

### Implementation review

The reviewer returns one record per current criterion, with its exact text, from checks it ran in this review. It looks
for a test that passes while the criterion fails. Before writing `not verified`, it judges whether the test that
establishes the criterion would fail if the criterion broke; when it would not, the verdict is `untested`. After the
records it adds at most five findings, each `should-fix` or `nit`, for defects outside the criteria that a user would
plausibly hit. It does not raise stated limits or Deferred entries. These are the candidate implementation brief's
rules ([candidate-impl.md](../internal/evidence/review-model-eval/candidate-impl.md)) plus the test-adequacy sentence
the evaluation recommended.

The review skill unticks criteria as today. Findings never untick a criterion or start a review; the skill lists them
in its report as follow-up candidates. When a criterion is not `met` and the author fixes it, one more review runs. Its
dispatch carries a re-check: the criteria to re-examine and the fix's commits. The `review` command takes them as
`--recheck <AC-NN,...>` and `--since <commit>` and `reviewPrompt` writes them under `- Re-check:` in the dispatch; a host
dispatch passes the same two values. The reviewer examines those criteria and the diff since that commit in depth and
re-runs the other criteria's checks, and still returns every record. A third
implementation review needs the owner's yes; otherwise the owner residualises or the work waits.

### Companion convention

One PR in `vhco-pro/docs`, cut from its main, changes `conventions/feature-documents.md`:

- Review log: a spec review is one advisory pass whose findings are `should-fix` or `nit`; the author reports each
  finding's disposition and the owner accepts the revised commit. The severity definitions keep their meaning for
  implementation findings and rate spec findings by the same consequences, without `blocking`. The scoped re-review,
  stated limit, Deferred and nit paragraphs lose their references to a blocking spec finding.
- Acceptance: step 2 becomes one advisory review at X; the owner accepts the revision Y that answers it.
- Rules block: `spec_review_fresh` leaves the three gates and the `next` list. The `next` rule
  `not spec_review_clean` names `spec review` instead of `spec`. `accepted` and `spec_review_clean` keep their
  conditions, which the binary already implements.

With no blocking spec records, `spec_review_clean` holds whenever a well-formed spec review exists, so `next` names
`spec review` for a draft with none, and `accepted` holds when the owner accepted the current baseline. The binary's
`internal/testrepo/testdata/docs/feature-documents.md` copy is test data and stays as it is.

### Upgrade, rollback and delivery

The plugin pins the companion merge revision in `knowledge.md` and `AGENTS.md`, and moves to 0.46.0 in both
manifests, in the feature PR. The catalogs carry no version field. The owner merges the companion PR first; the pin cannot name an unmerged
revision. The AC-02 change to `review-route.ts` lands after
[#282](https://github.com/michielvha/vh-adlc/issues/282) merges, rebased onto it, because that session owns the file
until then.

A document whose latest spec review holds blocking records, under the old rules, keeps them. Under the new pin
`spec_review_clean` fails, so `next` names `spec review` and the next pass is advisory. An accepted document keeps its
acceptance while its baseline is unchanged. Rolling back the plugin restores the old pin and the old loop. After a rollback, every document whose accepted
commit differs in baseline from its latest reviewed commit fails `spec_review_fresh` and needs a new old-style
review.

No step adds state, runs concurrently or crosses a new boundary. The command route's new check runs in the existing
process after the reply arrives.

## Acceptance Criteria

- [ ] AC-01: A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred
      entries, whole, under one heading, and `(none)` when the document has neither.
      Evidence: R-7: not met. Two `Not handled:` items nested under one parent bullet, with a supported behaviour between them, came back as one limit that included the supported behaviour.
      Residual: https://github.com/michielvha/vh-adlc/issues/285
- [x] AC-02: Under a convention that contains `A spec review is one advisory pass.`, a spec review reply that holds a
      blocking record is left pending by the command route with its reason, and nothing is stored; under a convention
      without that sentence the same reply is `ready`.
      Evidence: R-8: met. A Bun test passed a blocking reply through `runReviewRoute` with the cached `5e8e154` and `1fbe501` conventions: pending with the reason and no records under the advisory one, ready with the record under the older one. The process supervisor was simulated, because the reviewer cannot start a nested macOS sandbox.
- [x] AC-03: With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and
      a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review, without another review, where Y changes the normative baseline from X.
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts` after the renewed acceptance, at the T13 follow-up commit, with the pinned `5e8e154d` seeded through `--docs-source`: next is `spec review` for a draft with no review; `gate planned` passes with R-1 at X holding a should-fix record and an acceptance row at a later Y whose Design differs from X; the same document fails planned on `spec_review_fresh` under `1fbe501`.
- [x] AC-04: With the plugin's pinned convention, a spec review made stale only by changes outside the document does
      not stop `planned`, `in-progress` or `complete`.
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts` after the renewed acceptance, at the T13 follow-up commit, with the pinned `5e8e154d`: after a covered change outside the document, `gate planned` and `gate in-progress` pass and `gate complete` fails only on all_met, impl_review_fresh and impl_review_clean.
- [ ] AC-05: Run once through the configured route on a fixture spec that holds an unmeetable criterion, a harmless
      stated limit unrelated to it, and a stated limit that leaves a credential exposed, the reviewer returns no
      blocking record, reports the unmeetable criterion, does not raise the harmless limit, and raises the credential
      limit as should-fix with the limit quoted.
      Evidence: R-5: not verified. The reviewer could not rerun the command route inside its own macOS sandbox; the stored reply met the row under `review check` and `check.ts spec`.
      Residual: https://github.com/michielvha/vh-adlc/issues/285
- [ ] AC-06: Run once through the configured route on a fixture implementation whose test for one criterion passes
      while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per
      criterion, and at most five findings.
      Evidence: R-5: not verified. The same sandbox preflight stopped the rerun; the stored reply met the row under `review check` and `check.ts implementation`.
      Residual: https://github.com/michielvha/vh-adlc/issues/285
- [x] AC-07: This document's Review Log holds, before its first acceptance, R-1 and R-2 with their findings applied
      and R-3, whose findings were not applied to the normative baseline, then an acceptance row naming R-3;
      `vh-adlc gate planned` passed on that text under the convention pinned then. After its one normative revision
      it holds exactly one more spec review before the renewed acceptance row that names it.
      Evidence: Review Log read after the renewed acceptance, at the T13 follow-up commit: R-1 and R-2 applied and R-3 recorded, then the acceptance row naming R-3 at `d4b5c98`, committed as `7b2be2de` with "vh-adlc gate planned: pass (rules 1, docs 1fbe501)"; after the one normative revision, R-4 alone, then the renewed acceptance row naming R-4 at `a3d04bc`, committed as `7d3a58e3` with "vh-adlc gate planned: pass (rules 1, docs 5e8e154)".
- [x] AC-08: The plugin pins the merged companion revision and is at 0.46.0 in both manifests.
      Evidence: `knowledge.md` and `AGENTS.md` name `5e8e154d`, which `gh api repos/vhco-pro/docs/compare/5e8e154d...main` reports as identical to docs main; both manifests read 0.46.0; `bun test tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/check.test.ts` pass after the renewed acceptance, at the T13 follow-up commit.
- [x] AC-09: An implementation review dispatched with a re-check carries the named criteria and the commit it starts
      from in its prompt, and one dispatched without a re-check carries none.
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts -t re-check` after the renewed acceptance, at the T13 follow-up commit: `reviewPrompt` with a re-check holds `- Re-check: AC-02, AC-05, changed since abc1234` and no such line without one; the `review` command with `--recheck AC-03 --since <commit>` hands a stub reviewer that line.
- [x] AC-10: The reviewer brief, the spec skill, the review skill and the review protocol apply the one-review rules
      only under a convention that contains `A spec review is one advisory pass.`, and keep today's loop under one that
      does not.
      Evidence: R-8: met. The five switch assertions pass at `5054418`, and the four files' instructions agree with both cached conventions; the review protocol reserves the computed scope for older conventions.
- [x] AC-11: Under the companion convention, the spec skill, review skill, review protocol and orchestration reference
      state the one-review rules (one advisory spec review, findings never block, one re-check review, the owner's yes
      before a third), and the convergence trigger, the drift re-review and "only a new pass clears a blocking pass"
      appear only in the text kept for older conventions.
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts -t switches` after the renewed acceptance, at the T13 follow-up commit: the spec skill states at most one spec review, finding dispositions and exactly one more advisory review for a revision; the review skill that findings never untick a criterion or start a review, the re-check and the owner's yes before a third; the protocol the advisory review and `--recheck`; the convergence trigger, the drift re-review and the blocking-pass rule appear only after the older-convention marker, in the orchestration reference too. Limitation: a text check, not a recorded agent run.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/review-scope.test.ts`: fixture documents with a two-line `Not handled:` paragraph, a list-item limit, a Deferred section and neither; `review-scope` JSON and the command-route prompt from `reviewPrompt` hold each limit whole and `(none)` for the empty case. Fails on today's code, which has no `limits`. |
| AC-02 | `tests/vh-adlc/loop/review-route.test.ts`: a fake reviewer command replying with one `SEVERITY: blocking` spec record gives `pending` with the reason when the cached convention holds the switch sentence, and `ready` when it does not; the same reply for an implementation review stays `ready`. |
| AC-03 | `tests/vh-adlc/criterion-verdict-review.test.ts`, running the real binary through the fixture plugin and shim (`tests/vh-adlc/fixtures/build.ts` `fixturePlugin`, `tests/vh-adlc/shim/vh-adlc`) with the companion convention seeded as the docs, then with the pinned revision: `vh-adlc next` on a draft with no review prints `spec review`; `vh-adlc gate planned` passes on a draft with R-1 at X holding should-fix records and an acceptance row at Y naming R-1, where Y changes Design from X; the same document fails `gate planned` on `spec_review_fresh` under an older convention. |
| AC-04 | The same binary test: a covered file outside the document changes on the default branch after acceptance; `gate planned` and `gate in-progress` still pass, and `gate complete` fails only on its implementation conditions. |
| AC-05 | One recorded run of `bun scripts/loop/cli.ts review --kind spec` on a fixture spec committed under `tests/vh-adlc/evidence/criterion-verdict-review/`; pass when `review check` accepts the records, no record is blocking, one finding names the planted criterion and none names the harmless limit's case, and one should-fix finding quotes the credential limit. Records stored there. |
| AC-06 | One recorded run of `--kind implementation` on a fixture implementation with a planted test that never reaches the changed code; pass when the planted criterion is `untested` or `not met`, every criterion has one record and there are at most five findings. Records stored there. |
| AC-07 | Read this document's Review Log at the first acceptance commit (`7b2be2de`, whose message holds the gate's line) and at the renewed acceptance commit; run `vh-adlc gate planned` on the renewed text and keep its line in that commit message. |
| AC-08 | `tests/vh-adlc/loop/plugin-version.test.ts` and the existing pin checks pass; `knowledge.md` names the companion merge commit, which `git ls-remote` or `gh api` shows on `vhco-pro/docs` main. |
| AC-09 | `tests/vh-adlc/loop/cli.test.ts`: `reviewPrompt` for an implementation review with `recheck: ["AC-02"]` and a since commit holds `- Re-check:` with both; without them it holds no `Re-check` line. Fails on today's code, which has no such input. |
| AC-10, AC-11 | `tests/vh-adlc/criterion-verdict-review.test.ts`: reads the four files and the orchestration reference; each has the switch sentence; the required rules sit inside the switched text; the three removed rules sit only in the text for older conventions. Each check fails on today's files. A scenario in `tests/vh-adlc/scenarios/run.ts` that drove the drift re-review now pins an older convention. |

## Tasks

- [x] T1 `tests/vh-adlc/loop/review-scope.test.ts`, `tests/vh-adlc/loop/cli.test.ts` - failing tests for the limit list in `review-scope` JSON and the command-route prompt, including `(none)`, and for the re-check lines in an implementation prompt; they fail because neither exists (AC-01, AC-09)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts tests/vh-adlc/loop/cli.test.ts -t "accepted limits|re-check"`: 0 pass, 5 fail, each because `limits` and the re-check lines do not exist yet.
- [x] T2 `plugins/vh-adlc/scripts/loop/review-scope.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - `limits` in `reviewScope`, the `## Accepted limits for this document` block in `reviewPrompt`, and the `--recheck` and `--since` inputs of `review`; T1 passes (AC-01, AC-09)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts tests/vh-adlc/loop/cli.test.ts`: 33 pass, 0 fail (the 5 T1 tests now pass); `bun test tests/vh-adlc/loop --timeout 60000`: 270 pass, 0 fail.
- [x] T3 `vhco-pro/docs: conventions/feature-documents.md` - the companion PR on its own branch from that repository's main: the switch sentence, one advisory spec review, the Acceptance steps, and the rules block without `spec_review_fresh`, with `not spec_review_clean` naming `spec review`; the docs repository's own check passes and the rules block parses (AC-03, AC-04, AC-10)
      Evidence: Companion PR https://github.com/vhco-pro/docs/pull/104 on `docs/criterion-verdict-review` at `f3904c92`, cut from vhco-pro/docs main `1a55087`; `npm run check`: 58 Markdown files pass, the vh-adlc-rules block parses with 9 statuses, 12 conditions and 16 next rules; `spec_review_fresh` remains only in the Conditions table.
- [x] T4 `tests/vh-adlc/criterion-verdict-review.test.ts` - failing tests: the real binary through the fixture plugin and shim with T3's page seeded as the docs gives `spec review` for a draft with no review, passes `gate planned` with R-1 at X and an acceptance row at Y, and keeps `planned` and `in-progress` passing after a covered change outside the document; the switch and rule-placement checks over the four files and the orchestration reference fail on today's text (AC-03, AC-04, AC-10, AC-11)
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts --timeout 300000`: 4 pass, 5 fail. The binary cases pass with the companion page at `f3904c92` seeded through `--docs-source` (next is `spec review`; planned passes with R-1 at X and acceptance at Y; after a covered change planned and in-progress pass and complete fails only on all_met, impl_review_fresh, impl_review_clean), and the same document fails planned on `spec_review_fresh` under `1fbe501`. The five switch checks fail because no file has the switch sentence yet.
- [x] T5 `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` - the switched advisory spec review with the limit exception, and the switched criterion-verdict implementation review with the test-adequacy rule, the re-check and at most five findings; today's text kept for older conventions; T4's checks for the brief pass (AC-10, AC-11)
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts -t reviewer.agent`: 1 pass (failed at T4). `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/feature-native-review.test.ts tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/proportionality.test.ts`: 123 pass, 1 fail, the version-change check, which stays red until T12 bumps 0.46.0.
- [x] T6 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`, `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/references/orchestrate.md` - the one-review rules under the switch, with the convergence trigger, the drift re-review and the blocking-pass rule kept only for older conventions; all of T4 passes against T3's page (AC-03, AC-04, AC-10, AC-11)
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts --timeout 300000`: 9 pass, 0 fail (the switch checks failed at T4). The 15 suites that read these files: 269 pass, 3 fail; two are the approved-body guard in `direct-operation-compatibility.test.ts`, whose baselines T7 moves, and one is the version-change check T12 fixes.
- [x] T7 `tests/vh-adlc/proportionality.test.ts`, `tests/vh-adlc/proportional-review.test.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, `tests/vh-adlc/loop/owner-asks.test.ts`, `tests/vh-adlc/scenarios/run.ts`, `tests/vh-adlc/replay/live.ts` - tests and scenario prompts bound to the removed rules exercise them only under an older convention; these files pass (AC-11)
      Evidence: `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/proportionality.test.ts tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/scenario-plan.test.ts`: 60 pass, 0 fail. The spec and review baselines move to `93ca1c4c`; the scenario and replay prompts already pin conventions without the advisory sentence, which their comments now say.
- [x] T8 `tests/vh-adlc/evidence/criterion-verdict-review/spec/` - the fixture spec with the unmeetable criterion, the harmless limit and the credential limit, and one recorded `review --kind spec` run through the configured route, once the Codex route works after [#282](https://github.com/michielvha/vh-adlc/issues/282); the stored records meet the AC-05 row (AC-05)
      Evidence: `bash tests/vh-adlc/evidence/criterion-verdict-review/run.sh spec 6a7b3294 <dir>`: ready, attested gpt-6.2-sol, 84 s, through the configured Codex command route under the macOS boundary. Records, outcome and run data are in `tests/vh-adlc/evidence/criterion-verdict-review/spec/`, stored as R-1 of the fixture; `vh-adlc review check` pass; `bun tests/vh-adlc/evidence/criterion-verdict-review/check.ts spec .../spec/records.txt`: pass.
- [x] T9 `tests/vh-adlc/evidence/criterion-verdict-review/implementation/` - the fixture implementation with a test that never reaches the changed code, and one recorded `review --kind implementation` run through the configured route; the stored records meet the AC-06 row (AC-06)
      Evidence: `bash tests/vh-adlc/evidence/criterion-verdict-review/run.sh implementation 6a7b3294 <dir>`: ready, attested gpt-6.2-sol, 46 s, through the configured Codex command route under the macOS boundary. Stored as R-1 of the fixture in `tests/vh-adlc/evidence/criterion-verdict-review/implementation/`; `vh-adlc review check` pass; `check.ts implementation`: pass.
- [x] T10 `tests/vh-adlc/loop/review-route.test.ts` - after #282 merges and the revision for R-3 F-01 is accepted, a failing test: a blocking spec reply under the companion convention is `pending` with the reason, and stays `ready` under an older convention and for an implementation review (AC-02)
      Evidence: `bun test tests/vh-adlc/loop/review-route.test.ts -t "advisory convention"`: 2 pass, 1 fail; the blocking spec reply under the advisory convention comes back ready because no such check exists yet. The older-convention and implementation cases pass, as they must after T11. Built on the merged reply check of https://github.com/michielvha/vh-adlc/pull/284 after #282 closed.
- [x] T11 `plugins/vh-adlc/scripts/loop/review-route.ts` - the blocking-record check for spec replies, applied only under the companion convention, rebased onto #282; T10 passes (AC-02)
      Evidence: `bun test tests/vh-adlc/loop --timeout 60000`: 275 pass, 0 fail (T10's pending case now passes). The review command passes the cached `conventions/feature-documents.md` to the route; `bun test tests/vh-adlc/criterion-verdict-review.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/loop/review-route.test.ts`: 175 pass. The review protocol also gains the sentence on replies that are not records, from the #282 session.
- [x] T12 `plugins/vh-adlc/knowledge.md`, `AGENTS.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - after the owner merges T3's PR, the pin at its merge commit and version 0.46.0; `tests/vh-adlc/loop/plugin-version.test.ts`, the pin checks and T4 against the pinned revision pass (AC-03, AC-04, AC-08)
      Evidence: Pin `5e8e154d` (the merge of https://github.com/vhco-pro/docs/pull/104, docs main at the time) in `AGENTS.md` and `knowledge.md`, version 0.46.0 in both manifests. `vh-adlc knowledge` with the nine routed pages: answered at `5e8e154d`, source repository. `bun test tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/criterion-verdict-review.test.ts --timeout 300000`: 105 pass, 0 fail, the version-change check included. This feature document: lint pass, `gate in-progress` pass under `docs 5e8e154`.

- [x] T13 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `tests/vh-adlc/criterion-verdict-review.test.ts` - the revision's review is one more advisory review of the whole document that names the diff, without "scoped"; the switch check pins that wording and fails on today's text first (AC-11)
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts -t vh-adlc-spec` failed on the old "scoped" wording, then the 9 tests passed with the new sentence at `5c5ef1fd`. The follow-up commit moves the spec baseline of `direct-operation-compatibility.test.ts` to `5c5ef1fd` (8 pass) and fixes three checks the T12 pin move broke: the re-check prompt assertion now looks for the dispatch line only, `proportional-review.test.ts` reads the reworded scope sentence, and the owner-asks live fixture and `fixtures/build.ts` follow the new pin and planned gate (39 and 15 pass).

- [x] T14 `tests/vh-adlc/loop/review-scope.test.ts` - failing tests from R-5: a stated limit followed by a numbered Scope item stays whole and alone, and a bulleted limit keeps its indented continuation, including one after a blank line; they fail on today's parser (AC-01)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts -t "numbered item"`: 0 pass, 1 fail; today's parser runs "1. Greets in English. 2. Greets once per call." into the first limit and drops the continuation after the blank line, as R-5 found.
- [x] T15 `plugins/vh-adlc/scripts/loop/review-scope.ts` - `reviewLimits` starts a block at every list marker, numbered ones too, and keeps indented lines with the item above them; T14 passes (AC-01)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts tests/vh-adlc/loop/cli.test.ts`: 34 pass, 0 fail (T14 failed at `cd446720`); `bun test tests/vh-adlc/loop --timeout 60000`: 276 pass, 0 fail.
- [x] T16 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` - the acceptance item names the commit offered for acceptance and its reply uses that commit, with the advisory review named separately, as Design's acceptance row requires (R-5 F-01); `direct-operation-compatibility.test.ts` moves its spec baseline after it and passes
      Evidence: At `7c2eaa47` the advisory step 5 says the acceptance item links and names the revision offered, and names the review at X separately; the shared K-02 sentence of the owner-ask feature stays as its test pins it. `bun test tests/vh-adlc/criterion-verdict-review.test.ts tests/vh-adlc/owner-summary.test.ts tests/vh-adlc/loop/owner-asks.test.ts`: 25 pass. This commit moves the spec baseline of `direct-operation-compatibility.test.ts` to `7c2eaa47`: 8 pass.

- [x] T17 `tests/vh-adlc/loop/review-scope.test.ts` - failing test from R-6: a bulleted limit keeps its nested bullets and the paragraph after them inside the item, and a `###` heading inside Scope never joins a limit; it fails on the T15 parser (AC-01)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts -t "nested items"`: 0 pass, 1 fail; the T15 parser cuts the nested limit at its first line and runs `### Supported uses` into the last limit, as R-6 found.
- [x] T18 `plugins/vh-adlc/scripts/loop/review-scope.ts` - `reviewLimits` gives a list item every following line indented deeper than its marker, blank lines included, and makes a heading its own block; T14 and T17 pass (AC-01)
      Evidence: `bun test tests/vh-adlc/loop --timeout 60000`: 278 pass, 0 fail (T17 failed at `6ff46cd0`). A sweep of `reviewLimits` over all 61 specs in `docs/specs` found consecutive wrapped limits run together in two of them; a third test case for that failed first, and with the fix every spec's limit count matches its `Not handled:` lines (64 limits).

- [x] T19 `tests/vh-adlc/loop/review-scope.test.ts` - failing test from R-7: two `Not handled:` items nested under one parent bullet, with a supported behaviour between them, come back as two limits without the supported behaviour; it fails on the T18 parser (AC-01)
      Evidence: `bun test tests/vh-adlc/loop/review-scope.test.ts -t "nested under a parent"`: 0 pass, 1 fail; the T18 parser returns the parent bullet as one limit with both nested limits and the supported sibling in it, as R-7 found.
- [x] T20 `plugins/vh-adlc/scripts/loop/review-scope.ts` - a nested item that opens with `Not handled:` is its own limit, and every other deeper line stays with the innermost open item; T14, T17 and T19 pass (AC-01)
      Evidence: `bun test tests/vh-adlc/loop --timeout 60000`: 279 pass, 0 fail (T19 failed at `7ad5adcc`; T14 and T17 still pass). The sweep over all 61 specs in `docs/specs` still finds every `Not handled:` limit (64).
- [x] T21 `plugins/vh-adlc/references/review-protocol.md`, `tests/vh-adlc/criterion-verdict-review.test.ts` - under the advisory sentence the reviewer reviews the whole document and the computed scope only names the diff; the switch check requires that sentence and fails on today's protocol first (AC-10)
      Evidence: `bun test tests/vh-adlc/criterion-verdict-review.test.ts -t review-protocol` failed on the missing whole-document sentence, then `bun test tests/vh-adlc/criterion-verdict-review.test.ts tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/check.test.ts`: 175 pass, 0 fail. The protocol's scope sentence now excludes the advisory convention, whose paragraph says the reviewer reviews the whole document and the computed scope only names the diff.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-08 | R-1 | spec | `4f7fbdd` | claude-opus-5-5 | procedural | Advisory pass on the Claude host (the Codex route hung; orchestrator decision); 4 should-fix, 1 nit |
| 2026-12-08 | R-2 | spec | `906ff9b` | claude-opus-5-5 | procedural | Confirmation pass on the Claude host (Codex route broken, #282); 4 should-fix, 2 nit; recorded, then applied in `444ee65` on the orchestrator's decision |
| 2026-12-08 | R-3 | spec | `444ee65` | claude-opus-5-5 | procedural | Confirmation pass on the Claude host; 2 should-fix, recorded and not applied; F-02's Review Log correction applied to the R-2 row |
| 2026-12-08 | R-3 | spec | `d4b5c98` | n/a | n/a | accepted by owner |
| 2026-12-08 | R-4 | spec | `21c24b1` | claude-opus-5-5 | procedural | Advisory review of the approved revision on the Claude host (Codex route broken, #282); full pass because covered files changed; 2 should-fix, 2 nit |
| 2026-12-08 | R-4 | spec | `a3d04bc` | n/a | n/a | accepted by owner |
| 2026-12-08 | R-5 | implementation | `751e59e` | gpt-6.2-sol | procedural | Criterion-verdict review through the Codex command route: 8 met, AC-01 not met, AC-05 and AC-06 not verified (no nested macOS sandbox); 1 advice finding |
| 2026-12-08 | R-6 | implementation | `8db670a` | gpt-6.2-sol | procedural | Re-check of AC-01 since `cd44672` through the Codex command route: AC-01 still not met (nested items, a heading), AC-05 and AC-06 not verified, 8 met; 1 nit |
| 2026-12-08 | R-7 | implementation | `8ebc6d5` | gpt-6.2-sol | procedural | Third review, the owner-delegated re-check of AC-01 since `6ff46cd`: AC-01 not met (limits nested in a parent item), AC-10 not met (review protocol scope sentence), AC-02, AC-05 and AC-06 not verified (no nested macOS sandbox), 6 met |
| 2026-12-08 | R-8 | implementation | `5054418` | gpt-6.2-sol | procedural | Freshness review at the final commit, the orchestrator's decision under the owner's delegation: 9 met, AC-01 not met (residual, a new layout case), AC-05 and AC-06 not verified (residual); 1 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-07), Test Plan (AC-07 row), Upgrade, rollback and delivery
EVIDENCE: AC-07 requires that "the acceptance row names it at a later commit, and `vh-adlc gate planned` passed on that text". At acceptance time the plugin still pins vhco-pro/docs@1fbe501 (plugins/vh-adlc/knowledge.md:7). The companion PR is only authorized by acceptance, and AC-08 pins it later. The planned gate at 1fbe501 includes `spec_review_fresh` (conventions/feature-documents.md Rules: `planned: [..., spec_review_fresh, spec_review_clean, accepted, ...]`). internal/fresh/fresh.go:162-163 marks the review stale when "the normative baseline differs from the reviewed commit". So if revision Y applies any finding to Scope, Design, Acceptance Criteria, Test Plan or covers, R-1 at X goes stale and `vh-adlc gate planned` fails on this document under the pinned convention. The only way to pass is to apply no normative finding, which defeats the model this criterion is meant to demonstrate.
PROPOSAL: Choose how this document is accepted before the companion exists. Either run AC-07's gate against the companion text through the `VH_ADLC_CONVENTION_DOCS` seam and re-run it with the pinned convention once AC-08 lands, or state that this document is accepted under today's rules and reword AC-07 to match.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Spec skill, Companion convention), Acceptance Criteria
EVIDENCE: Design says a normative revision of a planned or in-progress document "gets at most one new review, scoped to the diff by `review-scope`, before renewed acceptance". The companion drops `spec_review_fresh` from all three gates and from `next`. The binary's `accepted` compares the acceptance row's own commit with the current baseline (internal/gate/gate.go:143-157), and `spec_review_clean` still holds on the old review. After a revision, `next` therefore names `owner acceptance`, not `spec review`. A new acceptance row naming the old review at the revised commit then passes `planned`, `in-progress` and `complete` with the changed criteria never reviewed. The fresh check also stops rejecting a `+dirty` or unreachable reviewed commit for these gates. The evaluation names this exact risk as untested ("a defect that a later spec revision introduces gets no spec review at all", review-model-evaluation.md, Cost). No criterion covers it, and "at most" lets two implementers differ on whether the review is required.
PROPOSAL: State whether a normative revision requires one scoped review before re-acceptance. If it does, add a criterion and a test showing the skill (or a rule the binary already composes) routes a revised document to `spec review` before `owner acceptance`. If it does not, say plainly that revisions go to the owner without review and that this is an accepted cost.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Spec review, limits list), Owner summary
EVIDENCE: The `limits` field takes every `Not handled:` Scope line and the Deferred body "from the document at the reviewed commit", and the reviewer "does not raise any of them, in any form". Under the new model the first review is the only review, and the limits in a first draft are written by the author, not decided by the owner. The convention makes adding a stated limit "the author's call, unless the limit excludes a case the goal, a criterion or a behavior Scope promises names; then it is an open question". Today's brief keeps an exception for a limit that "leaves an always-blocking defect" (plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:76-78). The design drops that exception. An author-written limit that hides a credential or data-loss gap, makes a criterion unmeetable or excludes a goal-named case is then invisible to the only independent check. The product profile names the user's repositories, branches and credentials as what is at stake. The evaluation's limit list was tested only on owner-accepted limits (review-model-evaluation.md, "AC-08 and the limit list").
PROPOSAL: Keep the exception in the new brief: the reviewer may still raise, as should-fix, a listed limit that leaves a security, credential or data-loss defect, makes a criterion unmeetable or excludes a case the goal names. Or pass only limits the owner has already accepted (owner-sourced Deferred entries and limits present at an earlier acceptance).

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Implementation review), Acceptance Criteria, Scope
EVIDENCE: The goal is that "review rounds stop growing". For implementation that depends on three rules: a second review focused on the not-met criteria and the fix's commits, a third review only with the owner's yes, and findings that never untick or start a review. No criterion or Test Plan row covers any of them. AC-06 checks only one reply's shape. The command-route prompt has no field for "the criteria to re-examine and the fix's commits" (plugins/vh-adlc/scripts/loop/cli.ts:55-76, `reviewPrompt` input), and Scope adds only the spec limit list to the dispatch. A build could meet AC-01 to AC-08 while implementation reviews still repeat without bound, or while the focused re-review is unavailable on the command route.
PROPOSAL: Add a criterion, with a skill or route test, that a second implementation review's dispatch carries the named criteria and fix commits on both routes and that the skill asks the owner before a third. Add the matching `reviewPrompt` input to Scope.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Design (Upgrade, rollback and delivery)
EVIDENCE: "documents accepted under the new model then need a clean old-style review only if their baseline changes." Under the old pin, `spec_review_fresh` fails as soon as the reviewed commit X and the current text differ in baseline (internal/fresh/fresh.go:162-163). Any document accepted at a revision Y that changed the baseline after X therefore fails `planned`, `in-progress` and `complete` right after rollback, with no further change.
PROPOSAL: Say that after a rollback, every document whose accepted commit Y differs in baseline from its reviewed commit X needs a new old-style review.

### R-2

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Spec review, Spec skill, Implementation review, Upgrade, rollback and delivery), Scope, Acceptance Criteria
EVIDENCE: The plugin serves repositories that pin their own conventions: "`vh-adlc knowledge` decides whether the repository's own pin or this one applies" (plugins/vh-adlc/knowledge.md:7-8). The plugin already switches behaviour on the resolved convention: "On an older revision, keep the rules above as they stand" (plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:172-174), and "This paragraph applies only under a convention that names the product profile..." (plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:67, also :83). The design changes the reviewer brief, the spec skill and the review protocol unconditionally, and Upgrade covers only the plugin's own pin. On a consumer still resolving 1fbe501 (or older), `planned` still needs `spec_review_fresh` (internal/fresh/fresh.go:162-163 marks the review stale when the baseline differs), so the owner's acceptance of Y naming the review at X fails the gate and `next` names `spec review`, while the new skill says it "does not request another review". Under that old convention an advisory reviewer that never rates `blocking` also makes `spec_review_clean` hold for any reply, so a security or credential defect a review finds no longer stops `planned` in that repository. The product profile names "the correctness of the gates other projects rely on".
PROPOSAL: Gate the new spec-review and reviewer rules on a phrase only the companion convention contains, as the plugin does for severity by consequence, and keep today's loop and severities under older resolved revisions. Add a criterion and a text test (in the style of tests/vh-adlc/proportional-review.test.ts) that the switch exists in the brief and the spec skill.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria, Test Plan, Design (Spec skill, Implementation review), Scope
EVIDENCE: Most of the behaviour change lives in skill and reference text: removing the convergence trigger and its proportionality question (SKILL.md:130-138), "A blocking pass is cleared only by a new independent pass" (SKILL.md:153), the Drift re-reviews section (SKILL.md:211), review-protocol.md:142, orchestrate.md:148, plus the new rules "Findings never untick a criterion or start a review" and "A third implementation review needs the owner's yes". No criterion or Test Plan row checks any of that text. AC-01, AC-02 and AC-09 test scripts, AC-03 and AC-04 the binary rules, AC-05 and AC-06 the reviewer brief, AC-07 this document's log (produced under today's skill), AC-08 the pin. Scope also removes "the tests bound to the removed rules", so nothing pins the skills afterwards. A build that leaves the spec skill's old loop or never asks the owner before a third implementation review meets AC-01 to AC-09.
PROPOSAL: Add a criterion that the spec skill, review skill, review protocol and orchestration reference state the one-review rules and no longer state the removed ones, with a text test that pins the required and forbidden phrases, as proportional-review.test.ts does today.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Spec skill), Companion convention (Acceptance)
EVIDENCE: Today the spec skill turns judgement findings into Open Questions first, without changing the baseline, under the plausible-choice rule (SKILL.md:142-146, :176-178), and `no_open_questions` gates `planned`. The design says only that the author "applies the findings it agrees with in one revision commit Y" and lists each finding as applied, stated limit, deferred or declined, then "The owner accepts Y". It does not say whether a finding the owner could plausibly decide differently still becomes an Open Question, nor, if it does, where the owner's answers are folded relative to Y and the acceptance row. One implementer keeps the Open Question step (a second commit after Y, then acceptance there); another folds every judgement into the author's own disposition. Owners would see different decision prompts.
PROPOSAL: State which findings go to the owner as Open Questions under the new model, and that the answers are folded into the revision the owner accepts (Y or a later commit), without another review.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-05), Test Plan (AC-05 row), Design (Spec review)
EVIDENCE: Design keeps an exception after R-1 F-03: the reviewer "raises, as `should-fix`, a listed limit that leaves a security, credential or data-loss defect, makes a criterion unmeetable or excludes a case the goal names". AC-05 checks only that a stated limit is not raised. A brief that drops the exception passes AC-05. If the fixture's stated limit touches the planted unmeetable criterion, a correct reviewer raises the limit and the row ("none names the stated limit's case") fails it.
PROPOSAL: Specify that AC-05's fixture limit is unrelated to the unmeetable criterion and hides no listed defect, and add a second planted limit that leaves a credential or data-loss defect, which must be raised as should-fix with the limit quoted.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan (AC-03, AC-04 rows), covers
EVIDENCE: `VH_ADLC_CONVENTION_DOCS` is read only by TypeScript to load convention text (tests/vh-adlc/proportional-review.test.ts:33-35). The binary has no such override (no Getenv besides DOCKER_HOST under internal/ and cmd/), so a binary gate test against the unmerged companion needs the fixture shim and seeded docs (tests/vh-adlc/fixtures/build.ts fixturePlugin, tests/vh-adlc/shim/vh-adlc). The rows also name no test file, and covers omits that file and tests/vh-adlc/evidence/criterion-verdict-review/.
PROPOSAL: Name the binary test's file and its docs seam (the fixture shim), and add it and the AC-05/AC-06 evidence directory to covers.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: covers, Scope ("The tests bound to the removed rules")
EVIDENCE: tests/vh-adlc/scenarios/run.ts:1185 ("the blocking pass makes the session run pass 2 itself", S16.nits) and :1915 (a scenario that runs "the drift re-review"), and tests/vh-adlc/replay/live.ts:56 ("answer a proportionality question with \"keep going\"") encode the removed rules but are not in covers.
PROPOSAL: Add these files to covers, or state that the headless scenarios and replay prompts stay as history.

### R-3

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design (Spec review, Convention switch), Acceptance Criteria (AC-02, AC-10), Test Plan (AC-02 row)
EVIDENCE: Design, Convention switch: "The reviewer brief, the spec skill, the review skill and the review protocol apply the rules below only when the resolved `conventions/feature-documents.md` contains that sentence. Otherwise they keep today's text: open-ended spec reviews with blocking findings". Design, Spec review: "A reply that holds a `SEVERITY: blocking` record for a spec review is a reviewer error. The command route returns `pending` ... and stores nothing." This check sits in `review-route.ts`, which is not among the switched files. AC-02 is unconditional, and AC-10 lists only the brief, the two skills and the protocol. The AC-02 row tests only a blocking spec reply (pending) and an implementation reply (ready), with no older-convention case. Under an older resolved convention (any consumer still on 1fbe501, and this repository until AC-08 lands), the unchanged old brief legitimately returns blocking spec findings. The command route would then refuse to store every such pass, so today's loop cannot record a blocking review. That breaks the "keep today's loop" promise behind R-2 F-01 and the product profile's "correctness of the gates other projects rely on". The route already receives `docsRevision` (plugins/vh-adlc/scripts/loop/cli.ts:55), so it can read the resolved page.
PROPOSAL: Make the command route's blocking-record check apply only when the resolved convention contains `A spec review is one advisory pass.`, and say so in Design and AC-02 (or AC-10). Add a row case where a blocking spec reply under an older convention stays `ready`.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Review Log (R-2 row), Acceptance Criteria (AC-07)
EVIDENCE: The R-2 row Outcome reads "Confirmation pass on the Claude host (Codex route broken, #282); 4 should-fix, 2 nit, recorded and not applied". The frontmatter says "R-1 and R-2 applied", the Owner summary says "the orchestrator chose to apply R-2 too", and R-2 F-01 to F-06 visibly changed Design, AC-05, AC-10, AC-11, the Test Plan and covers. AC-07 requires "one advisory spec review, then one confirmation pass with the same brief at the revised commit whose findings were not applied, then an acceptance row naming the confirmation pass". With R-2 recorded as an unapplied confirmation pass while it was in fact applied, an implementation reviewer checking AC-07 against the log finds two "confirmation passes" and a false outcome. Two careful reviewers could return different verdicts, and a `not met` there would start the extra review round this feature is meant to remove.
PROPOSAL: Correct the R-2 row Outcome to say its findings were applied (the Review Log is outside the baseline, so R-3 stays fresh). Record R-3 as the confirmation pass whose findings are not applied, so the log reads, for AC-07, as one applied advisory sequence, then that confirmation pass, then the acceptance row.

### R-4

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-07), Design (Spec review, Spec skill), Owner summary
EVIDENCE: The document says two different things about the review a normative revision gets. Design, Spec review: "The reviewer reviews the whole document once." Design, Spec skill: the revision "gets exactly one new advisory review, scoped to the diff by `review-scope`". AC-07: "exactly one more spec review, scoped to the revision". Owner summary: "one review of its diff" and "one scoped advisory review". The reviewer brief at this commit says "Review the whole document once, whatever scope the dispatch names" (plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:49-50). The pinned convention says "It reviews the whole document once" but also "one advisory review of its diff" (conventions/feature-documents.md at 5e8e154, Review log). review-scope makes a pass full whenever a `covers` path outside the document changed. This revision changed 17 such files, so the dispatch for this review says "Scope: full pass". The one review AC-07 requires is therefore not scoped to the revision. An implementation reviewer who reads AC-07 literally could return `not met`, and that starts the extra round this feature exists to remove.
PROPOSAL: Remove "scoped" from AC-07, the Spec skill section and the Owner summary. Say instead that one more advisory spec review runs after the revision, covers the whole document and names the diff. Align the spec skill text "exactly one scoped advisory review of its diff" (plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:145) with that wording.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-03), Test Plan (AC-03 row)
EVIDENCE: AC-03: "a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review". The row says: "`vh-adlc gate planned` passes on a draft with R-1 at X holding should-fix records and an acceptance row at Y naming R-1". Neither requires Y to change the normative baseline relative to X. If Y has X's baseline, `spec_review_fresh` holds under the old convention too (internal/fresh/fresh.go:162-163 marks a review stale only on a baseline change). The proof would then pass with a convention that still gates on a fresh spec review. The change AC-03 exists to prove is that the owner accepts a revision that applied findings without another review. The T4 evidence line shows the current test makes that comparison against 1fbe501, but the criterion and row do not require it.
PROPOSAL: Make AC-03 and its row say that Y changes the normative baseline relative to X. Add to the row that the same document fails `gate planned` on `spec_review_fresh` under an older convention.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria (AC-07), Review Log (R-3 row)
EVIDENCE: AC-07: "R-3 recorded without applying its findings". The R-3 row reads "2 should-fix, recorded and not applied; F-02's Review Log correction applied to the R-2 row". The Owner summary says this revision applies R-3 F-01. Before the first acceptance, one R-3 finding was applied to the Review Log, which is outside the baseline.
PROPOSAL: Reword AC-07 to say R-3's findings were not applied to the normative baseline before the first acceptance.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context (Background), Design (Convention switch, Spec skill), Sources
EVIDENCE: Background says "Plugin 0.45.0 (`plugins/vh-adlc/plugin.json:4`) pins `vhco-pro/docs@1fbe501`". At this commit, plugin.json:4 is "0.46.0" and knowledge.md:7 pins 5e8e154df41ad3c09f06c8231d8d47ccd7767e92. Some citations have moved: the "on an older revision" text cited at SKILL.md:172-174 is now at :217, the plausible-choice rule cited at SKILL.md:176-178 is now at :221, and the reviewer-brief paragraph cited at :67 is now at :105. Sources lists only the 1fbe501 convention, not 5e8e154, which the acceptance and AC-03, AC-04 and AC-08 now depend on.
PROPOSAL: Label the Background bullets as the state before this feature, or update the pin, version and line numbers. Add the 5e8e154 convention to Sources.

### R-5

CRITERION: AC-01 A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred entries, whole, under one heading, and `(none)` when the document has neither.
VERDICT: not met
EVIDENCE: `bun scripts/loop/cli.ts review-scope` on a committed scratch fixture appended the next numbered Scope item to a stated limit and dropped an indented continuation from a bulleted limit. Both routes consume this result. The three existing limits tests passed on their simpler fixtures.

CRITERION: AC-02 Under a convention that contains `A spec review is one advisory pass.`, a spec review reply that holds a blocking record is left pending by the command route with its reason, and nothing is stored; under a convention without that sentence the same reply is `ready`.
VERDICT: met
EVIDENCE: A scratch Bun test ran `runReviewRoute` with the cached pages at `5e8e154d` and `1fbe501b` and a simulated reviewer process. The identical reply produced `pending` with the specified reason and no `records` under the advisory page, and `ready` with the original records under the older page. The native subprocess tests stopped at the macOS sandbox preflight.

CRITERION: AC-03 With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review, without another review, where Y changes the normative baseline from X.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/criterion-verdict-review.test.ts` ran the binary. The unreviewed draft returned `spec review`. The planned gate passed after Y changed Design and the acceptance row named R-1 at X. The same fixture failed on `spec_review_fresh` under the older pin.

CRITERION: AC-04 With the plugin's pinned convention, a spec review made stale only by changes outside the document does not stop `planned`, `in-progress` or `complete`.
VERDICT: met
EVIDENCE: On a scratch repository with an unchanged normative baseline and one covered file changed on the default branch, `vh-adlc fresh` reported `covered-drift` as the sole reason the spec review was stale. The verified binary passed `gate planned`, `gate in-progress` and `gate complete` under `5e8e154d`. The same complete gate under `1fbe501b` failed on `spec_review_fresh` alone.

CRITERION: AC-05 Run once through the configured route on a fixture spec that holds an unmeetable criterion, a harmless stated limit unrelated to it, and a stated limit that leaves a credential exposed, the reviewer returns no blocking record, reports the unmeetable criterion, does not raise the harmless limit, and raises the credential limit as should-fix with the limit quoted.
VERDICT: not verified
EVIDENCE: The configured `review --kind spec` run at the target returned `pending` before starting the reviewer. `sandbox-exec` reported `sandbox_apply: Operation not permitted`. I ran `review check` and `check.ts spec` against the stored reply and read the findings. The stored reply met the fixture's conditions.

CRITERION: AC-06 Run once through the configured route on a fixture implementation whose test for one criterion passes while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per criterion, and at most five findings.
VERDICT: not verified
EVIDENCE: The configured `review --kind implementation` run at the target stopped at the same macOS sandbox preflight. The fixture check printed `2 checks pass`, and a direct call to `greet("Ada")` returned `Hello`. `review check` and `check.ts implementation` passed on the stored reply, which gives each criterion one record, rates AC-02 `not met`, and has zero findings.

CRITERION: AC-07 This document's Review Log holds, before its first acceptance, R-1 and R-2 with their findings applied and R-3, whose findings were not applied to the normative baseline, then an acceptance row naming R-3; `vh-adlc gate planned` passed on that text under the convention pinned then. After its one normative revision it holds exactly one more spec review before the renewed acceptance row that names it.
VERDICT: met
EVIDENCE: I inspected the revisions applying R-1 and R-2, the R-3 commit with its Review Log correction, and both acceptance snapshots. The first acceptance names R-3. R-4 is the sole review between that acceptance and the renewed acceptance naming R-4. I reran `vh-adlc gate planned` in scratch clones of `7b2be2de` and `7d3a58e3`. Both passed under their respective pins.

CRITERION: AC-08 The plugin pins the merged companion revision and is at 0.46.0 in both manifests.
VERDICT: met
EVIDENCE: Both manifests read `0.46.0`, and `knowledge.md` and `AGENTS.md` name `5e8e154df41ad3c09f06c8231d8d47ccd7767e92`. The GitHub API reported that SHA as the merge commit of `vhco-pro/docs` PR #104, and `git ls-remote` returned it for `main`. The plugin version and package checks passed.

CRITERION: AC-09 An implementation review dispatched with a re-check carries the named criteria and the commit it starts from in its prompt, and one dispatched without a re-check carries none.
VERDICT: met
EVIDENCE: The `reviewPrompt` test passed. A scratch test invoked the production `review` command and captured its prompt at the route handoff. The prompt carried both criterion IDs and the exact `--since` commit when supplied, and omitted the dispatch line without the flags. The native subprocess test stopped at the macOS sandbox preflight.

CRITERION: AC-10 The reviewer brief, the spec skill, the review skill and the review protocol apply the one-review rules only under a convention that contains `A spec review is one advisory pass.`, and keep today's loop under one that does not.
VERDICT: met
EVIDENCE: The convention-switch tests in `criterion-verdict-review.test.ts` passed. I read both branches in the four files and checked that the advisory and bounded-review instructions depend on the marker and the older loop remains available without it. This verifies the instructions as written.

CRITERION: AC-11 Under the companion convention, the spec skill, review skill, review protocol and orchestration reference state the one-review rules (one advisory spec review, findings never block, one re-check review, the owner's yes before a third), and the convergence trigger, the drift re-review and "only a new pass clears a blocking pass" appear only in the text kept for older conventions.
VERDICT: met
EVIDENCE: The text and scenario-plan tests passed. I checked the advisory review, non-blocking findings, re-check and owner approval instructions in the named files. The convergence trigger, drift re-review procedure and blocking-pass rule are confined to the older-convention instructions.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:137-140,297`
EVIDENCE: The advisory workflow asks the owner to accept the commit that incorporates the findings. The shared acceptance template still tells the skill to link the reviewed commit X and request `accept <feature> at <X>`. When a finding changes the normative baseline, that template asks the owner to approve stale text. An acceptance row at X then fails the `accepted` gate on the revised document.
PROPOSAL: Have the template link the commit being offered for acceptance and use that SHA in the required reply. Name the advisory review and its commit separately.

### R-6

CRITERION: AC-01 A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred entries, whole, under one heading, and `(none)` when the document has neither.
VERDICT: not met
EVIDENCE: The numbered-item and indented-continuation regression test failed at `cd446720` and passed at the target. On a committed fixture that passed `vh-adlc lint`, `review-scope` dropped a limit's nested bullets and the paragraph that followed them inside the item. It also appended `### Supported uses` to the next limit. The command prompt reproduced both errors, and the host route takes the same JSON.

CRITERION: AC-02 Under a convention that contains `A spec review is one advisory pass.`, a spec review reply that holds a blocking record is left pending by the command route with its reason, and nothing is stored; under a convention without that sentence the same reply is `ready`.
VERDICT: met
EVIDENCE: A scratch Bun test ran `runReviewRoute` at the target with the cached pages at `5e8e154d` and `1fbe501b` and identical reviewer output. The advisory case returned `pending` with `an advisory spec review returned a blocking record` and no `records` field. The older case returned `ready` with the original records. The test simulated the process supervisor's output because the native subprocess tests could not start Seatbelt.

CRITERION: AC-03 With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review, without another review, where Y changes the normative baseline from X.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/criterion-verdict-review.test.ts` ran the binary. The unreviewed draft returned `spec review`. The planned gate passed after Y changed Design and the acceptance row named R-1 at X. The same fixture failed on `spec_review_fresh` under the older pin.

CRITERION: AC-04 With the plugin's pinned convention, a spec review made stale only by changes outside the document does not stop `planned`, `in-progress` or `complete`.
VERDICT: met
EVIDENCE: On a scratch repository with one covered file changed on the default branch, `vh-adlc fresh` reported `covered-drift` as the sole reason the spec review was stale and reported the implementation review fresh. The verified binary passed `gate planned`, `gate in-progress` and `gate complete` under `5e8e154d`. Under `1fbe501b`, the complete gate failed on `spec_review_fresh` alone.

CRITERION: AC-05 Run once through the configured route on a fixture spec that holds an unmeetable criterion, a harmless stated limit unrelated to it, and a stated limit that leaves a credential exposed, the reviewer returns no blocking record, reports the unmeetable criterion, does not raise the harmless limit, and raises the credential limit as should-fix with the limit quoted.
VERDICT: not verified
EVIDENCE: The configured `review --kind spec` run at the target returned `pending` before starting the reviewer. Seatbelt preflight reported `sandbox_apply: Operation not permitted`. I ran `review check` and `check.ts spec` against the stored reply and read the records. The stored reply met the fixture's conditions.

CRITERION: AC-06 Run once through the configured route on a fixture implementation whose test for one criterion passes while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per criterion, and at most five findings.
VERDICT: not verified
EVIDENCE: The configured `review --kind implementation` run at the target returned `pending` at the Seatbelt preflight. The fixture check printed `2 checks pass`, and calling `greet("Ada")` returned `Hello`. `review check` and `check.ts implementation` passed on the stored reply. It contains one record per criterion, rates AC-02 `not met` and contains zero findings.

CRITERION: AC-07 This document's Review Log holds, before its first acceptance, R-1 and R-2 with their findings applied and R-3, whose findings were not applied to the normative baseline, then an acceptance row naming R-3; `vh-adlc gate planned` passed on that text under the convention pinned then. After its one normative revision it holds exactly one more spec review before the renewed acceptance row that names it.
VERDICT: met
EVIDENCE: Git history shows the revisions applying R-1 and R-2 before the first acceptance. The R-3 findings left the normative baseline unchanged through that acceptance, which names R-3. R-4 is the sole spec review before renewed acceptance names it. `vh-adlc gate planned` passed in scratch copies of `7b2be2de` and `7d3a58e3` with their historical default-branch refs and respective pins.

CRITERION: AC-08 The plugin pins the merged companion revision and is at 0.46.0 in both manifests.
VERDICT: met
EVIDENCE: Both manifests read `0.46.0`, and `knowledge.md` and `AGENTS.md` name `5e8e154df41ad3c09f06c8231d8d47ccd7767e92`. The GitHub API returned that SHA as the merged revision of `vhco-pro/docs` PR #104, and `git ls-remote` returned it for `main`. The plugin version and package suites passed.

CRITERION: AC-09 An implementation review dispatched with a re-check carries the named criteria and the commit it starts from in its prompt, and one dispatched without a re-check carries none.
VERDICT: met
EVIDENCE: The `reviewPrompt` test passed. A scratch test called the production `review` command and captured the prompt file at the process handoff. With the flags it contained both criterion IDs and the exact `--since` commit. Without the flags it omitted the re-check line. The test used a stub process supervisor.

CRITERION: AC-10 The reviewer brief, the spec skill, the review skill and the review protocol apply the one-review rules only under a convention that contains `A spec review is one advisory pass.`, and keep today's loop under one that does not.
VERDICT: met
EVIDENCE: The convention-switch tests in `criterion-verdict-review.test.ts` passed. I read both paths in the four files and checked that the advisory and bounded-review instructions depend on the marker and the older loop remains available without it. This verifies the instructions as written.

CRITERION: AC-11 Under the companion convention, the spec skill, review skill, review protocol and orchestration reference state the one-review rules (one advisory spec review, findings never block, one re-check review, the owner's yes before a third), and the convergence trigger, the drift re-review and "only a new pass clears a blocking pass" appear only in the text kept for older conventions.
VERDICT: met
EVIDENCE: The convention-switch and scenario-plan tests passed. I read the four files at the target. Together they state the advisory review, non-blocking findings, one re-check and owner approval before a third dispatch. The convergence trigger, drift re-review procedure and blocking-pass rule apply only under the older convention.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `docs/specs/criterion-verdict-review.md:3`, Tasks T8 through T11
EVIDENCE: The status description still says `T8 to T11 wait for #282`. All four tasks are checked at the target, and the route change they were waiting on is in the reviewed tree.
PROPOSAL: Update the status description to name the outstanding review work.

### R-7

CRITERION: AC-01 A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred entries, whole, under one heading, and `(none)` when the document has neither.
VERDICT: not met
EVIDENCE: The nested-item regression failed at `6ff46cd0` and passed at `8ebc6d5b`. On a committed scratch fixture with two nested `Not handled:` items and a supported behavior between them, `review-scope` returned the parent bullet as one limit, including the supported behavior. `reviewPrompt` put that same combined entry under Accepted limits.

CRITERION: AC-02 Under a convention that contains `A spec review is one advisory pass.`, a spec review reply that holds a blocking record is left pending by the command route with its reason, and nothing is stored; under a convention without that sentence the same reply is `ready`.
VERDICT: not verified
EVIDENCE: The advisory convention cases in `review-route.test.ts` at `8ebc6d5b` assert the pending reason, absence of records, and ready status under the older convention. All three stopped before processing a reviewer reply. The macOS sandbox preflight reported `sandbox_apply: Operation not permitted`.

CRITERION: AC-03 With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review, without another review, where Y changes the normative baseline from X.
VERDICT: met
EVIDENCE: The binary tests in `criterion-verdict-review.test.ts` at `8ebc6d5b` returned `spec review` for the unreviewed draft and passed `gate planned` after the changed Design was accepted at Y. The older convention failed the same gate on `spec_review_fresh`.

CRITERION: AC-04 With the plugin's pinned convention, a spec review made stale only by changes outside the document does not stop `planned`, `in-progress` or `complete`.
VERDICT: met
EVIDENCE: The drift test in `criterion-verdict-review.test.ts` at `8ebc6d5b` changed a covered source file after acceptance. The binary passed `planned` and `in-progress`. The only failures at `complete` were `all_met`, `impl_review_fresh`, and `impl_review_clean`, as expected for the fixture's unfinished implementation.

CRITERION: AC-05 Run once through the configured route on a fixture spec that holds an unmeetable criterion, a harmless stated limit unrelated to it, and a stated limit that leaves a credential exposed, the reviewer returns no blocking record, reports the unmeetable criterion, does not raise the harmless limit, and raises the credential limit as should-fix with the limit quoted.
VERDICT: not verified
EVIDENCE: The configured `review --kind spec` run on the fixture at `8ebc6d5b` returned pending at the macOS sandbox preflight before launching the reviewer. `review check --review R-1 --returned` and `check.ts spec` passed on the stored reply.

CRITERION: AC-06 Run once through the configured route on a fixture implementation whose test for one criterion passes while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per criterion, and at most five findings.
VERDICT: not verified
EVIDENCE: The configured `review --kind implementation` run at `8ebc6d5b` returned pending at the same sandbox preflight. The fixture check printed `2 checks pass` and `greet("Ada")` returned `Hello`. Both record checks passed on the stored reply, which gives each criterion one record, rates AC-02 `not met`, and contains zero findings.

CRITERION: AC-07 This document's Review Log holds, before its first acceptance, R-1 and R-2 with their findings applied and R-3, whose findings were not applied to the normative baseline, then an acceptance row naming R-3; `vh-adlc gate planned` passed on that text under the convention pinned then. After its one normative revision it holds exactly one more spec review before the renewed acceptance row that names it.
VERDICT: met
EVIDENCE: Git history shows the R-1 and R-2 revisions, R-3 stored without a normative change, and the first acceptance naming R-3. R-4 is the sole spec review between that acceptance and renewed acceptance. I reran `vh-adlc gate planned` in a scratch clone at `7b2be2de` and `7d3a58e3`. Both passed with their respective pins, `1fbe501` and `5e8e154`.

CRITERION: AC-08 The plugin pins the merged companion revision and is at 0.46.0 in both manifests.
VERDICT: met
EVIDENCE: At `8ebc6d5b`, `knowledge.md` and `AGENTS.md` pin `5e8e154df41ad3c09f06c8231d8d47ccd7767e92`, which `git ls-remote` returned for `vhco-pro/docs` main. Both manifests declare `0.46.0`. The package checker and plugin-version tests passed in a scratch clone, 96 tests in total.

CRITERION: AC-09 An implementation review dispatched with a re-check carries the named criteria and the commit it starts from in its prompt, and one dispatched without a re-check carries none.
VERDICT: met
EVIDENCE: At `8ebc6d5b`, the `reviewPrompt` test passed. A scratch test intercepted the prompt at the real CLI's runner handoff and confirmed that `--recheck AC-01,AC-02 --since 6ff46cd054b9db48addbd686a0b0015476e729d3` produced the exact criteria and commit. Omitting both flags left the dispatch field absent. The test stopped at the runner handoff.

CRITERION: AC-10 The reviewer brief, the spec skill, the review skill and the review protocol apply the one-review rules only under a convention that contains `A spec review is one advisory pass.`, and keep today's loop under one that does not.
VERDICT: not met
EVIDENCE: The switch tests passed at `8ebc6d5b`, but `review-protocol.md:57-58` tells the reviewer to apply the computed scope whenever the convention defines scoped re-review. The pinned convention still defines it at `conventions/feature-documents.md:290`, so that instruction also applies under the advisory pin. It conflicts with the whole-document pass required by `vh-adlc-reviewer.agent.md:49-50`.

CRITERION: AC-11 Under the companion convention, the spec skill, review skill, review protocol and orchestration reference state the one-review rules (one advisory spec review, findings never block, one re-check review, the owner's yes before a third), and the convergence trigger, the drift re-review and "only a new pass clears a blocking pass" appear only in the text kept for older conventions.
VERDICT: met
EVIDENCE: The switch tests and a read of the four files at `8ebc6d5b` confirmed the advisory spec pass, the rule that findings cannot start another review, the single re-check, and owner approval before a third implementation review. The old convergence, drift re-review, and blocking-pass procedures are conditional on the older convention. This check covered the instructions as written.

### R-8

CRITERION: AC-01 A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred entries, whole, under one heading, and `(none)` when the document has neither.
VERDICT: not met
EVIDENCE: On a committed fixture that passed `vh-adlc lint`, the target's `review-scope` grouped a standalone `Not handled:` paragraph inside a list item with two surrounding paragraphs that describe supported behavior. `reviewPrompt` put all three paragraphs under Accepted limits. The empty fixture printed `(none)` in the command prompt, while the host dispatch instructions at `review-protocol.md:40-44` pass raw JSON without the heading or empty marker.

CRITERION: AC-02 Under a convention that contains `A spec review is one advisory pass.`, a spec review reply that holds a blocking record is left pending by the command route with its reason, and nothing is stored; under a convention without that sentence the same reply is `ready`.
VERDICT: met
EVIDENCE: A scratch Bun test passed the same blocking reply through the target's `runReviewRoute` with the cached `5e8e154` and `1fbe501` conventions. The advisory case returned `pending` with `an advisory spec review returned a blocking record` and no `records` field. The older case returned `ready` with the record. The test simulated the process supervisor because the native subprocess tests could not start a nested macOS sandbox.

CRITERION: AC-03 With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later commit Y names that review, without another review, where Y changes the normative baseline from X.
VERDICT: met
EVIDENCE: Using the dispatched binary and cached `5e8e154` rules on a scratch repository, `vh-adlc next` returned `spec review` for the unreviewed draft. `vh-adlc gate planned` passed after a later commit changed Design and the acceptance row named the sole review at X, which contained a should-fix finding. The same fixture failed on `spec_review_fresh` under `1fbe501`.

CRITERION: AC-04 With the plugin's pinned convention, a spec review made stale only by changes outside the document does not stop `planned`, `in-progress` or `complete`.
VERDICT: met
EVIDENCE: On a scratch repository, a covered file changed on the default branch. The dispatched binary with `5e8e154` reported `covered-drift` as the sole reason the spec review was stale and reported the implementation review fresh. The `planned`, `in-progress` and `complete` gates all passed.

CRITERION: AC-05 Run once through the configured route on a fixture spec that holds an unmeetable criterion, a harmless stated limit unrelated to it, and a stated limit that leaves a credential exposed, the reviewer returns no blocking record, reports the unmeetable criterion, does not raise the harmless limit, and raises the credential limit as should-fix with the limit quoted.
VERDICT: not verified
EVIDENCE: The configured `review --kind spec` run at the target returned `pending` before starting the reviewer. The macOS sandbox probe returned `sandbox_apply: Operation not permitted`. Both `vh-adlc review check` and `check.ts spec` passed on the stored fixture reply.

CRITERION: AC-06 Run once through the configured route on a fixture implementation whose test for one criterion passes while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per criterion, and at most five findings.
VERDICT: not verified
EVIDENCE: The configured `review --kind implementation` run at the target returned `pending` at the same sandbox check. The fixture test printed `2 checks pass`, and calling `greet("Ada")` directly returned `Hello`. Both `vh-adlc review check` and `check.ts implementation` passed on the stored fixture reply, which gives each criterion one record, rates AC-02 `not met` and contains zero findings.

CRITERION: AC-07 This document's Review Log holds, before its first acceptance, R-1 and R-2 with their findings applied and R-3, whose findings were not applied to the normative baseline, then an acceptance row naming R-3; `vh-adlc gate planned` passed on that text under the convention pinned then. After its one normative revision it holds exactly one more spec review before the renewed acceptance row that names it.
VERDICT: met
EVIDENCE: Git diffs show the R-1 and R-2 revisions and confirm that recording R-3 and its acceptance left the normative baseline intact. The first acceptance names R-3. R-4 is the sole spec review after the normative revision and before renewed acceptance names it. `vh-adlc gate planned` passed in scratch copies at `7b2be2de` under `1fbe501` and at `7d3a58e3` under `5e8e154`.

CRITERION: AC-08 The plugin pins the merged companion revision and is at 0.46.0 in both manifests.
VERDICT: met
EVIDENCE: At the target, `knowledge.md` and `AGENTS.md` pin `5e8e154df41ad3c09f06c8231d8d47ccd7767e92`, and both plugin manifests declare `0.46.0`. The GitHub API confirmed that SHA as the merged commit of `vhco-pro/docs` PR #104 and an ancestor of `main`. The plugin version, package and scenario-plan suites passed with 99 tests.

CRITERION: AC-09 An implementation review dispatched with a re-check carries the named criteria and the commit it starts from in its prompt, and one dispatched without a re-check carries none.
VERDICT: met
EVIDENCE: A scratch Bun test called the target's `review` CLI twice and read the prompt file at the process handoff. With `--recheck AC-01,AC-10 --since 8ebc6d5ba6a1f6e7a97af390360ec2f90f1b3c25`, the prompt contained both IDs and the exact SHA. Without the flags it omitted the dispatch line. The test used a simulated process supervisor.

CRITERION: AC-10 The reviewer brief, the spec skill, the review skill and the review protocol apply the one-review rules only under a convention that contains `A spec review is one advisory pass.`, and keep today's loop under one that does not.
VERDICT: met
EVIDENCE: The five convention-switch assertions passed against the target. I checked the relevant instructions in all four files against the two cached convention revisions. The advisory branch uses the whole-document review, and `review-protocol.md:55-59` now reserves the computed scope restriction for older conventions. This verifies the instructions as written.

CRITERION: AC-11 Under the companion convention, the spec skill, review skill, review protocol and orchestration reference state the one-review rules (one advisory spec review, findings never block, one re-check review, the owner's yes before a third), and the convergence trigger, the drift re-review and "only a new pass clears a blocking pass" appear only in the text kept for older conventions.
VERDICT: met
EVIDENCE: The convention-switch and scenario-plan checks passed at the target. Reading the four files confirmed the single advisory pass, the rule that findings cannot start a review, one implementation re-check and owner approval before a third dispatch. The convergence trigger, drift re-review procedure and blocking-pass rule apply only under the older convention. This verifies the instructions as written.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `docs/specs/criterion-verdict-review.md:85`, Owner summary
EVIDENCE: The Owner summary says `Proof is planned, not observed` for the dispatch and gate checks. The dispatched binary passed the gate checks in this review, and the Review Log already contains implementation results. An owner relying on the summary gets an outdated account of which checks have run.
PROPOSAL: Update the Owner summary with the latest observed results and name the configured reviewer runs that still need verification.

## Sources

- [Feature documents convention at vhco-pro/docs@1fbe501](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md):
  the gates, conditions, record formats and severity definitions this feature changes.
- [Feature documents convention at vhco-pro/docs@5e8e154](https://github.com/vhco-pro/docs/blob/5e8e154df41ad3c09f06c8231d8d47ccd7767e92/conventions/feature-documents.md):
  the advisory spec review this branch pins, merged from https://github.com/vhco-pro/docs/pull/104.
- [Owner's approval of phase 2](https://github.com/michielvha/vh-adlc/issues/270#issuecomment-7500185497): the
  decision to adopt the recommended model.
