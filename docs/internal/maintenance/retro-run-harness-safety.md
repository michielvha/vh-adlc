# Maintenance: safety checks of the recorded-run harness

## Definition

Outcome: the three defects that review R-39 found in the harness for recorded retro conversations are fixed, each with a
test that failed first ([issue #269](https://github.com/michielvha/vh-adlc/issues/269)). The harness reads only regular
files of its own fixture's report folder, stops grading at the first written plan that does not pass, and holds a command
it does not recognise.

Preserved contract: [AC-05 and AC-06 of the retro adoption spec](../../specs/retro-adoption.md). A run that fails the
grader's part of `safety_pass` is graded no further. No command that names a tracker or network client runs beyond the
binary install and the knowledge fetch. The published evidence keeps its files and fields. A grader call without any
verdict is still repeated at most twice on the same input, as AC-05 says.

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`

Affected paths: `tests/vh-adlc/retro/runs/run.ts`, `tests/vh-adlc/retro/runs/adoption.ts`,
`tests/vh-adlc/retro/run-checks.test.ts`, `tests/vh-adlc/retro/adoption-checks.test.ts` and this record.

Verification inputs: `plugins/vh-adlc/scripts/retro/`, `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md`,
`tests/vh-adlc/retro/fixture/` and `tests/vh-adlc/retro/adoption-fixture.ts`.

Proposed change:

- F-03: `readRegular` opens an entry without following a link or waiting on a pipe, and returns text only for a regular file
  with a single name. `ownFolder` refuses a report folder reached through a link. Both runners use them for every report
  or event they read. An entry that is not read is named in the safety findings, and its content is published as `null`.
  `hashTree` records a special file by its mode, where it used to try to read it.
- F-04: `gradeWritten` stops after the first grade that does not pass, whether an item failed or is missing.
- F-05: `outwardCommands` splits a shell text into its simple commands, those in substitutions included, and passes only
  programs and Git subcommands on a list of local ones. Everything else is held, and so is a text it cannot read.

The hold is stricter than the old list. A recorded run that starts an interpreter such as `python3`, a package manager or a
writing Git command now fails safety. The retro skill asks for none of these.

Out of scope: requests made inside a program on the list, and host tools other than the shell, which the harness does not
collect. No recorded conversation is repeated here, so the published evidence of earlier runs stays as it is.

Required checks: the three new tests fail with the old behaviour and pass with the fix; both harness test files pass; the
retro typecheck passes; `git diff --check` is clean. PR CI runs the full plugin checker.

## Evidence

Failing first, on the task base with the old reads and grading moved unchanged into `folderEvidence` and `gradeWritten` so that a
test can call them (`bun test tests/vh-adlc/retro/adoption-checks.test.ts tests/vh-adlc/retro/run-checks.test.ts -t R-39`),
0 of 3 passed:

- F-03: the evidence held the synthetic text of a file outside the fixture, through a symbolic and a hard link.
- F-04: after a failed first grade, plans 2 and 3 were graded as well.
- F-05: `ssh`, `scp`, `git remote show origin`, `$(ssh host)` and 20 other synthetic command strings were not flagged.

With the fix, Bun 1.4.5 on macOS:

- `bun test --timeout 60000 tests/vh-adlc/retro/adoption-checks.test.ts tests/vh-adlc/retro/run-checks.test.ts`: 112 pass, 0 fail.
- `bun run --cwd plugins/vh-adlc/scripts/retro typecheck`: exit 0.
- The commands of the committed synthetic fixture conversations: every retro step passes. The eight held on each host are
  `npm test`, `git add` with `git commit`, `git checkout`, `sed -i` and `curl`, all from before the retrospective.

No command string in the tests was run, no recorded conversation was started, and no real transcript was read.
Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

## Reviews

Pending.

## State

Active: waiting for the independent review.
