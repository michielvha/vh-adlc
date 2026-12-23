---
issue: https://github.com/michielvha/vh-adlc/issues/442
---

# Maintenance: no automatic Git maintenance in the docs-drift trial fixture

## Definition

Outcome: building, revising and pushing the docs-drift trial fixture starts no automatic Git maintenance, so nothing
changes under its `.git` while a test walks or copies it. The workstream orchestrator assigned the change on 2026-12-23.

Preserved contract: test code only. `inspectFixture` in `trial-context.ts` still refuses a fixture in which a file
vanishes. No product file and no plugin version changes.

Task base: `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`

Affected paths:

- `tests/vh-adlc/docs-drift/repository-fixture.ts`: the shared `git` helper passes `-c maintenance.auto=false`
- `tests/vh-adlc/docs-drift/trial-fixture.ts`: the two repositories that receive pushes set it in their configuration
- `tests/vh-adlc/docs-drift/trial-fixture.test.ts` (new) and this record

Verification inputs: the affected paths, and the other `trial-*` test files beside them.

Required checks: the new test passes, and fails when either half of the fix is missing; the `trial-*` tests and PR CI pass.

## Evidence

- The failure: CI run 51243017952 at `d9a4d7d8044ac9eff5b922de98868af1ab13d5a8`, `ENOENT` from `lstat` on
  `<fixture>/source/.git/objects/maintenance.lock`.
- The cause, on the task base: a loop that creates and removes that file gave the same error in 3 of 40 loads. Without the
  loop, 150 rounds of commit and load did not fail on macOS, so the race itself was not seen there.
- Which commands start maintenance, by `GIT_TRACE` on Git 2.54.0 (macOS) and 2.56.0 (Fedora): `commit`, `fetch`, and a
  `push` in the receiving repository. `gc.auto=0` is not enough: on 2.54.0 `commit` and `fetch` still start it.
  `maintenance.auto=false` stops it on both. For a push only the receiver's own configuration counts.
- The new test reads such a trace of the fixture. With the fix no maintenance starts. Without it the trace has 30 lines that
  name it, with only the helper 12, and with only the receivers 18; the test fails in all three.
- MACRESULT
- LINUXRESULT
- Other fixtures: `original-closure-fixture.ts` copies this fixture with its `.git`, so the same fix covers it. No other test
  or fixture was found that walks or copies a repository's `.git` after a commit or push.

## Reviews

None yet.

## State

Review pending.
