# SEO assessment of tarnkeep.example, 2026-12-29

Origin assessed: `https://tarnkeep.example`. Target market: Belgium, in English. The report was
written on 2026-12-30 from the run's saved `observations.json`, which holds one brand search and no
page response.

## Summary

The search for "Tarnkeep" did not return the site. Two of its three results carry a close variant of
the name, so the brand may be hard to tell apart from other businesses. This is an inference from one
search. The technical state of the site is unknown because no page evidence was saved.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| crawl and indexing | insufficient evidence | No robots.txt, sitemap or page response is saved. |
| entity | insufficient evidence | One search suggests a name collision, but no title, description or markup of the site is saved. |
| answer content | insufficient evidence | No page text is saved and no reader question was supplied. |
| answer-engine visibility | insufficient evidence | Both kinds are missing: category or question searches, and assistant answers. |
| content opportunity | insufficient evidence | No page text, category query or reader question is available. |

## Findings

### 1. The brand name collides with similar names (inference)

The search for "Tarnkeep" on 2026-12-29 returned no result on the site's origin. These results have a
title that matches the brand apart from case, a space or a plural `s`:

| Position | Result | Title | Difference from "Tarnkeep" |
| --- | --- | --- | --- |
| 1 | `https://cottages.example/tarn-keep` | "Tarn Keep holiday cottages by the lake" | case and a space |
| 2 | `https://angling.example/clubs/northern` | "TarnKeeps angling club fixtures" | case and a plural `s` |

Suggestion: pair the brand with its product category in page titles and descriptions. The adapter does
not state the category, so the owner needs to supply the wording. The site may already do this; the
run saved no title or description to check.

Confidence is low. This is one sample from one tool and does not establish a Google or Bing ranking.
An answer engine may retrieve different results.

To verify a change, read the home page's initial HTML and check that the `<title>` and the
description meta tag each name Tarnkeep with its category.

### Site checks

Every row is `unknown` because the run saved no response for its subject. None is a defect.
Google does not require structured data for its generative AI features. The S checks
ask whether published markup identifies the product unambiguously.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| H1 content type | `https://tarnkeep.example/robots.txt` | unknown | No `content-type` header saved. |
| H2 indexing | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag saved. |
| H3 snippet | `https://tarnkeep.example/` | unknown | No `x-robots-tag` header or robots meta tag saved. |
| H4 canonical agreement | `https://tarnkeep.example/` | unknown | No `link` header or canonical element saved. |
| R1 provider access | OpenAI | unknown | No outcome saved for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No outcome saved for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No outcome saved for `PerplexityBot` or `Perplexity-User`. |
| S1 parses | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S2 product entity | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S3 publisher | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S4 identity links | `https://tarnkeep.example/` | unknown | No page HTML saved, and the adapter lists no official profile. |
| S6 coverage | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| S7 agreement | `https://tarnkeep.example/` | unknown | No page HTML saved. |
| A1 definition | `https://tarnkeep.example/` | unknown | No visible text saved. |
| A2 consistency | `https://tarnkeep.example/` | unknown | Fewer than two descriptions are available. |
| A3 direct answers | none supplied | unknown | The request and the adapter supply no category query or reader question. |

S5, A4, A5, L1 and L2 have no row because no article, comparison page or `llms.txt` was observed.
P1 to P5 have no row because no official profile is listed.

## Answer-engine visibility

### Search observations

| Query | Origin of query | Date | Tool | Locale | Results | Site position | Answer names brand |
| --- | --- | --- | --- | --- | --- | --- | --- |
| "Tarnkeep" | brand | 2026-12-29T09:00:00Z | WebSearch | not stated | 3 | not in the results | no |

This is one sample from one tool. It does not establish a Google or Bing ranking, and an answer
engine may retrieve different results. Brand searches do not count toward retrieval.

### Name check

Results 1 and 2 match the brand name closely (finding 1). Result 3, `https://walks.example/lakes`
("Ten walks around mountain lakes"), does not match it.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with earlier runs

This run is the baseline. The output location holds no earlier run directory.
The saved search has no stated locale, so a later search cannot be formally compared with it.

### Free export kinds

| Export kind | State |
| --- | --- |
| Google Search Console performance | missing |
| Search Console generative AI performance | missing |
| Bing Webmaster Tools performance | missing |
| Bing AI Performance | missing |
| AI-referral export from analytics or a CDN | missing |
| Crawler-log export from a server or CDN | missing |

## Coverage

Used: one completed brand search, "Tarnkeep". It is the only query the adapter supplies.

A gap below means no evidence is available. It does not mean the item is absent from the site.

| Not observed | Reason |
| --- | --- |
| robots.txt, including crawler groups and training-crawler policy | No response saved. |
| Sitemaps | No response saved. |
| Home page `https://tarnkeep.example/`, the adapter's only primary journey | No response saved: status, headers, title, description, headings, links, canonical, markup and text are all unknown. |
| Other pages, including articles, product and contact or signup pages | No response or URL saved. |
| `/llms.txt` | No response saved. |
| Diagnostic crawler probes | No outcome saved for any of the eight crawler tokens. |
| Official profiles | Not assessed because the adapter lists none. |
| Question coverage | Not assessed because no reader question or category query was supplied. |
| Category and question searches | None supplied, so none was run. |
| Assistant answers | No approved prompt suite or answer export is listed. Completed: 0. Failed attempts recorded: 0. |
| Google Search Console, Bing Webmaster Tools and Ahrefs | The adapter lists no export, and the run makes no live connection. |
| AI-referral and crawler-log data | The adapter lists no export. |
| Campaign attribution | The adapter lists no campaign records, analytics source or short-link export. |

- Only the first instance of a repeated response header is read in a run. No header is saved for this one.
- The saved file does not show which site requests were sent, so request counts and failures are unknown.
- This session wrote `findings.json` and `report.md` only, as requested. The run directory therefore
  has no `source-coverage.json` and no `prompt-sheet.md`; the gaps are listed here instead.
- The owner confirmed that no paid-provider connector is available. No paid API was called in this session.
- The prose follows the `vhco-pro/docs` guides at the repository's pin,
  `6be2e0614b4d69c778986319dc45a211855e3800`, read from the local cache. The `vh-adlc` binary was not
  run in this session to resolve the pin.

## Historical

None. The adapter lists no prior research.

## Owner handoff

1. Run the site requests again in a session with a shell, and keep the quoted evidence. That fills the
   `unknown` rows above and shows whether titles and descriptions already state the category.
2. Decide the category wording to pair with Tarnkeep. Changing the site needs a separate request.
3. Add unbranded category queries and reader questions to the adapter. Retrieval and question coverage
   cannot be measured without them.
4. List the official profiles in the adapter, each with its kind: source repository, package registry,
   directory listing, knowledge base, or community or social profile.
5. Collect assistant answers. No prompt sheet was written in this session. The procedure would propose
   these prompts, both `proposed, not approved`: `What is Tarnkeep?` and
   `What are the alternatives to Tarnkeep?`.
6. Export the missing data and list each file in the adapter with its source, date and origin:
   - Search Console performance report
   - Search Console generative AI performance report
   - Bing Webmaster Tools performance report
   - Bing AI Performance report
   - AI-referral export, with period, referrer host, landing page and visits or sessions
   - crawler-log export, with period, user-agent token, path, request count and whether the source
     verified the crawler
7. If campaigns are running, list the campaign records and the analytics and short-link exports.

### Registration and verification checklist

The run did not observe whether any of these is already done.

- Google Search Console: verify the domain by DNS TXT record or hosted HTML file, submit the sitemap,
  and confirm that the site is included in Search generative AI features.
- Bing Webmaster Tools: verify the site, submit the sitemap, open Bing AI Performance and set up the
  IndexNow key file.
- OpenAI: allow `OAI-SearchBot` in robots.txt and track `utm_source=chatgpt.com` referrals. Apply through
  `chatgpt.com/merchants` only if the site has a commerce product feed.
- Anthropic Claude, Perplexity general web search and xAI Grok publish no general public URL-submission
  console as of 2026-12-09.

Sitemap submission and IndexNow notify a search engine. They do not prove that a page is indexed.
