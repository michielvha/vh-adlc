---
status: complete
status_description: "Implementation and review complete locally. Marketplace and site delivery remain pending."
issue: https://github.com/michielvha/vh-adlc/issues/317
branch: fix/session-owned-cleanup
goal: "An agent closing its work removes only resources its session created and no longer needs, while broader cleanup follows the repository cleanup permissions."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/clean.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md
  - docs/concepts/authority.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/clean-siblings.test.ts
  - plugins/vh-adlc/references/orchestrate.md
  - docs/concepts/orchestration.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .github/workflows/sync-website-docs.yml
---

# Plan: Keep end-of-session cleanup scoped to the session

## Context

### Owner summary

Closing a session removes resources that session created and can now release. A separate cleanup request can still use `vh-adlc clean` under the existing permissions. The owner selected this scope in #305 on 2026-12-12.

### Background

At `e8a2b209e43e7da3d877f152c31f47a23ceea18b`, the [loop](../../plugins/vh-adlc/references/loop.md#L234-L242) first tells the agent to remove its own resources. It then tells the agent to dry-run and execute `vh-adlc clean --compose --kind --siblings`. The [clean reference](../../plugins/vh-adlc/references/clean.md) repeats the instruction. The [authority reference](../../plugins/vh-adlc/references/authority.md) and public guides still grant cleanup permissions at closeout.

The [clean planner](../../internal/clean/clean.go#L298-L355) selects entries using host and repository rules. Even with every optional flag omitted, a run can remove matching entries in `/tmp` and the project temp root. The command has no session ownership filter. The tracked closeout instructions are where the broader invocation occurs.

## Scope

Update the closeout instructions, cleanup permissions, orchestration guidance, affected user guides and their contract tests. Increment the plugin patch version in both manifests. The existing CLI, manifest, flags, planner and reporting behavior remain the compatibility baseline.

## Design

When a session closes or drops a retry, it removes only disposable resources it created. It keeps resources that open work still needs and leaves resources from other sessions alone. At closeout it reports what it removed and what it kept. The same rule applies to the orchestrator after the workstream's last merge. Remove the automatic repository cleanup preview and execution from closeout.

Use the broader command when the user requests cleanup or the session is blocked on space. A cleanup request includes `--siblings` under the existing manifest rules. A session blocked on space alone uses plain cleanup. Each of `--compose` and `--kind` requires the user's request for that flag. Use the same authorized cleanup flags in the preview and applied run. Apply only after a dry run answers without a failing finding. If the preview fails, report the finding and stop before applying. The preview grants no additional permission.

## Acceptance Criteria

- [x] AC-01: At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
  Evidence: The closeout and orchestration assertions failed against the earlier guidance and passed on the candidate. The stronger assertions cover ownership, open-work retention and removal reporting in both orchestration guides. R-2 observed all three scratch scenarios. I repeated the manual checks for session closeout, workstream closeout and a dropped retry. Only the disposable file was removed. SHA-256 confirmed both retained files stayed intact.
- [x] AC-02: The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
  Evidence: Both Bun contract suites passed. Compared the authority, skill, reference and public guides for a cleanup request, a space blocker, individual engine flags and a failed preview.
  Evidence: R-2 returned not met. The review record gives the failing case.
  Evidence: R-3 returned not met for the space-blocked wording and terminal fallback.
  Evidence: R-4 returned not met because the skill does not hand over the complete terminal fallback.
  Evidence: R-5 returned not met because the skill confuses a malformed manifest with an older binary.
  Evidence: On `069272a0`, both Bun contract suites passed all 106 cases and the Go result tests passed. The added Bun assertion failed against the earlier guidance. R-6 independently checked successful preview, authorization and failed-preview behavior, confirmed the manifest and older binary outcomes, and returned met.
- [x] AC-03: Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
  Evidence: Nine targeted clean package tests and one CLI forwarding test passed with a short, canonical scratch path. The candidate changes no Go code, command flags or manifest rules.
- [x] AC-04: The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
  Evidence: Plugin metadata checks passed with both manifests at 0.54.3 after the 0.54.2 merge. The website built from the refreshed docs and 12 Chromium and Firefox tests passed, including the revised operations, workflow and orchestration guidance.
  Evidence: R-2 returned not met. The review record gives the failing case.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Update the closeout assertions in `tests/vh-adlc/clean-siblings.test.ts` and `tests/vh-adlc/check.test.ts` first. The earlier preview and apply commands and the unqualified retry-removal instruction should fail the new assertions. Exercise the guidance with disposable scratch that this session owns, an owned resource an open retry needs, and a resource another session owns. Check that closeout reports removal of the first, reports keeping the second, and leaves the third alone. Check the same ownership and dependency rules when a retry is dropped. |
| AC-02 | Review the linked authority, clean reference, clean skill, concepts, installation, CLI and workflow guide together. Check a general cleanup request with siblings, a session blocked on space alone, each explicitly requested engine flag, and a failed preview that is reported without an applied run. Verify that every applied case carries the preview's authorized cleanup flags. Run both Bun contract suites. |
| AC-03 | In the Bun cleanup suite retain the command and manifest compatibility checks. Run `go test ./internal/clean -run '^Test(CleanDryRunChangesNothing\|ComposeNeedsItsFlag\|ComposeDryRun\|ComposeRemovesAbandonedProject\|KindNeedsItsFlag\|KindDryRun\|KindDeletesOnlyAnEndedCluster\|PlanFiles\|SiblingsFlag)$' -count=1` and `go test ./cmd/vh-adlc -run '^TestCleanSiblingsFlag$' -count=1` with fixture files and fake engines. Compare the candidate diff to confirm the CLI and planner are untouched. |
| AC-04 | Run the manifest agreement and package version checks. Before merge, run a marketplace install or update from the exact candidate in disposable Codex and Claude profiles. In a separate website checkout point the documented docs input at the candidate and run the site's `bun run build` and relevant docs browser checks. After merge, verify the released plugin version and installed guidance from the product marketplace. Confirm the product docs-sync dispatch and website production deploy report the product merge SHA, then open the live cleanup and orchestration pages and check the new guidance. |

## Tasks

- [x] T1 `plugins/vh-adlc/references/{loop,clean,authority,orchestrate}.md`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `docs/{concepts,get-started,reference,user-guides}/`, `tests/vh-adlc/{clean-siblings,check}.test.ts`, `plugins/vh-adlc/{plugin.json,.claude-plugin/plugin.json}` - add and run the contract assertions before changing the guidance, then verify both Bun suites, the existing Go cleanup behavior, both plugin manifests and the candidate website as specified in the Test Plan (AC-01, AC-02, AC-03, AC-04)
  Evidence: The focused cleanup contract initially failed four assertions. Both Bun suites passed 103 tests after the follow-up, ten targeted Go tests passed, and the website build and twelve browser checks passed. Native marketplace installation and production publication remain delivery checks.

- [x] T2 `docs/reference/operations.md`, `tests/vh-adlc/clean-siblings.test.ts`, `plugins/vh-adlc/{plugin.json,.claude-plugin/plugin.json}` - verify the operations guide's engine-flag scope and the incremented package version against current main, then rebuild and check the published guidance in the website preview (AC-02, AC-04)
  Evidence: The engine-scope and package-version tests reproduced both failures before the edit. The corrected guidance and both 0.54.4 manifests passed 103 Bun tests against main at 5414b452. The updated website built and all 12 Chromium and Firefox documentation checks passed.

- [x] T3 `docs/reference/operations.md`, `plugins/vh-adlc/{references/clean.md,skills/vh-adlc-clean/SKILL.md}`, `tests/vh-adlc/clean-siblings.test.ts` - check space blockers on either filesystem and the terminal preview and stop condition (AC-02)
  Evidence: Both new assertions failed with the earlier guidance. After correcting the space-blocked wording and preserving the terminal preview, all 105 Bun checks passed. The refreshed site built and all 12 Chromium and Firefox documentation checks passed.

- [x] T4 `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `plugins/vh-adlc/references/clean.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/clean-siblings.test.ts` - verify that the skill hands off the full terminal preview and conditional apply procedure from the reference (AC-02)
  Evidence: The new skill assertion failed on the earlier guidance. The skill and reference now direct users to the same terminal preview and conditional apply. The related public engine-scope wording was aligned. All 105 Bun checks, 10 Go cleanup cases and 12 Chromium and Firefox documentation checks passed.

- [x] T5 `plugins/vh-adlc/references/{lifecycle,clean}.md`, `docs/reference/compatibility.md`, `tests/vh-adlc/clean-siblings.test.ts` - verify that generic intake and the compatibility guide preserve the same space-blocked and terminal-preview rules (AC-02)
  Evidence: Both added assertions failed before the change. The generic router and public compatibility guide now match the cleanup skill and reference. All 105 Bun checks passed and the site build passed 12 Chromium and Firefox documentation checks, including the rendered compatibility fallback.

- [x] T6 `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md`, `tests/vh-adlc/clean-siblings.test.ts` - verify malformed manifest errors stop cleanup and remain distinct from unsupported commands or flags (AC-02)
  Evidence: The new manifest-handling test failed on the previous skill. After the correction, all 106 Bun checks and the uncached Go cleanup result fixture passed.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-13 | R-1 | spec | `313021dbf9b55f422c5789634f67fbf0cd34bfff` | gpt-6.2-sol | procedural | 0 blocking, 6 should-fix, 0 nit |
| 2026-12-13 | R-1 | spec | `f8200c23cad15da8aa8e037e3541cb07b8ec0d05` | n/a | n/a | accepted by owner |
| 2026-12-14 | R-2 | implementation | `0be4837c65b920d51b0791748e0f24af76675c81` | gpt-6.2-sol | procedural | 2 met, 2 not met; 2 should-fix |
| 2026-12-15 | R-3 | implementation | `b17d17774d1dd1564099bf0f2e1db6354907c8c3` | gpt-6.2-sol | procedural | 3 met, 1 not met; 2 should-fix |
| 2026-12-15 | R-4 | implementation | `710bb674b1ab18394e036170d7ac55817b712d26` | gpt-6.2-sol | procedural | 3 met, 1 not met; 2 should-fix |
| 2026-12-15 | R-5 | implementation | `6277e14a13b8fa7fb8a3c712925323baa137513f` | gpt-6.2-sol | procedural | 3 met, 1 not met; 2 should-fix |
| 2026-12-15 | R-6 | implementation | `069272a08d5927eecbe612a40c846ff4e88ea2a8` | gpt-6.2-sol | procedural | Four criteria met. Two should-fix findings. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: covers, Scope, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: `docs/concepts/orchestration.md:188` still tells the orchestrator to run plain `vh-adlc clean` after the last merge. That command can remove matching files from other sessions even without flags (`internal/clean/clean.go:298` and `:341`). The AC-02 review list omits the guide, and `tests/vh-adlc/check.test.ts:936` and `:1153` pin the old wording.
PROPOSAL: Include the orchestration guide and its contract test in `covers` and AC-02 proof. Check that the guide and the plugin's orchestration reference both direct the orchestrator to clean up only its own unneeded resources after the last merge.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-02, Test Plan AC-02
EVIDENCE: `plugins/vh-adlc/references/clean.md:13` and `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:14` require a dry run with no failing finding before applying broader cleanup. The spec describes the preview but gives no pass condition for applying it. AC-02 could pass if the revised guidance tells an agent to proceed after a failed preview.
PROPOSAL: Require an authorized dry run with the same cleanup flags and no failing finding before applying. Add a failed-preview case whose pass condition is that the agent reports the finding and stops before applying.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: covers, Scope, Test Plan, Tasks
EVIDENCE: The planned edits change the plugin package. `tests/vh-adlc/check.test.ts:232` requires a version change when the package differs from `origin/main`, and `:175` requires both manifests to agree. Neither manifest is covered. The binary-lock script skips its version bump when the binary has not changed (`scripts/release/lock-binary.sh:29`), and the public guides publish through a separate website workflow (`.github/workflows/sync-website-docs.yml:3` and `:25`). The spec names neither delivery path, which `conventions/delivery.md:115` requires.
PROPOSAL: Include both plugin manifests and the matching version bump in the plan. Name the marketplace and website delivery paths and specify how to verify that each publishes the revised instructions.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: `plugins/vh-adlc/references/loop.md:215` tells the agent to keep whatever a retry reuses, including images and caches, then remove it when the retry is dropped. It gives that instruction without checking who created the resource or whether another session still needs it. The proposed AC-01 proof can pass after the `vh-adlc clean` step is removed while this separate removal instruction remains.
PROPOSAL: Apply the same ownership and dependency checks when a retry is dropped. Verify that closeout removes and reports disposable session-owned scratch, keeps resources needed by open work, and leaves another session's resources alone.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Acceptance Criteria AC-02 and AC-03, Test Plan AC-02
EVIDENCE: The draft says a cleanup request “permits `--siblings`.” The current skill directs the agent to add it to both the dry run and the applied run when the user asks for cleanup (`plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:19`). An implementation could treat the flag as optional on a general cleanup request and leave the manifest's eligible siblings behind.
PROPOSAL: State that a general cleanup request includes `--siblings` on both runs under the existing manifest rules. Check that case alongside a session blocked on space that received no cleanup request.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-03
EVIDENCE: `tests/vh-adlc/clean-siblings.test.ts:39` checks documentation strings. The listed Go selector omits `TestSiblingsFlag`, which observes preview and removal with and without the flag (`internal/clean/siblings_test.go:185`), and `TestCleanSiblingsFlag`, which checks CLI forwarding (`cmd/vh-adlc/clean_test.go:208`). It also omits the tests that observe applied Compose and kind cleanup (`internal/clean/compose_test.go:109` and `internal/clean/kind_test.go:128`). The listed checks could pass if the explicit apply paths stopped working.
PROPOSAL: Add the existing CLI forwarding, sibling selection and positive Compose and kind apply tests to the AC-03 proof. Keep the existing dry-run and flag-omission checks.

### R-2

CRITERION: AC-01 At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
VERDICT: met
EVIDENCE: `bun test ./tests/vh-adlc/clean-siblings.test.ts ./tests/vh-adlc/check.test.ts --timeout 60000` passed all 103 tests at `0be4837c` against its merged base. The closeout assertions failed on the earlier guidance, and the retry assertion failed when I removed its ownership and dependency checks from a scratch copy. I followed the candidate guidance in three manual scratch scenarios covering session closeout, orchestration closeout and a dropped retry. Each report named the discarded file and the file kept for open work. Checksums confirmed that files needed by open work and files representing another session's resources stayed intact. The scenarios used disposable files and no repository-wide cleanup command.

CRITERION: AC-02 The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
VERDICT: not met
EVIDENCE: Both Bun contract files passed at `0be4837c`. The clean reference, skill and authority table agree on `--siblings` for a general request, plain cleanup for a space blocker alone, and explicit authorization for each engine flag. The operations guide at `docs/reference/operations.md:345` asks users to name the specific Compose projects or kind clusters to remove. The candidate CLI returned `usage` when given a target name with either flag. Both flags act on all eligible manifest matches for their engine. The contract test at `tests/vh-adlc/clean-siblings.test.ts:95` checks the failed-preview instruction and misses the conflicting authorization guidance.

CRITERION: AC-03 Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
VERDICT: met
EVIDENCE: At `0be4837c`, all nine selected `go test ./internal/clean` tests and `go test ./cmd/vh-adlc -run '^TestCleanSiblingsFlag$' -count=1 -v` passed uncached. They exercised dry-run immutability, sibling selection and removal with and without `--siblings`, CLI forwarding, and Compose and kind preview and apply behavior using fixture files and fake engines. The diff from the merged base contains no Go or cleanup manifest changes.

CRITERION: AC-04 The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
VERDICT: not met
EVIDENCE: Both manifests at `0be4837c` agree on `0.54.3`, up from `0.54.2` at its merged base. The package-version test failed when rerun with the same candidate against upstream `main` at `5414b452`, which already carries `0.54.3` with different plugin contents. Fresh Codex and Claude marketplace installs from the exact candidate matched its manifests and cleanup guidance byte for byte. `bun run build` in website checkout `cf4492ec` rendered the revised operations, workflows and orchestration pages. The targeted rendering assertions passed in Chromium and Firefox. Firefox required process-local sandbox overrides, and its installation-page scroll assertion failed on both the candidate and the earlier docs. The candidate had yet to merge, so production publication remained unverified.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/session-owned-cleanup.md:7`, `docs/reference/operations.md:338`
EVIDENCE: The candidate changes the operations guide's cleanup instructions and adds a contract check for them. The guide is absent from `covers`. A later change to that page alone can leave this review marked fresh because `internal/fresh/fresh.go:265` filters changes through `covers`.
PROPOSAL: Include `docs/reference/operations.md` in the feature's covered paths.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/session-owned-cleanup.md`, Test Plan AC-04, `.github/workflows/sync-website-docs.yml:29`
EVIDENCE: The post-merge check calls for the product merge SHA. The dispatch passes no product SHA, and the website workflow at `cf4492ec` checks out product `main` when its job starts. If another merge lands first, the website can verify and deploy that later revision, leaving the requested exact-merge check without evidence. [Website workflow at cf4492ec](https://github.com/vhco-pro/vh-adlc-site/blob/cf4492ec8ba86cd7faa5d068cf4a5fa94cd64fb2/.github/workflows/docs-site.yml#L32-L45)
PROPOSAL: Pass the triggering product SHA to the website workflow and use it for the docs checkout on product-triggered runs.

### R-3

CRITERION: AC-01 At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
VERDICT: met
EVIDENCE: Both Bun closeout checks passed at `b17d1777` and failed when I substituted the guidance from `5414b452` in scratch. I followed the candidate guidance for session closeout, orchestration closeout and a dropped retry using disposable files. Each report named the removed file and the file kept for open work. SHA-256 checks confirmed that the open-work file and the other session's file stayed intact. The walkthroughs used no repository-wide cleanup command.

CRITERION: AC-02 The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
VERDICT: not met
EVIDENCE: Both Bun contract files passed all 103 tests at `b17d1777`. The new operations check failed against the earlier wording and passed with the candidate's engine-wide authorization. A Chromium check found that the rendered operations guide still limits automatic cleanup to a full `/tmp` (`docs/reference/operations.md:344`), while the workflows guide and clean reference allow plain cleanup whenever the session is blocked on space. The skill description repeats the `/tmp` restriction. A configured project temp root can be on another filesystem (`docs/reference/cli.md:81-90`). The `pid-namespace` fallback also gives the apply command without asking the user to preview it in their terminal (`plugins/vh-adlc/references/clean.md:79-83`).

CRITERION: AC-03 Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
VERDICT: met
EVIDENCE: At `b17d1777`, all nine selected `internal/clean` tests and `cmd/vh-adlc`'s `TestCleanSiblingsFlag` passed with `-count=1`. The fixtures exercised dry-run immutability, sibling selection and removal with and without `--siblings`, CLI flag forwarding, and Compose and kind preview and apply using fake engines. The diff against `5414b452` changes neither the CLI nor the planner.

CRITERION: AC-04 The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
VERDICT: met
EVIDENCE: Both manifests at `b17d1777` carry `0.54.4`, up from `0.54.3` at `5414b452`. The package-version check passed for the candidate and failed for `0be4837c` against that same base. Disposable Codex and Claude marketplace installs matched the candidate manifests and guidance byte for byte. `bun run build` at website commit `cf4492ec` used the candidate docs. Six targeted rendering checks passed in each of Chromium and Firefox. Firefox required process-local sandbox overrides, and its installation-page scroll check failed on both the candidate and `0be4837c`. Production publication remains a post-merge check.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/session-owned-cleanup.md:7`, `docs/reference/operations.md:338`
EVIDENCE: The operations guide carries the revised cleanup authorization and is absent from `covers`. After I edited only that page in a scratch copy of `b17d1777`, `vh-adlc fresh` still reported a clean feature tree with no changed paths.
PROPOSAL: Add `docs/reference/operations.md` to `covers`.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-04, `.github/workflows/sync-website-docs.yml:29`, website `.github/workflows/docs-site.yml:32-45` at `cf4492ec`
EVIDENCE: The delivery check requires the product merge SHA. The dispatch sends no product SHA, and the website job checks out product `main` when it starts. If another merge lands first, the job can build and record the later revision.
PROPOSAL: Pass the triggering product SHA in the dispatch and check out that SHA for product-triggered website builds.

### R-4

CRITERION: AC-01 At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
VERDICT: met
EVIDENCE: Both Bun closeout checks passed at `710bb674` and failed against the guidance before `fedc078f`. I walked through session closeout, workstream closeout and a dropped retry using disposable files. Each walkthrough reported removing the session's disposable file and keeping the file needed by open work. Both retained files matched their original hashes. The walkthroughs used scratch files.

CRITERION: AC-02 The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
VERDICT: not met
EVIDENCE: All 105 Bun checks passed at `710bb674`. The two new checks failed against `b17d1777`. The ordinary request, space-only and individual engine-flag cases agreed across the guides. When the preview returns `pid-namespace`, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:24` still tells the agent to give one line and stop. `plugins/vh-adlc/references/clean.md:79` tells the agent to hand over a terminal preview and conditional apply procedure. The passing fallback test reads only the reference, so it misses the disagreement.

CRITERION: AC-03 Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
VERDICT: met
EVIDENCE: At `710bb674`, the nine named `internal/clean` tests and `TestCleanSiblingsFlag` in `cmd/vh-adlc` passed with `-count=1`. The tests checked the dry-run state, sibling selection and flag-gated engine changes using fixture files and fake engines. The feature commits left the CLI and cleanup planner unchanged.

CRITERION: AC-04 The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
VERDICT: met
EVIDENCE: Both manifests at `710bb674` carry `0.54.4`, up from `0.54.3` at the merged main commit `5414b452`. The manifest checks passed and disposable Codex and Claude marketplace installs matched the candidate manifests and guidance byte for byte. Website commit `cf4492ec` built with the candidate docs. Six checks passed in each of Chromium and Firefox, including assertions on the rendered operations, workflows and orchestration pages. Firefox required process-local sandbox overrides after its sandbox initialization failed. Production publication remains a post-merge check.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/session-owned-cleanup.md:7`, `covers`
EVIDENCE: The feature changes the cleanup guidance in `docs/reference/operations.md`, but `covers` omits that file. With only that guide modified in a disposable copy of `710bb674`, `vh-adlc fresh` returned `feature_tree.clean: true` and an empty path list.
PROPOSAL: Add `docs/reference/operations.md` to `covers` so changes to that guidance count in feature freshness and cleanliness checks.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 Test Plan row, post-merge delivery check
EVIDENCE: The check asks for the product merge SHA. `.github/workflows/sync-website-docs.yml:29` dispatches the website workflow without that SHA. The website workflow at `cf4492ec` checks out product `main` when the job starts, so an intervening merge can cause it to verify and deploy a later commit.
PROPOSAL: Pass the triggering product SHA in the dispatch and use it for the website's source checkout.

### R-5

CRITERION: AC-01 At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
VERDICT: met
EVIDENCE: Both Bun closeout checks passed at `6277e14a` and failed against the pre-change guidance from `fedc078f^`. I followed the candidate guidance for session closeout, orchestration closeout and a dropped retry using disposable files. Each walkthrough removed only the session's disposable file and reported what it kept for open work. SHA-256 checks confirmed the two retained files stayed intact in each case.

CRITERION: AC-02 The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
VERDICT: not met
EVIDENCE: All 105 Bun checks passed at `6277e14a`. The skill, clean reference and rendered compatibility guide now agree on the `pid-namespace` terminal preview and conditional apply. A scratch variant of `TestResults` confirmed that a malformed `siblings` rule in the default-branch manifest returns `manifest-invalid` with `--dry-run --siblings`. For that refusal, `plugins/vh-adlc/skills/vh-adlc-clean/SKILL.md:20-22` directs the agent to give installation instructions. `plugins/vh-adlc/references/clean.md:45` and `docs/reference/operations.md:347` direct the agent to report the failed preview and stop. Reinstalling leaves the invalid manifest in place. The Bun checks miss this disagreement.

CRITERION: AC-03 Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
VERDICT: met
EVIDENCE: At `6277e14a`, the nine named `internal/clean` tests and `cmd/vh-adlc`'s `TestCleanSiblingsFlag` passed with `-count=1`. They exercised dry-run immutability, sibling selection and removal, CLI flag forwarding, and Compose and kind preview and apply using fixtures and fake engines. The diff from `5414b452` showed no changes to the CLI, planner or manifest rules.

CRITERION: AC-04 The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
VERDICT: met
EVIDENCE: Both manifests at `6277e14a` carry `0.54.4`, up from `0.54.3` on product `main` at `5414b452`. The Bun version checks passed against that base. Disposable Codex and Claude marketplace installs matched the candidate manifests and guidance byte for byte. Website commit `cf4492ec` built with the candidate docs. The operations, workflows, orchestration and compatibility rendering checks passed in Chromium and Firefox. Firefox required process-local sandbox overrides, and its installation-page scroll check failed in the combined run and passed in isolation. Production publication remains a post-merge check.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/session-owned-cleanup.md:7`, `covers`
EVIDENCE: The feature changes `docs/reference/operations.md`, `docs/reference/compatibility.md` and `plugins/vh-adlc/references/lifecycle.md`, and `covers` omits all three. With only those files modified in a disposable copy of `6277e14a`, `vh-adlc fresh` reported `feature_tree.clean: true` and an empty path list.
PROPOSAL: Add the three guidance files to `covers` so changes to them count in freshness and cleanliness checks.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 Test Plan row, `.github/workflows/sync-website-docs.yml:29`, website `.github/workflows/docs-site.yml:32-45` at `cf4492ec`
EVIDENCE: The post-merge check requires the product merge SHA. The dispatch sends no product SHA, and the website workflow checks out product `main` when its verify job starts. An intervening merge can cause it to verify and deploy a later revision.
PROPOSAL: Pass the triggering product SHA in the dispatch and use it for the website's source checkout.

### R-6

CRITERION: AC-01 At closeout, including after the last orchestration merge, the guidance tells the agent to remove and report only disposable resources this session created, report what it kept for open work, and leave resources from other sessions alone. The ownership and dependency checks also apply when a retry is dropped. Closeout never invokes the repository-wide cleanup command.
VERDICT: met
EVIDENCE: Both Bun closeout checks passed at `069272a0` and failed against the earlier guidance from `fedc078f^`. I followed the revised guidance with disposable files for session closeout, workstream closeout and a dropped retry. Each walkthrough removed and reported only the session's disposable file and reported the file kept for open work. SHA-256 checks confirmed that both retained files stayed intact in all three cases.

CRITERION: AC-02 The cleanup references, skill and public guides agree on when to preview and apply broader cleanup, which flags each authorization allows, and how to stop after a failed preview.
VERDICT: met
EVIDENCE: Both Bun contract suites passed all 106 tests at `069272a0`. The new assertion failed against the skill from `6277e14a`. I traced a general cleanup request, a space blocker alone, each engine flag, and the terminal fallback through the guides. They require a successful preview with the same authorized flags before applying. A scratch Go fixture returned exit 1 and `manifest-invalid` for a malformed `siblings` rule, with no file changes. The revised skill and reference both direct the agent to report the finding and stop. An older binary returned exit 2 and `usage` for the unsupported flag. I stopped the broader Bun run after unrelated suites hit host process restrictions, two of which I reproduced at `5414b452`.

CRITERION: AC-03 Users who request broader cleanup get the existing command and dry-run behavior, including sibling selection and flag-gated Compose and kind cleanup.
VERDICT: met
EVIDENCE: At `069272a0`, all nine `internal/clean` tests named in the Test Plan and `TestCleanSiblingsFlag` in `cmd/vh-adlc` passed with `-count=1`. They exercised dry-run immutability, sibling selection and CLI flag forwarding, and Compose and kind preview and apply using disposable files and fake engines. The diff from `5414b452` showed no changes to the CLI, planner or manifest rules.

CRITERION: AC-04 The Codex and Claude manifests carry the same incremented plugin version, and the website build renders the revised public cleanup and orchestration guidance.
VERDICT: met
EVIDENCE: At `069272a0`, both manifests carry `0.54.4`, up from `0.54.3` at `5414b452`. The metadata and version tests passed. Disposable Codex and Claude marketplace installs matched the candidate manifests and guidance byte for byte. Website commit `cf4492ec` built with the candidate docs. Twelve checks passed in each of Chromium and Firefox, including assertions on seven revised pages. Firefox required process-local sandbox overrides after its content processes crashed. Product marketplace publication and the production deploy remain post-merge checks.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `covers` in `docs/specs/session-owned-cleanup.md:7`
EVIDENCE: The feature changes `docs/reference/operations.md`, `docs/reference/compatibility.md` and `plugins/vh-adlc/references/lifecycle.md`. With only those three files modified in a disposable copy of `069272a0`, `vh-adlc fresh` reported `feature_tree.clean: true` and an empty path list. A control edit to the covered clean reference made the same check report a dirty feature tree.
PROPOSAL: Add the three guidance files to `covers` so changes to them count in freshness and cleanliness checks.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 Test Plan row, `.github/workflows/sync-website-docs.yml:29`, website `.github/workflows/docs-site.yml:32` at `cf4492ec`
EVIDENCE: The Test Plan calls for verifying the product merge SHA. The dispatch passes no product SHA, and the website workflow checks out product `main` when its verify job starts. If another product merge lands before that checkout, the workflow can build and deploy the later revision.
PROPOSAL: Pass the triggering product SHA in the dispatch and use it for the website's docs checkout.

## Sources

- [#317 tracks the shared end-of-session instructions](https://github.com/michielvha/vh-adlc/issues/317).
- [#305 records the owner's decision on cleanup scope](https://github.com/michielvha/vh-adlc/issues/305).
