---
status: draft
status_description: "Draft from the product improvement review; not yet reviewed or accepted."
issue: null
goal: "Every structural edit of a feature document, a status move, a review row with its records, an acceptance row, a tick, an untick and a residual, is made by a command that refuses a result the gates would misread."
covers:
  - internal/doc/
  - internal/gate/
  - internal/review/
  - cmd/vh-adlc/
  - schema/
  - plugins/vh-adlc/scripts/loop/claim.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - tests/vh-adlc/loop/claim.test.ts
  - plugins/vh-adlc/skills/vh-adlc-spec/
  - plugins/vh-adlc/skills/vh-adlc-implement/
  - plugins/vh-adlc/skills/vh-adlc-review/
  - plugins/vh-adlc/skills/vh-adlc-ship/
  - plugins/vh-adlc/references/review-protocol.md
  - docs/reference/cli.md
---

# Plan: Document write commands

Adds `vh-adlc doc` commands that make the structural edits of a feature document: moving its status, storing a
review, recording an acceptance, ticking and unticking, and adding a residual. The skills call them instead of
describing the edit.

## Context

### Owner summary

The binary decides every gate by reading the feature document, and every line it reads is typed by an agent.
The skills describe ten such edits in prose: where a Review Log row goes, what its cells hold, how records are
stored byte for byte, how a tick and its evidence line are shaped, when a status may move. Most of the wrong
gate verdicts found in the gate correctness review start with one of those edits made slightly wrong, and the
repair under way makes the reader stricter, which turns a silent wrong pass into a loud block and leaves the
agent typing the same lines.

This feature gives the binary six write commands under `vh-adlc doc`. Each makes one edit to the document in
the working tree, checks the result with the same code the gates use, and writes nothing when the result would
not pass. `doc status` runs the gate for the target status itself, so a status cannot move without its gate.
`doc review` picks the next review number, writes the row and stores the reviewer's records from a file,
unchanged. No command commits, pushes or touches Git; the agent still reviews the diff and commits it. None
can change the accepted text: every command verifies that the normative sections are byte for byte the same
before and after.

The skills then say "run this command" where they now describe an edit, and the claim helper stops editing
frontmatter with regular expressions. Prose sections stay hand-written.

This reverses one early design rule, that the binary never writes to the repository. That is the open
question (Q1). The alternative keeps the binary read-only and puts the writers in the TypeScript helpers,
which means a second parser of the document.

Nothing is built yet; the checks in the Test Plan are planned. This should be implemented after strict gate
rules lands, so both read one parser. Accepting this document authorises implementing it on a feature branch;
merging and releasing stay separate.

### Background

Harm: a hand edit in the wrong shape gives a gate a wrong answer or an unrepairable block, and each one costs a
review round or an owner question. The simplest alternative without machinery is what exists: describe each
edit in the skill and have `lint` catch mistakes. `lint` catches a malformed row and cannot catch a well-formed
row in the wrong place, a status moved without its gate, or an evidence note that the parser reads as part of
the criterion. Writing the edit with the code that reads it removes the whole class.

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
  | Tick a task or criterion with evidence | `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md` |
  | Reset ticks, evidence and residuals on a normative revision | `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md` (Revising a planned or in-progress document) |

- A status move is tied to its gate only by a line in the commit message. `internal/gate/gate.go:293` composes
  that line, and nothing reads it afterwards.
- [Loop gate correctness](../internal/analysis/loop-gate-correctness.md) traces its findings F-02 (a review row
  placed first, or with a misspelled kind), F-03 (`HEAD` in a commit cell), F-01 (a criterion or task line with
  the wrong marker), F-06 and F-11 (stored records the parser cut or read as criteria) and F-17 (line endings)
  to lines an agent wrote. [Strict gate rules](strict-gate-rules.md) makes the reader refuse them.
- The only mechanical writer is the claim helper. It edits frontmatter with regular expressions and had to
  learn to refuse four more forms after that review (`plugins/vh-adlc/scripts/loop/claim.ts:39-79`).
- The test helper already contains the row writer the product lacks: `Feature.Row` appends a Review Log row and
  its records for the fixtures (`internal/testrepo/feature.go:88-105`).
- The largest adopter wrote its own script to append acceptance rows and had to repair it once for writing
  outside the Review Log table (its private workstream log, 2026-12-22). Its lessons file records two cases
  where an evidence note in the wrong shape became criterion text and cost one more acceptance and one more
  review each.

Native feature check: this gives no agent harness a capability; it adds commands to the binary.

## Scope

In scope:

- Six commands under `vh-adlc doc`, their JSON output and schema.
- The skills and the review protocol calling them, and the claim helper using `doc status` for its edit.
- The CLI reference.

Out of scope, by name:

- Committing, staging or pushing. The commands change one file in the working tree.
- Editing prose: Context, Scope, Design, criterion and task text, the Test Plan, Open Questions and Deferred
  stay hand-written, and `lint` stays their check.
- Writing or replanning the Tasks section.
- Not handled: the Review Log reading in `plugins/vh-adlc/scripts/loop/review-scope.ts:25-33`, which finds
  columns by position. It keeps working because the commands write the columns in the order the rules give;
  moving it onto the binary is separate work.
- Refusing a hand edit. A document edited by hand is still read as today; `lint` and the gates judge it.
- Any change to the rules block or the document format.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Write command | One of the six `vh-adlc doc` commands |
| Structural edit | A change to the frontmatter's `status`, `status_description` or `branch`, to the Review Log table or a `### R-<n>` subsection, or to a criterion's or task's checkbox, evidence line or residual line |

### Shared behaviour

Every write command takes the document path and `--plugin-pin` like the read commands, and:

1. Reads the document from the working tree and resolves the rules as `lint` does. A document that `lint`
   reports as malformed is refused before any edit, with `lint`'s findings.
2. Applies its one edit in memory.
3. Parses the result and runs the `lint` checks on it. If the result is not `pass`, or the normative baseline
   of the result differs from the baseline before the edit (`doc.Baseline`, `internal/doc/baseline.go:21-59`),
   it writes nothing and reports `refused` with the findings.
4. Writes the result to a temporary file in the document's directory and renames it over the document,
   keeping the file mode. Line endings follow the document's own.
5. Prints the usual report object with `result` `written` or `refused`, and in `data` the lines it added,
   changed or removed with their line numbers.

A command never runs Git except for the reads the gate or the commit check below needs, never stages and never
commits. Two commands run at the same time on one document both read, and the later rename wins; the loser's
edit is lost and shows in `git diff`. The single-writer rule of `references/authority.md` (Feature writer
entry) already forbids that situation, so no lock is added. A command that fails between steps leaves the
document untouched, because the rename is the only write.

Exit codes follow `internal/report`: `written` exits 0 and `refused` exits 1.

### The commands

| Command | Edit | Refuses when |
| --- | --- | --- |
| `doc status <doc> <target> --description <text> [--branch <name>]` | Sets `status` and `status_description`; with target `in-progress`, sets `branch` | The gate for `<target>` does not pass, evaluated exactly as `vh-adlc gate <target> <doc>` evaluates it; the transition is not in the rules; `in-progress` is given without `--branch` |
| `doc review <doc> --kind <spec\|implementation> --commit <id> --model <id> --isolation <value> --outcome <text> --records <file>` | Appends a Review Log row with today's date and the next review ID, the highest in the document plus one, and adds `### R-<n>` holding the file's bytes | The commit cell does not match `review_commit` or does not resolve to a commit; the kind or isolation is not in the rules; the records file is empty; the stored subsection, read back, differs from the file under the comparison `review check` uses (`internal/review/review.go:25-40`) |
| `doc accept <doc> --review <R-n> --commit <id>` | Appends the acceptance row the rules' `acceptance_row` describes, naming that review at that commit | The review is not a spec review in the document; the commit does not resolve; the document at that commit does not have the current normative baseline |
| `doc tick <doc> <AC-nn\|Tn> [--evidence <text>]` | Ticks the line; for a criterion, writes or replaces its evidence line and removes a residual line | The ID is not in the document; a criterion is given without `--evidence`; the evidence text holds a line break |
| `doc untick <doc> <AC-nn> --evidence <text>` | Unticks the criterion and writes or replaces its evidence line | The ID is not a criterion in the document |
| `doc residual <doc> <AC-nn> --tracker <url\|#n>` | Leaves the criterion unticked and writes or replaces its residual line | The tracker does not match the rules' `residual_line` |

`doc status` to `draft` on a `planned` or `in-progress` document also resets every criterion tick and removes
evidence and residual lines, as the convention requires for a normative revision, and lists them in `data`.

`doc review` and `doc accept` take `--date <YYYY-MM-DD>` for tests. `doc review` accepts a `+dirty` commit as
the rules' `review_commit` allows. The outcome and description texts are the caller's, written as given after
trimming and with `|` escaped inside a table cell.

`doc status` prints the gate's line (`internal/gate/gate.go:293`) in `data.line` on a pass, for the commit
message, as `gate` does today.

### Callers

- The spec, review, implement and ship skills replace each edit in the Background table with the command, and
  keep the sentence that the agent reads the diff and commits the document alone.
  `references/review-protocol.md` (Records) says that `doc review` stores the records and that
  `review check` remains for a review stored by hand.
- `plugins/vh-adlc/scripts/loop/cli.ts claim` calls `doc status <doc> in-progress --branch <name>` through the
  locked binary for its edit and drops the regular-expression editor in `claim.ts`. Its push, branch creation
  and refusals stay.

### Upgrade and rollback

Documents are unchanged in format, so an older binary reads what a newer one wrote, and a newer one reads a
hand-edited document. A plugin whose skills name the commands needs the binary that has them; the lock moves
in the same release, as for any binary change. Rolling back the plugin restores the prose instructions. No
existing behaviour is removed for a user, so no operator action is recorded.

## Acceptance Criteria

- [ ] AC-01: `doc status` moves a document to a target status and sets its description when the target's gate
      passes, and its output carries the gate's line.
- [ ] AC-02: `doc status` leaves the document byte for byte unchanged and reports each failing condition when
      the target's gate fails or the transition is not allowed.
- [ ] AC-03: `doc review` adds one Review Log row with the next review ID and one `### R-<n>` subsection, and
      `review check` passes for that review against the records file.
- [ ] AC-04: `doc review` refuses a commit cell that is a branch name, `HEAD` or an unknown commit, a kind or
      isolation outside the rules and an empty records file, and leaves the document unchanged.
- [ ] AC-05: `doc accept` adds an acceptance row that makes `gate planned` pass on the planned fixture's
      draft, and refuses a review that is not a spec review and a commit whose baseline differs.
- [ ] AC-06: `doc tick`, `doc untick` and `doc residual` produce lines that the gate reads as ticked with
      evidence, unticked with evidence and residualised, and each replaces an earlier evidence or residual line
      instead of adding a second.
- [ ] AC-07: No write command changes the normative baseline: for every command and every fixture document,
      the baseline after a `written` result equals the baseline before.
- [ ] AC-08: Every `written` result is a document on which `lint` passes, and a document that `lint` reports
      as malformed is refused by every command without a write.
- [ ] AC-09: `doc status <doc> draft` on a planned document with ticked criteria unticks them and removes
      their evidence and residual lines.
- [ ] AC-10: A write command changes no file but the document, creates no Git object and leaves the index
      unchanged.
- [ ] AC-11: The claim helper produces the same claimed document as before for the plain case and still
      refuses the frontmatter forms it refuses today, with no frontmatter editing code of its own.
- [ ] AC-12: The spec, review, implement and ship skills name the write command for each structural edit, and
      the CLI reference lists the six commands with their flags.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02 | `internal/doc` and `cmd/vh-adlc` tests on the `testrepo` fixtures: the planned draft moved to `planned`, the complete fixture moved to `complete`, then each with one failing condition and with the transition `draft` to `complete`. Compare bytes before and after a refusal |
| AC-03 | A test that runs `doc review` on the planned fixture with a records file, then `review.Check` for the returned ID. A second run gives the next ID |
| AC-04 | One case per refusal, with `main`, `HEAD`, a 7-character ID no commit has, kind `Implementation`, isolation `strong` and an empty file. Expect `refused` and equal bytes |
| AC-05 | A test that builds the planned fixture without its acceptance row, runs `doc accept`, and expects `gate planned` to pass; then with an implementation review's ID and with a commit that predates a criterion edit |
| AC-06 | Tests that run each command twice on the complete fixture and read the parsed `doc.Criterion`: `Ticked`, `Evidence` and `Residual` as expected, and exactly one evidence or residual line beneath the criterion |
| AC-07 | A generated check in `internal/doc`: for each fixture document and a generated sequence of up to ten write commands with valid arguments, `doc.Baseline` of the result equals the starting baseline after every step. The expectation is independent of the edit code: it is the baseline function the gates already use |
| AC-08 | The same generated sequences: `Lint` on every `written` result is `pass`. Plus one case per command on a fixture with a duplicated required section, expecting `refused` |
| AC-09 | A test on the planned fixture with two ticked criteria, one with a residual: after `doc status draft`, no criterion is ticked and no evidence or residual line remains |
| AC-10 | A `cmd/vh-adlc` test that records `git status --porcelain`, `git count-objects -v` and the index file's hash before and after each command; only the document's status line differs |
| AC-11 | The existing `tests/vh-adlc/loop/claim.test.ts` passes with unchanged expectations, and a test requires `claim.ts` to hold no regular expression over frontmatter lines |
| AC-12 | A test in `tests/vh-adlc/lifecycle/` that requires each command name in the skill that owns its edit, and fails on the text at `6f671969`. Reading `docs/reference/cli.md` against the command table |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May the binary write the feature document in the working tree?

**Recommendation:** A. The binary holds the only complete reader of the document, so a writer beside it cannot
disagree with the gates, and it still never commits.

| Option | You get | It costs |
| --- | --- | --- |
| **A. The binary writes the working file** | One parser for reading and writing; a status that cannot move without its gate; the claim helper loses its own editor | The early rule "the binary never writes to the repository" becomes "the binary never commits, stages or pushes", and a wrong write is possible where only a wrong answer was before |
| **B. The TypeScript helpers write, the binary checks** | The binary stays read-only, as designed | A second implementation of the Review Log, frontmatter and criterion formats in TypeScript, which is how the claim helper and the review-scope reader came to disagree with the binary |

**Why this is yours:** it changes a stated design principle of the binary, and the principle exists to bound
what a tool that every gate trusts is allowed to touch.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
