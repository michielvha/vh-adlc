---
issue: https://github.com/michielvha/vh-adlc/issues/243
---

# Maintenance: keep common accented letters from getting lost while typing

## Definition

Outcome: 68 common accented letters and signs arrive every time they are typed in a browser session, also the first time
and in password fields. The workstream orchestrator approved this on 2026-12-23, on the owner's delegation.

Why this is maintenance: it restores an existing promise. AC-11 of the [mobile spec](../../specs/remote-gui-mobile.md)
says that each committed character reaches the remote field as ordinary keys. Today a letter outside the US keyboard map
is sometimes lost the first time, and after about 17 different ones new ones stop arriving. What the viewer sends, the
permissions and the existing output fields stay the same.

Preserved contract: each character is still one key press and one release, so the phone test stays unchanged. Letters
outside the 68 behave as before. A session still starts when the letters can't be prepared.

Task base: `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`.

Affected paths:

- `plugins/remote-gui/internal/xclip/`: `letters.go`, `letters_test.go` and the package comment in `xclip.go`
- `plugins/remote-gui/internal/browser/`: `browser.go`, `letters_test.go` and `lifecycle_test.go`
- `plugins/remote-gui/internal/state/state.go` and `plugins/remote-gui/internal/session/session.go`
- `plugins/remote-gui/README.md` and `plugins/remote-gui/skills/remote-gui/SKILL.md`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.3
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change: before x11vnc and Chromium read the key map, the session puts the characters on 34 media keys, two per
key.

- **Which keys.** Only keys that Chromium gives no function and whose symbol the viewer never sends, or that another key
  carries too. A key is used only if it still holds exactly the symbol expected there. A key with any other use is left
  alone, and the last pairs in the list then go without a key.
- **All or nothing.** The map is read back after writing. If a write failed or any other key changed, the original keys
  are written back and checked, over a new connection if needed. If that check fails too, this start attempt fails and
  the existing retry begins again with a new display.
- **Visible problems.** remote-gui keeps no log, so a problem goes into the session record. `status` shows it as a new
  optional field, `typing_diagnostic`. It is not an error: the session keeps today's typing for the missing letters.

Limits: other scripts and emoji keep the occasional first-time loss and the limit of about 17 per session, and the viewer
doesn't show when that limit is reached. A 35th candidate, keycode 201 (`XF86TouchpadOff`), is left out: its second
character never arrived in tests, and the cause is not known.

Required checks:

- The new tests pass ten times in a row, and fail with today's typing and with each safeguard removed.
- The unchanged phone test passes ten times in a row.
- The remote-gui CI job on the pushed commit, on amd64.

## Evidence

The cause, and the comparison with today's typing, are on
[the issue](https://github.com/michielvha/vh-adlc/issues/243#issuecomment-7979187521).

The browser test doesn't use the 50 ms delay from that investigation. The delay needs a relay between Chromium and the X
server, and remote-gui recognises its own browser windows by the process that is connected to the X server. That would
then be the relay. The test checks the cause instead: typing the 68 characters in a normal and a password field must
leave the key map unchanged. With today's typing it fails on every run, because the map changes and the letters stop
after the 17th.

2026-12-23, at `7643b2d2f903ee824a78be49491ebe69917cffe2`: `ubuntu:26.04` in Docker on an arm64 Mac, Chrome
159.0.8154.112, x11vnc 0.9.17, with the amd64 platform check removed. The new tests ran in ten separate processes per
package, built with `go test -race -c` and run with `-test.run 'Letters|ChooseKeys'`:

```text
go version go1.27.5 linux/arm64
     10 browser PASS
     10 xclip PASS
```

Broken versions, each with `go test -count=1 -run 'Letters|ChooseKeys' -v`, shortened to the failures:

```text
### main's typing: no letters placed
            letters_test.go:145: text field holds "éÉèÈêÊëËàÀáÁâÂäÄãe"
            letters_test.go:148: typing in the text field changed the key map
            letters_test.go:145: password field holds "éÉèÈêÊëËàÀáÁâÂäÄãe"
        --- FAIL: TestRealCommonLettersNeedNoNewKey (21.44s)
### a taken key is overwritten
    --- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone/another_function (0.00s)
    --- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone/a_second_function (0.00s)
    --- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone/an_empty_key_x11vnc_needs (0.00s)
--- FAIL: TestAddLetters_KeepsATakenKeyOnTheRealServer (0.03s)
### the only key for a symbol is taken
    --- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone/the_only_key_for_a_symbol_the_viewer_sends (0.00s)
### no restore after a failure
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/connection_cut (0.03s)
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/change_refused (0.03s)
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/server_gone (0.02s)
### a refused change goes unnoticed
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/connection_cut (0.02s)
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/change_refused (0.02s)
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/server_gone (0.02s)
### an unknown map does not fail the start
    --- FAIL: TestAddLetters_FailureLeavesAUsableSession/unknown_map (0.00s)
### the problem is not recorded
    --- FAIL: TestAddLetters_FailureLeavesAUsableSession/some_keys_taken (0.00s)
    --- FAIL: TestAddLetters_FailureLeavesAUsableSession/original_map_back (0.00s)
```

The unchanged `tests/remote-gui/mobile.e2e.test.js` passed 10 of 10 in the same container on the same source, just
before it was committed.

## Reviews

None yet.

## State

Active: CI on the pushed commit and the first review.
