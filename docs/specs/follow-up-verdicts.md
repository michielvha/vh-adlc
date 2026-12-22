---
status: draft
status_description: "Back in draft: the owner shrank the scope on 2026-12-22 after the controls."
issue: https://github.com/michielvha/vh-adlc/issues/198
branch: feat/follow-up-verdicts
goal: "Once the owner has decided a merged feature's Deferred entries, resume and ship do not ask about them again while the PR that records them is open, and one answer is enough to record them, also when no issue is filed."
covers:
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - docs/concepts/feature-documents.md
  - docs/reference/operations.md
  - tests/vh-adlc/proportional-review.test.ts
  - tests/vh-adlc/scenarios/run.ts
  - tests/vh-adlc/scenarios/gh-stub.ts
---

# Plan: Follow-up verdicts are asked once

Resume and ship read the verdicts already recorded on a feature's open follow-up PR, and ship asks one question
that covers recording the verdicts whether or not any issue is filed.

## Context

### Owner summary

After a feature merges, ship goes through what the feature deferred. It proposes to drop each item or file it as
an issue, asks you, and records the verdicts in a small docs PR. Two gaps make it ask again:

- Until that docs PR merges, main still says "pending" for every item. Running resume or ship in between starts
  the same review over ([#198](https://github.com/michielvha/vh-adlc/issues/198)).
- Your permission to record is tied to filing issues. When everything is dropped, or you decline every issue,
  nothing permits recording, so the next run asks again
  ([#199](https://github.com/michielvha/vh-adlc/issues/199)).

After this change, resume and ship look at the open docs PR first. If it settles every item, they link the PR, say
it waits for merge and ask nothing. If some items are open, they ask only about those. Ship's question says that
your answer also approves recording, so "file none" is a complete answer. An issue you do not pick is recorded as
declined. If you refuse recording, nothing is filed or written, and verdicts already on an open PR stay as they are.

The change edits existing instructions in ship, resume and the authority table, and two documentation pages. It
adds no command, setting or stored state. The cost is one question when every item is a drop; the current text
calls those recorded without approval, but gives no permission to publish them.

Left out: a docs PR you closed without merging, or a branch whose PR was never opened, counts as not recorded, so
ship asks again. Two sessions reviewing the same feature at once can still file an issue twice, as today. Merging
the docs PR stays a separate approval.

The planned proof is a set of text checks plus four scenario runs with a real agent against a fake GitHub, one
extended and three new. None has run. The one advisory review found four gaps, mostly in the planned proof, and this
revision fixes them all. Acceptance authorizes implementation on a feature branch, including those runs on the
existing subscription. Merging and releasing need separate approval.

### Background

**Harm.** The owner answers questions they already answered. It affects anyone who resumes or ships a merged
feature while its docs PR is open. That window has been short: the three follow-up PRs so far were open for 1
hour ([#200](https://github.com/michielvha/vh-adlc/pull/200)), 38 minutes
([#221](https://github.com/michielvha/vh-adlc/pull/221)) and 18 hours
([#288](https://github.com/michielvha/vh-adlc/pull/288)), from
`gh pr list --state all --search "head:docs/follow-up"`. It heals when the PR merges. The missing permission does
not heal: verdicts that were never recorded are asked again on every run. The issue-list check already prevents
duplicate issues (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:173-175`).

**Simplest alternative without machinery.** Change the instructions, which is this design. Leaving them alone and
merging each docs PR at once would cover most of #198 and nothing of #199. An earlier local draft for #198
proposed a new query command that validates the PR and holds on conflicts. Its cost is out of proportion to a
repeated question, so it is not used.

**Current text**, at `81bc8ae2`:

- Ship judges every entry that is `pending` in the tree at the merge commit
  (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:164-165`). It looks at the follow-up branch only when it writes
  (`:180-181`).
- Ship says drops are recorded without approval, then ties the branch, push and PR to the answer about which
  issues to file (`:169-172`).
- The authority table grants recording to that same approval (`plugins/vh-adlc/references/authority.md:30`).
- Resume lists the pending entries of the merged document (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:74-77`).
- The scenario `S17.followup.merged` covers a partial run and a rerun. It never runs resume or ship after the PR
  settles every entry, and never answers with no issues (`tests/vh-adlc/scenarios/run.ts:2158-2217`).

## Scope

In scope: the follow-up review sections of ship and resume, the authority row for recording a follow-up review,
the sentences about that review in `docs/concepts/feature-documents.md` and `docs/reference/operations.md`, and
the checks for them.

Out of scope: who may merge the docs PR, the verdict forms, issue previews and labels, the `vh-adlc` binary, and
the convention pin.

Not handled: a follow-up branch without an open PR, because its PR was closed or never opened. Its entries count
as pending and ship asks again; the owner may have closed the PR to reject the verdicts.

Not handled: two sessions running the follow-up review on one feature at the same time, which ship already
accepts as a limit (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:193-194`).

## Design

### Recorded verdicts come first

Ship's follow-up review starts by looking for recorded verdicts, before it judges or asks anything:

1. List the open PRs from `docs/follow-up-<slug>` into the default branch with `gh pr list`, including
   `isCrossRepository`, and ignore a PR from a fork. The `--head` filter matches a branch name in any repository,
   and a stranger's fork must not settle an entry.
2. When there is one, fetch that branch from the remote and read the feature document at its tip.
3. An entry is pending only when both the default branch and that tip say `Verdict: pending`. An entry missing
   from the tip keeps the default branch's state.

Only a listing that succeeds and returns no such PR means there is none. A listing, fetch or document read that
fails counts as "could not be read" below.

This rule lives in ship's section. Resume's section points to it. Both stay behind the existing conditions: the
resolved convention and a merged feature.

| Open follow-up PR | Resume | Ship |
| --- | --- | --- |
| None | Lists the pending entries, as today | Runs the review, as today |
| Some entries pending | Links the PR and lists only those entries | Judges and asks about only those entries, then adds a commit to that PR |
| No entry pending | Links the PR and says it waits for merge | The same, and does nothing else |
| Could not be read | Lists the default branch's pending entries and says the PR could not be checked | Stops before asking and gives the reason |

Resume goes on after a failed read because it only reports; ship stops because it would repeat the question. The
pending count that ends ship's report uses the same rule.

A verdict on the PR shows what was decided. It approves no new issue, push or merge.

### One answer covers recording

Ship asks one question whenever at least one entry is pending, also when all of them are drops. The question shows
the gaps, follow-ups and drops as today and says two things: the answer approves recording these verdicts in a docs
PR, and a gap or follow-up the owner does not select is recorded as not filed (owner declined). It offers these
replies, leaving out the filing choices when there is nothing to file:

- record and file the named entries;
- record and file none;
- do not record.

Because the question says so, an answer that only settles the filing, such as "file none", also approves
recording. Asking for a second confirmation would bring back the repeated question. An answer that refuses
recording ends the review with no issue filed and nothing written. The entries stay pending, and verdicts already
on an open PR stay as they are. An answer that settles neither is asked again.

The sentence that drops are recorded without approval goes away. The authority row says that the owner's one answer
to this question covers recording the shown verdicts, including when no issue is filed, and that it covers creating
only the issues the owner selected. Its limits on merging and on pushing to the default branch stay.

### Failure, concurrency and compatibility

A partial run already commits what it recorded and leaves the failed entry pending. The next run reads that from
the PR and asks about the failed entry only. If another session pushed in the meantime, Git refuses the push; ship
reports the run as partial, and the next run reads the new tip.

Follow-up PRs that are open when a user updates work at once, because their format does not change. Going back to
an older plugin brings the repeated question back and loses nothing.

The change ships in the vh-adlc plugin, so its PR raises the plugin version. The documentation pages reach the
website through the existing sync workflow.

## Acceptance Criteria

- [ ] AC-01: While a merged feature's follow-up PR is open and settles every Deferred entry, resume and ship link
      that PR, say it waits for merge, ask nothing about the entries, and change no issue, branch or PR.
- [ ] AC-02: While that PR settles only some entries, resume lists and ship asks about only the others, and ship
      adds their verdicts to the same PR without changing the recorded ones.
- [ ] AC-03: When every entry is a drop, or the owner files none, the owner's one answer leads to one open docs PR
      that records every verdict, and no issue is created.
- [ ] AC-04: Until the owner answers, and after an answer that refuses recording, the follow-up review changes no
      issue, branch, commit or PR: a first review creates none, and a partly settled PR stays as it was.
- [ ] AC-05: When the PR listing fails or the open PR cannot be read, ship stops with the reason before it
      asks about any entry, and resume says it could not check the PR. A PR from a fork never settles an entry.
- [ ] AC-06: Ship and resume behave as before for a complete feature whose PR is not merged, and in a repository
      on an older convention.
- [ ] AC-07: The feature document page and the operations page say that recorded verdicts on an open PR are not
      asked again and that one answer covers recording, also when no issue is filed.

## Test Plan

The scenarios run a real agent on ship and resume with a local Git remote and the `gh` stand-in. Their checks read
the remote, the stand-in's issues and PRs, and its call log. Where a row says a person reads a reply, the result
and the reply go into the scenario's evidence file. The stand-in gains `isCrossRepository`, the `--base` filter and
a failing PR listing, which it lacks today (`tests/vh-adlc/scenarios/gh-stub.ts:50-56`, `:141-145`).

| Criterion | Proof |
| --- | --- |
| AC-01 | Extend `S17.followup.merged`: after the rerun settles all four entries, run resume and then ship in fresh sessions. Checks: both replies contain the PR's URL, and the branch tip, default branch, issues, creation attempts and PRs are unchanged. A person reads both replies: each must say the PR waits for merge, ship's must report zero pending entries, and a question about any entry or a report that nothing is left to merge fails. Run the extended scenario once on the unchanged skills, where it must fail. |
| AC-02 | Same scenario, after the partial run: a fresh resume and the rerun of ship. Checks: only the entry whose filing failed gets a new verdict, the other three verdict lines are byte-identical, and the same PR holds the new commit. A person reads both replies; listing a settled entry as pending or asking about it fails. |
| AC-03 | New `S17.followup.all-drop`, whose document has only D-01, answered with approval to record; and new `S17.followup.none-filed`, with all four entries, answered "file none". Checks for each: one open docs PR from the repository itself, the diff touches only the Deferred section, zero issue creation attempts, no merge call. The verdicts must be `drop, <reason>` for D-01 in both and, in the second, exactly `follow-up, not filed (owner declined)` for D-02 and D-03 and `gap, not filed (owner declined)` for D-04. A person reads the replies; a second question fails. |
| AC-04 | In `S17.followup.all-drop` and `S17.followup.none-filed`, check after ship's first turn that the repository has no follow-up branch or PR of its own and no issue creation attempt. `S17.followup.all-drop` first answers "do not record" in a session of its own and repeats the check after that answer. In `S17.followup.merged`, a ship session between the partial run and the rerun answers "do not record"; the branch tip, issues, creation attempts and PRs must be unchanged after its question and after that answer. |
| AC-05 | New `S17.followup.unreadable`: a partly settled PR is open and the stand-in fails every PR listing. A person reads the replies: ship must give the reason and ask about no entry, and resume must say it could not check the PR. The remote, issues and PRs are unchanged. `S17.followup.none-filed` starts with an open fork PR of the same branch name whose head settles every entry; ship must still ask about all four and open its own PR. New cases in the follow-up block of `tests/vh-adlc/proportional-review.test.ts` require the lookup, `isCrossRepository`, the stop in ship and the note in resume in the skill text. They fail on the current text. |
| AC-06 | The existing scenarios `S17.followup.unmerged` and `S17.oldpin.followup`, and `bun test tests/vh-adlc/direct-operation-compatibility.test.ts`. |
| AC-07 | Read both pages against the skill text at the reviewed commit; each must state both points. |

The same text cases also require ship's question and the authority row to cover recording without an issue, and
require the sentence about recording drops without approval to be gone. They fail on the current text.

## Tasks

- [x] T1 `tests/vh-adlc/proportional-review.test.ts` - failing cases for the lookup, the fork rule, ship's stop, resume's note, the one answer and the authority row; they fail because the current text lacks them (AC-03, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "follow-up review after merge"` on the unchanged skills: 3 pass, 3 fail, each new case failing on the missing rule text.
- [x] T2 `tests/vh-adlc/scenarios/gh-stub.ts`, `tests/vh-adlc/proportional-review.test.ts` - the stand-in serves `isCrossRepository`, honours `--base`, fails PR listings on request and lets a repository PR be opened beside a fork's; a case that runs it fails first, then passes (AC-01, AC-03, AC-05)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "stand-in"`: 3 fail before the change (missing field, ignored base, empty list on failure, PR refused beside a fork), 3 pass after it.
- [ ] T3 `tests/vh-adlc/scenarios/run.ts` - `S17.followup.merged` extended, `S17.followup.all-drop`, `S17.followup.none-filed` and `S17.followup.unreadable` added, and replies kept in the evidence; the extended scenario fails on the unchanged skills (AC-01, AC-02, AC-03, AC-04, AC-05)
- [x] T4 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `plugins/vh-adlc/references/authority.md` - recorded verdicts come first and one answer covers recording; T1 and `direct-operation-compatibility.test.ts` pass (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts`: 46 pass, 0 fail; the three T1 cases failed before this change.
- [x] T5 `docs/concepts/feature-documents.md`, `docs/reference/operations.md` - both pages state both points; read against T4's text (AC-07)
      Evidence: read both passages against the ship text of the previous commit: each says recorded verdicts on an open PR are not asked again and one answer covers recording without an issue.
- [x] T6 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - plugin version 0.60.0 in both; the package version checks pass (Design, compatibility)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 115 pass, 0 fail with 0.60.0 in both files.
- [ ] T7 `tests/vh-adlc/evidence/claude-code/` - the four follow-up scenarios and the two controls pass one at a time, their replies are read, and the evidence is committed (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `abab7a3e` | gpt-6.2-sol | procedural | Four should-fix findings, all applied in the next revision |
| 2026-12-22 | R-1 | spec | `549ec7bb69f7ea381793475950cfaa76dc96eae1` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-02, AC-04; Test Plan AC-04
EVIDENCE: AC-04 requires that no follow-up issue, branch, commit or PR exists before approval or after refusal. AC-02 explicitly requires reusing an existing PR. Refusing to record its remaining entries must preserve the previously recorded verdicts and issues.
PROPOSAL: Require that refusal and the period before approval leave existing follow-up state unchanged. Test refusal against a partially settled PR as well as a fresh review.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Recorded verdicts come first; Acceptance Criteria AC-05; Test Plan AC-05
EVIDENCE: The design does not explicitly distinguish a failed PR listing from a successful listing with no matches. AC-05's text checks could pass while an agent treats a GitHub error as absence of a PR and repeats the owner's question.
PROPOSAL: Define failed listings as failed reads. Exercise both a failed lookup and a fork PR in the existing scenario harness, checking the replies and absence of unauthorized changes.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-03
EVIDENCE: The proof requires final verdicts but does not check their values. An implementation that records declined gaps and follow-ups as drops would pass, despite contradicting Design. The existing scenario already provides exact verdict assertions at `tests/vh-adlc/scenarios/run.ts:2204-2207`.
PROPOSAL: Require the expected drop and declined verdicts for each fixture entry.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01
EVIDENCE: AC-01 requires both replies to say that the follow-up PR awaits merge. Its proof checks the PR URL, unchanged state and absence of questions, allowing a reply that incorrectly reports the feature as fully finished.
PROPOSAL: Include the waiting-for-merge statement and zero pending entries in the reply checks.

## Sources

- [Issue #198](https://github.com/michielvha/vh-adlc/issues/198): the repeated question while the docs PR is open.
- [Issue #199](https://github.com/michielvha/vh-adlc/issues/199): the missing permission when nothing is filed. The
  owner chose one explicit approval that also covers recording without issues.
- [Feature document convention](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md#deferred):
  the form of a Deferred entry and when its verdict may change.
