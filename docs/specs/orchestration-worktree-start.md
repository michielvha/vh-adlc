---
status: complete
status_description: "Built on feat/orchestration-worktree-start; Codex implementation review R-12 met both criteria at c449bcb0. Linux CI on the PR is still due."
issue: https://github.com/michielvha/vh-adlc/issues/239
branch: feat/orchestration-worktree-start
goal: "The orchestration reference tells every orchestrator to start each sub-session in its own worktree and to report a sub-session waiting on a permission prompt to the owner."
covers:
  - docs/specs/workstream-orchestration.md
  - docs/specs/orchestration-archive-rules.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .agents/plugins/marketplace.json
  - docs/get-started/installation.md
  - .claude-plugin/marketplace.json
---

# Plan: Sub-sessions start in their worktree

This feature adds the worktree rules of [#239](https://github.com/michielvha/vh-adlc/issues/239) to the
orchestration reference. It adds required sentences to those of
[workstream orchestration](workstream-orchestration.md) and
[orchestration archive rules](orchestration-archive-rules.md), and replaces none.

## Context

### Owner summary

On 2026-11-29 a sub-session hung for hours on an `EnterWorktree` permission prompt that Remote Control
never showed. This feature adds five rules to the orchestration reference:

- The orchestrator starts every sub-session in its own worktree. The rule names no command, so how to launch
  it and whether Remote Control is on stay the orchestrator's choice.
- Sub-sessions never call `EnterWorktree` or `ExitWorktree`.
- Moving the assigned work to another worktree takes a fresh session; a new branch in the same one does
  not. The issue's text says "new branch", and the owner chose this reading. Stale sessions are still
  replaced under the upgrade rules.
- Auxiliary worktrees use `git worktree add`, only where a rule already allows them.
- The status pass reports a sub-session waiting on a permission prompt to the owner, who decides about any
  restart. The orchestrator never answers the prompt.

The owner narrowed the feature after R-2,
[again](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7264438425) after R-6, and
[again](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7278849458) after R-9. The restart
procedure, the check before a session's first write, the close-out rule, session-ID matching, the live
scenario and the launch mechanics are gone (D-01 to D-03, D-07 to D-10, D-13). The last answer also moves the
ignored-files sentence the owner had
[kept](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7264703212) after R-7 to
[#245](https://github.com/michielvha/vh-adlc/issues/245) (D-12). Until that issue is settled, git-ignored
files in a host-created worktree can be lost to the host's cleanup, as they can today.

There is no new permission, script, watcher or settings change. Both manifests move to the next minor
above main's; main is at 0.43.0, so the candidate is 0.44.0. The rule-text test, the
version comparison and the installs through the Codex and Claude catalogs passed on macOS; Linux CI has not
run.
Starting a session and reporting a prompt are not proven in a real run: the first launch on this release
shows the start, and the first session that waits on a prompt shows the report. Acceptance authorises building this on its feature branch. Merging and releasing stay
separate.

### Background

Harm: a hidden prompt stops a sub-session until someone notices, and it doesn't heal. It happened once,
for hours. The simplest alternative is to change nothing and let the owner notice, which is how those
hours were lost. Rule text that keeps sessions from reaching that prompt, and makes the status pass look,
adds no machinery.

At `886a6915`:

- S-15 gives a new work item a fresh worktree from an up-to-date default branch, and S-43 says where it
  comes from (`plugins/vh-adlc/references/orchestrate.md:95-97`). Neither says the session starts in it.
- Claude Code's docs say its sweep of background-session worktrees doesn't count git-ignored files.
  S-43 already allows those worktrees, so this feature doesn't introduce that loss.
- The status pass lists each sub-session's state, and the reference names no check for a permission
  prompt (`plugins/vh-adlc/references/orchestrate.md`, Status pass).
- A session in a linked worktree gets `continue` from `isolation()`
  (`plugins/vh-adlc/scripts/loop/claim.ts`).
- Outside named roles, sessions never create a worktree (`plugins/vh-adlc/references/authority.md:93`).
- The incident record shows the stuck session's `waitingFor: permission prompt` in `claude agents --json`
  ([record](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278)).
- Required sentences are read from two documents (`tests/vh-adlc/check.test.ts`, `requiredSentences`).

## Scope

In scope: the sentences under Design, in `references/orchestrate.md`; the test that reads them; the
version.

Out of scope: stopping or resuming a session, archiving, S-15, S-23, `references/authority.md`, `loop.md`,
skills, scripts, a watcher and the `implement_worktree` setting. The incident table keeps its sixteen rows,
which a test fixes.

Not handled: telling a hidden prompt from one the owner can see, because the host reports the same state;
the status pass reports both (R-1 F-01).
Not handled: a live run of the start and the report, because the owner dropped that proof (R-6 F-07,
R-6 F-08).
Not handled: checking a started session's commit, path or identity beyond S-15, because the owner dropped
that rule (R-6 F-01, R-6 F-05, R-6 F-06).
Not handled: git-ignored files lost when the host cleans up a worktree it created, because the owner moved
that to #245 (R-7 F-02).
Not handled: the launch command, its arguments and the launch record, because the owner dropped them
(R-9 F-01, R-9 F-04, R-9 F-05, R-9 F-06).
Not handled: a trial install in Antigravity or VS Code Local, because both load the same `plugins/vh-adlc`
tree the catalogs deliver (R-3 F-10).
Not handled: a required sentence hidden in an HTML comment, because the existing check has that gap for
every sentence (R-3 F-09).

## Design

### Required sentences

Each is stated exactly in the reference, under the section its heading names. All IDs are new.

**The brief** (`## The brief`):

- S-60: Start every sub-session in its own worktree, so it works there from its first turn.
- S-61: A sub-session never uses `EnterWorktree` or `ExitWorktree`; one that started in its worktree is already isolated, and if an operation still answers `enter-host-worktree` it stops and reports to the orchestrator.
- S-62: When a sub-session's assigned work moves to another worktree, the orchestrator starts a fresh session there through admission, under the existing handoff rules; a new branch in the same worktree needs no fresh session.
- S-63: For auxiliary work an authority rule already lets a sub-session do in another worktree, it uses `git worktree add` and works there by absolute path; this rule grants no worktree creation and never moves the assigned work.

**Status pass** (`## Status pass`):

- S-65: Each status pass reports to the owner every session the host shows waiting on a permission prompt (on Claude Code, `waitingFor: permission prompt` in `claude agents --json`) that is, or could be, a sub-session in the workstream ledger, with its working directory and its name where the host shows one, marking its identity unknown when it matches no single ledger entry, and reports a state it cannot read as unknown.
- S-68: A waiting sub-session is only reported: the orchestrator never answers or approves its prompt, and a restart, or a stop other than an emergency stop, is the owner's decision.

S-60 adds to S-15 and S-43, which still say which worktree that is and where it comes from. S-51 comes
first: a stale orchestrator sends its handoff as S-32 says. IDs S-64, S-66, S-67, S-69 and S-70 stay unused.

### Test changes

`requiredSentences()` merges this document after the archive rules. The existing section, unique-ID and
rewording checks then run on the merged list. Because the sentence matcher folds case, a new check asserts
that each sentence of this document is in its section with its exact spelling.

### Upgrade, rollback and delivery

S-60 to S-63 apply to sub-sessions started after the release that carries them, and S-65 and S-68
to every sub-session in the ledger. Sessions the release makes stale follow the existing pause and replacement
rules. Reverting the commit restores the old text in the next release. The artifact is the
`plugins/vh-adlc` package, which the Codex catalog (`.agents/plugins/marketplace.json`), the Claude catalog
(`.claude-plugin/marketplace.json`) and the direct installs in `docs/get-started/installation.md` deliver
from main.

## Acceptance Criteria

AC-02, AC-03, AC-05 and AC-06 named other criteria in earlier drafts and stay unused.

- [x] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names.
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-worktree-start with T1 to T3 applied, macOS, 85 pass, 0 fail. Includes the merged sentence check, the exact-spelling check and the missing-S-65, `waitingfor` and `Git worktree add` cases. Limitations: macOS only; the full plugin-checker suite and Linux CI have not run.
- [x] AC-04: Both plugin manifests carry the next minor version above the default branch's, and the package installed through the Codex and Claude catalogs holds this document's sentences.
      Evidence: with `origin/main` fetched at `e7d66960`, both of its manifests read 0.43.0 and both manifests on the branch read 0.44.0: same major, minor plus one, patch 0. The manifest tests pass in the run above. `marketplace add <worktree path>` and the install command ran with an empty `CLAUDE_CONFIG_DIR` and an empty `CODEX_HOME`; each installed vh-adlc 0.44.0 from that path, and `cmp` found `references/orchestrate.md` identical to the branch in both. Limitations: macOS only; the install used the uncommitted T3 manifests.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`, the existing sentence check on the merged list and the exact-spelling check. New cases: a copy without S-65 reports `["S-65"]`; a copy whose S-65 spells the field `waitingfor`, with the correct spelling elsewhere, fails the exact check, and so does a copy with `Git worktree add` in S-63. |
| AC-04 | `tests/vh-adlc/check.test.ts`, the manifest checks, plus a recorded comparison with `origin/main` fetched: both manifests have the base's major, its minor plus one, and patch 0; anything else fails. Then compare the candidate's version and `references/orchestrate.md` with an install through each catalog: `marketplace add <candidate checkout path>` and the install command of `docs/get-started/installation.md`, in an empty `CLAUDE_CONFIG_DIR` and an empty `CODEX_HOME`. Record the source and version each loads; any difference fails. |

## Tasks

- [x] T1 `tests/vh-adlc/check.test.ts` - `requiredSentences()` merges this document after the archive rules, and a new check asserts each of its sentences in its section with exact spelling, with the cases the Test Plan names; `bun test tests/vh-adlc/check.test.ts -t "workstream orchestration reference"` fails because the reference lacks S-60 to S-63, S-65 and S-68 (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"` on the feature branch before T2, macOS: 9 pass, 4 fail. The sentence, rewording, merge and exact-spelling tests each report S-60 to S-63, S-65 and S-68 missing.
- [x] T2 `plugins/vh-adlc/references/orchestrate.md` - the six sentences under `## The brief` and `## Status pass`; the T1 tests pass (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"`, macOS: 13 pass, 0 fail. The whole file: 84 pass, 1 fail, "a package change comes with a version change", which T3 addresses.
- [x] T3 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests move to the next minor above `origin/main`'s; `bun test tests/vh-adlc/check.test.ts` passes in full, and the evidence records the version comparison and an install through each catalog (AC-04)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, macOS: 85 pass, 0 fail. Version comparison and the two catalog installs as AC-04 records. Also `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/triage/discovery.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts --timeout 60000`: 27 pass, 0 fail. The full plugin-checker suite has not run locally; Linux CI runs it on the PR.

## Open Questions

None.

## Deferred

- D-01: The written stop-and-resume procedure for a session stuck on a permission prompt. From: owner cut on 2026-11-29. Verdict: pending.
- D-02: The S-23 change that allows an owner-approved restart. From: owner cut on 2026-11-29. Verdict: pending.
- D-03: The live restart scenario. From: owner cut on 2026-11-29. Verdict: pending.
- D-04: Telling a hidden prompt from one the owner can see. From: R-1 F-01, stated limit. Verdict: pending.
- D-05: A trial install in Antigravity and VS Code Local. From: R-3 F-10, stated limit. Verdict: pending.
- D-06: A required sentence hidden in an HTML comment. From: R-3 F-09, stated limit. Verdict: pending.
- D-07: Confirming a session's worktree, branch and commit before its first write. From: owner cut on 2026-11-30. Verdict: pending.
- D-08: A close-out rule for work kept in a finished session's worktree, tracked in https://github.com/michielvha/vh-adlc/issues/245. From: owner cut on 2026-11-30. Verdict: pending.
- D-09: Matching sessions by a recorded host session ID. From: owner cut on 2026-11-30. Verdict: pending.
- D-10: The live scenario for starting and reporting. From: owner cut on 2026-11-30. Verdict: pending.
- D-11: Ignored files lost before a session copies them, and a check that it copied them, tracked in https://github.com/michielvha/vh-adlc/issues/245. From: R-7 F-02, stated limit. Verdict: pending.
- D-12: The ignored-files sentence for a sub-session, tracked in https://github.com/michielvha/vh-adlc/issues/245. From: owner cut on 2026-11-30. Verdict: pending.
- D-13: The launch command, its arguments, the launch record and the `Worktree provisioning` field change. From: owner cut on 2026-11-30. Verdict: pending.
- D-14: A sentence saying the brief passes the sub-session rules on. From: R-11 F-01, deferred at acceptance. Verdict: pending.
- D-15: A claimed feature in the primary checkout, where the host may require the call S-61 forbids. From: R-11 F-02, deferred at acceptance. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `54174540` | gpt-6.2-sol | procedural | 4 blocking, 11 should-fix, 1 nit |
| 2026-11-29 | R-2 | spec | `b9ed9501` | gpt-6.2-sol | procedural | 5 blocking, 7 should-fix, 2 nit; convergence trigger fired, waiting for the owner |
| 2026-11-29 | R-3 | spec | `fb0197b0` | gpt-6.2-sol | procedural | 4 blocking, 7 should-fix, 1 nit |
| 2026-11-29 | R-4 | spec | `fdf34a64` | gpt-6.2-sol | procedural | 3 blocking, 7 should-fix, 0 nit |
| 2026-11-29 | R-5 | spec | `878327c4` | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix, 0 nit |
| 2026-11-29 | R-6 | spec | `4aa6e3c6` | gpt-6.2-sol | procedural | 4 blocking, 4 should-fix, 0 nit; convergence trigger fired, waiting for the owner |
| 2026-11-30 | R-7 | spec | `eb792a6f` | gpt-6.2-sol | procedural | 3 blocking, 4 should-fix, 2 nit |
| 2026-11-30 | R-8 | spec | `275ce635` | gpt-6.2-sol | procedural | 1 blocking, 5 should-fix, 2 nit |
| 2026-11-30 | R-9 | spec | `0e174295` | gpt-6.2-sol | procedural | 3 blocking, 4 should-fix, 0 nit; convergence trigger fired, waiting for the owner |
| 2026-11-30 | R-10 | spec | `cec64a25` | gpt-6.2-sol | procedural | 1 blocking, 0 should-fix, 1 nit |
| 2026-11-30 | R-11 | spec | `cec64a25` | claude-opus-5-5 | procedural | host gate the owner allowed on #239 when Codex blocks only on #245; 0 blocking, 2 should-fix, 0 nit |
| 2026-11-30 | R-11 | spec | `cec64a25` | n/a | n/a | accepted by owner |
| 2026-11-30 | R-12 | implementation | `c449bcb0` | gpt-6.2-sol | procedural | both criteria met; 1 nit on the owner summary |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / stated limit, Design / S-02, S-23, S-64, S-65 and Upgrade, rollback and concurrency, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02, Open Questions
EVIDENCE: Scope says, “Not handled: a permission prompt the owner is answering while the orchestrator acts, beyond the re-read in S-64, because the host shows no difference between a hidden prompt and one being read.” The recorded owner request concerns a prompt Remote Control could not display. Claude Code reports `waitingFor: permission prompt` for any pending approval. A visible prompt can satisfy both reads and trigger a stop outside the recorded grant, even before the owner begins answering it. [Incident follow-up](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278), [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Use the status to detect and report a candidate. Define what establishes a hidden prompt before stopping it, require the owner's direction when visibility is unknown, and raise any broader standing authority as an Open Question.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope, Design / S-02, S-23, S-64, S-66 and the authority-row change, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: Scope allows the listed sentences and the orchestration row to change. `plugins/vh-adlc/references/orchestrate.md:142-144` would still say to steer everything outside an emergency by message, and `plugins/vh-adlc/references/authority.md:31` would still require separate approval to end a live session. Under S-66, a successful stop followed by a failed resume leaves a live session ended. The proposed edits leave conflicting instructions for the same action.
PROPOSAL: Bring the conflicting instructions into scope and define the narrow exception in each applicable rule. Keep emergency stops, archiving, and other live-session endings under their existing approval rules.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-60 and S-64 to S-66 and the copy and admission explanation, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-65 selects every matching workstream session. `claude agents --json` also lists interactive sessions, while `claude stop` targets a background session. S-64 leaves the resume identifier and success check unspecified. Claude Code can report a successful launch of a copy under a different ID, and versions before 2.1.257 always copied on `--bg --resume`. A copy can enter the same feature worktree as a writer even though the draft exempts the recovery from admission. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json), [Claude Code background resume](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell)
PROPOSAL: Bind recovery to the exact background session and checkout recorded in the ledger, and confirm the old process stopped. Require a host that supports in-place resume, use the full conversation UUID, and verify the same UUID, checkout, and Remote Control connection before sending work instructions or recording success.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-60 and S-61 alongside inherited S-15 and S-43, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-60's new-item command can reopen an existing named worktree or branch from a configured local `HEAD`. It therefore does not ensure the unused worktree at the up-to-date default tip that S-15 requires. The claimed-feature path can also start in the primary checkout because `implement_worktree: shared` is the default and permits claims there (`plugins/vh-adlc/references/loop-settings.md:114-123`). Either path can leave the first turn in a checkout shared with another session. [Claude Code worktree base](https://code.claude.com/docs/en/worktrees#choose-the-base-branch), [Claude Code worktree name reuse](https://code.claude.com/docs/en/worktrees#reuse-a-worktree-name)
PROPOSAL: Establish the intended linked worktree, starting ref, and writer before dispatch. Give a stop-and-ask path for a claimed feature in the primary checkout, a conflicting worktree, or a host that cannot provision the required worktree.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60, S-62 and S-63, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-62 starts a fresh session when work moves to another worktree. S-63 lets a session work in another worktree by absolute path. Neither says which rule governs work on the assigned feature. Admission alone supplies no writer transfer. `plugins/vh-adlc/references/authority.md:94-102,189-219` requires the owner handoff, a stopped previous writer, and preservation of the work needed at the destination.
PROPOSAL: Distinguish auxiliary work already authorized by another role from moving the assigned feature. Tie the latter to the existing owner handoff, preservation, and reservation transfer rules before the incoming session writes.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Design / S-62, Acceptance Criteria / AC-01, Test Plan / AC-01, Open Questions
EVIDENCE: The draft says it adds the issue's worktree rules. The issue asks for a fresh session in a new worktree when work moves to a new branch. S-62 makes a new branch in the same worktree exempt, without distinguishing an initial feature claim from moving ongoing work to another branch. [Issue 239](https://github.com/michielvha/vh-adlc/issues/239)
PROPOSAL: Keep the ordinary first claim in its current worktree explicit. Ask the owner to settle whether the same-worktree exception also covers changing branches after work has begun, then carry that decision through the rule and proof.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-64 to S-66 and Upgrade, rollback and concurrency, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-64 records recovery after stopping and resuming. If the orchestrator exits after stopping, S-66 never runs and the next plain `claude agents --json` pass can omit the stopped session. If a successful resume produces the same prompt again, S-65 can trigger another stop on the next pass. [Claude Code session listing](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Record the recovery attempt in the existing ledger before stopping. Define how the next pass reconciles an unfinished attempt and when an already attempted prompt returns to the owner for a decision.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60, S-64, S-65 and Upgrade, rollback and concurrency, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-64 sends a blocked session back to its original directory. For a session admitted under the old rules, that can be the shared checkout from which it attempted `EnterWorktree`. The upgrade paragraph also leaves the new recovery path unordered against the existing stale-session rules, which stop writes and require an owner handoff for replacement (`plugins/vh-adlc/references/orchestrate.md:160-181`). Reverting the repository commit alone leaves installed clients on their installed copy (`docs/user-guides/managing-plugins.md:5-30`).
PROPOSAL: State how the first status pass after upgrade handles existing blocked sessions with a shared, missing, or stale checkout. Describe how rollback reaches the installed clients and what happens to any recovery already in progress.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-60 to S-66, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 and AC-02
EVIDENCE: All proposed proofs inspect package text or manifests. They can pass while the launched session starts in the wrong directory, the protected action loses its approval requirement, or the resume opens a copy. The incident comment records one recovery and does not establish the new launch path. Pinned `conventions/testing.md`, “Test against the real system,” requires an integration check through the state the user ends in. [Incident follow-up](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278)
PROPOSAL: Add a criterion and a written Claude Code scenario in a disposable repository. Check the first-turn directory, branch and Remote Control status, then observe a harmless blocked request and verify that the authorized recovery keeps the conversation, checkout, and approval requirements.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design / Required sentences and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: `tests/vh-adlc/check.test.ts:588-592` checks only that each normalized sentence occurs. Using that check, putting both the new and old S-23 in the section passed. The proposed old-only mutation fails, but cannot establish AC-01's replacement requirement.
PROPOSAL: Check that the superseded S-02 and S-23 variants are absent. Include a case with the new and old text together.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design / authority-row change and Test changes, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: `tests/vh-adlc/check.test.ts:739-762` searches the whole authority row. With “stopping and resuming” present only in the cell that says what the request does not grant, the proposed phrase checks still found the grant phrase and “ending any other live session.” The removal check cannot detect this reversal.
PROPOSAL: Check the action and authority cells separately. Include a case that moves the recovery phrase to the other cell and one that grants ending a different live session.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / version, Acceptance Criteria / AC-03, Test Plan / AC-03
EVIDENCE: `tests/vh-adlc/check.test.ts:169-180,226-234` checks manifest equality and inequality with the base version. Both manifests at `0.42.0` would pass against a `0.43.0` base, and recording the three values leaves the pass condition unchanged. The summary also promises the next minor while AC-03 permits any increase.
PROPOSAL: Give the version rule one meaning across the summary, criterion, and proof. Compare semantic versions against the fetched base and check the next minor if that is the intended rule.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Introduction, Design / Required sentences and Test changes, Test Plan / AC-01
EVIDENCE: `tests/vh-adlc/check.test.ts:509-550` reads the two earlier specs as live inputs. Their sentences and IDs can change what the merged proof requires without a change to any path listed in `covers`. The pinned feature-document standard uses covered paths to decide whether a later spec pass must be full.
PROPOSAL: Add `docs/specs/workstream-orchestration.md` and `docs/specs/orchestration-archive-rules.md` to `covers` while the proof reads them as live inputs.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Upgrade, rollback and concurrency, Acceptance Criteria / AC-03, Test Plan / AC-03
EVIDENCE: Pinned `conventions/delivery.md:111-116` requires the affected artifacts and their delivery paths, with a pre-merge check of the real path. `docs/reference/marketplace.md:20-28` identifies the Codex and Claude catalogs. The draft checks the manifest versions in the source tree and gives no check that either marketplace installs the updated references.
PROPOSAL: Name the shared package and both marketplace paths. Plan an isolated install from the candidate source through each catalog and verify the version and installed reference files.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background / Harm
EVIDENCE: “The simplest alternative is rule text, and that is this design” names the selected medium. The draft gives no simpler rejected response or reason for rejecting it, such as using the existing status pass to report the prompt and having the owner direct recovery.
PROPOSAL: State the simplest rejected response and the reason it would leave the reported problem unresolved.

FINDING: F-16
KIND: factual
SEVERITY: nit
WHERE: Context / Background and Owner summary, Sources
EVIDENCE: `plugins/vh-adlc/references/orchestrate.md:95` already says a new work item starts in a fresh worktree. The missing detail is how the host starts the session there before its first turn. The owner request and recovery are also recorded in the linked issue's follow-up comment, which the draft leaves uncited.
PROPOSAL: Describe the existing rule and the missing launch instruction separately. Add the issue and its follow-up comment to Sources with the claims each supports.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-60 and S-67 alongside inherited S-15 and S-43, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revision adds an unused name and a first report, but S-60 still launches the work brief before establishing the base commit. Claude Code can use local `HEAD` when `worktree.baseRef` is `head`, or a cached default ref if its fetch fails or is skipped. S-67 detects a wrong base after the first turn has already started. It also puts the primary-checkout refusal in a report from a session that S-60 cannot start there. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Verify the current remote default tip and a supported provisioning path before dispatching the brief. Check the owning checkout before launching a claimed feature, and make the first report a read-only confirmation before work begins.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / S-23 and S-64 to S-66, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revision binds the owner's yes to one named restart in S-64, but S-66 withdraws it only when the session no longer waits. A session can still show `waitingFor: permission prompt` after its job ID, directory or visible pending request changes. A reread of that status alone can therefore lead to a stop outside the owner's exact approval, contrary to `plugins/vh-adlc/references/loop.md:22` and `plugins/vh-adlc/references/authority.md:31`.
PROPOSAL: Require a reply that identifies the restart and revalidate the exact approved target and both commands before acting. If an identifier is missing or an observable detail changes what was approved, ask again.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-23, S-64 to S-66 and the admission explanation, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revision requires the full conversation ID and confirms the old worker stopped, but S-66 notices a copy only after launch. Before Claude Code 2.1.257, background resume always copied the conversation, and later versions can still fall back to a copy. S-64 permits an exact resume command with work instructions, so a copy can start acting before the orchestrator learns that the approved in-place restart failed. [Claude Code background resume](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell)
PROPOSAL: Check that the host supports in-place recovery before stopping the session. Resume without a work instruction, then verify the original conversation ID, approved checkout and Remote Control connection before sending work or recording success.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design / S-60 and S-64 to S-66, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: S-60 gives a shell template with double-quoted title and brief placeholders. A brief containing ordinary Markdown backticks can run shell substitutions if inserted into that template literally. The same problem applies when rendering exact restart commands from titles or paths. This can execute a host command outside the approved session action. Pinned `conventions/coding.md`, Inputs and safety, requires data to be passed as arguments or through the environment.
PROPOSAL: Specify that the orchestrator passes dynamic values as literal arguments. When it displays a shell command for approval, require shell-safe quoting of every dynamic value and exercise a brief containing inline code in the launch proof.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / S-64 to S-66, the S-51 precedence explanation and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revised upgrade paragraph says earlier sub-sessions keep running where they are, and prioritizes only the stale-orchestrator rule. `plugins/vh-adlc/references/orchestrate.md:162-176` makes pre-install sub-sessions stale and requires them to pause, report and go through the replacement and owner-handoff process. A current orchestrator following S-65 and S-66 can instead restart a stale worker, potentially in its old shared checkout, without that process.
PROPOSAL: Apply the existing stale-session rules to the target as well as the orchestrator before any restart. Say how to report a blocked legacy session whose freshness or checkout cannot be established, and exercise that case through the status pass.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-64 to S-66 and the repeat-prompt and admission explanation, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revision records the yes before stopping and labels the session failed if an attempt is found unfinished. It never tells the next pass to reconcile unfinished ledger entries before making new asks. A crash after stop can leave the old job absent from `claude agents --json`, while a crash after resume can leave a running successor under a different job ID. Recording either case as a failed session also feeds the existing recreation rule in `plugins/vh-adlc/references/orchestrate.md:82`. [Claude Code session listing](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Persist a pending restart against the approved job before stopping and reconcile it before new asks or admissions, including stopped jobs and a possible successor. Record the attempt outcome separately from the observed session state, and ask the owner when either remains uncertain.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60 and S-64 to S-66, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 and AC-03
EVIDENCE: The revised summary promises an equivalent or an owner question on other hosts. S-65 only detects Claude Code background jobs, and S-60 gives no background requirement for the claimed-feature path. A foreground claimed-feature session or a grandfathered interactive session can show a permission wait and still be skipped. The inherited host-equivalent rule in `plugins/vh-adlc/references/orchestrate.md:7-9` lists session actions and gives no detection or escalation rule for these cases. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: State which sessions must be reported and which qualify for scripted recovery. Give a report-and-ask path when a wait is observable but the host cannot execute a verified in-place restart.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Design / S-62, Acceptance Criteria / AC-01, Test Plan / AC-01, Open Questions
EVIDENCE: The earlier Q2 at `9c5180b3` asks whether changing branches in place after work has begun requires a fresh session. The revised summary cites an orchestrator clarification about its own wording, and the recorded owner answer identifies Q1 B. Neither records the owner's choice on the ongoing branch-change case raised in R-1 F-06. [Orchestrator clarification](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259560576), [Recorded owner decision](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7262057216)
PROPOSAL: Keep the ordinary feature claim in its existing worktree explicit. Reopen Q2 for in-place branch changes after work begins, or cite the owner's answer covering that case.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60, S-67 and S-64 to S-66, Acceptance Criteria / AC-03, Test Plan / AC-03
EVIDENCE: The new scenario can pass when the tester operates Claude Code directly and the installed orchestrator never finds the wait or asks the owner. It also allows a fixture where the local and remote tips match, and checking that the requested command has not run leaves open whether it still requires approval after resume. Pinned `conventions/testing.md`, Test against the real system, requires proof through the state the user ends in.
PROPOSAL: Run the installed orchestration procedure against a disposable repository with distinguishable local and remote tips. Observe the first report and Remote Control branch, check that the status pass asks while the old worker remains live, then approve the restart and verify that a fresh attempt at the harmless action still requires approval.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design / S-23, its explanation and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revised AC-01 row checks that the explanation line contains `apart from a restart the owner approved`. That fragment can appear on the line in a comment while the old instruction to steer everything by message remains in force. The existing normalized presence check in `tests/vh-adlc/check.test.ts:588-592` and the new check for the superseded S-23 sentence do not establish the separate explanation change.
PROPOSAL: Assert the operative explanation and add a failing example that retains the old instruction while including the expected fragment.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Scope, Design / S-23 and S-64 to S-66 and Upgrade, rollback and delivery, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revision adds both marketplace manifests as live inputs to the install proof and makes the unchanged `references/authority.md` row the source of exact restart approval. None of those paths appears in `covers`. A catalog source change can break the install proof, and an authority change can alter who may stop a session, without triggering a full re-review under the pinned feature-document standard.
PROPOSAL: Add `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json` and `plugins/vh-adlc/references/authority.md` to `covers` as review dependencies.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Upgrade, rollback and delivery, Acceptance Criteria / AC-02, Test Plan / AC-02
EVIDENCE: The revised delivery plan names the Codex and Claude catalogs. `docs/get-started/installation.md:98-108` also tells Antigravity users to install the same package directly from `main`, outside either catalog. The new reference ships through that path too. Pinned `conventions/delivery.md:111-115` requires the affected artifact and its actual delivery paths to be identified and checked before merge.
PROPOSAL: Name the direct package path and specify how the pre-merge check establishes that its installed copy contains the revised reference and version.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria / AC-02 and AC-03, Test Plan / AC-02 and AC-03
EVIDENCE: At `54174540`, AC-02 was the authority grant and AC-03 was the manifest version. The revision assigns AC-02 to version and installation and AC-03 to live host behavior. The pinned convention says criterion IDs are never reused, and the stored R-1 records still use the earlier meanings.
PROPOSAL: Retire the removed authority criterion's ID, retain AC-03 for version and delivery, and give the new host criterion and its proof row a fresh ID.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context / Background and Owner summary, Sources
EVIDENCE: The revised Background says the incident record reports an unchanged conversation ID and a changed local job ID. The linked comment records the stop and resume arguments and says the resumed session kept its context. It gives no post-resume IDs. The document also has no Sources section mapping its external references to the claims they support. [Incident record](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278)
PROPOSAL: Limit the incident claim to the commands and context retention the record describes, or cite the output that shows the two IDs. List the external sources and their supported claims in Sources.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Design / S-60 and S-67 alongside inherited S-15, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision moves the default-branch fetch into the sub-session's first turn. Claude Code can create the worktree from local `HEAD` or a cached remote ref before that turn starts. The fetch cannot change where the turn began. It can also observe a new remote tip after a correct launch, or fail with no rule for deciding whether the sub-session may proceed. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Resolve the remote default tip before dispatch and verify that the launch path will use that commit. Make the first report a read-only check against the recorded launch commit and hold work if the check cannot establish a match.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Background, Design / S-60 alongside inherited S-43 and the Worktree provisioning field, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revised S-60 requires the host's worktree option for a new item and sends the decision to the owner when the host offers no way to do it. Inherited S-43 also permits project provisioning. `plugins/vh-adlc/references/orchestrate.md:226` names that field specifically for a host without a worktree tool. A project with that field already configured receives two different launch instructions.
PROPOSAL: Keep both provisioning paths in S-60 and apply the same first-turn checkout check to each. Ask the owner when neither path can provide a verified linked worktree.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / S-60 and S-67 alongside inherited S-15, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The replacement AC-05 requires a session launched under S-60 to start at the remote default tip. S-60 also covers claimed features, whose owning worktree can correctly be ahead of that tip. The criterion rejects that valid launch, while its only fixture exercises a new work item.
PROPOSAL: Require the verified default tip for new items and the existing owning branch and commit for claimed features. Exercise both paths, including a claimed branch ahead of the default tip.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60 and S-67 alongside inherited admission rules, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: S-60 requires an unused worktree name, but gives no way to establish that a returned worktree belongs to this dispatch after a collision or an unconfirmed launch. Claude Code opens an existing worktree of the same name. A linked worktree at the expected commit can therefore satisfy the checks in AC-05 while another session already uses it. [Claude Code worktree name reuse](https://code.claude.com/docs/en/worktrees#reuse-a-worktree-name)
PROPOSAL: Tie each launch attempt to its work item and verify the resulting session and checkout against that attempt. If the launch result is uncertain, reconcile it before retrying or assigning the checkout.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60 and S-67, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The revised fixture puts the local default branch one commit behind, but permits a current remote-tracking ref. Claude Code can use that cached ref and pass without exercising stale-base handling. The row also accepts a later self-report and never checks the first-turn directory or the Remote Control connection that S-60 requests. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch), [Remote Control connection status](https://code.claude.com/docs/en/remote-control#check-connection-status)
PROPOSAL: Make both local refs stale, then exercise the installed orchestration procedure. Verify the startup directory and commit independently of the report, compare the received brief with the original, and check that the session appears in Remote Control.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / prompt visibility limit, Design / S-65 and the S-21 explanation, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: S-65 requires checking ledger sessions but gives no rule for matching them to host entries. Claude Code guarantees `cwd`, `kind` and `startedAt`, but the short job ID is limited to background sessions and the full session ID and name may be absent. A successful listing can omit a ledger session or return entries that cannot be matched uniquely. Neither case is a failed read under the S-21 explanation. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Match entries using the recorded host identity and mark missing or ambiguous matches as unknown in the owner-facing table. Distinguish an unknown wait from a known wait whose pending request the host cannot show.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / S-65 and the S-51 explanation, Design / Upgrade, rollback and delivery, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revised upgrade paragraph limits the new rules to sub-sessions started after the release and says earlier sessions keep running. That reading excludes a pre-existing blocked session from S-65, although it is still in the ledger and may be unable to send the report needed for replacement. The inherited rules also require stale sessions to pause after installation and the stale orchestrator to send its owner handoff, which conflicts with the new wording that it reports nothing. `plugins/vh-adlc/references/orchestrate.md:162-181`.
PROPOSAL: Apply startup checks to new launches and permission reporting to every ledger session the current orchestrator can observe. State that a stale orchestrator sends its existing handoff and that stale sub-sessions follow the existing pause and replacement rules.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / prompt visibility limit, Design / S-65 and S-68, Acceptance Criteria, Test Plan / AC-01 and AC-05
EVIDENCE: After the revision removed the restart scenario, every criterion can pass without a status pass ever reporting a permission wait. AC-01 checks the text, AC-04 checks the package, and AC-05 stops at the launch report. The owner retained permission reporting as an outcome in the [scope decision](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7262468666).
PROPOSAL: Give owner notification an observable criterion with a status pass over a harmless pending approval. Check the identified session and owner report, confirm that the prompt remains unanswered, and include a failed or unobservable status read.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / S-65 and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: Running the existing `missingSentences` helper on the new S-65 returned `["S-65"]` with the sentence absent, but returned `[]` with `waitingFor` changed to `waitingfor` and also returned `[]` with the sentence inside an HTML comment. The proposed missing-sentence case therefore passes while the check accepts an incorrect JSON key or a hidden rule. `tests/vh-adlc/check.test.ts:129-137,588-592`.
PROPOSAL: Check S-65 as operative text with case-sensitive matching for the host field and value. Add negative cases for the wrong key and a hidden sentence.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Context / Owner summary, Design / Upgrade, rollback and delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised AC-04 promises proof through each install path. Its Antigravity check compares a workspace copy of the candidate to the candidate itself. It never exercises the documented `agy plugin install` path or checks which package the host loads. The documented VS Code Local install has its own check path too. The installation guide is absent from `covers` even though it defines these paths. `docs/get-started/installation.md:27-39,98-108`.
PROPOSAL: Include the installation guide in `covers` and identify the exact candidate source each client will install. Verify the loaded version and reference through the documented installer paths.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers, Context / Owner summary and Background, Scope, Design / S-62, S-63 and S-68, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The new sentences rely on `plugins/vh-adlc/references/authority.md` for writer handoff, allowed worktree creation and exact approval to end a live session. That path is absent from `covers`. A change to those permissions can alter how the new rules operate without triggering a full re-review under the pinned feature-document standard. `plugins/vh-adlc/references/authority.md:31,94-101,189-219`.
PROPOSAL: Add `plugins/vh-adlc/references/authority.md` to `covers` as a dependency of the new rules.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Introduction, Context / Owner summary and Background, Sources
EVIDENCE: The issue and the incident and decision comments are linked inline. The document still lacks the Sources section that the pinned feature-document standard requires for external pages.
PROPOSAL: List the issue and each cited comment in Sources with the claim each supports.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context / Owner summary and Background, Design / S-60 and S-67 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-3 moves the fetch before launch, but S-60 still lets Claude Code select the starting commit. With `worktree.baseRef` set to `head`, Claude Code uses the launch checkout's `HEAD` even after a successful fetch. A project provisioner can also select its own base. S-67 detects the mismatch after the first turn has begun, so following both rules can violate AC-05. Neither rule says what happens before launch if the fetch fails. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Before dispatch, require a successful default-tip lookup and a permitted launch path that will use the recorded commit. Hold the start if either is unavailable, and keep the first report as a check of what actually happened.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / excluded authority changes, Design / S-60 and S-67, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-3 requires the orchestrator itself to fetch before each launch. A normal fetch in the shared checkout writes Git metadata and can update remote-tracking refs. The orchestrator's grant lists its authorized writes and sends everything else to the authority table (`plugins/vh-adlc/references/orchestrate.md:29-36`, `plugins/vh-adlc/references/authority.md:12,37`). The existing fetch instruction applies before `fresh` and `gate` (`plugins/vh-adlc/references/loop.md:150-163`). The new launch rule requires a separate operation even when no gate runs, while the summary promises no new permission.
PROPOSAL: Establish the tip with a read-only remote lookup and have the authorized provisioning path obtain the commit. If the design needs an additional shared-checkout write, raise that permission as an Open Question before changing the authority rules.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Introduction / inherited archive rules, Design / S-60 and S-67, inherited Close-out / S-55 to S-57, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: S-60 makes a Claude-created worktree a normal launch path. The inherited Close-out rule directs prompt archive once the item is finished and the session confirms cleanup (`plugins/vh-adlc/references/orchestrate.md:202-208`). Cleanup can finish while deliberately retaining files that open work needs (`plugins/vh-adlc/references/loop.md:227-235`). Claude Code's agent-view removal can delete a host-created worktree and its uncommitted changes. The inherited preservation check covers takeovers and approved endings of pending or failed sessions, so the finished-work route can erase retained work. [Claude Code session removal](https://code.claude.com/docs/en/agent-view#what-deleting-a-session-removes)
PROPOSAL: Before archiving a session launched in a host-created worktree, require an archive action that preserves its branch, worktree and retained files. Leave it unarchived when preservation cannot be established.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60 and S-67, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The new pre-launch ledger record holds the work item, worktree and expected commit. The first report also gives a branch, but the rule supplies no expected branch to compare it with and no host session ID to bind the report to the launch. A different branch can have the same commit. If the orchestrator exits after dispatch, the record gives its replacement no way to distinguish an unconfirmed start from a reservation whose dispatch never happened. Claude Code returns a job ID when it starts a background session. [Claude Code background sessions](https://code.claude.com/docs/en/agent-view#start-a-background-session-from-your-shell)
PROPOSAL: Record the expected branch or detached state and the pending launch in the existing ledger, then bind the returned host identity to the attempt before confirming the report. Have a successor reconcile a pending launch before admitting another session for that work item or worktree.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60 and S-67, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The revision adds a Remote Control requirement to AC-05 for both launch paths. S-60 gives `--remote-control` only in the new-item example. A claimed-feature launch can follow S-60 by starting in the owning linked worktree, yet fail AC-05 on a host where Remote Control does not auto-connect. Claude Code also documents that starting with the flag can leave Remote Control off if the login is ineligible. [Claude Code Remote Control requirements](https://code.claude.com/docs/en/remote-control#requirements)
PROPOSAL: Specify Remote Control startup for both Claude Code paths and say how the orchestrator reports a connection it cannot establish. State the eligible sign-in and connection checks in the scenario.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60 and S-67, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The revised proof checks the directory from `claude agents --json` and runs Git there after launch. A session can start in the shared checkout, move later, and satisfy that snapshot. The row also passes if a session writes before the orchestrator confirms its first report. Both miss the behavior that S-67 adds after R-3.
PROPOSAL: Check the initial directory, branch and commit in the first-turn transcript and corroborate them with the host and Git. Withhold confirmation and verify that work has not begun, then confirm and observe a harmless write. Include a mismatch that leaves work held.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary and Background, Scope / prompt visibility limit, Design / S-65 and the S-21 explanation and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-06, Test Plan / AC-01 and AC-06
EVIDENCE: The revision marks missing and multiple matches unknown, but it still leaves the matching rule undefined. The existing ledger description does not require a host ID (`plugins/vh-adlc/references/orchestrate.md:17`). If a recorded session exits and another session uses the same title or directory, the new session can be the only apparent match. A pass can then miss the original wait or report the other session's wait as workstream state. S-65 also leaves it unclear whether a known wait with undisclosed request details is reported as unknown. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Match by a recorded host identity and mark legacy entries unknown when their identity cannot be corroborated. Report a verified wait even when the request details are unavailable. Add a status-pass case with a different session using the same title or directory.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / S-65 and S-68, Acceptance Criteria / AC-06, Test Plan / AC-06
EVIDENCE: The new proof says the pass names the session to the tester, the session still waits and the command has not run. A pass can satisfy those checks without reporting the working directory or the request details that S-65 requires when available. Confirming only that the session still waits also permits a different prompt to replace the original during the pass.
PROPOSAL: Require the owner-facing report to identify the exact session and checkout, and include the pending request when the chosen test host shows it. Observe the same unanswered approval before and after the pass.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / S-65 and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The R-3 revision adds a case-sensitive check that the reference holds the exact phrase. It does not require that occurrence to be the one in S-65 under Status pass. The section check at `tests/vh-adlc/check.test.ts:588-592` folds case, so a misspelled S-65 can satisfy both checks when the correct phrase appears in a different passage. Mutating the only occurrence, as the row describes, would miss this.
PROPOSAL: Check the spelling as part of matching S-65 in Status pass. Keep the correct spelling elsewhere in the negative case so it cannot satisfy the check.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Owner summary, Design / Upgrade, rollback and delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The revised proof keeps the Codex and Claude catalogs but does not say how either clean profile selects the exact pre-merge candidate. The documented commands register the repository without a candidate ref (`docs/get-started/installation.md:61-79`), while Design says those catalogs deliver from `main`. Using those commands as written installs the baseline before merge. The installation guide is also absent from `covers` even though it defines the two included installer paths.
PROPOSAL: Point both real catalog installers at the exact candidate source in an isolated setup and record which source and version each loads before comparing the reference bytes. Cover the guide that defines those commands.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Background, Design / S-60, S-67 and the paragraph after S-69, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-4 moves the freshness check after launch and explicitly allows the host or provisioner to choose the launch commit. It also retains S-15 verbatim, which requires a new work item to start from an up-to-date default branch (`plugins/vh-adlc/references/orchestrate.md:95`). Claude Code can launch from a cached default ref or the launch checkout's `HEAD`. Holding writes afterward cannot satisfy S-15's start condition, and the new mismatch proof requires a launch that S-15 forbids. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Make S-15 and the new rules agree on when freshness is required. If freshness is checked before the first write, revise S-15 and its inherited sentence check, then give the mismatch scenario a deliberately stale launch and require the orchestrator to report why it withheld confirmation.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Design / S-60 and S-69, Acceptance Criteria / AC-01, Test Plan / AC-01 and the Claude Code scenario
EVIDENCE: S-69, added after R-4, leaves a finished session unarchived when archiving would remove retained work. Claude Code can independently sweep an exited background session's host-created worktree. The sweep disregards Git-ignored files, so an ignored local fixture or capture kept for another open item can be deleted even when the orchestrator follows S-69 and leaves the session unarchived. The existing cleanup procedure explicitly keeps resources that open work still needs (`plugins/vh-adlc/references/loop.md:227-235`). [Claude Code background worktree cleanup](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees)
PROPOSAL: Specify how retained files are protected from both archive and host cleanup, using an authorized preservation path or a provisioned worktree outside the host sweep. Add a close-out proof with a retained ignored file.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60, S-67 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-4 removes the pre-launch ledger entry and the instruction to avoid another launch after an uncertain start. S-60 now records the ID only after the host starts the session. If the host accepts the launch and the orchestrator loses the response or exits before updating the ledger, a successor can see an unassigned item and start it again. S-67 covers an unreadable first report, but a successor with no launch record has no session to ask for that report.
PROPOSAL: Record the pending start in the existing ledger before calling the host. When the result is uncertain, reconcile that attempt before another admission and ask the owner if the original launch cannot be established.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60 and S-67, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revised S-67 asks whether the reported checkout is linked and unused and whether its branch is the one the work belongs on. It does not require comparing the path with the assigned worktree in the intended repository or define the expected branch or detached state for a new item. A different clone's linked worktree can have the same branch name and commit. The live proof compares each transcript with the host and Git at the reported path, which would agree in that case.
PROPOSAL: Check the report from the recorded session against the assigned repository, canonical worktree path and expected ref independently of the report. Exercise a wrong checkout or wrong branch at the correct commit as well as the stale-commit case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60, S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-06, Test Plan / AC-01 and AC-06
EVIDENCE: The revision after R-4 matches by a recorded host ID, but Claude Code exposes two identifiers. Launch prints the short job ID, while `claude agents --json` can carry both `id` and the full `sessionId`. The rule does not say which value the ledger stores or how a read verifies that it uses the same field. Comparing the printed ID with `sessionId` would report a live, waiting session as unknown. The current negative case passes with either choice. [Claude Code launch output](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell), [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Name the Claude Code identifier and its matching JSON field. In the live scenario, show the exact value captured during launch being used to find the waiting session.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-60, S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-06, Test Plan / AC-06
EVIDENCE: Upgrade says the check applies to every ledger entry regardless of when the session started. The revised S-65 makes a missing ID unknown, while S-60 records IDs only for new starts. The existing ledger definition does not require an ID (`plugins/vh-adlc/references/orchestrate.md:17`). An already-running, uniquely identifiable session stuck at a prompt can therefore stay unknown after the upgrade, even when the host exposes its wait.
PROPOSAL: Describe how the first status pass after an upgrade reconciles legacy entries and leaves ambiguous ones unknown. State that behavior in the owner summary and include a pre-upgrade entry in the status-pass proof.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-4 requires Remote Control for both launch paths where available, but drops the live connection check from AC-05 and its proof. Both launches could satisfy the current proof with Remote Control off. The flag alone does not establish a connection, and the design gives no outcome when the host is eligible but the connection fails. [Claude Code Remote Control requirements and connection status](https://code.claude.com/docs/en/remote-control#requirements)
PROPOSAL: Observe both sessions in Remote Control from an eligible Claude Code profile. Specify how the orchestrator reports a failed connection.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-65 and S-68, Acceptance Criteria / AC-01 and AC-06, Test Plan / AC-01 and AC-06
EVIDENCE: The revised status-pass proof checks the session name, directory and unchanged prompt. It can still pass when the owner-facing report omits the pending request even though the host displays it, which S-65 requires.
PROPOSAL: Use a visible request in the Claude Code scenario and require the owner-facing report to include it when exposed by the host. Also require a known wait to be reported when the request details are unavailable.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Context / Background, Design / S-60, S-67 and the paragraph after S-69, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-5 explicitly keeps S-15's requirement that a new work item start from an up-to-date default branch (`plugins/vh-adlc/references/orchestrate.md:95`). S-60 still permits Claude Code to choose a cached ref or the launch checkout's `HEAD`, and S-67 checks freshness after the first turn. The deliberately stale launch required by the proof is itself a start that S-15 forbids. [Claude Code worktree base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Keep S-15 by requiring an authorized launch path that uses the verified remote tip before dispatch. If the intended contract allows stale read-only starts, amend S-15 and its inherited sentence check, then keep the stale-launch case as proof of the write hold.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Design / S-60, S-62, S-69 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-5 puts preservation before cleanup confirmation for a finished session. Claude Code's retention sweep can remove a host-created worktree after its worker exits, even when the orchestrator leaves the session unarchived. A failed or interrupted worker can reach that sweep before cleanup and lose the only copy of an ignored capture needed by open work. The new archive clause also limits protection to files open work still needs, so a finished or abandoned item can contain unrelated owner changes that agent-view deletion removes. [Claude Code worktree retention](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees), [Claude Code session deletion](https://code.claude.com/docs/en/agent-view#what-deleting-a-session-removes)
PROPOSAL: Require irreplaceable files to be kept outside host-managed cleanup as soon as they are retained, or use a provisioned worktree outside the host sweep. Hold destructive archive whenever owner data could be lost and prove preservation with a retained ignored file and a worker exit before cleanup.

FINDING: F-03
KIND: judgement
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / excluded authority changes, Design / S-69, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-5 tells the finished session it can commit and push whatever open work needs, explicitly including ignored files. This permits pushing an ignored credential file or making a new push when the owner authorized only the original task. `plugins/vh-adlc/references/authority.md:27,38` requires a ship request for a feature-branch push and a new scope decision for another feature. The owner summary promises no new permission.
PROPOSAL: Preserve files through an authorized local path and allow Git publication only when the existing authority covers the exact content and destination. Raise any additional publication authority as an Open Question.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context / Owner summary and Background, Design / S-60, S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-06, Test Plan / AC-01 and AC-06
EVIDENCE: The revision after R-5 requires `unconfirmed` for a ledger entry with no ID and one directory candidate. S-65 defines a confirmed match by host session ID, while AC-06 requires `unknown` for a session the pass cannot match. The proof expects `unconfirmed` for an entry without an ID and leaves the single-directory-match setup implicit. An existing ledger entry can remain unconfirmed across every pass even when its sole candidate visibly waits on a permission prompt, so the owner can still miss the wait after upgrading.
PROPOSAL: Define confirmed, unconfirmed and unknown in the reference and align AC-06 and its proof with each outcome. Report a candidate's observed wait as unconfirmed while establishing its identity, and exercise a waiting legacy entry with one candidate and a legacy entry with ambiguous candidates.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary and Background, Design / S-60, S-62 and S-67, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-5 adds the intended repository check and a wrong-branch case. S-60 still leaves the expected path and branch or detached state out of the pending launch record. For example, a provisioner can assign one worktree and start the session in a different, unoccupied linked worktree of the same repository at the same commit. The transcript, host and Git can agree on that second path, so the proof's comparisons can pass.
PROPOSAL: Record the expected canonical worktree path and ref or detached state from the chosen launch path. Match them against the recorded session's initial report and test a different linked worktree in the same repository at the correct commit.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60, S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-05, Test Plan / AC-01 and AC-05
EVIDENCE: The revision after R-5 adds a pending ledger entry and an owner question before another uncertain start. Claude Code can print its short job ID before the full `sessionId` appears in the listing. The design leaves a successor to interpret a pending entry with no recorded ID, including whether it is a reservation, a host session waiting for a worker, or a launch whose response was lost. The live proof covers only a launch where the full ID was recorded. [Claude Code dispatch output](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell), [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Define the pending ledger state separately from the host's pending state, retain the short ID when available, and have the next status pass resolve that attempt before admitting a replacement. Exercise a launch whose response is lost or whose full ID arrives late.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-67, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The revised proof observes that the write requested in the brief happens after confirmation. It can pass when a session creates a progress file, stages a change or makes another write before confirmation. AC-05 requires the entire period before confirmation to be read-only.
PROPOSAL: Inspect the transcript's pre-confirmation tool calls and compare the disposable worktree, index and refs before and during the hold. Apply the same check to the stale and wrong-branch cases.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Goal, Context / Owner summary, Design / S-65 and S-68, Acceptance Criteria / AC-01 and AC-06, Test Plan / AC-01 and AC-06
EVIDENCE: S-65 requires the pending request when the host shows it. The revised test only checks request text when the JSON listing exposes it. The documented JSON fields include the wait category, while agent view can expose the request itself. The proof can therefore pass with an owner report that omits a request the host shows. [Claude Code JSON listing](https://code.claude.com/docs/en/agent-view#list-sessions-as-json), [Claude Code agent view](https://code.claude.com/docs/en/agent-view#peek-and-reply)
PROPOSAL: Exercise a prompt whose request text is visible through the host and require the same details in the owner report. Also exercise a known permission wait whose request text is unavailable.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Scope / S-15 and the launch-check limit, Design / S-60, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-6 says, “Not handled: checking a started session's commit, path or identity beyond S-15, because the owner dropped that rule.” S-15 still requires a new item to start from an up-to-date default branch (`plugins/vh-adlc/references/orchestrate.md:95`). The Claude Code command in S-60 can create a linked worktree from local `HEAD` or a stale cached ref, so the rule's fallback for an unavailable linked worktree does not apply. The existing provisioning field at line 226 also describes provisioning only for hosts without a worktree tool. [Claude Code base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Make both launch paths subject to S-15 before dispatch. Specify which authorized path to use when the host can create a worktree but cannot establish the required base.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / archiving exclusion, Context / Owner summary, Design / S-60 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-6 excludes archiving and defers “D-08: A close-out rule for work kept in a finished session's worktree. From: owner cut on 2026-11-30. Verdict: pending.” S-60 directs new work into Claude-managed background worktrees. Once a worker exits, the host can sweep its worktree even if the orchestrator leaves the session unarchived. The sweep ignores Git-ignored files, so it can delete the only copy of a local capture retained for another open item. The existing cleanup rule requires keeping what open work depends on (`plugins/vh-adlc/references/loop.md:227-230`). [Claude Code worktree retention](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees)
PROPOSAL: Before enabling the host-managed launch path, settle how it will preserve irreplaceable files across worker exit. An authorized project-provisioned worktree outside the host sweep can keep the worktree-start rule without adding an archive procedure.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope / reporting limits, Frontmatter goal, Context / Owner summary and Background, Design / S-65, S-68 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-6 defers “D-09: Matching sessions by a recorded host session ID. From: owner cut on 2026-11-30. Verdict: pending.” S-65 reports an unmatched state as unknown even when the host positively shows a permission wait. For example, two legacy jobs can share a checkout, and Claude Code may omit their names. The status pass can then report both ledger entries as unknown without telling the owner about the visible wait, leaving the original hidden-prompt problem in a group the upgrade explicitly covers. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Report a visible permission wait that could belong to the workstream while marking its attribution as unknown. Use the existing ledger and ask the owner to identify the session when needed.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60 and S-62, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-6 removes the direction for an uncertain start. If the host accepts a launch and the response is lost before the ledger is updated, a later pass can see an unassigned item and launch it again. An unused worktree name does not prevent that replay. The existing hold applies to a session already identified as pending or failed (`plugins/vh-adlc/references/orchestrate.md:76-82`). [Claude Code dispatch output](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell)
PROPOSAL: Keep an unresolved launch under the existing admission hold. Check the host before trying the same work item again and ask the owner when the first attempt cannot be resolved.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Introduction, Context / Owner summary, Design / S-60, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-6 keeps `--remote-control` in the Claude Code example for a host-created worktree and drops the instruction for a claimed feature launched from its owning worktree. A developer can therefore see new items in Remote Control while claimed features and project-provisioned starts are absent. The issue describes Remote Control as part of starting sub-sessions, and the revised owner summary leaves this difference unexplained. [Issue 239](https://github.com/michielvha/vh-adlc/issues/239), [Claude Code Remote Control defaults](https://code.claude.com/docs/en/remote-control#enable-remote-control-for-all-sessions)
PROPOSAL: State whether Remote Control applies to all Claude Code launch paths or only to the host-created path. Record the owner's choice if the narrowing did not settle it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / S-60, S-61, S-63 and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: AC-01 now provides the only criterion for the reference rules. The checker lowercases the text at `tests/vh-adlc/check.test.ts:128-135,588-592`, and the added exact check covers only S-65. Running the existing normalizer on the proposed sentences gave equal strings after changing `--remote-control` to `--Remote-Control` in S-60 and `git worktree add` to `Git worktree add` in S-63. The planned proof can accept instructions with broken commands.
PROPOSAL: Check the case-sensitive command and tool literals in their own required sentences. Add a case mutation outside S-65 to show that the checker catches it.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-62 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revised summary says, “Only a move to another worktree takes a fresh session.” The delivery section retains the stale-session replacement rules, and `plugins/vh-adlc/references/orchestrate.md:166-176` requires a new sub-session for a stale replacement even when a claimed feature continues in its existing worktree. S-62 limits the branch-change rule to a move of assigned work.
PROPOSAL: Limit the summary's “only” to branch and worktree changes. Keep stale-session replacements under the existing upgrade rule.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, Scope / live-run limit, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-6 says the first orchestration on the release “shows” both starting a session and reporting a prompt. A first run can start a session without encountering any permission prompt, so it cannot establish both outcomes by itself.
PROPOSAL: Say that the start can be observed on the first new launch and the report can be observed when a sub-session waits on a permission prompt.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Frontmatter status description, Context / Owner summary, Scope / owner-directed limits, Sources
EVIDENCE: The revision attributes the new cuts to the owner after R-6. Sources ends with the first narrowing and omits the second decision that records the five-rule scope and moves cleanup to its own issue. [Owner's second narrowing](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7264438425)
PROPOSAL: Add the second narrowing to Sources and cite it from the owner summary.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / ignored-files limit, Context / Owner summary and Background, Design / S-60, S-70 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-7 says, "Not handled: ignored files a session loses before it copies them, for example in a crash, and any check that it copied them; the rest of that concern is #245 (R-7 F-02)." S-70 permits copying an irreplaceable capture to the project's temp root. Claude Code can sweep the original after a normal exit, and `vh-adlc clean` can later remove the copy when it ages out (`plugins/vh-adlc/references/clean.md:3-8,57-67`). Both copies can be lost even when the session completes the copy and follows S-70. [Claude Code worktree cleanup](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees)
PROPOSAL: Require an authorized private destination that survives both cleanup paths. If the project has no such destination for irreplaceable work, put the choice of a project-provisioned worktree or an approved destination to the owner before using the host-managed path.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / Worktree provisioning and launch-check limit, Design / S-60 and the Worktree provisioning field, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-7 makes the host and project paths subject to an up-to-date default-branch start. It leaves the orchestrator to infer how to establish that the host path qualifies. Claude Code's `fresh` mode can reuse a ref fetched up to 24 hours ago, use a cached ref after a failed fetch, or fall back to local `HEAD`. Choosing the host path because `fresh` is configured can therefore start a session from a stale ref despite inherited S-15 (`plugins/vh-adlc/references/orchestrate.md:95`). [Claude Code base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Say what establishes the host's starting ref before dispatch and use authorized project provisioning when it cannot be established. Keep the existing stop-and-ask path when neither option can provide the required start.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60 and the Worktree provisioning field, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-7 promises Remote Control for every Claude Code start in the owner summary. S-60 gives `--remote-control` for host-created worktrees and claimed features, but leaves the launch from a project-provisioned worktree unspecified. A new work item on that fallback can start with Remote Control off when auto-connect is disabled. [Claude Code Remote Control defaults](https://code.claude.com/docs/en/remote-control#enable-remote-control-for-all-sessions)
PROPOSAL: Put the Remote Control requirement on all Claude Code launch paths. Say that a project-provisioned linked worktree becomes the launch directory and needs no `--worktree` flag.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60, S-62 and S-65 alongside inherited Admission, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-7 says to hold an uncertain start as pending. Inherited Admission applies that hold to a session recorded in the ledger (`plugins/vh-adlc/references/orchestrate.md:76-82`). If the host accepts the launch and the orchestrator exits before recording it, its replacement can find the work item unassigned and launch it again. An unused worktree name does not prevent a second launch of the same item. [Claude Code background dispatch](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell)
PROPOSAL: Record the pending launch against the work item in the existing ledger before calling the host. Keep the item held under Admission while the outcome is unresolved, including after an orchestrator handoff.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / prompt visibility limit, Design / S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-7 requires a report with the session's name and working directory, and marks the identity unknown when it matches no single ledger entry. Claude Code may omit `name` even when `cwd` identifies exactly one ledger entry and `waitingFor` identifies a permission prompt. S-65 gives no way to satisfy its name requirement in that case. [Claude Code session fields](https://code.claude.com/docs/en/agent-view#list-sessions-as-json)
PROPOSAL: Report the known permission wait and working directory even when the name is absent. Mark the name as unavailable and use the unknown identity marker when the ledger match is unresolved.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Scope / Worktree provisioning, Design / Worktree provisioning field and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revision after R-7 adds a field assertion and an old-line-only failure case. A presence check can pass when the expanded line and the old line both appear under Project procedure section. The reference then gives two definitions for the same field, including one that still restricts project provisioning to hosts without a worktree tool (`plugins/vh-adlc/references/orchestrate.md:217-226`).
PROPOSAL: Require exactly one Worktree provisioning definition under Project procedure section and check its expanded wording. Use the revised line alone as the passing case and both definitions together as a failing case.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, Design / Upgrade, rollback and delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: "Both manifests move to the next minor above main's, 0.44.0 today" can be read as saying main is already at `0.44.0`. Both manifests on `origin/main` at `0ac7bc099ef124ccbf581d60f1e5c19d280f9bf9` read `0.43.0`, so `0.44.0` was the candidate version when checked. [Default-branch commit checked](https://github.com/michielvha/vh-adlc/commit/0ac7bc099ef124ccbf581d60f1e5c19d280f9bf9)
PROPOSAL: Label `0.44.0` as the candidate version and keep the fetched default branch as the source for the final bump.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Design / Test changes, Test Plan / AC-01
EVIDENCE: The revision after R-7 says the section, unique-ID and rewording checks fold case. In `tests/vh-adlc/check.test.ts:128-135,553-557,588-592,628-642`, sentence matching folds case and duplicate detection compares the IDs directly.
PROPOSAL: Attribute case folding to the sentence matcher.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / S-60, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-8 retains the instruction to pass the title and brief as literal arguments on every Claude Code launch path. Shell quoting preserves argument boundaries but does not stop Claude Code from interpreting a whole argument as an option. A flag-shaped title or brief derived from an issue can therefore change the launch's permission mode. [Claude Code argument parsing](https://code.claude.com/docs/en/agent-view#prompts-that-contain---bg), [Claude Code CLI flags](https://code.claude.com/docs/en/cli-reference#cli-flags)
PROPOSAL: Bind the title explicitly as an option value and put the brief after the host's end-of-options delimiter. Keep launch flags under the orchestrator's control.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope / ignored-files limit, Design / S-70 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-8 requires a destination that survives the host and `vh-adlc clean`. A shared local directory can satisfy both conditions and expose a copied credential file to another account. Two sub-sessions can also copy different irreplaceable captures to the same surviving path, where the second copy overwrites the first after the host has removed its original. Claude Code explicitly lists credential files among the ignored files that may be present in its worktrees. [Claude Code worktree files](https://code.claude.com/docs/en/worktrees#copy-gitignored-files-into-worktrees)
PROPOSAL: Require an authorized private destination and a copy that refuses to overwrite an existing file. Keep copies for different work items separate.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope / ignored-files limit, Design / S-60, S-70 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: Scope says, "Not handled: ignored files a session loses before it copies them, for example in a crash, and any check that it copied them or that its path survives". The revision after R-8 tells the worker to ask for a destination when it knows of none. It permits the worker to make that request and then exit normally while the owner is deciding. The host can sweep the only copy even though the worker followed the escalation rule. [Claude Code worktree cleanup](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees)
PROPOSAL: For work expected to produce irreplaceable ignored files, settle the destination before using a host-managed worktree or use authorized project provisioning. If the need arises after launch, preserve the source while the owner decides and until the copy succeeds.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / Worktree provisioning and launch-check limit, Design / S-60 and the Worktree provisioning field, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-8 makes the host path conditional on a start that is "known" to be current but leaves the pre-dispatch check undefined. Claude Code's `fresh` setting can still use a cached remote ref or fall back to local `HEAD`. Two orchestrators can reasonably read the rule differently and pick different paths against the same stale ref. The requirement already exists in `plugins/vh-adlc/references/orchestrate.md:95-97`. [Claude Code base selection](https://code.claude.com/docs/en/worktrees#choose-the-base-branch)
PROPOSAL: Define what establishes the host's starting ref before dispatch. Use authorized project provisioning when the host's actual base cannot be established.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / S-60, S-62, S-65 and Upgrade, rollback and delivery, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-8 records every launch as pending before dispatch, but only specifies what to do with an uncertain result. Claude Code can refuse a launch from an untrusted directory before creating a session. If that confirmed refusal leaves the pre-launch entry pending, the inherited workerless-pending rule can hold subsequent admissions until a session is archived, even when this was the first launch and there is nothing to archive (`plugins/vh-adlc/references/orchestrate.md:76-82`). [Claude Code background launch and workspace trust](https://code.claude.com/docs/en/agent-view#dispatch-an-agent-from-your-shell)
PROPOSAL: Say how to update the ledger when the host confirms a start or confirms that it created no session. Keep the pending hold for unresolved outcomes and preserve the owner's existing authority over retries.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / S-60, Acceptance Criteria / AC-01 and AC-04, Test Plan / AC-01 and AC-04
EVIDENCE: The revision after R-8 puts `--remote-control` on every Claude Code path, which fixes the omission of the flag. The owner summary still promises Remote Control on every Claude Code start. Claude Code documents conditions where passing the flag leaves Remote Control off, including an ineligible login. S-60 only gives the orchestrator a stop-and-ask path for worktree provisioning, so a worker can start locally without the owner knowing it is unreachable through Remote Control. [Claude Code Remote Control requirements](https://code.claude.com/docs/en/remote-control#requirements)
PROPOSAL: State what the orchestrator reports when Remote Control is unavailable and whether the owner may choose a local-only start. Use the same wording in the owner summary.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Background, Scope / Worktree provisioning, Design / Worktree provisioning field and Test changes, Acceptance Criteria / AC-01, Test Plan / AC-01
EVIDENCE: The revised AC-01 proof accepts the expanded field alone and rejects the old field alone or paired with the expanded field. A check that requires the expanded line and forbids the old line passes all three cases while accepting two copies of the expanded definition. Design requires exactly one definition under `## Project procedure section`.
PROPOSAL: Add a failing case with two copies of the expanded definition. Express the exactly-once requirement in AC-01 so the proof and criterion agree.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / ignored-files limit, Context / Owner summary and Background, Design / S-60 and Upgrade, rollback and delivery
EVIDENCE: The revision after R-9 removes S-70 and says, "Not handled: git-ignored files lost when the host cleans up a worktree it created, because the owner moved that to #245 (R-7 F-02)." A host-created background worktree remains a valid S-60 start. After the worker exits, Claude Code can sweep a worktree whose only remaining work is a Git-ignored file. If that file is the sole copy of a capture another open item needs, the sweep can destroy it even when the orchestrator leaves the session unarchived. [Claude Code worktree cleanup](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees) [Issue #245](https://github.com/michielvha/vh-adlc/issues/245)
PROPOSAL: Ask the owner to choose between using an authorized worktree outside the host sweep for work that can produce irreplaceable files and making #245 a prerequisite for rolling out the host-created path.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Design / Test changes, Test Plan / AC-01
EVIDENCE: The revision after R-9 retains three must-fail examples in the AC-01 row and gives no explicit must-pass example for the case-sensitive matcher. The pinned feature-document convention requires both in a row that judges free text with a pattern.
PROPOSAL: Name the unmodified reference with all six sentences in their assigned sections as the must-pass example, and give the expected result for both checks.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Required sentences (S-61 and S-63)
EVIDENCE: S-61 and S-63 bind the sub-session ("A sub-session never uses `EnterWorktree` or `ExitWorktree`", "it uses `git worktree add`"), but they are added only to `plugins/vh-adlc/references/orchestrate.md`, and Scope leaves skills, `loop.md` and `authority.md` unchanged. Only `vh-adlc-orchestrate` tells its session to follow that page (`plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md`, Start step 3). A sub-session runs its own operation, and `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:59` still tells it to enter a worktree with the host's tool when it gets `enter-host-worktree`. S-16 lists what the brief names and these two rules are not in that list, so no sentence has the orchestrator pass them on. The section name "The brief" suggests it, and inherited S-17 and S-48 have the same form, but an orchestrator that fills in exactly S-16 leaves the sub-session unaware of the ban that answers the recorded incident. This wording was already there before the last revision. It is in the section the diff changes.
PROPOSAL: Have S-61 or a short clause beside it say that the brief tells the sub-session these rules, for example "The brief tells the sub-session that it never uses `EnterWorktree` or `ExitWorktree`". No new machinery is needed.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Required sentences (S-60 and S-61), Design / the paragraph after S-68
EVIDENCE: The last revision replaced S-60's "a claimed feature in its owning linked worktree" and "ask the owner when no path gives that start" with "Start every sub-session in its own worktree", and says S-15 and S-43 "still say which worktree that is". S-15 sends a claimed feature to its owning worktree (`plugins/vh-adlc/references/orchestrate.md:95`). For a feature claimed under the default `implement_worktree: shared`, that can be the primary checkout. S-60 and S-15 then disagree, and S-61's statement that a session started in its worktree "is already isolated" is false there. S-61's stop covers only an operation that answers `enter-host-worktree`, and `isolation()` returns `continue` for `shared` (`plugins/vh-adlc/scripts/loop/claim.ts:75`). Claude Code's docs say a background session in the shared checkout cannot use its edit tools until it moves into a worktree, which is the call S-61 forbids (https://code.claude.com/docs/en/agent-view#how-file-edits-are-isolated). The harm is limited to a stuck or improvised session, since new work items already start in fresh worktrees. The stated limit on the launch command, its arguments and the launch record does not name this case.
PROPOSAL: Widen S-61's last clause so the sub-session also stops and reports when the host itself requires `EnterWorktree` before it can edit. Alternatively, state the primary-checkout claim as a Scope limit, leaving it to S-04's rule to ask the owner.

### R-12

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `c449bcb0` passed 85 tests on macOS, including the missing-sentence and wrong-case checks. A separate byte comparison of the committed files found S-60 through S-63 under The brief and S-65 and S-68 under Status pass. The check covers rule text.

CRITERION: AC-04 Both plugin manifests carry the next minor version above the default branch's, and the package installed through the Codex and Claude catalogs holds this document's sentences.
VERDICT: met
EVIDENCE: Fetched upstream `main` at `e7d66960` and verified that both manifests advance from 0.43.0 to 0.44.0 at `c449bcb0`. Codex CLI 0.172.0 and Claude Code 2.1.332 each installed `vh-adlc@vhco-tools` from a local copy of that commit using fresh profiles on macOS. `cmp` confirmed that both installed copies of `references/orchestrate.md` and both manifests matched the candidate byte for byte.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, `docs/specs/orchestration-worktree-start.md:55-56`
EVIDENCE: The summary says “none has been run” about the rule-text test, version comparison and catalog installs. This review executed all three checks at `c449bcb0`.
PROPOSAL: Update the owner summary with the observed checker, version and catalog results. Keep the existing sentence about live session verification.

## Sources

- [#239](https://github.com/michielvha/vh-adlc/issues/239): the problem and the requested rules.
- [Incident record](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278): the observed `waitingFor` value and the restart.
- [Owner's first answer](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7262057216): option B for stuck sessions.
- [Owner's narrowing](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7262468666): the kept and dropped scope and the branch wording.
- [Owner's second narrowing](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7264438425): the five rules and the separate cleanup issue.
- [#245](https://github.com/michielvha/vh-adlc/issues/245): the cleanup concern.
- [Claude Code worktrees](https://code.claude.com/docs/en/worktrees#clean-up-subagent-and-background-session-worktrees): the sweep ignores git-ignored files.
- [Owner's answer on ignored files](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7264703212): the sixth rule.
- [Owner's last narrowing](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7278849458): the five rules, the ignored files moved to #245, and one Codex review with a host gate only for that concern.
