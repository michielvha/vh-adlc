---
status: in-progress
status_description: "The revised Mac milestone is accepted and implemented. Independent implementation review and the remaining native rehearsals are open."
branch: prototype/workstream-page
issue: null
goal: "An owner opens a private Mac dashboard, sees the orchestrator's current workstream report and choices, and can open the local Codex chat or Claude chat the owner verified for a decision."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/scripts/workstream/
  - docs/internal/prototypes/workstream-page/fixtures/initial.json
  - docs/internal/prototypes/workstream-page/fixtures/clear-startup-probe.json
  - docs/internal/prototypes/workstream-page/fixtures/ledger.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/workstream/
---

# Workstream GUI

## Context

### Owner summary

Start with a dashboard on your Mac that shows where the workstream stands and what needs you.
Read each question’s choices, recorded recommendation and answer channel together. When choices name different channels, each exact reply shows its own channel. After you confirm the question’s Claude Remote Control session or local Codex desktop chat,
**Open chat** takes you there. Each publication needs its own pairing, including when a decision looks
unchanged. A later adapter can carry links across reports once it verifies the
decision and native session independently.
The queue links PRs, issues and commits when the report names the configured GitHub
repository. A decision's explicit foreign target stays visible as text. An older report can link an explicit URL in that repository. The
queue shows GitHub states from reports bound to that repository. Open **Archived** to see archived sessions.

Preparation starts disabled. Installing the owner opt-in authorizes the orchestrator
to create report bundles only in the named exchange root. It uses the workstream CLI
to prepare a typed report from its normal status work.
It saves the report and checksum in a private exchange directory shared by the two
designated accounts. You copy it into private input storage and publish it from a
trusted terminal. Keep the existing protected preparation record at its explicit
path. Use YAML for a new exchange and leave completed bundles in place. If you have
a preceding dashboard store, keep it with its installed version. Create a new
named store with the matching GitHub repository, establish trust in its
dedicated HTTPS issuer and prepare a new report from the ledger.
The publisher validates and previews that exact report
and asks for confirmation before writing it to the private hub. It uses no GitHub credential.
The report shows what the orchestrator last observed. The hub does not make its own forge claims.
When the orchestrator has already checked GitHub during a status pass, it can send
the Markdown ledger and those observations together for preparation.
Scheduling, handoffs and recorded answers still use the ordinary workstream procedure.
The older reader shows recorded channels and leaves ambiguous replies for
native chat. Its send control needs one explicitly named channel matching the configured chat.

The browser uses trusted HTTPS on loopback with a new hostname on each hub start. After you
establish trust in the dedicated issuer, sign in with the current run's browser password.
The publisher and pairing command use separate administrator authentication on a private
Unix-domain socket. Reports expire after two hours by default, measured from the
reported observation. The publishing grant stays active until withdrawn or the hub stops. A run's
HTTPS leaf expires after one day. Restart before that cutoff. If the leaf
expires, a failed connection leaves retained text visible and disables chat
links. The new run needs a fresh publication and pairing. Keep untrusted checkout processes in a different non-admin OS account while
the hub's installation, keys or files exist. A restart preserves the last report and receipts.
A new publishing grant and a new report are required for live links after a hub
restart. Use the current administrator CLI and hub together to activate a grant or change a chat pairing.
After the Mac wakes, the same running hub restores **Open chat** for the same
Claude and Codex sessions on its next successful refresh if the report is still
current and the browser has time left to use the fresh result. If the report has
expired, its questions and answer channels remain
readable and the native conversations remain in their respective apps.

The first milestone is the Mac dashboard. The feature list also covers automatic status
publication, device and harness enrollment, direct replies, and moving the durable queue off
GitHub. The installed Mac candidate at `7fc0b5ae` passed 79 dashboard tests
and the trusted Chromium desktop and Firefox phone journeys. A disposable
Mac preview published the real ledger and 69 checked GitHub states through
the verified owner copy. The owner verified transfer and access boundaries with separate Mac UIDs at
`66f89da4`. Signed-in Claude and the selected Codex desktop chat remain open for
direct confirmation.
The owner left the physical sleep check open.

### Background

The owner’s Cookie wait example from the Mac pilot showed four choices and
exact reply text for Narrow while the next revision waited on a decision. To choose
another option, the owner reported needing to find the native chat and answer
there. The owner had to find the native chat and enter the chosen reply there.
The next revision waited for that reply. The established procedure records the
answer in the ledger or work-item issue. The owner reports other active Claude
Code sessions on other devices. We have this example and no measured duration
or frequency across workstreams. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)

The simplest alternative is to keep the GitHub issue with verified chat links. The
[prototype CLI](../../plugins/vh-adlc/scripts/workstream/README.md#open-a-chat-or-send-a-reply)
already supports a live reader and owner-configured links. A private dashboard adds a question
inbox without relying on issue formatting or making new public writes. Start with one private
report and an owner-reviewed publish. Automatically authenticating activity from more than
one process or device merits its own implementation milestone.

### Product feature list

| Increment | Feature and end state |
| --- | --- |
| 1. Private Mac queue | The status pass can prepare a report. The owner publishes it to a trusted HTTPS dashboard with progress, blockers, deliveries, decision history and every current question. Confirmed Claude or same-Mac Codex links let the owner answer natively. |
| 2. Devices and harnesses | Connect a second workstation using authenticated HTTPS on the owner's private network. Add scoped automatic status publication and enrol existing sessions by verified device, harness and native identity. Verify live Claude Code and Codex and support additional adapters through the same API. |
| 3. Direct replies | Choose any eligible option and confirm its exact text, target revision and native destination. Record queued, confirmed, rejected and uncertain receipts, and prove that retargeting or interrupted dispatch cannot redirect or repeat an answer. Keep native links available. |
| 4. Durable private queue | Move an opted-in workstream's scheduling state, handoffs and private answer history to the hub. Preview historical import, fence the preceding writer and sender, and prove ownership, backup and recovery. GitHub remains the issue and PR tracker. |

Later increments require their own reviewed scope and proof before implementation.

## Scope

- Serve one owner and one workstream on Mac loopback over trusted HTTPS. Provide an inbox for current questions, history and owner-confirmed Claude Remote Control and same-Mac Codex desktop links.
- Extend the orchestration instructions with optional credential-free report preparation. The owner can publish with administrator authority under the active grant. The shipped CLI requires preview and confirmation.
- Keep the hub and publisher independent of forge and harness credentials. Ordinary coordination, owner answer recording, the Markdown ledger and its existing reader continue independently.
- Not handled: remote ingress, automatic publication, remote enrollment, direct chat sends, moving the durable ledger, or importing private history. They are later increments.
- Use a named store in this version's dedicated state directory. Preserve the preceding store and its installed version. In-place migration and automatic disposal of completed bundles or abandoned staging are deferred.
- Verify locally. CI/CD changes are deferred by the owner.

## Design

### Runtime, trust and installation

Use TypeScript, Bun and SQLite in the installed plugin. The browser, hub and CLI share
the report schema. The CLI calls the hub API for publish, receipt and pairing operations.
The existing Go lifecycle binary keeps its role. A later harness can put an MCP adapter
in front of the same API if it needs tool discovery.

The [Claude marketplace](../../.claude-plugin/marketplace.json) and
[Codex marketplace](../../.agents/plugins/marketplace.json) package `plugins/vh-adlc`.
Ship the hub, trusted launcher and dashboard assets in that payload. The owner selects
an exact trusted upstream marketplace revision for installation or update. Resolve and
copy that revision through an owner-controlled source. Stage its complete payload in a
protected version directory and verify it before atomically selecting it as active.
Pin each process to the verified directory selected at launch and retain old installed
directories while any process uses them. An interrupted update can leave the old
verified selection active or make launch fail. It cannot mix versions. A newly
launched CLI checks the running hub's API schema before issuing mutations. Use only
mutually supported schema version 1. Include it on each mutation. The receiving
hub checks the numeric `schemaVersion` field before accessing mutable state,
including if the instance was replaced after compatibility discovery. Every
mutation requires version 1. A missing or unsupported value returns 422 with
reason `unsupported_api` and field `schemaVersion`. The CLI preserves that
reason in its refusal. Keep API compatibility separate from disk compatibility.
Choose the state directory from the serving payload's version and validated
store name before any store file access. Keep the existing instance lock and
socket at the shared protected settings root. Rollback selects the preceding
verified payload, whose store path rules remain the same. Repository configuration and the untrusted account
cannot change the source or install directory. Production may use a protected local clone of the verified upstream marketplace at
the selected exact commit. Local developer-authored marketplace sources are
reserved for explicitly approved disposable fixtures outside production trust state. Resolve
production code from an owner-controlled installed directory. Protect the actual executed payload, its loaded
modules, the selected runtime, the local configuration and their ancestor directories
from replacement or modification by the untrusted account. Launch an absolute installed
runtime and script from a trusted directory, with an explicit trusted Bun config,
`--no-env-file`, `--no-install` and an allowlisted environment. The trusted publisher and
hub never invoke checkout code, forge commands or project Git. [Bun runtime configuration](https://bun.com/docs/runtime/bunfig#preload)

Run the hub, owner CLI and browser in the trusted Mac account. Untrusted checkout code
runs under a different, non-administrator UID during setup, operation and shutdown as
long as private artifacts or trusted launch inputs exist. The plugin does not create
accounts or edit system trust. Use an owner-only state directory with mode `0700` under
the OS account's real home, outside the checkout. Check each ancestor for trusted
ownership, non-replaceability and no symlinks. Deny the other UID directory traversal,
database and key reads and socket access. Honor effective ACLs, including inherited
ACLs. Use a restrictive umask and validate access on existing databases, sidecars,
lock files, sockets and keys. Fail closed before using unsafe files. Verify these
properties both while the hub serves and after it stops.

Allow one active hub per OS account. Hold an exclusive transaction on a separate local
instance-lock database in the protected settings directory while serving. Acquire it
before opening the workstream store or replacing socket state. A competing hub exits
without altering either. OS process exit releases the lock.

### Browser and owner API

Bind the browser to an OS-assigned HTTPS port on `127.0.0.1`. Generate at least 128 bits
of randomness for a new run hostname under `workstream.localhost`. Issue a leaf
certificate for that exact DNS name using a dedicated local issuer. Never reuse a
hostname or issue a wildcard. Validate the leaf name, issuer, validity and key match
before printing the URL. The supported browser resolves that name to loopback and
validates TLS before sign-in. A certificate trusted only for the loopback IP or for
another local name cannot authenticate the hub origin. The owner controls the trust
store and reserves this namespace for the dedicated issuer. Protect the issuer and
leaf keys. Document fingerprint verification, trust setup and renewal. Provide no
plaintext browser listener, IP URL fallback or certificate warning bypass.
[Bun TLS](https://bun.com/docs/runtime/http/tls), [RFC 6761 localhost names](https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3)

Generate separate random per-run browser and administrator secrets of at least 128 bits.
Print them only on the owner's controlling terminal. Keep them in memory. Use the
browser password through HTTP Basic on the exact HTTPS origin. Refuse wrong Host,
foreign Origin and cross-site requests, deny embedding and send `Cache-Control: no-store`
on workstream data. The browser can read the view and follow authorized links.

The administrator uses HTTP over an owner-only Unix-domain socket with no TCP
fallback. Prompt without echo on the controlling terminal. Refuse a noninteractive
secret prompt and refuse browser request headers at the machine endpoint. The administrator
can inspect or mutate only the configured workspace and workstream. Resolve scope and
role before data access. Missing credentials return 401, a wrong role returns 403 and
a wrong scope returns 404. Built-in secret handling puts neither secret in arguments,
environment, files, ordinary output, diagnostics, URLs or browser data. TLS keys live
only in their protected storage and trusted process.

The owner chooses the workspace, workstream, human-readable source label and
optional canonical repository URL at startup. The current payload supports disk
schema 2. In the first transaction for a new store, initialize the store ID and
save the full binding in SQLite, including a null repository when omitted. On
later opens, SQLite may recover its hot journal in the selected store before
reading the binding. Check the binding under the instance lock before starting
listeners, replacing the socket, retiring the grant or changing the report,
receipts or binding. A refusal leaves those recovered records as they were
after journal recovery. A source or repository change needs a different store.
Two competing launches cannot replace the winning binding.

The current payload requires a store name of 1 to 41 characters. Start with an
ASCII letter or digit and permit letters, digits, hyphens or underscores after
that. Resolve it only below
`~/.vh-adlc-dashboard/stores-v2/`. The preceding payload resolves a name
below `~/.vh-adlc-dashboard/stores/` and uses the settings root for its
unnamed store. The shared instance lock allows one serving hub across both
payloads. Matching names resolve to different databases and issuer files.
Validate paths and reject links before using them. Check the expected schema
inside the current store's startup transaction and refuse unexpected versions.
Startup uses its selected payload, the shared settings root and its protected
ancestor paths, the instance lock and its sidecars, and the owner socket.
For an inactive named store, leave its directory untouched. For the preceding
unnamed store, the settings root is shared while its `dashboard.sqlite` and
SQLite sidecars, issuer files and certificate staging are private to that
store. Do not read, write or recover those inactive store files.

For first setup, choose a fresh name, create the owner-only
`stores-v2/<name>` directory and follow the documented constrained-issuer
steps there. Verify the issuer fingerprint before establishing browser trust.
Start the installed hub with that name and recover the ledger through preparation
and publication. For rollback, stop the hub, let any in-flight launch exit,
select the preceding verified payload and use its original store arguments.
Leave the previous directory and issuer in place when switching versions.

The owner activates a local publishing grant through the admin CLI. Show
the exact binding and the maximum report age before confirmation. Default to two hours for report age. The grant lasts until owner withdrawal or hub stop.
Renew it through authenticated activation, and publish a new report before enabling links.
Metadata returns an opaque grant generation even when there is no active grant.
Activation must carry the generation the owner confirmed. Check it inside the
write ordering and advance the generation on activation, withdrawal or restart.
This prevents a delayed activation from replacing a newer decision. Earlier
clients can use the existing publication receipt lookup. The current CLI
can withdraw an exact, confirmed active grant from the preceding hub using
its store and grant IDs. Withdrawal does not require the activation
generation. Pair and unpair require the current CLI and hub. The new CLI refuses activation with
`unsupported_api` before confirmation
when metadata lacks the generation. The new hub rejects version 1 activation
without it with 422 on `grantGeneration`.
The grant applies only to the local store and confers no GitHub, harness or
checkout authority. An authenticated administrator can publish to its active grant.
The installed CLI enforces operator preview and confirmation before its request.
The API validates authorization and data. It does not attest that a client displayed
a prompt. The hub's
single database is the authority for activation and withdrawal. After restart or
withdrawal, old reports stay visible as stale and their native links cannot open.

### Preparation and publishing

By installing the enabled read-only preparation record, the owner authorizes the
orchestrator to create and finalize report bundles only in the named exchange root.
Store settings for a new exchange as a strict mapping in a file ending in
`.yaml`. Reject unknown and repeated keys. An existing exchange keeps using its
explicit protected JSON path. Use one enabled record per exchange. The prepared
report format works with either record. The helpers load the exact owner-selected path
and leave configuration in place. A missing or disabled selection grants no
authority even when another readable record is enabled. The record contains the workspace and workstream IDs,
approved display source and export path. It has no hub location or credentials. Document this bounded preparer
authority in the orchestration and authority references. Make the record
readable to the harness UID and writable only to the owner.
For opted-in routine status or an explicit dashboard request, the orchestrator runs
`hub prepare` after its usual status procedure and freshness check. It passes
the observed workstream facts as data. The command validates and emits a versioned report. The owner puts the local export
path in the read-only preparation opt-in record. It is an exchange directory outside
the trusted install and hub state. Grant effective access only to the designated
harness and owner UIDs using ownership and named ACLs. The directory permits the
harness to create reports and the owner to read them. New files are private at
creation, with only the designated owner given read access. Verify directory ancestry
and effective access on completed files, including inherited ACLs.

For either orchestration entry point the process running `hub prepare --bundle`
owns staging. It writes one validated `prepared` record and its SHA-256 into a
new private staging directory under the exchange root. It enforces the 1 MiB
limit during staging. Verify that the staged workspace, workstream and source
match the approved opt-in. Immediately before finalization, reread the opt-in
and require the same enabled scope, display source, exchange root, owner UID
and harness UID. A disable
observed at that check prevents finalization. A disable after that check affects
the next authorization.

The atomic rename to a unique completed name commits preparation. A skip or
ordinary failure before that rename removes ordinary incomplete staging and
leaves no completed bundle. The command emits its success record after the
rename. An interrupted or unread response after commit can leave a completed
bundle. Review the completed candidates under the exchange root. Check each
selected path, checksum and report contents against the intended observation.
If several intact bundles are plausible and the owner cannot establish which
was intended, leave them in place and request a new explicit preparation. A direct request reports the path and digest. A quiet routine
pass leaves the completed bundle at the documented location.

Preparation and copying leave completed bundles and staging from other
invocations in the protected exchange. An ordinary failure can remove only the
incomplete directory that this invocation created. If the exchange fills,
preparation refuses safely and keeps existing files.

The owner opens the completed directory and resolves both files relative to that
verified directory without following symlinks. Require regular one-link files with
expected ownership and access. Open nonblocking, inspect file types before reading
and refuse unexpected types immediately. Read and keep one checksum value, bounded
to one 64-digit SHA-256 hex line. Pass the previously selected digest through
`hub copy --sha256`. Refuse a changed pair of source files even if they agree
with one another at copy time. Older callers that omit the optional flag
receive the verified copy's digest and can compare it against their selection
before publication. Copy from the opened report descriptor with an
enforced 1 MiB limit, including if it grows. Verify the copied bytes against
the captured checksum. Write the verified bytes to a new private staging file
in the destination directory, flush and atomically claim the requested final
path without replacing an existing file. Interruption before claiming that
path leaves it absent and retryable. If the final path exists after an
interruption, verify its digest against the selected bundle before publishing.
Leave any staging file from an interrupted invocation alone. A source change
during the copy must yield the expected exact bytes or a refusal. Redirect
only the verified private copy to the publisher. Use the complete `prepared` record,
including its `report` payload. Transfer data only. Preparation does not authorize
publication. When disabled, orchestration skips the command and a direct call reports
`skipped`. Ordinary status and dated-answer recording do not depend on preparation.
The existing orchestrator stop rule still applies if its plugin is stale.
[Orchestrator status pass](../../plugins/vh-adlc/references/orchestrate.md#status-pass)

The installed `hub publish` command accepts one version 1 `prepared` JSON record
up to 1 MiB on stdin. The owner selects the record. It reads no program or path from the report. Require owner
terminal authentication, then display the destination scope, source, observation
time and full report for review before confirmation. Show all report text safely
escaped in the terminal. Keep the approved bytes fixed after review. The publisher obtains the current
grant, store and base revision before confirmation and submits that exact reviewed
report. Validate role, scope, source label, schema, field lengths and IDs again
in the hub. A report's locator is display data and triggers no forge read. Reject
invalid or oversized reports without a partial update. The legacy `publish <ledger>`
command retains its existing interface and behavior.

A report uses the existing TypeScript snapshot model in
[`ledger.ts`](../../plugins/vh-adlc/scripts/workstream/ledger.ts) as the starting
point. Its versioned schema includes the workspace, workstream, source label,
observation time, work-item and session state, blockers and next
step, current questions, earlier decisions and delivered outcomes the orchestrator
recorded. Label its facts as from the orchestrator's report. The preparation schema uses a `historyCoverage` value of `complete`, `partial`
or `unknown`. Reserve complete for an explicitly complete workstream history,
including explicitly empty history. A complete recent interval is partial for the
workstream. Include `historyRange` only when the source explicitly declares both
bounds. Typed preparation accepts source input with `historyCoverage: "complete"`
and a `historyRange` with `start`, `end` or both. With both, normalize the bounds
and emit `historyCoverage: "partial"`. With one, omit the range and emit
`historyCoverage: "partial"`. Without a declared interval, the existing coverage
rules apply. Require RFC 3339 instants with start no later than end. Invalid bounds
refuse the report with field `historyRange`. Carry the normalized start and end
through the report and display both UTC bounds beside the history label. Use partial also
when the source names a gap. Use unknown if there is no evidence about coverage,
including ordinary Mac Markdown without a stated range. The GUI labels partial or unknown history as incomplete. Use separate `deliveries` and `decisions` arrays. A
delivery has a unique ID, title, recorded delivery time and evidence reference.
For a source that gives only a calendar date, the version 1 delivery includes
`recordedPrecision: "day"` and normalizes `recordedAt` to midnight UTC. Preserve
both through publication and storage. The current dashboard displays only the
date. Break comparison-key ties by delivery ID in ascending order. The current
client requires `dayPrecisionDeliveries: true` in hub metadata before submitting
a day-precision report. Otherwise it refuses before a write request. The current
hub advertises support and persists both fields. The previous installation can
continue to display its own reports in its own store. The current dashboard
retains day precision when the owner returns to the current store.

A version 1 report may carry one repository reference per GitHub number in
`references`. Each reference gives its number, kind and observed state. Issues
support open, closed and unknown states. Pull requests also support draft and
merged. A session may carry its primary work item in `reference` and declare
`archived: true` or `false`. Use the explicit flag when present. A retained
report without that flag can show an archived session when its recorded
state text explicitly says it was archived.
All references to the same GitHub number in a typed report must agree on kind
and state. Before preview or attempt issuance, the publisher requires
`queueFacts: true` in hub metadata for `references`, an explicit archive flag
or an unknown primary reference state. A `referenceRepository` or a
choice-level answer channel requires `queueFactsVersion: 2`. A hub that
advertises only the earlier flag can still publish the earlier report shape.
A matched current hub and publisher can publish all of these fields.

The orchestrator may use `hub prepare --markdown-observations` with the same
binding and time options as `--markdown`. Send a single JSON object with
`repository`, `markdown` and `references` on stdin. The repository must match the
canonical ledger URL's repository. On routine passes and explicit requests,
include only observations from that status pass. Use `unknown` if a known
item's check fails and an empty array if no items were checked. Use
`--requested` on an explicit request to return the completed path and checksum.
The command validates all observations before staging a bundle and refuses
malformed, duplicate or wrong-repository facts. Supplied observations take
precedence over inferred states for the same number throughout the report,
including a session's primary reference. Infer a fallback state only from the
session's State cell or a recorded completed merge. A State assertion starts
a clause with the item and its recorded state, such as `PR #42 is open` or
`Draft PR #42`. Questions and checks posed in any cell keep an unknown state.
Mentions in titles or next steps can identify the kind of item.
Preparation only reads the supplied input. The existing opt-in, byte-limit and owner-confirmed publication rules
apply in both Markdown modes.

Both Markdown modes retain the canonical ledger repository in
`referenceRepository`, including when the observation list is empty. The owner publisher verifies
that it equals the hub's configured repository before preview or attempt
issuance. The hub checks the same binding before changing the attempt, report
or receipt. Both reject a differing or unset destination repository. A report
without this field can still publish under the existing rules. Render explicit
matching GitHub URLs from those older reports, with a neutral state for
an issue or PR. Leave their shorthand numbers, commit hashes and reported
states as recorded text without generating a link or a state icon.

For a matching bound report, use a recorded reference's kind and state for
mentions of its number, including when a shorthand prose label differs.
An explicitly qualified issue or PR reference supplies the kind when no
recorded reference does. A revision-bound `merge <number> at <commit>`
directs the reader to a PR. Without a recorded kind, explicit label or
such a merge directive, leave a bare number as text. For an explicit matching
repository URL, keep its literal path. If its kind conflicts with the report's
kind, show a neutral icon beside that explicit link. Apply the same status rule
to Source links. Preserve a decision target's explicit repository in the
prepared report and render a foreign target as text.

Decisions have their own ID, date and recorded source when available. Create a
delivery only from a completed delivery recorded in status facts. The Mac
Reports adapter recognizes dated merge and delivery statements where the PR
is part of the recorded event. This includes the form “the owner merged PR
#200” without treating quoted merge wording inside scheduling or decision
entries as delivery evidence. Unchecked claims
can appear as labelled status context.
Schedule choices, unchecked claims and mere completion of a session cannot become
deliveries. Retain the latest recorded completion per PR. A recorded merge
takes precedence over another completed event on the same day. Break remaining
ties by canonical evidence URL and detail so reversing source order does not
change which event is shown. Order delivered outcomes by recorded time. No automatic
follow-up read of source URLs occurs. Display only history in the newly approved report. A report that omits an older
entry does not preserve it through an implicit merge. Label unavailable history as
incomplete. A replacement store starts empty and can be
rebuilt from a newly prepared report. It cannot recover absent source history.

Each report gives a unique ID to every question and session in its view and every
choice within a question. Identical source text cannot collapse distinct decisions. Display IDs are always
local to a report. A source may supply descriptive pointers but the hub does not
carry over any pairing to a new publication. Each owner confirmation names the exact
store, grant, revision, question and native destination. Preserve a question's text
even when the session is unknown or changes.

A question records the action, target and revision when present, effects and
authorization for each choice, optional exact reply text, the answer channel and
recommendation if recorded. In the Mac ledger, record the requested action as
the question's heading or context. Put `Authorization: <what this allows>`
on its own indented line or after a full stop, exclamation mark, question mark
or semicolon, before the choice's optional `Reply` field.
Copy that authorization beside the choice.

For an exact reply, prefer its `replyChannel` and use the question channel as
a fallback. Markdown preparation records a common channel when every named
exact reply shares that destination and none lacks one. If a choice specifies
a different destination or only some exact replies name one, show “Per choice”
and place each effective destination beside its reply. Show “Answer channel not
recorded” beside an exact reply with no destination in this layout. Display
“Not recorded” for a missing question target or question channel. Keep a question readable when its session is unknown. The owner can locate the
original decision in native chat when the channel is absent.

The older GitHub Markdown reader preserves the same exact replies and their
recorded channels. With mixed or missing destinations, it shows the choice and
channel text and refuses sends for that question before queueing anything. With
one recorded common destination, the configured chat label must match it
exactly, including case and whitespace. It keeps both choices readable when
the reply text repeats, and leaves sending disabled for that question.
The private hub opens only a separately confirmed native pairing.

An owner can lose the connection after a publication commits. An exact receipt
lets them check which confirmed report reached the store before attempting
another publication, which would otherwise rotate the current pairing.

In one SQLite transaction check scope, active grant and store, then check the
event ID and body digest. An exact committed retry returns its original receipt
before checking a stale base revision. A different body using the same event ID
returns 409 on event ID. For a new event require the current base revision, then
replace the view, advance revision and write the receipt in that transaction.
A stale grant, store or revision returns 409 and the responsible field. Key
publication receipts by workspace, workstream, store, grant and event ID and
compare exact request bytes on retry. For historical lookup use the same store
and event's original grant ID. Current admin authorization for this store allows
read-only lookup of prior-grant receipts. It never allows old-grant writes.
Reject a new report observed earlier than the newest report under the same grant,
even with a newly read base revision. To recover after a clock correction, the
owner can start a new grant, which leaves all prior links stale.
A well-formed invalid report returns 422 and the invalid field. A valid JSON
body with the wrong top-level shape returns 422 with field `body`.
Malformed JSON returns 400. Accept valid RFC 3339 offsets on request timestamps
and normalize to UTC RFC 3339 millisecond timestamps in responses. Reject future observation
times. For each grant keep the effective UTC time and a corresponding continuous
monotonic sample. Read macOS `mach_continuous_time` and convert using
`mach_timebase_info` through the installed Bun runtime. Its elapsed time includes
system sleep. Refuse to start the hub if that clock is unavailable. On each check,
advance the previous effective time by continuous elapsed time,
then take the maximum of that result and the current wall time. Save both values.
Use the same clock for attempt issuance, commit, view reads and redirects. For
example, after a forward step leaves ten minutes of eligibility, that observation expires
in at most ten elapsed minutes even if the wall clock immediately moves backward.
The effective clock never pauses after a forward step, so a newly issued attempt
cannot extend the previous cutoff. Consuming one attempt does not by itself
invalidate a still-eligible observation. A new owner grant resets the clock anchor and leaves all old links inactive.
Compare the observation with actual UTC wall time when issuing an attempt and
again when committing it. A future observation at issuance is refused on
`observedAt` before preview. If a clock correction makes a previewed observation
future during confirmation, refuse on `observedAt` at commit before changing
the report or writing a receipt. Use the effective clock for report age at
both checks. If a correction leaves
new observations outside the current grant's age or ordering bounds, activate a
new grant before publishing.
[Apple continuous clock](https://developer.apple.com/documentation/driverkit/mach_continuous_time)

Before confirmation, the hub issues a one-use publication attempt bound to the
current store, grant and base revision and declared observation time. At issuance,
the hub computes remaining age and stores a monotonic deadline. It rejects future
observations or expired reports before preview. For a new write, check the attempt
binding, observation time and deadline again at commit,
including for otherwise valid owner API requests. A report that expires after
confirmation cannot change the view or create a receipt. Time spent
at the prompt consumes the same deadline. Refuse a report that expires before
commit. Also enforce the wall-clock observation deadline so moving the clock
forward can shorten eligibility. A clock move backward cannot extend the monotonic
deadline. Once a report expires it cannot become eligible again. On restart a different grant makes the
old report stale regardless of the clock. Limit combined hub waits for one publish
command to five seconds, excluding terminal input and confirmation.

Use versioned newline-delimited JSON on stdout with `schemaVersion: 1`, `command`,
and `status` on every record. The table covers preparation and publication.
The copy and administration procedures use the versioned records documented
in the [workstream CLI guide](../../plugins/vh-adlc/scripts/workstream/README.md).
Use plain stderr for diagnostics and the controlling terminal for prompts.
A failed copy file, checksum or bundle check returns `refused`, reason
`invalid_bundle`, and exit 2.

| Command | Records and outcomes |
| --- | --- |
| prepare | `prepared` with `report` containing the typed local snapshot, or `skipped` with a reason, exits 0. `refused` with a reason exits 2. |
| publish | A refusal before the `attempt` flush emits only `refused` with a reason and exits 2. Otherwise emit and flush `attempt` with nonsecret string `storeId`, `grantId` and `eventId` before submission. Then emit `committed` with those IDs, integer `revision` and `committedAt`, exit 0. A `refused` result includes those IDs and its reason and exits 2. An `unconfirmed` result includes those IDs and exits 3. |
| receipt | With current admin authorization and the three IDs, return `committed` with those IDs and original `revision` and `committedAt`, exit 0. `not_found` with the three IDs exits 4 and means absent at lookup time. A pending attempt could still commit. `refused` with a reason exits 2. |

A `skipped` or `refused` record always includes a string `reason`.
Use `disabled` for direct disabled prepare, `operator_cancelled`
for cancelled confirmation, `timeout` for a hub timeout before the `attempt`
flush, `bad_credentials`
for authentication refusal, `scope_mismatch` for a wrong workstream or store,
`invalid_report` for invalid input, `expired_report` for age or deadline
refusal, `terminal_required` for missing controlling terminal,
`unsupported_api` for protocol mismatch, `state_unavailable` for inaccessible
local state, and `conflict` for stale state or an ID reused with changed request
fields. A failed transfer authentication check uses `bad_credentials` only when
the hub actually rejects credentials. Invalid input or file checks use `invalid_report`.
After the flushed `attempt`, if the CLI can prove no publication request bytes
were sent, emit `refused` with those three IDs and `transport_unavailable`, exit 2.
That is the only result for a post-flush timeout with proven zero bytes sent.
Before the flush, use a single refusal with `transport_unavailable` for a
transport failure other than a timeout. An indeterminate result after a possible send is `unconfirmed`,
carries the three IDs, and has no definitive refusal reason. At either stage a
wrong store is `scope_mismatch`, a stale grant or revision is `conflict`, a missing
controlling terminal is `terminal_required`, and an API mismatch is `unsupported_api`.
Before the attempt record, those refusals produce no IDs. A wrong-store receipt lookup returns `refused`, reason
`scope_mismatch` and exit 2. It never returns `not_found`. Receipt lookup never reapplies a write. An ordinary
restart keeps the store ID, history and receipts. A replacement store gets a fresh
identity and refuses retired-store attempts. After a lost response use the lookup
or submit a newly reviewed report. The command never silently replays on restart.

### Dashboard and native links

Refresh on opening, window focus, page restoration and tab return, and every
15 seconds while visible. On a focus, page restoration or tab return disable
links until the current view is confirmed. A tab still visible after Mac wake
revalidates on its next scheduled refresh even if it receives no focus event.
The server checks any earlier link activation against its continuous clock.
Sleep leaves the running hub's grant and pairings in place. On a successful read
of the same eligible revision after wake, restore its existing links when
the browser's conservative age budget stays positive. Use the same pairing
without another publication or confirmation. If the report expires during sleep, keep
its questions and answer channels visible and let the owner continue from the
native conversation in Claude or Codex.
Ignore superseded results, including errors. The authenticated view makes a
stale report's retained text available and sends its grant status and remaining
eligible lifetime. For a fresh response, the browser deducts the larger nonnegative elapsed
time from the request start on its elapsed-time and UTC clocks. This counts
sleep when the browser's elapsed-time clock pauses and UTC advances. Use the
remaining budget for the expiry timer. Recheck it during scheduled refresh.
At the deadline set the label to Stale and disable links together. If a delayed response arrives with no eligible time, retain its text as
stale. Opening, focus, page restoration and tab return start revalidation and
disable links until the new read confirms eligibility. A response superseded
by that revalidation cannot enable links. If a browser clock stops and a
backward UTC correction hides the sleep interval on its other clock, the
browser can temporarily overestimate the remaining age until revalidation.
The hub's continuous clock still decides every redirect, including
immediately after Mac wake. A failed refresh with retained data
is stale. Without retained data it is unavailable. An authorized empty store is
empty. A successful current read with a positive browser budget replaces
those states with Fresh. Stale reports may
still show recorded evidence links but disable all native chat links. A
subsequent read can restore the same revision after a failed read or after
the browser's conservative age budget runs out, while the hub still considers
the report eligible. Expiry at the hub or a retired grant is permanent for
that report. Show the observation time separately
from the last successful read. Show choices directly below the question. A
same-revision refresh preserves the focused control when it remains available.
A new report starts with collapsed session rows. It cannot inherit focus from
the preceding report's session controls, even if a report-local ID recurs.
If a new report, stale state or unpairing removes the focused control, move focus
to the workstream queue heading. A report-local question ID may appear in a later
publication. The redirect distinguishes those occurrences by store, grant and
revision, as well as question and pairing IDs.
Render all report-controlled fields as inert text.
Only validated HTTPS GitHub links in the configured repository and authorized
same-origin native link routes are active. A rendered link causes no request
until the owner opens it.
Link same-repository PR and issue references and commit hashes in the queue
summary, session details, questions and history. Show the reported GitHub state
beside issue and PR links when known. A known reference with missing state uses
a neutral icon with an accessible label. Keep archived rows out of **All**,
**Finished** and the ordinary session counts. Show them under **Archived**.
Keep current owner questions visible when their original session is archived.

| Label | Meaning |
| --- | --- |
| Fresh | The latest accepted refresh succeeded, reports eligibility under the current grant and still has a positive browser budget. The observation time describes when the orchestrator checked the workstream. |
| Stale | The browser has a retained report and its refresh failed, its own age budget ran out, or the hub reports expiry or a retired grant. Keep the text readable and disable chat links until a read confirms eligibility. |
| Empty | An authorized readable store with no published report. |
| Unavailable | The hub cannot load a view and no retained report is present. |
| All | Sessions in the ordinary queue. Archived sessions are excluded from this view and its counts. |
| Finished | Finished sessions in the ordinary queue. |
| Archived | Archived sessions, including those explicitly marked in the older ledger state text when no structured flag is present. |
| Needs you | All current unanswered questions, including unassigned questions and those whose session is archived. Historical and attention-only entries remain outside the filter. |
| Per choice | The recorded answer channel varies by choice. Read the channel beside each exact reply. |
| Open chat | The Claude session or local Codex chat the owner explicitly associated with this decision. It records the destination selected by the owner. |

From the exact current question, the owner confirms the destination in the admin
CLI. Obtain a Claude URL from the Remote Control status panel. For Codex, open the
intended local chat and use Copy chat deep link (Command-Option-L on Mac). Verify
that the app opens that chat on this Mac. A report, session name or share URL
cannot authorize a pairing. The CLI shows the provider and canonical destination
with the escaped question text and a separate confirmation prompt.

| Provider | Owner input and canonical destination |
| --- | --- |
| Claude | An HTTPS URL on exactly `claude.ai` at a supported `/code/<session-id>` path. Strip query and fragment before confirmation and reject credentials, other ports and origins. |
| Codex | The desktop app link `codex://threads/<uuid>` for a local chat in the owner's Mac app. The CLI and API accept that exact host and path shape. Canonicalize UUID case and reject credentials, ports, query, fragment, encoded path segments and all other routes. |

Current hub metadata advertises `pairingProtocol: 2` and lists the supported
`nativeChatProviders`. Before previewing or confirming either operation, the
CLI requires protocol 2. For pair, it also requires the selected provider in
the list. Otherwise it emits `unsupported_api` without submitting a mutation.
Both pair and unpair include `pairingProtocol: 2` in the request. The current hub
rejects a missing or different protocol with 422, `unsupported_api` and field
`pairingProtocol` before accessing mutable state. If the socket is replaced
between discovery and submission, the first run's credentials cannot authorize
the replacement hub. Pair has an optional `provider`
field that defaults to Claude. Reject an unknown provider or a mismatched URL.
The exact request digest covers the new fields. The preceding CLI and hub
can still work together on their own store. Restart retires the former grant
and its native links for the selected store.

Opening the Codex route hands the verified destination to the Mac desktop URL
handler. The browser may ask the user to open the app. A successful handoff opens
the intended local chat without submitting text, running a command, or fetching
a public snapshot. If the browser or desktop app cannot complete the handoff,
the question and its recorded answer channel remain available.

[Claude Code Remote Control](https://code.claude.com/docs/en/remote-control)
[Codex desktop deep links](https://learn.chatgpt.com/docs/reference/commands)

Persist a pairing with its own immutable ID. Bind it to the store, grant,
publication and question. A new publication never inherits it. A replaced pairing
uses a new ID. Owner mutations first check current authority, store and grant inside
the same ordering as grant changes. Key mutation receipts by store, grant and
request ID, and compare the operation, exact target, expected pairing version and
mutation body on retry. Resolve an exact committed retry before rejecting a stale
version. Replay returns the original receipt and cannot restore a disabled link.
A reused ID for a different operation, target, expected version or body returns 409. A new mutation
must match the current publication and pairing version. Removing a pairing
advances the version even though it removes the destination. The admin question
read returns the current version token in the existing `pairingId` field.
A previously untouched question has a null token. After removal the token is
non-null and has no destination. The browser sees native links only for active
pairs. A stale confirmation that started before a pair and unpair cannot restore
a link, even when both occurred in the same report revision.

After a possible send with no definitive owner mutation response, report
`unconfirmed`. Give the owner the request identity when one exists. Use an
authenticated read-only status command to inspect the active grant and current
question pairing and destination. Recover by checking the observed state before
confirming a new change. A read can race with a pending activation. Recheck the generation that the
owner confirmed inside the activation write, so an earlier activation cannot
replace a newer one. The CLI does not repeat an uncertain activation,
withdrawal, pairing or unpairing on its own.

An **Open chat** link supplies the current store, grant, revision, question and
pairing IDs. Serialize the final redirect check with publication, grant withdrawal
and pairing changes. Only an unexpired open question with the exact current pairing
can redirect. Choose the response inside that ordering. A response authorized
before withdrawal can still be in transit. On a mismatch show the refresh
instruction. Send `Cache-Control: no-store` on all native link responses, including
redirects, and send no referrer to native destinations. The dashboard never prefetches native
link routes. If the destination is unavailable, the owner can
use the recorded answer channel or find the original question in native chat.

## Acceptance Criteria

- [ ] AC-01: The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
      Evidence: R-44 returned not met at `6ed4b65e`.
      Evidence: R-43 returned not met at `49d02c58`.
      Evidence: R-42 returned not met at `542d6d05`.
      Evidence: R-41 returned not met at `9fbd3410`.
- [ ] AC-02: Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
      Evidence: R-44 returned not verified at `6ed4b65e`.
      Evidence: R-43 returned not verified at `49d02c58`.
      Evidence: R-42 returned met at `542d6d05`.
      Evidence: R-41 returned not verified at `9fbd3410`.
- [ ] AC-03: Every question shows its recorded action, choices and answer details, including distinct channels where recorded per choice. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
      Evidence: R-44 returned not met at `6ed4b65e`.
      Evidence: R-43 returned not met at `49d02c58`.
      Evidence: R-42 returned not verified at `542d6d05`.
      Evidence: R-41 returned not verified at `9fbd3410`.
- [ ] AC-04: Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
      Evidence: R-44 returned met at `6ed4b65e`.
      Evidence: R-43 returned not verified at `49d02c58`.
      Evidence: R-42 returned met at `542d6d05`.
      Evidence: R-41 returned met at `9fbd3410`.
- [ ] AC-05: Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
      Evidence: R-44 returned not verified at `6ed4b65e`.
      Evidence: R-43 returned not verified at `49d02c58`.
      Evidence: R-42 returned not verified at `542d6d05`.
      Evidence: R-41 returned not verified at `9fbd3410`.
- [ ] AC-06: Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
      Evidence: R-44 returned met at `6ed4b65e`.
      Evidence: R-43 returned met at `49d02c58`.
      Evidence: R-42 returned met at `542d6d05`.
      Evidence: R-41 returned met at `9fbd3410`.
- [ ] AC-08: Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
      Evidence: R-44 returned met at `6ed4b65e`.
      Evidence: R-43 returned met at `49d02c58`.
      Evidence: R-42 returned met at `542d6d05`.
      Evidence: R-41 returned met at `9fbd3410`.

- [ ] AC-09: The dashboard links GitHub work items and commits, shows observed issue and PR states, and keeps archived sessions accessible under **Archived**. The orchestrator can prepare these facts with the Mac ledger using the protected report exchange.
      Evidence: R-44 returned not met at `6ed4b65e`.
      Evidence: R-43 returned not met at `49d02c58`.
      Evidence: R-42 returned not met at `542d6d05`.
      Evidence: R-41 returned not met at `9fbd3410`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Launch the installed candidate and seed current work, the named blocker and next step, one delivered PR, a later scheduling decision, a history gap and assigned, unassigned, attention-only and historical questions. Verify the latest delivery and exact **Needs you** membership. Inspect populated, stale, empty and unavailable captures at Chromium desktop and Firefox phone widths. Verify reading order, reachable controls, keyboard focus, no clipping and manual 200 percent browser zoom with measured viewport. Use preparation input with two recorded deliveries in reverse date order, an unchecked claim, a completed session and a scheduling decision. Assert the ordered delivery list and each permitted evidence link. Omit an older record from the next report and verify it is absent. Compare delivery times and evidence against the prepared input. Check known empty history and unknown Mac Markdown coverage, including after rebuild. Drive that preparation through the actual Mac Markdown path, including a scheduling decision that quotes merge wording. Compare times and evidence to the exact status facts. From the Reports specimen “the owner merged PR #200”, show 2026-11-27 at day precision and verify https://github.com/michielvha/vh-adlc/pull/200. Verify that “schedule a review of the note ‘the owner merged PR #200’” and “unchecked claim: owner merged PR #200” create no delivery. Give two proven deliveries the same normalized key and assert delivery ID order. Prepare typed source input with complete coverage and only start, then only end. Verify partial coverage and no range in both cases. Supply a malformed single bound and require preparation to refuse on historyRange before dropping that bound. Prepare typed input with historyCoverage complete and both historyRange bounds using distinct nonzero offsets. Assert historyCoverage partial and exact UTC bounds in the report. On-screen, require Incomplete history and both UTC bounds, including after rebuild. Replace a report while focus is on a session summary. Reuse its ID for a different session and require focus on the queue heading. |
| AC-02 | Exercise routine status and the explicit prepare request with opt-in, then run the installed owner publisher and observe the open page update. With redirected streams parse versioned records and verify exit codes and receipt IDs. Prove only the exact confirmed bytes publish. Reject bad scope, unsupported schema, duplicate IDs, timestamps in the future, oversized input and stale revisions without changing the report. Race two writes and interrupt between view update and receipt insert. Distinguish loss before and after commit using a separate receipt lookup. Delay metadata and then stall the write to verify the combined budget. Exercise late refreshes, same-revision recovery from a transient failure, and browser and redirect refusal after expiry. Simulate a backward clock step during the confirmation prompt and after expiry without changing the report's deadline. Rehearse owner-mediated transfer of both prepared results across the two UIDs. Call the disabled prepare command directly and inspect skipped. Assert exact record sequences and exits for refusal before submit, conflict after submit, unconfirmed, authorized absent receipt and wrong store. Submit two prepared reports in reverse observation order using the latest revision each time. Transfer and compare the bytes for a report larger than typical shell inline output. Check a fresh report still publishes after the grant is two hours old. Hold an approved submit past its attempt deadline and require unchanged state and no receipt. Exercise skipped, oversized and failed staging. Require bounded writes, cleanup on ordinary failure and no completed bundle. After valid output, disable preparation or independently change only its source label, harness UID or owner UID before the final opt-in check. Test each UID mismatch with successfully loaded settings at final comparison, separately from invalid file ownership and caller cases. In each case require removal of incomplete staging and no finalization. Verify disabled orchestration creates no bundle, then retry successfully. Rehearse a quiet routine pass without a material change and an explicit request. Discover each complete pathname and checksum via the documented path, compare the private copy byte-for-byte and verify the completed bundles and other staging directories remain untouched. During transfer try a nonregular checksum, a growing report and a changed digest. Require bounded refusal and only exact private copies. A connect timeout after flush with proven zero bytes sent emits attempt, then refused/transport_unavailable with the same three IDs and exit 2. A possible send followed by an indeterminate result emits attempt, then unconfirmed with those IDs and exit 3. Exercise wrong store, stale scope, missing terminal and cancellation. Publish one event ID under two successive grants and query both receipts by original grant ID. In one grant advance the view then require the exact replay receipt and unchanged newer view. Jump the wall clock forward so ten minutes of eligibility remain. Correct it backward and advance the continuous clock across those ten minutes while holding awake-only elapsed time fixed. Verify the same observation is stale on read and cannot redirect, publish or create a receipt. Sleep a separately authorized disposable Mac across a report cutoff with the browser left visible. After its first wake refresh verify retained text, the Stale label, disabled links and old-route refusal. Confirm real continuous time advanced during sleep. In the browser fixture capture an actual Fresh response with positive remaining time, then hold those response bytes. Advance UTC across the cutoff while the elapsed-time clock pauses. Release those same bytes and assert that neither Fresh nor an enabled link appears on delivery or before the next response. Repeat with elapsed time crossing the cutoff while UTC moves backward. For the positive control advance both clocks by less than the budget but make their sum exceed it. Require Fresh with the original pairing. In another run start with a rendered Fresh state and advance UTC across its cutoff while holding the browser elapsed clock. With no explicit resume event, hold the next scheduled read. Require retained text, Stale and disabled links while that read is pending. With the previous result still within its budget, hold a scheduled poll and require Fresh and the exact existing links throughout the hold. In separate cases start revalidation while an earlier response is held. Release an older Fresh response with distinguishable text while the current read is pending, then repeat with an older failure. Compare retained text, state label, last read time and disabled links with their state at the start of revalidation. Both checks hold the browser clocks fixed. Repeat with the revalidation completing first with a changed pairing. Verify the newer text, label and exact link identities survive delivery of the superseded response. Repeat with the earlier request failing after the newer pairing is rendered. The current view and links must remain unchanged. Issue one valid attempt before correcting actual UTC backwards. Keep the observation at or before effective UTC and later than the corrected actual UTC. Call the issuance endpoint again and require 422 on observedAt with no issued attempt or preview. Submit the first attempt at the commit endpoint and require 422 on observedAt with the same report revision, report and receipts. With the opt-in held fixed, vary only the staged workspace, workstream and source in separate negative controls. Check refusal and zero completed bundles. Interrupt the command before rename and after rename but before the success record. Only the latter leaves a verified, discoverable complete bundle. Keep another valid completed bundle present, and verify that an ambiguous selection requires a new explicit preparation before copying. Submit malformed JSON and require 400. Submit a valid JSON array and require 422 on body. Verify report and receipts remain unchanged for each refusal. Send equivalent nonzero offsets in observedAt at issuance and commit. Require successful publication and the exact normalized timestamp in the read-back report. Use a new attempt with two distinct, otherwise eligible past instants in the negative control. Change only the commit request's observedAt. Keep the nested prepared report and all other inputs fixed. In a separate case change both commit timestamps to the same eligible instant different from the one bound to the attempt. In each case require refusal on observedAt with unchanged report, revision and receipts. Verify malformed and reversed history bounds return field historyRange. Interrupt owner copy after a partial staging write. Require no file at the requested final path, an unchanged source bundle and an exact retry at that path. At delivery of each superseded success or failure, require UTC to differ from the retained Last read timestamp and verify that timestamp in both response orders. Retain a digest before copy, then replace both source files with a different valid matched pair. Require refusal with invalid_bundle and no final path. Verify an exact selected digest succeeds. While a write is held before commit, look up its receipt and see not_found. Release it and require the committed receipt. For definite noncommit evidence, fence or stop the original request before checking continued absence. |
| AC-03 | Click the dashboard link in a signed-in browser and observe the intended real disposable Claude Remote Control session there. Separately verify the local disposable Codex desktop chat opens through the browser app-open prompt. In each browser, verify the Codex URL handoff opens the intended chat after an owner click without sending a reply, and that following the old route after unpairing does not invoke the app. Verify provider-specific inputs, strict Codex UUID and route checks, the default Claude provider on a matched hub, and provider mismatch. Refuse both providers and unpair before confirmation and without a write on the preceding hub. Send otherwise valid pair and unpair requests with the protocol missing or unsupported to the current hub. Require 422 with unsupported_api and field pairingProtocol, with unchanged pairings and receipts. Verify both providers and unpair with protocol 2. Use a protocol 2 fixture that lists only Claude. Allow Claude and unpairing there. Refuse Codex before preview or confirmation and send no mutation request. Independently vary provider on a reused request ID and check the original receipt and pairing. Use revision-specific and informal questions, missing channel and recommendation, optional exact replies, duplicate texts, terminal controls and forged publisher URLs. Check the original-question guidance when Claude is unavailable. Use the Mac Markdown format and a typed report that repeats both source-looking IDs. Republish identical display text and the same report-local IDs. Verify the revision and full redirect identity change and the old route refuses. Then simulate a changed decision, a replaced session, and a missing intervening question. Every new publication needs fresh confirmation. Pair a per-view question, then verify the next publication clears it. At the API vary one redirect selector at a time with a working positive control. In the browser observe native navigation only after the owner clicks. Disable and replace a pairing at one revision and verify old links, stale mutations and changed request-ID reuses fail. With a real browser, verify no prefetch to the native route and check its no-store response. Open a working link, disable or replace its pairing, then follow that same link and observe zero further provider navigation. Compare exact mutation retry receipts after disable. While the earlier response still has positive budget, fail a refresh and require Stale and disabled links. Allow enough time for the next successful scheduled poll to have positive budget. Require it to restore the same revision and both original links without a focus event, replacement report or re-pairing. In each browser observe the Stale label, readable text and disabled links together before the next poll, including a delayed successful response that arrives after its deadline. Delay a near-cutoff request enough to exhaust the conservative browser budget while the hub still reports eligibility. Require Stale with links disabled after that first reply. Require an immediate successful read with budget remaining to restore the same revision and pairing. Check evidence links remain active under the configured repo. Reuse a pairing request ID for a different operation and target and require conflict without changing the prior receipt. Hold a view response after each resume trigger and verify disabled links while waiting. On a separately authorized Mac, sleep with the hub and tab still open and a report with enough remaining time for a positive browser budget after wake. Record the source of the recovery request. Require the scheduled poll to restore the same links without focus, page restoration, a visibility change, reloading, publishing or re-pairing. Check both original destinations. Check old-route refusal separately in the across-cutoff rehearsal. After expiry and after restart confirm all three states again. Pause an owner pairing mutation before it acquires the ordering guard, complete withdrawal, then resume it. Require no mutation or new receipt. With supported schema and pairing protocol, require 409 for each independently changed retry field and a byte-identical receipt after an exact retry. After the receipt exists, retry with the pairing protocol missing and separately with an unsupported value. Require 422 on pairingProtocol before receipt lookup and leave the receipt and pairing unchanged. Rehearse the normal browser app-open prompt for Codex and decline it in a separate run. Check the original question and answer channel remain reachable. Start a first-time pairing in one terminal, pair and unpair in another, then submit the stale first confirmation and require conflict. Verify focus through a same-revision refresh for a control that stays available. Focus an active link and make the report stale, then assert focus reaches the queue heading. Repeat when a new publication removes the focused question. Focus a link on a fresh report, unpair it and confirm the same-revision refresh moves focus to the queue heading. Prepare one question with two exact replies in different named channels. Require each browser row to retain its exact reply, show that choice's channel and mark the question Per choice. Check a channel on one of two exact replies, a shared channel and a typed choice override with a question-level fallback. Verify that Markdown choice authorization renders beside that choice. Use one Markdown question in the legacy reader and the hub preparer. With mixed or missing channels the old reply endpoint refuses before queueing with a disposable sender. A common channel sends only when it matches the configured chat. Verify the matched choice bytes. Exercise distinct valid channels whose display text would normalize to the same label. The configured lookalike receives nothing. Keep two choices with identical replies and distinct destinations readable in both paths. At the TLS cutoff, leave readable text and disable links when a fresh connection fails, even while the report's time budget remains positive. |
| AC-04 | Monitor the installed fixture's browser, hub, preparation and publisher for network calls. Assert zero model calls, harness sends and forge writes from these paths, including hostile text and unsupported actions. Observe no forge request from report links during rendering or refreshing. Run ordinary status and dated-answer recording on a disposable ledger with preparation enabled and disabled. Require no prepare invocation when disabled and verify an independent owner publication can still succeed. Re-run the previous documented ledger publish command without changing its output or exit behavior. Return to the previous reader without writing the hub store or ledger. Keep consumed and unselected completed bundles and another invocation's staging directory. Compare their paths and bytes after routine and explicit preparation, copy, publication and refusal. Inject ENOSPC on a staging write after its directory has been created. Require a refusal, no new completed bundle and removal of only that invocation's incomplete staging. |
| AC-05 | Use Chromium and Firefox with certificate validation enabled. Compare genuine hub hostnames across two naturally assigned ports. Separately keep the original URL and reuse that retired port with plaintext, unrelated TLS and trusted TLS for the IP but wrong DNS identity. Require zero HTTP requests reaching the replacements. Test independent Host, Origin and cross-site checks, embedding refusal, rotation and no plaintext fallback. Verify PTY prompts, no echo and refusal without a controlling terminal. Check fixture secrets' allowed channels. Under a separate non-admin UID test live and stopped-state file, key, socket, executable payload, runtime and configuration protections, unsafe ancestry, symlinks and ACLs. From the separate UID attempt to substitute the source of the installed marketplace payload during an update. Verify owner-controlled revision and path selection and compare executable files before and after the denied attempt. Interrupt a trusted package update and start the launcher while selection changes. Verify it runs one complete verified revision or refuses startup. Inspect the exchange directory and completed report from an unrelated non-admin UID and require denial of directory traversal and data access. Check correct owner access and reject symlink or unexpected file type. Activate a package update with the preceding hub already serving. Verify the current CLI can withdraw the exact active grant by ID while the preceding hub serves its original assets. Verify matched pairing separately. Allow the preceding hub's existing authenticated metadata discovery. Verify the incompatible client sends no mutation after discovery. Separately replace the socket after successful discovery and before submission. Require the replacement to reject the first run's credentials before state access and compare its state and receipts. Require the current CLI's activate command to emit unsupported_api before a confirmation prompt or write when metadata lacks grantGeneration. Verify its active grant is unchanged after refusal, then use the current CLI to withdraw that exact grant from the same preceding hub. Require 422 on grantGeneration for an otherwise valid activation request to the current hub that omits the field, and check the active grant is unchanged. Check Claude operations compatible with the receiving version. Use current credentials and otherwise valid scope, grant and mutation state. For each mutation endpoint send an otherwise authorized request with schemaVersion absent, then unsupported, then 1. Require 422 with unsupported_api and field schemaVersion and no new state or receipt on both refusals. Observe the matching-version positive control. Review browser captures for state labels, disabled-link affordances and contrast. Use the preceding Claude-only dashboard package at a6886b6f as a disposable compatibility fixture and keep its version 1 store. With the new name and issuer absent, provision them by following the owner setup instructions and start the current payload. Read a publication receipt using the preceding CLI against the current hub, then verify its pairing request without the new protocol is refused. Rehearse Claude pairing and unpairing with each version matched to its own CLI and hub. Open the replacement link in the current hub and confirm the prior link stays disabled. Submit the same day-precision report with the current publisher against both hubs. Require refusal before any write request on the preceding hub and acceptance by the current hub. Assert that current hub metadata sends dayPrecisionDeliveries as the Boolean true and query the current report for both stored fields. Seed both publication and pairing receipts in each version's store. Use the same short store name with each verified package and a distinct trusted issuer in each directory. Check each served leaf against its own issuer and observe filesystem access for reads, writes and staging against the inactive directory. Leave its populated database and hot rollback journal in place and verify byte equality after launch. Also start a valid named current hub with a populated preceding unnamed store, its hot journal and an abandoned certificate staging directory in the shared settings root. Trace reads and mutations for the protected preceding store paths. Require zero reads, writes or recovery of the preceding dashboard database, sidecars, issuer and certificate staging. Compare those protected paths and bytes after launch. Reads of the selected verified payload and normal access to the shared lock and socket are allowed. Then omit the name and try invalid names on the current CLI. Require refusal without accessing the preceding store files. Reopen each package with its own store and verify normal journal recovery, retained history and original receipt identities and contents. Compare publication receipts through the endpoint and pairing receipts in the fixture database. Confirm the day-precision fields survive reopening the current store. Try omitted, matching and mismatched repository options on current-store restart and across a competing initialization. Require the current payload to keep the winning binding. On an interrupted current store with an active grant, vary each binding field independently at startup. Allow SQLite recovery for the selected store. Use a control that performs only SQLite recovery and compare its store ID, report revision, grant, grant generation, report, both receipt types and binding with the result of refused startup. Verify socket state is unchanged and no listener started. A matching reopen must still return the receipt at its original selectors. Install a protected YAML settings file for a separate exchange and refuse unknown and duplicate keys. Exercise the existing protected JSON path on its original exchange. Select a missing path and then a disabled path while a neighboring valid record is enabled. Require no completed bundles and verify the config files are unchanged. When a record is disabled before final authorization, require refusal. In a separate run disable it after final authorization but before rename. The approved bundle can finish and the next invocation must refuse. Require the exact CLI unsupported_api refusal after successful discovery when the hub lacks the required capability. Verify fixture-only marketplace sources stay separate from the protected upstream source selected by the owner. On a preceding hub, pause the current CLI at the withdrawal confirmation and replace the old grant. Require a conflict and verify that the replacement grant stays active. Exercise the same ordering in the local CLI fixture. |
| AC-06 | Use colliding labels in distinct workspace and workstream fixtures. Try wrong roles and scopes for view, publish, receipts, pairing, activation and withdrawal. Verify no change to the active grant or link eligibility. Require pre-access refusal for incorrect identity and scope even with valid credentials. Pause publish and redirect before either acquires the final ordering guard, complete withdrawal, resume and require no commit, receipt or redirect. Separately let each request win the guard and select its result, then hold delivery after it releases the guard. Complete withdrawal while held, release and compare the original committed receipt or authorized redirect. Require a later request under the retired grant to produce neither receipt nor navigation. A competing hub fails before touching the live store or socket. Activate the first grant in a blank store using current administrator authority. Repeat after a restart without an active grant and verify that activation works while publication and pairing without a current grant fail. Drop responses after committed activation, withdrawal, pairing and unpairing. Recover through authenticated reads with no repeated mutation. Pause a first activation, read its old generation, complete a replacement activation against that generation, then resume the first and require conflict with no grant change. Present an old generation after withdrawal and after restart with valid current credentials. Require the same refusal and compare the current generation and grant immediately after each request. Then show activation succeeds with the current generation. Require an old-grant publish refusal with unchanged report and receipts, and require the old route response to have no redirect destination. |
| AC-08 | Check stale history and redirect refusal after expiry. Verify a fresh report and working link immediately before a separate restart. Reopen with a new credential while the report is still within its former age limit. Verify stale retained history and the original receipt. Request the original route with all original selectors at the newly authenticated origin and observe no native navigation. Repeat after activating the new grant and before any new report. Confirm retained stale text and disabled links. Under the already activated new grant, prepare and publish again, then pair explicitly. Rebuild in a new store after checking that preparation alone leaves it empty. Recover the dated delivery and decision included in the replacement report, label a history gap and reject a delayed old-store write. Verify the existing reader still works against the mixed-format ledger. Query the original receipt under the current administrator credentials. On restart, check the old route response has no destination both before and after new-grant activation. Check report and prior receipts stay unchanged after an old-grant write refusal. |
| AC-09 | Use the installed Markdown preparer with actual-shaped ledger text and same-repository observations. Verify a live observation replaces a different recorded state for an item and supplies the kind of an otherwise bare number. Refuse mismatched repository, duplicate references and invalid states before staging. Test plain Markdown and older report shapes. Publish a new report to a current hub. Require a publisher to refuse one before preview or attempt when hub metadata lacks the capability. Check GitHub links and accessible status icons in Chromium and Firefox, including a bare PR number in a revision-bound merge directive, a commit hash and an external link that stays inert. Check that All and Finished omit archived sessions, Archived shows them, and Needs you still shows a current question from an archived session. Exercise routine and requested preparation with the same opt-in. Test known-kind unknown state and an empty observation list. Test each capability trigger independently and retain the earlier known primary reference shape. Check a hub with only the earlier queue capability. Require it to accept the base queue facts and refuse either new field before preview or attempt. Reject contradictory references in typed input. Try a foreign repository with a colliding item number and an unset destination. Require CLI refusal before preview and no report or receipt change when the hub refuses the commit. Check both Markdown modes against a different repository with a colliding item number. Load a retained typed report with no binding and require explicit matching URLs to remain links without applying its reported states. Verify that an unresolved bare number stays text and a conflicting prose label uses the known kind and state. Check ordinary session counts with an archived flag, the older textual fallback and the explicit false override. Check a next-step status question without a checked fact and with a supplied observation. Exercise a conflicting explicit URL and a merge directive with no structured reference. Independently reverse two dated completed reports for one PR and verify the latest completion remains visible. Verify a foreign Markdown target with a colliding local number and a Source link whose only item evidence is its explicit URL. Test a fallback question in State as well as Next step, and exercise both clause orders for a merge and delivery in one dated report. |

Run the [installed dashboard verification procedure](../../plugins/vh-adlc/scripts/workstream/README.md#verify-the-installed-private-dashboard)
from a committed candidate with its declared dependency paths, Playwright entry
point and captures directory. It runs package installation, language checks,
production bundles, and unit, integration and browser tests. Use Chromium
desktop at 1440 × 900 and Firefox phone size at 390 × 844. Inspect populated,
empty, unavailable, stale, recovered and restarted captures. The browser
journeys check visible state and user navigation. The API tests check response
and state transitions. Record separate signed-in Claude browser navigation from the dashboard, real
Codex desktop handoff, 200 percent zoom, two-account and both physical sleep
rehearsals. Verify the
candidate installed from a local fixture of both marketplace sources without source
checkout imports. Use protected test paths, disposable PTYs and browser-trusted test
certificates with normal TLS validation. Keep one interactive preview open at a time.
The Mac account boundary and native chat rehearsal require authorized disposable
fixtures. Neither changes the owner's ordinary browser trust or live workstream.


## Tasks

- [x] T4 `tests/vh-adlc/workstream/hub-report.test.ts` - Add failing cases for the versioned report, the Mac Markdown input, distinct question IDs, delivery ordering and history coverage (AC-01, AC-02, AC-03).
      Evidence: `bun test tests/vh-adlc/workstream/hub-report.test.ts` ran three cases. All failed at the missing `hub prepare` command as intended.
- [x] T5 `plugins/vh-adlc/scripts/workstream/ledger.ts`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts`, `plugins/vh-adlc/scripts/workstream/cli.ts` - Add the shared report validation and credential-free `hub prepare` command. The new report cases pass alongside the existing ledger and Markdown reader tests (AC-01, AC-02, AC-03, AC-04).
      Evidence: `bun test tests/vh-adlc/workstream docs/internal/prototypes/workstream-page/ledger.test.mjs` passed 26 tests, including the three formerly failing cases. Strict TypeScript checking passed. The full local checker also reported macOS baseline failures outside the changed files.
- [x] T6 `tests/vh-adlc/workstream/hub-prepare.test.ts`, `tests/vh-adlc/check.test.ts` - Add failing opt-in and bundle cases for routine status, explicit preparation, quiet discovery, disable before finalization, source mismatch, bounded staging and safe owner copy (AC-02, AC-04, AC-05). Five tests failed before implementation, covering missing preparation, transfer and procedure.
- [x] T7 `plugins/vh-adlc/scripts/workstream/cli.ts`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts`, `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md`, `plugins/vh-adlc/references/orchestrate.md`, `plugins/vh-adlc/references/authority.md` - Implement the documented opt-in and report exchange. The new preparation cases pass, and normal status and dated-answer recording still follow the existing procedure (AC-02, AC-04, AC-05). The 30 workstream and prototype ledger tests and strict TypeScript check passed. The separate-UID rehearsal is part of T17.
- [x] T8 `tests/vh-adlc/workstream/hub-store.test.ts` - Add failing tests for authorization ordering, version and scope checks, atomic publish and receipt, replay, withdrawal races, expiry and restart. Include the forward and backward clock steps and simulated sleep (AC-02, AC-03, AC-06, AC-08). The new suite failed loading the missing store before implementation.
- [x] T9 `plugins/vh-adlc/scripts/workstream/hub-store.ts`, `plugins/vh-adlc/scripts/workstream/hub-clock.ts` - Implement the shared expiry rules and SQLite transactions. The new tests prove exact receipt replay, ordered authorization and recovery without a partial write (AC-02, AC-03, AC-06, AC-08). Five store tests and strict TypeScript passed. A native continuous-clock probe advanced across a 50 ms delay.
- [x] T10 `tests/vh-adlc/workstream/hub-server.test.ts` - Add failing tests for protected local startup, independent browser and administrator roles, trusted HTTPS identity, Unix socket access, request guards and a competing hub (AC-04, AC-05, AC-06, AC-08). The new suite failed loading the missing server before implementation.
- [x] T11 `plugins/vh-adlc/scripts/workstream/hub-server.ts`, `plugins/vh-adlc/scripts/workstream/cli.ts` - Serve the scoped browser and administrator endpoints from the installed hub. The new server tests pass with current credentials and reject unsafe origins, transports, paths and receivers (AC-04, AC-05, AC-06, AC-08). The 37 workstream and legacy tests and strict TypeScript passed, including disposable TLS and Unix-socket tests.
- [x] T12 `tests/vh-adlc/workstream/hub-cli.test.ts` - Add failing PTY and redirected-stream cases for grants, report preview and publication, confirmation cancellation, combined timeout, no-send and uncertain outcomes, receipt lookup and stale pairing mutations (AC-02, AC-03, AC-05, AC-06, AC-08). Four cases failed before the owner CLI existed.
- [x] T13 `plugins/vh-adlc/scripts/workstream/cli.ts`, `plugins/vh-adlc/scripts/workstream/hub-publisher.ts` - Implement the owner administration commands and versioned CLI records. The new tests confirm exact reviewed bytes, preserved receipts and secret-free output, including hostile terminal text (AC-02, AC-03, AC-05, AC-06, AC-08). Four PTY and redirected-stream tests and strict TypeScript passed.
- [x] T14 `tests/vh-adlc/workstream/browser-smoke.mjs`, `tests/vh-adlc/workstream/fixtures/` - Add failing installed-hub browser journeys for questions and history, focus, stale recovery, expiry and owner-confirmed native link navigation in Chromium and Firefox (AC-01, AC-02, AC-03, AC-04, AC-05, AC-08). Chromium loaded the trusted fixture and failed waiting for the missing private Empty state.
- [x] T15 `plugins/vh-adlc/scripts/workstream/dashboard.ts`, `plugins/vh-adlc/scripts/workstream/dashboard.css`, `plugins/vh-adlc/scripts/workstream/index.html`, `plugins/vh-adlc/scripts/workstream/hub-server.ts` - Connect the dashboard to the private hub. The browser journeys pass with readable retained state and no native navigation from a stale or replaced pairing (AC-01, AC-02, AC-03, AC-04, AC-05, AC-08). The Chromium desktop and Firefox phone journeys passed with per-profile trusted issuers. Inspected both question-list captures.
- [x] T16 `tests/vh-adlc/workstream/verify.ts`, `tests/vh-adlc/workstream/hub-install.test.ts` - Add the local aggregate verifier and failing installed-fixture cases for package provenance, isolated accounts, version switching, interrupted updates, rollback and supported client compatibility (AC-04, AC-05, AC-06, AC-08). The two installation tests failed because the launcher was absent before implementation.
- [ ] T17 `plugins/vh-adlc/scripts/workstream/launch.sh`, `plugins/vh-adlc/scripts/workstream/README.md`, `tests/vh-adlc/workstream/verify.ts` - Finish the trusted launcher and local verification instructions. The aggregate command checks the installed marketplace fixtures, type and language checks, package build, tests and browser journeys. Record the separate authorized Mac sleep, account boundary and Claude link rehearsals and inspect the browser captures (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-08). At `2f4b9e94`, `bun tests/vh-adlc/workstream/verify.ts` passed 129 tests, both marketplace installs, both builds, and Chromium desktop and Firefox phone journeys with certificate validation enabled. Both browsers sent zero HTTP requests to the three replacement listeners on the retired port. Inspected populated, empty, stale, recovered, and restarted captures. In disposable Chromium at 200 percent zoom the measured viewport and content width were both 720 CSS pixels and the keyboard-focused question filter and choices were visible. At `a6886b6f` the local aggregate passed 130 tests and both browsers. An installed fixture clicked through to the exact live disposable Claude URL and refused the old link with 409 after unpairing. The dashboard redirect stopped at Claude sign-in in the disposable browser. A separate signed-in Zen run showed a disposable Claude session connected. The owner asked to leave physical sleep open and continue the other checks. Full native handoff confirmation remains open.
      Evidence: At eb0ba90e, the local installed-package verifier passed 149 tests, strict TypeScript, both marketplace installs and bundles, and the Chromium desktop and Firefox phone journeys. The desktop and phone captures show reachable controls and readable choices. The first separate-account rehearsal reached preparation and reproduced a refusal. Local regression checks reproduced the directory open and Darwin ACL-name mismatches, then passed with the documented search-only grant. At `66f89da4`, the owner reran the separate-account rehearsal. The result confirmed a distinct harness UID, exact byte copies for routine and explicitly requested reports, denied access for an unrelated UID, denied access to private hub state and the socket both while serving and after shutdown, and denied writes to trusted inputs. The 151-test installed-package verifier and both browser journeys passed at the same commit.
      Evidence: At `eee113ce` the local installed-package verifier passed 156 tests, strict TypeScript, both marketplace installs, both bundles, and the trusted Chromium desktop and Firefox phone journeys. A read-only preparation from the live Mac ledger returned 17 sessions, no open decisions and nine recorded deliveries, including PR #200 dated 2026-11-27. Physical sleep remains open at the owner's request.
      Evidence: At `ba1e6d26` the local installed-package verifier passed 159 tests, strict TypeScript, both marketplace installs, both bundles, and the trusted Chromium desktop and Firefox phone journeys. The package checks also passed with writes to the checkout blocked. A read-only preparation from the live Mac ledger returned 17 sessions, no open decisions and nine recorded deliveries, including PR #200 dated 2026-11-27. Physical sleep remains open at the owner's request.
      Evidence: At `e8721b34` all 159 tests and both browser journeys passed using the full pinned Playwright Chromium and Firefox builds with certificate validation enabled and both executable overrides unset. Chromium Page zoom at 200 percent gave a 720 CSS pixel viewport and a 720 CSS pixel document width, with keyboard focus on Needs you. The live Mac ledger preparation still returned 17 sessions and nine deliveries.
      Evidence: At `14cf9ebb` all 161 tests and both trusted browser journeys passed. The installed dashboard retained the dated delivery when another PR remained open. Each recorded choice retained its exact reply and the recommended choice stayed marked.
      Evidence: The follow-up at `6a3a3e60` passed 162 tests and both trusted browser journeys. The installed dashboard showed both events from a single dated Reports entry and both exact replies on their own lettered choices. The read-only Mac ledger preparation returned 17 sessions and nine deliveries.

- [x] T18 `tests/vh-adlc/workstream/hub-{store,server,cli}.test.ts`, `tests/vh-adlc/workstream/fixtures/hub-browser.mjs`, `tests/vh-adlc/workstream/fixtures/private-hub.mjs` - Add failing cases for both providers, matched pairing and unpairing, stale confirmations, scheduled link recovery, held Fresh responses and safe app handoff (AC-02, AC-03, AC-05, AC-06, AC-08).
      Evidence: The focused store, server and owner CLI suite failed five new cases on the missing Codex path and pairing protocol. A held Chrome response also marked an expired report Fresh before the wake fix.
- [ ] T19 `plugins/vh-adlc/scripts/workstream/{hub-store,hub-server,hub-publisher,dashboard}.ts`, `plugins/vh-adlc/scripts/workstream/README.md`, `tests/vh-adlc/workstream/verify.ts` - Implement same-Mac Codex routing and the owner pairing flow. Pass the API, CLI, scheduled recovery and across-cutoff response checks, then record the signed-in Claude browser and real Codex desktop handoffs (AC-02, AC-03, AC-05, AC-06, AC-08).
      Evidence: All 16 focused store, server and owner CLI checks passed, as did strict TypeScript and the Chromium and Firefox dashboard journeys. Both browsers restored the two links on a scheduled poll and moved focus to the workstream queue when a focused link was withdrawn or expired. A December 1 rerun reached the exact live disposable Claude Remote Control URL from the trusted dashboard and confirmed a 409 after unpairing. The disposable Chrome profile reached Claude sign-in. The signed-in Claude landing and the selected Codex desktop chat still need direct dashboard-to-chat confirmation.
- [x] T20 `tests/vh-adlc/workstream/hub-prepare.test.ts` - Add failing cases for strict owner settings, designation changes, uncertain preparation and retention of completed bundles and other staging (AC-02, AC-04, AC-05).
      Evidence: The preparation suite failed on valid and disabled YAML records before YAML support. The injected ENOSPC case preserved the existing completed bundle and another invocation's staging.
- [x] T21 `plugins/vh-adlc/scripts/workstream/cli.ts`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts`, `plugins/vh-adlc/scripts/workstream/README.md`, `plugins/vh-adlc/references/orchestrate.md` and `plugins/vh-adlc/references/authority.md` - Implement the verified exchange and retention rules. T20 passes and the explicit protected JSON path still works (AC-02, AC-04, AC-05).
      Evidence: The preparation and plugin checks passed 93 tests. Protected YAML and existing explicit JSON paths behaved as intended, with no fallback from disabled settings and no deletion of completed bundles. The separate-account rehearsal remains in T17.
      Evidence: At `eee113ce` a disposable ledger produced byte-identical status and dated-answer records with preparation enabled and disabled. The disabled path made no prepare invocation. The enabled copy matched the prepared bytes. A separate owner-confirmed publication committed with IP egress blocked and the original receipt was available over the Unix socket.
      Evidence: At `ba1e6d26` the procedure check requires blocker reads, dependent-session notifications, pending permission reports and convergence questions to stay in the ordinary status pass before optional dashboard preparation.
- [x] T22 `tests/vh-adlc/workstream/hub-report.test.ts` and `tests/vh-adlc/workstream/browser-smoke.mjs` - Add failing date precision, tied ordering and partial-history rebuild cases (AC-01, AC-08).
      Evidence: The report suite failed on dated Mac Markdown merges and on a bounded typed source before the format changes. The browser fixture checks day-only rendering and the retained incomplete-history bounds before and after reopening.
- [x] T23 `plugins/vh-adlc/scripts/workstream/cli.ts`, `plugins/vh-adlc/scripts/workstream/ledger.ts`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts`, `plugins/vh-adlc/scripts/workstream/dashboard.ts`, `plugins/vh-adlc/scripts/workstream/hub-store.ts` and `plugins/vh-adlc/scripts/workstream/hub-publisher.ts` - Represent and display recorded precision and exact history bounds. Advertise the day-precision capability and check it before sending a write. T22 passes (AC-01, AC-08).
      Evidence: The report, Markdown and existing ledger suites passed 21 tests and strict TypeScript passed. A disposable trusted Chrome profile retained the day-only delivery and both exact UTC history bounds after restart.
- [x] T24 `tests/vh-adlc/workstream/hub-store.test.ts`, `tests/vh-adlc/workstream/hub-server.test.ts` and `tests/vh-adlc/workstream/hub-cli.test.ts` - Prove delayed activation, uncertain mutation recovery and request shape cases fail before their protections exist. Verify the two actual UTC admission points and their unchanged-state assertions (AC-02, AC-06).
      Evidence: Five new failures reproduced missing activation generation checks, uncertain mutation recovery and the wrong JSON-shape status. The publication fixtures check both admission points, equivalent UTC offsets and mismatch refusals without altering the report or receipts.
- [x] T25 `plugins/vh-adlc/scripts/workstream/hub-store.ts`, `plugins/vh-adlc/scripts/workstream/hub-server.ts`, `plugins/vh-adlc/scripts/workstream/hub-publisher.ts` and `plugins/vh-adlc/scripts/workstream/README.md` - Implement fenced activation, read-only recovery and structural and timestamp checks. T24 passes (AC-02, AC-06).
      Evidence: The store, server and owner CLI suites passed 22 checks and strict TypeScript passed. Activation requires its confirmed generation. Earlier hubs still support withdrawal of the exact confirmed grant. Missing mutation receipts are reported as unconfirmed and the read-only status command shows the current pairing.
- [x] T26 `tests/vh-adlc/workstream/hub-install.test.ts` and `tests/vh-adlc/workstream/verify.ts` - Prove that the installed payloads use distinct state directories even with the same store name and leave the inactive version's interrupted store untouched. Add failing current-store startup binding and receipt retention cases (AC-05, AC-08).
      Evidence: Four store and installation cases failed before the new schema, required store name and repository binding. The SQLite fixture records a hot journal and compares recovered grant, report, binding and receipt rows with a recovery-only control.
- [x] T27 `plugins/vh-adlc/scripts/workstream/cli.ts`, `plugins/vh-adlc/scripts/workstream/hub-store.ts`, `plugins/vh-adlc/scripts/workstream/hub-server.ts` and `plugins/vh-adlc/scripts/workstream/README.md` - Add the versioned state path, enforce the schema 2 binding and document fresh HTTPS setup in that directory. T26 passes and the preceding payload still opens its original store (AC-05, AC-08).
      Evidence: The installation, server and store suites passed 18 tests and strict TypeScript passed. Each version reopened its original receipt, the current hub used the selected store's own issuer, and the inactive files stayed byte-identical in the recovery fixtures.


- [x] T28 `plugins/vh-adlc/scripts/workstream`, `tests/vh-adlc/workstream` - Link PR, issue and commit references in queue text and history. Show GitHub status icons from recorded facts. Hide archived sessions from the ordinary queue and show them under **Archived** (AC-01).
      Evidence: The installed Mac verifier at `6928a0ce` passed 163 tests and the trusted Chromium desktop and Firefox phone journeys. The Mac ledger preview showed 12 ordinary sessions and five archived sessions. It used 69 observed GitHub states and linked PR #181, the merge directive for PR #249 and commit `28d38c1e`.
- [x] T29 `plugins/vh-adlc/scripts/workstream`, `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/workstream` - Feed verified GitHub observations and the Mac ledger through the supported protected preparation route. Check the publication capability and verify the resulting dashboard (AC-09).
      Evidence: At `0c24ba9e`, all 166 tests and the installed Chromium desktop and Firefox phone journeys passed. Both browsers displayed the supplied observation where the ledger gave a different state. **Needs you** kept the current question from an archived session. A disposable Mac rehearsal carried the real ledger and 69 GitHub observations through the protected exchange, verified the owner copy byte-for-byte, and published it over the owner Unix socket after confirmation in a test terminal.

- [x] T30 `plugins/vh-adlc/scripts/workstream`, `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/workstream` - Bind prepared GitHub observations to the destination repository, reject conflicting typed facts and retain distinct choice reply channels through rendering. Require the current hub capability before previewing either new field (AC-03, AC-09).

      Evidence: `ffa443b2` passed 171 local checks and both browser journeys. The live Mac ledger and its 69 observations passed exact owner copy and socket publication. R-37 found a remaining gap in plain Markdown, addressed in T31.

- [x] T31 `plugins/vh-adlc/scripts/workstream/{markdown-ledger,decision-choices,dashboard,hub-transfer}.ts`, `tests/vh-adlc/workstream/{hub-report.test.ts,hub-prepare.test.ts,hub-cli.test.ts,verify.ts,fixtures/hub-browser.mjs,fixtures/private-hub.mjs}` - Bind plain Markdown to its ledger repository, handle older reports and choice destinations, and verify archive counts, focus and interrupted owner copy (AC-01, AC-02, AC-03, AC-09).

      Evidence: `32f78b86` passed 75 installed dashboard checks and both browser journeys. Twelve prototype ledger checks passed separately. The installed predecessor at `391f7414` preserved the replacement grant when the current CLI at `283b1369` confirmed an older withdrawal. The disposable preview published 69 checked states from the Mac ledger through the private exchange.

- [x] T32 `plugins/vh-adlc/scripts/workstream/{ledger,markdown-ledger,reader,dashboard,cli,hub-transfer}.ts`, `plugins/vh-adlc/scripts/workstream/launch.sh` and `tests/vh-adlc/workstream` - Keep the existing Markdown reader safe when exact choice destinations differ, pin the selected copy digest, and verify related ledger and installed package behavior (AC-02, AC-03, AC-05, AC-09).

      Evidence: `d3ac98ec` passed 78 installed dashboard checks and both browser journeys. The reader refused mixed and unnamed destinations, and the checksum retry left the final path untouched when both source files changed before copying.

- [x] T33 `plugins/vh-adlc/scripts/workstream/{ledger,markdown-ledger,dashboard}.ts`, `tests/vh-adlc/workstream/{reader.test.ts,hub-report.test.ts,fixtures/hub-browser.mjs,verify.ts}` - Compare exact legacy chat labels, preserve explicit GitHub target scope, and check the installed Mac dashboard again (AC-03, AC-09).

      Evidence: `7fc0b5ae` passed all 79 installed dashboard tests and both browser journeys. The exact-label regression refused a lookalike without calling the sender. The dashboard rendered the foreign target as text and the recorded Source state as an icon. A signalled type check correctly made the verifier fail. The disposable preview checked the owner copy against its selected digest before publishing the latest real-ledger snapshot. In a disposable installer rehearsal from a sealed, interrupted staging state, the previous package remained selected. Retrying selected the sealed revision, left the abandoned stage intact and allowed rollback. After R-40, `b6096e62` passed all 79 tests and both browser journeys. A separate read-only Chromium check showed the recorded channel, indented authorization and exact replies. The browser test kept a foreign PR and its revision as text.

- [x] T34 `tests/vh-adlc/workstream/{hub-report.test.ts,fixtures/hub-browser.mjs,fixtures/private-hub.mjs}` - Reproduce the dated false merge, missing status on a linked State assertion, and missing commit link in a merge directive (AC-01, AC-09).
      Evidence: The focused preparer tests failed on the retained merge and the unknown linked state. Chromium reproduced the missing link for the all-letter revision `deadbeef`.
- [x] T35 `plugins/vh-adlc/scripts/workstream/{markdown-ledger,dashboard}.ts` - Apply the explicit dated correction and preserve exact issue, pull request and revision links (AC-01, AC-09).
      Evidence: The focused regressions passed. At `4b3c2753`, all 81 installed Mac dashboard tests and the Chromium desktop and Firefox phone journeys passed. Native and physical sleep rehearsals remain open.

- [x] T36 `tests/vh-adlc/workstream/{hub-report.test.ts,fixtures/hub-browser.mjs}` - Reproduce both ledger variants in R-42 and the missing commit link in a pull request merge directive (AC-01, AC-09).
      Evidence: The focused tests failed on the actor-first correction and explicit delivery followed by an open status. The Chromium fixture reproduced the missing link in `Merge PR #164 at deadbeef`.
- [x] T37 `plugins/vh-adlc/scripts/workstream/{markdown-ledger,dashboard}.ts` and `tests/vh-adlc/workstream/fixtures/hub-browser.mjs` - Keep delivery and merge evidence distinct, handle the actor-first correction and link the revision in both forms of merge directive (AC-01, AC-09).
      Evidence: At `843a8b33`, all 81 installed Mac dashboard tests and the Chromium desktop and Firefox phone journeys passed. The browser verifier used a separate tab for each retired HTTPS navigation probe and still required each navigation to fail.

- [x] T38 `tests/vh-adlc/workstream/{hub-report.test.ts,fixtures/hub-browser.mjs,fixtures/private-hub.mjs}` - Reproduce the missing PR-first delivery, dated open correction, choice channel and backticked revision from R-43 (AC-01, AC-03, AC-09).
      Evidence: The preparer reproduced the missing delivery and dropped destination. The Chromium fixture failed with no link for the backticked revision in Next step.
- [x] T39 `plugins/vh-adlc/scripts/workstream/{markdown-ledger,dashboard}.ts` - Preserve the delivery and exact choice channel, apply the correction and render the explicit revision link (AC-01, AC-03, AC-09).
      Evidence: At `ff382a39`, all 82 installed Mac dashboard tests and the Chromium desktop and Firefox phone journeys passed. The focused case retained an independent delivery after retracting its merge. The browser linked a backticked revision and left an unmarked all-letter word as text.

- [x] T40 `tests/vh-adlc/workstream/hub-report.test.ts` - Reproduce all three R-44 parser findings (AC-01, AC-03, AC-09).
      Evidence: The preparer reproduced two retained merges after later correction clauses, a missing quoted reply and a false local merge from foreign PR evidence. The corrected test also verifies the exact reply in the legacy reader.
- [x] T41 `plugins/vh-adlc/scripts/workstream/{decision-choices,markdown-ledger}.ts` - Apply scoped retractions across clauses, preserve quoted reply bytes and bind PR evidence to its destination (AC-01, AC-03, AC-09).
      Evidence: At `1b127010`, all 85 installed Mac dashboard tests and the Chromium desktop and Firefox phone journeys passed. Both Markdown readers kept the exact replies and their channels. The preparer retained independent delivery and ignored the foreign merge.

## Open Questions

None.

## Deferred

- D-01: Enroll and verify a second device over private HTTPS, with Claude Code, Codex, an extensible adapter contract and scoped automatic publishing. From: owner cut on 2026-11-30. Verdict: pending.
- D-02: Deliver replies from the dashboard with exact route binding, durable receipts and crash-safe dispatch. From: owner cut on 2026-11-30. Verdict: pending.
- D-03: Make the hub authoritative for private scheduling, answer history, import, writer handoff and recovery. From: owner cut on 2026-11-30. Verdict: pending.
- D-04: Add a CI or release automation decision for browser verification when delivery resumes. From: owner cut on 2026-11-30. Verdict: pending.
- D-05: Add in-place migration of existing dashboard stores, with preservation and recovery proofs. From: owner cut on 2026-11-30. Verdict: pending.
- D-06: Add automatic disposal of completed report bundles and abandoned staging, with proof that only the approved selection can be removed. From: owner cut on 2026-11-30. Verdict: pending.
- D-07: Support pairing and unpairing across dashboard CLI and hub versions with the same stale-confirmation guarantees. From: owner cut on 2026-12-01. Verdict: pending.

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
| 2026-11-30 | R-14 | spec | `745cb90a140693cbbafd35a1a3bcd6ecee645dfc` | gpt-6.2-sol | procedural | 4 blocking, 11 should-fix, 0 nit |
| 2026-11-30 | R-15 | spec | `24211057013e97130de33415385aecfc75d0d5e0` | gpt-6.2-sol | procedural | 1 blocking, 12 should-fix, 0 nit |
| 2026-11-30 | R-16 | spec | `ef1938edfaf354a38b457c14ff0d1de28bcab536` | gpt-6.2-sol | procedural | 2 blocking, 10 should-fix, 0 nit |
| 2026-11-30 | R-17 | spec | `315a4efe5e8fc77ba5bfbbdb2690c8483c19279a` | gpt-6.2-sol | procedural | 1 blocking, 10 should-fix, 1 nit |
| 2026-11-30 | R-18 | spec | `d19ec56604b76e47a79662fb12d7223c41403c3b` | gpt-6.2-sol | procedural | 1 blocking, 12 should-fix, 1 nit |
| 2026-11-30 | R-19 | spec | `dbf9a906bbe9e633e50404ac663af85d02eab7bd` | gpt-6.2-sol | procedural | 1 blocking, 9 should-fix, 2 nit |
| 2026-11-30 | R-20 | spec | `8a256bad8414298ff621784bd57530c38f105d7b` | gpt-6.2-sol | procedural | 1 blocking, 8 should-fix, 1 nit |
| 2026-11-30 | R-21 | spec | `bded90d62b620886b38b929a61184c346ee1f97d` | gpt-6.2-sol | procedural | 0 blocking, 7 should-fix, 1 nit |
| 2026-11-30 | R-21 | spec | `bded90d62b620886b38b929a61184c346ee1f97d` | n/a | n/a | accepted by owner |
| 2026-11-30 | R-22 | spec | `a6886b6f538ca377956f51431f9a48ac3bf754d3` | gpt-6.2-sol | procedural | 1 blocking, 18 should-fix, 3 nits |
| 2026-11-30 | R-23 | spec | `3829b643b62cc2a4dee38dfade3f0473d8720274` | gpt-6.2-sol | procedural | 1 blocking, 13 should-fix, 2 nits |
| 2026-11-30 | R-24 | spec | `c7367b4abb439a8658e09f404a9be3ef1d4296af` | gpt-6.2-sol | procedural | 2 blocking, 11 should-fix, 0 nits |
| 2026-11-30 | R-25 | spec | `e8982b8344703d0138d39be8326f88f523f58a7e` | gpt-6.2-sol | procedural | 2 blocking, 7 should-fix, 1 nit |
| 2026-11-30 | R-26 | spec | `d9e20f6fe16f10a739b98c45cee3120be692fda3` | gpt-6.2-sol | procedural | 1 blocking, 8 should-fix, 1 nit |
| 2026-11-30 | R-27 | spec | `410f8b7b4d11fc0cdcc8d9bbeea73fbec03e629b` | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix, 1 nit |
| 2026-12-01 | R-28 | spec | `6f7da77aab1ee3d420447fcd16a751f35b404308` | gpt-6.2-sol | procedural | 3 blocking, 4 should-fix, 0 nits |
| 2026-12-01 | R-29 | spec | `74f84065cf9e692cf2b92bbbfcbc0b688a0e0922` | gpt-6.2-sol | procedural | 1 blocking, 6 should-fix, 0 nits |
| 2026-12-01 | R-30 | spec | `1320e7245991e18200b9db837e7d5b3a16288aea` | gpt-6.2-sol | procedural | 1 blocking, 4 should-fix, 0 nits |
| 2026-12-01 | R-31 | spec | `37c33dc7f8825bd7593adc825c30b54fbf5499fa` | gpt-6.2-sol | procedural | 0 blocking, 2 should-fix, 1 nit |
| 2026-12-01 | R-31 | spec | `37c33dc7f8825bd7593adc825c30b54fbf5499fa` | n/a | n/a | accepted by owner |
| 2026-12-01 | R-32 | implementation | `9bf03f2cfcedc989c2022fb864f77d5a93a62094` | gpt-6.2-sol | procedural | 1 met, 4 not met, 2 not verified |
| 2026-12-01 | R-33 | implementation | `eee113cedd074e30746c1c88edd3aa31b35685c0` | gpt-6.2-sol | procedural | 1 met, 3 not met, 3 not verified |
| 2026-12-01 | R-34 | implementation | `ba1e6d261820ebdf78751d9afc2617293ba8932c` | gpt-6.2-sol | procedural | 3 met, 2 not met, 2 not verified |
| 2026-12-01 | R-35 | implementation | `5878dcb6c8ed524d81e9f037ffc67c5f9eb393d3` | gpt-6.2-sol | procedural | 2 met, 2 not met, 3 not verified |
| 2026-12-01 | R-36 | implementation | `14cf9ebb3c839dcefea98630d54c3aaa02831e68` | gpt-6.2-sol | procedural | 2 met, 2 not met, 3 not verified |
| 2026-12-01 | R-37 | spec | `ffa443b273bd4e72288db3626578a1f3725c23e2` | gpt-6.2-sol | procedural | 1 blocking, 11 should-fix, 1 nit |
| 2026-12-01 | R-38 | spec | `283b136937b253be63a9fb41ca62b043f1df2ec0` | gpt-6.2-sol | procedural | 1 blocking, 12 should-fix, 0 nit |
| 2026-12-01 | R-39 | spec | `14433391bfb3ed0ee9730026d1f4478ad7e647d4` | gpt-6.2-sol | procedural | 3 blocking, 11 should-fix, 0 nit |
| 2026-12-01 | R-40 | spec | `1978ad9e8aed1de6e0bf51a30237eac99b8cdfb6` | gpt-6.2-sol | procedural | 0 blocking, 12 should-fix, 1 nit |
| 2026-12-01 | R-40 | spec | `1978ad9e8aed1de6e0bf51a30237eac99b8cdfb6` | n/a | n/a | accepted by owner |
| 2026-12-01 | R-41 | implementation | `9fbd3410eb54039624f58f719368830186a8fad1` | gpt-6.2-sol | procedural | 3 met, 2 not met, 3 not verified |
| 2026-12-01 | R-42 | implementation | `542d6d059ffd8209c0bf4bf9986fbd171a39aa03` | gpt-6.2-sol | procedural | 4 met, 2 not met, 2 not verified |
| 2026-12-01 | R-43 | implementation | `49d02c58676e9d46cd17025f539530fd1910811d` | gpt-6.2-sol | procedural | 2 met, 3 not met, 3 not verified |
| 2026-12-01 | R-44 | implementation | `6ed4b65ee0444105dfe7dcfc683fa62e5b9bcd9f` | gpt-6.2-sol | procedural | 3 met, 3 not met, 2 not verified |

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

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (Browser and owner API, Preparation and publishing), AC-02 and AC-06, Test Plan AC-02 and AC-06
EVIDENCE: The revision replaces the publisher capability with shared administrator authentication but retains Scope's claim that only the trusted publisher can submit a report. The API checks the administrator credential and grant. The confirmation happens entirely in the CLI. The hub has no way to distinguish a confirmed CLI submission from another request carrying the same administrator authority. `docs/specs/workstream-gui.md:29-40,65,75,135-150,165-173,197-200`.
PROPOSAL: State that the administrator credential authorizes publication under the active grant and that the installed CLI enforces preview and confirmation for its operator. If the owner requires the hub itself to enforce confirmation, resolve that authority requirement before accepting the design.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation), AC-05, Test Plan AC-05 and installed-candidate procedure
EVIDENCE: The revision protects the installed payload and its ancestors. Neither the installation rule nor the proof establishes who controls the source supplying that payload during installation or update. Copying an untrusted local marketplace payload into an owner-only directory can pass the installed-file checks, then execute that payload under the account that holds the keys and credentials. Both marketplace entries use local paths. `docs/specs/workstream-gui.md:35-39,89-108,278,290,294-300`; `.agents/plugins/marketplace.json:18-21`; `.claude-plugin/marketplace.json:18-19`.
PROPOSAL: Define the owner-trusted source for production installation and updates, including how local marketplace sources are admitted. Check that the untrusted account cannot substitute the source or change what the owner launcher executes during an update.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-03 and AC-08, Test Plan AC-03 and AC-08
EVIDENCE: The revised report schema requires unique in-view IDs but gives the hub no way to distinguish a stable source identity from a generated display ID. The Mac adapter hashes question text and derives its session ID from the work item's name. Repeating the text or replacing the session behind the same work item can preserve both apparent selectors even though the original approval does not cover the new decision or session. The revised proof uses per-view questions but does not check this behavior against the actual Mac format. `docs/specs/workstream-gui.md:23-27,176-195,254-269,288`; `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:18-19,80-83,104-123`.
PROPOSAL: Define how the report distinguishes explicit, unambiguous source identity from display IDs and how it detects a replaced session. Require confirmation whenever either identity cannot be established, and exercise the real Mac format, a replaced session and a missing intervening decision.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (Browser and owner API), AC-05, Test Plan AC-05
EVIDENCE: The revised proof requires two genuine hub starts on the same port. The production startup contract always asks the OS to assign the port, and the proof supplies no supported way to select the previous port. A conforming candidate can choose different ports on every observed restart. `docs/specs/workstream-gui.md:35-36,117-126,278,290`.
PROPOSAL: Check that genuine hub starts produce different hostnames regardless of their assigned ports. Test the retired URL separately by binding each substitute listener to the first hub's released port.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (Browser and owner API, Preparation and publishing), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04 and AC-08
EVIDENCE: The revision puts preparation and publication on opposite sides of the OS-account boundary. The opt-in record contains only the workstream and enabled flag, while the report must also carry the workspace and the owner-chosen source label exactly as the hub expects. Preparation emits a `prepared` envelope containing `report`, whereas publication takes the report itself. The proof names both commands without specifying how a real orchestrator obtains the public binding values or how the owner transfers and extracts the prepared bytes. `docs/specs/workstream-gui.md:29-39,144-172,176-180,210-218,287,289,292`.
PROPOSAL: Specify the nonsecret inputs that let preparation produce the accepted binding and document one owner-mediated transfer from harness output to publisher stdin. Run both orchestration entry points through that transfer under the separate UIDs, including an owner-disabled direct invocation.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The revision drops the two-hour default without stating whether the owner must supply an interval. It bounds expiry by a hub check before confirmation, but leaves the inputs and deadline calculation for that check unspecified. A clock step during the confirmation prompt is distinct from the test's clock step after expiry. `docs/specs/workstream-gui.md:35-40,144-150,165-172,202-208,235-240,264-268,287`.
PROPOSAL: State the default or require an explicit finite interval. Define the age and deadline captured before confirmation, how prompt time consumes that window, and the outcome if the report expires while the owner is reviewing it. Test a backward clock step during confirmation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context (Owner summary, Product feature list increment 1), Design (Preparation and publishing, Dashboard and native links), AC-01, AC-02, AC-03 and AC-08, Test Plan AC-02 and AC-08
EVIDENCE: The revised publisher reads the current base revision after it receives a previously prepared report. A report observed before the currently displayed one can therefore get a fresh base revision and replace the newer view while both are within the age limit. The stale-revision test exercises two submissions against one base and leaves this ordinary sequential case open. `docs/specs/workstream-gui.md:5,23-32,65,165-184,197-208,274-276,287,292`.
PROPOSAL: Define what the owner publisher does when the selected report predates the current observation. Check two separately prepared reports submitted in reverse observation order, with a freshly read base revision for each.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: An exact publish replay carries the base revision the original commit already advanced. A pairing retry can likewise carry the version that a subsequent disable advanced. The revised transaction rules promise original receipts and also reject stale versions, without saying which check takes precedence. Receipt lookup after a lost response and rejection of changed request IDs can both pass while exact retries fail. `docs/specs/workstream-gui.md:197-200,214-224,254-262,287-288,291-292`.
PROPOSAL: After current authorization and binding checks, resolve an exact committed replay before rejecting a stale mutation revision or version. Test original receipt equality and unchanged state after a later publication and after a pairing disable.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The revised expiry rule says that once a report is stale it cannot become fresh again. The glossary also calls a retained report stale after a failed refresh, even if its grant and age remain valid. The text leaves two outcomes for a successful read of the same revision after a brief outage, and it does not say when a retained tab must disable its links between reads. `docs/specs/workstream-gui.md:149-150,202-208,228-242,264-268,287,292`.
PROPOSAL: Distinguish a failed read that can recover on the same revision from permanent ineligibility caused by age or a retired grant. Define when an open or resumed tab disables links, and test same-revision recovery before expiry and continued refusal after expiry.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Product feature list increment 1), Design (Browser and owner API, Dashboard and native links), AC-03, AC-05, AC-06 and AC-08, Test Plan AC-03, AC-05, AC-06 and AC-08
EVIDENCE: The revised design requires the owner to open the link and the hub to check the current pairing before redirecting. It specifies `no-store` for workstream data but leaves native redirect responses and speculative browser navigation implicit. The wrong-selector and withdrawal checks can pass without ever repeating a previously successful navigation through the browser's normal cache. `docs/specs/workstream-gui.md:23-27,65,129-133,228-242,264-269,288,290-292`.
PROPOSAL: Apply the no-store policy explicitly to native redirect responses and ensure the dashboard does not request or prefetch those routes before activation. In a real browser, open a working link, disable or replace its pairing, then follow that same link again and verify that no provider navigation occurs.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Product feature list increment 1), Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision makes a completed delivery, date and evidence reference properties of the prepared report. The cited snapshot permits `built` outcomes with optional evidence. The existing Markdown adapter searches both owner decisions and reports for merge wording and constructs a repository PR link after stripping link destinations. One already-classified PR and one scheduling row do not show that the producer preserves the recorded evidence or keeps unchecked claims, completed sessions and decisions out of deliveries. `docs/specs/workstream-gui.md:176-187,274,286,292`; `plugins/vh-adlc/scripts/workstream/ledger.ts:20-27,131-153`; `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:7-15,128-147`.
PROPOSAL: Define how preparation represents a recorded delivery and its evidence separately from other outcomes. Use representative status input with two deliveries in reverse date order, a completed session, a scheduling decision and an unchecked claim, and assert the resulting delivery list and evidence links.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, Product feature list increment 1), Scope, Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revised design replaces the view on every publish, promises retained decision history, and says a replacement store cannot recover absent source history. The tests seed history once and rebuild from a report that includes it. They leave open what a routine publication does when it omits a previously displayed decision or delivery, and what an installed upgrade or rollback does with the retained store. `docs/specs/workstream-gui.md:39-45,65,74-76,176-187,197-200,220-224,286-287,292-300`.
PROPOSAL: State whether publication retains prior history or displays only the history included in the approved report. Check omission on a routine refresh and document how to return to the existing reader without modifying the hub store or ledger.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-02, AC-04, AC-06 and AC-08, Test Plan AC-02, AC-04, AC-06 and AC-08
EVIDENCE: The revised stdout contract declares a stable `status` but does not give the literal value for an uncertain publication, specify whether a post-submission refusal carries both IDs, or distinguish authorized receipt absence from a wrong-store `404` in the CLI contract. The named timestamp and reason fields are also left open. A test that parses JSON and checks exit codes can accept incompatible records. `docs/specs/workstream-gui.md:138-141,197-224,287,291-292`; `conventions/terminal-output.md:53-67`.
PROPOSAL: Give every version 1 outcome its literal status and required fields. Assert exact record sequences and exit codes for refusal before submission, refusal after submission, an uncertain result, an absent authorized receipt and a wrong-store lookup.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, AC-01 and AC-03, Test Plan AC-01, AC-03 and installed-candidate procedure
EVIDENCE: The revision removes the named Playwright verification and the concrete viewport dimensions. The proposed captures and one live chat rehearsal can be completed manually. The pinned frontend standard requires automated Playwright journeys, repeatable owned seed data, a recorded viewport matrix and an aggregate verification command. The existing workstream README already names a Playwright journey for the prototype. `docs/specs/workstream-gui.md:42-45,78,286,288,294-300`; `conventions/frontend-testing.md:12-39,57-116`; `plugins/vh-adlc/scripts/workstream/README.md:98-120`.
PROPOSAL: Name the local Playwright journeys and their viewport matrix, and make the aggregate command run the fixture, language checks, production build and automated scenarios. Keep the real Claude rehearsal and browser zoom check as separate manual evidence.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Background), Sources
EVIDENCE: The revised Background identifies one blocked choice and gives no measured frequency, but drops the consequence that work waits for the owner's answer. It does not say whether the delay clears on its own. It also recasts the earlier owner report about other devices as a current fact. The cited ledger shows the Cookie wait choices and a past Fedora orchestrator that went offline, without establishing current Claude sessions on other devices. `docs/specs/workstream-gui.md:23-27,47-59`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: State which work waited, what had to happen for it to resume and what is known about the frequency. Attribute the other-device observation to the owner or cite evidence for the current claim.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-03, Test Plan AC-03
EVIDENCE: The revision separates display IDs from durable IDs, but it does not define how the hub establishes that the two durable IDs came from an authenticated source or that the native ID names the owner-verified Claude URL. The report crosses from a separate account as ordinary JSON. The administrator authenticates publication, and the proof accepts unchanged explicit ID values. A later report can assert the previous values and inherit approval for a different decision or session. The Owner summary also describes a single stable source ID as sufficient. `docs/specs/workstream-gui.md:23-27,66,75,163-184,205-213,278-298,314,326`.
PROPOSAL: Require fresh pairing for each publication in the Mac milestone unless the hub can independently establish both identities and their binding to the confirmed destination. If carry-forward remains in scope, verify that copied or mismatched identities leave the question readable with no active chat link.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revision calls two hours the grant's default expiry interval, then measures it from each report's observation time. One implementation can expire administrator publishing authority two hours after activation. Another can leave the grant active until withdrawal or restart and apply two hours to each report. The tests do not distinguish these outcomes for a recent report submitted under an older grant. The Owner summary omits the default. `docs/specs/workstream-gui.md:35-40,76,150-159,220-238,258-276,313-318,325,329-330`.
PROPOSAL: State what expires, when each clock starts and how the owner renews it. Put the default in the Owner summary and check a recent report submitted after the original two-hour interval.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revision starts a monotonic deadline before the CLI confirmation and requires refusal if the report expires before commit. It also permits an authenticated API submission without a prompt. It does not say how the hub obtains and enforces the CLI deadline, or when it establishes the deadline for a direct submission. A CLI can pass the prompt clock test while the hub starts a new age window on receipt or commits after expiry while waiting for the write transaction. `docs/specs/workstream-gui.md:76,150-159,177-184,220-238,300-306,313-317,325-326,329`.
PROPOSAL: Define the hub's authoritative deadline for each publication path and check it at commit. Test a submission that waits through its deadline after confirmation and require the view and receipts to stay unchanged.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-02, AC-04 and AC-08, Test Plan AC-02, AC-04, AC-08 and the installed-candidate procedure
EVIDENCE: The revision tells the owner to copy the report from preparation stdout. The routine command runs in the orchestrator's account, and the publisher accepts up to 1 MiB. Claude Code can return only a preview of large shell output, and the existing status procedure tells the orchestrator to stay quiet when nothing material changed. A small report transferred between test terminals can pass without showing how the owner obtains the complete output during ordinary orchestration. `docs/specs/workstream-gui.md:29-39,66,76,163-186,240-248,313-318,325,327,330-342`. `plugins/vh-adlc/references/orchestrate.md:119-125`. [Claude Code shell output limits](https://code.claude.com/docs/en/env-vars).
PROPOSAL: Specify how the owner obtains the full report artifact from each orchestration entry point across the two accounts. Rehearse the documented transfer with a report larger than the shell tool's inline output limit and compare the payload bytes at both ends.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation), AC-05, Test Plan AC-05 and the installed-candidate procedure
EVIDENCE: The revised install rule selects and verifies a trusted revision, but leaves activation undefined if a trusted update is interrupted or overlaps startup. The copy can change the installed tree after the launcher checks it and before it loads another module or asset. The proof checks a denied substitution by the other account, which can pass even if a normal owner update leaves a mixed installation. `docs/specs/workstream-gui.md:35-39,90-114,316,328,332-342`. `conventions/testing.md:67-69`.
PROPOSAL: Define when a verified revision becomes active and keep each launch on that revision. Rehearse an interrupted update and a launch during activation, with a pass condition that the hub uses one complete verified revision or refuses startup.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The revision fixes the order of replay checks, but the lookup contract still takes only `storeId` and `eventId` while retaining receipts across grants. It leaves event ID uniqueness across grants unstated. The pairing rule similarly leaves the mutation operation and target out of the definition of an exact request. The proof names a replay after a newer publication and a retry after disable, but it does not require the publication replay to return the original receipt and leave the newer view unchanged. `docs/specs/workstream-gui.md:150-159,220-228,240-254,288-298,313-318,325-326,329-330`.
PROPOSAL: Define receipt keys and exactly which request fields identify a replay, including the pairing operation and target. Assert original receipt equality and unchanged state after a later publication, and check ID reuse across grants and across different pairing operations.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revised proof asks for exact JSON records, but the table still leaves the names of the timestamp and reason fields open and does not specify which receipt result represents a wrong store. Both an authorized miss and a wrong-store lookup can produce an HTTP `404`. The CLI therefore has no stated rule that keeps an unauthorized or misdirected lookup from appearing as `not_found`. `docs/specs/workstream-gui.md:141-146,225-231,240-254,313-318,325,329-330`. `conventions/terminal-output.md:64-67`.
PROPOSAL: Specify the required field names and reason codes for each version 1 outcome. Require an authorized miss to return `not_found` with exit 4 and specify the distinct refusal record and exit for a wrong store.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-06 and AC-08, Test Plan AC-06 and AC-08
EVIDENCE: AC-06 forbids a read crossing a grant boundary. AC-08 requires the new administrator to retrieve the original receipt after restart, when the old grant is retired. The receipt design names the store and current administrator but does not state whether receipts belong to the store independently of the grant that authorized their write. The two criteria permit opposite results for the same lookup. `docs/specs/workstream-gui.md:141-159,220-225,244-254,317-318,329-330`.
PROPOSAL: State the access rule for historical receipts and align AC-06 with it. Verify the same-store receipt lookup after restart alongside refusal to replay that write under the retired grant.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The new refresh rule disables active links after a failed read, while the Stale glossary row names only chat links. The Fresh row can also describe the same report during a transient read failure because its grant and age still qualify. The tests can pass by checking the next poll and the redirect refusal while an open tab continues to label the report Fresh and offer its link after expiry. `docs/specs/workstream-gui.md:158-159,230-238,258-276,300-308,313-318,325-326,330`.
PROPOSAL: Make the state labels mutually exclusive throughout refresh failure and recovery, and say whether recorded GitHub evidence links remain active. Check visible state and link eligibility at expiry between polls, then check recovery of the same revision after a transient failure within its age limit.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision separates deliveries from decisions, but its proof can supply facts already classified as deliveries. The current Mac Markdown adapter scans both owner decisions and reports for merge wording and constructs a PR URL from the parsed number. The new proof does not require the Mac preparation path to distinguish a completed delivery from a decision that quotes merge wording or to preserve the evidence the status facts actually recorded. `docs/specs/workstream-gui.md:66,75,188-203,265-267,312,318,324,330`. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-147`.
PROPOSAL: Exercise the documented Mac preparation input with recorded deliveries, an unchecked merge claim and a scheduling decision that quotes delivery wording. Check which entries become deliveries and compare their timestamps and evidence references with the source records.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision requires the dashboard to show only history supplied in the latest approved report and to label unavailable history as incomplete. The report contract gives the dashboard no stated way to distinguish a partial history from a complete history with no entries. Seeding a gap for one report and checking that an omitted row disappears from another can pass without making that distinction. `docs/specs/workstream-gui.md:39-45,66,75,188-203,312,318,324,330`.
PROPOSAL: Define how preparation records known or incomplete history coverage and how the dashboard handles unknown coverage. Check the history label when an ordinary publication or a new-store rebuild supplies only part of the recorded history.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), AC-01, AC-03 and AC-05, Test Plan AC-01, AC-03, AC-05 and the installed-candidate procedure
EVIDENCE: The revision restores an aggregate command and names automated journeys, but AC-01 still gives browser widths without a width-by-height matrix or a mapping of journeys to browser projects. The aggregate procedure also does not expressly include the empty-state journey or the relevant unit and integration checks. The pinned standard requires those checks and the matrix, and the existing browser smoke already demonstrates how to record dimensions for both engines. `docs/specs/workstream-gui.md:42-45,324,326,328,332-342`. `conventions/frontend-testing.md:26-39,81-124`. `tests/vh-adlc/workstream/browser-smoke.mjs:39-51`.
PROPOSAL: Name or reference the owned viewport matrix and map the affected journeys and engine-sensitive checks to it. Include the empty-state journey and relevant unit and integration checks in the documented aggregate command.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context (Background), Sources
EVIDENCE: The revised Background says that choosing an option other than Narrow required the owner to locate the native chat and record the answer there. The cited issue establishes the open choice, the four options and the exact Narrow reply, but it does not identify a required native reply channel for the Cookie wait decision. The orchestration procedure assigns durable answer recording to the orchestrator in the work-item issue or ledger. `docs/specs/workstream-gui.md:47-60`. `plugins/vh-adlc/references/orchestrate.md:144-158`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179).
PROPOSAL: Attribute the native-chat step to the owner or cite the record that establishes it. Distinguish giving the answer from recording it in the durable ledger.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Runtime, trust and installation, Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05
EVIDENCE: The revision puts complete workstream reports in an exchange directory outside the protected hub state. It requires access for the harness and owner but sets no effective permission boundary for the directory or the report files. A transfer with reports readable by unrelated local accounts would pass the two-account proof and expose private workstream data. The SHA-256 check covers byte equality. `docs/specs/workstream-gui.md:30-42,69,78-80,110-119,170-181,333-336,345-348`.
PROPOSAL: Require the exchange directory and completed report files to permit access only to the designated accounts, and specify how the owner copies a bounded regular file into private input storage. Verify effective permissions with an unrelated UID as well as a successful transfer.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-06 and AC-08, Test Plan AC-06 and AC-08
EVIDENCE: Revised AC-06 says “Only the current grant authorizes writes.” Grant activation writes to the hub database, and AC-08 requires activation after a restart has retired the old grant. A blank store also needs its first grant before one exists to authorize that write. `docs/specs/workstream-gui.md:38-42,79,155-166,230-242,310-318,337-338,349-350`.
PROPOSAL: Limit the current-grant requirement in AC-06 to publication and pairing mutations. State that current administrator authority permits activation and withdrawal, and verify initial activation and activation after restart.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The revision requires the orchestrator to report a new path and digest for either preparation entry point. The cited procedure tells it to stay quiet on a routine status pass with no material change. The opt-in record also gives the harness no defined way to obtain the exchange path or owner-selected filename. The proof can pass on a changed status using paths supplied outside the documented procedure. `docs/specs/workstream-gui.md:30-34,69,79-80,170-185,333-335,345-347`. `plugins/vh-adlc/references/orchestrate.md:108-125`.
PROPOSAL: Define how the harness receives the exchange destination and how the owner discovers the path and digest during quiet routine passes. Include the manual transfer in the Owner summary and rehearse both entry points, including a routine pass with no material change.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-02, AC-05 and AC-06, Test Plan AC-02, AC-05 and AC-06
EVIDENCE: The revision names five reason values, but the record table leaves the `reason` key implicit and gives no mapping for an owner declining confirmation, a missing controlling terminal or a metadata timeout before submission. The CLI must emit a refusal for these paths, and distinct implementations could assign different stable values. `docs/specs/workstream-gui.md:146-153,244-274,333-337,345,348-349`. `conventions/terminal-output.md:59-84`.
PROPOSAL: Specify the required keys for each version 1 outcome and map each refusal path to its reason. Verify cancellation and pre-submission timeout alongside an indeterminate response after submission.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05, AC-08 and the installed-candidate procedure
EVIDENCE: The revision pins each process at launch and checks a launcher starting during activation. It leaves a running hub on the old directory while a newly launched CLI can select the new one. It gives no rule for retaining the old directory while that hub uses it, handling an incompatible CLI and hub, or reopening a populated store after rollback. The startup proof can pass with each process on a complete revision while these paths fail. `docs/specs/workstream-gui.md:36-46,88-108,146-166,336-338,348-364`. `conventions/testing.md:67-70`.
PROPOSAL: Define version directory retention and the compatibility or refusal rule for a newly launched CLI talking to a running hub. Rehearse activation with the hub already serving and verify that rollback either preserves the populated store or refuses before touching it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-02, AC-06 and AC-08, Test Plan AC-02, AC-06 and AC-08
EVIDENCE: The revision says a committed replay returns the original receipt and keys receipts by grant. AC-02 still only instructs the tester to exercise a replay and reuse an event ID on another grant. It gives no pass condition for receipt equality, preservation of the newer view and revision, or the two receipts staying independently retrievable. An implementation that rejects the replay or overwrites the first receipt could satisfy the stated steps. `docs/specs/workstream-gui.md:155-166,230-239,259-274,333,337-338,345,349-350`.
PROPOSAL: Require the exact replay to return the original receipt while leaving the newer view and revision unchanged. Publish the same event ID under two grants in one store and inspect both receipts by their original grant IDs.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revision sets a monotonic deadline when an attempt is issued, also allows wall time to shorten eligibility, and says expiry is permanent. It leaves open what preserves that earlier cutoff after a forward clock step followed by a correction, and whether a second attempt for the same observation can acquire a later deadline. The proof holds one approved attempt past its deadline and checks a backward step, which can pass while a newly issued attempt makes the same observation eligible again. `docs/specs/workstream-gui.md:38-42,155-166,240-257,278-294,320-325,333-337,345-346,349`.
PROPOSAL: Define the expiry state shared by attempt issuance, commit, view reads and redirect checks, including what resets it. Verify a forward step that causes expiry, then a backward correction, another read and a fresh attempt for the same observation.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The revision calls a retained report stale after a failed refresh. The Fresh glossary row still includes any loaded report whose grant and age qualify, which describes that same retained report. The new proof observes link disable between polls but can pass while the label still says Fresh. The separate instruction to observe “browser and redirect refusal after expiry” also leaves unclear whether the browser must retain the stale text. `docs/specs/workstream-gui.md:38-42,164-166,250-256,278-298,320-328,333-334,338,345-346,350`.
PROPOSAL: Make Fresh require a valid latest read and unexpired eligibility. Verify the visible label, retained text and link state together at refresh failure, same-revision recovery, expiry between polls and restart.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revision makes operation, target, expected pairing version and body part of the retry comparison. The new proof changes operation and target together, so it can pass with either comparison missing. AC-06 checks withdrawal racing publication and redirect, while the revised rule also requires pairing mutations to be ordered with withdrawal. `docs/specs/workstream-gui.md:146-166,300-326,334,337,346,349`.
PROPOSAL: Vary each retry field independently and assert the conflict, unchanged pairing and original receipt. Race a pending pairing mutation with withdrawal and verify that the withdrawn grant produces neither a mutation nor a new receipt.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revised AC-01 proof compares delivery timestamps and references with the prepared input. It can use facts already classified as deliveries and miss an error in the actual Mac preparation path. The current Markdown adapter scans decision notes and reports for merge wording and constructs a PR link from the parsed number. A scheduling decision quoting that wording can become a delivery before the proof's comparison begins. `docs/specs/workstream-gui.md:69,78,198-215,286-289,332,338,344,350`. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-147`.
PROPOSAL: Drive the Mac preparation path with recorded deliveries and a decision that quotes merge wording. Assert the resulting delivery membership, timestamps and evidence references against the original status facts.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision adds `historyCoverage` and a display rule for `partial` and `unknown`, but gives preparation no rule for when it can assert `complete`. The proof can inject `partial` and `unknown` into prepared reports while the real Mac path marks a truncated history complete. It also provides no complete-but-empty case to distinguish a known absence from an unknown one. `docs/specs/workstream-gui.md:30-34,41-46,69,78,198-215,278-298,332,338,344,350`.
PROPOSAL: Define coverage relative to the history scope the source can establish, and use `unknown` when the source provides no basis for a completeness claim. Verify preparation through display for known empty, known partial and unknown history, including a rebuild.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Test Plan AC-01, AC-03, AC-05 and the aggregate verification procedure
EVIDENCE: The revision supplies viewport dimensions and maps sign-in and link navigation to both engines. It leaves the populated and empty journeys, stale recovery and restart unmapped, and the capture checks do not say how the new states will be distinguished visually. The pinned standard requires a named journey and browser matrix and inspection of contrast and important transition states. `docs/specs/workstream-gui.md:44-47,344,346,348,352-364`. `conventions/frontend-testing.md:81-109,127-145,164-171`.
PROPOSAL: Map the remaining browser journeys to the documented projects and viewports. Require the capture review to verify readable state labels, disabled-link affordances and contrast during the changed transitions.

### R-17

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The new clock formula can extend a report's monotonic cutoff after the report expires. For a report observed at grant activation with a 120-minute age limit, a forward step gives effective time 110 at elapsed minute 10. An attempt then expires at elapsed minute 20. After a backward correction, at elapsed minute 21 the effective time is still 110, so a fresh attempt for the same observation gets a deadline of minute 31. The formula permits a write after the earlier cutoff even though the design says expiry is permanent within the grant. The new proof jumps directly past wall-clock expiry and misses this case. `docs/specs/workstream-gui.md:41-44,164-173,257-282,294-298,308-326,350-354,363-368,375-376,380`.
PROPOSAL: Define a shared observation cutoff that cannot move later under the same grant, and distinguish it from consumption of a one-use attempt. Test a forward step that shortens the remaining age, a backward correction and a new attempt after the shortened cutoff.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02, Test Plan AC-02 and AC-05
EVIDENCE: The revised transfer checks a digest and then copies bytes from a file the harness can still modify. A regular file with one link can change between those operations, even when both use the same open descriptor. Both proof rows can pass without checking that the finished private copy matches the selected digest after a concurrent change. The publisher's preview still applies to the private copy. `docs/specs/workstream-gui.md:30-34,182-209,363,375,378`.
PROPOSAL: Use the validated open source for a bounded copy and verify the digest of the finished private copy before making it available to the publisher. Exercise a source change during copying and require either a matching private copy or a refusal.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05
EVIDENCE: The revised handoff says the report becomes available only when complete and appears alongside its checksum. It gives the owner no readiness rule for the interval between those two files appearing, or for a prepare command that writes output and then fails. The happy-path discovery check can pass while a quiet pass leaves files that look ready or a retry obscures an earlier complete result. `docs/specs/workstream-gui.md:30-36,71,81-82,177-202,290,363-366,375,377-378`.
PROPOSAL: Define how the owner recognizes a successful report and its matching checksum during concurrent or interrupted preparation. Rehearse one interrupted pass and a retry through the documented discovery procedure.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing), AC-05 and AC-08, Test Plan AC-05, AC-08 and the installed-candidate procedure
EVIDENCE: The new upgrade proof accepts either successful CLI use or refusal without tying the outcome to the hub's actual schema. It likewise accepts reopening or refusal without tying the outcome to the store's disk schema. A candidate that always refuses a compatible mixed-version operation or a compatible rollback can pass, and the proof never exercises the old hub reading its installed assets after activation. `docs/specs/workstream-gui.md:38-44,90-115,164-173,301-304,366-368,378-394`. `conventions/testing.md:56-70`.
PROPOSAL: Require a successful operation against a serving hub with the supported API and refusal before mutation against an incompatible API. Verify that the old hub still serves its installed assets after activation, that compatible rollback preserves a populated store and that incompatible rollback leaves the store untouched.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-05, AC-06 and AC-08
EVIDENCE: The revised version 1 reason list covers cancellation and timeout but leaves no explicit mapping for refusal without a controlling terminal or for incompatible hub API versions. It also calls `conflict` the reason for a reused event or mutation ID even though exact reuse returns the original receipt. The tests can accept divergent machine output for these paths. `docs/specs/workstream-gui.md:103-107,153-159,247-256,284-304,340-348,375-380`. `conventions/terminal-output.md:59-84`.
PROPOSAL: Name the required `reason` field and map the remaining refusal paths, including missing terminal and incompatible API, to stable values. Restrict ID conflict to changed reuse and assert the resulting records and exit codes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The pairing retry comparison includes the expected pairing version, but the explicit 409 rule lists only operation, target and body. The new independent-variation proof requires unchanged state and receipt, which can pass if a version-only mismatch incorrectly returns the original success receipt. `docs/specs/workstream-gui.md:294-298,340-348,364,367,376,379`.
PROPOSAL: Include the expected version in the changed-request conflict rule. Require 409 for each independently changed field and require the original success receipt for the exact retry.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: The new pairing race pauses a mutation “before commit” and requires withdrawal to finish first. A correct implementation can hold the grant-ordering transaction at that point, so withdrawal waits and the mutation is entitled to win. The publish and redirect checks already name a pause before final authorization. `docs/specs/workstream-gui.md:42-44,164-173,247-256,340-354,364,367-368,376,379-380`.
PROPOSAL: Pause pairing before it acquires the ordering guard, observe withdrawal complete, then resume and assert no mutation or new receipt.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Browser and owner API, Dashboard and native links), AC-06 and AC-08, Test Plan AC-03, AC-06 and AC-08
EVIDENCE: Revised AC-06 explicitly assigns grant activation and withdrawal to the administrator. Its test tries wrong roles on view, publication, receipts and pairings, then exercises activation and withdrawal only with the right authority. A missing role or scope check on either grant endpoint can escape the proof. `docs/specs/workstream-gui.md:38-44,80-82,147-173,340-354,367-368,376,379-380`.
PROPOSAL: Include activation and withdrawal in the wrong-role and wrong-scope checks and require the current grant and link authorization to remain unchanged.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revised proof exercises known-empty, partial and unknown history, but the design still gives preparation no rule for choosing those values from actual status facts. The Mac Markdown adapter returns the outcomes it recognized and carries no evidence that the source history is complete. An empty outcomes array can therefore mean known empty or missing history. Fixtures with supplied coverage values can pass while routine preparation still labels missing history as complete. `docs/specs/workstream-gui.md:30-36,71,80-82,215-232,362,368,374,380`. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-170`.
PROPOSAL: Define what source evidence lets preparation label a stated history scope complete or partial, and use unknown when that evidence is absent. Assert the derived value through the actual Mac preparation path and the rebuilt dashboard.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-01, AC-02, AC-03 and AC-08
EVIDENCE: The revised proof checks Stale, retained text and disabled links together after expiry and restart, but it can use a tab that already has the report. AC-02 still asks for “browser and redirect refusal after expiry.” A hub can refuse the view as well as the redirect and pass those checks while a newly opened dashboard shows Unavailable, despite the design requiring old reports to remain readable. The design also leaves the browser without a stated source for the authoritative remaining lifetime it must enforce between polls. `docs/specs/workstream-gui.md:38-44,164-173,261-281,308-328,350-355,363-368,374-376,380`.
PROPOSAL: Specify what the view returns for a stale report and how it conveys the hub's remaining lifetime for between-poll expiry. Verify Stale with readable text in a newly opened authorized dashboard after expiry and restart, and verify redirect refusal separately.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Test Plan AC-01, AC-03, AC-05 and the aggregate verification procedure
EVIDENCE: The revision adds a contrast and disabled-link capture check, but the aggregate procedure still maps only sign-in and native navigation to both engines. The named stale recovery and restart journeys have no assigned browser project, and the new capture instruction does not identify which transitions to inspect. The pinned standard requires those assignments and capture review for important transitions. `docs/specs/workstream-gui.md:46-49,374,376,378,382-392`. `conventions/frontend-testing.md:81-109,127-130,164-171`.
PROPOSAL: Map each named journey to its browser project and viewport. Identify the stale, recovered and restarted transitions that need inspected captures.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02 and AC-03
EVIDENCE: The revised rows keep earlier instructions to replay after a newer publication, reuse an event ID across grants, rehearse both transfers, recover the same revision and vary pairing request IDs. Later sentences repeat those checks with clearer pass conditions. `docs/specs/workstream-gui.md:375-376`. `conventions/test-strategy.md:29-43`.
PROPOSAL: Keep one instruction per behavior with its strongest pass condition. Identify the browser-specific observation where a browser journey also covers behavior checked at the API.

### R-18

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The revised grant clock uses an unspecified monotonic clock. On macOS, a monotonic clock can stop during sleep. If a forward step leaves ten minutes of report eligibility, the wall clock is corrected backward, and the Mac sleeps for fifteen minutes, a clock that stops during sleep can still allow publication or native navigation after the cutoff. The revised AC-02 test advances the monotonic clock directly and would miss this. `docs/specs/workstream-gui.md:41-44,164-173,268-291,323-343,369-374,394-399`. [Apple documentation for the clock that stops during sleep](https://developer.apple.com/documentation/kernel/1462446-mach_absolute_time), [Apple documentation for the continuous clock](https://developer.apple.com/documentation/driverkit/mach_continuous_time)
PROPOSAL: Require the hub's observation clock and attempt deadlines to count elapsed time during system sleep. Test a forward step, a backward correction and a suspend across the shortened cutoff, then assert stale retained text, redirect refusal and no publication or receipt.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05, Open Questions
EVIDENCE: The revision adds creation and renaming of staging directories to both orchestration entry points. The existing orchestration instructions enumerate the permitted writes, and the authority table has no entry for the exchange. The spec names the owner's opt-in record and covers both references, but leaves the change to their permission rules implicit. `docs/specs/workstream-gui.md:9-11,30-36,71,81-82,177-205,394-397`. `plugins/vh-adlc/references/orchestrate.md:27-38` and `plugins/vh-adlc/references/authority.md:37`.
PROPOSAL: Raise an Open Question to confirm that the owner-controlled opt-in grants the orchestrator permission to create and finalize bundles within the named exchange root. Record the approved grant in both references and prove that disabled orchestration creates no bundle.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05
EVIDENCE: The revised handoff renames the staging directory “on success,” and `prepare` exits 0 for both `prepared` and `skipped`. If the owner disables preparation after orchestration checks the opt-in but before the CLI reads it, exit 0 alone permits a completed bundle containing `skipped`. The interruption and direct-disabled checks do not exercise that boundary. `docs/specs/workstream-gui.md:177-204,294-305,394-397`.
PROPOSAL: Finalize a bundle only after a successful exit with exactly one valid `prepared` record within the publisher's size limit and a complete checksum. Exercise a skip during orchestration and a failed preparation that already wrote stdout, and require neither to appear as a completed bundle.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05
EVIDENCE: The revised transfer validates the opened report and hashes the finished private copy. It gives the checksum no corresponding file or size checks and does not require the report byte limit to hold during copying. A report that grows after the initial size check can fill the destination before the digest is checked. An ordinary blocking open can also wait on a FIFO before the regular-file check. The new mutation proof can pass by eventually reporting a digest mismatch. `docs/specs/workstream-gui.md:183-209,312-313,394,397`. [Apple open manual](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man2/open.2.html)
PROPOSAL: Validate both files within the same opened, verified bundle, and capture the expected digest once. Require prompt refusal of unexpected file types and enforce byte limits during both reads. Test a growing report and a nonregular checksum as well as a changed digest.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list increment 1), Scope, Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revised coverage rule lets a report count as complete for a declared range, but the schema and display carry only `historyCoverage`. A complete report for yesterday and a complete report for the entire workstream can therefore give the owner the same impression of coverage, including after rebuild. The proof checks known-empty, partial and unknown history without comparing a complete narrow range with a complete workstream history. `docs/specs/workstream-gui.md:71,80,219-239,381,387,393,399`.
PROPOSAL: Carry and display the declared range when completeness applies to that range, or reserve the unqualified complete state for the whole workstream. Test a complete recent interval that omits an older delivery and verify what the dashboard tells the owner after rebuild.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The revision uses the effective grant clock for attempt issuance and commit while retaining “Reject future observation times.” After a forward jump and correction, the effective time can be well ahead of current UTC. An observation ahead of current UTC but behind the effective time passes one reading of the future-time rule and fails another. The future-input and clock-correction scenarios do not combine these conditions. `docs/specs/workstream-gui.md:264-291,323-343,394-395,399`.
PROPOSAL: Specify which clock validates a future observation and which clock limits age, and explain when the owner needs a new grant after a correction. Test an observation between the corrected wall time and the effective grant time.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: The record table requires a pre-submission refusal to emit only `refused`, while also requiring `attempt` to be flushed before submission. The revised reason list still leaves the sequence undefined if the socket becomes unavailable after the flush but before any request can be sent. The existing pre-submit timeout and lost-response checks do not pin down that interval. `docs/specs/workstream-gui.md:280-319,394`.
PROPOSAL: Define the record boundary at the flushed `attempt`. Specify the result when the CLI can establish that no write was sent, and reserve `unconfirmed` for an indeterminate outcome. Test loss of the socket immediately after the flush.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing), AC-02, AC-05 and AC-06, Test Plan AC-02, AC-05 and AC-06
EVIDENCE: The revised reason list assigns a wrong store to `scope_mismatch` and stale state to `conflict`. The publication rule also calls a noncurrent store stale and groups it with revision conflicts. Receipt lookup has an explicit machine reason, while a publish against a replaced store can receive either reason under the current wording. The new `terminal_required` and `unsupported_api` paths are exercised as refusals without asserting their machine records. `docs/specs/workstream-gui.md:103-107,153-159,254-263,294-319,394,397-399`.
PROPOSAL: Map wrong-store publication and lookup, stale grant or revision, missing terminal and API mismatch to exact reason values and record sequences. Assert those results with redirected stdout.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The revised AC-03 proof requires 409 when only the expected pairing version changes. The pairing design compares that version but lists only operation, target and body in its explicit changed-retry 409 rule. The new general `conflict` wording belongs to the machine-output contract for prepare, publish and receipt. `docs/specs/workstream-gui.md:294-313,359-367,395,398`.
PROPOSAL: Include the expected pairing version in the pairing endpoint's changed-retry 409 rule. Keep the byte-identical receipt condition for an exact retry.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03, AC-08 and the aggregate browser procedure
EVIDENCE: The new browser timer explicitly disables links, but does not say to change Fresh to Stale when the timer expires. AC-03 checks link disable between polls, then checks the stale label after a failed refresh or after expiry. This can pass while the visible dashboard still says Fresh at the between-poll cutoff. The plan also leaves open whether a delayed response whose conservative deadline has already passed can briefly enable links. `docs/specs/workstream-gui.md:41-44,268-291,323-345,394-409`.
PROPOSAL: Apply the same deadline to the freshness label and native-link affordance. In both browser projects, verify the label, retained text and disabled links together before the next poll, including when a successful response arrives after its conservative deadline.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06, AC-08 and the aggregate browser procedure
EVIDENCE: The revised AC-08 proof opens a new tab after expiry and again after restarting on the same store. It can reuse the expired report for both checks. That sequence passes if expiry works but restart fails to retire an otherwise fresh report and its pairing. `docs/specs/workstream-gui.md:41-44,164-173,287-291,323-343,383-387,395-409`.
PROPOSAL: Restart with a report that is still within its age limit and a link that worked immediately before shutdown. Verify that a newly authenticated tab reads stale retained text, the old route cannot redirect and the new administrator credential can retrieve the original receipt.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revision fixes the pairing race by pausing before the ordering guard. AC-06 still pauses publish and redirect “before final authorization.” A correct handler can hold the guard at that point, so withdrawal waits and the request is entitled to win. The redirect design explicitly allows a response authorized first to remain in transit. `docs/specs/workstream-gui.md:164-173,254-258,280-291,359-374,394-398`.
PROPOSAL: Pause the publish and redirect requests before each acquires its final ordering guard, observe withdrawal complete, then resume them. Require no commit, new receipt or redirect. State the expected outcome separately when the request wins the guard.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-05, AC-06 and AC-08
EVIDENCE: The revised upgrade proof uses a stable old hub for the compatible operation and a stable incompatible target for refusal. The design calls for a CLI schema check before mutation, but leaves undefined how the checked hub is tied to the receiving hub if a restart occurs between the check and the write. A CLI can pass both proofs while reusing compatibility information from a retired instance. `docs/specs/workstream-gui.md:95-115,128-131,147-173,280-292,359-367,394,397-399`.
PROPOSAL: Bind the compatibility check to the hub instance used for the mutation, or require the receiving hub to validate the request's protocol version before accessing mutable state. Test a hub replacement between compatibility discovery and a mutation.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02 and AC-03
EVIDENCE: AC-02 repeats replay after a newer publication and event ID reuse across grants. AC-03 repeats same-revision recovery and changed pairing request IDs. In each case a later instruction already gives the stronger pass condition. `docs/specs/workstream-gui.md:394-395`. `conventions/test-strategy.md:29-43`.
PROPOSAL: Keep one instruction per behavior with its strongest pass condition. Keep a separate browser check where it proves a visible state or navigation outcome the API cannot observe.

### R-19

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design (Preparation and publishing, publish record table and refusal reasons), AC-02, Test Plan AC-02
EVIDENCE: `docs/specs/workstream-gui.md:318` requires a single `refused` record for a refusal before submission and places the `attempt` flush before submission. The revision at lines 331–334 requires `attempt` followed by `refused` if the flush succeeds and the CLI proves it sent zero request bytes. The socket-loss proof at line 419 exercises a case with two incompatible record sequences.
PROPOSAL: Use the flushed `attempt` as the boundary throughout the contract. Assert the exact records, IDs, reasons and exits for refusal before the flush, proven zero bytes sent after the flush, and an uncertain result after possible send.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04, Open Questions
EVIDENCE: The revision at `docs/specs/workstream-gui.md:179` grants authority to create and finalize a bundle through the enabled preparation record. At line 195 the finalization rule checks output and exit status. If the owner disables preparation after valid output is produced and before the rename, the document leaves it open whether that bundle may become visible. The disabled, skipped and failed scenarios do not exercise that transition.
PROPOSAL: Decide when disabling preparation takes effect for an in-flight run. Document the cutoff in the preparation instructions and verify it by disabling preparation after valid output and before finalization.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The Owner summary at `docs/specs/workstream-gui.md:30` describes preparation and saving a bundle as routine behavior. The revised authority rule at line 179 makes those writes conditional on the owner installing an enabled record for the named exchange root. That condition is missing from the summary the owner uses to assess the feature.
PROPOSAL: State in the Owner summary that preparation starts disabled and that installing the opt-in authorizes the orchestrator to write bundles only in the named exchange root.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision at `docs/specs/workstream-gui.md:234` requires a recent interval to be marked partial and carried through to the view. The revised AC-01 proof can pass if preparation or display discards both interval bounds while retaining the partial label. AC-08 also checks only the gap label after rebuilding the store.
PROPOSAL: Define how the declared interval appears to the owner. Use an interval with distinct start and end bounds and verify both bounds in the prepared report and rendered dashboard, including after rebuild.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: The revision at `docs/specs/workstream-gui.md:290` uses current UTC to reject future observations. Line 300 also requires rechecking observation time at commit. Line 419 tests a future timestamp and separately moves the clock backward during confirmation. A CLI and hub that check current UTC only before preview can pass if the backward step leaves the approved observation at or before corrected UTC.
PROPOSAL: Issue an attempt for an observation valid at preview, then correct UTC past that observation while the prompt is open and keep the observation within the effective age limit. Confirm and require refusal with no report change or receipt.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03 and AC-08
EVIDENCE: The revision at `docs/specs/workstream-gui.md:350` ties the Stale label and link state to a browser timer, while line 354 explicitly requires server expiry checks after Mac wake. Firefox reports that its high-resolution clock can pause during macOS sleep. The real sleep rehearsal at line 419 checks the clock alone, so it can pass while a tab left open through sleep still shows Fresh and an enabled link until its next poll. [Mozilla clock report](https://bugzilla.mozilla.org/show_bug.cgi?id=1709767)
PROPOSAL: Define how a tab left visible through sleep revalidates its link state. In the authorized Mac rehearsal, sleep across a known report cutoff and verify retained text, the Stale label, disabled links and server refusal of the old route on wake.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-05, AC-06 and AC-08
EVIDENCE: The revision at `docs/specs/workstream-gui.md:104` requires the receiving hub to enforce the API version on each mutation. A replacement hub also has a new administrator secret under line 149, and restart retires the grant under line 174. The replacement check at line 422 can pass through authentication or grant refusal while the receiving hub ignores the API version.
PROPOSAL: Prove the receiving-hub check with current credentials and otherwise valid scope, grant and mutation state. Assert the specific version refusal and unchanged state and receipts for a missing or unsupported version, with a matching-version positive control.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06, AC-08 and the aggregate browser procedure
EVIDENCE: The revised AC-08 proof at `docs/specs/workstream-gui.md:424` starts with a working link and an unexpired report, then asks for no redirect after restart. The browser origin and credentials also change on restart under lines 137 and 149. Following the original absolute URL can fail before the new hub evaluates the old pairing, so the proof can pass while the replacement hub still honors retired selectors.
PROPOSAL: After restart, use the new authenticated browser origin to request the route with the original store, grant, revision, question and pairing selectors. Require refusal from the replacement hub and zero native navigation.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revised AC-06 proof at `docs/specs/workstream-gui.md:423` says to let publish and redirect win the guard and observe their earlier authorized results. Both can finish before withdrawal begins and satisfy that wording. This leaves untested the explicitly allowed case at line 397 where an authorized response is still in transit when withdrawal completes.
PROPOSAL: Hold delivery after each winning request has selected its result and released the guard. Complete withdrawal while delivery is held, then verify the original result and refusal of a fresh request under the withdrawn grant.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05
EVIDENCE: The revision at `docs/specs/workstream-gui.md:195` saves stdout into staging and applies the 1 MiB limit after the process exits. It bounds the later owner copy at line 207 but leaves the earlier capture unbounded. A preparation that emits excess output can exhaust the exchange filesystem before finalization rejects it. The growing-report proof at line 419 exercises transfer only.
PROPOSAL: Enforce the size limit during staging and remove the incomplete attempt on ordinary failure. Test oversized preparation output and require bounded staging writes and no completed bundle.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Design (Preparation and publishing), Test Plan AC-02
EVIDENCE: `docs/specs/workstream-gui.md:285` says the forward step leaves ten minutes “of age.” The formula and the revised proof at line 419 use ten minutes of remaining eligibility.
PROPOSAL: Say “ten minutes of eligibility remain” in the design example.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01, AC-02 and AC-03
EVIDENCE: The revised rows at `docs/specs/workstream-gui.md:418` repeat known-empty and unknown history checks, exact replay after a newer publication, event ID reuse across grants, same-revision recovery and independently changed pairing retry fields. Several later instructions already state stronger outcomes for the same behavior. `conventions/test-strategy.md:29` calls for one proof per behavior at the lowest layer that can establish it.
PROPOSAL: Keep the strongest pass condition for each repeated check. Keep browser coverage where it independently verifies a visible state or navigation outcome.

### R-20

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design (Preparation and publishing, combined wait budget, publish record table and refusal reasons), AC-02, Test Plan AC-02
EVIDENCE: The revision makes the `attempt` flush the record boundary at `docs/specs/workstream-gui.md:327`. If connecting to the hub times out after the flush with zero request bytes sent, line 332 assigns `timeout` to the pre-submit hub timeout and lines 340-341 assign `transport_unavailable` to the same outcome. The revised proof at line 431 requires an exact reason.
PROPOSAL: Assign one reason to a post-flush timeout with proven zero bytes sent. Assert the exact records, IDs, reason and exit code for that case and for a metadata timeout before the flush.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Browser and owner API, Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The opt-in record names the approved display source at `docs/specs/workstream-gui.md:181-186`. The new finalization check at lines 200-203 compares the enabled state, workspace and workstream scope, and exchange root. It can finalize a report with the former source label after the owner changes only that label. The new proof at line 431 exercises disabling preparation alone.
PROPOSAL: Include the approved display source in the final check. Change only that field after staging valid output and require the incomplete attempt to be removed without exposing a completed bundle.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02, Test Plan AC-02 and the documentation plan
EVIDENCE: The revision bounds each staged report and removes ordinary failures at `docs/specs/workstream-gui.md:197-208`. Every successful routine pass can still leave a unique bundle, including quiet passes with no material change. The transfer procedure at lines 210-220 and the documentation plan at lines 438-452 give the owner no procedure for disposing of copied bundles or staging directories left by an interruption. Routine passes also run after every sub-session report under `plugins/vh-adlc/references/orchestrate.md:108-121`.
PROPOSAL: Document how the owner identifies and removes consumed bundles and abandoned staging directories without touching an active preparation. Include that procedure in the interrupted and quiet-pass rehearsal.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing, Dashboard and native links glossary), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The revision at `docs/specs/workstream-gui.md:240-256` introduces `historyRange` and displays its UTC bounds beside the incomplete history label. It leaves the range's validation undefined, including whether reversed bounds are accepted. Line 430 calls for checking both UTC bounds and separately checking coverage states at preparation and display. It does not explicitly compare the prepared bounds with the declared source interval, and the rebuild row at line 436 checks only a gap label. An implementation can render both ends of a range it derived incorrectly.
PROPOSAL: Define when the range is present and how invalid bounds are handled. Use distinct declared bounds and compare their exact UTC instants in the prepared report and rendered view, including after rebuild.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: The revised rule at `docs/specs/workstream-gui.md:285-315` requires the hub to reject future observation times against actual UTC at issuance and commit, including for direct owner API requests. The revised row at line 431 can pass if the CLI refuses after the clock step and never submits the write. Its general future-timestamp case can also pass with an issuance check that uses the effective clock, if both clocks agree in that fixture.
PROPOSAL: Exercise both checks through the authenticated hub API with actual UTC behind effective time. Require the issuance and commit responses to identify the future observation, and require the commit refusal to leave the view and receipts unchanged.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links and its glossary), AC-02, AC-03 and AC-08, Test Plan AC-02, AC-03, AC-08 and the aggregate browser procedure
EVIDENCE: The new rules at `docs/specs/workstream-gui.md:355-366` require links to disable while a focus, page restoration or tab return refresh is pending. They also require a visible tab to recover on its scheduled refresh after wake without a focus event. The wake proof at line 431 checks the UI after the first refresh, which can be triggered by focus. The other browser checks at lines 432 and 436 do not hold a successful refresh pending after any of the new triggers. [Mozilla clock report](https://bugzilla.mozilla.org/show_bug.cgi?id=1709767)
PROPOSAL: Hold the view response after each resume trigger and verify that links stay disabled until a current view arrives. In the wake proof, observe the scheduled refresh without a focus event and check old-route refusal before that refresh completes.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-05, AC-06 and AC-08
EVIDENCE: The revised AC-05 proof at `docs/specs/workstream-gui.md:434` asks for the exact unsupported-version refusal when the receiving hub gets an absent or unsupported version. Lines 106-109 require the receiving hub to check each mutation, but leave the request field and HTTP refusal unspecified. Lines 336 and 346 name a CLI reason. A test of that reason alone can pass through the CLI's compatibility check without exercising the receiving hub.
PROPOSAL: Specify the mutation version field, the receiving hub's HTTP refusal and its mapping to `unsupported_api`. Send otherwise valid requests to the receiving hub with the field absent, unsupported and supported across the mutation endpoints, and assert the exact refusals and unchanged state and receipts.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03 and AC-06, Test Plan AC-02, AC-03 and AC-06
EVIDENCE: The revised AC-06 race at `docs/specs/workstream-gui.md:435` holds delivery of a result selected before withdrawal and requires a fresh retired-grant request to fail. It does not say to assert that the held result still delivers the original successful publication receipt or the authorized redirect. An implementation can discard the earlier result when withdrawal finishes and still pass the stated refusal check. Lines 271-280 and 406-413 distinguish the earlier authorized operation from a fresh request.
PROPOSAL: After releasing each held response, assert the original committed receipt or authorized redirect. Then assert the refusal of the fresh request and verify that the refused request adds no receipt or navigation.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-03, AC-06 and AC-08, Test Plan AC-03, AC-06, AC-08 and the aggregate browser procedure
EVIDENCE: The revised AC-08 proof at `docs/specs/workstream-gui.md:436` sends the original selectors to the new authenticated origin before activating a new grant. An implementation that checks only whether any grant is active can pass that refusal, then serve the retained pairing after activation and before fresh publication. Lines 169-177, 295-297 and 396-410 require the retained report's links to stay inactive across that transition.
PROPOSAL: Repeat the original-route check immediately after activating the new grant and before publishing the replacement report. Require retained stale text, disabled native links and zero provider navigation.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01, AC-02 and AC-03
EVIDENCE: The revised rows at `docs/specs/workstream-gui.md:430-432` still repeat checks for known-empty and unknown history, event ID reuse across grants, exact replay after a newer publication, same-revision recovery and changed pairing retry fields. Several of the later instructions already state stronger outcomes for the same behavior. The pinned `conventions/test-strategy.md:29-43` calls for one proof per behavior at the lowest layer that can establish it.
PROPOSAL: Keep the strongest assertion for each repeated check. Keep browser checks that independently establish visible state or navigation.

### R-21

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: `docs/specs/workstream-gui.md:308-320` requires the hub to reject future observations against actual UTC at issuance and commit. The revised proof at line 443 puts UTC behind effective time but leaves the observation's position relative to effective time unspecified. An observation ahead of both clocks would let an effective-clock-only check pass. The proof can also pass if the CLI refuses before the commit request reaches the hub.
PROPOSAL: Call both authenticated hub endpoints directly with an otherwise eligible observation later than actual UTC and at or before effective time. Obtain the commit attempt before the clock correction, then require an observation-field refusal and unchanged report and receipts.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02, AC-05 and the documentation plan
EVIDENCE: `docs/specs/workstream-gui.md:193-198` requires the exchange permissions to let the harness create bundles and the owner read them. The new procedure at lines 213-216 requires the owner to remove bundles from that exchange. The stated access requirements can be met by an ACL that leaves the owner unable to remove them. Lines 218-225 constrain how the owner opens a bundle for copying, but the cleanup procedure does not say how to handle a bundle that changed after that copy.
PROPOSAL: Define the designated owner's effective cleanup permissions and how cleanup verifies the selected bundle under the exchange root. Rehearse cleanup as that UID and require a changed selection or active staging directory to be left alone.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and the documentation plan
EVIDENCE: `docs/specs/workstream-gui.md:208-216` gives each successful quiet pass a unique completed bundle. The revised cleanup covers a selected bundle after commit and abandoned staging. It leaves out completed bundles the owner never selects or can no longer publish. Routine passes run before admissions and after sub-session reports, so these bundles can accumulate during ordinary use. `plugins/vh-adlc/references/orchestrate.md:108-121`
PROPOSAL: Document how the owner discards a completed bundle they no longer need, including one they never published. Rehearse that case alongside consumed and abandoned bundle cleanup.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: `docs/specs/workstream-gui.md:248-256` requires explicit bounds, normalization and a `historyRange` field refusal for invalid bounds. The revised AC-01 proof checks distinct UTC bounds and refusal of a reversed pair, but does not require offset-bearing input, a malformed timestamp, a source with only one bound, or the named field on refusal. A UTC-only parser can pass the specified checks while rejecting valid offset-bearing input. [RFC 3339, section 5.6](https://www.rfc-editor.org/rfc/rfc3339.html#section-5.6)
PROPOSAL: Use distinct declared bounds with nonzero offsets and assert their exact UTC instants in the prepared report and rendered view, including after rebuild. Assert omission for a source with only one bound and a `historyRange` refusal for malformed or reversed bounds.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-05, AC-06 and AC-08
EVIDENCE: `docs/specs/workstream-gui.md:105-112` now requires the receiving hub to reject unsupported `schemaVersion` before mutable state access and the CLI to preserve `unsupported_api`. The revised AC-05 proof at line 446 checks the direct API refusal and absence of state changes. A handler can still read mutable state first and pass. AC-02's generic API mismatch can pass at CLI discovery even if the CLI loses the reason when the receiving hub refuses the mutation.
PROPOSAL: Observe that neither invalid-version request reaches mutable state access. Separately let CLI discovery succeed and make the receiving hub return `unsupported_api`, then assert the CLI's exact refusal record and exit for that stage.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The revised AC-06 proof at `docs/specs/workstream-gui.md:447` checks that a later retired-grant request produces neither receipt nor navigation. A publication that changes the report before refusing can pass that check. The revised AC-08 proof at line 448 drops the explicit no-redirect assertion and observes browser navigation alone. That can pass if the browser fails to follow a redirect the hub should have refused. The design requires the hub to reject both operations at lines 281-290 and 418-424.
PROPOSAL: After withdrawal, independently assert rejection of the old-grant publication and redirect, including unchanged report and receipts and a response without a redirect destination. Check the original route at the hub both before and after new-grant activation on restart, alongside the browser checks.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Browser and owner API, Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: `docs/specs/workstream-gui.md:184-205` limits preparation to the approved scope and display source. The revised finalization rule checks that the opt-in still names the same values. It does not say to compare those values with the staged report before making it available for transfer. A well-formed report carrying a different source can pass the stated finalization checks, then fail only at owner publication under lines 232-240. The new AC-02 case changes the opt-in and does not exercise a mismatched report under a stable opt-in.
PROPOSAL: Require the staged report's scope and source to match the verified opt-in before finalization. Keep the opt-in unchanged in a negative fixture and verify that a well-formed report carrying different values leaves no completed bundle.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01, AC-02, AC-03 and AC-08
EVIDENCE: `docs/specs/workstream-gui.md:442-444` repeats checks for coverage states, metadata timeout, post-flush indeterminacy, cross-grant event IDs, committed replay, same-revision recovery and pairing retry fields. Line 448 activates the new grant for the added restart check, then asks to activate again before publishing without giving the second activation a separate purpose. The pinned `conventions/test-strategy.md:29-43` calls for one proof per behavior at the lowest layer that establishes it.
PROPOSAL: Keep the strongest assertion for each repeated check and retain browser checks that establish a distinct visible result. Publish under the grant already activated in the restart fixture.

### R-22

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04, Tasks T6 and T7
EVIDENCE: `docs/specs/workstream-gui.md:201-212` requires successful `hub prepare` exit and validated stdout before the completed bundle becomes visible. The current orchestration procedure invokes `hub prepare --config FILE --bundle`, which completes the rename before it writes the `prepared` record to stdout. The Test Plan asks for a failed producer after partial stdout to leave no completed bundle. The documented entry point can already have finalized the bundle at that point. `plugins/vh-adlc/references/orchestrate.md:135-147`, `plugins/vh-adlc/scripts/workstream/cli.ts:63-78`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts:204-229`
PROPOSAL: Specify which process owns staging and which event commits the bundle. Align the orchestration command and proof with that boundary, and distinguish failure before commit from failure to deliver the success record afterward.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08
EVIDENCE: The reviewed `hub prepare --markdown` command returned zero deliveries for the cited ledger at its reported update time, `2026-11-30T21:52:11.000Z`. Its Reports section explicitly records that the owner merged PR #200 on November 27. The adapter recognizes only certain opening phrases and omits that entry. The current passing fixture uses different merge wording. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:128-155`, `tests/vh-adlc/workstream/hub-report.test.ts:82-101`. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Define which recorded merge statements the Mac adapter recognizes. Add a frozen specimen of the cited ledger's actual wording and assert the resulting delivery date and PR evidence, alongside the scheduling-quote negative control.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06, Tasks T12, T13, T18 and T19
EVIDENCE: `docs/specs/workstream-gui.md:431-439` requires a new mutation to match the current pairing version. The current contract uses `null` for both a never-paired question and a question after removal. A confirmation begun while unpaired can therefore survive a subsequent pair and unpair at the same report revision. The test replays an already committed request after removal, which exercises a different path. `plugins/vh-adlc/scripts/workstream/hub-store.ts:297-331`, `tests/vh-adlc/workstream/hub-store.test.ts:136-158`
PROPOSAL: Define how the pairing version records removal, with compatibility for existing Claude clients. Prove that a pending first-time request conflicts after another terminal pairs and unpairs the same question.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Dashboard and native links), AC-03 and AC-04, Test Plan AC-03 and the aggregate browser procedure, Tasks T17 through T19
EVIDENCE: This revision adds real Codex handoff in both browsers. `docs/specs/workstream-gui.md:422-426` also promises that the question and answer channel remain available if handoff fails. The AC-03 row checks this fallback only for Claude. T18 calls the Codex behavior one-click even though the design allows an app-open prompt, and the aggregate procedure names only Claude and zoom as separate live checks. OpenAI documents a Copy chat deep link action and the existing-local-chat route. [ChatGPT desktop commands](https://learn.chatgpt.com/docs/reference/commands)
PROPOSAL: Document how the owner copies and verifies the link from the intended Codex chat. Name the independent Codex rehearsal for both browsers, including a normal app-open prompt and a declined or unavailable handoff that leaves the question and answer channel reachable.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Dashboard and native links), AC-03, AC-05 and AC-08, Test Plan AC-03, AC-05 and AC-08, Tasks T16, T18 and T19
EVIDENCE: This revision promises compatibility for existing Claude clients, older hubs and the existing disk format at `docs/specs/workstream-gui.md:411-420`. The proof checks an omitted provider field and a Codex refusal against an older hub. It can pass without running the preceding client, reopening its populated store, or rolling back after the new hub wrote a Codex pairing. `tests/vh-adlc/workstream/verify.ts:29-61` installs the candidate from both catalogs.
PROPOSAL: Name the preceding package fixture and verify an existing CLI can pair and open Claude through the new hub. Reopen its populated store, then roll back after a Codex pairing and verify retained history, receipt readability and stale native routes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06
EVIDENCE: The spec defines how to recover a lost publication result, but gives no owner recovery procedure for activation, withdrawal, pairing or unpairing. The current CLI prints a pairing request ID only after success and can emit `refused` after a possible send for these commands. A lost activation response can lead the owner to activate again and retire a grant that already took effect. `docs/specs/workstream-gui.md:170-181,331-364,431-439`, `plugins/vh-adlc/scripts/workstream/hub-publisher.ts:222-240,274-298`
PROPOSAL: Define how the owner checks the current grant and pairing after an uncertain result. Test a lost response after a committed activation and a committed pairing, and require recovery without repeating either change.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02, AC-05 and the documentation procedure
EVIDENCE: The cleanup added in the preceding revision asks the owner to remove consumed and abandoned bundles. The documented separate-UID ACL gives the owner only listing, traversal and metadata access on the harness-owned exchange. The transfer helper also permits only reader rights. The spec checks path and checksum at copy time and leaves cleanup of a subsequently changed selection undefined. `docs/specs/workstream-gui.md:194-199,214-225`, `plugins/vh-adlc/scripts/workstream/README.md:121-128,162-166`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts:16-17,113-120`
PROPOSAL: Assign cleanup to an account with the required effective permissions and define how it checks that the bundle is still the selected one. Rehearse cleanup across the two UIDs with a changed selection and an active staging directory as negative controls.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and the documentation procedure
EVIDENCE: The preceding revision's cleanup covers a bundle after successful publication and abandoned staging. Each quiet pass creates a unique completed bundle, including passes before admission and after sub-session reports. Completed reports that expire or are never selected have no documented disposal path. `docs/specs/workstream-gui.md:209-217`, `plugins/vh-adlc/references/orchestrate.md:118-145`
PROPOSAL: Document and rehearse discarding a completed bundle that was never published, using the same ownership and selection checks as consumed bundle cleanup.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04
EVIDENCE: The finalization rule added in the preceding revision checks whether the opt-in still has the same scope and source. It leaves out a check that those values match the staged record. The current implementation does compare them, but the stated proof only changes the opt-in and could pass if the staged record comparison were removed. `docs/specs/workstream-gui.md:185-209,233-240,466`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts:204-209`
PROPOSAL: Require the staged report's workspace, workstream and source to match the verified opt-in. Hold the opt-in fixed in the negative checks and verify that each mismatch leaves no completed bundle.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: The preceding revision distinguishes actual UTC from effective grant time at issuance and commit. The current proof leaves the observation's position relative to effective time unspecified and does not require the commit request to reach the hub. An observation ahead of both clocks can pass with the wrong clock check. `docs/specs/workstream-gui.md:296-325,466`
PROPOSAL: Exercise both authenticated hub endpoints directly with an otherwise eligible observation later than actual UTC and at or before effective time. Issue the commit attempt before the correction, then assert the observation-field refusal and unchanged report and receipts.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-05, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-05, AC-06 and AC-08
EVIDENCE: The receiving-hub rule added in the preceding revision requires a version refusal before mutable state access and preservation of `unsupported_api` by the CLI. The AC-05 row checks unchanged state, which permits an earlier read. AC-02 can satisfy its API mismatch check at discovery without exercising a refusal from the receiving hub. `docs/specs/workstream-gui.md:105-113,341-360,411-419,466,469`
PROPOSAL: Observe that neither invalid-version request reaches mutable state access. Let CLI discovery succeed in a separate case, then assert the exact refusal record and exit when the receiving hub returns `unsupported_api`.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-02, AC-03, AC-06 and AC-08, Test Plan AC-02, AC-03, AC-06 and AC-08
EVIDENCE: The preceding revision's retired-grant proof checks for no receipt and no navigation. A publication that changes the report before refusing can leave no receipt. A browser can also fail to follow a redirect that the hub should have refused. The restart row again checks the browser outcome without checking the hub's response. `docs/specs/workstream-gui.md:179-181,282-294,420,441-448,470-471`
PROPOSAL: Assert the old-grant publication refusal with the report and receipts unchanged. Assert a response without a redirect destination after withdrawal and both before and after new-grant activation on restart.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The history-bounds proof revised in the preceding pass covers distinct UTC bounds and a reversed pair. It leaves out malformed timestamps, a source with one declared bound and the named refusal field. The pinned HTTP convention also accepts RFC 3339 offsets on requests, while the implementation's request selector requires exact millisecond UTC and the plan checks only emitted UTC. `docs/specs/workstream-gui.md:248-256,295-299,465-466,471`, `conventions/http-api.md:36-41`, `plugins/vh-adlc/scripts/workstream/hub-store.ts:44-49`
PROPOSAL: Use nonzero offsets in the history and API request fixtures and assert their exact normalized UTC instants. Check omission for a source with only one bound and the `historyRange` field for malformed and reversed bounds.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: `docs/specs/workstream-gui.md:295` reserves 400 for malformed JSON and requires 422 with a field for well-formed invalid input. The reviewed publish handler combines JSON parse failure with wrong top-level JSON types, so a valid JSON array receives 400. The row lists several invalid reports but does not check this distinction. `plugins/vh-adlc/scripts/workstream/hub-store.ts:223-232`
PROPOSAL: Add separate proof for invalid JSON syntax and valid JSON with an invalid shape. Assert the status and field and verify that both refusals preserve the report and receipts.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Dashboard and native links), AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08
EVIDENCE: `docs/specs/workstream-gui.md:170-175,385-388` binds the optional canonical repository to the store and uses it to authorize active evidence links. The reviewed store checks only workspace, workstream and source. The browser takes the repository from the current launch configuration. Restarting with a different repository can therefore change which retained evidence links are active while preserving the original store identity. `plugins/vh-adlc/scripts/workstream/hub-store.ts:66-75,86-101`, `plugins/vh-adlc/scripts/workstream/hub-server.ts:215-227`
PROPOSAL: Specify and test what happens when the canonical repository is added, removed or changed on restart. Preserve the store's configured link boundary across ordinary restart and rollback.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation), AC-05, Test Plan AC-05 and the installation procedure, Tasks T16 and T17
EVIDENCE: `docs/specs/workstream-gui.md:98-119` reserves local marketplace sources for disposable fixtures. The documented production installation requires a protected local clone of the upstream marketplace and reads the selected commit from it. Both catalog entries point to a bundled local plugin path. The current wording gives two different readings of which source is allowed in production. `plugins/vh-adlc/scripts/workstream/README.md:10-36`, `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json`
PROPOSAL: Distinguish a protected local copy of a verified upstream revision from a developer-authored fixture source. Make that distinction explicit in the installation proof.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05, Tasks T6 and T7
EVIDENCE: The spec introduces a record the owner writes and reviews. The README documents it as JSON and the reader uses `JSON.parse`. The pinned coding convention requires YAML for human-authored settings. The record is separate from the machine-generated report envelope. `docs/specs/workstream-gui.md:185-199`, `plugins/vh-adlc/scripts/workstream/README.md:103-123`, `plugins/vh-adlc/scripts/workstream/hub-transfer.ts:136-155`, `conventions/coding.md:77-81`
PROPOSAL: Specify the preparation record as strict `.yaml` settings and update the setup and permission proof. Keep generated reports and CLI records in their existing machine formats.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan (aggregate verification procedure), Tasks T16 and T17
EVIDENCE: Running the aggregate command as printed in `docs/specs/workstream-gui.md:473-485,505-506` stopped at `tests/vh-adlc/workstream/verify.ts:10` before any check. The verifier requires two absolute arguments, three TypeScript paths and a committed Git checkout. The README gives the arguments and environment, but the spec presents the incomplete invocation as the verification command.
PROPOSAL: Point the Test Plan to the full executable README procedure and name its checkout prerequisite. Keep the aggregate evidence tied to the exact candidate and the separate Mac rehearsals.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links), AC-01 and AC-03, Test Plan AC-01 and AC-03
EVIDENCE: The owner summary says to expand a question. The current private dashboard renders choices directly, and the normative design and proof leave the interaction unspecified. The proof checks reachable controls and keyboard focus at a captured state, while publishing a new revision replaces the question list and can drop focus during use. `docs/specs/workstream-gui.md:24-29,366-397,465-467`, `plugins/vh-adlc/scripts/workstream/dashboard.ts:461-492,588-607`
PROPOSAL: Align the summary with the intended question interaction. Exercise keyboard reading through a refresh and a new publication, and specify where focus lands when the currently focused control disappears.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Tasks T18 and T19
EVIDENCE: The new Codex tasks name no files or criterion IDs. T18 names cases to add but omits the expected failure condition. T19 does not name which automated checks must pass. `docs/specs/workstream-gui.md:508-509`, `conventions/feature-documents.md:135-147`
PROPOSAL: Give each task its paths, criterion IDs and observable check. Keep the failing proof first and identify the separate real desktop rehearsal.

FINDING: F-21
KIND: factual
SEVERITY: nit
WHERE: Context (Background), Design (Dashboard and native links), Sources
EVIDENCE: This revision cites the Codex commands page in Design but omits it from Sources. The live Mac ledger now records Cookie decisions without the earlier four-choice text cited in Background. It supports the workstream context, while the exact historical question needs a stable citation. `docs/specs/workstream-gui.md:54-62,428-429,2523-2531`. [ChatGPT desktop commands](https://learn.chatgpt.com/docs/reference/commands), [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Add the Codex source with the local-chat contract it supports. Cite a retained snapshot for the Cookie question or attribute the details to the owner's account.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01, AC-02, AC-03 and AC-08
EVIDENCE: The current rows repeat coverage labels, metadata timeout, cross-grant event IDs, committed replay, same-revision recovery and pairing retry fields. AC-08 asks for a second activation after already activating a new grant in the same restart sequence. The preceding review identified the same duplication. `docs/specs/workstream-gui.md:465-471,2516-2521`, `conventions/test-strategy.md:29-43`
PROPOSAL: Keep the strongest assertion for each behavior and retain browser checks that establish a distinct visible result. Publish under the grant already activated in the restart fixture.

### R-23

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02
EVIDENCE: `docs/specs/workstream-gui.md:324-327` says an observation ahead of corrected wall time fails before preview. The revised AC-02 row also requires an attempt issued before the correction, followed by a refusal at commit. In that case the observation was valid at issuance and the owner could already have reviewed it.
PROPOSAL: State the refusal separately for each check. An observation ahead of actual UTC at issuance prevents preview. If it becomes future during confirmation, commit refuses before updating the report or writing a receipt.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-05, AC-06 and AC-08, Test Plan AC-03, AC-05 and AC-08, Tasks T17 and T21
EVIDENCE: This revision requires the selected store's repository binding to survive rollback. At the specified rollback commit `a6886b6f`, `hub-store.ts:66-78` checks only workspace, workstream and source, and `hub-server.ts:215-227,294` takes the repository directly from the launch options. AC-05 can exercise repository changes under the new package and roll back separately with matching options. That leaves the preceding package's unchecked startup path untested.
PROPOSAL: Specify which trusted launch step enforces the saved binding before an earlier package opens the store. Exercise matching and mismatched repository options during rollback, including a legacy store whose saved binding has no repository.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Dashboard and native links), AC-03 and AC-06, Test Plan AC-03 and AC-06, Tasks T19 and T21
EVIDENCE: The new recovery rule at `docs/specs/workstream-gui.md:466-471` tells the owner to check current state before confirming another mutation. AC-06 drops responses only after commit. If the first activation is still pending when the owner reads the grant, it can commit after the replacement activation. The existing activation path checks the store and creates a fresh grant without an expected grant or generation check (`hub-store.ts:182-194`).
PROPOSAL: Define how recovery distinguishes a pending activation from a settled one, or fence delayed activations against the state the owner confirmed. Exercise that ordering and verify that lost withdrawal and unpair responses also recover through authenticated reads without a follow-up mutation.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02, AC-04 and AC-05, Test Plan AC-02, AC-04 and AC-05, Tasks T6, T7 and T20
EVIDENCE: The revised finalization rule checks that the enabled scope, source and exchange root still match. It leaves out the designated owner and harness UIDs, even though those IDs determine who may write and read the staged bundle. The existing comparison checks both UIDs (`hub-transfer.ts:191-195`). The new staged-field controls and final opt-in controls would pass if those UID checks were removed.
PROPOSAL: Include both designated UIDs in the final authorization comparison. Change each independently before finalization and require no completed bundle.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04, Task T20
EVIDENCE: The new disposal rule at `docs/specs/workstream-gui.md:221-227` asks the harness UID to verify a selection after a pause and an idle check. It leaves open how both preparation entry points stay paused through removal and how abandoned staging is selected and authorized. The current authority reference grants creation and finalization in the exchange root. It contains no disposal grant (`plugins/vh-adlc/references/authority.md:37-38`).
PROPOSAL: Define the owner approval and exact target for both completed and abandoned bundles, and keep both entry points paused through verification and removal. Test a new preparation request during disposal and require the selected bundle and unrelated staging to follow their separate authorization checks.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02, Test Plan AC-02, Task T20
EVIDENCE: This revision makes the rename the preparation commit and directs the owner to discover the bundle after a lost response. A matching report and checksum establish that a bundle is intact. They do not identify which outstanding request produced it when quiet or concurrent preparations leave more than one candidate. AC-02 can pass with a single bundle in the exchange.
PROPOSAL: Specify how the owner identifies the interrupted request's bundle or resolves an ambiguous selection before transfer. Exercise lost success output with another valid completed bundle already present.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05, Task T20
EVIDENCE: This revision requires strict owner-authored YAML, but the pinned coding convention also requires the `.yaml` suffix. The proof names no duplicate-key or unknown-key cases, and the linked setup still tells owners to save JSON (`plugins/vh-adlc/scripts/workstream/README.md:103-123`). T20 omits that guide and leaves the existing JSON opt-in's upgrade and rollback behavior undefined.
PROPOSAL: Name the `.yaml` setup and how an existing owner-controlled JSON opt-in is handled on upgrade and rollback. Update the linked guide in the task and prove valid YAML, unknown-key refusal and duplicate-key refusal on the installed path.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), AC-03, Test Plan AC-03 and the installed verification procedure, Tasks T17 and T19
EVIDENCE: The revised owner summary names Codex, account isolation and sleep as the remaining live checks. T17 records that the disposable Claude URL was reached but browser viewing stopped at Claude sign-in. AC-03 requires the browser handoff to open the intended session, and the aggregate browser fixture uses a substitute destination (`tests/vh-adlc/workstream/fixtures/hub-browser.mjs:115-125`).
PROPOSAL: Add the signed-in Claude browser rehearsal to the remaining validation in the owner summary. Keep its pass condition tied to observing the intended session after the click.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Product feature list), Design (Preparation and publishing, Dashboard and native links), AC-01 and AC-08, Test Plan AC-01 and AC-08, Task T20
EVIDENCE: The new PR #200 example comes from a date-only ledger entry. The existing adapter encodes dates as midnight UTC, and the dashboard displays them with hours and minutes (`markdown-ledger.ts:134-152`, `dashboard.ts:412-414,437-443`). The design calls this a recorded delivery time and the proof asks for the latest delivery, but neither explains what the owner sees when the input supplies only a date or when several deliveries share that date. The cited issue confirms the date-only source. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Define the display precision and ordering for date-only deliveries. Pin the exact PR #200 date and evidence URL in the fixture, and list the literal scheduling-quote and unchecked report examples that must produce no delivery.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08
EVIDENCE: The revised AC-01 row removed the check that a complete recent interval is labelled partial for the workstream. Its remaining screen check can use values already in UTC, and the rebuild row can pass without checking that the bounds survive. Those cases leave the range, normalization and incomplete-history rules at `docs/specs/workstream-gui.md:259-281` only partly covered.
PROPOSAL: Prepare a complete recent interval with distinct nonzero offsets. Assert the exact UTC bounds and partial label in the prepared report and dashboard, including after rebuild.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-02, Test Plan AC-02, Task T21
EVIDENCE: This revision requires 400 for malformed JSON and 422 with a field for valid JSON of the wrong shape. The AC-02 row says to assert "400 or 422 with the appropriate field where applicable." The existing publish handler returns 400 for both cases (`hub-store.ts:223-232`), and the row does not explicitly reject that result for the array.
PROPOSAL: Give malformed syntax and a valid array separate expected responses. Name the 422 field for an invalid top-level shape and require unchanged report and receipts in both cases.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-01 and AC-03, Test Plan AC-01 and AC-03, Tasks T19 and T21
EVIDENCE: The revised design moves focus to the workstream queue heading if a new report or stale state removes the focused control (`docs/specs/workstream-gui.md:400-403`). The revised proof checks removal in a new publication. Its stale checks can all pass without a native link holding focus when it disappears.
PROPOSAL: Focus an active native link, make the same report stale, and assert that focus lands on the queue heading. Keep the same-revision preservation check for a control that stays available.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Dashboard and native links), AC-03, AC-05 and AC-08, Test Plan AC-03, AC-05 and AC-08, Tasks T18, T19 and T21
EVIDENCE: The revised compatibility proof uses the preceding CLI to pair an untouched question. That never exercises the newly non-null `pairingId` token after removal. The preceding CLI passes that field back as `expectedPairingId` for both pair and unpair (`hub-publisher.ts:274-289` at `a6886b6f`). The bare HTTP replay checks do not exercise that client flow.
PROPOSAL: Use the preceding CLI to pair, unpair and pair again through the new hub. Open the link through the browser, verify the retired link stays disabled, and check that the existing Claude receipt format still works.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01, AC-02, AC-03, AC-04, AC-05, AC-06 and AC-08, Tasks T18 through T21
EVIDENCE: T18 puts specific failing tests before T19. The new T20 and T21 combine tests and implementation in the same task across several unrelated contracts. T21 gives a test directory instead of the affected files and overlaps T18 and T19 on pairing version ordering. The pinned feature-document convention requires one commit per task, named files and failing tests first.
PROPOSAL: Assign each new behavior to one task sequence with an observable failing check before its implementation. Name the affected test, implementation and user-guide files and give each sequence a concrete pass condition.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context (Background), Sources
EVIDENCE: This revision attributes the four Cookie wait choices to the owner, but Sources still says the live issue shows the question and its choices. The issue's current Open decisions section is empty, and its body contains no Cookie wait entry. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Describe the live issue as workstream context and evidence for the recorded PR #200 merge. Keep the Cookie wait details attributed to the owner unless a stable snapshot is cited.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02
EVIDENCE: The revised row gives the corrected-clock issuance and commit scenario twice. The earlier wording supplies the refusal and unchanged-state assertions, while the new wording supplies the clock relationship and direct endpoint calls.
PROPOSAL: Combine them into one scenario that states the two clock values, request ordering, refusal field and unchanged report and receipts.

### R-24

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05, Tasks T20 and T21
EVIDENCE: This revision permits copying an enabled JSON opt-in to YAML while keeping the JSON path usable. Each running preparer rereads its own path before committing (`cli.ts:55-70`). Switching the designated path or disabling only the YAML file leaves the enabled JSON file usable by a caller that retained the old path. Preparation can continue after the owner intended to revoke it or pause it for disposal.
PROPOSAL: Require the owner to disable the outgoing record before enabling the incoming one on upgrade and rollback. Exercise a preparer already using the outgoing path and verify that both paths refuse to finalize during disposal.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design (Preparation and publishing), AC-01 and AC-08, Test Plan AC-01 and AC-08, Tasks T22 and T23
EVIDENCE: The revised AC-01 proof asks for the “partial label in the report and on-screen.” Design specifies `partial` in the report and incomplete history on-screen (`docs/specs/workstream-gui.md:277-285`). The current dashboard uses “Incomplete history” (`dashboard.ts:556-560`). A check for a visible “Partial” label would fail the specified dashboard.
PROPOSAL: Assert `historyCoverage: "partial"` in the report and “Incomplete history” with both normalized UTC bounds on-screen, including after rebuild.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T17, T26 and T27
EVIDENCE: The new rollback protection lives in the current launcher. The documented update invokes a launcher from the selected commit, then continues to use the installed `launch.sh` (`README.md:21-41`). The preceding installer creates the installed launcher once and only checks its permissions on subsequent installs (`launch.sh:226-239`). A fixture that starts with the new launcher can pass while an upgrade leaves the old launcher in service.
PROPOSAL: Define how the upgrade installs the verified launcher before relying on its binding check. Start the proof with the preceding launcher installed, use the documented update path, and exercise both matching and mismatched rollback options through the installed entry point.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08, Tasks T26 and T27
EVIDENCE: This revision places the binding check in the launcher before it invokes the payload. The preceding hub takes the instance lock only after invocation and checks only workspace, workstream and source in SQLite (`hub-server.ts:258-299`, `hub-store.ts:66-78`). A launch that preflights a missing binding can resume after another launch initializes the store and exits. The preceding payload then opens the store with repository options that were checked against its earlier state.
PROPOSAL: Specify how the binding decision stays valid until the selected payload opens the store. Test a launch paused after preflight while another launch initializes the binding and exits.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-05 and AC-06, Test Plan AC-05 and AC-06, Tasks T24 and T25
EVIDENCE: This revision adds a mandatory activation generation while retaining API version 1. The preceding hub advertises version 1 without a generation, and its activation handler ignores added fields (`hub-store.ts:175-194`). The new CLI's compatibility proof can pass through Claude pairing while leaving activation behavior undefined against that same hub.
PROPOSAL: Define the activation refusal when receiver metadata lacks a generation and the refusal for a version 1 activation request that omits it on the new hub. Prove both leave the grant unchanged and that compatible Claude operations still work.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Dashboard and native links), AC-06 and AC-08, Test Plan AC-06 and AC-08, Tasks T24 and T25
EVIDENCE: The new generation rule advances on activation, withdrawal and restart. AC-06 tests a delayed activation against a replacement activation. Its withdrawal races cover publish and redirect, and its restart case reads the new state before activating. All those checks can pass if withdrawal or restart leaves an earlier activation generation usable.
PROPOSAL: Present the old generation after withdrawal and after restart, using current administrator credentials in both cases. Require a conflict and unchanged grant state, then show that activation succeeds with the current generation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Design (Runtime, trust and installation, Preparation and publishing, Dashboard and native links), AC-01, AC-02, AC-05 and AC-08, Test Plan AC-01, AC-02, AC-05 and AC-08, Tasks T22, T23, T26 and T27
EVIDENCE: The new day-precision rule leaves the version 1 report representation and rollback behavior open. The preceding publisher and hub use a validator that requires an instant in `recordedAt` and rejects extra delivery fields (`ledger.ts:40-45,74-82,130-144`). The preceding dashboard displays hours and minutes for stored deliveries (`dashboard.ts:410-443`). The rollback proof can pass with a report that has no date-only delivery.
PROPOSAL: Define how day precision travels through preparation, publication and storage, and what the preceding client, hub and dashboard accept or display. Test an actual date-only report across the supported upgrade and rollback paths.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02 and AC-05, Test Plan AC-02 and AC-05, Tasks T20 and T21
EVIDENCE: The revised proof independently edits each UID before the final opt-in check. In the two-account case, changing only `harnessUid` can make the running caller ineligible to read the record. Changing only `ownerUid` can make the declared UID disagree with the file owner. `readPreparation` rejects both before the final comparison (`hub-transfer.ts:136-165,191-195,224-226`). The proof can pass with both UID comparisons removed.
PROPOSAL: Exercise each UID mismatch with successfully loaded settings at the final comparison, and require staging cleanup with no completed bundle. Keep the invalid ownership and caller checks as separate cases.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08, Tasks T22 and T23
EVIDENCE: The revised proof asks for a source with one declared history bound and a source that is complete over a recent interval. The typed preparer currently validates its input as the final report, including both bounds whenever `historyRange` is present and `partial` whenever the report has a range (`cli.ts:58-65`, `ledger.ts:149-175`). The Mac Markdown adapter always emits `unknown` coverage (`markdown-ledger.ts:180-186`). The proof gives no source format for either declaration. Feeding an already-partial report would skip the classification the scenario is meant to check.
PROPOSAL: Name the supported preparation input that can express each declaration and give its exact fixture shape and expected canonical report. Keep malformed bounds on the published report as a separate refusal case.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Scope, Design (Dashboard and native links), AC-03, Test Plan AC-03 and the installed verification procedure, Tasks T17 and T19
EVIDENCE: The revised owner summary calls for signed-in Claude browser navigation. AC-03 names a real Claude session but specifies the destination check in each browser only for Codex. T19 calls for “two real desktop handoffs,” and T17 records that the earlier Claude attempt stopped at browser sign-in. A rehearsal that reaches the Claude URL and checks the session in the desktop app can still satisfy that wording.
PROPOSAL: Require the signed-in browser to display the intended disposable Claude session after the dashboard click. Carry that pass condition into the installed verification procedure and the task that records it.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02, Tasks T24 and T25
EVIDENCE: The revised AC-02 row says to submit valid offset timestamps and check UTC normalization without naming the request fields or endpoints. Report parsing already normalizes offsets, while the separate attempt and commit requests currently require an exact UTC millisecond string in `observedAt` (`ledger.ts:74-82`, `hub-store.ts:44-50,209-219,263-265`). The proof can pass by exercising only the nested report.
PROPOSAL: Send equivalent nonzero offsets in `observedAt` at issuance and commit, then assert successful publication and the exact normalized timestamp in the read-back report.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-01 and AC-03, Test Plan AC-01 and AC-03, Tasks T18, T19, T22 and T23
EVIDENCE: The revised focus proof covers a control that survives a same-revision read, a report becoming stale, and a new publication removing a question. Unpairing can remove a focused chat link while the same report stays fresh at the same revision. The design specifies no focus destination for that case, and the existing dashboard hides the link on that read (`dashboard.ts:500-514`).
PROPOSAL: Define where focus goes when an unpair removes the focused link from a fresh report. Assign a browser check that verifies the active element after that same-revision refresh.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing), Test Plan AC-04 and AC-05, Tasks T20, T21, T26 and T27
EVIDENCE: The owner summary describes the earlier opt-in and restart procedure. This revision adds owner actions that affect a working installation. The owner must explicitly switch configuration paths when migrating or rolling back, approve disposal separately, and start a new store to enable evidence links from a legacy store without a repository binding.
PROPOSAL: Add the migration, disposal approval and legacy store consequences to the owner summary in plain language.

### R-25

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision directs the launcher to publish an immutable binding when none exists, before it invokes the payload. A populated legacy store already has a workspace, workstream and source in SQLite (`hub-store.ts:66-78,86-102`). If the first upgraded launch uses the wrong source, the launcher can save that source and the payload can then refuse it. A retry with the correct source fails the launcher check. The same creation rule permits modifying an incompatible store before the promised refusal.
PROPOSAL: Validate the existing disk schema and saved identity under startup ordering before publishing a binding. Test that a wrong first launch leaves a populated legacy store unchanged and that a correct retry opens it with its original report and receipts.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05, Tasks T20 and T21
EVIDENCE: Disposal is authorized for an exact completed path and digest, but the design leaves a gap between verifying the bundle and removing it (`docs/specs/workstream-gui.md:247-255`). The harness UID owns the writable exchange (`hub-transfer.ts:184-187,204-226`). Pausing preparation does not establish that the object removed still has the approved bytes. The proof can pass by changing a bundle before verification while leaving a change after verification unchecked.
PROPOSAL: Specify how disposal keeps the verified selection fixed through removal or refuses if it cannot establish that guarantee. Change or replace the selection after verification in the proof and require the unapproved bundle to survive.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02, AC-04 and AC-05, Tasks T20 and T21
EVIDENCE: The change made in response to R-24 F-01 says a caller retaining the outgoing path refuses finalization. The same section permits a caller that passed its last opt-in check to finish after the owner disables that record (`docs/specs/workstream-gui.md:207-216,227-237`). The migration proof can pause the writer before the final check and miss a bundle appearing from the outgoing path after the incoming record is enabled.
PROPOSAL: State whether switching paths lets a preparation that already passed its final authorization finish. Match the proof to that rule by pausing a writer between its final check and rename. Keep the writer-idle check as a prerequisite for disposal.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Runtime, trust and installation, Browser and owner API), AC-05, Test Plan AC-05, Tasks T17, T26 and T27
EVIDENCE: This revision atomically replaces the installed launcher, but a Bash process already running the preceding launcher can continue to execute it. The exported launcher reads the selected revision and invokes the payload without checking the new binding (`launch.sh:226-256`). The new concurrency proof pauses launches that already run the new binding code. It can pass while a launch begun before the update still reaches the older payload with mismatched options.
PROPOSAL: Define how the first update handles startup processes running the preceding launcher. Rehearse a paused preceding launch across the documented update and verify that it cannot open the store with mismatched options.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-05, AC-06 and AC-08, Test Plan AC-05, AC-06 and AC-08, Tasks T24 and T25
EVIDENCE: The changes responding to R-24 F-05 and F-06 specify `unsupported_api` before confirmation, 422 on `grantGeneration` for an omitted token, and a conflict for a retired token. AC-05 asks only for refusals in the first two cases. AC-06 does not require checking grant state immediately after each retired-token request. These checks can pass if the CLI prompts before refusing, if the hub names the wrong field, or if a stale request changes the grant before returning an error.
PROPOSAL: Assert the exact responses, absence of the confirmation prompt where required, and unchanged grant state after each refusal, before the current-generation control. Explain in the owner summary that activating with the new CLI requires a hub that supplies the generation.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-01, AC-02 and AC-08, Test Plan AC-01, AC-02 and AC-08, Tasks T22 and T23
EVIDENCE: This revision defines typed input with `historyCoverage: "complete"` and one valid bound as partial history with no range. AC-01 checks only that a one-bound source omits the range. It can pass while the preparer leaves coverage as complete. The malformed-bound check in AC-02 does not distinguish an invalid single bound discarded during preparation from malformed bounds rejected at publication.
PROPOSAL: Run typed preparation with only `start` and only `end`. Assert partial coverage and no range, then verify that a malformed bound is refused before it can be dropped.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary and Product feature list), Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing, Dashboard and native links), AC-01, AC-02, AC-05 and AC-08, Test Plan AC-01, AC-02, AC-05 and AC-08, Tasks T22, T23, T26 and T27
EVIDENCE: This revision requires the hub to advertise support for `recordedPrecision: "day"` and the publisher to check that support. T23 names preparation, schema and dashboard files, while the metadata response and publisher negotiation are in `hub-store.ts:175-179` and `hub-publisher.ts:196-204,247-263`. AC-05 requires an old-hub refusal and a stored rollback fixture, so the proof can pass with a CLI that refuses day-precision reports against every hub.
PROPOSAL: Define the metadata capability and assign its implementation and checks. Send the same prepared report through the installed publisher against both hubs. Require the old-hub refusal before any write request, and verify that the current hub accepts it and returns both stored fields after rollback and forward.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02, Tasks T24 and T25
EVIDENCE: The revised offset proof sends equivalent `observedAt` values and checks the normalized read-back report. The read-back timestamp comes from the nested prepared report (`hub-store.ts:254-268`). The proof can pass if the commit handler ignores its request timestamp, dropping part of the attempt binding while still returning the expected normalized report.
PROPOSAL: Keep the equivalent-offset control and add a commit request whose `observedAt` represents a different instant. Require refusal on `observedAt` with the report, revision and receipts unchanged.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing, Dashboard and native links), AC-03 and AC-08, Test Plan AC-03 and AC-08, Tasks T18 and T19
EVIDENCE: This revision states that a question ID is never reused across publications. Preparation describes display IDs as report-local, and the Mac adapter restarts numbering at `question-1` for each report (`markdown-ledger.ts:174-178`). AC-03 requires fresh confirmation when report text or source IDs repeat, but that check can pass with the same question ID because the redirect also checks the publication revision (`docs/specs/workstream-gui.md:518-521`).
PROPOSAL: Specify whether uniqueness applies to IDs stored in the report or to the full redirect identity. Exercise two publications with repeated source IDs and assert both the chosen identity contract and refusal of the retired route.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary), Test Plan AC-03 and installed dashboard verification, Task T17
EVIDENCE: The new Zen note reports that the exact same reattached Claude session was connected, but gives no dated or redacted observation tying the browser result to the earlier session. The note correctly says the redirect and signed-in page were observed in separate runs, so it does not claim the required dashboard-to-session proof.
PROPOSAL: Cite the dated rehearsal record with a redacted session match, or record only what the available observation establishes.

### R-26

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05, Tasks T26 and T27
EVIDENCE: This revision promises refusal before changing an incompatible store and requires the unchanged `a6886b6f` payload to prove it. That payload creates TLS staging files inside the selected store before opening SQLite (`hub-server.ts:70-107,287-299`). It then starts a write transaction before reading `user_version` (`hub-store.ts:61-79`). With a hot rollback journal, SQLite can write recovered pages and remove the journal before the version check. A clean-store comparison after exit can miss the TLS writes and never exercise recovery. [SQLite rollback journal recovery](https://www.sqlite.org/lockingv3.html#dealing_with_hot_journals)
PROPOSAL: Reject incompatible selections before the preceding payload can touch their files. Prove a schema-specific refusal against both clean and interrupted stores, followed by recovery of the original report and receipts using the matching payload.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API, Preparation and publishing), AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision directs the owner to supply a fresh `--store` name but leaves its setup undefined. The installed CLI maps the name to `stores/<name>` (`cli.ts:116-121`). Startup requires that directory to exist and reads the issuer certificate and key from it (`hub-server.ts:29-34,70-74,264-293`). The documented setup puts issuer material in the default settings directory (`README.md:50-79`). The proof can pass with manually provisioned stores while the recovery instruction fails on a preceding installation.
PROPOSAL: Specify how the owner provisions a fresh named store and which protected issuer it uses. Rehearse the documented command from an existing version 1 installation with the new store name absent at the start.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links), AC-03, Test Plan AC-02 and AC-03 and installed dashboard verification, Tasks T14, T15, T17 and T19
EVIDENCE: This revision makes wake recovery an acceptance outcome. Its positive sleep rehearsal asks for a successful refresh after wake without requiring evidence that the scheduled poll caused it. A browser focus event can make that scenario pass even if the visible tab never recovers on its own. The existing browser fixture explicitly dispatches a focus event to recover (`tests/vh-adlc/workstream/fixtures/hub-browser.mjs:65-67,97-113`).
PROPOSAL: Record which event triggered the recovery request. Require the visible tab to recover both original links on its scheduled poll without focus, page restoration, a visibility change, or a manual reload.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing, Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T14, T15, T17 and T19
EVIDENCE: The new wake requirement leaves open whether a response served before sleep can restore links after wake. The dashboard calculates remaining lifetime using `performance.now()` and can accept that response if no newer request has started (`dashboard.ts:588-615`). A browser clock that pauses during sleep can make an expired report look Fresh until the next successful read, even though the hub refuses its redirect. The delayed-response check and the physical sleep check can pass separately without exercising this case. [Firefox sleep clock issue](https://bugzilla.mozilla.org/show_bug.cgi?id=1709767)
PROPOSAL: Define when a response that spans sleep can confirm link eligibility. Hold a successful response across the expiry cutoff and verify that releasing it after wake cannot turn the page Fresh or enable an expired link.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02, AC-04 and AC-05, Test Plan AC-02, AC-04 and AC-05, Tasks T20 and T21
EVIDENCE: This revision keeps explicit JSON paths and adds YAML for new exchanges. The proof exercises the formats in separate valid exchanges and disables a record before finalization. It can pass if the helper falls back from an explicitly selected missing or disabled record to another enabled record. The selected path is part of the authority to prepare, and the orchestrator procedure says a missing or disabled designated record skips preparation (`plugins/vh-adlc/references/orchestrate.md:135-146`).
PROPOSAL: Test an explicitly selected missing or disabled path with a valid enabled record at a plausible fallback path. Require no completed bundle and verify that neither configuration file changes.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Preparation and publishing), AC-02 and AC-04, Test Plan AC-02 and AC-04, Tasks T20 and T21
EVIDENCE: This revision defines safe refusal when the exchange fills. The plan checks generic staging failure and preservation of other bundles, so it can pass using an unrelated failure before the helper writes anything. Quiet status passes can create bundles before every admission and after every sub-session report (`plugins/vh-adlc/references/orchestrate.md:116-129,135-145`).
PROPOSAL: Force the disposable exchange to run out of space during staging or finalization. Verify refusal, no new completed bundle, and preservation of the existing bundles and other invocations' staging.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02, Tasks T24 and T25
EVIDENCE: The new negative control requires a different-instant `observedAt` at commit but does not require that instant to be otherwise admissible. A handler that checks the commit timestamp for future time or expiry while ignoring its mismatch with the attempt could still refuse on `observedAt` and pass.
PROPOSAL: Use two distinct past instants within the same eligibility window. Keep the prepared report and all other request inputs fixed so the refusal proves that the timestamp must match the attempt.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-01, AC-02, AC-05 and AC-08, Test Plan AC-01, AC-05 and AC-08, Tasks T22, T23, T26 and T27
EVIDENCE: This revision specifies the wire capability `dayPrecisionDeliveries: true`. The two-package proof exercises acceptance and refusal, but it can pass when both current components agree on a misspelled field or a string value. That would leave the published API contract unproved.
PROPOSAL: Assert the exact field and Boolean value in current hub metadata. Keep the installed publisher controls for acceptance with support and refusal before a write without support.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Browser and owner API, Preparation and publishing, Dashboard and native links), AC-06 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision says each payload reopens its own store with its receipts intact. The proof checks a Claude pairing receipt before switching packages and then calls for checking unspecified original receipts after reopening. The preceding package stores publication and pairing receipts separately, and its historical receipt endpoint only queries publication receipts (`hub-store.ts:92-96,278-284,297-333` at `a6886b6f`). The proof can pass if startup clears the pairing receipts.
PROPOSAL: Seed both receipt types in each store and compare their identities and contents after reopening. Use the existing historical endpoint for publication receipts and inspect retained pairing receipts through a fixture check.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary), Test Plan AC-03 and installed dashboard verification, Task T17
EVIDENCE: This revision records a Chrome run that restored both original links without focus, publication or re-pairing. The note gives no date, candidate commit, command or capture. The checked-in browser fixture triggers recovery with focus and exercises a single Claude destination (`tests/vh-adlc/workstream/fixtures/hub-browser.mjs:65-67,97-123`).
PROPOSAL: Cite a dated rehearsal record that identifies the candidate and shows both links recovering on the scheduled poll. If the record is unavailable, remove the result claim and keep the rehearsal pending.

### R-27

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design (Runtime, trust and installation, Browser and owner API), AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision isolates the two versions by directory, but AC-05 still requires the current hub to refuse a repository binding mismatch before changing the selected store. After a crash, SQLite can recover that store's hot journal and change its files before the startup transaction can read the binding. The same test row expects normal journal recovery when the matching payload reopens the store. [SQLite rollback journal recovery](https://www.sqlite.org/lockingv3.html#dealing_with_hot_journals)
PROPOSAL: State whether ordinary recovery of the selected store may precede binding validation. If it may, verify that a mismatch leaves the recovered report, receipts, binding and socket untouched while preserving the strict no-access rule for the inactive version's directory.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design (Runtime, trust and installation, Dashboard and native links), AC-03 and AC-05, Test Plan AC-03 and AC-05, Tasks T18 and T19
EVIDENCE: The revised AC-05 row retains a mixed-version mutation check. Design treats a missing provider capability list as support for Claude, while also promising that a stale confirmation cannot restore a pairing after removal. The preceding hub uses `null` for both an untouched question and a removed pairing, so it cannot enforce that promise for a current CLI using its Claude pairing endpoint. `plugins/vh-adlc/scripts/workstream/hub-store.ts:315-344` at `a6886b6f538ca377956f51431f9a48ac3bf754d3`.
PROPOSAL: Require the current CLI to verify that the receiving hub enforces the pairing version before offering confirmation. Name a compatible mutation for the mixed-version positive control and verify that pairing is refused before confirmation on a receiver without the fence.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Dashboard and native links), AC-03 and AC-05, Test Plan AC-03 and AC-05, Tasks T18 and T19
EVIDENCE: This revision inserts current-store setup immediately before “Its CLI pairs, unpairs and pairs Claude again against the current hub.” The closest antecedent is now the current payload. Running its CLI against its own hub can pass without checking whether the preceding client can use the current hub's post-removal `pairingId` token.
PROPOSAL: Name the installed CLI from `a6886b6f` as the client for all three operations against the current hub. Verify the replacement link, retired link and receipt through that mixed-version sequence.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision promises that each payload opens only its own state directory and uses its own issuer. Comparing the inactive database and journal after launch would pass if startup read the inactive issuer or created and removed certificate staging there. The same-name scenario also leaves the new required-name behavior untested, including omission when the preceding unnamed store exists. The preceding CLI uses the settings root when `--store` is omitted, and the server creates temporary certificate files in its selected state directory. `plugins/vh-adlc/scripts/workstream/cli.ts:101-121` and `plugins/vh-adlc/scripts/workstream/hub-server.ts:70-107` at `a6886b6f538ca377956f51431f9a48ac3bf754d3`.
PROPOSAL: Verify the presented certificate against each store's distinct issuer and observe that startup leaves the inactive directory untouched. Exercise omitted and invalid names against the current payload with a populated preceding unnamed store in place.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Preparation and publishing, Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T17 and T19
EVIDENCE: The revised browser calculation counts sleep if UTC advances while the elapsed-time clock pauses. The spec already accounts for backward UTC corrections on the hub. If a correction also hides the sleep interval on the browser's UTC clock, both browser readings can undercount elapsed time and a delayed response can display Fresh with links the hub already refuses. The new browser case advances UTC and cannot establish the behavior under that combination.
PROPOSAL: Define when the browser must obtain a fresh server response before trusting a retained age budget, and state the limit of browser-only expiry when neither client clock can account for sleep. Verify that a stale response cannot restore links once revalidation has started.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T14, T15, T17 and T19
EVIDENCE: The new cutoff proof says to hold a successful response without requiring proof that its body was produced while the report was eligible. The existing browser fixture holds the request before `route.continue()`. Reusing that barrier lets the hub generate an already-Stale response after the cutoff, so the test can pass with the browser's elapsed-time check missing. `tests/vh-adlc/workstream/fixtures/hub-browser.mjs:103-110`.
PROPOSAL: Capture a real Fresh response with positive remaining lifetime before moving the clocks and delay delivery of that same body until after the cutoff. Observe the label and link state through delivery and until the next response.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-02, Test Plan AC-02, Tasks T24 and T25
EVIDENCE: This revision varies only the top-level commit `observedAt` while the attempt and nested report still agree. A handler that compares the two commit timestamps and ignores the timestamp bound to the issued attempt would refuse on `observedAt` and pass the revised proof. Design binds the attempt to the issued instant at `docs/specs/workstream-gui.md:396-401`.
PROPOSAL: Keep the request-versus-report mismatch and add a separate case where both commit timestamps agree on an eligible instant different from the one bound to the attempt. Require refusal on `observedAt` with the report, revision and receipts unchanged.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02 and AC-03 and installed dashboard verification, Tasks T14, T15, T17, T18 and T19
EVIDENCE: This revision adds the browser cutoff case to AC-02 and scheduled wake recovery to AC-03. T19 requires the checks to pass but omits AC-02, and the preceding test task T18 does not require either browser check to fail before the dashboard change. The earlier browser tasks are already checked. The pinned feature-document standard orders new checks before implementation.
PROPOSAL: Assign the new automated browser checks to a failing-test task before T19 and name the affected fixture files and criteria. Keep the separately authorized physical sleep rehearsals in the installed verification task.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Design (Preparation and publishing)
EVIDENCE: This revision says a missing or disabled selection grants no authority even when another record is enabled. The next sentence about permissions repeats the missing-or-disabled rule without adding a condition. `docs/specs/workstream-gui.md:235-241`.
PROPOSAL: Keep the exact-path rule and its explicit no-fallback condition in one place.

### R-28

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: This revision bans all startup reads, writes and recovery in the inactive store directory at `docs/specs/workstream-gui.md:195-205`. The preceding unnamed store uses the settings root, which also holds the shared instance lock and socket and contains the current store. A valid current launch must access that root. The new proof tests omitted and invalid names with the preceding unnamed store present, so it never exercises a valid launch against that layout.
PROPOSAL: Define the protected paths of the preceding unnamed store, including its database, sidecars and issuer files, and identify the shared paths startup may use. Verify a valid named current launch alongside a populated unnamed preceding store with a hot journal.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design (Runtime, trust and installation, Dashboard and native links), AC-03 and AC-05, Test Plan AC-03 and AC-05, Tasks T18 and T19
EVIDENCE: This revision adds `pairingProtocol` to the exact retry digest. AC-03 still requires 409 for each independently changed retry field. Changing or omitting the new protocol field instead requires 422 on `pairingProtocol` before mutable state access, including receipt lookup. An implementation following that ordering fails the unqualified retry proof.
PROPOSAL: Limit the 409 retry cases to requests with supported protocol and schema values. Verify that a missing or unsupported protocol still returns 422 when the request ID already has a receipt.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design (Runtime, trust and installation, Browser and owner API, Dashboard and native links), AC-03, AC-05 and AC-06, Test Plan AC-03 and AC-05, Tasks T17 through T19
EVIDENCE: The revised AC-05 checks depend on successful metadata discovery against the preceding hub and still direct the reviewer to observe no mutable state access on unsupported receiving versions. At `a6886b6f538ca377956f51431f9a48ac3bf754d3`, `plugins/vh-adlc/scripts/workstream/hub-store.ts:124-143,175-179` shows that metadata discovery reads state and persists the effective clock when a grant is active. The preceding hub cannot pass a no-access assertion covering discovery.
PROPOSAL: Allow the preceding hub's existing authenticated discovery and assert that the incompatible CLI sends no mutation request after discovery. For socket replacement after successful discovery, require rejection of the old credentials before state access and verify that the replacement hub's state is unchanged.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API), AC-05, AC-06 and AC-08, Test Plan AC-05, Tasks T26 and T27
EVIDENCE: This revision requires startup to check the binding before retiring the grant. The new mismatch proof compares the recovered report, receipts, binding and socket, but excludes the active grant and its generation. Startup could retire the grant and then refuse the binding mismatch while passing every listed comparison. A control that completes normal startup would also retire its grant.
PROPOSAL: Use a control that performs only SQLite recovery, then compare the persisted grant and generation as well as the report, receipts and binding after a refused launch. Use an interrupted fixture with an active grant and change each stored binding field independently.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-03 and AC-05, Test Plan AC-03 and AC-05, Tasks T18 and T19
EVIDENCE: This revision requires the CLI to check both protocol 2 and the advertised provider before it previews a pairing. The preceding hub lacks protocol 2, and the matched positive controls advertise both providers. A CLI that ignores `nativeChatProviders` passes those cases.
PROPOSAL: Add a protocol 2 fixture that advertises Claude only. Verify that it accepts Claude and unpairing, and that the CLI refuses Codex before preview or confirmation and sends no mutation request.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T17 through T19
EVIDENCE: The wake promise says a successful read of the same eligible report restores its links. The browser subtracts the full interval since request start from the remaining time sampled by the hub. If the hub samples three seconds of eligibility after four seconds of request delay and the response arrives immediately, the required calculation marks a still-current report Stale. The glossary also says expiry is permanent, although a prompt subsequent read could restore that same revision.
PROPOSAL: Define link restoration in terms of a positive browser budget and distinguish a conservative browser timeout from permanent hub expiry. Add a near-cutoff case where the first response exhausts the browser budget and a prompt second read restores the same still-eligible revision.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: The new held-response proof releases the earlier response while the current revalidation read is pending. A browser that suppresses old responses only while a read is pending passes this case, then can accept an old Fresh response after a newer read has marked the report Stale or replaced its pairing. Design requires ignoring superseded results regardless of arrival order.
PROPOSAL: Let the revalidation read finish first with a stale view or a changed pairing, then release the earlier Fresh response. Verify that the current text, label and link identities survive delivery of the superseded response.

### R-29

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design (Runtime, trust and installation, Browser and owner API), AC-06, Test Plan AC-05 and AC-06, Tasks T17 and T24 through T25
EVIDENCE: The revised compatibility sequence in Test Plan AC-05 requires the current CLI to withdraw a grant from the preceding hub. The same row requires the current CLI to emit `unsupported_api` before confirmation or a write whenever metadata lacks `grantGeneration`. Design at lines 220-231 requires that capability for activation. A withdrawal that correctly supports the preceding hub must proceed without it.
PROPOSAL: Limit the missing-generation refusal to activation in AC-05. Name the operation in each compatibility check and retain successful withdrawal against the same preceding hub as a positive control.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T17 through T19
EVIDENCE: This revision makes a positive browser budget a condition of restoring links. Design at line 484 still says a valid current report replaces the preceding state with Fresh. AC-03's wake and transient-failure proofs still require restoration on a successful poll before hub expiry without establishing a positive browser budget. The new near-cutoff case shows why those conditions differ.
PROPOSAL: Use the positive browser budget condition in the Fresh transition and the wake criterion. Give the successful recovery fixtures enough time to satisfy that condition and assert Stale with links disabled after the first read in the near-cutoff case.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: The revised Fresh glossary row at line 503 uses the latest successful read. If the next refresh fails while the earlier result still has browser time remaining, that successful read still meets the Fresh definition. The Stale row and lines 482-483 classify the same retained view as Stale.
PROPOSAL: Make Fresh require that the latest accepted refresh succeeded and that its budget remains positive. Keep the failed-refresh proof within the earlier result's positive budget so it distinguishes failure from expiry.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: Design at line 469 requires ignoring superseded errors. The revised ordering proof releases an earlier Fresh response both before and after the current read completes. A browser that guards successful responses but still handles an earlier request's late failure as current can pass both cases and then mark a newer Fresh view Stale.
PROPOSAL: After a newer read renders Fresh with the changed pairing, release a superseded request as a failure. Verify that the text, label and exact enabled link identities remain unchanged.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T17 through T19
EVIDENCE: Lines 461 and 471-475 require the scheduled refresh to recheck the browser budget. AC-02 checks the visible tab after its first wake refresh and separately checks delivery of held Fresh bytes. AC-03 holds reads for the explicit resume triggers. These cases can pass if a scheduled wake poll leaves an already expired link enabled until its response arrives.
PROPOSAL: Start with a rendered Fresh view, advance UTC across its cutoff while the browser's elapsed clock pauses, and hold the next scheduled read without an explicit resume event. Require readable text, Stale and disabled links while that read is pending.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: The revised unnamed-store case in AC-05 seeds a database and hot journal. It does not seed any abandoned certificate staging or explicitly require tracing reads of the protected files. The preceding startup code creates `.leaf-` staging in its selected state directory at `plugins/vh-adlc/scripts/workstream/hub-server.ts:70-107`. A check of the remaining files could miss an inactive issuer read or cleanup that only runs when abandoned staging exists.
PROPOSAL: Seed an abandoned staging directory in the preceding unnamed store and trace the valid current launch for reads and mutations of all protected paths. Compare the seeded paths and bytes after launch.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API, Preparation and publishing), AC-05, AC-06 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: The revised binding-mismatch comparison in AC-05 names the grant, generation, report, receipts and binding. It omits the store ID and report revision, which are separate persisted fields in `plugins/vh-adlc/scripts/workstream/hub-store.ts:101`. A refused launch could change the store ID and leave the listed records equal while breaking receipt lookup using the original store ID.
PROPOSAL: Compare the recovered store ID and report revision for each binding mismatch. Confirm that the matching restart can still use the original receipt selectors.

### R-30

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context (Owner summary), Scope, Design (Runtime, trust and installation, Browser and owner API), AC-05 and AC-08, Test Plan AC-05 and AC-08, Tasks T26 and T27
EVIDENCE: The previous revision added a valid named launch beside the preceding unnamed store. This revision adds “Verify only shared paths are accessed outside the selected store.” A correct launch also reads its selected version's executable and assets. Design lines 133-138 and 205-210 permit those reads, and the installation instructions place the versioned payload under `~/.vh-adlc-dashboard/versions`, outside the selected store.
PROPOSAL: Limit the trace assertion to dashboard state access. Require zero access to the preceding database, sidecars, issuer files and certificate staging, and allow reads of the selected payload and access to the shared lock and socket.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Runtime, trust and installation, Browser and owner API), AC-06, Test Plan AC-05 and AC-06, Tasks T17 and T24 through T25
EVIDENCE: The revised AC-05 proof names `activate` for the preceding-hub refusal, then runs both activation and withdrawal before requiring 422 on `grantGeneration` for an unspecified current request. Design lines 223-231 require that field for activation. The preceding withdrawal request uses the selected store and active grant IDs, as shown in `plugins/vh-adlc/scripts/workstream/hub-publisher.ts:233`. The Design leaves that mixed-version withdrawal contract implicit.
PROPOSAL: State that the current CLI can withdraw the exact confirmed grant from the preceding hub without `grantGeneration`. Test activation refusal before withdrawing that same still-active grant, and target the current hub's activation endpoint in the missing-field API check.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: Design lines 471-475 require the browser to deduct the larger nonnegative elapsed interval. The revised proofs cover UTC advancing while elapsed time pauses and recovery with a positive budget. A browser that uses UTC alone can pass those cases and accept an expired response after a backward UTC correction. A browser that adds both intervals can also pass if both are small in the recovery cases, then mark an eligible response Stale during an ordinary delay.
PROPOSAL: Add a held-response case where elapsed time exhausts the budget while UTC moves backward. Add a positive case where each interval is smaller than the budget and their sum exceeds it, and require Fresh with the original links.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: Design line 469 requires ignoring superseded results, including errors. The revised AC-02 proof checks only that an older success cannot enable links while the current read is pending, and releases the older failure only after the current read completes. A browser can overwrite retained text or change the label in the pending window and still pass because the resume handler keeps links disabled.
PROPOSAL: While the current read is held, release an older response with distinguishable text and separately release an older failure. Compare the retained text, label, last-read time and disabled links with their state just after revalidation began.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Dashboard and native links and its glossary), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: The new held scheduled-read case verifies Stale and disabled links after the previous budget expires. It also passes if every scheduled poll marks the page Stale and disables links on request start, even with ample budget. The revised Fresh definition at line 504 still applies while the accepted result remains eligible, and lines 458-461 and 474 distinguish scheduled budget checks from the explicit resume events that disable links while waiting.
PROPOSAL: Pair the new case with a scheduled poll held while the previous accepted result still has a positive budget. Require Fresh and the same enabled links throughout the hold.

### R-31

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (Browser and owner API), AC-06, Test Plan AC-05 and AC-06, Tasks T16 and T17
EVIDENCE: This revision promises that the current CLI withdraws the exact grant the owner confirmed on the preceding hub. The AC-05 proof leaves that grant active throughout confirmation, so it also passes if the CLI fetches the latest grant after confirmation and withdraws a replacement. The preceding hub already rejects a retired grant ID inside the write transaction at `a6886b6f:plugins/vh-adlc/scripts/workstream/hub-store.ts:156-159,198-205`.
PROPOSAL: Hold the current CLI at the withdrawal prompt, replace the grant with the preceding CLI, then confirm the original prompt. Require a conflict and verify that the replacement grant remains active.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-02 and AC-03, Test Plan AC-02 and AC-03, Tasks T18 and T19
EVIDENCE: The new pending-revalidation proof compares Last read with both browser clocks held fixed, but never requires the retained timestamp to differ from the frozen UTC time. A handler that stamps Last read before discarding a superseded response can therefore pass. The case where the newer read finishes first does not explicitly compare Last read after the older success arrives.
PROPOSAL: Set the retained Last read to a distinct UTC instant before freezing the clocks for the pending checks. In the case where the newer read finishes first, assert its exact Last read timestamp after releasing the older response at a different UTC instant within the view's age budget.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Design (Browser and owner API), Test Plan AC-05
EVIDENCE: AC-05 already checks that the current CLI can withdraw the exact active grant while the preceding hub serves its original assets. This revision adds a second withdrawal of the active grant after the activation refusal without saying that the fixture seeds a new grant between checks.
PROPOSAL: Use one sequence with the preceding hub serving its original assets. Verify that activation refuses and leaves the grant active, then withdraw that grant with the current CLI.

### R-32

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: `bun tests/vh-adlc/workstream/verify.ts` at `9bf03f2c` passed the Chromium desktop and Firefox phone journeys. Firefox needed a content-sandbox override in its disposable profile. Chrome's 200 percent Page zoom setting produced a 720 CSS pixel viewport and document width, with keyboard focus on Needs you. A separate Mac Markdown preparation probe turned an example-only merge into a delivery. In the installed Chromium fixture, removing a focused evidence link moved focus to the page body.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not met
EVIDENCE: The installed verifier at `9bf03f2c` passed the preparation, publication replay and clock fixtures. A separate store probe advanced both clocks across the attempt deadline during report validation. Publication advanced the revision and wrote a receipt, and the next read was immediately Stale. Physical sleep across the report cutoff remains unverified.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: `hub prepare --markdown` at `9bf03f2c` dropped a wrapped choice, recommendation, reply and answer channel. In Chromium, a typed question's recorded recommendation was present in the view response and absent from the card. The automated fixtures passed scheduled link recovery, exact redirect and retired-link refusal checks. Signed-in Claude navigation, the actual Codex desktop handoff and physical sleep and wake remain unverified.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: The installed verifier at `9bf03f2c` passed the browser outbound-request assertions, opt-in and staging tests, and orchestration instruction checks. The current and preceding installed `publish <ledger>` commands exited 0 with byte-identical Markdown, which the preceding reader accepted. Full outbound monitoring and the ordinary status and dated-answer rehearsal with preparation enabled and disabled remain unverified.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: The installed verifier at `9bf03f2c` passed both marketplace installs, the credential and path checks, and the retired-port trials with TLS validation enabled. Firefox needed a content-sandbox override in its disposable profile. Live and stopped-state access checks from a separate non-admin account remain unverified in this review.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: not met
EVIDENCE: The server and store tests at `9bf03f2c` passed role, workstream, grant and receipt checks. A separate Unix-socket probe using current admin credentials and a different store ID returned 409 `scope_mismatch` and persisted a newer grant clock in the current store.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: Installed fixtures for `9bf03f2c` and `a6886b6f` reopened separate same-name stores with both receipt types intact. With fresh credentials, the current payload retained stale history and the original receipt. The old route returned 409 without a destination before and after new grant activation. Fresh publication and explicit pairing restored live links. A replacement store stayed empty through preparation and prior-store refusal, then recovered a dated delivery and decision with unknown history coverage after publication.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-01.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:143` matched the leading clause in “PR #200 merged in the example, but remains open in this workstream.” `hub prepare --markdown` emitted a dated delivery for PR #200 and generated a link to it.
PROPOSAL: Require the Reports entry to assert a completed delivery in the workstream. Add the example-only entry and a genuine dated merge as opposing cases.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-03.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:96` reads each decision bullet from one physical line. A Markdown decision with choice A on its first line and choice B, its recommendation and its answer channel on an indented continuation emitted only choice A and a null channel.
PROPOSAL: Parse the full decision list item before extracting its choices and answer details.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-03.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/dashboard.ts:494` suppresses the recorded recommendation text whenever a choice is marked recommended. In an installed Chromium fixture, the view response retained the recommendation's rationale and the card showed only the Recommended badge.
PROPOSAL: Render the recorded recommendation text alongside the choice badge when the report supplies both.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Dashboard and native links. AC-01.
EVIDENCE: In the installed Chromium fixture, a replacement report removed the focused delivery Source link and left `document.activeElement` on `BODY`. `plugins/vh-adlc/scripts/workstream/dashboard.ts:569` rebuilds the delivery list without checking focus.
PROPOSAL: Move focus to the Workstream queue heading when a report replacement removes a focused evidence link or other report control.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. Test Plan, AC-01 and AC-02.
EVIDENCE: `hub prepare` with one malformed `historyRange.start` bound exited 2 with `refused` and `invalid_report`. Neither output stream named `historyRange`. `plugins/vh-adlc/scripts/workstream/cli.ts:76` discards the validation field.
PROPOSAL: Report `historyRange` on refusal for an invalid bound while keeping report contents out of the diagnostic.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-02.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/hub-store.ts:140` samples the clocks before parsing and validating the prepared report. A controlled-clock probe crossed the deadline during that validation and still obtained a committed receipt at revision 1. The next view was immediately Stale.
PROPOSAL: Recheck observation time and attempt expiry inside the ordering guard after validation and before writing the report and receipt. Preserve exact receipt replay.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Browser and owner API. Design, Preparation and publishing. AC-06.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/hub-store.ts:136` persists the grant clock before `receipt()` checks the store ID at line 290. A wrong-store receipt lookup returned 409 but changed the persisted clock. The grant ID, publication and revision were unchanged.
PROPOSAL: Check the store selector before advancing the grant clock for requests that name a store. Verify that a wrong-store refusal leaves persisted state unchanged.

### R-33

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: The installed verifier for `eee113ce` passed the Chromium desktop and Firefox phone journeys, including exact Needs you membership. In a separate Mac Markdown fixture, the installed Chromium dashboard omitted two recorded deliveries and showed a dry-run merge as the latest delivery.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: The installed verifier for `eee113ce` passed the preparation, replay, conflict, and controlled-clock expiry checks. A separate disposable hub committed the exact report approved through the owner CLI in a PTY and returned it over HTTPS. The separate-UID transfers from routine and requested status passes and the physical sleep across a report cutoff remain unverified.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: In the installed Chromium fixture at `eee113ce`, a prepared Markdown question displayed Not recorded for its explicit target and revision. A second question lost both structured choices from its Markdown sublist. The browser also collapsed two spaces in an exact reply. The automated journeys passed scheduled recovery and retired-link refusal. Signed-in Claude navigation, the actual Codex desktop handoff, and physical sleep and wake remain unverified.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: At `eee113ce`, the browser journeys passed their outbound-request assertions and the preparation suite passed its disabled and staging checks. The current and preceding installed `publish <ledger>` commands produced byte-identical Markdown and readback. Full process-level outbound monitoring and ordinary status and dated-answer recording with preparation enabled and disabled remain unverified.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: The `eee113ce` verifier passed both marketplace installs, path and credential checks, and retired-port trials with TLS validation enabled. Firefox needed a content-sandbox override in its disposable profile. I did not observe the separate non-admin account checks while the hub was serving or stopped.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: not met
EVIDENCE: The store and server tests at `eee113ce` passed the route, role, grant, receipt, and wrong-store checks. Source inspection at `plugins/vh-adlc/scripts/workstream/hub-store.ts:136-149,248-282` found that a publish request with a mismatched report workspace or workstream can persist the grant clock and consume its attempt before the scope refusal. The transaction commits those changes when it returns the refusal.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: Installed payloads from `eee113ce` and `a6886b6f` reopened separate same-name stores with both receipt types intact. Old routes returned 409 without a destination before and after new grant activation. A newly approved publication and explicit pairing restored an eligible route. A separate new store stayed empty through preparation, refused prior-store selectors, and recovered a dated delivery and decision after PTY-confirmed publication. The store suite also passed prior-store write refusal with byte equality.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-01.
EVIDENCE: `hub prepare --markdown` and the installed Chromium dashboard omitted “PR #201 was merged into main after the checks passed” and “Delivered PR #202 to the workstream.” They accepted “The owner merged PR #203; correction: it was merged only in the dry run and remains open” and showed it as the latest delivery. The matcher at `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:140-156` accepts some leading clauses without checking the rest of the statement.
PROPOSAL: Recognize recorded merge and delivery forms and inspect the whole entry for corrections or qualifications before creating a delivery. Test the positive and negative forms through preparation and dashboard rendering.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-03.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:96-135,207-211` flattens nested list items and sets every prepared Markdown question's target to null. In the installed dashboard, an explicit `Target: PR #163 at 9d51f135` produced Not recorded for Target and Revision. A second question with `A` and `B` as bold sublist labels produced only a fallback reply row.
PROPOSAL: Preserve explicitly recorded targets and revisions and parse Markdown choice sublists before flattening display text.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. Design, Dashboard and native links. AC-03.
EVIDENCE: In installed Chromium, the reply node held `cookie: keep  current` in `textContent` and displayed `cookie: keep current` in `innerText`. Its computed `white-space` was `normal`. See `plugins/vh-adlc/scripts/workstream/dashboard.ts:499` and `plugins/vh-adlc/scripts/workstream/dashboard.css:305`.
PROPOSAL: Preserve the reply's recorded whitespace in the display while keeping long replies able to wrap. Check rendered text as well as the stored value.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Browser and owner API. Design, Preparation and publishing. AC-06.
EVIDENCE: `plugins/vh-adlc/scripts/workstream/hub-store.ts:254,270,280-282` advances the persisted grant clock and deletes the attempt before checking the report binding. Lines 136-149 commit those changes when the request returns `scope_mismatch`. The wrong-store byte-equality test covers a different selector.
PROPOSAL: Check the prepared report's binding before consuming the attempt or persisting grant state on a scope refusal. Check that the clock, attempt, report, and receipts remain unchanged on each binding mismatch.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-04.
EVIDENCE: The heading at `plugins/vh-adlc/references/orchestrate.md:135` places mandatory blocker reads, dependent-session notification, and permission-prompt reporting under the optional Dashboard report preparation step through line 171. The check at `tests/vh-adlc/check.test.ts:823-832` searches from that heading to the end of the file and accepts this placement.
PROPOSAL: Move the preparation subsection after the complete ordinary status procedure. Bound the structure check to the subsection and verify that the mandatory status steps remain outside it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, installed dashboard verification procedure.
EVIDENCE: The documented verifier stopped before the browser journeys in the review clone because `tests/vh-adlc/check.test.ts:739-749` tried to create `.tmp-adopter-scan` inside the checkout and received `EPERM`. The same commit passed all 156 tests and both browser journeys in a writable scratch clone with the original `origin/main` ref. The review clone's index checksum, refs, and clean status matched their initial values.
PROPOSAL: Create the adopter-scan fixture in an OS temporary directory so the documented verifier can run from a read-only review checkout.

### R-34

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: The installed Chromium desktop and Firefox phone journeys passed their queue and history checks. Running `hub prepare --markdown` on disposable Reports entries emitted a simulated merge as a delivery, omitted a real merge whose evidence linked to an anchor on the same PR, and labelled a delivery as a merge. Manual 200 percent browser zoom was not exercised.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: met
EVIDENCE: The preparation suite exercised routine and requested bundles without a hub. In a separate same-UID fixture, the installed CLI prepared and copied an opted-in report byte-for-byte, published it through a real owner PTY and Unix socket, and returned the exact report from the authenticated HTTPS view. The store and browser suites passed exact replay, conflict, expiry and state-label checks.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: Running `hub prepare --markdown` with a bold Recommendation label and a bold Reply in label put the reply into the recommendation and omitted the exact reply from both choices. Installed browser tests exercised fixture navigation, retired-link refusal and scheduled recovery. Signed-in Claude navigation, the actual Codex desktop handoff and physical sleep were not exercised.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: The installed browser journeys observed no unexpected page requests. The preparation suite exercised disabled and rejected inputs, and the preceding and current `publish <ledger>` commands produced byte-identical output with exit status 0. I did not observe a full status and dated-answer pass with preparation enabled and disabled, or monitor network activity across every process.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: Installed Chromium and Firefox journeys passed with TLS validation enabled, including zero HTTP requests reaching the three replacement listeners on the retired port. Chromium required the explicit full Chrome for Testing executable. Firefox required sandbox overrides in the disposable fixture after its first launch failed. The live and stopped-state checks from a separate non-admin UID were not exercised.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: In the installed fixture, wrong-workstream and wrong-role requests returned 404 and 403 across administrator actions, and a wrong-workstream browser read returned 404. The SQLite database stayed byte-identical. Real owner PTYs activated and withdrew grants and retrieved original receipts. The store suite passed old-grant publication and pairing refusals and stale-generation activation checks.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: I installed the reviewed payload and the preceding `a6886b6f` payload into disposable fixtures and used the same store name for each version. The current store stayed empty through preparation, refused a submission using the preceding store ID, and rebuilt through owner-confirmed publication. Both versions reopened with their reports and original publication and pairing receipts. Old routes returned 409 without a destination before and after a new grant was activated.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design > Preparation and publishing, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:151`
EVIDENCE: A dated `hub prepare --markdown` fixture said the owner merged PR #203 and then qualified it with “this was only a simulation.” The command emitted `pr-203` as a completed delivery. The dashboard renders that entry as recorded history.
PROPOSAL: Require the full Reports entry to assert a completed event before emitting a delivery. Cover a simulated merge and a genuine merge in the same regression check.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design > Preparation and publishing, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:192`
EVIDENCE: `hub prepare --markdown` omitted a recorded merge whose evidence link ended in `/pull/202#event-42`. The same fixture retained a second recorded merge linked to the bare PR path. The adapter compares the entire evidence URL with the generated PR URL.
PROPOSAL: Compare the repository and PR path so an anchor on the same PR preserves the delivery. Keep refusing evidence that names a different PR or repository.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design > Preparation and publishing, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:198`
EVIDENCE: `hub prepare --markdown` turned “Delivered PR #202 to the workstream” into a delivery titled `PR #202 merged`. The source entry records delivery and makes no merge claim.
PROPOSAL: Carry the recorded event type into the delivery title. Use “merged” only when the source records a merge.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: AC-03, Design > Preparation and publishing, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:126`, `plugins/vh-adlc/scripts/workstream/decision-choices.ts:27`
EVIDENCE: A Markdown question with `**Recommendation:** A.` and `**Reply in "Worker":** "cookie:  keep".` prepared successfully. Neither choice had an exact reply, and the recommendation contained the reply with its double space collapsed. The unbolded control marked choice A recommended and preserved both spaces.
PROPOSAL: Parse the recommendation and answer labels when their punctuation is inside Markdown emphasis. Preserve the exact reply on the recorded choice.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > Installed dashboard verification procedure, `plugins/vh-adlc/scripts/workstream/README.md:213`, `tests/vh-adlc/workstream/fixtures/hub-browser.mjs:66`
EVIDENCE: The documented clean Playwright 1.65.1 setup built both packages and passed 159 tests, then Chromium failed its first HTTPS navigation with `ERR_CERT_AUTHORITY_INVALID`. The Chromium journey passed against the same candidate and fixture trust after `WORKSTREAM_CHROMIUM` selected the full Chrome for Testing executable.
PROPOSAL: Have the verifier select the full Chromium executable used by the profile trust fixture. Verify that the documented setup reaches the browser journey with certificate validation enabled.

### R-35

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: At `5878dcb6`, the installed Chromium desktop and Firefox phone journeys passed their queue and history checks. In a separate `hub prepare --markdown` run, a dated report recorded that PR #200 merged and PR #201 remained open. Preparation omitted PR #200, and the installed dashboard showed the older PR #199 as the latest delivery. The 200 percent browser zoom check remains unverified.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: At `5878dcb6`, the installed CLI prepared routine and requested bundles with the hub stopped. The private copy matched the prepared bytes and SHA-256. A real owner PTY declined one publication, then approved the exact bytes in a separate invocation. The installed hub returned the receipt and the authenticated dashboard showed the report. The store and browser suites passed replay, conflict and simulated expiry checks. Transfer across separate UIDs and physical sleep across the report cutoff remain unverified.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: At `5878dcb6`, `hub prepare --markdown` received a question with Keep and Park choices, each with a recorded reply. The installed dashboard showed Keep and a generic reply row. Park, its reply and the recommendation were absent. The browser fixtures passed scheduled link recovery and retired-route refusal. Signed-in Claude navigation, the actual Codex desktop handoff and physical sleep remain unverified.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: At `5878dcb6`, the installed browser journeys recorded zero unexpected page requests. The preceding and current `publish <ledger>` and `read <ledger>` commands exited 0 with byte-identical output. The procedure and its checker place preparation after the ordinary status work. A full status and dated-answer pass with preparation enabled and disabled, and network monitoring across all relevant processes, remain unverified.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: At `5878dcb6`, `bun tests/vh-adlc/workstream/verify.ts` passed 159 tests and the Chromium desktop and Firefox phone journeys with certificate validation enabled. Neither browser sent HTTP requests to the three replacement listeners on the retired port. The first Firefox launch failed at sandbox initialization. The passing rerun disabled Firefox child sandboxing in the disposable fixture. Live and stopped-state checks from a separate non-admin UID remain unverified.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: At `5878dcb6`, the server and store suites observed wrong-role and wrong-scope refusals, unchanged state on binding refusals, and rejection of retired-grant publication and pairing. In a separate installed fixture, owner PTYs activated and withdrew a grant over the Unix socket. The original publication receipt remained available to the administrator after withdrawal.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: The installed `5878dcb6` and `a6886b6f` payloads used the same short store name and each reopened its original publication and pairing receipts. The preceding database stayed byte-identical while inactive. After restart the current dashboard retained the report as Stale, and the old route returned 409 before and after new-grant activation. A separate empty store rejected the prior submission and rebuilt its dated history and decisions through owner-confirmed publication.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design > Preparation and publishing, Test Plan > AC-01, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:161-172`
EVIDENCE: The fixture entry “The owner merged PR #200. PR #201 remains open.” produced no delivery for PR #200. The qualification check applies “remains open” to the entire entry, so the dashboard displayed PR #199 as the latest delivery.
PROPOSAL: Apply corrections and qualifications to the delivery they describe. Add a preparation check that retains a recorded merge when the same entry separately names another open PR.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-03, Design > Preparation and publishing, Design > Dashboard and native links, Test Plan > AC-03, `plugins/vh-adlc/scripts/workstream/decision-choices.ts:27-32`
EVIDENCE: A Markdown question with nested Keep and Park choices and a reply on each choice produced Keep and “Reply recorded in the ledger” in the installed dashboard. The parser stops at the first reply and discards the following choice, its reply and the recommendation.
PROPOSAL: Parse the choice boundaries before extracting replies. Preserve each reply with its choice, and verify that both choices and the recommendation survive preparation and rendering.

### R-36

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: At `14cf9ebb`, the installed Chromium desktop and Firefox phone journeys passed their queue and history checks. In a separate fixture, `hub prepare --markdown` received a dated entry recording both a merge and a delivery. The installed Chromium dashboard showed the merge and omitted the delivery. The 200 percent browser zoom rehearsal remains unverified.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: At `14cf9ebb`, the installed CLI prepared routine and requested bundles before the hub started. The private copy matched the prepared bytes. A real owner PTY declined one publication, then approved the exact report in a separate invocation, and the dashboard showed it. The store and browser suites passed replay, conflict and expiry checks. Transfer across separate UIDs and physical sleep across the report cutoff remain unverified.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: At `14cf9ebb`, the installed Chromium dashboard showed both lettered choices from a prepared Markdown question. Choice A retained its exact reply and choice B lost its recorded reply. The browser fixtures passed scheduled link recovery and retired-route refusal. Signed-in Claude navigation, the actual Codex desktop handoff and physical sleep remain unverified.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: At `14cf9ebb`, the installed browser journeys recorded zero unexpected page requests. The current and preceding packages produced byte-identical `publish <ledger>` and `read <ledger>` output and all four commands exited 0. The suite exercised disabled and rejected preparation. A full status and dated-answer pass with preparation enabled and disabled, and network monitoring across the hub, preparer and publisher, remain unverified.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: At `14cf9ebb`, the installed verifier passed 161 tests and both browser journeys with TLS validation enabled. Neither browser sent an HTTP request to the three replacement listeners on the retired port. Firefox first failed at sandbox initialization and passed with child sandboxing disabled in the disposable fixture. Live and stopped-state checks from a separate non-admin UID remain unverified.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: At `14cf9ebb`, the server and store suites passed role and scope refusals, byte-identical state on binding refusals, and rejection of retired-grant publication and pairing. In a separate installed fixture, owner PTYs activated and withdrew a grant over the real Unix socket. Publication and pairing were refused without an active grant. The administrator retrieved the original publication receipt after withdrawal.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: The installed `14cf9ebb` and `a6886b6f` packages each reopened their own same-named store with both receipt types intact. A working current link returned 409 without a destination after restart and again after grant activation. The authenticated view retained the report as Stale. A separate empty store rejected a prior-store submission and rebuilt from a newly prepared report confirmed in an owner PTY.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design > Preparation and publishing, Test Plan > AC-01, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:168-180`
EVIDENCE: A dated Reports item read “PR #514 was merged. Delivered PR #515 to the workstream.” The installed dashboard showed `PR #514 merged` and had no delivery for PR #515. The standalone event checks examine only the first clause.
PROPOSAL: Recognize each explicitly recorded event in a dated item and apply qualifications to the event they describe. Add a check that both entries reach delivery history.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-03, Design > Preparation and publishing, Design > Dashboard and native links, Test Plan > AC-03, `plugins/vh-adlc/scripts/workstream/decision-choices.ts:52-63,79-84`
EVIDENCE: A Markdown question gave choices `A:` and `B:`, each with an exact reply in the same recorded answer channel. The installed dashboard displayed `release:  keep` under A and no reply under B. The per-choice parser skips lettered options and the fallback preserves only the first unassigned reply.
PROPOSAL: Attach exact replies to their enclosing lettered choices while preserving support for a separate question-level reply. Verify both reply strings in the prepared report and rendered dashboard.

### R-37

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design > Preparation and publishing, Design > Dashboard and native links, AC-09, Test Plan > AC-09, Tasks > T29 and T30
EVIDENCE: The design promises same-repository links and checks the destination repository only when `referenceRepository` is present. The plain Markdown path builds numbered references from the ledger repository, then omits `referenceRepository`. The publisher and hub accept that report under the existing rules, and the dashboard builds links for those numbers using the destination repository. A report from one repository can therefore show its states beside another repository's items. The AC-09 mismatch proof leaves plain Markdown and older report shapes outside that comparison. `markdown-ledger.ts:328-351`, `hub-publisher.ts:259-271`, `hub-store.ts:279-284`, `dashboard.ts:456-479`.
PROPOSAL: Bind newly prepared Markdown reference facts to their source repository in both modes. Define which links and states an older report can display when its source repository is unknown, and test a colliding item number through preparation, publication and rendering.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing, Design > Dashboard and native links > Per choice, AC-03, Test Plan > AC-03 and AC-09, Tasks > T30
EVIDENCE: The choice-channel revision defines a common channel and a per-choice channel. It leaves the display and fallback undefined when a typed report provides both, or when only some exact replies have a channel. Validation accepts both fields together, and the dashboard shows the common channel as its header whenever present. The Markdown adapter also promotes a channel named on only one choice to the question level when it finds no other named channel. The current two-channel fixture would pass in both cases. `ledger.ts:99-129`, `markdown-ledger.ts:138-156`, `dashboard.ts:554-570`, `hub-report.test.ts:118-132`.
PROPOSAL: Define the effective channel for each exact reply, when a channel is genuinely common, and the label for a reply with no recorded destination. Check mixed overrides, one named and one unassigned reply, and two replies that share a channel.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing, Design > Dashboard and native links, AC-03, Test Plan > AC-03
EVIDENCE: The report contract requires recorded actions and what each choice authorizes. The orchestrator's procedure also calls for that distinction. The Markdown adapter populates a title, reason, target and choices, but `decisionChoices` has no authorization field. The AC-03 row exercises Markdown choice text and reply channels without requiring a separately recorded authorization to survive as part of the correct choice. `orchestrate.md:190-194`, `markdown-ledger.ts:124-160`, `decision-choices.ts:1-5,46-70`, `ledger.ts:104-115`.
PROPOSAL: Specify how the Mac ledger carries a decision's action and each choice's authorization. Verify that both survive preparation and appear beside the correct question or choice in the installed dashboard.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing, Design > Dashboard and native links, AC-09, Test Plan > AC-09, Tasks > T28 and T29
EVIDENCE: The AC-09 revision checks a bare number with a supplied kind and a merge directive with a revision. It leaves a bare number without a known kind undefined. The dashboard currently links that number as an issue. It also lets a prose kind override a supplied kind and then drops the supplied state from the icon. The typed consistency rule only checks structured references, so both rendering choices can pass the current proof. `ledger.ts:208-221`, `dashboard.ts:450-479`.
PROPOSAL: Define when prose identifies a work item, how a supplied kind affects a conflicting mention, and when a bare number stays text. Check the exact destination and accessible state for each case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing, Design > Dashboard and native links > All, Finished and Archived, AC-01 and AC-09, Test Plan > AC-01 and AC-09, Tasks > T28 and T29
EVIDENCE: The archive revision excludes archived sessions from ordinary counts and allows explicit `archived: false` alongside the older text fallback. The proof checks row membership and current questions. It leaves the metric values and precedence between an explicit false flag and archived-looking text untested. The browser fixture checks the rows under All, Finished and Archived without comparing the ordinary counts. `docs/specs/workstream-gui.md:352-354,550-563,653,660`, `hub-browser.mjs:121-140`.
PROPOSAL: State that the explicit flag governs when present. Verify ordinary counts and filter membership with an archived row, a row using the text fallback, and an explicit false flag on archived-looking text.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing, Design > Dashboard and native links, AC-01 and AC-03, Test Plan > AC-01 and AC-03, Tasks > T14, T15 and T19
EVIDENCE: The design makes display IDs local to a report and sends focus to the queue heading when a new publication removes the focused control. The Markdown adapter assigns session IDs by row position. On a replacement publication the dashboard restores a queue summary's focus using that ID, which can now identify a different session if the first row was removed or reordered. The proof exercises a removed question and a history link, leaving this queue path unchecked. `markdown-ledger.ts:92-94`, `dashboard.ts:603-624,627-662`, `hub-browser.mjs:302-310`.
PROPOSAL: Define focus recovery for session controls across a replacement publication. Verify that a different session reusing the old report-local ID does not inherit focus.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing, AC-02 and AC-04, Test Plan > AC-02 and AC-04, Tasks > T6 and T7
EVIDENCE: The design says the completed private copy is verified before it becomes available to the publisher. The copy helper verifies the source bytes, then opens and writes the final destination directly. If the copy process is interrupted during that write, the destination can remain incomplete and a retry using that path is refused because it already exists. The interruption proofs stop preparation around its exchange rename, leaving the owner-side copy interruption unchecked. `hub-transfer.ts:250-289`, `README.md:181-187`.
PROPOSAL: Define which owner-side file is safe to use after an interrupted copy and how to retry. Verify that an interruption leaves no publishable partial copy and preserves the selected exchange bundle.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design > Browser and owner API, AC-06, Test Plan > AC-05 and AC-06, Tasks > T16, T17 and T25
EVIDENCE: The compatibility contract lets the current CLI withdraw the exact grant the owner confirmed on a preceding hub. AC-05 requires a successful withdrawal, and AC-06 covers an activation race. Neither row requires the preceding hub to replace the grant while the withdrawal confirmation is pending. The current CLI test covers a synthetic metadata replacement, while the preceding-hub procedure can pass without checking this race on the installed predecessor. `docs/specs/workstream-gui.md:231-238,657-658`, `hub-cli.test.ts:217-237`.
PROPOSAL: Hold the current CLI at the withdrawal prompt, replace the grant on the preceding hub, then confirm. Require a conflict and verify that the replacement grant stays active.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design > Dashboard and native links, AC-02 and AC-03, Test Plan > AC-02 and AC-03, Tasks > T18 and T19
EVIDENCE: AC-02 compares Last read while both clocks are frozen but does not require the frozen UTC value to differ from the retained timestamp. A handler can stamp the frozen value before discarding the superseded response and still pass. The newer-response-first instructions check text, label and links but omit Last read. The browser fixture already uses distinct times for two success cases, so the proof can specify that discriminator directly. `docs/specs/workstream-gui.md:515-523,536-537,654-655`, `hub-browser.mjs:197-246`.
PROPOSAL: Require the UTC value at delivery of each superseded result to differ from the retained Last read value. Compare the retained timestamp after both successes and failures, including when the newer read completes first.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter > covers, Test Plan > installed dashboard verification, Tasks > T5, T16 and T17
EVIDENCE: The aggregate verifier reports the candidate SHA but runs the prototype test and `tests/vh-adlc/check.test.ts` from the working tree. It checks Git status only for the package paths and `tests/vh-adlc/workstream`. A changed copy of either other test can influence the result attributed to the commit. The `covers` list also omits the prototype test and its local imports and fixtures, which the verifier uses for the legacy behavior check. `verify.ts:18-20,29-36,53-62`, `docs/internal/prototypes/workstream-page/ledger.test.mjs:1-9`.
PROPOSAL: Run all proof inputs from the selected snapshot, or check every proof input for working-tree changes before reporting the commit. Include the prototype proof inputs in `covers` if they remain part of the aggregate check.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > installed dashboard verification, Tasks > T17
EVIDENCE: The documented aggregate setup lists TypeScript and Playwright paths. Its required plugin checker also needs Go on PATH and network access under `AGENTS.md`, and its marketplace assertion requires a readable `origin/main` ref. A committed checkout with the dependencies in the dashboard setup can fail before the browser journeys because the baseline ref is missing. `README.md:239-261`, `verify.ts:53-61`, `tests/vh-adlc/check.test.ts:205-214`.
PROPOSAL: Document the aggregate command's Git baseline, Go and network prerequisites, or give the dashboard proof a self-contained verification path and name the separate plugin check.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Test Plan > installed dashboard verification, Tasks > T17, T19, T28, T29 and T30
EVIDENCE: The summary says the installed candidate passed local desktop and phone checks and that the owner verified the account boundary. The separate-account record names `66f89da4`, the queue browser proof names `0c24ba9e`, and T30 introduces the repository-binding and distinct-channel changes without an installed verification record at the reviewed commit. The summary describes the new behavior beside those results without identifying which candidate each result covers. `docs/specs/workstream-gui.md:24-30,63-68,695-707,728-733`.
PROPOSAL: Name the revision covered by each earlier rehearsal and state which installed checks remain for the repository-binding and reply-channel changes before acceptance.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Design > Preparation and publishing > command records, Design > Dashboard and native links > mutation recovery, Tasks > T13
EVIDENCE: The command-record text says the commands are `prepare`, `publish` and `receipt`. The same design relies on `copy`, `activate`, `withdraw`, `pair`, `unpair` and `status`, including an `unconfirmed` record for owner mutations. These commands also emit versioned records in the export. `docs/specs/workstream-gui.md:467-475,618-625`, `cli.ts:91-107`, `hub-publisher.ts:218-220,239-251,276-280,323-353`.
PROPOSAL: Label the table as the preparation and publication record contract. Document or link the owner administration and copy records where their procedures use them.

### R-38

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context > Owner summary, Design > Preparation and publishing > question and reply channels, AC-03, AC-04 and AC-08, Test Plan > AC-03, AC-04 and AC-08, Tasks > T30 and T31
EVIDENCE: Scope keeps the existing Markdown reader in use and says, “Not handled: remote ingress, automatic publication, remote enrollment, direct chat sends, moving the durable ledger, or importing private history.” I passed the same question with replies to Worker and Coordinator through both readers. Private preparation kept both destinations. The legacy reader kept both exact replies, dropped both destinations and assigned `Orchestrator chat`. The legacy send route accepts that fallback for any configured chat. An owner can therefore send one choice to a chat outside its recorded authorization. See `markdown-ledger.ts:138-160,359-375`, `ledger.ts:33-35` and `reader.ts:147-159`.
PROPOSAL: Keep the question readable in the legacy reader and disable sending whenever it cannot enforce the individual reply destination. Verify that result with the same Markdown in both entry points and a disposable sender.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary and Product feature list, Scope, Design > Browser and owner API > store binding and first setup, Design > Preparation and publishing > Markdown repository binding, AC-02, AC-08 and AC-09, Test Plan > AC-05, AC-08 and AC-09, Tasks > T27 and T31
EVIDENCE: The new plain Markdown rule requires a matching `--repository` for every Markdown publication, even with no GitHub observations. The first-launch command in the CLI guide omits it and describes adding it to enable links. Following that command saves a null repository in the store and makes the prepared Markdown report unpublishable there. Restarting with the missing option then fails the saved binding check. See `README.md:108-115,162-165`, `hub-publisher.ts:265-271` and `hub-store.ts:79-85`.
PROPOSAL: Put the matching repository in the first-launch command for the Mac ledger and explain that a store created without it needs a different name. Rehearse first setup through to the first successful Markdown publication using those instructions.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > GitHub observations and Markdown binding, Design > Dashboard and native links > GitHub state icons, AC-09, Test Plan > AC-09, Tasks > T28 through T31
EVIDENCE: With an empty observation list, I prepared a Markdown row whose next step was “Check whether PR #42 is open.” Preparation emitted `pull-request`, `42`, `open`. The same inference scans all session columns. The specification distinguishes supplied observations from inferred states but leaves the inference rule undefined, so the proof can pass while a question becomes an observed status. See `markdown-ledger.ts:278-308,332-353`.
PROPOSAL: Define which ledger statements can establish a reported state and when an unchecked or conflicting mention stays unknown. Test a next-step question with no observation, then supply a real observation and verify the icon changes accordingly.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > repository-bound links and reference precedence, Design > Dashboard and native links > GitHub links, AC-09, Test Plan > AC-09, Tasks > T28 through T31
EVIDENCE: The new precedence rule gives the recorded kind to mentions of a number, while the link rule also preserves explicit same-repository URLs. The spec leaves a conflicting explicit URL undefined. The dashboard follows its literal path and shows a neutral icon, while the shorthand for the same number follows the recorded kind and state. The merge-directive test also uses PR #163, which already has a structured reference, so it passes without the directive fallback. See `dashboard.ts:451-479`, `private-hub.mjs:140-154` and `hub-browser.mjs:124-134`.
PROPOSAL: Define the destination and icon when an explicit URL and the recorded kind disagree. Verify that case separately from a revision-bound merge directive whose number has no structured reference.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Product feature list > Private Mac queue, Design > Preparation and publishing > recorded deliveries and history, AC-01 and AC-08, Test Plan > AC-01 and AC-08, Tasks > T22 and T23
EVIDENCE: I prepared two dated entries that recorded delivery of PR #41 on November 25 and its merge on November 26. The report contained only the November 25 delivery. The adapter keeps the first event for each PR number, so reversing those source entries changes the retained date and event. The design specifies ordering and unique delivery IDs but gives no rule for distinct events involving the same PR. See `markdown-ledger.ts:201-221,239-267`.
PROPOSAL: Define whether distinct completed events for one PR produce separate entries or one outcome under a stated precedence rule. Verify both input orders and check the retained event dates and evidence.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > question action and choice authorization, AC-03, Test Plan > AC-03, Tasks > T31, CLI guide and orchestration reference > dashboard report preparation
EVIDENCE: The new rule says to put `Authorization:` in the final clause before the reply. I prepared `A: Keep this, Authorization: Update the guide. Reply in "Worker": "keep".` The report kept the authorization in generic detail and emitted no `authorization` field. The parser needs a newline or specific preceding punctuation, which the spec and procedure do not name. The proof exercises the period form only. See `decision-choices.ts:3-5,69-74` and `hub-report.test.ts:351-364`.
PROPOSAL: Document a precise field boundary and give a complete choice example, or accept the inline forms the rule describes. Verify that the authorization appears separately beside the correct choice.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > bundle selection and private copy, AC-02, Test Plan > AC-02, Tasks > T6, T7 and T31, CLI guide > Prepare and publish a report
EVIDENCE: The revised copy procedure tells the owner to confirm a bundle path and checksum, then runs `hub copy` with the path only. The copy validates the checksum it reads from the exchange at copy time. If the harness replaces the report and checksum together after selection, the copy can succeed with a different digest. The later publication preview still applies. The interrupted-copy test never compares a successful copy to a digest retained before the copy started. See `README.md:183-192`, `hub-transfer.ts:250-292` and `hub-prepare.test.ts:248-282`.
PROPOSAL: Compare the verified copy to the checksum the owner selected before handing it to the publisher. Exercise replacement of both source files between selection and copy.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design > Runtime, trust and installation > atomic selection and interrupted updates, Design > Browser and owner API > rollback, AC-05 and AC-08, Test Plan > AC-05, Tasks > T16 and T17, CLI guide > installation recovery
EVIDENCE: An interruption after the installer moves a payload to `versions/<revision>` and before it seals that directory can leave the old selection usable but strand the new revision. A fresh install of the same revision enters the existing-directory branch and refuses its unsealed mode. The guide tells the owner to finish a fresh install and gives cleanup steps only for the update lock and `.install.*` directory. The test creates a differently named interrupted stage. See `launch.sh:88-95,217-231`, `README.md:57-62` and `hub-install.test.ts:90-100`.
PROPOSAL: Seal the verified payload before moving it into its final revision directory, or specify safe recovery for that exact inactive directory. Verify that retrying the same revision works and preserves the old selection.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > command records and refusal reasons, AC-02, Test Plan > AC-02, Tasks > T6 and T31, CLI guide > transfer and administration records
EVIDENCE: The revised command-record section sends copy readers to the CLI guide, then says invalid input or file checks use `invalid_report`. `hub copy` emits `invalid_bundle`, and the CLI guide names `refused` without its reason. A caller cannot derive the expected reason from the two contracts. See `cli.ts:91-106` and `README.md:240-243`.
PROPOSAL: Name the copy-specific refusal reason in both places and assert it alongside the exit code for a failed file check.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter > covers, Test Plan > AC-04 and installed dashboard verification, Tasks > T5, T16, T17 and T31
EVIDENCE: This revision removed the aggregate verifier's direct invocation of the prototype suite. The remaining workstream suite still reads the prototype's `initial.json`, `clear-startup-probe.json` and `ledger.md` from the working tree. Those files are outside both `covers` and the verifier's Git status check. A fixture edit can therefore change the result attributed to the checked-in candidate. See `verify.ts:18-20,29-36,53-62` and `reader.test.ts:5-10`.
PROPOSAL: Include the remaining proof fixtures in `covers` and source them from the tested snapshot, or check them for working-tree changes before reporting the commit.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design > Runtime, trust and installation, Design > Browser and owner API > first start and trusted HTTPS, AC-05, Test Plan > AC-05 and installed dashboard verification, Tasks > T14 through T17
EVIDENCE: The aggregate checks the launcher with `exec --help`, then starts the browser fixture by importing `startHub` directly. Its CONNECT proxy maps the advertised hostname to `127.0.0.1`, and Firefox receives a local-domain preference. The journey can pass while the documented launcher or an ordinary browser fails to reach the printed URL. The runner also imports the checkout's legacy reader and ledger before branching into installed-hub mode. See `verify.ts:45-61`, `browser-smoke.mjs:5-14`, `private-hub.mjs:33-49` and `hub-browser.mjs:47-80`.
PROPOSAL: Add a first-start proof that runs the installed CLI in a disposable terminal and opens its printed URL in a browser with the documented trust setup and ordinary name resolution. Move the legacy imports into the legacy journey so the installed journey can run independently.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background
EVIDENCE: The Background identifies the owner, one interrupted decision and the lack of a measured frequency. It does not say whether the interruption cleared on its own or what delay or manual recovery finding the native chat imposed. Those facts determine the harm of the case used to justify the first milestone.
PROPOSAL: Record what the owner had to do, what remained blocked until then and what is known about the cost. Keep unknown frequency or duration explicit.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Background and Product feature list, Scope, Design > Browser and owner API > grant lifecycle, Design > Preparation and publishing > attempts and receipts, Open Questions
EVIDENCE: The Background compares the dashboard with a GitHub issue and defers multi-device authentication. It gives no reason the local, owner-reviewed milestone needs grant generations, publication attempts and durable receipts. An owner-run private reader of one immutable, owner-selected report with pairings tied to that report's digest can show the same current questions and exact native destinations. The documented Cookie wait example does not identify a recovery need that requires the extra protocol.
PROPOSAL: Ask the owner whether receipt-based publication recovery belongs in the first milestone. Record the failure the owner needs to recover from if the protocol stays, or use the simpler owner-selected report design with the same privacy and pairing checks.

### R-39

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design > Runtime, trust and installation, Design > Browser and owner API > first setup and rollback, AC-05 and AC-08, Test Plan > AC-05 and installed dashboard verification, Tasks > T16 and T17
EVIDENCE: The change after R-38 seals the staged payload with mode `0500` before moving it between parent directories (`launch.sh:217-225`). Both installation tests in a writable scratch copy of the export failed on that move with `Permission denied`. A separate macOS filesystem probe reproduced errno 13 for a cross-parent rename of a mode `0500` directory and successfully renamed the same directory within its parent. A fresh install never reaches selection or hub startup.
PROPOSAL: Stage the payload as a sibling of its final version directory so it can be sealed and renamed within one parent. Verify a fresh unprivileged installation and an interrupted retry of the same revision.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context > Owner summary, Scope, Design > Preparation and publishing > question and reply channels, AC-03 and AC-04, Test Plan > AC-03 and AC-04, Tasks > T32, CLI guide > Open a chat or send a reply
EVIDENCE: The change after R-38 requires a named channel for legacy Markdown sends, but `markdown-ledger.ts:10-15,138-160` collapses whitespace in the channel before `reader.ts:152-159` checks it. With a recorded channel of `Release  Review` and a configured disposable sender named `Release Review`, the reader returned 202 and queued the reply. Both labels are valid under `replies.ts:15-24`. The recorded destination did not authorize that send.
PROPOSAL: Keep the recorded channel identity separate from display formatting and refuse ambiguous matches. Test two valid channel names that normalize to the same display text and require zero queued replies to the other destination.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design > Preparation and publishing > legacy Markdown reader, AC-03, Test Plan > AC-03 and installed dashboard verification, Tasks > T32
EVIDENCE: The change after R-38 requires the reader to refuse sends for missing channels. The aggregate still runs `replies.test.ts:8-24,59-66`, whose successful-send fixture has no channel and expects one accepted send from two concurrent requests. Running that test directly against the export returned `[409, 409]` where the test requires `[202, 409]`. A reader that follows the revised rule fails the required proof.
PROPOSAL: Give the concurrent-send positive control an explicit channel matching its configured sender. Keep a separate missing-channel case that requires refusal and verifies nothing was queued.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope, Design > Preparation and publishing > question and reply channels, AC-03 and AC-04, Test Plan > AC-03 and AC-04, Tasks > T31 and T32
EVIDENCE: I prepared a Markdown question with `continue` recorded for Worker on one choice and Coordinator on another. The private preparer retained both choices. The legacy reader threw `Duplicate exact reply` from `ledger.ts:378-379`, and `reader.ts:100-124` turns that failure into a stale or unavailable view. The mixed-channel proof can pass with distinct reply text while this valid question makes the whole current ledger unreadable in the legacy reader.
PROPOSAL: Keep both choices readable and sending disabled when the same reply text is recorded for different channels. Use the same Markdown input to verify both readers.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > question targets and repository-bound links, Design > Dashboard and native links > GitHub links, AC-03 and AC-09, Test Plan > AC-03 and AC-09, Tasks > T28 through T32
EVIDENCE: I prepared a Markdown decision whose target explicitly linked to PR 42 in a different repository. `markdown-ledger.ts:130-134` reduced the target to `PR #42`. After publication, Chromium rendered that target as a link to PR 42 in the configured repository. The test for an inert external link in history can pass while a question visibly points to the wrong work item.
PROPOSAL: Preserve an explicit target's repository through preparation and keep a foreign target inert. Test a Markdown question with an explicit foreign target and a colliding local PR number.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > GitHub reference inference, Design > Dashboard and native links > GitHub state icons, AC-09, Test Plan > AC-09, Tasks > T28 through T32
EVIDENCE: With no supplied observations, I put `Check whether PR #42 is open` in a session's State cell. Preparation emitted `open` for the PR. The parser at `markdown-ledger.ts:298-311` matches the status phrase inside the question. The test added after R-38 puts the question in Next step, so it passes without checking whether the State cell contains an assertion.
PROPOSAL: Specify which unambiguous State statements establish a fallback status. Add a State-cell question that remains unknown, followed by a supplied observation that establishes the status.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > recorded deliveries and history, AC-01 and AC-09, Test Plan > AC-01 and AC-09, Tasks > T22, T23 and T32
EVIDENCE: Design gives a recorded merge precedence over another completed event on the same day. I prepared one dated Reports entry containing `Delivered PR #42 to the workstream. PR #42 was merged.` The report kept only `PR #42 delivered`. The first-event rule inside an entry at `markdown-ledger.ts:211-217` runs before the precedence comparison at lines 262-267. The proof added after R-38 reverses separate dated entries, so it misses this case.
PROPOSAL: Apply the same-day precedence within a Reports entry and across entries. Verify both clause orders and the retained event's date and evidence.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > GitHub reference precedence, Design > Dashboard and native links > GitHub links, AC-09, Test Plan > AC-09, Tasks > T28 through T32
EVIDENCE: Design calls for known state beside issue and PR links. In Chromium, a question with a same-repository PR as its sole Source link showed no status icon even though the report explicitly recorded that PR as open. `dashboard.ts:503-505` renders evidence links without passing the reference to the status renderer. The current proof can find an icon on a separate mention and miss the Source link.
PROPOSAL: Apply the reference state rule to explicit evidence links. Verify a Source link whose PR or issue is not mentioned anywhere else in the visible question or history entry.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design > Runtime, trust and installation, Design > Browser and owner API > trusted HTTPS and first setup, AC-05, Test Plan > AC-05 and installed dashboard verification, Tasks > T14 through T17
EVIDENCE: The change after R-38 moved the legacy imports out of the installed browser journey. The aggregate still invokes the launcher only with `exec --help` (`verify.ts:47-62`), and the browser fixture calls `startHub` directly (`private-hub.mjs:33-49`). The fixture also supplies a loopback proxy and a Firefox DNS preference (`hub-browser.mjs:47-80`). Those paths can pass while the installed `hub serve` command or ordinary browser resolution of its printed hostname fails.
PROPOSAL: Add a first-start proof that provisions a fresh store through the owner instructions, starts the installed command in a disposable terminal and opens its printed URL with ordinary name resolution and certificate validation.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan > installed dashboard verification, Tasks > T16 and T17, CLI guide > Verify the installed private dashboard
EVIDENCE: `verify.ts:24-28` rejects a child only when `exitCode` is truthy. On the review runtime, a child terminated by SIGTERM returned `exitCode: null`, `signalCode: "SIGTERM"` and `success: false`. A signalled type check, test runner or browser journey can therefore be followed by the verifier's success message at line 64.
PROPOSAL: Require a successful child exit and report its signal or startup failure separately. Verify that terminating a required child prevents the aggregate from reporting success.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > publication recovery and command records, AC-02 and AC-06, Test Plan > AC-02 and AC-06, Tasks > T12 and T13
EVIDENCE: The AC-02 proof says to distinguish loss before and after commit with a separate receipt lookup. Design correctly says `not_found` means absent at lookup time and a pending request can still commit. The proof does not establish that the request has stopped before treating absence as evidence of loss before commit.
PROPOSAL: Hold a still-pending write, verify that lookup initially returns `not_found`, then release it and verify its receipt. For the definite no-commit case, stop or fence the original request before asserting continued absence.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter > covers, Design > Runtime, trust and installation, AC-05, Test Plan > AC-05 and installed dashboard verification, Tasks > T16 and T17
EVIDENCE: `launch.sh:192-207` validates every entry under `plugins/vh-adlc`, and `verify.ts:18-38` checks and archives the entire payload. The `covers` list names only selected paths inside it. A change elsewhere in the payload, such as a new symlink that the installer refuses, can break a first install without making the feature review stale.
PROPOSAL: Cover the complete payload the installer validates, or establish a narrower package boundary and use it in both the installer and the verifier.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Browser and owner API > trusted HTTPS and grant lifecycle, Design > Dashboard and native links > wake recovery, AC-03 and AC-05, Test Plan > AC-03 and AC-05, CLI guide > Configure trusted HTTPS and start the hub
EVIDENCE: The CLI guide requires a restart before the leaf certificate expires, and `hub-server.ts:101-104` sets the leaf lifetime to one day. The summary describes a grant that lasts until withdrawal or shutdown and wake recovery for a current report, but omits the certificate cutoff. A report published near that cutoff can remain eligible while a browser that establishes a new TLS connection after wake cannot reach the hub. Both planned sleep rehearsals vary report age without covering certificate age.
PROPOSAL: State the supported run lifetime and recovery procedure beside the wake and grant rules. Verify what the owner sees when a trusted connection is re-established after leaf expiry while the report is still eligible.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Tasks > T32, Test Plan > AC-02, AC-03, AC-05 and AC-09
EVIDENCE: T32 puts the reader, transfer, installer and proof changes into one unchecked task. It gives no preceding failing-test task for the new channel, selected-digest or install behavior, and its done condition names no concrete check. The pinned feature-document convention requires a check for each task and orders the failing test before the change.
PROPOSAL: Split the unchecked work by behavior. Name the failing test before each change and the command or observation that closes the implementation task.

### R-40

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > choice authorization, AC-03, Test Plan > AC-03, Tasks > T31 and T33, workstream README > Prepare and publish a report, orchestration reference > Dashboard report preparation
EVIDENCE: I prepared the README’s documented choice with `Authorization:` on its own indented line. Both readers put the authorization in generic choice detail and omitted the `authorization` field. The inline form populated the field. The parser at `decision-choices.ts:5,70-74` does not accept indentation after the newline, and `hub-report.test.ts:351-364` uses the inline form. A longer inline authorization also lost its final restriction to the 500-character truncation in `markdown-ledger.ts:10-16,158-160`.
PROPOSAL: Support the documented indentation and define how preparation handles an authorization that exceeds the field limit. Verify the README example and a permission restriction at the end of a long choice.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Scope > existing reader, Design > Preparation and publishing > legacy Markdown reader, AC-03, Test Plan > AC-03, Tasks > T32 and T33, workstream README > Read the live Mac workstream and Open a chat or send a reply
EVIDENCE: I opened the legacy reader in Chromium with two exact replies in `Specific worker chat` and no configured chat. The snapshot contained the channel, but the question showed only the choices, replies and copy buttons. `dashboard.ts:147-181` displays the common channel only in paths that depend on a configured chat. The sender tests can pass while a read-only user has to look up where to answer.
PROPOSAL: Display the recorded common channel independently of chat configuration. Add a browser check that verifies the channel and exact replies in read-only mode.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > decision targets and repository binding, Design > Dashboard and native links > question and GitHub links, AC-03 and AC-09, Test Plan > AC-03 and AC-09, Tasks > T28 through T33
EVIDENCE: The change after R-39 preserves an explicit foreign PR in the target field, but `markdown-ledger.ts:130-155` separates its revision from the target and `dashboard.ts:560-561` renders that revision independently. I published a question targeting foreign PR 42 at `abc1234`. Chromium left the PR text inert but linked `abc1234` to the configured repository. The browser fixture at `fixtures/hub-browser.mjs:329-331` checks only the target cell.
PROPOSAL: Keep the repository binding with both parts of a revision-specific target. Verify that a foreign target and its revision stay readable as text, and keep a same-repository positive control.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > GitHub reference inference, Design > Dashboard and native links > GitHub state icons, AC-09, Test Plan > AC-09, Tasks > T28 through T33
EVIDENCE: The change after R-39 handles `Check whether PR #42 is open` and `PR #42 is open?`. Without a supplied observation, I prepared `PR #42 is open, correct?` and got `open`. I prepared `Draft PR #42 if the branch is ready` and got `draft`. The comma split and draft prefix match in `markdown-ledger.ts:299-305` treat a question or proposed action as a recorded state.
PROPOSAL: Define and check affirmative State forms without treating a question or condition as an observation. Verify that both cases remain unknown and that a supplied observation still takes precedence.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Preparation and publishing > recorded deliveries and GitHub reference inference, Design > Dashboard and native links > history and GitHub states, AC-01 and AC-09, Test Plan > AC-01 and AC-09, Tasks > T22, T23 and T28 through T33
EVIDENCE: I prepared a dated merge report followed by a later dated correction saying the PR was never merged and is still open. Preparation retained the delivery and labelled the PR merged, overriding a State cell that said it was open. Putting the same correction in the original entry removed the delivery. `markdown-ledger.ts:202-222,240-272,316-320` discards corrections at the entry boundary.
PROPOSAL: Define how an explicit later correction affects the recorded delivery and inferred state. Exercise the correction in a separate dated entry and keep a supplied-observation control.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope > local verification, Design > Runtime, trust and installation, Design > Browser and owner API > trusted HTTPS and first setup, Design > Preparation and publishing > installed publisher, AC-02 and AC-05, Test Plan > AC-02, AC-05 and installed dashboard verification, Tasks > T14 through T17, workstream README > Configure trusted HTTPS and start the hub and Verify the installed private dashboard
EVIDENCE: `verify.ts:50-66` invokes the installed launcher with `exec --help`. The fixture launcher refuses `hub serve`, so `fixtures/private-hub.mjs:33-49,113-159` imports `startHub` and publishes through the socket API. The browser fixture supplies a proxy and a Firefox DNS preference. In a scratch copy of the export, all 79 workstream tests and the Chromium fixture journey passed. Firefox stopped during sandbox initialization. A separate Chromium probe reached the fixture without DNS overrides. Neither path exercised the documented launcher, printed URL and owner-confirmed publisher together.
PROPOSAL: Give T17 a first-start rehearsal that provisions a fresh disposable store from the owner instructions, starts the installed command in a terminal and opens its printed URL with ordinary DNS and certificate validation. Publish through the installed owner CLI and verify the open page updates.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Design > Browser and owner API > trusted HTTPS, Design > Dashboard and native links > failed refresh and wake recovery, AC-03 and AC-05, Test Plan > AC-03 and installed dashboard verification, Tasks > T17 and T19, workstream README > Configure trusted HTTPS and start the hub and Verify the installed private dashboard
EVIDENCE: The revision after R-39 adds a TLS cutoff scenario to AC-03. The browser fixture at `fixtures/hub-browser.mjs:368-405` expires a report and tests replacement listeners after shutdown. The README’s sleep procedures vary report age. Neither establishes what the open page does when a fresh TLS connection fails because the serving leaf expired while the report remains eligible.
PROPOSAL: Give the cutoff scenario a runnable procedure that starts with a working pairing, expires the leaf while the report still has time left and forces a new connection. Check retained text and disabled links together.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter > covers, Design > Runtime, trust and installation, AC-05 and AC-08, Test Plan > AC-05 and installed dashboard verification, Tasks > T16 and T17
EVIDENCE: `launch.sh:197-212` validates and extracts the full `plugins/vh-adlc` payload, and `verify.ts:18,35-41` checks and archives the same tree. `covers` still lists selected descendants. A change to an uncovered payload entry can cause both marketplace installs to refuse without making the review stale.
PROPOSAL: Cover the full payload the installer validates, or consistently narrow the payload boundary in the installer, verifier and document.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > hub validation and refusal responses, AC-02, Test Plan > AC-02, Tasks > T8, T9, T24 and T25
EVIDENCE: Design promises 422 with the invalid field. I submitted a report with duplicate question IDs through the store’s publish entry point and got 422 with `field: "report"`. `hub-store.ts:273-277` maps every nested validation error except `historyRange` to `report`. The duplicate-ID proof requires refusal but does not check whether the response identifies the field.
PROPOSAL: Identify the invalid field for nested report errors and assert it for a representative duplicate ID. Keep the existing syntax and body-shape checks.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design > Preparation and publishing > command records and refusal reasons, AC-02, Test Plan > AC-02, Tasks > T6 and T32, workstream README > Prepare and publish a report and transfer records
EVIDENCE: `docs/specs/workstream-gui.md:538-539` requires `invalid_bundle` for failed copy checks. Lines 556-557 still say invalid input or file checks use `invalid_report`. `cli.ts:91-106` and the selected-digest proof use `invalid_bundle`.
PROPOSAL: Scope `invalid_report` to the commands that emit it and keep `invalid_bundle` as the copy refusal.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context > Owner summary, Acceptance Criteria > AC-03 and AC-09, Review Log > R-31 acceptance and R-36 criteria
EVIDENCE: The summary describes the current behavior and names earlier verification commits. It does not explain the material changes since the last accepted scope. The recorded R-36 criteria omit AC-09 and use the earlier AC-03 wording without choice-level channels. The draft adds repository-bound queue facts, archive controls and new legacy send rules.
PROPOSAL: Name the changes that need renewed acceptance and connect each to its verification or remaining check.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Context > Background and Product feature list, Scope, Design > Browser and owner API > grant lifecycle, Design > Preparation and publishing > publication recovery, Design > Dashboard and native links > pairing, Open Questions
EVIDENCE: The Background records one delayed decision and no measured frequency or duration. The recovery paragraph explains how a receipt avoids replacing a report after an uncertain response. An owner-selected local report with atomic replacement, a visible digest of the installed report and pairings bound to that digest would still give the owner a private inbox and verified chat links. The document gives no pilot example that requires the separate grant, attempt and receipt protocol.
PROPOSAL: Ask whether the first milestone needs that protocol. Keep it if the owner names a recovery case the simpler local design cannot cover.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Context > Background
EVIDENCE: Lines 84-88 repeat that the owner had to find the native chat and enter a reply. The repository fixture records the four choices and the exact Narrow reply, but the linked live ledger no longer shows the Cookie wait example. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: State the manual recovery once. Attribute the delay to the owner’s pilot report and cite the fixture for the recorded choices.

### R-41

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: At `9fbd3410`, the installed Chromium desktop and Firefox phone journeys passed the queue, history and question checks. A separate Chromium run prepared and published a Markdown ledger with a dated correction that said PR #201 remained open. The dashboard still showed it as the latest delivery. See F-01.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: At `9fbd3410`, routine and requested preparation ran before the hub started. The private copy matched the selected checksum. In a disposable terminal, cancellation left the revision at zero, confirmation committed over the real Unix socket, and receipt lookup returned the original receipt. Store and browser tests passed replay, conflict and simulated expiry checks. Transfer across separate UIDs and physical Mac sleep across the report cutoff remain unobserved.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details, including distinct channels where recorded per choice. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not verified
EVIDENCE: At `9fbd3410`, the installed browser journeys verified distinct reply channels, disabled links after failed verification, and scheduled recovery of the original pairing routes without a focus event. The server tests checked the exact Codex redirect. Signed-in Claude navigation, the actual Codex desktop handoff and recovery after physical Mac sleep remain unobserved.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: met
EVIDENCE: At `9fbd3410`, the installed browser fixtures observed zero outbound page requests during rendering and refresh. Source inspection traced preparation through local input and files and owner publication through the Unix socket. The opt-in procedure check passed, and the same-UID exchange rehearsal confirmed that disabled preparation skipped while an independently confirmed publication could still commit. The documented legacy ledger commands produced byte-identical output against `a6886b6f`, including replay. The legacy reader passed its desktop and phone journeys.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: At `9fbd3410`, both marketplace installations passed. Chromium and Firefox validated HTTPS and sent zero HTTP requests to replacement listeners on the retired port. Firefox required `MOZ_DISABLE_CONTENT_SANDBOX=1` for the disposable browser run, with certificate validation enabled. Same-UID unsafe-path and tampering cases passed. Live and stopped-state access from a separate non-admin UID remains unobserved.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: At `9fbd3410`, the HTTPS and Unix-socket tests refused wrong roles and scopes. Store tests checked authorization before access, current-generation activation, exact-grant withdrawal, prior-grant receipt lookup and refusal of retired-grant writes. A separate terminal rehearsal retrieved the original receipt from the real Unix-socket hub. All fixtures used disposable stores.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: At `9fbd3410`, installed browser tests showed retained stale history and disabled links after restart. Store tests refused retired-store writes and recovered the original receipt. In a separate rehearsal, `a6886b6f` and `9fbd3410` served independent stores with the same name. The replacement store began empty, refused prior-store selectors and accepted a fresh report. Both versions reopened their own publication and pairing receipts, and each inactive database stayed byte-identical while the other version served.

CRITERION: AC-09 The dashboard links GitHub work items and commits, shows observed issue and PR states, and keeps archived sessions accessible under **Archived**. The orchestrator can prepare these facts with the Mac ledger using the protected report exchange.
VERDICT: not met
EVIDENCE: At `9fbd3410`, the protected Markdown exchange and installed archive-filter checks passed. In a separate prepared and published report, Chromium displayed a linked State assertion that PR #163 was open as “Pull request status not recorded.” It also linked the PR in `merge 164 at deadbeef` while leaving the commit inert. See F-02 and F-03.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing), AC-01, AC-09, Test Plan AC-01 and AC-09
EVIDENCE: At `9fbd3410`, `hub prepare --markdown` received “The owner merged PR #201.” dated November 25 and “Correction: PR #201 was merged only in the dry run and remains open.” dated November 26. The report still classified PR #201 as merged and Chromium showed it as the latest delivery. The correction only clears candidates within its own dated entry. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:202`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:240`
PROPOSAL: Apply a dated correction to the earlier completion it explicitly retracts. Test a correction in a later ledger entry alongside an unrelated valid delivery.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (Preparation and publishing, Dashboard and native links), AC-09, Test Plan AC-09
EVIDENCE: In the same repository-bound fixture, a State cell containing `[PR #163](https://github.com/example/work/pull/163) is open.` produced `unknown`, while `PR #164 is open.` produced `open`. The browser linked PR #163 and labelled its status “Pull request status not recorded.” The State assertion matcher receives the Markdown link syntax. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:79`, `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:283`
PROPOSAL: Recognize a validated same-repository Markdown link as the item in a State assertion. Check that the equivalent plain and linked assertions produce the same state and that a foreign link supplies no local state.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Dashboard and native links), AC-09, Test Plan AC-09
EVIDENCE: In the repository-bound Chromium fixture, `merge 164 at deadbeef` linked PR #164 and left `deadbeef` as plain text. The merge pattern recognizes the revision as a selector, but rendering an unlabelled hash requires both a digit and a hex letter. `plugins/vh-adlc/scripts/workstream/dashboard.ts:420`, `plugins/vh-adlc/scripts/workstream/dashboard.ts:482`
PROPOSAL: Use the revision already recognized in the merge directive to build its commit link. Cover an all-letter hexadecimal revision in the browser test.

### R-42

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: Installed dashboard verification and a separate Markdown publication at 542d6d05. Chromium desktop and Firefox phone showed the expected queue and current questions. A separate Chromium run showed PR #41 as merged after a dated correction and omitted the recorded delivery of PR #42.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: met
EVIDENCE: Installed fixture at 542d6d05. Routine and requested preparation completed before hub startup and the verified private copy matched exactly. Declining publication left the open dashboard Empty. Confirming through the owner terminal updated it to Fresh. Store and browser tests passed exact replay, conflict and expiry checks.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details, including distinct channels where recorded per choice. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not verified
EVIDENCE: Installed browser, CLI and HTTPS checks at 542d6d05 showed distinct reply channels, exact fixture destinations, retired-route refusal and scheduled recovery of both links for the same report. Signed-in Claude navigation, the actual Codex desktop handoff and physical Mac sleep and wake were outside the rehearsals observed in this pass.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: met
EVIDENCE: Both installed browser journeys at 542d6d05 observed zero external page requests. The reviewed preparation path used stdin and the file exchange, and the owner publisher used the Unix socket. The opt-in procedure check passed, and the current and preceding legacy publish commands exited successfully with byte-identical output. All 12 prototype ledger tests passed.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: Chromium and Firefox sign-in, credential rotation and retired-port refusal passed at 542d6d05 with TLS validation enabled. Firefox needed a process-sandbox workaround in the disposable review environment. The separate non-admin account rehearsal for serving and stopped state was outside the checks observed in this pass.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: Installed hub and owner terminal checks at 542d6d05 refused wrong-role and wrong-scope requests across nine administration endpoints. Metadata, the receipt and the pairing stayed intact. The browser role and grant checks passed, and the owner terminal activated and withdrew a grant while the original receipt remained readable.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: Installed payloads from 542d6d05 and a6886b6f reopened their own reports with byte-identical receipts. The current payload refused the old route before and after fresh activation. Republishing restored the report with no inherited pairing. A new store refused the prior-store attempt, then rebuilt a dated delivery and decision from owner-confirmed input.

CRITERION: AC-09 The dashboard links GitHub work items and commits, shows observed issue and PR states, and keeps archived sessions accessible under **Archived**. The orchestrator can prepare these facts with the Mac ledger using the protected report exchange.
VERDICT: not met
EVIDENCE: Installed fixture at 542d6d05 preserved a supplied PR state through protected preparation, exact owner copy and publication. Both browsers passed archive and reference checks. A separate Chromium publication showed a corrected PR as merged and rendered the explicit commit in `Merge PR #164 at deadbeef` as plain text.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing and Dashboard and native links. AC-01 and AC-09. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:188` and `:265`.
EVIDENCE: A ledger with `The owner merged PR #41.` followed on a later date by `Correction: the owner did not merge PR #41. PR #41 remains open.` still produced `PR #41 merged`. The installed dashboard showed the delivery and a Merged pull request icon.
PROPOSAL: Recognize explicit dated corrections in both subject orders. Check that the correction removes the retracted delivery and its inferred merged state.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing. AC-01. `plugins/vh-adlc/scripts/workstream/markdown-ledger.ts:207`.
EVIDENCE: The installed preparer dropped `Delivered PR #42 to the workstream. PR #42 remains open.` from delivery history. The open-state clause deleted the recorded delivery for that PR.
PROPOSAL: Preserve an explicit workstream delivery when a later clause says the PR remains open. Test that case alongside a retracted merge.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Dashboard and native links. AC-09. `plugins/vh-adlc/scripts/workstream/dashboard.ts:420` and `:487`.
EVIDENCE: In the installed Chromium dashboard, `Merge PR #164 at deadbeef` linked the PR and left the commit as plain text. In the same report, `Merge 165 at abcdefa` linked both the PR and the all-letter commit.
PROPOSAL: Recognize the revision in a merge directive with an explicitly qualified PR. Check that both forms link the exact PR and commit.

### R-43

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: `bun tests/vh-adlc/workstream/verify.ts` passed the installed Chromium desktop and Firefox phone journeys. At 200 percent Chromium page zoom, the viewport and document were both 720 CSS pixels wide, and the focused Needs you control and choices fit. Separate `hub prepare --markdown` checks omitted a dated delivery and retained a merge that a later dated entry explicitly corrected.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: A protected same-UID exchange produced identical routine and requested bundles, and the private copy matched the selected digest. A disposable owner PTY confirmed those exact bytes over the real Unix socket, and HTTPS returned the report as Fresh. The installed verifier passed replay, conflict and simulated expiry checks. Transfer across two UIDs and physical sleep across the report cutoff remain unverified.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details, including distinct channels where recorded per choice. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: `hub prepare --markdown` preserved both exact replies but omitted Worker A's recorded channel when the ledger used two spaces between `Reply` and `in`. With one space, the report retained both channels. The browser fixtures passed exact pairing and scheduled recovery checks. Signed-in Claude navigation, the actual Codex desktop handoff and recovery from physical sleep remain unverified.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: not verified
EVIDENCE: The installed browser journeys observed zero outbound requests from dashboard reads. Local preparation, cancellation and confirmed publication worked through the protected exchange and Unix socket. The legacy reader journeys passed, and legacy publication output matched `a6886b6f` byte for byte. The procedure check passed, but a full harness status and dated-answer pass with preparation enabled and disabled remains unverified.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: The installed Chromium and Firefox journeys validated per-run HTTPS and observed zero HTTP requests reaching the replacement listeners on the retired port. Firefox required a process-local sandbox override after its first launch failed. TLS validation stayed enabled. Unsafe path and credential checks passed locally. The live and stopped-state checks under a distinct non-admin UID remain unverified.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: The uncached hub server, store and owner CLI tests refused wrong roles and scopes, fenced stale activation and grant retirement, and preserved the original receipt for lookup under current administrator authority. A separate HTTPS and Unix-socket rehearsal reopened the same store and recovered the original receipt.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: A disposable rehearsal installed `a6886b6f` and the target into separate verified payloads. Each reopened its own same-name store with the original publication and pairing receipts. The new store started empty, refused a prior-store write and rebuilt from a newly prepared report. Restart retained history and refused the old route both before and after new-grant activation. The owner PTY separately confirmed publication of a newly prepared report to an empty store.

CRITERION: AC-09 The dashboard links GitHub work items and commits, shows observed issue and PR states, and keeps archived sessions accessible under **Archived**. The orchestrator can prepare these facts with the Mac ledger using the protected report exchange.
VERDICT: not met
EVIDENCE: The protected Markdown exchange carried a supplied Draft observation through owner-confirmed publication, and both installed browser journeys passed the archive checks. A Chromium probe rendered the backticked commit `deadbeef` as plain text in Next step while linking the two control hashes. A separate Markdown preparation probe returned Merged for a PR whose later dated correction said it remained open.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, dated delivery history. AC-01 and its Test Plan.
EVIDENCE: In a two-delivery `hub prepare --markdown` fixture, `2026-11-27: PR #41 delivered.` was omitted while `2026-11-28: Delivered PR #42 to the workstream.` was retained. `markdown-ledger.ts:180` recognizes only the verb-first form. The mixed-event test in `hub-report.test.ts:376` can pass because the later merge supplies the only expected outcome.
PROPOSAL: Recognize the dated PR-first delivery form and test it without a later merge for the same PR.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, dated delivery and inferred GitHub state. AC-01, AC-09 and their Test Plan rows.
EVIDENCE: `hub prepare --markdown` retained `PR #41 merged` as a delivery and inferred Merged after a later entry said `Correction: PR #41 remains open.` The session's State cell also said the PR remained open. Changing the correction to `PR #41 was not merged. It remains open.` removed the delivery and returned Open. `markdown-ledger.ts:188`, `markdown-ledger.ts:275` and `markdown-ledger.ts:354` cover the retraction and state inference.
PROPOSAL: Treat a dated, PR-specific correction that explicitly says the PR remains open as a retraction of the earlier merge. Keep separately recorded delivery events and check both history and the inferred state.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, choice answer channels. AC-03 and its Test Plan.
EVIDENCE: A choice containing `Reply  in "Worker A": "keep  the test".` kept the exact reply but lost its channel. The second choice kept Worker B. Changing only the two spaces before `in` to one restored Worker A. The reply parser accepts that spacing at `decision-choices.ts:4`, but the destination scan and channel filter at `markdown-ledger.ts:138` and `markdown-ledger.ts:161` discard it.
PROPOSAL: Use the parsed reply destination for choice channels and check that ordinary Markdown spacing preserves both destinations alongside the exact replies.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Dashboard and native links, commit links. AC-09 and its Test Plan.
EVIDENCE: In a repository-bound Chromium fixture, `Compare the build at` followed by backticked `deadbeef` left that hash as plain text. The same Next step linked `d3ac98ec` and `commit abcdefa`. The rule at `dashboard.ts:488` requires a digit for a hash without an explicit commit keyword or revision field.
PROPOSAL: Recognize a backticked all-letter hexadecimal revision in a commit context. Add a browser check outside the special merge-directive format and keep ordinary words inert.

### R-44

CRITERION: AC-01 The dashboard shows the orchestrator's progress, active work, blocker and next step, recorded deliveries and decision history. **Needs you** includes every current question as defined in the glossary, at desktop and phone widths.
VERDICT: not met
EVIDENCE: `bun tests/vh-adlc/workstream/verify.ts` passed 82 package tests and the Chromium desktop and Firefox phone journeys at the target. I inspected both sets of captures. The installed Markdown preparer retained a merge that a later dated entry explicitly corrected and attributed another repository's merge to the dashboard repository. Manual 200 percent browser zoom was not exercised.

CRITERION: AC-02 Opted-in preparation emits a typed report without hub access. Owner-confirmed local publication updates the private dashboard. Replays, conflicts and expiry preserve the intended report and state labels.
VERDICT: not verified
EVIDENCE: At the target, the installed launcher produced identical routine and requested bundles before the hub started. The private copy matched the selected SHA-256. Cancelling publication in a PTY kept the store empty. Confirming produced `attempt` and `committed` records and a matching receipt. Executed tests covered replay, conflicts and simulated expiry. The transfer used one UID. Distinct-UID transfer and physical sleep across the report cutoff were not observed.

CRITERION: AC-03 Every question shows its recorded action, choices and answer details, including distinct channels where recorded per choice. **Open chat** uses only the exact current owner-approved pairing and opens the intended Claude Remote Control session or local Codex desktop chat. A successful wake refresh with a positive browser budget restores eligible links for that same report. Changed or ambiguous decisions and failed verification leave the question readable.
VERDICT: not met
EVIDENCE: At the target, installed Markdown preparation dropped the exact reply `Proceed. Target: docs only.` and its `Worker A` channel, then put part of the reply into the question's Target field. The `Worker B` choice retained its reply and channel. Browser fixtures exercised scheduled link recovery and redirect refusal. Signed-in Claude navigation, the actual Codex desktop handoff and physical wake were not observed.

CRITERION: AC-04 Dashboard reads, preparation, rejected inputs and owner publication create no forge write, model call or harness send. The ordinary orchestration procedure continues with or without preparation.
VERDICT: met
EVIDENCE: At the target, both browser fixtures recorded zero outgoing requests during rendering and refresh. The installed exchange rehearsal prepared and copied local files and published through the owner Unix socket. Disabled preparation returned `skipped` and created no bundle. The orchestration checker passed and the procedure places preparation after ordinary status and dated-answer recording. The target and `a6886b6f` legacy `publish` commands returned identical bytes and exit status on the same ledger fixture.

CRITERION: AC-05 Browser sign-in uses trusted per-run HTTPS and current credentials. The separate untrusted account cannot reach private state, keys or the socket or modify trusted executable inputs and configuration, whether the hub is serving or stopped.
VERDICT: not verified
EVIDENCE: At the target, Chromium and Firefox passed with certificate validation enabled and sent zero HTTP requests to the retired-port replacement listeners. Firefox initially failed to initialize its content sandbox on this host. The successful disposable run used `MOZ_DISABLE_CONTENT_SANDBOX=1`. Package and API tests covered unsafe paths, credential rotation and PTY secret handling. Separate non-admin UID checks against the running and stopped installation were not observed.

CRITERION: AC-06 Browser and administration authority stay scoped to the configured workstream. No request crossing a scope or role boundary reads or changes its state. An admin can look up an earlier receipt in the same store. Current administrator authorization permits activation and withdrawal. Publication and pairing mutations require the current active grant.
VERDICT: met
EVIDENCE: At the target, the HTTPS and Unix-socket tests refused wrong roles and scopes, and a competing hub refused startup. Store tests observed generation-checked activation, withdrawal, prior-grant receipt lookup and refusal of retired-grant publication without a new receipt. Pairing tests and browser journeys exercised current-grant pairing and refusal of retired routes.

CRITERION: AC-08 Restart preserves the report and receipts while requiring a fresh grant and report for live links. A new store starts empty, rejects prior-store submissions and can rebuild from a newly prepared owner-approved report. Each installed payload can reopen its own compatible store with its receipts intact.
VERDICT: met
EVIDENCE: Separate installs of the target and `a6886b6f` reopened distinct stores with the same name and retained their exact publication and pairing receipts. The inactive databases stayed byte-identical. The current store started empty, refused a prior-store write and retained day-precision history after restart. A separate PTY rehearsal rebuilt an empty store from a verified prepared copy. Both browser journeys showed retained history after restart and refused the old native route.

CRITERION: AC-09 The dashboard links GitHub work items and commits, shows observed issue and PR states, and keeps archived sessions accessible under **Archived**. The orchestrator can prepare these facts with the Mac ledger using the protected report exchange.
VERDICT: not met
EVIDENCE: At the target, both browser journeys passed the link and archive checks. The installed protected exchange still emitted and published `merged` for a PR that the ledger explicitly corrected to open. It also emitted `merged` and a local PR URL for a dated report whose only explicit evidence pointed to a different repository.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, dated delivery history and inferred GitHub state. AC-01, AC-09 and their Test Plan rows.
EVIDENCE: `hub prepare --markdown` retained `PR #41 merged` and inferred `merged` after a later entry said `Checks reran. Correction: PR #41 remains open.` The State cell also recorded the PR as open. Removing only `Checks reran.` restored `PR #41 delivered` and the open state. A report containing corrections for two PRs applied only the first. `markdown-ledger.ts:279` checks for a cross-entry retraction only at the beginning of each dated entry.
PROPOSAL: Collect dated retractions from each parsed report clause and apply them to the corresponding earlier merge. Keep independent delivery records and check the resulting PR state.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, question targets, revisions and exact choice replies. AC-03 and its Test Plan row.
EVIDENCE: `hub prepare --markdown` parsed `Reply in "Worker A": "Proceed. Target: docs only."` as a question target and omitted that choice's reply and channel. Substituting `Revision: deadbeef.` produced the same omission and set the question's revision. Replacing the field-like phrase with ordinary prose preserved the exact reply and channel. `markdown-ledger.ts:130-137` removes those matches before parsing the replies.
PROPOSAL: Parse target and revision metadata outside quoted reply fields. Check that both Markdown readers preserve the reply bytes and channel when a reply contains field-like text.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Preparation and publishing, repository binding and dated delivery evidence. AC-01, AC-09 and their Test Plan rows.
EVIDENCE: The protected Markdown exchange accepted `PR #42 merged ([source](https://github.com/example/other/pull/42)).` and published a merge delivery, a `merged` state and an evidence link for `example/dashboard-fixture/pull/42`. `markdown-ledger.ts:248-256` checks the link destination only when the link label repeats the PR number.
PROPOSAL: Identify explicit PR evidence by its destination as well as its label. When the evidence names a foreign PR with the same number, keep the foreign reference as text and omit the inferred local merge and status.

## Sources

- [Codex desktop commands](https://learn.chatgpt.com/docs/reference/commands) documents Copy chat deep link and the existing local-chat route.

- [Apple continuous clock](https://developer.apple.com/documentation/driverkit/mach_continuous_time) documents the elapsed clock that includes system sleep.

- [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179) provides workstream context and records the PR #200 merge.
- [Bun TLS](https://bun.com/docs/runtime/http/tls) documents the HTTPS listener.
- [Bun runtime configuration](https://bun.com/docs/runtime/bunfig#preload) explains runtime preloads.
- [RFC 6761](https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3) describes localhost names and loopback addressing.
- [Claude Code Remote Control](https://code.claude.com/docs/en/remote-control) describes session links from the native status panel.
