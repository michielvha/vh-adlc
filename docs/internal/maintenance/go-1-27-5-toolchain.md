# Maintenance: move to Go 1.27.5 for its security fixes

## Definition

Outcome: build the vh-adlc binary, remote-gui and paseo-hosts with Go 1.27.5, which fixes standard library
vulnerabilities that all three can reach. The workstream orchestrator asked for this under
[#179](https://github.com/michielvha/vh-adlc/issues/179), ahead of the open dependency updates.

Preserved contract: no command, flag, output or stored format changes. One install requirement changes on purpose:
remote-gui and paseo-hosts build on the user's machine and now refuse Go older than 1.27.5. The product is on 0.x, so
the change is named in the commit subject and the plugin READMEs, with the action users must take.

Task base: `3e463ed7b0466aaa59157d5981fd15e24a471503`, main when the work started.

Affected paths:

- `go.mod`, `plugins/remote-gui/go.mod` and `plugins/paseo-hosts/go.mod`: the `go` line
- `plugins/remote-gui/scripts/remote-gui.sh` and `plugins/paseo-hosts/scripts/paseo-hosts.sh`: the version check
- `tests/remote-gui/package.test.ts` and `tests/paseo-hosts/package.test.ts`: its tests, and the remote-gui version
- both plugins' `README.md`, and their manifests: remote-gui 0.5.2 to 0.6.0, paseo-hosts 0.1.0 to 0.2.0
- this record

Verification inputs: the three `go.mod` files, the two launchers and the two package test files.

Proposed change:

1. Raise the three `go` lines. CI and the release build install the version `go.mod` names, so no workflow changes.
2. Each launcher compares the found Go version with `go.mod` and, when it is too old, names the version needed and says to
   upgrade. Go 1.21 and later already refused clearly. Go 1.20 and older said only `invalid go version '1.27.5'`.

The subjects carry no `!`, and no commit has a `BREAKING CHANGE` footer. The delivery convention makes either a major bump,
which would release this 0.x product as 1.0.0.

Required checks:

- `govulncheck ./...` finds nothing in each module on Go 1.27.5
- the two launcher tests fail without the version check and pass with it
- CI passes on the final head before merge; it builds, tests, vets, lints and tidies all three modules

## Evidence

Observed on 2026-12-22. "Reached" means `govulncheck` 1.11.0 found a call path from the shipped command. It does not show
that the flaw can be exploited there.

### What was built with which Go

The latest release build log says `go version go1.27.2 linux/amd64`, and `go version` on binaries from v0.70.0 (the locked
one), v0.70.2 and v0.70.3 says `go1.27.2`. CI used 1.27.2 as well. So the released binaries are affected, and they need a new
release.

### What the shipped commands reach

Source scan of each command for Linux on Go 1.27.2:

| Vulnerability | Fixed in | vh-adlc | remote-gui | paseo-hosts |
| --- | --- | --- | --- | --- |
| [GO-2026-6809](https://pkg.go.dev/vuln/GO-2026-6809), distrusted intermediate certificates | 1.27.3 | reached | reached | reached |
| [GO-2026-6859](https://pkg.go.dev/vuln/GO-2026-6859), HTTP/1 server crash with `MaxBytesReader` | 1.27.4 | reached | reached | reached |
| [GO-2026-7037](https://pkg.go.dev/vuln/GO-2026-7037), media type parsing, `ReverseProxy` | 1.27.5 | imported | reached | imported |
| [GO-2026-7038](https://pkg.go.dev/vuln/GO-2026-7038), JSON decoding memory use | 1.27.5 | reached | reached | reached |
| [GO-2026-7039](https://pkg.go.dev/vuln/GO-2026-7039), multipart header memory use | 1.27.5 | imported | imported | imported |
| [GO-2026-7049](https://pkg.go.dev/vuln/GO-2026-7049), requests sent to an HTTPS proxy | 1.27.5 | reached | reached | reached |
| [GO-2026-7051](https://pkg.go.dev/vuln/GO-2026-7051), long hostnames | 1.27.5 | reached | reached | reached |
| [GO-2026-7052](https://pkg.go.dev/vuln/GO-2026-7052), many trailers, `ReverseProxy` | 1.27.5 | reached | reached | reached |

On Go 1.27.5 the scan finds nothing in any module, with tests and without.

### Network use of vh-adlc

A search of `cmd` and `internal` finds two uses of `net/http`, both as a client:

- `internal/knowledge` reads convention pages over HTTPS from `raw.githubusercontent.com`, a fixed host.
- `internal/clean` talks to the local Docker socket. It accepts only `unix://` addresses.

It runs no HTTP server and sends no plain HTTP over the network, so the conditions described for 6859, 7049 and 7052 do not
occur in its own code. The JSON it decodes includes local files and Docker's answers.

The certificate denylist of 6809 matters for the first use, on Linux, where Go verifies the certificate chain itself. On macOS
and Windows, Go hands default verification to the operating system before it consults the denylist
(`crypto/x509/verify.go`), so there it depends on the system's updates.

remote-gui is the more exposed of the three, because it runs a `ReverseProxy`, the subject of 7037 and 7052.

### Go 1.27.5

The [release history](https://go.dev/doc/devel/release) gives 2026-12-08 as its date and lists security fixes to `encoding/json`,
`encoding/json/v2`, `mime`, `mime/multipart` and `net/http`. The advisories name 1.27.5 as the fix for 7037, 7038, 7039, 7049,
7051 and 7052, and 1.27.3 and 1.27.4 for the other two. The 1.27.5 milestone lists compiler, runtime and library bug fixes;
its titles name no removed or changed API. The setup-go manifest has it for Linux x64 and macOS arm64.

### Checks

- With the three `go` lines raised, build, vet, lint, tidy and `govulncheck` pass in each module on Go 1.27.5. remote-gui was
  checked for Linux, its only platform.
- Both launcher tests failed before the check was added, with Go's own parse error, and pass after it. The remote-gui one ran in a Linux
  amd64 container, where all 14 package tests of the two plugins pass.
- With real Go 1.27.4, 1.24.13 and 1.20.14 on Linux, both launchers exit 1 and print, for example,
  `remote-gui needs Go 1.27.5 or newer; found go1.20.14. Upgrade Go, then retry.`
- `go test -race` of the root module on the owner's Mac fails in `cmd/vh-adlc` and `internal/clean`, on main with Go 1.27.2 as well.
  Two full runs of each differ in three tests, and repeated runs show those three failing on main too. The one examined fails
  because its Unix socket path is too long for macOS. CI on Linux decides these packages.

CI [run 50985727875](https://github.com/michielvha/vh-adlc/actions/runs/50985727875) at
`c78189fea1963a4e514a98c188a4c646ab0c0219` passed in all six jobs. The logs of `verify`, `remote-gui`, `paseo-hosts` and
`checker-macos` name Go 1.27.5, and both launcher tests pass there. That commit includes the one merge of main.

## Reviews

### R-1

Target: `c78189fea1963a4e514a98c188a4c646ab0c0219`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural. Operator run in a private clone: `codex exec -m gpt-6.2-sol -s workspace-write` with network access,
and `references/maintenance-review.md` plus the dispatch inputs as the prompt. It ran 26 commands and left the clone unchanged.

```text
NO FINDINGS
```

## State

Locally complete. CI must pass on the final head before the merge.
