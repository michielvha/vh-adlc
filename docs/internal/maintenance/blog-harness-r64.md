# Maintenance: five blog scenario harness checks (R-64)

## Definition

Outcome: the five harness findings in [#232](https://github.com/michielvha/vh-adlc/issues/232) are repaired, each with a
regression test seen failing first.

Preserved contract: what the blog operation promises. Nothing under `plugins/` changes, and Scope, Design and
Acceptance Criteria of `docs/specs/blog-visual-reading.md` stay as accepted. The scope of
[#204](https://github.com/michielvha/vh-adlc/issues/204) and [#223](https://github.com/michielvha/vh-adlc/issues/223) is untouched.

Scope decision: the [workstream ledger](https://github.com/michielvha/vh-adlc/issues/179) records that the coordinator approved
the recommended scope under the owner's delegation of 2026-11-30. For F-04 and F-05 the spec's Test Plan wording is
aligned to its accepted Design: evidence screenshots stay outside the project, and a `Rendered checks:` reason holds no
semicolon.

Task base: `d58aacff82ddb7812a92256cc3aaf4e626b6db92`

Affected paths: `tests/vh-adlc/blog/visual.ts`, `tests/vh-adlc/blog/run.ts`, `tests/vh-adlc/blog/workspace.ts` (new),
`tests/vh-adlc/blog/visual.test.ts` (new), the `git` helper in `tests/vh-adlc/lifecycle/fixtures.ts`, the Test Plan section of `docs/specs/blog-visual-reading.md`, and this record.

Verification inputs: the affected paths, `tests/vh-adlc/blog.test.ts`.

Proposed change:

- F-01: a Setext heading is a heading block, and a treatment needs a paragraph on both sides. List text still counts as
  body words. The block parser reads the Markdown that articles use and is not a full CommonMark parser. Not handled:
  list items without text.
- F-02: the citation, whitespace folded, equals the author's name.
- F-03: a figure has alt text only when every image element in it does.
- F-04: `visual-rendered` gets a `TMPDIR` outside the project, its file checks cover the whole project, and its
  preflight checks that the sandbox can write to that directory. The other scenarios keep `.scratch/`.
- F-05: the standalone `unverified` reason rejects a semicolon.
- The shared `git` test helper drops every inherited `GIT_*` variable, so a caller's repository, index and
  configuration never reach a fixture (R-4 F-01, R-5 F-01).

Required checks:

- `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/blog/visual.test.ts --timeout 60000` passes, and the new tests fail
  on the unrepaired checks.
- A strict typecheck of `run.ts`, `visual.ts`, `workspace.ts` and `visual.test.ts`.
- `vh-adlc lint` of the spec.
- PR CI, which runs the full suite.

Not part of this task: the nineteen native scenarios, which #232 also asks for. They have not run on this harness, so
#232 stays open.

## Evidence

- Base `d58aacff`, macOS, Bun 1.4.5: the investigation's probe reproduced all five findings. Its output is byte-identical
  to the one recorded at `cd769d32`.
- `920ff4e4` moves the runner's checks into importable helpers with their behaviour unchanged and adds the tests. The
  required test command gives 61 pass, 9 fail, and each finding has at least one failure on its own defect.
- Repair commit, the child of `920ff4e4`: the same command gives 70 pass, 0 fail. The review fixes add cases, recorded
  under each review. `visual.test.ts` passes ten times in a row (`--rerun-each=10`).
- Typecheck with TypeScript 5.9.3, `strict` and `noUnusedLocals`: no errors.
- After R-8, the block parser was compared with Bun's Markdown renderer on 200,000 random combinations of 2 to 8 paragraph,
  list, rule, heading and underline lines with nested items, leaving out inputs that render indented code or start with `---`. The word count and
  whether a paragraph exists agree on every one. Before the nested lines were added, an empty list
  item among the lines made about 2% differ, which is the case not handled.
- `codex sandbox` (codex-cli 0.179.0, macOS) with the runner's settings wrote to a `TMPDIR` beside the project. A write to
  another directory beside the project was refused.
- CodeQL alert 34 on `dd4abcbf` led to one more defect: an unclosed comment counted as a caption. At `4859a679` the caption is
  the text between the comments and tags of one scan. Its test was seen failing on the code R-9 reviewed. The required test
  command gives 75 pass, 0 fail, and the same strict typecheck, rerun on that code, reports no errors.

Not run: the native scenarios, and `visual-rendered`'s preflight as a whole.

## Reviews

### R-1

Target: `c7ec159c52969f90165f91b2167a3e0d2336990e`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-00-21-01a29be8-49d6-7c53-80b7-dcf1bcefad93.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:152-174`, AC-01 and AC-02  
EVIDENCE: At `c7ec159c`, `bodyWords` returns 800 for a 799-word paragraph followed by a blank line and `---`. The parser recognizes the thematic break but still counts it as prose, misclassifying the article.  
PROPOSAL: Exclude thematic breaks from the word count and add a regression at the 800-word boundary.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:109-111`, R-64 F-01  
EVIDENCE: A figure between `-\n  Before item.` and `-\n  After item.` passes both placement predicates. Bun's Markdown renderer confirms that both surrounding blocks are lists.  
PROPOSAL: Recognize list markers followed immediately by a newline and test this placement case.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:218`, `tests/vh-adlc/blog/visual.ts:292-304`, R-64 F-03  
EVIDENCE: A figure containing `<img src="asset-1.png" alt="First">` and `<img src="asset-2.png" data-alt="Second">` passes `addedImagesDescribed`. The attribute matcher accepts `data-alt` as `alt`, leaving the second image without accessible alt text.  
PROPOSAL: Match complete HTML attribute names and add a regression for the second image missing its actual `alt` attribute.
```

Dispositions: all three are fixed in the commit that stores this review, each with a test case seen failing at `c7ec159c`
(3 tests failed). The required test command then gives 71 pass, 0 fail, and the typecheck reports no errors.

### R-2

Target: `2968339c5dcd6d4eaa825a3e70fce146beb8f166`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-03-19-01a29bea-ff52-7081-8111-2ed6dc92d028.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/blog/visual.ts:154-157`, R-64 F-01  
EVIDENCE: An ordered list followed by a blank line and a paragraph indented two spaces renders as a separate paragraph in Bun's Markdown renderer. Both treatment-placement predicates incorrectly reject a figure between that paragraph and another body paragraph.  
PROPOSAL: Track the indentation required by the actual list marker and add a regression for this valid placement.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:218-223`, R-64 F-03  
EVIDENCE: A figure with one correctly described image and a second image containing `title='alt="Second"'` passes `addedImagesDescribed`. The attribute matcher mistakes text inside the title for an actual alt attribute.  
PROPOSAL: Parse attribute boundaries with awareness of quoted values and add a regression for the missing alt attribute.
```

Dispositions: both are fixed in the commit that stores this review, each with a test case seen failing at `2968339c`
(2 tests failed). A list keeps later paragraphs only from the column its item's text starts at, and attributes are read one
by one with their quoted values. The required test command then gives 71 pass, 0 fail, and the typecheck reports no errors.

### R-3

Target: `55ac3f1a9e7cf0fd089ecf1afc9ec833846deff6`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-06-12-01a29bed-a38c-7f40-85cc-c011da853be1.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:113-117,145,162-164`, R-64 F-01  
EVIDENCE: Both placement predicates return `true` when the text preceding a figure is `1.\tItem\n\n    List paragraph.`. Bun's Markdown renderer confirms that both paragraphs belong to the ordered list. Replacing tabs with four spaces ignores their actual column position.  
PROPOSAL: Calculate indentation using Markdown tab stops and add a regression asserting that this placement fails.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:154-164`, R-64 F-01  
EVIDENCE: `bodyWords("1. Item.\n\n   Second list paragraph.\n   ---")` returns four. Bun renders the three words above the underline as a Setext heading inside the list, leaving only one body prose word.  
PROPOSAL: Recognize Setext headings within list items and verify their exclusion from the body word count.
```

Dispositions: both are fixed in the commit that stores this review, each with a test case seen failing at `55ac3f1a`
(2 tests failed). Tabs expand to four-column stops, and an underline inside a list item makes its paragraph a heading. The
required test command then gives 72 pass, 0 fail, and the typecheck reports no errors.

### R-4

Target: `4424f218000b06410d9c8398aeec58772b9c7de4`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-09-29-01a29bf0-a67d-72e1-bd80-8ce90c74ba7a.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/blog/visual.test.ts:115-117`, `tests/vh-adlc/lifecycle/fixtures.ts:23-25`  
EVIDENCE: The new fixture tests inherit Git environment variables when running `git init` and `git add`. With `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` pointing to a separate disposable repository, the rendered scratch test failed because it inspected that repository instead of its fixture. This violates the test isolation requirement in `conventions/testing.md` and risks modifying the caller's index.  
PROPOSAL: Clear repository-specific Git environment variables for fixture commands and verify that the caller's index remains unchanged.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:179-199`, R-64 F-01  
EVIDENCE: For `"- List item.\n\n  ---\n\n  Continuation paragraph."`, Bun's Markdown renderer places the thematic break and continuation inside the list. The harness instead marks the continuation as a body paragraph, causing both treatment-placement predicates to accept invalid placement. Indenting the break four spaces also causes `bodyWords` to count the break as a word.  
PROPOSAL: Recognize thematic breaks relative to list indentation, preserve list membership across them, and add regressions for both placement and word count.
```

Dispositions: both are fixed in the commit that stores this review, with test cases seen failing at `4424f218` (3 tests
failed). The `git` helper that the fixtures share drops the repository variables, and a break indented to a list item's text
stays in the list. The required test command then gives 73 pass, 0 fail, and the typecheck reports no errors.

### R-5

Target: `3dbe6f4fa3110ad7193d3ae2bbacfc80594ced01`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-12-55-01a29bf3-c9e1-7ee1-b2fd-80e0c286f1c9.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/lifecycle/fixtures.ts:24-26`, R-4 F-01  
EVIDENCE: The fixture helper retains `GIT_CONFIG_PARAMETERS` and `GIT_CONFIG_COUNT`. Independent probes using disposable repositories confirmed that both can cause a caller's pre-commit hook to execute during a fixture commit. The repository isolation repair is incomplete.  
PROPOSAL: Clear Git's repository-local environment variables comprehensively and add a regression confirming that caller-configured hooks do not execute inside fixtures.
```

Disposition: fixed in the commit that stores this review. The helper drops every inherited `GIT_*` variable, and the test
with a caller's variables also sets the two configuration forms; it was seen failing at `3dbe6f4f`. The required test
command gives 73 pass, 0 fail, the typecheck reports no errors, and three lifecycle test files that use the helper pass
(50 tests).

### R-6

Target: `4ad99803e09d69fb27a20b116e257171fd8ace4e`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-17-05-01a29bf7-9a2e-7f30-9075-e0db3178c828.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: `tests/vh-adlc/blog/visual.ts:130-133`, `176-178`, R-64 F-01  
EVIDENCE: `bodyWords("- Item.\n  ***\n  Heading words\n  ---")` returns zero. Bun renders one list item, a thematic break and a Setext heading. Prepending 799 prose words produces a count of 799 instead of 800 because `itemHeading` walks backward across the thematic break.  
PROPOSAL: Stop the heading search at thematic breaks and add a regression at the 800-word boundary.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:258`, `328-330`, R-64 F-03  
EVIDENCE: A figure containing a correctly described image, a caption and `<!-- <img src="asset-2.png"> -->` fails `addedImagesDescribed`. The same figure passes at `920ff4e4`. The new check mistakes commented markup for an image element.  
PROPOSAL: Exclude HTML comments when identifying image elements and add a regression for this valid figure.
```

Dispositions: both are fixed in the commit that stores this review, with test cases seen failing at `4ad99803` (2 tests
failed). The comparison with Bun's renderer was then widened and showed one more case, an underline directly under a break
in a list item, which is fixed too. The required test command gives 73 pass, 0 fail, and the typecheck reports no errors.

### R-7

Target: `b6f8ffbf594731b81ecccea29421f6b672cf4515`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-20-40-01a29bfa-e39e-7590-94df-431e6f16d2c5.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:176-178`, R-64 F-01  
EVIDENCE: `bodyWords("- Outer.\n  - Middle.\n    - Nested heading\n      ---\n")` returns 5 instead of 2. Bun renders the nested heading as `<h2>`. Prepending 795 prose words incorrectly reaches the 800-word threshold.  
PROPOSAL: Recognize Setext underlines relative to their enclosing list item and add a regression at the threshold.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:258,328-330`, R-64 F-03  
EVIDENCE: A figure with a correctly described image and `<figcaption title="Example: <img>">The plan screen</figcaption>` passes `addedImagesDescribed` at `920ff4e4` but fails at the reviewed commit. The matcher mistakes text inside the caption's attribute for a second image element.  
PROPOSAL: Respect quoted attribute boundaries when identifying image elements and add a regression for this valid figure.
```

Dispositions: both are fixed in the commit that stores this review, with test cases seen failing at `b6f8ffbf` (2 tests
failed). The parser now tracks each open list item, and tags are found by scanning every tag with its quoted attributes, the
caption's included. The required test command gives 73 pass, 0 fail, and the typecheck reports no errors.

### R-8

Target: `44d4b4171df0910e29581f519b88ed83e6f48973`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-25-16-01a29bff-19ab-7572-b766-e1e4344993b3.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:160-200`, R-64 F-01  
EVIDENCE: `bodyWords` counts an indented `## Heading only` followed by 797 prose words as 800 words. Both placement predicates also accept a figure between that heading and a paragraph. Bun's Markdown renderer confirms the first block is a heading.  
PROPOSAL: Recognize valid indented ATX headings and add regressions for word count and treatment placement.

FINDING: F-02  
KIND: factual  
SEVERITY: should-fix  
WHERE: `tests/vh-adlc/blog/visual.ts:329-331`, R-64 F-03  
EVIDENCE: `addedImagesDescribed` accepts a figure with two correctly described images whose only caption is `<!-- <figcaption>Screen</figcaption> -->`. It also accepts caption markup appearing solely inside an image's `title` attribute. Neither figure has a rendered caption.  
PROPOSAL: Apply the comment-aware and attribute-aware tag scanner to captions and add regressions for both cases.
```

Dispositions: both are fixed in the commit that stores this review, with test cases seen failing at `44d4b417` (3 tests
failed). A `#` heading is found at any valid indentation and inside list items, and the caption is read with the same tag
scanner as the images. The required test command gives 74 pass, 0 fail, and the typecheck reports no errors.

### R-9

Target: `1c2320f76d4b82286354d56da9ca47501b821971`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-29-12-01a29c02-b305-75b0-9323-e68496e32d78.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
NO FINDINGS
```

The code changed once after this target, for CodeQL; R-10 covers that change.

### R-10

Target: `4859a6794bcd38756b6897085703d892b795c0e3`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-37-24-01a29c0a-370d-7363-894e-cbf20313d6d5.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
FINDING: F-01  
KIND: factual  
SEVERITY: should-fix  
WHERE: `docs/internal/maintenance/blog-harness-r64.md:304-308`  
EVIDENCE: R-9's target predates changes to `visual.ts` and `visual.test.ts`. The focused suite now passes all 75 tests, and the new regression fails against R-9's implementation. The record contains no current strict typecheck evidence.  
PROPOSAL: Record the new review and commit-specific typecheck evidence before declaring PR CI the sole remaining check.
```

Disposition: resolved by the commit that stores this review, which records this review and the typecheck at `4859a679`. That
commit changes only this record.

### R-11

Target: `3cbd55e774f056739bed90ce8a98aa9d5e7edb12`
Model: gpt-6.2-sol, attested from Codex session log `rollout-2026-12-22T05-54-15-01a29c19-9fa8-7033-b297-2b4e5679674b.jsonl` (the reply's own header said `MODEL: unknown`).
Isolation: procedural. The command route has no maintenance kind ([#205](https://github.com/michielvha/vh-adlc/issues/205)),
so this was a separate `codex exec` run with the model from `.vh-adlc/loop.yaml`, `-s workspace-write`, in a private clone
that was unchanged afterwards.

```text
NO FINDINGS
```

This review confirms that R-10's finding is resolved. It ran on the PR head, and is stored after the merge.

## State

Locally complete. R-11 is current and has no findings, and every required check was observed. PR CI passed on `3cbd55e7`
([run 50973844277](https://github.com/michielvha/vh-adlc/actions/runs/50973844277); Linux full suite 5147 pass, 0 fail, 30
skip). [PR #394](https://github.com/michielvha/vh-adlc/pull/394) merged as `3e463ed7`.
#232 stays open for the nineteen native scenarios, which were not rerun.
