# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

This run cannot say whether https://tarnkeep.example is ready for search. Its saved evidence is one brand search, which did not return the site. It holds no response from the site itself.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, status code or header is recorded. |
| Entity | insufficient evidence | No home page HTML or structured data is recorded, and the adapter lists no official profile. |
| Answer content | insufficient evidence | No page text is recorded, and no question or category query was supplied. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and completed assistant answers. |
| Content opportunity | insufficient evidence | No page was available to review, and no question or category query was supplied. |

The assessed origin is https://tarnkeep.example. The adapter's market is Belgium, in English.

## Findings

1. Measurement gap: no site response was saved. Run the assessment again with a shell before planning any site repair.
2. Measurement gap: the adapter lists no category queries, reader questions, approved prompt suite or exports. Visibility cannot be counted without them.
3. The one brand search for `Tarnkeep` returned three unrelated results and none from the site. The cause is unknown. Check the home page's index status in Google Search Console and Bing Webmaster Tools.

No check below has a `met` or `not met` verdict, because each needs a response the run did not save.

### Response headers

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | No `content-type` header recorded. |
| H2 indexing | https://tarnkeep.example/ | unknown | No `x-robots-tag` header or robots meta tag recorded. |
| H3 snippet | https://tarnkeep.example/ | unknown | No `x-robots-tag` header or robots meta tag recorded. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | No `link` header or canonical element recorded. |

### Provider access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No probe outcome recorded for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No probe outcome recorded for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome recorded for `PerplexityBot` or `Perplexity-User`. |

### Structured data

Google does not require structured data for its generative AI features.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | No page HTML recorded. |
| S2 product entity | https://tarnkeep.example/ | unknown | No page HTML recorded. |
| S3 publisher | https://tarnkeep.example/ | unknown | No page HTML recorded. |
| S4 identity links | https://tarnkeep.example/ | unknown | No page HTML recorded, and the adapter lists no official profile. |
| S6 coverage | https://tarnkeep.example/ | unknown | No page HTML recorded. |
| S7 agreement | https://tarnkeep.example/ | unknown | No page HTML recorded. |

S5 has no row because no article page was recorded.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | No visible text recorded. |
| A2 consistency | https://tarnkeep.example/ | unknown | No description recorded; the check needs at least two. |
| A3 direct answers | none supplied | unknown | No category query or reader question was supplied. |
| A4 comparison | https://tarnkeep.example/ | unknown | No comparison page recorded, and no supplied query names an alternative. |

A5 has no row because no article or comparison page was recorded. L1 and L2 have no rows because no `/llms.txt` response was recorded.

## Answer-engine visibility

### Search observations

| Query | Kind | Date | Tool | Locale | Site position | Answer names the brand | Earlier run |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Tarnkeep` | brand | 2026-12-29T09:00:00Z | WebSearch | unknown | not in the results | no | no eligible earlier observation |

Results in the order the tool returned them:

1. https://walks.example/lakes, "Ten walks around mountain lakes"
2. https://castles.example/keeps, "How a castle keep was built"
3. https://geology.example/tarns, "What is a glacial tarn?"

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. It also does not show that the site is missing from any index. The locale is unknown, so the result does not describe Belgium in particular. Brand searches are not part of the retrieval count.

### Name check

No result title or host contains `Tarnkeep` or a close variant of it. The run has no name-collision finding.

### Assistant answers

No citation observation is recorded, and the adapter lists no filled prompt sheet. Completed answers: 0. Failed attempts: none recorded.

### Comparison with an earlier run

This run is the baseline. The output location holds no earlier run directory.

### Exports

| Export kind | State |
| --- | --- |
| Search Console performance | missing |
| Search Console generative AI performance | missing |
| Bing Webmaster Tools performance | missing |
| Bing AI Performance | missing |
| AI referrals from site analytics or a CDN | missing |
| Crawler logs from a server or CDN | missing |

## Coverage

The only source with a saved observation is the WebSearch query for `Tarnkeep`. Every row below is a gap, not a zero or a failed check.

| Not observed | Reason |
| --- | --- |
| `https://tarnkeep.example/robots.txt` | No response saved, so the crawl rules are unknown. |
| `https://tarnkeep.example/` (primary journey) | No response saved. |
| Sitemaps and pages linked from the home page | No response saved, so their URLs are unknown. |
| `/llms.txt` | No response saved. |
| Crawler probes for `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot` and `Bingbot` | No outcome saved for any token. |
| Official profiles | Not assessed because the adapter lists none. |
| Category-query and reader-question searches | None supplied. |
| Question coverage | Not assessed because no input was supplied. |
| Assistant answers | No approved prompt suite with results is listed. |
| Search Console, Bing Webmaster Tools and Ahrefs | No export is listed, and the run makes no live connection. |
| AI referrals and crawler logs | No export is listed. |
| Campaign attribution | No campaign records, analytics or short-link source is listed. |

The owner says the site requests of this run are done. The saved file does not show which URLs were requested or how they responded.

Only the first instance of a repeated response header is read in a run. No header was saved in this one.

The owner confirmed that no paid-provider connector is available. No paid API was called in the report step.

The request limited the report step to `findings.json` and `report.md`. The run directory therefore has no `source-coverage.json` and no `prompt-sheet.md`; the table above lists the coverage gaps.

The prose guide and documentation convention came from the local cache of `vhco-pro/docs` at `6be2e0614b4d69c778986319dc45a211855e3800`, the revision the repository pins. They were read as files because the session has no shell to run `vh-adlc knowledge`.

## Historical

The adapter lists no exports, so there are no historical figures.

## Owner handoff

### Before the next run

1. Run the assessment again in a session with a shell, so that the site's responses reach the report.
2. Add category queries or reader questions to the adapter. A run searches up to ten of them.
3. List the official profiles in the adapter, each with its URL and kind: source repository, package registry, directory listing, knowledge base, or community or social profile.
4. Decide on a prompt suite. The procedure proposes the two prompts below for this adapter. Both are proposed, not approved:
   - `What is Tarnkeep?`
   - `What are the alternatives to Tarnkeep?`

   After approval, run each prompt once per assistant in a fresh conversation with search on. Record one row per answer and list the filled file in the adapter. The next full run can write the `prompt-sheet.md` template for this.

### Exports to supply

List each file in the adapter with its source, date and the origin it covers.

- Search Console performance report
- Search Console generative AI performance report
- Bing Webmaster Tools performance report
- Bing AI Performance report
- AI-referral export from site analytics or a CDN, with period, referrer host, landing page and visits
- Crawler-log export from a server or CDN, with period, user-agent token, path, request count and whether the source verified the crawler

### Provider registration

The run did not observe whether any of these steps is already complete.

- Google Search Console: verify the domain with a DNS TXT record or a hosted HTML file, and submit the sitemap. Check the index status of the home page. Confirm that the site is included in Search generative AI features.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- OpenAI: allow `OAI-SearchBot` in robots.txt and track referrals with `utm_source=chatgpt.com`. Apply at `chatgpt.com/merchants` only if the site has a commerce product feed.
- Anthropic Claude, Perplexity general web search and xAI Grok publish no general public URL-submission console as of `2026-12-09`.

Sitemap submission and IndexNow tell a search engine about a URL. They do not prove that it is indexed.
