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
listener and replaced it within one clock tick, so on ext4 all three could match. The test now has two cases, and it
sets the sockets' modification times itself:

- `live`: the first listener stays open during the replacement, as in a running session. Both sockets get the same
  time, so only the inode differs.
- `recovery`: the first listener is closed, as after a crash, and the replacement is dated one second later. Where the
  filesystem reuses the inode, only the time differs.

What stays open: if the clock is set back between a crash and the recovery, a replacement can get the same inode and
the same time as the old socket. `ReleaseSocket` would then remove it. No wrong removal has been reproduced in the
product, and the owner dropped the larger ownership redesign that would cover this.

Required checks:

- The test passes 200 times in a row on ext4, overlay and tmpfs. On ext4 it fails when `ReleaseSocket` ignores the
  inode, the time or both.
- The remote-gui CI job on the pushed commit.

## Evidence

2026-12-23, `golang:1.27.5` in Docker on an arm64 Mac, `go test -race -run TestSocketLease -v`. `stat` names ext4
`ext2/ext3`.

```text
go version go1.27.5 linux/arm64
6.12.54-linuxkit
### branch
ext2/ext3: exit 0; 200 of 200 passed
overlayfs: exit 0; 200 of 200 passed
tmpfs: exit 0; 200 of 200 passed
### no comparison
ext2/ext3: exit 1; 0 of 20 passed
     40     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
overlayfs: exit 1; 0 of 20 passed
     40     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
tmpfs: exit 1; 0 of 20 passed
     40     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
### inode ignored
ext2/ext3: exit 1; 0 of 20 passed
     20     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
overlayfs: exit 1; 0 of 20 passed
     20     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
tmpfs: exit 1; 0 of 20 passed
     20     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/live
### time ignored
ext2/ext3: exit 1; 0 of 20 passed
     20     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
overlayfs: exit 1; 0 of 20 passed
     20     socket_test.go:38: foreign replacement was removed
     20     --- FAIL: TestSocketLeasePreservesAReplacedPath/recovery
tmpfs: exit 0; 20 of 20 passed
### main's test
ext2/ext3: exit 1; 0 of 20 passed
     20     socket_test.go:37: foreign replacement was removed
overlayfs: exit 1; 0 of 20 passed
     20     socket_test.go:37: foreign replacement was removed
tmpfs: exit 0; 20 of 20 passed
```

tmpfs gave the replacement a new inode, so ignoring the time changes nothing there.

## Reviews

None yet.
