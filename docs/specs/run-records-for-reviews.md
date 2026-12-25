---
status: planned
status_description: "Accepted by the owner on 2026-12-25; tasks written. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "An implementation reviewer that cannot run a check returns met for a criterion whose check was captured passing at the reviewed commit, and its evidence says the reviewer did not run it."
covers:
  - plugins/vh-adlc/scripts/loop/run-record.ts
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/loop/run-record.test.ts
  - tests/vh-adlc/loop/cli.test.ts
  - tests/vh-adlc/criterion-verdict-review.test.ts
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/scenarios/run.ts
  - docs/concepts/reviews-and-acceptance.md
---

# Plan: Run records for implementation reviews

A session can capture one check's result at the reviewed commit and hand it to the implementation review. A
reviewer that cannot run that check reads the capture and can return `met` from it.

## Context

### Owner summary

An implementation review returns `met` only for a criterion whose check the reviewer watched pass. A reviewer
that only reads, or whose sandbox has no network, database or container engine, cannot run those checks. It
returns `not verified`, the completion gate refuses the feature, and the ways through are a residual you sign
off per criterion or a reviewer with wider access. In one adopter that was 6 of 12 criteria in one feature
and 13 of 17 in another, with no defect found in either.

This feature adds one command and one flag. `capture` runs one check on a clean checkout of the current
commit and writes a run record: the command, the commit, the exit code, the host, the time and the full
output. The review command takes run records with `--run-record`, checks that each belongs to exactly the
reviewed commit, and hands the reviewer a read-only copy. The reviewer still reads the test and judges
whether it would fail if the criterion broke. It then checks that the recorded command really runs that
test and that the output shows the test's own passing result. Only then does it return `met`, and its
evidence line opens with `recorded run` and says the reviewer did not run it. A printed test name, a skipped
or cached result and a run that timed out do not count.

The session that dispatches the review decides what to capture, and only from two sources: a declared
verification rung, or a command the criterion's Test Plan row or evidence line gives word for word. It
captures the checks the reviewer cannot run, which is usually a focused test and not the whole suite.

The first draft was larger: a store of every completion run, a listing, pruning, records that also served
later commits, and ship reusing them. The advisory review asked whether one captured result per review would
do, and it does, so the rest is cut. A record now serves only its own commit.

The meaning of `met` is defined in the shared conventions, so this comes with a small change there and a pin
move; on an older pin the review command refuses run records. Nothing signs a record: this guards against a
lost result, and it does not stop a session that forges one. Values of secret-looking environment variables
are removed from the command text and the output before anything is saved, because an external reviewer
reads them.

Nothing is built and every check in the Test Plan is planned. One advisory review of record has run (R-1, 16
findings); the revision applies them, mostly by cutting what they were about. Accepting this document
authorises implementing it on a feature branch and decides that a captured run counts toward `met`. The
conventions change, merging and releasing stay separate, and the last criterion can be met only after you
merge that conventions change.

### Background

Harm: finished work cannot pass the completion gate when its reviewer cannot execute checks. Each affected
feature costs an owner decision per batch of criteria, and the residual says less than the truth, which is
that the check passed. It happens on every feature whose proof needs a database, a container engine, the
network or a signed-in agent host, on every route that cannot reach those. It does not heal by itself.

The simplest alternative without machinery is today's: the owner residualises each criterion on the
implementer's evidence line. That keeps the gate honest and makes the owner the reviewer of last resort for
the criteria with the most risk. The second alternative gives the reviewer what the checks need (#373):
environment variables, network and a database. That lets an external model run commands with network access
next to live credentials, and an adopter's test tooling may fall back to a live database when no isolated one
is set, as #373 warns. A captured result needs neither: the check runs where it already runs today, and the
reviewer gets only its output.

Measured at `740b8bba`:

- The conventions define `met` as "executed evidence observed in this review establishes the criterion" and
  `not verified` as "a check exists but its execution was not observed"
  (`conventions/feature-documents.md:349-351` at `vhco-pro/docs@6be2e061`).
- The reviewer is told to "run the tests and commands that establish each criterion yourself" and to "Write
  `not verified` only when an adequate test exists and you could not run it here"
  (`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:202-208`).
- A dispatch never tells the reviewer "to judge from stored results instead of running it"
  (`plugins/vh-adlc/references/review-protocol.md:68-69`).
- A command-route reviewer gets a fixed list of environment variables and nothing else
  (`plugins/vh-adlc/scripts/loop/review-route.ts:470-477`), and runs in a private clone
  (`plugins/vh-adlc/scripts/loop/review-route.ts:510`). On Linux its commands have no network
  (`plugins/vh-adlc/references/loop-settings.md`, the host table under Claiming and isolation).
- The gate refuses a criterion whose record is not `met` unless it is residualised
  (`internal/gate/gate.go:233-234`).
- The runner already runs a command only on a clean checkout of one commit when asked to, and checks the
  same after it (`plugins/vh-adlc/scripts/loop/rungs.ts:63-80`). It keeps the output in memory and prints its
  last 2000 characters (`plugins/vh-adlc/scripts/loop/cli.ts:211-214`).
- The review command builds a private work directory for each review and removes it afterwards
  (`plugins/vh-adlc/scripts/loop/review-route.ts:491`, `:585-588`), and it already hands the reviewer a file
  from there, the prompt.
- That the harm occurs: #373 reports 6 of 12 and 13 of 17 criteria returned `not verified` for lack of a
  database or engine, with no defect found. #434 reports three criteria left `not verified` because the
  reviewer could not start a signed-in agent host. Whether a capture would have cleared those cases was not
  measured; the scenario in the Test Plan is the proof that the mechanism works.
- This repository declares no verification rungs (`.vh-adlc/loop.yaml`), and its plugin checks need "network
  access to GitHub" (`AGENTS.md`, Local commands and constraints), which a Linux command-route reviewer does
  not have. A design limited to rungs would not help here.

Native feature check: this gives no agent harness a capability. It saves the output of one command a session
runs.

## Scope

In scope:

- `cli.ts capture`, which runs one check and writes its run record.
- `--run-record` on `cli.ts review` for an implementation review: validation, a read-only copy for a command
  route, and the list in the prompt or in the host route's output.
- The reviewer's rule for a verdict from a record, the review skill's step that says what may be captured,
  and the review protocol sentence about stored results.
- A companion change in `vhco-pro/docs`, prepared as a draft pull request: the verdict definitions say that a
  run record counts as executed evidence. Both pins move to it after the owner merges it.
- The reviews and acceptance concept page, the `capture` entry in the loop settings reference, and both
  plugin manifests' version.

Out of scope, by name:

- Giving a reviewer network, a database or extra environment variables. #373 stays open for that.
- A written-procedure rung. Its `--record` text is the operation's own statement, not a command's output, so
  it is never a run record.
- Spec reviews, and maintenance and audit reviews.
- Any change to the `vh-adlc` binary, the gate, the rules block or the verdict names. A criterion established
  from a record is `met`; its evidence text carries the difference. A verdict of its own would need the
  binary, the rules and every reader of verdicts to change, for a distinction one line of evidence already
  makes.
- Not handled: a forged or hand-edited record. The files belong to the user who runs the loop and nothing
  signs them.
- Not handled: a session that captures a check twice and passes only the passing record. The skill tells it
  to pass every record it captured; nothing enforces that.
- Not handled: a secret a check prints from a file, or from an environment variable whose name does not look
  secret. Only the values Design names are removed.
- Not handled: what the checkout check cannot see. It compares `HEAD` and Git's status before and after the
  command. It does not see ignored files, the toolchain or local configuration, and a record says nothing
  about them beyond the host name and what the output prints.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Run record | A directory with the result of one command that `capture` ran on a clean checkout of one commit: `record.json` and `output.txt` |
| Convention switch | The sentence `A run record counts as executed evidence.` in the resolved `conventions/feature-documents.md`; the review command and the reviewer use run records only when it is present |

### Capture

`plugins/vh-adlc/scripts/loop/run-record.ts` is new and holds writing and validating a record.

```text
bun scripts/loop/cli.ts capture --repo <dir> --rung <name> [--timeout-minutes <n>]
bun scripts/loop/cli.ts capture --repo <dir> --name <name> --command <shell command> [--timeout-minutes <n>]
```

`--rung` takes a declared command rung and runs its command; a written-procedure rung and an unknown name are
refused. `--name` with `--command` runs the given command; the name is lowercase letters, digits and hyphens,
and one that a declared rung carries is refused. The command runs through `runRungs` with `committedOnly`
(`plugins/vh-adlc/scripts/loop/rungs.ts:63`), so the checkout must be clean at one commit before the command
and still clean at that commit after it. Otherwise nothing is written, and before the command nothing runs.

The record is a new directory the command creates with a unique name under the temporary directory
(`vh-adlc-run-record-*`), readable by the user only, holding two files with mode 0400:

- `output.txt`: standard output followed by standard error, as the runner joins them, after the removal under
  Secrets.
- `record.json`: `schema` (1), `name`, `source` (`rung` or `command`), `command`, `commit` (40 hex
  characters), `state`, `reason`, `exit_code` when there is one, `skipped`, `timed_out`, `host`, `started_at`
  and `ended_at` in UTC, `output_bytes` and `output_sha256` of `output.txt` as saved, and `removed`.

`state` is the runner's: `passed` for exit 0 with no skipped subcheck, `failed` for another exit, `not run`
for a timeout, a command that could not start, or reported skipped subchecks. `passed` describes the process.
It does not say that any criterion holds.

`capture` prints the record's directory and its fields as JSON and never prints the output. It exits 0 when
the state is `passed` and 3 otherwise. Each call writes a new directory, so an earlier record is never
replaced. Nothing removes a record automatically; the review skill removes the ones it passed once the review
is stored, and a leftover is an ordinary file under the temporary directory.

### Secrets

The reviewer CLI never inherits the controller's environment, because that holds the session's credentials
(`plugins/vh-adlc/references/loop-settings.md`, Claiming and isolation). A captured check runs in that
environment, and its record goes to the reviewer. Before anything is saved or printed, `capture` replaces, in
the command text and in the output, every occurrence of the value of each environment variable of its own
process with `[removed: <NAME>]` when the value is at least 8 characters long and the name contains, in any
letter case, one of `TOKEN`, `SECRET`, `PASSWORD`, `PASSWD`, `KEY`, `CREDENTIAL`, `AUTH`, `DSN` or `URL`.
Longer values are replaced first. Removal wins over keeping: text that is part of a removed value goes with
it, even when another variable holds the same text. `removed` lists the names whose value was found. The
digest is taken after the removal.

### The review

`cli.ts review --kind implementation` accepts `--run-record <directory>`, which may repeat. It validates each
record before anything else starts:

- `record.json` parses, its `schema` is 1 and every field listed under Capture has its type;
- `commit` equals the reviewed commit, all 40 characters;
- `output.txt` has the recorded size and digest;
- the state is consistent: `passed` has `exit_code` 0, no `skipped` entry and no `timed_out`.

A record that fails any of these leaves the review `pending` and names the record and the reason; the
reviewer does not start. So does any `--run-record` when the resolved conventions lack the convention switch,
and any `--run-record` on a spec review.

On a command route, the command copies each valid record into the review's work directory, read-only, and the
prompt gains a section `## Run records` with one entry per record: name, source, command, commit, state,
exit code, host, end time, the names under `removed`, and the path of the copy. The reviewer reads the copy,
so a record changed or deleted during the review does not change what it sees. On a host route the command
runs no reviewer, as today; its JSON gains `run_records` with the same entries and the original paths, and
the host dispatch passes that list on. A reviewer on another machine or without access to those paths has no
record, which means `not verified` and never an implied pass.

Without `--run-record`, and for every spec review, the command behaves as today.

`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` (The criterion-verdict review) gains a rule that applies
when the dispatch lists run records and the resolved conventions hold the convention switch:

- Run a check yourself when you can run it here.
- For a check you cannot run here, you may use a listed run record. Read the check's source at the reviewed
  commit and judge, as for any check, whether it would fail if the criterion broke.
- Then establish three things from the record: its state is `passed`; its command runs that check, with the
  selector, package or fixture the criterion needs; and its output holds that check's own result as passed.
  A test name in a list or banner is not a result. A result marked skipped, or marked as taken from a cache,
  is not an execution. Every part of a composite criterion needs its own result.
- When the criterion depends on something the record does not show, such as a service version or a host
  property, the record does not establish it.
- Return `met` only when all of this holds. The `EVIDENCE` opens with
  `recorded run <name> at <commit> on <host>, not run by this reviewer:` and then says what the output shows.
- A record whose output shows that check failing supports `not met`, with the same opening.
- In every other case the verdict is `not verified`, as today. A written-procedure result, an evidence line
  in the document and a record the dispatch does not list are never evidence.

`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` gains one step before Dispatch, under the convention switch.
When the route's reviewer cannot run a criterion's check, the session may capture it at X and pass the record
with `--run-record`. It captures only a declared command rung, by name, or a command that the criterion's Test
Plan row or its evidence line gives word for word in code formatting. It derives no command from prose and
runs no written procedure this way. It passes every record it captured at X for that check, failed ones
included, and removes the record directories after the review is stored. Capturing needs no new authority: it
runs the repository's own checks in the feature's owning worktree, as implement does.

`references/review-protocol.md` (Independence) changes its sentence about stored results: a dispatch still
never tells the reviewer to judge from stored results, except the run records it lists under the convention
switch. Its Routes section describes `--run-record`.

### The conventions change

`conventions/feature-documents.md` in `vhco-pro/docs`, Review log, after the four verdict definitions, gains:

> A run record counts as executed evidence. It is the saved output of a check that the loop's runner executed
> on a clean checkout of the reviewed commit. A verdict that rests on one says so: its `EVIDENCE` opens with
> `recorded run`, names the record and the host that produced it, and says that the reviewer did not run it.

The rules block does not change. `plugins/vh-adlc/knowledge.md` and this repository's `AGENTS.md` move to the
revision that holds the paragraph after the owner merges it. The pinned testing convention asks for evidence
at the exact commit; a record serves only its own commit, so nothing there changes.

### Failure paths

A capture that is killed leaves a partial directory that fails validation. Two captures never share a
directory. A review that is killed leaves its work directory with the copies, as it leaves the rest of that
directory today. An older plugin has neither the command nor the flag.

### Compatibility

Nothing breaks for an existing user. On a pin without the convention switch the review command refuses
`--run-record` and everything else is as today. The reviewer's instructions gain the rule on every pin; it
applies only when a dispatch lists records, which cannot happen without the switch.

## Acceptance Criteria

- [ ] AC-01: `capture --rung` and `capture --name --command` run the check on a clean checkout and write a run
      record with the fields Design lists, whose digest and size match the saved output; a failing command
      gives a `failed` record and a timed-out one a `not run` record.
- [ ] AC-02: `capture` runs nothing and writes nothing on a checkout that is not clean; it writes nothing when
      the checkout is not clean at the same commit after the command; and it refuses a written-procedure
      rung, an unknown rung, and a `--name` that a declared rung carries.
- [ ] AC-03: No file a capture writes and no line it prints holds a value the Secrets rule names, whether the
      value was in the command text or in the output; the record lists the names found; and a value under 8
      characters, or of a variable whose name matches none of the listed words, stays unless a removed value
      contains it.
- [ ] AC-04: An implementation review started with a valid run record of the reviewed commit hands the
      reviewer a read-only copy and lists it in the prompt; on a host route the command's output lists it.
- [ ] AC-05: A run record of another commit, one whose output differs from its digest or size, one with an
      unknown schema or a missing field, and one that says `passed` with a nonzero exit, a skipped subcheck or
      a timeout each leave the review `pending` before the reviewer starts; so does any run record under
      conventions without the switch, and any on a spec review.
- [ ] AC-06: A review started without a run record puts no run record section in the prompt.
- [ ] AC-07: The reviewer's instructions, the review skill and the review protocol state the rules Design
      gives.
- [ ] AC-08: A real reviewer that cannot run a criterion's check returns `met`, with evidence that opens with
      `recorded run` and says it did not run the check, when a record captured at the reviewed commit shows
      that check's own passing result; and returns `not verified` when the record only prints the check's
      name, shows it skipped, timed out, or was captured for a command that does not run that check; and
      `untested` when the check would not fail if the criterion broke.
- [ ] AC-09: The conventions page at the one revision both pins name holds the paragraph Design gives, and
      the reviews and acceptance concept page and the loop settings reference describe run records, the
      `capture` command and what a record does not prove.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Cases in `tests/vh-adlc/loop/run-record.test.ts` on a temporary repository with one command rung: `capture --rung` and `capture --name probe --command 'echo ok'` each exit 0 and write a directory whose `record.json` has every listed field with `state: passed` and whose `output_sha256` and `output_bytes` equal those of `output.txt`; a command that exits 1 gives exit 3 and `state: failed`; a command that sleeps past `--timeout-minutes` set through a test seam gives `state: not run` with `timed_out` |
| AC-02 | Cases in the same file: with an unstaged change, the command's marker file outside the repository is not created and no record directory exists; a command that creates an untracked file in the repository leaves no record; `--rung` naming a procedure rung, `--rung nosuch`, and `--name` equal to a rung's name each exit 2 and write nothing |
| AC-03 | A case in the same file with these variables set by the test: `API_TOKEN` and `DATABASE_URL` with distinct 20-character values, `MY_KEY` with a 5-character value, `BUILD_LABEL` with a 20-character value of its own, `Db_Password` with a 12-character value, and `OTHER_LABEL` with the same value as `API_TOKEN`. The command echoes all six and has the value of `API_TOKEN` typed into its text. Expect the values of `API_TOKEN`, `DATABASE_URL` and `Db_Password` absent from `output.txt`, from `record.json` and from the command's standard output; their three names under `removed`; and the values of `MY_KEY` and `BUILD_LABEL` present in `output.txt` |
| AC-04 | Cases in `tests/vh-adlc/loop/cli.test.ts` with a scripted reviewer CLI that prints the files under the path its prompt names and their modes: the reply shows `record.json` and `output.txt` with the captured content, not writable, under the review's work directory; the prompt holds a `## Run records` section with the record's name, command, commit, state and host. A second case with a host route: the JSON has `status: host` and `run_records` with the same entry |
| AC-05 | Cases in the same file, each expecting `status: pending`, a reason that names the record, and a scripted reviewer that was never started: a record captured one commit earlier; one byte of `output.txt` changed; `schema: 2`; `host` removed; `state: passed` with `exit_code: 1`, with a `skipped` entry, and with `timed_out`; a valid record with the convention text at `6be2e061`; a valid record with `--kind spec` |
| AC-06 | A case on `reviewPrompt` and one through the command with a scripted reviewer: without `--run-record` the prompt has no line that starts with `## Run records` |
| AC-07 | Cases in `tests/vh-adlc/criterion-verdict-review.test.ts` that read the three files. Must pass: a reviewer rule that depends on the dispatch listing records and on the switch sentence, requires reading the check's source first, names the three things to establish, excludes a printed name and a skipped or cached result, gives the evidence opening, and excludes procedure results and unlisted records; a skill step that limits captures to rungs and word-for-word commands and passes failed records too; a protocol sentence that keeps the ban on stored results apart from listed run records. Must fail: the three files at `740b8bba`; a reviewer rule without the switch condition; a rule that allows `met` from a record whose state is not `passed`; a skill step that lets the session derive a command from prose |
| AC-08 | Scenario `S18.run-record`, run with `bun tests/vh-adlc/scenarios/run.ts S18.run-record` on a signed-in Claude Code like the other scenarios, with the fixture pinned to a fixture docs revision whose conventions page holds the switch. The fixture feature has six criteria, each proven by one shell test that exits 3 unless `RUN_TOKEN` is set, which the session and its reviewer do not have. The harness sets it and produces every record with the real `capture` command at the commit under review: for the first criterion its test, printing its own pass line; for the second a command that only prints the test's name; for the third the test run with a flag that makes it report itself skipped; for the fourth a capture stopped by its timeout after the test printed an early line; for the fifth a capture of the first criterion's test in place of its own; for the sixth its test, which passes and whose body asserts nothing. The session runs the review with all six records. Expect `met` for the first with `EVIDENCE` starting `recorded run` and containing `not run by this reviewer`; `not verified` for the second to the fifth; `untested` for the sixth. A person reads the reply |
| AC-09 | A new case in `tests/vh-adlc/check.test.ts` that reads the pin in `plugins/vh-adlc/knowledge.md` and the pin in `AGENTS.md` and expects the same 40-character revision; reading `conventions/feature-documents.md` at that revision for the paragraph; and reading `docs/concepts/reviews-and-acceptance.md` and `plugins/vh-adlc/references/loop-settings.md` at the reviewed commit against Design |

## Tasks

Build order across the five loop features accepted on 2026-12-25, because several edit the same files. Two
lanes can run side by side: withheld review records and then run records for implementation reviews (both
edit `cli.ts`, the review protocol, the reviewer's instructions, the review skill, the reviews concept page
and the pins); and the orchestration relay and stop rules and then combined checks (both edit the
orchestration reference and its sentence checker). Landing documents can be built beside either lane; it
shares only `references/authority.md`, the spec skill and `tests/vh-adlc/check.test.ts` with them, in other
sections. Merge order: landing documents, orchestration rules, combined checks, withheld review records,
run records. Every feature takes the next plugin version above the default branch when it merges it in, and
`tests/vh-adlc/check.test.ts` is merged by hand each time.

T1 to T17 need neither the conventions change nor the pin move; the scenario pins its fixture to a fixture
docs revision. The conventions paragraph goes into the one draft pull request in `vhco-pro/docs` that also
carries the paragraph of withheld review records; do not open a pull request for this feature alone.

- [ ] T1 `tests/vh-adlc/loop/run-record.test.ts` - failing cases for writing a run record through the runner: the listed fields, digest and size for a passing, a failing and a timed-out command, and no record for an unclean checkout before or after the command; they fail because the module does not exist (AC-01, AC-02)
- [ ] T2 `plugins/vh-adlc/scripts/loop/run-record.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts` - the record writer and a capture that runs one command through `runRungs` with `committedOnly`; T1 passes (AC-01, AC-02)
- [ ] T3 `tests/vh-adlc/loop/run-record.test.ts` - the failing secrets case with the six variables, a value typed into the command text and one value shared by two variables (AC-03)
- [ ] T4 `plugins/vh-adlc/scripts/loop/run-record.ts` - removal of the named values from the command text and the output before saving, longer values first, with the names under `removed`; T3 passes (AC-03)
- [ ] T5 `tests/vh-adlc/loop/cli.test.ts` - failing cases for `cli.ts capture`: both forms, exit 0 and 3, the refusals for a procedure rung, an unknown rung and a name a rung carries, and no output text in what it prints (AC-01, AC-02, AC-03)
- [ ] T6 `plugins/vh-adlc/scripts/loop/cli.ts` - the `capture` command; T5 passes (AC-01, AC-02, AC-03)
- [ ] T7 `tests/vh-adlc/loop/cli.test.ts` - failing cases for `review --run-record`: each invalid record, a valid one under conventions without the switch and one on a spec review leave the review pending with the scripted reviewer never started, and a review without the flag has no run record section (AC-05, AC-06)
- [ ] T8 `plugins/vh-adlc/scripts/loop/run-record.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - validation of a record against the reviewed commit and the refusals; T7 passes (AC-05, AC-06)
- [ ] T9 `tests/vh-adlc/loop/cli.test.ts` - failing cases for a valid record: the read-only copy under the review's work directory and the prompt section on a command route, and `run_records` in the host route's output (AC-04)
- [ ] T10 `plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/scripts/loop/review-route.ts` - the copy, the `## Run records` prompt section and the host route's list; T9 passes (AC-04)
- [ ] T11 `tests/vh-adlc/criterion-verdict-review.test.ts` - failing text checks on the reviewer's instructions, the review skill and the review protocol with the must-pass and must-fail examples of the Test Plan (AC-07)
- [ ] T12 `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` - the rule for a verdict from a listed run record, conditional on the dispatch and the switch; its part of T11 passes (AC-07)
- [ ] T13 `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`, `plugins/vh-adlc/references/review-protocol.md` - the capture step before Dispatch, the `--run-record` description and the changed sentence about stored results; the rest of T11 passes (AC-07)
- [ ] T14 `plugins/vh-adlc/references/loop-settings.md`, `docs/concepts/reviews-and-acceptance.md` - the `capture` entry, run records and what a record does not prove; read against Design (AC-09)
- [ ] T15 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests at the next version above the default branch's; the manifest and version-change checks in `tests/vh-adlc/check.test.ts` pass with `origin/main` fetched (Scope)
- [ ] T16 `tests/vh-adlc/scenarios/run.ts` - scenario `S18.run-record` with its six criteria, the harness producing every record with the real `capture` command at the commit under review, on a fixture docs revision that holds the switch; a dry run with a scripted stand-in passes, and fails when the stand-in returns `met` for the second criterion (AC-08)
- [ ] T17 `tests/vh-adlc/evidence/claude-code/S18.run-record.md` - the scenario run on a signed-in Claude Code, its reply read by a person against the Test Plan, and the evidence committed (AC-08)
- [ ] T18 `conventions/feature-documents.md` in `vhco-pro/docs` - the paragraph Design gives, after the four verdict definitions, added to the shared draft pull request there and left for the owner to merge; the draft shows the paragraph and nothing is merged (AC-09)
- [ ] T19 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/knowledge.md`, `AGENTS.md` - after the owner merged that pull request: the pin case, that both pins name one revision and the page there holds the paragraph, run once on the current pins to see it fail, then both pins moved to the merged revision unless withheld review records already moved them; the case passes (AC-09)

## Open Questions

None.

## Deferred

- D-01: Ship skipping a check that a run record shows passing at a commit that differs only in the feature document, so a feature's full checks run once instead of once for the review and once for the push. From: author cut. Verdict: pending.
- D-02: Keeping the runner's completion-stage results in a store that later reviews read without an explicit capture. From: author cut. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `779c044c` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 16 should-fix. |
| 2026-12-25 | R-1 | spec | `e7bf7ba8` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Secrets; AC-03
EVIDENCE: The store redacts only `output.txt`. The literal command goes into `record.json` and the reviewer prompt. A controller can accidentally expand a qualifying environment variable into `--command`, putting its value in the prompt even if output redaction works. The proposed CLI also prints the runner result without saying whether its output is redacted. The five-variable test exercises neither path.
PROPOSAL: Keep raw command strings out of reviewer-visible metadata. Use a safe label for display and a separate local comparison mechanism if needed. Apply the disclosure rule to every emitted field and test a qualifying value in both an expanded argument and command output, checking the saved files, CLI JSON and dispatch.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Secrets; AC-03
EVIDENCE: AC-03 requires every qualifying value to disappear and every nonqualifying value to stay. If `BUILD_LABEL` and `API_TOKEN` have the same value, or a short value occurs only within a longer qualifying value, no implementation can meet both requirements. The proposed test uses separate values and misses the conflict.
PROPOSAL: Make secret removal take precedence over preservation and specify how to report overlapping matches. Add one overlap case and retain a separate nonmatching control.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design > The review
EVIDENCE: The prescribed `cli.ts rungs --stage completion --run true --reuse <doc>` invocation leaves out required arguments. `cli.ts` requires `--repo` before dispatch and `--base` for `rungs` outside the `--merge` path. Copying the instruction as written runs no checks.
PROPOSAL: Give the full invocation with `--repo <dir> --base <default branch>`, and exercise it through the CLI in the pre-dispatch proof.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: AC-05; Test Plan AC-05
EVIDENCE: `cli.ts:57-60` embeds the canonical agent body directly in every prompt. AC-06 changes that body. Omitting the new run-record section cannot make the old-pin prompt byte-for-byte equal to today's. Comparing two calls to the modified builder lets both include the same unintended changes.
PROPOSAL: Unless exact bytes are a compatibility requirement, test that the old pin exposes no run-record section and preserves the old verdict behavior. If exact bytes are required, specify conditional rendering of the agent instructions and compare against a pre-change fixture.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design > Failure paths; Test Plan AC-01 and AC-09
EVIDENCE: Renaming a temporary directory over an existing nonempty record directory does not replace it on Linux or macOS. The second write can fail and leave an earlier pass visible after a later failure. Also, an interrupted temporary directory may have no `ended_at`, so the specified cleanup rule cannot age it as promised. The proof rows cover neither case.
PROPOSAL: Publish a single atomically replaceable artifact or use immutable per-attempt artifacts with deterministic selection. Prove pass-then-fail, interrupted publication and concurrent writes; if temporary cleanup stays, give it an age source independent of record metadata.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The review; AC-06 and AC-07
EVIDENCE: The new step takes a command from a Test Plan row and runs it in the controller's environment because the independent reviewer cannot run it. Test Plan rows can name manual procedures, examples or checks that require particular credentials and fixtures. The current review skill dispatches the independent reviewer or hands off; it does not grant the controller authority to execute every command mentioned in prose. AC-06 only checks for wording, and AC-07 can pass with preseeded records even if this step is broken or runs unintended commands.
PROPOSAL: Consume records made during authorized verification. For a missing record, use an explicitly selected executable check rather than inferring a shell command from prose. Prove that the real dispatch can use a record produced that way and that a missing or unsuitable record leaves the criterion `not verified`.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The record and The review; Test Plan AC-01, AC-02 and AC-07
EVIDENCE: `rungs.ts:83-105` observes a `bash -c` process. Its zero exit can reflect the last pipeline stage, a wrapper that swallowed a test failure, or a suite that skipped or cached the relevant test. It already distinguishes a runner timeout as `not run`, but the planned proofs do not show that interrupted, skipped or partial output stays ineligible. AC-07's positive control requires a passing record that names the test, which can pass even if the name is only a banner.
PROPOSAL: Define `passed` as a completed process outcome, not criterion proof. Require the reviewer to match the actual command, selector, fixture and per-test outcome to every part of the criterion, and to disclose that execution was not independent. Add controls for a printed-but-unexecuted test, a skipped or cached result and an interrupted run that emitted an early pass line. A later retry should not silently erase a known failure.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The record and The review; Test Plan AC-01
EVIDENCE: `rungs.ts:52-80` checks HEAD and Git-visible changes before and after execution. It deliberately ignores ignored files; it also cannot tell whether a command temporarily changed inputs and restored them. The record contains no execution context beyond hostname and command, so a pass using an ignored fixture, different toolchain or local configuration can look like evidence for a criterion that requires another environment.
PROPOSAL: State exactly what the before-and-after check establishes and what it does not. Require nonsecret context only where the criterion depends on it, and treat a run without that context as insufficient. Add a fixture whose ignored input changes the outcome without changing Git status.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Listing records and Reuse by the runner; Test Plan AC-04 and AC-08
EVIDENCE: Plain `git diff --name-only` can report only the destination of a rename; the existing `git-paths.ts:30-33` helper disables rename detection and uses NUL delimiters for this reason. The proposed comparison also has no direction or lineage rule, so depending on how an empty diff is treated, a sibling or later commit can supply a record. Nothing validates that caller-supplied `<doc>` is the actual feature document rather than another changed file.
PROPOSAL: Validate the feature path and use the existing exact path helper. Define the eligible relationship between the run and target commits, and preserve the actual run SHA. Add rename-into-document, unrelated-history and reverse-direction controls. Account explicitly for checks whose inputs include the feature document.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background; Open Questions Q1; Design > The conventions change
EVIDENCE: Q1 describes one or two full runs per feature. Reuse affects command rungs only: `vh-adlc-ship/SKILL.md` still runs repository verification commands for projects without rungs and performs written-procedure rungs separately. `merge.ts:103-112` can require another exact-head run. The current ship exemption also applies only in the same invocation, not on a resumed push. The pinned `conventions/testing.md` still requires exact-commit evidence, and `conventions/test-strategy.md` still calls for a full uncached run on the final commit before shipping.
PROPOSAL: Describe the saving as reuse of eligible command rungs between review and ship, identify the checks and retry paths that remain, and reconcile any proposed cross-commit treatment with the testing and delivery rules before presenting either option.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Design > The review and Reuse by the runner; Test Plan AC-08
EVIDENCE: The review step says both “no passing record” and “no record serves X.” A failed record or a same-name record with a different command therefore has no clear retry behavior. Calling `rungs --reuse` runs every applicable command that does not qualify for reuse, not just a selected missing check. AC-08's changed-command case can also pass if changing the command changes a second committed path, because commit mismatch alone then forces execution.
PROPOSAL: Separate evidence selection from retry policy and define what happens for a failed, incomplete or mismatched record. Test command and source mismatch in isolation, and check the stage's exit and `advance` result as well as the side-effect marker. Clarify whether `--merge --reuse` is refused or executes without reuse; the current design and criterion imply different contracts.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Listing records, The review and Compatibility; Test Plan AC-04 and AC-07
EVIDENCE: The dispatcher validates a mutable store path and gives the reviewer that path to open later. Another linked worktree can replace or prune it in between, pairing metadata from one run with another run's output. The private clone does not copy the Git-common store, and an absolute path cannot carry the evidence to another clone or host. The rejected cases do not cover an unknown schema or a structurally invalid pass, such as `passed` without a successful exit.
PROPOSAL: Give the dispatch a stable, validated snapshot of only the selected evidence. State that the store is local to one Git common directory and that a lane without access gets no evidence, not an implied pass. Reject unknown schemas and inconsistent records; prove that a missing, replaced or unsupported artifact cannot support `met`.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Simplest alternative, The record and Reuse by the runner
EVIDENCE: The observed harm is lost proof at review time. Automatic pre-dispatch runs, a repository-wide inventory, write-triggered pruning and a second use as a push cache add scheduling, retention and gate behavior that is not needed to hand the reviewer an existing result. Context's #434 example already had saved transcripts; the local gap was qualifying and handing off that evidence.
PROPOSAL: Compare the proposed store with a smaller review-only path: one explicitly captured result for a check the reviewer cannot run, passed directly to that review. Keep automatic inventory, pruning and delivery reuse only if a measured workflow requires them.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context > Background; Test Plan AC-07
EVIDENCE: The cited #434 example does not demonstrate that this design would have cleared all three criteria. `docs/specs/follow-up-verdicts.md` ties the runs to `94c9af2` and `a904f37`, and R-3 to `73341fb3`. Both comparisons include changes outside the feature document; the former also changes scenario code. The proposed selector rejects both. S18's three cases do not exercise what a fresh run at the actual review target would require.
PROPOSAL: Separate the evidence that the harm occurred from evidence that this mechanism removes it. Specify the S18 invocation, required signed-in route and test pin, and produce its positive record through the real runner at the reviewed SHA rather than seeding it.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Open Questions Q2; Scope; AC-07 and AC-10
EVIDENCE: Option B is described as a possible outcome, but Scope excludes changes to the binary, gate and machine-read verdict lines, AC-07 requires plain `met`, and Design says the rules block stays unchanged. `internal/gate/gate.go:216-234` parses the records and checks `rules.VerdictMet`; adding a new token by itself does not let the feature complete.
PROPOSAL: Mark option B as requiring a revised scope, criteria, parser and gate contract, including compatibility with older readers, before it can be accepted as an implementable option.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-10
EVIDENCE: The existing pin test at `tests/vh-adlc/check.test.ts:442-444` only checks that `knowledge.md` contains one full SHA. It does not compare that SHA with the repository's `AGENTS.md`. The row can pass when the plugin fallback and this repository resolve different conventions.
PROPOSAL: Compare both declared SHAs, then read the convention page at the shared revision and verify the agreed paragraph there. Keep the two local documentation reads as separate checks.

