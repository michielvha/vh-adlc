---
title: "Orchestration"
description: "How one orchestrator session starts, steers and closes many sub-sessions across a workstream without overloading the host or losing work."
nav_order: 6
---

# Orchestration

Large workstreams run as many sessions at once, one per issue or feature. `vh-adlc-orchestrate` turns one
session into the orchestrator: it starts work the host can carry, relays your decisions and closes
sessions without losing their work. What it starts is a [work item](#work-items), so its sessions, test
databases, worktree and branch end together when the work is done. Each sub-session still runs its own operations and gates.
The orchestrator changes no feature status itself.

To start one, follow [orchestrate many sessions](../user-guides/orchestrating-sessions.md).

```mermaid
flowchart TB
  owner([You]) <-->|batched questions,<br/>your answers| orch[Orchestrator session]
  orch -->|start, finish, status| ledger[(Work item records<br/>and issue comments)]
  orch -->|start, message| s1[Sub-session A<br/>worktree A]
  orch -->|start, message| s2[Sub-session B<br/>worktree B]
  orch -->|start, message| s3[Sub-session C<br/>worktree C]
  s1 & s2 & s3 -->|reports, handoffs,<br/>turn requests| orch
  s1 & s2 & s3 -->|own spec, implement,<br/>review, ship| repo[(Repository)]
```

## Words used here

| Term | Meaning |
| --- | --- |
| Work item | One piece of work and everything made for it: chats, resources, a worktree and a branch. |
| Ending | How an item ends: `merge`, `chat` or `word`. |
| Responsible chat | The chat that started the item, usually the orchestrator, or the one that took it over. |
| Resource | Something a repository's own command makes for an item, such as a test database. |
| Workstream ledger | The records of the work items, which `status` shows. Handoffs, your answers and resource queues are comments on the issues. |
| Heavy job | A run that loads the host for minutes or more: a full test suite, an image build, a cluster run. |
| Exclusive resource | Something only one heavy job may use at a time, such as a single test cluster. |
| Status pass | One run of `status --hosts` and acting on what it shows. |
| Emergency stop | Interrupting a session about to destroy data, push to a protected branch or exhaust the host. Nothing else qualifies. |

## Work items

Starting a piece of work writes down what it is for, what belongs to it and how it ends. There are three ways:

- **`merge`**: its code is merged. This is the usual one.
- **`chat`**: a worktree that a client made for a chat ends when that chat is archived and its commit is on the default branch.
- **`word`**: somebody says so. Use it for a reserved test database, a preview or a release checkout, which look empty and are still needed.

```mermaid
flowchart LR
  start["start<br/>branch, worktree,<br/>test database"] --> work[Work and review]
  work --> merge[Merge]
  merge --> finish["finish<br/>chats, database,<br/>worktree, branch"]
  work -->|dropped or replaced| finish
  finish -->|changed files, or still in use| kept[Kept, with the reason]
```

After a merge, one command ends everything that merge contained, on all your hosts. If the agent forgets, the plugin's hooks run it, or
remind the agent once. When a new attempt replaces an old one, the old one ends with it.

Nothing is forced. Everything is read before the first removal, and what is removed must be proven merged and proven to be this item's: a branch or
worktree that only has the same name stays. Changed files and work in use are kept, with the reason. A branch that is dropped or replaced can be brought back.
Worktrees that nobody registered are reported and never removed. A local file such as `.env` that cannot be made again is moved to
`~/.local/state/vh-adlc/saved/`, and `status` names it until you delete it.

Codex chats are archived by the command. Claude chats have no public command for that, so the agent archives them with its own tool, from
the exact list it gets.

Ask for the status at any time. It shows every host, what is left and why, and what waits for your decision:

```text
Use vh-adlc-orchestrate to show the status of all hosts.
```

## What the orchestrator decides, and what it asks

| The orchestrator decides alone | It asks you |
| --- | --- |
| Sequencing and which items start together | Scope, accepting or parking a feature |
| Applying a recorded decision of yours to the case it names | Any change to, or bending of, a repository rule |
| Pausing its own admissions | Merging, unless the PR is a [contract-verified change](authority.md#contract-verified-merge) |
| Messaging sub-sessions | Releasing |
| Editing the ledger and archiving finished sub-sessions | Restarting a stopped session, recreating a failed one |

Your request to orchestrate grants exactly these writes: the ledger, dated comments recording your
answers on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document
without a `branch` field for an acceptance you gave in the orchestrator's own session, and archiving the workstream's
sub-sessions under the close-out rules. It never writes a claimed feature document.

## Admission

Before starting any work, the orchestrator checks:

1. **Proportion.** The work has a harm statement, and machinery out of proportion to the harm goes to
   you first.
2. **Gates.** If the next gate the work reaches is blocked for everyone, it waits.
3. **Exclusive resources.** One heavy job at a time on each.

The `start` command checks the rest, and refuses when the host has no room or when `max_running` items of this orchestrator
already have a running chat. Nothing overrides that, not even an urgent request from you.

For each admitted work item the orchestrator uses an independent host worker session. It uses owner-visible sessions where supported and groups the workers by workstream where the host supports and permits grouping. The ledger records the actual session identity and owned worktree, and the worker verifies its checkout before it can change assigned work. A Goal continues the orchestrator's coordination. If visibility or grouping is unavailable the orchestrator reports that limitation; if independent workers are unavailable the work stays queued.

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

The orchestrator reads `status --hosts` before it starts new work and before it reports to you. It shows, in this order:

- what waits for you, with the exact reply where one is recorded;
- what could not be read, such as a host that did not answer; the result is then `incomplete`, never `clean`;
- finished work that still has something left, with the reason and the next command;
- open work, with a conflict, failing checks, a cleared blocker, or commits that are not pushed;
- worktrees that nobody registered.

The orchestrator checks the running-session limit before it tells a dependent session that its blocker cleared, and
suspends that session instead when no slot is free. It reports sessions waiting on a permission prompt, without answering the
prompt. A session that has stopped on an error, a limit or a sign-in is the exception to this and to the suspensions below,
as the last paragraph of this section says.

A session that has finished its one operation, with a next step that needs nothing from you first, is
suspended at once. Any other that has not stopped is suspended once it has had no runnable work for two passes or 24 hours,
unless your project sets another limit.
A suspended session writes a handoff, and the orchestrator records it in the ledger and archives the
session, keeping its worktree and branch. Once the host shows the session archived, any blocker has
cleared and a slot is free, a fresh session resumes from the handoff. A suspended session keeps its
place in a resource queue.

A worker that may write keeps its handoff file current from its ready message on, so a turn that ends without
warning leaves the handoff behind. Each pass also reads the host's record of every live session. When one has
stopped on an error, a usage or spend limit or an expired sign-in, the orchestrator notes the kind of stop and
any reset time in the ledger, without copying the host's message, and reports the stop to you once. A stopped
session keeps its work item and is not suspended. Once your recorded word or the host shows the cause gone, the
orchestrator treats it as a cleared blocker, except that with no free slot the session stays open until the next
pass. Restarting, recreating or archiving it follows the rules for pending and failed sessions.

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

A message that delivers a result names the request, the exact commit or item it answers and every session
already known to have the result, also by a separate message. The receiver passes it on only to a session not
named there.

A brief changes only by a message from the orchestrator that names the rule or scope it replaces and states the
new one with its limits. Such a message changes coordination within the orchestrator's own grant. A wider scope
or an exception to a rule needs your decision, which the session reads in the dated record and never takes from
a quotation. A session that gets an instruction that neither its brief nor such a record covers holds that
action, asks, and carries on with its other work.

The session in which you give an acceptance records it. For a feature document without a `branch` field, which
nobody has claimed, that can be the orchestrator: it commits the acceptance row with your words in the commit
message and changes no status. A claimed feature is accepted in its own session. A relayed acceptance never lets
a sub-session write that row, and the session that carries the feature on moves its status only on a passing
gate. In a repository that reserves features, that session also needs your approval to take the reservation
over.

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
  said the work is abandoned. A session's own report of "done" is not enough. `finish` then ends the whole work item.
- **Taken over.** Another session carries the feature on, in the same worktree or in a new item that replaces this one.
- **Suspended.** It had no runnable work, so it wrote a handoff and the work waits in the ledger. Its worktree, branch and
  uncommitted changes stay for the session that resumes it.

When you ask for a general clean-up, your pick covers only the host and session ID in the list you got.
It does not say the work is abandoned, so for open work the orchestrator asks you that separately.

Before any archive, the orchestrator reads the session's latest events. While you have an unsettled
exchange there, the session stays open and the status pass lists it; a read that fails leaves it open
until a later pass reads it.

Handoffs go to the orchestrator by message and into the ledger, never into `/tmp`. After the last merge,
the orchestrator removes only what it created and no open work needs, then reports what it removed and kept.

## Project settings

`.vh-adlc/items.yaml` turns work items on and holds the limit of running items, the folder for worktrees and the commands for test
databases. The `## Orchestration` section of the project procedure holds the tracking issues, exclusive resources, heavy jobs, how long a
session may wait before it is suspended, and the scratch directory for handoff files. See
[configuring a repository](../user-guides/configuring-a-repository.md#turn-on-work-items).
The [orchestration reference](../../plugins/vh-adlc/references/orchestrate.md) holds every rule and the
incidents that produced them.
