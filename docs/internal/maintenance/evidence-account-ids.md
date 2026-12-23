# Maintenance: remove account identifiers from recorded sessions

## Definition

Outcome: no tracked file under `docs/`, `tests/` or `tools/` names a real account, organization or user in an identifier
field of a recorded session, and a test fails when one does. The owner asked for this on 2026-12-23, after
[the removal of addresses](evidence-addresses.md). The workstream orchestrator confirmed on the same day that it includes
the Codex identifiers under item 2.

Preserved contract: nothing else in the edited transcripts changes, and every line still parses. No plugin file and no
plugin version changes. The Git history stays as it is.

Task base: `4cf1cd1a`.

Affected paths:

- `tests/vh-adlc/evidence/review-convergence/trials/`: fifteen transcripts, `runs/manifest.json`, `collect.py` and
  `README.md`
- `tests/vh-adlc/evidence/macos-review-boundary/`: `transcript.jsonl.gz` and `transcript-redaction.md` in
  `implementation-proof-492cb991/` and `implementation-review-bc2af4d5/`
- `tests/vh-adlc/personal-data.ts` and `personal-data.test.ts`
- this record

Proposed change:

1. Replace the account UUID and the organization UUID in the fifteen review-convergence transcripts with two different
   synthetic UUIDs, and update the `sha256` values in `runs/manifest.json`. Every `raw_sha256` stays.
2. Replace `creator_account_id` and `creator_user_id` in the two Codex transcripts of the macOS review boundary. The
   `transcript-redaction.md` beside each one gives its hashes before and after.
3. The test finds an identifier by the name of its JSON field: account, organization, org or user, followed by `id` or
   `uuid`. Only the four synthetic values pass. A failure names the file and line, never the value.
4. `collect.py` replaces the values of `accountUuid` and `organizationUuid` wherever they occur in a trial. It stops
   before it writes a trial in which another account identifier remains.

Known limits:

- An identifier in plain text, or in a field with another name, is not found.
- The test ignores numeric values.
- Session, message, request, turn and thread identifiers stay. They differ between sessions and name no account.
- Four gzipped state snapshots of the macOS review boundary list the earlier Git blobs of nine edited transcripts. They
  record the repository at a past commit, so they stay as they are.

Required checks:

- `tests/vh-adlc/personal-data.test.ts` fails on the unedited files and passes after the change.
- The `checker` CI job on the pushed commit.

## Evidence

A search of every tracked file, gzipped ones unpacked, found the account UUID 81 times and the organization UUID 96
times, all in the fifteen review-convergence transcripts, and each Codex identifier once in each of the two macOS
transcripts. A second search after the change found none of the four values.

On the unedited files the test reported 98 lines: 96 in the fifteen transcripts and one in each macOS transcript. With the
earlier `collect.py` its three new tests failed. After the change all twenty tests passed.

The editing script first checked that the fifteen transcripts matched their recorded digests. For all seventeen it
confirmed that replacing the synthetic values with the original ones gives the original file back.

## State

Active: independent review and CI on the pushed commit.
