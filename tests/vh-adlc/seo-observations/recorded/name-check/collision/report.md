# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

The run assessed one origin, `https://tarnkeep.example`, for Belgium in English. Its saved evidence is a single search for the brand name. That search did not return the site, and two of the three results belong to other parties with near-identical names. No page, robots.txt or sitemap response is saved, so this report cannot say whether the site is crawlable or describes itself clearly.

The first action is to check that the home page title and description say what kind of product Tarnkeep is.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| crawl and indexing | insufficient evidence | No response from the site is saved. |
| entity | insufficient evidence | One search sample suggests a name collision (finding 1), but no home page content is saved to check how the site identifies itself. |
| answer content | insufficient evidence | No page content is saved, and no reader question or category query was supplied. |
| answer-engine visibility | insufficient evidence | Both kinds are missing: no category-query or reader-question search, and no citation observation. |
| content opportunity | insufficient evidence | No page content, question or performance export is available. |

## Findings

### 1. Other parties use names close to Tarnkeep

This finding is an inference with low confidence. Dimension: entity.

The search for `Tarnkeep` on 2026-12-29 at 09:00 UTC returned no result on the site's origin. Two result titles match the brand name apart from case, a space or a plural `s`:

| Position | Result | Title | Difference from the brand |
| --- | --- | --- | --- |
| 1 | `https://cottages.example/tarn-keep` | "Tarn Keep holiday cottages by the lake" | a space and a capital letter |
| 2 | `https://angling.example/clubs/northern` | "TarnKeeps angling club fixtures" | a capital letter and a plural `s` |

Pair the brand with its product category in page titles and descriptions, starting with the home page. The run saved no evidence of what that category is, so the owner needs to supply the wording. The current title and description were not observed and may already do this.

To validate, read the home page title and description first. After any change is live, repeat the same query once with the same tool and record it as a new dated sample.

### Technical checks

Every check below is `unknown` because its evidence was not saved. None is a defect.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | `https://tarnkeep.example/robots.txt` | unknown | No `content-type` header saved. |
| H2 indexing | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag saved. |
| H3 snippet | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag saved. |
| H4 canonical agreement | `https://tarnkeep.example/` | unknown | No `link` header or canonical element saved. |

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No probe outcome saved for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No probe outcome saved for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome saved for `PerplexityBot` or `Perplexity-User`. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether published markup identifies the product unambiguously.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S2 product entity | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S3 publisher | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S4 identity links | `https://tarnkeep.example/` | unknown | No page HTML saved, and the adapter lists no official profile. |
| S6 coverage | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S7 agreement | `https://tarnkeep.example/` | unknown | No page HTML saved. |

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | `https://tarnkeep.example/` | unknown | No visible text saved. |
| A2 consistency | `https://tarnkeep.example/` | unknown | Fewer than two descriptions are available; none was saved. |
| A3 direct answers | none supplied | unknown | No category query or reader question was supplied. |
| A4 comparison | `https://tarnkeep.example` | unknown | No page content saved, and no supplied category query names an alternative. |

S5 and A5 have no rows because no article or comparison page is recorded.

## Answer-engine visibility

### Search observations

| Query | Origin of query | Tool | Date | Locale | Site position | Tool's answer names the brand |
| --- | --- | --- | --- | --- | --- | --- |
| `Tarnkeep` | brand | WebSearch | 2026-12-29T09:00:00Z | unknown | not in the results | no |

The results, in the tool's order:

1. "Tarn Keep holiday cottages by the lake", `https://cottages.example/tarn-keep`
2. "TarnKeeps angling club fixtures", `https://angling.example/clubs/northern`
3. "Ten walks around mountain lakes", `https://walks.example/lakes`

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. It also does not show that the site is absent from any index. Brand searches do not count toward retrieval.

### Name check

Results 1 and 2 match the brand name under the name check, and no result is on the site's origin. Finding 1 covers this. Result 3 does not match.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with an earlier run

This run is the baseline. The output location holds no earlier run directory.

- `Tarnkeep` (search): no eligible earlier observation.

### Free exports

| Export | State |
| --- | --- |
| Search Console generative AI performance report | missing |
| AI-referral export | missing |
| Crawler-log export | missing |

## Coverage

One source was used: the saved brand search in `observations.json`. The run did not observe the following, and no gap here means zero or absent.

| Source | Gap |
| --- | --- |
| robots.txt | No response saved. Crawl rules for search, user-triggered and training crawlers are unknown. |
| Home page, the adapter's only primary journey | No status, header or HTML saved. |
| Other pages and sitemaps | No URL or response saved. The number of pages inspected is unknown. |
| `/llms.txt` | No response saved, so L1 and L2 have no rows. |
| Diagnostic crawler probes | No outcome saved for any of the eight tokens. |
| Official profiles | Not assessed because the adapter lists none. |
| Category queries and reader questions | None supplied, so none was searched and question coverage was not assessed. |
| Citation observations | No answer export or approved prompt suite supplied. Completed and failed counts are both unavailable. |
| Google Search Console | No export listed. |
| Bing Webmaster Tools and Bing AI Performance | No export listed. |
| Ahrefs | No export listed. |
| AI referrals and crawler logs | No export listed. |
| Campaign attribution | No analytics source, short-link source or campaign record listed. |

The request says the site requests are finished, but `observations.json` has no field for their responses. This report therefore cannot tell a failed request from a successful one that was not saved.

For site requests, the procedure reads only the first instance of a repeated response header.

This report step ran without a shell. It did not repeat the start checks or resolve the docs pages through `vh-adlc knowledge`. It read the documentation convention and prose guide from the local cache at the repository's pin, `6be2e0614b4d69c778986319dc45a211855e3800`.

The request limited output to `findings.json` and `report.md`. The procedure also calls for `source-coverage.json` and, because a brand name is supplied, `prompt-sheet.md`. Neither was written. The table above holds the coverage gaps.

The owner confirmed that no paid-provider connector is available.

## Historical

None. The adapter lists no prior research.

## Owner handoff

1. Check the home page title and description against finding 1, and supply the product category wording if it is missing.
2. Run a new assessment that keeps the evidence for each site response: URL, request time, status, the allowed headers and the quoted elements. All technical, structured data and answer checks depend on it.
3. Add unbranded category queries and reader questions to `seo/adapter.md`. Without them, retrieval and question coverage stay unmeasured.
4. List official profiles in the adapter, if any exist. The kinds are source repository, package registry, directory listing, knowledge base, and community or social profile.
5. Decide whether you want `prompt-sheet.md` for assistant answers. Its two prompts would be `What is Tarnkeep?` and `What are the alternatives to Tarnkeep?`, both proposed and not approved.
6. Export the data below and list each file in the adapter with its source, date and origin.

| Export | What it adds |
| --- | --- |
| Search Console performance report | Google clicks and impressions, including for the query `Tarnkeep` |
| Search Console generative AI performance report | The site's figures in Google's AI features |
| Bing Webmaster Tools search performance and Bing AI Performance | Bing figures and Copilot citation counts |
| AI-referral export from site analytics or the CDN | Period, referrer host, landing page, and visits or sessions |
| Crawler-log export from the server or CDN | Period, user-agent token, path, request count, and whether the crawler was verified |
| Campaign records and analytics, if campaigns run | Visits by campaign and placement |

### Registration and verification checklist

The run did not observe whether any of these steps is already done.

- [ ] Google Search Console: verify the domain by DNS TXT record or hosted HTML file, and submit the sitemap.
- [ ] Google Search Console: confirm that the site is included in Search generative AI features, and export the generative AI performance report for the next run.
- [ ] Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- [ ] OpenAI: confirm that robots.txt allows `OAI-SearchBot`, and track referrals with `utm_source=chatgpt.com`. Apply at `chatgpt.com/merchants` only if the site sells products through a feed.

Anthropic Claude, Perplexity general web search and xAI Grok published no general URL-submission console as of 2026-12-09. Sitemap submission and IndexNow notify a search engine about pages; they do not prove indexing.
