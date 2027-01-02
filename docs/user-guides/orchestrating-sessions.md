---
title: "Orchestrate many sessions"
description: "Start an orchestrator for a workstream, answer its questions, and stop, resume or close its sub-sessions."
nav_order: 5
---

# Orchestrate many sessions

`vh-adlc-orchestrate` turns one session into the coordinator of many. Each sub-session takes one issue or feature
in its own worktree. Use it when several pieces of work can move at the same time. For one feature, use the
[feature loop](../get-started/first-feature.md).

This page shows how to run it. [Orchestration](../concepts/orchestration.md) explains the rules behind it.

## 1. Prepare the workstream

1. Create one issue to hold the ledger. The orchestrator records every sub-session there.
2. Create an issue for each piece of work, and say why it matters. Work without a clear harm or benefit comes back
   to you as a question.
3. Add the project's limits to the `## Orchestration` section of your
   [project procedure](configuring-a-repository.md#write-the-project-procedure). These lines matter most:

   ```markdown
   ## Orchestration

   - Ledger location: https://github.com/OWNER/REPO/issues/120
   - Exclusive resources: the test cluster
   - Heavy jobs: `make test-e2e`
   ```

You can start without that section. The orchestrator then asks where the ledger is and uses the defaults.

## 2. Start it

```text
/vh-adlc:vh-adlc-orchestrate Coordinate issues #121, #122 and #125. The ledger is issue #120.
```

It checks the host's capacity first, then starts as many sub-sessions as the host's size allows: one for each CPU or for each 4 GiB of memory,
whichever gives less, and at least three. [Set another number](configuring-a-repository.md#how-many-items-run-at-once) for a repository or a host. More follow when
the first ones have reported and the host has room. When the check says `capacity: blocked`, nothing starts, even if you ask
for it. Free some space or wait for the load to drop.

## 3. Answer its questions

The orchestrator decides the order of work and who gets a turn on a shared resource. It asks you about:

- the scope of a feature, and whether to accept or park it
- a change to a rule of the repository
- merges and releases
- restarting a stopped session, or recreating a failed one

It collects questions and puts them to you together. Answer in the orchestrator session. It records each answer,
with the date, on the issue it belongs to.

The exception is accepting a claimed feature, one whose document has a `branch` field: accept it in that
feature's own session.

Ask `status` at any time for a table of every sub-session and everything that waits for you.

## 4. Steer, pause and close

| You want to | Do this |
| --- | --- |
| Change a sub-session's course | Tell the orchestrator. It sends the sub-session a message. |
| Start nothing new for now | `Admit no new work until I say so`. Running sub-sessions finish. |
| Update the plugin | Update it. The orchestrator suspends each sub-session that runs the old version and resumes the work in a new one. If the orchestrator itself is old, it gives you a handoff and you start a new one. |
| Clean up | `List the sub-sessions we can archive`. You choose from the list it shows. |

A sub-session that has finished its one operation is suspended at once when the next step needs nothing from
you, so that step starts in a fresh session. Any other idle sub-session is suspended after two status passes or
24 hours, unless you set another limit. One that has stopped on an error, a limit or an expired sign-in counts
as failed and is not suspended. A suspended session writes a handoff first, and its worktree and branch stay.

A sub-session is archived as finished only when GitHub shows its work merged, or its issue closed if there was
nothing to merge, or when you say the work is abandoned.

## If something is wrong

| You see | It means |
| --- | --- |
| A sub-session stays pending | The host has no room for another worker. The orchestrator starts nothing new until one is archived. |
| A sub-session waits for permission | Answer the prompt in that session. The orchestrator reports it and never answers it for you. |
| A sub-session stopped on an error, a limit or an expired sign-in | The orchestrator reports it once, as a failed session, and keeps its work. You decide how it goes on. Clear the cause first, for example by signing in again. Restarting or recreating it needs your approval. |
| Two sessions claim one feature | Stop one of them. A feature has [one writer](workflows.md#reserve-a-feature-while-you-work). |
