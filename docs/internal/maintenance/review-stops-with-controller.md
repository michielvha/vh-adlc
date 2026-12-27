---
issue: https://github.com/michielvha/vh-adlc/issues/443
---

# Maintenance: stop a review with its controller

## Definition

When SIGTERM, SIGINT, or SIGHUP interrupts the controller, it stops the reviewer
and removes the review's temporary files, including the private clone or export.
The controller checks for signals queued during preparation before it starts
the reviewer.
An interrupted review returns `pending` and saves no records.

Cancellation uses the same shutdown as a timeout. The controller sends SIGTERM
and then SIGKILL to the process group it created for the reviewer. On Linux, it
also stops remaining processes whose environment carries this run's owner marker.

The task base is `7c54393ccacb148d2e67fd93c5538cf2ab3fac0e`.

### Affected paths

- `plugins/vh-adlc/scripts/loop/cli.ts` turns controller signals into cancellation
  and lets queued signals run before reporting an outcome or saving records.
- `plugins/vh-adlc/scripts/loop/review-route.ts` lets queued signals run before
  spawning the reviewer and passes cancellation to the shared process runner.
  It discards a cancelled reply, reports known surviving PIDs, and removes the
  review's scratch files.
- `tests/vh-adlc/loop/cli.test.ts` checks all three signals, stops a helper in the
  reviewer's group, checks that a process with a different marker survives, and
  checks interruption during both snapshots and private clone setup.
  `tests/vh-adlc/loop/review-route.test.ts` cancels a review during cleanup after
  the reviewer has returned a valid reply and checks the surviving PID is reported.

Verification inputs include the command-route settings and the native process
boundary selected by the review route.

Required checks include the regression tests against the task base and the fix,
and the affected CLI, review route and process tests.

## Evidence

On the previous branch head, SIGTERM during the initial snapshot returned
`pending` after launching the reviewer. The fixed route returns `pending`
before the launch. SIGTERM during the final snapshot returns `pending` without
saving records. Both cases leave the temporary directory empty.

The cancellation test for unconfirmed cleanup previously showed no surviving
PID. It now reports the PID and discards the reply.

On the earlier implementation, the Linux CLI tests recorded only individual PID
targets for SIGTERM and SIGINT. SIGHUP left the reviewer and scratch files
behind. With the shared shutdown path, all three cases signal the owned group,
return `pending`, and leave the scratch directory empty. The SIGINT case also
checks that the reviewer's same-group helper stops.

In an earlier local run on Linux with Bun 1.4.3, the five affected test files
reported 240 passes, 31 macOS skips, and zero failures. Each of the three
active-review signal cases passed ten consecutive runs. The same-group helper
case still needs a native macOS run.

On Linux with Bun 1.4.3, SIGINT that also stopped Git returned exit 2 during
both snapshots before the fix. During clone setup it returned `pending` with
a Git error. All three cases now return `pending` with the signal as the reason,
exit 3, and an empty scratch directory.

A local Linux run with the CI-pinned Bun 1.5.0 covered the CLI, review route,
and shared process tests. It reported 225 passes, 30 macOS skips, and zero
failures. Each new SIGINT case passed ten consecutive runs on that version.

## Known limits

- SIGKILL bypasses controller cleanup. Reviewer processes and temporary files
  can remain.
- On Linux with Bun 1.4.3 and 1.5.0, registering the SIGHUP handler overrides the
  ignored signal inherited from `nohup`. A review started with `nohup` can still
  be cancelled by SIGHUP.
- On Linux, a process that clears its marker can survive outside the reviewer's
  PID namespace. The OS can also reuse a PID between the marker scan and the
  signal. Linux tears down the reviewer's namespace when its init exits.
- On macOS, a helper that leaves the reviewer's process group can survive and
  leave cleanup unconfirmed, as it can after a timeout.

## Reviews

| Round | Commit | Result |
|---|---|---|
| 1 | Unpublished | One blocking finding, resolved. |
| 2 | Unpublished | Two blocking findings, resolved. |
| 3 | Unpublished | One finding about generated files in the history, resolved. |
| 4 | `5c67d6e605733ddbc7e44d172f546ab0bebac424` | One finding: a Git command that the same signal interrupts was reported as an error. Resolved. |
| 5 | `364d6cc3a3907f290e76b7c4a65e0ce1e6285365` | Clean. |

The results are as the session that ran the reviews reported them.

## State

Reviewed, and read by the orchestrating session at `364d6cc3`. After it only this record changed. CI on the head decides, with
its macOS job as the first native run of the helper case.
