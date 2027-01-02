---
title: "mac-tidy"
description: "Better than ours: limits that fit the machine, cleanup without asking, and stopping leftover processes. A queue for heavy runs was not taken."
verdict: "better"
received: "2027-01-02"
urls:
  - https://github.com/Jaffar17/mac-tidy
follow_ups:
  - https://github.com/michielvha/vh-adlc/issues/531
---

A set of shell scripts by Jaffar Abbas for a Mac that runs several Claude Code sessions at once. It makes heavy builds and tests take turns, cleans up idle build daemons, containers and merged worktrees, and warns before memory runs out. MIT license, version 0.1.0 of 2027-01-01, read at `dd9bf3ad`. We read the README, the changelog, the settings, the queue script, the worktree script, the memory checks and the titles of its open issues. We did not read the report, the notifier or the container script, and did not run any of it.

The repository is four days old. Its changelog says that it was tested on one 16 GB Mac and that other sizes were only simulated.

| Idea | Verdict | Reason and evidence |
| --- | --- | --- |
| A hook before each shell command holds heavy ones in a queue that all sessions on the machine share, and lets them through when there is room | Better than ours | Our [capacity check](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/loop.md#check-host-capacity-before-any-fan-out) only answers "blocked", and the session has to come back by itself. Turns for a heavy job exist only under an [orchestrator](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/orchestrate.md), which grants them by message. [Issue 527](https://github.com/michielvha/vh-adlc/issues/527) asks for turns and has no mechanism yet. |
| Reserve the place between letting a command through and its processes showing up, and always let one heavy job run | Better than ours | Two of our sessions can check at the same moment and both start. The second rule prevents every session from waiting on the others. Both belong in issue 527. |
| Look at memory pressure and swap before starting heavy work | Better than ours | [capacity.sh](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/scripts/host/capacity.sh) checks disk and CPU load only. [Issue 150](https://github.com/michielvha/vh-adlc/issues/150) assumes that it checks memory. |
| Recognize heavy commands by a long pattern of tool names | No | It misses a script that calls the tool, and it needs upkeep for every tool. A project already names its checks in `verification_rungs`. |
| Remove a worktree after its pull request has merged, unless it holds work | Already have it | [Work items](https://github.com/michielvha/vh-adlc/blob/main/docs/specs/work-item-lifecycle.md) remove only what is proven merged. mac-tidy also keeps a worktree that is open in an editor. |
| Clean up on a schedule, and earlier when room gets short | Better than ours | `vh-adlc clean` runs only on request or when a session is already blocked ([rule](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/clean.md#procedure)). |
| Limits that scale with the machine | Better than ours | Our check blocks at 90% disk use, whatever the size of the disk, and `max_running` is 3 on every host ([work items](https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/references/items.md#settings)). |
| Stop an idle process that no living program owns | Better than ours, for finished work only | `finish` keeps a worktree while any process works in it, so a forgotten server keeps it for good. |
| Stop idle build daemons, containers and apps, and stop running builds in an emergency | No | vh-adlc removes only what its own runs or a project's manifest declare, and never stops work it does not own. This is a job for a tool for the whole machine. |
| Use mac-tidy on the owner's Mac next to vh-adlc | No, for now | It manages memory. The recent stops came from disk space and CPU load. Its hook also changes the settings of every session. Look again when memory becomes the limit and the tool has been used on larger Macs. |

The first comparison looked at one Mac and proposed two comments, a queue on issue 527 and a memory check on issue 150. On 2027-01-02 the owner took neither: work must not wait for a turn, and the question was what vh-adlc can learn for running and cleaning up many sessions on many machines. The second comparison gave the three ideas on schedule, limits and leftover processes. They went into [issue 531](https://github.com/michielvha/vh-adlc/issues/531).
