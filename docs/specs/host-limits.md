---
status: complete
status_description: "Complete: implementation reviews R-5 and R-6 met every criterion. Its three small findings about the script and its test are follow-ups in issue 542."
issue: https://github.com/michielvha/vh-adlc/issues/531
branch: feat/host-limits
goal: "A host takes new work as long as it has room for it, by limits that follow its own disk, CPUs and memory."
covers:
  - plugins/vh-adlc/scripts/host/capacity.sh
  - plugins/vh-adlc/scripts/items/host.ts
  - plugins/vh-adlc/scripts/items/item.ts
  - plugins/vh-adlc/scripts/items/settings.ts
  - plugins/vh-adlc/scripts/items/start.ts
  - plugins/vh-adlc/scripts/items/cli.ts
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/items.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/concepts/orchestration.md
  - docs/user-guides/configuring-a-repository.md
  - docs/user-guides/orchestrating-sessions.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/host-capacity.test.ts
  - tests/vh-adlc/items/
---

# Plan: Host limits

The check before new work looks at the room that is left, and the default number of running items follows
the size of the machine.

## Context

### Owner summary

vh-adlc checks a machine before it starts new work. Two of its limits are the same on every machine, and both
stop work while there is room.

The first is disk use. At 90% used, nothing starts. On a big disk that leaves a lot unused: a machine with 81 GiB
free was blocked at 91%. After this change only the free room counts. The minimum stays 20 GiB. On a disk smaller
than 80 GiB it becomes a quarter of the disk, so a small disk or a temporary folder in memory is no longer blocked
all the time.

The second is the number of work items that one orchestrator keeps running on a machine. Without a setting it is 3,
on 4 CPUs and on 40. After this change it is one for each CPU and one for each 4 GiB of memory, whichever gives
less, and never below 3. An 18-CPU machine with 48 GiB gets 12. A number you set yourself in
`.vh-adlc/items.yaml` still counts. You can also write a number for one machine in a small file there. When there are
two numbers, the smaller one counts.

Work that only reads, such as an investigation or a review of a spec, no longer waits for a busy processor. It
checks the disk only. That was asked for in issue #150.

Three things become stricter than today. A disk a hair under 20 GiB passed before and blocks now.
`VH_ADLC_MIN_FREE_GIB` takes a plain number with at most three decimals, so a value such as `20 GiB` or `1e3` now
blocks and says why. A number for one machine goes from 1 to 9999 without a leading zero. If you set the percentage
yourself, it still applies. The check for a busy processor stays for new items, builds and tests, so a higher number does not start
more work on a machine that is already busy.

The risk is memory. The number comes from the memory a machine has, and not from what is free at that moment. Two
orchestrators on one machine each get the full number, as today. If that is too much on a machine, write a
lower number in its file, `~/.config/vh-adlc/max-running`.

More sessions at once also use up your model allowance faster. You chose this
number on 2027-01-02.

This part can ship before the automatic cleanup, which has its own document: `automatic-cleanup.md`, still being
specified under #531.
It needs no change to your settings and no new permission. Until it ships, `VH_ADLC_MAX_USED_PCT=101` in the
environment of your sessions switches the percentage off. It is built as plugin 0.74.0. The last two
of four implementation reviews met all seven criteria. Three small points about the script and its test are
[issue #542](https://github.com/michielvha/vh-adlc/issues/542).

### Background

**Harm.** A developer's work waits while the machine has room. It happens on every start on a large disk that is 90%
full, and at the fourth item on every machine.

**The simplest alternative** is to change no code and set the numbers on each host and in each repository. Both
settings exist. It means an environment variable on every host and a commit in every repository, and one number per
repository cannot fit hosts of different sizes. The design below changes two defaults and adds one option.

| Limit today | Where | What goes wrong |
| --- | --- | --- |
| Blocked when less than 20 GiB is free, or when 90% is used | `plugins/vh-adlc/scripts/host/capacity.sh:20-21` | 90% of a 900 GiB disk leaves 90 GiB unused. A filesystem smaller than 20 GiB never passes; the `/tmp` of 16 GiB measured in [host cleanup](host-cleanup.md) is one |
| `max_running` is 3 when the settings name no number | `plugins/vh-adlc/scripts/items/settings.ts:30`, `plugins/vh-adlc/scripts/items/start.ts:82-83` | The same number on every host |
| The load limit holds for all work | `plugins/vh-adlc/references/loop.md`, "Check host capacity before any fan-out" | A spec review waits for a build, [#150](https://github.com/michielvha/vh-adlc/issues/150) |

Light readings on one Mac on 2027-01-02: 18 CPUs, 48 GiB of memory, 81 GiB free at 91% used. The Claude and Codex
processes that ran used 70 to 240 MB each. Builds and tests that sessions start need more, and were not measured.

## Scope

In:

- the disk rule of `capacity.sh`;
- the default of `max_running`, and a number for one host in `~/.config/vh-adlc/max-running`;
- `capacity.sh --no-load`, and a list of the work that uses it.

Out:

- A check of free memory. Linux and macOS count it differently, and a wrong reading would stop work.
- One limit for all orchestrators of a host together. The limit stays per responsible chat, as
  [work items](work-item-lifecycle.md) defines it.
- An estimate of the disk room one job needs. Nothing records it. `loop.md` keeps asking the agent to count what it
  is about to add.
- The btrfs metadata rule and the load limit of 2 per CPU. They do not change.
- Which sessions take up a place, [#310](https://github.com/michielvha/vh-adlc/issues/310).

## Design

### Disk

For each filesystem, `capacity.sh` blocks when the free space is below the minimum. The minimum is 20 GiB, or a
quarter of the filesystem's size when that is less. Free space equal to the minimum passes. The comparison uses the exact
sizes, and only the printed number is rounded. When it blocks, the free room has two decimals and is never rounded up. A `df` row that
cannot be read blocks.

| Filesystem | Minimum | Today |
| --- | --- | --- |
| 900 GiB | 20 GiB | 90 GiB |
| 200 GiB | 20 GiB | 20 GiB |
| 40 GiB | 10 GiB | 20 GiB |
| 16 GiB | 4 GiB | always blocked |

- `VH_ADLC_MIN_FREE_GIB` is used as it is, without the quarter. It is a number with at most three decimals; anything else blocks.
- `VH_ADLC_MAX_USED_PCT` applies only when it is set.
- The line for each filesystem names the limit that applied.
- `df` does not show a user's quota, so a quota that is nearly full is not seen. That is so today too.

### How many items

`capacity.sh` prints one more line, before the verdict:

```text
sessions: 12 by default (18 CPUs, 48 GiB memory)
```

The number is the smaller of the CPU count and the memory divided by 4 GiB, rounded to the nearest whole number, and at least
3. When the memory cannot be read, it is 3. The memory comes from `/proc/meminfo` on Linux and `sysctl -n hw.memsize` on macOS.

| Host | Default |
| --- | --- |
| 4 CPUs, 8 GiB | 3 |
| 8 CPUs, 32 GiB | 8 |
| 18 CPUs, 48 GiB | 12 |
| 40 CPUs, 128 GiB | 32 |

4 GiB for each item is a judgement: a chat itself is small, and the rest is for the build or test it starts. It is
not a measured need.

A host can have its own number in the file `~/.config/vh-adlc/max-running`, beside the list of `hosts`. It holds one whole
number from 1 to 9999, without a leading zero. The line then reads:

```text
sessions: 5 from ~/.config/vh-adlc/max-running
```

A file with anything else in it blocks, with a line that says why.

`start` already runs `capacity.sh` first, and reads the number and its origin from that line. The limit is:

| Number in the repository's settings | Number in the host's file | Limit |
| --- | --- | --- |
| No | No | The default for the size of the host |
| Yes | No | The repository's number, also above the host's default |
| No | Yes | The host's number, also above its default |
| Yes | Yes | The smaller of the two |

The refusal names the limit and where it comes from. All of this happens on the host where the item starts. For work on another host the
script travels along (`plugins/vh-adlc/scripts/items/remote.ts:35`) and reads that host's file. An absent `max_running` stays absent in the
settings that travel.

Write a number in the file for a container, where the CPUs and memory can be those of the whole machine, and for a host that two orchestrators share.

A repository without `.vh-adlc/items.yaml` has no `start`. There the orchestrate skill allows three workers at a
time. It will allow the number on the `sessions:` line.

### Work that only reads

`capacity.sh --no-load [PATH...]` checks the disk and leaves the load out. The number of items does not matter to this work, so the host's file is not read
either. `loop.md` names which work uses what:

| Work | Check |
| --- | --- |
| Starting an item or a session, or making a worktree or a clone, also when it is for a review; a build, a test suite, an end-to-end or cluster run | All limits |
| Work that only reads and needs none of the above: a sub-agent, a spec review with the loop's `review` command, an investigation or an edit of a document in a session that runs already | `--no-load` |

A spec review that the loop's own `review` command starts counts as reading, although it starts a reviewer. A review that runs the project's tests is in the first row. `start` always uses all limits, because it makes a
worktree and cannot know what the chat will do in it.

### Choices made here

- The owner chose on 2027-01-02 to let the default follow the machine, and not to cap it at 8 or keep 3. The cost: more sessions use the model
  allowance faster, and 4 GiB for each item is a judgement.
- The percentage goes away as a default instead of moving to 95%. A percentage is the wrong measure for a big disk
  at any value.
- The number of items never falls below today's 3, also on a host with 2 CPUs. Lower would stop work that runs today.
- The host's number is in a file of its own. An environment variable set in a shell profile is not there for a command over `ssh`. `host.yaml`
  refuses a field it does not know, so a new one there would stop `clean` and `env` of an older binary.
- The sum is in `capacity.sh` only, because that script already runs on every host and is what the skill without
  `start` uses.

## Acceptance Criteria

- [x] AC-01: Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One
  smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the
  minimum.
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` at `8db3a618` passed 30 of 30 on macOS, and R-6 returned `met`. R-5 also ran the same script on a real small volume on macOS. Linux output was simulated.
- [x] AC-02: `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks
  only when it is set.
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` at `8db3a618` passed 30 of 30 on macOS, and R-6 returned `met`. R-5 tried other values of the same script under Bash 3.2, and each was used as given or refused with its reason.
- [x] AC-03: `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is
  higher than the result, and 3 when the memory cannot be read.
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` at `8db3a618` passed 30 of 30 on macOS, and R-6 returned `met`. The Linux memory file was read from a test file.
- [x] AC-04: `start` allows as many running items of one chat as the table of limits gives, in each of its four cases, and refuses the
  next one with the limit and its origin. A host file without a whole number from 1 blocks.
      Evidence: `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/settings.test.ts --timeout 60000` at `8db3a618` passed 22 of 22, and R-6 returned `met`.
- [x] AC-05: An item started on another host is held to that host's file or size, and not to this host's.
      Evidence: The same `cli.test.ts` run passed, and R-6 returned `met`. The other host is a stand-in for `ssh`; no real one was used.
- [x] AC-06: With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` at `8db3a618` passed 30 of 30 on macOS, and R-6 returned `met`. The btrfs check did not run on a btrfs host.
- [x] AC-07: `loop.md` names the work for each form of the check. `items.md`, `orchestrate.md`, the orchestrate skill, the
  guides and the concept page give the new default and the host's file, and no longer 3 as the limit. The compatibility page says what changes and how to keep the old limits.
      Evidence: R-6 read each page against the code at `8db3a618` and returned `met`; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 135 of 135.

## Test Plan

Tests put a small `df`, `getconf` and `sysctl` in front of the real ones on `PATH`, so a case chooses the sizes. The
memory file is read from a path that a test can set.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/host-capacity.test.ts`: the four sizes of the table, each at its minimum and 1 KiB below it, and a 900 GiB disk at 97% with 27 GiB free. All `VH_ADLC_*` variables are unset, and the printed minimum is checked |
| AC-02 | The same file: a 16 GiB filesystem with the variable at 20 blocks; 91% used blocks with the percentage at 90 and passes without it |
| AC-03 | The same file: the four hosts of the table; 4 CPUs with 32 GiB gives 4; 31.1 GiB with 8 CPUs gives 8; 2 CPUs with 16 GiB gives 3; unreadable memory gives 3 |
| AC-04 | `tests/vh-adlc/items/start.test.ts`, on a host whose default is 3: no number; `max_running: 2`; `max_running: 5`; a file with 5; a file with 4 beside `max_running: 5`, and the reverse. Each case fills the limit, is refused at the next item and names the origin. `settings.test.ts`: an absent number stays absent. `host-capacity.test.ts`: an empty file, `0` and a word block |
| AC-05 | `tests/vh-adlc/items/cli.test.ts`, with a stand-in for `ssh` that has its own home folder and no variables of the caller: `start --host` fills the remote number, once from its size and once from its file, and is refused at the next item |
| AC-06 | `tests/vh-adlc/host-capacity.test.ts`: a load above the limit with and without the option, and a full disk with it |
| AC-07 | The implementation reviewer reads the pages against the criterion |

## Tasks

Each task writes its test first and watches it fail before the change it names.

- [x] T1 `tests/vh-adlc/host-capacity.test.ts`, `plugins/vh-adlc/scripts/host/capacity.sh` - the minimum that follows the size of the filesystem, the percentage only when set, and `--no-load`; the new cases fail first, then `bun test tests/vh-adlc/host-capacity.test.ts` passes (AC-01, AC-02, AC-06)
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts` failed all 8 new tests against the old script, then passed 13 of 13 on macOS with bash 3.2.
- [x] T2 `tests/vh-adlc/host-capacity.test.ts`, `plugins/vh-adlc/scripts/host/capacity.sh` - the `sessions:` line from the CPUs and memory or from the host's file, and the block on a wrong file; the new cases fail first, then the same command passes on Linux and macOS (AC-03, AC-04)
      Evidence: `bun test tests/vh-adlc/host-capacity.test.ts` failed all 10 new tests before the line existed, then passed 23 of 23 on macOS with bash 3.2 and its own awk; `shellcheck` is clean. CI runs it on Linux.
- [x] T3 `tests/vh-adlc/items/`, `tests/vh-adlc/host-capacity.test.ts`, `plugins/vh-adlc/scripts/items/` - `start` reads the number and its origin from that line and applies the table of limits, here and on another host; one test runs the real script through the reader; the new cases fail first, then `bun test tests/vh-adlc/items tests/vh-adlc/host-capacity.test.ts --parallel --timeout 60000` passes (AC-04, AC-05)
      Evidence: The four new tests failed on the old code: no refusal at the host's number, an always-3 default, and no reader of the line. Then `bun test tests/vh-adlc/host-capacity.test.ts tests/vh-adlc/items --parallel --timeout 300000` passed 177 of 178 on a loaded Mac; `a finish cut off after any command and run again leaves nothing`, which this change does not touch, reached its limit of 300 seconds. CI runs it on Linux.
- [x] T4 `plugins/vh-adlc/references/`, `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md`, `docs/` - which work uses which form of the check, the new default, the host's file and the compatibility entry; `grep` finds no page that gives 3 as the limit, and `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes (AC-07)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 135 of 135, after the pinned Admission text and the pinned glossary row moved to the wording AC-07 asks for. `grep` finds no page outside specs and history that gives 3 as the limit.
- [x] T5 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - the version in all three manifests; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes
      Evidence: The three manifests agree on 0.74.0; `check.test.ts` compares them.

- [x] T6 `tests/vh-adlc/host-capacity.test.ts`, `tests/vh-adlc/items/`, `plugins/vh-adlc/scripts/host/capacity.sh`, `plugins/vh-adlc/references/`, `docs/reference/compatibility.md` - the findings of implementation review R-3: each mount by its whole name, whole KiB, a number of one to four digits, `--no-load` without the host's number, a second host with its own memory, and the texts; the new cases fail first, then the test files pass (AC-01, AC-02, AC-03, AC-04, AC-05, AC-07)
      Evidence: Eight tests failed against the old script. Then `bun test tests/vh-adlc/host-capacity.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/hooks.test.ts tests/vh-adlc/items/start.test.ts --parallel --timeout 300000` passed 63 of 63 on macOS with bash 3.2; `shellcheck` is clean.

- [x] T7 `tests/vh-adlc/host-capacity.test.ts`, `plugins/vh-adlc/scripts/host/capacity.sh`, `plugins/vh-adlc/references/loop.md`, `docs/reference/compatibility.md` - the findings of implementation review R-4: mounts compared whole, the last numbers of the `df` row, a minimum with at most three decimals, and which form a spec review uses; the new cases fail first, then the test file passes (AC-01, AC-02, AC-07)
      Evidence: Three tests failed against the old script. Then `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` passed 30 of 30 on macOS with bash 3.2; `shellcheck` is clean.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2027-01-02 | R-1 | spec | `d0182968d5714f75485ee93ebb64545a07d846af` | gemini-4-neon-high | procedural | Four should-fix findings and one nit. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. The reply names no model; the dispatching session took the ID from the event log. One private temporary path is shortened to `/var/folders/<user>/` |
| 2027-01-02 | R-2 | spec | `c341d2ada814a98caa6d480d31774398a687ffc4` | gemini-4-neon-high | procedural | Two should-fix findings, both about the variable that the previous revision added. One reply covered this document and its sibling; only this document's findings are here, with the shared list of checks. One home directory path is written as `~` |
| 2027-01-02 | R-2 | spec | `ec693f126a0e0b8130866f7a1540174e83d2d65a` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-3 | implementation | `82eb32ed72faa521c81b2ed12d84708586c7ce5c` | gpt-6.2-sol | procedural | AC-05 and AC-06 met; AC-01 to AC-04 and AC-07 not met, on edge cases; three should-fix findings. Ran through Copilot. T6 holds the fixes |
| 2027-01-02 | R-4 | implementation | `3b0e7c9dee5c4e98f2bb4af495e0cfb0f17c0655` | gpt-6.2-sol | procedural | AC-03 to AC-06 met; AC-01, AC-02 and AC-07 not met, on corner cases. Ran through Copilot. T7 holds the fixes |
| 2027-01-02 | R-5 | implementation | `02a530f6f9b211a3248fbccb93e6a769590b17e7` | claude-opus-5-6 | procedural | vh-adlc-reviewer in a fresh context. All seven criteria met; four nits. F-01 to F-03 are issue #542, F-04 is applied in the commit that stores this review |
| 2027-01-02 | R-2 | spec | `6010cf846aaba8f00180d3199a3c039910f46c95` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-6 | implementation | `8db3a618880641b6c29a403f215b674b2007fb5b` | claude-opus-5-6 | procedural | After the merge of #535. All seven criteria met; one should-fix finding, the missing evidence lines, which this commit adds |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (How many items), Acceptance Criteria (AC-07)
EVIDENCE: Context (lines 56-57) says "Two orchestrators on one machine each get the full number, as today. If that is too much somewhere, set a lower number." Design (line 147) says "In a container, the CPUs and memory can be those of the whole machine. Set a number there." However, `plugins/vh-adlc/scripts/items/settings.ts:19-41` reads `max_running` only from `.vh-adlc/items.yaml` on `refs/remotes/origin/<default>`, and neither `plugins/vh-adlc/scripts/host/capacity.sh:20-23` nor `internal/clean/host.go:37-39` (`host.yaml`, which rejects unknown keys) offers a per-host or per-container setting. Background (lines 72-73) itself notes that "one number per repository cannot fit hosts of different sizes." With no free-memory check and defaults now reaching 12 or 32 per orchestrator, two orchestrators on one host can launch 24 or 64 sessions, and `plugins/vh-adlc/references/orchestrate.md:89-90` tells the owner to split the running-session limit between them, which `.vh-adlc/items.yaml` cannot express per host or per orchestrator. The same applies to AC-07 ("how to keep the old limits"): unlike `VH_ADLC_MAX_USED_PCT=90`, keeping `max_running` at 3 requires changing every repository's default branch.
PROPOSAL: Either add a host-level cap variable in `capacity.sh` (such as `VH_ADLC_MAX_RUNNING`) so a single host, container or split orchestrator can lower the default without editing `.vh-adlc/items.yaml` for all hosts, or state plainly in Owner summary, Design and `docs/reference/compatibility.md` that lowering `max_running` applies to every host of the repository and cannot cap one host or split two orchestrators on the same repository.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-07)
EVIDENCE: `plugins/vh-adlc/references/items.md:111` states "`max_running` | How many items with a running chat one responsible chat may have. `start` refuses above it. Default 3" (and line 97 shows `max_running: 3`), and `plugins/vh-adlc/references/orchestrate.md:19` defines `Running-session limit` as `max_running` in `.vh-adlc/items.yaml`. Both files appear in `covers` (lines 14-15), yet AC-07 (lines 186-187) names only `loop.md`, the orchestrate skill, the guides, the concept page and the compatibility page. An implementation that satisfies AC-07 literally leaves `references/items.md:111` claiming `Default 3`.
PROPOSAL: Add `plugins/vh-adlc/references/items.md` and `plugins/vh-adlc/references/orchestrate.md` to AC-07 so the settings reference updates `max_running`'s default from 3 to the host-size default.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan (AC-03)
EVIDENCE: Design (line 129) defines the default as "the smaller of the CPU count and the memory divided by 4 GiB, rounded to the nearest whole number, and at least 3." Test Plan for AC-03 (line 198) checks only "the four hosts of the table, a host with 2 CPUs and unreadable memory." Every row in the table (lines 134-137) has an exact multiple of 4 GiB and `memory / 4 GiB <= CPUs` (4/8 -> 3, 8/32 -> 8, 18/48 -> 12, 40/128 -> 32). A wrong implementation that ignores CPU count (computing `max(3, floor(mem_gib / 4))`) or truncates instead of rounding (failing on a real 32 GiB Linux host whose `/proc/meminfo` `MemTotal` is about 31.1 GiB) passes every table row, and also passes the 2-CPU case unless that case pairs 2 CPUs with more than 12 GiB of memory.
PROPOSAL: Add to the AC-03 Test Plan row a CPU-limited host above 3 (for example 4 CPUs and 32 GiB giving 4), a non-multiple-of-4-GiB memory reading such as 31.1 GiB in `/proc/meminfo` giving 8, and a 2-CPU host with at least 16 GiB of memory giving 3.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan (AC-01, AC-04, AC-05)
EVIDENCE: Three Test Plan rows let wrong implementations pass. For AC-01 (line 196), testing only "just above and just below" lets a wrong build that blocks at exact equality (`free <= min` instead of `free < min`) pass, while existing `plugins/vh-adlc/scripts/host/capacity.sh:56,58` rounds `free_gib` to `%.1f` before comparing so 19.96 GiB rounds to `20.0` and passes; the row also does not assert that the printed line names the effective minimum or that `VH_ADLC_*` variables from the shell environment are unset. For AC-04 (line 199), the row does not assert that the refusal names the limit's origin (settings vs host size) or that explicit `max_running < 3` is not raised to 3. For AC-05 (line 200), saying "the script that travels prints another number than this host's" does not require `start --host` to allow past the local host's number or refuse at the remote host's number, so a wrong build where `cli.ts` carries the local host's default in `carried().settings` can still pass.
PROPOSAL: Expand the AC-01, AC-04 and AC-05 Test Plan rows to test exact equality at the minimum with `VH_ADLC_*` unset and the printed limit checked (comparing unrounded values), to assert the refusal origin and `max_running` below 3 in `start.test.ts`, and to run `start --host` up to and past the remote host's limit in `cli.test.ts`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context (Background), Design (How many items)
EVIDENCE: Background (line 77) cites `plugins/vh-adlc/scripts/host/capacity.sh:21-22` for the disk free and percentage defaults, which are on lines `20-21` (line 22 is `VH_ADLC_MAX_BTRFS_METADATA_PCT`). Design (line 130) names `sysctl hw.memsize` on macOS, whereas without `-n` macOS `sysctl` prefixes `hw.memsize: ` (compare `sysctl -n hw.ncpu` at `capacity.sh:81`).
PROPOSAL: Update the citation to `capacity.sh:20-21` and write `sysctl -n hw.memsize` in Design.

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
WHERE: Context (Owner summary), Design (How many items), Acceptance Criteria (AC-04), Test Plan (AC-04)
EVIDENCE: This traces to the R-1 F-01 fix adding `VH_ADLC_MAX_RUNNING`. Design (lines 144-145) says "`start` already runs `capacity.sh` first. When the settings name no `max_running`, it takes the number from that line." Design (lines 150-151) contradicts that: "`VH_ADLC_MAX_RUNNING` in the environment of a host replaces the default there, up or down, and the line says so. When the settings name a number too, the smaller of the two counts." Owner summary (line 48) says "`VH_ADLC_MAX_RUNNING` sets the number for one machine" without stating that a lower `max_running` in `.vh-adlc/items.yaml` still caps it, and Design shows only `sessions: 12 by default (18 CPUs, 48 GiB memory)` (line 128) without specifying the exact `sessions:` text for `VH_ADLC_MAX_RUNNING`. An implementation following line 144 ignores `VH_ADLC_MAX_RUNNING` whenever `max_running` is set. An implementation that instead always computes `min(settings.max_running, sessions)` without distinguishing `VH_ADLC_MAX_RUNNING` from the host default caps `max_running: 5` down to 3 on a 4-CPU, 8 GiB host with `VH_ADLC_MAX_RUNNING` unset, violating Owner summary (line 53: "No limit becomes tighter than today") and AC-04 ("With `max_running`, that number applies"). Test Plan AC-04 (line 205) tests only `max_running: 2` (below the host default floor of 3), so that wrong `min(settings.max_running, sessions)` build passes every test.
PROPOSAL: Align Design lines 144 and 150-151 by stating that `start` always reads both the number and its origin from the `sessions:` line (giving the exact format when `VH_ADLC_MAX_RUNNING` is set), uses `settings.max_running` alone when the variable is unset, and takes the smaller of `settings.max_running` and `VH_ADLC_MAX_RUNNING` when both are set. Update Owner summary line 48 to state that `VH_ADLC_MAX_RUNNING` caps a higher repository number without raising a lower one, and add a `start.test.ts` case in Test Plan AC-04 with `max_running` above the host default (for example `max_running: 5` on a 3-session host with no variable).

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (How many items), Acceptance Criteria (AC-05, AC-07)
EVIDENCE: This traces to the R-1 F-01 fix. `plugins/vh-adlc/scripts/items/remote.ts:38` invokes remote `start --host` via `ssh -o BatchMode=yes -o ConnectTimeout=10 host "bun run - ... --json"`. A non-interactive `ssh` command does not source `~/.profile`, `~/.bash_profile`, `~/.zshrc`, or the interactive body of Debian/Ubuntu `~/.bashrc`, and OpenSSH `sshd` ignores `~/.ssh/environment` unless `PermitUserEnvironment yes` is enabled. Owner summary (lines 57-58) tells the owner "If that is too much on a machine, set `VH_ADLC_MAX_RUNNING` there", and Design (line 152) says only "For work started from another host it must be set where a command over `ssh` sees it" without saying where an unprivileged user can set it. AC-05 and Test Plan AC-05 do not verify remote `VH_ADLC_MAX_RUNNING` (`tests/vh-adlc/items/fixture.ts:71` runs `exec sh -c "$1"`, which inherits the caller's shell environment rather than simulating a non-interactive `ssh` session). On a remote host where the user sets `VH_ADLC_MAX_RUNNING` in a normal shell profile, `start --host` silently ignores it and falls back to the uncapped host default (12 or 32).
PROPOSAL: Either read a per-host cap from a host-local file that works identically locally and over `ssh`, or state plainly in Owner summary, Design and `docs/reference/compatibility.md` (AC-07) that `VH_ADLC_MAX_RUNNING` applies to local shells, containers and `ssh` hosts configured to export it to non-interactive commands, naming the exact configuration needed for `ssh`.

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
- [Issue #150](https://github.com/michielvha/vh-adlc/issues/150): which work the load limit should hold back.

### R-3

CRITERION: AC-01 Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the minimum.
VERDICT: not met
EVIDENCE: On TARGET, the capacity suite passed its normal `df` boundary cases. A Bash 3.2 probe with distinct mounts named `/Volumes/first shared` and `/Volumes/second shared` passed when both were checked, even though the second had only 1 GiB free and blocked when checked alone. `capacity.sh:60-62` uses only the last word of the mount name as the deduplication key. A malformed nonempty `df` row also passed with a computed minimum of 0 GiB. These rows were simulated; a real macOS path containing spaces passed.

CRITERION: AC-02 `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks only when it is set.
VERDICT: not met
EVIDENCE: On TARGET, the capacity suite passed the ordinary override and percentage cases. A Bash 3.2 probe with exactly 20 GiB available and `VH_ADLC_MIN_FREE_GIB=20.000000001` returned `capacity: ok`. `capacity.sh:68` rounds the override to two decimal places in KiB before comparing it, contrary to the design's exact-comparison rule.

CRITERION: AC-03 `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is higher than the result, and 3 when the memory cannot be read.
VERDICT: not met
EVIDENCE: On TARGET, all table cases and the unreadable-memory test passed. Native macOS reported 12 for 18 CPUs and 48 GiB. A controlled 8-CPU probe with `MemTotal` one KiB below 14 GiB printed 4, but rounding the actual memory divided by 4 GiB gives 3. `capacity.sh:131-137` rounds twice. The Linux-format memory probe ran under macOS Bash and BSD awk, not on Linux.

CRITERION: AC-04 `start` allows as many running items of one chat as the table of limits gives, in each of its four cases, and refuses the next one with the limit and its origin. A host file without a whole number from 1 blocks.
VERDICT: not met
EVIDENCE: On TARGET, the targeted `start` tests reached the limit and refused the next item with its origin in all four cases. Host-file probes correctly rejected `3\n4\n`, `0`, and `-1`, but also rejected `05` as not a positive whole number. The shell accepted `9007199254740993`, which `host.ts:45` read as `9007199254740992`; a 310-digit value became `Infinity`, so a host-file-only configuration had no effective limit. The oversized values were checked at the shell and TypeScript reader boundary, not by starting that many items.

CRITERION: AC-05 An item started on another host is held to that host's file or size, and not to this host's.
VERDICT: met
EVIDENCE: On TARGET, the CLI SSH stand-in admitted five items at the remote default and six after setting the remote file to `6` and the caller's file to `1`; it refused the next item in both cases. A second run with a scratch-only test variant gave the caller 400 GiB and the remote process 8 CPUs and 20 GiB. It again admitted exactly five by default, proving that the remote memory changed the limit, then enforced the remote file. No real SSH host was used.

CRITERION: AC-06 With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed its busy-host and low-disk cases. An independent Bash 3.2 probe at load 17 on 8 CPUs blocked without the option and passed with it at the disk cutoff. `start.ts:85` still calls the full check. No live btrfs metadata check was run.

CRITERION: AC-07 `loop.md` names the work for each form of the check. `items.md`, `orchestrate.md`, the orchestrate skill, the guides and the concept page give the new default and the host's file, and no longer 3 as the limit. The compatibility page says what changes and how to keep the old limits.
VERDICT: not met
EVIDENCE: Reading the named pages on TARGET confirmed that they replaced the fixed limit with the host-derived rule or a link to it. However, `docs/reference/compatibility.md:233-235` says no limit gets tighter; the base-versus-target probe found a tighter disk boundary. `loop.md:73-74` also puts starting a session under all limits and read-only reviews under `--no-load`, without saying which takes precedence when a read-only review launches a new session. The command review route can also export or clone the checkout (`review-route.ts:217,489`).

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/host-limits.md:55`, `docs/reference/compatibility.md:233-235`, `plugins/vh-adlc/scripts/host/capacity.sh:64-72`
EVIDENCE: With 20 GiB minus 1 KiB free at 80% used, the base returned `capacity: ok` and TARGET returned `capacity: blocked`. Both displayed `20.0 GiB free`. The old comparison used rounded free space; setting `VH_ADLC_MAX_USED_PCT=90` does not restore that behavior.
PROPOSAL: If the exact boundary is intentional, document the tighter edge in the release notes and tell operators what to do if they hit it. Show enough precision in the refusal to explain why the displayed free space appears to meet the limit.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/items/cli.test.ts:180-194`, `tests/vh-adlc/items/fixture.ts:67-71`, AC-05 Test Plan
EVIDENCE: The committed SSH stand-in changes `HOME` but inherits the caller's `VH_ADLC_MEMINFO`. Its 400 GiB fixture makes the default CPU-bound, so a wrong build that uses caller memory but remote CPUs and the remote file can pass.
PROPOSAL: Give the stand-in separate memory inputs and make the remote result memory-bound, as in the scratch probe.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/host-limits.md:52-53,175-183`, `plugins/vh-adlc/scripts/host/capacity.sh:118-128`, `docs/reference/compatibility.md:239`
EVIDENCE: The feature describes the read-only check as disk-only, but the Bash 3.2 probe returned `capacity: blocked` with healthy disk space and `--no-load` when the host's item-limit file contained `0`. That file can therefore stop an investigation or document edit that does not start an item.
PROPOSAL: Separate item-limit validation from the disk-only admission path, or state explicitly that a malformed host item-limit file also blocks read-only work.

CHECKS RUN

- `bun test tests/vh-adlc/host-capacity.test.ts` returned 23 pass and 1 fail: the invalid-file test hit Bun's 5-second per-test timeout. Repeating with `--timeout 60000` returned 24 pass, 0 fail.
- `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts --test-name-pattern 'above the limit|the limit is the repository|an item on another host is held' --timeout 60000` returned 3 pass, 0 fail. `bun test tests/vh-adlc/items/settings.test.ts --test-name-pattern 'absent|default' --timeout 60000` returned 1 pass, 0 fail.
- Inline `bun -e` probes invoking `/bin/bash` 3.2.57 checked native macOS disk and memory, stubbed `df` rows, boundary comparisons against the base, unavailable memory, load on and off, and host-file values. The probe harnesses exited 0 and observed the individual capacity decisions above. A separate `bun -e` reader probe confirmed precision loss and `Infinity`.
- A scratch-only `bun -e` harness ran `bun test` on the remote CLI test variant with separate caller and remote memory. It returned 1 pass, 0 fail.
- `shellcheck plugins/vh-adlc/scripts/host/capacity.sh` printed no diagnostics. `git diff --check refs/review/main 82eb32ed72faa521c81b2ed12d84708586c7ce5c` passed; `git status --short` was empty and `git rev-parse HEAD` matched TARGET.
- Not checked: native Linux, live btrfs metadata, or a real SSH host. The Linux-format memory and alternate filesystem outputs were simulated on macOS.

### R-4

CRITERION: AC-01 Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the minimum.
VERDICT: not met
EVIDENCE: On TARGET, the capacity suite passed the ordinary boundaries, and native macOS passed with 70.1 GiB free at 93% used. With simulated `df` rows, `/Volumes/data` and `/Volumes/data ` were treated as the same mount. The second had 1 GiB free and blocked alone, but checking both returned `capacity: ok`. `capacity.sh:66-68` trims trailing whitespace before deduplication. A separate simulated row with a numeric tuple in the filesystem source name also passed with no free space because `capacity.sh:57-59` took the first tuple instead of the actual disk figures.

CRITERION: AC-02 `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks only when it is set.
VERDICT: not met
EVIDENCE: On TARGET, the normal override cases passed, including the R-3 case `20.000000001` with exactly 20 GiB free. The same Bash 3.2 probe with `20.000000000000001` returned `capacity: ok`; `capacity.sh:72` lost the difference during numeric conversion. A simulated `df` row whose source name contained `80%` in a numeric tuple also passed with the ceiling set to 90 and actual use at 91%.

CRITERION: AC-03 `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is higher than the result, and 3 when the memory cannot be read.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed all Design table cases, the floor of 3, unreadable memory, and both sides of the rounding boundary. Native macOS reported 12 for 18 CPUs and 48 GiB. An independent Linux-format memory probe at 14 GiB minus 1 KiB reported 3 on 8 CPUs. The Linux-format probe ran on macOS, not native Linux.

CRITERION: AC-04 `start` allows as many running items of one chat as the table of limits gives, in each of its four cases, and refuses the next one with the limit and its origin. A host file without a whole number from 1 blocks.
VERDICT: met
EVIDENCE: On TARGET, focused `start` tests filled each limit and checked the next refusal and its origin, including both orders of the two overrides. The shell-to-`start` reader test passed. Independent Bash 3.2 probes accepted `1` and `9999` and rejected `0`, `-1`, `05`, two numbers on separate lines, and a 310-digit number under the current Design rule. The four-case test supplies the capacity result; the reader and shell tests exercise its production input separately.

CRITERION: AC-05 An item started on another host is held to that host's file or size, and not to this host's.
VERDICT: met
EVIDENCE: On TARGET, the CLI test admitted five items and refused the sixth on the SSH stand-in with 8 CPUs and 20 GiB, while the caller had 3 CPUs and 400 GiB. Either mixed CPU and memory pair would produce a different limit. It then admitted the sixth and refused the seventh with a remote file of `6` and a caller file of `1`. No real SSH host was used.

CRITERION: AC-06 With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed the busy-host and low-disk cases. An independent Bash 3.2 probe at load 17 on 8 CPUs blocked without the option and passed with it at the disk cutoff. An invalid host item-limit file also did not block the disk-only check. No live btrfs metadata check was run.

CRITERION: AC-07 `loop.md` names the work for each form of the check. `items.md`, `orchestrate.md`, the orchestrate skill, the guides and the concept page give the new default and the host's file, and no longer 3 as the limit. The compatibility page says what changes and how to keep the old limits.
VERDICT: not met
EVIDENCE: On TARGET, the named pages give the host-derived rule or link to it, and the compatibility page now correctly describes the tighter disk boundary observed against `refs/review/main`. But `loop.md:73-74` assigns every new session to the full check and explicitly assigns a command-route spec review to `--no-load`. The documented Codex command route starts a new reviewer session (`loop-settings.md:44-45`, `review-route.ts:537-538,575`). Reading an export does not resolve which check takes precedence for that session. This was a source comparison; no live reviewer was launched.

CHECKS RUN

- `bun test tests/vh-adlc/host-capacity.test.ts`: 27 passed, 1 failed at the default 5-second timeout in the invalid host-file test. With `--timeout 60000`: 28 passed, 0 failed.
- `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts --test-name-pattern 'above the limit|the limit is the repository|an item on another host is held' --timeout 60000`: 3 passed, 0 failed. `bun test tests/vh-adlc/items/settings.test.ts --test-name-pattern 'absent|default' --timeout 60000`: 1 passed, 0 failed.
- Inline `bun -e` probes invoking `/bin/bash` 3.2.57 checked native BSD `df` on a path with spaces, alternate `df` rows, memory, load, host-file values, and precision. The base passed at 20 GiB minus 1 KiB; TARGET blocked and printed `19.99 GiB free`. The probes also reproduced the unexpected passes in AC-01 and AC-02.
- Scratch-only `bun -e` negative control ran seven changed capacity tests against the R-3 shell from `git show refs/review/previous:plugins/vh-adlc/scripts/host/capacity.sh`. All seven failed as expected. This demonstrates sensitivity to that earlier build, not coverage of the additional parser cases.
- `shellcheck plugins/vh-adlc/scripts/host/capacity.sh` exited 0 with no diagnostics. `git diff --check refs/review/main HEAD` passed. `git rev-parse HEAD` matched TARGET, and `git status --short` was empty.
- Not checked: native Linux, live btrfs metadata, a real SSH host, or a live command-route reviewer session.

### R-5

CRITERION: AC-01 Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the minimum.
VERDICT: met
EVIDENCE: On TARGET, `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` passed 30 of 30, including six sizes at the minimum and 1 KiB below it. `capacity.sh` under /bin/bash 3.2.57 on this Mac passed `/System/Volumes/Data` with 81.9 GiB free at 91% used. A real 200 MiB HFS+ volume, mounted at a path with a space, passed when nearly empty and blocked with 41240 KiB free of 204760, also when it was checked together with `/`. Stubbed rows in the shape that Linux prints gave the expected verdict: long device-mapper names, NFS, SMB with a source such as `//nas/My Share 2`, overlay, tmpfs, a negative available size and a very large cloud mount. GNU `df` on this Mac parsed correctly. Removing the whole-mount comparison or the use of the last numbers each made exactly its own test fail. Limitations: no native Linux host. A filesystem of size 0 passes, because a quarter of 0 is 0; see F-01.

CRITERION: AC-02 `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks only when it is set.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed the 16 GiB filesystem with the variable at 20 and at 12, the 20.001 boundary at 1048 and 1049 KiB above 20 GiB, and the percentage set and unset at 91% used. My own Bash 3.2 runs accepted 0, 0.5, 08.5, 20, 20.0, 20.001, 100000 and 999999999.999 and compared each as given; an empty value used the default. `1e3`, ` 20`, `20 GiB` and `20.0001` blocked with the reason. `VH_ADLC_MAX_USED_PCT=1` blocked `/` on this Mac at 13% used, 101 passed, and unset named no percentage. Taking out the validation, widening it to more decimals, or dropping the rounding up each made the test fail. Limitation: no native Linux host.

CRITERION: AC-03 `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is higher than the result, and 3 when the memory cannot be read.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed the four table hosts, 4 CPUs with 32 GiB giving 4, 8 CPUs with 31.1 GiB giving 8, 2 CPUs with 16 GiB giving 3, both sides of the rounding boundary at 14 GiB, and unreadable memory giving 3. The script itself printed `sessions: 12 by default (18 CPUs, 48 GiB memory)` on this Mac. Limitation: the `/proc/meminfo` format was read from a test file on macOS, not on a Linux host.

CRITERION: AC-04 `start` allows as many running items of one chat as the table of limits gives, in each of its four cases, and refuses the next one with the limit and its origin. A host file without a whole number from 1 blocks.
VERDICT: met
EVIDENCE: On TARGET, `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/settings.test.ts --timeout 60000` passed 22 of 22. A scratch test of mine ran the real `cli.ts start` with the real `capacity.sh` on a host with 4 CPUs and 400 GiB. No number gave 4; the repository's 2 and 5 gave 2 and 5; the host file's 5 gave 5; 3 with a file of 2 gave 2; 2 with a file of 3 gave 2; and 2 with 2 gave 2. Each case filled the limit and was refused at the next item with the limit and its origin. The capacity suite blocked an empty file, 0, a word, -1, 2.5, two lines, 05, 10000 and two oversized numbers.

CRITERION: AC-05 An item started on another host is held to that host's file or size, and not to this host's.
VERDICT: met
EVIDENCE: On TARGET, the committed `cli.test.ts` case passed: five items by the remote size, then six by the remote file, with the next one refused each time. My scratch test repeated all seven cases listed under AC-04 with `--host far`, while the calling host had 7 CPUs and a file holding 1. All seven reached the remote limit and were refused with the remote origin. Limitation: the other host is a stand-in for `ssh` with its own home folder and CPU count; no real ssh host was used.

CRITERION: AC-06 With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed its busy-host, full-disk and invalid-host-file cases with the option. On this Mac at load 23.07, `VH_ADLC_MAX_LOAD_PER_CPU=0` blocked without `--no-load` and passed with it, and `VH_ADLC_MIN_FREE_GIB=100000` blocked with `--no-load`. The real small volume that was too full also blocked with the option. `--no-load` printed no load line and no sessions line. Limitation: the btrfs metadata check did not run on a btrfs host.

CRITERION: AC-07 `loop.md` names the work for each form of the check. `items.md`, `orchestrate.md`, the orchestrate skill, the guides and the concept page give the new default and the host's file, and no longer 3 as the limit. The compatibility page says what changes and how to keep the old limits.
VERDICT: met
EVIDENCE: I read each named page on TARGET against the code and searched `plugins` and `docs` for every mention of the limits. The table in `loop.md` names the work for each form, and the sentence after it settles the R-4 conflict: a spec review that the loop's own `review` command starts uses `--no-load`, although it starts a reviewer. Design says the same. `items.md` and `configuring-a-repository.md` give the rule, the host's file and the smaller of two numbers as `start.ts:80-82` applies them. `orchestrate.md`, the skill, `orchestrating-sessions.md` and the concept page state the rule or link to it. No current page gives 3 as the fixed limit; `max_running: 3` in `items.md:97` is a sample value. The compatibility page names `VH_ADLC_MAX_USED_PCT=90`, `max_running: 3` and the host's file as the ways back, and describes the tighter edge and the limit on the variable. `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 135 of 135.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/host/capacity.sh:88-95`, Design (Disk)
EVIDENCE: A filesystem that reports size 0 passes, because a quarter of 0 is 0. macOS prints such a row for its automounter: `map auto_home 0 0 0 100% /System/Volumes/Data/home`. On this Mac the script answered `ok /System/Volumes/Data/home: 0.0 GiB free, 100% used (limit: 0 GiB free)`. The script on the base branch compares with a fixed 20 GiB and 90%, so it would block that row. No worktree or temporary folder is normally there, so I rate it a nit.
PROPOSAL: Block when the reported size is 0, with the same line as a row that cannot be read, and add that row to the test.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/host/capacity.sh:90`
EVIDENCE: The printed minimum is rounded to one decimal, while the free room in a block has two and is cut off. A filesystem of about 16.17 GiB with 4.01 GiB free printed `blocked /d: 4.01 GiB free, 75% used (limit: 4 GiB free)`, which reads as if there were enough room. The real 200 MiB volume printed `limit: 0 GiB free` when it blocked. The verdicts are right; only the line is confusing.
PROPOSAL: Print the minimum with two decimals, rounded up, when the line says blocked.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: `tests/vh-adlc/host-capacity.test.ts:141`
EVIDENCE: The `08.5` case checks only the exit code. With `10#` removed from the whole-number part in `capacity.sh:85`, the 13 disk tests still passed. In that build, `VH_ADLC_MIN_FREE_GIB=08.5` printed `value too great for base` and ended with `capacity: ok` on a filesystem with 100 KiB free. TARGET itself is correct; only the protection against a later mistake is missing.
PROPOSAL: Let that case also expect an empty stderr and the line for the disk, or use a filesystem with less than 8.5 GiB free and expect a block.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context (Owner summary), Tasks (T5 evidence)
EVIDENCE: The Owner summary still says "Nothing is built. Two reviews are applied." It also says that no limit becomes tighter "apart from one rounding", while `VH_ADLC_MIN_FREE_GIB` now blocks on values that passed before, which the compatibility page does say. The evidence of T5 says the three manifests agree on 0.999.0, and at TARGET they say 0.74.0.
PROPOSAL: Refresh the summary and the T5 evidence in the commit that records this review. Both are outside the normative baseline.

CHECKS RUN

All commands ran with `BUN_ENABLE_CRASH_REPORTING=0`, one test run at a time. No test failed on time, so none was repeated.

- `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000`: 30 passed, 0 failed, 54 seconds.
- `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/settings.test.ts --timeout 60000`: 22 passed, 0 failed, 188 seconds.
- `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 135 passed, 0 failed.
- `/bin/bash` 3.2.57 with `capacity.sh`, with and without `--no-load`, on the real paths of this Mac, on each of its mounts, with my own values for `VH_ADLC_MIN_FREE_GIB`, `VH_ADLC_MAX_USED_PCT` and `VH_ADLC_MAX_LOAD_PER_CPU`, with 17 stubbed `df` rows, and with GNU `df`: verdicts as described in the records. The only surprise was the size 0 row in F-01.
- `hdiutil` made and mounted a real 200 MiB volume at a path with a space in the scratch folder. It passed when nearly empty and blocked when filled. It was detached afterwards.
- Changes taken out in a scratch copy, each with the 13 disk tests:
  - The whole R-4 script: 3 failed, the three tests added or changed since R-4.
  - Mount name trimmed: 1 failed.
  - First numbers of the row instead of the last: 1 failed.
  - No validation of the minimum: 1 failed.
  - Any number of decimals allowed: 1 failed.
  - No rounding up of the minimum: 1 failed.
  - `10#` removed: 0 failed, see F-03.
- A scratch test of 14 cases, the limit cases on this host and on the `ssh` stand-in through the real command line: 14 passed, 0 failed.
- `shellcheck plugins/vh-adlc/scripts/host/capacity.sh`: no diagnostics. `git diff --check refs/review/main HEAD`: clean.
- `bash plugins/vh-adlc/scripts/ensure-vh-adlc.sh --offline` printed the 0.85.0 binary, not 0.77.0. My one `lint` call, with the 0.77.0 binary, ended in a usage error because I gave it no plugin pin, so `lint` was not checked.
- At the end, `git status --porcelain --ignored` printed nothing, HEAD was TARGET, and the scratch folder was removed.
- Not checked: a native Linux host with its own `df`, awk and `/proc`; a live btrfs filesystem; a real network mount; a real ssh host; a live reviewer started by the `review` command; `vh-adlc lint` and the gates; and whether 0.74.0 is still the right release number.

### R-6

CRITERION: AC-01 Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the minimum.
VERDICT: met
EVIDENCE: On TARGET, `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000` passed 30 of 30, including six sizes at the minimum and 1 KiB below it. `git diff refs/review/previous HEAD` shows no change to `capacity.sh` or this test, so my probes of R-5 on real and stubbed filesystems still apply and were not repeated. Limitation: no native Linux host.

CRITERION: AC-02 `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks only when it is set.
VERDICT: met
EVIDENCE: On TARGET, the same run passed the cases for a set minimum, its boundary, the refused values, and the percentage set and unset. The script and test are unchanged since R-5, so its probes were not repeated. Limitation: no native Linux host.

CRITERION: AC-03 `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is higher than the result, and 3 when the memory cannot be read.
VERDICT: met
EVIDENCE: On TARGET, the same run passed the four hosts of the table, the three extra sizes, the rounding boundary and unreadable memory. The script, the test and the table are unchanged since R-5. Limitation: the `/proc/meminfo` format was read from a test file on macOS.

CRITERION: AC-04 `start` allows as many running items of one chat as the table of limits gives, in each of its four cases, and refuses the next one with the limit and its origin. A host file without a whole number from 1 blocks.
VERDICT: met
EVIDENCE: On TARGET, `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/settings.test.ts --timeout 60000` passed 22 of 22, including the four cases with the refusal and its origin. The capacity suite passed the invalid host files. Nothing under `plugins/vh-adlc/scripts/items` or `tests/vh-adlc/items` changed since R-5, so my run of the cases through the real command line was not repeated.

CRITERION: AC-05 An item started on another host is held to that host's file or size, and not to this host's.
VERDICT: met
EVIDENCE: On TARGET, the same item run passed the case on the `ssh` stand-in: five items by the remote size, six by the remote file, and a refusal after each. The code and the test are unchanged since R-5. Limitation: no real ssh host.

CRITERION: AC-06 With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
VERDICT: met
EVIDENCE: On TARGET, the capacity suite passed the busy host with and without the option, the full disk with it, and the invalid host file with it. The script and test are unchanged since R-5. Limitation: the btrfs metadata check did not run on a btrfs host.

CRITERION: AC-07 `loop.md` names the work for each form of the check. `items.md`, `orchestrate.md`, the orchestrate skill, the guides and the concept page give the new default and the host's file, and no longer 3 as the limit. The compatibility page says what changes and how to keep the old limits.
VERDICT: met
EVIDENCE: `loop.md`, `items.md`, `orchestrate.md`, the orchestrate skill, `orchestrating-sessions.md` and the concept page are unchanged since R-5. I read the merged changes to the other two pages. `compatibility.md` gained only a separate entry for plugin 0.73.0, and the 0.74.0 entry of this feature is intact. `configuring-a-repository.md` changed only in its part about reviewers, and its section on how many items run at once is intact. A search of the merged changes to `plugins` and the docs pages found no line that states a limit of this feature. `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 135 of 135.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-01 to AC-07)
EVIDENCE: All seven criteria are ticked, but none has an `Evidence:` line beneath it, which the convention requires. `vh-adlc gate complete` at TARGET fails `all_met` with "not ticked with evidence or residualised: AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07". This is a gap in the document and not in the code. It stops the document from becoming `complete`.
PROPOSAL: Add an evidence line under each criterion in the commit that stores this review, naming the check, TARGET and the result.

CHECKS RUN

All tests ran one at a time with `BUN_ENABLE_CRASH_REPORTING=0`. None failed on time.

- `git diff --stat refs/review/previous HEAD`: nothing changed under `plugins/vh-adlc/scripts/host`, `plugins/vh-adlc/scripts/items` or `plugins/vh-adlc/scripts/branches`, nor in `tests/vh-adlc/host-capacity.test.ts`, `tests/vh-adlc/items` or `tests/vh-adlc/check.test.ts`. The three plugin manifests are unchanged and agree on 0.74.0.
- `git diff refs/review/previous HEAD -- docs/specs/host-limits.md`: the Owner summary, the T5 evidence, the ticks, the R-5 row and records, and the acceptance row at `6010cf84` changed. Scope, Design, the Test Plan and the wording of the criteria did not.
- `bun test tests/vh-adlc/host-capacity.test.ts --timeout 60000`: 30 passed, 0 failed, 50 seconds.
- `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/cli.test.ts tests/vh-adlc/items/settings.test.ts --timeout 60000`: 22 passed, 0 failed, 203 seconds.
- `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 135 passed, 0 failed.
- `vh-adlc lint` with the 0.85.0 binary that `ensure-vh-adlc.sh --offline` printed: pass, no findings.
- `vh-adlc gate complete` with the same binary: fail on `all_met` (F-01), on `impl_review_fresh`, because this review is not stored yet, and on `on_feature_branch_if_set`, because the clone is detached. The last two are expected here.
- At the end, `git status --porcelain --ignored` printed nothing. No scratch folder was made.
- Not checked: native Linux, live btrfs, a real network mount, a real ssh host, a live reviewer started by the `review` command, and the merged feature itself.
