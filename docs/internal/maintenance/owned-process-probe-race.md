# Maintenance: the owned-process tests wait for a child's marker

## Definition

Outcome: The Linux checker no longer fails by chance with "child marker unavailable". This happened in
[run 51356579505](https://github.com/michielvha/vh-adlc/actions/runs/51356579505) on
[#463](https://github.com/michielvha/vh-adlc/pull/463), which touches neither the test nor the code it tests.

Preserved contract: Where the marker never appears, the required test still fails with the same reason. No product code
changes.

Task base: `ea1b12058f2a559bd32e1874b7e4d1ccdbc1deb6`.

Affected paths: `tests/vh-adlc/loop/owned-process.test.ts` and this record.

Verification inputs: `plugins/vh-adlc/scripts/triage/owned-process.ts`.

Proposed change: The probe `markerVisible` started a child and scanned `/proc` for its marker once. It now scans again
every 10 ms, for at most two seconds.

Required checks: The new test with a late child fails when the probe looks once and passes with the change. Without any
marker the required test fails with the same reason. CI passes on the exact head.

## Evidence

Hosts: macOS with Bun 1.4.5, and the `oven/bun:1.4.5` image on Linux arm64. Results are for the source in the commit
that adds this record.

- The cause, made to happen with the test's own probe in the container: in 48 of 3000 tries one scan right after the start
  missed the marker. In 46 of them the child's environment was still empty. It came within 9 ms every time.
- `waits for a child whose environment comes late` starts a shell that takes on the marker after 0.3 seconds. It fails
  with a probe that looks once and passes with the change.
- With a marker name that the scan does not know, the required test fails with "child marker unavailable", as in the run
  above.
- In the container 11 tests pass and one fails, because the image has no `bwrap`; that one fails on the task base too. On
  macOS 4 pass and 8 are skipped, as these tests need Linux.

## Reviews

Only a test helper changes, so no separate reviewer runs. The orchestrating session compares the difference.

## State

Waiting for CI and that comparison.
