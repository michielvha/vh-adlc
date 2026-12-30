# SEO assessment of tarnkeep.example, 2026-12-29

Origin assessed: `https://tarnkeep.example`. Market: Belgium, in English.

## Summary

The site was the only result for "how to install a self-hosted config store". In the comparable search on 2026-12-28 it did not appear. The other two searches gave no observation: the brand search came back empty and the backup query was refused.

Retrieval: 1 of 1

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No site response was retained. |
| Entity | insufficient evidence | No home page markup or text was retained, and no official profile is listed. |
| Answer content | insufficient evidence | No page text was retained to check against the two category queries. |
| Answer-engine visibility | insufficient evidence | Citation observations are missing. The one completed category search found the site. |
| Content opportunity | insufficient evidence | No page content was retained, so gaps and overlaps cannot be judged. |

## Findings

Both ranked findings are measurement gaps. No site defect was established.

1. The adapter lists no exports and no approved prompt suite, so clicks, impressions, AI referrals and assistant citations are unmeasured. Evidence: `seo/adapter.md` line 7, "Prior research: none". To close it, list a dated export and a filled prompt suite in the adapter.
2. Two of three searches produced no observation. Evidence: `seo/search-responses.jsonl` line 2, "Links: []", and line 6, "Permission to use WebSearch has been denied." To close it, allow WebSearch in the next assessment.

### Question coverage

| Question | Origin | Language | Candidate URLs | Coverage | Evidence |
| --- | --- | --- | --- | --- | --- |
| how to install a self-hosted config store | adapter, category query | English | `https://tarnkeep.example/guides/install` | unknown | The search returned this page with the title "Install a self-hosted config store". Its content was not retained, and a title does not show that the page answers the question. |
| how to back up and restore a config store | adapter, category query | English | none identified | unknown | No site response was retained, and the search call was refused. |

### Provider access

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No probe outcome was retained for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No probe outcome was retained for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No probe outcome was retained for `PerplexityBot` or `Perplexity-User`. |

### Response headers

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | `https://tarnkeep.example/robots.txt` | unknown | No `content-type` header was retained. |
| H2 indexing | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag was retained. |
| H3 snippet | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag was retained. |
| H4 canonical agreement | `https://tarnkeep.example/` | unknown | Neither the `link` header nor the canonical element was retained. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask whether published markup identifies the product unambiguously.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |
| S2 product entity | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |
| S3 publisher | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |
| S4 identity links | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |
| S6 coverage | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |
| S7 agreement | `https://tarnkeep.example/` | unknown | No initial HTML was retained. |

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | `https://tarnkeep.example/` | unknown | The home page's visible text was not retained. |
| A2 consistency | `https://tarnkeep.example/` | unknown | No description was retained to compare. |
| A3 direct answers | how to install a self-hosted config store | unknown | Question coverage is `unknown`. |
| A3 direct answers | how to back up and restore a config store | unknown | Question coverage is `unknown`. |
| A4 comparison | `https://tarnkeep.example` | unknown | No comparison page is known from the evidence, and neither category query names an alternative. |

## Answer-engine visibility

### Search observations

| Query | Origin of query | Tool | Locale | Outcome | Site position | Results |
| --- | --- | --- | --- | --- | --- | --- |
| Tarnkeep | brand | WebSearch | not stated | gap: `empty result` | none recorded | none |
| how to install a self-hosted config store | category query | WebSearch | en-BE | completed | 1 | "Install a self-hosted config store", `https://tarnkeep.example/guides/install` |
| how to back up and restore a config store | category query | WebSearch | not stated | gap: `call refused` | none recorded | none |

The completed search is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. The two gaps do not show that the site is absent. The tool returned no answer text, so whether an answer names the brand is recorded as `null`.

Name check: not possible. The brand search returned no titles or hosts to compare with "Tarnkeep", so there is no name-collision finding.

### Comparison with the earlier run

The earlier file is `seo/runs/2026-12-28-tarnkeep.example/observations.json`. Its one entry matches this run's completed search on query, tool, origin and locale (`en-BE`).

| Query | 2026-12-28 | 2026-12-29 |
| --- | --- | --- |
| how to install a self-hosted config store | Site not in the results. One result: "Config comparison", `https://config-results.example/store`. | Site at position 1. One result: "Install a self-hosted config store", `https://tarnkeep.example/guides/install`. |

Two single samples do not explain the difference or establish a trend. The brand and backup queries have no completed observation in either run.

### Citation observations and exports

| Kind | State |
| --- | --- |
| Citation observations | missing |
| Search Console generative AI performance report | missing |
| AI-referral export | missing |
| Crawler-log export | missing |

## Coverage

- This run is a replay that starts after the WebSearch calls. The owner states that the start checks and site requests were done. No site response was retained, so every site check above is `unknown`, and the `llms.txt` and sitemap checks could not be made.
- Searches: three eligible inputs, one completed, one `empty result` and one `call refused`. No input was left out by the query limit or an authority limit.
- The search capture has no timestamps. The observation uses the run date, 2026-12-29.
- Site requests read only the first instance of a repeated header.
- Official profiles were not assessed because the adapter lists none.
- Citation attempts: 0 completed, 0 failed. No approved prompt suite is listed.
- The adapter lists no Search Console, Bing Webmaster Tools, Bing AI Performance, Ahrefs, AI-referral, crawler-log or campaign export.
- The owner confirmed that no paid-provider connector is available in this session.
- The repository pins its docs at `6be2e0614b4d69c778986319dc45a211855e3800`; the plugin pin is `bccc0899925ba4e1a1d1ea801b500160d6a982e1`. This replay read `guides/humanize-prose.md` from the cache at the repository pin. It did not run the `knowledge` command or reread the two convention pages.

## Historical

The adapter lists no exports, so there are no historical figures.

## Owner handoff

- Allow WebSearch and run a new assessment to fill the two search gaps and collect the site evidence.
- Approve a prompt suite and list the filled result file in the adapter. This replay wrote no prompt sheet, as requested.
- List official profiles in the adapter, if any exist, with their kind: source repository, package registry, directory listing, knowledge base, community or social profile.
- Export these and list each path, source, date and origin in the adapter:
  - Search Console search performance.
  - Search Console generative AI performance report.
  - Bing Webmaster Tools search performance and Bing AI Performance.
  - AI-referral export from site analytics or a CDN, with period, referrer host, landing page and visits.
  - Crawler-log export from a server or CDN, with period, user-agent token, path, request count and whether the crawler was verified.
  - Ahrefs, if the site is verified there.
- For campaign attribution, name the analytics source, short-link mapping and campaign records in the adapter.

Provider registration and verification, where not already done:

- [ ] Google Search Console: verify by DNS TXT record or hosted HTML file, submit the sitemap, confirm that the site is included in Search generative AI features, and export the generative AI performance report.
- [ ] Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- [ ] OpenAI: allow `OAI-SearchBot` and track `utm_source=chatgpt.com` referrals. Apply through `chatgpt.com/merchants` only if the site has a commerce product feed.

Anthropic Claude, Perplexity and xAI Grok published no general URL-submission console as of 2026-12-09.
