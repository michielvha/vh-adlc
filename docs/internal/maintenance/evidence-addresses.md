# Maintenance: remove personal addresses from recorded sessions

## Definition

Outcome: no tracked file under `docs/`, `tests/` or `tools/` holds a personal address, and a test fails when one gains an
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
3. The test reads every tracked file under `docs/`, `tests/` and `tools/`, gzipped ones included, and also finds an
   address whose @ is URL-encoded or a JSON escape. It allows reserved example domains, GitHub noreply addresses,
   `git@github.com`, the published contact of the release signing key, two remote URLs that a spec discusses and the
   secrets the fixtures plant. Six test files that plant other synthetic values are named with their number of
   findings. A failure names the file and line, never the value.
4. `collect.py`, which copies trial transcripts into the repository, replaces the account's address that the session
   context states. It stops before it writes a trial in which another address remains. The scenario runner replaces any
   address outside the allowlist in the summary it writes.

Known limits:

- Two gzipped state snapshots of a later review list the proof transcript's earlier Git blob. They record the
  repository at a past commit, so they stay as they are.
- Other scripts that keep session logs, such as `run-review.sh` of the macOS review boundary, write them to the
  directory the caller names, which can be inside the repository, and replace nothing. The test catches an address in
  what they add once it is tracked.
- The test unpacks gzip only. It fails when another archive format is committed.
- Token detection knows a short list of common shapes.

Required checks:

- `tests/vh-adlc/personal-data.test.ts` fails on the unedited files and passes after the change.
- Lint, `fresh` and the complete gate give the same results for the spec before and after its edit.
- The `checker` CI job on the pushed commit.

## Evidence

On the task base the scan reported twelve lines, two in each of the six transcripts, and the `collect.py` test failed.
When the test was widened, it reported three lines in the unedited versions of the two other files: one in the spec and
two in the macOS transcript. No message showed a value. After the change all tests passed, ten times in a row.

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

CI run [51272769911](https://github.com/michielvha/vh-adlc/actions/runs/51272769911) at
`1e2759cb736d9fed6c69a9fea13952e92393b4be` passed every job.

After R-1 each new rule was watched failing first: another user at github.com, a credential in a GitHub URL, the
URL-encoded and JSON-escaped forms, and both cases in which `collect.py` now stops. The wider scan failed on a
synthetic address planted in a tracked file under `tests/vh-adlc/replay/` and one under `tools/seo-evidence/`, which
the earlier selection did not read. All ten tests then passed, ten times in a row.

## Reviews

### R-1

Target: `1e2759cb736d9fed6c69a9fea13952e92393b4be`. Dispatched by the workstream orchestrator in a private clone that it
reports unchanged. The owner chose this reviewer.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural.
Reply SHA-256: `1cadef0a58c012056cfcfc6cf92f1a90c8c388418dcc6732d6ebfabffa7dba34`. The copy below differs from that reply
in two ways: the reviewer's home directory is written as `~`, and the synthetic addresses and URLs it probed with are
written as `<synthetic value>`, because the test would find them here.

```text
MODEL: unknown

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/personal-data.ts:3-4,11,17-25`, `docs/internal/maintenance/evidence-addresses.md:34-35`
EVIDENCE: `ALLOWED` contains `/@github\.com$/` to allow the user part of a GitHub remote URL, and `personalData` checks only the matched `ADDRESS` substring without surrounding URL context. Running `personalData("evidence/a.jsonl", ...)` via `bun -e` returned `[]` for `<synthetic value>`, for `<synthetic value>`, and for `<synthetic value>`. Across all 1,245 currently scanned files, the only non-`git` `@github.com` matches are the two URLs in `docs/specs/pr-visual-record.md:617-618`.
PROPOSAL: Restrict the GitHub allowlist to URL context without a password separator (such as `git@github.com:` or `https://<username>@github.com/` with a short non-token username), or allow only `git@github.com` plus the explicit examples in `docs/specs/pr-visual-record.md`. Add failing test cases in `tests/vh-adlc/personal-data.test.ts` for a bare `@github.com` email and a credential-bearing GitHub remote URL.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/evidence/review-convergence/trials/collect.py:29,42-47,65`
EVIDENCE: `collect.py` learns account addresses only from `ACCOUNT = re.compile(r"The user's email address is ([^\s@\"\\]+@[^\s@\"\\]+)\.(?=[\s\"\\])")` and redacts only strings extracted by that sentence. Running `python3 -I -B tests/vh-adlc/evidence/review-convergence/trials/collect.py` on a synthetic trial whose transcript used altered wording (`User email: ...`) and a `git log` author line (`Author: dev <...>`) exited `0` with empty stderr and left the synthetic address unredacted in both `t1/transcript/s.jsonl` and `t1/result.txt`. That fails open when Claude Code changes the sentence or when an address appears in tool output such as `git log` (the same way the address appeared in `tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/transcript.jsonl.gz:40-41`), contrary to `conventions/coding.md` ("Checks fail closed").
PROPOSAL: After running `ACCOUNT` and `RULES`, scan every file `collect.py` writes for any remaining non-allowlisted address (or parse each JSONL line and redact non-allowlisted addresses inside string values safely) and exit nonzero if one remains. Add a test in `tests/vh-adlc/personal-data.test.ts` covering changed context wording and a `git log` address.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/personal-data.ts:6,17-30`, `tests/vh-adlc/scenarios/run.ts:2939`
EVIDENCE: `ADDRESS` matches only a literal `@`. Probing `tests/vh-adlc/personal-data.ts` via `bun -e` returned `[]` from `personalData` for a URL-encoded query string (`https://api.service.dev/u?email=<synthetic value>`) and for a JSON unicode-escaped address (`{"email":"<synthetic value>"}`), and `redactAddresses` left the `%40` URL unchanged.
PROPOSAL: Detect and redact `%40` (case-insensitive) and `\u0040` address forms in `tests/vh-adlc/personal-data.ts` alongside literal `@`, and add test cases for both forms to `tests/vh-adlc/personal-data.test.ts`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/personal-data.test.ts:18,25`, `docs/internal/maintenance/evidence-addresses.md:44`
EVIDENCE: `tests/vh-adlc/personal-data.test.ts:18` scans only files matching `/^docs\/|(?:^|\/)(?:evidence|transcripts?)\/|\.jsonl(?:\.gz)?$/` (1,245 of 2,837 tracked files). Committed session outputs or proof files placed outside `docs/` in directories not literally named `evidence`, `transcript`, or `transcripts` (such as `tools/seo-evidence/`, `tests/vh-adlc/retro/runs/`, `tests/vh-adlc/replay/`, or non-`.jsonl` artifacts like `outcome.json`, `records.txt`, or `stderr.txt` in a `runs/` or `trials/` directory) are skipped, and compressed formats other than `.gz` (such as `.zip`) are read as raw bytes without decompression. In addition, `docs/internal/maintenance/evidence-addresses.md:44` states `"Other scripts that keep session logs write them outside the repository."` That is false for `tests/vh-adlc/evidence/macos-review-boundary/run-review.sh:3,59`, which copies the raw Codex `rollout-*-$thread.jsonl` to any caller-chosen `<output directory>/transcript.jsonl` without redaction or an outside-repository guard (and `docs/specs/macos-review-boundary.md:532` directs its output into `tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-<P>/`), as well as `tests/vh-adlc/blog/run.ts`, `tests/vh-adlc/retro/runs/run.ts`, `tests/vh-adlc/retro/runs/adoption.ts`, and `tests/vh-adlc/evidence/macos-review-boundary/recorded-run/run.sh`.
PROPOSAL: Widen `tests/vh-adlc/personal-data.test.ts` to scan all tracked files under `docs/`, `tests/`, and `tools/` (excluding only explicit test fixture files that intentionally plant synthetic values) and decompress `.zip` entries if present. Update `docs/internal/maintenance/evidence-addresses.md:44` to reflect that `run-review.sh` and the other output-directory runners do not force output outside the repository or redact transcripts.

CHECKS RUN

- `git rev-parse HEAD && git status --short && git diff --stat f6b26cd2f3b987a5ba83e2d7062f730954416691 1e2759cb736d9fed6c69a9fea13952e92393b4be`
  Observed: HEAD is `1e2759cb736d9fed6c69a9fea13952e92393b4be`, working tree is clean, 16 files changed matching every path in `docs/internal/maintenance/evidence-addresses.md:15-24`, zero files under `plugins/` changed, `refs/review/main` is `f6b26cd2f3b987a5ba83e2d7062f730954416691`, and `748dbb08^` is `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`.

- `PATH="/Library/Developer/CommandLineTools/usr/bin:$PATH" bun test tests/vh-adlc/personal-data.test.ts` (and 10 consecutive runs, plus `bun test tests/vh-adlc/review-convergence.test.ts tests/vh-adlc/personal-data.test.ts`)
  Observed: 4 pass, 0 fail (13 assertions) in 1.12s; 10/10 consecutive runs passed; combined with `review-convergence.test.ts`, 14 pass, 0 fail (32 assertions) in 0.78s. (Note: running with macOS's `/usr/bin/git` xcrun shim inside the sandbox failed the default 5s timeout due to `xcrun_db` errors and passed in 7.03s with `--timeout 60000`.)

- `python3 -I -B ~/.local/share/vh-adlc/runs/tmp-email-1e2759cb/verify_all.py` and follow-up Python inspection against `f6b26cd2f3b987a5ba83e2d7062f730954416691` and `1e2759cb736d9fed6c69a9fea13952e92393b4be`
  Observed:
  - In all 6 review-convergence transcripts, `before.replace(addr, "owner@example.invalid") == after` (3 occurrences across 2 lines per file; every line parses as JSON; line counts unchanged).
  - In `tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/transcript.jsonl.gz`, unpacked `before.replace(addr, "owner@example.invalid") == after` (2 occurrences on lines 40 and 41; every line parses as JSON; line count unchanged).
  - In `docs/specs/personal-development-loop.spec.md`, only line 1176 changed, replacing 1 occurrence with `owner@example.invalid`.
  - In `tests/vh-adlc/evidence/review-convergence/trials/runs/manifest.json`, all 15 trials' `sha256` match disk at HEAD and base files at base, all `raw_sha256` and all other fields are unchanged, and only the 6 edited transcripts' `sha256` changed.
  - All 6 digests in `tests/vh-adlc/evidence/macos-review-boundary/implementation-proof-492cb991/transcript-redaction.md` (compressed SHA-256 before/after, unpacked SHA-256 before/after, Git blob SHA-1 before/after) match computed values.
  - Across all 2,837 tracked files at HEAD (including raw bytes, `.gz`, `.tar.gz` members of `legacy-json-runtime.tar.gz`, PNG chunks of `docs/assets/vhco.png` which contains only `IHDR`/`IDAT`/`IEND`, and URL/HTML/JSON/Base64/hex/UTF-16/obfuscated variants), zero occurrences of either removed address remain.
  - No tracked file outside `transcript-redaction.md` contains the old SHA-256, SHA-1, or MD5 of the macOS transcript (compressed or unpacked); its old Git blob (`275cb3908a1f955ec9b357e53f2a8d1cc1fbe26c`) appears only on line 1103 of `tests/vh-adlc/evidence/macos-review-boundary/implementation-review-bc2af4d5/state-before.txt.gz` and `state-after.txt.gz`, which are `git ls-files --stage -v` snapshots of commit `bc2af4d5106d3b1868e7cbea11d14f53ae761e34`. Leaving those historical snapshots unchanged is appropriate and accurately stated in `docs/internal/maintenance/evidence-addresses.md:42-43,62-63` and `transcript-redaction.md:12-13`.

- Scratch clone of `f6b26cd2f3b987a5ba83e2d7062f730954416691` in `~/.local/share/vh-adlc/runs/tmp-email-1e2759cb/base-clone` with `tests/vh-adlc/personal-data.ts` and `personal-data.test.ts` copied in: `bun test tests/vh-adlc/personal-data.test.ts`
  Observed: exited `1` (2 pass, 2 fail): reported all 15 unedited lines (1 in the spec, 2 in the macOS transcript, 12 across the 6 review-convergence transcripts) without printing any address value, and failed the `collect.py` test.

- Built `vh-adlc` from `./cmd/vh-adlc` into `~/.local/share/vh-adlc/runs/tmp-email-1e2759cb/vh-adlc` and ran `lint`, `fresh`, and `gate complete` with `--plugin-pin 6be2e0614b4d69c778986319dc45a211855e3800 --offline` on `docs/specs/personal-development-loop.spec.md`, `docs/specs/macos-review-boundary.md`, and `docs/specs/spec-review-convergence.md` at `f6b26cd2` (base), `13d91a49` (before item 2), and `1e2759cb` (HEAD)
  Observed: all 9 results match before and after item 2 (`lint` passes, `fresh` answered, `gate complete` fails on the same conditions). Eight of nine JSON reports are byte-identical between `13d91a49` and `1e2759cb`; `fresh` on `docs/specs/personal-development-loop.spec.md` differs only by one added `covered-changed` finding for the new `transcript-redaction.md`, with zero change from the spec edit itself.

- Edge-case probes via `bun -e` on `tests/vh-adlc/personal-data.ts` and `python3 -I -B` on `tests/vh-adlc/evidence/review-convergence/trials/collect.py`, plus `grep` for all callers of `redactAddresses`
  Observed: reproduced F-01, F-02, and F-03. Confirmed `redactAddresses` has only one production caller (`tests/vh-adlc/scenarios/run.ts:2939`), which writes a Markdown summary (`tests/vh-adlc/evidence/claude-code/<id>.md`), not machine-parsed JSON; it does not break JSON parsing or interfere with `scanSecrets` (`SECRET_CANARIES` and token variables contain no `@`).

- What could not be checked:
  - GitHub Actions CI run `51272769911` for `1e2759cb736d9fed6c69a9fea13952e92393b4be` (no network access in this review environment).
  - The full `bun test tests/vh-adlc --parallel --timeout 60000` suite (requires network access to GitHub per `AGENTS.md`).
```

Disposition. The orchestrator set the scope of each answer.

- F-01: valid. Only `git@github.com` and the two explicit URLs are allowed.
- F-02: valid. `collect.py` stops when an address outside the allowlist remains. It does not try to redact more.
- F-03: valid. Both forms are found, and the scenario runner's redaction covers them too.
- F-04: valid. The scan covers `docs/`, `tests/` and `tools/`, and the sentence about the other scripts is corrected.
  They are unchanged. No zip file is tracked, so there is no zip support.

## State

Active: R-1 is answered. The orchestrator compares the new diff with its four findings instead of a second review.
The required checks on the final commit are the remaining step.
