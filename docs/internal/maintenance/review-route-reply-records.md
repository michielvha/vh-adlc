---
issue: https://github.com/michielvha/vh-adlc/issues/184
---

# Maintenance: leave a review reply without records pending

## Definition

Outcome: the command route returns `pending` for a reply whose records, after the `MODEL:` and `TARGET:`
lines, don't open with `FINDING:` or `CRITERION:` and aren't the single line `NO FINDINGS`
([issue #184](https://github.com/michielvha/vh-adlc/issues/184)). The issue proposed "open with `NO
FINDINGS`"; R-1 F-03 showed that this lets "NO FINDINGS because the command failed." through, so the
Definition follows the protocol's single line instead. The workstream orchestrator for
ledger #179 assigned it on 2026-12-08, folded into the #282 work. Under the Codex 0.174.0 launch stall of
#282, the route returned `ready` for a reply that had both header lines and then the prose "Review could
not start", and that prose would have been stored as review records.

Preserved contract: the [review protocol](../../../plugins/vh-adlc/references/review-protocol.md)
(Records section) says the reviewer returns complete finding records or the single `NO FINDINGS` for a
spec review, and one criterion record per criterion for an implementation review, after its `MODEL:`
line. The route's `pending` outcome stores nothing. This change enforces that documented shape at the
route instead of at the next `vh-adlc lint` (`review-records-malformed`). A well-formed reply is still
stored byte for byte. The `PAGE NOT CACHED` stop keeps its own reason. No command interface, stored
format, permission or boundary changes.

Task base: `906ff9b90663c1b95551d9c1810072167ab4217f`.

Affected paths:

- `plugins/vh-adlc/scripts/loop/review-route.ts` (`parseReply`)
- `tests/vh-adlc/loop/review-route.test.ts`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: 0.45.0 to 0.45.1, a
  patch for a `fix`
- this record

Verification inputs: those files, `tests/vh-adlc/loop/lenses.test.ts`, `tests/vh-adlc/loop/cli.test.ts`,
`tests/vh-adlc/loop/review-scope.test.ts` and `tests/vh-adlc/triage/owned-process.test.ts`, which drive
the route with stub replies or share its boundary.

Proposed change: `parseReply` reads the reply body the way the record checker (`SpecRecords` in
`internal/rules/rules.go`) does. Lines end at LF or CRLF, so a bare CR stays part of its line. A blank
line is one that Go's `strings.TrimSpace` empties, Unicode spaces included, and a record line is
compared without its trailing spaces and tabs. After the two header lines and the blank lines after
them, the body is records only if its first non-blank line starts with `FINDING:` or `CRITERION:`, or
its only non-blank line is `NO FINDINGS`. A body that isn't records is a cache stop if it has a `PAGE
NOT CACHED` line, and otherwise the error "the reply's records are neither FINDING: or CRITERION:
records nor a single NO FINDINGS line". Both decisions read that one body, so prose that opens with "NO
FINDINGS", or repeats the `TARGET:` line, keeps the cache-stop reason. A reply without both header lines
is still a cache stop when it has a stop line and the rest isn't records. Matching the checker means
a reply that was stored before isn't left pending (R-1 F-02, R-2 F-02). `runReviewRoute` already turns a
`parseReply` error into `pending` with that reason and the raw reply.

Required checks: `bun test tests/vh-adlc/loop/review-route.test.ts tests/vh-adlc/loop/lenses.test.ts
tests/vh-adlc/loop/cli.test.ts tests/vh-adlc/loop/review-scope.test.ts
tests/vh-adlc/triage/owned-process.test.ts --timeout 60000` passes on macOS outside any sandbox, with its
output kept beside this record. The full plugin checker runs in CI on the pushed commit.

Outside this task: #282 itself. On 2026-12-08 every Homebrew Codex 0.174.0 executable on the owner's Mac
stalled in `_dyld_start` at launch, with or without the route's boundary. The byte-identical copies under
`~/.codex/packages` launched, and through the unchanged route boundary Codex ran a tool call and finished
its turn in 11.5 s. #282 needs a host fix, not a profile change, so the boundary profile and
`.vh-adlc/loop.yaml` are unchanged. The review protocol's sentence on pending replies belongs to the
#270 session; extending it to this case goes through the orchestrator.

## Evidence

Observed 2026-12-08 on the owner's Mac (macOS 26.6.2, arm64, Bun 1.4.5).

Failing first, at the task base with the new tests only: `bun test tests/vh-adlc/loop/review-route.test.ts
-t "records|prose"` failed 2 tests. "prose instead of records after both header lines leaves the review
pending" returned `ready`. The `parseReply` table returned the prose as records.

With the first fix (`1007bfc2`): `review-route.test.ts` and `lenses.test.ts`, 84 pass, 0 fail.
`cli.test.ts`, `review-scope.test.ts` and `owned-process.test.ts`, 38 pass, 0 fail.

R-1 F-02 and F-03, failing first: before the second fix, `parseReply` returned "NO FINDINGS because the
command failed." and "NO FINDINGS" followed by a prose line as records, and refused a reply whose
separator line held a space and a tab, with LF and with CRLF.

At `2d7f07d5f1af8ce675477928eb6428779dc02688`, clean tree, outside any sandbox: the required checks plus
`tests/vh-adlc/check.test.ts` (manifest and version checks), 207 pass, 0 fail, 0 skipped, across 6
files in 67 s. Only this summary was kept for that run.

R-2 F-02 and F-03, failing first: before the third fix, `parseReply` refused a reply whose separator line
was a single U+00A0, returned `NO FINDINGS` followed by U+00A0 as records, and gave the generic records
error instead of the cache-stop reason for "NO FINDINGS because I could not read the conventions."
followed by `PAGE NOT CACHED: README.md`. A trailing line of U+3000 after `NO FINDINGS` was already
accepted and stays in the tests as a guard.

At `4fad29f5136bc10cd3a7fe70f7143b67a5cadc06`, clean tree, outside any sandbox, the same 6 files: 207
pass, 0 fail, 0 skipped, in 65 s. That output was kept at `f9cbce75` (R-3 read it) and replaced by the
run below.

R-3 F-01 and F-02, failing first: before the fourth fix, `parseReply` returned `NO FINDINGS` followed by a
bare CR at the end of the reply as records, and gave the generic records error instead of the cache-stop
reason for a body that repeats the `TARGET:` line before a stop line.

At `159cd47fef03fd02e156a94ea052ecbf21be03be`, clean tree, outside any sandbox, the same 6 files: 207
pass, 0 fail, 0 skipped, in 65 s. The output is kept as
[checks-159cd47f.txt](review-route-reply-records/checks-159cd47f.txt), with the command, commit and host,
and every test case is in [checks-159cd47f.junit.xml](review-route-reply-records/checks-159cd47f.junit.xml)
(the log's `--reporter-outfile` name, renamed). Only this record and those two files change after that
commit. The full plugin checker suite was not run locally; CI runs it on the pushed commit.

## Reviews

### R-1

Target: `5d6448de1f2c0cca79dcda3f79a34a1933501821`. Operator run in a fresh private clone on the owner's
Mac, `codex exec -m gpt-6.2-sol -s workspace-write`, which left the clone clean at that commit. The
Homebrew Codex binary stalled at launch (#282), so the run used the byte-identical Codex CLI 0.174.0
under `~/.codex/packages/app-server-daemon`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/review-route-reply-records.md:43, Required checks
EVIDENCE: `bun test tests/vh-adlc/loop/review-route.test.ts -t "reply bytes" --timeout 60000` passed all 3 tests at the target. In a scratch copy of the task base with the target test file, 2 passed and the new regression failed because the parser returned startup-error prose as records. `git diff --check 906ff9b9..HEAD` passed. I did not run the required five-file macOS suite because the command-route tests need a sandbox boundary that cannot nest here. I did not run the full plugin checker. The recorded unsandboxed results name `1007bfc2`, before the two declared manifest inputs changed.
PROPOSAL: Run the required five-file suite outside the sandbox on the exact candidate commit and retain its output before completing maintenance.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:272
EVIDENCE: A direct Bun comparison showed that `MODEL: m\nTARGET: abcdef1\n \t\nNO FINDINGS\n` returned records at the task base and a parse error at the target. The space-and-tab separator is a blank line under the existing record checker (`internal/rules/rules.go:295`). The new gate therefore leaves a previously valid reply pending.
PROPOSAL: Skip whitespace-only separator lines when locating the first record, preserve the returned bytes for valid replies, and add this case to the parser tests.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:275
EVIDENCE: A direct Bun probe showed that `NO FINDINGS because the command failed.\n` after both headers is returned as records. `runReviewRoute` can then return `ready` with that prose. The review protocol requires a single `NO FINDINGS` line, and the spec record checker rejects the prose.
PROPOSAL: Require the `NO FINDINGS` reply to contain a single nonblank line, with the existing trailing-whitespace tolerance. Add a regression for a failure sentence beginning with those words.
```

Applied in `2d7f07d5`: F-01 by running the required checks on that commit (Evidence); F-02 by skipping
separator lines of spaces and tabs; F-03 by requiring `NO FINDINGS` to be the only line, which also
changes the Definition's Outcome and Proposed change.

### R-2

Target: `673ccd6ecb40051973fdc883679272cc7322f7c8`. Operator run as for R-1, in a new private clone at
that commit, which it left clean.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/review-route-reply-records.md:75, Evidence
EVIDENCE: The record reports 207 passes at `2d7f07d5`, and Git confirms that only the record changed afterward. The supplied record contains a summary without retained runner output or a link to it, so R-1 F-01’s execution evidence is still missing. I ran `bun test tests/vh-adlc/loop/review-route.test.ts -t "reply bytes" --timeout 60000` at HEAD, with 3 passes. The same tests failed on startup prose in a scratch copy of the task base. `git diff --check 906ff9b9..HEAD` passed. I did not run the five-file macOS suite because Seatbelt cannot nest in this review sandbox. I did not run the full plugin checker.
PROPOSAL: Attach or link the retained unsandboxed output for `2d7f07d5`, with the command, commit and result. If the output is unavailable, rerun the required suite outside the sandbox and retain it.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:272–276
EVIDENCE: Direct Bun probes confirmed R-1’s space-and-tab separator repair for LF and CRLF and rejection of both tested `NO FINDINGS` prose variants. A nonbreaking space (`\u00a0`) alone on a separator line still makes a valid reply pending at HEAD, although the task base returned the records and the pinned Go checker accepted them. With the same character immediately after `NO FINDINGS`, HEAD returns records that the Go checker rejects. I verified both cases using `SpecRecords` with the pinned rules.
PROPOSAL: Match the pinned checker’s blank-line and trailing-space rules when classifying the reply. Preserve the bytes of accepted records and add both nonbreaking-space cases to the parser tests.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:248–254
EVIDENCE: A direct Bun probe with valid headers followed by `NO FINDINGS because I could not read the conventions.\nPAGE NOT CACHED: README.md\n` returned the generic malformed-records error. The initial prefix check suppresses the cache-stop scan even though the new gate rejects that body as a record. The Definition says the cache stop keeps its specific reason.
PROPOSAL: Use the same record classification when deciding whether to scan for a cache stop and whether to accept the body. Add this case alongside the existing test for a finding that quotes the marker.
```

Applied in `4fad29f5` and this record: F-01 by keeping the output of the required checks at `4fad29f5`
(Evidence); F-02 by reading blank lines and trailing whitespace as `internal/rules` does; F-03 by using
the same records test before the cache-stop scan.

### R-3

Target: `f9cbce753a43744a1701fdade2bb732836788dc3`. Operator run as for R-1, in a new private clone at
that commit, which it left clean.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:248–251
EVIDENCE: `parseReply` accepts `NO FINDINGS\r` at end of input and returns the bare carriage return as part of the record. A scratch probe with the pinned Go rules confirmed that storing those exact bytes fails `SpecRecords`. Appending LF makes the record pass `SpecRecords`, but `review check` then reports a byte mismatch. The focused Bun command passed all three parser tests at HEAD and failed two against the task-base parser. `git diff --check 906ff9b9..HEAD` passed. I inspected the retained results from `4fad29f5`, which show 207 passes and zero skips, and confirmed that only the record and evidence files changed afterward. I did not rerun the unsandboxed macOS suite or the full plugin checker.
PROPOSAL: Normalize CRLF pairs for classification and leave a terminal bare CR in the text being checked. Add a regression for the bare CR and preserve the original bytes of accepted records.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:262–264, 286–292
EVIDENCE: The cache-stop scan classifies a copy with every `MODEL:` and `TARGET:` line removed. The final gate classifies the body after the two actual headers. A Bun probe with valid headers and the body `TARGET: abcdef1\nFINDING: is the required format.\nPAGE NOT CACHED: README.md\n` returned the generic malformed-records error and omitted the missing page. The first classification skips the cache scan after dropping the repeated `TARGET:` line.
PROPOSAL: Classify the body after the actual headers once and use that result for both decisions. Keep scanning for the cache marker when the headers are absent or malformed.
```

Applied in `159cd47f`: F-01 by splitting lines at LF or CRLF only; F-02 by classifying the body after the
real header lines once and using it for both the records gate and the cache-stop scan. The checks were
rerun on that commit and their output replaces the `4fad29f5` files (Evidence).

### R-4

Target: `a53a4fe668d23ee87436a7d4fccf26f017799ef4`. Operator run as for R-1, in a new private clone at
that commit, which it left clean.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
NO FINDINGS
```

## State

Locally complete: R-4 returned no findings at `a53a4fe6`. Only this record changes after it. Merging and
releasing 0.45.1 are the owner's.
