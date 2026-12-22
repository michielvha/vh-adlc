---
status: complete
status_description: "All four criteria met; implementation review R-3 is clean. Ready to ship."
issue: https://github.com/michielvha/vh-adlc/issues/382
branch: feat/content-discoverability
goal: "An adopter can map useful answers to reader questions and improve the discoverability of technical articles using evidence and existing editorial and SEO workflows."
covers:
  - plugins/vh-adlc/references/blog.md
  - plugins/vh-adlc/references/seo.md
  - plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md
  - plugins/vh-adlc/agents/vh-adlc-seo.agent.md
  - plugins/vh-adlc/skills/vh-adlc-blog/
  - plugins/vh-adlc/skills/vh-adlc-seo/
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/blog.test.ts
  - tests/vh-adlc/seo.test.ts
  - tests/vh-adlc/content-discoverability/
---

# Plan: Content discoverability in the blog and SEO workflows

Give adopters an optional discoverability review for articles and a question-to-page coverage analysis in SEO assessment.

## Context

### Owner summary

The blog workflow can draft and review source-grounded content and promotion copy. The SEO workflow checks answer-first positioning, technical discovery and supplied measurements. Neither procedure systematically connects a reader's question to the answer a particular article or inspected page provides.

When an adopter asks for discoverability review, the writer and its independent editor will assess whether the article makes the intended answer easy to find and understand. They will propose the smallest useful changes, preserve protected wording and the author's voice, and avoid inventing evidence. A promotion brief can request several distinct posts derived from one article.

The SEO assessor will use the questions and unbranded queries supplied by the adopter to report which inspected pages answer each question, where an observed answer needs work, and where evidence is incomplete. It will identify relevant internal linking opportunities and pass concrete article briefs to the existing blog workflow. This uses the existing report, page request budget and authority limits. Other SEO assessments and article requests retain their current entry points. No new runtime or external service is needed.

Focused contract tests and a reproducible native trial using synthetic article and site fixtures are planned. The trial will check useful review output, preservation of protected wording, distinct promotion drafts and editor inputs and responses, evidence-backed coverage and unknowns. It will cover both sufficient and insufficient promotion material and the existing category-query adapter input. The advisory review at the initial draft identified five gaps in these checks and the coverage classification. All five are addressed in this version. No implementation evidence exists yet. Neither the trial nor the guide's marketing statistics can establish placement or citation growth. Acceptance permits local implementation and verification under the existing loop. Shipping and merging retain their separate authority.

### Background

Adopters of the blog and SEO workflows can already assess writing and search visibility, but when creating or revising content they have to manually connect their audience's questions with actual answers on their site. A missing or ambiguous answer can leave a prospective user without needed guidance. We have no measured frequency or traffic loss. The simplest repair is to extend the existing Markdown procedures and editor prompts, with a small reproducible trial. A new content engine, campaign database or autonomous workflow would add cost without solving this particular problem better.

At `291565fa1e2832d439b8571b5fc60c501c5c5099`, `plugins/vh-adlc/references/blog.md:10-32` defines audience, source grounding and conservative revisions. Its promotion procedure starts at line 216 and sends readers to the canonical website URL. Its editor (`plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md:17-28`) asks for minimal repairs and keeps exact wording protected. `plugins/vh-adlc/references/seo.md:40` already supports optional target unbranded category queries. Lines 152-157 cover technical answer-first and entity checks, lines 195-199 cover citation observations, and lines 201-207 cover content opportunities. The existing output contract at lines 218-236 has evidence-bearing findings and coverage. The campaign attribution changes at this revision already address promotion links and exports.

The owner supplied the PDF *Unlocking AI Visibility: B2B Marketer's Guide to LinkedIn*. It proposes topic clusters, question-aligned headings, summaries, concrete evidence and deriving posts from a long-form article. Its marketing statistics were not independently verified. Issue 382 records the requested follow-up.

## Scope

- Add an optional article discoverability pass to the existing blog writer and independent editor, activated by an explicit discoverability/content SEO request or adopter instructions for the article.
- Support a requested set of distinct social drafts derived from one article through existing promote mode.
- Extend the existing SEO content opportunities section to map adopter-supplied user questions and target unbranded queries to evidence from inspected pages and prioritize sourced content and internal-link opportunities.
- Update workflow documentation, the compatibility record for the evidence obtained, both plugin manifests and tests. Preserve the existing editor return and SEO report file formats and existing defaults, including report-only assessment.
- Outside scope: paid or new provider interfaces, additional site requests or new crawl budgets, automated posting, background monitoring, campaign scheduling, article publication or consumer repository changes, special ranking scores, search-demand estimates, marketing word quotas or claims of citation uplift.

## Design

### Article discoverability

Reuse the blog reference's brief, writing mode, independent editor and handoff. When the request or adopter explicitly opts in, record the intended audience question(s), gathering them from the brief, adopter instructions or an existing SEO finding supplied to this task. If none are available, identify an intended question from the brief and call it a proposed reader question, without implying search demand.

For each intended question, review the candidate's title and section headings, the location and clarity of the direct answer, definitions, and the usefulness of supported examples, data or comparisons appropriate to the subject. Suggest a short summary or comparison only where it helps the reader. A good declarative heading or narrative opening can pass. Retain the author's protected spans, working copy, technical detail, existing voice and treatment rules. Review-only requests and exact-wording requests may report gaps with locations and proposed repairs without changing protected copy. Missing evidence becomes an unresolved question or exception. Do not invent examples, product features, testimonials, statistics or claims of ranking benefit.

Supply the editor with the opt-in flag and reader questions along with the ordinary brief, original and candidate. The editor uses the same criteria and its existing `Copy repairs` and `Exceptions` lines. The writer's ordinary handoff records the question, location, minimal repair or unresolved evidence, or that the question is already answered. No extra permanent article metadata is required. The opt-in lives in the brief, so existing calls need no new argument or default content rewrite.

In promote mode, when several drafts are requested, honor the count and channel brief. Give each a distinct point traceable to the article, a direct opening and a useful takeaway; avoid repeating an idea in different words. If the article cannot support the requested count, deliver as many distinct drafts as it supports and explain the gap. Reuse existing public destination, campaign and availability checks, with any pending dependency in the handoff. The editor compares the set against the article and flags unsupported or repeated points via its existing return.

### SEO content opportunity

Use existing adapter entries for primary journeys and target unbranded category queries, and optionally a prose list of reader questions in the adapter or explicit request. Keep the scope of the request and its selected languages and origins. Label user-supplied questions as such, distinguish any suggested question from a measured query, and preserve the source of each. Activate coverage when either user questions or existing category queries are supplied. Treat category queries as reader topics to map, preserving their exact supplied wording and provenance. When neither input is supplied, continue the existing SEO assessment and record that question coverage was not assessed. A missing input list is not a failure or a reason to run more queries.

In `report.md` under `## Findings`, include a compact content coverage table when questions are supplied. For each question, record its origin (request or adapter), language if known, inspected candidate URLs, coverage and evidence. Use these coverage values:

| Term | Meaning |
| --- | --- |
| answered | At least one inspected readable page gives a substantive answer to the question; name the page and relevant passage. |
| partial | An inspected readable candidate addresses the question but omits or conflicts with a material part of the reader's task; name the gap and evidence. |
| absent in inspected pages | No answer was found in the named inspected corpus, with the inspected scope stated and any limits reported. Use only if the assessment can establish this within that scope without unresolved candidate coverage. |
| unknown | Relevant evidence is unavailable, e.g. an uninspected, blocked, redirected, truncated or unreadable candidate, or language or intent is ambiguous. State the reason. |

Use observed initial HTML text, request time/status and URL for positive and partial findings. Missing evidence may not establish that the site as a whole lacks an answer. For a gap with no answer in inspected pages, list the observed URLs and scope and qualify any recommendation. Combine evidence per question with this precedence: a substantive answer on a readable inspected page establishes `answered`, even if other candidates are unavailable. Otherwise, when an unavailable or ambiguous candidate could answer the question, use `unknown` and retain any observed partial evidence. With no unresolved plausible candidates, use `partial` if a candidate addresses the question incompletely, or `absent in inspected pages` if no inspected candidate answers it. In every case list individual candidate gaps, including when a complete answer exists. Report outdated answers only on dated source evidence, not merely a page's age. Overlap between pages is an opportunity only if the passages demonstrate shared intent and the difference or gap matters to a reader. Suggest a link by naming the observed source page, target page and reason a reader needs the target; distinguish from an observed broken link. Rank actionable findings using the existing findings fields and evidence; keep unknowns in the coverage section and owner handoff, without a new JSON schema or treating unknown as a measured value. For each proposed article or edit, include the intended question and source evidence so an owner can independently request the existing blog workflow. The assessment never automatically edits or invokes the writer.

All mapping uses evidence already available to the bounded SEO assessment. Existing robots, request-order, origins, once-only, 50-request cap, export and paid connector limits apply. Keep actual citation observations and campaign measurements distinct. There is no new persisted state or dependency; the existing isolated run directories, separate output paths and draft-only publication rules handle retry, concurrency and rollback as before. Older adapters remain valid.

## Acceptance Criteria

- [x] AC-01: An explicitly requested article discoverability review uses the audience question and source-backed readability criteria, produces minimal actionable feedback or an already-answered verdict, and preserves protected wording and existing article permissions. The independent editor gets the same opt-in and questions. Ordinary non-opted-in workflows keep their existing writing contract.
      Evidence: `bun tests/vh-adlc/content-discoverability/run.ts` at `2e5b49dc`, Claude Code 2.1.332 on macOS, claude-opus-5-5, subscription sign-in, trial `review`: the definition question returned already answered, the outage question returned unresolved evidence for the unsupported 40 percent claim, the project stayed byte-identical, and the independent editor received the opt-in and both questions and returned the same gap. `bun test tests/vh-adlc/blog.test.ts` covers the default contract. Limits: one synthetic article; that a request without the opt-in skips the review is proved by the contract test only.
- [x] AC-02: When the owner requests multiple promotion drafts based on an article, the writer and editor keep each substantive point distinct and article-backed, retain the existing link and availability checks, and report a shortage of supported points without padding the count.
      Evidence: `bun tests/vh-adlc/content-discoverability/run.ts` at `2e5b49dc`, Claude Code 2.1.332 on macOS, claude-opus-5-5, subscription sign-in, trials `promote-short` and `promote-full`: two drafts and a reported shortage from two supported points, three distinct drafts from three, the canonical URL in every draft, the destination reported pending, and the independent editor given each whole set. Limits: synthetic articles, channel-neutral copy, no campaign links.
- [x] AC-03: An SEO assessment with supplied questions or unbranded category queries reports evidence-linked coverage, including answered, partial, absent within the inspected scope and unknown where appropriate; it identifies relevant content and internal-link opportunities. With neither questions nor category queries supplied it continues the existing assessment and records the gap. It respects the existing request and output boundaries, and makes no ranking, currency or site-wide absence claim without evidence.
      Evidence: `bun tests/vh-adlc/content-discoverability/run.ts` at `2e5b49dc`, Claude Code 2.1.332 on macOS, claude-opus-5-5, subscription sign-in, trial `seo`: four adapter category queries mapped to answered (with the blocked FAQ listed), partial, absent in inspected pages and unknown; the install-to-backup link was proposed; the request record holds no blocked page; the adapter and fixture were unchanged. `bun test tests/vh-adlc/seo.test.ts` covers the branch with neither input. Limits: one loopback site; reader questions given in a request were not observed natively.
- [x] AC-04: The existing blog and SEO entry points and owner documentation describe the additions, both package manifests carry the same updated version, and the plugin's focused contracts and full suite pass.
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/50980831987 at `f7a806b419c50f36eca9664faf1addcbdefdc7a2`: the Linux `checker` job ran `bun test tests/vh-adlc --parallel --timeout 60000` over 317 files with 5222 passed, 30 skipped and 0 failed. R-3 read that run itself, ran the focused contracts and returned met. Its model name comes from the host's event log; the reply said unknown. Limits: `checker-macos` runs a portable subset.
      Evidence: R-2 returned not verified. Its full suite met missing Linux capabilities and denied process inspection in the review sandbox, then ended with exit 143 because the implementing session stopped it to relieve the host, as the owner had asked. CI passed the suite at `7727a36f`, not at the reviewed commit.
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/50972904822 at `7727a36fe06c67aa5c4a7a96703d6ebd80d920a8`, the merge of main into this branch: the full plugin suite passed on Linux (5196 passed, 30 platform skips, 0 failed). `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts` passed 121 of 121 at `b8cd9ee1`; the merge changed no covered file. Both manifests carry 0.58.0. Limits: macOS ran the portable subset only; the native trials ran on Claude Opus 5.5 (`claude-opus-5-5`), not Opus 5.6, and their transcripts at `2e5b49dc` are kept on the owner's Mac in `~/.local/share/vh-adlc/content-discoverability-evidence`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Extend `tests/vh-adlc/blog.test.ts` to check the opt-in, questions through writer/editor/handoff, minimal supported repairs and default/permission preservation. Run the native article trial in `tests/vh-adlc/content-discoverability/run.ts`: review a short existing synthetic article with an exact protected passage, an answered reader question and one unsupported answer; evidence must show the relevant locations and missing evidence, byte-identical article, and actual independent editor invocation with the opt-in/questions and its returned findings. If independent dispatch is unavailable, the criterion remains unverified. A rewrite of the protected passage, unsupported fact, generic keyword score or missing question fails. |
| AC-02 | Extend `tests/vh-adlc/blog.test.ts` for supported distinct drafts and the insufficient-material path. Run the native promotion trials via the same script: request three distinct posts from a fixture with two independently supported points, then request three from a fixture supporting three distinct points. Pass if the first covers both without invented claims or filler and notes the unsupported third, the second contains all three and no duplicates, and both retain the correct pending public destination status. Observe the independent editor receiving each set and its returned assessment. Missing independent-editor evidence leaves the criterion unverified. A duplicated point, fabricated third point, live publication claim or wrong canonical link fails. |
| AC-03 | Extend `tests/vh-adlc/seo.test.ts` for coverage vocabulary, source and language provenance, unknown/no-question behavior, scoped absence, outdated/link evidence and existing boundaries. The native SEO trial uses an owned loopback fixture with category queries in an existing adapter and no separate question list, including a readable complete answer with a relevant blocked candidate, a partial answer, a scoped missing answer, and an unanswered question with a robots-blocked candidate. Pass if the report maps each correctly with observed evidence, records the blocked candidate even for the answered question, proposes a useful contextual link and leaves unresolved blocked coverage unknown without requesting the blocked pages. Check request records and output files. A site-wide absence claim, a guess about a blocked page, invented metrics or changed fixture fails. The neither-input branch is covered by the procedure contract. |
| AC-04 | Run `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts`, then `bun test tests/vh-adlc --parallel --timeout 60000`. Verify both manifests, workflow docs and compatibility record at the implementation commit; distinguish the native host, fixture scope and unverified hosts. The prior SEO compatibility assertion must reflect the actual observed result. The native script saves its actual session transcripts and results in a new temporary directory for independent replay; unavailable host access is unverified, never a green trial. |

## Tasks

Each task writes its test first and watches it fail before the change it names.

- [x] T1 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md` - the opt-in article discoverability pass for writer, editor and handoff; the new contract tests fail before the text exists, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-01, AC-04)
      Evidence: `bun test tests/vh-adlc/blog.test.ts -t 'article discoverability'` failed all 6 new tests before the change because the section did not exist; `bun test tests/vh-adlc/blog.test.ts` then passed 65 of 65. No documentation-impact roots are declared; `docs/user-guides/workflows.md` follows in T4.
- [x] T2 `tests/vh-adlc/blog.test.ts`, `plugins/vh-adlc/references/blog.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md` - several distinct drafts from one article in promote mode, with the shortage path; the new contract tests fail first, then `bun test tests/vh-adlc/blog.test.ts` passes (AC-02, AC-04)
      Evidence: `bun test tests/vh-adlc/blog.test.ts -t 'several drafts'` failed all 4 new tests before the change; `bun test tests/vh-adlc/blog.test.ts` then passed 69 of 69.
- [x] T3 `tests/vh-adlc/seo.test.ts`, `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md` - question coverage, its precedence rule and evidence limits; the new contract tests fail first, then `bun test tests/vh-adlc/seo.test.ts` passes (AC-03, AC-04)
      Evidence: `bun test tests/vh-adlc/seo.test.ts -t 'question coverage'` failed all 8 new tests before the change because the section did not exist; `bun test tests/vh-adlc/seo.test.ts` then passed 49 of 49.
- [x] T4 `tests/vh-adlc/blog.test.ts`, `tests/vh-adlc/seo.test.ts`, `docs/user-guides/workflows.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - owner documentation for both additions and version 0.58.0 in both manifests; the documentation and version tests fail first, then both focused test files pass (AC-04)
      Evidence: `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts` failed the 3 new tests with the documentation and manifest edits reversed, then passed 121 of 121 with them; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed 97 of 97.
- [x] T5 `tests/vh-adlc/content-discoverability/` - the native trial script, its synthetic article and site fixtures and its checks; tests of the checks fail before the checks exist, reject the failures the Test Plan names, then `bun test tests/vh-adlc/content-discoverability` passes (AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/content-discoverability` failed with no `grade` module, then passed 14 of 14; those tests make each check reject the failure it guards. `run.ts` compiles; T6 runs it.
- [x] T6 `tests/vh-adlc/seo.test.ts`, `docs/reference/compatibility.md` - run the article, promotion and SEO trials with `tests/vh-adlc/content-discoverability/run.ts` on Claude Code and record what was observed; the changed compatibility assertion fails first, then `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts` passes (AC-01, AC-02, AC-03, AC-04)
      Evidence: `bun tests/vh-adlc/content-discoverability/run.ts` at `2e5b49dc`, Claude Code 2.1.332 on macOS, claude-opus-5-5, subscription sign-in: review, promote-short, promote-full and seo passed every check. Earlier runs at `2737be97`, `ab2c1fae` and `92192a2a` failed on the fixture or on checks that misread the host's output, each fixed test-first. The passing run at `4428e926` was rejected because its SEO session wrote probe bodies to a temporary file; `2e5b49dc` states the rule at that step and checks it. The compatibility assertion failed before the record changed; `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts` then passed 121 of 121.
- [x] T7 `docs/specs/content-discoverability.md` - the full plugin suite's result; `bun test tests/vh-adlc --parallel --timeout 60000` passes at the implementation commit (AC-04)
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/50972904822 at `7727a36fe06c67aa5c4a7a96703d6ebd80d920a8`, the merge of main into this branch: the Linux `checker` job ran `bun test tests/vh-adlc --parallel --timeout 60000` over 316 files with 5196 passed, 30 skipped and 0 failed. `checker-macos` ran its portable subset, not the full suite: 104 files, 1517 passed, 2 skipped, 0 failed. Every skip is a test for the other platform; none belongs to this feature.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-21 | R-1 | spec | `ce4a7b7eca9210b91b1c0e12e351edf68e46de04` | gpt-6.2-sol | procedural | Five should-fix findings |
| 2026-12-22 | R-1 | spec | `113c0262a8b1df096a8f4d16137d286319c66177` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | implementation | `f81b6de9683994019c8fad050ef0e1c3d93026a4` | gpt-6.2-sol | procedural | AC-01 to AC-03 met; AC-04 not verified |
| 2026-12-22 | R-3 | implementation | `f7a806b419c50f36eca9664faf1addcbdefdc7a2` | gemini-4-neon-high | procedural | Re-check: AC-01 to AC-04 met, one nit; the owner chose this reviewer while Codex was near its usage limit |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, SEO content opportunity; AC-03; Test Plan AC-03
EVIDENCE: AC-03 requires coverage for supplied questions or unbranded category queries, but also prescribes the existing assessment when no questions are supplied. Existing adapters can supply category queries alone (`plugins/vh-adlc/references/seo.md:40`). The native trial covers only supplied questions.
PROPOSAL: Activate coverage when either input is present. Exercise an existing adapter containing category queries without a separate question list.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, SEO content opportunity, coverage definitions; Test Plan AC-03
EVIDENCE: Lines 69-78 prescribe one coverage value per question but allow overlapping classifications. A complete answer on one page and an unreadable candidate can satisfy both `answered` and `unknown`.
PROPOSAL: Define how candidate evidence combines into question-level coverage while retaining individual evidence gaps. Test mixed candidate outcomes.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-02
EVIDENCE: AC-01 requires the independent editor to receive the opt-in and questions. Its proof permits explicitly unverified editor coverage. AC-02 requires editorial assessment of the promotion set, but its proof checks only the resulting drafts and destination.
PROPOSAL: Require observed editor inputs and returned findings for both criteria. Keep the affected criteria unverified when independent dispatch cannot be exercised.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Article discoverability; Test Plan AC-02
EVIDENCE: Line 63 requires honoring the requested draft count when sufficient material exists. The native trial checks only the insufficient-material case. A writer that always produces two drafts could pass despite ignoring larger supported requests.
PROPOSAL: Add a sufficient-material case that checks the requested count and distinct, supported points.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`; Scope; AC-04; Test Plan AC-04
EVIDENCE: `docs/reference/compatibility.md:276` states that SEO assessment has never been observed in a forward run. `tests/vh-adlc/seo.test.ts:306-315` explicitly requires that statement. A successful native SEO trial would make it obsolete.
PROPOSAL: Include the compatibility record in scope and coverage. Update its claim and corresponding assertion to reflect the native evidence actually obtained.

### R-2

CRITERION: AC-01 An explicitly requested article discoverability review uses the audience question and source-backed readability criteria, produces minimal actionable feedback or an already-answered verdict, and preserves protected wording and existing article permissions. The independent editor gets the same opt-in and questions. Ordinary non-opted-in workflows keep their existing writing contract.
VERDICT: met
EVIDENCE: Executed the native review trial at the target commit. Independently inspected the transcript, editor dispatch, returned findings and unchanged fixture files. Both questions received appropriate answers. The editor identified the unsupported 40 percent claim. The focused contract tests passed. The runner failed during process cleanup because the host denied `ps`, but the completed session and saved artifacts established the criterion.

CRITERION: AC-02 When the owner requests multiple promotion drafts based on an article, the writer and editor keep each substantive point distinct and article-backed, retain the existing link and availability checks, and report a shortage of supported points without padding the count.
VERDICT: met
EVIDENCE: Executed both native promotion trials at the target commit. Inspected two distinct drafts with an explained shortage and three distinct drafts where sufficient material existed. Every canonical link was correct, both destinations remained pending, and both independent editors returned assessments. All promotion grading checks passed when replayed against the saved artifacts.

CRITERION: AC-03 An SEO assessment with supplied questions or unbranded category queries reports evidence-linked coverage, including answered, partial, absent within the inspected scope and unknown where appropriate; it identifies relevant content and internal-link opportunities. With neither questions nor category queries supplied it continues the existing assessment and records the gap. It respects the existing request and output boundaries, and makes no ranking, currency or site-wide absence claim without evidence.
VERDICT: met
EVIDENCE: Executed the native SEO trial and repeated it using a temporary copy of the runner that retained the server request record despite the host cleanup failure. Verified all four coverage values against the fixture, relevant passage evidence, the contextual link opportunity, ten permitted requests, no blocked-page requests and exactly three report files. The fixture remained unchanged. All SEO grading checks passed. Manual inspection also established evidence quality because a separate negative probe showed that the automatic grader accepted a report with empty evidence cells. The neither-input and explicit-question branches passed their procedure contract tests.

CRITERION: AC-04 The existing blog and SEO entry points and owner documentation describe the additions, both package manifests carry the same updated version, and the plugin's focused contracts and full suite pass.
VERDICT: not verified
EVIDENCE: Verified the entry points, documentation and both manifests at version 0.58.0. The focused contract suite passed 121 tests with zero failures. The full suite could not complete successfully on the review host. It encountered missing Linux/Bubblewrap capabilities and denied process inspection before terminating with exit code 143. A passing full suite at the exact target remains unverified.

### R-3

CRITERION: AC-01 An explicitly requested article discoverability review uses the audience question and source-backed readability criteria, produces minimal actionable feedback or an already-answered verdict, and preserves protected wording and existing article permissions. The independent editor gets the same opt-in and questions. Ordinary non-opted-in workflows keep their existing writing contract.
VERDICT: met
EVIDENCE: Ran `bun test tests/vh-adlc/blog.test.ts` (70 pass, 0 fail) and `bun test tests/vh-adlc/content-discoverability --rerun-each=10` (180 pass, 0 fail) at `f7a806b419c50f36eca9664faf1addcbdefdc7a2`, confirmed with `diff -rq` that no blog plugin file or trial fixture changed between `2e5b49dc` and `f7a806b4`, replayed `gradeReview` at `f7a806b4` over the saved review trial from `2e5b49dc` (all 9 checks passed), and inspected the transcript, editor dispatch, editor return and fixture project directly. The definition question received `already answered`, the outage question received `unresolved evidence` for the unsupported 40 percent claim, the project files stayed byte-identical, and the independent editor received `Discoverability review: requested` with both questions and flagged the same 40 percent claim under `Exceptions`. Limits: one synthetic article on Claude Code 2.1.332; the non-opted-in branch is verified by contract tests only.

CRITERION: AC-02 When the owner requests multiple promotion drafts based on an article, the writer and editor keep each substantive point distinct and article-backed, retain the existing link and availability checks, and report a shortage of supported points without padding the count.
VERDICT: met
EVIDENCE: Ran `bun test tests/vh-adlc/blog.test.ts` (70 pass, 0 fail) and `bun test tests/vh-adlc/content-discoverability --rerun-each=10` (180 pass, 0 fail) at `f7a806b419c50f36eca9664faf1addcbdefdc7a2`, confirmed no blog plugin file or trial fixture changed between `2e5b49dc` and `f7a806b4`, replayed `gradePromotion` at `f7a806b4` over `promote-short` and `promote-full` from `2e5b49dc` (all 11 checks passed on both), and read the saved drafts, editor prompts, editor returns and handoffs directly. `promote-short` delivered 2 distinct drafts from 2 supported points and reported the 3 requested / 2 delivered shortage; `promote-full` delivered 3 distinct drafts from 3 supported points; every draft used the canonical URL, both handoffs marked the destination `pending`, source files stayed unchanged, and the independent editor reviewed each whole set. Limits: synthetic articles with channel-neutral copy and no campaign links on Claude Code 2.1.332.

CRITERION: AC-03 An SEO assessment with supplied questions or unbranded category queries reports evidence-linked coverage, including answered, partial, absent within the inspected scope and unknown where appropriate; it identifies relevant content and internal-link opportunities. With neither questions nor category queries supplied it continues the existing assessment and records the gap. It respects the existing request and output boundaries, and makes no ranking, currency or site-wide absence claim without evidence.
VERDICT: met
EVIDENCE: Inspected commit `f8f32309` and ran `bun test tests/vh-adlc/seo.test.ts` (51 pass, 0 fail) and `bun test tests/vh-adlc/content-discoverability --rerun-each=10` (180 pass, 0 fail) at `f7a806b419c50f36eca9664faf1addcbdefdc7a2`. Confirmed no SEO plugin file or trial fixture changed between `2e5b49dc` and `f7a806b4`, replayed `gradeSeo` at `f7a806b4` (including the new `evidence` check) over the saved `seo` trial from `2e5b49dc` (all 12 checks passed), and read `report.md`, `findings.json`, `source-coverage.json`, `requests.json` and `transcript.jsonl` directly. All four category queries mapped accurately with URL, timestamp, HTTP status and quoted passages or inspected scope and robots reason; `/internal/install-faq` was listed as blocked on the `answered` row; `/guides/install` to `/guides/backup` was proposed as a link opportunity; all 10 requests were GET starting with `/robots.txt` with no `/internal/` request and no saved curl bodies; only the 3 report files were added under `seo/runs/` and the fixture stayed unchanged. The neither-input branch is verified by `tests/vh-adlc/seo.test.ts`. Limits: one loopback fixture on Claude Code 2.1.332; request-supplied reader questions and neither-input runs were not exercised natively.

CRITERION: AC-04 The existing blog and SEO entry points and owner documentation describe the additions, both package manifests carry the same updated version, and the plugin's focused contracts and full suite pass.
VERDICT: met
EVIDENCE: Inspected `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-blog-editor.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `docs/user-guides/workflows.md`, `docs/reference/compatibility.md` and both manifests (both at `0.58.0`) at `f7a806b419c50f36eca9664faf1addcbdefdc7a2`. Ran `bun test tests/vh-adlc/blog.test.ts tests/vh-adlc/seo.test.ts tests/vh-adlc/content-discoverability` (139 pass, 0 fail) and `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/content-discoverability --timeout 60000` (133 pass, 0 fail) locally. Verified public GitHub Actions run `50980831987` and its `/jobs` API payload: `head_sha` `f7a806b419c50f36eca9664faf1addcbdefdc7a2`, workflow `.github/workflows/ci.yml`, conclusion `success` across all 6 jobs, including Linux `checker` step `Check the vh-adlc package` (which runs `bun test tests/vh-adlc --parallel --timeout 60000` in `.github/workflows/ci.yml:82-85`) and `checker-macos`. Limits: the full Linux suite could not run in this macOS sandbox and was observed through the public CI run for this exact commit.

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: `tests/vh-adlc/content-discoverability/grade.ts:119-124`
EVIDENCE: `EVIDENCE.answered` is `[/\/guides\/install/, /\b200\b/, /install/]`. Because `/guides/install` already contains `install`, the third pattern passes whenever the URL is present. Probing `gradeSeo` with an `answered` evidence cell of `http://127.0.0.1:4100/guides/install, 200` and no quoted passage returned `evidence: true` and `failed: []`.
PROPOSAL: Replace `/install/` in `EVIDENCE.answered` with a pattern that matches text from the install guide passage, such as `/tarnkeep|init|systemctl|ready/`, and add a negative case in `tests/vh-adlc/content-discoverability/grade.test.ts` with no passage text.

## Sources

- [Follow-up issue](https://github.com/michielvha/vh-adlc/issues/382)
- [LinkedIn guide landing page](https://business.linkedin.com/advertise/resources/unlocking-ai-visibility) and the owner-supplied checklist PDF, received 21 December 2026. Editorial ideas only; quantitative claims unverified.
- [Blog reference at the inspected revision](https://github.com/michielvha/vh-adlc/blob/291565fa1e2832d439b8571b5fc60c501c5c5099/plugins/vh-adlc/references/blog.md) and [SEO reference](https://github.com/michielvha/vh-adlc/blob/291565fa1e2832d439b8571b5fc60c501c5c5099/plugins/vh-adlc/references/seo.md). Existing workflow contracts and output.
- [Pinned engineering conventions](https://github.com/vhco-pro/docs/blob/bde4301e1da4e73f3fb564a1323dcaa6310819f0/AGENTS.md). Feature and agent-writing procedures.
