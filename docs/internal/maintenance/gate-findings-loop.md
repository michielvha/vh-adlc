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
the `rungs`, `cli`, `claim`, `merge`, `review-route` and `review-scope` tests under `tests/vh-adlc/loop/`,
`tests/vh-adlc/ownership/adapter.test.ts`, `tests/vh-adlc/direct-operation-compatibility.test.ts`, the version in
both plugin manifests and this record.

Verification inputs: `plugins/vh-adlc/scripts/loop/git-paths.ts` and `plugins/vh-adlc/scripts/ownership/`.
The version lines and `vh-adlc.lock.json` are not review inputs. The plugin version is 0.60.6.

Proposed change:

- F-07: on a finished review, the `review` command writes the records to a write-protected file under the
  temporary directory and returns `records_file` and `records_sha256`. The review and spec skills point to
  `review-protocol.md`, which says to pass that file to `review check`. When the file cannot be written, its
  directory is removed and the outcome says so in `records_file_error`.
- F-08: at the completion stage, before and after a merge, the worktree must hold exactly the commit being checked,
  before and after every command. A staged, unstaged or untracked file that Git does not ignore, or a moved `HEAD`,
  leaves that rung and the ones after it `not run`, with the reason. A recorded procedure result or an `--allow`
  does not change that. The reason says to leave other people's work alone and where to send a generated report.
  `merge-eligibility` applies the same check, and a recorded procedure no longer covers it up. The task stage
  reports uncommitted files under `uncommitted`.
- F-10: the claim edits `status`, `status_description` and `branch` only where each stands at most once, on one line,
  as a plain or quoted value without a comment. For any other form of them, a top-level line that is no
  `field: value`, a quoted value of any field that does not close on its line, a control character or CRLF line ends,
  it refuses and names the line. It reads no YAML and does
  not judge the other fields. The document is read once, and it must still hold the same bytes just before the
  write. Before anything is reserved, the branch name must be valid and must not match a branch on `origin` or a
  local one, exactly or as a parent or child, whatever the letter case. A refusal ends in exit 3; a status other
  than `planned` used to end in exit 2.

Limits:

- On a host route the storing agent still writes the compared file, so that check finds copying slips only.
  The digest is not stored in the document, and `review check` does not compare it.
- A run that dies leaves the records directory behind. `vh-adlc clean` removes it in this repository, because
  its manifest now declares the glob. Adopters without that rule keep it.
- The claim does not find a fault in another field, such as invalid YAML there. `vh-adlc lint` and the
  `in-progress` gate do, and the implement skill runs the gate first.
- A quoted text of another field that starts on the line below its name, and holds a line such as `branch: x` at the
  start of a line, is still taken for the field.
- When the document changes during the claim, the reservation made just before stays with this session.
- An edit saved in the instant between the last comparison and the write, or before the commit, is not seen.
- A command that moves away from the commit and back within one rung is not seen.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites
below pass. CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this
record.

- First round, the tests of `c343a29c51dbf223a8a214d185bfb552687840fd` on the task base source: 51 pass, 16 fail.
  The 16 are its regression tests: two for F-07, four for F-08 and ten for F-10.
- Second round, the tests of `5ad42a55cea14847eae24a0d1002dce41fb9df17` on `c343a29c51dbf223a8a214d185bfb552687840fd`:
  22 failed.
- Third round, the tests of this commit on `5ad42a55cea14847eae24a0d1002dce41fb9df17`: 87 pass, 36 fail. Among the
  failures are the branch names that only `origin` has or that differ in letter case, a rung that switches commits,
  a procedure recorded after a rung that left files, and the wording for generated reports. The claim cases on
  the frontmatter fail there for another reason: the `lint` step refuses their short documents. The edit
  function of that commit was therefore called directly. It accepted a second branch key that was escaped or
  anchored, dropped a comment on a second line and kept a line of a folded value as a comment. The function in
  this commit refuses all four and names the line. The test for an edit made during the claim uses a new test
  seam and was not run there.
- Fourth round, `loop/cli` of this commit on `bc72a6a915bc498a2c108e36eaaf80ef35cc0e26`: 66 pass, 9 fail. The nine
  are a value below a comment for both fields, a branch named `null`, a quoted text with a field name at the start of a
  line, and branch names that contain `refs/heads/`.
- With the change, 589 pass, 0 fail in `tests/vh-adlc/` on `loop/cli`, `loop/rungs`, `loop/claim`, `loop/merge`,
  `loop/review-route`, `loop/review-scope`, `ownership/`, `check`, `direct-operation-compatibility`,
  `bounded-spec-review`, `proportional-review`, `criterion-verdict-review` and `seo`. `TestOwnManifest` in
  `internal/clean` passes.
- The claim's edit was tried on all 77 documents in `docs/specs/` as if each were planned. It refuses none and changes
  no other line. The two that are planned now are `maintenance-reviewer-role.md` and `retro-report-quality.md`.

## Reviews

Three independent reviews ran on earlier commits:

- At `c343a29c51dbf223a8a214d185bfb552687840fd`: seven should-fix findings and one nit.
- At `5ad42a55cea14847eae24a0d1002dce41fb9df17`: one blocking finding, six should-fix findings and one nit. The blocking
  one came from the `lint` step the first round had added to the claim, which could overwrite an edit made
  meanwhile. That step is gone and the claim is simpler.
- At `bc72a6a915bc498a2c108e36eaaf80ef35cc0e26`: one should-fix finding and two nits, stored under R-3. It counted the
  eight findings of the second round as resolved. This commit answers all three, and refuses a quoted value that does
  not close on its line, which that review also saw.

There is no fourth round. The maintainer's session compares the difference from that commit with the three findings.

### R-3

Target: `bc72a6a915bc498a2c108e36eaaf80ef35cc0e26`
Model: gemini-4-neon-high
Isolation: procedural

The list of checks that followed the records is left out, because it names paths on the reviewer's machine.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/claim.ts:64-65`; `docs/internal/maintenance/gate-findings-loop.md:38-40`
EVIDENCE: `lines.slice(index + 1).find(other => other.trim())` stops at the first non-blank line. When a column-0 comment sits between `status_description:` or `branch:` and its indented value or zero-indented sequence, `next` is the `#` line and does not match `/^(?:\s|- )/`, so `claimedDocument` edits the key line as an empty one-line value and leaves the old value orphaned below the comment. In scratch repositories tested end to end with `bun plugins/vh-adlc/scripts/loop/cli.ts claim --feature-branch feat/new`, both `status_description:\n# note\n  Accepted by owner.` and `branch:\n# note\n  feat/old` passed `vh-adlc lint` (0.74.1) before the claim (`pass`), then `claim` exited 0, pushed the commit to `origin/main`, and left documents that failed `vh-adlc lint` with `malformed` (`frontmatter-missing: the frontmatter is not a YAML mapping`). The `branch:` case also ignored the existing `feat/old` branch.
PROPOSAL: Skip top-level `#` comment lines as well as blank lines when finding `next` at `claim.ts:64` (`lines.slice(index + 1).find(other => other.trim() && !other.startsWith("#"))`), so indented values and `- ` sequences below a comment are refused with the field's line number. Add regression tests for both `status_description` and `branch`.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/loop/claim.ts:68-70`
EVIDENCE: `claimedDocument` strips quotes with `bare()` before checking `["", "null", "~", claim.featureBranch]`. `claim.ts:73` itself writes a branch named `null` as `branch: "null"`, which `tests/vh-adlc/loop/cli.test.ts:717` covers. In a scratch repository whose planned document held `branch: "null"`, `bun plugins/vh-adlc/scripts/loop/cli.ts claim --feature-branch feat/new` exited 0, advanced `origin/main`, and overwrote `branch: "null"` with `branch: feat/new` instead of refusing. The same happened for `branch: "~"`.
PROPOSAL: Treat only unquoted `""`, `"null"` and `"~"` (or `''` / `""` if empty strings are meant to count as unset) as empty branch values, and compare `bare(branch.value)` only against `claim.featureBranch`.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/scripts/loop/claim.ts:95`
EVIDENCE: `unusableBranch` normalizes ref lines with `line.replace(/^.*refs\/heads\//, "")`. Because `.*` is greedy, an existing branch whose name contains `refs/heads/` is truncated to the segment after the last `refs/heads/`. In a scratch repository with local branch `foo/refs/heads/bar`, `cli.ts claim --feature-branch foo/refs/heads/bar` passed `unusableBranch`, advanced `origin/main`, and exited 2 at `git switch` (`fatal: a branch named 'foo/refs/heads/bar' already exists`); claiming `foo/refs/heads/bar/baz` also advanced `origin/main` and failed at `git switch`; claiming `bar` was falsely refused with `bar already exists`.
PROPOSAL: Strip only the leading ref prefix (`line.replace(/^(?:[0-9a-f]+\t)?refs\/heads\//, "")` or non-greedy `/^.*?refs\/heads\//`) so branch names containing `refs/heads/` stay intact.
```

## State

Locally complete. The third review's three findings are answered in this commit. No independent reviewer has read the
final difference; the check of it is described under Reviews. Main is merged in at
`ea1b1205` with plugin version 0.60.6. That merge changed no script or test of this repair; it only added paragraphs of
[#441](https://github.com/michielvha/vh-adlc/pull/441) and [#453](https://github.com/michielvha/vh-adlc/pull/453) to the
two reference pages this repair also edits.
