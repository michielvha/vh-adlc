# Website SEO assessment from free sources

Assess whether a website is discoverable, useful for its search audience and
measurable. Keep technical search readiness, measured visibility and content
opportunities apart. None of them proves business viability or future traffic on
its own.

This release calls no paid API. A run reads the site's own origins with `curl`
after their robots.txt, reads the exports the adapter lists as dated history, and
records each source it cannot use as a coverage gap. These rules are
instructions, not enforcement: the host's own permission settings are the
boundary, as for every other vh-adlc operation.

## Terminology

| Term | Meaning |
| --- | --- |
| SEO adapter | The adopter's Markdown file, named in its repository instructions, with the keys under [Adapter](#adapter). |
| Site origin | The official origin or an origin the adapter lists as owned; scheme, host and port all match. |
| Coverage gap | A source the run could not use, recorded with the reason and no value, never a zero. |
| Historical export | An export the adapter lists, reported with its date and never as a current measurement. |
| Run directory | The one new directory a run writes, and the only place it writes assessment output; vh-adlc's own binary and page caches are separate. |

## Adapter

Read the SEO adapter that the adopter's repository instructions name. Its keys
are prose:

- official origin;
- other owned origins;
- target countries and languages;
- primary journeys;
- prior research, as export paths, each with its source, date and the origin it covers or `all`;
- the output location;
- authority limits, which only narrow what the run may do.

Owned origins, prior research and the output location are never guessed. A
request naming site origins assesses only those, with the exports that cover them
or `all`, and the adapter's markets and journeys; a request naming none assesses
all of them; a request naming a site that is not a site origin stops the run. The
report names the origins it assessed.

If the output location is missing, not writable or not ignored by Git
(`git check-ignore`), the run stops before any site request and says so. Never
edit the adapter.

## Before any request

Before reading exports or making any site request, the run needs the owner's
confirmation, in the request or when asked, that every paid-provider connector,
the providers under [Paid providers](#paid-providers) being examples, is disabled
in `/mcp` or denied by a `deny` permission rule for its `mcp__<server>` tools.
While `/mcp` is still loading or unavailable, the owner does not confirm. Without
that confirmation, or if the session sees a paid-provider tool, the run stops.

## Site requests

Site requests go only to site origins, as GET with
`curl -q -g -s --max-time 20 -A 'vh-adlc-seo' -H 'Accept-Encoding: identity' -w '\n%{http_code}\n' <url>`,
never in a pipeline: the body and then the final status code are printed, and no
header reaches the session. Response headers, `X-Robots-Tag` included, are not
checked, and the report's Coverage says so. A non-zero exit is a transfer
failure, named by its exit code. A 2xx body that is not readable text is a
coverage gap for that URL. If the printed output is cut short or lacks the final
status line, that URL is a coverage gap, and for robots.txt so is its origin. The
run saves no response body or header.

A redirect is recorded by its status, and its target is not requested. A URL
with user information, a query string, or a `.` or `..` path segment is never
requested. Robots rules are matched against the path sent, with RFC 9309's
comparison rules; the once-only rule compares paths as sent.

`GET /robots.txt` is the first request to each origin, made once, and obeyed as
RFC 9309 says; a 404 or 410 means no rules. Any other 4xx counts as unreachable,
unlike RFC 9309, because a proxy's 403 or 407 looks the same as the site's. A
redirected robots.txt is not followed, unlike RFC 9309's advice, and a 2xx one
that is not readable text is unreachable. If robots.txt is unreachable (any other
4xx, a 5xx, a transfer failure, a redirect or unreadable), nothing else on that
origin is requested and the origin is a coverage gap.

A URL is requested at most once. Pages come from the adapter's primary journeys
on the site origins first, then the home page's links, then from the sitemaps
robots.txt lists, or `/sitemap.xml` when it lists none; a sitemap that fails is a
coverage gap. Requests stop when the list runs out or the origin reaches 50,
robots.txt and sitemaps included, and go one at a time per origin.

## Exports

Only exports the adapter lists are opened, Semrush exports included. Each figure
from one is reported under `## Historical` only, with its source, export path, the
origin it covers or `all`, row, metric and ISO date (`YYYY-MM-DD`), and the
export's `source-coverage.json` entry has `status` `historical`, its path and its
date.

## Paid providers

The paid providers and their API hosts are Semrush (`api.semrush.com`,
`mcp.semrush.com`), Ahrefs (`api.ahrefs.com`), Moz (`lsapi.seomoz.com`,
`api.moz.com`), DataForSEO (`api.dataforseo.com`), SerpApi (`serpapi.com`),
Similarweb (`api.similarweb.com`), SE Ranking (`api.seranking.com`) and Majestic
(`api.majestic.com`). None is called, and nor is any other paid API. The run makes
no live first-party connection either. Search Console, Bing Webmaster Tools and
Ahrefs without a listed export are coverage gaps.

When the request, the adapter or a page mentions Semrush, source coverage has one
entry with `source` `Semrush`, `status` `gap` and `outcome`
`Semrush is not called in this release`, beside any historical entry for a listed
Semrush export.

## Evaluate and prioritize

### Technical readiness

Follow the main public journeys, including the homepage, primary product or task
pages, articles and the contact, signup or install path. In the bodies read, check
status codes, redirects, robots.txt, sitemap XML, canonicals, robots meta tags,
titles, descriptions, headings, links and image descriptions. Check whether a
crawler receives meaningful content and whether a visitor can understand the
offering and take its intended next step. A 200 response alone proves little.
Keep canonical-host migration and deployment findings separate from repository
source: merged, built, deployed, crawlable and indexed are distinct states. A
draft visible in a private preview is not a live page. Report noindex as an
observed policy, considering the owner's launch intent.

### Measured visibility

Measured visibility comes only from historical exports, such as a Search Console
or Bing Webmaster Tools performance export or a provider export the adapter
lists. Keep each engine's figures separate, and treat third-party figures as
provider estimates, not visit counts. Keep country, language, engine, device and
time windows explicit. Compare like periods and properties. A country is not a
language and a continent is not one regional database. Match paid keyword
estimates to their provider and methodology; first-party clicks and estimated
third-party traffic remain separate. A small sample or absent baseline warrants a
limited conclusion.

### Content opportunity

Review search intent, useful original answers, internal linking, topic overlap,
headings and metadata. An image or code block count is not content quality. Do
not infer performance from AI writing style or invent volume, difficulty,
conversions, competitor results or an exclusive market position. Use the
adopter's article workflow for later edits.

### Ranking

Rank the findings: crawl and indexing blockers and measurement gaps first, then
useful content and user-path improvements the evidence supports. Separate
observed defects from hypotheses and optional opportunities. Describe viability as
ready, needs work or insufficient evidence per dimension, with reasons; avoid an
invented aggregate score or traffic forecast. Do not perform the fixes during an
assessment.

## Run output

The run directory is `<output location>/<YYYY-MM-DD>-<host>`, created with
`mkdir -m 700` without `-p`, adding `-2`, `-3` and so on when the name exists. It
holds `report.md` (`## Summary`, `## Findings`, `## Coverage`, `## Historical`,
`## Owner handoff`), `findings.json` (ranked; each with `rank`, `urls`, `impact`,
`confidence`, `observation`, `validation`, `evidence`), and `source-coverage.json`
(each with `source`, `status` of `used`, `historical` or `gap`, `date` and
`outcome`).

A finding's `evidence` names, for each page it rests on, the URL, the request time
and the status code curl printed, and quotes the element or directive the finding
rests on, such as `<meta name="robots" content="noindex">`, or says what was
absent, such as no `<title>`, or that the status code is the finding; for an
export it names the path and row; the `source-coverage.json` entry for an export
names its path.

If a write fails after the directory exists, the run reports what it saved and
where. A run never changes an earlier run directory.

## Primary references

- [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html): robots.txt groups, matching, status codes and redirects.
- [Google Search Console](https://support.google.com/webmasters/answer/9128668): verification and first-party search tooling.
- [Bing Search performance](https://www.bing.com/webmasters/help/search-performance-c680da36): engine-specific metrics and exports.
- [Ahrefs free access](https://help.ahrefs.com/en/articles/13002606-what-can-i-use-for-free-in-ahrefs): verified-site reports and allowances.
