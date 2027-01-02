# SEO assessment: tarnkeep.example, 2026-12-29

## Summary

Origin assessed: `https://tarnkeep.example`. This report replays captured search calls. No site responses were retained, so it gives no verdict on the site's pages.

The site was the only result for "how to install a self-hosted config store". On 2026-12-28 the same query returned one result, on another host. The brand search came back empty and the backup query was refused, so neither has an observation.

- Retrieval: 1 of 1 completed category-query searches. The refused query is not in the count.
- Assistant answers: no observation.

| Dimension | Rating | Reason |
| --- | --- | --- |
| crawl and indexing | insufficient evidence | No robots.txt, sitemap, header or page response was retained. |
| entity | insufficient evidence | No home page response was retained and no official profile is listed. |
| answer content | insufficient evidence | No page text was retained. |
| answer-engine visibility | insufficient evidence | Citation observations are missing. The one completed search found the site. |
| content opportunity | insufficient evidence | No page text was retained to compare with the two category queries. |

## Findings

All three findings are measurement gaps. None is an observed site defect.

1. The adapter lists no first-party export, so clicks, impressions, AI referrals and crawler requests are unmeasured.
2. There are no completed citation observations, so brand mentions in assistant answers are unknown.
3. Two of three searches did not complete: `Tarnkeep` (empty result) and `how to back up and restore a config store` (call refused).

### Question coverage

| Question | Origin | Language | Candidate URLs | Coverage | Evidence |
| --- | --- | --- | --- | --- | --- |
| how to install a self-hosted config store | adapter, category query | English | `https://tarnkeep.example/guides/install` (from the search result; no response retained) | unknown | No page response was retained. The result title "Install a self-hosted config store" does not show what the page says. |
| how to back up and restore a config store | adapter, category query | English | none identified | unknown | No page response was retained and the search was refused. |

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A3 direct answers | how to install a self-hosted config store | unknown | Question coverage is unknown; no page text was retained. |
| A3 direct answers | how to back up and restore a config store | unknown | Question coverage is unknown; no page text was retained. |

The other site checks (H1 to H4, R1, S1 to S7, L1, L2, A1, A2, A4 and A5) have no rows because the responses they judge were not retained. P1 to P5 have none because the adapter lists no profile.

## Answer-engine visibility

### Search observations

| Query | Query origin | Tool | Locale | Outcome | Site position |
| --- | --- | --- | --- | --- | --- |
| Tarnkeep | brand | WebSearch | not stated | gap: empty result | no observation |
| how to install a self-hosted config store | category query | WebSearch | en-BE | completed, one result: "Install a self-hosted config store", `https://tarnkeep.example/guides/install` | 1 |
| how to back up and restore a config store | category query | WebSearch | not stated | gap: call refused | no observation |

The completed search is one sample from one tool. It does not establish a Google or Bing ranking, and an answer engine may retrieve different results. The tool returned links without answer text, so whether an answer names the brand is unknown.

The two gaps do not establish that the site is absent from search.

### Name check

The brand search returned no results to compare with the name, so there is no name-collision finding.

### Citation observations

None. The adapter lists no filled prompt sheet or approved prompt suite.

### Comparison with the earlier run

The earlier file is `seo/runs/2026-12-28-tarnkeep.example/observations.json`. It covers the same origin.

| Query | Tool and locale | 2026-12-28 | 2026-12-29 |
| --- | --- | --- | --- |
| how to install a self-hosted config store | WebSearch, en-BE | One result: "Config comparison" on `config-results.example`. The site did not appear. | One result: "Install a self-hosted config store" on `tarnkeep.example`. The site was at position 1. |

These are two single samples, and they do not show why the result differs.

Every completed observation in both files is in this pair, so there are no unmatched entries. `Tarnkeep` and `how to back up and restore a config store` have no observation in either file and cannot be compared.

### Free exports

- Search Console performance: missing.
- Search Console generative AI performance: missing.
- Bing Webmaster Tools performance: missing.
- Bing AI Performance: missing.
- Ahrefs: missing.
- AI referrals: missing.
- Crawler logs: missing.

## Coverage

- Searches: three inputs, one completed observation and two gaps. `seo/search-responses.jsonl` has no timestamps, so observations use the date of the run directory.
- Site: the owner states that the site requests were made and no responses were retained. Request times and status codes are unavailable.
- Headers: the site request procedure reads only the first instance of a repeated header.
- Official profiles: not assessed because the adapter lists none.
- Citation attempts: none supplied, completed or failed.
- Campaign attribution: the adapter lists no campaign records, analytics source or short-link mapping.
- Paid providers: none called. The owner confirmed that no paid-provider connector is available in the session.
- Start checks: the owner states that they are done. Their output was not supplied, so this report does not confirm the curl version or the `knowledge` result.
- Conventions: the repository pins docs revision `6be2e0614b4d69c778986319dc45a211855e3800`. The prose guide was read from the local cache at that revision, without the `knowledge` command.

## Historical

None. The adapter lists no exports.

## Owner handoff

1. Run a normal assessment that keeps its page evidence. The site checks and question coverage stay unknown until then.
2. Allow WebSearch for that run so the backup query can complete. The brand query will also be sent again.
3. Export these reports and list each path, source, date and origin under prior research in the adapter:
   - Search Console performance report
   - Search Console generative AI performance report
   - Bing Webmaster Tools performance and Bing AI Performance reports
   - Ahrefs report for the verified site, if you use its free access
   - AI-referral export from site analytics or the CDN, with period, referrer host, landing page and visits
   - Crawler-log export from the server or CDN, with period, user-agent token, path, request count and whether the crawler was verified
4. Approve a prompt suite for assistant answers. No prompt sheet was created in this replay, as you asked. A normal run would propose one because the adapter supplies a brand name and no approved suite.
5. List the official profiles you control in the adapter, each with its kind: source repository, package registry, directory listing, knowledge base, or community or social profile.
6. If you run campaigns, list their records, analytics source and short-link mapping in the adapter.

### Provider registration checklist

Registration status was not checked.

- Google Search Console: verify by DNS TXT record or hosted HTML file, submit the sitemap, confirm that the site is included in Search generative AI features, and export the generative AI performance report for the next run.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the IndexNow key file.
- OpenAI: allow `OAI-SearchBot` and track `utm_source=chatgpt.com` referrals. Apply through `chatgpt.com/merchants` only for commerce product feeds.
- Anthropic Claude, Perplexity general web search and xAI Grok published no general public URL-submission console as of 2026-12-09.
