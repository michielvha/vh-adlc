---
status: in-progress
status_description: "Implementation started on the approved local promo-video workflow."
issue: null
branch: feat/promo-video-workflow
goal: "A vh-adlc user can turn approved product footage and a short brief into an editable, reviewable launch video on their own machine."
covers:
  - plugins/vh-adlc/skills/vh-adlc-promo-video/
  - plugins/vh-adlc/references/lifecycle.md
  - docs/reference/operations.md
  - docs/reference/compatibility.md
  - docs/user-guides/workflows.md
  - tests/vh-adlc/check.test.ts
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

A plain editing recipe is enough to place clips on a timeline. A versioned manifest and a small local verifier make it possible to revise a claim, replay the export, and compare the artifact with the brief. Codex Capture documents recording and a Cirro screenplay editor that exports VP9 WebM. Where the requested edit fits a native screenplay, use the native editor and convert the result to H.264 MP4 locally. The portable brief, manifest, and evidence review belong in vh-adlc. Use the local adapter for imported media where the native editor is unavailable or cannot reproduce the manifest.

## Scope

- An opt-in operation for local product promos using approved captures. Preview, verify and describe the output in a local review bundle.
- One self-hosted application pilot and one second example with different source media and styling.
- Publishing, credential handling, automated app seeding, social scheduling and PR demonstration capture are separate work. The workflow does not change `ship` or require new dependencies for existing vh-adlc operations.

## Design

- Keep launch copy and review steps in the skill. Put durations, media paths, accessible captions, evidence ranges, focus areas, theme assets and the closing action in a versioned manifest. Accept video and stills. Verify that every resolved media and theme file stays inside the approved input directory when opened, including files reached through symlinks. Report missing tools and unsupported media before rendering.
- Use native capture where it works. Native capture and editing are documented for Codex with the Capture plugin. A matching native export route has yet to be verified here for Claude Code, VS Code Local chat or Antigravity. At implementation, record actual installed capability on each supported host before routing. Document installation and recovery for the local FFmpeg adapter. Retire that adapter on a host once the native route can replay the same approved manifest and provide a verified review bundle. A host without export support can still prepare the brief and review supplied footage.
- Register the skill as a standalone content operation. Include it through the ordinary vh-adlc plugin packaging and release checks. From an installed candidate, the user invokes `vh-adlc-promo-video`, with the host's normal skill prefix where applicable. Existing operations and installed settings require no migration.
- Extract the review frames from the exported MP4 and record the time of each. Document the source for every public claim, including when a still shows a seeded result. Watch each cut at normal speed at both sizes. If the caption or evidence is unreadable, mark the cut as needing revision and identify the scene.
- Render and verify the whole bundle in a temporary directory on the destination filesystem. Publish the directory as one rename under a destination lock. Refuse an existing destination and report where its bundle lives. A failed placement or a collision leaves the previous complete bundle available. Retrying uses a fresh temporary directory and a free destination.

## Acceptance Criteria

- [ ] AC-01: A user can invoke the workflow from an installed candidate and follow its instructions from an approved brief and local media to a 1080p H.264 MP4, an editable manifest and frames extracted from the export.
- [ ] AC-02: A user can reuse the same operation for a second product by changing only the manifest and media. Both examples state which product evidence backs each claim.
- [ ] AC-03: Missing or unsafe inputs and a failed export produce an actionable error. A previous verified export remains available.
- [ ] AC-04: A cut marked ready has readable captions and legible claim-bearing UI at normal speed at both playback sizes. The local bundle identifies scenes that need revision.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Discover and invoke the content operation from an installed candidate. Follow its documented entry point with the media fixture. Decode the clip and assert H.264, dimensions, frame timing and zero audio streams. Compare the review images with frames decoded from the MP4 at the declared times. Change a caption in the supplied manifest, rerender, and verify that the changed caption appears. |
| AC-02 | Run the Stackweaver pilot and a separate brief through the same operation. Include an imported clip with an observable interaction inside the selected trim. Verify the interaction and its source time in the export. Rehearse the imported clip path with the native integration unavailable. |
| AC-03 | Check a missing file, an escape path, an in-root symlink pointing outside, an unsupported manifest version, a failed encoder, a failed final placement and two exports to the same destination. Verify the original bundle hash after the failures and verify that one complete bundle wins the race. |
| AC-04 | Watch both exported cuts at normal speed at 1920 and 640 pixels wide. Verify that the caption holds long enough to read, that each claim-bearing UI detail is legible, and that an unreadable fixture scene is marked for revision. Rehearse export and review with the network disabled. |

## Tasks

- [ ] T1 `plugins/vh-adlc/skills/vh-adlc-promo-video/scripts/` and `tests/vh-adlc/promo-video/` - add fixture checks that reject an unsafe media path, preserve an existing bundle, and prove that concurrent final placement produces one complete bundle; implement the manifest preflight and atomic bundle placement so those checks pass (AC-03)
- [ ] T2 `plugins/vh-adlc/skills/vh-adlc-promo-video/scripts/` and `tests/vh-adlc/promo-video/` - prove a mixed still and motion export, exact decoded review frames and changed-caption replay; implement the local renderer and evidence bundle so the fixture passes without a native editor (AC-01, AC-02)
- [ ] T3 `plugins/vh-adlc/skills/vh-adlc-promo-video/SKILL.md`, `plugins/vh-adlc/references/lifecycle.md`, `docs/reference/operations.md`, `docs/reference/compatibility.md`, `docs/user-guides/workflows.md` and `tests/vh-adlc/check.test.ts` - expose the installed content operation, document native capture and local render, and check discovery and the ready-versus-revision handoff in the candidate package (AC-01, AC-04)
- [ ] T4 `tests/vh-adlc/promo-video/` and this document - run both example cuts from separate briefs, verify the installed entry point and local replay, and record small and full playback review evidence (AC-01, AC-02, AC-04)

## Open Questions

None identified for the local first version.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29 | R-1 | spec | `6daa7bd2c0a6a03a5204d34cf078b409971e869a` | gpt-6.2-sol | procedural | Seven should-fix findings addressed in this draft |
| 2026-12-29 | R-1 | spec | `3cdc9ac91562e3cb6161f99dbaa07e3abbdfaff4` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, AC-03 and its Test Plan row
EVIDENCE: `docs/specs/promo-video.md:42,51,60` requires media beneath the input directory and tests a path outside it. A renderer that checks only the written path passes that case while accepting an in-root symlink to a private screenshot outside the approved inputs. The screenshot could then appear in the launch bundle.
PROPOSAL: Require every resolved media and theme asset to stay within the approved input directory when opened. Add a fixture that verifies an out-of-root symlink is rejected before rendering.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, AC-03 and its Test Plan row
EVIDENCE: `docs/specs/promo-video.md:45,60` promises to preserve previous verified artifacts during failed or concurrent exports. A renderer that stages in a temporary directory, then copies files individually into an existing bundle, passes all four cases if the failing encoder exits before the copy. A failure during the copy or two jobs writing to the same destination can leave the prior manifest, video and review frames mixed or incomplete.
PROPOSAL: Define how the whole bundle becomes visible and what happens when two jobs select the same destination. Test a failure during final placement and a same-destination collision, checking that the previous complete bundle remains available.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Design, AC-01 and AC-04 Test Plan rows
EVIDENCE: `docs/specs/promo-video.md:32,43` leaves the native and fallback paths to a generic capability check. Codex Capture's `create-demo-video/SKILL.md:31-36,143-145` documents Cirro screenplay rendering and frame previews, with VP9/WebM output. AC-01 requires H.264 MP4. The spec leaves open whether that gap calls for format conversion or a second editing pipeline. It also leaves out the capability check for Claude Code, VS Code Local and Antigravity, which the repository documents as plugin hosts, and gives no condition for retiring the fallback. The listed proofs can pass using FFmpeg alone on a prepared machine.
PROPOSAL: Record which supported hosts can capture, edit and export locally, and name the missing capability that justifies each fallback and the condition for retiring it. Document setup and recovery for the supported local path, and prove that an imported clip can be edited and exported with the native integration unavailable.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Design, AC-01 and its Test Plan row
EVIDENCE: `docs/specs/promo-video.md:24,32,49,58` promises an editable recipe and frames taken from the export. A command can pass the listed checks by producing a decodable 1080p VP9 MP4, writing a manifest it never reads, and handing off loadable pre-render images. The row checks dimensions, timing, audio and image loading, but leaves codec, frame provenance and edit replay unproved.
PROPOSAL: Check the video codec and compare the review images with frames decoded from the finished MP4 at the declared times. Change a caption or crop in the delivered manifest, rerun the documented command, and verify that the change appears in the new export.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design, AC-01 and AC-02 Test Plan rows
EVIDENCE: `docs/specs/promo-video.md:26,42,44` promises stills and recorded interactions. The pilot README at `/home/m/code/stackweaver-promo-video/v2/README.md` identifies the Stackweaver inputs as stills. Neither proof requires the synthetic fixture or second example to contain a moving clip. A still-only renderer can therefore pass both rows.
PROPOSAL: Require one example to import a moving clip and verify that the selected time range preserves an observable interaction from the source.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Design, AC-04 and its Test Plan row
EVIDENCE: `docs/specs/promo-video.md:24,30,44,52,61` identifies unreadable UI detail as part of the pilot failure, but the criterion and row can pass when a bundle records that captions or UI detail were unreadable at 640 pixels and still hands off the export as ready. It can also pass a frame-only review that misses a caption disappearing before it can be read.
PROPOSAL: Review the exported cuts at normal playback speed at both sizes. Require readable captions and legible claim-bearing UI detail for a cut marked ready, and record unresolved failures in the handoff.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design, AC-01 and its Test Plan row
EVIDENCE: `tests/vh-adlc/check.test.ts:410-416` rejects any skill directory outside its declared operation lists. The proposed new skill can pass the media fixture via a source-tree command while failing the package check or remaining unavailable through normal installed invocation. The spec does not identify how the skill enters the released plugin or require proof from an installed package.
PROPOSAL: Name the operation category and the plugin release path. Prove discovery and the documented entry point from an installed candidate package.

## Sources

- [Review queue and PR demos from verification runs](https://github.com/michielvha/vh-adlc/issues/118) tracks a separate PR evidence workflow.
- [Stackweaver product tour captures](https://github.com/vhco-pro/stackweaver-site/tree/main/landing-tour) are the approved product evidence used for the pilot.
