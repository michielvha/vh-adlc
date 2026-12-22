---
issue: https://github.com/michielvha/vh-adlc/issues/278
---

# Maintenance: name the cause when typed text is missing in the phone test

## Definition

Outcome: when typed text is missing, the phone test's failure message shows what the viewer reported and which keys
it sent. The workstream orchestrator approved this on 2026-12-22. It fixes none of the causes.

Preserved contract: the test passes and fails on the same conditions as before. No wait, retry or limit changes, and
no product code changes, so the remote-gui version stays the same.

Task base: `ea59cc98f201ef222284544821d9d9c84a274acc`.

Affected paths: `tests/remote-gui/mobile.e2e.test.js` and this record.

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change: the page records the viewer's typing notices from the start. Three checks print them, the RFB key
frames and the last focus replies when they fail: the corrected address, the Unicode text and the Backspace after it.
The last two still compare the whole field with strict deep equality. This tells apart three causes that leave the
same field: a key the viewer discarded and reported, a keyboard it closed
([#419](https://github.com/michielvha/vh-adlc/issues/419)), and a key it sent that the remote side lost
([#243](https://github.com/michielvha/vh-adlc/issues/243)).

Required checks:

- The changed test passes ten times in a row, and a forced discard fails with the notice and no Backspace frame.
- The remote-gui CI job on the pushed commit.

## Evidence

`ubuntu:26.04` in Docker on an arm64 Mac, 4 CPUs, Chrome 159.0.8154.112, x11vnc 0.9.17, 2026-12-22. The binary was
main's code with its amd64 platform check removed.

The changed test passed 10 of 10. A scratch copy that answered the focus check with 503 while Backspace was pressed
failed 2 of 2. The first failure:

```text
AssertionError: The remote field holds [122,233,101,769,128512] instead of [122,233,101,769]; viewer notices, in ms since typing began: [[402,"Typing paused. Checking connection…"],[743,"Typing resumed. Re-enter missed keys."]]; RFB key frames: []; focus replies: [[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"],[200,"text"]]
```

## Reviews

None yet.

## State

Review pending.
