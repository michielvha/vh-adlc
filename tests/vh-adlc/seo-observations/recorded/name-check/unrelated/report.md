# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

This run cannot say whether https://tarnkeep.example is ready for search. Its saved observations hold one search for the brand name and nothing about the site's own pages. That search returned three results, none on the site. It is one sample from one tool and does not show that the site is missing from an index.

Origin assessed: https://tarnkeep.example. Target market in the adapter: Belgium, in English.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe result is saved. |
| Entity | insufficient evidence | No home page HTML or structured data evidence is saved. |
| Answer content | insufficient evidence | No page text is saved, and no question or category query was supplied. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and citation observations. The brand search does not count towards retrieval. |
| Content opportunity | insufficient evidence | No page content, reader question or category query is available to assess. |

The most useful next step is a run that records the site checks. After that, add category queries and a Search Console export to the adapter.

## Findings

### Ranked findings

1. Visibility has no measured baseline. The adapter says "Prior research: none" and lists no category query, reader question or approved prompt suite. Confidence: high. To close this, list a dated export and the target queries in `seo/adapter.md`, then check that the next run reports them.
2. The saved search for "Tarnkeep" returned no result on the site. Confidence: low, because it is a single sample with no stated locale. The cause is unknown. To check it, inspect the home page in Google Search Console and Bing Webmaster Tools, and look for the query in their performance exports.

No on-site defect is reported, because no on-site evidence is saved. That is not a clean result: every on-site check below is `unknown`.

### Response headers

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | No status or `content-type` is saved. |
| H2 indexing | https://tarnkeep.example/ | unknown | No `x-robots-tag` header or robots meta tag evidence is saved. |
| H3 snippet | https://tarnkeep.example/ | unknown | No `x-robots-tag` header or robots meta tag evidence is saved. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | No `link` header or canonical link evidence is saved. |

### Provider access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No outcome is saved for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No outcome is saved for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No outcome is saved for `PerplexityBot` or `Perplexity-User`. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether the markup a site publishes identifies the product clearly.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | No JSON-LD evidence is saved. |
| S2 product entity | https://tarnkeep.example/ | unknown | No product node evidence is saved. |
| S3 publisher | https://tarnkeep.example/ | unknown | No publisher node evidence is saved. |
| S4 identity links | https://tarnkeep.example/ | unknown | No `sameAs` evidence is saved, and the adapter lists no official profile. |
| S6 coverage | https://tarnkeep.example/ | unknown | Nothing saved shows whether the page has a JSON-LD node. |
| S7 agreement | https://tarnkeep.example/ | unknown | Neither markup nor visible text is saved. |

S5 has no row because no article page is recorded.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | The home page's visible text is not saved. |
| A2 consistency | https://tarnkeep.example/ | unknown | No description is saved, and the check needs at least two. |
| A3 direct answers | No query or question supplied | unknown | The request and the adapter supply none. |
| A4 comparison | https://tarnkeep.example | unknown | No comparison page is recorded, and no supplied query names an alternative. |

A5 has no row because no article or comparison page is recorded. L1 and L2 have no rows because no response for `/llms.txt` is saved. P1 to P5 have no rows because the adapter lists no official profile.

## Answer-engine visibility

### Search observations

| Query | Kind | Time | Tool | Locale | Site position | Answer names brand |
| --- | --- | --- | --- | --- | --- | --- |
| Tarnkeep | brand | 2026-12-29T09:00:00Z | WebSearch | not stated | none in the returned results | no |

Results in the order returned:

1. "Ten walks around mountain lakes", https://walks.example/lakes
2. "How a castle keep was built", https://castles.example/keeps
3. "What is a glacial tarn?", https://geology.example/tarns

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results.

### Name check

No result title or host contains "Tarnkeep" or a variant that differs only in case, spaces, a hyphen or a plural "s". The results are unrelated to the name, so this run reports no name collision.

### Citation observations

None. The adapter lists no approved prompt suite or filled prompt sheet.

### Comparison with earlier runs

This run is the baseline: the output location holds no earlier run. The saved search has no stated locale, so a later search cannot be compared with it under the procedure, which needs equal, known locales.

### Free exports

| Export | Status |
| --- | --- |
| Google Search Console performance | missing |
| Search Console generative AI performance report | missing |
| Bing Webmaster Tools performance | missing |
| Bing AI Performance | missing |
| AI-referral export from site analytics or a CDN | missing |
| Crawler-log export from a server or CDN | missing |

## Coverage

The run used one source: the brand search in `observations.json`. The owner said the site requests of this run are done, but no result from them is in the run directory. The gaps below therefore mean "not recorded". They do not mean that a request failed or that the site lacks the item.

| Source | Gap |
| --- | --- |
| robots.txt | No status, rules or headers saved. Rules for search and AI-training crawlers are unknown. |
| Sitemap | No status, content or URL list saved. |
| Home page, the only primary journey | No status, headers, title, description, canonical, headings, links, image descriptions or text saved. |
| Other pages, including articles and contact, signup or install pages | None recorded, so it is unknown whether they exist. |
| Crawler probes | No outcome saved for `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot` or `Bingbot`. |
| `/llms.txt` | No response saved. |
| Official profiles | Not assessed because the adapter lists none. |
| Question coverage | Not assessed because no reader question or category query was supplied. |
| Category-query and reader-question searches | None supplied, so none are recorded. |
| Citation observations | No approved prompt suite or answer export. |
| Search Console, Bing Webmaster Tools and Ahrefs | No listed export. The run makes no live connection to them. |
| AI referrals and crawler logs | No listed export. |
| Campaign attribution | No campaign record, analytics source or short-link source is named in the adapter. |

Two files that a full run writes are absent. `source-coverage.json` and `prompt-sheet.md` were outside this request, so the gaps are listed here and the proposed prompts are under Owner handoff.

For any request made with this procedure, only the first instance of a repeated response header is read.

The owner confirmed that no paid-provider connector is available in this session. No paid source was used.

This session had no shell, so it did not run the `vh-adlc` binary. It read the documentation and prose rules from the local cache at the revision the repository pins, `6be2e0614b4d69c778986319dc45a211855e3800`.

## Historical

None. The adapter lists no prior research or export.

## Owner handoff

### Next run

Run the assessment again in a session with a shell and a search tool, and keep the site results in the new run directory. That will settle the checks marked `unknown` for the home page, robots.txt and the crawler probes.

### Adapter additions

- Target unbranded category queries: the words a buyer in Belgium would search without knowing the name. The retrieval count needs these.
- Reader questions the site should answer.
- Official profiles, each with its URL and kind: source repository, package registry, directory listing, knowledge base, or community or social profile.
- Paths of the dated exports below, each with its source and the origin it covers.

### Exports to supply

- Google Search Console: the Search performance report by query, page, country and device.
- Google Search Console: the generative AI performance report, as a separate export.
- Bing Webmaster Tools: Search performance and AI Performance, as separate exports.
- Site analytics or CDN: an AI-referral export with period, referrer host, landing page, and visits or sessions.
- Server or CDN: a crawler-log export with period, user-agent token, path, request count, and whether the source verified the crawler.

### Registration and verification

The run did not check whether any of these is already set up.

- Google Search Console: verify the domain with a DNS TXT record or a hosted HTML file, submit the sitemap, and confirm that the site is included in Search generative AI features. Export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open AI Performance, and add an IndexNow key file if you want change notifications. A notification does not prove indexing.
- OpenAI: check that robots.txt and any firewall allow `OAI-SearchBot`, and track referrals with `utm_source=chatgpt.com`. If the site sells products, apply for a product feed at `chatgpt.com/merchants`.
- Anthropic Claude, Perplexity web search and xAI Grok had no public URL-submission console as of 2026-12-09.

### Prompts to approve

These are proposed, not approved:

- `What is Tarnkeep?`
- `What are the alternatives to Tarnkeep?`

To use them, run each prompt once per assistant in a fresh conversation with search on. Record one row per answer with these fields: prompt, branded or unbranded, provider surface, product or model label, date and time, search mode, language, locale, brand mentioned, cited URLs, and completed or failed. Then list the filled file in the adapter as an owner-approved prompt suite with results.
