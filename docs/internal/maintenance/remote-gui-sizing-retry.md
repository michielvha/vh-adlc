---
issue: https://github.com/michielvha/vh-adlc/issues/414
---

# Maintenance: retry a browser size that did not hold

## Definition

Outcome: when the shared browser doesn't keep the viewer's size, remote-gui tries again a bounded number of
times, then stops and says so. The workstream orchestrator approved this product change on 2026-12-22 with
three conditions: retry only while the last attempt is unconfirmed, with a growing pause and a limit; report a
mismatch that remains; and don't keep pulling back a window a person resizes.

Preserved contract, from the [sizing spec](../../specs/remote-gui-adaptive-sizing.md): the browser fills the
active viewer, new normal windows take the current size, menus stay inside the visible area, and a failed
resize restores the previous geometry. A single deliberate resize is therefore still set back once.

Task base: `5c391c1080bf79af15b55bd7fdfb05d4b5b8904a`.

Affected paths:

- `plugins/remote-gui/internal/browser/viewport.go`, `viewport_test.go` and `browser.go`
- `plugins/remote-gui/internal/state/state.go`
- `plugins/remote-gui/internal/session/session.go` and `daemon.go`
- `plugins/remote-gui/README.md` and `skills/remote-gui/SKILL.md`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.1, set by the
  orchestrator because 0.6.0 lands first
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change:

1. The sizing loop corrects normal windows that don't fit, and repeats a failed attempt, at most five times. The
   pause starts at 0.3 s and doubles. Changes to menus and other transient windows, while the normal windows
   fit, are applied at once as before and don't count.
2. A new count starts with a viewer request, a relaunch, another set of normal windows, or a size that held for
   ten seconds.
3. After the fifth attempt the loop leaves the windows alone and `status` shows `sizing_diagnostic:
   browser-size-mismatch`. The field disappears once a size is confirmed. It is separate from `diagnostic`, because
   a session that stops with `diagnostic` set ends as `failed`.

Required checks:

- The new tests pass ten times in a row, and those for the changed behaviour fail with main's loop.
- The remote-gui CI job on the pushed commit, which includes the real browser suites.

## Evidence

The failure in [run 50983564532](https://github.com/michielvha/vh-adlc/actions/runs/50983564532) is described on
the issue. Its final state matches this defect. That the run took this path, and why its first attempt failed, is
not established, and the defect has not been reproduced with a real Chromium.

`golang:1.27.2` in Docker on an arm64 Mac, `-race`, 2026-12-22. The tests run the real loop in fake time against a
fake browser.

| Test | Main's loop | Branch |
| --- | --- | --- |
| The browser undoes the first 1, 2, 3 or 4 resizes | failed: still 500 wide after one attempt | passed |
| The size never holds, for an hour | failed: one attempt, nothing reported | passed: five attempts, then reported |
| A person resizes again after every correction | failed: 200 corrections | passed: five corrections, then left alone |
| 40 menu changes in 8 seconds, then one resize | passed | passed |

The branch passed all of them, and the existing viewport tests, 10 of 10. `go vet` found nothing.

Raw output of the repeat on the branch with main and 0.6.0 merged in, Go 1.27.5. `### branch` is ten runs of every
sizing and viewport test; `### main's loop` is one run of the new tests with main's `viewport.go`.

```text
go: downloading go1.27.5 (linux/arm64)
vet 0
### branch
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	4.376s
### main's loop
--- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold (0.16s)
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/1 (0.01s)
        viewport_test.go:290: width 500 after 1 attempts, diagnostic ""
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/2 (0.01s)
        viewport_test.go:290: width 500 after 1 attempts, diagnostic ""
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/3 (0.01s)
        viewport_test.go:290: width 500 after 1 attempts, diagnostic ""
    --- FAIL: TestSizingLoop_RetriesASizeTheBrowserDidNotHold/4 (0.00s)
        viewport_test.go:290: width 500 after 1 attempts, diagnostic ""
--- FAIL: TestSizingLoop_StopsAndReportsASizeThatNeverHolds (0.30s)
    viewport_test.go:302: width 500 after 1 attempts, diagnostic ""
--- FAIL: TestSizingLoop_LeavesAWindowThePersonKeepsResizing (0.01s)
    viewport_test.go:337: the window is 390 wide instead of the person's 800 after 200 corrections, diagnostic ""
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/browser	0.507s
FAIL
```

CI run [50991563597](https://github.com/michielvha/vh-adlc/actions/runs/50991563597) at
`a950f0a8a9f8562ffcf423be345a4c1bcffd4faf` passed every job, before the version change and the merge of
main. The remote-gui job ran the module checks, golangci-lint (0 issues), the phone test and `adaptive real noVNC
viewport` with Chromium and with Firefox as the viewer.

## Reviews

None yet.

## State

Review pending.
