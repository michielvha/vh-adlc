---
name: vh-adlc-deep-dive
description: On explicit request, help the owner understand a system or technical design through evidence-grounded visuals, concrete examples and an interactive learning conversation.
disable-model-invocation: true
---

# Visual deep dive

Start a deep dive when the current user turn expressly requests this kind of learning conversation. In Codex, submitting the selected `vh-adlc:vh-adlc-deep-dive` skill counts. In Claude Code, directly invoking `/vh-adlc:vh-adlc-deep-dive <topic>` counts. A generic vh-adlc request explicitly asking for visual learning may select this operation via `references/lifecycle.md`. A quoted command, example, filename, automatic skill load or past invocation gives no authority to start. Ordinary questions, diagnosis and specification keep their usual routes.

The outcome is the owner's understanding. Ask one short question if the subject is missing. Otherwise begin with the actual question and the owner's stated familiarity. Follow their questions until they finish or switch tasks.

The plugin root is two directories above this skill. Follow `references/authority.md`, the consuming repository's instructions and the user's scope.

## Establish the model

1. Read the connected sources needed for the question. For existing code, identify the checkout and revision, follow the normal entry point through relevant code and configuration, and cite file paths and lines. Label uncommitted observations with their actual status. A commit citation cannot prove changed working-tree bytes. For a proposed design or general concept, use the supplied brief, concrete examples or relevant authoritative documentation. Keep observed behavior, interpretation, proposals and unknowns distinct. A missing source leaves the affected relationship unresolved.
2. Show one focused visual in the first substantive explanation. Choose a real or explicitly hypothetical example and trace the main path, including the direction of calls, data or transitions. Explain what happens in plain terms beside the visual. Choose a component map for boundaries, a sequence diagram for calls and returns, a state or flow diagram for branching, or a comparison table or chart for a trade-off. Keep it legible and provide a short equivalent text description.
3. Invite the owner to choose where to zoom in or what to question next. Answer the follow-up with the relevant evidence and another focused visual when it helps: trace a failure path, a competing design, a state transition or a concrete prediction. Explain trade-offs using values or constraints the evidence supports. Mark hypothetical alternatives and unknown behavior clearly. Never invent a return, retry, fallback, timing or dependency. An occasional prediction question can help the owner reason through the example; explain its answer when asked. Let the owner skip details, change depth or finish without a fixed lesson sequence.

## Render the visual

- Use a host-supported rendered inline diagram or visual artifact when available. Choose the simplest view that answers the question. Verify that it is viewable and inspect labels, arrow direction, reading order and the explanatory text. An unrendered Mermaid block is diagram source, not a rendered visual.
- For complex or expressly requested interactive exploration, reuse the bundled [Archify renderer](../../vendor/archify/README.md) when its prerequisites, evidence requirements and local artifact delivery are available. Follow its source-linked authoring and validation instructions. Repository-backed views require a matching credential-free origin, an available pinned commit and evidence from that committed revision. For missing origins, unavailable revisions or behavior dependent on uncommitted bytes, use an accurate alternative visual and describe its evidence boundary. Never invent a repository identity or attribute changed bytes to a commit.
- Keep an Archify candidate and its validated offline HTML together. If the renderer requires a repository-relative output, use a temporary checkout of the pinned revision with a matching origin only when permitted and host capacity allows. Otherwise choose another visual method. Do not write temporary visual files into the owner's project checkout. For an expressly requested editable draw.io export, follow the existing [diagram procedure](../../references/diagram.md).
- On hosts without inline rendering, use the host's supported local artifact delivery for a viewable rendered visual. When no renderer or viewable artifact route is available, show an ordered text diagram with arrows or indentation and state the actual limitation. Keep explaining the question when rendering fails. Never claim rendered success for a failed or inaccessible artifact, or supply an external hosting link without authority.
- Use a fresh local artifact or temporary directory outside the project for each visual attempt. Preserve earlier outputs on failure and use a new unused path for a retry or further view. Local outputs remain ordinary files after a plugin rollback.

## Preserve the learning boundary

Use source reads and safe non-mutating observations. Do not execute unfamiliar project code or alter the repository, index, tracker, feature status or running systems. Illustrate live failure scenarios with safe hypothetical examples or existing observations. Keep credentials, private keys, credential-bearing URL components, sensitive log values and unrelated private data out of replies, summaries, diagram candidates, generated pages and every delivered artifact. Cite safe references without reproducing sensitive values. Temporary local generation is permitted by the learning request; a durable repository write or publication requires its ordinary procedure and authority.

When the owner finishes, answer any remaining question. On request, return a short copyable summary with the learned model, evidence, assumptions, actual owner decisions and open questions. Reuse it for a later investigation or specification only when requested, entering that operation's ordinary procedure. The discussion itself does not accept a specification. An unrelated later turn follows its ordinary route; another deep dive requires a fresh express request.
