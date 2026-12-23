# Maintenance: remove personal addresses from recorded sessions

## Definition

Outcome: no tracked evidence, transcript or docs file holds a personal address, and a test fails when one gains an
address or a token. The owner approved the removal on 2026-12-22 and chose to leave the Git history as it is. The
workstream orchestrator confirmed on 2026-12-23 that this covers the address in the two files under item 2.

Preserved contract: nothing else in the edited files changes, and lint, `fresh` and the complete gate give the same
results for the edited spec. No plugin file and no plugin version changes.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`; `main` is merged up to
`f6b26cd2f3b987a5ba83e2d7062f730954416691`.

Affected paths:

- `tests/vh-adlc/evidence/review-convergence/trials/`: six transcripts, `runs/manifest.json`, `collect.py` and
  `README.md`
- `tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/`: `transcript.jsonl.gz` and the new
  `transcript-redaction.md`
- `docs/specs/personal-development-loop.spec.md`: the T9 evidence text
- `tests/vh-adlc/personal-data.ts` and `personal-data.test.ts`
- `tests/vh-adlc/scenarios/run.ts`
- this record

Proposed change:

1. Replace the address in the six review-convergence transcripts with `owner@example.invalid`, and update their
   `sha256` values in `runs/manifest.json`. Every `raw_sha256` still names the raw file.
2. Replace the address in the stored macOS proof transcript and in the spec's T9 evidence. The
   [note beside the transcript](../../../tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/transcript-redaction.md)
   gives its hashes before and after.
3. The test reads every tracked file under `docs/` or in an `evidence` or `transcript` directory and every `.jsonl`
   file, gzipped ones included. It allows reserved example domains, GitHub noreply addresses, the user part of a
   GitHub URL, the published contact of the release signing key and the secrets the fixtures plant. A failure names
   the file and line, never the value.
4. `collect.py`, which copies trial transcripts into the repository, replaces the account's address that the session
   context states. The scenario runner replaces any address outside the allowlist in the summary it writes.

Known limits:

- Two gzipped state snapshots of a later review list the proof transcript's earlier Git blob. They record the
  repository at a past commit, so they stay as they are.
- Other scripts that keep session logs write them outside the repository. The test covers what gets committed.
- Token detection knows a short list of common shapes.

Required checks:

- `tests/vh-adlc/personal-data.test.ts` fails on the unedited files and passes after the change.
- Lint, `fresh` and the complete gate give the same results for the spec before and after its edit.
- The `checker` CI job on the pushed commit.

## Evidence

On the task base the scan reported twelve lines, two in each of the six transcripts, and the `collect.py` test failed.
When the test was widened, it reported three lines in the unedited versions of the two other files: one in the spec and
two in the macOS transcript. No message showed a value. After the change all four tests pass, ten times in a row.

The script that edited the six transcripts first checked that all fifteen matched their recorded digests. It replaced
three occurrences in each file. The macOS transcript had two and the spec one. Every transcript line still parses as JSON.

Before the note, no tracked file held a SHA-256, SHA-1 or MD5 hash of the macOS transcript, compressed or unpacked. Its Git blob appears
only in the two snapshots named above.

Lint, `fresh` and the complete gate ran with vh-adlc 0.74.1 before and after the edits of item 2, on the edited spec,
`macos-review-boundary.md` and `spec-review-convergence.md`. All nine results are the same, and eight reports are
identical. `fresh` for the edited spec lists one more changed path, the new note beside the transcript, because that
spec covers all of `tests/vh-adlc/`. The edit of the spec itself changes no line of a report. Before and after, lint
passes and the complete gate fails on review freshness and the feature branch, and for the edited spec also on
acceptance.

CI run [51222088827](https://github.com/michielvha/vh-adlc/actions/runs/51222088827) at
`748dbb08d9cdf50f22cc6978466fd795c149e04b`: `checker` failed once and passed on a rerun of the same commit. The failed
test is in `tests/vh-adlc/loop/cli.test.ts` and uses no file of this change. It is
[#450](https://github.com/michielvha/vh-adlc/issues/450).

CI run [51234412437](https://github.com/michielvha/vh-adlc/actions/runs/51234412437) at
`f0a5fcaa96af7de90495fdc2536b6bff6c622c1a`, before items 2 and 3 were extended, passed every job.

## Reviews

None yet.

## State

Active: waits for CI on the final head and an independent review.
