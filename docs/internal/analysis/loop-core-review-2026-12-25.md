---
title: Review of the loop's core before a simpler model implements with it
type: analysis
issue: null
---

# Analysis: will the gates, the review route and the operation instructions hold with a simpler model?

Read and run on 2026-12-25 against `85c9d76f` (origin/main), plugin 0.60.9, Go 1.27, conventions
`vhco-pro/docs@6be2e061`. The question: in the parts everything else rests on, where is a decision wrong,
where do two rules disagree, where does a step need judgment the text does not give, and where does a check
cost more than it proves?

Read in full: `internal/gate`, `internal/fresh`, `internal/doc` (parser, baseline, covers), `internal/rules`,
`internal/next`, `internal/review`; `plugins/vh-adlc/scripts/loop/review-route.ts` from the reply parser to the
end; `references/review-protocol.md`; the reviewer agent; the spec, tasks, implement, review and ship skills;
`references/loop.md`; and `references/orchestrate.md` from Decision boundary to Plugin upgrades.
`references/authority.md` was read to its Contract-verified merge section and `references/loop-settings.md`
only where a skill pointed into it.

Each finding says how it was confirmed. Style is left out. The 17 findings of the
[loop gate correctness review](loop-gate-correctness.md) are not repeated; five of them still wait for
[strict gate rules](../../specs/strict-gate-rules.md).

Two findings that let a change pass a gate were confirmed by running and reported privately. They are not
described here.

## Summary

The binary's decisions are sound where they were read; what is wrong there is known and has a fix under way.
The risk for a simpler model sits in the instructions:

| Rank | Finding | Kind | Confirmed by |
| ---: | --- | --- | --- |
| 1 | A `complete` document has no way back when its pull request needs a change | Missing rule | Reading the rules block and the ship skill |
| 2 | The common path is written as an exception to the uncommon one | Judgment the text does not give | Reading, word counts |
| 3 | A pending review has no retry rule, and a usage stop looks like any other failure | Missing rule | Reading; three failed attempts in a row in [#378](https://github.com/michielvha/vh-adlc/issues/378) |
| 4 | Two suspension rules disagree, and the stricter one costs the most usage | Contradiction | Reading; the trial in [#252](https://github.com/michielvha/vh-adlc/issues/252) |
| 5 | A workstream ledger has no size rule; the live one is 218 KB | Cost above proof | Measured |
| 6 | A quarter of the reviewer's instructions and a quarter of the spec skill serve a convention nobody pins | Cost above proof | Word counts, pins |
| 7 | Two operations set `complete`, and one of them runs a gate that cannot pass | Contradiction | Reading the rules block |
| 8 | The command-route paragraph tells the caller 610 words it cannot act on | Cost above proof | Word count |
| 9 | Documentation impact is assessed per task and again at ship | Cost above proof | Reading; not measured |
| 10 | Spec-review drift can miss a submodule change | Wrong decision, no gate reads it | Reading |

## Findings

### 1. A `complete` document has no way back

The ship skill sets `complete` in "Make the feature shippable", before the push, the pull request and CI
(`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, step 3 of that section). The rules block allows two moves
from `complete`: `archived` and `superseded`. So when CI fails on the pull request, or the owner asks for a
change before merging, the fix lands on a document that says the feature is complete.

Nothing says what to do then. The review skill would untick a criterion on a complete document. The implement
skill enters only `planned` and `in-progress` documents. `gate complete` can run as a re-check and would fail
on a stale review, but no operation is told to run it, and `next` answers `none` for a complete document.

A simpler model will improvise here: set the status back by hand, which the gate refuses, or leave a complete
document whose gate fails.

Fix, one commit in the ship skill: after `complete`, any later commit on the branch re-runs `fresh` and
`gate complete` as a re-check; while that fails, the report opens with a line that says the document is
complete and its gate fails, names the failing conditions, and the next step is the review or the fix, never
a status edit. [landed-feature-completion](../../specs/landed-feature-completion.md) is the place to decide
whether `complete` should move to after the merge instead; it already has that case in scope.

### 2. The common path is written as an exception

Each of the five skills opens with a "Loop routes" section. In implement and ship that section is one
paragraph of 385 and 399 words. Inside it are four sentences that replace numbered steps further down:
"these instructions replace Enter steps 1 and 6", "these instructions also replace Finish", "these
instructions replace Verify", "`cli.ts skip` replaces the documentation-only skip-marker rule in Deliver".
Each applies "with declared verification rungs" or "when loop settings exist".

Both known adopters have loop settings. So the steps a reader meets as the procedure (Enter 1 and 6, Finish,
Verify, the skip rule) are the ones that do not apply, and the ones that do apply are clauses in a paragraph
read 60 lines earlier. A model has to hold the replacement in mind and apply it when it reaches the step.

Fix: at each replaced step, write both cases where the step stands, the loop-settings case first, and cut the
replacement sentences from the opening paragraph. No rule changes. This is the cheapest change in this
document and the one most likely to prevent a wrong action.

The same 115 words about `context`, `plugin.stale` and `plugin.binary_warning` are repeated in all five
skills. They belong in `references/loop.md`, step 2, which every skill already follows.

### 3. A pending review has no retry rule

`references/review-protocol.md` says what a `pending` outcome is and that nothing is stored. It says once, for
one reason, that "the same review can be run again". The review skill says to report the pending handoff and
stop. Neither says how often to retry, for which reasons a retry can help, or what a usage limit looks like.

The route returns about twenty different pending reasons (`runReviewRoute`). Some are worth one retry (the
metadata changed, a file changed during the link check, the reviewer read nothing). Some never are (no
process boundary on this host, a scratch entry opens a protected path, the model does not match). A reviewer
CLI that stops on a usage limit comes back as "the reviewer command failed with exit N", the same as a crash.
In [#378](https://github.com/michielvha/vh-adlc/issues/378) sessions retried three and four times; each
attempt is a full reviewer run.

Fix: a table in the review protocol with three columns, the reason's opening words, retry or not, and how
often (once). A failed command whose reply names a usage or rate limit is never retried in the session: it is
reported with the time the limit resets when the reply gives one. A second pending outcome of any kind goes
to the owner. The route can carry this as a `retry: true|false` field so the caller does not match prose;
that is a small code change with one test per reason.

### 4. Two suspension rules disagree

`references/orchestrate.md`, Suspending, says a sub-session is suspended after it had no runnable work at two
status passes in a row or for 24 hours, and that waiting on an owner answer counts toward that. Twelve lines
later it says an owner question suspends its sub-session and no session stays open for it. Under Plugin
upgrades a stale session is suspended at once.

For an owner question the two readings differ by up to four hours. They also differ in cost. A suspension
archives the session, and the fresh one reads the procedure, the conventions and the document again. The
resume trial in [#252](https://github.com/michielvha/vh-adlc/issues/252) found the handoff into a fresh
session cheaper than resuming for a long wait, and resuming the same chat cheaper for a short one. An owner
who answers within minutes makes the at-once rule the expensive one.

Fix: one sentence. An owner question follows the two-pass rule like every other wait, unless the owner has
said they are away. [orchestration-relay-and-stop-rules](../../specs/orchestration-relay-and-stop-rules.md)
touches the same section; fold it in there if its tasks have not started, otherwise one commit.

### 5. The workstream ledger has no size rule

The ledger is a tracking issue that the orchestrator edits at every status pass, at least every two hours.
The live one, [#179](https://github.com/michielvha/vh-adlc/issues/179), holds 218,399 bytes in 439 lines:
97 KB of queue, 53 KB of sub-session entries and 48 KB of open decisions. Reading it once costs roughly
55,000 tokens. The procedure names what the ledger holds and has no rule for what leaves it.
[Orchestration archive rules](../../specs/orchestration-archive-rules.md) cover sessions, not ledger text.

Fix: a rule in Status pass. An entry whose work finished moves to a dated archive comment at the pass that
records it, and the body keeps one line for it. A body above a stated size (20 KB is enough for thirty
running items at the brief's level of detail) is cut back before the pass ends.
[workstream-check](../../specs/workstream-check.md) reads the ledger by command; it should be given this
limit as an input it reports on.

### 6. Text for a convention nobody pins

The reviewer agent, the spec skill, the review skill, the review protocol and the orchestration procedure
each carry two modes, chosen by whether the resolved conventions page contains the sentence "A spec review is
one advisory pass." The page at this repository's pin and at the plugin's pin contains it, and the one other
adopter pins the same revision.

The older mode is 803 of the reviewer agent's 2,691 words and 1,141 of the spec skill's 4,395 (the section
"Review under an older convention" and "Drift re-reviews"). The live path points into it: advisory step 3
says to apply the model rules "as in step 3 of the older steps below", so a reader of the live path has to
read the dead one.

Fix: move the older-convention text to one reference file that is loaded only when the sentence is absent,
and write the three sentences the live path borrows where it uses them. A plugin release can then drop the
file once no supported pin lacks the sentence.

### 7. Two operations set `complete`

The implement skill's Finish says: when every task is checked, run `gate complete` and change the status on a
pass. The ship skill's Gate step says the same. With verification rungs declared, a clause in implement's
opening paragraph hands the completion stage to ship.

At the end of an implementation there is no implementation review yet, so `impl_review_fresh` and
`impl_review_clean` fail and the gate cannot pass. The call proves nothing that `next` does not already say.
Later, after a clean review, either operation may set the status, depending on which one the owner invokes.

Fix: implement's Finish runs `next` and reports it. Only ship runs `gate complete` and sets the status. One
commit, two skills, and it removes one of the four replacement sentences of finding 2.

### 8. The command-route paragraph

In `references/review-protocol.md`, Routes, the bullet for a `command` route is one paragraph of 610 words.
It describes what the route does inside: which pages it caches, what an export holds, how a stop line is
matched, how the read check counts lines. The caller acts on three things: the command to run, that `ready`
means store and check, and that `pending` means store nothing and report the reason.

The internals are true and belong in `references/loop-settings.md`, which already describes the boundary.
Left where they are, every spec and review run reads them, and the three sentences that matter are hard to
find. Fix: move, do not rewrite.

### 9. Documentation impact, per task and at ship

In a repository that declares documentation roots, the implement skill runs the documentation impact
assessment at every task before ticking it, and the ship skill runs it again over the shipment. For a
feature of twenty tasks that is twenty-one assessments of overlapping source.

This was not measured. It is listed because the per-task run can only find what the ship run finds again,
unless a task's documentation fix is wanted in that task's commit. If the usage measurement shows it is
large, the per-task run can shrink to the deterministic path listing with the model's reading left to ship.

### 10. Spec-review drift can miss a submodule change

In `internal/fresh/fresh.go`, `state` adds `--ignore-submodules=none` to its diff only for an implementation
review (`if base == ""`). The spec-review diff, which measures covered changes on the default branch, runs
without it, so `diff.ignoreSubmodules` on the host or `ignore = all` in `.gitmodules` hides a covered
submodule pointer that moved. This is the binary's side of
[#461](https://github.com/michielvha/vh-adlc/issues/461).

No gate in the pinned rules block reads `spec_review_fresh`, so today this changes only what `fresh` prints.
Fix it with #461: pass the flag on both diffs, with a test.

## Briefs

One commit each, test first. `P` stands for `plugins/vh-adlc`. Every change to `P` takes the next plugin
version in both manifests. A text test is a case in `tests/vh-adlc/check.test.ts`, or in the test file the
brief names, that reads the file and asserts the sentence; it fails before the edit.

| Finding | File | Change | Test |
| --- | --- | --- | --- |
| 1 | `P/skills/vh-adlc-ship/SKILL.md`, after the Gate step | Add: on a `complete` document, after any later commit on the branch, run `git fetch`, `vh-adlc fresh` and `vh-adlc gate complete` again. On `fail`, open the report with a line that starts `complete, gate failing`, name the conditions, and take the review or the fix as the next step. Never edit the status by hand. | Text test for the sentence and the report line. Scenario, if a session is at hand: a complete fixture gets one covered commit; the report carries the line. |
| 2 | `P/skills/vh-adlc-implement/SKILL.md`, `P/skills/vh-adlc-ship/SKILL.md` | At Enter steps 1 and 6, Finish, Verify and the skip rule in Deliver, write the loop-settings case first and the case without settings second, where the step stands. Delete the four "replace" sentences from Loop routes. Change no rule. | Text test: neither Loop routes section contains "replace"; each of the five steps names `cli.ts claim`, `cli.ts rungs` or `cli.ts skip` in its own text. Existing skill tests still pass. |
| 2, second part | `P/references/loop.md` step 2, all five skills | Move the sentences about `context`, `plugin.stale` and `plugin.binary_warning` to the loop reference once; each skill keeps one line that points there. | Text test: the `plugin.stale` sentence stands once under `P/references` and in no skill. |
| 3 | `P/scripts/loop/review-route.ts`, `P/scripts/loop/cli.ts`, `P/references/review-protocol.md`, `P/skills/vh-adlc-review/SKILL.md` | Every `pending` outcome carries `retry: true` or `false`. True for: Git metadata changed, a protected file changed during the link check, the clone could not be prepared, the reviewer read nothing, a rejected page claim, cleanup not confirmed. False for the rest. A failed command whose reply or stderr names a usage or rate limit gets `retry: false` and `limit: true`. Protocol and skill: retry once when `retry` is true; otherwise, and after a second pending outcome, report and stop. | `tests/vh-adlc/loop/review-route.test.ts`: one case per reason asserts the field; a stub reviewer that prints a rate-limit message and exits 1 gives `limit: true`. Text test for the rule. |
| 4 | `P/references/orchestrate.md`, Suspending | Replace the sentence that an owner question suspends its sub-session with: an owner question joins the batched questions at once, and its sub-session is suspended under the two-pass rule above. | `tests/vh-adlc/check.test.ts`, with its other orchestration sentences: the old sentence is gone and the new one stands once. Skip if [orchestration-relay-and-stop-rules](../../specs/orchestration-relay-and-stop-rules.md) has not started its tasks; add it there instead. |
| 5 | `P/references/orchestrate.md`, Status pass | Add: an entry whose work finished moves to a dated archive comment in the pass that records it, and the body keeps one line with the link. When the body is over 20,000 characters at the end of a pass, move finished entries and settled decisions until it is not. | Text test for both sentences. |
| 6 | `P/references/older-convention.md` (new), `P/agents/vh-adlc-reviewer.agent.md`, `P/skills/vh-adlc-spec/SKILL.md`, `P/skills/vh-adlc-review/SKILL.md`, `P/references/review-protocol.md`, `P/references/orchestrate.md` | Move the two older-convention sections of the reviewer, the spec skill's "Review under an older convention" and "Drift re-reviews", and the three single sentences elsewhere into the new file, unchanged. Each source keeps one line: when the conventions page lacks the advisory sentence, read that file. Write out in the advisory steps what they borrow from the older ones (the model rules of step 3). | Text test: the moved headings stand only in the new file; advisory step 3 no longer says "older steps". The scenario tests that pin an older page still pass. |
| 7 | `P/skills/vh-adlc-implement/SKILL.md`, Finish | Finish runs `vh-adlc next` and reports the step it names. Remove the `gate complete` run and the status change from implement; ship keeps both. | Text test: implement's Finish does not contain `gate complete`; ship's Gate step does. |
| 8 | `P/references/review-protocol.md`, `P/references/loop-settings.md` | Move the description of what the command route does inside (pages cached, export contents, stop-line matching, the read check) to loop settings under a heading "What the command route does". The protocol keeps the command, the meaning of `ready` and `pending`, and a link. | Text test: the `command` route bullet is under 150 words and links the new heading; the moved sentences stand once. |
| 9 | none yet | Measure first, with the usage measurement proposed in the [backlog pass](backlog-pass-2026-12-25.md). | None. |
| 10 | `internal/fresh/fresh.go`, `state` | Pass `--ignore-submodules=none` on the spec-review diff as on the implementation one. | `internal/fresh/fresh_test.go`: a covered submodule pointer moves on the default branch with `diff.ignoreSubmodules=all` set; the spec review is stale with `covered-drift`. |

Which of these would have cost the most this week, from what the issues and the ledger record:

1. **Finding 3.** Four features each lost three or four full reviewer runs to a pending outcome before one
   went through or the owner moved the review ([#378](https://github.com/michielvha/vh-adlc/issues/378)).
   That is the only finding with counted waste.
2. **Finding 5.** The orchestrator of [#179](https://github.com/michielvha/vh-adlc/issues/179) read or
   rewrote a body of over 200 KB at every status pass, for as long as the workstream ran.
3. **Finding 2.** Not counted anywhere, but it is the one most likely to produce a wrong claim or a wrong
   completion once a simpler model follows the steps as numbered.

Findings 1 and 7 cost nothing until they happen and then cost an owner turn each.

## Checked and found sound

So that nobody repeats the reading:

- **Merge-aware freshness** (`internal/fresh/inherited.go`). A path counts as inherited only when HEAD equals
  the clean merge of the reviewed commit and the default-branch commit HEAD contains. Conflicts, removed
  paths, shallow or partial clones, several merge bases and a reviewed commit already on the default branch
  all fall back to counting every change. Merge drivers and lazy fetches are switched off for the
  comparison.
- **Commit cells** (`ResolveCommit`). Only a hexadecimal ID that is no branch or tag name and resolves to one
  commit counts.
- **Acceptance** (`accepted`). The newest acceptance by review number decides, the review it names must be a
  clean spec review of committed work, and the accepted commit must exist and hold the current baseline.
- **Stored reviews**. A record that quotes a heading is detected as a possible cut, and both gates then
  refuse the review.
- **The reply parser** (`parseReply`). A reply is stored only when it opens with finding or criterion
  records or is the single no-findings line; a stop line inside records stays a record.

## Not reviewed

`references/loop-settings.md`, `references/lifecycle.md` and the reservation sections of
`references/authority.md` were not read in full. The TypeScript helpers behind `claim`, `rungs`, `skip` and
`merge-eligibility` were not read; the loop gate correctness review covered them on 2026-12-22.

## Sources

- [#252](https://github.com/michielvha/vh-adlc/issues/252), the session resume trial: the cost of a handoff
  against resuming, for finding 4.
- [#378](https://github.com/michielvha/vh-adlc/issues/378): repeated failed review attempts, for finding 3.
- [#179](https://github.com/michielvha/vh-adlc/issues/179): the ledger body, measured through the GitHub API
  on 2026-12-25, for finding 5.
