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

The first version of the test looked only at the read error on the held response, so data that came back
together with an error passed (R-1's F-02). In a control where `Revoke` returns at once and the app sends
`after` without a newline and then drops the response, that version passed 3 of 3 and the corrected test
failed 3 of 3. The table and the output below are from the corrected test.

The new test passed 10 of 10. The whole session package, run as a normal user, passed in 117 s. As root,
`TestFailedHolderClearKeepsProfileSessionPending` fails, with main's test file too.
`go vet` and golangci-lint v2.15.0 found nothing in the package.

Raw output, without the passing tests' `the proxy listener answered 410` lines. `old` is main's test, `new`
the corrected one, `norevoke` and `openpeer` the two broken products.

```text
aarch64
go version go1.27.2 linux/arm64
### old-product
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.68s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.47s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.46s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	5.627s
### old-norevoke
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.53s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.41s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.42s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	5.383s
### old-openpeer
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.53s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.41s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.44s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	5.388s
### new-product
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.55s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.44s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.44s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	5.448s
### new-norevoke
exit 1
    identity_test.go:396: replaced daemon retained application access: the held response continued with "after\n"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.51s)
    identity_test.go:396: replaced daemon retained application access: the held response continued with "after\n"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.37s)
    identity_test.go:396: replaced daemon retained application access: the held response continued with "after\n"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.36s)
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	4.248s
FAIL
### new-openpeer
exit 1
    identity_test.go:413: the supervisor answered the owner's request from another process with 200 instead of a denial
--- FAIL: TestDaemonReplacementRevokesTheSession (1.47s)
    identity_test.go:413: the supervisor answered the owner's request from another process with 200 instead of a denial
--- FAIL: TestDaemonReplacementRevokesTheSession (1.35s)
    identity_test.go:413: the supervisor answered the owner's request from another process with 200 instead of a denial
--- FAIL: TestDaemonReplacementRevokesTheSession (1.36s)
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	4.194s
FAIL
### partial data, assertion as reviewed in R-1
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.56s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.56s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.50s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	5.638s
### partial data, corrected assertion
exit 1
    identity_test.go:398: replaced daemon retained application access: the held response continued with "after"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.44s)
    identity_test.go:398: replaced daemon retained application access: the held response continued with "after"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.40s)
    identity_test.go:398: replaced daemon retained application access: the held response continued with "after"
--- FAIL: TestDaemonReplacementRevokesTheSession (1.39s)
FAIL
FAIL	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	4.248s
FAIL
### new-product, ten runs
exit 0
--- PASS: TestDaemonReplacementRevokesTheSession (1.62s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.42s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.48s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.48s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.45s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.40s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.41s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.42s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.44s)
--- PASS: TestDaemonReplacementRevokesTheSession (1.59s)
PASS
ok  	github.com/michielvha/vh-adlc/plugins/remote-gui/internal/session	15.732s
```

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
One is a skip, `TestNativeViewportProbe`, which runs only with a live session's home and ID, and CI sets neither.

### Required checks

The same job passed `go build`, `go test -race ./...` (`internal/session` in 115.2 s), `go vet`, golangci-lint
(0 issues), `go mod tidy -diff`, `bun test tests/remote-gui` (11 pass, 47 skip, 0 fail), the phone test and
the four browser suites (13 pass). It ran the daemon test as first written, before R-1's F-02.

CI run [50980244383](https://github.com/michielvha/vh-adlc/actions/runs/50980244383) at
`531cd0de9580f752ce7716308dd0ccbbe5a78037` passed every job with the corrected test: the amd64 result for
`internal/session` (115.4 s). The two browser runs took 207.1 s and 326.3 s.

Main was merged into the branch after that run. In the verification inputs it brought one change to
`tailnet_integration_test.go`, in another test, and an environment variable for the `checker` job.

CI run [50985987688](https://github.com/michielvha/vh-adlc/actions/runs/50985987688) at the merged head
`6c63d5282ca62a60ed6d1e025100b4e157a1f164` passed every job. `internal/session` took 118.0 s, the two browser
runs 202.1 s and 324.8 s, and the log again has all 60 browser and xclip results.

## Reviews

### R-1

Target: `761ceebd5d0ddc8c2579fe8d3aaa399d9ea89bc9`. Operator run in a private clone on the owner's Mac, `codex
exec -m gpt-6.2-sol -s workspace-write` (Codex CLI 0.179.0), which left the clone clean at that commit.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Maintenance record, Required checks and #241 Evidence
EVIDENCE: `remote-gui-daemon-access.md:49,62-74` reports the required control failures and ten successful runs. The supplied scratch copies and runner scripts establish the intended experiment, but the control execution logs and exit statuses are absent. I independently passed Linux-targeted `go vet ./internal/session`, the formatting check and `git diff --check`. The supplied CI log confirms the module checks passed and all 60 browser and xclip tests were accounted for, with one recorded skip. Linux tests were assessed from the supplied evidence.
PROPOSAL: Attach the original control execution output and ten-run confirmation, or repeat the controls and retain their results.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/remote-gui/internal/session/identity_test.go:395-399`
EVIDENCE: The streaming assertion accepts a terminal read error even when the read returned application data. This leaves part of the revocation guarantee unchecked.
PROPOSAL: Require zero application data after revocation and independently verify the assertion.
```

Disposition. F-01: the controls and the ten runs were repeated on the corrected test, and their raw output is in
Evidence. F-02: fixed, with a control that the reviewed assertion passed and the corrected one fails.

### R-2

Target: `6c63d5282ca62a60ed6d1e025100b4e157a1f164`. Operator run as for R-1, in a new private clone at that commit,
which it left clean.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/remote-gui-daemon-access.md:47-52`
EVIDENCE: Both R-1 findings are resolved. The supplied control logs confirm the expected failures and ten consecutive passes. Both CI logs account for all 60 browser and xclip tests, including one expected skip. Independently, Linux amd64-targeted `go vet ./internal/session`, `gofmt` and `git diff --check` passed. The checkout remains clean. Linux test execution was assessed from the supplied logs. Required CI verification at `6c63d5282ca62a60ed6d1e025100b4e157a1f164` remains pending.
PROPOSAL: Retain the successful exact-commit CI results before completing the maintenance task. No further source changes were identified as necessary.
```

Disposition. F-01: CI run 50985987688 at that commit has since passed. No source changed.

### R-3

Target: `6c63d5282ca62a60ed6d1e025100b4e157a1f164`. Operator run as for R-1, in a new private clone. The workstream
orchestrator limited it to the CI result and R-2's one finding.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural.

```text
NO FINDINGS
```

## State

Locally complete at `6c63d528`: the required checks passed at that commit and R-3 has no findings. The commit that
adds this section changes only this record. Merging waits for the workstream orchestrator.
