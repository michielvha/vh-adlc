---
status: draft
status_description: "The local rehearsal shows the queue summary, recorded decisions and pending questions together. The connected Mac GUI is ready for spec review."
issue: null
goal: "Opening the Mac workstream GUI shows current queue progress, recent decisions and what needs the owner's answer."
covers:
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/scripts/workstream/
  - tests/vh-adlc/workstream/
---

# Workstream GUI

## Context

### Owner summary

The Mac workstream has several active sessions. Opening an issue or finding the right message is often necessary to reconstruct what shipped, which choices were made, and which decision is holding up work. The GUI puts that information in one workstream overview.

The queue status and summary sit above one session overview. Each session shows its pending questions and the decisions that shaped its work. **Needs you** filters the list to the sessions that require an answer. Open a session to see the options, exact replies and where to send them. The overview also records decisions that apply to the whole workstream. Each delivered item and recorded decision gives its date and what changed or why the choice matters. Source links are there for verification, and earlier entries remain on the page.

The orchestrator keeps the overview current as it verifies worker reports and records decisions. The Mac reads a validated snapshot from the configured GitHub issue. Opening the page makes no model calls. A failed refresh shows when the last valid snapshot was read. The same layout can show other workstreams once their ledgers are configured.

The [local rehearsal](../internal/analysis/workstream-page-concept.md#local-rehearsal) shows an earlier decision surviving a later delivery and blocker update. The [orchestration procedure](../../plugins/vh-adlc/references/orchestrate.md#status-pass) is the entry point for publishing real updates. The connected reader, GitHub publisher and orchestrator integration still need implementation and a live trial.

## Scope

- Serve a read-only GUI on Mac loopback. Pilot with one configured workstream. Keep the data contract independent of project and agent harness.
- Publish workstream deliveries, recorded decisions, unresolved asks and current session state using the existing orchestrator status pass and GitHub ledger.
- Keep the existing approval channels. Private sharing, approval from the GUI and transcript ingestion are outside this pilot.

## Design

The [prototype publisher](../internal/prototypes/workstream-page/ledger.mjs) already applies stable-ID updates to a marked ledger section. Extend that design into an installed publisher and reader. A workstream configuration binds its ID to an exact GitHub repository and issue. The authenticated server reads the ledger. The browser renders the validated view.

| Term | Meaning in the GUI |
| --- | --- |
| Queue summary | A short account of current progress with the latest verified delivery, active work, the main blocker and the next step. Include a merge or release version when known. A finished session alone is insufficient evidence of a delivery. |
| Recorded decision | A dated choice with rationale or consequence and a source when available. Link it to its owning session or give it explicit workstream scope. Show superseded choices as history and identify their replacement. |
| Needs you | A session with a decision waiting for an owner reply. Each question includes its exact target, options, what each permits, and the reply channel. An answered question with unconfirmed delivery retains that status. |
| Snapshot | The current revision of the workstream’s published state. The page shows the snapshot time and the last successful read separately. |

Show queue status with labelled Lucide icons and the queue summary above the sessions. On a collapsed session row, show its pending question and latest recorded choice when available. Put question details and decision history inside the expanded session. Keep recorded choices available after the session finishes. Choices with explicit workstream scope sit below the session rows. Older records without a session link appear under **Unlinked decisions**. Keep older decisions and earlier deliveries expandable. Show the last check time beside the clock. Show an explicit empty state when a feed is known to be empty and an unavailable state when the snapshot lacks that feed.

Use one typed batch to update the snapshot and its Markdown projection in the same GitHub issue edit. Bind writes to the current revision and preserve surrounding content. Keep existing outcomes on session-only updates. A publication carries an optional fresh queue summary. When it omits the summary, the GUI uses current session facts. Use stable IDs so exact replays avoid extra writes and external conflicts surface for reconciliation. Publish after a material change is verified. Update durable outcomes during the same pass that records the relevant delivery or decision.

The browser refreshes from the local reader while open and on opening or reloading the page. The reader retains the most recent valid snapshot for the lifetime of the process. On timeout, invalid payload or unsupported revision, show the retained snapshot as stale, including its successful read time. If no valid snapshot exists, show the unavailable state and the configured ledger link.

## Acceptance Criteria

- [ ] AC-01: Opening the overview shows the queue’s progress, latest delivery, active work, blocker and next step above the sessions. Each recorded decision can be found with its session or its explicit workstream scope. Earlier decisions and deliveries remain reachable in the GUI.
- [ ] AC-02: After publishing a verified outcome through the normal orchestrator status pass, an open GUI updates from the same snapshot as the GitHub issue. Routine session updates retain previous outcomes. Legacy, empty and stale states are distinguishable.
- [ ] AC-03: The owner can find a running item and an unresolved blocker in the session overview. The **Needs you** filter shows the sessions with pending questions, and each question shows its exact reply and channel on its session row. The page reports whether an answered decision reached its destination.
- [ ] AC-04: The GUI is usable at desktop and phone widths, reads through loopback with zero model calls, and keeps credentials and write operations on the publisher side.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Seed an active item, a blocker, a finished session, two deliveries and ten decisions spread across sessions and workstream scope. Verify the summary above the sessions and the latest decision on collapsed rows. Expand a finished session and verify it still shows its choices with context, dates and sources. Check workstream and unlinked records and expand older history with the keyboard. |
| AC-02 | Run a normal status pass against an authorized disposable ledger. Verify the open browser and the edited issue show the same delivered item and decision. Replay the batch, then publish a session-only update. Simulate an invalid response and recovery. Check the last valid revision, the stale label and empty versus unavailable states. |
| AC-03 | Seed one blocked session and one pending question tied to another session and a revision. Use **Needs you** to find that session. Expand it, copy the exact reply and verify the reply channel. Publish an answer and then its delivery receipt. Observe each state in the GUI. |
| AC-04 | Run the browser journey at 390 × 844 and 1440 × 900. Check labelled queue icons, keyboard access, reading order and no overflow. Inspect browser requests and local server routes to verify no model request, credential response or write route. |

## Tasks

- [ ] T1 `tests/vh-adlc/workstream/` - establish the failing publisher, reader and browser scenarios against owned fixtures (AC-01 to AC-04).
- [ ] T2 `plugins/vh-adlc/scripts/workstream/` - implement the validated ledger publisher and read-only Mac viewer. Pass the seeded publisher and browser scenarios (AC-01 to AC-04).
- [ ] T3 `plugins/vh-adlc/skills/vh-adlc-orchestrate/`, `plugins/vh-adlc/references/orchestrate.md` - connect the status pass and run the disposable-ledger journey (AC-02, AC-03).

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Lucide icons at 44bfe3f](https://github.com/lucide-icons/lucide/tree/44bfe3f3ba0ec3667e1d282aa639e9f1c9bfb975/icons) supplies the four queue status icons.
