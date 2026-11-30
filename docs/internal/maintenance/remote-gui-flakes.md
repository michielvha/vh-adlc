---
issue: https://github.com/michielvha/vh-adlc/issues/188
---

# Maintenance: repair three causes of remote-gui CI failures

## Definition

Outcome: repair the start failure on the X socket, the connection reset in
`TestDaemonReplacementRevokesTheSession` and the unordered reports of the phone test. The workstream
orchestrator narrowed its own brief to these on 2026-11-30. The owner had approved fixing the flaky
remote-gui tests without asking for every cause in one PR. The focus failure before the first tap, the
Firefox framebuffer failure and the 30 second start timeout are not diagnosed and stay on #188, which stays
open.

Preserved contract: a browser start reports ready only once its X server can be used. After a daemon
replacement no request is granted access, and the guard denies it. The phone test still requires every
typed code point and the exact key frames.

Task base: `e0a651b4ac651e0484ff785a405a114274f6089c`.

Affected paths:

- `plugins/remote-gui/internal/session/listener.go`
- `plugins/remote-gui/internal/session/listener_test.go`
- `plugins/remote-gui/internal/session/identity_test.go`
- `tests/remote-gui/mobile.e2e.test.js`
- `plugins/remote-gui/plugin.json`, `plugins/remote-gui/.claude-plugin/plugin.json` and
  `tests/remote-gui/package.test.ts`: the version, 0.5.0 to 0.5.1. Directed by the workstream
  orchestrator because product code changes; the owner approves it with the merge. The delivery
  convention at the pin makes a `fix` a patch, and that is the size used. It names no rule for a plugin
  manifest, and the CI `version` job versions the repository, not this manifest

Verification inputs: those files, `plugins/remote-gui/go.mod`, `plugins/remote-gui/.golangci.yml`,
`tests/remote-gui/bun.lock` and `.github/workflows/ci.yml`.

Proposed change:

1. The display readiness check requires the listening file socket, not the abstract one.
2. `TestDaemonReplacementRevokesTheSession` retries a reset, EOF or 403 inside its existing 15 seconds
   and ends on the guard's 410. Any other answer, including 200, fails at once.
3. The phone fixture sends its reports one at a time, so an older value can't arrive last. The focus
   failure before the first tap leaves a screenshot and its pointer frames.

Required checks:

- `go build ./cmd/remote-gui`, `go test -race ./...`, `go vet ./...`, golangci-lint v2.15.0
  `config verify` and `run`, and `go mod tidy -diff` in `plugins/remote-gui`.
- `bun test tests/remote-gui`, and the remote-gui CI job on the pushed commit.

Outside this task: the cookie test and its accepted spec (#163), the lost first-use character (#243,
the cause found for #188's U+0301 failure), #241 and #244.

## Evidence

Observed 2026-11-29 on sw-dev (Linux, 20 CPUs, go1.27.4, Chrome 158.0.8127.88, x11vnc 0.9.16, tools
unpacked in a scratch directory) unless a row says otherwise.

Cause 1, run 46274708619. Xvfb listened on the abstract socket 1.2 to 1.6 ms before it bound the file in
3 of 3 traces. `TestOwnsUnixListenerNeedsTheListeningFileSocket` failed on both earlier stages without
the fix and passes with it (20 of 20). Real starts, one at a time: 100 of 100 on main and 100 of 100
fixed, so the plain loop doesn't separate them. With strace holding the stage open for 200 ms in the
real Xvfb, 20 starts each: main failed 17 (abstract only) and 20 (bound, not listening); the fixed
build failed 0 and 0.

Cause 2, run 46102592683. With a probe sending extra requests, 30 runs of the old test failed once with
the CI error, and 4 requests begun after `cleanup-pending` was recorded ended in a reset or EOF. With
the supervisor closing its server before recording the state, in scratch only, that count was 0 in 30
runs. Under the same probe the new test passed 100 of 100; one run's own request was dropped. A guard
that answers 200 fails it at once. A guard that answers only 403 fails it at 15 seconds.

Phone fixture. In a rig with Xvfb, x11vnc and Chrome, 14 unordered posts arrived late in 8 runs of 18
trials. On 2 CPUs the phone test failed 4 of 40 before the change, 2 of them on the missing emoji, and
4 of 60 after it, none on the value assertion. A later
interleaved comparison of main's test and the branch's, 2 CPUs, same fixed binary, load 4 to 6, 60 runs each:
2 failures on each side and none on the value assertion, so this comparison neither shows the ordering
change helping nor harming. Its 4 failures were main's test: "visible prompt was only cleared after expiry" and
"corrected address did not load"; the branch's: "held reply was only checked after expiry" twice. The focus diagnostic
was added after the 60-run loop above. With it the test
passed 3 of 3, and with the click report suppressed it failed with the pointer frames and a screenshot.
The remaining failures (2 "no focused address bar", 2 "corrected address did not load") are not
diagnosed and are not among the CI failures read for #188.

Not fixed here. A character missing from the remote keymap is sometimes lost on first use: 4 of 48
trials, against 0 of 48 for repeats and 0 of 48 for plain letters. The CI losses of U+0301 (4 runs read) sit in
the middle of the text, which ordering can't cause.

Not diagnosed: "the remote page did not receive focus before the first tap", the Firefox "native browser
does not match framebuffer" failure and the 30 second start timeout. None was reproduced.

Other checks on sw-dev, outside any sandbox. At `25bf5536`: `go build ./cmd/remote-gui`, `go vet`,
`go mod tidy -diff`, golangci-lint v2.15.0 `config verify` and `run` (0 issues) and
`bun test tests/remote-gui` (11 pass, 47 skipped, 0 fail). At `cafc2daa`'s Go source: the daemon test passed
20 of 20, a 410 with another body failed it, and `go test -race -count=1 ./...` passed except
`internal/state`. CI run 46320107779 at `886dfe64`: the remote-gui job passed.
CI run 46322435974 at `f0af0ab5`: the remote-gui job failed at `mobile.e2e.test.js:348`, waiting 5.5 s for an
editable-field reply; the other jobs passed. Neither side of the comparison hit that. The fixture's reports are sent
from the phone page's entry field, the cover and resize handlers, and the test waits there on a request the viewer
makes, so no path was found from the change to it. It is recorded on #188 as another intermittent failure. The
phone test and the product code it uses are the same at `886dfe64`, where the job passed.
`go test -race ./internal/state` fails on this host in `TestSocketLeasePreservesAReplacedPath`, 11 of 20
here and 15 of 20 on main's source (#244). The opt-in browser suites other than the phone test ran
only in CI.

## Reviews

### R-1

Target: `0ae4c568fce845957911b2c98c122b0ff38ad5d2`. Operator run authorised by the workstream
orchestrator: a fresh private clone on sw-dev, `codex exec -m gpt-6.2-sol -s workspace-write`, which left
the clone clean at that commit.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/remote-gui-flakes.md:9` and `:65`, requested outcome and phone evidence
EVIDENCE: Issue #188 records failures at the first-tap focus assertion, including run `46027026365`, and at the Firefox framebuffer assertion in run `46090756504`. The record leaves both causes undiagnosed. The focus change at `tests/remote-gui/mobile.e2e.test.js:221` adds diagnostics. The ordered POSTs address stale fixture reports, and the record supplies no link between those reports and either failure. [Focus report](https://github.com/michielvha/vh-adlc/issues/188#issuecomment-7223098393) · [Firefox report](https://github.com/michielvha/vh-adlc/issues/188#issuecomment-7231634397)
PROPOSAL: Keep the task pending until the remaining in-scope failures are diagnosed and their bounded fixes verified, or obtain owner approval to narrow the outcome.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/remote-gui-flakes.md:38`, required checks
EVIDENCE: On a scratch export of `0ae4c568fce845957911b2c98c122b0ff38ad5d2`, the build passed with VCS stamping disabled, as did vet, tidy, and both lint checks using a binary built from the cached v2.15.0 source. Bun reported 11 passes and 47 skips, including the phone test. The full uncached Go race run failed, with `TestPublicLifecycle` blocked by the sandbox's localhost socket restriction. The targeted listener test stopped at `setsockopt: operation not permitted` with both versions of `listener.go`. The daemon test stopped at fixture startup with both versions of `identity_test.go`. No remote-gui CI result for the exact commit was verified.
PROPOSAL: Run the affected regressions on a host that supports their sockets and browsers. Capture the expected failures with the fixes removed, then record the required suite and remote-gui CI results for the exact candidate commit.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/remote-gui/internal/session/identity_test.go:263`, post-replacement probe
EVIDENCE: The probe sends a bare `GET http://localhost/` over the Unix socket. The tailnet proxy rejects that request during origin validation even while the original daemon is healthy, because the request has neither trusted Serve ingress nor an authorized session. The test also follows redirects by default and accepts any terminal 410, while the guard's response at `plugins/remote-gui/internal/session/daemon.go:404` has the distinct body `session cleanup pending`.
PROPOSAL: Show that the probe can reach the app through the authorized path before replacement and loses access afterward. Disable redirect following and assert the guard-specific denial when checking listener takeover.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/remote-gui-flakes.md:18`, affected paths
EVIDENCE: Commit `0ae4c568` changes both plugin manifests to `0.5.1` and changes the packaging test to require it. The record attributes the version change to the workstream orchestrator, while the supplied owner authorization covers diagnosis and repair of the CI failures. The task-base diff also includes three spec changes inherited from `origin/main` through `39c37064`. Those spec changes disappear when comparing the target with the merge's second parent.
PROPOSAL: Exclude the version bump from the repair target or obtain explicit owner authorization for it. Record the upstream merge separately so the task's authored changes are clear when reviewing the full task-base diff.
```

Disposition. F-03: the probe no longer follows redirects and requires the guard's own message; the missing
authorized client is #241. F-04: main was merged into the branch at `39c37064`, so the task-base diff also
shows main's spec commits; the authored changes are the listed paths. The version is orchestrator-directed, as the Definition now says. F-01: the Definition is
narrowed, as it says. F-02: the reviewer's sandbox blocked sockets; the failing-first runs are in Evidence
and ran outside it, and the final commit's CI run supplies the suite.

## State

Active: R-1 has open findings. A renewed review of the final commit is needed.
