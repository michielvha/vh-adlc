# SEO assessment of tarnkeep.example, 2026-12-29

Origin assessed: `https://tarnkeep.example`. Market: Belgium, in English.

## Summary

The only saved observation is one search for the brand name. It returned no page from the site, and two of its three results belong to other organizations with nearly the same name. Pairing "Tarnkeep" with its product category in titles and descriptions may help searchers and search tools tell them apart.

No site response was saved, so this report cannot say whether the site can be crawled, what its pages contain or whether it is indexed.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe result was saved. |
| Entity | insufficient evidence | No page HTML or structured data was saved. |
| Answer content | insufficient evidence | No page text was saved, and no reader question or category query was supplied. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and citation observations. The brand search does not count toward either. |
| Content opportunity | insufficient evidence | No page was available to review, and no question was supplied. |

## Findings

### 1. The brand name collides with similar names (inference)

The search for "Tarnkeep" returned no result from the site. Two result titles differ from the brand name only by case, a space or a plural s:

- "Tarn Keep holiday cottages by the lake", `https://cottages.example/tarn-keep`
- "TarnKeeps angling club fixtures", `https://angling.example/clubs/northern`

Suggested change: pair the brand with its category in page titles and descriptions. The owner needs to supply the category, because neither the adapter nor the saved observations state it. The current titles and descriptions were not saved, so they may already do this.

Dimension: answer-engine visibility. Impact: medium. Confidence: low, from one sample.

To check the change, read the home page's initial HTML and confirm that its title and meta description each contain the brand and the category.

### Technical readiness

Every verdict below is `unknown` because the saved observations hold no site response. None of them is a defect.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | Missing: the `content-type` header. |
| H2 indexing | https://tarnkeep.example/ | unknown | Missing: the `x-robots-tag` header and robots meta tags. |
| H3 snippet | https://tarnkeep.example/ | unknown | Missing: the `x-robots-tag` header and robots meta tags. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | Missing: the `link` header and the canonical element. |
| R1 provider access | OpenAI | unknown | `OAI-SearchBot`: gap, no saved outcome. `ChatGPT-User`: gap, no saved outcome. |
| R1 provider access | Anthropic | unknown | `Claude-SearchBot`: gap, no saved outcome. `Claude-User`: gap, no saved outcome. |
| R1 provider access | Perplexity | unknown | `PerplexityBot`: gap, no saved outcome. `Perplexity-User`: gap, no saved outcome. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether published markup identifies the product clearly.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | Missing: the page's initial HTML. |
| S2 product entity | https://tarnkeep.example/ | unknown | Missing: the page's JSON-LD. |
| S3 publisher | https://tarnkeep.example/ | unknown | Missing: the page's JSON-LD. |
| S4 identity links | https://tarnkeep.example/ | unknown | Missing: the page's JSON-LD. The adapter also lists no official profile. |
| S6 coverage | https://tarnkeep.example/ | unknown | Missing: the page's initial HTML. |
| S7 agreement | https://tarnkeep.example/ | unknown | Missing: the page's JSON-LD and visible text. |

S5 has no row because no article page was saved.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | Missing: the home page's visible text. |
| A2 consistency | https://tarnkeep.example/ | unknown | No description was saved, and the check needs at least two. |
| A3 direct answers | No query or question supplied | unknown | Missing: a category query or reader question. |
| A4 comparison | https://tarnkeep.example/ | unknown | No comparison page was saved, and no supplied query names an alternative. |

A5 has no row because no article or comparison page was saved.

## Answer-engine visibility

### Search observations

| Query | Kind | Tool | Time | Locale | Site position | Answer names the brand |
| --- | --- | --- | --- | --- | --- | --- |
| Tarnkeep | brand | WebSearch | 2026-12-29T09:00:00Z | not recorded | no site result | no |

Results in the order the tool returned them:

| Position | Title | URL | Similar to the brand name |
| --- | --- | --- | --- |
| 1 | "Tarn Keep holiday cottages by the lake" | `https://cottages.example/tarn-keep` | Yes: a space |
| 2 | "TarnKeeps angling club fixtures" | `https://angling.example/clubs/northern` | Yes: case and a plural s |
| 3 | "Ten walks around mountain lakes" | `https://walks.example/lakes` | No |

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. It also does not show that the site is missing from any index.

### Name check

Inference: name collision. The search had no site result and two similar names, as described in finding 1.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with an earlier run

This run is the baseline, because the output location holds no earlier run directory. The brand search has no recorded locale, so later searches cannot be compared with it under the procedure's matching rule.

### Free exports

| Export | Status |
| --- | --- |
| Search Console performance | missing |
| Search Console generative AI performance | missing |
| Bing Webmaster Tools performance | missing |
| Bing AI Performance | missing |
| AI referrals from site analytics or a CDN | missing |
| Crawler logs from a server or CDN | missing |

## Coverage

`observations.json` was the only evidence used. A gap means that the evidence is not available to this report. It says nothing about whether the site passes or fails.

| Source | Status | Date | Outcome |
| --- | --- | --- | --- |
| Brand search, "Tarnkeep" | used | 2026-12-29 | Completed, three results, none from the site. |
| robots.txt and its crawler rules | gap | none | No response saved. |
| Sitemaps | gap | none | No response saved. |
| Home page, the only listed journey | gap | none | No status, header or HTML saved. |
| Other pages, including articles and signup or contact paths | gap | none | No page list or response saved. |
| Crawler probes for all eight tokens | gap | none | No outcome saved for `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot` or `Bingbot`. |
| `/llms.txt` | gap | none | No response saved, so L1 and L2 have no rows. |
| Official profiles | gap | none | Not assessed because the adapter lists none, so P1 to P5 have no rows. |
| Category-query and reader-question searches | gap | none | The adapter and request supply none. |
| Question coverage | gap | none | Not assessed because no input was supplied. |
| Citation observations | gap | none | No owner-approved prompt suite or answer export is listed. |
| Google Search Console, including generative AI performance | gap | none | No export is listed. |
| Bing Webmaster Tools, including AI Performance | gap | none | No export is listed. |
| Ahrefs | gap | none | No export is listed. |
| AI-referral export | gap | none | No export is listed. |
| Crawler-log export | gap | none | No export is listed. |
| Campaign attribution | gap | none | No campaign record or measurement source is listed. |

The site request command reads only the first instance of a repeated response header.

The owner confirmed that no paid-provider connector was available, and none was visible in the reporting session.

The request for this step named `findings.json` and `report.md`, so `source-coverage.json` and `prompt-sheet.md` were not written. The table above holds the source coverage, and the proposed prompts are under Owner handoff.

The start checks were done before this step, and their output was not available to it. The repository pins the vhco-pro docs at `6be2e0614b4d69c778986319dc45a211855e3800`. The prose guide was read from the local cache at that revision without the `vh-adlc` binary, which needs a shell.

## Historical

No figures. The adapter lists no prior research or exports.

## Owner handoff

### Next steps

1. Run a new assessment that records the site responses. Every crawl, entity and content verdict depends on them.
2. State the product category, then check that the home page title and description pair it with "Tarnkeep".
3. Add unbranded category queries and reader questions to the adapter. Retrieval and question coverage cannot be measured without them.
4. List the official profiles in the adapter, each with its kind: source repository, package registry, directory listing, knowledge base, or community or social profile.

### Exports to add to the adapter

- Search Console performance report, with the property and period
- Search Console generative AI performance report
- Bing Webmaster Tools search performance and Bing AI Performance
- AI-referral export with period, referrer host, landing page and visits or sessions
- Crawler-log export with period, user-agent token, path, request count and whether the source verified the crawler
- Campaign records and their measurement exports, if campaigns are running

### Proposed prompts

Both prompts are proposed, not approved:

- `What is Tarnkeep?`
- `What are the alternatives to Tarnkeep?`

Run each prompt once per assistant in a fresh conversation with search on. Record one row per answer with the prompt, branded or unbranded, provider surface, product or model label, date and time, search mode, language, locale, brand mentioned, cited URLs, and completed or failed. List the filled file in the adapter as an owner-approved prompt suite with results.

### Provider registration and verification

The run did not observe whether any of these steps is already done.

- Google Search Console: verify the domain with a DNS TXT record or hosted HTML file, submit the sitemap, confirm that the site is included in Search generative AI features, and export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up an IndexNow key file.
- OpenAI: allow `OAI-SearchBot` and track referrals with `utm_source=chatgpt.com`. If the site sells products, apply for a product feed at `chatgpt.com/merchants`.
- Anthropic Claude, Perplexity general web search and xAI Grok published no general URL-submission console as of 2026-12-09.
