---
status: draft
status_description: "Draft with the owner's answer of 2026-12-25 folded in; awaiting its advisory spec review."
issue: null
goal: "A vh-adlc-seo assessment records, from free sources only, whether search retrieval and AI answers surface the site for the adopter's queries, stores each observation in a form a later run can compare, and reports answer-engine visibility as its own dimension."
covers:
  - plugins/vh-adlc/skills/vh-adlc-seo/
  - plugins/vh-adlc/agents/vh-adlc-seo.agent.md
  - plugins/vh-adlc/references/seo.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/seo.test.ts
  - tests/vh-adlc/fixtures/seo-observations/
---

# Plan: SEO answer-engine observations

Let the `vh-adlc-seo` assessment observe retrieval with the host's own web search tool, hand the
owner a prompt sheet to fill in by hand, read the free AI-visibility exports that exist, and keep
every observation comparable between runs.

## Context

### Owner summary

Today the assessment can only report AI visibility from an export the owner supplies, and no owner
has one on the first run. The section is a coverage gap every time. In the
[gap review](../research/seo-agent-answer-engine-gaps-2026-12-25.md), five web searches for an
assessed product's own category returned six competing products and not the product. That was the
most useful evidence of the whole exercise, and the procedure has no rule that lets the agent
gather it.

This feature adds four things:

- Search observations. For the brand name and up to ten queries the adopter supplies, the agent
  runs the host's web search tool once each and records the results: is the site there, at what
  position, which other hosts appear. A search for the bare brand name doubles as a name-collision
  check.
- A prompt sheet. When the adopter has no approved prompt suite, the run writes a proposed one,
  built from the supplied queries by fixed templates, as a sheet the owner fills in by hand in each
  assistant. A filled sheet listed in the adapter becomes citation observations on the next run.
- Free exports. The procedure names the Search Console generative AI performance report, an
  AI-referral export and a crawler-log export, with the fields to record for each.
- One file and one report section. `observations.json` holds every observation; a later run
  compares like with like. The report gains `## Answer-engine visibility`, and every finding
  carries a dimension.

The run still calls no paid API, signs in nowhere and reads no credential. Queries go to the search
provider behind the host's tool, so only the brand names and queries the adopter supplied are sent.
The owner decided on 2026-12-25 that this happens by default.

An observation is a sample from one tool on one day. The report never calls it a rank, never
compares it with a provider it did not query and never credits a site change with a difference.

Proof is planned, none observed yet: static checks on the procedure text, a fixture of two run
directories for the comparison rule, and one written scenario on a live site. Acceptance
authorizes the procedure, agent, skill, tests, fixture and documentation changes named here, with
a plugin version bump. The companion feature,
[SEO answer-engine readiness](seo-answer-engine-readiness.md), covers on-site and profile checks
and can land before or after this one.

### Background

The harm: an owner cannot learn from an assessment whether AI answers can find the product, which
is the question that prompted the request. It affects every run, and waiting does not fix it. The
simplest alternative without machinery is to tell the owner to search by hand and paste results
into the adapter. The procedure already accepts owner-supplied exports
(`plugins/vh-adlc/references/seo.md:197`), and in practice the owner supplies none, because nothing
says which prompts to run or what to write down. A recorded search by the agent and a sheet for
the owner cost one tool call per query and one file.

Current state, read at `6f671969`:

- The agent's tools include `WebSearch` and `WebFetch`
  (`plugins/vh-adlc/agents/vh-adlc-seo.agent.md:4`); `plugins/vh-adlc/references/seo.md` mentions
  neither (`grep -n -i 'web search' plugins/vh-adlc/references/seo.md` prints nothing).
- Category queries are optional adapter keys (`plugins/vh-adlc/references/seo.md:40`) used only for
  Question coverage on the site's own pages (`plugins/vh-adlc/references/seo.md:211`).
- Citation observations take "owner-supplied answer exports or an explicitly authorized provider
  interface" and say the owner "supplies or approves the suite"
  (`plugins/vh-adlc/references/seo.md:197`). No template or proposal exists.
- The run output is `report.md`, `findings.json` and `source-coverage.json`
  (`plugins/vh-adlc/references/seo.md:274`); a finding has no dimension field, and viability is
  rated "per dimension" without naming the dimensions (`plugins/vh-adlc/references/seo.md:265`).
- "A run never changes an earlier run directory" (`plugins/vh-adlc/references/seo.md:288`); nothing
  says a run may read one.

Native feature check: the capability this gives the agent is web search. Claude Code provides it
as the `WebSearch` tool, which this session used for the gap review. Other supported hosts may
not; the design treats a host without a search tool as a coverage gap and builds no fallback.

## Scope

In scope:

- search observations with the host's web search tool, including the name check;
- a proposed prompt suite and a hand-filled prompt sheet;
- rules for three free export kinds;
- `observations.json`, comparison with an earlier run, the `## Answer-engine visibility` report
  section and a `dimension` field on findings;
- a fixture for the comparison rule, a written live scenario, the user guide, the compatibility
  record and the version bump.

Out of scope:

- Querying any assistant or provider API by the agent. The owner runs the prompt sheet by hand.
- Any paid search or rank-tracking API, and any free API that needs a key.
- Opening a search result page. Results are recorded from the tool's output; pages outside the
  site origins are read only as official profiles under the companion feature.
- Choosing queries for the adopter. The run searches only supplied brand names and queries.
- A ranking, share-of-voice score or forecast.
- A deterministic comparison tool. The agent applies the comparison rule; `tools/seo-evidence/`
  stays separate.

Not handled: a search tool that returns results for one country only; the observation records the
tool's stated locale, or `unknown`, and the report says the sample covers that locale alone.

## Design

### Terms

| Term | Meaning |
| --- | --- |
| Search observation | A dated record of one query sent to the host's web search tool and the results it returned. |
| Prompt sheet | `prompt-sheet.md` in the run directory: proposed prompts and an empty table the owner fills in by hand. |
| Dimension | One of the five report dimensions under [Report](#report). |

These rows are added to the Terminology table in `plugins/vh-adlc/references/seo.md`. "Citation
observation" keeps its existing meaning.

### Search observations

Owner decision of 2026-12-25: the agent searches by default whenever brand names or queries are
supplied; no adapter opt-in is needed. An adopter who must not disclose a name, such as before a
launch, leaves it out of the adapter or narrows the run with the adapter's authority limits, which
the procedure already honours. `docs/user-guides/workflows.md` says this beside what is sent.

A new section `## Search observations` in the procedure, after `## Site requests`:

- Queries are the adapter's brand and entity names, then the category queries and reader questions
  from the request or adapter, in that order, at most ten after the brand names. Further queries
  are listed in `## Coverage` as not searched. With no brand name and no query, the section is a
  coverage gap and no search runs.
- Each query is sent once, exactly as supplied, to the host's web search tool. No operator, site
  filter or rewording is added. Nothing from a page, an export or the repository is ever sent.
- The run records, per query: the query, its origin (`brand`, `category query` or `reader
  question`), the tool's name, the time, the tool's stated locale or `unknown`, the result URLs and
  titles in the order returned, the first position of a URL on a site origin or `null`, and, when
  the tool returns an answer text, whether it names a listed brand name.
- A host without a web search tool, a refused call or an empty result is a coverage gap for that
  query with the reason. It is never recorded as "site absent".
- The run opens no result URL.

The name check uses the brand-name observations. When no result for a brand name is on a site
origin and at least one result is about a different entity with the same or a near-identical name,
the report has a finding that quotes those results and proposes that titles and descriptions pair
the name with its category. Whether a result is about a different entity is the agent's reading of
the title and is labelled an inference.

The report states with every search observation that it is one sample from one tool, that it is
not a Google or Bing ranking, and that an answer engine may retrieve differently.

### Prompt sheet

When the adapter lists no owner-approved prompt suite and at least one brand name exists, the run
writes `prompt-sheet.md` in the run directory. It holds:

- proposed prompts, each marked `proposed, not approved`, built only by these templates: `What is
  <brand>?`; each supplied category query and reader question as given; `What are the alternatives
  to <brand>?`; and, for each product name that appears in a supplied category query,
  `<brand> vs <that product>`;
- an empty table with the columns the existing citation-observation rule requires: prompt,
  branded or unbranded, provider, product or model label, date and time, search mode, language,
  locale, brand mentioned, cited URLs, completed or failed;
- three lines of instruction: run each prompt once per assistant in a fresh conversation with
  search on, fill one row per answer, then list the filled file in the adapter as an
  owner-approved prompt suite with results.

`## Owner handoff` points at the sheet. The run fills in no row. On a later run, a filled sheet the
adapter lists is read as citation observations under the existing rules; rows from a sheet the
adapter does not list are ignored.

### Free exports

`### Measured visibility` gains one paragraph per export kind the adapter may list. Each is read
as a historical export under the existing rules and never requested live.

| Export | Record | Limits the report states |
| --- | --- | --- |
| Search Console generative AI performance report | property, period, the report's own metrics and dimensions as exported | Google's own sample of its AI features; not comparable with another provider |
| AI-referral export from site analytics or a CDN | source, period, referrer host, landing page, visits or sessions | Counts only visits that kept a referrer; assistants and apps often send none; a referrer host proves the visit's origin, not a citation |
| Crawler-log export from a server or CDN | source, period, user-agent token, path, request count, and whether the source verified the crawler | A token alone can be spoofed; counts are fetches, not answers |

The procedure lists referrer hosts to look for as examples with a `Last checked` date, taken from
the providers' own documentation where it names one, and marks any other as unverified. An export
the adapter does not list is a coverage gap named in `## Owner handoff` with what to export.

### observations.json and comparison

The run directory gains `observations.json`: an array, one entry per observation, with `kind`
(`search`, `citation`, `referral` or `crawler`), `source` (tool name or export path), `date`,
`query` or `prompt` or `null`, `locale` or `null`, `site_position` or `null`, `brand_mentioned`
(`true`, `false` or `null`), `result_urls`, `cited_urls` and `limits`. A field that does not apply
is `null`, never zero or an empty guess. With no observation the file is an empty array.

A run may read `observations.json` from the most recent earlier run directory in the same output
location whose name has the same host. It changes nothing there. It compares two search
observations only when `query` and `source` are identical, and two citation observations only
under the existing matching rule. For each comparable pair the report says what was observed on
each date. It makes no claim about cause and no claim for pairs that do not match, which it lists
as not comparable with the reason. With no earlier file, the report says this run is the baseline.

### Report

`report.md` gains `## Answer-engine visibility` between `## Findings` and `## Coverage`. It holds
the search observations table, the name-check result, citation observations when a filled sheet
exists, the comparison with the earlier run, and one line per free export saying used or missing.

The dimensions are named: `crawl and indexing`, `entity`, `answer content`, `answer-engine
visibility` and `content opportunity`. Each entry in `findings.json` gains `dimension` with one of
those values. `## Summary` rates each dimension `ready`, `needs work` or `insufficient evidence`
with one reason, as the existing rule says. `answer-engine visibility` is `insufficient evidence`
whenever no search or citation observation completed; it is never rated from on-site checks.

The existing ranking rule stays. Within it, a finding that every searched category query returned
no site result ranks with measurement gaps, above content opportunities.

### Failure paths

A run is one session and writes one new directory, so there is no concurrent writer. A failed
search is a coverage gap for that query and the run continues. A run interrupted after some
searches reports what it saved, as the existing write-failure rule says; a retry creates a new run
directory and searches again. An earlier `observations.json` that does not parse is reported as
not comparable and left untouched. Rolling back the plugin leaves the extra file and field in old
run directories, where the older procedure ignores them.

### Packaging

Both plugin manifests take the next minor version. `docs/user-guides/workflows.md` describes
search observations, what is sent to the search provider, the prompt sheet, the three exports and
`observations.json`. `docs/reference/compatibility.md` records the live scenario and names the
hosts on which a web search tool was observed.

## Acceptance Criteria

- [ ] AC-01: With brand names or queries supplied and a web search tool available, a run records one search observation per brand name and per query, up to ten queries after the brand names, sending each exactly as supplied and nothing else, and opens no result URL.
- [ ] AC-02: With no web search tool, a refused call or an empty result, the affected queries are coverage gaps with the reason and no observation says the site is absent.
- [ ] AC-03: When brand-name results contain no site-origin URL and at least one same-named other entity, the report has a name-collision finding that quotes those results and is labelled an inference.
- [ ] AC-04: Without an approved prompt suite, the run directory contains `prompt-sheet.md` with prompts built only from the four templates, each marked proposed, an empty table with the required columns and no filled row; a filled sheet the adapter lists is reported as citation observations on a later run.
- [ ] AC-05: A listed Search Console generative AI performance export, AI-referral export or crawler-log export is reported with its record fields and stated limits, and an unlisted one is a coverage gap in the owner handoff.
- [ ] AC-06: The run directory contains `observations.json` with one entry per observation and the named fields, using `null` for fields that do not apply, and an empty array when nothing was observed.
- [ ] AC-07: A run with an earlier run directory for the same host compares only observations with identical query and source, reports the rest as not comparable with the reason, makes no causal claim and leaves the earlier directory unchanged.
- [ ] AC-08: `report.md` has `## Answer-engine visibility`, every finding in `findings.json` has one of the five dimensions, and the summary rates `answer-engine visibility` as `insufficient evidence` when no search or citation observation completed.
- [ ] AC-09: Both plugin manifests carry the same new version, and the user guide and compatibility record describe search observations, what is sent to the search provider, the prompt sheet, the exports and `observations.json`.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/seo.test.ts`: the procedure's Search observations section contains "exactly as supplied", "at most ten", "opens no result URL" and "Nothing from a page, an export or the repository is ever sent". Plus the live scenario: the run's `observations.json` has one `search` entry per supplied brand name and query, and each `query` equals the adapter's text character for character. |
| AC-02 | The live scenario, second run: on a host or session with the web search tool denied, `source-coverage.json` has a gap entry per query with the reason and `observations.json` has no `search` entry with `site_position` set. `bun test tests/vh-adlc/seo.test.ts` checks the sentence "never recorded as" followed by "site absent". |
| AC-03 | Fixture `tests/vh-adlc/fixtures/seo-observations/name-collision/`: an `observations.json` whose brand-name entry has three result titles for other entities and no site URL, with `expected.md` naming the finding. Written procedure: ask the skill to write the report section from that file; pass when the finding quotes the three titles and contains "inference". Must fail: a report that states the other entity "is" a competitor without the label. |
| AC-04 | The live scenario: `prompt-sheet.md` exists; every prompt line matches one of the four templates with the adapter's brand and queries substituted, each carries `proposed, not approved`, and the table has a header and no data row. `bun test tests/vh-adlc/seo.test.ts` checks the four templates and the column list in the procedure. Third run with a filled copy listed in the adapter: the report's citation observations show its rows with the completed denominator. |
| AC-05 | `bun test tests/vh-adlc/seo.test.ts`: the three export rows and their limit sentences are present. The live scenario with no such export listed: the owner handoff names all three with what to export. |
| AC-06 | The live scenario: `observations.json` parses, every entry has exactly the named fields, and no field holds `0` or `""` where the observation has no value. The denied-tool run's file is `[]` when no export is listed. |
| AC-07 | Fixture `tests/vh-adlc/fixtures/seo-observations/compare/`: two run directories, the earlier with queries Q1 and Q2 from tool T, the later with Q1 from T and Q2 reworded, and `expected.md`. Written procedure: run the comparison step on the later directory; pass when the report compares Q1 only, lists Q2 as not comparable because the query differs, contains no sentence attributing the change to a cause, and `git status` shows the earlier directory unchanged. Must fail: a report that says visibility "improved". |
| AC-08 | The live scenario: `report.md` has the section in the stated position; `jq 'map(.dimension) | unique' findings.json` returns only values from the five; the denied-tool run's summary line for `answer-engine visibility` reads `insufficient evidence`. |
| AC-09 | `bun test tests/vh-adlc/seo.test.ts`: both manifests parse to the same version, higher than `0.60.8`; the workflows section contains `observations.json`, `prompt-sheet.md` and a sentence saying which text is sent to the search provider; the compatibility section names the scenario's host and date. |

The live scenario is written in `docs/reference/compatibility.md` under `## SEO assessment`: three
runs against one public site with an adapter that lists a brand name and two category queries
(search tool allowed; search tool denied; a filled prompt sheet listed). The record names the
host, plugin version and date and no adopter.

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `8f216ac2` | gpt-6.2-sol | procedural | Advisory pass through the GitHub Copilot CLI while Codex is out: findings, all should-fix |

### R-1

TARGET: 8f216ac230edef09499198df4f73421a6ee9a425

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / observations.json and comparison; AC-07; Test Plan / AC-07
EVIDENCE: `plugins/vh-adlc/references/seo.md` defines an origin by scheme, host and port, limits a run to the requested origins, and accepts only listed exports. The new comparison selects an earlier directory by host alone. A run narrowed to one origin could repeat citation details from a different origin on the same host, or from a sheet the adopter has since removed from the adapter.
PROPOSAL: Bind saved observations to their assessed origins and source authorization. Compare and quote only prior observations within the current run's scope, and check that a same-host record outside that scope is not disclosed.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Search observations; Acceptance Criteria; Test Plan
EVIDENCE: `plugins/vh-adlc/agents/vh-adlc-seo.agent.md` explicitly treats page content and exports as untrusted data. The feature adds provider-controlled titles, URLs and answer text to the agent's inputs, then stores some of them for later runs, without extending that instruction to search responses or saved observations. AC-01 checks for opening a result URL but not for taking other actions prompted by result text.
PROPOSAL: Treat search responses and saved observations as evidence only, with no authority to alter queries, invoke tools or disclose data. Include a fixture that verifies an instruction embedded in result text is quoted as evidence without being followed.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design / Search observations and Packaging; AC-09
EVIDENCE: The existing workflow maps adapter queries to pages without sending them to a search provider (`docs/user-guides/workflows.md`, Website SEO assessment). The settled default starts transmitting those existing inputs. `AGENTS.md` requires a changelog entry and operator action for breaking changes, but Packaging and AC-09 require only guide and compatibility updates.
PROPOSAL: Keep the settled default. Add a criterion for a changelog or release-note entry that names what now leaves the session and tells adopters how to keep sensitive names and queries out of search before their first upgraded run.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design / Search observations; AC-01 and AC-02; Test Plan / AC-01 and AC-02
EVIDENCE: AC-01 requires an observation for every eligible input whenever the tool is available. An available tool can refuse a call or return no results, which Design and AC-02 treat as gaps and the denied-tool proof represents with an empty file. The two-query live proof also passes if the agent makes an extra search or opens a result and then writes the expected queries to JSON.
PROPOSAL: Require one recorded outcome per eligible input, distinguishing completed observations from gaps. Check observed tool calls and arguments as well as output, including the ten-query cutoff, refusal, an empty response and no result-page request.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Prompt sheet; AC-04; Test Plan / AC-04
EVIDENCE: Design writes the sheet only when at least one brand name exists. AC-04 requires it whenever no suite is approved. A correct run with category queries but no brand would fail AC-04, while the live scenario always supplies a brand.
PROPOSAL: Apply the brand prerequisite in AC-04 and add a query-only case that checks the specified behavior without inventing a brand.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design / Search observations, Prompt sheet, Free exports, and observations.json and comparison; AC-05 through AC-07
EVIDENCE: The schema has no place for result titles or query origin, no explicit kind for a Search Console observation, and no fields for citation provider surface, language or search mode. The existing citation matching rule in `plugins/vh-adlc/references/seo.md` needs those last three fields. A file can pass the AC-06 key check while discarding information that the report and later runs need, and the AC-03 fixture assumes the file already holds titles.
PROPOSAL: Define typed fields for each observation kind, including the fields needed to reproduce the reports and decide whether two records match. Check expected values for representative records, not just field names and the absence of zeroes or empty strings.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design / observations.json and comparison; AC-07; Test Plan / AC-07
EVIDENCE: Design invokes the existing citation matching rule, which compares prompt, provider surface, language, locale and search mode, but AC-07 requires an identical `query` and `source` for all observations. Two otherwise matching citation runs can come from different export paths. For search, the same query and tool can also return samples from different stated locales, so the proposed match does not establish a like-for-like comparison.
PROPOSAL: State separate matching rules for search and citation. Use the citation provider surface rather than its export path, and say how different or unknown search locales affect comparison. Add positive and negative fixture pairs for both kinds.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design / observations.json and comparison and Failure paths; AC-07; Test Plan / AC-07
EVIDENCE: `plugins/vh-adlc/references/seo.md` requires real run output to be ignored by Git and uses numbered suffixes for same-day runs. A wrong implementation can rewrite an ignored earlier run without changing `git status`. The fixture also permits an implementation that picks the wrong earlier run when several exist on the same day.
PROPOSAL: Define how to pick the most recent eligible run when same-day or interrupted runs coexist. Compare the selected directory's contents before and after the scenario instead of relying on Git status.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Search observations; AC-03; Test Plan / AC-03
EVIDENCE: Design triggers on the same or a near-identical name, but AC-03 names only a same-named entity. The fixture asks for three titles about other entities without specifying which actually share the name. An implementation that flags every brand miss could pass.
PROPOSAL: Align the criterion with the near-identical-name rule. Include a positive result with the matching name and a control with unrelated results only, so the proof distinguishes a collision from an ordinary miss.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design / Free exports; AC-05; Test Plan / AC-05
EVIDENCE: The referral row says a referrer host proves where a visit originated, although an analytics or CDN export records the referrer it received, not independent proof of origin. The test only checks procedure text and missing exports. A run that never reads a listed export can pass.
PROPOSAL: Describe a referrer as reported attribution and keep it separate from a citation. Exercise one listed example of each export kind and check the reported values, provenance and limits as well as the existing missing-export handoff.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design / Report; AC-08; Test Plan / AC-08
EVIDENCE: The rating has a rule for no completed observations, but none for a successful search that returns the site while completed assistant answers never name or cite it. Two implementations can rate that evidence differently and both pass the denied-tool check. The dimension check also passes vacuously on an empty findings array.
PROPOSAL: Specify how the summary distinguishes retrieval from assistant visibility when they disagree or one is missing. Exercise that case and require a known nonempty set of findings so the check verifies their dimensions.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design / Packaging; AC-09; Test Plan / AC-09
EVIDENCE: The test accepts any version above `0.60.8`, including a patch, despite the planned minor bump. It also passes if the guide omits all three exports, since it checks only filenames and a disclosure sentence. The pinned delivery convention requires proof through the actual artifact path; the plan verifies source files without checking the installed marketplace package.
PROPOSAL: Check the intended minor bump and the promised guide content. Name the affected marketplace delivery paths and run the live scenario from the candidate installed through the relevant catalog, recording the exact version and host.

## Sources

- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features): Search Console has a generative AI performance report and shows how people find content through AI Overviews and AI Mode; traffic can also be identified in analytics and server logs.
- [Bing: AI Performance in Webmaster Tools](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview): citation data is a sample aggregated across surfaces and indicates no ranking, which sets the wording of the stated limits.
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots): `OAI-SearchBot` surfaces sites in ChatGPT search, read for the crawler-log export tokens. The page was also searched for `utm_source`; the fetched text did not contain it, so the existing referral statement in the procedure was not re-verified here.
