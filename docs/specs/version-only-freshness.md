---
status: in-progress
status_description: "Being implemented on feat/version-only-freshness."
issue: https://github.com/michielvha/vh-adlc/issues/211
branch: feat/version-only-freshness
goal: "A release that only moves the version and the fields written with it in a covered manifest or lock file leaves a review current."
covers:
  - internal/fresh/
  - internal/gate/gate.go
  - internal/next/next.go
  - internal/report/codes.go
  - schema/vh-adlc.schema.json
  - cmd/vh-adlc/fresh_version_test.go
  - .vh-adlc/fresh.yaml
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/version-only-freshness.test.ts
  - docs/concepts/reviews-and-acceptance.md
  - docs/concepts/statuses-and-gates.md
  - docs/user-guides/configuring-a-repository.md
---

# Plan: Version-only freshness

A repository lists the JSON files whose version moves on every release, and `vh-adlc fresh` stops
counting a release's version bump in those files as a covered change. Any other change to the same
files, including a digest change without a new version, still makes the review stale.

## Context

### Owner summary

Many feature documents cover the plugin manifests and the binary lock because the feature ships with the
plugin. Every release moves the version in those files, and the lock workflow rewrites the lock with the
new version, asset names, URLs and digests. `vh-adlc fresh` counts each of those moves as a covered
change, so a review goes stale although nothing it judged changed.

Under the conventions revision vh-adlc pins, spec review freshness no longer gates a status, so the cost
now falls on implementation reviews: merging the default branch into a feature branch before shipping
brings the release's bump with it, the implementation review goes stale, `complete` fails its gate and
the ship operation asks for another independent review that finds nothing new. Repositories that pin an
older conventions revision pay the same cost for spec reviews.

This feature adds `.vh-adlc/fresh.yaml`. Each entry names one JSON file, the top-level key that holds
its version, and the keys the release writes with it. A change to that file counts as version-only, and
is left out of the stale reasons, only when the version is a string on both sides and changed, and the
two files are byte for byte the same once the declared keys' string values are blanked. So a reformatted
lock, a removed or nulled version, or a new digest under the same version still counts. The exemption
applies only where both the reviewed commit's declaration and the current one allow it, so adding an
entry later grants nothing to an old review and removing one withdraws it. `fresh` lists each path it
left out, and an invalid declaration is reported by `fresh`, `gate` and `next`. The ship operation then
asks for another review only when `fresh` reports the implementation review stale.

Not included: YAML or other file formats, a built-in list of version files, globs in the declaration,
and the scope of a spec re-review under older conventions, which still widens to a full pass on any
covered change because the pinned convention text says so.

Nothing here is verified yet; the Test Plan lists the planned checks. Acceptance authorizes
implementation on the feature branch. Shipping, merging and the release that follows go through their own
approvals; once merged, the release and lock workflows publish the binary as usual.

### Background

Harm: every release turns current reviews stale. On 2026-11-28 the release bot's lock commits and the
version bumps of feature merges moved main from 0.34.0 to 0.37.2 in a few hours, and each move made the
spec reviews of four in-flight features stale with only version lines changed
([#211](https://github.com/michielvha/vh-adlc/issues/211)). Each cost a reviewer pass that found nothing.
The conventions revision vh-adlc now pins (`AGENTS.md:4`, `ad0abe54`) removed `spec_review_fresh` from the
gates, but `complete` still needs `impl_review_fresh`, and `in-progress` with a stale implementation
review still names `review` as the next step (conventions `feature-documents.md:391`, `:403` at
`ad0abe54`). The ship skill tells the operation to obtain another review after any covered change it
commits (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79-84`).

Simplest alternative without machinery: stop listing the manifests and lock in `covers`. The convention
defines `covers` as every path whose change can affect the feature, and a feature that adds a manifest
field or a platform to the lock is affected by those files, so dropping them would let a real change
through unreviewed. A second alternative is a rule to merge the default branch only right before
shipping; the merge still brings the version bump after the review. Neither removes the stale review a
release causes, which this design does with one text comparison per declared file.

Current state:

- `vh-adlc fresh` diffs the reviewed commit against HEAD for an implementation review and the reviewed
  commit's merge base with the default branch ref against that ref for a spec review, then counts every
  changed path that matches `covers` (`internal/fresh/fresh.go:165-183`, `covered` at `:186`). The
  default branch is named by ref, not by commit ID (`fresh.go:96-109`).
- `scripts/release/lock-binary.sh:18` rewrites the version in `plugins/vh-adlc/plugin.json` and
  `plugins/vh-adlc/.claude-plugin/plugin.json`, writes the lock, and does nothing when the version is
  already locked (`:26-29`). Commit `16d5ff4b` is one such lock: 19 insertions and 19 deletions across the
  three files.
- The installer reads the lock line by line and uses the URL and both digests to fetch and verify the
  binary (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:52-71`, `:118`, `:162-167`), and the package check
  requires a dotted numeric manifest version (`tests/vh-adlc/check.test.ts:169-179`).
- Specs list these files in `covers`: 28 list `plugins/vh-adlc/plugin.json`, 25 the
  `.claude-plugin` copy and 3 the lock (`grep -h -A12 "^covers:" docs/specs/*.md`).
- `gate` collects freshness findings but returns only condition failures, and `next` returns no
  findings on its answered path (`internal/gate/gate.go:53-64`, `:227-249`; `internal/next/next.go:27-69`).
- The binary already reads one repository declaration with a strict decoder, `.vh-adlc/cleanup.yaml`
  (`internal/clean/manifest.go:21`, `ParseManifest` at `:110`, `decodeStrict` at `:246`).

## Scope

In scope:

- `.vh-adlc/fresh.yaml`, read by `vh-adlc fresh` and therefore by `vh-adlc gate` and `vh-adlc next`.
- Leaving a declared JSON file out of covered drift (spec reviews) and covered changes (implementation
  reviews) when its change is version-only.
- Pinning the commits each comparison reads, so the diff and every object read see the same tree.
- A `version_only` list in each review's state in the `fresh` output, and a `fresh-settings-invalid`
  finding that `fresh`, `gate` and `next` all report.
- The ship skill asking for another review only when `fresh` reports the implementation review stale.
- vh-adlc's own declaration for its plugin manifests and the binary lock.
- The user documentation for freshness and repository configuration.

Out of scope, by name:

- YAML, TOML or any format other than JSON.
- A built-in default list. A repository without the file keeps today's behavior.
- Globs or directories in `path`; each entry names one file.
- `feature_tree_clean`, which concerns uncommitted work.
- The scope `review-scope` computes for a spec re-review under a pre-advisory convention. That
  convention says a pass is full when a covered path changed, and the plugin does not override the
  pinned convention text.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Version-only change | A change to a declared JSON file whose top-level version string changed and whose text is otherwise identical once the declared keys' string values are blanked |
| Freshness declaration | The repository file `.vh-adlc/fresh.yaml` |

### The declaration

`.vh-adlc/fresh.yaml` is block YAML:

```yaml
schema_version: 1
version_only:
  - path: plugins/vh-adlc/vh-adlc.lock.json
    version: version
    with: [name, url, asset_sha256, binary_sha256]
```

- `schema_version` must be `1`.
- `version_only` is a list. Each entry has `path`, a repository-relative file path with no glob
  characters, no `..` or `.` segment, no empty segment and no leading `/`; `version`, the name of the
  top-level key that holds the file's version; and optionally `with`, a list of other key names the
  release writes along with the version. Names are non-empty strings. A path appears at most once.
- No other field is accepted. The reader lives in `internal/fresh` and decodes with the same strict
  rules as `cleanup.yaml` (`decodeStrict`), without sharing its types.

### Which declaration applies

Each review uses two declarations: the one at its reviewed commit, read with
`git show <reviewed commit>:.vh-adlc/fresh.yaml`, and the current one, at HEAD for an implementation
review and at the default branch's commit for a spec review. An entry applies only when both list its
path with the same `version` key, and only the `with` keys both list are blanked. So an entry added after
a review grants that review nothing, and an entry removed or narrowed later stops covering it. A missing
file means no exemptions.

A declaration that fails to decode or breaks a rule above adds one finding with the new code
`fresh-settings-invalid`, naming the commit, and that review counts every covered change as today. The
answer stays `answered`. Requiring both declarations is the stricter choice; no case was found where
honoring an entry one side lacks would be wanted.

The file lives beside `cleanup.yaml` rather than in `loop.yaml`, because the binary is its only reader;
`loop.yaml` is read by the TypeScript operations, and a second strict reader for one key would duplicate
its schema.

### The comparison

`state` resolves every endpoint to a commit ID once, before diffing: the reviewed commit, HEAD, and for a
spec review the default branch's commit and the merge base of the reviewed commit with it. The diff and
every object read below use those IDs, so a concurrent fetch cannot make them see different trees.

For each covered path in a review's diff that an applicable entry lists:

1. Read the file at the two commits the diff compares. If either side is missing, the change counts.
2. Both sides must parse as JSON objects with the declared `version` key at the top level holding a
   string, and the two strings must differ. Otherwise the change counts.
3. Blank each declared value in the raw text: every object member whose key is the `version` key or a
   `with` key and whose value is a JSON string has that string replaced by `""`, at any depth. Members
   with any other value type are left as they are.
4. If the two blanked texts are byte for byte equal, the path is a version-only change: it is left out of
   the stale reasons and listed in the state's `version_only`. Otherwise it counts as today.

Because the comparison is on text, a reformatted file, a removed or reordered member, a version replaced
by `null` and a digest changed under the same version all count. A version-only path produces no
`covered-drift` or `covered-changed` finding; the review is still stale for any other reason.

### Output and diagnostics

`State` gains `version_only`, the sorted covered paths left out, always present and `[]` when none.
`schema/vh-adlc.schema.json` gains the new code. `gate` appends every `fresh-settings-invalid` finding
from its freshness evaluation to its findings, and `next` returns them with its answer; neither changes
its result, failing conditions, line or action.

### The ship operation

In `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md` (Make the feature shippable, step 1), the rule that a
covered fix makes the implementation review stale becomes: after committing a fix or a change
verification requires, run `vh-adlc fresh`; obtain a new review only when it reports the implementation
review stale. `tests/vh-adlc/direct-operation-compatibility.test.ts` gains a ship baseline at this
feature's commit, with a comment naming this document. The plugin's patch version moves.

### vh-adlc's declaration

```yaml
schema_version: 1
version_only:
  - path: plugins/vh-adlc/plugin.json
    version: version
  - path: plugins/vh-adlc/.claude-plugin/plugin.json
    version: version
  - path: plugins/vh-adlc/vh-adlc.lock.json
    version: version
    with: [name, url, asset_sha256, binary_sha256]
```

plus an entry with `version: version` for each other plugin manifest under `plugins/` that has a
`version` field.

### Release path

The change touches one artifact, the `vh-adlc` binary. It ships by the normal path: a merge to `main`,
the shared GitVersion tag, `.github/workflows/release.yml` (GoReleaser, signed checksums), then
`.github/workflows/lock.yml`, which runs `scripts/release/lock-binary.sh` and merges the lock PR. Before
merge, `goreleaser build --snapshot --clean` builds the binary for every platform the configuration
names. Plugin tests run the locked binary, so the plugin text in this feature does not depend on the new
binary: until the lock moves, `fresh` simply reports what it reports today.

### Failure and upgrade

`fresh` only reads Git objects; there is no state to recover. A repository that upgrades the binary
without adding the file sees no change except the new, empty `version_only` field. An older binary
ignores the file. A review recorded before the file existed gets no exemption, because its reviewed
commit has no declaration.

### Tests that change

`internal/fresh/fresh_test.go` gains the cases below. Existing cases keep their expectations; where one
compares a whole state, its expected value gains `version_only: []`.

## Acceptance Criteria

- [x] AC-01: With a declaration at the reviewed commit and at HEAD listing a JSON file with
      `version: version`, a commit that changes only that string leaves the implementation review fresh,
      and the state's `version_only` names the file.
      Evidence: `go test -count=1 ./internal/fresh/` at the T2 commit: TestVersionOnlyImplementationReview `version string changed` and `lock moved with its version` pass with the review fresh and `version_only` naming the file, after failing on the T1 commit. Untested: a real repository; AC-06 covers vh-adlc's own files.
- [x] AC-02: With the same declarations, each of these makes the implementation review stale with
      `covered-changed` for the file: changing another field, reformatting the file, removing the version
      member, replacing the version with `null`, adding or deleting the file, and, for a lock entry with
      `with` keys, changing a digest while the version stays the same.
      Evidence: `go test -count=1 ./internal/fresh/` at the T2 commit: the eight stale cases of TestVersionOnlyImplementationReview pass (another field, reformatted, version removed, version null, deleted, added, digest under the same version, a new platform), each with `covered-changed` for the file and an empty `version_only`.
- [x] AC-03: On a default branch that diverged from the reviewed commit, with different manifest contents
      at the merge base and the reviewed commit, a version-only change after the merge base leaves the
      spec review fresh, and a change to another field makes it stale with `covered-drift`.
      Evidence: `go test -count=1 ./internal/fresh/` at the T2 commit: TestVersionOnlySpecDriftOnDivergedBranch passes: the feature branch changed the manifest's description before its review, main then bumped only the version (spec review fresh, `version_only` the manifest), then changed the description (stale with `covered-drift`). It failed on the T1 commit.
- [x] AC-04: An entry present only in the declaration added after the reviewed commit, or only in the
      reviewed commit's declaration and removed from the current one, gives no exemption.
      Evidence: `go test -count=1 ./internal/fresh/` at the T2 commit: TestVersionOnlyNeedsBothDeclarations passes for an entry added after the review, an entry removed after it and a `with` key removed after it; each one-sided variant of `intersect` fails at least one case.
- [x] AC-05: An invalid declaration adds one `fresh-settings-invalid` finding, the version-only change
      counts as covered, and `gate complete` and `next` report the same finding while their result,
      failing conditions and action are what they would be without it.
      Evidence: `go test -count=1 ./internal/fresh/ ./internal/gate/ ./internal/next/` at the T9 commit: TestVersionOnlyInvalidDeclaration passes for thirteen invalid declarations, each adding `fresh-settings-invalid` with the version change counted as `covered-changed`; gate and next TestInvalidFreshnessDeclarationIsReported pass with the same verdicts as without the file, plus the finding; TestInvalidFreshnessDeclarationIsReportedWithOpenTasks, under rules without a spec freshness rule as at the pinned conventions, gets `implement` and the finding, which re-check R-4 found missing.
- [x] AC-06: Running the built `vh-adlc fresh` on a fixture holding vh-adlc's `.vh-adlc/fresh.yaml` and
      the three files at `16d5ff4b^`, reviewed there, and their `16d5ff4b` versions at HEAD exits 0 with
      the implementation review fresh and `version_only` equal to the three paths.
      Evidence: `go test -count=1 ./cmd/vh-adlc/ -run TestFreshVersionOnly` at the T4 commit: the binary built from the tree runs `fresh` on a fixture with the committed `.vh-adlc/fresh.yaml`, reviewed at the three files' `16d5ff4b^` versions with their `16d5ff4b` versions at HEAD; exit 0, implementation review `stale: false`, `version_only` the three paths. Removing the digest keys from the declaration makes it fail.
- [x] AC-07: The ship skill's step 1 tells the operation to obtain another review only when
      `vh-adlc fresh` reports the implementation review stale.
      Evidence: `bun test tests/vh-adlc/version-only-freshness.test.ts` at 8f030aae: 2 pass; the ship skill's step 1 says to obtain a new review only when `vh-adlc fresh` reports the implementation review stale, and today's sentence is gone.
- [x] AC-08: `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md` and
      `docs/user-guides/configuring-a-repository.md` describe the declaration and the version-only rule.
      Evidence: Read at 8f030aae: `docs/concepts/reviews-and-acceptance.md` (Freshness), `docs/concepts/statuses-and-gates.md` and `docs/user-guides/configuring-a-repository.md` (Leave release version bumps out of freshness) each state that a version bump in a declared file does not make a review stale; the guide shows the fields and the both-declarations rule.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-04 | `go test -count=1 ./internal/fresh/`: table cases on a `testrepo` fixture with the declarations committed as each case needs, a reviewed commit, then the named change at HEAD. Each case asserts `Stale`, `Reasons`, `version_only` and the finding codes. Each new case is watched failing on today's code first. |
| AC-03 | Same package: a remote fixture where the feature branch changes the manifest's description after the merge base and the default branch then bumps only the version; asserts the spec review fresh, then stale after a description change on the default branch. |
| AC-05 | Same package for `fresh`; `go test -count=1 ./internal/gate/ ./internal/next/` for a fixture whose declaration is invalid, comparing result, `failing` and action with the same fixture without the file, and asserting the finding is present. |
| AC-06 | `go test -count=1 ./cmd/vh-adlc/ -run TestFreshVersionOnly`: builds the binary as the golden tests do, writes the fixture from `git show 16d5ff4b^:<path>` and `git show 16d5ff4b:<path>` for the three files, runs `fresh`, and asserts exit 0, the parsed JSON's implementation review `stale: false` and `version_only`. |
| AC-07 | `bun test tests/vh-adlc/version-only-freshness.test.ts`: the ship skill's Make the feature shippable section contains `vh-adlc fresh` and `reports the implementation review stale` in one sentence, and no longer contains `A fix under \`covers\` makes the implementation review stale.` Must pass: ``Obtain a new review only when `vh-adlc fresh` reports the implementation review stale.`` Must fail: today's step 1. `bun test tests/vh-adlc/direct-operation-compatibility.test.ts` passes with the new ship baseline. |
| AC-08 | Reading the three pages at the final commit: each states that a version-only change to a declared file does not make a review stale, and the configuration guide shows the file's fields and the both-declarations rule. |

## Tasks

- [x] T1 `internal/fresh/version_test.go` - failing cases for the declaration, the version-only comparison, both-declarations rule, a diverged default branch and an invalid declaration; fail because `fresh` has no declaration support (AC-01, AC-02, AC-03, AC-04, AC-05)
      Evidence: `go test -count=1 ./internal/fresh/ -run VersionOnly` at the T1 commit: FAIL in TestVersionOnlyImplementationReview (no `version_only` field), TestVersionOnlyInvalidDeclaration (no `fresh-settings-invalid` finding), TestVersionOnlySpecDriftOnDivergedBranch (spec review stale with covered-drift) and TestVersionOnlyEmptyWithoutDeclaration. TestVersionOnlyNeedsBothDeclarations already passes, as it must: it guards against granting an exemption.
- [x] T2 `internal/fresh/` - declaration reader, pinned commit IDs, the text comparison, `version_only` output, the `fresh-settings-invalid` code in `internal/report/codes.go` and `schema/vh-adlc.schema.json`; T1 passes, `go test ./...` passes (AC-01, AC-02, AC-03, AC-04, AC-05)
      Evidence: `go test -count=1 ./...`, `go vet ./...`, `golangci-lint run ./...` (v2.15.0, 0 issues) and `go mod tidy -diff` pass at the T2 commit. The golden `fresh` output gains `version_only: []`, the schema the new code. Replacing `intersect` with either declaration alone fails TestVersionOnlyNeedsBothDeclarations.
- [x] T3 `internal/gate/`, `internal/next/` - tests first, then `gate` and `next` report the invalid-declaration finding without changing their verdicts (AC-05)
      Evidence: Before the change, `go test -count=1 ./internal/gate/ -run InvalidFreshness` failed with `findings = [], want fresh-settings-invalid` and `./internal/next/` failed to build against the new `Evaluate` signature. After it, `go test -count=1 ./...` and `golangci-lint run ./...` (0 issues) pass.
- [x] T4 `cmd/vh-adlc/fresh_version_test.go`, `.vh-adlc/fresh.yaml` - the built binary on the `16d5ff4b` lock fixture, and vh-adlc's own declaration (AC-06)
      Evidence: `go test -count=1 ./cmd/vh-adlc/ -run TestFreshVersionOnly` passes at the T4 commit, and fails when `.vh-adlc/fresh.yaml` lists only `name` and `url` for the lock. The fixture files in `cmd/vh-adlc/testdata/fresh-version/` were written with `git show 16d5ff4b^:<path>` and `git show 16d5ff4b:<path>`, so the test does not need that commit in a shallow clone.
- [x] T5 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `tests/vh-adlc/version-only-freshness.test.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, plugin manifests - text test first, then the ship rule, a ship baseline and a patch version (AC-07)
      Evidence: `bun test tests/vh-adlc/version-only-freshness.test.ts` failed on today's ship step (1 fail) and passes after it; `tests/vh-adlc/direct-operation-compatibility.test.ts` passes with the ship sentences mapped back to the pinned body, which proved simpler than a new ship baseline: a later baseline carries sections the test strips from the current text.
- [x] T6 `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md`, `docs/user-guides/configuring-a-repository.md` - the declaration and the version-only rule (AC-08)
      Evidence: After merging main at 8f030aae, `bun test` (Bun 1.4.5, --timeout 60000) over the 19 test files that read the skills, references, manifests and guides: 404 pass, 0 fail; `go test -count=1 ./...` passes. The full `bun test tests/vh-adlc` did not finish locally at host load 25; its only failures were docs-drift timeouts in untouched files. It is left to CI on the pushed branch.
- [x] T7 `internal/fresh/` - tests first: a number in `with`, a number `version`, `version_only: null` and a version bump with a mode change; then string-typed declaration values, a required list and a mode check (AC-05; R-2 F-01)
      Evidence: The four cases failed at the test commit; after the change `go test -count=1 ./...` passes and `golangci-lint run ./...` reports 0 issues.
- [x] T8 `internal/fresh/` - tests first: `with: [null]`, a `null` entry and `with: null`; then read the declaration from the YAML node tree with an explicit kind and tag check for every value, since the decoder drops null list items (AC-05; R-3)
      Evidence: The three cases failed at the test commit; after the change `go test -count=1 ./...` passes and `golangci-lint run ./...` reports 0 issues.
- [x] T9 `internal/next/`, `internal/gate/` - test first: `next` with open tasks and an invalid declaration; then the evaluator computes freshness for its diagnostics when no rule needed it (AC-05; R-4)
      Evidence: The open-tasks case failed at the test commit (`findings = []`); after the change `go test -count=1 ./...` passes and `golangci-lint run ./...` reports 0 issues.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-12 | R-1 | spec | `5de57627` | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 0 nit |
| 2026-12-12 | R-1 | spec | `f1e863d0` | n/a | n/a | accepted by owner |
| 2026-12-12 | R-2 | implementation | `1b69c379` | gpt-6.2-sol | procedural | 7 met, 1 not met; 0 blocking, 1 should-fix, 0 nit |
| 2026-12-12 | R-3 | implementation | `fc846004` | gpt-6.2-sol | procedural | 7 met, 1 not met; 0 blocking, 0 should-fix, 0 nit |
| 2026-12-12 | R-4 | implementation | `ec000566` | gpt-6.2-sol | procedural | 7 met, 1 not met; 0 blocking, 0 should-fix, 0 nit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, The comparison and vh-adlc's declaration; Acceptance Criteria AC-07; Test Plan AC-07
EVIDENCE: The declaration removes `name`, `url`, `asset_sha256` and `binary_sha256` from the lock even when its `version` stays fixed. The release script skips a lock rewrite for the same version (`scripts/release/lock-binary.sh:26-29`). The installer uses the URL and both digests to fetch and verify the binary (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:66-71,118,162-167`). A same-version digest correction can change which binary the installer accepts while the implementation review stays current.
PROPOSAL: Exempt lock metadata changes only as part of a version transition with asset names and URLs that match the corresponding releases. Pair the real lock update in AC-07 with a same-version digest change that must produce `covered-changed`.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, The comparison and vh-adlc's declaration; Test Plan AC-02 and AC-07
EVIDENCE: In a temporary fixture, the exported installer accepted the committed lock with `--offline`. The same command on a compact serialization of identical JSON exited 1 with `the lock has no version`. Design explicitly ignores whitespace, so this installer-breaking change would be reported as version-only. The installer's line-based parser and the package check both require the lock's format (`plugins/vh-adlc/scripts/ensure-vh-adlc.sh:52-64`, `tests/vh-adlc/check.test.ts:441-454`).
PROPOSAL: Require both lock snapshots to satisfy the format the installer reads before applying the exemption. Add the compact lock as a negative case, and parse declared JSON manifests as JSON so YAML-only syntax cannot qualify.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Scope; Design, Glossary and The comparison; Acceptance Criteria AC-01, AC-02 and AC-06; Test Plan AC-01, AC-02 and AC-06
EVIDENCE: Removing matching scalar entries independently from each side makes a deleted `version` and a `version` changed to `null` look like ordinary version changes. Both can break a plugin manifest. The repository's manifest check requires a dotted numeric version (`tests/vh-adlc/check.test.ts:169-179`). The planned negatives cover deleting the whole file and changing a mapping, so they can pass while deletion or a type change of the version field still slips through.
PROPOSAL: Compare the trees in pairs and exempt only value changes at declared fields present on both sides with the same valid type. Add negative cases for removing the field and replacing it with `null`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Scope; Design; Test Plan
EVIDENCE: The summary promises fewer repeat reviews during shipping, but `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79-87` tells the ship operation to obtain another review for a covered change required by verification before it runs `gate complete`. The spec updates the binary and three user pages but leaves that instruction in force. A verification-required default-branch merge can therefore still trigger the repeat review this feature is meant to remove.
PROPOSAL: Make the ship procedure use the binary's freshness result when deciding whether covered changes require another review. Verify that a version-only merge proceeds without another review and a substantive covered change still sends the feature back.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: The summary says acceptance authorizes a new binary release. `plugins/vh-adlc/references/authority.md:15,27-31` gives acceptance authority to implement, requires an explicit ship request, and reserves tagging and release for separate approval of the exact action.
PROPOSAL: Describe the release and lock workflow as the expected delivery path. State that acceptance authorizes implementation on the feature branch and that shipping, merging and release follow their own approvals.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-07; Test Plan AC-07; Design, Tests that change
EVIDENCE: AC-07 requires running the built `vh-adlc fresh` command. Its proof can pass through the existing `internal/fresh` fixture, which calls `Compute` directly (`internal/fresh/fresh_test.go:72-80`). That would miss a broken command or missing JSON output. The plan also omits the pre-merge artifact build required by `conventions/delivery.md:111-115`, even though `.github/workflows/release.yml:3-15` and `.github/workflows/lock.yml:3-8,38-42` define the delivery path.
PROPOSAL: Run the candidate CLI on a fixture using the two snapshots from the cited lock commit. Assert the exit status, the review's `stale` value and the exact `version_only` paths. Name the release and lock workflows and record the pre-merge build check for the release artifact.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, The comparison and Failure and upgrade; Test Plan AC-03
EVIDENCE: The comparison adds object reads after enumerating changed paths. The current diff uses a symbolic default-branch ref (`internal/fresh/fresh.go:96-109,165-175`). A concurrent fetch can advance that ref between the diff and the reads. If the new tip reverts a manifest edit and changes another covered file, the comparison can clear the only listed path without ever seeing the second one. The AC-03 fixture also allows the merge base and reviewed commit to be the same, so it cannot catch use of the wrong starting point.
PROPOSAL: Resolve the comparison endpoints to commit IDs once and use the same IDs for the diff and every object read. Give AC-03 diverged branches with different manifest contents at the merge base and reviewed commit.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, The declaration and Failure and upgrade; Acceptance Criteria AC-04; Test Plan AC-04
EVIDENCE: The reviewed-commit rule prevents a later declaration from granting an exemption, but it also keeps an old exemption in force after the repository removes it. `internal/fresh/fresh.go:175-189` counts only paths in the feature's `covers`, so an existing feature that does not cover `.vh-adlc/fresh.yaml` can keep a review current under a rule the owner has withdrawn. AC-04 checks only a later addition.
PROPOSAL: Decide how owners revoke an exemption for existing reviews. Recommend honoring an exemption only while it is allowed by both the reviewed declaration and current policy. Add a case for a removed exemption alongside the later-addition case.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design, The declaration and Output; Acceptance Criteria AC-05; Test Plan AC-05
EVIDENCE: An invalid declaration falls back to counting every covered change. The gate evaluator collects freshness findings, but `gate` returns only condition failures and `next` returns no findings on its answered path (`internal/gate/gate.go:53-64,227-249`, `internal/next/next.go:63-69`). Someone using either command can see another review requested without learning that the declaration was invalid. The pinned `conventions/coding.md:97-100` requires a fallback to announce itself.
PROPOSAL: Surface `fresh-settings-invalid` when `gate` or `next` evaluates freshness and uses the fallback. Check that the diagnostic reaches callers without changing the existing gate result or next action.

### R-2

CRITERION: AC-01 With a declaration at the reviewed commit and at HEAD listing a JSON file with `version: version`, a commit that changes only that string leaves the implementation review fresh, and the state's `version_only` names the file.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyImplementationReview` uncached in `./internal/fresh/` at the target. The version-string case kept the implementation review fresh and returned exactly `["src/m.json"]` in `version_only`.

CRITERION: AC-02 With the same declarations, each of these makes the implementation review stale with `covered-changed` for the file: changing another field, reformatting the file, removing the version member, replacing the version with `null`, adding or deleting the file, and, for a lock entry with `with` keys, changing a digest while the version stays the same.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyImplementationReview` uncached in `./internal/fresh/` at the target. Every listed case made the implementation review stale, reported `covered-changed` for the affected path, and left `version_only` empty.

CRITERION: AC-03 On a default branch that diverged from the reviewed commit, with different manifest contents at the merge base and the reviewed commit, a version-only change after the merge base leaves the spec review fresh, and a change to another field makes it stale with `covered-drift`.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlySpecDriftOnDivergedBranch` uncached in `./internal/fresh/` at the target. With different descriptions at the merge base and the reviewed commit, the default branch's version bump left the spec review fresh. Its subsequent description change made the review stale with `covered-drift` for the manifest.

CRITERION: AC-04 An entry present only in the declaration added after the reviewed commit, or only in the reviewed commit's declaration and removed from the current one, gives no exemption.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyNeedsBothDeclarations` uncached in `./internal/fresh/` at the target. The version bump produced `covered-changed` both when the entry was added after review and when it was removed after review.

CRITERION: AC-05 An invalid declaration adds one `fresh-settings-invalid` finding, the version-only change counts as covered, and `gate complete` and `next` report the same finding while their result, failing conditions and action are what they would be without it.
VERDICT: not met
EVIDENCE: Ran the target build's `fresh`, `gate complete`, and `next` on a temporary Git fixture. With `schema_version: 2`, all three emitted one `fresh-settings-invalid` finding, the bump counted as covered, and the gate result and next action matched the fixture without a declaration. With `with: [12]`, the declaration violated the string-key requirement but all three commands omitted the diagnostic. `fresh` exempted the bump, `gate complete` passed, and `next` returned `ship`. With `version_only: null`, the bump counted as covered but all three commands again omitted the diagnostic. The uncached repository tests passed and did not cover either YAML type.

CRITERION: AC-06 Running the built `vh-adlc fresh` on a fixture holding vh-adlc's `.vh-adlc/fresh.yaml` and the three files at `16d5ff4b^`, reviewed there, and their `16d5ff4b` versions at HEAD exits 0 with the implementation review fresh and `version_only` equal to the three paths.
VERDICT: met
EVIDENCE: Ran `TestFreshVersionOnly` uncached in `./cmd/vh-adlc/` at the target. The test built and ran the CLI, observed exit 0 and `stale: false`, and checked the exact three `version_only` paths. Compared all six fixture snapshots byte for byte with `git show` at `16d5ff4b^` and `16d5ff4b`.

CRITERION: AC-07 The ship skill's step 1 tells the operation to obtain another review only when `vh-adlc fresh` reports the implementation review stale.
VERDICT: met
EVIDENCE: Read `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79` at the target. Step 1 states the condition explicitly. Both the version-only freshness and direct-operation compatibility test files passed on Bun 1.4.3, with 10 tests passing.

CRITERION: AC-08 `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md` and `docs/user-guides/configuring-a-repository.md` describe the declaration and the version-only rule.
VERDICT: met
EVIDENCE: Read the three pages at the target. Each names `.vh-adlc/fresh.yaml` and explains when a version bump leaves a review current. The configuration guide shows the fields, the byte comparison, and the requirement for declarations at both commits.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `internal/fresh/fresh.go:195` and `internal/fresh/fresh.go:202`
EVIDENCE: In a temporary fixture, a version bump also changed a covered manifest's Git mode from `100644` to `100755`. The target build listed the path in `version_only`, kept the implementation review fresh, and passed `gate complete`. The comparison checks the blob contents and ignores the file mode.
PROPOSAL: Require the Git file mode to match at both comparison endpoints before exempting a path. Add a check that a version bump accompanied by a mode change still produces `covered-changed`.

### R-3

CRITERION: AC-01 With a declaration at the reviewed commit and at HEAD listing a JSON file with `version: version`, a commit that changes only that string leaves the implementation review fresh, and the state's `version_only` names the file.
VERDICT: met
EVIDENCE: `go test -mod=readonly -count=1 -v ./internal/fresh/` passed at the target. The version-string case kept the implementation review fresh and returned exactly `["src/m.json"]` in `version_only`.

CRITERION: AC-02 With the same declarations, each of these makes the implementation review stale with `covered-changed` for the file: changing another field, reformatting the file, removing the version member, replacing the version with `null`, adding or deleting the file, and, for a lock entry with `with` keys, changing a digest while the version stays the same.
VERDICT: met
EVIDENCE: `TestVersionOnlyImplementationReview` passed uncached at the target. Every listed case made the implementation review stale, reported `covered-changed` for the affected file, and left `version_only` empty.

CRITERION: AC-03 On a default branch that diverged from the reviewed commit, with different manifest contents at the merge base and the reviewed commit, a version-only change after the merge base leaves the spec review fresh, and a change to another field makes it stale with `covered-drift`.
VERDICT: met
EVIDENCE: `TestVersionOnlySpecDriftOnDivergedBranch` passed uncached at the target. With different manifest descriptions at the merge base and reviewed commit, the default branch's version bump kept the spec review fresh. The subsequent description change made it stale with `covered-drift` for the manifest.

CRITERION: AC-04 An entry present only in the declaration added after the reviewed commit, or only in the reviewed commit's declaration and removed from the current one, gives no exemption.
VERDICT: met
EVIDENCE: `TestVersionOnlyNeedsBothDeclarations` passed uncached at the target. Both adding the entry after review and removing it after review left the bump covered and produced `covered-changed`.

CRITERION: AC-05 An invalid declaration adds one `fresh-settings-invalid` finding, the version-only change counts as covered, and `gate complete` and `next` report the same finding while their result, failing conditions and action are what they would be without it.
VERDICT: not met
EVIDENCE: The uncached `internal/fresh`, `internal/gate` and `internal/next` tests passed at the target. I also ran the target build's `fresh`, `gate complete` and `next` on disposable Git fixtures with the pinned conventions. The new checks rejected numeric `with` items, a numeric `version` and a null `version_only` list. A fixture with `with: [null]` still produced zero `fresh-settings-invalid` findings across all three commands. `fresh` listed the bump in `version_only`, `gate complete` passed and `next` returned `ship`. With the declaration absent, the same bump produced `covered-changed`, the gate failed on `impl_review_fresh` and `next` returned `review`.

CRITERION: AC-06 Running the built `vh-adlc fresh` on a fixture holding vh-adlc's `.vh-adlc/fresh.yaml` and the three files at `16d5ff4b^`, reviewed there, and their `16d5ff4b` versions at HEAD exits 0 with the implementation review fresh and `version_only` equal to the three paths.
VERDICT: met
EVIDENCE: `go test -mod=readonly -count=1 -v ./cmd/vh-adlc/ -run '^TestFreshVersionOnly$'` passed at the target. The built CLI exited 0 with `stale: false` and exactly the three expected paths in `version_only`. All six fixture snapshots matched `git show` at `16d5ff4b^` and `16d5ff4b` byte for byte.

CRITERION: AC-07 The ship skill's step 1 tells the operation to obtain another review only when `vh-adlc fresh` reports the implementation review stale.
VERDICT: met
EVIDENCE: Step 1 in `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79` states the condition. `bun test tests/vh-adlc/version-only-freshness.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts` passed all 10 tests at the target.

CRITERION: AC-08 `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md` and `docs/user-guides/configuring-a-repository.md` describe the declaration and the version-only rule.
VERDICT: met
EVIDENCE: I read all three pages at the target. Each names `.vh-adlc/fresh.yaml` and explains when a declared version bump leaves a review current. The configuration guide gives the fields, the byte comparison and the requirement for an entry at both commits.

### R-4

CRITERION: AC-01 With a declaration at the reviewed commit and at HEAD listing a JSON file with `version: version`, a commit that changes only that string leaves the implementation review fresh, and the state's `version_only` names the file.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyImplementationReview` uncached in `./internal/fresh/` at the target. The version-string case kept the implementation review fresh and returned exactly `["src/m.json"]` in `version_only`.

CRITERION: AC-02 With the same declarations, each of these makes the implementation review stale with `covered-changed` for the file: changing another field, reformatting the file, removing the version member, replacing the version with `null`, adding or deleting the file, and, for a lock entry with `with` keys, changing a digest while the version stays the same.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyImplementationReview` uncached at the target. Each listed change made the implementation review stale, reported `covered-changed` for the affected file, and left `version_only` empty.

CRITERION: AC-03 On a default branch that diverged from the reviewed commit, with different manifest contents at the merge base and the reviewed commit, a version-only change after the merge base leaves the spec review fresh, and a change to another field makes it stale with `covered-drift`.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlySpecDriftOnDivergedBranch` uncached at the target. The fixture used different manifest descriptions at the merge base and the reviewed commit. The default branch's version bump left the spec review fresh and listed the manifest in `version_only`. The subsequent description change made the spec review stale and reported `covered-drift` for the manifest.

CRITERION: AC-04 An entry present only in the declaration added after the reviewed commit, or only in the reviewed commit's declaration and removed from the current one, gives no exemption.
VERDICT: met
EVIDENCE: Ran `TestVersionOnlyNeedsBothDeclarations` uncached at the target. Adding the entry after review and removing it after review each left the version bump covered and made the implementation review stale with `covered-changed`.

CRITERION: AC-05 An invalid declaration adds one `fresh-settings-invalid` finding, the version-only change counts as covered, and `gate complete` and `next` report the same finding while their result, failing conditions and action are what they would be without it.
VERDICT: not met
EVIDENCE: The uncached `internal/fresh`, `internal/gate` and `internal/next` checks passed at the target. With all tasks checked, the built CLI reported one matching `fresh-settings-invalid` finding across `fresh`, `gate complete` and `next` for each of `with: [null]`, a null list entry and `with: null`. The bump counted as `covered-changed`, the gate still failed on `impl_review_fresh`, and `next` still returned `review`, matching the fixture without a current declaration. With one or more tasks open and `with: [null]` at HEAD, `fresh` and `gate complete` still reported the finding, but `next` returned `implement` with an empty findings list. The open-task rule returns before freshness evaluation in `internal/next/next.go:30`. The existing `next` test checks off all tasks before calling `Evaluate`.

CRITERION: AC-06 Running the built `vh-adlc fresh` on a fixture holding vh-adlc's `.vh-adlc/fresh.yaml` and the three files at `16d5ff4b^`, reviewed there, and their `16d5ff4b` versions at HEAD exits 0 with the implementation review fresh and `version_only` equal to the three paths.
VERDICT: met
EVIDENCE: `go test -count=1 -v ./cmd/vh-adlc/ -run '^TestFreshVersionOnly$'` passed at the target. The built CLI exited 0 with `stale: false` and exactly the three expected paths in `version_only`. All six fixture files matched the corresponding Git blobs at `16d5ff4b^` and `16d5ff4b` byte for byte.

CRITERION: AC-07 The ship skill's step 1 tells the operation to obtain another review only when `vh-adlc fresh` reports the implementation review stale.
VERDICT: met
EVIDENCE: Read `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79` at the target. Step 1 states the condition explicitly. `bun test tests/vh-adlc/version-only-freshness.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts` passed all 10 tests.

CRITERION: AC-08 `docs/concepts/reviews-and-acceptance.md`, `docs/concepts/statuses-and-gates.md` and `docs/user-guides/configuring-a-repository.md` describe the declaration and the version-only rule.
VERDICT: met
EVIDENCE: Read all three pages at the target. Each names `.vh-adlc/fresh.yaml` and explains when a declared version bump leaves a review current. The configuration guide shows the declaration fields, the byte comparison and the requirement for an entry at both commits.
