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

Task base: `edf32f8eeed1e3e45f1ffce4cba84185e480e93b`, the head of the fix for
[#414](https://github.com/michielvha/vh-adlc/issues/414). Both land in one PR, and the orchestrator has them reviewed
together. That fix has [its own record](remote-gui-sizing-retry.md).

Affected paths:

- `plugins/remote-gui/internal/browser/mobile_focus.py`, `mobile.go` and `mobile_test.go`
- `plugins/remote-gui/internal/proxy/mobile_test.go`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.2, set by the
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
and the real Go client against stand-ins for the D-Bus bindings.

```text
go version go1.27.5 linux/arm64
Python 3.13.5
vet 0
### branch, ten runs
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	1.358s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.084s
### the helper from main
--- FAIL: TestMobileFocus_OnlyATimeoutIsUnavailable (0.06s)
    mobile_test.go:149: check 2 answered "no field" instead of "unavailable"
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.087s
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/proxy	1.052s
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

CI run [51002530063](https://github.com/michielvha/vh-adlc/actions/runs/51002530063) at
`bfbe80bb3bac0049fee2dca0ce92ba287c950e20` passed every job, among them the remote-gui job with the phone test. The next
commit changes only the sizing tests and the two records.

## Reviews

None yet.

## State

Review pending.
