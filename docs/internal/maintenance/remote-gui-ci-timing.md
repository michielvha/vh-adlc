---
issue: https://github.com/michielvha/vh-adlc/issues/246
---

# Maintenance: repair three intermittent remote-gui CI failures

## Definition

Outcome: the remote-gui CI job stops failing on three intermittent causes, each fixed in the test or the
product and never by a retry, a skip or a looser assertion. The workstream orchestrator assigned them on
2026-12-05:

- [#246](https://github.com/michielvha/vh-adlc/issues/246): the phone test's first click on the page is
  sent but not received.
- [#251](https://github.com/michielvha/vh-adlc/issues/251): `viewer automatic sizing: chromium` misses
  automatic size request 2.
- [#250](https://github.com/michielvha/vh-adlc/issues/250):
  `TestFailedForwardRemovalKeepsDeniedPortReserved/supervisor` fails with `tailscale-localapi-failed`.

Preserved contract: no product code changes. The phone test still requires that a click on the page
reaches it before the first tap. The sizing test still requires a debounced burst, no request while one
is in flight and the same request values. The fake tailscaled still exposes each forward on the port the
client chose, over HTTPS from an authority the session trusts, and still refuses a removal while
`deny` is set.

Task base: `b7aea331fd1e22178a877110b2092c46771d8c33`.

Affected paths:

- `tests/remote-gui/mobile.e2e.test.js`
- `tests/remote-gui/viewer-page.e2e.test.ts`
- `plugins/remote-gui/internal/session/tailnet_integration_test.go`
- this record

Verification inputs: those files, `plugins/remote-gui/go.mod`, `plugins/remote-gui/.golangci.yml`,
`tests/remote-gui/bun.lock` and `.github/workflows/ci.yml`.

Proposed change:

1. The phone test's bootstrap page reports readiness once load has run and a frame has rendered after it.
   The test waits for that report, where it used to wait for the fixture to serve the page, before it
   presses Ctrl+L and clicks.
2. The sizing test waits until the page has handled the trusted resize for the final size before it
   advances the paused fake clock.
3. The fake tailscaled serves forwards on 127.0.0.77 with a certificate made for that address, where it
   used 127.0.0.1 and httptest's certificate. One certificate serves the whole test process, because Go
   caches the system pool after its first read.

Version: test files only, so the remote-gui version stays at 0.5.2. The earlier record bumped it because
product code changed.

Required checks:

- `go build ./cmd/remote-gui`, `go test -race ./...`, `go vet ./...`, golangci-lint v2.15.0
  `config verify` and `run`, and `go mod tidy -diff` in `plugins/remote-gui`.
- `bun test tests/remote-gui`, and the remote-gui CI job on the pushed commit.
- Before and after counts for each cause in a Linux environment with CI's package versions.

Outside this task: the lost first-use character ([#243](https://github.com/michielvha/vh-adlc/issues/243)),
which needs a feature document and accounts for the phone test's key-frame mismatches, and #241, #244 and
#163.

## Evidence

Environment, unless a row says otherwise: an `ubuntu:26.04` container on sw-dev with CI's versions from
job 144860858665: x11vnc 0.9.17-2, novnc 1:1.6.0-2, websockify 0.13.0+dfsg1-2ubuntu1, Google Chrome
158.0.8127.88, bun 1.4.5 and Go 1.27.2. It is limited to 4 CPUs, as the runner is, and 8 or 16 GB.
Chrome's namespace sandbox needs `--security-opt seccomp=unconfined --security-opt apparmor=unconfined`.
The container is not privileged and uses its own network. The earlier sw-dev runs used Ubuntu 24.04's
x11vnc 0.9.16 and noVNC 1.3.0 and never reproduced #246 in 220 runs.

CI survey, the 120 newest `ci.yml` runs on every branch on 2026-12-05: 50 passed, 21 failed and 49 were
cancelled. The failing remote-gui jobs: #246 in 5, #251 in 4, #243's key-frame mismatch in 3, a failed
`remote-gui start` in 2, no focused address bar in 1, a Playwright response timeout in 1. #250 had no
sighting in that window.

### #246

Main's test (task base), 30 runs: 25 failed, every one with "the remote page did not receive focus before
the first tap" and fixture reads `["/bootstrap","/favicon.ico"]`, as in CI.

A copy that logged page events and timed each step failed 5 of 6 runs. In all six the click went out
100 to 188 ms after the fixture served `/bootstrap`. Ctrl+L followed it within 6 to 87 ms, and the
address-bar probe succeeded on its first try. In the failing runs the page then logged window `focus`
and nothing else: no `pointerdown`, `mousedown` or `click`. `/favicon.ico` arrived after the click. In
the passing run the page logged `focus`, then `pointerdown` and the rest. Copies that took a screenshot
before the click, which adds a few hundred milliseconds, passed 10 of 10. Those screenshots still showed
the first tab while the bootstrap had loaded, so the remote window had not presented the new page yet.

Interleaved comparison, the same binary, 20 pairs: main's test failed 17 of 20, all with that error. The
branch's test failed 0 of 20.

### #251

A copy that logged the page's resize notifications failed 1 of 40 runs. Its log, as `[event, width,
height, fake time]`, ends:

```text
["resize",900,1000,1375]   window resize dispatched by the test
["A-before-runFor149",1375]
["resize",900,1000,1524]   native notifications for the final size
["vv",900,1000,1524]
["ro",900,1000,1524]
["B-after-runFor149",1524]
["C-after-runFor1",1525]
```

The browser delivered the final size's notifications after `runFor(149)` had advanced fake time. Each one
restarts the viewer's 150 ms debounce, which then needs fake time 1674, and the clock stays paused until
after the wait for request 2.

Renderer CPU throttling over CDP did not force the race: rate 8 and rate 15 gave 0 failures in 7 runs of
main's test, and 1 CPU with two busy loops at rate 30 timed every run out at 120 s.

Rates, two 4-CPU containers running at the same time, 120 runs each, the chromium test alone: main's test
failed 29, all with "missing automatic size request 2". The branch's test failed 0.

### #250

The client picks a forward port from 10000 to 59999 at random. The fake bound it on 127.0.0.1 and answered
503 when another socket held the port, which the client reports as `tailscale-localapi-failed`. The fake's
other non-200 answers (400, 404 and 405) do not depend on the port.

Forced check: a helper held a random half of 127.0.0.1's ports from 10000 to 59999 (25,025 sockets) while
`go test ./internal/session -count=N -v` ran the five tests that use the fake. Main: 28 of 45 test results
failed, 19 of them with `tailscale-localapi-failed`. With the fake moved to 127.0.0.77: 89 of 90 passed and
none failed on the port. The one failure was
`TestPendingSupervisorExitsWithoutItsRecord: unlinkat ... directory not empty`, a cleanup error filed as
[#275](https://github.com/michielvha/vh-adlc/issues/275).

A first attempt answered a busy port with 412 and recorded the port as taken by another writer. Session
start picks its port once (`Plan`) and does not pick again when `Install` finds it taken, so starts then
failed with `tailscale-scope-occupied` instead (26 of 45). That approach was dropped.

### Required checks

A replay of every step of the CI remote-gui job ran at `7a31b69d` in the container, with gcc added for
`-race`:

- `go build ./cmd/remote-gui`, `go vet ./...`, golangci-lint v2.15.0 `config verify` and `run` (0 issues)
  and `go mod tidy -diff` passed.
- `go test -race ./...` passed in every package but `internal/state`, which failed
  `TestSocketLeasePreservesAReplacedPath` (#244). At the task base it failed
  5 of 5 on this host.
  `internal/session` passed in 129 s.
- `bun test tests/remote-gui`: 11 pass, 47 skip, 0 fail.
- The phone test passed. The four browser suites passed 13 of 13, among them both `viewer automatic
  sizing` tests.
- `go test -race ./internal/browser ./internal/xclip -count=1` with the browser e2e enabled: `xclip`
  passed, and `internal/browser` hit Go's 600 s default timeout while its last test had run 1 s. The
  diff doesn't touch that package. In main's passing CI run 47528533543 the same package took 527.6 s,
  so this slower container goes over. Filed as
  [#276](https://github.com/michielvha/vh-adlc/issues/276).
  With `-timeout 20m` the package passed in 622.0 s.

The remote-gui CI job on the pushed commit: pending.

## Reviews

## State

Review pending.
