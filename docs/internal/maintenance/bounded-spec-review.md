# Maintenance: Bound what a spec review raises

## Definition

- Outcome: apply the five review brief changes, and one author-side step, that the owner approved on 2026-12-22 after a calibration of stored review findings.
- Evidence behind it: 433 stored spec and implementation review findings from three projects were labelled. No checked finding was factually wrong. In spec reviews, 82% of first-round findings were useful, against 50% in rounds 2 to 5 and 17% from round 16 on. Failure-path findings were edge cases that grew the design in 55% of cases, and each real defect among them touched authorization, the tenant boundary, data loss or the feature's own goal. None of the 36 findings on document format was a real defect. Half of the contradiction findings were inconsistencies an earlier revision left behind.
- Eligibility: this changes instruction wording that steers reviews, adds checks to `lint` and changes what `review-scope` reports for a drifted document. The owner decided the behavior, and the orchestrator's brief assigned it as one PR. No feature document exists for it.
- Preserved contract: the record formats, the gates, `fresh` and `next`, the review modes, the acceptance steps, the 0.x rule, the native harness feature check, declared lenses and the implementation review's depth. A conventions revision that neither holds the advisory sentence nor names the product profile keeps its earlier brief.
- Task base: `5c391c10`, rebased onto `main` at `ea59cc98`.
- Affected paths: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/scripts/loop/review-scope.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `internal/doc/` (`uncovered.go`, `doc.go`, `lint.go`, `command.go`, `doc_test.go`), the three `lint` golden files, `docs/concepts/reviews-and-acceptance.md`, `docs/reference/cli.md`, six test files under `tests/vh-adlc/`, `AGENTS.md`, `plugins/vh-adlc/knowledge.md`, `docs/concepts/feature-documents.md` and `docs/concepts/statuses-and-gates.md` for the pin, the two plugin manifests (version 0.60.0) and this record.
- Verification inputs: the affected paths and `conventions/feature-documents.md` at `6be2e0614b4d69c778986319dc45a211855e3800`.

### Proposed change

1. A re-review checks that the earlier fixes hold and that what changed introduced no false statement or contradiction. On unchanged text it raises only an always-blocking defect. This holds under the advisory convention too. `review-scope` now gives a full pass only to a document with no previous spec review. When a covered or pin file changed, it keeps the pass scoped and names the file.
2. Failure paths are asked about only where they reach authorization, a credential or secret, the tenant boundary, data loss or the feature's stated goal. Any other path is at most one nit proposing a stated limit.
3. Format leaves the reviewer's brief. `lint` gains two failures: a Review Log row cut off from its table, and a required frontmatter field with no value (`issue: null` and an explicit empty `covers` list stay valid). It also lists, without failing, the files the document names and `covers` leaves out.
4. The proof check is two questions: can a correct implementation fail the criterion, and can a wrong one pass it.
5. Top severity is kept for the always-blocking defects and for a criterion or proof a correct implementation cannot meet. The reviewer spends its reads on facts first.
6. The repository and plugin conventions pins move from `bde4301e` to vhco-pro/docs `6be2e0614b4d69c778986319dc45a211855e3800`, the merge of [vhco-pro/docs#151](https://github.com/vhco-pro/docs/pull/151), whose feature-document page states the same rules. Its `vh-adlc-rules` block is unchanged. The move also brings in the Go readability, property testing, source security scanning and Rust guidance added since the last pin.
7. The author sweeps every location of a changed rule and runs the format checks before each review and before asking for acceptance.

### Limits

- `lint` cannot decide whether a named file belongs in `covers`: a document also names files it only mentions. The list is a prompt, so it never fails a document. It skips directories, patterns, files cited with a line number, new files at the repository root or without a lowercase extension, and, outside Tasks, new files under a new top-level directory. The skill tells the author to compare those by hand.
- The plugin runs the locked binary, so the new `lint` output arrives with the first lock bump after this change is released. Until then the spec skill tells the author to compare the paths by hand.
- A repository with its own older conventions pin reads a page that still says a covered or pin change makes a pass full, and that defines `blocking` more widely. The plugin wording takes precedence there.
- The tests check that the wording stands in the section its reader follows. They do not show how a model applies it.

### Required checks

`go test ./...`, `go vet ./...`, `golangci-lint config verify`, `golangci-lint run`, `go mod tidy -diff`, the test files that read an edited file, and the full plugin suite in PR CI. The new Go cases and wording tests fail without the change. One independent review.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`, the repository pin until this task moved it to `6be2e0614b4d69c778986319dc45a211855e3800`. Prose edited with `guides/humanize-prose.md` and `guides/write-for-agents.md` at that revision.

- Failing first: with `internal/doc/lint.go` from `main`, the first three new `TestLintCodes` cases fail (cut-off review row, empty goal, `covers` with no value). The two cases added after R-1 cover gaps the reviewer reproduced. In an export of `main`, `review-scope.test.ts` has 5 failures, and `bounded-spec-review.test.ts` stops because the reviewer has no `What a spec review raises` section.
- `go test ./...` passed in full before the last lint adjustment, and `go test ./internal/doc` passed after it. `go vet ./...`, `golangci-lint config verify`, `golangci-lint run` and `go mod tidy -diff` are clean, with golangci-lint 2.14.0 locally where CI uses 2.15.0.
- The 29 plugin test files that read an edited file gave 556 passes, 23 skips and one failure, `review-route.test.ts` "a helper that detached into its own session is stopped too". That test times a child process, the host's load average was about 60 on 8 cores, and it passed when run alone. This change does not touch `review-route.ts`.
- The old and new `lint` were compared over 155 well-formed feature documents of two repositories, on copies without Git history. No document changed its result. 111 list at least one uncovered path. Version tags and qualified symbols showed up as paths in the first run and are now filtered out.
- The rebase onto `main` after pull request #405 conflicted only on the version line of the two manifests.
- After the pin move, `proportional-review.test.ts` passes 36 tests at the new pin. Reviewer R-4 ran it against the `bde4301e` page and saw the two updated wording tests fail, the severity definitions and the scoped re-review. Eight test files that read a pin or an edited file pass 219 tests.
- `main` was merged in again at `794c7214`, at `2bf96ed8` (plugin 0.59.2, with the review-route batch) and at `1fe9cc35` (plugin 0.59.3, follow-up verdicts). Each time only the version line of the two manifests conflicted. None of the merges changed a rule this task edits, so R-4 stays current. CI passed on every job at `cd8b1523` and `e1f22a3e`, after the first and second.
- A wider local run after the pin move was stopped at its 10-minute limit. Five docs-drift publication tests had failed in it with 60-second Git timeouts at a load average near 35. This change does not touch docs-drift, and branch CI runs those tests.

## Reviews

### R-1

Target: `51f0c0410a46b77a26451bca51d0076236032fd2`
Model: `claude-opus-5-6`, as the reviewer reported.
Isolation: procedural. The host's `vh-adlc-reviewer` agent in a private clone. The configured Codex route was tried first and returned no review: Codex answered that `gpt-6.2-sol` is not supported for the signed-in account.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md, What a spec review raises, "One full pass, then the fixes"
EVIDENCE: The re-review rule says "Leave a finding that was not applied to the author and the owner, except a `blocking` one that has neither a fix nor a stated limit or Deferred entry: raise that again." Under the advisory convention no finding is ever rated `blocking`, and an always-blocking defect is rated `should-fix`. The exception can therefore never apply there. A security, credential, data-loss or tenant-isolation finding that the author declined falls under "leave". That contradicts "Raise one wherever you find it, on every pass" in the same section. The advisory convention is the current pin, so a declined security finding can go unreported in the re-review before renewed acceptance. No test covers this case.
PROPOSAL: Key the exception to the defect as well as the rating: "except a `blocking` one or an always-blocking defect, whatever its rating". Say that an always-blocking defect left open by a limit or Deferred entry is also raised, and add a wording guard for it.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md, What a spec review raises, "Failure paths"; docs/concepts/reviews-and-acceptance.md, "What it raises is limited"; docs/internal/maintenance/bounded-spec-review.md, Proposed change item 2
EVIDENCE: The reviewer may ask about concurrency, partial failure, retry and rollback "only where the path reaches authorization, the tenant boundary, data loss or the feature's stated goal". Credentials and secrets are missing, although the paragraph above lists "security, credential, data-loss and tenant-isolation defects" as always blocking. Read literally, a partial failure that leaves a token on disk, or a retry that logs a secret, is a path the reviewer does not ask about, or rates as one `nit` proposing a stated limit. The general "Raise one wherever you find it" sentence covers reporting such a defect, but not looking for it. The product profile names credentials as at stake.
PROPOSAL: Add "a credential or secret" to the list in the reviewer file, the public page and the test that pins the sentence. This matches the always-blocking classes and does not widen the approved limit otherwise.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: internal/doc/uncovered.go, namedFile; plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md, Before each review step 3; docs/reference/cli.md, lint paragraph
EVIDENCE: The skill says `data.uncovered_paths` "lists the paths the normative sections and Tasks name that `covers` leaves out". It lists fewer. In a scratch copy with only `lib/a.go` present, a Design naming `newpkg/store.go`, `lib/sub/b.go`, `lib/`, `lib/a.go:12` and `lib/c.go` returned only `[lib/c.go]`. A new file is dropped without notice when its directory does not exist yet, which is the normal case for a feature that adds a package. Directories and files named only with a line reference are dropped too. The skill tells the author to compare paths by hand only when the field is absent, and the reviewer may no longer return a finding on whether `covers` is complete. An omission here is therefore caught by nobody, and later changes to that path do not make a review stale. The record's Limits section does not mention it.
PROPOSAL: Also list a path with a file extension when any parent directory exists or a task names it. State in the skill and the CLI page what the list leaves out, so the author checks new directories, named directories and cited files by hand.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: internal/doc/lint.go, emptyFrontmatter; docs/internal/maintenance/bounded-spec-review.md, Proposed change item 3
EVIDENCE: The record says lint fails "a required frontmatter field with no value". `emptyFrontmatter` loops over `r.RequiredFrontmatter` only, while `parseFrontmatter` also requires `r.RequiredFrontmatterFrom[d.Status]`, which is `branch` from `in-progress`. In a scratch test, an `in-progress` document with `branch:` and one with `branch: ""` both gave an empty Shape and no lint findings. An empty branch matters: internal/gate/gate.go:121-122 treats `d.Branch == ""` as no branch set, so `on_feature_branch_if_set` stops checking the branch. Frontmatter is now outside the reviewer's brief, so no review reports it either.
PROPOSAL: Check the same combined required list that `parseFrontmatter` builds, including the fields required from the current status, and add a `TestLintCodes` case for an `in-progress` document with an empty `branch`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: internal/doc/lint.go, strayReviewRows
EVIDENCE: A cut-off row is reported only when `len(row) == len(r.ReviewLogColumns)`. In a scratch test, a cut-off R-2 row whose Outcome held an unescaped pipe ("Use `a | b`.") gave no finding, and only one review was parsed. The same row with the outcome "ok" was reported. The table parser accepts rows with extra cells, so the check is stricter than the parser, and such a row is still ignored without a word.
PROPOSAL: Accept a row with at least the expected number of cells, or match on the review ID and kind columns, and add that case to the test.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md, "Top severity" and A spec review under an older convention
EVIDENCE: Top severity keeps `blocking` for "an always-blocking defect and for a criterion or proof that a correct implementation cannot meet" and says "Every other finding is `should-fix` or `nit`". The older-convention section still says a limit or entry that "leaves the stated problem unsolved" is "a blocking finding against Scope". The new section states that it takes precedence, so the conflict can be resolved, but the reader finds two ratings for one case, and that rating decides whether the gate passes.
PROPOSAL: Rate the "stated problem unsolved" case `should-fix` in the older-convention paragraph where the new section applies, or name it as an exception in Top severity.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md, Author mode and Before each review step 1
EVIDENCE: The change removes the Author mode bullet that required changing every statement of a rule in the same commit whenever a rule changed. Its replacement covers each rule "that changed since the last review". A new draft has no last review, so for rules changed while drafting, before the first review, the detailed instruction has nothing to compare against. The step's opening sentence, "Sweep every rule you changed", still suggests the wider meaning.
PROPOSAL: Write "that changed since the last review, or while drafting when there has been none".
```

Disposition: all seven applied. F-02 adds credentials to the owner's list of harms, because they already belong to the always-blocking defects. For F-03, the list now includes new files in new directories, and the skill and the CLI page state what it still leaves out. For F-06, a limit that leaves the stated problem unsolved is `should-fix`.

### R-2

Target: `7cf1739974d9d671a3af6aaa523055591ed8336e`
Model: `claude-opus-5-6[1m]`, as the reviewer reported.
Isolation: as R-1. The same reviewer checked the seven fixes and the diff since R-1.

```text
FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: internal/doc/uncovered.go, namedFile; plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md, Before each review step 3; docs/reference/cli.md, lint paragraph; docs/internal/maintenance/bounded-spec-review.md, Limits
EVIDENCE: This remains from the earlier F-03. The new text says the list skips "directories, patterns, files cited with a line number and, outside Tasks, new files under a new top-level directory". It also skips new files at the repository root, new files without an extension and new files with an uppercase extension, even when a task names them. In a scratch copy, tasks naming `NEWS.md`, `lib/Dockerfile`, `lib/x.R` and `newpkg/Dockerfile` each returned an empty list, while `newpkg/a.go` was listed. An author following the skill would not know to compare a new Dockerfile or root file by hand.
PROPOSAL: Add "new files at the repository root or without a lowercase extension" to the skipped cases in the skill, the CLI page and the record.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: internal/doc/uncovered.go, namedFile, the `task` branch
EVIDENCE: The follow-up change accepts any nested span with a lowercase extension when a task names it, without checking that it is a repository path. In a scratch copy, a task naming `https://example.com/a/guide.md` listed `https:/example.com/a/guide.md`, and one naming `~/.config/x.yaml` listed that path. At 51f0c041 the parent directory had to exist, which filtered both. The list never fails a document, so the harm is a wrong prompt.
PROPOSAL: Reject spans that contain `://` or start with `~`, and add both to the ignored examples in `TestUncoveredPaths`.
```

Disposition: both applied.

### R-3

Target: `43b67de6d29cc73bf1af1a5de4cbf3686123a004`
Model: `claude-opus-5-6[1m]`, as the reviewer reported.
Isolation: as R-1. The same reviewer checked the two R-2 fixes and the diff since R-2.

```text
NO FINDINGS
```

### R-4

Target: `f2db1866ef7be496b13e49d96019d6286539dc1b`
Model: `claude-opus-5-6[1m]`, as the reviewer reported.
Isolation: as R-1. The same reviewer checked the pin move, the updated wording tests and the agreement between the new convention page and the plugin.

```text
FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: docs/internal/maintenance/bounded-spec-review.md, Evidence and State
EVIDENCE: The record was not brought up to date with the pin move in Proposed change item 6. Evidence still says "Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0` (repository pin)", but `AGENTS.md:4` now pins `6be2e0614b4d69c778986319dc45a211855e3800`. State says "Review complete at the R-3 target. The full plugin suite in branch CI is the remaining required check", but R-3 reviewed `43b67de6`, before the Definition changed. Evidence records no result for the pin move or the updated wording tests. It also says "the three new `TestLintCodes` cases", and there have been five since the R-1 fixes. The missing result exists: in this review `proportional-review.test.ts` gave 36 passes at the new pin, and 2 failures when `VH_ADLC_CONVENTION_DOCS` pointed at the cached `bde4301e` pages. The failures were the severity definition test and the scoped re-review test.
PROPOSAL: Mark the `bde4301e` line as the revision used before the pin move and name the current pin. Add the before and after result of the wording tests, correct the case count, and update State when this review is stored.
```

Disposition: applied to Evidence and State. The Definition, the source and the tests are unchanged since the R-4 target.

## State

Review complete at the R-4 target. The full plugin suite in branch CI is the remaining required check.
