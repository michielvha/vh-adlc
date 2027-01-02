---
title: "Your Queue Is Your Agentic SDLC"
description: "Better than ours: jobs wait for the jobs they depend on. Agent jobs know only priority and age."
verdict: "better"
received: "2026-12-28"
urls:
  - https://blog.tacoda.dev/your-queue-is-your-agentic-sdlc-2a89b2aa5332
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/502
  - https://github.com/michielvha/vh-adlc/issues/476#issuecomment-8138304136
---

An article by Ian Johnson on blog.tacoda.dev, a 13 minute read. The copy we read said "1 day ago" on 2026-12-28, so it is from about 2026-12-27. It names no license, so this record uses the ideas only.

The site refused the page reader and a browser. The owner supplied the text, without the pictures and link targets. The author describes his own setup and gives no measurements of it. The references below were found by title.

His point: a model should not decide what runs next. A person approves a plan with dependencies, a queue enforces the order, and models only write the plan and work inside a job.

| Idea | Verdict | Reason and evidence |
| --- | --- | --- |
| A job starts only when the jobs it depends on have landed | Better than ours | [Agent jobs](https://github.com/michielvha/vh-adlc/pull/498) order by priority and then issue number (`Order` in `internal/jobs/queue.go`). They ignore GitHub's own "blocked by" links between issues, which its API returns as `blockedBy`. |
| Remove a class of collisions instead of solving each one | Better than ours | A follow-up exists elsewhere. |
| A bug job writes a failing test first, a fixed step sees it fail, and the test is then locked | Try it first | [vh-adlc-implement](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md) asks for the failing test, and the agent itself reports it. In agent jobs, `reviewPrompt` in `internal/jobs/text.go` gives the reviewer the results after the change only. [Issue 476](https://github.com/michielvha/vh-adlc/issues/476) covers checks that cannot tell right from wrong. |
| Each task lists the files it will change, and tasks that overlap wait | No | Tried on 19 branches that jobs like these had built in parallel, 60 pairs. Outside shared and generated files, 41 pairs touched a common file and 6 had a merge conflict there. The rule would hold back far more work than it saves. Listing line ranges could change this. |
| A queue instead of a model that coordinates | Already have it | Agent jobs use GitHub labels as the queue, and no model picks the order of labelled jobs. [Orchestration](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/orchestrate.md) keeps a model for owner questions and blockers. |
| Restart without losing work, repeated steps do nothing, limits on retries and time | Already have it | Agent jobs keep a folder per job, repeat a run that was cut off, allow two fix rounds and stop at a time limit. |
| "Done" is decided by checks, not by the builder | Already have it | An agent job is ready only when the checks pass and a model of another family has no findings, on the same commit. |
| One writer per change | Already have it | One worker and one branch per agent job. Features have one writer by the [authority rules](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/authority.md). |
| A workflow per kind of work, in a settings file | Already have it | The [lifecycle table](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/lifecycle.md) routes each kind of work. [Issue 353](https://github.com/michielvha/vh-adlc/issues/353) covers settings per repository. |
| Checkpoints that take the default answer when nobody replies in time | No | Silence would count as an owner's approval. The author has not turned it on for himself either. |
| A person starts every job | No | It makes the owner the bottleneck, which agent jobs exist to remove. The approval of the text stays. |
| Many small pull requests per feature | No | The delivery rules land a feature as one pull request with a commit per task. |

## References in the article

| Reference | What it adds here |
| --- | --- |
| Walden Yan, [Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents), 2025-06-12 | Read. Agents that write in parallel make decisions that conflict. We keep one writer per change. |
| Walden Yan, [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working), 2026-04-22 | Read. One writer, with other agents that only advise. A reviewer works best with a clean context, and the builder may answer a finding instead of obeying it. Agent jobs do both. |
| Cemri and others, [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657), version 3, 2025-10-26, CC BY-NC-ND 4.0 | Read in part: the first quarter, the middle through a summary, not the appendices. 14 ways to fail, from 1,642 traces of 7 frameworks. Step repetition is the most common one read, with 15.7%. |
| [iii](https://github.com/iii-hq/iii), the engine under the author's queue | Not opened, only found. Agent jobs need no engine beyond GitHub and systemd. |
| Ian Johnson, The PR isn't the point, and his book Hands-On iii | Not found by a search. |
| CRAP, CodeScene, Temporal, Trigger.dev, Port, Tessl, Factory, Warp | Only named in the article. Not opened. |

None of the three that were read led to another proposal.

## Follow-ups

The owner approved all three on 2026-12-28: [issue 502](https://github.com/michielvha/vh-adlc/issues/502) for jobs that wait, a [comment on issue 476](https://github.com/michielvha/vh-adlc/issues/476#issuecomment-8138304136) for the failing test, and one in another project.

The conflict count is textual only. It says nothing about two changes that merge cleanly and still do not work together.
