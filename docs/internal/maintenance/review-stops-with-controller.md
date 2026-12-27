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
  and lets queued signals run after the final snapshot and scratch cleanup, before
  saving or reporting a ready review.
- `plugins/vh-adlc/scripts/loop/review-route.ts` lets queued signals run before
  spawning the reviewer. It discards a cancelled reply, reports known surviving
  PIDs, and removes the review's scratch files.
- `plugins/vh-adlc/scripts/triage/owned-process.ts` handles cancellation through
  its existing timeout shutdown path.
- `tests/vh-adlc/loop/cli.test.ts` checks all three signals, stops a helper in the
  reviewer's group, checks that a process with a different marker survives, and
  sends SIGTERM during the initial and final snapshots.
  `tests/vh-adlc/loop/review-route.test.ts` cancels a review during cleanup after
  the reviewer has returned a valid reply and checks the surviving PID is reported.
- `tests/vh-adlc/triage/owned-process.test.ts` checks that cancellation at startup
  reaps a direct macOS child whose environment is hidden.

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

On Linux with Bun 1.4.3, the five affected test files reported 240 passes,
31 macOS skips, and zero failures. Each of the three active-review signal cases
passed ten consecutive runs. The same-group helper case still needs a native
macOS run.

## Known limits

- SIGKILL bypasses controller cleanup. Reviewer processes and temporary files
  can remain.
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
| 4 | Worktree | |

## State

The maintainer accepted the earlier behavior and requested the shared timeout
shutdown path. The simplified change is in the worktree and awaits review.
