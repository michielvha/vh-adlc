# Maintenance: complete four dependency updates

## Definition

Outcome: bring four Renovate updates to a mergeable state in one PR with one commit per update, so a bad one can be
dropped. The workstream orchestrator asked for this under
[#179](https://github.com/michielvha/vh-adlc/issues/179). The PR supersedes
[#372](https://github.com/michielvha/vh-adlc/pull/372) (Bun 1.5.0),
[#355](https://github.com/michielvha/vh-adlc/pull/355) (TypeScript 7.1.2),
[#280](https://github.com/michielvha/vh-adlc/pull/280) (coder/websocket 1.8.17) and
[#254](https://github.com/michielvha/vh-adlc/pull/254) (logger 0.1.3).

Preserved contract: no runtime behaviour, workflow step or public interface changes. The docs-drift bundle is still built
with the exact Bun version its manifest declares, and a frozen build still reproduces it byte for byte. The retro report
folder check still refuses a folder whose listing failed.

Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`, main when the work started. Main was merged in at
`81bc8ae2` before the review; the only conflict was the plugin version.

Affected paths:

- `plugins/paseo-hosts/go.mod` and `go.sum`
- `package.json` and `bun.lock` in `plugins/vh-adlc/scripts/docs-drift`, `docs-impact` and `retro`, and in
  `tools/seo-evidence`
- `plugins/vh-adlc/scripts/docs-drift/vendor/zip-reader.cjs`, rebuilt
- `plugins/vh-adlc/scripts/retro/save.ts`, one parameter type
- the Bun pins in `.github/workflows/ci.yml`, `.github/workflows/seo-evidence.yml` and the docs-drift example workflow,
  and the Bun version in the docs-drift example and SEO evidence READMEs
- `tests/vh-adlc/docs-drift/archive.test.ts`, the asserted package manager version
- `plugins/vh-adlc/plugin.json` and `.claude-plugin/plugin.json`, version 0.57.9 as the orchestrator assigned
- this record

Verification inputs: the files above, `plugins/vh-adlc/scripts/docs-drift/build-zip.ts`, the three `typecheck.sh` scripts
and their `tsconfig.json` files, and `.github/workflows/ci.yml`.

Proposed change: apply each update, tidy `go.sum`, accept a null exit code in `aclProblem`, rebuild the ZIP reader and set
the plugin version.

Required checks:

- in `plugins/paseo-hosts`: build, `go vet`, golangci-lint v2.15.0, `go mod tidy -diff`, and `go test -race` with no
  failure that main does not have on the same host
- the typecheck of docs-impact, retro, docs-drift and SEO evidence, with TypeScript 7.1.2 and Bun 1.5.0
- `bun plugins/vh-adlc/scripts/docs-drift/build-zip.ts --check`
- the focused tests listed under Evidence
- CI on the final head, on Linux and macOS, before merge

## Evidence

Observed on 2026-12-22 on the owner's Mac (darwin_arm64), with the official Bun 1.5.0 archive checked against its release
checksums.

Why the bot PRs failed:

| PR | Failing check | Cause |
| --- | --- | --- |
| #280, #254 | `paseo-hosts`, `go mod tidy -diff` | `go.sum` kept the old version's lines; the lint and test steps before it passed |
| #355 | `checker`, `checker-macos` | only the test that requires a new plugin version when the plugin changes |
| #372 | `checker` | `@types/bun` 1.5.0 types the exit code of `Bun.spawnSync` as `number \| null`, and `retro/save.ts` declared `number` |
| #372 | `checker-macos` | the vendored ZIP reader was built with 1.4.5 |

Both #372 failures were reproduced locally before the change and pass after it. A null exit code already counted as a
failed listing at runtime, so only the type changed. The rebuilt ZIP reader differs in the bundler's export helper and an
added export annotation; no yauzl line changed.

Release notes against use:

- Bun 1.5 makes async `expect` matchers return promises. A script checked all 167 `.rejects` and `.resolves` uses in
  `tests`, `plugins` and `tools`: each is awaited, returned or collected.
- TypeScript 7.1 tightens distributive conditional types and changes DOM types. All four projects typecheck without a
  source change.
- websocket 1.8.16 and 1.8.17 change close codes, close reasons and failed handshakes. This module calls only `Dial`,
  `Accept` (in a test), `SetReadLimit`, `Read`, `Write` and `CloseNow`.
- logger 0.1.1 to 0.1.3 change only that repository's CI workflow.

Checks:

- Every changed lockfile entry has the integrity hash Renovate recorded.
- The four typechecks pass and the ZIP reader is byte-identical.
- Under Bun 1.5.0, `archive`, `examples`, `run-directory`, `retro/save`, `ensure`, `maintenance/collection`, `check` and
  `tests/paseo-hosts` pass. `tests/paseo-hosts` needs GNU coreutils on PATH on macOS, because its script calls `chmod --`.
- The 34 github-app-registration tests pass.
- In `plugins/paseo-hosts`, build, vet, lint and tidy pass. `go test -race` with a resolved temp path fails only
  `TestCallPastItsDeadlineTimesOut`, which fails the same way on main on this host.

Not run locally: the full plugin suite, the remote-gui suite and the Linux checks. PR CI covers them.

## Reviews

Pending.

## State

Review pending.
