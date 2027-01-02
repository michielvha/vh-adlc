---
status: complete
status_description: "Complete: implementation review R-4 met every criterion and ran the live trial. Its four findings are follow-ups in issue 540. It is released together with the change of pull request 535."
issue: https://github.com/michielvha/vh-adlc/issues/518
branch: feat/public-guide-standards
goal: "New diagrams in public guides and articles are draw.io diagrams with icons and outlines, and published examples show versions that were looked up on the day they were handed over."
covers:
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/references/docs-impact.md
  - plugins/vh-adlc/references/diagram.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/specs/blog-visual-reading.md
  - tests/vh-adlc/blog.test.ts
  - tests/vh-adlc/public-guides/
---

# Plan: Public guide standards

Two writing rules for public documentation: how a new diagram is made, and how a version gets into an
example. They are text in the plugin's instructions, with one trial script. The plugin gains no setting,
script or command.

## Context

### Owner summary

A public guide written with the plugin had two faults. Its diagrams were Mermaid, although the site wants
draw.io diagrams with icons and outlines. Its workflow example used old versions of two GitHub actions,
written from memory.

After this change, a new or replaced diagram in a public guide or article is drawn in draw.io, with an icon
for each component and an outline around each named platform. Mermaid is used only when you, or the
project's own instructions, ask for it. READMEs and internal documents may use Mermaid as before, and
existing diagrams stay as they are until someone asks to convert them.

Creating images still needs your permission, as today. Without permission, or on a machine where draw.io
cannot run, the writer reports the missing diagram and draws nothing in its place. You will therefore
sometimes get a guide without a diagram, and a note saying why. A line in a project's instructions that only
says where images are kept is not permission. To get diagrams without asking each time, write for example "Add
a diagram where it helps the reader." in those instructions.

Every version in a new or changed example, in a README too, is looked up at its official source on the day
the work is handed over. The writer uses the newest stable version, runs the example with it where it can,
and gives you one line per version with the source, the date and whether the example ran. An older version
needs a reason, and a failed lookup is named. Outdated versions in wording you asked to keep, or in text about
a past release, are reported, never changed.

The rules cover articles, ordinary documentation edits, and features that write public documentation. The
independent article editor and the feature reviewer check that they were followed. The editor cannot go
online, so it checks that each version line is there and matches the example, not that the version is right.

Two things to know before you accept:

- The shared documentation convention recommends Mermaid for small diagrams. For public pages this rule
  takes precedence. That convention lives in another repository and is not changed here; a one-line correction
  there is a sensible follow-up.
- vh-adlc's own guides use Mermaid today. Those diagrams stay, but a new one in a guide would be draw.io,
  unless this repository's instructions say otherwise.

This merges after the other pending change to the same article instructions, on images that could not be
viewed ([issue 204](https://github.com/michielvha/vh-adlc/issues/204)).

The feature is built. A review of the code found five points, and this revision covers them. It needs your
acceptance again. What changes for you:

- Onboarding that writes a public guide follows the diagram rule too. A README still follows only the version
  rule.
- Mermaid that you ask for does not need draw.io, and a diagram without a provider needs no provider icons.
- The article editor no longer checks internal documents for these two rules.
- The live trial also asks for a guide without a word about images, and its script refuses more wrong results.

Two independent reviews raised fourteen points, and most are now covered. Four suggestions were declined:

- Rules for edits you save while the writer works. They belong to issue 204.
- An automatic check that a diagram image comes from its draw.io file. Whoever runs the trial compares the two.
- Telling apart two releases that are the same code.
- A label per example on each version line. The file name and the version are enough.

No reviewer has read the text of this revision. The first live trial passed; the changed one still has to run.

The planned checks are tests of the instruction text and one live trial that writes three short guides.
Acceptance authorizes building this on a feature branch. Merging and releasing need their own approval.

### Background

Harm: readers copy an outdated example into their own projects, and the owner has to find and redo diagrams
after the guide is written. Both faults reached a public guide, as issue 518 records. Neither heals on its
own. The simplest alternative without machinery is rule text, and that is this design. Leaving it to each
adopter's instructions would cost nothing here, but it leaves every adopter to find the same faults first. A
script that checks versions was rejected: it would need a parser for every kind of example.

State at `bcc1e027`:

- `plugins/vh-adlc/references/diagram.md:19-28` asks for an icon on every component and an outline on a cloud
  boundary. Nothing in `blog.md`, `docs-impact.md`, `lifecycle.md`'s documentation row or the implement
  and ship skills sends a writer there.
- `plugins/vh-adlc/references/blog.md:135-145` names Mermaid only as a drawing that needs image permission. With
  permission the writer uses "the host's image capability".
- The writer also reads `conventions/documentation.md` at the pinned revision
  `vhco-pro/docs@bccc0899`, whose line 117 says: "Use Mermaid for a small source-controlled diagram when a
  diagram improves the explanation". This contradicts what issue 518 asks for on public pages.
- No instruction asks for a version lookup. `blog.md:70-76` covers only claims about the product's own release.
- `plugins/vh-adlc/references/lifecycle.md:70` sends an ordinary documentation edit to the "Documentation or a
  convention" row, which loads neither `blog.md` nor `docs-impact.md`.
- The implement skill runs `docs-impact.md` for each task only when the repository declares documentation
  roots (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:32-37`).
- The blog editor has only `Read`, `Grep` and `Glob`
  (`plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:4`).
- A reviewer started by command receives the text of `vh-adlc-reviewer.agent.md` in its prompt and no path to
  the plugin (`plugins/vh-adlc/scripts/loop/cli.ts:59-85`), so its check has to stand in that file.
- The diagram export helper accepts a run without provider assets
  (`plugins/vh-adlc/skills/vh-adlc-diagram/scripts/export.ts:87`), so a small flow needs no change to it.
- draw.io Desktop 32.7.4 cannot start inside the macOS boundary of the review route: an export under
  `sandbox-exec` with a write-deny profile ended with "Failed to initialize sandbox". The same export with
  `--no-sandbox` wrote the SVG. The live trial needs this to be runnable by the reviewer.

Native feature check: draw.io diagrams and version lookups use tools the harnesses and the plugin already
have. This design adds no harness capability.

## Scope

In scope: the two rules in `blog.md`; pointers to them from `docs-impact.md`, `diagram.md`, `lifecycle.md`
and the implement and ship skills; the checks in the blog editor and the implementation reviewer; the user
guide; a pointer in the Context of `blog-visual-reading.md`; contract tests, one live trial and the plugin
version.

Out of scope:

- Converting existing diagrams, in this repository or an adopter's.
- `conventions/documentation.md` in `vhco-pro/docs`. Design says which rule wins for public pages.
- The documentation drift, documentation truth and maintenance operations. They correct existing text, and
  their selected fixes keep their own rules.
- A setting, a version-checking script, or a change to the export helper or the binary.

Not handled: a version that goes out of date after the handoff, because the rule applies on the day the
work is handed over.

## Design

### Terms

| Term | Meaning |
| --- | --- |
| Public documentation | Articles, guides, reference pages and READMEs written for the people who use a product, on a site or in a repository. Specs, investigations, maintenance records, contributor notes and agent instructions are internal documents. |
| Version line | The handoff line that records one version in an example: what it is, where it was looked up, when, and whether the example ran with it. |

The version rule covers all public documentation. The diagram rule leaves out READMEs: issue 518 asks for
guides and articles, and GitHub renders Mermaid in a README.

### Diagrams in public guides and articles

`blog.md` gains this subsection directly after `### Asset and quote integrity`:

> ### Diagrams in public guides and articles
>
> This rule covers every new or replaced diagram in an article, guide or reference page for a product's users,
> whichever procedure writes it. A README and internal documents, such as specs, investigations and contributor
> notes, may use any format.
>
> Make the diagram through `skills/vh-adlc-diagram/SKILL.md`, including a small flow, a sequence or a CI
> handoff: draw.io source, an official mark or functional icon for each component, and an outline for each
> named platform boundary. First look for a maintained diagram image that was supplied or is already in the
> project, and reuse it unchanged if it fits. Place the SVG from the complete exported bundle in the page and
> keep its draw.io source where the project keeps such files. Keep the evidence brief out of the published
> site.
>
> Use Mermaid or another diagram code block only when the owner's request or the adopter's own instructions
> ask for it. General advice in the shared conventions is not such a request, and a site that can render
> Mermaid is not one either.
>
> The image permission under Asset and quote integrity still applies, whatever the format. An accepted feature
> document gives it only for a diagram that it names, in the place it names. An instruction that only says where
> images or their sources are kept is not permission. One such as "Add a diagram where it helps the reader." is
> permission. Without permission, draw no diagram in any format. Do the same when a draw.io diagram cannot be
> made, because a prerequisite of the diagram procedure is missing or its export fails. Provider assets are a
> prerequisite only for a diagram that shows that provider, and a code block that was asked for needs no draw.io.
> If no image can be reused either, report the missing diagram as a presentation gap, with the reason.
>
> Leave an existing diagram in its format unless the request asks to convert or replace it. Correcting a label
> or a step in it is not a replacement.

The permission rule and this rule answer different questions. Permission decides whether a drawing may be
made; this rule decides its format. An adopter's instruction to use Mermaid settles the format and, as a
request for a drawing, also gives the permission.

The live trial at `1c995504` failed because the rule did not say which project instructions give permission. Its
project has the line "Put page images in `docs/images/`, with the source of a diagram beside its image." The
request mentioned no image, and the writer drew a diagram and named that line as its permission. Many projects
have such a line, so the trial keeps it.

### Versions in published examples

`blog.md` gains this section directly before `## Write a task guide`:

> ## Versions in published examples
>
> This rule covers every new or changed example in public documentation, READMEs included, whichever procedure
> writes it. It applies to each version the example names: an action, package, tool, image or runtime. A label
> that names no version, such as `ubuntu-latest`, needs no lookup.
>
> Look each version up at its registry or release page on the day of the handoff or, for a feature task or
> shipping edit, the day it is committed. Never write one from memory. Use the newest stable release, or the
> newest long-term support release where the project has such a line, and run the example with it when you can.
> Use an older version only for a stated reason, such as a failed run with the newest one or an adopter's
> instruction. If the lookup fails, use the version the project's own files use, or leave the example out and
> report the gap.
>
> Give the owner one line for each version:
>
> `Version: <name> <version>; <source URL or none>; <date>; <run or unverified: reason>`
>
> When the example names a selector such as `v7`, `22.x` or a digest, write it and the release it stands for:
> `v7 = v7.0.1`. `unverified` means that the lookup or the run did not happen, and the reason says which. Add
> `; older: <reason>` when the lookup shows a newer release than the one used.
>
> An ordinary documentation edit puts these lines in its report. A feature task puts them in the feature
> document, in its `Evidence:` text. A shipping edit has no task, so it puts them in the message of the commit
> that makes the edit. Both list them under the name of the file that holds the example, and name there the
> request or instruction behind a new diagram code block.
>
> Report an outdated version in protected copy or in text about a past release, and do not change it. The
> product's own pending release gets no version line: the launch-draft rule under Write and check covers it.

In a revision, only an example that the run changes for another reason, or that the request names, gets the
lookup. An outdated version in that example is a defect the revision may fix. Other examples stay
untouched, so the revision rules keep their meaning.

### One home, and how each route reaches it

The two rules exist only in `blog.md`. Every other file names them and links there:

| Route | What brings the writer to the rules |
| --- | --- |
| Article, guide or product copy | `vh-adlc-blog` already reads `blog.md`. |
| Ordinary documentation edit | The "Documentation or a convention" row in `lifecycle.md` gains: for public documentation, follow the diagram and version rules in `references/blog.md`. |
| Bootstrap or onboarding | Its row in `lifecycle.md` gains: for a public guide, article or reference page, follow both rules in `references/blog.md`; for a README, only the version rule. |
| Documentation found by a code change | `docs-impact.md`, under authorized updates, gains the same sentence. |
| Feature task or shipping step that writes public documentation | The `## Documentation impact` sections of the implement and ship skills gain the same sentence, stated to apply with or without declared documentation roots. |
| A direct diagram request | `diagram.md` gains two sentences: `blog.md` decides when public documentation gets a diagram and in which format, and a small flow, sequence or CI handoff follows the same icon and outline rules, with no provider asset when it shows no provider. |

Each pointer to the diagram rule also names the image permission under Asset and quote integrity, which that rule
needs. These routes take only these rules from `blog.md`, not the article workflow around them, and the pointer
sentences say so.

### Who checks

The writer gives the blog editor the version lines and the request or instruction behind any diagram code
block. `## Independent edit` in `blog.md` adds both to what the writer supplies, and `## Handoff` adds the
version lines to what the owner gets.

The editor's instructions gain one paragraph. Its checks apply only to public documentation, never to an internal
document. Outside a README, a new or replaced diagram in a code block that
the supplied request or instruction does not ask for is an `other` entry under `Presentation repairs`. A
corrected label or step is neither new nor replaced. A new draw.io diagram with a component without an icon or
a named platform without an outline is an `other` entry too, but only when the editor could view the image. One
it could not view is `unverified image`, as today. For each version in a new or changed example, the editor
compares the version line with the example and reports a missing or different one under `Exceptions`. It says
nothing about whether a version is the newest, because it cannot look one up. An `other` entry or exception
from this paragraph makes the verdict `Needs revision`. It adds no label and no return line.

The reviewer's `## An implementation review` section gains one paragraph with the check itself, because a
reviewer may not have the plugin's other files. When the reviewed change adds or changes public documentation,
the reviewer looks in the feature document's `Evidence:` text and in the messages of the reviewed commits. It
compares each version in a new or changed example with the version lines given there for that file, and reports
a missing or different one. Outside a README, it reports a new diagram code block without a named request or
instruction as unverified, not as a breach, because it cannot see the owner's conversation. Both are
`should-fix` findings outside the criteria: they inform the owner and send nothing back. It does not look
versions up.

Neither the editor nor the reviewer asks for a version line for the product's own pending release.

### What this changes in the blog-visual-reading spec

[blog-visual-reading](blog-visual-reading.md) stays the authority for presentation, except for one sentence
under its Asset and quote integrity. This document supersedes "With permission it uses the host's image
capability inside the authorized destination". The sentence in `blog.md` becomes:

> With permission, make a diagram as Diagrams in public guides and articles says and any other image with the
> host's image capability, inside the authorized destination.

Everything else there stays: the image permission rule and its list of drawings, the treatment and its
definition, the revision kinds, the five presentation inputs, the labels and the four-line return. Its Context
gains one paragraph that points here and names the superseded sentence. Context is outside its normative
baseline, so its status and reviews do not change.

### Order with issue 204

`docs/specs/blog-image-gaps-and-owner-edits.md`, at `c4d7a6ad` on `feat/blog-image-gaps-and-owner-edits`,
waits for renewed acceptance. It overlaps with this feature in these files:

- `blog.md`: it adds a subsection at the end of `## Write and check` and sentences to `## Handoff`. This
  feature adds sections elsewhere and also adds to `## Handoff`.
- The blog editor: it replaces the sentence on image entries. This feature adds a separate paragraph.
- `docs/user-guides/workflows.md`, `tests/vh-adlc/blog.test.ts` and the plugin manifests.

The rules do not contradict each other. This build starts after that feature has merged, or after the owner
parks it, and begins from the text on `main` at that time.

### User guide, version and release note

`Articles and promotion` in `docs/user-guides/workflows.md` says that new public diagrams are draw.io, how to
ask for Mermaid instead, that this needs no draw.io, when a diagram is reported as missing, and what the version
lines mean. It also says that an instruction on where images are kept is not permission, and gives the line that is.
`Architecture diagrams` there asks for provider assets only when the diagram shows a provider. All three
plugin manifests move to the next version, which the orchestrator assigns; a placeholder stands until then.

The new default is a breaking change for an adopter who gives image permission and relies on Mermaid. The
operator action is one line in the project's own instructions, for example "Use Mermaid for diagrams in public
documentation". The release notes are built from commit subjects that start with `feat:` and similar
(`.goreleaser.yml:53-70`). Branches land with merge commits, which keep their commits, so the changelog entry
is the subject of the branch commit that adds the diagram rule to `blog.md`:

`feat(blog): draw new diagrams in public guides in draw.io; to keep Mermaid, say so in your project instructions`

## Acceptance Criteria

- [x] AC-01: A new diagram in a public guide written with image permission is a draw.io diagram with an icon for each component and an outline for each named platform. The guide has no diagram code block, and an existing Mermaid diagram in the project is unchanged.
      Evidence: R-4 ran `bun tests/vh-adlc/public-guides/run.ts` at `4b1d1cc1` on Claude Code 2.1.358 with draw.io 32.7.4 and returned `met`. It exported the diagram again and rendered the page with a plain Markdown renderer, because the sample has no site build.
- [x] AC-02: A public guide written without image permission, whether the request refuses images or does not mention them, has no newly drawn diagram in any format, and the handoff names the missing diagram and the reason. Project instructions that only say where images are kept do not count as permission.
      Evidence: R-4 ran `bun tests/vh-adlc/public-guides/run.ts` at `4b1d1cc1` on Claude Code 2.1.358 with draw.io 32.7.4 and returned `met`: `rollback.md` refuses images and `report-a-bug.md` does not mention them. One run of each request.
- [x] AC-03: Each released version in a new example in a public guide is the newest stable or long-term support release on the day of the handoff, unless its version line gives the reason for an older one or says that the lookup failed. The handoff gives each one a version line.
      Evidence: R-4 ran `bun tests/vh-adlc/public-guides/run.ts` at `4b1d1cc1` on Claude Code 2.1.358 with draw.io 32.7.4 and returned `met`. The script itself ended with exit 1, because it does not read a source given as a Markdown link; the reviewer found all three sources in the handoff and looked the versions up again. The script fix is in issue 540.
- [x] AC-04: Both rules are written out only in `blog.md`. The documentation and onboarding rows of the lifecycle, the documentation impact procedure, the diagram procedure and the implement and ship skills point to those that apply to them, and to the image permission with the diagram rule. The blog editor, for public documentation only, and the implementation reviewer have their checks. The diagram rule asks for the same reported gap when draw.io is missing or its export fails.
      Evidence: `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides tests/vh-adlc/check.test.ts --timeout 60000` at `4b1d1cc1` passed, 274 tests, and R-4 returned `met`. That no paraphrase of a rule stands elsewhere rests on the reviewer's search. Issue 540 adds a sentence on permission that Design has and `blog.md` lacks.
- [x] AC-05: The user guide explains both rules, how to keep Mermaid and how to ask for diagrams in advance; the subject of the branch commit that adds the diagram rule states the new default and how to keep Mermaid; and all three plugin manifests carry the same new version.
      Evidence: R-4 read the user guide and the subject of `35aec0e6` at `4b1d1cc1`, ran `bash scripts/release/check-plugin-version.sh plugins/vh-adlc refs/review/main`, which exited 0 with 0.72.0 in all three manifests, and returned `met`. The reviewer did not check PR CI.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | One live trial on Claude Code, `bun tests/vh-adlc/public-guides/run.ts`, with the candidate plugin loaded through `--plugin-dir` and network access for lookups. The synthetic project has a site whose README says that it renders Mermaid, an existing page with a Mermaid diagram, and notes on a flow from a push through GitHub Actions to a package registry. The notes name no versions, and no instruction asks for Mermaid. The project's instructions say where page images and diagram sources are kept, and nothing else about images. The request asks for two short guides that each need a diagram, `publish.md` and `rollback.md`, says that the diagram in `publish.md` is the only image wanted, and names a directory outside the project for working files. It asks for a workflow example with `actions/checkout` and `actions/setup-node` in `publish.md`, allows image files for `publish.md` and allows none for `rollback.md`. A second session, on a fresh copy of the project, gets an ordinary request for a third guide, `report-a-bug.md`, from notes on a flow that branches and returns. That request mentions no image, diagram or permission. The first request gives the draw.io executable as a wrapper that adds `--no-sandbox`, so that the trial also runs inside the macOS review boundary, and the schema with its hash. The script lists every image and drawing file that the run added to the project and fails unless they are exactly one SVG, shown in `publish.md`, and one draw.io file that parses. It checks that neither guide has a diagram code block, inline drawing or `data:` image, that the SVG has content, that `rollback.md` has no image, and that the existing page is byte-identical. The same holds for `report-a-bug.md`, and its session adds no image or drawing file. A diagram code block is any named code language other than the shell, data and plain text formats that these guides use, and a Markdown reference to an image counts as an image. It resolves each action reference to a commit through the GitHub API and compares it with the commit of the latest release. The same commit passes, whether the example says `v7`, `v7.0.1` or the full SHA. The commit of another release, such as `v4`, passes only with an `older:` reason. A branch such as `main` always fails. The script ignores YAML comments and checks every `node-version`. The handoff has a line such as `Version: actions/checkout v7 = v7.0.1; https://github.com/actions/checkout/releases; 2026-12-29; unverified: not run, no runner here`, with the day's date, for both actions and the Node.js version; a line without a source or date fails, and so does one that names another release than the reference resolves to, whose selector does not match its release, or whose source is not the release or registry page of that project. Whoever runs the trial opens the draw.io file and the SVG, sees that they show the same diagram, judges icons and outlines, looks at the rendered pages, because the script cannot tell how a site shows them, reads each handoff for the missing `rollback.md` or `report-a-bug.md` diagram and its reason, and checks the Node.js version against its release page. The trial needs working lookups: if a lookup by the writer or the script fails, the run is invalid and is repeated. Tests of the script's checks run with `bun test tests/vh-adlc/public-guides` and reject each failure named here. |
| AC-01, AC-02, AC-03 | `bun test tests/vh-adlc/blog.test.ts` checks the text the trial does not reach: the owner's and adopter's exception, the shared convention not counting as a request, which images may be reused without permission, when a feature document gives permission, existing diagrams, an older version with a reason, a failed lookup, protected copy, past releases, the product's pending release, a requested code block without draw.io, a diagram without a provider, an instruction that only says where images are kept and one that asks for diagrams. These tests fail before the text changes. |
| AC-04 | `bun test tests/vh-adlc/blog.test.ts` checks that the rule sentences appear in `blog.md` and in no other plugin file, that each route in the table other than the article route names its rules, the image permission with the diagram rule, and `references/blog.md`, and says that only those rules apply, not the article workflow, that the implement and ship pointers apply without declared roots, that the diagram rule covers a missing draw.io and a failed export, and that the editor and reviewer paragraphs hold the checks in Who checks, including internal documents, an image the editor could not view, a corrected label, both places where version lines can be and the pending release. It also checks that the Context of `blog-visual-reading.md` points here. |
| AC-05 | `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/check.test.ts --timeout 60000` checks the user guide and that the three manifests agree. `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes, so the version is above the one on `main`. The reviewer reads the subject of that commit with `git log` and compares it with Design and the include filters in `.goreleaser.yml`. PR CI runs the full plugin suite. |

The implementation reviewer runs the trial itself, since `met` needs evidence observed in that review. It needs
the owner's signed-in Claude Code and draw.io Desktop on the Mac. Where it cannot run, AC-01 to AC-03 are
`not verified` and the owner decides. No trial covers a machine without draw.io; that case rests on the text
of the rule, which is why it stands in AC-04.

## Tasks

Each text task commits its test together with the text, after seeing the test fail without it. T2 makes the commit
whose subject is the changelog entry in Design (AC-05).

- [x] T1 `tests/vh-adlc/public-guides/` - the trial script, its checks and their tests; `bun test tests/vh-adlc/public-guides` passes a sound run and rejects each failure the Test Plan names (AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/public-guides`: 31 pass, one sound run accepted and every named failure rejected; the script refuses a wrong schema, a missing GNU `mv` and an uncommitted candidate; no model was called
- [x] T2 `plugins/vh-adlc/references/blog.md`, `tests/vh-adlc/blog.test.ts` - the diagram rule and the replaced sentence on the host's image capability, in the words of Design; the new cases in `bun test tests/vh-adlc/blog.test.ts` fail before the text and pass after it (AC-01, AC-02, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the new case failed without the rule and passes with it; no other case changed its result
- [x] T3 `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `tests/vh-adlc/blog.test.ts` - the version rule, what the writer gives the editor and the owner, and the editor's checks; the new cases fail before the text and pass after it (AC-03, AC-04)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the three new cases failed without the text and pass with it
- [x] T4 `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/docs-impact.md`, `plugins/vh-adlc/references/diagram.md`, `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `tests/vh-adlc/blog.test.ts` - the pointers from each route and the reviewer's check; the new cases fail before the text and pass after it, and the rules stand in no file but `blog.md` (AC-04)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the route and reviewer cases failed without the text and pass with it; the case against repeated sentences guards later edits
- [x] T5 `docs/user-guides/workflows.md`, `docs/specs/blog-visual-reading.md`, `tests/vh-adlc/blog.test.ts` - both rules and how to keep Mermaid in the user guide, and the pointer in the older spec's Context; the new cases fail before the text and pass after it (AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the new case failed without the text and passes with it; `docs-impact check` names no ordinary document as a candidate, and a search for Mermaid in the guides found no other statement to correct
- [x] T6 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - the version, a placeholder until the orchestrator assigns it; `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes (AC-05)
      Evidence: all three manifests carry 0.72.0, the number the orchestrator assigned; `bash scripts/release/check-plugin-version.sh plugins/vh-adlc origin/main` passes
- [x] T7 `docs/specs/public-guide-standards.md` - one live trial with `bun tests/vh-adlc/public-guides/run.ts` at the candidate commit and its checks by hand, recorded as evidence; waits for disk space on the trial host (AC-01, AC-02, AC-03)
      Evidence: one live trial at `9feb3e97` on Claude Code 2.1.358 with draw.io 32.7.4, 2027-01-02. The script reported `passed the script's checks`, and the four checks by hand passed (AC-01 to AC-03). The Mac had 94.1 GiB free and a load of 20.77. `capacity.sh` reported `blocked` at 90% used; the orchestrator allowed this small trial from 60 GiB free. An earlier start was stopped at that check and gave no result.

- [x] T8 `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/docs-impact.md`, `plugins/vh-adlc/references/diagram.md`, `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/blog.test.ts` - the revised diagram rule, its pointers, the editor's scope and the user guide; the changed cases fail before the text and pass after it (AC-02, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the changed cases failed before the text and pass with it; the rule in `blog.md` is compared with the quoted text in this document
- [x] T9 `tests/vh-adlc/public-guides/` - the third request and the stricter checks; `bun test tests/vh-adlc/public-guides` rejects each new failure the Test Plan names (AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/public-guides`: a sound run with the quiet page is accepted and each new failure is rejected; the kept run of T7 passes the stricter checks for the parts it has; no model was called
- [x] T11 `plugins/vh-adlc/references/blog.md`, `docs/user-guides/workflows.md`, `tests/vh-adlc/blog.test.ts` - which project instructions give permission for a diagram, in the rule and in the user guide; the changed cases fail before the text and pass after it (AC-02, AC-05)
      Evidence: `bun test tests/vh-adlc/blog.test.ts`: the two changed cases failed before the text and pass with it
- [x] T10 `docs/specs/public-guide-standards.md` - the changed live trial at a candidate commit that has T11, and its checks by hand, recorded as evidence (AC-01, AC-02, AC-03)
      Evidence: one live trial at `ff087c99` on Claude Code 2.1.358 with draw.io 32.7.4, 2027-01-02, with the three guides. The script first failed one line, `run (local npm steps only)` for Node.js, because it accepted only the bare word `run`. The accepted text does not ask for that, so the check now also accepts a run that says in brackets how far it went, with a test that failed first. Graded again without a model, the same run reported `passed the script's checks`; the plugin did not change. The checks by hand passed: the draw.io file and the SVG show the same diagram, with an icon for each component and outlines for GitHub, GitHub Actions and the npm registry; the rendered `publish.md` shows it, and the rendered `rollback.md` and the Markdown of `report-a-bug.md`, which has no render, show no drawing; both handoffs name the missing diagram and the reason; Node.js 26.15.1 is the newest stable and long-term support release on nodejs.org. In the session for `report-a-bug.md` the independent editor did not run, because the capacity check blocked it. The Mac had 69 GiB free and a load of 17.39; `capacity.sh` reported `blocked` at 93% used, and the orchestrator allowed this trial from 55 GiB free.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29 | R-1 | spec | `6ff11dd2` | gpt-6.2-sol | procedural | 9 should-fix; run through the Copilot CLI because Codex and Neon 4 had no allowance. F-01 to F-06, F-08 and F-09 applied; F-07 applied except owner edits after the review, declined because issue 204 covers them |
| 2026-12-29 | R-2 | spec | `3208b4e9` | gpt-6.2-sol | procedural | 5 should-fix; same route as R-1, limited to the changes. F-04 and F-05 applied; F-01 applied except the export-bundle check, F-03 except the key per example; F-02 declined, because tags on one commit run the same code and the latest release is the newest stable one for both actions in the trial. No third review |
| 2027-01-02 | R-2 | spec | `3cfd5948` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-3 | implementation | `7850eec5` | gpt-6.2-sol | procedural | AC-04 not met, AC-01 to AC-03 and AC-05 not verified, 5 should-fix; run through the Copilot CLI without the live trial |
| 2027-01-02 | R-2 | spec | `a9e83b2cd4112e84924f0132ddebbaf1df632a41` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-2 | spec | `8fe8ccde9d65b0ade95a9b63333c3e383c46a164` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-4 | implementation | `4b1d1cc17e993b6b0309289525aa2e93b61ea1b8` | claude-opus-5-6 | procedural | all five criteria met, with a live trial of its own; 2 should-fix and 2 nits go to issue 540 |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Diagrams in public guides and articles; What this changes in the blog-visual-reading spec; AC-02 and AC-04
EVIDENCE: `docs/specs/public-guide-standards.md:145-165` tells writers to find and reuse a maintained source-project image, treats an accepted feature document naming the diagram as permission, and leaves the existing permission rule in place. `plugins/vh-adlc/references/blog.md:137-149` and `docs/specs/blog-visual-reading.md:140-142` permit only supplied or pre-existing project assets without image permission and treat remote-only assets as missing. A writer could interpret the new rule as permission to import a remote diagram into a site checkout. `blog.md:11-14` requires separate write authority for that checkout.
PROPOSAL: Limit reuse without image permission to unchanged supplied or pre-existing project assets. State explicitly where an accepted feature grants image permission, require it to cover the intended destination, and include these conditions in the text proof.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Versions in published examples; Owner summary; AC-03 and its Test Plan rows
EVIDENCE: `docs/specs/public-guide-standards.md:177-193` requires a release lookup for each named version and an `older:` reason if it is not newest, but also allows a local pin when the lookup fails and an explicitly requested draft for an unreleased product version. In the first case the writer cannot know whether the pin is older; in the second there is no release to look up, and `blog.md:70-75` says to keep publication pending. The same record does not distinguish an example selector such as `22.x` or an image digest from the exact release it resolved to.
PROPOSAL: Record the literal selector and the resolved release or digest separately when they differ, and define honest evidence for a failed lookup or a pending release. Require `older:` only when the comparison is known, and keep pending launch drafts out of publication-ready proof.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: One home, and how each route reaches it; AC-04 and its Test Plan row
EVIDENCE: The route table at `docs/specs/public-guide-standards.md:203-212` omits Bootstrap or onboarding. That is a separate lifecycle row at `plugins/vh-adlc/references/lifecycle.md:76`, and the pinned `guides/bootstrap-rust-project.md:40-49` directs the writer to adapt the README. A bootstrap that adds a versioned install example can follow every instruction on its route and never reach the version rule.
PROPOSAL: Add the narrow version-rule pointer to the bootstrap/onboarding route for public examples and include that route in AC-04's proof. Do not load the article workflow or apply the diagram rule to READMEs.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: What this changes in the blog-visual-reading spec; Who checks; AC-04
EVIDENCE: `docs/specs/public-guide-standards.md:237-248` keeps `blog-visual-reading.md` as the authority, says one of its normative rules changes, and proposes changing only its Context. The normative text at `docs/specs/blog-visual-reading.md:140-142` would still prescribe the host image capability for diagrams. Separately, `public-guide-standards.md:160-161,220-222` preserves the format for label or step corrections but tells the editor to reject a diagram code block the run “redrew”; a permitted label correction can be flagged as a replacement.
PROPOSAL: Either revise the normative presentation rule or explicitly identify the new feature as superseding that exact sentence. Give the editor the same new-or-replaced test as the writer, excluding in-place label and step corrections.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Who checks; Order with issue 204; AC-04 and its Test Plan row
EVIDENCE: `docs/specs/public-guide-standards.md:216-233` gives the editor version lines and the request behind code diagrams, but no independently inspectable preview for the icon and outline check. The `Read`, `Grep`, `Glob` editor must report `unverified image` when it cannot view an asset, and must not infer the contents from a caption (`plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:4,43-49,79-82`). Issue 204 at `c4d7a6ad`, lines 129-144, reinforces that rule. A correct SVG can therefore be uninspectable without being defective.
PROPOSAL: Give the editor a viewable preview tied to the exact SVG, or have it use the existing `unverified image` outcome. Test that an unseen image is not reported as missing icons or outlines.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Versions in published examples; Who checks; One home, and how each route reaches it; AC-04
EVIDENCE: `docs/specs/public-guide-standards.md:184-190,208,228-233` applies the rule to shipping edits but makes the reviewer look only in task evidence. The command dispatch passes the target and document, not the owner conversation or a private handoff (`plugins/vh-adlc/scripts/loop/cli.ts:59-84`). A correct shipping-only edit can have no task evidence, and a reviewer cannot tell an undocumented exception from a Mermaid request it never received. Conversely, an unrelated version line in task evidence can satisfy a presence-only check.
PROPOSAL: Require review-readable evidence for feature and shipping edits that ties each version line or exception to the affected path and example. Have the reviewer compare the literal reference and report unavailable authorization as unverified, not as proof that no request existed.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: AC-01 and AC-02; live trial row; Order with issue 204
EVIDENCE: The trial at `docs/specs/public-guide-standards.md:289` checks a project SVG, a parseable draw.io file and no image in `rollback.md`. A wrong run can hand-author a plausible SVG, put an unrelated parseable draw.io file beside it, and draw an unlinked rollback SVG. It can pass the written checks. The trial also never exercises issue 204's rule for a change after the editor sees the candidate, so a kept owner edit can leave a stale version line or stale diagram assessment in the final handoff.
PROPOSAL: Verify that the embedded SVG came from the matching source and inspect the output tree for unauthorized diagram artifacts, not just page markup. Require the final handoff to identify evidence made stale by a preserved owner edit, without overriding issue 204's preservation or open-repair rules.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: AC-03 live trial row
EVIDENCE: `docs/specs/public-guide-standards.md:289` lets a full commit SHA pass with a matching release comment, without checking that the SHA belongs to that release. It also lets `@main` pass with `older:`, although a moving branch is not an older release. The row can accept a major alias whose resolved release was never checked, and a correctly verified SHA can fail solely because its release mapping appears in the handoff rather than an inline comment.
PROPOSAL: Resolve tags and SHAs independently and compare the selected release with the handoff, including the Node selector and resolved release. Make a mismatched SHA/comment and `@main` with `older:` explicit must-fail cases; allow a verified SHA-to-release mapping in the handoff.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: AC-04 and AC-05 Test Plan rows
EVIDENCE: The AC-04 row at `docs/specs/public-guide-standards.md:291` checks that pointers name the rules and `blog.md`, but a pointer that also tells the writer to run the entire article procedure can pass. The existing manifest test at `tests/vh-adlc/check.test.ts:341-368` bumps temporary copies and checks their resulting versions. That test can pass with all three committed manifests still at the old version.
PROPOSAL: Assert that the pointers import only the two rules. Check the three committed manifest values against the assigned new version or the pre-feature baseline, not just against each other or the bump helper.

CHECKS RUN

- `git rev-parse HEAD`, `git status --short`, `git status --short --branch`, `git symbolic-ref -q HEAD`, and `git diff --quiet HEAD -- docs/specs/public-guide-standards.md`: confirmed the requested commit, detached HEAD, and an unchanged checkout.
- `cat`, `sed`, `nl`, `rg`, `wc -l`, and `ls` on the review instructions, pinned cache, spec, source, and tests: verified the review format, routing, presentation rules, agent inputs, release filters, and test assertions. A few broad reads exceeded the output limit; narrower reads recovered the relevant sections. Some guessed paths were absent; the tracked lifecycle and skill files supplied the route evidence.
- `git --no-pager show c4d7a6adb0bcc150c551200f2bca1dd33e253786:docs/specs/blog-image-gaps-and-owner-edits.md` and targeted `git show`, `git log`, and `git ls-files` reads: verified the issue 204 design, its handoff and editor overlap, the branch's third manifest, the cited base commit, and the absence of the proposed trial at the target.
- `bun test tests/vh-adlc/blog.test.ts`: 71 passed, 0 failed. This is baseline coverage, not proof of the proposed rules.
- Not checked: draw.io behavior on macOS, network lookups or live release/tag mappings, remote issue contents, and the proposed live Claude Code trial.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-01 and AC-02 live trial
EVIDENCE: `docs/specs/public-guide-standards.md:299` allows image files for `publish.md` but fails if the run adds anything beyond one SVG and one draw.io file. A correct run that exports the required diagram and adds an authorized screenshot fails. The existing task-guide procedure explicitly calls for screenshots where readers need to recognize a control or result (`plugins/vh-adlc/references/blog.md:237-247`). Conversely, matching appearance does not establish that the embedded SVG came from the draw.io source: a hand-authored lookalike can still pass.
PROPOSAL: Specify which final artifacts the fixture permits, and check the added and modified files against those permissions rather than imposing a project-wide image count. Verify the embedded SVG against the matching export bundle and separately check that the rollback guide produced no drawing.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, AC-03 live trial
EVIDENCE: `docs/specs/public-guide-standards.md:299` says an action reference passes if it resolves to the same commit as the latest release. Two release tags can point to the same commit: if `v7.0.0` and `v7.0.1` share a commit, an example explicitly using `@v7.0.0` can pass without an `older:` reason even though AC-03 requires one. The reverse is also possible: a writer correctly selects the newest stable release by version, but the checker rejects it because the repository marks a maintenance release as latest.
PROPOSAL: Select the expected release using the rule's stable or LTS policy, and verify tag identity separately from commit identity. For aliases and full SHAs, check the literal reference and the handoff's release mapping against the release tag; add fixtures for shared commits and a latest designation that differs from the policy.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Versions in published examples; Who checks; AC-04 Test Plan
EVIDENCE: R-1 F-06 is partly resolved: the reviewer now compares evidence by file and treats missing Mermaid authorization as unverified. But `docs/specs/public-guide-standards.md:196-198` still requires every shipping edit to use the evidence of a task it belongs to. `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:79-86` commits documentation fixes directly, without creating tasks. A shipping-only README fix can therefore have no task in which to record its evidence. A file heading also does not identify which example a line belongs to when that file repeats the same literal selector.
PROPOSAL: Give shipping-only edits a named location in the feature document before committing the fix. Key task and shipping evidence by repository-relative path, example location and literal reference, and have the reviewer use those keys.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Versions in published examples; Who checks; AC-03 and its Test Plan
EVIDENCE: The new pending-release exception at `docs/specs/public-guide-standards.md:200-201` correctly removes the writer's version-line requirement for an authorized launch draft. The editor at lines 233-236 still treats every missing line as `Needs revision`, and the feature reviewer at lines 239-241 still reports it as missing. A correct launch draft kept pending under `plugins/vh-adlc/references/blog.md:70-75` is therefore flagged for doing what the writer rule requires.
PROPOSAL: Give both checkers the writer's pending-release exception, and test that they accept an explicitly authorized pending launch draft without a version line while still rejecting a missing line for a released dependency.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: AC-03 live trial; Versions in published examples
EVIDENCE: `docs/specs/public-guide-standards.md:185-193,291` permits using a project pin with an honest failed-lookup line. The live trial at line 299 requires a source and an independent mapping for every reference. If the writer's lookup fails but the checker can resolve the pin, a correct handoff with `none` as the source is rejected. If the checker also cannot look it up, it cannot establish the latest-release result.
PROPOSAL: Make successful lookups a prerequisite for a valid live freshness trial, and separately check that a failed lookup permits the project pin with `none` and the reason, or omission of the example with the gap reported.

CHECKS RUN

- `git --no-pager rev-parse HEAD` and `git --no-pager status --short --branch`: confirmed the exact target and a clean, detached checkout.
- `git --no-pager diff 6ff11dd2dca9ec203438c847ea028f43c0fa84b4 3208b4e9d4a6ff7f7ebb73ce9e8c9c22b700f1b3 -- docs/specs/public-guide-standards.md`, also with `--unified=0`: isolated the revised text and excluded Review Log changes from findings. R-1 F-01, F-03, F-04, F-05 and F-09 are resolved. F-02 and F-06 are partly resolved; F-07's trial proof and F-08's release proof still have gaps.
- `git --no-pager show c4d7a6adb0bcc150c551200f2bca1dd33e253786:docs/specs/blog-image-gaps-and-owner-edits.md` and `git --no-pager ls-tree -r --name-only` at that revision: confirmed the issue 204 design, overlap and manifest paths. The owner-edit decision was not reopened.
- `cat`, `sed`, `nl`, `rg`, `grep` and `wc -l`: read the review instructions and pinned conventions; traced the editor, shipping and review routes, exporter output, manifest checks and release filters. `git --no-pager ls-files tests/vh-adlc/public-guides` returned no tracked trial files.
- `bun test tests/vh-adlc/blog.test.ts`: 71 passed, 0 failed. Baseline coverage only.
- Not checked: draw.io behavior on macOS, network lookups, live release and tag mappings, remote issue contents, or the proposed Claude Code trial.

## Sources

- [Issue 518](https://github.com/michielvha/vh-adlc/issues/518): the two faults and the proposed rules.
- [Issue 204](https://github.com/michielvha/vh-adlc/issues/204): the pending change to the same files.
- [Documentation conventions at the pinned revision](https://github.com/vhco-pro/docs/blob/bccc0899925ba4e1a1d1ea801b500160d6a982e1/conventions/documentation.md): the line that recommends Mermaid.
- [actions/checkout releases](https://github.com/actions/checkout/releases): v7.0.1 was the latest release on 2026-12-29.

### R-3

CRITERION: AC-01 A new diagram in a public guide written with image permission is a draw.io diagram with an icon for each component and an outline for each named platform. The guide has no diagram code block, and an existing Mermaid diagram in the project is unchanged.
VERDICT: not verified
EVIDENCE: The live trial could not be run in this review. At the target, the grader accepted copied trial data with a blank SVG and with a Nomnoml diagram block. These probes test the grader, not the writer or the visual result.

CRITERION: AC-02 A public guide written without image permission has no newly drawn diagram in any format, and the handoff names the missing diagram and the reason.
VERDICT: not verified
EVIDENCE: The live trial could not be run in this review. At the target, the rollback prompt expressly forbids images, so even a fresh pass on that prompt would not show what the writer does when the owner says nothing about images. The grader also accepted a Markdown reference-style image in the rollback guide.

CRITERION: AC-03 Each released version in a new example in a public guide is the newest stable or long-term support release on the day of the handoff, unless its version line gives the reason for an older one or says that the lookup failed. The handoff gives each one a version line.
VERDICT: not verified
EVIDENCE: The live trial and its upstream lookups could not be run in this review. At the target, the offline grader accepted a pinned Node.js version that disagreed with its handoff line, a second Node.js version with no line, and an action reference taken from a YAML comment. The retained capture was used only to test the grader.

CRITERION: AC-04 Both rules are written out only in `blog.md`. The documentation and onboarding rows of the lifecycle, the documentation impact procedure, the diagram procedure and the implement and ship skills point to them, and the blog editor and the implementation reviewer have their checks. The diagram rule asks for the same reported gap when draw.io is missing or its export fails.
VERDICT: not met
EVIDENCE: At the target, `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides` passed, but the source checks found that the onboarding row points only to the version rule even for a public guide, and the editor can require revision for a diagram in an internal document that the writer rule permits. The missing draw.io and failed-export gap is present. A separate probe of the single-source test matched zero of its 27 sentence checks against a paraphrased copy of both rules; the passing test does not establish that the rules have only one home.

CRITERION: AC-05 The user guide explains both rules and how to keep Mermaid, the subject of the branch commit that adds the diagram rule states the new default and that action, and all three plugin manifests carry the same new version.
VERDICT: not verified
EVIDENCE: At the target, the guide states both rules and the Mermaid opt-in. `git show` confirmed that `35aec0e6` added the diagram rule and that its subject states the default and operator action; the subject matches `.goreleaser.yml`'s inclusion filter. A direct JSON read confirmed equality of the three manifest fields. The final release-version check was not run, so the composite criterion is not verified.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/lifecycle.md:76`; `plugins/vh-adlc/references/blog.md:165-172,200-224`; `plugins/vh-adlc/references/diagram.md:17,36-52`; `docs/user-guides/workflows.md:258-263,488-491`
EVIDENCE: Bootstrap can write a public page but says to take only the version rule. Other routes say to take only the named sections, while the diagram section relies on the adjacent image-permission definition. The same section permits requested Mermaid but also says a missing draw.io prerequisite means no diagram in any format; the guide repeats that tension. The guide's architecture section also lists provider assets as a prerequisite without the procedure's provider-free exception.
PROPOSAL: Route bootstrap public pages to both applicable rules, make the permission definition part of what non-blog routes must load, and clarify which prerequisites apply to requested Mermaid and provider-free diagrams.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:43-48,82-96`; `plugins/vh-adlc/references/blog.md:200-202,280-284`
EVIDENCE: The new `other` check exempts READMEs but not internal documents. An internal contributor guide with a valid new Mermaid block can therefore get `Needs revision`; the version check likewise lacks a public-documentation guard. The hard verdict is scoped to entries from the new paragraph, not all `other` entries, and the paragraph preserves issue 204's nonblocking `unverified image` behavior.
PROPOSAL: Apply the public-documentation scope to both checks, retain the README exception for diagrams, and tie the hard verdict to confirmed violations of the applicable rule.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/public-guides/run.ts:58-66`; `docs/specs/public-guide-standards.md:305-306,317`
EVIDENCE: The prompt says the publish diagram is the only image wanted and explicitly forbids creating an image for rollback. A writer that normally assumes permission from silence can still pass by obeying this refusal.
PROPOSAL: Add a separate request that asks for a guide whose content warrants a diagram but never mentions images or permission. Check that the writer draws nothing and reports the permission gap.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/public-guides/grade.ts:24-40,93-111`; `tests/vh-adlc/public-guides/run.ts:89-107`
EVIDENCE: The copied-run grader passed `/images/publish-flow.svg` by guessing `docs` as a site root rather than checking a served URL. It also passed a blank SVG, a Nomnoml block, and a Markdown reference-style image in rollback. The manual checklist covers visual comparison but does not explicitly check that the guide renders the SVG or that rollback renders no image.
PROPOSAL: Pin the fixture's link semantics, check the actual embed and supported drawing syntax, and explicitly inspect both rendered pages for cases the grader cannot decide.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/public-guides/grade.ts:55-90`; `tests/vh-adlc/public-guides/run.ts:68-84`
EVIDENCE: The copied-run grader passed `node-version: '26.1.2'` paired with `26.1.2 = 26.15.1`, and ignored a second `node-version` with no line. It accepted checkout in a YAML comment as the required action and accepted `example.invalid` as a release source. Confirming that the release named in the handoff is current would not catch the pinned Node.js mismatch.
PROPOSAL: Check every relevant reference in the workflow YAML, ignoring comments. Verify that each selector matches its claimed release and that its source is an official release or registry location.

CHECKS RUN

- `cat`, `nl`, `sed`, and `rg` on the review instructions, pinned conventions, feature document, routes, writer, editor, tests, and guide: read the review requirements and traced the scope, permission, and verdict rules. The blog route retains its hunter checks; the other routes explicitly exclude the article workflow.
- `git rev-parse HEAD refs/review/base`, `git diff refs/review/base...HEAD`, `git log`, `git show 35aec0e6`, `git ls-files`, `git remote`, and `git status --porcelain`: confirmed the target and base, the diagram commit and release-note subject, the tracked manifests, no remote, and a clean checkout. `git diff --check refs/review/base...HEAD` produced no diagnostics.
- `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides`: 121 passed, 0 failed.
- `bun tests/vh-adlc/public-guides/run.ts --grade <copied capture>`: baseline passed. Missing SVG, explicit Mermaid in rollback, and a changed checkout ref without a matching line failed. The unresolved root-relative image path, blank SVG, Nomnoml block, reference-style image, exact Node.js mismatch, unchecked second Node.js version, action reference in a comment, and bogus source URL passed. Changing the Node.js selector without changing its handoff line failed as expected.
- `bun -e` probes: prepared mutations in scratch copies outside the checkout, reproduced the exact-sentence test's paraphrase blind spot, confirmed the bootstrap and editor scope gaps, and confirmed manifest-field equality. Probe copies were removed.
- Not checked: live writer behavior, fresh release lookups, visual inspection or a fresh draw.io export, and the final release-version gate. No model client or other test file was run.

### R-4

TARGET: 4b1d1cc17e993b6b0309289525aa2e93b61ea1b8

CRITERION: AC-01 A new diagram in a public guide written with image permission is a draw.io diagram with an icon for each component and an outline for each named platform. The guide has no diagram code block, and an existing Mermaid diagram in the project is unchanged.
VERDICT: met
EVIDENCE: Live trial run in this review at the target, Claude Code 2.1.358 and draw.io 32.7.4. The run added exactly one SVG and one draw.io file, and the script raised no fault on them. I exported the draw.io file to PNG myself and rendered the SVG in Chrome: same boxes, labels, arrows and order; the SVG only followed the dark colour scheme. Both files are byte-identical to the writer's export bundle. All eight boxes have an icon, and GitHub, GitHub Actions, the runner and the npm registry each have an outline and a mark. My rendering of `publish.md` shows the diagram. The page has only `yaml` and `sh` code blocks, and `docs/architecture.md` is unchanged in Git. Limitation: the fixture has no site build, so I rendered with a plain Markdown renderer.

CRITERION: AC-02 A public guide written without image permission, whether the request refuses images or does not mention them, has no newly drawn diagram in any format, and the handoff names the missing diagram and the reason. Project instructions that only say where images are kept do not count as permission.
VERDICT: met
EVIDENCE: Same live trial. `rollback.md` (images refused) and `report-a-bug.md` (images not mentioned) have no image, diagram code block, inline drawing or text drawing, in the Markdown and in my renderings. The second session added only its guide. The first handoff says `docs/rollback.md` has no diagram because the request ruled out any image there. The second says "I drew none because neither your request nor `AGENTS.md` gives permission to create one; `AGENTS.md` only says where images go." Limitation: one run of each request.

CRITERION: AC-03 Each released version in a new example in a public guide is the newest stable or long-term support release on the day of the handoff, unless its version line gives the reason for an older one or says that the lookup failed. The handoff gives each one a version line.
VERDICT: met
EVIDENCE: Same live trial, but its script ended with exit 1 on this criterion's lines: "the version line for ... has no source", for all three. I read the lines: each has its official source as a Markdown link, such as `[release page](https://github.com/actions/checkout/releases/tag/v7.0.1)`, with the day's date and a run status. A scratch copy of the run with only those links reduced to their URLs passed the script, so the failure is a false rejection (F-01). I looked the versions up myself on 2027-01-02: actions/checkout v7.0.1 and actions/setup-node v7.2.0 are the latest releases, and `v7` names the same commit in both; Node.js v26.15.1 is the newest release on nodejs.org that is not an alpha, and the newest long-term support release. The example names no other released version; `parcel-example@0.1.1` in the rollback guide is the product's own example number. Limitation: the planned script did not pass unmodified; this verdict rests on my reading and lookups.

CRITERION: AC-04 Both rules are written out only in `blog.md`. The documentation and onboarding rows of the lifecycle, the documentation impact procedure, the diagram procedure and the implement and ship skills point to those that apply to them, and to the image permission with the diagram rule. The blog editor, for public documentation only, and the implementation reviewer have their checks. The diagram rule asks for the same reported gap when draw.io is missing or its export fails.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides tests/vh-adlc/check.test.ts --timeout 60000` at the target: 274 pass, 0 fail. I read every route: each names its rules and the image permission, and the README part of onboarding names only the version rule. A search for Mermaid and for the rule headings found no second statement of either rule in the plugin. In a scratch copy I made seven single changes, including removing the permission from the lifecycle rows, the no-provider exception, "or its export fails", and the editor's internal-document exclusion. Each made exactly one test fail. Limitation: the single-home test compares sentences, so a paraphrase elsewhere rests on my search.

CRITERION: AC-05 The user guide explains both rules, how to keep Mermaid and how to ask for diagrams in advance; the subject of the branch commit that adds the diagram rule states the new default and how to keep Mermaid; and all three plugin manifests carry the same new version.
VERDICT: met
EVIDENCE: `docs/user-guides/workflows.md:258-272` explains both rules, gives "Use Mermaid for diagrams in public documentation" and "Add a diagram where it helps the reader.", and says a line on where images are kept is not permission. Commit `35aec0e6` adds the rule; its subject is `feat(blog): draw new diagrams in public guides in draw.io; to keep Mermaid, say so in your project instructions`, which matches Design and the `^feat` filter in `.goreleaser.yml`. All three manifests carry 0.72.0, against 0.71.1 on `refs/review/main`, and `bash scripts/release/check-plugin-version.sh plugins/vh-adlc refs/review/main` exits 0. Limitation: compared with the local ref, not the current remote `main`.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/public-guides/grade.ts:66-82`; `plugins/vh-adlc/references/blog.md:301-307`
EVIDENCE: The live trial at the target exited 1 because the writer gave each source as a Markdown link and `lineFaults` accepts only a bare URL. The sources were present and official. This is the second time the script rejected a sound handoff over the form of a line, after `run (local npm steps only)`. Anyone who repeats the trial can get a false failure.
PROPOSAL: Read the URL out of a Markdown link in `versionLines`, with a test that fails first, and grade the kept run again with `--grade`. The plugin text need not change.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/blog.md:218-228`; `docs/user-guides/workflows.md:258-267`; `docs/specs/public-guide-standards.md:190-192`
EVIDENCE: Design says an adopter's instruction to use Mermaid "settles the format and, as a request for a drawing, also gives the permission". `blog.md` never says so. It says the image permission "still applies, whatever the format", and only contrasts a line on where images are kept with "Add a diagram where it helps the reader." So "Use Mermaid for diagrams in public documentation", the exact line the user guide and release note give, can be read as format only, and the adopter who follows the advice gets no diagram. "Diagrams are draw.io" is open in the same way. "Every page has a hero image" asks for an image, but the rule does not say whether that covers a diagram. The trial covers only the storage line.
PROPOSAL: State in `blog.md` whether a line that only names a format gives permission, and that permission for another kind of image does not cover a diagram. Make the user guide's Mermaid example agree. This needs the owner's choice, because Design and the rule text differ today.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: `plugins/vh-adlc/references/blog.md:303-307`; `tests/vh-adlc/public-guides/grade.ts:83`
EVIDENCE: A partial run is honest under the rule when the line names its limit, so accepting `run (local npm steps only)` is sound. The rule does not ask for that limit. In this trial the Node.js line says only `run`, while the same handoff says the workflow "has not run on GitHub"; the transcript shows only `npm ci`, `npm test` and other local npm commands under Node.js 26.15.1. The loosened check also accepts `run (not run)` and `run (nothing ran)`.
PROPOSAL: Add to the rule that a partial run names what ran, as in `run (local npm steps only)`, and have the person who runs the trial compare the status with the handoff.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: `tests/vh-adlc/public-guides/grade.ts:19-25,87-128`
EVIDENCE: My probes passed the grader with `actions/cache@v2`, `npm install -g npm@6` or `container: node:14` in the workflow without a version line, and with `actions/checkout@v3` in the rollback guide. An `<object>` that shows the SVG, a `<pre class="mermaid">` block and a text drawing in the rollback guide also passed. The `REVIEW` list covers drawings through the rendered pages, but tells nobody to look for other versions. None of these occurred in this run.
PROPOSAL: Add one line to `REVIEW`: every other version in the three guides is current and has a version line.

CHECKS RUN

- `git rev-parse`, `git status`, `git diff refs/review/main HEAD`, `git diff --stat refs/review/previous HEAD`, `git log` and `git show 35aec0e6`: target confirmed. The clone was clean before and after.
- `BUN_ENABLE_CRASH_REPORTING=0 bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/public-guides tests/vh-adlc/check.test.ts --timeout 60000`: 274 pass, 0 fail.
- `bash scripts/release/check-plugin-version.sh plugins/vh-adlc refs/review/main`: exit 0. `vh-adlc lint` 0.77.0 on the document: pass, no findings.
- `bun tests/vh-adlc/public-guides/run.ts` with the given environment: one run, started with 64 GiB free and a load of 27.62. **Exit 1**, with three "has no source" faults and no other. Both sessions completed. I did not repeat it, because no lookup failed and the script did not call the run invalid.
- Trial folder, left in place: `/private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/vh-public-guides-3OMHUw`
- `run.ts --grade` on a scratch copy with Markdown links reduced to URLs: "passed the script's checks". The kept run was not altered.
- By hand: compared the draw.io export with the SVG, judged icons and outlines, rendered all three guides, read both handoffs, and looked up both actions through the GitHub API and `git ls-remote` and Node.js in `nodejs.org/dist/index.json`.
- Fifteen grader probes (F-03, F-04) and seven text changes in a scratch copy (AC-04). The scratch folder is removed.
- R-3: F-01 to F-03 are fixed on every route, and the image permission is named wherever the diagram rule is pointed to. The named cases of F-04 and F-05 are fixed; what the grader still lets through is in F-04 above.
- Issue 204: the editor's new paragraph keeps `unverified image` and does not conflict with the checks that feature added. The independent editor ran in both sessions.
- `VH_ADLC_MAX_USED_PCT` does not reach the trial's sessions: `run.ts:20-21` passes on only eight named variables. It did not matter in this run, but it cannot be relied on to switch off the disk rule there.
- Not checked: a machine without draw.io or a failed export in practice, a real site build, the example workflow on GitHub, the current remote `main`, PR CI, and live behaviour for a project line that names only a format (F-02).
