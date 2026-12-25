---
status: draft
status_description: "Draft from the product improvement review; not yet reviewed or accepted."
issue: null
goal: "One read-only command shows every workstream ledger entry whose recorded state the forge, Git or the host's session list contradicts, so a status pass finds stalled work without relying on the orchestrator's memory."
covers:
  - plugins/vh-adlc/scripts/orchestrate/
  - plugins/vh-adlc/scripts/git-read.ts
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - tests/vh-adlc/orchestrate/
  - docs/concepts/orchestration.md
  - docs/reference/cli.md
---

# Plan: Workstream check

Adds a machine-readable block to the workstream ledger and a read-only command that compares each entry with
the forge, the local worktrees and, where the host gives one, the session list. The status pass runs it first.

## Context

### Owner summary

The orchestration procedure promises that you never have to ask why a session is still open. It keeps that
promise through 418 lines of rules the orchestrator applies from memory on every status pass. In the largest
adopter's workstream, sessions waited unseen on permission prompts for 6 and 11 hours, 13 created sessions
never started and were noticed after more than two hours, a reviewed pull request sat in conflict for three
days, and 11 unpushed commits of an archived session were found by accident ten days later. Each of those
states was readable from the forge, from Git or from the host's session list the whole time.

This feature adds one command, `check`, that reads them. The orchestrator keeps a small structured block in
the ledger with one entry per work item: its state, session, worktree, branch, pull request and what it waits
on. The command compares every entry with what it finds and prints one finding per disagreement, such as "pull
request merged, entry still running", "pull request in conflict", "blocker cleared", "no report for 5 hours",
"suspended entry has 11 unpushed commits" or "session pending for 40 minutes". The status pass runs it before
anything else and must act on, or record, every finding.

The command only reads. It starts, messages, archives and merges nothing, and it changes no rule about what
the orchestrator may do. It is not the dispatcher that unattended workstream dispatch builds; it is the check
any orchestrator, human-started or not, can run.

Forge checks work for GitHub origins. Session checks need the orchestrator to pass the host's session list as
a file, because hosts differ; without it those checks are skipped and the output says so. Worktree checks cover
this host only.

Nothing is built yet; the checks in the Test Plan are planned. One question is open for you (Q1). Accepting
this document authorises implementing it on a feature branch; merging and releasing stay separate.

### Background

Harm: work stalls unseen, and the owner finds it. The simplest alternative without machinery is the prose rule
that exists: run a status pass at least every two hours and list every session's state
(`plugins/vh-adlc/references/orchestrate.md:150-166`). The log below shows it failing under load, when the
orchestrator has forty entries to hold and each check is several tool calls it must remember to make. One
command that makes all of them is the smallest step that does not depend on that memory.

Measured at `6f671969`:

- The status pass is entirely prose: `references/orchestrate.md:148-193`. For each recorded blocker it says to
  "read the source that clears it, the PR or issue state with the forge CLI" (`:180`), and for permission
  prompts to read the host's session list (`:186`). No script does either. `plugins/vh-adlc/scripts/host/`
  holds `capacity.sh` and `remote-control.sh` only.
- The orchestration feature excluded helpers by name: "Any new binary command, settings file, schema or helper
  script" (`docs/specs/workstream-orchestration.md`, Scope, Out of scope).
- The ledger is "a tracking issue the project procedure or the owner names" (`references/orchestrate.md:175`),
  and its content is described in one glossary row (`:17`) with no fixed shape.
- From the largest adopter's workstream log (private; 827 entries, 2026-12-12 to 2026-12-25):

  | What sat unnoticed | For how long | Readable from |
  | --- | --- | --- |
  | 13 sessions created and never started | 2 h 15 min | Session list |
  | Two sessions waiting on a permission prompt | 6 h and more than 11 h | Session list |
  | A reviewed pull request in conflict with the default branch | 3 days | Forge |
  | Two idle sub-sessions holding test slots | 1 and 2 days | Ledger timestamps |
  | A fix session that never started | About 19 h | Session list |
  | 11 unpushed commits in an archived session's worktree | 10 days | Git |

  The same log has 38 entries about a pull request found in conflict or merged again, and 12 about unpushed or
  uncommitted work found late. Its orchestrator kept the ledger in a local text file, not in an issue.
- [Unattended workstream dispatch](unattended-workstream-dispatch.md) is in progress and covers
  `references/orchestrate.md` and `plugins/vh-adlc/scripts/host/`. It builds a coordinator for one Codex host
  that claims and starts work. It does not add a check an orchestrator session runs.

Native feature check: the supported harnesses list their sessions and their states (on Claude Code,
`claude agents --json`, which `references/orchestrate.md:186` already names). This feature uses that listing
as input and adds no session tracking of its own. No harness compares a ledger with the forge and Git, so that
comparison is the part built here. It has no fallback to retire.

## Scope

In scope:

- A ledger block with a fixed shape, and the rule that the orchestrator keeps it current.
- `bun scripts/orchestrate/cli.ts check`, read-only, with the findings listed in Design.
- The status pass rule that runs it, in `references/orchestrate.md` and the orchestrate skill.
- The orchestration concept page and the CLI reference.

Out of scope, by name:

- Starting, messaging, interrupting or archiving a session, merging, or editing the ledger. The command reads.
- Reading a host's sessions itself. The orchestrator passes the list as a file in the shape Design gives.
- Not handled: worktrees on another host. An entry that names another host gets its forge checks, and its
  worktree checks are reported as skipped.
- Not handled: a forge other than GitHub. Forge checks are reported as unknown there.
- Capacity, which `scripts/host/capacity.sh` already checks.
- Merge ordering or a merge queue.
- Any change to what the orchestrator may decide or write.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Ledger block | The fenced block in the workstream ledger that holds one structured entry per work item |
| Entry | One work item's record in the ledger block |
| Finding | One disagreement between an entry and what the command read, with a code, the entry and one sentence |

### The ledger block

The ledger holds one fenced code block whose info string is `json vh-adlc-workstream`. It is a JSON object
with `entries`, a list. Prose around the block stays free. Each entry has:

| Field | Required | Value |
| --- | --- | --- |
| `item` | Yes | The work item: an issue or pull request URL, or a short name when it has none |
| `state` | Yes | `queued`, `running`, `waiting`, `suspended` or `finished` |
| `last_report` | For `running` and `waiting` | The time of the sub-session's last report, RFC 3339 |
| `host` | No | The host name the session and worktree are on |
| `session` | No | The host's session ID |
| `worktree` | No | The absolute path of the owned worktree |
| `branch` | No | The feature branch |
| `pr` | No | The pull request number in the repository under `--repo` |
| `waiting_on` | For `waiting` | A list of `{ "kind": "pr" \| "issue" \| "owner" \| "resource" \| "release", "ref": "<number, name or question>", "since": "<RFC 3339>" }` |

`finished` entries stay in the block until their session is archived and their worktree is removed, and are
then deleted from it. An unknown field or a missing required field is an input error, not a finding.

`references/orchestrate.md` (Status pass) gains the rule that the orchestrator updates the block in the same
edit as the ledger's prose, and that a workstream without the block gets one at the next status pass.

### The command

`bun scripts/orchestrate/cli.ts check --repo <checkout> (--ledger <file> | --ledger-issue <number>)
[--sessions <file>] [--stale-after <minutes>] [--owner-wait-after <hours>] [--now <RFC 3339>]`

- `--ledger` reads a file that holds the block or only its JSON. `--ledger-issue` reads that issue's body from
  the repository's GitHub origin with one `gh issue view --json body` call.
- `--sessions` names a JSON file with a list of `{ "id", "state", "since" }`, where `state` is `working`,
  `idle`, `pending`, `failed`, `archived` or `permission`. The orchestrator writes it from its host's listing.
- `--stale-after` defaults to 120, the status pass interval (`references/orchestrate.md:150`).
  `--owner-wait-after` defaults to 24. `--now` exists for tests.
- `--help` and any bad flag print the usage with every flag, and name the flag that was wrong.

It prints one JSON object: `status` (`clean` or `findings`), `checked` (the number of entries), `skipped` (the
checks it could not make, each with a reason) and `findings`. It exits 0 for both statuses and 2 for an input
error. Each finding has `code`, `item` and `message`.

| Code | Raised when |
| --- | --- |
| `pr-merged` | The entry is not `finished` and its pull request is merged |
| `pr-closed` | The entry is not `finished` and its pull request is closed without a merge |
| `pr-conflicting` | The pull request is open and the forge reports it as conflicting |
| `pr-checks-failing` | The pull request is open and a completed check on its head failed |
| `blocker-cleared` | A `waiting_on` of kind `pr` names a merged pull request, or of kind `issue` a closed issue |
| `no-report` | The entry is `running` and `last_report` is older than `--stale-after` |
| `owner-wait-old` | A `waiting_on` of kind `owner` is older than `--owner-wait-after` |
| `unpushed` | The entry is `suspended` or `finished`, its worktree is on this host, and its branch has commits its upstream lacks or has no upstream. The message gives the count |
| `uncommitted` | The entry is `suspended` or `finished` and its worktree on this host has changed or untracked files. The message gives the count |
| `worktree-missing` | The entry names a worktree on this host that does not exist, and the entry is not `finished` |
| `worktree-unlisted` | `git worktree list` for `--repo` shows a worktree no entry names, other than the main checkout and the one the command runs in |
| `session-pending` | With `--sessions`: the entry's session has been `pending` for more than 10 minutes |
| `session-failed` | With `--sessions`: the entry's session is `failed` |
| `session-permission` | With `--sessions`: the entry's session waits on a permission prompt |
| `session-missing` | With `--sessions`: a `running` or `waiting` entry names a session the list does not hold |
| `session-archived` | With `--sessions`: a `running` or `waiting` entry's session is `archived` |
| `unknown` | A read for this entry failed, timed out or returned something the command could not parse |

A failed read never counts as clear, merged or done, as `references/orchestrate.md:182` requires: it produces
an `unknown` finding for that entry and the other entries are still checked. Without `--sessions`, the session
checks are listed once under `skipped`. An entry whose `host` is set and is not this machine's host name has
its worktree checks listed under `skipped`. A repository whose origin is not on GitHub has its forge checks
listed under `skipped`.

Forge reads use `gh pr view <n> --json state,mergedAt,mergeable,statusCheckRollup` and
`gh issue view <n> --json state`, one call per distinct number, through the repository's origin. Git reads use
the read helpers in `plugins/vh-adlc/scripts/git-read.ts`, which already clear the hook environment
(`plugins/vh-adlc/scripts/git-read.ts:41-63`). The command writes nothing: no file, no ref, no comment. Two
runs at once are independent. A ledger edited while the command runs is read once, at the start.

### In the status pass

`references/orchestrate.md` (Status pass) gains, as its second step after the context call: run `check` with
the ledger and, where the host lists sessions, the session file; for each finding, act under the existing rule
that covers it (Close-out for `pr-merged`, Admission for `blocker-cleared`, the permission-prompt report for
`session-permission`, and so on) or record in the ledger why it stands; the table that ends the pass lists
every finding that still stands. The orchestrate skill's Start names the command. The existing prose rules stay
as the description of what to do with each state; the command only makes sure each state is seen.

### Compatibility

A workstream without a ledger block gets an input error that says how to add one; nothing else changes for it.
The feature adds a script directory and a rule and removes nothing, so no operator action is recorded.

## Acceptance Criteria

- [ ] AC-01: For a ledger whose entries match the forge, Git and the session list, `check` prints `status:
      clean`, the number of entries checked and no finding.
- [ ] AC-02: `check` raises `pr-merged`, `pr-closed`, `pr-conflicting`, `pr-checks-failing` and
      `blocker-cleared` for entries whose forge state is as the table in Design describes, and for no other
      entry.
- [ ] AC-03: `check` raises `no-report` and `owner-wait-old` at the default limits and at limits given by flag.
- [ ] AC-04: `check` raises `unpushed` and `uncommitted` with the right counts for a suspended entry's
      worktree, raises `worktree-missing` for a path that does not exist and `worktree-unlisted` for a worktree
      no entry names, and raises none of them for the main checkout.
- [ ] AC-05: With a session file, `check` raises each of the five session findings for the matching state, and
      without one it lists the session checks under `skipped` and raises none.
- [ ] AC-06: When a forge read fails for one entry, that entry gets an `unknown` finding, no entry is reported
      as merged or cleared because of the failure, and the remaining entries are checked.
- [ ] AC-07: `check` leaves the repository, its refs, the worktrees and the forge unchanged.
- [ ] AC-08: A ledger without the block, with an unknown field or with a missing required field gives exit
      code 2 and a message that names the entry and the field; `--help` and a wrong flag print every flag.
- [ ] AC-09: The orchestration reference requires the ledger block and makes `check` the status pass's second
      step, and the orchestrate skill names the command.
- [ ] AC-10: The orchestration concept page describes the ledger block and the command in the glossary's
      terms, and the CLI reference lists the command with its flags.

## Test Plan

The tests use a temporary repository with a local bare remote and a `gh` stand-in on `PATH` that answers from
a fixture file and records every call, as the triage and ship tests do.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/orchestrate/check.test.ts`: a five-entry ledger, one per state, with matching fixtures. Expect `clean`, `checked: 5` |
| AC-02 | The same file: one entry per forge finding plus one open, mergeable, passing pull request. Expect exactly the five codes, each on its own entry |
| AC-03 | The same file with `--now`: reports 119 and 121 minutes old, an owner wait 23 and 25 hours old, then the same with `--stale-after 30` and `--owner-wait-after 1` |
| AC-04 | The same file: a suspended entry whose worktree has two commits ahead of its upstream and three changed files, one with no upstream, a path that does not exist, and an extra worktree. Expect counts 2 and 3 in the messages and no finding for the main checkout |
| AC-05 | The same file: a session file with one session per state, then the run without the file |
| AC-06 | The same file: the stand-in exits 1 for one pull request number. Expect one `unknown`, no `pr-merged` or `blocker-cleared` for that entry, and the other entries' findings unchanged |
| AC-07 | The same file: `git for-each-ref`, `git worktree list`, `git status --porcelain` in every worktree and the stand-in's call log before and after a run with findings. Expect equal refs, worktrees and statuses, and only `view` calls in the log |
| AC-08 | The same file: a body with no block, an entry with `stat` for `state`, a `waiting` entry with no `waiting_on`, `--help` and `--ledgr`. Expect exit 2, the entry's `item` and the field in the message, and all seven flags in the usage |
| AC-09 | `tests/vh-adlc/orchestrate/procedure.test.ts` requires the ledger block's info string and the `check` step in `references/orchestrate.md` and the command in the orchestrate skill, and fails on the text at `6f671969` |
| AC-10 | Reading `docs/concepts/orchestration.md` and `docs/reference/cli.md` against Design: every field of the entry table and every flag appears |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: Where does the ledger block live?

**Recommendation:** A. The procedure already makes the tracking issue the one durable ledger, and a block in
its body is visible to you and to a replacement orchestrator without access to any host.

| Option | You get | It costs |
| --- | --- | --- |
| **A. In the ledger issue's body** | One ledger, readable from anywhere, as the procedure describes today | One forge read per check, and the orchestrator rewrites the issue body on every update |
| **B. In a file under the host's state directory** | No forge call and no body edits; works without an issue | A second place that can disagree with the issue, and a replacement orchestrator on another host cannot read it |

**Why this is yours:** the largest adopter's orchestrator chose a local file on its own, against the written
procedure, so the procedure and practice disagree, and which one becomes the rule changes what a replacement
orchestrator can recover.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
