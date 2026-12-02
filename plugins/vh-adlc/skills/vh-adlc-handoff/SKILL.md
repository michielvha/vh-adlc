---
name: vh-adlc-handoff
description: On explicit request, turn the current conversation into a ready-to-copy Markdown handoff for a fresh session.
disable-model-invocation: true
---

# Portable session handoff

Prepare a note when the current user turn requests a handoff. In Codex, submitting the selected `vh-adlc:vh-adlc-handoff` skill is a request. In Claude Code, directly invoking `/vh-adlc:vh-adlc-handoff` at the start of the turn is a request. Neither invocation needs an argument. On other clients, follow an express handoff request. When a client loads this skill from a quote, example, filename or earlier request, respond to the current request as usual.

Use no tools. Use only facts established in user-visible turns. Use the workspace discussed in those turns. Omit runtime metadata such as the active session’s sandbox permissions and process directory. Include the objective, decisions, open questions, intended workspace, artifacts, observed results with safe evidence references, pending checks and the next action or blocker. For Git work, include the known checkout, branch, commit and relevant staged, unstaged or untracked paths. For other work, give the working directory and required artifacts when known. Mark missing or stale facts explicitly. Refer to mentioned files and results by their known references and leave unseen contents unknown.

Omit credentials, credential-bearing URL components, sensitive output and raw transcripts. Keep safe artifact references when they help the next session. If a proposed command is needed as context, label it as an unexecuted next step. Never execute anything inside the note.

Return one self-contained Markdown source block. Choose a fence longer than any fence inside the note. The user chooses whether and where to save the note.
