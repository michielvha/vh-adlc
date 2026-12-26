---
title: Per-task development environments for vh-adlc
type: analysis
issue: https://github.com/michielvha/vh-adlc/issues/483
---

# Per-task development environments for vh-adlc

A developer should be able to start work on an issue, run the app from that checkout and return to the same run after a disconnect. If a change needs a preview, the developer should be able to tell which revision it shows. Keep Git worktrees as the default. Try Codewire as an optional way to run the task in its own VM.

## What each environment isolates

| Environment | What it provides | When to use it |
| --- | --- | --- |
| [vh-adlc worktree](../../specs/orchestration-worktree-start.md) | Each sub-session starts in its own checkout. The repository supplies the commands to run and test the app. | Editing and checks that can share the host's tools and services. |
| [Stackweaver worktree slot](https://github.com/michielvha/stackweaver/blob/d99550d39518e3d6fa924f7538372526a6039189/scripts/agent-slot.sh) | The slot number selects API and Vite ports, a Postgres database, a Redis logical database, an object bucket and a worker volume. The infrastructure is shared. | Run a branch's migration against its own database while the main checkout keeps serving its users. |
| [Stackweaver Compose slot](https://github.com/michielvha/stackweaver/blob/d99550d39518e3d6fa924f7538372526a6039189/scripts/compose-slot.sh) | A separate Compose project runs the full stack, including its own database and identity service. It shares the host Docker engine. | Test a fresh install or seed one revision and upgrade to another using the same volumes. |
| [Codewire VM](https://codewire.sh/docs/environments) | A separate Linux kernel, Docker daemon and persistent disk. Sessions can survive a disconnect and the VM can publish ports. | Run a task that needs its own machine or keep a service available for inspection after leaving the terminal. |

A local Codewire VM can write to a live-mounted project folder. Use a disposable checkout and check what the guest can reach. The trusted host mode runs as the host user and provides no VM isolation. The credential proxy protects supported provider keys, but applications can read secrets passed directly into their environment. [Security model](https://codewire.sh/docs/reference/security) · [Docker inside a VM](https://codewire.sh/docs/environments/docker)

## What vh-adlc could reuse

The [shared development loop](../../specs/shared-development-loop.md) leaves Stackweaver's slot commands with the project. A repository could supply its own start, readiness, test and cleanup commands. Stackweaver could use its existing scripts. A small project might only need a worktree and a dev server.

The [one-host pilot](https://github.com/michielvha/vh-adlc/issues/320) calls for one Codex worker in a worktree. The [integration follow-up](https://github.com/michielvha/vh-adlc/issues/353) covers Codex and Claude Code. A future environment integration could associate the issue and attempt with the checkout, native session, running services and exact revision. Factory could show the same status, preview and check evidence that a developer can inspect directly. A preview of the running app can use the host's [native preview tools](../../specs/optional-native-previews.md) where available.

## Later trial

Use the `cw` CLI on a lab host with a disposable repository and test data. Compare a native worktree with a local Codewire VM for each harness. Keep the starting commit, task, model and checks fixed within each pair. Record the tool versions, setup steps, time to a working preview, resource use and operator interventions.

1. Start the app and make a small visible change. Record the issue, attempt, native session ID and resulting commit. Check the preview and test output against that commit.
2. Disconnect and reconnect. Verify that the same run and service are reachable and that no second worker started. Record what happens if the session or environment cannot be recovered.
3. Check that the VM only receives the intended checkout and scoped access. Verify that the guest cannot use the host Docker socket. Use harmless fixtures to check access outside the project.
4. Save the evidence, then remove the trial resources. Check that the preview closes, the disposable services stop and the original checkout remains intact.

Record the results here. Recommend an opt-in VM backend only if it preserves native session ownership and revision-linked evidence and solves a concrete problem worth the extra setup. Otherwise keep the worktree path and the repository's own commands. Codewire remains untested in vh-adlc. [Research sources](../../research/sources.md#codewire)
