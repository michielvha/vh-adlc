---
status: draft
status_description: "Being specified; reviews R-1 and R-2 are applied, most of the cache part is new and unreviewed, and three questions wait for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/531
goal: "`vh-adlc clean` runs by itself on a Linux host: it frees old folders and the package and build caches of the common languages, and status says what went and what still holds room."
covers:
  - cmd/vh-adlc/
  - internal/clean/
  - internal/report/codes.go
  - schema/vh-adlc.schema.json
  - plugins/vh-adlc/scripts/items/auto-clean.ts
  - plugins/vh-adlc/scripts/items/hook.ts
  - plugins/vh-adlc/scripts/items/host.ts
  - plugins/vh-adlc/scripts/items/start.ts
  - plugins/vh-adlc/scripts/items/adopt.ts
  - plugins/vh-adlc/scripts/items/finish.ts
  - plugins/vh-adlc/scripts/items/status.ts
  - plugins/vh-adlc/scripts/items/cli.ts
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/clean.md
  - plugins/vh-adlc/references/items.md
  - plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/concepts/authority.md
  - docs/get-started/installation.md
  - docs/user-guides/configuring-a-repository.md
  - docs/user-guides/workflows.md
  - docs/reference/cli.md
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/items/
---

# Plan: Automatic cleanup

`vh-adlc clean` also cleans the caches of common languages, and the hooks that already end finished work now run it. `status` shows what went, what
is left and which processes keep finished work in place.

## Context

### Owner summary

`vh-adlc clean` now runs by itself. It is the same command you have, not a second cleaner. The plugin's hooks start it in the background on Linux when a
chat starts or ends a turn, and no chat waits for it.

It also learns to clean the caches of the languages you use. Where a tool has its own safe cleanup command, vh-adlc runs that one.

| | What |
| --- | --- |
| Goes by itself | Old, unused folders that a project lists. Unused entries of uv, pnpm and Bun, once a week. Entries of the Go build cache that nobody used for a day, every day |
| Goes only when the disk is nearly full | The whole download cache of npm, pip and Yarn 1. They have no command for only the old part |
| Cleans itself already | Rust (Cargo), Gradle, ccache, sccache, PHP (Composer) |
| Stays, and `status` shows its size | Maven, NuGet, Poetry, newer Yarn, Go modules, Swift, Ruby, and folders that no rule names |
| Goes with its worktree, as today | `node_modules`, `target`, `.venv`, `build` and other build output |

The cost is time: what went is downloaded or built again when a project needs it. In one project the Go cache grew by 30 to 84 GB per machine per
day, so a day's worth stays on disk. The guide gets a Go setting that slows this growth.

You need no settings file. `~/.config/vh-adlc/caches.yaml` on a machine can switch a cache off.

Two things stay as they are. Docker images, and folders beside a repository, go only when you ask or not at all. Programs that finished work
left running are now named in `status` with their age and memory, but not stopped: one that waits for something looks the same as a forgotten one.

The main risk is something old that is still wanted, and nobody looks first. For caches that means a new download. For a folder it means the
content is lost, as it can be today.

Three decisions are yours, under Open Questions. This needs [host limits](https://github.com/michielvha/vh-adlc/pull/536) first. Nothing is built. Two reviews are applied, but
no reviewer has read the cache part.

### Background

**Harm.** A full disk stops every session on a host until somebody notices and cleans up. [Host cleanup](host-cleanup.md) records one
such stop, and the room fills again every day.

**The simplest alternative** is a daily `cron` line on each host with `vh-adlc clean` and the commands of each tool. It needs no code. Somebody has to write and
keep it on every host, it does not know when a tool is busy or a disk nearly full, and its result is not in `status`. The hooks are already on each host that
runs chats, and already start background work.

**What fills a disk**, in one project that measured it on 2027-01-02:

| What | How much |
| --- | --- |
| Go build cache | 30 to 84 GB per host per day |
| Worktrees with their own `node_modules` | About 1 GB each, more than 130 per host |
| Unused Docker images | Third |
| Temporary folders | 1,466 folders, 27.7 GB, mostly in a few large ones |

Of those 1,466 folders, about half came from the project's own scripts and lacked a rule. 317 were plain `tmp.*` folders, about 50 were Go
test folders, and agents had made up the names of the others. So the present rules alone would have removed next to nothing.

| What exists | Where |
| --- | --- |
| The hooks start `finish --ready` in the background, one at a time for each checkout, and log it | `plugins/vh-adlc/scripts/items/hook.ts`, `background()` |
| `clean` checks owner, age and use of each entry, and removes through `os.OpenRoot` | `internal/clean/files.go`, `decide()` and `applyFiles()` |
| `clean` runs on Linux only | `internal/clean/clean.go:203-205` |
| An agent may run `clean` when you ask or when the session is blocked on space | `plugins/vh-adlc/references/authority.md`, row "Run `vh-adlc clean`" |
| `finish` keeps a worktree that a process works in, and prints only the process numbers | `plugins/vh-adlc/scripts/items/finish.ts:217` |
| `finish` removes nothing of an item when anything keeps it, so its `node_modules` stay too | `plugins/vh-adlc/scripts/items/finish.ts`, `examine()` and `finish()` |

## Scope

In:

- the caches in the table under Design, through `vh-adlc clean --caches`;
- `clean` and `clean --caches` from the existing hooks;
- their results in `status`, with the size of every cache found and of what no rule matched;
- names, age and memory of the processes that hold finished work.

Out:

- `--compose`, `--kind`, `--siblings` and `--older-than` in the automatic run, and any rule for Docker images.
- A rule for `tmp.*` or other folders that no project can name. A temporary folder for each session, set by the
  hook at its start, is the better answer. It needs its own issue, because it is not known whether sub-agents get it, and
  no way was found for Codex.
- Removing build output from a worktree that `finish` keeps. What keeps it may be using it.
- macOS, see Q3.
- Stopping any process, see Q2.
- A service or timer of its own. The hooks cover Claude Code and Codex; other clients have no hooks from the plugin.

## Design

Host limits lands first, because the script uses its `capacity.sh --no-load`.

### The caches

Read from each tool's own documentation or source on 2027-01-02. Places are the defaults on Linux.

**Cleaned by `vh-adlc clean --caches`**

| Cache | Where | How | When | What makes it safe | Cost |
| --- | --- | --- | --- | --- | --- |
| uv | `~/.cache/uv` | `uv cache prune` | Weekly, or disk low | uv takes a lock and waits for other uv commands. Its page calls this "safe to run periodically" | Environments that uv keeps centrally are made again |
| pnpm | `~/.local/share/pnpm/store` | `pnpm store prune` | Weekly, or disk low. Where pnpm does not link, only when the disk is low | Its page says it has "no side effects on your projects". It can remove files that a running install just stored, so no pnpm may run | What no project uses is downloaded again |
| Bun | `~/.bun/install/cache` | `bun pm cache prune --max-age 30` | Weekly, or disk low | The age counts from the last install that used the package, where the file system keeps access times, and else from the download. Folders that a project names are ignored. No Bun install may run | Downloaded again |
| Go build cache | `~/.cache/go-build` | Our own rule, below | Daily | The rule follows what Go's source promises | Built again |
| npm | `~/.npm/_cacache` | `npm cache clean --force` | Only when the disk is low | It removes only that folder. `node_modules` holds copies. No npm may run | Everything is downloaded again |
| pip | `~/.cache/pip` | `pip cache purge` | Only when the disk is low | Installed packages are copies. No pip may run | Everything is downloaded again, and packages without a ready build are built again |
| Yarn 1 | `yarn cache dir` | `yarn cache clean` | Only when the disk is low | `node_modules` holds copies. No Yarn may run | Everything is downloaded again |

A trial on macOS with npm 11.20, Yarn 1.22 and pip 26.2 installed one package, cleared the cache, used the package and installed it again. All of that worked, and no
installed file was a link into the cache.

**Left alone, because the tool cleans up by itself**

| Cache | Its own rule |
| --- | --- |
| Cargo, from 1.88 | Once a day while it builds: after 1 month for what it can make again, 3 months for downloads |
| Gradle | Every 24 hours: after 7 days for what it made, 30 days for downloads |
| ccache | A limit of 5 GiB; the least recently used goes first |
| sccache | A limit of 10 GB |
| Composer | At about one in 50 installs: after 6 months, and above 300 MiB |

**No rule in this version**

| Cache | Why |
| --- | --- |
| Maven | Its command works for one project, and the folder also holds what `mvn install` made on this host, which cannot be downloaded again |
| NuGet | Only everything at once, and restored projects read straight from the folder |
| Poetry | No command by age, and its virtual environments are in the same folder by default |
| Yarn 2 and newer | Only everything at once, and a Plug'n'Play project can run from the folder |
| Go modules | Only everything at once, and builds read straight from it |
| Swift packages | Only everything at once |
| Ruby gems | `gem cleanup` uninstalls gems. Bundler's own page could not be read |

Build output inside a worktree belongs to no table: `node_modules`, `target`, `.venv`, `build` and their like go with the worktree, in every language.

### How a cache is cleaned

`vh-adlc clean --caches` works for the user and host, and reads no repository. It looks for each tool of the first table on the `PATH`, asks it for the place of its cache, and cleans what is due.

- It starts each tool in the home folder, so no project's settings choose the cache. It skips a `PATH` entry that is relative, in a `node_modules` folder or
  in a checkout with a work item.
- It lets no tool download another version of itself (`COREPACK_ENABLE_NETWORK=0`), and waits at most 10 seconds for uv's lock.
- "Disk low" means that the file system of that cache has less room than the minimum of host limits. The binary measures this itself. So
  neither an agent nor a full `/tmp` elsewhere can cause a full clear.
- A weekly cache is cleaned at most once a week, or once a day while the disk is low. The times are kept in the state folder of the binary.
- "No pnpm may run" means: no process of this user has the tool's name among the first words of its command line. `npm run`, `start` and `test`, and the same words
  for pnpm and Yarn, do not count, because they install nothing. For Bun only its install commands count, since the hooks run on Bun themselves. A tool that runs gives the
  reason `busy`, and its cache stays until the next time.
- pnpm links when at least one file in the first 16 folders of its store has a second link. Where it copies or clones, its prune takes every stored file, so that
  store is only cleaned when the disk is low.
- A tool gets ten minutes. A failure, or an answer that is not understood, leaves that cache and goes on with the next.
- `--dry-run` lists every cache found, with its place, size, rule and whether it is due. It starts no cleanup.

A tool that does not run through the hooks' `PATH` is not found. Its cache is then listed by its default place, with the reason `no-tool`.

### The Go build cache

Go has no command that removes by age. Its own trim takes entries that were not used for five days, and looks once a day.

Go's source says how far a trim may go: it must not remove an output that another process used recently, and "as a rule of thumb, don't trim things used in the last day"
(`src/cmd/go/internal/cache/cache.go`, comment on `Close`, Go 1.27.5). Go renews the time of an entry at most once an hour. It does not renew an existing output that a build stores
again. So:

- The age is 24 hours by default and never less. One hour is added to it, as Go does.
- The place is what `go env GOCACHE` names. It must belong to the user, be no link, and hold Go's `trim.txt`.
- Everything goes through `os.OpenRoot`. A subfolder or entry that is a link, a mount or another user's stays.
- Only names that Go makes count: 64 hexadecimal digits with `-a` or `-d`, in the subfolder named after the first two.
- An output (`-d`) stays while an index entry (`-a`) that stays names it.
- `trim.txt`, the fuzz cache and anything else stay.

Two simpler ways were compared. `go clean -cache` removes folder by folder, so a build that starts meanwhile can fail, and a host with many sessions may never have a
moment without Go. Waiting for Go's own five days keeps up to five times as much.

The guide also names `go env -w GOFLAGS=-trimpath`. Without it, the folder of a package is part of its key in the cache, so each worktree builds its own copy
(`work/exec.go`, `buildActionID`). In a toy module, a second worktree added 7 files (436 KB) without it and 2 files (16 KB) with it. It changes the paths in stack traces, and can break a test that finds files
through `runtime.Caller`, so it stays advice.

### Settings for a host

`~/.config/vh-adlc/caches.yaml` is needed only to change something:

```yaml
go: 48h
uv: off
```

Each name of the first table takes `off`. `go` also takes an age from 24 hours. Anything else gives `caches-invalid`, and no cache is cleaned.

The file is on the host and not in the repository, because a cache belongs to the user and not to one project. It is not in `host.yaml`, because an older binary refuses a field it does not know.

### When it runs

The hooks for the start of a chat and the end of a turn start one background script, `auto-clean.ts`, when the host runs Linux,
no other automatic cleanup runs there, and the last look was more than an hour ago. The hook itself reads
one small file for that. The chat may be in any repository, because a full disk holds up every chat on the host.

The script looks for checkouts that count:

- `start` or `adopt` noted the checkout, and the note stays when the item ends. An item from before this version counts too, unless it ends with its chat,
  since those are the ones that the hook records by itself.
- The checkout is still there, and its default branch, as last fetched, has `.vh-adlc/items.yaml`.

So opening a chat in a repository somebody else wrote starts nothing.

When at least one checkout counts, it runs `clean --caches`. For each one that also has `.vh-adlc/cleanup.yaml` on the default branch, it runs the plain `clean` when the last run was
a day ago, or an hour ago while `capacity.sh --no-load` reports too little room for `/tmp` or the checkout.

### What a run does

1. It gets the binary from `scripts/ensure-vh-adlc.sh --offline`, which accepts only one that matches the plugin's lock file. It downloads nothing.
2. For a checkout it runs `clean --dry-run`, and goes on only after exit code 0 and a valid report with the result `answered`. Then it runs `clean`.
3. It writes the time, the count, the room freed, the sizes of the caches and the unmatched count and size to the state folder. Names of folders are not kept.

A failure is written down with one code: the finding that made the run fail or, without one, `no-binary`, `timeout`, `unreadable` or `exit-<number>`. Notes such as `engine-absent` are never that
code. Nothing of this reaches the chat.

### What becomes automatic

| Action | After this change |
| --- | --- |
| Plain `clean` and `clean --caches` by the hooks, under the conditions above | Automatic |
| Plain `clean` and `clean --caches` by an agent | You asked, or the session is blocked on space |
| `--siblings` | As today: you asked for cleanup |
| `--compose`, `--kind` | As today: you asked for that option |
| Stopping a process, removing anything by hand | As today: never under this rule |

The `clean` row of the authority table gets the first two lines. Until now `clean` removed only what a project's file or its built-in Go rules name. The caches are a new promise, which Q1 asks for.

To switch it off: `off` for a cache on that host, no `.vh-adlc/cleanup.yaml` for the folders of a repository, or no hooks for everything.

### What status shows

```text
Cleaned (2)
  build-1  today 14:10: 31.2 GiB; in 30 days 412 GiB. No rule matched 64 things in /tmp, 2.1 GiB
           caches: go 38 GiB, npm 6.1 GiB (busy), maven 4.0 GiB (no rule)
  build-2  failed yesterday 09:02: no-binary -> bash <plugin directory>/scripts/ensure-vh-adlc.sh
```

A failed last run makes the result `left`, because somebody has to look, and names the next command. `busy`, `no-tool` and a successful run change nothing in the
result. Sizes are measured at most once a day. macOS hosts say `cleanup runs on Linux only`.

### Processes that hold finished work

`finish` and `status` already list what keeps a finished item. They print `in use by process 4711`. They will print:

```text
in use by node (process 4711, up 3-02:10:44, 410 MB, CPU 00:00:12)
```

The fields come from `ps -o pid=,etime=,rss=,time=,comm=`, which Linux and macOS both have. Of `comm`, only the part after the last `/` is shown. The command
line is not shown, because it can hold a secret. The check for which processes count does not change.

### What "left behind" would mean

This is for a later version that may stop processes. All of these would have to hold, and a condition that cannot be read
counts as not met:

1. The item is proven merged. An item that ended by somebody's word does not count.
2. All chats of the item have ended, and no other live chat works in the worktree.
3. The process belongs to the same user, and its working folder is in the worktree. A path on its command line is not enough.
4. Its environment names one of the item's chats, so a chat started it.
5. Its parent is gone, so it now belongs to process 1. Neither it nor any process below it has a terminal.
6. Every process below it meets 3 and 4 as well.
7. Two looks at least a day apart find the same processes with the same start times and the same CPU time.

This leaves out system services, a `tmux` server with open windows, editors, and a shell loop that sleeps and looks again, because its `sleep` is a new process each time. It does
not leave out one program that waits silently for an answer, such as a script waiting for a release. That one meets
all seven. On macOS it is also not known whether condition 4 can be read. So this version names processes and stops none.

## Acceptance Criteria

- [ ] AC-01: On Linux, a chat's start or end of turn in any repository starts the cleanup for every checkout that counts and was not cleaned
  for a day, and for the caches that are due. A matching, old, unused folder is gone afterwards without any request.
- [ ] AC-02: Folders are cleaned at most once a day, or once an hour while the disk check is blocked. A busy processor does not count as blocked.
- [ ] AC-03: A checkout counts after `start` or `adopt`, also when the item has ended, and when an item from before this version names it. An item that the hook recorded by itself does
  not make it count. Nothing runs without one that counts, and nothing on macOS.
- [ ] AC-04: The automatic run never passes `--compose`, `--kind`, `--siblings` or `--older-than`. Entries that need an option, are too young or are in use stay.
- [ ] AC-05: `clean` is applied only after a dry run with exit code 0, a valid report and the result `answered`. In every other case nothing is removed, and the code
  that `status` shows is that of the failure and not of a note.
- [ ] AC-06: The hook does not wait for the cleanup and prints nothing about it, also when the binary is missing, hangs or fails. Two
  chats that start together give one run.
- [ ] AC-07: `status --hosts` shows for each host the last run, the room freed in the last 30 days, what no rule matched, and the size of every cache found with the reason why it was not cleaned.
  A failure shows its code and next command and gives `left`. Everything else leaves the result as it was.
- [ ] AC-08: `finish` and `status` name each process that holds a finished item by program, number, age, memory and CPU time, on Linux and macOS, and never
  show its arguments. No process is stopped.
- [ ] AC-09: Only a binary that matches the plugin's lock file runs, and nothing is downloaded. Without one, `status` shows `no-binary`.
- [ ] AC-10: Each cache of the first table is cleaned with the command, at the times and under the conditions in its row. While its tool runs, it stays. No command runs for a cache
  of the other two tables.
- [ ] AC-11: npm, pip, Yarn 1 and a pnpm store without links are cleaned only when their own file system is low on room, whoever runs the command.
- [ ] AC-12: No repository decides which tool runs or which folder is cleaned.
- [ ] AC-13: From the Go build cache go only entries older than the age plus one hour that meet every rule under Design. A build that runs meanwhile, and the next one, pass.
- [ ] AC-14: `caches.yaml` switches a cache off and raises the age for Go. A wrong file cleans no cache and says why. Without the file the defaults hold.
- [ ] AC-15: The authority table and its page for readers, the clean and items references, the clean skill, and the installation, command, operations and workflow
  pages say what is automatic and what needs a request. The guide has the table of caches, `caches.yaml` and `-trimpath` with its cost. The compatibility page says what an update turns on,
  how to switch it off, and that Codex asks to trust the hooks again.

## Test Plan

Tests of the script use a state folder, repositories with a local remote, a platform that the test passes in, and a stand-in for the binary that records its arguments. Tests of the
binary use stand-ins for the tools that record their command, folder and environment, and a file system size that the test passes in. Times are set in the saved files, so no test waits.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/items/auto-clean.test.ts`, for both hooks, from a chat in an unrelated repository without items, with two checkouts that are both cleaned. By hand on one Linux host: a real folder that matches a rule goes after a chat starts; the transcript and the `status` output are kept |
| AC-02 | The same file: 23 and 25 hours after a run; 59 and 61 minutes after one with a blocked disk; a high load with enough room gives no run |
| AC-03 | The same file: an item that started and finished before the first look; an older record that ends by a merge; a client's own worktree of a repository with both files gives no call; one case for each missing condition |
| AC-04 | The same file: the exact arguments of every call. The binary's own tests already cover young, used and flagged entries |
| AC-05 | The same file: dry runs that answer `fail` behind an `engine-absent` note, `error`, `answered` with exit code 1 and no finding, broken JSON and nothing in time. Each is the only call for that checkout, and each code is saved |
| AC-06 | `tests/vh-adlc/items/hooks.test.ts`, with Linux passed in: the hook ends with empty output while the stand-in still waits, when it is missing and when it fails; two hooks at once give one call |
| AC-07 | `tests/vh-adlc/items/status.test.ts`: the totals leave out a run of 31 days ago; the unmatched count and size; a `busy` cache and one without a rule; a successful run keeps `clean`; a failed one gives `left` with its command; a macOS host |
| AC-08 | `tests/vh-adlc/items/finish.test.ts`, on Linux and macOS: a real process started in the worktree with a secret-looking argument. The text has all five fields and not the argument or the program's folder, and the process still runs |
| AC-09 | `auto-clean.test.ts`: another `vh-adlc` first on `PATH` and an empty cache. It is not started, no download is tried, and the code is saved |
| AC-10 | `internal/clean`: for each row the exact command; six and eight days after a run; a low disk a day and an hour after a run; a real process with the tool's name, `npm run dev`, and the hook's own Bun; a tool that fails, one that hangs, and a cache of each other table. By hand on one Linux host with the real uv, pnpm, Bun, npm, pip and Yarn 1: install, clean, use the installed project, install again |
| AC-11 | `internal/clean`: each of the four with enough room and too little, through the command line. A `/tmp` that is full elsewhere changes nothing. The minimum is the same as that of `capacity.sh` for the sizes in its table |
| AC-12 | `internal/clean`, run from a repository with an `.npmrc`, `pnpm-workspace.yaml`, `bunfig.toml`, `uv.toml` and `package.json` that name another cache or version, and with its `node_modules/.bin` and root first on `PATH`: every tool starts in the home folder, and the repository's own stand-ins never start |
| AC-13 | `internal/clean`, with a made-up cache: entries just under and over 25 hours; a new index entry that names an old output; an output that is a folder; a link as subfolder and as entry; wrong names with `-a` and `-d`; the fuzz folder; a cache without `trim.txt`. By hand on one Linux host: a build that runs during the cleanup, and the next build, with the time of both noted |
| AC-14 | `internal/clean`: no file, `off` for each name, `go: 48h`, `go: 23h`, an unknown name, an age for uv, broken YAML |
| AC-15 | The implementation reviewer reads the pages against the criterion |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May this be on without a setting, for the caches too?

**Recommendation:** A. You asked for a cleanup nobody has to ask for. Until now `clean` promised to remove only what a project's file or its Go rules name, and the caches of a host are named nowhere.

| Option | You get | It costs |
| --- | --- | --- |
| **A. On for every Linux host with work items, folders and caches** | It works after the update, and `caches.yaml` can switch a cache off | vh-adlc cleans things that no project listed, also for other users of the plugin. Some downloads and builds happen again |
| **B. Folders on, caches only after a line in `caches.yaml`** | No surprise in a cache | You write that file on every host |
| **C. Everything off until a setting turns it on** | Each host and project chooses | You add settings everywhere |

**Why this is yours:** it lets the plugin delete things without a request, and widens what it may delete, for everybody who uses it.

### Q2: Is naming forgotten programs enough for now?

**Recommendation:** A. The names and ages show how often it happens, and which programs they are.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Name them and stop nothing** | No live work can be stopped by mistake | Somebody still has to stop them |
| **B. Stop what meets all seven conditions, on Linux** | Worktrees and memory come free by themselves | A program that waits silently for an answer can be stopped, and this part needs much more testing |

**Why this is yours:** you asked for cleanup without asking, and only you can accept that live work is stopped now and then.

### Q3: Can the Mac wait?

**Recommendation:** A. The binary needs its own way on macOS to see which files are in use, which is a separate piece of work.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Linux first** | The automatic cleanup sooner | Leftovers on a Mac stay until you remove them |
| **B. macOS in the same version** | All your machines | A later delivery, and new checks for files in use |

**Why this is yours:** you know on which machines the leftovers hurt.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2027-01-02 | R-1 | spec | `d0182968d5714f75485ee93ebb64545a07d846af` | gemini-4-neon-high | procedural | Seven should-fix findings and one nit. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. The reply names no model; the dispatching session took the ID from the event log. One private temporary path is shortened to `/var/folders/<user>/` |
| 2027-01-02 | R-2 | spec | `c341d2ada814a98caa6d480d31774398a687ffc4` | gemini-4-neon-high | procedural | Five should-fix findings. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. One home directory path is written as `~` |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (When it runs), Acceptance Criteria (AC-03)
EVIDENCE: Design (lines 112-119) states that a checkout counts when a work item on this host names it (or an earlier automatic run cleaned it), it exists, and its fetched default branch has `.vh-adlc/items.yaml` and `.vh-adlc/cleanup.yaml`, and concludes: "So opening a chat in a repository somebody else wrote never starts its cleanup rules. Somebody must first have started work there on this host." That claim is false for chats opened in a linked worktree (such as Codex desktop worktrees or `claude --worktree`): `plugins/vh-adlc/scripts/items/hook.ts:88-116` (`enter`) checks only `git cat-file -e refs/remotes/origin/HEAD:.vh-adlc/items.yaml` (line 101) and automatically writes an `ends: "chat"` work item record (line 114) on `SessionStart`. A cloned third-party repository with both files on its default branch therefore satisfies all three conditions on the first chat in a linked worktree and executes its `tmp:` globs against the user's shared `/tmp`, where any 4-character prefix glob can delete unrelated user files past one hour old and not currently open.
PROPOSAL: Do not let auto-registered `ends: "chat"` items from `hook.ts` (`enter`) enroll a repository in automatic host cleanup; require a checkout to have been registered explicitly (for example by `start` or `adopt`, or an explicit host-local opt-in) before running its `.vh-adlc/cleanup.yaml` rules automatically, and add a negative test for a client-created linked worktree of an untrusted repository in AC-03 and the Test Plan.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (When it runs), Acceptance Criteria (AC-02)
EVIDENCE: Owner summary (line 65) states that `docs/specs/host-limits.md` "can ship first", implying this feature can also ship before it. Design (line 122), however, depends directly on `capacity.sh --no-load` to check disk room for `/tmp` and the checkout. In the current tree (`plugins/vh-adlc/scripts/host/capacity.sh:25-42`), `capacity.sh` accepts no flags and treats every argument as a path, so `capacity.sh --no-load <checkout> /tmp` prints `blocked --no-load: path does not exist` and exits 1 every time. Implemented before `host-limits.md`, `auto-clean.ts` treats every host as low on disk and runs cleanup every hour instead of once a day, making AC-02 fail on a correct build.
PROPOSAL: State in Owner summary and Design that `docs/specs/host-limits.md` (specifically `capacity.sh --no-load`) must land before this feature, or bring `--no-load` into scope here if this feature must be able to ship independently.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (What it does), Acceptance Criteria, Test Plan
EVIDENCE: Design (lines 126-127) promises: "It gets the binary from `scripts/ensure-vh-adlc.sh`, which checks it against the plugin's lock file. It never uses an unchecked one from `PATH`." None of AC-01 through AC-09 checks this boundary, and the Test Plan injects a stand-in binary directly; a wrong build that calls `vh-adlc` directly from `PATH` (as `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:11` does) passes every criterion and test. In addition, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:113-161` without `--offline` downloads from GitHub and calls `mktemp -d "${TMPDIR:-/tmp}/vh-adlc-ensure.XXXXXX"` (line 116) whenever the locked version is not cached (for example right after a plugin update bumps `vh-adlc.lock.json`). When `/tmp` is already full (the low-space failure mode this feature targets) or the host is offline, that download fails, and Design never specifies whether `auto-clean.ts` passes `--offline` or what failure code `status` records when `ensure-vh-adlc.sh` fails.
PROPOSAL: Add an acceptance criterion and test verifying `auto-clean.ts` resolves the binary via `scripts/ensure-vh-adlc.sh` and rejects an unverified `vh-adlc` on `PATH`. Decide in Design whether `auto-clean.ts` passes `--offline` or permits background downloads (documenting any background download in `docs/get-started/installation.md`), and specify the `status` failure code when the installer fails.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (What it does, What status shows), Acceptance Criteria (AC-05, AC-07), Test Plan (AC-05)
EVIDENCE: `internal/clean/clean.go:89-91, 184-195` returns four results: `answered` (exit 0), `pass` (exit 0), `fail` (exit 1, failing finding) and `error` (exit 4, refusals such as `pid-namespace`, `running-as-root`, `git-too-old`, or generic `error`). Design (line 128) says "A failing finding ends the run for that checkout", AC-05 says "After a dry run with a failing finding, nothing is removed", and Test Plan AC-05 (line 225) tests only "a dry run that answers `fail` is the only call." A wrong implementation checking `result === "fail"` rather than requiring exit 0 and `result === "answered"` would still run applied `clean` after a timeout, crash, invalid JSON or `error`/`usage` result. Design (lines 156-160) also leaves undefined what code and next command `status` records for `error` refusals (such as `pid-namespace` inside a sandboxed hook, where `plugins/vh-adlc/references/clean.md:79-87` sends the user to a terminal), timeouts or unreadable JSON.
PROPOSAL: Specify in Design and AC-05 that `auto-clean.ts` proceeds to `clean` only when the dry run exits 0 with valid JSON and `result: "answered"`, and add `error`, invalid JSON and timeout cases to Test Plan AC-05. Define how `error` codes, timeouts and installer failures appear in `status`.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-09)
EVIDENCE: `AGENTS.md` (`## Product profile`) declares 0.x and requires every breaking change and required operator action to be recorded in the changelog (`docs/reference/compatibility.md`, per `docs/specs/work-item-lifecycle.md:347`). Turning on unattended deletion in `/tmp` and `temp_root` on update (Q1 Option A) is a breaking default change, and changing `scripts/items/hook.ts` requires Codex users to re-trust hooks in `/hooks` after each plugin update (`docs/get-started/installation.md:213-214`). AC-09 (lines 211-212) says only "The compatibility page says that an update turns it on", without requiring the operator actions (how to opt out and re-trusting Codex hooks). AC-09 also omits several pages whose current text contradicts the new behavior, including three listed in `covers` (lines 15, 16, 22): `plugins/vh-adlc/references/items.md:84-86` (says the hooks "do three things in a repository that uses work items"), `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/reference/cli.md:130-142`, `docs/user-guides/workflows.md:198` and `docs/reference/operations.md:393`.
PROPOSAL: Extend AC-09 so `docs/reference/compatibility.md` states both what changes and the required operator actions (how to opt out and re-trusting hooks in Codex), and add `plugins/vh-adlc/references/items.md` and the other pages that state when `clean` runs or what the hooks and `status` do.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (When it runs)
EVIDENCE: Owner summary (line 47) says automatic cleanup runs "only when the machine has or had a work item of it". Design (line 114) instead checks whether "a work item on this host names it, or an earlier automatic run cleaned it". In `plugins/vh-adlc/scripts/items/finish.ts:111`, completing a work item deletes its JSON file (`removeItem(c, name)`). A checkout whose work item starts and finishes before `auto-clean.ts` first runs (for example within the 1-hour hook throttle) has neither a remaining work item nor an earlier cleanup record, so it is never cleaned automatically even though the host had a work item of it.
PROPOSAL: Make Owner summary and Design agree: either record each checkout when `start`/`adopt` runs so finished checkouts remain known to `auto-clean.ts`, or change Owner summary to state that a checkout is enrolled only if a work item is still open when the hourly check runs (or an earlier automatic run already cleaned it).

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (Processes that hold finished work), Test Plan (AC-01, AC-02, AC-06, AC-07, AC-08)
EVIDENCE: Several Test Plan rows either fail a correct build or pass a wrong one. First, Test Plan AC-06 (line 226) runs `tests/vh-adlc/items/hooks.test.ts` expecting "two hooks at once give one call", but AC-03 says "Nothing runs on macOS"; without injecting the platform into `hook.ts` during tests, a correct build fails AC-06 when `hooks.test.ts` runs on macOS, and the row also omits the missing/failing-binary cases named in AC-06. Second, Test Plan AC-08 (line 228) checks only "its name and not the argument, and the process still runs", so a wrong build that prints `in use by sleep` without PID, age, memory or CPU time passes (and on macOS, BSD `ps` lacks `etimes` and `ps -o comm=` prints the full executable path rather than the short program name, which Design line 170 does not address). Third, Test Plan AC-01 (line 221) does not test multiple checkouts or triggering from a chat in an unrelated repository, so a wrong build that only cleans `cwd` or puts the trigger after `if (!mine.length) return undefined;` in `plugins/vh-adlc/scripts/items/hook.ts:58` passes. Fourth, Test Plan AC-02 (line 222) does not test high CPU load with ok disk, so a wrong build calling `capacity.sh` without `--no-load` passes. Fifth, Test Plan AC-07 (line 227) does not check that entries older than 30 days are excluded from the 30-day totals or that a successful run keeps `verdict` clean while a failed run yields `left`.
PROPOSAL: Add platform injection and missing/failing-binary cases to Test Plan AC-06; assert PID, age, memory and CPU time in AC-08 (and note portable `ps` fields for Linux and macOS in Design); test multi-checkout cleanup triggered from an unrelated repository in AC-01, high CPU load with ok disk in AC-02, and 30-day cutoff plus clean vs `left` verdict in AC-07.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Context (Background)
EVIDENCE: Background (line 81) cites `internal/clean/clean.go:203-215` for "`clean` runs on Linux only"; the Linux check is `internal/clean/clean.go:203-205` (lines 206-215 check root, PID namespace and Git version).
PROPOSAL: Narrow the citation to `internal/clean/clean.go:203-205`.

CHECKS RUN
- `git rev-parse HEAD && git status --short`: exited 0; confirmed `d0182968d5714f75485ee93ebb64545a07d846af` with a clean working tree (stderr showed macOS sandbox `xcrun_db` Operation not permitted warnings).
- `ls -la internal/clean plugins/vh-adlc/hooks plugins/vh-adlc/scripts/host plugins/vh-adlc/scripts/items` and `ls -la docs/reference/ docs/user-guides/`: exited 0; confirmed repository layout and absence of a root `CHANGELOG*` file.
- `grep -rn "capacity\.sh\|VH_ADLC_MAX_USED_PCT\|VH_ADLC_MIN_FREE_GIB\|max_running\|Running-session limit" plugins/ docs/ --exclude-dir=specs --exclude-dir=internal`: exited 0; located every reference across `plugins/` and `docs/`.
- `grep -rn "vh-adlc clean\|cleanup\.yaml" plugins/ docs/ --exclude-dir=specs --exclude-dir=internal`: exited 0; located every reference across `plugins/` and `docs/`.
- `grep -rn "three\|3 at a time\|Default 3\|default 3\|at most three" plugins/ docs/ --exclude-dir=specs --exclude-dir=internal`: exited 0; verified where the limit of 3 appears.
- `bun test tests/vh-adlc/items/hooks.test.ts`: cancelled at 5 minutes (exceeded the 5-minute command limit). Observed log output before cancellation: the first test (`the responsible chat is refused once with the exact command, and then can end`) failed after 242,477 ms in `plugins/vh-adlc/scripts/items/saved.ts:30` because macOS `/usr/bin/git` inside the sandbox emitted `git: error: couldn't create cache file '/var/folders/<user>/T/xcrun_db-*' (errno=Operation not permitted)` on stderr, which slowed every `git` call and triggered `saved.ts`'s non-empty-stderr check.
- `go test ./internal/clean`: cancelled at 5 minutes with no stdout/stderr flushed yet (temp directory activity showed `TestCleanRefusalsas_root*` still running slowly under the same macOS `xcrun_db` sandbox delay on every `git` subprocess).
- Could not check: full completion of `bun test tests/vh-adlc/items/hooks.test.ts` and `go test ./internal/clean` within the 5-minute cap in this macOS sandbox due to `xcrun_db` failures on `/var/folders/...`, nor Linux-only runtime behavior of `vh-adlc clean` and `ps` on a real Linux host. All factual findings above were verified directly against the committed source and documentation files at `d0182968d5714f75485ee93ebb64545a07d846af`.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (The Go build cache), Acceptance Criteria (AC-10), Test Plan (AC-10)
EVIDENCE: Design (lines 140-141) places owner and non-symlink checks only on the top `GOCACHE` directory ("The folder must belong to the user, be no symbolic link and hold Go's `trim.txt`") and removes "entries in Go's 256 subfolders ... with names that end in `-a` or `-d`, as in Go's own trim." In Go 1.27.5 (`src/cmd/go/internal/cache/cache.go:452-466`), `trimSubdir` calls `os.Stat` (which follows symlinks) and calls `os.RemoveAll` on directories. Following Design lines 140-141 without checking symlinks, mount points or ownership on the `00`..`ff` subfolders and entries and without confining removals to `os.OpenRoot` (compare `internal/clean/files.go:230-243, 295`) lets a symlink at a `00`..`ff` subfolder or a `*-d` entry delete user files outside `GOCACHE`. Furthermore, real Go cache entries in subfolder `<xx>` always have the exact name `<64 lowercase hex digits>-a` (regular file) or `<64 lowercase hex digits>-d` (regular file or cached executable directory, `cache.go:118, 322, 460, 601`, `hash.go:22`). Matching any name ending in `-a` or `-d` removes non-cache files or directories in `00`..`ff`, and Test Plan AC-10 (line 279) tests neither a symlink inside `00`..`ff`, a non-cache `*-a`/`*-d` entry inside `00`..`ff`, nor a cached executable `-d` directory entry.
PROPOSAL: Require `clean` to open `GOCACHE` with `os.OpenRoot`, check `os.Lstat`, non-symlink, same-owner and non-mount-point on each `00`..`ff` subfolder and every entry, match only Go's exact 64-hex-digit `<xx>...-a` (regular file) and `<xx>...-d` (regular file or executable directory, using newest mtime inside the directory) names, and add those negative cases plus a cached executable `-d` directory to Test Plan AC-10.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Background), Design (The Go build cache), Test Plan (AC-10)
EVIDENCE: Background (lines 93-95) states that Go "renews the time of an entry when it uses it, at most once an hour ... (`src/cmd/go/internal/cache/cache.go`, `mtimeInterval` and `trimLimit`, Go 1.27.5). So an entry whose time is three hours old was not used for at least two hours." That claim is false for `-d` entries reused by `Put`. In Go 1.27.5 `src/cmd/go/internal/cache/cache.go:598-638` (`copyFile`), when `Put`, `PutBytes`, `PutNoVerify` or `PutExecutable` stores an output whose SHA-256 `OutputID` already exists on disk with matching size and hash, `copyFile` returns `nil` at line 634 without calling `markUsed` or `os.Chtimes` on `<out>-d` (the same occurs at lines 647-652 on `ETXTBSY` and lines 656-661 for `size == 0`). `putIndexEntry` (`cache.go:520`) renews only `<actionID>-a`. A running `go build`, `go test`, `go vet` or `go list -export` (`work/buildid.go:742-751`, `work/exec.go:1090, 1508`, `test/test.go:2203-2223`, `list/list.go:681-685`) can write a fresh `-a` entry pointing to an existing `-d` file whose mtime is already over 3 hours (up to 5 days) old. Deleting `-d` by its mtime alone can remove an output a running `go` command just `Put` before it or a concurrent build reads `OutputFile(out)`, breaking Go's `Cache.Put` contract (`cache.go:53-64`, which advises not trimming entries used in the last day; Go's own `Trim` at `cache.go:429` also subtracts `mtimeInterval` beyond `trimLimit`). Design line 143 ("There is no check whether a process has an entry open. Go makes none either; the minimum age does that work") relies on that false claim.
PROPOSAL: Fix Background lines 93-95 to state `copyFile`'s deduplication behavior in `cache.go:625-638`. In Design, keep every `<out>-d` entry whose `OutputID` is referenced by a kept `-a` file (each `-a` file is a 173-byte `v1 <action> <output> ...` record, `cache.go:139-141`), add `mtimeInterval` (1h) to the age cutoff (or document the remaining risk for builds exceeding two hours), and add a Test Plan AC-10 unit test with a fresh `-a` entry referencing an older `-d` entry.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (When it runs), Acceptance Criteria (AC-03, AC-11), Open Questions (Q1)
EVIDENCE: This traces to the R-1 F-01 and F-06 fixes. Design (lines 157-158) states "`start` and `adopt` note the checkout they work for in the state folder of the items ... The script goes through the noted checkouts one after another", and AC-03 (lines 246-247) states "Nothing runs for a checkout without a note". Checkouts that already have open items started by `start` or `adopt` before this plugin update hold item records on disk with `ends: "merge"` or `ends: "word"` (`plugins/vh-adlc/scripts/items/start.ts:86`, `adopt.ts:84`, whereas `hook.ts:114` only ever writes `ends: "chat"`), and none of them has a note. After updating the plugin, automatic cleanup does not run for any existing checkout until `start` or `adopt` runs there again. That contradicts Q1 Option A (line 294: "It works on every Linux machine after the update") and Owner summary (lines 56-57: "It only runs for projects where work was started with `start` or `adopt` on that machine"), and AC-11 (lines 260-261) does not list that operator action for `docs/reference/compatibility.md`.
PROPOSAL: Either let `auto-clean.ts` also count checkouts referenced by existing non-`chat` item records (`ends !== "chat"`) in the items state folder (keeping auto-registered `ends: "chat"` records from `hook.ts:114` excluded), or state in Owner summary, Design, Q1 Option A and `docs/reference/compatibility.md` (AC-11) that existing checkouts enroll only on their next `start` or `adopt`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Scope, Design (The Go build cache, When it runs, What becomes automatic), Acceptance Criteria (AC-02, AC-04, AC-10, AC-11), Test Plan (AC-02, AC-10)
EVIDENCE: Five gaps affect the new `--low-space` flag. First, Scope (line 111) lists only "the plain `clean` from the existing hooks", contradicting Design (lines 167, 184) and AC-02 (line 244), which pass `--low-space`, and omitting any new agent cleanup permission. Second, Owner summary (lines 49-58) never mentions `--low-space` or that agents gain permission to lower a repository's declared `go_cache.max_age` to 3 hours, contradicting `conventions/feature-documents.md:83,88-90` (Owner summary must agree with detailed permissions). Third, Design (line 185: "Plain `clean` by an agent | As today: you asked, or the session is blocked on space. In the second case it may add `--low-space`") lets an agent blocked on space override a project's declared `go_cache.max_age` down to 3 hours without the binary checking disk space and already pre-approved by the existing allow rules (`docs/get-started/installation.md:244-246`: `Bash(vh-adlc clean *)` and `prefix_rule(["vh-adlc", "clean"])`), leaves undefined whether an agent may pass `--low-space` when the user asks for it, and does not specify fallback behavior when `vh-adlc-clean`'s unverified `PATH` binary (`plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:11`) is older and answers `usage` to `--low-space`. Fourth, Design (lines 166-167) adds `--low-space` whenever `/tmp`, `$HOME` or the checkout is low on space, so a full 16 GiB `/tmp` tmpfs repeatedly trims `GOCACHE` on a separate `$HOME` filesystem with ample free room (and checking `$HOME` misses a `GOCACHE` on another volume). Fifth, Test Plan AC-02 (line 271) does not assert that `--low-space` is passed only on the blocked-disk run and omitted on the 25-hour run, and Test Plan AC-10 (line 279) does not test `--low-space` without a `go_cache` line in the manifest (so a build where `--low-space` trims an undeclared cache passes). Because fast-filling projects can already declare a shorter `go_cache.max_age` (such as `3h` or `6h`), `--low-space` and its agent authority change can also be left out unless two-tier aging is required.
PROPOSAL: Consider dropping `--low-space` and letting fast-filling projects set their desired `go_cache.max_age` directly. If `--low-space` stays, align Owner summary and Scope with Design, either restrict `--low-space` to `auto-clean.ts` and explicit user requests or specify user-requested `--low-space` and older-`PATH`-binary fallback in Design and AC-11, check `GOCACHE`'s own filesystem before adding `--low-space`, and add `--low-space` argument checks to Test Plan AC-02 plus a `--low-space` without `go_cache` test to Test Plan AC-10.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (The Go build cache, What it does), Acceptance Criteria (AC-05, AC-07, AC-10), Test Plan (AC-05, AC-07)
EVIDENCE: This traces to the R-1 F-04 fix and the new `go_cache` section. Design (line 177) states "Anything else ends the run for that checkout, with one code: that of the report's first finding, or `no-binary`, `timeout` or `unreadable`." In `internal/clean/clean.go:114-165` and `96-102`, `clean` appends non-failing notes (`manifest-missing`, `manifest-unmerged`, `siblings-unavailable`, `engine-absent`, and now `go-absent`) to `report.Findings` before failing findings (`removal-failed`, `temp-base-refused`, `kind-unavailable`). On any host without Docker (`engine-absent` at `clean.go:156`), `report.Findings[0]` is `engine-absent` instead of the failing finding, so `status` saves and displays the wrong failure code. For Test Plan AC-05's case "`answered` with exit code 1" (line 274), `report.Findings` can be empty, leaving no defined code to save. Also, `schema/vh-adlc.schema.json:108-183` and `internal/report/codes.go:6-75` enforce a closed finding-code enum, yet Design (lines 138-140) names only `go-absent` and leaves unnamed the finding code(s) or `kept` reason(s) when `go env GOCACHE` returns `off` or fails or when the cache folder fails the owner, symlink or `trim.txt` checks, as well as whether `--older-than` raises `go_cache.max_age` (`plugins/vh-adlc/references/clean.md:24`). Finally, Test Plan AC-07 (line 276) does not assert that `status` prints the `unmatched` count and size required by AC-07 (line 252).
PROPOSAL: Specify in Design line 177 that `auto-clean.ts` records the first failing or error finding code before falling back to `report.Findings[0]`, and define a code for a non-zero exit with no findings. Name the exact `go_cache` finding codes or `kept` reasons added to `internal/report/codes.go` and `schema/vh-adlc.schema.json` plus `--older-than` behavior, and add an `unmatched` assertion to Test Plan AC-07.

CHECKS RUN
- `git rev-parse HEAD && git diff d0182968d5714f75485ee93ebb64545a07d846af c341d2ada814a98caa6d480d31774398a687ffc4 -- docs/specs/host-limits.md docs/specs/automatic-cleanup.md`: exited 0; confirmed HEAD `c341d2ada814a98caa6d480d31774398a687ffc4` and read the full diff of both documents (stderr showed macOS sandbox `xcrun_db` warnings on `/var/folders/<user>/`).
- `export TMPDIR=/tmp; git rev-parse HEAD && git diff --stat d0182968d5714f75485ee93ebb64545a07d846af c341d2ada814a98caa6d480d31774398a687ffc4 && ls -la internal/clean/ cmd/vh-adlc/ && go version && go env GOROOT`: exited 0; confirmed only the two spec files changed (`2 files changed, 280 insertions(+), 105 deletions(-)`), Go version `go1.27.5 darwin/arm64`, and `GOROOT` `/opt/homebrew/Cellar/go/1.27.5/libexec`.
- `ls -la /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cache/ && git log --oneline -n 5 && ls -la docs/specs/`: exited 0; confirmed Go 1.27.5 cache source files and commit history (`c341d2ad` on `d0182968`).
- `grep -rn "OutputFile\|\.Put(\|PutExecutable\|PutBytes\|PutNoVerify\|trim\.txt\|GOCACHE" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/work/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cache/`: exited 0; verified callers of `Put` and `OutputFile` in `cmd/go/internal/work/` and `cache/`.
- `grep -rn "OutputFile\|\.Put(" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/ && ls -la internal/report/`: exited 0; located all `Put` and `OutputFile` callers across `cmd/go/internal/` and listed `internal/report/`.
- `grep -rn "cache\.Get\|cache\.Put\|markUsed\|trim\.txt\|GOCACHE" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/`: exited 0; verified every `markUsed`, `cache.Get*`, `cache.Put*` and `trim.txt` site in Go 1.27.5.
- `grep -rn "GOCACHE\|trim" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/clean/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cfg/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/test/`: exited 0; verified `go clean -cache`, `cfg`, and `test` cache handling.
- `ls -la tests/vh-adlc/items/ tests/vh-adlc/ && grep -n "clean\|cleanup\|max_running\|capacity\.sh" docs/user-guides/workflows.md docs/reference/operations.md`: exited 0; confirmed test layout and doc references.
- `grep -rn "VH_ADLC_MAX_USED_PCT\|VH_ADLC_MIN_FREE_GIB\|capacity\.sh\|host\.yaml" plugins/ docs/ --exclude-dir=specs --exclude-dir=internal`: exited 0; checked all references to capacity environment variables and `host.yaml`.
- `ps -p $$ -o pid=,etime=,rss=,time=,comm= && go env GOCACHE`: exited 127 (`zsh:1: operation not permitted: ps` in sandbox).
- `go env GOCACHE`: exited 0; printed `~/Library/Caches/go-build`.
- `git status --short`: exited 0 with no changed files; confirmed the checkout remained untouched.
- Read directly: `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, cached `conventions/feature-documents.md` and `guides/humanize-prose.md` at `bccc0899925ba4e1a1d1ea801b500160d6a982e1`, both spec documents, `plugins/vh-adlc/scripts/host/capacity.sh`, `plugins/vh-adlc/scripts/items/{settings,start,remote,cli,host,hook,adopt,finish,status,item}.ts`, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`, `internal/clean/{clean,manifest,files,host,env}.go`, `internal/report/codes.go`, `cmd/vh-adlc/main.go`, `schema/vh-adlc.schema.json`, `plugins/vh-adlc/references/{clean,authority,items,orchestrate,loop}.md`, `plugins/vh-adlc/skills/{vh-adlc-clean,vh-adlc-orchestrate}/SKILL.md`, `docs/{reference/compatibility,reference/cli,concepts/authority,concepts/orchestration,get-started/installation,user-guides/configuring-a-repository,user-guides/orchestrating-sessions}.md`, `tests/vh-adlc/host-capacity.test.ts`, `tests/vh-adlc/items/{start,cli,fixture,hooks,status}.test.ts`, and Go 1.27.5 `src/cmd/go/internal/{cache/cache.go,cache/default.go,cache/prog.go,cache/hash.go,work/buildid.go,work/exec.go,work/action.go,clean/clean.go}`.
- Could not check: running `ps -o pid=,etime=,rss=,time=,comm=` (blocked by sandbox with `operation not permitted`), Linux-only runtime behavior of `vh-adlc clean`, `ps` and `ssh`, and the test suites (not run per dispatch instruction).

## Sources

- [Issue #531](https://github.com/michielvha/vh-adlc/issues/531): the request.
- [mac-tidy](https://github.com/Jaffar17/mac-tidy), MIT: the idea of a cleanup that runs by itself.
- uv: [caching](https://docs.astral.sh/uv/concepts/cache/). pnpm: [store](https://pnpm.io/cli/store), and the source of `prune.ts` at 10.33.0. Bun: [pm](https://bun.com/docs/pm/cli/pm).
- npm: [npm cache](https://docs.npmjs.com/cli/v10/commands/npm-cache) and `lib/commands/cache.js`. pip: [caching](https://pip.pypa.io/en/stable/topics/caching/). Yarn: [version 1](https://classic.yarnpkg.com/en/docs/cli/cache),
  [version 4](https://v4.yarnpkg.com/cli/cache/clean). Poetry: [configuration](https://python-poetry.org/docs/configuration/).
- Cargo: [configuration](https://doc.rust-lang.org/cargo/reference/config.html). Gradle: [directories](https://docs.gradle.org/current/userguide/directory_layout.html). ccache: its manual, `doc/manual.adoc`.
  sccache: [local cache](https://github.com/mozilla/sccache/blob/main/docs/Local.md). Composer: `src/Composer/Cache.php` and [configuration](https://getcomposer.org/doc/06-config.md).
- Maven: [purge-local-repository](https://maven.apache.org/plugins/maven-dependency-plugin/purge-local-repository-mojo.html). NuGet: [managing the folders](https://learn.microsoft.com/en-us/nuget/consume-packages/managing-the-global-packages-and-cache-folders).
  Go modules: [reference](https://go.dev/ref/mod). Ruby: `cleanup_command.rb`. Swift: `ResetCommands.swift`.
