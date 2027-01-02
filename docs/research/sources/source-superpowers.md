---
title: "Superpowers"
description: "Open: no verdict was recorded. A later comparison is tracked, and a comparative trial has yet to run."
verdict: "open"
received: "2026-12-18"
urls:
  - https://github.com/obra/superpowers
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/364
anchors:
  - superpowers
---

Reviewed 2026-12-18. [Superpowers](https://github.com/obra/superpowers) is an MIT-licensed development methodology distributed as skills for multiple coding harnesses, including Claude Code, Codex, Cursor and Factory Droid. Its [workflow](https://github.com/obra/superpowers#the-basic-workflow) spans requirements, approved design, planning, isolated worktrees, implementation, review and branch completion. These responsibilities overlap with vh-adlc's [development loop](../../specs/personal-development-loop.spec.md) and [lifecycle gates](../../concepts/statuses-and-gates.md).

Three areas warrant a closer comparison before adopting changes:

- [Skill discovery and routing](https://github.com/obra/superpowers/tree/main/skills/using-superpowers). Compare entry behavior across Codex, Claude Code and Droid with the native discovery evidence in the [compatibility matrix](../../reference/compatibility.md).
- [Execution modes](https://github.com/obra/superpowers#the-basic-workflow). Compare inline implementation followed by a fresh branch review with task-level delegation and reviews. The [token-usage trial](https://github.com/michielvha/vh-adlc/issues/80) can compare worker and main-agent usage, time and review quality while retaining the required vh-adlc gates.
- [Session diagnosis](https://github.com/obra/superpowers#when-something-goes-wrong). Compare evidence from a malfunctioning session with the existing [session retrospective](../../specs/session-retrospective.md) procedure and [observability issue](https://github.com/michielvha/vh-adlc/issues/52).

Superpowers also provides a precedent for packaging the same development method for Droid. The [Superpowers deep dive](https://github.com/michielvha/vh-adlc/issues/364) tracks the later source-grounded comparison. A comparative trial on vh-adlc has yet to run.

Superpowers separates generic development skills from the host's repository instructions. Its [skill priority rules](https://github.com/obra/superpowers/blob/main/skills/using-superpowers/SKILL.md#user-instructions) give `AGENTS.md`, `CLAUDE.md` and direct user instructions precedence. The [planning skill](https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md) also carries project-specific constraints from the specification into the plan. The reviewed documentation did not establish a configurable, version-pinned organization convention repository comparable to vh-adlc's shared conventions resolver.

Other projects explicitly separate their methodology from team knowledge. [AWS AI-DLC](https://awslabs.github.io/aidlc-workflows/harness-engineering/07-team-knowledge/) has separate framework and team knowledge directories, plus a separate rules layer. [Compound Engineering](source-compound-engineering.md) documents experimental Compound Packs for local or ref-pinned team rules. vh-adlc already supports repository-specific instruction files, review lenses, verification commands and a project procedure through its [configuration guide](../../user-guides/configuring-a-repository.md). Its shared [knowledge resolver](../../../internal/knowledge/knowledge.go) currently targets `vhco-pro/docs` specifically. The [configurable conventions source issue](https://github.com/michielvha/vh-adlc/issues/361) tracks the missing capability. The distinction to test is how well the workflows reuse an organization's existing templates, checks and policies across supported harnesses.
