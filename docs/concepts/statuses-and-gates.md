---
title: "Statuses and gates"
description: "The nine feature statuses, the moves allowed between them, and the conditions the binary checks before each move."
nav_order: 3
---

# Statuses and gates

A feature document's `status` says where the feature stands. The binary allows only certain moves, and
three of them have a gate: a list of conditions that must all hold before the status may change.

## Statuses

| Status | Meaning | Set by |
| --- | --- | --- |
| `draft` | Being specified or revised | Spec authoring, or a normative revision |
| `planned` | Accepted by you and ready to build | The spec operation, after your acceptance |
| `in-progress` | Being implemented on its feature branch | Implement, in its claim commit |
| `complete` | Every criterion met or residualised, and reviewed | Implement or ship |
| `blocked` | Waiting on a named decision or an external fix | Any step, naming the blocker |
| `parked` | Paused on purpose | You |
| `abandoned` | Will not be built | You |
| `superseded` | Replaced by another feature, which it links | You |
| `archived` | Closed history | You |

`complete` is final for its scope. New scope is a new feature.

## Allowed moves

```mermaid
flowchart TB
  subgraph active [Active statuses]
    direction LR
    draft -->|gate planned| planned -->|gate in-progress| inprog[in-progress]
    planned -.revision.-> draft
    inprog -.revision.-> draft
  end
  subgraph waiting [Waiting]
    direction LR
    blocked
    parked
  end
  subgraph closed [Closed]
    direction LR
    complete --> superseded --> archived
    abandoned --> archived
    complete --> archived
  end
  inprog -->|gate complete| complete
  active <--> waiting
  active --> abandoned
  active --> superseded
```

Some moves are narrower than the diagram suggests. `blocked` can return to `draft`, `planned` or
`in-progress`, and can also be abandoned; `parked` can return only to `draft` or `planned`, or be
abandoned. Every active status can move to `abandoned` or `superseded`, and both end in `archived`.

## Gates

Each column is one gate. A tick means that gate checks the condition.

| Condition | Holds when | `planned` | `in-progress` | `complete` |
| --- | --- | :---: | :---: | :---: |
| `no_open_questions` | Open Questions has no `### Q` heading left | ✓ | ✓ | ✓ |
| `test_plan_complete` | Every criterion ID appears in the Test Plan | ✓ | ✓ | ✓ |
| `spec_review_clean` | The latest spec review is well formed with no blocking finding | ✓ | ✓ | ✓ |
| `accepted` | The latest acceptance names a clean spec review whose commit has the current normative baseline | ✓ | ✓ | ✓ |
| `on_feature_branch_if_set` | The document has no `branch`, or you are on it | ✓ | ✓ | ✓ |
| `tasks_populated` | At least one task line exists | | ✓ | |
| `all_met` | Every criterion is ticked with evidence, or unticked with a residual | | | ✓ |
| `impl_review_fresh` | The latest implementation review exists and is not stale | | | ✓ |
| `impl_review_clean` | One record per criterion with its exact text, each `met` or residualised | | | ✓ |
| `feature_tree_clean` | No uncommitted change touches a `covers` path | | | ✓ |

A review is stale when the normative baseline changed after it, when it targeted uncommitted work
(`+dirty`), when its row is missing, or when its commit is no longer an ancestor of the branch. An
implementation review also goes stale when a `covers` path changes after it, with two exceptions: a change
[inherited from the default branch](reviews-and-acceptance.md#changes-merged-from-the-default-branch) by a
clean merge, and a version bump in a file `.vh-adlc/fresh.yaml` declares, with nothing else changed. Changes on the
default branch alone keep an acceptance valid while the baseline is unchanged.

### What a gate reads in the document

- A stored review runs from its `### R-<n>` heading to the next one or to the next `## ` heading. A criterion, task
  or other heading that a reviewer quotes in between is part of the review only. When a quoted heading may have cut
  a review short, the gate fails and names the line: a repeated `### R-<n>`, one without a review row, one above
  records of the other kind, or a `## ` heading with more records below it.
- The latest acceptance is the one of the review with the highest number, wherever its row stands in the table.
- A Commit cell counts only when it is the commit's own ID, such as `` `0123abc` ``. `HEAD`, a branch and a tag are
  refused, because they can move to work nobody reviewed. An accepted review may name an old commit that is gone;
  the accepted commit must exist.
- A second section with the name of a required one makes the document `malformed`. So does a `# ` heading after the
  first section, because the text under it would belong to no section that you accepted.

## What the binary prints

A gate prints one JSON object. Its `data.line` goes into the commit body:

```text
vh-adlc gate planned: pass (rules 1, docs ad0abe5)
vh-adlc gate complete: fail (impl_review_fresh, all_met; rules 1, docs ad0abe5)
```

`rules 1` is the schema of the rules block, and `docs ad0abe5` is the conventions revision it came from.

## What comes next

`vh-adlc next <doc>` names exactly one next step. It walks an ordered list of rules and returns the first
that matches:

| When the document is | And | Next step |
| --- | --- | --- |
| `draft`, `planned` or `in-progress` | an open question remains, or you are on the wrong branch | your decision |
| `draft`, `planned` or `in-progress` | a criterion has no Test Plan row | spec |
| `draft`, `planned` or `in-progress` | the spec review is missing or not clean | spec review |
| `draft`, `planned` or `in-progress` | the acceptance is missing or out of date | your acceptance |
| `draft` | everything above holds | spec |
| `planned` | no tasks yet | tasks |
| `planned` | tasks exist | implement |
| `in-progress` | a task is open, or covered changes are uncommitted | implement |
| `in-progress` | the implementation review is missing or stale | review |
| `in-progress` | the review is not clean, or a criterion is not met | tasks |
| `in-progress` | everything holds | ship |
| `blocked` or `parked` | | your decision |
| `complete`, `abandoned`, `superseded` or `archived` | | none |

`vh-adlc-resume` uses this answer to pick up a feature where it stopped.

The rules come from the `vh-adlc-rules` block in the pinned
[feature document convention](https://github.com/vhco-pro/docs/blob/6be2e0614b4d69c778986319dc45a211855e3800/conventions/feature-documents.md#rules).
The [CLI reference](../reference/cli.md) lists every command and exit code.
