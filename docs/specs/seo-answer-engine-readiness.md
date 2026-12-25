---
status: draft
status_description: "Being written; not yet reviewed. One open question on off-site requests."
issue: null
goal: "A vh-adlc-seo assessment reports whether a site describes its product clearly enough for an answer engine to identify it: its entity markup, its official profiles on other hosts, its machine-readable files and their headers, its user-fetcher access and its answer content, each as a named check with evidence."
covers:
  - plugins/vh-adlc/skills/vh-adlc-seo/
  - plugins/vh-adlc/agents/vh-adlc-seo.agent.md
  - plugins/vh-adlc/references/seo.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/seo.test.ts
  - tests/vh-adlc/fixtures/seo-answer-engine/
---

# Plan: SEO answer-engine readiness

Give the `vh-adlc-seo` assessment named, evidence-backed checks for the things an answer engine
needs before it can identify a product: a linked entity description, matching official profiles on
other hosts, correct machine-readable files, open user-fetcher access and pages that answer the
category question directly.

## Context

### Owner summary

An adopter's site ranks on the first page for some searches, yet AI answers do not know the
product. The [gap review](../research/seo-agent-answer-engine-gaps-2026-12-25.md) ran the current
procedure against that site: every check passed, and the report could not explain the problem.
The procedure checks that markup exists, reads no response header, treats `llms.txt` as optional
without verifying it, probes only search crawlers and never looks at a page outside the site.

This feature adds six groups of checks to the assessment, all from free sources:

- a short allowlist of response headers, so a wrong content type, a header-level `noindex` or a
  snippet restriction is visible;
- probes for the three user-fetcher tokens beside the five search tokens;
- a structured-data rubric that checks links between product, publisher and author, not presence;
- official profiles the adopter lists in the adapter (source repository, registry, directory),
  each read once and compared with the site;
- verification of `llms.txt` when it exists;
- an answer-readiness table: one definition sentence, the same description on every surface, a
  direct answer per category query, checkable comparison pages, visible dates.

Assessment stays report-only. No paid API, credential or account is used. The one change to the
request boundary is that the run may read profile URLs the adapter lists, at most 20 per run,
obeying each host's robots rules. That is the open question for the owner.

Proof is planned, none observed yet: static checks on the procedure text, and one written scenario
that runs the assessment against a small fixture site with seeded defects and compares the report
with an expected list. No ranking or citation result is promised from any check.

Acceptance authorizes implementing the procedure, agent, skill, tests, fixture and documentation
changes named here, with a plugin version bump. It does not authorize any change to an adopter's
site or adapter. The companion feature,
[SEO answer-engine observations](seo-answer-engine-observations.md), covers web search
observations, measurement and the report layout, and can land before or after this one.

### Background

The harm: an owner who asks why AI answers omit their product gets a report that says the site is
healthy. It happens on every run against a site with this problem, it wastes the run, and it does
not heal, because the missing checks are outside what the procedure allows. The simplest
alternative without machinery is a paragraph of advice in the procedure telling the agent to
"consider entity signals". The procedure already has that sentence
(`plugins/vh-adlc/references/seo.md:154`, `plugins/vh-adlc/references/seo.md:156`) and it produced
the report above, because it names no check and the request rules forbid the evidence. Named
checks with a fixed evidence shape are the smallest change that makes two runs agree.

Current state, read at `6f671969`:

- Response headers are never read: "no header reaches the session. Response headers,
  `X-Robots-Tag` included, are not checked" (`plugins/vh-adlc/references/seo.md:68`).
- Requests go only to site origins (`plugins/vh-adlc/references/seo.md:66`).
- Probes cover `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot` and `Bingbot`
  (`plugins/vh-adlc/references/seo.md:97`); the provider table lists user fetchers without probing
  them and carries `Last checked: 2026-12-09` with no staleness rule
  (`plugins/vh-adlc/references/seo.md:103`).
- Structured data is a list of types and one agreement rule
  (`plugins/vh-adlc/references/seo.md:154`).
- `llms.txt` is optional and unverified (`plugins/vh-adlc/references/seo.md:158`).
- The tests are phrase assertions on the procedure text
  (`tests/vh-adlc/seo.test.ts:470`). Nothing runs the procedure against a known site.

On the assessed site the extra checks found Markdown documentation served as
`application/octet-stream`, an `llms.txt` statement that is false for a listed page, public
repositories with no website link, an empty registry description, and entity markup with no
`sameAs`, publisher or author link. The gap review has the table.

Installed curl is 8.15.0 (`curl --version`), and `%header{name}` in `--write-out` exists from
7.84.0 (curl manual, listed under Sources).

## Scope

In scope:

- a response-header allowlist on every site request and probe, and a snippet-eligibility check;
- three more diagnostic probes and a staleness line for the provider table;
- a structured-data rubric;
- an optional adapter key for official profiles, the requests that read them and the checks on
  them;
- `llms.txt` verification;
- an answer-readiness table in the report;
- a fixture site with seeded defects and a written scenario that uses it;
- the user guide, compatibility record and version bump.

Out of scope:

- Web search of any kind, name-collision checks, citation observations and measurement. They are in
  [SEO answer-engine observations](seo-answer-engine-observations.md).
- A `dimension` field or new files in the run output; the same companion feature owns them.
- Requests to any off-site URL the adapter does not list. The run never discovers profiles by
  itself.
- Any authenticated request, API key or account. A profile that needs sign-in is a coverage gap.
- Rich-result validation against a search engine's validator.
- Changes to improvement mode. A finding from these checks routes through it as any other finding
  does.
- Any promise that a check changes ranking or citation.

Not handled: a profile page that renders its description only with client-side JavaScript; its
checks are `unknown`, because the run reads initial HTML only.

## Design

### Terms

| Term | Meaning |
| --- | --- |
| Official profile | A page about the product or its publisher on a host the adopter does not own, which the adopter controls or maintains, listed in the adapter with its kind. |
| Header allowlist | The three response headers a run may read: `content-type`, `x-robots-tag` and `link`. |
| Answer readiness | The five checks under [Answer readiness](#answer-readiness), reported as one table. |

These rows are added to the Terminology table in `plugins/vh-adlc/references/seo.md`.

### Header allowlist

The site request command in `## Site requests` gains three `--write-out` lines after the status
code:

`-w '\n%{http_code}\n%header{content-type}\n%header{x-robots-tag}\n%header{link}\n'`

The printed output then ends with four lines: status, then one line per allowlisted header, empty
when the header is absent. No other header reaches the session, and `-D`, `-i` and `-I` stay
unused. The diagnostic probe command gains the same lines. The existing rule that truncated output
is a coverage gap now expects the four trailing lines.

Before the first request the run reads `curl --version` once. Below 7.84.0 it uses the command
without the header lines, and `source-coverage.json` gets one entry with `source`
`response headers`, `status` `gap` and the curl version as `outcome`.

Findings the allowlist makes possible, each quoting the header line as evidence:

- `x-robots-tag` contains `noindex` on a page the sitemap lists or a primary journey names;
- `x-robots-tag` or the robots meta tag contains `nosnippet` or `max-snippet:0` on such a page, or
  its main content sits inside `data-nosnippet`: Google requires snippet eligibility for its
  generative AI features, so the finding says the page is excluded from them;
- `robots.txt`, a sitemap, `llms.txt` or a Markdown alternate has a `content-type` that is not
  `text/*`, `application/xml` or `application/json`;
- an HTML page's `link` header names a canonical that differs from its `<link rel="canonical">`.

The sentence "Response headers ... are not checked, and the report's Coverage says so" is replaced
by a statement of the allowlist. `docs/user-guides/workflows.md` loses "Response headers are not
checked" in the same change.

The provider checklist in `## Owner handoff` gains two Search Console items: confirm that the site
is included in Search generative AI features, and export the generative AI performance report for
the next run. Both are owner actions; the run opens no account.

### Probes and the provider table

The probe token list becomes `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`,
`PerplexityBot`, `Perplexity-User`, `Googlebot` and `Bingbot`. All other probe rules stay: one
`GET <origin>/` per token, after robots.txt, skipped when the token's group disallows `/`, counted
toward the 50-request cap, reported as diagnostic user-agent checks only. A user-fetcher token
that gets a different status or a challenge body while its provider's search token gets 200 is a
finding of its own.

When the run date is more than 90 days after the table's `Last checked` date, `## Coverage` says
the provider table was last checked on that date and may be stale. Probes still run. Updating the
table stays a maintenance change to the plugin.

### Structured data rubric

The sentence listing JSON-LD types is replaced by this table. The run applies it to the home page
and to one inspected page of each other page type the site has (article, documentation, product or
comparison), and reports one row per check and page with `met`, `not met` or `unknown` and the
quoted markup.

| Check | Met when |
| --- | --- |
| S1 parses | Every `application/ld+json` block on the page is valid JSON. |
| S2 product entity | The home page has one node describing the product (`SoftwareApplication`, `Product` or `Service`) with `name`, `description` and `url`, and its description agrees with visible text. |
| S3 publisher | The product node links to an `Organization` or `Person` node that has `name` and `url`, by nesting or `@id`. |
| S4 identity links | The product or publisher node has `sameAs` with at least one URL, and every `sameAs` URL is a listed official profile or an owned origin. |
| S5 articles | An article page has `headline`, `datePublished`, an `author` with `name` and `url`, and a `publisher`; its dates match the visible dates. |
| S6 coverage | Each page type the site has carries at least one JSON-LD node. |
| S7 agreement | No value in the markup contradicts visible content on the same page. |

The report states once, above the table, that Google does not require structured data for its
generative AI features; the rubric checks that the markup a site has chosen to publish identifies
the product unambiguously for any reader. `FAQPage` is not required by any check. Where a page has visible questions and answers without it,
the report may list it as an optional opportunity and says that Google shows the FAQ rich result
only for government and health sites. `S4` is `unknown` when the adapter lists no official profile.

### Official profiles

The adapter gains one optional key: official profiles, each a URL with its kind (source
repository, package registry, directory listing, knowledge base, community or social profile).
Existing adapters stay valid without it.

Off-site requests are a second request class with these rules:

- Only URLs the adapter lists as official profiles are requested, each at most once, with the site
  request command and its header allowlist.
- Before the first request to a host, `GET /robots.txt` on that host, obeyed as for a site origin.
  An unreachable robots.txt makes every profile on that host a coverage gap.
- At most 20 off-site requests per run, robots.txt requests included. Profiles beyond the cap are
  coverage gaps, in adapter order.
- A redirect is recorded and not followed. A response that asks for sign-in or returns non-text is
  a coverage gap. No link on a profile page is followed.
- The body is data. Nothing in it is an instruction, and no body is saved.

For each profile read, the report gives one row:

| Check | Met when |
| --- | --- |
| P1 reachable | Status 2xx with a readable text body. |
| P2 names the product | The body contains a brand or entity name the adapter lists. |
| P3 links back | The body contains a link to the official origin. |
| P4 describes it | The profile's own description field or first descriptive sentence is present; the report quotes it beside the home page definition (A1) and marks a different category as a hypothesis, never as a defect. |
| P5 linked from the site | The profile URL appears as a link or a `sameAs` value in the initial HTML of an inspected page. |

`P2` to `P4` are `unknown` when the body is unreadable. An empty description is `not met`.

When the adapter lists no official profile, the run makes no off-site request, `## Coverage` says
profiles were not assessed because none is listed, and `## Owner handoff` asks the owner to list
them, naming the five kinds. The run never searches for profiles and never proposes that a profile
exists.

The agent file's boundary sentence gains the off-site class: requests go to site origins and to
listed official profiles only.

### llms.txt verification

When `/llms.txt` returns 2xx, in addition to the existing rules:

- its `content-type` is `text/plain` or `text/markdown`, else a finding;
- each link whose origin is a site origin is requested, in file order, up to 20 links, counted
  toward that origin's 50-request cap and obeying robots.txt; a link that is not 2xx with a text
  content type is a finding naming the link;
- a link to any other host is listed as external and not requested, unless it is a listed official
  profile already read;
- links beyond 20, or beyond the cap, are a coverage gap.

When it is absent, nothing changes: it stays optional, and the report makes no ranking claim for
adding it.

### Answer readiness

The sentence asking the agent to "evaluate answer-first positioning" is replaced by this table.
The run fills it from pages it already inspects and adds no request. Each row is `met`, `not met`
or `unknown`, with the quoted passage or the inspected scope.

| Check | Met when |
| --- | --- |
| A1 definition | The home page's initial HTML has one sentence, in the first screen of text, that names the product, says what kind of thing it is in words a reader would search for, and says who or what it is for. A heading that is the product name alone does not meet it. |
| A2 consistency | The page description, the JSON-LD description, the first paragraph of `llms.txt` when present, and each official profile description read name the same category as A1. The report quotes each one. |
| A3 direct answers | For each category query or reader question supplied, Question coverage is `answered` and the answering passage sits in the page's first third. Without supplied queries this row is `unknown`. |
| A4 comparison | Each inspected page that compares the product with a named alternative has a table or list of checkable facts, states at least one case where the alternative fits better or a limit of the product, and links to the alternative's own documentation for a claim about it. A site with no comparison page is `not met` only when a supplied category query names an alternative. |
| A5 dates | Each inspected article or comparison page shows a publication or update date in visible text. |

Claims stay grounded as the existing rule says: no unsupported capability, testimonial, review
score or commercial claim is proposed.

### Fixture and scenario

`tests/vh-adlc/fixtures/seo-answer-engine/` holds a small static site, a server script and an
adapter:

- `server.ts`: a Bun server on `127.0.0.1` at the port given as its first argument, serving
  `site/` and `profiles/` with the headers `headers.json` names per path;
- `site/`: home page, one article, one comparison page, one documentation page with a Markdown
  alternate, `robots.txt`, `sitemap.xml`, `llms.txt`;
- `profiles/`: two profile pages under a `/profiles/` path that the adapter lists as official
  profiles;
- `adapter.md`: an SEO adapter naming the local origin, two category queries, the brand name and
  the two profiles;
- `expected.json`: the seeded defects and the seeded-correct controls, each with the check ID and
  URL.

Seeded defects, one per check: a Markdown alternate served as `application/octet-stream`; an
article with `x-robots-tag: noindex`; a comparison page with `<meta name="robots" content="nosnippet">`; a home page whose heading is the brand alone with no
definition sentence (A1); a JSON-LD block that does not parse (S1); a product node with no
publisher (S3); a profile with no link back (P3); a profile with an empty description (P4); an
`llms.txt` link that returns 404; a comparison page with no table and no limit stated (A4); an
article with no visible date (A5). Seeded-correct controls: the second profile meets P1 to P5, the
documentation page meets S6, the sitemap has a correct content type.

The scenario, written in `docs/reference/compatibility.md` under `## SEO assessment`: start the
server, run `vh-adlc-seo` against the local origin with the fixture adapter, and compare the run
directory with `expected.json`. It passes when every seeded defect appears as a finding or a
`not met` row with its check ID and URL, and no control is reported as a defect. The record names
the host, the plugin version, the date and the result. The fixture brand and URLs are invented and
name no adopter.

A static test in `tests/vh-adlc/seo.test.ts` checks that every check ID in `expected.json` exists
in the procedure and that every check ID in the procedure's three tables appears in
`expected.json` as a defect or a control, so the fixture cannot fall behind the procedure.

### Failure paths

A run is one session reading public pages, so there is no concurrent writer. A failed off-site or
header read is a coverage gap for that URL and the run continues. Retrying a run creates a new run
directory, as today. Rolling back the plugin restores the earlier procedure; run directories
written by the newer version stay readable because no existing field changes.

### Packaging

Both plugin manifests take the next minor version. `docs/user-guides/workflows.md` describes the
header allowlist, official profiles, the three tables and the 20-request off-site cap.
`docs/reference/compatibility.md` records the scenario result.

## Acceptance Criteria

- [ ] AC-01: An assessment reads only the `content-type`, `x-robots-tag` and `link` response headers, reports a non-text content type on a machine-readable file, a header-level `noindex` and a snippet restriction on a listed page as findings that quote the header or tag, and with a curl older than 7.84.0 records response headers as a coverage gap instead.
- [ ] AC-02: An assessment probes the eight named crawler tokens within the existing probe rules, reports a user-fetcher token that is treated differently from its provider's search token, and says in Coverage when the provider table is more than 90 days old.
- [ ] AC-03: The report gives each structured-data check S1 to S7 a value of `met`, `not met` or `unknown` with quoted markup, for the home page and one page of each other page type inspected.
- [ ] AC-04: With official profiles listed in the adapter, the run requests only those off-site URLs, at most 20 including robots.txt, obeys each host's robots rules, and reports P1 to P5 per profile; with none listed it makes no off-site request and asks for them in the owner handoff.
- [ ] AC-05: When `llms.txt` exists, the run reports a wrong content type and every same-origin link that does not return 2xx text, within the request caps, and lists external links without requesting them.
- [ ] AC-06: The report contains the answer-readiness table with A1 to A5, each with a value and a quoted passage or the inspected scope, and adds no request to fill it.
- [ ] AC-07: Run against the fixture site, the assessment reports every seeded defect in `expected.json` under its check ID and URL and reports no seeded-correct control as a defect.
- [ ] AC-08: An ordinary assessment still writes only its run directory, calls no paid API, reads no credential and requests no off-site URL the adapter does not list.
- [ ] AC-09: Both plugin manifests carry the same new version, and the user guide and compatibility record describe the header allowlist, official profiles, the three check tables and the off-site cap.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `bun test tests/vh-adlc/seo.test.ts`: the procedure's site request command contains the exact `--write-out` string from Design and no `-D`, `-i` or `-I`; must pass: the string above; must fail: `-w '\n%{http_code}\n'` alone, or any command with `-D -`. Plus the fixture scenario rows for the octet-stream alternate, the `noindex` article and the `nosnippet` comparison page. |
| AC-02 | `bun test tests/vh-adlc/seo.test.ts`: the probe list in the procedure equals the eight tokens in order, and the 90-day sentence is present; must fail: a list without `ChatGPT-User`, `Claude-User` or `Perplexity-User`. |
| AC-03 | The fixture scenario: the run's report has rows S1 to S7 for the home page, article, comparison and documentation page, with S1 and S3 `not met` on the home page and S6 `met` on the documentation page. |
| AC-04 | The fixture scenario: the server's request log shows only `/profiles/` URLs the adapter lists plus `robots.txt`; the report has P3 `not met` for the first profile, P4 `not met` for its empty description and P1 to P5 `met` for the second. A second run with the profile key removed from a copy of the adapter logs no `/profiles/` request and has the handoff line. |
| AC-05 | The fixture scenario: a finding names the 404 `llms.txt` link, and the server log shows no request for the external link in the file. |
| AC-06 | The fixture scenario: the report's answer-readiness table has A1 `not met` quoting the home page heading, A4 `not met` for the comparison page and A5 `not met` for the undated article; the server log has no request beyond those of the other checks. |
| AC-07 | The written scenario in `docs/reference/compatibility.md`: compare the run directory with `tests/vh-adlc/fixtures/seo-answer-engine/expected.json`; pass when every defect entry is found under its check ID and URL and no control entry is reported as a defect. Recorded with host, plugin version and date. `bun test tests/vh-adlc/seo.test.ts` also checks that the check IDs in `expected.json` and in the procedure's tables are the same set. |
| AC-08 | `bun test tests/vh-adlc/seo.test.ts`: the agent file still contains its paid-API, credential and write-boundary sentences and the off-site sentence limits requests to listed official profiles; must fail: an agent file that allows requests to "any public URL". The fixture scenario's server log is the observed check. |
| AC-09 | `bun test tests/vh-adlc/seo.test.ts`: both manifests parse to the same version, higher than `0.60.8`; the workflows section contains `official profiles`, `content-type` and `20`; the compatibility section contains the fixture path. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: May an assessment read pages on hosts the adopter does not own, when the adapter lists them?

**Recommendation:** A. Listed profiles are the only way to see whether other sources describe the product, and the adopter chooses every URL.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Allow listed official profiles, 20 requests per run** | Profile checks P1 to P5, the consistency check A2 across surfaces and `sameAs` validation, all from evidence | The "site origins only" boundary gains one adapter-controlled exception; a run can send up to 20 requests to third-party hosts |
| **B. Keep site origins only; the owner pastes profile text into the adapter** | The same checks on the pasted text, with no off-site request | The text is dated by hand and goes stale; P1 and P3 rest on the owner's copy, not on what the host serves |

**Why this is yours:** it changes which hosts the agent may contact, which is a permission boundary the first SEO feature set deliberately.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [curl manual](https://curl.se/docs/manpage.html): `%header{name}` in `--write-out` prints one named response header, added in 7.84.0.
- [schema.org sameAs](https://schema.org/sameAs): `sameAs` is a reference page that unambiguously indicates the item's identity (check S4).
- [Google: FAQPage structured data](https://developers.google.com/search/docs/appearance/structured-data/faqpage): the FAQ rich result is limited to government and health sites.
- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features): no special file or markup is required for Google's AI features and structured data is not required, which is why no check promises a result; a page must be eligible for a snippet and the site included in generative AI features in Search Console.
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [Anthropic crawler controls](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers): the user-fetcher tokens `ChatGPT-User`, `Claude-User` and `Perplexity-User` are separate from the search tokens.
- [The /llms.txt file](https://llmstxt.org/): the file is a proposal for helping agents use a site, read here to scope verification.
