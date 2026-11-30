---
status: draft
status_description: "The first milestone keeps the private Mac dashboard and requires trusted HTTPS. The revised milestone awaits independent review."
issue: null
goal: "An owner opens a private Mac dashboard, sees the latest verified workstream status and choices, and can open the Claude chat the owner verified for that publication."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/scripts/workstream/
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/workstream/
---

# Workstream GUI

## Context

### Owner summary

The Workstream GUI is meant to bring decisions from different machines and coding harnesses
into one place. The first milestone runs on your Mac. Open **Needs you** to see current
questions, including ones that have no assigned session yet. Compare the options and the
recommendation. Once you verify the chat for a question in the displayed publication,
use **Open chat** to answer there. An unchanged, identifiable decision keeps its confirmed link through routine refreshes.
A changed or ambiguous decision needs confirmation. Questions in the current Mac Markdown format
that have no stable ID need another link confirmation after each publication.

If you enable preparation, the orchestrator uses the installed CLI after status work
or on request to prepare a read-only refresh. For this first milestone, you run the publisher from your own
terminal. It checks the grant before gathering facts, then publishes the verified view.
Both hub calls share a five-second wait budget. The publisher credential stays with
that command. The refresh adds no GitHub writes. Scheduling, handoffs and answer recording use their existing
authority and procedure independently. If the hub goes offline, the dashboard ages
and the orchestrator can carry on.

The dashboard has a fresh loopback HTTPS hostname and owner password for each run.
The browser verifies the hostname against the certificate before sign-in. You establish
trust in the hub's dedicated issuer once. The hub keeps its keys in owner-only storage. Run untrusted checkout code under a
separate non-administrator OS account for as long as the hub's files, keys or
trusted installation remain on this Mac, including between hub runs. The publisher uses its own credential and a protected local socket. You grant publication for
one exact issue and workstream and can withdraw that grant. Stopping the hub also
withdraws it. A separate administrator credential controls enrollment. You pair a Claude
session from its Remote Control status panel. An unpaired question stays visible with
its answer channel. Reports expire after an owner-approved interval, which defaults
to two hours.

An ordinary restart keeps the published view and receipts. Activate a new grant, use its new publisher credential,
publish a fresh report and confirm its links before opening a chat. On a replacement database, the owner publisher rebuilds the view from surviving source evidence. Rebuilt history is
labelled as limited to that evidence.

The feature list below keeps the rest of the design visible. The next reviewable increments
add devices and harnesses, in-dashboard replies, and finally the option to move the durable
queue off GitHub. The prototype reads the configured GitHub issue and supports owner-supplied Claude links.
The private API and its local proof are planned.
Acceptance covers this first milestone and its verification.

### Background

In the Mac pilot the Cookie wait question listed four choices and supplied exact reply text
for Narrow. To answer any other choice, the owner needed the right Claude chat. The owner
reports that other active Claude Code sessions run on other devices. A pending decision
waits for the owner's response. We have one concrete example and no measured rate across
workstreams. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)

The simplest alternative is the existing issue with verified chat links. It reduces the
session lookup and remains available. A structured private view also gives the owner an
inbox independent of issue formatting and gives later device and harness connectors a
stable contract. Start with the smallest API that produces that view. The prior prototype
read the issue and paired chats through local [CLI configuration](../../plugins/vh-adlc/scripts/workstream/cli.ts#L45-L65).
The [orchestrator's status pass](../../plugins/vh-adlc/references/orchestrate.md#status-pass)
checks work and blockers. Hub publication also checks delivery evidence before labelling it verified.

### Product feature list

These are reviewable increments toward the same dashboard. Acceptance criteria below cover
the Mac milestone. Each later increment gets its own reviewed scope and proof before work starts.

| Increment | Feature and end state |
| --- | --- |
| 1. Private Mac queue | The status pass can prepare a report when the owner opts in. The owner publishes progress, active work, blockers, outcomes, history and all current questions from the trusted CLI. The browser uses trusted HTTPS on loopback. Options have a recommendation when one was recorded. The owner verifies a native Claude link for the current publication and can then answer any choice there. |
| 2. Devices and harnesses | Keep the hub on the Mac and use authenticated HTTPS over the owner's private network. Enroll existing sessions by explicit device, harness and native identity. Add authenticated automatic status publishing. Device presence, freshness and revocation work independently. Verify real Claude Code and Codex on two machines and make room for other harness adapters. |
| 3. Direct replies | The owner can choose any eligible option, see its exact text and destination, and confirm in the dashboard. Bind confirmation to the exact option, revision and native route. Show queued, confirmed, rejected and uncertain receipts. Prove that retargeting, retries and interrupted sends cannot redirect or repeat an answer. Native chat links remain available. |
| 4. Durable private queue | Move an opted-in workstream's scheduling state, handoffs and private answer history to the hub. Preview historical import, keep unverified history distinct, and fence the old writer and sender at cutover. Prove backup, authorization and recovery before the hub becomes authoritative. GitHub remains the issue and PR tracker. |

## Scope

- Serve one opted-in workstream to its owner over trusted HTTPS on Mac loopback. Display verified status, history and all current questions. Support a native session link the owner verifies for the exact published question.
- Add a versioned owner-invoked publisher and the orchestrator's credential-free preparation command. The published snapshot contains verified findings and clearly labelled historical claims. The existing ledger remains the source for coordination and dated answers. Private hub access adds no separate GitHub write authority.
- Not handled: remote access, other-device enrollment, Codex and additional harness adapters in this milestone. They depend on proving the local contract first.
- Not handled: dashboard sends, reply reservations, migration and historical import. Owners answer in the native chat and can continue relying on the existing ledger during the first milestone.
- Keep the planned verification local. CI/CD changes are deferred by the owner.

## Design

### The local service and authority

Use Bun, TypeScript and SQLite in the installed plugin's `scripts/workstream/` directory.
Share request types and validation between the hub and its installed CLI. The existing
Go lifecycle binary keeps its current role. The status pass already invokes shell
commands, so use the CLI as a thin client of the hub API. A future harness can expose
the same API through MCP if it needs tool discovery or approval prompts in chat.

The owner runs one foreground hub for one workspace, workstream and exact GitHub ledger
issue. Bind an HTTPS listener to an OS-assigned port on `127.0.0.1`. Generate an
unrepeatable run hostname under `workstream.localhost` using at least 128 bits of
randomness. Issue a leaf certificate for that exact DNS name using a dedicated local
issuer. Never issue a wildcard or reuse a run hostname. Serve only the printed
`https://<run>.workstream.localhost:<port>` origin and enforce it on every browser request.
The browser must resolve it to loopback and validate the exact DNS name and certificate
chain before sending credentials. An unrelated certificate valid for the loopback IP
or another localhost name cannot authenticate this origin, even if its issuer is also
trusted. The trust boundary assumes the Mac owner's browser trust store and the hub
issuer key are controlled by the owner, and no other trusted issuer issues certificates
for the dashboard's reserved namespace. Keep both signing and server keys in private
storage. Document supported browser setup, issuer fingerprint verification and renewal.
Validate the leaf's exact name, issuer, validity and key match before printing the URL.
The owner explicitly grants trust. Provide no plaintext listener, certificate warning
bypass, automatic trust-store edits or IP URL fallback. [Bun TLS](https://bun.com/docs/runtime/http/tls),
[RFC 6761 localhost names](https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3)

The publisher and owner administration use HTTP over
an owner-only Unix-domain socket. A Bun 1.4.5 probe
on the Mac ran `Bun.serve({unix, fetch: () => new Response("local fixture")})`
and read HTTP 200 and `local fixture` with `fetch("http://localhost/v1/metadata",{unix})`.
Machine clients have no TCP fallback.

Put each workstream's state in a mode `0700` directory under the OS account's real home,
outside the checkout. The hub and clients check every ancestor of the path. Require root
or owner ownership, no symlinks, and no permission or ACL that lets other accounts replace
path entries. Within the state directory require effective owner-only access, including
traversal and data reads. Reject inherited or explicit ACLs that would grant access to
another account. Set a restrictive umask before creating files. Check ownership and
effective access for the state and lock databases, journals and sidecars, socket,
protected settings and TLS private key. Require the private key to reside in the protected
directory. Fail closed before using private state or starting listeners if any check fails.
The Mac owner's account is the OS trust boundary. The hub, browser and publisher
run there. Untrusted checkout code must run under a separate non-administrator UID
throughout setup, use, shutdown and restart while installation or private artifacts
exist. Deny that UID access to hub state, lock files, keys and sockets and deny
modification of the trusted launcher, runtime, install metadata and configuration. Processes in the trusted owner account and root can
already act as the owner. Provision any test account explicitly. The plugin does
not create accounts or change OS trust settings.

Run only one hub per OS account for this milestone. Before opening any workstream
store or replacing stale socket state, acquire an exclusive write
transaction on the separate account-wide SQLite instance-lock database under the
protected settings root. Hold it while serving. A second hub for any workstream exits
before touching live state. The OS releases the lock on exit. The current hub database
has the only live grant state, serialized with publish and link-authorization checks.
There is no second grant registry. Clients use the protected socket and ignore retired
browser addresses.

Generate independent random secrets of at least 128 bits for the browser, publisher and
owner administration. The hub requires a foreground terminal and presents the browser
password and admin secret there. Keep them in memory. After the owner activates a grant,
show its grant-scoped publisher capability through the authenticated owner CLI on its
controlling terminal. Keep only its verifier in the hub. Rotate all credentials on
restart and invalidate the publisher capability on grant withdrawal. Keep secrets out
of ordinary stdout, arguments, URLs, status reports, errors, persistent configuration
and web data.

The owner activates publication through the installed `workstream hub grant` command.
Using the owner's read-only forge credential, the command resolves the proposed locator
with an identity-only query. Before confirmation it shows the workspace, workstream,
canonical issue locator and both forge IDs, repository-only evidence scope, socket
directory and expiry interval. Reopen repeats the identity-only resolution with that
read-only credential before opening the bound data store. No activation or reopen
step writes on GitHub. The admin API exposes the effective grant for reading,
activation and withdrawal. The process's scope, source and socket directory are
immutable bootstrap inputs. Changing them requires a new hub run and grant. The
interval is part of the owner grant and defaults to two hours. Replacing the grant or
stopping the hub clears eligibility to publish or open links from the previous grant.
Reactivation requires a new verified report before links are available again.
Use the publisher capability only in the installed publisher process. The owner
starts it independently from the orchestrator and enters the capability into its
controlling terminal at a no-echo prompt. Never pass it in argv, an environment
variable, a file, a report, or a harness launch. There is no publisher token
discovery endpoint or stored secret file. A repository-controlled child, ordinary
harness command or preparation CLI receives no credential. The hub checks that the
capability matches the active grant and scope before returning metadata or accepting
a publication. The owner account, its terminal and the explicitly started publisher are trusted.
Treat checkout inputs, published text and draft data as untrusted.

Launch the publisher and admin from the installed launcher with an owner-selected
absolute Bun binary, installed code, trusted working directory outside the checkout
and explicit installed config. Use `--no-env-file` and `--no-install` and a clean
allowlisted environment. Open the verified terminal for secret input. The publisher
never invokes checkout code or puts the capability into any child environment.
A forge query uses read-only authority and receives no hub secret. [Bun runtime
configuration](https://bun.com/docs/runtime/bunfig#preload)

The owner enables preparation by installing a separate read-only opt-in record for
the harness OS account. It contains only the workspace, workstream, locator and enable
flag. It has no hub path, credentials or other protected configuration. The installed
prepare command reads it from a fixed owner-controlled location readable by the harness
UID but writable only by the owner. Missing or disabled configuration skips preparation.
A project procedure can request preparation but cannot enable it. Scope, grant and credentials come from the local
owner authority.
Update the orchestration and authority references to name this bounded write.
Existing issue write authority and the dated answer procedure continue.

Serve the page, assets and snapshot GETs with HTTP Basic authentication over the
HTTPS listener. Require its exact HTTPS origin and loopback Host and port, refuse
foreign Origins and cross-site fetches,
deny embedding, and use `Cache-Control: no-store` for workstream responses. The socket
API rejects browser Origin and Fetch Metadata headers and checks a fixed machine HTTP
Host. Its publisher role can read publish metadata and receipts and submit a view. Its separate owner
role can read and manage pairings. Local administration prompts for the owner secret
without echo. Neither role can send a message to a chat. Every data route checks the
workspace and workstream in the path against the configured pair and credential before
touching data. Missing credentials return 401. A wrong role returns 403 and an
out-of-scope selector returns 404. These checks cover retained and cached data.

### The status pass and snapshot

An opted-in `status` pass or explicit dashboard refresh request calls the installed
prepare command with read-only status facts and the configured ledger locator.
It returns the locator, report time, active count and pending question summary so
the owner can decide whether to refresh. Opt-out skips preparation. This command
has no hub access or forge write. Independently run
the installed publisher from the owner's terminal to refresh the dashboard. It
reads the grant's exact source and builds the snapshot from verified evidence. It
does not accept a prepared report as proof of source identity or record contents.
Apply the existing freshness gate before either entry point. Resolve the host and
project-specific plugin installation from the approved native installation metadata
and configured absolute project root. Use the configured root only as a key for the
native install record. Preparation uses the ordinary status freshness check in its
unprivileged harness context. The publisher directly reads the matching owner-trusted
native install metadata and compares it with the installed plugin manifest. It does
not invoke Git, the checkout's full context check, or any other checkout program. A
stale version, missing binding, missing record or unreadable record refuses the action
with a stable diagnostic reason. Preparation reads the trusted native install metadata
for the harness account and project. Publisher freshness uses the owner's trusted copy.
On preparation refusal the ordinary status summary and answer work continue without
the optional result. Existing scheduling, status and dated
answer recording continue with their current authority in either mode. The hub
grant conveys no issue write permission.

The installed helper starts an attempt on the authenticated socket API. The hub
returns metadata and creates an attempt ID bound to the active grant, store, current revision and a
monotonic start time before the pass observes facts. The owner approves the GitHub origin, repository and issue node IDs and issue number.
Use authenticated locator queries for IDs and numbers only, without requesting content.
Compare those identities at activation, publication, rename and reopening. Then fetch
content through the approved repository node. Use the fixed read query
`node(id: $repoId) { ... on Repository { id issue(number: $number) { id title updatedAt body repository { id } } } }`
with approved IDs and number. Match both IDs before using the content. A locator now resolving to another issue
or repository stops at identity lookup. A transfer between the two reads can only
yield no result or a mismatch from the immutable-repository lookup. Refuse the
result before changing the hub. Do not follow
issue or repository redirects for content reads. Refuse missing fields or partial
GraphQL errors. Every query uses `X-Github-Next-Global-ID: 1` and compares that
canonical encoding. A fixture must distinguish identity-only requests from reads
that ask for content. [GitHub node ID migration](https://docs.github.com/en/graphql/guides/migrating-graphql-global-node-ids)

For a same-ID rename, stop the hub, verify the new locator resolves to the recorded IDs,
start the same store with the owner-confirmed locator and activate a new grant. The
view and receipts survive. A different repository ID requires a new store and grant.
[GitHub issue response](https://docs.github.com/en/rest/issues/issues#get-an-issue)

Limit time waiting for hub metadata and publishing to five seconds total per run.
Use a versioned newline-delimited JSON contract on stdout. Every record has
`schemaVersion: 1`, `command` and `status`. Use the separate `hub prepare`,
`hub publish` and `hub receipt` subcommands of the installed workstream CLI.
They do not change the existing `publish <ledger>` command or its output.

| Command | Ordered records and exit behavior |
| --- | --- |
| hub prepare | `prepared` with `source`, `observedAt`, `activeCount` and `questions`, or `skipped` with `reason`, exits 0. A `refused` record with `reason` exits 2. |
| hub publish | A refusal before a request writes only `refused` with `reason`, exits 2. Otherwise flush `attempt` with `storeId` and `eventId` before sending, then `committed` with those IDs, `revision` and `committedAt` and exit 0, `refused` with those IDs and `reason` and exit 2, or `unconfirmed` with those IDs and exit 3. |
| hub receipt | `committed` with `storeId`, `eventId`, `revision` and `committedAt`, exits 0. `not_found` with both IDs exits 4 and means no receipt exists at lookup time. An in-flight write may commit later. `refused` with `reason` exits 2. |

Use stable reason codes including `disabled`, `install_unverified`, `plugin_stale`,
`scope_mismatch` and `invalid_request`. Machine records are never styled.
Write diagnostics to stderr and prompt for secrets only on the controlling terminal.
Report confirmed refusal separately from an unconfirmed publish. An unconfirmed write may have
committed. The owner can use the IDs with the installed receipt lookup in a later
authorized invocation. An independent publish starts a new attempt and verifies
fresh facts. An older successful view ages normally.

Use stable work-item, question and choice IDs when the source gives enough evidence.
A session may be associated with a work item for display. Published data does not
attest a native chat's identity or establish a usable native destination. The owner
pairs a question through the admin API. A pairing may carry forward only for a source
record with an unambiguous stable question ID, present in every intervening view, and
identical recorded action, target, target revision, reply channel, recommendation and assignment.
Require each ordered choice's identity, label, effects, authorization and reply
text to match. Treat presence and absence as distinct.
A local pairing never changes its approved native URL. A changed, missing or ambiguous
question clears its active pairing. Assign unique per-publication IDs to questions
without stable source identity, even for identical text. They remain individually
readable and pairable. Their pairings expire at the next publication. This includes the current Mac Markdown decision format when it has no stable ID. Use its recorded channel or locate the original decision in native chat when no channel was recorded. A durable ID for this format is a follow-up that needs a compatible ledger change.

A snapshot records current sessions and workstream questions, earlier decisions, and
outcomes with evidence. Each question includes its target and revision when the source
names one, the action requested, what each option authorizes, its effects, the reply channel
and the recorded recommendation if any. Session assignment and exact option reply wording
are optional. Show “Not recorded” for an absent target or answer channel. Omit the
recommendation marker and exact reply text when absent. Keep each actual choice.
Require unique question and display session IDs in the view and unique choice IDs within
a question. Refuse duplicate IDs. Retain an unresolved assignment as an unassigned question.
Published report text cannot supply native links or change local pairings.

A verified delivery is a merged PR or published release explicitly identified as
delivered by a dated entry in the ledger's Reports or an explicitly typed outcome
record. Accept a dated Mac Markdown report naming a PR number and an actual merge
claim, or an exact release tag and publication claim. An incidental reference to
a PR or release does not qualify. The view names the verified artifact and event,
with its canonical PR or release link and the forge's `mergedAt` or `publishedAt`.
Sort deliveries by the verified event time, even if ledger entries appear out of order. Verifying a PR merge does not by
itself show a different work item is complete. A scheduling decision, owner answer
or other progress report remains decision history even if it is more recent.
Show dated Owner decisions entries as ledger history with recorded target and date.
When the ledger references an ordinary dated owner-answer comment on a work-item issue,
link the exact same-repository comment from the entry. Show available ledger text and
source without inventing answer text from an absent or inaccessible comment. Cross-repo
references contribute no link, and the dashboard does not fetch comments as delivery
evidence. The first milestone does not attest who gave the original answer
or promote it to delivery from an authenticated comment. This preserves the
existing practice of the orchestrator recording a dated answer.

Allow read-only delivery evidence within the approved GitHub repository. Parse an
exact canonical PR or release URL as an identifier. Resolve it with a fixed
GraphQL query under the approved repository node and verify the returned object,
repository and its merged or published state. A foreign host, another repository,
malformed link or unsupported object gets no authenticated read. Its report stays
unverified.
Save the outcome date and evidence pointer in the local view and retain earlier
verified outcomes through routine view updates. A rebuilt view is limited to facts verifiable from surviving records. Label history
as limited after rebuilding and flag a specific gap when a surviving pointer is
unreadable. Show unverified claims as such. A later unchecked claim and a finished session
alone cannot become the latest verified delivery. Derive active work, blockers and
next steps from verified session facts. This milestone adds no outcome record to GitHub.

The versioned publish request carries the schema version, source identity, store ID,
active grant ID, attempt ID, stable event ID, expected revision and validated view.
The server retains attempt IDs in memory until their granted interval expires. Serialize the
final scope, grant, store, event and revision checks, revision advance, view replacement
and receipt insert in one SQLite write transaction. Grant withdrawal,
activation and pairing disable serialize through that same state boundary. Authorize a
chat redirect only after final checks inside that ordering, and choose its response
before releasing the boundary. Requests that pass initial checks but reach the ordering
point after revocation cannot write or authorize a redirect. A response authorized before
revocation may still be in transit.

After checking scope, store and current grant, check the event ID and body digest before
rejecting a stale expected revision. An exact retry under that grant returns the original
receipt unchanged. Use a new grant ID on every activation. A scoped publisher GET for
the configured store and event ID returns only the event ID, committed revision and
receipt time. It can retrieve prior-grant receipts after ordinary restart. It grants
no right to write with a prior grant. Reusing the event ID with different bytes
or using a stale grant, revision or store returns 409 with the relevant field. The
base revision and live attempt govern write order. A delayed pass cannot fetch a
fresh base revision and reuse its old observation. Wall-clock observations label the
view but do not order publications. A new attempt with a fresh read can publish after
a clock correction. For an exact committed retry check the receipt before the
live-attempt check, even after attempt expiry. A new request with an expired attempt
cannot write or create a receipt. Invalid or missing fields and
unsupported request schemas return 422 with the field name. Ill-formed JSON returns 400.
Use one UTC RFC 3339 formatter at millisecond precision in API responses, and accept
RFC 3339 request offsets. Keep distinct observation time and receipt time.

Ordinary restart preserves the view, store ID, revision and receipts.
Active links are scoped to the original grant and publication. A new empty store gets a new store ID, so delayed prior writes fail.
If the database cannot be opened, report unavailable. Rebuild the view with a new empty
store and a verified pass. It has no pairings until the owner pairs sessions again.
Persist the source and scope IDs with the store. Reject startup if the operator points
a different source or scope at it.

### Finding a question and opening its chat

Poll every 15 seconds while visible, and refresh on opening or returning to a hidden tab.
Ignore results and failures from requests superseded by a newer refresh. The grant's
owner-controlled expiry interval determines how long a report can offer links. It
defaults to two hours and can be shorter than the ordinary status cadence. Repo
procedure cannot extend it. No reports while idle means the last view ages normally.
Expire links at the earlier of the verified observation’s wall-clock deadline and the
hub monotonic attempt start plus the granted interval. Reject a future observation and
a new write with a mismatched or expired attempt. Compute eligible age from the server's
attempt start, which predates the source read. A wall-clock change during verification
cannot extend that age. Once stale, the same report cannot regain eligibility. The
server uses that rule for reads and redirects. The browser uses returned age and
monotonic elapsed time for a report it retains. A restart keeps old reports stale until
a new grant and publication. Publish the interval in the authorized
view. Show the time the owner publisher verified its
facts separately from the last successful browser read. A failed read retains the last
successful view in memory. Mark a report stale on expiry or grant withdrawal even if
the hub still responds.

| Label | Meaning |
| --- | --- |
| Fresh | A successful read of a valid report published under the current active grant, within its verified age limit. It describes the state verified as of the displayed report time. |
| Stale | A previously loaded report whose interval expired, grant ended or refresh failed. Chat links are disabled until a current report is read under an active grant. |
| Empty | The authorized store can be read and has no published report yet. |
| Unavailable | The hub could not load the view and there is no retained report. |
| Needs you | All unanswered questions in the displayed report, including ones without a paired session. Closed, historic and attention-only rows stay out. |
| Open chat | A link to the exact Claude session the owner paired to that question in the displayed report. It opens the native chat and does not indicate whether Claude is connected. |

The owner opens the intended Claude session using the recorded answer channel and
copies the Remote Control URL from that session's status panel. When the source omits
the channel, show “Not recorded.” The owner verifies the original question in the
orchestrator or worker chat before pairing. Leave the channel unrecorded in the GUI.
In the local admin CLI select the exact current store, grant, revision and question ID.
Show the stored question and its identifying context as escaped terminal text. Escape
control characters, line separators and bidirectional formatting before printing.
Render the validated canonical destination on its own labelled line and present the
fixed confirmation prompt separately. The owner verifies the intended decision and
destination. The CLI parses the native ID from the HTTPS
`claude.ai/code/` path, refuses user information and unsupported hosts or paths and
drops queries and fragments before confirmation. If that canonical URL cannot open
the intended chat, leave the question unpaired. The owner API enforces the same URL
rules and checks all publication selectors before storing or disabling a pairing.
Each owner mutation includes the pairing state version shown during confirmation
and an idempotency request ID. Compare and advance that version in the same
transaction as grant, publication and pairing checks. A stale confirmation or
disable fails with 409. An exact retry returns the original receipt before any
new mutation, even after a later disable. The retry cannot change the active pairing.
Bind the request ID in its grant and question scope to the canonical mutation body.
Reuse with changed contents returns 409 on the request ID and has no effect.
Receipt reads require the same scoped administrator authority.
The API takes no candidate URL from messages or published text. Each new confirmation
creates a new pairing ID. A replacement pairing never reuses its predecessor's ID.
A new grant or store, changed decision or retired session requires owner confirmation. The later device
milestone can add automatic pairing from independently verified harness identity.

Render every report-controlled field as inert text, including session names, blockers,
next steps, questions and historical entries. Only validated HTTPS issue, comment, PR or verified release links from the
configured repository and server-authorized native links are active. Questions
with no verified routing remain readable. **Open chat** navigates to an authenticated
same-origin route with the displayed store ID, grant ID, revision, question ID and
pairing ID. The hub redirects only when all five values match the current open question
and active pairing under the current grant, and the report is within its expiry interval.
A superseded link cannot open a later pairing even at the same revision. Send no referrer to the provider. A changed view or revoked
pairing brings up a refresh instruction without a redirect. This check covers updates
already published to the hub. The displayed time
tells the owner what the owner publisher has checked so far. If Claude reports a disconnected
session, return to the dashboard and follow the recorded answer channel or locate the
original decision in native chat if the channel is absent. Pair a replacement only
after confirming the intended chat. [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control)

### Installed candidate

The [Claude marketplace](../../.claude-plugin/marketplace.json) and
[Codex marketplace](../../.agents/plugins/marketplace.json) source `plugins/vh-adlc`.
The hub, trusted CLI launcher and assets ship together through that payload. Rehearse installing and updating
a candidate from a local fixture of both marketplace sources, with Bun as the runtime.
Verify from a directory that cannot see the source checkout. Keep the new seeded browser
fixtures under `tests/vh-adlc/workstream/`. The
[workstream README](../../plugins/vh-adlc/scripts/workstream/README.md) documents bootstrap,
seed, readiness, run and cleanup and one aggregate local verification command for lint,
type checks, package build, integration and Playwright. Spawn the production command
under a pseudo-terminal for automated startup and owner-grant confirmation. Use disposable
fixtures, isolated credentials and private temporary output. Supply an isolated trusted
test certificate for Chromium and Firefox and leave validation enabled. Browser
fixtures need no changes to the owner's usual trust stores. Document separate live checks
with a disposable authorized ledger and a disposable Claude session. Keep the existing GitHub reader working
before and after installing the candidate. Rehearse reverting to the existing reader with
its ledger unchanged. CI wiring remains the separately deferred delivery decision.
Reuse one interactive browser preview and close it during cleanup.

## Acceptance Criteria

- [ ] AC-01: The owner sees the latest verified delivery, active work, a specific blocker and next step, with earlier outcomes and decisions reachable at desktop and phone widths. **Needs you** includes every current question as defined in the glossary.
- [ ] AC-02: The opted-in orchestrator prepares a refresh without hub credentials. The owner's installed publisher verifies the selected ledger and refreshes the private dashboard. Replays and conflicts preserve the intended revision. Fresh, stale, empty and unavailable match the glossary.
- [ ] AC-03: A question shows the action requested and recorded target, revision, effects, authorizations, recommendation, exact reply text and answer channel when present. Missing values follow the display rules. **Open chat** has the glossary meaning and opens only the exact paired native session under the latest published revision. Unpaired or unverified questions remain readable.
- [ ] AC-04: Reading the dashboard or attempting an unsupported operation triggers no model call, harness send or GitHub write. The ordinary ledger workflow remains intact. The optional dashboard refresh itself performs no forge write, including on source identity changes.
- [ ] AC-05: The separate untrusted account cannot read hub databases or keys, open its socket, or modify the trusted launcher, runtime, configuration or install metadata while the hub is running or stopped. The Mac owner signs in only over trusted loopback HTTPS and only with the current run's browser password. The page and data cannot be embedded or read from a foreign origin even with that password. Credentials stay within their intended channels.
- [ ] AC-06: Browser, publisher and owner administration credentials are bound to their roles and scope. Publication honors the owner's exact source and socket grant. Requests that cross a boundary fail before accessing or mutating data, including retained state and pairings.
- [ ] AC-08: An ordinary service restart preserves the last committed view and receipt lookup. Active links require fresh confirmation under a new grant and publication. The owner publisher can rebuild an empty store. Preparation alone leaves it empty. Rebuilding the view has no additional effect on the source ledger or native chats.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Extend `tests/vh-adlc/workstream/browser-smoke.mjs` to launch the installed hub and publisher. Seed a verified outcome, later unchecked claim, completed session without delivery, active work, named blocker and next step. Verify each overview field and its history, then check the exact **Needs you** set with assigned, unenrolled, unassigned, closed and attention-only entries. Inspect populated, stale, empty and unavailable captures at 1440 × 900 and 390 × 844. Check keyboard focus, reading order, reachable controls, clipping and horizontal overflow. Use browser zoom controls in an isolated profile for a manual 200 percent check. Record effective viewport and verify the question text remains readable and its link operable. Include scoped PR or release evidence and an owner decision, plus an off-repository pointer. Seed a verified merge, followed by a newer scheduling decision and an unrelated owner-authored pointer. Verify the actual merged artifact remains the latest delivery and the recorded scheduling decision appears only in history. Include a verified release and a merged PR whose recorded and forge event order are reversed, and an incidental PR mention. Check event-time ordering, the release's exact tag, date and link, and absence of an incidental delivery. Record an ordinary dated owner answer on a disposable work item's issue, reference it from the ledger and verify the corresponding recorded history and exact same-repository comment link. |
| AC-02 | Ask a disposable orchestrator for an on-demand preparation and normal status pass, then run the trusted owner publisher and observe the page refresh. Confirm preparation alone never changes the hub. Inspect a real or disposable canonical GraphQL fixture for identity-only resolution and a separate content read by approved repository node. Replace the locator with another issue and assert no out-of-scope body is requested. Reject missing metadata, partial errors, stale producer, duplicate IDs, future timestamp and unsupported schema with no receipt or revision advance. Preserve outcomes through a later session update. Lose a response before and after commit, then verify the next run observes fresh facts. After attempt expiry replay committed bytes and compare receipts, then reject an uncommitted expired request. Race events at one base revision and interrupt between view and receipt statements. Correct the wall clock before commit and after the report expires. Neither a retained browser view nor the redirect may gain eligible time. Accept a genuine fresh observation after correction and refuse a delayed old attempt. Check UTC and field errors, owner expiry, ordered refreshes, empty, unavailable, stale and recovery. Verify each preparation result, opt-out and the owner publish result separately. Exercise project-specific install updates and missing metadata through both installed commands. Redirect stdout and stderr separately and parse the documented JSON records and exit codes. Capture both IDs before simulating a lost response. Use only those handles and current authorization in a separate command to distinguish a committed write from one with no receipt. Pause the read between GraphQL identity and content queries. In a separately authorized disposable GitHub transfer rehearsal move the issue and inspect the fixed content request, response and unchanged hub. Hold a write pending and read its receipt from a new installed process. Check not_found and exit 4 before commit and the committed receipt afterward. |
| AC-03 | Use Chromium and Firefox for the defined flows. Check question action, target revision, effects, authorization, reply text, recommendation and absent values. Pair a disposable Claude chat via its Remote Control panel and confirm the opened session. Test forged publisher URLs and a worker-supplied ID. Pair one of two identical questions without a source ID. Both remain visible, the other stays unpaired, and a new publication clears the fallback pairing. Rehearse the current Mac Markdown question shape. For a stable ID confirm unchanged continuity, then change only the target revision and require confirmation. Repeat with a missing or ambiguous intervening view. Pair the same question again and vary only one redirect selector at a time. In one revision pause authorization, disable and replace the pairing. Check a delayed confirmation and stale disable cannot mutate it, an exact lost-response retry returns its original receipt without reenabling it, and only the replacement link opens. Try a forbidden owner-API URL, hostile terminal text in a pseudo-terminal and a disconnected native session. Verify the visible destination and fixed prompt stay intact. Change only the label of a choice without supporting details and require new confirmation. Show “Not recorded” for the Cookie wait channel and follow the original-question guidance, including when its paired chat is disconnected. Reuse an owner mutation ID with a changed body and the current pairing version. Require 409 naming request ID with state and original receipt unchanged. Change only the recommendation and require new confirmation. |
| AC-04 | Render hostile report text through browser reads and unsupported operations. Count zero model calls, harness sends and forge writes. Exercise ordinary status and dated answer records with preparation on and off. Status with preparation disabled has zero hub publications and never invokes prepare. Exercise both entry points with stale plugin context and verify the store stays unchanged. During the owner publish, delay successful metadata until most of the five seconds is used, then stall the write. Verify the shared deadline and distinct refusal and uncertain signals. Run preparation with a benign checkout child, Bun preload and environment override while the owner's grant is active. Verify the child has no capability and cannot access metadata. Verify the installed owner publisher sees trusted install metadata without running a checkout preload or Git hooks, remote helpers or checkout-configured Git commands. Change the issue locator during verification and confirm no issue receives a refresh write. Check what the CLI prints for status and on-demand preparation. With preparation disabled, verify both invoke no prepare command, ordinary status and answers remain intact, and a separate owner publisher can still publish. Exercise unauthorized pointers including another repository, a foreign host and a misleading path. Require zero authenticated reads for those pointers. Run preparation from the separate UID with the owner's read-only setting enabled and disabled. Verify exact prepared or skipped JSON and no permission to enable it. Refuse stale or unreadable installation metadata without disrupting ordinary status and observe zero Git processes for publisher freshness. Re-run the previous documented ledger publish invocation from the installed candidate and compare its output and exit behavior. |
| AC-05 | Use Chromium and Firefox with TLS verification enabled. Sign in on the trusted run hostname. Reuse the same port with plaintext, untrusted TLS and trusted TLS for the wrong DNS name, then restart the real hub there. Require no requests reaching an unrelated listener and different hub origins across starts. Exercise invalid certificate refusal, independent Host, Origin and Fetch Metadata failures, embedding, no-store and each role's rotation. Check the browser password only in owner terminal issuance and trusted HTTPS auth, the admin secret only in the terminal and admin socket authorization, and the publisher capability only in the authorized terminal and installed publisher's socket auth. Assert absence elsewhere, including URLs, unrelated responses, checkout child environments and logs. Confirm TLS keys only in their protected files and owner-only access on databases, sidecars and state directories. Refuse unsafe ancestors, symlinks and a 0700 directory with an access-granting ACL. Run a checkout fixture as the separate non-admin OS user with the grant active. Require the OS to refuse private file and key reads, socket access and changes to trusted launcher and settings. Repeat OS access denials while the hub is stopped and verify trusted inputs remain intact. Exercise no-echo at publisher and admin PTYs and reject redirected streams as credential channels. As the separate UID, try modifying and replacing the exact runtime, install record, launcher and configuration selected by the candidate, both while the hub serves and after it stops. Require denial and byte-identical inputs. |
| AC-06 | Use scope fixtures with colliding labels. Try all roles on wrong routes, scopes and pairings. Hold credentials, path and scope fixed while varying only forge IDs for the same locator. Test transfer, wrong body scope and an explicitly confirmed same-ID rename using canonical encoding. Inspect retained view and receipt and require new link confirmation for a new grant. Check unauthorized receipt calls and fresh and retained data. Pause publish and redirect before final authorization. Interrupt withdrawal before commit, then repeat after commit. Verify outcomes reflect one database ordering. Try starting a competing hub and require lock refusal. Reactivate using a new credential and require fresh publication. Verify the canonical node-ID header at activation, publication, rename and reopen against a fixture that returns alternate IDs without it. Refuse attempt lookup from a different role or scope. Observe the installed activation and reopen sequence and verify the read-only forge credential, identity-only request and exact identity, expiry and evidence scope shown before owner confirmation. |
| AC-08 | Restart on the same database. Verify the old publisher is refused even from its original terminal. Activate the replacement grant and run the installed owner publisher with its new capability. Retrieve the original scoped receipt before publishing again. Verify retained history is stale and no old link opens. Publish and confirm a current link. A competing hub leaves socket and store untouched. A listener on the retired browser port gets no publisher traffic. Refuse reopening with a different forge identity. Verify a named delivery and dated decision whose records survive an ordinary status edit. The decision remains recorded history, and an unrelated owner comment confers no verification. Rebuild from surviving sources, find both and label a separate inaccessible pointer unknown. Reject a delayed old-store write. Rehearse the previous reader against the same mixed-format source and observe no extra forge write or native reply. In the replacement database, run preparation and verify the store remains empty. Rebuild only through the installed owner publisher and verify it uses no unauthorized evidence reads. Verify full redirected stdout and stderr plus exit codes for the versioned success and refusal records and the pre-request refusal, unconfirmed publish and pending-then-committed receipt lookup. |

## Tasks

None yet. Write the task list after spec acceptance.

## Open Questions

None.

## Deferred

- D-01: Enroll and verify a second device over private HTTPS, with Claude Code, Codex, an extensible adapter contract and scoped automatic publishing. From: owner cut on 2026-11-30. Verdict: pending.
- D-02: Deliver replies from the dashboard with exact route binding, durable receipts and crash-safe dispatch. From: owner cut on 2026-11-30. Verdict: pending.
- D-03: Make the hub an authority for private scheduling, answer history, import, writer handoff and recovery. From: owner cut on 2026-11-30. Verdict: pending.
- D-04: Add a CI or release automation decision for browser verification when delivery resumes. From: owner cut on 2026-11-30. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `f43bbfd53cfb14c622d11268358d24e4675dbfe0` | gpt-6.2-sol | procedural | 5 blocking, 11 should-fix, 1 nit |
| 2026-11-30 | R-2 | spec | `e5864edfc245bdb2cb9a1d2667bfd724eab245e4` | gpt-6.2-sol | procedural | 7 blocking, 13 should-fix, 1 nit |
| 2026-11-30 | R-3 | spec | `bdd1e9a56fb60455ce1aa5df7e53094cdaa17e71` | gpt-6.2-sol | procedural | 4 blocking, 15 should-fix, 0 nit |
| 2026-11-30 | R-4 | spec | `74d18291a7e9f4c21ae41fefe020cd195cb7925b` | gpt-6.2-sol | procedural | 2 blocking, 15 should-fix, 1 nit |
| 2026-11-30 | R-5 | spec | `f79bfa312be9511d5116994df769cd66ab5ed543` | gpt-6.2-sol | procedural | 5 blocking, 10 should-fix, 0 nit |
| 2026-11-30 | R-6 | spec | `23cc836db51baadbea84db14ef4c84458fd76365` | gpt-6.2-sol | procedural | 5 blocking, 5 should-fix, 1 nit |
| 2026-11-30 | R-7 | spec | `ff118c694f8a5ed8f9e64cbb3719675b34b1dcfc` | gpt-6.2-sol | procedural | 4 blocking, 5 should-fix, 0 nit |
| 2026-11-30 | R-8 | spec | `0d99537da2d629f22e9b6bb26397c0b3862c2ebb` | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix, 0 nit |
| 2026-11-30 | R-9 | spec | `8f6d327497a7fcaa3bebf10f5cc47adb690b6f62` | gpt-6.2-sol | procedural | 4 blocking, 9 should-fix, 0 nit |
| 2026-11-30 | R-10 | spec | `e71f33161f137ec342d0b01dc918fa2e6e32ab0f` | gpt-6.2-sol | procedural | 4 blocking, 8 should-fix, 1 nit |
| 2026-11-30 | R-11 | spec | `74ca7ca71d1749b0d11c528c2a50e69a6580faf4` | gpt-6.2-sol | procedural | 6 blocking, 5 should-fix, 0 nit |
| 2026-11-30 | R-12 | spec | `df94ec20a37305136d7c0fdd023be90a89b507b6` | gpt-6.2-sol | procedural | 0 blocking, 11 should-fix, 0 nit |
| 2026-11-30 | R-13 | spec | `37cdcf23e163ba8e4009178deed41bf1566ed2ad` | gpt-6.2-sol | procedural | 2 blocking, 8 should-fix, 0 nit |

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

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The local service, The status pass and snapshot), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-05, AC-06 and AC-08
EVIDENCE: The revised design selects a new loopback port and bearer token on each start, but the publisher takes its endpoint from workstream configuration and its token from a separate file. A restart can leave the configured port pointing at another local listener. The helper can send the new token and private snapshot to that listener before any hub-side Host or scope check runs. The restart proof gives the test the new credential and leaves the installed helper's endpoint discovery untested.
PROPOSAL: Bind publisher discovery and server authentication to the same live hub instance before transmitting credentials or snapshots. Prove that the installed helper reconnects after restart and that a listener at the retired address receives neither.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The local service, The status pass and snapshot), AC-02 and AC-06, Test Plan AC-02 and AC-06
EVIDENCE: The revised scope checks both IDs in the endpoint path against the credential and hub configuration. It gives no check that the snapshot came from that workstream. A resumed orchestrator can use a valid endpoint and token for A with a snapshot assembled from B. The negative cases vary the URL or credential, so they can pass while this publishes B's private data to A. The current reader checks the payload's workstream ID against its configured source at `plugins/vh-adlc/scripts/workstream/reader.ts:100-117`.
PROPOSAL: Bind the verified source, payload identity and authenticated endpoint to the same workspace and workstream. Test a correctly authenticated request with the right path and a snapshot from the other fixture.

FINDING: F-03
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter covers, Owner summary, Scope, Design (The status pass and snapshot), AC-02, AC-04 and AC-06, Test Plan AC-02, AC-04 and AC-06, Open Questions
EVIDENCE: The revision says the owner opts in through `## Orchestration`, but the current grant enumerates the permitted writes and excludes local snapshot publication. The project procedure is read under a rule that can select a different version from the remote default branch. The spec does not say what establishes the owner's grant for the exact source and local destination, or whether a procedure edit can create or retarget that grant. `plugins/vh-adlc/references/orchestrate.md:27-38,223-237`, `plugins/vh-adlc/references/authority.md:37`, `plugins/vh-adlc/references/loop-settings.md:172-201`.
PROPOSAL: Raise an Open Question to settle how the owner grants and withdraws publication for the exact source and destination, then carry that rule into the orchestration and authority references. Prove that a procedure edit alone cannot enable publication or redirect an existing grant.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Owner summary, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, Test Plan AC-03
EVIDENCE: AC-03 says **Open chat** opens a session only when its question “is still current”. The revised hub holds a periodic projection, and the browser polls every 15 seconds while visible. An answer, withdrawal or retarget can occur after the last verification, including while a tab is hidden. Even a fresh hub read cannot know about a change the orchestrator has yet to publish. The test checks the link after retargeting and misses a click during that gap.
PROPOSAL: Define the link's guarantee in terms of the latest verified publication and make the as-of time visible, or require a source check at activation if actual currentness is required. Test withdrawal and retarget between a successful read and activation, including after returning to a hidden tab.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Owner summary, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-08, Test Plan AC-03 and AC-08
EVIDENCE: The revision introduces stable session IDs as the key for owner pairing, but gives the publisher and owner no common source for that key. The prototype hashes the work-item name to produce a session ID, which changes on rename and stays the same when a worker is replaced under the same name. The current tests use fixed IDs and do not exercise a resumed orchestrator reconstructing them from the ordinary ledger. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:76-91,104-123`, `plugins/vh-adlc/references/orchestrate.md:114-119,218-228`.
PROPOSAL: Name the existing identity source or specify where a stable session key is recorded and how the owner finds it at pairing. Prove that a rename and an orchestrator restart preserve a binding, and that a replacement under the same work item needs an explicit new binding and retarget.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Owner summary, Product feature list increment 1, Scope, Design (Finding a question and opening its chat), AC-03, Test Plan AC-03
EVIDENCE: The revised pairing flow verifies identity once at startup. Claude Remote Control can disconnect or lose its session while the workstream report remains fresh. The cited Mac ledger records that exact loss after a Remote Control restart. The proof opens a working disposable chat, then checks malformed or mismatched links. It leaves an unavailable but correctly paired chat untested. [Claude Remote Control limitations](https://code.claude.com/docs/en/remote-control#limitations), [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179#why-this-workstream-exists).
PROPOSAL: Define what **Open chat** promises after the initial identity check and how the owner recognizes and recovers an unavailable Claude route. Rehearse a disconnected or retired route while its dashboard question remains current.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Owner summary, Background, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised design and AC-03 require choices and recommendations but do not require carrying the exact decision target or action, what the answer authorizes, and the recorded reply channel for every question. The ordinary procedure requires those facts. The cited Mac ledger includes a question that names an exact revision and a separate claim permission, alongside the Cookie question whose alternatives have no exact reply text. The existing structured validator also requires exact reply text for every option and rejects unassigned questions in its default mode. A candidate can pass the proposed fixture while losing context or refusing real questions. `plugins/vh-adlc/references/orchestrate.md:152-160`, `plugins/vh-adlc/scripts/workstream/ledger.ts:169-216`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179#open-decisions).
PROPOSAL: Define the hub question fields around the existing status-pass contract, including nullable assignment and optional reply text. Prove the displayed target, permissions and answer channel with both a revision-specific decision and a question like Cookie wait.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Background, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: Background says the existing pass already verifies the needed reports. The procedure checks every recorded blocker with the forge and checks completion before archiving, but it does not verify every historical delivery claim during each pass. The prototype treats matching report text about a merged PR as a built outcome without a forge check. The proposed proof seeds an outcome, then checks that it remains visible. That can pass while an unverified claim appears as the latest verified delivery. `plugins/vh-adlc/references/orchestrate.md:108-140,207-210`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-147`.
PROPOSAL: Specify which source evidence qualifies a delivery for the overview, including after a rebuild, and how unknown history is shown. Seed a verified delivery, a later unchecked claim and a completed session without delivery, then assert which delivery, active work, blocker, next step and history the owner sees.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot), AC-02 and AC-08, Test Plan AC-02 and AC-08
EVIDENCE: The new full-snapshot publisher may obtain its expected revision when invoked, after the pass has assembled its facts. A delayed pass can obtain the revision of a newer publication and overwrite it if both pass timestamps tie or the delayed pass timestamps its completion. The same-revision race and older-timestamp cases do not exercise this order.
PROPOSAL: Specify how the publisher binds the compare-and-swap revision to the source observation, and how it handles tied timestamps. Test a pass delayed between observing the source and obtaining the revision after a newer pass commits.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (The local service, The status pass and snapshot), AC-02 and AC-08, Test Plan AC-02 and AC-08
EVIDENCE: A replacement empty store has neither the previous revision nor its replay receipts. The revised protocol permits a retry with the same event and expected revision after a lost response. If the original write used the initial revision and the helper reconnects to the new store, that old request can look like a first publication and become current before the required verified rebuild. The restart proof keeps the old store, and the rebuild proof starts with no delayed request.
PROPOSAL: Distinguish an ordinary restart from a replacement store in the publish contract. Reject attempts created for the old store and prove that the first accepted view after a reset comes from a new verified pass.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revised status pass invokes the optional publisher inline and says coordination continues on failure. It sets no bound for a hub that accepts the connection and stops responding, or a write waiting on a locked database. The unreachable-hub case can fail immediately and pass while a stalled hub holds up an ordinary status pass.
PROPOSAL: Define a bounded publish attempt and when uncertain results are reconciled. Exercise a hub that accepts a request without returning a receipt, and observe that the status pass completes and can reconcile on the next pass.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02, AC-03 and AC-08, Test Plan AC-01, AC-02, AC-03 and AC-08
EVIDENCE: The revised UI uses the workstream's “documented status-pass interval”, but does not say how the hub or browser obtains it, or what happens when the procedure omits it. The current procedure gives a two-hour default while a sub-session is active. AC-02 also promises separate empty and unavailable views, but its row checks a failed refresh after data exists, and AC-08 checks the populated result after rebuilding. Those proofs can pass with an incorrect interval or a single first-load state. `plugins/vh-adlc/references/orchestrate.md:108-110,223-237`.
PROPOSAL: Specify how the effective interval reaches the view, including the default and the idle case. Check expiry with the hub still reachable and distinguish an authorized empty store from an unavailable first load and a stale retained view.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The local service, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03, AC-06 and AC-08, Open Questions
EVIDENCE: The revised design requires owner-configured bindings and expressly excludes a network API operation for changing them. The pinned API-first convention requires configurable resources to be readable and writable through the API. The document names neither a protected local administrative interface nor an owner-approved exception to the convention. `conventions/http-api.md:16-21`.
PROPOSAL: Raise an Open Question to preserve startup-only pairing under an explicit exception or choose a protected local administrative interface. Record the decision with the existing restrictions on browser and publisher access.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service, The status pass and snapshot), AC-02 and AC-08, Test Plan AC-02 and AC-08
EVIDENCE: The new API describes conflicts, invalid input and multiple timestamps without specifying the response contract. The pinned HTTP convention requires consistent 409 conflicts, 422 for well-formed invalid content, the conflicting or invalid field, and UTC RFC 3339 response timestamps at one precision. The proposed test can pass with generic refusals or incompatible timestamp encodings. `conventions/http-api.md:23-41`.
PROPOSAL: State the status, field and timestamp contracts for publish and metadata responses. Assert the same conflict response for a stale request and a race loser, and assert the validation error and timestamp format through the installed client.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service), AC-05 and AC-06, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: The revised design promises credential rotation, owner-only handoff and refusal without a local interactive channel. The plan retries only the old browser password, checks logs and browser responses, and replays with the new publisher credential. It can pass while the old publisher token still works, the handoff permissions are wrong, or startup exposes the password when output is captured. The origin case also permits testing several invalid request properties together, which can mask a missing check.
PROPOSAL: Test independent Host, Origin and Fetch Metadata failures with otherwise valid requests. Check the handoff file and directory modes, old-token denial on the new instance, and refusal without leaking the password through a noninteractive launch.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Design (Installed candidate), Test Plan AC-01, AC-02, AC-04, AC-05 and AC-08
EVIDENCE: The revision correctly identifies both marketplace source paths but calls `browser-smoke.mjs` an installed hub journey. The script imports the checkout's `reader.ts`, loads fixtures from `docs/internal/prototypes/workstream-page/fixtures/`, and starts the legacy reader directly. That fixture directory is outside `covers`. The pinned conventions require a documented aggregate verification command and proof of the actual delivery path. A clean payload copy and a passing checkout-based browser run can be obtained independently. `tests/vh-adlc/workstream/browser-smoke.mjs:5-14,37-52`, `conventions/delivery.md:111-117`, `conventions/frontend-testing.md:26-38`.
PROPOSAL: Name the marketplace installation and update paths and document one local verification command that launches the installed hub and publisher without source-tree imports. Put the fixtures it uses under covered paths and use an existing reader installation to check compatibility on upgrade and rollback.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Design (Finding a question and opening its chat, Installed candidate), AC-01, AC-03 and AC-05, Test Plan AC-01, AC-03 and AC-05
EVIDENCE: The revised browser row specifies captures of populated and stale views, keyboard focus and overflow. It leaves the sign-in and native-navigation engines unspecified and omits the empty and unavailable captures and the affected zoom check. The pinned frontend standard requires Firefox for engine-sensitive sign-in and navigation, inspected captures of important states, and responsive checks beyond overflow. `conventions/frontend-testing.md:81-109,134-172`.
PROPOSAL: Assign sign-in, native-link navigation and recovery to the relevant browser projects. Add inspected captures for empty and unavailable views and check readable content, reachable controls and 200 percent zoom in the affected flow.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (Finding a question and opening its chat), AC-01, AC-02 and AC-03, Test Plan AC-01, AC-02 and AC-03
EVIDENCE: The revision changes the user-facing meanings of freshness, empty and unavailable views, and **Needs you** now includes unassigned and unenrolled questions. The pinned feature-document convention requires glossary rows and a criterion holding new or changed user-facing terms to those definitions. The current criteria use the terms without a glossary. `conventions/feature-documents.md:175-177`.
PROPOSAL: Define the affected labels in a short glossary and tie them to the existing criteria and browser assertions.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description, Owner summary, Background, Sources
EVIDENCE: The revised summary retains the claim that the prototype displayed the live issue with verified session links. The cited CLI and route parser establish support for user-supplied links checked by URL shape and label. The 23 passing tests from `bun test tests/vh-adlc/workstream docs/internal/prototypes/workstream-page/ledger.test.mjs` use fixtures and do not observe a live paired chat. The public issue confirms the Cookie example but provides no record of the claimed prototype observation or milestone decision. `plugins/vh-adlc/scripts/workstream/cli.ts:45-65`, `plugins/vh-adlc/scripts/workstream/replies.ts:15-29`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179).
PROPOSAL: Cite a dated, redacted observation and the recorded owner decision if available. Describe the prototype claims at the level the cited evidence establishes.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: The revised socket design checks the ownership, mode and symlink status of the grant directory and its files (`docs/specs/workstream-gui.md:95-102`). It permits a grant directory under a parent another account can modify. A pathname check alone cannot ensure that the subsequent connection reaches the same directory. The helper can send the publisher credential or snapshot to an unauthorized local listener without any TCP fallback. The current proofs check modes and a listener on the retired TCP port.
PROPOSAL: Require the socket and credential lookup to stay bound to a directory other accounts cannot replace. Exercise refusal of an unsafe grant path, and verify that a second hub cannot replace a live instance's socket or handoff.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Owner summary, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-08, Test Plan AC-03 and AC-08
EVIDENCE: The revision gives a replacement store a new identity to fence old writes, but **Open chat** carries only the revision and question ID (`docs/specs/workstream-gui.md:179-185,197-204,216-224`). A replacement store can reach the same revision number and contain the same question with a different paired session. If the replacement reuses the browser port and the owner signs in again, an old tab can open the new session from the old question display.
PROPOSAL: Bind navigation to the identity of the displayed publication, including its store. In the rebuild proof, reuse a revision number and question ID on the same browser origin, then verify that the old link requires a refresh.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision requires the next pass to replay the original event and bytes. It gives the installed helper no way to retain them across process exit or orchestrator replacement (`docs/specs/workstream-gui.md:132-143,167-185`). It also leaves the order of recovery and metadata capture open. If the first request never committed, successful recovery can advance the revision after the new pass has already selected its base. A direct replay in the test can pass without exercising either behavior.
PROPOSAL: Define how the next helper retrieves an uncertain request and resolves it before selecting the new base, within the five-second budget. Test both an uncommitted request and a committed request with a lost receipt after replacing the helper process, and observe the new pass publish its own verified facts.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revised five-second rule says a stalled hub leaves the last published view intact. A timeout can also occur after a transaction commits, as the AC-02 proof explicitly requires. The design gives the orchestrator no rule for distinguishing a confirmed refusal from an uncertain commit when it reports publication status (`docs/specs/workstream-gui.md:141-143,179-185`).
PROPOSAL: Define what the orchestrator reports for confirmed failure versus an uncertain commit. Check the reported result, stored revision and eventual reconciliation when a receipt is lost.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, The status pass and snapshot), AC-04, AC-06 and AC-08, Test Plan AC-04, AC-06 and AC-08
EVIDENCE: The revision adds an exact ledger-issue check independent of the workspace and workstream checks. AC-06 changes both the source and payload IDs in one request. The scope check alone can reject that request even when the hub ignores the source. AC-08's refusal under different IDs also leaves the same-scope, different-source startup case unproven.
PROPOSAL: Hold the grant directory, credential, workspace and workstream fixed while varying only the canonical ledger issue. Check refusal on publication and when reopening the stored view under a different issue.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, Finding a question and opening its chat), AC-03, AC-05 and AC-06, Test Plan AC-03, AC-05 and AC-06
EVIDENCE: The revision makes disabling a pairing an independent owner action and requires the link to stop working immediately. AC-03 always expects a refusal after a new publication. An implementation that ignores pairing revocation can pass on the revision check alone. AC-05 similarly retries the browser and publisher credentials after restart but omits the new owner administration credential.
PROPOSAL: Disable a pairing through the installed admin CLI while holding the snapshot revision fixed, then check that the browser's old link cannot redirect. After restart, verify that the old admin secret fails and the new one works through the no-echo prompt.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revision adds a refresh on tab return alongside periodic polling and leaves overlapping responses unordered (`docs/specs/workstream-gui.md:189-204`). An earlier request can finish after a newer one and restore a withdrawn question, or mark a newer successful view stale. The activation route can reject the old link, but the owner can still read and act on the restored answer instructions.
PROPOSAL: Make refreshes single-flight or ignore superseded results, including errors. Hold an earlier response across a tab return and verify that only the newer result controls the displayed questions and freshness.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Background, Product feature list increment 1, Scope, Design (The status pass and snapshot), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revision says publication verifies delivery evidence, while Scope describes the snapshot as facts the orchestrator already verifies. The existing status pass verifies blockers, and dated answers can live in separate work-item comments (`plugins/vh-adlc/references/orchestrate.md:134-140,149-158`). The revised design promises to retain verified outcomes and decisions after a rebuild without saying which evidence survives the empty store, where the pass finds it, or how to treat earlier evidence it cannot read. AC-08 checks that a current view appears after a rebuild without comparing its history.
PROPOSAL: Name the durable source and rebuild rule for verified outcomes and recorded decisions, including unreadable evidence. Rebuild with the previous hub database absent and assert the latest verified delivery, retained decisions and correctly labelled gaps.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (The status pass and snapshot, Installed candidate), AC-03, AC-04 and AC-08, Test Plan AC-03, AC-04 and AC-08
EVIDENCE: The revision writes session keys into ledger rows while promising that the previous reader can resume against that ledger. Its Markdown parser accepts the current four-cell compact rows only under the existing six-column header (`plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:61-75`). In an in-memory check, the original mixed table yielded two sessions. Adding a session-key column and leaving the compact row untouched produced `Workstream sub-session row has the wrong columns`. The specification leaves the encoding and rollback fixture open.
PROPOSAL: Specify a session-key encoding compatible with existing ledger rows. Run the installed candidate's ordinary pass against a mixed-format ledger, then have the previous reader open that exact updated body and verify its sessions, questions and history.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Product feature list increment 1, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revised Design makes a target and revision conditional on the source and keeps exact reply wording optional. AC-03 says the question shows the target and recommendation without those conditions. Its proof includes two question shapes but does not assert the displayed target, revision, option effects, authorizations or channel. It can pass while a real alternative disappears or a missing recommendation is invented.
PROPOSAL: State how sourced values and absent values appear. Assert the exact choices, authorization and answer details in a revision-specific fixture and in an informal fixture with no recommendation and only some exact replies.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revision says the owner chooses the freshness interval at grant time and that it matches the source's interval (`docs/specs/workstream-gui.md:189-195`). The existing orchestration procedure can override its two-hour active-work default independently (`plugins/vh-adlc/references/orchestrate.md:108-112,223-237`). The document leaves open what happens when those values differ at startup or the project procedure changes while the hub is running. A longer hub interval can keep chat links active after the source's stated freshness limit.
PROPOSAL: Define which interval governs and how the helper handles a mismatch without letting a procedure edit silently change the owner's grant. Test matching and mismatched intervals, including a procedure change during a run with the hub reachable.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-08, Test Plan AC-03 and AC-08
EVIDENCE: The revision adds owner-managed pairing state to the same store that the recovery instructions replace (`docs/specs/workstream-gui.md:179-185,206-214`). The normal ledger deliberately stores no native ID or URL, so the verified pass can rebuild the question view but cannot recover pairings or their disabled state. The current rebuild proof checks the view alone.
PROPOSAL: Define what survives a normal restart and what the owner must re-establish after an empty-store rebuild. Verify that recovered questions remain readable and have no active link until the owner confirms a new binding.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02 and AC-03, Test Plan AC-01, AC-02 and AC-03
EVIDENCE: The revised navigation contract resolves a question by its ID within a publication. The snapshot design requires stable IDs but does not state that question IDs are unique in the view or that an assigned key must identify exactly one verified session (`docs/specs/workstream-gui.md:145-157,167-177,216-224`). The duplicate-title proof uses distinguishable sessions and does not show what happens when two open questions claim the same ID or an assignment cannot be verified.
PROPOSAL: Define the identity and assignment checks that make the redirect unambiguous. Check that duplicate question IDs are rejected and that unresolved assignments keep their question text without an active link.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Product feature list increment 1, Scope, Design (Finding a question and opening its chat), AC-03, Test Plan AC-03, Sources
EVIDENCE: The revision tells the owner to copy both the native ID and URL from the Remote Control status panel and refuses a URL with a query. The cited provider procedure documents the panel showing a URL and QR code, and describes obtaining the ID from the URL path before any query. It does not document a separately copyable ID in that panel. The current proof gives no acceptance rule if the panel's URL needs normalization. [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control#check-connection-status)
PROPOSAL: Give an enrollment procedure that starts with the URL the supported panel actually shows and derives the ID consistently. Keep the exact-session check and prove the procedure using a redacted capture or the observed URL shape from the disposable session.

FINDING: F-15
KIND: judgement
SEVERITY: should-fix
WHERE: Scope, Design (The local service and authority, Finding a question and opening its chat), AC-06, Open Questions
EVIDENCE: The revised owner API covers pairings and exposes the effective interval for reads, but the configurable interval and grant are startup-only. The pinned API-first rule says that settings a person configures can be read and written through the API (`conventions/http-api.md:16-21`). The specification does not identify which items are immutable startup inputs or record an exception to that rule.
PROPOSAL: Ask the owner to settle the API boundary for grant and freshness settings. Recommend keeping the authorization grant immutable for a running hub and recording the startup exception explicitly.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, Installed candidate), Test Plan AC-01, AC-02, AC-03, AC-05 and AC-08
EVIDENCE: The revised aggregate proof combines automated browser scenarios with steps that require a foreground grant prompt, an authorized GitHub ledger and a live Claude session. It names no way for the scripted browser runner to start the production entry point with its normal terminal checks, and no separate invocation for the live steps. The aggregate command also omits lint. The pinned conventions require a documented aggregate check including lint and separate opt-in scenarios for real external effects (`conventions/frontend-testing.md:26-38,68-78,95-100`).
PROPOSAL: Define an unattended verification path using disposable fixtures, a supported terminal harness and the production startup path. Document lint and the separate authorized live rehearsals, with their targets and pass conditions.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat, Installed candidate)
EVIDENCE: The revised summary mentions the publisher socket and a database rebuild but omits the exact-issue startup grant, its withdrawal on stop, the separate owner administration credential and the two-hour freshness default. It describes recovery without explaining that rebuilding the question view does not restore local enrollment. These are material permissions, defaults and recovery consequences of the revision (`conventions/feature-documents.md:80-91`).
PROPOSAL: Summarize the startup confirmation, the owner-only pairing role, when the dashboard becomes stale, and what the owner needs to do after a replacement store.

FINDING: F-18
KIND: factual
SEVERITY: nit
WHERE: Design (The local service and authority), Sources
EVIDENCE: The new Bun 1.4.5 fixture claim has no command or output citation (`docs/specs/workstream-gui.md:92-93`). On the review Mac, a disposable `Bun.serve({ unix })` and `fetch(url, { unix })` fixture returned HTTP 200 with the expected Host and path. That establishes the runtime primitive.
PROPOSAL: Cite the reproducible fixture command and result beside the claim.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: The revised permission checks at `docs/specs/workstream-gui.md:100-105` forbid ACLs that let other accounts replace directory entries. A read or search ACL can still pass, and the owner-only file check names only the socket and credentials. In a disposable Mac probe, a directory retained mode `0700` with an `everyone` list and search ACL, and Bun 1.4.5 created its SQLite database at `0644` under umask `022`. The stored snapshot and pairings can therefore be readable to another account. [Apple file permission evaluation](https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/FileSystemDetails/FileSystemDetails.html)
PROPOSAL: Require effective owner-only access to the state directory and its databases and sidecar files, including inherited ACLs. Add a refusal check for a nominally `0700` state directory with an ACL that grants another account read or search access.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Owner summary, Scope, Design (The local service and authority, Finding a question and opening its chat), AC-03, AC-05, AC-06 and AC-08, Test Plan AC-03, AC-05, AC-06 and AC-08
EVIDENCE: The revised recovery proof deliberately reuses a browser origin at `docs/specs/workstream-gui.md:300`, but it checks an old tab only against another genuine hub. The page keeps polling its old loopback port and Basic credentials may be sent preemptively to a later listener there. The old page also treats that listener as its own origin. The grant, store and revision checks protect navigation only when the genuine hub handles it. [RFC 7617, reusing credentials](https://www.rfc-editor.org/rfc/rfc7617.html#section-2.2)
PROPOSAL: Bind browser sign-in, refresh and chat navigation to an authenticated hub endpoint that remains distinguishable after port reuse. Keep an authenticated tab open through shutdown and verify that an unrelated replacement listener receives no credential and cannot supply a fresh view or a chat redirect.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revised grant is for one exact issue, but `docs/specs/workstream-gui.md:120-130,147-155,194-201,209-214` leaves the canonical identity undefined. The existing reader identifies an issue by repository URL and number at `plugins/vh-adlc/scripts/workstream/github.ts:5-12,28-32`. GitHub permits repository name reuse after a rename, so those same fields can identify a different issue. The revised proof varies the source while leaving the alias-valid, identity-changed case untested. [GitHub repository rename rules](https://docs.github.com/en/enterprise-cloud@latest/repositories/creating-and-managing-repositories/renaming-a-repository), [GitHub issue response fields](https://docs.github.com/en/rest/issues/issues#get-an-issue)
PROPOSAL: Bind the grant and stored source to a forge-issued issue identity checked against the actual read. Define how a repository transfer affects that grant and test refusal when the approved locator resolves to a different issue identity.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revision adds live withdrawal and replacement at `docs/specs/workstream-gui.md:120-127`. It puts store and revision checks inside the publication transaction at lines 194-201, but leaves the ordering of the active-grant check, the commit and the withdrawal acknowledgement unspecified. The redirect checks at lines 251-256 have the same ordering gap with withdrawal and pairing disable. An accepted request can still be waiting to commit or choose its redirect when revocation succeeds. AC-06 calls for an in-flight write but leaves its pause point unspecified.
PROPOSAL: Define one ordering for revocation, publication commits and redirect authorization. Pause requests after their initial checks, complete withdrawal or disable, then verify that the resumed requests cannot commit or authorize navigation.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-03, AC-04 and AC-05, Test Plan AC-01, AC-03, AC-04 and AC-05
EVIDENCE: The revised snapshot includes historical claims as well as verified status. The rendering rule at `docs/specs/workstream-gui.md:249-250` requires inert text for choices, targets and answer channels, leaving report-supplied session names, blockers, next steps and history outside that rule. The existing dashboard escapes these values at `plugins/vh-adlc/scripts/workstream/dashboard.ts:86-115`. The generic malicious-text fixture can pass while a historical entry is rendered as active content inside the authenticated page.
PROPOSAL: Require inert rendering for every report-controlled text field and restrict active links to the specified routes. Exercise representative question, status and history fields in the authenticated browser proof.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Owner summary, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-08, Test Plan AC-03 and AC-08
EVIDENCE: The revised session-key rule says both “Retain the key through handoff” and “use a new key for a verified replacement” at `docs/specs/workstream-gui.md:164-171`. The existing procedure hands work off to replacement sessions, including resumed copies, at `plugins/vh-adlc/references/orchestrate.md:25,172-182`. A handoff that creates a new native session satisfies both descriptions. Keeping its key would keep the old chat binding on a newly published question.
PROPOSAL: Define key continuity by verified session identity. Exercise an orchestrator-only handoff, a resume of the same session and a feature handoff to a different native session.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Background, Product feature list increment 1, Scope, Design (The status pass and snapshot), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revised rebuild rule at `docs/specs/workstream-gui.md:184-192` expects the ledger to retain outcomes and their evidence references, but “Record the evidence reference and date with that outcome” does not say where to record them. The ordinary status pass records state and last reports, and dated owner answers can be on separate work-item issues. See `plugins/vh-adlc/references/orchestrate.md:114-125,152-160`. A fixture with prewritten evidence pointers can pass AC-08 even if the production pass keeps newly verified evidence only in SQLite.
PROPOSAL: Specify how the ordinary pass leaves durable evidence pointers for the facts it verifies. Prove recovery by first recording an outcome through that pass, then rebuilding without the database and recovering it from those pointers.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03, AC-04 and AC-08, Test Plan AC-02, AC-03, AC-04 and AC-08
EVIDENCE: The revised flow at `docs/specs/workstream-gui.md:147-171` writes the opaque key in the usual ledger edit and then submits the view. It defines uncertain results for the hub write only. If the ledger edit is refused or its result is unknown, one implementation can publish the new key anyway. The owner can pair it, then an orchestrator handoff can assign a different key because the original was never recorded.
PROPOSAL: Define which session assignments can be published when the ledger edit fails or its result is uncertain, while preserving readable questions. Verify a refused or ambiguous ledger write followed by a pass from a replacement orchestrator.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02, AC-03, AC-06 and AC-08, Test Plan AC-01, AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The revision makes expiry an owner-granted limit and preserves separate observation and receipt times at `docs/specs/workstream-gui.md:120-127,194-207,218-231,251-256`. It leaves the expiry calculation unspecified. A report delayed in transit can receive a new full interval if the hub starts the clock at receipt. An observation clock that runs ahead can also extend eligibility if the hub accepts the timestamp without a bound. AC-02 varies the interval and repository cadence but does not distinguish these implementations.
PROPOSAL: Define the expiry deadline from the verified observation and cap it using trusted hub time. Check delayed and future-dated reports and verify that an expired report remains readable without opening its chat.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: Under the revised restart and withdrawal rules, a retained report can be within its interval under an ended grant. At `docs/specs/workstream-gui.md:228-235`, that report satisfies the stated Fresh definition and the grant-ended Stale definition. The owner summary also skips the fresh grant and report needed after an ordinary restart. AC-08 checks credential rotation and forbids remapping, but those checks can pass even if a disabled pairing becomes active again.
PROPOSAL: Make Fresh require a successful read of a report under the current active grant and explain the restart sequence in the summary. Restart with one active and one disabled pairing, then verify the retained stale view and that only the active pairing can open after a new grant and report.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revision adds prior receipt lookup after restart at `docs/specs/workstream-gui.md:194-210`. The publisher role list at lines 137-143 names only metadata and submission. The text omits the lookup identity and response fields, and exact replay and stale-revision rejection both describe a retry after the first commit advances the revision. The AC-02 replay proof checks one revision without comparing the original and returned receipts.
PROPOSAL: Specify the read-only, scope-bound receipt lookup and which checks take precedence for an exact retry. Verify the original receipt is returned unchanged, wrong-role lookups fail, and a prior-grant write fails while lookup works with the rotated publisher credential.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Product feature list increment 1, Scope, Design (Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: At `docs/specs/workstream-gui.md:237-245`, the revised CLI rejects unsupported hosts and paths, while the owner API expressly checks only agreement between the canonical URL and native ID. A direct API call with an unsupported destination and a matching path ID distinguishes these checks. AC-03 tries a mismatched ID but does not exercise an agreeing ID on a forbidden destination.
PROPOSAL: Require the owner API to enforce the provider URL rules itself and use that validation from the CLI. Check a matching ID with an unsupported destination through the authenticated API.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Product feature list increment 1, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, Test Plan AC-03
EVIDENCE: The revised design names the action requested and the display rules for absent target, answer channel, recommendation and exact reply at `docs/specs/workstream-gui.md:173-178`. AC-03 omits the requested action, and its proof omits an assertion on the supplied exact reply and the missing-field displays. A question can pass the row while losing the only copyable reply or showing no requested action for a generic yes-or-no choice.
PROPOSAL: Include the requested action in AC-03. Assert the exact supplied reply, the missing target and channel labels, and the omission of an absent recommendation and reply text.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-06, Test Plan AC-02, AC-04 and AC-06
EVIDENCE: The revised owner-only setting at `docs/specs/workstream-gui.md:120-131` leaves its source and precedence open. Bun automatically loads repository `.env` files. If the installed helper uses the resulting environment to select an owner grant while running from a checkout, that checkout can influence selection. The proof changes the project procedure alone. [Bun environment file loading](https://bun.com/docs/runtime/environment-variables)
PROPOSAL: Define the trusted source of grant selection and exclude checkout-loaded environment and configuration from it. Verify that a conflicting checkout setting cannot enable publication or select another valid grant.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design (Installed candidate), AC-01, Test Plan AC-01
EVIDENCE: The revised AC-01 proof says to record 200 percent browser zoom and the effective viewport at `docs/specs/workstream-gui.md:294`. It drops the method and states no pass condition for reading the question or reaching its controls at that zoom. The pinned `conventions/frontend-testing.md:132-159` requires observed zoom behavior on affected flows, with the actual method and viewport recorded.
PROPOSAL: Restore the zoom method and require the owner-question flow to remain readable and operable at 200 percent. Keep a manual browser check if the automation can only resize the viewport.

### R-6

FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 to AC-06, Test Plan AC-02, AC-04 to AC-06  
EVIDENCE: The revision names `bun --no-env-file` as the helper launch rule at `docs/specs/workstream-gui.md:152-157`. Bun 1.4.5 lists `$cwd/bunfig.toml` as its default runtime configuration. That configuration can run preloads before the installed helper checks the owner's grant. The helper's process can read the protected handoff credential, so a checkout-controlled preload crosses the stated permission boundary. The revised AC-04 proof covers environment files but omits runtime configuration. [Bun runtime configuration](https://bun.com/docs/runtime/bunfig#preload)  
PROPOSAL: Specify a trusted launch context for all credential-bearing commands, including the runtime, working directory and configuration. Exercise the installed command from a checkout with a benign preload fixture and verify that the preload never runs.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04 and AC-06, Test Plan AC-02, AC-04 and AC-06  
EVIDENCE: The revised lookup at `docs/specs/workstream-gui.md:152-157,175-185` selects an exact-source grant for the status pass's ordinary ledger. `plugins/vh-adlc/references/orchestrate.md:129-131,223-228` allows the project procedure to name that ledger. If a procedure changes from source A to source B, and B already has a valid owner grant, B can be the only exact-source match. Keeping the grant files in owner-only storage still lets the procedure choose which grant the helper uses.  
PROPOSAL: Bind grant selection to an owner-controlled identity for the invoking workspace and workstream before reading the procedure's ledger locator. Use the locator and forge IDs to check the selected grant, and prove that a procedure change alone cannot select another valid grant.

FINDING: F-03  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal and status description, Owner summary, Product feature list increment 1, Scope, Design (The local service and authority, Finding a question and opening its chat, Installed candidate), AC-03, AC-05 and AC-08, Test Plan AC-03, AC-05 and AC-08  
EVIDENCE: The revision adds a trusted certificate for `127.0.0.1` at `docs/specs/workstream-gui.md:102-114`. Importing that certificate or its issuer into an ordinary browser trust store still allows a different valid certificate for the same IP through another trusted local issuer. If an unrelated listener presents such a certificate on the reused port, the retained tab can send its cached Basic password and accept that listener's responses as same-origin. AC-05 tests plaintext and untrusted TLS only. [TLS IP identity matching](https://www.rfc-editor.org/rfc/rfc9525.html#section-6.4), [Chrome local certificate trust](https://chromium.googlesource.com/chromium/src/+/main/net/data/ssl/chrome_root_store/faq.md), [Basic credential reuse](https://www.rfc-editor.org/rfc/rfc7617.html#section-2.2)  
PROPOSAL: Define how the browser verifies the enrolled hub identity before sending credentials, including the trust constraints the supported setup requires. Test port reuse with an unrelated certificate that ordinary browser validation would accept for the loopback IP.

FINDING: F-04  
KIND: factual  
SEVERITY: blocking  
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08  
EVIDENCE: The revision checks the forge-issued IDs during the ledger read at `docs/specs/workstream-gui.md:179-187` and adds session mappings and evidence pointers to the subsequent ledger edit at lines 196-207 and 220-226. GitHub's REST issue update addresses the target by owner, repository name and issue number. If the locator resolves to a different issue between read and edit, a locator-based update can send the new metadata to that issue before the hub rejects anything. AC-06 checks for a hub revision change without observing the intervening GitHub edit. [GitHub issue update](https://docs.github.com/en/rest/issues/issues#update-an-issue)  
PROPOSAL: Require the feature's ledger metadata to be written only when the write can stay bound to the authorized forge identity and repository. Exercise an identity change between read and write and verify that the other issue receives no feature metadata.

FINDING: F-05  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal, Owner summary, Product feature list increment 1, Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08  
EVIDENCE: The revised continuity rule at `docs/specs/workstream-gui.md:196-217` requires a replacement orchestrator to distinguish a same-session resume from a different native session. The durable mapping records an opaque key with the work item and local descriptors. It defines no evidence that binds those descriptors to the old native identity. When a replacement reuses the same descriptors, rereading the saved mapping can select an already paired key and route the owner to the previous chat. The revised AC-03 proof never requires identical descriptors across two distinct native sessions.  
PROPOSAL: Specify durable evidence that a later status pass can use to verify key continuity without publishing provider IDs to GitHub. Verify that a takeover preserves the pairing for the same native session and leaves an identically described replacement unpaired.

FINDING: F-06  
KIND: factual  
SEVERITY: should-fix  
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08  
EVIDENCE: The previous text put the store and revision checks, view replacement and receipt recording in one transaction. The revision at `docs/specs/workstream-gui.md:232-253` puts the final grant checks and mutation inside a transaction, then describes revision, event and receipt checks separately. A split implementation can commit the view without its receipt or allow two requests that read the same base revision to proceed. The proof pauses around database commit but does not name the gap between view and receipt changes.  
PROPOSAL: Specify one transaction for the final checks, revision advance, view replacement and receipt insert. Race distinct events against one base revision and interrupt between the view and receipt statements to prove they commit together.

FINDING: F-07  
KIND: factual  
SEVERITY: should-fix  
WHERE: Owner summary, Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08  
EVIDENCE: The revision permits a rename with the same forge IDs after owner confirmation at `docs/specs/workstream-gui.md:179-185`. The bootstrap rule makes a source change require a new hub run, and lines 255-260 reject opening a store for a different source. The document does not say whether that startup comparison uses the old locator or the stable IDs. AC-06 covers alias reuse and transfer but omits the positive rename case, so a same-identity rename can require throwing away existing pairings and receipts.  
PROPOSAL: State whether a confirmed same-identity rename keeps the store, and define the order for confirming and applying the new locator. Prove the allowed rename path alongside the existing refusal cases.

FINDING: F-08  
KIND: factual  
SEVERITY: should-fix  
WHERE: Owner summary, Background, Product feature list increment 1, Scope, Design (The status pass and snapshot, Installed candidate), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08  
EVIDENCE: The revision puts evidence in the “normal ledger's outcome record” at `docs/specs/workstream-gui.md:220-229`. The existing procedure records each sub-session's state and last report at `plugins/vh-adlc/references/orchestrate.md:114-125`. It does not define a retained outcome record for all delivery types. AC-08 records an outcome and rebuilds immediately, which can pass even if the next ordinary status edit replaces the only evidence pointer.  
PROPOSAL: Name the ledger representation for retained outcome evidence and state how routine report updates preserve it. Run another ordinary pass that replaces the work item's last report before rebuilding.

FINDING: F-09  
KIND: factual  
SEVERITY: should-fix  
WHERE: Owner summary, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06  
EVIDENCE: The new deadline at `docs/specs/workstream-gui.md:264-281,303-307` defines the expiry instant but does not say how clock corrections affect enforcement. A wall-clock implementation can revive a report and its redirect after they have expired if the Mac clock steps backward while the same grant remains active. The new future-observation and delayed-report checks do not exercise that case.  
PROPOSAL: Specify expiry behavior under clock correction so the same report cannot regain redirect eligibility. Verify both the displayed stale state and direct redirect refusal after a backward clock step.

FINDING: F-10  
KIND: factual  
SEVERITY: should-fix  
WHERE: Owner summary, Design (The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04  
EVIDENCE: The revised summary at `docs/specs/workstream-gui.md:28-33` says the installed CLI runs after the ordinary ledger edit. Lines 175-178 require the helper to bind the grant and revision before observation, and lines 189-194 put that earlier metadata call within the five-second hub wait budget. The summary gives the owner a different account of when the ordinary pass can wait on an unavailable hub.  
PROPOSAL: Describe the metadata check before verification and the submission after the ordinary edit. Include the total wait budget across both calls.

FINDING: F-11  
KIND: factual  
SEVERITY: nit  
WHERE: Design (The local service and authority), Sources  
EVIDENCE: The new TLS paragraph at `docs/specs/workstream-gui.md:111-114` reports a successful Bun 1.4.5 probe and rejection after port reuse. The record names `curl --cacert` without the complete invocation or captured result. The linked Bun documentation supports TLS setup but does not establish the observed probe. [Bun TLS](https://bun.com/docs/runtime/http/tls)  
PROPOSAL: Record the reproducible probe and its actual results for both listeners, or describe it as a planned check.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04 and AC-06, Test Plan AC-02, AC-04 and AC-06
EVIDENCE: The revision limits the Mac to one active grant and selects it before reading the proposed source (`docs/specs/workstream-gui.md:159-177,194-209`). It never establishes the invoking orchestrator's workspace and workstream from owner-controlled state. The project procedure can name the ledger (`plugins/vh-adlc/references/orchestrate.md:129-131,223-228`), and the workspace and workstream checks use the submitted payload. If B is the only active grant, a pass in A can propose B's source and scope, which agree with the selected grant. The AC-04 case can pass with A active and B merely configured.
PROPOSAL: Bind the invoking orchestrator to an owner-approved workspace and workstream before giving it access to grant metadata or publisher credentials. Run the refusal case from A with B as the only active grant and B's source and scope supplied by the procedure.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The revision accepts a Remote Control ID from the session's status panel or from a session over a “verified host path” (`docs/specs/workstream-gui.md:218-238,310-330`). The existing status procedure verifies host state and records worker reports but defines no way to bind the provider ID to the worker assigned to the question (`plugins/vh-adlc/references/orchestrate.md:110-127`). The provider documents where a person can see the URL. A verified message sender alone cannot establish that the ID in its message belongs to that sender. An ID belonging to another enrolled session would still match a valid pairing. [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control)
PROPOSAL: Name the evidence the pass must observe to bind the question's assigned worker to its native ID, and leave the route unavailable when that evidence is missing. Exercise a replacement that reports the real ID of an already paired session and verify that the question gets no link to it.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision removes dashboard metadata from the ordinary ledger edit. It still describes verifying the source on read and then performing the ordinary edit (`docs/specs/workstream-gui.md:194-216`). The revised AC-04 proof deliberately changes the locator between those operations and checks only for dashboard metadata. GitHub's REST update addresses the issue by owner, repository name and issue number. The proof can pass while the ordinary ledger body is written to a different issue, outside the permission to edit only the workstream's ledger (`plugins/vh-adlc/references/authority.md:37-38,68-72`). [GitHub issue update](https://docs.github.com/en/rest/issues/issues#update-an-issue)
PROPOSAL: Require the opted-in pass to keep the ordinary edit bound to its authorized issue and repository when the locator changes. In the race proof, verify that the unauthorized issue receives no edit and ordinary status reporting continues.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The revision adds an account-wide registry that atomically changes the selected binding and separately puts activation and withdrawal inside the hub's SQLite authorization boundary (`docs/specs/workstream-gui.md:151-166,250-265`). It leaves their shared ordering undefined. If withdrawal clears the registry before the hub revokes the grant, a failure between those steps can let the next scope activate while the old hub still accepts publication or authorizes redirects. AC-06 exercises a completed withdrawal against one hub.
PROPOSAL: Define one authoritative grant transition or require final authorization to fail closed when the registry and hub disagree. Test competing activations and interrupt a withdrawal between the registry and hub updates while publication and redirect requests are pending.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revision converts the remaining lifetime to a monotonic deadline at commit (`docs/specs/workstream-gui.md:287-304`). A wall-clock rollback between observation and commit can make a delayed report appear younger when that deadline is calculated. The timestamp can still be earlier than the hub's receipt time. The revised AC-02 proof rolls back the clock after expiry, by which time the implementation has already set the deadline.
PROPOSAL: Specify how the hub preserves elapsed age or disables links after a clock discontinuity between observation and commit. Exercise the rollback before the deadline is set and verify that neither the retained browser view nor the redirect gains extra eligible time.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Background, Product feature list increment 1), Scope, Design (The status pass and snapshot, Installed candidate), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revised rebuild rule promises to label missing history after the local database has been replaced (`docs/specs/workstream-gui.md:45-49,229-248,274-279`). The ordinary pass replaces each session's last report (`plugins/vh-adlc/references/orchestrate.md:114-119`). If that report held the only evidence pointer, an empty store cannot tell that the outcome ever existed. AC-08 also leaves the surviving history unspecified, so a fixture that loses every pointer can pass without recovering a known outcome or decision.
PROPOSAL: Label the rebuilt history as limited to surviving evidence and flag individual gaps where the remaining records identify them. Require the proof to recover a named delivery and a dated decision whose pointers survive the ordinary edit, alongside an unavailable record that must be labelled.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description, Context (Owner summary, Product feature list increment 1), Scope, Design (The local service and authority, Installed candidate), AC-05 and AC-08, Test Plan AC-05 and AC-08
EVIDENCE: The revised design requires a fresh hostname on every run (`docs/specs/workstream-gui.md:35-37,103-119`). AC-05 tests unrelated certificates on the reused port and rotates the password. A hub that reuses one hostname with a correctly signed certificate can pass those checks. A tab left open from the old run would still address the restarted hub's origin if it receives the same port.
PROPOSAL: Compare the printed origins across two production-path starts and force the second run to reuse the port in the fixture. Verify that the retained tab cannot authenticate or refresh against the new run.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-06 and AC-08, Test Plan AC-06 and AC-08
EVIDENCE: The revision says a confirmed same-ID rename preserves the view, receipts and pairings (`docs/specs/workstream-gui.md:198-205,260-279,319-321`). AC-06 checks that the existing store opens for the recorded forge IDs and that its revision does not change. AC-08 checks retained state across a restart without a rename. Both can pass if rename-specific startup discards some of the retained state.
PROPOSAL: After the confirmed rename, read the retained view and a known prior receipt, then publish under the new grant and verify that the active pairing opens and the disabled pairing stays disabled.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The redirect contract requires the displayed store ID, grant ID, revision and question ID to match (`docs/specs/workstream-gui.md:323-331`). The revised AC-08 replacement-store replay changes both the store and the grant. The redirect can therefore ignore either selector and still refuse that request. The withdrawal race in AC-06 tests the absence of an active grant before reactivation.
PROPOSAL: With a fresh report and a working redirect as the positive control, vary only the displayed store ID and then only the displayed grant ID. Require refusal without a redirect in both cases.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-06, Test Plan AC-02, AC-04 and AC-06
EVIDENCE: The revision uses the launcher’s OS working directory to establish which workstream invoked it (`docs/specs/workstream-gui.md:162-172`). The working directory identifies where a command started. A command launched by workstream A can run with workstream B’s directory, so the check can hand A access to B’s publication metadata and credential. AC-04 changes the proposed source and scope while keeping the working directory in A.
PROPOSAL: Bind the publisher to an owner-authorized invocation whose workstream identity the caller cannot choose. Exercise an invocation from A whose launcher sees B’s working directory and require refusal before credential or metadata access.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08, Sources
EVIDENCE: The revised source check requires the repository numeric ID and issue node ID from the actual ledger read (`docs/specs/workstream-gui.md:207-217`). The cited REST issue response supplies `node_id` and `repository_url` but no repository numeric ID. The existing reader validates that URL and returns the body, without either stable ID (`plugins/vh-adlc/scripts/workstream/github.ts:17-38`). A separate lookup by mutable repository name leaves the design without a rule tying the returned repository ID to the issue body used for publication. [GitHub Get an issue](https://docs.github.com/en/rest/issues/issues#get-an-issue)
PROPOSAL: Name the authenticated forge query that returns the ledger body, issue identity and its repository identity together. Verify those fields with a disposable GitHub ledger and require refusal when the source read cannot establish their relationship.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-04 and AC-06, Test Plan AC-03, AC-04 and AC-06
EVIDENCE: The revision adds a terminal confirmation that prints report-controlled question text alongside the canonical destination (`docs/specs/workstream-gui.md:311-324`). The inert-text rule and hostile-text proof cover the browser. Terminal controls in the question can change what the administrator sees at the confirmation prompt, undermining the owner’s approval of the exact question and destination.
PROPOSAL: Render the stored question and its identifying context as inert text in the admin terminal, with a distinct canonical destination and confirmation prompt. Add a pseudo-terminal proof that hostile question text cannot alter those fields or the prompt.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The revision allows fresh confirmation for a retired session and promises that a revoked pairing produces a refresh instruction (`docs/specs/workstream-gui.md:318-336`). The redirect contains only the publication and question selectors. If the owner disables the first pairing and confirms a replacement for the same question under the same publication, a link left open in an old tab can resolve to the replacement. The pause-and-disable proof stops before that replacement exists.
PROPOSAL: Bind each rendered link to its particular pairing, or require a new publication before a disabled pairing can be replaced. Confirm a replacement and check that a link captured under the disabled pairing still refuses to redirect.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The revised AC-03 proof isolates the store and grant selectors, but its replacement-view case does not require a current pairing before trying the old link (`docs/specs/workstream-gui.md:327-332,374`). A redirect that ignores the supplied revision can pass that case by finding that the replacement question has no pairing yet.
PROPOSAL: Pair the question again under a new revision with the same question ID and demonstrate a working current redirect. Then vary only the revision, followed by a separate check that varies only the question ID.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Background, Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: AC-02 still says the normal opted-in status pass publishes. The revised design and proof allow a standalone read-only refresh, and AC-04 no longer runs the ordinary workflow with and without opt-in (`docs/specs/workstream-gui.md:200-205,361-366,373-378`). The existing `status` request refreshes the ledger, and the ordinary procedure records dated answers (`plugins/vh-adlc/references/orchestrate.md:110-125,152`). The new proofs can pass while normal `status` never refreshes the dashboard or opt-in breaks ordinary answer recording.
PROPOSAL: Specify what invokes dashboard publication on demand and during ordinary status work, then align AC-02 and AC-08 with those entry points. Exercise ordinary status and dated-answer recording with the dashboard enabled and disabled on the disposable ledger.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03 and AC-08, Test Plan AC-02 and AC-08
EVIDENCE: The revision uses monotonic attempt age for expiry but still rejects a new observation at or below the last accepted wall-clock timestamp (`docs/specs/workstream-gui.md:267-269,285-300`). After the clock is corrected backward, an entirely fresh observation can be rejected until the clock catches up to the saved timestamp. The new rollback proof checks when links expire and never establishes that the next genuinely fresh pass can publish.
PROPOSAL: Define publication ordering and recovery after a clock correction without allowing an older observation to win. After a rollback, verify that a fresh read can replace the view and a delayed pre-rollback attempt cannot.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revision retains attempt IDs only until expiry, checks a live attempt for a new write, and promises the original receipt for an exact retry under the same active grant (`docs/specs/workstream-gui.md:250-269,289-293`). AC-02 does not distinguish replay after the attempt is evicted from replay while it is still live. It can also pass without checking that an expired attempt rejects a previously uncommitted event.
PROPOSAL: Run both cases after attempt expiry with the same valid grant. Require the unchanged receipt and revision for the committed replay, and no receipt or revision advance for the uncommitted event.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The five-second budget covers metadata and publication together (`docs/specs/workstream-gui.md:29-34,219-222`). The revised proof stalls the hub after accepting a connection. If that stall consumes the whole budget during metadata, an implementation with two independent five-second timeouts can pass.
PROPOSAL: Have metadata succeed after consuming most of the budget, then stall publication. Measure the combined wait and require the status summary and unconfirmed-publication result at the shared deadline.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, Installed candidate), AC-05 and AC-06, Test Plan AC-05 and AC-06
EVIDENCE: The revised AC-05 row drops the explicit checks for credentials in browser data, errors, URLs and logs, and replaces the specific SQLite and sidecar mode and ACL assertions with “permissions” (`docs/specs/workstream-gui.md:127-152,364-365,376`). A hub that refuses unsafe directories and rotates its credentials can pass while exposing a role secret in an error or creating a sidecar with wider access.
PROPOSAL: Restore negative assertions for each fixture secret outside its intended channel and inspect the effective access of normally created databases, sidecars and handoff files.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revision makes stable IDs conditional on available evidence, still requires unique question IDs, and promises every current question in **Needs you** (`docs/specs/workstream-gui.md:224-238,302-309`). The existing Markdown reader derives the question ID from its title and detail (`plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:96-123`). Distinct open decisions with identical recorded text can therefore collide. Neither proof requires both questions to survive when the source provides no stable ID.
PROPOSAL: Define how the publisher assigns distinct IDs within one publication when the source lacks stable identifiers. Seed two such open decisions and verify that both remain readable and that pairing one confers no link on the other.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary, Background, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08, Open Questions
EVIDENCE: The revision makes the owner find and open the native chat before pairing, then repeats that work after every publication even when the open decision is unchanged (`docs/specs/workstream-gui.md:23-27,224-228,311-322`). Finding the right chat was the friction in the Cookie wait example. The existing procedure calls for status passes before admissions and after worker reports, so a routine refresh can erase a useful link while the same decision still waits (`plugins/vh-adlc/references/orchestrate.md:108-110`). The tests can pass without showing a usable flow for that case.
PROPOSAL: Ask the owner to choose between confirmation for every publication and retaining confirmation only while the exact decision and owner-verified destination remain unchanged. Rehearse an unchanged refresh followed by a changed decision so the owner can assess the repeat work and the confirmation boundary.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, Installed candidate), AC-02, AC-04, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-05, AC-06 and AC-08
EVIDENCE: The revision puts the active publisher capability in the harness launch environment while treating checkout code as untrusted (`docs/specs/workstream-gui.md:166-186`). An ordinary child shell on this Mac inherited a disposable fixture variable from its parent. The clean Bun startup and the rule for forge subprocesses leave other harness children, including checkout hooks and commands, free to inherit the credential. AC-04 starts its negative case with an already revoked capability, so it cannot detect this exposure.
PROPOSAL: Keep the capability within the installed publisher’s trust boundary and define how the authorized harness invokes publication without exposing the credential to checkout code. Exercise an authorized launch with a benign checkout child and verify that the child cannot obtain the capability or access publisher metadata.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The new carry-forward rule compares action, target, options, reply channel and assignment details. The design and AC-03 name the decision’s target revision as a separate field (`docs/specs/workstream-gui.md:235-251,330-355,385`). A question with the same stable ID and wording can move from one commit to another while satisfying the listed comparisons. The new publication would offer a chat link for a decision the owner confirmed at a different commit.
PROPOSAL: Bind carry-forward to the exact decision the owner confirmed, including the target revision and the recorded authorization and reply text for each choice. Change only the target revision in the test and require a new confirmation.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revision adds a new pairing ID to redirects, but the owner API still checks publication selectors when storing or disabling a pairing (`docs/specs/workstream-gui.md:266-275,330-355`). Within one publication, a delayed or retried confirmation can arrive after a disable or replacement and restore the previously revoked destination under a fresh pairing ID. The proof retries the old redirect after replacement and never exercises a delayed or replayed owner mutation.
PROPOSAL: Bind each pairing mutation to the pairing state the owner saw and recheck it at commit in the same ordering as publication and revocation. Exercise delayed confirmation, lost-response retry and stale disable against a replacement in the same revision.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (The local service and authority, Installed candidate), AC-05 and AC-06, Test Plan AC-05
EVIDENCE: The revised AC-05 row requires every fixture secret to be absent from “all other roles’ output.” The design requires the authenticated owner CLI to print the publisher capability on its controlling terminal (`docs/specs/workstream-gui.md:149-156,399`). The row also says “on-disk state” without distinguishing the authentication secrets from the TLS keys the design requires in protected storage (`docs/specs/workstream-gui.md:114-119,129-137`).
PROPOSAL: Name the permitted channels for each secret and make the absence assertions against every other channel. Check that the protected TLS keys remain in their designated storage and that the publisher capability appears only on the authorized terminal during issuance and through its intended authentication path.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Context (Owner summary, Background, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-03, Test Plan AC-02, AC-03 and AC-08, Open Questions
EVIDENCE: The revision reduces repeat pairing only where a decision already has an unambiguous stable source ID. The Mac pilot’s Cookie wait entry has no such identifier, and the current Markdown reader hashes the title and detail, which can collide for two distinct questions (`plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:96-123`). The existing procedure runs routine status passes before admissions and after worker reports (`plugins/vh-adlc/references/orchestrate.md:108-119`). A synthetic stable-ID fixture can pass while every routine publication of the pilot decision still clears its link. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Ask the owner whether to accept per-publication pairing for the current Markdown format or adopt a durable decision identifier that the previous reader can tolerate. Demonstrate the chosen behavior with a fixture in the pilot’s actual format.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08, Sources
EVIDENCE: The revision replaces the repository numeric ID with a GraphQL node ID and persists both node IDs for later reopening and rename checks (`docs/specs/workstream-gui.md:214-228,294-299`). GitHub documents two ID encodings for the same object and a header that selects the new encoding. The spec leaves activation, publication and reopening free to use different encodings, which can reject the same source as a different one. [GitHub’s GraphQL node ID migration guide](https://docs.github.com/en/graphql/guides/migrating-graphql-global-node-ids)
PROPOSAL: Specify one canonical opaque ID representation across activation, publication, rename verification and reopening. Verify that an encoding change cannot make the same issue appear to belong to a different store.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Background), Scope, Design (The status pass and snapshot, Installed candidate), AC-02 and AC-08, Test Plan AC-02 and AC-08, Sources
EVIDENCE: The revised query selects the body and both IDs, but the current Mac Markdown reader also requires `title` and `updatedAt` and uses the latter to interpret dated history (`plugins/vh-adlc/scripts/workstream/github.ts:34-38`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:153-169`). The spec leaves those inputs undefined for the new read. GitHub’s schema supports all the fields, but the citation beside the claimed #179 probe is a general guide. The local `gh api graphql` attempt stopped for lack of authentication, so I could verify the schema but could not reproduce the stated response. [GitHub GraphQL Issue fields](https://docs.github.com/en/graphql/reference/issues#issue)
PROPOSAL: Select the metadata needed by the Markdown adapter from the same verified issue object, or define how the new reader handles the pilot without it. Cite the probe command and a redacted response summary, and use that shape in the publisher proof.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The revision requires continuous presence and an unambiguous stable ID for carry-forward, and limits fallback IDs to one publication (`docs/specs/workstream-gui.md:235-254`). The proof checks two ID-less questions in one view and an uninterrupted refresh of a stable question. It can pass if a fallback pairing survives a refresh, or if a stable pairing reappears after the question was missing or ambiguous.
PROPOSAL: Publish the next view after pairing a question without a stable ID and require it to be unpaired. For a stable ID, publish a gap or ambiguous view, then restore the original decision and require a new confirmation.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-06, Test Plan AC-02 and AC-04
EVIDENCE: The revision introduces a standalone refresh that writes to the hub and lets the project procedure request it (`docs/specs/workstream-gui.md:187-211`). The existing status pass checks plugin freshness first, and the upgrade rule says a stale orchestrator writes nothing (`plugins/vh-adlc/references/orchestrate.md:108-114,166-178`). The standalone path can be implemented without that check, leaving a stale session able to publish with its still-active capability.
PROPOSAL: Apply the existing freshness gate before either entry point can publish. Exercise an authorized harness that becomes stale after a candidate update and verify that it leaves the hub unchanged.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised AC-02 proof checks whether a fresh attempt can publish after a clock correction and whether a delayed attempt is rejected. It drops the explicit check that an in-progress report gets no extra eligible time in the browser or redirect route, and that a stale report stays stale after the clock moves back (`docs/specs/workstream-gui.md:282-290,303-319,396`). Publication ordering can pass while either link-authorization path still uses wall-clock time alone.
PROPOSAL: Measure eligibility in the retained browser view and the redirect route after a correction between observation and commit. Move the wall clock back after the same report expires and require both paths to keep the link disabled.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-04, Test Plan AC-04
EVIDENCE: AC-04 requires zero model calls, harness sends and GitHub writes from dashboard reads and unsupported operations. The revised proof checks “zero unauthorized sends or writes” and exercises the ordinary workflow with publication enabled and disabled without requiring the disabled run to produce no hub write (`docs/specs/workstream-gui.md:381-398`). It can pass with a model call or with publication enabled regardless of the owner’s launch choice.
PROPOSAL: Count model calls, harness sends and forge writes explicitly during dashboard reads and unsupported requests. Require ordinary status and dated-answer recording to succeed in both launch modes, with zero hub publications in the disabled mode.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: The revision makes the capability grant-scoped, invalidates it on restart or withdrawal and conveys the replacement only at launch (`docs/specs/workstream-gui.md:149-177`). The restart summary omits relaunching the orchestrator. AC-08 puts authenticated prior receipt lookup before its activation step, even though the new capability is issued only after activation (`docs/specs/workstream-gui.md:48-51,277-283,401`).
PROPOSAL: State that the owner activates the replacement grant and launches the publisher with its new capability before looking up a prior receipt or publishing again. Verify the old running harness is refused and the newly authorized launch can retrieve the receipt before it publishes a fresh view.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-03, Test Plan AC-02 and AC-03
EVIDENCE: The revised AC-02 row replaces checks for duplicate IDs, future observation times and unsupported schemas with general “field errors.” These refusals remain required by the design (`docs/specs/workstream-gui.md:246-254,282-292,308-310`). An implementation could satisfy the row by returning a field error for a missing value while accepting ambiguous IDs, an invalid observation time or an unsupported version.
PROPOSAL: Name each retained refusal and require the expected field error where applicable, with no revision advance or receipt for the rejected request.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority), AC-05 and AC-06, Test Plan AC-04, AC-05 and AC-06
EVIDENCE: The revision keeps the publisher capability out of the checkout child's environment, but the child still runs as the Mac owner without a specified sandbox. The database and TLS private keys rely on owner permissions (`docs/specs/workstream-gui.md:129-138,166-181`). macOS grants those permissions to processes with the owner's effective UID. A checkout child can reach private state and keys directly without authenticating to the hub. [Apple's macOS permissions documentation](https://developer.apple.com/library/archive/documentation/Security/Conceptual/AuthenticationAndAuthorizationGuide/Permissions/Permissions.html)
PROPOSAL: Enforce an OS boundary between untrusted checkout processes and the hub's state, keys and trusted launch inputs. Exercise that boundary in the installed fixture while a grant is active.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Background and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-02 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision makes preparation credential-free and reserves verification and publication for the independent owner command (`docs/specs/workstream-gui.md:203-216`). AC-08 still requires the next verified status pass to rebuild the store. Other paragraphs attribute delivery verification and the displayed verification time to that same status pass or orchestrator (`docs/specs/workstream-gui.md:259-267,319-320,364-365,397`). The owner command can satisfy the recovery proof while leaving AC-08 as written unmet.
PROPOSAL: Assign verification, its displayed timestamp and rebuilding to the owner publisher throughout. Require AC-08 to rebuild through the installed owner command and verify that preparation alone leaves the new store empty.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context (Owner summary and Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revision replaces the comparison of the displayed options with a comparison of their effects, authorizations and exact reply text (`docs/specs/workstream-gui.md:241-255`). With those fields absent, changing a choice label from “Park” to “Continue” can preserve the listed values. The new publication can then open a chat using confirmation for a different decision.
PROPOSAL: Bind carry-forward to the identity and displayed meaning of every choice, including choices with no recorded details. Hold the stable question ID fixed in the proof, change only a choice label that changes the decision, and require the owner to confirm the link again.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary and Background), Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02, AC-04, AC-06 and AC-08, Test Plan AC-01, AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision gives the authenticated owner publisher responsibility for verification. The ledger query binds the exact GitHub origin and node IDs, but the next step collects evidence from “accessible referenced records” supplied by the untrusted ledger. The restriction on configured tracker links applies to rendered links (`docs/specs/workstream-gui.md:207-227,259-267,355-357`). The evidence reader has no stated authorization limit for referenced sources or credential-bearing requests.
PROPOSAL: Specify which forge records the grant authorizes the publisher to verify. Resolve references through trusted forge endpoints and verify that an out-of-scope pointer causes no authenticated read and contributes no verified evidence.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revision requires both entry points to use the existing orchestrator freshness gate. `plugins/vh-adlc/scripts/loop/plugin-version.ts:33-56` chooses the installed version by repository path and reports `stale: false` when it cannot read a matching install record. The owner publisher starts outside the checkout in a clean environment. The spec leaves its repository and trusted install-record source unspecified. The proof supplies stale context and can pass while real project-scoped launches miss an update.
PROPOSAL: Specify how each entry point resolves the relevant project and trusted install record, and what it does when freshness cannot be established. Exercise a project-scoped update and an unreadable record through the installed commands.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revision introduces credential-free preparation, but it names neither the opt-in control nor the required output beyond “the selected issue and observed status.” Project procedure can still “request the optional publisher,” and disabled mode is tested only for zero publications, which preparation must satisfy in both modes (`docs/specs/workstream-gui.md:184-186,203-212,404-406`). The test can pass when preparation produces nothing or runs despite opt-out.
PROPOSAL: Define who enables preparation, what the orchestrator passes to it, and the minimum useful result. Verify the actual result in both invocation paths and check that opt-out skips preparation while preserving ordinary status work and independent owner publication.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Background), Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, Test Plan AC-03
EVIDENCE: The revised Markdown fallback says the owner can answer through the displayed channel. The display rules show “Not recorded” for a missing channel, while pairing starts by locating Claude through that channel (`docs/specs/workstream-gui.md:245-254,333-335`). The Mac ledger's Cookie wait question records exact reply text without naming its destination. The prototype fills absent destinations with “Orchestrator chat” (`plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:104-121`). [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Specify how the owner finds and confirms the destination when the ledger omits it. Rehearse the Cookie wait case and verify that any inferred route is distinguishable from a recorded one.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The new pairing mutation rule defines an exact retry and a stale version, but gives no outcome for reusing a request ID with a different mutation and a current version (`docs/specs/workstream-gui.md:345-351`). An implementation can return the receipt for the wrong operation or apply the second operation under the reused ID. The current proof uses matching bytes for the retry.
PROPOSAL: Bind each request ID to its authorized scope and original mutation. Define the conflict response and receipt lookup boundaries, then test reuse of an ID with a changed confirmation or disable request.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The status pass and snapshot, Installed candidate), AC-02 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision moves publication into a separate owner command. After an uncertain response, receipt lookup requires the event ID, but the command has no specified way to give the owner that ID before exiting (`docs/specs/workstream-gui.md:233-236,269-292`). A fixture with a captured event ID can pass the replay and restart checks while an owner who loses a response has no way to perform the lookup.
PROPOSAL: Give the owner a nonsecret receipt lookup handle that survives a lost response. Test lookup from a separate installed command invocation using only that handle and current authorization.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design (The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revision requires `X-Github-Next-Global-ID: 1` for activation, publication, rename verification and reopening. The proof inspects a canonical read and a same-ID rename, but can pass with a fixture that always emits canonical IDs. GitHub's default response can use the legacy encoding, so a missing header on any one path can make the same ledger appear to be a different source. [GitHub's global node ID migration guide](https://docs.github.com/en/graphql/guides/migrating-graphql-global-node-ids)
PROPOSAL: Check the header on all four paths with a fixture that returns distinct encodings for the same object depending on the header. Verify that the canonical identity preserves the store across a rename and reopen.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, Installed candidate), AC-05, Test Plan AC-04 and AC-05
EVIDENCE: The revision moves capability entry to the publisher's controlling terminal and requires a no-echo prompt. The rewritten AC-05 row allows the authorized terminal as a secret channel and no longer checks input echo (`docs/specs/workstream-gui.md:152-180,193-196,407`). A publisher that echoes the capability during entry can pass the channel assertions.
PROPOSAL: Inspect the production publisher and admin prompts in a pseudo-terminal. Verify that secret input is not echoed and that redirected streams do not become a fallback credential channel.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Background and Product feature list increment 1), Design (The status pass and snapshot), AC-03, Test Plan AC-03
EVIDENCE: The owner summary promises continuity for identifiable decisions. The revision states later that current Mac Markdown decisions without stable IDs lose their pairing at each publication (`docs/specs/workstream-gui.md:23-35,238-247`). The cited pilot illustrates that format, so repeated confirmation is part of the owner's first-milestone workflow. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Tell the owner in the summary that these questions stay visible but need a fresh link confirmation after each publication.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Design (The status pass and snapshot), Sources
EVIDENCE: The revision cites GitHub's migration guide for canonical encoding at `docs/specs/workstream-gui.md:226`. Sources still lists only the separate global node ID overview for GraphQL identity (`docs/specs/workstream-gui.md:1403-1405`). [GitHub's global node ID migration guide](https://docs.github.com/en/graphql/guides/migrating-graphql-global-node-ids)
PROPOSAL: Add the migration guide to Sources and identify the header behavior it supports.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-05, Test Plan AC-02, AC-04 and AC-05
EVIDENCE: The revision tells the owner publisher to pass the project root to the existing context check while keeping its launcher outside the checkout. The check runs `fetchTip` before it returns plugin status, and `fetchTip` runs Git in that project using its configured origin (`plugins/vh-adlc/scripts/loop/procedure.ts:15-28`, `plugins/vh-adlc/scripts/loop/freshness.ts:22-46`). Git can invoke a command selected by repository configuration during a fetch. The trusted publisher can therefore cross the separate-UID boundary even with a clean environment and working directory. The Bun preload test misses this path. [Git configuration reference](https://git-scm.com/docs/git-config#Documentation/git-config.txt-coresshCommand)
PROPOSAL: Give the publisher a freshness check that reads trusted native install metadata without running the checkout's Git context. Verify that the installed publisher can check freshness with checkout-controlled Git configuration present and without invoking it.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision limits authenticated evidence reads to the approved repository. The ledger query still asks for the issue body by owner, repository name and number before checking either returned node ID (`docs/specs/workstream-gui.md:227-243,276-283`). If the repository name is reused, the query can return the replacement repository's issue body to a credential with access to both. Rejecting it afterward protects the hub store but leaves the read outside the grant.
PROPOSAL: Scope ledger content reads to the approved immutable identity. Use identity-only queries where a locator must first be resolved, and require the mismatch fixture to show that no out-of-scope body was requested.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (The local service and authority, Installed candidate), AC-05 and AC-06, Test Plan AC-04, AC-05, AC-06 and AC-08
EVIDENCE: The added OS rule requires isolation only “while the hub holds private state or keys” (`docs/specs/workstream-gui.md:138-144`). The design keeps trusted launch inputs, issuer keys and committed state across runs (`docs/specs/workstream-gui.md:114-118,129-137,319-324`). Checkout code run as the owner between runs can read those files or change the inputs used at the next launch. The active-grant fixture can pass without checking that interval. [Apple's macOS permissions guide](https://developer.apple.com/library/archive/documentation/Security/Conceptual/AuthenticationAndAuthorizationGuide/Permissions/Permissions.html)
PROPOSAL: Apply the separate-account rule throughout installation, use and restart while trusted launch inputs or private artifacts exist. Verify the boundary with the hub stopped as well as while it serves.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (The local service and authority), AC-05, Test Plan AC-05
EVIDENCE: The revised criterion says “The owner account's files and trusted launcher are inaccessible to the separate untrusted account” (`docs/specs/workstream-gui.md:422`). The design protects specific hub files and requires that the separate account cannot modify the launcher and configuration. The proof checks those narrower properties (`docs/specs/workstream-gui.md:129-144,434`). A correct hub can pass the proof on a Mac where the owner shares an unrelated file or installs a readable launcher.
PROPOSAL: Name the hub files and socket that must deny access and the trusted launch inputs that must deny modification. Match each required denial to an observed check in AC-05.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary and Background), Scope, Design (The local service and authority, The status pass and snapshot), AC-01, AC-02, AC-06 and AC-08, Test Plan AC-01, AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The new evidence rule checks the forge object's identity and, for a decision, its author. It leaves the grant's owner identity unbound at activation and gives no rule tying the actual record to the decision, target and revision displayed (`docs/specs/workstream-gui.md:164-171,276-289`). The current procedure has the orchestrator record owner answers, sometimes in a shared ledger body whose author identifies the whole issue (`plugins/vh-adlc/references/orchestrate.md:127-132,152`). A genuine same-repository owner-authored issue or comment can therefore be attached to a different claimed decision and still pass the specified identity and author checks. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Bind a stable owner identity through authenticated activation and define what exact evidence establishes each displayed decision. Test an unrelated owner-authored pointer and an existing orchestrator-recorded answer, preserving the answer procedure and showing claims with weaker evidence as unverified.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Background and Product feature list increment 1), Scope, Design (The status pass and snapshot), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision replaces “completed non-code outcome” with “recorded owner decision” in the rule for verified delivery (`docs/specs/workstream-gui.md:276-289`). Decisions can be genuine without delivering work. The pilot ledger records an owner direction to leave an item with another harness. The revised rule lets a newer verified direction like that displace the latest actual delivery required by AC-01. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Define which verified records qualify as deliveries and retain other verified decisions in history. Seed a newer verified scheduling decision and check that it leaves the latest delivery unchanged.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Background), Design (The status pass and snapshot, Finding a question and opening its chat), AC-03, Test Plan AC-03
EVIDENCE: The revision defines a manual lookup when the source omits the answer channel, but the fallback and disconnected-session instructions still send the owner to the displayed channel (`docs/specs/workstream-gui.md:253-271,355-358,391-394`). Cookie wait has no recorded channel. The proof checks the “Not recorded” label and can pass even if the owner gets no usable guidance to locate the original question. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Use the original-question lookup consistently when the channel is absent. Rehearse locating and pairing the original Cookie wait question, then check the same guidance when its native link is unavailable.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revision adds a request-ID conflict with a named field, but AC-03's proof requires only a `409` and unchanged pairing (`docs/specs/workstream-gui.md:369-376,432`). A retry carrying a changed body and the old pairing version can get the same status from the stale-version check, even when the server ignores request-ID reuse.
PROPOSAL: Reuse the request ID with changed contents and the current pairing version. Require the response to name the request-ID field and verify that pairing state and the original receipt remain unchanged.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revision makes preparation an owner-controlled opt-in. The Owner summary and increment 1 still describe it as an ordinary status-pass step. AC-04 retains “Disabled mode has zero hub publications” and now also requires the independent publisher to work with preparation disabled (`docs/specs/workstream-gui.md:31-37,82,190-194,210-225,433`).
PROPOSAL: State in the owner-facing sections that the setting controls preparation. Prove that disabled status and on-demand requests invoke no prepare command, then verify that a separate owner invocation can still publish.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision adds preparation results, a printed receipt handle and a distinct unconfirmed outcome. The proof checks what the CLI prints and calls receipt lookup, but leaves the streams, exit outcomes and machine-readable data contract open. The pinned `conventions/terminal-output.md:43-67,77-84` requires those contracts to stay stable and calls for redirected output checks. A human-readable run can pass while the orchestrator mistakes an unconfirmed write for success or cannot parse the preparation result.
PROPOSAL: Define the data and diagnostics streams and exit outcomes for preparation, publication and lookup. Check redirected output, capture both printed IDs, and verify that the separate lookup distinguishes a committed attempt from one that never committed.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary and Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revision explicitly compares each ordered choice and its label for pairing continuity. It still leaves the displayed recommendation outside the comparison, while the Owner summary says that a changed decision needs confirmation (`docs/specs/workstream-gui.md:24-29,253-271,377-380`). An update recommending a different choice can either retain or clear the link under the current wording. The new label-change proof leaves that case open.
PROPOSAL: Define whether a recommendation-only change retains the existing pairing. Hold the question and all choice fields fixed in the proof and change only the recommendation.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision separates locator validation from the content read. The second query selects the repository by node ID but still selects the issue by number. It requests `body` before comparing the returned issue ID. AC-02 changes the locator, and AC-06 calls for a transfer, but neither stages the transfer after a successful identity lookup and observes the subsequent request. GitHub documents transfer redirects for issue URLs and describes the GraphQL field as a lookup by repository and number. Those sources do not establish what the GraphQL lookup returns in that interval. `docs/specs/workstream-gui.md:230-242,450,454`. [GitHub repository schema](https://docs.github.com/en/graphql/reference/repos#repository), [GitHub issue transfers](https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/transferring-an-issue-to-another-repository)
PROPOSAL: Verify that the content lookup stays bound to the approved issue and repository when a transfer occurs between the two calls. Exercise that ordering against GitHub and assert the content request and response as well as the unchanged hub state.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-06 and AC-08, Test Plan AC-06 and AC-08
EVIDENCE: The revision requires owner approval of the GitHub origin, repository and issue node IDs, and issue number. The confirmation procedure names the canonical issue but leaves the identity fields and the repository-wide PR and release evidence permission implicit. It also leaves open which trusted process performs the authenticated identity check on initial activation or reopening, before the publisher receives a capability. A fixture can satisfy the header and mismatch checks without exercising how the owner reviews and authorizes those reads. `docs/specs/workstream-gui.md:165-188,230-246,296-301,425-431,454-455`.
PROPOSAL: Specify which trusted command resolves the identity, which credential authorizes that read, and which identity and evidence scope the owner sees before confirmation. Require the installed activation and reopen checks to exercise that sequence.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision says preparation uses the ordinary status freshness check and refuses missing or unreadable install metadata. The existing check explicitly returns `stale: false` without a matching install record, and its test requires that result. AC-02 calls for exercising missing metadata through both commands but specifies only the unchanged hub state, which preparation must preserve even if it mistakenly returns `prepared`. `docs/specs/workstream-gui.md:219-228,450`; `plugins/vh-adlc/scripts/loop/plugin-version.ts:33-56`; `tests/vh-adlc/loop/plugin-version.test.ts:59-61`.
PROPOSAL: Define the preparation-specific metadata refusal and preserve ordinary status behavior when the optional step refuses. Check the installed commands' exact refusal results and observe that the owner publisher invokes no Git process during its freshness check.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-05, Test Plan AC-02, AC-04 and AC-05
EVIDENCE: The revised flow runs preparation in the unprivileged harness context and keeps the owner-only settings protected while the hub runs or is stopped. The owner enables preparation in local workstream settings, but the spec gives the harness no defined way to read that choice. A fixture that runs both commands as the owner can prove opt-in and opt-out without showing that they work across the required OS boundary. `docs/specs/workstream-gui.md:130-145,191-195,211-228,450,452-453`.
PROPOSAL: Specify how the separate harness account reads the owner's preparation setting without reaching protected configuration or gaining the ability to enable it. Run the enabled and disabled scenarios across the two accounts.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-05, Test Plan AC-04 and AC-05
EVIDENCE: The revision adds the runtime and native install metadata to AC-05's modification boundary. Its proof still names only changes to the launcher and settings. The stopped-hub step repeats those checks, and AC-04's checkout preload and Git tests exercise different inputs. The proof can pass while the selected Bun executable or install record remains writable by the separate UID. `docs/specs/workstream-gui.md:139-145,183-188,219-226,441,452-453`.
PROPOSAL: Attempt modification and replacement of the actual selected runtime, install record, launcher and configuration as the separate UID while the hub serves and after it stops.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04, AC-05 and AC-08
EVIDENCE: The revision calls the stdout protocol versioned but leaves the record keys, their types and required fields open. It also says `publish` writes an `attempt` before its result, although a refusal during metadata authorization gives the command no store ID. The preparation refusal and unauthorized receipt lookup have no stated stdout shape. Parsing newline-delimited JSON and checking exit codes can pass with incompatible caller behavior. `docs/specs/workstream-gui.md:211-214,230-261,322-335,450,452-455`; `conventions/terminal-output.md:53-67,77-84`.
PROPOSAL: Define the version, discriminator, payload and exit code for each command outcome, including refusals before an attempt exists. Check complete transcripts and exit codes through the installed entry points with stdout and stderr redirected.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (The status pass and snapshot, Installed candidate), AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The new `publish` writes JSON status records, while the existing `publish LEDGER.md` takes a batch on stdin and writes updated Markdown on stdout. The installation and rollback proof preserves the GitHub reader but does not check the existing command. The new contract leaves room to replace that command even though the pinned terminal convention requires preserving existing command and stream contracts. `docs/specs/workstream-gui.md:249-261,430-432,455`; `plugins/vh-adlc/scripts/workstream/cli.ts:8-15,70-89`; `conventions/terminal-output.md:10-13`.
PROPOSAL: Specify how the owner publisher's invocation differs from the existing ledger publisher. Rehearse the existing documented invocation after candidate installation and compare its output and exit behavior.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Background), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01 and AC-08, Test Plan AC-01, AC-04 and AC-08
EVIDENCE: The revision requires the view to show a published release with its evidence link. The rendering rule permits only validated issue and PR source links and authorized native links. AC-01 allows PR or release evidence and then exercises a merge, so the proof can pass with no usable release link. `docs/specs/workstream-gui.md:286-307,400-403,437,449,455`.
PROPOSAL: Apply the tracker link rule to verified release evidence and make a published release fixture assert the displayed event, date and exact link destination.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Background and Product feature list increment 1), Scope, Design (The status pass and snapshot), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revision requires an explicit delivery reference and an exact canonical URL. The pilot uses both full links and bare `PR #237 merged` references. The existing adapter and its fixture recognize bare merge references and derive the PR URL. The new proof uses a seeded merge and a newer scheduling decision, so it leaves open both which pilot references qualify and which date selects the latest of two genuine deliveries. `docs/specs/workstream-gui.md:286-307,449-450,455`; `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-149`; `tests/vh-adlc/workstream/markdown-ledger.test.ts:19-41`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Define which existing Markdown references qualify and which forge event time determines recency. Verify two genuine deliveries recorded in reverse event order and an incidental PR mention that contributes no delivery.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot), AC-01, AC-04 and AC-08, Test Plan AC-01, AC-04 and AC-08
EVIDENCE: The revision says to show recorded answers as ledger history. The ordinary procedure records answers on the work item's issue as a dated comment when the item has an issue. The publisher reads the exact ledger body and authorizes PR and release evidence reads, with no stated route from that body to an answer recorded only on a work item. The proof can pass using an answer seeded in the ledger itself. `docs/specs/workstream-gui.md:215-242,286-307,449,452,455`; `plugins/vh-adlc/references/orchestrate.md:119,127-134,152`.
PROPOSAL: State which normally recorded answers the dashboard can display or link under the existing read grant. Rehearse a dated answer recorded through the work-item issue procedure and check what the owner sees.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision gives `receipt` a `not_found` result and asks the proof to distinguish a committed write from one with no receipt. A publisher can time out while its authorized request is still in flight. A separate lookup can see no receipt before the original transaction commits. The proof covers responses lost before and after commit without requiring a lookup in that interval. `docs/specs/workstream-gui.md:249-261,309-324,450,452,454-455`.
PROPOSAL: Define `not_found` as absence at lookup time unless the hub can prove the attempt has ended without committing. Hold the original write pending during lookup, then release it and verify the resulting receipt.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: AC-06 requires a boundary crossing to fail before data access. The revised content query requests `title` and `body` before comparing the returned issue and repository IDs. The revision allows a mismatch after a transfer and requires an unchanged hub, which would still pass if the response contained out-of-scope content. GitHub documents lookup by repository and issue number without specifying the response during a transfer. `docs/specs/workstream-gui.md:242-256,470,478`. [GitHub repository schema](https://docs.github.com/en/graphql/reference/repos#repository)
PROPOSAL: Require the content read to enforce both approved identities before returning content. Give the transfer rehearsal an explicit pass condition covering the absence of out-of-scope content in the response as well as unchanged hub state.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (The local service and authority, Installed candidate), AC-05, Test Plan AC-04 and AC-05
EVIDENCE: The trusted launcher runs installed plugin code. The revised AC-05 proof checks the selected runtime, install record, launcher and configuration, while the protection rule and proof omit the installed code the launcher executes. Those checks can pass while the separate UID can modify code that runs in the owner account and receives credentials. `docs/specs/workstream-gui.md:139-145,177-193,443-449,469,480-481`.
PROPOSAL: Protect the executable plugin payload and its path against modification or replacement by the separate UID. Check the actual installed entry points and loaded code while the hub serves and after it stops.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-04, AC-05, AC-06 and AC-08, Test Plan AC-04, AC-05, AC-06 and AC-08
EVIDENCE: The revision names `workstream hub grant` and requires an authenticated identity check before reopening the store. It leaves the reopen entry point and the source of the forge credential implicit. The owner summary lists the new grant and publisher credential after restart without saying that reopening the retained view now depends on GitHub identity verification. AC-08 checks a different identity and leaves unavailable GitHub or missing credentials untested. `docs/specs/workstream-gui.md:31-52,156-193,365-370,453-459,481-483`.
PROPOSAL: Name the installed reopen command, its credential input and the result when identity verification is unavailable. Reflect the restart dependency and repository-wide PR and release evidence permission in the owner summary, and exercise refusal without changing the existing store.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revised grant confirms a canonical locator. The identity lookup is limited to IDs and numbers, and GitHub's GraphQL repository lookup follows renames by default. A lookup using the old locator can therefore match both IDs without exercising the specified owner-confirmed rename. AC-06 tests a confirmed rename and leaves an old locator untested. `docs/specs/workstream-gui.md:165-175,242-261,482`. [GitHub repository lookup](https://docs.github.com/en/graphql/reference/repos#repository)
PROPOSAL: Define how activation, publication and reopen distinguish a current locator from a rename alias. Check that the old locator cannot silently resume publication and that the confirmed new locator preserves the store and receipts.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision assigns the opt-in record read to `hub prepare`. AC-04 requires both orchestration entry points to avoid invoking that command when disabled, then asks for skipped JSON under the separate UID. It does not specify how orchestration reads the owner setting before invocation or identify the skipped case as a direct CLI call. The adjacent instruction to document “this bounded write” also leaves unclear which action the orchestration references should authorize. `docs/specs/workstream-gui.md:195-203,219-226,263-276,478,480,483`.
PROPOSAL: Define the opt-in check shared by routine status and on-demand orchestration, and state that the installed CLI enforces it on direct invocation. Prove zero invocations for disabled orchestration and a `skipped` record for a direct disabled call, and name the owner publisher as the hub writer in the authority references.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04, AC-05 and AC-08, Test Plan AC-02, AC-04, AC-05 and AC-08
EVIDENCE: The revision gives preparation a trusted harness record and the publisher an owner's trusted copy. It does not say how either record is selected, protected and refreshed on an actual project-scoped update. The existing helper accepts `CLAUDE_CONFIG_DIR` and treats a missing record as non-stale. The ordinary orchestration procedure stops a genuinely stale orchestrator before status work, while the revised AC-04 row asks for stale or unreadable metadata to be refused without disrupting status. `docs/specs/workstream-gui.md:227-240,447-459,478,480-481`; `plugins/vh-adlc/scripts/loop/plugin-version.ts:33-56`; `plugins/vh-adlc/references/orchestrate.md:108-114,166-178`.
PROPOSAL: Define the authoritative record and update path for each account and project. Check optional preparation refusal under a fresh orchestrator separately from a stale orchestrator, which must still follow the existing stop procedure.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The local service and authority, The status pass and snapshot, Installed candidate), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revised JSON table names keys and exit codes but leaves the `command` values, payload types and `source` and `questions` shapes open. “Before a request” can mean before the earlier metadata request or before the publication request, producing different transcripts after metadata or forge failures. The API also uses 404 for out-of-scope selectors without specifying how receipt lookup distinguishes that refusal from authorized absence. `docs/specs/workstream-gui.md:209-215,242-244,263-281,348-363,478,480,482-483`; `conventions/terminal-output.md:53-67`.
PROPOSAL: Specify the version 1 field types and discriminators, the exact point where `attempt` is emitted, and how each pre-send and post-send failure maps to the records. Check exact transcripts for metadata failure, authorized absence and wrong-store refusal.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Background and Product feature list increment 1), Scope, Design (The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-02, AC-04, AC-06 and AC-08, Test Plan AC-01, AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revision accepts bare PR numbers and exact release tags while requiring foreign and malformed pointers to cause zero authenticated reads. It leaves precedence undefined when a reference has both an artifact number and a link. The existing Markdown adapter strips link destinations before extracting a PR number and generating a local URL. An implementation following that path can misattribute a delivery even when separate bare-number and off-repository fixtures pass. `docs/specs/workstream-gui.md:306-335,429-430,477,480`; `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:7-15,128-147`.
PROPOSAL: Preserve the destination of linked references through validation and derive local URLs only for genuinely bare references. Add literal passing and failing report examples to the proof, including a linked reference whose label and destination name different artifacts.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The status pass and snapshot, Installed candidate), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revision accepts Markdown reports and typed outcomes and orders deliveries by forge event time. The existing reader gives a structured snapshot precedence over the entire Markdown adapter. The rebuilt view has no rule for combining or deduplicating the two sources, and AC-08 only requires the previous reader to encounter the mixed-format ledger. A rebuild can silently omit the latest verified delivery when it appears only in the Markdown beside a structured snapshot. `docs/specs/workstream-gui.md:306-335,458-460,477-478,483`; `plugins/vh-adlc/scripts/workstream/reader.ts:100-107`.
PROPOSAL: State how an installed publisher handles both formats in one ledger, including duplicate references. Check a fresh rebuild with distinct deliveries in each format and the same artifact present in both.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (The local service and authority, The status pass and snapshot, Finding a question and opening its chat), AC-01, AC-04 and AC-08, Test Plan AC-01, AC-04 and AC-08
EVIDENCE: The revision links an ordinary answer only when the ledger points to its comment. The ordinary procedure puts the answer on the work-item issue and directs the sub-session there without requiring a ledger pointer. AC-01 adds that pointer as a separate fixture step and leaves the usual comment-only case untested. The design also excludes fetching comments as delivery evidence without saying whether a history link itself triggers a forge read. `docs/specs/workstream-gui.md:89-91,202-203,315-335,428-430,477,483`; `plugins/vh-adlc/references/orchestrate.md:119,152`.
PROPOSAL: State what history can show when an answer exists only as a work-item comment and whether a recorded link is displayed without fetching it. Exercise the ordinary comment-only procedure as well as a ledger entry with an explicit same-repository comment link.

## Sources

- [GitHub node ID migration](https://docs.github.com/en/graphql/guides/migrating-graphql-global-node-ids) defines the canonical encoding header used for source identity checks.

- [GitHub global node IDs](https://docs.github.com/en/graphql/guides/using-global-node-ids) describes GraphQL object identity used by the authenticated read.

- [RFC 6761](https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3) reserves localhost and its subdomains for loopback.
- [Bun runtime configuration](https://bun.com/docs/runtime/bunfig#preload) documents the runtime preloads that the trusted launcher excludes.

- [Bun TLS](https://bun.com/docs/runtime/http/tls) describes supplying the key and certificate to the HTTPS listener.
- [GitHub issue response](https://docs.github.com/en/rest/issues/issues#get-an-issue) documents the issue identity returned by the forge.
- [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179) shows the Cookie wait decision and its recorded choices.
- [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control) describes obtaining the exact native session URL from the running session.
- [MDN HTTP authentication](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication) describes the native browser challenge.
