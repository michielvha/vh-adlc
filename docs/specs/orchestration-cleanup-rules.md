---
status: complete
status_description: "Complete on feat/orchestration-cleanup-rules; implementation review R-2 met every criterion at f1817129. The PR waits for its merge."
issue: https://github.com/michielvha/vh-adlc/issues/167
branch: feat/orchestration-cleanup-rules
goal: "An orchestrator archives exactly the session its rules or the owner's pick allow, on work state read at that moment and without losing files open work needs, and a stale or workerless session no longer blocks new starts."
covers:
  - plugins/vh-adlc/references/orchestrate.md
  - docs/concepts/orchestration.md
  - docs/specs/workstream-orchestration.md
  - docs/specs/orchestration-archive-rules.md
  - docs/specs/orchestration-worktree-start.md
  - docs/specs/orchestration-session-hygiene.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Orchestration clean-up and batch rules

This feature closes six gaps in when the orchestrator may start the next batch and archive a session. It
amends the required sentences of [workstream orchestration](workstream-orchestration.md),
[archive rules](orchestration-archive-rules.md) and [session hygiene](orchestration-session-hygiene.md)
by ID.

## Context

### Owner summary

Six open issues describe cases the orchestration rules miss. Two can stop new work from starting, and four
can archive the wrong session or lose files. This document answers them with seven reworded rules and
three new ones, all text in `references/orchestrate.md`. It adds no script, watcher or setting.

What changes:

- A session that goes stale before its first step no longer holds up the next batch. Its batch doesn't
  count toward the ramp, so the next one has at most three sessions
  ([#167](https://github.com/michielvha/vh-adlc/issues/167)).
- When you approve recreating a session whose worker never started, the orchestrator can archive the old
  one on its own record that it found no worktree, branch or changes
  ([#216](https://github.com/michielvha/vh-adlc/issues/216)).
- The check that an archive keeps the worktree, branch and changes applies to every session. A resumed
  copy's predecessor always follows the taken-over rule
  ([#212](https://github.com/michielvha/vh-adlc/issues/212)).
- That same check covers a git-ignored file open work still needs: the worker copies it to a private
  directory you approved, and the session stays open until the copy matches the file as it is now
  ([#245](https://github.com/michielvha/vh-adlc/issues/245)).
- A clean-up list shows work state read from the forge in that turn, including "closed unmerged" and
  "unknown" ([#217](https://github.com/michielvha/vh-adlc/issues/217)).
- Your pick covers one exact session ID, and the orchestrator re-reads that ID right before archiving
  ([#218](https://github.com/michielvha/vh-adlc/issues/218)).

The cost is a few more reads per archive, and more sessions left open with a question to you when a read
fails or a needed file has no copy. You are asked for a private directory only when such a file exists.

Left out: any tool that enforces these rules, a search for ignored files nobody named, and protection
against the host's own sweep before a copy is made. The rules have not been tried on a live host. The
planned proof is the existing text checker, which shows that the rules are present, not that a model
follows them.

One advisory Codex review ran on the first draft, and both findings are applied: a copy must match the file
at archive time, and a failed member still disqualifies its batch whenever it failed.

Accepting this document authorizes building it on a feature branch with one PR. Merging and releasing
stay separate.

### Background

Harm: the owner or an open work item loses a session, a file or time. A stale or workerless session can
hold up new starts until someone steps in, which doesn't heal on its own. An archive can't be undone from
the app. None of the four archive cases has been observed as a loss; the stall behind #216 is
incident 15. The simplest alternative without machinery is rule text, and that is this design. Leaving the
rules as they are costs less now, but keeps two deadlocks that the rules themselves create.

Current state, read at `81bc8ae2` on 2026-12-22:

- The next batch waits until every member "has reported its first step or been recorded in the workstream
  ledger as pending or failed" (`plugins/vh-adlc/references/orchestrate.md:71`), and the ramp rule names
  the same two states (`:69`). A stale session is neither.
- A taken-over session needs its own "handoff or state report" before its archive (`:342`). A session
  without a worker can't send one, and while it stays pending nothing new starts (`:95`).
- The preservation check names finished, taken-over, suspended and owner-ended sessions (`:346`). It omits a
  replaced orchestrator and a session picked from outside the workstream, though the public guide already
  promises it "on every route" (`docs/concepts/orchestration.md:195`).
- The close-out opening sends only an approved recreation to the taken-over rule (`:338`), while the
  glossary's Taken over row also covers a resumed copy (`:25`).
- The clean-up list has four work states, no fresh read and no session identity (`:350`).
- Claude Code's sweep of background-session worktrees ignores git-ignored files
  ([worktrees page](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees)),
  and no orchestration rule mentions them outside handoff files (`:255`).
- The bridge rule doesn't name `scripts/host/remote-control.sh` (`:329`), which the explanation below it
  does (`:333`).
- `tests/vh-adlc/check.test.ts:575-592` merges the four documents' sentences by ID, and `:636-652` rejects
  a replaced sentence left in the reference. The investigations predate that second check.

## Scope

In scope:

- The sentences under Design, in `plugins/vh-adlc/references/orchestrate.md`.
- The Admission and Close-out sections of `docs/concepts/orchestration.md`, and their pinned copy in the
  checker.
- The checker reading this document after the session hygiene document.
- Two historical notes #167 asks for in `docs/specs/workstream-orchestration.md`, outside its normative
  sections.
- The version in both plugin manifests.

Out of scope:

- Scripts, watchers, project procedure fields and host settings.
- Changes to `references/authority.md`. The archive grant and the owner's pick for outside sessions stay.
- Rewriting the accepted rules of the earlier feature documents.

Not handled: finding ignored files nobody named, because an inventory would read files the worker has no
reason to open.
Not handled: a host sweep or crash that removes a file before it is copied, because no rule text can stop
it.
Not handled: a worker that starts in the moment between the last check and the archive of a workerless
session, because no host offers an atomic check. The preservation check still applies, so an archive that
would remove a worktree waits.
Not handled: a live scenario on a supported host, as in the earlier orchestration features.

## Design

### Required sentences

Each is stated exactly in the reference, on one line, under the section its heading names. S-10, S-36,
S-50, S-52, S-56, S-57 and S-59 replace the sentences with those IDs. S-87 to S-89 are new.

**Admission** (`## Admission`):

- S-52: A batch counts toward the ramp only when every member reported its first step, none was recorded as pending or failed, or as stale before its first step, and the capacity check after the wait passed the first time; after any other batch, the next batch has at most three sessions.
- S-10: Start the next batch only after every session in the current batch has reported its first step or been recorded in the workstream ledger as pending or failed, or as stale before its first step, at least 10 minutes after the last start, and a new capacity check passes; record a session as stale before its first step only once the ledger holds its state report and the release it waits for, and never count that report as a first step.

**The brief** (`## The brief`):

- S-87: When open work will need a git-ignored file whose only copy is in a host-managed worktree, the sub-session names it to the orchestrator, which records it in the workstream ledger; the sub-session then copies that one regular file, without overwriting anything, to a private local directory the owner or the project procedure has approved, outside every host-managed worktree and clean-up path, compares the bytes and reports where the copy is, and when the file changes later it makes a new copy beside the earlier one in the same way. Without an approved directory the orchestrator asks the owner, and a stale sub-session only reports. This rule permits no copy of a credential or of any other ignored file, and no commit, push or upload of an ignored file.

**Watchers and tools** (`## Watchers and tools`):

- S-50: On a workstation, run the host's remote-control bridge as a user service, with `scripts/host/remote-control.sh` or as the owner's conventions or the project procedure describe, never in a terminal multiplexer.

**Close-out** (`## Close-out`):

- S-36: A sub-session ends in one of three ways, and each has its own archive rule: work finished, taken over, or suspended; a session that fits the glossary's Taken over row follows the taken-over rule, whether a resumed copy carries its work on or the owner approved recreating it, and only a pending or failed session that nobody takes over is archived under the owner's approval to end it.
- S-56: Taken over: a sub-session that is taken over may be archived before its work is finished, but only once its handoff or state report, naming its worktree or recording that it has none, is in the workstream ledger, and only in a way that keeps its worktree, branch and uncommitted changes for the session taking over. When the owner approved recreating a pending or failed session and the host shows its worker never started, the orchestrator's own dated ledger record for that exact session ID, that it looked for a worktree, branch and uncommitted changes and found none, takes the place of that report; repeat those checks right before the archive, and leave the session unarchived when any answer is unknown or has changed.
- S-57: Before archiving any session, a replaced orchestrator and a session picked from outside the workstream included, confirm that the host's archive action keeps its worktree, branch and uncommitted changes, and that every git-ignored file the workstream ledger names as needed by open work and held in its host-managed worktree has a copy outside that worktree whose bytes match the file, compared again now while the file still exists; when either is not so or cannot be told, leave the session unarchived whatever another rule says, keep everything in place and ask the owner how to proceed. For a finished session whose cleanup report retains nothing, the cleanup it confirmed answers for the worktree, branch and uncommitted changes, but not for a named file; the owner's recorded answer that a named file is no longer needed clears it.
- S-59: When the owner asks to clean up sessions in general, list every candidate before asking for picks, each with its host, exact session ID, work item link and work state read with the forge CLI in that turn: PR merged, PR open, PR closed unmerged, or for work without a PR its issue open or closed and whether it has a branch; say nothing to merge only for work with no branch or PR that the ledger shows has nothing to merge, say unknown for an ID, link or state that cannot be established, and show waiting on the owner beside the state, never instead of it.
- S-88: An owner's pick covers only the host and session ID it was listed with, and a pick that fits no single listed session archives nothing. A picked workstream sub-session is still archived only when its work is finished, it is taken over or suspended, or it is a pending or failed session the owner approves ending that nobody takes over; a PR closed unmerged is open work, and the pick is not a statement that work is abandoned, so for any other picked sub-session ask the owner whether its work is abandoned, record the dated answer, and archive it only on that answer.
- S-89: Right before any archive, read the session again by its host and session ID, read the forge again when the archive rests on it, and send the archive to that same ID; leave the session unarchived when it is gone, ambiguous or unreadable, when the forge read is unknown, or when the archive would also end another session that does not meet these rules itself. After an unclear result, read that ID again: record it when the host shows it archived, and repeat the request only while it is live and every Close-out rule still holds.

### How the rules fit together

S-57 is the only preservation rule. #212 widens it to every session and #245 adds the named file, so there
is one hold and one question to the owner. Because it applies "whatever another rule says", the same-turn
archive in S-55 and the sentence that no session stays open for an owner question (S-79) need no change.

S-59 now covers only the list, S-88 the pick and S-89 the moment of the archive. S-89 also gives #217 its
second forge read, for every route instead of only picked sessions. An owner's recorded abandonment answer
doesn't rest on the forge, so S-89 asks for no forge read there.

S-88 adds "suspended" to the routes a picked session may take. S-81 already allows that archive, and the
old S-59 left it out by mistake (session hygiene D-05).

| Case | Result |
| --- | --- |
| Batch of three, one stale before its first step, state report recorded, 10 minutes passed, capacity passes | Next batch may start, at most three |
| The same, without a state report in the ledger | Next batch waits |
| All three reported a first step, one goes stale later | Counts as before |
| Recreation approved, worker never started, nothing found, second check agrees | Archive allowed |
| The same, but the host can't say whether a worker ever ran | Stays open |
| Predecessor of a resumed copy, owner approved ending it, no handoff in the ledger | Stays open |
| Replaced orchestrator, archive approved, effect on its worktree unknown | Stays open, owner asked |
| Merged work, cleanup confirmed, named ignored file not copied | Stays open, owner asked |
| The same, file copied but changed since | Stays open until the new contents are copied, or the owner answers |
| A member reported its first step and was later recorded as failed | Batch does not count, as today |
| Picked session shows PR merged in the list, forge read fails before the archive | Stays open, read again on the next pass |
| Picked session gone, a copy with the same title is live | Nothing archived |

### Checker, guide and historical notes

`requiredSentences()` reads this document last. Checks that compare the session hygiene document's own
S-36 and S-57 with the reference use the merged text for replaced IDs. The existing
superseded-sentence check then rejects each old wording. The other open PR that adds sentences,
[#386](https://github.com/michielvha/vh-adlc/pull/386), replaces S-77 and S-86 only, so the two can land in
either order.

The guide's Admission section says a batch may also go on once a member is recorded as stale before its
first step, in the prose and in the ramp diagram. Its Close-out section states the named-file hold, the
workerless exception, the fresh list, the exact-ID pick and the re-read before an archive.

In `workstream-orchestration.md`, a dated note at the end of the Owner summary records the accepted and
implemented outcome (R-7 to R-9), says that later documents replaced S-30, S-45 and S-50, and links them. A
note under T1's evidence says the 0.31.0 bump became 0.32.0 after main was merged. The rest of #167's nits
are answered by S-50 here and by the session hygiene document.

### Upgrade and rollback

The rules apply from the release that carries them. Ledger entries need no migration; a batch already
waiting on a stale member is settled once its state report is recorded. Reverting the commit restores the
old text in the next release.

## Acceptance Criteria

- [x] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling, and none of the wording they replace.
      Evidence: `BUN_ENABLE_CRASH_REPORTING=0 bun test tests/vh-adlc/check.test.ts --timeout 60000` at `464cf078`, macOS: 132 pass, 0 fail, including the exact-spelling, removal and old-wording checks over all ten sentences. The same checks failed on the old reference (T1). CI run https://github.com/michielvha/vh-adlc/actions/runs/50988415389 at `464cf078` ran the full `bun test tests/vh-adlc --parallel` suite on Linux: 5215 pass, 30 skip, 0 fail; its macOS checker job: 1525 pass, 2 skip, 0 fail. Limitations: text checks only; no live host run.
- [x] AC-02: The Admission and Close-out sections of `docs/concepts/orchestration.md` tell an owner the same as the reference about a stale batch member, a workerless session, a named ignored file, the clean-up list, the exact-ID pick and the re-read before an archive.
      Evidence: the same local and CI runs: the guide sections equal their pinned text, and a copy without any one of the six statements fails. Read against the reference: the stale member follows S-10 and S-52, the workerless session S-56, the named file S-57 and S-87, the list S-59, the pick S-88, and the re-read S-89. Limitations: the comparison of meaning is a reading, not a test.
- [x] AC-03: `docs/specs/workstream-orchestration.md` carries the outcome note in its Owner summary and the 0.32.0 note under T1, with its normative sections unchanged.
      Evidence: `git diff origin/main -- docs/specs/workstream-orchestration.md` at `464cf078`: 11 lines added, none removed, at the end of the Owner summary and under T1. They agree with that document's Review Log rows R-7 to R-9 and with R-9 F-01. Limitations: none.
- [x] AC-04: Both plugin manifests carry the same version, and it differs from the default branch's.
      Evidence: the same local and CI runs with `origin/main` fetched: the manifest and version-change checks pass. Both manifests read 0.59.0 and main reads 0.57.11. Limitations: no catalog install was run.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: the merged sentence check, the superseded-wording check and an exact-spelling check over this document's ten sentences, seen failing on the current reference first. On copies of the reference, removing each of the ten in turn reports exactly that ID, and restoring each of the seven old sentences beside its replacement reports that old sentence. |
| AC-02 | `tests/vh-adlc/check.test.ts`: both sections equal their pinned accepted text, the Admission section newly pinned, and a copy without any one of the six statements fails. The implementation reviewer compares the pinned text with the reference and names the sentence behind each statement. |
| AC-03 | Written procedure: `git diff origin/main -- docs/specs/workstream-orchestration.md` shows additions only, in the Owner summary and under T1; both notes agree with the Review Log rows R-7 to R-9 and with the version recorded in R-9 F-01. |
| AC-04 | `tests/vh-adlc/check.test.ts`: the existing manifest and "a package change comes with a version change" checks with `origin/main` fetched, plus both versions recorded in the evidence. |

## Tasks

- [x] T1 `tests/vh-adlc/check.test.ts` - `requiredSentences()` reads this document last, with the exact-spelling check over its ten sentences, the removal and old-wording mutations, and the session hygiene checks using the merged text for replaced IDs; `bun test tests/vh-adlc/check.test.ts` fails because the reference still has the old sentences (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` on the claim commit `884925e5` with only the checker changed, macOS: 117 pass, 7 fail. Every failure reports the ten sentences of this document as missing, or the seven old sentences as superseded wording.
- [x] T2 `plugins/vh-adlc/references/orchestrate.md` - the seven replaced and three new sentences; the T1 checks pass (AC-01)
      Evidence: the same command with the reference changed: 123 pass, 1 fail. The clean-up rules checks pass; the one failure is "a package change comes with a version change", which T6 answers.
- [x] T3 `tests/vh-adlc/check.test.ts` - the guide's Admission section pinned, the Close-out pin updated, and a copy without any one of the six statements failing; the checks fail because the guide has the old text (AC-02)
      Evidence: the same command before the guide changed: 121 pass, 4 fail: the pinned-section check, the new clean-up statement check and the Close-out pin fail on the old guide text; the fourth is the version check.
- [x] T4 `docs/concepts/orchestration.md` - Admission, its ramp diagram and Close-out say what the reference says; the T3 checks pass (AC-02)
      Evidence: the same command with the guide changed: 124 pass, 1 fail, the version check T6 answers.
- [x] T5 `docs/specs/workstream-orchestration.md` - the outcome note in the Owner summary and the 0.32.0 note under T1; `git diff origin/main` on that file shows additions only, in those two places (AC-03)
      Evidence: `git diff --stat origin/main -- docs/specs/workstream-orchestration.md`: 11 insertions, 0 deletions, at the end of the Owner summary and under T1. `vh-adlc lint` on that file passes.
- [x] T6 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both at 0.59.0; the manifest and version-change checks pass with `origin/main` fetched (AC-04)
      Evidence: `bun test` on `check.test.ts`, `loop/owner-asks.test.ts` and `orchestration-goal-no-progress.test.ts`, macOS, `origin/main` fetched at 0.57.3 and both manifests at 0.59.0: 146 pass, 0 fail.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `5acb4501` | gpt-6.2-sol | procedural | 0 blocking, 2 should-fix, 0 nit; both applied |
| 2026-12-22 | R-1 | spec | `78d56ca0600cdf7ba0894af8f9133a7ddbc398f9` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | implementation | `f1817129` | gemini-4-neon-high | procedural | AC-01 to AC-04 met, no findings. The orchestrator ran it from its own session in place of the configured Codex route and relayed the reviewer as the owner's choice. The model name comes from the event log; the reply says "Gemini Neon (High)". The orchestrator added a paragraph to the route's prompt: the full suite cannot run there, CI runs it per pushed commit, and CI runs are readable through the public API. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, S-87 and S-57.
EVIDENCE: S-87 verifies the copy when it is created. S-57 accepts a verified copy before archiving without requiring it to contain subsequent changes to the original. An updated fixture or evidence file could therefore be lost despite both rules being followed.
PROPOSAL: Require the verified copy to contain the latest needed contents before cleanup and archive. Preserve subsequent versions without overwriting earlier copies.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, S-52.
EVIDENCE: The existing rule in `plugins/vh-adlc/references/orchestrate.md:69` disqualifies batches with any member recorded as pending or failed. The new wording attaches "before its first step" to all three states, potentially allowing a batch containing a failed worker to count toward the ramp.
PROPOSAL: Retain the existing pending and failed conditions without qualification, and add staleness before the first step as a separate condition.

### R-2

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling, and none of the wording they replace.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `f1817129` on macOS: 132 pass, 0 fail (and 199 pass, 0 fail across the five offline orchestration test files `check.test.ts`, `clean-siblings.test.ts`, `loop/owner-asks.test.ts`, `orchestration-goal-no-progress.test.ts` and `proportional-review.test.ts`). I read `plugins/vh-adlc/references/orchestrate.md` at lines 78, 80 (`## Admission`), 137 (`## The brief`), 344 (`## Watchers and tools`), and 353, 357, 361, 365, 367, 369 (`## Close-out`), plus the checker's `requiredSentences()`, `misspelledSentences()`, `sentenceViolations()` and both AC-01 tests (`tests/vh-adlc/check.test.ts:581-663, :890-908`): all ten sentences match verbatim in their named sections, and the checker verifies removal of each of the ten and rejection of every superseded version of the seven replaced IDs. In a temporary clone of `f1817129` outside the repository, dropping S-89, changing letter case in S-59 (`forge CLI` to `Forge CLI`), and appending the old S-10 text each failed `check.test.ts`. Limitations: text and unit checks only; no live host run, and `criterion-verdict-review.test.ts` needs GitHub network access unavailable in this sandbox.

CRITERION: AC-02 The Admission and Close-out sections of `docs/concepts/orchestration.md` tell an owner the same as the reference about a stale batch member, a workerless session, a named ignored file, the clean-up list, the exact-ID pick and the re-read before an archive.
VERDICT: met
EVIDENCE: Same `bun test tests/vh-adlc/check.test.ts --timeout 60000` run at `f1817129` (132 pass, 0 fail): `PINNED_GUIDE` pins both `## Admission` and `## Close-out` whole (`tests/vh-adlc/check.test.ts:1092-1093, :1335`), and the AC-02 test (`:1347-1364`) verifies all six statements fail when removed. In the temporary clone, removing the pick statement from `## Close-out` and removing the stale-member branch from the `## Admission` ramp diagram each failed both guide tests. Comparison of the pinned text in `docs/concepts/orchestration.md` against `plugins/vh-adlc/references/orchestrate.md`: stale batch member (guide lines 66-81) matches S-10 and S-52 (`orchestrate.md:78, :80`); workerless session (guide lines 205-209) matches S-36 and S-56 (`:353, :357`); named ignored file (guide lines 215-221) matches S-87 and S-57 (`:137, :361`); clean-up list (guide lines 223-225) matches S-59 (`:365`); exact-ID pick (guide lines 225-226) matches S-88 (`:367`); re-read before an archive (guide lines 228-229) matches S-89 (`:369`). Limitations: comparing meaning between guide and reference is a reading, not an automated check.

CRITERION: AC-03 `docs/specs/workstream-orchestration.md` carries the outcome note in its Owner summary and the 0.32.0 note under T1, with its normative sections unchanged.
VERDICT: met
EVIDENCE: `git diff origin/main -- docs/specs/workstream-orchestration.md` at `f1817129` (`origin/main` at `5c391c10`): 11 lines added, 0 removed, confined to the end of `### Owner summary` (lines 91-98) and under `T1` in `## Tasks` (lines 596-597). `vh-adlc lint docs/specs/workstream-orchestration.md` passed, and `vh-adlc fresh docs/specs/workstream-orchestration.md` reported no `baseline-changed` finding, confirming the normative sections are untouched. I checked both notes against `docs/specs/workstream-orchestration.md` Review Log rows R-7 to R-9 (lines 630-633), R-9 F-01 (lines 1123-1128), `git show 4221d175:plugins/vh-adlc/plugin.json` (`0.32.0`), `docs/specs/orchestration-session-hygiene.md` (S-30, S-45), and `docs/specs/orchestration-cleanup-rules.md` (S-50); every recorded fact agrees. Limitations: none.

CRITERION: AC-04 Both plugin manifests carry the same version, and it differs from the default branch's.
VERDICT: met
EVIDENCE: Same `bun test tests/vh-adlc/check.test.ts --timeout 60000` run at `f1817129` with `origin/main` at `5c391c10`: both "portable and Claude metadata describe one shared package" and "a package change comes with a version change" passed. Read directly at `f1817129`: `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` both read `0.59.0`, while `origin/main` (`5c391c10`) reads `0.57.11` in both manifests. In the temporary clone, changing `plugins/vh-adlc/plugin.json` to `0.59.1` failed the shared-package test, and setting both manifests back to `0.57.11` failed the version-change test. Limitations: no catalog install was run.

## Sources

- [Claude Code: worktrees](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees): the periodic sweep keeps worktrees with changed or untracked files or unpushed commits, and git-ignored files don't count.
