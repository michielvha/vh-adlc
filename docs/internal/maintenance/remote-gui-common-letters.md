---
issue: https://github.com/michielvha/vh-adlc/issues/243
---

# Maintenance: keep common accented letters from getting lost while typing

## Definition

Outcome: 66 common accented letters and signs arrive every time they are typed in a browser session, also the first time
and in password fields. The workstream orchestrator approved this on 2026-12-23, on the owner's delegation.

Why this is maintenance: it restores an existing promise. AC-11 of the [mobile spec](../../specs/remote-gui-mobile.md)
says that each committed character reaches the remote field as ordinary keys. Today a letter outside the US keyboard map
is sometimes lost the first time, and after about 17 different ones new ones stop arriving. What the viewer sends, the
permissions, the stored session data and the output of every command stay the same.

Preserved contract: each character is still one key press and one release, so the phone test stays unchanged. Letters
outside the 66 behave as before. A session that starts today still starts when the letters can't be prepared.

Task base: `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`.

Affected paths:

- `plugins/remote-gui/internal/xclip/`: `letters.go`, `letters_test.go`, `conn.go` and the package comment in `xclip.go`
- `plugins/remote-gui/internal/browser/`: `browser.go`, `letters_test.go` and `lifecycle_test.go`
- `plugins/remote-gui/README.md` and `plugins/remote-gui/skills/remote-gui/SKILL.md`
- the remote-gui version in both plugin manifests and `tests/remote-gui/package.test.ts`: 0.6.3
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change: before x11vnc and Chromium read the key map, the session puts the characters on 33 media keys, two per
key.

- **Which keys.** Only keys that Chromium gives no function once they hold a letter, and whose symbol the viewer never
  sends, or that another key carries too. A key is used only if it still holds exactly the symbol expected there. A key
  with any other use is left alone, and the last pairs in the list then go without a key.
- **All or nothing.** The map is read back after writing. If a write failed or any other key changed, the original keys
  are written back over a new connection, and the whole map must equal the original. Writing and restoring each get two
  seconds.
- **Never in the way of a start.** If the original map can't be confirmed, the session starts again on a new display
  without the letters. That doesn't count as one of its three attempts.

Limits:

- When the letters can't be prepared, the session types as today and leaves no trace of the reason. remote-gui keeps no
  log, and a new stored or shown field would change a data format or a public interface.
- Other scripts and emoji keep the occasional first-time loss and the limited number per session, about 17 in this test
  setup. The viewer doesn't show when that limit is reached.
- A page sees the right letter in `KeyboardEvent.key`. Its `code` is empty or `F13` to `F18`, `F21` or `F22`.
- Two candidates are left out. Chromium reads keycode 212 (`XF86LaunchB`) as Zoom, so `«` and `»` have no key and keep
  today's behaviour. The second character on keycode 201 (`XF86TouchpadOff`) never arrived in tests, and the cause is not
  known.

Required checks:

- The new tests pass ten times in a row, and fail with today's typing and with each safeguard removed.
- The unchanged phone test passes ten times in a row.
- The remote-gui CI job on the pushed commit, on amd64.

## Evidence

The cause, and the comparison with today's typing, are on
[the issue](https://github.com/michielvha/vh-adlc/issues/243#issuecomment-7979187521). That comparison used 68
characters; `«` and `»` went out afterwards.

**Why the 50 ms delay is not in CI.** It needs a relay between Chromium and the X server, and remote-gui recognises its
own browser windows by the process that is connected to the X server. That would then be the relay. The browser test
checks the cause instead: typing the 66 characters in a normal and a password field must leave the key map unchanged.
With today's typing it fails on every run, because the map changes and the letters stop after the 17th.

**What Chromium does with the keys.** Read in Chromium 159.0.8154.112. `KeyboardCodeFromXKeyEvent` in
[`keyboard_code_conversion_x.cc`](https://github.com/chromium/chromium/blob/159.0.8154.112/ui/events/keycodes/keyboard_code_conversion_x.cc)
decides a key's function from its symbol, which is now a letter. Only without a result does it look at the keycode, in
`DefaultKeyboardCodeFromHardwareKeycode`. Of the 34 keycodes first chosen, that function has an entry only for 212. In
[`dom_code_data.inc`](https://github.com/chromium/chromium/blob/159.0.8154.112/ui/events/keycodes/dom/dom_code_data.inc)
191 to 196, 199 and 200 have a `code` name, `F13` to `F18`, `F21` and `F22`; the others have none.
`TestRealCommonLettersTriggerNothing` types all letters while a tone plays, with its controls focused, and in the address
bar. Player, tabs, page and history stayed the same, and the address bar opened the exact address.

What a page sees for the same kind of letter:

| | `key` | `code` | `keyCode` |
| --- | --- | --- | --- |
| Today, 17 letters | an empty character (U+0000) for each | empty, `IntlRo`, `IntlYen`, `F19` or `F24` | 0, 226, 108 (a numpad key) or 220 |
| This change | the letter | empty, `F13` to `F18`, `F21` or `F22` | 0, or a character key: 51, 186, 192, 219, 221 or 226 |

**Runs.** 2026-12-23, at `45559c5ee9eb6d87ebe54ec1fadc2eea609d9b18`: `ubuntu:26.04` in Docker on an arm64 Mac, Chrome
159.0.8154.112, x11vnc 0.9.17, noVNC 1.6.0, with the amd64 platform check removed. The new tests ran in ten separate
processes per package, built with `go test -race -c` and run with `-test.run 'Letter|ChooseKeys'`. The unchanged
`tests/remote-gui/mobile.e2e.test.js` ran ten times on the same build.

```text
go version go1.27.5 linux/arm64
     10 browser PASS
     10 xclip PASS
     10 (pass)
```

Broken versions, each with `go test -count=1 -run 'Letter|ChooseKeys' -v`, shortened to one line per failed test:

```text
### today's typing: no letters placed
            letters_test.go:201: text field holds "éÉèÈêÊëËàÀáÁâÂäÄãe"
            letters_test.go:201: password field holds "éÉèÈêÊëËàÀáÁâÂäÄãe"
--- FAIL: TestRealStart_GoesOnWithoutLettersThatSpoilTheMap (0.37s)
--- FAIL: TestRealCommonLettersNeedNoNewKey (21.37s)
--- FAIL: TestRealCommonLettersTriggerNothing (11.55s)
### a spoiled map is tried again with letters
--- FAIL: TestRealStart_GoesOnWithoutLettersThatSpoilTheMap (30.08s)
### a key Chromium acts on (181, Reload)
--- FAIL: TestRealCommonLettersNeedNoNewKey (21.44s)
--- FAIL: TestRealCommonLettersTriggerNothing (11.62s)
### a taken key is overwritten
--- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone (0.00s)
--- FAIL: TestAddLetters_KeepsATakenKeyOnTheRealServer (0.02s)
### the only key for a symbol is taken
--- FAIL: TestChooseKeys_LeavesKeysWithAnotherUseAlone (0.00s)
### no restore after a failure
--- FAIL: TestAddLetters_RestoresAPartlyWrittenMap (2.11s)
### the restore is not checked
--- FAIL: TestAddLetters_ReportsAnotherChangedKey (0.03s)
### the restore uses the old connection
    --- FAIL: TestAddLetters_RestoresAPartlyWrittenMap/connection_stuck (4.03s)
### a refused change goes unnoticed
--- FAIL: TestAddLetters_RestoresAPartlyWrittenMap (2.12s)
--- FAIL: TestAddLetters_ReportsAnotherChangedKey (0.02s)
### a canceled start still writes
--- FAIL: TestAddLetters_CanceledStartWritesNothing (0.02s)
### a wrong symbol for a letter
--- FAIL: TestLetterTables_MatchTheInstalledViewer (0.00s)
```

CI run [51259017294](https://github.com/michielvha/vh-adlc/actions/runs/51259017294) passed every job at
`a762d8516dbca8e3ba581368749ed7115f142742`, which has the same code as `45559c5e`. Its
[remote-gui job](https://github.com/michielvha/vh-adlc/actions/runs/51259017294/job/158336376245) ran on amd64 with
Chrome 159.0.8154.58. The phone test and all ten new tests ran there and passed.

## Reviews

### R-1

Target: `64b6f43883b70ae547ee47252cbaedc36ebd3a20`. Dispatched by the workstream orchestrator in a private clone that it
reports unchanged.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The reviewer had no network.
Reply SHA-256: `da782b638b85851fad7f96b68d0b4aee6ea486083b2371ab883a96f00bbcf722`. Home directory paths are shortened to
`~` below; the hash is of the original.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: docs/internal/maintenance/remote-gui-common-letters.md:54,67-108,115
EVIDENCE: `docs/internal/maintenance/remote-gui-common-letters.md:54` requires "The remote-gui CI job on the pushed commit, on amd64." `Evidence` (`docs/internal/maintenance/remote-gui-common-letters.md:67-108`) records only arm64 Docker runs at `ca6c002d2f97f3499bdcb56db550a7b3213c3454` with the amd64 platform check removed, and line 115 states `Active: CI on the pushed commit and the first review.` No finished CI run URL or pass result is recorded for `64b6f43883b70ae547ee47252cbaedc36ebd3a20`, and this offline sandbox cannot query CI run `51249328538`. Under `maintenance-review.md:19` and `conventions/testing.md:82-83`, an unmet or unobserved required check cannot pass the task.
PROPOSAL: Observe the finished `remote-gui` CI job on the final commit (including amd64 real-browser verification) and record its run URL, job result, and exact commit SHA in `Evidence` before marking the task locally complete.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/browser.go:427-444,528-530,599-609; plugins/remote-gui/README.md:29; docs/internal/maintenance/remote-gui-common-letters.md:18,39-41
EVIDENCE: Both `docs/internal/maintenance/remote-gui-common-letters.md:18` ("A session still starts when the letters can't be prepared.") and `plugins/remote-gui/README.md:29` ("If remote-gui can't prepare the letters, the session still starts and shows no message.") promise that letter-preparation failure never blocks startup. In `browser.go:528-530,599-603`, `r.addLetters(ctx)` returns `xclip.ErrKeysUnrestored` (`typing-keys-unrestored`), aborting `r.start`, and `Start` (`browser.go:427-444`) executes the exact same `r.start` path on all three attempts. If `AddLetters` returns `ErrKeysUnrestored` deterministically on a host's Xvfb (for example, an Xorg/XKB group expansion that `hasKeys` at `letters.go:228-236` rejects on both write and restore, or repeated restore timeouts), all three attempts fail and `Start` returns `typing-keys-unrestored`, stopping a session that starts today on `1dbe3ee7` and exposing a new `start` failure diagnostic not mentioned in `README.md:29`.
PROPOSAL: After an `ErrKeysUnrestored` retry (or on the final start attempt), skip `AddLetters` on the fresh, untouched Xvfb display and record `typing-letters-unavailable` so startup stays guaranteed without ever keeping a dirty key map; alternatively, update the preserved contract and `README.md:29` to state that `typing-keys-unrestored` can fail startup.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/remote-gui-common-letters.md:10-15,42-44; plugins/remote-gui/internal/state/state.go:44; plugins/remote-gui/README.md:15-29; plugins/remote-gui/skills/remote-gui/SKILL.md:83
EVIDENCE: Pre-populating common letters restores AC-11 of `docs/specs/remote-gui-mobile.md:175` without changing CLI command outputs (`plugins/remote-gui/internal/session/session.go` is unchanged). However, the change adds a persisted `typing_diagnostic` field to `state.Record` (`plugins/remote-gui/internal/state/state.go:44`), documents `typing_diagnostic` and its values in `state.json` as an operator-facing record contract (`plugins/remote-gui/README.md:29`), and adds a new documented product promise and agent workflow around the 68-character set and the ~17-character silent-drop cap (`README.md:15-29`, `SKILL.md:83`). `lifecycle.md:153-156` routes stored-data format and promised-semantics changes through the feature procedure, and `docs/internal/maintenance/remote-gui-common-letters.md:10` cites approval only from the workstream orchestrator rather than an owner acceptance or explicit owner waiver. (Verified backward compatibility: `1dbe3ee7:plugins/remote-gui/internal/state/state.go:247-249` uses `json.NewDecoder` without `DisallowUnknownFields`, so older binaries decode `state.json` containing `typing_diagnostic` without error; if a downgraded CLI runs `state.Update` during recovery/cleanup, it silently drops the unknown field on save.)
PROPOSAL: Either remove `typing_diagnostic` from `state.Record` to keep the change strictly an internal AC-11 repair, or obtain and record explicit owner approval for adding a persisted `state.json` field and documented typing-limit contract under bounded maintenance instead of a feature spec.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/xclip/letters.go:30-74; plugins/remote-gui/internal/browser/letters_test.go:78-151; plugins/remote-gui/README.md:22; docs/internal/maintenance/remote-gui-common-letters.md:36-38,46-48
EVIDENCE: `letters.go:30-31` and `docs/internal/maintenance/remote-gui-common-letters.md:36` assert that Chromium gives none of the 34 remapped keycodes a function, and `README.md:22` states they sit on media keys "that nothing uses." Under Linux X11/evdev (`X11 keycode = evdev + 8`), keycodes 191 to 196 and 199 to 200 (assigned `ø/Ø`, `œ/Œ`, `ù/Ù`, `ú/Ú`, `û/Û`, `ü/Ü`, `ß/€`, `’/‘`) are `KEY_F13` to `KEY_F18` and `KEY_F21` to `KEY_F22`; keycode 208 (`́/£`) is `KEY_PLAYCD` (`XF86AudioPlay`); keycode 223 (`«/»`) is `KEY_EMAIL` (`XF86Mail`); keycode 214 (`¿/¡`) is `KEY_CLOSE` (`XF86Close`); keycode 170 (`“/”`) is `KEY_EJECTCLOSECD` (`XF86Eject`); and keycode 213 (`ñ/Ñ`) is `KEY_SUSPEND` (`XF86Suspend`). On X11, Chromium computes `KeyboardEvent.code` from the hardware keycode rather than the remapped keysym (and falls back to the hardware keycode's virtual key when a non-ASCII keysym yields `VKEY_UNKNOWN`), so web pages checking `KeyboardEvent.code` or `keyCode` observe `F13` to `F22`, `MediaPlay`, `LaunchMail`, `Close`, `Eject`, or `Suspend`, and media-playing pages or browser accelerators can react to hardware keycodes such as 208 or 223. An adjacent candidate, keycode 201 (`KEY_F23`, `XF86TouchpadOff`), already dropped its shifted character for an unknown reason (`remote-gui-common-letters.md:47-48`). The only browser check, `TestRealCommonLettersNeedNoNewKey` (`letters_test.go:78-151`), types into two bare `<input>` fields on a blank page and asserts only `element.value` and unchanged X11 `KeyMap`; it inspects no `KeyboardEvent` properties, tests no `<audio>`/`<video>` playback or omnibox/accelerator context, cites no Chromium source check, and neither `Limits` nor `README.md` states this limitation.
PROPOSAL: Check Chromium's X11 keycode and accelerator tables for all 34 keycodes, extend the browser test to observe `KeyboardEvent.code`/`keyCode` and confirm no unwanted browser or media-playback reaction (including with active media for keycode 208 and in the omnibox), replace any keycode Chromium acts on, and document in `Limits` and `README.md` that pages reading hardware `KeyboardEvent.code`/`keyCode` see media or function keys.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/xclip/letters.go:154-224; plugins/remote-gui/internal/xclip/conn.go:263-313; plugins/remote-gui/internal/xclip/letters_test.go:233-244
EVIDENCE: Unlike `RestoreFocus` (`plugins/remote-gui/internal/xclip/focus.go:34-36,99-101`), none of `AddLetters`, `Keys`, `setKeys`, or `h.begin` (`xclip.go:140-150`) checks `ctx.Err()` before sending X11 requests; `c.write` (`conn.go:263-287`) writes unconditionally and `c.await` (`conn.go:300-313`) uses one `select` over `<-waiter` and `<-ctx.Done()`. In an isolated Go probe running the exact `xclip.go`/`conn.go`/`letters.go` code against an in-memory X11 server, `setKeys` with a pre-cancelled context still sent all 34 `ChangeKeyboardMapping` requests (`writesSeen=34`, `err=clipboard-timed-out`), and `c.await` with a pre-cancelled context and a buffered reply succeeded `496/1000` times. As a result, a cancelled `AddLetters` call can send writes or succeed on a fast X server, making `TestAddLetters_ReportsAnExpiredStart` (`letters_test.go:233-244`) timing-dependent. In addition, when `setKeys` fails with `ErrTimeout`, `c.await` (`conn.go:307-309`) leaves the connection open; the restore branch (`letters.go:166-175`) then reuses the stalled connection instead of opening a new one (`timeout_during_setKeys_keeps_wedged_conn_open`: `conns=1`, waited another 3s, returned `typing-keys-unrestored` while the server accepted new connections).
PROPOSAL: Check `ctx.Err()` before issuing X11 requests in `AddLetters`, `Keys`, and `setKeys` (and return `ErrTimeout` immediately in `c.await` when `ctx.Err() != nil`), and close the connection after a `setKeys` timeout before running the restore path so restore opens a fresh connection.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/browser/letters_test.go:53-73; plugins/remote-gui/internal/xclip/letters.go:39-74,115-127; plugins/remote-gui/README.md:27; plugins/remote-gui/skills/remote-gui/SKILL.md:83
EVIDENCE: `TestRealCommonLettersNeedNoNewKey` (`letters_test.go:53-73,134`) speaks raw RFB directly to `x11vnc` using a hand-copied Go table `commonSymbols` (`letters_test.go:57-59`) that mirrors `namedSymbols` (`letters.go:115-117`) rather than exercising noVNC's `keysymdef.js` (while `tests/remote-gui/mobile.e2e.test.js:612-617` sends only `é`, `e`, `U+0301`, and `😀` through noVNC). Nothing verifies `namedSymbols` against noVNC's `keysymdef.js` or verifies the 30 `shared: false` entries in `mediaKeys` (`letters.go:40-69`) against noVNC's `domkeytable.js` (`conventions/testing.md:58-60`). Separately, `README.md:27` and `SKILL.md:83` state "About 17 different ones fit in a session" for characters outside the 68, but no code constant or test establishes that number; the only observed evidence in the record is one arm64 Ubuntu 26.04 Docker run with `AddLetters` disabled (`remote-gui-common-letters.md:67,81`, where 17 non-US characters arrived). That cap comes from the host Xvfb/`xkeyboard-config` empty-keycode count and counts every distinct codepoint (such as uppercase and lowercase separately or components of multi-codepoint emoji), so it varies across host X server versions.
PROPOSAL: Add a check in CI against the installed noVNC `keysymdef.js` and `domkeytable.js` confirming both `namedSymbols` and every `shared: false` media key symbol, and qualify the "about 17" note in `README.md:27` and `SKILL.md:83` to explain that the limit depends on the host X server's free key slots and counts each distinct codepoint separately.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: plugins/remote-gui/internal/xclip/letters.go:172,228-236
EVIDENCE: `AddLetters` uses the same `hasKeys` comparator (`letters.go:228-236`) both to confirm `want` (`letters.go:165`) and to confirm rollback to `original` (`letters.go:172`). Because `hasKeys` accepts `slices.Concat(w, w)` whenever `len(w) == 2`, a failure that expanded any 2-symbol key in `original` (such as keycode 38 `{'a', 'A'}`) to `{'a', 'A', 'a', 'A'}` still passes `hasKeys(ctx, original)` and reports `ErrLettersUnavailable` ("original map is back in place") even though the key map changed (`TestProbe_OriginalLen2ExpandedDuringFailure`: `AddLetters` returned `typing-letters-unavailable`). While 2-group repetition of `[a, A]` behaves identically for standard typing, rollback verification should require exact equality with `original`.
PROPOSAL: Compare `got` against `original` with exact `maps.EqualFunc(got, original, slices.Equal)` on rollback, restricting the 2-group `[w0, w1, w0, w1]` allowance to the newly written `letters` keys in `want`.

## CHECKS RUN

- `/Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD refs/review/main`, `git status --short`, `git log --oneline 1dbe3ee738cc81034e299a0b9e1214b2a8e405a5..64b6f43883b70ae547ee47252cbaedc36ebd3a20`, `git diff --stat 1dbe3ee738cc81034e299a0b9e1214b2a8e405a5 64b6f43883b70ae547ee47252cbaedc36ebd3a20`, and `git diff ca6c002d 64b6f438`:
  Confirmed detached HEAD at `64b6f43883b70ae547ee47252cbaedc36ebd3a20`, `refs/review/main` at `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`, clean working tree, 4 commits (`7643b2d2`, `06da913e`, `ca6c002d`, `64b6f438`), 13 changed files (`830 insertions(+), 8 deletions(-)`) all matching the Definition's Affected paths, `64b6f438` differing from `ca6c002d` only in `docs/internal/maintenance/remote-gui-common-letters.md`, and `0.6.3` aligned in `plugins/remote-gui/plugin.json`, `plugins/remote-gui/.claude-plugin/plugin.json`, and `tests/remote-gui/package.test.ts`.
- Python verification comparing `mediaKeys` and `letterPairs` (`plugins/remote-gui/internal/xclip/letters.go`), `commonLetters` (`plugins/remote-gui/internal/browser/letters_test.go`), and `plugins/remote-gui/README.md:19-20`:
  Confirmed 34 unique keycodes and 34 unique keysyms in `mediaKeys`, 34 pairs (68 unique runes) in `letterPairs`, exact 68/68 match with `README.md:19-20`, and `commonLetters` containing all 68 runes plus ASCII `e` (`U+0065`) before `U+0301`.
- Code inspection of `plugins/remote-gui/internal/xclip/viewport.go:19-63` and `plugins/remote-gui/internal/session/session.go:26-48` plus `git show 1dbe3ee7:plugins/remote-gui/internal/state/state.go`:
  Confirmed `ownsWindow` checks `clientPID` via X-Resource (`SO_PEERCRED`), so omitting the X relay / 50 ms delay in CI is technically sound; confirmed `session.View` and all CLI outputs are untouched for successful starts; confirmed `1dbe3ee7` `state.Load` uses `json.NewDecoder` without `DisallowUnknownFields`.
- `cd plugins/remote-gui && go test -count=1 ./...` and `go test -v -race -count=1 ./internal/xclip ./internal/config` and `go test -race -count=10 -run 'TestChooseKeys_LeavesKeysWithAnotherUseAlone' ./internal/xclip` (Go 1.27.5 `darwin/arm64`):
  `./internal/config` passed (`ok`), `./internal/xclip` passed (`TestFocusCancellationAfterGrabAlwaysUngrabs` and `TestChooseKeys_LeavesKeysWithAnotherUseAlone` passed, including 10/10 under `-race`; Xvfb tests skipped because `REMOTE_GUI_BROWSER_E2E!=1`). Linux-only packages (`cmd/remote-gui`, `internal/app`, `internal/browser`, `internal/profile`, `internal/proxy`, `internal/session`, `internal/state`, `internal/tailnet`) failed to build natively on macOS on `syscall.Ucred`/`SO_PEERCRED` in `internal/state/peer.go:63-66`.
- `cd plugins/remote-gui && GOOS=linux go vet ./... && GOOS=linux golangci-lint config verify && GOOS=linux golangci-lint run` (`golangci-lint` 2.15.0):
  Exited 0, `0 issues.`
- `cd plugins/remote-gui && GOCACHE=<tmp>/gocache GOTOOLCHAIN=local GOPROXY=off GOOS=linux GOARCH=amd64 go build -buildvcs=false -o <tmp>/remote-gui ./cmd/remote-gui`, `go test -c` on `./internal/browser` and `./internal/xclip`, and `go mod tidy -diff`:
  All exited 0 with no `go.mod` diff.
- `bun test tests/remote-gui/package.test.ts` (Bun 1.4.5):
  9 passed (`0.6.3` manifests, catalog paths, CI wiring, docs checks, viewer diagnostic redaction); 3 failed on macOS with `ENOENT: posix_spawn '/usr/bin/bash'` (macOS has `/bin/bash`).
- Isolated Go probes under `~/.local/share/vh-adlc/runs/tmp-remote-gui-letters-64b6f438/probe` (`go test -v -race -count=1 ./...`) running `xclip.go`, `conn.go` (with an in-memory `net.Pipe` dial hook), and `letters.go` verbatim:
  - `happy_path`, `error_packet_on_10th_change_restores`, `connection_cut_on_10th_change_reconnects_and_restores`, `corrupted_other_key_returns_unrestored`, `short_reply_on_GetKeyboardMapping`, `truncated_wire_read_on_GetKeyboardMapping`: all passed (confirmed X errors, short replies, truncated reads, connection cuts with reconnect, and corrupted unrelated keys are handled).
  - `cancelled_before_setKeys_still_writes_all_34_keys`: `err=clipboard-timed-out writesSeen=34` (confirmed F-05).
  - `already_cancelled_ctx_with_buffered_reply_races`: `succeeded=496/1000` (confirmed F-05).
  - `timeout_during_setKeys_keeps_wedged_conn_open`: `err=typing-keys-unrestored elapsed=3.10s conns=1` (confirmed F-05).
  - `TestProbe_OriginalLen2ExpandedDuringFailure`: `AddLetters` returned `typing-letters-unavailable` when `original[38]` changed from `[a, A]` to `[a, A, a, A]` (confirmed F-07).
  - `TestProbe_ChooseKeysEdgeCases`: confirmed `chooseKeys` takes a non-normalized `{0}` entry (not producible by `Keys()`) and counts backup carriers in slot 3.
  - `TestProbe_LegacyStateDecodeWithTypingDiagnostic`: confirmed `1dbe3ee7` `Record` decodes `state.json` containing `typing_diagnostic` without error and drops the field if re-saved.
- Final `/Library/Developer/CommandLineTools/usr/bin/git status --short && git rev-parse HEAD refs/review/main`:
  Working tree clean, HEAD unchanged at `64b6f43883b70ae547ee47252cbaedc36ebd3a20`.

Could not check:
- Native Linux amd64 execution of `plugins/remote-gui` Go unit and E2E tests (`TestAddLetters_*`, `TestAddLetters_FailureLeavesAUsableSession`, `TestRealCommonLettersNeedNoNewKey`) and `tests/remote-gui/mobile.e2e.test.js`: this host is macOS (`darwin/arm64`) with no Docker access in the sandbox and no Linux Xvfb/x11vnc/noVNC/Chromium stack.
- Installed noVNC `keysymdef.js`/`domkeytable.js` tables and Chromium X11 `dom_code_data.inc`/accelerator behavior on a live Linux display: not present on this macOS host.
- Hosted GitHub Actions CI run `51249328538` for `64b6f43883b70ae547ee47252cbaedc36ebd3a20`: no network access in this sandbox.
```

Disposition.

- F-01: CI run [51249328538](https://github.com/michielvha/vh-adlc/actions/runs/51249328538) had passed every job at the
  reviewed commit, and its remote-gui log shows the new tests passing on amd64. The run for the final code is
  under Evidence.
- F-02: valid. After a map that can't be restored, the session starts on a new display without the letters.
- F-03: valid. The stored field is gone. The README describes behaviour that AC-11 already promises, and its limits.
- F-04: valid for keycode 212, which is out. The other keycodes have no function in Chromium's source, and the browser
  test now covers events, playing media and the address bar.
- F-05: valid. A canceled start writes nothing, and a restore always uses a new connection.
- F-06: valid. `TestLetterTables_MatchTheInstalledViewer` reads the installed noVNC tables in CI, and the limit is worded
  as an observation that depends on the host.
- F-07: valid. The restored map must equal the original exactly.

### R-2

Target: `708900769dac6fe6cfd10202d6638931bbd34f21`. Dispatched as R-1, in a private clone that the orchestrator reports
unchanged.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The reviewer had no network.
Reply SHA-256: `fd5d90f4b023548b7ebe586aaf17352c82571f2722f521bdf3c1de45128dff35`. Home directory paths are shortened as
in R-1.

The reviewer could not run the X server and browser tests. CI on amd64 and the arm64 runs above are that evidence.

```text
NO FINDINGS

## CHECKS RUN

- `/Library/Developer/CommandLineTools/usr/bin/git status --short`, `git rev-parse HEAD refs/review/main`, `git log --oneline 1dbe3ee738cc81034e299a0b9e1214b2a8e405a5..708900769dac6fe6cfd10202d6638931bbd34f21`, and `git diff --stat` / `git diff` across `1dbe3ee7..70890076`, `64b6f438..70890076`, `45559c5e..a762d851`, and `a762d851..70890076`:
  Confirmed clean detached checkout at `708900769dac6fe6cfd10202d6638931bbd34f21`, `refs/review/main` at `1dbe3ee738cc81034e299a0b9e1214b2a8e405a5`, 13 changed files matching the Definition's `Affected paths` (with zero changes to `plugins/remote-gui/internal/state/state.go` vs `1dbe3ee7`), version `0.6.3` aligned across both plugin manifests and `tests/remote-gui/package.test.ts`, `45559c5e..a762d851` and `a762d851..70890076` changing only `docs/internal/maintenance/remote-gui-common-letters.md`, and `a762d851..70890076` adding only append-only `Evidence`, `Disposition`, and `State` updates without changing `Definition` or any `Verification inputs`.
- `grep -n "^func Test" plugins/remote-gui/internal/xclip/letters_test.go plugins/remote-gui/internal/browser/letters_test.go` and `grep -rn "\.await(\|\.call(\|\.check(\|\.send(" plugins/remote-gui/internal/xclip/`:
  Confirmed 10 new test functions (7 in `xclip`, 3 in `browser`), all matched by `-test.run 'Letter|ChooseKeys'` and run by `.github/workflows/ci.yml` (`-skip '^TestRealReusableProfileCookieSetBeforeStop$'`). Confirmed every caller of `c.await`/`c.call`/`c.check` in `xclip` handles `ErrTimeout` cleanly and `RestoreFocus` ungrabs via `c.send([]byte{37, 0, 0, 0})` (no `c.await` or `ctx`), falling back to `c.close()` on write error.
- Python consistency check across `plugins/remote-gui/internal/xclip/letters.go`, `plugins/remote-gui/internal/browser/letters_test.go`, `plugins/remote-gui/README.md`, `plugins/remote-gui/skills/remote-gui/SKILL.md`, and `docs/internal/maintenance/remote-gui-common-letters.md`:
  Confirmed 33 unique keycodes and 33 unique symbols in `mediaKeys` (4 `shared: true`: 170, 208, 214, 223; keycodes 212 and 201 absent), 33 pairs / 66 unique runes in `letterPairs`, 66/66 match with `commonLetters` (minus `'e'`) and `README.md:19-20`, `namedSymbols` (7 entries) matching `commonSymbols`, and no em/en dashes or double hyphens in the modified prose.
- `cd plugins/remote-gui && go version && go test -v -race -count=1 ./internal/xclip ./internal/config && go test -race -count=10 -run 'TestChooseKeys_LeavesKeysWithAnotherUseAlone' ./internal/xclip && GOOS=linux go vet ./... && GOOS=linux golangci-lint config verify && GOOS=linux golangci-lint run && go mod tidy -diff`:
  Go `go1.27.5 darwin/arm64`. `./internal/xclip` passed (`TestFocusCancellationAfterGrabAlwaysUngrabs` and `TestChooseKeys_LeavesKeysWithAnotherUseAlone`, including 10/10 with `-race`; Xvfb/noVNC tests skipped with `REMOTE_GUI_BROWSER_E2E!=1`); `./internal/config` passed; `GOOS=linux go vet ./...` passed; `GOOS=linux golangci-lint config verify` and `run` exited 0 with `0 issues.`; `go mod tidy -diff` exited 0 with no diff.
- `cd plugins/remote-gui && GOCACHE=~/.local/share/vh-adlc/runs/tmp-remote-gui-letters-70890076/gocache GOTOOLCHAIN=local GOPROXY=off GOOS=linux GOARCH=amd64 go build -buildvcs=false -o .../remote-gui ./cmd/remote-gui` and `go test -c` for `./internal/browser` and `./internal/xclip`:
  All three Linux amd64 builds exited 0.
- `bun test tests/remote-gui/package.test.ts` (Bun 1.4.5):
  9 passed (`0.6.3` manifests, catalog paths, CI wiring, docs checks, viewer diagnostic redaction); 3 failed on macOS with `ENOENT: posix_spawn '/usr/bin/bash'`.
- Isolated Go probe suite in `~/.local/share/vh-adlc/runs/tmp-remote-gui-letters-70890076/probe` (`go test -v -race -count=1 ./...`) running `xclip.go`, `conn.go` (with an in-memory `net.Pipe` dial hook because the sandbox blocks Unix socket `connect()`), `letters.go`, `focus.go`, `menus.go`, and `viewport.go` verbatim:
  All 8 subtests passed under `-race`:
  - `happy_path_with_2group_letter_expansion`: passed.
  - `forward_rejects_nonletter_2group_expansion`: passed (`ErrKeysUnrestored` when key 38 expanded during forward write).
  - `rollback_rejects_original_len2_expansion`: passed (`ErrKeysUnrestored` when key 38 expanded to 4 symbols during rollback).
  - `precanceled_ctx_writes_nothing_and_await_never_races`: passed (0 X11 writes across 100 calls each to `AddLetters` and `setKeys`; `c.await` succeeded `0/1000` times with buffered reply and canceled `ctx`).
  - `stalled_conn_restores_on_new_conn_and_clipboard_still_works`: passed (closed stalled conn 1, dialed conn 2, restored exact original map in 2.00s, returned `ErrLettersUnavailable`, and subsequent `Set`, `Get`, and `Clear` all succeeded on the same `Helper`).
  - `mid_setkeys_cancel_still_restores_on_new_conn`: passed (restored exact original map on conn 2 after mid-write cancellation in 0.15s).
  - `restore_focus_always_ungrabs_on_cancel_with_new_await`: passed (`ErrTimeout`, `grab=1`, `ungrab=1`).
  - `restore_focus_precanceled_never_grabs_and_buffered_cancel_ungrabs`: passed (`context.Canceled`, `grab=0`, `ungrab=0`).
- Final `/Library/Developer/CommandLineTools/usr/bin/git status --short && git rev-parse HEAD refs/review/main`:
  Working tree clean, `HEAD` unchanged at `708900769dac6fe6cfd10202d6638931bbd34f21`.

Could not check:
- Native Linux amd64 execution of `plugins/remote-gui` tests requiring Xvfb, x11vnc, noVNC, Chromium, and Linux `/proc` / `SO_PEERCRED` (`TestAddLetters_*`, `TestLetterTables_MatchTheInstalledViewer`, `TestRealStart_GoesOnWithoutLettersThatSpoilTheMap`, `TestRealCommonLettersNeedNoNewKey`, `TestRealCommonLettersTriggerNothing`, `tests/remote-gui/mobile.e2e.test.js`, and the 3 `/usr/bin/bash` cases in `tests/remote-gui/package.test.ts`): this host is macOS (`darwin/arm64`) with no Docker access in the sandbox.
- GitHub Actions CI run `51259017294` for `a762d8516dbca8e3ba581368749ed7115f142742`, the in-progress CI run for `708900769dac6fe6cfd10202d6638931bbd34f21`, and upstream Chromium `159.0.8154.112` source files: no network access in the sandbox (relying on the review dispatcher's confirmed observation that CI run `51259017294` passed for `a762d8516dbca8e3ba581368749ed7115f142742`).
```

## State

Locally complete at `70890076`: the required checks passed and R-2 has no findings. After that commit, only a merge of
main, which touches no remote-gui file, and this record follow. The workstream orchestrator merges.
