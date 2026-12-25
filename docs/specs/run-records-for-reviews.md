---
status: draft
status_description: "Draft; one advisory spec review requested, two owner questions open."
issue: null
goal: "An implementation reviewer that cannot run a check returns met for a criterion whose check ran at the reviewed commit, from a saved record of that run, and the review says who ran it."
covers:
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/run-records.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/loop/rungs.test.ts
  - tests/vh-adlc/loop/run-records.test.ts
  - tests/vh-adlc/loop/cli.test.ts
  - tests/vh-adlc/criterion-verdict-review.test.ts
  - tests/vh-adlc/scenarios/run.ts
  - docs/concepts/reviews-and-acceptance.md
---

# Plan: Run records for implementation reviews

The loop's check runner saves what each check printed, tied to the commit it ran on. An implementation
reviewer that cannot run a check itself reads that record and can return `met` from it.

## Context

### Owner summary

An implementation review must return `met` only for a criterion whose check the reviewer watched pass. A
reviewer that only reads, or whose sandbox has no network, database or container engine, cannot run those
checks. It returns `not verified` for every such criterion, the completion gate then refuses the feature, and
the only ways through are a residual you sign off per criterion or a reviewer with wider access. In one
adopter that was 6 of 12 criteria in one feature and 13 of 17 in another, with no defect found in either. The
checks had already run and passed on the same commit, in the session that built the feature. Nothing kept
their output.

This feature keeps it. When the runner executes a check on a clean checkout of a commit, it saves a run
record: the command, the commit, the exit code, the host, the time and the full output. A new `record`
command does the same for one named command that is not a declared rung, such as a single integration test
or a scenario run. The review command hands the reviewer the records that belong to the reviewed commit. The
reviewer still reads the test and judges whether it would fail if the criterion broke. It then looks for that
test in the record and returns `met` only when the output shows it ran and passed. Its evidence line starts
with `recorded run` and names the host, so a reader can tell a check the reviewer ran from one the author's
host ran. A check runs again only when no record exists for the commit.

A record also serves a commit that differs from its own only in the feature document, because the review
itself adds such commits. Ship can use the same rule to skip a check that already passed, which makes the
full run happen once per feature instead of once for the review and once for the push. That second use
relaxes the push gate, so it is the first of two questions for you. The second is whether a recorded run
counts as plain `met` or gets a verdict of its own.

The meaning of `met` is defined in the shared conventions, so this comes with a small change there and a pin
move. On an older pin nothing changes. The records are plain files under the repository's Git directory.
Nothing signs them: this guards against a lost or misremembered result, and it does not stop a session that
forges one. Values of secret-looking environment variables are removed from the output before it is saved,
because an external reviewer reads it.

Nothing is built and every check in the Test Plan is planned. No review has run yet. Accepting this document
authorises implementing it on a feature branch; the conventions change, merging and releasing stay separate,
and the last criterion can be met only after you merge that conventions change.

### Background

Harm: finished work cannot pass the completion gate when its reviewer cannot execute checks. Each affected
feature costs an owner decision per batch of criteria, and the residual it produces says less than the truth,
which is that the check passed. It happens on every feature whose proof needs a database, a container engine,
the network or a signed-in agent host, on every route that cannot reach those. It does not heal by itself.

The simplest alternative without machinery is today's: the owner residualises each criterion on the
implementer's evidence line. That keeps the gate honest and makes the owner the reviewer of last resort for
exactly the criteria with the most risk. The second alternative is to give the reviewer what the checks need
(#373): environment variables, network and a database. That lets an external model run commands with network
access next to live credentials, and an adopter's test tooling may fall back to a live database when no
isolated one is set, as #373 itself warns. A saved record needs neither: the check runs where it already runs
today, and the reviewer gets only its output.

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
  (`plugins/vh-adlc/scripts/loop/review-route.ts:510`). On Linux its commands have no network, "not even a
  server on the same machine" (`plugins/vh-adlc/references/loop-settings.md`, the host table under Claiming
  and isolation).
- The gate refuses a criterion whose record is not `met` unless it is residualised
  (`internal/gate/gate.go:233-234`).
- The runner keeps a check's output in memory and prints its last 2000 characters; nothing is saved
  (`plugins/vh-adlc/scripts/loop/rungs.ts:63-105`, `plugins/vh-adlc/scripts/loop/cli.ts:211-214`).
- At the completion stage the runner already requires a clean checkout of one commit before and after every
  command (`plugins/vh-adlc/scripts/loop/rungs.ts:63-80`), so its results are already tied to a commit.
- "a result recorded at another commit does not count", with one exemption for ship's completion commit, which
  changes only the feature document (`plugins/vh-adlc/references/loop-settings.md`, Verification rungs).
- The review operation runs before ship: the first `next` rule that names `review` stands before the one that
  names `ship` (`conventions/feature-documents.md`, rules block, `next`). Ship's completion run therefore
  comes after the review and after the review's own document commit.
- #373 reports 6 of 12 and 13 of 17 criteria returned `not verified` for lack of a database or engine, with
  no defect found. #434 reports three criteria left `not verified` because the reviewer could not start a
  signed-in agent host; the runs existed and their transcripts were committed.
- This repository declares no verification rungs (`.vh-adlc/loop.yaml`), and its plugin checks need "network
  access to GitHub" (`AGENTS.md`, Local commands and constraints), which a Linux command-route reviewer does
  not have. A design limited to rungs would not help here.

Native feature check: this gives no agent harness a capability. It saves the output of commands the loop's
own scripts already run.

## Scope

In scope:

- Run records written by the completion stage of `cli.ts rungs` and by a new `cli.ts record` command.
- A `cli.ts evidence` command that lists the records serving a commit, and the same list in the prompt of a
  command-route implementation review.
- The reviewer's rule for returning a verdict from a record, the review skill's step that produces missing
  records, and the review protocol sentence that forbids stored results.
- Reuse of a passing record by `cli.ts rungs`, and its use by ship, subject to Q1.
- A companion change in `vhco-pro/docs`, prepared as a draft pull request: the verdict definitions say that a
  run record counts as executed evidence. Both pins move to it after the owner merges it.
- The reviews and acceptance concept page, the loop settings reference, and both plugin manifests' version.

Out of scope, by name:

- Giving a reviewer network, a database or extra environment variables. #373 stays open for that.
- A written-procedure rung. Its `--record` text is the operation's own statement, not a command's output, so
  it never becomes a run record and never supports `met`.
- The delivery check after a merge. It runs every rung at the merge commit as today and reuses nothing.
- Spec reviews, and maintenance and audit reviews.
- Any change to the `vh-adlc` binary, the gate or the record format's machine-read lines.
- Not handled: a forged or hand-edited record. The files are owned by the user who runs the loop and nothing
  signs them.
- Not handled: a secret a check prints from a file, or from an environment variable whose name does not look
  secret. Only the values Design names are removed.
- Not handled: a check whose output does not name the tests it ran. The reviewer cannot find the criterion's
  test in such a record and returns `not verified` as today; the adopter makes the check print test names.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Run record | The saved result of one command the loop's runner executed on a clean checkout of one commit: a JSON description and the full output |
| Record store | The directory `vh-adlc/runs` under the repository's Git common directory, shared by its linked worktrees |
| Serves | A record serves commit X when its commit is X, or when the only path that differs between its commit and X is the feature document |
| Convention switch | The sentence `A run record counts as executed evidence.` in the resolved `conventions/feature-documents.md`; the reviewer and the review command apply this feature only when it is present |

### The record

`plugins/vh-adlc/scripts/loop/run-records.ts` is new and owns the store. A record lives in
`<git common dir>/vh-adlc/runs/<commit>/<name>/` as two files, both written with mode 0400:

- `output.txt`: standard output followed by standard error, as the runner already joins them, after the
  removal described under Secrets.
- `record.json`: `schema` (1), `name`, `source` (`rung` or `command`), `command`, `commit` (40 hex
  characters), `state` (`passed`, `failed` or `not run`), `reason`, `exit_code` when there is one, `skipped`
  when the runner reported skipped subchecks, `host` (the machine's host name), `started_at` and `ended_at`
  in UTC, `output_bytes` and `output_sha256` of `output.txt` as saved.

A record is written only for a command the runner started, and only when the run was tied to a commit: the
checkout was clean at one commit before the command and still clean at that commit after it. A result the
runner marks `off_commit` leaves no record. A new run of the same name at the same commit replaces the record.
The directory is written under a temporary name and renamed, so a reader never sees half of one.

Whenever a record is written, the store removes every record whose `ended_at` is more than 30 days old.

### Writing records

`runRungs` writes a record for each command rung it starts when called with `committedOnly`, which is the
completion stage (`plugins/vh-adlc/scripts/loop/cli.ts:211`). The task stage writes none: its checks may run
before the task's commit. A written-procedure rung writes none.

`bun scripts/loop/cli.ts record --repo <dir> --name <name> --command <shell command> [--timeout-minutes <n>]`
runs one command through the same runner with the same clean-checkout rule and writes its record with
`source: command`. The name is lowercase letters, digits and hyphens. A name that a declared rung carries is
refused, so a hand-picked command cannot replace a rung's record. It prints the runner's result and the
record's path as JSON, and exits 0 when the command passed and 3 otherwise. On a checkout that is not clean it
runs nothing and writes nothing, with the runner's existing reason.

A failure to write a record never changes a rung's result: the result gains `record_error` with the reason.

### Secrets

The reviewer CLI never inherits the controller's environment, because that holds the session's credentials
(`plugins/vh-adlc/references/loop-settings.md`, Claiming and isolation). A check runs in that environment and
may print from it, and a record hands its output to the reviewer. Before saving, the store replaces every
occurrence of the value of each environment variable of the runner's process with `[removed: <NAME>]` when
the value is at least 8 characters long and the name contains, in any letter case, one of `TOKEN`, `SECRET`,
`PASSWORD`, `PASSWD`, `KEY`, `CREDENTIAL`, `AUTH`, `DSN` or `URL`. The digest is taken after the removal.
`record.json` lists the names whose value was found, under `removed`.

### Listing records

`bun scripts/loop/cli.ts evidence --repo <dir> --commit <X> --document <doc>` prints
`{ commit, records, rejected }`. `records` holds, for each name, the record that serves X: the one at X when
there is one, otherwise the one with the latest `ended_at` among those at a commit that differs from X only in
`<doc>`. Each entry carries the record's fields, the absolute path of `output.txt`, and `serves` as
`same commit` or `document-only difference`. Failed and `not run` records are listed like passing ones: a
reviewer must see a failure. `rejected` names each record directory that was skipped and why: unreadable
JSON, a `commit` that does not match its directory, or an `output.txt` whose digest or size differs from the
record.

Whether two commits differ only in the document is decided with `git diff --name-only` between them. A commit
that is not in the repository any more serves nothing.

### The review

Everything in this section applies only under the convention switch. Without it the prompt, the skill's
steps and the reviewer's rules are today's.

The review skill gains one step before Dispatch, for both routes. It runs `evidence` for X. For each command
rung that applies at the completion stage and has no passing record serving X, and for each command a Test
Plan row names as its proof that the reviewer's route cannot run and that has no record serving X, it
produces the record: `cli.ts rungs --stage completion --run true --reuse <doc>` for rungs, `cli.ts record`
for a named command. It runs a check only when no record serves X. A check that fails here is reported and
the review still runs: the reviewer returns the verdict.

`cli.ts review --kind implementation` adds a section `## Run records` to the prompt, built from the same
listing: one line per record with its name, source, command, commit, how it serves X, state, exit code, host,
end time and output path, and the names under `removed`. With no record the section says so. A host dispatch
passes the JSON `evidence` prints.

`plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` (The criterion-verdict review) gains this rule:

- Run a check yourself when you can run it here. Evidence from it starts with `ran in this review`.
- For a check you cannot run here, you may use a run record the dispatch lists. First read the check's source
  at the reviewed commit and judge, as for any check, whether it would fail if the criterion broke. Then read
  the record's output and find that check in it by name.
- Return `met` from a record only when its state is `passed` and its output shows that check executed and
  passed, not skipped. The `EVIDENCE` starts with `recorded run <name> at <commit> on <host>`, then says what
  the output shows and names the record's `serves` value when it is not `same commit`.
- A record whose output shows that check failing supports `not met`, with the same opening.
- When no listed record shows the check, the verdict is `not verified`, as today. A written-procedure result,
  an evidence line in the document and a record the dispatch does not list are never evidence.

`references/review-protocol.md` (Independence) changes its sentence about stored results: a dispatch still
never tells the reviewer to judge from stored results, except the run records the dispatch lists under the
convention switch.

### Reuse by the runner

`cli.ts rungs` gains `--reuse <doc>`, accepted at the completion stage without `--merge`. With it, a command
rung is not executed when a record serves the head with `source: rung`, the same name, state `passed`, and a
`command` equal to the rung's declared command. Its result is `passed` at the head with
`reused: { commit, host, ended_at }`, and `mayAdvance` treats it as a pass at the head. Any other rung runs as
today. Without the flag nothing is reused.

The review skill always passes the flag, because its run only produces evidence. Ship passes it at its Verify
step under the answer to Q1. A reused result means the checks did not see the document commits made since
the record. That is the risk ship's existing completion-commit exemption already takes for one commit
(`plugins/vh-adlc/references/loop-settings.md`, Verification rungs); here it covers the review's document
commits too.

### The conventions change

`conventions/feature-documents.md` in `vhco-pro/docs`, Review log, after the four verdict definitions, gains:

> A run record counts as executed evidence. It is the saved output of a check that the loop's runner executed
> on a clean checkout of the reviewed commit, or of a commit that differs from it only in the feature
> document. A verdict that rests on one says so: its `EVIDENCE` starts with `recorded run` and names the
> record and the host that produced it.

The rules block does not change. `plugins/vh-adlc/knowledge.md` and this repository's `AGENTS.md` move to the
revision that holds the paragraph after the owner merges it.

### Failure paths

Two runs of the same name at the same commit write the same directory; the rename makes the later one win,
and both describe the same commit. A run killed while it writes leaves a temporary directory in the store.
Listings ignore it, and the 30-day removal takes it. A record store that cannot be written leaves results as
today and reports `record_error`. Removing the plugin version that writes records leaves the store unused;
deleting `vh-adlc/runs` is always safe.

### Compatibility

Nothing breaks for an existing user. On a pin without the convention switch, records are still written and
`evidence` still lists them, and the review prompt, the reviewer's rules and the skill's steps stay as they
are. An older plugin ignores the store. `--reuse` is new and optional.

## Acceptance Criteria

- [ ] AC-01: After a completion-stage `rungs` run on a clean checkout, each command rung it started has a run
      record with the fields Design lists, whose digest matches the saved output; a written-procedure rung, a
      task-stage run, and a run whose checkout was not clean at one commit before and after leave none.
- [ ] AC-02: `cli.ts record` runs one named command under the same clean-checkout rule and writes its record
      with `source: command`; it refuses a name a declared rung carries, and on a checkout that is not clean
      it runs nothing and writes nothing.
- [ ] AC-03: A saved output holds none of the values Design's Secrets rule names, the record lists the names
      whose value was found, and a value under 8 characters or of a variable whose name matches none of the
      listed words stays.
- [ ] AC-04: `cli.ts evidence` for commit X lists the record at X, or else the latest record at a commit that
      differs from X only in the feature document, failed records included; it lists no record at a commit
      that differs in any other path, and reports under `rejected` a record whose output no longer matches its
      digest.
- [ ] AC-05: Under the convention switch, the prompt of a command-route implementation review holds a
      `## Run records` section with one line per listed record; without the switch the prompt is byte for byte
      the one the command builds today.
- [ ] AC-06: The reviewer's instructions, the review skill and the review protocol state the rules Design
      gives, each conditional on the convention switch.
- [ ] AC-07: A reviewer that cannot run a criterion's check returns `met` with an `EVIDENCE` that starts with
      `recorded run` when a listed passing record shows that check passing; `not verified` when the record's
      output does not show the check; and `untested` when the check would not fail if the criterion broke,
      whatever the record says.
- [ ] AC-08: With `--reuse`, a command rung with a passing record that serves the head and holds the rung's
      current command is not executed and counts as passed at the head; a record with another command, another
      state, `source: command`, or at a commit that differs in a path other than the document is not reused;
      without `--reuse`, and with `--merge`, every rung runs.
- [ ] AC-09: Writing a record removes the records that ended more than 30 days before, and no other file.
- [ ] AC-10: The conventions page at the revision both pins name holds the paragraph Design gives, and the
      reviews and acceptance concept page and the loop settings reference describe run records, the `record`
      and `evidence` commands and `--reuse`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Cases in `tests/vh-adlc/loop/run-records.test.ts` on a temporary repository with one passing and one failing command rung and one procedure rung: after `runRungs` with `committedOnly`, expect two record directories whose `record.json` fields equal the results and whose `output_sha256` equals the digest of `output.txt`; after a task-stage run, after a run started with an untracked file, and after a run whose command creates an untracked file, expect no record for that run |
| AC-02 | Cases in `tests/vh-adlc/loop/cli.test.ts`: `record --name probe --command 'echo ok'` on a clean checkout writes a record with `source: command` and exits 0; a failing command exits 3 and writes a `failed` record; `--name` equal to a declared rung's name exits 2 and writes nothing; with an unstaged change the command's marker file is not created and no record exists |
| AC-03 | A case in `run-records.test.ts` that runs a command printing five environment variables set by the test: `API_TOKEN` and `DATABASE_URL` with 20-character values, `MY_KEY` with a 5-character value, `BUILD_LABEL` with a 20-character value, and `Db_Password` with a 12-character value. Expect the first, second and fifth values absent from `output.txt` and their names under `removed`, and the third and fourth values present |
| AC-04 | Cases in `run-records.test.ts` on a repository with commits C1 (code), C2 (only the document changed) and C3 (code changed): a failed record at C1 is listed for C1 as `same commit` and for C2 as `document-only difference`, and not for C3; with records at C1 and C2, the listing for C2 holds the one at C2; after one byte of an `output.txt` is changed, that record is under `rejected` and not under `records` |
| AC-05 | Cases in `tests/vh-adlc/loop/cli.test.ts` on `reviewPrompt`: with a convention text that holds the switch sentence and two records, the prompt holds the section and both names, commands, hosts and paths; with the convention text at `6be2e061`, the prompt equals the prompt built without records, compared as strings |
| AC-06 | Cases in `tests/vh-adlc/criterion-verdict-review.test.ts` that read the three files. Must pass: text that makes each rule depend on the switch sentence, names both evidence openings, requires reading the check's source before the record, and excludes procedure results and unlisted records. Must fail: the three files at `740b8bba`; a reviewer rule without the switch condition; a rule that allows `met` from a record whose state is not `passed`; a protocol sentence that drops the ban on stored results without naming the listed records |
| AC-07 | Scenario `S18.run-record` in `tests/vh-adlc/scenarios/run.ts`, three sessions on one fixture feature whose criterion is proven by a test that needs an environment variable the reviewer does not get, each dispatching the real reviewer with a pin that holds the switch: a passing record that names the test, expect the criterion `met` and its `EVIDENCE` starting with `recorded run`; a passing record whose output omits the test's name, expect `not verified`; a passing record and a test body that asserts nothing, expect `untested`. A person reads the three replies |
| AC-08 | Cases in `tests/vh-adlc/loop/rungs.test.ts` with a rung whose command appends a line to a file outside the repository: after a recorded pass at C1 and a document-only commit C2, a `--reuse` run at C2 leaves the file unchanged and reports `passed` with `reused`; the file gains a line when the rung's command text changed, when the record is `failed`, when the record's `source` is `command`, when C2 also changes a code file, without `--reuse`, and with `--merge` |
| AC-09 | A case in `run-records.test.ts` with three records whose `ended_at` is 31 days, 29 days and 1 minute old and a file beside the store: after one write, only the first is gone |
| AC-10 | Reading `conventions/feature-documents.md` at the revision both pins name, the existing pin test in `tests/vh-adlc/check.test.ts`, and reading `docs/concepts/reviews-and-acceptance.md` and `plugins/vh-adlc/references/loop-settings.md` at the reviewed commit against Design |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May ship skip a check that already passed at a commit that differs from the pushed one only in the feature document?

**Recommendation:** A. The review's own commit changes only the document, so without this every feature runs its full checks twice.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Ship reuses the record** | One full run per feature: the run that feeds the review also serves the push | The push gate accepts a result from before the review's document commits, which the checks never saw; a check that reads feature documents can miss a fault in them |
| **B. Ship always runs** | The push gate is exactly today's: every check runs at the pushed commit, bar the completion commit | Two full runs per feature, an hour or more each on a shared machine in the largest adopter |

**Why this is yours:** it relaxes a rule about what may be pushed, and the saving depends on how long your checks take.

### Q2: Is a criterion established from a run record plain `met`, or does it get its own verdict?

**Recommendation:** A. The evidence line already says where the run came from, and nothing in the binary or the rules block changes.

| Option | You get | It costs |
| --- | --- | --- |
| **A. `met`, with `recorded run` in the evidence** | The gate, the binary and the record format stay as they are | The difference between a run the reviewer made and one it read is visible only in the evidence text |
| **B. A fifth verdict, `met on record`** | The difference is machine-readable, and a later rule could treat the two differently | A change to the rules block, the binary and every tool that reads verdicts, and a binary release before the plugin can use it |

**Why this is yours:** it decides what an independent review certifies when it says `met`.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `779c044c` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 16 should-fix. |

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

