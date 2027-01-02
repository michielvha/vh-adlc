---
status: draft
status_description: "Being specified; no review yet, and three questions wait for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/531
goal: "A Linux host removes what killed runs left in its temporary folders without a request, and status says what went and which processes hold finished work."
covers:
  - plugins/vh-adlc/scripts/items/auto-clean.ts
  - plugins/vh-adlc/scripts/items/hook.ts
  - plugins/vh-adlc/scripts/items/host.ts
  - plugins/vh-adlc/scripts/items/finish.ts
  - plugins/vh-adlc/scripts/items/status.ts
  - plugins/vh-adlc/scripts/items/cli.ts
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/clean.md
  - plugins/vh-adlc/references/items.md
  - plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/concepts/authority.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/items/
---

# Plan: Automatic cleanup

The hooks that already end finished work also run the plain `vh-adlc clean`, once a day or when room gets low.
`status` shows what it removed, and names the processes that keep finished work in place.

## Context

### Owner summary

Killed test runs and builds leave folders in `/tmp`. `vh-adlc clean` can remove them, but only when you ask or when
a session is already stuck. On one of your machines 1,466 old folders had to go by hand.

After this change the cleanup runs by itself on Linux. The plugin already runs a short hook when a chat starts and
when it ends a turn. That hook will also start `clean` in the background, once a day. When a disk has too little room
for new work, it may run once an hour. Your chats do not wait for it.

The rules for what may go stay the same. Only folders go that the project names in `.vh-adlc/cleanup.yaml` or that
Go builds leave, past their minimum age, and not in use. Docker projects, kind clusters and folders beside
a repository still go only when you ask.

It runs for a project only when the machine has or had a work item of it, and the project has both
`.vh-adlc/items.yaml` and `.vh-adlc/cleanup.yaml` on its default branch. Nothing else is touched.

`status --hosts` will show for each machine when it last cleaned, how many things went and how much room that gave.

It does nothing on a Mac, because `clean` itself works only on Linux. A machine where no chat runs is not
cleaned either.

The third part of your request was about programs that finished work leaves running, such as a dev server. They
keep a worktree and its memory in use. This version names them, with their age and memory, and stops nothing. A program
that quietly waits for something looks the same as a forgotten one, and I found no test that tells them apart.

The main risk is a folder that is old, matches a rule and is not open at that moment, but is still wanted. That
risk exists today. It becomes larger because nobody looks at the plan first.

Three decisions are yours, under Open Questions: whether this is on without a setting, whether naming programs is
enough for now, and whether the Mac can wait.

The limits for new work are a separate document that can ship first: [host limits](host-limits.md). Nothing is built, and
nobody has reviewed this text.

### Background

**Harm.** Leftovers fill a temporary folder until every session on the host stops, and somebody has to notice and
clean up. [Host cleanup](host-cleanup.md) records one such stop. The leftovers return with every killed run.

**The simplest alternative** is a daily `cron` line with `vh-adlc clean` on each host. It needs no code. It has to be
installed on every host and for every checkout, it uses whatever binary is on the `PATH`, and its result is not in
`status`. The hooks are already on each host that runs chats, and they already start background work.

| What exists | Where |
| --- | --- |
| The hooks start `finish --ready` in the background, one at a time for each checkout, and log it | `plugins/vh-adlc/scripts/items/hook.ts`, `background()` |
| `clean` checks owner, age and use of each entry, and prints a report with `removed`, `kept` and `freed_bytes` | `plugins/vh-adlc/references/clean.md` |
| `clean` runs on Linux only | `internal/clean/clean.go:203-215` |
| An agent may run `clean` when you ask or when the session is blocked on space | `plugins/vh-adlc/references/authority.md`, row "Run `vh-adlc clean`" |
| `finish` keeps a worktree that a process works in, and prints only the process numbers | `plugins/vh-adlc/scripts/items/finish.ts:217` |

The issue does not say whether the 1,466 folders matched a rule. Folders that no rule names stay, and `clean` counts
them as `unmatched`.

## Scope

In:

- the plain `clean` from the existing hooks;
- its result in `status`;
- names, age and memory of the processes that hold finished work.

Out:

- `--compose`, `--kind`, `--siblings` and `--older-than` in the automatic run.
- New rules for what is a leftover, and guesses about folders no rule names.
- macOS, see Q3.
- Stopping any process, see Q2.
- A service or timer of its own. The hooks cover Claude Code and Codex; other clients have no hooks from the plugin.

## Design

### When it runs

The hooks for the start of a chat and the end of a turn start one background script, `auto-clean.ts`, when the host runs Linux
and no other automatic cleanup runs there, and the last look was more than an hour ago. The hook itself reads
one small file for that. The chat may be in any repository, because leftovers in `/tmp` hold up every chat on the host.

The script goes through the checkouts one after another. A checkout counts when:

- a work item on this host names it, or an earlier automatic run cleaned it;
- it is still there; and
- its default branch, as last fetched, has `.vh-adlc/items.yaml` and `.vh-adlc/cleanup.yaml`.

So opening a chat in a repository somebody else wrote never starts its cleanup rules. Somebody must first have started work there
on this host.

For each checkout it runs `clean` when the last run was a day or more ago, or when
`capacity.sh --no-load` reports too little disk room for `/tmp` or the checkout. Otherwise it does nothing.

### What it does

1. It gets the binary from `scripts/ensure-vh-adlc.sh`, which checks it against the plugin's lock file. It never uses an
   unchecked one from `PATH`.
2. It runs `clean --dry-run`. A failing finding ends the run for that checkout.
3. It runs `clean`, without any other option.
4. It writes the time, the number of things removed, the bytes freed and the codes of any findings to a file in the state folder of the
   items. Names of folders are not kept.

Each call may take ten minutes and is then stopped. A failure is written down and tried again the next day, or the
next hour when room is low. It never reaches the chat.

### What becomes automatic

| Action | After this change |
| --- | --- |
| Plain `clean` by the hooks, under the conditions above | Automatic |
| Plain `clean` by an agent | As today: you asked, or the session is blocked on space |
| `--siblings` | As today: you asked for cleanup |
| `--compose`, `--kind` | As today: you asked for that option |
| Stopping a process, removing anything by hand | As today: never under this rule |

The authority table gets one sentence in its `clean` row: the hooks may run the plain form, on a host and in a
repository that meet the conditions. What turns it on is the pair of files on the default branch. It grants an agent nothing new.

To switch it off for one repository, remove `.vh-adlc/cleanup.yaml` from the default branch. Switching the hooks off stops it everywhere.

### What status shows

```text
Cleaned (2)
  build-1  today 14:10: nothing to remove; in 30 days 212 things, 9.4 GiB
  build-2  failed yesterday 09:02: manifest-invalid -> vh-adlc clean --dry-run
```

There is one line for each host and checkout of the repository that `status` is about. A failed last run makes the result `left`, because
somebody has to look. A successful one changes nothing in the result. macOS hosts say `cleanup runs on Linux only`.

### Processes that hold finished work

`finish` and `status` already list what keeps a finished item. They print `in use by process 4711`. They will print:

```text
in use by node (process 4711, 3 days, 410 MB, 0 min of CPU)
```

`ps` gives all of this on Linux and macOS. Only the program's name is shown, because a command line can hold a secret. The check
for which processes count does not change.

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

- One automatic cleanup at a time on a host, because the Go rules are the same for every checkout.
- The dry run stays, although nobody reads it: it stops the run before anything goes when a finding fails.
- A run after a day or when room is low, and not after each merge. The minimum ages are hours, so more runs would find little.

## Acceptance Criteria

- [ ] AC-01: On Linux, a chat's start or end of turn starts the cleanup for every checkout that meets the conditions and was not cleaned
  for a day. A matching, old, unused folder is gone afterwards without any request.
- [ ] AC-02: Within the day it does not run again, unless the disk check is blocked; then it runs at most once an hour.
- [ ] AC-03: Nothing runs for a checkout without an item or an earlier automatic run, or without either of the two files on the default branch. Nothing runs on
  macOS.
- [ ] AC-04: The automatic run never passes `--compose`, `--kind`, `--siblings` or `--older-than`. Entries that need an option, are too young or are in use stay.
- [ ] AC-05: After a dry run with a failing finding, nothing is removed.
- [ ] AC-06: The hook does not wait for the cleanup and prints nothing about it, also when the binary is missing, hangs or fails. Two
  chats that start together give one run.
- [ ] AC-07: `status --hosts` shows for each host the time of the last run, the count and room of the last 30 days, and a failure
  with its code and next command. A failure gives `left`.
- [ ] AC-08: `finish` and `status` name each process that holds a finished item by program, number, age, memory and CPU time, on Linux and macOS, and never
  show its arguments. No process is stopped.
- [ ] AC-09: The authority table, its page for readers, the clean reference and the installation page say what is automatic, what needs a request and how to
  switch it off. The compatibility page says that an update turns it on.

## Test Plan

Tests use a state folder, a repository with a local remote, and a stand-in for the binary that records its arguments. Times
are set in the saved file, so no test waits.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/items/auto-clean.test.ts` with the stand-in, for both hooks. By hand on one Linux host: a real folder that matches a rule goes after a chat starts; the transcript and the `status` output are kept |
| AC-02 | The same file: 23 hours and 25 hours after a run, and 59 and 61 minutes after one with a blocked disk check |
| AC-03 | The same file: one case for each missing condition, each expecting no call. The platform is passed in |
| AC-04 | The same file: the exact arguments of both calls. The binary's own tests already cover young, used and flagged entries |
| AC-05 | The same file: a dry run that answers `fail` is the only call |
| AC-06 | `tests/vh-adlc/items/hooks.test.ts`: the hook ends while the stand-in still waits, and its output is empty; two hooks at once give one call |
| AC-07 | `tests/vh-adlc/items/status.test.ts`: a run that removed things, one that removed nothing, a failed one and a macOS host |
| AC-08 | `tests/vh-adlc/items/finish.test.ts`: a real process started in the worktree with a secret-looking argument; the text has its name and not the argument, and the process still runs |
| AC-09 | The implementation reviewer reads the pages against the criterion |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May the automatic cleanup be on without a new setting?

**Recommendation:** A. You asked for a cleanup nobody has to ask for, and both files were added on purpose by the project.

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

## Sources

- [Issue #531](https://github.com/michielvha/vh-adlc/issues/531): the request.
- [mac-tidy](https://github.com/Jaffar17/mac-tidy), MIT: the idea of a cleanup that runs by itself.
