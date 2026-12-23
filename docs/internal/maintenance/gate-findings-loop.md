# Maintenance: gate findings in the loop commands

## Definition

Outcome: Three findings of the [gate correctness review](../analysis/loop-gate-correctness.md) are repaired in
the loop commands: F-07, F-08 and F-10, tracked in [#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: `references/loop-settings.md` says every applicable rung passes at the commit being pushed
or delivered, and the reviewer's records are stored as returned. The claim's Git steps, the review route in
`review-route.ts` and the result fields that exist today stay as they are. An ordinary document gets the same
claim bytes as before.

Task base: `f6b26cd2f3b987a5ba83e2d7062f730954416691`.

Affected paths: `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/claim.ts`,
`plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/scripts/loop/merge.ts`,
`plugins/vh-adlc/references/loop-settings.md`, `plugins/vh-adlc/references/review-protocol.md`, the review,
spec and ship skills, `.vh-adlc/cleanup.yaml` with its test `internal/clean/manifest_test.go`,
the `rungs`, `cli`, `review-route` and `review-scope` tests under `tests/vh-adlc/loop/`,
`tests/vh-adlc/ownership/adapter.test.ts` and its fixture, `tests/vh-adlc/feature-document.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, the
version in both plugin manifests and this record.

Verification inputs: `plugins/vh-adlc/scripts/loop/git-paths.ts`, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`
and `plugins/vh-adlc/scripts/ownership/`. The version lines and `vh-adlc.lock.json` are not review inputs. The
manifests hold the placeholder `0.999.0` until this branch is next to land; `check` runs again after that.

Proposed change:

- F-07: on a finished review, the `review` command writes the records to a write-protected file under the
  temporary directory and returns `records_file` and `records_sha256`. The review and spec skills point to
  `review-protocol.md`, which says to pass that file to `review check`. When the file cannot be written, its
  directory is removed and the outcome says so in `records_file_error`.
- F-08: at the completion stage, before and after a merge, a staged, unstaged or untracked file that Git does
  not ignore leaves every rung `not run`, and the reason names the files. A command that leaves such a file
  behind blocks too, and the rungs after it do not run. A recorded procedure result or an `--allow` does not
  change that. The reason says to leave other people's work alone. `merge-eligibility` gets the same check
  after each command. The task stage reports such files under `uncommitted`.
- F-10: the claim first refuses a feature branch that Git could not create. It then replaces whole frontmatter
  fields and keeps their comments. The result must read back with only `status`, `status_description` and
  `branch` changed, and the locked binary's `lint` must pass on it. Otherwise the claim is refused with exit 3
  before the writer reservation. A status other than `planned` used to end in exit 2.

Limits:

- On a host route the storing agent still writes the compared file, so that check finds copying slips only.
  The digest is not stored in the document, and `review check` does not compare it.
- A run that dies leaves the records directory behind. `vh-adlc clean` removes it in this repository, because
  its manifest now declares the glob. Adopters without that rule keep it.
- The claim refuses CRLF line ends, a field given twice, and a blank line or a comment inside a value it would
  have to replace or step over. The reason names the cause.
- For the `lint` check the edited document stands in the worktree for a moment, and the original is put back. A
  process killed in that moment leaves an uncommitted edit.
- The claim needs the locked binary and the pinned convention page. Without them it is refused.
- The claim does not run `gate in-progress`. The implement skill runs it first.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites
below pass. CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this
record.

- First round, the tests of `c343a29c51dbf223a8a214d185bfb552687840fd` on the task base source: 51 pass, 16 fail.
  The 16 are its regression tests: two for F-07, four for F-08 and ten for F-10.
- Second round, the tests of this commit on `c343a29c51dbf223a8a214d185bfb552687840fd`: 22 failed. They cover the
  review's R-02 and R-04 to R-08: the leftover directory, the wording, a rung that writes files, lost comments,
  branch names, repeated fields, a value only the binary rejects, and a refused claim in a repository with
  reservations.
- With the change, 566 pass, 0 fail in `tests/vh-adlc/` on `loop/cli`, `loop/rungs`, `loop/claim`, `loop/merge`,
  `loop/review-route`, `loop/review-scope`, `ownership/`, `check`, `direct-operation-compatibility`,
  `bounded-spec-review`, `proportional-review`, `criterion-verdict-review` and `seo`. `TestOwnManifest` in
  `internal/clean` passes.

## Reviews

An independent review ran at `c343a29c51dbf223a8a214d185bfb552687840fd` and returned seven should-fix findings and
one nit, F-01 to F-08 in its own numbering, written R-01 to R-08 here. This commit answers all eight. It is not a
review of this commit.

## State

Review pending: the source is ready and no independent review has run.
