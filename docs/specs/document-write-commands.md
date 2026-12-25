---
status: draft
status_description: "Draft, revised after an advisory read at 63fedc39; no review of record and no acceptance yet."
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

This reverses one early design rule, that the binary never writes to the repository. That is the open question
(Q1). Not included: ticking tasks, writing the Tasks section, and any prose.

Nothing is built yet; the checks in the Test Plan are planned. An advisory read of the first draft cut two
commands, added the check for a file changed underneath the command, and settled how a claim uses
`doc status`. No review of record has run. Build this after strict gate rules is active, meaning its binary is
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

`doc status` evaluates the gate on the document as it was read, because that is the state the gate judges: a
claim is checked while the document is `planned` and has no `branch`, as the implement skill does today
(`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:82-99`), and step 4 then validates the edited result.
Only the claim form sets `branch`; no command changes or clears an existing one.

`doc status <doc> draft` on a `planned` or `in-progress` document also resets every criterion tick and removes
evidence and residual lines, as the convention requires for a normative revision, and lists them in `data`.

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
release. Rolling back the plugin restores the prose instructions. A claim through the new helper is refused
when the `in-progress` gate fails, where the old helper would have pushed it; that is the one behaviour change
and is recorded in the release notes as: a claim now needs a passing `in-progress` gate.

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
      unticked with evidence and residualised, each replacing an earlier evidence or residual line instead of
      adding a second, with the evidence or tracker text exactly as given.
- [ ] AC-08: After every successful write command, the normative baseline equals the baseline before, `lint`
      passes on the result, and every line outside the edited ones is byte for byte the same.
- [ ] AC-09: A write command refuses, with the document unchanged, a document that `lint` reports as
      malformed, a path that resolves outside the checkout or to something other than a regular file, and a
      document whose bytes changed between the command's read and its write.
- [ ] AC-10: `doc status <doc> draft` on a planned and on an in-progress document with ticked criteria unticks
      them and removes their evidence and residual lines.
- [ ] AC-11: A write command changes no file but the document, creates no Git object, and leaves the index and
      every ref unchanged.
- [ ] AC-12: The claim helper claims a conforming planned document through `doc status`, puts the gate's line
      in the claim commit, refuses a claim whose `in-progress` gate fails, still refuses the frontmatter forms
      it refuses today, and holds no frontmatter editing code of its own.
- [ ] AC-13: The spec, review, implement and ship skills call the write command at each step that makes a
      structural edit and state the precondition for recording an acceptance and a residual, and the CLI
      reference lists the four commands with their flags.
- [ ] AC-14: The release notes say that a claim now needs a passing `in-progress` gate.

## Test Plan

Go tests use rules parsed from a copy of the pinned conventions page with the strict gate rules, not the older
fixture block in `internal/testrepo/testdata/docs/feature-documents.md`.

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | `internal/doc` and `cmd/vh-adlc` tests on the `testrepo` fixtures: the reviewed draft moved to `planned`, the complete fixture moved to `complete`; then the draft with two failing conditions at once (an open question and no acceptance), expecting both named; then the transition `draft` to `complete`. Compare bytes before and after each refusal |
| AC-03 | A test that checks out the default branch's commit detached, runs `doc status ... in-progress --branch feat/f --description x` on the planned fixture and expects `status`, `branch` and the gate line; then the same on the in-progress fixture, and `--branch` with target `planned`, expecting refusals |
| AC-04 | A test that runs `doc review` on the planned fixture, reads the parsed `doc.Review` for the returned ID and compares its four fields, runs `review.Check`, runs the same call again expecting a refusal, and runs it with other records expecting the next ID |
| AC-05 | One case per refusal: `main`, `HEAD`, a branch named `deadbeef`, a 7-character ID no commit has, kind `Implementation`, isolation `strong`, an empty file and `--model "a\|b"`. Expect `fail` and equal bytes |
| AC-06 | A test that builds the planned fixture without its acceptance row, commits a revision Y after the review at X, runs `doc accept --review R-1 --commit Y` and expects `gate planned` to pass; then with an implementation review's ID, with a commit that predates a criterion edit, and with the same call twice |
| AC-07 | Tests that run each form twice on the complete fixture with different texts and compare the criterion's lines with the exact expected bytes: one checkbox line, at most one evidence line holding the second text, at most one residual line |
| AC-08 | A generated check in `internal/doc`: for each fixture document and generated sequences of up to ten write commands with valid arguments, in which every command and every form of `doc criterion` succeeds at least once, after each step `doc.Baseline` equals the starting baseline, `Lint` passes, and a line-by-line comparison shows changes only on the lines `data` reports. The expectations use the baseline and lint functions the gates already use, not the edit code |
| AC-09 | One case per command on a fixture with a duplicated required section; a path through a symbolic link to a file outside the checkout; a directory; and a test hook that rewrites the document between the command's read and its write. Expect `fail`, equal bytes for the first three, and the other writer's bytes kept for the last |
| AC-10 | Tests on the planned and the in-progress fixture with two ticked criteria, one with a residual: after `doc status draft`, no criterion is ticked and no evidence or residual line remains |
| AC-11 | A `cmd/vh-adlc` test that records the hash of every other tracked and untracked file, `git for-each-ref`, `git count-objects -v` and the index file's hash before and after each command, in a worktree with another dirty file. Only the document differs |
| AC-12 | `tests/vh-adlc/loop/cli.test.ts` runs the production `claim` with the locked binary on a conforming planned fixture and reads the pushed commit's message and document; a second case removes the acceptance row and expects a refusal with nothing pushed; the existing refusal cases pass unchanged; a test requires `claim.ts` to hold no pattern over frontmatter lines |
| AC-13 | A test in `tests/vh-adlc/lifecycle/` that requires, in each skill, the command at the step that owns the edit and the absence of the old hand-edit instruction there, and fails on the text at `6f671969`. Reading `docs/reference/cli.md` against the command table |
| AC-14 | Reading the release notes of the release that ships the feature |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May the binary write a feature document in the working tree?

**Recommendation:** A. The binary holds the only complete reader of the document, so a writer beside it cannot
disagree with the gates.

| Option | You get | It costs |
| --- | --- | --- |
| **A. The binary writes one feature document in the working tree, and never touches Git** | One parser for reading and writing; a claim that runs its gate; the claim helper loses its own editor | The early rule "the binary never writes to the repository" becomes "the binary writes only the feature document it is given, in the working tree, and never stages, commits or pushes" |
| **B. The binary renders the edited document to standard output and a TypeScript helper writes it** | The binary keeps writing nothing; the same single parser produces the result | Every caller needs the helper for the compare-and-rename step, and the check and the write are two programs that must agree on the file they mean |

**Why this is yours:** it changes a stated design principle of the binary, and the principle exists to bound
what a tool that every gate trusts is allowed to touch.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
