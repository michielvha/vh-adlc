---
title: "Compound Engineering"
description: "Open: no verdict was recorded. A later comparison is tracked, and no trial has been performed."
verdict: "open"
received: "2026-12-18"
urls:
  - https://github.com/EveryInc/compound-engineering-plugin
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/363
anchors:
  - compound-engineering
---

Reviewed 2026-12-18. [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin) is an MIT-licensed development plugin for multiple coding harnesses. Its workflow takes a change through requirements, planning, implementation and review, then records useful lessons for future changes. It also documents an autonomous loop with pull request and CI handling.

[Compound Packs](https://github.com/EveryInc/compound-engineering-plugin/blob/main/docs/guides/packs.md) is an experimental mechanism for supplying organization-specific rules independently of the skills. A repo declares packs in `compound.yaml`. Sources can be repo-relative folders, machine-local folders or version-pinned Git repositories. The planning and review skills select applicable rules using conditions in each rule's frontmatter and cite the source file when applying a rule. The pack documentation describes semantic rule selection by the agent and an inheritance mechanism for extending a shared pack.

Areas for later evaluation in vh-adlc:

- Compare the declared source, rule provenance and organization-to-project extension model with the [configurable conventions source issue](https://github.com/michielvha/vh-adlc/issues/361) and existing [repository settings](../../user-guides/configuring-a-repository.md).
- Compare task-specific context selection with the [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80). Measure whether applying only relevant rules reduces total usage and retains applicable requirements in planning and review.
- Compare its [PR babysitter](https://github.com/EveryInc/compound-engineering-plugin/blob/main/docs/guides/ce-babysit-pr.md) with vh-adlc's revision-linked review and CI evidence in the [workstream orchestration spec](../../specs/workstream-orchestration.md).

The documentation establishes a close precedent for separating the development methodology from team-owned rules. The [Compound Engineering deep dive](https://github.com/michielvha/vh-adlc/issues/363) tracks the later source-grounded comparison. No integration or trial has been performed.
