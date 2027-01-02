---
status: draft
status_description: "Being specified; review R-1 is applied, those changes and the Go cache rule are unreviewed, and three questions wait for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/531
goal: "A Linux host frees old Go cache entries and the folders killed runs left without a request, and status says what went and what still holds room."
covers:
  - internal/clean/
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
  - docs/user-guides/workflows.md
  - docs/reference/cli.md
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/items/
---

# Plan: Automatic cleanup

`vh-adlc clean` learns to trim the Go build cache, and the hooks that already end finished work run it once a day or when
room gets low. `status` shows what went, what no rule matched, and which processes keep finished work in place.

## Context

### Owner summary

Today `vh-adlc clean` runs only when you ask or when a session is already stuck. One project measured what fills its
disks. The Go build cache comes first, with 30 to 84 GB per machine per day. Worktrees come next, then Docker images, and temporary
folders last.

Two things change, on Linux.

First, a project can add one line to `.vh-adlc/cleanup.yaml` that lets `clean` remove Go cache entries nobody used for a day. Go
itself waits five days. When the disk has too little room for new work, three hours is enough. On a machine that
fills fast, that second limit does most of the work. Go makes the entries again when it needs them, so the cost is a slower first build after a
pause. I have no measured time for that yet. The cache is shared, so one project's line counts for all your Go projects on
that machine.

Second, the cleanup runs by itself. The plugin's hooks start it in the background when a chat starts or ends a turn: once a
day, or at most hourly when room is low. Chats do not wait for it. It only runs for projects where work was
started with `start` or `adopt` on that machine, and that have both settings files on their default branch.

The rules for other folders stay as they are. Of the 1,466 old folders that one project removed by hand, almost none matched a rule, so this would not have
removed them. `status` will show how many such folders there are and how big they are. Giving each session a temporary folder that the
cleanup already knows is a separate next step. Docker images, and folders beside a repository, still go only when you ask or not at all.

You also asked about programs that finished work leaves running. This version names them, with age and
memory, and stops none: a program that quietly waits for something looks the same as a forgotten one.

The main risk is a folder that matches a rule, is old and not open, but is still wanted. That risk exists
today, and grows because nobody looks first.

Three decisions are yours, under Open Questions. [Host limits](host-limits.md) has to ship before this. Nothing is built. One review is applied, and
no reviewer has read the changes.

### Background

**Harm.** A full disk stops every session on a host until somebody notices and cleans up. [Host cleanup](host-cleanup.md) records one
such stop, and the room fills again every day.

**The simplest alternative** is a daily `cron` line with `vh-adlc clean`, and one with `find` for the Go cache. It needs no code. It has to be
installed on every host and for every checkout, knows nothing of low room, and its result is not in `status`. The hooks are already on each host that runs
chats, and already start background work.

**What fills a disk**, in one project that measured it on 2027-01-02:

| What | How much | In this document |
| --- | --- | --- |
| Go build cache | 30 to 84 GB per host per day | The new rule |
| Worktrees with their own `node_modules` | About 1 GB each, more than 130 per host | No change. They go when `finish` ends the item |
| Unused Docker images | Third | Out |
| Temporary folders | 1,466 folders, 27.7 GB, mostly in a few large ones | The existing rules run by themselves; the rest is counted |

Of those 1,466 folders, about half came from the project's own scripts and lacked a rule. 317 were plain `tmp.*` folders, about 50 were Go
test folders, and agents had made up the names of the others.

**How Go trims its cache.** It renews the time of an entry when it uses it, at most once an hour. Once a day it removes entries
not used for five days (`src/cmd/go/internal/cache/cache.go`, `mtimeInterval` and `trimLimit`, Go 1.27.5). So an entry whose time is three hours old was
not used for at least two hours. In the measured project, removing entries after 45 minutes broke running builds.

| What exists | Where |
| --- | --- |
| The hooks start `finish --ready` in the background, one at a time for each checkout, and log it | `plugins/vh-adlc/scripts/items/hook.ts`, `background()` |
| `clean` checks owner, age and use of each entry, and prints a report with `removed`, `kept`, `freed_bytes` and `unmatched` | `plugins/vh-adlc/references/clean.md` |
| `clean` runs on Linux only | `internal/clean/clean.go:203-205` |
| An agent may run `clean` when you ask or when the session is blocked on space | `plugins/vh-adlc/references/authority.md`, row "Run `vh-adlc clean`" |
| `finish` keeps a worktree that a process works in, and prints only the process numbers | `plugins/vh-adlc/scripts/items/finish.ts:217` |
| `finish` removes nothing of an item when anything keeps it, so its `node_modules` stay too | `plugins/vh-adlc/scripts/items/finish.ts`, `examine()` and `finish()` |

## Scope

In:

- `go_cache` in `.vh-adlc/cleanup.yaml`;
- the plain `clean` from the existing hooks;
- its result in `status`, with what no rule matched;
- names, age and memory of the processes that hold finished work.

Out:

- `--compose`, `--kind`, `--siblings` and `--older-than` in the automatic run, and any rule for Docker images.
- A rule for `tmp.*` or other folders that no project can name. A temporary folder for each session, set by the
  hook at its start, is the better answer. It needs its own issue, because it is not known whether sub-agents get it, and
  no way was found for Codex.
- Removing `node_modules` from a worktree that `finish` keeps. What keeps it may be using them.
- macOS, see Q3.
- Stopping any process, see Q2.
- A service or timer of its own. The hooks cover Claude Code and Codex; other clients have no hooks from the plugin.

## Design

[Host limits](host-limits.md) lands first, because this uses its `capacity.sh --no-load`.

### The Go build cache

```yaml
go_cache: {max_age: 24h}
```

- Without the line, `clean` leaves the cache alone. `go_cache: {}` means 24 hours. Less than 3 hours is refused.
- `clean --low-space` uses 3 hours instead of the declared age. It changes no other rule.
- The folder is the one that `go env GOCACHE` names, asked from the home folder so that a repository cannot choose it. Without Go, the report has the
  note `go-absent`.
- The folder must belong to the user, be no symbolic link and hold Go's `trim.txt`. Otherwise it stays, with the reason in the report.
- Only entries in Go's 256 subfolders go, with names that end in `-a` or `-d`, as in Go's own trim. The fuzz cache and everything
  else stay.
- There is no check whether a process has an entry open. Go makes none either; the minimum age does that work.
- The report has one line for the whole cache, with the number of entries and the bytes.

With several projects on a host, the shortest age counts, because the cache is shared. An age of a day still leaves one to two days of
growth on the disk. Removing entries also removes the test passes that Go saved in them.

An older binary refuses a manifest with `go_cache`, as it did with `siblings`. So a project adds the line after every host that uses the repository has the new binary.

### When it runs

The hooks for the start of a chat and the end of a turn start one background script, `auto-clean.ts`, when the host runs Linux,
no other automatic cleanup runs there, and the last look was more than an hour ago. The hook itself reads
one small file for that. The chat may be in any repository, because a full disk holds up every chat on the host.

`start` and `adopt` note the checkout they work for in the state folder of the items. The note stays when the item ends. The script goes
through the noted checkouts one after another. A checkout counts when:

- it is still there; and
- its default branch, as last fetched, has `.vh-adlc/items.yaml` and `.vh-adlc/cleanup.yaml`.

The record that the hook itself writes for a worktree without one adds no note. So opening a chat in a repository somebody else wrote never
starts its cleanup rules.

For each checkout it runs `clean` when the last run was a day or more ago. It also runs when `capacity.sh --no-load` reports too little room
for `/tmp`, the home folder or the checkout, and then adds `--low-space`. Otherwise it does nothing.

### What it does

1. It gets the binary from `scripts/ensure-vh-adlc.sh --offline`, which accepts only one that matches the plugin's lock file. Without one, nothing
   runs. It downloads nothing.
2. It runs `clean --dry-run`. It goes on only after exit code 0 and a valid report with the result `answered`.
3. It runs `clean` with the same options.
4. It writes the time, the number of things removed, the bytes freed and the unmatched count and size to the state folder. Names of folders are not kept.

Anything else ends the run for that checkout, with one code: that of the report's first finding, or `no-binary`, `timeout` or `unreadable`. Each call may take ten minutes.
The next try is a day later, or an hour later when room is low. Nothing of this reaches the chat.

### What becomes automatic

| Action | After this change |
| --- | --- |
| Plain `clean` and `--low-space` by the hooks, under the conditions above | Automatic |
| Plain `clean` by an agent | As today: you asked, or the session is blocked on space. In the second case it may add `--low-space` |
| `--siblings` | As today: you asked for cleanup |
| `--compose`, `--kind` | As today: you asked for that option |
| Stopping a process, removing anything by hand | As today: never under this rule |

The `clean` row of the authority table gets the first two lines. An agent gets no other new permission.

To switch it off for one repository, remove `.vh-adlc/cleanup.yaml` from the default branch. Switching the hooks off stops it everywhere.

### What status shows

```text
Cleaned (2)
  build-1  today 14:10: 31.2 GiB; in 30 days 412 GiB. No rule matched 64 things in /tmp, 2.1 GiB
  build-2  failed yesterday 09:02: no-binary -> bash <plugin directory>/scripts/ensure-vh-adlc.sh
```

There is one line for each host and checkout of the repository that `status` is about. A failed last run makes the result `left`, because
somebody has to look, and names the next command: the one above for `no-binary`, else `vh-adlc clean --dry-run`. A successful run changes nothing in the
result. macOS hosts say `cleanup runs on Linux only`.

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

### Choices made here

- The cache rule is a line in the manifest and not built in, because nothing may go that no project declares.
- One automatic cleanup at a time on a host, because the cache and the Go rules are the same for every checkout.
- The dry run stays, although nobody reads it: it stops the run before anything goes when a finding fails.

## Acceptance Criteria

- [ ] AC-01: On Linux, a chat's start or end of turn in any repository starts the cleanup for every noted checkout that was not cleaned
  for a day. A matching, old, unused folder is gone afterwards without any request.
- [ ] AC-02: Within the day it does not run again, unless the disk check is blocked; then it runs at most once an hour, with `--low-space`. A busy
  processor does not count as blocked.
- [ ] AC-03: `start` and `adopt` note the checkout, and the note outlives the item. A record the hook writes by itself adds none. Nothing runs for a checkout
  without a note or without either of the two files on the default branch. Nothing runs on macOS.
- [ ] AC-04: The automatic run never passes `--compose`, `--kind`, `--siblings` or `--older-than`. Entries that need an option, are too young or are in use stay.
- [ ] AC-05: `clean` is applied only after a dry run with exit code 0, a valid report and the result `answered`. In every other case nothing is removed.
- [ ] AC-06: The hook does not wait for the cleanup and prints nothing about it, also when the binary is missing, hangs or fails. Two
  chats that start together give one run.
- [ ] AC-07: `status --hosts` shows for each host the last run, the room freed in the last 30 days and what no rule matched. A failure shows its
  code and next command and gives `left`. A successful run leaves the result as it was.
- [ ] AC-08: `finish` and `status` name each process that holds a finished item by program, number, age, memory and CPU time, on Linux and macOS, and never
  show its arguments. No process is stopped.
- [ ] AC-09: Only a binary that matches the plugin's lock file runs, and nothing is downloaded. Without one, `status` shows `no-binary`.
- [ ] AC-10: With `go_cache`, `clean` removes the cache entries older than the declared age, or than 3 hours with `--low-space`, and nothing else in the
  folder. Without the line, with an age under 3 hours, or in a folder that fails a check, it removes no entry.
- [ ] AC-11: The authority table and its page for readers, the clean and items references, the clean skill, and the installation, command, operations and workflow
  pages say what is automatic, what needs a request and what `go_cache` covers. The compatibility page says what an update turns on, how to switch it off, that Codex asks to trust
  the hooks again, and that every host needs the new binary before the line is added.

## Test Plan

Tests of the script use a state folder, repositories with a local remote, a platform that the test passes in, and a stand-in for the binary that records its arguments. Times
are set in the saved file, so no test waits.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/items/auto-clean.test.ts`, for both hooks, from a chat in an unrelated repository without items, with two noted checkouts that are both cleaned. By hand on one Linux host: a real folder that matches a rule goes after a chat starts; the transcript and the `status` output are kept |
| AC-02 | The same file: 23 and 25 hours after a run; 59 and 61 minutes after one with a blocked disk; a high load with enough room gives no run |
| AC-03 | The same file: an item that started and finished before the first look still counts; a client's own worktree of a repository with both files gives no call; one case for each missing condition |
| AC-04 | The same file: the exact arguments of both calls. The binary's own tests already cover young, used and flagged entries |
| AC-05 | The same file: dry runs that answer `fail`, `error`, `answered` with exit code 1, broken JSON and nothing in time. Each is the only call, and each code is saved |
| AC-06 | `tests/vh-adlc/items/hooks.test.ts`, with Linux passed in: the hook ends with empty output while the stand-in still waits, when it is missing and when it fails; two hooks at once give one call |
| AC-07 | `tests/vh-adlc/items/status.test.ts`: the totals leave out a run of 31 days ago; a successful run keeps `clean`; a failed one gives `left` with its command; a macOS host |
| AC-08 | `tests/vh-adlc/items/finish.test.ts`, on Linux and macOS: a real process started in the worktree with a secret-looking argument. The text has all five fields and not the argument or the program's folder, and the process still runs |
| AC-09 | `auto-clean.test.ts`: another `vh-adlc` first on `PATH` and an empty cache. It is not started, no download is tried, and the code is saved |
| AC-10 | `internal/clean`, with a made-up cache: entries just under and over 24 and 3 hours, the fuzz folder, `trim.txt`, an unknown file, a linked folder, one without `trim.txt`, ages of `2h59m` and `3h`, no Go. By hand on one Linux host: a build that runs during `clean --low-space` passes, and the next build of a trimmed project passes, with its time noted |
| AC-11 | The implementation reviewer reads the pages against the criterion |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May the automatic cleanup be on without a new setting?

**Recommendation:** A. You asked for a cleanup nobody has to ask for, and both files were added on purpose by the project. The Go cache still needs its own line.

| Option | You get | It costs |
| --- | --- | --- |
| **A. On where a project has both files** | It works on every Linux machine after the update | Folders go without anybody seeing the plan, also in projects of other users of the plugin |
| **B. Off until a line in the settings turns it on** | Each project chooses | You add the line everywhere, after updating the plugin on every machine |

**Why this is yours:** it lets the plugin delete files without a request, for everybody who uses it.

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

## Sources

- [Issue #531](https://github.com/michielvha/vh-adlc/issues/531): the request.
- [mac-tidy](https://github.com/Jaffar17/mac-tidy), MIT: the idea of a cleanup that runs by itself.
- [Go issue 22990](https://go.dev/issue/22990): why Go keeps cache entries for five days.
