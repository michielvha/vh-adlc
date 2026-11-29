---
status: draft
status_description: "The owner chose the local password for the Mac pilot and requested workspace access controls for a later hosted version. The first independent review found blockers in the publication design and proof."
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

### Q1: Should the dashboard browser checks run through the existing checker or a separate command?

**Recommendation:** B. Add a separate browser verification command so the Mac job can install the browser dependencies and run the checks explicitly.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Extend the plugin checker** | One documented entry point for plugin and browser checks, also used in CI. | The checker needs browser setup for the runs that include the dashboard. |
| **B. Add a browser verification command** | A documented local command that the Mac CI job runs alongside the plugin checker. | Two commands cover the dashboard change. |

**Why this is yours:** The choice changes which checks and dependencies contributors get from the existing plugin checker. Both options require the browser checks in CI.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `f43bbfd53cfb14c622d11268358d24e4675dbfe0` | gpt-6.2-sol | procedural | 5 blocking, 11 should-fix, 1 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (ledger publication and pilot authentication), AC-04 to AC-06, Test Plan AC-02 and AC-04 to AC-06
EVIDENCE: The pilot publishes unresolved owner questions, exact replies, decisions and source links to an existing issue. The cited Mac ledger is readable without authentication. The reader password and workspace check cannot restrict who reads the issue body, including the JSON snapshot. The linked concept already requires the issue audience to be authorized for every published field at `docs/internal/analysis/workstream-page-concept.md:82`. That rule is absent from the spec and its proof. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Require the owner to authorize the ledger audience for the data that will be published. Define what the publisher may include and verify that it refuses a batch containing data outside that audience before editing GitHub.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Owner summary (publication), Scope, Design (typed batch, revision binding and conflict handling), AC-02, Test Plan AC-02, Tasks T2 and T3
EVIDENCE: `docs/specs/workstream-gui.md:52` promises to preserve surrounding content and surface external conflicts. GitHub's issue update replaces the body and has no documented conditional write. An edit between the final read and the PATCH can be overwritten even if the expected snapshot revision matched. A readback may see only the publisher's successful update, with no sign of the overwritten edit. AC-02 exercises a replay without a competing edit or an ambiguous write result. [GitHub issue update](https://docs.github.com/en/rest/issues/issues#update-an-issue), [GitHub conditional requests](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#use-conditional-requests-if-appropriate)
PROPOSAL: Specify how the publisher gets exclusive control of body edits for the pilot, including across orchestrator handoff, or choose a publication path that can preserve competing edits. Verify that a competing edit survives and that a timeout after an accepted write is reconciled without a duplicate or a blind retry.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design (validated view, same-origin API and source links), AC-04 to AC-06, Test Plan AC-04 and AC-05
EVIDENCE: The spec gives issue-derived text and links to an authenticated browser without requiring them to remain inert. A schema-valid title or source URL can pass the listed proofs even if the browser treats it as active content with access to the authenticated snapshot route. The cited prototype already escapes embedded snapshot text and restricts source URLs at `docs/internal/prototypes/workstream-page/ledger.mjs:128-134` and `docs/internal/prototypes/workstream-page/ledger.mjs:363-370`.
PROPOSAL: Carry the prototype's text and link safety rules into Design. Verify through the authenticated browser that ledger text remains text, unsafe links are refused and rendering triggers no unapproved outbound requests.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary (existing ledger and live trial), Scope, Design (installed publisher, typed batch and legacy state), AC-02, Test Plan AC-02, Tasks T2 and T3
EVIDENCE: The existing Mac issue has ordinary ledger text and no managed snapshot marker. `docs/internal/prototypes/workstream-page/ledger.mjs:294-305` requires a separate initialization before publication. The spec gives no supported first publication for the existing issue. The disposable-ledger proof can start with a seeded snapshot and pass even when the normal status pass cannot publish to the pilot ledger. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Define how an authorized orchestrator initializes an existing ledger, what it carries over and what it leaves unknown. Run the normal status pass from an unmanaged issue body and verify that the first browser snapshot appears while the existing ledger content survives.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (normal status pass), Scope, Design (Markdown projection and publication trigger), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T2 and T3
EVIDENCE: `plugins/vh-adlc/references/orchestrate.md:108-125` requires each pass to record every session's state and last report and keep open owner questions near the top of the ledger. The spec adds a managed section and says to preserve surrounding content. The prototype renders session rows into Markdown and keeps asks in the embedded JSON at `docs/internal/prototypes/workstream-page/ledger.mjs:264-291`. The proof compares a delivery and a decision, so it can pass while the original GitHub questions and session rows disagree with the GUI or still require a second body edit.
PROPOSAL: Name the issue sections the publisher owns and define how the existing status-pass rules are satisfied for both configured and unconfigured workstreams. Verify the visible GitHub questions and session rows against the browser after a question opens and after it closes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (decision history and replies), Scope (existing approval channels), Design (Recorded decision, Needs you and batch updates), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The glossary promises superseded choices with their replacement, and AC-03 promises to report whether an answer reached its destination. The prototype's ask record has no question revision or delivery state and can replace the whole pending list at `docs/internal/prototypes/workstream-page/ledger.mjs:147-172` and `docs/internal/prototypes/workstream-page/ledger.mjs:317-322`. The current procedure records the owner answer and points the worker to it at `plugins/vh-adlc/references/orchestrate.md:152-158`. The straight-line proof can pass even if a delayed answer or acknowledgment closes a newer question.
PROPOSAL: Define question identity and revision, what counts as delivery evidence, and how superseded or withdrawn questions remain visible as history. Exercise a retargeted question with a late answer or receipt and verify that only the current pending question offers a reply.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (queue summary), Design (Queue summary, older deliveries and omitted summary), AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: The latest verified delivery is required above the sessions. The fallback says to use current session facts when a publication omits the queue summary, but a finished session is explicitly insufficient delivery evidence. The prototype gets the latest delivery from outcomes at `docs/internal/prototypes/workstream-page/index.html:839-853`. The proof can pass with a seeded summary and retained history even if the latest delivery disappears from the overview on a routine session update.
PROPOSAL: Define what the overview derives from session facts and what it derives from verified outcomes. Verify all required overview fields after publishing a session-only batch without a summary.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Owner summary (current overview and failed refresh), Design (Snapshot, clock, publication trigger and browser refresh), AC-02 and AC-03, Test Plan AC-02
EVIDENCE: The design marks data stale on a failed or invalid read. It leaves a successful read of an unchanged snapshot looking current even when the orchestrator has stopped publishing. It also leaves the live refresh cadence and the handling of out-of-order responses open. AC-02 checks invalid data and recovery, so a reader can pass while repeatedly presenting an old pending question as current.
PROPOSAL: Define the refresh bound and how the page distinguishes the last successful GitHub read from the last verified workstream state. Verify that a stopped publisher and a delayed older response cannot make an obsolete question look newly verified.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (earlier entries), Design (expandable history and single issue body), AC-01 and AC-02, Test Plan AC-01 and AC-02
EVIDENCE: Every publication stores the snapshot and its Markdown projection in a finite issue body while keeping earlier decisions, deliveries and surrounding text. The Mac ledger already returns 23,372 characters from GitHub's issue API before adding a managed section. Design gives no size budget or recovery when the issue can no longer accept an update. The ten-decision fixture does not exercise that failure. [Mac ledger API](https://api.github.com/repos/michielvha/vh-adlc/issues/179)
PROPOSAL: Define what history stays in the active issue and how older records remain reachable when the issue approaches its size limit. Verify that an oversized publication preserves existing records and gives the orchestrator a recovery path.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (authentication and access before reads), Design (pilot host, origin, embedding and cache rules), AC-05 and AC-06, Test Plan AC-05 and AC-06
EVIDENCE: AC-05 says to attempt requests with a foreign origin or different host, without requiring valid credentials or an assertion that the reader refused before fetching data. Both requests could be rejected by Basic authentication while the host and origin checks are absent. The row also gives no check for the promised embedding or `no-store` policy.
PROPOSAL: Use the current password in the host and origin rejection cases, and assert refusal before the reader touches GitHub or its cache. Verify no-store on workstream data and confirm that a foreign page cannot read or embed the authenticated view.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (session overview and Needs you), AC-03, Test Plan AC-03
EVIDENCE: AC-03 requires the owner to find a running item and an unresolved blocker. Its proof seeds a blocker and a pending question, then only directs the reviewer through the question. It also has no negative filter case. The prototype includes a session on the `attention` state alone at `docs/internal/prototypes/workstream-page/index.html:717-723`, so a carried-over status can put a session without a pending ask into **Needs you**.
PROPOSAL: Have the browser scenario identify the running item and the specific unresolved blocker. Seed a session with the attention state and no pending ask, then verify that the filter includes only the session with a current question.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Scope (read-only Mac GUI), Design (browser and reader), AC-04 and AC-05, Test Plan AC-04 and AC-05, Tasks T1 and T2
EVIDENCE: The two-width journey can be performed manually from the source tree. The pinned `conventions/frontend-testing.md:10-13,81-109,164-171` requires automated Playwright scenarios, Chromium and Firefox for engine-sensitive sign-in, and inspected captures of the actual rendered interface. Route inspection in AC-04 can also pass when a background reader operation makes a model call or attempts a write.
PROPOSAL: Name the automated browser runs, the sign-in browser matrix and the fixture states to capture and inspect. Observe the reader's outbound calls during open, refresh and recovery so the proof can fail on a model invocation or ledger mutation.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter covers, Design (Bun and installed reader), Test Plan AC-04 and AC-05, Tasks T1 and T2, Open Questions
EVIDENCE: The pinned `conventions/frontend-testing.md:26-38` requires documented bootstrap, seed, run, verification and cleanup commands and an aggregate CI check. `AGENTS.md:26-34` lists the existing checker, and `.github/workflows/ci.yml:73-110` selects explicit macOS test paths. Adding the two proposed workstream directories does not establish a documented browser verification command or its execution on the Mac job. The plan has no owner decision for changing the local instructions.
PROPOSAL: Ask the owner whether to extend the existing checker or document a separate browser verification command, with both options running the required checks in CI. Include the approved instruction and workflow changes in the plan and `covers`.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary (pilot and validation), Scope, Design (installed publisher and reader), Test Plan AC-02 and AC-04, Tasks T2 and T3
EVIDENCE: The plan promises an installed Bun publisher and Mac reader. It gives no supported launch and configuration procedure, no artifact build or publication path and no fresh installed-package check. `.claude-plugin/marketplace.json:17-20` installs the `plugins/vh-adlc` payload, while the proposed tests can run entirely from source. The pinned `conventions/delivery.md:111-117` requires the real delivery path to be named and exercised before merge.
PROPOSAL: Name the plugin payload and its build and publication path, then launch the reader and drive a status pass from a clean installed candidate. Include an upgrade and rollback check that shows what happens to the existing ledger and keeps unauthorized or obsolete publishers from writing.

FINDING: F-15
KIND: factual
SEVERITY: blocking
WHERE: Tasks T1 and T2
EVIDENCE: Both tasks use `AC-01 to AC-06` to name their criteria. `internal/doc/doc.go:322-345` collects literal criterion tokens without expanding ranges, so the binary records only AC-01 and AC-06 for each task.
PROPOSAL: List every criterion ID each task advances.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary)
EVIDENCE: Context says reconstructing workstream progress is often necessary. It gives neither an observed frequency or consequence nor a reason the current on-demand `status` recap is insufficient. That recap already promises the work table and full owner-question briefs at `plugins/vh-adlc/references/orchestrate.md:119-125`. [Owner request for on-demand status](https://github.com/michielvha/vh-adlc/issues/224)
PROPOSAL: Cite a representative incident and explain what the owner lost or delayed, how often it happened and whether ordinary status updates cleared it. Explain why using the existing ledger and `status` command leaves enough of that harm to justify a publisher and reader.

FINDING: F-17
KIND: factual
SEVERITY: nit
WHERE: Frontmatter status description, Context (Owner summary), Design (hosted extension), Sources
EVIDENCE: The status description attributes the local password and future workspace access choices to the owner without a decision reference. The WorkOS membership page is cited inline at `docs/specs/workstream-gui.md:64` and has no Sources entry.
PROPOSAL: Link the recorded owner choices and add the WorkOS membership reference to Sources with the claim it supports.

## Sources

- [Lucide icons at 44bfe3f](https://github.com/lucide-icons/lucide/tree/44bfe3f3ba0ec3667e1d282aa639e9f1c9bfb975/icons) supplies the four queue status icons.
- [WorkOS AuthKit environments](https://workos.com/docs/authkit/environments) describes hosted configuration and redirect requirements.
- [WorkOS session helpers](https://workos.com/docs/reference/authkit/session-helpers) describes the encrypted session-cookie integration.
- [WorkOS AuthKit sessions](https://workos.com/docs/authkit/sessions) describes validation, refresh and active organization context.
- [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) describes workspace authorization and cache isolation.
- [MDN HTTP authentication](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) describes the browser challenge.
- [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) supports random access secrets and non-cacheable sensitive responses.
- [GitHub Get an issue](https://docs.github.com/en/rest/issues/issues#get-an-issue) documents the issue read permission.
