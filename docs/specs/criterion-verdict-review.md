---
status: draft
status_description: "Being written; not yet reviewed."
issue: https://github.com/michielvha/vh-adlc/issues/270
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
  document's stated limits and Deferred entries as a list and does not raise them again. The author applies what it
  agrees with in one revision and reports every finding to the owner with what it did about it. The owner then
  accepts the revised commit. There is no second review, convergence trigger or drift re-review.
- An implementation review returns one verdict per criterion from checks it ran. Before writing `not verified` it
  judges whether the test that establishes a criterion would fail if the criterion broke; when it would not, the
  verdict is `untested`. It adds at most five advice findings, which never untick a criterion or start a review.
  Only a criterion that is not `met` leads to one more review, focused on that criterion and the fix. A third
  implementation review needs the owner's yes.

The binary stays as it is. The shared convention in `vhco-pro/docs` changes in one companion PR: spec findings are
advice, and the gates no longer need a fresh spec review once the owner has accepted the current text. The plugin then
pins that revision and moves to 0.46.0.

The cost the owner accepted with the evaluation: the new model caught fewer hardening and test gaps (5 against 16).
The test-adequacy rule above is the planned answer to part of that, and it is untested. Q1 asks whether maintenance
reviews change too.

Proof is planned, not observed: unit tests for the dispatch and the command route, the binary's gate and next step on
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

Where the loop lives today:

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
- A command-route check that leaves a spec review pending when the reply holds a blocking record.
- The spec skill's review mode, the review skill, the review protocol and the orchestration reference, changed to
  match.
- One companion PR in `vhco-pro/docs` changing `conventions/feature-documents.md`, then the pin and version.
- The tests bound to the removed rules, changed or removed with the rules they test.

Out of scope:

- The binary. No condition changes; only the rules block that composes them does.
- Maintenance reviews, unless Q1 says otherwise.
- Filing advice findings as issues automatically. Filing keeps today's authority rules.
- Re-reviewing finished features under the new model.

## Design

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
raise any of them, in any form. An empty list prints `(none)`.

A reply that holds a `SEVERITY: blocking` record for a spec review is a reviewer error. The command route returns
`pending` with the reason `an advisory spec review returned a blocking record`, and stores nothing. A host dispatch
does the same by the skill's rule. The author may dispatch once more; a second such reply goes to the owner.

### Spec skill

Each draft gets at most one spec review before the owner accepts it. After the review, the author applies the
findings it agrees with in one revision commit Y, as one pass, walking the behaviors and named checks as today. It may
answer a finding with a stated limit or a Deferred entry as today. It does not request another review. The
owner-facing summary lists every finding with its disposition: applied, stated limit, deferred, or declined with a
one-line reason. The owner accepts Y; the acceptance row names the review at X and carries commit Y. The owner may ask
for one more review at Y; that is the owner's call, never the skill's.

A normative revision of a `planned` or `in-progress` document goes back to `draft` as today and gets at most one new
review, scoped to the diff by `review-scope`, before renewed acceptance. Removed: the convergence trigger and its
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
in its report as follow-up candidates. When a criterion is not `met` and the author fixes it, one more review runs; its
dispatch names the criteria to re-examine and the fix's commits, and it still returns every record. A third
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

The plugin pins the companion merge revision in `knowledge.md` and `AGENTS.md`, and moves to 0.46.0 in both manifests
and both catalogs, in the feature PR. The owner merges the companion PR first; the pin cannot name an unmerged
revision.

A document whose latest spec review holds blocking records, under the old rules, keeps them. Under the new pin
`spec_review_clean` fails, so `next` names `spec review` and the next pass is advisory. An accepted document keeps its
acceptance while its baseline is unchanged. Rolling back the plugin restores the old pin and the old loop; documents
accepted under the new model then need a clean old-style review only if their baseline changes.

No step adds state, runs concurrently or crosses a new boundary. The command route's new check runs in the existing
process after the reply arrives.

## Acceptance Criteria

- [ ] AC-01: A spec review dispatched through either route carries the reviewed commit's stated limits and Deferred
      entries, whole, under one heading, and `(none)` when the document has neither.
- [ ] AC-02: A spec review reply that holds a blocking record is left pending by the command route with its reason,
      and nothing is stored.
- [ ] AC-03: With the plugin's pinned convention, a draft with no spec review gets `spec review` as its next step, and
      a draft whose one spec review at X holds should-fix findings moves to `planned` once an acceptance row at a later
      commit Y names that review, without another review.
- [ ] AC-04: With the plugin's pinned convention, a spec review made stale only by changes outside the document does
      not stop `planned`, `in-progress` or `complete`.
- [ ] AC-05: Run once through the configured route on a fixture spec that holds a stated limit and an unmeetable
      criterion, the reviewer returns no blocking record, reports the unmeetable criterion, and does not raise the
      stated limit.
- [ ] AC-06: Run once through the configured route on a fixture implementation whose test for one criterion passes
      while that criterion fails, the reviewer returns that criterion as `untested` or `not met`, one record per
      criterion, and at most five findings.
- [ ] AC-07: This document's Review Log holds exactly one spec review before its acceptance row, the acceptance row
      names it at a later commit, and `vh-adlc gate planned` passed on that text.
- [ ] AC-08: The plugin pins the merged companion revision and is at 0.46.0 in both manifests and both catalogs.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/review-scope.test.ts`: fixture documents with a two-line `Not handled:` paragraph, a list-item limit, a Deferred section and neither; `review-scope` JSON and the command-route prompt from `reviewPrompt` hold each limit whole and `(none)` for the empty case. Fails on today's code, which has no `limits`. |
| AC-02 | `tests/vh-adlc/loop/review-route.test.ts`: a fake reviewer command replying with one `SEVERITY: blocking` spec record gives `pending` with the reason; the same reply for an implementation review stays `ready`. |
| AC-03 | A binary test against the companion convention (`VH_ADLC_CONVENTION_DOCS` seam of `tests/vh-adlc/proportional-review.test.ts`, then the pinned revision): `vh-adlc next` on a draft with no review prints `spec review`; `vh-adlc gate planned` passes on a draft with R-1 at X holding should-fix records and an acceptance row at Y naming R-1. |
| AC-04 | The same binary test: a covered file outside the document changes on the default branch after acceptance; `gate planned` and `gate in-progress` still pass, and `gate complete` fails only on its implementation conditions. |
| AC-05 | One recorded run of `bun scripts/loop/cli.ts review --kind spec` on a fixture spec committed under `tests/vh-adlc/evidence/criterion-verdict-review/`; pass when `review check` accepts the records, no record is blocking, one finding names the planted criterion and none names the stated limit's case. Records stored there. |
| AC-06 | One recorded run of `--kind implementation` on a fixture implementation with a planted test that never reaches the changed code; pass when the planted criterion is `untested` or `not met`, every criterion has one record and there are at most five findings. Records stored there. |
| AC-07 | Read this document's Review Log at the acceptance commit; run `vh-adlc gate planned` on it and keep its line in the acceptance commit message. |
| AC-08 | `tests/vh-adlc/loop/plugin-version.test.ts` and the existing pin checks pass; `knowledge.md` names the companion merge commit, which `git ls-remote` or `gh api` shows on `vhco-pro/docs` main. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: Should maintenance reviews also move to the verdict model in this feature?

**Recommendation:** A. Keep maintenance reviews as they are; the evaluation's one maintenance comparison favoured
today's brief, which caught both defects at `53c8f57f` where the verdict brief caught neither.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Features only** | A smaller change; maintenance keeps the brief that did better on its one test case | Maintenance loops stay open-ended; a later feature can change them |
| **B. Features and maintenance** | One review model everywhere | `references/maintenance-review.md` and its record rules change too, on the weakest evidence |

**Why this is yours:** the evaluation's recommendation did not separate the two, and it changes which work the new
model covers.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Feature documents convention at vhco-pro/docs@1fbe501](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md):
  the gates, conditions, record formats and severity definitions this feature changes.
- [Owner's approval of phase 2](https://github.com/michielvha/vh-adlc/issues/270#issuecomment-7500185497): the
  decision to adopt the recommended model.
