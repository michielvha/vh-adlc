---
status: in-progress
branch: feat/automatic-cleanup
status_description: "Accepted by the owner on 2027-01-02; being built task by task."
issue: https://github.com/michielvha/vh-adlc/issues/531
goal: "`vh-adlc clean` runs by itself on a Linux host: it frees old folders and the Go build cache, and status says what went and what still holds room."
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

The hooks that already end finished work now also run `vh-adlc clean`. It learns to clean the Go build cache. `status` shows what went, what is left, how large
the caches of the common languages are, and which processes keep finished work in place.

## Context

### Owner summary

`vh-adlc clean` now runs by itself. It is the same command you have, not a second cleaner. The plugin's hooks start it in the background on Linux when a
chat starts or ends a turn, and no chat waits for it.

**Switch on work items first.** They free the most. On three hosts of one project, 231 of 576 worktrees held work that was already on the default
branch. A repository with `.vh-adlc/items.yaml` removes such a worktree by itself once the work is merged, and `adopt` does it for the ones you have now. This
document handles what is left after that.

| | What |
| --- | --- |
| Goes by itself | Old, unused folders that a project lists, and entries of the Go build cache that nobody used for a day |
| `status` shows its size | The caches of JavaScript, Python, Rust, Java, .NET, PHP, C and C++, Swift, Ruby and Go, and folders that no rule names |
| Goes with its worktree, as today | `node_modules`, `target`, `.venv`, `build` and other build output |

The caches of the other languages come next, in a document of their own: uv, pnpm, Bun, npm, pip and Yarn 1. The sizes in `status` show which of them
are worth it.

The cost is time: Go builds again what went, when a project needs it. In one project the Go cache grew by 30 to 84 GB per machine per
day, so a day's worth stays on disk. The guide gets a Go setting that slows this growth.

You need no settings file. `~/.config/vh-adlc/caches.yaml` on a machine can switch the Go cleanup off.

Two things stay as they are. Docker images, and folders beside a repository, go only when you ask or not at all. Programs that finished work
left running are now named in `status` with their age and memory, but not stopped: one that waits for something looks the same as a forgotten one.

The main risk is something old that is still wanted, and nobody looks first. For the Go cache that means a longer build. For a folder it means the
content is lost, as it can be today.

You made three choices on 2027-01-02: it is on without a setting, forgotten programs are named and not stopped, and Linux comes first. Nothing is built. Four reviews are applied. No reviewer has read the edits made after the last one.

### Background

**Harm.** A full disk stops every session on a host until somebody notices and cleans up. [Host cleanup](host-cleanup.md) records one
such stop, and the room fills again every day.

**The simplest alternative** is a daily `cron` line on each host with `vh-adlc clean` and `go clean -cache`. It needs no code. Somebody has to write and
keep it on every host, `go clean -cache` can break a build that runs, and the result is not in `status`. The hooks are already on each host that
runs chats, and already start background work.

**What fills a disk**, in one project that measured it on 2027-01-02:

| What | How much |
| --- | --- |
| Go build cache | 30 to 84 GB per host per day |
| Worktrees with their own `node_modules` | About 1 GB each. On three hosts 576 worktrees, 231 of them with work that was already on the default branch |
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

- the Go build cache, through `vh-adlc clean --caches`;
- `clean` and `clean --caches` from the existing hooks;
- their results in `status`, with the size of every cache found and of what no rule matched;
- names, age and memory of the processes that hold finished work.

Out:

- Cleaning the caches of uv, pnpm, Bun, npm, pip and Yarn 1. Each needs its own command, and some can harm an install that runs. They get their own
  document, which trials decide, `tool-caches.md`.
- Cleaning any other cache in the table of sizes.
- `--compose`, `--kind`, `--siblings` and `--older-than` in the automatic run, and any rule for Docker images.
- A rule for `tmp.*` or other folders that no project can name. A temporary folder for each session, set by the
  hook at its start, is the better answer. It needs its own issue, because it is not known whether sub-agents get it, and
  no way was found for Codex.
- Removing build output from a worktree that `finish` keeps. What keeps it may be using it.
- macOS. Linux comes first, see [Choices of the owner](#choices-of-the-owner).
- Stopping any process, see the same choices.
- A service or timer of its own. The hooks cover Claude Code and Codex; other clients have no hooks from the plugin.

## Design

### The Go build cache

Go has no command that removes by age. Its own trim takes entries that were not used for five days, and looks once a day.

Go's source says how far a trim may go: it must not remove an output that another process used recently, and "as a rule of thumb, don't trim things used in the last day"
(`src/cmd/go/internal/cache/cache.go`, comment on `Close`, Go 1.27.5). Go renews the time of an entry at most once an hour. It does not renew an existing output that a build stores
again. So `vh-adlc clean --caches` follows these rules:

**Place.** The value of `GOCACHE` in `~/.config/go/env`, where `go env -w` puts it, or else `~/.cache/go-build`. No tool is started, and no variable but `HOME` is
read, so `XDG_CONFIG_HOME` does not count. So no repository can choose the folder. A cache elsewhere is not found.

**The folder.** An absolute path to a folder of this user that is no link, is not the home folder or `/`, lies in no Git worktree, and holds Go's `trim.txt`. Anything else gives `cache-refused`,
and nothing goes.

**What counts as an entry.** A name of 64 characters `0-9a-f` with `-a` or `-d`, in the subfolder named after its first two characters.

| Entry | Form | Its age |
| --- | --- | --- |
| `-a`, which names an output | A regular file | Its own time |
| `-d`, an output | A regular file, or a folder that holds one regular file, which is how Go keeps a program | For a folder, the newest time of the folder and the file in it |

A subfolder, entry or inner file that is a link, on another file system or another user's stays. So does an entry in any other form, `trim.txt`, the fuzz cache and everything else.

**What goes.** Entries older than the age plus one hour. The age is 24 hours by default and never less. Go adds the same hour.

**The order**, all through `os.OpenRoot`:

1. Read every `-a` file that stays. It is one line of 175 bytes: `v1`, its own name, the name of the output, the size and the time. When one cannot be read or has another form, no output goes in this run.
2. Remove each old `-d` that no such file names. Look at its time once more just before.
3. Remove each old `-a`, in the same way.

With the outputs first, a build that finds an `-a` whose output is gone counts that as not in the cache, and builds it again. The other way around, a build could store an output that is there
already, which does not renew its time, just before it goes.

One gap is left. In the moment between step 1 and step 2, a build can store an output again that is old. That build can fail, and works when it is started again. Go's own trim
has the same gap, and a wider one, since it does not look at the `-a` files at all.

Two simpler ways were compared. `go clean -cache` removes folder by folder, so a build that starts meanwhile can fail, and a host with many sessions may never have a
moment without Go. Waiting for Go's own five days keeps up to five times as much.

The guide also names `go env -w GOFLAGS=-trimpath`. Without it, the folder of a package is part of its key in the cache, so each worktree builds its own copy
(`work/exec.go`, `buildActionID`). In a toy module, a second worktree added 7 files (436 KB) without it and 2 files (16 KB) with it. It changes the paths in stack traces, and can break a test that finds files
through `runtime.Caller`, so it stays advice.

### The size of every cache

`vh-adlc clean --caches` also measures these folders. It starts no tool for that, and follows no link. A file with two names in a folder counts once. The places are the defaults on Linux.

| Cache | Places |
| --- | --- |
| `go` | As above |
| `go-modules` | `~/go/pkg/mod` |
| `npm` | `~/.npm/_cacache` |
| `pnpm` | `~/.local/share/pnpm/store` |
| `yarn1` | `~/.cache/yarn/v6` |
| `yarn` (2 and newer) | `~/.yarn/berry/cache` |
| `bun` | `~/.bun/install/cache` |
| `uv` | `~/.cache/uv` |
| `pip` | `~/.cache/pip` |
| `poetry` | `~/.cache/pypoetry` |
| `cargo` | `~/.cargo/registry` and `~/.cargo/git` |
| `gradle` | `~/.gradle/caches` |
| `maven` | `~/.m2/repository` |
| `nuget` | `~/.nuget/packages` |
| `composer` | `~/.cache/composer` and `~/.composer/cache` |
| `ccache` | `~/.cache/ccache` and `~/.ccache` |
| `sccache` | `~/.cache/sccache` |
| `swift` | `~/.cache/org.swift.swiftpm` |
| `ruby` | `~/.local/share/gem` and `~/.gem` |

A folder that is not there is left out. One that cannot be read in full gets `unreadable` beside the size found. That is no failure.

### The command

`vh-adlc clean --caches` works for the user and host and reads no repository. It takes `--dry-run` and no other option. It keeps no state and knows no waiting time: whoever runs it, it cleans at once what the age
allows, and measures.

| Result | When |
| --- | --- |
| `answered` | A dry run: what would go, also when the Go cache is switched off or not there |
| `pass` | The Go cache was cleaned, is switched off or is not there |
| `fail` with `cache-refused` | The folder breaks a rule above |
| `fail` with `caches-invalid` | The settings file is wrong |
| `fail` with `removal-failed` | An entry could not be removed; the others went |
| `error` with `unsupported-platform` or `running-as-root` | The host is not Linux, or the user is root. Nothing is cleaned or measured |

`answered` and `pass` mean the same as for the plain `clean`. The other refusals of `clean` do not apply here: it looks at no process, so a PID namespace does not matter, and it uses no Git, so none is started.

`cache-refused` and `caches-invalid` are new codes, in `internal/report/codes.go` and the schema. The sizes are in the report of a dry run and of a failed run too.

### Settings for a host

`~/.config/vh-adlc/caches.yaml` is needed only to change something. Like Go's own file, it is read straight from the home folder, and not from where `XDG_CONFIG_HOME` points:

```yaml
go: 48h
```

`go` takes an age from 24 hours, or `off`. Anything else gives `caches-invalid`, and no cache is cleaned. Without the file, the age is 24 hours.

The file is on the host and not in the repository, because a cache belongs to the user and not to one project. It is not in `host.yaml`, because an older binary refuses a field it does not know.

### When it runs

The hooks for the start of a chat and the end of a turn start one background script, `auto-clean.ts`, when the host runs Linux,
no other automatic cleanup runs there, and the last look was more than an hour ago. The hook itself reads
one small file for that. The chat may be in any repository, because a full disk holds up every chat on the host.

The script looks for checkouts that count:

- `start` or `adopt` noted the checkout, and the note stays when the item ends. An item from before this version counts too, unless it ends with its chat,
  since those are the ones that the hook records by itself.
- The checkout is still there, and its default branch, as last fetched, has `.vh-adlc/items.yaml`.

So opening a chat in a repository somebody else wrote starts nothing. When at least one checkout counts, the script runs what is due:

| Part | For | Due |
| --- | --- | --- |
| `clean --caches` | The host | 24 hours after its last run |
| The plain `clean` | Each checkout that counts and has `.vh-adlc/cleanup.yaml` on its default branch | 6 hours after its last run there |

These times do not depend on the disk or the load. A part whose last run failed is due again at the next look.

### What a run does

1. It gets the binary from `scripts/ensure-vh-adlc.sh --offline`, which accepts only one that matches the plugin's lock file. It downloads nothing.
2. For each part that is due it runs the command with `--dry-run`, and goes on only after exit code 0 and a valid report with the result `answered`. Then it runs the command itself, which succeeds with `pass`.
3. It writes the result of each part to one file per host in the state folder of the work items: the time, the count, the room freed, the unmatched count and size or the sizes of the caches,
   and the code of a failure. A part's new result replaces its old one. The room freed is also added up per day, for 30 days. Names of the folders that went are not kept.
4. It removes the stored result of a checkout that is gone, no longer counts or has no `.vh-adlc/cleanup.yaml` on its default branch any more. So an old failure there ends.

The file also holds the folder of the plugin that wrote it, because `status --hosts` runs without one on another host.

Each command gets ten minutes. A failure has one code: the first finding in the report that makes a run fail or, without one, `no-binary`, `timeout`, `unreadable` or `exit-<number>`. Notes such as `engine-absent` are never
that code. One part that fails does not stop the others. Nothing of this reaches the chat.

### What becomes automatic

| Action | After this change |
| --- | --- |
| Plain `clean` and `clean --caches` by the hooks, under the conditions above | Automatic |
| Plain `clean` and `clean --caches` by an agent | You asked, or the session is blocked on space |
| `--siblings` | As today: you asked for cleanup |
| `--compose`, `--kind` | As today: you asked for that option |
| Stopping a process, removing anything by hand | As today: never under this rule |

The `clean` row of the authority table gets the first two lines. Until now `clean` removed only what a project's file or its built-in Go rules name. The Go cache is a new promise, which the owner chose.

To switch it off: `go: off` on that host, no `.vh-adlc/cleanup.yaml` for the folders of a repository, or no hooks for everything.

### What status shows

```text
Cleaned (2)
  build-1  today 14:10: 31.2 GiB; in 30 days 412 GiB. No rule matched 64 things in /tmp, 2.1 GiB
           caches: go 38 GiB, npm 6.1 GiB, maven 4.0 GiB
  build-2  failed yesterday 09:02: no-binary -> bash <plugin directory>/scripts/ensure-vh-adlc.sh
```

Each host has one result. It is failed when the last run of any part failed, and then shows one code: that of the caches first, and else of the first checkout that failed. A failed host makes the result of `status` `left`, because somebody has to look. A
successful run and the sizes change nothing in it.

| Code | The next command it shows |
| --- | --- |
| `no-binary` | `bash <plugin directory>/scripts/ensure-vh-adlc.sh`, with the plugin folder from that host's file |
| Any other, for the caches | `vh-adlc clean --caches --dry-run` |
| Any other, for a checkout | `vh-adlc clean --dry-run --repo <checkout>` |

The dry run prints the reason in full. macOS hosts say `cleanup runs on Linux only`.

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

### Choices of the owner

Made on 2027-01-02, each as recommended:

- **On without a setting**, for folders and the Go cache, on every Linux host with work items. `go: off` switches the cache part off. The cost: vh-adlc cleans something that no
  project listed, also for other users of the plugin, and some builds take longer.
- **Forgotten programs are named and not stopped.** No live work can be stopped by mistake. Somebody still has to stop them.
- **Linux first.** The binary needs its own way on macOS to see which files are in use, which is a separate piece of work. Leftovers on a Mac stay until somebody removes them.

## Acceptance Criteria

- [ ] AC-01: On Linux, a chat's start or end of turn in any repository starts the cleanup of every checkout that counts and of the Go cache, when they are due. A matching, old, unused folder is gone afterwards
  without any request.
- [ ] AC-02: Each part runs again only after its own time in the table, whatever the disk and load are. After a failure it runs at the next look.
- [ ] AC-03: A checkout counts after `start` or `adopt`, also when the item has ended, and when an item from before this version names it. An item that the hook recorded by itself does
  not make it count. Nothing runs without one that counts, and nothing on macOS.
- [ ] AC-04: The automatic run never passes `--compose`, `--kind`, `--siblings` or `--older-than`. Entries that need an option, are too young or are in use stay.
- [ ] AC-05: `clean` is applied only after a dry run with exit code 0, a valid report and the result `answered`. In every other case nothing is removed, and the code
  that `status` shows is that of the failure and not of a note.
- [ ] AC-06: The hook does not wait for the cleanup and prints nothing about it, also when the binary is missing, hangs or fails. Two
  chats that start together give one run.
- [ ] AC-07: `status --hosts` shows one result for each host: the last run, the room freed in the last 30 days, what no rule matched and the sizes of the caches. When a part failed it shows one code with its next command and
  gives `left`, until that part succeeds or its checkout no longer takes part. Everything else leaves the result as it was.
- [ ] AC-08: `finish` and `status` name each process that holds a finished item by program, number, age, memory and CPU time, on Linux and macOS, and never
  show its arguments. No process is stopped.
- [ ] AC-09: Only a binary that matches the plugin's lock file runs, and nothing is downloaded. Without one, `status` shows `no-binary`.
- [ ] AC-12: No repository decides which folder is cleaned or measured, and no other tool is started.
- [ ] AC-13: From the Go build cache go only entries older than the age plus one hour that meet every rule under Design, outputs before the files that name them. A build that runs meanwhile passes, except in the gap that Design names, and the next build always passes.
- [ ] AC-14: `caches.yaml` switches the Go cleanup off or raises its age. A wrong file cleans no cache and says why. Without the file the age is 24 hours.
- [ ] AC-15: The authority table and its page for readers, the clean and items references, the clean skill, and the installation, command, operations and workflow
  pages say what is automatic and what needs a request. The guide says to switch on work items first and what that frees, and has `caches.yaml` and `-trimpath` with its cost. The compatibility page says what an update turns on,
  how to switch it off, and that Codex asks to trust the hooks again.
- [ ] AC-16: The size of each cache in the table under Design is reported when its folder is there, in a dry run and in a failed run too. Nothing in those folders changes, apart from the Go build cache.

## Test Plan

Tests of the script use a state folder, repositories with a local remote, a platform that the test passes in, and a stand-in for the binary that records its arguments. Tests of the
binary pass in the home folder, the user and the file system of a path. Times are set on the files, so no test waits.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/items/auto-clean.test.ts`, for both hooks, from a chat in an unrelated repository without items, with two checkouts that are both cleaned. By hand on one Linux host: a real folder that matches a rule goes after a chat starts; the transcript and the `status` output are kept |
| AC-02 | The same file: 23 and 25 hours after a run of the caches, 5 and 7 hours after one of a checkout, each alone; after a failure, 59 and 61 minutes; a low disk and a high load give the same calls |
| AC-03 | The same file: an item that started and finished before the first look; an older record that ends by a merge; a client's own worktree of a repository with both files gives no call; one case for each missing condition |
| AC-04 | The same file: the exact arguments of every call. The binary's own tests already cover young, used and flagged entries |
| AC-05 | The same file, for both parts: dry runs that answer `fail` behind an `engine-absent` note, `error`, `answered` with exit code 1 and no finding, broken JSON and nothing in time. Each is the only call for that part, the other part still runs, and each code is saved |
| AC-06 | `tests/vh-adlc/items/hooks.test.ts`, with Linux passed in: the hook ends with empty output while the stand-in still waits, when it is missing and when it fails; two hooks at once give one call |
| AC-07 | `tests/vh-adlc/items/status.test.ts`: the totals leave out a run of 31 days ago; the unmatched count and size; the sizes; a successful run keeps `clean`; a failed checkout beside a good one, and failed caches beside both, give `left` with one code and each command of the table; a later success of another part keeps the failure, and of the same part ends it; a macOS host; another host's `no-binary` shows that host's plugin folder. `auto-clean.test.ts`: a failed checkout that is then deleted, and one whose `.vh-adlc/cleanup.yaml` leaves the default branch, lose their result at the next look |
| AC-08 | `tests/vh-adlc/items/finish.test.ts`, on Linux and macOS: a real process started in the worktree with a secret-looking argument. The text has all five fields and not the argument or the program's folder, and the process still runs |
| AC-09 | `auto-clean.test.ts`: another `vh-adlc` first on `PATH` and an empty cache. It is not started, no download is tried, and the code is saved |
| AC-12 | `internal/clean`, run from a repository with its own folders, with `GOCACHE`, `GOENV`, `XDG_CACHE_HOME`, `XDG_CONFIG_HOME` and `NPM_CONFIG_CACHE` set to folders in it, a `go/env` and a `vh-adlc/caches.yaml` in the one for the settings, and stand-ins for `go` and `git` first on `PATH`: those folders and files are not used, and the stand-ins never start |
| AC-13 | `internal/clean`, with a made-up cache. Ages just under and over 25 hours; a new `-a` that names an old output; a program folder that is old, one whose inner file is new, and one with two files or a link in it; an `-a` that is a folder; an `-a` of another length or form, after which no output goes; a link, another file system and another user for a subfolder, an entry and an inner file; capital letters and a wrong subfolder; the fuzz folder. An entry renewed between the reading and the removal stays, and the recorded order has each `-d` before each `-a`. A cache without `trim.txt`, as a link, as the home folder and in a worktree gives `cache-refused`. By hand on one Linux host: builds that run again and again during the cleanup, and the next build, with the time of both noted. A build that fails must name a missing output, and pass when it is started again |
| AC-14 | `internal/clean`, for a dry run and an applied one: no file, `go: off`, `go: 48h`, `go: 23h`, an unknown name, broken YAML |
| AC-15 | The implementation reviewer reads the pages against the criterion |
| AC-16 | `internal/clean`: a home folder with every place in the table, each with files of a known size, a file with two names and a link to a large folder outside; then none of them, and one that cannot be read. The sizes are the same in a dry run, an applied run, and runs that fail with `cache-refused` and `caches-invalid`. A list of all files and their times is the same before and after |

## Tasks

In T1 to T9 the tests are written first and seen failing, and go into the same commit as the change that makes them pass.

- [x] T1 `plugins/vh-adlc/scripts/items/host.ts`, `plugins/vh-adlc/scripts/items/finish.ts`, `tests/vh-adlc/items/finish.test.ts` - what keeps a finished item names each process by program, number, age, memory and CPU time; a real process with a secret-looking argument in the worktree shows all five and not the argument or the program's folder, and still runs (AC-08)
      Evidence: The two new tests in `tests/vh-adlc/items/finish.test.ts` failed with `in use by process 75447`, then passed on macOS. Of the 27 tests in the file 26 passed; "a finish cut off after any command" ran into its limit of 300 seconds on a busy Mac, and CI runs it again.
- [x] T2 `internal/report/codes.go`, `schema/vh-adlc.schema.json`, `internal/clean/caches.go`, `internal/clean/caches_test.go` - the place of the Go cache, the rules for its folder and `caches.yaml`: `go test ./internal/clean ./cmd/vh-adlc` passes with a table for each refusal and each settings file, and with variables and stand-ins of a repository that change nothing (AC-12, AC-14)
      Evidence: All cases failed against a stub of the command, then `go test ./internal/clean -run Cache` passed on macOS. T2 to T4 are one commit: the cases for the settings and the folder look at which entries go. With the check of the path behind a link taken out, two cases of the folder fail again.
- [x] T3 `internal/clean/gocache.go`, `internal/clean/gocache_test.go` - the entries that go and their order, with a made-up cache for every case in the Test Plan; `go test ./internal/clean` passes (AC-13)
      Evidence: The cases failed against the same stub, then passed. Each of these, taken out of the code, made a case fail again: the second look at the time, the order, the newest time of a program, the owner and file system of an entry and of the file in a program, the subfolder of a name, the extra hour, and the outputs that a file which stays names.
- [x] T4 `internal/clean/caches.go`, `internal/clean/caches_test.go` - the size of every cache in the table, in a dry run, an applied run and failed runs, and an unchanged list of files and times; `go test ./internal/clean` passes (AC-16)
      Evidence: The cases failed without the measuring, then `go test ./internal/clean -run Cache` passed on macOS. The code is in `internal/clean/cachesize.go`.
- [x] T5 `cmd/vh-adlc/main.go`, `cmd/vh-adlc/clean_test.go` - `clean --caches` takes `--dry-run` and answers `usage` with any other option; `go test ./cmd/vh-adlc` passes (AC-12, AC-16)
      Evidence: `go test ./cmd/vh-adlc -run CleanCaches` failed for each other option, then passed. On macOS the real binary answers `unsupported-platform` and leaves the entry; CI runs the same test on Linux, where the entry has to go.
- [x] T6 `plugins/vh-adlc/scripts/items/auto-clean.ts`, `plugins/vh-adlc/scripts/items/start.ts`, `tests/vh-adlc/items/auto-clean.test.ts` - `start` and `adopt` note the checkout, and the list of checkouts that count has one case for each condition (AC-03)
      Evidence: The file failed without the module, then `bun test tests/vh-adlc/items/auto-clean.test.ts` passed on macOS. With the condition for a record or for the platform taken out, or the working copy read in place of the default branch, a case fails again. T6 and T7 are one commit, because the cases look at which commands run.
- [x] T7 `plugins/vh-adlc/scripts/items/auto-clean.ts`, `tests/vh-adlc/items/auto-clean.test.ts` - a look runs what is due, applies only after a good dry run, and saves each result; the cases of the Test Plan for the times, the exact arguments, the failure codes, an unverified binary on `PATH` and results that end all pass (AC-01, AC-02, AC-03, AC-04, AC-05, AC-07, AC-09)
      Evidence: The same run: 40 tests passed. Each of these, changed in the code, made a case fail: the waiting times, the retry after a failure, the exit code, the result, the notes, the results that end, and `--offline`.
- [x] T8 `plugins/vh-adlc/scripts/items/hook.ts`, `tests/vh-adlc/items/hooks.test.ts`, `tests/vh-adlc/items/auto-clean.test.ts` - both hooks start the script in the background from any repository, stay silent while the stand-in waits, is missing or fails, and two at once give one run (AC-01, AC-06)
      Evidence: The three new tests failed while the hook started nothing. Then `bun test tests/vh-adlc/items/hooks.test.ts` passed on macOS with 18 tests, and the test for both hooks in `auto-clean.test.ts` passed. The slowest median of a hook was 54 ms.
- [x] T9 `plugins/vh-adlc/scripts/items/status.ts`, `plugins/vh-adlc/scripts/items/cli.ts`, `tests/vh-adlc/items/status.test.ts` - `status` shows one result for each host, with one code and its next command after a failure; the cases of the Test Plan pass (AC-07)
      Evidence: The new tests failed without the code, then `bun test` on `status.test.ts`, `trust.test.ts` and `cli.test.ts` passed on macOS with 32 tests. The case for another host is in `cli.test.ts` and goes through the stand-in for `ssh`.
- [x] T10 `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/references/clean.md`, `plugins/vh-adlc/references/items.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md` - what is automatic, what needs a request, the new report and codes; `bun test tests/vh-adlc/check.test.ts` passes (AC-15)
      Evidence: `bun test tests/vh-adlc/check.test.ts` passed 134 of 135; the other one asked for the new plugin version, which T12 sets. The numbers and names in the new report table were read from `internal/clean/caches.go` and `cachesize.go`.
- [x] T11 `docs/concepts/authority.md`, `docs/get-started/installation.md`, `docs/reference/cli.md`, `docs/reference/operations.md`, `docs/user-guides/workflows.md`, `docs/user-guides/configuring-a-repository.md` - the pages for readers say the same, and the guide has work items first, `caches.yaml` and `-trimpath` with its cost; `bun test tests/vh-adlc/check.test.ts` passes (AC-15)
      Evidence: `bun test tests/vh-adlc/check.test.ts` passed for the links and pages; the version case is T12.
- [x] T12 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json`, `docs/reference/compatibility.md` - the three manifests have the same new version, and the compatibility entry says what an update turns on, how to switch it off and that Codex asks to trust the hooks again (AC-15)
      Evidence: `bun test tests/vh-adlc/check.test.ts` passed with 135 tests.
- [ ] T13 `docs/internal/evidence/automatic-cleanup/README.md` - on one Linux host a real folder goes after a chat starts, and builds run again and again while the Go cache is cleaned; the transcript, the `status` output and the times are kept (AC-01, AC-13)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2027-01-02 | R-1 | spec | `d0182968d5714f75485ee93ebb64545a07d846af` | gemini-4-neon-high | procedural | Seven should-fix findings and one nit. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. The reply names no model; the dispatching session took the ID from the event log. One private temporary path is shortened to `/var/folders/<user>/` |
| 2027-01-02 | R-2 | spec | `c341d2ada814a98caa6d480d31774398a687ffc4` | gemini-4-neon-high | procedural | Five should-fix findings. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. One home directory path is written as `~` |
| 2027-01-02 | R-3 | spec | `cffd6f9253a51c346a564d046297f0e8a0088b2f` | gemini-4-neon-high | procedural | Seven should-fix findings. F-01 to F-04 are about the tools that now go to their own document; F-05 to F-07 are applied here. Go 1.27.5 gives an index file 175 bytes and not the 173 that F-05 names |
| 2027-01-02 | R-4 | spec | `c9e8e3474e912f3a627668312f0b3207ae6ad17a` | gemini-4-neon-high | procedural | Four should-fix findings, all applied. The reply names no model; the dispatching session took the ID from the event log |
| 2027-01-02 | R-4 | spec | `a29ba061dd196528b1f62a7d92dc47db1ac3ebbc` | n/a | n/a | accepted by owner |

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

### R-3

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (How a cache is cleaned), Acceptance Criteria (AC-12), Test Plan (AC-12)
EVIDENCE: Design (lines 174-175) states: "It skips a `PATH` entry that is relative, in a `node_modules` folder or in a checkout with a work item." First, a correct implementation of that rule fails Test Plan AC-12 (line 350), which runs `internal/clean` from a repository whose root is first on `PATH` and has no work item, expecting its stand-ins never to start. Second, Design (line 172) says `vh-adlc clean --caches` "reads no repository", and `internal/clean/` does not read the plugin's work-item records in `~/.local/state/vh-adlc/items/`; meanwhile, skipping only checkouts with a work item still executes tools from any cloned third-party repository on `PATH` (for example via `direnv` or `.venv/bin`), even though `internal/clean/host.go:97-129` already has `workTreeRoot(dir)` to detect any Git work tree. Third, starting tools in `$HOME` with `COREPACK_ENABLE_NETWORK=0` (lines 174-176) does not prevent inherited project environment variables (`UV_PROJECT`, `UV_WORKING_DIR`, `UV_CONFIG_FILE`, `UV_CACHE_DIR`, `NPM_CONFIG_CACHE`, `npm_config_cache`, `npm_config_store_dir`, `PIP_CACHE_DIR`, `PIP_CONFIG_FILE`, `BUN_INSTALL_CACHE_DIR`, `YARN_CACHE_FOLDER`, `GOCACHE`, `GOENV`) from redirecting a tool to a repository folder, nor does it set `GOTOOLCHAIN=local` or `UV_OFFLINE=1`/`UV_PYTHON_DOWNLOADS=never` to stop toolchain downloads. Unlike Go (line 199), Design performs no path safety check (user-owned, non-symlink, not `$HOME` or `/`, outside any Git work tree) on the cache directory reported by `uv`, `pnpm`, `bun`, `npm`, `pip` or `yarn` before running destructive commands (`npm/lib/commands/cache.js:143` runs `fs.rm(cachePath, { recursive: true, force: true })`, and `pnpm store path` run in this checkout returned `<checkout>/.pnpm-store/v10`).
PROPOSAL: Skip any `PATH` entry that is relative, inside `node_modules`, inside any Git work tree (using `workTreeRoot` in `internal/clean/host.go:116`), or writable by group or others. Set `GOTOOLCHAIN=local`, `UV_OFFLINE=1` and `UV_PYTHON_DOWNLOADS=never` alongside `COREPACK_ENABLE_NETWORK=0`, strip project-redirecting cache/config variables or validate every reported cache directory is user-owned, non-symlink, not `$HOME` or `/` and outside any Git work tree before cleaning, and test a repo-set environment variable in Test Plan AC-12.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (The caches, How a cache is cleaned), Acceptance Criteria (AC-10, AC-11), Test Plan (AC-10)
EVIDENCE: Design Table 1 (line 141) cleans `Yarn 1` with `yarn cache clean` when the disk is low, while Table 3 (line 163) excludes `Yarn 2 and newer` because "a Plug'n'Play project can run from the folder." Both Yarn 1 and Yarn 2+ support `yarn cache clean` (Sources line 529 cites `https://v4.yarnpkg.com/cli/cache/clean`), yet Design never states how `clean --caches` checks that `yarn` on `PATH` is Yarn 1 before running `yarn cache clean`, and Test Plan AC-10 (line 348) includes no Yarn 2+ stand-in. A build that omits a major-version check runs `yarn cache clean` on Yarn 2+ (such as global Berry or Corepack default Yarn 4), deleting the shared cache Plug'n'Play projects execute from, and still passes every test. In addition, Table 1 (line 141) puts the command `yarn cache dir` in the `Where` column instead of a default Linux path, contradicting Design line 188 ("Its cache is then listed by its default place, with the reason `no-tool`"); without naming Yarn 1's Linux path (`~/.cache/yarn/v6`), an implementer scanning `~/.cache/yarn` mixes Yarn 1 with Yarn 2+'s `berry` folder.
PROPOSAL: Require `clean --caches` to verify `yarn --version` starts with `1.` before cleaning (reporting Yarn 2+ as `no rule` and running no cleanup), state Yarn 1's default Linux path (`~/.cache/yarn/v6`) in Table 1, and add a Yarn 2+ stand-in test to Test Plan AC-10.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (The caches, How a cache is cleaned), Acceptance Criteria (AC-10), Test Plan (AC-10)
EVIDENCE: Design (lines 180-182) defines busy detection as "no process of this user has the tool's name among the first words of its command line", exempting `run`, `start` and `test` for npm/pnpm/Yarn and counting "only its install commands" for Bun, while `uv` (line 135) has no busy check. Against the installed tools on this host, that rule fails in both directions. First, in `npm` 11.20.0 (`/opt/homebrew/lib/node_modules/npm/lib/npm.js:148-153`), `npm` overwrites `process.title` with `['npm'].concat(replaceInfo(remain)).join(' ').trim()`, which on Linux writes a single space-separated string (`"npm install"`) into `/proc/<pid>/cmdline`; splitting `/proc/<pid>/cmdline` on `\0` (as `plugins/vh-adlc/scripts/items/host.ts:24` does) misses a running `npm install` or `npm ci`, and `npx` (`/opt/homebrew/lib/node_modules/npm/bin/npx-cli.js`) initially runs as `node .../npx-cli.js` without `npm` in its command line. Second, `pnpm` 10.33.0 (`/opt/homebrew/bin/pnpm` resolves to `.../pnpm/bin/pnpm.cjs`) and Yarn 1 are Node scripts whose Linux `/proc/<pid>/cmdline` holds `node` followed by `.../pnpm.cjs` or `.../yarn.js`, not a word equal to `pnpm` or `yarn`. Third, on hosts where only `pip3` is installed (including this host, where `pip` is absent and only `pip3` is on `PATH`), Design line 172 looking only for `pip` reports `no-tool`, and running `pip` processes appear as `/usr/bin/python3 /usr/bin/pip3 install ...` or `python3 -u -m pip install ...`. Fourth, Design line 181 never lists Bun's install commands, leaving out `bunx` (a separate binary name), `bun x`, `bun i`, `bun add`/`a`, `bun remove`/`rm`, `bun update`, `bun ci`, `bun pm` and `bun create`, which all use `~/.bun/install/cache`. Fifth, `uv help cache prune` (uv 0.13.10) prunes "dangling cache entries and cached environments" (`environments-v2`) and waits only while another `uv` process holds the cache lock, not while a Python process launched by `uvx` or `uv run --with` runs from `~/.cache/uv/environments-v2`. Finally, matching "among the first words" without specifying executable basenames and interpreter wrappers also risks false positives on unrelated commands such as `git commit -m pnpm`, and Test Plan AC-10 (line 348) only tests "a real process with the tool's name, `npm run dev`, and the hook's own Bun", so a build that fails on all of these cases passes.
PROPOSAL: Define exact `/proc/<pid>/cmdline` matching per tool: split `\0` fields and split a space-separated single-field `argv[0]` for `npm`'s `process.title`; recognize interpreter wrappers (`node`, `env`, `python*`, `corepack`) with script basenames (`pnpm`, `pnpm.cjs`, `yarn`, `yarn.js`, `npm`, `npx`, `npx-cli.js`, `pip`, `pip3`, `python* ... -m pip`); list the exact Bun subcommands plus `bunx`; fall back to `pip3` when `pip` is absent; check `/proc` usage inside `~/.cache/uv` before `uv cache prune` (reusing `scanUsage` in `internal/clean/files.go:360`) or state the `uvx` limit; and add those process-line cases to Test Plan AC-10.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (The caches, How a cache is cleaned), Acceptance Criteria (AC-10, AC-11), Test Plan (AC-10, AC-11)
EVIDENCE: Design (line 183) states: "pnpm links when at least one file in the first 16 folders of its store has a second link. Where it copies or clones, its prune takes every stored file, so that store is only cleaned when the disk is low." In pnpm 10.33.0 (`/opt/homebrew/lib/node_modules/pnpm/dist/pnpm.cjs`, `prune` and `storePathRelativeToHome`), `pnpm store path` returns the versioned store directory (such as `~/.local/share/pnpm/store/v10`), whose direct subdirectories are `files/`, `index/`, `links/` and `tmp/`. Only `<storeDir>/files/` holds the 256 two-hex-digit buckets (`00`..`ff`) of content-addressed files that pnpm hardlinks into `node_modules` (`<storeDir>/index/` holds `.json` package index files that are never hardlinked, and `<storeDir>` has no regular files directly in its top-level directories). Following Design line 183 literally reads `<storeDir>`'s top-level subdirectories or `<storeDir>/index/`, sees no file with `nlink >= 2`, and misclassifies a hardlinking pnpm store as non-linking so weekly pruning never runs.
PROPOSAL: State in Design line 183 that the link check inspects the first 16 hex subdirectories under `<storeDir>/files/` (not top-level `<storeDir>` or `index/`), and construct Test Plan AC-10 and AC-11 fixtures with pnpm's actual `<storeDir>/files/<xx>/` and `<storeDir>/index/` layout.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design (The Go build cache), Acceptance Criteria (AC-13), Test Plan (AC-13)
EVIDENCE: Checking Design (lines 194-204) against Go 1.27.5 (`src/cmd/go/internal/cache/cache.go`) exposes three gaps. First, `PutExecutable` (`cache.go:319-333, 460-463, 598-624, 705`) stores `<out>-d` as a directory holding one executable file (`<out>-d/<executableName>`) and `copyFile` (`cache.go:705`) calls `os.Chtimes` on the inner file rather than the `-d` directory (while `markUsed` at `cache.go:321` updates the directory). Design never states that `-d` may be a directory while `-a` is always a regular file, nor that a `-d` directory's age must use the newest mtime of the directory and its inner file with child symlink/mount/owner checks before `RemoveAll`; Test Plan AC-13 (line 351) tests "an output that is a folder" without a corresponding Design rule and omits a `-d` directory with a fresh inner file or a `-a` directory. Second, Design line 202 ("An output (`-d`) stays while an index entry (`-a`) that stays names it") specifies neither the 173-byte `v1 <action> <output> ...` format (`cache.go:138-142`), handling of unreadable/malformed `-a` files, nor deletion order. If an implementer deletes old `-a` files in Pass 1 before deleting old unreferenced `-d` files in Pass 2, removing `<action>-a` triggers a cache miss in a concurrent `go build`, which rebuilds identical bytes and calls `Put` -> `copyFile`; `copyFile` (`cache.go:625-638`, and similarly lines 647-652 and 656-661) finds `<out>-d` already on disk with matching hash and returns `nil` without updating `<out>-d`'s mtime, so Pass 2 then deletes `<out>-d` while that build is still running and about to read `OutputFile(out)` (`cache.go:53-54`), failing AC-13. Third, `cache.go:118` uses lowercase hex (`[0-9a-f]{64}`), and Design line 200 requires skipping a subfolder or entry that is "a link, a mount or another user's", yet Test Plan AC-13 (line 351) tests only links and omits mount-point and other-owner cases, so a build that drops those two checks passes.
PROPOSAL: Specify in Design: match lowercase `[0-9a-f]{64}` for `-a` (regular file only) and `-d` (regular file or executable directory using newest mtime across directory and inner file, verifying inner entries before `RemoveAll`); parse the 173-byte `v1` `-a` record and delete unreferenced old `-d` entries (re-checking mtime before unlink) before deleting old `-a` entries so Pass 1 does not trigger `copyFile`'s no-chtimes reuse race (noting any residual concurrent-`Put` deduplication window); and add mount-point, other-owner, `-a`-as-directory and fresh-inner-file `-d` directory tests to Test Plan AC-13.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (The caches, How a cache is cleaned, Settings for a host), Acceptance Criteria (AC-07, AC-10, AC-14), Test Plan (AC-10, AC-14)
EVIDENCE: Four cache-cleaner inputs are missing or ambiguous in ways that cause two careful implementers to build visibly different behavior. First, Owner summary (line 56), Design (lines 186, 270) and AC-07 (line 317) require `clean --caches` and `status` to measure and display every cache found across all three tables (such as `maven 4.0 GiB (no rule)`), while AC-10 (lines 322-323) forbids running any command for Tables 2 and 3; yet Design gives no Linux paths for any of the 12 caches in Tables 2 and 3 (Cargo, Gradle, ccache, sccache, Composer, Maven, NuGet, Poetry, Yarn 2+, Go modules, Swift, Ruby), several of which have multiple Linux conventions (`~/.cache/yarn/berry` vs `~/.yarn/berry/cache`, `~/.local/share/gem` vs `~/.gem`, `~/.cache/org.swift.swiftpm`, `~/go/pkg/mod` vs `$GOPATH/pkg/mod`). Similarly, `npm config get cache` returns `~/.npm` on npm 11.20.0 while `npm cache clean --force` removes only `~/.npm/_cacache` (`@npmcli/config/lib/definitions/definitions.js:430`), so Design must state that `_cacache` is appended when measuring npm's cache. Second, Design line 221 says "Each name of the first table takes `off`", while line 217 uses `go: 48h` rather than Table 1's `Go build cache`; the exact `caches.yaml` keys for `Bun`, `Go build cache` and `Yarn 1` (`bun`, `go`, `yarn` vs `yarn1`) are undefined. Third, Design line 176 says the binary "waits at most 10 seconds for uv's lock" without naming `UV_LOCK_TIMEOUT` (present in uv 0.13.10 at `crates/uv-fs/src/lib.rs:887`; `uv cache prune --help` has no lock-timeout flag); an implementer who instead sets a 10-second command timeout kills legitimate large `uv cache prune` runs. Fourth, Test Plan AC-10 (line 348) checks neither `COREPACK_ENABLE_NETWORK=0` nor the 10-second uv lock timeout, so a wrong build that omits both passes every test.
PROPOSAL: Add the exact Linux default paths for Tables 2 and 3 (and `_cacache` for npm), list the exact seven `caches.yaml` keys (`uv`, `pnpm`, `bun`, `go`, `npm`, `pip`, `yarn`), specify `UV_LOCK_TIMEOUT=10` for `uv cache prune`, and verify `COREPACK_ENABLE_NETWORK=0` and `UV_LOCK_TIMEOUT=10` in Test Plan AC-10.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design (How a cache is cleaned, What a run does, What status shows), Acceptance Criteria (AC-05, AC-07, AC-10), Test Plan (AC-07, AC-10)
EVIDENCE: Unattended scheduling, failure handling and reporting leave five operational contracts undefined. First, Design line 179 specifies a cooldown only for "A weekly cache" ("at most once a week, or once a day while the disk is low"), leaving undefined the cooldown for Go (daily) and for low-disk-only caches (`npm`, `pip`, `Yarn 1`, non-linking `pnpm`); while a host remains below the disk minimum (for example due to Docker images), hourly `auto-clean.ts` runs would wipe `npm`, `pip` and `Yarn 1` every hour unless a 1-day cooldown applies (as Test Plan AC-10 line 348 implies with "a low disk a day and an hour after a run"). Second, Design does not state whether a manual or agent-invoked `vh-adlc clean --caches` (line 256) obeys the state-folder schedule (refusing to clean a cache pruned earlier that week or day) or cleans immediately, nor where "the state folder of the binary" (line 179) lives (`internal/clean/` currently has no state folder). Third, Design line 185 says a failing or timed-out tool "leaves that cache and goes on with the next", while Design line 274 and AC-07 say "A failed last run makes the result `left` ... and names the next command"; Design does not say whether a single tool failure makes `clean --caches` return `fail` (turning `status` to `left`) or `pass` with a per-cache note, nor which new finding code(s) beyond `caches-invalid` are added to `internal/report/codes.go` and `schema/vh-adlc.schema.json`. Fourth, Design line 248-249 and line 271 define one failure line per host (`build-2`) and a next command only for `no-binary`, leaving undefined how `auto-clean.ts` aggregates one host's `clean --caches` result with multiple checkouts' `clean` results (including later hourly runs when a failed checkout is not yet due) and what next command `status` prints for other failure codes (`caches-invalid`, `manifest-invalid`, `pid-namespace`, `timeout`, `unreadable`, `exit-<number>`). Fifth, Design line 275 says "Sizes are measured at most once a day" without specifying whether `clean --caches` or `auto-clean.ts` caches sizes across hourly runs so hourly runs do not overwrite cached sizes with zeros or walk tens of gigabytes every hour.
PROPOSAL: Specify in Design: the exact cooldown for daily and low-disk-only caches (at most once a day while disk is low), whether direct user/agent `vh-adlc clean --caches` obeys or bypasses the schedule and the binary's state-folder path, the `clean --caches` exit/result semantics and finding codes added to `internal/report/codes.go` and `schema/vh-adlc.schema.json`, how `auto-clean.ts` retains and aggregates per-checkout and cache failures plus the `status` next command for each failure code, and how daily cache-size measurements are reused across hourly runs.

CHECKS RUN
- `git rev-parse HEAD && git status --short && which go; go version; go env GOROOT`: exited 0; confirmed HEAD `cffd6f9253a51c346a564d046297f0e8a0088b2f`, clean tree, `/opt/homebrew/bin/go`, `go1.27.5 darwin/arm64`, `GOROOT=/opt/homebrew/Cellar/go/1.27.5/libexec` (stderr showed macOS sandbox `xcrun_db` Operation not permitted warnings on `/var/folders/<user>/`).
- `export TMPDIR=/tmp; git rev-parse HEAD && git status --short && which go && go version && go env GOROOT && ls -la internal/clean/ plugins/vh-adlc/scripts/items/ plugins/vh-adlc/scripts/host/`: exited 0; confirmed repository layout and clean working tree.
- `for cmd in uv pnpm bun npm pip pip3 yarn go cargo gradle ccache sccache composer mvn nuget poetry swift gem bundle; do ...`: exited 0; found `uv`, `pnpm`, `bun`, `npm`, `pip3`, `go`, `swift`, `gem`, `bundle` (no `pip`, `yarn`, `cargo`, `gradle`, `ccache`, `sccache`, `composer`, `mvn`, `nuget`, `poetry`).
- `uv --version && uv cache prune --help && pnpm --version && pnpm store prune --help && bun --version && bun pm cache --help && npm --version && npm cache --help && pip3 --version && pip3 cache --help`: exited 0; observed `uv 0.13.10`, `pnpm 10.33.0`, `bun 1.4.5`, `npm 11.20.0`, `pip 26.2.2`, and their cache subcommands and flags.
- `bun pm cache prune --help; uv cache dir --help; npm config get cache; pip3 cache dir; pnpm store path; bun pm cache`: exited 0; observed `npm config get cache` -> `~/.../.npm` (not `_cacache`), `pnpm store path` -> `<checkout>/.pnpm-store/v10`, `bun pm cache` -> `~/.bun/install/cache`, `pip3 cache dir` -> `~/Library/Caches/pip`.
- `ls -la .pnpm-store; env | grep -E '^(HOME|XDG_|PNPM|NPM|UV|BUN|PIP|GO)'`: exited 0; confirmed `pnpm store path` created no `.pnpm-store` folder in the checkout.
- `realpath /opt/homebrew/bin/pnpm /opt/homebrew/bin/npm /opt/homebrew/bin/pip3 /opt/homebrew/bin/uv /opt/homebrew/bin/bun`: exited 0; located `/opt/homebrew/lib/node_modules/pnpm/bin/pnpm.cjs`, `/opt/homebrew/lib/node_modules/npm/bin/npm-cli.js`, `pip3`, `uv`, `bun`.
- `python3 -c 'import inspect, pip._internal.commands.cache as c; ...'`: exited 0; verified `CacheCommand` (`ignore_require_venv = True`, removes `wheels`, `http`, `http-v2`, inherits from `Command` without `pip_self_version_check`).
- `node -e` inspecting `/opt/homebrew/lib/node_modules/pnpm/dist/pnpm.cjs`: exited 0; verified `prune` uses `storeDir/files`, `storeDir/index`, `storeDir/tmp`, `cacheDir/metadata*` and `pruneGlobalVirtualStore`, `createAutoImporter` tries `clone` before `hardlink` on non-Windows, and `storePathRelativeToHome` probes hardlinking via temp files.
- `grep -rn "_cacache\|npxCache\|flatOptions" /opt/homebrew/lib/node_modules/npm/...` and `node -e` on `npm/lib/npm.js`, `bin/npx-cli.js`, `lib/commands/exec.js`: exited 0; verified `flatOptions.cache = join(obj.cache, '_cacache')` (`@npmcli/config/lib/definitions/definitions.js:430`), `fs.rm(cachePath, { recursive: true, force: true })` (`npm/lib/commands/cache.js:143`), `process.title = ['npm'].concat(replaceInfo(remain)).join(' ').trim()` (`npm/lib/npm.js:148-153`), and `npx-cli.js` rewriting argv to `npm exec`.
- `uv help cache && uv help cache prune`, `uv help run`, `uv help tool`, and `python3` binary string inspection of `/opt/homebrew/Cellar/uv/0.13.10/bin/uv`: exited 0; verified `uv cache prune` prunes dangling entries and cached environments (`environments-v2`), blocks on the cache lock without a CLI timeout flag, and supports `UV_LOCK_TIMEOUT` (`crates/uv-fs/src/lib.rs:887`).
- `strings /opt/homebrew/Cellar/bun/1.4.5/bin/bun | grep -iE 'cache prune|max-age|BUN_INSTALL_CACHE'`: exited 0; verified `bun pm cache prune --max-age <days>` and `BUN_INSTALL_CACHE_DIR`.
- `ls -la plugins/vh-adlc/hooks/ tests/vh-adlc/items/ && cat plugins/vh-adlc/hooks/hooks.json`: exited 0; verified hook commands and timeouts.
- `grep -rn "XDG_STATE_HOME\|UserConfigDir\|UserCacheDir\|state" internal/ cmd/` and `grep -rn "vh-adlc clean" plugins/ docs/ --exclude-dir=specs --exclude-dir=internal`: exited 0; verified `internal/clean` has no state folder and located all `vh-adlc clean` references.
- `grep -n "setTitle\|process\.title" /opt/homebrew/lib/node_modules/npm/lib/npm.js && grep -niE "yarn|caches\.yaml|lock|state folder|trim\.txt|first 16" docs/specs/automatic-cleanup.md && git status --short`: exited 0; verified exact line numbers and confirmed the checkout remained clean.
- Read directly: `plugins/vh-adlc/references/{review-protocol,authority,clean,items}.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, cached `conventions/feature-documents.md` and `guides/humanize-prose.md` at `bccc0899925ba4e1a1d1ea801b500160d6a982e1`, `docs/specs/{automatic-cleanup,host-limits}.md`, `internal/clean/{clean,files,host}.go`, `internal/report/codes.go`, `cmd/vh-adlc/main.go`, `schema/vh-adlc.schema.json`, `plugins/vh-adlc/scripts/{ensure-vh-adlc.sh,host/capacity.sh}`, `plugins/vh-adlc/scripts/items/{hook,finish,status,host,start,adopt,cli,item}.ts`, `tests/vh-adlc/items/{status,hooks,finish}.test.ts`, `docs/{reference/compatibility,reference/cli,reference/operations,concepts/authority,get-started/installation,user-guides/configuring-a-repository,user-guides/workflows}.md`, `/opt/homebrew/lib/node_modules/npm/lib/commands/cache.js`, and Go 1.27.5 `src/cmd/go/internal/{cache/cache.go,cache/default.go,cache/hash.go,clean/clean.go,work/exec.go}`.
- Could not check: Yarn 1 / Yarn 2+ binaries (not installed on this host), Linux-only runtime behavior of `/proc/<pid>/cmdline`, `ps`, `os.OpenRoot` and `vh-adlc clean`, external web documentation pages cited in Sources (offline sandbox), and test suites (not run per dispatch instruction).

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (The command, What a run does), Acceptance Criteria (AC-12)
EVIDENCE: This traces to the R-3 F-07 fix adding Design (`The command`, lines 202-215). Two contracts conflict with `internal/clean/clean.go` and leave implementers guessing. First, `internal/clean/clean.go:184-187`, `internal/clean/clean_test.go:140, 171, 301-303` and `plugins/vh-adlc/references/clean.md:43-44` return `result: "answered"` for `--dry-run` and `result: "pass"` for an applied `clean` run. Design line 209 instead puts `answered` for "The Go cache was cleaned, switched off or is not there" with no `pass` row, while Design line 252 specifies checking `result: "answered"` on `--dry-run` and does not state which result (`pass` or `answered`) succeeds on an applied run of `clean --caches` vs plain `clean`. Second, `internal/clean/clean.go:89-91, 199-229` begins `Clean()` with `refuse(ctx, o)`, which checks Linux (`unsupported-platform`), non-root (`running-as-root`), initial PID namespace (`pid-namespace`) and `git --version` >= 2.45 run in `o.Repo` (`git-too-old` or `error`). Design (`The command`) never says which of those refusals apply to `clean --caches`. Routing `--caches` through `refuse()` starts `git --version` in `o.Repo` (violating AC-12 "no other tool is started" and line 204 "reads no repository") and fails with `pid-namespace` inside sandboxed sessions even though `--caches` never reads `/proc` or calls `kill`. Skipping `refuse()` altogether lets `clean --caches` run on macOS against hardcoded Linux paths (contradicting `docs/reference/cli.md:105` and Scope line 124) and run as root (contradicting `clean.go:206-208`).
PROPOSAL: State in Design (`The command`) that `clean --caches` returns `answered` on `--dry-run` and `pass` when applied (matching `clean` and `references/clean.md:43-44`), or state explicitly if applied `--caches` returns `answered` and align `auto-clean.ts` and `references/clean.md` to match. State explicitly that `clean --caches` keeps the Linux (`unsupported-platform`) and non-root (`running-as-root`) refusals and skips the PID-namespace and Git-version checks.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (The Go build cache, Settings for a host), Test Plan (AC-12)
EVIDENCE: This traces to the R-3 F-01 fix. Design (`The Go build cache`, lines 138-139) states that the Go cache place comes from `~/.config/go/env` or else `~/.cache/go-build` and that "no variable of the chat is read, so no repository can choose the folder", and Design (`Settings for a host`, line 218) names `~/.config/vh-adlc/caches.yaml`. In the existing codebase, however, `internal/clean/clean.go:55-60` sets `Host.ConfigDir` from `os.UserConfigDir()` (which reads `XDG_CONFIG_HOME` on Linux), and `internal/clean/host.go:55` reads `host.yaml` from `filepath.Join(p.ConfigDir, "vh-adlc", "host.yaml")`. Test Plan AC-12 (line 362) sets `GOCACHE`, `GOENV`, `XDG_CACHE_HOME` and `NPM_CONFIG_CACHE`, omitting `XDG_CONFIG_HOME`. An implementer who reuses `Host.ConfigDir` for `go/env` and `caches.yaml` (matching `host.go:55`) lets a chat or repository setting `XDG_CONFIG_HOME` choose `GOCACHE` or disable cleanup while passing Test Plan AC-12.
PROPOSAL: Note in Design that `clean --caches` reads `~/.config/go/env` and `~/.config/vh-adlc/caches.yaml` directly from the home folder rather than `Host.ConfigDir` (`os.UserConfigDir()`), and add `XDG_CONFIG_HOME` to the environment variables tested in Test Plan AC-12.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan (AC-16)
EVIDENCE: This traces to the new AC-16 added since `cffd6f92`. Design (`The command`, line 214) states "The sizes are in the report also when it fails", and AC-16 (line 344) requires the cache sizes to be reported "in a dry run and in a failed run too." In existing `internal/clean/clean.go:96-110`, early failures return through `stop(err)`, which calls `report.New(cleanCommand, report.Fail, ...)` and leaves `Data` as `nil`. Test Plan AC-16 (line 366) checks all folders in the table, none of them, and one unreadable folder, but checks neither a `--dry-run` nor a failed run (`cache-refused` or `caches-invalid`); Test Plan AC-13 (line 363) and AC-14 (line 364) do not assert cache sizes on those failures either. A build that returns `data: null` on `cache-refused` or `caches-invalid` passes every Test Plan check while failing AC-16.
PROPOSAL: Add `--dry-run` and a failed run (`cache-refused` or `caches-invalid`) to Test Plan AC-16 and assert that the cache sizes are still present in the report.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (What a run does, What status shows), Acceptance Criteria (AC-07), Test Plan (AC-07)
EVIDENCE: This traces to the R-3 F-07 fix adding per-part failure aggregation and next commands. Two host-state cases in `auto-clean.ts` and `status` break when implemented as written. First, Design line 271 tells the user how to turn off repository cleanup ("no `.vh-adlc/cleanup.yaml` for the folders of a repository"), and lines 238 and 245 run plain `clean` only for checkouts that still exist and still have `.vh-adlc/cleanup.yaml` on their default branch. Because line 254 says only "A part's new result replaces its old one", line 282 says a host is failed "when the last run of any part failed", and AC-07 (lines 333-334) says a failed part keeps `status` at `left` "until that part succeeds", a checkout that fails (such as `manifest-invalid`) and is then deleted or has `.vh-adlc/cleanup.yaml` removed never runs again and leaves `status` permanently `left`. Second, Design lines 279 and 287 show `no-binary -> bash <plugin directory>/scripts/ensure-vh-adlc.sh` for a remote host (`build-2`) under `status --hosts`. In `plugins/vh-adlc/scripts/items/remote.ts:33-38`, `status --hosts` bundles `cli.ts` locally and pipes it to `ssh <host> "bun run - ..."`. The remote `status` process has no `import.meta.dir` for the remote host's installed plugin directory, and the local host only knows its own plugin path (for example a macOS path when querying Linux `build-2`), while Design line 253 does not record the plugin directory in the state file written by `auto-clean.ts`.
PROPOSAL: State in Design (`What a run does`) that `auto-clean.ts` removes stored per-checkout results for checkouts that no longer exist or no longer have `.vh-adlc/cleanup.yaml` on their default branch (and cover that case in Test Plan AC-07), and that `auto-clean.ts` saves its own plugin directory (or `ensure-vh-adlc.sh` path) in the host state file when recording `no-binary` so `status --hosts` prints the remote host's actual path.

CHECKS RUN
- `git rev-parse HEAD && git status --short && git log --oneline -n 10 && git diff --stat cffd6f9253a51c346a564d046297f0e8a0088b2f..HEAD` (and with `TMPDIR=/tmp`): exited 0; confirmed `HEAD` is `c9e8e3474e912f3a627668312f0b3207ae6ad17a`, working tree clean, and only `docs/specs/automatic-cleanup.md` changed since `cffd6f9253a51c346a564d046297f0e8a0088b2f` (`208 insertions(+), 124 deletions(-)`). Stderr emitted macOS sandbox `xcrun_db` Operation not permitted warnings on `/var/folders/<user>/`.
- `TMPDIR=/tmp git diff cffd6f9253a51c346a564d046297f0e8a0088b2f..HEAD -- docs/specs/automatic-cleanup.md`: exited 0; inspected the complete diff since R-3.
- `go version && go env GOROOT && ls -la /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cache/ && ls -la internal/clean/ internal/report/ plugins/vh-adlc/scripts/items/`: exited 0; confirmed Go `go1.27.5 darwin/arm64`, `GOROOT=/opt/homebrew/Cellar/go/1.27.5/libexec`, Go cache source files, and repository file layout.
- `grep -rn "go/env\|GOENV\|readEnvFile\|initEnvCache" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cfg/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/envcmd/`: exited 0; located Go's `go/env` file reader and writer.
- `grep -rn "Trim(\|\.Close(\|trim\.txt\|GOCACHE" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/cache/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/work/ /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/main.go`: exited 0; verified `Trim()`, `Close()`, and `trim.txt` handling in Go 1.27.5.
- `grep -rn "os\.OpenRoot\|RemoveAll\|Remove(" internal/clean/`: exited 0; verified `os.OpenRoot` usage in `internal/clean/files.go` and `internal/clean/siblings.go`.
- `grep -rn "GetMmap\|GetFile\|GetBytes\|\.Get(" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/`: exited 0; verified cache read callers across `cmd/go/internal/`.
- `grep -rn "vh-adlc clean\|cleanup\.yaml\|--caches\|hooks\|items\.yaml\|trimpath\|work items" docs/concepts/authority.md docs/get-started/installation.md docs/user-guides/configuring-a-repository.md docs/user-guides/workflows.md docs/reference/operations.md`: exited 0; checked current documentation wording against AC-15.
- `grep -n "GOCACHE" /opt/homebrew/Cellar/go/1.27.5/libexec/src/cmd/go/internal/envcmd/env.go && grep -n "report\.Pass\|report\.Answered" internal/clean/clean_test.go && grep -niE "capacity\.sh|low-space|disk is low|busy|no-tool|first table|other two tables|weekly|tool-caches|host-limits" docs/specs/automatic-cleanup.md`: exited 0; verified `report.Pass` vs `report.Answered` assertions in `internal/clean/clean_test.go` and confirmed no stale removed-cache references remain outside the Review Log.
- `TMPDIR=/tmp git status --short`: exited 0 with no changed files; confirmed the checkout remained clean.
- Read directly: `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, cached `conventions/feature-documents.md` and `guides/humanize-prose.md` at `bccc0899925ba4e1a1d1ea801b500160d6a982e1`, `docs/specs/automatic-cleanup.md`, `docs/specs/host-limits.md`, `internal/clean/{clean,files,host}.go`, `internal/report/codes.go`, `cmd/vh-adlc/main.go`, `schema/vh-adlc.schema.json`, `plugins/vh-adlc/scripts/items/{status,hook,host,cli,finish,item,start,adopt,remote}.ts`, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`, `plugins/vh-adlc/hooks/hooks.json`, `plugins/vh-adlc/references/{clean,authority,items}.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/reference/{cli,compatibility}.md`, and Go 1.27.5 `src/cmd/go/internal/{cache/cache.go,cache/default.go,cache/hash.go,cfg/cfg.go,envcmd/env.go,clean/clean.go}`.
- Could not check: Linux-only runtime behavior of `vh-adlc clean`, `os.OpenRoot`, `ps` and remote `ssh` status, third-party cache tools not installed on this host (Cargo, Gradle, Maven, NuGet, Composer, ccache, sccache, Poetry, Yarn), external URLs in Sources (offline sandbox), and test suites (not run per dispatch instruction).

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
