---
issue: null
---

# vh-adlc command center

Local prototype · 28 November 2026

Open the [dashboard prototype](../prototypes/workstream-page/index.html) on the Mac. From the repository root, run `open docs/internal/prototypes/workstream-page/index.html`. It uses built-in sample data and runs offline.

The [local rehearsal](#local-rehearsal) runs the same dashboard against data prepared by the publisher.

Open one page to catch up on the workstream. The queue summary above the sessions explains current progress, the latest delivery, active work, the main blocker and what happens next. Each session shows the decisions that shaped its work. The orchestrator supplies those summaries as it works.

## Why a page

The Mac ledger already has session state, blockers, next steps and owner decisions. The reporting hotfix puts pending decisions near the top of the issue and reserves a full chat recap for `status`. That reduces repetition. It still takes a chat turn or a trip through the issue to catch up, and the issue mixes current state with history. The owner described missing the right details among repeated updates while away from the chat. A page earns its place if the owner can answer three questions in one visit: what is moving, what is blocked, and what do I need to decide? The existing ledger and `status` are the baseline for that comparison. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179), [request for an on-demand overview](https://github.com/michielvha/vh-adlc/issues/224)

## What you see

| Section | What it shows |
| --- | --- |
| **Queue summary** | A brief account of where the workstream stands. Show the latest verified delivery, active work, the main blocker and the next step. Earlier deliveries are expandable. |
| **Needs you** | A queue count and a session filter. Find the question inside the session row with its context, exact target, options, reply channel and copyable replies. Sessions with pending questions appear first. |
| **Recorded decisions** | Each session with decisions shows a count and its latest choice. Expand the row to see the rationale, date and available sources. Choices that apply across the workstream appear at the end of the session overview. |
| **Sessions** | One row per session the orchestrator manages. Give each row a work name, current activity in one sentence, state, blocker, next step and last verified time. Group rows by what the owner needs to see: waiting for you, blocked elsewhere, active and finished. Show failed, unknown and stale states explicitly. Older finished or replaced sessions are still available in the finished group. |

The workstream name and last successful refresh sit at the top. Evidence links are optional reads. The prototype offers **Copy reply** on a sample decision card. The first connected version can link to the owning orchestrator. The owner can get the context and intended reply from the page, then use the existing decision channel. A decision with a required channel names it on the card. The page keeps answers, permission changes, merges and other execution out of its own interface.

Illustrative decision card:

> **Large retro reports are being cut off**
>
> The retro adoption review is waiting on how to handle long results.
>
> **Recommend paging.** It keeps the entire report and lets the runner check that every page arrived. The simpler cap drops older results.
>
> **Reply:** `220 R-15 A2`. This authorizes the paging design and another review. Spec acceptance is a separate step.

This is an abbreviated layout example, based on an item already recorded in the Mac ledger. A live card includes the exact target and every viable option. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)

## Architecture

The orchestrator publishes changes as part of its normal work. The dashboard reads those changes from the existing GitHub ledger. Chat stays where workers report, where the owner gives instructions and where the owner answers. The page can tell the operator what is happening while the orchestrator is busy or offline.

```mermaid
flowchart TD
    W["Claude Code and Codex sessions"] -->|Short reports and blockers| O["Workstream orchestrator"]
    C["Owner chat"] -->|Questions and answers| O
    O -->|Typed changes| V["vh-adlc publisher"]
    V -->|Verified overview| L["GitHub ledger"]
    L -->|Current snapshot| P["Mac dashboard"]
```

### What the skill tells the orchestrator

Call the publisher when a session starts, is replaced or closes, when its activity or blockers materially change, when a delivery is verified, and when an owner decision opens, changes target, gets an answer, is delivered or is withdrawn. Batch related changes into one call during the existing status pass. A timestamp-only observation can advance freshness without sending a chat notice. A worker report stays in the worker's normal channel. The orchestrator writes the short account of what changed and verifies facts the existing procedure requires it to check. [Orchestration procedure](../../../plugins/vh-adlc/references/orchestrate.md)

For the audit trail example, the orchestrator publishes one session update for the same session ID: **blocked**, waiting for the startup probe and API error-case fixes, merge and re-review once both land, no owner action. When the first dependency clears, it updates that row and removes the cleared blocker. The page keeps showing the second blocker without any new chat recap.

Keep the format at the publisher's input. The prototype uses written fixtures and the connected dashboard consumes a validated snapshot. Transcript parsing would have to infer which claims supersede earlier claims, which messages actually grant authority, and when a session belongs to the workstream. A host hook could supply lifecycle evidence later. Completing a chat turn alone says little about the status of a work item. [Claude Code hook events](https://code.claude.com/docs/en/hooks)

### What the deterministic layer owns

Start with a small workstream command in the existing plugin toolchain. A proposed `publish` command takes a batch of versioned JSON records on stdin. A `read` command returns the same snapshot shape to a local viewer. Reuse the plugin's GitHub read helper for the pilot. Have both paths share the same schema and decoding code. [Existing GET-only GitHub helper](../../../plugins/vh-adlc/scripts/github-read.ts)

| Record | Fields and rules |
| --- | --- |
| **Workstream** | Ledger identity, schema version, snapshot revision and publish time. The ledger is configured outside the payload. |
| **Queue summary** | Optional short account of progress tied to the publication. The viewer falls back to current session records when the publication lacks a summary. |
| **Session** | Stable session ID, work item, host and harness, observed state, one-sentence activity, blocker references, next step, owner action and last verified time. A GitHub reference carries its own kind, number and state when available. A replacement gets its own ID and links to the predecessor. |
| **Outcome** | Stable ID, kind, title, what changed or why the choice matters, date and optional source. Decisions carry the owning session ID or explicitly apply to the whole workstream. Older records without a session link remain readable. Session updates retain existing outcomes. |
| **Pending question** | Stable ID, owning session ID, title, reason, target, reply channel and the options with their effects and exact replies. An explicit empty list means the snapshot has no pending questions. |
| **Decision** | Stable ask ID and numbered revision, affected work, question, options and what each allows, exact target or action, reply channel, and evidence. Track whether it is open, answered, superseded or withdrawn. Keep delivery confirmation separate from the answer. |

Validate field sizes, known states, references and allowed transitions before writing. Bind updates to the configured ledger and the records' expected revisions. Identical retries are no-ops. Reject an older update that would undo a newer state. Serialize writes from the active orchestrator, re-read before applying the edit and read back after an uncertain response. Return a short receipt stating what changed or why the update was refused. A conflict stays visible until the orchestrator reconciles it. GitHub's issue update replaces the body and has no documented conditional write for this endpoint. An external edit can still race the publisher, so the pilot relies on the existing one-writer rule. [GitHub issue update API](https://docs.github.com/en/rest/issues/issues#update-an-issue), [GitHub conditional requests](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#use-conditional-requests-if-appropriate)

The validator can check that a decision claims the right revision and carries a source reference. The existing owner approval rules establish whether the answer is valid, and an acknowledgment or other observed evidence establishes delivery. A well-formed summary gives no authority to accept, merge or release. The same boundary applies to a worker's claim that a blocker cleared. [Orchestration decision and blocker rules](../../../plugins/vh-adlc/references/orchestrate.md)

### Where it lives and how the Mac reads it

Give the configured GitHub issue one marked overview section. Store the versioned snapshot there and generate its short Markdown overview from the same data during the same edit. The publisher preserves unrelated issue text. The old issue and the on-demand chat view remain useful. The Mac can read the same record whether the orchestrator runs on the Mac or on Fedora. The existing issue audience must be allowed to see every published field. Use a suitable owner-selected ledger and keep transcripts, tool output, credentials and private local paths out of the snapshot.

Serve the dashboard on Mac loopback. The local process uses existing GitHub authentication to read the configured issue. The browser receives only the validated view. Opening or refreshing the page triggers zero model calls. Show the last successful ledger read and each row's last verified time separately. If a fetch fails or the schema is unsupported, keep the last valid view in memory and mark it stale. If the reader has no valid view, show that state and offer the ledger link. Use **Unknown** when a particular worker could not be verified.

Start from one deliberate snapshot of an existing workstream. The orchestrator carries over active rows and current decisions and leaves uncertain fields unknown. When an orchestrator restarts or hands off, it reads the latest validated snapshot before writing. The pilot adds no broker or local database. Review those choices when actual update volume, offline persistence or multiple independent writers require them.

## What already exists

| Option | What it covers | What to reuse |
| --- | --- | --- |
| Claude Code Projects | A native project conversation plus an overview of working, waiting and review-ready threads. A close interaction precedent. | Try its overview as a comparison. The documented workflow centers on project-managed Claude threads. Compatibility with an existing vh-adlc workstream mixing Claude and Codex remains unverified. [Claude Code Projects](https://code.claude.com/docs/en/claude-projects) |
| Kandev and Stapler Squad | Kandev has task cards and an experimental approval inbox. Stapler Squad has Claude/Codex session visibility, tool permissions and a review queue. | Use them as references. Adoption would need to show that it can preserve the existing workers and represent vh-adlc decisions with their revision and authority. [Kandev](https://github.com/kdlbs/kandev), [Stapler Squad](https://github.com/tstapler/stapler-squad) |
| SQLite or a message broker | SQLite gives a local process durable structured storage. A broker such as NATS JetStream adds replay and independent consumers. | Start with the existing ledger. Consider SQLite if local querying or durable offline history becomes a real need. Consider a broker when workers on several hosts need independent, retryable event delivery. A broker still leaves someone to define the owner-facing records, and the page still needs a current view. [SQLite use cases](https://sqlite.org/whentouse.html), [JetStream consumers](https://docs.nats.io/learn/jetstream/pull-consumers) |

The part worth building is the workstream view that uses vh-adlc's own decisions and evidence across the harnesses you already run. The first version stores the latest state and recent decisions. The operator does not consume a FIFO queue, and chat messages keep handling work dispatch.

## First slice and proof

| End state | Planned check |
| --- | --- |
| Catch up from one page. | Load a sanitized workstream with Claude and Codex sessions, an active task, a dependency blocker, a pending owner question, a replacement and a finished item. Have the owner find the next decision and explain two blockers without opening a transcript. Compare with the same task using today's ledger. |
| Each decision has one current entry and a trustworthy history. | Publish the same ask twice, replace its target revision, record a reply and then confirm delivery. Check that only one current record appears, the older revision is marked superseded, delivery is shown separately, and the completed decision appears in history. |
| An ordinary workstream status pass drives the page. | Use a disposable ledger and one Claude Code orchestrator. Have it record an observed blocker, then clear one dependency through its normal workflow. Check that both views show the same row with the remaining blocker, and that no transcript is read by the viewer. Stop and resume the writer to check recovery from the ledger. |
| The page is cheap to open and honest about outages. | Refresh repeatedly with a fake GitHub response and assert zero agent calls. Try a timeout, invalid data and recovery. Check the last-known view and timestamps, the first-load error, and the transition back to a valid view. |
| The source stays reviewable and permission stays with the existing workflow. | Verify a write preserves unrelated issue text, conflicts are surfaced, and the viewer exposes neither credentials nor a write route. Exercise the page at two widths and confirm every state can be read without color. |

The Stackweaver view distills the audit trail session from the supplied screenshot into a blocker, next step and owner action. The Vega / Atlas view uses fictional records to show how a second workstream fits the same interface. A useful pilot outcome is that the owner opens the page to catch up and uses chat mainly to give instructions or answer. Instrument one count of full chat recaps and one count of missed or stale decisions. The results can guide whether the page should become a default.

## Local rehearsal

The [publisher prototype](../prototypes/workstream-page/ledger.mjs) uses a Markdown file in place of a GitHub issue. It validates a batch of session and outcome records on stdin, updates those records in the marked section and writes the resulting body to stdout. `read` prints the machine snapshot. `view` puts that snapshot into the dashboard. The same update supplies the Markdown overview and browser data.

Run this from the repository root with Bun. Write each revision to a new file so the shell preserves the input.

```sh
cd docs/internal/prototypes/workstream-page
workstream_rehearsal=$(mktemp -d)
bun ledger.mjs init fixtures/ledger.md < fixtures/initial.json > "$workstream_rehearsal/before.md"
bun ledger.mjs publish "$workstream_rehearsal/before.md" < fixtures/clear-startup-probe.json > "$workstream_rehearsal/after.md"
bun ledger.mjs view "$workstream_rehearsal/before.md" > "$workstream_rehearsal/before.html"
bun ledger.mjs view "$workstream_rehearsal/after.md" > "$workstream_rehearsal/after.html"
open "$workstream_rehearsal/before.html" "$workstream_rehearsal/after.html"
bun test ledger.test.mjs
```

Revision 1 summarizes two dependencies blocking the audit trail, ten example decisions and one pending question on the resource limits session. Revision 2 reports the shipped startup probe fix, the API review and the outstanding scope question. Recorded decisions and pending questions stay with their work. Submitting the revision 2 batch again returns the same body. A stale update that would restore the cleared blocker is rejected. These revisions use sample data.

## Pilot boundary

The owner chose a Mac-local pilot. Open the static example or generate a page from a local ledger body. The [connected GUI specification](../../specs/workstream-gui.md) covers the GitHub adapter, orchestrator publication and open owner decisions. The layout can serve Vega and Atlas through the same workstream records.
