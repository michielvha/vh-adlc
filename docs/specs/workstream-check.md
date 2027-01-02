---
status: superseded
status_description: "Replaced on 2026-12-27 by docs/specs/work-item-lifecycle.md, which the owner accepted that day; it was never built. vh-adlc gate superseded: pass (rules 1, docs 6be2e06)"
issue: null
goal: "One read-only command reports, for the entries a workstream ledger holds, each recorded state that the forge, the local worktree or a supplied session list contradicts, and says which checks it could not make."
covers:
  - plugins/vh-adlc/scripts/orchestrate/
  - plugins/vh-adlc/scripts/git-read.ts
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/
  - tests/vh-adlc/orchestrate/
  - tests/vh-adlc/check.test.ts
  - docs/concepts/orchestration.md
  - docs/reference/cli.md
---

# Plan: Workstream check

Adds a machine-readable block to the workstream ledger and a read-only command that compares each entry with
the forge, the entry's local worktree and, where the host gives one, the session list. The status pass runs it
right after its context call.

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
"suspended entry is 11 commits ahead of its upstream" or "session pending for 40 minutes". The status pass runs
it right after its context call and must act on, or record, every finding. A finding is a snapshot: before the
orchestrator archives, merges, frees a slot or tells a session to continue, it reads that source again.

The command checks only what the ledger names. A worktree no entry names is not seen, so an entry stays in
the block until its worktree is gone. When a check could not be made, the result is `incomplete`, never
`clean`.

The command only reads. It starts, messages, archives and merges nothing, and it changes no rule about what
the orchestrator may do. It is not the dispatcher that unattended workstream dispatch builds; it is the check
any orchestrator, human-started or not, can run.

Forge checks work for GitHub. Session checks need the orchestrator to pass the host's session list as a file,
because hosts differ. Worktree checks cover this host only. Each skipped check is listed in the output.

The block holds host names, session IDs and absolute paths. In an issue of a public repository those are
public, so such a ledger either lives in a private repository or leaves those fields out, and the command says
so when it finds them in a public one.

Adoption is per workstream. A workstream without the block keeps today's status pass.

Nothing is built yet; the checks in the Test Plan are planned. An advisory read of the first draft led to
dropping a listing of unnamed worktrees, to the `incomplete` result and to the privacy rule. One spec review
of record (R-1) has run and its findings are applied. The owner decided on 2026-12-25 that the ledger block
lives in the ledger issue's body, as Design describes; a local file stays an input the command can read.
Accepting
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

- A ledger block with a fixed shape, and the rule that an orchestrator that adopts it keeps it current.
- `bun scripts/orchestrate/cli.ts check`, read-only, with the findings listed in Design.
- The status pass rule that runs it, in `references/orchestrate.md` and the orchestrate skill.
- The orchestration concept page and the CLI reference.

Out of scope, by name:

- Starting, messaging, interrupting or archiving a session, merging, or editing the ledger. The command reads.
- Reading a host's sessions itself. The orchestrator passes the list as a file in the shape Design gives.
- Not handled: worktrees on another host. An entry that names another host gets its forge checks, and its
  worktree checks are listed as skipped.
- Not handled: a forge other than GitHub. Forge checks are listed as skipped there.
- Not handled: a worktree or session that no entry names. The 11 unpushed commits in the Background table are
  found only while their entry is still in the block, which is why an entry stays until its worktree is gone.
  A host with many unrelated worktrees would otherwise get a long list nobody acts on.
- Whether work is published. The command compares a branch with its recorded upstream and does not fetch.
  Proof that a branch's tip is merged stays with `references/branches.md`.
- Running on its own. The command runs when an orchestrator runs it; it does not watch.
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
| `pr` | No | The pull request: a number in the repository under `--repo`, or a full pull request URL for another repository |
| `waiting_on` | For `waiting` | A list of `{ "kind": "pr" \| "issue" \| "owner" \| "resource" \| "release", "ref": "<number, URL, name or question>", "since": "<RFC 3339>" }`. A `pr` or `issue` ref is a number under `--repo` or a full URL |

`suspended` and `finished` entries stay in the block until their session is archived and their worktree is
removed or the owner has said it is kept on purpose, and are then deleted from it. An unknown field or a
missing required field is an input error, not a finding.

The block holds host names, session IDs and absolute paths. A ledger issue in a public repository leaves
`host`, `session` and `worktree` out, and the checks that need them are then skipped.

`references/orchestrate.md` (Status pass) gains the rule that an orchestrator whose ledger has the block
updates it in the same edit as the ledger's prose, re-reading the issue body before each edit so a newer body
is never overwritten with an older one. The single-writer rule for the ledger is unchanged
(`references/orchestrate.md:171`). A workstream adopts the block when its orchestrator adds it; nothing adds
it automatically.

### The command

`bun scripts/orchestrate/cli.ts check --repo <checkout> (--ledger <file> | --ledger-issue <number>)
[--sessions <file>] [--stale-after <minutes>] [--owner-wait-after <hours>] [--now <RFC 3339>]`

- `--ledger` reads a file that holds the block or only its JSON. `--ledger-issue` takes an issue number in the
  repository's GitHub origin or a full issue URL in any repository, and reads its body with one
  `gh issue view --json body` call.
- `--sessions` names a JSON file `{ "host": "<host name>", "complete": true | false, "sessions": [ { "id",
  "state", "since" } ] }`, where `state` is `working`, `idle`, `pending`, `failed`, `archived` or `permission`.
  The orchestrator writes it from one host's listing, names that host, and sets `complete` to false when the
  listing may omit sessions, such as archived ones or those of another profile. Session checks apply to an
  entry whose `host` equals the file's `host`, or that has no `host`.
- `--stale-after` defaults to 120, the status pass interval (`references/orchestrate.md:150`).
  `--owner-wait-after` defaults to 24. `--now` exists for tests.
- `--help` and any bad flag print the usage with every flag, and name the flag that was wrong.

It prints one JSON object: `status`, `checked` (the number of entries), `skipped` (the checks it could not
make, each with a reason) and `findings`. `status` is `findings` when there is at least one finding,
`incomplete` when there is none and `skipped` is not empty, and `clean` only when every check for every entry
was made and found nothing. It exits 0 for all three and 2 for an input error, which includes a ledger that
cannot be read. Each finding has `code`, `item` and `message`.

| Code | Raised when |
| --- | --- |
| `pr-merged` | The entry is not `finished` and its pull request is merged |
| `pr-closed` | The entry is not `finished` and its pull request is closed without a merge |
| `pr-conflicting` | The pull request's `state` is `OPEN` and the forge reports `mergeable` as `CONFLICTING`. For an open pull request `UNKNOWN` gives an `unknown` finding, not a pass. `mergeable` is not read for a merged or closed one |
| `pr-checks-failing` | The pull request is open and its `statusCheckRollup` holds a completed check run whose `conclusion` is anything other than `SUCCESS`, `NEUTRAL` or `SKIPPED`, or a status context whose `state` is `FAILURE` or `ERROR` |
| `blocker-cleared` | A `waiting_on` of kind `pr` names a merged pull request, or of kind `issue` a closed issue |
| `blocker-closed` | A `waiting_on` of kind `pr` names a pull request that is closed without a merge, so the wait can never end as recorded |
| `no-report` | The entry is `running` and `last_report` is older than `--stale-after` |
| `owner-wait-old` | A `waiting_on` of kind `owner` is older than `--owner-wait-after` |
| `ahead-of-upstream` | The entry is `suspended` or `finished`, its worktree is on this host, and its branch has commits its recorded upstream lacks. The message gives the count. Nothing is fetched |
| `no-upstream` | The same entry's branch has no upstream configured |
| `upstream-gone` | The same entry's branch has an upstream configured whose ref no longer exists locally, as after the remote branch was deleted and pruned. The message gives the number of commits on the branch that the default branch's local tracking ref lacks |
| `uncommitted` | The entry is `suspended` or `finished` and its worktree on this host has changed or untracked files. The message gives the number of files, with each untracked file counted |
| `worktree-missing` | The entry names a worktree on this host that is not a registered worktree of the repository under `--repo`, and the entry is not `finished` |
| `ledger-public` | The ledger was read from an issue of a public repository and an entry holds `host`, `session` or `worktree` |
| `session-pending` | With `--sessions`: the entry's session has been `pending` for more than 10 minutes |
| `session-failed` | With `--sessions`: the entry's session is `failed` |
| `session-permission` | With `--sessions`: the entry's session waits on a permission prompt |
| `session-missing` | With a session file whose `complete` is true: a `running` or `waiting` entry names a session the list does not hold |
| `session-archived` | With `--sessions`: a `running` or `waiting` entry's session is `archived` |
| `unknown` | A read for this entry failed, timed out or returned something the command could not parse |

A failed read never counts as clear, merged or done, as `references/orchestrate.md:182` requires: it produces
an `unknown` finding for that entry and the other entries are still checked. A missing `gh`, a failed sign-in
and a timeout are such failures. Without `--sessions`, the session checks are listed once under `skipped`; with
a session file whose `complete` is false, `session-missing` is. An entry whose `host` is set and differs from
the session file's `host` has its session checks listed under `skipped` and gets no session finding. An entry
whose `host` is set and is not this machine's host name has its worktree checks listed under `skipped`. A repository whose origin is not on GitHub
has its forge checks listed under `skipped`.

Forge reads use `gh pr view <number or URL> --repo <origin's owner/name> --json
state,mergedAt,mergeable,statusCheckRollup` and `gh issue view` with `--json state`, one call per distinct
pull request or issue, where a pull request and an issue with the same number are distinct. A URL names its
own repository and is passed without `--repo`. With `--ledger-issue`, one `gh repo view --json visibility`
call reads whether the ledger's repository is public. Git reads are `git worktree list --porcelain`,
`git status --porcelain --untracked-files=all`, `git rev-parse --verify --quiet @{upstream}` and
`git rev-list --count` against the upstream, or against the default branch's tracking ref when the upstream
is gone, in the entry's worktree, run through
`gitEnvironment` in `plugins/vh-adlc/scripts/git-read.ts:41-63`, which clears the hook environment. None of
them fetches. The command changes nothing in the repository, its refs, the worktrees' files or the forge. Two
runs at once are independent. A ledger edited while the command runs is read once, at the start.

### In the status pass

For a workstream whose ledger has the block, `references/orchestrate.md` (Status pass) gains a step after the
context call and its stale-plugin rule: run `check` with the ledger and, where the host lists sessions, the
session file. For each finding the orchestrator acts under the existing rule that covers it (Close-out for
`pr-merged`, Admission for `blocker-cleared`, the permission-prompt report for `session-permission`, and so
on) or records in the ledger why it stands, and the table that ends the pass lists every finding that still
stands and every skipped check.

A finding is a snapshot and authorises nothing. Before archiving a session, admitting work, freeing a slot,
merging or telling a session to continue, the orchestrator reads the source again, as Close-out and Admission
already require (`references/orchestrate.md:96`, `:355-369`). `pr-merged` says what the forge shows for one
pull request; it does not say that a feature is complete or that cleanup may run.

When the command cannot run or the ledger cannot be read, the pass continues by the existing prose rules and
its table says the check did not run. The orchestrate skill's Start names the command.

### Compatibility

A workstream without a ledger block keeps today's status pass; running `check` on it gives an input error that
says how to add the block. The command is a plugin script and runs from the session's own plugin, so an
orchestrator on an older plugin simply does not have it. If a later change to the block's shape would make an
older orchestrator damage it, that release raises the [plugin session floor](plugin-session-floor.md). The
feature adds a script directory and a rule and removes nothing, so no operator action is recorded.
[Unattended workstream dispatch](unattended-workstream-dispatch.md) may run the same command from its
coordinator; this feature adds no second writer, wake-up or close-out path.

## Acceptance Criteria

- [ ] AC-01: For a ledger whose entries match the forge, Git and a complete session list, `check` prints
      `status: clean`, the number of entries checked, no finding and nothing skipped.
- [ ] AC-02: `check` raises `pr-merged`, `pr-closed`, `pr-conflicting`, `pr-checks-failing`,
      `blocker-cleared` and `blocker-closed` for entries whose forge state is as the table in Design describes,
      and for no other entry.
- [ ] AC-03: `check` raises `no-report` and `owner-wait-old` at the default limits and at limits given by flag.
- [ ] AC-04: `check` raises `ahead-of-upstream` and `uncommitted` with the right counts for a suspended
      entry's worktree, `no-upstream` for a branch without one, `upstream-gone` with its count for a branch
      whose upstream ref was pruned, and `worktree-missing` for a path that is not a registered worktree, and
      raises nothing for a worktree no entry names.
- [ ] AC-05: With a complete session file, `check` raises each of the five session findings for the matching
      state. With an incomplete one it does not raise `session-missing`. For an entry on another host than the
      session file's, and without a session file, it raises none. In the last three cases the missing checks
      are under `skipped` and the status is not `clean`.
- [ ] AC-06: When a forge read fails for one entry, or the forge reports mergeability as unknown, that entry
      gets an `unknown` finding, no entry is reported as merged or cleared because of the failure, and the
      remaining entries are checked. A ledger issue that cannot be read gives an input error and no `clean`.
- [ ] AC-07: `check` leaves the repository, its refs, the worktrees and the forge unchanged.
- [ ] AC-08: A ledger without the block, with an unknown field or with a missing required field gives exit
      code 2 and a message that names the entry and the field; `--help` and a wrong flag print every flag.
- [ ] AC-09: The orchestration reference describes the ledger block, runs `check` after the context call for a
      workstream that has the block, says a finding is a snapshot that authorises nothing and that the pass
      continues without the command when it cannot run, and the orchestrate skill names the command.
- [ ] AC-11: A pull request given as a URL of another repository is read from that repository, and a pull
      request and an issue with the same number are read separately.
- [ ] AC-12: A ledger read from a public repository's issue whose entries hold `host`, `session` or `worktree`
      gives a `ledger-public` finding.
- [ ] AC-10: The orchestration concept page describes the ledger block, the command, its three statuses and
      its limits in the glossary's terms, and the CLI reference lists the command with its flags in a section
      for plugin commands.

## Test Plan

The tests use a temporary repository with a local bare remote and a `gh` stand-in on `PATH` that answers from
a fixture file and records every call. The repository's origin URL is set to a GitHub-shaped URL while pushes
and fetches use the local remote, so the forge path is exercised without the network. The stand-in's fixtures
are copied from real `gh pr view --json` and `gh issue view --json` output.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/orchestrate/check.test.ts`: a five-entry ledger, one per state, with matching fixtures, a complete session file, and a finished entry whose merged pull request reports `mergeable: UNKNOWN`. Expect `clean`, `checked: 5`, empty `findings` and empty `skipped`, and one `view` call per pull request and issue in the stand-in's log |
| AC-02 | The same file: one entry per forge finding, including a `waiting_on` pull request closed without a merge and a check run with conclusion `STARTUP_FAILURE`; one open, mergeable pull request whose checks are `SUCCESS`, `NEUTRAL` and `SKIPPED`; and one `waiting_on` whose pull request is still open. Expect exactly the six codes, each on its own entry |
| AC-03 | The same file with `--now`: reports 119, 120 and 121 minutes old (no finding, no finding, `no-report`), owner waits 23, 24 and 25 hours old (the same pattern), then `--stale-after 30` with reports 30 and 31 minutes old and `--owner-wait-after 1` with waits 60 and 61 minutes old |
| AC-04 | The same file: a suspended entry whose worktree is two commits ahead of its upstream and has three untracked files in one directory, a finished entry on a branch with no upstream, a finished entry whose upstream ref was deleted with `git update-ref -d` and whose branch has one commit the default branch lacks, an entry whose path does not exist, and one extra registered worktree no entry names. Expect counts 2 and 3 in the messages, `no-upstream`, `upstream-gone` with count 1 and `worktree-missing` on their own entries, and no finding that names the extra worktree |
| AC-05 | The same file: a complete session file with one session per state plus a `running` entry whose session is absent, pending sessions 9 and 11 minutes old, and a `running` entry whose `host` is another machine; the same file with `complete: false`; then no file. Expect the five codes and no session finding for the other-host entry, whose session checks are under `skipped`; then the same without `session-missing` and with it under `skipped`; then none and status `incomplete` |
| AC-06 | The same file: the stand-in exits 1 for one pull request, and returns `mergeable: UNKNOWN` for another. Expect one `unknown` each, no `pr-merged`, `pr-conflicting` or `blocker-cleared` for them, and the other entries' findings unchanged. With `--ledger-issue` and the stand-in failing the issue read, expect exit 2 |
| AC-07 | The same file: `git for-each-ref`, `git worktree list --porcelain`, the hash of every file and of the index in every worktree, and the stand-in's call log, before and after a run with findings on a worktree that is already dirty. Expect all equal and only `view` calls in the log |
| AC-08 | The same file, one case each: a body with no block (exit 2, a message that says how to add it); an entry with `stat` for `state` and a `waiting` entry with no `waiting_on` (exit 2, the entry's `item` and the field); `--ledgr` (exit 2, the flag named, usage printed); `--help` (exit 0, usage with the seven flags) |
| AC-09 | The orchestration procedure checks in `tests/vh-adlc/check.test.ts` gain cases that require the block's info string, the step's place after the context call, the snapshot sentence and the fallback sentence in `references/orchestrate.md`, and the command in the orchestrate skill. They fail on the text at `6f671969` |
| AC-10 | Reading `docs/concepts/orchestration.md` and `docs/reference/cli.md` against Design: every field, flag, status and each Scope limit appears with the same meaning |
| AC-11 | `tests/vh-adlc/orchestrate/check.test.ts`: an entry whose `pr` is a URL of another repository, and a ledger with pull request 17 merged and issue 17 open as two blockers. Expect the stand-in's log to show the URL call without `--repo`, and `blocker-cleared` for the pull request only |
| AC-12 | The same file: the stand-in answers `gh repo view --json visibility` with `PUBLIC` for a `--ledger-issue` run whose entry has a `worktree`. Expect `ledger-public`; with `PRIVATE`, none. One more case passes an issue URL of another repository to `--ledger-issue` and expects the stand-in's log to show that URL |

## Tasks

- [ ] T1 `tests/vh-adlc/orchestrate/check.test.ts` - the fixture repository, the `gh` stand-in and failing cases for a clean five-entry ledger and for input errors and usage; fail because the command does not exist (AC-01, AC-08)
- [ ] T2 `plugins/vh-adlc/scripts/orchestrate/cli.ts`, `plugins/vh-adlc/scripts/orchestrate/ledger.ts` - argument parsing, the ledger block reader and its validation, and the output shape with `clean`; T1 passes (AC-01, AC-08)
- [ ] T3 `tests/vh-adlc/orchestrate/check.test.ts` - failing cases for the six forge findings, a failed read, `mergeable: UNKNOWN`, a URL of another repository and a pull request and issue with one number (AC-02, AC-06, AC-11)
- [ ] T4 `plugins/vh-adlc/scripts/orchestrate/forge.ts` - the forge reads and their findings, with `unknown` for a failed read; T3 passes (AC-02, AC-06, AC-11)
- [ ] T5 `tests/vh-adlc/orchestrate/check.test.ts`, `plugins/vh-adlc/scripts/orchestrate/cli.ts` - `no-report` and `owner-wait-old` at, below and above the default and given limits; the cases pass (AC-03)
- [ ] T6 `tests/vh-adlc/orchestrate/check.test.ts` - failing cases for `ahead-of-upstream`, `no-upstream`, `upstream-gone`, `uncommitted`, `worktree-missing` and an unnamed worktree (AC-04)
- [ ] T7 `plugins/vh-adlc/scripts/orchestrate/worktrees.ts` - the worktree reads through `gitEnvironment`; T6 passes (AC-04)
- [ ] T8 `tests/vh-adlc/orchestrate/check.test.ts` - failing cases for the five session findings, an incomplete session file, another host's entry and no file, with `incomplete` and `skipped` (AC-05)
- [ ] T9 `plugins/vh-adlc/scripts/orchestrate/sessions.ts`, `plugins/vh-adlc/scripts/orchestrate/cli.ts` - the session file reader, the session findings and the `incomplete` status; T8 passes (AC-05)
- [ ] T10 `tests/vh-adlc/orchestrate/check.test.ts`, `plugins/vh-adlc/scripts/orchestrate/forge.ts` - `ledger-public` for a public repository's ledger issue and an issue URL in `--ledger-issue`; the cases pass (AC-12)
- [ ] T11 `tests/vh-adlc/orchestrate/check.test.ts` - a run with findings on a dirty worktree leaves refs, worktrees, file and index hashes equal and only `view` calls in the stand-in's log (AC-07)
- [ ] T12 `tests/vh-adlc/check.test.ts` - failing text checks for the ledger block, the step after the context call, the snapshot sentence and the fallback in `references/orchestrate.md`, and the command in the skill (AC-09)
- [ ] T13 `plugins/vh-adlc/references/orchestrate.md`, `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md` - the ledger block, the check step and its two rules; T12 passes (AC-09)
- [ ] T14 `docs/concepts/orchestration.md`, `docs/reference/cli.md` - the block, the command, its three statuses and its limits, in a section for plugin commands; read against Design (AC-10)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `f2feb82` | claude-opus-5-5 | procedural | Advisory pass on the host reviewer, because the configured Codex route was unavailable: 6 should-fix, 1 nit. |
| 2026-12-25 | R-1 | spec | `247cdbc7` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (The command, Git reads and the `uncommitted` row); Test Plan row AC-04
EVIDENCE: Design names the read as plain `git status --porcelain`, and the AC-04 row expects "three untracked files in one directory" to give a count of 3. In a scratch repository with sub/a, sub/b and sub/c untracked, `git status --porcelain` printed the single line `?? sub/`, and `git status --porcelain -uall` printed three lines. A correct implementation that uses the command Design names reports 1 and fails the AC-04 proof. This is a proof that a correct implementation fails, so it is listed first.
PROPOSAL: Name `git status --porcelain --untracked-files=all` in Design and say the count is files, not lines. Otherwise, change the AC-04 fixture and expected count to match the default directory collapsing.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design (the `pr-conflicting` row and the `unknown` rule); Test Plan rows AC-01 and AC-06
EVIDENCE: The row reads "The pull request is open and the forge reports `mergeable` as `CONFLICTING`. `UNKNOWN` gives an `unknown` finding, not a pass". GitHub usually reports `mergeable: UNKNOWN` for merged and closed pull requests. The first query after a push to an open one also often gets it, while GitHub is still computing. The sentence does not say whether the `UNKNOWN` rule applies only to open pull requests. The AC-01 fixtures are "copied from real `gh pr view --json` output" and include a finished entry with a merged pull request. Under one reading, that entry gets an `unknown` finding and AC-01 can never be `clean`. Under the other, it passes. Two implementers would build visibly different commands.
PROPOSAL: State that mergeability is read, and `UNKNOWN` turns into an `unknown` finding, only when `state` is `OPEN`. Add a merged pull request that reports `UNKNOWN` to the AC-01 fixtures.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design (the `ahead-of-upstream` and `no-upstream` rows, Git reads); Acceptance Criteria AC-04
EVIDENCE: `no-upstream` covers only "no upstream configured", and the count comes from `git rev-list --count @{upstream}..HEAD` with "Nothing is fetched". Finished entries stay in the block until their worktree is removed. After a merge, the forge commonly deletes the branch, and any `git fetch --prune` in the shared repository removes its remote-tracking ref for every worktree. The upstream is then still configured but gone, `@{upstream}` fails, and the document does not say which result follows: `unknown`, `no-upstream` or nothing. For finished entries this is the normal case, and it decides whether the 11-unpushed-commits case in Background is reported or turns into noise.
PROPOSAL: Define the result for a configured upstream whose ref is gone, for example a distinct code or `no-upstream` with the reason in the message, and add that case to the AC-04 row.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design (the session rows, the `host` field, the skipped-check rules); Scope ("Not handled: worktrees on another host")
EVIDENCE: The session file is written "from its host's listing", and the entry's `host` is the host "the session and worktree are on". Design skips only the worktree checks for an entry whose `host` is another machine. Under `session-missing`, "a `running` or `waiting` entry names a session the list does not hold". So every entry on another host gets a false `session-missing` whenever the local file says `complete: true`, and `session-archived` or `session-pending` may match the wrong host's ID. Some workstreams run sessions on several hosts.
PROPOSAL: Give the session file a `host` and skip, listing under `skipped`, the session checks of any entry whose `host` differs. Add an other-host entry to the AC-05 row that expects no session finding.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design (the `blocker-cleared` row); Acceptance Criteria AC-02
EVIDENCE: `blocker-cleared` fires only when a `waiting_on` of kind `pr` "names a merged pull request". `pr-closed` covers only the entry's own `pr`. A `waiting` entry whose blocking pull request was closed without a merge will never be unblocked, and no finding reports it: `owner-wait-old` covers only kind `owner`, and `no-report` covers only `running`. The goal is to report "each recorded state that the forge ... contradicts", and the harm is work that stalls unseen.
PROPOSAL: Add a finding, or extend `pr-closed`, for a `waiting_on` pull request that is closed without a merge, and add that case to the AC-02 row.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design (the `pr-checks-failing` row)
EVIDENCE: The listed check-run conclusions are `FAILURE`, `TIMED_OUT`, `CANCELLED` and `ACTION_REQUIRED`. GitHub's CheckConclusionState also has `STARTUP_FAILURE`, which a workflow with an invalid file produces. A pull request whose checks never started then has no failing check in this list and passes silently, which is the "reviewed pull request sat unseen" harm the feature targets.
PROPOSAL: Add `STARTUP_FAILURE` to the failing conclusions, or define failing as any completed conclusion other than `SUCCESS`, `NEUTRAL` or `SKIPPED`, and cover it in the AC-02 fixtures.

FINDING: F-07
KIND: judgement
SEVERITY: nit
WHERE: Design (The command, `--ledger-issue`; The ledger block, privacy paragraph); Context (Owner summary)
EVIDENCE: `--ledger-issue` reads the issue "from the repository's GitHub origin", given only a number. The Owner summary says a ledger that keeps host fields "lives in a private repository". `references/orchestrate.md:175` lets the project or owner name any tracking issue. A ledger in a different, private repository can only be read through a hand-saved `--ledger` file, and the `gh repo view --json visibility` read that AC-12 relies on is not listed among Design's forge reads.
PROPOSAL: Accept an issue URL in `--ledger-issue`, or add a stated limit that a ledger in another repository is passed with `--ledger`, and list the visibility read with the other forge reads.
