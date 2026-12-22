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

Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`, main when the work started. Main was merged in later; the only
conflicts were in the plugin version.

Affected paths:

- `plugins/paseo-hosts/go.mod` and `go.sum`
- `package.json` and `bun.lock` in `plugins/vh-adlc/scripts/docs-drift`, `docs-impact` and `retro`, and in
  `tools/seo-evidence`
- `plugins/vh-adlc/scripts/docs-drift/vendor/zip-reader.cjs`, rebuilt
- `plugins/vh-adlc/scripts/retro/save.ts`, one parameter type
- the Bun pins in `.github/workflows/ci.yml`, `.github/workflows/seo-evidence.yml` and the docs-drift example workflow,
  and the Bun version in the docs-drift example and SEO evidence READMEs
- `tests/vh-adlc/docs-drift/archive.test.ts`, the asserted package manager version
- `plugins/vh-adlc/plugin.json` and `.claude-plugin/plugin.json`, version 0.57.17 as the orchestrator assigned,
  and the same two files of paseo-hosts, 0.2.0 to 0.2.1
- this record

Verification inputs: the files above, `plugins/vh-adlc/scripts/docs-drift/build-zip.ts` and `zip-reader.ts`.

Proposed change: apply each update, tidy `go.sum`, accept a null exit code in `aclProblem`, rebuild the ZIP reader and set
the plugin version.

Required checks:

- `go mod tidy -diff` in `plugins/paseo-hosts`, the check #280 and #254 failed
- the retro typecheck and `build-zip.ts --check` with Bun 1.5.0, the checks #372 failed
- the package version test, the check #355 failed
- CI passes on the final head before merge; it runs the plugin typechecks and all suites with the new versions. SEO evidence
  has its own workflow, which passed at `8254cf0f` ([run](https://github.com/michielvha/vh-adlc/actions/runs/50972044976)); its
  files have not changed since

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

The required local checks pass on the owner's Mac at `bb2c60219f1173bc40ca409070024bfdc6a4836c`, with Bun 1.5.0 and Go 1.27.5.
The later commits change this record and the paseo-hosts version. Also at that commit:

- All four typechecks pass, and 193 tests in `check`, `docs-drift/archive`, `retro/save` and `tests/paseo-hosts`.
- `govulncheck` finds nothing in `plugins/paseo-hosts`, and the package that uses the websocket library passes `go test -race`.
  `internal/remote` fails there only in `TestCallPastItsDeadlineTimesOut`, as on main on this host; it passes in Linux CI.

Every lockfile entry the updates changed has the integrity hash Renovate recorded.

Earlier heads of this branch passed CI in every job: `8254cf0f`
([run](https://github.com/michielvha/vh-adlc/actions/runs/50972045486)) and `f215c28e`
([run](https://github.com/michielvha/vh-adlc/actions/runs/50979559342)).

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

### R-3

Target: `f215c28e656bf6dd9d682cf2f78bf8d88ed1391e`.
Model: self-reported `unknown`; Codex's session log attests `gpt-6.2-sol`.
Isolation: procedural, run as R-2. The clone was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: Definition, task base and required checks  
EVIDENCE: `origin/main` has advanced to `4791ece9`. A read-only three-way merge inspection reports conflicts in both plugin manifests. Main also changed `tests/vh-adlc/loop/review-route.test.ts`, a declared typecheck input. CI run `50979559342` passed all six jobs at `f215c28e`, but the task is no longer mergeable against current main.  
PROPOSAL: Incorporate current main, preserve version `0.57.9`, and renew verification and independent review before the orchestrator merges.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: Evidence, line 85  
EVIDENCE: The claim that commits after `8254cf0f` change only the maintenance record is stale. The second main merge changed CI configuration, remote-gui tests and retro typecheck inputs. Independent typechecks, bundle reproduction, actionlint and vulnerability scanning passed at `f215c28e`. Local Go race failures reproduced on the task base.  
PROPOSAL: Correct the evidence chronology and retain the checks against their actual commits.
```

After R-3: main is merged in again, the version is the newly assigned one, and the stale sentence is gone. The Definition now
lists only the checks the bot PRs failed and their inputs. R-1 to R-3 judged the earlier, broader Definition.

## State

Review pending: the Definition changed after R-3.
