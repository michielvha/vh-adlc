---
status: draft
status_description: "Reopened on 2026-12-29 to drop the running-slot changes the program now enforces"
issue: null
branch: feat/orchestration-relay-and-stop-rules
goal: "An orchestrator's workstream no longer loses turns to a forwarded result the receiver already had, a message that contradicts a brief, a session stopped by a limit that nobody reports, an acceptance nobody is sure who records, or a running-session count that admits one too many."
covers:
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - docs/concepts/orchestration.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Orchestration rules for relays, brief changes and stopped sessions

Twelve sentences in the orchestration reference, five of them replacing existing ones. They cover five gaps
seen in running workstreams. No command, no setting and no script changes.

## Context

### Owner summary

Five things went wrong, or went unanswered, in workstreams run with the orchestration rules.

A review service sent each result to the author and a summary to the orchestrator, and the orchestrator
forwarded several summaries to authors who already had the result. A worker with a specs-only brief was
asked to implement, a worker that never merges was told to merge once green, and a third got "never skip
hooks" with no scope; each had to stop and ask. Three workers stopped within seconds of each other on a
spend limit and no message reached the orchestrator, and a worker whose sign-in had expired was found two
days later. Sub-sessions disagreed on whether your answer, relayed by the orchestrator, lets them record an
acceptance (#191). And the limit on running sessions counts only sessions with runnable work, while a fresh
session holds a slot before it has any, so a fourth session can start under a limit of three (#310).

The fix is wording. A message that delivers a result says what it answers and which sessions already have
that result, and it is passed on only to the others. A brief changes only by a message that names the old
rule and states the new one; the orchestrator can change coordination that way, but a wider scope or an
exception to a rule needs your decision, which the worker reads in the dated record and never takes from a
quotation in a message. A worker keeps its handoff file current once it has started, so a turn that ends
without warning leaves it behind. Each status pass reads the host's own record of every session and tells
you once about a stopped one; the orchestrator tells it to continue only after your word or the host shows
the cause gone. Where the host can schedule a wake-up, the orchestrator keeps one scheduled for its next
pass. The running-session limit counts occupied slots.

On who records an acceptance you gave in the orchestrator's session, you decided on 2026-12-25: "accept
orchestration relay and stop rules at 22a581b2 with Q1: C". The session that heard you records it. The
orchestrator commits the acceptance row for a document that is not claimed yet, with your words in the
commit message, and changes no status; a relayed answer never lets a worker write that row; for a claimed
feature you accept in its owning session. S-02 and S-97 in Design are written for that answer and stand as
they are. It needs no change to the shared conventions, and it settles #191.

What this leaves unsolved: a stop is noticed at the next status pass that succeeds, and a wake-up helps
only where the host offers one, it was registered before the turn was cut off, and the scheduled turn is
not stopped by the same cause. Otherwise a stopped orchestrator is noticed by you. The proofs below check
the wording; none shows that a session follows it.

Nothing is built; the checks in the Test Plan are planned. One advisory review of record has run (R-1, 11
should-fix and 2 nit) and is applied. Accepting this document authorises implementing it on a feature
branch; merging and releasing stay separate.

### Background

Harm: each gap costs owner or session turns, and two of them cost time nobody sees. A stopped session waits
until someone looks, two days in one reported case. A disputed acceptance is asked twice or stays
uncertain. The incidents come from the reported workstreams of one adopter; how often they recur elsewhere
was not measured.

The simplest alternative without machinery is what this document does: state the rules. What rules alone
leave unsolved is detection time for a stopped session, bounded by the next successful status pass, and a
stopped orchestrator where no wake-up fires. A watcher process that polls session records would narrow the
first; the hosts' own scheduled wake-ups already do that where they exist, so no watcher is added.

Measured at `740b8bba`, and reported by the operator of the largest adopter's workstream for 2026-12-25:

- S-71 counts "the workstream's running sub-sessions, those with runnable work"
  (`plugins/vh-adlc/references/orchestrate.md:92`), S-84 says an admitted sub-session "holds a running slot
  from the admission decision until it is suspended or archived, a fresh session waiting for its ready message
  included" (`:98`), S-83 checks the limit again when a blocker clears (`:96`), and S-20 tells each dependent
  session "only after Admission has checked the running-session limit for it" (`:180`). #310 records the
  consequence: two runnable sessions and one waiting for its ready message let admission start a fourth.
- S-24: "Record each owner answer, dated, as a comment on the work item's issue ... and point the
  sub-session there" (`plugins/vh-adlc/references/orchestrate.md:295`). The conventions: "The owner accepts
  the resulting commit in session" and "an issue comment never changes a status"
  (`conventions/feature-documents.md:358-363` at `vhco-pro/docs@6be2e061`). #191 records three sub-sessions
  that accepted on a relayed answer and a fourth that refused the same relay.
- S-02 lists the orchestrator's writes: the ledger, "dated owner-answer comments on work-item issues", its
  own harm statements and handoffs, and archiving (`plugins/vh-adlc/references/orchestrate.md:36`). An
  acceptance row is not among them. Every spec and review-recording write goes through the feature writer
  entry first (`plugins/vh-adlc/references/authority.md:159-183`).
- The brief "names the work item, its scope, the recorded decisions" (S-16, `:139`) and the sub-session
  "verifies the brief's claims before acting on them" (S-17, `:146`). Nothing says how a brief changes. Scope
  and "any change to or bending of a rule in the repository's instruction files" go to the owner (S-03,
  `:43`).
- A status pass records "the state each sub-session shows on the host: working, idle, pending, failed or
  archived" (`:156`). Nothing says to read why a session is idle or failed. Recreating a pending or failed
  session needs the owner's approval (`:106`), and a failed session is not suspended (`:280-281`).
- A sub-session writes its handoff file when it is suspended (S-76, `:270`), is taken over or is stale
  (`:322`, `:357`). No rule leaves a current handoff behind when a turn ends without warning. A fresh worker
  stays read-only until its ready message (`:127`), and a stale session writes nothing (`:318`).
- A paused Goal stops automatic Goal work (`:224-253`).
- Reported: the three workers stopped by the spend limit showed status idle with the host's failed marker
  and the limit's message in their record; their notes were current, so one message each continued them
  after the owner reset the limit. The worker with the expired sign-in was found two days later.
- Reported: the forwarding stopped once the review service wrote in each message that the author had the
  result. In all three brief cases a plain statement naming the old rule and the change settled it, and the
  refusal to implement on a specs-only brief was right.

Native feature check: a scheduled wake-up is a host feature, a scheduled message or task in the session's
own harness. The rule uses it where it exists and adds nothing where it does not. Reading a session's
record is the host's own session tool, which the status pass already uses.

## Scope

In scope:

- Seven new sentences and five replaced ones in `references/orchestrate.md`, two of the twelve as the answer
  to Q1 fixes them, with the short explanations around them, three new incident rows, and the
  `Running-session limit` field's wording.
- The orchestration row of the authority table, under the answer to Q1.
- The orchestration concept page.
- The sentence checker reading this document after the earlier ones, the existing checks that pin text this
  feature changes, and both plugin manifests' version.
- Closing #191 and #310 follows from the merge.

Out of scope, by name:

- A watcher, a command or a setting.
- #295, checks after a merge, which has its own draft (`post-merge-watch-example.md`).
- Requests still in flight when the orchestrator acts on a work item, such as a test run on a commit that is
  merged meanwhile. It happened once and cost one cancelled request.
- Not handled: a live scenario on a supported host, as in the earlier orchestration features.
- Not handled: a stopped orchestrator where no wake-up fires, and a wake-up that the same limit or sign-in
  failure stops. The owner notices those.
- Not handled: a sub-session that may not write, because it is stale or has no ignored scratch directory.
  It keeps no file, and after a sudden stop its last report is all there is.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Running slot | What an admitted sub-session holds from the admission decision until the host shows it suspended or archived, or its start is confirmed to have created no worker |
| Stopped | A live sub-session whose last turn ended in an error, a usage or spend limit, or an expired sign-in, as the host's own record of the session shows |

### Required sentences

Each is stated exactly in the reference, on one line, under the section its heading names. S-20, S-71,
S-83 and S-84 replace the sentences with those IDs. S-90, S-91 and S-93 to S-96 are new; S-92 is not used.
S-02, a replacement, and S-97, new, depend on the answer to Q1 and are written here for its recommended
answer.

**Decision boundary** (`## Decision boundary`):

- S-02: The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.

**Admission** (`## Admission`):

- S-71: Before every start, count the workstream's sub-sessions that hold a running slot and start none that would bring the count above the running-session limit, three unless the project procedure sets another.
- S-83: When the last recorded blocker clears for a live sub-session whose ready message is recorded as delivered and which is not stopped, tell it once to continue in the running slot it already holds.
- S-84: An admitted sub-session holds a running slot from the admission decision until the host shows it suspended or archived or its start is confirmed to have created no worker, whether it has runnable work, waits for its ready message or waits on a blocker; while a start's result is unknown the slot stays held, and a sub-session that sees its own blocker clear waits for the orchestrator's message before it continues.

**The brief** (`## The brief`):

- S-91: A brief changes only by a message from the orchestrator that names the rule or scope it replaces and states the new one with its limits; such a message changes coordination within the orchestrator's own grant only, a wider scope or an exception to a rule needs the owner's decision, which the sub-session reads in the dated record and never takes from a quotation, and a sub-session that gets an instruction neither its brief nor such a record covers holds that action, asks, and goes on with its other work.

**Status pass** (`## Status pass`):

- S-20: For every recorded blocker, read the source that clears it, the PR or issue state with the forge CLI, the exclusive resource's queue or the owner's answer in the workstream ledger, or the plugin release, and when it clears, tell a live dependent session to continue as Admission says for a cleared blocker and resume a suspended one only through admission.
- S-93: Each status pass reads the host's own record of every live sub-session and records as stopped one whose last turn ended in an error, a usage or spend limit or an expired sign-in, with the host's message and any reset time it gives, reports each newly stopped session to the owner once, and counts a stopped session as neither working nor finished.
- S-94: A stopped sub-session keeps its running slot and its work item until the owner's recorded word or the host's own record shows the cause gone, which the orchestrator then treats as a cleared blocker; restarting, recreating or archiving it stays under the rules for pending and failed sessions.
- S-96: While coordination is active and no pause applies, the orchestrator keeps at most one wake-up scheduled for its next status pass where the host can schedule one, and checks that it was registered.

**Suspending** (`## Suspending`):

- S-95: Once its ready message has arrived, a sub-session that may write keeps the handoff this section describes current in the same file whenever one of its facts changes, so that a turn that ends without warning leaves it behind.

**Communication and stops** (`## Communication and stops`):

- S-90: A message that delivers a result names the request and the exact commit or item it answers and every session already known to have that result, also by a separate message, and a session passes the result on only to a session not named there.
- S-97: The session in which the owner gave an acceptance records it: for a feature document without a `branch` field the orchestrator, after the feature writer entry, commits the acceptance row with the owner's words in the commit message and changes no status, a relayed acceptance never lets a sub-session write that row, the session that continues the feature moves its status only on a passing gate, and for a claimed feature the owner accepts in its owning session.

### How the rules fit together

Slots. S-84 says when a slot is taken and given back, and S-71 now counts the same thing, so the count can
no longer be lower than the number of slots held. A start that is confirmed to have created no worker gives
its slot back; a start whose result is unknown keeps it until the orchestrator has reconciled it, as the
existing rule for an unknown start already requires. A blocked live session keeps its slot until S-73
suspends it. S-83 is the one continuation rule: S-20 points at it for a cleared blocker, and S-94 turns a
stop whose cause is gone into a cleared blocker. A suspended item still goes through admission. The
paragraph after S-84 in the reference, which says the limit counts only sessions with runnable work, and
the `Running-session limit` field are reworded to say occupied slots.

| Case | Result |
| --- | --- |
| Limit three, two sessions working, one fresh session waiting for its ready message | No start |
| Limit three, two working, one blocked and not yet suspended | No start |
| The blocked one is suspended and the host shows it archived | One start allowed |
| A start is rejected and the host shows no worker | Its slot is free again |
| A start's result is unknown | The slot stays held until it is reconciled |
| A live session's blocker clears while three slots are held, one of them its own | It is told to continue |
| The same, but it still waits for its verified ready message | Not told to continue yet |
| Three working sessions, one of them stopped by a spend limit | No start: the stopped session keeps its slot |

Stops. S-93 rides on the status pass that already lists every sub-session; it adds reading why a session is
idle or failed, and it reports a stop once, not at every pass. S-94 does not let the orchestrator restart
anything: it messages the same session, and only when the owner said the cause is gone or the host shows
it, because the last error by itself does not show that a limit was reset. S-95 reuses the handoff of S-75
and its file of S-76 and adds only when it starts and when it is refreshed; a session that may not write
keeps none. S-96 adds one scheduled wake-up, never a stack of them, and yields to a paused Goal.

Briefs. S-91 covers all three reported cases. The orchestrator may re-sequence and re-scope within what
the owner already allowed. A wider scope, a merge instruction and an exception to a hook rule are the
owner's under S-03 and the authority table; the worker reads the decision where S-24 has it recorded, and a
rule that needs the owner in the session itself stands. The worker holds only the disputed action.

Results. S-90 asks the sender to say who already has the result, which is what stopped the forwarding. It
changes nothing about relaying a changed interface contract to every consumer or about verifying a fact
before relaying it.

Acceptance. Under S-97 the acceptance row is always committed by the session whose transcript holds the
owner's words, and the commit message carries them. The writer entry applies to the orchestrator as to any
writer: when the document's reservation is held by another session, the row waits and the orchestrator
reports it. The orchestrator's commit is an ordinary documentation commit under the repository's rules for
those. The session that continues the feature then runs `vh-adlc gate planned`, which reads the row from
the document, and moves the status on a pass; it relies on nothing a peer told it. S-24 stays: the dated
record on the issue is for the reader and changes no status.

### Incidents

Three rows join the reference's table:

| Incident | What happened | Rules |
| --- | --- | --- |
| 18 | A review result went to its author and a summary to the orchestrator, which forwarded the summary to the author again. | S-90 |
| 19 | A specs-only worker was asked to implement, another was told to merge against its brief, and a third got a hook rule without scope; each stopped to ask. | S-91 |
| 20 | Three workers stopped on a spend limit without a message, and a worker with an expired sign-in was found two days later. | S-93, S-94, S-95, S-96 |

### Checker and guide

`requiredSentences()` in `tests/vh-adlc/check.test.ts` reads this document last, after the clean-up rules
document. These existing checks pin text this feature changes and are updated, not duplicated:

- the archive-rules test that takes S-02 from that document as the active text; the former S-02 stays as a
  history fixture and the active one comes from the merged list;
- the regression that S-20 keeps its admission condition, which now tests the new condition;
- the pinned orchestration row of the authority table;
- the pinned Admission and Status passes sections of the guide, and the guide's blocker-and-slot wording;
- the incident check, which expects twenty rows.

`docs/concepts/orchestration.md` says, in its own words: that the running-session limit counts occupied
slots; that a result message names who already has the result; how a brief changes and what a worker
holds; that workers keep their handoff current and the orchestrator reports stopped sessions once; and who
records an acceptance.

### Upgrade and rollback

The rules apply from the release that carries them. Ledger entries need no migration. A running workstream
on the new version counts its live blocked sessions against the limit from its next admission, so it may
start fewer sessions than before until they are suspended. Reverting the commit restores the old wording.

## Acceptance Criteria

- [ ] AC-01: The reference states S-20, S-71, S-83, S-84, S-90, S-91 and S-93 to S-96 exactly as Design gives
      them, each on one line under its section, and the old wording of S-20, S-71, S-83 and S-84 is gone.
- [ ] AC-02: The reference states S-02 and S-97 as the answer to Q1 fixes them, the authority table's
      orchestration row lists the same writes, and the old wording of S-02 is gone.
- [ ] AC-03: Nothing in the reference still says or implies that the running-session limit counts only
      sessions with runnable work, and its explanation and its `Running-session limit` field say that it
      counts sub-sessions holding a running slot.
- [ ] AC-04: The incidents table has rows 18 to 20 naming the sentences Design gives.
- [ ] AC-05: The orchestration concept page states the five points Design lists for it and nothing that
      contradicts them.
- [ ] AC-06: Both plugin manifests carry the same version, and it differs from the version on the default
      branch before this change.

These criteria are about the text of the procedures. None claims that a session follows it.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: this document's list parsed by `sentencesFrom` has exactly the IDs S-02, S-20, S-71, S-83, S-84, S-90, S-91, S-93, S-94, S-95, S-96 and S-97; the exact-line helper `misspelledSentences` returns none for the ten of AC-01 in the reference; the history check rejects a reference that keeps the old S-20, S-71, S-83 or S-84 line; a copy of the reference without S-93 reports `["S-93"]`; and the updated S-20 regression fails on a copy whose S-20 still names the admission check |
| AC-02 | The same exact-line and history checks for S-02 and S-97; the archive-rules test updated so the former S-02 is a history fixture; and the pinned authority row updated to the new list, failing on the row at `740b8bba` |
| AC-03 | A written check by the implementation reviewer, recorded in its evidence: read the Admission, Status pass and Suspending sections and the project procedure list of the reference at the reviewed commit for every statement about what the running-session limit counts. It fails when any of them counts sessions with runnable work only, or when the explanation or the field does not say that it counts sessions holding a running slot |
| AC-04 | The existing incident parser in the same file: twenty rows, and rows 18, 19 and 20 name exactly S-90; S-91; and S-93, S-94, S-95 and S-96 |
| AC-05 | A written check by the implementation reviewer: read `docs/concepts/orchestration.md` at the reviewed commit for each of the five points and for text that contradicts one, such as a slot limit counted by runnable work or a worker recording a relayed acceptance. The guide's pinned sections in `tests/vh-adlc/check.test.ts` are updated to the new text in the same change |
| AC-06 | A case in the same file that reads both manifests, expects equal versions, and compares them with `git show origin/main:plugins/vh-adlc/plugin.json`, failing when that base cannot be read or the versions are equal |

## Tasks

Build order across the five loop features accepted on 2026-12-25, because several edit the same files. Two
lanes can run side by side: withheld review records and then run records for implementation reviews (both
edit `cli.ts`, the review protocol, the reviewer's instructions, the review skill, the reviews concept page
and the pins); and the orchestration relay and stop rules and then combined checks (both edit the
orchestration reference and its sentence checker). Landing documents can be built beside either lane; it
shares only `references/authority.md`, the spec skill and `tests/vh-adlc/check.test.ts` with them, in other
sections. Merge order: landing documents, orchestration rules, combined checks, withheld review records,
run records. Every feature takes the next plugin version above the default branch when it merges it in, and
`tests/vh-adlc/check.test.ts` is merged by hand each time.

The owner answered Q1 with C, so S-02 and S-97 are built as Design gives them.

- [ ] T1 `tests/vh-adlc/check.test.ts` - this document read last by `requiredSentences()`, its exact ID set, the exact-line and history checks for the twelve sentences, the updated S-20 regression, the archive-rules test with the former S-02 as a history fixture, the pinned authority row with the acceptance-row write, and the incident check expecting twenty rows with rows 18 to 20; they fail on the current reference (AC-01, AC-02, AC-04)
- [ ] T2 `plugins/vh-adlc/references/orchestrate.md` - S-20, S-71, S-83 and S-84 replaced, with the explanation after S-84 and the `Running-session limit` field saying occupied slots; their checks of T1 pass (AC-01, AC-03)
- [ ] T3 `plugins/vh-adlc/references/orchestrate.md` - S-90, S-91, S-93, S-94, S-95 and S-96 under their sections, and incident rows 18 to 20; their checks of T1 pass (AC-01, AC-04)
- [ ] T4 `plugins/vh-adlc/references/orchestrate.md`, `plugins/vh-adlc/references/authority.md` - S-02 and S-97, and the orchestration row of the authority table with the same writes; the rest of T1 passes (AC-02)
- [ ] T5 `docs/concepts/orchestration.md`, `tests/vh-adlc/check.test.ts` - the five points in the guide's own words, with the guide's pinned sections updated to the new text in the same commit; `bun test tests/vh-adlc/check.test.ts` passes (AC-05)
- [ ] T6 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - the case that compares both manifests with the default branch's, seen failing first, then both manifests at the next version; the case passes (AC-06)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `ee07953a` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 11 should-fix, 2 nit. |
| 2026-12-25 | R-1 | spec | `22a581b2` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design — Slots; AC-01 and AC-03
EVIDENCE: The active S-20 still requires Admission to check the running-session limit before notifying each dependent (`plugins/vh-adlc/references/orchestrate.md:180`). The checker requires S-20 and tests that condition (`tests/vh-adlc/check.test.ts:856-863`). Removing the check as Design directs fails the existing suite; keeping it preserves a conflicting instruction at a full limit.
PROPOSAL: Amend S-20 alongside S-71, S-83 and S-84. Keep the authoritative blocker read, then distinguish a live worker continuing in its own slot from a suspended item that must pass fresh admission. Update the existing regression to cover that distinction.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan — AC-02 and AC-05
EVIDENCE: Under the draft's Q1 wording, a correct S-02 replacement fails `tests/vh-adlc/check.test.ts:813-826`, which assumes the archive-rules S-02 is still active and asserts that replacing that line changes the reference. The authority row is also pinned whole at :1099 and :1149-1154. A correct concept-page update fails the old blocker-and-slot wording still required at :1277-1299 and pinned at :1089-1090.
PROPOSAL: Name and update these existing checks rather than adding parallel pins. Keep the former S-02 as a history fixture, derive the active one from the merged list, and update the whole authority-row expectation if Q1 changes the grant.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-91 and S-92
EVIDENCE: S-91 lets an orchestrator change a brief, including naming a replacement for a check. S-92 requires dated owner words only for a change that widens the brief. A worker could treat a hook exception or a merge instruction as an ordinary brief revision, or mistake a peer's dated quotation for authorization. The Decision boundary and `plugins/vh-adlc/references/authority.md:31-32,39,48-51` reserve those decisions or actions to their own authority rules.
PROPOSAL: Put both rules together under The brief: the orchestrator may revise coordination within its grant; wider scope and exceptions require the applicable verified owner decision. A relay may point to that decision but cannot supply missing approval, replace a required in-session instruction, or override a non-waivable check. Hold only the disputed action and continue unrelated authorized work.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Open Questions — Q1 option C; Design — S-02 and S-97
EVIDENCE: No `branch` field means unclaimed, not necessarily unwritten or unreserved. `plugins/vh-adlc/references/authority.md:159-183` applies writer entry before spec and review-recording writes, and a held reservation stops the write. Option C nevertheless promises recording “at once” for every unclaimed document. S-97 also leaves the later status writer without a stated way to use the canonical row without treating S-24's relay as approval.
PROPOSAL: If option C stays on the ballot, state when writer entry can delay or prevent recording and distinguish permission to append the row from permission to commit or publish it. Spell out how the later spec operation verifies the row names the exact accepted commit and uses it for the normal gate without relying on a peer's message as approval.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-93 and S-94
EVIDENCE: A worker can be idle with the host's failed marker, as in the reported spend-limit incident. S-94 directs the orchestrator to continue it once the cause clears or suspend it when it “cannot be continued.” The current rules require owner approval to recreate a failed session, leave restart to the owner, and exclude failed sessions from ordinary suspension (`plugins/vh-adlc/references/orchestrate.md:105-107,191,280-281`). The last error alone does not show that a limit was reset or that sign-in works again. It can also remain the last recorded turn after a continue message, prompting another message next pass.
PROPOSAL: Tie recovery to a positive host signal or recorded owner confirmation, keep unreadable or unconfirmed states unknown, and record notification and resume delivery per stop so unchanged passes do not repeat them. Distinguish messaging the same resumable session from restarting, recreating or archiving it; preserve the existing approval and Close-out checks.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-95 and Stops
EVIDENCE: “From its first step” can require a file write before the verified ready message, contrary to `plugins/vh-adlc/references/orchestrate.md:127`, or while stale, contrary to :318. “Otherwise where its brief says” gives no safe default if there is no ignored directory. The glossary also omits the reservation operation required by S-75 and used by the handover at :274, although Design calls the note an early handoff.
PROPOSAL: Reuse S-75 and S-76 for note contents and storage. Start after verified ready, update when handoff facts change, and use the existing message-only route when writes are disallowed or no safe scratch location exists. Before archive, verify the available note meets the handoff and preservation requirements; if it does not, report the gap and leave the session open.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Background; Design — S-96 and Stops
EVIDENCE: The two-hour rule is an instruction, not a timer (`plugins/vh-adlc/references/orchestrate.md:150`). A wake-up scheduled just before turn end cannot cover a turn cut off before registration, and the cited sources do not show that a scheduled turn survives the same spend or sign-in failure. Unconditional rearming also conflicts with an owner-paused Goal (:224-253) and can stack wake-ups after report-triggered passes.
PROPOSAL: Keep the wording-only approach and no watcher. Qualify the detection bound as the next successful pass, cite the native capability where it can actually deliver, and keep at most one verified wake-up due under the existing interval while coordination is active. Honor pause and end conditions, and state what remains unnoticed if scheduling or delivery fails.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-90 and Incidents
EVIDENCE: In incident 18, the full result goes to the author and a different summary goes to the orchestrator. “Every session it was sent to” can mean recipients of the summary alone, so literal compliance still forwards it to the author. Conversely, the rule can suppress a changed interface contract if a consumer is merely named; the existing rule requires delivery to every consumer and a ledger record (`plugins/vh-adlc/references/orchestrate.md:297-305`).
PROPOSAL: Have the sender name the request and result revision and identify sessions already confirmed to have received that result, including by a separate message. Skip only those recipients; preserve fact verification, delivery to remaining consumers, and the interface-contract ledger record. Keep existing owner-question and status batching unchanged.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-71, S-83 and S-84
EVIDENCE: A slot starts at the admission decision but ends only when the host shows suspension or archive. If a start is definitively rejected and no worker exists, neither end condition can happen. Conversely, S-83 tells every newly unblocked live worker to continue, even if it still awaits verified ready or has a separate blocker or stop.
PROPOSAL: Release the slot when a start is confirmed not to have created a worker; retain it while the result is unknown and reconcile before starting another. Continue in an existing slot only after verifying ready, clearing the last applicable blocker and satisfying the stop rules. Keep one continuation rule instead of repeating it in S-83 and S-94.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Checker and guide; Test Plan — AC-01 and AC-02
EVIDENCE: `requiredSentences()` merges source lists by ID and retains superseded text; it does not inspect the reference. `sentenceViolations()` checks `plugins/vh-adlc/references/orchestrate.md` for normalized substrings under the named heading and superseded text across the file. Normalization folds case and whitespace and strips Markdown decoration; it cannot recognize a contradictory paraphrase next door. The separate `misspelledSentences()` checks exact whole lines (`tests/vh-adlc/check.test.ts:129-135,581-663,714-726`). The merged normalized check alone can pass wrapped or case-changed text and does not ensure all twelve intended IDs were parsed.
PROPOSAL: Name the expected ID set and use the existing exact-line helper for the positive checks, with the history check for obsolete wording. Describe AC-01 and AC-02 as text and authority-table checks, and separately read the surrounding instructions for contradictions; neither check shows that a session follows the rules.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan — AC-03 through AC-06
EVIDENCE: AC-03's phrase check can reject correct wording such as “occupied slots” or pass “hold a running slot” followed by a runnable-only exception. AC-05 permits the guide's own wording, but whole-section pins reject correct paraphrases and removing each point does not show that conflicting text elsewhere fails. AC-06's existing version check can return without comparing versions when the candidate is already `origin/main` or the baseline manifest cannot be read (`tests/vh-adlc/check.test.ts:232-239`). AC-04's numbered rows and exact rule lists, by contrast, are directly checkable with the existing incident parser at :677-697,995-1003.
PROPOSAL: Use a bounded read-through for AC-03 and AC-05, checking the named statements and nearby conflicting text, or specify canonical wording where exact pins are intended. Record AC-04 as incident text and mapping evidence, and compare AC-06's matching manifest versions to a readable pre-change base. None of these rows claims to prove runtime compliance.

FINDING: F-12
KIND: judgement
SEVERITY: nit
WHERE: Background; Design — Required sentences
EVIDENCE: The proposed rules are generic, and a watcher is disproportionate to the incidents described. Twelve required lines are not necessary: S-92 qualifies the same brief-change decision as S-91, S-95 restates part of the existing handoff procedure, and S-83 and S-94 prescribe overlapping continuation messages. Flattening all those clauses into longer sentences would make the order harder to follow.
PROPOSAL: Keep one short brief-change rule with its authority condition, amend the existing handoff rule to establish when the note starts, and put continuation in one place that both Admission and Status pass point to. Keep the distinct detection and conditional wake-up steps.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Context — Background
EVIDENCE: The cited line ranges in `plugins/vh-adlc/references/orchestrate.md` support the existing slot and owner-answer wording, but “a handoff is written only when the orchestrator asks for a suspension” is too broad. The same reference accepts a handoff or state report for taken-over work (:357) and requires a stale orchestrator's handoff (:322). The local record corroborates the #310 slot discrepancy and the broader #191 relay problem, but not the draft's universal recurrence claim.
PROPOSAL: Describe the missing piece as a current worker handoff when a turn ends without warning. Attribute the incident details and recurrence to the reported workstreams.

