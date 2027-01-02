---
title: Limited review of the strict gate rules, step 1
type: analysis
issue: https://github.com/michielvha/vh-adlc/issues/528
---

# Limited review of the strict gate rules, step 1

On 2027-01-02 a reviewer read four parts of [pull request 462](https://github.com/michielvha/vh-adlc/pull/462) at
`2c55bed5`: the fixes after review R-4, the conflict resolutions of two merges with main, and the one commit after them.
The reviewer was Gemini Neon (High), run with `agy` in a sandbox on a clone without a remote.

Result: with the rules switched off, nothing changes. The reviewer repeated the comparison, with 0 differences on 582
commands over 97 documents. Four should-fix findings and one nit concern the rules once they are on, or their counts.

| Finding | Answer |
| --- | --- |
| F-01, F-02 | Task T26 of the [feature document](../../specs/strict-gate-rules.md): stop following renamed documents |
| F-03 | Task T27: the test checks every document again in the change that moves the pin |
| F-04 | The counts in the feature document are corrected |
| F-05 | Task T28: three more unreadable rows give a full review |

[Issue 528](https://github.com/michielvha/vh-adlc/issues/528) has the three tasks with their reproductions. No conventions pin moves to the page with the rules
before it is closed.

The reply is not in the feature document's Review Log. It has no criterion records, so there it would count as the
latest implementation review without a verdict.

## The reply

Stored as returned, with one change: the private `file://` paths of the reviewer's clone are now paths in this repository.
Line numbers refer to `2c55bed5`.

MODEL: Gemini Neon (High)
TARGET: 2c55bed565566674a249b09226b51cf070437d82

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Part A — [gate.go](../../../internal/gate/gate.go#L253-L297) (`pathAt`) and [gate.go](../../../internal/gate/gate.go#L237-L247) (`textAt`)
EVIDENCE: `pathAt` records `found = old` at lines 276–278 before checking whether `old` ends in `.md` (line 281) or parses with `Status != ""` (line 288). When Git pairs a non-feature file (a Markdown file without `status:` or a non-`.md` file) with `e.d.Path` as `R` while one actual feature document (such as the document's own old path) leaves its path as `D` or `R`, `found != "" && left == 1` holds and `pathAt` returns that non-feature file. In addition, `pathAt` loops over `later = [reviewed, "HEAD"]` (lines 254–264) and returns on `to = reviewed` when `left == 1` there even if `commit..HEAD` has `left == 2`. Reproduced with the built target binary against `internal/testrepo/testdata/docs/feature-documents-strict.md`: (1) with `docs/old.md` (`status: planned`, text A, accepted on `R-1` at `c1`) and `docs/scratch.md` (no `status:`, text B) both removed when `docs/f.md` (text B) was accepted on `R-1` with no `R-2`, `git diff --find-renames -l0 --diff-filter=RD --name-status c1 HEAD` emitted `R087 docs/scratch.md docs/f.md` and `D docs/old.md`, and `vh-adlc gate planned docs/f.md` exited `0` (`pass`); (2) with `docs/old.md` still holding accepted text A at `c_rev` (`R-2`) beside `docs/notes.txt` (text B) and `c_acc` unfound, `git diff ... c_rev HEAD` emitted `R093 docs/notes.txt docs/f.md` and `D docs/old.md`, `textAt(c_rev)` returned `Baseline(docs/notes.txt) == current`, and `vh-adlc gate planned docs/f.md` exited `0` (`pass`) on unreviewed text; (3) with `docs/other.md` deleted by `reviewed` (`c2`, `R100 docs/other.md docs/f.md`) and `docs/old.md` deleted before `HEAD` (`R081 docs/other.md docs/f.md`, `D docs/old.md`), `vh-adlc gate planned docs/f.md` exited `0` (`pass`) with no `R-2`.
PROPOSAL: Set `found = old` only after verifying `old` ends in `.md` and `doc.Parse(old, raw, e.r).Status != ""` so `found` must be the single feature document counted in `left`, and reject a `to = reviewed` pairing when `commit..HEAD` shows more than one feature document leaving its path.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Part A — [gate.go](../../../internal/gate/gate.go#L237-L297) and [gate.go](../../../internal/gate/gate.go#L364) (`textAt`, `pathAt`, `revisionReviewed`)
EVIDENCE: Line 364 calls `e.textAt(commit)` for the reviewed commit (`rv.Commit`), so whenever `e.d.Path` is absent at `rv.Commit` and one unrelated feature document left its path between `rv.Commit` and `HEAD`, Git can pair that unrelated feature document with `e.d.Path` (`left == 1`) and `revisionReviewed` compares `other.md`'s baseline against `accepted` and passes — even when `e.d.Path` already existed at `a.Commit` and never existed at `rv.Commit`. Likewise, if a document's old path is replaced in place with a stub (`M`, omitted by `--diff-filter=RD`) while one unrelated feature document is deleted, `left == 1` still trusts the unrelated document. Reproduced with the built target binary: (1) `docs/other.md` existed at `c_before` while `docs/f.md` did not; `docs/other.md` was deleted when `docs/f.md` was created and accepted on `R-1` (text A), then `docs/f.md` was revised to unreviewed text B and accepted on `R-2` naming `c_before`; `git diff ... c_before HEAD` emitted `R070 docs/other.md docs/f.md` (`left == 1`), and `vh-adlc gate planned docs/f.md` exited `0` (`pass`) where pre-Part-A `baselineAt` failed; (2) replacing `docs/old.md` with a `superseded` stub (`M`) while deleting `docs/other.md` (text B) emitted only `R081 docs/other.md docs/f.md` and `vh-adlc gate planned docs/f.md` exited `0` (`pass`) with no `R-2`.
PROPOSAL: Follow a rename for `rv.Commit` only when `e.d.Path` was also absent at the differing `a.Commit` (matching the same rename chain rather than pairing an unrelated deleted feature document from before `e.d.Path` existed), and either reject `M`-stub ambiguities or state the remaining Git-rename limit in `strict-gate-rules.md`.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Part D — [lines_test.go](../../../internal/doc/lines_test.go#L178-L216), [finished-features.txt](../../../internal/doc/testdata/finished-features.txt), and [strict-gate-rules.md](../../../docs/specs/strict-gate-rules.md#L383) (AC-06 Test Plan row and T25)
EVIDENCE: AC-06's Test Plan row (`docs/specs/strict-gate-rules.md:383`) requires `TestLinesKnown` to verify "every document in `docs/specs/` that Background does not list for this rule." Commit `2c55bed5` narrows `TestLinesKnownInThisRepository` (`lines_test.go:183-215`) to assert only on the 56 `complete` features (`52` in `finished-features.txt` plus `4` in `exceptions`), while logging and never failing on the other 41 documents in `docs/specs/` (21 `in-progress`, 10 `planned`, 4 `draft`, 3 `parked`, 2 `abandoned`, 1 `superseded`), even if `d.Shape` is non-empty or a change to `lines_known` falsely rejects an allowed form in those 41 documents. Neither AC-06's Test Plan row nor Step 3's tasks (`T9`–`T12`, lines 439–442) updates the proof contract or schedules restoring the full-corpus check when the pin moves.
PROPOSAL: Either add a Step 3 task to restore full `docs/specs/` assertions in `TestLinesKnownInThisRepository` when the pin moves and state the Step 1/Step 3 split in AC-06's Test Plan row, or keep an assertion over all non-listed current documents where Step 3 verifies AC-06.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Part D — [strict-gate-rules.md](../../../docs/specs/strict-gate-rules.md#L75-L79) and [strict-gate-rules.md](../../../docs/specs/strict-gate-rules.md#L136-L138) (Owner summary and Background 2027-01-02 recount)
EVIDENCE: Part D states that on 2027-01-02 "eleven of the 97 documents here would fail a new rule: eight finished features and three in progress" (line 75) and that after merging `main` at `48a28579`, "two things differ" (`work-item-lifecycle` and `unattended-workstream-dispatch`, lines 136–138). Running the built target binary `vh-adlc gate <current-status>` with `internal/testrepo/testdata/docs/feature-documents-strict.md` across all 97 documents in `docs/specs/` (in a scratch clone with `main` at `48a28579`) produced 13 documents failing a new rule, omitting two: (1) `docs/specs/session-cockpit.md` (`status: complete`, passes `accepted` today) fails `criterion_met` (`"no criterion is both ticked with evidence and met in the latest implementation review"` — every criterion in `R-5`, `docs/specs/session-cockpit.md:369-401`, is `not verified` or `untested`), making 9 finished features rather than 8 and contradicting Background's `criterion_met` row; (2) `docs/specs/retro-report-quality.md` (`status: planned`, fails `accepted` today because accepted commit `2f15a22ef20b117c6f23f36d11dc192f388648be` is absent from this clone) fails `revision_reviewed` on `gate planned`. Because AC-09 (`strict-gate-rules.md:359,386`) requires the per-document new-rule failures to equal Background's list, this recount will make AC-09 fail.
PROPOSAL: Update the 2027-01-02 counts in Owner summary and Background to list `session-cockpit.md` (`complete`, `criterion_met`) and record `retro-report-quality.md` (`planned`, `revision_reviewed` when its accepted commit is absent from the clone) alongside `remote-gui-reusable-profiles`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Part A — [review-scope.ts](../../../plugins/vh-adlc/scripts/loop/review-scope.ts#L68-L76) and [review-scope.ts](../../../plugins/vh-adlc/scripts/loop/review-scope.ts#L150-L159)
EVIDENCE: When `R-12` has an existing non-commit Git object ID (a blob or tree SHA) in its Commit cell, `git rev-parse --verify --quiet <cell>^{commit}` exits non-zero and line 154 `continue`s to an older `R-2` spec review (`full: false`, narrow scope from `R-2`), rather than returning a full pass as line 157 does for a tag object SHA. Likewise, `reviewLog` does not validate `cells[2]` (`Kind`), so a typoed `Kind` such as `Spec` on `R-12` falls back to `R-2` (`full: false`), and a lightweight tag named identically to `R-12`'s 8-char commit prefix resolves with `full: false` even though `fresh.ResolveCommit` refuses it (`"is also the name of a branch or tag"`). Verified via throwaway `bun` probe calling `reviewScope()` directly (`R-12` blob SHA -> `full=false previous=1bf56e5b`; `R-12` tree SHA -> `full=false previous=1bf56e5b`; `R-12` `Kind=Spec` -> `full=false previous=1bf56e5b`; hex-named tag -> `full=false previous=268c808c`). Falling back to an older valid spec review `R-2` widens rather than narrows the diff relative to `R-12`, and all 97 documents in `docs/specs/` returned zero doubt and zero unexpected mismatches.
PROPOSAL: Reject non-commit objects (`git cat-file -t <cell>` succeeding with a type other than `commit`) and unknown `Kind` values with a full pass in `review-scope.ts` so they behave consistently with tag objects and `vh-adlc fresh`.

CHECKS RUN

- `git rev-parse HEAD`, `git status --short`, `git branch -a`, `git remote -v`: confirmed detached checkout at `2c55bed565566674a249b09226b51cf070437d82`, no remote, clean working tree before and after all checks.
- `git log --oneline --graph -n 25 HEAD`, `git diff b5b554b8..24434a47 -- internal/{doc,gate,fresh,next,review,rules}/`, `git show --cc --stat b5b554b8 24434a47`, `git diff --stat 48a28579..HEAD -- internal/ cmd/ plugins/vh-adlc/scripts/`: inspected Parts A, B, C and D and all changes merged from `main` (`48a28579`), including Merge C's `annotated` / `annotationEnd` / `Baseline` changes and conflict resolutions.
- `go build -v -o <tmp>/vh-adlc-target ./cmd/vh-adlc` (offline with scratch `GOCACHE`/`TMPDIR`): exited 0.
- `git archive 48a28579 | tar -x -C <tmp>/main-src` and `go build -o <tmp>/vh-adlc-main ./cmd/vh-adlc`: exited 0.
- `PATH="/Library/Developer/CommandLineTools/usr/bin:$PATH" go test -count=1 -v ./internal/doc -run LinesKnownInThisRepository`: passed (`0.449s`), logging only `docs/specs/work-item-lifecycle.md` lines 364, 374–376.
- `PATH="/Library/Developer/CommandLineTools/usr/bin:$PATH" go test -count=1 ./internal/doc ./internal/gate ./internal/fresh ./internal/review ./internal/next`: all five packages passed (`doc` 1.920s, `gate` 125.395s, `fresh` 106.388s, `review` 3.595s, `next` 27.682s). An earlier invocation using `/usr/bin/git` (`xcrun` shim) was cancelled before 5 minutes due to `xcrun_db` sandbox latency.
- Throwaway Python corpus comparison (`vh-adlc-main` at `48a28579` vs `vh-adlc-target` at `2c55bed5`) in a scratch `--shared` clone with local `main` at `48a28579` across all 97 documents in `docs/specs/*.md` × 6 commands (`gate planned`, `gate in-progress`, `gate complete`, `lint`, `next`, `fresh`) at pin `bccc0899925ba4e1a1d1ea801b500160d6a982e1` (`--offline`): **582 pairs, 0 diffs, 0 errors/bad reports** (confirming no gate or command result changes on a page that does not switch the rules on).
- Throwaway Python strict-rules probes against built `vh-adlc-target` using `internal/testrepo/testdata/docs/feature-documents-strict.md`:
  - `pathAt` / `textAt` probes `1A`, `1C-v2`, `1D`, `1E`, `2B`: reproduced F-01 and F-02 (`gate planned` exited `0`, `pass`).
  - Merge C probes `4` and `4b` (nested bullet or shallower continuation below `Evidence:` under `AC-02` with strict rules): both failed `revision_reviewed` and `accepted` consistently with `Baseline` and `annotationEnd`, with no unexpected interaction with `lines_known` or `criterion_met`.
  - Strict-rules recount across all 97 documents in `docs/specs/*.md` (`gate <current-status>`): found 13 failing documents, identifying the omitted `session-cockpit.md` (`criterion_met`) and `retro-report-quality.md` (`revision_reviewed`) in F-04.
  - Python audit of `docs/specs/*.md` against `internal/doc/testdata/finished-features.txt`: confirmed 97 total documents (`56` `complete` = `52` listed + `4` exceptions, `0` overlap; `41` non-`complete` documents unasserted).
- Throwaway `bun` script importing `reviewScope()` from `plugins/vh-adlc/scripts/loop/review-scope.ts`: checked all 97 `docs/specs/*.md` at `HEAD` (92 narrow, 5 full for `"no previous spec review"`, 0 doubt) plus adversarial fixtures reproducing F-05.
- Removed all throwaway scratch files created during review, leaving `limited.diff` intact and the checkout clean.

Could not check:
- Bun test suite (`bun test`), full Go test suite (`go test ./...`), `golangci-lint`, and `cmd/vh-adlc` tests (excluded by review instructions).
- Whether `retro-report-quality.md`'s missing accepted commit `2f15a22ef20b117c6f23f36d11dc192f388648be` exists on a remote pull request head (this clone has no remote and no network access).
- Step 3 pin moves, release packaging, skills, and documentation pages (not part of this diff).
