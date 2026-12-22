# Maintenance: fail closed in the macOS review boundary and process cleanup

## Definition

Outcome: on macOS, an unknown is never reported as confirmed, absent or allowed. This covers three issues:

- [#186](https://github.com/michielvha/vh-adlc/issues/186): cleanup reports `confirmed: true` while a
  detached process is still running, because the marker scan never finds one.
- [#201](https://github.com/michielvha/vh-adlc/issues/201): an empty `HOME` leaves the credential
  read-deny list empty. The issue proposes a fallback to the account's home. The direction given for this
  work on 2026-12-22 replaces that: refuse the run.
- [#194](https://github.com/michielvha/vh-adlc/issues/194): an index moved away during the link check reads
  as absent, and `run-review.sh` picks the Codex session log by time and commit.

Preserved contract: `confirmed` already means that nothing the client started remains, and
[loop settings](../../../plugins/vh-adlc/references/loop-settings.md) already promises refused reads of the
listed credential stores and a retry when a protected file disappears. The boundary only gets stricter: no
new exception, and nothing more a reviewer can read or write. Linux cleanup is unchanged. Two additions to
the output are optional fields: `unattributed` on an unconfirmed cleanup result, and `thread_id` on a
`ready` outcome of a `codex-session` route.

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`

Affected paths:

- `plugins/vh-adlc/scripts/triage/owned-process.ts` and the new `plugins/vh-adlc/scripts/triage/macos-processes.ts`
- `plugins/vh-adlc/scripts/loop/review-route.ts`
- `plugins/vh-adlc/references/loop-settings.md` and `plugins/vh-adlc/references/review-protocol.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: 0.57.8, the number assigned for this change
- `tests/vh-adlc/triage/owned-process.test.ts`, `tests/vh-adlc/loop/review-route.test.ts`, the new
  `tests/vh-adlc/loop/run-review-script.test.ts` and `tests/vh-adlc/evidence/macos-review-boundary/run-review.sh`
- this record

Verification inputs: those files, `tests/vh-adlc/loop/owned-process.test.ts`, `tests/vh-adlc/loop/cli.test.ts`,
`tests/vh-adlc/loop/lenses.test.ts`, `tests/vh-adlc/loop/review-scope.test.ts`,
`plugins/vh-adlc/scripts/docs-drift/owned-process.ts` and Bun 1.4.5.

Proposed change:

- Cleanup asks the macOS kernel instead of `ps`. It finds and stops a process whose marker is readable. The
  kernel hides the environment of Apple's own binaries, so a process that started after the client, lost its
  parent and shares the controller's coalition is listed as unattributed when it is still there after the reap
  window. It blocks confirmation and is never signalled. So does a process the kernel won't describe, or a
  host that refuses the scan.
- The route leaves a review pending before the CLI starts when `HOME` is empty or relative.
- The link check reads the index and `HEAD` after the worktree walk, and a missing one is a retry. The script
  takes the log of the attested thread or fails.

Known limits: a process that another program in the same terminal or app detached during the run also leaves
cleanup unconfirmed, because nothing tells the two apart. A process handed to launchd, for example with
`launchctl submit`, leaves the coalition and is not seen; the feature document already lists deferred
execution as outside the boundary.

Required checks, on macOS outside any sandbox: `bun test tests/vh-adlc/triage/owned-process.test.ts
tests/vh-adlc/loop/owned-process.test.ts tests/vh-adlc/loop/review-route.test.ts
tests/vh-adlc/loop/run-review-script.test.ts tests/vh-adlc/loop/cli.test.ts tests/vh-adlc/loop/lenses.test.ts
tests/vh-adlc/loop/review-scope.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes, the docs-drift
and docs-impact typechecks pass, and hosted CI passes on the pushed commit, Linux checker included.

## Evidence

Observed 2026-12-22 on macOS (Darwin 25.6.0, arm64) with Bun 1.4.5. Conventions:
`vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`; prose edited with `guides/humanize-prose.md`.

Baseline at the task base: the two `owned-process` test files and `review-route.test.ts`, 94 pass, 5 skip, 0 fail.

Failing first, with the new tests on the unfixed code:

- #186: with a readable marker, a hidden environment and a cleared environment, cleanup reported
  `confirmed: true` while the helper was alive. With the task base's `owned-process.ts` put back, those three
  tests and the refused-scan test fail and the other 11 pass.
- #201: with `HOME` empty in the request, relative, or empty in the controller, the outcome was `ready`.
- #194: a missing index gave `{}`. With two matching logs the script refused both, and with only another run's
  log it did not refuse that log.

With the #186 fix, `triage/owned-process.test.ts` passed ten runs in a row, 15 tests each. With all three
fixes, the seven files under Required checks other than `check.test.ts` gave 149 pass, 5 skip, 0 fail.

Three boundary tests changed their expectation from `ready` to pending: their late writer is still running when
the review ends, which cleanup can now see. They still prove that the write is refused. The five skips in
`loop/owned-process.test.ts` remain on macOS: its probe uses `/bin/sleep`, whose marker is hidden.

## Reviews

Pending.

## State

Active: independent review pending.
