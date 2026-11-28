---
issue: null
---

# vh-adlc workstream page

Local prototype · 28 November 2026

Open the [dashboard prototype](../prototypes/workstream-page/index.html) on the Mac. From the repository root, run `open docs/internal/prototypes/workstream-page/index.html`. It uses built-in sample data and runs offline.

Open one page to see what the orchestrator is running, what is blocked, and what needs your answer. When you come back after a few hours away, you can also see what you decided and what happened next. The orchestrator supplies those summaries as it works.

## Why a page

The Mac ledger already has session state, blockers, next steps and owner decisions. The reporting hotfix puts pending decisions near the top of the issue and reserves a full chat recap for `status`. That reduces repetition. It still takes a chat turn or a trip through the issue to catch up, and the issue mixes current state with history. The owner described missing the right details among repeated updates while away from the chat. A page earns its place if the owner can answer three questions in one visit: what is moving, what is blocked, and what do I need to decide? The existing ledger and `status` are the baseline for that comparison. [Mac workstream ledger](https://github.com/michielvha/vh-adlc/issues/179), [request for an on-demand overview](https://github.com/michielvha/vh-adlc/issues/224)

## What you see

| Section | What it shows |
| --- | --- |
| **Needs you** | One card per unresolved decision. State the question in plain language, why it matters now, what waits, the options and recommendation, and what each answer authorizes. Show the exact revision or action and the reply to give. Put decisions blocking active work first. |
| **Sessions** | One row per session the orchestrator manages. Give each row a work name, current activity in one sentence, state, blocker, next step and last verified time. Group rows by what the owner needs to see: waiting for you, blocked elsewhere, active and finished. Show failed, unknown and stale states explicitly. Older finished or replaced sessions are still available in the finished group. |
| **Recent decisions** | Show the decision made in chat, when it was made, the revision or action it applies to, and the next step or confirmed outcome. Keep the source available for verification. An answer whose delivery is unconfirmed stays visible with that state. |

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

```mermaid
flowchart TD
    W["Claude Code and Codex sessions"] -->|Short reports and blockers| O["Workstream orchestrator"]
    O -->|Changed records| L["GitHub workstream ledger"]
    L -->|Read current snapshot| P["Workstream page"]
    O -->|New asks and on-demand status| C["Owner chat"]
    C -->|Owner decisions| O
```

**Producer.** The orchestrator already owns the ledger and receives worker reports. On a material change, it submits a validated update to the affected session or decision record. Observation timestamps can advance on normal status checks without generating a chat notice. A deterministic helper merges the updates and renders the overview. It keeps the model's input and output tied to the changed records so the orchestrator can leave old reports alone. Workers continue using their existing session tools and message routes. [Workstream procedure at the investigation base](https://github.com/michielvha/vh-adlc/blob/2899246c1f594b897e871a51bef8c1514c41bf3b/plugins/vh-adlc/references/orchestrate.md#L108-L154)

**Source.** Keep the selected GitHub issue authoritative. Give it one clearly delimited, versioned overview section with a compact data block and a matching human view generated in the same update. The publisher preserves the rest of the issue. The record types are workstream, session and decision. Use stable session and decision IDs, so updates replace rows instead of adding copies. A decision keeps the same ID across revisions, and the older revision becomes visibly superseded. A decision can be waiting for an answer, answered with delivery unconfirmed, delivered where applicable, or withdrawn. Show earlier confirmed revisions in the decision history with a timestamp and evidence link. A conversation summary can explain an answer. The answer itself comes from the existing authorized channel. [GitHub issue update API](https://docs.github.com/en/rest/issues/issues#update-an-issue)

**Reader.** A small read-only web process on the operator's Mac serves the page from loopback. It reads one configured ledger using existing GitHub authentication on the server. The browser gets only the validated projection. It gets no GitHub credentials and makes no model requests. Refresh while open at a bounded interval and on demand. Use page-wide source freshness and the timestamps on individual rows separately. If a source read fails, keep the last valid view in memory and label it stale. With no previous snapshot, show the source error and ledger link. Show work state as unknown when the orchestrator could not verify it. An available page is evidence that the reader is up. The row's last verified time tells you how recently the worker was checked.

**Write and recovery.** Keep the orchestrator as sole writer for one workstream and serialize updates. Re-read before changing the issue, detect a changed base, and read back after an uncertain response. A retry of the same update is harmless. An older revision cannot reopen a superseded ask. GitHub's whole-body edit leaves a race with an outside writer, so the design relies on the existing single-writer rule. The viewer rejects an incomplete or unsupported data block and keeps the last valid view. An old ledger remains readable as Markdown. To try the page on a legacy ledger, the orchestrator prepares one initial snapshot of current rows and open decisions, with unknown fields visible. Turning the page off leaves the issue and chat usable. During the pilot, compact text must be appropriate for the issue's existing audience. Keep credentials, raw chat, tool output and private local paths out of the projection.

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
| The page is cheap to open and honest about outages. | Refresh repeatedly with a fake GitHub response and assert zero agent calls. Try a timeout, invalid data and recovery. Check the last-known view and timestamps, the first-load error, and the transition back to a valid view. |
| The source stays reviewable and permission stays with the existing workflow. | Verify a write preserves unrelated issue text, conflicts are surfaced, and the viewer exposes neither credentials nor a write route. Exercise the page at two widths and confirm every state can be read without color. |

Start with the static prototype. The Stackweaver view distills the audit trail session from the supplied screenshot into a blocker, next step and owner action. The Vega / Atlas view uses fictional records to show how a second workstream fits the same interface. The next slice can use one real ledger side by side with the chat. A useful pilot outcome is that the owner opens the page to catch up and uses chat mainly to give instructions or answer. Instrument one count of full chat recaps and one count of missed or stale decisions. The results can guide whether the page should become a default.

## Pilot boundary

The owner chose a Mac-local pilot. The prototype opens as one HTML file. It reads its own fixtures and copies sample reply text locally. The proposed connected version uses the selected workstream ledger. Both can support the same page layout for Vega and Atlas through the workstream, session and decision records.
