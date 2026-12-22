# Maintenance: Bound what a spec review raises

## Definition

- Outcome: apply the five review brief changes, and one author-side step, that the owner approved on 2026-12-22 after a calibration of stored review findings.
- Evidence behind it: 433 stored spec and implementation review findings from three projects were labelled. No checked finding was factually wrong. In spec reviews, 82% of first-round findings were useful, against 50% in rounds 2 to 5 and 17% from round 16 on. Failure-path findings were edge cases that grew the design in 55% of cases, and each real defect among them touched authorization, the tenant boundary, data loss or the feature's own goal. None of the 36 findings on document format was a real defect. Half of the contradiction findings were inconsistencies an earlier revision left behind.
- Eligibility: this changes instruction wording that steers reviews, adds checks to `lint` and changes what `review-scope` reports for a drifted document. The owner decided the behavior, and the orchestrator's brief assigned it as one PR. No feature document exists for it.
- Preserved contract: the record formats, the gates, `fresh` and `next`, the review modes, the acceptance steps, the 0.x rule, the native harness feature check, declared lenses and the implementation review's depth. A conventions revision that neither holds the advisory sentence nor names the product profile keeps its earlier brief.
- Task base: `5c391c10`, rebased onto `main` at `ea59cc98`.
- Affected paths: `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/scripts/loop/review-scope.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `internal/doc/` (`uncovered.go`, `lint.go`, `command.go`, `doc_test.go`), the three `lint` golden files, `docs/concepts/reviews-and-acceptance.md`, `docs/reference/cli.md`, five test files under `tests/vh-adlc/`, the two plugin manifests (version 0.60.0) and this record.
- Verification inputs: the affected paths and `conventions/feature-documents.md` at the pinned revision `bde4301e1da4e73f3fb564a1323dcaa6310819f0`.

### Proposed change

1. A re-review checks that the earlier fixes hold and that what changed introduced no false statement or contradiction. On unchanged text it raises only an always-blocking defect. This holds under the advisory convention too. `review-scope` now gives a full pass only to a document with no previous spec review. When a covered or pin file changed, it keeps the pass scoped and names the file.
2. Failure paths are asked about only where they reach authorization, the tenant boundary, data loss or the feature's stated goal. Any other path is at most one nit proposing a stated limit.
3. Format leaves the reviewer's brief. `lint` gains two failures: a Review Log row cut off from its table, and a required frontmatter field with no value (`issue: null` and an explicit empty `covers` list stay valid). It also lists, without failing, the files the document names and `covers` leaves out.
4. The proof check is two questions: can a correct implementation fail the criterion, and can a wrong one pass it.
5. Top severity is kept for the always-blocking defects and for a criterion or proof a correct implementation cannot meet. The reviewer spends its reads on facts first.
6. The author sweeps every location of a changed rule and runs the format checks before each review and before asking for acceptance.

### Limits

- `lint` cannot decide whether a named file belongs in `covers`: a document also names files it only mentions. The list is a prompt, so it never fails a document.
- The plugin runs the locked binary, so the new `lint` output arrives with the first lock bump after this change is released. Until then the spec skill tells the author to compare the paths by hand.
- The pinned shared page still says that a covered or pin change makes a pass full, and defines `blocking` more widely. The plugin wording takes precedence. The page needs a matching change in vhco-pro/docs.
- The tests check that the wording stands in the section its reader follows. They do not show how a model applies it.

### Required checks

`go test ./...`, `go vet ./...`, `golangci-lint config verify`, `golangci-lint run`, `go mod tidy -diff`, the test files that read an edited file, and the full plugin suite in PR CI. The new Go cases and wording tests fail without the change. One independent review.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0` (repository pin). Prose edited with `guides/humanize-prose.md` and `guides/write-for-agents.md` at that revision.

- Failing first: with `internal/doc/lint.go` from `main`, the three new `TestLintCodes` cases fail (cut-off review row, empty goal, `covers` with no value). In an export of `main`, `review-scope.test.ts` has 5 failures, and `bounded-spec-review.test.ts` stops because the reviewer has no `What a spec review raises` section.
- `go test ./...` passed in full before the last lint adjustment, and `go test ./internal/doc` passed after it. `go vet ./...`, `golangci-lint config verify`, `golangci-lint run` and `go mod tidy -diff` are clean, with golangci-lint 2.14.0 locally where CI uses 2.15.0.
- The 29 plugin test files that read an edited file gave 556 passes, 23 skips and one failure, `review-route.test.ts` "a helper that detached into its own session is stopped too". That test times a child process, the host's load average was about 60 on 8 cores, and it passed when run alone. This change does not touch `review-route.ts`.
- The old and new `lint` were compared over 155 well-formed feature documents of two repositories, on copies without Git history. No document changed its result. 106 list at least one uncovered path. Version tags and qualified symbols showed up as paths in the first run and are now filtered out.
- The rebase onto `main` after pull request #405 conflicted only on the version line of the two manifests.

## Reviews
