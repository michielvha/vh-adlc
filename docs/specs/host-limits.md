---
status: draft
status_description: "Being specified; no review yet, and one question waits for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/531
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
`.vh-adlc/items.yaml` still counts.

Work that only reads, such as an investigation or a review of a spec, no longer waits for a busy processor. It
checks the disk only. That was asked for in issue #150.

No limit becomes tighter than today. If you set the percentage yourself, it still applies. The check for a busy processor stays for new items, builds and tests, so a higher number does not start
more work on a machine that is already busy.

The risk is memory. The number comes from the memory a machine has, and not from what is free at that moment. Two
orchestrators on one machine each get the full number, as today. If that is too much somewhere, set a lower number.

More sessions at once also use up your model allowance faster. That is why the number is the one question for you,
under Open Questions.

This part can ship before the automatic cleanup, which has its own document: [automatic cleanup](automatic-cleanup.md).
It needs no change to your settings and no new permission. Until it ships, `VH_ADLC_MAX_USED_PCT=101` in the
environment of your sessions switches the percentage off. Nothing is built, and nobody has reviewed this text.

### Background

**Harm.** A developer's work waits while the machine has room. It happens on every start on a large disk that is 90%
full, and at the fourth item on every machine.

**The simplest alternative** is to change no code and set the numbers on each host and in each repository. Both
settings exist. It means an environment variable on every host and a commit in every repository, and one number per
repository cannot fit hosts of different sizes. The design below changes two defaults and adds one option.

| Limit today | Where | What goes wrong |
| --- | --- | --- |
| Blocked when less than 20 GiB is free, or when 90% is used | `plugins/vh-adlc/scripts/host/capacity.sh:21-22` | 90% of a 900 GiB disk leaves 90 GiB unused. A filesystem smaller than 20 GiB never passes; the `/tmp` of 16 GiB measured in [host cleanup](host-cleanup.md) is one |
| `max_running` is 3 when the settings name no number | `plugins/vh-adlc/scripts/items/settings.ts:30`, `plugins/vh-adlc/scripts/items/start.ts:82-83` | The same number on every host |
| The load limit holds for all work | `plugins/vh-adlc/references/loop.md`, "Check host capacity before any fan-out" | A spec review waits for a build, [#150](https://github.com/michielvha/vh-adlc/issues/150) |

Light readings on one Mac on 2027-01-02: 18 CPUs, 48 GiB of memory, 81 GiB free at 91% used. The Claude and Codex
processes that ran used 70 to 240 MB each. Builds and tests that sessions start need more, and were not measured.

## Scope

In:

- the disk rule of `capacity.sh`;
- the default of `max_running`;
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
quarter of the filesystem's size when that is less.

| Filesystem | Minimum | Today |
| --- | --- | --- |
| 900 GiB | 20 GiB | 90 GiB |
| 200 GiB | 20 GiB | 20 GiB |
| 40 GiB | 10 GiB | 20 GiB |
| 16 GiB | 4 GiB | always blocked |

- `VH_ADLC_MIN_FREE_GIB` is used as it is, without the quarter.
- `VH_ADLC_MAX_USED_PCT` applies only when it is set.
- The line for each filesystem names the limit that applied.
- `df` does not show a user's quota, so a quota that is nearly full is not seen. That is so today too.

### How many items

`capacity.sh` prints one more line, before the verdict:

```text
sessions: 12 by default (18 CPUs, 48 GiB memory)
```

The number is the smaller of the CPU count and the memory divided by 4 GiB, rounded to the nearest whole number, and at least
3. When the memory cannot be read, it is 3. The memory comes from `/proc/meminfo` on Linux and `sysctl hw.memsize` on macOS.

| Host | Default |
| --- | --- |
| 4 CPUs, 8 GiB | 3 |
| 8 CPUs, 32 GiB | 8 |
| 18 CPUs, 48 GiB | 12 |
| 40 CPUs, 128 GiB | 32 |

4 GiB for each item is a judgement: a chat itself is small, and the rest is for the build or test it starts. It is
not a measured need.

`start` already runs `capacity.sh` first. When the settings name no `max_running`, it takes the number from that
line. The number is worked out by the script on the host where the item starts. For work on another host the
script travels along (`plugins/vh-adlc/scripts/items/remote.ts:35`), and an absent `max_running` stays absent in the
settings that travel. The refusal says where the number comes from: the settings, or the size of the host.

In a container, the CPUs and memory can be those of the whole machine. Set a number there.

A repository without `.vh-adlc/items.yaml` has no `start`. There the orchestrate skill allows three workers at a
time. It will allow the number on the `sessions:` line.

### Work that only reads

`capacity.sh --no-load [PATH...]` checks the disk and leaves the load out. `loop.md` names which work uses what:

| Work | Check |
| --- | --- |
| Starting an item, a worktree or a session; a build, a test suite, an end-to-end or cluster run | All limits |
| A sub-agent or review that only reads, an investigation, an edit of a document | `--no-load` |

A review that runs the project's tests is in the first row. `start` always uses all limits, because it makes a
worktree and cannot know what the chat will do in it.

### Choices made here

- The percentage goes away as a default instead of moving to 95%. A percentage is the wrong measure for a big disk
  at any value.
- The number of items never falls below today's 3, also on a host with 2 CPUs. Lower would stop work that runs today.
- The sum is in `capacity.sh` only, because that script already runs on every host and is what the skill without
  `start` uses.

## Acceptance Criteria

- [ ] AC-01: Without `VH_ADLC_*` variables, a filesystem with at least 20 GiB free passes at any used percentage. One
  smaller than 80 GiB passes from a quarter of its size. Just below either minimum it blocks, and the line names the
  minimum.
- [ ] AC-02: `VH_ADLC_MIN_FREE_GIB` is used as given on a filesystem of any size, and `VH_ADLC_MAX_USED_PCT` blocks
  only when it is set.
- [ ] AC-03: `capacity.sh` prints the default number for the host as the table under Design gives it, 3 when that is
  higher than the result, and 3 when the memory cannot be read.
- [ ] AC-04: Without `max_running` in the settings, `start` allows as many running items of one chat as the host
  gives, and refuses the next one with the number and its origin. With `max_running`, that number applies, also
  when it is lower than 3.
- [ ] AC-05: An item started on another host without `max_running` gets the number of that host.
- [ ] AC-06: With `--no-load`, the load never blocks and the disk still does. Without it, the load blocks as today.
- [ ] AC-07: `loop.md` names the work for each form of the check. The orchestrate skill, the guides and the concept
  page no longer give 3 as the limit. The compatibility page says what changes and how to keep the old limits.

## Test Plan

Tests put a small `df`, `getconf` and `sysctl` in front of the real ones on `PATH`, so a case chooses the sizes. The
memory file is read from a path that a test can set.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/host-capacity.test.ts`: the four sizes of the table, each just above and just below its minimum, and a 900 GiB disk at 97% with 27 GiB free |
| AC-02 | The same file: a 16 GiB filesystem with the variable at 20 blocks; 91% used blocks with the percentage at 90 and passes without it |
| AC-03 | The same file: the four hosts of the table, a host with 2 CPUs and unreadable memory |
| AC-04 | `tests/vh-adlc/items/start.test.ts`: the last item that fits and the first that does not, with and without the setting; `settings.test.ts`: an absent number stays absent |
| AC-05 | `tests/vh-adlc/items/cli.test.ts`, with a stand-in for `ssh`: the script that travels prints another number than this host's |
| AC-06 | `tests/vh-adlc/host-capacity.test.ts`: a load above the limit with and without the option, and a full disk with it |
| AC-07 | The implementation reviewer reads the pages against the criterion |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: How many items may one orchestrator run when no number is set?

**Recommendation:** A. It follows the machine, and the check for a busy processor still holds back new items when it is full.

| Option | You get | It costs |
| --- | --- | --- |
| **A. One per CPU and per 4 GiB, whichever is less** | 12 on an 18-CPU, 48 GiB machine, 32 on a 40-CPU, 128 GiB one | More sessions use your model allowance faster, and 4 GiB is a judgement |
| **B. The same, but at most 8** | More than today, and a known top | A large machine stays partly unused unless you set a number |
| **C. Keep 3** | Nothing changes | You set a number in every repository |

**Why this is yours:** it decides how fast your sessions can use up the allowance you pay for.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Issue #531](https://github.com/michielvha/vh-adlc/issues/531): the request.
- [Issue #150](https://github.com/michielvha/vh-adlc/issues/150): which work the load limit should hold back.
