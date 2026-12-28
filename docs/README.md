---
title: "vh-adlc documentation"
description: "Install the plugin, take a feature from spec to pull request, and look up concepts, operations and commands."
layout: overview
---

# vh-adlc documentation

vh-adlc is a plugin for Codex, Claude Code and VS Code that gives coding agents a fixed way to work.
For a feature, one Markdown document holds the spec, the plan, the evidence and every review. A small
Go binary checks that document before each status change, independent reviewers check the spec and the
code, and you decide what gets accepted, shipped and merged. The same plugin also triages backlogs,
sweeps dependencies, audits code and documentation, and coordinates many sessions at once.

```mermaid
flowchart TB
  subgraph before [Before you accept]
    direction LR
    spec[Spec] --> review1[Spec review] --> accept{You accept}
  end
  subgraph after [After you accept]
    direction LR
    tasks[Tasks] --> impl[Implement] --> review2[Implementation review] --> ship[Ship a PR] --> merge{You merge}
    review2 -.criterion not met.-> tasks
  end
  before --> after
```

## Where to start

| If you want to | Read |
| --- | --- |
| Install it | [Install vh-adlc](get-started/installation.md) |
| Try it on a small change | [Your first feature](get-started/first-feature.md) |
| Understand the loop | [How the loop works](concepts/how-the-loop-works.md), then the other [concepts](concepts/README.md) |
| Set it up for your project | [Configuring a repository](user-guides/configuring-a-repository.md) |
| Find the right operation | [Operations](reference/operations.md) and [workflows](user-guides/workflows.md) |
| Look something up | [CLI](reference/cli.md), [agents and roles](reference/agents-and-roles.md), [compatibility](reference/compatibility.md) |

## All pages

**Get started:** [installation](get-started/installation.md), [your first feature](get-started/first-feature.md).

**Concepts:** [how the loop works](concepts/how-the-loop-works.md), [feature documents](concepts/feature-documents.md),
[statuses and gates](concepts/statuses-and-gates.md), [reviews and acceptance](concepts/reviews-and-acceptance.md),
[authority](concepts/authority.md), [orchestration](concepts/orchestration.md).

**User guides:** [configuring a repository](user-guides/configuring-a-repository.md), [workflows](user-guides/workflows.md),
[investigate a problem](user-guides/investigating-a-problem.md), [triage a backlog](user-guides/triaging-a-backlog.md),
[orchestrate many sessions](user-guides/orchestrating-sessions.md),
[plan with GitHub Projects](user-guides/planning-with-github-projects.md),
[run a retrospective](user-guides/running-a-retrospective.md), [managing plugins](user-guides/managing-plugins.md), [Remote Control host](user-guides/remote-control-host.md).

**Reference:** [operations](reference/operations.md), [agents and roles](reference/agents-and-roles.md),
[CLI](reference/cli.md), [compatibility](reference/compatibility.md), [marketplace](reference/marketplace.md).

**Security and comparisons:** [verifying releases](security/verifying-releases.md),
[vh-adlc vs BMAD-METHOD](comparisons/vh-adlc-vs-bmad-method.md).

## For contributors

- [Contributing](../CONTRIBUTING.md): project layout and local checks.
- [Publishing releases](internal/releasing.md): CI, preview versions and signing.
- [Feature documents](specs/): the plans, decisions and acceptance evidence behind each capability.
- [Research sources](research/sources.md): papers, tools and the vh-adlc decisions or trials they informed.
- [Host evidence](../tests/vh-adlc/evidence/): recorded validation runs.
