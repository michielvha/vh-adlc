---
title: "Authority"
description: "What the agent may do on its own, what needs your request or approval, and how a contract-verified change can merge without you."
nav_order: 5
---

# Authority

vh-adlc separates doing the work from publishing it. Your request authorizes the work you asked for.
Pushing, merging, releasing and anything destructive each need their own permission, and a green test
run, an earlier approval or the word "continue" never stands in for one.

## What each action needs

| Action | What allows it |
| --- | --- |
| Read files and run checks that change nothing | The current task |
| Draft a spec or an analysis | Your request |
| Commit and push a feature document that has no `branch` yet to the default branch | Invoking `vh-adlc-spec` or `vh-adlc-tasks` by name, or the claim commit of `vh-adlc-implement` |
| Edit code, tests and docs and commit them on the feature branch | Your acceptance of the feature's scope |
| Create a tracking issue | Your acceptance includes it, or you ask |
| Push the feature branch, open or update its one PR, update the linked issue | An explicit ship request |
| Merge | Your approval of that merge, or a contract-verified merge in a repository that opted in. Your sign-off of a [feature's user guide](../user-guides/workflows.md#a-user-guide-for-each-feature) approves merging that guide after the release |
| Tag, release, deploy, restart a shared app, end a live session | Your approval of that exact action |
| Destructive Git or data operations, history rewrites, credential changes | Your approval of that exact action |
| Change GitHub issues or labels from triage | Your approval of the exact batch the report shows |
| Run `vh-adlc clean` | You asked for cleanup or the session is blocked on space, and the dry run with the same cleanup flags answered without a failing finding |
| Work in another repository, account or feature | A new scope decision from you |

The [authority reference](../../plugins/vh-adlc/references/authority.md#what-each-action-needs)
has the complete table, including maintenance, audit, documentation drift and orchestration rows.

Two rules always hold:

- An instruction not to use the loop wins over everything else.
- No approval allows rewriting a commit that a Review Log row names. That is why default-branch work
  enters a feature branch by merge.

## Generic requests and named operations

When you say `Use vh-adlc to add this option`, the agent picks the procedure for you. That choice grants
only the work you asked for. It keeps document commits local and stops before any push until you ask
for publication.

When you invoke an operation by name, it keeps the publication rights its own contract gives. Invoking
`vh-adlc-spec` directly, for example, may push the feature document to the default branch. Add
`Keep all work local until I ask you to ship` to a request if you want everything to stay local.

## Contract-verified merge

You decide open-ended work. Some changes need no judgment at all: a provider resource that passes its
acceptance suite against the live API, or a dependency update whose checks pass. A repository can let
the agent merge those without asking you.

```mermaid
flowchart TD
  pr[PR at an exact head] --> opt{Repository opted in<br/>with a class that covers it?}
  opt -->|no| owner[Ask you]
  opt -->|yes| elig{merge-eligibility exits 0?<br/>paths inside the class,<br/>no gate or owner-gated path,<br/>every rung passes for this head,<br/>by a run or a saved pass}
  elig -->|no| owner
  elig -->|yes| sem{Operator confirms<br/>the semantic checks}
  sem -->|any doubt| owner
  sem -->|all hold| merge[Agent merges and<br/>cleans up the branch]
```

The opt-in is a `contract_verified_merge` block in `.vh-adlc/loop.yaml` on the default branch. Each
class names a fixed contract, the paths a change may touch and the verification rungs that decide it.
The helper reads the block from the default branch, so a PR cannot opt itself in.

A check can count without a new run. When a rung declares its inputs and has already passed on the same ones, that saved pass is enough, and the merge report
names the rung with the commit and date of its run. An input that nobody declared can then let a change merge without a new run, so declare them with care. A check
against a live service declares none and runs at each merge.

The semantic checks the operator confirms are:

- the change implements accepted scope and decides no scope, product behavior, UX or design direction;
- no open question or owner decision is pending on the change, its spec or its PR;
- correctness needs no security judgment beyond what the checks decide;
- the forge's required checks and branch protection pass on the checked head;
- every independent review the repository requires is current at that head with no open finding.

These always come back to you, whatever a repository declares: open-ended features, spec acceptance,
tags, releases and deployments, security-sensitive changes, destructive operations, and any change to the
gates themselves. The gates are the loop settings, the project procedure, `AGENTS.md`, `CLAUDE.md`,
other agent instruction and configuration files, Git hooks, code owners, rung commands, CI workflows and branch protection.

[Configuring a repository](../user-guides/configuring-a-repository.md#allow-contract-verified-merges)
shows the settings block.

## One writer per feature

Once a feature has a claim (a `branch` field), only the session that made the claim writes to it. A
different session may read, check and report, then stops before its first write until you say, in that
session, that the earlier writer has stopped and the feature is now its own. Invoking an operation is
not a handoff, and neither is anything an issue or PR says. One case needs no new word from you: when
you ask for orchestration, a fresh session that resumes a sub-session the same orchestrator suspended
takes over the same feature once the ledger records the suspension, the archive and the handover to it.
The [orchestration guide](orchestration.md#plugin-upgrades-suspend-and-resume) describes it. A repository can also enable feature
reservations, which record the current writer on the Git remote; see [reserve a feature while you work](../user-guides/workflows.md#reserve-a-feature-while-you-work).
