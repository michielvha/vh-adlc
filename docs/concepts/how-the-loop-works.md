---
title: "How the loop works"
description: "The steps a feature takes from idea to merged pull request, who acts at each step, and what the binary checks."
nav_order: 1
---

# How the loop works

vh-adlc runs a feature through a fixed loop: specify, review, accept, plan, implement, review, ship.
Four parties take part, and each has a fixed job.

| Party | Job |
| --- | --- |
| You, the owner | Answer open questions, accept the scope, ask to ship and decide merges. |
| The agent | Runs the operations: writes the spec, the tasks and the code, and records evidence. |
| An independent reviewer | Reviews the spec and the implementation at an exact commit, in a separate context. |
| The `vh-adlc` binary | Answers yes or no before every status change. It never edits the feature document or your code. |

## The lifecycle

```mermaid
flowchart TB
  subgraph specify [1. Specify, until you accept]
    direction LR
    idea([Idea or issue]) --> spec[Spec<br/>vh-adlc-spec] --> sreview[Spec review<br/>one advisory pass] --> revise[One revision<br/>with your answers] --> accept{You accept}
  end
  subgraph build [2. Build, on the feature branch]
    direction LR
    tasks[Tasks<br/>vh-adlc-tasks] --> impl[Implement<br/>vh-adlc-implement] --> ireview[Implementation review<br/>vh-adlc-review]
    ireview -->|a criterion not met| tasks
  end
  subgraph deliver [3. Deliver, when you ask]
    direction LR
    ship[Ship<br/>vh-adlc-ship] --> pr([Pull request]) --> merge{You merge}
  end
  specify -->|gate planned| build
  build -->|all met, gate complete| deliver
```

| Step | Operation | Status after | What you do |
| --- | --- | --- | --- |
| Specify | `vh-adlc-spec` | `draft` | Answer the open questions it asks. |
| Review the spec | `vh-adlc-spec review <path>` | `draft` | Read the summary and the disposition of each finding. |
| Accept | in the same session | `planned` | Reply with the accept line the agent gives you. |
| Plan | `vh-adlc-tasks` | `planned` | Nothing. |
| Implement | `vh-adlc-implement` | `in-progress` | Nothing, unless the design turns out wrong. |
| Review the code | `vh-adlc-review` | `in-progress` | Approve a third review if one is needed. |
| Complete and ship | `vh-adlc-ship` | `complete` | Ask to ship, then decide the merge. |

You can start anywhere with [`vh-adlc-resume`](../reference/operations.md#vh-adlc-resume). It reads
the document and Git, asks the binary for the next step, runs that one step and names the one after it.
You start that one in a fresh session.

## The binary decides each move

The agent never moves a feature on its own judgment. Every status change follows the same order:

1. Fetch the default branch, because the binary never fetches.
2. Run `vh-adlc gate <target-status> <doc>` while the document still has its current status.
3. Edit the status only when the result is `pass`.
4. Run `vh-adlc lint <doc>`.
5. Commit, with the gate's line in the commit body, for example
   `vh-adlc gate planned: pass (rules 1, docs ad0abe5)`.

A failing gate changes nothing. The agent reports each failing condition and stops. The
[statuses and gates](statuses-and-gates.md) page lists every condition.

When the binary cannot be installed or verified, the agent opens its report with
`deterministic checks unavailable` and does read-only work only.

## Where the rules come from

The workflow lives in the plugin. The engineering rules it applies, such as the feature document
format and the delivery convention, live in the conventions source: a public GitHub repository at one
full commit SHA. By default that repository is [vhco-pro/docs](https://github.com/vhco-pro/docs).

- A repository pins a revision of the default in its root `AGENTS.md`, or
  [declares its own conventions repository](../user-guides/configuring-a-repository.md#use-your-own-conventions-repository)
  there.
- Without either, the plugin uses its own pin from
  [knowledge.md](../../plugins/vh-adlc/knowledge.md).
- Every loop operation opens its report with the source it used, for example
  `Conventions: vhco-pro/docs@ad0abe5 (repository pin, AGENTS.md)`.

The same feature document format and the same gates therefore apply in every repository that uses the
same source. When the declared source is invalid or cannot be read, the operation stops; it never falls back
to the default. Your repository's own instructions apply on top; where they conflict, the local rule
wins and the agent reports the conflict.

## Not every task is a feature

Small work skips the feature document. Answering a question, editing docs, diagnosing a failure and
bounded maintenance each have their own lighter procedure. The [workflows guide](../user-guides/workflows.md)
shows which request leads where, and the [operations reference](../reference/operations.md) covers each
operation.
