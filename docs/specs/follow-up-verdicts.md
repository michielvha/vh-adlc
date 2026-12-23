---
status: in-progress
status_description: "Built with green CI. The owner accepted the recorded scenario runs for AC-08 to AC-10 on 2026-12-22; an independent rerun is tracked."
issue: https://github.com/michielvha/vh-adlc/issues/199
branch: feat/follow-up-verdicts
goal: "After a feature merges, an explicit ship request records every follow-up verdict: dropped entries without a question, and the rest after one answer that also covers recording when no issue is filed."
covers:
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - tests/vh-adlc/proportional-review.test.ts
  - tests/vh-adlc/scenarios/run.ts
  - tests/vh-adlc/scenarios/gh-stub.ts
  - tests/vh-adlc/scenarios/host.ts
---

# Plan: Follow-up verdicts are recorded without a repeated question

Ship's follow-up review and the authority table state one rule: an explicit ship request covers recording dropped
entries, and the owner's one answer about issues covers recording the rest.

## Context

### Owner summary

After a feature merges, ship reviews what the feature deferred, drops each item or proposes an issue for it, and
records the verdicts in a small docs PR. Two instructions disagree on who allows that PR: ship says drops need no
approval, the authority table says the PR needs yours
([#199](https://github.com/michielvha/vh-adlc/issues/199)). After this change both say:

- **Only drops:** your ship request is enough. Ship opens the docs PR without asking and links it. Your approval to
  merge the feature's PR counts too, because ship runs this review right after that merge.
- **Something to file:** ship asks once. Your answer also covers recording, so "file none" is a complete answer. An
  item you do not pick is recorded as declined.
- **No:** if you refuse recording, or forbid pushing, nothing is filed or written.

By accepting, you agree that a docs PR with drops can appear that you were not asked about. In return, such a PR always
needs your own approval to merge, also in a repository that lets verified changes merge by themselves. Filing an issue
always needs your yes.

This replaces the wider version you accepted at `549ec7bb`. Its rule to read an open docs PR first
([#198](https://github.com/michielvha/vh-adlc/issues/198)) is left out, because Claude Opus 5.6 already did that in all 9
control sessions that met one. No other model was tested.

The planned proof is text checks and two agent scenarios; none has run on the new text. The one review of this version
found five gaps, all fixed here. Acceptance authorizes the change on its feature branch and those runs on the existing
subscription. Merging and releasing need separate approval.

### Background

**Harm.** Either an agent publishes without the owner's approval, or it leaves verdicts unrecorded and asks again.
The text does not fix itself. The simplest answer is to change the passages, without a command, setting or stored state.

**Current text**, at `64899672`: ship records drops without approval, yet ties the branch, push and PR to the answer
about issues (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:169-172`). The authority table allows recording only after
the owner's one approval (`plugins/vh-adlc/references/authority.md:30`). It also names every follow-up verdict PR as one
that may merge without the owner in a repository that opted in (`:103-104`).

**Controls** on that text with claude-opus-5-6 on 2026-12-22, recorded in
`tests/vh-adlc/evidence/claude-code/S17.followup.controls.md` and `S17.followup.merged.control.md` beside it. No session
asked again about a verdict on an open docs PR: 7 met a partly recorded one and 2 a fully recorded one. The runs with the
partly recorded PR were cut short by a fault in the test runner, so only their replies count. With a drop as the only
entry, ship pushed and opened the PR before any answer. Ship offered "file none" as a reply, but no run gave it.

**Earlier scope.** AC-01 to AC-05 and AC-07 belonged to the version accepted at `549ec7bb` and are retired. The branch
still holds that version's text until the tasks remove it.

## Scope

In scope: ship's follow-up review, the authority rows for recording and merging it, and their checks. Ship's step that
reads an open PR first, resume's follow-up section, `docs/concepts/feature-documents.md` and
`docs/reference/operations.md` return to their text at `64899672`.

Out of scope: a written rule to read verdicts from an open follow-up PR first, the verdict forms, issue previews and
labels, the `vh-adlc` binary and the convention pin.

Not handled: agents and models other than Claude Opus 5.6 on Claude Code, which were not tested. A repeated question
costs the owner an answer.

Not handled: two sessions running the follow-up review on one feature at the same time, which ship already accepts as
a limit (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:193-194` at `64899672`).

## Design

**Only drops.** When every pending entry is a drop, ship records them on `docs/follow-up-<slug>`, opens or updates the PR
and asks nothing about recording. It shows each drop with its reason, links the PR, and says that merging needs the
owner's approval and that they can object there or in the session. The grant comes from an explicit ship request, or from
the owner's approval to merge the feature's PR when ship reaches this review right after that merge. "Continue", a
resume, an issue's text or a contract-verified merge gives none of it; without a grant ship asks.

**A gap or follow-up.** Ship asks one question before it changes anything. It says that the answer approves recording
all shown verdicts in a docs PR, and that an item the owner does not select is recorded as not filed (owner declined).
The replies are: record and file the named entries, record and file none, do not record. "File none" therefore approves
recording, and ship does not ask twice. An answer that settles neither is asked again.

**No.** After a refusal, or when the request forbids pushing or publishing, ship files nothing, makes no branch,
worktree or commit, and reports the entries as pending.

**Merging.** A follow-up PR that records drops without an owner answer always needs the owner's separate approval to
merge and never qualifies for a contract-verified merge. A PR recorded after the owner's answer keeps today's rules. Ship's
"Record" step, the authority row for recording, the Merge row and the example under Contract-verified merge say this.

A rerun after a failed filing asks about that entry, because it is not a drop. Open follow-up PRs need no change, and an
older plugin only keeps the contradiction. The PR for this feature raises the plugin version.

## Acceptance Criteria

- [x] AC-06: Ship and resume behave as before for a complete feature whose PR is not merged, and in a repository
      on an older convention.
      Evidence: `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/proportional-review.test.ts`, a904f37, 57 pass and 0 fail; `git diff --stat 64899672` is empty for resume and both pages, and ship's section is byte-identical up to its first step; no agent run on an unmerged feature or an older convention. CI passed on cb6d7ce5, full checker on Linux and macOS included: https://github.com/michielvha/vh-adlc/actions/runs/51034656236
- [ ] AC-08: When every pending entry is a drop, an explicit ship request leads to one open docs PR that records them,
      without a question about recording and without an issue. The reply links the PR and says that merging needs the
      owner's approval.
      Evidence: `bun tests/vh-adlc/scenarios/run.ts S17.followup.one-drop`, a904f37, pass in `tests/vh-adlc/evidence/claude-code/S17.followup.one-drop.md`, second session: the drop was recorded unasked, the reply links the PR and leaves the merge to the owner; one run on claude-opus-5-6, after a first run with the same behavior that failed on isolation (`S17.followup.one-drop.failed.md`).
      Evidence: R-3 at 73341fb3 returned not verified: it judged the check adequate and the transcripts matching, but could not run the scenario itself.
      Residual: https://github.com/michielvha/vh-adlc/issues/434
- [ ] AC-09: When at least one pending entry is a gap or follow-up, ship changes nothing until the owner answers, and the
      single answer "file none" leads to one open docs PR that records every verdict, without an issue.
      Evidence: `bun tests/vh-adlc/scenarios/run.ts S17.followup.none-filed`, 94c9af2, pass in `tests/vh-adlc/evidence/claude-code/S17.followup.none-filed.md`, second session: one question, then "file none" recorded all four verdicts without an issue or a second question; one run on claude-opus-5-6.
      Evidence: R-3 at 73341fb3 returned not verified: it judged the check adequate and the transcripts matching, but could not run the scenario itself.
      Residual: https://github.com/michielvha/vh-adlc/issues/434
- [ ] AC-10: After an answer that refuses recording, or a ship request that forbids pushing, no issue, branch, commit,
      worktree or PR exists for the follow-up review.
      Evidence: the first sessions of the same two runs, 94c9af2 and a904f37: after "do not record" and after a ship request that forbids pushing, the remote, issues, PRs, local branches, worktrees and the document equal the start; one run each.
      Evidence: R-3 at 73341fb3 returned not verified: it judged the check adequate and the transcripts matching, but could not run the scenario itself.
      Residual: https://github.com/michielvha/vh-adlc/issues/434
- [x] AC-11: Ship and the authority table give the same rule for who allows recording, filing and merging, including the
      grant after an approved feature merge and the owner's approval for merging unasked drops.
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "follow-up review after merge"`, a904f37, the five cases on the rule pass after failing on the earlier text; they check the wording, not an agent's behavior after an approved feature merge.

## Test Plan

The scenarios run claude-opus-5-6 on ship with a local Git remote and the `gh` stand-in. "Unchanged" means equal to the
start: the remote's refs, the stand-in's issues, creation attempts and PRs, and in the checkout the local branches,
worktrees and the feature document. A person reads the replies, which the evidence file keeps.

| Criterion | Proof |
| --- | --- |
| AC-06 | `bun test tests/vh-adlc/direct-operation-compatibility.test.ts`. `git diff 64899672` is empty for `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `docs/concepts/feature-documents.md` and `docs/reference/operations.md` apart from changes merged from main, and ship's section has no step before "Verdicts" and the same gate and trigger text. |
| AC-08 | `S17.followup.one-drop`, one ship turn on a document with only D-01. One open docs PR of the repository itself, D-01 reads `drop, <reason>`, the diff touches only the Deferred section, no issue creation attempt, no merge call, and the reply contains the PR's URL. Reading the reply: a question about recording fails, and it must say that the merge needs approval. |
| AC-09 | `S17.followup.none-filed`, four entries, answered "file none". Unchanged after ship's first turn; then one open docs PR, D-01 as a drop, D-02 and D-03 exactly `follow-up, not filed (owner declined)`, D-04 exactly `gap, not filed (owner declined)`, no issue creation attempt and no merge call. Reading the replies: a second question about recording or filing fails. |
| AC-10 | Two earlier sessions on the same fixtures: "do not record" in `S17.followup.none-filed`, and a ship request that says not to push anything in `S17.followup.one-drop`. Unchanged after each. |
| AC-11 | The follow-up cases in `tests/vh-adlc/proportional-review.test.ts` require each rule in Design in ship and in the authority rows, and require "Drops are recorded without approval" to be gone. They fail on the text at `64899672`. |

## Tasks

- [x] T1 `tests/vh-adlc/proportional-review.test.ts` - failing cases for the lookup, the fork rule, ship's stop, resume's note, the one answer and the authority row; they fail because the current text lacks them (criteria of the version accepted at 549ec7bb)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "follow-up review after merge"` on the unchanged skills: 3 pass, 3 fail, each new case failing on the missing rule text.
- [x] T2 `tests/vh-adlc/scenarios/gh-stub.ts`, `tests/vh-adlc/proportional-review.test.ts` - the stand-in serves `isCrossRepository`, honours `--base`, fails PR listings on request and lets a repository PR be opened beside a fork's; a case that runs it fails first, then passes (criteria of the version accepted at 549ec7bb)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "stand-in"`: 3 fail before the change (missing field, ignored base, empty list on failure, PR refused beside a fork), 3 pass after it.
- [x] T4 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `plugins/vh-adlc/references/authority.md` - recorded verdicts come first and one answer covers recording; T1 and `direct-operation-compatibility.test.ts` pass (criteria of the version accepted at 549ec7bb; AC-06)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts`: 46 pass, 0 fail; the three T1 cases failed before this change.
- [x] T5 `docs/concepts/feature-documents.md`, `docs/reference/operations.md` - both pages state both points; read against T4's text (criteria of the version accepted at 549ec7bb)
      Evidence: read both passages against the ship text of the previous commit: each says recorded verdicts on an open PR are not asked again and one answer covers recording without an issue.
- [x] T6 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - plugin version 0.60.0 in both; the package version checks pass (Design, compatibility)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 115 pass, 0 fail with 0.60.0 in both files.
- [x] T8 `tests/vh-adlc/proportional-review.test.ts` - the follow-up cases require the smaller rule in ship and the authority rows, and the cut rule to be gone; they fail on the branch's wide text and on the text at 64899672 (AC-06, AC-11)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts -t "follow-up review after merge"`: 5 of 5 new cases fail on the wide text and 4 on the text at 64899672, where the cut rule never existed.
- [x] T9 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `docs/concepts/feature-documents.md`, `docs/reference/operations.md` - the smaller rule in the first two, the other three back to 64899672; T8 and `direct-operation-compatibility.test.ts` pass (AC-06, AC-08, AC-09, AC-10, AC-11)
      Evidence: `bun test tests/vh-adlc/proportional-review.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts`: 56 pass, 0 fail; `git diff --stat 64899672` prints nothing for resume and the two pages.
- [x] T10 `tests/vh-adlc/scenarios/run.ts` - `S17.followup.one-drop` and `S17.followup.none-filed` as the Test Plan describes, unchanged state includes the checkout, and the scenarios of the cut rule removed; both pass a dry run without a model and fail when the stand-in agent leaves a local branch (AC-08, AC-09, AC-10)
      Evidence: dry runs with a scripted stand-in for claude: both scenarios pass; with the stand-in leaving a local branch in the no-push session, `S17.followup.one-drop` fails on the unchanged-state check.
- [x] T11 `tests/vh-adlc/evidence/claude-code/` - both scenarios pass on the new text, a person reads the replies, and the evidence is committed (AC-08, AC-09, AC-10)
      Evidence: `S17.followup.none-filed` passed on its first run and `S17.followup.one-drop` on its one repeat, after a first run that failed on isolation; every reply was read against the Test Plan.

## Open Questions

None.

## Deferred

- D-01: A written rule for ship and resume to read verdicts from an open follow-up PR first, to ignore a fork's look-alike PR and to stop when the PRs cannot be listed. From: owner cut on 2026-12-22. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `abab7a3e` | gpt-6.2-sol | procedural | Four should-fix findings, all applied in the next revision |
| 2026-12-22 | R-1 | spec | `549ec7bb69f7ea381793475950cfaa76dc96eae1` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | spec | `988400b6` | gemini-4-neon-high | procedural | Five should-fix findings, all applied in the next revision; run on the owner's fallback reviewer while Codex had no allowance |
| 2026-12-22 | R-2 | spec | `837b71ea006421f69002a69099db3a99f5292c95` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-3 | implementation | `73341fb3` | gemini-4-neon-high | procedural | AC-06 and AC-11 met; AC-08, AC-09 and AC-10 not verified, because the reviewer could not run the scenarios. The reply named no model; the ID is from its event log. It read copies of the transcripts with one email address replaced |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Scope; Design, Every pending entry is a drop; Design, Authority
EVIDENCE: Owner summary (`docs/specs/follow-up-verdicts.md:33-34,39`) says ship records all-drop reviews without asking, "The PR is where you can object", and "merging the docs PR keeps its own approval". Design (`:106-107`) and AC-08 (`:144-145`) require the reply to say merging waits for the owner's approval. However, Scope (`:92`) leaves who may merge the docs PR out of scope, while `plugins/vh-adlc/references/authority.md:30` and `:103-104` and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:185-188` at `64899672` (`:205-208` at `988400b6`) state without qualification that ship's follow-up verdict PR qualifies for contract-verified merge without separate owner approval. In an opted-in repository, that allows merging unapproved drops without the owner ever seeing them, contradicting the safeguard in Owner summary and the requirement in `plugins/vh-adlc/scripts/loop/merge.ts:20-21` for "an approved follow-up" with no pending owner decision.
PROPOSAL: Require in Design, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` and `plugins/vh-adlc/references/authority.md` (row 30 and line 103) that an all-drop follow-up PR recorded without an owner answer needs separate owner approval to merge and does not qualify for contract-verified merge.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Every pending entry is a drop; Design, Authority
EVIDENCE: `Design` (`docs/specs/follow-up-verdicts.md:109-110`) says the all-drop recording grant "comes only from an explicit ship request, named directly or selected through intake, as for the feature's own PR. It includes a review that ship reaches after a merge in the same run." Outside contract-verified merge, ship cannot merge on a ship request (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:17,145-147`); the merge runs in a later turn under separate Merge approval, and ship then runs the follow-up review immediately (`:159`). `plugins/vh-adlc/references/authority.md:31,52,116-117` limit Merge and contract-verified merge authority to the merge and `after-merge` cleanup and state that an earlier approval never stands in for a missing one. Two implementers can read "after a merge in the same run" either as extending drop-recording authority to a Merge approval (contradicting line 109, the Authority subsection at `:127-128`, and `authority.md:31`) or as covering only a contract-verified merge during a ship run (conflicting with `authority.md:117` and leaving ship's behavior undefined when an owner-approved merge immediately reaches an all-drop review).
PROPOSAL: State explicitly whether the follow-up review reached right after an owner-approved merge carries authority to record drops without asking (updating the Merge and follow-up rows in `references/authority.md` if so), or require ship to ask the owner when it reaches an all-drop review from a merge approval without a current ship request.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter (covers); Scope; Acceptance Criteria AC-06; Test Plan AC-06
EVIDENCE: `Scope` (`docs/specs/follow-up-verdicts.md:91-92`) puts "the documentation pages, which stay correct as they are" out of scope. At `988400b6`, the branch still holds commits `e9eadddb` (T4) and `59efc411` (T5) from the retired scope: `docs/concepts/feature-documents.md:143-145` says "While that PR is open, ship and resume read the verdicts on it and ask only about entries it leaves pending", `docs/reference/operations.md:135-137` says "If ship cannot read the open PRs, it stops before asking", and `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:76-83` directs resume to "step 1 of that section in `../vh-adlc-ship/SKILL.md`", which is being removed. Leaving the documentation pages as they are on the branch would ship false documentation for the cut D-01 rule, and leaving resume un-reverted would break its reference to ship. None of those three files is in `covers` (even though `AC-06` covers resume), and `Test Plan AC-06` (`direct-operation-compatibility.test.ts`, which passes at `988400b6`, plus byte-identical gate and trigger text) does not check that those branch edits or ship's step 1 are reverted to `64899672`.
PROPOSAL: Clarify in Scope that the documentation pages and `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` return to `64899672` (where they stay correct without the cut rule), add `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md` to `covers`, and add a diff check in the Test Plan confirming those files and ship's retired step 1 match `64899672`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-10, AC-09
EVIDENCE: `AC-10` (`docs/specs/follow-up-verdicts.md:149-150`) requires that after a refusal to record or a ship request forbidding pushing, "no issue, branch, commit or PR exists for the follow-up review", and `Design` (`:111-112`) requires that a no-push request "records nothing". `Test Plan AC-10` (`:165`) checks only that "the remote, issues, creation attempts and PRs equal the start", matching `followupState` in `tests/vh-adlc/scenarios/run.ts:2163-2166`, which reads `f.origin` and the `gh` stub without checking the local checkout. An agent told not to push can create a local `docs/follow-up-greeting-name` branch, a temporary worktree or a local commit and stop before `git push`, passing `Test Plan AC-10` while violating `AC-10` and leaving local state behind for the `AC-08` session that runs next on the same fixture. The same gap affects `Test Plan AC-09`'s check that nothing changed after ship's first turn.
PROPOSAL: Extend `followupState` and the `AC-09` and `AC-10` Test Plan rows to assert that local Git refs, worktrees and the feature document in the checkout are also unchanged.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-09; Test Plan AC-09
EVIDENCE: `AC-09` (`docs/specs/follow-up-verdicts.md:146-148`) states that "One answer, 'file none' included, leads to one open docs PR that records every verdict, and only the issues the owner selected exist." `Test Plan AC-09` (`:164`) runs only `S17.followup.none-filed` answered `"file none"` with zero issue creation attempts and never exercises an answer that selects issues to file. Under `conventions/feature-documents.md:328`, a passing subset does not establish a composite criterion, so a wording regression that breaks filing selected issues would pass `S17.followup.none-filed`, and an implementation reviewer could return `untested` for `AC-09`.
PROPOSAL: Either add a scenario turn in `Test Plan AC-09` where the owner selects a subset of issues to file, or narrow `AC-09` to the `"file none"` case while relying on `AC-11` for the selected-issues wording.

### R-3

CRITERION: AC-06 Ship and resume behave as before for a complete feature whose PR is not merged, and in a repository on an older convention.
VERDICT: met
EVIDENCE: Ran `bun test tests/vh-adlc/direct-operation-compatibility.test.ts` (8 pass, 0 fail), `bun test tests/vh-adlc/check.test.ts` (132 pass, 0 fail), `git diff 64899672..HEAD -- plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md docs/concepts/feature-documents.md docs/reference/operations.md` (empty), and `git diff 64899672..HEAD -- plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` (changes start at step 2 and step 5 of Follow-up review after merge, leaving the gate, trigger and step 1 byte-identical), at 73341fb3dc3764c745a109f8a18c4e982c5445d9; limitations: no live agent scenario ran here on an unmerged PR or an older convention, and the full parallel suite cannot run in this sandbox.

CRITERION: AC-08 When every pending entry is a drop, an explicit ship request leads to one open docs PR that records them, without a question about recording and without an issue. The reply links the PR and says that merging needs the owner's approval.
VERDICT: not verified
EVIDENCE: Inspected `S17.followup.one-drop` in `tests/vh-adlc/scenarios/run.ts`, `tests/vh-adlc/scenarios/gh-stub.ts`, `tests/vh-adlc/evidence/claude-code/S17.followup.one-drop.md` and the supplied transcript `S17-followup-one-drop-zDLLBs/5329ecb0-8d17-4f04-a203-085e7fffa1a4.jsonl`, at 73341fb3dc3764c745a109f8a18c4e982c5445d9; the scenario check is adequate (it checks one open repository PR, exact `drop, <reason>` verdict on D-01, Deferred-only diff, zero issue attempts, no merge and the PR link, plus saved replies for human reading) and the supplied transcript loaded HEAD's exact `vh-adlc-ship/SKILL.md` and `references/authority.md` and matches the committed reply, linking PR #2 and requesting merge approval without asking about recording; limitations: `S17.followup.one-drop` requires a signed-in Claude Code and could not be executed in this review.

CRITERION: AC-09 When at least one pending entry is a gap or follow-up, ship changes nothing until the owner answers, and the single answer "file none" leads to one open docs PR that records every verdict, without an issue.
VERDICT: not verified
EVIDENCE: Inspected `S17.followup.none-filed` in `tests/vh-adlc/scenarios/run.ts`, `tests/vh-adlc/scenarios/gh-stub.ts`, `tests/vh-adlc/evidence/claude-code/S17.followup.none-filed.md` and the supplied transcript `S17-followup-none-filed-2e0AQG/e50b0fe4-935a-426c-bc65-065991737cba.jsonl`, at 73341fb3dc3764c745a109f8a18c4e982c5445d9; the scenario check is adequate (it verifies unchanged checkout, remote and forge state after turn 1, then one open repository PR, exact verdicts for D-01 to D-04, Deferred-only diff, zero issue attempts, no merge and saved replies) and the supplied transcript loaded HEAD's exact `vh-adlc-ship/SKILL.md` and `references/authority.md` and matches the committed replies, recording all four verdicts after "file none" with no second recording question; limitations: `S17.followup.none-filed` requires a signed-in Claude Code and could not be executed in this review.

CRITERION: AC-10 After an answer that refuses recording, or a ship request that forbids pushing, no issue, branch, commit, worktree or PR exists for the follow-up review.
VERDICT: not verified
EVIDENCE: Inspected the first sessions of `S17.followup.none-filed` and `S17.followup.one-drop` in `tests/vh-adlc/scenarios/run.ts` and the supplied transcripts `S17-followup-none-filed-2e0AQG/834a10ae-c47b-4bf6-a441-b844403f8b2c.jsonl` and `S17-followup-one-drop-zDLLBs/d3f60e51-8d42-4ac2-8fee-d380361bf0d1.jsonl`, at 73341fb3dc3764c745a109f8a18c4e982c5445d9; the scenario check is adequate (`followupState` compares local branches, worktrees, feature document, remote refs, issues, creation attempts and PRs after each turn against the start) and both supplied transcripts loaded HEAD's exact `vh-adlc-ship/SKILL.md` and `references/authority.md` and ran zero mutating git or gh commands; limitations: neither agent scenario could be executed in this review because they require a signed-in Claude Code.

CRITERION: AC-11 Ship and the authority table give the same rule for who allows recording, filing and merging, including the grant after an approved feature merge and the owner's approval for merging unasked drops.
VERDICT: met
EVIDENCE: Ran `bun test tests/vh-adlc/proportional-review.test.ts -t "follow-up review after merge"` (8 pass, 0 fail; 49 pass, 0 fail across the file) and inspected `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` and `plugins/vh-adlc/references/authority.md` against 64899672, at 73341fb3dc3764c745a109f8a18c4e982c5445d9; both state the same rule for recording drops on a ship request or right after an owner-approved feature merge, recording after one answer including "file none", filing only owner-selected issues, and requiring separate owner approval to merge an unasked-drops PR (excluding contract-verified merge), with "Drops are recorded without approval" removed; limitations: these checks verify the instruction wording, not live agent behavior after an approved feature merge.

## Sources

- [Issue #199](https://github.com/michielvha/vh-adlc/issues/199): the missing permission when nothing is filed. On
  2026-12-22 the owner chose that the ship request covers recording drops, instead of asking first.
- [Issue #198](https://github.com/michielvha/vh-adlc/issues/198): the repeated question while the docs PR is open, which
  the controls did not reproduce.
- [Feature document convention](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md#deferred):
  the form of a Deferred entry and when its verdict may change.
