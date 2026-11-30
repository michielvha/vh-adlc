---
status: draft
status_description: "The owner chose a private hub on their Mac for the first rollout and the two-device trial. The revised design awaits independent review."
issue: null
goal: "One workstream dashboard shows what needs the owner's answer and routes each answer to the intended enrolled session, across devices and coding harnesses."
covers:
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/scripts/workstream/
  - tests/vh-adlc/workstream/
---

# Workstream GUI

## Context

### Owner summary

Open **Needs you** to see decisions from enrolled sessions in one workstream. A row shows the
work item, device, harness, and when the session last reported. Each question shows the choices,
their consequences, and the orchestrator's recommendation. Pick any choice with a verified reply
and confirm its destination in the dashboard. Use **Open chat** to answer in the native session
when a verified link is available. The dashboard distinguishes a queued reply from a confirmed
delivery and keeps earlier decisions visible.

Start on your Mac with a local service and one enrolled Claude Code session. The next phase keeps
the hub on your Mac and connects a second workstation over your private network. It adds Codex
through the same API. Enroll existing sessions individually. You can add a verified Claude link
even if that session supports opening in Claude only. If the Mac sleeps or goes offline, the
shared queue and new dashboard sends pause. The native sessions can keep running.

The orchestrator's status pass changes where it reads and writes its verified workstream state.
It publishes through the API and reconciles replies there. Workers still report to the
orchestrator, and the orchestrator still decides admissions, work order and blocker resolution.
An approved reply goes through the adapter for the destination chat.

The service keeps workstream state locally, including decisions and reply receipts. GitHub stays
the place for issues, PRs and the existing human-readable status log. Existing workstreams can
continue to use their GitHub ledgers. A workstream that moves to the API imports its existing
history on an explicit request. The coding harness remains in charge of the conversation and
permission prompts. Session transcripts and harness credentials stay with the harness.

The Mac prototype has read the live issue and displayed verified session links. The current
proposal for the private API, device enrollment and cross-device reply routing has yet to run.
The test plan requires a real two-device rehearsal before calling multi-device support complete.
Acceptance authorizes implementation and verification of the reviewed scope. Live enrollment and
sending to an existing chat are owner actions.

### Background

The owner reported two friction points in the Mac pilot. The Cookie wait question listed four
choices but supplied exact reply text only for Narrow, and finding the right chat required going
back to Claude. The owner also reports active Claude Code sessions on other devices. Every
decision that crosses a device or harness can require another session lookup. An open question
stays open until someone answers it. We have one concrete Cookie wait example and no measured
frequency across workstreams. See the [Mac ledger](https://github.com/michielvha/vh-adlc/issues/179)
and the prototype's [reply validation](../../plugins/vh-adlc/scripts/workstream/reader.ts#L136-L159)
and [chat binding](../../plugins/vh-adlc/scripts/workstream/ledger.ts#L30-L35).

The simplest alternative is to keep the issue as the queue and add native chat links for each
question. That already improves the Mac pilot. It still takes a person to reconcile an old question
or a changed chat name, and the issue body has no documented conditional update. An issue also has
its own audience. A private API earns its place when the same queue needs durable answer tracking,
exact destination validation, and state from several devices. The first phase uses one service and
one database. [GitHub issue update](https://docs.github.com/en/rest/issues/issues#update-an-issue)

The existing [orchestrator status pass](../../plugins/vh-adlc/references/orchestrate.md#status-pass)
accounts for sub-session state, owner questions, deliveries and handoffs. Its owner verifies those
reports. The prototype's [snapshot reader](../../plugins/vh-adlc/scripts/workstream/reader.ts#L64-L134)
already distinguishes current, stale and unavailable states. Retain those product behaviors when
the source changes.

## Scope

- Serve one owner's workstream dashboard with per-workstream access, initially on the Mac. Keep the overview, decision history, source links and **Needs you** filter. Add device, harness and session freshness to each row.
- Publish queue state through a typed API from the ordinary orchestrator status pass. Keep existing GitHub ledger behavior for workstreams that use it. Allow an API workstream to refer to an existing issue as context and import previously recorded history.
- Enroll one local Claude Code session for the first rollout. Verify a second workstation and a Codex App Server adapter in the next phase of this spec. Allow explicit link-only enrollment of existing sessions where the harness offers a verified link. Additional harnesses can implement the same adapter contract.
- Deliver owner-confirmed replies to enrolled destinations when an adapter advertises that capability. Keep native tool approvals, free-form conversations, starting or stopping jobs, account-wide session discovery, shared workspaces, and transcript collection outside this work. Defer CI/CD changes.

## Design

### The hub and its publishers

Use the existing Bun and TypeScript dashboard package. Run a single hub with a local SQLite
database. In phase one bind to loopback and give the owner a random, per-run password of at least
128 bits through the browser's Basic authentication challenge. Keep that password in memory.
Require the configured host and same-origin requests, deny embedding, and set
`Cache-Control: no-store` for workstream data. Check workspace membership before accessing
current, cached or retained state. In phase two, keep the service on the Mac and expose it through
a trusted HTTPS endpoint limited to the owner's private network. Validate the configured origin
and host and accept the browser challenge only over HTTPS at that endpoint. Keep device and
orchestrator credentials independent of browser sign-in. The private network controls reachability.
The hub still authenticates each request.

Give the orchestrator and each connector a separate revocable credential scoped to its workspace
and role. The orchestrator can publish only for its configured workstream and current writer
generation. A connector can register sessions for its device, renew their presence, and claim and
acknowledge replies for those sessions. Credentials and native account tokens stay out of URLs,
browser responses, and logs. A remote connector makes outbound HTTPS requests to the hub. Its
workstation requires no incoming listener. Phase one uses the same HTTP payloads over loopback.

Expose versioned JSON endpoints for publishing and reading workstream state, registering
sessions and presence, and confirming, claiming and acknowledging replies. Carry the schema
version and event ID on writes. A publication carries an expected workstream revision, writer
generation, and typed changes. Within one transaction, reject unsupported schemas and stale
generations or revisions, and commit accepted changes together with the resulting revision and
event receipt. Replaying an event ID with the same contents returns its original receipt even if the
workstream has advanced. Reuse with different contents returns a conflict. A publisher reconnects
by checking the receipt and reading the current revision before reconciling. An explicit handoff
advances the writer generation and fences subsequent writes from the old orchestrator.

The orchestrator owns queue state, decisions, recorded deliveries and the latest verified report.
Connectors own session presence, capabilities and reply receipts. Keep those updates independent.
A connector heartbeat cannot advance a decision or make an old progress report current.
The browser polls every 15 seconds while visible and on opening. Send a heartbeat every 30 seconds
including the route's current capabilities. Mark the route offline after 90 seconds without a
heartbeat, and show the last reported workstream update separately. On a failed dashboard read,
retain the last good view, mark it stale and disable sends until a successful read.

### Orchestrator integration

Update the [status pass](../../plugins/vh-adlc/references/orchestrate.md#status-pass) and the
[orchestrator skill](../../plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md) to select the ledger
from the workstream's configured mode. GitHub mode uses the current tracking issue path. API mode
names one hub and workstream. Provide an installed workstream CLI for reading and publishing typed
updates so the orchestrator uses the same validation every time. The API workstream record includes
the merge order, resource queues, admissions, batches and handoffs used by the current procedure,
along with sessions, questions, decisions and outcomes. Read it when starting, returning to a
workstream or handing one over. Persist changes to those coordination records before granting a
turn or starting a dependent batch.

On the usual triggers, the orchestrator verifies worker reports and forge status, reads the latest
hub revision and receipts, then publishes one update. The `status` answer still goes to the owner
in the orchestrator chat. In API mode, record the dated owner answer and its follow-up in the hub.
If the owner answers a worker directly, that worker's verified report is how the orchestrator
learns about the answer. A receipt that confirms only queueing leaves delivery unconfirmed.
If the hub is unreachable, tell the owner the durable state could not be updated, keep collecting
reports and pause decisions that require the shared queue. Reconcile on the next successful pass.
An API outage does not trigger a write to a fallback GitHub ledger.

### Identity, enrollment and the dashboard

The hub assigns workspace, device and session IDs that survive restarts. A native session is
bound to its device connector, harness and native session or thread ID. For account-hosted
sessions, bind the adapter installation and account scope in place of a physical runner when
applicable. The owner enrolls a connector and associates selected existing or new sessions with
a workstream. Registration verifies the native ID through the adapter where supported. The
authenticated enrollment flow accepts a provider-issued session link for link-only sessions. A
title helps the owner recognize the chat. The hub resolves delivery from the stored route, and
treats replacement on a different device or harness as a new route generation. Revoke an old
device independently of other enrolled devices. A connector cannot replace another device's
route. Moving a question to a replacement session requires a new orchestrator publication.

A workstream snapshot includes sessions, blockers, pending questions, decisions and verified
outcomes. Keep history accessible after a session ends. The overview uses verified outcomes for
the latest delivery and current session facts for active work, the blocker and next step when the
orchestrator supplies no summary. **Needs you** includes only sessions with current unanswered
questions. A question carries an ID, revision, destination, stable option IDs, effects, recorded
recommendation and exact reply text for each sendable option. Retargeting or changing wording
advances the question revision. Withdrawal and replacement keep the previous version in history.
If the orchestrator offers a set of choices for direct reply, it supplies all their exact texts.
Every one uses the same confirmation flow. Native-only choices are explicitly marked.
Label the destination with harness and device. Show one **Open chat** action for a verified link.
Use a native message link if the adapter can verify one. Otherwise use the session link. Render
titles and answer text as inert text, and validate link schemes and provider routes server-side.

Claude Code documents Remote Control links for a running local session. Test follow-up support
separately against a disposable session before enabling direct replies for a given route. Cloud
follow-ups are a distinct documented capability. For Codex, use the owning App Server's thread ID
and supported input API for a session the adapter can access under the owner's account. Keep an
already-running session link-only where the adapter cannot safely attach or verify delivery. Each
adapter reports the capabilities it actually supports. Opening a dashboard view only reads stored
workstream data. [Claude Remote Control](https://code.claude.com/docs/en/remote-control),
[Claude Code cloud follow-ups](https://code.claude.com/docs/en/claude-code-on-the-web#send-follow-ups-from-the-cli),
[Codex App Server](https://developers.openai.com/codex/app-server)

### Reply delivery and recovery

Show the exact text and destination before **Send reply**. The browser submits the question and
revision, option ID, and request ID. The hub resolves the current text and route, checks the session
can accept replies and atomically reserves one answer per question revision. Duplicate submissions
return the same receipt. Competing answers and old revisions return a conflict. Keep the question
visible with the current receipt state while sending. While offline or link-only, show the native
link or destination label and leave the question available for the owner to answer in the harness.

Before dispatch, the connector obtains a single-use grant scoped to the current question
revision, session route generation, and connector identity. The hub revalidates all three when it
grants dispatch. Revocation, withdrawal or retarget before the grant cancels the queued reply.
Once the hub grants dispatch, the reply stays associated with that original destination until
reconciled. Store the intent before invoking the harness. A durable harness acknowledgment
records what the provider proved, such as queued or delivered. A timeout or reconnect after a
possible send shows **Delivery uncertain** and requires checking the native chat before another
attempt. A definitive refusal records **Rejected** and permits a new explicit confirmation after
revalidation with a different request ID. A late receipt updates only its original attempt and
never resolves a replacement question. The orchestrator can record a native answer when a
session report verifies it.

### Existing ledgers and rollout

Keep the existing GitHub-only status path for unconfigured workstreams. For an opted-in API
workstream, the normal status pass publishes private state to the hub. Issue references and
existing manual status notes remain available. Keep automated projection of private data into
GitHub outside this change.

Start the Mac workstream from a reviewed read-only import. Preview the existing sessions and
history, retain unknown owners as unknown, and import once under a source ID and revision. Old
questions remain reference material until the orchestrator republishes them with verified IDs
and routes. Keep the GitHub issue unchanged by import. Back up the SQLite database before an
upgrade. Schema migration must preserve route identities and delivery reservations. If rollback
requires restoring a backup, pause dispatch and reconcile any later attempts in the harness
before sending again. The old GitHub reader remains available as a read-only fallback for this
workstream.

## Acceptance Criteria

- [ ] AC-01: The dashboard shows queue progress, verified delivery, active work, blocker and next step, with expandable history and owning sessions. Desktop and phone users can find all current questions with **Needs you**.
- [ ] AC-02: A normal status pass updates the dashboard through the private API. A resumed orchestrator can recover the recorded queue and handoffs. Existing outcomes survive a session update, exact replays return the prior result, conflicts and stale writers cannot overwrite newer state, and a failed refresh shows the last valid state as stale.
- [ ] AC-03: The owner can compare every choice and recommendation. A verified native link opens the intended session. Confirmed sends resolve the selected choice to the exact enrolled route and distinguish queued, delivered, rejected and uncertain outcomes.
- [ ] AC-04: Opening and refreshing the dashboard makes no model calls or GitHub writes. Data and links are safe to display. Existing issue-ledger workstreams continue their established status pass.
- [ ] AC-05: The local dashboard accepts only the current run's password. Requests with the wrong origin or host cannot read state or send replies, even with the current password.
- [ ] AC-06: A viewer, orchestrator or connector can access only its authorized workspace and role. Credentials from a revoked connector cannot renew sessions or pick up replies.
- [ ] AC-07: One dashboard shows a real Claude Code session and a real Codex session across two enrolled workstations. Sessions remain distinct even when they share a title, reconnection preserves their identities, and an offline session is clearly labelled.
- [ ] AC-08: A reviewed import and a service restart preserve history and reply safety. An imported question cannot offer a send action until the orchestrator verifies its current identity and route.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | In one disposable browser preview, seed a running item, a specific unresolved blocker, an attention row without a question, an older decision and two completed deliveries. Find the running item and blocker, check the history belongs to the intended session, and verify that **Needs you** lists only the session with a current unanswered question. Repeat keyboard checks at 1440 × 900 and 390 × 844. |
| AC-02 | From a clean installed candidate, run the regular status pass against the test hub. Keep the dashboard open through a verified delivery and a session-only update. Replay a committed write after dropping its response. Race two updates with the same expected revision, then move the writer generation. Start the incoming orchestrator with an empty local state and verify it reads the same batch, resource queue and handoff. Cut access and verify that no dependent admission or GitHub write occurs. Restore the hub and verify recovery, including a delayed old payload. |
| AC-03 | Publish two sendable options and choose the one without the recommendation. In a disposable harness session, confirm and observe the exact text at the expected native ID. Exercise competing selections, stale revisions, withdrawal before dispatch, definitive refusal, a timeout after send, and a late receipt after retarget. Inspect the harness and receipt list for duplicates or cross-session delivery. Verify a link-only question opens the native destination. |
| AC-04 | Start the installed dashboard with inert text probes and an invalid native URL. Open, refresh and exercise a failed read. Observe browser and server requests and assert there is no model call, GitHub write, unsafe navigation or credential leak. Run the existing status pass against a disposable GitHub-only fixture and verify its usual ledger update. |
| AC-05 | Run sign-in on Chromium desktop and Firefox at phone width. Exercise the browser challenge, reload and restart. With the current password, try a foreign host, foreign origin and embedding attempt. Assert refusal before reading state or dispatching and verify sensitive API responses use `no-store`. |
| AC-06 | Use two workspace fixtures with colliding workstream and session labels. Try to read a warm or retained snapshot, publish, claim or acknowledge with the wrong credential or role. Rotate a connector credential and verify the old one fails while the other device remains connected. |
| AC-07 | On an authorized pair of workstations, enroll an already-running Claude Code Remote Control session and a disposable Codex App Server session with identical titles. Verify the Claude link opens the enrolled chat. Confirm a test reply to the Codex session and observe the exact text in that thread. Verify that the other session receives nothing. Disconnect the Codex connector, check the offline label and disabled send, then reconnect and verify the same identity and workstream history. Record device and adapter versions. |
| AC-08 | Preview and import an owned ledger fixture twice. Check the preserved history and unknown owners, unchanged issue, and inert imported questions. Restart with an uncertain delivery reservation, test the supported schema upgrade and rollback rehearsal, and verify the service never replays the uncertain send. |

## Implementation Phases

1. Run the hub, orchestrator status pass, dashboard and one genuine Claude adapter on the Mac.
   Use a disposable, verified send-capable session to rehearse the reply. Verify the data and
   reply contracts with an isolated second connector fixture. Keep one browser preview open
   at a time.
2. Enable HTTPS on the private network to the Mac hub, enroll a second workstation and implement the Codex
   adapter. Verify both real harnesses on distinct workstations using AC-07. The connector and
   dashboard contracts introduced in phase one carry over unchanged.

## Tasks

None yet. Write the task list after spec acceptance.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `f43bbfd53cfb14c622d11268358d24e4675dbfe0` | gpt-6.2-sol | procedural | 5 blocking, 11 should-fix, 1 nit |
| 2026-11-30 | R-2 | spec | `e5864edfc245bdb2cb9a1d2667bfd724eab245e4` | gpt-6.2-sol | procedural | 7 blocking, 13 should-fix, 1 nit |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Goal, Owner summary, Scope, Design (Identity, enrollment and the dashboard, Reply delivery and recovery), AC-03 and AC-07, Test Plan AC-03 and AC-07
EVIDENCE: The confirmation at lines 179-182 submits a question revision, option ID and request ID, then the hub resolves the current route. Lines 149-160 version routes and questions separately. The dispatch grant checks a route generation later, without requiring it to be the one the owner saw. If an enrollment changes the native binding behind a logical session while a confirmation is open, the new route can pass the grant's checks. The test covers a late receipt after retargeting, which happens after this decision point.
PROPOSAL: Bind confirmation to the exact option, text and enrolled route generation shown to the owner, and carry that binding through dispatch. Change the native binding while a confirmation is open and verify that confirming it creates no reservation or native send.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The hub and its publishers, Identity, enrollment and the dashboard, Existing ledgers and rollout), AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: Scope promises per-workstream access. Design prescribes a workspace membership check and limits the orchestrator's publish scope, while leaving the browser password's workstream binding and enforcement on enrollment, import and reply operations undefined. A workspace-wide browser lookup could expose a second workstream or let the viewer act in it and still pass the two-workspace negative cases. The current reader already checks both IDs before retrieving a snapshot at `plugins/vh-adlc/scripts/workstream/reader.ts:48-54,187-200`.
PROPOSAL: Define the owner, workstream, role and resource checks for every read and mutation, including retained state, enrollment and import. Prove same-workspace denial with two workstreams as well as cross-workspace denial, and show that connector registration cannot confer owner approval to use a route.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The hub and its publishers, Reply delivery and recovery), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The new grant flow at lines 186-194 calls the grant single-use and requires a stored intent before invoking the harness. It leaves the point of consumption and the recovery rule for a lost grant response or a restarted connector unspecified. Two workers sharing one connector identity can receive or recover the same attempt, and a recovering worker cannot tell from the hub's grant alone whether the native call already ran. The test loses a response after a possible send and leaves the earlier claim and consumption boundaries untested.
PROPOSAL: Define who durably consumes a grant and which interrupted states can resume without risking a second native invocation. Rehearse concurrent claims, a lost grant response, and connector crashes on both sides of the native call, with at most one invocation for the confirmed attempt.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design (The hub and its publishers, Identity, enrollment and the dashboard, Reply delivery and recovery, Existing ledgers and rollout), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The replacement of the GitHub ledger with SQLite introduces backup restore at lines 205-212. The stated recovery reconciles later sends in the harness. A restore can also rewind credential revocation, writer ownership and route generations, and discard private decisions and receipts that exist only in the hub. The harness cannot reconstruct those records. AC-08 can pass by restoring a backup that already contains the uncertain reservation, without testing anything created or revoked after the backup.
PROPOSAL: Define what survives restore and keep the restored hub closed to writes and dispatch until authority and post-backup state are recovered. Rehearse restoring a backup that predates a revocation, a writer handoff, a private decision and an uncertain send.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (Orchestrator integration, Reply delivery and recovery, Existing ledgers and rollout), AC-02, AC-03, AC-04 and AC-08, Test Plan AC-02, AC-03, AC-04 and AC-08
EVIDENCE: The revised import describes history and a read-only fallback. At this commit the existing GitHub reader can also send, and its reservations live outside the ledger, keyed by source, chat URL and ask ID. Importing the issue cannot see those reservations or stop an already-running reader. Republishing a question while a legacy send is uncertain can expose a second send for the same decision. `plugins/vh-adlc/scripts/workstream/cli.ts:45-65`, `plugins/vh-adlc/scripts/workstream/replies.ts:61-85`.
PROPOSAL: Define the cutover that stops or fences the old sender and writer before the hub becomes authoritative. Carry forward unresolved legacy attempts or hold their questions from sending until reconciled, and prove the transition with an already-running reader and a pending legacy reservation.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter covers, Owner summary, Scope, Design (Orchestrator integration, Existing ledgers and rollout), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The move to the private hub changes where answers are recorded. `plugins/vh-adlc/references/orchestrate.md:152-154` requires a dated comment on an existing work-item issue and a pointer to it for the worker. Design proposes a private hub record and leaves the worker's receipt path undefined. `plugins/vh-adlc/references/authority.md:37` still lists the established write grant, and `tests/vh-adlc/check.test.ts:633-635` enforces the existing procedure's required sentences. Following the old rule can publish an answer the revised design keeps private. Replacing only the named procedure text breaks the existing contract check.
PROPOSAL: Specify the answer record and worker notification for each mode, including what may reach GitHub. Include the affected authority and contract checks in `covers`, and prove an API-mode answer on a work item with a public issue.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Goal, Owner summary, Scope, Design (Identity, enrollment and the dashboard, Existing ledgers and rollout), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: AC-01 promises that **Needs you** finds all current questions. Design describes only sessions with an unanswered question and a question record with a destination. The current reader supports first-class workstream questions that have no uniquely matched session. Its fixture asserts `sessionId: null`, and the dashboard renders those questions separately. A current workstream decision can therefore disappear from the inbox during the revised transition to enrolled destinations while the one-session proof passes. `tests/vh-adlc/workstream/markdown-ledger.test.ts:27-37`, `plugins/vh-adlc/scripts/workstream/dashboard.ts:271-284`.
PROPOSAL: Show current workstream questions whose destinations are unknown or unenrolled, with direct send unavailable until the route is verified. Exercise those questions alongside a session-bound question and a historical imported question.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (Identity, enrollment and the dashboard), AC-03, AC-04, AC-06 and AC-07, Test Plan AC-03, AC-04, AC-06 and AC-07
EVIDENCE: The new link-only enrollment accepts a provider-issued link, and Design requires validation of schemes and provider routes. A well-formed URL can point to a different chat at the same provider. At this commit `claudeChatLink` checks origin and path shape, and the reader accepts the resulting URL with the supplied label. A correct link fixture and a malformed URL fixture both pass without checking a disagreement between a valid link and the enrolled identity. `plugins/vh-adlc/scripts/workstream/replies.ts:15-29`, `plugins/vh-adlc/scripts/workstream/reader.ts:73-76`.
PROPOSAL: Define what verifies a session or message link against its enrolled native identity, and how the UI handles a link that cannot be verified. Include a valid provider URL for a different session in the proof.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The hub and its publishers, Orchestrator integration), AC-02, Test Plan AC-02
EVIDENCE: The revised design persists coordination before granting a resource turn or starting a batch, and a handoff fences later hub writes. If the old writer commits a turn and stops before messaging the worker, the replacement sees the reservation without knowing whether the effect happened. If both act, the existing one-job-per-resource rule can fail. The proof races hub writes and starts an empty replacement, without interrupting a committed coordination action before or after the host call. `plugins/vh-adlc/references/orchestrate.md:86,101-104`.
PROPOSAL: Define who can advance writer ownership and how the incoming writer reconciles in-flight turns and starts before acting. Interrupt a turn or batch on both sides of its host effect and verify that handoff leads to one start and one resource grant.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Owner summary, Scope, Design (The hub and its publishers, Identity, enrollment and the dashboard, Reply delivery and recovery), AC-01, AC-02, AC-03 and AC-07, Test Plan AC-01, AC-02, AC-03 and AC-07
EVIDENCE: The revision adds polling and a device heartbeat after R-1 F-08. A healthy hub and connector can still serve an unanswered question indefinitely after the orchestrator stops verifying state. Lines 112-118 distinguish the clocks but only disable sends on a failed dashboard read. Connector capabilities also come from heartbeats, with no rule for a delayed heartbeat that reports an older capability. The test cuts hub access and disconnects a connector, leaving both successful-read cases open.
PROPOSAL: Define how publisher freshness and current route capability affect confirmation and dispatch. Test a stopped publisher with the hub and connector still reachable, and a delayed heartbeat after the route loses send capability.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (Identity, enrollment and the dashboard), Implementation Phases, AC-03 and AC-07, Test Plan AC-03 and AC-07, Open Questions
EVIDENCE: Phase one enrolls a local Claude Code session and calls for a genuine Claude send rehearsal. The current adapter invokes `claude --cloud`, whose documented follow-up contract is for cloud sessions. AC-03 uses an unspecified disposable harness and AC-07 sends to Codex. Both checks can pass with the owner's local Claude route still link-only. `plugins/vh-adlc/scripts/workstream/replies.ts:32-53`. [Claude cloud follow-ups](https://code.claude.com/docs/en/claude-code-on-the-web#send-follow-ups-from-the-cli) and [Claude Remote Control](https://code.claude.com/docs/en/remote-control).
PROPOSAL: Ask the owner whether the first local rollout can use a link-only Claude session or requires verified direct sending to that session type. Name the route that must pass the rehearsal and the behavior if the provider cannot support it.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (Identity, enrollment and the dashboard, Existing ledgers and rollout), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revised import previews history and imports under a source ID and revision. It leaves open whether the actual import must match the approved preview when the issue changes between those steps. It also defines imported questions as historical but gives no equivalent provenance rule for delivery history. The existing Markdown reader turns report text matching a merge and PR number into a `built` outcome without a forge read. A twice-imported static fixture can pass while a changed source or an unverified delivery enters the live overview. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:130-149`.
PROPOSAL: Bind the import to the reviewed source revision and keep imported reports distinguishable from verified outcomes. Change the source after preview, replay the approved import, and verify that an unverified imported report cannot become the latest verified delivery.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (Identity, enrollment and the dashboard, Reply delivery and recovery), AC-01 to AC-05 and AC-08, Test Plan AC-01 to AC-05 and AC-08
EVIDENCE: The plan still permits manual browser checks after R-1 F-12. The pinned `conventions/frontend-testing.md:10-13,81-109,164-186` requires automated Playwright journeys against the real application path and inspected captures of changed layouts and important states. The exported `tests/vh-adlc/workstream/browser-smoke.mjs:39-51,73-105` starts the old disk-ledger reader directly and exercises copy, filtering and refresh. It does not establish the proposed hub confirmation journey or its rendered recovery states.
PROPOSAL: Name the automated browser journey through the installed hub and its persistence path. Require inspected desktop and phone captures of populated, confirmation and recovery states, with the affected keyboard, focus and responsive checks.

FINDING: F-14
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter covers, Scope, Test Plan AC-01, AC-03, AC-04 and AC-05, Implementation Phases, Open Questions
EVIDENCE: Scope defers CI/CD changes and Open Questions says `None.` The pinned `conventions/frontend-testing.md:26-38` requires a documented aggregate verification path and CI execution of applicable browser checks. `AGENTS.md:26-34` lists the existing package checker. `.github/workflows/ci.yml:70-110` runs that checker and lists specific macOS paths. The standalone workstream browser script requires an external Playwright path and capture directory, and neither job invokes it. `plugins/vh-adlc/scripts/workstream/README.md:98-120`.
PROPOSAL: Raise an Open Question for the owner about how to document and run the browser proof in the existing checker or in a separate CI command. Record the chosen instruction and workflow changes in scope and `covers`.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Owner summary, Scope, Design (The hub and its publishers, Orchestrator integration, Existing ledgers and rollout), Test Plan AC-02, AC-04 and AC-08, Implementation Phases
EVIDENCE: AC-02 starts with a clean installed candidate, but the document leaves its artifact and build and publish path unnamed after R-1 F-14. The checkout README invokes `bun plugins/vh-adlc/scripts/workstream/cli.ts`; both marketplace catalogs package `plugins/vh-adlc`. The proof can still begin with a source checkout labelled an installed candidate and miss a missing hub asset or adapter in the delivered plugin. `conventions/delivery.md:111-117`, `plugins/vh-adlc/scripts/workstream/README.md:1-7`, `.claude-plugin/marketplace.json:17-20`, `.agents/plugins/marketplace.json:17-22`.
PROPOSAL: Name the affected marketplace payload and its build and publication path, plus any separately delivered adapter. Build the actual candidate and run the dashboard, connector and normal status pass from a fresh installation without checkout assets.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The hub and its publishers, Identity, enrollment and the dashboard, Reply delivery and recovery, Existing ledgers and rollout), AC-01, AC-02, AC-03, AC-05 and AC-08, Test Plan AC-01, AC-02, AC-03, AC-05 and AC-08
EVIDENCE: Several rows can pass without observing their full criteria. AC-01 locates the active item and blocker but leaves queue progress, the latest verified delivery and next step unchecked. AC-02 cuts the orchestrator's access without specifying a failed browser read and a stale-state assertion. AC-03 exercises refusal and timeout without requiring the corresponding UI states or distinguishing queueing from delivery. AC-05 calls for a restart without an old-password denial assertion. AC-08 stops at an inert import and leaves the verified republication path unchecked.
PROPOSAL: Add explicit observable pass conditions for those outcomes to the corresponding rows. In the reply flow, observe a queue-only acknowledgment and then verified delivery as separate states.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (The hub and its publishers, Orchestrator integration, Identity, enrollment and the dashboard, Reply delivery and recovery, Existing ledgers and rollout), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-05, AC-06 and AC-08
EVIDENCE: The new API lists state reads, publication, presence and reply endpoints, while enrollment approval, revocation, handoff and import have no named API entry point. The pinned `conventions/http-api.md:16-41` requires configurable operations through the API, consistent 409 and 422 responses that name the affected field, and a single UTC response timestamp format. Design's blanket same-origin rule also leaves it unclear how the installed CLI and connectors authenticate requests without browser origin headers.
PROPOSAL: Name the API operations that own these administrative effects and define the browser and machine request rules separately. Specify the failed-write and timestamp contracts and exercise them through the installed clients.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description, Owner summary, Scope, Design (The hub and its publishers), AC-05 to AC-07, Test Plan AC-05 to AC-07, Implementation Phases
EVIDENCE: The new remote phase says only that a trusted HTTPS endpoint is limited to the owner's private network. The pinned `knowledge/hosting-and-domains.md:13-17,41-49` names Tailscale restricted to intended clients as the owner's default for private services. The trial verifies a successful connection and leaves refusal from an unintended network client untested. The local design also says the Basic challenge gives the owner the password, while the current launcher delivers it separately through a local interactive terminal. `plugins/vh-adlc/scripts/workstream/cli.ts:36,59-67`.
PROPOSAL: Specify the intended private ingress restriction, HTTPS termination and how the owner receives the current password without logging it. Exercise the actual phase-two endpoint from an intended client and verify refusal from outside that access boundary.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (Identity, enrollment and the dashboard, Reply delivery and recovery), AC-01, AC-03, AC-07 and AC-08, Test Plan AC-01, AC-03, AC-07 and AC-08
EVIDENCE: The revised design drops the previous term table and introduces user-facing distinctions such as queued, delivered, rejected, **Delivery uncertain**, offline and stale. The pinned `conventions/feature-documents.md` requires glossary rows for new or changed user-facing terms and a criterion holding the product to them. The current criteria name some states without tying them to a common definition. [Previous reviewed spec](https://github.com/michielvha/vh-adlc/blob/f43bbfd53cfb14c622d11268358d24e4675dbfe0/docs/specs/workstream-gui.md#design).
PROPOSAL: Add a short glossary for the changed user-facing terms and tie the existing criteria and proofs to it. Distinguish route availability, workstream freshness and the evidence behind a reply status.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description, Owner summary, Background, Design (The hub and its publishers, Existing ledgers and rollout), Sources
EVIDENCE: The revised summary describes the two-device rehearsal but leaves out the current-run sign-in, the separate publisher and connector credentials, and the delivery pause after restore. It also calls the prototype links verified. The cited code checks the supplied URL shape and matches labels, while the repository test exercises synthetic links. Those sources establish the prototype behavior and leave the claimed live verification and recorded private-hub decision unsubstantiated. `plugins/vh-adlc/scripts/workstream/replies.ts:15-29`, `tests/vh-adlc/workstream/replies.test.ts:20-44`.
PROPOSAL: Add the access and recovery defaults to the owner summary. Link the recorded owner decision and live observation if available, and describe the prototype proof at the level the evidence establishes.

FINDING: F-21
KIND: factual
SEVERITY: nit
WHERE: Background, Sources
EVIDENCE: Background cites the Mac ledger for the Cookie wait incident, but Sources omits that issue and retains three WorkOS references from the hosted design removed in this revision. The active design has no WorkOS claim for those pages to support. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179).
PROPOSAL: Add the Mac ledger with the claim it supports and remove unused references from the active Sources list.

## Sources

- [Lucide icons at 44bfe3f](https://github.com/lucide-icons/lucide/tree/44bfe3f3ba0ec3667e1d282aa639e9f1c9bfb975/icons) supplies the four queue status icons.
- [WorkOS AuthKit environments](https://workos.com/docs/authkit/environments) describes hosted configuration and redirect requirements.
- [WorkOS session helpers](https://workos.com/docs/reference/authkit/session-helpers) describes the encrypted session-cookie integration.
- [WorkOS AuthKit sessions](https://workos.com/docs/authkit/sessions) describes validation, refresh and active organization context.
- [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html) describes workspace authorization and cache isolation.
- [MDN HTTP authentication](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) describes the browser challenge.
- [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) supports random access secrets and non-cacheable sensitive responses.
- [GitHub Get an issue](https://docs.github.com/en/rest/issues/issues#get-an-issue) documents the issue read permission.

- [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control) documents native links to enabled local sessions.
- [Claude Code cloud follow-ups](https://code.claude.com/docs/en/claude-code-on-the-web#send-follow-ups-from-the-cli) lists the supported cloud follow-up command and sign-in requirements.
- [Codex App Server](https://developers.openai.com/codex/app-server) documents thread identity and native input on the owning runtime.
- [GitHub issue update](https://docs.github.com/en/rest/issues/issues#update-an-issue) documents the body update and its inputs.
