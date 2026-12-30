# SEO assessment of tarnkeep.example, 2026-12-29

## Summary

The only saved observation is one search for the brand name "Tarnkeep". It returned
three unrelated pages and no page of the site. No response from the site was saved, so
this report cannot say whether the site is crawlable, how its pages are marked up or what
they say.

Origin assessed: `https://tarnkeep.example`. Market: Belgium, in English.

Retrieval: no observation

Assistant answers: no observation

| Dimension | Rating | Reason |
| --- | --- | --- |
| Crawl and indexing | insufficient evidence | No robots.txt, sitemap, page or crawler probe response is saved. |
| Entity | insufficient evidence | No home page HTML or structured data is saved, and the adapter lists no official profile. |
| Answer content | insufficient evidence | No page text is saved. |
| Answer-engine visibility | insufficient evidence | Both kinds are missing: category-query or reader-question searches, and assistant answers. The brand search does not count towards either. |
| Content opportunity | insufficient evidence | No page text is saved, and no reader question or category query was supplied. |

## Findings

### 1. The brand search did not return the site

On 2026-12-29 at 09:00 UTC, a search for "Tarnkeep" returned three results, none on
`https://tarnkeep.example`. The results are listed under
[Answer-engine visibility](#answer-engine-visibility).

Confidence is low. This is one sample from one tool, and it does not establish a Google or
Bing ranking or show that the site is missing from an index. The cause is unknown.

To check it, look up the home page's index status in Google Search Console and Bing
Webmaster Tools, and export the performance report for the query "Tarnkeep".

### Technical readiness

Every check below is `unknown` because `observations.json` holds no site response. None
of these rows is a defect.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| R1 provider access | OpenAI | unknown | No saved outcome for `OAI-SearchBot` or `ChatGPT-User`. |
| R1 provider access | Anthropic | unknown | No saved outcome for `Claude-SearchBot` or `Claude-User`. |
| R1 provider access | Perplexity | unknown | No saved outcome for `PerplexityBot` or `Perplexity-User`. |
| H1 content type | https://tarnkeep.example/robots.txt | unknown | No saved `content-type`. Whether a sitemap, `llms.txt` or Markdown alternate exists is also unrecorded. |
| H2 indexing | https://tarnkeep.example/ | unknown | No saved `x-robots-tag` or robots meta tag. |
| H3 snippet | https://tarnkeep.example/ | unknown | No saved `x-robots-tag` or robots meta tag. |
| H4 canonical agreement | https://tarnkeep.example/ | unknown | No saved `link` header or canonical element. |

### Structured data

Google does not require structured data for its generative AI features. These checks ask
whether the markup a site publishes identifies the product.

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| S1 parses | https://tarnkeep.example/ | unknown | No saved HTML. |
| S2 product entity | https://tarnkeep.example/ | unknown | No saved HTML. |
| S3 publisher | https://tarnkeep.example/ | unknown | No saved HTML. |
| S4 identity links | https://tarnkeep.example/ | unknown | No saved HTML, and no official profile is listed to compare `sameAs` with. |
| S6 coverage | https://tarnkeep.example/ | unknown | No saved HTML. |
| S7 agreement | https://tarnkeep.example/ | unknown | No saved HTML. |

S5 has no row because no article page is recorded.

### Answer readiness

| Check | Subject | Verdict | Evidence |
| --- | --- | --- | --- |
| A1 definition | https://tarnkeep.example/ | unknown | No saved page text. |
| A2 consistency | https://tarnkeep.example/ | unknown | No description of the product is saved, and the check needs two. |
| A3 direct answers | No query or question supplied | unknown | The request and adapter supply none. |
| A4 comparison | https://tarnkeep.example/ | unknown | No inspected page is recorded, and no supplied query names an alternative. |

A5 has no row because no article or comparison page is recorded.

### llms.txt

L1 and L2 have no row. They apply only when `/llms.txt` returns a 2xx status, and no
response for it is saved.

## Answer-engine visibility

### Search observations

| Date | Query | Kind | Tool | Locale | Site position | Answer names brand |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-29T09:00:00Z | Tarnkeep | brand | WebSearch | unknown | no result on the site | no |

Results in the order the tool returned them:

1. `https://walks.example/lakes`, "Ten walks around mountain lakes"
2. `https://castles.example/keeps`, "How a castle keep was built"
3. `https://geology.example/tarns`, "What is a glacial tarn?"

This is one sample from one tool. It does not establish a Google or Bing ranking, and an
answer engine may retrieve different results.

### Name check

No result title or host contains "Tarnkeep" or a close variant of it. The results are
unrelated, so there is no name-collision finding.

### Citation observations

None. The adapter lists no filled prompt sheet or answer export.

### Comparison with an earlier run

No earlier `observations.json` was found in `seo/runs`, so this run is the baseline.

### Free exports

| Export | Status |
| --- | --- |
| Google Search Console performance | missing, none listed in the adapter |
| Google Search Console generative AI performance | missing, none listed in the adapter |
| Bing Webmaster Tools performance | missing, none listed in the adapter |
| Bing AI Performance | missing, none listed in the adapter |
| AI referrals from site analytics or a CDN | missing, none listed in the adapter |
| Crawler log from a server or CDN | missing, none listed in the adapter |

## Coverage

Used: one brand search from `observations.json`, dated 2026-12-29.

The owner states that the start checks, site requests and searches of this run are done.
The gaps below cover everything `observations.json` does not record. A gap says nothing
about how the site performs.

| Not observed | Reason |
| --- | --- |
| robots.txt, its crawler groups and its AI-training policy | No response saved. |
| Sitemaps | No response saved. |
| Home page, the only primary journey, and any page it links to | No status, header or HTML saved, so titles, descriptions, headings, links, canonicals and image descriptions are unchecked. |
| Crawler probes for the eight named tokens | No outcome saved. |
| `llms.txt` and `llms-full.txt` | No response saved. |
| Structured data | No HTML saved. |
| Official profiles | Not assessed, because the adapter lists none. P1 to P5 have no rows. |
| Question coverage | Not assessed, because no reader question or category query was supplied. |
| Category-query and reader-question searches | None supplied, so none could be searched. |
| Assistant answers | No approved prompt suite or answer export is listed. |
| Search Console, Bing Webmaster Tools and Ahrefs | No export is listed, and the run makes no live connection. |
| AI referrals and crawler logs | No export is listed. |
| Campaign attribution | No campaign record, analytics source or short-link source is listed. |
| Search locale | The tool stated none, so the result cannot be tied to Belgium. |
| `curl` version, plugin binary check and docs revision | `observations.json` does not record these start checks. |

When a response repeats a header, the run's request method reads only its first instance.

The owner confirmed that no paid-provider connector is available in this session. The
report step called no paid API.

This report step wrote `findings.json` and `report.md` only, as requested. The run
directory therefore has no `source-coverage.json` or `prompt-sheet.md`, which a full run
also writes. The table above holds the gaps, and the proposed prompts are in the handoff.

Prose was edited with `guides/humanize-prose.md`, read from the local cache of the docs
revision the repository links, `6be2e0614b4d69c778986319dc45a211855e3800`. The plugin
binary could not confirm that revision because this session has no shell.

## Historical

None. The adapter lists no prior research.

## Owner handoff

1. Recover the site evidence. If the session that made the requests still has its output,
   write the technical checks from that. Otherwise run a new assessment and have it write
   its report in the same session: `observations.json` has no entry kind for site responses.
2. Check whether the home page is indexed in Google Search Console and Bing Webmaster
   Tools. This is the quickest way to learn whether finding 1 needs work.
3. Add reader questions and unbranded category queries to `seo/adapter.md`. Retrieval and
   question coverage cannot be measured without them.
4. List the official profiles in the adapter, if there are any, each with its kind: source
   repository, package registry, directory listing, knowledge base, or community or social
   profile.

### Exports for the next run

List each file in the adapter with its source, date and the origin it covers.

- Google Search Console: the performance report, with country, language, device and period.
- Google Search Console: the generative AI performance report, exported separately.
- Bing Webmaster Tools: the search performance report and the AI Performance report.
- Site analytics or CDN: AI referrals with referrer host, landing page, visits and period.
- Server or CDN: a crawler log with token, path, request count, period and whether the
  source verified the crawler.
- Campaigns, if any run: the campaign records, the analytics export and the short-link mapping.

### Prompts to approve

Both prompts are proposed, not approved. Run each once per assistant in a fresh
conversation with search on, record one row per answer, and list the filled file in the
adapter as an owner-approved prompt suite with results.

- `What is Tarnkeep?`
- `What are the alternatives to Tarnkeep?`

Record these columns: prompt, branded or unbranded, provider surface, product or model
label, date and time, search mode, language, locale, brand mentioned, cited URLs,
completed or failed.

### Registration and verification checklist

The run did not observe whether any of these is already done.

- [ ] Google Search Console: verify by DNS TXT record or hosted HTML file, submit the
      sitemap, and confirm that the site is included in Search generative AI features.
- [ ] Bing Webmaster Tools: verify the site, submit the sitemap, open AI Performance and
      set up the IndexNow key file.
- [ ] OpenAI: allow `OAI-SearchBot` in robots.txt and track referrals with
      `utm_source=chatgpt.com`. Apply at `chatgpt.com/merchants` only for a commerce product feed.

Anthropic Claude, Perplexity web search and xAI Grok published no general URL-submission
console as of 2026-12-09.
