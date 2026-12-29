# SEO assessment of tarnkeep.example, 2026-12-29

Origin assessed: `https://tarnkeep.example`. Target market: Belgium, in English.

## Summary

The saved observations contain one search for the brand name and no response from the site. The search did not return the site. Two of its three results carry names close to Tarnkeep, which suggests a name collision. The site's technical readiness cannot be judged from this run.

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe result was saved. |
| Entity | insufficient evidence | One brand search suggests a name collision, but no home page content was saved to show how the site describes the product. |
| Answer content | insufficient evidence | No page content was saved, and the adapter supplies no reader question or category query. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: no category or question search and no assistant answer was recorded. |
| Content opportunity | insufficient evidence | No page content, question or performance export was available. |

## Findings

### 1. Tarnkeep may collide with similar names (inference)

Dimension: entity. Impact: medium. Confidence: low.

A search for `Tarnkeep` on 2026-12-29 at 09:00 UTC returned no result on the site's origin. Two results have titles with a near match for the brand:

| Result | Title | Difference from the brand name |
| --- | --- | --- |
| `https://cottages.example/tarn-keep` | "Tarn Keep holiday cottages by the lake" | a space |
| `https://angling.example/clubs/northern` | "TarnKeeps angling club fixtures" | case and a plural `s` |

Suggestion: pair Tarnkeep with its product category in page titles and descriptions, so that searchers and search tools can tell it apart from the cottages and the angling club. The current title and description were not saved and may already do this. Check them first.

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results.

### Named checks

Every check below is `unknown` because the evidence is missing. None is a defect.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No probe outcome saved for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No probe outcome saved for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome saved for `PerplexityBot` or `Perplexity-User`. |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | No `content-type` value saved. |
| H2 indexing | https://tarnkeep.example/ | unknown | No `x-robots-tag` value or robots meta tag saved. |
| H3 snippet | https://tarnkeep.example/ | unknown | No `x-robots-tag` value or robots meta tag saved. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | No `link` header or canonical element saved. |

Google does not require structured data for its generative AI features. The S checks ask whether published markup identifies the product clearly.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | No page HTML saved. |
| S2 product entity | https://tarnkeep.example/ | unknown | No page HTML saved. |
| S3 publisher | https://tarnkeep.example/ | unknown | No page HTML saved. |
| S4 identity links | https://tarnkeep.example/ | unknown | No page HTML saved, and the adapter lists no official profile. |
| S6 coverage | https://tarnkeep.example/ | unknown | No page HTML saved. |
| S7 agreement | https://tarnkeep.example/ | unknown | No page HTML saved. |

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | No visible text saved. |
| A2 consistency | https://tarnkeep.example/ | unknown | No product description is available; the check needs two. |
| A3 direct answers | No query or question supplied | unknown | The request and the adapter supply none. |
| A4 comparison | https://tarnkeep.example | unknown | No page content saved, and no supplied query names an alternative. |

S5, A5, L1 and L2 have no rows because no article, comparison page or `llms.txt` response was saved. P1 to P5 have none because the adapter lists no official profile.

## Answer-engine visibility

Retrieval: no observation. Brand searches do not count towards it.

Assistant answers: no observation.

### Search observations

| Query | Query origin | Date | Tool | Locale | Results in order | Site position | Tool's answer names the brand |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Tarnkeep` | brand | 2026-12-29T09:00:00Z | WebSearch | unknown | 1. "Tarn Keep holiday cottages by the lake" (`https://cottages.example/tarn-keep`)<br>2. "TarnKeeps angling club fixtures" (`https://angling.example/clubs/northern`)<br>3. "Ten walks around mountain lakes" (`https://walks.example/lakes`) | none among the 3 recorded results | no |

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results.

### Name check

Possible collision, as an inference. Results 1 and 2 match the brand name apart from a space, case or a plural `s`. Result 3 does not match. See finding 1.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with an earlier run

This run is the baseline. No earlier `observations.json` was found under `seo/runs`. Because its locale is unknown, this search cannot be compared with a later one under the procedure, which needs equal, known locales.

### Free export kinds

- Search Console performance: missing.
- Search Console generative AI performance: missing.
- Bing Webmaster Tools search performance: missing.
- Bing AI Performance: missing.
- AI referrals from site analytics or a CDN: missing.
- Crawler logs from a server or CDN: missing.
- Assistant answers (filled prompt sheet): missing.

## Coverage

Used: `observations.json`, with one completed search observation for `Tarnkeep`.

The run's site requests were reported as done, but `observations.json` holds no result from them. These gaps say nothing about whether the site passes or fails:

| Not observed | Reason |
| --- | --- |
| `robots.txt`: status, rules for search and training crawlers | No response saved |
| Sitemaps | No response saved |
| Home page, the only primary journey: status, redirects, title, description, headings, canonical, robots directives, links, image descriptions, visible text, JSON-LD | No response saved |
| Other pages, such as product, article, documentation, contact or signup pages | No response or list of inspected URLs saved |
| `llms.txt` | No response saved |
| Crawler probes for `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Googlebot` and `Bingbot` | No outcome saved |
| Search locale | Recorded as unknown |
| Official profiles | Not assessed because the adapter lists none |
| Category and reader-question searches | No query or question supplied |
| Question coverage | Not assessed because no query or question was supplied |
| Search Console, Bing Webmaster Tools and Ahrefs | No export listed |
| AI referrals, crawler logs and assistant answers | No export listed |
| Campaign attribution | No analytics source, short-link source or campaign record listed |

For any response header, the run's `curl` command reads only the first instance of a repeated header.

This step wrote `findings.json` and `report.md` only, as requested. The run directory has no `source-coverage.json` or `prompt-sheet.md`, which the full procedure also produces. The gaps are recorded in the table above instead.

The owner confirmed that no paid-provider connector is available. No paid API was called in this step.

Conventions: `vhco-pro/docs` at `6be2e0614b4d69c778986319dc45a211855e3800`, the revision that both the repository and the plugin pin. The pages were read from the local cache; this step could not run the `vh-adlc` binary to resolve them.

## Historical

None. The adapter lists no prior research.

## Owner handoff

1. Check whether the home page's title and meta description name the product category beside Tarnkeep. If they do not, consider finding 1.
2. Run the assessment again in a session with a shell, and keep the page, robots.txt, sitemap and probe evidence in its report. This run cannot support a technical verdict without it.
3. Record the locale of the next brand search if the tool exposes it, so later runs can be compared.
4. Add these to `seo/adapter.md`:
   - official profiles, each with its kind: source repository, package registry, directory listing, knowledge base, or community or social profile;
   - unbranded category queries and reader questions, which retrieval, question coverage and A3 need.
5. Collect assistant answers. No prompt sheet exists yet; a full run proposes one from the brand name. Fill it in and list it in the adapter as an owner-approved prompt suite with results.
6. Export these reports and list each in the adapter with its source, date and origin:
   - Search Console performance and generative AI performance;
   - Bing Webmaster Tools search performance and Bing AI Performance;
   - Ahrefs data for the verified site, if you use it;
   - AI referrals by referrer host and landing page, from site analytics or the CDN;
   - crawler requests by user-agent token and path, from the server or CDN, with whether each crawler was verified;
   - campaign records with analytics and short-link counts, if you run campaigns.

### Provider registration checklist

The run did not observe whether any of this is already done.

- Google Search Console: verify the domain with a DNS TXT record or hosted HTML file, submit the sitemap, confirm that the site is included in Search generative AI features, and export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- OpenAI: allow `OAI-SearchBot` and track referrals with `utm_source=chatgpt.com`. For a commerce product feed, apply at `chatgpt.com/merchants`.
- Anthropic Claude, Perplexity general web search and xAI Grok published no general public URL-submission console as of 2026-12-09.
