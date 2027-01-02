---
title: "Agentify Codebase"
description: "Already have it: checks over written rules, short sessions, cheaper models. Our code files are not the cost here."
verdict: "have"
received: "2026-12-29"
urls:
  - https://www.linkedin.com/posts/rissalhedna_all-my-agents-ignore-agentsmd-so-to-keep-share-7543682797371019265-x_DB/
  - https://lnkd.in/p/etJmJKtF
  - https://rissalhedna.github.io/agentify/
  - https://github.com/rissalhedna/skills/tree/fd466b08e92d1ee71ce7b764fbf4d4d1b5effdb5/skills/agentify-codebase
follow_ups: []
---

A LinkedIn post by Rissal Hedna of 2026-12-29, about a skill of the same day under the MIT license, read at `fd466b08`. The skill puts written rules into fast checks, splits large files and stops them from growing again. We read the skill, its two reference pages and the author's page with the numbers. We read about ten of the 17 comments, and did not run the code.

The author reports 53 percent less cost and 43 percent less active time for a commit of 706 lines. The comparison covers one repository, with three days after the change. The splits and the checks landed together, so their effects cannot be told apart, and the page reports no defects or rework.

| Idea | Verdict | Reason and evidence |
| --- | --- | --- |
| Turn a written rule into a check wherever a check can decide it | Already have it | The [retrospective](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/retro.md) has a category for it, and the binary's gates work this way. |
| One task per session, short output, a fresh start after a long pause | Already have it | [Session context rules](https://github.com/michielvha/vh-adlc/blob/main/docs/specs/session-context-rules.md) |
| A cheaper model for building, a stronger one for design | Already have it | Each loop role takes a model in the [loop settings](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/loop-settings.md). [Issue 80](https://github.com/michielvha/vh-adlc/issues/80) covers checking that a session runs on it. |
| A worktree for each parallel agent | Already have it | [Work items](https://github.com/michielvha/vh-adlc/blob/main/docs/specs/work-item-lifecycle.md) |
| Split large files and lock their size | No, for this repository | Of 1,057 Go and TypeScript files, 12 pass 1,000 lines, and 11 of those are test code or its helpers. Look again if product code grows that way. |
| Ship the size lock as a vh-adlc feature | No | Which files are too large, and how to split them, belongs to each project and its linter. |

One proposal went to another project of the owner, where large product files change often.
