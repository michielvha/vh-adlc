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

Verification inputs: the files above, and:

- `.github/workflows/ci.yml` and `.github/workflows/seo-evidence.yml`
- `plugins/vh-adlc/scripts/docs-drift/build-zip.ts` and `zip-reader.ts`
- `typecheck.sh`, `tsconfig.json` and every source and test file those configurations include, for docs-impact, retro,
  docs-drift and SEO evidence. That covers `tests/vh-adlc/docs-drift/recovery.test.ts` and `trial-publication.test.ts`,
  which the first merge of main changed
- the Go sources of `plugins/paseo-hosts` and its `.golangci.yml`
- `plugins/remote-gui`, `tests/remote-gui` and `tests/paseo-hosts`, whose CI jobs run on the new Bun version
- the focused test files named under Evidence, including `tests/vh-adlc/check.test.ts`, which that merge also changed

Proposed change: apply each update, tidy `go.sum`, accept a null exit code in `aclProblem`, rebuild the ZIP reader and set
the plugin version.

Required checks:

- in `plugins/paseo-hosts`: build, `go vet`, golangci-lint v2.15.0, `go mod tidy -diff`, `go test -race` with no failure
  that main does not have on the same host, and `govulncheck ./...` with no finding in a required module
- the typecheck of docs-impact, retro, docs-drift and SEO evidence, with TypeScript 7.1.2 and Bun 1.5.0
- `bun plugins/vh-adlc/scripts/docs-drift/build-zip.ts --check`
- `actionlint` on the three changed workflow files
- the focused tests listed under Evidence
- CI on Linux and macOS at the commit that holds the final source, and again on the final head before merge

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
- logger v0.1.0 to v0.1.3 changes only that repository's CI workflow.

Checks at `8254cf0fb073468e84c7feb1ce5543b2d0be1573`, which holds the final source. Later commits change only this record.

CI [run 50972045486](https://github.com/michielvha/vh-adlc/actions/runs/50972045486) passed in every job: `verify`, `checker`
(the full plugin suite on Linux), `checker-macos`, `remote-gui`, `paseo-hosts` and `version`. The SEO evidence
[run 50972044976](https://github.com/michielvha/vh-adlc/actions/runs/50972044976) passed too.

Locally, from a clean tree with Bun 1.5.0:

- The four typechecks pass and the ZIP reader is byte-identical.
- 374 focused tests pass and none fail: `check`, `audit/ledger`, `docs-drift/archive`, `docs-drift/examples`,
  `docs-drift/run-directory`, `retro/save`, `ensure`, `maintenance/collection` and `tests/paseo-hosts`. GNU coreutils was on
  PATH, because the paseo-hosts script calls `chmod --`.
- The 34 github-app-registration tests pass.
- `actionlint` 1.7.12 reports nothing on the three workflow files.
- In `plugins/paseo-hosts`, build, vet, lint and tidy pass. `go test -race` with a resolved temp path fails only
  `TestCallPastItsDeadlineTimesOut`. The same command at the task base fails the same way, and the test passes in Linux CI.
- `govulncheck` 1.11.0 exits 3 with the host's Go 1.27.4: GO-2026-7038, GO-2026-7049, GO-2026-7051 and GO-2026-7052, all in the
  Go standard library and fixed in 1.27.5. It finds nothing in the required modules. With `GOTOOLCHAIN=go1.27.5` it reports
  no vulnerabilities. This task doesn't change the Go version, so that update is separate work.

Every changed lockfile entry has the integrity hash Renovate recorded.

One local run also started `docs-drift/trial-publication`, which CI leaves out on macOS. Seven tests failed before the run was
stopped: one on the macOS path length limit, four at their time limits, and two that were not diagnosed. It was not
compared with main on this host. The full suite, including that file, passed in the Linux checker above.

## Reviews

### R-1

Target: `8254cf0fb073468e84c7feb1ce5543b2d0be1573`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural. Operator run in a private clone: `codex exec -m gpt-6.2-sol -s workspace-write`, with
`references/maintenance-review.md` and the dispatch inputs as the prompt. The clone was unchanged afterwards.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Maintenance record, Evidence, lines 80–84
EVIDENCE: Independent verification at `8254cf0f` produced 275 passing and nine failing focused tests. The empty-cache Paseo package test also failed because `proxy.golang.org` could not resolve. Sandbox restrictions prevented localhost binding and process inspection. The example collection, ACL and Go race failures also reproduced on main. These results leave required checks unverified.
PROPOSAL: Obtain exact-commit execution evidence for the affected checks in an environment that supports their prerequisites. Require passing final-head CI before merge.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Maintenance record, Definition, lines 33–34, and Evidence, lines 76–84
EVIDENCE: The verification inputs omit focused test files and sources included by the typecheck configurations. The main merge changed `check.test.ts`, `recovery.test.ts` and `trial-publication.test.ts`. The recorded execution claims identify no tested commit, so their freshness cannot be established.
PROPOSAL: Complete the verification input inventory and bind each executed check to its actual commit. Obtain renewed review of the completed Definition.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Maintenance record, Required checks
EVIDENCE: The resolved Go convention requires `govulncheck ./...` for affected modules. The GitHub Actions convention requires `actionlint` for workflows and examples. Neither check has recorded execution evidence, and neither executable was available in the review environment.
PROPOSAL: Run both applicable checks using the repository's approved tool versions and retain their results.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Maintenance record, line 74
EVIDENCE: The logger dependency changes from `v0.1.0` to `v0.1.3`, as shown by `git diff origin/main...HEAD -- plugins/paseo-hosts/go.mod`. Comparing the cached module versions confirms that only their CI workflow differs.
PROPOSAL: Correct the starting version to `0.1.0`.
```

After R-1: the evidence above answers F-01 and F-03. The Definition's inputs and checks are complete for F-02, and each result
names its commit. F-04's wording is corrected.

### R-2

Target: `d287814e5b2aa5377174e142e613be6bb39d9657`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural, run as R-1 with network access enabled. The clone was unchanged afterwards.

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Definition, verification inputs, lines 33–41
EVIDENCE: The inventory omits `plugins/remote-gui` and `tests/remote-gui`, although the Bun update affects their required CI job. The current `origin/main` has also advanced to `64899672`, changing verification inputs since the recorded merge at `81bc8ae2`.
PROPOSAL: Complete the verification input inventory. Renew verification and review if incorporating main changes those inputs.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Definition, required checks, line 54
EVIDENCE: Both supplied CI runs passed at `8254cf0f`, and Git confirms that subsequent changes affect only the maintenance record. Independent compatibility checks passed, and local test failures reproduced on the baseline. However, the GitHub API reports zero CI runs at `d287814e`.
PROPOSAL: Obtain passing CI on the final head before the orchestrator merges.
```

After R-2: F-01's missing inputs are listed, and current main is merged in. F-02 needs CI on the final head, which is a
condition for the merge.

## State

Review pending: the Definition changed after R-2.
