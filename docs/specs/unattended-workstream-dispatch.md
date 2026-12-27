---
status: draft
status_description: "Rewritten to a host service that works through labelled issues; one spec review, the owner's answer to Q1 and acceptance are open."
issue: https://github.com/michielvha/vh-adlc/issues/320
branch: feat/unattended-workstream-dispatch
goal: "Codex works through labelled GitHub issues one after another on a host, without a chat that has to stay open."
covers:
  - internal/jobs/
  - cmd/vh-adlc/main.go
  - cmd/vh-adlc/main_test.go
  - plugins/vh-adlc/skills/vh-adlc-jobs/
  - plugins/vh-adlc/references/jobs.md
  - docs/user-guides/codex-jobs.md
  - tests/vh-adlc/check.test.ts
---

# Plan: Codex jobs from GitHub issues

A small service on a Linux host takes GitHub issues with a label, gives each one to a fresh Codex run and has a
second run review the result.

## Context

### Owner summary

You label an issue `codex`, from a chat or from your phone, and it becomes a job. A service on your own machine takes
the jobs one by one: first those with the priority label, then the oldest. Each job gets a new Codex run in its own
worktree and branch, with a time limit. A second, read-only run then compares the result with the issue. If it finds
something, Codex gets one round to fix it. After that the issue is labelled ready or needs a person, with a comment that
says what happened. The next job starts either way.

No chat has to stay open. When Codex's weekly allowance reaches the share you set, the service waits and goes on
by itself later. After a restart of the machine it continues where it was.

Results stay on your machine as local branches. A repository can choose to have branches pushed or pull requests
opened. The service never merges (Q1). An optional setting lets it pick a small open bug itself when no job is
left; it is off by default.

Only a label set by somebody with write access counts. If the issue's text changes after that, the label has to be set
again, and comments are never given to Codex. The commands Codex runs cannot read your GitHub, SSH or cloud logins, or
the Codex login itself.

This replaces the dispatcher you accepted earlier, with its claims, receipts, wake-ups and visible worker chats. That code
never reached `main`, so there is nothing to remove there. You give up seeing each job as a chat; you see it on the issue.
The service needs Linux with systemd, and one host serves a repository.

The sandbox, the time limit and the allowance check were tried by hand on Linux. Everything in the Test Plan is still to
do. Accepting this allows the build to be finished on its feature branch. Merging, releasing, installing it on
a host and turning on any setting that publishes need your approval separately.

### Background

The harm: small, clear work waits until the owner starts a chat for it, and stops when that chat ends or its model has no
allowance left. That happens every day and does not heal by itself. The simplest alternative is to start `codex exec` by
hand for each issue, which still needs a person at every start.

The earlier design kept a coordinator chat alive and passed work to native threads through recorded claims, receipts and
wake-ups. In ten days of use it closed one issue, and it then waited a week on a single claim. Its code is not on `main`:
`git log --all -- plugins/vh-adlc/scripts/host` lists only the capacity and Remote Control scripts. A shell script that
gives `codex exec` one brief after another has since worked on the owner's host. This design is that script, with GitHub
as its queue and a review step.

Native features were checked first, as `AGENTS.md` (Native harness features) asks. Codex's scheduled tasks need the
desktop app running when they use local files, so they do not run on a headless host. Codex has the parts below, and the
service uses them: `codex exec` for a run, permission profiles for the sandbox, `--output-schema` for the answer and
`account/rateLimits/read` for the allowance. When Codex can take labelled issues on the user's own host without the
app, this service can go.

Tried on 2026-12-27 on Ubuntu with systemd 255 and Codex 0.179.0:

- Under a permission profile that names the worktree, a command could not read `~/.codex/auth.json`, `~/.ssh`,
  `~/.config/gh/hosts.yml` or other checkouts, and could not write to `/tmp` or the repository's `.git`, reach the network, or use
  the Docker or systemd sockets. It could write in the worktree and run `git status` and `git log`.
- Commands did inherit the service's whole environment, so the service must build a clean one.
- `systemd-run --user -p RuntimeMaxSec=7` ended a Codex sandbox and both its children, one of them started with `setsid`.
- `codex app-server` answered `account/rateLimits/read` with the used percentage, the window of 10080 minutes and
  the reset time, without starting a model turn.

## Scope

In scope: the `vh-adlc jobs` commands, the settings file, a skill for Codex and Claude Code, and a user guide.

Out of scope:

- Merging, releasing, closing issues and removing branches.
- Work in the vh-adlc feature loop. A job writes no feature document and changes no feature status.
- Running several jobs at the same time, and macOS or Windows as the host.
- Showing jobs as native chats, and the interface for other consumers that
  [#353](https://github.com/michielvha/vh-adlc/issues/353) describes.
- Not handled: two hosts that serve the same repository. The running label makes the second one leave a job alone, but two
  that look at the same moment can both take it.
- Not handled: a person with write access who labels a harmful issue. The sandbox limits what such a job can reach; the label
  is their approval of the text.

## Design

### Home and form

The service is `internal/jobs` in the `vh-adlc` binary, reached as `vh-adlc jobs`. The binary is one verified file without
a runtime, and it already reads YAML settings strictly (`internal/settings`). A script in the plugin would need Bun on the
host and would sit in a directory that changes with every plugin update.

| Existing part | Used |
| --- | --- |
| Strict settings reader | Yes, for the settings file. |
| Review route (`cli.ts review`) | No. It reviews a feature document's criteria at a conventions revision, and a job has neither. The review run uses the same two rules that route relies on: ignore the user's configuration and rules. |
| Gates | No. A job has no feature status. |
| Capacity check | No. The service checks free space itself before each job. |

| Command | What it does |
| --- | --- |
| `vh-adlc jobs install --repo <checkout>` | Copies the binary to the state directory and writes and starts a systemd user service. `--repo` can be repeated. Running it again updates both. |
| `vh-adlc jobs uninstall` | Stops and removes the service. Branches and the state directory stay. |
| `vh-adlc jobs serve --repo <checkout>` | The service itself. It can also run in a terminal. |

The service uses the host's `git`, `gh` login and Codex login. Installation reports a missing tool or login and changes
nothing. Recovery needs only the host: the queue is on GitHub, the results are Git branches, and running `install` again
rebuilds the rest.

### Settings

`.vh-adlc/jobs.yaml` in the adopting repository, read from the default branch on `origin` before each job, so a job cannot
change its own rules. An unknown field or value refuses the file, and the service takes no job from that repository until
it is fixed. A repository without the file is not served.

| Field | Default | Meaning |
| --- | --- | --- |
| `schema_version` | required | `1`. |
| `labels` | `codex`, `codex-priority`, `codex-running`, `codex-ready`, `codex-needs-person` | Names for `job`, `priority`, `running`, `ready` and `needs_person`. |
| `branch_prefix` | `job/` | The branch is this plus the issue number. |
| `time_limit_minutes` | `90` | For each Codex run, and for the setup and the checks. |
| `weekly_limit_percent` | `80` | No new job starts at or above this share of the weekly allowance. |
| `min_free_gb` | `20` | No new job starts with less free space. |
| `instructions` | none | A file in the repository with rules every run gets. |
| `setup` | none | Shell commands that prepare a new worktree. |
| `checks` | none | Shell commands that must pass. |
| `env` | none | Variables for setup, runs and checks. Not for secrets: the file is committed. |
| `read` | none | Extra paths commands may read, such as a toolchain under the home directory. |
| `network` | `false` | Whether commands may use the network. |
| `model`, `review_model`, `reasoning_effort` | Codex's default | Passed to Codex. |
| `deliver` | `branch` | `branch` keeps the result local, `push` pushes it, `pull_request` also opens a pull request. |
| `pick` | off | `label` (such as `bug`) and `exclude`, a list of labels the service leaves alone. |

### Which issue is a job

A job is an open issue with the job label and without the running label. Issues with the priority label come first, then
the lowest number. With several repositories the same order applies across all of them, and a tie goes to the
repository named first.

One GitHub query returns the text, its last edit, and the label and rename events. The service then checks:

1. The person who last set the job label has write or admin permission on the repository now. A bot does not count.
2. The text was not edited and the title not changed at or after that moment.

An issue that fails a check is not run. It loses the job label and gets the needs-person label and a comment with the
reason. The same rule holds for private repositories, because one rule is easier to trust than two. An issue template
that adds the job label does not get around it: the label then counts as set by the author.

The run gets the title and text from that same query, the instructions file and its own checkout. It gets no comments, and
it is told which text came from the issue. Files in the repository that the issue links are in the checkout. Links to
anything else are not followed.

The repository variable `VH_ADLC_JOBS` with the value `paused` stops new jobs; the current one finishes. Only people with
write access can set it.

### One job

1. Wait while the repository is paused, disk space is low or the allowance is used up to the limit.
2. Set the running label. Create the worktree and branch from the default branch on `origin`, or use the branch if an earlier
   attempt left one. Run `setup`, which is code from the default branch, outside the sandbox. When the branch already
   has commits, `setup` runs in the sandbox.
3. Start `codex exec`. Its answer has a fixed form: whether the work is done, a commit message and a report.
4. The service commits what changed. Codex cannot, because `.git` is read-only for it. The service turns Git hooks off for
   this and for every other Git command in the worktree, because a job can change hook files.
5. Run `checks` in the same sandbox as the run.
6. Start the review run with the issue text, the range of commits and the check results. It may only read. It answers
   with a list of findings, which may be empty.
7. With a finding or a failed check, start one more run that gets them, then repeat steps 4 to 6 once.
8. Deliver, comment, and replace the job and running labels with ready or needs a person.

An issue is ready when the last checks passed and the last review has no findings. In every other case it needs a person:
the run says it cannot do the work, changes nothing, fails, or reaches its time limit, or findings remain. Unfinished
work is committed on the branch with a subject that says so. The worktree is then removed without force; if
Git refuses, it stays and the comment says where.

The comment gives the branch, the commit, the check results, the review's findings and Codex's report. An `@` in it is
broken up so it notifies nobody. To try again, a person changes the text if needed and sets the job label again.

### Sandbox and credentials

Runs and checks use one Codex permission profile. Commands may read system tools, the repository's `.git` and the
paths in `read`, and may write the worktree and a cache directory of their own. The review run has the worktree
read-only. Everything else is denied, including the home directory, the Codex login, `/tmp` and local sockets. A `read`
entry that is or contains the home directory, or that contains or lies in `.ssh`, `.aws`, `.kube`, `.docker`, `.config/gh`,
`.config/gcloud`, `.netrc`, `.git-credentials` or the Codex directory, refuses the settings.

Codex starts with `--ignore-user-config` and `--ignore-rules`, so the user's settings cannot widen this. Its environment holds
`PATH`, `HOME`, the locale, `CODEX_HOME`, cache paths and `env`, and nothing else. `HOME` for commands is the cache directory.
Before the first job the service runs a probe in the profile. If the probe can read the Codex login, or cannot run, the
service takes no job and says why in its log.

With `network: true` commands can send the repository's contents anywhere. That is the adopter's choice.

### Processes, restarts and the allowance

Each run, setup and check is its own transient systemd unit with the time limit as `RuntimeMaxSec`. systemd ends every process in
it, including detached ones. The unit is bound to the service, so stopping or killing the service ends it too. When the
service runs in a terminal, it stops the unit itself, and it stops a leftover unit when it starts. This is
the failure [#443](https://github.com/michielvha/vh-adlc/issues/443) describes for the review route.

The state directory, `~/.local/state/vh-adlc/jobs`, holds the worktrees, the cache and one folder for each job with its
prompt and output. The service has no other record. After a restart, an issue with the running label and a folder on this
host is continued first, in its worktree. A job interrupted twice needs a person, so one that brings the host down cannot
do so forever. An issue with the running label and no folder here belongs to another host and is left alone.

Before each job the service reads the allowance from Codex. When that fails it waits; it does not assume there is room. When
a run fails, it reads the allowance again. If a limit is reached, the job is not failed: the service waits and starts the
same step again. An unreachable GitHub or `origin` also means wait and retry.

### Picking a bug

With `pick` set and no job left, the service lists open issues with the pick label that somebody with write access wrote,
without an assignee, a linked pull request, an excluded label or one of the service's own labels. A read-only run
chooses at most one that is small and clear, and says none when in doubt. The choice becomes a job with the text the service
read. The same list is not offered twice.

### The chat

The skill `vh-adlc-jobs` lets a chat in Codex or Claude Code add a job, put it first, take it off, pause or resume a
repository and show what is waiting, running, ready or stuck. It does this with `gh` on labels and the
variable, so it works from any machine and needs no connection to the host. It writes or improves the issue's text before
it sets the label, and it never does the job itself.

## Acceptance Criteria

- [ ] AC-12: Someone with write access labels an open issue and closes every chat. Later the issue has the ready label and a comment that names a local branch with the change, the check results and the review's outcome.
- [ ] AC-13: Jobs run one at a time, priority first and then the lowest number. A job that fails, gets stuck or reaches its time limit gets the needs-person label and a comment with the reason, and the next job starts without anyone doing something.
- [ ] AC-14: An issue labelled by somebody without write access, or changed after it was labelled, is never given to Codex. Comments never reach a run.
- [ ] AC-15: A command in a run, a check or a review cannot read the host's GitHub, SSH, cloud or Codex login, in a file or in its environment, and cannot write outside its worktree and cache.
- [ ] AC-16: After the time limit, a stop of the service or a kill of the service, no process of the job is left. The service starts again after a reboot and continues the interrupted job; a job interrupted twice needs a person.
- [ ] AC-17: At the configured share of the weekly allowance no new job starts, and the service goes on by itself when there is room again. A job that ran out of allowance is continued and is not marked as failed.
- [ ] AC-18: A result with a review finding or a failed check gets exactly one fix round. It is ready only when the last review has no findings and the last checks passed.
- [ ] AC-19: Without a delivery setting nothing is pushed. With one, the branch is pushed or a pull request is opened, and nothing is ever merged.
- [ ] AC-20: Without the pick setting only labelled issues are worked on. With it, and no job left, the service takes at most one eligible bug at a time, and never one that is assigned, excluded or written by somebody without write access.
- [ ] AC-21: From a chat in Codex and in Claude Code, the owner can add a job, put it first, pause, resume and see the state of every job, also from a machine other than the host.

## Test Plan

Tests named `internal/jobs` run the real service code against a real Git repository and small stand-ins for `gh` and `codex`
that enforce the rules the test needs. The live procedure uses a disposable private repository, the real Codex and an
installed service on a Linux host.

| Criterion | Proof |
| --- | --- |
| AC-12 | Live procedure: install the service, label an issue that describes a failing test, end the chat. Pass: the branch holds a fix, the test passes there, and the issue has the ready label and the comment. |
| AC-13 | `internal/jobs`: four issues, of which one has priority, one fails and one exceeds a limit of seconds. Assert the order of starts, that no two overlap, and the labels and reasons at the end. |
| AC-14 | `internal/jobs`: labels set by a reader, a triager, a bot and a former writer; a text and a title changed after the label; a relabel after the change; a comment holding a marker. Assert which issues start a run and that the marker is in no prompt. Then read the real GitHub answer for a labelled and edited issue in the live repository. |
| AC-15 | A test with the real Codex sandbox, without a model: commands in the run, check and review profiles try to read planted logins at each listed path and the environment, and to write outside. The test fails when Codex is missing. A second case widens the profile and asserts that the probe refuses to start. |
| AC-16 | A test with real systemd units: a stand-in run starts a detached child. Assert that it exists, then that it is gone after the time limit, after SIGTERM to the service and after SIGKILL. Restart and assert that the job continues, and that a second interruption ends in needs a person. Live: reboot the host during a job. |
| AC-17 | `internal/jobs`: an allowance of 79, 80 and 100 percent, one that cannot be read, and one that runs out during a run. Assert starts, waiting and the final label. |
| AC-18 | `internal/jobs`: reviews that return nothing, one finding once, and a finding twice, and a check that fails once and twice. Assert the number of runs and the label. |
| AC-19 | `internal/jobs`: each `deliver` value against a bare remote, with a planted hook in the worktree. Assert the remote's branches, the pull request call, that the hook did not run, and that no merge is requested. |
| AC-20 | `internal/jobs`: candidates that each break one rule and one that breaks none, with `pick` on and off. Assert which are offered to the choosing run and that a refused list is not offered again. |
| AC-21 | Live procedure in Codex and in Claude Code, on a machine without the service: perform each action by asking for it. Pass: the labels and the variable on GitHub match, and the service acts on them. |

## Tasks

- [ ] T9 `internal/jobs/settings_test.go`, `internal/jobs/settings.go` - strict settings with defaults and refused paths; its tests pass (AC-15, AC-19, AC-20)
- [ ] T10 `internal/jobs/queue_test.go`, `internal/jobs/queue.go` - order, label trust, edits after the label and pause; its tests pass (AC-13, AC-14, AC-21)
- [ ] T11 `internal/jobs/unit_test.go`, `internal/jobs/unit.go` - transient units and the permission profile; the process and sandbox tests pass (AC-15, AC-16)
- [ ] T12 `internal/jobs/job_test.go`, `internal/jobs/job.go` - one job from worktree to comment, with checks, review and one fix round; its tests pass (AC-13, AC-18, AC-19)
- [ ] T13 `internal/jobs/serve_test.go`, `internal/jobs/serve.go` - the loop, the allowance and restarts; its tests pass (AC-13, AC-16, AC-17)
- [ ] T14 `internal/jobs/pick_test.go`, `internal/jobs/pick.go` - picking a bug; its tests pass (AC-20)
- [ ] T15 `cmd/vh-adlc/main_test.go`, `cmd/vh-adlc/main.go`, `internal/jobs/install.go` - the commands and the service file; its tests pass (AC-12, AC-16)
- [ ] T16 `plugins/vh-adlc/skills/vh-adlc-jobs/SKILL.md`, `plugins/vh-adlc/references/jobs.md`, `docs/user-guides/codex-jobs.md`, `tests/vh-adlc/check.test.ts` - the skill and the guide; the package checker passes (AC-21)
- [ ] T17 The live procedure on a Linux host, with its evidence recorded here (AC-12, AC-14, AC-16, AC-21)

## Open Questions

### Q1: Should there be a setting that lets the service merge?

**Recommendation:** A. Leave merging out until the reviews of finished jobs have proven themselves; it can be added later as one more value.

| Option | You get | It costs |
| --- | --- | --- |
| **A. No merge setting** | Every change on a default branch still passes through a person or an existing merge procedure | You or a chat merges each ready branch |
| **B. A setting, off by default** | A repository can let ready pull requests merge once GitHub's required checks pass | One wrong review can then change a default branch, and in some repositories start a release |

**Why this is yours:** it decides who may change a default branch.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | R-1 | spec | `76a14b29` | gpt-6.2-sol | procedural | 0 blocking, 7 should-fix, 0 nits |
| 2026-12-16 | R-1 | spec | `61bf3e65` | n/a | n/a | accepted by owner |
| 2026-12-17 | R-2 | spec | `64a43597363cac8c197d20d8a8d07b84edf6ee44` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nits |
| 2026-12-17 | R-2 | spec | `5ff53199ec41d2dd95174c25af82903621b4acbf` | n/a | n/a | accepted by owner |
| 2026-12-27 | R-3 | spec | `858d02f58f6344e88d4a58d161117bc367c9eb1b` | gpt-6.2-sol | procedural | 0 blocking, 8 should-fix, 0 nits |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Issue intake and launch, AC-01, Test Plan AC-01
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:33,41-43` gives the coordinator responsibility for admission and the dispatcher an atomic claim per issue and revision. It leaves the ordering between those actions undefined. An interactive admission can take the same issue or the last running slot while the dispatcher holds its local claim. `plugins/vh-adlc/references/orchestrate.md:49-58,79-89,133-135` requires the coordinator's status pass and admission checks before a start and counts the slot from admission onward. The AC-01 proof uses an uncontested ready issue.
PROPOSAL: Require the poller and interactive start path to share a coordinator admission decision that reserves the issue and slot before native launch. Exercise a competing admission and a blocked capacity check, and verify that neither produces an unauthorized native turn.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Results and wake-up, Operation and recovery, AC-03, Test Plan AC-03
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:47-49,55` separates queue receipt from ledger application and says the adapter records each action once. It leaves recovery undefined if the host accepts a resume and the relay dies before saving the receipt. Replaying can resume the worker twice. Suppressing every uncertain send can leave the worker idle when the original send never reached the host. The AC-03 proof permits restarting after the first handoff has settled.
PROPOSAL: Define how restart reconciles a pending action against native turn evidence and the ledger, including when uncertainty requires a hold. Interrupt the relay after the host accepts a resume but before the receipt is saved, and test the case where the send never reaches the host.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope, Results and wake-up, AC-03, AC-05, Test Plan AC-03 and AC-05
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:20,33-34,49-51,61-63` promises the original worker while retaining the current orchestration rules. Under `plugins/vh-adlc/references/orchestrate.md:176-192,201-203`, an ordinary dependency wait can lead to suspension and archival before the result arrives. The required next action then starts a fresh session in the same worktree. A proof using a worker that is still live can pass while routine suspended work stalls.
PROPOSAL: State which worker identity the coordinator must use for a live dependent and for an archived dependent. If the pilot retains suspension, prove both routes and check that the archived case follows the existing handover.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Owner summary, AC-01, AC-03, AC-04, Test Plan
EVIDENCE: The source issue requires the selected issue to produce a verified local outcome or one actionable decision after the owner closes the initiating chat. AC-01 ends at the native session and ledger entry. AC-03 and AC-04 can pass with separately started workers and separately supplied results. All three checks can pass while the worker launched from GitHub never reports an outcome against that issue and revision. [Issue #320](https://github.com/michielvha/vh-adlc/issues/320)
PROPOSAL: Add one end-to-end proof that follows the selected GitHub issue from chat closure through native launch to a verified result or actionable decision in the real ledger. Check the same issue, revision and worker throughout without a routine owner prompt.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Results and wake-up, AC-03, Test Plan AC-03
EVIDENCE: `plugins/vh-adlc/references/orchestrate.md:83-89,133-133,162-166` requires cleared work to wait if all running slots are occupied and relies on status passes to check queued work. `docs/specs/unattended-workstream-dispatch.md:47-49,71` wakes the coordinator on the dependency result and checks duplicate delivery, but gives no trigger for reconsidering an already verified result when capacity returns. The coordinator can go idle again with the dependent still queued.
PROPOSAL: Specify what wakes the coordinator when the condition that delayed admission clears. Deliver a valid result while all slots are occupied, then free a slot and verify that the queued action runs once without replaying the dependency report or prompting the owner.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Operation and recovery, Acceptance Criteria, Test Plan
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:55` introduces a persistent service, host transport and local store. It promises a visible hold if the store is lost, but gives no way to recover when the same store held the issued intents needed to distinguish a fresh install from a lost record. The Test Plan starts on an opted-in host and restarts with saved state. It can pass without checking first installation or recovery after store loss. The pinned feature document standard requires a usable bootstrap and a failure scenario for material recovery promises.
PROPOSAL: Name how the pilot is installed and how the operator can inspect or recover an issued launch when its local store is unavailable. Add a clean installation check and a store-loss check that preserves the existing worker and prevents a replacement until the issued launch is accounted for.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Background, Results and wake-up, Sources
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:22,26,28,49` relies on Fedora observations to justify the host route and native recovery rules. The Sources section gives no probe command, host version or receipt for those runs. Issue #320 describes a separate Mac probe and leaves issue intake and interrupted-run recovery for the pilot to prove. [Issue #320](https://github.com/michielvha/vh-adlc/issues/320)
PROPOSAL: Cite redacted receipts or reproducible commands for the Fedora pickup, recovery and wake-up probes, including the host version and the native operation each probe observed. Qualify any claim whose supporting evidence is unavailable.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Delivery and closeout, AC-08, Test Plan AC-08
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:34,74-80` preserves the repository's delivery procedure and requires the dispatcher to verify releases and retain the handoff before removing the checkout. The normal ship route runs `after-merge`, which can remove that checkout immediately after merge (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:124-143`). The dispatcher still needs the checkout to verify the worker head and landed tree (`plugins/vh-adlc/scripts/host/workstream-dispatch.ts:462-476`). The disposable delivery adapter has no `after-merge` step, so its proof can pass while ordinary ship removes the checkout too soon (`tests/vh-adlc/evidence/unattended-workstream-fedora.ts:134-174`).
PROPOSAL: Assign checkout removal to one operation and specify how the ordinary ship route preserves the enrolled checkout until the required evidence is retained. Exercise that route with a required release still pending.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Delivery and closeout, AC-08, Test Plan AC-08
EVIDENCE: The design requires fresh ownership and stopped-job checks before removal and invokes the existing archive rules (`docs/specs/unattended-workstream-dispatch.md:78-80`). The inbox reuses the first `cleanup` reply for the claim, and the dispatcher can act on its cached `safe: true` after a restart. Its Git checks cannot establish whether a job has since started (`plugins/vh-adlc/scripts/host/workstream-inbox.ts:30-54`, `plugins/vh-adlc/scripts/host/workstream-dispatch.ts:492-525`). The archive call also lacks a fresh check for an unresolved owner conversation, which `plugins/vh-adlc/references/orchestrate.md:289` requires. The proof can pass with jobs already running at the initial check and no owner message arriving during closeout.
PROPOSAL: Bind removal and archive to current checks at their respective action boundaries. Test a restarted job after an earlier safe receipt and an owner message after cleanup but before archive.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Delivery and closeout, AC-08, AC-09, Test Plan AC-08 and AC-09
EVIDENCE: The design promises to advance when a recorded condition clears (`docs/specs/unattended-workstream-dispatch.md:82`), but the test plan never holds delivery on a repository gate and then clears it. The host contract allows an empty delivery reply while a gate holds (`plugins/vh-adlc/scripts/host/workstream-dispatch.md:104-107`). In a disposable inbox probe, a digest-matched empty delivery reply remained `{}` after a later coordinator turn ended, and the queue helper still recorded only the initial wake. The reply is cached by claim and operation (`plugins/vh-adlc/scripts/host/workstream-inbox.ts:30-54`). The owner explicitly asks to prove that delivery resumes on the same claim after the gate clears. [Issue #320](https://github.com/michielvha/vh-adlc/issues/320#issuecomment-3764911054)
PROPOSAL: Define how a changed gate triggers a fresh delivery decision on the same claim. Hold the claim on a real delivery gate, clear it without a continue prompt, and verify closeout with exactly one result wake.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Issue intake and launch, AC-09, Test Plan AC-09
EVIDENCE: The spec says an owner decision holds only the affected work, but ongoing intake specifies how to free the active claim only after declined admission or verified closeout (`docs/specs/unattended-workstream-dispatch.md:21,33,46`). A normal default-branch update after reservation can invalidate the selected base before implementation. The dispatcher then holds the claim and keeps polling it, blocking later eligible issues (`plugins/vh-adlc/scripts/host/workstream-dispatch.ts:307-314,335-369,386-390`). AC-09 starts with an already-held control, so it can pass without checking this path.
PROPOSAL: Specify how a claim that becomes stale after reservation is reconciled and how its slot is released once the original worker or intent is accounted for. Advance the base during registration, then verify that another eligible issue can proceed without duplicating the first worker.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Issue intake and launch, Operation and recovery, AC-02, Test Plan AC-02
EVIDENCE: `docs/specs/unattended-workstream-dispatch.md:42-44` requires the launcher to save the thread ID before the first turn and to use a persisted turn marker to recover a missing launch acknowledgement. If the reply to `thread/start` is lost, the launcher has neither the ID nor the marker, and the current `creating` checkpoint only reports a hold (`plugins/vh-adlc/scripts/host/workstream-dispatch.ts:345,363-369`). The cited Fedora probe dropped the reply to `turn/start` after thread creation. AC-02's proof can repeat that later interruption while leaving the first one unresolved.
PROPOSAL: Define separate recovery rules for thread creation and the first turn, including which native evidence can uniquely identify a thread created before any turn. Interrupt both operations and check that ambiguous evidence never authorizes a second worker.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Operation and recovery, AC-06, Test Plan AC-06
EVIDENCE: AC-06 promises recovery from retained workstream and native evidence after local store loss. The proof can pass by deleting only `state.json` and restoring `recovery.json` from the same directory. That is the only restore path in `plugins/vh-adlc/scripts/host/workstream-dispatch.ts:145-156,191-194`. The spec also names reconciliation from ledger and native records, but leaves unspecified which retained fields can reconstruct the active checkpoint and account for issued operations when both local files are gone (`docs/specs/unattended-workstream-dispatch.md:86-88,97,113`).
PROPOSAL: Identify the retained records and fields needed to recover an enrollment and its outstanding intent. Test losing the entire state directory after an accepted native send, then recover the same claim and verify that no replacement starts.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Remote Control visibility, AC-07, AC-10, Test Plan AC-07 and AC-10, Sources
EVIDENCE: The design explicitly excludes all-host history as proof of visibility in the selected workstream (`docs/specs/unattended-workstream-dispatch.md:52`). The live trial and ongoing rehearsal cite Mac Recents and Fedora Remote Control history (`docs/specs/unattended-workstream-dispatch.md:211-214`). The rehearsal verifier checks those surface names and the worker identity, but the paired observation does not bind either row to the selected section (`tests/vh-adlc/evidence/unattended-workstream-fedora-verify.py:58-72`). AC-10's paired-list proof could therefore pass for a worker absent from the workstream.
PROPOSAL: Require the paired observation to identify the enrolled section and exact worker before the implementation turn. Describe the existing Recents and history observations as evidence for those surfaces.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Issue intake and launch, AC-11, Test Plan AC-11
EVIDENCE: AC-11 says status alone cannot change admission or start a new selection, while eligibility requires the issue to be open (`docs/specs/unattended-workstream-dispatch.md:46-48,102`). GitHub can close or reopen the issue as a consequence of a planning status edit. That edit can change the eligible candidates and the selection key. The cited unit test changes Todo to In progress while keeping native issue state open (`tests/vh-adlc/workstream-dispatch.test.ts:47-60`). [GitHub issue statuses](https://docs.github.com/en/issues/tracking-your-work-with-issues/learning-about-issues/about-issue-statuses#statuses-and-categories)
PROPOSAL: Limit key stability to changes in the observed planning field that leave native eligibility inputs unchanged. Test an open-to-open status edit and a status edit that closes an otherwise eligible issue.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: `covers`, Test Plan
EVIDENCE: The pinned feature document standard requires `covers` to name every path that can affect the feature. This document covers the local Git closeout probe but omits the dispatcher tests and the Fedora launcher, coordinator fixture and verifier it relies on (`docs/specs/unattended-workstream-dispatch.md:6-10,115-118,210`). Freshness filters changed paths through `covers` (`internal/fresh/fresh.go:268`), so changes to those proofs can leave an implementation review current.
PROPOSAL: Add the dispatcher tests and Fedora proof files that the document relies on to `covers`.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Settings, One job steps 2 and 4, Sandbox and credentials, AC-15, AC-19, Test Plan AC-15 and AC-19
EVIDENCE: The service runs setup outside the sandbox whenever the branch has no commits of its own. If the first run changes a script that setup invokes and the host reboots before step 4, recovery continues in that worktree. Repeating setup there can execute the job's uncommitted script with host access. The sandbox probe and planted Git hook tests both pass in an implementation that does this.
PROPOSAL: Allow unsandboxed setup only on a verified clean checkout of the trusted default-branch commit. Interrupt a run after it changes a setup script but before commit, then verify that recovery cannot execute that script with host access.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Settings, One job steps 2 and 4, Sandbox and credentials, AC-15, AC-19, Test Plan AC-15 and AC-19
EVIDENCE: The service commits job-controlled files with host Git and disables hooks. A job can add a `.gitattributes` rule that selects a clean filter configured on the host. Staging a matching file runs that filter, which can read a path supplied in the file and put its contents into the committed blob. A host with such a filter can pass both proofs while a push publishes a credential.
PROPOSAL: Specify how host Git operations on job-controlled files exclude external filters and other configured commands. Test staging and delivery with a configured filter and a planted secret outside the worktree.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Which issue is a job, Processes, restarts and the allowance, Picking a bug, AC-14, AC-20, Test Plan AC-14 and AC-20
EVIDENCE: The labelled route checks who approved the text and whether it changed. The picker checks only who wrote the issue, then gives the choosing run the current text. A writer can open a bug and a triager can edit it later. The picker can send the edited text to Codex without a writer approving it. AC-20's candidate tests can pass with that implementation, and AC-14 tests edits only on the labelled route.
PROPOSAL: Define whose approval covers the exact title and body shown to the picker and the worker. Test a writer's issue edited by a non-writer before selection and again before a resumed run.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Which issue is a job, One job steps 2 and 8, Processes, restarts and the allowance, AC-13, AC-16, Test Plan AC-16
EVIDENCE: Recovery requires both a running label and a local folder. If the service dies after GitHub sets the label but before the folder exists, the restart rule treats the issue as belonging to another host and leaves it alone indefinitely. The proof interrupts an already running job, so an implementation with this gap passes.
PROPOSAL: Persist the local claim before requesting the running label and define how restart reconciles a lost GitHub reply. Interrupt claiming on both sides of the label update and verify that the job runs once or gets a needs-person reason.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, One job steps 5 to 8, Processes, restarts and the allowance, AC-17, AC-18, Test Plan AC-17 and AC-18
EVIDENCE: The service commits before running checks, and checks can write to the worktree. A check can repair a file and pass, then the review can read the repaired file while delivery pushes the earlier commit. The tests count runs and inspect labels, so they can pass even when the ready branch fails its checks.
PROPOSAL: Bind checks and review to the exact tree delivered and specify how check-generated changes are handled. Run a check that repairs a tracked file and verify the delivered commit independently.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Settings, One job steps 2 and 8, AC-12, AC-19, Test Plan AC-12 and AC-19
EVIDENCE: The branch name is the prefix plus the issue number. Step 2 allows reuse after an earlier attempt, but gives no way to distinguish that branch from an unrelated local branch with the same name. An implementation that reuses any matching branch can push a developer's unpublished commits when delivery is enabled. The bare-remote proof can pass with an unused branch name.
PROPOSAL: Require evidence that the branch belongs to the same job before reuse or publication. Test a collision with an unrelated local branch and verify that its commits stay local and its head stays intact.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Which issue is a job, One job step 8, Processes, restarts and the allowance, The chat, AC-13, AC-14, AC-21
EVIDENCE: A person can edit and relabel an issue while the old job is running. Step 8 removes the job label and marks the issue ready without checking which approval it is consuming. The next request can disappear and the ready label can describe work on different text. The same race applies when rejecting an issue after a fresh approval arrives.
PROPOSAL: Define how closeout and rejection preserve a newer approval and keep the result tied to the text actually processed. Exercise an edit and relabel between the initial query and each label update.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, One job steps 3 to 8, AC-18, Test Plan AC-18
EVIDENCE: Step 7 requires a fix round after a failed check or finding, while the next paragraph says a run that changes nothing needs a person. A first run can make no changes, fail a check and then fix it in the second run. The document gives both ready and needs-person outcomes for that sequence. The proof can pass with every run changing a file.
PROPOSAL: Specify which run's lack of changes determines the outcome and when it ends the job. Include a no-change first run with a failed check and a successful fix in the proof.

## Sources

- [Issue #320](https://github.com/michielvha/vh-adlc/issues/320): the outcome this feature is for, work from an issue without an open chat.
- [Issue #443](https://github.com/michielvha/vh-adlc/issues/443): a stopped controller leaves its Codex process running on Linux.
- [Codex permissions](https://developers.openai.com/codex/permissions.md): permission profiles, deny by default outside the named paths, and that they do not combine with `--sandbox`.
- [Codex app-server](https://developers.openai.com/codex/app-server.md): `account/rateLimits/read` and its fields.
- [Codex non-interactive mode](https://developers.openai.com/codex/noninteractive.md): `codex exec` and `--output-schema`.
- [Codex automations](https://developers.openai.com/codex/app/automations.md): scheduled tasks need the app running when they use local files.
