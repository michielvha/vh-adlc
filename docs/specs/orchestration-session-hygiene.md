---
status: draft
status_description: "Drafted with its implementation in one PR on the owner's request of 2026-12-11; waiting for spec review and the owner's acceptance."
issue: null
goal: "An orchestrator keeps open only the sub-sessions that have runnable work: it archives finished ones in the same turn, suspends idle and stale ones behind a recorded handoff, and admits no more running sub-sessions than the workstream allows, so the owner never has to ask why sessions are still open."
covers:
  - docs/specs/workstream-orchestration.md
  - docs/specs/orchestration-archive-rules.md
  - docs/specs/orchestration-worktree-start.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/reference/compatibility.md
---

# Plan: Orchestration session hygiene

This feature makes the orchestrator close or suspend every sub-session that is not working, without the
owner asking. It amends the required sentences of [workstream orchestration](workstream-orchestration.md)
and [orchestration archive rules](orchestration-archive-rules.md) by ID, and adds new ones after
[orchestration worktree start](orchestration-worktree-start.md). Those documents stay as they are.

## Context

### Owner summary

On 2026-12-11 the owner's session list held more than fifteen orchestrator sub-sessions, and many
weren't working. Some had finished. Some had waited days for an owner answer. Many were queued behind the
host's single heavy test lane, and many ran a stale vh-adlc plugin they could no longer use. The
orchestrator cleaned up only after the owner asked why they were all still open.

With this feature:

- A finished sub-session is archived in the same turn that its cleanup report arrives, once the forge
  shows its work merged. The orchestrator no longer waits for a status pass.
- A sub-session with no runnable work at two status passes in a row, or for 24 hours, is **suspended**:
  it writes a handoff (branch and head, worktree, slot, evidence paths, what is done, what is left in
  order, what it waits on) to a file in its worktree's ignored scratch directory and sends it by message.
  The orchestrator records the handoff and the path in the ledger and archives the session, keeping its
  worktree and branch. When the blocker clears, a fresh session resumes from the handoff. The owner's word
  for this was "park"; the reference says "suspend" because "parking a feature" already means the owner
  shelving it.
- An owner question suspends its sub-session. The question waits in the status pass table with the
  suspended item, not in an open session.
- A sub-session whose loop context reports `plugin.stale` is suspended at once, without waiting for a
  status pass or a batched archive approval. It still writes nothing: it sends its handoff by message.
- The orchestrator runs at most three sub-sessions with runnable work at a time, or the project's
  `Running-session limit`. Queued work waits in the ledger as handoffs.
- Every status pass checks each live sub-session against these rules and acts on them in that turn.
- Before archiving any sub-session, the orchestrator reads its latest events and leaves it open while the
  owner is talking to it there.

- The owner's request to orchestrate counts as the handover of a suspended feature. A fresh session that
  resumes a sub-session the same orchestrator suspended takes the feature over without the owner saying so
  in that session, once the ledger records the suspension, the archive and the handover. Any other change
  of writer still needs the owner in the receiving session (OQ-1, answered by the owner on 2026-12-11).

What stays: the forge check before a work-finished archive, and the rule that an archive keeps the
worktree, branch and uncommitted changes.

Planned proof is the package checker's sentence, glossary, field and incident checks. Nothing here has
run in a live workstream.

### Background

The archive rules allowed archiving a finished sub-session "promptly" (S-55) and a taken-over one once its
handoff was in the ledger (S-56). Nothing told the orchestrator to end a session that was merely idle, and
a stale session waited for a batched owner approval (S-45) before it could be archived. Admission counted
the host's live sessions (S-11), not the ones with work to do, so idle sessions held slots while queued
work waited.

## Scope

- Same-turn archive for finished work, keeping the forge check of S-55.
- Suspending sub-sessions without runnable work, with a handoff file and a ledger record.
- Suspending stale sub-sessions at once, without a separate owner approval.
- A running-session cap on sub-sessions with runnable work.
- A status pass that acts on every live sub-session.
- An event read before every archive.
- An orchestration handover in `references/authority.md` (Handoff), bounded to a feature the same
  orchestrator suspended.
- Three project procedure fields: `Running-session limit`, `Suspend after` and `Scratch directory`.

Not handled: any other change of writer without the owner. Not handled: any binary or script
support; the rules are procedure text, as the rest of the orchestration reference is.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Runnable work | A next step a sub-session can take now, without waiting on another work item, an owner answer, an exclusive resource's turn or a plugin release. |
| Suspended | A sub-session without runnable work that sent its handoff and was archived; its work item stays open in the workstream ledger until a fresh session resumes it from that handoff. Suspending a session is not parking a feature, which stays the owner's decision. |
| Pending owner conversation | The owner has written in a sub-session since its last report to the orchestrator, or its latest turn asks the owner something the workstream ledger does not hold. |

### Required sentences

Each is stated exactly in the reference, under the section its heading names. S-25, S-30, S-31, S-36,
S-37, S-45, S-55 and S-57 replace the sentences with those IDs; the rest are new. IDs S-64, S-66, S-67, S-69 and S-70 stay
unused.

**Admission** (`## Admission`):

- S-71: Before every start, count the workstream's running sub-sessions, those with runnable work, and start none that would bring the count above the running-session limit, three unless the project procedure sets another.
- S-72: Queued work waits in the workstream ledger as a suspended item with its handoff, never as an idle session.

**Status pass** (`## Status pass`):

- S-80: Each status pass checks every live sub-session against the Close-out, Suspending and Plugin upgrades rules and acts in the same turn: it archives the finished, suspends the idle and the stale, and records the rest.

**Suspending** (`## Suspending`):

- S-73: Suspend a sub-session once it has had no runnable work at two status passes in a row or for 24 hours, whichever comes first, unless the project procedure sets another `Suspend after`; waiting on another work item's merge, an owner answer, an exclusive resource's turn or a plugin release all count.
- S-74: To suspend a sub-session, message it to write its handoff and report it, then archive it under the Close-out rules for a suspended session.
- S-75: The handoff names the branch and its head commit, the worktree, any slot or other provisioned resource, the evidence paths, what is done, what is left in order, and what it waits on.
- S-76: A suspended sub-session writes its handoff to a file in its worktree's scratch directory, `.tmp/` unless the project procedure sets another `Scratch directory`, only after `git check-ignore` confirms the directory is ignored, and sends the same handoff by message; a stale sub-session, or one whose scratch directory is not ignored, sends it by message only.
- S-77: The orchestrator records each handoff, and its file path where there is one, in the workstream ledger, and when the blocker clears records the handover to a fresh session in the same entry and starts that session from the handoff, in the same worktree, through admission.
- S-78: A fresh session that resumes a sub-session this orchestrator suspended takes over its feature under the orchestration handover in `references/authority.md` (Handoff), with no owner handoff of its own: the brief names the ledger entry that records the suspension, the archive and the handover, and any other change of writer still needs the owner in the receiving session.
- S-79: An owner question suspends its sub-session: the question joins the batched owner questions and the status pass table beside the suspended item, and no session stays open for it.

**Communication and stops** (`## Communication and stops`):

- S-25: A feature handoff needs the owner to say it in the receiving session, except the orchestration handover of a suspended sub-session's feature that `references/authority.md` (Handoff) describes.

**Plugin upgrades** (`## Plugin upgrades`):

- S-30: When a plugin release makes a sub-session stale, suspend it at once without waiting for a status pass, and start its fresh session through admission once the release it waits for has landed.
- S-31: A fresh session that resumes a stale sub-session this orchestrator suspended takes its feature over under the orchestration handover; any other replacement writes only after the owner hands it the feature in its own session.
- S-45: Archiving a replaced stale orchestrator needs the owner's approval; a stale sub-session is suspended, and its archive needs no other approval.

**Close-out** (`## Close-out`):

- S-36: Apart from pending or failed sessions the owner approves ending, a sub-session ends in one of three ways, and each has its own archive rule: work finished, taken over, or suspended; a pending or failed session the owner approves ending is archived under that approval and the worktree rule below, and one the owner approves recreating is taken over, so the taken-over archive rules below apply to it instead.
- S-55: Work finished: archive a sub-session only once the forge CLI shows its work item merged, or for a work item with no branch or PR that the ledger shows has nothing to merge its issue closed, or the owner has said the work is abandoned, never on the session's own report of done, and only after it has confirmed its cleanup finished; when a sub-session reports its work done and its cleanup confirmed, read the forge CLI in that turn and, once both hold, archive it in the same turn.
- S-81: Suspended: a suspended sub-session may be archived before its work is finished, but only once its handoff, naming its worktree or recording that it has none, and the handoff file's path where it wrote one, are in the workstream ledger, and only in a way that keeps its worktree, branch and uncommitted changes for the session that resumes it.
- S-57: Where the host's archive action would remove the worktree, branch or uncommitted changes of a taken-over or suspended session, or of a pending or failed session the owner approves ending, or the orchestrator cannot tell whether it keeps them, leave the session unarchived and ask the owner how to proceed, keeping its worktree, branch and uncommitted changes.
- S-82: Before archiving any sub-session, read its latest user and assistant events with the host's event tool, and leave it unarchived while it holds a pending owner conversation, listing it in the status pass table; a read that fails is unknown, and the session stays open until a later pass reads it.
- S-37: Sub-sessions send their handoffs to the orchestrator by message, and the orchestrator records each in the workstream ledger, never in `/tmp`; a suspended sub-session's handoff file stays in its own worktree's scratch directory.

S-71 adds to S-11: the live-session limit still counts every live session on the host, and the
running-session limit counts only the workstream's sub-sessions with runnable work. S-44 and S-32 stay: a
stale sub-session still writes nothing, and a stale orchestrator still hands off to the owner first.

### Orchestration handover

`references/authority.md` gains an **Orchestration handover** paragraph under Handoff, a clause in its
worktree rules that points to it, and the handover in the orchestration row's grant. The owner's request to
orchestrate is the handoff for one case only: a fresh session the orchestrator starts to resume a
sub-session the same orchestrator suspended, for the same feature, once the ledger records the suspension,
the archive and the handover. The fresh session checks the brief's ledger entry and the host's archived
state before its first write, and where the repository uses reservations it runs the existing transfer
with the ledger entry as the approval, the archive as the stop and the kept worktree as the preserved
work. A session another orchestrator suspended, a different feature or a session the host does not show
archived still needs the owner in the receiving session.

### Project procedure fields

The `## Orchestration` section gains three fields, each with the default its sentence names:
`Running-session limit` (S-71), `Suspend after` (S-73) and `Scratch directory` (S-76).

### Incident

Incident 17 records the 2026-12-11 session list and names S-55, S-71, S-73, S-79, S-80, S-30 and S-82.

### Test changes

`requiredSentences()` merges this document after the worktree start sentences. New checks assert that each
of this document's sentences is in its section with exact spelling, that the glossary rows above are in
the reference's glossary, that the reference names the eleven project procedure fields, and that seventeen
incidents map to existing IDs. An authority check asserts the handover paragraph and its three bounds
(same orchestrator, same feature, ledger record). The archive rules' replace-by-ID check moves from S-36, which this document
replaces, to S-02.

### Upgrade, rollback and delivery

The rules apply to every sub-session in the ledger once the orchestrator runs the release that carries
them. Sessions the release makes stale are suspended under the new S-30. Reverting the commit restores the
old text in the next release. Both manifests move to 0.49.0.

## Acceptance Criteria

- [ ] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
- [ ] AC-02: The reference's glossary carries this document's three glossary rows verbatim.
- [ ] AC-03: The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
- [ ] AC-04: Both plugin manifests carry the next minor version above the default branch's.
- [ ] AC-05: `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, and the orchestration row grants it.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: the merged sentence check and an exact-spelling check over this document's sentences; a copy without S-80 reports `["S-80"]`, and a copy whose S-82 drops "pending owner conversation" fails. |
| AC-02 | `tests/vh-adlc/check.test.ts`: each row is in `## Glossary`; deleting one reports it. |
| AC-03 | `tests/vh-adlc/check.test.ts`: the field list holds eleven fields, and the incident check expects seventeen rows. |
| AC-04 | `tests/vh-adlc/check.test.ts`, the existing manifest checks. |
| AC-05 | `tests/vh-adlc/check.test.ts`: the Handoff section holds the paragraph with each bound; removing any bound fails, and the orchestration row names the handover. |

## Tasks

- [ ] T1 `tests/vh-adlc/check.test.ts` - merge this document, add the exact-spelling, glossary, field and incident checks; they fail on the current reference (AC-01, AC-02, AC-03)
- [ ] T2 `plugins/vh-adlc/references/orchestrate.md` - the sentences, glossary rows, fields and incident; the T1 checks pass (AC-01, AC-02, AC-03)
- [ ] T3 both manifests and `docs/reference/compatibility.md` - 0.49.0 and a compatibility note (AC-04)
- [ ] T4 `plugins/vh-adlc/references/authority.md` - the orchestration handover and its row grant, with the T1 authority check passing (AC-05)

## Open Questions

- OQ-1 (answered): Should the owner's request to orchestrate a workstream also hand a suspended claimed feature to the fresh session that resumes it, so the owner need not say it in that session? The draft recommended keeping the owner's handoff. The owner answered on 2026-12-11, in the orchestrator's session: "recommend the opposite it should indeed count as a handover the goal is to be autonomous not just need me for useless stuff to say go ahead if the ibtebt is already clear" ("ibtebt" is a typo for "intent"). Applied as the orchestration handover, bounded to sessions the same orchestrator suspended, the same feature and a ledger record of the handover.

## Deferred

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

None outside this repository.
