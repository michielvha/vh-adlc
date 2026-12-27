---
issue: https://github.com/michielvha/vh-adlc/issues/443
---

# Maintenance: stop a review with its controller

## Definition

When SIGTERM or SIGINT interrupts the controller, it stops the direct reviewer
and removes the review's temporary files, including the private clone or export.
The controller checks for signals queued during preparation before it starts
the reviewer.
An interrupted review returns `pending` and saves no records.

On Linux, shutdown signals target individual processes whose environment shows
this run's owner marker. On macOS, the controller signals the direct child
through the handle from the spawn that set the marker.

The task base is `7c54393ccacb148d2e67fd93c5538cf2ab3fac0e`.

### Affected paths

- `plugins/vh-adlc/scripts/loop/cli.ts` turns controller signals into cancellation
  and lets queued signals run after the final snapshot and scratch cleanup, before
  saving or reporting a ready review.
- `plugins/vh-adlc/scripts/loop/review-route.ts` lets queued signals run before
  spawning the reviewer. It discards a cancelled reply, reports known surviving
  PIDs, and removes the review's scratch files.
- `plugins/vh-adlc/scripts/triage/owned-process.ts` uses the child handle on
  macOS, even if the kernel hides the child's environment. The process scan in
  `macos-processes.ts` reports possible descendants.
- `tests/vh-adlc/loop/cli.test.ts` checks both signals with script reviewers and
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

On Linux with macOS process reads mocked to hide the child environment, the
previous shutdown returned `reaped: false`. Shutdown through the spawn handle
reaped the child in ten consecutive runs. The native macOS case still needs a
run on a Mac.

The six affected test files ran on Linux with Bun 1.4.3. The run reported 274
passed, 31 macOS-only skips, and 0 failed. Both snapshot cases, both CLI signal
cases, and the cleanup diagnostic passed ten consecutive runs each.

## Known limits

- SIGKILL and SIGHUP bypass controller cleanup. Reviewer processes and
  temporary files can remain. Recovery after SIGKILL is open.
- On Linux, a process that clears its marker can survive outside the reviewer's
  PID namespace. The OS can also reuse a PID between the marker scan and the
  signal. Linux tears down the reviewer's namespace when its init exits.
- On macOS, ownership of the direct child comes from the spawn that set the
  marker. The controller cannot recheck the environment of every executable.
  Descendants can survive cancellation and leave cleanup unconfirmed.

## Reviews

| Commit | Reviewer | Result |
|---|---|---|

## State

Local change awaiting review.
