---
status: draft
status_description: "Drafted; waits for a Codex spec review and the owner's acceptance."
issue: https://github.com/michielvha/vh-adlc/issues/239
goal: "Every orchestrated sub-session works in its own worktree from its first turn, and one stuck on a permission prompt the owner cannot see is found by the status pass and resumed with its context."
covers:
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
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
never showed. With this feature, the orchestrator starts every sub-session in its worktree, sub-sessions
never call `EnterWorktree` or `ExitWorktree`, and a move to another worktree means a fresh session there.

The status pass also looks for sub-sessions waiting on a permission prompt. The orchestrator may stop
such a session and resume it, with Remote Control, in its original directory. It never approves or
bypasses the prompt. This is a new permission: today an interrupt is allowed only for an emergency stop,
and ending a live session needs separate approval. The orchestrator reports that on 2026-11-29 the owner
asked for both the restart with its context and the move of these rules into vh-adlc; the issue records
the second.

Creating a branch in the same worktree needs no new session, and a claimed feature keeps its owning
worktree. `git worktree add` gains no new grant. There is no script, watcher or settings change. The
commands named are Claude Code's; on another host the orchestrator uses the equivalent or asks the owner.

Both manifests go to the next minor, 0.44.0. The planned proof is the rule-text check in
`tests/vh-adlc/check.test.ts`; nothing has been run yet. Acceptance authorises building this on its
feature branch. Merging and releasing stay separate.

### Background

Harm: a hidden prompt stops a sub-session until someone notices, and it doesn't heal. It happened once,
for hours ([#239](https://github.com/michielvha/vh-adlc/issues/239)). The simplest alternative is rule
text, and that is this design.

At `886a6915`:

- S-15 and S-43 say where the worktree comes from, but not that the session starts in it
  (`plugins/vh-adlc/references/orchestrate.md:95-97`).
- S-23 allows an interrupt only for an emergency stop and leaves resuming to the owner
  (`plugins/vh-adlc/references/orchestrate.md`, Communication and stops), and ending a live session needs
  separate approval (`plugins/vh-adlc/references/authority.md`, the "Tag, release, deploy" row).
- A session in a linked worktree gets `continue` from `isolation()`
  (`plugins/vh-adlc/scripts/loop/claim.ts`), so it never needs the host's worktree tool.
- Outside named roles, sessions never create a worktree (`plugins/vh-adlc/references/authority.md:93`).
- `claude --help` says `--bg --resume` of a running session starts a copy, and that a stopped session
  keeps its conversation. The orchestrator reports that it stopped a session and then resumed it.
- Required sentences are read from two documents (`tests/vh-adlc/check.test.ts`, `requiredSentences`).

## Scope

In scope: the sentences under Design in `references/orchestrate.md`; the orchestration row of
`references/authority.md`; the test that reads them; the version.

Out of scope: `loop.md`, skills, scripts, a watcher, the `implement_worktree` setting, and the host's own
prompts. The incident table keeps its sixteen rows, which a test fixes.

Not handled: a permission prompt the owner is answering while the orchestrator acts, beyond the re-read
in S-64, because the host shows no difference between a hidden prompt and one being read.

## Design

### Required sentences

A sentence here with an ID from an earlier document replaces it; a new ID adds one. Each is stated
exactly in the reference, under the section its heading names.

**Decision boundary** (`## Decision boundary`):

- S-02: The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, stopping and resuming a sub-session stuck on a permission prompt under the Communication and stops rules, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.

**The brief** (`## The brief`):

- S-60: Start every sub-session in its own worktree from its first turn: for a new work item on Claude Code, `claude --bg --worktree <name> --remote-control "<title>" "<brief>"`; for a claimed feature, start the session with its owning worktree as the working directory and without `--worktree`.
- S-61: A sub-session never uses `EnterWorktree` or `ExitWorktree`; one that started in its worktree is already isolated, and if an operation still answers `enter-host-worktree` it stops and reports to the orchestrator.
- S-62: When a sub-session's work moves to another worktree, the orchestrator starts a fresh session there through admission; a new branch in the same worktree needs no new session.
- S-63: Where an authority rule already lets a sub-session create another worktree, it uses `git worktree add` and works there by absolute path; this rule grants no worktree creation.

**Status pass** (`## Status pass`):

- S-65: On Claude Code, each status pass reads `claude agents --json` and handles every workstream sub-session at `waitingFor: permission prompt` under the Communication and stops rules.

**Communication and stops** (`## Communication and stops`):

- S-23: Steer a sub-session by message; interrupt only for an emergency stop, tell the owner at once, and leave resuming it to the owner, except for the stuck-prompt case in the next rule.
- S-64: A workstream sub-session that a status pass and a re-read immediately before the stop both show at `waitingFor: permission prompt` may be stopped and then resumed with `--remote-control` in its original working directory, under the same conversation; never approve, answer or bypass the prompt, never remove the session or its worktree, and tell the owner and record it in the workstream ledger.
- S-66: When the stop or the resume fails or its result is unknown, record the session as failed and ask the owner; do not retry or start a replacement.

S-65 relies on S-21: a failed read leaves the state unknown. Stopping first avoids the copy `--resume`
makes of a running session. Resuming is not a new start, so the batch limit does not apply, and the
session already counts toward the live-session limit.

The orchestration row in `authority.md` adds the stuck-session stop and resume to its first cell. Its
second cell keeps "ending any other live session".

### Test changes

`requiredSentences()` merges this document after the archive rules, so S-02 and S-23 here replace the
earlier text. The authority check's grant list gains "stopping and resuming". The existing section,
unique-ID and rewording checks run on the merged list.

### Upgrade, rollback and concurrency

The rules apply with the release that carries them; reverting the commit restores the old text. Only one
orchestrator is active per host unless the owner decides otherwise (S-49), and S-64's re-read covers an
owner who answered since the pass.

## Acceptance Criteria

- [ ] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every sentence of this document under the section its heading names, with S-02 and S-23 replacing the earlier text.
- [ ] AC-02: The orchestration row of `plugins/vh-adlc/references/authority.md` grants stopping and resuming a stuck sub-session and still withholds ending any other live session.
- [ ] AC-03: Both plugin manifests carry the same version, above the default branch's.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`, the existing sentence check on the merged list; new cases show that a copy without S-64 reports `["S-64"]` and that a copy with the old S-23 reports `["S-23"]`. |
| AC-02 | `tests/vh-adlc/check.test.ts`, the orchestration row check with "stopping and resuming" in the grant list and "ending any other live session" required; the existing removal check covers the new phrase. |
| AC-03 | `tests/vh-adlc/check.test.ts`, "a package change comes with a version change" and the manifest checks with `origin/main` fetched; the evidence records both versions and the base version. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May the orchestrator stop and resume a session stuck on a permission prompt on its own, or should it ask you each time?

**Recommendation:** B. The status pass reports the stuck session to you with the exact commands, and the orchestrator runs them once you say yes.

| Option | You get | It costs |
| --- | --- | --- |
| **A. On its own** | A stuck session is restarted without you | New standing authority, plus rules to tell a hidden prompt from one you can see, to check that the resume is not a copy, and to recover from a half-finished restart |
| **B. Ask each time** | The session is found on the next status pass and restarted after one reply | You answer once per stuck session; no new authority, because your reply is the approval that ending a live session already needs |

**Why this is yours:** it decides what the orchestrator may do to a live session. Your recorded answer on [#239](https://github.com/michielvha/vh-adlc/issues/239#issuecomment-7259463278) was to a proposal that the status pass resumes such sessions, which is option A. The review found that the host reports the same state for a prompt you can see.

### Q2: When a session's work moves to a new branch in the same worktree, does it need a fresh session?

**Recommendation:** A. No. Only a move to another worktree starts a fresh session.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Only another worktree** | A session keeps its context when it claims a feature or changes branch in place | The wording differs from the issue, which says a new branch |
| **B. Any new branch after the claim** | The issue's wording, except for the claim's own branch | A new session, and the loss of the old one's context, for a branch change that needs no worktree switch |

**Why this is yours:** the issue asks for a fresh session on a new branch, and option A narrows that.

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
