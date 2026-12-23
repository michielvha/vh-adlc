# Maintenance: remove an email address from recorded sessions

## Definition

Outcome: the six review-convergence transcripts that held an email address hold `owner@example.invalid` instead, and
a test fails when tracked evidence gains an address or a token. The owner approved the removal on 2026-12-22 and
chose to leave the Git history as it is.

Preserved contract: nothing else in the transcripts changes. `runs/manifest.json` keeps every `raw_sha256` and gets
the new `sha256` of the six files. No plugin file and no plugin version changes.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`.

Affected paths:

- `tests/vh-adlc/evidence/review-convergence/trials/`: the six transcripts, `runs/manifest.json`, `collect.py` and
  `README.md`
- `tests/vh-adlc/personal-data.ts` and `personal-data.test.ts`
- `tests/vh-adlc/scenarios/run.ts`
- this record

Proposed change:

1. Replace the address, and update the six digests.
2. The test reads every tracked file in an `evidence` or `transcript` directory and every `.jsonl` file, gzipped ones
   included. It allows reserved example domains, GitHub noreply addresses and `git@github.com`. A failure names the
   file and line, never the value.
3. `collect.py`, which copies trial transcripts into the repository, replaces the account's address that the session
   context states. The scenario runner replaces any address outside the allowlist in the summary it writes.

Known limits:

- The test skips one gzipped transcript of the macOS review boundary. It holds the author address of a public commit,
  in recorded `git log` output, which is outside this approval.
- Other scripts that keep session logs write them outside the repository. The test covers what gets committed.
- Token detection knows a short list of common shapes.

Required checks:

- `tests/vh-adlc/personal-data.test.ts` fails on the unchanged transcripts and `collect.py`, and passes after the change.
- The `checker` CI job on the pushed commit.

## Evidence

On the task base with only the test and its module added, the scan reported twelve lines, two in each of the six
transcripts, without a value, and the `collect.py` test failed. After the change all four tests pass, ten times in a row.

The script that made the replacement first checked that each of the fifteen transcripts matched its recorded digest. It
replaced three occurrences in each of the six files, and every line still parses as JSON.

CI run [51222088827](https://github.com/michielvha/vh-adlc/actions/runs/51222088827) at
`748dbb08d9cdf50f22cc6978466fd795c149e04b`, before `main` was merged in: `checker` failed once and passed on a rerun of
the same commit. The failed test is "a docs revision whose AGENTS.md routes through README.md…" in
`tests/vh-adlc/loop/cli.test.ts`. It took 35 seconds and found no cached page. It uses no file of this change, and its
cause is not established. The new tests passed on Linux and macOS in the first attempt.

## Reviews

None yet.

## State

Active: waits for CI and an independent review.
