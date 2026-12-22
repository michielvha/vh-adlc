---
issue: https://github.com/michielvha/vh-adlc/issues/241
---

# Maintenance: detect surviving access in the daemon test and split the browser test run

## Definition

Outcome: two remote-gui test repairs, assigned by the workstream orchestrator on 2026-12-22.

- [#241](https://github.com/michielvha/vh-adlc/issues/241): `TestDaemonReplacementRevokesTheSession` fails
  when access survives the loss of the pinned daemon, shown on a deliberately broken product.
- [#276](https://github.com/michielvha/vh-adlc/issues/276): the browser tests no longer run close to
  `go test`'s 10 minute limit in CI. No test is dropped and a hang is still caught.

[#244](https://github.com/michielvha/vh-adlc/issues/244) is diagnosed under Evidence and not changed. Its fix
has its own draft spec.

Preserved contract: no product code changes. After the daemon is lost the guard still denies with its own
410, the session still ends `cleanup-pending`, and `Cleanup` still reconciles it once a new daemon runs. The
cookie test keeps its 30 second waits and its ten required runs
([AC-02 and AC-16](../../specs/remote-gui-reusable-profiles.md)).

Task base: `a670e7554028fa50d1a1b449dc8fafd3a1d385e1`.

Affected paths:

- `plugins/remote-gui/internal/session/identity_test.go`
- `.github/workflows/ci.yml`
- this record

Verification inputs: `plugins/remote-gui/`, `tests/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change:

1. The test opens a streaming response through a connection the fixture daemon dialed, with the owner's
   identity, and requires a 200. It takes over the LocalAPI socket without answering, kills the daemon and
   waits for the supervisor's forward removal, which the supervisor starts after revoking access. The held
   response must have ended by then. The same request from another process must be denied, first by the
   supervisor and later by the guard.
2. CI runs `TestRealReusableProfileCookieSetBeforeStop` in its own `go test` with `-timeout 15m`, and every
   other browser and xclip test in one that keeps the 10 minute default. One pattern feeds both `-skip` and
   `-run`. Both runs use `-v`, so the log has each test's duration and any skip.

Version: tests and CI only, so the remote-gui version stays the same.

Required checks:

- The new test fails on each broken product and passes ten times in a row on the real one.
- `go test -race ./...`, `go vet ./...`, golangci-lint v2.15.0, `go mod tidy -diff` and
  `bun test tests/remote-gui`, all from the remote-gui CI job on the pushed commit.
- In that job's log, the two browser runs together run every test once.

## Evidence

### #241

Environment: `golang:1.27.2` in Docker on an arm64 Mac, `-race`, kernel 6.12.54, 2026-12-22. Remote GUI
supports only Linux amd64, so these scratch copies drop the `GOARCH` check in `state.Signal`. Its two pidfd
syscall numbers are the same on arm64. CI supplies the amd64 result.

| Product | Main's test, 3 runs | New test, 3 runs |
| --- | --- | --- |
| unchanged | passed 3 | passed 3 |
| `Proxy.Revoke` returns at once | passed 3 | failed 3: `the held response continued with "after\n"` |
| `Revoke` only closes connections, and any local process counts as the daemon | passed 3 | failed 3: `answered the owner's request from another process with 200` |

With only `Revoke` disabled, a repeated request is still refused, because the proxy also checks that the
pinned daemon is alive. Access that survives in that case is a response already in progress, which is why
the test holds one.

The new test passed 10 of 10. The whole session package, run as a normal user, passed in 117 s. As root,
`TestFailedHolderClearKeepsProfileSessionPending` fails, with main's test file too.
`go vet` and golangci-lint v2.15.0 found nothing in the package.

### #244, diagnosis only

A scratch test bound a socket, removed it, bound another at the same path and compared the two leases,
300 times per row, on the same Linux host. "Old listener closed" is what the failing test does.

| Case | ext4 | overlay | tmpfs |
| --- | --- | --- | --- |
| old listener closed, replaced at once | 297 identical | 291 identical | 0 |
| old listener closed, replaced 20 ms after the first bind | 0 | 0 | 0 |
| old listener still open, replaced at once | 0 | 0 | 0 |

In the first row ext4 and overlay reused the inode every time, and the modification times were equal
whenever both binds fell in one clock tick. In the third the inode was never reused, because an open
listener keeps it allocated. `TestSocketLeasePreservesAReplacedPath` itself failed 18 of 20 on ext4, 20 of 20
on overlay and 0 of 20 on tmpfs.

So a wrong removal needs every copy of the original listener closed and the replacement bound in the same
clock tick as the original. The guard and supervisor hold the listener while they clean up.
`TestChangedPrivateSocketPathIsPreserved`, which replaces the path under a live guard, passed 20 of 20 on overlay. Only
recovery after both controllers died has no open listener, and by then the first bind is normally much
older than one tick, unless the clock was set back.

### #276

CI run [50973454572](https://github.com/michielvha/vh-adlc/actions/runs/50973454572) at
`a7518930fb41f6c7a831c24f17f448ede03959d0`, 2026-12-22: every job passed. The remote-gui job used Chrome
159.0.8154.58.

| `go test` run | `internal/browser` | Limit |
| --- | --- | --- |
| before the split, six CI runs from 5 to 18 December | 516 to 528 s | 600 s |
| every test but the cookie chain | 206.2 s | 600 s |
| the cookie chain alone | 326.2 s | 900 s |

The chain took 325.1 s for its ten required sessions, about 32.3 s each. A run that needs all 20 allowed
sessions would take about 650 s, which no 10 minute limit allows. The 15 minute limit leaves about 250 s
above that. The longest other test is `TestRealReusableProfileAcrossSessions` at 91.5 s.

`internal/browser` and `internal/xclip` have 60 top-level tests in the source, and the two runs report 60 results.
One is a skip, `TestNativeViewportProbe`, which needs a live session's ID and was skipped in this step before too.

### Required checks

The same job passed `go build`, `go test -race ./...` (`internal/session` in 115.2 s), `go vet`, golangci-lint
(0 issues), `go mod tidy -diff`, `bun test tests/remote-gui` (11 pass, 47 skip, 0 fail), the phone test and
the four browser suites (13 pass). This is the amd64 result for the changed daemon test.

## Reviews

None yet.

## State

Review pending.
