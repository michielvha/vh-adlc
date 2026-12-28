---
title: "Uzi"
description: "Open: no verdict was recorded. Its dashboard, CLI and evals serve as references for existing work."
verdict: "open"
received: "2026-12-15"
urls:
  - https://github.com/vtmocanu/uzi
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/259
  - https://github.com/michielvha/vh-adlc/issues/179
  - https://github.com/michielvha/vh-adlc/issues/80
anchors:
  - uzi
---

Received 2026-12-15. Reviewed the [Uzi repository](https://github.com/vtmocanu/uzi) at [08ed0fdb](https://github.com/vtmocanu/uzi/commit/08ed0fdb6074991e716fb481fd6b7539d1f39096), including its published dashboard and plan approval screenshots.

Dashboard inspiration retained on 2026-12-16. The handoff records the sidebar, decision inbox, interactive board, and Uzi's bundled CLI skill for Claude Code and Codex. The vh-adlc proposal adds a dependency canvas and optional WorkOS sign-in around the existing plugin and CLI workflow. It starts with the existing Mac prototype. [Dashboard research and handoff](https://github.com/michielvha/vh-adlc/blob/f0925940e2b924a003766b70319b2b245b5b6834/docs/research/uzi-workstream-dashboard.md) · [Workstream ledger](https://github.com/michielvha/vh-adlc/issues/179)

- The overview gives priority to work that needs the owner's attention, groups open PRs, and distinguishes work the owner must resume from work that can retry on its own. For the [private Mac dashboard](https://github.com/michielvha/vh-adlc/issues/259), use this as a reference for showing what each decision blocks, when its evidence was observed, and where to act. The pilot already shows owner questions and supports pairing links with native chats. [Overview code](https://github.com/vtmocanu/uzi/blob/08ed0fdb6074991e716fb481fd6b7539d1f39096/web/src/lib/overview.ts) · [Dashboard screenshot](https://github.com/vtmocanu/uzi/blob/08ed0fdb6074991e716fb481fd6b7539d1f39096/.github/readme/dashboard-dark.png)
- The CLI and web app share the API. The CLI documents JSON output, exit codes, and the source of effective settings, and embeds release-matched help. This is a reference for making workstream status and receipt discovery available to both people and agents. [CLI documentation](https://github.com/vtmocanu/uzi/blob/08ed0fdb6074991e716fb481fd6b7539d1f39096/docs/cli.md)
- Evals pin the issue and base commit, record candidate harnesses, models and limits, and report reviewer disagreement and grading spend separately. Compare the report format with the existing [token usage trial](https://github.com/michielvha/vh-adlc/issues/80). Uzi's optional judge also offers a cross-run view of recurring recommendations. The [session retrospective](../../specs/session-retrospective.md) already records recurrence. [Evals](https://github.com/vtmocanu/uzi/blob/08ed0fdb6074991e716fb481fd6b7539d1f39096/docs/evals.md) · [Run judge](https://github.com/vtmocanu/uzi/blob/08ed0fdb6074991e716fb481fd6b7539d1f39096/docs/judge.md)
