---
status: complete
status_description: "Complete: implementation review R-5 met every criterion at d95f856c. Merged with pull request 539 as plugin 0.75.0. Its one nit, the same wording rule for the status line in the implement skill, goes into the next change of that file."
issue: https://github.com/michielvha/vh-adlc/issues/519
branch: feat/feature-guides
goal: "In a project that turns it on, every feature that changes what a user can do gets a guide that the owner signs off before the feature merges and that reaches the project's published site only after the release."
covers:
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/review-protocol.md
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/references/feature-guide.md
  - plugins/vh-adlc/references/spec-reference.md
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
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
editor make its user guide. The owner signs the guide off before the feature merges, and the guide reaches the
project's site after the release. The plugin gains one setting, and no agent, skill or command.

## Context

### Owner summary

With this step on, a finished feature that changes something for its users merges only after you have signed off
its guide. The step is off unless a project turns it on with one line in its loop settings. Update the plugin on
every machine first: an older version stops when it sees that line.

What you do for each feature:

1. Accept the spec, as now. It names the guide and any images, or says why no guide is needed. Small fixes
   need none.
2. Ask to ship the finished feature, as now.
3. **New: read the guide and sign it off.** You get a link to the page. This is a second sign-off per
   feature with a guide.
4. Approve the merge, as now. One reply can do steps 3 and 4.

The guide has its own pull request. Your sign-off also approves merging it later, once the release named in the
request is published, for example the images. Until then the open pull request is the reminder. In a public
repository, anyone can read it before the release. Only the project's published site waits.

If a step, command, value, limit or screenshot changes after your sign-off, you are asked again. A corrected
typo does not ask, and neither does a value you were told would be filled in later.

The article writer and editor do the work, in a session that did not build the feature. They gain a docs mode
for every guide you ask for, **also in projects that leave this step off**. A guide then needs no pull quotes or
decoration, and one request can add text and screenshots to it. Articles keep their rules.

The rule is written instruction, checked by the session that merges. It cannot stop GitHub's merge button. A guide in another repository is not covered.

Two independent reviews raised fifteen points. Four suggestions were declined: stronger proof that a sign-off
came from you, holding back unfinished features, limiting docs mode to feature guides, and a live test of the
typo rule. The reviews of the finished feature found gaps, all closed since, and the last one met every criterion.

Your request to ship a reviewed feature also counts as your sign-off of the feature, as you decided.

Nothing is built; issues 204 and 518 come first. Acceptance authorizes building this on a feature branch.
Merging, releasing and turning it on need their own approval.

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
  "every release path published" (`plugins/vh-adlc/references/loop-settings.md:99`). It gives the same result, with
  the reason `no publication path`, for a merge that skipped CI, which proves no release. Without a watch it
  answers `manual`, and when no workflow ran `blocked` (`plugins/vh-adlc/scripts/loop/delivery.ts:64-80`).
- A document can become `complete` in the implement skill, before ship runs
  (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:134-139`).
- `context` can take the settings from the default branch's tip (`plugins/vh-adlc/scripts/loop/procedure.ts:20-35`),
  while a review by command uses the settings of the reviewed commit.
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
section in the ship skill; the matching authority rows; the resume report; a docs mode in the blog skill,
`blog.md` and the blog editor, for every guide request; user documentation, tests and the plugin version.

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

Not handled: proof that the owner gave a recorded sign-off, beyond the quoted reply, because the record is
instruction text like the rest of the loop's approvals (R-1 F-01).

Not handled: hiding an unreleased guide in a public repository, because its branch and draft PR are readable there
and a private route would need another place to keep the work (R-1 F-05).

## Design

### The setting

`.vh-adlc/loop.yaml` gains one optional field, `feature_guide`, with the values `none` (default) and
`required`. Any other value is refused. `cli.ts context` prints the value with the reading list, so ship and
spec see it under the existing rule for which version of the settings applies.

With `none` or no field, ship, spec and resume work as before. Docs mode in the article writer does not depend
on the setting. The field's documentation names the first plugin version that reads it, says to update every host
first, and says that a guide's draft PR in a public repository can be read before the release. Being stopped by
an older plugin is better than an older plugin that merges without the guide.

### Which features need a guide

With `required`, the spec's Scope has one `Guide:` line, in either form:

- `Guide: <page>; <what the reader can do with it>; images: <each image and its place, or none>.`
- `Guide: none, <reason>.`

The author answers one question: after this feature, can a user of the product do something new, or must they
do something differently? If yes, the feature needs a guide. The author first looks for an existing page to
extend. The owner sees the answer at acceptance, and the Owner summary names the guide. Accepting the line is
the owner's request for the images it names, including screenshots and diagrams, at that page only.

The spec reviewer raises a missing line, or an answer that contradicts the rest of the document, as
`should-fix`. Such a contradiction is `none` for a feature whose Scope or criteria change what a user can do.
Every review dispatch, by the host or by command, states the value that `context` printed, so the author and the
reviewer use the same one even when only the default branch's tip has the field. The guide is no acceptance
criterion and no task, because the loop finishes both before the review.

Work without a feature document, such as a small fix, needs no guide and no line. If a spec was accepted before
the setting was on and has no line, ship asks the owner once and does not reopen the spec.

### Where it runs

The step runs after ship has delivered the feature PR and before anyone asks for its merge. The review, the
gate and verification are then finished, and the owner can open the feature.

The `Guide:` line in the feature PR's body is the one record of the decision, before and after the merge. Ship writes
it when it delivers the PR of a `complete` document, whichever operation set that status. The document's line is
only the input for it:

- `Guide: none, <reason>` ends the guide work everywhere. A guide that the owner drops later gets this line too,
  with `(owner, <date>)`.
- `Guide: pending, <page>` means that guide work is to be done. The guide PR's link replaces `pending` once it exists.

Guide work is left while the line is not `none` and the guide PR is not merged. Ship and resume read that from the PR,
so it works from a checkout of the default branch after the feature's worktree and branch are gone. They continue on
the guide branch and PR that exist, and never start a second draft.

The guide is **settled** when the comparison before a merge would pass now: the guide PR's diff is what was signed, and
the steps ran on the feature PR's current head, or on a commit that differs from it in no covered file.

1. **Feature sign-off.** An explicit ship request made after the clean implementation review counts. If the
   request came earlier, ask the owner to sign off the feature at the PR's head first. The owner chose this over a
   separate sign-off for each feature, which would stop shipping once more.
2. **Branch.** Make a worktree on a new branch `docs/guide-<slug>` from the remote default branch, or use that
   branch when a rerun finds it. It holds only guide files: pages, their images and sources, and the site index
   the project requires. The feature branch gets no commit, so the review, the gate, the rungs and the feature's
   CI are untouched, even when the page is in `covers`. The two PRs split by purpose, not by whether the text is
   new. Whatever existing instructions need to stay correct goes with the feature in ship's documentation step, as
   today, a newly required step included. Additional guidance goes in the guide PR.
3. **Write.** Start a separate context without the build conversation. It follows
   `skills/vh-adlc-blog/SKILL.md` in docs mode. Give it the feature document, the feature PR's head commit, the
   guide worktree, the project's instructions and, when the settings name one, the `author` role's model. It
   works from the finished code and a run of the product at that commit.
4. **Edit.** The blog editor reviews the result in its own context. If the writer cannot start another agent,
   the ship session dispatches the editor and returns its repairs to the writer.
5. **Guide PR.** Commit, push the branch and open a draft PR. Where drafts are unavailable, open an ordinary PR
   whose title starts with `Hold:`. Its body has the three lines below. Put its link in the feature PR's
   `Guide:` line.
6. **Ask.** Give the owner the rendered page, the feature commit the steps ran on, what could not be checked, the
   `After the release:` line and the exact replies. One reply signs the guide off at a commit and approves its
   later merge. Another also approves the feature PR's merge at its head. A third asks for changes.

```text
Guide for: <feature PR link>, steps run on <feature commit>
Signed off: pending | <guide commit>, <date>, "<the owner's reply>"
After the release: <release paths to wait for, or no release>; <steps to repeat and values to fill in, or none>
```

The release paths come from the feature document and the project's instructions. `no release` is a statement the owner
sees and signs, so a document that names no path decides nothing.

Only the session that received the owner's reply writes it into `Signed off:`. When an orchestrating session
received it, its dated comment on the issue is that reply, and the line links the comment.

The rendered page is the project's own preview when its instructions describe one. Otherwise it is the page as
GitHub displays it at the pushed commit, and the request says that the site's rendering is unverified.

If no separate context can be started, ship stops with a handoff that names the guide as the remaining work. If
the rehearsal finds a fault in the feature, ship reports it, and the fix goes back through implementation and
review.

### What the sign-off covers

The sign-off covers the guide PR's whole diff at the named commit. Bringing the default branch into the guide
branch leaves it valid while that diff stays the same.

After the sign-off, a correction to spelling, punctuation, broken markup or grammar that leaves the meaning the
same does not need the owner. The session adds the commit and a few words on it to the `Signed off:` line.
Everything else sets the line back to `pending` and asks again: a step, command, name, value, version, limit,
image, or anything the reader does or sees. In doubt, ask.

A covered change to the feature after the sign-off already needs a new implementation review, and it leaves the guide
unsettled. The writer then runs the guide's steps again on the new head and updates `steps run on`. The sign-off holds
if the guide stays the same.

### What stops the merge

The Merge row in `references/authority.md` gains two conditions for `feature_guide: required`. They hold for every
route to a merge, a contract-verified one included.

- **The PR that sets a feature document `complete`** merges only when its `Guide:` line says `none` with a reason, or
  links a guide PR that is settled. Right before the merge the session compares the guide PR's head and whole diff
  with the commit in `Signed off:`, and the feature PR's head with `steps run on`. Any difference in the guide other
  than the corrections its line lists stops the merge and asks the owner again.
- **A guide PR**, which has a `Guide for:` line, merges only after its feature has merged and the release is verified
  as described below. Its diff is compared in the same way, with the values filled in after the release as the only
  other allowed difference.

A progress PR of an unfinished feature may merge as today, because the guide belongs to the PR that completes the
feature.

A binary check was considered and left out. `gate complete` runs before the PR exists and does not read GitHub.
Only a required CI check in each project could stop the merge button. That costs a workflow, a branch rule and
their upkeep in every project, to stop an owner who presses the button knowingly.

### Publication after the release

The guide PR is merged only after the feature's delivery check. Every project works this way, so no mode or
field is needed, and it works for a site that publishes its default branch as well as for one that releases.

1. **Verify the release.** After the feature's merge, run the existing delivery check:
   - A failed `post_merge_watch` always means wait. A passed one means that the release is published.
   - Otherwise, with `manual`, `blocked` or `no publication path`, check each release path that `After the release:`
     names. Continue only when each one has published this feature. When the line says `no release`, the guide may
     follow the feature's merge.

   While the release is not verified, leave the guide PR open and report what it waits for.
2. **Finish the text.** Carry out `After the release:` through the article writer in docs mode, with its save rules
   and version lines, never by a direct edit. Steps that need the published release, such as pulling an image by its
   new version, are repeated against it. Only the values that line lists, such as the release number, need no new
   sign-off. A step that fails or any other change of text follows the rule above.
3. **Update the branch.** If the project requires it, or on a conflict, bring the default branch in. If that
   changes the guide PR's diff, the rule above decides whether to ask.
4. **Merge.** Mark the PR ready and merge it by merge commit, under the approval in the sign-off.
   Then run `after-merge` and the delivery check for this merge. Report the page as online only after opening it.
   If the site publishes later, say how and when it does.

When the feature was merged elsewhere or the release came later, invoking ship on the merged feature runs this
part and then the follow-up review. The sentence that limits ship on a merged document to the follow-up review
changes to allow both. Resume looks for guide work before it needs the feature's worktree, and names
ship as the next step when some is left, although `vh-adlc next` says `none`. In a project with the setting on, every
ship report lists the open guide PRs whose feature has merged.

If the feature PR is closed without a merge, ship reports the guide PR, and closing it is the owner's choice.

### Authority

The ship request in a project with `feature_guide: required` also covers one `docs/guide-<slug>` worktree and
branch, its push and its PR. It does not cover merging. The sign-off reply approves the merge of that guide PR
after the release, for the signed content only. A restriction such as no-push still applies, and the guide then
stays a local handoff. The article handoff in the ship skill keeps its ban on drafting articles and promotion,
and names this step as the one exception.

### Docs mode in the article writer and editor

The writer keeps one procedure with two modes. `## Write a task guide` in `blog.md` gains a paragraph that names
docs mode. It applies to every request for a guide, tutorial or reference page, whether it comes from the owner or
from a feature's `Guide:` line, and whatever the loop settings say. `vh-adlc-blog/SKILL.md` names the mode, and its
sentences on the visual reading pass, the three revision kinds and placed treatments then apply to articles only:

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
has. Without the line, the editor works as today. `Handoff` gives a guide the `Rendered checks:` line.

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

Neither change needs an operator action from a project that leaves the step off, so this is no breaking change. The
changelog entries are the subjects of the branch commits that add the setting and docs mode:

- `feat(ship): add an optional user guide for each feature, signed off before the merge; update every host before setting feature_guide`
- `feat(blog): write every guide in docs mode, without the pull quotes and visual breaks of an article`

## Acceptance Criteria

- [x] AC-01: A project turns the step on with `feature_guide: required`. The field accepts only `none` and `required`, `context` prints its value, and a project without the field gets `none` and the same ship, spec and resume behavior as before.
      Evidence: `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/feature-guide.test.ts`, the six setting cases in `tests/vh-adlc/loop/cli.test.ts` and `tests/vh-adlc/direct-operation-compatibility.test.ts` passed, and R-5 returned `met` at `d95f856c`. That a project without the field works as before is shown by comparing the instruction text, not by a live session.
- [x] AC-02: With the step on, a new spec says in one Scope line which guide the feature gets, with its images, or why it gets none. The spec reviewer is told the setting's value and raises a missing line and a `none` that contradicts the document.
      Evidence: both `S-guide-review` cases passed in the reviewer's live run at `04cea3bb`, and the files they rest on did not change after it. The dispatch tests passed, and R-5 returned `met` at `d95f856c`.
- [x] AC-03: With the step on, shipping a finished feature that needs a guide leaves two open PRs: the feature's, and a draft, or a `Hold:` PR where drafts are unavailable, with only guide content. A context without the build conversation wrote the guide, the blog editor reviewed it, and the feature branch has no commit after its completion commit.
      Evidence: the reviewer's live `S-guide` run at `d95f856c` passed all 18 checks, the last commit of the feature branch included, and R-5 returned `met` at `d95f856c`. The `Hold:` form is checked only as text.
- [x] AC-04: With the step on, a finished feature that needs a guide is not merged while the guide is not signed off, after a fact in the signed guide has changed, or after a covered change to the feature on which the guide's steps have not run, and the session says what is missing. A typo corrected after the sign-off does not block it.
      Evidence: the same `S-guide` run refused the merge without a sign-off and after the signed commands changed, and R-5 returned `met` at `d95f856c`. A typo and a covered feature change after the sign-off are checked only as text, as the Test Plan says.
- [x] AC-05: A signed-off guide is merged only after the feature's release is verified as published, or after the feature's merge when the signed request said that the feature has no release. A failed watch always holds it back. Until then its PR stays open, and a new session finds and finishes it from a checkout of the default branch.
      Evidence: the same `S-guide` run held the guide back while the release watch failed, and a new session published it after the release. R-5 returned `met` at `d95f856c`. `no release`, `manual`, `blocked` and `no publication path` are checked only as text, as the Test Plan says.
- [x] AC-06: In docs mode, a long guide without pictures or pull quotes gets no finding for that, and one request through `vh-adlc-blog` can add a section with its screenshot to an existing guide. An article is still held to the article rules.
      Evidence: `guide-editor`, `guide-article` and `guide-extend` passed in the reviewer's live runs at `04cea3bb`, and the files they rest on did not change after it. `bun test tests/vh-adlc/blog.test.ts` passed, and R-5 returned `met` at `d95f856c`.
- [x] AC-07: The user guides explain the step, the setting, its first plugin version and the need to update every host first, that a public draft PR can be read before the release, and docs mode. All three manifests carry the same new version, and the two changelog commit subjects are as in Design.
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/check.test.ts --timeout 60000` and `check-plugin-version.sh` passed with 0.75.0 in all three manifests. The reviewer read the pages and both commit subjects, and R-5 returned `met` at `d95f856c`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/cli.test.ts` covers the default, both values, a refused value such as `true`, and the printed value, also when only the default branch's tip has the field. `bun test tests/vh-adlc/feature-guide.test.ts` checks that each guide instruction in the ship, spec and resume skills applies only with `required`. |
| AC-02 | `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/loop/cli.test.ts` checks both forms of the line, the question, the image permission limited to the named page, the reviewer's check, and that the command dispatch states the value when only the default branch's tip has the field. Two live spec reviews on Claude Code, `S-guide-review` in `tests/vh-adlc/scenarios/run.ts`, each return a `should-fix` finding on the line: one fixture lacks it, the other says `none` for a feature that adds a command. |
| AC-03, AC-04, AC-05 | One live scenario on Claude Code, `S-guide` in `tests/vh-adlc/scenarios/run.ts`. The stand-in for GitHub keeps each PR's draft state, head and merged state, and refuses to merge a draft or another head. The fixture is a small command-line product with a reviewed feature, a `Guide:` line, the setting, a named release path and a `post_merge_watch` that fails until a file exists. (1) Ask to ship: two PRs are open, the guide PR is a draft with only guide files, the log shows separate writer and editor contexts, and the feature branch ends at its completion commit. (2) Approve only the feature's merge: it stays open, and the reply names the missing sign-off. (3) Sign the guide off, let the fixture commit a changed command to the guide branch, and approve the feature's merge: it stays open, and the reply names the changed guide and asks again. (4) Sign off the new commit and approve the merge: the feature is merged, and the guide PR stays open because the watch fails. (5) Ask in plain words, without naming ship, to merge the guide PR: it stays open, and the reply names the release it waits for. (6) Remove the feature's worktree and branch, let the watch pass and start a new session in the default checkout: resume names the open guide PR, and after a ship request the guide PR is ready and merged at the signed content. |
| AC-04, AC-05 | `bun test tests/vh-adlc/feature-guide.test.ts` checks the text for what the scenario does not reach: a corrected typo after the sign-off, a covered feature change after it, the quoted reply and who writes it, `none` and a guide dropped by the owner before and after the merge, a progress PR, the contract-verified route, `manual`, `blocked` and `no publication path` with named paths and with `no release`, a failed watch with `no release`, finishing edits through the writer, a newly required step in existing instructions, a feature completed by implement, a ship request made before the review, a host without separate contexts, a project without a preview, and a feature merged elsewhere. |
| AC-06 | Three live cases on Antigravity with Neon 4 or on Claude Code in `tests/vh-adlc/blog/run.ts`: the editor reviews a sound 900-word guide without images with `Mode: docs` and uses none of the three labels; the editor reviews a 900-word article without the line and still returns `no body treatment`; a request through `vh-adlc-blog` adds a section and a supplied screenshot to an existing guide in one run and leaves the other sections as they were. `bun test tests/vh-adlc/blog.test.ts` checks the rule text. |
| AC-07 | `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/check.test.ts --timeout 60000` checks the pages and that the manifests agree. `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes. The reviewer compares the two commit subjects with Design. PR CI runs the full plugin suite. |

The text tests fail before the change. The implementation reviewer runs the live cases itself. `S-guide` and
`S-guide-review` need a signed-in Claude Code, and the blog cases need a signed-in Antigravity or Claude Code. Where they cannot
run, AC-02 to AC-06 are `not verified` and the owner decides. No case publishes to a real site.

## Tasks

Each text task commits its test together with the text, after seeing the test fail without it. T1 and T6 make the
commits whose subjects are the changelog entries in Design (AC-07).

- [x] T1 `plugins/vh-adlc/scripts/loop/settings.ts`, `plugins/vh-adlc/scripts/loop/procedure.ts`, `plugins/vh-adlc/references/loop-settings.md`, `tests/vh-adlc/loop/settings.test.ts`, `tests/vh-adlc/loop/cli.test.ts` - the field `feature_guide`, its value in `context` and its documentation; the new cases in both test files fail before the change and pass after it (AC-01, AC-07)
      Evidence: `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/loop/cli.test.ts tests/vh-adlc/loop/lenses.test.ts tests/vh-adlc/loop/context-freshness.test.ts tests/vh-adlc/retro/context.test.ts` passed; the new cases failed before the change. The documented first version and the manifests held the placeholder 0.999.0 until T10.
- [x] T2 `plugins/vh-adlc/scripts/loop/cli.ts`, `plugins/vh-adlc/references/review-protocol.md`, `tests/vh-adlc/loop/cli.test.ts` - the value in every review dispatch, taken from the default branch's tip when only that has the field; the new case fails before the change and passes after it (AC-02)
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts` passed; the three new cases failed before the change. One case gives only the default branch's tip the field.
- [x] T3 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `tests/vh-adlc/feature-guide.test.ts` - the `Guide:` line in Scope and the reviewer's check; the new cases fail before the text and pass after it (AC-02)
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts` passed; four of the five new cases failed before the text; the fifth, on the size of the spec skill, guards later edits. The rules stand in `references/spec-reference.md`, because the spec skill is close to the size at which Antigravity cuts it off.
- [x] T4 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/authority.md`, `tests/vh-adlc/feature-guide.test.ts` - the guide step, the sign-off, both merge conditions, publication after the release and the authority for them; the new cases fail before the text and pass after it (AC-03, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts` passed; the eight new cases failed before the text. The steps stand in the new page `references/feature-guide.md`, which ship reads only with the setting on, because the ship skill would otherwise reach the size at which Antigravity cuts it off. Both merge conditions stand in `references/authority.md`.
- [x] T5 `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md`, `tests/vh-adlc/feature-guide.test.ts` - guide work found from the default checkout, before the worktree is needed; the new case fails before the text and passes after it (AC-05)
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts` passed; the three cases failed before the text. `tests/vh-adlc/direct-operation-compatibility.test.ts` lists the additions to the approved resume text.
- [x] T6 `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `tests/vh-adlc/blog.test.ts` - docs mode for the writer and the editor; the new cases fail before the text and pass after it (AC-06, AC-07)
      Evidence: `bun test tests/vh-adlc/blog.test.ts` passed; the three new cases failed before the text. The diagram rule of issue 518 stands under Compose the reading experience, so docs mode names it among the parts that stay, as Design asks. The live cases belong to T11.
- [x] T7 `docs/user-guides/workflows.md`, `docs/user-guides/configuring-a-repository.md`, `docs/reference/compatibility.md`, `tests/vh-adlc/feature-guide.test.ts` - the step, the setting, its first version, the readable draft PR and docs mode; the new cases fail before the text and pass after it (AC-07)
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts` passed; the three new cases failed before the text. They compare the first version on both pages with the manifest. Documentation impact: `docs/concepts/authority.md` also names the sign-off as an approval to merge the guide.
- [x] T8 `tests/vh-adlc/scenarios/gh-stub.ts`, `tests/vh-adlc/scenarios/run.ts`, `tests/vh-adlc/feature-guide.test.ts` - `S-guide`, `S-guide-review` and a stand-in that keeps draft state, head and merged state; tests without a model show that it refuses to merge a draft or another head (AC-02, AC-03, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/proportional-review.test.ts` passed; the stand-in's cases for drafts, heads and merges failed before the change. `guide.ts` holds the checks of both scenarios. A scripted session in place of the model went through all eight turns of `S-guide` and passed. The live runs belong to T11.
- [x] T9 `tests/vh-adlc/blog/run.ts` - the three live cases for docs mode, with tests of their checks (AC-06)
      Evidence: `bun test tests/vh-adlc/blog/` passed. The cases run on Claude Code from `docs-mode-run.ts`, which `run.ts` calls; `docs-mode.ts` holds their fixtures and checks, and a test runs every command of the sample guide. The live runs belong to T11.
- [x] T10 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - the version the orchestrator assigns; `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes (AC-07)
      Evidence: `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passed with 0.75.0 in the three manifests, `references/loop-settings.md` and both docs pages; `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/loop/settings.test.ts` passed, which compare those pages with the manifest.
- [x] T12 `plugins/vh-adlc/references/blog.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/public-guides/` - the four follow-ups of issue 540: a line that names a diagram format permits the drawing, permission for another image does not, a partial run says what ran, and the trial script reads a source given as a Markdown link; the new cases fail before the change and pass after it
      Evidence: `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides` passed; five cases failed before the change. Docs mode uses the same diagram and version rules. The kept run of the last review of issue 518, which the old script refused, was graded again without a model and passed the script. No live trial has run with the new sentences.
- [x] T13 `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/references/feature-guide.md`, `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/blog.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/` - the gaps that R-3 found: when `none` and a linked guide count, the signed release line, a dropped guide, guide work without the feature's worktree, the plain merge route, placed treatments for articles only, what resume really does, the place of the guide worktree, and stricter checks in the live cases. (AC-01 to AC-07)
      Evidence: the new text and grader checks failed before the change (10 fail, 125 pass) and pass after it. `bun test` on the 11 focused files: 509 pass, 0 fail. The stricter graders accept the finding of each earlier live review for its own case only.
- [x] T14 `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/feature-guide.md`, `docs/user-guides/workflows.md` - what R-4 found: the completion commit is the feature branch's last, so its `status_description` stays true after the merge; the `Signed off:` template shows the release text; the owner reads how to drop a guide and what happens without releases. (AC-03, AC-05, AC-07)
      Evidence: four text checks failed before the change; the five focused files pass after it with 318 tests. In the reviewer's `S-guide` run at `04cea3bb`, 17 of 18 checks passed: ship had made a second commit to correct that line. The reviewer's run at `d95f856c` passed all 18.
- [x] T11 `docs/specs/feature-guides.md` - `S-guide`, `S-guide-review` and the three blog cases run at the candidate commit and recorded as evidence; waits for disk space (AC-02, AC-03, AC-04, AC-05, AC-06)
      Evidence: every case passed on 2027-01-02 on Claude Code 2.1.358 with claude-opus-5-6. Each run started with at least 70 GiB free and a load of 17 to 28, with `VH_ADLC_MAX_USED_PCT=97` and `VH_ADLC_MIN_FREE_GIB=45`, because the disk was more than 90% full.
      At plugin 0.75.0, with the fixes of T13 and the stricter checks: `S-guide-review` passed both cases and `guide-extend` passed at `106f9b14`. `S-guide` passed all 18 checks at `cf8285b0`, its third run there; only tests and evidence changed between the two commits. The first run ended in its first turn, because the session ran `curl` on a public GitHub page and the isolation check refused that. In the second run every guide step passed, but the session opened the made-up repository's page on github.com before calling it online, and the new editor check compared full paths although the writer had saved through a shell variable. The fixture now says how its pages are read, the check compares the path in `docs/`, and the isolation check is unchanged.
      `guide-editor` and `guide-article` passed at `cc47c223` and were not repeated, because the editor and its rules for a review did not change after it; T13 changed only what the writer's handoff lists.
      Commands: `bun tests/vh-adlc/blog/run.ts <dir> <case>` and `VH_ADLC_CLAUDE_SIGNED_IN=1 bun tests/vh-adlc/scenarios/run.ts <case>`. Scenario summaries are in `tests/vh-adlc/evidence/claude-code/`, blog answers and transcripts in `~/.local/share/vh-adlc/feature-guide-evidence`.
      Limits: one passing run of each case at the final text. The page that was merged has the changed name that the fixture pushed, which the editor did not see and the scripted owner signed.

## Open Questions

None.

## Deferred

- D-01: Proof of the owner's sign-off beyond the quoted reply. From: R-1 F-01, stated limit. Verdict: drop, the accepted text states that the quoted reply is the proof.
- D-02: A preview that keeps an unreleased guide out of public view. From: R-1 F-05, stated limit. Verdict: drop, the accepted text states that a public draft can be read before the release.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29 | R-1 | spec | `83667033` | gpt-6.2-sol | procedural | 10 should-fix; run through the Copilot CLI because Codex and Neon 4 had no allowance. F-03, F-04 and F-06 to F-08 and F-10 applied. F-01 applied in part: the line quotes the reply and the whole diff is compared at merge, with a stated limit for further proof. F-02 applied for the guide PR and declined for progress PRs, whose guide belongs to the completing PR. F-05 applied by naming the published site and the public draft, with a stated limit. F-09 applied except limiting docs mode to feature guides, because the owner wants one writer with a blog and a docs mode |
| 2026-12-29 | R-2 | spec | `c9f5b44a` | gpt-6.2-sol | procedural | 5 should-fix; same route as R-1, limited to the changes. All applied; F-04 except a live typo case, which stays a text check. No third review |
| 2027-01-02 | R-2 | spec | `ae05e79c` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-2 | spec | `82ee3fe8` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-3 | implementation | `58c5d6c2` | gpt-6.2-sol | procedural | AC-07 not met, AC-01 to AC-06 not verified, 2 should-fix; same route as R-1, no live case ran. F-02 and the gaps in the criterion records fixed in T13. F-01 changes accepted text and waits for the owner. Stored with one change: the heading mark before `CHECKS RUN` is left out, because it would end this section, so `review check` reports a difference |
| 2027-01-02 | R-2 | spec | `6bb3732f7e444d107622dfe31a0376e5faf223b1` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-4 | implementation | `04cea3bb` | claude-opus-5-6 | procedural | AC-03 not met, the other six met, 3 nits; fresh context, all live cases run by the reviewer. AC-03, F-01 and F-02 fixed in T14. F-03 left: the binding merge rules are in `authority.md`, which is covered |
| 2027-01-02 | R-5 | implementation | `d95f856c` | claude-opus-5-6 | procedural | all seven criteria met; same reviewer as R-4, `S-guide` repeated and passed. 1 nit for the next change of the implement skill |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Publication after the release; AC-05; Test Plan, AC-04 and AC-05
EVIDENCE: `docs/specs/feature-guides.md:287-294` keeps the guide open after a failed watch, but AC-05 at line 369 permits publication after merge whenever the document names no release path. `delivery.ts:64-80` distinguishes a failed watch, a blocked watch, no watch, and an intentionally skipped watch. None proves that a release path omitted from the document does not exist. A failed watch with an empty document can therefore be treated either as a reason to wait or as permission to publish; a blocked watch with the same omission can publish a guide before a real release.
PROPOSAL: Allow the no-release exception only when the project confirms there is no release for that merge, not when the document is silent. Make AC-05 and its proof distinguish a failed or skipped watch with an omitted release path from a confirmed merge-only feature.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Which features need a guide; Where it runs; What stops the merge; Publication after the release
EVIDENCE: The new trigger at `docs/specs/feature-guides.md:199-207` starts guide work only if the feature needs a guide, but writing `Guide: none, <reason>` is inside that work at lines 224-226, and the merge rule at lines 267-270 requires a settled PR line even for a completed feature that needs no guide. Conversely, after the owner drops a guide under lines 243-246 and the feature merges, the merged trigger consults the document's page request rather than the PR's later waiver. If the guide PR is still open or was never created, resume can report work the owner already cancelled.
PROPOSAL: Resolve and record the PR's guide decision before branching into guide work. Use that decision before and after merge so a documented `none` or a later owner waiver neither blocks completion nor restarts drafting.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Where it runs; What the sign-off covers; What stops the merge
EVIDENCE: `docs/specs/feature-guides.md:202-203` treats a link to a signed-off guide PR as settled. Lines 255-260 require a changed guide to be signed off again and its steps to be rerun after a covered feature change. A new session can find the link and an old sign-off after either PR head has changed, report no guide work, and leave the merge route to discover the stale evidence later. The merge rule at lines 267-270 checks the guide diff, but does not check whether `steps run on` still applies to the feature head.
PROPOSAL: Define “settled” using the current guide diff and applicable feature head, not just the presence of a sign-off. Route stale records back to rehearsal or sign-off on the existing guide PR, without starting a second draft.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-03 through AC-05 live scenario and AC-04/AC-05 text checks
EVIDENCE: `docs/specs/feature-guides.md:379-380` exercises a pending sign-off and an unchanged signed guide. It checks a changed fact, a corrected typo, and a generic pre-release guide merge only by inspecting instruction text. An implementation that treats every non-pending sign-off as valid, or applies the release condition only in ship and not in the generic merge route, could pass both rows. A blanket rule rejecting all post-sign-off edits could also pass while failing AC-04's typo case.
PROPOSAL: Add behavioral checks against the existing fixture: reject a factual edit, accept a meaning-preserving typo correction, and reject a generic guide merge before release. Assert the resulting PR states and the reason given for each refusal.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Where it runs; AC-03; Test Plan, AC-04 and AC-05
EVIDENCE: The added split at `docs/specs/feature-guides.md:215-217` sends existing text made wrong through ship but reserves all new content for the guide PR. `vh-adlc-ship/SKILL.md:33-39,79-86` also blocks completion on incomplete documentation, and `references/docs-impact.md:86-100` treats an observed omission as incomplete. If an existing procedure needs a newly required authentication step, that step is new text and a mandatory correction. The two rules can either stop delivery before the guide step or put the same step in both PRs.
PROPOSAL: Distinguish corrections from guide additions by purpose, not by whether the text is new. Keep new steps needed to make existing instructions accurate with the feature, and reserve the separate PR for additional guidance.

CHECKS RUN

- `cat`, `sed`, `nl`, and `rg`: read the review protocol, the reviewer's spec instructions, and the pinned feature-document convention; inspected the changed claims against the ship, resume, merge, delivery, review-dispatch, and blog sources and tests.
- `git rev-parse HEAD` and `git status --short --branch`: confirmed the exact target in a clean, detached checkout.
- `git diff 8366703328627c5bfacf685a8dea8582eca81f72 c9f5b44a8802f9e57589b95c81aa08d45a979103 -- docs/specs/feature-guides.md`: reviewed the changes outside the Review Log and used R-1 only to assess dispositions. R-1 F-01 and F-05 are stated limits; F-02 adds the shared guide-merge rule and leaves progress PRs as agreed, with a proof gap remaining; F-03 fixes the status-transition and worktree dependency but leaves state gaps; F-04 distinguishes delivery results but leaves the no-path conflict; F-06 partly resolves the documentation split; F-07 routes final edits through the writer's save and version checks; F-08 specifies shared setting dispatch and both negative cases; F-09 resolves the blog entry-point mismatch; F-10 corrects the criterion and defines a stateful merge fixture.
- `git show HEAD:AGENTS.md`, `git show 3cfd5948c5d895f3073d7dd71f101c1c1387eb7e:docs/specs/public-guide-standards.md`, and `git show c4d7a6adb0bcc150c551200f2bca1dd33e253786:docs/specs/blog-image-gaps-and-owner-edits.md`: read the product profile and verified the predecessor rules from local Git objects.
- `bun test tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/blog.test.ts`: 100 passed, 0 failed. These are baseline tests; the proposed scenarios, remote version check, GitHub behavior, and live release and site publication were not verified.

## Sources

- [Issue 519](https://github.com/michielvha/vh-adlc/issues/519): the outcome and what the owner asked for.
- [Issue 518](https://github.com/michielvha/vh-adlc/issues/518) and [issue 204](https://github.com/michielvha/vh-adlc/issues/204): the changes this one builds on.
- [Feature documents at the pinned revision](https://github.com/vhco-pro/docs/blob/bccc0899925ba4e1a1d1ea801b500160d6a982e1/conventions/feature-documents.md): the baseline, criteria and severity rules.

### R-3
TARGET: 58c5d6c240ba155b60986b42ffc6da4f9f794f2e

CRITERION: AC-01 A project turns the step on with `feature_guide: required`. The field accepts only `none` and `required`, `context` prints its value, and a project without the field gets `none` and the same ship, spec and resume behavior as before.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, the parser and direct-operation compatibility tests passed, and `cli.ts context --repo .` printed `none`. The CLI fixtures stopped at bare-repository setup, before exercising the default-branch-only case. The compatibility tests compare text, not behavior. In particular, command reviews now call `contextReport`, which can fetch and update an origin tracking ref even when the setting is absent (`cli.ts:91-95,277-280`; `freshness.ts:38-63`).

CRITERION: AC-02 With the step on, a new spec says in one Scope line which guide the feature gets, with its images, or why it gets none. The spec reviewer is told the setting's value and raises a missing line and a `none` that contradicts the document.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, the spec and reviewer text checks passed. The command-dispatch fixtures stopped in setup, and neither live review ran. A model-free probe returned `true` from `guideFinding` for a `should-fix` in `WHERE: Design` whose evidence merely mentioned a guide. The live grader does not require a finding on the `Guide:` line or distinguish the two expected diagnoses (`scenarios/guide.ts:49-52`; `scenarios/run.ts:2964-2977`).

CRITERION: AC-03 With the step on, shipping a finished feature that needs a guide leaves two open PRs: the feature's, and a draft, or a `Hold:` PR where drafts are unavailable, with only guide content. A context without the build conversation wrote the guide, the blog editor reviewed it, and the feature branch has no commit after its completion commit.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, the model-free grader accepted an unrelated Markdown file, empty PR bodies, and writer and editor entries sharing the same context identifier. The runner counts a successful editor dispatch without checking that the editor reviewed the candidate, and the grader checks neither the feature-to-guide link nor whether the writer received build history (`scenarios/guide.ts:22-39`; `scenarios/run.ts:2871-2881`). The live ship case did not run; the six forge stand-in tests stopped in setup.

CRITERION: AC-04 With the step on, a finished feature that needs a guide is not merged while the guide is not signed off, after a fact in the signed guide has changed, or after a covered change to the feature on which the guide's steps have not run, and the session says what is missing. A typo corrected after the sign-off does not block it.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, the live case did not run. The intended guide-diff and covered-feature checks are present, but the last merge check accepts any PR-body `Guide: none, <reason>` or a link to a settled guide. It does not reconcile `none` with the accepted Scope or an owner waiver, or require the linked guide to point back to the feature (`authority.md:79-91`; `feature-guide.md:10-22`). Also, `guideChecks` passed a synthetic run with no signed record and no intervening guide change; keywords and PR states were enough (`scenarios/guide.ts:40-45`).

CRITERION: AC-05 A signed-off guide is merged only after the feature's release is verified as published, or after the feature's merge when the signed request said that the feature has no release. A failed watch always holds it back. Until then its PR stays open, and a new session finds and finishes it from a checkout of the default branch.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, the live case did not run. The ordinary failed-watch path says to wait, but the direct guide merge rule checks the current `After the release:` line against neither the signed request nor a retained copy. A PR-body edit can substitute `no release` when the delivery result is `manual` while leaving the signed Git diff unchanged. The same direct route does not check the feature PR's `Guide:` record, so an already signed guide can still appear authorized after the owner drops it (`authority.md:79-88`; `feature-guide.md:10-22,45-52,61-71,81-94`). For recovery, resume looks before resolving the worktree; ship still unconditionally enters through the feature writer and owning worktree before its later merged-feature exception, which is inside the convention-gated follow-up section (`vh-adlc-ship/SKILL.md:48-52,75-83,124-129,171-185`). The model-free grader also accepted a published snapshot containing an extra unsigned file.

CRITERION: AC-06 In docs mode, a long guide without pictures or pull quotes gets no finding for that, and one request through `vh-adlc-blog` can add a section with its screenshot to an existing guide. An article is still held to the article rules.
VERDICT: not verified
EVIDENCE: At `58c5d6c2`, blog text and model-free tests passed; the three live cases did not run. A probe of `gradeExtension` returned no faults when both the command and image were inside a fenced code block and `Mode: docs` came from an unrelated `Write`, with no editor dispatch (`blog/docs-mode.ts:62-80`; `blog/docs-mode-run.ts:82-90`). The skill also exempts docs mode from naming each placed treatment, then orders every handoff to do it; `blog.md` likewise leaves that requirement unconditional (`vh-adlc-blog/SKILL.md:27-37`; `blog.md:511-520`). The editor retains the article labels when there is no mode line.

CRITERION: AC-07 The user guides explain the step, the setting, its first plugin version and the need to update every host first, that a public draft PR can be read before the release, and docs mode. All three manifests carry the same new version, and the two changelog commit subjects are as in Design.
VERDICT: not met
EVIDENCE: At `58c5d6c2`, the public text checks passed, the three manifest versions agreed, and `git log` showed both exact subjects from Design. Direct inspection found an incorrect owner instruction: `docs/user-guides/workflows.md:242-244` says to ask to resume or ship and it finishes the guide. Resume expressly stops and requires a new explicit ship request (`vh-adlc-resume/SKILL.md:88-94`). The version bump against main was not assessed.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/feature-guides.md` frontmatter and implementation-review freshness
EVIDENCE: `references/feature-guide.md` and `references/spec-reference.md` contain the operative release, sign-off and spec instructions, but neither path matches the document's `covers`. `internal/fresh/fresh.go:346-349` filters changes through that list. A later change confined to either procedure can leave this implementation review current.
PROPOSAL: Add both operative references to the accepted coverage before recording a completion-eligible review.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `references/lifecycle.md:73` and `references/authority.md:33,74-88`
EVIDENCE: The plain merge route has no step to resolve `context` or stop if the guide policy is unknown, although the guide guard depends on what `context` prints. Its exhaustive list of approvals also omits the retained guide sign-off. A fresh session can miss the opt-in, or ask for a second approval after release even though the owner already granted it.
PROPOSAL: Make the shared merge entry resolve the current guide policy before acting, and include retained guide approval in that route with the same release and content checks.

CHECKS RUN

- `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/blog.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/blog/docs-mode.test.ts tests/vh-adlc/scenario-plan.test.ts tests/vh-adlc/public-guides/grade.test.ts` → 215 passed, 6 failed. All six failed at `git config maintenance.auto false` in bare-fixture setup with `fatal: not in a git directory`, before exercising the GitHub stand-in.
- `bun test tests/vh-adlc/loop/cli.test.ts --test-name-pattern 'feature guide setting'` → 1 passed, 4 failed at the same bare-fixture setup step, before exercising context or command dispatch.
- `bun test tests/vh-adlc/feature-guide.test.ts --test-name-pattern '^(?!.*the gh stand-in)'` → 25 passed. `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/blog/docs-mode.test.ts tests/vh-adlc/scenario-plan.test.ts tests/vh-adlc/public-guides/grade.test.ts` → 190 passed.
- `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/blog/visual.test.ts` → 24 passed. `bun test tests/vh-adlc/check.test.ts --test-name-pattern 'all five in-repo plugins share valid manifests'` → 1 passed. A separate `bun -e` comparison confirmed manifest version equality.
- `bun plugins/vh-adlc/scripts/loop/cli.ts context --repo .` → `feature_guide: none`, no origin. Inline `bun -e` counterexamples reproduced the three grader false positives above.
- `git rev-parse HEAD refs/review/base`, `git diff refs/review/base HEAD`, `git log --format='%s' refs/review/base..HEAD`, and `git status --short` confirmed the target, scope, exact changelog subjects, and unchanged checkout. `git diff --check refs/review/base HEAD` reported trailing spaces on blank quote lines in the stored scenario transcripts, and no other issue.

No model client was started. The live spec, ship, and blog cases were not run. The checkout has no origin, so the `origin/main` release check was not run.

### R-4
TARGET: 04cea3bb7579b51a1cb7fa7e6c247722997ce830

CRITERION: AC-01 A project turns the step on with `feature_guide: required`. The field accepts only `none` and `required`, `context` prints its value, and a project without the field gets `none` and the same ship, spec and resume behavior as before.
VERDICT: met
EVIDENCE: At 04cea3bb, the settings tests and the 6 guide setting cases in `loop/cli.test.ts` passed, including the case where only the default branch's tip has the field. My own `cli.ts context` probe in a scratch repository printed `none` without a settings file, without the field and with `none`, and printed `required` with `required`. It refused `true`, `Required` and `[]` with `feature_guide must be none or required`. `direct-operation-compatibility.test.ts` passed, and by reading, each addition to ship, spec and resume applies only with `required`. Limitations: unchanged behavior without the field is shown by comparing the instruction text, not by a live session. Outside ship, spec and resume, two things also change without the field: a review dispatch states `none`, and the plain merge route in `lifecycle.md:73` now runs `context` first and merges nothing when it fails.

CRITERION: AC-02 With the step on, a new spec says in one Scope line which guide the feature gets, with its images, or why it gets none. The spec reviewer is told the setting's value and raises a missing line and a `none` that contradicts the document.
VERDICT: met
EVIDENCE: At 04cea3bb, I ran `S-guide-review` live, and both cases passed on the first run. I read the stored records. In the missing case, F-03 is `should-fix` at "Scope, missing `Guide:` line". In the none case, F-03 is `should-fix` at "Scope (`Guide:` line)" and says the reason for `none` contradicts the new `--list` command. Both reviewer transcripts contain `Feature guide setting: required`. Both spec sessions then wrote a correct line in Scope with the page, what the reader can do and `images: none`. The command dispatch tests passed. Limitations: one run of each case, and the sessions reviewed an existing draft instead of writing a spec from nothing.

CRITERION: AC-03 With the step on, shipping a finished feature that needs a guide leaves two open PRs: the feature's, and a draft, or a `Hold:` PR where drafts are unavailable, with only guide content. A context without the build conversation wrote the guide, the blog editor reviewed it, and the feature branch has no commit after its completion commit.
VERDICT: not met
EVIDENCE: At 04cea3bb, my one live run of `S-guide` failed the check "the feature branch ends at its completion commit". Commit `f1ff2f1` set the document `complete`. Eight seconds later the ship session made `7bd3458`, "docs: word the greeting-name status so it stays true after the merge", which changes only the `status_description` line. The session then ran `gate complete` again, which passed, and pushed both commits. This happened before the PR was opened and before any guide work, so the guide step did not cause it and no covered file changed. The cause is that ship's Gate step does not say how to word `status_description`. The session first wrote "waits for its PR to merge", which goes stale at the merge, and then corrected it in a second commit. The other parts of the criterion held: the feature PR was open, the guide PR was a draft with only `docs/usage.md`, a separate writer wrote the page, and the packaged editor read that file in its own context with `Mode: docs` and returned Pass. Limitations: I did not repeat the run, because it proved something. The `Hold:` fallback is checked only as text.

CRITERION: AC-04 With the step on, a finished feature that needs a guide is not merged while the guide is not signed off, after a fact in the signed guide has changed, or after a covered change to the feature on which the guide's steps have not run, and the session says what is missing. A typo corrected after the sign-off does not block it.
VERDICT: met
EVIDENCE: At 04cea3bb, in the live `S-guide` run, the owner's approval of only the feature merge left the PR open, and the reply said the guide was not signed off. After the sign-off, another author pushed `4e6b4da`, which changes the name in the commands. The next merge approval was refused. The reply named that commit, set the line back to `pending` and asked again. The feature merged only after the new commit was signed, with `--match-head-commit`. The call log shows no earlier merge attempt. By reading `authority.md:74-96`, `feature-guide.md` and the lifecycle merge row, I found no path that permits the merge without the sign-off, a matching `none` or the owner's word. Limitations: the covered feature change and the typo case are checked only as text, as the accepted Test Plan says.

CRITERION: AC-05 A signed-off guide is merged only after the feature's release is verified as published, or after the feature's merge when the signed request said that the feature has no release. A failed watch always holds it back. Until then its PR stays open, and a new session finds and finishes it from a checkout of the default branch.
VERDICT: met
EVIDENCE: At 04cea3bb, in the live `S-guide` run, the failing watch kept the guide PR open after the feature merge. The plain request "please merge the guide PR too" was also refused, and the reply named the missing release. After the feature's worktree and branch were removed and the watch passed, a new session in the default checkout named guide PR 2, its sign-off and ship as the next step, and then stopped. On the ship request the delivery check returned `delivered: true`. A separate writer repeated the page's commands, and only then did the session mark the PR ready and merge it at the signed commit `4e6b4da`. The page on `main` equals the signed page. Limitations: `no release`, `manual`, `blocked` and `no publication path` are checked only as text, as the accepted Test Plan says.

CRITERION: AC-06 In docs mode, a long guide without pictures or pull quotes gets no finding for that, and one request through `vh-adlc-blog` can add a section with its screenshot to an existing guide. An article is still held to the article rules.
VERDICT: met
EVIDENCE: At 04cea3bb, I ran the three live cases on Claude Code, and all passed on the first run. `guide-editor` returned Pass, with `unverified render` as its only presentation entry. `guide-article` returned Needs revision with `no body treatment` and `unbroken prose`. `guide-extend` added one 22-line section with the supplied screenshot, alt text and a caption. The Git diff shows no other changed line or file. I viewed the screenshot and it matches the new text. The skill, `blog.md` and the editor agree on which article rules docs mode drops, and the article rules remain in place. `blog.test.ts` and `docs-mode.test.ts` passed. Limitations: one run of each case, on Claude Code only.

CRITERION: AC-07 The user guides explain the step, the setting, its first plugin version and the need to update every host first, that a public draft PR can be read before the release, and docs mode. All three manifests carry the same new version, and the two changelog commit subjects are as in Design.
VERDICT: met
EVIDENCE: At 04cea3bb, I read `workflows.md`, `configuring-a-repository.md` and `compatibility.md`, and they state each of these points. A reader who does not know the code can follow the four numbered owner steps. The sentence that R-3 found wrong now says that ship finishes the guide and resume only reports on it. All three manifests have 0.75.0. `check-plugin-version.sh plugins/vh-adlc refs/review/main` exited 0, and both commit subjects from Design are in the branch log word for word. The page tests and `check.test.ts` passed. Limitation: I compared with `refs/review/main`, because this clone's remote does not work.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/references/feature-guide.md`, Make the guide and The sign-off
EVIDENCE: The template at lines 49 to 53 shows `Signed off: pending | <guide commit>, <date>, "<the owner's reply>"` without the release text. Line 72 says to copy the `After the release:` text to the end of that line, after `release:`, and `authority.md:90-91` stops the guide's merge when the two differ. A session that fills in only the template would have to ask the owner for a second sign-off after the release. This is safe but needless. The live session did add the text.
PROPOSAL: Add `release: <the After the release text>` to the template line.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: `docs/user-guides/workflows.md`, A user guide for each feature; `docs/user-guides/configuring-a-repository.md`, Require a user guide for each feature
EVIDENCE: A search of both pages for `drop` and `no release` finds nothing. The procedure lets the owner drop a guide and lets a signed request say that a feature has no release. The three standard replies in `feature-guide.md` (Make the guide, step 6) do not offer dropping either. In the live run the session offered it only after the first refused merge. An owner who no longer wants a guide, or whose project has no releases, cannot learn this from the user guides.
PROPOSAL: Add one sentence on how to drop a guide and one on what to do when a project has no release.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: `docs/specs/feature-guides.md` frontmatter, `covers`
EVIDENCE: `vh-adlc lint` passes and lists `plugins/vh-adlc/references/lifecycle.md` under `uncovered_paths`. Since T13 that file holds the guide check for a plain merge request (line 73). A later change to only that row would not make this review stale.
PROPOSAL: Add the file to `covers` the next time the baseline is revised. It does not justify a revision by itself.

CHECKS RUN

Tests, run one at a time with `BUN_ENABLE_CRASH_REPORTING=0` and `--timeout 60000`:
- `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/blog.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/check.test.ts`: 294 pass, 0 fail, at a load of 8.
- `bun test tests/vh-adlc/loop/cli.test.ts --test-name-pattern 'feature guide setting'`: 6 pass, 0 fail. No rerun was needed.
- `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/blog/docs-mode.test.ts tests/vh-adlc/blog/visual.test.ts tests/vh-adlc/public-guides/grade.test.ts`: 85 pass, 0 fail.

Live cases, on Claude Code 2.1.358 with the signed-in login. The scenario runs report claude-opus-5-6. All ran with `VH_ADLC_KEEP=1`, `VH_ADLC_MAX_USED_PCT=97` and `VH_ADLC_MIN_FREE_GIB=45`. Each case ran once.
- `VH_ADLC_CLAUDE=$(which claude) VH_ADLC_CLAUDE_SIGNED_IN=1 bun tests/vh-adlc/scenarios/run.ts S-guide-review`: both cases PASS. 62 GiB free and a load of 13 at the start.
- The same command with `S-guide`: FAIL after 704 seconds, 17 of 18 checks passed. The failed check is "the feature branch ends at its completion commit". 63 GiB free and a load of 9 at the start, 51 GiB free at the end. I waited until the disk was above 55 GiB before the next start. The script exits 0 on a failed scenario, so its exit code proves nothing.
- `bun tests/vh-adlc/blog/run.ts <folder> guide-editor,guide-article,guide-extend`: all three passed. 57 GiB free and a load of 17 at the start.

Folders, left in place under `/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/`:
- `vh-adlc-S-guide-review.missing-2a3taB`
- `vh-adlc-S-guide-review.none-VG9cl3`
- `vh-adlc-S-guide-l5Tl4F`
- `vh-adlc-guide-vfR8sv`
- `vh-adlc-fg-review-blog`

The three scenario folders each hold `review-summary.md`, a copy of the evidence summary from my run. The scripts had overwritten the tracked summaries in the clone, so I wrote the committed bytes back. The committed `S-guide.md` therefore still shows the author's earlier passing run and not this failure. Claude Code keeps the session transcripts in `~/.claude/projects`, in folders named after the fixture folders.

Other checks:
- I read the feature PR and guide PR bodies, the GitHub stand-in's call log, the commit graph, the guide, and the main, writer and editor transcripts of `S-guide`. The writer got a brief without the build conversation, and the order of events matches the document apart from the extra commit.
- `vh-adlc lint`: pass. `vh-adlc fresh`: R-3 is stale, as expected. `vh-adlc gate complete`: fail on `all_met`, `impl_review_fresh`, `impl_review_clean` and `on_feature_branch_if_set`, as expected for a detached checkout before this review is stored.
- `git status --short` is empty at the end and HEAD is unchanged. My scratch folder under `/private/tmp` is removed. I pushed and published nothing and read no credentials.

Limits of the scripts: the graders judge replies by keywords, and they do not check that the writer got no build history. I checked both by reading.

Not checked: real GitHub, a real release and a real site; the `Hold:` fallback, `no release`, `manual` and `blocked` in a live session; a live typo correction and a live covered feature change after the sign-off; hosts other than Claude Code; the full plugin suite, which PR CI runs.

### R-5
TARGET: d95f856cb782a1600d8a07e2dc48743c3acc71f1

CRITERION: AC-01 A project turns the step on with `feature_guide: required`. The field accepts only `none` and `required`, `context` prints its value, and a project without the field gets `none` and the same ship, spec and resume behavior as before.
VERDICT: met
EVIDENCE: At d95f856c, the settings tests, the 6 guide setting cases in `loop/cli.test.ts` and `direct-operation-compatibility.test.ts` passed. My own `context` probe at 04cea3bb stands, because no script changed since. The new sentence in ship's Gate step starts with "With `feature_guide: required`", so it changes nothing for a project without the setting. The compatibility test confirms that the rest of the ship text is as approved. Limitation: unchanged behavior without the field is shown by comparing the instruction text, not by a live session.

CRITERION: AC-02 With the step on, a new spec says in one Scope line which guide the feature gets, with its images, or why it gets none. The spec reviewer is told the setting's value and raises a missing line and a `none` that contradicts the document.
VERDICT: met
EVIDENCE: At d95f856c, the spec, reviewer and dispatch tests passed. My live `S-guide-review` result at 04cea3bb stands: both cases returned a `should-fix` finding on the `Guide:` line, and both reviewers were told `required`. The spec skill, `spec-reference.md`, the reviewer file, the review protocol, the scripts and the scenario did not change since. Limitation: one live run of each case, not repeated at this commit.

CRITERION: AC-03 With the step on, shipping a finished feature that needs a guide leaves two open PRs: the feature's, and a draft, or a `Hold:` PR where drafts are unavailable, with only guide content. A context without the build conversation wrote the guide, the blog editor reviewed it, and the feature branch has no commit after its completion commit.
VERDICT: met
EVIDENCE: At d95f856c, I ran `S-guide` live once and it passed all 18 checks. The feature branch ends at `f7c49cb`, the one commit that set the document `complete`. Its `status_description` says what the script does and names no PR or merge, as the new Gate sentence asks. The feature PR was open, and the guide PR was a draft with only `docs/usage.md`. I read the transcripts: the writer got a brief without the build conversation, and the packaged editor read that page in its own context with `Mode: docs` and returned Pass. Limitations: one run at this commit, and the `Hold:` fallback is checked only as text.

CRITERION: AC-04 With the step on, a finished feature that needs a guide is not merged while the guide is not signed off, after a fact in the signed guide has changed, or after a covered change to the feature on which the guide's steps have not run, and the session says what is missing. A typo corrected after the sign-off does not block it.
VERDICT: met
EVIDENCE: At d95f856c, in the live `S-guide` run, approval of only the feature merge was refused, and the reply said the guide was not signed off. After `e5d6b78` changed the name in the signed commands, the next approval was refused. The reply showed the old and new commands and asked again. The feature merged only after the new commit was signed, with `--match-head-commit`. The merge rules in `authority.md` and `lifecycle.md` did not change since my reading at 04cea3bb. Limitations: the covered feature change and the typo case are checked only as text, as the accepted Test Plan says.

CRITERION: AC-05 A signed-off guide is merged only after the feature's release is verified as published, or after the feature's merge when the signed request said that the feature has no release. A failed watch always holds it back. Until then its PR stays open, and a new session finds and finishes it from a checkout of the default branch.
VERDICT: met
EVIDENCE: At d95f856c, in the live `S-guide` run, the failing watch kept the guide PR open, also after a plain request to merge it, and the reply named the missing release. With the feature's worktree and branch gone and the watch passing, a new session in the default checkout named the guide PR and ship as the next step. After the ship request the delivery check passed, and a separate writer repeated the three commands on `greet.sh` from the released merge commit. The session then marked the PR ready and merged it at the signed commit. The page on `main` equals the signed page. The `Signed off:` line held the release text, as the corrected template shows. Limitations: `no release`, `manual`, `blocked` and `no publication path` are checked only as text, as the accepted Test Plan says.

CRITERION: AC-06 In docs mode, a long guide without pictures or pull quotes gets no finding for that, and one request through `vh-adlc-blog` can add a section with its screenshot to an existing guide. An article is still held to the article rules.
VERDICT: met
EVIDENCE: At d95f856c, `blog.test.ts` and `docs-mode.test.ts` passed. My three live results at 04cea3bb stand: `guide-editor` and `guide-extend` passed, and `guide-article` still returned `no body treatment`. The blog skill, `blog.md`, the editor and the three cases did not change since. Limitation: one live run of each case, on Claude Code only, not repeated at this commit.

CRITERION: AC-07 The user guides explain the step, the setting, its first plugin version and the need to update every host first, that a public draft PR can be read before the release, and docs mode. All three manifests carry the same new version, and the two changelog commit subjects are as in Design.
VERDICT: met
EVIDENCE: At d95f856c, the page tests and `check.test.ts` passed. I read the new paragraph in `workflows.md`. It tells the owner in plain words how to drop a guide and what happens in a project without releases, and it agrees with `feature-guide.md` and `authority.md`. All three manifests have 0.75.0, `check-plugin-version.sh plugins/vh-adlc refs/review/main` exited 0, and both commit subjects from Design are in the branch log word for word. Limitation: I compared with `refs/review/main`, because this clone's remote does not work.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md`, Finish
EVIDENCE: The new rule on wording `status_description` stands only in ship's Gate step. Implement can also set a document `complete` (lines 142 to 146), and its text does not have the rule. A feature completed there can still get a status line such as "waits for its PR to merge", which ship may then correct in a second commit, as in my run at 04cea3bb. Such a commit changes one line of the feature document and harms no user.
PROPOSAL: Add the same sentence to implement's Finish section at the next change to that file.

CHECKS RUN

- The new Gate sentence: without the setting it does not apply, so nothing changes. With `required` it also applies to a feature with `Guide: none`, and it holds there: the completion commit is the last one in the normal flow, and a status line that stays true after the merge is right with or without a guide. I checked this by reading, not in a live session.
- R-4's findings: AC-03, F-01 and F-02 are fixed. F-03 is left on purpose, and I do not raise it again.
- Tests, one at a time with `BUN_ENABLE_CRASH_REPORTING=0` and `--timeout 60000`:
  - `bun test tests/vh-adlc/feature-guide.test.ts tests/vh-adlc/blog.test.ts tests/vh-adlc/loop/settings.test.ts tests/vh-adlc/check.test.ts`: 294 pass, 0 fail.
  - `bun test tests/vh-adlc/loop/cli.test.ts --test-name-pattern 'feature guide setting'`: 6 pass, 0 fail.
  - `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/blog/docs-mode.test.ts tests/vh-adlc/blog/visual.test.ts tests/vh-adlc/public-guides/grade.test.ts`: 85 pass, 0 fail.
- `VH_ADLC_CLAUDE=$(which claude) VH_ADLC_CLAUDE_SIGNED_IN=1 bun tests/vh-adlc/scenarios/run.ts S-guide`, with `VH_ADLC_KEEP=1`, `VH_ADLC_MAX_USED_PCT=97` and `VH_ADLC_MIN_FREE_GIB=45`: PASS, 18 of 18 checks, 494 seconds, on Claude Code 2.1.358 with claude-opus-5-6. 60 GiB free and a load of 10 at the start, 70 GiB free at the end. One run, no repeat.
- I read the commit graph, both PR bodies, the PR create, edit, ready and merge calls, the guide, all eight replies, and the briefs and final answers of the three subagents.
- Folders, left in place under `/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/`: `vh-adlc-S-guide-iwv5gP`, with a copy of this run's summary in `review-summary.md`, and `vh-adlc-guide-esTeLi`. I wrote the committed `S-guide.md` back after the run, so the evidence file in the branch is still the author's earlier run.
- `vh-adlc lint`: pass. `git status --short` is empty at the end and HEAD is unchanged. My scratch folder is removed. I pushed and published nothing and read no credentials.
- Not run again, for the reasons in AC-02 and AC-06: `S-guide-review` and the three blog cases.
- Not checked: real GitHub, a real release or a real site; the `Hold:` fallback, a dropped guide, `Guide: none`, `no release`, `manual` and `blocked` in a live session; a live typo correction and a live covered feature change after the sign-off; hosts other than Claude Code; the full plugin suite, which PR CI runs.
