# Maintenance: a completion rung needs committed work

## Definition

Outcome: A verification rung no longer passes at the completion stage on work that is in no commit. This
repairs F-08 of the [gate correctness review](../analysis/loop-gate-correctness.md), tracked in
[#438](https://github.com/michielvha/vh-adlc/issues/438).

Preserved contract: `references/loop-settings.md` says every applicable rung passes at the commit being pushed
or delivered. A clean worktree keeps its results, the task stage still runs before the task's commit, and
`merge-eligibility` keeps its own check.

Task base: `1fe9cc3529ea45badadad1b47c4e6efaa3d3e3e1`.

Affected paths: `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`,
`plugins/vh-adlc/references/loop-settings.md`, `tests/vh-adlc/loop/rungs.test.ts`, the version in both plugin
manifests and this record.

Verification inputs: `plugins/vh-adlc/scripts/loop/git-paths.ts`, `plugins/vh-adlc/scripts/loop/merge.ts` and
`tests/vh-adlc/loop/cli.test.ts`.

Proposed change:

- At the completion stage, before and after a merge, a staged, unstaged or untracked file that Git does not
  ignore leaves every rung `not run`, and the reason names the files. A recorded procedure result or an
  `--allow` does not change that.
- The task stage reports such files under `uncommitted`.

Limit: The worktree is read once, before the first rung. A rung that writes files does not stop the next one.

Required checks: Each regression test fails on the task base and passes with the change. `loop/rungs`,
`loop/cli`, `loop/merge` and `check` pass. CI passes on the exact head. One independent review covers the exact
commit.

## Evidence

Conventions: `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`; prose edited with
`guides/humanize-prose.md`. Host: macOS, Bun 1.4.5. Results are for the source in the commit that adds this
record.

- The four new tests run the command in a scratch repository. On the task base source all four fail: the
  uncommitted fix, the untracked file and the worktree-only repair after a merge each let the stage advance.
  With the change they pass, and an ignored file does not stop the stage.
- `bun test` on `loop/rungs`, `loop/cli`, `loop/merge` and `check` (`tests/vh-adlc/*.test.ts`,
  `--timeout 60000`) gives 210 pass, 0 fail.

## Reviews

## State

Review pending: the source is ready and no independent review has run.
