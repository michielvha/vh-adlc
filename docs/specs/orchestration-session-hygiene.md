---
status: complete
status_description: "Complete. Merged in #300 (422c02c); the R-2 follow-up was accepted at f0b7f4b0 and met every criterion in implementation review R-8 at d6e8e0bb. D-01 to D-06 stay open as follow-ups."
issue: null
branch: feat/orchestration-hygiene-followup
goal: "An orchestrator keeps open only the sub-sessions that have runnable work: it archives finished ones in the same turn, suspends idle and stale ones behind a recorded handoff, and admits no more running sub-sessions than the workstream allows, so the owner never has to ask why sessions are still open."
covers:
  - docs/specs/workstream-orchestration.md
  - docs/specs/orchestration-archive-rules.md
  - docs/specs/orchestration-worktree-start.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/reference/compatibility.md
  - AGENTS.md
  - plugins/vh-adlc/knowledge.md
  - docs/concepts/orchestration.md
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
  shows its work merged and the archive keeps anything the cleanup report retained. The orchestrator no
  longer waits for a status pass.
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
  `Running-session limit`. The limit also holds when a live session's blocker clears: the orchestrator
  checks for a free slot before it tells that session anything, and with no free slot it suspends the
  session instead. A blocked sub-session that sees its blocker clear on its own still waits for the
  orchestrator's go, and an admitted session holds its slot from admission until it is suspended or
  archived. Queued work waits in the ledger, as a handoff when it already had a session.
  Status passes keep running while suspended work waits, so a cleared blocker is seen even when no
  session is live.
- Every status pass checks each live sub-session against these rules and acts on them in that turn. A
  suspension starts in that turn and is complete once the host shows the session archived.
- Each blocker is checked at the source that clears it: the forge for a PR or issue, the ledger's queue
  for an exclusive resource, the ledger for an owner answer, the release for a plugin update. A suspended
  sub-session keeps its place in a resource queue.
- Before archiving any sub-session, the orchestrator reads its latest events and leaves it open while an
  exchange with the owner there is unsettled. A handoff report does not settle it.

- The owner's request to orchestrate counts as the handover of a suspended feature. A fresh session that
  resumes a sub-session the same orchestrator suspended takes the feature over without the owner saying so
  in that session. It stays read-only until the orchestrator messages it that its ledger entry is ready,
  naming its host session ID, and the entry records the suspension, the archive and the handover to that
  ID. Where the repository uses reservations it transfers only the operation the handoff recorded for the
  suspended writer, and it uses the handover only when its own checkout's conventions name it. Any other
  change
  of writer still needs the owner in the receiving session (OQ-1, answered by the owner on 2026-12-11).

What stays: the forge check before a work-finished archive, and the rule that an archive keeps the
worktree, branch and uncommitted changes.

Planned proof is the package checker's sentence, glossary, field, incident and authority checks, and a
recorded version comparison. Nothing here has run in a live workstream; that scenario is deferred (D-01).

The central `conventions/delivery.md` (One writer per feature) says another session takes over only after
the owner confirms the earlier writer has stopped. This feature treats the owner's request to orchestrate
as that confirmation, given in advance for the bounded case. The central page names that exception from
`vhco-pro/docs` revision `bde4301` on, and this repository's `AGENTS.md` pins a revision that carries it
(R-2 F-03).

### Follow-up after implementation review R-2

The first implementation merged in #300. Implementation review R-2 met AC-01 to AC-04, found AC-05's
test too weak to fail when the authority text was weakened, and raised four should-fix findings. This
revision answers them:

- F-01: the orchestrator starts the fresh session before it can record that session's host ID, so a
  session that read its entry at once found it incomplete and would ask the owner. The fresh session now
  waits read-only for a ready message that names it, and reads its entry only after that (S-77, S-78
  and the authority paragraph).
- F-02: the status pass told dependents a blocker had cleared before admission checked the running
  cap. Admission now comes first (S-20 and S-83).
- F-03: the `AGENTS.md` pin moves to a conventions revision that carries the handover.
- F-04: R-1 reviewed `d3b14d17`, which the squash merge of #300 left outside main's history, so
  `vh-adlc fresh` reports it unreachable. This revision gets a fresh advisory review, which is the basis
  for acceptance, and R-1 stays as a historical record. The follow-up lands by merge commit so the commits
  its own reviews name stay reachable.

Spec review R-3 of this revision raised eight should-fix findings and a nit, all applied in the same
revision: the handover is bound to the reservation operation the handoff recorded (F-01) and to the
receiving checkout's conventions, with both pins moved (F-02); an admitted session holds its slot from
admission until it is suspended or archived, and a blocked session waits for the orchestrator's go (F-03);
each blocker is read at its own source and a suspended session keeps its queue place (F-04); a recorded
owner exchange still holds the archive until it is moved to the ledger with its question (F-05); a
replacement starts only after the host shows the archive (F-06); a status pass resends an undelivered
ready message (F-07); the public orchestration guide follows the release (F-08); and the reachability
promise covers only the follow-up's own reviews (F-09).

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
- The public orchestration guide, `docs/concepts/orchestration.md`, matches these rules.
- The conventions pin in `AGENTS.md` and the plugin's fallback pin in `plugins/vh-adlc/knowledge.md` move
  to a `vhco-pro/docs` revision that names the orchestration handover.

Not handled: a live scenario on a supported host, because these rules are procedure text with no
executable part and the earlier orchestration features deferred their live scenarios the same way
(R-1 F-08). Not handled: any other change of writer without the owner. Not handled: any binary or script
support; the rules are procedure text, as the rest of the orchestration reference is, so the reservation
helper does not itself check that the operation it transfers belongs to the archived session (R-3 F-01):
the fresh session compares the operation `status` reports with the one the handoff recorded.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Runnable work | A next step a sub-session can take now, without waiting on another work item, an owner answer, an exclusive resource's turn or a plugin release. |
| Suspended | A sub-session without runnable work that sent its handoff and was archived; its work item stays open in the workstream ledger until a fresh session resumes it from that handoff. Suspending a session is not parking a feature, which stays the owner's decision. |
| Pending owner conversation | The owner has written in a sub-session and that exchange is neither settled there nor moved to the workstream ledger with its outstanding question and how the owner answers it, or its latest turn asks the owner something the workstream ledger does not hold; a report to the orchestrator, a handoff included, settles neither. |

### Required sentences

Each is stated exactly in the reference, under the section its heading names. S-18, S-20, S-25, S-30, S-31,
S-36, S-37, S-45, S-55 and S-57 replace the sentences with those IDs; the rest are new. IDs S-64, S-66, S-67, S-69 and S-70 stay
unused. S-84 to S-86 come from spec review R-3.

**Admission** (`## Admission`):

- S-71: Before every start, count the workstream's running sub-sessions, those with runnable work, and start none that would bring the count above the running-session limit, three unless the project procedure sets another.
- S-83: When a recorded blocker clears for a live sub-session, check the running-session limit before telling that sub-session anything, and when the limit has no free slot, record the cleared blocker and suspend the sub-session instead of telling it to continue, so newly unblocked work waits in the queue like any other.
- S-84: An admitted sub-session holds a running slot from the admission decision until it is suspended or archived, a fresh session waiting for its ready message included, and a sub-session that sees its own blocker clear waits for the orchestrator's message before it continues.
- S-72: Queued work waits in the workstream ledger, as a suspended item with its handoff when it already had a session and as an entry admission starts when it never had one, never as an idle session.

**Status pass** (`## Status pass`):

- S-18: Run a status pass before every admission, after every sub-session report, and at least every 2 hours while any sub-session is active or the workstream ledger holds suspended work, unless the project procedure sets another interval.
- S-20: For every recorded blocker, read the source that clears it, the PR or issue state with the forge CLI, the exclusive resource's queue or the owner's answer in the workstream ledger, or the plugin release, and when it clears, tell each dependent session only after Admission has checked the running-session limit for it.
- S-80: Each status pass checks every live sub-session against the Close-out, Suspending and Plugin upgrades rules and acts in the same turn: it archives the finished, starts suspending the idle and the stale, and records the rest; a suspension is complete once the host shows the session archived.
- S-86: Each status pass finds every started fresh session whose ledger entry does not record its ready message as delivered, checks that the entry still names that session's host ID, and resends the ready message to that ID.

**Suspending** (`## Suspending`):

- S-73: Suspend a sub-session once it has had no runnable work at two status passes in a row or for 24 hours, whichever comes first, unless the project procedure sets another `Suspend after`; waiting on another work item's merge, an owner answer, an exclusive resource's turn or a plugin release all count.
- S-74: To suspend a sub-session, message it to write its handoff and report it, then archive it under the Close-out rules for a suspended session.
- S-75: The handoff names the branch and its head commit, the worktree, any slot or other provisioned resource, the reservation operation where the repository uses reservations, the evidence paths, what is done, what is left in order, and what it waits on.
- S-76: A suspended sub-session writes its handoff to a file in its worktree's scratch directory, `.tmp/` unless the project procedure sets another `Scratch directory`, only after `git check-ignore` confirms the directory is ignored, and sends the same handoff by message; a stale sub-session, or one whose scratch directory is not ignored, sends it by message only.
- S-77: The orchestrator records each handoff, and its file path where there is one, in the workstream ledger; once the blocker clears and the host shows the suspended session archived, it starts one fresh session from the handoff, in the same worktree, through admission, then records that session's host ID and the handover to it in the same entry, messages that session that its entry is ready, naming its host ID, and records the message's delivery there, and when the start's result is unknown it lists the host's sessions and settles that entry before it starts or names any other session.
- S-78: A fresh session that resumes a sub-session this orchestrator suspended takes over its feature under the orchestration handover in `references/authority.md` (Handoff), with no owner handoff of its own: the brief names the ledger entry, the session waits read-only for the orchestrator's message that the entry is ready and names its own host ID, then stays read-only until that entry records the suspension, the archive and the handover to its own host ID, uses the handover only when its own checkout's conventions name it, transfers only the reservation operation the handoff recorded, and any other change of writer still needs the owner in the receiving session.
- S-85: A suspended sub-session keeps its place in an exclusive resource's queue, and when its turn comes the orchestrator starts its fresh session through admission instead of telling a live session.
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
- S-57: Where the host's archive action would remove the worktree, branch or uncommitted changes of a finished, taken-over or suspended session, or of a pending or failed session the owner approves ending, or the orchestrator cannot tell whether it keeps them, leave the session unarchived and ask the owner how to proceed, keeping its worktree, branch and uncommitted changes; for a finished session whose cleanup report retains nothing, the cleanup it confirmed answers this.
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
the archive and the handover. The orchestrator starts the fresh session first and then records its host
session ID and the handover in the ledger entry; when the start's result is unknown it lists the host's
sessions and settles that entry before starting or naming another. Once the entry is settled, the
orchestrator messages the fresh session that its entry is ready and names its host ID. The fresh session
waits read-only for that message and reads the entry only after it arrives, so it never finds the entry
before its own host ID is in it. It then stays read-only
until the brief's ledger entry names its own host ID and the host shows the suspended session archived, and where the repository uses reservations it runs the existing transfer
with the ledger entry as the approval, the archive as the stop, the kept worktree as the preserved work
and the operation the handoff recorded as the expected operation; when `status` reports a different
operation, the feature has moved to another writer and the fresh session asks the owner. The fresh session
uses the handover only when the conventions its own checkout resolves name it in
`conventions/delivery.md` (One writer per feature); a preserved checkout that still resolves an older pin
asks the owner, as the handoff rule says. A session another orchestrator suspended, a different feature or a session the host does not show
archived still needs the owner in the receiving session. The resume skill's same-feature handoff line
points to the handover, so a resumed session reaches writer entry without another owner prompt.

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
(same orchestrator, same feature, ledger record), the wait for the ready message, and that the request is
the owner's handoff; the resume skill must name the handover. It matches each of those as a whole
sentence of the Handoff section and the whole grant clause of the orchestration row, so a mutation that
makes the ledger record optional, drops the ready message or excludes the handover from the grant fails
(R-2 AC-05). The field check reads the project procedure list itself, and incident 17
must name exactly its IDs. The archive rules' replace-by-ID check moves from S-36, which this document
replaces, to S-02.

### Upgrade, rollback and delivery

The rules apply to every sub-session in the ledger once the orchestrator runs the release that carries
them. Sessions the release makes stale are suspended under the new S-30. Reverting the commit restores the
old text in the next release. Both manifests moved to 0.49.0 in #300; the R-2 follow-up moves them to
0.50.0. The follow-up lands by merge commit, never a squash, so the commits its own reviews name stay in
main's history; R-1's target `d3b14d17` stays outside it as a historical record. The repository pin in
`AGENTS.md` and the plugin's fallback pin in `plugins/vh-adlc/knowledge.md` both move to `vhco-pro/docs`
revision `bde4301` or a later one, and the pinned docs links in the public guides follow.

## Acceptance Criteria

- [x] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
      Evidence: `tests/vh-adlc/check.test.ts` at `03592bb3`: the session hygiene sentence check matches all 26 listed IDs verbatim in their sections; the old S-20 wording, an S-78 without the ready message, and removing S-84, S-85 or S-86 each report exactly that ID. Full plugin suite `bun test tests/vh-adlc --parallel=4 --timeout 60000` under Bun 1.4.5, Linux, at `b7abf650`: 5031 pass, 30 skip, 1 fail (the owner-asks fixture pin, fixed in `03592bb3`); at `03592bb3` `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts`: 102 pass, 0 fail. Limitations: text checks only; the live scenario is D-01.
- [x] AC-02: The reference's glossary carries this document's three glossary rows verbatim.
      Evidence: the same run: the three glossary rows, including the revised Pending owner conversation row, are verbatim in `## Glossary`. Limitations: none beyond AC-01's.
- [x] AC-03: The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
      Evidence: at `9aec5045`, `bun test tests/vh-adlc/check.test.ts`: 96 pass, 0 fail. Incident 17's row is compared whole and every incident row must have exactly its three cells, so R-6's unescaped pipe that shifts the IDs out of the Rules column maps to nothing and fails, as do R-5's `S-550` and R-4's empty Rules cell. Limitations: none beyond AC-01's.
      Evidence: R-6 at `96e9deb0`: untested; the check still passed on a weakened copy.
      Evidence: at `7bf75316`, `bun test tests/vh-adlc/check.test.ts`: 96 pass, 0 fail. The Rules cell must be a list of whole `S-nn` IDs: an empty cell with the IDs in the description and R-5's `S-550` copy both map to nothing and fail. Limitations: none beyond AC-01's.
      Evidence: R-5 at `8b6af02d`: untested; the check still passed on a weakened copy.
      Evidence: at `d6ddaf61`, `bun test tests/vh-adlc/check.test.ts`: 94 pass, 0 fail. Incident 17 is read from its Rules cell only: a copy with an empty Rules cell and the seven IDs in its description yields no IDs and fails (R-4's mutation). Limitations: none beyond AC-01's.
      Evidence: R-4 at `2b5b31be`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the eleven fields are lines of the project procedure list and incident 17 names exactly S-55, S-71, S-73, S-79, S-80, S-30 and S-82. Limitations: none beyond AC-01's.
- [x] AC-04: Both plugin manifests carry the next minor version above the default branch's.
      Evidence: recorded comparison with `origin/main` fetched at `6d65f6d8`: both manifests read 0.49.0 there and 0.50.0 on the branch: same major, minor plus one, patch 0. The manifest checks pass in the run above. Limitations: no catalog install was run.
- [x] AC-05: `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
      Evidence: the same run: the orchestration authority row is compared whole, so R-6's added owner approval in its Authority cell fails, alongside the whole-section Handoff pin (R-5) and the earlier bound mutations. Limitations: changing the handover or the row needs the pinned copy updated with it, by design.
      Evidence: R-6 at `96e9deb0`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the whole Handoff section is compared with the accepted text (whitespace collapsed), so R-5's separate widening paragraph fails, as do the bound and weakening mutations from R-2 and R-4. Limitations: changing the handover now needs the pinned copy updated with it, by design.
      Evidence: R-5 at `8b6af02d`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the first bound is now the whole suspension-only sentence, and "taken over" wording is a weakener, so both R-4 broadenings ("or took over under Close-out" inside the clause, and a separate sentence for a session taken over under Close-out) fail, alongside the earlier mutations. Limitations: as before.
      Evidence: R-4 at `2b5b31be`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the Handoff paragraph holds all six whole-statement bounds and the row the whole grant clause; removing each bound reports that bound, and each weakening fails the check: the ledger record made optional (two wordings), the ready message removed, "any orchestrator" for the same orchestrator, the recorded operation replaced by the one `status` reports, the resolved-conventions condition removed, and two exclusions of the handover from the row's grant. Before the reference change at `e5f47edb` these tests failed (82 pass, 10 fail). Limitations: text checks; the reservation helper itself does not link the operation to the archived session (Scope).
- [x] AC-06: The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
      Evidence: the same run: `AGENTS.md` and `plugins/vh-adlc/knowledge.md` both pin `bde4301e1da4e73f3fb564a1323dcaa6310819f0`. Recorded in a `vhco-pro/docs` clone: `git merge-base --is-ancestor bde4301 bde4301e1da4e73f3fb564a1323dcaa6310819f0` succeeds and `conventions/delivery.md` there contains `orchestration handover`; `vh-adlc fresh` (0.49.0 binary) on this document reports `knowledge.revision` `bde4301e1da4e73f3fb564a1323dcaa6310819f0` from the repository pin. Limitations: none.
- [x] AC-07: `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
      Evidence: the same run: the guide's Status passes and Plugin upgrades sections, diagram included, are compared with the accepted text, so R-5's diagram that has the replacement ask the owner first fails, as do the R-4 mutations. Limitations: prose checks.
      Evidence: R-5 at `8b6af02d`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the guide check matches the guide's status pass and upgrade statements whole and rejects a second owner handoff; R-4's mutation (a second handoff in prose, and `U->>N: Hand over the feature in this session` in the diagram) fails it, as do telling dependents at once and an archive approval before suspending. Limitations: prose checks.
      Evidence: R-4 at `2b5b31be`: untested; the check still passed on a weakened copy.
      Evidence: the same run: the guide's Status passes section states the suspended-work interval and the admission check and no longer says "as soon as one clears"; Plugin upgrades: suspend and resume names suspension without an archive approval and the orchestration handover, and no longer has the owner hand over in the replacement session. Limitations: prose checks; the site build passed at `b7abf650`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: the merged sentence check and an exact-spelling check over this document's sentences; a copy without S-80 reports `["S-80"]`, a copy whose S-82 drops "pending owner conversation" fails, a copy of S-78 without the ready message fails, a copy of S-20 that tells dependents before Admission fails, and a copy without S-84, S-85 or S-86 reports that ID. |
| AC-02 | `tests/vh-adlc/check.test.ts`: each row is in `## Glossary`; deleting one reports it. |
| AC-03 | `tests/vh-adlc/check.test.ts`: each of the eleven fields is a `- \`Field\`:` line of the project procedure list, a field moved out of the list fails, the incident check expects seventeen rows, and incident 17 names exactly S-55, S-71, S-73, S-79, S-80, S-30 and S-82. |
| AC-04 | `tests/vh-adlc/check.test.ts`, the existing manifest checks, plus a recorded comparison with `origin/main` fetched: both manifests have its major, its minor plus one and patch 0 (0.49.0 to 0.50.0); anything else fails. |
| AC-05 | `tests/vh-adlc/check.test.ts`: the Handoff section holds each bound, the ready-message wait and the statement that the request is the owner's handoff as whole sentences, and the orchestration row holds the whole grant clause; the resume skill names the handover. Each of these mutations fails the check: the ledger record made optional, the ready message removed, the same-orchestrator bound removed, the recorded-operation bound removed, the resolved-conventions condition removed, and the handover excluded from the row's grant. |
| AC-06 | `tests/vh-adlc/check.test.ts`: both pins are the same full 40-character revision; a recorded check that `git merge-base --is-ancestor bde4301 <pin>` succeeds in a `vhco-pro/docs` clone and that `conventions/delivery.md` at the pin contains `orchestration handover`; and `vh-adlc fresh` on this document resolves that revision. |
| AC-07 | `tests/vh-adlc/check.test.ts`: the guide's Status passes section states admission before telling a dependent and passes while suspended work waits, and its Plugin upgrades section names suspension without an archive approval and the orchestration handover; the guide no longer says to tell dependents "as soon as one clears" or to hand the feature over in the replacement session. |

## Tasks

- [x] T1 `tests/vh-adlc/check.test.ts` - merge this document, add the exact-spelling, glossary, field and incident checks; they fail on the current reference (AC-01, AC-02, AC-03)
      Evidence: with the reference at `origin/main`, `bun test tests/vh-adlc/check.test.ts -t "workstream orchestration"` gave 11 pass, 8 fail, including the new sentence, glossary, field and incident checks.
- [x] T2 `plugins/vh-adlc/references/orchestrate.md` - the sentences, glossary rows, fields and incident; the T1 checks pass (AC-01, AC-02, AC-03)
      Evidence: with the new reference, `bun test tests/vh-adlc/check.test.ts`: 87 pass, 0 fail at `8bfd9c24`; 89 pass after the R-1 revision at `4fc135b5`.
- [x] T3 both manifests and `docs/reference/compatibility.md` - 0.49.0 and a compatibility note (AC-04)
      Evidence: both manifests at 0.49.0 and the compatibility note in `docs/reference/compatibility.md`; see AC-04.
- [x] T4 `plugins/vh-adlc/references/authority.md` - the orchestration handover and its row grant, with the T1 authority check passing (AC-05)
      Evidence: the authority check passes at `4fc135b5` and `422c02ce`; see AC-05.

- [x] T5 `tests/vh-adlc/check.test.ts` - whole-sentence authority checks and the four AC-05 mutations, plus the S-20 and S-78 mutations; they fail on the current reference (AC-01, AC-05)
      Evidence: at `e5f47edb`, `bun test tests/vh-adlc/check.test.ts`: 82 pass, 10 fail, including every new check.
- [x] T6 `plugins/vh-adlc/references/orchestrate.md` and `plugins/vh-adlc/references/authority.md` - S-20, S-77, S-78, S-83 and the ready-message wait; the T5 checks pass (AC-01, AC-05)
      Evidence: at `70a3df20` the T5 checks for AC-01, AC-02 and AC-05 pass; see AC-01 and AC-05.
- [x] T7 `AGENTS.md`, `plugins/vh-adlc/knowledge.md`, the pinned docs links and both manifests - both pins at a revision carrying `bde4301`, and 0.50.0 (AC-04, AC-06)
      Evidence: `01c6f30d` and the fixture pin in `03592bb3`; see AC-04 and AC-06.
- [x] T8 `docs/concepts/orchestration.md` - status passes and plugin upgrades as the reference states them, with its check (AC-07)
      Evidence: `7c66c7e6`; see AC-07.

- [x] T9 `tests/vh-adlc/check.test.ts` - the incident 17 check reads its Rules cell, the handover bound covers the whole suspension-only clause, and the guide check names the handover statements and rejects a second owner handoff; each R-4 mutation fails (AC-03, AC-05, AC-07)
      Evidence: `33dfdb3e`: each R-4 mutation fails its check; the new Close-out check failed until T10 (93 pass, 1 fail).
- [x] T10 `docs/concepts/orchestration.md` - Close-out names suspension with its ledger and worktree conditions (R-4 F-03)
      Evidence: `d6ddaf61`: 94 pass, 0 fail.

- [x] T11 `tests/vh-adlc/check.test.ts` - pin the exact normalised text of the authority Handoff section and of the guide's Status passes and Plugin upgrades sections, and accept only a Rules cell of well-formed IDs, so any weakening fails (AC-03, AC-05, AC-07)
      Evidence: `87659a11`: each R-5 mutation fails its check; 96 pass with T12.
- [x] T12 `docs/concepts/orchestration.md` - Close-out requires the event read before every archive and holds it while an owner conversation is pending (R-5 F-02)
      Evidence: `7bf75316`. The guide change was written before its check, so the check was not watched failing; it fails when the paragraph is removed.

- [x] T13 `tests/vh-adlc/check.test.ts` - pin incident 17's row and the orchestration authority row whole, require each incident row to have exactly its three cells, and pin the guide's Close-out section (AC-03, AC-05, R-6 F-03)
      Evidence: `9aec5045`: each R-6 mutation fails its check; 96 pass, 0 fail.
- [x] T14 `docs/concepts/orchestration.md` - Plugin upgrades says how Codex detects a stale session (R-6 F-01)
      Evidence: `76f8402d`; the Plugin upgrades section is pinned in T13 with this text. Written before the pin, so not watched failing.

- [x] T15 `docs/concepts/orchestration.md` and its pinned copies - the preservation rule for every archive route, staleness as a running-versus-installed version mismatch, and the replacement starting only after the host confirms the archive (R-7 F-01 to F-03)
      Evidence: `f7aba0bf`: `bun test tests/vh-adlc/check.test.ts`: 96 pass, 0 fail with the pinned guide copies updated to the corrected text.

## Open Questions

- OQ-1 (answered): Should the owner's request to orchestrate a workstream also hand a suspended claimed feature to the fresh session that resumes it, so the owner need not say it in that session? The draft recommended keeping the owner's handoff. The owner answered on 2026-12-11, in the orchestrator's session: "recommend the opposite it should indeed count as a handover the goal is to be autonomous not just need me for useless stuff to say go ahead if the ibtebt is already clear" ("ibtebt" is a typo for "intent"). Applied as the orchestration handover, bounded to sessions the same orchestrator suspended, the same feature and a ledger record of the handover.

## Deferred

- D-01: A live scenario on a supported host: a finished session closing in the same turn, a suspended session keeping a dirty worktree and resuming from it, and owner activity or a full running limit holding the action. From: R-1 F-08, stated limit. Verdict: pending.
- D-02: The status pass reads an owner answer from the ledger, while the orchestrator records answers on the work-item issue; the ledger entry should link the answer comment and the pass should read it. From: R-4 F-01, deferred because it changes S-20 and S-79 and needs a new revision and acceptance. Verdict: pending.
- D-03: S-71 counts sub-sessions with runnable work while S-84 reserves a slot for a fresh session waiting for its ready message, so the count can exceed the limit; the limit should count occupied slots from admission to confirmed suspension or archive. From: R-4 F-02, deferred for the same reason. Verdict: pending, tracked in [#310](https://github.com/michielvha/vh-adlc/issues/310).
- D-04: S-77 starts the fresh session before it records the host ID; if the orchestrator stops between the two, S-86 has no ID to resend to. The ledger should record the pending start first and reconcile it against the host's sessions on recovery. From: R-5 F-01, deferred because it changes S-77 and S-86. Verdict: pending.
- D-05: The owner-picked cleanup rule (S-59, archive rules) omits suspension from the archive cases, so a suspendable session with its handoff in the ledger still gets the abandonment question. From: R-6 F-02, deferred because it changes S-59. Verdict: pending.
- D-06: Public docs wording after R-8: the 0.49.0 compatibility paragraph should name the receiving checkout's conventions condition, the guide should label the status pass interval and the suspension threshold as defaults with their project settings, and its close-out should point to the end-of-work cleanup procedure and its dry run instead of a bare `vh-adlc clean`. From: R-8 F-01 to F-03, recorded as follow-ups because every criterion is met. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-11 | R-1 | spec | `d3b14d17` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nit |
| 2026-12-11 | R-1 | spec | `4fc135b5` | n/a | n/a | accepted by owner |
| 2026-12-11 | R-2 | implementation | `ba636dec` | gpt-6.2-sol | procedural | AC-01 to AC-04 met, AC-05 untested; 4 should-fix |
| 2026-12-12 | R-3 | spec | `e47b6051` | gpt-6.2-sol | procedural | 0 blocking, 8 should-fix, 1 nit |
| 2026-12-12 | R-3 | spec | `f0b7f4b0` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-4 | implementation | `2b5b31be` | gpt-6.2-sol | procedural | AC-01, AC-02, AC-04, AC-06 met; AC-03, AC-05, AC-07 untested; 3 should-fix |
| 2026-12-12 | R-5 | implementation | `8b6af02d` | gpt-6.2-sol | procedural | AC-01, AC-02, AC-04, AC-06 met; AC-03, AC-05, AC-07 untested; 2 should-fix |
| 2026-12-12 | R-6 | implementation | `96e9deb0` | gpt-6.2-sol | procedural | AC-01, AC-02, AC-04, AC-06, AC-07 met; AC-03, AC-05 untested; 3 should-fix |
| 2026-12-12 | R-7 | implementation | `5e2a6ae9` | gpt-6.2-sol | procedural | AC-01 to AC-07 met; 3 should-fix on the public guide |
| 2026-12-12 | R-8 | implementation | `d6e8e0bb` | gpt-6.2-sol | procedural | AC-01 to AC-07 met; 3 should-fix follow-ups on public docs |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Close-out (S-55 and S-57).
EVIDENCE: S-55 requires same-turn archive after the forge and cleanup checks. S-57 omits the finished-work route. `plugins/vh-adlc/references/loop.md:227-235` tells the worker to retain and report resources that open work still depends on. A merged work item can therefore have a valid cleanup report and a retained worktree containing uncommitted changes. A host archive that removes that worktree can erase those changes despite the summary's preservation promise.
PROPOSAL: Apply the worktree preservation check to the finished-work route before archive. If preservation is unknown or the archive would destroy retained work, leave the session open and list the reason in the status pass.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, S-25, S-31, S-78 and Orchestration handover. Acceptance Criteria and Test Plan, AC-05.
EVIDENCE: The new handover treats the archived state as confirmation that the previous writer stopped. The pinned `conventions/delivery.md:106-108` and `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:63-66` still require the owner to confirm that stop. Resume can therefore halt on the path this feature promises to continue. In a scratch copy, AC-05's selected test also passed after the handover paragraph was changed to require a fresh owner handoff.
PROPOSAL: Resolve the pinned convention conflict by recording the owner's bounded exception in the governing rules and referencing it from Resume. Exercise the normal Resume path and check that the accepted handover reaches writer entry without another owner prompt.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, S-77, S-78 and Orchestration handover. Acceptance Criteria and Test Plan, AC-05.
EVIDENCE: S-77 records the handover before starting the replacement, while `plugins/vh-adlc/references/authority.md:274-284` requires the ledger to name the exact fresh session before it writes. The procedure gives no order for binding that identity or reconciling a launch that succeeded but returned no confirmation. If the first replacement began writing and the orchestrator reassigns the entry to a second, the original worker's archive proves nothing about whether the first replacement stopped. The reservation helper verifies the supplied operation and stop attestation, but does not check the host session (`plugins/vh-adlc/scripts/ownership/handoff.ts:26-54`).
PROPOSAL: Start the replacement read-only, bind the observed host session ID to the handover, and verify that the archived worker is still the writer being replaced before enabling writes. Reconcile an uncertain start against that same ledger entry before starting or authorizing another session.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary. Scope. Design, Admission (S-71), Suspending (S-73), and Project procedure fields.
EVIDENCE: S-71 checks the running count only before a start. S-73 lets a blocked session remain live during the grace period, and `plugins/vh-adlc/references/orchestrate.md:156` tells dependent sessions as soon as a blocker clears. With a limit of three, the orchestrator can admit a third runnable session while a fourth waits for a merge. If the merge lands before that fourth session is suspended, all four become runnable without another admission check.
PROPOSAL: Apply the running limit when a live session returns from a blocker as well as when a new one starts. Keep newly unblocked work queued until it has a slot, and check this case at the configured limit.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Status pass (S-80) and Suspending (S-77).
EVIDENCE: The periodic status pass runs only while a sub-session is active (`plugins/vh-adlc/references/orchestrate.md:129`). Suspended blockers are checked on the next pass (`plugins/vh-adlc/references/orchestrate.md:193-195`). Once every sub-session is archived, an external dependency merge can leave the orchestrator with no active worker, incoming report or admission to trigger that pass.
PROPOSAL: Keep blocker checks due while the ledger contains suspended work waiting on external state. Exercise the case where the last live sub-session is archived and its dependency merges without an owner message.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Glossary (Pending owner conversation), S-74, S-79 and S-82.
EVIDENCE: The glossary checks whether the owner wrote after the worker's last report. S-74 itself asks for a new handoff report. If the owner wrote just before that report and the exchange is still open, the report moves the cutoff past the owner's message. S-82 can then allow the archive even though the summary promises to preserve an active conversation.
PROPOSAL: Track whether the owner exchange has been resolved or explicitly moved to the ledger. A handoff report alone should leave that state unchanged.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Admission (S-72), Glossary (Suspended), and Suspending (S-75 and S-77).
EVIDENCE: S-72 requires queued work to wait as a suspended item with a handoff. The glossary requires a suspended worker to have sent that handoff and been archived. A fourth new item queued under the default cap has never had a worker, branch or worktree, so it cannot produce that record or resume through S-77.
PROPOSAL: Keep a ledger entry for never-started work and send it through normal admission when a slot opens. Require a suspension handoff only for work that already had a session.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary. Acceptance Criteria and Test Plan, AC-01 through AC-05.
EVIDENCE: The five targeted package checks passed on the export. They exercise text and structure, so they can pass even if the host archives during an owner conversation, loses the worktree or fails to resume suspended work. The pinned `conventions/testing.md`, under Test against the real system, requires proof through the state the user ends in. No Test Plan row exercises that state.
PROPOSAL: Keep the package checks and add a small manual scenario on a supported host. Check that finished work closes in the same turn, suspended work preserves a dirty worktree and resumes from it, and owner activity or exhausted capacity holds the appropriate action.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design, Project procedure fields, Incident and Test changes. Test Plan, AC-03 and AC-04.
EVIDENCE: In a scratch copy, the AC-03 tests passed with `Running-session limit` moved out of the field list and incident 17 mapped only to S-07. The tests search for field names across the whole reference and accept any existing incident ID (`tests/vh-adlc/check.test.ts:760-772`). The existing manifest check accepts any version different from the default branch's (`tests/vh-adlc/check.test.ts:226-234`), so a patch bump or downgrade can pass AC-04's proof.
PROPOSAL: Check each field in the project procedure list and assert the specified IDs for incident 17. Compare both manifest versions against the actual default-branch version and require the next minor.

### R-2

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts --timeout 60000` with Bun 1.4.5 at `ba636dec` returned 97 passes and 0 failures. The checker matched all 22 sentences verbatim in their named sections and caught missing S-80, altered S-82 and superseded S-55 in its negative cases. This establishes the reference text.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts` at `ba636dec` matched all three rows verbatim in `## Glossary` and detected each row when removed from the test input.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts` at `ba636dec` found `Running-session limit`, `Suspend after` and `Scratch directory` in the project procedure list. Incident 17 maps to S-55, S-71, S-73, S-79, S-80, S-30 and S-82, all present in the merged sentence set checked against the reference.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: I read both manifests with `git show` and checked their version components. Both were `0.48.0` at `ad6c708e`, the first parent of the landing commit `422c02ce`, and both were `0.49.0` at the landing commit and at `ba636dec`. The comparison uses the pre-merge default branch.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, and the orchestration row grants it.
VERDICT: untested
EVIDENCE: The authority text at `ba636dec` contains the bounds and grant. The focused Bun test also passed two separate scratch-copy mutations. One made the ledger record optional, and the other explicitly excluded the handover from the orchestration row's grant. The test checks for phrases that occur in both versions.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md:186` and `plugins/vh-adlc/references/authority.md:279-285`.
EVIDENCE: The orchestrator starts the fresh session before writing its host ID to the ledger. A worker that reads the entry before that write sees an incomplete record and is told to ask the owner, so a normal launch can require the extra handoff the procedure was meant to remove.
PROPOSAL: Have the fresh session wait read-only for a message that its ledger entry is ready, then verify the entry, its host ID and the archive before proceeding.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md:83-87` and `plugins/vh-adlc/references/orchestrate.md:158`.
EVIDENCE: The status pass tells every dependent session as soon as its blocker clears. Admission separately says to suspend a live dependent when the cap is full. If the status pass announces a dependency merge before applying admission, the dependent can act on that message as a fourth runnable session under the default cap of three.
PROPOSAL: Check admission before notifying a live dependent that its blocker cleared. When the cap is full, record the cleared blocker and send a suspension instruction that keeps the work queued.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/authority.md:274-285` and pinned `conventions/delivery.md:106-108`.
EVIDENCE: The local handover treats the orchestration request as advance confirmation that a future suspended writer has stopped. The central page at `ad0abe541e165aef8a84c2dba682a7e51fdb2a31` still requires owner confirmation that the earlier writer has stopped before another session takes over. A worker following the pinned rule can halt even after it verifies the ledger and archive.
PROPOSAL: Resolve the conflict in the pinned conventions by recording the owner's bounded exception and adopting the revision that carries it.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/orchestration-session-hygiene.md`, Review Log.
EVIDENCE: At `ba636dec`, the pinned `vh-adlc fresh` command reports R-1 stale with `commit-unreachable` because `d3b14d17` is outside HEAD's ancestry. The planned gate passes, so an operator following both checks gets conflicting signals about the review state.
PROPOSAL: Reconcile the stale review record through the documented review process. Preserve the reviewed commits in the integration branch's ancestry on future merges.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary. Design, S-75, S-77, S-78 and Orchestration handover. Acceptance Criteria and Test Plan, AC-05.
EVIDENCE: The handover uses the archived session as proof that the previous writer stopped. The reservation procedure reads the current operation before transferring it (`plugins/vh-adlc/references/authority.md:242-264`). If the owner has since handed the feature to another writer, the fresh session can read that writer's operation and transfer it using the original session's archive as proof. `plugins/vh-adlc/scripts/ownership/handoff.ts:26-54` checks the supplied operation and stop attestation. It has no link between the operation and the archived session. AC-05 can pass with that link missing.
PROPOSAL: Bind the handover to the reservation operation observed for the outgoing writer and use that operation for transfer and retry. Require the proof to reject a handover when the reservation has moved to another writer.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary and Follow-up after implementation review R-2. Design, S-25, S-31, S-78, Orchestration handover and Upgrade, rollback and delivery. Acceptance Criteria and Test Plan, AC-06. Task T7.
EVIDENCE: `AGENTS.md:4` still pins `ad0abe541e165aef8a84c2dba682a7e51fdb2a31`. At that revision, `conventions/delivery.md:106-108` requires owner confirmation that the earlier writer stopped. T7 plans a pin change, but AC-06 can pass while a resumed feature's preserved checkout still resolves the old pin. `internal/knowledge/knowledge.go:157-196` gives that checkout's pin precedence over the plugin pin, and `plugins/vh-adlc/references/loop-settings.md:231-241` says reading a newer instruction file from the default branch leaves the resolved pin unchanged.
PROPOSAL: Describe the pin upgrade as planned and make the bounded handover depend on the receiving checkout's resolved convention. Update and verify the plugin fallback and the repository pin, and specify how Resume proceeds when a preserved checkout still resolves the older rule.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal. Owner summary and Follow-up after implementation review R-2. Design, Glossary and S-20, S-71, S-72, S-77, S-78 and S-83. Test Plan, AC-01.
EVIDENCE: S-20 and S-83 check the limit before the orchestrator sends a message. The live worker has no instruction to wait for admission after observing the blocker clear on its own. With three admitted workers, a fourth worker that sees its dependency merge during the suspension grace period can continue before a message arrives. A fresh worker awaiting its ready message also has no runnable work under the glossary, so a later start can take its slot before it is activated.
PROPOSAL: Make admission an explicit permission to start or resume runnable work. Count the slot from the admission decision through activation, and require a blocked worker to wait for that permission even if it observes the blocker clear.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary. Design, Status pass and Suspending (S-20, S-73, S-77 and S-79).
EVIDENCE: S-73 makes an exclusive resource queue a reason to suspend, and S-79 does the same for an owner question. S-20 instructs the status pass to read every blocker's PR or issue state. A free test lane or an owner answer recorded in the ledger can leave the forge state unchanged. The existing queue instructions send the next live worker its turn (`plugins/vh-adlc/references/orchestrate.md:122-125`). They give no resume path for the archived worker at the head of the queue.
PROPOSAL: Have the status pass check the source that clears each blocker. Specify how a suspended worker keeps its queue position and receives its turn after admission.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary. Design, Glossary and S-74, S-79 and S-82.
EVIDENCE: The summary says an unsettled owner exchange keeps the session open. The glossary clears the protection once the exchange is recorded in the ledger. An orchestrator can record that the owner and worker are still discussing a decision, then archive the session under S-82 because the exchange has been recorded.
PROPOSAL: Keep the archive hold until the exchange is settled or explicitly moved to the workstream, with the outstanding question and how the owner can answer it recorded there.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary. Design, Glossary and S-74, S-77, S-80, S-81 and S-82.
EVIDENCE: S-80 requires suspension in the status pass's turn, and the glossary says suspension is complete when the old session is archived. S-74 first requests a handoff, which can arrive on a later turn. S-77 ties the new start to a recorded handoff and a cleared blocker, even though S-82 can still hold the old session open after both are present. A careful reader can start a replacement that waits read-only in a worktree still occupied by the outgoing worker.
PROPOSAL: Require the pass to request suspension in that turn, then record it as complete when the archive is confirmed. Make that confirmation a prerequisite for starting a replacement from the handoff.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary and Follow-up after implementation review R-2. Design, S-77, S-78 and Orchestration handover.
EVIDENCE: S-77 has a recovery rule for an uncertain launch. If the launch succeeds and the ledger update lands but the ready message fails, S-78 keeps the worker read-only. The entry can already look handed over on the next pass, with no instruction to detect the undelivered message and resume from that point.
PROPOSAL: Make each status pass reconcile a started replacement that is still waiting for its ready message. Recheck the existing handover and resend to the same session ID while the entry still names it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Scope. Design, Upgrade, rollback and delivery. Frontmatter covers. Acceptance Criteria and Test Plan.
EVIDENCE: `docs/concepts/orchestration.md:99-109` tells operators to notify dependents immediately when a blocker clears and to run periodic passes only while a sub-session is active. Its upgrade sequence at lines 121-140 asks for archive approval and a fresh owner handoff. Those instructions contradict S-18, S-20, S-30, S-45 and S-78. Every proposed check can pass while those instructions remain in the public guide.
PROPOSAL: Include the orchestration guide in the covered paths and update its status-pass and upgrade instructions to match the release.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Follow-up after implementation review R-2. Design, Upgrade, rollback and delivery.
EVIDENCE: The delivery plan says the follow-up merge will keep every commit in the Review Log in main's history. GitHub's comparison of `d3b14d17` to the #300 landing commit `422c02ce` reports diverged histories. A merge of the follow-up preserves its own reviewed commits and leaves the historical R-1 target outside that ancestry. [GitHub commit comparison](https://github.com/michielvha/vh-adlc/compare/d3b14d17...422c02ce)
PROPOSAL: Limit the reachability promise to the follow-up's review commits and retain R-1 as a historical record.

### R-4

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts` passed all 102 tests on Bun 1.4.5 at `2b5b31be`. The checker matched all 26 required sentences verbatim under their named headings. I stopped the broader suite after repeated triage confinement failures. The YAML confinement check also failed at the merge base `6d65f6d8`.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: The package checker at `2b5b31be` found all three exact rows under `## Glossary` and detected each row's deletion.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: untested
EVIDENCE: The field and incident checks passed at `2b5b31be`. In a scratch copy, `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-03'` still passed all three checks with an empty Rules cell and the seven IDs mentioned only as examples in the incident description. The checks accept a row with no rule mapping.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: `git ls-remote` identified upstream `main` at `77ddb4ec`. Reading both manifests there returned `0.49.1`. Both manifests at `2b5b31be` returned `0.50.0`, the next minor version.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
VERDICT: untested
EVIDENCE: Both authority checks passed at `2b5b31be`. In a scratch copy, I broadened the handover to include sessions taken over under Close-out. `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-05'` still passed both checks, leaving the suspension-only bound unguarded.

CRITERION: AC-06 The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
VERDICT: met
EVIDENCE: Both files at `2b5b31be` pin `bde4301e1da4e73f3fb564a1323dcaa6310819f0`. `vh-adlc fresh` resolved it from `AGENTS.md`, and `vh-adlc knowledge` resolved the same revision from the plugin pin in a scratch repository without a repository pin. The cached `conventions/delivery.md:106` names the orchestration handover under One writer per feature.

CRITERION: AC-07 `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
VERDICT: untested
EVIDENCE: The guide check passed at `2b5b31be`. In a scratch copy, I changed the guide and its diagram to require a second owner handoff even for an eligible replacement. `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-07'` still passed because the guide retained the phrase `orchestration handover`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Status pass and Communication and stops
EVIDENCE: Line 162 checks the ledger for an owner answer. Line 213 records the answer on the work-item issue when one exists. A suspended item can stay blocked after its owner has answered.
PROPOSAL: Record the answer comment's link in the suspended item's ledger entry and have the status pass check the linked answer.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Admission
EVIDENCE: Line 83 counts sessions with runnable work. Line 89 reserves a slot for a replacement waiting for its ready message. With two runnable sessions and one replacement waiting, counting only runnable work can admit a fourth slot holder under the default cap of three.
PROPOSAL: Count occupied slots from admission through confirmed suspension or archive. When a blocker clears, let a session continue in the slot it already holds.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md`, Close-out
EVIDENCE: The guide at line 165 lists only finished work and takeover as ways a session can end. `plugins/vh-adlc/references/orchestrate.md:275` gives suspension its own archive rule so unfinished work can resume from a recorded handoff.
PROPOSAL: Add suspension to the Close-out section and state the ledger and worktree preservation conditions.

### R-5

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` at `8b6af02d` passed all 104 tests on Bun 1.4.3 after I supplied the scratch clone's missing `origin/main` ref. The checker matched all 26 sentences verbatim under their required headings.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: The checker at `8b6af02d` matched all three rows verbatim under `## Glossary` and detected each row's deletion.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: untested
EVIDENCE: `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-03'` at `8b6af02d` verified the fields and rejected an empty Rules cell. All three checks still passed in a scratch copy where incident 17 mapped to the nonexistent `S-550`. The parser reads its `S-55` prefix as a valid ID.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: `git ls-remote` identified GitHub's default branch as `main` at `77ddb4ec`. I fetched it into the scratch clone because the dispatch clone points to a local mirror. `git show` returned `0.49.1` in both manifests at `77ddb4ec` and `0.50.0` in both at `8b6af02d`.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
VERDICT: untested
EVIDENCE: `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-05'` at `8b6af02d` rejected broadening the grant inside its opening sentence. Both checks passed when a separate paragraph under Handoff extended the grant to sessions archived under Close-out's Taken over rule. The checker reads only the first handover paragraph.

CRITERION: AC-06 The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
VERDICT: met
EVIDENCE: The pin check passed at `8b6af02d`. Both files name `bde4301e1da4e73f3fb564a1323dcaa6310819f0`, and `vh-adlc fresh` resolved that revision from `AGENTS.md`. The cached `conventions/delivery.md:106` names the orchestration handover under One writer per feature.

CRITERION: AC-07 `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
VERDICT: untested
EVIDENCE: `bun test tests/vh-adlc/check.test.ts -t 'session hygiene AC-07'` at `8b6af02d` rejected the earlier diagram wording that asked the owner to hand over the feature. Both checks passed in a scratch copy where the diagram told the replacement to ask the owner to confirm the feature was theirs and to continue only after confirmation.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Status pass and Suspending
EVIDENCE: Line 190 starts the replacement before recording its host ID. If the orchestrator stops between those steps, the replacement waits read-only and the resend rule at line 144 requires the ID that was never recorded.
PROPOSAL: Record the pending start in the ledger before asking the host to start the session. On recovery, reconcile that entry with the host's session list before admitting another replacement.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md`, Close-out
EVIDENCE: The archive instructions at lines 165 to 175 omit the event check at `plugins/vh-adlc/references/orchestrate.md:279`. An operator following the guide can archive a session while the owner still has an unresolved exchange there.
PROPOSAL: State that every archive requires a successful read of the latest events and must wait while an owner conversation is pending.

### R-6

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` passed all 106 tests at `96e9deb0`. The checker matched all 26 sentences verbatim under their specified headings. Removing S-86 from a scratch copy failed the check.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: The checker at `96e9deb0` matched all three rows verbatim under `## Glossary`. Removing the Pending owner conversation row from a scratch copy failed the check.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: untested
EVIDENCE: All three AC-03 checks passed at `96e9deb0` and rejected `S-550` in place of `S-55`. They also passed in a scratch copy where an unescaped pipe in incident 17's description pushed the IDs out of the Rules column. Bun's Markdown renderer showed prose in the Rules cell. The checker reads the last pipe-delimited cell, so it still found the displaced IDs.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: `git ls-remote --symref` identified GitHub's default branch as `main` at `77ddb4ec`. `git show` returned `0.49.1` for both manifests there and `0.50.0` for both at `96e9deb0`.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
VERDICT: untested
EVIDENCE: All three AC-05 checks passed at `96e9deb0`. They rejected the R-5 expansion in the Handoff section. All three still passed when I added a requirement in the orchestration row's Authority needed cell for the fresh session to obtain the owner's approval in that session before taking over. The check accepts the grant phrase even when the row requires a second approval.

CRITERION: AC-06 The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
VERDICT: met
EVIDENCE: The pin check passed at `96e9deb0`. Both files name `bde4301e1da4e73f3fb564a1323dcaa6310819f0`, and the dispatched binary's `fresh` command resolved that revision from `AGENTS.md`. Lines 106 to 111 of the cached `conventions/delivery.md` name the orchestration handover under One writer per feature.

CRITERION: AC-07 `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
VERDICT: met
EVIDENCE: All three AC-07 checks passed at `96e9deb0`. The guide states each of the four rules. In a scratch copy, the check failed when the upgrade diagram told the replacement to obtain the owner's confirmation before continuing. This was a check of the guide text and diagram source.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:134`, Plugin upgrades
EVIDENCE: The guide says `plugin.stale` turns true after a new release. `plugins/vh-adlc/scripts/loop/plugin-version.ts:43` returns `stale: false` for Codex sessions, and the Codex cases in `bun test tests/vh-adlc/loop/plugin-version.test.ts` passed at `96e9deb0`. A Codex operator following the guide can wait for a signal that never arrives.
PROPOSAL: Describe automatic detection for Claude Code and the operator-confirmed version mismatch that triggers the same suspension procedure in Codex.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md:281`, Close-out
EVIDENCE: The owner-picked cleanup procedure omits suspension from the eligible archive cases. It tells the orchestrator to ask whether open work is abandoned even when the session is eligible for suspension and its handoff is already in the ledger.
PROPOSAL: Include suspension in the cleanup procedure and apply the existing handoff, preservation and owner-conversation checks.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/check.test.ts:1118`, public guide Close-out check
EVIDENCE: The Close-out test passed when I changed the guide in a scratch copy of `96e9deb0` to permit archiving during an unsettled owner exchange. The check covers reading the events and keeping the session open when the read fails, but has no assertion for the hold after a successful read.
PROPOSAL: Check that the guide requires the session to stay open while an owner exchange is unsettled. Verify that removing that requirement fails the check.

### R-7

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts` passed all 96 tests at `5e2a6ae9`, including the exact section and spelling checks for all 26 sentences. Changing S-80 in a scratch copy failed the check. The initial checker run briefly created and removed its adopter-scan fixture inside the review clone. I reran the checker in a scratch copy and verified that the review clone was clean and its index and refs matched their original hashes.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: The glossary check in `bun test tests/vh-adlc/check.test.ts` passed at `5e2a6ae9` and rejected deletion of each row. Renaming Pending owner conversation in the scratch copy also failed the check.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: met
EVIDENCE: All three AC-03 checks passed at `5e2a6ae9`. In the scratch copy, moving `Running-session limit` out of the field list failed the field check. Adding an unescaped pipe to incident 17 or changing `S-55` to `S-550` failed the incident checks.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: `git ls-remote --symref` reported GitHub's default branch as `main` at `77ddb4ec`. `git show` returned `0.49.1` for both manifests there and `0.50.0` for both at `5e2a6ae9`. Both comparisons passed the major, minor and patch check.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
VERDICT: met
EVIDENCE: All three AC-05 checks passed at `5e2a6ae9`, including the Handoff bounds, the authority row and the Resume reference. Removing the ready-message wait or adding a second owner approval to the authority row failed the checker in the scratch copy. These checks cover procedure text.

CRITERION: AC-06 The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
VERDICT: met
EVIDENCE: The pin check passed at `5e2a6ae9`. Both files name `bde4301e1da4e73f3fb564a1323dcaa6310819f0`, and the dispatched binary's `fresh` command resolved it from `AGENTS.md`. The cached `conventions/delivery.md:106` names the bounded orchestration handover under One writer per feature.

CRITERION: AC-07 `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
VERDICT: met
EVIDENCE: All three AC-07 checks passed at `5e2a6ae9`. The scratch checker failed when the guide told dependents before checking admission or when the upgrade diagram made the replacement ask the owner for a second handoff. The Close-out check also failed when the guide allowed archiving during an unsettled owner exchange. These checks cover prose and diagram source.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:168`, Close-out
EVIDENCE: The finished-work bullet tells the reader to archive once cleanup finishes. `plugins/vh-adlc/references/orchestrate.md:277` requires leaving the session open if archive would remove a retained worktree, branch or uncommitted changes, or if preservation is uncertain. The guide states that safeguard for takeover and suspension but omits it for finished work.
PROPOSAL: State the preservation rule for every archive route. Tell readers to leave the session open and ask the owner when the archive might remove retained work.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:134`, Plugin upgrades
EVIDENCE: The guide says a new release makes running sessions stale. `plugins/vh-adlc/scripts/loop/plugin-version.ts:45` checks the applicable local install record in Claude Code. The tests for a matching install, a missing install record and a version mismatch passed at `5e2a6ae9`. A published release alone leaves a session on a matching local install eligible to keep working.
PROPOSAL: Say that Claude Code reports stale when the running and locally installed versions differ. For Codex, name the two versions the operator compares.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:120` and `docs/concepts/orchestration.md:147`, Status passes and Plugin upgrades
EVIDENCE: The status-pass prose names a cleared blocker and a free slot as the conditions for starting a replacement. The diagram shows the replacement starting after the archive request and checking the archive itself. `plugins/vh-adlc/references/orchestrate.md:190` requires the orchestrator to see the archived state before starting the replacement. Following the guide can leave a newly started session waiting on an archive the host has yet to confirm.
PROPOSAL: Add host confirmation of the archive before replacement admission in the prose and the diagram.

### R-8

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with exact spelling.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed all 96 tests under Bun 1.4.5 in a scratch copy of `d6e8e0bb`. The exact-spelling check verified all 26 sentences in their required sections and failed when I removed S-80. This verifies procedure text. The review clone's working tree, index and refs remained unchanged.

CRITERION: AC-02 The reference's glossary carries this document's three glossary rows verbatim.
VERDICT: met
EVIDENCE: The glossary check passed at `d6e8e0bb` and exercised deletion of each row. Removing Pending owner conversation from the scratch copy also failed the checker.

CRITERION: AC-03 The reference names the three new project procedure fields, and incident 17 maps to sentence IDs that exist.
VERDICT: met
EVIDENCE: The checker passed the field list, incident 17's exact mapping and the check that all mapped IDs exist at `d6e8e0bb`. Moving `Running-session limit` out of the list and shifting incident 17's Rules cell with an extra pipe each failed the relevant check in the scratch copy.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's.
VERDICT: met
EVIDENCE: `git ls-remote --symref` reported GitHub's default branch as `main` at `77ddb4ec`. `git show` returned `0.49.1` for both manifests there and `0.50.0` for both at `d6e8e0bb`. Both comparisons passed the same-major, minor-plus-one and patch-zero checks.

CRITERION: AC-05 `plugins/vh-adlc/references/authority.md` (Handoff) states the orchestration handover, bounded to a sub-session the same orchestrator suspended, the same feature and a ledger record of the suspension, archive and handover, with the fresh session waiting read-only for the orchestrator's ready message that names it, and the orchestration row grants it.
VERDICT: met
EVIDENCE: The Handoff, authority row and Resume checks passed at `d6e8e0bb`. Removing the ready-message wait failed the Handoff check. Adding a second owner approval to the orchestration row failed the full authority check. This verifies procedure text.

CRITERION: AC-06 The repository's `AGENTS.md` and the plugin's `plugins/vh-adlc/knowledge.md` pin the same `vhco-pro/docs` revision, and that revision's `conventions/delivery.md` names the orchestration handover under One writer per feature.
VERDICT: met
EVIDENCE: The pin check passed at `d6e8e0bb`. Both files name `bde4301e1da4e73f3fb564a1323dcaa6310819f0`, and the dispatched binary's `fresh` command resolved it from `AGENTS.md`. The cached `conventions/delivery.md:106` names the bounded orchestration handover under One writer per feature.

CRITERION: AC-07 `docs/concepts/orchestration.md` describes status passes and plugin upgrades as the reference does: admission before a dependent hears its blocker cleared, passes while suspended work waits, stale sessions suspended without an archive approval, and the replacement taking over under the orchestration handover.
VERDICT: met
EVIDENCE: The guide checks passed at `d6e8e0bb`. Telling a dependent before checking admission and removing host confirmation of the archive from the upgrade diagram each failed the checker in the scratch copy. `bun test tests/vh-adlc/loop/plugin-version.test.ts` also passed all 11 tests, including the Claude Code mismatch and Codex cases. The guide checks cover prose and diagram source.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/reference/compatibility.md:142`, Workstream orchestration
EVIDENCE: The 0.49.0 paragraph says the owner no longer confirms the handover in the receiving session. The 0.49.0 plugin at `422c02ce` still used fallback pin `ad0abe541e165aef8a84c2dba682a7e51fdb2a31`. The 0.50.0 paragraph correctly says that a receiving checkout on an older pin needs owner confirmation. A reader using the 0.49.0 fallback could rely on the earlier paragraph to skip that confirmation.
PROPOSAL: Qualify the 0.49.0 handover claim with the receiving checkout's conventions requirement.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:101` and `docs/concepts/orchestration.md:118`, Status passes
EVIDENCE: The guide gives two hours as the status-pass interval and two passes or 24 hours as the suspension threshold. The reference at `plugins/vh-adlc/references/orchestrate.md:133` and `plugins/vh-adlc/references/orchestrate.md:182` applies those defaults only when the project procedure leaves the corresponding settings unset. A reader following the guide could suspend a session earlier than the project allows.
PROPOSAL: Label both timings as defaults and name the project setting that overrides each one.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/concepts/orchestration.md:188`, Close-out
EVIDENCE: The guide tells the orchestrator to run `vh-adlc clean` after the last merge. `plugins/vh-adlc/references/loop.md:227` requires preserving resources that open work still depends on and running a dry run before applying cleanup. Following the guide can skip the check that should stop cleanup when the dry run reports a failure.
PROPOSAL: Link to the end-of-work cleanup procedure and say to apply cleanup only after its dry run passes.

## Sources

None outside this repository.
