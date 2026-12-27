---
title: "Agent jobs"
description: "Let coding agents work through labelled GitHub issues in the background, on your own Linux hosts."
nav_order: 5
---

# Agent jobs

Put a label on a GitHub issue and an agent on your own machine builds it. A model of another family reviews the result, and
you get a branch, a comment and a label. No chat has to stay open.

```mermaid
flowchart LR
  issue[Issue with the job label] --> build[Codex builds in its own worktree]
  build --> checks[Your checks]
  checks --> review[Another model reviews]
  review -->|findings, at most twice| build
  review --> ready[Branch, comment, ready label]
  review -->|still open| person[Needs a person]
```

The service never merges. By default it also pushes nothing.

## What you need

- A Linux host with systemd 254 or newer. Other systems are refused, also WSL.
- `git`, an authenticated `gh` whose login can write to the repository, and [Codex](https://developers.openai.com/codex/cli)
  0.177.1 or newer, signed in with `codex login`.
- A reviewer: Copilot CLI, signed in with its own `copilot login`, or Claude Code, signed in with `claude`.
- Services that go on after you log out: `loginctl enable-linger`.

The service uses these logins without you there. Check your provider's terms for unattended use before you install it.

## Settings

Add `.vh-adlc/jobs.yaml` to the default branch. The service reads it there before each job, so a job cannot change its own
rules.

```yaml
schema_version: 1
builders:
  - harness: codex
    weekly_limit_percent: 80
review:
  harness: copilot
  model: claude-opus-5.6
instructions: AGENTS.md
setup:
  - npm ci
checks:
  - npm test
  - npm run lint
```

| Field | Default | Meaning |
| --- | --- | --- |
| `schema_version` | required | `1`. |
| `builders` | required | A list; the first is the default. Each has a `harness`, for now only `codex`, and optionally `model`, `reasoning_effort` and `weekly_limit_percent`. From that share of the weekly allowance on, no new job starts. Without `model`, Codex uses its default, which can change; the comment on each job names the one that ran. |
| `review` | required | A `harness`, `copilot` or `claude`, and a `model`. A model of the builder's family is refused. A review that ran on another model than this one does not count; after three of them the job goes to a person. |
| `labels` | the names below | Other names for `job`, `priority`, `running`, `ready` and `needs_person`. |
| `branch_prefix` | `job/` | Issue 12 gets the branch `job/12`. |
| `time_limit_minutes` | `90` | For each run, each review, the setup and the checks. |
| `max_steps` | `10` | How many runs a large job may take before its first review. |
| `min_free_gb` | `20` | No new job starts with less free space. |
| `instructions` | none | A file in the repository with rules for every run. |
| `review_instructions` | none | The same for every review. |
| `setup` | none | Commands that prepare a new worktree. |
| `checks` | none | Commands that must pass. |
| `env` | none | Variables for setup, runs and checks. `{worker}` becomes the worker's ID. Not for secrets. |
| `read` | none | More paths the commands may read, such as a toolchain outside `/usr`. Programs in their `bin` directory are found by name: `/usr/local/go` makes `go` work. |
| `network` | `false` | Whether commands may use the network. |
| `deliver` | `branch` | `branch` keeps the result local, `push` pushes the branch, `pull_request` also opens a pull request. |
| `writers_only` | `false` | In a private repository, take only issues whose whole text is by people with write access. A public one always works this way. |
| `pick` | off | Let the service choose a clear issue when no job is left: `labels` to choose from, and `exclude`. |

An unknown field stops the jobs of that repository until it is fixed.

Checks run with the programs in `/usr/local/bin`, `/usr/bin`, `/bin` and the paths in `read`, not with the `PATH` of your shell. When a
check cannot find its program, the job goes to a person at once.

## Install

Run it with the binary of the plugin, from the plugin directory:

```sh
VH_ADLC=$(bash scripts/ensure-vh-adlc.sh)
"$VH_ADLC" jobs install --repo ~/code/my-project --worker 1 --worker 2
```

`install` prints which Codex and which review client it takes, with version and full path. It looks for them on the `PATH` of
the shell you run it in, and the service keeps that `PATH`. If it names the wrong program, put the right one first on `PATH`
and run `install` again. The log of the service names them too.

Repeat `--repo` for more repositories and `--worker` for more jobs at the same time. `install` first proves that this host
ends a job with everything it started, that commands cannot read your logins, and that the logins work. When something is
missing it says what, and changes nothing. When the service starts, it creates the labels the repository does not have yet. Run it again to change the repositories or the workers.

| Command | What it does |
| --- | --- |
| `jobs status` | Prints the jobs of this host as JSON. |
| `jobs update` | Moves the service to the binary that runs the command. |
| `jobs uninstall` | Stops and removes the service and its caches. Branches and the state of its jobs stay. |
| `jobs serve` | Runs the service in a terminal, with the flags of `install`. |

`journalctl --user -u vh-adlc-jobs` shows its log. You can install it on several hosts for one repository. They share the
list through GitHub, and no issue is built twice.

## Give it work

Label an issue yourself, or ask in a chat in Codex or Claude Code, from any machine:

```text
Add issue 12 to the agent jobs and put it first.
What are the agent jobs doing?
Pause the agent jobs in this repository.
```

| Label | Meaning |
| --- | --- |
| `agent-job` | Build this issue. Set it again for another attempt. |
| `agent-job-priority` | Before the others. |
| `agent-job-running` | A host is building it. |
| `agent-job-ready` | The branch passed your checks and the review. |
| `agent-job-needs-person` | It stopped, and the comment says why. |

Write in the issue what must be true when it is done and how to check it. The agent gets the title and the text, and no
comments. Set the label after your last change: a text that changed later is not built.

The comment on a finished job gives the branch, the commit, the check results and the review. Look at the branch, then merge
it as you would any other.

### Issues by other people

In a public repository anyone can write an issue, and such a text could tell the agent to do something else. There the service
builds only issues whose title and text come entirely from people with write access, whoever sets the label. For a report by
somebody else, ask the chat to add it: it drafts a new issue in its own words, shows it to you, and creates it after you
approve.

## Follow it in the Codex app

On the host, the Codex app lists each run in the section "Agent jobs", named after the repository, the issue and the step. Only
look there. A message you type starts a turn of your own that can change files of a running job, and the service does not
read it. When the job is ready or needs a person, its chats move to the archive of the app. Reviews are not in the app; their findings are in the comment.

## What a job can reach

| | |
| --- | --- |
| Reads | System tools, a copy of the repository, and the paths in `read`. |
| Writes | Its own worktree and cache. |
| Cannot reach | Your home directory, your GitHub, SSH, cloud, Codex and reviewer logins, your Codex settings, plugins and hooks, the apps connected to your ChatGPT account, and other processes. |
| Network | Off, unless you set `network`. `setup` may use it on a new branch. |

With `network: true` a job can send the contents of the repository anywhere.

## Updates

Between jobs, the service moves to a newer compatible version once you have updated the plugin in Codex or Claude Code on that host.
If the new version does not start, the old one comes back. An incompatible version is not taken; `status` then names it and the
reason, and `jobs update` takes it. Install with `--no-auto-update` to turn this off.

## What stays on the host

A job removes its worktree and its temporary files when it ends. Its prompts and answers stay in
`~/.local/state/vh-adlc/jobs` until the issue is closed, so close the issue once you are done with the result. The branch in
your checkout is yours: delete it after you have merged it. Each worker keeps one cache for each repository, so that the next
job starts faster. It goes when you take the worker or the repository off.

## When something is wrong

| You see | Do this |
| --- | --- |
| `install` says the services stop at logout | Run `loginctl enable-linger`. |
| `install` or `update` says a review client does not work | Another program with that name may come first on the `PATH` of your shell, such as the `copilot` of an editor. Install Copilot CLI or Claude Code itself, put its directory first and run the command again. |
| `install` says Codex failed the test of its sandbox | Update Codex. |
| `install` finds no review login | For Copilot, run `copilot login` once in a terminal; a login through `gh` does not count. For Claude Code, start `claude` and sign in. |
| Finished work waits for a review for a long time | The reviewer's login ran out or it has no allowance. The service cannot renew the login of Claude Code: start `claude` on the host now and then, or use Copilot. |
| A job keeps the running label | Its host is off, or the job waits; see `status` there. It goes on by itself. |
| No job starts | Ask the chat whether the list is paused. A full disk, a used allowance and an error in the settings are in the log. |
