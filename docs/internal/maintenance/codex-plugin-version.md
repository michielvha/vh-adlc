# Codex context reports the wrong plugin as stale

## Definition

Outcome: A Codex session can run the loop context command without a false stale warning from Claude Code's install record. [GitHub issue](https://github.com/michielvha/vh-adlc/issues/227)

Preserved contract: Context reports the running plugin version in both clients. Claude Code still reports the matching project or user install and warns when its version differs. Both clients still verify the digest of a `vh-adlc` binary on `PATH`.

Task base: `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30` for the refreshed candidate.

Affected paths: `plugins/vh-adlc/scripts/loop/plugin-version.ts`, `plugins/vh-adlc/references/loop-settings.md`, `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/loop/plugin-version.test.ts`, `plugins/vh-adlc/plugin.json`, and `plugins/vh-adlc/.claude-plugin/plugin.json`.

Verification inputs: The plugin manifests, binary lock, both Codex session markers, and Claude Code's install record.

Proposed change: Skip the install comparison when a Codex marker is present, including when a nested Codex process inherits Claude markers. Report only the running plugin version until a native Codex comparison is available. Preserve the existing Claude Code install comparison and binary checks. Apply the existing stale-session handoff when the operator confirms a Codex version mismatch in the session's profile. Set both package manifests to `0.44.3` after main adopted the original candidate version, `0.44.2`.

Required checks: Observe the Codex regression fail before the implementation and pass after it. Run the focused loop tests, the package checker including the manifest-version assertion, and `git diff --check`. Verify native Codex and Claude Code upgrade and context behavior against the versioned candidate. Record the CI checker still needed for publication.

## Evidence

Conventions resolved from `vhco-pro/docs` at `1fbe501bb9cee3e672fbe698c968fe36d8919f4d` through the repository pin in `AGENTS.md`. Prose edited with `guides/humanize-prose.md`.

The delegated worktree started clean at `7996d7166ae00b68f3a3acf9f5dbf8f9a123ab6e`. The first repair and its reviews used GitHub main at `7eaba9f087b04be9726dab44bab9828e119a9ac8`. The change was prepared on `fix/codex-plugin-version` in a separate checkout inside the task worktree. The first candidate and its checker ran in `dist/issue-227`. The revision addressing the review was prepared in `dist/issue-227-final` while the first checker was still running.

Before assigning the patch version, `git ls-remote origin refs/heads/main` returned `43456f811d46c6c06745a5f0b467f964f3107531`. Both manifests read `0.44.1` at that GitHub commit. The only upstream change since the first repair's base was a dependency update in `.github/workflows/release.yml`. The versioned branch `fix/codex-plugin-version-0.44.2` starts at the newer tip. The original branch retains the reviewed commits and its recorded tip `96d8ba57764bcb696be2c8e44a9d0c4b9b946a24`.

### First candidate

These checks used the earlier baseline, `7eaba9f087b04be9726dab44bab9828e119a9ac8`.

- Against the task base plus the test edits, `bun test tests/vh-adlc/loop/plugin-version.test.ts` passed eight tests and failed both Codex cases. Each failure reported Claude Code `0.34.0` as installed and set `stale: true`.
- After the fix, `bun test tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/loop/context-freshness.test.ts tests/vh-adlc/loop/settings.test.ts` passed all 59 tests. `bun test --rerun-each=10 tests/vh-adlc/loop/plugin-version.test.ts` passed all 100 executions. `git diff --check` passed.
- Running `bun <plugin>/scripts/loop/cli.ts context --repo <checkout> --default-branch main` in the active Codex environment reproduced the false warning with the installed `0.44.0` package. A scratch copy with just the repaired script returned `running: 0.44.0` and `stale: false` without `installed` or `warning`. With the Claude marker and the real Claude install record, the original and patched copies emitted identical plugin status, including `installed: 0.34.0` and the restart warning.
- In disposable profiles, Codex CLI 0.172.0 and Claude Code 2.1.332 both upgraded the local marketplace package from `0.44.0` to `0.44.1`. Codex `plugin add --json` returned the versioned install path, and `plugin list --marketplace vhco-tools --json` reported `0.44.1` enabled. Running context from a retained pre-upgrade copy gave `running: 0.44.0` and `stale: false` in a Codex-marked process, with no `installed` field. In a Claude-marked process, the same copy read the native upgrade's install record and reported `installed: 0.44.1`, `stale: true` and a restart warning. This exercised native package management and direct context invocation with the two sets of client markers.
- `bun test tests/vh-adlc/check.test.ts --test-name-pattern 'a package change comes with a version change'` failed at the manifest version assertion. Both manifests are `0.44.1`, also the version on the task base. Publication requires a coordinated version change in both manifests and a passing checker on the resulting commit.
- After R-1, the new mixed-marker regression failed against `4470911581f4659ca77b5c426e0a63e1fe152f65` with `installed: 0.34.0` and `stale: true`. All 11 plugin-version cases passed with the correction. The active Codex environment augmented with Claude markers returned `stale: false` from the patched `0.44.0` copy. With the Codex markers removed and the native Claude record, it still returned `installed: 0.34.0`, `stale: true` and the restart warning.
- At final source commit `95f94ddbc41a6b0b63eeb0c1a587c9da62040bb8`, the four focused suites passed all 74 tests using the repository checker's 60-second timeout:

  ```sh
  bun test tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/loop/context-freshness.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000
  bun test --rerun-each=10 tests/vh-adlc/loop/plugin-version.test.ts --timeout 60000
  bun test tests/vh-adlc/check.test.ts --test-name-pattern 'portable and Claude metadata|orchestrat' --timeout 60000
  ```

  An earlier focused run at Bun's implicit five-second timeout hit a context-freshness fixture timeout. The final repeated run passed all 110 executions, and the package metadata and orchestration selection passed all 21 checks. The version gate still failed at the `0.44.1` assertion. The final native replay passed with both sets of markers in the Codex case. `git diff --check` passed.
- The orchestrator-approved `bun test tests/vh-adlc --parallel --timeout 60000` ran to completion at `4470911581f4659ca77b5c426e0a63e1fe152f65`, before review revisions. Bun 1.4.5 exited 1 after 3,166 seconds with 4,444 passed, 164 failed, 7 skipped, and 22 errors across 289 files. The task-local log is `dist/issue-227/dist/task-state/full-checker.log`, relative to the original task worktree. The run hit the version gate, Linux-only dependencies, Mac timeouts and filesystem fixture constraints. The package metadata scan also found copied fixture manifests inside that checkout. It passed in the clean final checkout. Four representative diagram, journal, closure and runner-fixture failures reproduced from the unpatched task base in the same environment.

### Version 0.44.2

The versioned candidate is `056b15e287d083f08964d987e4d161f908be0d46`. GitHub still reported the same `main` tip after the checks. The version check, references and regression tests match R-3 byte for byte. The binary lock and workflow files match the current base.

- Bun 1.4.5 passed all 85 checks in `bun test tests/vh-adlc/check.test.ts --timeout 60000`, including the manifest-version assertion. The independent reviewer restored both manifests to `0.44.1` in a scratch copy and saw the same assertion fail. `git diff --check origin/main HEAD` passed.
- `bun test tests/vh-adlc/loop/plugin-version.test.ts tests/vh-adlc/loop/context-freshness.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` passed all 74 tests. `bun test --rerun-each=10 tests/vh-adlc/loop/plugin-version.test.ts --timeout 60000` passed all 110 executions. Running the final regression test file against the unpatched current main produced eight passes and three failures. All three failures reported Claude Code's `0.34.0` as installed and set `stale: true`.
- In disposable profiles, Codex CLI 0.172.0 and Claude Code 2.1.332 both upgraded the exact main package from `0.44.1` to the exact candidate package at `0.44.2`. Both enabled native installs matched the candidate's manifests, lock, CLI, version check and references. Codex `0.44.2` with inherited Claude markers and a separately installed Claude `0.44.1` returned `stale: false` and omitted `installed`. A retained repaired `0.44.1` also omitted `installed` after the native Codex upgrade. Claude reported `0.44.2` current and warned that the retained repaired `0.44.1` was stale. The unpatched `0.44.1` control read the Claude record in Codex and produced the false warning.
- The four selected Mac controls reproduced on exact current main: diagram export, recovery at `init-anchor`, closure requiring Linux Bubblewrap, and the live runner's refusal of a fixture output folder inside a Git worktree. The earlier broad Mac run used a superseded commit. Its other failures remain unverified against the base. The `0.44.2` full checker is unrun.

The native trial can be replayed from this checkout:

```sh
bash ../issue-227-0442-evidence/native-upgrade.sh \
  43456f811d46c6c06745a5f0b467f964f3107531 \
  056b15e287d083f08964d987e4d161f908be0d46 \
  95f94ddbc41a6b0b63eeb0c1a587c9da62040bb8
```

The standard full checker is `.github/workflows/ci.yml` job `checker` on `ubuntu-latest`, with Bun 1.4.5, Go, Linux Bubblewrap and the GNU `mv` setup. It runs `bun test tests/vh-adlc --parallel --timeout 60000`. The separate `checker-macos` job runs the portable selection. CI runs on branch pushes or workflow dispatch and has no result for the local candidate.

### Version 0.44.3

PR #263's original head `c474ce104eed01670ffe8ff989f19f7c74480c09` passed all six jobs in [GitHub Actions](https://github.com/michielvha/vh-adlc/actions/runs/46906017009). Main later reached `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30` with both plugin manifests already at `0.44.2`. Merging that tip into the PR produced `de8dbc68b8ee887c87b67f553c9285af3768520e`. The package version assertion failed there because the changed package still had main's version.

At `e3dbdb1e0e341cb096e46fcf2dce71f9649a652d`, both manifests report `0.44.3`. The package checker and the four focused loop files listed above passed all 159 tests with Bun 1.4.5 and `--timeout 60000`. `git diff --check origin/main...HEAD` passed. The behavior script, references, regression test and binary lock match the original PR head byte for byte.

The native trial upgraded the exact main package to `0.44.3` in disposable profiles for Codex CLI 0.172.0 and Claude Code 2.1.332. It used the fixture above with the version assertions advanced to `0.44.2` and `0.44.3`, and retained the repaired copy from `056b15e287d083f08964d987e4d161f908be0d46`. The unpatched Codex control reported `stale: true`. Current and retained repaired versions returned `stale: false` without an `installed` field even with inherited Claude markers. Current Claude reported matching versions, and the retained Claude copy reported `stale: true` with the restart warning. The repaired `context` command also resolved the live default branch in the active Codex session with `stale: false`.

## Reviews

### R-1

Target: `4470911581f4659ca77b5c426e0a63e1fe152f65`
Model: `unknown`
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-49`, `plugins/vh-adlc/references/loop-settings.md:128-130`, and `tests/vh-adlc/loop/plugin-version.test.ts:65-68`
EVIDENCE: At `4470911581f4659ca77b5c426e0a63e1fe152f65`, I ran `context` with the active Codex markers and the native Claude Code `0.34.0` install record. With Codex markers alone it returned `running: 0.44.1` and `stale: false`. Adding inherited `CLAUDECODE` and `CLAUDE_CODE_SESSION_ID` made the same command return `installed: 0.34.0`, `stale: true`, and the restart warning. A native Codex process inheriting those Claude Code markers was observed in `docs/specs/session-retrospective.md:801`. The two committed Codex tests clear both Claude markers and miss this case.
PROPOSAL: Treat mixed-client markers as an unavailable comparison and cover that case in the CLI regression. Keep the existing Claude-only install comparison.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md:120-125`, `plugins/vh-adlc/references/orchestrate.md:172-184`, and `plugins/vh-adlc/references/loop-settings.md:128-130`
EVIDENCE: I replayed the native upgrade in a fresh disposable profile. Codex installed and listed `0.44.1` as enabled while context from the retained `0.44.0` package returned `running: 0.44.0` and `stale: false` with no `installed` field. The loop settings reference documents that limit, but orchestration still tells readers that every pre-upgrade session becomes stale and that the status pass relies on `plugin.stale`.
PROPOSAL: Clarify that Codex context cannot detect an installed upgrade and that the absent `installed` field leaves freshness unverified. Explain how to apply the existing handoff rule when the operator independently confirms a different version in that session's Codex profile.
```

### R-2

Target: `9a0a7c72d1f95910b2ba347692e0fd6111a3ff62`
Model: `unknown`
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/references/orchestrate.md:120` and `docs/specs/workstream-orchestration.md:406`
EVIDENCE: At `9a0a7c72d1f95910b2ba347692e0fd6111a3ff62`, the Status pass rewrites S-51, which the package checker requires verbatim. I ran `bun test tests/vh-adlc/check.test.ts --test-name-pattern 'orchestrat'` from an exact Git archive. The result was 16 pass and 4 fail, all identifying S-51 as missing. Restoring only that sentence in a separate scratch export yielded 20 pass and 0 fail.
PROPOSAL: Restore the exact S-51 sentence under Status pass. Keep the confirmed Codex version mismatch procedure under Plugin upgrades.
```

### R-3

Target: `95f94ddbc41a6b0b63eeb0c1a587c9da62040bb8`
Model: `unknown`
Isolation: procedural

```text
NO FINDINGS
```

### R-4

Target: `056b15e287d083f08964d987e4d161f908be0d46`
Model: `unknown`
Isolation: procedural

```text
NO FINDINGS
```

### R-5

Target: `e3dbdb1e0e341cb096e46fcf2dce71f9649a652d`
Model: `unknown`
Isolation: procedural

```text
FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/codex-plugin-version.md:9`, `docs/internal/maintenance/codex-plugin-version.md:17`, and `docs/internal/maintenance/codex-plugin-version.md:129`
EVIDENCE: At `e3dbdb1e0e341cb096e46fcf2dce71f9649a652d`, the Definition names `43456f811d46c6c06745a5f0b467f964f3107531` as the versioned task base. Both of its manifests contain `0.44.1`, which cannot reproduce the `0.44.2` collision. The actual base is `bf24856634d17fa1d7ed4ec246b790f7ed4dbb30`, where both manifests contain `0.44.2`. The Evidence and State stop at the old `0.44.2` candidate even though the required checks apply to `0.44.3`. In scratch, the version gate failed on the duplicate `0.44.2`, all 159 package and focused checks passed at `e3dbdb1e`, and the disposable native Codex and Claude Code upgrade checks passed from the refreshed base.
PROPOSAL: Bind the Definition to the refreshed task base. Keep the historical evidence and add the measured `0.44.3` checks and the current CI status.
```

### R-6

Target: `c16a2238b239682f2653b15081060bd4ba6185cc`
Model: `unknown`
Isolation: procedural

```text
NO FINDINGS
```

## State

The `0.44.3` candidate passed the focused checks, native upgrade trial and refreshed independent review. Hosted checks on the refreshed head remain pending.
