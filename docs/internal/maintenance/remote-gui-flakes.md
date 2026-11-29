---
issue: https://github.com/michielvha/vh-adlc/issues/188
---

# Maintenance: find the causes of the remote-gui CI failures

## Definition

Outcome: find the cause of each remote-gui CI failure recorded on #188 and #163 and repair the ones
that are bounded maintenance.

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
  `tests/remote-gui/package.test.ts` (the version, 0.5.0 to 0.5.1, set by the workstream orchestrator)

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
4 of 60 after it, none on the value assertion. The focus change was then made and the test passed 3 of 3.
The remaining failures (2 "no focused address bar", 2 "corrected address did not load") are not
diagnosed and are not among the CI failures read for #188.

Not fixed here. A character missing from the remote keymap is sometimes lost on first use: 4 of 48
trials, against 0 of 48 for repeats and 0 of 48 for plain letters. The CI losses of U+0301 (4 runs read) sit in
the middle of the text, which ordering can't cause.

Not diagnosed: "the remote page did not receive focus before the first tap", the Firefox "native browser
does not match framebuffer" failure and the 30 second start timeout. None was reproduced.

Other checks, on the branch at `25bf5536`: `go vet`, `go mod tidy -diff`, golangci-lint (0 issues),
`bun test tests/remote-gui` (11 pass, 47 skipped, 0 fail) and `go test -race ./internal/session` passed.
`go test -race ./internal/state` fails on this host in `TestSocketLeasePreservesAReplacedPath`, 11 of 20
here and 15 of 20 on main's source (#244). The full module test and the opt-in browser suites were not run.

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
shows main's spec commits; the authored changes are the listed paths. The version change and F-01 await the
orchestrator. F-02: the reviewer's sandbox blocked sockets; the failing-first runs are in Evidence and ran
outside it.

## State

Active: R-1 has open findings. A renewed review of the final commit is needed.
