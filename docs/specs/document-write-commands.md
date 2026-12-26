---
status: planned
status_description: "Accepted by the owner on 2026-12-25; ready for task planning. vh-adlc gate planned: pass (rules 1, docs 6be2e06)"
issue: null
goal: "The loop's operations make a feature document's status move, review record, acceptance row and criterion annotation through commands that write only a result the gates read correctly."
covers:
  - internal/doc/
  - internal/gate/
  - internal/review/
  - internal/testrepo/
  - cmd/vh-adlc/
  - schema/
  - plugins/vh-adlc/scripts/loop/claim.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - tests/vh-adlc/loop/claim.test.ts
  - tests/vh-adlc/loop/cli.test.ts
  - plugins/vh-adlc/skills/vh-adlc-spec/
  - plugins/vh-adlc/skills/vh-adlc-implement/
  - plugins/vh-adlc/skills/vh-adlc-review/
  - plugins/vh-adlc/skills/vh-adlc-ship/
  - plugins/vh-adlc/references/review-protocol.md
  - docs/reference/cli.md
---

# Plan: Document write commands

Adds four `vh-adlc doc` commands that make the structural edits of a feature document: moving its status,
storing a review, recording an acceptance, and annotating a criterion. The loop's skills call them instead of
describing the edit.

## Context

### Owner summary

The binary decides every gate by reading the feature document, and every line it reads is typed by an agent.
The skills describe those edits in prose: where a Review Log row goes, what its cells hold, how records are
stored unchanged, how a tick and its evidence line are shaped, when a status may move. The gate correctness
review traced several wrong verdicts to such lines, and the adopter's records hold three more incidents: an
acceptance row written outside the table, and two evidence notes that became criterion text. Making the reader
stricter, which is under way, turns a silent wrong pass into a block. The agent still types the lines.

This feature gives the binary four write commands. `doc status` moves the status only when the gate for the
target passes, and is the only way a claim sets the branch. `doc review` picks the next review number, writes
the row and stores the reviewer's records from a file. `doc accept` writes the acceptance row. `doc criterion`
marks one criterion met with evidence, not met with evidence, or residual with a tracker. Each makes one edit
to the document in the working tree, checks the result with the code the gates use, and writes nothing when the
result would not pass or when the file changed while the command ran. No command touches Git. None can change
the accepted text.

The commands record decisions; they never make them. `doc accept` and the residual form of `doc criterion`
write down what the owner decided, and the rules about who may record that stay where they are. A hand edit
stays valid and is judged by `lint` and the gates as today, which is also the way out when a document cannot
be read by a newer rule.

This reverses one early design rule, that the binary never writes to the repository. The owner decided on
2026-12-25 that it may: the binary writes only the feature document it is given, in the working tree, and
never stages, commits or pushes. Not included: ticking tasks, writing the Tasks section, and any prose.

Nothing is built yet; the checks in the Test Plan are planned. An advisory read of the first draft cut two
commands, added the check for a file changed underneath the command, and settled how a claim uses
`doc status`. One spec review of record (R-1) has run and its findings are applied: the frontmatter forms the
status command refuses are listed, an annotation is replaced whole, and the proofs name fixtures in the right
status. Build this after strict gate rules is active, meaning its binary is
locked and the pins have moved. Accepting this document authorises implementing it on a feature branch;
merging and releasing stay separate.

### Background

Harm: a structural line in the wrong place or shape gives a gate a wrong answer or a block that needs a hand
repair, and each one costs a review round or an owner question. The simplest alternative without machinery is
what exists: describe each edit in the skill and have `lint` catch mistakes. `lint` catches a malformed row.
It does not place a row, choose the next review number, tie a status move to its gate, or keep a note about a
criterion out of the criterion's text. The commands prevent those four kinds of mistake; they do not prevent a
wrong value an agent passes in, such as an evidence text that is untrue.

Measured at `6f671969`:

- The binary's commands are `knowledge`, `find`, `lint`, `gate`, `fresh`, `next`, `review check`,
  `settings read`, `env` and `clean` (`cmd/vh-adlc/main.go:90-154`). None writes a feature document. The
  original design says so: "The binary never writes to the repository, never changes a status"
  (`docs/specs/personal-development-loop.spec.md:409`).
- The edits the skills ask an agent to type:

  | Edit | Where the skill asks for it |
  | --- | --- |
  | Store records under `### R-<n>` and add a Review Log row | `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (Advisory review, step 3); `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` (Store and apply, step 2) |
  | Append the acceptance row | `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (Advisory review, step 5) |
  | Move the status after a gate pass | The same step; `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` (Make the feature shippable, step 3) |
  | Untick a criterion that is not met and add an evidence line | `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` (Store and apply, step 3) |
  | Tick a criterion with evidence | `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md` |
  | Reset ticks, evidence and residuals on a normative revision | `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (Revising a planned or in-progress document) |

- A status move is tied to its gate only by a line the gate composes for the commit message
  (`internal/gate/gate.go:288-298`). That line is a record, not an authorisation: a status can be edited
  without running the gate.
- The claim helper is the only production writer of these fields. It edits `status`, `status_description` and
  `branch` with line patterns, refuses the frontmatter forms it cannot edit safely, and compares the file with
  what it read before it writes (`plugins/vh-adlc/scripts/loop/claim.ts:39-79`, `:119-139`). It runs neither
  `lint` nor the `in-progress` gate before committing (`plugins/vh-adlc/scripts/loop/cli.ts:173-179`).
- [Loop gate correctness](../internal/analysis/loop-gate-correctness.md) found gates misled by a review row
  placed first or with a misspelled kind (F-02, open), a `HEAD` in a commit cell (F-03, fixed), a criterion or
  task line with the wrong marker (F-01, open), and a claim that pushed a malformed document (F-10, fixed by
  refusals). [Strict gate rules](strict-gate-rules.md) owns the reader's side of the open ones.
- The Review Log is read a second time in TypeScript, by cell position and splitting on every `|`
  (`plugins/vh-adlc/scripts/loop/review-scope.ts:25-33`), while the binary reads columns by name
  (`internal/doc/doc.go:399-418`).
- The largest adopter's records (private) hold an acceptance-row script that wrote outside the Review Log
  table once, and two cases where an evidence note in the wrong shape became criterion text and cost one more
  acceptance and one more review each.

Native feature check: this gives no agent harness a capability; it adds commands to the binary.

## Scope

In scope:

- Four commands under `vh-adlc doc`, with their JSON output.
- The spec, review, implement and ship skills and the review protocol calling them, and the claim helper using
  `doc status` for its edit.
- The CLI reference.

Out of scope, by name:

- Committing, staging or pushing. A command changes one feature document in the working tree.
- Editing prose: Context, Scope, Design, criterion and task text, the Test Plan, Open Questions and Deferred
  stay hand-written, and `lint` stays their check.
- Ticking tasks and writing or replanning the Tasks section. They stay with the implement and tasks skills.
- Deciding anything. A command records a status the gate allows, a review a reviewer returned, an acceptance
  or a residual the owner gave. Who may record each stays in `references/authority.md`.
- Refusing a hand edit. A document edited by hand is read as today.
- Not handled: two independent editors of one file at the same moment. The command refuses when the file
  changed between its read and its write; an editor that writes in the instant between that comparison and
  the rename loses its edit. The single-writer rule of `references/authority.md` (Feature writer entry)
  already forbids two writers.
- Not handled: the Review Log reading in `plugins/vh-adlc/scripts/loop/review-scope.ts`. It keeps working
  because the commands refuse a `|` in any cell they write.
- Any change to the rules block or the document format.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Write command | One of the four `vh-adlc doc` commands |
| Structural edit | A change to the frontmatter's `status`, `status_description` or `branch`, to the Review Log table or a `### R-<n>` subsection, or to a criterion's checkbox, evidence line or residual line |

### Shared behaviour

Every write command takes the document path and `--plugin-pin` like the read commands, and:

1. Resolves the path to a regular file inside the checkout after following symbolic links, and refuses any
   other path. Reads the file and keeps its bytes.
2. Resolves the rules as `lint` does. A document that `lint` reports as malformed is refused before any edit,
   with `lint`'s findings. That includes an older document a newer rule no longer accepts; the way out is a
   hand edit, checked with `lint`.
3. Applies its one edit in memory. Every byte outside the lines the command's row in the table below names
   stays as it was.
4. Parses the result and runs the `lint` checks on it. If the result does not pass, or its normative baseline
   differs from the baseline before the edit (`doc.Baseline`, `internal/doc/baseline.go:11-59`), it writes
   nothing and reports the findings.
5. Reads the file again. If its bytes differ from those kept in step 1, it writes nothing and reports that the
   document changed, as the claim helper does today.
6. Writes the result to a temporary file in the document's directory and renames it over the document, keeping
   the file mode and the document's line endings. A failed command removes its temporary file.

The rename is the only write. A command reports with the existing result values: `pass` when it wrote and
`fail` when it refused, with exit codes 0 and 1 (`internal/report/report.go:20-51`). `data` lists the lines it
added, changed or removed with their line numbers.

A command never stages or commits and creates no Git object. It runs Git only for the reads the gate or a
commit check needs. If a command's output is lost after the rename, the caller reads `git diff` on the
document before running anything again; `doc review` and `doc accept` also refuse to repeat themselves, as
their rows say.

Text arguments that go into a table cell or onto one line (`--description`, `--model`, `--outcome`,
`--evidence`) are refused when they hold a line break, and cell arguments also when they hold a `|`.

### The commands

| Command | Edit | Refuses when |
| --- | --- | --- |
| `doc status <doc> <target> --description <text> [--branch <name>]` | Sets `status` and `status_description`. With target `in-progress` on a document without a `branch`, sets `branch` to the given name | The transition from the document's current status to `<target>` is not in the rules; the gate for `<target>`, evaluated on the document as read, does not pass; `--branch` is given for another target or for a document that has a `branch`; target `in-progress` is given for a document without a `branch` and without `--branch` |
| `doc review <doc> --kind <spec\|implementation> --commit <id> --model <id> --isolation <value> --outcome <text> --records <file>` | Appends a Review Log row with today's date and the next review ID, the highest in the document plus one, and adds `### R-<n>` holding the file's bytes | The commit cell does not match `review_commit` or does not resolve to a commit; the kind or isolation is not in the rules; the records file is empty; the latest review of that kind already has that commit and equal records; the result's parsed row does not have the given kind, commit, model and isolation; the stored subsection differs from the file under the comparison `review check` uses (`internal/review/review.go:25-43`) |
| `doc accept <doc> --review <R-n> --commit <id>` | Appends the acceptance row the rules' `acceptance_row` describes, naming that review at that commit | The review is not a spec review in the document; the commit does not resolve; the result does not satisfy the `accepted` condition as the gate evaluates it (`internal/gate/gate.go:165-201`); the latest acceptance row already names that review at that commit |
| `doc criterion <doc> <AC-nn> (--met --evidence <text> \| --not-met --evidence <text> \| --residual <url\|#n>)` | `--met`: ticks the criterion, writes or replaces its evidence line, removes a residual line. `--not-met`: unticks it and writes or replaces its evidence line. `--residual`: unticks it, writes or replaces its residual line and keeps its evidence line | The ID is not a criterion in the document; none or more than one of the three forms is given; the written line does not match the rules' `evidence_line` or `residual_line` |

`doc status` edits `status`, `status_description` and, for a claim, `branch`, each as one line in the
frontmatter. It refuses a document in which one of those three fields stands twice, has a value that is not a
plain or quoted scalar on one line (a block scalar, a flow value, a quoted value that runs over several
lines), or carries a comment on its line; a frontmatter line with a control character; and a top-level
frontmatter line that is neither `field: value`, a list item, an indented line, a comment nor blank. These
are the forms the claim helper refuses today (`plugins/vh-adlc/scripts/loop/claim.ts:51-79`), with one
difference: frontmatter with CRLF line endings is accepted and keeps them, where the helper refuses it. A
missing `status_description` or `branch` line is added after the `status` line.

`doc status` evaluates the gate on the document as it was read, because that is the state the gate judges: a
claim is checked while the document is `planned` and has no `branch`, as the implement skill does today
(`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-99`), and step 4 then validates the edited result.
Only the claim form sets `branch`; no command changes or clears an existing one.

Every move to `draft`, from `planned`, `in-progress`, `blocked` or `parked`, also resets every criterion tick
and removes evidence and residual annotations, as the convention requires for a normative revision, and lists
them in `data`.

An evidence or residual annotation is its line together with its continuation lines, as the reader delimits
it (`annotationEnd`, `internal/doc/doc.go:313-320`). Where `doc criterion` or the reset replaces or removes
one, it removes the whole annotation, and every further annotation of the same kind under that criterion, so
no old continuation text joins the new line.

`doc status` prints the gate's line in `data.line` on a pass, for the commit message.

`doc accept` keeps the reviewed commit X and the accepted commit Y distinct: the row names the review and Y,
and the check is the gate's own, so an acceptance at Y after findings at X is recorded as today.

### Callers

- The spec, review, implement and ship skills replace each edit in the Background table with the command and
  keep, unchanged, their preconditions: the owner's acceptance given in session before `doc accept`, the
  owner's decision before `--residual`, the model eligibility rules before `doc review`. Each keeps the
  sentence that the agent reads the diff and commits the document alone. When the binary cannot be obtained,
  the skills' existing rule applies: status changes stop.
- `references/review-protocol.md` (Records) says that `doc review` stores the records and that `review check`
  remains for a review stored by hand.
- `plugins/vh-adlc/scripts/loop/cli.ts claim` keeps its fetch, its refusals, its push and its branch creation,
  and calls `doc status <doc> in-progress --branch <name> --description <text>` through the locked binary for
  the edit, with the resolved pin. It carries the returned gate line into the claim commit and drops the
  line-pattern editor in `claim.ts`. The claim therefore runs the `in-progress` gate, which it does not today.
- Ship's closing step in [landed feature completion](landed-feature-completion.md) uses
  `doc criterion --residual` and `doc status` when both features exist. The commands add no exception to any
  branch or freshness rule.

### Upgrade and rollback

Documents are unchanged in format, so an older binary reads what a newer one wrote and a newer one reads a
hand-edited document. A plugin whose skills name the commands ships with the lock that has them, in one
release. Rolling back the plugin restores the prose instructions.

Two behaviours change, both for someone who calls the claim helper directly; the implement skill already runs
`vh-adlc gate in-progress` and stops on a fail before the claim
(`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:86-87`). The helper now refuses a claim whose
`in-progress` gate fails, and it accepts a document with CRLF frontmatter. The operator action for the first
is to make the document pass `vh-adlc gate in-progress` before claiming. Both are recorded in a "Changed
behaviour" note under the claim command in `docs/reference/cli.md`, and the commit that changes the helper
states the first in its subject, which is what the release notes are built from (`.goreleaser.yml:53-70`).

## Acceptance Criteria

- [ ] AC-01: `doc status` moves a document to a target status and sets its description when the transition is
      allowed and the target's gate passes on the document as read, and its output carries the gate's line.
- [ ] AC-02: `doc status` leaves the document byte for byte unchanged and reports every failing condition when
      the target's gate fails or the transition is not allowed.
- [ ] AC-03: `doc status <doc> in-progress --branch <name>` claims a planned document from a detached checkout
      of the default branch, and `--branch` is refused for a document that already has a branch and for any
      other target.
- [ ] AC-04: `doc review` adds one Review Log row with the next review ID and the given kind, commit, model and
      isolation, and one `### R-<n>` subsection for which `review check` passes against the records file. A
      second identical call is refused.
- [ ] AC-05: `doc review` refuses a commit cell that is a branch name, `HEAD`, a hexadecimal-looking branch
      name or an unknown commit, a kind or isolation outside the rules, an empty records file and a cell text
      with a `|`, and leaves the document unchanged.
- [ ] AC-06: `doc accept` records an acceptance at a commit Y of a spec review made at an earlier commit X so
      that `gate planned` passes, and refuses a review that is not a spec review, a commit whose baseline
      differs from the current one and a repeat of the latest acceptance.
- [ ] AC-07: `doc criterion` writes, for its three forms, lines that the gate reads as ticked with evidence,
      unticked with evidence and residualised, each replacing every earlier evidence or residual annotation of
      that criterion whole, continuation lines included, with the evidence or tracker text exactly as given.
- [ ] AC-08: After every successful write command, the normative baseline equals the baseline before, `lint`
      passes on the result, and every line outside the edited ones is byte for byte the same.
- [ ] AC-09: A write command refuses, with the document unchanged, a document that `lint` reports as
      malformed, a path that resolves outside the checkout or to something other than a regular file, and a
      document whose bytes changed between the command's read and its write.
- [ ] AC-10: `doc status <doc> draft` on a planned, an in-progress, a blocked and a parked document with
      ticked criteria unticks them and removes their evidence and residual annotations.
- [ ] AC-11: A write command changes no file but the document, creates no Git object, and leaves the index and
      every ref unchanged.
- [ ] AC-12: The claim helper claims a conforming planned document through `doc status`, puts the gate's line
      in the claim commit, refuses a claim whose `in-progress` gate fails, and holds no frontmatter editing
      code of its own.
- [ ] AC-15: `doc status` refuses each frontmatter form Design lists, with the document unchanged, and claims
      a document whose frontmatter has CRLF line endings, keeping them.
- [ ] AC-13: The spec, review, implement and ship skills call the write command at each step that makes a
      structural edit and state the precondition for recording an acceptance and a residual, and the CLI
      reference lists the four commands with their flags.
- [ ] AC-14: `docs/reference/cli.md` has a "Changed behaviour" note under the claim command that states both
      changes and the operator action, and the commit that changes the claim helper states in its subject that
      a claim needs a passing `in-progress` gate.

## Test Plan

Go tests use rules parsed from a copy of the pinned conventions page with the strict gate rules, not the older
fixture block in `internal/testrepo/testdata/docs/feature-documents.md`.

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | `internal/doc` and `cmd/vh-adlc` tests on the `testrepo` fixtures: the reviewed draft moved to `planned`, the complete fixture moved to `complete`; then the draft with two failing conditions at once (an open question and no acceptance), expecting both named; then the transition `draft` to `complete`. Compare bytes before and after each refusal |
| AC-03 | A test that moves the reviewed draft fixture to `planned` with `doc status`, checks out the default branch's commit detached, runs `doc status ... in-progress --branch feat/f --description x` on it and expects `status`, `branch` and the gate line; then the same on the in-progress fixture, and `--branch` with target `planned`, expecting refusals |
| AC-04 | A test that runs `doc review` on the reviewed draft fixture (`testrepo.Planned`, whose status is `draft`), reads the parsed `doc.Review` for the returned ID and compares its four fields, runs `review.Check`, runs the same call again expecting a refusal, and runs it with other records expecting the next ID |
| AC-05 | One case per refusal: `main`, `HEAD`, a branch named `deadbeef`, a 7-character ID no commit has, kind `Implementation`, isolation `strong`, an empty file and `--model "a\|b"`. Expect `fail` and equal bytes |
| AC-06 | A test that builds the reviewed draft fixture without its acceptance row, commits a revision Y after the review at X, runs `doc accept --review R-1 --commit Y` and expects `gate planned` to pass; then with an implementation review's ID, with a commit that predates a criterion edit, and with the same call twice |
| AC-07 | Tests that run each form twice on the complete fixture with different texts, and once each on a criterion whose evidence annotation wraps over three lines and on a criterion with two evidence annotations and a residual. Compare the criterion's lines with the exact expected bytes: one checkbox line, at most one evidence line holding only the last text, at most one residual line, and no line of an earlier annotation |
| AC-08 | A generated check in `internal/doc`: for each fixture document and generated sequences of up to ten write commands with valid arguments, in which every command and every form of `doc criterion` succeeds at least once, after each step `doc.Baseline` equals the starting baseline, `Lint` passes, and a line-by-line comparison shows changes only on the lines `data` reports. The expectations use the baseline and lint functions the gates already use, not the edit code |
| AC-09 | One case per command on a fixture with a duplicated required section; a path through a symbolic link to a file outside the checkout; a directory; and a test hook that rewrites the document between the command's read and its write. Expect `fail`, equal bytes for the first three, and the other writer's bytes kept for the last |
| AC-10 | Tests on the reviewed draft fixture moved to `planned`, on the in-progress fixture, and on each of those moved on to `blocked` and to `parked`, with two ticked criteria, one with a wrapped evidence annotation and one with a residual: after `doc status draft`, no criterion is ticked and no evidence or residual line remains |
| AC-11 | A `cmd/vh-adlc` test that records the hash of every other tracked and untracked file, `git for-each-ref`, `git count-objects -v` and the index file's hash before and after each command, in a worktree with another dirty file. Only the document differs |
| AC-12 | `tests/vh-adlc/loop/cli.test.ts` runs the production `claim` with the locked binary on a conforming planned fixture and reads the pushed commit's message and document; a second case removes the acceptance row and expects a refusal with nothing pushed; a test requires `claim.ts` to hold no pattern over frontmatter lines |
| AC-15 | `internal/doc` cases, one per refused form: `status` twice, `status_description` as a block scalar, `branch` as a flow value, a quoted `status_description` that runs over two lines, `status: planned # note`, a frontmatter line with a control character, and a top-level line `? key`. Expect `fail` and equal bytes. One case claims a planned fixture whose whole file uses CRLF and expects every line of the result to end in CRLF. The claim helper's existing refusal cases in `tests/vh-adlc/loop/cli.test.ts` are kept, with the CRLF case changed to expect a claim |
| AC-13 | A test in `tests/vh-adlc/lifecycle/` over the steps the Background table names. Must pass, per step: a sentence that tells the agent to run the command (`vh-adlc doc review` for storing records, `doc accept` for the acceptance row, `doc status` for a status move, `doc criterion` for a tick, an untick and a residual), and for `doc accept` and `--residual` a sentence naming the owner's decision as the precondition. Must fail: the text at `6f671969`; a step that names the command and also tells the agent to add, append, write, edit, tick or untick the row, the records, the status or the criterion line itself, in those words or as "by hand" or "manually"; a step that names the command only inside a parenthesis or a note. Reading `docs/reference/cli.md` against the command table |
| AC-14 | Reading `docs/reference/cli.md` at the reviewed commit for the note with both changes and the operator action, and `git log --format=%s` on the feature branch for the claim commit's subject |

## Tasks

- [ ] T1 `internal/testrepo/` - a fixture whose status is `planned`, an in-progress fixture, and rules parsed from the pinned conventions page; `go test ./internal/testrepo/` passes (AC-03)
- [ ] T2 `internal/doc/edit_test.go` - failing tests for the shared behaviour: a malformed document, a path outside the checkout, a directory, and a file rewritten between read and write are refused with equal bytes (AC-09)
- [ ] T3 `internal/doc/edit.go` - path resolution, the lint and baseline check of the result, the compare before the rename and the atomic write; T2 passes (AC-09)
- [ ] T4 `internal/doc/edit_test.go` - failing tests for `doc status`: a pass with the gate's line, two failing conditions named, a forbidden transition, the claim from a detached checkout and the `--branch` refusals (AC-01, AC-02, AC-03)
- [ ] T5 `internal/doc/status.go`, `internal/gate/gate.go` - the status edit with the gate evaluated on the document as read; T4 passes (AC-01, AC-02, AC-03)
- [ ] T6 `internal/doc/edit_test.go`, `internal/doc/status.go` - each refused frontmatter form and a CRLF claim that keeps its line endings; the cases pass (AC-15)
- [ ] T7 `internal/doc/edit_test.go`, `internal/doc/status.go` - every move to `draft` resets ticks and removes evidence and residual annotations whole; the cases pass (AC-10)
- [ ] T8 `internal/doc/edit_test.go` - failing tests for `doc review`: the row's four fields, `review.Check`, a refused repeat, the next ID and each refusal (AC-04, AC-05)
- [ ] T9 `internal/doc/review_edit.go` - the row and the subsection; T8 passes (AC-04, AC-05)
- [ ] T10 `internal/doc/edit_test.go` - failing tests for `doc accept`: acceptance at Y of a review at X, a review of the wrong kind, a commit with another baseline and a repeat (AC-06)
- [ ] T11 `internal/doc/accept.go` - the acceptance row checked with the gate's own condition; T10 passes (AC-06)
- [ ] T12 `internal/doc/edit_test.go` - failing tests for the three forms of `doc criterion`, with a wrapped annotation and a criterion with two annotations (AC-07)
- [ ] T13 `internal/doc/criterion.go` - the three forms, replacing annotations whole; T12 passes (AC-07)
- [ ] T14 `internal/doc/edit_property_test.go` - generated command sequences keep the baseline, pass lint and change only the reported lines (AC-08)
- [ ] T15 `cmd/vh-adlc/main.go`, `cmd/vh-adlc/main_test.go`, `schema/vh-adlc.schema.json` - the four commands on the command line with their flags and report; a test shows no other file, Git object, ref or index change (AC-11)
- [ ] T16 `tests/vh-adlc/loop/cli.test.ts` - failing cases: the production claim through the locked binary with the gate's line in its commit, a refused claim without an acceptance, and no frontmatter pattern in `claim.ts` (AC-12)
- [ ] T17 `plugins/vh-adlc/scripts/loop/claim.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/claim.test.ts` - the claim calls `doc status`, in a commit whose subject says a claim needs a passing `in-progress` gate; T16 passes (AC-12, AC-14)
- [ ] T18 `tests/vh-adlc/lifecycle/` - failing text checks for the command at each step that makes a structural edit, with the must-fail examples (AC-13)
- [ ] T19 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md` - `doc review`, `doc accept`, `doc status` and `doc criterion` at their steps; their part of T18 passes (AC-13)
- [ ] T20 `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/review-protocol.md` - the commands at their steps and the Records paragraph; the rest of T18 passes (AC-13)
- [ ] T21 `docs/reference/cli.md` - the four commands with their flags and the "Changed behaviour" note under the claim command; read against Design (AC-13, AC-14)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `f2feb82` | claude-opus-5-5 | procedural | Advisory pass on the host reviewer, because the configured Codex route was unavailable: 5 should-fix, 2 nits. |
| 2026-12-25 | R-1 | spec | `247cdbc7` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-12; Test Plan row AC-12; Design, Callers (claim helper) and Shared behaviour step 6
EVIDENCE: AC-12 asks that the claim helper "still refuses the frontmatter forms it refuses today, and holds no frontmatter editing code of its own", and its Test Plan row requires `claim.ts` "to hold no pattern over frontmatter lines" while "the existing refusal cases pass unchanged". Those refusals live inside the editor that Design drops: `claimedDocument` in `plugins/vh-adlc/scripts/loop/claim.ts:51-61` refuses CRLF frontmatter ("the frontmatter has CRLF line ends, and the claim writes LF"), control characters, quoted values that run over several lines, a top-level line that is not `field: value`, a field that stands twice, and values that are not plain or quoted on one line. Design step 6 has the binary keep "the document's line endings", so `doc status` would accept the CRLF document the helper refuses today. Design names no other source for the other refusals, and it does not say which frontmatter forms `doc status` itself refuses or how it edits a block scalar, a flow value or a field with a comment. A correct implementation therefore cannot satisfy all of AC-12, and two implementers would end with different claim behaviour.
PROPOSAL: State in Design which frontmatter forms `doc status` refuses (at least the list `claimedDocument` refuses today, with CRLF either refused or explicitly accepted). Then reword AC-12 and its row to check that list against the binary, not the helper.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan rows AC-03 and AC-10 (also the "planned fixture" wording in rows AC-04 and AC-06)
EVIDENCE: `internal/testrepo/feature.go:38-51`: `Planned` "builds a draft document" with its review and acceptance, and does not change its `status: draft` line. The AC-01 row correctly calls it "the reviewed draft". Row AC-03 runs `doc status ... in-progress --branch feat/f` "on the planned fixture" and expects a claim, but the rules allow `draft: [planned, blocked, parked, abandoned, superseded]`, so a correct implementation refuses that transition. Row AC-10 runs `doc status draft` on "the planned ... fixture" and expects ticks reset, but draft to draft is not a transition, and Design limits the reset to `planned` or `in-progress` documents, so a correct implementation refuses that too. Read literally, both proofs fail a correct implementation.
PROPOSAL: Have these rows first move the fixture to `planned` (with `doc status planned` or a fixture edit), or add a fixture whose status is `planned`, and name that state in each row.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-14; Test Plan row AC-14; Design, Upgrade and rollback
EVIDENCE: The proof is "Reading the release notes of the release that ships the feature". The Owner summary says "merging and releasing stay separate", so no such release exists when the implementation review runs, and that review cannot execute the proof. `AGENTS.md` (Product profile) says "Record each breaking change and required operator action in the changelog". The repository at f2feb825 has no changelog file, and `.github/workflows/release.yml` only calls the shared `go-release.yml` with no notes input, so the document does not say where the text would live. AC-14 also states the change but not the operator action (for example, make the document pass `vh-adlc gate in-progress` before claiming).
PROPOSAL: Name the file or commit text that carries the entry and that exists on the feature branch, have AC-14 require the change plus the operator action there, and prove it by reading that file at the reviewed commit.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The commands (`doc criterion` row); Acceptance Criteria AC-07; Test Plan row AC-07
EVIDENCE: `doc criterion` "writes or replaces its evidence line". The reader treats an annotation as spanning its continuation lines (`annotationEnd`, `internal/doc/doc.go:313-320`), and existing documents hold wrapped evidence and follow-on note lines under a criterion, for example `docs/specs/personal-development-loop.spec.md:1193`, `docs/specs/shared-development-loop.md:711` and `:758`, and `docs/specs/session-retrospective.md:756`. Design does not say whether a replacement removes the old annotation's continuation lines, or what happens when a criterion has more than one evidence or residual annotation. If only the first line is replaced, the old continuation text joins the new evidence. That repeats the evidence-note incident the Background cites and breaks AC-07's "text exactly as given". The AC-07 row runs only on the complete fixture, whose evidence lines are single lines (`internal/testrepo/feature.go:68-69`), so that implementation passes.
PROPOSAL: Define the replacement as removing the whole existing annotation, including its continuation lines, and every duplicate. Add a wrapped multi-line evidence annotation and a criterion with two annotations to the AC-07 row.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan row AC-13
EVIDENCE: The row judges skill prose with a pattern: it requires "the command at the step that owns the edit and the absence of the old hand-edit instruction there" and "fails on the text at `6f671969`". It lists no must-pass and must-fail examples, which `conventions/feature-documents.md` (Test plan) requires of a proof that judges free text with a pattern. A skill that names the command in passing but keeps a reworded instruction to type the row or tick by hand would pass the check while the original problem survives.
PROPOSAL: List in the row the must-pass text per step and must-fail examples that include a reworded hand-edit instruction beside the command name. Alternatively, define the check as the step containing no instruction to edit the named structural lines.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Design, The commands (the paragraph on `doc status <doc> draft`); Acceptance Criteria AC-10
EVIDENCE: "`doc status <doc> draft` on a `planned` or `in-progress` document also resets every criterion tick". The rules also allow `blocked: [draft, ...]` and `parked: [draft, ...]`, and a document blocked or parked while in progress keeps its ticks. Moving it to draft for a revision would not reset them, although the convention resets every tick, evidence and residual on a normative revision.
PROPOSAL: Reset on every move to `draft`, or state the blocked and parked case as a limit.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Design, Upgrade and rollback; Design, Callers (claim helper)
EVIDENCE: "A claim through the new helper is refused when the `in-progress` gate fails, where the old helper would have pushed it". Today the implement skill already runs `vh-adlc gate in-progress <doc>` and stops on `fail` before the claim edit (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:86-87`). The behaviour changes only for a caller that runs the helper without that skill step.
PROPOSAL: Say that the change affects direct callers of the claim helper, because the implement skill already stops on a failing gate.
