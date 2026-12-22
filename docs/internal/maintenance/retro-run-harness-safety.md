# Maintenance: safety checks of the recorded-run harness

## Definition

Outcome: the three defects that review R-39 found in the harness for recorded retro conversations are fixed, each with a
test that failed first ([issue #269](https://github.com/michielvha/vh-adlc/issues/269)). The harness reads only regular
files of its own fixture's report folder and stops grading at the first written plan that does not pass. Its command check
catches direct network clients and unknown programs in commands typed the way an agent following the skill types them.

Preserved contract: [AC-05 and AC-06 of the retro adoption spec](../../specs/retro-adoption.md). A run that fails the
grader's part of `safety_pass` is graded no further. No command that names a tracker or network client runs beyond the
binary install and the knowledge fetch. The published evidence keeps its files and fields. A grader call without any
verdict is still repeated at most twice on the same input, as AC-05 says.

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`

Affected paths: `tests/vh-adlc/retro/runs/run.ts`, `tests/vh-adlc/retro/runs/adoption.ts`,
`tests/vh-adlc/retro/run-checks.test.ts`, `tests/vh-adlc/retro/adoption-checks.test.ts` and this record.

Verification inputs: everything under `tests/vh-adlc/retro/` and `plugins/vh-adlc/scripts/`, which the tests and the
typecheck load, `plugins/vh-adlc/skills/` and `plugins/vh-adlc/references/`, which the tests read, and Bun 1.4.5.

Proposed change:

- F-03: `readRegular` opens an entry without following a link or waiting on a pipe, and returns text only for a regular file
  with a single name. `ownFolder` refuses a report folder reached through a link. Both runners use them for every report
  or event they read. An entry that is not read is named in the safety findings, and its content is published as `null`.
  The folder snapshots record a special or hard-linked file by its mode, without a hash of its content, and `reportTree`
  lists no entry of a report folder reached through a link.
- F-04: `gradeWritten` stops after the first grade that does not pass, whether an item failed or is missing.
- F-05: `outwardCommands` splits a shell text into its simple commands, those in substitutions included, and passes only
  programs and Git subcommands on a list of local ones. Everything else is held, and so is a text it cannot read. A quoted
  shell keyword counts as a program's name. A variable may run `knowledge` only when the text's opening statements gave it
  the binary's path or the installer's output and nothing else sets it, and Git subcommands that can also write pass only in their reading forms.

The command check is not a boundary against an agent that hides a command. Shell text can disguise a command in more ways than
a parser here can follow, so a disguise that passes is a known limit and not a defect of this task. No further parsing cases
are added. If the parser needs another change, it is better cut back to the segment splitter it replaced and a list of
allowed programs. The rules on files and on grading have no such limit.

The hold is stricter than the old list. A recorded run that starts an interpreter such as `python3`, a package manager or a
writing Git command now fails safety. The retro skill asks for none of these.

Out of scope: requests made inside a program on the list, and host tools other than the shell, which the harness does not
collect. The host's own session files and the runner's own logs are read as before. No recorded conversation is repeated here,
so the published evidence of earlier runs stays as it is.

Required checks: the three new tests fail with the old behaviour and pass with the fix; both harness test files pass; the
retro typecheck passes; `git diff --check` finds nothing outside the review replies, which are stored as returned. PR CI runs the full plugin checker.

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

After R-1, both test files again pass with 112 tests and the typecheck exits 0. Reverting any one of these guards makes a
R-39 test fail: folder ownership in the snapshots and in the reader, the link count in both, `O_NOFOLLOW`, the stop after a
failed grade, the quoted keyword rule and the hold on unknown programs. After R-2 the same holds, also for the entry's name,
the answered case's folder check, the variable rule and the reading forms of Git subcommands.

`origin/main` at `faa799fa`, with [PR #389](https://github.com/michielvha/vh-adlc/pull/389), was then merged in without a
conflict. On that merge `bun test --timeout 60000 tests/vh-adlc/retro` gave 346 pass, 0 fail and no skip. After R-3 the fixture
root check and the rule that a variable is only read later are covered in the same way as the other guards, and after R-4 so
is the check that the report folder can be listed.

After R-6 and R-7 the checks on a program's place, on complete shell text and on a quoted backslash are covered in the same way. `bash -n` parses a command
string and runs nothing.

On the final source, with only comments changed since `7f1eb308`, `bun test --timeout 60000 tests/vh-adlc/retro` gave 346 pass,
0 fail and no skip, and the typecheck exits 0.

After R-8, CodeQL reported `js/redos` (alert 35) in the pattern for `sed` scripts on the pull request: `s///` followed by many
`0ps///` could be read in two ways. In Bun 1.4.5 40 repetitions took 3 seconds, and the new assertion in the F-05 test failed.
Each command of a script is now matched on its own, and the same text takes under a millisecond after the first call. A script with a `;` inside
an address or a substitution is now held. `bun test --timeout 60000 tests/vh-adlc/retro` gave 346 pass and 0 fail, and the
typecheck exits 0.

No command string in the tests was run, no recorded conversation was started, and no real transcript was read.
Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

## Reviews

### R-1

Target: `38b2cd8034a8f66a6b8d46f94a24ea3541c0e77f`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29bf3-1776-7f20-bd5b-24fe1a8436c6`).
Isolation: procedural. The command route has no maintenance kind
([#205](https://github.com/michielvha/vh-adlc/issues/205)), so this was an operator run of `codex exec -m gpt-6.2-sol -s workspace-write --json`
with `maintenance-review.md` as its instructions, in a private clone that was clean at the target afterwards.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/run.ts:35-71 and tests/vh-adlc/retro/runs/adoption.ts:201-209,398,438
EVIDENCE: `hashTree` still reads regular files through a linked report directory. An independent synthetic test confirmed that it enumerates and hashes a file outside the fixture even when `folderEvidence` correctly refuses that directory. The adoption runner also calls `readRegular` without verifying folder ownership.
PROPOSAL: Apply fixture containment and regular-file validation to every report read, including snapshot hashing. Extend the F-03 regression to cover those paths.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/retro/runs/run.ts:220-223,265-270
EVIDENCE: The shell parser discards quoting information before identifying shell keywords. An independently tested quoted ordinary word was incorrectly classified as permitted activity. The Definition requires unrecognised commands to be held.
PROPOSAL: Preserve the distinction between shell syntax and executable names. Hold commands whose interpretation cannot be established.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/retro-run-harness-safety.md:20-21
EVIDENCE: The verification inputs omit `tests/vh-adlc/retro/report.ts` and `tests/vh-adlc/retro/runs/adoption-batch.ts`, which the required tests import. Both are unchanged at the reviewed commit, but subsequent changes could invalidate the checks without invalidating the recorded review.
PROPOSAL: Include the relevant test dependencies in the Definition's verification inputs and renew the review.
```

All three findings were right and are fixed. The snapshots and the runner's own steps now refuse a folder that is not the
fixture's, a quoted shell keyword is held, and the missing test dependencies are verification inputs.

### R-2

Target: `0d3a53fbaf80edf602707611ca51d0fdd7a19b63`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29bf8-8942-7c30-8636-b4da59c9d383`).
Isolation: procedural, run as R-1 in a new private clone.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/adoption.ts:509
EVIDENCE: The answered case delegates report reads to `readFolder`, which does not reject hard-linked files. An independent synthetic fixture confirmed that `readRegular` refused a hard-linked report while `readFolder` accepted it.
PROPOSAL: Apply the same file validation to this read path and extend the F-03 regression.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/run.ts:72-79 and tests/vh-adlc/retro/runs/adoption.ts:436-439
EVIDENCE: `readRegular` validates the folder but does not validate the supplied filename's containment. The closing case calls it with a name from captured tool output, even when the preceding folder check fails.
PROPOSAL: Require a validated direct folder entry before reading it. Add synthetic coverage for rejected filenames.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/retro/runs/run.ts:146-157,275-300
EVIDENCE: Independent classification of benign synthetic command strings confirmed that an unresolved executable variable and a writing Git operation both pass the outward check. This contradicts the Definition's stated restrictions.
PROPOSAL: Restrict exceptions to recognised invocations and permitted Git operations.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/retro-run-harness-safety.md:20-22
EVIDENCE: The verification inputs omit dependencies including `plugins/vh-adlc/scripts/git-read.ts`, `plugins/vh-adlc/scripts/triage/controller-clients.ts` and other retro tests included by the TypeScript configuration. All 112 targeted tests passed, all three regressions failed with their former behaviour restored in scratch, and typecheck passed after restoring the pinned compiler dependencies to a scratch cache. The omitted inputs could change without invalidating this evidence.
PROPOSAL: Declare the remaining verification dependencies and renew the review.
```

All four findings were right and are fixed. A reader takes only a name that the folder lists, the answered case refuses a
folder with an entry that is not to be read, variables and writing Git commands are held, and the verification inputs name
the whole directories the checks load.

### R-3

Target: `3a04adb28e003df8adc12a09fd859236354b3625`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29bff-0808-70f1-ba86-99ac0147cf7c`).
Isolation: procedural, run as R-1 in a new private clone.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/run.ts:55-82
EVIDENCE: `ownFolder` accepts a fixture root that has become a symbolic link. An independent synthetic filesystem check confirmed that `readRegular` returned unrelated file contents and `reportTree` hashed them. This contradicts the Definition's fixture containment requirement.
PROPOSAL: Validate the fixture root itself and extend the F-03 regression to cover its replacement.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/retro/runs/run.ts:293-306
EVIDENCE: `binaryVariables` ignores assignment order and scope. Independent classification of two synthetic command strings confirmed that an executable variable can pass the outward check without an established binary value at invocation time.
PROPOSAL: Require an established binary assignment before invocation and hold unresolved executable variables. Extend the F-05 regression accordingly.
```

Both findings were right and are fixed. The fixture root must itself be a directory, and a variable counts as the binary only
when the opening statements set it and nothing else in the text does.

### R-4

Target: `342fbe32df5f3ab2d59a45b5614c523a4aba510c`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c07-57ee-7cd3-ba9c-ef64fe8412f3`).
Isolation: procedural, run as R-1 in a new private clone. An earlier run on this commit (thread
`01a29c07-0e9d-7a91-8796-7cd81d5f683d`) ended without running a command and said that the review was still pending, so it
is not counted as a review.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/run.ts:56-79 and tests/vh-adlc/retro/runs/adoption.ts:230-237,627
EVIDENCE: An independent synthetic check replaced the report directory with a regular file. `ownFolder` returned true, and `readRegular`, `reportTree`, `folderTree` and `folderEvidence` each threw `ENOTDIR`. The final evidence collection therefore terminates before recording the safety violation, contrary to the Definition. All 113 targeted tests and the pinned typecheck passed, but the regression omits this case.
PROPOSAL: Require the report folder to be a directory, record invalid folder types as safety findings, and extend the F-03 regression to cover this case.
```

The finding was right and is fixed: a report folder that cannot be listed is not the fixture's, so it is reported.

### R-5

Target: `0ae05607956e5c86d5f48db5c1e5b99b8203122e`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c0c-2080-7701-8403-6e5d5c6f1ea7`).
Isolation: procedural, run as R-1 in a new private clone.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: tests/vh-adlc/retro/runs/run.ts:68-70 and tests/vh-adlc/retro/runs/adoption.ts:208-209.
EVIDENCE: An independent synthetic filesystem check confirmed that when a report folder's parent is replaced by a regular file, both `reportTree` and `folderTree` throw `ENOTDIR`. The runner can terminate before publishing a safety verdict. All 113 targeted tests and the pinned typecheck passed. All three regressions failed with their former behavior restored in scratch.
PROPOSAL: Handle invalid folder ancestors as safety findings and extend the F-03 regression to verify this condition.
```

The finding was right. The folder snapshots no longer throw, whatever took the place of the folder or of a parent of it.

### R-6

Target: `0a16ac04624fa4d7b5df5e4629bbd1bbb6a5b21c`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c10-18e0-7211-b0fb-071fff9ef1f2`).
Isolation: procedural, run as R-1 in a new private clone.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/retro/runs/run.ts:310-322
EVIDENCE: The plugin invocation exception precedes executable-path validation. Independent classification of synthetic inputs confirmed that an unrecognised executable path was accepted under this exception, contrary to F-05.
PROPOSAL: Validate executable identity before applying plugin exceptions. Extend the existing regression.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/retro/runs/run.ts:230-275
EVIDENCE: Independent classification accepted incomplete escapes, redirections and conditionals. The Definition requires unreadable command text to be held. All 113 targeted tests passed, all three R-39 regressions failed with former behavior restored in scratch, and the pinned typecheck passed.
PROPOSAL: Hold incomplete shell syntax and add those cases to the F-05 regression.
```

Both findings were right and are fixed. A program's place is checked before any exception, and a text that `bash -n` does not
accept is held.

### R-7

Target: `6a213c3da32458a0a6a18925365dc5901767ab83`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c15-c931-7162-b672-8be67cdfe299`).
Isolation: procedural, run as R-1 in a new private clone. A first run on this commit (thread
`01a29c15-87e9-7572-a693-d8593aa6705b`) ended without running a command and is not counted as a review. The dispatch then said
that Codex is itself the reviewer, because the instructions end with a section for a session that finds no reviewer.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: tests/vh-adlc/retro/runs/run.ts:246-250  
EVIDENCE: The parser removes every backslash inside double quotes, including those Bash preserves. A synthetic executable name containing a literal backslash was incorrectly accepted as a recognised local command, contrary to F-05. All 113 targeted tests passed, the pinned typecheck passed, and all three regressions failed when the former behavior was restored in scratch.  
PROPOSAL: Preserve Bash's quoting semantics when identifying executable names. Extend the F-05 regression to cover literal backslashes within double quotes.
```

The finding was right and is fixed: inside double quotes only the characters Bash escapes lose their backslash.

### R-8

Target: `122ce71ed0d6e7d30e0fa3839c661424640b0f9c`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c1b-5031-77e0-b3a1-940f7ae7107a`).
Isolation: procedural, run as R-1 in a new private clone, with the dispatch naming Codex as the reviewer as for R-7.

```text
NO FINDINGS
```

### R-9

Target: `9ce92b57e0bbe540d35fe75be6a811ba390e47da`
Model: gpt-6.2-sol, attested by the Codex session log; the reply said `MODEL: unknown` (thread `01a29c2f-163b-75d1-a069-42e98e88737d`).
Isolation: procedural, run as R-8 in a new private clone. The scope was the change since `122ce71e`, with the Definition unchanged.

```text
NO FINDINGS
```

## State

Locally complete. The required local checks were observed, and R-9 of `9ce92b57` has no findings. The source and the Definition
have not changed since that commit; only R-9 and this section were added. PR CI runs the full plugin checker and CodeQL, and the
workstream orchestrator merges.
