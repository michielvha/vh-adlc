---
issue: https://github.com/michielvha/vh-adlc/issues/467
---

# Maintenance: clean-up of a client looks twice before it is confirmed

## Definition

Outcome: on Linux, one empty scan of `/proc` no longer confirms that every helper of a stopped client is gone. A helper that is
just starting another program shows an empty environment for some milliseconds, and its marker was missed.

Preserved contract: clean-up signals only processes that carry the client's marker, ends within its limits, and reports
`confirmed` only when it finds none. macOS and the boundaries that do not use the marker behave as before.

Task base: `0cc6904e58162c20ecaade44338fbeaa36435f78`.

Affected paths:

- `plugins/vh-adlc/scripts/triage/owned-process.ts`: an empty scan is repeated after 20 ms, before each signal and before the
  final answer
- `tests/vh-adlc/triage/owned-process.test.ts`: a helper whose first read is empty
- the three plugin manifests: version 0.61.2, and this record

Verification inputs: the callers of `runOwnedClient`.

Required checks: the new test fails with one scan and passes with two; CI passes on the exact head.

## Evidence

Commit: `7dd978e5`. Host: Linux. The merge of main, the version numbers, one assertion in the test and this record came after it.

- With one scan, clean-up returned `confirmed: true` and the helper never got `SIGTERM`. With two it is stopped. The test makes
  the first read return nothing, so it does not depend on timing; it passed ten times in a row.
- The three owned-process test files: 36 passed, 8 skipped (macOS only), none failed.

## Known limits

- A helper whose environment is empty during both scans is still missed, for example one that starts programs in a quick chain,
  or on a host so loaded that a start takes longer than 20 ms. Two scans make this rare; they do not exclude it.
- A clean run on this route takes at least 20 ms longer, for the second look. The total for many short processes was not measured.
- The race itself was not reproduced against the kernel.

## Reviews

| Commit | Reviewer | Result |
|---|---|---|
| `7dd978e5` | independent, of another model family than the author | no blocking and no should-fix finding; the note about an assertion is applied |

## State

Waiting for CI and the comparison by the orchestrating session.
