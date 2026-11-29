---
status: draft
status_description: "The owner chose the local password for the Mac pilot and requested workspace access controls for a later hosted version. The specification awaits independent review."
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

The queue status and summary sit above one session overview. Each session shows its pending questions and the decisions that shaped its work. A choice spanning several sessions appears with the session responsible for coordinating it. **Needs you** filters the list to the sessions that require an answer. Open a session to see the options, exact replies and where to send them. Each delivered item and recorded decision gives its date and what changed or why the choice matters. Source links are there for verification, and earlier entries remain on the page.

The orchestrator keeps the overview current as it verifies worker reports and records decisions. The Mac reads a validated snapshot from the configured GitHub issue. Opening the page makes no model calls. A failed refresh shows when the last valid snapshot was read. The browser and local service use TypeScript.

The Mac pilot uses the browser’s built-in password prompt and a random password for each reader run. The reader holds a repository-scoped GitHub credential with issue read access. The pilot separates sign-in from workspace authorization so the same TypeScript server can later use WorkOS AuthKit for hosted accounts. The reader checks workspace access before it loads the ledger or its cached snapshot.

The [local rehearsal](../internal/analysis/workstream-page-concept.md#local-rehearsal) shows an earlier decision surviving a later delivery and blocker update. The [orchestration procedure](../../plugins/vh-adlc/references/orchestrate.md#status-pass) is the entry point for publishing real updates. The connected reader, GitHub publisher and orchestrator integration still need implementation and a live trial.

## Scope

- Serve an authenticated, read-only GUI on Mac loopback. Pilot with one reader and one configured workstream. Keep the data contract independent of project and agent harness.
- Establish the authentication entry point and workspace access checks in the pilot. Hosted account sign-in and tenant provisioning belong to the SaaS delivery.
- Publish workstream deliveries, recorded decisions, unresolved asks and current session state using the existing orchestrator status pass and GitHub ledger.
- Keep the existing approval channels. Private sharing, approval from the GUI and transcript ingestion are outside this pilot.

## Design

The [prototype publisher](../internal/prototypes/workstream-page/ledger.mjs) already applies stable-ID updates to a marked ledger section. Extend that design into an installed publisher and reader. A workstream configuration binds its ID to an exact GitHub repository and issue. The authenticated server reads the ledger. The browser renders the validated view.

Use TypeScript for the browser logic, local reader and ledger adapter, with Bun for the server and plugin scripts. Use the same snapshot types on both sides of the local API.

| Term | Meaning in the GUI |
| --- | --- |
| Queue summary | A short account of current progress with the latest verified delivery, active work, the main blocker and the next step. Include a merge or release version when known. A finished session alone is insufficient evidence of a delivery. |
| Recorded decision | A dated choice with an owning session, its rationale or consequence, and a source when available. Assign cross-session decisions to the session that coordinates the work. Show superseded choices as history and identify their replacement. |
| Needs you | A session with a decision waiting for an owner reply. Each question includes its exact target, options, what each permits, and the reply channel. An answered question with unconfirmed delivery retains that status. |
| Workspace | The application’s access boundary for a set of workstreams. The pilot configures one local workspace and workstream. |
| Snapshot | The current revision of the workstream’s published state. The page shows the snapshot time and the last successful read separately. |

Show queue status with labelled Lucide icons and the queue summary above the sessions. On a collapsed session row, show its pending question and latest recorded choice when available. Put question details and decision history inside the expanded session. Keep recorded choices available after the session finishes. Preserve older decisions that lack a session link in the ledger until the orchestrator verifies their owner. Keep older decisions and earlier deliveries expandable. Show the last check time beside the clock. Show an explicit empty state when a feed is known to be empty and an unavailable state when the snapshot lacks that feed.

Use one typed batch to update the snapshot and its Markdown projection in the same GitHub issue edit. Bind writes to the current revision and preserve surrounding content. Keep existing outcomes on session-only updates. A publication carries an optional fresh queue summary. When it omits the summary, the GUI uses current session facts. Use stable IDs so exact replays avoid extra writes and external conflicts surface for reconciliation. Publish after a material change is verified. Update durable outcomes during the same pass that records the relevant delivery or decision.

The browser refreshes from the local reader while open and on opening or reloading the page. The reader retains the most recent valid snapshot for the lifetime of the process. On timeout, invalid payload or unsupported revision, show the retained snapshot as stale, including its successful read time. If no valid snapshot exists, show the unavailable state and the configured ledger link.

### Pilot authentication and hosted extension

Bind to `127.0.0.1` on an OS-assigned port for direct local browser access. The reader prints its address and a password generated with at least 128 bits of randomness to the local interactive terminal. Store the password in memory for the run. Verify it through the browser’s HTTP Basic challenge on the page and snapshot endpoint. A different run has a new password. Require the exact loopback host and port, reject foreign origins, and restrict embedding to none. Return `Cache-Control: no-store` for workstream data. Keep auth headers out of logs and credentials out of URLs. This boundary assumes the Mac and the browser profile are trusted by the owner.

The reader uses a repository-scoped credential with `Issues: read` for the configured ledger. The orchestrator authenticates separately for publication. Each GitHub credential stays in its server-side process. The browser sends the local password to the loopback reader and receives the validated view.

Keep the browser and API on one origin. The server’s authentication module produces a verified viewer identity. A separate access check resolves the requested workstream against that viewer’s authorized workspace and returns the server-owned ledger configuration. The password authenticates the local owner for the configured workspace only. Require this access check for every snapshot request before any upstream read or cache lookup. Key snapshots, including stale entries, by workspace and workstream.

For hosted delivery, the same server can handle a WorkOS AuthKit callback and encrypted session cookie using a supported server integration. Map the verified WorkOS user and active organization to the app’s workspace membership and keep the workstream access check. Select the hosted authentication mode explicitly at startup. The local password mode belongs to loopback deployments. WorkOS handles the hosted sign-in session, and the application owns its workspace, workstream and GitHub credential associations. [WorkOS session helpers](https://workos.com/docs/reference/authkit/session-helpers), [WorkOS organization memberships](https://workos.com/docs/reference/authkit/organization-membership), [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html)

## Acceptance Criteria

- [ ] AC-01: Opening the overview shows the queue’s progress, latest delivery, active work, blocker and next step above the sessions. Each displayed decision appears within its owning session. Earlier session decisions and deliveries remain reachable in the GUI.
- [ ] AC-02: After publishing a verified outcome through the normal orchestrator status pass, an open GUI updates from the same snapshot as the GitHub issue. Routine session updates retain previous outcomes. Legacy, empty and stale states are distinguishable.
- [ ] AC-03: The owner can find a running item and an unresolved blocker in the session overview. The **Needs you** filter shows the sessions with pending questions, and each question shows its exact reply and channel on its session row. The page reports whether an answered decision reached its destination.
- [ ] AC-04: The GUI is usable at desktop and phone widths and reads through loopback with zero model calls. GitHub credentials stay in their server processes. The orchestrator owns ledger writes.
- [ ] AC-05: The local reader admits the owner with the current run’s password. Unauthenticated requests and requests from foreign origins cannot read a snapshot. A restarted reader rejects the previous password.
- [ ] AC-06: A signed-in viewer can read only workstreams in their authorized workspace. The same restriction applies to current and cached snapshots.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Seed an active item, a blocker, a finished session, two deliveries and ten decisions assigned to sessions, including a cross-session decision assigned to its coordinator. Verify the summary and confirm every decision list sits inside its owning row. Expand a finished session and older history with the keyboard. Verify the ledger retains a legacy decision with no confirmed owner. |
| AC-02 | Run a normal status pass against an authorized disposable ledger. Verify the open browser and the edited issue show the same delivered item and decision. Replay the batch, then publish a session-only update. Simulate an invalid response and recovery. Check the last valid revision, the stale label and empty versus unavailable states. |
| AC-03 | Seed one blocked session and one pending question tied to another session and a revision. Use **Needs you** to find that session. Expand it, copy the exact reply and verify the reply channel. Publish an answer and then its delivery receipt. Observe each state in the GUI. |
| AC-04 | Run the browser journey at 390 × 844 and 1440 × 900. Check labelled queue icons, keyboard access, reading order and no overflow. Inspect browser requests and local server routes to verify zero model calls, server-side GitHub credential use and read-only ledger access. |
| AC-05 | Start the reader with a fixture. Verify that the page and snapshot challenge unauthenticated or incorrect credentials, then sign in and reload. Attempt a request with a different host and a request from a foreign origin. Restart and verify the previous password fails. Check the browser workflow with no GitHub credential in client responses. |
| AC-06 | Seed two workspace fixtures with the same workstream ID and different snapshots. Through the authenticated route, verify that each viewer gets only the matching snapshot. Exercise a wrong-workspace selector and an unauthorized request while the other workspace has a warm or stale cache. Verify that the reader refuses the request before fetching ledger data or consulting the cache. |

## Tasks

- [ ] T1 `tests/vh-adlc/workstream/` - establish the failing publisher, reader, authentication, workspace access and browser scenarios against owned fixtures (AC-01 to AC-06).
- [ ] T2 `plugins/vh-adlc/scripts/workstream/` - implement the validated ledger publisher and authenticated Mac reader with workspace-scoped access and cache. Pass the seeded publisher and browser scenarios (AC-01 to AC-06).
- [ ] T3 `plugins/vh-adlc/skills/vh-adlc-orchestrate/`, `plugins/vh-adlc/references/orchestrate.md` - connect the status pass and run the disposable-ledger journey (AC-02, AC-03).

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Lucide icons at 44bfe3f](https://github.com/lucide-icons/lucide/tree/44bfe3f3ba0ec3667e1d282aa639e9f1c9bfb975/icons) supplies the four queue status icons.
- [WorkOS AuthKit environments](https://workos.com/docs/authkit/environments) describes hosted configuration and redirect requirements.
- [WorkOS session helpers](https://workos.com/docs/reference/authkit/session-helpers) describes the encrypted session-cookie integration.
- [WorkOS AuthKit sessions](https://workos.com/docs/authkit/sessions) describes validation, refresh and active organization context.
- [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) describes workspace authorization and cache isolation.
- [MDN HTTP authentication](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) describes the browser challenge.
- [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) supports random access secrets and non-cacheable sensitive responses.
- [GitHub Get an issue](https://docs.github.com/en/rest/issues/issues#get-an-issue) documents the issue read permission.
