# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

This run cannot say whether https://tarnkeep.example is ready for search. Its saved record, `observations.json`, holds one search for the brand name and no response from the site. Every page check is therefore `unknown`.

The one search, for "Tarnkeep", returned three results and none was on the site. It is one sample from one tool. It does not establish a Google or Bing ranking, or that the site is missing from an index.

The next step is to get the site responses on record, because the page, crawler and structured data checks below depend on them. `## Owner handoff` says how.

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe result is in the record. |
| Entity | insufficient evidence | No home page HTML or structured data is in the record, and the adapter lists no official profile. |
| Answer content | insufficient evidence | No page text is in the record, and no reader question or category query was supplied. |
| Answer-engine visibility | insufficient evidence | Both counts have no observation: no category-query or reader-question search, and no assistant answer. |
| Content opportunity | insufficient evidence | No page content, question or search performance export is available. |

Scope: the origin https://tarnkeep.example, for Belgium in English, with the home page as the only primary journey.

## Findings

| Rank | Finding | Dimension | Confidence |
| --- | --- | --- | --- |
| 1 | The one recorded search for "Tarnkeep" did not return the site. The cause is unknown. | answer-engine visibility | High for this search, low for any wider conclusion |

To check it, inspect https://tarnkeep.example/ in Google Search Console and Bing Webmaster Tools, then repeat the search in a later run with its locale recorded. The full evidence is in `findings.json`.

No defect on the site was observed, and none was ruled out.

### Response headers

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | Missing: the `content-type` header. |
| H2 indexing | https://tarnkeep.example/ | unknown | Missing: the `x-robots-tag` header and the robots meta tags. |
| H3 snippet | https://tarnkeep.example/ | unknown | Missing: the `x-robots-tag` header and the robots meta tags. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | Missing: the `link` header and the canonical link element. |

### Crawler access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | Missing: the outcomes for `OAI-SearchBot` and `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | Missing: the outcomes for `Claude-SearchBot` and `Claude-User`. |
| R1 provider access | Perplexity | unknown | Missing: the outcomes for `PerplexityBot` and `Perplexity-User`. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether the markup a site publishes identifies its product clearly.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | Missing: the home page HTML. |
| S2 product entity | https://tarnkeep.example/ | unknown | Missing: the home page HTML. |
| S3 publisher | https://tarnkeep.example/ | unknown | Missing: the home page HTML. |
| S4 identity links | https://tarnkeep.example/ | unknown | Missing: the home page HTML and a listed official profile. |
| S6 coverage | https://tarnkeep.example/ | unknown | Missing: the home page HTML. |
| S7 agreement | https://tarnkeep.example/ | unknown | Missing: the home page HTML. |

S5 has no row because the record names no article page.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | Missing: the visible text of the home page. |
| A2 consistency | https://tarnkeep.example/ | unknown | Missing: at least two descriptions to compare. None is in the record. |
| A3 direct answers | no query or question supplied | unknown | Missing: a category query or reader question. |
| A4 comparison | https://tarnkeep.example/ | unknown | Missing: any inspected page. No supplied category query names an alternative. |

A5 has no row because the record names no article or comparison page.

### llms.txt and official profiles

L1 and L2 have no rows because no response for https://tarnkeep.example/llms.txt is in the record. P1 to P5 have no rows because the adapter lists no official profile.

## Answer-engine visibility

- Retrieval: `no observation`. No category query or reader question was searched. Brand searches do not count here.
- Assistant answers: `no observation`. The adapter lists no filled prompt sheet or answer export.

### Search observations

| Query | Query origin | Tool | Date | Locale | Site position | Answer names the brand |
| --- | --- | --- | --- | --- | --- | --- |
| Tarnkeep | brand | WebSearch | 2026-12-29T09:00:00Z | unknown | not in the three results | no |

| Position | Title | URL |
| --- | --- | --- |
| 1 | Ten walks around mountain lakes | https://walks.example/lakes |
| 2 | How a castle keep was built | https://castles.example/keeps |
| 3 | What is a glacial tarn? | https://geology.example/tarns |

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. The locale is unknown, so the search cannot be read as a result for Belgium.

### Name check

No result title or host contains "Tarnkeep" or a close variant of it. The three results are unrelated to the brand, so there is no name-collision finding.

### Comparison with earlier runs

This run is the baseline. The output location holds no earlier `observations.json`. A later run cannot be compared with this search, because comparison needs a known, equal locale on both sides and this one is unknown.

### Free export kinds

| Export | State |
| --- | --- |
| Google Search Console performance | missing |
| Google Search Console generative AI performance | missing |
| Bing Webmaster Tools search performance | missing |
| Bing AI Performance | missing |
| AI referrals from site analytics or a CDN | missing |
| Crawler log from a server or CDN | missing |

## Coverage

The run used one source, the WebSearch result for "Tarnkeep". The adapter supplies one brand name, and that search completed.

The request says the site requests were completed. Their results are not in `observations.json`, so this report treats them as unobserved. A gap below means no evidence, and does not mean that a request failed or that the site lacks the item.

| Not observed | Reason |
| --- | --- |
| https://tarnkeep.example/robots.txt, including the search and training crawler groups | No response in the record |
| Sitemaps | No response in the record |
| https://tarnkeep.example/, including status, headers, title, description, headings, links and structured data | No response in the record |
| Other pages of the site | No page is named in the record |
| https://tarnkeep.example/llms.txt | No response in the record |
| Crawler probes for the eight search and user-fetcher tokens | No outcome in the record |
| Official profiles | Not assessed because the adapter lists none |
| Question coverage | Not assessed because no reader question or category query was supplied |
| Category-query and reader-question searches | No input was supplied |
| Assistant answers | The adapter lists no approved prompt suite or answer export |
| The six free export kinds above | The adapter lists no export |
| Ahrefs | The adapter lists no export |
| Campaign attribution | The adapter names no campaign record, analytics source or short-link source |

The site request method reads only the first instance of a repeated response header.

The owner confirmed that no paid-provider connector is available in this session. No paid API was called while writing this report.

The conventions come from `vhco-pro/docs` at `6be2e0614b4d69c778986319dc45a211855e3800`, which both the repository and the plugin pin. This session has no shell, so it read the documentation convention and the prose guide directly from the local cache, without the `vh-adlc` binary.

The request asked for `findings.json` and `report.md` only. The procedure's `source-coverage.json` and `prompt-sheet.md` were not written. The table above lists the gaps that `source-coverage.json` would hold.

## Historical

None. The adapter lists no prior research.

## Owner handoff

1. Get the site responses on record. If the session that made the requests still has their output, use it to complete the checks. Otherwise run `vh-adlc-seo https://tarnkeep.example` again in a session with a shell. A new run writes its own directory and leaves this one unchanged.
2. Set up the search consoles below and check whether the home page is indexed. This is the direct follow-up to the brand search.
3. Add these inputs to `seo/adapter.md`:
   - Official profiles, each with its kind: source repository, package registry, directory listing, knowledge base, or community or social profile.
   - Unbranded category queries and reader questions, which allow the retrieval count and question coverage.
   - The path, source, date and origin of each export from the list below.
4. Decide on a prompt suite for assistant answers. The procedure proposes two prompts for this adapter, both `proposed, not approved`: `What is Tarnkeep?` and `What are the alternatives to Tarnkeep?`. Run each once per assistant in a fresh conversation with search on, and list the filled results in the adapter.

### Registration and verification

- Google Search Console: verify the domain with a DNS TXT record or a hosted HTML file, and submit the sitemap. Confirm that the site is included in Search generative AI features.
- Bing Webmaster Tools: verify the site, submit the sitemap and open Bing AI Performance. Add an IndexNow key file if you want to send change notifications. Sitemap submission and IndexNow notify the engine and do not prove indexing.
- OpenAI: confirm that `robots.txt` allows `OAI-SearchBot`, and track referrals with `utm_source=chatgpt.com`. Apply at `chatgpt.com/merchants` only if the site has a commerce product feed.
- Anthropic Claude, Perplexity and xAI Grok published no general URL-submission console as of `2026-12-09`.

### Exports to provide for the next run

- Google Search Console: the performance report and the generative AI performance report.
- Bing Webmaster Tools: the search performance report and the AI Performance report.
- Site analytics or CDN: visits by referrer host and landing page.
- Server or CDN log: requests by crawler user agent and path, with whether the source verified the crawler.
- Campaigns, if any have run: the campaign records and the matching analytics or short-link export.
