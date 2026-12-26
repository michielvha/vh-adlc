# Maintenance: Make the orchestrator's workers visible and verify their checkout

## Definition

- Outcome: on December 18 the owner explicitly authorized a local clarification so orchestrators in other workstreams use actual independent host worker sessions, grouped where the host permits, and verify recorded worker identity and checkout before mutations. The Goal continues coordination in the same orchestrator session. The broader #224 full status alias and message format remain separately drafted and unaccepted.
- Preserved contract: `references/orchestrate.md` already requires separate sub-sessions, their own worktrees, verified briefs, ledger handoffs, admission and capacity gates, and existing ready-message and close-out rules. The clarification makes the native session and checkout requirements explicit. It changes neither permission grants nor capacity, ownership transfer, status format, scratch placement or delivery policy. Where the host lacks visibility or grouping, existing independent worker behavior and reporting continue. No new launcher, parser, runtime mechanism or host-specific dependency is introduced.
- Task base: `64c143b6a9e701ec51312c69cc52fc6e5e98117e`, observed on public `main` and in the isolated worktree `fix/orchestrator-visible-workers` on December 18. The earlier measured main `6bbfd992` differs only in `docs/research/sources.md`; the orchestration skill/reference were unchanged.
- Affected paths: `plugins/vh-adlc/references/orchestrate.md`, `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md`, `docs/concepts/orchestration.md`, `tests/vh-adlc/check.test.ts`, the version field in `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`, and this local maintenance record.
- Verification inputs: the four existing orchestration sentence-source documents, owner-ask links spec and test, the orchestration reference, skill, authority/loop references, public guide, repository `AGENTS.md`, `plugins/vh-adlc/knowledge.md`, and the repository's Bun checker. Conventions resolve to `vhco-pro/docs@bde4301e1da4e73f3fb564a1323dcaa6310819f0`.
- Proposed change: three required paragraphs in the Decision boundary and The brief sections, a matching orchestrate-skill entry instruction and public-guide paragraph. Reuse the checker's existing section and required-sentence logic, with positive and removal/relocation controls for all five paragraphs. Set the version in both plugin manifests to 0.57.11, because the plugin's guidance changes; no other manifest content changes.
- Required checks: `bun test tests/vh-adlc/check.test.ts --test-name-pattern 'visible orchestration workers|workstream orchestration (reference|authority)|coordination operations|session hygiene follow-up after R-2'` and `bun test tests/vh-adlc/loop/owner-asks.test.ts`; compare the reduced-scope checker against unchanged main and candidate guidance. Read the native host worker list and ledger plus the assigned Git checkout root for observed visibility/identity evidence. Review the exact local source commit independently before publication.

## Evidence

- On public main with only the new checker overlaid in a disposable archive, the positive check failed and reported all five missing requirements: coordinator-role, native-worker, worker-checkout, worker-entry, worker-guide. The removal/relocation control also failed on the absent baseline text. This demonstrates the checker detects the missing guidance.
- With the new guidance, the scoped checker passed both tests. The removal and wrong-section relocation of each required paragraph independently returned its missing-rule ID (ten negative controls). Existing orchestration sentence, authority, coordination and session-hygiene checks passed in the same focused run, and the 14 owner-asks checks passed. These checks cover instructions and their placement, not a model's compliance with the newly authored guidance on an installed plugin.
- Native worker evidence, December 18 (read-only host `list_threads` and #179 ledger): the `vh-adlc workstream #179` native sidebar section contained the active #143 worker `01a287c0-d975-70c1-aa4f-e32772d083d8`. The host returned its working directory `/Users/michielvh/.codex/worktrees/0c1a/investigate-orchestration-queue`, the same path the ledger records for that ID. A read-only `git -C <that path> rev-parse --show-toplevel` returned the same directory; the current branch readback was `feat/audit-ledger-markdown-143`. The ledger states the host-provided initial base was verified before the first local repair. This is observed native membership and checkout agreement; no action was taken in that worker's checkout.
- The same native section contained active #224 worker `01a287b7-6181-7140-872e-3cd0820a186a`. The host's recent-thread `cwd` remained `/Users/michielvh/code` even after the host attachment operation returned `attached` for this worker's separate isolated checkouts. The #224 worker's command in the intended correction checkout returned `/Users/michielvh/.codex/worktrees/vh-orchestration-visible-workers/vh-adlc` from `git rev-parse --show-toplevel` and verified its exact base before editing. The ledger snapshot still listed #224 as preparing the isolated draft, so the sole ledger writer needs the final branch and path handoff. This discrepancy is why a visible chat or attachment alone cannot establish the actual worker checkout.
- #224 status-only draft is independently stored at local `e9f2497498c39286ca2c8be45bb24b8c53807661`, parent `64c143b6`; its audit fixture remains separate, SHA-256 `1a8a95b18a6a7b903958ecbe88f26ce2da861389f247746fb54fd189ad1e8f4f`. No installed-cache change, native worker mutation outside the isolated checkouts, forge write, full checker run or candidate-plugin live trial was requested or performed.

## Reviews

### R-1

Target: `bff6707569e95ef459699b1a847131d5d046390d`
Model: `unknown` (reported)
Isolation: independent read-only review reported by the orchestrator; enforcement unknown.

```text
MODEL: unknown

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: The brief, Status pass, Suspending, and the public orchestration guide
EVIDENCE: `plugins/vh-adlc/references/orchestrate.md:120` forbids sending or resending a ready message before checkout verification. Lines 152 and 198 still direct the orchestrator to send the message after establishing the session identity, without the checkout condition. The public guide repeats this sequence at lines 113–114 and 153–156. All 47 focused tests pass despite these conflicting instructions.
PROPOSAL: Make the initial and repeated ready-message procedures explicitly conditional on the checkout verification rule. Update the corresponding guidance and checks while preserving existing handover authority.
```

Review evidence supplied verbatim by the orchestrator:

> Review evidence: independent archive of exact bff67075 ran 33 checker tests / 244 assertions and 14 owner-asks / 43 assertions, all passing; baseline overlay failed on all five missing IDs as expected. Actual native #143 and #224 membership and CWD compared. A new live #145 admission trial has also returned its exact read-only checkout report and is waiting for my verified ready message.

Disposition: F-01 applied. The existing send and resend procedures now require the same verified worker identity and checkout-root report as The brief. The public sequence diagram and prose reflect the condition. The recorded handover authority, worker read-only behavior, and uncertain-start resolution are preserved. The amendment is confined to S-77 and S-86, the corresponding public guide and checks, leaving the reviewed historical feature document intact. The #145 trial evidence is an orchestrator-reported pre-ready observation; it is not a trial of the corrected plugin or an action taken by this worker.

### Required sentences

The owner-authorized F-01 correction supersedes the earlier session-hygiene wording of S-77 and S-86. The checker reads these two amendments after the historical source.

**Status pass** (`## Status pass`):

- S-86: Each status pass finds every started fresh session whose ledger entry does not record its ready message as delivered, checks that the entry still names that session's host ID and verifies the worker's read-only checkout-root report against the intended worktree as The brief requires, and only then resends the ready message to that ID; an unknown or mismatched identity or checkout keeps the worker read-only for reconciliation.

**Suspending** (`## Suspending`):

- S-77: The orchestrator records each handoff, and its file path where there is one, in the workstream ledger; once the blocker clears and the host shows the suspended session archived, it starts one fresh session from the handoff, in the same worktree, through admission, then records that session's host ID and the handover to it in the same entry, verifies the fresh session's read-only checkout-root report and session identity against the entry's intended worktree and host ID as The brief requires, and only then messages that session that its entry is ready, naming its host ID, and records the message's delivery there; an unknown or mismatched identity or checkout keeps the session read-only for reconciliation, and when the start's result is unknown it lists the host's sessions and settles that entry before it starts or names any other session.

### F-01 verification

- Exact reviewed `bff67075` with the amended checker and sentence source only, in a disposable archive: the new readiness test failed for S-86 and S-77, and the guide test failed for both missing initial and repeated verification conditions.
- With both reference sentences, the public guide status bullet, conditional sequence diagram and accompanying prose corrected, the focused checker passed 34 tests / 258 assertions and owner-asks passed 14 tests / 43 assertions (Bun 1.4.5). The new controls restore each historical unconditional sentence and reject it, weaken the guide's initial and resend conditions, and remove checkout verification from the diagram. Existing authority, close-out, lifecycle, owner-ask and capacity-related rule checks still pass.
- This check establishes the written rules and regression guard. The independent review of the new source commit and a candidate-plugin live trial remain distinct evidence.

### Follow-up review handoff

Review the exact correction commit carrying F-01, this record and the matching reference/checker/guide. Verify each ready-message path only sends after the same identity and checkout-root evidence is verified, including the first start, resumed worker and retry. Confirm failed identity/checkout reads keep the worker read-only and unknown start reconciliation, capacity, handover/owner authority and entry/archive checks remain intact. The previous finding and record remain verbatim. Independent review of the correction remains pending.

### R-2

Independent focused maintenance review of `b8b98b0c567f5cccfab2b393b7612a986913669a`, in a separate read-only context.

MODEL: unknown

NO FINDINGS

The reviewer independently exported exact `b8b98b0c`, observed 34 focused checker tests and 14 owner-asks tests passing (301 assertions total), and confirmed that the same amended checker failed on `bff67075` for both missing readiness conditions. `git diff --check` across the full task range passed. The review confirmed that identity and checkout verification precede initial and repeated readiness, with capacity, handover authority, archive checks and uncertain-start reconciliation retained. The source and worktree remained unchanged by review.

### Live workstream admission trial

Workstream [#179](https://github.com/michielvha/vh-adlc/issues/179) used the clarified procedure while the local candidate remained unpublished. The host created worker `01a287cb-8a11-7fc0-8142-2eecabe0c526` for issue #145. The worker's first turn reported its native identity, actual Git root `/Users/michielvh/.codex/worktrees/e1ec/investigate-orchestration-queue`, clean state, and exact public base `64c143b6a9e701ec51312c69cc52fc6e5e98117e`, then ended read-only waiting for readiness. The orchestrator checked the native sidebar group, verified the Git root and head independently, and recorded the matching issue and native session in the durable ledger before resuming the worker. After capacity was available, the orchestrator re-read the binding and repeated the local checkout check, then sent the ready message to that exact ID. Native readback showed the worker active and acknowledging the verified admission. The installed plugin remained 0.56.0, so this demonstrates the candidate procedure in the existing live workstream rather than an installed candidate release.

### R-3

Target: `3cc7f7b988668bb43b2aad05ea356b4c7490e3a5`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)

The wording is unchanged. Only trailing spaces at line ends were removed, so that `git diff --check` passes.

```text
FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/check.test.ts:725`
EVIDENCE: Main's history-completeness test omits the newly superseded S-77 and S-86. In a disposable archive, I prevented the checker from retaining those two historical entries and appended both obsolete instructions under an unrelated heading. All 52 selected tests still passed. The two dynamically generated regression tests disappeared along with their inputs.
PROPOSAL: Explicitly require both historical sentences in the history-completeness test and verify that the combined checker rejects them outside their original sections.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `docs/internal/maintenance/orchestration-visible-workers.md:8`
EVIDENCE: Commit `f880eca7` adds changes to both plugin manifests, which the Definition omits from its affected paths. Both manifests correctly advance from main's 0.57.3 to 0.57.4, with all other manifest content preserved.
PROPOSAL: Record both manifests and the required package version adjustment in the maintenance scope.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: `docs/internal/maintenance/orchestration-visible-workers.md:11`
EVIDENCE: The Definition requires observed native worker membership, ledger identity and checkout-root evidence. This review context exposes no native worker-list tool, and the dispatch prohibits accessing other checkouts. The historical observations in the record could therefore not be independently verified.
PROPOSAL: Supply the retained native observations and checkout readbacks for independent verification.
```

Disposition:

- F-01 applied. The history-completeness test now requires the former S-77 and S-86. Two further tests take each former sentence from `docs/specs/orchestration-session-hygiene.md`, append it to the real reference under another heading and require the checker to reject it. With a checker changed to drop those two history entries, the earlier tests all passed (35 tests) and the new version failed three tests. With a checker changed to search only each sentence's original section, both new tests failed.
- F-02 applied. The Definition names both manifests and the version change, now 0.57.11.
- F-03 applied. The original readbacks were found and are retained below.

### Retained admission readback

These values come from the original Codex session logs of the December 18 admission of the #145 worker. The home directory is shortened to `~`. Rows for other workers and all conversation text are left out. The logs stay on the owner's computer:

- Orchestrator log: `rollout-2026-12-12T19-08-14-01a26b70-f5f8-7871-95a4-1318acc27cdc.jsonl`, SHA-256 `c736871e12b6fe571d2de60a393c010efff66df28be2d7d0117537d4ac237f3f`.
- Worker log: `rollout-2026-12-18T07-16-33-01a287cb-8a11-7fc0-8142-2eecabe0c526.jsonl`, SHA-256 `97cc4fe1b467ee9cdc1fcd525a0b6046532c399ae802764792a6e2f7bcaef3b1`.

In the table, "worker ID" is `01a287cb-8a11-7fc0-8142-2eecabe0c526`, "checkout" is `~/.codex/worktrees/e1ec/investigate-orchestration-queue` and "base" is `64c143b6a9e701ec51312c69cc52fc6e5e98117e`.

| Time (UTC) | Log and line | Observation |
| --- | --- | --- |
| 06:16:33.141 | Worker, 1 | Session metadata: worker ID, checkout as working directory, base as commit |
| 06:16:36.992 | Orchestrator, 30887 | Host worker list: worker ID, `active`, checkout, host `local` |
| 06:16:37.654 | Worker, 22 | Worker's own `pwd` and `git rev-parse --show-toplevel`: checkout, both times; `HEAD`: base |
| 06:16:42.308 | Orchestrator, 30893 | Orchestrator's own Git read: checkout root, base, detached `HEAD`, no changed files |
| 06:16:43.897 | Worker, 34 | `CODEX_THREAD_ID` in the worker's environment: worker ID |
| 06:17:27.788 | Orchestrator, 30940 | Host worker list: worker ID, `idle`, checkout. Sidebar section `vh-adlc workstream #179` contains the worker ID |
| 06:21:30.645 | Orchestrator, 31049 | Repeated before readiness. Host worker list: worker ID, `idle`, checkout. Git read: checkout root and base |
| 06:21:37.830 | Orchestrator, 31057 | Issue #179 ledger row: checkout, detached at `64c143b6`, worker ID, waiting for the ready message |
| 06:21:44.004 | Orchestrator, 31059 | Ready message sent to the worker ID |

The checkout no longer exists at that path, so the readback cannot be repeated live. The session logs are the evidence.

### R-4

Target: `20a3aa237442c45556a2a8d1d64d8882ee9b60da`
Model: `gpt-6.2-sol` (from Codex's session log; the reply reported `unknown`)
Isolation: procedural (private clone without a remote)

```text
NO FINDINGS
```

The reviewer confirmed that all three R-3 findings are resolved. It watched the new history tests fail against both defects in disposable copies, and the retained readback matched a fresh extraction from the original logs. The required checks passed (56 checker tests with 284 assertions, 14 owner-asks tests with 43 assertions). An earlier attempt at the same commit ended without running any check or reaching a verdict, so it does not count as a review.

## State

R-4 returned no findings at `20a3aa23`. The later commit only adds R-4 and this state. The branch is published as pull request [#386](https://github.com/michielvha/vh-adlc/pull/386). The full suite runs in its CI, and merging needs separate authorization.
