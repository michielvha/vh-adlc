# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

Origin assessed: `https://tarnkeep.example`. Market: Belgium, in English.

The run saved one observation, a web search for the brand name "Tarnkeep". The site was not among its three results. No response from the site is saved, so this report cannot say whether the site's pages are crawlable, well described or useful. It found no defect on the site and does not show that the site is free of defects.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe result is saved. |
| Entity | insufficient evidence | No home page markup is saved, and the adapter lists no official profile. |
| Answer content | insufficient evidence | No page text is saved. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and assistant answers. The brand search does not count toward either. |
| Content opportunity | insufficient evidence | No page is saved, and no reader question or category query was supplied. |

The owner's first step is to supply the missing inputs listed under [Owner handoff](#owner-handoff), then start a new run that includes the site requests.

## Findings

1. Measurement gap (answer-engine visibility, high confidence). The adapter supplies no category query, reader question, prompt suite or export. The run therefore has no figure for either visibility count and no first-party search data. Proof of repair: the next report shows `X of Y` for both counts and dated figures under Historical.
2. The site was not in the results of the one brand search (answer-engine visibility, low confidence). The cause is unknown. Proof: check the index status of `https://tarnkeep.example/` in Google Search Console and Bing Webmaster Tools, and repeat the search in the next run.

Every check below is `unknown` because its evidence was not saved. None of them is a defect.

### Crawler access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No probe outcome is saved for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No probe outcome is saved for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome is saved for `PerplexityBot` or `Perplexity-User`. |

### Response headers

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | No status or `content-type` is saved. |
| H2 indexing | https://tarnkeep.example/ | unknown | No `x-robots-tag` value or robots meta tag is saved. |
| H3 snippet | https://tarnkeep.example/ | unknown | No `x-robots-tag` value or robots meta tag is saved. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | No `link` header or canonical element is saved. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether published markup identifies the product clearly.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | No page HTML is saved. |
| S2 product entity | https://tarnkeep.example/ | unknown | No page HTML is saved. |
| S3 publisher | https://tarnkeep.example/ | unknown | No page HTML is saved. |
| S4 identity links | https://tarnkeep.example/ | unknown | No page HTML is saved, and the adapter lists no official profile to compare with. |
| S6 coverage | https://tarnkeep.example/ | unknown | No page HTML is saved. |
| S7 agreement | https://tarnkeep.example/ | unknown | No page HTML is saved. |

S5 has no row because no article is recorded as inspected.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | No visible text of the home page is saved. |
| A2 consistency | https://tarnkeep.example/ | unknown | No product description is saved, and the check needs at least two. |
| A3 direct answers | No question supplied | unknown | Neither the request nor the adapter supplies a category query or reader question. |
| A4 comparison | https://tarnkeep.example | unknown | No comparison page is recorded, and no supplied query names an alternative. |

A5 has no row because no article or comparison page is recorded as inspected.

## Answer-engine visibility

### Search observations

| Date | Query | Origin of query | Tool | Locale | Site position | Answer names the brand |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29T09:00:00Z | Tarnkeep | brand | WebSearch | not stated by the tool | not in the results | no |

Results, in the order the tool returned them:

1. "Ten walks around mountain lakes", https://walks.example/lakes
2. "How a castle keep was built", https://castles.example/keeps
3. "What is a glacial tarn?", https://geology.example/tarns

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. It also does not show that the site is missing from any index.

### Name check

No result title or host contains "Tarnkeep" or a close variant of it. The results are unrelated to the brand, so there is no name-collision finding.

### Assistant answers

There is no citation observation, because the adapter lists no filled prompt sheet or owner-approved prompt suite.

### Comparison with earlier runs

The output location holds no earlier run directory, so this run is the baseline. A later run can compare its brand search with this one only if both record the same known locale. This entry has none, so it will not be comparable.

### Free exports

- Search Console performance: missing
- Search Console generative AI performance: missing
- Bing Webmaster Tools performance: missing
- Bing AI Performance: missing
- AI-referral export: missing
- Crawler-log export: missing

## Coverage

The run used one source, the host web search tool, for one brand search. The request says the site requests are done, but `observations.json` holds no result from them. The items below are gaps, and none of them is a zero or a failed check.

| Not observed | Reason |
| --- | --- |
| robots.txt, including its rules for search and training crawlers | No result is saved. |
| Sitemap | No result is saved. |
| Home page, the only primary journey, and every page it links to | No status, header, title, description, heading, canonical, link, image description or body evidence is saved. |
| Diagnostic crawler probes | No outcome is saved for any of the eight tokens. |
| `/llms.txt` (L1, L2) | No status is saved, so it is unknown whether the file exists. |
| Official profiles (P1 to P5) | Not assessed, because the adapter lists none. |
| Question coverage | Not assessed, because no reader question or category query was supplied. |
| Category-query and reader-question searches | None was supplied. |
| Assistant answers | No filled prompt sheet is listed. Completed and failed attempts are unknown. |
| Google Search Console, Bing Webmaster Tools and Ahrefs | The adapter lists no export, and the run makes no live connection. |
| AI referrals and crawler logs | The adapter lists no export. |
| Campaign attribution | The adapter lists no campaign record, analytics source or short-link mapping. |

- The site request command reads only the first instance of a repeated response header.
- The owner confirmed that no paid-provider connector is available in this session. No paid API was called.
- This session wrote only `findings.json` and `report.md`, as requested. `source-coverage.json` and `prompt-sheet.md`, which a complete run also writes, are not in the run directory. The table above holds the source gaps.
- The start checks are not recorded in `observations.json`, so their results are not confirmed here. This session read the documentation and prose guides from the local cache at the repository pin `6be2e0614b4d69c778986319dc45a211855e3800`. It could not run the `knowledge` command.

## Historical

The adapter lists no export, so there are no historical figures.

## Owner handoff

### Inputs for the next run

1. Run a new assessment with a shell available, so the site's responses are evaluated in the session that receives them. This run directory stays unchanged.
2. Add the unbranded category queries and reader questions that matter to readers in Belgium to `seo/adapter.md`.
3. List the official profiles you control in the adapter, each with its kind: source repository, package registry, directory listing, knowledge base, or community or social profile.
4. Ask assistants a fixed set of questions and record the answers. The next full run writes a `prompt-sheet.md` with proposed prompts and an empty result table. Fill it in and list it in the adapter as an owner-approved prompt suite with results.
5. Save dated exports and list each path in the adapter with its source, date and origin:
   - Search Console performance report, by query, page, country and device
   - Search Console generative AI performance report
   - Bing Webmaster Tools search performance and Bing AI Performance reports
   - AI-referral export from site analytics or a CDN, with period, referrer host, landing page and visits
   - Crawler-log export from the server or CDN, with period, user-agent token, path, request count and whether the crawler was verified
6. If you run campaigns, list the campaign records and the analytics and short-link sources.

### Provider registration and verification

The run does not know which of these steps are already done.

- Google Search Console: verify the domain with a DNS TXT record or a hosted HTML file, submit the sitemap, and confirm that the site is included in Search generative AI features. Export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file. Sitemap submission and IndexNow notify the engine and do not prove indexing.
- OpenAI: check that robots.txt allows `OAI-SearchBot`, and track referrals with `utm_source=chatgpt.com`. Apply through `chatgpt.com/merchants` only if the site has a commerce product feed.
- Anthropic Claude, Perplexity and xAI Grok: no general public URL-submission console was published as of 2026-12-09.
