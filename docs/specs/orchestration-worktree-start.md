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

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
