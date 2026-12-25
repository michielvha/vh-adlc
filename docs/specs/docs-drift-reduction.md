---
status: draft
status_description: "Draft; the owner decided on 2026-12-25 to cut docs-drift to scan, report and one pull request."
issue: null
goal: "The docs-drift operation scans a documentation corpus, reports its candidates and leaves any correction to one ordinary pull request, with no publication, closure or recovery protocol of its own."
covers:
  - plugins/vh-adlc/scripts/docs-drift/
  - plugins/vh-adlc/skills/vh-adlc-docs-drift/
  - plugins/vh-adlc/references/docs-drift.md
  - plugins/vh-adlc/references/docs-drift-settings.md
  - plugins/vh-adlc/references/docs-drift-review.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/examples/docs-drift/
  - tests/vh-adlc/docs-drift/
  - .github/workflows/ci.yml
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - docs/user-guides/workflows.md
---

# Plan: Docs-drift reduction

Cuts the docs-drift helper to two commands, `scan` and `report`, removes its publication, closure, recovery,
trial and native-role machinery, and has the skill deliver corrections as one ordinary pull request.

## Context

### Owner summary

The docs-drift operation finds stale documentation with a scanner the adopter owns, and then runs its own
protocol to assess candidates with launched worker and reviewer processes, publish a pull request, prove the
delivery, close superseded pull requests and recover an interrupted run. That protocol is 110 files and 17,108
lines, more than half of the plugin's scripts, and its tests take about nine tenths of the CI test time. Its
only adopter has switched the hosted runs off and uses a local audit script instead.

You decided on 2026-12-25 to cut it. After this feature the helper has two commands. `scan` runs the adopter's
scanner on a clean source and writes the candidates. `report` turns them into the report. What follows is
ordinary work: the session checks each candidate against the source, corrects what is wrong, and opens one
pull request under the same authority, review and delivery rules as any other documentation change. Nothing
launches other model processes, nothing proves or retries a delivery, and nothing closes other pull requests.

This removes capabilities by name: `prepare`, `verify`, `publish`, `resolve`, `resume` and `close`, the
hosted scheduled runs, the retained run journal and its recovery, and the trial and collector code that only
tests use. An adopter with a run in flight finishes or abandons it on the old plugin version before
upgrading. The settings file keeps only what `scan` and `report` read, and the three extra settings files are
no longer read. Those are breaking changes and are recorded as such.

Nothing is built yet and the checks in the Test Plan are planned. No review has run. Accepting this document
authorises implementing it on a feature branch; merging and releasing stay separate.

### Background

Harm: the maintainer pays for this operation on every CI run and every change to shared code, and an adopter
reads 749 lines of reference and writes four settings files to get a pull request with stale-documentation
candidates. The simplest alternative without machinery is to freeze the code and take its tests out of the
default CI run. That stops the CI cost and keeps 17,108 lines that depend on shared modules, that an adopter
can still call, and that nobody exercises. The owner chose the cut.

Measured at `6f671969`:

- `plugins/vh-adlc/scripts/docs-drift/` holds 110 TypeScript files with 17,108 lines; all plugin scripts
  together hold 31,932. `tests/vh-adlc/docs-drift/` holds 25,577 of the 76,279 test lines.
- The helper's commands are `scan`, `report`, `resolve`, `prepare`, `verify`, `publish`, `resume` and `close`
  (`plugins/vh-adlc/scripts/docs-drift/run-directory.ts:10`).
- The scanner is the adopter's: "Keep the scanner, detector policy, feedback, generators and project-specific
  commands in the consumer repository" (`plugins/vh-adlc/skills/vh-adlc-docs-drift/SKILL.md:23`).
- An import walk from `scan.ts` reaches 34 files and 8,192 lines, and from `scan.ts` and `run-report.ts`
  together 73 files and 13,108 lines, because the report reads publication, retained-run and transport state
  (`run-report.ts` imports `retained-controller`, `transport`, `history-output` and `audit-session`). The cut
  therefore cannot be made by deleting unreachable files; `scan` and `report` have to stop depending on the
  protocol.
- 1,153 lines are reached only by tests: the eight `trial-*.ts` modules that `trial-entry.ts` starts, and
  `collector-proof.ts` and `collector-refs.ts`.
- [Test value audit](../internal/analysis/test-value-audit.md) measured docs-drift at 91.6% of CI test time.
  A single `publish` on a two-document fixture starts 3,892 Git processes
  (`docs/internal/maintenance/docs-drift-git-calls.md`).
- The procedure is three references of 264, 215 and 270 lines behind a 31-line skill.
- The operation's own feature document, [shared docs drift](shared-docs-drift.md), is `complete` and 5,010
  lines with 150 review rows. It stays as history.

Native feature check: opening a pull request, reviewing it and merging it are things the forge and the
existing loop already do. This feature removes a parallel implementation of them and adds none.

## Scope

In scope:

- The helper keeps `scan` and `report` and loses the other six commands and everything only they need.
- The skill and its references describe scan, report and the ordinary pull request.
- The trial and collector modules and their tests are removed.
- The settings reference, the example, the user guide, the operations and compatibility pages.
- The CI steps that typecheck and package the helper.

Out of scope, by name:

- The adopter's scanner and its detector policy.
- `vh-adlc-docs-impact` and `vh-adlc-docs-truth`.
- Moving shared helpers that other operations import from docs-drift or that docs-drift imports from triage.
  One thing is kept for them: `owned-process.ts` stays while another module imports it.
- Rewriting [shared docs drift](shared-docs-drift.md) or the two history pages under `docs/history/`.
- Not handled: a run started with an older plugin. Its retained directory is not read, resumed or closed by
  the new helper.
- Not handled: consolidating several open documentation-audit pull requests. That was `resolve`; an adopter
  closes or merges those by hand.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Candidate | One piece of documentation the adopter's scanner reports as possibly stale, with its evidence |
| Report | The Markdown and JSON output that lists the candidates of one scan |

### What the helper does

`bun scripts/docs-drift/cli.ts scan --repo <checkout> --source <ref> --run-dir <dir>` runs the configured
scanner against an exact clean source, as today, and writes the snapshot and the candidates into the run
directory. `report --run-dir <dir>` writes the report from that directory. The two commands keep their current
inputs and outputs for those stages, without the fields that describe publication, retained operations or
recovery effects. Any other command name prints the usage, which names the two commands and each flag, and
exits 2.

Neither command launches a model process, calls the forge to write, or keeps a journal. A run directory is
plain output: a second `scan` into a directory that holds one is refused, and nothing else is remembered
between runs. Two scans at once use two directories and do not affect each other. An interrupted scan is
repeated into a new directory.

### What is removed

Removed with their tests: the commands `resolve`, `prepare`, `verify`, `publish`, `resume` and `close`; the
separate entry point `trial-entry.ts` and the `trial-*` modules; the collector modules; the native role
launch, capture and transport; the hosted executor; the journal and the retained-run and recovery
controllers; delivery proof, acknowledgement and lookup; publication authority, inventory, decisions and
receipts; closure; history collection and its outputs; branch protection reading; run approval.

After the removal every file in `plugins/vh-adlc/scripts/docs-drift/` is imported, directly or through other
files, by `cli.ts`, apart from the build and typecheck scripts. The directory holds at most 3,000 lines of
TypeScript. The number is a ceiling chosen from the 1,200 lines that scanning and source handling take today
plus the settings reader and the report writer; it exists so that a cut that keeps the protocol behind the two
commands does not pass.

### What the skill does instead

`plugins/vh-adlc/skills/vh-adlc-docs-drift/SKILL.md` and one reference, `references/docs-drift.md`, describe:

1. Scope question, setup and knowledge, as today.
2. `scan`, then `report`. A report-only request ends here.
3. For an authorised correction: the session checks each candidate against the source, as
   `conventions/documentation.md` at the pinned revision describes, corrects the documents on one branch, and
   opens one pull request under the Merge and publication rows of `references/authority.md`. The pull request
   body lists each candidate with its disposition: corrected, already correct, or left with a reason.
4. Review follows the repository's ordinary rules for a documentation change. The helper dispatches nothing.

`references/docs-drift-review.md` is removed, and the docs-drift paragraph in
`references/review-protocol.md` (Documentation drift role review) with it. `references/docs-drift-settings.md`
keeps the keys `scan` and `report` read and names the removed keys.

### Settings

`.vh-adlc/docs-drift.yaml` keeps the keys that select the scanner command, the corpus, the knowledge pages and
the report's location. A file that still holds a removed key is refused with a message that names the key and
says it was removed with the publication protocol. The preflight, successor and native-trial settings files
are no longer read.

### Breaking changes

This is a 0.x product, so these are recorded, not migrated:

| Change | Operator action |
| --- | --- |
| `resolve`, `prepare`, `verify`, `publish`, `resume` and `close` are gone | Finish or abandon a run in flight on the old plugin version before upgrading |
| Hosted scheduled runs are gone | Remove the workflow that called the helper |
| Removed settings keys are refused | Delete them from `.vh-adlc/docs-drift.yaml`, and delete the preflight, successor and native-trial files |
| Retained run directories are not read | Keep or delete them; nothing depends on them |

The entry is a "Changed in this version" section at the top of `references/docs-drift-settings.md`, a row in
`docs/reference/compatibility.md`, and the subject of the commit that removes the commands, which the release
notes are built from (`.goreleaser.yml:53-70`).

## Acceptance Criteria

- [ ] AC-01: `scan` on a fixture corpus writes the same candidates as before this change, and `report` on that
      run directory writes a report that lists them.
- [ ] AC-02: Each of `resolve`, `prepare`, `verify`, `publish`, `resume` and `close` prints the usage naming
      `scan` and `report` and exits 2, and writes nothing.
- [ ] AC-03: Every TypeScript file under `plugins/vh-adlc/scripts/docs-drift/`, apart from the build and
      typecheck scripts, is imported directly or transitively by `cli.ts`, and the directory holds at most
      3,000 lines of TypeScript.
- [ ] AC-04: No file under `plugins/vh-adlc/scripts/docs-drift/` starts a model client, writes to the forge
      or appends to a journal.
- [ ] AC-05: A settings file with a removed key is refused with a message that names the key, and one with
      only kept keys is read as before.
- [ ] AC-06: The skill and `references/docs-drift.md` describe scan, report and one ordinary pull request
      whose body lists each candidate's disposition, name no removed command, and
      `references/docs-drift-review.md` and the docs-drift section of `references/review-protocol.md` are
      gone.
- [ ] AC-07: The plugin checker suite passes, and no test under `tests/vh-adlc/docs-drift/` exercises a
      removed command or module.
- [ ] AC-08: `references/docs-drift-settings.md` and `docs/reference/compatibility.md` state each breaking
      change with its operator action, and the commit that removes the commands states the removal in its
      subject.
- [ ] AC-09: The user guide, the operations page and the example show only the scan, report and pull request
      flow.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | A test in `tests/vh-adlc/docs-drift/` runs `scan` then `report` on the existing basic fixture and compares the candidate list with a copy recorded from the helper at `6f671969`, field by field for the fields both versions have |
| AC-02 | One case per removed command through `cli.ts`: exit code 2, usage text holding `scan` and `report`, and an empty run directory afterwards |
| AC-03 | A test that walks imports from `cli.ts` and lists every `.ts` file it does not reach, expecting only `build-zip.ts` and files the typecheck script names, and counts lines, expecting at most 3,000 |
| AC-04 | A test that searches the directory's sources. Must fail: a `Bun.spawn` or `spawnSync` whose command is `claude`, `codex`, `copilot` or comes from a role setting; a `gh` or HTTP call with a method other than `GET`; an import of a `journal` module. Must pass: the `git` reads and the scanner command that `scan` runs |
| AC-05 | Settings tests: one file per removed key, expecting the key's name in the message, and the basic example's file, expecting a successful read |
| AC-06 | A test over the skill and the reference. Must pass: the three steps of "What the skill does instead" in order. Must fail: any of the six removed command names as a command to run, the words "native role", "retained" or "recovery" as a step, and a reference to `docs-drift-review.md`. Plus `git ls-files` showing the removed reference is gone |
| AC-07 | `bun test tests/vh-adlc --parallel --timeout 60000` on the feature branch, and a test that fails when a file under `tests/vh-adlc/docs-drift/` imports a module that no longer exists or passes a removed command name to the CLI |
| AC-08 | Reading the two pages at the reviewed commit against the Breaking changes table, and `git log --format=%s` on the feature branch |
| AC-09 | Reading `docs/user-guides/workflows.md`, `docs/reference/operations.md` and `plugins/vh-adlc/examples/docs-drift/README.md` at the reviewed commit: no removed command, settings file or recovery step appears |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
