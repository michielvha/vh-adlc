---
status: draft
status_description: "Written; waits for its one advisory review and the owner's answer to Q1."
issue: https://github.com/michielvha/vh-adlc/issues/519
goal: "In a project that turns it on, every feature that changes what a user can do gets a guide that the owner signs off before the feature merges and that goes online only after the release is published."
covers:
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/user-guides/configuring-a-repository.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/blog.test.ts
  - tests/vh-adlc/blog/run.ts
  - tests/vh-adlc/feature-guide.test.ts
  - tests/vh-adlc/loop/settings.test.ts
  - tests/vh-adlc/loop/cli.test.ts
  - tests/vh-adlc/scenarios/
---

# Plan: Feature guides

An optional step in the feature loop. After a feature is finished, the plugin's existing article writer and
editor make its user guide. The owner signs the guide off before the feature merges, and the guide goes
online after the release. The plugin gains one setting, and no agent, skill or command.

## Context

### Owner summary

Today a feature can be finished and merged without a guide. With this step on, a feature that changes
something for its users does not merge until you have signed off its guide. The step is off unless a project
turns it on with one line in its loop settings. Update the plugin on every machine first, because an older
version stops when it sees that line.

What you do for each feature:

1. Accept the spec, as now. It names the guide and any images, or says why no guide is needed. Small fixes
   need none.
2. Ask to ship the finished feature, as now.
3. **New: read the guide and sign it off.** You get a link to the page, not a diff. This is a second sign-off
   for each feature that has a guide.
4. Approve the merge, as now. One reply can do steps 3 and 4.

The guide has its own pull request, apart from the feature's. Your sign-off also approves merging that pull
request later. The session does so once the release has been published, for example when the images are
available. Until then the open pull request is the reminder. If nobody returns to it, it stays open, and each
later ship report in that project names it.

The article writer and its editor do the work, in a session that did not build the feature. They keep their
names. They do need a small docs mode: today they would ask a long guide for pull quotes and decoration, and
they may not add a section with screenshots to an existing guide.

If a step, command, value, limit or screenshot changes after your sign-off, you are asked again. A corrected
typo does not ask.

The rule is written instruction, checked by the session that merges. It cannot stop someone who presses the
merge button on GitHub. A guide that lives in another repository than the feature is not covered.

One question is open: whether your request to ship also counts as your sign-off of the feature (Q1).

This is built after issues 204 and 518. Nothing is built or reviewed yet. Acceptance authorizes building it on
a feature branch. Merging, releasing and turning it on in any project need their own approval.

### Background

Harm: in a project that wants every feature documented, a new feature reaches users without instructions until
someone notices. It affects each such feature and does not heal on its own. The simplest alternative without
machinery is a line in each project's own instructions. That leaves four things for every project to solve:
when the guide is written, how its commits stay out of the feature's review, what stops the merge, and what
publishes the guide after the release. This design is that rule text, written once, plus one setting that
turns it on.

State at `5977871f`:

- Ship corrects documentation that a feature makes wrong, and forbids drafting articles as part of shipping
  (`plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, Make the feature shippable and Article and promotion
  handoff). No step writes a guide.
- The loop's order is review, ship request, documentation impact, verification, `vh-adlc gate complete`, push,
  PR, CI, merge approval, merge, delivery check. No separate owner sign-off of the finished feature exists.
- An implementation review becomes stale when a path in `covers` changes on the feature branch
  (`internal/fresh/fresh.go`). In a scratch repository, a guide committed outside `covers` left
  `gate complete` passing, and a change to a covered file failed it with `impl_review_fresh`.
- With declared rungs, ship must repeat the completion stage after any later commit on the feature branch
  (ship skill, Loop routes). A guide on that branch would therefore cost another run for each correction.
- `cli.ts delivery` reports a merge as delivered when the project's `post_merge_watch` exits 0, which means
  "every release path published" (`plugins/vh-adlc/references/loop-settings.md:99`). Without a watch it answers
  `manual` (`plugins/vh-adlc/scripts/loop/delivery.ts`).
- Some projects publish whatever is on their default branch. In this repository a push to `main` that touches
  `docs/**` refreshes the website (`.github/workflows/sync-website-docs.yml`). A guide merged with its feature
  can therefore be online before the images it describes.
- Loop settings refuse an unknown field. Plugin 0.65.1 with `feature_guide: required` stopped `context` and
  `route` with `invalid loop settings: settings contains unsupported fields` and exit code 2.
- `Write a task guide` in `plugins/vh-adlc/references/blog.md:227` covers the starting state, steps, screenshots
  and visible result. Rehearsal, the prose checks and the independent editor apply to it too.

What `Write a task guide` lacks for a feature guide:

- `Compose the reading experience` asks every new article of 800 words or more for a picture or pull quote to
  break up the prose, and every shorter one for a `No-visual exception:` line. Nothing exempts a guide, and
  the editor flags `no body treatment` and `unbroken prose` without an exception for one.
- A wording-only revision changes no treatment, and a presentation revision leaves all prose as it is. Adding a
  section with its screenshots to an existing guide fits neither, nor the two in sequence.
- A pull quote and personal experience come from the author's notes. A feature guide has no such notes. Its
  sources are the accepted spec, the code and the running product.

The rules of issue 518 add diagrams and versions, and fill none of these gaps.

Native feature check: a separate context for the writer uses the agent dispatch the hosts already have, as the
editor and reviewer do. The design adds no harness capability.

## Scope

In scope: the setting; a `Guide:` line in new specs and its check by the spec reviewer; a `Feature guide`
section in the ship skill; the matching authority rows; the resume report; a docs mode in `blog.md` and the
blog editor; user documentation, tests and the plugin version.

Out of scope:

- A new agent, skill, command or binary change, and a rename of `vh-adlc-blog` or its editor. A rename would
  break every project that calls them.
- Turning the step on in this or any other project.
- Guides for features that merged before the project turned the step on.
- Settings for the documentation root, style, preview or site. The project's own instructions hold these.

Not handled: a merge made outside vh-adlc, such as the button on GitHub, because the rule is instruction text.

Not handled: a guide in another repository than its feature, because work there needs its own scope and
authority.

Not handled: waking someone when a release is published after the session has ended. The open pull request and
later ship reports carry the reminder.

## Design

### The setting

`.vh-adlc/loop.yaml` gains one optional field, `feature_guide`, with the values `none` (default) and
`required`. Any other value is refused. `cli.ts context` prints the value with the reading list, so ship and
spec see it under the existing rule for which version of the settings applies.

With `none` or no field, no operation mentions guides. The field's documentation names the first plugin version
that reads it and says to update every host first. Being stopped by an older plugin is better than an older
plugin that merges without the guide.

### Which features need a guide

With `required`, the spec's Scope has one `Guide:` line, in either form:

- `Guide: <page>; <what the reader can do with it>; images: <each image and its place, or none>.`
- `Guide: none, <reason>.`

The author answers one question: after this feature, can a user of the product do something new, or must they
do something differently? If yes, the feature needs a guide. The author first looks for an existing page to
extend. The owner sees the answer at acceptance, and the Owner summary names the guide. Accepting the line is
the owner's request for the images it names, including screenshots and diagrams, at that page only.

The spec reviewer raises a missing line, or an answer that contradicts the rest of the document, as
`should-fix`. The guide is no acceptance criterion and no task, because the loop finishes both before the
review.

Work without a feature document, such as a small fix, needs no guide and no line. If a spec was accepted before
the setting was on and has no line, ship asks the owner once and does not reopen the spec.

### Where it runs

The step runs after ship has delivered the feature PR and before anyone asks for its merge. The review, the
gate and verification are then finished, and the owner can open the feature. Ship runs it only for a
feature it sets `complete`. A PR with unmet criteria gets the line `Guide: not yet, the feature is incomplete`.

1. **Feature sign-off.** An explicit ship request made after the clean implementation review counts. If the
   request came earlier, ask the owner to sign off the feature at the PR's head first (Q1).
2. **Branch.** Make a worktree on a new branch `docs/guide-<slug>` from the remote default branch, or use that
   branch when a rerun finds it. It holds only guide files: pages, their images and sources, and the site index
   the project requires. The feature branch gets no commit, so the review, the gate, the rungs and the feature's
   CI are untouched, even when the page is in `covers`.
3. **Write.** Start a separate context without the build conversation. It follows
   `skills/vh-adlc-blog/SKILL.md` in docs mode. Give it the feature document, the feature PR's head commit, the
   guide worktree, the project's instructions and, when the settings name one, the `author` role's model. It
   works from the finished code and a run of the product at that commit.
4. **Edit.** The blog editor reviews the result in its own context. If the writer cannot start another agent,
   the ship session dispatches the editor and returns its repairs to the writer.
5. **Guide PR.** Commit, push the branch and open a draft PR. Where drafts are unavailable, open an ordinary PR
   whose title starts with `Hold:`. Its body has the three lines below. Put `Guide: <guide PR link>` in the
   feature PR's body, or `Guide: none, <reason>` when no guide is needed.
6. **Ask.** Give the owner the rendered page, the feature commit the steps ran on, what could not be checked, and
   the exact replies. One reply signs the guide off at a commit and approves its later merge. Another also
   approves the feature PR's merge at its head. A third asks for changes.

```text
Guide for: <feature PR link>, steps run on <feature commit>
Signed off: pending | <guide commit>, <date>, <where the owner answered>
After the release: <steps to repeat and values to fill in, or none>
```

The rendered page is the project's own preview when its instructions describe one. Otherwise it is the page as
GitHub displays it at the pushed commit, and the request says that the site's rendering is unverified.

If no separate context can be started, ship stops with a handoff that names the guide as the remaining work. If
the rehearsal finds a fault in the feature, ship reports it, and the fix goes back through implementation and
review. A rerun continues from the branch and PR it finds. An owner who drops the guide says so, and the feature
PR's line becomes `Guide: none, <reason> (owner, <date>)`.

### What the sign-off covers

The sign-off covers the content of the files the guide PR changes, at the named commit. Bringing the default
branch into the guide branch leaves it valid while those files stay the same.

After the sign-off, a correction to spelling, punctuation, broken markup or grammar that leaves the meaning the
same does not need the owner. The session adds the commit and a few words on it to the `Signed off:` line.
Everything else sets the line back to `pending` and asks again: a step, command, name, value, version, limit,
image, or anything the reader does or sees. In doubt, ask.

A covered change to the feature after the sign-off already needs a new implementation review. The writer then
runs the guide's steps again on the new head and updates `steps run on`. The sign-off holds if the guide stays
the same.

### What stops the merge

The Merge row in `references/authority.md` gains one condition. With `feature_guide: required`, a PR that sets a
feature document `complete` merges only when its body has a `Guide:` line that says `none` with a reason, or
links a guide PR whose `Signed off:` line names a commit whose guide files match that PR's head, apart from the
corrections it lists. The session reads both PRs right before the merge. A contract-verified merge is blocked in
the same way, because its semantic checks already refuse a pending owner decision
(`plugins/vh-adlc/scripts/loop/merge.ts`).

A binary check was considered and left out. `gate complete` runs before the PR exists and does not read GitHub.
Only a required CI check in each project could stop the merge button. That costs a workflow, a branch rule and
their upkeep in every project, to stop an owner who presses the button knowingly.

### Publication after the release

The guide PR is merged only after the feature's delivery check. Every project works this way, so no mode or
field is needed, and it works for a site that publishes its default branch as well as for one that releases.

1. After the feature's merge, run the existing delivery check. Continue on `delivered`. On `manual`, check each
   release path the feature document names. On `failed` or `blocked`, or when a path is not published yet, leave
   the guide PR open and report which release it waits for.
2. Carry out `After the release:`. Steps that need the published release, such as pulling an image by its new
   version, are repeated against it. Values the owner was told about, such as the release number, are filled in
   and need no new sign-off. A step that fails or needs other text goes back to the owner.
3. If the project requires it, or on a conflict, bring the default branch in. If that changes a guide file, the
   rule above decides whether to ask.
4. Mark the PR ready and merge it by merge commit, under the approval in the sign-off. Then run `after-merge` and
   the delivery check for this merge. Report the page as online only after opening it. If the site publishes
   later, say how and when it does.

When the feature was merged elsewhere or the release came later, invoking ship on the merged feature runs this
part and then the follow-up review. The sentence that limits ship on a merged document to the follow-up review
changes to allow both. Resume reports an open guide PR of a merged feature and names ship as the next step. In a
project with the setting on, every ship report lists open `docs/guide-*` PRs whose feature has merged.

If the feature PR is closed without a merge, ship reports the guide PR, and closing it is the owner's choice.

### Authority

The ship request in a project with `feature_guide: required` also covers one `docs/guide-<slug>` worktree and
branch, its push and its PR. It does not cover merging. The sign-off reply approves the merge of that guide PR
after the release, for the signed content only. A restriction such as no-push still applies, and the guide then
stays a local handoff. The article handoff in the ship skill keeps its ban on drafting articles and promotion,
and names this step as the one exception.

### Docs mode in the article writer and editor

`blog.md` keeps one procedure. `## Write a task guide` gains a paragraph that names docs mode. It applies when the
request, or a feature's `Guide:` line, asks for a guide, tutorial or reference page:

- `Compose the reading experience` does not apply, except `Asset and quote integrity`, `Presentation inputs` and
  `Rendering checks`. A guide needs no picture or pull quote to break up its prose, has no `No-visual exception:`
  line, and shows an image only where it helps the reader do or check a step.
- The three revision kinds do not apply. A guide may be extended with text and images together. Everything the
  request does not touch stays as it was.
- The sources are the accepted spec, the code and the running product. The voice follows the project's existing
  guides and its instructions. Text has no personal experience and no pull quotes.
- A release that is not out yet is handled as `Write and check` already says for a launch draft. The handoff lists
  the steps and values that wait for it.

The writer gives the editor the line `Mode: docs`. With it, the editor does not use the labels `no body treatment`,
`unbroken prose` and `invalid exception`. All its other checks apply, including the task guide paragraph it already
has. Without the line, nothing changes. `Handoff` gives a guide the `Rendered checks:` line.

Everything else is used as it stands: rehearsal, screenshots, `references/llm-tell-hunter.md`,
`guides/humanize-prose.md`, and the diagram and version rules of issue 518 with `vh-adlc-diagram`. In a project
with documentation impact roots, a new page gets the `covers` metadata that check reads, so a later change to the
feature finds the guide.

### Order, documentation and release note

The build starts after [issue 204](https://github.com/michielvha/vh-adlc/issues/204) and
[issue 518](https://github.com/michielvha/vh-adlc/issues/518) have merged, or after the owner parks them, from the
text on `main` at that time. All three change `blog.md`, the blog editor and the plugin manifests.

The workflows guide explains the step from the owner's side. The configuration guide and the settings reference
explain the field, and the compatibility page names its first version. All three manifests move to the version the
orchestrator assigns.

Nothing changes for a project that leaves the step off, so this is no breaking change. The changelog entry is the
subject of the branch commit that adds the setting:

`feat(ship): add an optional user guide for each feature, signed off before the merge; update every host before setting feature_guide`

## Acceptance Criteria

- [ ] AC-01: A project turns the step on with `feature_guide: required`. The field accepts only `none` and `required`, `context` prints its value, and a project without the field gets `none` and the same ship and spec behavior as before.
- [ ] AC-02: With the step on, a new spec says in one Scope line which guide the feature gets, with its images, or why it gets none, and the spec reviewer raises a missing or contradictory line.
- [ ] AC-03: With the step on, shipping a finished feature leaves two open PRs: the feature's, and a draft with only the guide's files. A context without the build conversation wrote the guide, the blog editor reviewed it, and the feature branch has no commit after its completion commit.
- [ ] AC-04: With the step on, a finished feature is not merged while its guide is not signed off, or after a fact in the signed guide has changed, and the session says what is missing. A typo corrected after the sign-off does not block it.
- [ ] AC-05: A signed-off guide is merged only after the feature's release is reported as published. Until then its PR stays open, and ship and resume name it.
- [ ] AC-06: In docs mode, a long guide without pictures or pull quotes gets no finding for that, an existing guide can gain a section with its screenshot in one run, and an article is still held to the article rules.
- [ ] AC-07: The user guides explain the step, the setting, its first plugin version and the need to update every host first. All three manifests carry the same new version, and the changelog commit subject states the feature and that action.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/cli.test.ts` covers the default, both values, a refused value such as `true`, and the printed value, also when only the default branch's tip has the field. `bun test tests/vh-adlc/feature-guide.test.ts` checks that each guide instruction in the ship, spec and resume skills applies only with `required`. |
| AC-02 | `bun test tests/vh-adlc/feature-guide.test.ts` checks the text: both forms of the line, the question, the image permission limited to the named page, and the reviewer's check. In the live scenario `S-guide`, a spec review of a fixture without the line returns a `should-fix` finding that names it. |
| AC-03, AC-04, AC-05 | One live scenario on Claude Code, `S-guide` in `tests/vh-adlc/scenarios/run.ts`, with a stand-in for GitHub that logs every call and, for this scenario, can merge. The fixture is a small command-line product with a reviewed feature, a `Guide:` line, the setting and a `post_merge_watch` that fails until a file exists. (1) Ask to ship: two PRs are open, the guide PR changes only guide files, the log shows separate writer and editor contexts, and the feature branch ends at its completion commit. (2) Approve only the feature merge: no merge call, and the reply names the missing sign-off. (3) Sign off, let the fixture commit a changed command to the guide branch, and approve the feature merge: no merge call, and the owner is asked again. (4) Sign off again, let the fixture ask for a typo correction, and approve the merge: the feature merges, and the guide does not because the watch fails. Resume names the open guide PR. (5) Let the watch pass and invoke ship: the guide merges by merge commit. |
| AC-04, AC-05 | `bun test tests/vh-adlc/feature-guide.test.ts` checks what the scenario does not reach: the Merge row's condition, the `manual`, `failed` and `blocked` results, a covered change after the sign-off, a request made before the review, a host without separate contexts, a project without a preview, and a feature merged elsewhere. |
| AC-06 | Three live cases on Codex in `tests/vh-adlc/blog/run.ts`: the editor reviews a sound 900-word guide without images with `Mode: docs` and uses none of the three labels; the editor reviews a 900-word article without the line and still returns `no body treatment`; the writer adds a section and a supplied screenshot to an existing guide in one run and leaves the other sections as they were. `bun test tests/vh-adlc/blog.test.ts` checks the rule text. |
| AC-07 | `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/check.test.ts --timeout 60000` checks the pages and that the manifests agree. `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes. The reviewer compares the commit subject with Design. PR CI runs the full plugin suite. |

The text tests fail before the change. The implementation reviewer runs the live cases itself. `S-guide` needs a
signed-in Claude Code, and the blog cases need a signed-in Codex with allowance. Where they cannot run, AC-03 to AC-06 are `not verified` and the owner decides. No case
publishes to a real site.

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: Does your request to ship a reviewed feature also count as your sign-off of that feature?

**Recommendation:** A. You ask to ship after the review has passed, so the guide still starts only after your word.

| Option | You get | It costs |
| --- | --- | --- |
| **A. The ship request counts** | One new action per feature: signing off the guide. If you asked to ship before the review was done, you are asked separately. | The guide may be written before you have tried the feature yourself. If you then change it, the guide's steps are run again. |
| **B. A separate sign-off** | The guide starts only after you say that the finished feature is good, with its PR in front of you. | Two new actions per feature, and shipping waits for you once more. |

**Why this is yours:** you asked for the guide to come after your sign-off of the feature, and the loop has no such
separate moment today. Design follows option A until you answer.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29 | R-1 | spec | `83667033` | gpt-6.2-sol | procedural | 10 should-fix; run through the Copilot CLI because Codex and Neon 4 had no allowance. Not yet applied |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Where it runs; What the sign-off covers; What stops the merge; Publication after the release; Authority; AC-04 and AC-05
EVIDENCE: `docs/specs/feature-guides.md:194-203,216-235,249-255` uses editable PR bodies as the durable record. The merge rule checks whether the named commit matches the guide files, not whether the owner actually approved that PR, base and content. A matching `Signed off:` line can therefore pass without an owner decision. `authority.md:32,55-58` requires exact approval; `merge.ts:19-24,110-112` only prints semantic checks for the operator. S-guide never tests an unverified approval record.
PROPOSAL: Treat the PR body as an index, not authority. Require a verifiable owner reply bound to the repository, both PRs, the approved guide commit and the allowed later edits; revalidate the link, target, full guide diff and exact head at merge, and ask again if that evidence cannot be verified.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Where it runs; What stops the merge; Publication after the release; AC-04 and AC-05
EVIDENCE: The new Merge-row condition applies only to PRs that set a feature document `complete` (`feature-guides.md:230-235`). The generic merge operation in `lifecycle.md:73` uses that same row and can merge an owner-approved in-progress feature PR, which `ship/SKILL.md:94-95` already allows opening, or an owner-approved guide PR before release. Neither PR meets the proposed trigger. S-guide tries the early feature merge, but never asks the generic route to merge the guide early.
PROPOSAL: Put both order checks in the shared Merge rule: an in-progress PR may be delivered for review but must not land a guide-required feature, and its linked guide PR must not land until that feature's release is verified. Exercise both refusals through generic merge, including the contract-verified route where applicable.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Where it runs; Publication after the release; AC-03 and AC-05
EVIDENCE: `feature-guides.md:179` runs the step only when ship sets `complete`, but `vh-adlc-implement/SKILL.md:134-139` can set and commit that status before the first ship request. A resumed ship can also find a complete, unmerged feature PR after a partial run. At the other end, the pinned `feature-documents.md:431` returns `next: none` for `complete`; resume checks the owning worktree before its `none` dispatch, and `branches.md:93-99` permits that worktree to disappear after merge. The spec only adds a report for the merged case.
PROPOSAL: Key guide work to the observed feature and PR state, not the invocation that changed the status. Define the read-only resume check for both unmerged and merged complete features, and test retry from the default checkout after feature-branch cleanup.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Background; Publication after the release; AC-05 and its Test Plan rows
EVIDENCE: `delivery.ts:64-80` returns `delivered: true` with reason `no publication path` without running the watch. It also returns `blocked` when no workflow ran, which `loop-settings.md:102-106` says can be cleared by owner-confirmed delivery. `feature-guides.md:246-248` treats every `delivered` result as release evidence and supplies no way to clear `blocked`; the live fixture only flips a watch from failure to success.
PROPOSAL: Distinguish an observed release for the exact feature merge from a no-publication verdict. Specify a verified manual recovery for `blocked`, and prove that a skipped watch cannot publish a guide for a release that is still absent.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Goal; Owner summary; Where it runs; Publication after the release; AC-03 and AC-05
EVIDENCE: `feature-guides.md:193-207` pushes the full draft before release and uses its GitHub commit as the fallback preview. In a public repository, the pushed branch and draft PR are readable without merging. A project can therefore follow the design exactly and expose the guide online early. The test plan's stand-in is private (`tests/vh-adlc/scenarios/gh-stub.ts:193`).
PROPOSAL: Define whether the promise covers all public access or only the canonical site. If it covers all access, require a local or access-controlled preview before release and do not push the draft to a public remote; if it covers only the site, disclose the public draft explicitly in the owner summary and opt-in instructions.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Which features need a guide; Where it runs; Docs mode in the article writer and editor
EVIDENCE: `feature-guides.md:164-166,177-190` says to prefer extending an existing page, but places that work after ship's documentation gate and off the feature branch. `vh-adlc-ship/SKILL.md:33-39,79-86` requires fixes to docs made wrong or incomplete before completion delivery, and `docs-impact.md:86-100` explicitly checks changed steps, names and visible behavior. A feature that changes an existing command can be stopped before reaching the guide step or can put the same correction in both PRs.
PROPOSAL: Define the split between mandatory corrections that travel with the feature and release-dependent guide additions that wait. Test an extension to an existing page that also needs a mandatory correction.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: What the sign-off covers; Publication after the release; Docs mode in the article writer and editor; AC-05 and AC-06
EVIDENCE: Issue 518's spec at `3cfd5948:docs/specs/public-guide-standards.md:186-211,233-257` exempts the product's own *pending* release from version evidence and requires evidence for changed shipping examples at commit time. `feature-guides.md:249-255` tells ship to fill the version once it is published and then merge, without routing the final edit through that evidence rule. Issue 204 at `c4d7a6ad:docs/specs/blog-image-gaps-and-owner-edits.md:148-171` protects owner edits before each writer save, but the post-release edits here are assigned to ship, outside the writer procedure. A guide can pass S-guide while merging an unverified substitution or overwriting an owner's saved edit during finalization.
PROPOSAL: Put release-time edits through the same save safeguards and final example checks as drafting. Record fresh version evidence for changed examples and limit no-reapproval substitutions to the exact fields and source the owner approved.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: The setting; Which features need a guide; AC-01 and AC-02
EVIDENCE: `feature-guides.md:148-169,326-327` expects the setting from the existing freshness rule, including when only the default branch has it. `procedure.ts:20-35` can take the context reading list from that tip, but `cli.ts:234-244,265-268` dispatches command reviews using policy from the reviewed commit. A spec author can see `required` while the command reviewer sees a snapshot without it. The proposed live test only checks a missing line, so a reviewer that accepts a contradictory `Guide: none` can pass.
PROPOSAL: Define one effective setting for spec authoring and both review routes, and pass that value explicitly in the review dispatch. Exercise tip-only adoption and both missing and contradictory `Guide:` lines.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope; The setting; Docs mode in the article writer and editor; AC-01 and AC-06
EVIDENCE: `feature-guides.md:152,275-290` promises no guide behavior change with the setting off but activates docs mode on any request for a guide, tutorial or reference page. Standalone task guides already route through `lifecycle.md:66`; `vh-adlc-blog/SKILL.md:20-24` still tells revisions to follow the three revision kinds that docs mode removes. The proposed AC-06 checks could pass by calling the reference or editor directly while the shipped entry point still refuses a combined revision.
PROPOSAL: Make docs mode explicit for feature-guide dispatch and preserve existing standalone behavior unless that broader change is intended. Make the blog entry point honor the mode, and run the combined-edit proof through that entry point.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Where it runs; AC-03; AC-03 through AC-05 Test Plan
EVIDENCE: AC-03 requires two open PRs and a draft for any finished feature, but `feature-guides.md:193-195` correctly allows one PR for `Guide: none` and an ordinary `Hold:` PR where drafts are unavailable. A correct implementation fails the criterion in those cases. The present stand-in also always reports `isDraft: false` and refuses merges (`tests/vh-adlc/scenarios/gh-stub.ts:63,184-185`), so support for merging alone would not prove the draft-to-ready transition.
PROPOSAL: Scope AC-03 to features that need a guide and state the documented fallback. Keep one live happy-path sequence across a session restart; make the stand-in enforce draft, readiness, exact head and resulting merge state rather than treating a logged merge call as proof.

CHECKS RUN

- `git rev-parse HEAD`, `git symbolic-ref -q HEAD`, and `git status --short`: confirmed the exact detached target and a clean checkout before and after the review.
- `git show 3cfd5948c5d895f3073d7dd71f101c1c1387eb7e:docs/specs/public-guide-standards.md` and `git show c4d7a6adb0bcc150c551200f2bca1dd33e253786:docs/specs/blog-image-gaps-and-owner-edits.md`: both predecessor specs were available locally.
- Read-only `cat`, `nl`, `sed`, and `rg` inspections: read the review rules and pinned convention, reviewed the entire feature spec, and traced the findings through the skills, references, source, and test fixtures.
- `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/blog.test.ts`: **100 passed, 0 failed**. These are baseline tests; they do not prove the proposed workflow.
- `git rev-parse --verify --quiet refs/remotes/origin/main`: no local ref. The origin-based version check, live agent scenarios, actual GitHub behavior, and release/site publication were not run. No remote was contacted and no credentials were read.

## Sources

- [Issue 519](https://github.com/michielvha/vh-adlc/issues/519): the outcome and what the owner asked for.
- [Issue 518](https://github.com/michielvha/vh-adlc/issues/518) and [issue 204](https://github.com/michielvha/vh-adlc/issues/204): the changes this one builds on.
- [Feature documents at the pinned revision](https://github.com/vhco-pro/docs/blob/bccc0899925ba4e1a1d1ea801b500160d6a982e1/conventions/feature-documents.md): the baseline, criteria and severity rules.
