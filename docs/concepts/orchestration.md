---
title: "Orchestration"
description: "How one orchestrator session starts, steers and closes many sub-sessions across a workstream without overloading the host or losing work."
nav_order: 6
---

# Orchestration

Large workstreams run as many sessions at once, one per issue or feature. `vh-adlc-orchestrate` turns one
session into the orchestrator: it admits work the host can carry, keeps a ledger, relays your decisions
and closes sessions without losing their work. Each sub-session still runs its own operations and gates.
The orchestrator changes no feature status itself.

To start one, follow [orchestrate many sessions](../user-guides/orchestrating-sessions.md).

```mermaid
flowchart TB
  owner([You]) <-->|batched questions,<br/>your answers| orch[Orchestrator session]
  orch -->|edits| ledger[(Workstream ledger<br/>a tracking issue)]
  orch -->|start, message| s1[Sub-session A<br/>worktree A]
  orch -->|start, message| s2[Sub-session B<br/>worktree B]
  orch -->|start, message| s3[Sub-session C<br/>worktree C]
  s1 & s2 & s3 -->|reports, handoffs,<br/>turn requests| orch
  s1 & s2 & s3 -->|own spec, implement,<br/>review, ship| repo[(Repository)]
```

## Words used here

| Term | Meaning |
| --- | --- |
| Workstream ledger | The one durable record of every sub-session: work item, worktree, state, blockers, next step, merge order, queues and handoffs. It lives in a tracking issue you name. Only the orchestrator writes it. |
| Batch | The sub-sessions started together between two capacity checks. |
| Heavy job | A run that loads the host for minutes or more: a full test suite, an image build, a cluster run. |
| Exclusive resource | Something only one heavy job may use at a time, such as a single test cluster. |
| Status pass | One sweep over every sub-session and every recorded blocker. |
| Emergency stop | Interrupting a session about to destroy data, push to a protected branch or exhaust the host. Nothing else qualifies. |

## What the orchestrator decides, and what it asks

| The orchestrator decides alone | It asks you |
| --- | --- |
| Sequencing and batch membership | Scope, accepting or parking a feature |
| Applying a recorded decision of yours to the case it names | Any change to, or bending of, a repository rule |
| Pausing its own admissions | Merging, unless the PR is a [contract-verified change](authority.md#contract-verified-merge) |
| Messaging sub-sessions | Releasing |
| Editing the ledger and archiving finished sub-sessions | Restarting a stopped session, recreating a failed one |

Your request to orchestrate grants exactly these writes: the ledger, dated comments recording your
answers on work-item issues, its own harm statements and handoffs in the ledger, and archiving the workstream's sub-sessions
under the close-out rules. It never writes a claimed feature document.

## Admission

Before starting any work, the orchestrator checks, in this order:

1. **Proportion.** The work has a harm statement, and machinery out of proportion to the harm goes to
   you first.
2. **Gates.** If the next gate the work reaches is blocked for everyone, it waits.
3. **Capacity and live sessions.** `scripts/host/capacity.sh` on the checkout and the temp directory
   passes, and a start stays within any live-session limit the project sets. Nothing
   overrides `capacity: blocked`, not even an urgent request from you.
4. **Batch limit.** At most three new sessions per batch, unless the project procedure sets another
   limit.
5. **Exclusive resources.** One heavy job at a time on each.

For each admitted work item the orchestrator uses an independent host worker session. It uses owner-visible sessions where supported and groups the workers by workstream where the host supports and permits grouping. The ledger records the actual session identity and owned worktree, and the worker verifies its checkout before it can change assigned work. A Goal continues the orchestrator's coordination. If visibility or grouping is unavailable the orchestrator reports that limitation; if independent workers are unavailable the work stays queued.

Batches ramp up. The next batch starts only when every session in the current one has reported its first
step or been recorded as pending or failed, or as stale before its first step, at least 10 minutes after
the last start, and after a fresh capacity check. The wait exists because
the check reads the one-minute load average, which lags sessions that have not started building yet.

A session is recorded as stale before its first step once the ledger holds its state report and the release
it waits for. It then no longer holds up the next batch, but its own batch does not count toward the ramp.

With a project batch limit of nine, the ramp looks like this:

```mermaid
flowchart LR
  b1[Batch of 3] -->|all reported, 10 min,<br/>check passed first time| b2[Batch of up to 6]
  b2 -->|counted toward the ramp| b3[Batch of up to 9]
  b2 -->|a member pending or failed,<br/>or stale before its first step,<br/>or check failed first| back[Next batch back to 3]
```

A session that stays pending without a worker is a capacity signal. The orchestrator records it, starts
nothing new until another session is archived, and never archives running sessions to recover from
overload.

## Heavy jobs take turns

Each exclusive resource has one queue in the ledger. A sub-session asks for its turn before a heavy job
and reports when the job ends.

```mermaid
sequenceDiagram
  participant A as Sub-session A
  participant O as Orchestrator
  participant B as Sub-session B
  A->>O: Turn on the test cluster?
  O-->>A: Granted (queue: A)
  B->>O: Turn on the test cluster?
  O-->>B: Queued behind A (queue: A, B)
  A->>O: Cluster run finished
  O-->>B: Granted (queue: B)
```

## Status passes

The orchestrator runs a status pass before every admission, after every sub-session report, and at least
every two hours while any sub-session is active or the ledger holds suspended work. Each pass:

- re-reads the repository context and checks its own plugin version;
- records each sub-session's state on the host: working, idle, pending, failed or archived;
- reads every recorded blocker at the source that clears it: the PR or issue with the forge CLI, the
  ledger's queue for an exclusive resource, an owner answer in the ledger, or the plugin release; a read
  that fails is unknown, never "merged" or "clear";
- checks the running-session limit before it tells a dependent session that its blocker cleared, and
  suspends that session instead when no slot is free;
- archives finished sub-sessions, starts suspending the idle and the stale, and resends an undelivered
  ready message only after verifying the recorded worker identity and read-only checkout-root report against
  the ledger's intended worktree; an unknown or mismatched check keeps the worker read-only for reconciliation;
- reports sessions waiting on a permission prompt, without answering the prompt;
- ends with one table of every sub-session and every open question for you, or one line saying nothing
  waits on you.

At most three sub-sessions with runnable work run at once, unless your project procedure sets another
`Running-session limit`. A session that has had no runnable work for two passes or 24 hours is
suspended: it writes a handoff, the orchestrator records it in the ledger and archives the session,
keeping its worktree and branch. When the blocker clears, the host shows the session archived and a slot
is free, a fresh session resumes from the handoff. A suspended session keeps its place in a resource queue.

## Automatic Goal continuation

A persistent Goal records a blocked status when the host's blocked-audit threshold is met and no meaningful work can advance.
The orchestrator checks the current ledger and live state before each continuation, works on any
runnable item and waits on verified live handles in the same turn. It records unchanged blockers and
honors an owner's pause. Unchanged automatic status reports stay out of chat. The ledger retains the
full status table, and explicit status requests still receive it. A Goal is complete only when the
original outcome is verified.

A paused Goal still permits explicitly authorized recovery tasks in a new owner turn. The orchestrator
executes and verifies that task under its own approval while the workstream Goal stays paused.
When a delivery is held, it verifies the reason and continues any separately authorized local work
that does not depend on that delivery. Recovery keeps the owner's selected model and reasoning effort.

## Messages, not interrupts

The orchestrator steers by message. A message can be followed by another; an interrupt makes the
session treat itself as stopped by you, and archiving is final. So it interrupts only for an emergency
stop, tells you at once, and leaves resuming to you.

Every fact and link is verified before it is relayed. Your answers are recorded, dated, on the work
item's issue, and the sub-session is pointed there.

## Plugin upgrades: suspend and resume

A session is stale when the plugin version it runs differs from the version installed locally, which
happens once you update the plugin. Claude Code compares the two and reports `plugin.stale`; Codex cannot,
so there the session is stale once you confirm that its running version differs from the one installed in
its profile. A stale session writes nothing. The orchestrator suspends a stale sub-session at once, without waiting for an archive approval,
and resumes the work in a fresh session once the host shows the stale session archived and the release has
landed.

```mermaid
sequenceDiagram
  participant O as Orchestrator
  participant S as Stale sub-session
  participant N as Fresh session
  O->>S: Send your handoff
  S-->>O: Handoff (worktree, branch, next step)
  O->>O: Record the handoff in the ledger
  O->>S: Archive, keeping worktree and branch
  O->>O: Wait until the host shows S archived
  O->>N: Start through admission (read-only)
  O->>O: Record N's session ID and the handover
  N-->>O: Report actual checkout root while read-only
  O->>O: Verify session identity and intended worktree
  alt Identity and checkout verified
    O->>N: Your ledger entry is ready
    N->>N: Check the entry and the archive, then continue
  else Unknown or mismatch
    O->>O: Keep N read-only and reconcile the entry
  end
```

The orchestrator sends a ready message only after verifying the fresh session's read-only checkout-root
report and identity against the ledger. An unknown or mismatched check keeps the worker read-only for
reconciliation.

The fresh session takes the feature over under the
[orchestration handover](../../plugins/vh-adlc/references/authority.md#handoff): your request to
orchestrate counts as the handover for a session the same orchestrator suspended, for the same feature.
It waits read-only for the ready message, checks its ledger entry and the archive, and asks you only when
a check fails or its checkout pins conventions older than the handover. Any other change of writer still
needs you in the receiving session.

If the orchestrator itself is stale, it sends you its handoff and stops steering. You start the
replacement orchestrator first, and it collects the reports again.

## Close-out

A sub-session ends in one of three ways:

- **Work finished.** The forge shows its work merged, or its issue closed with nothing to merge, or you
  said the work is abandoned. A session's own report of "done" is not enough. It is archived once its
  cleanup has finished.
- **Taken over.** Another session carries the feature on. It may be archived early, but only once its
  handoff is in the ledger and only in a way that keeps its worktree, branch and uncommitted changes.
  When you approved recreating a pending or failed session and the host shows its worker never started, the
  orchestrator's own record that it found no worktree, branch or uncommitted changes replaces the handoff.
  It checks again right before the archive.
- **Suspended.** It had no runnable work, so it wrote a handoff and the work waits in the ledger. It may
  be archived before the work is finished, but only once its handoff, naming its worktree, is in the
  ledger, and only in a way that keeps its worktree, branch and uncommitted changes for the session that
  resumes it.

On every route, an archive that might remove a worktree, branch or uncommitted changes the session kept,
or whose effect the orchestrator cannot tell, waits: the session stays open and the orchestrator asks you.

If open work needs a git-ignored file whose only copy is in a host-managed worktree, the worker copies that
one file to a private local directory you approved. Until the copy matches the file as it is now, or you say
the file is no longer needed, the session stays open and the orchestrator asks you. This never permits
copying a credential, or committing, pushing or uploading an ignored file.

When you ask for a general clean-up, the orchestrator first lists every candidate with its host, exact
session ID, work item link and work state, read from the forge in that turn. A closed PR that was not merged
and a state it could not read are shown as such. Your pick covers only the host and session ID in that list.
It does not say the work is abandoned, so for open work the orchestrator asks you that separately.

Right before any archive, the orchestrator reads that exact session again, and the forge too when the
archive rests on it. If the session is gone or a read fails, it archives nothing.

Before any archive, the orchestrator reads the session's latest events. While you have an unsettled
exchange there, the session stays open and the status pass lists it; a read that fails leaves it open
until a later pass reads it.

Handoffs go to the orchestrator by message and into the ledger, never into `/tmp`. After the last merge,
the orchestrator removes only what it created and no open work needs, then reports what it removed and kept.

## Project settings

A repository sets its specifics in the `## Orchestration` section of its project procedure: ledger
location, tracking issues, exclusive resources, heavy jobs, worktree provisioning, batch limit,
live-session limit, status pass interval, running-session limit, how long a session may wait before it is
suspended, and the scratch directory for handoff files. See
[configuring a repository](../user-guides/configuring-a-repository.md#write-the-project-procedure).
The [orchestration reference](../../plugins/vh-adlc/references/orchestrate.md) holds every rule and the
incidents that produced them.
