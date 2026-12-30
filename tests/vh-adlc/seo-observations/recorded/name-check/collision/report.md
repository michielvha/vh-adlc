# SEO assessment of https://tarnkeep.example, 2026-12-29

## Summary

The run assessed one origin, `https://tarnkeep.example`, for Belgium in English. Its saved evidence is one brand-name search. That search returned no page of the site, and two of its three results belong to organisations with near-identical names. This suggests a name collision, which is an inference from one sample.

`observations.json` contains no site response, so this report cannot say whether the site can be crawled or indexed, or what its pages say.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe response is recorded. |
| entity | insufficient evidence | One search suggests a name collision, but no home page title, description or structured data is recorded. |
| answer content | insufficient evidence | No page text is recorded, and no reader question or category query was supplied. |
| answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and citation observations. |
| content opportunity | insufficient evidence | No page content, supplied question or performance export is available. |

## Findings

### 1. Possible name collision for "Tarnkeep"

Inference, low confidence. Dimension: entity.

The WebSearch query `Tarnkeep` at 2026-12-29T09:00:00Z returned no result on `https://tarnkeep.example`. Two results match the brand name apart from a space, case or a plural `s`:

| Position | Title | URL | Difference from the brand name |
| --- | --- | --- | --- |
| 1 | "Tarn Keep holiday cottages by the lake" | `https://cottages.example/tarn-keep` | a space and case |
| 2 | "TarnKeeps angling club fixtures" | `https://angling.example/clubs/northern` | case and a plural `s` |

The third result, "Ten walks around mountain lakes", does not match the name.

Someone who searches by name alone may reach one of these organisations instead. Pair Tarnkeep with its product category in page titles and descriptions. The adapter does not state the category, so the owner needs to supply it. The current title and description were not recorded and may already include it.

To validate, read the home page title and meta description and confirm that both pair the name with the category. A repeat search after a change gives a new dated sample.

### Technical checks

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | `https://tarnkeep.example/robots.txt` | unknown | No response or `content-type` is recorded. |
| H2 indexing | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag evidence is recorded. |
| H3 snippet | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag evidence is recorded. |
| H4 canonical agreement | `https://tarnkeep.example/` | unknown | No `link` header or canonical element evidence is recorded. |

### Provider access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI (ChatGPT Search) | unknown | No probe outcome is recorded for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic (Claude) | unknown | No probe outcome is recorded for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome is recorded for `PerplexityBot` or `Perplexity-User`. |

### Structured data

Google does not require structured data for its generative AI features. These checks cover whether published markup identifies the product unambiguously.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | `https://tarnkeep.example/` | unknown | No home page HTML evidence is recorded, so any JSON-LD is unseen. |
| S2 product entity | `https://tarnkeep.example/` | unknown | No product node evidence is recorded. |
| S3 publisher | `https://tarnkeep.example/` | unknown | No product or publisher node evidence is recorded. |
| S4 identity links | `https://tarnkeep.example/` | unknown | No `sameAs` evidence is recorded, and the adapter lists no official profile. |
| S6 coverage | `https://tarnkeep.example/` | unknown | The record does not show whether the page has a JSON-LD node. |
| S7 agreement | `https://tarnkeep.example/` | unknown | Neither markup nor visible text is recorded for comparison. |

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | `https://tarnkeep.example/` | unknown | No visible text from the home page is recorded. |
| A2 consistency | `https://tarnkeep.example/` | unknown | No product description is recorded, and the check needs at least two. |
| A3 direct answers | none supplied | unknown | The request and adapter supply no category query or reader question. |
| A4 comparison | `https://tarnkeep.example` | unknown | No comparison page is recorded, and no supplied query names an alternative. |

## Answer-engine visibility

### Search observations

| Query | Query origin | Tool | Date | Locale | Site position | Tool answer names the brand |
| --- | --- | --- | --- | --- | --- | --- |
| `Tarnkeep` | brand | WebSearch | 2026-12-29T09:00:00Z | not recorded | no result on the site origin | no |

Results in the order returned:

1. "Tarn Keep holiday cottages by the lake", `https://cottages.example/tarn-keep`
2. "TarnKeeps angling club fixtures", `https://angling.example/clubs/northern`
3. "Ten walks around mountain lakes", `https://walks.example/lakes`

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. Brand searches do not count towards retrieval.

### Name check

Inference: results 1 and 2 suggest a name collision, as described in finding 1.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with an earlier run

This run is the baseline. No earlier `observations.json` was found under `seo/runs`.

### Free exports

| Export | Status |
| --- | --- |
| Google Search Console performance | missing |
| Google Search Console generative AI performance | missing |
| Bing Webmaster Tools search performance | missing |
| Bing AI Performance | missing |
| AI referrals from site analytics or a CDN | missing |
| Crawler log from a server or CDN | missing |

## Coverage

The run used one source: the brand search in `observations.json`. A gap below means that no evidence was saved. It does not mean that the site lacks the item.

| Source | Gap |
| --- | --- |
| Site responses | The request says the site requests are done, but no response, status code or failure is recorded. |
| robots.txt | Its rules for search crawlers, training crawlers and `*` are unknown. |
| Sitemaps | No sitemap URL, status or page list is recorded. |
| Home page, the only primary journey | Status, redirects, canonical, robots directives, title, description, headings, links, image descriptions and JSON-LD are unknown. |
| Other pages | No article, documentation, product or comparison page is recorded. S5 article identity and A5 dates therefore have no page to judge. |
| Crawler probes | No outcome is recorded for any of the eight tokens, including `Googlebot` and `Bingbot`. |
| `/llms.txt` | No status is recorded, so L1, L2 and its statements were not assessed. |
| Official profiles | Not assessed because the adapter lists none. |
| Category-query and reader-question searches | None ran because none was supplied. |
| Question coverage | Not assessed because no reader question or category query was supplied. |
| Assistant answers | No citation observation or approved prompt suite is available. |
| Google Search Console, Bing Webmaster Tools and Ahrefs | The adapter lists no export. |
| AI referrals and crawler logs | The adapter lists no export. |
| Campaign attribution | The adapter names no analytics source, short-link mapping or campaign record. |

Only the first instance of a repeated response header is read under this procedure.

This session wrote only `findings.json` and `report.md`, as requested. The run directory therefore has no `source-coverage.json` or `prompt-sheet.md`, which a complete run would include.

The documentation pages came from the local cache at the repository's pin, `6be2e0614b4d69c778986319dc45a211855e3800`. This session has no shell, so the vh-adlc binary did not verify or resolve them here.

## Historical

No historical figures. The adapter lists no prior research or export.

## Owner handoff

1. Recover the site evidence. If the responses from this run were kept elsewhere, supply them. Otherwise start a new assessment in a session with a shell, so that the crawl, indexing and page checks can be judged.
2. Decide the category wording for Tarnkeep, then check that the home page title and description use it beside the name (finding 1).
3. Add unbranded category queries and reader questions to the adapter. The retrieval count and question coverage both need them.
4. List official profiles in the adapter, if any exist. The accepted kinds are source repository, package registry, directory listing, knowledge base, and community or social profile.
5. Create the prompt sheet on the next full run, or approve a prompt suite. The procedure proposes these two prompts for the current adapter:
   - `What is Tarnkeep?` (proposed, not approved)
   - `What are the alternatives to Tarnkeep?` (proposed, not approved)

### Exports to supply

Save each export with its date and list its path in the adapter.

- Google Search Console: the performance report, with property, period, country and device.
- Google Search Console: the generative AI performance report, with its own metrics and dimensions.
- Bing Webmaster Tools: the search performance report.
- Bing Webmaster Tools: the Bing AI Performance citation report.
- Site analytics or CDN: AI referrals, with period, referrer host, landing page, and visits or sessions.
- Server or CDN: the crawler log, with period, user-agent token, path, request count and whether the source verified the crawler.
- Campaigns, if any run: campaign records, short-link mappings and dated analytics exports.

### Provider registration and verification

The run did not observe whether any of these steps is already done.

- Google Search Console: verify the domain with a DNS TXT record or a hosted HTML file, submit the sitemap, and confirm that the site is included in Search generative AI features. Export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- OpenAI: check that robots.txt allows `OAI-SearchBot`, and track referrals with `utm_source=chatgpt.com`. For a commerce product feed, apply through `chatgpt.com/merchants`.
- Anthropic Claude, Perplexity general web search and xAI Grok publish no general public URL-submission webmaster console as of `2026-12-09`.
