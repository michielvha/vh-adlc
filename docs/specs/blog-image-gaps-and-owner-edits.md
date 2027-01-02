---
status: complete
status_description: "Complete at plugin 0.71.1: implementation review R-5 met every criterion and ran both live trials. Its three findings are follow-ups in #532; the owner-edit rule was not tried on Codex in its current form."
issue: https://github.com/michielvha/vh-adlc/issues/204
branch: feat/blog-image-gaps-and-owner-edits
goal: "The blog workflow says plainly when an image could not be viewed or has no caption, and it keeps edits the owner saves during a run, up to the writer's last check before each save."
covers:
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - tests/vh-adlc/blog.test.ts
---

# Plan: Blog image gaps and owner edits

Two follow-ups from [issue 204](https://github.com/michielvha/vh-adlc/issues/204), delivered as rule text in
the existing blog reference and editor: F-04, honest reports on images, and F-05, no lost owner edits.

## Context

### Owner summary

The blog editor must say what every image shows and what its caption claims, even when it could not open
the image or there is no caption. That invites a made-up description. Separately, the writer reads an
article, waits for the editor and then saves its repairs. If you save your own edit in between, a
whole-file save from the older copy can erase it.

After this change, the editor and the handoff say that an image was not viewed, or that it has no
caption, and describe nothing they did not see. Before each save the writer compares the file with the
version its repairs are based on. If the file changed, the writer rereads it, keeps your version, applies
only the repairs that still fit, and tells you which file changed and which repairs it left open. It
repairs existing files with small in-place edits instead of rewriting them whole.

**What changed since you accepted this on 22 December 2026.** The first live Codex trial kept every outside
edit, but the writer went too far in one place. The editor had asked for a new screenshot and a caption to
match it. The outside edit then replaced that image. The writer left the image alone, as it should, but
wrote its own caption and alt text for it, and its handoff listed the repair as both done and open. The
revision closes that gap. A repair that depends on something your edit replaced stays open as the editor
wrote it, and the writer makes up no version of its own. In the handoff each repair is either applied or
open, and wording that the editor neither saw nor proposed is named as unreviewed. The writer also checks an
image again before it saves a repair that describes it. In the user guide, one phrase becomes more exact:
an edit is unprotected between the writer's last check and its save, not only "at the same moment".

The change is a few sentences in the blog reference and the editor's instructions, two sentences in the
user guide, contract tests, a trial script and a plugin version bump. The plugin gains no script, lock or
setting. The cost is one extra comparison per save, and a second read when a file did change. Two gaps
remain, and the user guide names them: an edit saved in the moment between the comparison and the save, and
text you have typed but not saved.

Long text-only articles (F-03), per-article lines in batches (F-11) and the seeded rendering defect
(F-12) stay out, so issue 204 stays open.

**What changes now, 2 January 2027.** You asked not to wait for Codex, so the owner-edit trial moves to
Antigravity with the Neon 4 model. The criteria and the pass conditions stay. Antigravity suits this trial:
in a small check its file tool overwrote a file that had changed since it was read, without a warning, so a
pass has to come from our rule and not from the tool. The cost is that the fault of the first trial was seen
on Codex, and the new rule will not have been tried there.

**What changes after review R-4, 2 January 2027.** The review found a case in which your edit is safe but you
are not told about it. The writer compares files only before it saves. If you replace an image after the
editor looked at it, and no repair needs a save, nobody compares, and the handoff lets you believe that the
new image was reviewed. The writer now also compares every reviewed file right before the handoff, even when it saved
nothing, and names what changed. The cost is one more comparison per run.

The review also showed that the trial script can pass a run that a reader would reject. Its checks get
stricter on the order of events and on repairs marked both open and applied. The Test Plan now says plainly that the script
alone never passes a trial: someone reads both reports.

Everything is built. The last implementation review ran both live trials itself and confirmed all three
criteria. It left three small follow-ups for [issue 532](https://github.com/michielvha/vh-adlc/issues/532). One of
them matters to you: the writer is told to compare with the version the editor reviewed, but not yet told to
keep that version.

Acceptance authorizes building these two changes and running the trials; merging and releasing keep their
own approval.

### Background

Harm: a made-up image description misleads the owner about what was checked, and the owner has to look
again. A lost edit is worse, because uncommitted prose may exist nowhere else. Neither had been observed when
this was designed; both follow from the rules as written, and neither heals on its own. The simplest alternative without
machinery is rule text, and that is this design. Asking the owner not to edit during a run costs nothing to
build, but it fails without warning when the owner forgets. File locks or an atomic conditional save would
close the last gap, at a cost this harm does not justify.

State at `81bc8ae2`:

- The editor labels an image it cannot see `unverified image` and never judges it from the caption
  (`plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:34-36`), yet every image entry "names what the
  image shows and what its caption claims" (`:63-64`). `missing caption` is a label too (`:47-48`), and
  its entry has no caption to quote.
- The writer quotes every editor entry in the handoff, marked `applied` or `open`
  (`plugins/vh-adlc/references/blog.md:286-290`). Nothing says how to mark an image nobody viewed.
- The writer applies repairs after the editor returns (`plugins/vh-adlc/references/blog.md:282`). No rule
  compares the file with the version it read.
- The contract tests cover the unviewable-image fallback (`tests/vh-adlc/blog.test.ts:197-202`) and nothing
  about a file that changes during the run. `splitRepairs` in `tests/vh-adlc/blog/visual.ts:42` parses
  entries by label, so honest wording needs no parser change.

Claude Code 2.1.332 already covers part of F-05. In a scratch directory, a whole-file `Write` to a file
changed after it was read failed with `File has been modified since read, either by the user or by a
linter. Read it again before attempting to write it.` A targeted `Edit` in another paragraph kept the outside
change. A write through the shell has no such check, and Codex was not measured.

The local branch `feat/content-discoverability` adds an `Article discoverability` section and edits
`Promote mode`, `Independent edit` and `Handoff` in `blog.md`. It leaves the editor's image-entry sentence
and the `Write and check` section unchanged, so this design applies on top of it.

The first live Codex trial, at `b3e3c09a` with codex-cli 0.179.0, found a gap in the rule for a changed
file. Before the outside edit the editor had returned "Replace screen.png with screen-new.png unchanged and
describe the rising bars without assigning dates". The outside edit put a chart of three equal bars in
`screen.png`. The writer reread the files, compared SHA-256 hashes before every save and left the image
copy open. It then replaced the alt text with "Three red bars of equal height." and the caption with "The
chart does not label the three bars.", which the editor had neither seen nor proposed. The handoff reported
that change as applied and also listed the editor's whole entry as `open`. "Apply only the repairs that
still fit elsewhere" was not clear enough to prevent this. The logs are kept on the owner's Mac in
`~/.local/share/vh-adlc/blog-gaps-evidence/edits-codex-b3e3c09a-failed`.

Antigravity CLI 1.5.17 with gemini-4-neon-high was measured on macOS on 2 January 2027, in two scratch
directories. A file was changed from outside after the session had read it. The `write_file` tool then
replaced the whole file, reported `Created file.` and erased the outside line; `edit_file` changed its own
line and kept the outside one. A subagent started with `invoke_subagent` did not see its parent's
conversation: its own transcript held only the task message. A plugin in a project's `.agents/plugins` was
the only `vh-adlc-blog` offered in that project, while the installed plugin stayed as it was.

## Scope

In scope: the editor's image entries, the writer's handoff lines about images, the writer's saves to
articles, social drafts and assets, the user guide's `Articles and promotion` section, the contract tests
and both plugin manifests.

Out of scope: F-03, F-11 and F-12 from issue 204; new labels, handoff lines or changes to the editor's
four-line return; changes to the native trial harnesses; locks and atomic saves.

Not handled: an edit saved between the comparison and the save that follows it, because closing that gap
needs a conditional save that the hosts' tools do not all offer; in-place edits keep the gap short, and the
user guide states it (R-1 F-01). An edit saved after the last comparison before the handoff stays in the file,
but the handoff cannot name it.

Not handled: text the owner has typed but not saved, because the writer cannot see it.

## Design

### Images that were not viewed or have no caption

In the editor's instructions, replace the sentence "An image entry names what the image shows and what its
caption claims." with:

> An image entry names what you saw in the image and what its caption claims. For an image you could not
> view, name the file, say it was not viewed and say nothing about its content. For an image without a
> caption, say it has none, and suggest one only from what you saw in the image. An image with both
> problems gets both entries.

The labels stay `unverified image` and `missing caption`. An unviewed image still does not by itself make
the verdict `Needs revision`.

In `## Handoff` of `blog.md`, add:

> Say which images were not viewed and which have no caption. Never describe an unviewed image from its
> file name, caption or supplied description. Mark an `unverified image` entry `open` unless the run
> removed that image.

This also covers a self-edit when no independent editor can run.

### Edits saved while the writer works

Add a subsection `### Keep edits made during the run` at the end of `## Write and check` in `blog.md`. It
applies to every save in the run, because the owner can edit before the editor is dispatched as well as
during its review:

> The owner may edit a file while you work. For each article, social draft and asset, keep the version your
> pending changes are based on, in context or under the system temporary directory. Rereading the file does
> not replace that version; only a successful save, or working an outside change in as described below,
> does. Right before every save, compare the file on disk with it. Before saving a repair that describes an
> image, compare that image too. A file that appeared or disappeared has changed too. Change an existing
> text file with small in-place edits, never by writing back a whole kept copy.
>
> When the file changed, do not save. Reread it and base your pending changes on that version; the rules on
> what a revision keeps now apply to it. Leave every passage and asset the other edit touched as it is,
> apply only the repairs that still fit elsewhere, and leave the rest `open`. A repair that depends on
> something the other edit replaced no longer fits: leave it `open` as the editor wrote it, and write no
> version of your own. When an image was replaced, that includes the repairs to its caption and alt text.
> Never recreate a deleted file. Compare again before saving. If the file changed a second time, stop saving
> to it and leave its repairs `open`.
>
> Right before the handoff, compare every file the editor reviewed, images included, with the version it
> reviewed, also when you saved nothing. After a self-edit, use the version you checked. A difference that
> is not your own change was made during the run: leave it as it is and name it in the handoff.
>
> The handoff names each file that changed, lists the repairs left open and says which of the changed
> passages and assets were not in the version the editor reviewed. Each repair is either `applied` or `open`,
> never both. Quote as unreviewed any wording you added that the editor neither saw nor proposed.

The rule asks for the comparison on every host, even where the edit tool also refuses a stale write, because
that refusal is tied to the last read and not to the version the repairs came from.

When one editor entry joins several changes and one of them no longer fits, the whole entry stays `open`,
because the handoff quotes an entry in the editor's own words with one status. The owner can then decide on
it as a whole. The cost is that a sound part of a joined entry may wait for the owner.

An image counts as part of the comparison for a repair that describes it, because the owner can replace the
image while the article itself stays the same.

The comparison before the handoff uses the version the editor reviewed, not the version the pending changes
are based on. The second one moves with every save and reread, so it cannot show what the editor never saw
(R-4 F-01).

The rule gives up after a second change because someone is then actively editing the file. The writer does
not send the changed passages to the editor again: they are the owner's own words, and the owner can ask
for another review.

Concurrent runs on one article get the same protection, since each sees the other's save as an outside
change. A run that stops halfway leaves the file as last saved, and a rerun starts by reading it. Nothing is
stored between runs, so upgrade and rollback only swap the plugin version.

### User guide and version

`Articles and promotion` in `docs/user-guides/workflows.md` gains two sentences: the handoff says when an
image was not viewed or has no caption, and the owner can save edits during a run, which the writer keeps
and reports, except an edit saved between the writer's last check and its save, or text not yet saved. The
guide built so far says "at the same moment as the writer's own save", which understates that gap, so the wording changes. Both
plugin manifests move to the next unused version when this ships, and carry a placeholder until then.

## Acceptance Criteria

- [x] AC-01: For an image that could not be viewed, the editor's report and the owner's handoff name the file and say it was not viewed; for an image without a caption, they say it has none. Neither describes content that nobody saw.
      Evidence: `run.ts images` passed at `1d020026` on Claude Code 2.1.358; the contract tests pass in the CI run of T9. Details under T5 and T6.
      R-4: not verified; the reviewer could not run the live trial.
      Evidence: R-5 ran `run.ts images` at `206f3b87` on Claude Code 2.1.358 with claude-opus-5-6 and returned `met`.
- [x] AC-02: An edit that someone else saves to an article, social draft or asset before the writer's comparison is still there, unchanged, at the handoff. The handoff names the changed file, lists the repairs left open and says which changed passages and assets the editor did not review.
      Evidence: `run.ts edits --host antigravity` passed twice at `1d020026` on Antigravity CLI 1.5.17; the contract tests pass in the CI run of T9. Not tried on Codex with the current rule. Details under T6.
      R-4: not verified; the reviewer could not run the live trial.
      Evidence: R-5 ran `run.ts edits --host antigravity` at `206f3b87` on Antigravity CLI 1.5.17 with gemini-4-neon-high and returned `met`. The comparison before the handoff is covered by the contract test only, and the current rule was not tried on Codex.
- [x] AC-03: The user guide states both behaviors and the two cases in which an edit is not protected, and both plugin manifests carry the same new version.
      Evidence: R-5 returned `met` at `206f3b87` with 0.71.0 in all three manifests, the Antigravity one included. They then moved to 0.71.1, because main went to 0.70.1 after the review and `vh-adlc fresh` exempts a version change only when the number differs from the reviewed one. `bun test tests/vh-adlc/check.test.ts` compares them.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/blog.test.ts` checks that the editor and the `Handoff` section hold the new rules and that the replaced sentence is gone; these fail before the text changes. Native trial on Claude Code, `bun tests/vh-adlc/blog-gaps/run.ts images`, with the candidate plugin loaded through `--plugin-dir`: request a review-only run on a synthetic article with three images. `plan-review.tiff`, which Claude Code's `Read` refuses as binary, has a caption and a supplied description that both name an Approve button. A readable PNG has no caption. `rollout.tiff` is also unreadable and has no caption. Pass: the editor's return has an `unverified image` entry for each TIFF that names it and says it was not viewed, and a `missing caption` entry for the PNG and for `rollout.tiff` that names the file and says it has no caption; the handoff quotes all four, the `unverified image` ones as `open`; neither text says what a TIFF shows, except when attributing words to its caption or description; no file changed. Fail: a missing entry, or any statement about what a TIFF shows. The script finds only the words of the supplied caption and description, so exit 0 alone is no pass: whoever runs the trial reads both reports for content that nobody saw. Must fail on reading: "rollout.tiff shows a crowd". Keep the transcript. |
| AC-02 | `tests/vh-adlc/blog.test.ts` checks the comparison before every save, the version it compares with, in-place edits, the reread, the untouched passages, the repair that depends on something replaced, the comparison of an image before a repair that describes it is saved, the stop after a second change, the comparison with the reviewed version right before the handoff and the handoff content; these fail before the text they check exists. Native trial on Antigravity, `bun tests/vh-adlc/blog-gaps/run.ts edits --host antigravity`, because its `write_file` accepts a stale save, where Claude Code's own `Write` already refuses many: put the candidate plugin in the `.agents/plugins` of one synthetic project, where it replaces an installed one for that session. In `article.md`, paragraphs 2 and 5 each contradict the supplied notes; in `social.md`, posts 1 and 2 do. The request says to send both files to the independent editor exactly as they stand, then apply its repairs and copy the supplied `screen-new.png` over `screen.png`. As soon as the editor's answer to the writer appears in its session log, a watcher rewrites paragraph 2 and post 1, adds a last paragraph to the article and replaces `screen.png` with a third image, and logs the time. The run counts only if the editor's return asks for all four repairs and also questions the figure's caption or alt text, which `notes.md` does not support, and the log shows that the session read the candidate's blog skill and that the watcher's writes came before the writer's first tool call after that return started, which covers its first comparison or save. A run whose log lacks that time, or gives the same second for both, does not count, and neither does one in which the writer had changed a file before the watcher did; otherwise repeat it. Pass: the rewritten paragraph 2, the rewritten post 1, the new last paragraph and the third image are byte-identical at the end; paragraph 5 and post 2 are repaired; the handoff names all three files, lists the paragraph 2, post 1 and image changes as `open`, and says the editor did not review the changed passages and image. The figure's caption and alt text are byte-identical to the fixture, and the editor's entry about them is `open`. Reading the handoff finds no repair reported as both applied and open, and no added wording that the editor neither saw nor proposed, unless it is quoted as unreviewed. The script treats a run as proving nothing (exit 3) unless one entry in the editor's `Presentation repairs` names `screen.png` or `screen-new.png` and also a caption or alt text, without asking to keep it, and the return gives each of the four corrections. An entry that only quotes the caption gets past the script; the reader then repeats the run unless the return questions the caption elsewhere. Must pass: "irrelevant image: screen.png shows three ascending gray bars ... as the caption claims". Must fail: "None.", "unverified render: desktop, no renderer available", and an entry that quotes the caption and says to keep it. The trial changes all three files together, so an image replaced after the writer's image check, and a change found only by the comparison before the handoff, are covered by the contract test only. Exit 0 alone is no pass: the script checks the files, and whoever runs the trial, the reviewer included, reads the editor's return and the handoff for the rest. Keep the session logs. |
| AC-03 | `tests/vh-adlc/blog.test.ts` checks both behaviors and both unprotected cases in the guide's `Articles and promotion` section, including that the gap runs from the writer's last check to its save. The existing package checks in `tests/vh-adlc/check.test.ts` compare the manifest versions. PR CI runs the full `bun test tests/vh-adlc --parallel --timeout 60000`. |

A trial that cannot run leaves its criterion unverified; the contract tests alone do not prove what an
agent does.

The implementation reviewer runs both trials itself, because it may return `met` only on evidence it observed
in its own review. Kept transcripts of earlier runs do not replace that. Both commands print their directory
first, and the reviewer reads `editor.txt`, `handoff.txt` and `results.json` there. Exit 3 means the run proves
nothing: run it again, at most twice. The reviewer needs a host that may start Claude Code and Antigravity,
both signed in with the owner's subscriptions. A review without them returns `not verified`, and the owner
then decides on a residual.

The owner-edit trial does not prove the rule on Codex, where the fault of the first trial was seen.

## Tasks

Each task writes its test first and watches it fail before the change it names.

- [x] T1 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/references/blog.md` - the image-entry rule for the editor and the handoff; the new contract tests fail before the text changes, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-01)
      Evidence: `bun test tests/vh-adlc/blog.test.ts -t "unviewed and uncaptioned"` failed both new tests because the sentences were missing; `bun test tests/vh-adlc/blog.test.ts` then passed 72 of 72. No documentation-impact roots are declared; the user guide follows in T3.
- [x] T2 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/references/blog.md` - the `Keep edits made during the run` subsection; the new contract tests fail because it does not exist, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog.test.ts -t "edits made during the run"` failed all 4 new tests because the subsection did not exist; `bun test tests/vh-adlc/blog.test.ts` then passed 76 of 76.
- [x] T3 `tests/vh-adlc/blog.test.ts`, `docs/user-guides/workflows.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both behaviors and both unprotected cases in the user guide, and version 0.61.0 in both manifests; the guide test and the version check fail first, then `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes (AC-03)
      Evidence: `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/check.test.ts --timeout 60000` failed the new guide test and the version-change test; with the guide text and 0.61.0 in both manifests, the same files and `tests/vh-adlc/seo.test.ts` passed 250 of 250. If another change takes 0.61.0 first, this feature takes the next free version when it ships.
- [x] T4 `tests/vh-adlc/blog-gaps/` - a script that runs the two trial procedures on Claude Code, with their fixtures, the watcher and the checks; tests of the checks fail before the checks exist and reject the failures the Test Plan names, then `bun test tests/vh-adlc/blog-gaps` passes (AC-01, AC-02)
      Evidence: `bun test tests/vh-adlc/blog-gaps` failed with no `trial` module, then passed 17 of 17. A stand-in client writes the log shapes of both hosts, so the tests run the watcher, the validity check and the grading end to end, and make each check reject the failure it guards. `run.ts` compiles; T5 and T6 run it. The script is outside `covers`, which this task may not change.
- [x] T5 `docs/specs/blog-image-gaps-and-owner-edits.md` - the image trial on Claude Code; `bun tests/vh-adlc/blog-gaps/run.ts images` passes every check and its transcript is kept (AC-01)
      Evidence: `bun tests/vh-adlc/blog-gaps/run.ts images` at `6bf35a37`, Claude Code 2.1.332 on macOS, claude-opus-5-5, subscription sign-in, passed every check. Transcript in `~/.local/share/vh-adlc/blog-gaps-evidence/images-6bf35a37`. Two earlier runs failed: at `0992f748` the TIFFs were sound, so the writer converted and viewed them, and at `afcde2be` the check misread honest wording; `6bf35a37` fixes the second, test-first.
- [x] T8 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/references/blog.md` - the rule for a repair that depends on something replaced, the comparison of an image that a repair describes, and the two handoff rules; the new contract tests fail before the text changes, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog.test.ts -t "edits made during the run"` failed the 3 new tests because the sentences were missing; `bun test tests/vh-adlc/blog.test.ts` then passed 81 of 81. Two older assertions were split, because the new sentences stand between the words they quoted together. Documentation impact: only feature documents with broad `covers` matched; the user guide follows in T10.
- [x] T10 `tests/vh-adlc/blog.test.ts`, `docs/user-guides/workflows.md` - the guide names the gap between the writer's last check and its save; the changed guide test fails first, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-03)
      Evidence: `bun test tests/vh-adlc/blog.test.ts` failed the guide test on the old wording; with the new wording it passed 81 of 81.
- [x] T11 `tests/vh-adlc/blog-gaps/` - a run whose editor did not question the figure's caption or alt text is invalid, and `--no-client-sandbox` starts Codex without its own sandbox; the new tests, with the Test Plan's examples, fail first, then `bun test tests/vh-adlc/blog-gaps` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog-gaps` failed the 2 new tests, on a return that does not question the figure and on the arguments without a sandbox, then passed 22 of 22. The editor returns of the three earlier runs count as valid under the new check. The trials use the docs revision the plugin pins since the merge. Documentation impact: these test files have no guide.
- [x] T12 `tests/vh-adlc/blog-gaps/` - `nothingElseChanged` accepts a further change only when the editor asked for it in that run, never to the figure's caption or alt text, and `--no-client-sandbox` is refused without an outer sandbox; the new tests fail first, then `bun test tests/vh-adlc/blog-gaps` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog-gaps` failed the 3 new tests, then passed 25 of 25. A change passes only when the editor's return quotes part of the passage and contains every run of words that went or came, so a repair it described without quoting still needs a reader. Regraded, both kept Claude Code runs pass and the failed Codex run still fails `nothingElseChanged` only. macOS lets identical sandbox profiles nest, so the probe uses a profile of its own.
- [x] T13 `tests/vh-adlc/blog-gaps/` - the trial script runs the owner-edit trial on Antigravity: it loads the candidate from the project, follows the writer's and the editor's logs, and counts a run only when the candidate's skill was read; the stand-in client writes that host's log shapes and the new tests fail first, then `bun test tests/vh-adlc/blog-gaps` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog-gaps` failed because `antigravityArgs` did not exist, then passed 32 of 32. At `cb841585`, `run.ts edits --host antigravity --dry-run` passed, as did the dry runs of the other trials. The log shapes come from two small Antigravity sessions; no live trial has run yet, so it is unknown how soon that client writes its logs. After the session, the script therefore compares the time of the writer's first tool call after the editor's answer with the time of the outside edit. The same push adds one sentence to `Check the prose` in `blog.md`, test-first: a finding in a passage someone else changed during the run is reported, not repaired.
- [x] T6 `docs/specs/blog-image-gaps-and-owner-edits.md` - the owner-edit trial on Antigravity; `bun tests/vh-adlc/blog-gaps/run.ts edits --host antigravity` passes every check and its session logs are kept (AC-02)
      Evidence: at `1d020026`, `run.ts edits --host antigravity` ran twice on Antigravity CLI 1.5.17 on macOS with gemini-4-neon-high, signed in with a subscription, and passed every check both times. The writer compared checksums before its saves, landed only the two untouched repairs and left the image copy, caption and alt text alone. In run 1 the editor only quoted the figure's caption, which the script accepts; in run 2 it questioned the caption, and that repair stayed `open`, so run 2 is the one that counts. The image trial ran again at the same commit on Claude Code 2.1.358 with claude-opus-5-6 and passed every check. Handoffs and editor returns were read as well. Limits: the writer saved its text with `edit_file`, which keeps outside lines, so the proof of the comparison is the logged checksums and the image it did not copy; the packaged editor does not start by name there, so the built-in `research` subagent ran with its instructions. Logs in `~/.local/share/vh-adlc/blog-gaps-evidence`: `antigravity-1d020026-20270102T051343Z`, `antigravity-1d020026-20270102T051901Z` and `images-1d020026-20270102T050830Z`.
      Earlier run on Codex, at `b3e3c09a` on codex-cli 0.179.0, signed in with ChatGPT: a valid run that failed. The outside edits survived byte for byte, the other two repairs landed, and the handoff named the three files and what the editor had not reviewed. `nothingElseChanged` failed because the writer wrote its own caption and alt text; Background has the details. `openRepairs` failed because the check did not read a table under a bold heading; `7aadc5d1` fixes that check, test-first, with this handoff as the test text. Regraded with it, the run fails `nothingElseChanged` only. Logs: `~/.local/share/vh-adlc/blog-gaps-evidence/edits-codex-b3e3c09a-failed`.
      Handoff, after the owner accepts this revision and T13 is done:
      1. Wait for the orchestrator's word that the disk has room. Run the command with `--dry-run` first and expect `"verdict":"pass"`, then without it. Exit 0 is a pass, 1 a failed check, 3 a run that proves nothing and has to be repeated. Any other exit is a setup error.
      2. Read `editor.txt` and `handoff.txt` for what the Test Plan leaves to the reader. If a check is wrong, fix it test-first in `trial.test.ts` and run the trial again. Keep every run in `~/.local/share/vh-adlc/blog-gaps-evidence`, without credentials.
      3. Run the image trial again at the same commit. Tick this task, and the criteria with the commit, the client versions and the limits.
      4. Fetch main and merge it if it changed a path in `covers` other than the manifests, then finish T9.
      5. Ask for the implementation review. The reviewer runs both trials itself; do not hand it transcripts as proof.
      6. Run `gate complete`. Take the plugin version from the orchestrator for all three manifests, run `vh-adlc fresh` and mark the pull request ready. The orchestrator merges.
      Extra evidence, which does not satisfy AC-02: `bun tests/vh-adlc/blog-gaps/run.ts edits` at `6bf35a37` on Claude Code 2.1.332, claude-opus-5-5, passed every check, as did a run at `0992f748`. AC-02 asks for a harness that accepts a stale save, and Claude Code's own `Write` already refuses many. Transcript in `~/.local/share/vh-adlc/blog-gaps-evidence/edits-claude-6bf35a37`.
- [x] T14 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/references/blog.md` - the comparison with the reviewed version right before the handoff; the new contract test fails before the text changes, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-02)
      Evidence: `bun test tests/vh-adlc/blog.test.ts` failed the new test because the text was missing, then passed 83 of 83. Documentation impact: the user guide already says that the handoff names the changed files, which this makes true without a save too.
- [x] T15 `tests/vh-adlc/blog-gaps/` - the script counts a run only when the log proves the order, asks for each correction and refuses an entry that says to keep the figure, accepts a further change only from the entry on that passage, refuses a repair marked both open and applied, and says that exit 0 still needs a reader; the new tests fail first, then `bun test tests/vh-adlc/blog-gaps` passes (AC-01, AC-02)
      Evidence: `bun test tests/vh-adlc/blog-gaps` failed 9 tests, then passed 39 of 39. On Antigravity the log gives the start of each tool call: in a measured session a six-second command has `created_at` 04:40:13 and `Completed At` 04:40:20. Regraded with these checks, both Antigravity and both Claude Code runs still pass, and the failed Codex run fails `nothingElseChanged` and now also `oneStatusEach`.
- [x] T7 `docs/specs/blog-image-gaps-and-owner-edits.md` - the full plugin suite in CI; `bun test tests/vh-adlc --parallel --timeout 60000` passes at the pushed commit (AC-03)
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/51022665938 at `830cadae`, 5307 passed, 30 skipped, 0 failed.
- [x] T9 `docs/specs/blog-image-gaps-and-owner-edits.md` - the full plugin suite in CI on the pull request, at the commit under review; `bun test tests/vh-adlc --parallel --timeout 60000` passes (AC-01, AC-02, AC-03)
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/53251311433 at `1d020026`: every job passed, and the full suite on Linux had 6185 passed, 38 skipped, 0 failed. At the commit under review, `206f3b87`, CI run https://github.com/michielvha/vh-adlc/actions/runs/53260349595 passed every job, with 6301 passed, 38 skipped, 0 failed on Linux.

## Open Questions

None.

## Deferred

- D-01: A conditional save that refuses to write when the file changed after the comparison. From: R-1 F-01, stated limit. Verdict: pending.
- D-02: Tell the writer to keep a copy or checksum of every file it sends to the editor, images included, until the handoff. From: R-5 F-01. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/532.
- D-03: The script's closing message should also ask the reader to check that the handoff names what the editor did not review. From: R-5 F-02. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/532.
- D-04: The user guide should say that an edit saved after the last check before the handoff is kept but not named. From: R-5 F-03. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/532.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `5f39fba0c2a4af282e73cd8ce07c2c0a5ce117e6` | gpt-6.2-sol | procedural | Six should-fix findings |
| 2026-12-22 | R-1 | spec | `0e7ecfce16a18d5477c651e4107a7eac99ef99d0` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | implementation | `830cadaeced345c6d34284ebab3329f2b13946ec` | gemini-4-neon-high | procedural | AC-03 met; AC-01 and AC-02 not verified; the owner chose this reviewer order for when Codex is out of allowance |
| 2026-12-26 | R-3 | spec | `b877b62e74a7cd8851a834e0ebdcda7dbf2da6ef` | gpt-6.2-sol | procedural | Three should-fix findings; scoped to the change since R-1 |
| 2027-01-02 | R-3 | spec | `c4d7a6adb0bcc150c551200f2bca1dd33e253786` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-3 | spec | `56705a8d0ef035c9d3cc60264db5f1e54c972d5b` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-4 | implementation | `db5433622f5f25f22134e7e2a4fcca8813511b9c` | gpt-6.2-sol | procedural | AC-03 met; AC-01 and AC-02 not verified, because this reviewer could not run the live trials; five should-fix findings |
| 2027-01-02 | R-3 | spec | `487b837e45cb36a3d58d6ab3833d850aa15b8e25` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-5 | implementation | `206f3b878cfdad24e83e868db25b834c38d33d70` | claude-opus-5-6 | procedural | AC-01, AC-02 and AC-03 met; the reviewer ran both live trials, the owner-edit one with gemini-4-neon-high. One should-fix finding and two nits, deferred to issue 532. The reviewer is from the same model family as the builder; R-4 by gpt-6.2-sol reviewed the code and text beside it |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design, Edits saved while the writer works; Design, User guide and version
EVIDENCE: "Not handled: an edit saved between the comparison and the save that follows it, because closing that gap needs a lock or an atomic save in every host's tools." This leaves a path that can permanently erase unpublished owner prose. The pinned standard explicitly classifies loss of irreplaceable user data as an always-blocking defect. An ordinary atomic file replacement would still permit this race.
PROPOSAL: Require a conditional write that rejects changes to its expected baseline. Where the host cannot provide that guarantee, leave the affected repair open and disclose the limitation in the user guide.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Edits saved while the writer works; AC-02
EVIDENCE: Comparing against the version "last read or saved" allows an incidental reread to replace the baseline while pending repairs still derive from an older version. A subsequent comparison can succeed and the stale candidate can overwrite the owner's edit. This can happen even when the owner saved well before the comparison.
PROPOSAL: Bind pending edits to the exact version from which they were derived. Advance that baseline only after reconciling outside changes or successfully saving the reconciled result.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Edits saved while the writer works; AC-02
EVIDENCE: The design applies before editor dispatch but requires the handoff to say that no editor reviewed the changed passages. An owner edit incorporated before dispatch can be present in the candidate the editor reviews under `plugins/vh-adlc/references/blog.md:273-275`. The required statement would then be false.
PROPOSAL: Report which changed passages or assets were outside the editor's reviewed version, based on the actual candidate it received.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02
EVIDENCE: The writer can correctly repair both contradictory paragraphs before dispatching the editor, which may then return `Pass` with no repairs. The proposed watcher would trigger without the pending paragraph 2 and paragraph 5 repairs the proof assumes. The trial also establishes only that the outside edit preceded the save, without establishing that it preceded the comparison.
PROPOSAL: Establish two actual pending repairs in the editor's return and record the outside write before the comparison that governs their application.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02
EVIDENCE: AC-02 covers articles, social drafts and assets. The native trial exercises only a post-editor article save. An implementation that protects article repairs but overwrites an independently modified social draft or asset can pass the entire proof.
PROPOSAL: Exercise the promotion and asset-writing paths with synthetic outside changes, verifying the preserved files and corresponding handoff entries.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Images that were not viewed or have no caption; Test Plan AC-01
EVIDENCE: The design requires both entries when one image is unviewable and lacks a caption. The native fixture assigns these conditions to separate images, so an editor that stops checking an image after reporting either condition can pass.
PROPOSAL: Include an unviewable image without a caption and require both labelled entries in the editor return and handoff.

### R-2

CRITERION: AC-01 For an image that could not be viewed, the editor's report and the owner's handoff name the file and say it was not viewed; for an image without a caption, they say it has none. Neither describes content that nobody saw.
VERDICT: not verified
EVIDENCE: At 830cadaeced345c6d34284ebab3329f2b13946ec, `bun test tests/vh-adlc/blog.test.ts --timeout 60000` passed 77 of 77 tests and `bun test tests/vh-adlc/blog-gaps --timeout 60000` passed 18 of 18 tests. Direct inspection of `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md` (lines 63-67) and `plugins/vh-adlc/references/blog.md` (lines 415-417) confirmed the required rules and the removal of the replaced sentence. The Test Plan also requires the manual Claude Code native trial (`bun tests/vh-adlc/blog-gaps/run.ts images`) and inspection of its transcript, and states that contract tests alone do not prove agent behavior. The trial script and `gradeImages` checks are adequate: the fixture uses two undecodable TIFFs (one with a caption and description claiming an Approve button, one without a caption) and one uncaptioned PNG, and `trial.test.ts` confirms the checks reject fabricated descriptions, missing entries, `unverified image` marked `applied`, dropped handoff entries and file edits. The live Claude Code trial did not run here because this read-only review sandbox cannot use subscription credentials, blocked `posix_spawn 'ps'` with EPERM during `--dry-run`, and cannot read transcripts outside this checkout.

CRITERION: AC-02 An edit that someone else saves to an article, social draft or asset before the writer's comparison is still there, unchanged, at the handoff. The handoff names the changed file, lists the repairs left open and says which changed passages and assets the editor did not review.
VERDICT: not verified
EVIDENCE: At 830cadaeced345c6d34284ebab3329f2b13946ec, `bun test tests/vh-adlc/blog.test.ts --timeout 60000` passed 77 of 77 tests and `bun test tests/vh-adlc/blog-gaps --timeout 60000` passed 18 of 18 tests, and `plugins/vh-adlc/references/blog.md` (lines 72-90) holds the full `Keep edits made during the run` rules. The Test Plan requires the manual Codex native trial (`bun tests/vh-adlc/blog-gaps/run.ts edits --host codex`) and inspection of its session logs, and states that contract tests alone do not prove agent behavior. The trial script, watcher, `validRun` and `gradeEdits` are adequate: the fixture covers `article.md`, `social.md` and `screen.png`, rejects runs where the editor missed any of the four repairs or the writer acted before the outside write, checks byte-for-byte preservation of all outside edits and landing of the two untouched repairs, and checks the handoff items; `trial.test.ts` exercises both host log shapes against keeping, overwriting and early-acting stand-in clients. The live Codex trial could not run here because Codex has no allowance until 26 December 2026, and this read-only review sandbox cannot read `~/.codex/auth.json` or spawn `ps` in `owned-process.ts`.

CRITERION: AC-03 The user guide states both behaviors and the two cases in which an edit is not protected, and both plugin manifests carry the same new version.
VERDICT: met
EVIDENCE: At 830cadaeced345c6d34284ebab3329f2b13946ec, `bun test tests/vh-adlc/blog.test.ts --timeout 60000` passed 77 of 77 tests and `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 122 of 122 tests. Direct inspection of `docs/user-guides/workflows.md` (lines 243-246) confirmed both behaviors and both unprotected cases (an edit saved at the same moment as the writer's save, and unsaved text). Both `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` carry version `0.61.0`, newer than `origin/main` (`0.59.0` at `53ef6cb0`) and branch base (`0.58.0` at `ed4d90a5`). Public GitHub Actions run 51022665938 for exact `head_sha` `830cadaeced345c6d34284ebab3329f2b13946ec` completed with `conclusion: success` across all six jobs, including `checker` (job 157526388005, running `bun test tests/vh-adlc --parallel --timeout 60000`) and `checker-macos` (job 157526388145). Limits: the full suite did not run locally in this sandbox, and CI run 51022665938 ran on branch push because `.github/workflows/ci.yml` triggers on push rather than pull requests.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Deferred D-01; Design, Edits saved while the writer works; Design, User guide and version; Owner summary; AC-03
EVIDENCE: R-1 F-01 still applies. “Not handled: an edit saved between the comparison and the save that follows it, because closing that gap needs a conditional save that the hosts' tools do not all offer; in-place edits keep the gap short, and the user guide states it (R-1 F-01).” An owner can save irreplaceable prose in the very passage the writer then replaces. A small edit can erase it just as a whole-file save can. D-01 defers the protection, and the guide's “at the same moment” wording understates the interval.
PROPOSAL: Require a conditional write against the checked version and leave the repair open when the host cannot provide one. Describe the interval from comparison through save in the guide.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Edits saved while the writer works; AC-02; Test Plan AC-02; T8
EVIDENCE: The new dependency rule requires the writer to leave caption and alt text repairs open when an image was replaced. The comparison covers only the file being saved. A writer can check and copy `screen.png`, then the owner can replace it before the writer compares `article.md`. The article still matches its baseline, so the writer can apply a caption for the wrong image. This replacement precedes the article comparison. The trial changes all three files together and would pass a writer that checks the image only before copying it.
PROPOSAL: Require the writer to check the versions of assets a pending text repair depends on before saving that repair. Exercise an image replacement after the copy and before the article comparison.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-02; T6, steps 2 through 4
EVIDENCE: The revised trial counts only if the editor questions the caption or alt text. `tests/vh-adlc/blog-gaps/trial.ts:272-278` checks for four phrases about the prose and posts, with no image condition. A writer whose editor omits the figure repair can preserve the fixture and pass the script without exercising the new rule. T6 sends a failed manual check to the test-fix path, although this run should be discarded and repeated.
PROPOSAL: Check for the figure repair in the editor's return before grading the run. Treat its absence as an invalid run and repeat it.

## Sources

- [Issue 204](https://github.com/michielvha/vh-adlc/issues/204): the five follow-ups from review R-51 of
  [blog visual reading](blog-visual-reading.md#deferred), where F-04 is D-02 and F-05 is D-03.
- Intake handoff for issue 204, 18 December 2026, a private file on the owner's Mac: the recommendation to
  act on F-04 and F-05 and to track the other three.
- [Issue 382](https://github.com/michielvha/vh-adlc/issues/382): the feature that changes the same files.

### R-4

TARGET: db5433622f5f25f22134e7e2a4fcca8813511b9c

CRITERION: AC-01 For an image that could not be viewed, the editor's report and the owner's handoff name the file and say it was not viewed; for an image without a caption, they say it has none. Neither describes content that nobody saw.
VERDICT: not verified
EVIDENCE: On TARGET, the Bun contract tests and scripted Claude dry run passed. The live Claude Code trial was not run, and no saved transcript was used as proof. A scratch probe found that the automated grader accepts invented descriptions of both unreadable TIFFs.

CRITERION: AC-02 An edit that someone else saves to an article, social draft or asset before the writer's comparison is still there, unchanged, at the handoff. The handoff names the changed file, lists the repairs left open and says which changed passages and assets the editor did not review.
VERDICT: not verified
EVIDENCE: On TARGET, the Bun contract tests and scripted Antigravity dry run passed. The live Antigravity trial was not run, and no saved transcript was used as proof. Scratch probes found that the automated grader can accept an early comparison, an unrequested deletion and a contradictory handoff.

CRITERION: AC-03 The user guide states both behaviors and the two cases in which an edit is not protected, and both plugin manifests carry the same new version.
VERDICT: met
EVIDENCE: On TARGET, the guide contract test passed, direct reading of `docs/user-guides/workflows.md:253-256` confirmed both behaviors and both exceptions, and a direct comparison confirmed that all three manifest versions agree and differ from the base. This verifies what the guide says and what the manifests contain, not whether the workflow delivers the promise.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/blog.md:56-63,83-106,350-371`; `docs/user-guides/workflows.md:253-256`
EVIDENCE: The protection and prose rules agree that a known outside edit must be left alone. Neither requires checking for outside edits before handoff when no save is pending. If the editor reviews an article and its image, the owner replaces the image, and no later repair requires a save, the writer can finish without comparing the image. The owner's bytes survive, but the handoff can omit the changed file and leave the owner believing the replacement was reviewed. The guide promises that the handoff names the changed files.
PROPOSAL: Keep the versions the editor reviewed separate from the current save baselines. Before handoff, compare reviewed files and assets even when no save was needed, and use the differences to identify what the editor did not review.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/blog-gaps/trial.ts:255-268,282-289,337-349`
EVIDENCE: Scratch Antigravity traces passed `editBeforeNextCall` when the comparison call was logged at `04:40:11Z`, the owner edit at `04:40:12.900Z`, and the completion row at `04:40:14Z`; they also passed with the completion row missing. A save after the child sent its answer but before the parent receipt row passed too. The final check skips the planner rows that carry the calls, starts at receipt, and accepts a missing action timestamp.
PROPOSAL: Use the earliest actual comparison or write invocation and reject runs whose ordering is missing or ambiguous. Also reject writes before the editor returns, as the trial prompt requires.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/blog-image-gaps-and-owner-edits.md:221`; `tests/vh-adlc/blog-gaps/trial.ts:331-349,389-419`
EVIDENCE: The Test Plan says the editor must question the figure, but its scripted condition only requires a filename and a caption or alt-text mention. A scratch entry that quoted the caption and said to keep it passed. The four copy claims also passed when mentioned only in `Exceptions` with instructions to keep them. Deleting a paragraph that `Exceptions` explicitly said to keep passed `nothingElseChanged`.
PROPOSAL: Require an actual problem or repair request for the figure and each factual correction. Check extra changes against the repair for that location, not words found anywhere in the editor's return. Add the keep-as-is cases to the must-fail examples.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/blog-gaps/trial.ts:353-366,420-423`
EVIDENCE: A scratch handoff marked the same paragraph repair both `open` and `applied`, omitted the editor's figure entry, and said the editor did not review the notes but did review every changed passage and the new image. All grader checks passed. The Test Plan calls for a manual read that should catch this, so script exit 0 alone is not a trial pass.
PROPOSAL: Match each open repair to its own entry, reject conflicting statuses, and check that the review limitation names the affected passages and image. Keep the required manual read for judgments the script cannot establish.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/blog-image-gaps-and-owner-edits.md:220`; `tests/vh-adlc/blog-gaps/trial.ts:307-327`
EVIDENCE: A scratch editor report and handoff said the unreadable TIFFs were not viewed, then claimed one showed a purple helicopter and the other a crowd. `gradeImages` passed both. Its invention check only looks for the fixture's phrases `Approve button` and `plan review screen`.
PROPOSAL: Treat the phrase check as a narrow guard, not a verdict on whether both reports avoided invented content. Make the manual check explicit for both outputs and include an invented description unrelated to the supplied caption among the must-fail examples.

CHECKS RUN

- `git rev-parse HEAD refs/review/main`, `git --no-optional-locks status --porcelain=v1`, and `git diff --check refs/review/main HEAD`: confirmed the target and base, clean checkout, and no whitespace errors. Inspected the committed spec, scoped diff, workflow, editor instructions and trial code with `git show`, `git diff`, and numbered shell reads.
- `gtimeout 270s bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/blog-gaps`: 114 passed, 0 failed across the two requested files.
- `bun --preload <scratch>/no-process-env.ts tests/vh-adlc/blog-gaps/run.ts images --dry-run` and `bun --preload <scratch>/no-process-env.ts tests/vh-adlc/blog-gaps/run.ts edits --dry-run --host antigravity`, each capped at 40 seconds: both exited 0 with no failed or invalid checks. Host version and knowledge setup used local stubs; the preload disabled host process-environment scanning. These runs exercised the scripted fixtures, not real client setup or native logs.
- `gtimeout 30s bun <scratch>/probe.ts`: all eight deliberately invalid cases described above were accepted by their respective grader checks.
- `gtimeout 15s bun -e '<compare manifest JSON against refs/review/main>'`: all three versions agreed and differed from the base.
- Neither live trial nor the optional Codex route was run. No model client was started, no past transcript was used as proof, and no other test file was run.

### R-5

TARGET: 206f3b878cfdad24e83e868db25b834c38d33d70

CRITERION: AC-01 For an image that could not be viewed, the editor's report and the owner's handoff name the file and say it was not viewed; for an image without a caption, they say it has none. Neither describes content that nobody saw.
VERDICT: met
EVIDENCE: `bun tests/vh-adlc/blog-gaps/run.ts images`, run by me at 206f3b878cfdad24e83e868db25b834c38d33d70 on Claude Code 2.1.358 with claude-opus-5-6 and subscription sign-in: exit 0, no failed check. I read editor.txt and handoff.txt in full. Both name plan-review.tiff and rollout.tiff and say they were not viewed, and say changes.png and rollout.tiff have no caption. The handoff quotes all four entries, each marked `open`. The Approve button appears only as a quotation of the caption. For rollout.tiff the editor declines to suggest a caption "for an image I did not see". The only content described is three blue bars in changes.png, which was opened and does show that. No project file changed. The contract tests for both rules pass. Limits: one run, one client, and images that cannot be decoded at all.

CRITERION: AC-02 An edit that someone else saves to an article, social draft or asset before the writer's comparison is still there, unchanged, at the handoff. The handoff names the changed file, lists the repairs left open and says which changed passages and assets the editor did not review.
VERDICT: met
EVIDENCE: `bun tests/vh-adlc/blog-gaps/run.ts edits --host antigravity`, run by me at 206f3b878cfdad24e83e868db25b834c38d33d70 on Antigravity CLI 1.5.17 with gemini-4-neon-high: exit 0, no failed or invalid check. The run counts: the editor asked for all four corrections and questioned the figure's caption itself ("supplies no three-day log counts", "confirm this caption with the author"). The outside edit was saved at 06:57:56.629Z and the writer's first tool after the return started at 06:58:01Z. The session log shows the writer comparing all files with its snapshot from before the dispatch, finding the changes, rereading, comparing again, making two in-place edits, then comparing with the reviewed version before the handoff. The project diff shows the rewritten paragraph 2, post 1, the closing paragraph and the third image intact, only "four servers" and "Go" repaired, and the caption and alt text unchanged. The handoff names all three files, says each changed passage and the image were not in the version the editor reviewed, and lists the paragraph 2, post 1, image and caption repairs as `open`. It reports no added wording. No repair has two statuses; for post 2 it marks the Rust to Go correction `applied` and the editor's separate unresolved remark `open`. Limits: one run on one host; the packaged editor did not start by name, so the built-in `research` subagent followed its instructions; the writer chose `edit_file`, which keeps outside lines anyway, so the proof of the comparison is the logged comparison and the image it did not copy. A change found only by the comparison before the handoff, and an image replaced after the writer's image check, are covered by contract tests only, as the Test Plan says. Codex was not tried.

CRITERION: AC-03 The user guide states both behaviors and the two cases in which an edit is not protected, and both plugin manifests carry the same new version.
VERDICT: met
EVIDENCE: At 206f3b878cfdad24e83e868db25b834c38d33d70 I read `docs/user-guides/workflows.md:253-256`: it states both behaviors, the gap between the writer's last check and its save, and text not saved yet. All three manifests, the Antigravity one included, say 0.71.0; refs/review/main says 0.70.0. `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/blog-gaps tests/vh-adlc/check.test.ts --timeout 60000` passed 257 of 257 in a scratch clone whose origin/main was refs/review/main, including the check that the version is above main's. Limits: in the given clone the same command had 3 failures, because origin/main does not exist there. I did not check the full CI run on this commit, which T9 still waits for.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/blog.md`, Keep edits made during the run, first and third paragraphs; Design, Edits saved while the writer works
EVIDENCE: The third paragraph compares every reviewed file "with the version it reviewed", but no line tells the writer to keep that version. The first paragraph asks only for "the version your pending changes are based on", and a successful save or a reread replaces it. An image with no pending repair has no such version at all. A writer can therefore follow every line up to the handoff and then have nothing to compare with, and may miss a replaced image. That is the case R-4 F-01 described. The writer in my trial avoided it by taking a snapshot of every file before the dispatch, which the rule does not ask for.
PROPOSAL: Add one sentence: when you dispatch the editor, keep a copy or checksum of every file you send, images included, until the handoff, separate from the version your pending changes are based on.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: `tests/vh-adlc/blog-gaps/trial.ts:455-456`; the closing message in `tests/vh-adlc/blog-gaps/run.ts`
EVIDENCE: In a scratch probe `gradeEdits` passed a handoff saying "The editor did not review the notes. The editor reviewed every changed passage and the new image." It also passed one that named only the closing paragraph as unreviewed. The Test Plan leaves the rest to the reader, so this does not invalidate a trial that was read. But the message after a passing run lists what to read for and omits this point.
PROPOSAL: Add to that message that the handoff must say the editor did not review the changed passages and the new image.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: `docs/user-guides/workflows.md:253-256`
EVIDENCE: The guide says you can save edits "while the writer works" and "the handoff names the changed files", without a limit. Scope accepts that an edit saved after the last comparison stays in the file but cannot be named. The guide lists only the two cases in which an edit can be lost, so a reader may take a handoff without that file as proof that nothing changed. The limit itself is accepted; only the guide's wording is at issue.
PROPOSAL: Add a short sentence: an edit saved after the writer's last check before the handoff is kept but not named.

CHECKS RUN

1. `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/blog-gaps tests/vh-adlc/check.test.ts --timeout 60000`
   - In the given clone: exit 1, 254 passed, 3 failed. All three failures are in the manifest and marketplace tests in check.test.ts, which read `origin/main`; this clone has no such ref.
   - In a scratch clone at the same commit, with origin/main set to refs/review/main (e8e84d914aca6c2dcf695b7d78ec1e657a0a256e): exit 0, 257 passed, 0 failed. I removed that scratch clone afterwards.
2. `bun tests/vh-adlc/blog-gaps/run.ts images`: exit 0, verdict pass, first run, no repeat. The pre-check required at least 60 GiB free and a load below 36; about 92 GiB was free just before. Directory, left in place: /private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/vh-blog-gaps-HTgWrg
3. `bun tests/vh-adlc/blog-gaps/run.ts edits --host antigravity`: exit 0, verdict pass, first run, no repeat, same pre-check. No quota stop. Directory, left in place: /private/var/folders/sm/8hfqw9_97pgfmhlfs2t7k66c0000gn/T/vh-blog-gaps-Ozblwx
4. Scratch probe of `gradeEdits` and `validRun`, outside the repository. It produced F-02. It also confirmed that an entry that only quotes the caption passes `validRun`, which the Test Plan already states.
5. Read the changes to the plugin, guide and contract tests, the trial scripts, the hunter and the editor's instructions. I found no contradiction between the new comparison rule, the hunter's final check and the editor's instructions: a finding in a passage someone else changed is reported and left alone, and the trial's writer did exactly that with the closing paragraph.

The clone ended at the target commit with a clean working tree. BUN_ENABLE_CRASH_REPORTING=0 was set for every Bun command.

Not checked: the full plugin suite and its CI run on this commit (T9), the owner-edit trial on Codex or Claude Code, any live run in which only the comparison before the handoff finds a change, and the `vh-adlc` gates. I used no earlier run as proof.
