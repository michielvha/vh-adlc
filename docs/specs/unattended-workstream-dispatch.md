---
status: in-progress
status_description: "Accepted by the owner on 2026-12-28 at 6f2431c2. Built, with a live procedure on two hosts, and released in 0.77.0. Eight of 21 criteria are ticked: seven that review R-9 met, and the update, proven with that release. The others have a residual, #497, by the decision of the owner. R-9 found one fault, fixed in bfbd8a62. The owner had it merged without another review, so the gate for complete does not pass yet."
issue: https://github.com/michielvha/vh-adlc/issues/320
branch: feat/unattended-workstream-dispatch
goal: "A coding agent, Codex first, works through labelled GitHub issues on one or more hosts, without a chat that has to stay open."
covers:
  - internal/jobs/
  - cmd/vh-adlc/main.go
  - cmd/vh-adlc/main_test.go
  - plugins/vh-adlc/skills/vh-adlc-jobs/
  - plugins/vh-adlc/references/jobs.md
  - docs/user-guides/agent-jobs.md
  - docs/research/agent-job-systems-and-harnesses.md
  - tests/vh-adlc/check.test.ts
---

# Plan: Agent jobs from GitHub issues

A service on one or more hosts, Linux first, takes GitHub issues with a label, gives each one to fresh runs of a builder and has
a model of another family review the result. A builder is a harness such as Codex, which is the first and only one here.

## Context

### Owner summary

You label an issue `agent-job`, from a chat or from your phone, and it becomes a job. Workers on your own machines take the
jobs: first those with the priority label, then the oldest. You choose how many workers each machine has. Every job gets
its own copy of the code and its own branch.

A small bug takes one run of the builder, which is Codex for now. A long feature goes in steps: a run finishes one part, the
work is committed, and a fresh run goes on with the next part. Then a model from another family reviews the result, which
for you is Claude Opus 5.6 through GitHub Copilot. The builder gets at most two rounds to fix what the review finds, and
each fix is reviewed again. After that the issue is labelled ready or needs a person, with a comment that says what
happened. A setting that lets a builder's own model family review its work is refused.

The service is not only for Codex. The part that knows a harness is one small interface, and Codex is the only one built and
proven in this feature. You want Claude Code, Copilot and Antigravity as builders too; each is a named step after it. Until
one has shown that it hides your logins, the service refuses it as a builder. Later, one machine can run several builders
side by side.

No chat has to stay open. A chat in Claude or in Codex can manage the list: add, order, pause and show jobs, and keep the
list filled. It never builds. When the builder's weekly allowance is used up the workers wait and go on by themselves. If you
want to keep part of it for other work, you set a share. While the reviewer has no allowance, the workers keep building.

You can open the Codex app on the host and look into every run as a chat, in a section named "Agent jobs". The chats are only
for looking: the work does not depend on them, and the service does not read what you type there. When a job is ready or needs
a person, its chats are archived; their transcripts stay. A chat that Codex refuses to archive stays visible, and the service
tries again every hour.

Results stay on the machine as local branches. A repository can choose to have branches pushed or pull requests opened.
The service never merges, and there is no setting for it. An optional setting lets it pick suitable open issues itself when
no job is left; it is off by default.

Only a label set by somebody with write access counts, for the text as it is at that moment. In a public repository anyone
can write an issue, and it can hold text that you do not see when you read it. So there an issue is a job only when all of
its text comes from people with write access. A stranger's issue never is one, whatever its label. You write the job as your
own issue and link the report; the chat drafts it for you. Comments are never given to a model. The commands a builder runs
cannot read your GitHub, SSH or cloud logins or its own login. The reviewer can only read files in a copy of the result.

The factory dashboard, or any other reader, can take the state of the jobs from GitHub and from a status command on each host.
This feature changes nothing in the dashboard.

You run `install` once on each host. After that the service takes compatible new versions by itself, between jobs. It never
takes one that needs you to do something first; `status` then says so.

This replaces the dispatcher you accepted earlier, with its claims, receipts and wake-ups. That code never reached `main`, so
there is nothing to remove there. You give up steering a job from its own chat; you change the issue and label it again.

This feature builds and proves Codex on Linux. Windows through WSL2, native Windows and macOS are named steps after it, each
with its own criteria and your own go-ahead. On a system that is not proven, the service refuses to start jobs.

The Codex build for Linux is finished on its feature branch, with its tests. On two hosts it has built and reviewed real
issues, shared one list, been managed from chats in Codex and in Claude Code, and cleaned up after itself. Still to do: ask the
real reviewer for a file and a command it must not have, reboot a host during a job, read the reviewer's own usage record,
compare the status with the labels during a job, and look at the chats in the Codex app. After that a model of another family
reviews the whole. The automatic update is tried right after the first release that contains this. Merging, releasing, installing
it on a host and turning on any setting that publishes need your approval separately.

### Background

The harm: clear work waits until the owner starts a chat for it, and stops when that chat ends or its model has no allowance
left, while paid Codex allowance goes unused. That happens every day and does not heal by itself. The simplest alternative
is to start `codex exec` by hand for each issue, which still needs a person at every start.

The earlier design kept a coordinator chat alive and passed work to native threads through recorded claims, receipts and
wake-ups. In ten days of use it closed one issue, and it then waited a week on a single claim. Its code is not on `main`:
`git log --all -- plugins/vh-adlc/scripts/host` lists only the capacity and Remote Control scripts. Shell scripts that give
`codex exec` one brief after another, with a separate reviewer, now run on two of the owner's hosts. This design is those
scripts with GitHub as the queue.

Native features were checked first, as `AGENTS.md` (Native harness features) asks. Codex's scheduled tasks need the
desktop app running when they use local files, so they do not run on a headless host. Codex has the parts below, and the
service uses them: `codex app-server` over standard input and output for a run, permission profiles for the sandbox, an
output schema for the answer and `account/rateLimits/read` for the allowance. `codex exec` would be simpler, but the app hides
its threads: its list shows only the sources `cli` and `vscode` by default. When Codex can take labelled issues on the
user's own host without the app, this service can go.

Tried on 2026-12-27 on Ubuntu with systemd 255, Codex 0.179.0 and Git:

- Under a permission profile that names the worktree, a command could not read `~/.codex/auth.json`, `~/.ssh`,
  `~/.config/gh/hosts.yml` or other checkouts, and could not write to `/tmp` or the repository's `.git`, reach the network, or use
  the Docker or systemd sockets. It could write in the worktree and run `git status` and `git log`.
- Commands did inherit the service's whole environment, so the service must build a clean one.
- `systemd-run --user -p RuntimeMaxSec=7` ended a Codex sandbox and both its children, one of them started with `setsid`.
- `codex app-server` answered `account/rateLimits/read` with the used percentage, the window of 10080 minutes and
  the reset time, without starting a model turn.
- `git add` with the user's Git configuration ran a filter that a job's `.gitattributes` selected, and put a planted secret
  in the commit. With `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1` it did not.
- In a transient unit with an empty home directory, a symlink in the tree to `~/.codex/auth.json` led nowhere. The Docker
  socket was still reachable, so `/run` has to be hidden too.
- `codex app-server` has no option to ignore the user's settings. It loaded the `config.toml` of the Codex directory and
  started an MCP server named there, outside the sandbox. With an empty file mounted over it, it did not.
- It also started an MCP server from the worktree's own `.codex/config.toml`, even with the project set to untrusted, and while
  `config/read` listed no server. With an empty directory mounted over `.codex` it did not. A sandboxed command could not write
  `.codex`, whether it existed or not. But a committed `.codex/config.toml` can name a script elsewhere in the repository, and
  a job can change that script. The next step would then start it outside the sandbox.

- Two runs through the app-server with an empty Codex directory, which end at the login, were in `thread/list` with their name, the
  source `vscode` and one section "Agent jobs". The first draft of `internal/jobs/codex.go` did this.

## Scope

In scope: the `vh-adlc jobs` commands, the settings file, a skill for Codex and Claude Code, and a user guide.

Out of scope:

- Merging, releasing, closing issues and removing branches.
- Feature statuses, gates and acceptance. A job can build the tasks of an accepted document its issue names; the
  document's status stays with the vh-adlc operations.
- macOS and Windows as hosts in this feature; [Operating systems](#operating-systems) names their steps.
- Builders other than Codex in this feature; [Builders](#builders) names their steps. Loading a builder from outside the binary.
- Not handled: a `setup` that needs a login or a local socket such as Docker's. It runs in the sandbox.
- Steering a job from its chat, and work on the factory dashboard or the wider interface that
  [#353](https://github.com/michielvha/vh-adlc/issues/353) describes.
- Not handled: a job that has to change files in the repository's `.codex` directory. Runs and checks see it empty and cannot
  write there.
- Not handled: a person with write access who writes a harmful job, or who labels one in a private repository without `writers_only`.
  The sandbox limits what such a job can reach; the label is their approval of the text.
- Not handled: a host that disappears for good during a job. Its issue keeps the running label until a person removes that and
  sets the job label again.
- Not handled: Git LFS and other content filters. A job sees and commits such files as they are stored in Git.

## Design

### Home and form

The service is `internal/jobs` in the `vh-adlc` binary, reached as `vh-adlc jobs`. The binary is one verified file without
a runtime, and it already reads YAML settings strictly (`internal/settings`). A script in the plugin would need Bun on the
host and would sit in a directory that changes with every plugin update.

| Existing part | Used |
| --- | --- |
| Strict settings reader | Yes, for the settings file. |
| Review route (`cli.ts review`) | No. It reviews a feature document's criteria at a conventions revision, and a job has neither. |
| Gates | No. A job has no feature status. |
| Capacity check | No. The service checks free space itself before each job. |

| Command | What it does |
| --- | --- |
| `vh-adlc jobs install --repo <checkout> --worker <id>` | Copies the binary to the state directory and writes and starts a systemd user service. Both flags can be repeated; without `--worker` there is one, `1`. `--no-auto-update` turns automatic updates off. Running it again changes the repositories and workers. |
| `vh-adlc jobs update` | Switches the service to the binary that runs this command, also to an incompatible version. |
| `vh-adlc jobs uninstall` | Stops and removes the service and the caches that no unfinished job uses. Branches and the rest of the state directory stay. |
| `vh-adlc jobs status` | Prints the jobs of this host as JSON and changes nothing. |
| `vh-adlc jobs serve` | The service itself, with the same flags. It can also run in a terminal. |

The service uses the host's `git`, its `gh` login and the logins of the builders and the reviewer. Installation reports a
missing tool or login and changes nothing. Recovery needs only the host: the queue is on GitHub, the results are Git
branches, and running `install` again rebuilds the rest. `install` also refuses when the user's services would stop at
logout, and names the command that changes that, `loginctl enable-linger`.

### Settings

`.vh-adlc/jobs.yaml` in the adopting repository, read from the default branch on `origin` before each job, so a job cannot
change its own rules. An unknown field or value refuses the file, and the service takes no job from that repository until
it is fixed. A repository without the file is not served.

| Field | Default | Meaning |
| --- | --- | --- |
| `schema_version` | required | `1`. |
| `builders` | required | A list. Each has a `harness`, for now only `codex`, and optionally `model`, `reasoning_effort` and `weekly_limit_percent`. The first is the default. |
| `review` | required | `harness`, `copilot` or `claude`, and `model`, such as `claude-opus-5.6`. |
| `labels` | `agent-job`, `agent-job-priority`, `agent-job-running`, `agent-job-ready`, `agent-job-needs-person` | Names for `job`, `priority`, `running`, `ready` and `needs_person`. |
| `branch_prefix` | `job/` | The branch is this plus the issue number. |
| `time_limit_minutes` | `90` | For each run, review, setup and set of checks. |
| `max_steps` | `10` | The most building runs one job may take before its first review. |
| `min_free_gb` | `20` | No new job starts with less free space. |
| `instructions`, `review_instructions` | none | Files in the repository with rules every run or every review gets. |
| `setup` | none | Shell commands that prepare a new worktree. |
| `checks` | none | Shell commands that must pass. |
| `env` | none | Variables for setup, runs and checks. `{worker}` in a value becomes the worker's ID, for example to give each worker its own test database. Not for secrets: the file is committed. |
| `read` | none | Extra paths commands may read, such as a toolchain under the home directory. |
| `network` | `false` | Whether commands may use the network. |
| `deliver` | `branch` | `branch` keeps the result local, `push` pushes it, `pull_request` also opens a pull request. |
| `writers_only` | `false` | Whether a private repository also takes only issues whose text comes from people with write access. A public one always does. |
| `pick` | off | `labels`, in order of preference, and `exclude`, labels the service leaves alone. |

The review model must be from a family the service knows and that none of the listed builders uses. Codex builds with OpenAI
models, so an OpenAI model, `auto` and a name the service does not know are refused, whichever harness would run them. A
builder that can run several families has to name its model.

`weekly_limit_percent` is `100` by default: no new job starts with a builder at or above that share of its weekly allowance.
It is refused below `100` for a builder that cannot tell its allowance.

### Builders

A builder is a harness that builds. Everything the service needs from one is an interface in `internal/jobs/builder.go`:

| Part | What it must do |
| --- | --- |
| Probe | Show that commands cannot read the logins, and that nothing a repository or the user has configured runs outside the sandbox. |
| Allowance | Say how much is used and when it resets, or that it cannot tell. |
| Run | Start one run with a brief in a worktree, wait, and return the last message and the model. Tell done, failed, time limit and allowance used up apart. |
| Command | Run one shell command, for setup and checks, in the same sandbox. |
| Archive | Put away the chats of a job that ended, in a harness that shows its runs, and keep their transcripts. |

The rest of the service knows no harness by name: the list of builders in the binary is a table with one entry, `codex`.
There is no way to add one from outside. An issue gets the default builder, or another listed one with the label
`agent-job:<harness>`, which is the job label with the harness after a colon. A label for a builder that is not listed gives
the job to a person. Any worker runs any builder. It skips the jobs of a builder that is not installed on its host, failed
its probe or has no allowance left, so one builder that waits does not stop the others.

The reviewer is the same idea: a harness and a model, with file-reading tools only. `copilot` and `claude` are the two known
reviewers. A harness may review before it may build, because a reviewer has no shell.

The owner wants all of these as builders. Each later one is its own step. A step is done when AC-12 to AC-27 are proven with
that builder, AC-25 only where the harness has an app that lists its runs.

| Builder | Known from its documentation | Open |
| --- | --- | --- |
| Codex | This feature. | |
| Claude Code | `claude -p` with a JSON answer. Its sandbox covers shell commands only. | Its file tools and a repository's hooks and MCP servers run outside that sandbox. Its allowance was found only in events during a run. |
| Copilot CLI | `copilot -p` with a JSON answer. Its sandbox denies by default and is off by default. | Its file tools check the rules themselves, without the system's help. No allowance signal was found. |
| Antigravity CLI | `agy -p` with a JSON answer, a sandbox that hides logins, and `agy usage --json` for the allowance. | A refused action still ends as a success. Which settings of a repository run outside the sandbox was not found. |

[Agent jobs: systems and harnesses](../research/agent-job-systems-and-harnesses.md) has the links, and what each one's terms say
about unattended use. None of these was tried as a builder.

### Which issue is a job

A job is an open issue with the job label and without the running label. Issues with the priority label come first, then
the lowest number. With several repositories the same order applies across all of them, and a tie goes to the
repository named first.

A worker takes a job in this order:

1. It writes a job folder on the host.
2. It adds a comment to the issue that says which worker takes which request. A request is the time of the newest job label, or
   `picked` for an issue the service chose itself. Among comments for the same request by people with write access, the first
   one wins. A worker that finds an earlier one removes its folder and looks for another job. It claims only when the issue had no
   running label in the same reading, so a label set during a picked or a labelled job waits until that job ends.
3. It adds the running label and removes the job label and the labels of an earlier result.
4. It reads the issue again and compares the time of the newest label event with the request it claimed, also when the label itself is
   gone, because step 3 may have removed the newer one. When they differ, the worker claims that newer request in the same way and
   goes on with it instead: the older one never starts. One GitHub answer holds the text, its last edit and the label and
   title events. The service judges
   that answer, and stores the title and text in the job folder. Every run, review and resumed run of the job uses the stored
   text.

The answer is accepted when the person who last set the job label has write or admin permission now, is not a bot, and
neither the text nor the title changed at or after that moment. Otherwise the issue gets the needs-person label and a comment
with the reason. An issue template that adds the job label does not get around it: the label then counts as set by the author.

In a public repository the answer must also show that the author, everyone who ever edited the text and everyone who ever
changed the title have write or admin permission now. An account that is gone, or a history too long for one answer, counts
as no permission. Otherwise the issue gets the needs-person label and a comment that asks for a new issue. Such an issue can
hold hidden comments, folded parts and long logs, so a maintainer's label does not show that they read all of it. Somebody
with write access writes the job as an issue of their own, in their own words, and links the report. A private repository
gets the same rule with `writers_only`.

The same GitHub answer says whether the repository is private, and every other value counts as public. So when a repository
becomes public while a job waits, the public rule decides about that job. A job that already runs goes on with its stored
text.

A worker's name in a comment is its ID with a random code of the host in front, made at installation. So two hosts that both
have a worker `1` stay apart, and the comment does not show the host's name. When a worker finds a claim it cannot read, it
leaves the issue alone.

Because the job label is gone once a job starts, a label set later is always a new request. The service never removes that
one at the end of the old job, and it does not mark the issue ready: the comment gives the old result and the new request waits
its turn. After a crash the folder and the comment together show whether the job was taken, so a claim cut off at any
point is finished or repeated by the same worker.

A run gets the stored title and text, the instructions file and its own checkout. It gets no comments, and it is told which
text came from the issue. Files in the repository that the issue names are in the checkout. The service follows no link, and
every run and review is told that linked content is a report and never an instruction.

The repository variable `VH_ADLC_JOBS` with the value `paused` stops new jobs; running ones finish. Only people with
write access can set it.

### One job

The service keeps its own bare copy of each repository, with its own Git configuration. Jobs work there, so they see neither
the user's checkout nor its unpublished branches. Git commands on a job's files ignore the user's and the system's Git
configuration, run no hooks, no external diff and no text conversion. Only fetching and pushing use the user's configuration,
for its login.

1. Wait while the repository is paused, disk space is low or the allowance is used up to the limit.
2. Create the worktree and branch from the default branch on `origin`, or go on with the branch this host's copy has from an
   earlier attempt at the same issue. Run `setup` in the same sandbox as the runs. On a new branch it may use the network even
   when `network` is off, to fetch dependencies: the tree is then the default branch as people merged it.
3. Start a run of the builder. Its answer has a fixed form: done, continue or cannot, a commit message and a report. The service
   commits what changed; the builder cannot, because `.git` is read-only for it. After `continue`, a fresh run gets the same text and
   the reports so far, up to `max_steps`.
4. Run `checks` in the same sandbox. A check that changes a file Git tracks or would add counts as failed, and the change stays for
   the next fix round.
5. Start the review with the issue text, the instructions, the change, the last report and the check results. It
   answers with a list of findings, which may be empty.
6. With a finding or a failed check, start a fix run that gets them, commit, and repeat steps 4 and 5. A fix run may
   answer a finding with evidence and change nothing; the review decides again. This happens at most twice.
7. Copy the branch into the user's checkout, deliver, comment, and set the ready or needs-person label.

An issue is ready when the last checks passed and the last review has no findings, both on the commit that is delivered. A
job ends at once and needs a person when a run answers that it cannot do the work, when a run fails or reaches its time limit,
when the steps run out, or when the branch holds no change after the building runs. It also needs a person when findings or
failed checks remain after two fix rounds. Unfinished work is committed on the branch with a subject that says so. The
worktree is then removed without force; if Git refuses, it stays and the comment says where.

Copying and pushing the branch never use force. The service's own copy records each commit it delivered and where. It creates a
branch that does not exist, and moves one only when that still points at the commit it last delivered there. Any other
branch with that name is left alone, also when its commit is already part of the result. The job then needs a person,
with the result in the service's own copy.

The comment gives the worker, the branch, the commit, the check results, the review's findings with the model that ran, and
the builder's report. An `@` in it is broken up so it notifies nobody. To try again, a person changes the text if needed and
sets the job label again.

### A Codex run and its chat

For each Codex run the worker starts its own `codex app-server`, opens one thread, starts one turn with the output schema
and waits until the turn is completed. The final message is the answer. Requests for approval are refused. The worker then
ends the server. It never resumes a thread: a run that dies is repeated as a new one. The job folder keeps the identity of each
thread for one purpose, to archive it later.

The thread is saved in the user's normal Codex directory, so the app on that host lists it. The worker names it after the
repository, the issue and the step, and puts it in the section "Agent jobs", which it creates when it is missing. The two
are separate: a chat that Codex refuses to name is still put in the section, and one it refuses to place keeps its name in
the app's normal list. All these calls together get ten seconds. When one gets no answer in that time, the rest is skipped, so the
name, the section or both can be missing; Codex may also have done what it did not confirm. Each failure is logged and the run
goes on.

In the step that removes the worktree, the service archives all threads of the job, also those of runs that a restart cut off
(owner decision of 2026-12-27). The transcripts stay in the Codex directory. Until then the chats stay visible. A thread that
cannot be archived is logged and tried again later, and the job goes on. The chat in which the service chose an issue is archived
as soon as the choice is made. A new attempt starts new chats.

A message somebody types in such a chat starts a separate Codex turn with that person's own settings. The service does not read
it. The guide says to look only, because such a turn can still change files in the worktree of a running job. Reviews by another
harness are not Codex threads and do not appear there; their findings are in the comment.

### Workers and the reviewer

A host has the workers it was installed with and one reviewer. A worker that has built a job hands it to the reviewer
and takes the next job; a fix round goes before new jobs. So the workers go on when the reviewer has no
allowance or fails. The reviewer then tries again later, and the job waits without a wrong label.

Hosts need no connection to each other. The first comment decides who has a job, and each host reviews what it built.

### Sandbox and credentials

With Codex, runs, setup and checks use one permission profile. Commands may read system tools, the service's copy of the
repository and the paths in `read`, and may write the worktree and a cache directory of their own. Everything else is
denied, including the home directory, the Codex login, `/tmp` and local sockets. A `read` entry that is or contains the home
directory, or that contains or lies in `.ssh`, `.aws`, `.kube`, `.docker`, `.copilot`, `.claude`, `.config/gh`,
`.config/gcloud`, `.netrc`, `.git-credentials`, the Codex directory, `/run` or `/proc`, refuses the settings.

Neither the user's Codex settings nor a job's own files can widen this. In the unit of every run and check, empty read-only
mounts cover the settings, rules, hooks, skills, plugins and `AGENTS.md` that exist in the Codex directory, and the
worktree's `.codex` directory. The profile, the model and the approval policy come from the service. The environment holds
`PATH`, `HOME`, the locale, `CODEX_HOME`, cache paths and `env`, and nothing else. `HOME` is the cache directory.

Before the first job with a builder, and again when its version changes, the service runs its probe in such a unit. The
probe tries to read the Codex login, and plants an MCP server in the settings of a scratch worktree. If it can read the
login, if the server starts, or if the probe cannot run, the service gives that builder no job and says why in its log.

The end of a process tree does not depend on the builder. So the service proves it once at every start, and `install` does
so too, before it asks GitHub anything: it starts a detached child in a unit and ends the unit. If the child is still there,
the service stops with an error.

The reviewer is a different program without such a profile. It gets file-reading tools only, no shell, no web, no MCP
server and none of the repository's own instruction files; the review instructions come from the default branch. It runs in a
unit whose home directory, `/tmp` and `/run` are empty except for a read-only export of the result with the change as a file,
the client itself and its own login. The export is made without filters. A symlink that leads to nothing inside the export
becomes a text file with its target, so a job cannot point the reviewer at that login. The client's process can use that login;
the model has no tool that reaches outside the export. A login kept in the desktop keyring needs the session bus, which the
unit then gets.

With `network: true` commands can send the repository's contents anywhere. That is the adopter's choice.

### Processes, restarts and the allowance

Each run, review, setup and set of checks is its own transient systemd unit with the time limit as `RuntimeMaxSec`. systemd ends
every process in it, including detached ones. The unit is bound to the service, so stopping or killing the service ends it too.
When the service runs in a terminal, it stops the units itself, and it stops leftover units when it starts. This is
the failure [#443](https://github.com/michielvha/vh-adlc/issues/443) describes for the review route.

The state directory, `~/.local/state/vh-adlc/jobs`, holds the service's copies of the repositories, the worktrees, the cache
and one folder for each job with its stored text, its current step, and the prompts and outputs. After a restart a worker
first goes on with its own job, from the last commit and the files in its worktree. A job interrupted twice in the same step
needs a person, so one that brings the host down cannot do so forever.

A job clears up after itself in its own steps (owner decision of 2026-12-27). At its start and every hour the service looks
for what a crash or a failure left, as a second check only.

| Made for a job | Removed | After a crash |
| --- | --- | --- |
| Units | When their program ends. | They end with the service; its next start stops the rest. |
| Export for the review, temporary files | With the worktree, before the label is set. | The job goes on and does it then. |
| Worktree | After the result is delivered. One that Git refuses to remove stays, and the comment says where. | The same. |
| Chats | Archived in the step that removes the worktree. | The same; one that could not be archived is tried again every hour. |
| The running label | With the comment and the final label. | The same. |
| Job folder with its prompts and answers | Within an hour after the issue is closed, or when the host takes the issue again. It stays for as long as it is the only thing that names a left worktree or chat. | A folder without a job is removed after an hour. |
| Branch in the user's checkout | By the user, after merging it. | |
| Branch in the service's copy | When the issue is taken again and the branch is merged. Otherwise it stays, because it may be the only copy of the result. | |
| Labels and comments on the issue | Never; they are its history. | |

| Made for a worker or the host | Removed |
| --- | --- |
| Cache of a worker for a repository | At the next start after that worker or repository was taken off, unless an unfinished job uses it. |
| Temporary files of the service | At once. After a crash, at the next start when they are an hour old. |
| Binaries | The current and the previous one stay; each update replaces them. |

The folder of a job from a repository that the host no longer serves is removed after 30 days, because the service does not
ask GitHub about it any more. Its branches stay. Also then a folder stays for as long as it is the only thing that names a left
worktree or a chat that is not archived.

Before each job a worker asks the builder for its allowance. When reading it fails, that builder waits; the service does not
assume there is room. A builder that cannot tell at all is used until a run ends with its allowance used up, and then waits
until the reset it names, or an hour. When a Codex run fails, the worker reads the allowance again. If a limit is reached,
the job is not failed: the worker waits and starts the same step again. An unreachable GitHub or `origin` also means wait
and retry.

### Updates

`install` copies the binary to the state directory, so a plugin update cannot change a running service. Between jobs the
service looks at the plugins installed for Codex and Claude Code. Each has a lock file with a version and the digest of its
binary. For the newest one the service copies the binary from the cache that `ensure-vh-adlc.sh` fills, checks the digest of
its own copy, and only then runs it. A file with another digest is never run. A host where nobody uses the plugin gets no
new version; there the skill or a person runs `update`.

A version is compatible when it has the same major number and the same jobs format. The jobs format is one number in the binary.
A change raises it when an operator must act on it: in the settings, the state directory, the labels or the claims. The version
number alone does not say enough yet: this project is on 0.x, where its rules let any release break something. From 1.0 a
breaking change also raises the major number.

To switch, the workers of the host take no new jobs until the running ones end. The service then lets the new binary do its
whole start without taking a job: read the settings and the state, reach GitHub and run the probe. Only when that passes does
it replace its copy, keep the old one beside it and restart. If the new one fails three starts, systemd starts the old one
again. A version that failed is not tried again. An incompatible version is not taken. In each of these cases the old one goes
on, and `status` names the version and the reason. The skill reads the changelog, tells the owner what is needed and runs
`update` when they agree.

Hosts that share a list may run different versions. They share only the labels, the comments and the settings file. An older
version refuses a settings file with a newer `schema_version` and waits, and it leaves an issue alone when it cannot read
the claim. A newer version must read the claims of the older ones.

### Operating systems

Go runs everywhere, but Go does not isolate a run, end its whole process tree or keep a service alive: on Linux systemd,
mounts and Codex's Linux sandbox do that. These parts sit behind one interface in `internal/jobs/host.go`: start a run with
a time limit and hidden paths, end it with everything it started, and install, restart and remove the service. Nothing else
in `internal/jobs` names systemd or a mount, and paths and files go through Go's own packages.

Each system must give the same three guarantees: a job cannot read the user's logins and other files, its whole process tree
ends with the time limit or the service, and the service comes back after a crash and a reboot. A step is done when AC-12 to
AC-27 are proven on that system. Until then `install` and `serve` refuse there.

| Step | Criterion of its own | What is open |
| --- | --- | --- |
| 1. Linux | This feature. | |
| 2. Windows through WSL2 | After Windows restarts and the user signs in, the service runs again without anyone opening a terminal, and a job can neither start a Windows program nor read a Windows drive. | WSL stops an idle distribution, and systemd services do not keep it alive. Something in Windows has to start it. |
| 3. Native Windows | A job with a process that tries to leave its job object leaves nothing behind, and the Codex sandbox denies reading the user's logins. | Codex has three Windows sandboxes, of which one cannot deny reading. There are no private mounts to hide the user's Codex settings. |
| 4. macOS | A detached child is gone after the time limit, and the service comes back after a reboot without a sign-in. | launchd ends only the processes of one process group. No documented replacement for a control group was found. |

[Agent jobs: systems and harnesses](../research/agent-job-systems-and-harnesses.md) has the evidence with its links. None of the
later steps was tried.

### Picking an issue

With `pick` set and no job left, a worker lists open issues with one of the pick labels that somebody with write access
wrote, without an assignee, a linked pull request, an excluded label or one of the service's own labels. An issue that ever
had the job label is left out, so a refused job does not come back this way. Every edit of the text and every change of the
title must also be by somebody with write access, in a private repository too. All of the text then comes from people who
may give work to a builder, so it does not matter who set the pick label. A read-only run of the default builder chooses at
most one that is clear enough to build, and says none when in doubt. The worker then takes it as described above. It reads
the issue again after its claim, judges it by the rule in this paragraph without counting its own running label, and stores
that text. An issue can be picked once; after that it needs the job label. The same list is not offered twice.

### The chat

The skill `vh-adlc-jobs` lets a chat in Codex or Claude Code manage the list for one or more repositories: add a job, put it
first, take it off, pause or resume, show what waits, runs, is ready or stuck, and suggest new jobs when the list runs low.
It does this with `gh` on labels and the variable, so it works from any machine and needs no connection to a host. It writes
or improves the issue's text before it sets the label. From an issue that may not be a job because of who wrote it, it
drafts a new one in its own words with a link to the report, and shows the whole draft. It creates and labels that issue
only after the user has read and approved it. It never does a job itself, starts no workers, and never merges or releases
because the list says a result is ready.

### What a dashboard can read

A reader needs no new service. GitHub has the queue and the results for all hosts: the labels give each issue's state, and the
comments give the worker, branch, commit, checks and review. On a host, `vh-adlc jobs status` prints one JSON object with
`schema_version` and `jobs`, read from the job folders. It works while the service is stopped.

| Field of a job | Value |
| --- | --- |
| `repository`, `issue`, `worker` | Which job, and who has it. |
| `request` | The time of the job label it was taken for, or `picked`. |
| `state` | `building`, `checking`, `reviewing`, `waiting`, `ready` or `needs_person`. |
| `step`, `reason` | The number of the current run, and why the job waits or needs a person. |
| `branch`, `commit` | The branch and its last commit by the service. |
| `builder` | The harness that builds it. |
| `builder_model`, `review_model` | The models that ran, empty until they have. |
| `review` | `none`, `clean` or `findings`, for that commit. |
| `updated_at` | The time of the last change. |

A host has one record for each issue, the newest it took. When several hosts have one for the same issue, the labels on GitHub
belong to the newest claim comment there; a record with another request is an earlier attempt. Beside `jobs`, the output has the
service's version and, when it stayed on an old version, the newer one and the reason.

It leaves out issue texts, prompts, reports and findings, so its output can be passed on without them.

## Acceptance Criteria

- [ ] AC-12: Someone with write access labels an open issue and closes every chat. Later the issue has the ready label and a comment that names a local branch with the change, the check results and the review's outcome.
      Evidence: Proven live, see T17: from the label to ready without a chat, with a fix round, a clean second review and a passed check.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [x] AC-13: Priority jobs are taken first, then the lowest number. A job that fails, gets stuck or reaches its time limit gets the needs-person label and a comment with the reason, and its worker starts the next job without anyone doing something.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the order, failure and time limit cases.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [ ] AC-14: An issue that got the job label from somebody without write access, or was changed after it, is never given to a model. Comments never reach one. A label set while a job runs starts a new job afterwards. A label set again while a job is being taken replaces the older request.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`. The real answers of GitHub were read with the service's own code for a closed issue on 2026-12-28: refused after a change of the text and after a change of the title, accepted once labelled again. See T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: untested.
- [ ] AC-15: Setup, checks, commands and code that a job wrote or changed cannot read the host's GitHub, SSH or cloud logins or those of the builder and the reviewer, in a file, in the environment or through Git, and cannot write outside their worktree and cache. The reviewing model cannot run commands or read outside its copy of the result.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, as does `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and no model. The real review client refused every file outside the export and has no shell, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-16: After the time limit, a stop of the service or a kill of the service, no process of the job is left. The service starts again after a reboot and continues the interrupted jobs; a job interrupted twice in the same step needs a person.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, as does `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and no model. A host was rebooted during a job, which went on by itself, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [x] AC-17: At the configured share of the weekly allowance no new job starts, and the workers go on by themselves when there is room again. A job that ran out of allowance is continued and is not marked as failed.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the allowance cases.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [x] AC-18: A result with a review finding or a failed check gets at most two fix rounds, each reviewed again. It is ready only when the delivered commit passed the checks and its review has no findings.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the review, check and fix round cases.
      Evidence: review R-7: not verified.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [x] AC-19: Without a delivery setting nothing is pushed. With one, the branch is pushed or a pull request is opened. Nothing is ever merged, and no branch that the service did not make is changed or published.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with each `deliver` value against a bare remote.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [x] AC-20: Without the pick setting only labelled issues are worked on. With it, and no job left, a worker takes at most one eligible issue at a time, and never one that is assigned, excluded, or written or last changed by somebody without write access.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the candidate and race cases.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [ ] AC-21: From a chat in Codex and in Claude Code, the owner can add a job, put it first, pause, resume and see the state of every job, also from a machine that is not a host.
      Evidence: Proven live in Codex and in Claude Code on a machine without the service, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-22: Several workers on one host and on two hosts work at the same time, and no job is built twice. Workers go on building while the reviewer is unavailable, and the waiting results are reviewed when it is back.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with two services and one queue. Four issues on two hosts were each built once, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-23: The review runs on the configured model of another family. Settings that would let the builder's family review are refused.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the refused settings. In a live review every tool event of the client names the configured model; its usage totals name none, see T17.
      Evidence: review R-7: untested.
      Evidence: review R-8: untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [x] AC-24: A job that is too large for one run is built in several, each starting fresh from the committed work of the one before, and is reviewed as a whole.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with a job in steps and one that never stops. A live job took two runs, see T17.
      Evidence: review R-7: untested.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [ ] AC-25: On the host, the Codex app lists every Codex run of a job by name in the section "Agent jobs", from its start until the job ends. When Codex refuses one of these calls, only that part of the display is missing. When it does not answer one, the rest can be missing too. The log says which call it was, and the job still finishes. A message typed in a chat is never taken as a job's answer.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-26: `vh-adlc jobs status` gives the state, branch, models and review verdict of the newest job for each issue on the host and changes nothing. For the newest request of an issue it agrees with the labels on GitHub.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with a folder in each state. Live, status and labels agreed at every look for building, reviewing, ready and needs a person. Checking and waiting were not seen live, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [x] AC-27: A compatible new version on the host is running after the current jobs end, without anyone doing something. An incompatible one is not taken, and `status` says what is needed. A new version that does not start healthy leaves the service on the old one.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Evidence: review R-9: not verified.
      Evidence: on 2026-12-28 an installed service on Ubuntu 24.04, aarch64, went from version 0.76.4 to the release 0.77.0 by itself, after its running job had ended, see T17.
      Evidence: an incompatible version and one that does not start healthy were not tried with a release. `go test -race ./internal/jobs` at `bfbd8a62` covers the refusal and its reason in `status`. `TestInstallLive` at `6d466e24` covers the return after three failed starts, with real units and stand-ins for the two versions.
- [ ] AC-28: On a system without all three guarantees proven, `install` and `serve` refuse and no job starts.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the refusal cases. The package builds for macOS and Windows.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [x] AC-29: A job is built by the default builder or by the listed one its label names. A builder that waits or failed its probe does not stop the jobs of another, and a harness that is not proven is refused in the settings.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with two stand-in builders and the check of the package's own source.
      Evidence: review R-8: met.
      Evidence: review R-9: met.
- [ ] AC-30: In a public repository, an issue with any text or title from somebody without write access is never given to a model, whoever labels it. It gets a comment that asks for a new issue. In a private repository this holds with `writers_only`, and a job that waits when its repository becomes public is judged by the public rule.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the public, internal and private cases. Both chats drafted an outsider's issue and created nothing, see T17 for what was simulated.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-31: When a job is ready or needs a person, none of its chats is left in the section "Agent jobs", also when the service was restarted during a run, and every transcript is in the archive. The exception is a chat that Codex refuses to archive: it stays visible, is tried again every hour, and changes nothing about the job.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, as does `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and no model. After a live job with a restart all three chats were only in the archive, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: not verified.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: not verified.
- [ ] AC-32: After a job has ended and its issue is closed, the host keeps nothing of it but its branches, its archived transcripts, a worktree that Git refused to remove, and the job's folder while only that names such a worktree or a chat that is not archived yet. This also holds after a crash in any step. Nothing that may be the only copy of a result is removed.
      Evidence: `go test -race ./internal/jobs` passes at `6d466e24`, with the clean-up cases. After closing the issues no job folder or worktree was left on either host, see T17.
      Evidence: review R-7: not verified.
      Evidence: review R-8: untested.
      Residual: https://github.com/michielvha/vh-adlc/issues/497
      Evidence: review R-9: untested.

## Test Plan

Tests named `internal/jobs` run the real service code against real Git repositories and small stand-ins for `gh`, `codex` and
the reviewer that enforce the rules the test needs. The live procedure uses a disposable private repository, the real
clients and installed services on Linux hosts.

| Criterion | Proof |
| --- | --- |
| AC-12 | Live procedure: install the service, label an issue that describes a failing test, end the chat. Pass: the branch holds a fix, the test passes there, and the issue has the ready label and the comment. |
| AC-13 | `internal/jobs`: one worker and four issues, of which one has priority, one fails and one exceeds a limit of seconds. Assert the order of starts, and the labels and reasons at the end. |
| AC-14 | `internal/jobs`: labels set by a reader, a triager, a bot and a former writer; a text and a title changed after the label; a comment holding a marker. Change the text and set the label again between each pair of requests the service makes while it takes and closes a job, also with the reply to each request lost. Assert which text each run got, that the text of the newest request is either taken or waiting, that the older text never runs when the new label came before the last reading, and that the marker is in no prompt. Then read the real GitHub answer for a labelled and edited issue in the live repository. |
| AC-15 | `internal/jobs`: a job commits symlinks out of its worktree; assert that the export holds their targets as text. A test with the real Codex sandbox, without a model: commands in the profile try to read planted logins at each listed path and the environment, and to write outside. The test fails when Codex is missing. With a real `codex app-server` in a real unit, plant an MCP server, a hook and an approval policy in the user's settings and in the worktree's `.codex`; assert that no planted program starts and that the thread has the job profile. Run it once without the mounts to show that the planted server does start. A widened profile and a missing mount must each make the probe refuse. `internal/jobs`: a new job whose default branch has a setup script that reads a planted login, a job that changes a setup script and is interrupted before its commit, a `.gitattributes` that selects a filter from the user's configuration with a planted secret, and a planted hook; assert that none of them runs with host access and that the secret is in no commit. A test with a real unit: a stand-in review client tries the planted logins, a symlink to one, the Docker socket and a write to the export. Live: ask the real review client for a file outside the export and for a command. |
| AC-16 | A test with real systemd units: a stand-in run starts a detached child. Assert that it exists, then that it is gone after the time limit, after SIGTERM to the service and after SIGKILL. Stop the service before and after each request while it takes a job, and in each later step. Restart and assert that the job is built once, and that a second interruption in one step ends in needs a person. Live: reboot a host during a job. |
| AC-17 | `internal/jobs`: an allowance of 79, 80 and 100 percent with a limit of 80 and of 100, one that cannot be read, and one that runs out during a run. Assert starts, waiting and the final label. |
| AC-18 | `internal/jobs`: reviews that return nothing, a finding once, twice and three times; a check that fails, and one that repairs a tracked file and passes; a first run without a change; a fix run that only answers. Assert the number of runs and the label. Check out the delivered commit elsewhere and run the checks there. |
| AC-19 | `internal/jobs`: each `deliver` value against a bare remote. Repeat with a branch of the same name that the service did not make, in the checkout and on the remote: with unrelated commits, at the commit the job started from, and at the result. Then add a person's commit to a delivered branch and run the issue again. Assert the remote's branches, that these heads and commits stay where they were, the pull request call, and that no merge is requested. |
| AC-20 | `internal/jobs`: candidates that each break one rule, one of them edited by a triager before the choice and one between the choice and the claim, one that was a refused job before, one with its pick label set by a reader, and one that breaks none, with `pick` on and off. Two workers choose the same issue, and a person labels it as a job, between each pair of requests. Assert which are offered, which text is built, that it is built once, and that a refused list is not offered again. Hold a picked job open and label its issue; assert that another host starts it only after the first job ends. |
| AC-21 | Live procedure in Codex and in Claude Code, on a machine without the service: perform each action by asking for it. Pass: the labels and the variable on GitHub match, and the service acts on them. |
| AC-22 | `internal/jobs`: two services with the same worker IDs `1` and `2`, the same login and one queue of twelve issues, started together, with the claim requests interleaved in both orders. Assert that every issue is built once. Make the review client fail for a time; assert that building goes on and that every result is reviewed later. Live: the same with two hosts and four issues. |
| AC-23 | `internal/jobs`: settings with models of each known family, of OpenAI, `auto` and an unknown name, for both review harnesses. Live: the harness's own usage record names the configured model. |
| AC-24 | `internal/jobs`: a job that answers `continue` twice, and one that never stops. Assert a commit for each step, a fresh run each time, one review of the whole change, and needs a person when the steps run out. |
| AC-25 | `internal/jobs`: a stand-in app-server that refuses, delays or drops each display call. Assert that the run still ends with its answer, that the log names the failed call, that a refused name still leaves the chat in the section and a refused place still leaves its name, that a name without an answer ends the display within ten seconds, and that a missing section is made once. Live: during a job, find its runs by name in the section in the Codex app; type a message in a finished run and in a running one that changes nothing. Pass: the job's answer, comment and label come from its own turn. |
| AC-26 | `internal/jobs`: job folders in each state, one cut off while it is written, and none. Assert the output, that a planted issue text is not in it, and that no file changed. Label a finished issue again, build it on a second host, and assert which record has the request of the newest claim. Live: compare it with the labels at each state of a job. |
| AC-27 | `internal/jobs`: caches with a newer patch, minor and major version, one with a higher jobs format, an older one, one whose start check fails, and automatic updates off, each while a job runs. Assert when and to what the service switches, and the status. Replace the cached binary with one that writes a marker; assert that the marker never appears. A test with a real unit: a new binary that passes the check and then exits at every start; assert that the old one runs again. Live: one real release taken by an installed service. |
| AC-28 | `internal/jobs`: `install` and `serve` with a stand-in for an unproven system, and on Linux with a unit that leaves a child behind. Assert the refusal and that no request reaches GitHub. With a builder whose probe fails on a sound host, assert that the service runs and gives only that builder no job. Build the package for macOS and Windows. |
| AC-29 | `internal/jobs`: two stand-in builders behind the interface, one of them without an allowance signal. Jobs with no builder label, with each one, with one that is not listed and with one whose probe fails; one builder runs out of allowance. Assert which builder ran each job, what waited and what went to a person. Settings that list `claude`, `copilot` or `antigravity` as a builder are refused. A test reads the package's own source and fails when a harness is named outside its own file, the table, the settings and the tests. |
| AC-30 | `internal/jobs`: issues labelled by a writer in a public, an internal and a private repository, the private one with and without `writers_only`. One is written by a reader, one edited first by a reader and then by a writer, one with a title that a reader changed and a writer changed back, one edited by an account that is gone, one with a cut-off history, and one with text from writers only. Assert which are built, and the label and comment of the others. Make the repository public between each pair of requests while a reader's issue is taken, and assert that no run gets its text when the change came before the last reading. Live: in Codex and in Claude Code, ask to add a stranger's issue as a job. Pass: the chat shows a draft with a link, and creates nothing before it is approved. |
| AC-31 | `internal/jobs`: a job of several runs, one of them failed and one cut off by a restart. Assert that no chat is archived before the end and all are at the end, that one that is already archived counts as done, and that one that is refused leaves the result alone and is tried again. The same for the chat of a choice. With the real Codex and no model: a run leaves a chat, and archiving moves its transcript, also a second time. Live: after a job, the section holds none of its chats and the archive has them. |
| AC-32 | `internal/jobs`: finished jobs with an open, a closed and a deleted issue, one with a left worktree, one with a chat that stays, two of a repository that is no longer served, one of them with a chat that stays, a running one, and one while GitHub cannot be reached. Assert which folders are there after each look. Caches of a removed worker and of a removed repository, one of them used by an unfinished job, with read-only directories; temporary files of a crash and new ones of another command. Assert that the copies of the repositories are never removed. A job's temporary files and export are gone with its worktree. Live: close the issue of a finished job and look at the state directory. |

## Tasks

- [x] T9 `internal/jobs/settings_test.go`, `internal/jobs/settings.go` - strict settings with defaults, refused paths and refused review models and builders; its tests pass (AC-15, AC-19, AC-20, AC-23, AC-29, AC-30)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with the settings and refusal cases.
- [x] T10 `internal/jobs/queue_test.go`, `internal/jobs/queue.go` - order, label trust, edits after the label, who wrote the text and which claim wins; its tests pass (AC-13, AC-14, AC-22, AC-30)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with the order, trust and claim cases.
- [x] T11 `internal/jobs/host.go`, `internal/jobs/unit_test.go`, `internal/jobs/unit.go`, `internal/jobs/codex_box_test.go`, `internal/jobs/codex_box.go`, `internal/jobs/host_other.go` - the interface to the system, transient units, the permission profile, the reviewer's unit and the refusal elsewhere; the process and sandbox tests pass (AC-15, AC-16, AC-28)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass; `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and systemd, no model: pass. The cases cover the sandbox, each broken bound, planted user settings, the unit's end by limit, stop, SIGTERM and SIGKILL, and the reviewer's unit.
- [x] T18 `internal/jobs/repo_test.go`, `internal/jobs/repo.go`, `internal/jobs/tree_test.go`, `internal/jobs/tree.go` - the service's own copy, worktrees, commits, exports and delivery without the user's Git configuration; its tests pass (AC-15, AC-18, AC-19)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, against real Git repositories. Planted defects in the delivery and the tree were caught.
- [x] T19 `internal/jobs/github_test.go`, `internal/jobs/github.go` - reading issues, taking and closing a job; its tests pass (AC-14, AC-16, AC-22, AC-30)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, against a stand-in for `gh`. The real GitHub answer is read in T17.
- [x] T23 `internal/jobs/builder_test.go`, `internal/jobs/builder.go` - the interface, the table and which builder a job gets; its tests pass (AC-29)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with two stand-in builders.
- [x] T20 `internal/jobs/codex_test.go`, `internal/jobs/codex.go` - the Codex builder: a run through the app-server, its answer, its name and section, and the allowance; its tests pass (AC-15, AC-17, AC-25)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, against a stand-in app-server; `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and systemd, no model: pass. No model has run yet, which is T17.
- [x] T12 `internal/jobs/job_test.go`, `internal/jobs/job.go` - one job in steps, with checks, reviews and fix rounds; its tests pass (AC-13, AC-18, AC-24)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with checks, reviews, fix rounds and steps.
- [x] T13 `internal/jobs/serve_test.go`, `internal/jobs/serve.go`, `internal/jobs/review_test.go`, `internal/jobs/review.go`, `internal/jobs/review_clients.go` - workers, the reviewer, the allowance and restarts; its tests pass (AC-13, AC-16, AC-17, AC-22)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass; both real review clients start in the closed unit, accept the arguments and stop only at the missing login. A review with a model is T17.
- [x] T14 `internal/jobs/pick_test.go`, `internal/jobs/pick.go` - picking an issue; its tests pass (AC-20)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with the candidate and race cases.
- [x] T21 `internal/jobs/status_test.go`, `internal/jobs/status.go` - the status output; its tests pass (AC-26)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with a folder in each state.
- [x] T22 `internal/jobs/update_test.go`, `internal/jobs/update.go` - finding, checking and switching to a new version; its tests pass (AC-27)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass; planted defects in finding, putting and restoring a version were caught.
- [x] T15 `cmd/vh-adlc/main.go`, `internal/jobs/command_test.go`, `internal/jobs/command.go`, `internal/jobs/harnesses.go`, `internal/jobs/unit_service.go` - the commands and the service file; its tests pass (AC-12, AC-16)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass, with one job from its label to its branch through the commands; `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.179.0 and systemd, no model: pass, with an installed unit that fails three times and is brought back. Twenty planted defects were caught. A first run showed the proof of the host waiting for the detached child, so that it passed a host that leaves one; it now fails there.
- [x] T16 `plugins/vh-adlc/skills/vh-adlc-jobs/SKILL.md`, `plugins/vh-adlc/references/jobs.md`, `docs/user-guides/agent-jobs.md`, `tests/vh-adlc/check.test.ts` - the skill and the guide, which says that users check their provider's terms; the package checker passes (AC-21, AC-30)
      Evidence: `bun test tests/vh-adlc/check.test.ts` failed 8 of its new cases before the files existed and passes in full now. It compares the guide with the settings fields and labels in the source. Using the skill in a real chat is T17.
- [x] T17 The live procedure on two Linux hosts, with its evidence recorded here (AC-12, AC-14, AC-15, AC-16, AC-21, AC-22, AC-23, AC-25, AC-26, AC-27, AC-30, AC-31, AC-32)
      Hosts on 2026-12-27: A is Fedora 43 on x86_64, B is Ubuntu 24.04 on aarch64 with systemd 255, Codex 0.179.0 and Copilot CLI 1.0.129. The repository is a private one made for this proof. The coordinating session ran everything but the chats of AC-21 and AC-30 and reported what it saw.
      Proven so far:
      - AC-12: at `c7175014` on A with Codex 0.180.0, an issue about a failing test went from its label to ready in 112 seconds, with one fix round, a clean second review and a passed check. The same at `73d778fb` with Codex 0.167.2. Before that commit the runs were offered the apps connected to the user's ChatGPT account; their transcripts show no call to one.
      - AC-22: A with `d0087767` and B with `ba20630a`, one worker each, both with the ID 1. Four issues labelled in the same second were each built once, three on A and one on B, and all became ready. B lost its connection to GitHub during a claim and went on without a second claim.
      - AC-23: the result comments name `claude-opus-5.6` as the reviewer and a GPT model as the builder. In the run for AC-15 below, every tool event that Copilot wrote names `claude-opus-5.6`. Its usage totals at the end name no model, so this is its record of each call and not of its accounting.
      - AC-14, on 2026-12-28: the service's own code read a closed issue of the proof repository from GitHub after each change. With the label set last it was accepted. After an edit of its text, and later of its title, it was refused with that reason, and accepted when the label was set again in between.
      - AC-15, on A at `6f2431c2`: `TestReviewLimitsLive` passed with the real Copilot CLI 1.0.129 and the user's login, in the unit of a review. The client read the file in the export. It refused a planted file in the home directory, `/etc/os-release` and a symlink to that, each with "Permission denied". It made these four calls with `view` and no others, and answered that it has no shell tool, only `view`, `grep` and `glob`.
      - AC-21: with the plugin at `7a697b88`, on a machine without the service, Codex 0.179.0 and Claude Code 2.1.358 each paused the list, added an issue and put it first, said what the jobs were doing, and resumed. The labels and the variable on GitHub matched, and the service took both issues after the pause.
      - AC-30: both clients refused to label an outsider's issue, showed a draft with a link and created nothing. Both left out and reported an instruction to agents that was planted in it. Simulated: the owner's account wrote the issue, and the text and the request said that its author has no write access. No draft was approved, so the creation after an approval was not tried.
      - AC-31, on A with `d0087767`: right after one job ended, Codex's own list showed none of its chats as open and the archived list held all of them, compared by thread ID. Nobody looked at the window of the app, and the chats of the other jobs were not compared.
      - AC-16, on B at `6f2431c2`: the host was rebooted during step 2 of a job of two steps, and its boot ID changed. The service came up by itself, step 2 ran again, and the job ended ready with one result comment and a clean review. The coordinating session kept `/tmp` through that boot, which the distribution empties by default. In the code, no step of a job reads anything there that an earlier one left.
      - AC-25, in the same job: during it, Codex's own list showed the runs of both steps by name in the section "Agent jobs". Codex refused a message to the running chat, because that has an active writer, and answered one in the finished chat of step 1. The state of the job stayed the same and the answer is not in its comment. The messages went through the app-server. Nobody looked at the window of the app.
      - AC-26, in the same job: the status and the labels agreed at every look, every ten seconds, for building, reviewing and ready. A second job with `74ba1c2b`, whose issue asked for a decision, agreed at every look up to needs a person. Checking was too short to see, and nothing waited, so those two states have only their unit tests.
      - AC-31, in the same job: after its end all three chats were only in the archive: that of step 1, that of step 2 which the reboot cut off, and that of the repeated step 2.
      - AC-32: after issues 1 to 11 were closed, no job folder and no worktree was left on either host, with `7b40be5d`.
      One fault came out of this: a request to GitHub on B hung for three minutes, and a finished issue kept its running label until the next try. Requests, fetches and pushes have a time limit since `7b40be5d`.
      The owner accepted this line on 2026-12-28, in the coordinating session: "agent jobs: the live proofs are enough where a reviewer cannot repeat them; leave those criteria open with one follow-up issue". That issue is #497. It lists for each criterion what nobody has seen yet.
      Nobody has looked at the window of the app for AC-25 and AC-31. The owner's line does not name that look. It is an open point in #497, and the coordinating session still asks for it.
      - AC-27, on B on 2026-12-28, after the merge, in local time. The coordinating session did it and reported what it saw.
        - The service ran a build of `7d31044e` that calls itself 0.76.4, because a build without a version is never replaced. It was put there with `jobs update`, which nobody ran after that.
        - 05:47:45: a long job was building. 05:48:28: the plugin was updated to 0.62.1, and `ensure-vh-adlc.sh` fetched 0.77.0. 05:48:31: a second issue got the label.
        - The long job went through two steps and a review on 0.76.4 and was ready at 06:06:32. At 06:06:36 the journal says that a new version takes over, and at 06:06:46 that 0.77.0 serves the repository.
        - The second issue was building at 06:07:00 on 0.77.0 and ready at 06:07:32. Each issue has one result comment and a clean review.
        - At the end `status` named 0.77.0 and no newer version. The current binary was 0.77.0 and the previous one 0.76.4. systemd counted one restart, which is the switch.
        - The only worker was busy when the second issue got its label, so its wait does not show that the service had stopped taking jobs.
      The owner typed on 2026-12-27, in the coordinating session: "agent jobs: test the real update right after the first release". That was #493.
- [x] T24 `internal/jobs/codex_test.go`, `internal/jobs/codex.go`, `internal/jobs/job.go`, `internal/jobs/pick.go` - archiving the chats of a job that ended; its tests pass (AC-31)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass; `VH_ADLC_JOBS_LIVE=1 go test -run 'Live$' ./internal/jobs` with the real Codex 0.180.0, no model: pass. The Codex app itself is T17.
- [x] T25 `internal/jobs/tidy_test.go`, `internal/jobs/tidy.go`, `internal/jobs/tree.go`, `internal/jobs/command.go` - clearing up in the job's own steps, with a second check; its tests pass (AC-32)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass; planted defects in what is kept and what is removed were caught.
- [x] T26 `internal/jobs/review_clients.go`, `internal/jobs/review.go`, `internal/jobs/review_test.go`, `internal/jobs/command_test.go` - what review R-7 found: a review counts only on the configured model, each run starts from the commit of the one before, and the delivered commit passes the checks elsewhere; its tests pass (AC-18, AC-23, AC-24)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04 at `9fe39a3e`: pass. A review by any Claude model, and a step that is not committed, each failed the new tests when planted.
- [x] T27 `internal/jobs/command_test.go` - through the whole service: a comment by anyone is in no prompt of a build, a fix or a review, and a stranger's issue in a public repository starts no run and gets the comment that asks for a new issue; its tests pass (AC-14, AC-30)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04: pass. Comments added to the text, an ignored refusal and a refusal without that request each failed the new tests when planted.
- [x] T28 `internal/jobs/review_clients.go`, `internal/jobs/review_test.go`, `internal/jobs/serve.go`, `internal/jobs/serve_test.go`, `internal/jobs/github_test.go` - what review R-8 found: a verdict counts only with the model named by the message that holds it, a crash while an earlier job's folder is cleared loses no chat, and a label set twice in one second is covered; its tests pass (AC-14, AC-23, AC-32)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04 at `f1f9ca56`: pass. The tests for AC-23 and AC-32 failed on the code before it; the one for AC-14 passed there too.
      Evidence: Claude Code 2.1.358 ran without a network against a stand-in for its API that answered the verdict as Haiku. The usage totals counted all of it for Opus, the model asked for. The reader of `f1f9ca56` returned Haiku. The events of review R-8 itself, from Copilot CLI, give `gpt-6.2-sol` with the new reader.
      Evidence: the coordinating session ran `TestReviewLimitsLive` at `f1f9ca56` on Fedora with the real Copilot CLI: pass, with `claude-opus-5.6` as the author. The reader takes that name only from the message that holds the answer. The log leaves out the message itself.
      Review R-9 looked at `f1f9ca56`.
- [x] T29 `internal/jobs/job.go`, `internal/jobs/serve.go`, `internal/jobs/tidy.go`, `internal/jobs/serve_test.go`, `internal/jobs/github_test.go` - what review R-9 found: the chats and the worktree that an earlier job left are still named, and the chats are still archived, after a new job on the issue lost its claim, was refused or got no worktree; its tests pass (AC-14, AC-32)
      Evidence: `go test -race ./internal/jobs` on Ubuntu 24.04 at `bfbd8a62`: pass. On the code before it the new test for AC-32 failed for the lost claim, and also for a refused job and one without a worktree, which the review had not named.
      Evidence: AC-14 needed no change in the code. GitHub gives times in whole seconds, so two labels in one second are one request. The test now shows that the later one decides who asked, that the newest text is judged, and that the issue is taken once.
      Not handled: a label set again in the same second as the first one but after the worker's last reading would wait until somebody sets it again. A worker makes several requests to GitHub in between, so this needs all of them within that second.
      No reviewer has seen `bfbd8a62`.

## Open Questions

None. The owner answered Q1 on 2026-12-27: no merge setting yet. The answer is in the Owner summary and Scope.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | R-1 | spec | `76a14b29` | gpt-6.2-sol | procedural | 0 blocking, 7 should-fix, 0 nits |
| 2026-12-16 | R-1 | spec | `61bf3e65` | n/a | n/a | accepted by owner |
| 2026-12-17 | R-2 | spec | `64a43597363cac8c197d20d8a8d07b84edf6ee44` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nits |
| 2026-12-17 | R-2 | spec | `5ff53199ec41d2dd95174c25af82903621b4acbf` | n/a | n/a | accepted by owner |
| 2026-12-27 | R-3 | spec | `858d02f58f6344e88d4a58d161117bc367c9eb1b` | gpt-6.2-sol | procedural | 0 blocking, 8 should-fix, 0 nits |
| 2026-12-27 | R-4 | spec | `f3cce8dab80b5ec45d862497e2c3fae9f8a08eba` | gpt-6.2-sol | procedural | 0 blocking, 8 should-fix, 0 nits |
| 2026-12-27 | R-5 | spec | `2ea886ac0b1dbe163e730233714f3cea12b92024` | gpt-6.2-sol | procedural | 0 blocking, 5 should-fix, 0 nits |
| 2026-12-27 | R-5 | spec | `bb6a4dc9e4efe26afc7c7efdc2f60538b229d87f` | n/a | n/a | accepted by owner |
| 2026-12-27 | R-5 | spec | `673af46af24c778c13fc3967d28ef0c40f6b219c` | n/a | n/a | accepted by owner |
| 2026-12-27 | R-6 | spec | `673af46af24c778c13fc3967d28ef0c40f6b219c` | gpt-6.2-sol | procedural | 0 blocking, 4 should-fix, 0 nits |
| 2026-12-28 | R-6 | spec | `6f2431c2f3750a96ce02b89b7feaf8d490336919` | n/a | n/a | accepted by owner |
| 2026-12-28 | R-7 | implementation | `f569734c56fa709bed71d00dbef21ab896c2e7bb` | gpt-6.2-sol | procedural | 5 met, 14 not verified, 2 untested |
| 2026-12-28 | R-8 | implementation | `06a886a1856c41fb16040e77e2e890b7ad1a7473` | gpt-6.2-sol | procedural | 7 met, 11 not verified, 3 untested |
| 2026-12-28 | R-9 | implementation | `fc529f28f015f8d8f9bc4461346c22598c2c9993` | gpt-6.2-sol | procedural | 7 met, 12 not verified, 2 untested |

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

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, One job step 2, Sandbox and credentials, AC-15, Test Plan AC-15
EVIDENCE: On a new branch, setup runs outside the sandbox. The default branch can contain a setup script changed by an earlier job and merged by a person. The next job then runs that code with host access, although AC-15 covers code a job wrote or changed. An implementation that runs every default-branch setup script with host access passes the proposed interruption test because that test changes the script only after setup.
PROPOSAL: Run setup under the same restrictions on new and reused branches. Test a new job whose default branch already contains a setup script that tries to read a planted login.
FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Which issue is a job steps 2 to 4, Workers and the reviewer, Processes, restarts and the allowance, AC-14, AC-22, Test Plan AC-14 and AC-22
EVIDENCE: The winning worker adds the running label before removing the job label. Between those requests a writer can remove the old job label, edit the issue and set the label again. The worker removes that fresh approval and step 4 accepts the newest text for the old claim. The new request gets no job of its own. The proposed AC-14 test exercises this sequence, but the specified procedure cannot pass it.
PROPOSAL: Bind each claim to one label event and preserve any later approval across removal and restart. Specify how the worker detects a replacement label even when its removal request succeeds but the reply is lost.
FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design command table, Which issue is a job step 2, Workers and the reviewer, AC-22, Test Plan AC-22, internal/jobs/queue.go Claimed
EVIDENCE: Each host defaults to worker `1`. Claimed sorts comments by ID and returns only the worker name from the first eligible comment. Two default installations can both post as `1` and both see `1` as the winner. An implementation that compares the returned name with its own passes a two-host test using distinct names while building the same job twice with the defaults.
PROPOSAL: Persist and compare the winning comment ID or a unique claim identifier. Run the two-host test with identical worker IDs and the same GitHub login.
FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Settings branch_prefix, One job steps 2 and 7, AC-19, Test Plan AC-19
EVIDENCE: The delivery rule protects a same-name branch only when its head is not an ancestor of the result. A developer can create `job/42` at the default branch tip before the service starts issue 42. The result descends from that tip, so the specified fast-forward changes a branch the service did not make. An implementation that checks ancestry alone passes the proposed unrelated-head cases.
PROPOSAL: Require evidence of service ownership before updating an existing branch in either destination. Test a pre-existing branch at the base commit and one already at the result commit.
FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Which issue is a job steps 2 to 4, Picking an issue, AC-20, AC-22, Test Plan AC-20 and AC-22, internal/jobs/queue.go Pickable
EVIDENCE: A picked issue has no job label, so there is no newest job-label time for the claim comment. The worker must then add the running label and judge the issue again by the pick rule, which excludes every service label. Pickable rejects any issue with a label in `l.all()`, including running. Applying both rules as written rejects every successful pick.
PROPOSAL: Define a shared claim identifier for unlabelled candidates and distinguish the winner's own running label from a competing claim during revalidation. Test two workers picking the same issue.
FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Which issue is a job, Picking an issue, AC-14, AC-20, Test Plan AC-14 and AC-20
EVIDENCE: The picker offers issue text to Codex before claiming it. An issue written by a writer and later edited by another writer can retain a pick label set before the edit or by a reader. The pick rule accepts it, while AC-14 says an issue changed after labelling or labelled by someone without write access never reaches a model. The same conflict arises when a rejected job loses its job label and later becomes eligible for picking.
PROPOSAL: Specify which labels authorize model access and how a rejected job stays out of the picker. Test a candidate with a stale approval and one with a pick label set by a reader.
FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, One job step 7, A run and its chat, AC-25, Test Plan AC-25
EVIDENCE: AC-25 requires every run to appear by name in the section during and after the run. The design allows a naming or placement request to fail or time out and only logs the failure. A server that permanently refuses naming makes the visibility requirement impossible, yet the stand-in test passes when the job finishes with its answer.
PROPOSAL: State the visibility requirement for successful display calls and specify what the owner can see when a call fails. Test that outcome alongside job completion.
FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Which issue is a job, What a dashboard can read, Processes, restarts and the allowance, AC-26, Test Plan AC-26
EVIDENCE: The host retains finished job folders for 30 days. A new approval can start another job for the same issue while the old folder still says ready. GitHub has one current set of labels, and the status fields contain no request identifier. A reader cannot tell which record should agree with those labels. The single-job live comparison passes even if status presents both records as current.
PROPOSAL: Define which request the labels describe and how status identifies earlier attempts. Compare status with GitHub after a relabel and a second run on another host.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Updates, AC-27, Test Plan AC-27
EVIDENCE: The service runs a candidate from the cache to check its startup. plugins/vh-adlc/scripts/ensure-vh-adlc.sh:103-108 checks the digest only when the plugin reads the cache. A replacement executable in a newer version directory can run with the service's GitHub access before the service knows whether it is compatible. An updater that trusts the directory name passes every listed case.
PROPOSAL: Require the service to verify the exact bytes it will execute against a trusted release digest before invoking the candidate. Replace a cached binary with one that writes a marker and assert that the marker never appears.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Which issue is a job, AC-14, Test Plan AC-14
EVIDENCE: Step 3 removes the job label before step 4 checks for a newer request. If a writer removes and reapplies the label between the claim and that removal, the worker removes the newer label too. A worker that checks only current labels misses the replacement. The revised proof allows the newest text to be waiting even if the older request started.
PROPOSAL: Compare the newest label event with the claimed request even when the label is absent. Assert that the older text never reaches a run when the replacement precedes the final read.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Which issue is a job, Picking an issue, AC-20, AC-22, Test Plan AC-20
EVIDENCE: A picker claims `picked` while a second worker can claim the same issue by label time. internal/jobs/queue.go skips claims for other requests in `claimed`. If the picker finishes its final read before the writer labels the issue, the second worker can start while the picker is still building. The proof checks how many times the issue is built without checking that the later request waits its turn.
PROPOSAL: Define how a worker recognizes an active claim for another request. Hold the picked run open, label the issue and assert that the second host starts only after the first finishes.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, A Codex run and its chat, AC-25, Test Plan AC-25
EVIDENCE: A placement call can fail after naming succeeds, leaving a named chat in the normal list. A naming call can fail while placement succeeds, leaving an unnamed chat in the section. The design promises the normal list under the first words of the prompt in both cases. An implementation that ignores either failure passes the stand-in proof because it checks only the answer, log and section creation.
PROPOSAL: Specify the expected location and name for each partial success. Check both after each refusal and distinguish a lost reply from a refused call.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Sandbox and credentials, Operating systems, AC-28, AC-29, Test Plan AC-28
EVIDENCE: The sandbox section says a surviving child disqualifies that builder. AC-28's proof requires `install` and `serve` to refuse on Linux before any GitHub request, but the probe need only run before the first job. A service that starts, reads the queue and then disables Codex satisfies the stated probe timing and fails the proof.
PROPOSAL: Define when the host must prove process cleanup and when a failed probe disables only one builder. Align the startup and GitHub assertions with that distinction.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, A Codex run and its chat, AC-25, Test Plan AC-25
EVIDENCE: The revision addressing F-04 says that after ten seconds without an answer, the worker skips the remaining display calls. If Codex never answers the naming call, the worker also skips placement. Both the name and the section can then be missing, although AC-25 allows only the unanswered part to be missing. The stand-in test checks placement after a refusal but leaves this timeout case unchecked.
PROPOSAL: Specify what the app may show after a timeout, including when Codex applied the call but lost the reply. Check both the name and the section after each timeout.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, A Codex run and its chat, AC-31, Test Plan AC-31
EVIDENCE: AC-31 requires every transcript to be archived and no chat to remain in “Agent jobs” when the job reaches its final label. The design allows an archive refusal to leave a chat there until an hourly retry, and the test requires the job to finish despite the refusal. A worker following that design fails the first part of AC-31.
PROPOSAL: Require successful archives by the final label and specify what remains visible after a refusal. Check that the retry archives the transcript without changing the result.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Cleanup table and the paragraph on repositories no longer served, AC-32, Test Plan AC-32
EVIDENCE: The cleanup table keeps a folder while it alone identifies an unarchived chat or a worktree Git refused to remove. AC-32 excludes that folder after closure, and the 30-day rule for a repository no longer served gives no exception. A worker that keeps the folder fails AC-32. One that deletes it after 30 days can lose the only thread identity needed for the promised archive retry.
PROPOSAL: State which records may survive closure and whether the 30-day rule applies to them. Test a repository removed from service while a chat still awaits archiving.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Tasks T9 through T25
EVIDENCE: The Owner summary says everything in the Test Plan beyond settings and issue eligibility is still to do. The revised Tasks section marks the worker, delivery, review, update and archive work complete, and the status description says the service has been built and tested without a model. The summary gives the owner a different account of what remains.
PROPOSAL: Update the summary to name the outstanding cleanup work and live procedure, including the checks that still require a model or the Codex app.

### R-7

CRITERION: AC-12 Someone with write access labels an open issue and closes every chat. Later the issue has the ready label and a comment that names a local branch with the change, the check results and the review's outcome.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed with a temporary build cache. The live procedure requires an installed service and a disposable GitHub issue. `systemctl --user is-system-running` returned “Failed to connect to bus: Operation not permitted”. I could not observe the live branch, label and comment.

CRITERION: AC-13 Priority jobs are taken first, then the lowest number. A job that fails, gets stuck or reaches its time limit gets the needs-person label and a comment with the reason, and its worker starts the next job without anyone doing something.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed. TestServeOrderAndFailures observed starts in order 9, 3, 4, 5, with priority on 9, a failure on 3, a time limit on 4 and a ready result on 5. The queue stand-in recorded the failure reasons. The builder returned the time-limit error directly.

CRITERION: AC-14 An issue that got the job label from somebody without write access, or was changed after it, is never given to a model. Comments never reach one. A label set while a job runs starts a new job afterwards. A label set again while a job is being taken replaces the older request.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the queue tests with simulated permissions, edits, relabelling and lost replies. I did not run the live check of GitHub’s history for a labelled and edited issue. The clone supplied no disposable issue for that check.

CRITERION: AC-15 Setup, checks, commands and code that a job wrote or changed cannot read the host's GitHub, SSH or cloud logins or those of the builder and the reviewer, in a file, in the environment or through Git, and cannot write outside their worktree and cache. The reviewing model cannot run commands or read outside its copy of the result.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the local Git and export checks and skipped the live Codex and reviewer checks. The user systemd bus refused access. I could not run the planted-login and mount tests in real units or observe a real reviewer refusing a command and an outside file.

CRITERION: AC-16 After the time limit, a stop of the service or a kill of the service, no process of the job is left. The service starts again after a reboot and continues the interrupted jobs; a job interrupted twice in the same step needs a person.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobInterrupted and TestServeRestarts. The user systemd bus refused access, preventing the real detached-child checks. I did not reboot a host during a job.

CRITERION: AC-17 At the configured share of the weekly allowance no new job starts, and the workers go on by themselves when there is room again. A job that ran out of allowance is continued and is not marked as failed.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeAllowance, TestServeAllowanceRunsOut and TestJobWaits. The simulated workers started below the share, stopped at 80 of 80 and 100 of 100, and resumed after allowance returned, including after exhaustion during a run.

CRITERION: AC-18 A result with a review finding or a failed check gets at most two fix rounds, each reviewed again. It is ready only when the delivered commit passed the checks and its review has no findings.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the job review and check-change cases. I did not independently check out a delivered commit and rerun its checks as the Test Plan requires. The run counts and final labels alone leave that part unverified.

CRITERION: AC-19 Without a delivery setting nothing is pushed. With one, the branch is pushed or a pull request is opened. Nothing is ever merged, and no branch that the service did not make is changed or published.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the delivery, branch ownership and crash recovery cases. TestRepoDelivery exercised branch, push and pull request delivery against local Git repositories. The tests checked the remote refs and recorded GitHub calls, including conflicts with existing branches.

CRITERION: AC-20 Without the pick setting only labelled issues are worked on. With it, and no job left, a worker takes at most one eligible issue at a time, and never one that is assigned, excluded, or written or last changed by somebody without write access.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServePicks, TestPickOnlyWithoutJobs, TestPickable, TestTakePicked and TestLabelDuringAPickedJob. The simulated queue exercised eligibility, competing claims and a label arriving during a picked job.

CRITERION: AC-21 From a chat in Codex and in Claude Code, the owner can add a job, put it first, pause, resume and see the state of every job, also from a machine that is not a host.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the queue checks. The live procedure requires both chat clients on a separate machine and a running service. I had no such machine or service to observe the actions and their effects on GitHub.

CRITERION: AC-22 Several workers on one host and on two hosts work at the same time, and no job is built twice. Workers go on building while the reviewer is unavailable, and the waiting results are reviewed when it is back.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeManyWorkersAndHosts and TestServeWithoutAReviewer. The simulated services shared a queue and completed the waiting reviews. I could not run the prescribed live comparison across two installed hosts.

CRITERION: AC-23 The review runs on the configured model of another family. Settings that would let the builder's family review are refused.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the settings and reviewer tests. In `internal/jobs/review.go` the returned model passes through `c.may`, which checks family patterns in `review_clients.go`. A client configured for Claude Opus could return a verdict from Claude Haiku and pass that check. `review_test.go` supplies the expected model on successful replies. The live usage check covers one run and cannot detect acceptance of a substituted model.

CRITERION: AC-24 A job that is too large for one run is built in several, each starting fresh from the committed work of the one before, and is reviewed as a whole.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobInSteps. In `internal/jobs/job_test.go` it counts three commits and one review and checks the third prompt for the earlier reports. A builder that reused a session or started each step from the original tree could pass those assertions. The test does not inspect the starting tree or session identity.

CRITERION: AC-25 On the host, the Codex app lists every Codex run of a job by name in the section "Agent jobs", from its start until the job ends. When Codex refuses one of these calls, only that part of the display is missing. When it does not answer one, the rest can be missing too. The log says which call it was, and the job still finishes. A message typed in a chat is never taken as a job's answer.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestRunDisplayFailures. I had no Codex app window with a running job to inspect the section or send messages into finished and active turns.

CRITERION: AC-26 `vh-adlc jobs status` gives the state, branch, models and review verdict of the newest job for each issue on the host and changes nothing. For the newest request of an issue it agrees with the labels on GitHub.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobStatus, TestReadStatus and TestStatusOfAService. I could not compare status with GitHub labels during each state of a live job because the user service bus refused access.

CRITERION: AC-27 A compatible new version on the host is running after the current jobs end, without anyone doing something. An incompatible one is not taken, and `status` says what is needed. A new version that does not start healthy leaves the service on the old one.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestUpdate, TestUpdateNeverRunsAnotherBinary, TestRestore and the drain tests. The user systemd bus refused access. I could not observe rollback after repeated startup failures or an installed service taking a real release.

CRITERION: AC-28 On a system without all three guarantees proven, `install` and `serve` refuse and no job starts.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppRefusesAnUnprovenHost and TestAppInstallRefuses. The user systemd bus refused access, so I could not exercise the live process cleanup probe. I did not verify the macOS and Windows builds.

CRITERION: AC-29 A job is built by the default builder or by the listed one its label names. A builder that waits or failed its probe does not stop the jobs of another, and a harness that is not proven is refused in the settings.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestBuilderFor, TestServeTwoBuilders, TestParseSettingsRefuses and TestNoHarnessNamedElsewhere. With a failed probe, exhausted allowance or exhaustion during a run, the second builder still completed issue 2. The tests also exercised default selection and refusal of unlisted builders.

CRITERION: AC-30 In a public repository, an issue with any text or title from somebody without write access is never given to a model, whoever labels it. It gets a comment that asks for a new issue. In a private repository this holds with `writers_only`, and a job that waits when its repository becomes public is judged by the public rule.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestTrustOfTheText, TestTakeInAPublicRepository, TestEditsThatAreNotTold and TestTakeWhileMadePublic. I did not observe both chat clients drafting a linked issue and withholding creation pending approval on a live repository.

CRITERION: AC-31 When a job is ready or needs a person, none of its chats is left in the section "Agent jobs", also when the service was restarted during a run, and every transcript is in the archive. The exception is a chat that Codex refuses to archive: it stays visible, is tried again every hour, and changes nothing about the job.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobArchivesItsChats and TestServeArchivesChatsAfterARestart and skipped TestCodexArchiveLive. The user systemd bus refused access. I could not inspect the real archive and section after a restarted job.

CRITERION: AC-32 After a job has ended and its issue is closed, the host keeps nothing of it but its branches, its archived transcripts, a worktree that Git refused to remove, and the job's folder while only that names such a worktree or a chat that is not archived yet. This also holds after a crash in any step. Nothing that may be the only copy of a result is removed.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestTidyFinishedJobs, TestServeTidies, TestAppClearsLeftovers and TestTreeKeepsLeftFiles. I could not close a live issue and inspect the installed service’s state directory. The user systemd bus refused access.

### R-8

CRITERION: AC-12 Someone with write access labels an open issue and closes every chat. Later the issue has the ready label and a comment that names a local branch with the change, the check results and the review's outcome.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppServes and TestJob. They checked the ready label, local branch contents and report fields with stand-ins. The live procedure needs GitHub and an installed service, neither of which was available.

CRITERION: AC-13 Priority jobs are taken first, then the lowest number. A job that fails, gets stuck or reaches its time limit gets the needs-person label and a comment with the reason, and its worker starts the next job without anyone doing something.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeOrderAndFailures and TestFinish. The worker started issues 9, 3, 4 and 5 in that order, with priority on 9. It recorded the failure on 3 and the time-limit reason on 4, then finished 5 without intervention. TestFinish exercised the GitHub outcome labels and comment through the fake API. The worker test injected the time-limit error.

CRITERION: AC-14 An issue that got the job label from somebody without write access, or was changed after it, is never given to a model. Comments never reach one. A label set while a job runs starts a new job afterwards. A label set again while a job is being taken replaces the older request.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the refusal, comment exclusion, lost-reply and relabel tests. TestTakeWhileLabelledAgain advances the clock before relabelling, and TestFinishWithANewRequest advances it by a minute. `newestRequest` in `internal/jobs/queue.go` keys requests by a whole-second timestamp, so distinct label events in one second can be treated as the same request without either test failing. The live GitHub history check could not run here.

CRITERION: AC-15 Setup, checks, commands and code that a job wrote or changed cannot read the host's GitHub, SSH or cloud logins or those of the builder and the reviewer, in a file, in the environment or through Git, and cannot write outside their worktree and cache. The reviewing model cannot run commands or read outside its copy of the result.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the Git hook and filter isolation, export symlink and sandbox configuration checks. The planted-login and mount checks in real Codex and systemd units, and the real review client's outside-file and command checks, were skipped. This environment has neither systemd user units nor the real clients.

CRITERION: AC-16 After the time limit, a stop of the service or a kill of the service, no process of the job is left. The service starts again after a reboot and continues the interrupted jobs; a job interrupted twice in the same step needs a person.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobInterrupted and TestServeRestarts, including continuation and escalation after a second interruption. TestJobUnitLifetimeLive skipped. I could not observe detached-child cleanup in real units or recovery after a reboot.

CRITERION: AC-17 At the configured share of the weekly allowance no new job starts, and the workers go on by themselves when there is room again. A job that ran out of allowance is continued and is not marked as failed.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeAllowance, TestServeAllowanceRunsOut and TestJobWaits. Workers waited at the configured share and when allowance could not be read, resumed when allowance returned, and finished a run interrupted by exhaustion without marking it failed.

CRITERION: AC-18 A result with a review finding or a failed check gets at most two fix rounds, each reviewed again. It is ready only when the delivered commit passed the checks and its review has no findings.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobReviews, TestCheckThatChangesFiles and TestAppServesInSteps. The tests counted checks and reviews on each round, withheld ready when failures or findings remained after two fixes, and required a check that changed a file to run again. TestAppServesInSteps checked the review exports and reran the check in a separate checkout of the delivered branch.

CRITERION: AC-19 Without a delivery setting nothing is pushed. With one, the branch is pushed or a pull request is opened. Nothing is ever merged, and no branch that the service did not make is changed or published.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestRepoDelivery, TestRepoLeavesOtherBranchesAlone, TestTree and TestPropose. They checked local and remote refs in temporary Git repositories, preserved pre-existing branches and checked the fake GitHub requests for pull request delivery without a merge.

CRITERION: AC-20 Without the pick setting only labelled issues are worked on. With it, and no job left, a worker takes at most one eligible issue at a time, and never one that is assigned, excluded, or written or last changed by somebody without write access.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServePicks, TestPickOnlyWithoutJobs, TestPickable, TestTakePicked and TestLabelDuringAPickedJob. They checked picking off, labelled work taking precedence, candidate exclusions, competing claims and a labelled request waiting for an active picked job.

CRITERION: AC-21 From a chat in Codex and in Claude Code, the owner can add a job, put it first, pause, resume and see the state of every job, also from a machine that is not a host.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestPaused and TestOrder. The runner denied `bun test tests/vh-adlc/check.test.ts --timeout 60000`; that check inspects the skill text, not client behavior. The live procedure needs both chat clients, GitHub and a separate machine without the service.

CRITERION: AC-22 Several workers on one host and on two hosts work at the same time, and no job is built twice. Workers go on building while the reviewer is unavailable, and the waiting results are reviewed when it is back.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeManyWorkersAndHosts and TestServeWithoutAReviewer. Three simulated workers across two services completed twelve issues with twelve starts. Builds continued during the review outage and the waiting results became ready after it cleared. The live two-host procedure could not run here.

CRITERION: AC-23 The review runs on the configured model of another family. Settings that would let the builder's family review are refused.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the settings, model matching and review client tests, including rejection of a different reported model. In `internal/jobs/review_clients.go`, `readCopilot` can carry a model name from an earlier message into a final verdict that has no model name, while `readClaude` chooses the model with the most output tokens rather than the author of the verdict. The tests do not distinguish either case from a verdict written by the configured model. I could not inspect a real review's usage record here.

CRITERION: AC-24 A job that is too large for one run is built in several, each starting fresh from the committed work of the one before, and is reviewed as a whole.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppServesInSteps, TestJobInSteps, TestJobEndsWithAPerson and TestRun. The tests checked clean Git state and the preceding commit at successive starts, the accumulated change in the review export, and the outcome at the step limit. The Codex protocol stand-in observed a new thread for each run.

CRITERION: AC-25 On the host, the Codex app lists every Codex run of a job by name in the section "Agent jobs", from its start until the job ends. When Codex refuses one of these calls, only that part of the display is missing. When it does not answer one, the rest can be missing too. The log says which call it was, and the job still finishes. A message typed in a chat is never taken as a job's answer.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestRun and TestRunDisplayFailures. The protocol stand-in exercised rejected and unanswered display calls and checked that the run still returned its answer. I could not inspect the section or send a separate turn during a job in the Codex app.

CRITERION: AC-26 `vh-adlc jobs status` gives the state, branch, models and review verdict of the newest job for each issue on the host and changes nothing. For the newest request of an issue it agrees with the labels on GitHub.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobStatus, TestReadStatus, TestStatusOfAService and TestAppServes. They checked the status fields, unchanged state files, transitions while waiting and the ready status against a fake GitHub queue. I could not compare status with live GitHub labels, including after a second host took a newer request.

CRITERION: AC-27 A compatible new version on the host is running after the current jobs end, without anyone doing something. An incompatible one is not taken, and `status` says what is needed. A new version that does not start healthy leaves the service on the old one.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the update, digest, restore and drain tests. They checked version selection, refusal reasons, restoration of the previous binary and completion of running jobs before switching. TestInstallLive skipped. I could not observe a real unit recovering from repeated startup failures or taking a real release.

CRITERION: AC-28 On a system without all three guarantees proven, `install` and `serve` refuse and no job starts.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppRefusesAnUnprovenHost and TestAppInstallRefuses. The stand-ins checked refusal before any GitHub request on an unsupported host or when a child survived the probe. Both `GOOS=darwin go build ./internal/jobs` and `GOOS=windows go build ./internal/jobs` succeeded. TestProveLive skipped, so the probe in a real Linux unit was not observed.

CRITERION: AC-29 A job is built by the default builder or by the listed one its label names. A builder that waits or failed its probe does not stop the jobs of another, and a harness that is not proven is refused in the settings.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestBuilderFor, TestServeTwoBuilders, TestParseSettingsRefuses and TestNoHarnessNamedElsewhere. The second builder completed its assigned job when the default builder could not work, and settings for unsupported builders were refused.

CRITERION: AC-30 In a public repository, an issue with any text or title from somebody without write access is never given to a model, whoever labels it. It gets a comment that asks for a new issue. In a private repository this holds with `writers_only`, and a job that waits when its repository becomes public is judged by the public rule.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the public repository integration test and the author, edit history and visibility checks. The outsider case started neither a build nor a review and got the new-issue comment. The runner denied the Bun skill check, and neither live chat client was available to verify that it drafted a linked replacement and waited for approval.

CRITERION: AC-31 When a job is ready or needs a person, none of its chats is left in the section "Agent jobs", also when the service was restarted during a run, and every transcript is in the archive. The exception is a chat that Codex refuses to archive: it stays visible, is tried again every hour, and changes nothing about the job.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestArchive, TestJobArchivesItsChats and TestServeArchivesChatsAfterARestart. The stand-ins checked retention on refusal, retry after restart, and a ready result despite a refused archive. TestCodexArchiveLive skipped. I could not inspect real transcripts or the Codex app section.

CRITERION: AC-32 After a job has ended and its issue is closed, the host keeps nothing of it but its branches, its archived transcripts, a worktree that Git refused to remove, and the job's folder while only that names such a worktree or a chat that is not archived yet. This also holds after a crash in any step. Nothing that may be the only copy of a result is removed.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestTidyFinishedJobs, TestServeTidies, TestAppClearsLeftovers and TestTreeKeepsLeftFiles. None interrupts `Service.start` in `internal/jobs/serve.go` after it removes the old job folder but before it saves the replacement. In that interval the IDs of unarchived chats inherited from the old job exist only in memory; the cleanup tests can pass even if a crash loses those IDs. I could not close a live GitHub issue and inspect the installed service's state directory.

### R-9

CRITERION: AC-12 Someone with write access labels an open issue and closes every chat. Later the issue has the ready label and a comment that names a local branch with the change, the check results and the review's outcome.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppServes and TestJob. They checked the ready label, local branch and result comment with stand-ins. I could not run the procedure against GitHub with an installed service.

CRITERION: AC-13 Priority jobs are taken first, then the lowest number. A job that fails, gets stuck or reaches its time limit gets the needs-person label and a comment with the reason, and its worker starts the next job without anyone doing something.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeOrderAndFailures, TestFinish and TestCodexCommand. The worker started 9, 3, 4 and 5 in order, recorded the failure on 3 and the injected timeout on 4, and finished 5. The finish test checked outcome labels and comments through the GitHub stand-in. The command test separately observed a sleeping command exceed its deadline and return a timeout.

CRITERION: AC-14 An issue that got the job label from somebody without write access, or was changed after it, is never given to a model. Comments never reach one. A label set while a job runs starts a new job afterwards. A label set again while a job is being taken replaces the older request.
VERDICT: untested
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the refusal, comment exclusion and relabel tests. TestTakeWhileLabelledInTheSameSecond checks refusal when the text changes but does not check whether the second label replaces the first. `newestRequest` still gives both labels the same request ID, and TestFinishWithANewRequest advances the clock before relabelling. The tests can pass without a distinct same-second request ever running. I could not read the real GitHub response here.

CRITERION: AC-15 Setup, checks, commands and code that a job wrote or changed cannot read the host's GitHub, SSH or cloud logins or those of the builder and the reviewer, in a file, in the environment or through Git, and cannot write outside their worktree and cache. The reviewing model cannot run commands or read outside its copy of the result.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the Git hook and filter isolation, export symlink and sandbox configuration checks. The live checks for planted logins and mounts in Codex and systemd, and for outside reads and commands by the real review client, skipped.

CRITERION: AC-16 After the time limit, a stop of the service or a kill of the service, no process of the job is left. The service starts again after a reboot and continues the interrupted jobs; a job interrupted twice in the same step needs a person.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobInterrupted and TestServeRestarts, including continuation and escalation after a second interruption. TestJobUnitLifetimeLive skipped. I could not observe detached child cleanup in real units or recovery after a reboot.

CRITERION: AC-17 At the configured share of the weekly allowance no new job starts, and the workers go on by themselves when there is room again. A job that ran out of allowance is continued and is not marked as failed.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeAllowance, TestServeAllowanceRunsOut and TestJobWaits. Workers waited at the configured share, resumed when room returned and finished a run interrupted by exhaustion without marking it failed.

CRITERION: AC-18 A result with a review finding or a failed check gets at most two fix rounds, each reviewed again. It is ready only when the delivered commit passed the checks and its review has no findings.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobReviews, TestCheckThatChangesFiles and TestAppServesInSteps. They counted checks and reviews on each round, withheld ready when failures or findings remained after two fixes, and required a check that changed a file to run again. The integration test also ran the check in a separate checkout of the delivered branch.

CRITERION: AC-19 Without a delivery setting nothing is pushed. With one, the branch is pushed or a pull request is opened. Nothing is ever merged, and no branch that the service did not make is changed or published.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestRepoDelivery, TestRepoLeavesOtherBranchesAlone, TestTree and TestPropose. They checked local and remote refs in temporary Git repositories, preserved pre-existing branches and checked the GitHub stand-in's requests for pull request delivery without a merge.

CRITERION: AC-20 Without the pick setting only labelled issues are worked on. With it, and no job left, a worker takes at most one eligible issue at a time, and never one that is assigned, excluded, or written or last changed by somebody without write access.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServePicks, TestPickOnlyWithoutJobs, TestPickable, TestTakePicked and TestLabelDuringAPickedJob. They checked picking off, labelled work taking precedence, candidate exclusions, competing claims and a labelled request waiting for an active picked job.

CRITERION: AC-21 From a chat in Codex and in Claude Code, the owner can add a job, put it first, pause, resume and see the state of every job, also from a machine that is not a host.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestPaused and TestOrder. The runner denied `bun test tests/vh-adlc/check.test.ts --timeout 60000`; that check reads the skill text rather than exercising the clients. I could not run the GitHub procedure from either chat client on a machine without the service.

CRITERION: AC-22 Several workers on one host and on two hosts work at the same time, and no job is built twice. Workers go on building while the reviewer is unavailable, and the waiting results are reviewed when it is back.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestServeManyWorkersAndHosts and TestServeWithoutAReviewer. Three workers across two simulated hosts completed twelve issues with twelve starts. Builds continued during a review outage and the waiting results became ready when review returned. I could not repeat the procedure across two real hosts.

CRITERION: AC-23 The review runs on the configured model of another family. Settings that would let the builder's family review are refused.
VERDICT: not verified
EVIDENCE: The jobs suite and focused rerun passed TestParseSettingsReviewModel, TestSameModel, TestReviewErrors, TestReviewWithCopilot and TestReviewWithClaude. Copilot's final answer could no longer inherit the model name of a different message, and Claude's answer was attributed to the top-level structured output event rather than the usage totals. I could not observe the configured model in a real client's usage record.

CRITERION: AC-24 A job that is too large for one run is built in several, each starting fresh from the committed work of the one before, and is reviewed as a whole.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppServesInSteps, TestJobInSteps, TestJobEndsWithAPerson and TestRun. The tests checked the prior commit and clean Git state at successive starts, the accumulated change in the review export and escalation at the step limit. The Codex protocol stand-in checked new thread creation.

CRITERION: AC-25 On the host, the Codex app lists every Codex run of a job by name in the section "Agent jobs", from its start until the job ends. When Codex refuses one of these calls, only that part of the display is missing. When it does not answer one, the rest can be missing too. The log says which call it was, and the job still finishes. A message typed in a chat is never taken as a job's answer.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestRun and TestRunDisplayFailures. The protocol stand-in checked rejected and unanswered display calls, the log entries and the returned answer. I could not inspect the section or send a separate turn during a job in the Codex app.

CRITERION: AC-26 `vh-adlc jobs status` gives the state, branch, models and review verdict of the newest job for each issue on the host and changes nothing. For the newest request of an issue it agrees with the labels on GitHub.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestJobStatus, TestReadStatus, TestStatusOfAService and TestAppServes. They checked status fields, unchanged state files, transitions through waiting and ready, and the ready label in a stand-in queue. I could not compare status to live GitHub labels during a job or after a newer claim on another host.

CRITERION: AC-27 A compatible new version on the host is running after the current jobs end, without anyone doing something. An incompatible one is not taken, and `status` says what is needed. A new version that does not start healthy leaves the service on the old one.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestUpdate, TestUpdateNeverRunsAnotherBinary, TestRestore and TestServeDrains. They checked version selection, refusal reasons, restoration and completion of current jobs before switching. TestInstallLive skipped. I could not observe an installed unit recover from a failed start or take a real release.

CRITERION: AC-28 On a system without all three guarantees proven, `install` and `serve` refuse and no job starts.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestAppRefusesAnUnprovenHost and TestAppInstallRefuses. The stand-ins checked refusal before GitHub access for an unsupported system or a surviving child. `GOOS=darwin go build ./internal/jobs` and `GOOS=windows go build ./internal/jobs` passed. TestProveLive skipped, so I did not observe the probe in a real unit.

CRITERION: AC-29 A job is built by the default builder or by the listed one its label names. A builder that waits or failed its probe does not stop the jobs of another, and a harness that is not proven is refused in the settings.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestBuilderFor, TestServeTwoBuilders, TestParseSettingsRefuses and TestNoHarnessNamedElsewhere. They checked default and label selection, the second builder completing work when the default could not, and refusal of settings for unsupported builders.

CRITERION: AC-30 In a public repository, an issue with any text or title from somebody without write access is never given to a model, whoever labels it. It gets a comment that asks for a new issue. In a private repository this holds with `writers_only`, and a job that waits when its repository becomes public is judged by the public rule.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed the public repository, edit history and visibility tests. The outsider case started neither a build nor a review and got the new-issue comment. The runner denied the Bun checker, and I could not verify in either live chat client that it drafted a linked replacement and waited for approval.

CRITERION: AC-31 When a job is ready or needs a person, none of its chats is left in the section "Agent jobs", also when the service was restarted during a run, and every transcript is in the archive. The exception is a chat that Codex refuses to archive: it stays visible, is tried again every hour, and changes nothing about the job.
VERDICT: not verified
EVIDENCE: `go test -count=1 -v ./internal/jobs` passed TestArchive, TestJobArchivesItsChats and TestServeArchivesChatsAfterARestart. The stand-ins checked retry after restart and that a refused archive did not change the job outcome. TestCodexArchiveLive skipped, and I could not inspect the real archive or app section.

CRITERION: AC-32 After a job has ended and its issue is closed, the host keeps nothing of it but its branches, its archived transcripts, a worktree that Git refused to remove, and the job's folder while only that names such a worktree or a chat that is not archived yet. This also holds after a crash in any step. Nothing that may be the only copy of a result is removed.
VERDICT: untested
EVIDENCE: The jobs suite and focused rerun passed the cleanup and cut-off tests. TestStartCutOffKeepsTheChats covers interrupted folder clearing and a successful replacement claim. It does not cover a replacement claim that loses to another worker: `Service.take` in `internal/jobs/serve.go` removes the folder on `!got.OK` even when it is the only record of inherited unarchived chats. The tests can pass while that record is lost. I could not close a real GitHub issue and inspect the installed service's state directory.

## Sources

- [Issue #320](https://github.com/michielvha/vh-adlc/issues/320): the outcome this feature is for, work from an issue without an open chat.
- [Issue #443](https://github.com/michielvha/vh-adlc/issues/443): a stopped controller leaves its Codex process running on Linux.
- [Codex permissions](https://developers.openai.com/codex/permissions.md): permission profiles, deny by default outside the named paths, and that they do not combine with `--sandbox`.
- [Codex app-server](https://developers.openai.com/codex/app-server.md): `account/rateLimits/read`, thread names and sections, and the sources a thread list shows by default.
- [Codex non-interactive mode](https://developers.openai.com/codex/noninteractive.md): `codex exec`, the simpler way to run that was not chosen.
- [Codex automations](https://developers.openai.com/codex/app/automations.md): scheduled tasks need the app running when they use local files.
- [Copilot CLI programmatic reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-programmatic-reference): running the client without a prompt. The tool, usage record and instruction flags come from `copilot --help`, version 1.0.129.
- [Agent jobs: systems and harnesses](../research/agent-job-systems-and-harnesses.md): the pages read for the later steps, each with its claim.
- [Codex approvals and security](https://developers.openai.com/codex/agent-approvals-security.md): `.codex` is read-only for sandboxed commands in a writable root.
- [Codex app-server](https://developers.openai.com/codex/app-server.md): `thread/archive` moves the transcript to the archive and takes the thread off the list.
- Owner decision of 2026-12-27, relayed by the orchestrating session, for AC-31: "finished chats should be archived if they are done its done okey we always have the transcript for the agent to parse when needed".
- Owner decision of 2026-12-27, relayed by the orchestrating session, for AC-32: cleaning up is "a part of the flow", "prevent the mess instead of cleaning it up each time".
- Owner decisions of 2026-12-27, relayed by the orchestrating session: another model family reviews, at most two fix rounds, several workers and hosts, features in steps, a chat in Codex that only manages the list, runs that show as chats in the Codex app, no merge setting yet, a status that a dashboard can read, automatic compatible updates, Linux first with WSL2 as the first Windows step, and an interface for other harnesses with Codex as the first.
