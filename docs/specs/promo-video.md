---
status: draft
status_description: "Proposed from the Stackweaver launch-video pilot. Independent review and acceptance are pending."
issue: null
goal: "A vh-adlc user can turn approved product footage and a short brief into an editable, reviewable launch video on their own machine."
covers:
  - plugins/vh-adlc/skills/vh-adlc-promo-video/
  - plugins/vh-adlc/references/lifecycle.md
  - docs/reference/operations.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/promo-video/
---

# Plan: Product launch videos

Add a local workflow for making a short launch video from product evidence. Stackweaver supplies the first example. A second example with different assets proves that another project can use the same commands.

## Context

### Owner summary

Give a developer one entry point for turning a brief and approved captures into a review bundle. Ask for the audience, action to show, claim each shot supports, and destination. Use the existing capture tools where the harness supports them. The developer can also bring their own recording.

Keep the edit as an open, versioned scene manifest. It records the source, crop, timing, captions and call to action. Produce an MP4 and a small set of frames taken from that MP4 so the developer can review the result at the size viewers will actually see. A 1080p file alone does not establish that the text or UI is readable.

The launch cut and recipe stay local. The owner reviews the claims and decides where to publish. The workflow never needs a signed-in browser or product API credentials to edit an imported clip. The proposed first version handles silent, captioned, horizontal clips. It can include stills and recorded interactions, with the evidence type stated in the brief.

### Background

The first Stackweaver film decoded as 1920 × 1080 at 30 fps, but the owner rejected the visual quality. Its evidence occupied part of a split layout and its narrative was a feature list. A person using vh-adlc for a second product would otherwise have to reconstruct the scene and export commands by hand.

A plain editing recipe is enough to place clips on a timeline. A versioned manifest and a small local verifier make it possible to revise a claim, replay the export, and compare the actual artifact with the brief. Codex already offers capture and demo editing. Use that capability for recording and ordinary edits when available. Put the portable brief, manifest, and release copy review in vh-adlc. Use a host-local renderer only where the existing editor cannot consume the approved manifest or export the requested bundle.

## Scope

- An opt-in operation for local product promos using approved captures. Preview, verify and describe the output in a local review bundle.
- One self-hosted application pilot and one second example with different source media and styling.
- Publishing, credential handling, automated app seeding, social scheduling and PR demonstration capture are separate work. The workflow does not change `ship` or require new dependencies for existing vh-adlc operations.

## Design

- Keep launch copy and review steps in the skill. Put durations, media paths, accessible captions, evidence ranges, focus areas, theme assets and the closing action in a versioned manifest. Allow actual video and stills. Use duration bounds and local paths beneath the input directory. Report missing tools and unsupported media before rendering.
- Use a native capture integration on a supported host when fresh footage is available. The edit path also accepts existing files. When a host cannot render the approved manifest locally, route to an explicitly selected FFmpeg-based local adapter with a pinned, documented dependency interface. Hosts with neither capability can still produce the brief and review a supplied export.
- Preview the important frames at 1080p and a small playback size. Document the source for every public claim, including when a still shows a seeded result. A timeline may show an observed interaction or guide attention to a point on screen. It cannot turn a still into proof that an action took place.
- Render into a separate temporary directory. Decode the complete output and verify format, duration, resolution and audio streams. Move the verified bundle into place only after success, with an explicit destination. Failed or concurrent exports keep prior verified artifacts intact. Retrying creates a new temporary directory. The operation has no migration and leaves existing workflows as installed.

## Acceptance Criteria

- [ ] AC-01: A user can follow the documented command from an approved brief and local media to a 1080p H.264 MP4, a manifest and frames extracted from the export.
- [ ] AC-02: A user can reuse the same operation for a second product by changing only the manifest and media. Both examples state which product evidence backs each claim.
- [ ] AC-03: Missing or unsafe inputs and a failed export produce an actionable error. A previous verified export remains available.
- [ ] AC-04: The review bundle records which footage, captions and UI detail were checked at small and full playback sizes. No remote publish action is needed to finish a review.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Follow the documented entry point with the checked-in synthetic fixture. Decode the exported clip with FFmpeg, verify dimensions, frame timing and zero audio streams, and load the review images. |
| AC-02 | Reuse the same entry point with the Stackweaver pilot and a second independent brief. Compare each export with its own media and claim sources. |
| AC-03 | Run fixture cases with a missing file, a path outside the input root, an unsupported manifest version and a failing encoder. Verify the existing artifact hash and report each error. |
| AC-04 | Review the two exports against the briefs at 1920 and 640 pixels wide. Verify that the local command completes with network disabled and test that the review handoff contains the recorded outcomes. |

## Tasks

None yet. Tasks follow acceptance.

## Open Questions

None identified for the local first version.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [Review queue and PR demos from verification runs](https://github.com/michielvha/vh-adlc/issues/118) tracks a separate PR evidence workflow.
- [Stackweaver product tour captures](https://github.com/vhco-pro/stackweaver-site/tree/main/landing-tour) are the approved product evidence used for the pilot.
