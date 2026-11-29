---
status: draft
status_description: "The local rehearsal shows workstream outcomes. The connected Mac GUI is ready for spec review."
issue: null
goal: "Opening the Mac workstream GUI shows what the selected workstream has built and decided, what is still moving, and what needs the owner's answer."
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

The first screen shows what has been built and what has been decided. Each entry names the outcome, when it was recorded, and what changed or why the choice matters. Source links are there for verification. Recent entries are visible immediately. Earlier entries remain on the page. The session list shows current work and blockers. **Needs you** shows open decisions and gives the exact reply and channel.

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
| What’s been built | Verified deliveries or usable increments. Say what changed and where it is available, including a merge or release version when known. A finished session alone is insufficient evidence. |
| What’s been decided | A recorded choice with date, rationale or consequence, and source when available. Show superseded choices as history and identify their replacement. |
| Needs you | A decision waiting for an owner reply, with its exact target, options, what each permits, and the channel to use. An answered ask with unconfirmed delivery retains that status. |
| Snapshot | The current revision of the workstream’s published state. The page shows the snapshot time and the last successful read separately. |

Show the three newest entries in each outcome section, with the full recorded history under one expandable control per section. Keep the platform and time icons compact and show the last check time beside the clock. Show an explicit empty state when a feed is known to be empty and an unavailable state when the snapshot lacks that feed.

Use one typed batch to update the snapshot and its Markdown projection in the same GitHub issue edit. Bind writes to the current revision and preserve surrounding content. Keep existing outcomes on session-only updates. Use stable IDs so exact replays avoid extra writes and external conflicts surface for reconciliation. Publish after a material change is verified. Update durable outcomes during the same pass that records the relevant delivery or decision.

The browser refreshes from the local reader while open and on opening or reloading the page. The reader retains the most recent valid snapshot for the lifetime of the process. On timeout, invalid payload or unsupported revision, show the retained snapshot as stale, including its successful read time. If no valid snapshot exists, show the unavailable state and the configured ledger link.

## Acceptance Criteria

- [ ] AC-01: Opening the overview shows concrete deliveries and recorded decisions with their context, dates and available sources, above the session list. Earlier outcomes remain reachable in the GUI.
- [ ] AC-02: After publishing a verified outcome through the normal orchestrator status pass, an open GUI updates from the same snapshot as the GitHub issue. Routine session updates retain previous outcomes. Legacy, empty and stale states are distinguishable.
- [ ] AC-03: The owner can identify a running item, an unresolved blocker and the exact reply for a pending decision without leaving the overview. The page reports whether an answered decision reached its destination.
- [ ] AC-04: The GUI is usable at desktop and phone widths, reads through loopback with zero model calls, and keeps credentials and write operations on the publisher side.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Seed more than three entries per section, open the page and verify titles, consequences, dates and sources in the initial view. Expand history with the keyboard and verify the earlier entries. |
| AC-02 | Run a normal status pass against an authorized disposable ledger. Verify the open browser and the edited issue show the same delivered item and decision. Replay the batch, then publish a session-only update. Simulate an invalid response and recovery. Check the last valid revision, the stale label and empty versus unavailable states. |
| AC-03 | Seed one blocked session and one pending ask tied to a revision. Verify what blocks work, the reply channel and exact reply. Publish an answer and then its delivery receipt. Observe each state in the GUI. |
| AC-04 | Run the browser journey at 390 × 844 and 1440 × 900. Check keyboard access, reading order and no overflow. Inspect browser requests and local server routes to verify no model request, credential response or write route. |

## Tasks

- [ ] T1 `tests/vh-adlc/workstream/` - establish the failing publisher, reader and browser scenarios against owned fixtures (AC-01 to AC-04).
- [ ] T2 `plugins/vh-adlc/scripts/workstream/` - implement the validated ledger publisher and read-only Mac viewer. Pass the seeded publisher and browser scenarios (AC-01 to AC-04).
- [ ] T3 `plugins/vh-adlc/skills/vh-adlc-orchestrate/`, `plugins/vh-adlc/references/orchestrate.md` - connect the status pass and run the disposable-ledger journey (AC-02, AC-03).

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
