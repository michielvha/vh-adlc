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
`plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/references/loop-settings.md`,
`plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md`,
`tests/vh-adlc/loop/rungs.test.ts`, `tests/vh-adlc/loop/cli.test.ts`,
`tests/vh-adlc/direct-operation-compatibility.test.ts`, the version in both plugin manifests and this record.

Verification inputs: `plugins/vh-adlc/scripts/loop/git-paths.ts`, `plugins/vh-adlc/scripts/loop/merge.ts` and
`plugins/vh-adlc/scripts/ownership/`. The version lines and `vh-adlc.lock.json` are not review inputs. The
manifests hold the placeholder `0.999.0` until this branch is next to land; `check` runs again after that.

Proposed change:

- F-07: on a finished review, the `review` command writes the records to a read-only file under the temporary
  directory and returns `records_file` and `records_sha256`. The review skill passes that file to
  `review check` unchanged. When the file cannot be written, the outcome says so in `records_file_error`.
- F-08: at the completion stage, before and after a merge, a staged, unstaged or untracked file that Git does
  not ignore leaves every rung `not run`, and the reason names the files. A recorded procedure result or an
  `--allow` does not change that. The task stage reports such files under `uncommitted`.
- F-10: the claim replaces whole frontmatter fields, folded values included. The result is parsed and must equal
  the original with only `status`, `status_description` and `branch` changed. A document that is not `planned`,
  names another branch or cannot be edited that way is refused with exit 3, before the writer reservation.
  A status other than `planned` used to end in exit 2.

Limits:

- On a host route the storing agent still writes the compared file, so that check finds copying slips only.
  The digest is not stored in the document.
- The worktree is read once, before the first rung. A rung that writes files does not stop the next one.
- The claim does not run `gate in-progress`. The implement skill runs it first, and doing it here would need the
  binary and pin as new required options.

Required checks: Each regression test fails on the task base and passes with the change. The focused suites
below pass. CI passes on the exact head. One independent review covers the exact commit.

## Evidence

Conventions: `vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this
record.

- `loop/cli` and `loop/rungs` from this change, run on the task base source: 51 pass, 16 fail. The 16 are the
  regression tests: two for F-07, four for F-08 and ten for F-10. With the change all pass.
- F-10 covers eleven frontmatter forms against a scratch remote. Seven are claimed and read back with only the
  three fields changed. Four are refused with the document, the remote and the branches untouched. The form that
  names the same branch passes on the task base too.
- `bun test --timeout 60000` in `tests/vh-adlc/` on `loop/cli`, `loop/rungs`, `loop/claim`, `loop/merge`,
  `loop/review-route`, `loop/review-scope`, `ownership/`, `check`, `direct-operation-compatibility`,
  `bounded-spec-review`, `proportional-review` and `criterion-verdict-review`: 492 pass, 0 fail.

## Reviews

## State

Review pending: the source is ready and no independent review has run.
