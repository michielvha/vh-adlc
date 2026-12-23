---
issue: https://github.com/michielvha/vh-adlc/issues/419
---

# Maintenance: keep the phone keyboard open when a focus check times out

## Definition

Outcome: a browser that answers the focus check too slowly no longer closes the phone keyboard. The workstream
orchestrator approved this fix on 2026-12-22.

Preserved contract, from the [mobile spec](../../specs/remote-gui-mobile.md): a successful check that finds no
eligible field ends typing at once, a temporary failure pauses it, and no key is sent more than 500 ms after the
last verified check began.

Task base: `0fba726f7e2d8b31a1630e3866f2e21cb9721b57`.

Affected paths:

- `plugins/remote-gui/internal/browser/mobile_focus.py`, `mobile.go` and `mobile_test.go`
- `plugins/remote-gui/internal/proxy/mobile_test.go`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.1, set by the
  orchestrator
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change: the helper marks a D-Bus `NoReply` as timed out, and `sample` returns the existing
`errMobileFocusUnavailable` for it. The proxy already answers that with 503, and the viewer already treats a 503 as a
check to repeat without extending its lease. Every other error still means that no field has focus.

Limit: a browser that stays slow for longer than 500 ms still pauses typing, and the person has to type the missed
keys again.

Required checks:

- The new helper test passes ten times in a row and fails with main's helper.
- In a real browser, one timeout while typing doesn't close the keyboard, and timeouts for longer than the lease
  let no key through.
- The remote-gui CI job on the pushed commit. Its phone test also covers a field that loses focus.

## Evidence

The cause is on [the issue](https://github.com/michielvha/vh-adlc/issues/419#issuecomment-7941538132): in 120 logged
runs the keyboard closed three times, each time after a `NoReply` from `Collection.GetMatches`.

2026-12-22, Docker on an arm64 Mac, Go 1.27.5. `TestMobileFocus_OnlyATimeoutIsUnavailable` runs the real helper script
and the real Go client against stand-ins for the D-Bus bindings. The last three sections are deliberately broken
helpers.

```text
go version go1.27.5 linux/arm64
Python 3.13.5
vet 0
### branch, ten runs
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	1.213s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.057s
### the helper from main
--- FAIL: TestMobileFocus_OnlyATimeoutIsUnavailable (0.02s)
    mobile_test.go:158: check 2 answered "no field" instead of "unavailable"
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.024s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.014s
FAIL
### a helper that reads the error's text instead of its name
--- FAIL: TestMobileFocus_OnlyATimeoutIsUnavailable (0.02s)
    mobile_test.go:158: check 6 answered "unavailable" instead of "no field"
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.027s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.027s
FAIL
### a helper without a limit on GetMatches
GetMatches was called with timeout None
--- FAIL: TestMobileFocus_OnlyATimeoutIsUnavailable (0.02s)
    mobile_test.go:158: check 1 answered "unavailable" instead of "field"
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.025s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.018s
FAIL
```

The real-browser runs use `ubuntu:26.04`, 4 CPUs, Chrome 159.0.8154.112 and x11vnc 0.9.17. The scratch binaries drop the
amd64 platform check, and their helper raises `NoReply` on request. All three run the whole phone test, including the
step that moves the focused field away and requires the keyboard to close.

One timeout while the address is typed, main's helper and client:

```text
RUN 1 exit 1 load 3.21
AssertionError: The corrected address did not load. Fixture reads: ["/bootstrap","/favicon.ico","/bootstrap-ready","/bootstrap-click","/bootstrap","/bootstrap-ready"]; viewer notices, in ms since typing began: [[102,"keyboard closed"]]; RFB key frames: [[104,1],[104,0],[116,1],[116,0],[116,1],[116,0],[112,1],[112,0],[65505,1],[65361,1],[65361,0],[65505,0],[65293,1],[65293,0]]; focus replies: [[503,null],[503,null],[503,null],[200,"url"],[200,"url"],[200,"url"],[200,"url"],[200,null]]
RUN 2 exit 1 load 2.98
AssertionError: The corrected address did not load. Fixture reads: ["/bootstrap","/bootstrap-ready","/favicon.ico","/bootstrap-click","/bootstrap","/bootstrap-ready"]; viewer notices, in ms since typing began: [[127,"keyboard closed"]]
RUN 3 exit 1 load 2.96
AssertionError: The corrected address did not load. Fixture reads: ["/bootstrap","/favicon.ico","/bootstrap-ready","/bootstrap-click","/bootstrap","/bootstrap-ready"]; viewer notices, in ms since typing began: [[168,"keyboard closed"]]
RUN 4 exit 1 load 2.89
AssertionError: The corrected address did not load. Fixture reads: ["/bootstrap","/favicon.ico","/bootstrap-ready","/bootstrap-click","/bootstrap","/bootstrap-ready"]; viewer notices, in ms since typing began: [[92,"keyboard closed"]]
RUN 5 exit 1 load 3.27
AssertionError: The corrected address did not load. Fixture reads: ["/bootstrap","/bootstrap-ready","/favicon.ico","/bootstrap-click","/bootstrap","/bootstrap-ready"]; viewer notices, in ms since typing began: [[49,"keyboard closed"]]
```

The same, this branch:

```text
RUN 1 exit 0 load 2.09
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [21193.83ms]
RUN 2 exit 0 load 2.52
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [22712.28ms]
RUN 3 exit 0 load 2.60
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [21661.67ms]
RUN 4 exit 0 load 2.85
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [21273.39ms]
RUN 5 exit 0 load 2.55
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [22634.81ms]
```

This branch, with every check timing out for 900 ms. Backspace is pressed after 750 ms. The run requires that no key was
sent, that the keyboard is still open, and that typing works again afterwards.

```text
RUN 1 exit 0 load 2.39
viewer notices, in ms since the timeouts began: [[393,"Typing paused. Checking connection…"],[943,"Typing resumed. Re-enter missed keys."]]
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [21224.72ms]
RUN 2 exit 0 load 2.91
viewer notices, in ms since the timeouts began: [[419,"Typing paused. Checking connection…"],[934,"Typing resumed. Re-enter missed keys."]]
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [20694.73ms]
RUN 3 exit 0 load 3.64
viewer notices, in ms since the timeouts began: [[355,"Typing paused. Checking connection…"],[928,"Typing resumed. Re-enter missed keys."]]
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [19627.24ms]
RUN 4 exit 0 load 3.56
viewer notices, in ms since the timeouts began: [[411,"Typing paused. Checking connection…"],[919,"Typing resumed. Re-enter missed keys."]]
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [19649.39ms]
RUN 5 exit 0 load 3.33
viewer notices, in ms since the timeouts began: [[352,"Typing paused. Checking connection…"],[981,"Typing resumed. Re-enter missed keys."]]
(pass) two inline taps edit a URL and a field through stock Chromium and noVNC [20302.73ms]
```

The real-browser runs above were made on a branch that also held the fix for
[#414](https://github.com/michielvha/vh-adlc/issues/414). The helper and `mobile.go` are the same here. CI passed every
job on that branch at `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74`, run
[51008301234](https://github.com/michielvha/vh-adlc/actions/runs/51008301234). It is not evidence for this branch's
commits.

CI run [51017621769](https://github.com/michielvha/vh-adlc/actions/runs/51017621769) at
`2f71274229cf186e9783502020f8bbf422dfbfe7`, this branch, passed every job. Its remote-gui job ran the new helper test, the
phone test and the real viewport tests.

## Reviews

### R-1

Target: `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74`, a branch that held this fix and the one for #414. Dispatched by the
workstream orchestrator through the `agy` CLI in a private clone that it reports unchanged. The owner chose this
reviewer to the orchestrator.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The CLI ran one read-only request outside its sandbox after DNS failed inside it.
Reply SHA-256: `9a3888fda467dcd23956f3bad859560bbecb4d4136c88dea48d85b1225b2e88a`.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:132-171
EVIDENCE: Two coupled defects in `reconcile` break both transient-window confinement and normal-window retry recovery. First, when a transient window outside the visible area fails in the `normalFit && !slices.Equal(...)` branch (`viewport.go:158-163`), `c.confirmed` stays `false`; when that transient window closes, `wasConfirmed` is `false`, so `reconcile` skips `case normalFit && changed && wasConfirmed` (line 164) and falls into the normal-window retry branch (lines 166-170), calling `c.apply` and incrementing `c.attempts`. In a standalone Go probe copying `viewport.go` (`TestProbeB_StubbornMenuOpenCloseBurnsNormalAttemptsAndLocksOut`), five open/close cycles of a stubborn transient window within 6 seconds (with the normal window staying at 390 px) raised `c.attempts` from `0` to `5`, contradicting `docs/internal/maintenance/remote-gui-sizing-retry.md:36-37` ("That uses no attempts of the normal windows"). Second, because `c.transientFailures = 0` and the ten-second `sizingSettled` reset run only inside `if c.confirmed` (lines 149-155), any state with `c.attempts == 5` and `c.confirmed == false` while normal windows fit cannot reconfirm and never resets either counter: (a) after a 5-attempt normal recovery followed within 10 s by a stubborn menu failing 5 times and closing, waiting 1 hour left `confirmed=false attempts=5 transientFailures=5`, left a later ordinary menu outside the view at `X=380` instead of `290`, and left a later drift to 500 px uncorrected at `width=500` (`TestProbeA_StubbornMenuAfter5AttemptRecoveryLocksOutMenusAndRetries`); (b) the same lockout happened from `attempts=0` after the five popup cycles in `TestProbeB` (`after 1h settled: confirmed=false attempts=5 transientFailures=5`, `ordinary menu after 1h: X=380`); (c) after normal windows gave up at 5 attempts and later returned to 390 px for 1 hour, `confirmed` stayed `false`, `attempts` stayed `5`, and a later drift to 500 px stayed at `width=500` (`TestProbeD_NormalWindowRefitsAfterGivingUp`).
PROPOSAL: Track whether the exported clip and normal windows were confirmed separately from transient-window confinement failures so closing a failed transient window reconfirms without incrementing `c.attempts` and cannot strand `c.confirmed` at `false` once normal windows fit. Keep the `sizingSettled` reset gated on an actually confirmed geometry so a permanently failing `setClip` still stops after five attempts.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport.go:94,140,149-155, plugins/remote-gui/internal/browser/browser.go:633-634
EVIDENCE: `c.transientFailures` is reset to `0` only inside `if c.confirmed` (`viewport.go:149-150`), which runs after `if changed { c.confirmed = false }` (lines 136-142), and is not reset when `apply()` confirms a size (line 94) or when `launch()` resets geometry state on relaunch (`browser.go:633-634`). In `TestProbeE_ViewerResizeSuccessDoesNotResetTransientFailuresBeforeNextTick`, after five transient failures, a succeeding viewer `r.resize` confirmed `390x812`, yet an ordinary menu opening before the next unchanged tick cleared `c.confirmed` before line 149 ran and stayed outside the view at `X=380` with `transientFailures=5`, contradicting `docs/internal/maintenance/remote-gui-sizing-retry.md:37` ("until a size is confirmed"). For the same reason (`changed` clearing `c.confirmed` before line 149), an in-view transient window updating on every 150 ms tick after a 5-attempt recovery prevents `now.Sub(c.fitSince) >= sizingSettled` from ever running (`TestProbeH_MovingInViewMenuPreventsSettlingReset`: after 30 s with the normal window at 390 px, `attempts=5` and a later drift to 500 px stayed at `width=500`).
PROPOSAL: Reset `c.transientFailures = 0` inside `apply()` when a size is confirmed (line 94) and on browser relaunch (`browser.go:634`), and evaluate the `sizingSettled` reset when `wasConfirmed` is true (or after Case 3 reconfirms) so continuous in-view transient updates do not block the ten-second reset.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/viewport_test.go:429-463
EVIDENCE: `TestSizingLoop_AMenuThatStaysOutOfViewIsLeftAlone` does not verify two promises in `docs/internal/maintenance/remote-gui-sizing-retry.md:36-37`. First, in the `same menu` subtest (`recreated == false`), line 451 asserts `asked-before > 2*sizingAttempts` (allowing up to 5 corrections) rather than `!= 2` (1 correction per change, observed as `Configure(390) calls=2` in `TestProbeI_SameMenuExactCallCount`), so a regression that retried an unchanged stubborn menu five times would still pass. Second, line 455 jumps directly from the stubborn menu to `normalWindow(500)` without closing the stubborn menu to `normalWindow(390)` or opening an ordinary menu afterward, which allowed the normal-attempt consumption (`TestProbeB`) and permanent menu lockout (`TestProbeA`) to pass undetected.
PROPOSAL: Assert exactly one correction (`asked-before == 2`) in the `same menu` subtest, and add cases that close a failed stubborn menu (both from `attempts == 0` in repeated cycles and after a 5-attempt recovery) and check that normal-window attempts are unchanged and later ordinary menus are still moved into view.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: plugins/remote-gui/internal/browser/mobile_test.go:83-93
EVIDENCE: `accessibilityFake`'s `DBusException` returns `self.args[0]` from `get_dbus_name()` and raises `DBusException("org.freedesktop.DBus.Error." + answer)`. Real `dbus-python` stores the human error message in `args[0]` and the D-Bus error name separately in `_dbus_error_name`. `mobile_focus.py:136` calls `error.get_dbus_name() == NO_REPLY` (verified against a realistic stand-in in `probe_py.py`), so current production code matches real `dbus-python`, though the stand-in would fail to catch a future regression that inspected `str(error)` or `args[0]` instead of `get_dbus_name()`, and it ignores `timeout=.08`.
PROPOSAL: Store a realistic error message in `args[0]` and a separate `name` attribute returned by `get_dbus_name()` in `accessibilityFake.DBusException`, and assert that `GetMatches` receives `timeout=.08`.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: docs/internal/maintenance/remote-gui-sizing-retry.md (Evidence), docs/internal/maintenance/remote-gui-focus-timeout.md:123-125
EVIDENCE: Both records require the `remote-gui` CI job on the pushed commit (`remote-gui-sizing-retry.md:48`, `remote-gui-focus-timeout.md:42`), and `conventions/testing.md:82-83` requires CI evidence to name the exact commit. `remote-gui-sizing-retry.md` cites no passing CI run (only failed run `51000601340` at `edf32f8e`), and `remote-gui-focus-timeout.md:123-125` cites run `51002530063` at earlier commit `bfbe80bb`. Querying `https://api.github.com/repos/michielvha/vh-adlc/commits/af0e3fd566435719f5c88f6ee0aea6dc0daf1b74/check-runs` shows run `51008301234` on `af0e3fd5` completed with all 6 jobs succeeding (`remote-gui` job `157477917574`, `verify`, `checker`, `checker-macos`, `paseo-hosts`, `version / version`).
PROPOSAL: Record the passing exact-commit CI run URL (`51008301234` for `af0e3fd5`, or the run for the next commit after fixes) in the Evidence section of both maintenance records before completion.

## CHECKS RUN

- `git rev-parse HEAD refs/review/main && git status --short && git log --oneline ea59cc98..af0e3fd5 && git diff --stat ea59cc98 af0e3fd5`, plus `git rev-parse a950f0a8^ bfbe80bb^ edf32f8e` and `git grep -n '0\.6\.[012]'`:
  Confirmed detached HEAD at `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74`, `refs/review/main` at `ea59cc98f201ef222284544821d9d9c84a274acc`, clean working tree, task bases `5c391c1080bf79af15b55bd7fdfb05d4b5b8904a` and `edf32f8eeed1e3e45f1ffce4cba84185e480e93b`, 13 changed files (`851 insertions(+), 13 deletions(-)`) all within the two records' declared Affected paths, and version `0.6.2` aligned across both plugin manifests and `tests/remote-gui/package.test.ts`.
- `cd plugins/remote-gui && GOOS=linux GOARCH=amd64 go vet ./...`, `go build ./cmd/remote-gui`, `go test -c ./internal/browser`, `go test -c ./internal/proxy`, `golangci-lint config verify`, `golangci-lint run`, `go mod tidy -diff` (Go 1.27.5 darwin/arm64, `GOCACHE=$TMPDIR/gocache`, `GOPROXY=off`):
  All exited 0; `golangci-lint run` reported `0 issues.`.
- `bun test tests/remote-gui/package.test.ts` (Bun 1.4.5):
  9 passed (`0.6.2` manifests, catalog paths, CI wiring, docs checks, viewer diagnostic redaction); 3 failed on macOS with `ENOENT: posix_spawn '/usr/bin/bash'` (macOS has `/bin/bash`).
- `cd plugins/remote-gui && go test -v -race -count=10 -run TestMobile ./internal/proxy`:
  Failed to build natively on macOS because `internal/state/peer.go` uses Linux-only `syscall.Ucred` / `SO_PEERCRED`.
- `docker info`:
  Blocked by sandbox (`permission denied` on `/var/run/docker.sock` and `operation not permitted` reading `~/.docker/config.json`).
- Standalone Go sizing probes under `$TMPDIR/sizing_probe` (`go test -v -race -count=1 ./...` and `go test -race -count=10 -run TestBranch_ ./...`), copying `geometryController`, `reconcile`, `apply`, `restartAttempts`, `normalWindows`, `FitWindows`, and all 8 `TestSizingLoop_*` tests verbatim from `af0e3fd5`:
  - All 8 branch tests (`TestBranch_*`): passed `10/10` under `-race` (`5.972s`).
  - `TestProbeA_StubbornMenuAfter5AttemptRecoveryLocksOutMenusAndRetries`: `after 1h settled: confirmed=false attempts=5 transientFailures=5`; `ordinary menu after 1h: X=380 (want 290)`; `normal window after drift: width=500 (want 390)` (confirmed F-01).
  - `TestProbeB_StubbornMenuOpenCloseBurnsNormalAttemptsAndLocksOut`: `after 5 stubborn popup open/close cycles (normal window NEVER moved): attempts=5 confirmed=true`; `after 1h settled: confirmed=false attempts=5 transientFailures=5`; `ordinary menu after 1h: X=380 (want 290)` (confirmed F-01).
  - `TestProbeC_OrdinaryMenuAfterStubbornMenu`: `ordinary menu replacing stubborn menu: X=380 (want 290)` (matches Definition item 3 until a size is confirmed).
  - `TestProbeD_NormalWindowRefitsAfterGivingUp`: `after 1h at 390: confirmed=false attempts=5`; `after drift to 500: width=500` (confirmed F-01).
  - `TestProbeE_ViewerResizeSuccessDoesNotResetTransientFailuresBeforeNextTick`: `ordinary menu right after successful viewer resize: X=380 (want 290), transientFailures=5` (confirmed F-02).
  - `TestProbeF_SlowDeliberateResize`: `20 slow resizes (11s apart): width=390 corrections=20` (pulled back once per resize when spaced >10 s apart, consistent with Definition item 2 and the preserved contract; resizes <10 s apart stop after 5).
  - `TestProbeG_SettledStubbornPopupOpenCloseLoop`: `30 open/close cycles of stubborn popup when settled: Configure(390) calls=90` (closing a failed popup while `fitSince >= 10s` runs Case 4 and reconfirms, resetting both counters on the next tick).
  - `TestProbeH_MovingInViewMenuPreventsSettlingReset`: `after 30s of moving in-view tooltip: attempts=5 width_after_drift=500 (want 390)` (confirmed F-02).
  - `TestProbeI_SameMenuExactCallCount`: `same stubborn menu: Configure(390) calls=2 (corrections=1)` (confirmed F-03 looseness in `viewport_test.go:451`).
- Standalone Python focus helper probe under `$TMPDIR/mobile_probe/probe_py.py` (`python3 probe_py.py`) running the real `plugins/remote-gui/internal/browser/mobile_focus.py` against a realistic `dbus-python` stand-in (`DBusException` with message in `args[0]` and error name in `_dbus_error_name`, asserting `timeout=0.08` on every call):
  - All 8 D-Bus call points (`GetChildren`, `GetConnectionUnixProcessID`, `GetMatches`, `GetState`, `GetExtents`, `GetRoleName`, `Properties.Get`, `GetAttributes`) raising `org.freedesktop.DBus.Error.NoReply` produced `timed_out=True, field=None` (49 bytes <= 512).
  - `org.freedesktop.DBus.Error.Timeout`, `org.freedesktop.DBus.Error.TimedOut`, `org.freedesktop.DBus.Error.UnknownObject`, `None` error name, and empty `GetMatches` produced `timed_out=False, field=None`.
  - Verified against libdbus documentation: `dbus_connection_send_with_reply_and_block` sets `DBUS_ERROR_NO_REPLY` (`org.freedesktop.DBus.Error.NoReply`) for method reply timeouts; `Timeout` (socket `ETIMEDOUT`) and `TimedOut` (service activation) do not apply to method reply timeouts on this private bus without activation.
- Standalone Go `mobileFocus.sample` probe under `$TMPDIR/mobile_go_probe` (`go test -v -race -count=10 ./...`):
  Passed `10/10` (`1.282s`), confirming `timed_out: true` returns `errMobileFocusUnavailable`, `timed_out: false` with `field: null` returns `(nil field, nil error)`, and a stale `timed_out: true` reply for a canceled sequence is discarded without affecting the next sequence.
- Standalone Bun fake-clock probe of the real `plugins/remote-gui/internal/proxy/mobile.js` (`bun run $TMPDIR/mobile_probe/probe_js.ts`):
  - `unopened_prompt_permanent_503`: prompt shown from first check started at `75ms` (`lease=575ms`), closed at `580ms`; permanent 503 never extended the lease.
  - `open_keyboard_permanent_503`: last good check started at `245ms` (`lease=745ms`); keys `@600ms:SENT`, `@740ms:SENT`, `@750ms:BLOCKED`, `@800ms:BLOCKED`, `@1500ms:BLOCKED`, `@3000ms:BLOCKED`; keyboard closed at `3745ms` (`745ms + 3000ms` exactly).
  - `open_keyboard_900ms_503_then_recovers`: blocked keys during pause, resumed typing after recovery, stayed open.
  - `open_keyboard_200_null`: closed keyboard immediately at `425ms`.
- `curl -sS https://api.github.com/repos/michielvha/vh-adlc/commits/af0e3fd566435719f5c88f6ee0aea6dc0daf1b74/check-runs` (failed DNS resolution inside sandbox; read-only `curl` outside sandbox succeeded):
  Run `51008301234` on `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74` returned all 6 check runs `completed` / `success`: `remote-gui` (`job/157477917574`), `verify`, `checker`, `checker-macos`, `paseo-hosts`, and `version / version`.
- Could not check locally:
  - Native Linux `go test -race ./...` inside `plugins/remote-gui` (host is darwin/arm64; Docker is blocked by the sandbox).
  - Real Linux Chromium/noVNC/AT-SPI browser suites (`viewport.e2e.test.ts`, `mobile.e2e.test.js`, `legacy.e2e.test.ts`) and the `/usr/bin/bash` cases of `package.test.ts`; these ran and passed in hosted CI run `51008301234` (`remote-gui` job `157477917574`).
- Final `git rev-parse HEAD && git status --short`:
  Clone untouched, clean working tree at `af0e3fd566435719f5c88f6ee0aea6dc0daf1b74`.
```

Disposition. F-01 to F-03 concern #414, which now has its own branch. F-04: fixed, the stand-in's error text differs
from its D-Bus name and every question must carry the 80 ms limit. F-05: the run for the final commit is added here once
it exists. No finding concerns this fix's product code, and it has not changed since.

### R-2

Target: `2f71274229cf186e9783502020f8bbf422dfbfe7`. Dispatched as R-1.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The CLI ran one read-only request outside its sandbox after DNS failed inside it.
Reply SHA-256: `df9b8c91ca2778f132cfb9402b12f5fee6bcb944503560e428b862e64e058729`.

```text
NO FINDINGS

## CHECKS RUN

- `git rev-parse HEAD refs/review/main`, `git status --short`, `git log --oneline 0fba726f..2f712742`, `git diff --stat 0fba726f 2f712742`, `git diff 0fba726f 2f712742`, and `git show --no-patch --format=fuller 2f71274229cf186e9783502020f8bbf422dfbfe7`:
  Confirmed detached HEAD at `2f71274229cf186e9783502020f8bbf422dfbfe7`, parent and `refs/review/main` at `0fba726f7e2d8b31a1630e3866f2e21cb9721b57` (matching the record's Task base), clean working tree, 1 commit with Conventional Commit message and no AI credit trailer, and 8 changed files (`354 insertions(+), 6 deletions(-)`) matching the record's declared Affected paths.
- `grep -rn "0\.6\.[012]" plugins/remote-gui tests/remote-gui .agents .claude-plugin docs/internal/maintenance/remote-gui-focus-timeout.md` and `grep -rn "errMobileFocusUnavailable\|editableAt\|mobileFocus\|mobileSample\|timed_out\|TimedOut" plugins/remote-gui`:
  Confirmed `0.6.1` matches across `plugins/remote-gui/plugin.json`, `plugins/remote-gui/.claude-plugin/plugin.json`, and `tests/remote-gui/package.test.ts`, and confirmed all callers of `editableAt`, `mobileFocus.sample`, and `errMobileFocusUnavailable`.
- `cd plugins/remote-gui && go version && GOOS=linux GOARCH=amd64 go vet ./... && GOOS=linux GOARCH=amd64 go build -o $TMPDIR/remote-gui-bin ./cmd/remote-gui && GOOS=linux GOARCH=amd64 go test -c -o $TMPDIR/browser.test ./internal/browser && GOOS=linux GOARCH=amd64 go test -c -o $TMPDIR/proxy.test ./internal/proxy && go mod tidy -diff && golangci-lint --version && golangci-lint config verify && GOOS=linux GOARCH=amd64 golangci-lint run` (`go1.27.5 darwin/arm64`, `golangci-lint 2.15.0`, `GOPROXY=off`):
  All exited 0; `golangci-lint run` reported `0 issues.`.
- `bun --version && bun test tests/remote-gui/package.test.ts` (Bun 1.4.5):
  9 passed (`0.6.1` manifests, catalog paths, CI wiring, docs checks, viewer diagnostic redaction); 3 failed on macOS with `ENOENT: no such file or directory, posix_spawn '/usr/bin/bash'` (macOS ships `/bin/bash`).
- `docker info`:
  Blocked by the sandbox (`operation not permitted` on `~/.docker/config.json`, `permission denied` on `/var/run/docker.sock`).
- `python3 $TMPDIR/probe_py.py` running the real `plugins/remote-gui/internal/browser/mobile_focus.py` over a `SOCK_DGRAM` socketpair (fd 3) against a realistic `dbus-python` and `Atspi` stand-in (separate `_dbus_error_name` and message, real `Atspi.StateType` bit positions, asserting `introspect=False` and `timeout == 0.08` on every call):
  All 23 cases passed. All 9 D-Bus call sites (`GetChildren`, `GetConnectionUnixProcessID`, `GetMatches`, `GetState`, `GetExtents`, `GetRoleName`, `Properties.Get`, parent `GetRoleName`, `GetAttributes`) raising `org.freedesktop.DBus.Error.NoReply` produced `timed_out=True, field=None` (49 bytes <= 512). `UnknownObject`, `Timeout`, `TimedOut`, `None` error name (each with `"NoReply."` in the message text), `IndexError`, `TypeError`, `ValueError`, empty `GetMatches`, 2 matches, `READ_ONLY`, and out-of-bounds points produced `timed_out=False, field=None` (51 bytes). Valid `url`, `email`, and `password` fields produced `timed_out=False` with expected modes (143 to 148 bytes). Only `org.freedesktop.DBus.Error.NoReply` represents a D-Bus method reply timeout (`dbus_connection_send_with_reply_and_block`); `Timeout` (socket `ETIMEDOUT`) and `TimedOut` (activation timeout) do not apply on this private abstract-socket bus without service activation.
- `cd $TMPDIR/go_probe && go test -v -race -count=10 ./...` copying `mobileFocus.sample` and `mobileSample` verbatim from `2f712742` and running `accessibilityFake` verbatim from `mobile_test.go` (adapted to macOS `SOCK_DGRAM`):
  Passed `10/10` (`1.987s`): `TestBranchHelperAndFakePass` passed all 7 checks against `2f712742`'s `mobile_focus.py`; `TestMainHelperFailsNewTest` confirmed `0fba726f`'s helper misclassifies `NoReply` as `"no field"`; `TestStaleTimedOutDoesNotLeakIntoNextSample` confirmed a stale `timed_out: true` reply for a canceled sequence is discarded without poisoning the next `field: null, timed_out: false` reply, and a `timed_out: true` reply with a non-nil `field` fails closed with `errMobileFocusUnavailable`.
- `bun run $TMPDIR/probe_js.mjs` loading the real `plugins/remote-gui/internal/proxy/mobile.js` under a deterministic fake clock:
  All 7 cases passed: initial tap with permanent 503 stopped after 5 attempts without showing a prompt; unopened prompt with permanent 503 closed at `575ms` (`75 + 500`, lease not extended); open keyboard with permanent 503 (while `editable-phase` kept returning 200) sent a key at `740ms`, blocked keys at `745ms`, `1500ms`, and `3744ms`, and closed at `3745ms` (`745 + 3000`); 900ms of 503 paused, discarded keys, and resumed after recovery; `200 null` closed immediately at `415ms`; one `503` followed by `200 null` stayed open on `503` and closed immediately on `200 null` at `435ms`; focus moving to a different field token closed immediately at `415ms`.
- `curl -sS https://api.github.com/repos/michielvha/vh-adlc/commits/2f71274229cf186e9783502020f8bbf422dfbfe7/check-runs` (failed DNS resolution inside the sandbox; read-only retry outside the sandbox succeeded):
  CI run `51017621769` on exact commit `2f71274229cf186e9783502020f8bbf422dfbfe7` completed with all 6 check runs `completed` / `success`: `remote-gui` (`https://github.com/michielvha/vh-adlc/actions/runs/51017621769/job/157509301232`), `verify`, `checker`, `checker-macos`, `paseo-hosts`, and `version / version`. Note that this run ID is not yet recorded in `docs/internal/maintenance/remote-gui-focus-timeout.md` at `2f712742` because it ran after the commit was pushed; it can be appended as bookkeeping per `lifecycle.md`.
- Could not check locally:
  - Native Linux `go test -race ./...` inside `plugins/remote-gui` (host is darwin/arm64 and Docker is blocked by the sandbox); covered by passing CI `remote-gui` job `157509301232`.
  - Real Linux Chromium/noVNC/AT-SPI browser suite (`tests/remote-gui/mobile.e2e.test.js`) and the `/usr/bin/bash` cases of `tests/remote-gui/package.test.ts`; covered by passing CI `remote-gui` job `157509301232`.
  - The real-browser timeout-injection runs recorded in `Evidence` (require a modified scratch binary inside Linux/Docker, which the sandbox blocks).
- Final `git rev-parse HEAD && git status --short && git diff --stat 0fba726f 2f712742`:
  Clone untouched, clean working tree at `2f71274229cf186e9783502020f8bbf422dfbfe7`.
```

## State

Locally complete at `2f712742`: the required checks passed at that commit and R-2 has no findings. The commit that adds
this section changes only this record. The workstream orchestrator merges.
