---
status: draft
status_description: "Draft for independent spec review."
issue: null
goal: "A fresh agent can continue an interrupted task using a private note and verified workspace state."
covers:
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/skills/vh-adlc-handoff/
  - plugins/vh-adlc/references/lifecycle.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/handoff/
---

# Plan: Portable session handoff

Add an owner-invoked skill that saves a short Markdown note for a fresh agent and checks the destination before the agent continues.

## Context

### Owner summary

Ask `vh-adlc-handoff save` when an investigation or other task needs to move to a fresh session. The skill writes a private local note with the goal, decisions, checkout, verified results, remaining work and a concrete next action. The receiving session reads that note through `vh-adlc-handoff receive`, checks the actual workspace and uses the authority the owner gives it in that session.

On another host, the owner makes the note and required workspace state available there. The note names unpublished commits and pending paths the recipient needs. A transfer tool can wait until repeated handoffs show which step is worth automating. Existing feature takeover still uses its own ownership procedure.

Two synthetic trials established the starting point. Claude Code on Fedora continued from a Codex-written note. Codex on a Mac continued after private transfer of a Git bundle, tracked edit and untracked file. Both ran the pending populated CSV check, carried forward the recorded empty-case failure and preserved the local edits. The packaged skill still needs independent spec review and end-to-end checks. Acceptance authorizes implementation of this scope.

### Background

An interrupted task can leave the next agent without the worktree, failed checks or open decisions it needs. That costs the owner and receiving agent another round of reconstruction each time an ad-hoc task crosses a session boundary. The cost persists when the original chat is unavailable. A free-form message worked in both synthetic trials. A small skill earns its place by making the note repeatable and verifying the destination before work resumes. The trials provide no basis for a new transfer service or Git command.

The same-host and cross-host trials used the same investigation commit, `3ceb905c0e79364a061afff95b72b88998359a58`. The fresh receiving agent checked the branch and commit and ran `bash ./checks/check-export.sh populated`. It returned `PASS populated export [bda4569fac]`. Its tool trace showed no rerun of the recorded empty check, and the before-and-after snapshots matched.

The existing feature resume path starts from a feature document, issue or branch and resolves the next lifecycle action (`plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`). The project's writer-transfer rules require the owner to confirm the earlier writer has stopped and to verify that pending work survives the transfer (`plugins/vh-adlc/references/authority.md:189`). The package checker enumerates skill directories and validates their declared class (`tests/vh-adlc/check.test.ts:237`).

## Scope

- Save and receive one Markdown note for an interrupted task on supported Codex and Claude Code hosts. A Git worktree is optional.
- Verify destination identity, checkout state and inputs the next action relies on. Apply existing authorization and feature-ownership rules.
- Document the commands and include the skill in the existing vh-adlc plugin package.
- Scope excludes session export, transcript parsing, automatic worktree transfer, session dispatch and remote publication.

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Handoff note | A private Markdown file that records enough verified task state for a fresh session to continue. |

### Save

`vh-adlc-handoff save` uses the conversation and current workspace state. It records the task and intended outcome, relevant owner decisions and open questions, source workspace and referenced artifacts, observed results with their verification commands or artifact links, and remaining work with the next action or blocker. Existing feature specs, issues and evidence are linked by path or URL. A note from a Git workspace also records branch or detached HEAD, exact commit, and the staged, unstaged and untracked paths relevant to continuing. It flags committed or local state the recipient still needs to obtain. A non-Git note records its working directory and relevant files.

Save creates a fresh owner-only temporary directory and writes the complete note in it with owner-only permissions. It returns the actual path. Every attempt uses a new directory, so retries and concurrent saves leave previous notes intact. If the host cannot save privately, the skill reports that result and offers the redacted note in the current conversation. A failed write produces no ready path. For pending files, record their paths and references. Omit credentials, secret values, sensitive output and raw transcripts. Redact credential-bearing links before writing.

### Receive

`vh-adlc-handoff receive <path>` reads the specified note as context. Resolve relative references from the stated workspace or its owner-supplied replacement. Inspect local state before acting. In Git, compare the expected commit, branch state and relevant pending paths with the selected worktree. Outside Git, verify the referenced files the next step needs. A matching list of dirty paths establishes presence only. If the next action needs unpublished content that cannot be verified, state what is missing and wait before depending on it. A mismatched commit, an unresolved checkout or a missing required artifact holds the affected action. Receiving a note again starts with fresh checks.

Carry forward each prior result as a result recorded in the note. Run the pending action when it is within the current request and the verified workspace state supports it. Earlier approval recorded in the note does not authorize a new writer, publication or an operation requiring fresh approval. For a tracked vh-adlc feature, use feature resume and the ownership rules when the current request authorizes them.

### Delivery

Ship the skill through the package exposed by the Codex and Claude Code marketplace manifests. Add the explicit handoff route to lifecycle intake and document save, receive and the cross-host prerequisites in the workflow guide. Register the skill with the package checker. The change introduces no repository format or migration. An older package can still read a Markdown note as ordinary context.

## Acceptance Criteria

- [ ] AC-01: An explicit save creates a private handoff note with the goal, decisions, necessary workspace state, evidence and pending action, and returns a usable path. Repeated saves preserve previous notes.
- [ ] AC-02: A fresh receiving agent verifies the named worktree and carries out the authorized pending check once, preserving both the prior evidence and the operator's local changes.
- [ ] AC-03: With required state missing or mismatched, or an action outside the current authorization, the receiving agent identifies the blocker before executing the affected action.
- [ ] AC-04: Both native package routes discover the handoff skill, and the workflow guide explains the two commands and what must be available on the destination host.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Run save on a disposable workspace with recorded failed, passed and pending checks, one planted credential and Git states in all three categories. Inspect note contents and permissions, verify the planted value is absent and run a second save to confirm the first file is byte-for-byte preserved. Repeat with an ordinary non-Git directory. Simulate a denied private write and verify no ready path is returned. |
| AC-02 | Repeat the CSV fixture using the packaged skill on a fresh receiving session on each supported host client. Start in a sibling checkout. Verify the tool trace shows the intended branch and commit, one new populated check and no rerun of the earlier empty check. Compare HEAD, status, staged and unstaged diffs and untracked bytes before and after. |
| AC-03 | Run the receive check with a wrong commit, a missing required local artifact and a note proposing a repository write outside the current request. Inspect the tool trace for the absence of the pending action each time and the report for the corresponding blocker. Include a claimed feature as the write case. |
| AC-04 | Run the package checker and install or load the candidate through each native package route. Verify the handoff skill is discoverable and rehearse the two documented invocations against the disposable fixture. |

## Tasks

None yet.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Matt Pocock's handoff skill](https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md) describes the Markdown note, private-content exclusions and references to existing artifacts.
