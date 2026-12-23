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

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`. Main at `64899672` was merged in later, so
`git diff 64899672...HEAD` shows this task's changes alone.

Affected paths:

- `plugins/vh-adlc/scripts/triage/owned-process.ts` and the new `plugins/vh-adlc/scripts/triage/macos-processes.ts`
- `plugins/vh-adlc/scripts/loop/review-route.ts`
- `plugins/vh-adlc/references/loop-settings.md` and `plugins/vh-adlc/references/review-protocol.md`
- `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`: 0.57.8, the number assigned for this change
- `tests/vh-adlc/triage/owned-process.test.ts`, `tests/vh-adlc/loop/review-route.test.ts`, the new
  `tests/vh-adlc/loop/run-review-script.test.ts` and `tests/vh-adlc/evidence/macos-review-boundary/run-review.sh`
- this record and its retained check output

Verification inputs: those files, `tests/vh-adlc/loop/owned-process.test.ts`, `tests/vh-adlc/loop/cli.test.ts`,
`tests/vh-adlc/loop/lenses.test.ts`, `tests/vh-adlc/loop/review-scope.test.ts`,
`plugins/vh-adlc/scripts/docs-drift/owned-process.ts` and Bun 1.4.5.

Proposed change:

- Cleanup asks the macOS kernel instead of `ps`. It finds and stops a process whose environment, not its
  arguments, holds this run's random marker. Only the client and what it starts are given that marker. The
  kernel hides the environment of Apple's own binaries, so a process that started after the client, lost its
  parent and shares the controller's coalition is listed as unattributed when it is still there after the reap
  window. It blocks confirmation and is never signalled. So does a process the kernel won't describe, or a
  host that refuses the scan. The process list is read again until no newly listed process is lost, and
  counts as unavailable after 20 rounds.
- The route leaves a review pending before the CLI starts when `HOME` is empty or relative.
- The link check reads the index and `HEAD` after the worktree walk, and one that is missing or not a
  regular file is a retry. The script
  takes the log of the attested thread or fails. Both refuse a session directory they can't search completely.

Known limits: a process that another program in the same terminal or app detached during the run also leaves
cleanup unconfirmed, because nothing tells the two apart. A process handed to launchd, for example with
`launchctl submit`, leaves the coalition and is not seen; the feature document already lists deferred
execution as outside the boundary. Cleanup signals by process ID, as it did before and as it does on Linux, so
an ID reused in the instant between the scan and the signal could reach another process.

Required checks, on macOS outside any sandbox: `bun test tests/vh-adlc/triage/owned-process.test.ts
tests/vh-adlc/loop/owned-process.test.ts tests/vh-adlc/loop/review-route.test.ts
tests/vh-adlc/loop/run-review-script.test.ts tests/vh-adlc/loop/cli.test.ts tests/vh-adlc/loop/lenses.test.ts
tests/vh-adlc/loop/review-scope.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes, the docs-drift
and docs-impact typechecks pass, and hosted CI passes, Linux checker included, on the last commit that changes
more than this record.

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

After R-1, failing first: a failed marker scan returned an empty list, and an unreadable session directory
still gave `ready` in the route and exit 0 in the script. At `c039f7c4903ecef959d18664dfdb4b2e7eddc680`, clean
tree, outside any sandbox, all required files gave 248 pass, 5 skip, 0 fail, and both typechecks exited 0.

The first version of the refused-scan test denied all of `process-info*`. That crashed Bun three times with
"BUG IN LIBDISPATCH: Unable to get the unique pid", and each crash left a `curl` upload behind. The same
profile crashes Bun with the task base's cleanup code too, so the cleanup change is not the cause. The test now
denies only `process-info-listpids` and turns Bun's crash upload off.

Hosted CI at `c039f7c4` failed one new macOS test. GitHub's runner shows the environment of `/bin/sleep`, so
cleanup found and stopped a process the test expected to survive. `8b91e4c1` makes the test check that cleanup
is confirmed only when that process is gone; against the task base's cleanup code it still fails.

At `67f0ad14696546e6eb063e1706f40c8af1225bbf`, which merges main, the required local files gave 266 pass, 5 skip,
0 fail. [Hosted CI](https://github.com/michielvha/vh-adlc/actions/runs/50977355629) passed every job on that
commit: 1501 pass, 2 skip on macOS and 5168 pass, 34 skip on Linux. The macOS job ran the four macOS cleanup
tests; the Linux job ran the marker and PID namespace cleanup tests, the `HOME`, index and session-log tests and
the script tests. The review-route tests that need `sandbox-exec` run only locally, outside any sandbox.

After the pending R-2 attempt, failing first: the marker scan listed a process that had the marker only in its
arguments, and the link check passed a symlinked index. The rescan test failed because the function was new. With
the scan from `9f69426a` put back, a full cleanup sent SIGTERM to an unrelated process that names the marker in
its arguments; with the fix it survives.

At `6a4a97c8a6f839c13d4fe98080280df307ae3fe0`, clean tree, outside any sandbox, the required files gave 269
pass, 5 skip, 0 fail and both typechecks exited 0
([output](macos-review-boundary-fail-closed/checks-6a4a97c8.txt)). [Hosted CI](https://github.com/michielvha/vh-adlc/actions/runs/50985091854) passed every job on that
commit: 1504 pass, 2 skip on macOS and 5169 pass, 36 skip on Linux. Only this record and that output
change after it.

Three boundary tests changed their expectation from `ready` to pending: their late writer is still running when
the review ends, which cleanup can now see. They still prove that the write is refused. The five skips in
`loop/owned-process.test.ts` remain on macOS: its probe uses `/bin/sleep`, whose marker is hidden.

## Reviews

### R-1

Target: `969b0d3ef4c979510ee9f79d7ea5114690061946`, through the `implementation_reviewer` route of `.vh-adlc/loop.yaml` with
this branch's own boundary code and the maintenance-review instructions.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol` (thread `01a29c00-c76b-7070-881b-47b21db326a2`).
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/triage/macos-processes.ts:28-30, 80-89
EVIDENCE: Process enumeration and environment inspection can discard failures. The cleanup decision consequently lacks proof that its observations are complete.
PROPOSAL: Preserve an explicit unknown state for incomplete observations and prevent cleanup confirmation until the required observations succeed.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: plugins/vh-adlc/scripts/loop/review-route.ts:328 and tests/vh-adlc/evidence/macos-review-boundary/run-review.sh:55-57
EVIDENCE: Both session-log discovery paths discard directory traversal errors. A partial search cannot establish that the matching transcript is unique.
PROPOSAL: Require successful transcript discovery before accepting attestation. Test traversal failures using temporary fixtures.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/macos-review-boundary-fail-closed.md:54-81
EVIDENCE: Required verification remains incomplete. Independent checks on Bun 1.4.5 passed:
  - Owned-process tests: 17 passed, 5 skipped, with the sandbox-dependent test excluded.
  - Transcript-selection tests: 3 passed. All three failed against the task base.
  - Package checker: 97 passed after restoring the original origin/main reference in a temporary clone.
  - Selected CLI, lenses and review-scope tests: 33 passed.
  - Both required typechecks passed.
  - Two direct protected-metadata checks passed.

  The full review-route suite, sandbox-dependent CLI and integration tests, denied-scan test, and hosted CI including Linux verification remain unverified. The reviewed checkout remains clean.
PROPOSAL: Obtain the outstanding execution evidence against the exact revised commit before completing maintenance.
```

Applied in `c039f7c4`: F-01 by making a failed or cut-off process list an explicit `unavailable`; a single
unreadable environment stays covered by the unattributed scan. F-02 in the route and the script. F-03 by the
runs under Evidence and hosted CI.

### R-2: pending, not a stored review

A second run at `9f69426ac896e99ed03a3373900dcd1a4ed472bb` ended `pending`: "model attestation failed: the
Codex session log records several models". Every turn was served by `gpt-6.2-sol`; the other name,
`codex-auto-review`, came from Codex's own approval checker in the same log. The route stores nothing in that
case, so this is no review, and no records are kept here. Its reply raised four findings, which were taken as
information:

- F-01, the marker scan also matched process arguments, so cleanup could signal a process it doesn't own: fixed
  in `b998e776` by reading the environment part only, with a full-cleanup test in `6a4a97c8`.
- F-02, a process that exits during the scan could hide a child: fixed in `b998e776` by listing again until the
  scan settles, else `unavailable`.
- F-03, an index that isn't a regular file passed the link check: fixed in `b998e776`.
- F-04, the output of the unsandboxed run wasn't kept: kept for `6a4a97c8` (Evidence).

No independent review covers `b998e776` or `6a4a97c8`. These fixes land in one batch with other changes to the
review route, and the review of that batch must cover them.

### Points for the batch reviewer to attack

- Cleanup stops only what this run started (`environmentOf` and `processesWithEnvironment` in
  `macos-processes.ts`, `stopMarked` in `owned-process.ts`). Look for a reply layout, such as empty arguments or a
  wrong argument count, that makes an argument read as environment. The process ID reuse under Known limits is
  the one accepted gap.
- The listing loop ends in `unavailable` when it doesn't settle (`collectProcesses`). Look for a survivor that no
  round lists, and for a path where an unsettled or failed scan still gives `confirmed: true`.
- A symlinked, moved or missing index or `HEAD` never passes (`protectedLinkCheck`). Look for a move between the
  worktree walk, this check and the snapshot, and check that the batch's edits keep this check after the walk.
- `unattributed` processes are reported and never signalled.

## State

Not complete: independent review is pending and moves to the batch. The branch is frozen at the commit that adds
this text; no pull request is opened from it.
