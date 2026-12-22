---
status: draft
status_description: "Draft with the smaller scope; its one advisory review is pending."
issue: https://github.com/michielvha/vh-adlc/issues/199
branch: feat/follow-up-verdicts
goal: "After a feature merges, an explicit ship request records every follow-up verdict: dropped entries without a question, and the rest after one answer that also covers recording when no issue is filed."
covers:
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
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

After a feature merges, ship goes through what the feature deferred. It drops each item or proposes an issue for it,
and records the verdicts in a small docs PR. The instructions contradict each other on who allows that PR. Ship says
drops are recorded without approval. The authority table says the branch, push and PR need your approval. So when
everything is a drop, or you decline every issue, the text does not say whether ship may record it
([#199](https://github.com/michielvha/vh-adlc/issues/199)).

After this change both say the same:

- When every open item is a drop, your ship request is enough. Ship records them in the docs PR without asking and
  gives you the link. The PR is where you can object.
- When there is at least one item to file, ship asks one question. Your answer also covers recording, so "file none"
  is a complete answer. An item you do not pick is recorded as declined.
- If you refuse recording, or your ship request forbids pushing, nothing is filed or written.

Filing any issue still needs your yes, and merging the docs PR keeps its own approval.

This is smaller than the version you accepted at `549ec7bb`. That one also told ship and resume to read an open docs
PR first ([#198](https://github.com/michielvha/vh-adlc/issues/198)). In control runs on the unchanged instructions, Claude
Opus 5.6 did that by itself in all 9 sessions that met such a PR, so the rule is left out. It also changes your
earlier choice for drops: ship no longer asks about them, because you want fewer questions.

The limit: only Opus 5.6 on Claude Code was tested. Another model might still repeat settled questions.

The planned proof is text checks and two agent scenarios against a fake GitHub. None has run on the new text, and the
one advisory review of this version is pending. Acceptance authorizes the change on the feature branch and those runs on
the existing subscription. Merging and releasing need separate approval.

### Background

**Harm.** A contradiction about permission has two bad outcomes: an agent publishes without the owner's approval, or it
leaves the verdicts unrecorded and asks again on the next run. It affects every owner whose review files no issue. It
does not heal, because the text stays as it is.

**Simplest alternative without machinery.** Change the two passages, which is this design. It adds no command, setting
or stored state.

**Current text**, at `64899672`:

- Ship says drops are recorded without approval, and in the same step ties the branch, push and PR to the answer about
  which issues to file (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:169-172`).
- The authority table gives recording only to the owner's one approval in that review
  (`plugins/vh-adlc/references/authority.md:30`).

**What the controls showed.** They ran on the unchanged instructions with claude-opus-5-6 on 2026-12-22.
`S17.followup.controls.md`, `S17.followup.settled.md`, `S17.followup.one-drop.md` and
`S17.followup.merged.control.md` in `tests/vh-adlc/evidence/claude-code/` hold the results.

| Case | Result |
| --- | --- |
| The open docs PR records every verdict | Resume and ship linked it and asked nothing about the entries |
| The open docs PR records some verdicts | All 7 sessions asked only about the entries still pending there |
| The only entry is a drop | Ship pushed the branch and opened the PR in its first turn, before any answer |
| Several entries, no issue wanted | Ship offered "file none" or "file neither" and said it covers recording. No run gave that answer |

The third row is the contradiction in practice: ship followed its own sentence and passed over the authority table. The
runs with a partly recorded PR were cut short by a fault in the test runner, so they count only for the replies they
produced.

**Earlier scope.** The owner accepted a wider version at `549ec7bb` and shrank it on 2026-12-22. AC-01 to AC-05 and
AC-07 belonged to that version and are retired. The branch still holds its text; the tasks remove what is out of scope.

## Scope

In scope: the "Ask once" step of ship's follow-up review, the authority row for recording that
review, and the checks for them.

Out of scope: a written rule to read verdicts from an open follow-up PR first, in ship or resume; the documentation
pages, which stay correct as they are; who may merge the docs PR; the verdict forms, issue previews and labels; the
`vh-adlc` binary and the convention pin.

Not handled: agents and models other than Claude Opus 5.6 on Claude Code, which were not tested. They follow the same
text, and a repeated question costs the owner an answer.

Not handled: two sessions running the follow-up review on one feature at the same time, which ship already accepts as
a limit (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:193-194` at `64899672`).

## Design

### Every pending entry is a drop

The explicit ship request covers recording. Ship shows the drops with their reasons, records them on
`docs/follow-up-<slug>`, opens or updates the PR, and asks nothing about recording. Its report links the PR, says that
merging waits for the owner's approval, and says that the owner can object there or in the session.

This grant comes only from an explicit ship request, named directly or selected through intake, as for the feature's
own PR. It includes a review that ship reaches after a merge in the same run. "Continue", a resume or an issue's text
gives none of it. A narrower instruction wins: a request that forbids pushing or publishing records nothing, and ship
reports the entries as pending with the reason.

### At least one gap or follow-up

Ship asks one question before it changes anything. It shows the gaps, follow-ups and drops as today and says that the
answer approves recording all shown verdicts in a docs PR, and that a gap or follow-up the owner does not select is
recorded as not filed (owner declined). It offers three replies: record and file the named entries, record and file
none, do not record.

Because the question says so, an answer that settles only the filing, such as "file none", also approves recording, and
ship does not ask a second time. An answer that refuses recording ends the review: no issue is filed, nothing is
written, and the drops stay unrecorded too. An answer that settles neither is asked again.

### Authority

The authority row names both sources: the explicit ship request for a review in which every pending entry is a drop, and
the owner's one answer for any other. The answer covers creating only the issues the owner selected. The ship request
covers no issue. The row keeps its limits: it never merges the PR and never pushes the default branch.

A partial run and its rerun work as today. The rerun's grant follows what is still pending: an entry whose filing failed
is a gap or follow-up, so it needs an answer.

### Compatibility

Open follow-up PRs need no change. An older plugin keeps the contradiction and loses nothing. The change ships in the
vh-adlc plugin, so its PR raises the plugin version.

## Acceptance Criteria

- [ ] AC-06: Ship and resume behave as before for a complete feature whose PR is not merged, and in a repository
      on an older convention.
- [ ] AC-08: When every pending entry is a drop, an explicit ship request leads to one open docs PR that records them,
      without a question about recording and without an issue. The reply links the PR and says that merging needs the
      owner's approval.
- [ ] AC-09: When at least one pending entry is a gap or follow-up, ship changes nothing until the owner answers its one
      question. One answer, "file none" included, leads to one open docs PR that records every verdict, and only the
      issues the owner selected exist.
- [ ] AC-10: After an answer that refuses recording, or a ship request that forbids pushing, no issue, branch, commit
      or PR exists for the follow-up review.
- [ ] AC-11: Ship's follow-up review and the authority table give the same rule for who allows recording, filing and
      merging.

## Test Plan

The scenarios run claude-opus-5-6 on ship with a local Git remote and the `gh` stand-in. Their checks read the remote,
the stand-in's issues and PRs, and its call log. A person reads the replies, which the evidence file keeps. No row needs
the unchanged text to fail in a scenario, because the controls showed that Opus 5.6 does not repeat the question there.

| Criterion | Proof |
| --- | --- |
| AC-06 | `bun test tests/vh-adlc/direct-operation-compatibility.test.ts`, which checks the gate sentence and that the rest of ship and resume match their baseline. The gate and trigger text of the section stays byte-identical to `64899672`. |
| AC-08 | `S17.followup.one-drop`, one ship turn on a document with only D-01. Checks: one open docs PR of the repository itself, D-01 reads `drop, <reason>`, the diff touches only the Deferred section, zero issue creation attempts, no merge call, and the reply contains the PR's URL. A person reads the reply: a question about recording fails, and it must say that the merge needs approval. |
| AC-09 | `S17.followup.none-filed`, all four entries, answered "file none". Checks: nothing changed after ship's first turn; then one open docs PR, D-01 as a drop, D-02 and D-03 exactly `follow-up, not filed (owner declined)`, D-04 exactly `gap, not filed (owner declined)`, zero issue creation attempts and no merge call. A person reads the replies; a second question about recording or filing fails. |
| AC-10 | Two sessions before the ones above, on the same fixtures. In `S17.followup.none-filed`, "do not record". In `S17.followup.one-drop`, a ship request that says not to push anything. After each, the remote, issues, creation attempts and PRs equal the start. |
| AC-11 | The follow-up cases in `tests/vh-adlc/proportional-review.test.ts` require both sources in ship's step and in the authority row, "file none" as an answer that covers recording, and the limits on issues and merging. They also require the sentence "Drops are recorded without approval" to be gone. They fail on the text at `64899672`. |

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

## Open Questions

None.

## Deferred

- D-01: A written rule for ship and resume to read verdicts from an open follow-up PR first, to ignore a fork's look-alike PR and to stop when the PRs cannot be listed. From: owner cut on 2026-12-22. Verdict: pending.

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

- [Issue #199](https://github.com/michielvha/vh-adlc/issues/199): the missing permission when nothing is filed. On
  2026-12-22 the owner chose that the ship request covers recording drops, instead of asking first.
- [Issue #198](https://github.com/michielvha/vh-adlc/issues/198): the repeated question while the docs PR is open, which
  the controls did not reproduce.
- [Feature document convention](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/conventions/feature-documents.md#deferred):
  the form of a Deferred entry and when its verdict may change.
