---
issue: https://github.com/michielvha/vh-adlc/issues/244
---

# Maintenance: make the socket lease test independent of the filesystem's clock

## Definition

Outcome: `TestSocketLeasePreservesAReplacedPath` gives the same verdict on every run. The owner chose this test-only fix
on 2026-12-22.

Preserved contract: no product code changes, so the remote-gui version stays the same. The test still requires that a
session removes its own socket and leaves a replacement at the same path alone.

Task base: `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`.

Affected paths: `plugins/remote-gui/internal/state/socket_test.go` and this record.

Verification inputs: `plugins/remote-gui/` and `.github/workflows/ci.yml`.

Proposed change: the lease identifies a socket by device, inode and modification time. The old test closed the first
listener and replaced it within one clock tick, so on ext4 all three could match. The test now sets the sockets'
modification times itself and has three cases:

- `live`: the first listener stays open during the replacement, as in a running session. Both sockets get the same
  time, so only the inode differs.
- `recovery`: the first listener is closed, as after a crash, and the replacement is dated one second later. Where the
  filesystem reuses the inode, only the time differs.
- The same socket with another time is kept. This shows on every filesystem that the time is compared.

What stays open: once every listener for the old socket is closed, a replacement can get the same inode and the same
time, and `ReleaseSocket` then removes it. That needs one of two things:

- The replacement is bound in the same clock tick as the original, for example right after a startup that failed early.
- The clock is set back between the original bind and the replacement.

No wrong removal has been reproduced in the product. The owner dropped the larger ownership redesign that would cover
this.

Required checks:

- The tests pass 200 times in a row on ext4, overlay and tmpfs. They fail on all three when `ReleaseSocket` ignores the
  inode, the time or both.
- The remote-gui CI job on the pushed commit.

## Evidence

2026-12-23, `golang:1.27.5` in Docker on an arm64 Mac, at `97bf5f0695820e41ad5574e396f1ad4b903bce57`. The branch ran
with `TMPDIR=<filesystem> go test -race -count=200 -run TestSocketLease -v ./internal/state`, the rest with
`-count=20`. "main's test" is `socket_test.go` from the task base. `stat` names ext4 `ext2/ext3`.

```text
go version go1.27.5 linux/arm64
6.12.54-linuxkit
### branch
ext2/ext3: exit 0; 400 test passes, 0 test failures
overlayfs: exit 0; 400 test passes, 0 test failures
tmpfs: exit 0; 400 test passes, 0 test failures
### no comparison
ext2/ext3: exit 1; 0 test passes, 40 test failures
overlayfs: exit 1; 0 test passes, 40 test failures
tmpfs: exit 1; 0 test passes, 40 test failures
### inode ignored
ext2/ext3: exit 1; 20 test passes, 20 test failures
overlayfs: exit 1; 20 test passes, 20 test failures
tmpfs: exit 1; 20 test passes, 20 test failures
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
### time ignored
ext2/ext3: exit 1; 0 test passes, 40 test failures
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
     20 --- FAIL: TestSocketLeasePreservesTheSameInodeWithAnotherTime
overlayfs: exit 1; 0 test passes, 40 test failures
tmpfs: exit 1; 20 test passes, 20 test failures
     20 --- FAIL: TestSocketLeasePreservesTheSameInodeWithAnotherTime
### main's test
ext2/ext3: exit 1; 1 test passes, 19 test failures
     19     socket_test.go:37: foreign replacement was removed
overlayfs: exit 1; 2 test passes, 18 test failures
     18     socket_test.go:37: foreign replacement was removed
tmpfs: exit 0; 20 test passes, 0 test failures
vet 0
```

The names of failed tests are left out where they repeat. tmpfs gave the replacement a new inode, so there only the
third case notices an ignored time.

CI run [51221978802](https://github.com/michielvha/vh-adlc/actions/runs/51221978802) at
`125bb872e677541f85c54cda5716d81e617e025c`, the first version of this change, passed every job.

CI run [51232396915](https://github.com/michielvha/vh-adlc/actions/runs/51232396915) at
`d9293374485126ec23e0583a09b8fc8f5c8a0740`, the reviewed version, passed every job. Its remote-gui job ran the changed
tests on Linux amd64.

## Reviews

### R-1

Target: `125bb872e677541f85c54cda5716d81e617e025c`. Dispatched by the workstream orchestrator in a private clone that it
reports unchanged.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural. The CLI ran its requests to GitHub outside its sandbox after DNS failed inside it.
Reply SHA-256: `16caa681b0f5f3defc081258b39241b5da7a93a4c1571ef8a5b6456ad4bbebae`. Home directory paths are shortened to
`~` below; the hash is of the original.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/remote-gui/internal/state/socket_test.go:11-44, docs/internal/maintenance/remote-gui-socket-lease-test.md:27-28,75-82,91
EVIDENCE: `socket_test.go:11-12` states that each case leaves one of inode or modification time to tell the replacement apart, and `recovery` relies on the filesystem reusing the unlinked socket's inode so only `Modified` differs. In `docs/internal/maintenance/remote-gui-socket-lease-test.md:75-82,91`, the `time ignored` mutation passed `20 of 20` on `tmpfs`. Running the same mutation (`got.Device != want.Device || got.Inode != want.Inode`) in a scratch probe on APFS also passed (`TestSocketLeasePreservesAReplacedPath/recovery` passed, exit 0). Under `conventions/testing.md:45-47` ("Assert the thing that separates the fixed code from the broken code... Otherwise the broken code can satisfy the test through another path"), a broken `ReleaseSocket` that drops the `Modified` check passes on any host whose `/tmp` is `tmpfs` or whenever ext4 allocates a different inode concurrently.
PROPOSAL: Add a same-inode modification-time check in `TestSocketLeasePreservesAReplacedPath` (bind and capture `lease`, update `name` with `os.Chtimes(name, bound.Add(time.Second), bound.Add(time.Second))`, and require `ReleaseSocket(name, lease)` to fail while leaving `name` in place) so ignoring `Modified` fails on every filesystem, including `tmpfs`, and update the comment at lines 11-12 to match.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/remote-gui-socket-lease-test.md:30-32 (`## Definition`, `What stays open`)
EVIDENCE: The record states: "What stays open: if the clock is set back between a crash and the recovery, a replacement can get the same inode and the same time as the old socket. `ReleaseSocket` would then remove it." That understates the remaining gap in two ways. First, a wall-clock step backward between the original bind and the replacement (including while the session is still running, before it crashes) produces the same collision once all open listeners close. Second, no clock setback is needed when the listener closes and the socket is replaced within the same filesystem clock tick as the original bind: in `plugins/remote-gui/internal/session/daemon.go:324-365`, `guard` persists `r.ProxySocket = lease` at line 333 and registers `defer func() { _ = listener.Close() }()` at line 329, so any early exit at lines 342, 347, 356, 361 or 365 (or an immediate kill) closes the only open listener immediately while leaving `proxy.sock` on disk (`SetUnlinkOnClose(false)`).
PROPOSAL: Revise `What stays open` in `Definition` to state that once all open listener descriptors close, a replacement can match both inode and modification time if it is bound in the same filesystem timestamp tick as the original bind (such as after an early crash or startup failure) or if the wall clock steps back between the original bind and the replacement.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: docs/internal/maintenance/remote-gui-socket-lease-test.md:34-95 (`## Evidence`, missing `## State`)
EVIDENCE: `## Evidence` (line 42) records `go test -race -run TestSocketLease -v` without `-count=1` or `-count=200`, omits commit SHAs for `### branch` and `### main's test`, and omits the status of the second required check (`The remote-gui CI job on the pushed commit`), while the record ends at `## Reviews` with no `## State` section (`references/maintenance-record.md:21-41`). Running `go test -race -run TestSocketLease -v ./...` twice in the scratch probe with Go 1.27.5 returned `ok probe (cached)` on the second run, which violates `conventions/testing.md:76-83` and `conventions/go.md:29` (evidence runs must disable Go's test cache with `-count=1` and bind to an exact commit).
PROPOSAL: Record the exact uncached command (with `-count=1` or `-count=200`, re-running the 200-iteration Docker check if it did not disable caching), the exact commit SHAs (`2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13` and the reviewed commit), the observed CI run result (`https://github.com/michielvha/vh-adlc/actions/runs/51221978802` or the run for the updated commit), and a `## State` section.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Commit `125bb872e677541f85c54cda5716d81e617e025c` message body
EVIDENCE: `git log -1 125bb872e677541f85c54cda5716d81e617e025c` ends with `Refs #244`. `conventions/documentation.md:107-111` requires full issue URLs in commit messages instead of bare `#244`.
PROPOSAL: Use `https://github.com/michielvha/vh-adlc/issues/244` instead of `#244` in any follow-up commit message.

## CHECKS RUN

- `/Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD && ... rev-parse refs/review/main && ... status --short && ... log --stat 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13..125bb872e677541f85c54cda5716d81e617e025c && ... diff 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13 125bb872e677541f85c54cda5716d81e617e025c`:
  Exit 0. Detached HEAD at `125bb872e677541f85c54cda5716d81e617e025c`, `refs/review/main` at `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`, clean working tree. Only `docs/internal/maintenance/remote-gui-socket-lease-test.md` and `plugins/remote-gui/internal/state/socket_test.go` changed, matching `Affected paths` with no product code changes.
- `cd plugins/remote-gui && go version && GOOS=linux go vet ./... && GOOS=linux go test -c -o ~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-125bb872/state.test ./internal/state && GOOS=linux go build -o ~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-125bb872/remote-gui ./cmd/remote-gui && gofmt -d internal/state/socket_test.go && go mod tidy -diff`:
  Exit 0 (`go version go1.27.5 darwin/arm64`, empty `gofmt -d` and `go mod tidy -diff`).
- `cd plugins/remote-gui && golangci-lint --version && GOOS=linux golangci-lint config verify && GOOS=linux golangci-lint run ./internal/state/...` and `GOOS=linux golangci-lint run ./...`:
  Exit 0 (`golangci-lint has version 2.15.0`, `0 issues.`).
- `curl -fsSL https://api.github.com/repos/michielvha/vh-adlc/actions/runs/51221978802` and `.../51221978802/jobs` (run outside sandbox after DNS lookup failed inside sandbox):
  Exit 0. Run `51221978802` for `head_sha: 125bb872e677541f85c54cda5716d81e617e025c` on branch `test/remote-gui-socket-lease` finished with `status: completed`, `conclusion: success`; all 6 jobs succeeded, including `remote-gui` (`https://github.com/michielvha/vh-adlc/actions/runs/51221978802/job/158213998005`, steps `Check the remote-gui module`, `Check the independently installed package`, and browser E2E).
- `curl -fsSL https://api.github.com/repos/michielvha/vh-adlc/issues/244` and `.../issues/244/comments` (outside sandbox):
  Exit 0. Confirmed the owner was presented options on 2026-12-22 and the record tracks `https://github.com/michielvha/vh-adlc/issues/244`.
- Scratch probe in `~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-125bb872/probe` copying `socket.go`, `socket_test.go`, and `FileIdentity` + `fingerprint` from `display.go` (darwin/arm64, APFS):
  - Default `$TMPDIR` (`.../tmp-remote-gui-socket-125bb872`, 70 bytes): failed `bind: invalid argument` because the full socket path exceeded macOS's 104-byte `sun_path` limit (on Linux with `/tmp`, the `recovery` path is 71 bytes, within Linux's 108-byte limit).
  - `TMPDIR=/tmp go test -race -count=10 -v ./...`: exit 0, 10 of 10 passed (`live` and `recovery`).
  - Mutation `no comparison` (`got == nil`): exit 1, both `live` and `recovery` failed at `socket_test.go:38: foreign replacement was removed`.
  - Mutation `removes replacement then returns error`: exit 1, both `live` and `recovery` failed at `socket_test.go:41: replacement socket disappeared`.
  - Mutation `inode ignored` (`got.Device != want.Device || got.Modified != want.Modified`): exit 1, `live` failed at `socket_test.go:38`, `recovery` passed.
  - Mutation `time ignored` (`got.Device != want.Device || got.Inode != want.Inode`): exit 0, both `live` and `recovery` passed on APFS (non-reusing filesystem, confirming F-01).
  - Running `TMPDIR=/tmp go test -race -run TestSocketLease -v ./...` twice in a row: second run printed `ok probe (cached)` (confirming F-03).
- `docker info`: unavailable in sandbox (`docker unavailable`).
- Final `/Library/Developer/CommandLineTools/usr/bin/git status --short && ... rev-parse HEAD`: exit 0, checkout clean at `125bb872e677541f85c54cda5716d81e617e025c`.
- Could not check: native Linux execution of `plugins/remote-gui/internal/state` tests and the 200-run Docker matrix on ext4, overlayfs and tmpfs (host is darwin/arm64 and Docker is unavailable in this sandbox). The open-listener inode retention analysis for Linux ext4, overlayfs and tmpfs was verified from code (`socket_test.go:54` `t.Cleanup` keeps `first` alive) and Linux VFS socket inode reference counting (`i_count > 0` until close) rather than a live Linux kernel run.
```

Disposition. All four findings are valid.

- F-01: the third case fails on every filesystem when the time is ignored.
- F-02: "What stays open" now names both ways a replacement can match.
- F-03: the commands, commits and CI run are above, and the State section is added.
- F-04: later commit messages use the full issue URL. The first commit is not rewritten.

### R-2

Target: `d9293374485126ec23e0583a09b8fc8f5c8a0740`. Dispatched as R-1, in a private clone that the orchestrator reports
unchanged.
Model: self-reported `unknown`; the orchestrator reports `gemini-4-neon-high` from the CLI's event log.
Isolation: procedural.
Reply SHA-256: `def139f53a93372ae562c00b7ee45a98d30ee7f91e0f24f307a4c233735abe13`. Home directory paths are shortened as
in R-1.

The reviewer repeated the broken variants on macOS with a copy of the package. It could not run Linux or read CI, so the
200 runs and the CI job above are the Linux evidence.

```text
NO FINDINGS

## CHECKS RUN

- `/Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD && /Library/Developer/CommandLineTools/usr/bin/git rev-parse refs/review/main && /Library/Developer/CommandLineTools/usr/bin/git status --short && /Library/Developer/CommandLineTools/usr/bin/git log --format=fuller --stat 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13..d9293374485126ec23e0583a09b8fc8f5c8a0740`:
  Exit 0. Detached `HEAD` at `d9293374485126ec23e0583a09b8fc8f5c8a0740`, `refs/review/main` at `2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13`, clean working tree. Both follow-up commits (`97bf5f0695820e41ad5574e396f1ad4b903bce57` and `d9293374485126ec23e0583a09b8fc8f5c8a0740`) use the full issue URL `https://github.com/michielvha/vh-adlc/issues/244`.
- `/Library/Developer/CommandLineTools/usr/bin/git diff --name-status 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13 d9293374485126ec23e0583a09b8fc8f5c8a0740`, `git diff 125bb872 d9293374485126ec23e0583a09b8fc8f5c8a0740`, `git diff 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13 d9293374485126ec23e0583a09b8fc8f5c8a0740 -- plugins/remote-gui/internal/state/socket_test.go`, and `git diff --stat 97bf5f0695820e41ad5574e396f1ad4b903bce57 d9293374485126ec23e0583a09b8fc8f5c8a0740`:
  Exit 0. Only `docs/internal/maintenance/remote-gui-socket-lease-test.md` (added) and `plugins/remote-gui/internal/state/socket_test.go` (modified) changed across the full task range, with zero product code changes. Only the maintenance record changed after `97bf5f0695820e41ad5574e396f1ad4b903bce57`.
- `/Library/Developer/CommandLineTools/usr/bin/git diff --check 2bf96ed852d3fa3e76d9ae5a664f1120f43e9d13 d9293374485126ec23e0583a09b8fc8f5c8a0740` and non-ASCII check on `docs/internal/maintenance/remote-gui-socket-lease-test.md`:
  Exit 0. No whitespace errors and no non-ASCII characters (no em or en dashes).
- `cd plugins/remote-gui && go version && GOOS=linux go vet ./... && GOOS=linux go test -c -o ~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-d9293374/state.test ./internal/state && GOOS=linux go build -o ~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-d9293374/remote-gui ./cmd/remote-gui && gofmt -d internal/state/socket_test.go && go mod tidy -diff`:
  Exit 0 (`go version go1.27.5 darwin/arm64`, empty `gofmt -d` and `go mod tidy -diff`; `go mod tidy -diff` printed a stat-cache permission warning for `~/go/pkg/mod/cache/download` inside the sandbox and exited 0).
- `cd plugins/remote-gui && golangci-lint --version && GOOS=linux golangci-lint config verify && GOOS=linux golangci-lint run ./internal/state/... && GOOS=linux golangci-lint run ./...`:
  Exit 0 (`golangci-lint has version 2.15.0`, `0 issues.` on both runs).
- `cd plugins/remote-gui && TMPDIR=/tmp go test -race -count=10 -run TestSocketLease -v ./internal/state`:
  Exit 1 (build failed on darwin/arm64 because `internal/state/peer.go:63,66` uses Linux-only `syscall.Ucred`, `syscall.GetsockoptUcred`, and `syscall.SO_PEERCRED`).
- Scratch probe in `~/.local/share/vh-adlc/runs/tmp-remote-gui-socket-d9293374/probe` copying `socket.go`, `socket_test.go`, and `FileIdentity` + `fingerprint` from `display.go` (darwin/arm64, APFS):
  - `TMPDIR=/tmp go test -race -count=20 -run TestSocketLease -v ./...`: exit 0, all 20 iterations passed (`TestSocketLeasePreservesAReplacedPath/live`, `TestSocketLeasePreservesAReplacedPath/recovery`, and `TestSocketLeasePreservesTheSameInodeWithAnotherTime`).
  - Mutation `no comparison` (`got == nil`): exit 1, 5 of 5 failed on `live` (`socket_test.go:39: foreign replacement was removed`), `recovery` (`socket_test.go:39: foreign replacement was removed`), and `TestSocketLeasePreservesTheSameInodeWithAnotherTime` (`socket_test.go:62: a socket with another time was removed`).
  - Mutation `inode ignored` (`got.Device != want.Device || got.Modified != want.Modified`): exit 1, 5 of 5 failed on `live` (`socket_test.go:39: foreign replacement was removed`); `recovery` and `TestSocketLeasePreservesTheSameInodeWithAnotherTime` passed.
  - Mutation `time ignored` (`got.Device != want.Device || got.Inode != want.Inode`): exit 1, 5 of 5 failed on `TestSocketLeasePreservesTheSameInodeWithAnotherTime` (`socket_test.go:62: a socket with another time was removed`); `live` and `recovery` passed on APFS.
  - Mutation `removes then returns error`: exit 1, 5 of 5 failed on `live` and `recovery` (`socket_test.go:42: replacement socket disappeared`) and on `TestSocketLeasePreservesTheSameInodeWithAnotherTime` (`socket_test.go:65: the socket with another time disappeared`).
- `rg -n "ReleaseSocket|CaptureSocket|reserveBackend|releaseBackend|ProxySocket|proxy\.sock|Cleanup|finishProfile|finish\(" plugins/remote-gui/` and direct inspection of `plugins/remote-gui/internal/session/daemon.go`, `backend.go`, `session.go`, `plugins/remote-gui/internal/state/socket.go`, and `display.go`:
  Verified that `guard` holds the reserved listener open across normal running, `finishProfile`, and `cleanup-pending` (`daemon.go:324-329,397,406-442`), `serve` holds its inherited listener open across `pendingController` (`daemon.go:470-476,593-601`), and `ReleaseSocket` can run with all listeners closed after early `guard` exits (`daemon.go:342,347,361,365,413`) or controller crashes via `Cleanup` (`daemon.go:771-803`), matching `What stays open` in the record.
- `docker info`:
  Server unreachable in sandbox (`permission denied while trying to connect to the docker API at unix:///var/run/docker.sock`).
- Final `/Library/Developer/CommandLineTools/usr/bin/git status --short && /Library/Developer/CommandLineTools/usr/bin/git rev-parse HEAD`:
  Exit 0. Checkout clean and unchanged at `d9293374485126ec23e0583a09b8fc8f5c8a0740`.
- Could not check:
  - Native Linux execution of `plugins/remote-gui/internal/state` tests and the 200-run Docker matrix on ext4, overlayfs, and tmpfs (this machine is macOS darwin/arm64 and the Docker daemon socket is blocked in the sandbox).
  - CI run `51232396915` on `d9293374485126ec23e0583a09b8fc8f5c8a0740` (no network access in this sandbox; `## State` in the record still marks CI on the pushed commit as pending).
  - Byte-for-byte SHA-256 verification of the original R-1 reply (`16caa681b0f5f3defc081258b39241b5da7a93a4c1571ef8a5b6456ad4bbebae`) against the stored R-1 block, because the record replaces the home directory path with `~` on two `CHECKS RUN` lines and notes that the hash is of the original (all four R-1 `FINDING` records are intact).
```

## State

Locally complete at `d9293374`: the required checks passed and R-2 has no findings. The commit that adds this section
changes only this record. The workstream orchestrator merges.
