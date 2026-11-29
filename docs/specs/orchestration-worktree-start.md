---
status: draft
status_description: "Revised after spec review R-1 with the owner's Q1 answer; waits for a new Codex spec review and the owner's acceptance."
issue: https://github.com/michielvha/vh-adlc/issues/239
goal: "Every orchestrated sub-session works in its own worktree from its first turn, and one waiting on a permission prompt is found by the status pass and put to the owner with the commands that restart it with its context."
covers:
  - docs/specs/workstream-orchestration.md
  - docs/specs/orchestration-archive-rules.md
  - plugins/vh-adlc/references/orchestrate.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Sub-sessions start in their worktree

This feature adds the worktree rules of [#239](https://github.com/michielvha/vh-adlc/issues/239) to the
orchestration reference. It amends the required sentences of
[workstream orchestration](workstream-orchestration.md) and
[orchestration archive rules](orchestration-archive-rules.md), which stay unchanged.

## Context

### Owner summary

On 2026-11-29 a sub-session hung for hours on an `EnterWorktree` permission prompt that Remote Control
never showed. With this feature, the orchestrator starts every sub-session in its worktree, and the
session's first report shows that it is in the right place before it writes. Sub-sessions never call
`EnterWorktree` or `ExitWorktree`, and moving the assigned work to another worktree takes a fresh session
and the usual handoff.

The status pass also finds sub-sessions waiting on a permission prompt. The orchestrator reports each one
to the owner with the exact stop and resume commands, and runs them only on the owner's yes for that
restart. It never answers the prompt. This grants no standing permission, so the authority table stays as
it is. It is narrower than the issue, where the status pass resumes the session itself; the owner chose
it after R-1
([answer](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7262057216)).

The issue says a new branch needs a fresh session. This spec says another worktree does, as the
orchestrator [clarified](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259560576) about
its own wording. `git worktree add` gains no new grant.

There is no script, watcher or settings change. The commands are Claude Code's; another host uses its
equivalent or the orchestrator asks the owner. Both manifests move to the next minor above main's, 0.44.0
today. The planned proof is the rule-text test, one written Claude Code scenario and an isolated install
through each catalog. None has been run. Acceptance authorises building this on its feature branch;
merging and releasing stay separate.

### Background

Harm: a hidden prompt stops a sub-session until someone notices, and it doesn't heal. It happened once,
for hours ([#239](https://github.com/michielvha/vh-adlc/issues/239)). The simplest alternative is to
change nothing and let the owner notice, which is how those hours were lost. Rule text that makes the
status pass look, and keeps sessions from reaching that prompt, adds no machinery. A standing permission
to restart sessions was rejected: Claude Code reports `permission prompt` for prompts the owner can see
too (R-1 F-01).

At `886a6915`:

- S-15 already gives a new work item a fresh worktree from an up-to-date default branch, and S-43 says
  where it comes from (`plugins/vh-adlc/references/orchestrate.md:95-97`). Neither says the session starts
  in it before its first turn.
- S-23 allows an interrupt only for an emergency stop, and the explanation says to steer everything else
  by message (`plugins/vh-adlc/references/orchestrate.md:142-144`).
- Ending a live session needs separate approval for that exact action
  (`plugins/vh-adlc/references/authority.md`, the "Tag, release, deploy" row).
- A session in a linked worktree gets `continue` from `isolation()`
  (`plugins/vh-adlc/scripts/loop/claim.ts`).
- Outside named roles, sessions never create a worktree (`plugins/vh-adlc/references/authority.md:93`).
- The orchestrator stopped and resumed the stuck session; its
  [record](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278) gives the observed
  fields and commands. It reports that the conversation stayed the same and the local job ID changed.
- Required sentences are read from two documents and checked only for presence
  (`tests/vh-adlc/check.test.ts`, `requiredSentences` and `missingSentences`).

## Scope

In scope: the sentences under Design and the one explanation line S-23 makes wrong, both in
`references/orchestrate.md`; the test that reads them; the version.

Out of scope: `references/authority.md`, `loop.md`, skills, scripts, a watcher, the `implement_worktree`
setting, and the host's own prompts. The incident table keeps its sixteen rows, which a test fixes.

Not handled: telling a hidden prompt from one the owner can see, because the host reports the same state;
the owner decides each case (R-1 F-01).
Not handled: rolling an installed client back, because a repository revert reaches clients only when they
update; an orchestrator follows the rules of the plugin it runs (R-1 F-08).

## Design

### Required sentences

A sentence here with an ID from an earlier document replaces it; a new ID adds one. Each is stated
exactly in the reference, under the section its heading names.

**The brief** (`## The brief`):

- S-60: Start every sub-session in its own worktree from its first turn: for a new work item on Claude Code, `claude --bg --worktree <unused name> --remote-control "<title>" "<brief>"`; for a claimed feature, start the session with its owning linked worktree as the working directory and without `--worktree`.
- S-67: The sub-session's first report gives its worktree path, branch and starting commit; when that is not a linked worktree of its own, or a new work item does not start at the up-to-date default branch, or a claimed feature's owning worktree is the primary checkout, it writes nothing and the orchestrator asks the owner.
- S-61: A sub-session never uses `EnterWorktree` or `ExitWorktree`; one that started in its worktree is already isolated, and if an operation still answers `enter-host-worktree` it stops and reports to the orchestrator.
- S-62: When a sub-session's assigned work moves to another worktree, the orchestrator starts a fresh session there through admission, and it writes only after the owner's handoff; a new branch in the same worktree needs no fresh session.
- S-63: For auxiliary work an authority rule already lets a sub-session do in another worktree, it uses `git worktree add` and works there by absolute path; this rule grants no worktree creation and never moves the assigned work.

**Status pass** (`## Status pass`):

- S-65: On Claude Code, each status pass reads `claude agents --json` and puts every background sub-session in the workstream ledger that shows `waitingFor: permission prompt` to the owner under the stuck-prompt rule.

**Communication and stops** (`## Communication and stops`):

- S-23: Steer a sub-session by message; interrupt only for an emergency stop, tell the owner at once, and leave resuming it to the owner; the one other stop is a restart the owner approved under the stuck-prompt rule.
- S-64: Stuck-prompt rule: ask the owner about that one restart, naming the session, its conversation ID and job ID, its working directory and whether that is its own linked worktree, the pending tool call when the host shows it, and the exact stop command and resume command with `--remote-control`; one yes covers one stop and one resume, and the orchestrator never approves, answers or bypasses the prompt and never removes the session or its worktree.
- S-66: On that yes, record it in the workstream ledger, re-read the session and withdraw the ask if it no longer waits, then stop it, confirm it has stopped, and resume the full conversation ID from its original working directory; the conversation stays the same and the ledger records the new job ID, and when any step fails, is unknown, opens a copy or is found unfinished on a later pass, record the session as failed and ask the owner without retrying.

The line `steer everything else by message` at `orchestrate.md:144` gains "apart from a restart the owner
approved under the stuck-prompt rule". S-65 relies on S-21, so a failed read leaves the state unknown.
S-51 comes first: a stale orchestrator follows the stale-session rules and restarts nothing. A session
that shows the same prompt after a resume is a new ask. A resume is not a new start, so the batch limit
does not apply, and the session already counts toward the live-session limit.

### Test changes

`requiredSentences()` merges this document after the archive rules, so S-23 here replaces the earlier
text. A new check asserts that the superseded S-23 is absent. The existing section, unique-ID and
rewording checks run on the merged list.

### Upgrade, rollback and delivery

The rules apply from the release that carries them. Sub-sessions started earlier keep running where they
are; S-64 makes the orchestrator name a working directory that is not the session's own worktree, and the
owner decides. The artifact is the `plugins/vh-adlc` package, which the Codex catalog
(`.agents/plugins/marketplace.json`) and the Claude catalog (`.claude-plugin/marketplace.json`) publish
from main. Reverting the commit restores the old text in the next release.

## Acceptance Criteria

- [ ] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, no longer holds the S-23 it replaces, and its explanation allows the owner-approved restart.
- [ ] AC-02: Both plugin manifests carry the next minor version above the default branch's, and a candidate installed through each catalog holds this document's sentences.
- [ ] AC-03: On Claude Code, a session started as S-60 says begins its first turn in its own linked worktree at the default branch's tip, and a session restarted as S-66 says keeps its conversation and directory without its prompt being answered.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`, the existing sentence check on the merged list. New cases: a copy without S-64 reports `["S-64"]`; a copy holding the old and the new S-23 together fails the absence check; the explanation line contains "apart from a restart the owner approved". |
| AC-02 | `tests/vh-adlc/check.test.ts`, the manifest checks, plus a recorded comparison: with `origin/main` fetched, both manifests equal the base's major, its minor plus one, and patch 0; anything else fails. Then, in an empty `CLAUDE_CONFIG_DIR` and an empty `CODEX_HOME`, add the candidate checkout as a marketplace, install `vh-adlc@vhco-tools` and compare the installed version and `references/orchestrate.md` with the candidate's; a difference fails. |
| AC-03 | Written procedure in a disposable repository with a remote. Start a session with S-60's command and record the directory, branch and starting commit of its first turn and its Remote Control entry. Have it request a harmless command that needs approval, confirm `waitingFor: permission prompt`, then follow S-66 with the tester's yes. It passes when the directory is a linked worktree at the remote's default tip, the resumed session has the same conversation ID and directory, answers a question about its earlier turn, shows in Remote Control, only one process runs for it, and the requested command has not run. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-29 | R-1 | spec | `54174540` | gpt-6.2-sol | procedural | 4 blocking, 11 should-fix, 1 nit |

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
