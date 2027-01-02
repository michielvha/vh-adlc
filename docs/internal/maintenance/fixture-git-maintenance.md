---
issue: https://github.com/michielvha/vh-adlc/issues/442
---

# Maintenance: no automatic Git maintenance in the docs-drift fixtures

## Definition

Outcome: building and revising the docs-drift trial fixture and the closure fixture, and pushing to their origins, starts no
automatic Git maintenance, so nothing changes under their `.git` while a test walks or copies them. The workstream orchestrator assigned the change on 2026-12-23.

Preserved contract: test code only. `inspectFixture` in `trial-context.ts` still refuses a fixture in which a file
vanishes. No product file and no plugin version changes.

Task base: `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`

Affected paths:

- `tests/vh-adlc/docs-drift/repository-fixture.ts`: the shared `git` helper passes `-c maintenance.auto=false` and
  `-c core.fsmonitor=false`
- `trial-fixture.ts`, `preflight-fixture.ts`, `publication-fixture.ts` and `original-closure-fixture.ts` beside it: the
  repositories that receive pushes, or whose commits don't use that helper, set `maintenance.auto` in their configuration
- `tests/vh-adlc/docs-drift/fixture-maintenance.test.ts` (new) and this record

Verification inputs: the affected paths, and the other test files in `tests/vh-adlc/docs-drift`.

Required checks: the new tests pass, and fail when any part of the fix is missing; the `trial-*` tests and PR CI pass.

## Evidence

- The failure: CI run 51243017952 at `d9a4d7d8044ac9eff5b922de98868af1ab13d5a8`, `ENOENT` from `lstat` on
  `<fixture>/source/.git/objects/maintenance.lock`.
- The cause, on the task base: a loop that creates and removes that file gave the same error in 3 of 40 loads. Without the
  loop, 150 rounds of commit and load did not fail on macOS, so the race itself was not seen there.
- Which commands start maintenance, by `GIT_TRACE` on Git 2.54.0 (macOS) and 2.56.0 (Fedora): `commit`, `fetch`, and a
  `push` in the receiving repository. `gc.auto=0` is not enough: on 2.54.0 `commit` and `fetch` still start it.
  `maintenance.auto=false` stops it on both. For a push only the receiver's own configuration counts.
- The new tests put a `git` on `PATH` that writes such a trace and reads none of the host's configuration, so commands that
  build their own environment are seen too. Each of the six settings was removed in turn, on macOS with a user
  configuration that turns maintenance off: every time exactly one of the two tests failed. With all six both pass.
- The trial fixture on Fedora with Bun 1.4.3 and Git 2.56.0, at `9a4d164a21c40a7fe56a6e7142f78d914cb282a4`:
  `trial-publication`, `trial-entry`, `trial-output` and `trial-closure` gave 106 pass, 0 fail.
- PR CI: run 51256906982 passed in every job at `e92869f12ae308fa9cfcfe52ba03551d81eb6419`, with 5365 pass, 38 skip and
  0 fail in the Linux suite. That covers the trial fixture's part, and the four `trial-*` files with it. The run on the head
  that holds this text comes after it and covers the rest.

## Known limits

- A fixture that creates another repository needs the setting there too. The tests cover the trial and closure fixtures only.
- The review route and local test clones covered by [issue 445](https://github.com/michielvha/vh-adlc/issues/445)
  use Git transport to avoid copying maintenance files. For partial sources, the review route copies the available
  objects and retries once if the copy fails.

## Reviews

### R-1

Target: `e92869f12ae308fa9cfcfe52ba03551d81eb6419`, run by the workstream orchestrator.
Model: `gemini-4-neon-high`, named by the event log; the reply itself says `unknown`.
Isolation: procedural. A private clone, left unchanged; 55 commands, on macOS.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/fixture-git-maintenance.md:25,41-42
EVIDENCE: The Definition at line 25 requires "the `trial-*` tests and PR CI pass." Evidence at lines 41-42 states that `trial-publication`, `trial-entry`, `trial-output`, and `trial-closure` were not run locally to the end and records no completed PR CI result for `e92869f12ae308fa9cfcfe52ba03551d81eb6419`. In this offline review, `trial-output.test.ts` and `trial-closure.test.ts` passed, while `trial-entry.test.ts` and `trial-publication.test.ts` had not finished after 3 minutes and PR CI run `51256906982` could not be inspected without network access.
PROPOSAL: Record completed passing evidence for all four `trial-*` test files and PR CI for the final reviewed commit before marking the task locally complete.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/docs-drift/trial-fixture.test.ts:12-26
EVIDENCE: Line 14 claims a separate process ensures every Git command inherits `GIT_TRACE`, but `syntheticTrialFixture` calls `computeComponentIdentity` (`trial-fixture.ts:54`) and `createOwnedObjectStore` (`trial-fixture.ts:71-72` -> `plugins/vh-adlc/scripts/docs-drift/snapshot.ts:362-364`) via `readGit` (`plugins/vh-adlc/scripts/docs-drift/git.ts:8-23`), whose `ordinaryGitEnvironment` strips `GIT_TRACE`. Running the test script with `GIT_TRACE` logged 194 lines and omitted `createOwnedObjectStore`'s `init` and `fetch`; wrapping `git` on `PATH` to re-export `GIT_TRACE` logged 262 lines, adding 68 previously unseen lines including `built-in: git fetch --no-tags --no-write-fetch-head --no-recurse-submodules --no-auto-maintenance`. Line 20 also passes `{ ...process.env, GIT_TRACE: trace }` without `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1`; with a global config setting `[maintenance] auto = false`, running `git commit` and `git push` without either half of the fix produced 0 matching maintenance lines (`[]`), so the test passes on an unfixed tree on hosts with that setting. Line 17 also omits `options.seed`, leaving the `git(..., "fetch", ...)` branches at `trial-fixture.ts:25-29` and `46` untraced.
PROPOSAL: Set `GIT_CONFIG_GLOBAL: "/dev/null"` and `GIT_CONFIG_NOSYSTEM: "1"` (and clear `GIT_CONFIG_PARAMETERS` and `GIT_CONFIG_COUNT`) in `trial-fixture.test.ts`, and trace through a temporary `git` wrapper on `PATH` so `readGit` calls are also observed. Exercise an `options.seed` fixture too if the guard is meant to cover its `fetch` paths.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/docs-drift/repository-fixture.ts:11-15
EVIDENCE: The shared `git` helper passes `-c maintenance.auto=false`, but inherits host Git configuration without `-c core.fsmonitor=false` or `GIT_CONFIG_GLOBAL=/dev/null` (unlike `plugins/vh-adlc/scripts/git-read.ts:64` and `plugins/vh-adlc/scripts/docs-drift/git.ts:12`). Running `syntheticTrialFixture` with `GIT_CONFIG_GLOBAL` containing `[core] fsmonitor = true` produced 10 detached background launches in `GIT_TRACE` (`run_command: git fsmonitor--daemon start` and `run_command: git fsmonitor--daemon run --detach --ipc-threads=8`). Where the daemon binds `.git/fsmonitor--daemon.ipc`, `inspectFixture` at `plugins/vh-adlc/scripts/docs-drift/trial-context.ts:45` rejects non-regular files (`!item.isFile()`), and `trial-fixture.test.ts:25` does not match `fsmonitor--daemon`.
PROPOSAL: Pass `-c core.fsmonitor=false` (or isolate `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_NOSYSTEM=1`) in `repository-fixture.ts`'s `git` helper, and check in `trial-fixture.test.ts` that no `fsmonitor--daemon` starts.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/fixture-git-maintenance.md:43-44
EVIDENCE: Lines 43-44 state: "`original-closure-fixture.ts` copies this fixture with its `.git`, so the same fix covers it. No other test or fixture was found that walks or copies a repository's `.git` after a commit or push." In reality, `tests/vh-adlc/docs-drift/original-closure-fixture.ts` does not call `trial-fixture.ts`; it builds `closureRuntimeFixture` and clones `closure-origin`. Tracing `sharedOriginalClosureFixture` through a `git` `PATH` wrapper showed 4 commits via `readGit` (`preflight-fixture.ts:30,55,83,97` and `publication-fixture.ts:39`), none using `repository-fixture.ts`, each starting `git maintenance run --auto --no-quiet --detach` (12 matching trace lines) right before `original-closure-fixture.ts:65` copies those `.git` directories with `cpSync`. In addition, `original-closure-fixture.ts:15` leaves `maintenance.auto` unset in `closure-origin`, so pushing to it (as `closure-controller.test.ts` and `closure-controller-resume.test.ts` do through `native-service-fixture.ts:84`) logged `built-in: git maintenance run --auto --quiet --detach` right before the next test's `restoreTree` (`original-closure-fixture.ts:73-84`) walks `closure-origin/.git` with `readdirSync` and `lstatSync`. Separately, local `git clone` without `--no-local` (including `--no-hardlinks`) copies `.git/objects/` directly and failed 7 of 40 times with `No such file or directory` on a flickering `objects/maintenance.lock`; tests such as `tests/vh-adlc/loop/review-route.test.ts` (calling `plugins/vh-adlc/scripts/loop/review-route.ts:515`) and `tests/vh-adlc/ownership/entry.test.ts:65` (after `tests/vh-adlc/ownership/fixture.ts:55`) run local clones after commits or pushes without `maintenance.auto=false`.
PROPOSAL: Correct `docs/internal/maintenance/fixture-git-maintenance.md:43-44` so it states accurately that `original-closure-fixture.ts` and local-clone tests remain exposed, and track them separately unless the owner expands this task's scope.
```

- F-01: both runs are recorded under Evidence.
- F-02: applied, with the wrapper. `options.seed` is not exercised; its fetches go through the same helper.
- F-03: the flag is added, without a test of its own.
- F-04: the claim is corrected and the closure fixture is fixed. Local clones are [#445](https://github.com/michielvha/vh-adlc/issues/445).

The orchestrator compares the changes since that target with these four points instead of asking for a second round.

## State

Review complete at R-1, apart from the comparison above. PR CI on the final head decides.
