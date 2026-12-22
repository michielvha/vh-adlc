---
issue: https://github.com/michielvha/vh-adlc/issues/278
---

# Maintenance: name the cause when typed text is missing in the phone test

## Definition

Outcome: when typed text is missing, the phone test's failure message shows what the viewer reported and which keys
it sent. The workstream orchestrator approved this on 2026-12-22. It fixes none of the causes.

Preserved contract: the test passes and fails on the same conditions as before. No product code changes, so the
remote-gui version stays the same. Two waits that had no limit now have one (point 2 below). They could only end in the
test's own 90 second limit, so the verdict is the same, only sooner and with a reason.

Task base: `ea59cc98f201ef222284544821d9d9c84a274acc`.

Affected paths: `tests/remote-gui/mobile.e2e.test.js` and this record.

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change:

1. The page records the viewer's typing notices from the start. When typed text is missing, the failure shows what the
   viewer said when typing began, what it says now, the notices between, the RFB key frames and the last focus
   replies. This covers the corrected address, the Unicode text and the Backspace after it. The last two still compare
   the whole field with strict deep equality. It tells apart a key the viewer discarded, a keyboard it closed
   ([#419](https://github.com/michielvha/vh-adlc/issues/419)), and a key it sent that the remote side lost
   ([#243](https://github.com/michielvha/vh-adlc/issues/243)).
2. The two waits for the viewer's next focus check fail after 5.5 seconds with the same evidence. A viewer with an open
   prompt or keyboard checks about every 200 ms and closes it after at most three seconds without an answer, so a
   check that is that late never comes.
3. Collecting the evidence takes at most three seconds and can't replace the failure it explains.

Required checks:

- The changed test passes ten times in a row. A closed keyboard, a pause that began before typing and a page that no
  longer answers each fail with their own message.
- The remote-gui CI job on the pushed commit.

## Evidence

`ubuntu:26.04` in Docker on an arm64 Mac, 4 CPUs, Chrome 159.0.8154.112, x11vnc 0.9.17, 2026-12-22. The binary was
main's code with its amd64 platform check removed.

The hang in CI. [Job 157445564724](https://github.com/michielvha/vh-adlc/actions/runs/50998470271/job/157445564724) at
`5a6253caad7996c1c9deabaebf36b1ca7051ab50` ended with "killed 1 dangling process" and "this test timed out after
90000ms", without a message. Main's unchanged test does the same, 2 of 2, when one focus check times out just before it
waits for a held lookup: the keyboard closes (#419) and the viewer never asks again. The one process left there is the
viewer's Chromium, because the bus monitor has already stopped. The CI log doesn't show where it waited, so that it hung
there is inferred from the same signature.

Output of the three forced failures, twice each, and of ten runs of the changed test:

```text
### closed
Google Chrome 159.0.8154.112 
RUN 1 exit 1 load 1.52
AssertionError: The viewer stopped checking the remote field; the viewer said "Typing follows the shared browser’s focus." when typing began and "keyboard closed" now; notices between, in ms: [[228,"keyboard closed"]]; RFB key frames: []; focus replies: [[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,null]]
      at awaitLookup (/t/tests/remote-gui/mobile.closed.test.js:209:34)
      at /t/tests/remote-gui/mobile.closed.test.js:575:19
 0 pass
RUN 2 exit 1 load 1.93
AssertionError: The viewer stopped checking the remote field; the viewer said "Typing follows the shared browser’s focus." when typing began and "keyboard closed" now; notices between, in ms: [[224,"keyboard closed"]]; RFB key frames: []; focus replies: [[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,null]]
      at awaitLookup (/t/tests/remote-gui/mobile.closed.test.js:209:34)
      at /t/tests/remote-gui/mobile.closed.test.js:575:19
 0 pass
### paused
Google Chrome 159.0.8154.112 
RUN 1 exit 1 load 2.23
AssertionError: The remote field holds [122,233,101,769,128512] instead of [122,233,101,769]; the viewer said "Typing paused. Checking connection…" when typing began and "Typing paused. Checking connection…" now; notices between, in ms: []; RFB key frames: []; focus replies: [[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null]]
      at assertTyped (/t/tests/remote-gui/mobile.paused.test.js:214:20)
      at /t/tests/remote-gui/mobile.paused.test.js:623:15
 0 pass
RUN 2 exit 1 load 2.06
AssertionError: The remote field holds [122,233,101,769,128512] instead of [122,233,101,769]; the viewer said "Typing paused. Checking connection…" when typing began and "Typing paused. Checking connection…" now; notices between, in ms: []; RFB key frames: []; focus replies: [[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null]]
      at assertTyped (/t/tests/remote-gui/mobile.paused.test.js:214:20)
      at /t/tests/remote-gui/mobile.paused.test.js:623:15
 0 pass
### frozen
Google Chrome 159.0.8154.112 
RUN 1 exit 1 load 2.50
AssertionError: The remote field holds [122,233,101,769,128512] instead of [122,233,101,769]; the viewer said "unknown" when typing began and "unknown" now; notices between, in ms: []; RFB key frames: []; focus replies: [[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null]]
      at assertTyped (/t/tests/remote-gui/mobile.frozen.test.js:214:20)
      at /t/tests/remote-gui/mobile.frozen.test.js:624:15
 0 pass
RUN 2 exit 1 load 2.42
AssertionError: The remote field holds [122,233,101,769,128512] instead of [122,233,101,769]; the viewer said "unknown" when typing began and "unknown" now; notices between, in ms: []; RFB key frames: []; focus replies: [[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null],[503,null]]
      at assertTyped (/t/tests/remote-gui/mobile.frozen.test.js:214:20)
      at /t/tests/remote-gui/mobile.frozen.test.js:624:15
 0 pass
### branch
RUN 1 exit 0 load 3.18
RUN 2 exit 0 load 3.13
RUN 3 exit 0 load 2.88
RUN 4 exit 0 load 2.28
RUN 5 exit 0 load 2.76
RUN 6 exit 0 load 3.15
RUN 7 exit 0 load 2.53
RUN 8 exit 0 load 3.31
RUN 9 exit 0 load 4.71
RUN 10 exit 0 load 4.00
```

## Reviews

### R-1

Target: `5a6253caad7996c1c9deabaebf36b1ca7051ab50`. Dispatched by the workstream orchestrator through the `agy` CLI in a
private clone that it reports unchanged. The owner chose this reviewer to the orchestrator.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The CLI ran one command outside its sandbox after DNS failed inside it.
Reply SHA-256: `00dfff3b3cd21e5fb1131e0e699bd662bd9cd7ed3fc6b03c3cc052d0e065cf25`.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/remote-gui-typing-evidence.md (Required checks, Evidence)
EVIDENCE: The Definition requires "The remote-gui CI job on the pushed commit" (lines 28-31), and Evidence records no CI result. Querying `https://api.github.com/repos/michielvha/vh-adlc/commits/5a6253caad7996c1c9deabaebf36b1ca7051ab50/check-runs` and `https://api.github.com/repos/michielvha/vh-adlc/actions/jobs/157445564724` shows workflow run `50998470271` job `remote-gui` (`157445564724`) completed with conclusion `failure`: step 8 (`Verify browser phases and session continuity`, `2026-12-22T07:21:18Z` to `2026-12-22T07:22:50Z`) exited with code 1.
PROPOSAL: Inspect the step 8 failure log for job `157445564724` to identify what failed, resolve any defect, and record a passing `remote-gui` CI run on the reviewed commit before completing the task.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: tests/remote-gui/mobile.e2e.test.js:188-194, tests/remote-gui/mobile.e2e.test.js:346, tests/remote-gui/mobile.e2e.test.js:594, tests/remote-gui/mobile.e2e.test.js:602
EVIDENCE: `typingEvidence` filters `notices.filter(([time]) => time >= since)` and reports neither the `#mobile-hint` state at `since` nor its current state on failure. Between sending the Unicode text (line 595) and recording `deleteStarted = Date.now()` (line 602), the test waits up to 1500ms (line 597) without checking editor focus or `#mobile-hint`; in `plugins/remote-gui/internal/proxy/mobile.js:129`, `updateEditingStatus()` mutates `hint.textContent` only when the text changes, and `recoveryTimer` is 3000ms (`mobile.js:125`, longer than line 604's 1500ms wait). If typing pauses or `clear()` hides `#mobile-hint` before `since`, subsequent key discards or typing into a closed keyboard trigger no `#mobile-hint` mutation, so `typingEvidence` prints `viewer notices, in ms since typing began: []` alongside `RFB key frames: []` (reproduced in scratch simulation `probe.mjs`, Cases 1 and 2).
PROPOSAL: Report the viewer's `#mobile-hint` state at `since` (or the last recorded notice before `since` together with the current `hint.hidden` and `hint.textContent` at failure time) so a pause or keyboard close that began just before `since` is still named.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: tests/remote-gui/mobile.e2e.test.js:317-361
EVIDENCE: Lines 325 and 339 deliberately type `'x'` and `'q'` while paused, setting `missedInput = true` in `plugins/remote-gui/internal/proxy/mobile.js:259`, and `mobile.js` resets `missedInput` only in `clear()` (`mobile.js:56`). When `addressStarted` is recorded at line 346, `missedInput` is still `true`, so any transient pause-and-resume during or after typing the corrected address causes `mobile.js:117` to write `'Typing resumed. Re-enter missed keys.'` even when zero address keys were discarded (reproduced in scratch simulation `probe.mjs`, Case 3).
PROPOSAL: Record the initial `#mobile-hint` state before typing (showing that `'Typing resumed. Re-enter missed keys.'` was already active from lines 317-343) or note the stale `missedInput` state in the address check's failure output so a transient pause is not mistaken for a discarded address key when all RFB key frames were sent.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: tests/remote-gui/mobile.e2e.test.js:189-191
EVIDENCE: `const notices = await page.evaluate(() => window.typingNotices).catch(() => []);` falls back to `[]` only on rejection, not when `evaluate` resolves to a non-array such as `undefined`, in which case `notices.filter(...)` throws a `TypeError` that replaces the `AssertionError` (confirmed in `probe.mjs`, Case 4). Unlike `captureFailure()` (`timeout: 3000`, line 166), `page.evaluate` also runs without a timeout.
PROPOSAL: Guard with `Array.isArray(notices) ? notices : []` (or return `Array.isArray(window.typingNotices) ? window.typingNotices : []` inside `page.evaluate`) and bound the evaluation with a short timeout so diagnostic collection cannot mask the original assertion failure.

## CHECKS RUN

- `/Library/Developer/CommandLineTools/usr/bin/git status && /Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD refs/review/main && /Library/Developer/CommandLineTools/usr/bin/git log --stat --oneline ea59cc98f201ef222284544821d9d9c84a274acc..5a6253caad7996c1c9deabaebf36b1ca7051ab50 && /Library/Developer/CommandLineTools/usr/bin/git diff ea59cc98f201ef222284544821d9d9c84a274acc 5a6253caad7996c1c9deabaebf36b1ca7051ab50`:
  Clean detached HEAD at `5a6253caad7996c1c9deabaebf36b1ca7051ab50`; `refs/review/main` is `ea59cc98f201ef222284544821d9d9c84a274acc`. Diff touches only `docs/internal/maintenance/remote-gui-typing-evidence.md` and `tests/remote-gui/mobile.e2e.test.js` (83 insertions, 5 deletions). No product code, waits, retries, limits or plugin versions changed; no private user input or credentials are logged by the new reporting.
- `bun test tests/remote-gui/mobile.e2e.test.js`:
  Exited 0 (`bun test v1.4.5`; 0 pass, 1 skip, 0 fail; file parses and imports cleanly with `REMOTE_GUI_MOBILE_E2E` unset).
- `cd plugins/remote-gui && GOOS=linux go build -o <tmp>/remote-gui ./cmd/remote-gui && GOOS=linux go vet ./... && for pkg in $(GOOS=linux go list ./...); do GOOS=linux go test -c -o <tmp>/pkg.test "$pkg" || exit 1; done`:
  Exited 0 on Go `1.27.5` (`darwin/arm64` cross-compiling to Linux); all packages built, passed `go vet`, and compiled their test binaries.
- `bun -e '...'` (verifying `node:util` `isDeepStrictEqual` against `node:assert/strict` `assert.deepEqual` on arrays, `null`, `undefined`, mismatched types and extra properties):
  Exited 0; verdicts matched on all tested cases.
- `bun <tmp>/probe.mjs` (simulating `mobile.js`'s `updateEditingStatus` / `clear` / `validEdit` state transitions with `mobile.e2e.test.js`'s `typingNotices` and `typingEvidence` logic):
  Exited 0; reproduced empty `viewer notices` when paused or closed before `since` (Cases 1 and 2), stale `missedInput` emitting `"Typing resumed. Re-enter missed keys."` on the address check with zero keys discarded (Case 3), and `TypeError` when `notices` is `undefined` (Case 4).
- `curl -sS https://api.github.com/repos/michielvha/vh-adlc/commits/5a6253caad7996c1c9deabaebf36b1ca7051ab50/check-runs`, `.../actions/jobs/157445564724`, `.../check-runs/157445564724/annotations`, `.../actions/runs/50998470271/artifacts` (ran outside sandbox after sandboxed `curl` failed DNS resolution):
  Observed CI run `50998470271` on `5a6253caad7996c1c9deabaebf36b1ca7051ab50`: `verify` (`157445564737`) `completed`/`success`, `paseo-hosts` (`157445564659`) `completed`/`success`, `checker-macos` (`157445564644`) `completed`/`success`, `checker` (`157445564158`) `in_progress`, and `remote-gui` (`157445564724`) `completed`/`failure` at step 8 (`Verify browser phases and session continuity`, exit code 1, 0 artifacts uploaded).
- `docker version`:
  Blocked by sandbox (`permission denied while trying to connect to the docker API at unix:///var/run/docker.sock`).
- `/Library/Developer/CommandLineTools/usr/bin/git status && /Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD`:
  Confirmed checkout remained clean at `5a6253caad7996c1c9deabaebf36b1ca7051ab50` after all checks.

Could not check:
- Running `tests/remote-gui/mobile.e2e.test.js` end-to-end (10 consecutive passes and the forced-503 discard failure): requires Linux/X11/x11vnc/noVNC/Chromium or Docker, and Docker is blocked by the sandbox on this arm64 Mac.
- Executing `plugins/remote-gui` Go unit/browser tests natively: `remote-gui` targets Linux only.
- Reading the raw GitHub Actions log for failed step 8 of job `157445564724`: GitHub's job-log API requires authentication, and credentials were not read.
```

Disposition. All four findings are valid.

- F-01: the hang is explained under Evidence and now fails with its cause. The CI result for the final commit is added
  once it exists.
- F-02 and F-03: the message gives the viewer's state when typing began and at the failure, so an earlier pause is
  named and an old "Re-enter missed keys" is visible as old.
- F-04: collecting the evidence has a limit, and an unexpected answer counts as no notices.

## State

Review pending.
