---
issue: https://github.com/michielvha/vh-adlc/issues/414
---

# Maintenance: retry a browser size that did not hold

## Definition

Outcome: when the shared browser doesn't keep the viewer's size, the sizing loop tries again a bounded number of times.
When a resize times out, the loop no longer starts over without end, as main does. The workstream orchestrator
approved the change on 2026-12-22 and reduced it twice after reviews of larger versions.

Preserved contract, from the [sizing spec](../../specs/remote-gui-adaptive-sizing.md): the browser fills the
active viewer, any change of its windows is answered by applying the size again, menus are moved into the visible
area, and a failed resize restores the previous geometry. A deliberate resize is therefore still set back each time,
as on main.

Task base: `2f71274229cf186e9783502020f8bbf422dfbfe7`, the fix for
[#419](https://github.com/michielvha/vh-adlc/issues/419), which lands first.

Affected paths:

- `plugins/remote-gui/internal/browser/viewport.go` and `viewport_test.go`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.2, set by the
  orchestrator
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change:

1. While a size is unconfirmed and the windows don't change, the loop applies it again, at most five times. The pause
   after an attempt starts at 0.3 s and doubles.
2. Every change of the windows is answered at once and starts a new count, so no earlier failure can block a later
   correction. After the last retry the loop waits for such a change or for a viewer request.
3. A failed attempt keeps the last known window list when its final query fails too. On main a timeout empties that
   list, which looks like a change on the next check.

Known limits:

- The retries don't tell windows apart. A menu that doesn't move into view is retried too, up to five times per
  change. Main tries once per change.
- Nothing reports that the loop has given up. remote-gui has no log, and a new status field belongs in a feature.

Required checks:

- The new tests pass 100 times in a row, and main's loop fails them.
- The remote-gui CI job on the pushed commit, which includes the real browser suites.

## Evidence

The failure in [run 50983564532](https://github.com/michielvha/vh-adlc/actions/runs/50983564532) is described on
the issue. Its final state matches this defect. That the run took this path, and why its first attempt failed, is
not established, and the defect has not been reproduced with a real Chromium.

Go 1.27.5 in Docker on an arm64 Mac, `-race`, 2026-12-22. The tests run the real loop in fake time against a fake
browser whose calls fail once their context has ended. The last test holds the case that locked up the version of R-2.
Main fails its first check only because it doesn't retry the menu.

```text
go version go1.27.5 linux/arm64
vet 0
### branch, 100 rounds
      1 ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	95.107s
### main's loop
--- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold (0.04s)
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/1 (0.00s)
        viewport_test.go:312: width 500 after 1 attempts
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/2 (0.00s)
        viewport_test.go:312: width 500 after 1 attempts
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/3 (0.00s)
        viewport_test.go:312: width 500 after 1 attempts
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/4 (0.01s)
        viewport_test.go:312: width 500 after 1 attempts
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/5 (0.01s)
        viewport_test.go:312: width 500 after 1 attempts
--- FAIL: TestSizingLoop_StopsUntilTheWindowsOrTheViewerChange (0.25s)
    viewport_test.go:323: width 500 after 1 attempts
--- FAIL: TestSizingLoop_StopsAfterTimeoutsAndRecoversFromOne (0.03s)
    --- FAIL: TestSizingLoop_StopsAfterTimeoutsAndRecoversFromOne/every_attempt (0.03s)
        viewport_test.go:354: 1800 attempts
--- FAIL: TestSizingLoop_AMenuThatStaysOutOfViewBlocksNothingLater (0.17s)
    viewport_test.go:389: the menu caused 1 attempts
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.494s
FAIL
```

## Reviews

Both reviews below are of larger versions on branches that were not merged. They are kept as history and don't cover
this version.

### R-1

Target: `7986de7d78d289601a6fbdbebec37d9c3e23d355`. Dispatched by the workstream orchestrator through the `agy` CLI,
sandboxed, in a private clone that it reports unchanged. The owner chose this reviewer to the orchestrator.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural.
Reply SHA-256: `74af094b78ca616cd5c0813b324c2652bfd14b2f832721afff8f83b6a2a21391`.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/remote-gui-sizing-retry.md (Required checks, Evidence)
EVIDENCE: `docs/internal/maintenance/remote-gui-sizing-retry.md:45-46` requires the `remote-gui` CI job on the pushed commit, while lines 93-96 cite run `50991563597` at earlier commit `a950f0a8a9f8562ffcf423be345a4c1bcffd4faf` (before merging `main` and setting version `0.6.1`). Querying `https://api.github.com/repos/michielvha/vh-adlc/commits/7986de7d78d289601a6fbdbebec37d9c3e23d355/check-runs` at 2026-12-22T07:21Z returned `remote-gui` (`run 50997465383`, job `157442291374`) and `checker` (`job 157442291398`) still `in_progress` with conclusion `null` (`verify`, `checker-macos`, and `paseo-hosts` succeeded).
PROPOSAL: Wait for the `remote-gui` CI job to finish on the final commit and record that run URL and result in Evidence before completing the maintenance task.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: plugins/remote-gui/internal/browser/viewport.go:116, plugins/remote-gui/internal/browser/viewport.go:130-156
EVIDENCE: When `apply()` fails after `readClip` (`Workarea`, `Configure`, `setClip`, or the post-check `Windows`/`readClip`), line 116 runs `c.observed, _ = c.helper.Windows(ctx, c.pid)` with the same 2-second `ctx` from `startGeometry` (`viewport.go:273`) and discards the error. In real `xclip.Helper.Windows` (`plugins/remote-gui/internal/xclip/xclip.go:140-149`, `conn.go:300-313`), an expired context returns `(nil, ErrTimeout)`, overwriting `c.observed` with `nil`. On the next 150 ms tick, `reconcile` sees `normal` differ from `normalWindows(nil)` at line 133, calls `c.restartAttempts()`, resets `c.attempts` and `c.retryAt`, and retries forever with no backoff and no `browser-size-mismatch` report. A standalone Go probe copying `geometryController` with a `ctx`-aware `Windows` helper (`TestProbe1_TimeoutCausesInfiniteRetryLoop`, `setClip` timing out at 2 s) recorded `setClipCalls=20, c.attempts=0, c.observed=[], mismatch=""` across 20 ticks; `viewport_test.go:215-219` missed this because `sizingBrowser.Windows` ignores `ctx` and never returns an error.
PROPOSAL: Update `c.observed` on line 116 only when `c.helper.Windows` returns a nil error (leaving the previous `c.observed` intact on failure), and test `reconcile` with a `Windows` double that respects `ctx.Err()` and returns errors.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/remote-gui-sizing-retry.md (Definition), plugins/remote-gui/internal/state/state.go:44, plugins/remote-gui/internal/session/session.go:31,79
EVIDENCE: The change adds a persisted `sizing_diagnostic` field to `state.Record` (`state.go:44`), exposes `sizing_diagnostic: browser-size-mismatch` on `session.View` (`session.go:31,79`), updates `README.md:25` and `SKILL.md:100`, and changes sizing semantics to stop correcting after five attempts. `lifecycle.md:148-156` routes public-interface, promised-semantics, and stored-data changes through the feature procedure, and `docs/internal/maintenance/remote-gui-sizing-retry.md:10-12` attributes approval only to "The workstream orchestrator" rather than an owner acceptance or feature spec. (Legacy 0.3.0 `state.Load` at `4d7f8238:plugins/remote-gui/internal/state/state.go:246-249` uses `json.NewDecoder` without `DisallowUnknownFields`, so older versions still decode records containing `sizing_diagnostic`.)
PROPOSAL: Confirm with the owner whether this public-interface and semantics change requires a feature spec under `docs/specs/` or an explicit owner waiver of bounded-maintenance eligibility, and record that owner decision.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:129-165
EVIDENCE: While normal windows fit `c.size`, a transient popup (menu, tooltip, or suggestion popup) that never holds its confined geometry causes both a false diagnostic and unbounded work. If the popup stays at its unconfined coordinates, tick 1 runs `apply()` uncounted (`changed == true`, normal windows fit) and leaves `c.confirmed = false` with `c.observed` holding the unconfined popup; ticks 2 to 6 hit `!changed` at line 149, burn all five attempts, and set `sizing_diagnostic: browser-size-mismatch` even though every normal window fits (`TestProbe2a_StubbornPopupFalseMismatchReport`: `normalWidth=390, attempts=5, confirmed=false, mismatch="browser-size-mismatch", applyCalls=13`). If the unconfined popup shifts position or is recreated with a new X11 ID between ticks, `changed` stays `true` while normal windows fit, bypassing both `c.attempts >= sizingAttempts` and `c.retryAt` at line 149 and running `apply()` plus rollback on every 150 ms tick (`TestProbe2c_RecreatedPopupEndlessWork`: `configureCalls=100` across 50 ticks with `attempts=0`; `TestProbe2b_MovingPopupEndlessWork`: `applyCalls=62` across 50 ticks even after `attempts=5`).
PROPOSAL: Keep transient-window confinement failures separate from `browser-size-mismatch` when normal windows fit, and bound or back off repeated failed attempts to confine transient windows.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:223-244
EVIDENCE: `runtime.resize` calls `r.geometry.restartAttempts()` at line 236 before `apply(ctx, size)` validates `size.Valid()`, checks `c.eligible(ctx)`, or succeeds. When `apply(ctx, newSize)` fails (for example `setClip` failure, rejected size, or `handoff-failed` where `r.modeReady` is false), `c.size` stays at the previous size while `c.attempts` is reset to `0`. Because `mismatch()` (`viewport.go:160-165`) returns `""` whenever `c.attempts < sizingAttempts`, the next tick clears `sizing_diagnostic` in `state.json` without confirming any size (contradicting Definition item 3, "The field disappears once a size is confirmed") and restarts five retries against the old `c.size` (`TestProbe4_FailedResizeClearsMismatchAndRetriesOldSize`: after a failed `800x600` request from `attempts=5`, `mismatchAfterFail=""`, `c.size={390 812}`, and the next `reconcile` forced the window back to `390`).
PROPOSAL: Move `restartAttempts()` after validation and eligibility checks, do not clear `sizing_diagnostic` until a size is actually confirmed, and avoid restarting retries against an old `c.size` when a request for a different size fails.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:93-96, plugins/remote-gui/internal/browser/viewport.go:139-145
EVIDENCE: Every transient window open or close while normal windows fit sets `c.confirmed = false` and calls `apply()`, which overwrites `c.confirmedAt = time.Now()` at line 95. If `c.attempts` is already `5` (for instance after a five-attempt recovery), any menu, tooltip, or dropdown appearing or closing at least once every 10 seconds keeps `now.Sub(c.confirmedAt) < sizingSettled` indefinitely even though the normal windows held `c.size` continuously. The next single normal-window size change then hits `c.attempts >= sizingAttempts` immediately, makes 0 attempts, and reports `browser-size-mismatch` (`TestProbe3_MenusPreventSettlingReset`: after 60 s at 390 px with a transient window toggling every 5 s, one drift to 500 px produced `width=500, applyCalls=0, attempts=5, mismatch="browser-size-mismatch"`).
PROPOSAL: Track when the normal windows last matched `c.size` separately from transient-window applies (or preserve `confirmedAt` when normal windows already fit) so menu activity does not prevent the 10-second reset.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:269-289, plugins/remote-gui/internal/session/daemon.go:530,580-602
EVIDENCE: `startGeometry()` reads `report, reported` under `r.mu`, releases `r.mu`, checks `r.geometryCtx.Err() == nil`, and calls `r.save(...)` (`browser.go:112-116`), which uses `context.Background()` (5 s timeout) and writes `record.SizingDiagnostic = report` without checking `record.State`. Two races result: (1) `r.stop()` (`browser.go:260-300`) cancels `r.geometryCtx` and locks `r.mu` without waiting for an in-flight `r.save`, and for a disposable-profile browser (`r.Config.Profile == ""`) `serve()` runs `defer` calling `pendingController` (`daemon.go:580-602`) before `defer stopBrowser()` (`daemon.go:530`), so `pendingController` can call `finish(home, id, true)` (setting `State = "stopped"`/`"failed"` and `SizingDiagnostic = ""`) while `r.geometryCtx` is still live and `startGeometry()` can overwrite `SizingDiagnostic` back to `"browser-size-mismatch"` on the ended record; (2) if a concurrent `resize()` or `handoff()` acquires `r.mu` after line 282 and clears the mismatch or lands in `handoff-failed` (`r.modeReady = false`), line 285 still saves the stale `"browser-size-mismatch"` and sets `r.geometry.reported = report`, and `!r.modeReady` prevents the ticker from clearing it.
PROPOSAL: Cancel `r.geometryCtx` before `pendingController` runs, pass a context derived from `r.geometryCtx` to the save call, guard the `state.Update` callback so it writes `SizingDiagnostic` only while `record.State` is active (`"ready"` or `"starting"`), and recheck `g.mismatch() == report` under `r.mu` before updating `g.reported`.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: plugins/remote-gui/internal/browser/viewport.go:139,153,156
EVIDENCE: `reconcile` captures `now := time.Now()` at line 139 and sets `c.retryAt = now.Add(sizingPause << c.attempts)` at line 153 before `c.apply(ctx, c.size)` runs at line 156. In real runs, `apply()` runs `x11vnc -sync -remote clip:` and `x11vnc -query` (twice on rollback); if `apply()` takes 300 ms or more, the first pause has already elapsed before `apply()` returns, whereas `synctest` executes the fake `apply()` in zero fake time.
PROPOSAL: Compute `c.retryAt` from `time.Now()` after `c.apply(ctx, c.size)` returns so the configured pause measures time between attempts rather than time spent inside `apply()`.

## CHECKS RUN

- `git rev-parse HEAD && git rev-parse refs/review/main && git status --short && git diff --stat ea59cc98 7986de7d`:
  Confirmed detached HEAD at `7986de7d78d289601a6fbdbebec37d9c3e23d355`, `refs/review/main` at `ea59cc98f201ef222284544821d9d9c84a274acc`, clean working tree, and 12 changed files (`362 insertions(+), 11 deletions(-)`), all matching the Definition's Affected paths.
- `git rev-parse a950f0a8^` and `git show 4d7f8238ecabde6cd8693c5d16f3214f1fb142c6:plugins/remote-gui/internal/state/state.go`:
  Confirmed `a950f0a8` branches from declared task base `5c391c1080bf79af15b55bd7fdfb05d4b5b8904a`, and legacy 0.3.0 `state.Load` uses `json.NewDecoder` without `DisallowUnknownFields`.
- `cd plugins/remote-gui && GOOS=linux GOARCH=amd64 go vet ./...`, `go test -c` on `./internal/browser`, `./internal/session`, `./internal/state`, `go build ./cmd/remote-gui`, and `go mod tidy -diff` (Go 1.27.5 darwin/arm64, `GOCACHE=$TMPDIR/gocache`, `GOPROXY=off`):
  All exited 0 (`go mod tidy -diff` printed a sandbox stat-cache write warning to `$HOME/go/pkg/mod/...` and no diff).
- `cd plugins/remote-gui && GOOS=linux GOARCH=amd64 golangci-lint config verify && GOOS=linux GOARCH=amd64 golangci-lint run` (`golangci-lint` v2.15.0):
  Exited 0, `0 issues`.
- `bun test tests/remote-gui/package.test.ts` (Bun 1.4.5):
  9 passed (manifests at `0.6.1`, catalog paths, CI wiring, docs checks, viewer diagnostic redaction); 3 failed on macOS because `package.test.ts` spawns `/usr/bin/bash` (`ENOENT` on macOS, where bash is `/bin/bash`).
- Standalone Go probe under `$TMPDIR/probe` (`go test -v -race -count=1` and `go test -race -count=10`) copying `geometryController`, `reconcile`, `apply`, `mismatch`, `restartAttempts`, `normalWindows`, and `FitWindows` from `7986de7d`:
  - `TestIndependent_BranchScenarios` (the four scenarios from `viewport_test.go`): passed `10/10` under `-race` (`3.223s`).
  - `TestProbe1_TimeoutCausesInfiniteRetryLoop` (`setClip` 2 s timeout): `setClipCalls=20, c.attempts=0, c.observed=[], mismatch=""` across 20 ticks (confirmed F-02).
  - `TestProbe1b_ReadClipTimeoutInfiniteLoop` (`readClip` early-return timeout): `readClipCalls=5, attempts=5, mismatch="browser-size-mismatch"` (confirmed early-return `readClip` does not trigger F-02).
  - `TestProbe2a_StubbornPopupFalseMismatchReport`: `normalWidth=390, attempts=5, confirmed=false, mismatch="browser-size-mismatch", applyCalls=13` (confirmed F-04).
  - `TestProbe2b_MovingPopupEndlessWork`: `applyCalls=62, attempts=5, mismatch="browser-size-mismatch"` across 50 ticks (confirmed F-04).
  - `TestProbe2c_RecreatedPopupEndlessWork`: `configureCalls=100, attempts=0, mismatch=""` across 50 ticks (confirmed F-04).
  - `TestProbe3_MenusPreventSettlingReset`: `width=500, applyCalls=0, attempts=5, mismatch="browser-size-mismatch"` after 60 s settled normal window with periodic transient windows (confirmed F-06).
  - `TestProbe4_FailedResizeClearsMismatchAndRetriesOldSize`: `mismatchAfterFail="", c.size={390 812}, windowWidthAfterReconcile=390` (confirmed F-05).
- `curl -sS https://api.github.com/repos/michielvha/vh-adlc/commits/7986de7d78d289601a6fbdbebec37d9c3e23d355/check-runs` and `.../a950f0a8a9f8562ffcf423be345a4c1bcffd4faf/check-runs` (sandboxed curl failed DNS resolution; single read-only `curl` outside sandbox succeeded):
  - `a950f0a8` (run `50991563597`): all 6 check runs (`verify`, `checker`, `checker-macos`, `remote-gui`, `paseo-hosts`, `version / version`) `completed` / `success`.
  - `7986de7d` (run `50997465383`, last checked 2026-12-22T07:21Z): `verify`, `checker-macos`, and `paseo-hosts` `completed` / `success`; `remote-gui` and `checker` still `in_progress`.
- Could not check locally:
  - Running `plugins/remote-gui` native Linux Go tests (`go test -race ./...`) and Docker container runs: `docker info` was blocked by the sandbox (`permission denied` on `/var/run/docker.sock`), and `remote-gui` targets Linux only while this host is darwin/arm64.
  - Real Chromium/Firefox browser e2e suites (`viewport.e2e.test.ts`, `legacy.e2e.test.ts`): require Linux Xvfb/x11vnc/noVNC and run in the `remote-gui` CI job (still `in_progress` for `7986de7d`).
- Final `git status --short` and `git rev-parse HEAD`:
  Working tree clean, HEAD unchanged at `7986de7d78d289601a6fbdbebec37d9c3e23d355`.
```

Disposition. All eight findings are valid. F-02, the endless retry after a timeout, is point 3 of this change and has a
test. F-08, the pause, is counted from the end of an attempt. The status field (F-03, F-07) and the separate counters
and rules behind F-04 to F-06 no longer exist.

### R-2

Target: `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74`, which also held the fix for #419. Its reply is stored word for word as
R-1 in [that fix's record](remote-gui-focus-timeout.md#r-1).

Disposition. F-01 and F-02 are valid: two counters and a settling rule could block each other for good. This version has
one count, and every change of the windows restarts it. F-03 is valid; the test it names is replaced by one that closes
a stubborn menu, opens ordinary ones and then moves the window. F-05 follows with the CI run of the final commit.

## State

Review pending.
