# Maintenance: remove account identifiers from recorded sessions

## Definition

Outcome: no tracked file under `docs/`, `tests/` or `tools/` names a real account, organization or user in an identifier
field of a recorded session, and a test fails when one does. The owner asked for this on 2026-12-23, after
[the removal of addresses](evidence-addresses.md). The workstream orchestrator confirmed on the same day that it includes
the Codex identifiers under item 2.

Preserved contract: nothing else in the edited transcripts changes, and every line still parses. No plugin file and no
plugin version changes. The Git history stays as it is.

Task base: `4cf1cd1a`; `main` is merged up to `a5ca4264576747c2db1ff33c25016204d48afa69`.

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
   `uuid`, also when a JSON Unicode escape hides part of it. Only the four synthetic values pass. A failure names the file and line, never the value.
4. `collect.py` replaces the values of `accountUuid` and `organizationUuid` wherever they occur in a trial. It stops
   before it writes a trial in which another account identifier remains, in its files or its manifest entry.

Known limits:

- An identifier in plain text is not found, nor one under an unquoted or hyphenated key or another field name, such as
  a workspace.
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

CI run [51325976323](https://github.com/michielvha/vh-adlc/actions/runs/51325976323) at
`5faf72b51285cb7d7b31ae9172badb8f04c85bae` passed every job.

After R-1 the new tests were watched failing first: an identifier and an address in a trial's manifest entry, an
identifier behind a JSON escape in the test and in `collect.py`, and the two Codex values that `collect.py` refused. All
twenty-nine tests then passed.

The editing script first checked that the fifteen transcripts matched their recorded digests. For all seventeen it
confirmed that replacing the synthetic values with the original ones gives the original file back.

## Reviews

### R-1

Target: `5faf72b51285cb7d7b31ae9172badb8f04c85bae`. Dispatched by the workstream orchestrator through Copilot in a private
clone that it reports unchanged. The owner chose this reviewer.
Model: self-reported `gpt-6.2-sol`.
Isolation: procedural.
Reply SHA-256: `7e1ba2c41b2c9531846b562d802514e04f132d1049b3883f9ebeaa88657559e0`. The copy below is unchanged.

```text
MODEL: gpt-6.2-sol

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/evidence/review-convergence/trials/collect.py:83–114
EVIDENCE: A synthetic trial with an unredacted account identifier in its manifest metadata exited at the manifest check, but its result and transcript had already been written. The Definition says the collector stops before writing the affected trial.
PROPOSAL: Validate the trial’s manifest metadata before replacing or writing its output files. Add a regression test that verifies refusal leaves the affected trial untouched.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/personal-data.ts:9–11; tests/vh-adlc/evidence/review-convergence/trials/collect.py:36–42
EVIDENCE: Both scanners missed a synthetic, non-allowlisted user identifier whose string began with a valid JSON Unicode escape. The TypeScript scanner missed it in direct and nested JSON, and the collector wrote the nested case successfully. No such bypass was found in the tracked transcripts.
PROPOSAL: Decode JSON escapes in field names and values before comparing them. Test both direct and quoted JSON while keeping diagnostics limited to file and line.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/vh-adlc/personal-data.ts:13–16; tests/vh-adlc/evidence/review-convergence/trials/collect.py:37–42, 61–62
EVIDENCE: The TypeScript scanner accepted both documented Codex replacement values. The collector rejected each as a remaining identifier.
PROPOSAL: Make the two allowlists agree and add a parity test for all four replacement values.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/transcript-redaction.md:3–13; tests/vh-adlc/evidence/macos-review-boundary/implementation-review-bc2af4d5/transcript-redaction.md:3–11
EVIDENCE: All listed digests and Git blob references match. Both base gzip headers contain an original filename and a nonzero modification time; both replacement headers omit the filename and have a zero timestamp. Neither note records that change.
PROPOSAL: In each note, distinguish the byte-for-byte result for the decompressed transcript from the filename and timestamp dropped by recompression.

CHECKS RUN

- `cat`, `sed`, and `grep`: read the review procedure, pinned conventions, maintenance record, source, redaction notes, and checker definition.
- `git status --short --branch`, `git rev-parse`, `git diff --name-status`, and `git diff --check`: confirmed the requested detached commit and base, the declared change scope, no whitespace errors, and a clean checkout after review.
- `bun test tests/vh-adlc/personal-data.test.ts`: 20 passed on the review commit. With the base transcripts and collector restored in a scratch export, the same test file produced 16 passes and four expected failures, including 98 identifier diagnostics. The first export command used unsupported `git archive` options; the scratch export plus `git show` succeeded.
- `python3 -I -B` with `git show`, `git cat-file`, and `git ls-tree`: restoring the removed values reproduced all 17 decompressed base transcripts byte for byte. All 1,326 lines parsed at both revisions. Only `sha256` values changed in the manifest; all 15 digests matched their transcripts at both revisions. Both redaction notes’ hashes matched, including the earlier pre-address-redaction object.
- `python3 -I -B` tracked-file scans: examined 2,844 blobs, including seven unpacked gzip files. Found none of the four removed values in the literal or common alternate encodings checked. Found no additional account, organization, user, workspace, or installation identifier in the recorded fields inspected.
- `python3 -I -B` collector probes and `bun -e` scanner probes: a rejected transcript left an empty output directory; a rejected later trial left the earlier valid trial’s files; a manifest rejection left files from the affected trial. The probes also reproduced the escape and allowlist findings above.

Not checked: the required remote `checker` job, which was unavailable offline; the original off-repository files referenced by `raw_sha256`; or identifiers inside opaque encrypted content. No other test suite ran.
```

Disposition. The orchestrator set the scope of each answer.

- F-01: valid. `collect.py` checks a run's whole manifest before it writes any trial of that run.
- F-02: valid. The test and `collect.py` decode JSON Unicode escapes before they look for an identifier.
- F-03: valid. Both accept the same four values, and a test runs each value through both.
- F-04: valid. Each note says what the recompression dropped.

## State

Active: R-1 is answered. The orchestrator compares the new diff with its four findings instead of a second review.
The required checks on the final commit are the remaining step.
