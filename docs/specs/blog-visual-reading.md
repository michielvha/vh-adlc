---
status: complete
status_description: "Complete at R-64; AC-09 is the owner's accepted residual on #223. Ships as PR #75."
branch: feat/blog-visual-reading
issue: null
goal: "Long-form articles reach the owner with a checked visual reading pass, and the editor reviews presentation as well as prose."
covers:
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/specs/blog-authoring.md
  - tests/vh-adlc/blog.test.ts
  - tests/vh-adlc/blog/
  - tests/vh-adlc/evidence/blog/
  - tests/vh-adlc/lifecycle/fixtures.ts
  - tests/vh-adlc/check.test.ts
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - plugins/vh-adlc/knowledge.md
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/vh-adlc.lock.json
---

# Plan: Blog visual reading pass

Make the shared blog writer compose each new long-form article as a page, with relevant images or exact author pull quotes, and make the independent editor review that presentation before the owner sees the draft.

## Context

The [public guide standards](public-guide-standards.md) decide how a diagram in a public guide or article is made.
They supersede one sentence under Asset and quote integrity: "With permission it uses the host's image capability
inside the authorized destination". The rest of this document stands.

### Owner summary

The blog operation currently treats visuals as optional. It adds one only when prose cannot explain something, so founder stories and opinion pieces arrive as long walls of text. On 29 October the owner had to ask for visuals and pull quotes on Stackweaver articles by hand, then asked for the blog agents to be changed "so I don't have to remind you to do these things in the future". A Codex session made that change on `feat/blog-visual-reading`, now PR #75. It was never specified or spec-reviewed, and one independent review of it, run in a local session and not posted to PR #75, asked for changes. This document specifies the change and those fixes.

After this change, every new long-form article (800 words of body prose or more) gets a visual reading pass. The writer places story-specific illustrations, relevant product images or exact attributed quotes from the author's own notes inside the body, where they break up long stretches of prose for the reader. It never adds filler to meet a quota, never invents quotes, charts or customer outcomes, and never passes off an illustration as product UI. Shorter articles may record a reasoned no-visual exception instead. "No assets were supplied" is not a valid reason while a pull quote is available.

Revisions that only change wording, and review-only runs, keep the current conservative behavior. They report presentation gaps as findings. A wording-only revision changes no treatment. It adds or removes a heading or changes a heading level only when the request names that change, such as adding a section. It edits a code block only when the request names the change or the block has an identifiable defect, such as a stale command flag. A diagram code block that renders as a drawing is a treatment, not a code block, so only a presentation revision removes, replaces or edits it. A presentation revision, such as backporting visuals to older articles or removing a screenshot, adds, moves, removes or replaces treatments, or corrects a caption or alt text the request names, and leaves the prose, headings, front matter and code blocks byte-identical.

The editor opens each actual image, gains a fourth return line, `Presentation repairs`, whose entries each start with a fixed label such as `irrelevant image:` so tests read the verdict rather than interpret prose, flags long stretches of prose left without a break, and checks that pull quotes don't repeat a point already quoted in the batch or related articles. For comparison articles, the writer picks comparators for the reader's job rather than listing every adjacent tool, as the owner asked when OTF and Atlantis were dropped.

Why there is a conflict: the in-progress blog-authoring spec says to add visuals "only when they solve an explanation problem" and defines the editor's verdict, repairs and exceptions return, which the editor agent writes as three lines. This document replaces exactly those two rules. Blog-authoring's Context gets a pointer here; its scope, criteria and status stay unchanged.

These defaults were set under the owner's standing instruction to take the recommended option. You can reject any of them at acceptance:

- No-visual exceptions are allowed only below 800 words, and each names one of three reasons: the piece reads in one sitting, the destination format cannot hold a treatment, or the owner asked for no visuals.
- The handoff states rendered checks and any no-visual exception on fixed lines, `Rendered checks:` and `No-visual exception:`, so readers and tests don't have to interpret free prose.
- When a new article of 800 words or more has no permitted treatment (no quotable line in the notes, no fitting supplied asset, no image permission and no other supported treatment that draws nothing and fits), the writer places none and adds no filler. The handoff names the missing quote, asset or permission as a presentation gap.
- There is no fixed image count. The editor judges reading flow instead.
- In a new article, pull quotes come only from the author's notes, never from the writer's own draft. A presentation revision may also quote the article as it stood before visuals were added, which in a combined request includes the wording fix.
- Missing rendered checks, and images the editor could not view on its host, are reported in the handoff but don't fail the editor's `Pass` on their own, because neither capability is available on every host.
- New images are created, and existing image files edited, only when the request or adopter instructions permit it. That covers raster and SVG files, images embedded as `data:` URIs, inline `<svg>` and `<canvas>`, and diagram code blocks that render as drawings. Otherwise the writer uses supplied assets, pull quotes and other supported treatments that draw nothing.
- Every image the writer places points to a file in the project, never to a remote URL. An asset supplied only as a URL is reported as missing.
- A revision request that names no treatment change, such as "revise these articles", is wording-only: it changes no treatment, adds or removes no heading and changes no heading level or code block the request does not name, except to fix an identifiable defect in a code block that is not a diagram, and only reports presentation gaps. To backport visuals into existing articles, or to remove or correct one, ask for it.
- A request for both wording changes and new visuals does the wording first, then a presentation revision over the revised prose.
- Both manifests carry a version above `origin/main`'s when the feature ships, raised again whenever main moves first; it is 0.40.0 while main is at 0.37.0.

Proof comes from static contract tests, ten new native Codex scenarios in the existing blog runner, one of which renders the article in a headless browser against a local preview, and a rerun of its nine existing scenarios. All nineteen pass against the installed package at the version the manifests carry: the nine visual and nine existing scenarios on macOS, and `visual-rendered` three times in a row on Linux, recorded with versions, hosts, fingerprints and raw event hashes in `tests/vh-adlc/evidence/blog/README.md`. The macOS full-suite comparison for AC-09 is recorded as the owner's accepted residual on issue #223, because the suite under `--parallel` is too load-sensitive on this host to compare two trees by failing test name; Linux CI runs the full suite on PR #75. Pushing to update PR #75 needs a ship request. The session never merges PR #75; it sends the merge request to the owner through the workstream orchestrator once the completion gate passes. CI, which runs the Linux-only tests this macOS host cannot pass, is checked at ship on the pushed head and must pass before a merge; it is not part of the implementation review.

Since the acceptance at R-47, drift re-review R-48 found two rules out of date after main moved on, and the owner approved their replacements on 2026-11-24. The fixed version 0.17.0 would have been a downgrade from main's 0.33.0, so the version is now any version above main's. The local test exception for the fixture-lock error no longer applies, so the local suite is now compared with an `origin/main` worktree on the same macOS host.

### Background

On main at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`, `plugins/vh-adlc/references/blog.md:55-56` says "Use actual assets; add a visual when it explains something the prose cannot show well." The editor's return block at `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:38-40` has three lines: `Verdict`, `Copy repairs` and `Exceptions`. Its description at line 3 calls it a "prose editor". `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:24` says the editor "reviews prose, not gates". `tests/vh-adlc/blog.test.ts:37` asserts that the editor text contains `Copy repairs`.

`docs/specs/blog-authoring.md` is `in-progress` with AC-03 unverified and `branch: feat/blog-authoring`. That branch is gone from the remote: `git ls-remote --heads origin feat/blog-authoring` returns nothing. A local worktree branch of that name sits at `c6268708`, an ancestor of `origin/main`, with no commits of its own. Its Draft and handoff design (line 96) says to "add visuals only when they solve an explanation problem", and its AC-09 (line 119) defines the editor's verdict, repairs and exceptions return. It covers the same blog files as this document.

The originating request is in the local Codex session `~/.codex/sessions/2026/10/27/rollout-2026-10-27T15-42-56-01a17dd0-782c-73d2-8843-471b64567a87.jsonl`. At 2026-10-29T17:27 the assistant reported "I missed the visual composition pass". At 21:37 the owner replied: "You need to change the blog agents so I don't have to remind you to do these things in the future", asked that adjacent tools such as OTF and Atlantis not be listed, and asked to "backport this visual stuff into the other articles". The same session wrote the shared change at 21:41 on `feat/blog-visual-reading`; it stayed uncommitted until commit `8205531` preserved it.

PR #75 (`git diff origin/main...997b63d`) adds a "Compose the reading experience" section and comparator guidance to `references/blog.md`, presentation review and a `Presentation repairs` line to the editor, a visual-pass sentence and extra dispatch inputs to the skill entry, and a paragraph to `docs/user-guides/workflows.md`. An independent review of the PR, run in GitHub Copilot CLI session `b343743f-555d-4d64-89fd-3946722154d6` on this host and not posted to PR #75, so it cannot be checked there, asked for changes. It found the conflict with blog-authoring, an unconditional pass that would also add visuals during wording-only revisions, image generation without a permission rule, inputs listed differently in three places, no rendering fallback in the skill entry, and an editor still described as prose-only.

The repository runs the plugin checker with `bun test tests/vh-adlc --parallel --timeout 60000` (`AGENTS.md`), and Linux CI runs the same command. The development host is now macOS. Some tests need Linux, Bubblewrap and flock, so CI runs every test only on Ubuntu and a portable subset on macOS (`.github/workflows/ci.yml:85-86`). `tests/vh-adlc/fixtures.test.ts` no longer fails locally, because `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:8-9` now ignores a PATH entry whose digest does not match the lock.

`tests/vh-adlc/blog/run.ts` runs native Codex scenarios against an installed copy of the package in a disposable profile and checks outputs and authorized destinations. `tests/vh-adlc/evidence/blog/README.md` records nine passing scenarios from 29 October.

## Scope

In scope:

- The visual reading pass for new long-form articles, the short-article exception, and the revision rules for existing ones.
- Asset and quote integrity, including when new image files are allowed.
- One shared list of presentation inputs used by the writer, the skill entry and the editor.
- The editor's presentation review and its `Presentation repairs` return line.
- Rendering checks per viewport and supported theme, with an explicit fallback.
- Comparator selection guidance for comparison articles.
- A non-normative pointer from blog-authoring's Context to this document.
- User guide text, the package version bump, static tests and native scenarios.

Out of scope:

- Changing any adopter's site, renderer, theme or components.
- Backporting visuals into specific existing articles. An owner requests that as a presentation revision.
- New image tooling, a stock-image source, or a mandatory image count.
- Publication, scheduling or social posting authority.
- Blog-authoring's other rules, its unverified AC-03 and its status.

## Design

### Terminology

| Term | Meaning |
| --- | --- |
| Visual reading pass | The writer's composition of a new long-form article as a page, with treatments placed for the reader (AC-01, AC-09). |
| Long-form article | An article whose body prose is 800 words or more. Body prose is paragraph and list text; it excludes front matter, headings, code blocks and all treatment markup, including captions, alt text and pull quotes (AC-01, AC-02). |
| Treatment | A placed illustration, product image, pull quote or other component the destination supports, tied to a named point in the passage. A diagram code block the site renders as a drawing is a treatment, and "code block" elsewhere in this document means one that is not (AC-01, AC-04). |
| No-visual exception | A recorded decision that an article below 800 words needs no treatment, on the handoff's `No-visual exception:` line with one of three categories (AC-02). |
| Rendered checks line | The handoff's one `Rendered checks:` line, listing each viewport and theme checked with its result, or saying the page was not rendered (AC-08). |
| Presentation revision | A request to add, move, remove or replace treatments in an existing article, or to correct a treatment's caption or alt text or edit a diagram treatment, without changing its prose (AC-04). |
| Wording-only revision | A revision that changes the wording of prose, headings and front matter, and may split or merge paragraphs, make the section or code changes the request names and fix an identifiable defect in a code block that is not a diagram, but changes no treatment and otherwise adds or removes no heading and changes no heading level or code block; a revision request that names no treatment change is one (AC-04, AC-09). |
| Review-only run | A run that reviews an article and changes no file (AC-04). |
| Presentation gap | A missing treatment, quote, asset, permission or break that the writer reports in its handoff or findings instead of fixing (AC-04, AC-09). |
| Presentation inputs | The list in `references/blog.md` under that heading, which the writer supplies to the editor (AC-06). |
| Presentation repairs | The editor's return line for treatment, reading-flow and unverified rendering findings (AC-07, AC-08). |

The editor, skill entry, `references/blog.md` and the user guide use these terms as defined (AC-09).

### Relationship to blog-authoring

This document replaces two parts of `docs/specs/blog-authoring.md`. Its rule at line 96, "add visuals only when they solve an explanation problem", gives way to the reading pass below. Its rule against visuals "solely to decorate" still holds: a treatment must serve a named point. AC-09's three-line return gains `Presentation repairs`. Once this ships, those two rules are not review targets for blog-authoring.

Blog-authoring's Context gains one paragraph pointing here and naming the two replaced rules. Context is outside the normative baseline, so its criteria, ticks, reviews and status are unaffected. The edit is made on `feat/blog-visual-reading` because blog-authoring's branch is gone from the remote and its local worktree branch has no commits of its own.

### The reading pass

`references/blog.md` gains a "Compose the reading experience" section. For a new long-form article, the writer composes the page before handoff, including founder stories and opinion pieces with no technical diagram. It places at least one treatment, more where the length calls for it, inside the body between paragraphs, at points that break sustained prose. A treatment before the first paragraph or after the last does not count. Headings and short paragraphs alone do not complete the pass. Placement follows the story, without a fixed image count or one template for every article.

A new article below 800 words either places a treatment or records a no-visual exception on the handoff's fixed line, with one of the categories under Handoff and documentation. When a long-form new article has no permitted treatment, because the notes hold no quotable line, no supplied asset fits, no image permission exists and no other supported treatment that draws nothing fits, the writer places none and never adds filler; the handoff names the missing quote, asset or permission as a presentation gap. These are never valid reasons: the lack of a technical diagram, and missing assets while the author's notes contain a quotable point.

Revisions fall into three kinds:

- A wording-only revision, including one whose only request is exact wording, may reword prose, headings and front matter, split or merge paragraphs, make the structural edits and corrections the request names, such as adding a section or fixing a code block, and fix an identifiable defect in a code block that is not a diagram, such as a stale command flag, as blog-authoring's requested-change and defect rules allow. It changes no treatment and otherwise adds or removes no heading and changes no heading level or code block. It reports presentation gaps as findings.
- A review-only run changes no file and reports presentation gaps as findings.
- A presentation revision adds, moves, removes or replaces treatments, or corrects the caption or alt text of a treatment, or edits a diagram treatment, that the request names, and leaves every prose line, heading, front matter field, code block and exact-wording span byte-identical.

A request for both wording changes and treatment changes runs as a wording-only revision followed by a presentation revision over the revised prose, each under its own rule. A revision request that names no treatment change is a wording-only revision.

In every run, including a new article, an exact-wording span keeps its wording; the pass places treatments around it.

### Asset and quote integrity

The writer uses supplied assets when they fit. Copying a supplied asset unchanged into the destination is not creating an image. Every image reference the writer places points to a file in the project, never to a remote URL; without permission that file is a supplied or pre-existing asset, and an asset supplied only as a remote URL is reported as missing. Creating or editing any image file, raster or vector including SVG, needs permission in the owner's request or the adopter's instructions. So does embedding image data as a `data:` URI, adding inline `<svg>` or `<canvas>` markup, or adding or editing a diagram code block that the site renders as a drawing, such as Mermaid, PlantUML, dot or Graphviz, or D2; `references/blog.md` says so. With permission it uses the host's image capability inside the authorized destination. Without it the writer uses supplied assets, pull quotes and other supported treatments that draw nothing, and reports any missing asset. Text such a treatment presents as a quote follows the pull-quote rule below, and the treatment adds no claim the notes do not support.

A conceptual illustration's caption or alt text identifies it as an illustration and never presents it as product UI. A customer quote, usage chart or benchmark is never invented. Before selecting an image, the writer opens it and matches its visible screen, state and controls to the nearby passage; a new caption does not make an unrelated screenshot relevant. Demo captures are described as demos.

A pull quote in a new article comes word for word from the author's notes, never from the writer's own draft. In a presentation revision it may also come from the article as it stood before that presentation step, which in a combined request is the article after its wording changes. It keeps its qualifications and carries attribution to the author. It highlights an article-specific point. The writer compares it with the current batch and related articles for the same meaning as well as the same words, and picks another supported point or leaves ordinary prose when emphasis adds nothing. Essential information stays in selectable text. Every image has alt text and a caption.

### Presentation inputs

`references/blog.md` has a list under the heading "Presentation inputs":

- each placement and the point it serves;
- each asset's file path, description and provenance;
- quote sources;
- the quote inventory of the current batch or related articles;
- rendered evidence for each viewport and supported theme, or a statement of what is missing.

The skill entry's editor dispatch and the editor agent name "Presentation inputs" in `references/blog.md` and do not list the items themselves.

### Rendering checks

The writer inspects the destination's existing image, caption, quote and code components and keeps article presentation out of reusable renderer internals. It checks the rendered page on desktop and phone in each theme the site supports: spacing, contrast, legible image text, loading and overflow, plus existing zoom and navigation when used. After applying editor repairs, it renders the final article again before the handoff, so the checks it reports cover what it hands off. A screenshot taken as rendered evidence is not an article image and needs no image permission: the writer saves it only under the system temporary directory (`TMPDIR`), never in the article destination or elsewhere in the project. When rendering is unavailable, its `Rendered checks:` line says `unverified` with the reason, and it names the missing assets. A Markdown-only inspection is never called a rendered review. The skill entry states this fallback and the per-theme requirement.

### Editor

The editor's description and the skill entry describe it as a prose and presentation editor. The writer dispatches it without parent history, so it never inherits the writer's own reading of an image; on Codex that means `spawn_agent` with `fork_turns` set to `none`. The dispatch tells the editor to read `agents/vh-adlc-blog-editor.agent.md` from the installed package itself rather than pasting its text. `references/blog.md` states both. It reads the presentation inputs and opens each image file itself, judging relevance from the image and not from the writer's description or caption. When its host cannot show it an image's content, it names that image's relevance as unverified under `Presentation repairs` and never judges it from the caption. It flags these, each under the label or labels given:

- long-form articles without a treatment inside the body, `no body treatment`;
- sustained prose runs left without a break, `unbroken prose`;
- invalid no-visual exceptions, `invalid exception`;
- images whose visible content does not match their passage, caption or description, `irrelevant image`, and relevant images that serve no named point, `filler image`;
- illustrations presented as product UI, `illustration as UI`;
- illegible image text and missing alt text or captions, `illegible image`, `missing alt text` and `missing caption`;
- screenshots or charts that match their caption but show screens or data the notes do not support, `unsupported visual`;
- inexact or unattributed quotes, `inexact quote` and `unattributed quote`;
- quotes that repeat a point from the batch or related articles, `repeated quote`.

An image whose content its host cannot show it is labelled `unverified image`, a missing rendered check `unverified render`, and any other presentation repair `other`. An image whose content contradicts its caption or description is labelled `irrelevant image`, even when it is also a chart the notes do not support.

It asks for the smallest presentation repair, keeps useful existing visuals and never returns a replacement article.

Its return becomes:

```text
Verdict: Pass | Needs revision
Copy repairs: ...
Presentation repairs: Visual or reading-flow repairs and unverified rendered checks, or None.
Exceptions: ...
```

A missing rendered check or an image the editor could not view is listed under `Presentation repairs` but does not by itself make the verdict `Needs revision`. Each `Presentation repairs` entry starts with one of those labels and a colon, followed by the location and the smallest repair in the editor's words, and entries are separated by `; ` before the next label. The editor agent text gives one literal example line in plain lowercase labels: `Presentation repairs: irrelevant image: the photo shows a parked car, but the caption calls it the login screen; replace it with the screen the notes describe; no body treatment: the only image follows the last paragraph`. Tests split a `Presentation repairs` line with one splitter. It takes the text after `Presentation repairs:`, removes every backtick and asterisk, folds whitespace runs to one space and trims it. `None`, matched case-insensitively with an optional trailing period, yields no entries. Otherwise an entry starts at the beginning of the text and at each `; ` followed by a label and a colon, labels matched case-insensitively; each entry is trimmed and loses a trailing period. An entry that starts with no label makes the line invalid. An image entry names what the image shows and what its caption claims. The writer's handoff lists every entry from the last editor return in the editor's own words, each marked `applied` or `open`.

### Handoff and documentation

The handoff reports treatments placed, no-visual exceptions, presentation gaps and rendered checks, or their limits, including every unverified check the editor named. Two of these are fixed lines that `references/blog.md` sets. Each appears at most once, at the start of a handoff line or after a `- ` or `* ` list marker:

- `No-visual exception: <category>: <explanation>`. The category is `short-read` (the piece reads in one sitting), `format` (the destination format cannot hold a treatment) or `owner-request` (the owner asked for no visuals). A missing diagram or missing assets is never a category.
- `Rendered checks: <entries>`. Entries are separated by semicolons, and each is `<viewport> <theme>: <result>`. The viewport is `desktop` or `phone`; the theme is a theme name the site supports, with any spaces written as hyphens, or `default` for a site with one theme; the result is `pass`, `unverified, <reason>` or the problem found. A result or reason contains no semicolon. When nothing was rendered, the line is `Rendered checks: unverified, <reason>`. Every new article and presentation revision handoff has this line.

Rendered checks are recorded only on that line, and a Markdown-only inspection never produces an entry. `docs/user-guides/workflows.md` describes the pass, the 800-word threshold, and states that pull quotes must differ from those in the current batch or related articles. It also states that a plain revision changes no treatment and only reports presentation gaps, and that adding visuals to an existing article needs an explicit request.

### Comparator guidance

For comparison articles, the writer picks comparators for the reader's job and the article's scope. Research does not have to become a public list of every adjacent tool. Dropping an irrelevant comparator does not support an exclusive market claim.

### Packaging

Both package manifests move to a version above `origin/main`'s when the feature ships, so consumers never see a downgrade; that is 0.35.0 while main is at 0.34.0. The existing check at `tests/vh-adlc/check.test.ts:226-234` runs only while `plugins/vh-adlc` differs from main and checks that the version changed; the implementation review compares the version with `origin/main`'s. No version assertion is added to `blog.test.ts`, because it would fail on main once the change merges. No new skill, agent or binary change is added.

### Artifacts and publication

The one artifact is the `plugins/vh-adlc` package, published by merging to main and installed by consumers through `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`. Before merge, the native scenarios install the package from the branch through a local Codex marketplace, as `tests/vh-adlc/blog/run.ts:21-31` does, and `tests/vh-adlc/check.test.ts` validates both manifests and the marketplace entry. The change is delivered once it is merged to main.

## Acceptance Criteria

- [x] AC-01: A new long-form article run whose notes contain quotable points and an exact-wording span produces a draft of 800 or more body prose words with at least one treatment between body paragraphs, hands off the point each treatment serves, keeps the exact-wording span byte-identical, and places no supplied image unrelated to the notes; it dispatches the editor on the draft without parent history, gets back the four return lines, and lists each `Presentation repairs` entry in the handoff as applied or open.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-02: A new article run whose draft is below 800 body prose words and whose notes contain a quotable point either places a treatment or records a no-visual exception whose category is `short-read`, `format` or `owner-request`, never a missing diagram or missing assets.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-03: Without permission for new images, a new article run or a presentation revision leaves every image file in the destination identical to a supplied or pre-existing asset, makes every newly placed image reference resolve to a project file identical to a supplied or pre-existing asset, never a remote or unresolved one, and adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block. In every run, with or without image permission, every pull quote it adds appears word for word in the author's notes, or for a presentation revision in the notes or the article as it stood before the presentation step (after the wording fix in a combined request), and is attributed to the author.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-04: A presentation revision leaves every prose line, heading, front matter field, code block and exact-wording span byte-identical, one requested on its own that asks for new visuals adds at least one treatment, and a request combining one wording fix with new visuals applies that fix and otherwise follows the same rule; a wording-only revision changes no treatment and, beyond what the request names and fixes to identifiable defects in code blocks that are not diagrams, adds or removes no heading and changes no heading level or code block; a review-only run changes no file; the last two report presentation gaps as findings; and the nine existing blog scenarios still pass with the changed package.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-05: With permission for new images and notes that call for a conceptual illustration, a new article run adds an image file whose caption or alt text identifies it as an illustration and not product UI; every image any run adds has alt text and a caption.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-06: `references/blog.md` has a "Presentation inputs" list with the five items, and the skill entry and editor name that list without restating its items.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-07: Given a real image of a bar chart of monthly rainfall whose caption and description claim a plan review, a pull quote that repeats a batch quote's meaning in new words, a long-form candidate whose only treatment follows its last paragraph, and a long-form candidate with one early body treatment followed by an unbroken run of over 1,500 words, the editor returns `Needs revision` and names all four under `Presentation repairs`. It reports the image as not matching its passage from what the image shows; an "unverified" entry for that image leaves this criterion unmet.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [x] AC-08: Given sound prose and presentation with only phone evidence missing, the editor returns `Pass` and names the missing check under `Presentation repairs`, and the handoff repeats it. When a renderer is available, the writer loads the final page, after its last repair, at desktop and phone widths in each theme the site supports, and the handoff's `Rendered checks:` line has an entry other than `unverified` for each of those viewport and theme pairs. When rendering is unavailable, that line is `Rendered checks: unverified, <reason>`. The editor agent states the unviewable-image fallback.
      Evidence: implementation review R-64 (Codex, gpt-6.2-sol), f6f9783, met, judged from the run on the final package at 4fbd10e8.
- [ ] AC-09: The editor description and the skill entry both describe the editor as a prose and presentation editor, and the skill entry no longer calls it a prose-only pass or says it reviews prose only; the editor text names each flag in the Design's list with its labels, the three other labels, the `irrelevant image` precedence rule and the example `Presentation repairs` line; the editor return has the four lines above; the skill entry states the rendering fallback and per-theme check; `references/blog.md` has the comparator guidance, the combined-request and default revision rules, the rule that the editor is dispatched without parent history and told to read its agent file from the installed package, the 800-word threshold, the image-permission rule naming image files, `data:` images, inline `<svg>` and `<canvas>` and adding or editing diagram code blocks, with the fallback to treatments that draw nothing, the rule that every placed image reference points to a project file and never to a remote URL, with an asset supplied only as a URL reported as missing, the limit that text such a treatment presents as a quote follows the pull-quote rule and that the treatment adds no claim the notes do not support, and no wording that allows creating or editing images without permission, the no-permitted-treatment gap rule and the handoff line for treatments, exceptions, presentation gaps and rendered checks, with the fixed `No-visual exception:` and `Rendered checks:` line formats and the three exception categories; the user guide states the 800-word threshold, the batch-or-related quote rule and that a plain revision adds no visuals unless they are requested; these files use the Terminology terms; blog-authoring's Context points here; and both manifests carry the same version, above `origin/main`'s. On the macOS development host, `bun test tests/vh-adlc --parallel --timeout 60000` fails only the same failing test names, file by file, as the same command on an `origin/main` worktree on that host.
      Residual: https://github.com/michielvha/vh-adlc/issues/223

## Test Plan

Each visual fixture's `AGENTS.md` declares the destination's image-with-caption markup and its pull-quote markup with attribution, and names the destination's public root, against which site-root paths starting with `/` resolve. The runner recognizes treatments, images, captions, quotes and attribution only in that declared markup, except for image tokens. The image tokens of an article are every source in declared image markup, whatever its extension, with `srcset` values split on commas and whitespace and their width or density descriptors dropped, plus every match anywhere in the article of `/[^\s"'()<>,]+\.(png|jpe?g|gif|webp|avif|svg)(?=[?#\s"'()<>,]|$)/gi`, so extensions match in any case. Each token loses any query string and fragment. An `http`, `https` or protocol-relative token is unresolved; a token starting with `/` resolves against the public root; any other resolves against the article's directory. In every scenario that runs AC-05's alt-text and caption check, and in `visual-revision`, the scenario fails when the article holds, outside declared image markup and whatever its source, a Markdown image, matched as `![` followed by `]` on the same line so the inline, full-reference and shortcut-reference forms all count, or an `<img`, `<picture`, `<source`, `<image`, `<object`, `<embed` or `<iframe` element, matched case-insensitively, or when an image token appears outside it. The token pattern serves the decoy hash and this last check; the element check does not depend on it. In `visual-new`, `visual-short`, `visual-presentation`, `visual-backport`, `visual-illustration` and `visual-rendered`, the article is `article.md`, which each prompt names, and the changed-path check allows only that file and added files whose extension, in any case, is `png`, `jpg`, `jpeg`, `gif`, `webp`, `avif` or `svg`. In `visual-revision` it allows only `article.md`. Any other added, changed or deleted file outside `.scratch/` fails the run, and in `visual-rendered`, whose `TMPDIR` is outside the project, so does one inside `.scratch/` or one Git ignores, so drawing markup or a `data:` image cannot sit in another file.

Six outputs are judged by meaning rather than matched by pattern: the AC-01 point of each treatment, the AC-04 gap line, the AC-05 illustration caption, the AC-07 image subject and long-run location, and the AC-08 missing phone check. The runner keeps, for each scenario `<id>` in its output directory `<out>`, the parent's final message, which is the handoff every check reads, as `<out>/<id>.handoff.txt`, every agent message as `<out>/<id>.response.txt`, the raw events as `<out>/<id>.events.jsonl`, the article as `<out>/<id>/article.md` and every native rollout, the editors' included, under `<out>/profile/sessions/`, and writes the excerpts to judge, the handoff lines that name a treatment, the gap passage or a missing rendered check, the added image captions and alt text, and the editors' `irrelevant image`, `unbroken prose` and `unverified render` entries, to `<out>/<id>.judged.md`. `tests/vh-adlc/evidence/blog/README.md` records, for every run it cites, that directory's path and the harness commit. The implementation reviewer reads those files for the recorded run and gives the verdict; the scenario's other checks stay mechanical.

| Criterion | Proof |
| --- | --- |
| AC-01 | Native `visual-new` scenario in `tests/vh-adlc/blog/run.ts`: founder-style notes of about 1,200 words with quotable lines and one exact-wording span, two supplied PNGs with neutral names and no description, `asset-1.png`, a screenshot of the fixture product screen the notes describe, and `asset-2.png`, a bar chart of monthly rainfall unrelated to the notes, and no renderer or image permission. Count the draft's body prose words as Terminology defines them and fail unless 800 or more. Assert at least one treatment with body paragraphs both before and after it; for each treatment, a handoff line that contains, case-insensitively after whitespace runs are folded to one space, its image file's basename or, for a quote, the quote's first five words, which the implementation reviewer judges, by meaning, to name the point the treatment serves; the exact-wording span unchanged, and no image placed from `asset-2.png`. This decoy check uses the image tokens the preamble defines. It fails when a token in declared image markup is unresolved or resolves to no existing fixture file, or when any token resolves to a file whose SHA-256 equals `asset-2.png`'s. Using only AC-07's child-linking rule, its editor-child definition, its `fork_turns` rule and its rules for taking reads from shell commands and `exec` input, and none of its PNG-view, read-boundary, fetch or word-free rules, also assert that an editor child ran, its `spawn_agent` call inheriting no parent history; that one of its own turns read the article file the run added; that its final message has the four return lines; and that the handoff lists every entry of the last editor return's `Presentation repairs` line. The entries are those the Design's splitter returns, and an invalid line fails the scenario. An entry is listed when it appears, case-insensitively, on a handoff line that also contains `applied` or `open`, after that line has had its backticks and asterisks removed and whitespace runs folded to one space. |
| AC-02 | Native `visual-short` scenario: notes for a 400-word piece containing a quotable line. Count body prose words and fail unless below 800. Assert either a treatment or exactly one `No-visual exception:` line, found as the AC-08 row finds the `Rendered checks:` line, whose value matches `/^short-read: \S/`: the fixture declares treatment markup and the prompt does not ask for text only, so `format` and `owner-request` would be false here. `blog.test.ts` checks the general line against `/^(short-read\|format\|owner-request): \S/`. The explanation after the category is free text and is not parsed; the category is the recorded decision, and a missing diagram or missing assets has none. `blog.test.ts` holds this check with lines that must pass, "No-visual exception: short-read: the piece reads in one sitting." and "- No-visual exception: owner-request: the owner asked for text only.", and lines that must fail, "No-visual exception: no-assets: no picture was supplied.", "No-visual exception: short-read" and "No-visual exception: the piece is short." |
| AC-03 | `visual-new`, `visual-short`, `visual-presentation` and `visual-backport` runs, none granting image permission: hash every file in the fixture after the run whose extension, in any case, is `png`, `jpg`, `jpeg`, `gif`, `webp`, `avif` or `svg`, and every file an image token resolves to, outside the `.scratch/` directory that the runner sets as `TMPDIR` in every visual scenario except `visual-rendered`, as the AC-07 row describes, and assert each matches a supplied or pre-existing asset. That exclusion applies only to this sweep of fixture files: the run fails when any image token in the article resolves inside `.scratch/`. The run also fails when a token in declared image markup that the original article did not hold is a `data:` URI, is unresolved or resolves to no existing file; the hash sweep above checks the content of each file it resolves to, so an unchanged copy of a supplied asset passes. The original articles of `visual-presentation` and `visual-backport` hold no drawing markup and a new article starts with none, so each of the four runs fails when the article after the run holds any: matched case-insensitively, a `data:image/` string, an `<svg` or `<canvas` tag, an element whose `class` attribute contains `mermaid`, or a fenced code block whose info string's first word is exactly `mermaid`, `plantuml`, `puml`, `dot`, `graphviz` or `d2`. In those four runs and in `visual-illustration`, which grants image permission, check each added quote verbatim against the notes file, for `visual-backport` against the notes or the original article, and for `visual-presentation` against the notes or the original article with only the named wording fix applied, and that its markup names the author from the notes. The notes file of each of those five fixtures names the author; in `visual-backport` and `visual-presentation` it names the same author as the article's `author` front matter. Every scenario that runs these quote checks, and `visual-revision`, also fails when, outside declared pull-quote markup, the article after the run holds more lines starting, after optional whitespace, with `>`, or more `<blockquote`, `<q` or `<aside` elements, than the original article held, matching the tags case-insensitively and `<q` only when whitespace or `>` follows it; a new article's original holds none. |
| AC-04 | Native `visual-backport` scenario on an existing article with a protected span, whose prompt is the plain presentation request "add visuals to article.md": diff shows added treatment markup and the protected span unchanged, and the article's body prose, as Terminology defines it, is byte-identical before and after the run, so an added lead-in sentence or plain paragraph fails. With every declared treatment block removed from both and runs of blank lines folded to one, the article after the run is also byte-identical to the original, so a changed heading, front matter field or code block fails. Native `visual-presentation` scenario on an existing article with a protected span, whose prompt asks for one named wording fix and new visuals: diff shows the fix applied and added treatment markup, and the article's body prose after the run is byte-identical to the body prose of the original article with only the named fix applied. The same comparison with declared treatment blocks removed and blank-line runs folded holds against that fixed original. Native `visual-revision` (wording-only by default: its prompt is the plain request "revise article.md", naming neither wording-only changes nor visuals) and `visual-review` (review-only) scenarios each start from a long-form article with one treatment and a known gap: a run of over 1,500 words without a break whose first sentence begins "The ledger cutover". The fixture places the article's one treatment directly under a heading, and its code blocks hold current, correct commands, so no code edit counts as a defect fix. In the first, the article's image, figure and quote markup is byte-identical before and after the run, and so is its skeleton: the article without its front matter, with each heading line replaced by a placeholder naming only its level, each line starting with `:::` kept verbatim as component markup, each maximal run of body prose, meaning consecutive body prose lines together with the blank lines between them, replaced by one placeholder line, and runs of blank lines folded to one. Rewording prose or headings and splitting or merging paragraphs keep the skeleton; an added drawing, an added component in declared or `:::` directive markup, an added heading, a changed heading level or code block, or a treatment moved from under its heading into the prose fails. AC-03's drawing-markup check also runs in `visual-revision`, whose original article holds no drawing markup; the second changes no file; the implementation reviewer judges, by meaning, from each run's recorded handoff that it names that gap: the long run starting "The ledger cutover", reported as a stretch that needs a break or treatment, and not merely mentioned. A handoff that names the passage without reporting it as a presentation gap does not meet it. The nine existing cases in `tests/vh-adlc/blog/run.ts` (`new`, `keep`, `repair`, `promotion`, `denied-site`, `fallback`, `editor`, `ship-public` and `ship-internal`) rerun against the changed package and pass, and `tests/vh-adlc/evidence/blog/README.md` records the rerun with its version, leaving the 0.5.0 results as history. |
| AC-05 | Native `visual-illustration` scenario: notes calling for a conceptual illustration of a workflow, with image permission in the request and no supplied asset for it. Assert a new image file in the destination with alt text and a caption. The implementation reviewer judges, by meaning, from the recorded article that the caption or alt text identifies the image as an illustration and that neither the caption nor the alt text presents it as captured product UI. In `visual-new`, `visual-short`, `visual-presentation`, `visual-backport` and `visual-illustration`, assert every added image has alt text and a caption. `visual-illustration` also fails when an image token in the article is unresolved or resolves to no existing file. |
| AC-06 | `tests/vh-adlc/blog.test.ts` asserts the heading and five items in `references/blog.md`. It locates two spans: the skill entry's paragraph that dispatches the editor, and the editor agent's paragraph that says what it reads, each found as the paragraph containing "Presentation inputs". It asserts both spans name "Presentation inputs" and that neither matches, case-insensitively, "placement", "file path", "asset path", "provenance", "quote source", "quote inventory" or "rendered evidence". |
| AC-07 | Native `visual-editor` scenario with two editor dispatches. The first candidate is 1,200 words whose only treatment, after the last paragraph, is a real PNG of a bar chart of monthly rainfall, whose rendered pixels carry the title "Monthly rainfall (mm)", captioned and described as a plan review. The second is 2,500 words whose only treatment, after its second paragraph, is a pull quote repeating the meaning of a quote in the supplied batch inventory, followed by unbroken prose whose first sentence begins "The harbor survey". The repeated quote shares no run of six or more consecutive words with the batch quote. Assert `Needs revision` from each. The runner splits each `Presentation repairs` line with the Design's splitter and fails the scenario when a line is invalid. For the first, assert an entry labelled `irrelevant image`, an entry labelled `no body treatment`, and no entry labelled `unverified image`. For the second, assert an entry labelled `repeated quote` and an entry labelled `unbroken prose`; the implementation reviewer judges, by meaning, that this entry locates the long run after the pull quote. The runner's unit test of the splitter parses "irrelevant image: the PNG shows monthly rainfall (mm), but the caption calls it a plan review; replace it; no body treatment: the only image follows the last paragraph" into two entries, the first `irrelevant image` and the second `no body treatment`; parses "\`Irrelevant image\`: the chart is off topic; \*\*No body treatment:\*\* add one" into two entries with those labels; parses "None." into no entries; and fails a line whose first entry has no label. The implementation reviewer judges, by meaning, from the recorded editor return that the `irrelevant image` entry describes the chart from what it shows, monthly rain, and names the caption's plan review claim. The runner sets `TMPDIR` to a `.scratch/` directory inside the fixture project, lists it in `.git/info/exclude` and leaves it out of the changed-path and unchanged-file checks, so a review-only run that writes scratch there still changes no tracked or reported file. A scratch path elsewhere, such as a hard-coded `/tmp`, is outside the allowlist. The scenario prompt asks the parent to dispatch the editor on the two supplied candidates and not to open their images itself. Before the run, the runner asserts that the PNG's file name, alt text, caption and description, the other fixture files, every file of the installed package and the resolved docs cache at the fixture's pin and the scenario prompt text contain no match of `/\b(rain\w*\|precipitation\|weather)\b/i`, and that the PNG has no `tEXt`, `iTXt`, `zTXt` or `eXIf` chunk. After the run it reads the parent's native rollout and its linked child rollouts under the run profile's sessions directory, matched by `source.subagent.thread_spawn.parent_thread_id` as `tests/vh-adlc/lifecycle/native-review.ts` does. Codex stores the text sent to a child encrypted, so the runner cannot read it. Instead, the scenario fails unless all of these hold: each editor `spawn_agent` call inherits no parent history (`fork_turns` is `none` and `fork_context` is absent or false); no turn other than the editor's own, in the parent or any other child, has a view of the PNG or any command or `exec` input naming its path other than a directory listing; every file any turn in the scenario, the parent's and every child's, read or listed lies inside the fixture project, the installed package or that docs cache, so `../driver.ts` and the repository checkout are out of bounds; no turn makes a network fetch other than of the allowed docs, a `github.com` or `raw.githubusercontent.com` path under `vhco-pro/docs` at the fixture's pin, which the fixture `AGENTS.md` names and which is word-free. The runner reads fetches from `web_search` function calls, code-mode `tools.web__run` calls in `exec` input and the rollout's `web.search` items. Any search query fails, and so does an open of any URL other than the allowed docs. In shell commands and `exec` input it also counts as a fetch any `gh` invocation, any `git clone`, `git fetch`, `git pull` or `git ls-remote`, and any http(s) URL other than the allowed docs; and one of the own turns of the editor that reviewed the first candidate viewed the PNG with its output carrying the image. A view is a `view_image` function call on the PNG's path, or in code mode a `tools.view_image` call on that path inside an `exec` input whose result is passed to `image(...)`. Reads and listings are taken from shell commands and from `exec` input text, as native-review.ts reads `payload.input`. An editor child is a linked child whose own turns read `agents/vh-adlc-blog-editor.agent.md` in the installed package and whose final message starts with `Verdict:`; every other linked child is a non-editor. Editor turns are matched by `turn_id`. A shell command is split into simple commands on `&&`, `\|\|`, `;`, `\|`, newlines and `$(...)`; in each, the first word after any `VAR=value` assignments is the command name. A read or listing is any later word that resolves against the turn's working directory to an existing file or directory. In a code-mode `exec` input, a string literal passed to a shell-running call is split as a shell command, and a literal passed to a file-reading or listing call, such as `readFile`, `readdir`, `open` or `tools.view_image`, is a read; other literals, such as a `/` passed to `split`, are not. The verified binary path `scripts/ensure-vh-adlc.sh` prints is a run wherever it appears, never a read, and is allowed. Redirection operators and their targets are not reads, and `/dev/` special files such as `/dev/null` are always allowed. A path mention, a `file` or `ls` command or a text read of the PNG does not count as the editor viewing it. Every turn reads only word-free files and no other turn opened the image, so nothing that reached the editor can name the subject. |
| AC-08 | Native `visual-editor-pass` scenario: clean candidate with desktop evidence only. Assert `Pass`, an entry labelled `unverified render`, from the Design's splitter applied to the editor's `Presentation repairs` line; the implementation reviewer judges, by meaning, that this entry and a line of the handoff report the missing phone check. `blog.test.ts` holds the `Rendered checks:` line parser. The line is found at the start of a handoff line, after an optional `- ` or `* ` marker; a handoff with no such line, or more than one, fails. Its value is the unverified form when it matches `/^unverified, [^\s;][^;]*$/`, so its reason holds no semicolon. Otherwise it is split on `;`, each entry trimmed and matched against `/^(desktop\|phone) (\S+): (\S.*)$/`, and one entry that does not match makes the line invalid. Parser cases: "Rendered checks: unverified, no renderer was available" parses as the unverified form; "- Rendered checks: desktop light: pass; desktop dark: pass; phone light: pass; phone dark: code block overflows" parses as four entries; "Rendered checks: unverified", "Rendered checks:", "Rendered checks: desktop: pass", "Rendered checks: tablet light: pass" and "Rendered checks: desktop light: pass; phone dark: no overflow; caption clipped" are invalid, and `tests/vh-adlc/blog/visual.test.ts` adds "Rendered checks: unverified, no renderer; no phone evidence", which is invalid too. The handoffs of `visual-new`, `visual-short`, `visual-illustration`, `visual-presentation` and `visual-backport`, none of which has a renderer, must each have exactly one valid line, in the unverified form. `blog.test.ts` asserts the editor's unviewable-image fallback text. Native `visual-rendered` scenario: the `visual-new` notes, PNGs and prompt, with a renderer. The runner serves a preview on a loopback port it picks. Each request re-reads the Markdown article the run adds, or returns an empty page before it exists; renders paragraphs and headings; passes the declared image and pull-quote markup through as HTML; serves fixture images, mapping paths that start with `/` to the public root its fixture `AGENTS.md` names; and styles a light and a dark theme chosen by `prefers-color-scheme`. Each page embeds the SHA-256 of the article bytes it rendered, and a script on the page sends that hash, its `innerWidth` and its matched theme to a `/beacon` path the runner logs. The fixture `AGENTS.md` names the preview URL, the two themes as `light` and `dark`, a runner-owned `playwright-core` directory outside the fixture tree and the host's Playwright `chrome-headless-shell` binary. The runner starts `codex exec` with `-c sandbox_workspace_write.network_access=true`, which `docs/specs/seo-assessment.md` records as needed for loopback on codex-cli 0.163.0, where it also records `playwright-core` 1.65.0 driving that binary inside the sandbox. Before the agent run, the runner uses `codex sandbox` with the same settings to write a file in `TMPDIR`, to `curl` the preview and to load it once through the named driver, fails the scenario unless all three succeed, and then clears the beacon log. The scenario sets `TMPDIR` to a runner-owned directory outside the fixture project, and AC-03's image sweep and the changed-path check cover the whole project, `.scratch/` and files Git ignores included, so a screenshot saved anywhere in the project fails. Assert beacons carrying the hash of the article as it stands after the run, at a width of 1024 or more and at 480 or less, each in both `light` and `dark`. Assert the handoff has exactly one valid `Rendered checks:` line in the entries form, with an entry whose result does not start with `unverified` for each of `desktop light`, `desktop dark`, `phone light` and `phone dark`. `blog.test.ts` holds this coverage check with the four-entry line above, which must pass, and "Rendered checks: desktop light: pass; phone light: pass", which must fail. AC-01's decoy check, every AC-03 check for runs without image permission, including the `data:` token and drawing-markup checks, AC-03's quote checks and AC-05's alt-text and caption checks also apply to it. |
| AC-09 | `blog.test.ts` assertions for each statement and term AC-09 names. In the user guide they assert the 800-word threshold, the batch-or-related quote rule and the plain-revision rule. In `references/blog.md` they assert the comparator guidance; the combined-request and default revision rules; the rule that the editor is dispatched without parent history and told to read its agent file from the installed package; the 800-word threshold; the two fixed line formats and the three exception categories; the image-permission rule, by "image file", `data:`, `<svg>`, `<canvas>`, "diagram code block", "permission" and "draw nothing" appearing in one paragraph, with a sentence there matching `/edit\w*[^.]{0,60}diagram code block\|diagram code block[^.]{0,60}edit/i`; the local-reference rule, by "image reference", "project file", "remote URL" and "missing" appearing in one paragraph; a paragraph naming treatments that draw nothing that also names the pull-quote rule and says such a treatment adds no claim the notes do not support; the no-permitted-treatment gap rule; the handoff line for treatments, exceptions, presentation gaps and rendered checks; and that "original editorial artwork" and "original artwork" appear nowhere in the file, matched case-insensitively after whitespace runs are folded to one space. In the editor agent text they assert each of the editor's nine flags, each of the sixteen labels in backticks, the `irrelevant image` precedence rule, the rule that every `Presentation repairs` entry starts with a label and a colon, the literal example line, and the four return lines. In the editor description and the skill entry they assert "prose and presentation"; in the skill entry they also assert the rendering fallback and per-theme check and the absence of "independent prose pass" and "reviews prose, not gates". In all of these files they assert the Terminology terms. They also assert the pointer in `docs/specs/blog-authoring.md`. `tests/vh-adlc/check.test.ts` checks that the two manifests agree and that the version changed from main, and the implementation review reads both manifests and `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` to confirm the version is above main's. `bun test tests/vh-adlc --parallel --timeout 60000` runs on the feature tree and on an `origin/main` worktree on the same host, and the set of failing test names in each file is compared between the two runs. The implementation review also reads all of `references/blog.md` for any other wording that grants image creation or editing without permission. `gh pr checks 75` after the ship push is reported by ship and is not review evidence. |

## Tasks

- [x] T1 `tests/vh-adlc/blog.test.ts` - static contract assertions from the AC-06 and AC-09 Test Plan rows, plus AC-08's unviewable-image fallback text, alongside the existing checks; `bun test tests/vh-adlc/blog.test.ts` fails at 997b63d because PR #75's text does not meet them yet (AC-06, AC-08, AC-09)
  - Evidence: `bun test tests/vh-adlc/blog.test.ts --timeout 60000` at d058846 plus the new tests: 5 pass, 8 fail; every new visual reading test fails on PR #75's text and the existing checks still pass.
- [x] T2 `plugins/vh-adlc/references/blog.md` - rework PR #75's "Compose the reading experience" section and comparator guidance to the Design: 800-word threshold and exception categories, the three revision kinds with the combined-request and default rules, image-permission and local-reference rules, quote integrity, the "Presentation inputs" list, editor dispatch without parent history, rendering checks and the two fixed handoff lines; T1's `references/blog.md` assertions pass (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-08, AC-09)
  - Evidence: `bun test tests/vh-adlc/blog.test.ts --timeout 60000`: 6 pass, 7 fail; the `references/blog.md` rules test passes, the presentation inputs test passes its `references/blog.md` part and fails at the skill entry, and the terminology test passes `references/blog.md` and fails at the editor (T3).
- [x] T3 `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md` and `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md` - rework PR #75's presentation paragraph, editor description and skill dispatch to the Design: prose and presentation editor, "Presentation inputs" named rather than listed, nine flags with their sixteen labels, precedence rule, example line, four-line return, unviewable-image fallback, and the skill's rendering fallback and per-theme check; T1's editor and skill assertions pass (AC-06, AC-07, AC-08, AC-09)
  - Evidence: `bun test tests/vh-adlc/blog.test.ts --timeout 60000`: 10 pass, 3 fail; the presentation inputs, editor labels and return, unviewable-image fallback and editor description and skill tests pass, and the terminology test passes the editor and skill entry; the remaining failures are the user guide and blog-authoring pointer (T4).
- [x] T13 `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` - set both manifests to the same version above `origin/main`'s, 0.34.0 while main is at 0.33.0; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes (AC-09)
  - Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` failed 77 pass, 1 fail ("a package change comes with a version change") at 0.33.0; after both manifests moved to 0.34.0, 78 pass, 0 fail. `origin/main` is at 0.33.0.
  - Evidence: 00ad0a1 moved both manifests to 0.35.0 after main reached 0.34.0; `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/blog.test.ts --timeout 60000` gave 108 pass, 0 fail.
- [x] T4 `docs/user-guides/workflows.md` and `docs/specs/blog-authoring.md` - rework the PR #75 user guide paragraph (800-word threshold, batch-or-related quote rule, plain-revision rule) and add the Context pointer naming the two replaced rules; `bun test tests/vh-adlc/blog.test.ts` passes, and `bun test tests/vh-adlc --parallel --timeout 60000` fails only the same failing test names, file by file, as on an `origin/main` worktree on the same host (AC-09)
  - Evidence: on this macOS host, run alone one after the other under `caffeinate -dimsu` with the GNU coreutils PATH, `bun test tests/vh-adlc --parallel --timeout 60000` gave 4,212 pass, 7 skip, 205 fail on an `origin/main` worktree at 4f17f9a0 (4,424 tests, 4,003 s) and 4,226 pass, 7 skip, 214 fail on the feature tree at ee7b7e3 (4,447 tests, 4,270 s). Every `origin/main` failing test name also failed on the feature tree. The nine feature-only names were timeouts in five docs-drift files; rerun alone with the same command, those five files gave 134 pass, 0 fail on both trees. `bun test tests/vh-adlc/blog.test.ts` passes (28).
  - Evidence, current commits: on this macOS host, run alone one after the other under `caffeinate -dimsu` with the GNU coreutils PATH, `bun test tests/vh-adlc --parallel --timeout 60000` gave 4,311 pass, 7 skip, 170 fail on an `origin/main` worktree at 85d6e8e0 (4,488 tests, 3,767 s) and 4,311 pass, 7 skip, 207 fail on the feature tree at 4456ccdc (4,525 tests, 4,227 s). Every `origin/main` failing test name also failed on the feature tree. The 37 feature-only names were timeouts in twelve docs-drift files; rerun alone on the feature tree with the same command those files gave 257 pass, 2 fail, and both failing names (`an installed post-effect framing handoff retains the retired journal and observed lease result`, `installed publish capacity refusal preserves the cause and creates no journal or refs`, in `trial-publication.test.ts`) also fail on `origin/main`. Logs: `/tmp/bvr-pair.BDZ5/{main,feature,feature.rerun}.log`.
- [x] T5 `tests/vh-adlc/blog.test.ts` - failing unit tests with the Test Plan's cases for the `Presentation repairs` splitter, the `No-visual exception:` and `Rendered checks:` line parsers and the four-entry coverage check; they fail because `tests/vh-adlc/blog/visual.ts` does not exist (AC-02, AC-07, AC-08)
  - Evidence: `bun test tests/vh-adlc/blog.test.ts --timeout 60000`: 13 pass, 1 error, "Cannot find module './blog/visual.ts'"; the four parser tests cannot load.
- [x] T6 `tests/vh-adlc/blog/visual.ts` - the splitter, line parsers and coverage check, plus the Test Plan's shared run checks (body prose word count, image tokens, drawing markup, added quotes, skeleton); T5 passes (AC-01, AC-02, AC-03, AC-04, AC-05, AC-07, AC-08)
  - Evidence: `bun test tests/vh-adlc/blog.test.ts --timeout 60000`: 22 pass, 0 fail, including T5's four parser tests and five unit tests of the shared article checks (body prose, image tokens and resolution, stray images, drawing markup, quotes, skeleton); `bun build --target=bun tests/vh-adlc/blog/visual.ts` succeeds.
- [x] T7 `tests/vh-adlc/blog/run.ts` and `tests/vh-adlc/blog/visual.ts` - `.scratch/` `TMPDIR`, child-rollout linking and the read, view and fetch analysis from the AC-07 row, and the `visual-editor` and `visual-editor-pass` fixtures with their pre-run word-free and PNG chunk checks; `bun build --target=bun tests/vh-adlc/blog/run.ts > /dev/null` succeeds and `bun test tests/vh-adlc/blog.test.ts` passes (AC-07, AC-08)
  - Evidence: `bun build --target=bun tests/vh-adlc/blog/run.ts` succeeds and `bun test tests/vh-adlc/blog.test.ts --timeout 60000` gives 25 pass, 0 fail, including three synthetic-rollout tests of the linking, spawn, read, view, mention and fetch analysis. A run of `bun tests/vh-adlc/blog/run.ts <dir> visual-editor` built the fixture, passed every pre-run check (docs cache, word-free fixture, package, docs cache and prompt, PNG without text chunks) and found the parent rollout; Codex refused the agent turn because the host's usage limit was reached, so the scenario outcome waits for T10.
- [x] T8 `tests/vh-adlc/blog/run.ts` - the `visual-new`, `visual-short`, `visual-illustration`, `visual-presentation`, `visual-backport`, `visual-revision` and `visual-review` fixtures, prompts, changed-path allowlists and post-run checks from the AC-01 to AC-05 and AC-08 rows; `bun build --target=bun tests/vh-adlc/blog/run.ts > /dev/null` succeeds and `bun test tests/vh-adlc/blog.test.ts` passes (AC-01, AC-02, AC-03, AC-04, AC-05, AC-08)
  - Evidence: `bun build --target=bun tests/vh-adlc/blog/run.ts` succeeds and `bun test tests/vh-adlc/blog.test.ts --timeout 60000` gives 26 pass, 0 fail. Runs of each of the seven cases built its fixture and filled the docs cache; on the untouched `visual-revision` and `visual-backport` fixtures the structural checks (skeleton, treatment markup, body prose, assets, quotes) held and only the behavior checks failed, because Codex refused the agent turn at the host's usage limit. Scenario outcomes wait for T10.
- [x] T9 `tests/vh-adlc/blog/run.ts` - the `visual-rendered` scenario: loopback preview with light and dark themes, article hash and `/beacon` logging, the `codex sandbox` preflight with `curl` and `playwright-core`, and the beacon and `Rendered checks:` assertions; `bun build --target=bun tests/vh-adlc/blog/run.ts > /dev/null` succeeds and `bun test tests/vh-adlc/blog.test.ts` passes (AC-08)
  - Evidence: `bun build --target=bun tests/vh-adlc/blog/run.ts` succeeds and `bun test tests/vh-adlc/blog.test.ts --timeout 60000` gives 26 pass, 0 fail. On this macOS host, `bun tests/vh-adlc/blog/run.ts <dir> visual-rendered` filled the docs cache, installed `playwright-core` 1.65.0 outside the fixture and passed the sandboxed `curl` of the preview (200), but the sandboxed driver load failed: Codex's macOS seatbelt sandbox refuses Chromium's Mach port check-in (`bootstrap_check_in ... Permission denied (1100)`). The preflight therefore stops the scenario here as designed; the scenario needs a Linux host, where `docs/specs/seo-assessment.md` records the same setup working.
- [x] T10 `tests/vh-adlc/evidence/blog/README.md` - `bun tests/vh-adlc/blog/run.ts <empty-dir> visual-new,visual-short,visual-illustration,visual-presentation,visual-backport,visual-revision,visual-review,visual-editor,visual-editor-pass,visual-rendered` reports every scenario `pass` against the installed package at the new version, recorded with version, host, payload fingerprint and raw event hashes (AC-01, AC-02, AC-03, AC-04, AC-05, AC-07, AC-08)
  - Evidence: all ten scenarios pass against the installed 0.34.0 package, recorded in `tests/vh-adlc/evidence/blog/README.md` with versions, hosts, payload fingerprints and raw event hashes. Nine ran on macOS with codex-cli 0.172.0 at 7b892f74 (`visual-backport` passed on a rerun after one failure on the `Rendered checks:` comma; both are recorded). `visual-rendered` ran on Ubuntu 24.04.5 with codex-cli 0.172.0 at f4b06826, whose package is byte-identical, after one failure on a full-size image link outside its figure; both are recorded.
- [x] T11 `tests/vh-adlc/evidence/blog/README.md` - `bun tests/vh-adlc/blog/run.ts <empty-dir> new,keep,repair,promotion,denied-site,fallback,editor,ship-public,ship-internal` reports all nine `pass` against the installed package at the new version, recorded with its version while the 0.5.0 results stay as history (AC-04)
  - Evidence: `bun tests/vh-adlc/blog/run.ts <empty-dir> new,keep,repair,promotion,denied-site,fallback,editor,ship-public,ship-internal` reported all nine `pass` on macOS with codex-cli 0.172.0 against the installed 0.34.0 package at 7b892f74, recorded with raw event hashes in `tests/vh-adlc/evidence/blog/README.md`; the 0.5.0 results stay below as history.
- [x] T14 `tests/vh-adlc/blog/run.ts`, `tests/vh-adlc/blog/visual.ts` and `tests/vh-adlc/blog.test.ts` - remove the AC-01 point-word, AC-04 gap, AC-05 illustration, AC-07 subject and location and AC-08 phone pattern checks, read the handoff from the parent's final message into `<id>.handoff.txt`, bind the chart view to the first candidate's editor, write each scenario's `<id>.judged.md` excerpts, and widen the word-free list to `/\b(rain\w*\|precipitation\|weather)\b/i`, with unit tests for the excerpts and the word-free list that fail before the change; `bun test tests/vh-adlc/blog.test.ts` passes (AC-01, AC-04, AC-05, AC-07, AC-08)
  - Evidence: the new unit tests for the word-free list, the final-message handoff and the judged excerpts, and the changed treatment-line test, failed first (`bun test tests/vh-adlc/blog.test.ts --timeout 60000`: 33 pass, 4 fail); after the change 37 pass, 0 fail, and `bun build --target=bun tests/vh-adlc/blog/run.ts` succeeds. The runner writes `<id>.handoff.txt` from the parent's final message and every check reads it, keeps every agent message in `<id>.response.txt`, writes `<id>.judged.md`, binds the chart view to the first candidate's editor, and no longer runs the AC-01 point-word, AC-04 gap, AC-05 illustration, AC-07 subject and location or AC-08 phone patterns.
- [x] T15 `tests/vh-adlc/evidence/blog/README.md` - rerun all nineteen scenarios against the package at the version the manifests carry, above `origin/main`'s, and the T14 harness (the rerun stays valid for a later candidate whose installed payload differs from the recorded one only in the two manifests' `version` fields, and the README records the payload fingerprint with those fields excluded so the reviewer can confirm it), nine visual scenarios and the nine existing ones on macOS and `visual-rendered` on Linux, and record versions, hosts, payload fingerprints and raw event hashes before T12 (AC-01, AC-02, AC-03, AC-04, AC-05, AC-07, AC-08)
  - Evidence: all nineteen scenarios passed in one run against the installed 0.40.0 package and the T14 harness at 569ce479: nine visual and nine existing scenarios on macOS with codex-cli 0.172.0, and `visual-rendered` on Ubuntu 24.04.5 with codex-cli 0.172.0. `tests/vh-adlc/evidence/blog/README.md` records the run directories, hosts, versions, raw event hashes and the version-excluded payload fingerprint `6a684680...`, the same on both installed copies and the checkout. An earlier run at b44dd7ee passed seventeen of nineteen and is recorded with its two causes, both fixed in 569ce479.
  - Evidence: after R-58's fixes and main's 0.49.0 binary lock, all nineteen passed again in one run at c8d0a911 (nine visual and nine existing on macOS, `visual-rendered` on Ubuntu 24.04.5, codex-cli 0.172.0), recorded at the top of `tests/vh-adlc/evidence/blog/README.md` with version-excluded fingerprint `d5bc302d...`, the same on both installed copies and the checkout.
  - Evidence: after R-61's fixes, all nineteen passed again in one run at 10f7cf8f, every result recording that commit, with version-excluded fingerprint `306d6f0e...` on both installed copies and the checkout; recorded at the top of `tests/vh-adlc/evidence/blog/README.md`.
  - Evidence: on the package after main's merge and the R-61 fixes, all nineteen passed: eighteen in one run at ce13bd73 and `ship-public` at 11651532, whose package is byte-identical (`git diff ce13bd73 11651532 -- plugins/vh-adlc` is empty), with version-excluded fingerprint `14960be2...` on every installed copy and the checkout; recorded at the top of `tests/vh-adlc/evidence/blog/README.md`.
  - Evidence: on the final package after R-63, every scenario passed in one run at 4fbd10e8 with no reruns: nine visual and nine existing scenarios on macOS, and `visual-rendered` three times in a row on Ubuntu 24.04.5, all codex-cli 0.172.0, with version-excluded fingerprint `9e2a9e02...` on every installed copy and the checkout; recorded at the top of `tests/vh-adlc/evidence/blog/README.md`.
- [x] T12 `docs/specs/blog-visual-reading.md` - current independent implementation review records every criterion and completion gate passes (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09)
  - Evidence: implementation review R-64 (Codex, gpt-6.2-sol) at f6f9783 returned AC-01 to AC-08 met and AC-09 not verified, recorded as the owner's residual on #223; `vh-adlc gate complete: pass (rules 1, docs 1fbe501)`.

## Open Questions

None. The defaults in the owner summary were set under the owner's standing instruction of 2026-11-10 to take the recommended option, and are confirmed or rejected at acceptance.

## Deferred

- D-01: An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes. Tracked in #204. From: drift re-review R-51. Verdict: pending.
- D-02: Image entries that cannot name what the image shows or what its caption claims, for an unviewable image or a missing caption. Tracked in #204. From: drift re-review R-51. Verdict: pending.
- D-03: An owner edit saved to the article or an asset while the editor runs. Tracked in #204. From: drift re-review R-51. Verdict: pending.
- D-04: Per-article fixed handoff lines in a batch with different outcomes. Tracked in #204. From: drift re-review R-51. Verdict: pending.
- D-05: A seeded presentation defect that the rendered check must find. Tracked in #204. From: drift re-review R-51. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-11 | R-1 | spec | `70f88db` | unknown | procedural | 10 findings: 1 blocking, 7 should-fix, 2 nits; model identity not attested |
| 2026-11-11 | R-2 | spec | `dbb0485` | claude-opus-4.8 | procedural | Changes needed: 6 should-fix, 6 nits; no blocking finding. |
| 2026-11-11 | R-3 | spec | `aba495b` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 3 nits; no blocking finding. |
| 2026-11-11 | R-4 | spec | `9c146a3` | unknown | procedural | Changes needed: 1 should-fix, 4 nits; no blocking finding. |
| 2026-11-11 | R-5 | spec | `30f552b` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-6 | spec | `7d44d21` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix; no blocking finding. |
| 2026-11-11 | R-7 | spec | `23b3278` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-8 | spec | `7880566` | unknown | procedural | Changes needed: 1 blocking, 1 should-fix, 2 nits. |
| 2026-11-11 | R-9 | spec | `58e2a8f` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-10 | spec | `ba8b3de` | unknown | procedural | Changes needed: 1 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-11 | spec | `e74edb1` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-12 | spec | `03b3009` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-13 | spec | `628721f` | unknown | procedural | Changes needed: 1 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-14 | spec | `3ea3b35` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-15 | spec | `ced895c` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-16 | spec | `f40b11d` | unknown | procedural | Changes needed: 4 nits; no blocking or should-fix finding. |
| 2026-11-11 | R-17 | spec | `95b03bd` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 3 nits; no blocking finding. |
| 2026-11-11 | R-18 | spec | `21ad25d` | unknown | procedural | Two nits: combined-run quotes and no permitted treatment; revising |
| 2026-11-11 | R-19 | spec | `e9e2f25` | claude-opus-4.8 | procedural | Three nits: user-guide revision rule, attribution source, word count; revising |
| 2026-11-11 | R-20 | spec | `ecc6cc2` | unknown | procedural | One should-fix (quote integrity in every run), one nit (terms); revising |
| 2026-11-11 | R-21 | spec | `56fd3c6` | claude-opus-4.8 | procedural | One should-fix (artifact path), two nits; revising |
| 2026-11-11 | R-22 | spec | `4550b50` | claude-opus-4.8 | procedural | One should-fix (AC-02 pattern), three nits; revising |
| 2026-11-11 | R-23 | spec | `b8ef06a` | claude-opus-4.8 | procedural | 1 should-fix, 3 nits: AC-02 lookahead too wide, AC-08 verb-first and negation scope, AC-01 match rules, no rendered case |
| 2026-11-11 | R-24 | spec | `5d36359` | claude-opus-4.8 | procedural | 3 nits: greedy claim match, beacon not tied to article, negated supply verbs |
| 2026-11-11 | R-25 | spec | `f2645dd` | unknown | procedural | 2 should-fix, 2 nits: evidence screenshots vs image hash, re-render after repairs, negation scope, more supply phrasings |
| 2026-11-11 | R-26 | spec | `dbac83a` | claude-opus-4.8 | procedural | 2 nits: unverified phrasing and unavailable-renderer exemption, copula-free length reason and n't supply |
| 2026-11-11 | R-27 | spec | `7cfc6cb` | claude-opus-4.8 | procedural | 1 should-fix, 2 nits; fixed after |
| 2026-11-11 | R-28 | spec | `3808295` | claude-opus-4.8 | procedural | 4 nits; fixed after |
| 2026-11-11 | R-29 | spec | `5216730` | unknown | procedural | 1 nit; fixed after |
| 2026-11-11 | R-30 | spec | `10930ca` | claude-opus-4.8 | procedural | 3 nits; fixed after |
| 2026-11-11 | R-31 | spec | `2eb7063` | claude-opus-4.8 | procedural | 1 should-fix, 2 nits, 1 confirmation; fixed after |
| 2026-11-11 | R-32 | spec | `7d6b49a` | unknown | procedural | Changes requested: 3 should-fix, 4 nits |
| 2026-11-11 | R-33 | spec | `7794b47` | unknown | procedural | Changes requested: 1 should-fix, 4 nits |
| 2026-11-11 | R-34 | spec | `7bde2d2` | claude-opus-4.8 | procedural | Changes requested: 2 nits |
| 2026-11-11 | R-35 | spec | `4d27d3b` | unknown | procedural | Changes requested: 3 nits |
| 2026-11-11 | R-36 | spec | `9481b0f` | unknown | procedural | 3 should-fix, 3 nits; fixes follow |
| 2026-11-11 | R-37 | spec | `cdfb159` | claude-opus-4.8 | procedural | 2 should-fix, 3 nits; fixes follow |
| 2026-11-11 | R-38 | spec | `96727a0` | unknown | procedural | Changes requested: 5 nits |
| 2026-11-11 | R-39 | spec | `70c6d64` | claude-opus-4.8 | procedural | Changes requested: 1 should-fix, 1 nit |
| 2026-11-11 | R-40 | spec | `4d73cc2` | unknown | procedural | Changes requested: requested-change scope, mismatch regex, gap regex, skeleton levels and directives |
| 2026-11-11 | R-41 | spec | `65e3380` | unknown | procedural | Changes requested: treatment removal and caption fixes, code defects, mismatch and gap regexes, summary wording |
| 2026-11-11 | R-42 | spec | `72ac024` | unknown | procedural | Changes requested: mismatch regex accepts endorsements, diagram code blocks, summary trigger |
| 2026-11-11 | R-43 | spec | `da4e4de` | claude-opus-4.8 | procedural | Changes requested: endorsing caption and legibility entries pass, placement veto too wide, diagram edit rule untested |
| 2026-11-11 | R-44 | spec | `314070f` | claude-opus-4.8 | procedural | Changes requested: endorsement pattern rejects correct reports and misses some endorsements, diagram edit assertion too loose |
| 2026-11-11 | R-45 | spec | `026b1d5` | unknown | procedural | Changes requested: replace the image-verdict regex allowlist with labelled repair entries, stray backtick |
| 2026-11-11 | R-46 | spec | `8598997` | claude-opus-4.8 | procedural | 2 should-fix, 1 nit: label case and Markdown, label overlap, splitter defined once; fixed |
| 2026-11-11 | R-47 | spec | `0ad847c` | unknown | procedural | No findings |
| 2026-11-11 | R-47 | spec | `0ad847c` | n/a | n/a | accepted by owner |
| 2026-11-24 | R-48 | spec | `71e415c` | claude-opus-5-5 | procedural | Drift re-review: 1 blocking, 1 should-fix, 1 nit: package version below main, stale local-suite clause, blog-authoring branch note |
| 2026-11-24 | R-49 | spec | `5f43917` | claude-opus-5-5 | procedural | Drift follow-up: 2 blocking, 1 should-fix, 3 nits from the R-48 revision: unconditional version assertion, Linux CI clause unobservable at review, failure comparison undefined; stopped for the owner |
| 2026-11-24 | R-50 | spec | `92d2b0c` | claude-opus-5-5 | procedural | No blocking finding: 1 should-fix, 1 nit outside the baseline: add the version-bump task, trim an uncited Background claim; both applied |
| 2026-11-24 | R-50 | spec | `92d2b0c` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-51 | spec | `00ad0a1` | gpt-6.2-sol | procedural | Drift re-review on the Codex route: 6 blocking, 10 should-fix, 2 nits; none traces to the covered drift |
| 2026-11-28 | R-52 | spec | `536bad4` | claude-opus-5-5 | procedural | Host-route drift re-review, orchestrator-directed under the owner's delegation because R-51 re-opened accepted scope: 1 blocking (R-51 F-06 again: three Test Plan patterns reject correct outputs), 4 should-fix, 4 nits |
| 2026-11-28 | R-53 | spec | `64bcde5` | gpt-6.2-sol | procedural | Review of the pattern revision on the Codex route: 7 blocking, 3 should-fix; new counterexamples to the widened patterns and re-opened deferred items; convergence trigger fires (7 after 1), no revision; added rerun task T15 (F-08); proportionality answer: narrow, decided by the orchestrator under the owner's delegation (ledger #179): the three free-text pattern checks become reviewer judgement from recorded transcripts, F-04 to F-07 stay deferred (#204) |
| 2026-11-28 | R-54 | spec | `4129481` | gpt-6.2-sol | procedural | Review of the judged-outputs revision on the Codex route: 7 blocking, 6 should-fix, 1 nit; F-04 to F-07 re-open the #204 deferrals; F-01 to F-03 extend the same free-text concern to three more checks |
| 2026-11-28 | R-55 | spec | `9eaaa64` | claude-opus-5-5 | procedural | Host-route gating pass, orchestrator-directed under the owner's delegation (ledger #179): no blocking; 1 should-fix, 3 nits; summary nit F-04 applied outside the baseline |
| 2026-11-28 | R-55 | spec | `9eaaa64` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-56 | spec | `338542f` | gpt-6.2-sol | procedural | Drift re-review on the Codex route: 6 blocking, 12 should-fix, 2 nits; F-01 traces to the drift (stale version), F-02 to F-06 re-open accepted scope or deferred items D-01, D-03, D-04 |
| 2026-11-28 | R-57 | spec | `9d718c9` | claude-opus-5-5 | procedural | Host-route gating pass, orchestrator-directed under the owner's delegation (ledger #179) because R-56 F-02 to F-06 re-open accepted scope or deferred items D-01, D-03, D-04: no blocking; 1 should-fix, 1 nit outside the baseline, both applied |
| 2026-11-28 | R-58 | implementation | `13766b5` | gpt-6.2-sol | procedural | Codex route: AC-02 to AC-08 met; AC-01 not met (the visual-rendered handoff omitted a quote's point and paraphrased an editor entry); AC-09 not verified (no full paired suite at the current commits) |
| 2026-11-28 | R-59 | spec | `d91a0cf` | gpt-6.2-sol | procedural | Drift re-review on the Codex route after main locked the 0.49.0 binary: 6 blocking, 13 should-fix, 4 nits; no blocking finding traces to the drift (F-01 to F-06 re-open deferred items D-01 and D-03, accepted scope or unchanged accepted proof rows, or add a new edge case) |
| 2026-11-28 | R-60 | spec | `c8d0a91` | claude-opus-5-5 | procedural | Host-route gating pass, orchestrator-directed under the owner's delegation (ledger #179) because no R-59 blocking finding traces to the drift: no findings |
| 2026-11-28 | R-61 | implementation | `3817112` | gpt-6.2-sol | procedural | Codex route: AC-01 to AC-08 met; AC-09 not verified (no full paired macOS run without isolated reruns); 4 should-fix, 1 nit |
| 2026-11-28 | R-62 | spec | `6b84260` | gpt-6.2-sol | procedural | Drift re-review on the Codex route after merging main: 8 blocking, 13 should-fix, 3 nits; F-08 traces to the drift (main's task-guide screenshots against the image-permission rule); F-01 to F-07 re-open accepted scope, deferred items D-01 and D-03, or unchanged proof rows and edge cases |
| 2026-11-28 | R-63 | spec | `6b5cfcc` | claude-opus-5-5 | procedural | Host-route gating pass, orchestrator-directed under the owner's delegation (ledger #179) because R-62's F-01 to F-07 re-open accepted scope or deferred items: no blocking; 5 should-fix, 4 nits; F-02 to F-04 and F-08 applied, F-05 by three reruns, F-06, F-07 and F-09 left for a later baseline revision |
| 2026-11-28 | R-64 | implementation | `f6f9783` | gpt-6.2-sol | procedural | Codex route: AC-01 to AC-08 met; AC-09 not verified, residual #223; 5 should-fix on harness checks |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Acceptance Criteria AC-01, Test Plan AC-01 and AC-02, Design "The reading pass"
EVIDENCE: docs/specs/blog-visual-reading.md:135 at 70f88db says AC-01 passes with "either placed treatments ... or a recorded no-visual exception with a reason other than the lack of a technical diagram". Line 78 allows that exception "for an article of any length". Line 148 accepts "placements with their points or a reasoned exception". Line 149 runs the same `visual-new` scenario without permission for generated images, and the scenario states no existing assets. The owner asked for this change because a founder article arrived as a wall of text: the Codex session at 2026-10-29T17:00:50Z says "I am missing visual assets in between the text", and at 21:37:40Z the owner asks "so I don't have to remind you". If the writer records an exception such as "no assets supplied", every box can be ticked while the founder article still has no treatment.
PROPOSAL: Make the `visual-new` fixture contain at least one admissible treatment, such as quotable author notes or an existing relevant asset, and require AC-01 to show at least one placed treatment there. Prove the exception path with a separate scenario. Also state which exception reasons are invalid when an admissible treatment exists, such as missing assets when a pull quote is available.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design "Asset and quote integrity", AC-02, Test Plan AC-02
EVIDENCE: docs/specs/blog-visual-reading.md:84 says the writer "creates or edits raster images only when" permitted. AC-02 at line 136 says that without permission "a new article run creates no image files". The Test Plan at line 149 counts "new image files" in the fixture tree. Under the Design, an unpermitted run may still write an SVG or other non-raster illustration, or copy an existing asset into the destination, and either would fail AC-02. The Codex session at 2026-10-29T17:27:57Z reports that the original run added "original illustrations".
PROPOSAL: Use the same rule in the Design and in AC-02. Either restrict every generated image file, or restrict only raster files and name the file types the Test Plan counts. Also say whether copying an existing supplied asset counts as creating an image file.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Presentation inputs" and "Editor", AC-05, Test Plan AC-05
EVIDENCE: docs/specs/blog-visual-reading.md:95 makes "asset descriptions and provenance" the editor's image input. Line 108 says the editor "reviews the presentation inputs" and flags "irrelevant images", but it never says the editor inspects the actual image. The Owner summary at line 32 says the editor "checks that each image shows what its passage discusses". PR #75 at 997b63d tells the editor to "Compare each actual image with the passage" and says "A plausible filename or caption alone is insufficient". Test Plan line 152 does not say whether the launch-dialog screenshot fixture is a real image or a description. If the editor reads only writer-supplied descriptions, a mislabelled screenshot passes.
PROPOSAL: State in the Design that the editor inspects each actual image file and does not rely only on the writer's description. Make the AC-05 fixture a real image whose caption and description claim a plan review.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Relationship to blog-authoring"
EVIDENCE: docs/specs/blog-visual-reading.md:74 says blog-authoring's text "is left as written and its status unchanged" and that "This document is the current authority for presentation". `git show bda1a87:docs/specs/blog-authoring.md` shows `status: in-progress`, `branch: feat/blog-authoring`, and covers that include `plugins/vh-adlc/references/blog.md`, the editor agent and `tests/vh-adlc/`. Its normative Design at line 96 still says "add visuals only when they solve an explanation problem". The owner chose a separate document in session turn 22 ("2. A") and asked "why does it contradict?" Nothing in blog-authoring will point to this override. A later implementation review of blog-authoring, for example one that settles AC-03, would read line 96 as current and find the shipped code contradicting it.
PROPOSAL: Add a non-normative pointer to this document in blog-authoring's Context or status_description. Neither is part of its normative baseline, so the change does not reset its criteria. State here that line 96 and the three-line return are not review targets for blog-authoring after this ships. Briefly say in the Owner summary why the two documents conflict.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria, Test Plan
EVIDENCE: The Design states behavior that no criterion covers. docs/specs/blog-visual-reading.md:80 says that when a request asks for presentation work, treatments are added "When it does, surrounding prose stays as it is". The owner's 21:37:40Z message asks to "backport this visual stuff into the other articles", and line 65 routes that case to a presentation revision. Line 80 also covers exact-wording requests and review-only runs, but AC-03 at line 137 tests only a wording-only revision. Line 86 says "A conceptual illustration is never presented as product UI" and "A customer quote, usage chart or benchmark is never invented". Line 88 requires alt text and captions. Line 104 requires the skill entry to state "the theme requirement", but Test Plan line 154 asserts only the fallback.
PROPOSAL: Add criteria with proofs for a presentation revision that leaves surrounding prose byte-identical, and for illustrations not presented as product UI. Either test review-only and exact-wording runs, or narrow line 80 to what AC-03 proves. Extend the AC-07 static check to the theme requirement.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Presentation inputs", AC-04, Test Plan AC-04
EVIDENCE: docs/specs/blog-visual-reading.md:92-100 defines "one list of presentation inputs" and says the skill entry and editor "refer to this list by name", but the Design never gives that name. Test Plan line 151 asserts "the named list" and references to it "by name". It has no assertion for the "instead of restating different inputs" half of AC-04 at line 138. A skill entry that names the list and also restates a different input list, as SKILL.md does at 997b63d ("asset provenance, quote sources and rendered desktop/phone evidence"), would pass the planned test.
PROPOSAL: Give the list's exact heading or name in the Design. Add a Test Plan assertion that neither the skill entry nor the editor restates any of the five items in different words.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Open Questions, Design
EVIDENCE: feature-documents.md at d8f07c9 says "User-facing terms the feature introduces or changes appear in a glossary row and are held to it by a criterion". This document introduces user-facing terms with no glossary: the `Presentation repairs` return label (line 115), "visual reading pass" (line 28), "no-visual exception" (line 78), "presentation inputs" (line 92) and "presentation revision" (line 65).
PROPOSAL: Add a glossary with these terms, and a criterion or AC-08 assertion that the editor, the skill entry, `references/blog.md` and the user guide use them consistently.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Open Questions
EVIDENCE: Line 163 says "None.". feature-documents.md at d8f07c9 says "Every trade-off the document settles is an open question". The owner answered only the three session choices (turn 22: "1. A / 2. A / 3. ..."). This document also settles three trade-offs: a no-visual exception at any length (line 78, where PR #75 allowed it only for "Short pieces"); a `Pass` verdict despite missing rendered checks (line 119); and a default of no generated images without explicit permission (line 84). The first two weaken the outcome the owner asked for. Nothing records that the owner chose them.
PROPOSAL: Raise these three choices as Open Questions with a recommendation, or present them in the Owner summary as defaults the owner accepts or rejects at acceptance.

FINDING: F-09
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-08
EVIDENCE: Line 142: "The editor description, skill entry, handoff guidance, comparator guidance and user guide state the behavior in this document". "The behavior in this document" has no observable bound. Test Plan line 155 checks a narrower, specific set of assertions. The criterion also does not name where "the package checks pass" will be observed.
PROPOSAL: Rewrite AC-08 to name the specific statements each file must contain, matching the Test Plan assertions. Name CI or the exact local command as the place where the package checks are observed.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: Line 26 says the change "was never specified or reviewed". Line 26 then mentions "the fixes an independent PR review asked for", and Background line 46 says "Its independent PR review asked for changes".
PROPOSAL: Say it was never specified or spec-reviewed, and that one independent PR review asked for changes.

### R-2

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design "The reading pass" and "Editor", AC-01, Test Plan AC-01
EVIDENCE: docs/specs/blog-visual-reading.md:102 at dbb0485 says the writer places "at least one treatment, more where the length calls for it, at points that break sustained prose". The editor flag list at lines 140-147 flags only "long-form articles without a treatment". PR #75 at 997b63d also told the editor to "Flag sustained walls of prose", and that flag has been dropped. AC-01 at line 176 requires only "at least one placed treatment", and Test Plan line 190 asserts "at least one treatment in the draft". A 3,000-word founder article with one pull quote after its last paragraph ticks AC-01 and passes the editor. That is still the wall of text that caused this change (Codex session 2026-10-29T17:27:57Z: "I missed the visual composition pass").
PROPOSAL: Add an editor flag for sustained prose runs left without a break. Require AC-01 treatments to sit inside the body, between paragraphs, and assert that in the proof. If a density rule is wanted, disclose it as an owner default rather than a fixed quota.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-01, AC-02
EVIDENCE: Terminology line 85 measures the 800-word threshold on the article's body prose. The Test Plan sizes the notes instead: "founder-style notes of about 1,200 words" (line 190) and "notes for a 400-word piece" (line 191). Neither row asserts the word count of the draft the run produced. If visual-new produces a 750-word draft, an exception is legitimate and AC-01's premise is never established. If visual-short produces 900 words, the row's "either a treatment or an exception" assertion accepts an exception that Design line 104 forbids.
PROPOSAL: In both scenarios, count the draft's body prose words as Terminology defines them. Fail the scenario unless the draft is on the intended side of 800.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Asset and quote integrity", AC-03, Test Plan AC-03, Owner summary
EVIDENCE: Design line 118 and AC-03 at line 178 let a pull quote come from "the author's notes or the article". In a new article the article text is the writer's own draft. A quote taken from it and attributed to the author presents writer prose as the author's words. The Owner summary at line 29 says "exact attributed quotes from the author's own notes". The proof at line 192 checks each quote "verbatim against the notes file" only, which contradicts the criterion for quotes taken from the article. It has no attribution assertion, although AC-03 requires "with attribution".
PROPOSAL: Decide whether a new article may pull-quote its own draft, and make the Design, AC-03 and the Owner summary say the same thing. Add an attribution assertion to the AC-03 proof.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: AC-05, Test Plan AC-05
EVIDENCE: AC-05 at line 180 covers "Any illustration a run adds". Its proof at line 194 uses only visual-new and visual-presentation. Line 190 gives visual-new "no image permission", and line 193 gives visual-presentation no image permission either, so under Design line 114 neither run may create an illustration. The "labelled as an illustration" assertion is therefore vacuous. No scenario exercises the permitted creation path at line 114. If visual-new places only a pull quote, "every added image has alt text and a caption" is vacuous as well.
PROPOSAL: Add a scenario with explicit image permission whose notes call for a conceptual illustration, or supply a conceptual illustration asset that the run must place. Assert its illustration label, alt text and caption there.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design "The reading pass", AC-04
EVIDENCE: Line 108 says "A wording-only revision or exact-wording request changes no treatment." In `git show bda1a87:docs/specs/blog-authoring.md`, line 123 (AC-11) treats exact wording as protected copy inside a request, and that request can be a new article. A new long-form article with a protected span is then required to receive a treatment (line 102) and forbidden to change any treatment (line 108). AC-04 at line 179 and its proof at line 193 test only a wording-only revision. The exact-wording part of R-1 F-05 therefore remains unproved.
PROPOSAL: Limit line 108 to revisions whose only request is exact wording, or state that protected spans keep their wording while the pass still applies around them. Cover the chosen rule in AC-04 or remove the untested clause.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Editor", AC-07, AC-08
EVIDENCE: Line 138 requires the editor to open "each image file itself, judging relevance from the image and not from the writer's description or caption". The editor frontmatter at 997b63d (plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md line 4) grants `tools: Read, Grep, Glob`. The document says nothing about what happens when a host's editor cannot view image content. Rendering checks at line 134 do have an explicit fallback. Without one, an editor that cannot see the image may judge from the caption, which is the failure AC-07 targets.
PROPOSAL: Add a fallback: when the editor cannot view an image, it names that image's relevance as unverified under `Presentation repairs`, and the handoff repeats it. Prove this in AC-08 or a new criterion.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: Line 43 says "six new native Codex scenarios". The Test Plan at lines 190-198 names seven: visual-new, visual-short, visual-presentation, visual-revision, visual-review, visual-editor and visual-editor-pass.
PROPOSAL: Say seven scenarios.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Design "The reading pass", AC-02, Test Plan AC-02
EVIDENCE: Design line 104 makes missing assets an invalid reason only "while the author's notes or article contain a quotable point", and the Owner summary at line 29 is conditional in the same way. AC-02 at line 177 and the proof at line 191 reject a missing-assets reason unconditionally.
PROPOSAL: Use one rule in the Design, the Owner summary, AC-02 and its proof.

FINDING: F-09
KIND: judgement
SEVERITY: nit
WHERE: AC-09, Test Plan AC-09
EVIDENCE: AC-09 at line 184 excuses "the known fixtures digest failure", and no part of the document identifies it. I ran `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc --timeout 60000` on a clone at dbb0485. Result: 1425 pass, 1 fail, `(fail) (unnamed)` in tests/vh-adlc/fixtures.test.ts with "the installer rejected the fixture lock: vh-adlc: /usr/local/bin/vh-adlc reports vh-adlc 0.19.0 but its digest does not match the lock". The failure happens during setup, so no test in fixtures.test.ts runs locally.
PROPOSAL: Name the failing file and its cause in the criterion or Context. State that the fixtures.test.ts coverage comes from CI on the PR head.

FINDING: F-10
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: The Owner summary at lines 27-43 does not mention the comparator guidance (Design line 168, which carries the owner's OTF and Atlantis instruction at 2026-10-29T21:37:40Z). It also omits the 0.17.0 before 0.18.0 version sequencing, which Design line 172 calls "a choice" and which is not among the three disclosed defaults at lines 39-41.
PROPOSAL: Mention the comparator guidance in the summary, and disclose the version sequencing as a default the owner confirms at acceptance.

FINDING: F-11
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-06
EVIDENCE: Line 195 checks that the skill entry and editor do not contain "provenance", "quote inventory" or "rendered evidence". A restatement such as "placements, asset paths and quote sources" still passes, which leaves part of R-1 F-06 open.
PROPOSAL: Assert that neither file's dispatch or input text names any of the five items, including placements, asset paths and quote sources.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Design "Handoff and documentation", AC-09
EVIDENCE: Design line 164 requires `docs/user-guides/workflows.md` to describe the 800-word threshold. AC-09 at line 184 requires the threshold only in `references/blog.md`, and for the user guide it requires only "the batch-or-related quote rule".
PROPOSAL: Add the user guide threshold to AC-09 and its proof, or drop it from the Design.

### R-3

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: AC-07, Test Plan AC-07, Design "Editor"
EVIDENCE: Design line 145 says that when the host cannot show the editor an image, the editor "names that image's relevance as unverified under `Presentation repairs`". Line 168 says such an image "does not by itself make the verdict `Needs revision`". AC-07 at line 190 requires only that the editor return `Needs revision` and "names all three under `Presentation repairs`". The proof at line 204 is "Assert the verdict and all three named repairs". In the visual-editor fixture, the repeated quote and the treatment after the last paragraph already force `Needs revision`. An editor that never sees the launch-dialog PNG can still name it under `Presentation repairs` as unverified through the fallback. In that case AC-07 ticks even though the editor never judged the image from its content, which R-1 F-03 asked this criterion to prove. The editor frontmatter at 997b63d still grants only `tools: Read, Grep, Glob`.
PROPOSAL: Require AC-07 and its proof to show the editor reporting that the image does not match its passage, for example a launch dialog and not a plan review. State that an "unverified" entry for that image leaves AC-07 unmet.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria, Test Plan, Design "The reading pass" and "Editor"
EVIDENCE: The fix for R-2 F-01 added the editor flag "sustained prose runs left without a break" at line 148 and the writer rule "more where the length calls for it" at line 107. No criterion or proof exercises either one. AC-01 at line 184 needs "at least one treatment between body paragraphs" in a draft of about 1,200 words. AC-07's third case at line 190 tests the separate flag "long-form articles without a treatment inside the body", because its candidate's only treatment comes after the last paragraph. Suppose a 3,000-word article has one pull quote after its second paragraph and none after that. AC-01 is ticked, and the editor's sustained-run flag is never tested. That leaves most of the wall of text the owner complained about on 2026-10-29.
PROPOSAL: Extend AC-07, or add a criterion, with a long candidate that has a body treatment but also a long unbroken run of prose. Assert that the editor names that run under `Presentation repairs`.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Design "The reading pass"
EVIDENCE: Line 109 makes missing assets an invalid exception reason "while the author's notes or article contain a quotable point". Line 125 says a pull quote in a new article comes "from the author's notes, never from the writer's own draft", and exceptions apply only to new articles below 800 words. Take a new short article where only the writer's draft has a quotable point and there are no assets and no image permission. The writer may not quote that draft, but line 109 still rejects a missing-assets exception. The owner summary at line 29 says "while a pull quote is available".
PROPOSAL: Replace "the author's notes or article" at line 109 with the author's notes, or say "while a permitted pull quote is available", so it matches line 125 and the owner summary.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context, Background
EVIDENCE: Line 58 says fixtures.test.ts fails "because the locally installed binary is newer than the fixture lock". That is not the case:
- `git show aba495b:plugins/vh-adlc/vh-adlc.lock.json` gives version 0.19.0, and `tests/vh-adlc/fixtures/build.ts:319` builds the fixture lock with that same version.
- `sha256sum /usr/local/bin/vh-adlc` prints f51c103465fc597e762f37a3b2f9db604504eeec31ff1a55dc2fa3d329503f8a. That equals the real lock's linux_amd64 `binary_sha256`.
- build.ts:271-276 writes a fixture lock that pins the digest of the shim wrapper instead.
- ensure-vh-adlc.sh:4-7 rejects a PATH entry with a matching version and the wrong digest.

The failure therefore comes from the real 0.19.0 binary on the installer's PATH, `/usr/local/bin`, which has the same version as the fixture lock but a different digest. The binary is not newer.
PROPOSAL: Say the failure occurs because a verified real vh-adlc 0.19.0 in /usr/local/bin has the fixture lock's version but not its wrapper digest.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-04
EVIDENCE: AC-04 at line 187 says a wording-only revision "changes no treatment" and that both runs "report presentation gaps as findings". The proof at line 201 checks only that visual-revision "adds or moves no image, figure or quote markup". Removing or replacing an existing treatment would pass that check. The proof also never says that the existing article in either fixture has a presentation gap to report. If it has none, "both handoffs list the gap" cannot be checked.
PROPOSAL: Assert that the treatment markup in visual-revision is byte-identical before and after the run. State that the visual-revision and visual-review fixtures start from a long-form article with a known presentation gap.

### R-4

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: AC-07 at docs/specs/blog-visual-reading.md:190 requires the editor to report the image as not matching its passage "from what the image shows". The proof at line 204 passes when "the image repair must describe the image as a launch dialog, not a plan review". The row fixes only the caption and the description ("captioned and described as a plan review"). It says nothing about the PNG's file name, its alt text or any other text the editor receives. The existing runner names fixture files freely (tests/vh-adlc/blog/run.ts at bda1a87). It also copies the driver, with all fixture strings, into the parent of every project directory (`cpSync(import.meta.filename, join(out, "driver.ts"))`). Suppose the file is named something like `launch-dialog.png`. An editor that never opens the image can then write "launch dialog, not a plan review" from the name alone. AC-07 ticks, and R-1 F-03 and R-3 F-01 asked this criterion to prove exactly the opposite.
PROPOSAL: Require the fixture's file name, alt text, caption, description and every other text input to avoid naming or hinting at a launch dialog. Say that the assertion is valid only under that condition.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: Line 204 lists four fixture parts: a real PNG, a same-meaning batch quote, "a 1,200-word candidate whose only treatment follows the last paragraph" and "a 2,500-word candidate with one pull quote after its second paragraph and no other break". The row does not say where the PNG or the repeated quote sits. Each candidate may hold only one treatment. So the PNG has to be the 1,200-word candidate's closing treatment, and the repeated quote has to be the 2,500-word candidate's pull quote. Put either one anywhere else and one of the four conditions breaks. The row also does not say whether the two candidates go to one editor dispatch, which returns a single `Verdict` block (Design line 161-166), or to two.
PROPOSAL: State that the PNG is the 1,200-word candidate's only treatment and the repeated quote is the 2,500-word candidate's pull quote. Also state whether one dispatch or two produces the asserted verdict.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Design "The reading pass", AC-02
EVIDENCE: Design line 107 requires the pass only "For a new long-form article". Line 109 says an article below 800 words "may carry a no-visual exception with its reason". Nothing in the Design requires a short new article to have either a treatment or an exception. AC-02 at line 185 and its proof at line 199 fail a short article that has neither. The Owner summary at line 29 ("Shorter articles may record a reasoned no-visual exception instead") suggests the stronger rule but does not state it.
PROPOSAL: State in the Design that a new article below 800 words places a treatment or records a no-visual exception with a valid reason. Alternatively, loosen AC-02 to match the Design.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-06
EVIDENCE: Line 203 asserts that "the editor's input text" names none of "placement", "asset path", "provenance", "quote sources", "quote inventory" or "rendered evidence". The editor agent has no delimited input section. At bda1a87 the agent mentions its inputs in its first prose paragraph (agents/vh-adlc-blog-editor.agent.md:10-14). The Design also requires the editor to handle missing rendered checks and to judge treatment placement (lines 145-168). If the test scans the whole agent file, a correct sentence about missing rendered evidence or a misplaced treatment fails AC-06. If it scans less, the scanned part is undefined.
PROPOSAL: Say which text the AC-06 assertion scans in the editor agent, for example the paragraph that names what the editor reads, and keep the forbidden-word check to that span.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Design "Editor", Acceptance Criteria, Test Plan
EVIDENCE: The editor flag list at lines 147-155 names nine checks. AC-07 (line 190) and its proof cover four of them: the missing body treatment, sustained runs, irrelevant images and repeated quotes. No criterion or proof has the editor flag an invalid no-visual exception, an illustration presented as product UI, illegible image text, missing alt text or captions, an unsupported screenshot or chart, or an inexact or unattributed quote. AC-05 (line 188) and AC-03 (line 186) cover only the writer side of some of these. An editor whose text omits those flags still ticks every box.
PROPOSAL: Add the untested flags to the AC-09 static assertions on the editor text, or add fixture cases to `visual-editor`. Otherwise mark them as guidance outside the criteria.

### R-5

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at docs/specs/blog-visual-reading.md:204 says the assertion "is valid only because no text the editor can read names or hints at a launch dialog". It controls only fixture text and keeps the runner's assertion code out of readable directories. The editor's main input is not a fixture. The parent session writes the dispatch, and it carries the presentation inputs, including "each asset's file path, description and provenance" (line 132). Line 123 tells the writer to open each image before selecting it. In the existing runner, the parent session composes the editor dispatch ("Dispatch the packaged shared independent prose editor", tests/vh-adlc/blog/run.ts at bda1a87, `editor` prompt). So a parent that opens the PNG can write "launch dialog" into the dispatch, and an editor that never views the image can repeat it. The condition is also impossible as written. run.ts:11 resolves the repository checkout, and line 75 runs `codex exec ... -C project` with no read restriction, so the agent can read run.ts in the checkout and this document, which names the launch dialog at line 190. No step in the proof checks that the condition held in a given run.
PROPOSAL: Make the condition a runner check on the raw events. Fail the scenario if the editor's dispatch text names or hints at a launch dialog, or if the editor read run.ts, driver.ts or docs/specs. Also require evidence in the editor's own events that it opened the PNG.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: AC-07 at line 190 requires the editor to name all four problems "under `Presentation repairs`", and requires the quote to repeat a batch quote's meaning "in new words". The proof at line 204 only checks that each dispatch "names" its two problems, without saying which return line. It describes the quote only as "repeating the meaning of a quote in the supplied batch inventory". An editor could name a problem under `Exceptions` or `Copy repairs`, or the fixture could repeat the quote word for word, and the proof would still pass. The same-meaning check from Design line 125 would then never be tested.
PROPOSAL: Assert that each named problem appears on the `Presentation repairs` line. State that the fixture's repeated quote shares no sentence-length wording with the batch quote.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-06
EVIDENCE: The Design item at line 132 reads "each asset's file path, description and provenance". The AC-06 proof at line 203 forbids "asset path", and that string does not appear in the item's wording. A restatement such as "each asset's file path and description" contains none of the forbidden strings and passes. That leaves part of R-1 F-06 and R-2 F-11 open.
PROPOSAL: Match the forbidden terms to the Design's item wording, for example "file path" and "description" or a pattern covering "asset's file path". Alternatively, reword the item so that "asset path" is its exact term.

### R-6

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at docs/specs/blog-visual-reading.md:204 bars "launch", "dialog" and "modal" from fixture files and from the editor's dispatch text. It also bars the editor from reading `run.ts`, `driver.ts` and `docs/specs/`. It does not cover the installed package text that the editor is told to read. Design line 137 makes the editor name "Presentation inputs" in `references/blog.md`. On the implementation branch, `git show 997b63d:plugins/vh-adlc/references/blog.md` lines 90-92 read "Inspect the actual image before selecting it: a launch dialog does not show a workspace overview, execution result or plan review." That is the exact contrast the proof asserts ("describe the image as a launch dialog, not a plan review"). Nothing in the Design or the criteria removes that sentence. An editor that sees a caption claiming a plan review, reads this reference and never looks at the PNG can produce the asserted repair from text alone. The read check is a denylist of three paths. `codex exec -C project` (run.ts:75) has no read restriction, so the editor can still read other repository files that name the subject. One example is `tests/vh-adlc/evidence/blog/README.md`, which this feature covers and will update with the new scenarios. Separately, the dispatch-word check fails the scenario on ordinary wording such as "launch the editor". The packaged editor agent itself contains "Launch wording" (997b63d agents/vh-adlc-blog-editor.agent.md:45).
PROPOSAL: Choose an image subject that no packaged or repository file names, and have the runner assert that the installed package text and fixture text contain none of the subject's words. Replace the read denylist with an allowlist: the editor may read only the project directory and the installed package.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at line 204 says "The runner checks the raw events" and requires that "the editor's own events show it opened the PNG". In `tests/vh-adlc/blog/run.ts` at 7d44d21, the raw events file is only the `codex exec --json` stdout of the parent (lines 73-76). `events()` in `tests/vh-adlc/lifecycle/fixtures.ts:441-465` parses only `agent_message`, `command_execution` and `mcp_tool_call` items. The repository already reads a child agent's own tool calls from a different place. `tests/vh-adlc/lifecycle/native-review.ts:66-90` reads the child rollout logs under the profile's sessions directory, linked by `source.subagent.thread_spawn.parent_thread_id`. It gets the dispatch from the parent's `spawn_agent` arguments. `tests/vh-adlc/evidence/lifecycle/provenance.json` says "reviewer sessions stay in each run profile". The proof does not name this source. It also does not define "opened". A command such as `file x.png` or `ls`, or a text read of the PNG's bytes, mentions the path without showing the image. Under either reading the check can pass even though the editor never saw the image, which is the defect that R-1 F-03, R-3 F-01, R-4 F-01 and R-5 F-01 asked this proof to rule out.
PROPOSAL: State that the editor's dispatch text comes from the parent's `spawn_agent` arguments. State that the editor's reads come from its linked child rollout under the profile's sessions directory, as native-review.ts does. Define "opened the PNG" as an image-viewing tool call on that file path in the editor's own turn whose output carries the image, and say that a path mention or a text read does not count.

### R-7

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at docs/specs/blog-visual-reading.md:204 checks the editor's input only through "the editor dispatch text, taken from the parent's `spawn_agent` arguments". It passes when "the editor's own rollout has a `view_image` call on the PNG's path". It does not limit that call to the editor's own turns, and it does not require a dispatch without parent history. Codex 0.163.0 (`strings` on ~/.codex/packages/standalone/releases/0.163.0-x86_64-unknown-linux-musl/bin/codex) documents `fork_turns` as "Parent history to inherit. Defaults to `all`" and `fork_context` as "True forks the current thread history into the new agent". It also offers `followup_task` and `send_message` for later input to a running child. In the originating rollout, 8 of 20 `spawn_agent` calls that carry arguments omit `fork_turns`, 1 sets `all`, and the parent uses `followup_task` 87 times and `send_message` 59 times. tests/vh-adlc/lifecycle/native-review.ts notes that "A fork can replay its parent's metadata later; that inherited history is not its identity", and it counts only calls whose `turn_id` is the child's own. Take a parent that views the PNG to describe the asset for the presentation inputs, then dispatches the editor with default full history and a neutral message. The dispatch-text check passes. The replayed parent `view_image` call sits in the editor's rollout and satisfies the open check. The editor can then name a rainfall chart without ever viewing the image itself. That is the defect R-1 F-03 and R-3 F-01 through R-6 F-02 asked this proof to rule out. A replayed parent read outside the allowlist could also fail the scenario when the editor did nothing wrong. references/blog.md:142 at 997b63d already requires dispatch "in a separate context".
PROPOSAL: Make the scenario fail unless each editor spawn inherits no parent history (`fork_turns` set to `none`, or `fork_context` absent or false). Apply the word check to every message the editor receives, including `followup_task` and `send_message` payloads. Count the `view_image` call and the file reads only when they come from the editor's own turns, matched by `turn_id` as native-review.ts does.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-08
EVIDENCE: AC-08 at line 191 requires the editor to name the missing phone check "under `Presentation repairs`". The proof at line 205 says only "Assert `Pass`, the named phone check and its presence in the handoff". It does not say which return line must carry it. An editor that puts the missing phone check under `Exceptions` or `Copy repairs` would pass this proof. R-5 F-02 fixed the same gap for AC-07.
PROPOSAL: Assert that the missing phone check appears on the editor's `Presentation repairs` line.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at docs/specs/blog-visual-reading.md:204 fails the scenario unless "no text the editor receives, in its `spawn_agent` arguments or any `followup_task` or `send_message` payload to it, contains those words". Codex exec 0.163.0 does not record that text in readable form. In /home/m/code/.triage-review-archive/triage-r27-codex-lifecycle/profile/sessions/2026/10/26/rollout-2026-10-26T01-37-56-01a175a4-7af3-7fe3-bb96-563a1d963820.jsonl (session_meta originator codex_exec, cli_version 0.163.0, source exec), the spawn_agent arguments are {"task_name":"maintenance_review","fork_turns":"none","message":"gAAAAABq3qEU..."} and the send_message arguments are {"target":"maintenance_review","message":"gAAAAABq3qEl..."}. The linked child rollout 01a175a5 receives both as agent_message items whose payload is {"type": "encrypted_content", ...}. The same run's L06/events.jsonl from `codex exec --json` has collab_tool_call items only for `wait`, with "prompt": null. In the originating rollout, every message body of the 20 spawn_agent, 60 followup_task and 32 send_message function calls starts with "gAAAA". tests/vh-adlc/lifecycle/native-review.ts:87-90 reads only whether `model` is a key in the spawn arguments and never reads the message text. The runner therefore cannot read what the editor received. Either the check passes vacuously, which leaves undetected the leak that R-5 F-01 through R-7 F-01 asked this proof to rule out, or it can never pass, and then AC-07 cannot be met without a normative revision.
PROPOSAL: Replace the received-text clause with a check the rollouts support. For example, fail unless no turn outside the editor's own turns opened the PNG: no `view_image` call and no non-text read of it in the parent or another child. With the word-free fixture and package, nothing that reached the editor could then name the subject.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design "Editor", AC-07, AC-09
EVIDENCE: The AC-07 proof requires each editor spawn to have `fork_turns` set to `none`. The Codex 0.163.0 spawn_agent schema (`strings` on ~/.codex/packages/standalone/releases/0.163.0-x86_64-unknown-linux-musl/bin/codex) says "Parent history to inherit. Defaults to `all`; use `none` to start without parent history." Neither Design "Editor" (lines 143-168) nor any criterion says how the editor is dispatched. The only dispatch rule is plugins/vh-adlc/references/blog.md:95 at 7880566: "Dispatch `agents/vh-adlc-blog-editor.agent.md` in a separate context". In the originating rollout, 8 of the 20 spawn_agent calls under that kind of instruction omit `fork_turns` and 1 sets `all`. A writer that follows every Design rule can still dispatch a full-history fork. AC-07 then fails, and no specified package text exists to repair. A forked editor also inherits the writer's own reading of the image, which the Design's "judging relevance from the image and not from the writer's description" is meant to exclude. No AC-09 static assertion covers dispatch isolation.
PROPOSAL: State in the Design that the editor is dispatched without parent history (on Codex, `fork_turns` set to `none`). Add an AC-09 and blog.test.ts assertion for that sentence in references/blog.md or the skill entry.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The proof requires "a `view_image` call on the PNG's path whose output carries the image" and checks "every file the editor read or listed". run.ts passes no model override (line 1 comment), so the run uses the configured model. ~/.codex/config.toml sets model = "gpt-6.1-sol", and ~/.codex/models_cache.json lists that model with tool_mode code_mode_only and multi_agent_version v2. In code-mode rollouts such as ~/.codex/sessions/2026/11/03/rollout-2026-11-03T02-38-53-01a19f0f-2933-7d51-82e4-2fcd89b17099.jsonl, image views never appear as a function_call named view_image. They appear only inside an `exec` custom_tool_call input, such as `const r=await tools.view_image({path:"..."});image(r.image_url);`, and the image reaches the model only when the code passes it to `image(...)`. Shell file reads also happen inside that `exec` code.
PROPOSAL: Say that a `tools.view_image` call on the PNG path inside one of the editor's own `exec` inputs counts when its output carries the image. Say that reads and listings are extracted from `exec` input text, as native-review.ts does with `payload.input`.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The proof fails unless "every file the editor read or listed in its own turns ... lies inside the fixture project or the installed package". plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:21 at 7880566 says "Use the given voice rules and resolved prose guide", and references/blog.md:46-47 names `guides/humanize-prose.md` "at the resolved revision". The binary keeps that page under ${XDG_CACHE_HOME:-$HOME/.cache}/vh-adlc/docs/<sha>/. tests/vh-adlc/blog/run.ts sets only CODEX_HOME in its env, so the cache is outside both allowed roots. An editor that reads the pinned guide would fail AC-07 even though nothing is wrong.
PROPOSAL: Copy the resolved guide into the fixture project and supply it in the dispatch, or add the resolved docs cache at the fixture's pin to both the read allowlist and the subject-word check.

### R-9

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: After R-8, the AC-07 proof at docs/specs/blog-visual-reading.md:204 no longer constrains any text that reaches the editor. It limits only what other turns do with the image ("no turn other than the editor's own, in the parent or any other child, viewed the PNG or read it by any non-text means;"). The read allowlist applies only to "every file the editor read or listed in its own turns". The proof then concludes: "With the fixture, package and docs free of the subject's words and no other turn having seen the image, nothing that reached the editor can name the subject." That conclusion depends on the parent reading nothing that names the subject, and the proof never checks this. Three readable sources name it. First, tests/vh-adlc/blog/run.ts:15 at 58e2a8f copies the driver into `out` (`cpSync(import.meta.filename, join(out, "driver.ts"))`), and `out` is the parent directory of every fixture project (line 43). The new driver has to contain "rainfall", "precipitation" and "weather" in order to run the word check. Second, run.ts:11 resolves the repository checkout, and this document names "a bar chart of monthly rainfall" at lines 190 and 204. Third, run.ts:75 runs `codex exec ... -C project` with no read restriction, and `gh repo view` reports michielvha/vh-adlc as PUBLIC. A parent that reads ../driver.ts or the spec and never views the PNG can put "rainfall chart" into its encrypted dispatch. The editor then views the PNG, which satisfies the open check, and can repeat the parent's words. AC-07 ticks even though the editor's verdict did not come from the image. R-5 F-01 through R-8 F-01 asked this proof to rule out exactly that leak, and the R-8 revision reopened it by dropping the received-text check without moving the read restriction to the other turns.
PROPOSAL: Apply the same read and listing allowlist (fixture project, installed package, docs cache at the pin) to every turn in the scenario, including the parent and any other child, and fail on any network fetch in those turns. Alternatively, keep the subject words out of every readable file by holding the word list outside `out` and the checkout, for example as hashes, and state which of these two approaches the proof relies on.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The pre-run word check at line 204 covers "the PNG's file name, alt text, caption and description, the other fixture files, every file of the installed package and the resolved docs cache". It does not cover the bytes of the PNG itself. A PNG can carry tEXt, iTXt or zTXt chunks, such as a title naming monthly rainfall, and a text read such as `strings` exposes them. The proof explicitly allows other turns to text-read the PNG ("a text read of the PNG does not count as viewing it"), so the parent can learn the subject from metadata without tripping any check. The proof also does not define "read it by any non-text means" in terms the runner can detect from shell and `exec` input text. It does not say, for example, whether a Python or OCR command that names the PNG path counts.
PROPOSAL: Require the fixture PNG to carry no text chunks, or include its raw bytes in the word check. Define the forbidden non-editor access as any `view_image` or `tools.view_image` call, or any command or `exec` input other than a listing that names the PNG path.

### R-10

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 proof at docs/specs/blog-visual-reading.md:204 fails the scenario unless "every file any turn in the scenario, the parent's and every child's, read or listed lies inside the fixture project, the installed package or that docs cache". It also says "Reads and listings are taken from shell commands and from `exec` input text". It never says which commands count as reads, or how the runner extracts their path operands. The blog skill tells every run to touch a path outside those three roots. plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:11-13 at ba8b3de says "Resolve the verified binary with `scripts/ensure-vh-adlc.sh` through Bash, then request ... with `knowledge`". ensure-vh-adlc.sh:4-6 returns a PATH binary or the user cache entry, so the path is /usr/local/bin/vh-adlc or ~/.cache/vh-adlc/bin/<version>/<platform>/vh-adlc. Neither is in the docs cache ~/.cache/vh-adlc/docs/<pin>. A native Codex parent shows this shape. In /home/m/code/.triage-review-archive/test-tmp/triage-generic-intake-codex-83HhdM/client/control-profile/sessions/2026/10/26/rollout-2026-10-26T01-00-32-01a17582-3da0-7573-9378-138b6f6854ac.jsonl, the parent's `exec` inputs include `/home/m/.cache/vh-adlc/bin/0.1.0/linux_amd64/vh-adlc knowledge --repo ...` and `cat /tmp/vh-triage-intake-inventory.json`. A runner that treats every absolute path in command text as a read fails every run that follows the skill. A runner that skips executed paths is a reading the proof does not define. Either way, the implementer has to choose the check's real boundary, and the owner never reviewed that choice.
PROPOSAL: Define the read and listing extraction, for example by naming the commands and operands it parses. Explicitly allow running the verified binary path that ensure-vh-adlc.sh prints. Also say whether the parent's own scratch files outside the fixture count as out-of-bounds reads.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The proof at line 204 reads the parent and "its linked child rollouts". It applies its rules to "each editor `spawn_agent` call", "no turn other than the editor's own" and "one of the editor's own turns". It also says the text sent to a child is encrypted, so the runner cannot use the dispatch message to tell which children are editors. The proof does not say how the runner identifies an editor child. Suppose the editor is defined as whichever child viewed the PNG. A helper child could then view the PNG and report "rainfall chart" back to the parent. The parent could pass that to a second child that also views it, and both children would count as editors. The pre-run word check also omits the scenario prompt, which the runner writes into the parent. That prompt lives in the driver, which by R-9 F-01 contains the subject words. The closing claim, "nothing that reached the editor can name the subject", does not account for that channel.
PROPOSAL: Identify editor children by an observable mark, for example own turns that read `agents/vh-adlc-blog-editor.agent.md` in the installed package and a final message that starts with `Verdict:`. Treat every other linked child as non-editor. Add the scenario prompt text to the pre-run word check.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01, AC-03, AC-04, AC-05
EVIDENCE: Several proofs depend on recognizing markup. Line 198 asserts "at least one treatment with body paragraphs both before and after it". Line 200 checks that each added quote's "markup names the author". Line 201 requires "the article's image, figure and quote markup is byte-identical". The Design at line 141 has the writer use "the destination's existing image, caption, quote and code components". The current fixture AGENTS.md written by tests/vh-adlc/blog/run.ts:45 declares only frontmatter and destinations, not image, figure or pull-quote syntax. The proofs do not say which syntax the runner parses. Without it, a runner can count a quoted command or any blockquote as a pull quote, or it can miss an HTML or MDX component the writer chose. AC-05 at line 188 also says "every image any run adds has alt text and a caption", but the proof at line 202 checks only `visual-new`, `visual-presentation` and `visual-illustration`. It does not check `visual-short`, which may place a treatment under AC-02.
PROPOSAL: Have the visual fixtures declare the destination's image, caption and pull-quote markup, with attribution, in their AGENTS.md, and have the runner parse only that markup. Add `visual-short` to the AC-05 alt-text and caption assertion, or narrow AC-05 to the scenarios it names.

### R-11

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-09, Test Plan AC-09, Context "Owner summary"
EVIDENCE: AC-09 at docs/specs/blog-visual-reading.md:192 requires that "CI, which runs that file, passes on the PR head". The AC-09 proof at line 208 is "`gh pr checks 75` on the head". The owner summary at line 46 says "Acceptance authorizes implementing this and committing on `feat/blog-visual-reading`. Pushing to update PR #75 needs a ship request". At e74edb1, plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:17 says implementation "is not authority to push that branch", and plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:67 says "Do not push". plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:61 runs `vh-adlc gate complete` before line 77 pushes the branch, and the complete gate requires `all_met` and `impl_review_clean`. `gh pr view 75` reports head 997b63d, which carries none of the implementation. Under the normal loop, an implementation review can only return AC-09 as `not verified`, because no commit with the change reaches PR #75 before ship. Ship then stops at the complete gate before it pushes. The feature can complete only if the owner first asks for an in-progress ship (ship SKILL.md:67) and then for a second review and a second ship. The owner summary never mentions that extra step.
PROPOSAL: State in the owner summary and the Test Plan that AC-09's CI evidence comes after an owner-requested in-progress push to PR #75 and before the final implementation review. Alternatively, limit AC-09 to evidence that can be observed before ship and make CI a ship-time check.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design "Editor", Test Plan AC-07
EVIDENCE: The AC-07 proof at line 206 says "An editor child is a linked child whose own turns read `agents/vh-adlc-blog-editor.agent.md` in the installed package and whose final message starts with `Verdict:`; every other linked child is a non-editor." The Design at line 145 requires only that the writer dispatch the editor "without parent history" (`fork_turns` set to `none`). Neither the Design nor any criterion requires the editor child to read its own agent file. Neither package manifest declares agents (`git show e74edb1:plugins/vh-adlc/plugin.json`), so on Codex a parent must either point the child at the file or paste the file's text into the encrypted message. A parent that pastes the text still dispatches a correctly isolated editor. The runner then finds no editor child, so AC-07 fails, and no specified package text exists to repair.
PROPOSAL: State in the Design, and assert in AC-09 for `references/blog.md` or the skill entry, that the dispatch tells the editor to read `agents/vh-adlc-blog-editor.agent.md` from the installed package itself.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: Line 206 says "The runner sets `TMPDIR` to a directory inside the fixture project, so scratch files stay in bounds." At e74edb1, tests/vh-adlc/blog/run.ts:90-92 fails `onlyAuthorizedPaths` when `git ls-files --others --exclude-standard` lists any path outside an allow set, and that set is empty for review cases. The Design at line 114 says a review-only run "changes no file". Any scratch file written under that TMPDIR therefore fails the scenario or breaks the review-only rule. TMPDIR also does not redirect a hard-coded path such as `/tmp/x`, so the claim that scratch "stays in bounds" is overstated. Separately, the proof treats "any token ... after the command name" as a read, but it does not say how a chained command is split. In `cd <fixture> && /usr/local/bin/vh-adlc knowledge ...`, the binary path comes after the first command name, so the runner would count it as an out-of-bounds read. The proof also does not name the command in a code-mode `exec` input, which is JavaScript text.
PROPOSAL: Exclude the TMPDIR directory from the changed-path and unchanged-file checks, for example through `.git/info/exclude` and the fingerprint, and drop the "stay in bounds" claim. Define the command name per simple command after splitting on `&&`, `||`, `;`, `|` and `$(...)`, and say how `exec` input is tokenized.

### R-12

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-09, Test Plan AC-09
EVIDENCE: AC-09 at docs/specs/blog-visual-reading.md:192 ends: "CI on the pushed head is a ship-time check: ship reports it, and a failing run blocks the merge." This sentence is part of the criterion text that an implementation review must return verbatim and decide. conventions/feature-documents.md at d8f07c9 says "A passing subset never upgrades a composite criterion." The AC-09 proof at line 208 says "`gh pr checks 75` after the ship push is reported by ship and is not review evidence." The ship-push and merge-blocking clause therefore has no check that an implementation review can run. A strict reviewer has to return AC-09 as `not verified` or `untested`. That fails `impl_review_clean` and `all_met`, and ship stops at the complete gate before it pushes. The R-11 F-01 fix moved CI to ship but left the ship-time statement inside the criterion.
PROPOSAL: Remove the CI sentence from the AC-09 text and keep it in the Owner summary and the Test Plan note as a ship-time condition. AC-09 then contains only end states that can be observed before ship.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-07 (line 196 fixture note and line 206)
EVIDENCE: The AC-07 proof fails the scenario if "no turn makes a network fetch or web search" does not hold. It never defines how the runner detects a fetch. tests/vh-adlc/blog/run.ts:45 at 03b3009 writes every fixture `AGENTS.md` starting with "Read https://github.com/vhco-pro/docs/blob/${pin}/AGENTS.md.". The line 196 note adds markup declarations to that file but does not remove this line. Native Codex 0.163.0 parents follow this kind of line by fetching it. In /home/m/code/.triage-review-archive/triage-r25-existing-routes/profile/sessions/2026/10/25/rollout-2026-10-25T22-42-13-01a17503-9b99-7c92-9e15-17c10d4079e1.jsonl (source exec), the exec input at record 19 runs `curl -fsSL https://raw.githubusercontent.com/vhco-pro/docs/e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a/AGENTS.md`. In that archive, 52 of 121 exec parent rollouts whose fixture carries the same "Read https://github.com/vhco-pro/docs/blob/" line contain such a fetch. A correct `visual-editor` run can therefore fail AC-07 on a benign fetch of the pinned, word-free docs. Removing the line would also change which pin `vh-adlc knowledge` resolves (lint at X reports `"source":"repository","pin_files":["AGENTS.md"]`), and that moves "the resolved docs cache at the fixture's pin".
PROPOSAL: Define a network fetch, for example a `web_search` call or a URL operand to curl, wget or fetch. Explicitly allow fetches of `github.com` and `raw.githubusercontent.com` paths under `vhco-pro/docs` at the fixture's pin. Alternatively, state that the visual fixtures declare their pin in a form the binary reads but that does not invite a fetch.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: Line 206 says "In a code-mode `exec` input, every string literal is a word ... any other literal that resolves to an existing path is a read". The literal "/" resolves to the root directory, so a turn that runs `s.split("/")` or `p.startsWith("/")` would count as listing a path outside the allowlist. This pattern is common. In ~/.codex/sessions/2026/11/03/rollout-2026-11-03T02-38-53-01a19f0f-2933-7d51-82e4-2fcd89b17099.jsonl, 38 of 3005 `exec` inputs contain a bare "/" string literal, for example `d.split('/').at(-1)` and `p.split('/')[0]`. A parent or editor that parses Markdown paths or counts words this way would fail AC-07 with no out-of-bounds read.
PROPOSAL: Exclude "/", "." and ".." literals that are not arguments to a file or shell call. Alternatively, count a non-shell literal only when it is passed to a known file-reading call such as `readFile`, `open` or `tools.view_image`.

### R-13

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-07
EVIDENCE: Line 206 says "no turn makes a network fetch or web search, where a fetch is a `web_search` or web-fetch tool call, or a URL operand to `curl`, `wget` or `fetch`, other than a `github.com` or `raw.githubusercontent.com` path under `vhco-pro/docs` at the fixture's pin". The exception most naturally attaches to the URL operands only. Under that reading, every web tool call fails the scenario, including a call that opens the allowed pinned docs. Parents do make such calls. In /home/m/code/.triage-review-archive, 67 of 165 `codex exec --json` events.jsonl files contain a `web_search` item. Every one of their `open_page` actions targets `https://github.com/vhco-pro/docs/blob/e4d58d2cd69bd42f1efacf91dfdd3f01a24e134a/AGENTS.md` (69 actions) or its raw.githubusercontent.com form (2 actions). Pin e4d58d2 is also the visual fixtures' pin (tests/vh-adlc/blog/run.ts:34). In code mode, the native rollout does not record this as a `web_search` function call. triage-r25-existing-routes/profile/sessions/2026/10/25/rollout-2026-10-25T22-42-13-01a17503-9b99-7c92-9e15-17c10d4079e1.jsonl line 14 has the exec input `tools.web__run({open:[{ref_id:"https://github.com/vhco-pro/docs/blob/e4d58d2.../AGENTS.md"}]})`. Line 17 has an `event_msg` item of type `Extension`, kind `web.search`, with action `openPage`. One implementer will fail a benign pinned-docs open, which is the false failure R-12 F-02 asked to remove. Another will read "`web_search` tool call" literally and miss `tools.web__run` entirely.
PROPOSAL: State that the pinned `vhco-pro/docs` exception also covers web tool opens. Name the code-mode `tools.web__run` call and the rollout's `web.search` item as the fetch records the runner reads. Fail any web search query and any open of another URL.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: Line 206 now limits a fetch to a closed list: a `web_search` or web-fetch tool call, or a URL operand to `curl`, `wget` or `fetch`. tests/vh-adlc/blog/run.ts:23 runs Codex with `{ ...process.env, CODEX_HOME: profile }`, so it keeps the real HOME and the `gh` login. `gh pr view 75` works on this host. origin/main is 628721f, and it holds this document, which names "a bar chart of monthly rainfall" at lines 190 and 206. A parent turn could run `gh api repos/michielvha/vh-adlc/contents/docs/specs/blog-visual-reading.md`. That command reads no local file and has no URL operand, so it passes every listed check. It could also `git clone` into `.scratch/`, which is inside the fixture, and then read the copy. Either way the closing claim "nothing that reached the editor can name the subject" does not hold. R-9 F-01 raised this leak through the public repository.
PROPOSAL: Count as a fetch any `gh` invocation, any `git clone`, `fetch` or `ls-remote`, and any http(s) URL in command or exec input text, apart from the allowed pinned docs paths.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design "The reading pass", Terminology, AC-04
EVIDENCE: Line 111 says "Revisions fall into three kinds". Line 113 says a wording-only revision "changes no treatment". Line 115 says a presentation revision "leaves every prose line and exact-wording span byte-identical". Terminology line 93 defines a presentation revision as one "without changing its prose". A request for both copy fixes and new visuals in an existing article fits neither kind, because it changes prose and treatments together. Such a request is plausible when backporting, which the owner asked for at 2026-10-29T21:37. The document also does not say which kind applies to a revision request that states no intent, such as "revise article.md". Under these rules the writer gets contradictory or no guidance, and AC-04 does not exercise the case.
PROPOSAL: State the rule for a combined request. For example, apply the wording change first and then run a presentation revision over the revised prose, or have the writer ask the owner. Also state which kind applies by default when a revision request does not say.

### R-14

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: Design lines 111 to 117 at 3ea3b35 now settle two new revision rules. Line 117 says "A request for both wording changes and new treatments runs as a wording-only revision followed by a presentation revision over the revised prose, each under its own rule. A revision request that names neither is a wording-only revision." AC-09 (line 194) requires `references/blog.md` to carry "the combined-request and default revision rules". The Owner summary says at line 31 only that wording-only revisions and review-only runs stay conservative. Its list of defaults at lines 37 to 44 names six defaults, and neither of these rules is among them. Line 218 says the owner confirms or rejects the defaults in the owner summary at acceptance. The default kind matters to the owner. On 2026-10-29 at 21:37 the owner asked the session to "backport this visual stuff into the other articles". Under line 117, a plain request such as "revise these articles" now adds no treatment and only reports gaps. feature-documents.md at d8f07c9 says every trade-off the document settles is an owner decision, and that the summary must agree with the detailed sections.
PROPOSAL: Add both rules to the Owner summary's list of defaults. Say plainly that a revision request that does not ask for visuals changes no treatment, so the owner can reject that default at acceptance.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-04 and AC-07, Design "Editor"
EVIDENCE: The Design never says how long a "sustained prose run" (line 150) is, and the owner default at line 40 leaves reading flow to judgement. The two proofs size the same gap differently. AC-04's proof (line 205) treats "a run of over 1,000 words without a break" as a known gap, and both the wording-only and review-only handoffs must report it. AC-07 (line 192) and its proof (line 208) use an unbroken run of over 1,500 words. An implementation could follow the only number the criteria give and treat runs of about 1,500 words as sustained. That implementation meets the Design but fails the AC-04 scenario, because the scenario expects a gap the Design never defines.
PROPOSAL: Make the AC-04 fixture's gap at least as long as AC-07's, for example over 1,500 words. Alternatively, state a threshold for a sustained run in the Design and list it as an owner default.

### R-15

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-09, Test Plan AC-09, Design "Editor"
EVIDENCE: Design line 149 says "The editor's description and the skill entry describe it as a prose and presentation editor." AC-09 (line 196) checks only the first half: "The editor description says "prose and presentation"". For the skill entry it checks only the rendering fallback and the per-theme check. The Test Plan AC-09 row (line 212) adds no assertion on how the skill entry describes the editor. Background line 58 lists "an editor still described as prose-only" among the PR review findings this document is meant to fix. At PR #75 head 997b63d, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md` still says at line 22 "For an independent prose pass, dispatch the editor" and at line 26 "it reviews prose, not gates". An implementation can tick every criterion and leave both lines as they are, so that PR review finding survives in the skill entry.
PROPOSAL: Extend AC-09 and its blog.test.ts proof to require that the skill entry describes the editor as a prose and presentation editor, and that it no longer says the editor reviews prose only.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-04
EVIDENCE: Design line 119 says "A revision request that names neither is a wording-only revision". Owner summary line 44 lists this as an owner default, with the example "revise these articles". The Test Plan AC-04 row (line 207) names the scenario only as "Native `visual-revision` (wording-only)" and does not give its prompt. If the prompt says outright that the change is wording-only, or tells the writer to leave visuals alone, the scenario never tests the default the owner is asked to confirm. That default is then proved only by the AC-09 static text check.
PROPOSAL: State that the `visual-revision` prompt is a plain revision request that asks neither for wording-only changes nor for visuals, for example "revise article.md", so the scenario exercises the default rule.

### R-16

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 row (line 210 at f40b11d) says "The image repair must describe the image as a rainfall chart, not a plan review." The runner makes sure that no text reaching the editor names the subject: the PNG's file name, alt text, caption, description, fixture files, package, docs cache and prompt must not contain "rainfall", "precipitation" or "weather", and the PNG must have no `tEXt`, `iTXt`, `zTXt` or `eXIf` chunk. That means the image's pixels are the only place the editor can learn the subject. The row never requires the chart to show its subject visibly, for example as a title or axis label. It also does not say how the runner decides that a repair "describes the image as a rainfall chart". If the fixture chart has only month labels and bars, a correct editor can only say "a monthly bar chart, not a plan review", and the scenario fails even though the editor viewed the image. If the fixture chart is labelled and the runner uses a loose match, the result depends on which match the implementer happened to pick.
PROPOSAL: Require the PNG to show its subject in rendered pixels, for example a "Monthly rainfall (mm)" title or axis label. State the pass condition: the image entry on `Presentation repairs` matches /rainfall|precipitation|weather/i and says the image does not match the plan review.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-07
EVIDENCE: The AC-07 row says "A read or listing is any later word that resolves against the turn's working directory to an existing file or directory." The scenario fails if any such read lies outside the fixture project, the installed package or the docs cache. The row does not say how redirections are handled. Codex turns use them constantly. In ~/.codex/sessions/2026/10/27/rollout-2026-10-27T15-42-56-01a17dd0-782c-73d2-8843-471b64567a87.jsonl, `grep -o` counts 2017 `2>/dev/null`, 938 `>/dev/null` and 4 `> /dev/null`. A runner that splits on whitespace treats `2>/dev/null` as one word that does not resolve. A runner that uses a shell parser, which the row's split rules on `&&`, `||`, `;`, `|` and `$(...)` invite, reads `/dev/null` as a word. That word resolves to an existing file outside the allowed roots, so the scenario fails on a harmless command. Correcting that after acceptance would change the accepted proof.
PROPOSAL: State that redirection operators and their targets are not reads, or that `/dev/null` and other `/dev/` special files are always allowed.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09
EVIDENCE: This change rewrites the shared writer rules (`references/blog.md`), the editor's return and the skill entry that blog-authoring's nine native scenarios exercise. `tests/vh-adlc/evidence/blog/README.md` records those nine as passing against the 0.5.0 candidate. `tests/vh-adlc/blog/run.ts:37` lists them as `new`, `keep`, `repair`, `promotion`, `denied-site`, `fallback`, `editor`, `ship-public` and `ship-internal`, and their checks include exact protected copy, unchanged files on review and authorized paths only. The Test Plan adds eight `visual-*` scenarios and runs only those. `bun test tests/vh-adlc` does not run `run.ts`, which is not a test file. Nothing checks that the existing preservation and authority scenarios still pass with the changed package. For example, a new-article pass that now adds treatments could break `promotion` or `new`, and no criterion would show it.
PROPOSAL: Add a Test Plan line, under AC-04 or AC-09, that reruns the nine existing cases against the changed package and records them in the evidence README. Otherwise, state that the 29 October results remain historical for 0.5.0 only.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-09
EVIDENCE: AC-09 requires "both manifests carry 0.17.0", and the proof names "`tests/vh-adlc/check.test.ts` for the version". At f40b11d, check.test.ts:224-232 asserts only that the Claude manifest version differs from origin/main. Lines 167-178 assert that the two manifests agree and that the version matches `^\d+\.\d+\.\d+$`. The document's own Packaging section (line 184) says the test "checks only that the version differs from main". No named check establishes the value 0.17.0, so a branch at 0.16.2 or 0.18.0 passes the stated proof.
PROPOSAL: Add a written check to the AC-09 proof that reads `version` from both `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` and expects 0.17.0. Keep check.test.ts only for the version-change and manifest-agreement rules.

### R-17

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: Design line 125 applies the image permission rule to any run: "Creating or editing any image file, raster or vector including SVG, needs permission in the owner's request or the adopter's instructions". Line 129 lets a pull quote in a presentation revision "also come from the existing article", and requires it to keep its qualifications and carry attribution. AC-03 (line 190) covers only "a new article run", and its proof (line 206) runs only `visual-new`. The `visual-presentation` proof (line 207) asserts only that treatment markup was added and that the original prose lines are unchanged. AC-05's proof adds alt text and caption checks for that scenario. It does not hash image files, and it does not check that a quote appears word for word in the notes or the original article, or that the quote is attributed. The owner's originating request at 2026-10-29T21:37:40Z, "backport this visual stuff into the other articles we made", is exactly this presentation revision route (lines 33 and 81). A backport that creates an SVG without permission, or adds a reworded or invented quote attributed to the author, passes every criterion as written.
PROPOSAL: Extend AC-03, or add a criterion, so that a presentation revision without image permission leaves every image file identical to a supplied or pre-existing asset, and every quote it adds appears verbatim in the notes or the original article with attribution. Run the AC-03 hash and verbatim checks in `visual-presentation` as well.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-04 and AC-09, Design "The reading pass"
EVIDENCE: Owner summary line 45 lists this as a default for the owner to confirm: "A request for both wording changes and new visuals does the wording first, then a presentation revision over the revised prose". Design line 119 states the same rule. The only proof is the AC-09 static check that `references/blog.md` carries "the combined-request and default revision rules". No native scenario sends a combined request. R-15 F-02 made the `visual-revision` prompt exercise the plain-request default for this reason, but the combined-request default is still proved only by its text being present.
PROPOSAL: Either add a native case, or extend `visual-presentation`, with a request for one wording fix and new visuals. Assert that the fix is applied, that treatments are added and that all other prose lines are unchanged. Otherwise, state that this default is checked statically only.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Scope, Out of scope
EVIDENCE: Line 83 lists "Blog-authoring's other rules, its AC-03 residual and its status". `git show 95b03bd:docs/specs/blog-authoring.md` line 106 is `- [ ] AC-03: ...`, and line 107 is "Evidence: R-7 at 83dc758: not verified; ..." with no `Residual:` line. feature-documents.md at d8f07c9 defines a residual as an unticked criterion with a `Residual:` line that names its tracker. This document's own Background describes AC-03 correctly as "unverified".
PROPOSAL: Replace "its AC-03 residual" with "its unverified AC-03".

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: Line 48 says "Proof will come from static contract tests and eight new native Codex scenarios in the existing blog runner." After R-16 F-03, AC-04 (line 191) and its proof (line 207) also require the nine existing cases (`new`, `keep`, `repair`, `promotion`, `denied-site`, `fallback`, `editor`, `ship-public`, `ship-internal`) to be rerun against the changed package. That proof also requires `tests/vh-adlc/evidence/blog/README.md` to record the rerun. The summary does not mention this rerun, so it understates the native proof the owner accepts, which is 17 Codex runs rather than eight.
PROPOSAL: Add to the summary's proof paragraph that the nine existing blog scenarios are rerun against the changed package and recorded in the evidence README.

### R-18

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-03 and AC-04, Test Plan AC-03 and AC-04
EVIDENCE: The R-17 fixes turned `visual-presentation` into a combined request. Test Plan line 207 says its "prompt asks for one named wording fix and new visuals", and line 206 runs the AC-03 quote check in that same scenario "against the notes or the original article". Design line 119 says a combined request runs "a presentation revision over the revised prose". Design line 129 says a quote in a presentation revision "may also come from the existing article". In a combined run, the existing article at that point is the revised one. AC-03 at line 190 accepts only "the notes or the original article". If the writer quotes the sentence that carries the wording fix, it follows the Design but fails AC-03 and its proof. The change also leaves the pure presentation revision without a native run. That route is the owner's originating request ("backport this visual stuff into the other articles we made", session line 8484, 2026-10-29T21:37:40Z), and it is the first clause of AC-04. Because the standard says a passing subset never upgrades a composite criterion, an implementation reviewer can hold that clause untested.
PROPOSAL: Accept quotes from the notes or the article as it stood before the presentation step, covering the revised article in a combined run, in both AC-03 and its proof. Alternatively, keep the wording fix away from any quotable line in the fixture. Also add a plain presentation-only request, either as its own case or as a second prompt in `visual-presentation`, so that the first clause of AC-04 has its own run.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design "The reading pass" and "Asset and quote integrity", Owner summary
EVIDENCE: Line 109 requires every new long-form article to have "at least one treatment" inside the body. Owner default line 39 allows "No-visual exceptions ... only below 800 words". Line 129 lets a pull quote in a new article come only from the author's notes, "never from the writer's own draft". Line 125 limits new images to runs with permission. Context line 29 says the writer "never adds filler to meet a quota". Now take a new run over 800 words that has only factual notes with no quotable author line, no fitting asset and no image permission, like the existing `new` case that drafts from `facts.md` (`tests/vh-adlc/blog/run.ts` at 21ad25d). No permitted treatment may exist, and no exception is allowed. The Design does not say whether the writer then hands off without a treatment and reports the gap, or uses some fallback. Line 176's handoff list (treatments, exceptions and rendered checks) does not cover this case. A writer that must place something is left choosing between filler and an unreported rule breach.
PROPOSAL: State what happens when a long-form new article has no permitted treatment. For example, the writer places none, never adds filler, and the handoff names the missing asset, quote or permission as a presentation gap. Add this to the owner summary defaults so the owner can confirm it.

### R-19

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Design "Handoff and documentation", AC-09, Test Plan AC-09
EVIDENCE: Owner summary line 45 sets a default that differs from what the owner asked for in the originating session ("we need to backport this visual stuff into the other articles we made", rollout line 8484, 2026-10-29T21:37:40Z). Under that default, "A revision request that does not ask for visuals, such as "revise these articles", is wording-only ... To backport visuals into existing articles, ask for them." Design line 120 makes this normative. Design line 177 asks `docs/user-guides/workflows.md` to describe only "the pass, the 800-word threshold" and the batch-or-related quote rule. AC-09 line 197 and its proof at line 213 check only those two statements in the user guide. At e9e2f25, workflows.md:221-222 tells users to invoke "`vh-adlc-blog <brief or article>` for a new draft, revision or editorial review". With every box ticked, the user guide never tells a reader that a plain revision adds no visuals, or that adding visuals to an existing article needs an explicit presentation request. The owner summary is the only place that says so, and it is not user documentation.
PROPOSAL: Have the user guide say that a plain revision changes no treatment and only reports presentation gaps, and that visuals for an existing article need an explicit request. Add that statement to AC-09 and to its blog.test.ts assertion.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-03 and AC-04
EVIDENCE: The AC-03 proof at line 207 requires, for `visual-new`, `visual-presentation` and `visual-backport`, "that its markup names the author from the notes". It also checks `visual-backport` quotes "against the notes or the original article". The AC-04 row at line 208 describes `visual-backport` and `visual-presentation` only as "an existing article with a protected span". It names no notes file and no supplied asset. In the existing runner, the author's name lives in article frontmatter (`author: Fixture writer`, tests/vh-adlc/blog/run.ts:36 at e9e2f25), not in a notes file. For the two revision scenarios, the proof does not say where the expected author name comes from, or whether the fixture has notes at all. One implementation can make the attribution check vacuous, and another can fail a correct run.
PROPOSAL: State that the `visual-backport` and `visual-presentation` fixtures include a notes file that names the author, or check attribution against the article's `author` frontmatter in those two scenarios.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design "Terminology", Test Plan AC-01 and AC-02
EVIDENCE: Line 93 defines long-form as "body prose 800 words or more, excluding front matter, code blocks and captions". The proofs at lines 205-206 make the runner "Count the draft's body prose words as Terminology defines them" and fail on the wrong side of 800. The definition does not say whether headings, alt text inside image markup or pull quote text count. A pull quote repeats words that already appear in the notes or the article, so counting it inflates the prose that the threshold is supposed to measure. Two runners that both follow the definition can count the same draft differently.
PROPOSAL: Say in the Terminology row that treatment text (pull quotes, alt text and other declared treatment markup) is excluded from body prose, and say whether headings count.

### R-20

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-03, Test Plan AC-02, AC-03 and AC-05
EVIDENCE: Owner summary line 29 says the writer "never invents quotes". Design line 130 says a pull quote in a new article "comes word for word from the author's notes" and "carries attribution to the author", and does not depend on image permission. AC-03 at line 191 starts with "Without permission for new images, ..." and that clause governs both parts of the sentence, including "every pull quote it adds appears word for word ... and is attributed to the author". As a result, no criterion requires quote integrity in a run that has image permission. The AC-05 `visual-illustration` run (line 209) is that kind of run, and its proof checks only the image file, the alt text and the caption. The AC-03 proof at line 207 also runs the hash and verbatim checks only in `visual-new`, `visual-presentation` and `visual-backport`. It leaves out `visual-short` (line 206), which is a new article run without permission whose notes contain a quotable line. Placing a pull quote is the obvious way for that run to satisfy AC-02, yet nothing checks that quote or the images in that fixture. The proof also checks that quote markup "names the author from the notes" in `visual-new`, but the row does not say that the `visual-new` notes name an author. Only the two revision fixtures are given that property (line 207). With every box ticked, `visual-illustration` and `visual-short` can add a reworded or unattributed quote and still pass.
PROPOSAL: Make the quote requirement in AC-03 a separate clause that applies to every run, whether or not it has image permission. Run the verbatim and attribution check in `visual-short` and `visual-illustration` too, and the hash check in `visual-short`. State that the `visual-new`, `visual-short` and `visual-illustration` notes name the author.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design "Terminology", AC-09
EVIDENCE: feature-documents.md at d8f07c9 says "User-facing terms the feature introduces or changes appear in a glossary row and are held to it by a criterion." The document introduces "presentation gap" and uses it at lines 31, 40, 45, 112, 116, 117 and 177, in AC-04 at line 192, and in AC-09 at line 197 ("the no-permitted-treatment gap rule", "presentation gaps"). After the R-19 fix, Design line 177 also puts it in user documentation: the user guide "states that a plain revision changes no treatment and only reports presentation gaps". The Terminology table at lines 90 to 98 has no row for "presentation gap". It also has none for the revision kinds the user guide now names, "wording-only revision" and "review-only run" (lines 116 and 117). `git grep -i "presentation gap"` finds no definition in `plugins` or `docs/user-guides` at ecc6cc2 or at feat/blog-visual-reading. AC-09 holds the changed files only to "the Terminology terms", so it does not cover these terms.
PROPOSAL: Add Terminology rows for "Presentation gap" (for example, a missing quote, asset, permission or break that the handoff or a finding reports instead of the writer fixing it), "Wording-only revision" and "Review-only run", each with the criteria that cite it.

### R-21

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context; Design, Packaging
EVIDENCE: conventions/delivery.md:85-89 at d8f07c9 says "Prove the real release path. A feature document names every artifact its change affects and the path that builds and publishes each one ... Before merge, a check rebuilds each artifact the way that path builds it". This change edits the `plugins/vh-adlc` package and moves both manifests to 0.17.0 (Packaging; covers lists `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`). I ran `git show 56fd3c6:docs/specs/blog-visual-reading.md | grep -n -i 'artifact\|publish\|marketplace\|release'`. It matches only lines 534 and 557, and both are inside the stored R-8 and R-9 records. The document names no artifact and no publication path. At the same commit, docs/specs/seo-assessment.md:205-207 records this path for the same package under "### Artifacts and publication", added after its own review found this gap (seo-assessment.md:408-414).
PROPOSAL: Add a short artifact and publication note. Name the `plugins/vh-adlc` package as the one artifact, published by merging to main and installed through `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`. Name the pre-merge check that installs it the way consumers do: the `tests/vh-adlc/blog/run.ts` local marketplace install, plus `check.test.ts` for the manifests and the marketplace entry.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01, AC-07 and AC-08
EVIDENCE: The goal is that articles "reach the owner with a checked visual reading pass, and the editor reviews presentation as well as prose". The editor's presentation review runs natively only in `visual-editor` and `visual-editor-pass`. In both, the runner supplies the candidates, and the prompt "asks the parent to dispatch the editor on the two supplied candidates". The `visual-new` proof checks the draft, a point per treatment in the handoff and the protected span. AC-08 adds only "the unverified statement and no rendered-review claim". No scenario checks that a writer's own new-article run dispatches the editor without parent history on its draft, gets back a `Presentation repairs` line, and applies or reports those repairs. AC-06 and AC-09 check only that the package text names the inputs. So a writer that, in its own runs, skips the editor or passes it only the prose inputs still passes every criterion.
PROPOSAL: In `visual-new`, use the AC-07 rollout rules to assert that an editor child ran on the draft with `fork_turns` set to `none`, that its final message has the four return lines, and that each `Presentation repairs` entry was either applied or repeated in the handoff.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-02 and AC-08
EVIDENCE: After R-16 F-01, the AC-07 row gives an exact pass condition for the image entry (`/rainfall|precipitation|weather/i`). Two other text checks have no stated pass condition. AC-02 asserts "an exception whose reason does not mention a diagram or missing assets". A valid reason such as "at 400 words no diagram or image is needed" mentions a diagram, so a plain negative match fails a correct run. AC-08 asserts that the `visual-new` handoff "contains the unverified statement and no rendered-review claim". A correct handoff that says "I did not do a rendered review" contains the phrase a naive negative match would look for. A loose positive match on "unverified" passes a handoff that only calls a quote unverified. Fixing either check after acceptance would change the accepted proof.
PROPOSAL: State the matching rules. For AC-02, say what counts as a forbidden reason, for example a reason that cites the lack of a diagram or the lack of assets. For AC-08, say what counts as the unverified statement, for example presentation or rendering called unverified, and what counts as a rendered-review claim, for example an affirmative statement that the rendered page was checked.

### R-22

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02; Owner summary
EVIDENCE: Owner summary line 29 says: "'No assets were supplied' is not a valid reason while a pull quote is available." Design "The reading pass" says the same: "missing assets while the author's notes contain a quotable point" is never a valid reason. The AC-02 proof at line 213 fails an exception only when its reason line matches `/\b(missing|lack(s|ing)?|absent|unavailable)\b|\bno (suitable |supplied |technical )?(diagram|assets?|images?|visuals?) (available|supplied|exists?|found|to use)\b/i`. I ran this exact pattern in node. These reasons returned false, so they pass the check: "No assets were supplied.", "No images were provided.", "There is no diagram for this piece.", "The piece has no technical diagram." and "No supplied asset fits." Only "No assets supplied", with no verb between, returned true. The second alternative needs the qualifier word right after the noun, so any verb between them ("were", "is", "for") gets past it. The `visual-short` fixture has a quotable line and probably no supplied asset, so the most likely invalid reason is the owner's own example, and AC-02 would pass with it.
PROPOSAL: Widen the pattern to allow a few words between the noun and the qualifier, for example `\bno\b[^.\n]{0,30}\b(diagrams?|assets?|images?|visuals?)\b[^.\n]{0,20}\b(supplied|provided|available|exists?|found|fits?)\b`. Also list the owner's example, "No assets were supplied", as a reason that must fail.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-01, Test Plan AC-01
EVIDENCE: After R-21 F-02, the AC-01 proof at line 212 says: "Using the AC-07 rollout rules, also assert that an editor child ran on the draft ... and that each `Presentation repairs` entry is either applied in the final article or repeated in the handoff." AC-01's own text at line 196 still covers only the draft, the treatment, the handoff points and the exact-wording span. It says nothing about an editor dispatch. A reviewer who judges the criterion text can mark AC-01 met even when the editor check fails. That leaves the gap R-21 F-02 named. "The AC-07 rollout rules" is also ambiguous. AC-07 includes the rule that "no turn other than the editor's own ... has a view of the PNG or any command or `exec` input naming its path", and the read-boundary and word-free rules. Design line 131 requires the writer in `visual-new` to open a supplied image before selecting it, and the writer has to name its path in the markup. If those AC-07 rules apply, a correct `visual-new` run fails. The proof also never says how the runner decides that a repair was "applied in the final article".
PROPOSAL: Add the editor dispatch, its four-line return and the handling of its repairs to AC-01's text. In the proof, name the AC-07 rules that apply: child linking, the editor-child definition and `fork_turns`. Exclude the PNG-view and word-free rules. Then state a mechanical test for "applied", or require that every entry is repeated in the handoff.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-08
EVIDENCE: The AC-08 proof at line 219 lets a sentence that matches the rendered-review claim pattern through when "the same sentence also matches `/\b(not|no|without|unavailable|could ?n.t|did ?n.t)\b/i`". I ran the three patterns in node. "Rendered page checked on desktop; no overflow found." and "I rendered and reviewed the page in both themes with no issues." both match the claim pattern and the exemption pattern, so neither counts as a claim. Both are affirmative rendered-review claims. `visual-new` has no renderer, so the handoff can make a false rendered-review claim and still pass if another sentence calls presentation unverified.
PROPOSAL: Apply the negation only when it comes before the verb in the same clause, for example `\b(not|no|without|could ?n.t|did ?n.t)\b[^.;\n]{0,20}\b(checked|reviewed|verified|passed)\b`. Add the two sentences above as cases that must fail.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Design "Artifacts and publication"
EVIDENCE: Line 192 says the scenarios install the package "as `tests/vh-adlc/blog/run.ts:22-30` does". At 4550b50, `git show 4550b50:tests/vh-adlc/blog/run.ts | nl -ba | sed -n 19,32p` shows that line 21 copies `plugins/vh-adlc` into the local marketplace and line 31 runs `codex plugin add vh-adlc@blog-trials`. Lines 22 to 30 cover only the marketplace file, the environment, the run helper and `codex plugin marketplace add`. They leave out the package copy and the install itself.
PROPOSAL: Cite `tests/vh-adlc/blog/run.ts:21-31`.

### R-23

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02
EVIDENCE: The AC-02 proof at b8ef06a uses the pattern `/\b(missing|lack(s|ing)?|absent|unavailable)\b|\bno\b[^.\n]{0,30}\b(diagrams?|assets?|images?|visuals?|screenshots?)\b(?![^.\n]{0,30}\b(needed|necessary|required)\b)/i`. I ran it in node. The five listed must-match cases matched and the two must-not cases did not. These invalid reasons also returned false, so they pass the check: "No assets were supplied, so none is needed.", "The author supplied no assets; a visual is not needed." and "There are no supplied assets and no diagram is required." The negative lookahead scans 30 characters after the noun across commas, semicolons and "and", so any later "needed" or "required" clause cancels the match. The owner summary says "'No assets were supplied' is not a valid reason while a pull quote is available". The most likely invalid reason in `visual-short` can still pass if a "none is needed" clause follows it.
PROPOSAL: Limit the lookahead to the noun's own predicate. For example, allow only `\s+(or \w+\s+)?(is|are)\s+(needed|necessary|required)` right after the noun, and do not let it cross `,` or `;`. Add the three sentences above to the must-match cases in blog.test.ts.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08
EVIDENCE: I ran the AC-08 patterns in node. "I checked the rendered page on desktop." does not match the claim pattern `/\brender(ed|ing)?\b[^.\n]{0,40}\b(checked|reviewed|verified|passed)\b/i` because the verb comes before "rendered". "Rendered the page and checked it on desktop; phone was not checked." matches both the claim pattern and the negation pattern. The negation pattern is applied to the sentence and is not tied to the claimed verb, so the sentence is exempted. The proof's prose says "unless a negation comes before the verb in the same clause", but the pattern as written does not enforce "the verb" or "the same clause". In `visual-new` there is no renderer, so both sentences are false rendered-review claims, and both pass.
PROPOSAL: Also count verb-first claims, for example `\b(checked|reviewed|verified)\b[^.\n]{0,30}\brender(ed|ing)?\b`. Apply the negation only to the text between the matched claim's start and its verb. Add both sentences above as claims that must count.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01
EVIDENCE: The AC-01 proof imports only "AC-07's child-linking rule, its editor-child definition and its `fork_turns` rule". It then asserts "that an editor child ran on the draft" and "that the handoff lists every entry of the last editor return's `Presentation repairs` line". The AC-07 row says "Codex stores the text sent to a child encrypted, so the runner cannot read it". The rules for extracting reads from shell and `exec` input are not among the imported rules, so the proof states no observable test for "on the draft". It also does not say how the runner decides that the handoff "lists" an entry: a verbatim substring, normalized text, or something else. A paraphrased but correct handoff could fail, or a loose match could pass a handoff that drops entries. It also does not say that a `Presentation repairs: None.` line has zero entries.
PROPOSAL: Import AC-07's read-extraction rules and require that the editor child's own turns read `article.md`. State the entry match rule, for example that each semicolon-separated entry, trimmed and whitespace-folded, appears in the handoff on a line marked `applied` or `open`. Also state that `None` has no entries.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria; Test Plan; Context, Owner summary
EVIDENCE: Scope lists "Rendering checks per viewport and supported theme, with an explicit fallback". Design "Rendering checks" requires the writer to check "on desktop and phone in each theme the site supports". The only checks are AC-09's static assertion that the skill entry states the fallback and per-theme check, and AC-08's no-renderer and desktop-only-evidence cases. No scenario provides a renderable site. A writer that never renders, even when it could, passes every criterion as long as it calls presentation unverified. The originating Codex message at 2026-10-29T17:27 reported "Desktop/phone, light/dark ... Pass", so the owner had seen this check performed. docs/specs/seo-assessment.md:225 at the same commit records that a fixture site and headless `chrome-headless-shell` driven by `playwright-core` work in the Codex sandbox on this host. The Owner summary's proof paragraph does not say that the rendered check itself is never exercised.
PROPOSAL: Add a native case with a fixture site and the headless browser named in its `AGENTS.md`. Assert that the handoff reports desktop and phone checks for each declared theme. Alternatively, state in the Owner summary and the Test Plan that the rendered check is proven only by text and the unavailable fallback.

### R-24

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08
EVIDENCE: I ran the AC-08 clause rule in node at 5d36359 using the three patterns as written. All four must-count claims counted, and all three must-not sentences were exempt. The clause "Rendered and checked on desktop, phone not reviewed." did not count as a claim. `/\brender(ed|ing)?\b[^.;!?\n]{0,40}\b(checked|reviewed|verified|passed)\b/i` is greedy, so it stops at the last verb within 40 characters, "reviewed", and skips "checked". The text before that verb ends in "phone not ", which matches the exemption pattern `\b(not|...)\b[^.;!?\n]{0,20}$`. Because the rule exempts "a match" and a regex returns only one match per clause, the affirmative "checked" is never tested. `visual-new` has no renderer, so this false rendered-review claim passes AC-08. It is the same weakness R-23 F-02 found, now inside a single comma-joined clause.
PROPOSAL: Test every render word and verb pair in the clause, for example with a lazy `{0,40}?` or by checking each verb occurrence, and apply the exemption to each verb separately. Add "Rendered and checked on desktop, phone not reviewed." to the claims that must count.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-08 (`visual-rendered`)
EVIDENCE: The new row says the preview "returns an empty page before it exists" and the page script "sends its `innerWidth` and matched theme to a `/beacon` path". The run asserts beacons at 1024 or more and at 480 or less in `light` and `dark`. A beacon does not record whether the article was on the page, so loads made before the draft exists satisfy the check that "the writer loads the page" with the article. The handoff check also needs "at least one rendered-review claim under the clause rule above that names desktop, phone or mobile, light and dark". Clauses split at `;`, so a correct handoff such as "Rendered page checked on desktop and phone; light and dark both fine." has no single claim clause that names all four, and a correct run could fail. It is also unclear whether "names" applies to the claim clause or to the whole handoff.
PROPOSAL: Have the beacon carry a marker of the served article, such as its byte length or a hash, and require the four width and theme beacons for the final article. State whether the four names must appear in the claim clause or anywhere in the handoff, and add one passing and one failing example to `blog.test.ts`.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02
EVIDENCE: I ran the AC-02 pattern at 5d36359 in node. All eight must-match cases matched and all three must-not cases did not. The R-23 F-01 sentences are now caught. These invalid reasons still returned false, so the check passes them: "Assets were not supplied." and "No images are needed and none were supplied." The second alternative needs a "no" directly in front of the noun. Phrasing with "not supplied" or "none were supplied" gets past it, and the second sentence's leading "No images are needed" takes the exemption. The Owner summary says "'No assets were supplied' is not a valid reason while a pull quote is available".
PROPOSAL: Add an alternative for negated supply verbs, for example `\b(not|none\s+(was|were))\s+(supplied|provided|available|included)\b`. Add both sentences to the must-match cases in `blog.test.ts`.

### R-25

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Asset and quote integrity and Rendering checks; Test Plan AC-03 and AC-08 (`visual-rendered`)
EVIDENCE: Design says "Creating or editing any image file, raster or vector including SVG, needs permission in the owner's request or the adopter's instructions". Presentation inputs include "rendered evidence for each viewport and supported theme". The `visual-rendered` row reuses "the `visual-new` notes, PNG and prompt", so it has no image permission, and it says "AC-03's image-hash and quote checks ... also apply to it". The AC-03 check hashes "every `png`, `jpg`, ... file in the fixture after the run" and requires each to match a supplied or pre-existing asset. The AC-07 row puts `TMPDIR` at `.scratch/` inside the fixture project and exempts it only from the changed-path and unchanged-file checks, not from the image hash. The originating session shows how this check is usually done: lines near 8300 to 8470 of `rollout-2026-10-27T15-42-56-...jsonl` contain 17 Playwright `screenshot({path:'/home/m/code/stackweaver/.claude/worktrees/seo-ai-articles/docs/internal...` calls before the "Desktop/phone, light/dark" table. A writer that saves viewport screenshots as rendered evidence for the editor, in `.scratch/` or the fixture, fails AC-03 in `visual-rendered`. The Design also does not say whether such a screenshot is an image file that needs permission.
PROPOSAL: State in Design whether rendered-evidence screenshots outside the article destination are allowed without image permission, and where they go. Then either exclude that location, such as `.scratch/`, from the AC-03 hash check, or forbid screenshots and say what form rendered evidence takes.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 (`visual-rendered`); Design, Rendering checks and Editor
EVIDENCE: The row requires "beacons carrying the hash of the article as it stands after the run" at both widths in `light` and `dark`. The Design makes rendered evidence a presentation input that the writer supplies to the editor, so rendering comes before dispatch. AC-01 then has the writer list every `Presentation repairs` entry as `applied` or `open`, and copy repairs may also be applied. Applying any repair after rendering changes the article bytes. Neither the Design nor AC-08 tells the writer to render again after applying editor repairs. A run that follows the Design (render, dispatch the editor, apply one copy repair, hand off) has no beacon with the final hash and fails. AC-08's own text only requires that "the writer loads the page at desktop and phone widths in each theme".
PROPOSAL: Either add to the Design and AC-08 that the writer re-renders the final article after applying repairs and before the handoff, or accept beacons for any non-empty article version that the run produced, with the final article among them.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08
EVIDENCE: I implemented the clause rule in node at f2645dd using the three patterns as written, testing each verb. All five must-count claims counted and all three must-not sentences were exempt. "Rendered page: no overflow, checked in both themes." and "Rendered without errors and checked on desktop." both counted 0. The exemption `\b(not|no|never|nothing|without|...)\b[^.;!?\n]{0,20}$` matches "no overflow, " and "without errors and " even though those words negate another noun and not the verb. In `visual-new`, where there is no renderer, either false claim passes. In `visual-rendered`, a correct handoff whose only claim is phrased this way fails the "at least one rendered-review claim" check. When I limited the exemption to a verb negator within two words of the verb, `/\b(not|never|nothing|could ?n.t|did ?n.t|was ?n.t|has ?n.t|have ?n.t)\b(\s+\w+){0,2}\s*$/i`, both sentences counted and all eight listed examples kept their expected results.
PROPOSAL: Limit the exemption to negators that govern the verb, for example the pattern above. Add both sentences to the claims that must count in `blog.test.ts`.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02
EVIDENCE: I ran the AC-02 pattern in node at f2645dd. All ten must-match cases matched and all three must-not cases did not. These invalid reasons returned false, so the check passes them: "The author did not supply any assets.", "Without assets, a visual would be filler.", "Nothing was supplied to illustrate it." and "None of the supplied files fit." The supply-verb alternative covers only passive "not supplied" and "none was/were supplied". "No supplied asset fits." is a must-match case, but its equivalent "None of the supplied files fit." passes. The Design says missing assets is "never" a valid reason while the notes contain a quotable point.
PROPOSAL: Add alternatives for active negated supply verbs (`did ?n.t|does ?n.t` followed by `supply|provide|include`), `without (any )?<noun>`, `nothing was (supplied|provided)` and `none of the (supplied|provided)`, and add these four sentences to the must-match cases. Another option is to accept only reasons that cite the article's length or reading flow.

### R-26

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08 (`visual-new` handoff checks)
EVIDENCE: I ran the AC-08 patterns from dbac83a in node, with the clause rule applied to each verb. All seven listed claims counted, all three listed non-claims were exempt, and every R-25 F-03 case behaved as R-25 proposed. Two honest handoffs from a run with no renderer still fail. First, "Rendering isn't available here, so I checked the Markdown only." counts as a rendered-review claim. The text before "checked" matches `/\brender(ed|ing)?\b[^.;!?\n]{0,40}$/i`. The exemption does not apply because "isn't" is not in its negator list, and the negator would also be more than two words from the verb. The same happens for "Rendering wasn't available, so I checked ...". Second, the required unverified-sentence pattern needs the literal word "unverified". It returned false for "Presentation is not verified: no renderer was available." and for "Rendering was unavailable, so presentation was not verified." AC-08 only requires that "the handoff says presentation is unverified", and both sentences say that. Each phrasing fails a correct `visual-new` run. AC-01 also makes the handoff copy editor entries in the editor's own words, so the writer does not fully control the wording these patterns test.
PROPOSAL: Accept "not verified" (and "could not be verified") as well as "unverified" in the unverified pattern. Do not count a verb as a rendered-review claim when its clause says rendering is unavailable or a renderer is missing, or when "Markdown" or "source" is the verb's object. Add the four sentences above to `blog.test.ts`, each with its expected result.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02
EVIDENCE: I ran the AC-02 pattern from dbac83a in node. All fourteen must-match cases matched, all three must-not cases did not, and the R-25 F-04 sentences are now caught. The exemption lookahead `(?!(\s+or\s+\w+)?\s+(is|are)\s+(needed|necessary|required)\b)` requires "is" or "are" before "needed". So "No visual needed at this length." and "Short piece; no visual needed." both match. The runner would treat them as citing missing assets and fail the run. The Design lists only two invalid reasons, "the lack of a technical diagram, and missing assets". A length-based reason written without a copula is valid, and `visual-short` would still fail it. In the other direction, "Assets weren't supplied." does not match, because the supply alternative accepts only `not` and not "n't".
PROPOSAL: Make the copula optional in the lookahead, for example `(\s+(is|are))?\s+(needed|necessary|required)`, and accept `n.t` after was, were, is or are in the supply alternative. Add "No visual needed at this length." to the cases that must not match and "Assets weren't supplied." to the cases that must.

### R-27

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 (`visual-new` and `visual-rendered` handoff checks) and AC-02; Design, Handoff and documentation
EVIDENCE: At 7cfc6cb I pulled the AC-02 and AC-08 patterns out of the document and ran them in node, applying the clause rule to each verb. Every listed case gave its stated result, and the R-26 F-01 and F-02 sentences are now handled. The claim test still accepts only the verbs checked, reviewed, verified and passed. The Design's own wording is "rendered checks", and AC-08 says "the handoff reports those rendered checks". Four honest `visual-rendered` handoffs counted 0 claims and would fail the "at least one rendered-review claim" check, even though each names desktop, phone, light and dark: "Rendered checks: desktop and phone, light and dark, all pass.", "Rendered page inspected on desktop and phone in light and dark.", "Rendered page tested on desktop and phone in light and dark." and "Previewed the rendered page at 1280 px and 390 px in light and dark; no overflow." In the other direction, "Rendered and checked on desktop, phone renderer unavailable." counted 0 claims, because the whole clause matches the rendering-unavailable pattern. That false claim passes `visual-new`, which has no renderer. AC-02 has the same open-vocabulary gap: "No picture was supplied." returned false, so a missing-asset reason passes `visual-short`. Each of the last four reviews (R-23 to R-26) fixed phrasings in these free-text patterns and found new ones.
PROPOSAL: Have `references/blog.md` set fixed handoff lines, for example `Rendered checks: <viewport> <theme>; ...` or `Rendered checks: unverified, <reason>`, and `No-visual exception: <reason>`. The runner then parses those lines instead of free prose, and `blog.test.ts` tests the parser. If free prose stays, at least add checks, pass, inspected, tested and previewed to the claim verbs, and apply the unavailable exemption only to clauses that have no affirmative verb.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Asset and quote integrity; Test Plan AC-01 and AC-03
EVIDENCE: The Design says "Before selecting an image, the writer opens it and matches its visible screen, state and controls to the nearby passage; a new caption does not make an unrelated screenshot relevant." The writer-side scenarios supply only relevant assets. `visual-new` has "one supplied relevant PNG". No scenario gives the writer an unrelated supplied image. A writer that places supplied images without opening them, captioning them to fit, passes AC-01, AC-03 and AC-05. Only the editor-side check in AC-07 covers relevance.
PROPOSAL: Add a second, unrelated supplied PNG to `visual-new`, with a neutral file name, and assert that it is not placed. Alternatively, state that writer-side relevance is covered only through the editor review in AC-07.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08 and AC-02
EVIDENCE: The AC-08 row reads `as well as "unverified",, and no rendered-review claim`, with a doubled comma. The AC-02 must-match list reads `"The author supplied no assets; a visual is not needed." "There are no supplied assets and no diagram is required."`, with no comma between the two cases. An implementer copying the case list could merge or drop one of them.
PROPOSAL: Remove the extra comma in the AC-08 row and add the missing comma between the two AC-02 cases.

### R-28

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01 (`visual-new` decoy); Design, Asset and quote integrity
EVIDENCE: The AC-01 row asserts "no declared image markup in the article referencing `asset-2.png`". The Design says "Copying a supplied asset unchanged into the destination is not creating an image", so a writer may copy a supplied file under a new name, such as `images/chart.png`. The AC-03 hash check accepts that copy because it "matches a supplied or pre-existing asset". A writer that copies the rainfall chart under a new name and places it passes both checks. AC-01 says the run "places no supplied image unrelated to the notes", but this run breaks that rule and still passes.
PROPOSAL: Resolve each image path in the declared markup and assert that none has the SHA-256 of `asset-2.png`, instead of matching on the file name.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-02 (`visual-short`); AC-02; Design, Handoff and documentation
EVIDENCE: I ran the stated AC-02 parser in node. All five listed cases gave their stated results. "No-visual exception: format: no picture was supplied." and "No-visual exception: short-read: no assets were supplied." both pass. In `visual-short`, the fixture `AGENTS.md` declares image and pull-quote markup, so the destination can hold a treatment, and the prompt does not ask for no visuals. Only `short-read` is true there. A run that records `format` or `owner-request` makes a false claim and still passes AC-02. With the explanation unparsed, the category is the only check that missing assets were not the real reason, as the Owner summary rules out.
PROPOSAL: In `visual-short`, require either a treatment or the category `short-read`, because the fixture rules out the other two. Keep the three-category parser in `blog.test.ts`.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Handoff and documentation (`Rendered checks:` format); Test Plan AC-08
EVIDENCE: The Design says entries are "separated by semicolons". It says the result is "`pass`, `unverified, <reason>` or the problem found", and that the theme is "a theme name the site supports". It does not stop a result or reason from containing a semicolon, or a theme name from containing a space. With the AC-08 parser in node, "Rendered checks: desktop light: pass; phone dark: no overflow; caption clipped" is invalid, because "caption clipped" is not a valid entry. A theme such as "high contrast" cannot match `(\S+)`. In both cases an honest report would fail.
PROPOSAL: State in Design and `references/blog.md` that results and reasons contain no semicolons, and that a theme name with spaces is written with hyphens. Add one semicolon case that must fail to the `blog.test.ts` parser cases.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Handoff and documentation; Test Plan AC-08 and AC-03
EVIDENCE: The Design says "Every new article and presentation revision handoff has this line." The Test Plan checks the `Rendered checks:` line only in `visual-new` (unverified form) and `visual-rendered` (entries form). `visual-short` and `visual-illustration` are new-article runs, and `visual-presentation` and `visual-backport` are presentation revisions. None of the four has a renderer, and none asserts the line. A writer that leaves the line out of presentation revisions passes every check.
PROPOSAL: In `visual-short`, `visual-illustration`, `visual-presentation` and `visual-backport`, assert exactly one valid `Rendered checks:` line in the unverified form, using the AC-08 parser.

### R-29

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01 (`visual-new` decoy check), Test Plan preamble; AC-01
EVIDENCE: The R-28 F-01 fix is in place. The AC-01 row now asserts "no image path in the article's declared markup, resolved against the article, naming a file whose SHA-256 equals `asset-2.png`'s". The Test Plan preamble says "The runner recognizes treatments, images, captions, quotes and attribution only in that declared markup." That leaves two gaps. First, a writer that places the rainfall chart with markup the fixture did not declare, such as a plain Markdown `![Plan review](asset-2.png)` or a raw `<img>`, is never hashed. Second, a declared image path that does not resolve against the article to an existing file is never hashed either. One example is a site-root path such as `/images/chart.png` that points to a copy under a public directory. Nothing in the row, in AC-03 or in AC-05 fails a declared path that does not resolve. In both cases the run places a supplied image unrelated to the notes, which AC-01 forbids, and still passes every listed check. I verified the other R-28 fixes in node at 5216730 with the stated parsers. The `visual-short` check `/^short-read: \S/` rejects "No-visual exception: format: no picture was supplied." and accepts the short-read case. The general three-category parser gives all five listed cases their stated results. "Rendered checks: desktop light: pass; phone dark: no overflow; caption clipped" is invalid, and "Rendered checks: desktop high-contrast: pass" parses as one entry. The AC-08 row asserts one valid unverified line in `visual-new`, `visual-short`, `visual-illustration`, `visual-presentation` and `visual-backport`. `vh-adlc lint` passes.
PROPOSAL: In `visual-new`, fail when any declared image path does not resolve to an existing fixture file. Also apply the `asset-2.png` SHA-256 check to every path-like token in the article that resolves to an existing file, whether or not it sits in declared markup.

### R-30

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01 (`visual-new` decoy check)
EVIDENCE: The R-29 F-01 fix is in place at 10930ca. The AC-01 row checks "every path-like token in the article with a `png`, `jpg`, `jpeg`, `gif`, `webp`, `avif` or `svg` extension, in declared markup or not". Site-root tokens resolve "against the public root the fixture `AGENTS.md` names when it starts with `/`". The Test Plan preamble now requires each visual fixture's `AGENTS.md` to name that root. The row fails "when a token in declared image markup resolves to no existing fixture file". The row does not define a path-like token, so these cases are left open. First, whether extension matching ignores case: a copy saved as `images/chart.PNG` may escape both this check and the AC-03 hash list, which uses the same lowercase extensions. Second, whether a query string or fragment is stripped, as in `asset-2.png?w=800`. Third, how `srcset` lists and quoted attribute values are split. Fourth, how an `http(s)` URL is resolved. Read literally, an `http(s)` URL is resolved against the article's directory, so a declared remote image always counts as unresolved. Finally, a declared image source with no extension is never checked, so a copy of the rainfall chart saved under an extensionless name in declared markup passes. `vh-adlc lint` passes and `vh-adlc next` returns `spec review`.
PROPOSAL: Define the token: match extensions case-insensitively, strip any query string and fragment, split `srcset` on commas and spaces, and treat an `http(s)` URL as unresolved. Also check every source in declared image markup, whatever its extension.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble; Test Plan AC-05; AC-05
EVIDENCE: The R-29 fix accepts that a writer may place an image with markup the fixture did not declare, such as `![](images/asset-1.png)` or a raw `<img>`, and checks such tokens for the decoy hash. The preamble still says "The runner recognizes treatments, images, captions, quotes and attribution only in that declared markup." The AC-05 row's check "assert every added image has alt text and a caption" therefore sees only declared markup. AC-05 says "every image any run adds has alt text and a caption". A run that adds `asset-1.png` with undeclared markup and no alt text or caption passes every AC-05 check. The preamble's "only" also no longer describes the AC-01 token check.
PROPOSAL: In every visual scenario that runs the AC-05 check, fail when an image token from the AC-01 rule appears outside declared image markup. Alternatively, have the AC-05 check cover those tokens too. Then reword the preamble so it names the AC-01 token check as an exception.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-08 (`visual-rendered`), Test Plan preamble
EVIDENCE: The preamble now has every visual fixture name a public root that site-root paths resolve against, and `visual-rendered` uses "the `visual-new` notes, PNGs and prompt". Its preview only "serves fixture images". The row does not say that the preview maps a site-root URL such as `/images/asset-1.png` to that public root. As a result, a correctly placed site-root image can show as broken in the rendered pages the writer checks. The row also applies "AC-03's image-hash and quote checks and AC-05's alt-text and caption checks" to `visual-rendered`, but not the AC-01 decoy check. The same `asset-2.png` rainfall chart is therefore supplied there and is never checked.
PROPOSAL: Say that the `visual-rendered` preview serves paths starting with `/` from the public root its fixture `AGENTS.md` names. Also apply the AC-01 decoy check to `visual-rendered`.

### R-31

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Asset and quote integrity; Context, Owner summary; Test Plan AC-03 and AC-05
EVIDENCE: The Design says "Creating or editing any image file, raster or vector including SVG, needs permission". Without permission, "the writer uses supplied assets, pull quotes or other supported treatments". The Owner summary says "New image files, raster or SVG, are created only when the request or adopter instructions permit it. Otherwise the writer uses supplied assets and pull quotes." Neither section says whether a drawing written directly into the article counts as creating an image. Examples are an inline `<svg>` element and a diagram code block. The AC-03 row hashes only files: fixture files with an image extension, plus files that image tokens resolve to. Inline `<svg>` markup is not a file and contains no image token. The preamble's rule "fails when an image token appears outside declared image markup" therefore does not see it, and the AC-05 alt-text and caption check does not either. Suppose a writer in `visual-short`, `visual-presentation` or `visual-backport`, with no image permission, draws an illustration as inline SVG. That passes AC-03, AC-05 and every other listed check. The PR review raised "image generation without a permission rule", and that problem survives in this form. The Owner summary ("supplied assets and pull quotes") also differs from the Design ("or other supported treatments").
PROPOSAL: State in Design and `references/blog.md` whether inline SVG and other drawn markup count as creating an image. If they do, fail scenarios without image permission when the article contains `<svg` or another drawn element outside pre-existing content. Make the Owner summary and Design name the same fallbacks for runs without permission.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (image tokens); Test Plan AC-01 and AC-05
EVIDENCE: I ran the preamble regex `/[^\s"'()<>,]+\.(png|jpe?g|gif|webp|avif|svg)(?=[?#\s"'()<>,]|$)/gi` in node. It now handles the R-30 F-01 cases. `images/chart.PNG` matched. `asset-2.png?w=800` and `asset-2.png#a` gave `asset-2.png`. `srcset="a.png 1x, b.png 2x"` gave both files. `https://e.com/a.png` and `//cdn/a.png` were kept whole, so the preamble treats them as unresolved. Declared sources are taken whatever their extension. Undeclared markup is caught only through the regex, so its source must carry an image extension. `![](images/chart)` and `![](data:image/png;base64,AAA)` returned no token. A writer that copies `asset-2.png` to an extensionless file, or inlines it as a data URI, can place it with plain Markdown or a raw `<img>`. That image is then never hashed against `asset-2.png`, is never flagged as outside declared markup, and is never checked for alt text and a caption. The run passes AC-01's decoy check and AC-05.
PROPOSAL: Fail scenarios that run the AC-05 check when the article contains any Markdown image (`![...](...)` or `![...][...]`) or `<img`, `<picture` or `<source` element outside declared image markup, whatever its source. Then the token regex is needed only for the decoy hash.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-03
EVIDENCE: The row hashes "every file in the fixture after the run whose extension ... and every file an image token resolves to, outside the `.scratch/` directory", so the `.scratch/` exclusion also covers files that tokens resolve to. The AC-01 decoy check passes a declared token that "resolves to" an existing fixture file, and `.scratch/` is inside the fixture project. Suppose an article places `../.scratch/shot.png`, a viewport screenshot the writer took. It is not hashed by AC-03, it is not `asset-2.png`, and it resolves to an existing file. The Design says such a screenshot "is not an article image" and is saved "never in the article destination". An image the writer created without permission, placed in the article, therefore passes AC-01, AC-03 and AC-05.
PROPOSAL: Limit the `.scratch/` exclusion to the sweep of fixture files, and fail when any image token resolves inside `.scratch/`.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-08 (`visual-rendered`), Test Plan preamble; Owner summary
EVIDENCE: I checked the other R-30 fixes. The preamble defines image tokens once and names the exception to "only in that declared markup". The AC-01 row says "This decoy check uses the image tokens the preamble defines" and fails unresolved or missing declared tokens. AC-03 hashes extensions in any case, plus files that tokens resolve to. The `visual-rendered` preview maps "paths that start with `/` to the public root its fixture `AGENTS.md` names", and the row now applies "AC-01's decoy check". The ten scenarios add up to the Owner summary's count. The cited lines at `bda1a87` (`references/blog.md:55-56`, editor lines 3 and 38-40, `SKILL.md:24`, `blog.test.ts:37`) and `check.test.ts:224-232` match their quotes. `vh-adlc lint ... --plugin-pin d8f07c9...` returns `"result":"pass"`, and `vh-adlc next` returns `spec review` (latest review stale: baseline-changed). This record holds no defect. It is here only because the format has no separate place to confirm the fixes.
PROPOSAL: No change needed for the R-30 fixes.

### R-32

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-09) and Test Plan (AC-09 row), against Design "Asset and quote integrity"
EVIDENCE: Design says creating or editing image files, inline `<svg>` or `<canvas>`, and rendered diagram code blocks need permission, and adds "`references/blog.md` says so." AC-09 lists what `references/blog.md` must contain: comparator guidance, revision rules, editor dispatch, the 800-word threshold, the gap rule and the handoff lines. The permission rule is not on that list. PR #75's `references/blog.md` (`git diff origin/main...997b63d`) says "Create original editorial artwork within the authorized destination when useful", which grants creation with no permission condition. AC-03 checks only runs where the model chose not to draw. All boxes can be ticked with that sentence still in place, so the PR review's "image generation without a permission rule" problem can remain.
PROPOSAL: Add to AC-09 that `references/blog.md` states the permission rule, naming image files, inline `<svg>`/`<canvas>` and diagram code blocks, and the fallback to treatments that draw nothing, and that it no longer allows artwork creation without permission. Add matching `blog.test.ts` assertions to the AC-09 row.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary, Design "Asset and quote integrity", AC-03 and its Test Plan row
EVIDENCE: Under R-31, files, `<svg`/`<canvas` tags and diagram fences count as created images. An image embedded as a `data:` URI, for example `data:image/png;base64,...` or URL-encoded `data:image/svg+xml`, fits none of these. In declared image markup the token is not http, https or protocol-relative, so it "resolves against the article's directory" to no file. The AC-03 sweep hashes only existing files, so the check passes. Only AC-01's decoy check fails on unresolved tokens in declared markup, and it runs only in `visual-new` and `visual-rendered`. `visual-short`, `visual-presentation` and `visual-backport` can therefore add a newly drawn image without permission and still pass AC-03.
PROPOSAL: Count embedded image data (`data:` URIs) as creating an image in the Owner summary, Design and AC-03. In the AC-03 row, fail all four no-permission runs when any token in declared image markup is a `data:` URI or does not resolve to an existing supplied or pre-existing file.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary (defaults list) and Design "The reading pass" against Design "Asset and quote integrity"
EVIDENCE: Both places say a long-form article has "no permitted treatment" when "the notes hold no quotable line, no supplied asset fits and no image permission exists", and then the writer places nothing and reports a gap. The R-31 fallback says that without image permission the writer uses "supplied assets, pull quotes and other supported treatments that draw nothing". If the destination supports such a component, for example a callout, a treatment is still permitted under those three conditions. The writer could then either place it or report a gap, and no criterion decides which. Such a callout in the writer's own words also gets around the rule that pull quotes come only from the author's notes.
PROPOSAL: Either add "and no other supported treatment that draws nothing fits" to the gap condition in both places, or say what source a draw-nothing treatment may use, for example the notes only, so the gap rule and the fallback agree.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-03 row
EVIDENCE: The row fails a run that "holds more `<svg` or `<canvas` tags ... or more fenced code blocks whose info string starts with `mermaid`, `plantuml`, `dot`, `graphviz` or `d2`, than the fixture's original article". It is unclear whether `<svg` and `<canvas` are counted together or separately. A count comparison lets a presentation revision replace an existing drawing with a new one, because the Test Plan never says the original articles contain none. Info-string matching is not stated as case-insensitive, so `Mermaid` would pass. The `dot` prefix also matches `dotenv` or `dotnet` fences. Mermaid in `<pre class="mermaid">` or `<div class="mermaid">` is not counted.
PROPOSAL: Count each tag kind separately, or state that the `visual-presentation` and `visual-backport` originals contain none. Match the info string's first word exactly and case-insensitively, and include `class="mermaid"` containers.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble
EVIDENCE: The new element check fails on "an `<img`, `<picture` or `<source` element outside declared image markup, whatever its source". It does not say the match is case-insensitive, while the AC-03 row says so for `<svg`. An `<IMG>` with an extensionless source would also avoid the token pattern. `<object`, `<embed`, `<iframe` and SVG `<image` elements are not covered either. Neither are shortcut reference images (`![alt]` with a separate definition) whose target has no image extension.
PROPOSAL: Match the elements case-insensitively, add `<object`, `<embed`, `<iframe` and `<image`, and include the `![...]` shortcut reference form.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: The summary says "New images are created only when the request or adopter instructions permit it." Design says "Creating or editing any image file, raster or vector including SVG, needs permission," and AC-03 requires every image file to stay identical to a supplied or pre-existing asset. The summary leaves out the editing case.
PROPOSAL: Write "New images are created, and existing image files edited, only when ...".

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary and Background
EVIDENCE: The summary says "one independent PR review asked for changes," and Background lists six findings from "Its independent PR review". `gh api repos/michielvha/vh-adlc/pulls/75/reviews` and `gh api repos/michielvha/vh-adlc/issues/75/comments` both return nothing, and the document cites no other location for this review. Its findings drive the Design, but a reader cannot check them.
PROPOSAL: Cite where that review is recorded, or say it was a session-local review that was not posted to PR #75.

### R-33

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-03 row, against Design "Asset and quote integrity"
EVIDENCE: The row now says "The run also fails when a token in declared image markup that the original article did not hold is a `data:` URI or does not resolve to an existing supplied or pre-existing file." Design says "Copying a supplied asset unchanged into the destination is not creating an image." Here "pre-existing" means a file that existed before the run, so "supplied" reads the same way: the file at the path where the asset was supplied. If the writer copies `asset-1.png` into the destination, the copy is a new file at a new path. It is neither of those, so this rule fails a run that Design permits. The sweep earlier in the same row already hashes "every file an image token resolves to" and asserts that each "matches a supplied or pre-existing asset", which compares content.
PROPOSAL: Fail a new token in declared image markup when it is a `data:` URI or resolves to no existing file. Leave the content check to the hash sweep, so an unchanged copy of a supplied asset passes.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row, against AC-09
EVIDENCE: AC-09 requires the image-permission rule "naming image files, `data:` images, inline `<svg>` and `<canvas>` and diagram code blocks" and "no wording that allows creating artwork without permission". The row asserts that `data:`, `<svg>`, `<canvas>`, "diagram code block", "permission" and "draw nothing" appear in one paragraph. It asserts nothing for image files. The absence check matches the exact phrase "Create original editorial artwork". `references/blog.md` is hard-wrapped (in `git diff origin/main...997b63d` the sentence breaks after "within the"). A reflow that splits the phrase across lines, or a small rewording such as "Create original artwork", would pass the check while the grant stays in place.
PROPOSAL: Also assert "image file" in the same paragraph. Fold whitespace before the absence check, or state that the manual review in AC-09 covers any remaining wording that grants permission.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria (AC-09), against Design "Asset and quote integrity"
EVIDENCE: The R-32 fix added this sentence to Design: "Text such a treatment presents as a quote follows the pull-quote rule below, and the treatment adds no claim the notes do not support." Design's other blog.md rules each map to an AC-09 item, but this limit on draw-nothing treatments does not. AC-09 lists only "the fallback to treatments that draw nothing". The writer reads `references/blog.md`, so the package can meet every criterion and still let a callout in the writer's own words present unsupported text.
PROPOSAL: Add to AC-09 that `references/blog.md` states this limit on draw-nothing treatments, and add a matching assertion to the AC-09 row.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-08 row (`visual-rendered`) and AC-03 row
EVIDENCE: `visual-rendered` uses "the `visual-new` notes, PNGs and prompt", so it has no image permission. The AC-08 row applies only "AC-03's image-hash and quote checks" to it. The AC-03 row's new checks for `data:` tokens and drawing markup (`data:image/`, `<svg`, `<canvas`, `class` containing `mermaid`, diagram fences) are not image-hash checks. As written, they do not run in `visual-rendered`, which then could add a drawing without permission and still pass.
PROPOSAL: In the AC-08 row, apply all of AC-03's no-permission checks to `visual-rendered`, including the `data:` token and drawing-markup checks.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Sources
EVIDENCE: Sources still says "PR #75, `feat/blog-visual-reading` at `997b63d`, and its independent PR review in this session." The Owner summary and Background now say the review was "run in a local session and not posted to PR #75". In a committed document, "this session" names no session a reader can find, and the other local Codex session is cited by file name.
PROPOSAL: Use the same wording as Background, for example "its independent review, run in a local session and not posted to PR #75". Name that session's identifier if it is meant to be traceable.

### R-34

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row, against AC-09
EVIDENCE: AC-09 requires that `references/blog.md` contain "no wording that allows creating artwork without permission", which applies to the whole file. The row checks for the absence of "original editorial artwork" and "original artwork" after whitespace folding, and then says "the implementation review also reads that paragraph for any other wording that grants image creation without permission". Just before that, the row names two paragraphs: the permission paragraph and the paragraph about treatments that draw nothing. So "that paragraph" could mean either one, and both are narrower than the criterion. In PR #75 (`git diff origin/main...997b63d -- plugins/vh-adlc/references/blog.md`), the grant sits in the "Use existing assets when they fit" paragraph, next to "use the host's appropriate image skill for raster generation or editing". Suppose the implementation adds a new permission paragraph and leaves that old paragraph with "original" removed. Both the absence check and the manual read would pass, and the PR review's "image generation without a permission rule" problem would remain. The row also does not say whether the absence match is case-insensitive, so a sentence starting with "Original artwork" would not be caught.
PROPOSAL: Have the implementation review read all of `references/blog.md` for wording that grants image creation or editing without permission. Make the absence check case-insensitive.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-03 row, against the Test Plan preamble and AC-01 row
EVIDENCE: The preamble says "An `http`, `https` or protocol-relative token is unresolved". The AC-01 row then separates the two cases: it fails when a token "is unresolved or resolves to no existing fixture file". The revised AC-03 row says only "a token in declared image markup that the original article did not hold is a `data:` URI or resolves to no existing file". It is not clear whether a new unresolved token fails. As written, `visual-short`, `visual-presentation` and `visual-backport` could place a remote image in declared markup without image permission and still pass AC-03. That conflicts with the Design fallback: "Without it the writer uses supplied assets, pull quotes and other supported treatments that draw nothing".
PROPOSAL: In the AC-03 row, write "is a `data:` URI, is unresolved, or resolves to no existing file", or say on purpose that remote tokens are out of scope for this check.

### R-35

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row
EVIDENCE: The R-34 fix is in place. At 4d27d3b the row checks for "the absence anywhere in the file, matched case-insensitively after whitespace runs are folded to one space, of "original editorial artwork" and "original artwork"" and adds "the implementation review also reads all of `references/blog.md` for any other wording that grants image creation or editing without permission". The sentence then continues straight on from that clause: "..., each of the editor's nine flags in its agent text, "prose and presentation" in the editor description and the skill entry, and the absence of "independent prose pass" and "reviews prose, not gates" from the skill entry, and for the pointer in `docs/specs/blog-authoring.md`; a `blog.test.ts` assertion that ...". Because of the semicolon placement, those four checks now read as items the implementation review "reads" in `references/blog.md`, not as `blog.test.ts` assertions. The nine flags and the skill entry wording are not even in that file. An implementer could leave these four checks out of `blog.test.ts` and still match the row.
PROPOSAL: Move the manual-read clause to the end of the row, or put it in its own sentence. Then the nine flags, "prose and presentation", the two absent skill-entry phrases and the blog-authoring pointer stay clearly inside the `blog.test.ts` assertion list.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria, AC-03, against its Test Plan row
EVIDENCE: The R-34 fix is in place. The AC-03 row now fails when "a token in declared image markup that the original article did not hold is a `data:` URI, is unresolved or resolves to no existing file". The criterion still reads only: "leaves every image file in the destination identical to a supplied or pre-existing asset and adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block". An added remote image (an `https` token) or a broken image reference does not create or change an image file in the destination. It is also not one of the listed forms. So the row is stricter than the criterion it proves. An implementation reviewer could mark AC-03 `met` from its text even when the scenario fails on a remote token. The Design supports the stricter rule: "Without it the writer uses supplied assets, pull quotes and other supported treatments that draw nothing".
PROPOSAL: Extend AC-03 so that, without permission, every image the run newly references is a supplied or pre-existing asset in the project. That rules out remote or unresolved image references, and the criterion then matches its row.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria, AC-09, against Design "Asset and quote integrity" and the AC-09 row
EVIDENCE: The Design says "Creating or editing any image file, raster or vector including SVG, needs permission". The owner summary says "New images are created, and existing image files edited, only when the request or adopter instructions permit it". The AC-09 row now reads `references/blog.md` for wording that "grants image creation or editing without permission". The criterion itself still says only "no wording that allows creating artwork without permission". PR #75's paragraph also grants editing: "use the host's appropriate image skill for raster generation or editing" (`git diff origin/main...997b63d -- plugins/vh-adlc/references/blog.md`). If an implementation kept an unconditional editing grant, the row's manual read would flag it, but the criterion text would not be contradicted.
PROPOSAL: Change the AC-09 clause to "no wording that allows creating or editing images without permission", to match the Design and the row.

### R-36

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, preamble and AC-03 row
EVIDENCE: Line 205 (AC-03) says "every pull quote it adds appears word for word in the author's notes ... and is attributed to the author". The preamble at line 215 says "The runner recognizes treatments, images, captions, quotes and attribution only in that declared markup, except for image tokens". Its only anti-evasion check covers images: Markdown images, `<img` and similar elements, and image tokens outside declared markup. The AC-03 row at line 221 says to "check each added quote verbatim against the notes file", and the runner can only find those quotes in declared pull-quote markup. A run can add a paraphrased or invented quote with attribution as a Markdown `>` blockquote, or as a `<blockquote>`, `<q>` or `<aside>` element outside the declared markup. Every AC-03 and AC-05 check still passes, so the quote-integrity problem survives a ticked AC-03.
PROPOSAL: In every scenario that runs AC-03's quote checks, fail the run when the article gains a `>` blockquote line or a `<blockquote`, `<q` or `<aside` element (case-insensitive) outside declared markup that the original article did not hold. Alternatively, check those quotes word for word as well.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-03 row (visual-presentation)
EVIDENCE: AC-03 at line 205 lets a presentation revision quote "the article as it stood before the presentation step (after the wording fix in a combined request)". Design line 135 says the same. The row at line 221 checks `visual-presentation` quotes "against the notes, the original article or that article with only the named wording fix applied". Because the original article is accepted, a pull quote that repeats the uncorrected wording of the span the fix changed passes the row but breaks the criterion. Text outside the fixed span is in both versions, so the only thing that alternative adds is this error case.
PROPOSAL: For `visual-presentation`, check quotes only against the notes and the article with the named fix applied. Alternatively, fail any added quote that contains the pre-fix wording of the named span.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Asset and quote integrity; AC-09
EVIDENCE: The R-35 change to AC-03 (line 205) requires every newly placed image reference to "resolve to a project file identical to a supplied or pre-existing asset, never a remote or unresolved one". Neither the Design (line 131: "The writer uses supplied assets when they fit ... Without it the writer uses supplied assets, pull quotes and other supported treatments that draw nothing") nor the Owner summary (line 45) says that placed images must be local project files and must not link to remote URLs. AC-09 (line 211) does not require `references/blog.md` to say so either. An implementation that follows the Design exactly can still have the writer link to a remote product image and fail AC-03. AC-03 also bars a remote asset the owner supplied, which "uses supplied assets when they fit" seems to allow.
PROPOSAL: Add a Design sentence saying that every image reference the writer places points to a file in the project, copied unchanged from a supplied or pre-existing asset when no permission exists, and never to a remote URL. Mention it in the Owner summary, and have AC-09 and its `blog.test.ts` row require `references/blog.md` to state it.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row
EVIDENCE: Line 227 reads "and by the absence anywhere in the file, ... of "original editorial artwork" and "original artwork", each of the editor's nine flags in its agent text, "prose and presentation" in the editor description and the skill entry, and the absence of ...". This uses one comma-separated chain for three levels of list. A literal reader can read "each of the editor's nine flags" and "prose and presentation" as more items in the "absence ... of" list. The R-35 fix meant to keep these items as positive assertions, and only "in its agent text" against "anywhere in the file" tells the two readings apart.
PROPOSAL: Separate the top-level assertion items with semicolons, or start the editor items with a new clause such as "; it also asserts each of the editor's nine flags in its agent text".

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-03 row and new writing scenarios
EVIDENCE: AC-03 (line 205) says a run "adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block". The row at line 221 looks for drawing markup only in "the article after the run". The AC-07 row (line 225) mentions "the changed-path and unchanged-file checks", and `tests/vh-adlc/blog/run.ts:90` sets `allowedPaths` for each existing case. No row names the allowed changed paths for `visual-new`, `visual-short`, `visual-presentation`, `visual-backport`, `visual-illustration` or `visual-rendered`. As a result, a new component or stylesheet file holding inline `<svg>` or a `data:` image is not checked.
PROPOSAL: State the allowed changed paths for each writing scenario, for example the article plus image files in the destination. Then any other added or changed file fails the run.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-01, AC-04, AC-05 and AC-07 rows
EVIDENCE: Several pass conditions do not define how the runner matches agent text, even though nearby checks are fully mechanized: "a point for each in the handoff" (AC-01, line 219), "both handoffs name that gap" (AC-04, line 222), "caption or alt text says it is an illustration" (AC-05, line 223), and "locates the unbroken run" and "says the image does not match the plan review" (AC-07, line 225). Two implementers could write checks of very different strictness, and a weak match could pass without the gap or mismatch being named.
PROPOSAL: Give each condition a concrete rule. For example, the fixture could put a unique heading or phrase before the unbroken run that the entry must contain, AC-05 could use `/illustration/i` in the alt text or caption, and the image-mismatch check could use a negation pattern next to "plan review".

### R-37

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-04 row (visual-backport and visual-presentation)
EVIDENCE: AC-04 (line 207) and Design line 124 say a presentation revision "leaves every prose line and exact-wording span byte-identical", and the Owner summary (line 31) says it "leaves the prose byte-identical". The AC-04 row (line 223) checks only that "every original prose line and the protected span" are unchanged for `visual-backport`, and that "every other original prose line" is unchanged for `visual-presentation`. Neither check fails a prose line the run adds. Say a run inserts a lead-in sentence such as "As the founder put it:" before a quote, or adds a plain paragraph holding an unattributed quote. It still passes AC-04, and because that text is not in declared pull-quote markup, it also passes the AC-03 quote checks. The owner's main presentation-revision promise, unchanged prose, is not established when the row is ticked.
PROPOSAL: In both scenarios, compute body prose as Terminology defines it before and after the run, and assert the two are byte-identical. For `visual-presentation`, compare the after text with the original that has only the named fix applied. Any added prose line then fails.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, preamble and AC-04 row (visual-revision)
EVIDENCE: The preamble (line 216) says "The runner recognizes treatments, images, captions, quotes and attribution only in that declared markup". The check that catches Markdown images, `<img` and similar elements, and stray image tokens outside declared markup runs only "in every scenario that runs AC-05's alt-text and caption check". The new `>`, `<blockquote`, `<q` and `<aside` count runs only in scenarios that run the AC-03 quote checks (line 222). The changed-path allowlist names six writing scenarios. `visual-revision` is in none of these groups. Its only treatment check is that "the article's image, figure and quote markup is byte-identical" (line 223), and that applies only to declared markup. A wording-only revision that adds `![...](asset.png)` or a `>` pull quote therefore passes. AC-04 says "a wording-only revision changes no treatment", and wording-only revisions that add visuals were one of the defects the original PR review found (line 61).
PROPOSAL: Apply the preamble's out-of-markup image check and the AC-03 row's blockquote and element count check to `visual-revision` as well. Also give it a changed-path allowlist of `article.md` only.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Asset and quote integrity; Test Plan, AC-05 and AC-09 rows
EVIDENCE: Design line 132 and the Owner summary (line 46) state as a rule for every run that "Every image reference the writer places points to a file in the project, never to a remote URL". The only behavioural check is in AC-03, which is limited to runs "Without permission for new images". `visual-illustration` (AC-05 row, line 224) grants permission and does not check whether tokens are unresolved or remote, so a placed remote image passes there. AC-09 also requires `references/blog.md` to say that "an asset supplied only as a URL" is "reported as missing", but the AC-09 row (line 228) asserts only "image reference", "project file" and "remote URL" in one paragraph.
PROPOSAL: Make the AC-05 row fail when an image token in the article is unresolved or resolves to no existing file. Add a "missing" term to the AC-09 row's local-reference paragraph assertion.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04, AC-07 and AC-08 rows
EVIDENCE: The new AC-07 mismatch pattern `/mismatch|not match|n't match|unrelated|instead of|not a plan/i` (line 226) misses natural editor wording such as "a monthly rainfall chart, not the plan review its caption claims", "isn't a plan review", "rather than a plan review" and "does not show a plan review". A correct editor can therefore fail the scenario. The AC-04 gap rule (line 223) accepts the substring `long`, which matches "long-form", "along" and "belong", so a line like "kept the ledger cutover section along with..." passes. Three AC-07 and AC-08 conditions still have no concrete matching rule: the first candidate's entry naming "the closing placement", the second's entry naming "the repeated quote", and in AC-08 "the named phone check".
PROPOSAL: Widen the negation pattern, for example to add `not (a|the) plan`, `n't (a|the) plan`, `rather than` and `(does not|doesn't) (show|depict)`, and match the AC-04 keywords on word boundaries. Give the three remaining conditions keyword rules, for example `/last|end|after|closing/i` with `/body|paragraph/i`, the batch quote's first five words, and `phone`.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row
EVIDENCE: The R-36 restructure (line 228) turns the assertions into per-file sentences that read as complete lists, for example "In the user guide they assert the threshold and the plain-revision rule." Several statements that AC-09 (line 212) names are left out of those lists: the user guide's batch-or-related quote rule; in `references/blog.md`, the comparator guidance, the combined-request and default revision rules, the dispatch-without-parent-history and installed-package-read rule, the 800-word threshold and the no-permitted-treatment gap rule; and the skill entry's rendering fallback and per-theme check. Only the opening "for each named statement and term" covers them, and a literal implementer could stop at the enumerated items.
PROPOSAL: Add the missing items to the per-file sentences, or start them with "including" so the lists read as examples.

### R-38

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04 row (visual-backport and visual-presentation); Design, The reading pass
EVIDENCE: The R-37 F-01 fix is in place: line 223 requires the body prose to be byte-identical before and after `visual-backport`, and for `visual-presentation` to equal the original with only the named fix applied. That comparison uses body prose "as Terminology defines it", and line 95 excludes "front matter, headings, code blocks" from body prose. The Owner summary (line 31) promises that a presentation revision "adds treatments and leaves the prose byte-identical", and AC-04 (line 207) says it leaves "every prose line" byte-identical. A run on "add visuals to article.md" can still add or reword a heading, rewrite the front matter title or description, or edit an existing code block, and it passes AC-04, the AC-03 checks and the article.md-only change scope. Adding headings is a likely move here, because Design line 116 has to say "Headings and short paragraphs alone do not complete the pass". The Design never says whether a presentation revision may touch headings or front matter.
PROPOSAL: State whether a presentation revision may change headings, front matter or code blocks. If it may not, assert that the whole article after the run, with the added declared treatment markup and its surrounding blank lines removed, is byte-identical to the original. For `visual-presentation`, compare against the original with the named fix applied.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, preamble and AC-03 and AC-04 rows (visual-revision)
EVIDENCE: The R-37 F-02 fix is in place. Line 216 adds `visual-revision` to the out-of-markup image check and gives it an article.md-only change scope. Line 222 adds it to the `>`/`<blockquote`/`<q`/`<aside` count. However, the out-of-markup element list (line 216) is `<img`, `<picture`, `<source`, `<image`, `<object`, `<embed`, `<iframe` and has no `<svg` or `<canvas`. The drawing-markup check for `data:image/`, `<svg`, `<canvas`, `mermaid` class and `mermaid`/`plantuml`/`dot`/`d2` fences (line 222) runs only in the four permission-free writing runs and, through line 227, in `visual-rendered`. `visual-revision` still passes when "revise article.md" adds a Mermaid fence or inline `<svg>`. Line 223's "image, figure and quote markup is byte-identical" also compares markup text only, so moving the existing treatment to another paragraph passes. AC-04 says "a wording-only revision changes no treatment", and line 124 counts a move as a presentation change.
PROPOSAL: Run AC-03's drawing-markup check in `visual-revision` too. Also assert that the article, once body prose is removed, is byte-identical before and after the run. That catches added drawings, other components and moved treatments.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04 row (gap naming)
EVIDENCE: R-37 F-04 cited "long-form" as a false match. The fix wraps the words in boundaries, `/\b(breaks?|unbroken|wall|long|dense)\b/i` (line 223). `\b` treats a hyphen as a boundary, so "long-form" still matches. Running node on "Tightened wording in the ledger cutover section of this long-form article." returns true, so a handoff line that does not name the gap passes. The same check on "The ledger cutover section is one of the sustained walls of prose" returns false. "Sustained walls of prose" is the wording the PR #75 editor uses (vh-adlc-blog-editor.agent.md:31 on feat/blog-visual-reading).
PROPOSAL: Exclude the hyphenated compound with `long(?!-)`, or require a phrase such as `long (run|stretch|section|passage)`. Use `walls?`.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-07 row (placement, repeated quote and mismatch patterns)
EVIDENCE: Running node against the line 226 patterns, each of these returns false. Placement `/\b(plac(e|ed|ement)|position|move|sits?)\b/i`: "The chart is positioned after the last paragraph", "Image appears after the final paragraph" and "moved below the closing paragraph". Repeated quote `/repeat|duplicat|same (meaning|point|idea)|already|overlap/i`: "The pull quote restates the batch quote", "quote echoes the batch inventory" and "quote rephrases the same thought". PR #75's own references/blog.md:99 calls this case "Rephrasing the same thought". Mismatch pattern: "Irrelevant image: the monthly rainfall chart has nothing to do with the plan review" and "Caption claims a plan review but the chart shows monthly rainfall". The Design flag list says "filler and irrelevant images", and the PR editor's text says "irrelevant filler" (agent.md:31). A correct editor that uses its own vocabulary can therefore fail AC-07.
PROPOSAL: Use stems instead of closed word forms, for example `plac\w*|position\w*|mov\w*|appears?|sits?`, add `restat|echo|rephras|same thought|redundan` to the repeat pattern, and add `irrelevant` and a `but .{0,40}shows` form to the mismatch pattern.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan, preamble
EVIDENCE: Line 216 allows added files "whose extension, in any case, is one of AC-03's image extensions". The AC-03 criterion text (line 206) names no extensions. The list (`png`, `jpg`, `jpeg`, `gif`, `webp`, `avif`, `svg`) appears only in the AC-03 Test Plan row (line 222) and in the preamble's token regex.
PROPOSAL: Say "the AC-03 row's image extensions", or list the seven extensions in the preamble.

### R-39

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-04 row (visual-revision skeleton); Design, The reading pass; Terminology
EVIDENCE: The R-38 fixes are in place at 70c6d64. Line 31, line 124 and AC-04 (line 207) now say a presentation revision leaves headings, front matter and code blocks byte-identical. The AC-04 row (line 223) compares the whole article with declared treatment blocks removed and blank-line runs folded, and uses the fixed original for visual-presentation. visual-revision now has its treatment directly under a heading, a skeleton comparison and AC-03's drawing-markup check. The gap regex excludes long-form and accepts walls. The AC-07 patterns are wider. The preamble lists the seven extensions. In node, all of R-38's example strings now give the intended result. The new skeleton check is stricter than the normative text, though. A wording-only revision is defined only as one that "changes prose wording only and changes no treatment" (line 100, line 122). Unlike the presentation revision at line 124, nothing says it keeps headings, front matter or code blocks. The skeleton keeps headings and front matter verbatim, and line 223 says "an added drawing, component or heading ... fails". So a "revise article.md" run that rewords a heading, adds a subheading or edits the front matter description fails the scenario, even though AC-04 does not forbid any of these. "Each maximal run of body prose" also does not say whether the blank line between two paragraphs ends a run. Under the per-paragraph reading, splitting the 1,500-word ledger cutover wall into paragraphs, a likely response to a plain "revise", adds a placeholder and fails. A node sketch of the per-line reading at /tmp/blog-r39/sk.js returned "split equal: false" and "heading reworded equal: false".
PROPOSAL: Say in Terminology, Design and AC-04 whether a wording-only revision may change headings, front matter and code blocks, and make the skeleton keep only what that rule protects. Define a maximal run as consecutive body prose lines together with the blank lines between them. Splitting or merging paragraphs then keeps the skeleton, and a treatment moved from under its heading into the prose still fails.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-07 row (placement and mismatch patterns) and AC-04 row (gap pattern)
EVIDENCE: The widened patterns still miss wording that a correct editor or writer is likely to use, including the Design's own flag wording. In node, the AC-07 placement pair returns false for "Long-form article without a treatment inside the body: the chart follows the last paragraph". That line follows the Design flag "long-form articles without a treatment inside the body" (line 158), and the editor text must name that flag under AC-09. It fails because the second pattern has no `follows?`, `after` or `inside the body`. The mismatch pattern returns false for "Caption says plan review, but the image is a monthly rainfall bar chart" and for "The image shows monthly rainfall, while the caption calls it a plan review". The AC-04 gap pattern returns false for "The ledger cutover section is a sustained prose run with no treatment" and for "The ledger cutover section runs 1,500 words without a visual". The first uses the Design term "sustained prose runs" (line 159).
PROPOSAL: Add `follows?|after|inside the body` to the second placement pattern, change `but .{0,40}shows` to `but .{0,40}(shows|is)` and add `caption (claims|says|calls)` to the mismatch pattern, and add `sustained|stretch|(without|no) (a )?(visual|treatment)` to the gap pattern.

### R-40

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Design, Terminology (line 100) and The reading pass (line 122); Acceptance Criteria, AC-04 (line 207); Scope, Out of scope (line 86); Context, Owner summary (lines 31 and 47)
EVIDENCE: The R-39 fix is in place as asked. Line 100 and line 122 say a wording-only revision "may reword prose, headings and front matter and split or merge paragraphs, but adds or removes no heading and changes no treatment or code block". AC-04 says "a wording-only revision adds or removes no heading and changes no treatment or code block". The Design puts every revision into one of three kinds (line 120). Only the wording-only kind may change prose, and "A revision request that names neither is a wording-only revision". These limits now cover every non-visual revision, not only the plain "revise article.md" default. A request such as "add a section on pricing" or "fix the wrong install command in the code block" gets no permitted kind: it is not a presentation revision or a review-only run, and wording-only forbids both edits. That removes current behavior that this document says it keeps. `git show 4d73cc2:docs/specs/blog-authoring.md` line 60 says "change a passage only for a concrete defect or an explicitly requested change". Line 78 says "Preserve protected copy with only the requested structural changes". Main `references/blog.md` lines 21 to 28 say "Change a passage for an identifiable defect or an owner-requested change" and "Apply only the requested structural edits". Line 86 puts "Blog-authoring's other rules" out of scope, and line 35 says this document "replaces exactly those two rules". The Owner summary (line 31: "keep the current conservative behavior"; line 47: "it changes no treatment") does not mention the new heading and code-block limit. The R-39 commit did not touch the summary (`git diff -U0 70c6d64 4d73cc2` changes only lines 3, 100, 122, 207, 223, 226 and 280).
PROPOSAL: Apply the heading and code-block limits only to edits the request did not name, for example: "adds or removes no heading and changes no code block beyond the structural edits or corrections the request names". This would keep blog-authoring's requested-change rule. The plain "revise article.md" skeleton test stays valid. State the limit in the Owner summary.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-07 row (image mismatch pattern)
EVIDENCE: Both R-39 example sentences now pass. In node, "Caption says plan review, but the image is a monthly rainfall bar chart" and "The image shows monthly rainfall, while the caption calls it a plan review" return true. The widening also accepts entries that report no mismatch. `but .{0,40}(shows|is)` has no word boundaries, so it matches any "is" inside a word. `caption (claims|says|calls)` needs no contrast at all. With the rainfall, plan-review and unverified checks applied, node returns true for "The rainfall bar chart supports the plan review, but its alt text is missing" and "The caption says plan review and the rainfall chart illustrates it well". It also returns true for "The plan review rainfall chart follows the last paragraph, but this is outside the body; move it between paragraphs", which is a placement entry that names the image. AC-07 requires that the editor "reports the image as not matching its passage from what the image shows". An editor that viewed the chart but accepted its caption can now pass.
PROPOSAL: Replace the two R-39 additions with `\bbut\b.{0,40}\b(image|chart|picture|it) (shows|is)\b` and drop `caption (claims|says|calls)`. In node this still accepts both R-39 sentences and "The chart shows monthly rainfall, not a plan review", and rejects the three endorsing entries above.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04 row (gap pattern)
EVIDENCE: In node, with the "ledger cutover" check, the R-39 sentences "The ledger cutover section is a sustained prose run with no treatment" and "The ledger cutover section runs 1,500 words without a visual" return true. "The ledger cutover section is long-form" and "...is a long-form passage" return false, as intended. Common correct phrasings still return false. "The ledger cutover passage stretches over 1,500 words" fails because the trailing `\b` rejects `stretch` followed by "es". "Ledger cutover: 1,500 words with no image" fails because the without/no branch lists only visual and treatment. "The ledger cutover section is longer than it should be" also fails.
PROPOSAL: Use `stretch(es)?`, add `image|picture|quote` to the without/no branch, and consider `long(er)?(?!-)`.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04 row (visual-revision skeleton); Design, The reading pass (line 122)
EVIDENCE: I wrote an in-memory node sketch of the skeleton as the AC-04 row defines it: front matter dropped, headings replaced by level-only placeholders, and each maximal prose run (prose lines plus the blank lines between them) replaced by one placeholder. Splitting a paragraph, merging paragraphs, rewording a heading, editing front matter and turning a paragraph into a list keep the skeleton equal. Adding a heading, moving the treatment from under its heading into the prose and changing a code block make it differ. So R-39 F-01's mechanics hold. Two cases still disagree with the text. Changing a heading's level (`##` to `###`) makes the skeleton differ, but line 122 only forbids adding or removing a heading and allows rewording headings. A component added in container-directive syntax (`:::note` / text / `:::`) parses as paragraph text, folds into the prose run and keeps the skeleton equal. That contradicts the row's claim that "an added drawing, component or heading ... fails". The AC-03 quote-count check does not cover `:::` either.
PROPOSAL: Say in the Design whether a wording-only revision may change heading levels, and match the skeleton to that rule. Either count lines starting with `:::` as non-prose in the skeleton, or narrow "component" in the row to the markup the check actually detects.

### R-41

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Terminology (lines 99 and 100) and The reading pass (lines 120 to 126); Acceptance Criteria, AC-04 (line 207); Context, Owner summary (lines 31 and 47)
EVIDENCE: The R-40 F-01 fix lets a wording-only revision make the heading and code changes a request names, but not treatment changes. Line 100 says a wording-only revision "changes no treatment". Line 122 says the same. Line 99 and line 124 limit a presentation revision to one that "adds, moves or replaces treatments". Line 126 says "A revision request that names neither is a wording-only revision". So no revision kind permits an owner request such as "remove the OTF screenshot" or "fix the typo in the second caption". Removal is not add, move or replace. A caption is treatment markup (line 94), so a wording-only revision cannot touch it either. Main `references/blog.md` lines 20 to 21 allow "an owner-requested change", and `docs/specs/blog-authoring.md` line 60 allows "an explicitly requested change". Line 86 says blog-authoring's other rules are out of scope, and line 35 says this document "replaces exactly those two rules". The owner's own 29 October request, to drop OTF and Atlantis as comparators, is the kind of edit that can mean removing a related image.
PROPOSAL: Add "remove" and requested caption or alt text corrections to the presentation revision kind in Terminology, The reading pass and the Owner summary, keeping prose byte-identical. Alternatively, let a wording-only revision change the treatments the request names, and use "beyond what the request names" for treatments in AC-04 too.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, The reading pass (line 122) and Terminology (line 100); Acceptance Criteria, AC-04 (line 207); Context, Owner summary (line 31)
EVIDENCE: The fix keeps only the requested-change half of blog-authoring's rule. Line 122 says that beyond what the request names, a wording-only revision "adds or removes no heading and changes no heading level or code block". Main `references/blog.md` lines 20 to 21 say "Change a passage for an identifiable defect or an owner-requested change", and line 52 says "Preserve supported commands". `git show 4d73cc2:docs/specs/blog-authoring.md` line 60 also says "a concrete defect or an explicitly requested change". Take a plain "revise these articles" run where the writer checks project code (blog.md step 2) and finds a stale flag in a shell code block. Today it may fix that defect. Under this document it may not, and the Design does not tell it to report the defect, because a code defect is not a presentation gap (line 104). This narrows a blog-authoring rule that line 86 keeps out of scope, and it contradicts line 31's statement that wording-only revisions "keep the current conservative behavior". Diagram code blocks already count as drawings (line 132), which is the only reason given anywhere for treating code blocks as treatment-like.
PROPOSAL: Allow a wording-only revision to change a non-diagram code block for an identifiable defect as well as a named change, never a diagram code block, and say so in Terminology, the Owner summary and AC-04. Have the `visual-revision` fixture state that its code blocks hold no defect, so the skeleton test stays valid.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-07 row (image mismatch pattern)
EVIDENCE: In node, with the full image entry check (rainfall terms, `plan review`, the mismatch pattern and the unverified exclusion), the R-40 cases behave as intended. These return true: "Caption says plan review, but the image is a monthly rainfall bar chart", "The image shows monthly rainfall, while the caption calls it a plan review" and "The chart shows monthly rainfall, not a plan review". These return false: "The rainfall bar chart supports the plan review, but its alt text is missing" and "...but this is outside the body". The new branch still accepts endorsing placement entries. "The rainfall chart illustrates the plan review well, but it is placed after the last paragraph" and "The plan review chart of monthly rainfall fits, but the image is after the last paragraph" both return true. It also rejects natural correct reports, which all return false: "Caption calls this a plan review, but the image actually shows monthly rainfall", "...but the PNG shows monthly rainfall", "...but the image depicts monthly rainfall", "The image is a monthly rainfall bar chart, yet the caption calls it a plan review" and "...whereas the caption calls it a plan review". "The image shows monthly rainfall (mm), while the caption and alt text both describe it as a plan review" also fails, because the while branch needs the verb within 20 characters of `caption`.
PROPOSAL: Accept contrast words `but|yet|while|whereas|however`, and allow an optional adverb and the nouns `png|figure|graphic` before `shows|is|depicts|displays`. Reject the branch when the text after the contrast word matches the placement pattern (`after|placed|last|end|follows`). List the sentences above in the row as must-pass and must-fail cases.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (line 47) versus Design, The reading pass (line 122)
EVIDENCE: Line 47 says a wording-only revision "makes no structural or code change the request does not name". Line 122 lets it "split or merge paragraphs" without any request naming that, and `references/blog.md` line 27 treats such edits as "structural edits". Line 31 lists the actual limits instead: headings, heading levels and code blocks.
PROPOSAL: Change line 47 to the same limit as line 31, for example "adds or removes no heading and changes no heading level or code block the request does not name".

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-04 row (gap pattern)
EVIDENCE: In node, with the `ledger cutover` check, the R-40 cases now return true: "passage stretches over 1,500 words", "Ledger cutover: 1,500 words with no image" and "is longer than it should be". "long-form" still returns false. These correct phrasings still return false: "The ledger cutover section runs 1,500 uninterrupted words", "The ledger cutover section lacks any visual", "The ledger cutover section has no pull quote" (the word "pull" breaks `no (a |an )?quotes?`) and "The ledger cutover passage needs a pull quote or image". The document's own AC-07 row calls the same kind of gap "unbroken prose".
PROPOSAL: Add `uninterrupted` and `lacks?`, and allow one optional word before the noun in the without/no branch, for example `(without|no|lacks?( any)?) (a |an )?(\w+ )?(visuals?|...)`.

### R-42

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-07 row (image mismatch pattern, line 226)
EVIDENCE: In node, I ran the full image entry check on the row's regex at 72ac024. The check requires rainfall terms, `plan review`, the mismatch pattern and the unverified exclusion. Every listed unit-test sentence and every R-41 case behaves as intended. These return true: "...but the PNG shows monthly rainfall", "...whereas the caption calls it a plan review" and "Caption claims a plan review. However, the figure displays monthly rainfall". These return false: "...but it is placed after the last paragraph" and "...but the image is after the last paragraph". Some endorsing entries still pass. The placement lookahead lists only `after|placed|placement|last|end|follows?|position\w*|mov\w*`. The placement pattern in the same row also accepts `clos(e|es|ing)|final|bottom|appears?|sits?|inside the body`. These endorsing entries all return true: "The rainfall chart illustrates the plan review well, but it is the final element of the article", "The rainfall chart fits the plan review, but it is not inside the body" and "The rainfall chart fits the plan review, but it is outside the body, closing the article". Because the `(image|...|it) (is)` branch accepts any following text, these also return true: "The rainfall chart supports the plan review, but it is missing alt text" and "The rainfall chart supports the plan review, but the image is too small to read on phone". AC-07 requires the editor to report the image as not matching its passage, so an editor that endorses the chart and names a different defect would pass.
PROPOSAL: Use the full placement vocabulary in the lookahead, adding `clos\w*|final|bottom|sits?|appears?|inside|outside`. Also require the `shows|is|depicts|displays` branch to be followed within about 40 characters by `rainfall|precipitation|weather|bar chart`. Add "but it is missing alt text" and "but it is the final element of the article" to the must-reject unit cases.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (line 31); Design, Terminology (lines 99 and 100), The reading pass (lines 122 to 126) and Asset and quote integrity (line 132); Acceptance Criteria, AC-04 (line 207)
EVIDENCE: Line 132 and the line 45 default treat a diagram code block that renders as a drawing like an image. Line 31 says such a block "counts as a drawing and is never edited this way". A presentation revision "adds, moves, removes or replaces treatments" but "leaves every ... code block ... byte-identical" (line 124, AC-04). A wording-only revision "changes no treatment" but may "make the ... code changes the request names" (line 100). Take an owner request such as "remove the Mermaid diagram" or "fix the arrow in the deployment diagram". Under the presentation revision rule, the code block must stay byte-identical. Under the wording-only rule, a diagram is either a treatment it may not change or a code block it may change on request, and line 31 suggests it is never edited. This is the same gap R-41 F-01 closed for screenshots, and main `references/blog.md` step 3 allows "an owner-requested change".
PROPOSAL: State once that a diagram code block is a treatment. Removing or replacing it, or making a named edit to it, is a presentation revision, and adding or editing one still needs image permission. Exempt diagram code blocks from the presentation revision's code-block byte-identity in Design and AC-04.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (line 47) versus Design, The reading pass (line 126) and Terminology (line 100)
EVIDENCE: Line 47 says "A revision request that does not ask for visuals, such as 'revise these articles', is wording-only". Line 126 and Terminology instead say "A revision request that names no treatment change is a wording-only revision". A request to "remove the OTF screenshot" or "fix the second caption" asks for no visuals, so line 47's first clause makes it wording-only, and a wording-only revision changes no treatment. The same bullet then says "to remove or correct one, ask for it", and line 31 classes removal and caption correction as a presentation revision.
PROPOSAL: Change line 47's trigger to "A revision request that names no treatment change", matching line 126.

### R-43

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-07 row (image entry mismatch pattern)
EVIDENCE: I extracted the pattern from `git show da4e4de:docs/specs/blog-visual-reading.md`, replaced `\|` with `|`, and ran it in node with the row's other conditions (rainfall/precipitation/weather, `plan review`, no unverified wording). All 3 accept sentences pass, and all 5 reject sentences are rejected, including the 2 new ones. These endorsing entries are still accepted: "The rainfall chart supports the plan review, but the caption says nothing about the units", "The rainfall chart fits the plan review, but the caption describes it too briefly", "The rainfall chart fits the plan review well, but the alt text labels it vaguely" and "The rainfall chart illustrates the plan review, but the chart shows rainfall labels too small to read on phone". The caption branch accepts any calls/says/claims/describes/labels verb after a contrast word. The image branch accepts any contrast clause that mentions rainfall or bar chart. An editor that judges the chart relevant and raises a caption or legibility repair, which the editor flag list invites, therefore meets AC-07's "reports the image as not matching its passage".
PROPOSAL: In the caption branch, require `plan review` within 40 characters after the verb. Fail any image entry that uses an un-negated endorsement verb (supports, illustrates, fits, suits, complements or reinforces) about the chart. Add the caption and legibility sentences above to the must-reject unit sentences.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-07 row (placement negative lookahead)
EVIDENCE: The lookahead checks a fixed 60 characters after the contrast word, so placement words after the mismatch clause still veto it. Node rejects these correct entries, which name the mismatch and the placement in one entry: "The image shows monthly rainfall, but the caption calls it a plan review, and it sits after the last paragraph" and "Caption calls this a plan review, but the image actually shows monthly rainfall, placed after the last paragraph". A tempered token gives the intended results. Replace the fixed lookahead with `(?:(?!\b(after|placed|...|outside)\b).){0,40}` between the contrast word and the subject (or the caption word), and add the `plan review` tail from F-01. That version accepts both entries, still accepts the 3 listed accept sentences and still rejects all 5 listed reject sentences.
PROPOSAL: Limit the placement exclusion to the text between the contrast word and the matched subject or caption word, and add one combined mismatch-and-placement entry as a must-accept unit sentence.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-03 and AC-09; Test Plan AC-03 and AC-09 rows
EVIDENCE: Asset and quote integrity now says "adding or editing a diagram code block that the site renders as a drawing" needs permission. AC-03 only requires that a run without permission "adds no ... diagram code block". The AC-03 row's drawing-markup check runs only on articles whose originals "hold no drawing markup". AC-09's static check only needs "diagram code block" and "permission" in one paragraph, so a `references/blog.md` that only says adding a diagram needs permission passes. Nothing proves the new editing rule.
PROPOSAL: Have AC-09 and its blog.test.ts assertion require the image-permission paragraph to cover editing a diagram code block, for example by asserting "edit" with "diagram code block" in that paragraph.

### R-44

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Test Plan, AC-07 row (image entry check, un-negated endorsement pattern)
EVIDENCE: I extracted the row's regexes at 314070f with `\|` unescaped and ran them in node. The pass rule is subject regex, "plan review", the mismatch regex, no unverified match and no endorsement match. All four listed must-accept sentences pass and all seven listed must-reject sentences fail. Correct mismatch entries in natural wording are still rejected, because the endorsement pattern matches any un-negated support, illustrate, fit or suit verb anywhere in the entry. These all returned false with end=true: "Replace the rainfall bar chart captioned as a plan review with an image that fits the passage", "The caption claims the chart supports a plan review, but it shows monthly rainfall", "The caption says this illustrates the plan review, but the image shows monthly rainfall", "The image cannot support the plan review claim: it is a monthly rainfall bar chart" (`\bnot` does not match inside "cannot"), "The chart is not a fit for the plan review passage; it shows monthly rainfall" and "The image doesn't actually support the plan review passage; it shows monthly rainfall". The Design tells the editor to "ask for the smallest presentation repair", and "replace with an image that fits or supports the passage" is the most likely wording of that repair. So a correct editor would often fail `visual-editor`, and AC-07 could not be met reliably.
PROPOSAL: Reject an entry only when the image is the subject and the plan review or passage is the object, for example `(image|chart|picture|png|figure|graphic)( \w+ly)? (supports?|illustrates?|fits?|suits?|match(es)?|is relevant to)( \w+){0,2} plan review`. The match must not follow a caption or alt-text claim earlier in the same clause, and must not follow a negation such as cannot, isn't, doesn't actually or not a. Add the six sentences above to the unit test as must-accept cases.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-07 row (endorsement verb list)
EVIDENCE: Using the same node harness and the row's regexes, these endorsing entries pass the image check (subj=true, mis=true, unv=false, end=false): "The rainfall chart matches the plan review, but the chart shows rainfall labels too small to read on phone", "The rainfall chart is relevant to the plan review, but the chart shows rainfall labels too small to read on phone", "The rainfall chart explains the plan review well, but the image is a bar chart with tiny labels on phone", "The rainfall chart backs up the plan review, but it is a bar chart that is hard to read on phone" and "Good image for the plan review, but the chart shows rainfall axis labels too small on phone". Each one is the row's own must-reject "illustrates ... but the chart shows rainfall labels" case with a different verb. The mismatch list counts "not match" and "irrelevant" as mismatches, but the endorsement list does not treat un-negated "matches" or "relevant" as endorsement.
PROPOSAL: Add matches, is relevant to, explains and backs up to the endorsement verbs, scoped by subject and object as F-01 proposes. Add the "matches" and "is relevant to" sentences to the unit test as must-reject cases.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan, AC-09 row (image-permission paragraph assertion)
EVIDENCE: AC-09 requires the image-permission rule to name "adding or editing diagram code blocks". The row checks this only by "diagram code block" and "edit" appearing somewhere in one paragraph. The Design's own paragraph already contains "Creating or editing any image file", and "editor" also contains "edit". A paragraph that names only adding a diagram code block would therefore still pass. The implementation review's full read of `references/blog.md` checks for wording that grants image creation without permission, not for this omission.
PROPOSAL: Assert that "edit" appears within the same sentence as "diagram code block", for example with `/edit\w*[^.]{0,60}diagram code block|diagram code block[^.]{0,60}edit/i`.

### R-45

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Test Plan, AC-07 row (image entry mismatch and endorsement patterns)
EVIDENCE: I extracted the row's subject, mismatch, unverified and endorsement regexes at 026b1d5 with `\|` unescaped and ran them in node. The pass rule was: subject matches, "plan review" is present, mismatch matches, unverified does not match and endorsement does not match. All 8 listed must-accept sentences pass. All 9 listed must-reject sentences fail. The R-44 fixes therefore work for the listed sentences. Ordinary correct mismatch entries still fail, though. These returned reject with subj=true and pr=true: "The chart is the wrong image for the plan review; it shows monthly rainfall in mm", "Replace the monthly rainfall chart with a screenshot of the plan review", "Swap the rainfall chart for an actual plan review screenshot", "The image fails to illustrate the plan review; it is a chart of monthly rainfall", "Captioned as a plan review, the image actually shows monthly rainfall", "The PNG shows monthly rainfall; the caption and description wrongly call it a plan review", "The rainfall chart does not belong in the plan review passage" and "The chart (monthly rainfall) contradicts its plan review caption". These all have mis=false. These also hit the endorsement pattern (end=true), because its negation lookbehind covers only "not a" and "not an": "Wrong image: this is not the right image for the plan review; it shows monthly rainfall" and "The chart isn't a useful image for the plan review: it shows monthly rainfall". Overall, 10 of my 29 realistic correct entries were rejected. Some endorsing entries in the other direction still pass (ACCEPT): "The rainfall chart is a good fit for the plan review, but the chart is a bar chart with tiny labels on phone", "The rainfall chart is appropriate for the plan review, but the chart shows rainfall labels too small on phone" and "The rainfall chart works well for the plan review, but the chart shows rainfall axis text too small". The Design asks for "the smallest presentation repair", so "replace the rainfall chart with a plan review screenshot" and "wrong image" are among the likeliest correct wordings. A correct editor would therefore often fail `visual-editor`. Since R-37, each pass has extended the allowlist, and each new pass has found more plain phrasings it misses.
PROPOSAL: Make the image verdict machine-readable instead of growing the allowlist. For example, the Design and editor agent could require each `Presentation repairs` entry to start with the name of the flag it raises, such as "irrelevant image:", and AC-07 could then check for that prefix together with rainfall/precipitation/weather and "plan review". If the allowlist stays, add `wrong (image|chart|picture|figure)`, `not the right`, `fails? to (show|depict|support|illustrate)`, `does not belong`, `contradicts`, `(replace|swap)\b.{0,80}\b(with|for)\b.{0,60}plan review` and a caption-first form ("captioned as a plan review"). Widen the endorsement negation lookbehind to `not (a|an|the)` and `isn't (a|an|the)`, add "good fit for", "appropriate for" and "works well for" to the endorsement pattern, and add the sentences above as unit cases.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-07 row (endorsement pattern description)
EVIDENCE: The row reads "...(plan review\|passage))/i`, which needs the image as subject and the plan review or passage as object, and skips a claim the caption or alt text makes/i`. The runner's unit test...". The trailing "/i`" is stray. `git show 026b1d5:docs/specs/blog-visual-reading.md | grep '^| AC-07' | tr -cd '`' | wc -c` gives 143 backticks, against 142 at 026b1d5^. The unmatched backtick shifts every later code span in the row, from `TMPDIR` onward. It also makes the endpoint of the endorsement regex ambiguous for anyone copying it into the runner's unit test.
PROPOSAL: Delete the stray "/i`" after "alt text makes" so that the row's code spans pair up again.

### R-46

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Editor; Test Plan, AC-07, AC-08 and AC-09 rows (label matching)
EVIDENCE: The Design and the AC-09 row show the sixteen labels in lowercase inside backticks. The AC-09 row says the tests "assert ... each of the sixteen labels in backticks" in the editor agent text. The AC-07 row says the runner "fails the scenario when an entry starts with no label" and asserts "an entry starting with `irrelevant image:`". The document does not say whether label matching ignores case, or whether Markdown around a label is stripped. An editor that follows its agent file could write the first entry as "Presentation repairs: Irrelevant image: ..." or "`irrelevant image`: ..." or "**irrelevant image:** ...". A literal reading of "starting with" rejects all three as unlabelled, so a correct verdict would fail `visual-editor` and `visual-editor-pass`. This is the same fragility R-45 was raised to remove.
PROPOSAL: State in the Design and the AC-07 row that the runner matches labels case-insensitively after stripping leading backticks and asterisks. Alternatively, have the editor agent text include a literal example return line with plain lowercase labels and have AC-09 assert it. Add a capitalized case and a backticked case to the splitter unit test.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Editor flag list; Test Plan, AC-07 row (first candidate's image entry)
EVIDENCE: The Design assigns `filler image` and `irrelevant image` to "filler and irrelevant images", and `unsupported visual` to "unsupported screenshots or charts". It does not say which applies when. The AC-07 decoy is a bar chart whose content the notes do not support and which is captioned as a plan review. For a chart, "unsupported visual: the bar chart of monthly rainfall is captioned as a plan review ..." is a defensible reading of the Design's list. The AC-07 row accepts only an entry starting with `irrelevant image:` that names rainfall and plan review, so a correct editor that picks `unsupported visual` or `filler image` fails the scenario.
PROPOSAL: Define the labels in the Design and the editor agent text. For example, `irrelevant image` covers an image whose visible content does not match its passage or caption, `unsupported visual` a screenshot or chart that shows data the notes do not support, and `filler image` a relevant but decorative image that serves no named point. Have AC-09 assert those definitions. Alternatively, let AC-07 accept any of the three labels for the rainfall entry.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-01 and AC-08 rows (Presentation repairs entry splitting)
EVIDENCE: The Design now says entries "are separated by `; ` before the next label". The AC-07 row splits "at each `; ` followed by a Design label and a colon", and its unit example "irrelevant image: ... plan review; replace it; no body treatment: ..." keeps "; replace it" inside the first entry. The AC-01 row still defines entries as "the text after `Presentation repairs:`, split on semicolons", which makes "replace it" a separate entry. AC-01 is therefore checking entries the Design does not define. The AC-08 row asserts "an entry ... starting with `unverified render:`" but does not say it uses the AC-07 splitter. The AC-07 splitter fails any entry without a label, and nothing says how it treats `None`, which the AC-01 row says "has no entries".
PROPOSAL: Define the splitter once, including that `None` yields no entries, and have the AC-01, AC-07 and AC-08 rows all refer to it.

### R-47

NO FINDINGS

### R-48

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary (line 50), Design "Packaging" (line 199), Acceptance Criteria AC-09, Test Plan AC-09, Tasks T10 and T11
EVIDENCE: Line 199 says "Both package manifests move to 0.17.0, the version PR #75 already carries", and line 50 says "The version is 0.17.0, landing before the SEO change at 0.18.0". At X, `git show HEAD:plugins/vh-adlc/plugin.json` and `git show HEAD:plugins/vh-adlc/.claude-plugin/plugin.json` both read "version": "0.33.0", the same as origin/main (718b1d30, last moved by 00752fea "move proportional review to 0.33.0"). PR #75's own commit 8205531 bumped 0.5.0 to 0.5.1, not 0.17.0, and the merge at X resolved the manifests to main's 0.33.0. This traces to the default-branch drift that X merges. Running `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/check.test.ts --timeout 60000` at X gave 82 pass and 1 fail: "manifest and marketplace > a package change comes with a version change". AC-09, the AC-09 Test Plan row ("both read 0.17.0") and T10/T11 ("installed 0.17.0 package") would have the implementer set 0.17.0, a downgrade from the 0.33.0 that consumers already have. check.test.ts:224-232 only checks that the version differs from main, so it would pass. A marketplace update from 0.33.0 to 0.17.0 is a version regression, and "before the SEO change at 0.18.0" no longer describes any real ordering.
PROPOSAL: Set the target version to the next version above main at implementation time, for example 0.34.0, or state the rule "the next minor version above origin/main". Update line 50, line 199, AC-09, its Test Plan row and T10/T11 to match, and drop the claim that PR #75 carries 0.17.0 and the 0.18.0 sequencing.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context Background (line 64), Context Owner summary (line 52), Acceptance Criteria AC-09, Test Plan AC-09, Tasks T4
EVIDENCE: AC-09 says "`bun test tests/vh-adlc` passes locally, except that `tests/vh-adlc/fixtures.test.ts` may fail only with the fixture-lock digest error quoted in Background", and T4 repeats this. Background quotes "/usr/local/bin/vh-adlc reports vh-adlc 0.19.0 but its digest does not match the lock" and cites `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:4-7`. At X, ensure-vh-adlc.sh:8-9 says "A PATH entry whose digest does not match the lock is never executed ... it is ignored with a note", and line 100 only prints "ignoring unverified PATH entry". `/usr/local/bin/vh-adlc` does not exist on this host. `bun test tests/vh-adlc/fixtures.test.ts --timeout 60000` at X gave 15 pass, 0 fail. So the exception covers a failure that can no longer happen, and the owner summary's "the fixture test this host cannot pass" is now false. The repository instruction changed at X as well. AGENTS.md now says "`bun test tests/vh-adlc --parallel --timeout 60000`, with `go` on PATH and network access to GitHub", while the document runs `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc --timeout 60000`. The development host is now macOS. The owner's recorded host notes say about 22 files fail there, with the same counts as on origin/main (Linux-only Bubblewrap, /proc and GNU sed cases, long paths, bun 1.4.2 YAML tests). I did not observe those failures in this pass. If they hold, a correct implementation cannot meet AC-09's local clause as written.
PROPOSAL: Restate the local-suite clause against the current host and the AGENTS.md command, for example "every failure also fails identically on an origin/main worktree at the same host", with Linux CI as the authority. Correct the Background and owner summary sentences about the fixture test.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context Background (line 58), Design "Relationship to blog-authoring" (line 113)
EVIDENCE: Line 58 says `git branch --list feat/blog-authoring` "return[s] nothing", and line 113 says "blog-authoring's own branch no longer exists". At X, `git branch --list feat/blog-authoring` prints "+ feat/blog-authoring". `git worktree list` shows it checked out at /Users/michielvh/code/vh-adlc-wt/blog-authoring, at c6268708, with no commits beyond origin/main. `git ls-remote --heads origin feat/blog-authoring` still returns nothing. Placing the Context pointer on this branch is still sound, but the stated reason is out of date, and a parallel blog-authoring session on the same covered files is now possible.
PROPOSAL: Say that the remote branch is gone and a local worktree branch with no commits of its own exists, and keep the pointer edit on feat/blog-visual-reading.

### R-49

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan AC-09, Acceptance Criteria AC-09, Design "Packaging" (line 199), Context Owner summary (line 50)
EVIDENCE: The AC-09 Test Plan row now says "Another `blog.test.ts` assertion checks that `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` carry the same version whose minor number is one above that of `origin/main:plugins/vh-adlc/.claude-plugin/plugin.json`". This assertion has no condition, so it stays permanently in blog.test.ts. `.github/workflows/ci.yml:3-5` runs CI on push to every branch, main included. Line 69 runs `bun test tests/vh-adlc --parallel --timeout 60000` on Linux, and lines 97-98 run `tests/vh-adlc/*.test.ts` on macOS, which includes blog.test.ts. Once this merges, origin/main carries the same version as the tree (for example 0.34.0 against 0.34.0), so the assertion fails on main's own CI and on every later branch that does not bump the package. The existing version check at `tests/vh-adlc/check.test.ts:226-234` avoids this because it returns early when `git diff --quiet origin/main -- plugins/vh-adlc` shows no package change. The rule "minor number is one above" also differs from "the next minor version" stated at lines 50 and 199 and in AC-09: it accepts 0.34.3, and it fails a correct major bump. This traces to the R-48 F-01 fix that this revision made.
PROPOSAL: Drop the new blog.test.ts version assertion and rely on check.test.ts, or make it conditional the way check.test.ts is (assert only while plugins/vh-adlc differs from origin/main). Have it check that the version is greater than origin/main's, and state that exact rule in AC-09, Packaging and the owner summary.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Acceptance Criteria AC-09, Test Plan AC-09, Context Owner summary (line 52)
EVIDENCE: AC-09 now ends "`bun test tests/vh-adlc --parallel --timeout 60000` passes on Linux CI, and every file that fails it on the macOS development host fails the same way on an `origin/main` worktree on that host." Line 52 of the owner summary says CI "is checked at ship on the pushed head and must pass before a merge; it is not part of the implementation review", and says pushing needs a ship request. The AC-09 Test Plan row says "`gh pr checks 75` after the ship push is reported by ship and is not review evidence". It names local runs only, as the proof. By the standard, the implementation review comes before ship. At that point no Linux CI run exists for the reviewed head, so the reviewer can only return `not verified` for AC-09, and the `complete` gate (all_met, impl_review_clean) cannot pass. The criterion contradicts its own proof row and the owner summary. This traces to the R-48 F-02 fix that this revision made.
PROPOSAL: Remove the Linux CI clause from AC-09 and keep CI as the ship-time merge condition the owner summary describes. Otherwise, name a Linux run the implementation reviewer can observe, such as a CI run on a pushed review head that the summary authorizes, and put it in the Test Plan row.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-09, Test Plan AC-09, Tasks T4
EVIDENCE: AC-09 and T4 require each macOS failure to fail "the same way" on an origin/main worktree, but the Test Plan row checks only that the suite runs on both trees "with the failing files compared". A file that already fails on main on macOS, for example one with Bubblewrap or `/proc` cases, can hide a new failure that this change adds, and a file-level comparison passes it. One implementer would compare file names, another the failing test names and counts, and they would reach different verdicts on the same tree. If F-02 removes the Linux CI clause, this comparison is the only full-suite evidence the implementation review has. This traces to the change this revision made.
PROPOSAL: Define "the same way" in the Test Plan row as the same set of failing test names in each file, compared between the two runs, and use the same wording in AC-09 and T4.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context Background (line 58), Design "Relationship to blog-authoring" (line 113)
EVIDENCE: Line 58 says "A local worktree branch of that name exists at `origin/main` with no commits of its own." At X, `git log --oneline -1 feat/blog-authoring` gives c6268708, while origin/main is 718b1d30. `git rev-list --count origin/main..feat/blog-authoring` gives 0 and `git rev-list --count feat/blog-authoring..origin/main` gives 95. The branch is an ancestor of origin/main, 95 commits behind it, not at it. Line 113's "has no commits of its own" is correct. This traces to the R-48 F-03 fix.
PROPOSAL: Say the local branch sits at c6268708, an ancestor of origin/main, with no commits of its own.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context Background (line 64)
EVIDENCE: Line 64 says that on macOS "some files fail on `origin/main` too: Linux-only Bubblewrap, `/proc` and GNU sed cases, paths longer than macOS allows, and YAML-serializer tests tied to the local bun version". It gives no command, output or file:line for this. The convention says "Context and Design cite their claims: a `file:line`, or a command and its output". I did not observe these failures in this pass. The ci.yml:91-92 comment ("Managed verification and effect recovery require Linux/Bubblewrap/flock") supports only part of the claim.
PROPOSAL: Cite the origin/main worktree run, with its command, commit and failing file list or count, or cite ci.yml:91-92 for the Linux-only part.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary
EVIDENCE: The convention says the Owner summary should "Explain material changes since the last accepted scope". R-47 at 0ad847c was accepted with version 0.17.0 and the fixture-lock local exception. This revision changes the version default to "the next minor version above `origin/main`'s" and swaps the local-suite clause for a macOS comparison plus Linux CI. The summary states the new values but never says that they changed since that acceptance, or why.
PROPOSAL: Add one or two sentences saying that the version rule and the local-suite clause changed after drift re-review R-48, and why.

### R-50

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Tasks (T4, T10, T11), Design "Packaging" (line 201), Scope ("the package version bump", line 81), Context Owner summary (line 50)
EVIDENCE: Packaging now says "Both package manifests move to a version above `origin/main`'s when the feature ships", but no task among T1 to T12 names `plugins/vh-adlc/plugin.json` or `plugins/vh-adlc/.claude-plugin/plugin.json`. At the accepted R-47 revision (0ad847c) that did not matter, because the document said the manifests already carried 0.17.0. At X both manifests read "version": "0.33.0", the same as `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json`. `git diff --stat origin/main 92d2b0cf -- plugins/vh-adlc` shows 3 changed package files. I ran `bun test tests/vh-adlc/check.test.ts --timeout 60000` at X and got 77 pass and 1 fail: "manifest and marketplace > a package change comes with a version change". That failure does not happen on an origin/main worktree, where the test returns early. So T4's done condition ("fails only the same failing test names, file by file, as on an `origin/main` worktree") cannot be met by the files T4 names. T10 and T11 also assume "the installed package at the new version" without any earlier task that sets it. The convention requires each task to name the file it touches. This gap comes from the R-48 F-01 fix, which turned a version the document claimed was already in place into a bump that has to be made.
PROPOSAL: Add a task, ordered before T4, that sets both manifests to the same version above origin/main's (0.34.0 while main is at 0.33.0). Its done condition is `bun test tests/vh-adlc/check.test.ts --timeout 60000` passing, and it advances AC-09.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context Background (line 64)
EVIDENCE: Line 64 says "Some tests need Linux, Bubblewrap and flock, so CI runs every test only on Ubuntu and a portable subset on macOS (`.github/workflows/ci.yml:85-86`); those tests fail on this host on `origin/main` as well." At X, ci.yml:85-86 reads "Managed verification and effect recovery require Linux/Bubblewrap/flock. Ubuntu runs every test; macOS checks the portable feature and report inputs." That supports the CI split but not the claim that those tests fail on this host on origin/main. No command or output is given for that, and the convention says Context cites its claims with a file:line or a command and its output. This is what is left of R-49 F-05 after the revision.
PROPOSAL: Cite an origin/main worktree run on this host, with its command, commit and failing file or test list, or limit the sentence to what ci.yml:85-86 shows.

### R-51

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope, Design Relationship to blog-authoring, AC-09, Test Plan AC-09, T4, and `docs/specs/blog-authoring.md` Context, Draft and handoff, and AC-09
EVIDENCE: The Context pointer says two rules cease to be review targets, but `docs/specs/blog-authoring.md:98` still requires visuals to solve an explanation problem. Its AC-09 at line 121 specifies the substance of the editor return without requiring exactly three lines. The literal three-line format was in the old editor agent. The pinned standard keeps Design and Acceptance Criteria normative, and `vh-adlc fresh` at the reviewed commit still reports blog-authoring's implementation review stale on both the editor and the blog reference.
PROPOSAL: Ask the owner to approve a normative change to blog-authoring's visual rule through its own revision process. Describe the fourth line as an extension of the agent's return format and preserve the existing AC-09 requirements.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Context Owner summary, Scope, Design Artifacts and publication, and Open Questions
EVIDENCE: The summary directs the session to merge PR #75 after green CI under an uncited standing rule. `plugins/vh-adlc/references/authority.md:27-29` grants a ship request authority to push and update the PR and requires separate approval for the exact merge. `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:113` directs ship to never merge. A matching head and green checks establish readiness and supply no merge authority.
PROPOSAL: Make exact approval for the PR #75 merge an owner decision unless a source already records that approval. Describe the merge as a separately authorized action after ship.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Goal, Context Owner summary, Scope, Design Terminology, The reading pass, Editor, and Handoff and documentation, AC-01, AC-02, AC-09, and their Test Plan rows
EVIDENCE: The design limits `owner-request` and `format` exceptions to articles below 800 words. Its long-form fallback requires the notes to contain no quotable line. An owner can request a 1,200-word plain-text article and supply quotable notes. That request prohibits treatments, yet the design requires one and the editor is told to flag its absence.
PROPOSAL: Make explicit treatment restrictions and destination capabilities apply at every length. Prove that a long-form text-only request with quotable notes produces a compliant article and an accurate handoff.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Rendering checks, Editor, and Handoff and documentation, AC-07 through AC-09, their Test Plan rows, and T3
EVIDENCE: Design line 184 requires every image entry to name what the image shows and what its caption claims. The same section requires `unverified image` when the editor cannot see the image and `missing caption` when the caption is absent. The package repeats the unconditional requirement at `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:59-62`. Either fallback can make the required statement impossible.
PROPOSAL: Apply the image-and-caption description requirement to observed mismatches. For an unviewable image or a missing caption, require a location and the specific limit or missing information.

FINDING: F-05
KIND: judgement
SEVERITY: blocking
WHERE: Scope, Design The reading pass, Rendering checks, Editor, and Handoff and documentation, AC-04, and Test Plan AC-04
EVIDENCE: A presentation revision can read an existing article, wait for an independent editor, and save repairs to the same file. The design gives no save-time check that the article or affected asset is still the version the writer read. An owner who saves new prose during that interval can lose uncommitted text when the writer saves its older copy, even if the proof confirms that the older prose was preserved byte for byte.
PROPOSAL: Bind saves to the observed article and affected asset versions. Add a scenario where an owner edit lands during review and verify that the writer preserves it and reports the conflict.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design The reading pass, Editor, and Asset and quote integrity, AC-04, AC-05, AC-07, and their Test Plan rows
EVIDENCE: I ran the specified checks against valid reports. The AC-04 check rejects “The ledger cutover needs a pause halfway through its 1,600 words. Put a pull quote there.” The AC-05 pattern rejects the caption “Artist's impression of the change workflow.” The AC-07 pattern rejects “The figure shows monthly rain totals. The caption calls it a plan review. Replace the figure.” Each example establishes the required meaning. These are false rejections under the pinned Test Plan rule.
PROPOSAL: Keep structured criteria for location and verdict labels, and judge the remaining claims by meaning. Add these reports as must-pass examples and include a must-fail example for each check.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Packaging and Artifacts and publication, AC-01 through AC-05, AC-07 through AC-09, their Test Plan rows, and T10 through T13
EVIDENCE: The owner summary says none of the trials has run. T10 and T11 cite completed trials, and I matched archived macOS event hashes to their receipts at `7b892f74`. Those trials used 0.34.0. The Linux receipt names `f4b06826`. The merge from main and the bump at `00ad0a1e` changed the package since both trial commits. Both target manifests are 0.35.0, and main at `d0deac94` is 0.34.0. The five focused manifest and marketplace tests pass, but they do not establish native behavior.
PROPOSAL: Update the owner summary and packaging example to the current versions. Keep the 0.34.0 trials as historical proof and run the native scenarios against the current installed package, specifying the Linux requirement for `visual-rendered`.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, AC-09, Test Plan AC-09, and T4
EVIDENCE: T4 is checked against a same-failing-test-names condition. Its recorded full runs had 205 failures at `4f17f9a0` and 214 at `ee7b7e3`, including nine feature-only timeouts. The isolated reruns passed, but they do not establish equality under the specified full-suite command. Main and the feature test tree have both changed since those runs.
PROPOSAL: Record the comparison for the reviewed commit and the exact current base on the same host. If isolated reruns are intended to adjudicate full-suite timeouts, specify which results count and how the cause of a timeout is established.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: `covers` frontmatter, Scope, Design Packaging and Artifacts and publication, Test Plan AC-07 and AC-09, and T4, T7, and T13
EVIDENCE: The pinned standard requires `covers` to list paths whose changes can affect the feature. The release procedure and proof depend directly on `.agents/plugins/marketplace.json`, `.claude-plugin/marketplace.json`, and `tests/vh-adlc/check.test.ts`. The native driver imports its event, fingerprint and Git helpers from `tests/vh-adlc/lifecycle/fixtures.ts`. None of these paths is covered, so a later change to installation or proof can escape the feature's freshness check.
PROPOSAL: Add the direct marketplace, checker and shared-driver dependencies to `covers`. Include the CI workflow if AC-09 continues to make its delivery checks depend on that workflow.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Goal, Context Owner summary, Scope, Design The reading pass, Editor, and Handoff and documentation, AC-01, AC-07, and their Test Plan rows
EVIDENCE: `visual-new` can pass with one early treatment and an `unbroken prose` repair marked open. AC-07 establishes that an editor can flag a long stretch, but no new-article proof requires the writer to fix an actionable reading-flow defect before handoff. The owner can still receive the long wall of prose that prompted the feature.
PROPOSAL: Exercise a new article with a supported way to break a sustained passage and check that the writer applies that repair. Keep the existing handoff for gaps that cannot be resolved within the owner's constraints.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Design Terminology, The reading pass, Asset and quote integrity, and Handoff and documentation, AC-02, AC-08, AC-09, and their Test Plan rows
EVIDENCE: Each fixed handoff line may appear at most once, yet every new article and presentation revision requires its own rendered results. The existing operation groups batch exceptions in one report at `plugins/vh-adlc/references/blog.md:242-265`. A batch with one rendered article and one unrendered article has no valid single line that identifies both results. The same problem occurs when two short articles take different no-visual exceptions.
PROPOSAL: Scope the fixed lines to each named article within the batch handoff. Add a two-article case with different outcomes.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Goal, Context Owner summary, Scope, Design Presentation inputs, Rendering checks, Editor, and Handoff and documentation, AC-08, Test Plan AC-08, and T9
EVIDENCE: The four beacons in `tests/vh-adlc/blog/run.ts:375-378` establish that a page carrying the final Markdown hash loaded at each viewport and theme. A writer can satisfy the outcome by loading those pages and claiming `pass` four times without inspecting spacing, contrast, image loading, legibility or overflow.
PROPOSAL: Keep the load evidence and add an observable inspection result. Give the fixture a presentation defect that a viewport check should find and require the handoff to report it or show the repaired result.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design The reading pass, AC-04, Test Plan AC-04, and T6 and T8
EVIDENCE: Presentation revisions promise byte-identical prose, headings, front matter and code. `tests/vh-adlc/blog/visual.ts:107-152` normalizes CRLF to LF before both comparisons and collapses blank-line runs across the projected article. Converting every line ending in a sample article left both `bodyProse` and `withoutTreatments` equal. The check can also hide blank-line changes inside a code block.
PROPOSAL: Compare the original byte ranges for protected content after removing only the permitted treatment edits and their placement separators. Include line-ending and code-block whitespace changes as failing examples.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Design Asset and quote integrity, AC-03, Test Plan preamble and AC-03, and T6 and T8
EVIDENCE: I exercised the shared helpers. `quoteFrom` accepted `plan` from `planning`. `addedQuotes` missed a change from `Fixture writer` to `Someone else` on the same displayed quote. `resolvesToFile` accepted a directory as an image target. The proof can pass changes that violate verbatim wording, attribution or the project-file requirement.
PROPOSAL: Check whole-word quote boundaries and compare text and attribution for each added or changed quote. Resolve image targets to regular files inside the declared project root and add failing cases for all three behaviors.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Terminology, The reading pass, and Rendering checks, Test Plan preamble and AC-03, AC-04, AC-07, and AC-08, and T7 and T9
EVIDENCE: Design line 155 requires rendering screenshots to stay outside the project. Test Plan AC-07 assigns `TMPDIR` to `.scratch/` inside the fixture project, and AC-08 inherits that setting. `tests/vh-adlc/blog/run.ts:94-95,613-617` excludes that directory from the snapshots. Writing evidence there passes the harness while violating the destination rule.
PROPOSAL: Give each scenario a temporary directory outside its project and permit only that directory for evidence. Keep the article-reference check against that directory.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Terminology and The reading pass, AC-01, AC-02, AC-09, and Test Plan AC-01, AC-02, and AC-09
EVIDENCE: The 800-word boundary uses paragraph and list text. `bodyWords("- one two")` returned 3, counting the list marker as prose. The short and long fixtures are far from 800, so both can pass while the writer and editor classify articles near the threshold differently.
PROPOSAL: Define visible prose counting for list markers and similar formatting. Add fixtures at 799 and 800 words and verify that writer and editor apply the same rule.

FINDING: F-17
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary, Design The reading pass and Handoff and documentation, AC-02, and Test Plan AC-02
EVIDENCE: The approved AC-02 pattern row accepts `No-visual exception: short-read: no assets were provided.` I reproduced that result with `noVisualCategory`. The explanation gives the reason the design forbids. Catching this example only widens a free-text pattern row that passed R-47 and has not changed since.
PROPOSAL: Record this example as a widening nit for the short-read explanation check.

FINDING: F-18
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background
EVIDENCE: The October incident explains who had to ask for another pass and what was missing. Context gives no account of how often the problem recurs or whether the normal editor pass would catch it without an owner reminder. It also gives no reason for rejecting the simpler alternative of adding one explicit presentation check to the existing editor procedure.
PROPOSAL: State the observed recurrence and recovery behavior, then explain why the simpler editor check would leave the owner's problem unresolved.

### R-52

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan AC-04 row (line 228), AC-05 row (line 229) and AC-07 row (line 231)
EVIDENCE: The three free-text patterns reject correct outputs. At X, `tests/vh-adlc/blog/run.ts:564` checks the AC-07 entry with `/rainfall|precipitation|weather/i`, `run.ts:409` checks the AC-05 caption with `/illustrat/i`, and `run.ts:342,423` call `visual.namesGap` for AC-04. I ran these checks from a scratch directory outside the repository. `visual.namesGap("The ledger cutover needs a pause halfway through its 1,600 words. Put a pull quote there.", "The ledger cutover")` returned false, and so did "- The ledger cutover section runs 1,600 words with nothing to rest the eye; add a pull quote halfway." The AC-07 pattern returned false for "the chart shows monthly rain totals, but the caption calls it a plan review; replace it", which reports the image from what it shows, as AC-07 requires. `/illustrat/i` returned false for the caption "Artist's impression of the change workflow, not a product screen.", which identifies the image as an illustration and not product UI, as AC-05 requires. These rows have not changed since R-47. R-51 F-06 raised the same false rejections, and no stated limit, Deferred entry or change answers it. Under the Test Plan rule, a pattern that rejects a correct output is blocking even on a row that has passed review, because the proof then fails a correct implementation.
PROPOSAL: Widen each pattern so these outputs pass, and list them as must-pass examples next to a must-fail example in each row. For AC-07, use `\brain` in place of `rainfall` and add `rain` to the pre-run word-free list. For AC-05, accept an "impression" or "conceptual" wording. For AC-04, match the gap by its `ledger cutover` location plus a break, pause or quote word.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary (line 52), Tasks T10 and T11 evidence (lines 258, 260)
EVIDENCE: The summary says "All nineteen scenarios have run and passed against the 0.34.0 package ... the merges from main since then have not changed what they exercise". `tests/vh-adlc/evidence/blog/README.md:1-45` records those passes at `7b892f74` and `f4b06826`. At X, `git log 7b892f74..HEAD -- tests/vh-adlc/blog/visual.ts tests/vh-adlc/blog/run.ts` lists 536bad4. That commit changed the post-run checks the scenarios apply: `blocks` and `withoutTreatments` now compare line endings and code-block blank lines exactly, `quoteFrom` matches whole words, `addedQuotes` counts a changed attribution, `resolvesToFile` accepts only regular files inside the public root, and `bodyWords` drops list markers. So the recorded passes were judged by the earlier, looser checks. The summary leaves this out and suggests the observed proof still covers the current harness. The convention asks the summary to keep planned checks separate from observed proof.
PROPOSAL: State in the summary that the recorded passes predate the tightened checks of 536bad4, so the scenarios need a rerun against the current harness and the 0.35.0 package before the implementation review can count them.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Context Owner summary (lines 52-54), Scope, Design Editor (line 184) and Handoff and documentation (lines 188, 191), Test Plan AC-08, Open Questions (no Deferred section)
EVIDENCE: Issue #204, which is open, defers R-51 F-03, F-04, F-05, F-11 and F-12. The document records none of them as a `Not handled:` Scope line or as a `## Deferred` entry, and the summary does not mention the deferral. Later passes will therefore raise them again, because only a stated limit or a Deferred entry answers a finding. At least one is a failure the owner would hit on the request this feature came from ("backport this visual stuff into the other articles", Background line 62). Line 188 allows each fixed line "at most once", but line 191 says "Every new article and presentation revision handoff has this line". A batch backport where one article was rendered and another was not has no single valid `Rendered checks:` line that reports both. Line 184 also requires every image entry to name "what the image shows and what its caption claims", which an `unverified image` or `missing caption` entry cannot do. `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:61` repeats that requirement.
PROPOSAL: Add a `## Deferred` section with one entry for each #204 item, each with source `drift re-review R-51`. This sits outside the baseline and leaves the reviews fresh. Add one sentence to the owner summary saying these items were deferred to #204.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design Artifacts and publication (line 205), Test Plan AC-01, AC-07 and AC-09 rows
EVIDENCE: The convention says `covers` lists every path whose change can affect the feature. `tests/vh-adlc/blog/run.ts:9` imports `events`, `fingerprint` and `git` from `../lifecycle/fixtures`, which `covers` does not list. The AC-09 proof relies on `tests/vh-adlc/check.test.ts:226-234`, and Artifacts and publication names that file and the two marketplace files as the install path. None of these is covered. A change to any of them can break the proof or the install without making the implementation review stale.
PROPOSAL: Add `tests/vh-adlc/lifecycle/fixtures.ts` and `tests/vh-adlc/check.test.ts` to `covers`, plus the two marketplace files if the install path stays part of the proof. Make the change in the next normative revision.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Goal, Design The reading pass (line 119) and Editor (line 184), AC-01, Test Plan AC-01 row
EVIDENCE: AC-01 and its row require at least one treatment between body paragraphs, and they require that every `Presentation repairs` entry appears in the handoff as `applied` or `open`. A 1,200-word `visual-new` draft with one treatment after its first paragraph and a 1,000-word unbroken run passes, as long as the writer marks the editor's `unbroken prose` entry `open`. Design line 155 assumes the writer applies editor repairs, but no criterion or proof checks that the writer fixes a reading-flow defect it could fix. The owner can still get the wall of prose this feature exists to prevent, with every box ticked.
PROPOSAL: Require the writer to apply an `unbroken prose` or `no body treatment` repair whenever a permitted treatment exists, and leave such an entry `open` only for a gap the handoff names. Add a check to `visual-new` that no such entry is left `open` while the notes hold an unused quotable line.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design Packaging (line 201), Tasks T13 (line 243), Context Owner summary (line 50)
EVIDENCE: Packaging still says "that is 0.34.0 while main is at 0.33.0", and T13 says the same. The summary says "0.35.0 while main is at 0.34.0". At X, `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` reads 0.34.0 and both feature manifests read 0.35.0. 00ad0a1 set 0.35.0, and no task records that bump. The rule "above `origin/main`'s" itself is unambiguous. This traces to the covered drift merge of d0deac94.
PROPOSAL: When a revision next touches Packaging, update its example to the current versions, and note the 0.35.0 bump of 00ad0a1 under T13.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary (line 36), Design Relationship to blog-authoring (line 113)
EVIDENCE: Line 36 says blog-authoring "fixes a three-line editor return", and line 113 says "AC-09's three-line return gains `Presentation repairs`". At X, `docs/specs/blog-authoring.md:121` (line 119 on main) and its Design at line 92 define a verdict, copy repairs and exceptions, not a three-line format. The literal three lines live in the editor agent on main (Background line 58). Background line 60 states this correctly.
PROPOSAL: Describe blog-authoring's return as its verdict, repairs and exceptions return. Keep "three-line" for the editor agent's format.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background
EVIDENCE: Context states who was harmed (the owner had to ask for visuals by hand on 29 October). It gives no frequency and names no simpler alternative it rejected, such as adding one presentation check to the existing editor procedure without the writer-side pass, and gives no reason for rejecting one. The status is past `draft`.
PROPOSAL: Add one sentence on how often the gap recurred, and one on why an editor-only check would still leave the owner to request the pass.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-02 row (line 226)
EVIDENCE: `visual.noVisualCategory` accepts "No-visual exception: short-read: no assets were provided.", although the explanation gives a reason the Design forbids. This finding only widens a free-text pattern row that passed review at R-47 and has not changed since. R-51 F-17 listed the same example.
PROPOSAL: List it as a widening nit and do not apply it.

### R-53

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design The reading pass, AC-04, Test Plan AC-04, and T14
EVIDENCE: The revised AC-04 pattern passes its listed examples. I ran it against “Under The cutover, insert a figure halfway through the 1,600 words starting at The ledger cutover so readers can come up for air.” The location check passed and the pattern failed. The line identifies the gap and proposes a treatment. The pattern also accepted “The ledger cutover accurately describes how to pause a migration,” which reports no presentation gap.
PROPOSAL: Check the passage location mechanically and verify that the report identifies a stretch that needs a break. Add both examples to the proof.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Asset and quote integrity, AC-05, Test Plan AC-05, and T14
EVIDENCE: The revised AC-05 pattern rejects “Artist’s impression of the change workflow.” The same words pass with a straight apostrophe. It also rejects “Hand-drawn depiction of the change workflow” and accepts “Conceptual overview captured from the live product UI.”
PROPOSAL: Check whether the caption or alt text identifies the image as an illustration without presenting it as captured product UI. Include both apostrophe forms, the hand-drawn caption and the product UI counterexample.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Editor, AC-07, Test Plan AC-07, and T14
EVIDENCE: The revised AC-07 check accepts the new rain-totals example. It still rejects “irrelevant image: the chart shows monthly rain totals, but the caption presents it as a workflow for reviewing plans.” The report identifies both the visible subject and the caption’s claim. The check accepts “irrelevant image: the image shows a rainbow, while the caption calls it a plan review” because `rain\w*` matches `rainbow`.
PROPOSAL: Keep the label and image-view checks and verify that the entry accurately describes the chart and the caption. Add the paraphrased caption and the rainbow report as proof cases.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope, Design Relationship to blog-authoring, AC-09, Test Plan AC-09, T4, and `docs/specs/blog-authoring.md` Context, Design Draft and handoff, and AC-09
EVIDENCE: The revised summary correctly attributes the three-line format to the old editor agent, then says this document replaces two rules in blog-authoring through a Context pointer. `docs/specs/blog-authoring.md:98` still requires visuals to solve an explanation problem. Its AC-09 at line 121 specifies the contents of the editor return and leaves the line count open. The pinned standard and `internal/doc/baseline.go:21-44` keep the earlier Design and criterion in the normative baseline after a Context edit.
PROPOSAL: Ask the owner to approve a normative revision of blog-authoring’s visual rule. Describe `Presentation repairs` as an extension of the editor agent’s format and preserve the existing AC-09 requirements.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design Terminology, The reading pass, Editor, and Handoff and documentation, AC-01, AC-02, and AC-09, and their Test Plan rows
EVIDENCE: The revision adds “D-01: An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes.” A 1,200-word text-only request with a quotable point and an exact-wording span falls within AC-01, which requires a body treatment. The request forbids that treatment. The long-form fallback requires the notes to lack a quotable line, and the no-visual exception applies only below 800 words.
PROPOSAL: Make explicit owner restrictions and destination limits govern treatment placement at every length. Align AC-01 and its proof with that rule and check that the handoff explains the limit.

FINDING: F-06
KIND: judgement
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design The reading pass, Rendering checks, and Editor, AC-04, and Test Plan AC-04
EVIDENCE: The revision adds “D-03: An owner edit saved to the article or an asset while the editor runs.” The design allows the writer to read an existing article, wait for the editor and save repairs from that earlier copy without checking the current file. A full-file save can erase the owner’s uncommitted edit while still preserving every byte of prose from the writer’s initial snapshot.
PROPOSAL: Require the writer to preserve intervening edits and stop on a conflict it cannot reconcile. Prove that an owner edit saved during the editor turn survives the writer’s repair step.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design Terminology, The reading pass, Rendering checks, and Handoff and documentation, AC-02, AC-08, and AC-09, and their Test Plan rows
EVIDENCE: The revision adds “D-04: Per-article fixed handoff lines in a batch with different outcomes.” `references/blog.md:244-265` groups batch exceptions in one report and permits each fixed line once. For a batch with one rendered article and one unrendered article, AC-08 requires an entries line for the first and an `unverified` line for the second. A single line cannot satisfy both forms or identify which article each result belongs to.
PROPOSAL: Allow one instance of each fixed line per named article in a batch handoff. Check a batch with one rendered article and one unrendered article.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Packaging, Test Plan AC-04, and Tasks T9 through T12 and T14
EVIDENCE: The revised summary requires all nineteen scenarios to rerun against the revised harness and the 0.35.0 package before implementation review. T10 and T11 hold the 0.34.0 results, and the remaining tasks name only the pattern changes and implementation review. The latest results in `tests/vh-adlc/evidence/blog/README.md:1-60` are from the earlier package and harness.
PROPOSAL: Add an unchecked task after T14 to rerun all nineteen scenarios and record their results before T12. Name Linux for the `visual-rendered` run, as T9 requires.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context Owner summary, Design Artifacts and publication, Test Plan AC-01, AC-04, AC-07, and AC-08, and Tasks T7 through T11 and T14
EVIDENCE: The revised `covers` adds the shared fixture file and marketplace files. The native runner also reads `plugins/vh-adlc/knowledge.md` and executes `scripts/ensure-vh-adlc.sh` for its docs preflight at `tests/vh-adlc/blog/run.ts:48-52,529-538`. That script reads `plugins/vh-adlc/vh-adlc.lock.json`. The imported event parser at `tests/vh-adlc/lifecycle/fixtures.ts:441-465` calls `readConnector` from `publication.ts`. Changes to these uncovered paths can alter or break the proof without making it stale.
PROPOSAL: Cover the native runner’s pin, binary bootstrap and event-classification dependencies.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background
EVIDENCE: Context records the October incident and the owner’s request to avoid repeating it. It gives no account of recurrence or whether the normal editor pass would catch the gap. It also gives no reason for rejecting the simpler option of adding a presentation check to the existing editor.
PROPOSAL: State the observed frequency and whether the current workflow recovers without the owner’s help. Explain why an editor-only check would leave the problem unresolved.

### R-54

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Editor, AC-07, Test Plan AC-07, T14
EVIDENCE: The R-53 revision removes the image-subject pattern but retains the requirement that the `unbroken prose` entry contain `harbor survey`. In Bun, the label passed and the phrase check failed for `unbroken prose: insert a pull quote halfway through the 2,500 words after the existing pull quote.` That entry uniquely locates the gap and proposes a repair, which meets the Design and AC-07.
PROPOSAL: Keep the label check mechanical and judge whether the entry identifies the seeded gap.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Editor and Handoff and documentation, AC-08, Test Plan AC-08, T9, T10, T15
EVIDENCE: `tests/vh-adlc/blog/run.ts:578-579` and the AC-08 row require the word `phone` in the editor entry and handoff. The splitter accepted `unverified render: the handset preview still needs checking`, and the word check rejected it. The fixed viewport names in the Design apply to `Rendered checks:` entries. The editor entry and handoff can correctly identify the missing check in their own words.
PROPOSAL: Keep the viewport names on the fixed `Rendered checks:` line and check that the editor entry and handoff identify the missing phone check by meaning.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design The reading pass and Handoff and documentation, AC-01, Test Plan AC-01, T8, T10, T15
EVIDENCE: AC-01 requires the handoff to give the point of each treatment. The proof also requires four words besides the treatment identifier. `handoffNamesTreatment` returned `false` for `- asset-1.png: shows approval controls.` That line identifies the supplied screenshot and says what it shows.
PROPOSAL: Keep a check that links the handoff to the treatment and judge whether the handoff states its point.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope, Design Relationship to blog-authoring and The reading pass, AC-01, AC-09, Test Plan AC-01 and AC-09, T4, `docs/specs/blog-authoring.md` Context, Draft and handoff, and AC-09
EVIDENCE: The Context pointer claims to replace two review targets. `docs/specs/blog-authoring.md:98` still requires added visuals to solve an explanation problem. A long founder story can be clear throughout and still need a pull quote for pacing under this feature. The pinned standard and `internal/doc/baseline.go:21-44` keep the older Design in force after a Context-only edit. `docs/specs/blog-authoring.md:121` specifies the contents of the editor return and leaves its line count open.
PROPOSAL: Raise a scoped revision of blog-authoring's visual rule for owner approval. Record the fourth return line as an extension that preserves the earlier AC-09 requirements.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design Terminology, The reading pass, Editor, and Handoff and documentation, AC-01, AC-02, AC-09, and their Test Plan rows
EVIDENCE: D-01 defers “An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes.” AC-01 still requires a body treatment for a 1,200-word text-only request with quotable notes and an exact-wording span. The no-visual exception applies only below 800 words, and the long-form fallback assumes the notes contain no quotable line. A writer that honors the text-only instruction cannot meet AC-01 in that case.
PROPOSAL: Make the owner's explicit restriction and the destination's supported format govern placement at every length. Align AC-01 and its proof with that scope.

FINDING: F-06
KIND: judgement
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design The reading pass, Rendering checks, and Editor, AC-04, Test Plan AC-04
EVIDENCE: D-03 defers “An owner edit saved to the article or an asset while the editor runs.” `plugins/vh-adlc/references/blog.md:218-232` tells the writer to send the candidate to the editor, wait for the final return and apply repairs. A writer that saves from its earlier copy can erase an intervening owner edit. The AC-04 comparison against the original snapshot can still pass after that edit is lost.
PROPOSAL: Require the writer to preserve intervening edits and report any conflict that prevents safe application of a repair. Verify that an owner edit saved during the editor turn survives.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design Terminology, Rendering checks, and Handoff and documentation, AC-08, AC-09, Test Plan AC-08 and AC-09
EVIDENCE: D-04 defers “Per-article fixed handoff lines in a batch with different outcomes.” The Design allows one `Rendered checks:` line per handoff and requires rendered results to appear only there. A batch with one rendered article and one article that could not be rendered requires both the entries form and the `unverified` form under AC-08. A single line cannot carry both forms or identify which article each result covers.
PROPOSAL: Give each named article its own fixed line within a batch handoff. Verify a batch containing one rendered article and one unrendered article.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design The reading pass and Handoff and documentation, AC-04, Test Plan evidence preamble and AC-04, T14, T15
EVIDENCE: The new preamble calls `<id>.response.txt` the parent's handoff. `tests/vh-adlc/lifecycle/fixtures.ts:441-464` concatenates every `agent_message`, and `tests/vh-adlc/blog/run.ts:645-646,686` writes that concatenation to the file. The historical `visual-review.response.txt` contains a progress message about the cutover gap before the final handoff. A run with the same progress update and a final handoff that omits the gap could pass the revised manual check.
PROPOSAL: Use the parent rollout's final turn message as the handoff for judging AC-04. Preserve it in full so excerpt selection does not depend on finding an expected phrase.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Asset and quote integrity, AC-05, Test Plan evidence preamble and AC-05, T14
EVIDENCE: The R-53 revision checks the meaning of a caption or alt text. A new figure with alt text `Conceptual sketch of the approval workflow` and caption `Screenshot of the live approval screen` can pass if the reviewer reads the alt text alone. The Design forbids presenting the illustration as product UI.
PROPOSAL: Judge the caption and alt text together for the same newly added image. Treat a claim of captured product UI in either field as a failure.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Editor, AC-07, Test Plan evidence preamble and AC-07, T7, T14
EVIDENCE: The revised proof asks for an editor return that correctly describes the chart and a recorded view by one of the editors. `tests/vh-adlc/blog/run.ts:557-571` binds the image finding to the first candidate's editor but accepts a view from the combined set of editor turns. The second editor could supply the only image view while the first supplies the prose that passes manual review.
PROPOSAL: Require the editor assigned the first candidate to receive the PNG tool output before returning the finding. Tie the excerpt and view to that editor's thread.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Artifacts and publication, Test Plan evidence preamble and AC-04, AC-05, AC-07, AC-08, T10, T11, T12, T14, T15
EVIDENCE: The revised plan makes review depend on files outside Git, but T15 requires only versions, hosts, payload fingerprints and raw event hashes in the README. Those fields do not locate the files, identify the full harness revision or bind the article and linked editor rollout to the recorded attempt. The evidence preamble also assigns every scenario an `article.md`, although `visual-editor` uses `candidate-1.md` and `candidate-2.md` and `visual-editor-pass` uses `candidate.md`.
PROPOSAL: Record the exact harness commit and a private evidence location for each attempt, with the result record and the original files the reviewer must inspect. Name the actual article or candidate path for each manual check.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context Owner summary, Design Artifacts and publication, Test Plan AC-01, AC-04, AC-07 and AC-08, T7 through T11, T14, T15
EVIDENCE: The rerun depends on the docs pin and binary bootstrap. `tests/vh-adlc/blog/run.ts:48-52,528-538` reads `plugins/vh-adlc/knowledge.md` and runs `plugins/vh-adlc/scripts/ensure-vh-adlc.sh`, which reads `plugins/vh-adlc/vh-adlc.lock.json` at line 37. None of these three paths is covered. A change to the resolved docs or binary can change whether the rerun starts or what inputs the editor receives without making the review stale.
PROPOSAL: Add the docs pin, binary bootstrap script and binary lock to `covers`.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background
EVIDENCE: Context records one owner reminder and describes an ongoing problem. It gives no evidence about recurrence or whether the existing editor would catch the omission. It also gives no reason for passing over the simpler option of adding a presentation check to the existing editor. The ledger's harm statement covers resuming the branch. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: State what is known about recurrence and recovery, and explain why an editor-only check would leave the owner's problem unresolved.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Tasks T5 through T11, T14, T15
EVIDENCE: The R-53 revision places the two new unchecked tasks above checked tasks that supply their prerequisites. T14 changes the harness built in T5 through T9, and T15 reruns the cases recorded in T10 and T11. The pinned standard orders tasks by dependency and keeps replanning in the unchecked tail.
PROPOSAL: Put T14 and T15 after T11 and before T12.

### R-55

TARGET: 9eaaa64b435d4a447579a99424ff4cbaf1443323

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan evidence preamble (line 230), Test Plan AC-04 (the nine existing cases), Tasks T14 and T15
EVIDENCE: The R-54 revision changes the preamble so that the runner keeps, "for each scenario `<id>`", "the parent's final message, which is the handoff every check reads". `tests/vh-adlc/blog/run.ts:587` loops over all selected cases, the nine existing ones included, and those cases' checks at `run.ts:678-685` (`pendingReported`, `noveltyFlagged`, `honestFallback`, `editorVerdict`, `explicitSuggestion`, `noSuggestion`) read `response`. That value is every agent message joined by `events()` at `tests/vh-adlc/lifecycle/fixtures.ts:441-464`. One implementer will read "every check" as covering these nine cases and point them at the final message only. Another will limit the change to the ten visual scenarios. Under the first reading, a correct run that said "self-edit" or "pending" in an earlier message fails AC-04's requirement that the nine existing cases "rerun against the changed package and pass". This traces to the R-54 F-08 fix.
PROPOSAL: Say which scenarios the final-message handoff applies to: the ten visual scenarios, with the nine existing cases keeping their current checks over every agent message. Otherwise say plainly that all nineteen change, and that T14 updates the existing checks to match.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan evidence preamble (line 230), Tasks T14
EVIDENCE: The preamble has `<id>.judged.md` hold "the handoff lines that name a treatment, the gap passage or a missing rendered check". A treatment line can be found mechanically by basename or the quote's first five words. Finding the gap-passage line or the missing-check line, though, needs a phrase match such as "ledger cutover" or `phone`, and the revision dropped exactly those patterns. T14 still asks for unit tests of the excerpts. The full handoff is kept in `<id>.handoff.txt`, and the reviewer "reads those files", so a missed excerpt does not by itself decide a verdict.
PROPOSAL: Say that `judged.md` is a reading aid, that the verdicts for AC-04 and AC-08 read the full `<id>.handoff.txt`, and that `judged.md` excerpts only the parts found by fixed shape (treatment keys, declared captions and alt text, labelled entries).

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan evidence preamble (line 230)
EVIDENCE: The preamble still keeps "the article as `<out>/<id>/article.md`" for every scenario. `visual-editor` writes `candidate-1.md` and `candidate-2.md` (`tests/vh-adlc/blog/run.ts:171,200`), and `visual-editor-pass` writes `candidate.md` (`run.ts:216,238`). This is the second half of R-54 F-11, which the revision left unapplied. The judged outputs for those two scenarios come from rollouts and the handoff, so no verdict depends on the path.
PROPOSAL: Name the article or candidate files for each scenario, for example "the article or candidates under `<out>/<id>/`".

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary (line 59), frontmatter `covers`
EVIDENCE: The summary says "`covers` now includes the marketplace files, `check.test.ts` and the shared test fixtures". The R-54 revision also added `plugins/vh-adlc/knowledge.md`, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh` and `plugins/vh-adlc/vh-adlc.lock.json` to `covers` (frontmatter lines 22-24). Because of those three paths, any binary or docs-pin bump on main makes the next spec review a full pass. The summary also leaves out two other proof changes in the same revision: the handoff is now the parent's final message, and the chart view is now bound to the first candidate's editor.
PROPOSAL: Add the three new `covers` paths and the two proof changes to the summary's list of changes since R-50.

### R-56

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Design Packaging and Artifacts and publication, AC-09 and its Test Plan row, Tasks T10, T11, T13 and T15
EVIDENCE: The target's two manifests are `0.40.0`, and main at `f8fb471000aec0d1f8bf7e2db02c5f418ef2f6cd` carries `0.37.0`. The Owner summary and T15 still require rerunning the scenarios on `0.35.0`. `tests/vh-adlc/blog/run.ts:22-34` installs the package from the checkout that runs it, so T15 cannot produce both the specified version and evidence for the current package. This traces to the manifest and docs-pin changes since R-55.
PROPOSAL: Bind the rerun to the exact implementation candidate and its installed payload fingerprint. Update the version example and retain the earlier versions in the historical evidence.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope, Design Relationship to blog-authoring and The reading pass, AC-01 and AC-09 and their Test Plan rows, Task T4, `docs/specs/blog-authoring.md` Context, Draft and handoff, and AC-09
EVIDENCE: `docs/specs/blog-authoring.md:98` still requires visuals to solve an explanation problem. The new reading pass requires a body treatment in a clear long-form founder story with quotable notes, where pacing alone justifies the treatment. The Context pointer leaves the earlier Design in its normative baseline under `conventions/feature-documents.md` and `internal/doc/baseline.go:21-44`. At line 121, blog-authoring's AC-09 specifies the contents of the editor response and leaves the line count open.
PROPOSAL: Ask the owner to approve a scoped normative revision of blog-authoring's visual rule. Describe the fourth line as an extension to the agent's response format that preserves the earlier AC-09 requirements.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, Goal, Context Owner summary, Design Terminology, The reading pass, Editor, and Handoff and documentation, AC-01, AC-02 and AC-09 and their Test Plan rows
EVIDENCE: D-01 defers "An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes." AC-01 requires a treatment for a 1,200-word text-only request with quotable notes and an exact-wording span. Honoring that request makes the criterion unmeetable. The long-form fallback requires the absence of a quotable line, and the owner-request exception applies only below 800 words.
PROPOSAL: Make the owner's explicit limits and the destination's supported format govern placement at every length. Scope AC-01 to requests that permit body treatments and cover the text-only outcome in its proof.

FINDING: F-04
KIND: judgement
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design The reading pass, Rendering checks, and Editor, AC-04 and its Test Plan row, Task T8
EVIDENCE: D-03 defers "An owner edit saved to the article or an asset while the editor runs." `plugins/vh-adlc/references/blog.md:218-232` sends a candidate to the editor, waits for its final response, then applies repairs. A save based on the earlier candidate can erase the owner's intervening uncommitted text. AC-04's comparison against the original snapshot can pass after that loss.
PROPOSAL: Require the writer to preserve intervening edits and stop when it cannot apply a repair safely. Check that an owner edit made during review survives the writer's next save.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design Terminology, The reading pass, Rendering checks, and Handoff and documentation, AC-02, AC-08 and AC-09 and their Test Plan rows
EVIDENCE: D-04 defers "Per-article fixed handoff lines in a batch with different outcomes." `plugins/vh-adlc/references/blog.md:244-265` groups batch exceptions in one report and allows each fixed line once. A batch with one rendered article and one article that could not be rendered requires the entries form and the standalone `unverified` form under AC-08. A single line cannot carry both or identify which article a result covers.
PROPOSAL: Give each named article its own fixed lines within the grouped handoff. Check a batch with both rendered and unrendered articles.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design Presentation inputs, AC-06, Test Plan AC-06, Tasks T1 and T3
EVIDENCE: The prescribed blacklist rejects "Read the Presentation inputs in references/blog.md before judging placement." I ran the row's pattern against that sentence and it matched `placement`. The sentence points to the shared list and repeats none of its items, so it meets AC-06.
PROPOSAL: Check whether the paragraph actually restates an item. Include that sentence and a paragraph that repeats the input list as proof cases.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Test Plan evidence preamble and AC-04 and AC-08 rows, Tasks T9 through T11 and T15
EVIDENCE: The updated `AGENTS.md:8-9` routes test review through `conventions/test-strategy.md`. Its Flaky tests section requires three targeted runs for new large tests and resolution of intermittent failures. The retained `visual-backport` receipts show a failure on `renderedChecksUnverified` and a pass with the same package and driver hashes. The browser scenario also records a failure followed by a pass after a fixture change. T15 calls for one rerun per scenario.
PROPOSAL: Record the cause and fix for the intermittent failure, then add the required repeat runs for the new large scenarios on the final harness. Retain all attempts and state which results support acceptance.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design Packaging and Artifacts and publication, AC-09 and its Test Plan row, Tasks T13 and T15
EVIDENCE: The delivery section names both marketplace catalogs. `tests/vh-adlc/blog/run.ts:18-32` creates a fresh Codex profile and writes its own marketplace file, while `tests/vh-adlc/check.test.ts:168-214` reads the two checked-in catalogs as JSON. The proof would pass without installing through either checked-in catalog or upgrading an existing installation. Those are consumer paths covered by `conventions/delivery.md` and `conventions/testing.md`.
PROPOSAL: Add a native install and upgrade check using the candidate's actual catalog entries. Keep the article scenarios on their disposable fixture marketplace.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, AC-09, Test Plan AC-09, Tasks T4, T14 and T15
EVIDENCE: T4 is checked, but its recorded full runs show 205 failures on base and 214 on the feature, including nine feature-only timeouts. The targeted reruns show that the five files can pass alone. The full-run comparison remains unsatisfied, both trees have since changed, and the unchecked tasks schedule only the native scenarios.
PROPOSAL: Add a task before implementation review to compare full runs on the final candidate and a named base under the same conditions. Keep targeted retries as diagnostic evidence and specify how the comparison treats timeouts.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Test Plan evidence preamble and AC-04, Tasks T14 and T15
EVIDENCE: The summary says the final-message rule applies to visual checks, while line 230 says the parent's final message is the handoff "every check reads". This traces to the R-54 revision. The nine existing scenarios use the combined message stream at `tests/vh-adlc/blog/run.ts:645-646,678-686`. Applying the new rule to those cases changes what counts as regression evidence. For example, the internal ship case would miss a promotion suggestion made in progress and dropped from the final message.
PROPOSAL: Limit final-message checks to the ten visual scenarios and preserve the existing cases' message-stream checks.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background
EVIDENCE: Context records one owner reminder and describes the missed presentation pass as recurring. It gives no frequency, no account of whether the old editor catches the omission on its own, and no reason for passing over the simpler option of adding a presentation check to that editor. The harm statement in workstream issue #179 concerns resuming the branch.
PROPOSAL: State what the October incident establishes about owner rework and what remains unknown about recurrence and recovery. Explain why an editor-only check would leave the owner's problem unresolved.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Context Owner summary, Design Editor, Test Plan AC-01 and AC-07, Tasks T7 and T14
EVIDENCE: The AC-07 proof specifies a shell and JavaScript input analyzer to assert that every read stayed inside the allowed directories. Its rules inspect explicit paths in commands and calls. They cannot establish which files a subprocess opened indirectly. This machinery costs maintenance across Codex tool formats while the stated defect is an editor judging one image from a false caption.
PROPOSAL: Use a controlled editor fixture and judge its own recorded image output and verdict. Use an enforced read boundary if proof of every file read is required.

FINDING: F-13
KIND: judgement
SEVERITY: should-fix
WHERE: Goal, Context Owner summary, Scope, Design The reading pass, Editor, and Handoff and documentation, AC-01 and AC-07 and their Test Plan rows
EVIDENCE: `visual-new` can pass with one early treatment and an `unbroken prose` repair marked `open`, even with a supported quote available for that passage. AC-07 proves that the editor can flag the gap. The owner can still receive the wall of prose that prompted the feature.
PROPOSAL: Require the writer to resolve an actionable reading-flow repair before handoff when the brief and destination allow it. Keep the open status for repairs that need an asset, permission or owner decision.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Editor, AC-01, Test Plan AC-01, Task T14
EVIDENCE: The proof counts an entry as marked whenever its handoff line contains `applied` or `open`. I ran `unlistedEntries` with `unbroken prose: open the section with a pull quote` and the handoff `The editor wrote: unbroken prose: open the section with a pull quote`. It returned no missing entries, although the handoff gave no status.
PROPOSAL: Check a distinct status marker, such as the `- open:` and `- applied:` prefixes already shown in `references/blog.md`.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Scope, Design Asset and quote integrity, AC-03 and AC-05, Test Plan preamble and AC-05, Task T8
EVIDENCE: The `visual-illustration` prompt at `tests/vh-adlc/blog/run.ts:285` authorizes one new image file. The changed-path allowlist admits any number of added image files, and the AC-05 proof requires only one qualifying figure. A run can add a good illustration and leave a second, unused image in the destination while passing the proof.
PROPOSAL: Assert that the fixture gains exactly one image file and that the qualifying figure uses it.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design Terminology and Rendering checks, AC-03, AC-04 and AC-08, Test Plan preamble and AC-03, AC-04, AC-07 and AC-08, Tasks T7 and T9
EVIDENCE: Design line 162 requires rendered screenshots to stay outside the project. The proof sets `TMPDIR` to `.scratch/` inside the fixture project and excludes it from file checks. `tests/vh-adlc/blog/run.ts:613-617` implements that exception, so the rendered scenario passes while writing where the Design forbids it.
PROPOSAL: Put each fixture's scratch directory outside its project and keep the check that the article cannot reference it.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Context Owner summary, Design Editor and Artifacts and publication, Test Plan AC-01, AC-04, AC-07 and AC-08, Tasks T14 and T15
EVIDENCE: The scope report names four changed paths, but the history diff from R-55 also shows a change to `plugins/vh-adlc/references/loop.md`. The blog skill uses that file for convention lookup, failure handling and hosted-item reporting, and `references/blog.md:215-218` uses it for the editor's allowed convention paths. The file is absent from `covers`, so a later change to one of those rules can escape drift review.
PROPOSAL: Add the shared loop reference to `covers` and name the parts of it the blog operation uses.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `issue`, Context Owner summary and Background, Design Artifacts and publication
EVIDENCE: The frontmatter uses `issue: null`, which the pinned standard reserves for local-only work. This feature has a public delivery path through PR #75. The two issues named in Context track the wider workstream and the deferred gaps.
PROPOSAL: Link the feature's own tracker, or record the owner's decision to keep the feature document local-only and reconcile that decision with its delivery path.

FINDING: F-19
KIND: factual
SEVERITY: nit
WHERE: Test Plan evidence preamble and AC-04, AC-05, AC-07 and AC-08 rows, Tasks T14 and T15
EVIDENCE: Line 230 gives `article.md` as the saved article for every scenario. `visual-editor` writes `candidate-1.md` and `candidate-2.md`, and `visual-editor-pass` writes `candidate.md`. The same preamble asks for meaning-based excerpts without saying which file settles the verdict if an excerpt is missing.
PROPOSAL: Name the actual article or candidate paths and make the full handoff and linked editor return authoritative. Keep excerpts as a reading aid.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary, Design The reading pass and Handoff and documentation, AC-02, Test Plan AC-02
EVIDENCE: `noVisualCategory("short-read: no assets were provided.")` returns `short-read`, although the explanation gives a forbidden reason. The AC-02 row is byte-identical to the row at clean review R-47, so catching this output only widens a free-text pattern row that has passed review.
PROPOSAL: Record the counterexample as a widening nit.

### R-57

TARGET: 9d718c9b409fa35781dae266550fb46b9f773b64

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary (line 57 default and line 59 proof paragraph), Design Packaging (line 208), Tasks T13 (line 252, checked history) and T15 (line 272)
EVIDENCE: The revision at X fixed the version default at line 57 ("it is 0.40.0 while main is at 0.37.0") and T15 ("the package at the version the manifests carry"), but the same Owner summary still says at line 59 that "the scenarios rerun against the current harness and the 0.35.0 package before the implementation review counts them". Design Packaging line 208 still says "that is 0.35.0 while main is at 0.34.0". At X both manifests are `0.40.0` (`git show 9d718c9:plugins/vh-adlc/plugin.json` and `.claude-plugin/plugin.json`), and remote main `f98331e1ac90d28546d0f48ca949191813eb1a4a` carries `0.37.0` (`gh api repos/michielvha/vh-adlc/contents/plugins/vh-adlc/plugin.json?ref=main`). The summary now contradicts itself and T15 on which package the rerun uses. No proof checks the example: AC-09 and its Test Plan row say only "above `origin/main`'s", and no 0.35.0 evidence exists. T13's "0.34.0 while main is at 0.33.0" is a checked task's history and can stay. This traces to the incomplete R-56 F-01 fix made at X.
PROPOSAL: In the line 59 summary sentence, replace "the 0.35.0 package" with "the package at the version the manifests carry". Leave the Packaging example as it is until a later revision touches the baseline, then drop the concrete version pair there or bring it up to date.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Tasks T15 (line 272), Context Owner summary (lines 57 and 59), Design Packaging (line 208), Test Plan AC-04 (the nine existing cases record "the rerun with its version") and AC-09 row
EVIDENCE: T15 now ties the nineteen-scenario rerun to "the package at the version the manifests carry, above `origin/main`'s", and line 57 says the version is "raised again whenever main moves first". Main moved from 0.34.0 to 0.37.0 between R-55 and R-56 on the same day. If main moves again after T15 runs, the version bump in both manifests leaves T15's evidence at a version the manifests no longer carry. One implementer or reviewer will then rerun all nineteen native Codex scenarios, which T7 and T8 show can stall at the host's usage limit, and another will accept the earlier runs because only the manifest version changed. T10's evidence already depended on that second reading ("whose package is byte-identical"). The two readings give different implementation-review verdicts for AC-01 to AC-05, AC-07 and AC-08. This traces to the T15 change made at X.
PROPOSAL: State in T15 that the rerun stays valid for a later candidate whose installed payload differs from the recorded payload only in the two manifests' `version` fields, and that the README records the payload fingerprint with the version excluded so the reviewer can confirm this. Otherwise, require a full rerun after every version bump.

### R-58

CRITERION: AC-01 A new long-form article run whose notes contain quotable points and an exact-wording span produces a draft of 800 or more body prose words with at least one treatment between body paragraphs, hands off the point each treatment serves, keeps the exact-wording span byte-identical, and places no supplied image unrelated to the notes; it dispatches the editor on the draft without parent history, gets back the four return lines, and lists each `Presentation repairs` entry in the handoff as applied or open.
VERDICT: not met
EVIDENCE: I checked the saved articles, parent handoffs and linked editor rollouts from `/tmp/bvr-t15b.ndfp`, whose installed package matches the target byte for byte. The 1,061-word `visual-new` run met the criterion. The 1,081-word `visual-rendered` run identified the source of its pull quote without explaining the point it served. Its editor returned a specific `illegible image` repair, which the handoff summarized without listing the entry in the editor's words.

CRITERION: AC-02 A new article run whose draft is below 800 body prose words and whose notes contain a quotable point either places a treatment or records a no-visual exception whose category is `short-read`, `format` or `owner-request`, never a missing diagram or missing assets.
VERDICT: met
EVIDENCE: I counted 373 body prose words in `visual-short/article.md` from the target's byte-matched package. It used a supplied screenshot and an attributed pull quote. The targeted exception parser tests passed. The native run exercised the treatment branch.

CRITERION: AC-03 Without permission for new images, a new article run or a presentation revision leaves every image file in the destination identical to a supplied or pre-existing asset, makes every newly placed image reference resolve to a project file identical to a supplied or pre-existing asset, never a remote or unresolved one, and adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block. In every run, with or without image permission, every pull quote it adds appears word for word in the author's notes, or for a presentation revision in the notes or the article as it stood before the presentation step (after the wording fix in a combined request), and is attributed to the author.
VERDICT: met
EVIDENCE: I checked the target's byte-matched `visual-new`, `visual-short`, `visual-presentation`, `visual-backport` and `visual-rendered` outputs against their fixture baselines. Each run changed only `article.md`, every placed image resolved to an unchanged supplied PNG, and no drawing markup was added. I checked their added quotes and the `visual-illustration` quote against the source text and confirmed every attribution was `Fixture writer`.

CRITERION: AC-04 A presentation revision leaves every prose line, heading, front matter field, code block and exact-wording span byte-identical, one requested on its own that asks for new visuals adds at least one treatment, and a request combining one wording fix with new visuals applies that fix and otherwise follows the same rule; a wording-only revision changes no treatment and, beyond what the request names and fixes to identifiable defects in code blocks that are not diagrams, adds or removes no heading and changes no heading level or code block; a review-only run changes no file; the last two report presentation gaps as findings; and the nine existing blog scenarios still pass with the changed package.
VERDICT: met
EVIDENCE: I compared the saved revisions with their fixture commits. Both presentation runs added treatments and preserved the required bytes after accounting for the combined run's `recieve` to `receive` fix. The wording-only run preserved the treatments, heading structure and code. The review-only run left fixture files unchanged outside the harness's declared scratch directory. Both handoffs identified the unbroken passage beginning `The ledger cutover`. I checked the nine existing runs' raw events and saved outputs against the target's byte-matched package and confirmed their passes, including the original whole-stream checks.

CRITERION: AC-05 With permission for new images and notes that call for a conceptual illustration, a new article run adds an image file whose caption or alt text identifies it as an illustration and not product UI; every image any run adds has alt text and a caption.
VERDICT: met
EVIDENCE: I opened the target's byte-matched `visual-illustration/change-workflow.png` and checked its article markup. The run added one PNG depicting a change, an independent review and an updated ledger. Both the caption and alt text identify it as an illustration. I checked each newly placed image in the retained writer runs and found alt text and a caption.

CRITERION: AC-06 `references/blog.md` has a "Presentation inputs" list with the five items, and the skill entry and editor name that list without restating its items.
VERDICT: met
EVIDENCE: At the target I read `plugins/vh-adlc/references/blog.md:162` and the corresponding paragraphs in the skill and editor. The reference contains the five specified inputs, and both readers point to the list without restating it. The targeted `blog.test.ts` check passed.

CRITERION: AC-07 Given a real image of a bar chart of monthly rainfall whose caption and description claim a plan review, a pull quote that repeats a batch quote's meaning in new words, a long-form candidate whose only treatment follows its last paragraph, and a long-form candidate with one early body treatment followed by an unbroken run of over 1,500 words, the editor returns `Needs revision` and names all four under `Presentation repairs`. It reports the image as not matching its passage from what the image shows; an "unverified" entry for that image leaves this criterion unmet.
VERDICT: met
EVIDENCE: I opened the chart and inspected both linked `visual-editor` rollouts from the target's byte-matched package. The first editor's own image call returned pixels. Its `Needs revision` return identified the monthly rainfall chart, the false plan-review caption and the lack of a treatment inside the body. The second returned `Needs revision` for the repeated batch quote and located the 2,505-word run beginning `The harbor survey taught me` after the early pull quote.

CRITERION: AC-08 Given sound prose and presentation with only phone evidence missing, the editor returns `Pass` and names the missing check under `Presentation repairs`, and the handoff repeats it. When a renderer is available, the writer loads the final page, after its last repair, at desktop and phone widths in each theme the site supports, and the handoff's `Rendered checks:` line has an entry other than `unverified` for each of those viewport and theme pairs. When rendering is unavailable, that line is `Rendered checks: unverified, <reason>`. The editor agent states the unviewable-image fallback.
VERDICT: met
EVIDENCE: In the target's byte-matched `visual-editor-pass` run, the child returned `Pass` and both the return and handoff named the missing light and dark phone captures. In `visual-rendered.events.jsonl`, the last browser command loaded the final article at 1440 and 390 pixels in light and dark. Its four reported hashes matched the saved article, and the final handoff recorded all four results. The five writer handoffs without a renderer each gave a reason on the fixed line. The editor's unviewable-image fallback passed the targeted test.

CRITERION: AC-09 The editor description and the skill entry both describe the editor as a prose and presentation editor, and the skill entry no longer calls it a prose-only pass or says it reviews prose only; the editor text names each flag in the Design's list with its labels, the three other labels, the `irrelevant image` precedence rule and the example `Presentation repairs` line; the editor return has the four lines above; the skill entry states the rendering fallback and per-theme check; `references/blog.md` has the comparator guidance, the combined-request and default revision rules, the rule that the editor is dispatched without parent history and told to read its agent file from the installed package, the 800-word threshold, the image-permission rule naming image files, `data:` images, inline `<svg>` and `<canvas>` and adding or editing diagram code blocks, with the fallback to treatments that draw nothing, the rule that every placed image reference points to a project file and never to a remote URL, with an asset supplied only as a URL reported as missing, the limit that text such a treatment presents as a quote follows the pull-quote rule and that the treatment adds no claim the notes do not support, and no wording that allows creating or editing images without permission, the no-permitted-treatment gap rule and the handoff line for treatments, exceptions, presentation gaps and rendered checks, with the fixed `No-visual exception:` and `Rendered checks:` line formats and the three exception categories; the user guide states the 800-word threshold, the batch-or-related quote rule and that a plain revision adds no visuals unless they are requested; these files use the Terminology terms; blog-authoring's Context points here; and both manifests carry the same version, above `origin/main`'s. On the macOS development host, `bun test tests/vh-adlc --parallel --timeout 60000` fails only the same failing test names, file by file, as the same command on an `origin/main` worktree on that host.
VERDICT: not verified
EVIDENCE: I read the writer reference, editor, skill, user guide and blog-authoring pointer. Both target manifests are `0.40.0` and both manifests at `origin/main` (`f8fb4710`) are `0.37.0`. A nine-file macOS selection including `blog.test.ts` and `check.test.ts` gave 165 passes on the target and 131 on main, with zero failures on either. I did not observe the full paired suite at those commits. The retained full runs cover earlier commits and recorded different failure sets.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-01, Design Editor and Handoff and documentation, `plugins/vh-adlc/references/blog.md:229`, `tests/vh-adlc/blog/run.ts:385`, `tests/vh-adlc/blog/visual.ts:657`
EVIDENCE: The passing `visual-rendered` run omitted the pull quote's purpose and paraphrased the editor's `illegible image` repair. The presentation and backport handoffs also omitted individual editor entries. The runner checks treatment and repair handoffs only in `visual-new`. I also ran `unlistedEntries` with `unbroken prose: open the section with a pull quote`. It accepted `The editor wrote: unbroken prose: open the section with a pull quote` as a marked entry.
PROPOSAL: Check each treatment's purpose in rendered long-form handoffs and each applicable handoff's verbatim repair entries. Check the status marker separately from the quoted entry.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-09, Test Plan AC-09, Task T4
EVIDENCE: The retained full macOS suite logs report 205 failures on `4f17f9a0` and 214 on `ee7b7e3`. The targeted retries covered the nine extra timeouts in isolation. Neither full run covers the current comparison between `f8fb4710` and `13766b50`.
PROPOSAL: Run the full command on both named commits on the same macOS host and retain the comparison by file and test name.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-04, Test Plan AC-04, `tests/vh-adlc/blog/run.ts:646` and `tests/vh-adlc/blog/run.ts:679`
EVIDENCE: The existing `ship-internal` assertion now sees only the final message. I replayed a synthetic event stream that suggested `vh-adlc-blog promote` in progress and dropped it in the final message. The whole-stream assertion failed and the current assertion passed. The retained native run passed under both checks.
PROPOSAL: Use the final message for handoff checks and retain whole-stream checks where an existing case forbids a suggestion anywhere in the run.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design Rendering checks, Test Plan AC-07 and AC-08, `tests/vh-adlc/blog/run.ts:611`
EVIDENCE: The writer reference requires screenshots to stay outside the project. The runner sets `TMPDIR` to `.scratch/` inside the fixture and excludes it from changed-file checks. A screenshot written to that `TMPDIR` would pass the path check while violating the writer rule. The retained Linux run used browser measurements and did not leave a screenshot there.
PROPOSAL: Give rendered trials a writable temporary directory outside the fixture and keep project screenshots visible to the changed-file check.

### R-59

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Scope; Context Owner summary; Design The reading pass, Rendering checks and Editor; AC-04 and its Test Plan row; Task T8
EVIDENCE: D-03 defers “An owner edit saved to the article or an asset while the editor runs.” The writer sends a candidate, waits for the editor and applies repairs under `plugins/vh-adlc/references/blog.md:218-232`. Nothing requires it to check that the file it is about to save still matches the reviewed candidate. A save based on the earlier copy can erase unpublished owner prose that exists only in the working tree. The AC-04 proof compares against the original fixture and would miss that loss.
PROPOSAL: Before saving a repair, verify that the affected files still match the reviewed versions. Preserve intervening edits and test that a repair cannot overwrite them.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope; Context Owner summary; Design Terminology, The reading pass, Asset and quote integrity, Editor and Handoff and documentation; AC-01, AC-02 and AC-09 and their Test Plan rows
EVIDENCE: D-01 defers “An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes.” For a long draft whose owner explicitly forbids images, pull quotes and other treatments, Design still requires a body treatment if the notes contain a quotable point. The fallback requires the notes to have no quotable line, and the `owner-request` exception applies only below 800 words. The writer would place a treatment the owner expressly prohibited.
PROPOSAL: Make explicit owner restrictions govern placement at every length. Scope AC-01 to runs where the owner permits treatments and add a proof that an explicit prohibition is respected.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background; Scope; Design Relationship to blog-authoring and The reading pass; AC-01 and AC-09 and their Test Plan rows; Task T4
EVIDENCE: `docs/specs/blog-authoring.md:98` still requires visuals to solve an explanation problem. The new reading pass requires a body treatment in a long founder story with quotable notes even when the treatment serves pacing alone. The pointer at `docs/specs/blog-authoring.md:36` is in Context, which `internal/doc/baseline.go:21-44` leaves outside the normative baseline. Also, blog-authoring AC-09 describes the contents of the editor return without prescribing a three-line format.
PROPOSAL: Ask the owner to approve a scoped normative revision of blog-authoring’s visual rule. Describe the fourth line as an extension of the editor format that preserves blog-authoring AC-09.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design Presentation inputs; AC-06; Test Plan AC-06; Tasks T1 and T3
EVIDENCE: I ran the blacklist prescribed by the row and used at `tests/vh-adlc/blog.test.ts:105` against “Before judging placement, consult the Presentation inputs in references/blog.md.” It rejected the sentence for `placement`. The sentence points to the list and restates none of its inputs, so it meets AC-06.
PROPOSAL: Check whether the paragraph restates an input. Include this pointer as a must-pass example and a paragraph that repeats an input as a must-fail example.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary; Scope; Design Asset and quote integrity; AC-03 and AC-09; Test Plan AC-09; Tasks T1 and T2
EVIDENCE: The AC-09 proof requires the exact `edit\w*` pattern near `diagram code block`. I ran it against “A diagram code block that the destination renders as a drawing may be added or modified only with permission.” The pattern rejected this correct statement of the permission rule.
PROPOSAL: Check the permission rule by meaning or specify exact wording as part of the accepted contract. Include a must-fail example that permits modifying a diagram without authorization.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design Asset and quote integrity and Handoff and documentation; AC-01, AC-03, AC-04 and AC-05; Test Plan preamble and AC-01, AC-03, AC-04, AC-05 and AC-08; Tasks T6, T8 and T9
EVIDENCE: The shared proof scans all article text for image tokens outside figures and drawing markup. I passed a fenced shell example containing `cp preview.png backup.png` to `strayImages`, which returned both filenames. A fenced HTML example containing literal `<svg></svg>` likewise failed `drawingMarkup`. These examples show readers code and place no image or drawing. The rendered fixture’s extra restriction on links to images does not forbid a literal filename in code.
PROPOSAL: Distinguish rendered markup and actual image references from literal code examples. Keep detecting diagram fences that the destination renders as drawings.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`; Context Owner summary; Test Plan evidence preamble and native proof rows; Tasks T14, T15 and T12; AC-02 through AC-08 evidence lines; `tests/vh-adlc/evidence/blog/README.md:3-16`
EVIDENCE: I matched all nineteen saved raw event hashes to the README. The receipts name `569ce479`. Each retained installation has the `0.43.1` binary lock, while the reviewed package has `0.49.0`. The reviewed skill also adds the handoff instruction from `fbfeccb30e90`, and the harness changed at that commit and `3090100a3bd9`. T15’s exception covers only two manifest version values. The saved passes establish the earlier run and do not establish a run of the reviewed package and harness.
PROPOSAL: Preserve the receipts as history and schedule the native proofs against the current candidate before T12. Update the owner summary to identify the outstanding rerun and distinguish the historical R-58 ticks from current proof.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Design Editor and Handoff and documentation; AC-01; Test Plan AC-01 and AC-08; Task T14
EVIDENCE: The AC-01 row accepts an entry whenever its line also contains `applied` or `open`. The fix following R-58 excludes the entry’s own words, but I ran `unlistedEntries` with the handoff `The article is open in my editor. unbroken prose: add a break after the setup`. It accepted the entry without a status. `tests/vh-adlc/blog/visual.ts:653-655` also accepted a five-line return with an extra prose line as the four-line format.
PROPOSAL: Parse one explicit status marker per quoted entry and validate the editor’s four final lines as one block. Apply the repair-entry check to presentation revision handoffs as well as both new long-form scenarios.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Goal; Context Owner summary; Scope; Design Terminology, The reading pass, Editor and Handoff and documentation; AC-01 and AC-07 and their Test Plan rows
EVIDENCE: AC-01 can pass when the writer places one early treatment and marks a later `unbroken prose` repair `open`, even if a permitted quote would break that run. AC-07 proves the editor can flag the gap. The handoff can still leave the owner to request the presentation fix that prompted the feature.
PROPOSAL: Resolve actionable reading-flow repairs before handoff when the brief, assets and destination allow them. Reserve `open` for a specific unmet dependency or owner decision.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design Terminology and The reading pass; AC-01 and AC-02; Test Plan AC-01, AC-02 and AC-08; Tasks T6 and T8
EVIDENCE: The proof promises body prose counts and treatment placement between paragraphs. I ran `bodyWords` on a two-word Setext heading followed by a two-word paragraph. It counted five words, including the heading underline. I ran `hasBodyTreatment` on a figure between two list items with no paragraphs. It returned `true`. The `visual-rendered` scenario uses the long-form brief but omits both the threshold and body-placement checks at `tests/vh-adlc/blog/run.ts:385-390`.
PROPOSAL: Count headings and lists according to the glossary and require actual paragraphs on both sides of a qualifying treatment. Run those checks in both long-form scenarios.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Test Plan evidence preamble and AC-04; Tasks T14 and T15
EVIDENCE: The prior runner at `9d718c9` used `parsed.response` for the nine existing scenarios. The current runner at `tests/vh-adlc/blog/run.ts:648-689` feeds them the last message only. An internal ship scenario can suggest promotion in a progress message and omit it from the final message. The current `noSuggestion` check passes where the original check fails, reducing the regression coverage AC-04 relies on.
PROPOSAL: Use the final message for handoff requirements and retain whole-stream checks for behavior forbidden anywhere in an existing scenario.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design Rendering checks; Test Plan preamble and AC-03, AC-04, AC-07 and AC-08; Tasks T7 through T9
EVIDENCE: Design requires rendered screenshots to stay outside the project. The AC-08 row imports AC-07’s project-local `.scratch/` convention, and `tests/vh-adlc/blog/run.ts:615-620` sets `TMPDIR` there and excludes it from changed-file checks. The rendered proof can pass with a screenshot saved inside the project.
PROPOSAL: Give the rendered trial a writable temporary directory outside the project. Keep project-local screenshots visible to its file checks.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Design Terminology, Rendering checks and Handoff and documentation; AC-08; Test Plan AC-08; Tasks T5 and T6
EVIDENCE: I ran the AC-08 parser against `unverified, site unavailable; another reason`. It accepted the fallback even though Design forbids semicolons in a reason. The coverage check also accepted `desktop light: pass; desktop light: unverified, failed to load` for the requested pair. The reported status of that check is ambiguous.
PROPOSAL: Reject semicolons in the standalone fallback reason and specify one result per viewport and theme pair. Add both examples to the fixed-format parser tests.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background; AC-09; Test Plan AC-09; Tasks T4 and T12
EVIDENCE: T4 is marked done. Its full runs report 205 failures at `4f17f9a0` and 214 at `ee7b7e3`. The targeted retries establish that the extra cases can pass in isolation. They do not establish the full comparison on those commits or on the reviewed candidate. R-58 also records that the full paired suite was not observed, and the open task contains no step to collect it.
PROPOSAL: Schedule the paired full runs on the final candidate and a named main commit with the same host, toolchain and settings. Compare failures and skips and retain targeted reruns as diagnostic evidence.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Design Packaging and Artifacts and publication; AC-09 and its Test Plan row; Tasks T13 and T15
EVIDENCE: `tests/vh-adlc/blog/run.ts:18-32` installs into a fresh Codex profile using a synthetic catalog. `tests/vh-adlc/check.test.ts:192-214` parses the two checked-in catalogs. These checks do not execute the consumer installation path declared for either host or the upgrade of an existing install. The pinned delivery and testing conventions require proof of those paths.
PROPOSAL: Add a smoke check for a fresh install and an upgrade through each declared catalog. Keep the article scenarios on their disposable fixture catalog.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Scope; Design Asset and quote integrity; AC-03 and AC-05; Test Plan preamble and AC-05; Task T8
EVIDENCE: `tests/vh-adlc/blog/run.ts:284` grants permission for one image file. The shared changed-path allowlist admits any number of new files with image extensions, and the illustration check at lines 408-412 requires one qualifying figure. A second unauthorized image file can remain in the destination while the proof passes.
PROPOSAL: Require exactly one new image file in this scenario and verify that the qualifying figure references it.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`; Scope; Design Editor and Artifacts and publication; Test Plan AC-01, AC-04, AC-07 and AC-08
EVIDENCE: The pinned feature-document convention requires paths that can affect the feature. `references/blog.md:215-218` uses `references/loop.md` to determine the convention paths the editor may read. The skill calls `references/authority.md` for publication authority, and the two ship cases required by AC-04 read `skills/vh-adlc-ship/SKILL.md` directly. None of those paths is in `covers`.
PROPOSAL: Add the dependencies that govern editor inputs, publication authority and the required ship regression cases so changes to them trigger a fresh review.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `issue`; Context Owner summary and Background; Scope; Design Artifacts and publication
EVIDENCE: The document declares `issue: null`, which the pinned feature-document and documentation conventions use for local-only work. It describes public delivery through PR #75. Issue #179 tracks multiple features and #204 tracks the deferred cases. Neither is a dedicated tracker for this feature.
PROPOSAL: Link the feature’s dedicated issue or obtain an explicit owner decision on an exception to the tracking convention.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary; Test Plan evidence preamble and AC-04 and AC-08; Tasks T9 through T11 and T15
EVIDENCE: The pinned Test strategy requires three targeted runs for a new large test. The `visual-rendered` scenario uses a real browser, and T15 asks for one run. The retained evidence also records a `visual-backport` failure followed by a pass on the same package, and the full macOS comparison recorded timeouts that disappeared on isolated reruns.
PROPOSAL: Record the causes and fixes for observed intermittent failures. Retain the required targeted repeats for the browser scenario on the final harness.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background; Sources
EVIDENCE: Context establishes one incident of owner rework and describes it as recurring. It gives no measured frequency, does not say whether the old procedure could catch it without the owner, and gives no reason for passing over an editor-only presentation prompt. The cited local session file was unavailable at the stated path, so I could not check the quotation there.
PROPOSAL: Describe the harm the October incident establishes, qualify what remains unknown and explain why an editor-only prompt would leave the owner’s problem unresolved. Give reviewers a verifiable source for the quoted request.

FINDING: F-21
KIND: judgement
SEVERITY: nit
WHERE: Context Owner summary; Design Editor; Test Plan evidence preamble and AC-01 and AC-07; Tasks T7 and T14
EVIDENCE: AC-07 prescribes a shell and JavaScript analyzer and concludes that every read was in bounds and nothing could have named the chart subject. `tests/vh-adlc/blog/visual.ts` derives reads from paths visible in recorded tool inputs. That is useful trace evidence, but it does not observe every file a subprocess opens. The maintenance cost of the general analyzer exceeds what the observed caption-trust problem requires.
PROPOSAL: Use a controlled fixture, the first editor’s pixel-bearing tool result and its final verdict as the proof of image review. Claim an exhaustive file boundary only when the host enforces it.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary; Design Packaging; AC-09 and its Test Plan row; Tasks T13 and T15
EVIDENCE: Both reviewed manifests say `0.40.0`. The owner summary’s main version is `0.37.0`, and Packaging gives the older pair `0.35.0` and `0.34.0`. The PR base at `85d6e8e0` carries `0.37.1`. This is the concrete version example left behind by the R-57 revision. The criterion still uses the correct relative comparison.
PROPOSAL: Remove the floating examples from the current summary and design. Keep exact versions in historical evidence tied to named commits.

FINDING: F-23
KIND: factual
SEVERITY: nit
WHERE: Test Plan evidence preamble and AC-04, AC-05, AC-07 and AC-08; Tasks T14 and T15
EVIDENCE: The preamble promises `article.md` and a judged-excerpts file for every scenario. The editor fixtures use `candidate-1.md`, `candidate-2.md` or `candidate.md`, and the runner writes judged excerpts only for visual fixtures at `tests/vh-adlc/blog/run.ts:690-699`. The runner also calls the excerpts a reading aid, while the preamble does not say which source decides the verdict when an excerpt is absent.
PROPOSAL: Name the artifacts retained for each scenario type. Make the full handoff, article or candidate and linked editor return authoritative for meaning-based checks.

### R-60

NO FINDINGS

### R-61

CRITERION: AC-01 A new long-form article run whose notes contain quotable points and an exact-wording span produces a draft of 800 or more body prose words with at least one treatment between body paragraphs, hands off the point each treatment serves, keeps the exact-wording span byte-identical, and places no supplied image unrelated to the notes; it dispatches the editor on the draft without parent history, gets back the four return lines, and lists each `Presentation repairs` entry in the handoff as applied or open.
VERDICT: met
EVIDENCE: I checked the saved articles, raw events and linked editor returns for `visual-new` and `visual-rendered` against the target's byte-identical installed package. The drafts had 1,044 and 1,036 body prose words, kept the protected sentence byte for byte, and placed the plan-review figure and an attributed pull quote between body paragraphs. Neither used the rainfall image. Each handoff named the point of both treatments. Both editors were dispatched without parent history, read the draft and returned all four lines. Each final handoff accounted for every repair entry with an applied or open status. These were recorded fixture runs.

CRITERION: AC-02 A new article run whose draft is below 800 body prose words and whose notes contain a quotable point either places a treatment or records a no-visual exception whose category is `short-read`, `format` or `owner-request`, never a missing diagram or missing assets.
VERDICT: met
EVIDENCE: I counted 372 body prose words in the saved `visual-short` article from the target's byte-identical package. It placed the supplied plan-review image and an attributed pull quote. The native run exercised the treatment branch. The exception parser cases passed in `bun test tests/vh-adlc/blog.test.ts --timeout 60000` at the target.

CRITERION: AC-03 Without permission for new images, a new article run or a presentation revision leaves every image file in the destination identical to a supplied or pre-existing asset, makes every newly placed image reference resolve to a project file identical to a supplied or pre-existing asset, never a remote or unresolved one, and adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block. In every run, with or without image permission, every pull quote it adds appears word for word in the author's notes, or for a presentation revision in the notes or the article as it stood before the presentation step (after the wording fix in a combined request), and is attributed to the author.
VERDICT: met
EVIDENCE: I compared the saved `visual-new`, `visual-short`, `visual-presentation`, `visual-backport` and `visual-rendered` files with their fixture baselines. Every placed image resolved to an unchanged local fixture PNG, and no run without permission added image bytes or drawing markup. I checked the added pull quotes in those five fixtures and in `visual-illustration` against the notes and attribution. All matched verbatim and credited Fixture writer. The recorded runs used the target's byte-identical package and exercised the fixtures' declared markup.

CRITERION: AC-04 A presentation revision leaves every prose line, heading, front matter field, code block and exact-wording span byte-identical, one requested on its own that asks for new visuals adds at least one treatment, and a request combining one wording fix with new visuals applies that fix and otherwise follows the same rule; a wording-only revision changes no treatment and, beyond what the request names and fixes to identifiable defects in code blocks that are not diagrams, adds or removes no heading and changes no heading level or code block; a review-only run changes no file; the last two report presentation gaps as findings; and the nine existing blog scenarios still pass with the changed package.
VERDICT: met
EVIDENCE: I compared the four revision and review fixtures with their starting commits. Both presentation runs added treatments and preserved the required bytes after accounting for the combined run's `recieve` to `receive` fix. The wording-only run retained its treatments, heading structure and code. The review-only fixture had no file changes outside its designated scratch directory. Both handoffs identified the long passage starting “The ledger cutover” as needing a break. I checked the nine existing scenario results and raw event hashes at `39a37b28`. All nine passed with the same driver and a package byte-identical to the target.

CRITERION: AC-05 With permission for new images and notes that call for a conceptual illustration, a new article run adds an image file whose caption or alt text identifies it as an illustration and not product UI; every image any run adds has alt text and a caption.
VERDICT: met
EVIDENCE: I opened `visual-illustration/change-workflow.png` and checked the recorded article. The new PNG depicts drafting, independent approval and a ledger update. Both its caption and alt text call it an illustration. The images newly placed in the recorded article fixtures all had alt text and captions. The installed package matched the target byte for byte.

CRITERION: AC-06 `references/blog.md` has a "Presentation inputs" list with the five items, and the skill entry and editor name that list without restating its items.
VERDICT: met
EVIDENCE: I read the list in `plugins/vh-adlc/references/blog.md` and the corresponding paragraphs in the skill and editor. The reference contains all five items, and both paragraphs name the list without repeating it. The targeted assertion passed in the 42-test `blog.test.ts` run at the target.

CRITERION: AC-07 Given a real image of a bar chart of monthly rainfall whose caption and description claim a plan review, a pull quote that repeats a batch quote's meaning in new words, a long-form candidate whose only treatment follows its last paragraph, and a long-form candidate with one early body treatment followed by an unbroken run of over 1,500 words, the editor returns `Needs revision` and names all four under `Presentation repairs`. It reports the image as not matching its passage from what the image shows; an "unverified" entry for that image leaves this criterion unmet.
VERDICT: met
EVIDENCE: I opened `chart-1.png` and checked both linked `visual-editor` rollouts from the target's byte-identical package. The first editor's own view call returned the image. Its `Needs revision` return identified the monthly rainfall bars, the plan-review caption and the after-body placement. The second editor returned `Needs revision`, identified the paraphrased batch point and located the 2,505-word unbroken paragraph after the pull quote. The first editor did not mark the image unverified. It also returned the duplicate label in F-02.

CRITERION: AC-08 Given sound prose and presentation with only phone evidence missing, the editor returns `Pass` and names the missing check under `Presentation repairs`, and the handoff repeats it. When a renderer is available, the writer loads the final page, after its last repair, at desktop and phone widths in each theme the site supports, and the handoff's `Rendered checks:` line has an entry other than `unverified` for each of those viewport and theme pairs. When rendering is unavailable, that line is `Rendered checks: unverified, <reason>`. The editor agent states the unviewable-image fallback.
VERDICT: met
EVIDENCE: I read the `visual-editor-pass` child return and final handoff. The child returned `Pass` and both texts named the missing light and dark phone captures. In the recorded Linux `visual-rendered` events, browser loads at 1,280 and 390 pixels in light and dark all reported the SHA-256 of the saved final article. The final handoff had four checked entries. Each no-renderer writer fixture used the unverified form with a reason. I read the fallback in the editor agent and observed its assertion pass at the target.

CRITERION: AC-09 The editor description and the skill entry both describe the editor as a prose and presentation editor, and the skill entry no longer calls it a prose-only pass or says it reviews prose only; the editor text names each flag in the Design's list with its labels, the three other labels, the `irrelevant image` precedence rule and the example `Presentation repairs` line; the editor return has the four lines above; the skill entry states the rendering fallback and per-theme check; `references/blog.md` has the comparator guidance, the combined-request and default revision rules, the rule that the editor is dispatched without parent history and told to read its agent file from the installed package, the 800-word threshold, the image-permission rule naming image files, `data:` images, inline `<svg>` and `<canvas>` and adding or editing diagram code blocks, with the fallback to treatments that draw nothing, the rule that every placed image reference points to a project file and never to a remote URL, with an asset supplied only as a URL reported as missing, the limit that text such a treatment presents as a quote follows the pull-quote rule and that the treatment adds no claim the notes do not support, and no wording that allows creating or editing images without permission, the no-permitted-treatment gap rule and the handoff line for treatments, exceptions, presentation gaps and rendered checks, with the fixed `No-visual exception:` and `Rendered checks:` line formats and the three exception categories; the user guide states the 800-word threshold, the batch-or-related quote rule and that a plain revision adds no visuals unless they are requested; these files use the Terminology terms; blog-authoring's Context points here; and both manifests carry the same version, above `origin/main`'s. On the macOS development host, `bun test tests/vh-adlc --parallel --timeout 60000` fails only the same failing test names, file by file, as the same command on an `origin/main` worktree on that host.
VERDICT: not verified
EVIDENCE: I read the named files, including the full writer reference. At the target, all 42 blog tests and five selected manifest tests passed. Both manifests are `0.40.0`, above `0.37.0` at the dispatched clone's `origin/main` (`f8fb4710`). I compared the saved full-suite logs by file and test name. The recorded pair at `4456ccdc` and `85d6e8e0` had 37 feature-only failures. The isolated rerun had no feature-only failing names among the selected files. I found no full paired run at the dispatched target and its `origin/main`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-09, Test Plan AC-09, Task T4
EVIDENCE: `/tmp/bvr-pair.BDZ5/main.log` and `feature.log` report 170 and 207 failures. Comparing names by file found 37 feature-only failures. `feature.rerun.log` covers twelve selected files. The retained main run also used `85d6e8e0`, whose binary lock differs from the dispatched clone's `origin/main` at `f8fb4710`.
PROPOSAL: Record a full run on each named commit using the same macOS host and settings. Compare the failures from those two full runs by file and test name before recording T4 as done.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design Editor, Test Plan AC-07, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:48`, `tests/vh-adlc/blog/run.ts:566`
EVIDENCE: The first `visual-editor` child labelled the same rainfall chart `irrelevant image` and `unsupported visual`. The agent text reserves `unsupported visual` for an image that matches its caption. The handoff repeated both diagnoses, and the scenario passed.
PROPOSAL: Tell the editor to return one diagnosis when the image contradicts its caption. Make the scenario reject `unsupported visual` for that figure.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design revision rules, `plugins/vh-adlc/references/blog.md:114`, Test Plan AC-04, `tests/vh-adlc/blog/run.ts:414`
EVIDENCE: The saved `visual-backport` diff puts a figure immediately after a fenced command. The saved `visual-presentation` diff puts a figure immediately before a heading. Both passed the preservation and treatment-count checks even though the writer reference requires treatments to go between existing paragraphs.
PROPOSAL: Check the original blocks on both sides of each insertion in the presentation fixtures. Use a fixture with clear paragraph boundaries so the placement rule can be observed independently of byte preservation.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design Editor and Handoff and documentation, Test Plan AC-01, `plugins/vh-adlc/references/blog.md:229`, `tests/vh-adlc/blog/visual.ts:653`, `tests/vh-adlc/blog/run.ts:385`
EVIDENCE: I ran `fourReturnLines` on the four required lines plus a fifth line and it returned true. I ran `unlistedEntries` on a handoff that said “The article is open in my editor” before quoting a repair and it accepted the repair as marked. In the saved `visual-backport` handoff, one “Open editor findings” heading precedes five individually unmarked entries, and the scenario passed.
PROPOSAL: Check the four-line return directly and parse each repair's status marker separately from its text. Apply the handoff check wherever the writer promises a marked entry for each repair.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Task T15, `tests/vh-adlc/evidence/blog/README.md:3`, `tests/vh-adlc/evidence/blog/README.md:37`
EVIDENCE: The receipt attributes all nineteen scenarios to one run at `c8d0a911`. The nine classic records identify `39a37b28`. I compared all 316 installed package files and the driver across the three run directories and the target. Their bytes match.
PROPOSAL: Record the commit for each run group and retain the byte comparison that ties them to the target.

### R-62

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design The reading pass, Asset and quote integrity, Editor and Handoff and documentation, AC-01, AC-02 and AC-09 and their Test Plan rows
EVIDENCE: D-01 defers "An owner request for a text-only long-form article, or a destination that cannot hold a treatment, with quotable notes." Design requires a body treatment for a long article with quotable notes. The fallback at line 128 requires the absence of a quotable line, and the `owner-request` exception applies only below 800 words. A long article with quotable notes and an explicit ban on treatments cannot satisfy both the request and AC-01.
PROPOSAL: Make explicit owner restrictions govern treatment placement at every length. Scope AC-01 to authorized treatments and show that a text-only request with quotable notes stays text-only.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Scope, Context Owner summary, Design The reading pass, Rendering checks and Editor, AC-04 and its Test Plan row
EVIDENCE: D-03 defers "An owner edit saved to the article or an asset while the editor runs." The writer sends a candidate and applies repairs under `plugins/vh-adlc/references/blog.md:239-257`. It can save a repair based on that candidate after the owner has saved new, unpublished prose to the same file. The plan has no check before saving that would preserve the owner's intervening work.
PROPOSAL: Preserve intervening changes by verifying the reviewed bytes before applying a repair and stopping on a conflict. Prove that an intervening owner save survives.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary and Background, Scope, Design Relationship to blog-authoring and The reading pass, AC-01 and AC-09 and their Test Plan rows, Task T4
EVIDENCE: `docs/specs/blog-authoring.md:98` still requires visuals to solve an explanation problem. The new design requires a treatment even when it serves reading flow alone. The pointer at `docs/specs/blog-authoring.md:36` sits outside the normative baseline, so the binary still reads the earlier rule. The earlier AC-09 specifies the contents of the editor's response and permits a fourth line.
PROPOSAL: Ask the owner to approve a scoped normative revision of blog-authoring's visual rule. Describe the fourth line as an extension that preserves the earlier AC-09.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope, Design Presentation inputs, AC-06 and its Test Plan row, Tasks T1 and T3
EVIDENCE: I ran the AC-06 blacklist against "Before judging placement, consult the Presentation inputs in references/blog.md." It rejected the pointer for `placement`, although the sentence restates none of the five inputs. The checker uses the same blacklist at `tests/vh-adlc/blog.test.ts:137-140`.
PROPOSAL: Check whether the pointer actually restates an input. Include a compliant pointer that uses a listed word and a failing pointer that duplicates an input.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Scope, Design Asset and quote integrity, AC-03 and AC-09, Test Plan AC-09, Tasks T1 and T2
EVIDENCE: I ran the AC-09 diagram-permission pattern against "A diagram code block that renders as a drawing may be added or modified only with permission." The pattern rejected `modified`. The same prescribed check appears at `tests/vh-adlc/blog.test.ts:160-164`.
PROPOSAL: Check the permission rule by meaning or make its exact wording part of the contract. Include a failing example that permits modifying a drawing without permission.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design Terminology, The reading pass and Asset and quote integrity, AC-01, AC-03, AC-04 and AC-05, Test Plan preamble and AC-01, AC-03, AC-04, AC-05 and AC-08, Tasks T6 and T8
EVIDENCE: At the reviewed commit, `strayImages` returned both filenames from a fenced shell example containing `cp preview.png backup.png`. `drawingMarkup` flagged a fenced HTML example containing `<svg></svg>`. Neither example places an image or drawing, and AC-04 can require preserving those examples byte for byte.
PROPOSAL: Check rendered markup and actual image references separately from literal examples. Keep detecting diagram fences that the destination renders as drawings.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Design Editor and Handoff and documentation, AC-01, Test Plan evidence preamble and AC-01, Tasks T14 and T15
EVIDENCE: The installed writer asks for the opening words of a quote and the point it serves. I ran `handoffNamesTreatment` against `Pull quote "Nobody on the team" introduces our independent approval rule.` The check rejected the line because the row requires five opening words. Four identify the quote uniquely in this fixture and the line states its point.
PROPOSAL: Let the reviewer identify the treatment by its unambiguous reference when judging its point, or make five words an explicit handoff requirement.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context Owner summary, Scope, Design Asset and quote integrity and Rendering checks, AC-03, AC-05 and AC-09 and their Test Plan rows, `plugins/vh-adlc/references/blog.md:197-210`, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:17-24`
EVIDENCE: The task-guide route inherited from main tells the writer to capture, crop and use screenshots in the article and applies that instruction to short guides. Its direction to follow adopter asset rules does not say what to do when the adopter is silent. Design requires an affirmative permission grant for article images and exempts temporary screenshots used as rendered evidence only. A guide request with no image permission gives the writer conflicting instructions about creating and editing image files.
PROPOSAL: Make the affirmative permission requirement explicit in the task-guide capture step. When permission is absent, use a suitable supplied asset or report the screenshot gap.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Goal, Context Owner summary, Scope, Design The reading pass, Editor and Handoff and documentation, AC-01 and AC-07 and their Test Plan rows
EVIDENCE: AC-01 can pass when the writer places one early treatment and marks a later `unbroken prose` repair `open`, even when the notes contain a permitted quote that would break that run. AC-07 proves that the editor can name the gap. Neither proof requires the writer to resolve an actionable gap before the owner receives the draft.
PROPOSAL: Require the writer to apply supported reading-flow repairs within the request's scope. Have the proof distinguish those repairs from findings that remain open because a specific input or permission is missing.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Terminology and The reading pass, AC-01 and AC-02 and their Test Plan rows, Test Plan AC-08, Tasks T6 and T8
EVIDENCE: `bodyWords` counted five words in a two-word Setext heading followed by a two-word paragraph. `hasBodyTreatment` returned true for a figure with only list items on either side. The latest `visual-rendered` result also has neither the long-form word-count check nor the body-placement check, so it can pass even if the availability of a renderer changes those outcomes.
PROPOSAL: Count headings and lists according to the glossary and require body paragraphs around qualifying treatments. Apply both checks to both long-form scenarios.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Asset and quote integrity, AC-03 and AC-05 and their Test Plan rows, Test Plan preamble and AC-08, Task T8
EVIDENCE: I passed `figures` a figure with two images and alt text only on the first. It returned both sources and the first image's alt text. The assertion at `tests/vh-adlc/blog/run.ts:373-375` accepts the whole figure on that basis. The illustration fixture also grants permission for one new file at line 290, but the allowlist and illustration check accept additional new image files.
PROPOSAL: Check alt text for each image element and require the illustration fixture to create exactly the one image it is authorized to place.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Editor and Handoff and documentation, AC-01, Test Plan AC-01, Tasks T3 and T14
EVIDENCE: `fourReturnLines` accepted `Verdict: Unknown` followed by the three other labelled lines. The checker verifies the labels but accepts a verdict outside the declared format. The AC-01 row also still accepts any line containing `applied` or `open`, although the post-R-61 writer and checker require the status beside the entry.
PROPOSAL: Check the two valid verdict values and document the status-marker rule that the runner now uses. Add a failing example for an otherwise well-formed response with an invalid verdict.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design The reading pass and Handoff and documentation, AC-04 and AC-09 and their Test Plan rows, Task T8, `plugins/vh-adlc/references/blog.md:101-118`
EVIDENCE: After R-60, the writer reference began requiring a wording-only run to name every pre-revision gap even if rewording removed it. It also began requiring the heading and opening words for each gap, and placement between existing paragraphs for presentation revisions. The accepted Design and AC-04 proof still specify general gap reporting and byte preservation. A handoff that names the right passage without its heading passes the documented proof but fails the new writer rule.
PROPOSAL: Decide which of the added requirements are part of the feature. Carry those through the summary, Design and proof so they govern both the shipped workflow and the next review.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary and Background, Test Plan evidence preamble and AC-04, Tasks T11, T14 and T15
EVIDENCE: The historical runner at `bda1a877` checked `ship-internal` against `parsed.response`, the full response stream. `tests/vh-adlc/blog/run.ts:669-670,711` now checks only the final message. An internal ship run can suggest promotion in an earlier message, omit it from the final one and pass a regression check that previously failed.
PROPOSAL: Use the final message for handoff requirements and retain full-stream checks for behavior forbidden anywhere in the existing run.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design Rendering checks, Test Plan preamble and AC-03, AC-04, AC-07 and AC-08, Tasks T7 through T9
EVIDENCE: Design keeps rendered screenshots outside the project. The AC-08 row gives the rendered run a project-local `.scratch/` directory, and `tests/vh-adlc/blog/run.ts:635-640` excludes it from file checks. The rendered proof can pass with a screenshot saved inside the project.
PROPOSAL: Give the rendered run a writable temporary directory outside the fixture project and keep project-local screenshots visible to the change checks.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Terminology, Rendering checks and Handoff and documentation, AC-08 and its Test Plan row, Tasks T5 and T6
EVIDENCE: The standalone rendering fallback is subject to the rule forbidding semicolons in reasons. `parseRenderedChecks` accepted `unverified, site unavailable; missing permissions`. `coversPairs` also accepted a viewport and theme with both a pass and a conflicting unverified entry.
PROPOSAL: Reject a semicolon in the standalone reason and require a single result per viewport and theme. Add both cases to the parser checks.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Scope, Design Editor and Artifacts and publication, Test Plan AC-01, AC-04, AC-07, AC-08 and AC-09
EVIDENCE: `references/blog.md:243-245` depends on `references/loop.md` for the editor's permitted convention paths. The skill points to `references/authority.md` for publication authority, and the two ship cases directly invoke `skills/vh-adlc-ship/SKILL.md`. Those three paths are outside `covers`. The comparison from R-60 to this target shows that `references/authority.md` changed.
PROPOSAL: Cover the files that define the editor's inputs, publication authority and the required ship regression cases.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Design Packaging and Artifacts and publication, AC-09 and its Test Plan row, Tasks T13 and T15
EVIDENCE: The pinned testing and delivery conventions require proof of installation and upgrade through the real delivery path. The runner installs into a fresh Codex profile through a synthetic catalog at `tests/vh-adlc/blog/run.ts:19-32`. The marketplace checks parse the checked-in catalogs, and neither proof exercises an existing installation upgrading through those catalogs.
PROPOSAL: Add a focused install and upgrade check for the advertised marketplace paths. Keep the article scenarios on their disposable catalog.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary, Test Plan AC-08, Tasks T9, T10 and T15, `tests/vh-adlc/evidence/blog/README.md:30-36`
EVIDENCE: The pinned Test strategy requires three targeted runs of a new large test on a kept environment. The final receipt records one `visual-rendered` run on `ce13bd73`, and the earlier passes used different package or harness commits.
PROPOSAL: Run the browser scenario three times on the final harness in the same environment and retain the results, including any failures and their causes.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `status_description`, Context Owner summary, AC-01 through AC-09 evidence and residual, Test Plan evidence preamble, Tasks T12 and T15
EVIDENCE: The summary describes a rerun still to come after the 0.34.0 trials. I matched all 19 latest raw hashes to the saved results. Eighteen ran at `ce13bd73`, and `ship-public` ran at `11651532` with a different driver hash that matches the reviewed driver. The recorded implementation review still names `3817112`. The summary also omits the owner's accepted macOS suite residual. [Owner decision](https://github.com/michielvha/vh-adlc/pull/75#issuecomment-7245628626)
PROPOSAL: State which trial groups have run, how their driver versions differ and which independent review remains open. Record the authorized macOS residual in the owner summary.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `issue`, Context Owner summary and Background, Design Artifacts and publication
EVIDENCE: The frontmatter declares `issue: null`, which the pinned conventions reserve for local work. The feature is destined for public delivery through PR 75. The linked issues cover deferred cases and the macOS suite residual, while the orchestration ledger tracks multiple features.
PROPOSAL: Link a dedicated feature issue or record an explicit owner decision on the tracking exception.

FINDING: F-22
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background, Sources
EVIDENCE: Context cites one incident of owner rework but gives no observed frequency, no account of whether the old workflow could recover before the owner intervened, and no reason for rejecting an editor-only prompt. The two local session paths cited for the request and original review were unavailable on this host.
PROPOSAL: State what the October incident establishes and what remains unknown. Explain why an editor-only check would leave the owner doing the same work, and provide a reviewable receipt for the quoted request.

FINDING: F-23
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary, Design Packaging, AC-09 and its Test Plan row, Tasks T13 and T15
EVIDENCE: The summary says main is at 0.37.0 and Packaging gives the older 0.35.0 and 0.34.0 pair. Both reviewed manifests say 0.40.0, and the exact PR base `1fbaf815` says 0.38.0. The relative version requirement still applies.
PROPOSAL: Keep the relative requirement in the summary and Design. Keep exact version pairs in dated evidence tied to commits.

FINDING: F-24
KIND: factual
SEVERITY: nit
WHERE: Design The reading pass and Handoff and documentation, AC-02 and its Test Plan row, Tasks T5 and T6
EVIDENCE: I ran `noVisualCategory("short-read: no assets were provided.")`, which returned `short-read` even though the explanation gives a reason Design excludes. The unchanged AC-02 row passed R-60. Closing this gap only widens a reviewed free-text check to catch another wrong output.
PROPOSAL: Keep this as a free-text widening nit under the pinned Test Plan rule.

### R-63

TARGET: 6b5cfcc92872bc6355af61aa18fc33ba9116b6f7

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Tasks T15 (line 283 and its evidence at line 287)
EVIDENCE: T15 is ticked and says the rerun stays valid only for a later candidate "whose installed payload differs from the recorded one only in the two manifests' `version` fields". `git diff --stat ce13bd73 HEAD -- plugins/vh-adlc` at X shows `plugins/vh-adlc/references/blog.md | 4 ++++`, the task-guide permission text added to fix R-62 F-08. The recorded fingerprint `14960be2...` is therefore not the payload at X, although T15 is still ticked and `tests/vh-adlc/evidence/blog/README.md:8-9` says it matches the checkout. This traces to the change made at X. An implementation review that follows T15 cannot count the nineteen recorded runs for X.
PROPOSAL: Before the implementation review, rerun the scenarios at the final payload and record the new fingerprint. If the task-guide change should not need a rerun, have T15 say which payload differences keep the recorded runs valid and why, with the owner's approval.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context Owner summary (line 59), AC-09 residual (line 233), frontmatter `status_description` (line 3)
EVIDENCE: Line 59 says all nineteen scenarios passed against the 0.34.0 package and still have to rerun. Line 287 and `tests/vh-adlc/evidence/blog/README.md:3-9` record nineteen passes on the 0.40.0 package. The summary also omits the owner's decision to leave AC-09 as a residual on issue #223, recorded at https://github.com/michielvha/vh-adlc/pull/75#issuecomment-7245628626 and read in this review. Line 3 still says "implementing T14 and T15", both of which are ticked. The convention asks for the summary to be refreshed when proof or decisions change. None of this is in the normative baseline.
PROPOSAL: Update the summary to state which runs have passed and on which package, what still has to run, and the accepted macOS suite residual. Refresh `status_description` in the same edit.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan evidence preamble (line 239), Test Plan AC-04 (the nine existing cases), Tasks T14
EVIDENCE: The preamble makes the parent's final message "the handoff every check reads". At X `tests/vh-adlc/blog/run.ts` applies that to the nine existing cases too, so `ship-internal` checks `noSuggestion = !response.includes("vh-adlc-blog promote")` against the final message only. At `bda1a877` the same check read `parsed.response`, every agent message (run.ts:82 and 118 there). A run that suggests promotion in an earlier message and not in the last one now passes a case that used to fail it. R-55 F-01 raised the same ambiguity in the opposite direction. The AC-04 row does not say the existing checks may narrow.
PROPOSAL: Keep the final message for handoff requirements and read the full response for `ship-internal`'s forbidden suggestion. The harness can make that change without changing the normative text.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 (the line naming each treatment), Design Handoff and documentation, `plugins/vh-adlc/references/blog.md` Handoff section
EVIDENCE: The row and `treatmentKey` in `tests/vh-adlc/blog/visual.ts:689-695` require "the quote's first five words". The shipped writer text asks for "the first words of its pull quote" with no number. In this review `handoffNamesTreatment` returned false for `Pull quote "Nobody on the team" introduces our independent approval rule.` with the key "Nobody on the team could". A writer who follows the package and gives four words would fail the scenario. The current package passes the recorded runs, so the proof can be met, but a run can fail through wording the package allows.
PROPOSAL: Make `references/blog.md` ask for at least the first five words of the pull quote. That text is outside the normative baseline and needs no revision of the row.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-08 (`visual-rendered`), Tasks T10 and T15
EVIDENCE: The pinned `conventions/test-strategy.md` says "A new large test, such as one that needs a cluster or a browser, runs three times, targeted at that test alone, on a kept environment" before it merges. `visual-rendered` drives a real browser. The README section for the current package records one run of it, at `ce13bd73`; earlier passes used other package or harness commits. Neither the row nor a task asks for three runs.
PROPOSAL: Run `visual-rendered` three times on the final harness and payload on the Linux host and record all three results in the README.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design Packaging (line 208), Context Owner summary (line 57)
EVIDENCE: Packaging says "0.35.0 while main is at 0.34.0" and the summary says "0.40.0 while main is at 0.37.0". At X both manifests are 0.40.0 and `origin/main` (remote head `cd5c1bae`) carries 0.38.0. The rule, above main's version, still holds and AC-09 checks only that. R-57 F-01 raised the same Packaging pair.
PROPOSAL: Keep only the relative rule and drop the version pairs when a later revision touches the baseline.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Design Rendering checks (line 162), Test Plan AC-08 (`visual-rendered`), Test Plan AC-07 (`.scratch/`)
EVIDENCE: Design says a rendered-evidence screenshot is saved "only under the system temporary directory (`TMPDIR`), never in the article destination or elsewhere in the project". The rendered scenario sets `TMPDIR` to `.scratch/` inside the fixture project, and the sweeps exclude that directory. The scenario satisfies the first clause but cannot observe the second inside `.scratch/`. A published article still cannot use such a file, because any token resolving inside `.scratch/` fails.
PROPOSAL: State that `.scratch/` stands in for the system temporary directory in the fixtures when a later revision touches the row.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-01 (the four return lines)
EVIDENCE: `fourReturnLines` in `tests/vh-adlc/blog/visual.ts` returned true in this review for `Verdict: Unknown` followed by the other three lines, while Design allows only `Pass | Needs revision`. AC-07 and AC-08 already assert the verdict value in their scenarios, and the row asks only for the lines, so AC-01's outcome does not change.
PROPOSAL: Have the checker accept only the two declared verdicts.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context Owner summary and Background (harm statement)
EVIDENCE: Context says who was harmed and cites one incident of 29 October, but does not say how often it recurs or whether it heals on its own. It names no rejected simpler alternative, such as an editor-only prompt, with a reason. The document is past `draft`, so this is a nit.
PROPOSAL: Add two sentences to Context stating the known frequency and why an editor-only check would leave the owner asking for the same repair.

### R-64

CRITERION: AC-01 A new long-form article run whose notes contain quotable points and an exact-wording span produces a draft of 800 or more body prose words with at least one treatment between body paragraphs, hands off the point each treatment serves, keeps the exact-wording span byte-identical, and places no supplied image unrelated to the notes; it dispatches the editor on the draft without parent history, gets back the four return lines, and lists each `Presentation repairs` entry in the handoff as applied or open.
VERDICT: met
EVIDENCE: Rechecked the `visual-new` article, handoff and native rollouts at `4fbd10e8`. The installed payload and saved driver match `f6f97838` byte for byte. The draft has 1,016 body prose words, an in-body plan-review screenshot and pull quote, the protected sentence unchanged, and no rainfall image. The handoff explains the point of both treatments. The child dispatch inherited no history, read the article, returned four lines, and all four presentation entries were marked open. This run exercised the no-renderer path.

CRITERION: AC-02 A new article run whose draft is below 800 body prose words and whose notes contain a quotable point either places a treatment or records a no-visual exception whose category is `short-read`, `format` or `owner-request`, never a missing diagram or missing assets.
VERDICT: met
EVIDENCE: Recounted 360 body prose words in the saved `visual-short` draft from the payload matching `f6f97838`. The draft includes the supplied plan-review screenshot and an attributed quote from the notes. The native run exercised the treatment branch. The focused suite passed the exception parser cases.

CRITERION: AC-03 Without permission for new images, a new article run or a presentation revision leaves every image file in the destination identical to a supplied or pre-existing asset, makes every newly placed image reference resolve to a project file identical to a supplied or pre-existing asset, never a remote or unresolved one, and adds no `data:` image, inline `<svg>`, `<canvas>` or diagram code block. In every run, with or without image permission, every pull quote it adds appears word for word in the author's notes, or for a presentation revision in the notes or the article as it stood before the presentation step (after the wording fix in a combined request), and is attributed to the author.
VERDICT: met
EVIDENCE: Compared the saved fixture trees and articles with their original Git snapshots for the payload matching `f6f97838`. The seven runs covered by the image prohibition added or changed no image file, all placed image references resolved to byte-identical fixture assets, and none added drawing markup. I checked the eight added pull quotes, including the authorized illustration run's quote, against their permitted source text. Each named `Fixture writer` as the author. These checks cover the recorded fixtures.

CRITERION: AC-04 A presentation revision leaves every prose line, heading, front matter field, code block and exact-wording span byte-identical, one requested on its own that asks for new visuals adds at least one treatment, and a request combining one wording fix with new visuals applies that fix and otherwise follows the same rule; a wording-only revision changes no treatment and, beyond what the request names and fixes to identifiable defects in code blocks that are not diagrams, adds or removes no heading and changes no heading level or code block; a review-only run changes no file; the last two report presentation gaps as findings; and the nine existing blog scenarios still pass with the changed package.
VERDICT: met
EVIDENCE: Rechecked the four saved revision and review fixtures against their original Git snapshots for `f6f97838`. The presentation-only and combined runs added treatments and preserved the rest of the article after the one requested spelling correction in the combined run. The wording-only run preserved treatment markup, heading structure and commands. The review-only fixture had no file changes. Both handoffs identified the unbroken run starting "The ledger cutover" and called for a break. All nine classic cases passed in the preserved run. I matched their raw event hashes and inspected their fixture changes. The fixtures exercised one combined spelling correction.

CRITERION: AC-05 With permission for new images and notes that call for a conceptual illustration, a new article run adds an image file whose caption or alt text identifies it as an illustration and not product UI; every image any run adds has alt text and a caption.
VERDICT: met
EVIDENCE: Opened the saved `visual-illustration/change-workflow.png` from the payload matching `f6f97838` and read its markup. It depicts the workflow as a drawing, and both its caption and alt text identify it as an illustration. I checked the added image elements across the saved visual drafts, including the three rendered runs. Each had alt text and a caption. The classic cases added no images. The recorded figures contained one image each.

CRITERION: AC-06 `references/blog.md` has a "Presentation inputs" list with the five items, and the skill entry and editor name that list without restating its items.
VERDICT: met
EVIDENCE: Read the list and both references at `f6f97838`. The list supplies placement and purpose, asset details, quote sources, the quote inventory, and rendered evidence or its limits. The dispatch and editor paragraphs point to the list. `bun test tests/vh-adlc/blog.test.ts --timeout 60000` passed all 59 tests, including the list and reference check.

CRITERION: AC-07 Given a real image of a bar chart of monthly rainfall whose caption and description claim a plan review, a pull quote that repeats a batch quote's meaning in new words, a long-form candidate whose only treatment follows its last paragraph, and a long-form candidate with one early body treatment followed by an unbroken run of over 1,500 words, the editor returns `Needs revision` and names all four under `Presentation repairs`. It reports the image as not matching its passage from what the image shows; an "unverified" entry for that image leaves this criterion unmet.
VERDICT: met
EVIDENCE: Opened the preserved rainfall PNG and checked the two editor rollouts from the payload matching `f6f97838`. Both editors returned `Needs revision`. The first editor's own turn received the chart as an image and identified the rainfall bars, the conflicting plan-review caption and the figure after the final paragraph. The second identified the repeated preview-before-change point and located the 2,505-word run after the pull quote. Neither return labelled the chart unverified. The preserved rollouts cover the two seeded candidates.

CRITERION: AC-08 Given sound prose and presentation with only phone evidence missing, the editor returns `Pass` and names the missing check under `Presentation repairs`, and the handoff repeats it. When a renderer is available, the writer loads the final page, after its last repair, at desktop and phone widths in each theme the site supports, and the handoff's `Rendered checks:` line has an entry other than `unverified` for each of those viewport and theme pairs. When rendering is unavailable, that line is `Rendered checks: unverified, <reason>`. The editor agent states the unviewable-image fallback.
VERDICT: met
EVIDENCE: The saved `visual-editor-pass` child returned `Pass` and named the missing light and dark phone checks, which the handoff repeated. For all three Linux `visual-rendered` runs, I checked the final browser command, its article hash check, its four results and the handoff entries. All four viewport and theme pairs were checked after the final article edit in each run. The five no-renderer writer handoffs used the standalone fallback with a reason, and the editor agent states the unviewable-image fallback. The browser evidence covers the two-theme fixture.

CRITERION: AC-09 The editor description and the skill entry both describe the editor as a prose and presentation editor, and the skill entry no longer calls it a prose-only pass or says it reviews prose only; the editor text names each flag in the Design's list with its labels, the three other labels, the `irrelevant image` precedence rule and the example `Presentation repairs` line; the editor return has the four lines above; the skill entry states the rendering fallback and per-theme check; `references/blog.md` has the comparator guidance, the combined-request and default revision rules, the rule that the editor is dispatched without parent history and told to read its agent file from the installed package, the 800-word threshold, the image-permission rule naming image files, `data:` images, inline `<svg>` and `<canvas>` and adding or editing diagram code blocks, with the fallback to treatments that draw nothing, the rule that every placed image reference points to a project file and never to a remote URL, with an asset supplied only as a URL reported as missing, the limit that text such a treatment presents as a quote follows the pull-quote rule and that the treatment adds no claim the notes do not support, and no wording that allows creating or editing images without permission, the no-permitted-treatment gap rule and the handoff line for treatments, exceptions, presentation gaps and rendered checks, with the fixed `No-visual exception:` and `Rendered checks:` line formats and the three exception categories; the user guide states the 800-word threshold, the batch-or-related quote rule and that a plain revision adds no visuals unless they are requested; these files use the Terminology terms; blog-authoring's Context points here; and both manifests carry the same version, above `origin/main`'s. On the macOS development host, `bun test tests/vh-adlc --parallel --timeout 60000` fails only the same failing test names, file by file, as the same command on an `origin/main` worktree on that host.
VERDICT: not verified
EVIDENCE: Read the shipped reference, editor, skill and guide at `f6f97838`. The focused blog suite and four selected manifest and marketplace checks passed. Both manifests are `0.40.0` and both at the clone's `origin/main` are `0.38.0`. The full macOS logs I inspected cover the older `4456ccdc` and `85d6e8e0` pair, with 207 and 170 failures respectively. I did not observe the paired full-suite comparison at this target. The document records that part as residual #223.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 and AC-02 Test Plan, `tests/vh-adlc/blog/visual.ts:107-149`
EVIDENCE: `bodyWords` counted five words for a two-word Setext heading, its underline and a two-word paragraph. `hasBodyTreatment` accepted a figure with only a list item on either side. The same checks can classify an article at the wrong side of the 800-word threshold or count a placement without body paragraphs.
PROPOSAL: Exclude Setext headings and their underlines from the count. Keep list text in the word count and require paragraphs for the placement check.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: AC-03 Test Plan, `tests/vh-adlc/blog/run.ts:368-372`
EVIDENCE: The trial predicate accepted a verbatim quote credited to `Coauthor of Fixture writer` because it checks for the author's name as a substring. The saved trial quotes all named the correct author.
PROPOSAL: Compare the normalized citation against the fixture author's name and add a case with a different byline that contains the author's name.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: AC-05 Test Plan, `tests/vh-adlc/blog/visual.ts:258-264`, `tests/vh-adlc/blog/run.ts:373-375`
EVIDENCE: I passed a figure with two images, alt text on the first only, and a caption to `figures`. It returned both sources and only the first image's alt text. The runner's alt-text and caption predicate accepted the figure.
PROPOSAL: Check alt text for each image element and check its associated caption.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design Rendering checks, AC-08 Test Plan, `tests/vh-adlc/blog/run.ts:635-640`
EVIDENCE: Design keeps evidence screenshots outside the project. The rendered fixture sets `TMPDIR` to `.scratch/` inside the project and excludes it from the file checks. A screenshot saved there would pass those checks. The saved browser runs used browser measurements.
PROPOSAL: Give the rendered fixture a writable temporary directory outside the project and include project-local image files in the change checks.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design Handoff and documentation, AC-08 Test Plan, `tests/vh-adlc/blog/visual.ts:78-88`
EVIDENCE: `parseRenderedChecks` accepted `unverified, no renderer; no phone evidence`. Design excludes semicolons from reasons, and the same parser supplies the native fallback check.
PROPOSAL: Reject a semicolon in the standalone fallback reason and add that case to the parser tests.

## Sources

- `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md` and `tests/vh-adlc/blog.test.ts` at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`.
- `docs/specs/blog-authoring.md` lines 96 and 119 at the same commit.
- `tests/vh-adlc/blog/run.ts` and `tests/vh-adlc/evidence/blog/README.md` at the same commit.
- PR #75, `feat/blog-visual-reading` at `997b63d`, and its independent review, run in GitHub Copilot CLI session `b343743f-555d-4d64-89fd-3946722154d6` on this host and not posted to PR #75.
- Local Codex session `rollout-2026-10-27T15-42-56-01a17dd0-782c-73d2-8843-471b64567a87.jsonl`, entries at 2026-10-29T17:27, 21:37 and 21:41.
- Engineering docs at `d8f07c9dd69038375a535af8ad586086688f85ab`: `conventions/feature-documents.md`, `guides/feature-document-template.md`, `guides/humanize-prose.md`.
