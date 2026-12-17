# Maintenance for pending supervisor state removal

## Definition

Outcome requested by [issue #275](https://github.com/michielvha/vh-adlc/issues/275). Stop the Linux test from racing the supervisor while it removes the live state path.

Preserved contract. The pending supervisor exits once its record becomes unavailable and leaves the original state path absent. The test still kills the guard, observes cleanup pending with the supervisor alive, removes access to the record, and checks for supervisor exit and an absent original path.

Task base is `924fbdc7717bd9c15fa94d904165d7626ab84e9c`.

Affected paths are `plugins/remote-gui/internal/session/tailnet_integration_test.go` and this record. The test uses the session test harness, `internal/state/state.go`, the pending supervisor in `internal/session/daemon.go`, and the Remote GUI Go module. The Remote GUI tree is identical at the task base and the Fedora reproduction base `1d02f664c388ef801616d943b11c895cf6b0f40f`.

Proposed change. Rename the live state root within its already-owned temporary parent in one operation. The existing test cleanup reaps the parent after the supervisor exit assertion.

Required checks. Confirm the directory-walk race with a controlled Linux interleaving and a no-overlap control. Run the existing named session test eight times under `go test -race` on Linux, vet the affected package, and verify Go formatting and the exact local diff.

## Evidence

- On Fedora with Go 1.27.4, a disposable Go source overlay paused the directory walk after enumeration and the real state Save after staging. Each of three controlled runs returned `unlinkat ... directory not empty` at the session path, with one `.state-*` entry. The three no-overlap controls passed. The historical event has no trace.
- On the same host, the exact test change passed eight runs of `go test -p 2 -race ./internal/session -run '^TestPendingSupervisorExitsWithoutItsRecord$' -v -count=8 -timeout=90s`. The no-exit and recreated-path assertions remained in place.
- The exact changed test blob was `08870cd6e6ecf0a7a5f4535110824228606ef246` on Fedora and in this worktree. `go vet -p 2 ./internal/session`, Go formatting, and `git diff --check` passed.
- Fedora evidence is under `/var/tmp/vh-adlc-275-trace.kprzWwZ1` in `controlled.9KPs7bq7` and `atomic-test.uLcY1dhv`.

## Reviews

### R-1

Target is `9152b484e980f7de1de04e0f6a5a9b2d258aa5df`. The review used a separate native context with procedural isolation. It independently ran Linux-targeted vet, checked formatting and the exact diff, and matched all 79 Remote GUI module files used by the Fedora candidate against the archived reviewed commit. It read the existing Fedora execution logs.

```text
MODEL: unknown

NO FINDINGS
```

## State

Local verification and independent review are complete. Publication awaits authorization.
