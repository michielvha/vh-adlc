---
status: draft
status_description: "Draft; one advisory spec review requested, one owner question open."
issue: null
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

Twelve sentences in the orchestration reference, four of them replacing existing ones. They cover five gaps
seen in running workstreams. No command, no setting and no script changes.

## Context

### Owner summary

Five things went wrong, or went unanswered, in workstreams run with the orchestration rules.

A review service sent each result to the author and a summary to the orchestrator, and the orchestrator
forwarded several summaries to authors who already had them. A worker with a specs-only brief was asked to
implement, a worker that never merges was told to merge once green, and a third got "never skip hooks"
with no scope; each had to stop and ask. Three workers stopped within seconds of each other on a spend
limit and no message reached the orchestrator, and a worker whose sign-in had expired was found two days
later. Sub-sessions disagreed on whether your answer, relayed by the orchestrator, lets them record an
acceptance (#191). And the limit on running sessions counts only sessions with runnable work, while a fresh
session holds a slot before it has any, so a fourth session can start under a limit of three (#310).

The fix is wording. A message that delivers a result says what it answers and who received it, and nobody
forwards it to a session it names. A brief changes only by a message that names the old rule and states the
new one with its limits; widening beyond what you allowed needs your dated words, and without them the
worker refuses. Every sub-session keeps a state note current from its first step, each status pass reads
the host's own record of every session and reports a stopped one to you, and where the host can schedule a
wake-up the orchestrator schedules its next pass, so its own stop is noticed too. The running-session limit
counts occupied slots.

The acceptance question is yours, and it is the one open question. I recommend that the session that heard
you records it: the orchestrator appends the acceptance row for a document that is not claimed yet and
changes no status, a relayed answer never lets a worker write that row, and for a claimed feature you
accept in its owning session. That is how the largest adopter's workstream runs today, and it needs no
change to the shared conventions.

What this leaves unsolved: a stop is noticed at the next status pass, at most the pass interval later, and
on a host that cannot schedule a wake-up a stopped orchestrator is noticed only by you. Nothing here is
checked by code beyond the wording itself.

Nothing is built; the checks in the Test Plan are planned and no review has run. Accepting this document
authorises implementing it on a feature branch; merging and releasing stay separate.

### Background

Harm: each gap costs owner or session turns, and two of them cost time nobody sees. A stopped session waits
until someone looks, two days in one case. A disputed acceptance is asked twice or stays uncertain. The
harm recurs in every workstream of more than a few sessions and does not heal.

The simplest alternative without machinery is what this document does: state the rules. What rules alone
leave unsolved is detection time for a stopped session, bounded by the status pass interval, and a stopped
orchestrator on a host without scheduling. A watcher process that polls session records would close the
first; the hosts' own scheduled wake-ups already do it where they exist, so no watcher is added.

Measured at `740b8bba`, and reported by the operator of the largest adopter's workstream for 2026-12-25:

- S-71 counts "the workstream's running sub-sessions, those with runnable work"
  (`plugins/vh-adlc/references/orchestrate.md:92`), S-84 says an admitted sub-session "holds a running slot
  from the admission decision until it is suspended or archived, a fresh session waiting for its ready message
  included" (`:98`), and S-83 checks the limit again when a blocker clears (`:96`). #310 records the
  consequence: two runnable sessions and one waiting for its ready message let admission start a fourth.
- S-24: "Record each owner answer, dated, as a comment on the work item's issue ... and point the
  sub-session there" (`plugins/vh-adlc/references/orchestrate.md:295`). The conventions: "The owner accepts
  the resulting commit in session" and "an issue comment never changes a status"
  (`conventions/feature-documents.md:358-363` at `vhco-pro/docs@6be2e061`). #191 records three sub-sessions
  that accepted on a relayed answer and a fourth that refused the same relay.
- S-02 lists the orchestrator's writes: the ledger, "dated owner-answer comments on work-item issues", its
  own harm statements and handoffs, and archiving (`plugins/vh-adlc/references/orchestrate.md:36`). An
  acceptance row is not among them.
- The brief "names the work item, its scope, the recorded decisions" (S-16, `:139`) and the sub-session
  "verifies the brief's claims before acting on them" (S-17, `:146`). Nothing says how a brief changes.
- A status pass records "the state each sub-session shows on the host: working, idle, pending, failed or
  archived" (`:156`). Nothing says to read why a session is idle or failed, and a handoff is written only
  when the orchestrator asks for a suspension (`:266-270`).
- Reported: the three workers stopped by the spend limit showed status idle with the host's failed marker
  and the limit's message in their record; their state notes were current, so one message each restarted
  them after the owner reset the limit. The worker with the expired sign-in was found two days later.
- Reported: the forwarding stopped once the review service wrote in each message that it had been delivered
  to the author. In all three brief cases a plain statement naming the old rule and the change settled it,
  and the refusal to implement on a specs-only brief was right.

Native feature check: scheduled wake-ups are a host feature (a scheduled message or task in the session's
own harness), and the rule uses it where it exists and adds nothing where it does not. Reading a session's
record is the host's own session tool, which the status pass already uses.

## Scope

In scope:

- Eight new sentences and four replaced ones in `references/orchestrate.md`, two of the twelve as the answer
  to Q1 fixes them, with the short explanations around them, three new incident rows, and the
  `Running-session limit` field's wording.
- The matching row of the authority table for the orchestrator's writes, under the answer to Q1.
- The orchestration concept page.
- The sentence checker reading this document after the earlier ones, and both plugin manifests' version.
- Closing #191 and #310 follows from the merge.

Out of scope, by name:

- A watcher, a command or a setting.
- #295, checks after a merge, which has its own draft (`post-merge-watch-example.md`).
- Requests still in flight when the orchestrator acts on a work item, such as a test run on a commit that is
  merged meanwhile. It happened once and cost one cancelled request.
- A receiver's handling of a repeated message. With the delivery sentence the repeat is not sent.
- Not handled: a live scenario on a supported host, as in the earlier orchestration features.
- Not handled: a stopped orchestrator on a host that cannot schedule a wake-up. The owner notices it.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Running slot | What an admitted sub-session holds from the admission decision until the host shows it suspended or archived |
| State note | A file a sub-session keeps current with what a handoff names: branch and head commit, worktree, provisioned resources, evidence paths, what is done, what is left in order, and what it waits on |
| Stopped | A live sub-session whose last turn ended in an error, a usage or spend limit, or an expired sign-in, as the host's own record of the session shows |

### Required sentences

Each is stated exactly in the reference, on one line, under the section its heading names. S-71, S-83 and
S-84 replace the sentences with those IDs. S-90 to S-96 are new. S-02 and S-97 depend on the answer to Q1
and are written here for its recommended answer.

**Decision boundary** (`## Decision boundary`):

- S-02: The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.

**Admission** (`## Admission`):

- S-71: Before every start, count the workstream's sub-sessions that hold a running slot and start none that would bring the count above the running-session limit, three unless the project procedure sets another.
- S-83: When a recorded blocker clears for a live sub-session, tell it to continue in the running slot it already holds.
- S-84: An admitted sub-session holds a running slot from the admission decision until the host shows it suspended or archived, whether it has runnable work, waits for its ready message or waits on a blocker, and a sub-session that sees its own blocker clear waits for the orchestrator's message before it continues.

**The brief** (`## The brief`):

- S-91: A brief changes only by a message from the orchestrator that names the rule or scope it replaces and states the new one with its limits, and for an exception also what replaces the check it sets aside; a sub-session that receives an instruction contradicting its brief without that keeps to the brief and asks.
- S-92: A change that widens a brief beyond what the owner allowed quotes the owner's dated words, and without them the sub-session refuses the wider work.
- S-95: From its first step a sub-session keeps a state note current after every finished step, in its worktree's scratch directory once `git check-ignore` confirms that directory is ignored, and otherwise where its brief says.

**Status pass** (`## Status pass`):

- S-93: Each status pass reads the host's own record of every live sub-session and records as stopped one whose last turn ended in an error, a usage or spend limit or an expired sign-in, with the host's message and any reset time it gives, reports it to the owner in that pass, and counts it as neither working nor finished.
- S-94: A stopped sub-session keeps its running slot and its work item; once the cause clears the orchestrator tells it by one message to continue from its state note, and when it cannot be continued it is suspended with that note as its handoff and resumed like any suspended session.
- S-96: Where the host can schedule a wake-up, the orchestrator schedules its next status pass before it ends a turn while any sub-session is live or the workstream ledger holds suspended work.

**Communication and stops** (`## Communication and stops`):

- S-90: A message that delivers a result names the request it answers, with its exact commit or item, and every session it was sent to, and a session forwards a result only to a session that message does not name.
- S-97: The session in which the owner gave an acceptance records it: the orchestrator appends the acceptance row for a feature document without a `branch` field and changes no status, a relayed acceptance never lets a sub-session write that row, and for a claimed feature the owner accepts in its owning session.

### How the rules fit together

Slots. S-84 already said when a slot is taken and given back; S-71 now counts the same thing, so the count
can no longer be lower than the number of slots held. A blocked live session keeps its slot until S-73
suspends it, which frees the slot. S-83 therefore needs no second check: the session that is told to
continue is already counted. The paragraph after S-84 in the reference, which says the limit counts only
sessions with runnable work, and the `Running-session limit` field, are reworded to say occupied slots.

| Case | Result |
| --- | --- |
| Limit three, two sessions working, one fresh session waiting for its ready message | No start |
| Limit three, two working, one blocked and not yet suspended | No start |
| The blocked one is suspended and the host shows it archived | One start allowed |
| A live session's blocker clears while three slots are held, one of them its own | It is told to continue |
| Three working sessions, one of them stopped by a spend limit | No start: the stopped session keeps its slot |

Stops. S-95 is what makes S-94 cheap: a session that stops without warning cannot write a handoff, so the
note has to exist already. It is the Suspending handoff written early and kept current, in the place
S-76 names; a suspension still asks for the handoff as S-74 says. S-93 rides on the status pass that already lists every sub-session;
it adds reading why a session is idle or failed. S-96 covers the orchestrator: a scheduled pass runs in a
fresh turn, so it happens even when the turn that scheduled it was cut off. The existing interval of S-18
is unchanged.

Briefs. S-91 covers all three reported cases: the wider scope, the merge instruction and the unscoped hook
rule. S-92 keeps the boundary of S-03: scope is the owner's. S-17 stays; it is about the brief's claims, and
S-91 is about its changes.

Acceptance. Under S-97 the acceptance row is always written by the session whose transcript holds the
owner's words. The orchestrator writes one row and nothing else in a document that has no owning worktree
yet; it follows the feature writer entry like any writer and leaves the status move to the spec operation
of the session that continues the feature. S-24 stays: the dated record on the issue is for the reader, and
changes no status. The sentence that the orchestrator changes no feature status stays true.

### Incidents

Three rows join the reference's table:

| Incident | What happened | Rules |
| --- | --- | --- |
| 18 | A review result went to its author and a summary to the orchestrator, which forwarded the summary to the author again. | S-90 |
| 19 | A specs-only worker was asked to implement, another was told to merge against its brief, and a third got a hook rule without scope; each stopped to ask. | S-91, S-92 |
| 20 | Three workers stopped on a spend limit without a message, and a worker with an expired sign-in was found two days later. | S-93, S-94, S-95, S-96 |

### Checker and guide

`requiredSentences()` in `tests/vh-adlc/check.test.ts` reads this document last, after the clean-up rules
document. The superseded-sentence check then rejects the old wording of S-02, S-71, S-83 and S-84. The
incident check expects twenty rows.

`docs/concepts/orchestration.md` says, in its own words: that the running-session limit counts occupied
slots; that a result message names its recipients; how a brief changes and when a worker refuses; that
workers keep a state note and the orchestrator reports stopped sessions; and who records an acceptance.
`references/authority.md` repeats S-02's list in its orchestration row.

### Upgrade and rollback

The rules apply from the release that carries them. Ledger entries need no migration. A running workstream
on the new version counts its live blocked sessions against the limit from its next admission, so it may
start fewer sessions than before until they are suspended. Reverting the commit restores the old wording.

## Acceptance Criteria

- [ ] AC-01: The reference states S-71, S-83, S-84 and S-90 to S-96 exactly as Design gives them, each on one
      line under its section, and the old wording of S-71, S-83 and S-84 is gone.
- [ ] AC-02: The reference states S-02 and S-97 as the answer to Q1 fixes them, the authority table's
      orchestration row lists the same writes, and the old wording of S-02 is gone.
- [ ] AC-03: The reference's explanation of the running-session limit and its `Running-session limit` field
      say that the limit counts sub-sessions holding a running slot, and nothing in the reference still says
      it counts only sessions with runnable work.
- [ ] AC-04: The incidents table has rows 18 to 20 naming the sentences Design gives.
- [ ] AC-05: The orchestration concept page states the five points Design lists for it.
- [ ] AC-06: Both plugin manifests carry the same new version.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: the merged sentence check with this document read last matches the ten IDs verbatim in their sections; a copy of the reference without S-93 reports `["S-93"]`; a copy that keeps the old S-71 beside the new one fails the superseded-sentence check |
| AC-02 | The same checks for S-02 and S-97, and a case that requires the acceptance-row write in the authority table's orchestration row and fails on the row at `740b8bba` |
| AC-03 | A case in the same file on the Admission section and the project procedure list. Must pass: "hold a running slot" in the explanation and in the field's line. Must fail: the reference at `740b8bba`; a copy whose explanation still reads "counts only the workstream's sub-sessions with runnable work" |
| AC-04 | The incident check in the same file expects twenty rows and that rows 18, 19 and 20 name exactly S-90; S-91 and S-92; and S-93, S-94, S-95 and S-96 |
| AC-05 | A case in the same file that pins the concept page's changed sections, and fails on a copy without any one of the five points |
| AC-06 | The existing manifest and version-change checks in the same file, with `origin/main` fetched |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: When you accept a feature in the orchestrator's session, who writes the acceptance row?

**Recommendation:** C. The session that heard you writes it, so nothing rests on a relayed message and no session has to be resumed to record a yes.

| Option | You get | It costs |
| --- | --- | --- |
| **A. The sub-session, on the relayed answer** | You answer once, in the orchestrator's session, for every feature | A sub-session records an acceptance it only read in a peer's message and a dated issue comment; a suspended one must be resumed to write a row; one sentence of the shared conventions changes, with a pin move |
| **B. Only the owning session, on your own words** | The strictest record: every acceptance is typed where it is recorded | You visit each sub-session to accept, and a suspended one must be resumed first |
| **C. The session that heard you** | You answer once for every document that is not claimed yet, and the orchestrator records it at once; no conventions change | The orchestrator gains one write, the acceptance row of an unclaimed document; for a claimed feature you still accept in its owning session |

**Why this is yours:** it decides what counts as your acceptance and who may record it.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `ee07953a` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 11 should-fix, 2 nit. |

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

