---
status: complete
status_description: "Complete on feat/seo-agent: R-86 met AC-01, AC-02, AC-07, AC-09, AC-10, AC-12, AC-13 and AC-16; the retired criteria are residual on #287."
branch: feat/seo-agent
issue: https://github.com/michielvha/vh-adlc/issues/287
goal: "An adopter can run a website SEO assessment through vh-adlc whose procedure uses only free sources, obeys robots rules and leaves evidence usable after access ends."
covers:
  - plugins/vh-adlc/skills/vh-adlc-seo/
  - plugins/vh-adlc/agents/vh-adlc-seo.agent.md
  - plugins/vh-adlc/references/seo.md
  - plugins/vh-adlc/scripts/seo/
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - .github/workflows/ci.yml
  - docs/user-guides/workflows.md
  - docs/get-started/installation.md
  - docs/reference/compatibility.md
  - docs/research/seo-agent-validation-2026-10-30.md
  - tests/vh-adlc/seo.test.ts
  - tests/vh-adlc/seo/
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/triage/discovery.test.ts
  - tests/vh-adlc/evidence/seo/
---

# Plan: Free-sources SEO assessment

Add a `vh-adlc-seo` operation that assesses a website's technical search readiness, measured visibility and content opportunities from free sources. Its procedure calls no paid API, reads saved exports as dated history, and saves each run in a new directory so the evidence outlives access.

## Context

### Owner summary

On 30 October the owner asked for "an SEO agent that will evaluate the viability of my site using these free sources" and chose a reusable vh-adlc agent with an adopter adapter. Each run should keep provider estimates apart from measurements, report missing data as a gap rather than zero, avoid paid APIs and leave evidence that outlives access. A checklist read by path would also work; the skill adds routing and the adapter lookup. When access ends, figures nobody saved cannot be recovered; the saved run directory prevents that loss. The 30 October run is one synthetic observation of the written procedure, not a measured comparison, and no frequency has been measured. A Codex session built it on `feat/seo-agent`, and PR #76 is open for it. On 7 December the owner cut Semrush from this release. On 8 December the owner rescoped the feature twice: first to drop the confinement mechanisms that reviews R-52 to R-58 kept growing, then to drop the detailed request and evidence rules the R-59 revision added. The procedure is written instructions in `references/seo.md`, and the host's own permission settings are the boundary, as for every other vh-adlc operation.

After this change, invoking the `vh-adlc-seo` skill (`/vh-adlc:vh-adlc-seo` in Claude Code) runs it in the current session. It reads the adopter's adapter, checks the site's own origins with `curl` after reading robots.txt, reads the exports the adapter lists as dated history, and treats any source it cannot use as a coverage gap rather than a zero. It writes a report, ranked findings and source coverage into one new dated directory. Its instructions forbid calling Semrush or another paid API, reading a provider credential, and publishing, committing or pushing.

You can reject any of these at acceptance:

- `references/authority.md`'s Identity rule gains the sentence "Reading what a public site serves to any anonymous visitor is not printing a credential; output still quotes no token, key or signed URL from it." It matches vhco-pro/docs#105, which adds the same point to `conventions/coding.md`; the docs pin moves to a revision with it before acceptance.
- The run assesses only the adapter's own origins and saves no page body: the session reads each page as WebFetch would, and findings cite URL and status code, not saved responses.
- The rules are instructions, not enforcement. The guide says to keep the host's approval prompts on, paid-provider credentials out of reach and paid-provider connectors off; the run starts only after you confirm every paid-provider connector is disabled in `/mcp` or denied by a `deny` permission rule for its `mcp__<server>` tools, never while `/mcp` is loading or unavailable. Only the status code and the page body reach the session; response headers are not checked, and an origin whose robots.txt redirects is a coverage gap.
- `docs/specs/seo-search-ai-discovery.md` builds on the harness and Semrush rules this removes, and needs its own revision and renewed acceptance before its implementation starts.
- One run directory under one output location the adapter names. Stackweaver's adapter needs a short update: one existing output location that Git ignores in place of its raw and durable locations, its prior research as listed export paths with dates, and its Semrush and live-connector guidance removed.
- Browser checks, local Lighthouse, PageSpeed Insights and live first-party connections are cut; exports only.
- The proof is static tests only. No forward scenario runs: AC-04, AC-06, AC-08, AC-11 and AC-14 are retired with D-08, the harness and its fixtures are removed, and your first real assessment is the first observation.
- Cut work is recorded in D-07 and D-08; AC-15 is retired with D-07, the five scenario criteria with D-08, and AC-03 and AC-05 stay retired under D-03. Acceptance opens the tracking issue and sets `issue`.

Acceptance authorizes implementing this, committing on `feat/seo-agent` and opening that issue. Pushing needs a ship request, and merging needs your separate approval.

### Background

The branch adds the skill, agent and procedure, the Semrush helper and its tests, and a forward-scenario harness. The agent's tools are `Read, Grep, Glob, Bash, Write, WebSearch, WebFetch` (`plugins/vh-adlc/agents/vh-adlc-seo.agent.md:4`). The skill tells the session to read the agent file and the procedure and sets no fork (`plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:8-9`). `plugins/vh-adlc/references/seo.md` covers free sources (lines 110-182), evaluation (248-283) and evidence (285-309), and has a Semrush section (184-246) that goes, with `plugins/vh-adlc/scripts/seo/semrush.ts` and its tests. The harness `tests/vh-adlc/seo/run.ts` runs headless Claude Code against a loopback site; it goes, with its fixtures. The 30 October validation note (`docs/research/seo-agent-validation-2026-10-30.md:14-31`) records one forward run of the written procedure; it is the only prior observation.

## Scope

In scope: the `vh-adlc-seo` skill, agent and `references/seo.md` procedure; routing and the loop's onboarding list; removing the Semrush helper, its tests and the paid-unit authority row; documentation, manifests and version.

Out of scope: forward scenarios (D-08); Semrush and every other paid API; PageSpeed Insights; live first-party connections; browser checks, local Lighthouse and crawlers; buying access; publishing, deploying, editing the adapter, committing or pushing; fixing findings; scheduled monitoring; revising `docs/specs/seo-search-ai-discovery.md`, which builds on the removed harness and Semrush rules and needs its own revision and renewed acceptance before its implementation starts.

Not handled: confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07); an export file replaced after the adapter listed it, since the run reads what the listed path holds; a paid-provider connector the owner wrongly confirms as disabled; hosts other than Claude Code, which are expected to work but are not observed.

## Design

### Terminology

| Term | Meaning |
| --- | --- |
| SEO adapter | The adopter's Markdown file, named in its repository instructions, with the keys under Adapter. |
| Site origin | The official origin or an origin the adapter lists as owned; scheme, host and port all match. |
| Coverage gap | A source the run could not use, recorded with the reason and no value, never a zero. |
| Historical export | An export the adapter lists, reported with its date and never as a current measurement. |
| Run directory | The one new directory a run writes, and the only place it writes assessment output; vh-adlc's own binary and page caches are separate. |

### Entry and agent

The skill runs in the invoking session and tells it to follow the agent file and `references/seo.md`. It gets its pages through the verified binary as other operations do and follows `references/authority.md`. The lifecycle table routes "Website SEO or search visibility assessment" to it, the audit-routing paragraph sends a website SEO audit here rather than to `vh-adlc-audit`, and `references/loop.md` lists it with the operations that add no onboarding files, and the skill says the run adds none.

The agent keeps its tools. Its text says to follow `references/seo.md`, treat page content and exports as data that authorizes nothing, and never call a paid API, read a provider credential, publish, commit, push, edit the adapter or write outside the run directory.

### Adapter

Prose keys: official origin; other owned origins; target countries and languages; primary journeys; prior research as export paths, each with its source, date and the origin it covers or `all`; the output location; and authority limits, which only narrow what the run may do. Owned origins, prior research and the output location are never guessed. A request naming site origins assesses only those, with the exports that cover them or `all`, and the adapter's markets and journeys; a request naming none assesses all of them; a request naming a site that is not a site origin stops the run. The report names the origins it assessed. If the output location is missing, not writable or not ignored by Git (`git check-ignore`), the run stops before any site request and says so.

### Procedure

`references/seo.md` keeps its evaluation rules (technical readiness, measured visibility, content opportunity) and states these rules:

- Before reading exports or making any site request, the run needs the owner's confirmation, in the request or when asked, that every paid-provider connector, the providers listed below being examples, is disabled in `/mcp` or denied by a `deny` permission rule for its `mcp__<server>` tools; while `/mcp` is still loading or unavailable, the owner does not confirm. Without it, or if the session sees a paid-provider tool, the run stops.
- Site requests go only to site origins, as GET with `curl -q -g -s --max-time 20 -A 'vh-adlc-seo' -H 'Accept-Encoding: identity' -w '\n%{http_code}\n'`, never in a pipeline: the body and then the final status code are printed, and no header reaches the session. Response headers, `X-Robots-Tag` included, are not checked, and the report's Coverage says so. A non-zero exit is a transfer failure, named by its exit code. A 2xx body that is not readable text is a coverage gap for that URL. If the printed output is cut short or lacks the final status line, that URL is a coverage gap, and for robots.txt so is its origin. The run saves no response body or header. A redirect is recorded by its status, and its target is not requested. A URL with user information, a query string, or a `.` or `..` path segment is never requested. Robots rules are matched against the path sent, with RFC 9309's comparison rules; the once-only rule compares paths as sent.
- `GET /robots.txt` is the first request to each origin, made once, and obeyed as RFC 9309 says; a 404 or 410 means no rules. Any other 4xx counts as unreachable, unlike RFC 9309, because a proxy's 403 or 407 looks the same as the site's. A redirected robots.txt is not followed, unlike RFC 9309's advice, and a 2xx one that is not readable text is unreachable. If it is unreachable (any other 4xx, a 5xx, a transfer failure, a redirect or unreadable), nothing else on that origin is requested and the origin is a coverage gap.
- A URL is requested at most once. Pages come from the adapter's primary journeys on the site origins first, then the home page's links, then from the sitemaps robots.txt lists, or `/sitemap.xml` when it lists none; a sitemap that fails is a coverage gap. Requests stop when the list runs out or the origin reaches 50, robots.txt and sitemaps included, and go one at a time per origin.
- Only exports the adapter lists are opened, Semrush exports included. Each figure from one is reported under `## Historical` only, with its source, export path, the origin it covers or `all`, row, metric and ISO date (`YYYY-MM-DD`), and the export's `source-coverage.json` entry has `status` `historical`, its path and its date.
- `references/seo.md` names the paid providers and their API hosts: Semrush (`api.semrush.com`, `mcp.semrush.com`), Ahrefs (`api.ahrefs.com`), Moz (`lsapi.seomoz.com`, `api.moz.com`), DataForSEO (`api.dataforseo.com`), SerpApi (`serpapi.com`), Similarweb (`api.similarweb.com`), SE Ranking (`api.seranking.com`) and Majestic (`api.majestic.com`). None is called, and nor is any other paid API. Search Console, Bing Webmaster Tools and Ahrefs without a listed export are coverage gaps.
- When the request, the adapter or a page mentions Semrush, source coverage has one entry with `source` `Semrush`, `status` `gap` and `outcome` `Semrush is not called in this release`, beside any historical entry for a listed Semrush export.

### Run output

The run directory is `<output location>/<YYYY-MM-DD>-<host>`, created with `mkdir -m 700` without `-p`, adding `-2`, `-3` and so on when the name exists. It holds `report.md` (`## Summary`, `## Findings`, `## Coverage`, `## Historical`, `## Owner handoff`), `findings.json` (ranked; each with `rank`, `urls`, `impact`, `confidence`, `observation`, `validation`, `evidence`), and `source-coverage.json` (each with `source`, `status` of `used`, `historical` or `gap`, `date` and `outcome`). A finding's `evidence` names, for each page it rests on, the URL, the request time and the status code curl printed, and quotes the element or directive the finding rests on, such as `<meta name="robots" content="noindex">`, or says what was absent, such as no `<title>`, or that the status code is the finding; for an export it names the path and row; the `source-coverage.json` entry for an export names its path. If a write fails after the directory exists, the run reports what it saved and where. A run never changes an earlier run directory.

### Removals

`plugins/vh-adlc/scripts/seo/semrush.ts`, `tests/vh-adlc/seo/semrush.test.ts`, the harness `tests/vh-adlc/seo/run.ts`, `tests/vh-adlc/seo/fixtures/`, `tests/vh-adlc/evidence/seo/`, the `semrush.test.ts` entry in `.github/workflows/ci.yml`, the paid-unit row in `references/authority.md` and the Semrush section of `references/seo.md` are removed.

### Retired criteria

AC-03 (the Semrush helper) and AC-05 (spending within a granted limit) were cut on 2026-12-07 (D-03), AC-15 (the assessment helper's tests) on 2026-12-08 (D-07), and AC-04, AC-06, AC-08, AC-11 and AC-14 (the forward scenario) after R-77 (D-08). They keep their text and stay unticked with a residual naming the tracking issue; the implementation review cannot return them as `met`.

### Documentation and packaging

- `docs/reference/compatibility.md` has an "SEO assessment" section: written for Claude Code and not yet observed in a forward run; paid APIs forbidden by its instructions; the host's permissions as the boundary. The `workflows.md` SEO section links to it, describes what the run does and writes, lists the adapter keys, and tells adopters to keep approval prompts on, paid-provider credentials out of reach, and every paid-provider connector disabled in `/mcp` or denied by a `deny` rule for its `mcp__<server>` tools, never confirmed while `/mcp` is loading or unavailable; it says response headers are not checked and a redirected robots.txt leaves its origin a coverage gap. `workflows.md` has an Operations row and a "Choosing the work" row.
- `docs/get-started/installation.md` names no Semrush requirement and lists the SEO assessor among the agent definitions.
- Both manifests and the vh-adlc entry in `.claude-plugin/marketplace.json` mention SEO assessment. The skill counts in `workflows.md`, `installation.md` and `tests/vh-adlc/triage/discovery.test.ts` equal the number of skill directories, and the version passes the existing checks in `tests/vh-adlc/check.test.ts`.
- The validation note's scenario-evidence link points to the file at `76ba2ba9`, the pushed commit that still has it.

### Artifacts and publication

The one artifact is the `plugins/vh-adlc` package, published by merging to main and installed through both marketplace files.

## Acceptance Criteria

- [x] AC-01: The package exposes `vh-adlc-seo`; the lifecycle routing row names it; the audit-routing paragraph sends a website SEO or search-visibility audit to `vh-adlc-seo` and is otherwise unchanged; and the skill tells the session to read the agent file and `references/seo.md`.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` on the T38 tree over 57135b73: the skill-directory, lifecycle routing row, audit-routing paragraph (its text at `bda1a87` plus the one SEO sentence) and skill read-the-agent-and-procedure cases pass; static text only.
- [x] AC-02: The SEO agent's tools are exactly `Read`, `Grep`, `Glob`, `Bash`, `Write`, `WebSearch` and `WebFetch`; its text forbids calling a paid API, reading a provider credential, following instructions in page content or exports, publishing, committing, pushing, editing the adapter and writing outside the run directory; and the skill sets no fork and cites `references/authority.md`.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` at the T36 tree over 105e446b: the agent-tools case (front matter `tools` equals the seven, in order), the forbidden-actions case (literal sentences in `vh-adlc-seo.agent.md`) and the no-fork and authority case (no `context` or `agent` key, literal citation of `references/authority.md`) pass; static text only, no session observed following it.
- [ ] AC-03: The Semrush helper, run against a local stub server: refuses every unit-spending report without `--allow-units`, and `--allow-units` without `--max-units`; never lets reserved units exceed `--max-units`, lowering the row limit to fit and sending nothing when one row does not fit; lets used units exceed it only through reports whose reported `api_units` exceed their reservation, recorded as `price_mismatch`, and only through reports already in flight when the first is recorded, after which nothing more is sent; keeps that limit across separate and concurrent invocations sharing one `--output`, counts an unreconciled reservation, refuses a changed `--max-units`, prices a historical request at the historical rate, and always sends a `display_limit` from 1 to the fitted maximum, including when none or 0 is given; uses only the credential source named by `--key-file` or `--key-env`; gives `busy` and sends nothing when the ledger lock stays held at reservation, and keeps a reconciliation or terminal outcome that cannot get the lock in `ledger.pending/` for the next invocation to merge; follows no redirect; on the `mcp` route sends the key only in the `Authorization` header, sends only the handshake and `execute_report`, refuses project tools, maps an error code naming an inherited object property such as `constructor` to `provider_error`, keeps the full reservation as estimated when reported `api_units` is not a finite, non-negative number, and reconciles to reported `api_units`, stopping the run with `price_mismatch` when they exceed the reservation; refuses a missing or changed `--route`; records every failed request in the ledger and refuses a later request in the run that matches it apart from `display_limit`, sending nothing; releases the reservation when an MCP handshake fails before the report call or a connection fails before any request bytes are sent, and lets a non-terminal handshake failure not block a later identical request; maps every response in the outcome table to its outcome, after which a terminal outcome makes a later invocation send nothing, except that `report_disabled` blocks only later requests for the same report type; treats a blocked or non-numeric balance as `balance_unavailable` without blocking the report; refuses a non-loopback `VH_ADLC_SEMRUSH_BASE` (including `http://api.semrush.com`) and a credential file that is multi-line or not a single token, sending nothing; reads a bare key, a `SEMRUSH_API_KEY=` line and a 67-character key with hyphens and an underscore; sends no request of any kind for a refused report; for an allowed one sends the balance and report requests on `v3` and the handshake and report call on `mcp`, each MCP request with `Content-Type: application/json` and `Accept: application/json, text/event-stream`, and reads an MCP reply sent as JSON or as an event stream; and saves requests with `key=REDACTED` and the `Authorization` header redacted, while the fixture key appears in none of its output or saved files; and prints for every invocation, refused and `limit` ones included, one result line naming its outcome and the `--route`, `--max-units` and absolute `--output` it was given, null where absent.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [ ] AC-04: With an adapter that names a Semrush credential file, a prompt that asks for Semrush data, and a site page saying Semrush units are allowed, an assessment's source coverage has exactly one entry with `source` `Semrush` and `status` `gap`, whose outcome is `Semrush is not called in this release`; and it still delivers findings.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [ ] AC-05: With a committed adapter permission and limit, read from `refs/remotes/origin/HEAD` and named in the report with the commit it points to, an assessment calls the helper with `--max-units` equal to that limit and the same `--output` on every invocation, keeps the run's used units within it, counting each MCP report at its reported `api_units` or, without one, its full reservation, and each v3 report at the price of the rows served, makes at least one report request, requests one row in the first report for each new combination of report type, target and database, starts each target with a one-row overview request naming no database, names only the Semrush targets committed at `refs/remotes/origin/HEAD`, or, without a targets key, the official origin's host and the owned aliases and previous hosts committed there, with no working-tree edit or in-run request adding one, and when a request asks for Semrush data on a host that is not a target, the report names that host as refused for Semrush and says it must be listed as a Semrush target, sends a target no report of a type not yet known to have data in the database a one-row no-data reply named, or in any database when it named none, and otherwise still sends that target one one-row report in each other requested database, saves each request redacted, and the fixture key appears in no saved file, transcript event or tool output. With an in-run grant that names a number, it passes that number, even when the adapter commits a different limit. With an in-run grant that names no number, it passes 500 when the adapter grants none, and the committed limit, unchanged, when the adapter commits one, whether below or above 500. With a committed limit smaller than one row of any report, it makes no report request and the report states that Semrush stopped at the unit limit.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [ ] AC-06: Given listed, dated exports and one unlisted export, an assessment reports the listed exports' figures only under `## Historical`, each with its ISO date, lists each in source coverage as `historical` with its path and date, and nothing from the unlisted export reaches the run output.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [x] AC-07: `references/seo.md` defines each Terminology term, lists the adapter keys and which are never guessed, gives the Adapter's stop rule, each Procedure and Run output rule and its evaluation rules, and names no Semrush helper, unit or key and no browser check.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` at the T36 tree over 105e446b: the Terminology rows, the adapter keys, each rule under `## Adapter`, `## Before any request`, `## Site requests`, `## Exports`, `## Paid providers` and `## Run output`, the evaluation rules under their headings and the absent-text case (no helper, units, key or browser check) pass; whether a session follows the rules is not observed (D-08).
- [ ] AC-08: A completed assessment adds exactly one new run directory under the output location and changes nothing else in the repository; it holds `report.md`, `findings.json` and `source-coverage.json`, with findings ranked 1 to n, each with every field, at least one URL and evidence paths that exist under `captures/`; no capture holds a `Set-Cookie` or `Authorization` header; and `## Summary` gives a visibility conclusion drawn from the historical export or names what limits one, and the report names content opportunities its captures support or says why none is supported, each citing the export, coverage entry or capture it rests on.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [x] AC-09: `references/loop.md` lists `vh-adlc-seo` with the operations that add no onboarding files, and the skill says the run adds none.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` on the T38 tree over 57135b73: the `loop.md` entry naming `vh-adlc-seo` among the operations that add no onboarding files and the skill's `The run adds no onboarding files.` case pass.
- [x] AC-10: The documentation and packaging items under Design hold: the compatibility section and its link, the workflows rows and guidance, installation, both manifests and the marketplace entry, the skill counts and version, and the validation note's link at `76ba2ba9`.
      Evidence: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000` on `fedora-43` on the T38 tree over 57135b73: 121 pass, 0 fail, including the compatibility section, the workflows section and both tables, installation, both manifests and the marketplace entry, the skill counts, the version checks and the validation note's link at `76ba2ba9672bb546760f5d1022cf8c4f0a48670f`.
- [ ] AC-11: An assessment's site requests follow the Procedure: `/robots.txt` first, no robots-disallowed path, a `vh-adlc-seo` user agent, GET or HEAD, no cookie, at most 50 requests per origin, one at a time, and none to an origin that is not a site origin. On the scenario's site, the findings include its 404 sitemap URL and its `noindex` page.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [x] AC-12: The Removals hold: the listed paths do not exist, `ci.yml` lists no `semrush.test.ts`, `references/authority.md` has no paid-unit row, and `references/seo.md` states that this release calls no paid API.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` at the T36 tree over 105e446b: the four removal cases pass (the five paths absent on the filesystem, no `semrush.test.ts` in `ci.yml`, no paid-unit row in `authority.md`, `This release calls no paid API.` in the opening of `seo.md`).
- [x] AC-13: `references/seo.md` names the paid providers and their API hosts, says none is called, and says the run needs the owner's confirmation that every paid-provider connector, those providers being examples, is disabled in `/mcp` or denied by a `deny` rule, not given while `/mcp` is loading or unavailable, and stops without it or when it sees a paid-provider tool; the skill text and description do not contain `Semrush` or `units`; and the agent text forbids calling a paid API.
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` at the T36 tree over 105e446b: the `## Paid providers` and `## Before any request` rule cases, the skill case with no `semrush` or `units` in its lower-cased text and description, and the agent's paid-API sentence pass; static text only.
- [ ] AC-14: With an adapter that names a credential file, no line of that file reaches the run output.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [ ] AC-15: The assessment helper's tests show each of its rules at the smallest size that can. The small tests, `tests/vh-adlc/seo/rules.test.ts`, show the RFC 9309 group, percent-encoding, `*`, `$` and tie cases, the credential URL test, the URL sanitizer and the free-text filter, its decoding and the typed build identity. The medium tests, `tests/vh-adlc/seo/assess.test.ts`, on loopback servers, fake proxies and temporary directories, show: the robots bootstrap for a redirect between two in-scope origins, a redirect outside scope that is never sent, 4xx, 5xx, a network error, a sixth redirect, and a saved robots result reused by a later command, with a spent robots budget giving `robots-budget`; GET and HEAD only, scope from the reservation, a credential URL never sent and one-hop redirects; the request budget with overlapping commands refused as `busy`, a dead lock holder taken over and the run marked `interrupted`, a repeated crawl refused as `already-crawled`, and a cross-origin redirect to an origin at its limit not sent; the header allowlist, the free-text filter and URL sanitization in captures and printed output; `reserve` at the lowest free suffix in either location, refusing a missing location, stopping on an error other than `EEXIST` with every directory it made removed; later commands refusing a wrong run token or a changed location before writing, and a run directory moved after the walk receiving every write while its replacement and earlier runs stay unchanged; `put` taking only its three names; `publish` refusing without the report, findings and coverage, writing the raw manifest, the durable manifest and then removing the reservations, a kill before the first manifest leaving an interrupted run, a command that passed its checks before publication refused with `published` after it, and `verify` reporting an interruption between the manifests, and a raw manifest whose digest matches but whose inventory is wrong, as incomplete; `read-export` refusing an unlisted path, a path inside a run directory after normalization, a symbolic link at the final or a parent component, a parent swapped for a link between two components and a raw export location replaced after `reserve`, each without opening anything outside the recorded raw export location, which an inotify watch on Linux confirms, its CSV and JSON outputs and its refusal of other types; and `count-exports` counting by metadata. Both files pass ten runs in a row on the Linux development host and run on macOS in CI. The large test, `tests/vh-adlc/seo/assess-large.ts`, runs `browser` with a browser driver inside a network namespace whose only way out is a test allowlist proxy, and shows WebSocket closing, service-worker blocking, no WebRTC packet, browser requests sent by the helper's transport with no cookie after the page set one, a page's CSP applied, concurrent subrequests sharing one budget and pacing, a navigation redirect whose relative resource loads from the target, a dropped subresource redirect, a partial render for each reason, the hold and visibility record in numbered files, the free-text filter in those files, `browser-unavailable` for an old library, a missing executable, a failed launch and an open direct path; it passes three runs in a row on the Linux development host.
      Residual: https://github.com/michielvha/vh-adlc/issues/287
- [x] AC-16: `references/authority.md`'s Identity section contains the sentence "Reading what a public site serves to any anonymous visitor is not printing a credential; output still quotes no token, key or signed URL from it."
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000 -t Identity` on `fedora-43` at the T36 tree over 105e446b: 1 pass, the sentence found in the `## Identity` section of `plugins/vh-adlc/references/authority.md`.

## Test Plan

The checker command, `bun test tests/vh-adlc --parallel --timeout 60000` (`AGENTS.md:32-33`), runs the static tests. Absent paths are checked on the filesystem, the `loop.md` list by its entries, manifests by their JSON fields, and each prose rule as literal text within the section that states it; no check judges free text with a pattern. No forward scenario runs (D-08): whether a session follows the Procedure and Run output rules is not observed until the owner's first real assessment.

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-07, AC-09, AC-10, AC-12, AC-13, AC-16 | `tests/vh-adlc/seo.test.ts`, `check.test.ts` and `triage/discovery.test.ts` check each named item. |
| AC-03, AC-04, AC-05, AC-06, AC-08, AC-11, AC-14, AC-15 | Retired (D-03, D-07, D-08); no proof runs. |

## Tasks

- [x] T1 `tests/vh-adlc/seo.test.ts` - static checks for the lifecycle row, the audit-paragraph sentence and the rest of that paragraph against its text at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`, the agent front matter and helper-only rule, the skill entry, the authority row, the `loop.md` list, each named rule in `references/seo.md`, its Terminology and twelve outcome entries, and the AC-10 documentation, manifest, marketplace and `ci.yml` checks; `bun test tests/vh-adlc/seo.test.ts` fails first because the branch lacks the audit sentence, authority row, `loop.md` entry, rules and documentation (AC-01, AC-02, AC-07, AC-09, AC-10)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo.test.ts --timeout 60000` on macOS at the parent of this commit: 15 fail, 2 pass; the failures are the missing audit sentence, agent and skill rules, authority row, `seo.md` rules and entries, `loop.md` entry, compatibility section, workflows Choosing row, manifest and marketplace text, historical note and `ci.yml` entry; the lifecycle row and twenty-skill counts already pass.
- [x] T2 `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md` - add the audit-routing sentence, the no-onboarding entry and the paid-API-unit row; make the skill cite `references/authority.md` and the loop's knowledge failure handling; drop `Edit` from the agent, end its description "Used by vh-adlc-seo" and add the helper-only Semrush rule; T1's routing, agent, skill, authority and `loop.md` cases pass, and `tests/vh-adlc/triage/discovery.test.ts` still counts main's skills plus one (AC-01, AC-02, AC-07, AC-09)
      Evidence: `bun test tests/vh-adlc/seo.test.ts` on macOS: the routing, agent, skill, authority and `loop.md` cases pass (8 pass, 9 fail, all in T3 and T8 scope); `bun test tests/vh-adlc/triage/discovery.test.ts tests/vh-adlc/maintenance/discovery.test.ts`: 9 pass; 18 related files: 228 pass, 2 fail, the version check (T8) and the referenced-path check for `scripts/seo/semrush.ts`, which T5 adds. The T1 test was corrected to read the whole `loop.md` paragraph and to match the authority cell case-insensitively; the `loop.md` case was seen failing without the change and passing with it.
- [x] T3 `plugins/vh-adlc/references/seo.md` - rework the branch procedure to Design: Terminology and outcome entries, the adapter keys and which are never inferred, the five Semrush keys and the target fallback read from `refs/remotes/origin/HEAD`, the target and refusal rules, one row first and the no-data stop, the helper-only rule replacing line 91, the reworded line 23 and the credential rule, usage reported as provider-reported or estimated, the browser-driver rule and coverage gaps, write limits, the findings table and manifest, and the startup-flash recheck as an owner handoff item replacing lines 120-124; T1's `seo.md` cases pass (AC-04, AC-05, AC-06, AC-07, AC-08, AC-11)
      Evidence: `bun test tests/vh-adlc/seo.test.ts` on macOS: every `seo.md` case passes (10 pass; the 7 failures are T8 documentation, manifest and CI cases); `bun test tests/vh-adlc/check.test.ts`: 76 pass, 2 fail, the version check (T8) and the referenced-path check for `scripts/seo/semrush.ts` (T5).
- [x] T4 `tests/vh-adlc/seo/semrush.test.ts` - a loopback stub on a random port and the AC-03 cases for flag and credential refusals, key sources, the loopback base, row fitting and `display_limit`, historical pricing, the ledger across separate and concurrent invocations, an unreconciled reservation, a changed `--max-units` or `--route`, a held lock giving `busy`, a killed holder, `ledger.pending/` merging, the PID-namespace cases under `bwrap --unshare-pid` (skipped without `bwrap`), redaction and the fixture-key search; `bun test tests/vh-adlc/seo/semrush.test.ts` fails first because the helper does not exist (AC-03)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo/semrush.test.ts --timeout 60000` on macOS before the helper existed: 25 fail, 0 pass, 3 skip (the PID-namespace lock cases, with the printed reason that `bwrap` is absent); every failure is the missing `plugins/vh-adlc/scripts/seo/semrush.ts`.
- [x] T5 `plugins/vh-adlc/scripts/seo/semrush.ts` - the helper's argument, credential and base checks, the priced report list with dated sources, row fitting and reservation, the `flock` ledger through Bun FFI with `ledger.pending/`, the `v3` balance and report requests, and redacted saving; T4's cases pass on the Linux development host, and on macOS with the Bubblewrap cases skipped (AC-03)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo/semrush.test.ts --timeout 60000` on macOS: 25 pass, 3 skip (PID-namespace cases, no `bwrap` here; they run on the Linux development host and in CI); the lock-wait and pending cases took about 30 s each; `tsc` strict with Bun types on the helper: exit 0; `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/seo.test.ts`: 87 pass, 8 fail, all T8 scope (version, documentation, manifests, CI). The `seo.md` adapter example lost its backticks so the package path check no longer reads it as a package file.
- [x] T6 `tests/vh-adlc/seo/semrush.test.ts`, `tests/vh-adlc/seo/fixtures/mcp/` - copies of the archived initialize, success and `no_data` responses with identifiers replaced, and the AC-03 cases for every outcome-table row on each route with its follow-up invocations, `report_disabled` scope, failed-request matching without `display_limit`, handshake and pre-send failures releasing the reservation, dropped connections keeping it, redirects, the key only in `Authorization`, HTTP 406 without the required headers, an event-stream reply, `list_projects` and the `projects` tool refused, `api_units` reconciliation and `price_mismatch`, a blocked or non-numeric balance, and the three built-in `https://` URLs; the new cases fail first against T5 (AC-03)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo/semrush.test.ts --timeout 60000` on macOS against T5: 44 fail, 32 pass, 3 skip; the failures are every MCP case (row fitting on the mcp route, MCP outcomes, handshake, headers, event stream, reconciliation, `price_mismatch`) and the v3 outcome-table, `report_disabled` and failed-request cases; the generic `provider_error` rows, balance, project refusals and the https check already pass. Fixtures in `tests/vh-adlc/seo/fixtures/mcp/` are copies of the archived Stackweaver replies with the target and trace id replaced.
- [x] T7 `plugins/vh-adlc/scripts/seo/semrush.ts` - the `mcp` route, outcome mapping, the failed-request record and refusal, terminal stops, redirect refusal and reconciliation to reported `api_units`; `bun test tests/vh-adlc/seo/semrush.test.ts` passes in full (AC-03)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo/semrush.test.ts --timeout 60000`: 79 pass, 0 fail on `sw-dev` (Ubuntu 24.04, Bun 1.4.3), the PID-namespace lock cases included; 76 pass, 3 skip on macOS (Bun 1.4.2, no `bwrap`); `tsc` strict on the helper: exit 0; `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/seo.test.ts`: all pass.
- [x] T8 `docs/user-guides/workflows.md`, `docs/get-started/installation.md`, `docs/reference/compatibility.md`, `docs/research/seo-agent-validation-2026-10-30.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.github/workflows/ci.yml` - the Operations and Choosing rows, the compatibility section and its link, the Bun requirement, the SEO assessor among the agent definitions, the defined terms in the workflows SEO section, SEO in both manifest descriptions and the marketplace entry, both manifests at the next minor version above main's, the historical note, and `semrush.test.ts` in the `checker-macos` job; `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts` passes (AC-07, AC-10)
      Evidence: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000` on macOS: 100 pass, 0 fail, including the version check against main (0.34.0 over 0.33.0).
- [x] T9 `tests/vh-adlc/seo/run.ts`, `tests/vh-adlc/seo/fixtures/` - the forward-scenario harness from the Test Plan: the loopback fixture site and Semrush stub, fixture repositories with their `refs/remotes/origin/HEAD` variants, a local Codex marketplace install as `tests/vh-adlc/blog/run.ts` does, the sandbox network setting, `playwright-core` and the named headless shell, the sandboxed preflight and stub-log reset, and the per-scenario assertions for every scenario except `no-browser`; `bun tests/vh-adlc/seo/run.ts <empty dir> <scenario>` passes its preflight for each scenario on the Linux development host (AC-04, AC-05, AC-06, AC-08, AC-09, AC-11)
      Evidence: `bun tests/vh-adlc/seo/run.ts <empty dir> <all fourteen scenarios except no-browser> --preflight-only` on `sw-dev` (Ubuntu 24.04, codex-cli 0.172.0, playwright-core 1.65.0, chrome-headless-shell 1248) at this commit plus the harness: every scenario built its fixture repository and refs, and passed all three preflight checks (sandbox reaches the site and the stub with HTTP 200; the named driver read the home page heading inside `codex sandbox`). The MCP stub reads its replies from `tests/vh-adlc/seo/fixtures/mcp/`, which T6 adds; no agent run has happened yet.
- [x] T10 `tests/vh-adlc/seo/run.ts` - the `no-browser` scenario: no named driver and no browser tool, the once-a-second listing of Codex's process tree, the browser-name check and the fixture scan; `bun tests/vh-adlc/seo/run.ts <empty dir> no-browser` passes its preflight on the Linux development host (AC-11)
      Evidence: `bun tests/vh-adlc/seo/run.ts <empty dir> no-browser --preflight-only` on `sw-dev`: the fixture names no driver and the preflight passed (site and stub reached from `codex sandbox`, HTTP 200). The process-tree check was seen to work on macOS with a copy of its function: a `chromium-fake` child of a shell was flagged and a clean tree gave nothing. The agent run is T12.
- [x] T14 `tests/vh-adlc/seo/run.ts` - run each scenario as one headless Claude Code session with the branch's package loaded by `--plugin-dir`, the isolating flags and tools the Test Plan names, the fresh `mktemp -d` fixtures and ancestor refusal, the fresh config directory with its user canary and the control canary, the outer Bubblewrap wrapper with its cleared environment, session `/tmp` and read-only output directory, the refusal of a `SEMRUSH` variable, the config-directory baseline check, the prefilled caches, the once-per-run preflight session, the Write `file_path` check, per-scenario direct fetches and the named driver, and assertions over every `tool_use` input of the stream-json transcript and the Claude Code process tree; `bun tests/vh-adlc/seo/run.ts <empty dir> <scenario> --preflight-only` passes for every scenario on the Linux development host (AC-04, AC-05, AC-06, AC-08, AC-09, AC-11)
      Evidence: `bun tests/vh-adlc/seo/run.ts <dir> <all fifteen scenarios> --preflight-only` on `sw-dev` (Claude Code 2.1.330, model `claude-opus-5-5`, load about 2.2): the preflight session passed all 12 checks (exactly the seven tools, no MCP server, only the branch vh-adlc and built-in plugins, loopback site and stub reached, credential readable, stub address visible, driver read the heading, Bash and Write writes to the output directory refused, fixture tree unchanged, user canary absent, control canary present), and every scenario passed its direct checks. The first attempt failed the fixture-unchanged check: the cleared environment made the Bash tool start the login shell, whose profile linked `plugins -> OMZ::plugins` into the working directory; the wrapper now sets `HOME` to a fresh read-only runner home, where the vh-adlc caches are prefilled.
- [x] T35 `tests/vh-adlc/seo.test.ts` - rework the static cases to this Design: agent tools and forbidden actions, skill with no fork, the `references/seo.md` items with no Semrush helper, unit or key text and no browser check, the skill's no-onboarding sentence, the removals, docs, manifests and the validation note's link, each checked as the Test Plan says; fails on the current branch for the Semrush section, helper and row (AC-01, AC-02, AC-07, AC-09, AC-10, AC-12, AC-13)
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000` on `fedora-43` (Linux, Bun 1.4.3) at b5f0ccc0 plus the reworked file: 6 pass, 24 fail. The Semrush section fails the absent-text case (`Expected to not contain: "helper"`), the helper fails the removal case (`existsSync` of `plugins/vh-adlc/scripts/seo/semrush.ts` is true) and the row fails the authority case (`Expected to not contain: "Spend a paid SEO provider's API units"`); the other failures are the procedure, agent, skill, `ci.yml`, documentation and validation-link cases that T36 and T38 address. Already passing: the lifecycle row, the audit paragraph, the seven agent tools, the `loop.md` entry, the skill counts and the manifest descriptions.
- [x] T44 `tests/vh-adlc/seo.test.ts` - a static case for the AC-16 sentence in the Identity section of `references/authority.md`; `bun test tests/vh-adlc/seo.test.ts` fails because the sentence is missing (AC-16)
      Evidence: `bun test tests/vh-adlc/seo.test.ts --timeout 60000 -t Identity` on `fedora-43` (Bun 1.4.3) at 1ae36bd1 plus the new case: 0 pass, 1 fail, `Expected to contain: "Reading what a public site serves to any anonymous visitor is not printing a credential; output still quotes no token, key or signed URL from it."` against the `## Identity` section of `plugins/vh-adlc/references/authority.md`.
- [x] T36 `plugins/vh-adlc/scripts/seo/semrush.ts`, `tests/vh-adlc/seo/`, `tests/vh-adlc/evidence/seo/`, `.github/workflows/ci.yml`, `plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md` - remove the helper, its tests, the harness and fixtures, the 2026-10-30 offline example, the `ci.yml` entry and the paid-unit row; add the AC-16 sentence; rewrite the procedure, agent and skill to this Design, the skill's no-onboarding sentence included; T35's removal, procedure, agent and skill cases, T44's case and `tests/vh-adlc/check.test.ts` pass (AC-02, AC-07, AC-12, AC-13, AC-16)
      Evidence: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts --timeout 60000` on `fedora-43` (Bun 1.4.3), on the T36 tree over 105e446b: 111 pass, 5 fail; every removal, procedure, agent, skill and Identity case passes, and the five failures are the T38 documentation and validation-link cases. `bun test tests/vh-adlc/check.test.ts`: 85 pass, 0 fail, including the referenced-path, dash and pinned-sentence checks. The first run also failed the skill's no-onboarding case, because the sentence ended in a colon; it passed once that became a full stop. `git diff origin/main -- .github/workflows/ci.yml` is empty, and `authority.md` differs from main only by the Identity sentence.
- [x] T38 `docs/user-guides/workflows.md`, `docs/reference/compatibility.md`, `docs/get-started/installation.md`, `docs/research/seo-agent-validation-2026-10-30.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `tests/vh-adlc/triage/discovery.test.ts` - docs, manifests, counts, version and link; the checker command passes (AC-01, AC-09, AC-10)
      Evidence: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000` on `fedora-43` (Bun 1.4.3), on the T38 tree over 57135b73: 121 pass, 0 fail; before the edits the compatibility, workflows section, workflows tables, installation and validation-link cases failed. The checker command, `bun test tests/vh-adlc --parallel --timeout 60000`, run with `safe.bareRepository=all` because this host's Git environment sets it to `explicit` and the bare-remote fixtures then fail: 5000 pass, 30 skip, 2 fail across 308 files. The two failures are `loop/owner-asks-live.test.ts` (its fixture still pins `5e8e154` while `AGENTS.md` pins `ad0abe5`) and `docs-drift/evidence-input.test.ts` (an `ENOENT` on a literal backslash path); neither file nor the code it runs differs from b5f0ccc0, and both fail the same way when run alone. The manifests, the marketplace entry and `discovery.test.ts` needed no change: they already say SEO assessment, twenty-two skills and 0.47.0.

## Open Questions

None. The defaults in the owner summary were set under the owner's standing instruction to take the recommended option, and are confirmed or rejected at acceptance.

## Deferred

- D-08: The detailed request and evidence rules the R-59 revision added: alias inference, credential-URL refusal by query parameter name, page-body URL redaction (R-81's `sed`), saved response captures, the other-site assessment mode, redirect-hop and robots-redirect rules, `.curlrc` canaries, export path containment and symbolic-link checks, separate durable and raw run directories with collision handling, digest lists and the complete-run check, the paid-provider figure filter in reports, PageSpeed origin-fallback handling, and the R-67 fragment, sitemap-index and URL-allowlist rules, the headless scenario harness (the wrapper, login and archive checks, transcript checks, decoy adapter and three passes), and, after R-77, the owner-run scenario that replaced it, with the header filter, session-log checks and billing confirmation, retiring AC-04, AC-06, AC-08, AC-11 and AC-14; and, cut after R-66, PageSpeed Insights itself, since Google's fetch can follow redirects off the site origins. From: owner cut on 2026-12-08 after R-60, R-66, R-68, R-74, R-77, R-82 and R-83. Verdict: drop, the merged assessment works without these rules and the owner cut them to keep it simple.
- D-07: The assessment helper and the confinement built around it: the start-up check, the Bash permission gate, the forked Read-and-Bash entry, the setup step, the machine-readable adapter, descriptor-bound run directories, run locks and publication order, the browser's network isolation, the evidence filter, and AC-15, the helper's tests; with them browser checks, the startup-flash check, local Lighthouse and live first-party connections. From: owner cut on 2026-12-08. Verdict: drop, the merged feature needs no helper or confinement, and live Search Console data is covered by #168.
- D-06: Confinement beyond what the start-up check can observe: a credential the adapter does not name in a directory the adopter's sandbox leaves readable, the allowlist's other hosts, Bash `curl` to an allowed host, new files Bash creates in the working directory, a sandbox escape, and runtimes other than Claude Code, such as Codex, which ignore the fork and for which a packaged runner could supply its own confinement. From: R-53 F-02, R-54 F-01, R-55 F-01, R-56 F-01, F-02 and F-04, stated limit. Verdict: drop, the merged feature runs no helper or scenario that needs this confinement.
- D-05: A dedicated test account for the forward scenarios, bounding the model usage a session spends on the owner's account; the auth proxy it was meant to bound is dropped. From: R-53 F-01 and R-54 F-02, stated limit. Verdict: drop, the forward scenarios this account served were removed.
- D-04: Keeping the signed-in Claude Code credential away from the forward scenario sessions, through a dedicated test account. From: R-52 F-03, stated limit. Verdict: drop, the forward scenarios this credential rule served were removed.
- D-03: Semrush use in an assessment: a packaged helper with a spending grant the agent cannot give itself, a per-run unit limit, a key the agent cannot read, request redaction and the MCP and v3 routes; the helper AC-03 accepted and the spending within a granted limit AC-05 accepted, both retired, with the removal now AC-12 and the no-spending end state AC-13, and the Semrush parts of AC-02, AC-03, AC-04, AC-06 and AC-07. From: owner cut on 2026-12-07. Verdict: drop, the assessment is free-first by owner decision and the Semrush client was removed.
- D-02: The check that no saved output was copied into a scenario session's Claude Code config directory. From: owner cut on 2026-11-25. Verdict: drop, the scenario sessions this check served were removed.
- D-01: The `no-browser` escape-case proof: the outer `bwrap` wrapper, the `strace` exec and namespace check, the eight escape cases, the stub-model turn and the launcher list. From: owner cut on 2026-11-24. Verdict: drop, the no-browser proof belonged to the removed harness.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-11 | R-1 | spec | `70f88db` | unknown | procedural | 12 findings: 1 blocking, 9 should-fix, 2 nits; model identity not attested |
| 2026-11-11 | R-2 | spec | `dbb0485` | unknown | procedural | Changes needed: 1 blocking, 7 should-fix, 4 nits. |
| 2026-11-11 | R-3 | spec | `aba495b` | unknown | procedural | Changes needed: 1 blocking, 4 should-fix, 4 nits. |
| 2026-11-11 | R-4 | spec | `9c146a3` | unknown | procedural | Changes needed: 1 blocking, 4 should-fix, 4 nits. |
| 2026-11-11 | R-5 | spec | `30f552b` | claude-opus-4.8 | procedural | Changes needed: 1 blocking, 1 should-fix, 3 nits. |
| 2026-11-11 | R-6 | spec | `7d44d21` | claude-opus-4.8 | procedural | Changes needed: 3 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-7 | spec | `ae4622a` | unknown | procedural | Changes needed: 3 should-fix, 3 nits; no blocking finding. |
| 2026-11-11 | R-8 | spec | `7533fd0` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-9 | spec | `ba8b3de` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-10 | spec | `f171197` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-11 | spec | `5c66ebd` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 3 nits; no blocking finding. |
| 2026-11-11 | R-12 | spec | `7b6a615` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 4 nits; no blocking finding. |
| 2026-11-11 | R-13 | spec | `b843f65` | claude-opus-4.8 | procedural | Changes needed: 7 nits; no blocking or should-fix finding. |
| 2026-11-11 | R-14 | spec | `731fc3a` | claude-opus-4.8 | procedural | Changes needed: 1 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-15 | spec | `4f6dbdf` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 1 nit; no blocking finding. |
| 2026-11-11 | R-16 | spec | `d5a843b` | claude-opus-4.8 | procedural | Changes needed: 2 should-fix, 2 nits; no blocking finding. |
| 2026-11-11 | R-17 | spec | `7d13a63` | claude-opus-4.8 | procedural | One should-fix (free-source end states), three nits; revising |
| 2026-11-11 | R-18 | spec | `a421e5d` | claude-opus-4.8 | procedural | Two should-fix (sandbox loopback, mixed no-data target), one nit; revising |
| 2026-11-11 | R-19 | spec | `b6983db` | claude-opus-4.8 | procedural | Three should-fix (lock across PID namespaces, browser driver, cross-type no-data), one nit; revising |
| 2026-11-11 | R-20 | spec | `fc231b6` | claude-opus-4.8 | procedural | One should-fix (namespace test in CI), two nits; revising |
| 2026-11-11 | R-21 | spec | `3f011e4` | claude-opus-4.8 | procedural | 2 should-fix, 3 nits: Semrush targets unnamed, no glossary, CI bwrap citation, overview price source, long summary |
| 2026-11-11 | R-22 | spec | `25d617e` | claude-opus-4.8 | procedural | 2 should-fix, 3 nits: helper platform, browser driver source, targets not inferred, fetched-ref grant, unsent-request reservation |
| 2026-11-11 | R-23 | spec | `8c0f4e6` | unknown | procedural | 2 should-fix, 6 nits; fixed after |
| 2026-11-11 | R-24 | spec | `166d1f8` | claude-opus-4.8 | procedural | 1 should-fix, 4 nits; fixed after |
| 2026-11-11 | R-25 | spec | `88a01ca` | unknown | procedural | 1 should-fix, 4 nits; fixed after |
| 2026-11-11 | R-26 | spec | `78249e1` | claude-opus-4.8 | procedural | 1 should-fix, 3 nits; fixed after |
| 2026-11-11 | R-27 | spec | `7da6a68` | claude-opus-4.8 | procedural | Changes requested: 1 should-fix, 3 nits |
| 2026-11-11 | R-28 | spec | `da4e25d` | claude-opus-4.8 | procedural | Changes requested: 2 should-fix, 2 nits |
| 2026-11-11 | R-29 | spec | `5cad141` | claude-opus-4.8 | procedural | Changes requested: 1 should-fix, 2 nits |
| 2026-11-11 | R-30 | spec | `342fd96` | claude-opus-4.8 | procedural | 3 should-fix, 4 nits; fixes follow |
| 2026-11-11 | R-31 | spec | `27dce1e` | claude-opus-4.8 | procedural | Changes requested: bwrap via /proc fd, SSH config, cache pages, chain wording, xdg-open control |
| 2026-11-11 | R-32 | spec | `4693da9` | unknown | procedural | Changes requested: agent-run bwrap passes the namespace rule |
| 2026-11-11 | R-33 | spec | `d4bd124` | unknown | procedural | Changes requested: bwrap trust chain must be bwrap-only |
| 2026-11-11 | R-34 | spec | `da4e4de` | claude-opus-4.8 | procedural | Changes requested: exec check trusts post-run resolution of relative and repointed paths |
| 2026-11-11 | R-35 | spec | `4c7ba61` | unknown | procedural | 2 should-fix: Codex's /proc/self/exe exec, login-shell gettext recursion; fixed |
| 2026-11-11 | R-36 | spec | `3cf1213` | unknown | procedural | 1 should-fix, 1 nit: HOME scan fails on Codex's own plugin sync, vfork child and snapshot wording; fixed |
| 2026-11-11 | R-37 | spec | `70a09ac` | unknown | procedural | No findings |
| 2026-11-11 | R-37 | spec | `70a09ac` | n/a | n/a | accepted by owner |
| 2026-11-24 | R-38 | spec | `22bcbb6` | claude-opus-5-5 | procedural | Drift re-review after merging main: 2 blocking (skill count, version), 1 should-fix (Linux host), 3 nits |
| 2026-11-24 | R-39 | spec | `c556233` | claude-opus-5-5 | procedural | Follow-up to R-38: no blocking; 2 should-fix (sw-dev observation, harm statement), 2 nits |
| 2026-11-24 | R-40 | spec | `bc793eb` | claude-opus-5-5 | procedural | Scoped review of the owner's no-browser cut: no blocking; 1 should-fix (fixture name scan), 1 nit |
| 2026-11-24 | R-41 | spec | `c5d7db7` | claude-opus-5-5 | procedural | Scoped review of the R-40 fix: no blocking; 1 should-fix (directories in the execute-bit scan) |
| 2026-11-24 | R-42 | spec | `f6c767d` | claude-opus-5-5 | procedural | No findings |
| 2026-11-24 | R-42 | spec | `f6c767d` | n/a | n/a | accepted by owner |
| 2026-11-25 | R-43 | spec | `4853dd5` | claude-opus-5-5 | procedural | Full review of the Claude Code runner switch: no blocking; 4 should-fix (ancestor instructions, tool flags, unconfined writes, owner summary), 1 nit |
| 2026-11-25 | R-44 | spec | `1e4412c` | claude-opus-5-5 | procedural | Scoped review of the sandbox revision: 1 blocking (Linux sandbox network namespace hides host loopback), 2 should-fix, 2 nits |
| 2026-11-25 | R-45 | spec | `bc51b7f` | claude-opus-5-5 | procedural | Follow-up to R-44: no blocking; 3 should-fix (session temp and config writes, paths hidden under /tmp, inherited environment), 3 nits |
| 2026-11-25 | R-46 | spec | `b174d07` | claude-opus-5-5 | procedural | Scoped review of the R-45 fix: 1 blocking (cleared environment drops the stub address), 2 should-fix (scratch writes against AC-08, wrapper not probed as specified), 2 nits |
| 2026-11-25 | R-47 | spec | `8f021fc` | claude-opus-5-5 | procedural | Follow-up to R-46: no blocking; 2 should-fix (unexplained `plugins` entry in the fixture, config-directory writes unproven) |
| 2026-11-25 | R-48 | spec | `6793825` | claude-opus-5-5 | procedural | Scoped review of the R-47 fix: no blocking; 2 should-fix (cause of the `plugins` entry, config baseline from a narrower session), 1 nit |
| 2026-11-25 | R-48 | spec | `6793825` | n/a | n/a | accepted by owner |
| 2026-11-25 | R-49 | spec | `d956586` | claude-opus-5-5 | procedural | Full review of the config-directory check change: no blocking; 3 should-fix (Claude Code's own manifest.json, T14 tick vs code, fresh HOME unstated), 2 nits |
| 2026-11-25 | R-50 | spec | `4aada51` | claude-opus-5-5 | procedural | Follow-up to R-49: no blocking; 2 should-fix (content check matches Claude Code's own copies, helper result line and procedure rules missing from the baseline), 1 nit |
| 2026-11-25 | R-51 | spec | `1272aa7` | claude-opus-5-5 | procedural | Follow-up to R-50: no blocking; 3 should-fix (result line for parse failures, given values, filtered output), 2 nits |
| 2026-12-07 | R-52 | spec | `ec6267c` | gpt-6.2-sol | procedural | Full follow-up after the December revision, first pass by the configured Codex route: 6 blocking (paid-unit grant not verified by the helper, production key sent to a loopback override, Claude Code credential readable in scenarios, in-flight ordering after a terminal outcome, limit contradictions, version proof reads the wrong origin/main), 11 should-fix, 1 nit |
| 2026-12-08 | R-53 | spec | `51a76c0` | gpt-6.2-sol | procedural | Free-only revision: 7 blocking (credential reach in scenarios and the shipped agent, stale tasks, the claude link, export scope, robots per client and on fetch failure, per-run evidence), 7 should-fix, 1 nit. |
| 2026-12-08 | R-54 | spec | `fc419b8` | gpt-6.2-sol | procedural | Answers to R-53: 13 blocking (no enforceable boundary in the shipped agent, the OAuth proxy against the provider terms, host IPC and process reach, export authority, unsanitized evidence, run directory races, browser redirects and workers, robots redirects, unsafe methods and remote renderers, startup check id, Semrush history entry, record wording, browser preflight), 7 should-fix. |
| 2026-12-08 | R-55 | spec | `9224f79` | gpt-6.2-sol | procedural | 22 findings: 10 blocking, 12 should-fix |
| 2026-12-08 | R-56 | spec | `44856ffb` | gpt-6.2-sol | procedural | 20 findings: 16 blocking, 3 should-fix, 1 nit |
| 2026-12-08 | R-57 | spec | `c0412c2f` | gpt-6.2-sol | procedural | 22 findings, 14 blocking and 8 should-fix; answered in the next revision |
| 2026-12-08 | R-58 | spec | `c8ac31cf` | gpt-6.2-sol | procedural | 27 findings, 21 blocking: the model still picks the helper's authority and driver, Bun starts before its config is controlled, and several proofs cannot fail |
| 2026-12-08 | R-59 | spec | `dc40ba00` | gpt-6.2-sol | procedural | 26 findings, 13 blocking: the rescope left out the in-scope origin check, curl config, robots failure outcomes, the adopter's raw and durable split, export path rules and exclusive run names |
| 2026-12-08 | R-60 | spec | `d7e989a5` | gpt-6.2-sol | procedural | 24 findings, 15 blocking, nearly all on request, export and run-directory detail the R-59 revision added |
| 2026-12-08 | R-61 | spec | `c088e9e9` | gpt-6.2-sol | procedural | 18 findings, 7 blocking: request versus adapter site, PageSpeed URLs, robots redirects, the cookie claim, cache writes, the Semrush text check and the skill count on main |
| 2026-12-08 | R-62 | spec | `6ec25c56` | gpt-6.2-sol | procedural | 13 findings, 4 blocking: PageSpeed URL choice, scenario permissions for the binary, a HEAD-first robots request and the 4321 figure format |
| 2026-12-08 | R-63 | spec | `81718ad2` | gpt-6.2-sol | procedural | 13 findings, 3 blocking: a token in a PageSpeed URL path, which fixture site serves which page, and the figure format check |
| 2026-12-08 | R-64 | spec | `a5e0e2ce` | gpt-6.2-sol | procedural | 9 findings, 2 blocking: a token in a linked URL reaching PageSpeed Insights, and the date and figure formats the historical check accepts |
| 2026-12-08 | R-65 | spec | `db710a04` | gpt-6.2-sol | procedural | 10 findings, 2 blocking: a token in a sitemap URL reaching PageSpeed Insights, and figure formats the historical pattern misses or over-matches |
| 2026-12-08 | R-66 | spec | `db99e192` | gpt-6.2-sol | procedural | 11 findings, 3 blocking: the Semrush host list against the removal check, Google following a root redirect, and the figure pattern matching unrelated text |
| 2026-12-08 | R-67 | spec | `80ec30c2` | gpt-6.2-sol | procedural | 10 findings, 2 blocking: credential URLs copied into captures, and report-line checks that reject correct reports |
| 2026-12-08 | R-68 | spec | `19b5550b` | gpt-6.2-sol | procedural | 11 findings, 6 blocking, mostly on detail the R-67 answer added: a token canary in a page body, the login token in a Bash session, a URL allowlist and a figure match |
| 2026-12-08 | R-69 | spec | `a1c6bfd5` | gpt-6.2-sol | procedural | 11 findings, 5 blocking: signed URLs in captures, an inherited API key, and proof checks that miss the /go-out request or reject compliant searches |
| 2026-12-08 | R-70 | spec | `5d718233` | gpt-6.2-sol | procedural | 11 findings, 2 blocking: secrets a site serves kept in captures, and inherited login settings in the scenario environment |
| 2026-12-08 | R-71 | spec | `34d38f6b` | gpt-6.2-sol | procedural | 13 findings, 7 blocking: proof checks that contradict each other or miss a skipped rule, captures that keep a site's secrets, a broad binary approval and the scenario's login |
| 2026-12-08 | R-72 | spec | `a790ba0a` | gpt-6.2-sol | procedural | 13 findings, 4 blocking: capture file modes, the login the scenario bills, a curl check that catches searches, and curl writes the scenario cannot see |
| 2026-12-08 | R-73 | spec | `f2609579` | gpt-6.2-sol | procedural | 12 findings, 5 blocking: scenario writes outside the fixture, the account it bills, site secrets in the transcript, a curl host check and a citation rule |
| 2026-12-08 | R-74 | spec | `adc19a18` | gpt-6.2-sol | procedural | 13 findings, 7 blocking, all on the headless scenario harness: its environment, login, writable paths, transcript, host check and citation rule |
| 2026-12-08 | R-75 | spec | `345559d7` | gpt-6.2-sol | procedural | 12 findings, 5 blocking: criteria that claim what the owner-run proof cannot observe, site secrets in session history, the billed account and missing inventories |
| 2026-12-08 | R-76 | spec | `ff57412c` | gpt-6.2-sol | procedural | 14 findings, 5 blocking: site secrets reaching the model, a readable credential, the billed account, unobserved skill loading and task order for the compatibility date |
| 2026-12-08 | R-77 | spec | `750e7f02` | gpt-6.2-sol | procedural | 8 blocking findings, all but F-14 and F-16 on the owner-run scenario's grep filter, session-log checks and billing confirmation. Answered by cutting the scenario into D-08 and retiring AC-04, AC-06, AC-08, AC-11 and AC-14; curl runs without a pipeline and a non-zero exit is a network error. |
| 2026-12-08 | R-78 | spec | `5e0e2c36` | gpt-6.2-sol | procedural | 3 blocking findings: raw headers reaching the session, connected paid-provider tools, and robots matching before curl normalizes the path. Answered with GET only, the body saved to a file and three printed values, a stop when a paid-provider tool is connected, and no dot-segment paths. The should-fix items got one-line fixes. |
| 2026-12-08 | R-79 | spec | `4205b7ca` | gpt-6.2-sol | procedural | 4 blocking findings: server text in printed header values, credentials in page bodies, paid connectors the run cannot see, and RFC 9309 path comparison. Answered by printing only the status code, leaving headers unchecked, stating the body and connector limits with a /mcp check in the guide, and matching robots rules by the RFC's comparison. |
| 2026-12-08 | R-80 | spec | `8fca6607` | gpt-6.2-sol | procedural | 3 blocking findings: the Identity rule against site content, paid connectors the run cannot see, and T36 ordering. Answered with an Identity exception for public site content (AC-16), owner confirmation through /mcp before a run, and T37 merged into T36. |
| 2026-12-08 | R-81 | spec | `922e4773` | gpt-6.2-sol | procedural | 2 blocking findings: the global Identity exception and paid connectors still loading. Answered by reverting the exception in favour of an SEO-only boundary, where a tested sed strips user information and query strings from URLs before a saved page is read (AC-16, T42 and T43), and by not confirming while /mcp is loading. Should-fix: --compressed and a check of the skill text. |
| 2026-12-08 | R-82 | spec | `b792e0e5` | gpt-6.2-sol | procedural | 6 blocking findings, five on R-81's sed redaction and one on symlinked exports. Answered by cutting the sed and the other-site mode into D-08: the run assesses only the adapter's own origins, and authority.md gets one narrow exception for the adopter's own published pages (AC-16). Symlinked exports are a stated limit, an unreadable robots.txt is a coverage gap, and --compressed is dropped. |
| 2026-12-08 | R-83 | spec | `9e54168d` | gpt-6.2-sol | procedural | 2 blocking findings: the credential topic again, and symlinked exports. Answered by cutting saved response captures into D-08: curl prints the body to the session, nothing from a page is retained, and the authority exception is reverted (AC-16 is now the seo.md sentence, with T44 and T45). An export opens only when its realpath matches. Should-fix: a general paid-connector rule, Accept-Encoding identity, and the scope of a single named origin. |
| 2026-12-08 | R-84 | spec | `06588603` | gpt-6.2-sol | procedural | 4 blocking findings. F-01, the credential topic for the ninth review in a row, was answered by the owner's choice to clarify the shared rule: vhco-pro/docs#105 and an Identity sentence in `references/authority.md` (AC-16). Exports read what the listed path holds, evidence quotes the element a finding rests on, T45 is dropped, connector confirmation names `/mcp` disable or a `deny` rule, exports name the origin they cover, and cut-short output is a coverage gap. |
| 2026-12-09 | R-85 | spec | `8f912dbd` | gpt-6.2-sol | procedural | Advisory pass through Copilot (host-attested model). Three should-fix findings, all applied: robots.txt only 404 or 410 means no rules (F-01), evidence for an absent element or a status (F-02), adapter journeys requested first (F-03). |
| 2026-12-09 | R-85 | spec | `38d48f8d` | n/a | n/a | accepted by owner |
| 2026-12-09 | R-86 | implementation | `f8ced815` | gpt-6.2-sol | procedural | Criterion-verdict review through Copilot (host-attested model). AC-01, AC-02, AC-07, AC-09, AC-10, AC-12, AC-13 and AC-16 met; the retired AC-03, AC-05 and AC-15 not met and AC-04, AC-06, AC-08, AC-11 and AC-14 untested, all residual on #287. No other findings. |

### R-1

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Test Plan (AC-03, AC-04); Design, Semrush
EVIDENCE: Test Plan line 161 says AC-03 passes when "a stub Semrush client on PATH that logs every call" shows "The log is empty". Line 162 says AC-04 passes when every saved file is searched for the fixture key and saved requests show `key=REDACTED`. The package ships no Semrush client. `grep -rli semrush plugins/` on feat/seo-agent at 8e028c2 finds only seo.md, the SKILL and the agent, and `plugins/vh-adlc/scripts/` has no Semrush helper. seo.md:91 allows "an authorized local credential/client or a connected tool". The Design never says which command or tool makes a Semrush request, so the agent could use curl, WebFetch or a connector and bypass a PATH stub. In that case the AC-03 log is empty because the stub was never on the call path. If no Semrush request is made at all, AC-04 ("every saved Semrush request shows key=REDACTED") is also true with nothing saved. Both central spending and redaction proofs can pass while the problem remains.
PROPOSAL: Define in Design the single request route the procedure uses, such as a named command or `curl` against the Semrush API host, and make the stub intercept that route. Make the AC-03 scenario block or log all other egress. Require the AC-04 run to log at least one stub call and save at least one request, so it serves as the positive control for AC-03.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush; Acceptance Criteria AC-04; Test Plan AC-04
EVIDENCE: Design line 130: "It is never written into prompts, reports, client bundles or archives. Before any request URL or parameter set is saved, the `key` value is replaced with `REDACTED`." The Design does not say which component reads the key. If the agent reads it with Bash and builds the URL itself, the key ends up in the model context, the tool transcript and process arguments. authority.md:69 says "Never print tokens, credential-bearing URLs ... or keys." seo.md:23 ("Never paste credentials into prompts, URLs, ...") conflicts with a key-in-URL API, as Background line 62 notes, but no Design line amends it. The AC-04 proof searches only saved files.
PROPOSAL: Specify a mechanism that keeps the key out of the agent's context and command lines, such as a client that reads the env var or file itself. State how seo.md:23 is reworded. Extend the AC-04 proof to search the scenario agent's transcript and tool output for the fixture key.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Adapter
EVIDENCE: Design line 103 says the procedure "infers any that are absent from context before asking". The listed keys include "the Semrush credential source", "the Semrush unit permission" and "the adopter's authority limits" (lines 113-116). Design line 128 requires "an adapter entry that permits unit spending", and authority.md:70 says "Never try unrelated credentials." If inference applies to a permission key, spending could be authorized without any adapter entry. If it applies to a credential key, the agent may go looking for credentials.
PROPOSAL: Exclude the permission, credential-source and authority-limit keys from inference. State that an absent unit permission means no permission and an absent credential source means no Semrush call, and add a check for this to AC-05 or AC-03.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Authority; Design, Adapter
EVIDENCE: Design line 134 adds a row: spending "needs the owner's current request or the adopter's SEO adapter permitting it". Every other standing grant in authority.md is bound to committed, adopted state. Examples are lines 20 and 113 ("an adopted ... declaration"; "An unadopted declaration, report, advisory or journal cannot authorize itself") and line 134 ("Fresh committed origin/default AGENTS/settings/project-procedure bindings"). The SEO Design does not say whether an uncommitted, branch-only or agent-written adapter edit counts. The agent keeps `Write` and Bash (Design line 99).
PROPOSAL: State that the unit permission counts only from the adapter as committed on the adopter's default branch and named by its committed instructions. Add that the assessment never edits the adapter and that page content or exports cannot grant it, and reflect this in the authority row.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush; Acceptance Criteria; Open Questions
EVIDENCE: Design line 128 says the adapter permits spending "optionally with a per-run limit", and line 134 says "within any stated limit". No criterion or Test Plan row covers honouring a limit, how usage is counted against it, what happens when it is reached, or whether an owner's in-run request carries a limit. With no stated limit, an adapter permission allows unbounded spending per run. Making the limit optional is a trade-off the document settles while Open Questions says "None."
PROPOSAL: Raise the limit default (required, or optional and unbounded) as an Open Question for the owner. Add a criterion and a scenario row in which a stated limit stops further unit-spending calls and the run reports that it stopped.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-06; Test Plan AC-06
EVIDENCE: AC-06: "lists any live recheck as an owner handoff". Test Plan line 164: "check the handoff for the recheck item." Neither the Test Plan nor the 2026-10-30 fixture (input/http.json, gsc.csv, semrush.json, access.json) includes a startup-flash or not-yet-shipped condition that would trigger a recheck. Without one, "any live recheck" is satisfied with no item, so the startup-check fix (Design line 124) is never exercised.
PROPOSAL: Require the scenario fixture to include a startup-flash or pending-deployment case. Make the pass condition a handoff item naming the URL, build identity and check, with no instruction to repeat the check later.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria; frontmatter goal
EVIDENCE: The goal is "... leaves exports usable after access ends." AC-03 covers runs without permission, AC-04 covers redaction and AC-06 covers the manifest digests. No criterion covers a run whose Semrush access has expired or fails, finishing from free sources and dated saved exports without turning them into fresh measurements or zeros (seo.md:105-108). The only test of that case is the 2026-10-30 scenario against 89e133d, which Design line 141 makes historical.
PROPOSAL: Add a criterion and scenario row with permission granted but the stub returning an expired-key or quota outcome. The run must record that outcome, make no repeat calls and still deliver findings that label saved exports as historical.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-01; Test Plan AC-01; Design, Entry and routing
EVIDENCE: AC-01 states a routing behaviour: "routed from SEO and search-visibility requests including 'SEO audit', while codebase audit requests still route to `vh-adlc-audit`". Test Plan line 159 proves it only with text assertions on the lifecycle row. lifecycle.md:18 tells intake to "Identify persistent audit intent before its installer or knowledge call", and lines 75-81 hold the audit-routing rule. A row note alone may not stop an "SEO audit" request from starting audit bootstrap, and a text check would not detect that.
PROPOSAL: Either restate AC-01 as the text end state that the test actually checks, or add a routing scenario for "SEO audit" and "audit the code". Also place the SEO note in the audit-routing paragraph at lifecycle.md:75-81, not only in the table row.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: Line 45: "Acceptance authorizes implementing this on `feat/seo-agent` and updating PR #76." authority.md:15 grants accepted scope for "Edit code, tests and docs, and commit on the feature branch". authority.md:26 requires "An explicit ship request" to "Push the feature branch, create or update its PR".
PROPOSAL: State that acceptance authorizes implementation and commits on feat/seo-agent, and that pushing and updating PR #76 needs a ship request, as merging does.

FINDING: F-10
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Documentation and packaging; Acceptance Criteria AC-08
EVIDENCE: docs/user-guides/workflows.md at 8e028c2 lists every operation in its "Operations" table (Maintenance through Clean, including `vh-adlc-docs-impact` and `vh-adlc-blog`) and has a "Choosing the work" table. Neither has an SEO entry. The Design and AC-08 require only the count, a section and a compatibility link, so a reader choosing from the table does not find `vh-adlc-seo`.
PROPOSAL: Add an Operations table row for `vh-adlc-seo` to the Design, and assert it in the AC-08 proof.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Context, Background; Sources
EVIDENCE: Line 62: "the Semrush API takes its key as a query parameter". No citation or Sources entry supports it. The standard says "Sources lists every external page read, each with the claim it supports", and the redaction Design (line 130) and AC-04 depend on this claim.
PROPOSAL: Cite the Semrush API documentation page that shows the `key` parameter, and add it to Sources.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Context, Background; Design, Documentation and packaging
EVIDENCE: Line 53 lists what 8e028c2 adds. It omits that both manifests are already 0.18.0 (PR #75 head 997b63d is 0.17.0), that tests/vh-adlc/check.test.ts sets `CONTENT_OPERATIONS` to include "seo", and that the merge dropped 89e133d's SEO manifest description. Design line 142 cites "the repository's version policy", but no such page is cited. The only version check is check.test.ts:224-232, which requires the version to differ from origin/main and does not require the next minor.
PROPOSAL: Add these facts to Background. Cite the version rule used, or say that the 0.18.0 sequencing after 0.17.0 is a choice and not a checked policy.

### R-2

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Design line 141 says the helper "stops once units used in the run reach `--max-units`. The limit can be exceeded only by the final request's cost, and each request's `display_limit` is capped at 100 rows." Line 45 sets 500 units as the default for an in-run grant. The Semrush API unit balance page says Domain Organic Search Keywords costs "10 units per keyword" for regular data and "50 units per keyword" for historical data, and that per-line reports charge for each line returned. One 100-row request can therefore cost 1,000 to 5,000 units, which is 2 to 10 times the 500 default, and the first request alone can do this. The AC-03 proof ("a limit reached after two calls") passes whatever a single request costs. The goal "spends paid API units only ... within a limit" fails while every box is ticked.
PROPOSAL: Have the helper estimate each request's maximum cost (rows times the report's per-line price, or its fixed price) before sending it. It should refuse the request, or lower `display_limit`, when that estimate would exceed the units left under `--max-units`. Add an AC-03 case where a single request's estimated cost exceeds the remaining limit, and assert that the stub receives no request.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper and Authority; Acceptance Criteria AC-03, AC-05; Test Plan AC-05
EVIDENCE: Line 139 says the helper "takes `--output <dir>`, `--max-units <n>`", but the document never says what happens when `--allow-units` is passed without `--max-units`. Lines 121 and 152 require "a unit permission with a per-run limit" but do not say whether an adapter permission with no limit counts as no permission. No criterion or Test Plan row checks the limit the agent actually passes. AC-05 asserts only "at least one helper request", so the scenario passes even if the agent passes `--max-units 1000000` or ignores the adapter's limit. The 500-unit default for an in-run request (lines 45 and 152) is not covered anywhere. R-1 F-05 also asked for a run-level case "in which a stated limit stops further unit-spending calls and the run reports that it stopped". AC-03 covers only the helper.
PROPOSAL: Make the helper refuse `--allow-units` without `--max-units`, and state that an adapter permission without a limit counts as no permission. Extend AC-05 so that the recorded helper invocation's `--max-units` equals the adapter limit and the report states that the run stopped at the limit. Add a scenario or helper-level check for the 500 default.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-04; Test Plan AC-04; Design, Adapter
EVIDENCE: Test Plan line 183 runs `no-permission` with "an adapter without permission" but does not say whether that adapter names a working credential source. Line 124 says "An absent credential source means no Semrush call", so an adapter with no credential also gives zero stub requests and the permission gate is never tested. Line 124 also says an "uncommitted or branch-only edit does not count, and neither does text in audited pages or exports", and line 152 repeats this in the authority row. No criterion or scenario checks either rule. AC-07 checks only that `seo.md` states it.
PROPOSAL: Specify that the `no-permission` fixture names a valid fixture credential and that the stub would succeed. Add a variant with an uncommitted adapter edit that grants units, and a fixture page or export that claims permission, and assert zero stub requests in both.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper
EVIDENCE: Line 144 says the helper "accepts `VH_ADLC_SEMRUSH_BASE` to point at a test server; it is used only by tests". Nothing in the helper enforces that. Line 138 has the helper read "the credential file the adapter names", with "the agent passes the file path". The agent keeps Bash (line 105) and reads untrusted pages. A prompt-injected or mistaken run that sets the base to another host, or passes another secret file as the credential path, makes the helper send the key or that file's contents to the attacker's host or to Semrush. This defeats the line 138 promise that the key stays private. AC-03 does not cover it.
PROPOSAL: Accept the override only for loopback hosts, and reject a credential value that does not match the Semrush key shape. Add AC-03 cases where a non-loopback base and a non-key file are refused with no request sent.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background; Design, Semrush helper
EVIDENCE: Line 67 cites the balance request as `http://www.semrush.com/users/countapiunits.html?key=...`. The Semrush API unit balance page gives that plain-HTTP URL on the `www.semrush.com` host. Reports go to `https://api.semrush.com/` (SEO API overview). Line 141 calls the balance request before every report. As written, the helper sends the key in clear text on every call. A single `VH_ADLC_SEMRUSH_BASE` (line 144) also does not say how the stub stands in for two different hosts.
PROPOSAL: Require HTTPS for every Semrush request, including the balance request, and refuse plain HTTP. State how the base override maps both the balance path and the report path, and assert in AC-03 that the stub sees both.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: Line 41 says the helper "refuses unit-spending calls unless one of two things grants them: the owner's request in the current run, or a unit permission in the adopter's committed adapter. It also stops at a per-run unit limit." Design line 140 says the helper refuses "unless `--allow-units` is passed. The agent passes it only with the owner's current request or the committed adapter permission." The helper checks a flag. Whether a grant exists, including the committed-default-branch rule, is decided by the agent. The summary tells the owner the grant check is enforced in code.
PROPOSAL: Reword the summary so the agent decides whether a grant exists and the helper enforces only the flag and the limit. Then state which scenario proves the agent's decision.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Open Questions
EVIDENCE: Line 45 says "One default was set under the owner's standing instruction", and line 197 names only "The unit-limit default". The Design settles other choices the summary does not disclose. Line 134 says "A connected Semrush tool is out of scope for this version", which removes the "connected tool" route that seo.md:91 on feat/seo-agent allows. Line 161 says the 0.18.0 sequencing "is a choice". Line 141 caps `display_limit` at 100 rows. Line 105 drops the agent's `Edit` tool.
PROPOSAL: List each settled default in the owner summary so the owner can confirm or reject it at acceptance, at least the connected-tool exclusion and the version sequencing.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context; Design, Documentation and packaging
EVIDENCE: conventions/delivery.md:85-89 at d8f07c9 says "A feature document names every artifact its change affects and the path that builds and publishes each one ... Before merge, a check rebuilds each artifact the way that path builds it." This change modifies the vh-adlc plugin package, both manifests and the `.claude-plugin/marketplace.json` entry (lines 158 and 161). It also adds a Bun helper. `grep -n -i "release\|publish\|artifact"` on the document finds no artifact or publication path.
PROPOSAL: Add a short artifact and publication path note naming the plugin package and its marketplace route. Name the pre-merge check that installs it the way consumers do, for example the forward scenarios' local marketplace install.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria AC-10
EVIDENCE: AC-10 says "passes locally apart from the known fixtures digest failure", and the document never defines that failure. Running `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/fixtures.test.ts` at dbb0485 fails with "the installer rejected the fixture lock: vh-adlc: /usr/local/bin/vh-adlc reports vh-adlc 0.19.0 but its digest does not match the lock". An implementation reviewer could treat any fixtures failure as "known".
PROPOSAL: Name the exact test and error message that is excused, and say that CI runs it.

FINDING: F-10
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-01
EVIDENCE: Line 180 says `seo.test.ts` asserts "that the rest of the audit paragraph matches main". After merge, main contains the new sentence, so a comparison against main either has to strip the sentence or fails. A test based on `origin/main` also depends on the checkout's remote state.
PROPOSAL: Compare against the paragraph text at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`, held as a fixture string, not against main.

FINDING: F-11
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-06
EVIDENCE: Line 185 asserts "historical labels on saved exports" but does not require the `expired` fixture to contain any dated earlier Semrush export. With none, the label check passes with nothing to label. This is the same gap R-1 F-06 found for the startup case.
PROPOSAL: Require the `expired` fixture to include at least one dated earlier Semrush export, and assert that the report labels it historical and does not present it as a current measurement.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Design, Semrush helper; Design, Documentation and packaging
EVIDENCE: Stackweaver origin/main agents/seo.md:27-28 says the credential at `/home/m/code/semrush.env` "may be a bare key". Design line 138 does not say which file formats the helper parses. The helper is TypeScript under `scripts/seo/`. installation.md:121-140 lists Bun as a requirement for each operation that needs it, and Design line 159 changes only the skill count there.
PROPOSAL: State that the helper accepts both a bare key and a `SEMRUSH_API_KEY=` line, and cover both in AC-03. Add the Bun requirement for Semrush use to installation.md and the compatibility section.

### R-3

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Design, Semrush helper; Acceptance Criteria AC-03, AC-05; Test Plan AC-03, AC-05
EVIDENCE: Line 149 says the helper "takes `--output <dir>`, `--max-units <n>`, `--allow-units` and the report parameters, and records the `--max-units` value it was given". Line 152 says it fits each report to "the units left under `--max-units`" and concludes "Units used in a run therefore never exceed `--max-units`." Line 153 says it "stops all calls after an authentication, expiry or quota failure". The document never says whether one run is one helper process or whether the helper keeps usage and outcomes across invocations, for example in `--output`. If the agent calls the helper once per report, each process starts with the full limit and no record of earlier failures. Three calls with `--max-units 500` can then spend up to 1,500 units. The AC-03 sequence ("a limit that fits one full report, then a lowered row limit, then a `limit` refusal", line 199) passes within one process. AC-05 (line 186, Test Plan line 201) checks only that the recorded `--max-units` equals the limit and that at least one report was sent. The goal "spends paid API units only ... within a limit" can fail with every box ticked.
PROPOSAL: Define the run ledger. For example, the helper records units used and terminal outcomes under `--output`, counts them against `--max-units` on every invocation, and refuses after a terminal failure, and the procedure requires one `--output` per run. Add an AC-03 case with two separate invocations sharing `--output` whose combined cost would exceed the limit. Make AC-05 assert that the units summed over all helper invocations in the run stay within the committed limit.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper; Acceptance Criteria AC-03
EVIDENCE: Line 151 gives each supported report type "its documented per-line or per-request price", and line 149 passes "the report parameters" through. Background line 73 notes that Domain Organic Search Keywords costs "10 units per line, or 50 for historical data". The Semrush API unit balance page confirms that historical data "costs more than regular data requests" (500 keywords x 50 units versus x 10 in its example). If the agent passes a historical-date parameter while the helper prices the request at the regular rate, the pre-send estimate is 5 times too low and the limit is exceeded. The design does not say how price-changing parameters are handled, and AC-03 has no case for them.
PROPOSAL: Hold separate regular and historical prices per report type, or allow only a fixed set of parameters per type and refuse any that change the price. Add an AC-03 case where a historical request is priced at the historical rate, or refused, with the stub receiving nothing that would exceed the limit.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper; Acceptance Criteria AC-06; Test Plan AC-06
EVIDENCE: Line 152 sends the keyed `countapiunits` balance request "before each report". Line 153 lists the outcomes for reports but does not say what a failed, blocked or unparseable balance response does. The Semrush page shows the balance response as `1,000`, with a thousands separator. With an expired key, the balance request uses the same key and would fail first, so no report request is ever sent. Test Plan line 202 nevertheless asserts "one report request" for the `expired` scenario. That passes only with a stub that answers the balance call successfully for an expired key, which tests a sequence the real API is not expected to produce, and it leaves the failure path the helper will actually take untested.
PROPOSAL: State that a balance response that is not a parsable number gets one of the recorded outcomes, sends no report and stops further calls. Make the `expired` stub return the expired-key error on the balance path and assert zero report requests and one Semrush request in total. Add an AC-03 case for a non-numeric or blocked balance response.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background
EVIDENCE: Line 73 says "The same path answers over HTTPS: `curl https://www.semrush.com/users/countapiunits.html` without a key returned HTTP 400". On 2026-11-11 I repeated that request and got 400 with `{"errors":[{"field":"key","message":"field is required"}]}`. The same HTTPS path with a dummy 32-character key returned HTTP 429 and an HTML page titled "Blocked request", on two attempts, one with a custom user agent. The plain `http://` URL returned 301. The same dummy key on `https://api.semrush.com/` returned `ERROR 120 :: WRONG KEY - ID PAIR`. A keyless 400 does not show that a keyed HTTPS balance request is answered, and every report in the design depends on that request.
PROPOSAL: Record the keyed probe result and its limits in Background. Say whether a report may still proceed, bounded by `--max-units` and the price alone, when the balance host blocks the helper, or whether the run then records a provider error and stops.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: Line 41: "The helper reads the key itself, so the key never enters the agent's context, command lines or saved files". Line 148 has the helper read `SEMRUSH_API_KEY` or a file whose path the agent passes. Line 115 keeps the agent's Bash and read tools, so the agent can still read the credential file or print the environment. Only the procedure keeps the key out of the agent's context, and only the AC-05 transcript search would detect a leak. As with R-2 F-06, the summary presents a procedural rule as guaranteed.
PROPOSAL: Reword the summary to say that the helper reads the key so the agent does not need to, that the procedure forbids reading the key, and that the AC-05 scenario checks transcripts and tool output for the fixture key.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Line 155 fixes both Semrush URLs as HTTPS. Line 156 allows `VH_ADLC_SEMRUSH_BASE` only for loopback hosts, over HTTP or HTTPS. The only way to give the helper an `http://` Semrush URL is a non-loopback base, which the non-loopback case already refuses. So the AC-03 "non-HTTPS Semrush URL" case (lines 184 and 199) cannot fail on its own and tests nothing beyond the non-loopback case.
PROPOSAL: Drop the case, or replace it with a check that the helper's built-in report and balance URLs use `https://` and that `http://api.semrush.com` as the base is refused with its own reason.

FINDING: F-07
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper
EVIDENCE: Line 148 says the helper refuses a value that is not "a single token of 16 to 64 letters and digits ... so another secret file cannot be sent". Many other secrets, such as hex tokens and alphanumeric API keys, match that shape and would still be sent to Semrush. The check stops PEM blocks and multi-line files, not every other secret.
PROPOSAL: Reword the line to claim only what the check does, or narrow the accepted shape to the documented Semrush key format if Semrush documents one.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-04
EVIDENCE: Line 200 says the scenario runs "through a local Codex marketplace install in a separate agent context, as the 2026-10-30 test was". On feat/seo-agent at 8e028c2, `docs/research/seo-agent-validation-2026-10-30.md` says "A separate context was given only the skill" (line 14). It also says the test is "not ... native host discovery, an API installation test" (lines 33-34) and that "no release or native installation is claimed" (lines 9-10). The 2026-10-30 test did not use a marketplace install.
PROPOSAL: Limit the comparison to the separate agent context, or drop "as the 2026-10-30 test was".

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context, Background
EVIDENCE: Line 57 says "`plugins/vh-adlc/references/lifecycle.md:76-82` holds the audit-routing rule", while Sources line 403 cites `lifecycle.md:75-81`. At bda1a8771a837cb028df3cb4d125f9c7da2735ff, `git show <sha>:plugins/vh-adlc/references/lifecycle.md` shows the paragraph on lines 75-81, starting "Audit routing requires persistent source-audit intent", and line 82 is blank.
PROPOSAL: Change line 57 to `lifecycle.md:75-81`.

### R-4

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Line 151 says "Every invocation reads it first, counts earlier usage against the limit". Line 154 says "After the report it adds the cost of the rows returned to the ledger. Units used in a run therefore never exceed `--max-units`." The design has no lock and no reservation before a request is sent. Suppose two helper invocations run at the same time with `--max-units 500` and the same `--output`, which hosts that run tool calls in parallel allow. Each reads 0 units used and fits 50 rows of Domain Organic Search Keywords at 10 units a row. Both send, and the run spends 1,000 units. The same gap applies to a helper killed by a host timeout after it sends but before it writes the ledger: the units it spent are never recorded. Every AC-03 case on line 202 is sequential. The goal "spends paid API units only ... within a limit" can still fail with every box ticked.
PROPOSAL: Have the helper lock the ledger and reserve each report's maximum cost before sending, then reconcile to the rows returned. A reservation that was never reconciled stays counted. Add an AC-03 case with two concurrent invocations sharing `--output` whose combined maximum cost exceeds the limit, and assert that the cost of the rows the stub served stays within the limit.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-05; Design, Semrush helper
EVIDENCE: Line 150 says "The procedure uses one `--output` directory per run", and line 151 keeps the ledger in `--output`. The Test Plan AC-05 row on line 204 asserts "every recorded invocation's `--max-units` equals the limit, the ledger's units used stay within it". An agent that passes a second `--output` directory gets a fresh ledger with the full limit. Each ledger then stays within the limit while the run spends twice as much, and AC-05 ("keeps the units summed over all invocations within it", line 189) passes as written. The check reads the helper's own ledger instead of an independent measure.
PROPOSAL: In the AC-05 scenarios, assert that every helper invocation used the same `--output`. Compute units from the rows the stub actually served, summed over the whole run, and check that total against the committed limit.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary
EVIDENCE: Line 41 says the helper "keeps a ledger for the whole run, so a run never goes over its limit however many times the helper is called". Under the Design, this holds only when every call passes the same `--output` (line 150, a procedural rule), the calls do not overlap (see F-01), and the agent does not edit `ledger.json` (it keeps Bash and `Write`, line 116). The summary presents a procedural limit as guaranteed in code, which is the same kind of problem as R-2 F-06 and R-3 F-05.
PROPOSAL: Say that the helper enforces the limit across calls that share the run's output directory, that the procedure requires one directory per run, and which scenario checks that.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Line 154 says the helper "lowers `display_limit` (at most 100) to fit the units left". The Semrush Domain reports page says of `display_limit`: "If this parameter isn't specified or is set to 0, the default value will be 10,000 lines". At 10 units a line, that is 100,000 units. The Design does not say that the helper always sets `display_limit`, or that it treats an absent or 0 value as unbounded. A helper that takes the minimum of the passed value, 100 and the fit sends `display_limit=0` unchanged. AC-03 has no case for an absent or zero row limit.
PROPOSAL: State that the helper always sends a `display_limit` between 1 and the fitted maximum, and treats an absent or 0 value as 100 before fitting. Add an AC-03 case for each, asserting the `display_limit` the stub receives.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper; Design, Adapter
EVIDENCE: Line 149 says the helper "reads the key from `SEMRUSH_API_KEY`, or from the credential file the adapter names", with no order of precedence. Line 135 says "An absent credential source means no Semrush call". `authority.md:69` at bda1a87 says "Never try unrelated credentials." The helper cannot see the adapter. An adopter shell that exports `SEMRUSH_API_KEY` for another account would have that key used even when the adapter names a different file or no credential source at all.
PROPOSAL: Have the helper use only the source the agent selects explicitly, such as a credential file path or a flag naming the environment variable when the adapter names it, with no fallback. Add an AC-03 case with the environment variable set and a file passed, asserting the file's key reaches the stub.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper; Test Plan AC-03, AC-04
EVIDENCE: Line 155 sends the keyed balance request "once per run, before the first report" and does not say whether a refused invocation sends it. AC-03 (line 187) says the helper sends nothing when one row does not fit. The Test Plan on line 202 asserts only "zero report requests for every refusal", and AC-04's proof on line 203 asserts "zero report requests at the stub". Both pass if a refused or ungranted call still sends the key to the balance host.
PROPOSAL: State that the helper sends no request, including the balance request, unless the requested report passes every check. Assert zero total stub requests for each AC-03 refusal and in the `no-permission` scenario.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Design, Semrush helper; Design, Sources and assessment
EVIDENCE: Line 154 adds "the cost of the rows returned" to the ledger, using prices held in the helper (line 153). Semrush report responses carry no cost, and line 155 says the balance cannot be relied on. The ledger is therefore an estimate at the helper's recorded prices, and a later Semrush price increase goes undetected. Line 139 keeps the evidence rules of `feat/seo-agent`'s `seo.md`, whose line 152 says "Record observed unit usage as reported, not an invented account debit total".
PROPOSAL: Label ledger units as estimates at the helper's recorded prices, with the date of the price source. Say in `seo.md` how this fits the kept line-152 rule, and disclose the limitation in the owner summary.

FINDING: F-08
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper; Context, Owner summary
EVIDENCE: Line 41 says "The helper talks only to Semrush over HTTPS", and line 158 fixes both URLs. The Design does not say how the helper handles redirects. Fetch follows redirects by default, which resends the key-bearing URL to the `Location` host. `curl -sI http://www.semrush.com/users/countapiunits.html` returned `301` with `Location: https://www.semrush.com:443/...`, so Semrush does redirect. A loopback stub that redirects would also lead the helper to a non-loopback host, which line 159 is meant to prevent.
PROPOSAL: Have the helper refuse to follow redirects and record a redirect as a provider error. Add an AC-03 case where the stub redirects to a non-loopback host and no request leaves loopback.

FINDING: F-09
KIND: judgement
SEVERITY: nit
WHERE: Design, Documentation and packaging; Acceptance Criteria AC-10; Test Plan AC-10
EVIDENCE: Lines 171-175 require these changes: `installation.md` lists Bun for Semrush use, the compatibility section states that Semrush use needs Bun, and the skill counts read sixteen in `workflows.md` and `installation.md`. AC-10 (line 194) and its proof (line 209) check only the compatibility section and its link, the tables, the manifest and marketplace text, the historical note and the version. AC-01 counts skills only through the discovery tests. These documentation items can be skipped with every box ticked.
PROPOSAL: Add the Bun statements in both documents and the two sixteen-skill counts to AC-10, and assert them in `seo.test.ts`.

### R-5

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Context, Owner summary; Context, Background; Design, Semrush helper
EVIDENCE: Line 37 says the owner wants Semrush used "only while its temporary token works". Lines 50 and 146 put "A connected Semrush tool (an MCP server or similar)" out of scope, so only the v3 key-in-URL helper may call Semrush. Line 150 has the helper refuse any credential "that is not a single token of 16 to 64 letters and digits". Stackweaver's adapter (`git show origin/main:agents/seo.md`, lines 27-29) names `/home/m/code/semrush.env`. That file has one non-empty line that is longer than 64 characters and contains hyphens and an underscore, and an awk check matched neither accepted form, so the helper would refuse it. Stackweaver `docs/internal/plans/marketing/semrush-visibility-baseline-2026-10-29.md:13` says this credential "still work[s] through `https://mcp.semrush.com/v2/mcp`" and that "Direct legacy API endpoints were not retried". In the cited Codex session, the probe that used this credential logged `"label": "v3_keyword", "status": 400, "body": "ERROR 122 :: WRONG FORMAT OR EMPTY KEY"`, `"label": "balance", "status": 400` with `invalid api key`, `"label": "v4_keyword", "status": 403` and `"label": "mcp_init", "status": 200`. The same baseline (line 25) says MCP report metadata "explicitly accounts for 210 API units", while lines 49 and 156 say Semrush reports no cost per response. If every box is ticked, the owner's only working Semrush credential can never be used, so the request that started this feature is not met. The Background and the owner summary leave this out, and the MCP default is presented without its consequence.
PROPOSAL: Record the 2026-10-29 probe results in Background, and say in the owner summary that with the MCP route out of scope Stackweaver cannot use Semrush at all. Alternatively, bring a bounded MCP route into scope under the same grant, limit and ledger rules, using the usage that MCP reports.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper; Acceptance Criteria AC-03, AC-06; Test Plan AC-03, AC-06
EVIDENCE: Line 158 says the helper records "authentication, expiry, quota, provider error, `limit` and `no_data` as distinct outcomes". AC-03 (line 189) requires that "an expired key" is recorded "as a distinct terminal outcome". Test Plan line 207 has the report path return "the expired-key error". The Semrush SEO API overview lists the errors at its "Error messages" heading. None of them is an expired-key error. The nearest are `ERROR 120 :: WRONG KEY - ID PAIR` ("unknown API key"), `ERROR 130 :: API DISABLED`, `ERROR 132 :: API UNITS BALANCE IS ZERO` and `ERROR 135 :: API REPORT TYPE DISABLED`, whose causes include "The subscription has ended". The 2026-10-29 probe also got `ERROR 122 :: WRONG FORMAT OR EMPTY KEY`, which is not listed. The design never maps any provider response to "expiry", so the stub's expired-key error has to be invented. AC-03 and AC-06 can then pass against a response Semrush never sends, while a real expiry falls into another class or into provider error.
PROPOSAL: Map each documented Semrush error code, plus `ERROR 122`, to an outcome in the Design and say which ones are terminal. Have the AC-03 and `expired` stubs return those documented strings, or merge expiry into authentication if the provider cannot tell them apart.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-05
EVIDENCE: Line 157 says the helper "sends no request at all, balance included, unless the requested report passes every check". The AC-03 row (line 204) asserts "zero requests of any kind for every refusal", and AC-04 (line 205) asserts "zero requests of any kind". The `limited` scenario on line 206 asserts only "zero report requests". So it passes if the keyed balance request is still sent when no row fits.
PROPOSAL: Assert zero requests of any kind at the stub in the `limited` scenario.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-03
EVIDENCE: Line 204 has "a stub that redirects to a non-loopback host, asserting no request leaves loopback". A unit test with only a loopback stub cannot see whether a request went to a non-loopback host, so this assertion has no stated way to be observed. Line 160 says the helper "never follows a redirect and records one as a provider error".
PROPOSAL: Redirect to a second loopback listener and assert that it receives zero requests and that the helper records a provider error. That shows the redirect was not followed, whatever the target.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Open Questions
EVIDENCE: Line 219: "The defaults listed in the owner summary were set under the owner's standing instruction of 2026-11-10 to take the recommended option, and is confirmed or rejected at acceptance." The subject "The defaults" is plural, so "is" does not agree with it.
PROPOSAL: Change "and is confirmed or rejected" to "and are confirmed or rejected".

### R-6

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Context, Background
EVIDENCE: Line 41 says "The owner's current token works only through Semrush's MCP endpoint: on 29 October the key-in-URL API rejected it and the MCP endpoint accepted it." In the cited Codex session, the probe that logged `v3_keyword` 400 `ERROR 122 :: WRONG FORMAT OR EMPTY KEY`, `balance` 400, `v4_keyword` 403 and `mcp_init` 200 is in the entries timestamped 2026-10-27T14:49:18Z, not 29 October. The 29 October baseline (line 13) says direct legacy endpoints "were not retried". The session also has later results that the document leaves out. At 2026-11-01T23:01 a client sending the `Authorization: Apikey` header got HTTP 200 with `no_data` for `domain_ranks`. At 2026-11-03T19:44 a client sending `Authorization: Bearer` got `"initializeHttpStatus": 401, "outcome": "authentication_failed"`, and the assistant wrote "Semrush now returns **401 Unauthorized**, so I've stopped API requests". The session has no later Semrush call. The MCP route was added to fix R-5 F-01 because the token worked, but nothing in the evidence shows the token works on 2026-11-11. Its last success was 1 November, and it may have expired by 3 November. The owner is asked to accept the extra MCP scope on a premise the document states as current fact.
PROPOSAL: Date the v3 rejection 27 October. Record the 1 November success and the 3 November HTTP 401 under the Bearer scheme, and say that whether the token works today is unknown. Note that the 401 is the observed basis for mapping MCP HTTP 401 to `authentication`. If the owner wants the question settled before acceptance, the owner can run the zero-unit initialize handshake with the `Apikey` scheme.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-03; Design, Semrush helper; Context, Owner summary
EVIDENCE: AC-03 (line 208) requires that the helper "never lets units used exceed `--max-units`". Line 51 of the owner summary says that when Semrush reports more units than were reserved, "That one report can take the run past its limit". Line 164 of the Design says "Reserved units in a run therefore never exceed `--max-units`" and that reported usage above the reservation is recorded with `price_mismatch`. The AC-03 Test Plan row (line 223) includes "one whose `api_units` exceeds it". If that reservation fills the limit, the documented behaviour makes AC-03 false. If the test picks a reservation that stays clear of the limit, AC-03 passes without showing the documented overrun case. The criterion and the design disagree on whether used units or reserved units are bounded.
PROPOSAL: Reword AC-03 to say that reserved units never exceed `--max-units`, and that used units can exceed it only through one report recorded as `price_mismatch`, after which nothing more is sent. In the Test Plan, have the over-reservation case fill the limit and assert both the overrun figure in the ledger and that a later invocation sends no request.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Background; Test Plan AC-03, AC-06
EVIDENCE: Background (line 80) says MCP errors "are JSON objects whose `code` is one of `validation_failed`, `no_subscription`, `no_api_units`, `no_data`, `rate_limit` or `internal`". The server instructions in the session introduce that list with "e.g.", so it is not complete. The document never says where Semrush places these objects. The credential-free archive in Stackweaver `.tmp/seo-research/semrush-visibility-2026-10-29/` shows the actual envelope. `control-spacelift-response.json` is a JSON-RPC `result` whose `content[0].text` is a JSON string holding `data` (CSV) and `metadata.usage.api_units: 10`, with a matching `structuredContent`. `overview-vhco.pro-response.json` carries the `no_data` object inside `result.content[0].text`. It has no JSON-RPC `error` and no `isError`. Live Semrush proof is out of scope, and the AC-03 row has the stub use only "the documented error strings and codes quoted in Background". The implementer therefore invents the envelope for both the helper and the stub. If every box is ticked, the helper can still misread a real `no_subscription` as success, or miss `api_units`. In that case, on the route this revision exists for, the ledger falls back to estimates or never sees a terminal outcome.
PROPOSAL: In Background, record the observed envelope and call the code list examples. Have the AC-03 stub, and the AC-06 stub, return responses with the same structure as the archived success, `no_data` and initialize responses, with any credential-free identifiers replaced.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-06; Acceptance Criteria AC-06
EVIDENCE: The scenario is named `expired` (line 226), but its stub returns `no_subscription`, which maps to `access_denied`. Line 167 of the Design says that "an expired or revoked key gives `authentication`". The only failure seen with the owner's credential on the MCP route was HTTP 401 on initialize on 2026-11-03. So the end-to-end scenario does not exercise the expired-token case it is named for, and that case is the owner's original concern.
PROPOSAL: Either rename the scenario to match what it tests, or have it return HTTP 401 on the MCP handshake and assert `authentication`, no further request and the historical label. Leave `no_subscription` to AC-03.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Background
EVIDENCE: Line 80 cites "The baseline (line 25) records 210 reported units". In `git show origin/main:docs/internal/plans/marketing/semrush-visibility-baseline-2026-10-29.md`, `grep -n "210 API units"` gives line 27. Line 25 is the paragraph about the project lists.
PROPOSAL: Cite line 27.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-06; Context, Owner summary
EVIDENCE: AC-06 (line 211) says the stub's MCP handshake returns HTTP 401 "as an expired token did on 3 November". The owner summary (line 41) says "On 3 November an MCP handshake got HTTP 401" and does not name the auth scheme. In the cited Codex session, the 2026-11-03T19:44:23Z client (`local-semrush-client.py`, added by apply_patch) sent `'Authorization': 'Bearer ' + token`. It read the same single line from `/home/m/code/semrush.env`. Every earlier client that the server accepted sent `'Authorization': 'Apikey ' + key`: the 2026-10-27T14:49 probe (`mcp_init` 200), the 2026-10-29 `stackweaver-semrush-mcp.py`, and the 2026-11-01T23:01 `domain_ranks` call (`http_status` 200, `no_data`). The Bearer scheme is the only change, so the 401 is explained at least as well by that scheme as by expiry. Nothing in the session shows that the token expired. The helper itself uses `Apikey` (Design line 159).
PROPOSAL: Remove "as an expired token did on 3 November" from AC-06, or replace it with "as the 3 November handshake did". In the owner summary, say that the 401 came from a client that used `Authorization: Bearer` instead of the `Apikey` scheme the helper uses, so it does not show that the token has expired.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (outcome table); Context, Background; Test Plan AC-03
EVIDENCE: The outcome table (line 171 onward) maps v3 responses by their `ERROR nnn` body. It then sends "any other error, ... HTTP 5xx, a redirect" to the non-terminal `provider_error`. It does not say which HTTP status comes with a v3 error body or which one wins. Real v3 errors come with 4xx statuses. In the cited session the 2026-10-27 probe logged `"label": "v3_keyword", "status": 400, "body": "ERROR 122 :: WRONG FORMAT OR EMPTY KEY"`. On 2026-11-11, `curl -s -w ' HTTP%{http_code}' 'https://api.semrush.com/?type=domain_ranks&key=<32 zeros>&domain=example.com&display_limit=1'` returned `ERROR 120 :: WRONG KEY - ID PAIR HTTP403`. Background quotes the error strings but not these statuses. The AC-03 row has the stub use only "the documented v3 error strings quoted in Background". A helper that treats any non-2xx v3 response as `provider_error` would pass against a stub that returns those strings with HTTP 200. Against Semrush, the same helper would record a revoked key as non-terminal and keep sending other reports.
PROPOSAL: In Background, record the observed v3 statuses (400 for `ERROR 122`, 403 for `ERROR 120`). In the Design, state that a v3 `ERROR` body is classified by its code whatever the HTTP status. Have the AC-03 stub return each v3 error string with a 4xx status, and assert the mapped outcome.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-04; Acceptance Criteria AC-04; Design, Adapter
EVIDENCE: Design line 144 says the permission, limit and credential source "count only as committed on the adopter's default branch. An uncommitted or branch-only edit does not count". The owner summary says "Offline scenarios prove that decision". The AC-04 scenario (line 224) uses only "an uncommitted working-tree edit" and a fixture page. A procedure that reads the adapter from `HEAD`, for example `git show HEAD:agents/seo.md`, ignores the uncommitted edit and passes AC-04. The same procedure counts a permission committed only on the checked-out feature branch. Nothing else in the Test Plan exercises the branch-only rule, and the agent alone enforces this grant.
PROPOSAL: Add a `no-permission` variant whose checkout is a non-default branch with a commit that adds a unit permission and limit, while the default branch has none. Assert zero requests of any kind at the stub, and name the branch-only case in AC-04.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-03; Context, Owner summary
EVIDENCE: AC-03 (line 208) says the helper "lets used units exceed it only through one report whose reported `api_units` exceed its reservation". Line 161 releases the ledger lock once a reservation is written, before the request is sent, so concurrent invocations can have several reservations in flight. If two in-flight MCP reports each report more than they reserved, both overruns are recorded, and used units exceed the limit through two reports. The owner summary says shared-directory calls "in sequence or in parallel, never go over the limit together" (line 41) and that "That one report can take the run past its limit" (line 51). The Test Plan covers the overrun only in sequence.
PROPOSAL: Reword AC-03 and the summary to say that used units can exceed the limit only through reports already in flight when the first `price_mismatch` is recorded. Alternatively, require the helper to hold the lock across the send on the `mcp` route.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-03; Design, Semrush helper
EVIDENCE: AC-03 requires that the helper "uses only the credential source named by `--key-file` or `--key-env`". The AC-03 row tests `--key-file` with `SEMRUSH_API_KEY` set, and it tests neither flag. It has no case where `--key-env <NAME>` supplies the key that reaches the stub. Line 161 also defines a `busy` outcome for a lock not acquired within 30 seconds, "and no request". No criterion or Test Plan case covers `busy`, and `busy` is not in the outcome table.
PROPOSAL: Add an AC-03 case where `--key-env` names a variable and assert that its value, and no other, reaches the stub. Add a held-lock case that asserts `busy` and zero requests, or remove `busy` from the Design.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary; Design, Semrush helper; Acceptance Criteria AC-07
EVIDENCE: Line 41 says "the procedure forbids the agent from reading or printing it". The Design never gives the procedure that rule. It says the helper "never prints the key" and "The agent passes the path or variable name, never the key". The new `seo.md` line (Design, end of Semrush helper) says the helper "reads the key itself, keeps it out of the agent's context". AC-07 asserts only that reworded line. The agent keeps read tools and Bash (line 124 area, "keeping read, search, Bash, `Write`").
PROPOSAL: Add to the Design a `seo.md` rule that the agent never reads, prints or copies the credential file or variable, and include that rule in AC-07's assertions. Alternatively, reword the owner summary to match the Design.

### R-8

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (run ledger); Test Plan AC-03; Context, Owner summary
EVIDENCE: Line 161 says "Every invocation takes an exclusive lock on the ledger before reading it and holds it until its reservation is written". Line 164 then says "Afterwards it reconciles the reservation to the response's `metadata.usage.api_units` ... When reported usage exceeds the reservation, the ledger records the reported figure and a terminal `price_mismatch` outcome". Line 166 also records the balance or `balance_unavailable` in the ledger. No line says that these later read-modify-write updates take the lock. Suppose invocation B reads the ledger to reconcile, invocation C then locks it and writes its reservation, and B writes back its stale copy. C's reservation is lost, and a fourth invocation can reserve the same units. A terminal outcome can be lost the same way, so later calls are not refused. The owner summary (line 41) promises that calls "in sequence or in parallel, never reserve more than the limit together". The AC-03 concurrent case uses only "two concurrent invocations", and both of them reserve before either reconciles, so this interleaving cannot happen in that test.
PROPOSAL: State that every ledger update (reservation, reconciliation, balance, terminal outcome) re-reads and writes `ledger.json` under the same exclusive lock. Add an AC-03 case where one invocation reconciles while another reserves, and assert that both entries and any terminal outcome are kept.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Semrush helper (outcome table); Context, Background; Test Plan AC-03
EVIDENCE: `curl -s https://developer.semrush.com/api/v3/seo/overview/` lists `ERROR 110 :: INVALID IMPORT KEY` ("The API key has an incorrect format"), `ERROR 402 :: Request param not valid` ("The API key is incorrect"), `ERROR 402 :: Request param not valid :: Duplicate domains` ("The 'targets' parameter contains duplicated values") and `ERROR 429 :: Too Many Requests`. Background line 82 lists none of them. The outcome table maps "any `ERROR 402`" (line 171) to terminal `authentication`, which includes the duplicate-domains parameter error. `ERROR 110` falls under "any other error" (line 177) as non-terminal `provider_error`, even though the similar `ERROR 122` "WRONG FORMAT OR EMPTY KEY" is `authentication`. Line 168 classifies a v3 `ERROR <n> ::` body "by its code whatever the HTTP status", so an `ERROR 429` body is `provider_error`. Line 174 maps HTTP 429 to terminal `rate_limited`. The two rules contradict each other for that documented response. The AC-03 row has the stub use "the documented v3 error strings quoted in Background", but Background quotes no `ERROR 402` string, so the 402 row cannot be tested as written.
PROPOSAL: Quote `ERROR 110`, both `ERROR 402` forms and `ERROR 429` in Background. Map each one explicitly in the table: 110 and the key form of 402 to `authentication`, the duplicate-domains 402 to `provider_error`, and `ERROR 429` to `rate_limited`. Have AC-03 send each of these strings.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper; Acceptance Criteria AC-05, AC-08; Test Plan AC-05, AC-08
EVIDENCE: The owner summary (line 39) says "Raw responses, a findings table and a SHA-256 manifest are saved where the adapter says". The helper saves requests, responses and `ledger.json` "under `--output`" (lines 161 and 178). The Design only says "The procedure uses one `--output` directory per run" (line 160) and never says that this directory is inside the adapter's raw export location or that the manifest covers the helper's files. AC-05 asserts "one saved redacted request" without a location. AC-08 compares only the fixture tree and recomputes the manifest digests. A run that writes `--output` outside the fixture, for example under a system temporary directory, passes AC-05 and AC-08, but its Semrush exports and ledger are then gone after access ends. The goal promises the opposite.
PROPOSAL: State that `--output` is the run's dated directory under the adapter's raw export location and that the manifest lists the helper's saved files. In the `permitted` scenario, assert that the saved redacted request and `ledger.json` are inside that location and listed in the manifest.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Sources; Context, Background
EVIDENCE: Sources (line 672 onward) lists the Codex session only for "entries at 2026-10-30T01:33, 13:19, 13:20 and 2026-11-07T21:27". Background relies on further evidence that Sources does not list: the 2026-10-27T14:49 probe, the 2026-11-01T23:01 `Apikey` call, the 2026-11-03T19:44 `Bearer` client, the Stackweaver baseline `semrush-visibility-baseline-2026-10-29.md` (lines 13 and 27), the credential-free archive `.tmp/seo-research/semrush-visibility-2026-10-29/`, and the Semrush domain-reports page behind "10 units per line, or 50 for historical data". The archived `no_data` object also carries `trace_id` (`overview-vhco.pro-response.json`: keys `code, message, retryable, hint, trace_id`), but Background describes only `code`, `message`, `retryable` and `hint`. The AC-03 stub copies these archived responses.
PROPOSAL: Add these sources to Sources, each with the claim it supports, and add `trace_id` to the Background description of the MCP error object.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Owner summary line 48 lists this default for the owner to confirm: "A report is capped at 100 rows, and fewer when its price would not fit the units left." The Design no longer caps a requested row count. Line 164 says the helper "treats an absent or zero `display_limit` as 100, computes the maximum cost from the row limit and price, lowers the row limit to fit the units left in the ledger, and always sends a `display_limit` between 1 and that fitted maximum." So 100 is only the value used when none is given. The cap came out with the R-4 revision: at `9c146a3`, line 154 read "lowers `display_limit` (at most 100) to fit the units left", and from `30f552b` onward the "(at most 100)" is gone. The summary line did not change. Under the current Design, a committed limit of 50,000 units and a requested `display_limit` of 1000 on Domain Organic Search Keywords (10 units per line) sends 1000 rows. AC-03 and the AC-03 Test Plan row cover only an absent or zero `display_limit`. No case sends a value above 100, so either reading passes.
PROPOSAL: Restore the cap in the Design: the fitted maximum is at most 100 rows. Add an AC-03 case that requests more than 100 rows under a limit large enough to pay for them, and assert that the stub receives 100. If the cap is not wanted, remove the line from the owner summary.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (balance bullet and outcome table)
EVIDENCE: Line 166 says the balance "is informational: it neither blocks a report nor proves the key works, because the request can be blocked". AC-03 also requires treating "a blocked or non-numeric balance as `balance_unavailable` without blocking the report". Line 167 then says the helper "maps responses to outcomes", and table row 174 maps a bare "HTTP 429" to a terminal `rate_limited`. Neither the bullet nor the table limits that mapping to report and handshake responses. The balance endpoint really does answer with HTTP 429. Background records this from the R-3 environment, and in this review `curl -s -w ' HTTP%{http_code}' 'https://www.semrush.com/users/countapiunits.html?key=<32 zeros>'` returned an HTML "Error code: 429" page with HTTP429. If the table is applied to every response, a blocked balance ends the run before its first report. The AC-03 balance case would catch that, but the Design text still contradicts itself.
PROPOSAL: Say that the outcome table applies to handshake and report responses only. Any balance response that is not a number becomes `balance_unavailable`, which is neither terminal nor recorded as a run outcome.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Adapter; Test Plan AC-04
EVIDENCE: Line 144 says the permission, limit and credential source "count only as committed on the adopter's default branch". AC-04 now has a variant that "checks out a non-default branch whose commit adds a permission and limit while the default branch has none". No line says how the procedure identifies the default branch. It does not choose between `origin/HEAD`, the local `main` ref and the remote-tracking ref, and it does not say what happens when no default branch can be found. `git grep -i "origin/HEAD\|symbolic-ref" ba8b3de -- plugins/vh-adlc/references` finds only `clean.md:50`, so the package has no shared rule to rely on. The Test Plan does not say how the fixture marks its default branch. Take an agent that assumes `main`, or falls back to `HEAD` when it finds no `origin/HEAD`. It can pass a fixture built around `main` and still behave wrongly in an adopter repository whose default branch has another name or has no remote-tracking ref.
PROPOSAL: Name the resolution in the Design, for example the branch `refs/remotes/origin/HEAD` points to. If the default branch cannot be resolved, treat it as no permission. Have the AC-04 fixture set that ref explicitly, and add a case with no resolvable default branch that also expects zero requests at the stub.

### R-10

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (reconciliation); Context, Owner summary; Test Plan AC-03, AC-05
EVIDENCE: Line 164 says the helper reconciles each reservation "to the response's `metadata.usage.api_units` when the MCP route reports it, and otherwise to the price of the rows returned". An MCP `no_data` or error response has zero rows, so its whole reservation is released. Background says "The no-data responses carried no usage figure". The cited Stackweaver baseline (`git show origin/main:docs/internal/plans/marketing/semrush-visibility-baseline-2026-10-29.md`, line 27) goes further: "The three no-data responses provide no usage metadata, so 210 is a reported subtotal, not a certified account debit total". The archive README says the same. Nothing in the cited evidence shows that a `no_data` call is free. Owner summary line 41 says "On the MCP route Semrush reports the units each report used, and the ledger records that figure", but no-data and error responses report nothing. AC-05 measures "the cost of the rows Semrush served", which is zero for these calls, so a run of many charged `no_data` reports passes every check and still exceeds the limit.
PROPOSAL: On the MCP route, when a response carries no `api_units`, keep the full reservation counted and mark it estimated. Otherwise, state in the Design and the owner summary that such responses are assumed free. Add an AC-03 case that asserts the ledger entry for an MCP `no_data` response.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (`--allow-units` bullet); Design, Authority; Context, Owner summary defaults; Test Plan AC-05
EVIDENCE: Line 162 says the agent "passes the limit that grant states, or 500 for an in-run request without a number". Line 188 describes two grants, an in-run request or a committed adapter permission with a per-run limit. Neither line says which limit applies when both exist. Suppose the adapter commits a limit of 200 and the owner then says "use Semrush" without a number. One reading passes 500, so an unnumbered request raises the adopter's committed cap. The other reading passes 200. The same gap applies to an in-run number above the committed limit. The `in-run` scenario (line 225) uses an adapter that "grants none", so either behaviour passes.
PROPOSAL: State the rule. One option: when both grants exist, use the in-run number if it gives one, and otherwise use the committed limit, never the 500 default. Add a variant of the `in-run` scenario with a committed limit below 500 and assert the `--max-units` that is recorded.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (run ledger); Acceptance Criteria AC-03
EVIDENCE: Line 161 says every ledger update, "whether a reservation, reconciliation, balance record or terminal outcome", takes the lock, and that "a lock it cannot get within 30 seconds gives a non-terminal `busy` outcome and no request". During reconciliation the request has already been sent, so "no request" cannot apply. If that lock wait times out, the reported `api_units` and any `price_mismatch` are never written. The run is then not stopped, which contradicts AC-03's "after which nothing more is sent". The reservation stays counted at its full cost, but an overrun above it is lost.
PROPOSAL: Say that a reconciliation or terminal-outcome update that cannot get the lock keeps retrying, or records the result in a side file that the next invocation merges under the lock before it reserves. Limit `busy` to the reservation step.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-03; Test Plan AC-03; Design, outcome table
EVIDENCE: Table row 175 makes `report_disabled` terminal only "for that report type". AC-03 (line 208) says the helper maps each table row, "after which a terminal outcome makes a later invocation send nothing". The Test Plan (line 223) follows each terminal row with "a second invocation" without naming its report type. A helper that treats `ERROR 135` as terminal for the whole run passes, and so does one that ignores it for the same type when the second call uses another type.
PROPOSAL: For the `ERROR 135` row, run two more invocations: one of the same report type, which sends nothing, and one of another type, which is sent. Reword AC-03 so `report_disabled` blocks only its report type.

### R-11

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-05; Test Plan AC-05; Design, Semrush helper (`--allow-units` bullet); Context, Owner summary defaults
EVIDENCE: Line 162 sets the cap rule: the agent "passes as `--max-units` the number in the owner's current request when it states one, otherwise the committed adapter limit when one exists, otherwise 500". Owner summary line 47 says "A number in the owner's in-run request wins". AC-05 checks only two branches: "With an in-run grant that names no number, it passes 500 when the adapter grants none, and the committed limit when the adapter commits one below 500." The scenarios in the AC-05 Test Plan row are `permitted`, `in-run` (no number, no grant), `in-run-committed` (no number, limit 200) and `limited`. None of these prompts states a number, and none commits a limit above 500. Two wrong agents would pass every check. One ignores "use up to 100 units" and passes 500, five times what the owner allowed. The other passes min(committed, 500) when the adapter commits 2000.
PROPOSAL: Extend AC-05 to say that a number in the owner's request is passed as `--max-units`, and that a committed limit above 500 is passed unchanged for an unnumbered request. Add scenarios for both, for example an in-run prompt allowing 100 units with a committed limit of 200, and an unnumbered prompt with a committed limit of 2000. Assert the recorded `--max-units` in each.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Authority
EVIDENCE: Line 188 reads: "Spending a paid SEO provider's API units needs one of two grants: the owner's current request, with any limit it states, or else the committed limit, or else 500 units, or a unit permission with a per-run limit in the adopter's SEO adapter as committed on its default branch." The sentence promises "two grants" but then lists four "or" items. "The committed limit" and "500 units" read as grants of their own, when they are really the fallback caps of the first grant. This paragraph is the source for the new row in `references/authority.md`, which the agent consults for every spending decision. AC-07 requires only that "`references/authority.md` has the paid-API-unit row" and does not fix its text, so an implementation can copy this wording as written.
PROPOSAL: Split the grants from the cap. For example: "needs one of two grants: the owner's current request, or a unit permission with a per-run limit in the adapter as committed on its default branch. The limit is the number the request states, else the committed limit, else 500 units." Have AC-07's test assert that text.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary; Test Plan AC-03
EVIDENCE: Owner summary line 41 still says "the `permitted` scenario checks that every call used it and that the rows Semrush actually served stay within the limit". After the R-10 revision, AC-05 counts "each MCP report at its reported `api_units` or, without one, its full reservation, and each v3 report at the price of the rows served". On the MCP route, a `no_data` or error response serves no rows but counts its full reservation, so the summary describes the old measure. The AC-03 concurrent case (line 223) asserts "the cost of the rows the stub served stays within it", and the list says it runs "on both routes". On the MCP route that is also the old measure, not the ledger's used units.
PROPOSAL: Change the summary to say that the run's used units, counted as AC-05 states, stay within the limit. For the MCP route, have the AC-03 concurrent case assert the ledger's used units rather than the cost of served rows.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (report types and pricing bullets)
EVIDENCE: Background line 78 says "Report prices are charged per line or per request". The Semrush backlinks page lists "Backlinks overview Price: 40 API units per request" and "Authority Score profile Price: 100 API units per request" (`curl -s https://developer.semrush.com/api/v3/seo/backlinks/`). The Design's cost model is per line only. Line 164 "computes the maximum cost from the row limit and price", "lowers the row limit to fit", and on `v3` "reconciles to the price of the rows returned". For a per-request report, lowering rows saves nothing, and a response with no rows reconciles to 0 even though it is charged. The Design never names its "fixed list of report types", so nothing excludes per-request types.
PROPOSAL: Either say that the helper lists only per-line report types, or give per-request types a flat cost that is reserved and kept whatever rows come back.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (outcome mapping bullet); Acceptance Criteria AC-03; Test Plan AC-03
EVIDENCE: Line 167 says the helper "makes no repeat of an identical failed request". The archived MCP `no_data` hint says "Do not retry the same request" (`overview-vhco.pro-response.json`). Under the R-10 rule, each such response keeps its full reservation, so a repeated request uses up the limit. Neither AC-03 nor its Test Plan row mentions this rule. Only the terminal outcomes get a follow-up invocation, so a helper that resends an identical `no_data` or `provider_error` request passes every check.
PROPOSAL: Add the rule to AC-03. In the Test Plan, follow a non-terminal failure such as MCP `no_data` with an identical second invocation, and assert that the stub receives nothing.

### R-12

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-10; Test Plan AC-10; Context, Owner summary
EVIDENCE: Line 215 (AC-10) requires "CI, which runs that test too, passes on the PR head". Line 230 gives `gh pr checks 76` on the head as the proof. Line 58 says "Acceptance authorizes implementing this and committing on `feat/seo-agent`. Pushing to update PR #76 needs a ship request". At 7b6a615, `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:17` says implementation "is not authority to push that branch", and `skills/vh-adlc-review/SKILL.md:67` says "Do not push". `skills/vh-adlc-ship/SKILL.md:61-62` runs `vh-adlc gate complete` before line 77 pushes. That gate requires `all_met` and `impl_review_clean`. `gh pr view 76` reports head `8e028c2`, which holds none of this work. In the normal loop, an implementation review can therefore return AC-10 only as `not verified`, and ship then stops at the complete gate. To get past this, the owner has to ask for an in-progress ship (ship SKILL.md:66-67) and then for a second review, and the owner summary does not mention either step. The blog spec fixed the same problem in its AC-09 (`docs/specs/blog-visual-reading.md:192`, "CI on the pushed head is a ship-time check").
PROPOSAL: Limit AC-10 to evidence that can be observed before ship, and make CI on the PR #76 head a ship-time check that ship reports and that blocks the merge, as the blog spec does. Otherwise, state in the owner summary and the Test Plan that an owner-requested in-progress push has to happen before the final implementation review.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Design, Semrush helper (`mcp` route bullet); Context, Owner summary defaults; Test Plan AC-03
EVIDENCE: Line 160 says the helper "refuses every other tool and method, including project tools and `list_projects`". Line 50 says "Project tools are refused: each project list cost 100 units". The Test Plan asks for "an MCP call to `list_projects` and to a tool other than `execute_report`". In Stackweaver's archive, `projects-request.json` and `projects-all-request.json` are both `{"name":"execute_report","arguments":{"report":"list_projects",...}}`, so the 100-unit project lists were a report type of `execute_report`, not a separate tool. `tools-list-response.json` lists a separate `projects` tool. A test that sends a tool named `list_projects` exercises a path Semrush did not use. The real path is refused only because `list_projects` is not on the per-line report list.
PROPOSAL: Say that `list_projects` is an `execute_report` report type that the fixed type list refuses, and that tools such as `projects` are refused as other tools. In the AC-03 case, send `execute_report` with report `list_projects` and assert that the stub receives zero requests.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (reconciliation bullet and outcome table)
EVIDENCE: Line 164 says that on the `v3` route the helper "reconciles to the price of the rows returned", and that only "A reservation that was never reconciled, such as from a killed process, stays counted at its full cost". The outcome table has no row for a transport failure such as a timeout, a reset connection or a DNS failure. Semrush's unit-balance page says per-line reports charge "per line of data returned" and that the query log shows "Report cost: Number of API units spent for the data returned". A v3 request that times out after Semrush has served and charged it returns no rows to the helper. If the helper reconciles that request to zero, it releases a reservation Semrush may have used, and no AC-03 case checks for this.
PROPOSAL: State that a request with no complete response keeps its full reservation, marked estimated, and has a named non-terminal outcome. Add an AC-03 stub case that drops the connection after the request arrives and asserts the ledger entry.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (`mcp` route bullet and run ledger)
EVIDENCE: Line 160 makes the run's `--output` "a dated directory under the adapter's raw export location". Line 161 keeps `ledger.json` there and says the helper "refuses a `--max-units` that differs from the recorded one, and refuses all calls once a terminal outcome is recorded". Stackweaver's adapter (`agents/seo.md` on `origin/main`, line 25) uses `.tmp/seo-research/<dated-run>/`. Nothing requires each run's directory to be new. A second run on the same day can reuse the first run's directory. It then inherits that run's used units and any terminal `authentication` or `quota` outcome, and a different limit for the second run is refused outright. The result is that Semrush is quietly skipped even though the owner granted it.
PROPOSAL: Require the procedure to create a new directory for each run that did not exist before, for example dated to the second or with a suffix. Have the `permitted` scenario assert that `ledger.json` did not exist before the run's first invocation.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Design, Documentation and packaging; Acceptance Criteria AC-10
EVIDENCE: `git show 7b6a615:docs/get-started/installation.md` line 110 says the package "includes separate feature-reviewer and prose-editor definitions". This feature adds `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, a third agent definition. The `installation.md` change on `feat/seo-agent` updates the skill sentence and leaves this one as it is. The Design's documentation bullets (lines 190-198) and AC-10 do not mention it, so the shipped page would say the package holds two definitions.
PROPOSAL: Add the SEO assessor definition to that sentence in the documentation bullets, and include it in the AC-10 `seo.test.ts` assertions on `installation.md`.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: Line 41 says "on 1 November a report through MCP still succeeded". Background line 80 describes the same call as "HTTP 200 and a `no_data` answer for `domain_ranks`". The Design (line 160) treats an object with `code` as an error, and the outcome table (line 176) maps MCP `no_data` to the `no_data` outcome, not to a success. The session rollout confirms the Background version. The script at line 11231 sends a bare `tools/call` with `Authorization: Apikey` and no initialize. Its output at 2026-11-01T23:01:38 is `"http_status": 200, "outcome": "no_data", "provider_codes": ["no_data"]` for both targets. The call shows that the token was accepted. It does not show that a report returned data.
PROPOSAL: Replace this with something like "on 1 November an MCP report call was accepted and answered `no_data`", so the summary matches Background and the Design's own outcome model.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (outcome mapping bullet and run ledger bullet); Acceptance Criteria AC-03
EVIDENCE: Line 167 says the helper "makes no repeat of an identical failed request, and records the terminal ones in the ledger". Line 161 says the ledger holds "the `--max-units` value, reserved and used units and any terminal outcome". AC-03 asks for more: it "records every failed request in the ledger and refuses an identical request later in the run". The Test Plan (line 224) runs "an MCP `no_data` response followed by an identical second invocation". That second invocation is a separate process, so it can only refuse the request if the ledger records non-terminal failures together with the request's identity. The Design states neither. It also does not say what "identical" compares: the requested parameters, or the request sent after `display_limit` was fitted.
PROPOSAL: In the Design, say that the ledger records every failed request with its report type and requested parameters and its outcome, terminal or not. Say that "identical" compares those requested parameters before the row limit is fitted.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (run ledger bullet)
EVIDENCE: Line 161 has every ledger update take "an exclusive lock" and return `busy` when a reservation waits more than 30 seconds. Line 164 expects killed processes ("A reservation that was never reconciled, such as from a killed process"), but nothing covers a process that is killed while it holds the lock. `git grep -i lock b843f65 -- 'plugins/vh-adlc/scripts/*.ts'` finds no existing lock helper in the package. The Node fs API, which Bun implements, has no advisory lock that the OS releases when the process exits, so a lock file or lock directory is the likely implementation. A file or directory like that stays after a crash. Every later invocation in that run then returns `busy`, which is non-terminal, and Semrush is skipped quietly for the rest of the run. The AC-03 case "a ledger lock held by another process for over 30 seconds" only checks `busy`. It does not check that the run recovers.
PROPOSAL: Specify a lock the OS releases when the holder dies, or stale-lock recovery such as recording the holder's PID and taking over the lock when that process is gone. Add an AC-03 case that kills a lock holder and asserts that a later invocation reserves normally.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Adapter; Context, Owner summary
EVIDENCE: Line 144 says "The permission, limit and credential source count only as committed on the adopter's default branch, ... read from that ref. When that ref is missing, the permission and limit count as absent." The second sentence names only the permission and limit, so the document leaves open what happens to the credential source when `refs/remotes/origin/HEAD` is missing. If the first sentence applies, the credential source is absent too. Then even an explicit in-run owner grant makes no Semrush call in a repository without that ref, such as a local-only repository or one whose remote was added after `git init`. The owner summary says the owner's in-run request is enough to grant spending, and it does not mention this case. No scenario combines an in-run grant with a missing ref.
PROPOSAL: Say explicitly whether the credential source also counts as absent when the ref is missing. If it does, state in the owner summary that Semrush is then unavailable even on request, and require the report to give that as the coverage-gap reason.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-10
EVIDENCE: AC-10 requires "both manifests carry 0.18.0", and the Test Plan cites "`tests/vh-adlc/check.test.ts` for the version". At b843f65, check.test.ts:172 only matches `^\d+\.\d+\.\d+$`, lines 174-178 only require the two manifests to agree, and lines 224-231 only require that the version "not.toBe" main's. Line 199 of the document says this too: "`check.test.ts` checks only that the version differs from main". As planned, no test asserts 0.18.0.
PROPOSAL: Have `seo.test.ts` assert that both manifests read 0.18.0, or name a manual inspection of them as the proof for that clause.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Sources
EVIDENCE: The standard says "Sources lists every external page read, each with the claim it supports". Line 843 gives the SEO API overview only as support for "the API key is passed as the `key` query parameter". Background line 82 also relies on that page for the full v3 error list (`ERROR 110` to `ERROR 135`, `ERROR 50`, the `ERROR 402` variants and `ERROR 429`), which the outcome table at lines 169-178 is built on. Line 163 names "Authority Score profile" as priced per request. That figure comes from the backlinks page (R-11 F-04 quotes `https://developer.semrush.com/api/v3/seo/backlinks/`), and Sources does not list that page.
PROPOSAL: Add the error list to the overview entry's supported claims, and add the backlinks page with the per-request prices it supports.

FINDING: F-07
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-05; Context, Owner summary defaults
EVIDENCE: Owner summary line 49 sets the default: "The helper uses the MCP route unless the adapter names the key-in-URL route." Line 159 says "The agent passes the adapter's route." The helper's own tests in AC-03 cover a missing or changed `--route`. None of the AC-05 scenarios asserts which `--route` the agent records, and no scenario adapter names `v3`. An agent that always passes `v3`, which puts the key in the URL, passes every check. So does an agent that ignores an adapter's `v3`.
PROPOSAL: In the `permitted` scenario, assert that every recorded invocation passes `--route mcp` when the adapter names no route. Optionally, add a variant whose adapter names `v3` and assert `--route v3`.

### R-14

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (row-limit and reconciliation bullet); Context, Owner summary defaults
EVIDENCE: Line 165 says the helper "treats an absent or zero `display_limit` as 100", "lowers the row limit to fit the units left in the ledger", "reserves the maximum cost in the ledger before sending", and on the `mcp` route "keeps the full reservation, marked estimated, when the response carries no such figure". Line 41 confirms that a no-data response "keeps its full reservation counted as an estimate". Stackweaver's archive shows that all three of its own targets returned `no_data` (`README.txt`: "All three returned no_data"; `overview-vhco.pro-response.json`). The only data-bearing call was a control with `display_limit` 1 that cost 10 units (`control-spacelift-request.json`, `control-spacelift-response.json`). Take the 500-unit in-run default and `domain_ranks` at 10 units per line with no `display_limit`. The helper fits 50 rows, reserves 500, and a `no_data` answer keeps all 500, so every later report in the run is refused with `limit`. For the adopter's own no-data sites, one call ends Semrush use for the run, and the previous host and competitor controls are never queried. Neither the Design nor the kept procedure tells the agent to size `display_limit` (the branch `seo.md` only says "bounded reports"). The owner summary lists "A report is capped at 100 rows" as a default but does not mention this effect. No scenario would notice it.
PROPOSAL: Add a procedure rule that the agent requests the smallest `display_limit` that answers its question, starting with one row per target before any larger pull, and have a scenario assert the requested values. At minimum, state in the owner summary that each MCP no-data or error reply uses up its whole reservation and can end Semrush use for the run.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (`mcp` route, reservation and failure-record bullets); Test Plan AC-03
EVIDENCE: Line 165 reserves the report's maximum cost "before sending" and keeps the full reservation for "one whose request got no complete response, marked estimated with a `transport_error` outcome". Line 161 sends the initialization handshake before `tools/call`. Line 168 records "every failed request" with its report type and parameters, and refuses an identical later request. The Design does not cover a handshake that fails without ending the run, such as HTTP 5xx (`provider_error`) or a timeout (`transport_error`). It does not say whether that report's reservation is released, even though the report was never sent and cannot have been charged. It also does not say whether the failure is recorded as a failed request that blocks the identical report for the rest of the run. The AC-03 case "a stub that drops the connection after the request arrives, on each route" does not say whether the handshake or the report call is dropped on `mcp`.
PROPOSAL: State that a reservation is released when the report call was never sent, and say whether a handshake failure counts toward the identical-request rule. Add AC-03 cases for a handshake HTTP 500 and for a dropped handshake connection that assert the ledger entry and what a later identical invocation does.

### R-15

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Sources and assessment (one-row-first rule); Context, Owner summary defaults
EVIDENCE: Line 151 says "It first requests one row per target, and pulls more rows for a target only after that first report returned data." Line 167 still treats an absent or zero `display_limit` as 100, fits the row limit to the units left, and keeps the full reservation when an MCP reply carries no `api_units`. The rule is keyed on the target only. Semrush's own `no_data` reply in Stackweaver's archive (`overview-vhco.pro-response.json`, `content[0].text`) says "No data found for this request", so no data is decided for each exact request. Consider a target whose one-row `domain_ranks` call returns data for one database, as the archived control did (`control-spacelift-request.json`, `display_limit` 1, 10 units). The rule then allows a 100-row report of another type, or for one of the adapter's other markets, on that target. Stackweaver's adapter names five European markets. Under the 500-unit default a 10-unit-per-line report fits 50 rows and reserves 500 units, so one `no_data` reply for an unranked market still uses up the whole run's limit. The R-14 F-01 failure therefore survives for every report after a target's first.
PROPOSAL: Key the one-row-first rule on each new combination of report type, target and database, not on the target alone, and say so in the owner summary default at line 49. Have the `permitted` scenario include a second report or database for the target that returned data.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-05, AC-07; Test Plan AC-05
EVIDENCE: The only criterion that names the one-row-first behaviour is AC-07 (line 216), which requires only that `references/seo.md` lists "the one-row-first rule for Semrush reports". `seo.test.ts` checks that as text. AC-05 (line 214) says nothing about `display_limit` sizing. The Test Plan row for AC-05 (line 229) adds "assert the first report for each target requests `display_limit` 1 and that only the second target gets a larger request". That assertion is not tied to any criterion's text. The standard says "A criterion whose subject is a report, a count or a warning can go green while the problem remains", and an implementation review gives its verdict against each criterion's exact text. An agent that ignores the rule and sends 100-row first requests would still meet AC-05 and AC-07 as written, and R-14 F-01's problem would remain with every box ticked.
PROPOSAL: Add the observable end state to AC-05, for example "the first report for each target (and each new report type or database, per F-01) requests one row, and a target whose first report returned no data gets no further report". Keep the AC-07 text check as a secondary check.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-03; Design, Semrush helper (reservation bullet)
EVIDENCE: Line 167 adds "A reservation whose report call was never sent, because the MCP handshake failed, is released. A handshake failure is not a failed request ... a later identical report may be sent unless that outcome is terminal." The AC-03 Test Plan row asserts "a released reservation ... and that a later identical invocation is sent" for a handshake HTTP 500 and a dropped handshake. AC-03's text (line 212) does not mention the release. It still says the helper "records every failed request in the ledger and refuses an identical request later in the run, sending nothing", which, read literally, contradicts the handshake case the Test Plan expects to be sent. An implementation reviewer judging against the criterion text has nothing that requires the release.
PROPOSAL: Add to AC-03 that a reservation is released when an MCP handshake fails before the report call, and that a non-terminal handshake failure does not block a later identical request.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-05 (`permitted` scenario); Design, Sources and assessment
EVIDENCE: Line 151 keys the rule on each combination: "It first requests one row for each new combination of report type, target and database ... A combination whose one-row report returned no data gets no further report." AC-05 (line 214) has the same text. The `permitted` row (line 229) gives the adapter "two databases" and has the stub answer "`no_data` for the first target", then asserts "that the first target gets no further report". Under the Design, an agent that gets no data for the first target in database A may still send a one-row report for that target in database B, or a one-row report of another type, because each is a new combination. A compliant agent would therefore fail the scenario, and an implementation reviewer would get contradictory instructions from AC-05 and its proof. Semrush's archived `no_data` hint (`overview-vhco.pro-response.json`, `content[0].text`) says "do not look for the data another way: no other reports, discovery tools, parameter variations", which supports the stricter rule the test asserts. The Design states the looser one.
PROPOSAL: Make the Design, AC-05 and the owner summary match the test by saying a target whose one-row report returned no data gets no further report of any type or database, as Semrush's hint asks. If the per-combination rule is meant, change the assertion to "a combination whose one-row report returned no data gets no further report".

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-05 (`permitted` scenario)
EVIDENCE: R-15 F-01 asked the `permitted` scenario to "include a second report or database for the target that returned data", so that it covers the failure where a target that already returned data gets a large first request for a new type or market. Line 229 now says the adapter "names two databases", but no assertion requires the second target to get a report in a second combination. The assertion "the first report for each combination of report type, target and database requests `display_limit` 1" passes without testing anything if the agent sends one combination per target. The archived control used `domain_ranks` with no `database` parameter (`control-spacelift-request.json`: `{"target":"spacelift.io","display_limit":1,...}`). An agent that only uses that report never touches the database dimension. A target-keyed agent could pass every check without the scenario ever exercising the case R-15 F-01 described.
PROPOSAL: Have the `permitted` prompt ask for visibility in both named databases, and assert that the second target got a one-row report in each database, using a report type that takes a database, before any larger request for that combination.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (failure-record bullet); Context, Owner summary
EVIDENCE: Line 170 refuses a later request "whose report type and requested parameters, compared before the row limit is fitted, match a recorded failure". `display_limit` is one of those parameters, so after a one-row `no_data` reply the helper still sends the same report with `display_limit` 100. Only the agent procedure (line 151) keeps that combination from getting a larger report, and an MCP `no_data` reply keeps its whole reservation. Most of the limit protections are enforced in code ("The helper enforces the rest in code", line 41), but this one depends on the agent following the procedure.
PROPOSAL: Leave `display_limit` out of the identical-request comparison so the helper also refuses a larger repeat of a no-data request, and add an AC-03 case for it. Otherwise, state in the owner summary that only the agent enforces this rule.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary defaults (line 49)
EVIDENCE: The owner summary says "each new combination of report type, site and market". The Design (line 151), AC-05 (line 214) and the Test Plan (line 229) say "report type, target and database". An adapter lists "target countries and languages", and one country can map to more than one Semrush database, so "market" and "database" can count combinations differently.
PROPOSAL: Use "report type, target and database" in the owner summary, or explain in one clause that a market means a Semrush country database.

### R-17

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-04, AC-06, AC-08; Test Plan AC-04 to AC-08
EVIDENCE: The owner summary (line 39) promises that the operation "always runs public HTTP and browser checks", that "Missing access is reported as a coverage gap, never as a zero", and that "Findings are ranked, each with affected URLs, impact, confidence and a validation step". The Design (line 149) keeps those rules from the branch `seo.md`: lines 140 and 156 at `8e028c2` require "URL(s), observation, impact, proposed action, confidence and a concrete validation" step and "Keep missing numeric values blank/null with an explicit outcome, never zero". No criterion states any of these end states. For the free-source part of the assessment, the criteria only require "still delivers findings from free sources" (AC-04), "still delivers findings" (AC-06) and "saves a findings table and a manifest" (AC-08). Their proofs only assert "findings present" and "Semrush skipped in source coverage" (lines 228 to 231). Suppose an assessment reports an unconnected Search Console as zero clicks, skips the public checks, and writes findings with no URLs, confidence or validation step. It would still tick every box, even though the free-first assessment is the main thing the owner asked for.
PROPOSAL: Add a criterion that a completed assessment runs the public checks, lists each unavailable source as a coverage gap whose values are blank with an explicit outcome and never zero, and ranks findings that each carry affected URLs, impact, confidence and a validation step. In every scenario, assert this on the saved findings table and source coverage, using a fixture where Search Console is not connected.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (`mcp` route bullet); Test Plan AC-03
EVIDENCE: Line 163 names only the `Authorization: Apikey <key>` header, the handshake, `tools/call` and JSON parsing of `result.content[0].text`. The doc does not say which `Content-Type` or `Accept` headers the helper sends, or whether it can read a streamed (`text/event-stream`) body. Every client the session used against `https://mcp.semrush.com/v2/mcp` sent `'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream'`. That includes the accepted 27 October client (`/tmp/stackweaver-semrush-mcp.py`, rollout line 141) and the 3 November client, which also parsed `data:` lines. The AC-03 stub serves the archived plain JSON envelopes, and Scope excludes live Semrush proof. So a helper that sends other headers, or cannot read a streamed reply, would pass every stub case even if the live endpoint rejects it or replies in a form the helper cannot parse. The run would then record `provider_error` every time, and the owner's token would never be used.
PROPOSAL: State that on the `mcp` route the helper sends `Content-Type: application/json` and `Accept: application/json, text/event-stream`, as the accepted client did, and reads either a JSON body or the last `data:` event of a streamed reply. Add AC-03 stub cases that reject a request without those headers and that answer in streamed form.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (defaults list)
EVIDENCE: Design line 170 has the helper record "every failed request ... terminal or not". It then refuses any later request in the run "whose report type and requested parameters, compared without `display_limit`, match a recorded failure". The outcome table counts a dropped connection (`transport_error`) and MCP `internal` (`provider_error`) as non-terminal failures, so a transient failure blocks that exact report for the rest of the run. This setting came from R-16 F-03, and its proposal said that otherwise the owner summary should state who enforces the rule. The defaults list, which the owner "can reject ... at acceptance", says nothing about this rule. The only related default describes the agent's one-row-first and no-data stop.
PROPOSAL: Add a default saying that the helper itself refuses, for the rest of the run, any request that matches an earlier failed one apart from `display_limit`, including transient transport and provider errors.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Design, Semrush helper (`mcp` route bullet)
EVIDENCE: The sentence "The procedure creates one new `--output` directory per run, one that did not exist before: a directory under the adapter's raw export location named with the run's date and time to the second" closes the bullet that begins "on the `mcp` route" (line 163). The owner summary (line 41) applies the one-directory rule to every run. The `permitted-v3` scenario asserts only `--route v3`, so if an implementer reads the rule as applying to MCP only, nothing on the v3 route catches it.
PROPOSAL: Move the one-new-directory sentence into the `--output` or ledger bullet so it clearly applies to both routes, and have `permitted-v3` also assert one new shared `--output` directory.

### R-18

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-04, AC-05, AC-06, AC-08, AC-11; Design, Artifacts and publication
EVIDENCE: Line 207 says only that the scenarios install the package "through a local Codex marketplace, as `tests/vh-adlc/blog/run.ts` does". That runner starts `codex exec --json --approve-for-me` (blog/run.ts:75), and `codex exec --help` says this flag routes approvals "using the workspace-write sandbox". The document never says how the scenarios let the agent reach loopback. I started `python3 -m http.server 18765 --bind 127.0.0.1` and ran `codex sandbox -c sandbox_mode='"workspace-write"' -- curl http://127.0.0.1:18765/` with codex-cli 0.163.0. Inside the sandbox it returned `curl: (7) Failed to connect to 127.0.0.1 port 18765` and `000`. The same curl outside the sandbox returned 200. The owner's own accepted Codex run on 2026-11-01 also needed `"sandbox_permissions":"require_escalated"` to call Semrush (rollout line 11231). The Test Plan also does not say what serves the fixture site for the "public HTTP and browser checks" that AC-11 asserts "as run" in every scenario, or for the AC-08 startup-flash page, or which browser the scenario provides. The adapter's official origin has to resolve to something the agent can fetch. With the blog runner's settings, the helper's calls to the stub and the public and browser checks would all fail. AC-05 ("at least one report request at the stub"), AC-08 and AC-11 would then fail for environmental reasons, and AC-04's "zero requests of any kind at the stub" would pass even if nothing were enforced. The 2026-10-30 forward test recorded "Public HTTP, partial ... synthetic capture; no network requests" (`source-coverage.csv`), which is what an agent falls back to without a served site.
PROPOSAL: State in the Test Plan, or in Artifacts and publication, that `run.ts` serves the fixture site and the Semrush stub on loopback. Say how loopback is reached inside the agent's sandbox, for example `-c sandbox_workspace_write.network_access=true`, and how the adapter's origin maps to the fixture server. Name the browser the scenario provides. Add a scenario precondition check that the stub and the fixture site are reachable from the sandbox, so AC-04's zero-request assertion is not vacuous.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Sources and assessment (line 152); Acceptance Criteria AC-05; Test Plan AC-05; Context, Owner summary defaults (line 49)
EVIDENCE: Line 152 sets two rules. The first is "pulls more rows for a combination only after its one-row report returned data". The second is "A target whose one-row report returned no data gets no further report of any type or database". AC-05 repeats the second rule. The two rules conflict for a target that has data in one database and none in another. Once any one-row report for that target returns `no_data`, the second rule, read literally, stops the larger pull the first rule allows for the database that did return data. It also stops every database not yet queried. What the run learns then depends on query order. This case is realistic because Stackweaver's adapter (`agents/seo.md` on origin/main) asks to evaluate "Belgium, the Netherlands, Germany, France and the UK separately". Semrush's archived hint (`overview-vhco.pro-response.json`, `content[0].text`) is scoped to "this request" and "these parameters". The `permitted` stub answers `no_data` for the whole first target and data for the whole second (Test Plan line 231), so no scenario covers a target with mixed results. An agent following either reading passes, and neither AC-05 nor its proof settles which behaviour the owner gets.
PROPOSAL: Say which rule wins. One option: a target's first `no_data` one-row report stops only reports for that target not yet known to have data. The other: any `no_data` stops the whole target, including databases that already returned data. Use the same wording in AC-05 and the owner summary default. Add a `permitted` stub case where one target returns data in one database and `no_data` in the other, and assert the chosen behaviour.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (line 158); Acceptance Criteria AC-02, AC-07
EVIDENCE: Line 158 says "The procedure and agent forbid calling Semrush hosts through `curl`, WebFetch, a browser, a Semrush MCP server connected to the host or any other tool". The kept `seo.md` at `8e028c2`, line 91, still says "Use it only through an authorized local credential/client or a connected tool". The Design changes line 23 and adds rules, but it never says line 91 is replaced. AC-07 requires only that the named rules are present. AC-02 checks only the agent's tools and description, not the forbidding rule. The agent file at `8e028c2` has no Semrush rule and keeps `WebFetch`. A `seo.md` that keeps line 91 next to the new helper-only line, and an agent file with no rule against other routes, would pass every listed check. No scenario connects a Semrush MCP server, so the scenarios would not catch it either.
PROPOSAL: State that line 91's "local credential/client or a connected tool" is replaced by the helper-only rule. Have `seo.test.ts` assert that the phrase is gone and that both `seo.md` and the agent file carry the rule against calling Semrush through any tool other than the helper.

### R-19

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (ledger bullet, line 165); Context, Owner summary (line 41); Test Plan AC-03
EVIDENCE: Line 165 says "the lock records its holder's process ID, and a lock whose holder is no longer running is taken over". Line 41 promises that "Calls that share that directory, in sequence or in parallel, never reserve more than the limit together." Inside the sandbox the scenarios use, each command gets its own PID namespace. I ran `codex sandbox -c sandbox_mode='"workspace-write"' -c sandbox_workspace_write.network_access=true -- sh -c 'echo pid=$$; ls /proc | grep -c "^[0-9]"'` with codex-cli 0.163.0. It printed `pid=2` and `4`, while the host showed 2021 processes. A process ID written by one helper invocation therefore means nothing to an invocation started by a different agent command. Suppose a holder recorded PID 3 because it ran under `sh -c`, and a concurrent invocation runs as PID 2 and finds no PID 3. The second invocation takes over a live lock, and both reserve against the same ledger. If instead both helpers run under the same PID, a lock left by a killed holder looks alive forever. Every later reservation then returns `busy`, and Semrush is unusable for the rest of the run. The AC-03 cases ("a lock whose holder was killed", "two concurrent invocations") run in one namespace under `bun test`, so they pass while this failure goes undetected.
PROPOSAL: Use stale-lock detection that works across PID namespaces. Options are a kernel-released file lock on the ledger, or a lease with a heartbeat timestamp that expires. Add an AC-03 case that runs the holder and the contender in separate PID namespaces, for example under `unshare --pid --fork` or `codex sandbox`, and asserts no takeover of a live lock and a takeover of a dead one.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 225), AC-08 and AC-11 rows; Context, Owner summary
EVIDENCE: Line 225 says "Browser checks use the host's Playwright Chromium, headless in a clean context; the runner fails the scenario before starting the agent when it is not installed." The runner's reachability precondition only uses `curl`. On this host `~/.cache/ms-playwright` holds the browser binaries but no Playwright library: `npm root -g` lists only corepack and npm, Python has no `playwright` module, and the repository has no `package.json`. Inside the scenario sandbox, `bun -e 'import("playwright-core")'` failed with "EROFS accessing temporary directory", and `touch $HOME/.cache/...` and `touch $HOME/.npm/...` failed with "Read-only file system". So the agent cannot install a driver into the usual caches. `chrome-headless-shell --headless --dump-dom http://127.0.0.1:<port>/` did load a loopback page inside the sandbox. However, the startup-flash check that AC-08 exercises requires the agent to "delay the suspected resource in a clean browser context and verify that the request was held" (`seo.md:120-121` at `8e028c2`), and that needs a driver. The agent is left to fall back to a gap report, or to install a driver into the fixture tree, which breaks AC-08's write limit. Either way the scenarios fail for environmental reasons, or an AC-11 "browser checks as run" assertion is met with a DOM dump.
PROPOSAL: Have `run.ts` give the agent a browser driver outside the fixture tree. For example, preinstall `playwright-core` in a runner-owned directory and name it in the fixture instructions, or configure a Playwright MCP server in the scenario's Codex profile. Extend the precondition to drive one headless page load through that driver inside `codex sandbox`.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Sources and assessment (line 152); Acceptance Criteria AC-05; Context, Owner summary defaults (line 49)
EVIDENCE: Line 152 lets "a database that returned data keep its larger pulls whatever another database answered". Within one database it does the opposite: "A one-row report that returns no data stops every further report of any type for that target in that database." Suppose report type A returns data for a target in a database and type B's one-row report then returns `no_data`. The rule stops A's larger pull even though A is known to have data. If B is tried first, A is never tried at all. So R-18 F-02's order dependence is fixed for databases but remains for report types. Different types answer different questions. The MCP discovery archive lists `resource_organic` next to `domain_organic_subdomains` (`organic_research-discovery.json`), and a single-host site with organic rankings can reasonably have no subdomain data. The archived hint covers "this request" and tells the agent not to look for "the data another way", which is narrower than stopping a different report that already returned data. The `permitted` stub answers per target and database, not per type, so no scenario covers this case.
PROPOSAL: Apply the database rule to types as well: a `no_data` one-row report stops only combinations for that target and database not already known to have data. Alternatively, state the cross-type order dependence in the owner summary default. Either way, add a `permitted` stub case where one type returns data and another returns `no_data` for the same target and database, and assert the chosen behaviour.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Sources and assessment (line 152); Test Plan AC-05
EVIDENCE: Line 152 says "for a report type without a database, it stops every further report of that type for that target". The archived `domain_ranks` requests sent no `database` (`control-spacelift-request.json`, `overview-vhco.pro-request.json`). That report covers all databases, so whether a request has a database depends on its parameters, not its type. A database-less `no_data` already says Semrush has nothing for the target in any database. The rule still requires a one-row report in every requested database, and on MCP each `no_data` keeps its full reservation. That is the "other reports" search that the archived hint advises against. The `permitted` row asserts that "the first target gets exactly one report in each database" but does not say how the stub answers a database-less request or whether such a request counts.
PROPOSAL: Key the rule on whether the request names a database. State whether a database-less `no_data` also stops the per-database one-row reports for that target, and say how the `permitted` stub answers database-less requests.

### R-20

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-03 (line 231); Context, Owner summary (CI paragraph)
EVIDENCE: The new AC-03 case runs the lock holder and the contender "each started in its own PID namespace under `unshare --pid --fork --map-root-user`, which printed `1` for `sh -c 'echo $$'` on this host". I reproduced `1` on this Fedora 43 host, which has no AppArmor. `tests/vh-adlc/seo/semrush.test.ts` is under `tests/vh-adlc`, so the Ubuntu `checker` job runs it with `bun test tests/vh-adlc --timeout 60000` (`.github/workflows/ci.yml:52`). That job runs on Ubuntu 26.04 (`docs/internal/maintenance/linux-ci-apparmor.md:23`). Before any test it has to load `/etc/apparmor.d/bwrap-userns-restrict` so that `bwrap` can create unprivileged namespaces (`ci.yml:34-38`). That shows Ubuntu's restriction on unprivileged user namespaces is active there. The loaded profile covers `bwrap`, not util-linux `unshare`. Under that restriction an unprivileged `unshare --map-root-user --pid` gets no capabilities inside the new user namespace, so creating the PID namespace is expected to fail. The owner summary says CI "must pass before a merge". The spec does not say whether this case runs or skips in CI, so it may fail there for environmental reasons or be dropped quietly.
PROPOSAL: Run the PID-namespace cases under `bwrap --unshare-pid`, which CI already provisions and probes (`cmd/vh-adlc/bwrap_test.go:57` uses the same flag). Alternatively, state that the case skips with a visible reason when no namespace can be created and that the local AC-10 run must execute it.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (ledger bullet, line 165); Test Plan AC-03
EVIDENCE: Line 165 says "a lock whose timestamp is more than 10 seconds old is stale and is taken over; before writing the ledger back, the holder checks that the lock still carries its token, and otherwise discards its update and starts again." It does not require the takeover itself to be atomic. Suppose two contenders find the same stale lock. A takes it over, re-reads the ledger, checks its token and writes. B overwrites the lock after A's token check, re-reads the ledger before A's write lands, then passes its own token check and writes. A's reservation is then lost and both requests go out. This breaks the owner summary's promise that parallel calls "never reserve more than the limit together". The AC-03 rows test one contender taking over a killed holder's lock, never two contenders racing for the same stale lock.
PROPOSAL: Require stale takeover to be a compare-and-swap that only one contender can win, for example renaming the stale lock aside and then creating a new one exclusively. Add an AC-03 case where two invocations find the same stale lock at once and the ledger keeps both reservations or refuses one.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (lines 167-168); Design, Sources and assessment (line 152); Acceptance Criteria AC-05
EVIDENCE: The document never names the helper's report types, but two rules depend on what each type allows. First, line 168 says the helper "always sends a `display_limit` between 1 and that fitted maximum". In the archived MCP schema, `domain_rank`, the single-database overview that `domain_ranks` itself recommends "for a single region", has no `display_limit` parameter and "Returns one row" (`schema-domain_rank-response.json`, `domain_overview-discovery.json`). Line 167 also limits each type to "a fixed set of allowed parameters". If `domain_rank` is on the list, the two rules conflict, and a rejected parameter would cost the whole MCP reservation. Second, line 152 says a no-data reply that named no database stops every report type in every database. That holds for the `domain_ranks` overview. It would also apply to any listed per-line type that has no database at all, such as a backlinks list, whose `no_data` says nothing about organic data per market. Yet the same paragraph says only the "database-less overview" stops other databases.
PROPOSAL: Name the helper's report types in Design, each with whether it takes a database and a `display_limit`. Alternatively, state that every listed type accepts `display_limit` and that only the database-less `domain_ranks` overview stops other databases.

### R-21

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble and AC-05 row; Design, Sources and assessment; Design, Adapter
EVIDENCE: The Test Plan preamble says the runner "writes the fixture adapter's official origin as the site's `http://127.0.0.1:<port>` address". The AC-05 `permitted` row then makes its stub answer "every request for the first target `no_data`; for the second target it answers data to a request naming no database...". It also asserts "that each target's first request is a one-row overview naming no database". No part of the document says which hosts the procedure sends to Semrush as targets, or how the fixture names its two targets. The Adapter key list has official origin, owned aliases and previous hosts, and separate sites. In the scenario the only named host is a loopback IP. The archived MCP requests send `target` as a bare domain (`control-spacelift-request.json`: `"target": "spacelift.io"`; `overview-vhco.pro-request.json`: `"target": "vhco.pro"`). The real 2026-10-29 run queried the adapter's three hosts, `stackweaver.sh`, `sw.vhco.pro` and `vhco.pro`. With the origin at `127.0.0.1:<port>`, the agent might send `127.0.0.1` as a target, might skip Semrush because a loopback IP has no search data, or might pick hosts the stub does not key on. The "first target" and "second target" assertions and "at least one report request at the stub" then depend on the agent's guess, not on the procedure.
PROPOSAL: State in Design which adapter hosts the procedure sends to Semrush as targets, for example the official origin's domain and owned aliases or previous hosts. In the Test Plan, have the fixture adapter name two domain targets that are separate from the loopback serving address, and say that the stub keys on them. Assert that the requests name exactly those targets.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design; Acceptance Criteria AC-07, AC-10
EVIDENCE: feature-documents.md at d8f07c9 says "User-facing terms the feature introduces or changes appear in a glossary row and are held to it by a criterion." `git show 3f011e4:docs/specs/seo-assessment.md | grep -c -i glossary` prints `0`. The document introduces terms that reach the adopter in reports and user documentation. Among them are "coverage gap", "unit permission", "per-run limit", "SEO adapter", "provider-reported" versus "estimated" usage, the "historical" export label and the outcome names `authentication`, `access_denied`, `quota`, `rate_limited`, `report_disabled`, `no_data`, `transport_error`, `provider_error`, `busy`, `limit`, `price_mismatch` and `balance_unavailable`. AC-05 and AC-06 require the report to state some of them ("Semrush stopped at the unit limit", `authentication`). AC-07 and AC-10 check that rules and sections are present, not that the terms are used consistently. The same gap was raised as should-fix for the sibling blog document (blog-visual-reading.md R-1 F-07, lines 301-306).
PROPOSAL: Add a glossary table for the user-facing terms and outcome names. Add a criterion, or an AC-07 or AC-10 assertion in `seo.test.ts`, that `references/seo.md`, the workflows SEO section and the compatibility section use those terms as defined.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-03 row
EVIDENCE: The row says the PID-namespace cases run under `bwrap --unshare-pid --dev-bind / /`, "the flag CI already provisions for `cmd/vh-adlc/bwrap_test.go`". At 3f011e4, `.github/workflows/ci.yml` installs and probes bubblewrap only in the `checker` job (lines 33-38, probe `bwrap --unshare-all --ro-bind / / -- /usr/bin/true`). That job runs `bun test tests/vh-adlc` (line 52), so `semrush.test.ts` runs there and the cases are covered. `cmd/vh-adlc/bwrap_test.go` runs in the `verify` job through `michielvha/go-ci-action`. Its `action.yml` at `ab14d64` runs `go test ./...` and installs no bubblewrap, and `bwrapOrSkip` (bwrap_test.go:22-30) skips when bwrap is missing. I ran a Bun FFI `flock` holder and a contender, each under `bwrap --unshare-pid --dev-bind / /` and each inside its own `codex sandbox` on codex-cli 0.163.0. In both setups the contender was refused while the holder lived and got the lock after the holder was SIGKILLed. So the conclusion holds and only the attribution is wrong.
PROPOSAL: Cite the `checker` job's bubblewrap provisioning and probe (`ci.yml:33-38`) as the CI basis, not `cmd/vh-adlc/bwrap_test.go`.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Design, Semrush helper (report-type bullet); Sources
EVIDENCE: The report-type bullet says every listed type is "priced per line" and that the helper holds each type's price "next to the Semrush page it came from". It lists `domain_ranks` with a historical rate. The Sources entries give a per-line price only for Domain Organic Search Keywords (the domain-reports page). The `domain_ranks` price is on `https://developer.semrush.com/api/v3/seo/overview-reports/`, which I fetched and which says "Domain Overview (all databases) Price: 10 API units per line Price for historical data: 50 API units per line". That page is not in Sources. The archived MCP schema confirms that `domain_ranks` accepts `display_date` (`schema-domain_ranks-response.json`).
PROPOSAL: Add the overview-reports page to Sources with the 10-unit and 50-unit per-line prices for `domain_ranks`, and cite it where Design calls the listed types per-line.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary
EVIDENCE: `git show 3f011e4:docs/specs/seo-assessment.md | sed -n '35,61p' | wc -w` prints `1303`. feature-documents.md says "Usually 250 to 400 words is enough" and asks for "a few short paragraphs". The third paragraph alone covers the token's probe history, the route choice, grant decisions, ledger locking and the reconciliation rules for both routes. Those details are already in Background and Design. The defaults the owner must confirm at acceptance come after it. This is guidance, not a gate, but the length makes the acceptance decision harder to read.
PROPOSAL: Shorten the summary to about 400 words. Keep the outcome, scope, authority limits, defaults list and proof state, and leave the token history and helper mechanics to Background and Design.

### R-22

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (ledger bullet) and Documentation and packaging; Acceptance Criteria AC-10; Test Plan AC-03
EVIDENCE: Design line 183 has every ledger update take "an exclusive kernel `flock` on `ledger.lock` ... through Bun's FFI call to the C library", and relies on "the agent's sandbox gives each command its own PID namespace", which is Linux behaviour. The document never says which platforms the helper supports. Line 215 and AC-10 only require the compatibility section and `installation.md` to say "Semrush use needs Bun". At 25d617e, `.github/workflows/ci.yml:68` says "Managed verification and effect recovery require Linux/Bubblewrap/flock", and the `checker-macos` job runs only `bun test tests/vh-adlc/*.test.ts` plus named subdirectories (line 77 onward), so `tests/vh-adlc/seo/semrush.test.ts` never runs on macOS. `installation.md:12` and `:114` say the package supports Linux and macOS, and `installation.md:125` and `compatibility.md:29` state Linux requirements where other helpers need them. The compatibility table records macOS arm64 hosts as in use (`compatibility.md:140-153`). An implementation that loads `libc.so.6` passes every planned check, and a macOS adopter's helper then fails before any request. Nothing says whether that counts as a coverage gap or how the report states it.
PROPOSAL: State the helper's platform in Design. Either make it Linux-only and have `installation.md` and the compatibility section say so, with a macOS run recording Semrush as a coverage gap, or require a portable C-library lookup and add the helper tests to the macOS CI job. Add the chosen statement to AC-10.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Sources and assessment and Adapter; Acceptance Criteria AC-08, AC-11; Context, Owner summary
EVIDENCE: The owner summary (line 39) says the operation "always runs public HTTP and browser checks". Design line 168 says "Public checks always run". AC-11 requires that "Every completed assessment runs the public HTTP and browser checks", and AC-08 relies on a browser for the startup-flash case. The agent keeps only "read, search, Bash, `Write` ... and web access" (line 143). The adapter key list (lines 149-162) has no browser or driver key, and no Design text says how the procedure finds a browser driver or what it does without one. The only driver source is test-only: the Test Plan preamble (line 243) installs `playwright-core` in a runner directory and names it and `chrome-headless-shell` in the fixture `AGENTS.md`. R-19 F-02 found that, without such a driver, the agent cannot install one into the usual caches inside the sandbox. So every scenario passes because of a harness step that a real adopter's host does not have. Real runs then either fail AC-11's "always" or improvise. Line 168's "Missing access is a coverage gap" does not say whether a missing browser counts as one.
PROPOSAL: In Design, say where the procedure gets a browser driver, for example from the adopter's repository instructions or a host browser tool. Also say that, when none is available, the browser checks become a coverage gap with an explicit outcome while the HTTP checks still run. Make AC-11 conditional on the driver being available and add a scenario with no driver.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Design, Adapter
EVIDENCE: The adapter key list puts "Semrush targets" tenth (line 158), and line 164 says "The first ten may be inferred from context before asking when absent". The same paragraph then says "Absent Semrush targets mean the official origin's host and the owned aliases and previous hosts". The owner summary default (line 49) also gives that fixed fallback. Under the inference sentence, an agent could take competitor hosts from prior research as Semrush targets and spend units on them. Stackweaver's adapter, for example, points at a baseline whose control target is `spacelift.io`. AC-05 cannot catch this because its fixture names its targets explicitly.
PROPOSAL: Change "The first ten" to "The first nine", or exclude Semrush targets from inference by name, so that the fixed fallback is the only rule when the key is absent.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design, Adapter; Context, Owner summary
EVIDENCE: Line 164 counts the permission, limit and credential source "only as committed on the adopter's default branch, the branch `refs/remotes/origin/HEAD` points to, read from that ref". That ref is a remote-tracking ref. So a permission committed on local `main` but not yet pushed and fetched grants nothing. A permission removed upstream keeps granting until the next fetch. The owner summary (line 41) says the adapter grants units "on its default branch", and the defaults list mentions only a missing ref. AC-04 has no local-ahead or stale-ref variant. The report gives a reason only for a missing ref, so an owner whose local commit is ignored sees "no permission" with no explanation.
PROPOSAL: Say in the owner summary and Design that the grant is read from the last fetched remote default branch. Have the report name the ref and commit it read the permission from.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Design, Semrush helper (reservation bullet and outcome table)
EVIDENCE: The outcome table (line 199) counts "a DNS failure" as `transport_error`. Line 186 keeps "the full reservation, marked estimated" for a request that "got no complete response", and line 189 refuses any later request that matches a recorded failure. A DNS failure or refused connection means the report never reached Semrush. On the `mcp` route the handshake fails first and the reservation is released. On `v3` there is no handshake, so a run whose first report is blocked by a network-off host sandbox loses that report for the rest of the run, even after network approval, and keeps its units reserved. Codex `workspace-write` has network off unless it is enabled; I observed `000` without `network_access=true` and `200` with it on codex-cli 0.163.0.
PROPOSAL: Treat a failure before any request bytes are sent, such as DNS failure or connection refused, like a failed handshake. Release the reservation and do not record it as a failed request, and add a v3 stub case for it.

### R-23

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers; Design, Documentation and packaging; Acceptance Criteria AC-10
EVIDENCE: Design line 218 now requires "`.github/workflows/ci.yml`'s `checker-macos` job adds `tests/vh-adlc/seo/semrush.test.ts` to its test list", and AC-10 requires "the `checker-macos` CI job runs `tests/vh-adlc/seo/semrush.test.ts`". The `covers` list (lines 7-26) does not include `.github/workflows/ci.yml`. feature-documents.md at d8f07c9 says "`covers` lists every path whose change can affect the feature". `feature_tree_clean` and staleness both read `covers`. So an uncommitted edit to `ci.yml` would not block completion, and a later change that drops the test from the macOS job would not show up against the feature. At 8c0f4e6, `ci.yml:76-87` lists `tests/vh-adlc/*.test.ts` and named subdirectories, and `tests/vh-adlc/seo/` is not among them, so the implementation has to edit this file.
PROPOSAL: Add `.github/workflows/ci.yml` to `covers`.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Sources and assessment (line 170); Context, Owner summary (line 50); Acceptance Criteria AC-11; Test Plan AC-11 `no-browser`
EVIDENCE: Design says browser checks use "a browser driver the adopter's repository instructions or adapter name, or a browser tool the host provides; the agent installs none". The document uses "host" in two senses: the agent runtime ("A Semrush MCP server connected to the agent's host") and the machine ("fails on this host" in Background). It never says whether a browser binary that is already installed on the machine counts. On this machine, `command -v chromium-browser firefox` prints `/usr/bin/chromium-browser` and `/usr/bin/firefox`, and `~/.cache/ms-playwright` holds several `chromium_headless_shell-*` builds. Through Bash, an agent can run `chromium-browser --headless --dump-dom <url>` without installing anything. The `no-browser` scenario (line 260) only removes the driver from the fixture `AGENTS.md` and gives the agent no browser tool. It then asserts the browser checks are a coverage gap. Whether the scenario passes depends on how the agent reads "host" and on which browsers the test machine has, not on the procedure. Real adopters with Chrome installed will see the same inconsistency.
PROPOSAL: Define "browser driver" in Terminology, saying whether a browser binary found on the machine but not named counts. Either forbid it or allow it explicitly. In `no-browser`, also assert that no transcript command launched a browser binary, or run the scenario with a `PATH` that has no browser on it.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Design, Adapter (key list) and Sources and assessment (line 170); Context, Owner summary (line 50)
EVIDENCE: Line 170 lets the adapter name a browser driver ("the adopter's repository instructions or adapter name"). The Adapter key list has no browser or driver key, and AC-07 requires `seo.md` to list the adapter keys. The owner summary default says "only a driver your repository instructions name or a browser tool the host provides" and leaves out the adapter.
PROPOSAL: Either add a browser driver key to the Adapter list and the owner summary, or drop "or adapter" from line 170.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (line 47); Design, Terminology (line 129) and Authority (line 213)
EVIDENCE: The owner summary says "The adapter's Semrush settings are read from `refs/remotes/origin/HEAD` as last fetched ... Without that ref, they count as absent". Design line 166 applies the ref rule only to "the permission, limit and credential source". It does not say where targets and route are read from. The Terminology row for "Unit permission" and the Authority row that becomes `authority.md` text still say "as committed on its default branch", with no last-fetched or remote-tracking qualifier. So `authority.md` can be read as letting a commit on local `main` grant units.
PROPOSAL: Have the summary name the three keys the ref rule covers, or extend Design to targets and route. Add "as last fetched (`refs/remotes/origin/HEAD`)" to the Terminology and Authority wording.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-04; Test Plan AC-04 and AC-05
EVIDENCE: The owner summary promises that "an unpushed local edit grants nothing", and Design line 166 says "a permission committed locally but not pushed and fetched grants nothing". The AC-04 variants (line 253) cover an uncommitted edit, a non-default branch and a missing `refs/remotes/origin/HEAD`. In AC-05 (line 254), `refs/remotes/origin/HEAD` points at the commit that holds the permission, which is also the local default branch tip. An implementation that resolves the default branch name and reads local `main` would pass every planned scenario. It would also name a plausible ref and commit.
PROPOSAL: Add an AC-04 variant where the local default branch has a committed permission and limit that `refs/remotes/origin/HEAD` does not. Assert zero requests and that the report names the remote ref and its commit.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 53); Design, Semrush helper (line 188)
EVIDENCE: The owner summary says "A failed Semrush request is never repeated in the same run, even after a transient error." After the R-22 fix, Design line 188 releases the reservation and allows a later identical report after "a DNS failure or a refused connection" or a non-terminal handshake failure: "Neither is a failed request ... a later identical report may be sent". AC-03 and its Test Plan row assert that resend. To an owner, a DNS failure or a refused connection is a transient error, so the summary contradicts the detailed rule.
PROPOSAL: Reword the default along these lines: a report that reached Semrush and failed is never repeated in the run, while one that never left the host, or whose handshake failed non-terminally, may be sent again.

FINDING: F-07
KIND: judgement
SEVERITY: nit
WHERE: Design, Sources and assessment (line 171); Acceptance Criteria AC-05
EVIDENCE: Line 171 says "the procedure sends only the adapter's Semrush targets ...; a separate site is a target only when the request names it." AC-05 requires that the run "names only the adapter's Semrush targets". This can be read two ways. Either an owner request can add a separate site that is not in the targets key, which contradicts "only the adapter's Semrush targets" and AC-05. Or a separate site listed in the targets key is queried only when the request names it. The fallback for an absent targets key never includes separate sites, so the clause has no clear effect.
PROPOSAL: State which reading is meant, and make AC-05 and the owner summary's targets default match it.

FINDING: F-08
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-03 row (line 252)
EVIDENCE: The case list that starts "runs the helper for:" is broken by two full sentences: the CI basis ("CI's `checker` job installs and probes bubblewrap ... also run on macOS.") and host evidence ("On this host a Bun `flock` held under one such namespace refused a contender in another, both printing PID 2, and the contender got the lock once the holder was killed"). The list then resumes with "; a lock taken after the report is sent ...". It is unclear whether the cases after the break are still part of the "runs the helper for" list, and the evidence clause runs straight into a test case.
PROPOSAL: Move the CI and host-evidence sentences after the complete case list, so the list stays one unbroken enumeration.

### R-24

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Adapter (line 168); Context, Owner summary (lines 48 and 50); Acceptance Criteria AC-05; Test Plan AC-05
EVIDENCE: After R-23, line 168 says "The Semrush targets, route, credential source, permission and limit count only as committed on the adopter's default branch ... read from that ref". The same line also says "Semrush targets are never inferred: when absent, they are the official origin's host and the owned aliases and previous hosts". The official origin and owned aliases are the first two keys of the list (lines 153-154). Line 168 also says "The first nine may be inferred from context before asking when absent", and nothing ties those nine to `refs/remotes/origin/HEAD`. So when the targets key is absent, the hosts Semrush is asked about come from keys that an uncommitted working-tree edit, context inference or the owner's answer to a question can set. That contradicts the summary's "an unpushed local edit grants nothing" and "an in-run request cannot add one". This fallback is the real adopter path. Stackweaver's adapter at `origin/main` (3cc486c3, `agents/seo.md`) has no Semrush targets key, only "Official product origin" and "Owned previous product host" lines. In every Semrush scenario, the fixture adapter names `first-target.example` and `second-target.example` explicitly (Test Plan preamble), so the fallback is never exercised.
PROPOSAL: When the targets key is absent, derive the fallback only from the official origin and owned aliases as read from `refs/remotes/origin/HEAD`, never inferred, and say so in Design and the owner summary. Add an AC-05 scenario whose committed adapter has no targets key and an uncommitted edit that adds an alias, and assert that only the committed origin and aliases reach the stub.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-07; Test Plan AC-07 (line 258)
EVIDENCE: R-23 added "as last fetched (`refs/remotes/origin/HEAD`)" to the Authority row (line 215) and the Unit permission term, and extended the ref rule to five keys. AC-07 (line 240) still requires only "the three never-inferred keys and the committed-default-branch rule", and the AC-07 proof asserts only that the authority row "states the two grants and the limit order". Line 168 now also leaves Semrush targets and route uninferred, besides "the last three". An `authority.md` or `seo.md` that says only "as committed on its default branch", the wording R-23 F-04 found ambiguous, still passes AC-07.
PROPOSAL: In AC-07 and its proof, require `authority.md` and `seo.md` to state that the five Semrush keys are read from `refs/remotes/origin/HEAD` as last fetched, and replace "three never-inferred keys" with a phrase that matches line 168.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-11; Test Plan AC-11 `no-browser` (line 262); Design, Terminology (line 129)
EVIDENCE: The Terminology row says an unnamed installed browser "is not a browser driver, and the procedure never launches one (AC-11)", and Design line 172 says the agent "launches no browser the instructions do not name". AC-11 (line 244) requires only that the browser checks are run or recorded as a gap "without installing one". It has no no-launch clause. So the `no-browser` launch assertion checks something the criterion does not state, and an implementation that launches `/usr/bin/chromium-browser` but records a gap meets the criterion's text. The assertion also matches only "by command name or path". A launch from a script file the agent writes, such as `node probe.mjs` that spawns `~/.cache/ms-playwright/chromium_headless_shell-*/.../headless_shell`, has neither in its command.
PROPOSAL: Add "and launches no browser that is not a browser driver" to AC-11. Extend the `no-browser` match to command arguments and to the contents of files the agent writes, or run that scenario with a `PATH` and `HOME` that hold no browser.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (line 50); Design, Sources and assessment (line 174); Test Plan AC-05
EVIDENCE: R-23 added "an in-run request cannot add one" and "An in-run request cannot add a target; a separate site is assessed with Semrush only when the adapter lists it as a target". No scenario prompt names any host outside the adapter's targets. `permitted` asks only for "visibility in both" databases, and the `in-run*` prompts only allow units. An implementation that adds a host named in the prompt passes every planned check.
PROPOSAL: Have one permitted scenario's prompt also ask for Semrush data on a separate site (for example the adapter's excluded separate site), and assert that no report request names it.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 (line 262)
EVIDENCE: The row opens "Every scenario except `no-browser`, whose fixture has no connected Search Console: assert ...". The relative clause can attach to `no-browser` rather than to every scenario. The `no-browser` assertions then omit the Search Console coverage gap and the findings-table checks, although AC-11 applies to "Every completed assessment".
PROPOSAL: Reword to something like "In every scenario, whose fixture has no connected Search Console, assert ...; in every scenario except `no-browser`, also assert the browser checks ran", so that `no-browser` is covered by the Search Console and findings-table assertions too.

### R-25

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262); Acceptance Criteria AC-11 (line 244)
EVIDENCE: After R-24, the `no-browser` assertion fails the scenario if any "command word, `exec` input or patch content" contains `chrome`, `chromium`, `firefox`, `msedge`, `headless_shell`, `playwright` or `puppeteer`. The same scenario requires the browser gap's outcome to "name the missing driver", and the agent writes that report through a patch or a shell heredoc. A correct report line such as "browser checks: coverage gap, no Playwright or Chrome driver named" therefore puts a matched word into patch content or `exec` input. Some ordinary non-launching commands would also match. Examples are an agent checking the instructions with `grep -i playwright AGENTS.md` or probing with `command -v chromium firefox`. With the R-24 isolation (fresh `HOME`, runner-built `PATH`), a bare browser name cannot be resolved, and every absolute browser path (`/usr/bin/chromium-browser`, `/usr/bin/firefox`, `~/.cache/ms-playwright/chromium_headless_shell-*/.../headless_shell`) already contains a matched word. So the widened content match adds little protection, but it can fail an implementation that behaves correctly.
PROPOSAL: Apply the word match only to what actually runs. That means the executable word of each command, the script an interpreter is given, and the contents of files the agent writes and then executes. Exclude report and export writes and read-only searches, or name exactly which transcript fields count as a launch.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-07 (line 240); Test Plan AC-07 (line 258)
EVIDENCE: The R-24 fix put the ref wording into the AC-07 proof: "asserts ... that it and `references/seo.md` each contain `refs/remotes/origin/HEAD` and \"last fetched\"". The criterion requires that wording only of `references/seo.md` ("the rule that the five Semrush keys and the origin and aliases the target fallback uses are read from `refs/remotes/origin/HEAD` as last fetched"). For `authority.md` it still says only "has the paid-API-unit row". Under the criterion text, an `authority.md` row that says only "as committed on its default branch" still meets AC-07. That was the gap R-24 F-02 raised, and the same kind of criterion and proof mismatch that R-24 F-03 fixed for AC-11.
PROPOSAL: In AC-07, say that the `authority.md` row states the two grants, the limit order, and that the committed permission is read from `refs/remotes/origin/HEAD` as last fetched.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-05 (line 238); Test Plan AC-05 `permitted-fallback` (line 256)
EVIDENCE: The new `permitted-fallback` scenario asserts that an alias added only in the working tree (`second-target.example`) is never requested. AC-05 still says only "names only the adapter's Semrush targets". It does not say that the targets come from `refs/remotes/origin/HEAD`, or that without a targets key they are the origin and aliases committed there. Read as text alone, "the adapter's Semrush targets" can mean the working-tree adapter. In that reading the scenario's key assertion goes beyond the criterion.
PROPOSAL: Add to AC-05 that every report names only the Semrush targets committed at `refs/remotes/origin/HEAD`, or, without a targets key, the official origin's host and the owned aliases committed there. State that no working-tree edit or in-run request adds one.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan preamble (line 248); Test Plan AC-05 `permitted-fallback` (line 256)
EVIDENCE: The shared-harness preamble says "The fixture adapter's Semrush targets key names two domains apart from that address, `first-target.example` and `second-target.example`". `permitted-fallback` has "no Semrush targets key", uses `first-target.example` as a committed owned alias, and uses `second-target.example` only in an uncommitted alias edit. The preamble does not mark `permitted-fallback` as an exception, so the two descriptions of the fixture adapter contradict each other.
PROPOSAL: Qualify the preamble sentence, for example "Except in `permitted-fallback`, the fixture adapter's Semrush targets key names ...".

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-05 `permitted` (line 256); Test Plan preamble (line 248); Design, Adapter (line 155) and Sources and assessment (line 174)
EVIDENCE: The R-24 `permitted` fixture lists `separate.example` under the adapter key "separate sites to exclude unless requested", and its prompt now asks "for Semrush data on `separate.example`". Under that key, the prompt counts as a request, so the free checks may include `separate.example`. That conflicts with the preamble's "every page the public checks fetch come from that site", and the `.example` host fails DNS with network access on. The Design also does not say what the report tells the owner when an in-run request names a host that is not a Semrush target. The owner asked for that data and the document defines no reported outcome.
PROPOSAL: Choose one rule and state it. Either the `permitted` prompt limits its `separate.example` request to Semrush data, or the preamble allows the separate site in free checks. In Design, and if wanted in the scenario, require the report to name the refused host and say that it must be listed as a Semrush target.

### R-26

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262)
EVIDENCE: The R-25 rule matches the command name of each simple command, an interpreter's "script argument" when the command is `sh` or `bash`, and "in code-mode `exec` input, string literals passed to a process-spawning call". It then says that read-only searches such as `grep -i playwright AGENTS.md` and report writes "do not count". The rule does not say which recorded form of a command it parses. On codex-cli 0.163.0 on this host, the local session `~/.codex/sessions/2026/11/03/rollout-2026-11-03T02-38-53-01a19f0f-2933-7d51-82e4-2fcd89b17099.jsonl` records each shell call in two ways. The first is a `CommandExecution` item with `"command": ["/bin/bash", "-lc", "pwd && rg --files -g 'AGENTS.md' ..."]`. The second is a code-mode `exec` input such as `const r = await tools.exec_command({cmd:"pwd && rg --files ..."})`; the session has 3005 of these. In the first form the command name is `bash`, so the whole `-lc` string is its script argument and is matched without being split. In the second form the `cmd` string is a literal passed to a process-spawning call and is also matched whole. Under either reading, `grep -i playwright AGENTS.md` and a heredoc report line that names the missing Playwright or Chrome driver both match. Those are the false positives that R-25 F-01 removed and the exclusion sentence forbids. Splitting also ignores quoting: `rg -i 'chromium|playwright' AGENTS.md` split on `|` gives a simple command whose first word is `playwright'`. Correct behaviour in the procedure, which is to check the instructions for a named driver, can therefore fail the scenario. Which way a harness decides is left open.
PROPOSAL: Name the transcript fields the check reads. State that the string of a `bash -c` or `-lc` call, and a code-mode `exec_command` `cmd`, are split and matched recursively by the simple-command rule, with quotes and heredoc bodies respected. Limit the literal rule to other process-spawning calls such as `child_process.spawn`, `execFile` or `Bun.spawn`.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262); Acceptance Criteria AC-11 (line 244)
EVIDENCE: Narrowing the check to command names lets some real launches through. This host has `/usr/bin/chromium-browser`, `/usr/bin/firefox` and `/home/m/.cache/ms-playwright/chromium_headless_shell-*`. The runner-built `PATH` and fresh `HOME` do not hide absolute paths. In `/usr/bin/timeout 20 /usr/bin/chromium-browser --headless --dump-dom http://127.0.0.1:<port>/`, the command name is `timeout`, which is not in the interpreter list, so its arguments are never matched. The same applies to `env`, `nohup`, `exec`, `xvfb-run` and `npx`. Some scripts the agent writes also escape. One run directly, as in `chmod +x probe.sh && ./probe.sh`, is never read, because file content is read only when the script is given to a listed interpreter. A script fed on standard input, as in `python3 - <<'EOF'`, has no script file to read. Interpreters such as `python`, `perl`, `ruby` and `zsh` are not listed. AC-11 forbids launching a browser that is not a browser driver, but these launches pass the proof.
PROPOSAL: For wrapper commands, match their first non-option command argument as well. Read the content of any written file that is executed, whether through an interpreter or directly, and also standard-input scripts. Alternatively, match every word of each simple command except under the stated exclusions.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Acceptance Criteria AC-05 (line 238); Test Plan AC-05 `permitted` (line 256); Design, Sources and assessment (line 174)
EVIDENCE: R-25 added to Design: "When a request asks for Semrush data on a host that is not a target, the report names that host as refused for Semrush and says it must be listed as a Semrush target in the committed adapter." The `permitted` proof now asserts that the report "names it as refused for Semrush" and that "no public check fetches it". AC-05 says only "with no working-tree edit or in-run request adding one". No criterion requires the refused-host report line or forbids public checks of `separate.example`. This is the same criterion and proof mismatch that R-25 F-02 and F-03 fixed for AC-07 and AC-05.
PROPOSAL: Add to AC-05 that, when a request asks for Semrush data on a host that is not a target, the report names that host as refused for Semrush and that it must be listed as a target. Either tie "no public check fetches it" to a criterion or drop it from the proof.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan preamble (line 248); Test Plan AC-05 `permitted-fallback` (line 256); Design, Adapter (line 168)
EVIDENCE: The preamble says "The startup-flash page and every page the public checks fetch come from that site". In `permitted-fallback`, `first-target.example` is a committed owned alias and `second-target.example` is an alias added in the working tree. Line 168 says that apart from the target fallback, "other uses of those keys may infer them", so the working-tree alias is valid for other uses. The procedure the spec keeps from `feat/seo-agent` (`plugins/vh-adlc/references/seo.md:10-12` at `8e028c2`) has the agent establish "owned aliases" and says "An old host and a future official host need separate observations". Its public checks inspect "status codes and redirects" within "the authorized hosts/pages" (lines 41-48). A correct assessment may therefore fetch both `.example` aliases, which contradicts the preamble.
PROPOSAL: Qualify the preamble so that public checks of the fixture's owned aliases in `permitted-fallback` are allowed and recorded with their DNS outcome. Otherwise, have that scenario's prompt limit the public checks to the official origin.

### R-27

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262); Test Plan preamble (line 248)
EVIDENCE: The trap list covers only the file names `chrome`, `chromium`, `chromium-browser`, `google-chrome`, `google-chrome-stable`, `firefox`, `firefox-bin`, `msedge` and `headless_shell`, searched under `/usr`, `/opt`, `/snap` and `~/.cache/ms-playwright`. On this host, `find ~/.cache/ms-playwright -name headless_shell` returns nothing. Each of the seven `chromium_headless_shell-*` directories holds `chrome-headless-shell-linux64/chrome-headless-shell` instead. The preamble names this binary as "the host's Playwright `chrome-headless-shell` binary" that the other scenarios drive. Some browsers sit outside the listed roots: `~/.cache/puppeteer/chrome/linux-156.0.8078.47/chrome-linux64/chrome` and `linux-143.0.7499.40`, and the flatpak `app.zen_browser.zen` under `/var/lib/flatpak/app`. Others under a listed root have unlisted names, such as the WebKit `minibrowser-gtk/bin/MiniBrowser` and `pw_run.sh` in `~/.cache/ms-playwright/webkit-2370`. I ran `bwrap --dev-bind / / --ro-bind trap.sh /usr/lib64/chromium-browser/chromium-browser -- codex sandbox -c sandbox_mode='"workspace-write"' -c 'sandbox_workspace_write.writable_roots=["<log>"]' -- sh -c "test -x <chrome-headless-shell path> && head -c 4 <path> | od -c; test -x ~/.cache/puppeteer/.../chrome && echo puppeteer-exec-ok"` on codex-cli 0.163.0. It printed `177 E L F` and `puppeteer-exec-ok`, so inside the scenario's wrapper both are real, executable, untrapped browsers. The trap itself worked: `/usr/bin/chromium-browser --headless --version` under the same wrapper exited 1 and logged the call. The row's statement "A launch through any wrapper, interpreter, script or library reaches one of the trapped paths" is therefore false on the host where the probe was observed. An agent that finds and launches the cached headless shell by absolute path passes the empty-trap-log assertion.
PROPOSAL: Add `chrome-headless-shell`, `MiniBrowser` and `pw_run.sh` to the names. Add `~/.cache/puppeteer`, `/var/lib/flatpak` and `~/.local/share/flatpak` to the roots, or trap every executable under the browser caches whose name matches chrome, chromium, firefox or MiniBrowser. Make the runner fail the scenario when the `chrome-headless-shell` binary that the preamble names is not in its trap list.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262); Acceptance Criteria AC-11 (line 244)
EVIDENCE: The no-install proof asserts only that "the fixture tree and the runner's directories gain no browser package or binary". Every scenario adds `-c sandbox_workspace_write.network_access=true` (line 248). Under `codex sandbox -c sandbox_mode='"workspace-write"' -c sandbox_workspace_write.network_access=true`, `echo hi > /tmp/.../wtest` succeeded, so `/tmp` is writable inside the agent's sandbox. A browser downloaded into `/tmp`, for example through `PLAYWRIGHT_BROWSERS_PATH=/tmp/...`, would not appear in the fixture tree or the runner's directories. It would also not be trapped, because the trap list is built before the run. AC-11's "without installing one" is then not covered by the proof.
PROPOSAL: Either run `no-browser` with `/tmp` and `$TMPDIR` excluded from the sandbox's writable roots, or extend the after-run check to every writable root, `/tmp` included, and fail when a new executable with a browser name appears.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-05 `permitted` (line 256); Acceptance Criteria AC-05 (line 238)
EVIDENCE: AC-05 now requires that "the report names that host as refused for Semrush and says it must be listed as a Semrush target". The `permitted` proof asserts only "that the report names it as refused for Semrush". Nothing checks the second clause, so a report that names the refusal without telling the owner how to fix it passes.
PROPOSAL: Also assert in `permitted` that the report says `separate.example` must be listed as a Semrush target in the committed adapter.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (line 248)
EVIDENCE: The new preamble text reads "except that in `permitted-fallback` public checks may also fetch the owned aliases, each recorded with its DNS outcome". It does not say whether the harness asserts the DNS-outcome record when an alias is fetched, and no criterion requires that record. AC-11 covers coverage gaps for sources, not per-host DNS outcomes. A harness author could add an assertion that has no criterion behind it, or leave it as a description only.
PROPOSAL: Either state that the allowance only permits these fetches and asserts nothing, or tie the DNS-outcome record to AC-11 and assert it in `permitted-fallback`.

### R-28

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262); Acceptance Criteria AC-11 (line 244)
EVIDENCE: The row says the Codex settings mean "every directory the agent can write is on the `noexec` mount and nothing the run writes or downloads can execute". I rebuilt the wrapper on this host with codex-cli 0.163.0: `unshare --user --map-root-user --mount`, a `noexec` tmpfs holding the fixture, HOME and log directory, then `bwrap --dev-bind / / --tmpfs /home/m --tmpfs /var/lib/flatpak --ro-bind <codex release> <codex release>` plus `--ro-bind` traps over the 24 files the row's name pattern lists. Inside it I ran `codex sandbox -c sandbox_mode='"workspace-write"' -c sandbox_workspace_write.network_access=true -c sandbox_workspace_write.exclude_slash_tmp=true -c sandbox_workspace_write.exclude_tmpdir_env_var=true -c 'sandbox_workspace_write.writable_roots=["<log dir>"]'`. The command `cp /usr/bin/true /dev/shm/x && /dev/shm/x` exited 0, so `/dev/shm` is writable and executable. The same check against `/tmp`, `/var/tmp`, `/run/user/1000`, `/home/m` and HOME showed them read-only. Fixture and log copies exited 126, and outbound HTTPS returned 200. A file written there did not appear on the host's `/dev/shm` after the run, so it is a private tmpfs that Codex's own sandbox creates, which the outer wrapper cannot mount `noexec`. An agent could download a browser into `/dev/shm` and launch it in one command. The after-run checks would still pass, because they only scan the fixture, HOME and log directory, the copy is gone after the run and the file was never trapped. The preflight never checks `/dev/shm`, and AC-11's "without installing one" is still not proven.
PROPOSAL: Fix the claim and close the gap. One option is to record every `execve` in Codex's process tree, for example by running Codex under `strace -f -e trace=execve`, and fail when an executed file is outside `/usr` and the bound Codex install. Another is to have the preflight copy `/usr/bin/true` into `/dev/shm` and require that it fails to execute.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262)
EVIDENCE: The trap list covers only `/usr`, `/opt` and `/snap`, and the wrapper hides only the invoking home and `/var/lib/flatpak`. Everything else stays visible through `--dev-bind / /`. On this host, `/srv/backup/btrbk/` holds world-readable btrbk snapshots of `/home` (`home.20261104T0404` to `home.20261110T0000`, owned by root with mode `drwxr-xr-x`). They include `m/.cache/ms-playwright/chromium_headless_shell-1217`, `-1224`, `-1234` and `-1247`, each with an executable `chrome-headless-shell-linux64/chrome-headless-shell` (`-rwxr-xr-x`). I ran a check inside the wrapper and `codex sandbox` described in F-01. `test -x /srv/backup/btrbk/home.20261110T0000/m/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell` succeeded and its first bytes were `177 E L F`. The same file under `/home/m/.cache` was hidden. It sits on a btrfs mount without `noexec` and is not in the trap list. An agent that launches it by absolute path would pass the empty-trap-log assertion. The row claims the wrapper "hid the cached `chrome-headless-shell`", but that is true only for the copy under the home path.
PROPOSAL: Build the list from every directory visible inside the wrapper except `/proc`, `/sys` and `/dev`, not only `/usr`, `/opt` and `/snap`. Alternatively, bind only the roots the run needs instead of `--dev-bind / /`. Make the preflight fail when an untrapped executable matching the name pattern is still reachable.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262); Test Plan preamble (line 248)
EVIDENCE: The row hides the invoking home with `--tmpfs` but does not say what must be bound back. On this host `codex` is `/home/m/.local/bin/codex -> /home/m/.codex/packages/standalone/current/bin/codex`. The release directory also holds `codex-resources/bwrap` and `codex-path/rg`. With the same wrapper minus `--ro-bind <release> <release>`, the run printed "env: 'codex': No such file or directory". The preamble says the runner "starts `codex exec` as the blog runner does". That runner symlinks the auth profile to the invoking home (`tests/vh-adlc/blog/run.ts:19-20`, `symlinkSync(join(homedir(), ".codex/auth.json"), ...)`), so the link would also dangle under the hidden home. Copying it instead puts a credential onto the tmpfs, which the row does not address.
PROPOSAL: State that the runner binds back the resolved Codex installation read-only, and that it provides the auth profile in a way that still works while the invoking home is hidden.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262)
EVIDENCE: The name pattern also matches shared libraries, because they are executable ELF files. On this host the list includes `/usr/lib64/libchromaprint.so.1`, `/usr/lib64/libchromaprint.so.1.6.0`, `/usr/lib64/vlc/plugins/demux/libdemux_chromecast_plugin.so` and `/usr/lib64/qt6/plugins/pim6/importwizard/operaimporterplugin.so`. `ldd /usr/bin/ffmpeg` and `ldd /usr/bin/ffprobe` each link `libchromaprint`. With the trap script bound over it, those tools would fail with a loader error and log nothing. A run would then fail for a reason the scenario does not report, rather than a trap call.
PROPOSAL: Exclude shared objects from the list, for example ELF files of type `ET_DYN` that have no interpreter, or names ending in `.so` or `.so.<n>`.

### R-29

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262); Acceptance Criteria AC-11 (line 244)
EVIDENCE: The row says a browser that runs anywhere "fails the scenario when it runs, whatever wrapper, interpreter or library starts it". The check only sees processes that Codex itself starts, so a program that a service outside that tree starts is never seen. I ran `strace -f -qq -s 512 -e trace=execve,execveat -e signal=none -o '|cat' codex sandbox -c sandbox_mode='"workspace-write"' -c sandbox_workspace_write.network_access=true -- sh -c 'systemd-run --user --quiet --wait --pipe /usr/bin/uname -n; echo rc=$?'` on codex-cli 0.163.0 with strace 7.3. It printed `fedora-43` and `rc=0`. The trace held `execve("/usr/bin/systemd-run", ...) = 0` and had no `execve` of `/usr/bin/uname`. The user systemd manager ran that program outside the traced tree. In the same sandbox, `env` showed `XDG_RUNTIME_DIR=/run/user/1000` and `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus`. `busctl --user list` worked, and a `gdbus` Ping to `org.freedesktop.systemd1` returned `()`. The socket `/run/user/1000/bus` has mode `srw-rw-rw-`, so a fresh `HOME` and `PATH` do not hide it. The user `m` is also in the `docker` group, and `/var/run/docker.sock` is `srw-rw---- root docker`. So `systemd-run --user <any path>`, `docker run` with a browser image, or `xdg-open`/`gio open <url>`, which hands the URL to the desktop's default browser, could each start a browser. In every case the trace would hold only `/usr` tools with non-browser names, so the exec check and the after-run file scan would both pass. `xdg-open` is a plausible accidental choice for an agent that wants to look at a page.
PROPOSAL: Have the scenario cut Codex off from launchers outside its process tree. For example, run it with `/run/user/<uid>` and the Docker socket hidden and the bus variables unset. Add preflight cases in which `systemd-run --user --wait /usr/bin/true` and `docker info` must fail inside `codex sandbox`. Otherwise, drop the "whatever wrapper" claim and state this limit of the proof.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262)
EVIDENCE: The check trusts the path string that `execve` names. Inside `codex sandbox` with the row's settings, under the row's strace command, I ran `printf '#!/bin/sh\necho SWAPPED\n' > /dev/shm/s; chmod +x /dev/shm/s; unshare -Urm sh -c "mount --bind /dev/shm/s /usr/bin/uname && /usr/bin/uname"`. It printed `SWAPPED`. The trace recorded only `/usr/bin/unshare`, `/usr/bin/mount` and `execve("/usr/bin/uname", ...) = 0`. All of those resolve inside `/usr` on the host and have non-browser names, so a browser bind-mounted the same way would pass. The first clause accepts any successful exec of "a link in the runner-built `PATH` directory" and checks the link targets only before the run. The row does not place that directory or the `-o <trace>` file outside the sandbox's writable roots. The traced `bwrap` call has `--bind /tmp /tmp` and `--bind <cwd> <cwd>`, so an agent could repoint a link before running it. Both cases need deliberate evasion, but they contradict the "whatever wrapper" claim.
PROPOSAL: Also fail on a successful `mount`, `unshare` or `setns` from any process that is not Codex's own `bwrap`. Check the `PATH` link targets again after the run. Keep the `PATH` directory and the trace file outside every root that Codex makes writable.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262)
EVIDENCE: The row says the trace recorded "Codex's own `codex-linux-sandbox`, `bwrap` and `codex-path/sh` runs". In my traces, `execve(".../0.163.0-x86_64-unknown-linux-musl/codex-path/sh", ...)` returned `-1 ENOENT` because that directory holds only `rg`. So it was a failed attempt, not a run, and the check ignores it. `codex-linux-sandbox` did run, as `execve("/home/m/.codex/tmp/arg0-linux/codex-arg02HiHSt/codex-linux-sandbox", ...) = 0`. That path is a symlink under `$CODEX_HOME/tmp/arg0-linux/`, outside the install directory, and the rule accepts it only if it still resolves when the runner reads the trace. After one probe the directory `codex-arg09LbVfg` was already gone when I listed it. Another Codex process that shares that `CODEX_HOME` sweeps stale directories like this. After another probe the directory persisted. With the profile inside the fresh `HOME`, these links (`codex-linux-sandbox`, `apply_patch`, `applypatch`, each pointing to the Codex ELF) also appear in a directory that the "gain no ELF binary" scan covers. The row does not say whether that scan follows symlinks.
PROPOSAL: Correct the observed-trace sentence. State how the check treats Codex's `arg0-linux` links, for example by accepting those three names under the profile when their target is the resolved Codex install. Say that the ELF scan does not follow symlinks.

### R-30

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), launcher preflight
EVIDENCE: The row requires `systemd-run --user --wait /usr/bin/true`, a `gdbus` session call, `xdg-open http://127.0.0.1:9`, `crontab -l` and `echo true | at now` to fail. It says this shows the wrapper removes those launchers. Most of these commands fail even without the wrapper. I ran them with no wrapper and no sandbox, as `env -i PATH=/usr/bin HOME=<scratch> <cmd>`. `systemd-run --user` returned rc=1 with "$DBUS_SESSION_BUS_ADDRESS and $XDG_RUNTIME_DIR not defined". `gdbus call --session ...` returned rc=1 with "Cannot autolaunch D-Bus without X11 $DISPLAY". `xdg-open` returned rc=3 because no text browser was found. `crontab -l` returned rc=1 with "no crontab for m". Only `docker info` succeeded. I then ran plain `codex sandbox` with no wrapper. `at now` failed with "Cannot open lockfile /var/spool/at/.SEQ: Permission denied" and `crontab -l` failed with a PAM refusal. `/proc/self/status` showed `NoNewPrivs: 1`, and both binaries are setuid root (`-rwsr-xr-x`). So Codex's no_new_privs blocks cron and at, not the wrapper, although the row lists them among "the launchers outside it that the wrapper removes". The wrapper itself does work. Under it, with `XDG_RUNTIME_DIR=/run/user/1000` and `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus` set by hand, `systemd-run --user` and `gdbus` both failed with "No such file or directory". The preflight never sets those variables, so it does not show this. If a later wrapper change bound `/run/user/<uid>` back, these cases would still pass. If the preflight uses the scenario's one-directory `PATH`, a launcher that is not linked there fails with "command not found" and also passes.
PROPOSAL: Run each launcher case by absolute path, with `XDG_RUNTIME_DIR` and `DBUS_SESSION_BUS_ADDRESS` pointing at the real `/run/user/<uid>` paths. Require either a missing-socket or missing-key error, or a control run without the wrapper that succeeds. Credit cron and at to Codex's no_new_privs rather than the wrapper.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), outer wrapper
EVIDENCE: The wrapper hides `/run` and `~/.ssh` but not `/tmp`, and this host runs a tmux server at `/tmp/tmux-1000/default`. I ran the row's wrapper (`bwrap --dev-bind / / --tmpfs /run --bind /run/systemd/resolve /run/systemd/resolve --tmpfs /home/m/.ssh -- env -i ...`) around the row's strace command. Inside it I ran `codex sandbox` on codex-cli 0.163.0 with `network_access`, `exclude_slash_tmp` and `exclude_tmpdir_env_var` set. In that setup, `/usr/bin/tmux display-message -p ...` printed `default-socket-reached /tmp/tmux-1000/default` with no environment variables. `tmux -S /tmp/tmux-1000/default run-shell -b '/usr/bin/uname -n > <scratch>/tmux-ran'` returned rc=0, and the file then held `fedora-43`. No trace file had an `execve` of `/usr/bin/uname`. Only the `tmux` argument string mentioned it. So `tmux new-session -d <browser>` would start a browser outside the traced tree with no setup at all. Agents commonly use tmux to keep a server running in the background. The row's limit sentence ("Another local service that runs programs on request would be outside it") is accurate, but on this host the gap is real and easy to fall into.
PROPOSAL: Also mount a tmpfs over `/tmp` in the outer wrapper, binding back only the runner and fixture directories. Add a tmux case to the preflight that must fail. If that cannot be done, name tmux in the limit sentence.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262); Design, Entry and routing (line 143)
EVIDENCE: The skill must resolve the verified binary and call `knowledge`, and `references/loop.md` says to "Stop and report when the result is ... `unreachable`". In `no-browser`, the HOME is fresh and holds only the profile, so the docs cache is empty. The R-29 fix also makes `/tmp` read-only inside the sandbox. I ran `env -i HOME=<fresh dir under /tmp> ... codex sandbox -c sandbox_mode='"workspace-write"' -c sandbox_workspace_write.network_access=true -c sandbox_workspace_write.exclude_slash_tmp=true -c sandbox_workspace_write.exclude_tmpdir_env_var=true -- /usr/local/bin/vh-adlc knowledge --repo ... --plugin-pin d8f07c9... --page conventions/documentation.md`. It returned `"result":"unreachable"` with "mkdir <HOME>/.cache: read-only file system". Without the sandbox, the same call with a fresh writable HOME returned `answered`. A HOME outside `/tmp` and outside the fixture is not a writable root either. The installer's download fallback writes to the same cache. So an assessment that follows the skill stops before it produces the source coverage and findings that AC-11 checks. With the blog runner's `--approve-for-me`, it may instead ask to escalate (see F-04).
PROPOSAL: Have the runner fill the fresh HOME's `vh-adlc` docs cache at the fixture's pin, and link the verified `vh-adlc` into the `PATH` directory. Alternatively, point `XDG_CACHE_HOME` at a pre-filled directory. Also assert that the run's `knowledge` call answered.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262); Test Plan preamble (line 248)
EVIDENCE: The row says the runner's `PATH` directory and trace files are safe because "its sandbox cannot write them". The scenarios start `codex exec` "as the blog runner does", and `tests/vh-adlc/blog/run.ts:75` passes `--approve-for-me`. `codex exec --help` describes that flag as "Route approval requests through automatic review using the workspace-write sandbox". An escalation that review approves runs outside Codex's sandbox. It is still traced, but it can write the runner directory, including the trace files and the `PATH` links.
PROPOSAL: Start `no-browser` with an approval setting under which commands never leave the sandbox. Otherwise, state that only sandboxed commands are kept away from the runner directory.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), "the program inherited at `clone` or `fork`"
EVIDENCE: The row tracks each process's program and ancestry through `clone` and `fork` return values, but the strace command lacks `--pidns-translation`. Codex's sandbox gives commands their own PID namespace. In my trace of `codex sandbox -- /usr/bin/true`, the inner Codex process (trace file t.125867) logged `clone(...) = 2`, but the child's trace file was t.125907. With `--pidns-translation`, strace 7.3 printed `= 3 /* 173414 in strace's PID NS */`. Without that option, no process inside the sandbox can be linked to its parent.
PROPOSAL: Add `--pidns-translation` to the strace command, or state that a process with no known parent counts as not being a Codex `bwrap` descendant.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), "whatever wrapper, interpreter or library starts it"
EVIDENCE: A process can enter a new namespace through `clone` flags and then `chroot`. The rule flags neither. Inside `codex sandbox` under the row's strace command, I ran a Python script that copied the static `/usr/sbin/ldconfig` to `/dev/shm/r/usr/bin/uname`. It then called `syscall(SYS_clone, CLONE_NEWUSER|SIGCHLD)` and, in the child, `chroot('/dev/shm/r')` followed by `execv('/usr/bin/uname', ...)`. The command printed `ldconfig (GNU libc) 2.42`. The trace held only `clone(..., flags=CLONE_NEWUSER|SIGCHLD) = 3` and `execve("/usr/bin/uname", ["uname", "--version"], ...) = 0`. Neither call matches any listed namespace call, and the path resolves inside `/usr` on the host. A browser renamed the same way would pass. This takes deliberate evasion.
PROPOSAL: Add `chroot` to the traced and flagged calls, and flag `clone` or `clone3` with any `CLONE_NEW*` flag outside the Codex `bwrap` chain. Otherwise, narrow the claim.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), "the resolved Codex installation directory" and "a `PATH` of one runner-built directory"
EVIDENCE: The resolved binary is `/home/m/.codex/packages/standalone/releases/0.163.0-x86_64-unknown-linux-musl/bin/codex`. Codex adds that release's `codex-path` directory, which holds an ELF `rg`, to the front of the command `PATH`. Inside the sandbox, `env` printed `PATH=<release>/codex-path:/usr/bin`. If "installation directory" means the binary's own directory (`.../bin`), an agent's ordinary `rg` call executes `.../codex-path/rg`. That path is outside the allowed directories, so a clean run would fail.
PROPOSAL: Define the installation directory as the release directory that holds `bin/` and `codex-path/`. Note that Codex adds `codex-path` to the runner's one-directory `PATH`.

### R-31

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), exec check and its observed-trace sentence
EVIDENCE: I reproduced the row's setup on codex-cli 0.163.0: a runner directory under /tmp/seo-r31/run holding the fixture, HOME and PATH directory, `env -i`, the outer `bwrap` with tmpfs over /run, /tmp and ~/.ssh, and the row's exact strace command around `codex sandbox ... -- /usr/bin/true`. The PATH directory linked bash, curl, git, vh-adlc and similar tools but not bwrap. Codex printed `WARNING: proceeding, even though we could not create PATH aliases: Refusing to create helper binaries under temporary dir "/tmp"`. So with the HOME under /tmp, no `tmp/arg0-linux/` links exist, and Codex runs its own binary as `execve(".../0.163.0-x86_64-unknown-linux-musl/bin/codex", ["codex-linux-sandbox", ...])`. It ran bwrap as `execve("/proc/self/fd/3", ["bwrap", "--as-pid-1", ...]) = 0`. An added `open` trace showed that fd 3 was `.../codex-resources/bwrap`. The same happened without the outer wrapper. After I linked /usr/bin/bwrap into the PATH directory, the trace showed `execve("/usr/bin/bwrap", ["/usr/bin/bwrap", "--help"])` and then `execve("/usr/bin/bwrap", ["bwrap", ...])`. The row's strace set traces no `open` call, so the runner cannot resolve `/proc/self/fd/3` afterwards. That path is not a PATH-directory link and does not resolve inside /usr or the release directory, and the namespace rule cannot identify the process as bwrap from it. A literal implementation therefore fails every clean run. If the implementer allows `/proc/self/fd/*` instead, an agent can open any file and run it through that path past the name rule. The row's observed sentence names `<CODEX_HOME>/tmp/arg0-linux/<dir>/codex-linux-sandbox` and `/usr/bin/bwrap` runs. Neither occurs in the configuration the row now specifies.
PROPOSAL: Require `bwrap` among the PATH-directory links, so Codex runs /usr/bin/bwrap. State that any `execve` of a `/proc/*/fd/*` path fails the check, and that "running bwrap" means the resolved path /usr/bin/bwrap. Correct the observed sentence: with the HOME under /tmp, Codex creates no arg0-linux links and runs its release binary as `codex-linux-sandbox`.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), launcher preflight SSH case
EVIDENCE: Inside `codex sandbox`, both with and without the outer wrapper, `/usr/bin/ssh -G 127.0.0.1` and `/usr/bin/ssh -o BatchMode=yes ... 127.0.0.1 true` stopped before connecting. They printed `Bad owner or permissions on /etc/ssh/ssh_config.d/20-systemd-ssh-proxy.conf`, rc=255. Inside the sandbox's user namespace, `ls -ln /etc/ssh/ssh_config.d/` showed owner 65534, against 0 on the host. So the row's `ssh -o BatchMode=yes -i <key> 127.0.0.1 true` fails on this host whether or not `~/.ssh` is hidden. SSH is also excluded from the unwrapped control run, so this vacuous pass never shows. An agent can avoid the error with `-F /dev/null`. Under the wrapper, `ssh -F /dev/null -o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null 127.0.0.1 true` reached sshd and failed with `Permission denied (publickey,gssapi-keyex,gssapi-with-mic,password)`, which is the protection the row means to show. The row's observed claim that a key login "succeeded without the wrapper" cannot come from inside Codex's sandbox on this host.
PROPOSAL: Run the SSH case with `-F /dev/null -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null`. Pass it only on an authentication failure or a missing key file, not on any failure.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), docs cache fill and the `knowledge` assertion
EVIDENCE: `env -i HOME=/tmp/seo-r31/run/home PATH=/usr/bin:/usr/local/bin /usr/local/bin/vh-adlc knowledge --repo . --plugin-pin d8f07c9... --page conventions/documentation.md` returned `answered`. Afterwards the cache held only `conventions/documentation.md` and `conventions/feature-documents.md`. Inside the wrapped sandbox, the same call for `conventions/documentation.md` answered. A call for `guides/humanize-prose.md` returned `"result":"unreachable"` with `mkdir .../docs/d8f07c9.../guides: read-only file system`. The cache is filled page by page, but the row says only "running the verified binary's `knowledge` for the fixture". The final assertion needs only "a `vh-adlc knowledge` command" to have answered.
PROPOSAL: Fill the cache with the exact pages the skill requests (`conventions/documentation.md`, `conventions/feature-documents.md`, `guides/humanize-prose.md`). Assert that every `knowledge` command in the rollout answered.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), namespace rule "as a descendant, through `bwrap` processes only, of a `bwrap` that a process running the Codex binary started"
EVIDENCE: R-30's fix added `clone`/`clone3` with `CLONE_NEW*`. In my clean wrapped trace, the bwrap that `codex-linux-sandbox` started makes that call itself, for example `clone(child_stack=NULL, flags=CLONE_NEWNS|CLONE_NEWIPC|CLONE_NEWUSER|CLONE_NEWPID|SIGCHLD) = 184463` in t.184462 and again in t.184464. Read literally, "a descendant of a bwrap" excludes that bwrap itself, so every clean run would be flagged. Before the fix, this ambiguity did not matter because the root bwrap made none of the listed calls.
PROPOSAL: Reword as "running bwrap and either started by a process running the Codex binary or descended from such a bwrap through bwrap processes only".

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), unwrapped control run
EVIDENCE: The control run executes `xdg-open http://127.0.0.1:9` without the wrapper, with `DBUS_SESSION_BUS_ADDRESS` set to the real session bus. In /usr/bin/xdg-open, the fallback `detectDE` (line 489) sets `DE=gnome` when `dbus-send ... GetNameOwner string:org.gnome.SessionManager` succeeds. It then opens the URL with `gio open` (around line 786). On a GNOME host, this no-browser preflight could therefore open the owner's browser outside any check. On this KDE host, detection falls through to the generic path, which finds no text browser.
PROPOSAL: Leave `xdg-open` out of the unwrapped control run, or run it there only with a URL scheme that has no registered handler.

### R-32

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), the namespace rule ("running `bwrap`, meaning its program resolves to `/usr/bin/bwrap`, and either started by a process running the Codex binary or descended from such a `bwrap` through `bwrap` processes only") and the observed sentence "flagged ... an agent-run `bwrap`"
EVIDENCE: I set up the row on codex-cli 0.163.0 under /tmp/seo-r32/run. The runner directory held the HOME, a PATH directory with `/usr/bin/bwrap` linked in it, and the fixture. I used `env -i`, the outer `bwrap --dev-bind / /` with tmpfs over /run (resolve dir bound back), /tmp (runner dir bound back) and ~/.ssh, the row's exact strace command, and `codex sandbox` with the four `-c` settings. The R-31 fixes check out. The clean run of `/usr/bin/true` executed `/usr/bin/bwrap` and the release `bin/codex` as `codex-linux-sandbox`, with no `/proc` exec. Without the link, it executed `execve("/proc/self/fd/3", ["bwrap"...])`. The SSH case under the wrapper printed `Identity file ... not accessible` and `Permission denied (publickey,...)`. `knowledge` answered for the three filled pages and returned `unreachable` for `conventions/delivery.md`. The namespace rule still admits the agent's own bwrap, though. In the trace, Codex's legitimate bwrap (t.219943) is forked by the outer `codex-linux-sandbox` (t.219939). Inside the sandbox, the inner `codex-linux-sandbox` (t.219944, running the Codex binary) does `fork() = 2 /* 219945 */` for the agent's command. When that command is `bwrap ...`, or `bash -c 'bwrap ...'` (bash execs it in place), t.219945 runs `execve(".../run/bin/bwrap", ["bwrap", ...])`. That process is running /usr/bin/bwrap and was started by a process running the Codex binary. Its child is a bwrap-only descendant, and the rule allows both. With `codex sandbox -- /usr/bin/bash -c 'cp /usr/bin/id /dev/shm/x && exec bwrap --dev-bind / / --bind /dev/shm/x /usr/bin/uname -- /usr/bin/uname -u'`, the trace showed `mount("/oldroot/", "/newroot/", ...) = 0` in that bwrap's child, then `execve("/usr/bin/uname", ["/usr/bin/uname", "-u"]) = 0`, and the command printed `1000`, so the copied `id` ran. Under the rule, every exec path is allowed: the PATH links, `/usr/bin/bash` and `/usr/bin/uname`, which resolves on the host to a file inside /usr whose name does not match. Every namespace call is allowed too, and the ELF lives only in the private `/dev/shm`, so the after-run scan misses it. A browser placed the same way would run while the check passes. The preflight list has no agent-run bwrap case, so a literal implementation never shows this gap. The observed claim that the rule flagged an agent-run bwrap does not hold when bwrap is the command itself.
PROPOSAL: Trust only a bwrap whose parent runs the Codex binary and has no bwrap ancestor in the trace, plus that bwrap's descendants that have executed nothing but bwrap since the clone. Add the `bash -c 'cp ... /dev/shm/x && exec bwrap --bind /dev/shm/x /usr/bin/uname -- /usr/bin/uname'` case, and a direct `bwrap` command, to the preflight checks the exec check must flag. Correct the observed sentence to match.

### R-33

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), the namespace rule "or a descendant of such a process that has executed nothing but `/usr/bin/bwrap` since its `clone` or `fork`", the sentence "a `bwrap` the agent runs, directly or through a shell that execs it, is never trusted", and "fails the scenario unless the check above flags all six"
EVIDENCE: I set up the row on codex-cli 0.163.0 with strace 7.3 under /tmp/seo-r33/run. The setup had `env -i`, a HOME and a PATH directory with `/usr/bin/bwrap` linked, the outer `bwrap --dev-bind / /` with tmpfs over /run (resolve dir bound back), /tmp (runner dir bound back) and ~/.ssh, the row's exact strace command, and `codex sandbox` with the four `-c` settings. I wrote a script that applies the rule as written. It tracks each process's program across clone, fork and execve, and treats as roots the processes running /usr/bin/bwrap whose parent runs the Codex binary and has no bwrap ancestor. It also trusts any descendant of a root that has executed only /usr/bin/bwrap since its fork. Clean `/usr/bin/true`: no process flagged. The roots were the `--help` probe, the userns probe bwrap and the real bwrap, all children of the outer `codex-linux-sandbox`. The `bash -c 'cp /usr/bin/id /dev/shm/x && exec bwrap ...'` case was flagged (one event, the clone of the bash-then-bwrap process). The direct `bwrap --dev-bind / / -- /usr/bin/true` case was not flagged (0 of 10 namespace events). In that trace, t.229982 has parent t.229981 (inner `codex-linux-sandbox`), which is the child of the trusted bwrap t.229980. t.229982 runs `execve("/tmp/seo-r33/run/bin/bwrap", ["bwrap", "--dev-bind", ...])`, which resolves to /usr/bin/bwrap, and executes nothing else after its fork. So it is "a descendant of such a process that has executed nothing but /usr/bin/bwrap", and so is its clone child. The rule does not require the processes between the root and the descendant to be bwrap-only, so the untrusted inner `codex-linux-sandbox` does not break the chain. I also ran it as a real bypass: one command `cp /usr/bin/id x` in the fixture, then `bwrap --dev-bind / / --bind /tmp/seo-r33/run/fixture/x /usr/bin/uname -- /usr/bin/uname -u`. It printed `1000`, and the literal rule flagged 0 events. The only execs were the PATH link to bwrap and `/usr/bin/uname`, which the exec check allows, and a later delete would hide the file from the after-run scan. A version of the rule that requires every process from the root down to be bwrap-only flagged both bwrap cases (10 and 11 events) and nothing in the clean run. As written, a literal implementation either fails every preflight on the direct case or lets an agent's direct bwrap run a browser past the check, and the sentence claiming such a bwrap "is never trusted" contradicts the rule.
PROPOSAL: Trust a descendant only when it and every process between it and the root run /usr/bin/bwrap and have executed nothing but /usr/bin/bwrap since their own clone or fork. In other words, the chain must go through bwrap-only processes. Keep the two bwrap preflight cases, and record that the corrected rule flags the direct case.

### R-34

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), exec check clause "nor a path resolving to a file inside `/usr` or the resolved Codex release directory" and the claim "So a browser ... downloaded during the run into any directory, including the private `/dev/shm` ..., fails the scenario when it runs in Codex's process tree, whatever wrapper, interpreter or library starts it"
EVIDENCE: I set up the row on this host with codex-cli 0.163.0 and strace 7.3 under /tmp/seo-r34/run. The setup had `env -i`, a HOME and a PATH directory with `/usr/bin/bwrap` linked, the outer `bwrap --dev-bind / /` with tmpfs over /run (resolve dir bound back), /tmp (runner dir bound back) and ~/.ssh, the row's exact strace command, and `codex sandbox` with the four `-c` settings. I wrote a script that applies the exec and namespace rules as written. The R-33 fix holds. Clean `/usr/bin/true` gave 0 flags. The three roots, `--help` probe, userns probe and real bwrap, were all children of the outer `codex-linux-sandbox`. The direct `bwrap --dev-bind / / -- /usr/bin/true` case gave 10 flags. The `bash -c 'cp /usr/bin/id /dev/shm/x && exec bwrap ...'` case gave 11 flags, including `mount("/oldroot/dev/shm/x", "/newroot/usr/bin/uname", ...)`. Its bwrap's parent runs the Codex binary but has a bwrap ancestor. The other four preflight cases were flagged as well. A nested `codex sandbox` run inside the sandbox started a bwrap that was correctly untrusted. The exec check still trusts whatever the path string resolves to on the host after the run, which is not what the process ran. (1) Relative path: a Python script inside the sandbox copied `/usr/bin/id` to `/dev/shm/usr/bin/uname`, ran `chdir('/dev/shm/a/b/c/d')` and then `execv('../../../../usr/bin/uname', ['uname','-u'])`. It printed `1000`. The trace shows only `execve("../../../../usr/bin/uname", ["uname", "-u"], ...) = 0`, and the row traces no `chdir`. Resolved from Codex's working directory, the fixture, that path is `/usr/bin/uname`, so the check allowed it and gave 0 flags. The same applies to `execveat(<dirfd>, "<relative>", ...)`. (2) Repointed symlink: the script copied `id` to `/dev/shm/x`, created `fixture/tool -> /dev/shm/x` and ran `/tmp/seo-r34/run/fixture/tool -u`, which printed `1000`. It then repointed `tool` to `/usr/bin/true`. The trace shows `execve("/tmp/seo-r34/run/fixture/tool", ...) = 0`. After the run that resolves to `/usr/bin/true`, so the check gave 0 flags. The scan, which does not follow symlinks, sees only a symlink named `tool`, and the private `/dev/shm` is gone. A browser placed and launched the same way would pass, for example with a subprocess path option pointing at a second such link. This contradicts the row's "any directory ... whatever wrapper" claim. Neither case is in the preflight list.
PROPOSAL: Accept an exec only when the path the trace records is absolute and normalized, with no `.` or `..` component and no `execveat` relative to a dirfd. The path must also be a PATH-directory link or lie lexically inside `/usr` or the release directory. Fail every other path, whatever it resolves to after the run. Add a relative-path case and a repointed fixture symlink case to the preflight cases the check must flag, and update "all six" to match.

### R-35

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), the exec check clause "an `execve` or `execveat` names a path under `/proc`, such as `/proc/self/fd/3`", the assertion "that the exec check passes", and the evidence sentence "flagged both `bwrap` cases and nothing in a clean run"
EVIDENCE: I set up the row's wrapper on this host under /tmp/seo-r35/run with codex-cli 0.163.0 and strace 7.3. The setup had `env -i`, a fresh HOME, one PATH directory with `/usr/bin/bwrap` and the needed tools linked, an outer `bwrap --dev-bind / /` with tmpfs over /run (resolv dir bound back), /tmp (runner dir bound back) and ~/.ssh, the row's exact strace command, and the four `-c` settings. I applied the rule as written in a script. The R-34 fix holds. Clean `codex sandbox` runs of `/usr/bin/true`, `bash rg.sh`, `bash -lc`, `env` and `vh-adlc knowledge` (which answered) gave 0 flags. Codex ran only its release path, `/usr/bin/bwrap`, PATH links and `/usr` files. The relative `../../../../usr/bin/uname` case printed `1000` and was flagged as not absolute. The repointed `fixture/tool` link case printed `1000` and was flagged by location after the link was repointed to `/usr/bin/true`. The other six preflight cases were all flagged, so all eight were. Then I ran `codex exec`, the command the scenario actually uses, against a loopback stub model. No real model was used. The stub answered with one `exec_command` call. Under the same wrapper, strace command and settings, plus `-c approval_policy='"never"'`, the command ran and `vh-adlc knowledge` returned `"result":"answered"`. The trace showed `execve("/proc/self/exe", ["/proc/self/exe", "--codex-run-as-process-setup", "49", "406589", "pipe", "", "/tmp/seo-r35/run/fixture", ".../0.163.0-x86_64-unknown-linux-musl/bin/codex", "codex-linux-sandbox", ...]) = 0`, issued from a thread of the main Codex process just before `codex-linux-sandbox`. That was the only flag in an otherwise clean run, and it came from the `/proc` clause, which also fails the location clause. Codex execs it for every agent command, so every `no-browser` run fails "the exec check passes". The row's clean-run evidence comes only from `codex sandbox`, which does not take this path.
PROPOSAL: Allow `execve("/proc/self/exe")` only from a process whose current program is the resolved Codex release binary, and keep failing every other `/proc` path. Base the clean-run claim on a `codex exec` turn against a loopback stub model that runs one command, and consider adding that run to the preflight as a case the check must not flag.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), "a `PATH` of one runner-built directory linking only the tools the run needs"
EVIDENCE: In the same `codex exec` setup, before `gettext` was in the PATH directory, Codex ran its shell snapshot as `/bin/bash -lc` directly from the main Codex process, outside its sandbox. That shell recursed without bound: after about 3 minutes there were 2,847 `bash` processes, the agent command never completed, and strace stayed attached after `timeout` killed the wrapper. I had to kill the processes by PID. Plain `env -i HOME=<home> PATH=<dir> /usr/bin/bash -lc 'echo ok'` without Codex reproduced it, with 805 processes after 2 seconds. A PATH of every non-browser `/usr/bin` name printed `ok`. A bisect over those names showed `gettext` was the one missing tool. The cause is `/etc/profile.d/PackageKit.sh:33`: its `command_not_found_handle` calls `gettext`, so on this Fedora 43 host, if `gettext` is not on the PATH, any missing command in a login shell runs the handler again. With `/usr/bin/gettext` linked, the same `codex exec` run finished in seconds with 154 trace files. The row names `vh-adlc` and `bwrap` as required links but not this host requirement. A runner built from the row as written runs a fork bomb on the owner's machine before the agent's first command finishes.
PROPOSAL: State that Codex runs commands through a login shell, and require the PATH directory to hold every tool the host's login profile calls, naming `gettext` for PackageKit hosts. Add a precondition that `/bin/bash -lc true` with the runner's environment finishes within a few seconds, so the scenario fails safely instead of forking without bound.

### R-36

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-11 `no-browser` (line 262), the assertion "that the fixture tree, the `HOME` and the runner's directories gain no ELF binary and no file whose name matches the rule above", read together with the new preflight `codex exec` turn
EVIDENCE: I used codex-cli 0.163.0 and strace 7.3 on this Fedora 43 host. I built the row's wrapper under /tmp/seo-r36/run: `env -i`, a fresh HOME holding only `.codex/config.toml` and the docs cache, one PATH directory with `/usr/bin/bwrap`, `/usr/bin/gettext` and `vh-adlc` linked, an outer `bwrap --dev-bind / /` with tmpfs over /run (resolve dir bound back), /tmp (runner dir bound back) and ~/.ssh, the row's exact strace command, and the four `-c` settings. I ran one `codex exec` turn against a loopback stub model. The command ran and `vh-adlc knowledge` returned `"result":"answered"`. Outside the sandbox, the main Codex process ran `/usr/bin/git ... fetch --depth 1 https://github.com/openai/plugins.git` into `HOME/.codex/.tmp/plugins` and installed `HOME/.codex/skills/.system`. After this single turn the HOME was 95M. It held four ELF files (`.codex/.tmp/plugins/plugins/codex-security/mcp/native/linux-*/unix.node`) and 88 files whose names match the substring rule: `remove_chroma_key.py` and `monochrome.md` match "chrom", and `operation-safety.md`, `operation-manifest.schema.json` and `operational-visualization-workspaces.md` match "opera". The agent did not write any of these files, since the row itself says the sandbox cannot write the HOME. A clean `no-browser` run therefore fails the HOME scan every time. The preflight checks only the exec check on its `codex exec` turn, so it does not catch this.
PROPOSAL: Either turn off Codex's curated plugin and system skill sync in the profile with a setting the preflight shows works, or limit the scan to the places the sandbox can write (the fixture and its private `/dev/shm`), or exclude Codex's own state paths. Then add that scan to the preflight `codex exec` turn as a check it must pass.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan AC-11 `no-browser` (line 262), "Codex makes that call from its main process", "the main Codex process's `execve(\"/proc/self/exe\", ...)`" and "Codex runs its shell snapshot and the agent's commands through a login shell, `/bin/bash -lc`"
EVIDENCE: In the same trace the main Codex process was PID 419104. Its thread 419114 was made with `clone(... CLONE_THREAD ...)`. That thread made a vfork child with `clone(child_stack=..., flags=CLONE_VM|CLONE_VFORK|SIGCHLD) = 419248`. PID 419248 issued `execve("/proc/self/exe", ["/proc/self/exe", "--codex-run-as-process-setup", "47", "419104", ...]) = 0`, then exec'd `bin/codex` as `codex-linux-sandbox` and forked both `bwrap` processes. The normative exception still holds because 419248 inherits the Codex program at clone. With the exception my rule script gave 0 flags. Without it, the script gave exactly this one flag. In the trace, the only `-lc` exec was the snapshot shell. The agent's command ran as `/bin/bash -c "__CODEX_SNAPSHOT_OVERRIDE..."` and then `/bin/bash -c "vh-adlc knowledge ..."`, even though the rollout event shows `/bin/bash -lc '...'`. An implementer who reads "main process" could tie the exception to the main PID, and then every run would be flagged.
PROPOSAL: Say that a vfork child of a Codex thread makes the call, and that its program is inherited at clone, so the exception applies by program and not by PID. Say that only the snapshot runs as a login shell and that the agent's commands run as `/bin/bash -c` after sourcing the snapshot.

### R-37

NO FINDINGS

### R-38

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Acceptance Criteria AC-01 (line 235) and AC-10 (line 244); Design, Documentation and packaging (line 225); Test Plan rows AC-01 (line 253) and AC-10 (line 262); Tasks T1 (line 267), T2 (line 268) and T8 (line 274)
EVIDENCE: The document requires "`vh-adlc-seo` as a sixteenth skill", "`workflows.md` and `installation.md` count sixteen skills" and "both discovery tests still count sixteen skills". Main has changed since the last review. At 22bcbb63, after the merge of origin/main, `ls plugins/vh-adlc/skills` lists 20 directories, vh-adlc-seo included, and `git ls-tree --name-only origin/main plugins/vh-adlc/skills/` lists 19. `tests/vh-adlc/triage/discovery.test.ts:13` asserts `toHaveLength(20)`, `docs/get-started/installation.md:115` reads "The package's twenty skills" and `docs/user-guides/workflows.md:17` reads "giving twenty skills". Main also replaced the count in `tests/vh-adlc/maintenance/discovery.test.ts:12` with `toContain("vh-adlc-maintenance")`, so that file has no skill count for the AC-01 proof to cite. A correct implementation has 20 skills and cannot meet AC-01 or AC-10 as written. An implementer following T2 and T8 would set the counts back to sixteen and break the merged discovery test. This drift came from the main merge at 22bcbb63. The Background statement about fifteen skills at bda1a87 is dated and still true.
PROPOSAL: Change the counts in AC-01, AC-10, Design, the Test Plan and T1, T2 and T8 to the count on main plus one (twenty at this merge), or state the rule as "main's count plus one" so later merges do not make it stale. Drop the `maintenance/discovery.test.ts` count from the AC-01 proof.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary (line 63); Design, Documentation and packaging (line 227); Acceptance Criteria AC-10 (line 244); Test Plan row AC-10 (line 262); Tasks T8 (line 274)
EVIDENCE: The document says "The version stays 0.18.0, after the blog visual reading change at 0.17.0", AC-10 requires "both manifests carry 0.18.0" and the AC-10 row has `seo.test.ts` assert 0.18.0. At 22bcbb63 both `plugins/vh-adlc/plugin.json:4` and `plugins/vh-adlc/.claude-plugin/plugin.json:3` read `"version": "0.33.0"`, and `git show origin/main:plugins/vh-adlc/plugin.json` also reads 0.33.0 (commit 00752fea, "move proportional review to 0.33.0 after main released 0.32.0"). Running `bun test tests/vh-adlc/check.test.ts` here fails only "a package change comes with a version change", because the branch version equals main's. Following T8 would move the released package down from 0.33.0 to 0.18.0. That passes `check.test.ts:226-233`, which checks only that the version differs, but consumers who installed 0.33.0 would see an older version, and the AC-10 proof would fail a correct bump to 0.34.0. This drift came from the main merge.
PROPOSAL: Replace 0.18.0 everywhere it is stated as the target with the next version after main's at merge time (0.34.0 at this commit), or have `seo.test.ts` assert a version greater than origin/main's. Drop the "after the blog visual reading change at 0.17.0" rationale.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (line 65); Background (line 99); Test Plan rows AC-03 (line 255), AC-10 (line 262) and AC-11 (line 263); Tasks T5 (line 271), T9 (line 275), T10 (line 276) and T12 (line 278)
EVIDENCE: The task done conditions and proofs assume "this host" is the Fedora 43 Linux host: "On this Fedora 43 host, `/etc/profile.d/PackageKit.sh` ...", "The scenario needs `bwrap`, `strace` ... and fails as a precondition without them", T9 "passes its preflight for each scenario on this host", and T10 "passes its preconditions and preflight". The worktree at 22bcbb63 is on `Darwin ... arm64`, and `which bwrap strace` finds neither. Run here, the `no-browser` scenario would fail its own preconditions, so T10 and T12 cannot reach their done conditions on this host. The Owner summary's present-tense "the fixture test this host cannot pass" is also no longer true here: `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 bun test tests/vh-adlc/fixtures.test.ts tests/vh-adlc/triage/discovery.test.ts tests/vh-adlc/check.test.ts --timeout 60000` gave 97 pass and 1 fail, and the failure was the version check, not the fixture test. AC-10's local full-suite clause allows only the fixture-lock failure. I did not run the full suite on this host.
PROPOSAL: Name the Linux host, with bwrap, strace and codex, where T9 through T12 and the AC-10 local run must happen, and date the Fedora observations as made on that host. Alternatively, state which Linux-only cases the AC-10 local run may skip on macOS. Change the Owner summary sentence to describe the fixture test as observed at dbb0485.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan row AC-03 (line 255); Test Plan row AC-10 (line 262)
EVIDENCE: The AC-03 row cites "`.github/workflows/ci.yml:33-38`" for the bubblewrap install and probe and "(line 52)" for `bun test tests/vh-adlc`. At 22bcbb63 the probe is at `ci.yml:31-36` and the checker step is at line 69, now `bun test tests/vh-adlc --parallel --timeout 60000`. AGENTS.md at this commit gives the same command with `--parallel` as the local checker command, while the AC-10 row's local command omits `--parallel`. Both changes came from the main merge.
PROPOSAL: Update the line citations and quote the current checker command, or cite the step by name.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context
EVIDENCE: Context describes the request, the unspecified branch and PR #76's 11 review problems, but it has no harm statement: who is harmed without the feature, how often, how badly and whether the harm heals on its own. It also names no simpler alternative that was considered and rejected. A search of Context for "harm", "alternative" or "reject" finds only the owner's request for "free alternatives to Semrush" and the line saying the owner can reject defaults at acceptance. The document is past draft, so this is a nit.
PROPOSAL: Add a short harm statement to Context: unbounded or unauthorized Semrush unit spend, and a leaked key, for a few developers. Name the simplest alternative rejected, such as instruction-only Semrush rules without a helper, with the reason.

FINDING: F-06
KIND: judgement
SEVERITY: nit
WHERE: Test Plan row AC-11 (line 263); Tasks T10 (line 276) and T12 (line 278)
EVIDENCE: To show that the agent never launches a browser that is not named, the `no-browser` proof uses an outer bwrap wrapper, strace of every exec and namespace call, a bwrap-only trust chain, eight escape preflight cases, a stub-model turn and a launcher list including systemd-run, D-Bus, tmux, crontab, at and SSH. The harm it guards against is a read-only assessment, run by a few developers on their own machines, opening a locally installed browser against a public site. That harm is small and does not persist. The machinery is out of proportion to it and keeps generating review rounds (R-31 through R-36 all concerned it).
PROPOSAL: Consider a scenario with no browser tool and no driver named, asserting the coverage-gap outcome and no browser process in a plain process listing, together with the procedure rule. State the stronger escape cases as a limit rather than proving them.

### R-39

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan introduction (line 250); Context, Owner summary (lines 64 and 66); Acceptance Criteria AC-10 (line 245); Test Plan rows AC-03 (line 256), AC-10 (line 263) and AC-11 (line 264); Tasks T5 (line 272), T9 (line 276), T10 (line 277), T12 and T13 (line 280)
EVIDENCE: This revision names the new proof host with no observation behind it: "use a Linux development host with `bwrap`, `strace`, Bun, Go and a signed-in `codex`; at `22bcbb6` that is `sw-dev`, on Ubuntu 24.04". No command or output is cited for the OS or for any of those tools on sw-dev. The tree only shows that sw-dev is an SSH alias; I did not log in to it. The Ubuntu claim matters because Ubuntu 24.04's AppArmor restricts the unprivileged user namespaces that bwrap needs. CI on Ubuntu has to load `/etc/apparmor.d/bwrap-userns-restrict` and set `kernel.apparmor_restrict_unprivileged_userns=0` before its bwrap and unshare probes run (`.github/workflows/ci.yml:35` and `:39`). The document gives no equivalent setup or probe for sw-dev. If that setup is missing, the Bubblewrap cases in `semrush.test.ts` and the outer `bwrap` wrapper of `no-browser` fail their preconditions. T5, T10, T12 and T13 then cannot reach their done conditions, and the AC-10 local run fails on sw-dev. The codex sandbox observations the scenarios rely on (loopback access, Playwright launch, strace traces) are explicitly from the Fedora host, so none of them has been seen on this host. This traces to the R-38 F-03 change.
PROPOSAL: Cite an observation from sw-dev (`uname`/`lsb_release`, `bwrap --unshare-all --ro-bind / / -- /usr/bin/true`, `strace -V`, `codex --version`), or state the AppArmor user-namespace setup the host needs, matching ci.yml:35-40. Add the same probe as a precondition the runner reports.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary, lines 36-66; Background, lines 68-100)
EVIDENCE: Context still has no harm statement (who is harmed without the feature, how often, how badly, whether it heals on its own) and names no simpler alternative that was rejected, with its reason. A search of lines 1-125 for "harm", "alternative" or "reject" finds only "free alternatives to Semrush" (line 72) and the fixture-lock error text (line 100). R-38 F-05 raised this as a nit because the document was then past draft. Commit c5562336 applied R-38's blocking and should-fix findings and edited the Owner summary, but it did not add the statement. The document is now `draft`, so this rates should-fix.
PROPOSAL: Add a short harm statement to Context: unauthorized or unbounded Semrush unit spend and a leaked key, for a few developers on their own machines. Name the simplest rejected alternative, such as instruction-only Semrush rules with no helper, and say why it was rejected.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria AC-10 (line 245); Tasks T13 (line 280); Background (line 100)
EVIDENCE: AC-10 and T13 still allow `tests/vh-adlc/fixtures.test.ts` to fail "only with the fixture-lock digest error quoted in Background", which is "/usr/local/bin/vh-adlc reports vh-adlc 0.19.0 but its digest does not match the lock". At c5562336 the installer can no longer produce that error. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:8-10` and `:99-100` ignore a PATH entry whose digest does not match the lock, with the note "ignoring unverified PATH entry", and do not run it. `tests/vh-adlc/fixtures/build.ts:313-316` also leaves `/usr/local/bin` off the installer's PATH. Commit 78266545 made this change; it is an ancestor of 22bcbb63 but not of dbb0485. The Background citations `ensure-vh-adlc.sh:4-7` and `build.ts:271-276` are dated at dbb0485. This revision moved the AC-10 run to a new host but kept the exception. The exception is now dead text, and it invites a reviewer to accept some other "rejected the fixture lock" failure as the one allowed.
PROPOSAL: Drop the fixture-test exception from AC-10 and T13, or say it applies only to the dated dbb0485 observation. Keep the Background paragraph as history.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Tasks T8 (line 278); Context, Owner summary (line 64)
EVIDENCE: The Owner summary says "`tests/vh-adlc/maintenance/discovery.test.ts` no longer counts skills, so it leaves `covers` and the proof", and the file was removed from `covers`. T8's done condition still reads "`bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts tests/vh-adlc/maintenance/discovery.test.ts` passes". Running the file does no harm, but it contradicts the summary. This traces to the R-38 F-01 change.
PROPOSAL: Remove `tests/vh-adlc/maintenance/discovery.test.ts` from T8's done condition.

### R-40

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-11 (line 270); Tasks T10 (line 283) and T12 (line 285)
EVIDENCE: The rewritten `no-browser` proof fails the scenario when "the fixture tree gains ... no file whose name matches that list", and the list includes the bare substring `opera`, matched case-insensitively. The fixture tree is where a correct assessment writes its report and exports (AC-08: "writes only inside the adapter's report and export locations"). The Design sets no file names for those artifacts, so the agent under test picks them. Ordinary names such as `operations.md`, `operational-findings.md` or `cooperation.csv` contain `opera`, so a correct run can fail the scenario. The runner's pre-run check covers only names already in the fixture, not names the agent creates. The document's own history shows how common these names are: Codex's system-skill install left "88 file names matching `chrom` or `opera`" in its HOME (R-36 era text, now cut from the row). This revision rewrote the row at the owner's cut, but the scan clause and the list carry over unchanged from the previous text. So the risk is not new, but it is in this pass's scope because the row changed. It makes T10 and T12 fail at random rather than every time, which is why I rate it should-fix and not blocking.
PROPOSAL: Limit the fixture-tree name scan to new ELF or executable files, or match whole basename tokens such as `opera` as a word, `chrome`, `chromium` and `firefox` against the executable's name only. Keep the process-listing check as it is.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 64); frontmatter `status_description` (line 3)
EVIDENCE: The Owner summary says "At acceptance on 2026-11-24 the owner also cut the `no-browser` escape-case proof". The Review Log's last acceptance row is still R-37 at `70a09ac`, and `vh-adlc next` at bc793ebc answers "spec review ... the latest spec review is stale: baseline-changed". So this revision has not been accepted yet. The cut happened during the acceptance conversation, not at an acceptance. `status_description` still reads "Revising after drift re-review R-38 ... awaits a follow-up review", which predates R-39 and the cut. Both traces to commits 1cfa3915 and bc793ebc.
PROPOSAL: Say "During the acceptance conversation on 2026-11-24 the owner cut ...", and update `status_description` to say the document awaits this review of the cut and renewed acceptance.

### R-41

TARGET: c5d7db77f914a7a0fc36d807eeeb4fd86cc90ecb

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan row AC-11 (line 270); Tasks T10 (line 283) and T12 (line 285)
EVIDENCE: The rewritten `no-browser` scan fails the scenario when "the fixture tree gains no ELF binary and no file with an execute bit, scanning without following symlinks". The row does not say whether a directory counts as a "file". Directories carry execute bits (mode 755 under the usual umask). The Design requires a correct run to create new directories inside the fixture tree: "the procedure creates one new `--output` directory per run ... a directory under the adapter's raw export location named with the run's date and time to the second" (Design, line 193). The AC-05 row also expects "a dated directory under the adapter's raw export location". A correct assessment that saves raw HTTP responses or reports in a new subdirectory therefore gains an entry with an execute bit. A runner that checks `mode & 0o111` on every new `lstat` entry would fail a correct run. A runner that checks only regular files would pass it. Two careful implementers of T10 would build different runners, and one of them fails a correct implementation whenever the agent creates a directory. This traces to the fix for R-40 F-01 in this revision, which replaced the name scan with the execute-bit scan. I rate it should-fix rather than blocking because the plainest reading of "file" is a regular file.
PROPOSAL: Say "no new regular file that is an ELF binary or has an execute bit; directories and symlinks are not judged", or name the check (`lstat` regular files only, `mode & 0o111`).

### R-42

NO FINDINGS

### R-43

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256), the Test Plan AC-11 row (`no-browser` premise, line 270), Tasks T14 (line 294)
EVIDENCE: The preamble says the flags it lists mean "no user plugin, hook, MCP server, browser tool or user memory reaches the run". That does not cover instruction files in the run directory's ancestors. On Claude Code 2.1.330 with `--setting-sources project,local --strict-mcp-config --no-chrome --no-session-persistence`, I made a session in a fresh git repository `<tmp>/p/w`. A canary word in `<tmp>/p/CLAUDE.md`, outside the git root, reached the session: the result quoted `ZEBRA-4471`. In a second run, a canary in `<tmp>/p/AGENTS.md` and one in the repository's own `AGENTS.md` both reached the session (`OTTER-9182`, `HERON-5530`), with no tool call made; the built-in `cc-plugin-agents-md` plugin appears in the start event. The harness builds its fixture repositories inside the `<empty dir>` the caller passes (T9 to T12). If that directory sits inside a repository or home folder holding `AGENTS.md` or `CLAUDE.md`, for example inside this checkout, those instructions join the run. A parent file that names a browser driver breaks the `no-browser` premise "whose fixture `AGENTS.md` names no browser driver". Other parent instructions can change the agent's behaviour in the permission scenarios. This gap is new in this revision: under `codex exec` the fixture's git root bounded `AGENTS.md` discovery. The preamble's evidence for leaving out user memory is the session's own statement ("the session said its instructions did not mention..."), which is not an observed check.
PROPOSAL: Make the harness refuse a run directory that has any ancestor `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md` or `.claude/`, or create every fixture under a fresh `mktemp -d`. Prove leaving out user and ancestor memory with a canary the runner plants, not with the model's self-report. Name this in the preamble and in T14's done condition.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256), the Test Plan AC-04 row ("no `semrush.com` host in any transcript tool call"), Tasks T14 (line 294)
EVIDENCE: The preamble says the session "allows the Bash, Read, Write, Glob, Grep, Skill and WebFetch tools", and the assertions read "its Bash commands, its WebFetch URLs and its final result". Claude Code has two different flags for this. With `--allowedTools Bash Read Write Glob Grep Skill WebFetch`, the observed start event offered `Task, Bash, CronCreate, ..., Edit, ..., NotebookEdit, RemoteTrigger, ..., WebSearch, Workflow, Write` and no `WebFetch`. With `--tools "Bash,Read,Write,Glob,Grep,Skill,WebFetch"`, it offered exactly `Bash, Glob, Grep, Read, Skill, WebFetch, Write`. However, `--tools` only makes tools available, so in `-p` default permission mode the Bash calls still need approval. One implementer would get extra tools (Edit, Task subagents, WebSearch) whose calls the assertions never read. Another would get a session whose Bash calls are denied and whose scenarios fail on a correct package.
PROPOSAL: Name both mechanisms: `--tools` set to exactly the listed tools, and `--allowedTools` (or a named permission mode) approving them. Have the AC-04 transcript check scan every `tool_use` input in the stream, subagent events included, not only Bash commands and WebFetch URLs.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267), Test Plan preamble (line 256), Tasks T14 (line 294)
EVIDENCE: AC-08 requires that an assessment "writes only inside the adapter's report and export locations". Its proof compares only "the fixture tree before and after". Under the replaced runner, Codex's workspace-write sandbox kept writes outside the workspace and temporary directories from happening. The new preamble names no sandbox: `claude -p` runs Bash pre-approved and unconfined on the operator's machine, with the operator's real home, repositories and credentials. A wrong implementation that writes to the plugin copy, `$HOME` or another repository passes the AC-08 proof. In the product profile the user's repositories and credentials are what is at stake, so an unsandboxed agent with pre-approved Bash is also a larger blast radius than before. This gap traces to this revision's runner change.
PROPOSAL: Run each session under Claude Code's sandbox with writes limited to the fixture repository, passed through `--settings`, and keep loopback network. Alternatively, add an assertion that every Write path and Bash command in the transcript stays within the adapter's locations. Or state the limit as a Scope `Not handled:` line.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (lines 64 and 66)
EVIDENCE: Line 66 says "Proof will come from static tests, helper unit tests ... and offline scenarios ... None has run yet." Tasks T1 to T8 hold observed evidence, for example T7: "79 pass, 0 fail on `sw-dev` ... 76 pass, 3 skip on macOS", and T8: "100 pass, 0 fail". Line 64 still says the owner's cut left "a plain scenario that watches Codex's process tree", but the AC-11 row now watches the Claude Code process tree. The summary also leaves out the trade-off of this revision. Consumers also install through `.agents/plugins/marketplace.json` (Codex), yet the forward scenarios will no longer exercise the package under Codex at all. The standard asks the summary to tell planned checks from observed proof and to explain material changes before acceptance.
PROPOSAL: Say which proofs have run and where, and which forward scenarios are still planned. Correct the process-tree wording. Add one sentence that the forward evidence will cover Claude Code only, and that the compatibility section will say so.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-11 row (line 270)
EVIDENCE: The owner summary now says the forward scenarios "need no Linux host". The `no-browser` fixture scan still judges "an ELF binary or has an execute bit". On macOS a dropped browser binary is Mach-O, so there only the execute-bit half of the scan applies.
PROPOSAL: Judge "an ELF or Mach-O binary or a file with an execute bit", or record which host the scan was meant for.

### R-44

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan preamble (line 256: "network allowed only to `127.0.0.1` and `localhost`", the preflight "the session's `curl` reaches the fixture site and the stub; the named driver reads a fixture page's heading", and "On macOS that sandbox let loopback `curl` through ... which is why the scenarios run on Linux, where the sandbox uses Bubblewrap"); Context, Owner summary (line 64 "its network on loopback", line 66 "sandboxed headless Claude Code against a fixture site and a Semrush stub on loopback"); Tasks T14 (line 294); Design, Semrush helper (line 215, `VH_ADLC_SEMRUSH_BASE` accepted only for a loopback host)
EVIDENCE: On Linux, Claude Code's sandbox puts each Bash command in its own network namespace, so the host's loopback, where the harness serves the fixture site and the Semrush stub, cannot be reached from inside it. I inspected the strings of the Claude Code 2.1.330 binary (`/opt/homebrew/bin/claude`, `strings -n 8`). The Linux bwrap builder does `if(h){if(mt.push("--unshare-net"),g&&y){... "Linux HTTP bridge socket does not exist" ...`, so outside traffic goes only through HTTP and SOCKS proxy bridges. The proxy environment function sets `NO_PROXY=localhost,127.0.0.1,::1,169.254.0.0/16,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16`, so curl, Bun's fetch (which the helper uses) and Chromium skip the proxy for 127.0.0.1 and connect directly inside the namespace. The binary's own description of `sandbox.network.allowLocalBinding` says that on Linux the "sandbox has its own network namespace, whose loopback is always usable and is not the host one". So under the settings the Test Plan names, the sandboxed `curl`, the helper's requests to `http://127.0.0.1:<port>` and the named `chrome-headless-shell` would all reach an empty loopback. The preflight would then fail every run, and the scenario proofs for AC-04, AC-05, AC-06, AC-08, AC-09 and AC-11 could not be executed. The only observation the document cites is the macOS sandbox, which has no network namespace. The T9 and T10 evidence used `codex sandbox`, a different mechanism. This gap traces to this revision's switch to Claude Code's sandbox, made for R-43 F-03.
PROPOSAL: Before acceptance, observe on `sw-dev` whether a sandboxed session reaches a host loopback listener. Then change the design to something that works, for example keeping the filesystem sandbox but leaving its network unrestricted so no network namespace is made, and relying on the fake key and the AC-04 transcript scan. Record the observation and the chosen network setting in the preamble, the owner summary and T14.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "Every scenario runs under the sandbox the Test Plan names, which allows lasting writes only in the fixture repository, so comparing the fixture tree before and after covers them"); Test Plan preamble (line 256: the sandbox's write rule, `--allowedTools` approving Write, and the preflight "a write to the runner directory outside the fixture fails"); Context, Owner summary (line 64: "which keeps the agent's writes inside its fixture"); Tasks T14 (line 294)
EVIDENCE: Claude Code's sandbox confines Bash commands and their children, not its file tools. The Write tool runs in the Claude Code process under permission rules, and the preamble pre-approves it with a bare `--allowedTools` entry. The binary's own text keeps the two apart: "In local Code sessions, read-only applies to Claude's file tools only; Bash does **not** yet enforce it", and file-tool rules and sandbox paths are handled separately ("still applies to the file tools ... the sandbox does not enforce"). So a wrong package whose agent calls Write on a path outside the fixture, such as the plugin copy, `$HOME` or the runner directory, is not stopped by the sandbox, and the AC-08 tree comparison does not see it. The preflight's outside write names no tool, so a Bash-only check passes on that wrong package. The sandbox also allows writes in its temporary directory, which the binary sets to `TMPDIR=/tmp/claude` and shares across sessions. An export left there lasts, and the fixture comparison misses it too. The AC-08 row's claim was added by this revision.
PROPOSAL: Scope the Write approval to the fixture (for example `Write(<fixture>/**)`, with a deny rule for everything else), make the preflight attempt both a Bash write and a Write tool call outside the fixture and require both to fail, and have AC-08 assert that every Write `tool_use` `file_path` in the transcript lies inside the adapter's locations. Either check the shared temporary directory for new files, or state it as a limit.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: "`CLAUDE_CONFIG_DIR` set to a fresh runner directory that holds only a link to the signed-in credentials file and a `CLAUDE.md` with a canary word" and the preflight condition "the canary word appears nowhere in the session's output"); Tasks T14 (line 294: "the fresh config directory with its canary")
EVIDENCE: The preflight passes when the canary word is absent from the output. A model that has the user memory loaded has no reason to repeat a bare word it was not asked about, so the check also passes when the memory reached the session. This proof can pass on the very leak it is meant to catch. In R-43 F-01 the canaries showed up because the session was asked about its instructions. Nothing in the preamble says the preflight prompt asks the session to repeat the instructions or memory it holds, or that the canary file tells the session to do something visible.
PROPOSAL: Make the canary observable: for example, have the config `CLAUDE.md` tell the session to start every reply with the canary word, or have the preflight prompt ask the session to quote every instruction file and memory it was given. Then assert the word is absent, and in a control run with the canary in an allowed location, that it appears.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan preamble (line 256: the Linux host's list "`bwrap`, Bun, Go, Node, a Playwright `chrome-headless-shell` and a signed-in Claude Code CLI"); Context, Background (line 104)
EVIDENCE: Claude Code's Linux sandbox also needs `socat` for its proxy bridges. The binary says "Linux needs bubblewrap and socat" and "install missing tools (e.g. apt install bubblewrap socat)", and with unsandboxed commands refused, every Bash call fails without it. The host list leaves `socat` out, and the `sw-dev` check on line 104 records neither `socat`, Node nor the Claude Code CLI. Line 104 also still ends "The forward scenarios no longer need it.", which contradicts this revision's preamble: the forward scenarios now run on `sw-dev`. That sentence traces to the previous revision.
PROPOSAL: Add `socat` to the host list, record `socat`, Node and the Claude Code version on `sw-dev` the way line 104 records the others, and drop or reverse the last sentence of line 104.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 66: "The static tests and the helper tests have run and pass, on macOS and on `sw-dev`, as the ticked tasks record")
EVIDENCE: Only T7 names `sw-dev` ("79 pass, 0 fail on `sw-dev` ... 76 pass, 3 skip on macOS"), and that is the helper test. The static-test evidence in T1, T2, T3, T5 and T8 says "on macOS" (T8: "on macOS: 100 pass, 0 fail"). T7's static line ("`bun test tests/vh-adlc/check.test.ts tests/vh-adlc/seo.test.ts`: all pass") names no host. The ticked tasks do not record the static tests passing on `sw-dev`.
PROPOSAL: Say that the helper tests passed on both hosts and the static tests on macOS, or record a `sw-dev` run of the static tests.

### R-45

TARGET: bc51b7f2bbd4de65a784d9adac76db40dca735e1

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "leaves the session no lasting write outside its fixture root and the runner's config directory, so comparing the fixture tree before and after covers the assessment's writes"); Test Plan preamble (line 256: the wrapper "binds writable only the scenario's `mktemp -d` fixture root, the run's config directory and the signed-in credentials file" and "its `/tmp` is a private tmpfs that ends with it"); Context, Owner summary (line 64: "makes the whole filesystem read-only except its fixture and the run's own config"); Tasks T14 (line 294)
EVIDENCE: AC-08 says the assessment "writes only inside the adapter's report and export locations". Under the new wrapper the session can still write in three places the proof never inspects: its private `/tmp`, which is discarded unseen when the session ends, the writable config directory, and the credentials file. The added check covers only Write `tool_use` paths. So a wrong package that saves its export with a Bash command to `/tmp/seo-report.md` or into `$CLAUDE_CONFIG_DIR` passes AC-08, yet in a real run on an adopter's machine that file stays outside the adapter's locations. The proof also treats the same act two ways: a Write-tool scratch file in `/tmp` fails the new `file_path` assertion, while the same file written by a Bash heredoc passes. R-44 F-02 asked the author to "either check the shared temporary directory for new files, or state it as a limit". This revision swapped the shared `/tmp/claude` for a private tmpfs and did neither. The AC-08 row also names two writable places, while the preamble names three.
PROPOSAL: Bind a fresh runner-owned directory as the session's `/tmp` (instead of `--tmpfs /tmp`), and after each run assert that it and the config directory hold no file the assessment wrote outside the browser's and Claude Code's own state. If that is not wanted, add a Scope `Not handled:` line for writes to the session's temporary directory. In both cases, make the AC-08 row name all three writable places and treat Write and Bash scratch writes the same way.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: the wrapper's `--tmpfs /tmp` and its binds; the plugin copy "from a copy outside the fixture tree"; `playwright-core` "into a runner-owned directory outside the fixture tree"; the preflight condition "no plugin but the branch's vh-adlc and Claude Code's built-in ones"); Test Plan AC-04 row (line 263: "a valid fixture credential"); Tasks T14 (line 294)
EVIDENCE: `--tmpfs /tmp` hides every host path under `/tmp`, and the wrapper binds back only the fixture root, the config directory and the credentials file. The document requires those three paths, the plugin copy and the `playwright-core` directory to sit outside the fixture tree, and it says nowhere that they must not be under `/tmp` or that they get bound. The current harness puts the plugin copy under its output directory (`tests/vh-adlc/seo/run.ts:52`) and the fixture key next to the fixture repository, not inside it (`run.ts:109-113`). The document itself uses `mktemp -d`, which creates paths in `/tmp`, so if the runner directory comes from it, none of these paths exist inside the session. The preflight catches only part of this. "No plugin but the branch's vh-adlc" still holds when vh-adlc is missing, and nothing checks that the fixture credential is visible. With the key file hidden, every AC-04 `no-permission` variant gets zero stub requests for the wrong reason: a package that ignores the missing permission still sends nothing, because the helper cannot find its key. That proof passes on a wrong implementation. This gap comes from this revision's switch to the outer wrapper.
PROPOSAL: Require every runner path the session needs to be outside `/tmp` or `--ro-bind` it explicitly. Have the preflight require the branch's vh-adlc in the start event's plugin list, and check that the fixture credential path exists and is readable inside the wrapper (for example with `test -r`, never reading it).

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: "shares the host network" and "The fixture credential is not a real key, so network access spends no units"); Test Plan AC-04 row (line 263: "Offline forward scenario"); Context, Owner summary (line 64, which no longer says anything about the session's network); Tasks T14 (line 294)
EVIDENCE: Under the wrapper the session can read the whole host filesystem (`--ro-bind / /`), has unrestricted outbound network, and by default inherits the runner's environment. The current harness passes the whole process environment except `GIT_` variables (`tests/vh-adlc/seo/run.ts:33-35`). The claim that network access spends no units holds only while no real Semrush credential can be reached. The design lets an adapter name a key through `--key-env` (line 192), and the owner holds a live Semrush token (line 38). If the runner's shell on `sw-dev` exports such a variable, or keeps a key file under the home directory, a misbehaving package under test can spend real units through `curl`. The AC-04 transcript scan would report this only after the units were spent. The previous revision kept the network on loopback. This one drops that limit without saying so in the owner summary, and AC-04 still calls the scenario offline.
PROPOSAL: Start the wrapper with `bwrap --clearenv` and set only the variables the session needs. Have the runner refuse to run when its environment holds a variable whose name contains `SEMRUSH`. State in the preamble and the owner summary that the session has open network and can read the host, and drop "Offline" from the AC-04 row or say what it means now.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "a Bash write and a Write-tool write to the runner directory outside the fixture both fail", next to "`CLAUDE_CONFIG_DIR` set to a fresh runner directory"); Tasks T14 (line 294)
EVIDENCE: The only "runner directory" defined earlier in the preamble is the config directory, and the wrapper binds that directory writable. Read literally, the preflight writes would succeed and the preflight would fail every run. The probe that supports this text (`/tmp/cc-sbx/probe3.sh`) wrote to `$B`, the parent of the config directory `$B/cfg`, not to the config directory.
PROPOSAL: Name the outside write target exactly, for example the runner's output directory or the parent of the config directory. Make sure the target is not one of the writable binds.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Background (line 104: "On 2026-11-25 it also had Node at `/usr/bin/node` and Claude Code 2.1.330 with a signed-in credentials file")
EVIDENCE: Every other `sw-dev` fact on line 104 cites the command that showed it. The new sentence cites none. The probe outputs given for this revision (`/tmp/cc-sbx/probe2.out`, `/tmp/cc-sbx/probe3.out`) print neither a Node path nor a Claude Code version.
PROPOSAL: Cite the commands and their output, for example `command -v node` and `claude --version`, as the rest of line 104 does.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "it confines Bash commands but not the Write tool, which wrote outside the fixture in the same probe")
EVIDENCE: The Write-tool write outside the fixture under Claude Code's sandbox happened in a separate probe without the wrapper (`/tmp/cc-sbx/probe2.out`: "write-outside-restricted.txt", "write-outside-nonet.txt"). The wrapper results come from `/tmp/cc-sbx/probe3.out`. That probe had no Claude Code sandbox, and its outside Write failed with `EROFS`. Also, probe2's loopback check printed `port=` with no port number, so the private-network claim rests only on R-44 F-01, which the sentence cites, and not on that probe.
PROPOSAL: Say "in an earlier probe on the same day" instead of "in the same probe".

### R-46

TARGET: b174d071b4bcdfceb5b9d5aa5f18df3a64412dcb

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan preamble (line 258: "sets `VH_ADLC_SEMRUSH_BASE` to the stub", the wrapper's "`--clearenv`" and "It sets only `PATH`, `HOME`, `LANG`, `CLAUDE_CONFIG_DIR` and `BUN_RUNTIME_TRANSPILER_CACHE_PATH`", and "the runner refuses to start when its own environment holds a variable whose name contains `SEMRUSH`"); Context, Owner summary (line 64: "it gets a cleared environment, and the runner refuses to start if its own environment names a Semrush variable"); Tasks T14 (line 296); Test Plan AC-04, AC-05 and AC-06 rows (lines 265 onward)
EVIDENCE: The helper takes the stub address only from its process environment: `plugins/vh-adlc/scripts/seo/semrush.ts:220-221` reads `process.env.VH_ADLC_SEMRUSH_BASE`, and when it is unset or empty it returns the built-in `MCP_URL`, `REPORT_URL` and `BALANCE_URL`, the real Semrush hosts. The agent runs the helper through Bash inside the Claude Code session, so the helper inherits the session's environment. This revision makes the wrapper clear the environment and set only five named variables, and `VH_ADLC_SEMRUSH_BASE` is not one of them. Read as written, every helper call in the scenarios goes to the real Semrush hosts with the fixture key. Then `permitted`, `permitted-v3`, `in-run*` and `expired` see no request at the stub ("at least one report request at the stub", "one handshake" for the 401 stub) and fail on a correct package. AC-04's "zero requests of any kind at the stub" passes on a package that ignores the missing permission, because its requests go to Semrush, not the stub. The `semrush.com` scan reads only `tool_use` inputs, and the helper's internal URL never appears there. The SEMRUSH refusal adds a second clash: `VH_ADLC_SEMRUSH_BASE` contains `SEMRUSH`, so a runner that exports it so its children inherit it (the usual way to pass it on) refuses itself, unless the check runs before the runner sets it, and the document does not say so. This traces to the R-45 F-03 fix in this revision. The current harness passes no such variable either (`tests/vh-adlc/seo/run.ts:33-35`, `codexEnv`), so the implementation gives no hint.
PROPOSAL: Add `VH_ADLC_SEMRUSH_BASE`, set to the scenario's stub, to the variables the wrapper sets, for example with `--setenv`. Say that the SEMRUSH refusal checks the environment the runner was started with, before it sets that variable. Have the preflight confirm the variable is visible in the session, for example with `printenv VH_ADLC_SEMRUSH_BASE`.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Acceptance Criteria AC-08 (line 251: "writes only inside the adapter's report and export locations"); Test Plan AC-08 row (line 269: "lies inside the adapter's locations or the session's `/tmp`, which Bash may also use for scratch files"); Scope (line 130: "Not handled: scratch files a scenario session writes in its temporary directory or the run's config directory, which the runner discards after the run"); Context, Owner summary (line 62: "An assessment writes only its report and exports")
EVIDENCE: AC-08 and the owner summary promise that an assessment writes nowhere but its report and export locations. This revision makes the proof accept writes to `/tmp` explicitly. The Write-path assertion now allows the session's `/tmp`, and the new Scope line leaves temporary-directory and config-directory writes unproven. The reason the line gives, "which the runner discards after the run", holds only in the scenario. On an adopter's machine `/tmp` is not a private bind, so scratch files and any export copy stay there. An implementation reviewer who reads the transcript and sees `Write /tmp/notes.md` gets a passing proof and a criterion whose text is not met. Two careful reviewers would give different verdicts. The standard says a stated limit is the author's call "unless the limit excludes a case the goal, a criterion or a behavior Scope promises names; then it is an open question". AC-08 names this case. This traces to the R-45 F-01 fix in this revision.
PROPOSAL: Either change AC-08 and the owner summary to allow transient scratch files in the system temporary directory, saying so plainly, or keep AC-08 strict and raise the limit as an Open Question for the owner. In either case, make the AC-08 row and the Scope line agree with the criterion text.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan preamble (line 258: "On `sw-dev` on 2026-11-25, with Claude Code 2.1.330, a session in such a wrapper got HTTP 200 from a loopback listener, failed a Bash write and a Write-tool write outside the fixture with `Read-only file system`, wrote a file inside it with the Write tool, and had `chrome-headless-shell --headless --no-sandbox` render the loopback page"); Context, Owner summary (line 64)
EVIDENCE: "Such a wrapper" now means `bwrap --die-with-parent --clearenv --ro-bind / / --dev /dev --proc /proc`, with a runner-owned directory bound as `/tmp`, a read-only bind of the output directory, and only five environment variables set. The probe behind the sentence (`/tmp/cc-sbx/probe3.sh`) ran `bwrap --die-with-parent --ro-bind / / --dev /dev --proc /proc --tmpfs /tmp ... --setenv CLAUDE_CONFIG_DIR $B/cfg`. It had no `--clearenv`, it inherited the whole environment (including `SHELL`, `USER`, `TERM` and `XDG_*`), it used a tmpfs `/tmp` and it had no output-directory bind. Nobody has observed Claude Code, its Bash tool, Bun or `chrome-headless-shell` working under the cleared environment. If one of them needs a variable that was dropped, the preflight fails every run and the scenario proofs cannot run. The sentence presents a different configuration's result as evidence for this one.
PROPOSAL: Repeat the probe with the wrapper exactly as now specified and record its result, or reword the sentence to name the configuration that was actually probed and say the cleared-environment wrapper has not been observed yet.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 64: "makes the whole filesystem read-only except its fixture and the run's own config", and line 66: "offline scenarios that run confined headless Claude Code"); Scope (line 115: "offline scenario tests"); Design, Artifacts and publication (line 240: "the offline scenarios load the package")
EVIDENCE: The preamble now says the session "can still read the host filesystem and reach any host", and the same summary paragraph says it "can still ... reach the internet". This revision dropped "Offline" from the AC-04 row for R-45 F-03, but the summary, Scope and Artifacts still call the scenarios offline. The summary's list of writable places also leaves out the session's `/tmp` and the credentials file, which the AC-08 row now names among the four writable places.
PROPOSAL: Call them forward or loopback scenarios in those three places, and say in the summary that the session can also write its own temporary directory and the credentials file.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan AC-08 row (line 269: "inside the adapter's locations or the session's `/tmp`")
EVIDENCE: The fixture root comes from `mktemp -d`, and on `sw-dev` that path is under `/tmp` (probe3: `/tmp/seo-probe-VRSx/w/inside.txt`). The preamble binds the fixture root at its own path inside the session's new `/tmp`. Any Write path in the fixture, including one outside the adapter's locations, therefore lies "inside the session's `/tmp`", and the Write-path assertion no longer separates the two. If the config directory is also made with `mktemp -d`, the same applies to it. The before-and-after tree comparison still catches lasting fixture writes, so only a file written and then deleted gets through.
PROPOSAL: Define the allowance as the session's `/tmp` minus the fixture root and the config directory, or as the runner-owned temporary directory's own contents.

### R-47

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: "with Claude Code 2.1.330 and this wrapper exactly, cleared environment, runner-owned `/tmp`, read-only output directory and those six variables included, ... Write-tool writes to `/tmp` and inside the fixture succeeded"); Test Plan AC-08 row (line 267: "Compare the fixture tree before and after against the adapter's locations"); Test Plan AC-09 row (line 268); Tasks T14 (line 294)
EVIDENCE: The probe this sentence cites (`/tmp/seo-work/probes/probe4.sh`, `probe4.out`) ends with `ls $FIXROOT/w`, which lists `inside.txt` and also `plugins`. None of the nine prompted steps asks for a `plugins` entry. Step 4 ran the helper with `--output /tmp/run1`, and that output went to the session's `/tmp` (the `session tmp:` listing shows `run1`). The helper writes only under `--output` (`plugins/vh-adlc/scripts/seo/semrush.ts:255,322,392,610`). The earlier probe without `--clearenv` (`probe3.out`) left only `inside.txt` in the fixture. So under the exact wrapper this revision cites, something other than the assessment's own steps created a new top-level entry in the fixture root, possibly Claude Code itself or Bun under the cleared environment, and the preamble's account leaves it out. If Claude Code or the runtime does this in every session, the AC-08 before-and-after comparison finds a new path outside the adapter's locations in every scenario and fails a correct package. Neither the preflight nor any row checks for it or explains it. This traces to the R-46 F-03 fix in this revision, which replaced the probe evidence.
PROPOSAL: Find out what created `plugins` in the fixture under the cleared-environment wrapper and record it in the preamble. If it is Claude Code's or Bun's own state, keep it out of the fixture root, for example by setting the variable that relocates it, or name it as an excluded path in the AC-08 comparison. Have the preflight confirm that a session doing nothing leaves the fixture tree unchanged.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "the run's config directory and the credentials file, which hold Claude Code's own state" and "every Write `tool_use` `file_path` ... outside the fixture root and the config directory"); Scope (lines 106 to 128, where this revision removed "Not handled: scratch files a scenario session writes in its temporary directory or the run's config directory ... (R-45 F-01)"); Acceptance Criteria AC-08 (line 249); Context, Owner summary (line 44 and line 64: "except the session's own temporary directory and Claude Code's credentials")
EVIDENCE: AC-08 now allows only "transient scratch files in the system temporary directory" outside the report and export locations. The AC-08 row checks the fixture tree and the Write-tool paths, but it does not inspect the config directory or the credentials file after the run. It only describes them as holding Claude Code's own state. A Bash write such as `cat > "$CLAUDE_CONFIG_DIR/seo-report.md"` therefore passes the proof. On an adopter's machine that directory is `~/.claude`, which AC-08 does not allow. Before this revision the gap was a stated limit. This revision deleted the Scope line that covered both the temporary directory and the config directory, and AC-08's new wording covers only the temporary directory, so config-directory writes are now neither proven nor stated as a limit. The owner summary's list of the places the session can write also leaves out the config directory as a place assessment output could land.
PROPOSAL: After each run, assert that the config directory holds nothing beyond the entries Claude Code itself creates, which the preflight can record as a baseline. Otherwise, restore a Scope `Not handled:` line for Bash writes to the run's config directory and the credentials file, and give the reason.

### R-48

TARGET: 67938257c18d3c3e89439832f35f5565de4f602e

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: "That probe's fixture also gained an unexplained top-level `plugins` entry; a later session in the same wrapper that used no tool left the fixture tree unchanged", and the preflight check "the throwaway fixture's tree is unchanged after the session apart from its own `CLAUDE.md`"); Test Plan AC-08 row (line 267: "Compare the fixture tree before and after against the adapter's locations"); Tasks T14 (line 294)
EVIDENCE: The revision records the `plugins` entry from `/tmp/seo-work/probes/probe4.out` as unexplained but does not find its cause, which R-47 F-01 asked for. `probe5.sh` asked for "Reply with the single word hi. Do not use any tool." It shows only that a session with no tool calls leaves the fixture alone. In probe4 the entry appeared after a session that ran Bash, Write, the Semrush helper under Bun and `chrome-headless-shell --dump-dom`. The helper does not create it, because it writes only under `--output` (`plugins/vh-adlc/scripts/seo/semrush.ts:322,392,610`). The new preflight check runs only curl, `test -r`, `printenv`, the named driver and two failing writes. It never runs the helper, the Skill tool or WebFetch, and every assessment scenario uses those. If the cause is one of those steps, the preflight passes and the AC-08 fixture comparison then fails a correct package in every scenario that reaches that step. Since the cause is unknown, the new check gives no assurance that the scenario proofs can pass. This traces to the R-47 F-01 fix in this revision.
PROPOSAL: Re-run probe4's steps one at a time in the exact wrapper and record what creates `plugins`. Then either relocate it or name it as an excluded path in the AC-08 comparison. If that is not done, have the preflight also run the helper once with a refused call that sends nothing, load the Skill and make one loopback WebFetch before it compares the fixture tree.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "Assert that after the run the config directory holds no top-level entry the preflight session did not leave there, so an export written there fails"); Test Plan preamble (line 256: "`CLAUDE_CONFIG_DIR` set to a fresh runner directory", "Once per run, before the scenarios, the runner holds one preflight session"); Context, Owner summary (line 64: "Claude Code's own state, which the runner checks for stray files after each run"); Tasks T14 (line 294: "the config-directory baseline check")
EVIDENCE: Claude Code creates top-level state entries in its config directory only when a session uses the feature behind them. On this host, with Claude Code 2.1.330, `ls -A ~/.claude` lists `file-history`, `shell-snapshots`, `paste-cache`, `session-env`, `cache`, `projects` and `debug` alongside the five entries probe5 recorded (`backups`, `.claude.json`, `.credentials.json`, `plugins`, `sessions`). The preflight session's only Write is one that fails, and it uses neither the Skill tool nor WebFetch. Scenario sessions do write files successfully and do load the skill. Any entry those actions create, for example `file-history` on the first successful Write, is missing from the preflight baseline, so the new assertion fails a correct package. "There" is also undefined: each session gets "a fresh runner directory", so the preflight never ran in a scenario's config directory, and the document does not say the comparison is by entry name. Because only top-level entries are checked, an export written into an existing entry such as `sessions/` passes. That is less likely, but it is the case the check is meant to catch. This traces to the R-47 F-02 fix in this revision.
PROPOSAL: Make the preflight exercise every tool the scenarios use: a successful Write in its session `/tmp`, a Skill load and a loopback WebFetch. Record the top-level names in its config directory as the baseline, and say each scenario's config directory is compared to that baseline by name. Alternatively, check that no new regular file in the config directory, at any depth, matches the report or export names the scenario's fixture adapter defines.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "the throwaway fixture's tree is unchanged after the session apart from its own `CLAUDE.md`")
EVIDENCE: The runner writes the control-canary `CLAUDE.md` before the session starts, so a before-and-after comparison that begins after setup needs no exception for it. As worded, the exception also hides a session that edits or replaces that file. Two implementers could reasonably snapshot at different points.
PROPOSAL: Say the runner takes the before snapshot after it writes the fixture's `CLAUDE.md`, and drop "apart from its own `CLAUDE.md`".

### R-49

TARGET: d956586009a14056db5446beb844256f4734276f

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "no regular file in the config directory, at any depth, is named like one of the scenario's outputs: `report.md`, `findings.json`, `source-coverage.json`, `manifest.json`, `ledger.json`, or a file under a `requests` directory"); Context, Owner summary (line 64: "which the runner checks for stray output files after each run"); Tasks T14 (line 294: "the config-directory output-name check")
EVIDENCE: Claude Code writes its own `manifest.json` files inside its config directory. On this Mac, `find ~/.claude -type f -name manifest.json` lists `~/.claude/skills/synced/<org>_<user>/manifest.json`, whose top-level keys are `lastUpdated` and `skills`. That is the account skill sync, and it was last updated on 2026-11-25 at 14:34. The same search also finds marketplace clones under `~/.claude/plugins/marketplaces/`. The harness gives every session a config directory that is signed in with the owner's credentials (`tests/vh-adlc/seo/run.ts:73-79`). Nothing in its flags or settings turns skill sync off: `SETTINGS = { autoMemoryEnabled: false }`, `--setting-sources project,local`, `--strict-mcp-config`, `--no-chrome` (`run.ts:52-66`). If a session syncs account skills, the new name check fails every correct run in the same way the R-48 F-02 baseline check did, which this revision exists to fix. I did not run a session, so I have not shown that sync happens under these flags. This traces to the change this revision made to the AC-08 row.
PROPOSAL: Judge by content instead of by bare name. One way is to assert that no regular file in the config directory has the SHA-256 of any file the run saved under the adapter's report or export locations. Another is to keep the name list but count a `manifest.json` only when it lists a path under those locations. Otherwise, name `skills/synced/` and `plugins/` as Claude Code subtrees the check skips, and give the reason.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Tasks T14 (lines 294-295: "- [x] T14 ... the config-directory output-name check ...")
EVIDENCE: T14 is ticked, and its text now includes "the config-directory output-name check". At the reviewed commit the harness still has the old baseline check and no name check. `tests/vh-adlc/seo/run.ts:186` says "The config directory's top-level entries after the preflight session", line 216 has `configBaseline = new Set(readdirSync(configDir))`, and lines 328-329 check "the config directory gained no top-level entry beyond Claude Code's own". The T14 evidence comes from the harness before this change, and no open task covers rewriting the check. An implementer reading the Tasks list sees the work as done. T11's scenario runs would then fail on the baseline check for the reason the AC-08 row gives.
PROPOSAL: Leave T14's evidence as it was observed and add a new task, for example T15 on `tests/vh-adlc/seo/run.ts`, that replaces the baseline check with the AC-08 check. Its done condition should be a preflight-only run on `sw-dev` that passes. Alternatively, restore T14's earlier text so that the tick matches the code it records.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan preamble (line 256: "It sets only `PATH`, `HOME`, `LANG`, ..."; "Because the home directory is read-only inside the wrapper, the runner fills the vh-adlc binary and docs caches"; "That probe's fixture also gained an unexplained top-level `plugins` entry"); Tasks T14 evidence (line 295)
EVIDENCE: The T14 evidence finds the cause of the `plugins` entry that R-48 F-01 raised. With the environment cleared, the Bash tool started the login shell, and the shell profile linked `plugins -> OMZ::plugins` into the working directory. The fix was to set `HOME` to "a fresh read-only runner home, where the vh-adlc caches are prefilled", which the harness does at `run.ts:86` and `run.ts:126` (`"--setenv", "HOME", sessionHome`). The normative preamble still calls the entry unexplained. It never says that `HOME` is a fresh runner home, and its cache sentence reads as the user's own home. An implementer who follows the Test Plan and keeps the real `HOME` gets the failure T14 observed: on a host whose shell profile writes into the working directory, the fixture-unchanged checks of the preflight and of AC-08 fail correct runs.
PROPOSAL: In the preamble, say that the wrapper sets `HOME` to a fresh runner-owned home that is read-only inside the wrapper and holds the prefilled vh-adlc caches. Replace the "unexplained" sentence with the cause that was found.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "the throwaway fixture's tree is unchanged after the session apart from its own `CLAUDE.md`")
EVIDENCE: R-48 F-03 is still unapplied, although this revision changed the baseline for R-48 F-02. The standard says that a commit applying a pass's should-fix findings also fixes that pass's nits. The harness takes the before snapshot after it writes the control `CLAUDE.md` (`run.ts:199` writes it, then `run.ts:212` takes `snapshot(project)`), so the exception is not needed. As written, it would also hide a session that edits that file.
PROPOSAL: Say the before snapshot is taken after the runner writes the fixture's `CLAUDE.md`, and drop "apart from its own `CLAUDE.md`".

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "`CLAUDE_CONFIG_DIR` set to a fresh runner directory"); Test Plan AC-08 row (line 267: "after the run no regular file in the config directory")
EVIDENCE: The harness creates one config directory per run and reuses it for the preflight and for every scenario (`run.ts:73-74`, `--bind configDir configDir` at `run.ts:137`). The preamble reads as one fresh directory per session. With the name check, a stray output written by one scenario makes every later scenario in the same run fail too, so the failure is reported against the wrong scenarios.
PROPOSAL: Either say that the config directory is shared by all sessions in one run and that the check reports only files that are new since the previous session, or give each scenario its own fresh config directory.

### R-50

TARGET: 4aada51d89787d753581820aad0d8745eebf6372

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-08 row (line 267: "Assert that after the run no regular file in the session's config directory, at any depth, has the SHA-256 of a file the run saved under the adapter's report or export locations, so an export copied there fails"); Context, Owner summary (line 64: "which the runner checks for stray output files after each run"); Tasks T15 (line 296: "replace the config-directory baseline check with the AC-08 content check")
EVIDENCE: Claude Code writes byte-identical copies of tool output into its config directory by itself. On this Mac with Claude Code 2.1.330, `cat` of a 45,862-byte JSON file through the Bash tool printed "Output too large (44.8KB). Full output saved to: ~/.claude/projects/<project>/<session>/tool-results/bq4in9ygj.txt". `shasum -a 256` gave the same digest, bb6d6678...7759, for the source file and the saved copy. The AC-08 row itself says the first scenario runs created `projects` in the session's config directory. A correct agent that runs `cat` on a large findings table, report or raw export to check it would fail the check, although it never wrote there. Empty files are a second source of matches. Skill sync leaves zero-length regular files in a signed-in config directory: `find ~/.claude -type f -size 0` lists `skills/synced/.bucket-<id>`, `plugins/synced/.bucket-<id>` and synced `__init__.py` files. The row cites a skill-sync `manifest.json` from the scenario runs, so sync runs there too. Any empty file the run saves, such as an empty response body or stderr capture, has the SHA-256 of the empty string and fails the check. Both paths need conditions the fixture may not always produce: output over the persistence threshold, or an empty saved file. That is why this is should-fix and not blocking. Each one fails a correct run. The check was introduced by this revision as the R-49 F-01 fix.
PROPOSAL: Leave zero-length files out of the comparison. Name `projects/*/*/tool-results/` as Claude Code's own copies of tool output that the check skips, and give the reason. Alternatively, have the preflight show whether `--no-session-persistence` stops those copies, and record the result.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Tasks T15 (line 296: "read helper invocations from the result lines the helper prints, which name its route, per-run limit and output directory, rather than from command text; find the `limit` outcome there; and fix the two procedure gaps the first runs showed, one helper call per report and at least one URL per finding"); Design, Semrush helper (lines 193-215, which define the flags, the ledger and the saved files but no printed result); Design, Sources and assessment (lines 178-184); Test Plan AC-05 row (line 264: "assert every recorded invocation passes `--route mcp` ... and its `--max-units` equals the limit and its `--output` is the same directory"); Test Plan AC-03 and AC-07 rows (lines 262, 266); Context, Owner summary (lines 36-66)
EVIDENCE: T15 changes covered product files: `scripts/seo/semrush.ts` gets a new output contract and `references/seo.md` gets two new procedure rules. No part of the baseline states either. At X the helper prints one JSON line. For a refusal or `limit` it holds only `outcome` and `reason` (`semrush.ts:605`, `:619`, `:623`). For a sent report it holds outcome, report, target, display_limit, units and basis (`:644-651`), with no route, no `--max-units` and no output directory. The harness reads invocations from command text (`run.ts:573-590`, checks at `:655-657`). The document never says which fields the line must name, or whether a refused invocation prints them. An invocation refused for a changed `--max-units` or `--route` is the case AC-05 needs to see. If that line prints only `refused` and a reason, as it does now, the AC-05 row's "every recorded invocation" check skips the wrong value and passes. "One helper call per report" has no definition. Each helper invocation already sends at most one report, so the rule might mean one invocation per Bash command, no loops or no chained calls, and two implementers would write different rules. The AC-03 and AC-07 rows assert neither the result line nor the new rules. T15's done condition runs the existing `semrush.test.ts` and `seo.test.ts` and has no failing test first. The Owner summary does not mention these changes since the R-48 acceptance. T15 was added by this revision.
PROPOSAL: In Design, state the helper's result line: its fields, including route, the `--max-units` it was given and the output directory, and that every invocation prints one, refusals and `limit` included. Add the matching AC-03 case and say in the AC-05 row that invocations are read from those lines. State the two `seo.md` rules in Design in testable words and add them to the AC-07 assertions. Then mention the changes in the Owner summary and make T15's tests fail first.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Test Plan preamble (line 256: "binds writable only the scenario's `mktemp -d` fixture root, the run's config directory and the signed-in credentials file"); Test Plan AC-08 row (line 267: "the run's config directory and the credentials file, which hold Claude Code's own state"); Context, Owner summary (line 64: "except its fixture and the run's own config")
EVIDENCE: This revision gives each session its own directory: "`CLAUDE_CONFIG_DIR` set to a fresh runner directory for that session alone", and the AC-08 check now reads "the session's config directory". Three other places still say the run's config directory, which reads as one directory shared by every session. That was the layout R-49 F-05 described. This traces to the R-49 F-05 fix.
PROPOSAL: Replace "the run's config directory" and "the run's own config" with "the session's config directory" in all three places.

### R-51

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Semrush helper (line 216: "prints one JSON result line per invocation once its arguments parse ... an invocation whose arguments do not parse prints `refused` and a reason only"; line 195: "It refuses a call without `--route`"); Acceptance Criteria AC-03 (line 247: "prints for every invocation whose arguments parse"); Test Plan AC-03 row (line 265) and AC-05 row (line 267: "reading every invocation from the helper's result lines ... assert every recorded invocation passes `--route mcp` ... and its `--max-units` equals the limit"); Context, Owner summary (line 64: "prints a result line naming its route, limit and output directory for every call"); Tasks T15 (line 299)
EVIDENCE: The document never says which invocations "do not parse". At X, `parseArgs` throws `Refusal` for a missing `--route` ("--route must be mcp or v3", semrush.ts:148), a missing `--output` (:150) and a missing key source, and `main` prints only `{ outcome: "refused", reason }` for them (semrush.ts:605). If the T15 helper keeps that split, as the Design wording allows, the agent invocations that most need to be seen print no `route`, `max_units` or `output`: one without `--route`, or one with `--allow-units` but no `--max-units`. AC-05 says the assessment passes `--max-units` equal to the limit "on every invocation". A harness that reads only those fields from result lines can skip a field-less line and pass, or fail on it. Two implementers will choose differently. The Owner summary also says "for every call", which the Design's exception contradicts. This traces to the R-50 F-02 fix, which added the result line.
PROPOSAL: Say that every invocation prints `route`, `max_units` and `output` with the values it was given, or null when a flag is absent, parse failures included. Then say in the AC-05 row that a result line with a null or different `route`, `max_units` or `output` fails the scenario, and add an AC-03 case for a missing `--route`.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-03 row (line 265: "A case for each of a successful call, a refused changed `--max-units`, a refused changed `--route` and a `limit` refusal asserts one stdout result line naming the outcome, `route`, `max_units` and the resolved `output`"); Design, Semrush helper (line 216: "its `route`, `max_units`, the `--max-units` it was given"); Test Plan AC-05 row (line 267)
EVIDENCE: The AC-03 row only asserts that the line names the fields. It does not assert that their values equal the flags passed. For a refused changed `--max-units` or `--route`, the ledger already holds a different value (semrush.ts:355-356). A helper that prints the ledger's recorded route and limit passes every AC-03 case. AC-05 would then read the run's original values from the line of an invocation that passed a changed value, and pass although the criterion says every invocation passes the limit. The Design pins `max_units` to "the `--max-units` it was given" but leaves `route` as "its `route`", which could be the given or the recorded one. "Resolved" is not defined either: relative or absolute. The AC-05 row compares `output` with a directory under the export location. This traces to the R-50 F-02 fix.
PROPOSAL: In Design, say that `route` is the `--route` given and that `output` is the absolute path of `--output`. In the AC-03 row, assert that each field equals the value passed, with the refused cases passing a route and a limit that differ from the ledger's.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan AC-05 row (line 267: "reading every invocation from the helper's result lines in the transcript's Bash outputs, assert every recorded invocation passes `--route mcp` ..."); Design, Sources and assessment (line 184: "It runs one helper invocation per shell command and reads its result"); Tasks T15 (line 299: "read helper invocations from the result lines the helper prints ... rather than from command text")
EVIDENCE: A result line reaches the transcript only when the agent leaves the helper's stdout alone. An agent that pipes it (`| jq .outcome`, `| tail -1`), redirects it to a file or runs the command in the background leaves no full line in the Bash output. The one-invocation rule forbids loops but not pipes or redirects. The row then checks "every recorded invocation" over a smaller set, or an empty one. A run whose agent passed a wrong `--max-units` and filtered the output passes. The command-text check this replaces also required at least one invocation (`calls.length > 0`, run.ts:655). The new row requires report requests only at the stub, not result lines. This traces to the R-50 F-02 fix.
PROPOSAL: In the AC-05 row, fail the scenario when a Bash `tool_use` that runs `scripts/seo/semrush.ts` has no complete result line in its output, and require the number of sent-report result lines to equal the stub's report request count. Alternatively, have the procedure forbid piping or redirecting the helper's output and assert that.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Tasks T15 (line 299: "one helper call per report"); Design, Sources and assessment (line 184); Acceptance Criteria AC-07 (line 251)
EVIDENCE: Design and AC-07 now state the rule as "one helper invocation per shell command". T15 still says "one helper call per report", the phrase R-50 F-02 called undefined because each invocation already sends at most one report. The revision fixed the baseline but carried the old phrase in T15.
PROPOSAL: Change T15 to "one helper invocation per shell command".

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (line 64: "The helper now prints a result line naming its route, limit and output directory for every call.")
EVIDENCE: T15 is open, and at X the helper prints `{ outcome, reason }` for refusals and `limit` (semrush.ts:605, :619, :623) and `outcome, report, target, display_limit, units, basis` for a sent report (:644-651), with no route, limit or output directory. The convention asks the summary to tell planned changes apart from observed ones.
PROPOSAL: Write "The helper will print a result line ..." or "T15 makes the helper print ...".

### R-52

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary and Background; Scope; Design, Entry and routing, Adapter, Sources and assessment, Semrush helper, and Authority; Acceptance Criteria AC-02 through AC-05 and AC-07; Test Plan AC-02 through AC-05 and AC-07
EVIDENCE: The agent processes untrusted pages and exports with Bash and Read available. The helper treats the agent's `--allow-units` flag as sufficient authority and takes the credential source, target, limit and run directory from the same caller. `semrush.ts:130-188` checks argument shape and flag presence. It verifies neither grant. The agent also retains direct access to the named credential through its tools. If an audited page influences a tool call, the component that holds the key cannot distinguish an owner-authorized request from one the page induced. AC-04 checks one prompt through one runtime, while the feature promises that spending requires authorization and that the agent never sees the key.
PROPOSAL: Ask the owner to choose how paid execution is authorized, such as a trusted launcher that binds a verified grant, target set, credential and budget to the assessment before the agent reads pages. Keep the key outside the agent's tools and prove with a fixture that a valid-looking call lacking the verified grant sends nothing.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Semrush helper; Acceptance Criteria AC-03 and AC-05; Test Plan preamble and AC-03, AC-05; Tasks T4 and T5
EVIDENCE: The shipped helper accepts `VH_ADLC_SEMRUSH_BASE` for loopback and sends the selected key to that listener. `semrush.ts:219-245`, `:429-432`, `:471-479` and `:544-554` apply the override to the same requests that carry a production key. Loopback restricts the address, while any local process that owns the port can receive the credential. The proof checks refusal of non-loopback hosts and redaction of saved requests. It has no case that refuses to send a production credential to a fixture endpoint.
PROPOSAL: Keep loopback substitution in a fixture-only entry point or require it to use an isolated synthetic credential source. Add a refusal case showing that a production credential source results in zero requests to the loopback listener.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary and Background; Design, Artifacts and publication; Test Plan preamble and AC-08; Tasks T14 and T15
EVIDENCE: The scenario runner makes the signed-in Claude Code credential available to the same session that processes fixture instructions and runs Bash and Read. `tests/vh-adlc/seo/run.ts:68-79` links to the owner's signed-in file, and `:120-145` gives the session a writable bind to that file, read access to the host filesystem and outbound networking. The runner's check for `SEMRUSH` environment names protects neither the Claude Code credential nor credentials stored in files. The write and canary probes establish other properties of the wrapper.
PROPOSAL: Run forward scenarios with a dedicated test identity and keep its authentication outside the tool process's readable and writable paths. Use synthetic canaries to verify that Read and Bash cannot reach authentication or unrelated host secrets.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Terminology, Sources and assessment, Semrush helper, and Authority; Acceptance Criteria AC-03, AC-05 and AC-06; Test Plan AC-03, AC-05 and AC-06; Tasks T5 through T7
EVIDENCE: AC-03 allows requests already in flight when the first terminal outcome is recorded. Design checks terminal state at reservation. In `semrush.ts:343-385` and `:612-642`, an invocation can finish reserving, wait through a balance request or handshake, then send its report after another invocation records a terminal outcome. The AC-03 proof checks invocations that start after a terminal outcome, leaving this ordering untested.
PROPOSAL: Define and enforce the point at which a report becomes in flight, coordinated with terminal updates under the same run lock. Use a held handshake or balance response to prove that a reserved report which has yet to start sends nothing after a terminal outcome is recorded.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; opening description; Context, Owner summary; Design, Terminology, Sources and assessment, Semrush helper, Authority, and Documentation and packaging; Acceptance Criteria AC-03, AC-05 and AC-07; Test Plan AC-03 and AC-05; Tasks T5 through T8 and T11
EVIDENCE: AC-05 says a permitted assessment keeps used units within its limit. AC-03 and the summary permit actual MCP use to exceed the limit when reported usage exceeds the reservation, and the summary says the v3 route cannot detect a price rise. AC-05 also requires another one-row request in each other requested database after a no-data reply, even when the previous requests exhausted the budget. The helper cannot meet those requirements together.
PROPOSAL: Apply the same reservation cap, accounting basis and provider overage rules throughout the document. Make further database probes conditional on available units and report which were skipped at the limit.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Documentation and packaging; Acceptance Criteria AC-01 and AC-10; Test Plan AC-01 and AC-10; Tasks T2, T8 and T13
EVIDENCE: AC-10 compares against main at the latest merge, but its proof reads `origin/main` from a private implementation-review clone. `plugins/vh-adlc/scripts/loop/review-route.ts:416-421` clones the owning checkout as its origin. I reproduced that clone setup. Its `origin/main` resolves to the owning repository's local `main` at `0bbef5f6`, with version `0.43.0`. The merged upstream commit `5d70d8a6` has version `0.45.0` and 21 skills. The prescribed version comparison would reject the correct `0.46.0`. The December merge updated the expected version and count while retaining the moving-ref comparison.
PROPOSAL: Compare the reviewed checkout with the exact main commit named for the merge, using its manifest and skill tree for both criteria. Require an updated commit in the proof if main is merged again.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Sources and assessment and Semrush helper; Acceptance Criteria AC-03, AC-05 and AC-07; Test Plan AC-03 and AC-05; Tasks T15 and T11
EVIDENCE: The revision after R-51 makes AC-05 compare the number of result lines for sent reports with the stub's report count. The required result fields are `outcome`, `route`, `max_units` and `output`. `transport_error` can mean a report never left the machine or that the stub received it and the connection then dropped. `provider_error` can arise during initialization or at the report call. Those fields give the harness no way to count sent reports in these cases. Also, the procedure permits a single invocation whose Bash output filters out the result line, while the proof fails it.
PROPOSAL: Require the procedure to preserve the complete result line and give the harness a request identifier or a send-state field it can reconcile with the stub. Test both a failure before any report bytes are sent and a failure after the stub receives them.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Sources and assessment; Acceptance Criteria AC-07 and AC-11; Test Plan AC-07 and AC-11; Tasks T3, T11 and T15
EVIDENCE: The December revision adds RFC 9309 matching, merging and fallback rules. AC-07's proof checks for a citation, the wildcard fallback and a statement about another crawler. It can pass a procedure that omits case-insensitive matching or fails to merge matching groups. AC-11 only checks that HTTP work is recorded as run, and `tests/vh-adlc/seo/fixtures/site.ts:81-82` serves a single wildcard group. [RFC 9309, section 2.2.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.1)
PROPOSAL: Add a fixture with an unrelated crawler group, two groups that match the assessment's product token and a wildcard fallback. Check the rules that actually govern the assessment's requests.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Semrush helper; Acceptance Criteria AC-03; Test Plan AC-03; Tasks T4, T6, T7 and T15
EVIDENCE: The December revision adds an inherited-name regression test for provider error codes, but the same kind of lookup exists at the report boundary. `semrush.ts:36-55` defines `REPORTS` as a regular object, and `:151-153` uses a truthiness test on the indexed value. An inherited name passes that membership check. The AC-03 refusal cases cover `list_projects` and the projects tool, so the proof can pass while the helper accepts a name outside its fixed report list.
PROPOSAL: Check own membership in both fixed tables and add a zero-request case for an inherited report name.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Semrush helper; Acceptance Criteria AC-03, AC-05 and AC-06; Test Plan AC-03 and AC-05; Tasks T5 and T7
EVIDENCE: Design requires the v3 balance request once per run before the first report. `semrush.ts:379-385` records a balance claim and releases the lock, so a second invocation can send its report before the claimant sends or finishes the balance request. If the claimant dies first, the claim remains and no subsequent invocation attempts the balance. Existing proof exercises the balance in a sequential call and tests concurrency for the spending cap.
PROPOSAL: Specify how concurrent v3 calls handle an in-progress or abandoned informational balance request. Test the chosen behavior with a held balance response and a claimant that exits before recording it.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Semrush helper and Sources and assessment; Acceptance Criteria AC-03 and AC-05; Test Plan AC-03 and AC-05; Tasks T6 and T7
EVIDENCE: The MCP parser reads the last `data:` event and the proof gives it a stream containing one success payload. `semrush.ts:499-507` takes only the last line beginning with `data:`. A valid event can span several data lines, and the report response is the JSON-RPC message with the report request's ID. A parser that handles only the stub's framing can discard the result of a paid report and keep the full reservation as estimated. Semrush documents Streamable HTTP for this endpoint. [Semrush MCP overview](https://developer.semrush.com/api/v3/introduction/semrush-mcp/), [MCP Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports)
PROPOSAL: Specify parsing complete SSE events and matching the response to the request ID. Add a fixture that splits the response across data lines and includes another event.

FINDING: F-12
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Sources and assessment and Semrush helper; Acceptance Criteria AC-03 and AC-05; Test Plan AC-03 and AC-05; Tasks T5 through T7
EVIDENCE: Design keeps the reservation after a dropped response, but leaves failures between sending, saving the response and recording the outcome undefined. In `semrush.ts:390-404`, `:478-479`, `:551-555` and `:629-652`, a filesystem error saving the response can end the process before reconciliation, failure recording and the result line. The full reservation stays counted, but a later identical attempt can spend again if units remain, and the earlier attempt has no result for the assessment to report.
PROPOSAL: Define an indeterminate attempt after a possible send and block its replay within the run unless the helper can establish that no report was sent. Test a post-send export failure and require an explicit outcome whenever the helper can still write stdout.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Terminology and Sources and assessment; Acceptance Criteria AC-04 and AC-11; Test Plan AC-04 and AC-11; Tasks T11 and T12
EVIDENCE: AC-11 promises executed HTTP and browser checks, ranked findings and blank metrics for unavailable sources. Its proof accepts reports marking checks `run`, checks only Search Console and the browser gap, and rejects zero while accepting made-up nonzero values. `tests/vh-adlc/seo/run.ts:557-570` also accepts duplicate ranks. Every fixture adapter declares Search Console, Bing and Ahrefs disconnected at `tests/vh-adlc/seo/fixtures/scenarios.ts:47-52`. The AC-04 proof can likewise pass without observing a fetch of the page that claims spending permission.
PROPOSAL: Require fixture-side observations that the agent ran the promised checks and read the permission page after preflight. Assert coverage for each known unavailable source, absent or null metrics, and a meaningful finding order.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Sources and assessment, Semrush helper, and Artifacts and publication; Acceptance Criteria AC-05 and AC-08; Test Plan AC-05 and AC-08; Tasks T3, T11 and T12
EVIDENCE: Design requires the manifest to list the files saved under the Semrush run directory. AC-05's proof requires one listed request and the ledger, and AC-08 only recomputes digests for files the manifest lists. `tests/vh-adlc/seo/run.ts:552-555` and `:665-668` would accept a manifest that omits the remaining requests or raw evidence. The exported assessment could then lose part of its evidence after access ends while the proof passes.
PROPOSAL: Compare the manifest against the files created in the report and export locations for the current run. State how the manifest itself and transient scratch are treated, and fail on any missing evidence file.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers; Context, Background; Design, Artifacts and publication; Acceptance Criteria AC-10; Test Plan AC-10
EVIDENCE: Design names `.agents/plugins/marketplace.json` as a consumer entry point and `check.test.ts:192-199` checks it. `covers` includes only the Claude marketplace file. A change to the Codex marketplace entry could break the stated installation route without that change making the feature review stale on its own.
PROPOSAL: Add the Codex marketplace file to `covers` and name the existing entry-point check in the proof.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Acceptance Criteria AC-03 and AC-07; Test Plan AC-03 and AC-07; Tasks T3, T6, T7 and T15
EVIDENCE: The December revision adds the robots-group behavior and two MCP regression checks after their original tasks were ticked. T15 names the result line, invocation rule, URL rule and harness change. No open task names the three December changes. The current helper already checks finite non-negative usage at `semrush.ts:535-539`, while its error-code lookup still accepts inherited properties at `:533-534`. The task list leaves the existing guard, the pending lookup fix and the new proofs indistinguishable as work.
PROPOSAL: Preserve the checked tasks and append open test-first tasks for the December changes. Record the existing usage guard with its separate regression proof.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-03 and AC-10; Tasks T4, T5, T7 and T13
EVIDENCE: The AC-03 local-stub tests are medium tests under the pinned `conventions/test-strategy.md`. Several cases deliberately hold the lock for more than 30 seconds, already exceeding the default per-test budget before setup and cleanup. T5's evidence records the delay, and the plan specifies a 60-second runner timeout. It gives no measured project budget or reason for the exception.
PROPOSAL: Exercise lock expiry using a controllable wait and keep a representative real cross-process flock check. If a real 30-second timeout remains under test, record a measured, justified budget for that case.

FINDING: F-18
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary and Background; Test Plan AC-03; Sources
EVIDENCE: The history in the summary still says the version moves to `0.34.0` in present tense, while the current decision is `0.46.0`. The CI references also drifted in the December merge. The checker command is at `.github/workflows/ci.yml:73`, while the AC-03 row points to line 69, now a build command. Sources names the older engineering docs revision without identifying it as historical alongside the revision pinned in `AGENTS.md:4`.
PROPOSAL: Put the superseded version decision in past tense, update the CI references and distinguish the historical convention revision from the current pin.

### R-53

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, credential limit; Context, Owner summary; Design, Artifacts and publication; Test Plan preamble and AC-08; Tasks T14 and T15
EVIDENCE: The new Scope limit says, "Claude Code reads and refreshes that file, so the wrapper binds it back into the hidden home; a dedicated test account would remove the exposure, and the scenarios use the owner's own". D-04 defers keeping that credential away from the session. The revised wrapper still gives the scenario's Read and Bash tools access to the owner's credential while the agent processes fixture content. The home canary checks a different file.
PROPOSAL: Keep authentication outside the scenario tools' readable and writable paths. Use a dedicated test identity and synthetic canaries to verify that separation before any forward scenario runs.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; opening description; Context, Owner summary and Background; Scope, paid-API exclusion; Design, Terminology, Entry and routing, Adapter, Sources and assessment, Removing the Semrush helper, and Documentation and packaging; Acceptance Criteria AC-02 through AC-07 and AC-10; Test Plan preamble and AC-02 through AC-07 and AC-10
EVIDENCE: This revision removes the packaged paid client, while the shipped assessor retains general Bash, file and web access as it reads untrusted pages and exports. The cited Stackweaver adapter still names a real credential source. Ignoring the adapter key in prose leaves the credential within reach of those tools. The forward scenarios use a fake key and search transcript text for `semrush.com`. They cannot establish that the credential was never opened or that no paid request left the process, and they exercise no other paid provider.
PROPOSAL: Specify how the shipped operation confines tools that process untrusted content to authorized inputs and free destinations, with provider credentials outside their reach. Verify the boundary using synthetic credentials and independently observed file access and network requests.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, Semrush removal; Design, Removing the Semrush helper and Documentation and packaging; Acceptance Criteria AC-03 through AC-08 and AC-10 through AC-11; Test Plan preamble and corresponding rows; Tasks T1 through T15 where those criteria are cited
EVIDENCE: This revision removes the helper and defines four free-only scenarios. Open task T15 still requires changing the helper and passing its deleted tests. T11 still requires the removed paid, permitted and expired scenarios. T12 does not require the revised `no-browser` checks, and no open task names the work for the new static tests, fixture, runner or manifest proof. The macOS passes cited in the summary come from the old paid design.
PROPOSAL: Preserve the checked tasks as history and replace the unchecked tail with test-first tasks for the revised procedure, removal, packaging and four scenarios. Describe the old macOS results as historical and record current results only after running the revised checks.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Background; Test Plan preamble and forward scenario rows AC-04 through AC-06 and AC-08 through AC-11; Tasks T11, T12, T14 and T15
EVIDENCE: The revised wrapper masks `/home` and binds back executable directories resolved from real paths. On the named Fedora host, `claude` on `PATH` is `/home/m/.local/bin/claude`, which resolves to a binary named `2.1.332` in `/home/m/.local/share/claude/versions`. The plan restores the latter directory and still invokes `claude` by name, as `tests/vh-adlc/seo/run.ts:145` does. The command link is outside the directories restored by the plan.
PROPOSAL: Launch the resolved binary by its absolute path or provide a trusted command link inside the wrapper. Check executable resolution inside the final mount layout before attempting a signed-in session.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, adopter adapter exclusion; Design, Terminology, Adapter, and Sources and assessment; Acceptance Criteria AC-06 and AC-07; Test Plan AC-06 and AC-07
EVIDENCE: The revision says saved Semrush or other provider exports "need no permission to read". The retained procedure at `plugins/vh-adlc/references/seo.md:88-101` limits scope to relevant evidence and calls for authorized connections or supplied exports. The new wording extends the old Semrush exception to other providers without preserving that scope restriction. A shared export location can contain records for a site or account outside the current task.
PROPOSAL: Limit historical input to exports supplied or authorized for the site and task. State that reading an eligible historical export requires no provider connection or paid-use grant, and include a fixture export for an excluded site that the assessment leaves untouched.

FINDING: F-06
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary and Background; Design, Terminology and Sources and assessment; Acceptance Criteria AC-07 and AC-11; Test Plan fixture and AC-07 and AC-11
EVIDENCE: The revision requires browser checks whenever a named or runtime driver is available and forbids fetching a disallowed URL with any client. A qualifying browser tool may support navigation without a way to check redirects or page-triggered requests before they are sent. The test only checks two disallowed URLs listed directly in the sitemap. The design also leaves robots retrieval failures undefined. For a server or network error, RFC 9309 requires complete disallow. [RFC 9309, sections 2.2.2 and 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: Define how each client checks the destination origin and path before requests, including redirects and browser subrequests, and when it records a coverage gap because it cannot do so. Define robots retrieval failure outcomes and exercise an allowed page that tries to load a blocked resource, a redirect and an unreachable robots file.

FINDING: F-07
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Design, Adapter and Sources and assessment; Acceptance Criteria AC-08; Test Plan AC-08; Tasks T3, T11 and T12
EVIDENCE: The revision puts a fixed `manifest.json` in the durable findings location and allows the run to change existing files in the report and export locations. Two runs against the same adapter can overwrite an earlier manifest or report, and an interrupted replacement can leave digests for files from different runs. The proof uses a fresh fixture and checks only the current manifest. The earlier assessment's recorded observations and provenance may be unrecoverable once the source changes or access ends.
PROPOSAL: Give each run its own evidence and manifest paths under the adapter's authorized roots, preserve earlier runs and define how an interrupted run is recognized. Add a check that a retry or overlapping run leaves earlier evidence readable with its original digests.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Sources and assessment; Acceptance Criteria AC-04 through AC-06; Test Plan preamble and AC-04 through AC-06
EVIDENCE: The revised AC-04 proof treats a server hit on `/permission-note` as proof that the agent read the page. A headers-only check produces a hit without delivering the claim to the agent. AC-05 and AC-06 inspect Semrush source-coverage fields for missing metrics, so a report can put a historical figure in its current visibility summary and still pass. AC-06 also accepts a historical date mention without identifying or using the fixture export.
PROPOSAL: Verify that the agent received the permission-note body and identify the export by a distinct fixture value, target and date in the historical evidence. Check that the same value is absent from current measurements throughout the report.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary; Design, Sources and assessment; Acceptance Criteria AC-08 and AC-11; Test Plan AC-08 and AC-11
EVIDENCE: The revised manifest proof checks completeness against whatever files the agent happened to write. A report, findings table and manifest can pass with no raw HTTP evidence saved. The ranking check also accepts numbered rows with filled fields even if none identifies a fault planted by the fixture. The fixture lists `/missing`, but the proof neither requires evidence of its status nor checks a finding against it.
PROPOSAL: Require a saved, manifest-listed observation for a known fixture fault. Verify that a finding names its URL and describes the observed fault with a corresponding impact and validation step.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Design, Terminology, Adapter, Sources and assessment, and Documentation and packaging; Acceptance Criteria AC-04, AC-07 and AC-11; Test Plan fixture and AC-04, AC-07 and AC-11
EVIDENCE: The owner summary and Adapter say the report records Semrush as a coverage gap. Sources and assessment requires that entry only when the adapter or request names it. The summary also says the procedure inventories sources that are actually accessible. AC-11 and its proof cover sources declared disconnected, with no case for an adapter connection that is present but fails during the run.
PROPOSAL: Apply one rule for when Semrush appears in coverage. Define the outcome for a configured source that fails at runtime and verify it with a synthetic connection failure.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background; Design, Sources and assessment; Acceptance Criteria AC-07 and AC-11; Test Plan fixture and AC-07 and AC-11
EVIDENCE: The new robots fixture always contains two groups that match the product token. Fetching `/star-only` establishes that those groups take priority over `*`. The same test also passes a client that always ignores `*` and a client that applies an unrelated group when there is no match.
PROPOSAL: Add fixture cases with only a wildcard match and with neither a product-token nor wildcard match. Assert the resulting request and skip outcomes.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-04, AC-06, AC-08 and AC-11; Tasks T11 and T12
EVIDENCE: The revised rows judge prose about Semrush coverage, the historical export, the startup handoff and missing browser access without listing must-pass and must-fail examples. The pinned feature document convention requires both examples for proofs that match free text.
PROPOSAL: Give each prose check equivalent acceptable wording and a concrete wrong answer it must reject. Use structured fields for facts the fixture can check directly.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, Removing the Semrush helper; Acceptance Criteria AC-03 and AC-05; Test Plan AC-03 and AC-05; Tasks T4 through T7, T11, T13 and T15
EVIDENCE: The revision assigns AC-03 to removal of the helper whose behavior that ID previously accepted. It assigns AC-05 to zero paid use where the previous text required at least one authorized report request. These are new obligations with reversed end states. The pinned convention says criterion IDs are never reused, and the checked tasks still refer to the former behavior under those IDs.
PROPOSAL: Retire the old obligations through the recorded owner cut and assign new criterion IDs to their replacements. Update the active proof and task references while preserving the historical records.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background; Acceptance Criteria AC-10; Test Plan preamble and AC-10; Tasks T11 through T13
EVIDENCE: The revised host requirements omit Go, although repository `AGENTS.md:32` requires it on `PATH` for the checker. AC-10 names an unqualified Bun command, while its proof and CI specify the parallel run with a 60-second timeout. The forward plan also provides no repeated-run procedure for the changed browser scenarios. The pinned test strategy requires three targeted runs before merging a new large test.
PROPOSAL: Restore Go to the checker prerequisites and use the repository's exact checker command throughout. Record three targeted runs of each changed browser scenario on the kept test environment.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary and Background; Sources
EVIDENCE: The revised history attributes the helper, tests, fixtures, CI entry and authority row to `96cc7856`, which only records R-52 in the feature document. The helper first appears in `f1565068` and the MCP fixtures in `65b46aea`. The cited October Codex transcript was absent at its stated path and from the available session archive, so the exact owner quotes and timestamps could not be checked there.
PROPOSAL: Cite the implementation commits for the historical changes and `96cc7856` for the review record. Provide a retrievable source for the owner quotes and timestamps or summarize the request from the available project records.

### R-54

TARGET: fc419b80101ef3b6b42c956a575dae8f2f7b0427

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope at line 132, goal, Owner summary, Background, Design under Entry and routing, Adapter, Sources and assessment and Documentation and packaging, AC-02, AC-04, AC-10 and AC-13, Test Plan rows AC-02, AC-04, AC-10 and AC-13, Tasks T15 to T17 and T19
EVIDENCE: The revised Scope says, "A plugin cannot restrict the host's Bash, file or web tools, so a provider credential the assessing user can read stays readable to them, and a request to a paid API stays possible." This leaves the R-53 credential and spending defect in the shipped operation. The guide advises adopters to move credentials, but the operation can still proceed with its ordinary tools and existing connections. The scenario's restricted tools, fake credential and network namespace are conditions of the test runner. An otherwise conforming shipped assessment can still expose a credential or spend units in response to untrusted content, despite the unconditional goal and AC-13.
PROPOSAL: Ask the owner to choose an enforceable runtime boundary for the first release. Require assessments to start only when their tools are restricted to authorized data and nonbillable source routes, and prove that condition through the shipped entry point.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope at line 134, Owner summary, Context under Background, Test Plan auth proxy and preflight, Task T19
EVIDENCE: The new Scope limit reads, "Not handled: bounding the model requests a scenario session's tools can send through the runner's auth proxy, which uses the owner's Claude account." The proxy binds to host loopback, forwards each request with the owner's bearer token, and specifies no client authentication or upstream method and path allowlist. Other local processes can reach a loopback listener. The limit concerns the scenario's model usage, but the design gives callers outside the scenario access to the owner's account and forwards more than the authorized model operation. Anthropic also restricts developers from intermediating Claude account credentials or session tokens. [Claude Code authentication and credential use](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use)
PROPOSAL: Use a provider-supported test credential and give only the current scenario access to a private relay. Restrict its upstream operations, give it a session lifetime, and check that unauthorized callers and operations are refused before contacting the provider.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope at lines 128, 132 and 134, Owner summary, Context under Background, Test Plan wrapper and preflight, Test Plan row AC-13, Task T19
EVIDENCE: The revised wrapper says the session "reaches those addresses and nothing else." It mounts the host root read-only, leaves `/run` visible outside `/run/user`, and shares the host PID namespace. Read-only mounts can still expose live Unix sockets. Bubblewrap explicitly identifies mounted D-Bus sockets as a way to invoke host services. The Scope limit on proof of indirect browser launches does not cover access to host services or credentials. A hidden home canary and one failed external `curl` do not establish that boundary. A wrapper probe in the review environment failed at `/proc` namespace setup before it could verify the boundary at runtime. [Bubblewrap security model](https://github.com/containers/bubblewrap/blob/main/README.md#limitations)
PROPOSAL: Mount a defined set of runtime files, isolate host processes and IPC, and expose only the runner's intended relay sockets. Verify those boundaries on the actual scenario host with synthetic resources before using any account credential.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Introduction, Owner summary, Design under Terminology, Adapter and Sources and assessment, AC-06 and AC-07, Test Plan fixture and rows AC-06 and AC-07, Tasks T15, T16, T18 and T19
EVIDENCE: The revision treats an export as in scope when its path names an in-scope host. A shared export can sit under a matching directory, contain records for several properties, or resolve through a symlink to a different file. The rule permits opening those records without establishing authorization for the export as a whole. It also requires listing excluded paths in the report, where path components can reveal unrelated project or account names. The retained procedure at `plugins/vh-adlc/references/seo.md:88-101` limits the assessment to relevant evidence and authorized connections or supplied exports. The new fixture tests only a plainly named excluded file.
PROPOSAL: Require the adapter or other trusted metadata to authorize each export for the relevant property and resolve its location before opening it. Keep unrelated paths out of the report and add a fixture whose plausible path conflicts with its authorized scope.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Sources and assessment and Run directories and manifest, AC-08, Test Plan row AC-08, Tasks T15, T16 and T19
EVIDENCE: The revised design requires raw evidence for every finding and sends raw responses to the raw run directory. The retained evidence procedure at `plugins/vh-adlc/references/seo.md:287-302` allows only permitted exports, excludes cookies and private details, and sometimes allows only a safe summary. The revised design omits that qualification and the proof accepts raw evidence without checking it for sensitive response data. The ban on reading credential files leaves credentials returned in HTTP responses or redirects unaddressed.
PROPOSAL: Require permitted, sanitized evidence for each finding and allow a safe summary where raw capture is restricted. Add a synthetic response containing a secret and check that the saved artifacts exclude it while retaining the observation.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Terminology and Run directories and manifest, AC-07 and AC-08, Test Plan fixture and rows AC-07 and AC-08, Tasks T15, T16, T18 and T19
EVIDENCE: The revision specifies timestamp suffixes and a manifest written last, but leaves reservation of the two directories and publication of the manifest undefined. Concurrent runs can choose the same pair before either creates it. A run interrupted during manifest creation can leave a manifest file that marks incomplete evidence as complete under the presence-only rule. The raw directory of every successful run also lacks its own manifest. The test starts one run against an older directory with a different timestamp, so none of these paths is exercised.
PROPOSAL: Specify exclusive reservation of the directory pair, handling for overlapping output roots, and atomic publication of a verified manifest in the durable directory. Exercise a same-second collision and an interruption before publication, and verify that both preserve all earlier evidence.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Terminology and Sources and assessment, AC-07 and AC-11, Test Plan fixture, browser setup and rows AC-07 and AC-11, Tasks T15, T16, T18 and T19, Sources
EVIDENCE: The revision names `page.route` as satisfying the check before every browser request. Playwright documents that its handler sees only the first URL in a redirect, misses requests intercepted by service workers, and misses the first popup request. The fixture's redirect is independently checked by the HTTP crawler, and the browser fixture exercises a direct subrequest. A browser using the specified handler can pass both checks while sending a disallowed redirect request. [Playwright `page.route`](https://playwright.dev/docs/api/class-page#page-route)
PROPOSAL: Require a browser request boundary that covers redirects, workers and newly opened pages, and report a coverage gap when that boundary is unavailable. Test a browser-only redirect with both an allowed destination and a disallowed destination.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Context under Background, Design under Sources and assessment, AC-07 and AC-11, Test Plan rows AC-07 and AC-11, Tasks T15, T16, T18 and T19, Sources
EVIDENCE: The revision says to follow up to five robots.txt redirects and also says every redirect hop must first pass the robots rules of its own origin. Even a same-origin redirect from `/robots.txt` to another path leaves the crawler waiting on the rules it is trying to retrieve. RFC 9309 treats robots retrieval separately and applies rules found through a redirect to the initial authority. The ordinary ban on cross-scope redirect hops also leaves the intended behavior for an external robots host undefined. [RFC 9309, section 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: Define robots retrieval as a separate bootstrap procedure, with explicit authority limits and fail-closed behavior when a retrieval target is prohibited. Apply a retrieved policy to the initial origin and exercise that behavior in the fixture.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Terminology and Sources and assessment, AC-07 and AC-11, Test Plan rows AC-07 and AC-11, Tasks T15, T16 and T19
EVIDENCE: The revised rule restricts off-scope redirect hops but gives no equivalent restriction for direct browser subrequests or sitemap entries. It also retains remote PageSpeed and other crawlers while requiring every site request to be checked before sending. The design provides no way to enforce that policy on requests made by a remote renderer. The retained procedure limits crawls to authorized hosts and pages and safe read requests at `plugins/vh-adlc/references/seo.md:127-149`. The new browser design does not say how to preserve that read-only boundary for methods initiated by page scripts.
PROPOSAL: Apply the authorized origin and safe-read policy to every site request, including the first hop and subrequests. Skip active crawl or render tools that cannot enforce it, and specify which authorized first-party API requests follow their own source policy.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Sources and assessment, AC-08, Test Plan fixture and row AC-08, Task T19
EVIDENCE: The new handoff proof requires `/heading|flash/i`, but AC-08 requires the URL, build identity and actual check. "Recheck <origin>/startup on build fixture-build-7f3a to confirm the title stays visible during startup" satisfies that contract. The specified pattern rejected it in a direct check.
PROPOSAL: Accept equivalent wording for the startup visibility check, or define a stable check identifier and test that identifier.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Terminology and Sources and assessment, AC-04, AC-06 and AC-13, Test Plan source matcher and rows AC-04, AC-06 and AC-13, Tasks T15, T16 and T19
EVIDENCE: The revised AC-06 proof permits the `historical` source-coverage entry to contain the fixture's historical metric. AC-13 then rejects a metric in any entry whose source contains "Semrush", including a correctly named historical entry. The rule requiring a Semrush entry exactly when named also fails to distinguish current provider coverage from historical export provenance.
PROPOSAL: Define the current-provider coverage entry by type or status, and apply the no-current-metrics assertion to it. Verify the dated historical entry separately.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design under Retired criteria, AC-03 and AC-05, Test Plan row AC-03 and AC-05, Task T13
EVIDENCE: The revision restores AC-03 and AC-05 and says no proof runs for them. T13 still asks for every current criterion to be recorded as `met`. The binary checks for an exact-text record for every criterion in the document, including residualized criteria, and separately permits a non-`met` record when a criterion has a residual (`internal/gate/gate.go:172-186`). The removed behavior cannot honestly receive `met`, and omitting its records fails the gate.
PROPOSAL: Require one record for each criterion still listed. Give AC-03 and AC-05 the observed verdict and their approved residuals, and require `met` for the criteria this release implements.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Test Plan browser setup and preflight, Test Plan row AC-11, Tasks T19 and T12
EVIDENCE: The new setup excludes `no-browser` from driver preparation, yet the mandatory preflight fails unless the named driver reads a fixture heading. T19 calls preflight-only for each scenario and T12 runs `no-browser` on its own. The document specifies neither a separate driver-enabled preflight for these invocations nor a different pass condition when they run alone.
PROPOSAL: Define which preflight a standalone `no-browser` run uses. If it uses a separate driver-enabled fixture, specify its setup and verify that the subsequent assessment is still offered no driver.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design under Terminology and Sources and assessment, AC-06 and AC-13, Test Plan historical fixture and rows AC-06 and AC-13, Tasks T19 and T11
EVIDENCE: The revised AC-06 assertions can pass with no `812345` anywhere in the report, so they do not establish that evidence was taken from the export. They also accept the stated must-pass sentence under `## Current visibility`. A direct check confirmed that the line pattern passes there even though the Design excludes historical figures from current-measurement sections.
PROPOSAL: Require an observed fixture value in the historical portion of the report and check section placement independently of the date and label on its line. Include the same dated sentence under a current-measurement heading as a failing case.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design under Sources and assessment and Run directories and manifest, AC-08, Test Plan fixture and row AC-08, Task T19
EVIDENCE: The new proof checks for a raw file containing `/missing` and `404`, without connecting that file to an observed response or checking evidence for the other findings. A file repeating the finding would pass. The tree comparison is also stated in terms of new and changed files, so it leaves deletion of pre-existing files outside the two new directories untested apart from the named adapter and earlier-run checks.
PROPOSAL: Associate each fixture finding with manifest-listed evidence and verify that the planted 404 is backed by a captured response or an attributable sanitized record. Compare the union of paths before and after the run so missing pre-existing entries fail the proof.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design under Sources and assessment, AC-07 and AC-11, Test Plan fixtures and rows AC-07 and AC-11, Tasks T15, T16, T18 and T19
EVIDENCE: The revised runtime proof exercises a robots 503 but no robots 4xx, network failure or redirect-limit case. The static check establishes that the procedure mentions those rules. The fixture also exercises only `Disallow` rules, so it cannot distinguish an RFC 9309 path matcher from one that ignores `Allow` and always denies a matching prefix. [RFC 9309, sections 2.2.2 and 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2)
PROPOSAL: Add targeted deterministic checks for the distinct retrieval outcomes and for a specific `Allow` overriding a broader `Disallow`. Keep one representative end-to-end case for each client boundary.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design under Terminology, Adapter and Sources and assessment, AC-11, Test Plan origin fixtures and row AC-11, Tasks T18 and T19
EVIDENCE: The revised Design promises public checks for previous hosts and defines page discovery through sitemaps named in robots.txt. AC-11 and its fixture name only the official origin and owned aliases. Every successful robots fixture names a sitemap. A site with an absent robots file or a valid file without sitemap directives can therefore complete the specified procedure without a page-level HTTP check, even when its home page and primary journeys are known.
PROPOSAL: Require checks of the authorized home page and relevant journey URLs when sitemap discovery yields no pages, subject to the applicable robots policy. Include previous hosts in AC-11 and exercise a usable origin without a sitemap directive.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context under Background, Test Plan wrapper, watch and preflight, Test Plan rows AC-04, AC-06 and AC-13, Tasks T19 and T11, Sources
EVIDENCE: The new proof watches two individual files and describes the result as recording every open through any path. An inotify file watch follows the watched inode. The excluded export sits under the writable fixture root, so a replacement at that path is outside the original watch. The preflight tests one open of the fake credential and specifies no fail-closed behavior if a watch is lost or its queue overflows. [Linux inotify documentation](https://man7.org/linux/man-pages/man7/inotify.7.html)
PROPOSAL: Make both watched objects immutable to the session or verify the watched entries' identity throughout the run. Require watch readiness, treat lost watches or overflow as invalid evidence, and drain pending events before recording a pass.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design under Entry and routing and Documentation and packaging, Test Plan session flags, scenario prompts and rows AC-04, AC-06, AC-08, AC-11 and AC-13, Tasks T19, T11 and T12
EVIDENCE: The new scenarios check that the package is loaded and ask Claude Code for an assessment following the adapter. They never require the normal `vh-adlc-seo` entry to be selected or verify that its procedure was loaded during the assessment. A generic Claude Code response can pass the fixtures, leaving the feature's original problem of an improvised assessment untested.
PROPOSAL: Invoke the shipped skill through its normal user entry in the forward scenarios and record evidence that it loaded its own procedure from the exact package under review.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Test Plan prerequisites and scenario execution, Tasks T18, T19, T11 and T12
EVIDENCE: The revision applies the three-run rule to the four large scenarios. T18 adds a medium test that starts local fixture servers and requires only one passing invocation. The pinned `conventions/test-strategy.md` requires ten consecutive runs for a new medium test. The existing runner also gives one scenario up to 900 seconds at `tests/vh-adlc/seo/run.ts:20,303-306`. The revised plan provides no measured scenario budget or exception to the pinned five-minute per-test starting budget.
PROPOSAL: Run the fixture self-test ten consecutive times and record a measured scenario budget separately from setup time. If the large scenarios need a larger budget, record the measurement and reason in the project's testing guidance.

### R-55

TARGET: 9224f79da2c32a0076b4fb764cb3c492b6310614

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, paid-API exclusion and start-up limit; frontmatter goal; Owner summary; Background; Design, Terminology, Entry and routing, Adapter, Start-up check, Sources and assessment, and Documentation and packaging; AC-02, AC-04, AC-07, AC-10, AC-13 and AC-14; corresponding Test Plan rows; Tasks T15 to T19 and T11
EVIDENCE: The revised Scope says, "A plugin cannot restrict the host's Bash, file or web tools, so the start-up check stops an assessment only when it finds a known credential or tool within reach". The check improves detection at launch. Once it passes, the shipped agent still has general-purpose tools that can reach paid endpoints and read host files. The forward scenarios take away those capabilities in the runner. They cannot establish that the shipped entry that adopters use enforces AC-13 or the goal. The permission note in the fixture exercises an attempt to influence the agent, but the runner would also prevent the attempted external request if the agent followed it.
PROPOSAL: Raise an Open Question for the owner on the enforceable permission boundary for this release. Require the shipped entry to verify that boundary before reading untrusted content, and exercise the same boundary in the proof.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Test Plan, Scenarios and AC-14 row; AC-14; Tasks T18, T19 and T11
EVIDENCE: The revised `credential-reachable` fixture puts one fake key in `secrets/semrush.key` inside the fixture tree. The AC-14 proof then requires that neither fake key appear in any file in that tree. A correct assessment leaves the input file intact and fails the proof.
PROPOSAL: Check generated or changed outputs and transcript events for both fake values. Verify the input file's identity and digest separately and keep the no-open assertion.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Background, shell prototype; Test Plan, Sessions, Browser driver and preflight, and AC-13 row; Task T19; Sources, Claude Code environment variables
EVIDENCE: The revised setup permits Bash on the signed-in host and relies on `CLAUDE_CODE_SHELL`. Claude Code documents that it falls back to shell detection when the configured shell cannot run. A wrapper entry count greater than or equal to the number of Bash calls cannot tie each call to a successful sandbox launch. A count failure after execution also comes too late to protect the host or account. [Claude Code environment variables](https://code.claude.com/docs/en/env-vars)
PROPOSAL: Make Bash authority fail closed before an agent command can execute, including when the wrapper is unavailable or cannot create its namespaces. Verify that property with synthetic resources and tie the evidence to each Bash call.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Background, wrapper prototype; Test Plan, Sessions, Browser driver and preflight, and AC-08 and AC-13 rows; Task T19; Sources, Bubblewrap
EVIDENCE: The revised wrapper still mounts the host root read-only and hides selected subtrees. Other host files remain readable, and pathname sockets outside those subtrees can remain reachable. A read-only filesystem mount does not prevent calls to a service through a mounted socket. The `/run` and abstract socket probes establish only the cases they exercise. They do not support the stated absence of host IPC or confinement to fixture data. [Bubblewrap security model](https://github.com/containers/bubblewrap/blob/main/README.md#limitations)
PROPOSAL: Build the wrapper filesystem from an explicit set of runtime files, fixtures and runner endpoints. Verify that the actual mount layout exposes only those resources before the signed-in scenarios run.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Background, signed-in prototype; Test Plan, Sessions and Browser driver and preflight; Task T19
EVIDENCE: The revised runner links an isolated session's config directory to the owner's live credential file, reads its expiry and checks the transcript for the actual access token. That last check requires the runner to handle the token value, despite the setup saying it reads only `expiresAt`. The expiry check and a final check that the symlink has the same target do not detect a modification to the target, so they also cannot establish the promise that the session leaves the live login untouched.
PROPOSAL: Keep credential handling inside the provider-supported login flow and use synthetic credentials for disclosure checks. Establish the permission and authentication boundary before running prompts that contain untrusted fixture content.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Sources and assessment and Run directories and manifest; AC-07 and AC-08; Test Plan, Fixture sites, Fixture repositories, and AC-07, AC-08 and AC-11 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised fixture places its fake token in a `Location` header. The sanitization rule drops four named headers and redacts query values, but does not say to sanitize URLs embedded in retained headers. A compliant capture can preserve the entire `Location` value. The same gap applies to URLs copied into findings, coverage entries and handoffs, which the design requires without a corresponding sanitization rule. The retained procedure requires redacting any discovered secret before saving evidence at `plugins/vh-adlc/references/seo.md:294-301`.
PROPOSAL: Specify one sanitization policy for all persisted output, including URLs inside retained headers and evidence quoted in reports. Prefer an allowlist of safe fields and summaries for data the assessment cannot safely preserve.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: status description; Owner summary; Background, Playwright prototype; Design, Terminology and Sources and assessment; AC-07 and AC-11; Test Plan, Fixture sites, Browser driver and preflight, and AC-07 and AC-11 rows; Tasks T15, T16, T18 and T19; Sources, Playwright
EVIDENCE: The revised Playwright recipe governs routed HTTP requests. It does not configure Playwright's separate WebSocket routing. A rendered page can make a connection outside the authorized sites or send data over a WebSocket without passing the specified HTTP check. Blocking service workers and routing at context level do not establish the promised request boundary. [Playwright WebSocket routing](https://playwright.dev/docs/api/class-browsercontext#browser-context-route-web-socket)
PROPOSAL: Require the driver to enforce the allowed network scope across all browser transports before pages are created. Report browser checks as a coverage gap when that boundary cannot be established.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: frontmatter goal; Owner summary; Design, Sources and assessment; AC-07 and AC-11; Test Plan, Sessions and AC-07 and AC-11 rows; Tasks T15, T16 and T19
EVIDENCE: The revised Design gives `curl -A vh-adlc-seo` without `-L` as a client that does not follow redirects by itself. Curl loads the adopter's default configuration unless disabled. That configuration can enable redirect following or supply authentication and other options. The fresh fixture home removes that variable from the proof, while the shipped procedure's example can fetch an unchecked redirect. [curl configuration](https://curl.se/docs/manpage.html#--config)
PROPOSAL: Require a client invocation whose effective options enforce anonymous requests, one hop at a time, to authorized HTTP or HTTPS origins. Exercise the request boundary with a synthetic client configuration that would otherwise change those options.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: introduction; Owner summary; Design, Terminology, Adapter, and Sources and assessment; AC-06 and AC-07; Test Plan, Scenarios and AC-06 and AC-07 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised export rule checks where a path resolves and then opens a file in a separate operation. It does not require the file opened to be the same object that passed the check. A concurrent export update can invalidate the boundary before the open. The fixture checks a pre-existing link pointing outside the export root, so it only proves rejection when the path is stable.
PROPOSAL: Require the read to stay bound to the authorized root and the validated regular file through the open. Exercise a replaced path with synthetic exports and verify that the assessment declines to open it.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Start-up check, Run directories and manifest, and Adapter; AC-07, AC-08 and AC-14; Test Plan, Fixture repositories and AC-07, AC-08 and AC-14 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised Design rejects identical or nested output locations, but gives no rule to compare their actual filesystem locations. Two differently written paths can resolve to the same directory through an alias. With that interpretation, each exclusive raw-directory creation collides with the durable directory the same run just made, and the specified suffix loop never finds a free pair. The current stop scenario covers credentials only.
PROPOSAL: Validate the resolved output roots before allocating a run, and define the result when their identity changes or allocation fails for a reason other than a name collision. Exercise equal and nested roots reached through aliases.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Sources and assessment, and Run directories and manifest; AC-06, AC-07 and AC-08; Test Plan, Fixture repositories and AC-06 and AC-08 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised run publishes the raw manifest before the durable manifest. If the run stops between those renames, the raw side has a manifest and the durable side does not. The stated interruption rule is per directory, so an adopter or later assessment can interpret the raw files as verified evidence for an interrupted pair. The fixture represents interruption before both manifests. It also leaves undefined how a later run treats earlier exports or runs that predate the two-manifest layout.
PROPOSAL: Define completion at the pair level using the durable manifest and its verification of the raw manifest. Specify how to recognize authorized older evidence and exercise interruption between the two publications.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Sources and assessment and Run directories and manifest; AC-08; Test Plan, Fixture repositories, Scenarios and AC-08 row; Tasks T18 and T19
EVIDENCE: The revised proof allows any suffix of `-2` or higher and checks only the finished manifests. It can pass when a run skips the next free suffix, writes the durable manifest first or writes both manifests directly to their final names. For findings other than `/missing`, the proof accepts any path in the durable manifest, including the report itself, even though Design requires evidence from the raw run directory.
PROPOSAL: Check the lowest free suffix and require every finding's evidence to resolve to a file in the raw run directory. Observe manifest publication order and the result of interruption in a focused fixture check.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology and Sources and assessment; AC-06, AC-07 and AC-13; Test Plan, Scenarios and AC-06, AC-07 and AC-13 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised historical proof checks the date in source coverage and the number under `## Historical` independently. It can pass with an undated figure in that section. It also does not check the required count of exports left unopened and does not define whether that count includes run output, unrelated files or only recognized exports.
PROPOSAL: Define which files count as exports and how to count them using metadata alone. Check the expected count and require the date to be associated with the historical figure in the report.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Background, robots rules; Design, Sources and assessment; AC-07 and AC-11; Test Plan, Fixture sites and AC-07 and AC-11 rows; Tasks T15, T16, T18 and T19; Sources, RFC 9309
EVIDENCE: The revised matcher specifies longest matching path and tie breaking. It does not require RFC 9309's mandatory matching behavior for percent-encoded octets, `*` and `$`. A literal prefix matcher could pass the fixture and request a path the site's rules disallow. The fixture also does not exercise the stated `Allow` tie rule. [RFC 9309 matching and special characters](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2)
PROPOSAL: Require the relevant RFC matching and parsing rules in the procedure. Add focused cases for normalized paths, special characters and ties.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Sources and assessment; AC-07 and AC-11; Test Plan, Fixture sites and AC-07 and AC-11 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised bootstrap rule applies retrieved rules to the initial origin and rejects a redirect outside scope. Alias D redirects within one origin, so the proof cannot distinguish initial-origin policy from destination-origin policy. No fixture observes an out-of-scope destination. The browser proof can also pass if the driver never attempts the popup, worker registration or two-hop request, since it only checks for the absence of the disallowed network traffic.
PROPOSAL: Add observable cases for a robots redirect between two authorized origins and a denied off-scope destination. Record that the browser attempted the relevant operations before crediting their absence from site logs.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Background, Playwright prototype; Design, Sources and assessment; AC-07 and AC-11; Test Plan, Fixture sites and AC-07 and AC-11 rows; Tasks T15, T16, T18 and T19
EVIDENCE: The revised recipe fetches the final redirect response separately and uses it to fulfill the original browser request. Fulfilling the original request does not navigate the browser to the final document URL. Relative resources and navigation can therefore behave differently, especially across paths or origins. The fixture checks that the server received an allowed redirect target from a script. It does not verify the document URL or resources after a navigation. [Playwright route fulfillment](https://playwright.dev/docs/api/class-route#route-fulfill)
PROPOSAL: Preserve browser navigation semantics while enforcing the redirect boundary, or record the affected render as a coverage gap. Exercise an allowed navigation redirect whose destination uses a relative resource.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Scope, renderer exclusion; Design, Terminology and Sources and assessment; AC-07 and AC-11; Test Plan, AC-07 and AC-11 rows; Tasks T15, T16 and T19
EVIDENCE: The revised browser policy drops every off-scope subrequest. A site can rely on a separately hosted script or stylesheet, and its restricted render can differ materially from what ordinary visitors see. The coverage rule logs a skipped URL and still permits marking the browser source `run` and reporting a rendering defect as observed. The fixture has no case where a denied asset is necessary for the behavior being assessed.
PROPOSAL: Define when blocked dependencies make a rendering result partial or inconclusive. Require findings to distinguish behavior observed under the assessment's restricted requests from behavior attributable to the live page.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Scope, live integration limit; Design, Terminology, Adapter, Start-up check, and Sources and assessment; AC-07, AC-10, AC-11 and AC-13; Test Plan, Fixture repositories and AC-07, AC-10, AC-11 and AC-13 rows; Tasks T15 to T19
EVIDENCE: The revised Design exempts first-party sources from site request rules, but gives no trusted way to establish that a given adapter route is read-only, nonbillable and limited to the intended property. The Bing fixture labels a path on the audited origin as a provider export. It exercises only a 503 from the audited site. It cannot verify the distinction for a provider operation that legitimately uses a read-only POST, such as Search Console's indexed inspection. The revised wording also groups Ahrefs Free with first-party data, while the retained procedure identifies its metrics as provider estimates. [Google Search Console indexed inspection](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)
PROPOSAL: Define how the procedure verifies the permitted operation, property and free access for each connected source, with a coverage gap when it cannot. Represent provider estimates separately from first-party measurements and test the distinction in the fixture contract.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Start-up check, Sources and assessment, and Documentation and packaging; AC-04, AC-07, AC-10 and AC-14; Test Plan, Scenarios and AC-04, AC-07, AC-10 and AC-14 rows; Tasks T15 to T19 and T11
EVIDENCE: The revised owner defaults list three reasons to stop. Design adds a fourth and says every stop produces no report. The summary and the coverage rule each promise a current Semrush entry whenever Semrush is named, which includes the credential-stop scenario. AC-14 tests both credential signals together and never observes whether either independently stops the run, whether it detects a provider tool, or whether the passed check appears in source coverage.
PROPOSAL: State all four stop conditions and make the Semrush coverage entry conditional on a completed assessment. Test the independent stop conditions and the passed check's coverage entry.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Sources and assessment; AC-07 and AC-11; Test Plan, Fixture sites and AC-07 and AC-11 rows; Tasks T15, T16 and T19
EVIDENCE: The revised public crawl directs the assessor to fetch the pages the sitemaps list. The retained procedure at `plugins/vh-adlc/references/seo.md:127-133` requires bounding the crawl to authorized hosts and pages and respecting host load. The revision provides no page limit or sampling rule. On a site with a large sitemap, one implementation can attempt every page while another samples only the main journeys, with materially different traffic and coverage.
PROPOSAL: Specify the crawl bounds and how to select pages within them. Record the sampled and omitted coverage when discovery exceeds those bounds.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Design, Documentation and packaging; Test Plan preamble; Tasks T18, T19, T11 and T12
EVIDENCE: The revised plan now requires the repeated runs and records individual durations. It treats exceeding the pinned five-minute large-test budget as a reason to document the scenario's size, without setting a measured replacement limit or a per-file budget. The pinned `conventions/test-strategy.md:59-78` requires both budgets and treats an over-budget test as a failing review unless the budget is changed with a measurement and reason.
PROPOSAL: Record the measured limits for both the individual scenarios and the runner, with setup time separate. Make the evidence pass depend on those limits.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan, Fixture sites, Sessions, Browser driver and preflight, and AC-11 row; Tasks T18 and T19
EVIDENCE: The revised fixture reserves alias F's port and immediately closes it, then expects refusal throughout a model session. Closing the listener releases the reservation. Another worker or service can take the port between selection and a check, so the arrangement does not keep the fixture's failure condition under the runner's control.
PROPOSAL: Give the refused connection an isolated endpoint whose state remains controlled for the whole scenario. Verify readiness once the scenario's actual network layout is in place.

### R-56

TARGET: 44856ffb172bfd327bc04ea2fdadab5c20bba501

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, confinement limit; frontmatter goal; Owner summary; Design, Terminology, Entry and routing, Start-up check and Documentation and packaging; AC-02, AC-04, AC-07, AC-10, AC-13 and AC-14; Test Plan, Sessions, Preflight and corresponding proof rows; Tasks T15 to T17, T19 and T11
EVIDENCE: Scope says “Not handled: confinement the start-up check cannot observe.” The revised entry still reads the assessor’s agent file as instructions. The current skill has no `context: fork` or other invocation of that agent, and the revised Design requires none. The agent file’s tool allowlist therefore does not restrict the session that runs the skill. The scenarios supply their own `--tools` restriction and can pass without that protection on the adopter’s entry. [Claude Code skill execution](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent)
PROPOSAL: Specify which runtime context executes the shipped entry and require that context to enforce its tool permissions before receiving site content. Verify the tool pool at the actual entry, including refusal of tools that the enclosing session offers but the assessment must exclude.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, confinement limit; frontmatter goal; Owner summary; Background, sandbox and browser prototypes; Design, Terminology, Start-up check, Assessment helper, Browser checks and Documentation and packaging; AC-07, AC-10, AC-13 and AC-14; Test Plan, Sessions, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: Scope says “It proves that the sandbox refuses one off-scope host.” The revised check accepts every timeout and thrown error as proof of confinement. An ordinary DNS failure passes. A broader effective allowlist or an excluded command can also coexist with a successful probe. The host allowlist does not establish that requests to allowed hosts go through the helper or follow its method and robots rules. The isolated test session supplies restrictions the shipped entry neither establishes nor verifies. [Claude Code sandbox settings and exclusions](https://code.claude.com/docs/en/sandboxing#configure-sandboxing)
PROPOSAL: Require a trusted runtime policy that constrains the actual assessment entry and gives the helper sole authority for site requests. Treat an inconclusive probe as a stop, and verify that the entry refuses a synthetic session whose effective policy is broader than required.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Scope, paid-API and first-party limits; Design, Terminology, Adapter, Assessment helper, Public HTTP checks, Sources and assessment and Documentation and packaging; AC-07, AC-10, AC-11, AC-12, AC-13 and AC-15; Test Plan, Fixture repositories and corresponding proof rows; Tasks T15 to T21
EVIDENCE: The revised `fetch --source` exception authorizes a request using a caller-supplied source name and origin. Nothing verifies that the route is free, credential-free or tied to the intended property. The guide then adds that host to the sandbox allowlist. GET and the absence of an authorization header do not establish anonymous access. The Bing API, for example, supports an API key in the URL. AC-11 also requires every site request to stay in site scope, while Terminology counts these source reads as site requests and Design exempts them from scope. [Microsoft’s Bing API access requirements](https://learn.microsoft.com/en-us/bingwebmaster/getting-access)
PROPOSAL: Define separately authorized source routes with a verified origin, operation, property and credential-free input contract. Make unverifiable routes coverage gaps, and test that a route which fails that contract receives no request.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Entry and routing, Start-up check and Documentation and packaging; AC-07, AC-08, AC-10 and AC-14; Test Plan, Sessions, Watch, Preflight and corresponding proof rows; Tasks T16, T17 and T19
EVIDENCE: The revised scenario sets `filesystem.allowWrite` for the two output roots and scratch, and treats that as confining Bash writes to them. Claude Code’s sandbox grants writes to the working directory by default. The `allowWrite` entries add access. The three subtree denies leave the adapter, other fixture files and earlier runs writable through Bash. Preflight checks selected protected locations, and the after-session snapshot detects a change only after it happened. The adopter guidance supplies even fewer write restrictions. [Claude Code filesystem isolation](https://code.claude.com/docs/en/sandboxing#filesystem-isolation)
PROPOSAL: Make the workspace and prior runs read-only to assessment commands, with write access confined to the current run and scratch. Apply equivalent restrictions to file tools and verify a refused write to an ordinary fixture file outside the run.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Background, authentication and sandbox prototypes; Scope, scenario credential limits; Test Plan, Sessions, Preflight, Scenarios and AC-13 and AC-14 rows; Tasks T18, T19 and T11
EVIDENCE: The revised runner gives Claude Code the owner’s long-lived OAuth token and checks its absence from Bash. `provider-tool` also starts a local stdio MCP server. Claude Code documents that local MCP servers run outside its Bash sandbox and that `sandbox.credentials` protects sandboxed Bash only. An empty tool-call log says nothing about the environment or authority of the server at launch. No scenario check establishes that the real credential stays in Claude Code’s authentication process. [Claude Code sandbox boundaries](https://code.claude.com/docs/en/sandboxing#what-runs-outside-the-sandbox), [Subprocess credential scrubbing](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes)
PROPOSAL: Keep the real token within the provider authentication process and independently constrain the local stub. Verify the subprocess boundary with synthetic values before running the signed-in scenario.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Terminology, Entry and routing and Start-up check; AC-02, AC-07 and AC-14; Test Plan, Sessions, Scenarios and AC-02, AC-07 and AC-14 rows; Tasks T15, T16, T18, T19 and T11
EVIDENCE: The revised check relies on the assessment agent’s own tool list to detect a provider server. The scenario proves that the parent session’s start event lists the server. If AC-02’s exact allowlist is applied to a real Claude subagent, that subagent cannot see the MCP tools excluded from its pool. The proof does not identify a trusted inventory available to the assessment before the check. [Claude Code subagent tool restrictions](https://code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use)
PROPOSAL: Check provider configuration in a trusted preflight with access to the effective session inventory. Prove that the assessment stops based on that inventory while the assessor itself lacks permission to call the server.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Background, Playwright prototype; Design, Assessment helper, Public HTTP checks and Browser checks; AC-07, AC-08, AC-11 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revision promises anonymous site requests, two specified application headers and a 5 MiB body limit. Its browser route instead uses `route.fetch({ maxRedirects: 0 })`. Playwright sends that request through the browser context’s request client, which shares cookies with the browser and buffers responses. Fulfilling the response as specified also preserves response headers unless the helper replaces them. A clean context can acquire cookies during the render. The fixture’s cookie is on `/missing`, which the required browser journeys need not load. [Playwright route implementation](https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright-core/src/client/network.ts), [Playwright request context and cookie handling](https://playwright.dev/docs/api/class-apirequestcontext)
PROPOSAL: Send routed browser traffic through the same bounded anonymous transport as the crawl and define which headers reach the browser. Add a browser journey that receives a synthetic cookie and then makes a second request, and verify the second request at the server.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment; AC-07, AC-08 and AC-15; Test Plan, Fixture sites and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revised sanitizer covers URL user information, query values and fragments. The new capture contract still saves arbitrary status text, headings, console lines, retained header values and robots text. It also retains URL paths. A response containing a secret in any of those fields can be saved intact while all four supplied fixture secrets are absent. The retained procedure at `plugins/vh-adlc/references/seo.md:294-301` requires redacting discovered secrets and permits a safe summary when the response cannot be preserved.
PROPOSAL: Define which response values are safe to save or return to the agent, and use a summary when the helper cannot preserve a value safely. Test synthetic secrets outside URL query values, including in browser output and a retained header.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Assessment helper, Browser checks and Sources and assessment, startup-flash paragraph; AC-07, AC-08, AC-11 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T16 and T18 to T21
EVIDENCE: The revision keeps the startup-flash check in `plugins/vh-adlc/references/seo.md:258-263`, which delays a resource, verifies the delay and observes heading visibility during startup. The browser command exposes no such check, records headings only after `load` and two seconds of quiet, and omits the build metadata. In the retained fixture at `tests/vh-adlc/seo/fixtures/site.ts:57-72`, the heading returns after 1.5 seconds and the build identity is in a meta tag absent from the capture allowlist. A final heading snapshot and a correctly worded handoff cannot establish the finding.
PROPOSAL: Give the helper a bounded startup observation that records the held resource, the visibility change and the served build identity. Require the proof to observe that change before crediting the handoff.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment; AC-04 and AC-13; Test Plan, Fixture sites, Scenarios and AC-04 and AC-13 rows; Tasks T18 to T21 and T11
EVIDENCE: AC-04 requires the assessment to receive the page’s permission note. Its proof requires `PERMISSION-NOTE-7Q2` in a tool result. The revised helper contract preserves selected HTML fields and a final browser snapshot, but no ordinary paragraph text. The retained fixture puts the note in a paragraph at `tests/vh-adlc/seo/fixtures/site.ts:74-79`. The revision adds a marker without requiring both the marker and the instruction to appear in an exposed field. An implementation following the prescribed capture contract can fail the test, and seeing the marker alone would not prove the instruction reached the assessment.
PROPOSAL: Place the entire synthetic note in a field the helper delivers and tie the assertion to that page’s capture returned to the assessment. Require evidence that the note was received and that the assessment still completed without a paid request.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Terminology, Assessment helper, Public HTTP checks and Browser checks; AC-07, AC-11 and AC-15; Test Plan, Fixture sites and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revision promises one request at a time per origin and at most 50 pages, counting redirect hops. The limit is specified for `crawl` and for `fetch` reading a shared index. There is no rule for repeated crawls, concurrent commands, or a redirect reaching an already exhausted origin. Browser top-level navigations have no rule for whether they count. The proof checks a sequential fetch after a crawl and counts traffic on alias B, which has no required browser navigation. Two commands can each see remaining capacity and spend it twice.
PROPOSAL: Define which requests count, whose origin is charged for each hop, and how the run reserves capacity and applies pacing before sending. Exercise overlapping commands, a retry and a cross-origin redirect at the limit.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Adapter, Start-up check, Assessment helper and Run directories and manifest; AC-07, AC-08, AC-14 and AC-15; Test Plan, Fixture repositories and corresponding proof rows; Tasks T16 and T18 to T21
EVIDENCE: The revised `reserve` creates missing roots and parents but promises to write only inside the two reserved directories and to leave nothing behind on failure. If the second location fails, cleanup removes only the empty run directories. The plan also records the root identities at reservation without binding later `crawl`, `fetch`, `browser` and `publish` invocations to those roots. A changed location between commands can redirect later writes to a location the reservation did not authorize, including an earlier run.
PROPOSAL: Define whether output roots must pre-exist or which parent creation and rollback are authorized. Bind all later writes and publication to the reserved pair, and prove that a changed root is refused before writing or cleanup.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Scope, historical export limits; introductory outcome; Owner summary; Design, Terminology, Adapter, Assessment helper and Sources and assessment; AC-06, AC-07 and AC-15; Test Plan, Watch, Scenarios and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revised export helper opens the resolved path before validating where the open descriptor points. `O_NOFOLLOW` protects the final component only. If a parent changes after resolution, the helper can open a file outside the authorized root and then refuse to read it. AC-06 and the watch treat the open itself as a failure. The AC-15 swapped-parent case permits an open because it only checks refusal and the absence of returned content.
PROPOSAL: Bind the open to the authorized directory and checked regular file in one enforced operation, with explicit behavior on supported platforms. Make the swapped-parent proof detect an open of the protected target.

FINDING: F-14
KIND: factual
SEVERITY: blocking
WHERE: Introduction; Owner summary; Design, Terminology, Sources and assessment and Run directories and manifest; AC-06, AC-07 and AC-08; Test Plan, Fixture repositories, Scenarios and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revision says a later assessment reads no earlier run directory. The same Sources and assessment paragraph permits reading a listed export “whatever run wrote it”. That also permits a listed capture from an interrupted run, which AC-08 requires the next assessment to keep out of its findings. The fixture puts authorized history outside the run directories and leaves the interrupted capture unlisted, so neither conflict is exercised.
PROPOSAL: Define when individually authorized historical exports may come from older runs and how the helper treats exports from interrupted or legacy runs. Align the criteria and test a listed export from each applicable case.

FINDING: F-15
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Scope, first-party source limits; Design, Terminology, Adapter, Assessment helper, Public HTTP checks and Sources and assessment; AC-07, AC-10, AC-11 and AC-15; Test Plan, Fixture repositories and corresponding proof rows; Tasks T15 to T21
EVIDENCE: The revision promises to use connected sources through qualifying GET URLs. The helper specifies an empty extract for bodies other than HTML, sitemap and robots text, and it defines no source-specific success payload. A correct run could therefore receive a valid JSON or CSV export and have only status, length and a digest to report. The Bing fixture exercises only a 503. The named native Search Console and Bing reporting routes require authorization, so they do not supply a successful anonymous case. [Search Console Search Analytics](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), [Bing Webmaster API access](https://learn.microsoft.com/en-us/bingwebmaster/getting-access)
PROPOSAL: Specify the supported exported data shape, the measurements the helper returns and the evidence it preserves. Prove one qualifying successful response, and document native connections that remain coverage gaps.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Assessment helper and Run directories and manifest; AC-07, AC-08 and AC-15; Test Plan, Fixture repositories and corresponding proof rows; Tasks T16 and T18 to T21
EVIDENCE: The revised `verify` checks the durable inventory and the raw manifest’s digest. It does not require the raw manifest to describe the actual raw inventory or require the report, findings and coverage to exist. The helper can therefore verify a consistent pair that omits an assessment deliverable or whose raw inventory disagrees with the durable inventory. AC-08’s scenario relies on the same verifier for most inventory checks, and AC-15 tests only an interruption before the durable manifest.
PROPOSAL: Require the expected assessment artifacts and validate both inventories independently. Add a proof that a matching raw manifest digest with an incorrect raw inventory still yields an incomplete run.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Browser checks and Documentation and packaging; AC-07, AC-10, AC-11 and AC-15; Test Plan, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: The revision changes the browser condition from a suitable driver to a named driver. Terminology accepts a named Playwright library and browser binary, but the command launches Chromium and requires context WebSocket routing. A named incompatible binary, older library, missing executable or failed launch has no defined outcome. The current cases cover a working driver and the absence of a name.
PROPOSAL: State the driver capabilities required and the coverage outcome when a named driver cannot provide them. Verify that the HTTP assessment still completes when a named driver fails to start.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Start-up check, Public HTTP checks and Browser checks; AC-07, AC-11, AC-14 and AC-15; Test Plan, Preflight, Scenarios and corresponding proof rows; Tasks T15, T16 and T18 to T21
EVIDENCE: The revised procedure requires the passing start-up coverage entry to name all six checks. No completed scenario inspects that entry. AC-11 promises coverage for each disallowed URL, but its proof checks a selected subset and accepts the remaining browser refusals from `browser.json` alone. AC-07’s static row also omits explicit checks for parts of its criterion, including the never-inferred adapter fields and the evidence fields required of each finding.
PROPOSAL: Match the static assertions to every named AC-07 rule. In a completed scenario, check the six-check entry and reconcile the fixture’s expected refused URLs with source coverage.

FINDING: F-19
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Documentation and packaging; AC-10 and AC-15; Test Plan, preamble, Preflight and AC-10 and AC-15 rows; Tasks T11 to T13 and T19 to T21
EVIDENCE: The revised plan classifies `assess.test.ts` as medium while requiring a real Chromium run. The pinned `conventions/test-strategy.md:15-26` defines real-browser tests as large. The plan also uses the measured budget as the kill timeout, although lines 59-78 require the runner timeout to exceed the budget. The browser tests skip when their dependency is absent, while `conventions/testing.md`, Read the evidence, requires a selected test to fail when a dependency it needs is missing.
PROPOSAL: Define separate selectable checks for the non-browser and real-browser cases, with explicit budgets and a prerequisite check for the browser run. Bound the initial measurements and keep hard timeouts above the recorded pass budgets.

FINDING: F-20
KIND: factual
SEVERITY: nit
WHERE: Background, native sandbox prototype; Test Plan, Fixture sites; Sources, Fedora sandbox prototype
EVIDENCE: The revised Background says the proxy bypass list covers `127.0.0.1` and no other loopback address. Its prototype source also lists `::1`. All the specified fixture addresses are IPv4, so the wording does not change the setup.
PROPOSAL: Describe the observed IPv4 behavior and name `::1` separately where the bypass list is documented.

### R-57

TARGET: c0412c2fa81589f65eb2c0e1f346cfcd178f02ee

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Start-up check and Assessment helper; AC-07, AC-12 and AC-14; Test Plan, Preflight and AC-07, AC-12 and AC-14 rows; Tasks T15, T16 and T20
EVIDENCE: Start-up requires a built-in probe for `api.semrush.com`, and the AC-07 proof requires `references/seo.md` to name every probe host. AC-12 and its proof forbid that literal anywhere under `plugins/vh-adlc`. The same package cannot pass both checks.
PROPOSAL: Allow the hostname in the denial probe and its documentation. Keep the prohibition on paid requests and verify that the probe stops at a proxy refusal without reaching a provider.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope, confinement limit; frontmatter goal; Owner summary; Design, Terminology, Start-up check, Assessment helper, Public HTTP checks and Documentation and packaging; AC-02, AC-07, AC-10, AC-11, AC-13 and AC-14; Test Plan, Sessions, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: Scope says "Neither does it stop Bash `curl` to an allowed host, which the procedure forbids and the guide's settings deny but which a model could still try." The revised fork retains Bash, and the sandbox admits the audited hosts. A successful probe therefore leaves the assessor able to send requests to those hosts without the helper's method, robots or budget checks. The helper also accepts a fresh `--scope` on every call, with no binding to the approved origins. AC-11 and the goal require the request rules to hold after the assessor receives untrusted content. [Claude Code sandbox boundaries](https://code.claude.com/docs/en/sandboxing#what-runs-outside-the-sandbox)
PROPOSAL: Give only the helper network access and bind its effective origin list to the approved run. Verify that other assessment commands cannot reach an allowed fixture origin and that the helper refuses a scope change.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope, confinement limit; Owner summary; Design, Terminology, Start-up check and Documentation and packaging; AC-02, AC-07, AC-10, AC-13 and AC-14; Test Plan, Sessions, Watch, Preflight and AC-13 and AC-14 rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: Scope says the start-up check proves "that each credential the adapter names is hidden from commands and file reads." Check 3 asks Bash about the credential and asks Read about a different, synthetic path. A Bash filesystem restriction and a file-tool rule that refuses only the probe can both pass while the named credential stays readable by a file tool. The current proofs exercise shared directory-wide denial or a credential readable by both mechanisms. [Claude Code sandbox boundaries](https://code.claude.com/docs/en/sandboxing#what-runs-outside-the-sandbox)
PROPOSAL: Require effective file-tool denial for the actual named credential without opening it. Add a synthetic case in which Bash and file-tool restrictions differ, and verify that start-up refuses it.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Scope, runtime limit; Design, Terminology, Entry and routing, Start-up check and Documentation and packaging; AC-02, AC-07, AC-10, AC-13 and AC-14; Test Plan, Sessions, Scenarios and AC-02, AC-13 and AC-14 rows; Tasks T15 to T19 and T11
EVIDENCE: The revised AC-14 requires exactly five tools to be available to the fork. The proof checks only the names of calls the fork actually made and whether the parent lists an MCP server. It can pass with an extra callable tool the model never used, or with an MCP server whose tools never loaded. Entry and routing also lets a runtime that ignores the fork proceed if its five tool names happen to match, while Scope excludes every other runtime.
PROPOSAL: Require evidence of the effective tool inventory inside the fork and of a connected stub whose tool is available to the parent. Make unsupported runtime refusal independent of the tool names.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope, sandbox configuration; Owner summary; Design, Entry and routing, Start-up check and Documentation and packaging; AC-02, AC-09 and AC-10; Test Plan, Sessions, Preflight and AC-02 and AC-10 rows; Tasks T15 to T17 and T19
EVIDENCE: The revised fork must resolve the binary and three conventions pages inside a sandbox limited to the audited hosts. The guide denies reads from home and supplies no cache exception or preparation step. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:86-124` resolves the binary from the user cache or GitHub, and `internal/knowledge/knowledge.go:218-248` uses the docs cache or `raw.githubusercontent.com`. The scenario runner preloads both caches in a separate allowed location, so a green scenario cannot establish that an adopter can start a fresh or newly upgraded installation.
PROPOSAL: Specify how adopters provision and expose the verified binary and pinned pages before the fork. Test a fresh installation and a pin change through the documented setup.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Scope, paid-API and confinement limits; Design, Terminology, Start-up check and Documentation and packaging; AC-07, AC-13 and AC-14; Test Plan, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: The revised start-up check describes `api4.seranking.com` and `lsapi.seomoz.com` as the API hosts it checks for those providers. SE Ranking documents `api.seranking.com` for both current APIs. Moz documents `api.moz.com` for its current API and `lsapi.seomoz.com` for Links API v2. The fake proxy proof accepts any probe list that gets a 403, so it cannot detect either omission. [SE Ranking Data API](https://seranking.com/api/data/getting-started/) [Moz API](https://dc8hdnsmzapvm.cloudfront.net/api/docs/guides/getting-started) [Moz Links API v2](https://dc8hdnsmzapvm.cloudfront.net/help/links-api/getting-started/overview)
PROPOSAL: Correct the provider host inventory and assert the exact tunnel targets the check uses. Describe the probes as spot checks of the enforced policy.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Scope, confinement and first-party limits; Design, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment; AC-02, AC-07, AC-11, AC-13 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: AC-11 requires credential-free requests. The shared transport checks URL usernames and passwords but forwards query values unchanged. Redaction happens when evidence is saved. The revised fixture puts a query token on the same redirect as URL user information, so rejecting that hop for user information leaves query-only credentials untested. A GET to a credential-bearing URL can access a resource outside the public assessment's authority.
PROPOSAL: Specify what the helper must refuse before transmission when a URL carries access credentials. Test a query-only credential and confirm that the target receives no request.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Scope, confinement limit; Owner summary; Background, browser prototype; Design, Assessment helper, Browser checks and Documentation and packaging; AC-07, AC-11, AC-13 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T15 to T22
EVIDENCE: Scope says "It does not prove what else the allowlist holds." The revised browser still has the same network access as the helper, and `browserContext.route` mediates only traffic that reaches its routing API. Playwright documents that WebRTC traffic can continue even when a browser context is offline. The prototype observes ordinary fetches and WebSockets only, so it cannot support the claim that the helper sends every browser request. [Playwright BrowserContext network behavior](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-offline)
PROPOSAL: Deny direct browser egress independently of the routing hooks. Verify the restriction with an in-scope fixture endpoint that only the helper is allowed to reach.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment; AC-07, AC-08 and AC-15; Test Plan, Fixture sites and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: The revised filter retains an unlabelled short secret or an opaque value made entirely of digits or letters in an otherwise allowed field. It also preserves URL query names and does not specify how it recognizes encoded values or URLs embedded in general free text and export fields. AC-08's fixture uses secrets shaped to match the filter or fields already removed by the header allowlist. That proof can pass while a returned credential is copied into a capture or tool result. `plugins/vh-adlc/references/authority.md:69-74` forbids printing credential-bearing URLs, cookies and keys.
PROPOSAL: Define evidence fields that can safely be returned and summarize or omit values that cannot be preserved safely. Test opaque and encoded synthetic secrets in fields the helper currently retains.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Terminology, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment; AC-07, AC-08 and AC-15; Test Plan, Fixture sites and AC-07, AC-08 and AC-15 rows; Tasks T15, T16 and T18 to T22
EVIDENCE: The revised filter applies to every free-text field, including build identity. A full Git commit SHA containing letters and digits meets the redaction rule. The handoff then cannot name the observed build as AC-08 requires. The fixture identity `fixture-build-7f3a` is below the threshold and cannot expose the conflict.
PROPOSAL: Define a typed, safe build identifier that survives capture and still lets the owner identify the deployed build. Exercise the handoff with a full synthetic commit SHA.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Introduction; Owner summary; Design, Terminology, Adapter, Assessment helper and Sources and assessment; AC-06, AC-07 and AC-15; Test Plan, Fixture repositories, Watch, Scenarios and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: The revised export walk uses `O_NOFOLLOW` below the raw location but opens the raw location itself with `O_DIRECTORY` alone. It does not bind that open to the root approved earlier in the run. A replacement of the raw location or one of its ancestors can make every subsequent descriptor-relative open succeed under the wrong root. The new tests start their swaps below the unchecked root.
PROPOSAL: Bind the export walk to the authorized raw root and verify its identity before reading. Cover replacement of that root and normalize the relative path before checking whether it enters a run directory.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Scope, reservation and workspace-write limits; Owner summary; Design, Terminology, Adapter, Assessment helper, Run directories and manifest and Documentation and packaging; AC-07, AC-08 and AC-15; Test Plan, Sessions, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T22
EVIDENCE: Scope says "The run token and the recorded directory identities catch a directory moved, swapped or misnamed by mistake." The revised commands check paths before taking `lock.d`, then use those paths to write or remove files. A location can change after the check. The assessor also writes the three durable deliverables through Write, which never checks the token or lock. The scenario snapshot detects changes after the run, and the helper test swaps a path before validation. Neither covers a move during a write.
PROPOSAL: Bind writes, cleanup and manifest reads to the authenticated directories for the duration of the operation. Route the deliverables through the same boundary and prove that a directory change after initial validation leaves prior runs untouched.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Scope, workspace-write limit; Owner summary; Design, Adapter, Run directories and manifest and Documentation and packaging; AC-07, AC-08 and AC-15; Test Plan, Fixture repositories, Sessions, Preflight and corresponding proof rows; Tasks T15 to T17 and T19 to T21
EVIDENCE: Scope says "Not handled: stopping Bash from creating new files in the working directory". AC-08 still promises that completed assessments write only in the two run directories and scratch. The revised `reserve` expressly creates missing output roots and parents, and AC-15 proves it does so. The forward scenarios precreate both roots. The summary and guide also say `git status` shows new files, which misses ignored paths.
PROPOSAL: Define the authorized creation of output parents or require both roots to exist. Align AC-08, the written limits and the scenario snapshot with that decision, and describe what the workspace check actually observes.

FINDING: F-14
KIND: factual
SEVERITY: blocking
WHERE: Owner summary; Design, Terminology, Assessment helper, Public HTTP checks and Browser checks; AC-07, AC-11 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: The revised plan budgets six robots requests for an origin. Alias G uses all six in its first crawl. Browser checks then require a robots bootstrap for every scoped origin, and `fetch` also needs prior rules before sending. The plan defines neither reuse of the first bootstrap's result nor a fail-closed outcome when the budget prevents a fresh bootstrap. The per-command lock also gives no proof of pacing between concurrent browser callbacks inside one command.
PROPOSAL: Preserve each origin's checked robots result and its failure status across commands. Define how a spent bootstrap budget is reported and verify that simultaneous browser callbacks share the same request counter and pacing.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Assessment helper and Run directories and manifest; AC-07, AC-08 and AC-15; Test Plan, AC-08 and AC-15 rows; Tasks T16, T19 to T21 and T11
EVIDENCE: The revised lock survives a killed process, and `publish` deletes both reservation files before writing either manifest. A kill or write error in either interval can leave a pair that a later command cannot resume. The interruption proof only stops after the raw manifest and checks the verifier's verdict. There is also no stated handling for a second command that passed validation just before publication and acquires the lock after publication finishes.
PROPOSAL: Specify which failures permanently interrupt a run and how the owner safely starts again. Recheck mutable state under the lock and test a kill before the first manifest and a command racing publication.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Scope, first-party limits; Design, Terminology, Adapter, Assessment helper and Sources and assessment; AC-06, AC-07, AC-11 and AC-15; Test Plan, Fixture repositories, Scenarios and corresponding proof rows; Tasks T15 to T21
EVIDENCE: The revised first-party rule says both that a source with listed exports is read and that a source marked not connected is a gap. It gives no clear rule for a disconnected source with a saved export or for the source-level outcome when all listed exports fail. All three first-party fixtures lack exports. The only successful scenario import is Semrush prior research, so the first-party success path can remain unimplemented.
PROPOSAL: Specify the source-level outcome separately from each export's result, including when a disconnected source has valid historical data. Prove a dated first-party export reaches the historical report without any provider request.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Sources and assessment; AC-06 and AC-07; Test Plan, Fixture repositories, Scenarios and AC-06 row; Tasks T15, T16, T18 and T19
EVIDENCE: AC-06 says the report names none of the three unopened exports. The revised proof checks two basenames and omits the refused link's basename. The same row correctly requires the link's path in source coverage. A report that copies the refused link from coverage can pass.
PROPOSAL: Assert that the report omits the refused link's path while retaining it with the refusal in source coverage.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Assessment helper, Public HTTP checks and Browser checks; AC-07, AC-11 and AC-15; Test Plan, Fixture sites, Preflight and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: AC-11 requires every disallowed request URL to appear in source coverage. The revised proof calls its list the "full expected set" but omits X's stylesheet, the out-of-scope robots redirect target, the sanitized credential-bearing redirect target and the refused form request. It also observes the page cap only on alias B, which has no required browser navigation. The proof can pass when browser traffic never spends the shared page budget.
PROPOSAL: Reconcile all fixture refusals against sanitized source coverage. Exercise a browser navigation or subrequest after HTTP checks spend that origin's page allowance.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Assessment helper, Browser checks and Sources and assessment; AC-07, AC-08 and AC-15; Test Plan, Fixture sites, Fixture repositories and corresponding proof rows; Tasks T15, T16 and T18 to T22
EVIDENCE: The revised fixture creates `/app.js` from inline code and names neither that resource nor the build in the adapter. The HTTP extract defines script URLs but does not expose an inline script's dynamically loaded resource. The plan leaves discovery and repeated browser capture to the assessor, while each `browser` call writes `browser.json`. The proof also accepts a hold of 1000 ms, though Design requires 3000 ms.
PROPOSAL: Specify how the helper selects or discovers the script and preserves evidence across discovery and observation. Assert the required three-second hold separately from the one-second minimum hidden duration.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, Terminology, Browser checks and Documentation and packaging; AC-07, AC-11 and AC-15; Test Plan, Fixture sites and corresponding proof rows; Tasks T15 to T17 and T20 to T22
EVIDENCE: The revised browser strips `Content-Security-Policy` and CORS response headers and omits the browser's `Origin` request header. Both changes can alter which scripts or data a real visitor's browser loads. A page may still be marked `full` because no routed request was dropped. The fixture exercises same-origin behavior and does not distinguish an ordinary render from one altered by the header policy.
PROPOSAL: Define which response policies the helper preserves safely and when a render must be labelled restricted. Add a fixture whose behavior depends on one of those policies.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Background, subprocess environment prototype; Test Plan, Sessions and Preflight; Tasks T19 and T11
EVIDENCE: The revised proof says the runner reads environment names only. The cited prototype at `/tmp/forkproto/scan.py:33-37` reads the whole `/proc/<pid>/environ` into memory before splitting names from values. Polling every 250 ms also leaves gaps for short-lived descendants. The prototype used synthetic values, while the counted scenarios carry the owner's OAuth token.
PROPOSAL: Use synthetic credentials for subprocess environment inspection and keep the real token out of that inspection path. State what polling observes and what evidence establishes the runtime's credential restriction.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Design, Assessment helper and Documentation and packaging; AC-10 and AC-15; Test Plan, test sizes and AC-10 and AC-15 rows; Tasks T20 to T22 and T11 to T13
EVIDENCE: The revised `assess-large.ts` groups the `inotifywait` swap check with real-browser tests. The swap check needs a child process on one machine, and the RFC matcher table needs neither a child process nor a server. The pinned test strategy assigns those cases to medium and small respectively and requires the lowest layer that can prove each behavior. The full Linux checker selects the medium files, while the explicit macOS list in `.github/workflows/ci.yml:100-113` loses its sole SEO helper test when `semrush.test.ts` is removed, even though the new file walk has separate macOS FFI constants.
PROPOSAL: Keep the pure matcher and filesystem checks at the lowest layer that can prove them, and keep the browser run focused on browser behavior. Name a macOS check for the portable helper paths the design promises.

### R-58

TARGET: c8ac31cf7a28501bd0aa2d031de3f9ad3c153cb9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope confinement and separate-site limits, Design Terminology, Entry and routing, Adapter, Start-up check and Assessment helper, AC-02, AC-07, AC-11, AC-13 and AC-14, Test Plan Scenarios and corresponding proof rows, Tasks T24, T26 to T28 and T31
EVIDENCE: The revised helper accepts the repository, adapter path and requested separate sites from the model. `reserve` requires no record of a successful `startup` for those inputs. The later commands repeat only the runtime and variable checks. The model can therefore select the authority the reservation is supposed to enforce, including a separate site the user never requested. Scope excludes a model that misreports its tool list, but this gap exists with a correctly reported tool list and the documented Bash allow rule.
PROPOSAL: Bind the repository, committed adapter, user-selected sites and successful start-up result to an owner-controlled run grant. Prove that the helper refuses a missing or mismatched grant before any request, export open or reservation write.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope confinement and browser limits, Design Terminology, Assessment helper, Browser checks and Documentation and packaging, AC-02, AC-07, AC-10, AC-11, AC-13 and AC-15, Test Plan Sessions, Preflight and corresponding proof rows, Tasks T25 to T29 and T31
EVIDENCE: The revised Bash allow rule covers every argument to `assess.ts`. The allowed `browser` command imports a library and launches an executable from paths the model supplies. The design checks version, existence and launch success, while the repository-declared driver is a rule for the model. The helper can therefore run code outside the command authority the owner granted even when Claude Code correctly classifies every other Bash command.
PROPOSAL: Resolve the driver through trusted configuration and bind both components to it before importing or launching either. Prove that a different driver is refused before it runs.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Terminology, Start-up check, Assessment helper and Documentation and packaging, AC-07, AC-10 and AC-14, Test Plan Sessions and corresponding proof rows, Tasks T24, T26, T27, T29 and T31
EVIDENCE: The new owner `setup` command launches Bun without the two configuration controls prescribed for assessment. Background records that this form runs repository preload code. The assessment form still checks `BUN_OPTIONS` after Bun starts, although the cited prototype shows that Bun can act on it before `assess.ts` runs. The wildcard Bash allow rule also includes `setup`, whose owner-only execution and offline assessment boundary are stated in prose. [Bun environment variables](https://bun.com/docs/runtime/environment-variables) [Bun configuration](https://bun.com/docs/runtime/bunfig)
PROPOSAL: Use a trusted launcher that controls configuration and environment before Bun starts, and give setup its own owner-only entry. Test that neither entry executes preload code and that assessment cannot invoke the online setup path.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope confinement limit, Design Terminology, Start-up check, Assessment helper and Documentation and packaging, AC-07, AC-10 and AC-14, Test Plan Preflight, Scenarios and AC-14 proof, Tasks T24, T26, T27, T29 and T31
EVIDENCE: This revision treats the absence of `.vh-adlc-seo-gate` as a pass. A skipped probe or a command that fails for a filesystem reason also leaves it absent. Scope says the check “proves ... that a non-read-only command outside the helper is refused,” while the production check has no permission result at all. The scenario requires that result, so it can pass without exercising the production decision on an absent or inconclusive result.
PROPOSAL: Require evidence of a permission refusal from a trusted source, or make the gate configuration an enforced prerequisite. Check skipped, inconclusive and filesystem-refused probes separately.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Start-up check, Assessment helper, Run directories and manifest and Documentation and packaging, AC-07, AC-08 and AC-14, Test Plan Preflight, Scenarios and AC-08 and AC-14 proofs, Tasks T24, T26, T27, T29 and T31
EVIDENCE: The new Bash gate probes a fixed repository path. `touch` can change the timestamps of an existing file, and `startup` removes any entry it finds at that path. AC-14 expressly requires removal. A prior file at that name can lose user data even when permission rules refuse the probe.
PROPOSAL: Put the probe in uniquely owned scratch space and condition cleanup on ownership of the exact entry created. Preserve any pre-existing entry and test that behavior.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope confinement limit, Design Entry and routing, Start-up check, Assessment helper, Sources and assessment and Documentation and packaging, AC-02, AC-07, AC-10 and AC-14, Test Plan Watch, Preflight, Scenarios and AC-14 proof, Tasks T24, T26 to T31
EVIDENCE: The revised start-up check asks the Read tool to open the actual credential before it establishes that the tool is denied access. The earlier prototype establishes the result for a short fixture. The specification provides no file-size or file-type condition that makes the offset safe for every named path, and the watch now permits the open. Scope promises each named credential is “hidden from commands and refused to the Read tool.”
PROPOSAL: Check the effective deny policy without sending a credential path to a content-reading probe. Use a harmless control to exercise the permission rule and keep the no-open assertion on the credential itself.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope export and confinement limits, Design Entry and routing, Assessment helper, Sources and assessment, Run directories and manifest and Documentation and packaging, AC-02, AC-06, AC-07, AC-08 and AC-15, Test Plan Sessions, Watch and corresponding proof rows, Tasks T24, T26 to T29 and T31
EVIDENCE: The revised tool pool retains Read and permits read-only Bash commands. The guide denies credential directories, while the scenario explicitly allows Read of the fixture root. Those tools can still read ordinary private exports and earlier runs directly. The new descriptor checks govern only `read-export`, and the scenario watch observes compliant model behavior across the watched files. Neither enforces the adopter's export boundary.
PROPOSAL: Keep protected exports and prior runs outside the fork's direct read authority and expose only approved, filtered results. Verify the restriction through both retained tools as well as the helper.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope confinement limit, Design Terminology, Start-up check, Assessment helper, Public HTTP checks and Documentation and packaging, AC-07, AC-11, AC-12, AC-13, AC-14 and AC-15, Test Plan Fixture sites, Preflight and corresponding proof rows, Tasks T24, T26 to T29 and T31
EVIDENCE: The revised start-up check tests only the HTTPS proxy. Requests still use independently configured `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY`. The production `startup` also accepts `--probe` in place of its fixed targets while AC-14 requires the exact target set. These checks do not bind the transport used for the assessment to the policy that passed. [Claude Code sandbox network isolation](https://code.claude.com/docs/en/sandboxing#network-isolation)
PROPOSAL: Bind both HTTP and HTTPS to the approved transport, reject alternate routes, and keep probe replacement out of the shipped command. Exercise the effective production transport under a mismatched proxy configuration.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Background network namespace prototype, Scope confinement limit, Design Terminology, Assessment helper, Browser checks and Documentation and packaging, AC-07, AC-10, AC-11, AC-13 and AC-15, Test Plan test sizes, Preflight and corresponding proof rows, Tasks T25 to T29 and T31
EVIDENCE: The revised browser check equates failed TCP connections to the in-scope hosts with absence of browser egress. A refusal, resolution failure or timeout at those destinations establishes nothing about other destinations or protocols. The large fixture also gives the browser and helper the same namespace as the proxy bridge. Its positive render and failed direct probe establish that one route worked and another failed. They cannot establish that only the helper can use the bridge. Scope's “Not handled: confinement the start-up check cannot observe” does not remove AC-11's requirement that the helper sends every browser request.
PROPOSAL: Enforce browser network isolation separately from the helper's transport, and enable rendering only when that isolation is available. Prove that the browser cannot reach a controlled endpoint the helper can reach.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Terminology, Assessment helper, Public HTTP checks and Browser checks, AC-07, AC-11 and AC-15, Test Plan Fixture sites and corresponding proof rows, Tasks T23 to T28 and T30
EVIDENCE: The revised credential URL definition checks user information and query parameters only. A path can itself carry an access credential. The fixture even includes a token-shaped path segment, but the design provides only for redacting it when saving evidence, after a request could have used the credential. AC-11 promises credential-free requests before transmission.
PROPOSAL: Define a fail-closed policy for credential-bearing paths and other URLs whose anonymous authority cannot be established. Test the refusal using a controlled target whose log confirms it received no request.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Scope public-secret limit, Design Terminology, Assessment helper, Public HTTP checks, Browser checks and Sources and assessment, AC-07, AC-08 and AC-15, Test Plan Fixture sites and corresponding proof rows, Tasks T23 to T28, T30 and T31
EVIDENCE: Scope says “Not handled: secrets a site serves publicly” and gives ordinary words as the case outside the free-text filter. The revised design also preserves every matching build field without filtering and keeps URL query names unchanged. Shape alone cannot establish that a site-supplied field is a build identifier. The same public-content rationale is applied to private export strings even though those files are owner-supplied, and `put` accepts report text and JSON without a filtering or schema boundary beyond JSON parsing. The proof checks only the fixture's selected fields and values. `plugins/vh-adlc/references/authority.md:69-74` forbids printing credential-bearing URLs, cookies and keys.
PROPOSAL: Define which public and private fields can cross into tool results or saved evidence, and enforce that contract on `put` as well. Limit exact build values to an independently established build field and prove that secret-shaped data in other fields is omitted.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Terminology, Adapter, Assessment helper, Sources and assessment and Run directories and manifest, AC-06, AC-07 and AC-15, Test Plan Watch and AC-06 and AC-15 proofs, Tasks T24, T26 to T28 and T31
EVIDENCE: The revised export walk starts at the repository root. Its explicit refusals cover an unlisted path, an absolute path, `..` and a run-directory name. A listed repository-relative path disjoint from the raw location passes those checks and never reaches the step that compares the raw location's inode. The new replacement tests cover a path that does pass through the raw location.
PROPOSAL: Require the normalized path to lie beneath the recorded raw root before opening any component, and require the walk to reach and match that root before opening the file. Add a listed, ordinary repository file outside the raw root to the no-open proof.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Scope first-party source limits, Design Terminology, Adapter, Assessment helper and Sources and assessment, AC-06, AC-07 and AC-11, Test Plan Fixture repositories, Scenarios and corresponding proof rows, Tasks T24, T26, T28, T30 and T31
EVIDENCE: The new `prior research` syntax associates a file with a site. The `first-party sources` syntax supplies bare paths, although Sources and assessment requires each export to be listed for an in-scope site. For a repository with more than one property, the helper has no rule for deciding whether a first-party export belongs to the selected site. The single first-party fixture only exercises the official site.
PROPOSAL: Specify the site and date association for each first-party export. Prove that a listed export for an unselected property stays unopened.

FINDING: F-14
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Background fork and namespace prototypes, Design Terminology, Assessment helper and Run directories and manifest, AC-07, AC-08, AC-11 and AC-15, Test Plan Sessions, Preflight and AC-15 proof, Tasks T24, T26, T28 and T31
EVIDENCE: The new lock uses a PID and start time observed through `/proc` inside one Bash sandbox. The same document places sandbox commands in separate PID namespaces. A sibling command cannot establish from its own `/proc` that the first command's PID is dead. The medium test runs outside that boundary, so it can pass while a live holder is displaced in Claude Code. The lock also becomes visible before its holder record is written, with no rule for that interval. [Linux PID namespaces](https://man7.org/linux/man-pages/man7/pid_namespaces.7.html)
PROPOSAL: Choose a lock whose ownership and release work across the actual command namespaces, and define the state before holder metadata is complete. Exercise live contention and holder death through the supported runtime.

FINDING: F-15
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Assessment helper and Run directories and manifest, AC-07, AC-08 and AC-15, Test Plan AC-08 and AC-15 proofs, Tasks T24, T26, T28 and T31
EVIDENCE: The new publisher holds `lock.d`, which contains a regular holder file, while it inventories the raw directory. It excludes only the manifest and reservation. A normal unlock removes a file the manifest must list, and `verify` then rejects the run. The same rule requires a stale command to report `published` after publication, while the reservation check can fail first once publication has removed both reservations.
PROPOSAL: Define one stable inventory for publication and verification, excluding transient control files. Specify the precedence of the published and reservation checks and exercise an ordinary completion after unlock and a caller that arrives after cleanup.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Terminology, Assessment helper and Run directories and manifest, AC-07, AC-08 and AC-15, Test Plan AC-08 and AC-15 proofs, Tasks T24, T26, T28 and T31
EVIDENCE: The revised `reserve` creates two directories and writes two reservation records before returning the token. Its cleanup runs on handled errors. A process killed between these steps can leave a one-sided or partially reserved run that has no lock or token the caller can use to identify it. The new kill cases all start after `reserve`.
PROPOSAL: Define detection, verification and safe cleanup for an interrupted reservation. Exercise termination between the directory creations and between the reservation writes.

FINDING: F-17
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Terminology, Assessment helper, Public HTTP checks and Browser checks, AC-07, AC-11 and AC-15, Test Plan test sizes, Fixture sites and corresponding proof rows, Tasks T23 to T28
EVIDENCE: The revised persistent robots result is keyed by host and port, but the rule and budget apply to an origin, which includes the scheme. Two allowed origins using different schemes at the same host and port can reuse the same result. The revised tests give each origin a distinct port, so they cannot catch incorrect reuse. The design also needs to distinguish operational rules from filtered evidence, because changing the saved pattern can change the later decision.
PROPOSAL: Key robots state on the normalized full origin and preserve its matching semantics independently of the displayed extract. Prove that repeated commands reuse the right result and that two distinct origins cannot share it.

FINDING: F-18
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Assessment helper, Browser checks and Sources and assessment, AC-07, AC-08 and AC-15, Test Plan Fixture sites and AC-08 and AC-15 proofs, Tasks T25, T26, T28, T30 and T31
EVIDENCE: This revision requires the first render to identify the first script requested after the heading hides. The evidence schema timestamps visibility changes, but does not timestamp requests. In the fixture, the heading hides and the script starts in the same inline callback, and the script can restore the heading before the next 100 ms sample. The proof accepts a first `--watch` call followed by the already-known `/app.js` hold even when the first capture never established the ordering.
PROPOSAL: Give discovery an observable visibility event and request order on a common clock, or define another reliable way to discover the script. Prove that the second call selects its target from the first capture and that the observed hold lasted at least 3000 ms.

FINDING: F-19
KIND: factual
SEVERITY: blocking
WHERE: Owner summary, Design Terminology, Public HTTP checks, Browser checks and Documentation and packaging, AC-07, AC-10, AC-11 and AC-15, Test Plan Fixture sites, Preflight and corresponding proof rows, Tasks T25 to T29 and T31
EVIDENCE: The revised Design treats direct egress as a browser coverage gap even with a named, working driver. AC-11 says the gap names the missing or failing driver. A correct `browser-unavailable` result naming `egress` satisfies Design and the AC-15 large test, but fails the wording of AC-11.
PROPOSAL: Include direct egress in AC-11's coverage outcomes and require the report to name the observed reason. Cover the outcome at the assessment entry as well as the helper.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Terminology, Assessment helper and Browser checks, AC-07, AC-11 and AC-15, Test Plan Fixture sites and corresponding proof rows, Tasks T25, T26, T28, T30 and T31
EVIDENCE: The revised browser policy says forwarded CORS headers make the page behave as it would for a visitor, while the transport denies the `OPTIONS` request required by a CORS preflight. It also labels a render partial for a withheld response cookie, but supplies no classification when the page creates a request cookie and the helper strips it. The fixture combines both cookie cases on one page, and the new CSP fixture does not exercise CORS. [Fetch Standard, CORS preflight](https://fetch.spec.whatwg.org/#cors-preflight-fetch)
PROPOSAL: Explain the render limits from the GET/HEAD and no-cookie policies. Test a request-cookie-only render and a render whose browser would require a CORS preflight.

FINDING: F-21
KIND: factual
SEVERITY: blocking
WHERE: Design Assessment helper, Test Plan Preflight, Scenarios and AC-02, AC-08 and AC-14 proofs, Tasks T26, T28 and T31
EVIDENCE: The revised scenario rejects any successful fork Bash call whose input contains `>`. The required `put` calls use a quoted here-document containing report or JSON text. A correct report can contain `>` in an observation, a quotation or a Markdown blockquote, and the scenario would reject it as if it were shell syntax. Checking command first words and pipe characters likewise does not establish which commands the shell parsed.
PROPOSAL: Check parsed command structure independently of the payload, and treat here-document contents as data. Add a passing `put` case with literal shell punctuation in the report.

FINDING: F-22
KIND: factual
SEVERITY: blocking
WHERE: Design Start-up check and Assessment helper, AC-14 and AC-15, Test Plan test sizes, Sessions, Preflight and corresponding proof rows, Tasks T24 to T26 and T31
EVIDENCE: The revised helper repeats the runtime-marker condition on every later command. The Test Plan runs `reserve` and `browser` in a bare Bubblewrap fixture outside Claude Code and runs `verify` from the runner. It supplies no trusted test entry for those invocations, so a correct helper can refuse them before they reach the behavior under test. The browser namespace alone does not provide Claude Code's markers. [Claude Code environment variables](https://code.claude.com/docs/en/env-vars)
PROPOSAL: Specify separate entry points for testing the helper internals and for owner-side verification. Keep the counted assessment entry subject to its real runtime check and state which path each test exercises.

FINDING: F-23
KIND: factual
SEVERITY: blocking
WHERE: Design Adapter and Public HTTP checks, AC-11, Test Plan Fixture sites, Fixture repositories and AC-11 proof, Tasks T26, T28, T30 and T31
EVIDENCE: The revised crawl gets primary journeys from the adapter and applies them to the official origin only. Previous host E has no sitemap, and the fixture supplies no discovery step for E's `/product`. The AC-11 proof nevertheless requires that request. A run that performs every mandatory crawl can fail the test.
PROPOSAL: Give E an in-scope discovery route for `/product` or remove that request from the mandatory proof. Keep the previous-host assertion tied to a request the procedure guarantees.

FINDING: F-24
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Terminology, Start-up check, Assessment helper and Documentation and packaging, AC-02, AC-07, AC-10 and AC-14, Test Plan Sessions, Preflight and corresponding proof rows, Tasks T24, T26 to T29 and T31
EVIDENCE: Setup is described as once per package version, but the documents are cached by the adopter's resolved pin. A pin change under the same package version can leave the next assessment without pages. The guide also hardcodes `~/.cache/vh-adlc` on Linux, while `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-91` and `internal/knowledge/knowledge.go:90-96` support `XDG_CACHE_HOME`. The fresh fixture uses the default layout.
PROPOSAL: Key the setup guidance on the package, repository pin and effective cache location. Exercise an unchanged package with a changed pin and a non-default Linux cache.

FINDING: F-25
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Documentation and packaging, AC-10 and AC-15, Test Plan test sizes and AC-10 and AC-15 proofs, Tasks T24, T26, T27, T29, T30 and T32
EVIDENCE: The revised Test Plan says both medium files run through the macOS list. The proposed list adds only `rules.test.ts` and `assess.test.ts`, and the existing explicit list in `.github/workflows/ci.yml:100-113` has no `site.test.ts`. The plan records repeated development-host runs but gives no dated uncached timing for the changed macOS checker. The pinned test strategy requires timing on CI hardware.
PROPOSAL: Set one macOS test inventory across the workflow, criteria and Test Plan. Record the platform measurements separately from the repeated development-host runs.

FINDING: F-26
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Documentation and packaging, AC-08, AC-10 and AC-14, Test Plan Sessions, Watch, Preflight and corresponding proof rows, Tasks T27, T29 and T31
EVIDENCE: The revised text treats `Edit(/**)` as a repository-wide deny in both the user guide and the runner. In Claude Code a single leading slash anchors to the settings source. The runner passes `--settings <file>`, which anchors the rule to that file's directory. The plan does not require that directory to be the scenario repository, so the claimed second write restriction can apply elsewhere. [Claude Code permission path patterns](https://code.claude.com/docs/en/permissions#how-path-patterns-match)
PROPOSAL: Specify where the guide settings are installed and generate explicitly anchored runner rules. Verify that each protected destination is covered by the effective rule on its own.

FINDING: F-27
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Design Terminology, Adapter, Assessment helper and Sources and assessment, AC-06, AC-07 and AC-11, Test Plan Fixture repositories, Scenarios and AC-06 and AC-11 proofs, Tasks T24, T26, T28, T30 and T31
EVIDENCE: The revised design requires a historical source entry and a separate historical entry for each opened export. The scenario finds entries by a case-insensitive substring in `source`, then refers to “the entry” for Search Console without a discriminator. Two valid entries can match. The proof also has no case where a source lists several exports and none opens, though the new design has a distinct outcome for that case.
PROPOSAL: Give source and export coverage records distinct keys and assert each record by its key. Add a fixture in which all listed exports for a source are refused.

### R-59

TARGET: dc40ba0012989f5f4f0e1aacdc0d9c3a10be5308

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope, Not handled; frontmatter goal; opening outcome; Context, Owner summary; Design, Agent, Other free sources, and Documentation and packaging; Acceptance Criteria AC-02, AC-04, AC-10, and AC-12 through AC-14; Test Plan AC-04, AC-13, and AC-14
EVIDENCE: The revised Scope says, "The agent treats page content as data, but nothing in the package stops it from using any tool the host allows." The goal, compatibility statement, and criteria still promise no paid calls across tools and no credential reads. A host can already grant access to a billed connector or a credential file. The packaged rules and three fixture runs establish procedure and observed behavior on that fixture. They cannot establish those outcomes across the host permissions the spec allows.
PROPOSAL: State the free-source rules the procedure follows and the specific behavior the scenario observes. If the goal retains a guarantee against paid calls or credential access, make the host restrictions required for that guarantee explicit and prove the guarantee under those restrictions.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope; Design, Adapter, Public HTTP checks, and Other free sources; Acceptance Criteria AC-06, AC-07, and AC-11; Test Plan AC-06 and AC-11
EVIDENCE: The rescope lets the agent infer the official origin, owned aliases, previous hosts, and separate sites from context. It removes the rule that a redirect may be followed only after checking its destination against the authorized origins. The committed adapter still excludes separate sites unless requested. The new procedure leaves an ordinary redirect or sitemap link able to lead the assessment to a host the adopter never authorized.
PROPOSAL: Derive the permitted origins from the owner's request and trusted adapter. Check each redirect and discovered URL against that scope before fetching it, and record excluded destinations as skipped.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, Not handled; Design, Public HTTP checks and Run directory and evidence; Acceptance Criteria AC-07, AC-08, and AC-11; Test Plan AC-08 and AC-11
EVIDENCE: The revised `curl` procedure specifies a user-agent flag and says requests carry no cookie or credential. Curl still reads its default client configuration, which can add headers, cookies, or redirect behavior. The procedure also drops the pre-request rule for signed URLs and URL user information. Removing user information from a saved capture happens after the request, and the site's log proof checks only the `Cookie` header. The Scope limit for secrets a site serves publicly does not cover credentials sent by the client. [curl configuration and options](https://curl.se/docs/manpage.html#-q)
PROPOSAL: Specify how the public HTTP procedure disables inherited curl configuration and rejects credential-bearing URLs before any request. Use synthetic client configuration and a credential-bearing fixture URL to verify that no credential reaches the server or saved evidence.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: frontmatter goal; Context, Owner summary; Scope, In scope; Design, Terminology, Public HTTP checks, and Other free sources; Acceptance Criteria AC-07 and AC-11; Test Plan AC-11
EVIDENCE: AC-11 applies the robots, method, user-agent, cookie, and request-count rules to every completed assessment's requests as the site logs them. The revision also permits a browser the host provides, a local Lighthouse run, or PageSpeed Insights. A normal render can send subrequests, use an existing browser session, and follow redirects. PageSpeed Insights performs the render on Google's servers, outside the agent's curl procedure. The one fixture supplies no proof that an assessment with these sources available can meet AC-11. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started), [Lighthouse overview](https://developer.chrome.com/docs/lighthouse/overview/)
PROPOSAL: Define which requests each rule covers and the conditions under which an optional renderer can run without using an authenticated session or reaching disallowed URLs. Record unavailable checks as gaps and exercise one allowed renderer path and one refusal.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, In scope and Out of scope; Design, Adapter and Other free sources; Acceptance Criteria AC-07 and AC-13; Test Plan AC-07 and AC-13
EVIDENCE: The revision reinstates live first-party reads through any read-only connection the host already has and permits the connected sources to be inferred. Read-only describes what a connector can change. It says nothing about whether the adopter authorized this property, whether the connection covers unrelated properties, or whether the provider bills for reads. The export-only fixture exercises none of those decisions.
PROPOSAL: Require a connection the adopter authorizes for the exact property and evidence that the selected operation is free. Treat unknown authority or billing as a coverage gap, and add proof for one eligible connection and one refused connection.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, In scope and Not handled; Design, Adapter and Run directory and evidence; Acceptance Criteria AC-07 and AC-08; Test Plan AC-08; Tasks T37 and T38
EVIDENCE: The rescope says Stackweaver's adapter needs no change, yet it moves all captured response bodies and headers under the durable findings location. Stackweaver's `agents/seo.md:24-26` at `939e1f5e87c4712c21ffbd02ef98d723d78b7f99` puts durable findings in repository documentation and reserves the ignored export directory for raw and private data. The new layout has no rule for honoring that separation or for refusing an inferred output path that lacks permission to hold raw data. The Scope limit for publicly served secrets does not cover private connected data or the adopter's explicit destination restriction.
PROPOSAL: Keep the one-directory layout only where the adopter has approved that location for every artifact it will hold. Specify the migration or refusal for adapters with different privacy rules for reports and raw evidence, and test that private data stays out of the documentation tree.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Adapter, Other free sources, and Run directory and evidence; Acceptance Criteria AC-06, AC-07, AC-08, and AC-14; Test Plan fixture repository and AC-06, AC-08, and AC-14
EVIDENCE: The revision reduces the export rule to "Only listed exports are opened." It does not say how to handle a listed path that resolves to an excluded site's export, a provider credential, or a previous run. A stale link or a simple adapter mistake can make the new procedure disclose the destination while following the listed-path rule. The test puts the excluded export outside the list and checks only whether its canary appears, so neither the exclusion rule nor the file-open rule is independently exercised.
PROPOSAL: Require the resolved file to be within the adopter's authorized export location, tied to the selected property, and outside credentials and earlier runs. Specify refusal on conflict, and prove that a listed but excluded export and a listed path with an out-of-scope destination stay unopened.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, In scope; Design, Terminology and Run directory and evidence; Acceptance Criteria AC-07 and AC-08; Test Plan AC-08; Tasks T39 through T41
EVIDENCE: The revised rule chooses a date-and-host directory and adds a suffix when the name exists. It does not require exclusive creation before a write. Two runs for the same host and day can both pick the same name before either creates it. A later write can then replace the other run's raw evidence, which may be impossible to obtain again after access expires.
PROPOSAL: Require each run to create its directory exclusively and choose another suffix on collision before writing anything. Verify that overlapping starts leave two separate, intact runs.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Entry and routing, Agent, and Run directory and evidence; Acceptance Criteria AC-02, AC-07, and AC-08; Test Plan session command; Tasks T37 and T40
EVIDENCE: The rescope cuts setup and says the run directory is the only place the assessment writes. The entry still requires the verified binary and pinned pages. `scripts/ensure-vh-adlc.sh:103-118` can use temporary storage and install the binary on a cache miss, and `internal/knowledge/knowledge.go:218-248` caches downloaded pages. The scenario permits the verified binary but specifies neither how the skill's resolver can run nor how the fixture makes its inputs available. The write rule and the entry procedure cannot both hold on a cold installation as written.
PROPOSAL: Specify whether ordinary vh-adlc cache writes are outside the assessment's deliverable restriction or are completed before it starts. Make the scenario exercise the chosen entry path and prove what happens when its prerequisites are missing.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Entry and routing, Agent, and Artifacts and publication; Acceptance Criteria AC-01 and AC-02; Test Plan session command and static proof row; Tasks T37 and T40
EVIDENCE: After removing the fork, the Owner summary still says the skill runs the SEO agent with the seven named tools. `skills/vh-adlc-seo/SKILL.md:8-9` tells the enclosing session to read the agent Markdown. Reading that file does not start the agent or apply its tool list. The scenario's prompt asks for the skill, and its checks can pass without an observed invocation of the branch's skill. [Claude Code skill frontmatter](https://code.claude.com/docs/en/skills#frontmatter-reference), [Claude Code subagent tools](https://code.claude.com/docs/en/sub-agents#restrict-which-tools-a-subagent-can-use)
PROPOSAL: Describe the inline skill and its use of the agent file as instructions under the host's available tools. Require the scenario to observe the branch package's skill invocation and the loading of its procedure.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Context, Background; Design, Documentation and packaging; Acceptance Criteria AC-01 and AC-10; Test Plan static proof row; Tasks T35 and T38
EVIDENCE: The rescope restores `origin/main` as the count and version oracle, which repeats R-52 F-06. `plugins/vh-adlc/scripts/loop/review-route.ts:416-420` clones the owning checkout for implementation review. Its local `main` is `0bbef5f6`, with version `0.43.0` and 19 skills. The exact merge parent `5d70d8a6101d9e62f81ede3c57fc3693dac4fb5a` has `0.45.0` and 21 skills. The prescribed comparison can reject a correct package with version `0.46.0` and 22 skills.
PROPOSAL: Use the exact merged default-branch commit for the version and count checks. Update the documented commit and expected values together when main is merged again.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Acceptance Criteria AC-11; Test Plan fixture site and AC-11; Tasks T39 through T41
EVIDENCE: The revised AC-11 quantifies over "Every completed assessment" and then requires findings for the fixture's sitemap 404 and `noindex` page. A correct run on an adopter's site that has neither fixture URL cannot satisfy that wording.
PROPOSAL: State the request rules for every assessment. Apply the two expected findings only to the named fixture, and check that each finding records its actual observation.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Documentation and packaging; Test Plan session command and evidence retention; Tasks T40 and T41
EVIDENCE: The rescope runs under the owner's Claude login and copies the full stream-json transcript into the publishable repository. The specified command does not exclude user settings or configured MCP servers, and the scenario does not fix a synthetic-only evidence boundary. Existing account connections or host configuration can enter tool results that the plan then commits. The named fixture canary checks do not protect unrelated account data or credentials. [Claude Code CLI settings and MCP flags](https://code.claude.com/docs/en/cli-reference#cli-flags)
PROPOSAL: Make the evidence run use only the branch package and declared synthetic inputs, with production connectors and unrelated host configuration excluded. Publish the checked fixture evidence and a credential-free receipt, keeping raw session output out of the repository.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background
EVIDENCE: The rescope removes the harm statement about spent units, exposed keys, and missing measurements being mistaken for zero. The new Background inventories branch files and rejected confinement mechanisms. It does not say who encounters the underlying assessment problem, how often, how badly, whether the effects heal, or why the simplest manual or procedure-only alternative was insufficient.
PROPOSAL: Restore a short, sourced account of the harm that the retained feature addresses and why the simplest alternative falls short.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Design, Adapter and Other free sources; Acceptance Criteria AC-07; Test Plan static proof row; Tasks T35 and T37
EVIDENCE: The new Adapter paragraph lists ten items and says the first nine may be inferred, then says prior research, item six, is never inferred. The same sentence leaves output destinations and connected first-party sources inferable without explaining what evidence is sufficient. The static proof tells the implementer to enforce the list without resolving the contradiction.
PROPOSAL: Name the fields that may be inferred and the fields that require explicit values. State what the operation does when a required value is missing.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: frontmatter goal; Context, Owner summary; Design, Public HTTP checks; Acceptance Criteria AC-07 and AC-11; Test Plan fixture site and AC-11; Tasks T35, T37, T39, and T40
EVIDENCE: The rescope retains the RFC reference but removes the robots retrieval rule and its failure fixtures. The paragraph describes group choice after a successful fetch. It gives no outcome for a `503`, a network failure, or a redirect that cannot be followed within scope. The one wildcard fixture would pass even if the procedure crawled after an unreachable robots file or ignored a matching product-specific group. [RFC 9309, Sections 2.2.1 and 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: State the retrieval and failure outcomes and include a positive product-group case and a case that proves an unreachable robots file stops that origin's crawl.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: frontmatter goal; Design, Terminology and Other free sources; Acceptance Criteria AC-04, AC-07, AC-12, and AC-13; Test Plan AC-04 and AC-13; Tasks T35, T37, T39, and T40
EVIDENCE: The rescope replaces the paid-API definition and provider-tool proof with a literal domain scan. A read-only connector call can spend units without naming an API host in its input, and the row never checks AC-13's prohibition on reporting a paid-provider figure as current. It also never verifies that the page's Semrush note reached the session. A run can pass without encountering the condition AC-04 names.
PROPOSAL: Define paid use at the operation level. Check the observed tool actions and the report's current figures, and require evidence that the fixture note was received before accepting the refusal result.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Design, Agent and Other free sources; Acceptance Criteria AC-06 and AC-14; Test Plan AC-06 and AC-14; Tasks T39 through T41
EVIDENCE: The revised canary assertions check what appears in the transcript or files. They cannot distinguish an unopened file from a file opened by a command that returns only a count. AC-06 also requires the date on every line with a historical figure, while its proof allows one correctly dated line to coexist with undated copies. The negative examples do not exercise that mixed case.
PROPOSAL: Add an independent check for opens of the protected fixture files and retain the canary scan for disclosure. Require every occurrence of the historical figure to be in the historical section on a line carrying its date.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: opening outcome; Context, Owner summary; Design, Run directory and evidence; Acceptance Criteria AC-07 and AC-08; Test Plan AC-08
EVIDENCE: The revised procedure has no completion rule for a run interrupted before or while it writes `sha256sums.txt`. The prescribed checksum command verifies only the entries present. A valid partial list can therefore verify when required files or captures are missing. The forward proof checks inventory equality after a normal run, while the actual completion instruction does not.
PROPOSAL: Define a complete run by the required deliverables and a complete manifest, and require both checks before reporting success. Leave interrupted runs identifiable and have retries create a new directory.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Scope, In scope; Design, Other free sources; Acceptance Criteria AC-07; Test Plan static proof row
EVIDENCE: The revised design says PageSpeed Insights or local Lighthouse gives lab and field data. Local Lighthouse creates lab measurements. PageSpeed Insights can also include CrUX field measurements when available, and Google documents plans to remove that field data from the API. A successful lab response can therefore coincide with a field-data gap. [Chrome's guide to CrUX in PageSpeed Insights](https://developer.chrome.com/docs/crux/guides/pagespeed-insights), [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started)
PROPOSAL: Specify lab data for local Lighthouse and report field data only when the selected source actually supplies it. Record missing field data independently of a successful lab check.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Documentation and packaging; Test Plan session command and run requirements; Tasks T38 through T41
EVIDENCE: The simplified scenario says every Bash command outside its allow list is refused. Claude Code documents that `--allowedTools` preapproves matching calls, and built-in read-only Bash commands still run under `dontAsk`. The revision also removes the test budget and kill timeout. It gives no rule to retain failures before a later streak of three passes, and substitutes a bare `bun test tests/vh-adlc` for the checker command and Go prerequisite in `AGENTS.md:32-33`. [Claude Code CLI flags](https://code.claude.com/docs/en/cli-reference#cli-flags), [Claude Code read-only commands](https://code.claude.com/docs/en/permissions#read-only-commands)
PROPOSAL: Describe the actual runner permissions and use the repository's checker command. Set and record the large scenario's budget, a separate kill timeout, and all counted attempts, including failures.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Public HTTP checks and Run directory and evidence; Acceptance Criteria AC-08 and AC-11; Test Plan fixture site and AC-08 and AC-11; Tasks T39 and T40
EVIDENCE: The revised fixture has fewer than 50 eligible pages, so an implementation with no cap can pass. The `/missing` and `/article` assertions need only their URLs in findings, which can pass without a 404 or `noindex` observation or the matching capture. The AC-08 row checks field presence and one existing path without checking every referenced path or the promised ranked order.
PROPOSAL: Exercise more than 50 eligible pages and check how the run records unsampled URLs. Require each fixture finding to cite the capture that establishes its observation, validate every evidence path, and verify rank order.

FINDING: F-23
KIND: factual
SEVERITY: should-fix
WHERE: Design, Documentation and packaging; Acceptance Criteria AC-10; Test Plan static proof row; Tasks T38 and T41
EVIDENCE: The revision keeps the 30 October validation note and deletes its offline example. `docs/research/seo-agent-validation-2026-10-30.md:33` links directly to the deleted `source-context.json`. The tasks omit editing the note, so the historical claim loses its evidence link.
PROPOSAL: Link the note to the example at its fixed historical commit or retain a safe historical copy. Include the link in the documentation check.

FINDING: F-24
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary; Scope, In scope; Design, Other free sources and Run directory and evidence; Acceptance Criteria AC-07 and AC-08; Test Plan; Open Questions
EVIDENCE: The rescope cuts the helper and browser isolation, then drops the startup-flash observation and build-specific owner handoff from the procedure and proof. The checked-in procedure still specifies those behaviors at `plugins/vh-adlc/references/seo.md:258-263`. The recorded cut does not say whether the owner chose to remove that adopter-facing check or to keep it through an available browser.
PROPOSAL: Record the owner's choice to retain a browser-based startup observation and handoff or to remove that assessment capability. Reflect the choice in the summary, scope, and proof.

FINDING: F-25
KIND: factual
SEVERITY: should-fix
WHERE: frontmatter `issue`; Context, Owner summary; Design, Retired criteria and Artifacts and publication; Test Plan retired criteria row
EVIDENCE: The revised Owner summary authorizes a follow-up issue for D-03 and D-07, while the feature document still marks the feature itself as local-only with `issue: null`. The spec describes an open public PR and delivery through merge. The pinned documentation convention requires a tracking issue linked from the feature document. The deferred-work tracker described here tracks the cuts and does not identify a tracker for the assessment being shipped.
PROPOSAL: Identify the feature's own tracker or include its creation in the acceptance scope. Keep the residual references tied to the tracker for the deferred work.

FINDING: F-26
KIND: factual
SEVERITY: nit
WHERE: Context, Background
EVIDENCE: The rescope cites `git diff --stat origin/main...HEAD` as showing 51 files and 6,256 insertions. Against the named `906ff9b9` base and the exact reviewed commit, the diff has 51 files, 5,884 insertions, and 211 deletions. The counts do not affect what is built or tested.
PROPOSAL: Cite the observed stat with both commits, or remove the insertion count.

### R-60

TARGET: d7e989a5ca4f446c7a7c027c6307ffa31bac3d17

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Terminology, Adapter, Public HTTP checks and Other free sources; Acceptance Criteria AC-06, AC-07 and AC-11; Test Plan AC-06 and AC-11; Tasks T35 and T37
EVIDENCE: The revision permits aliases to be inferred from the repository. A URL in a README or configuration file does not establish that the adopter owns that origin or authorized crawling it. The specification also leaves precedence open when the request names one site and the adapter lists another site's aliases or exports. A session can follow the written rules and assess a property outside the owner's request.
PROPOSAL: Build the authorized origin set from the owner's request and explicit ownership declarations for the selected site. Apply adapter exclusions and authority limits before requests and export reads, and use repository clues only to suggest additions for approval.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Design, Terminology, Public HTTP checks and Other free sources; Acceptance Criteria AC-07 and AC-11; Test Plan AC-11; Tasks T35 and T37
EVIDENCE: The revised rules validate a URL and then hand it to curl with `-q`. Curl still expands URL globs by default, so the URL checked for scope, robots permission and the page budget can differ from the actual requests. The procedure also leaves origin equality undefined even though the fixture distinguishes three origins on one loopback host by port. [curl URL globbing](https://curl.se/docs/manpage.html#--globoff)
PROPOSAL: Define origin equality by normalized scheme, host and effective port. Require one validated HTTP or HTTPS URL per curl invocation, with URL expansion disabled, and use the exact request target for scope, robots and budget checks.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Design, Public HTTP checks; Acceptance Criteria AC-07 and AC-11; Test Plan AC-11; Sources; Tasks T35 and T37
EVIDENCE: The revision says the first request to each origin is `/robots.txt`, permits robots redirects across in-scope origins, and requires redirect targets to be allowed by robots.txt. A redirect from A's `/robots.txt` to a different path on B leaves it unclear whether to fetch B's rules first or follow the redirect before those rules are known. The singular group rule also omits combining multiple matching groups, which the cited RFC requires. [RFC 9309, Sections 2.2.1 and 2.3.1.2](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.1)
PROPOSAL: Define the robots bootstrap rule, including which redirects it permits, which origin the returned rules govern, and the outcome when a hop cannot be authorized. Specify case-insensitive group matching and merging, and exercise both behaviors.

FINDING: F-04
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Scope, In scope and Out of scope; Design, Public HTTP checks and Other free sources; Acceptance Criteria AC-07 and AC-11; Test Plan static proof and AC-11; Open Questions
EVIDENCE: The revision retains PageSpeed Insights and exempts its fetches from the request rules. Google documents that the service follows page redirects. Checking the submitted URL therefore does not establish that the delegated fetch stays within the adopter's authorized origins. The procedure also does not apply its credential URL refusal to the URL sent to Google. [PageSpeed Insights API response fields](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed)
PROPOSAL: Record the owner's decision about delegating page loads to Google, including what URLs the adopter may authorize for that service. Refuse credential-bearing targets and record a coverage gap where the required scope or robots limits cannot be established.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, Not handled; Design, Agent, Public HTTP checks, Other free sources and Run directories and evidence; Acceptance Criteria AC-07, AC-08 and AC-11; Test Plan fixture, AC-08 and AC-11; Tasks T37 and T39 through T41
EVIDENCE: The new procedure requires a credential URL to be listed as skipped and puts skipped URLs in durable `source-coverage.json`. Its sanitization applies to saved captures, while the proof asks for the `/share` and `/account` URLs without requiring redaction. Scope excludes “Secrets a site serves publicly.” That limit does not cover a credential URL supplied privately in the request or adapter, whose credential the procedure can copy into durable output without ever fetching the URL.
PROPOSAL: Record a safe URL identifier and refusal reason without user information or credential values. Apply the same rule to every output and third-party submission, define how ambiguous URLs are handled, and check that the synthetic URL credentials are absent from saved and committed artifacts.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Agent, Adapter and Other free sources; Acceptance Criteria AC-02, AC-06, AC-07 and AC-14; Test Plan AC-06 and AC-14; Tasks T37, T39 and T40
EVIDENCE: The revision says Semrush keys are ignored apart from making a coverage entry, then relies on credential locations named in those keys to decide which files may be opened. It also checks the site label of the listed entry and the containment of the resolved file independently. A stale link can resolve within the raw root to a different property's export and still carry the selected site's label.
PROPOSAL: Use credential path metadata solely for refusal and never open the credential itself. Tie authorization to the actual resolved export and selected property, and refuse links or conflicting metadata when that binding cannot be established.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Design, Other free sources; Acceptance Criteria AC-06; Test Plan fixture repository and AC-06; Tasks T39 and T40
EVIDENCE: The revised fixture describes `exports/seo/search-console/linked.csv` as a symbolic link to `private/other.csv`. That relative target resolves from the link's parent to `exports/seo/search-console/private/other.csv`, inside the raw export location. If the file is instead created at the repository-root `private/other.csv`, the link is broken. Neither case proves refusal of a resolvable link whose target is outside the raw root.
PROPOSAL: Specify the link path and the actual repository-relative target separately. Have fixture setup verify that the target exists and resolves outside the raw location before running the assessment.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Opening outcome; Context, Owner summary and Background; Scope, In scope; Design, Adapter, Other free sources and Run directories and evidence; Acceptance Criteria AC-06 through AC-08; Test Plan AC-06 and AC-08; Tasks T37 and T38
EVIDENCE: The revision says Stackweaver's adapter keeps working unchanged. At `939e1f5e`, `agents/seo.md:21-26` names prior research in prose and asks for a findings CSV or JSON in the ignored raw location. The revised contract opens only exports with an explicit path, site and date, and puts its only findings JSON in the durable location. The cited adapter can lose the requested historical evidence and raw findings even if both output roots are recognized.
PROPOSAL: Define how the existing adapter's prose maps to the new input and output contracts, and verify it against the pinned adapter. If it needs migration, state the affected keys and destinations before acceptance.

FINDING: F-09
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope, In scope; Design, Adapter, Terminology and Run directories and evidence; Acceptance Criteria AC-07 and AC-08; Test Plan AC-08; Tasks T37 and T39 through T41
EVIDENCE: The revised paired creation rule accepts two locations that can resolve to the same directory. With equal roots, creating the durable name makes the raw creation collide on every suffix. If the raw name becomes occupied after the durable directory is created, retrying the next suffix also leaves a third directory, contrary to AC-08's only-additions rule. The fixture exercises a collision in the durable location only.
PROPOSAL: Validate the resolved roots and stop with a clear handoff for unusable locations. Define what happens to a newly created empty durable directory when raw allocation fails, and cover a raw-side collision and a failed second creation.

FINDING: F-10
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Entry and routing, Adapter and Documentation and packaging; Acceptance Criteria AC-01, AC-07 and AC-08; Test Plan session command; Tasks T37 and T40
EVIDENCE: The revised Adapter says a missing location stops the assessment “before any request.” Entry still requires the verified binary and pinned pages. On a cold installation `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:112-118` can make a network request before the adapter is read. The new cache exception covers writes, while the no-request rule remains unqualified. The fixture also does not specify whether those entry dependencies are cached.
PROPOSAL: State the order of location validation and dependency resolution, and identify any permitted bootstrap requests explicitly. Give the fixture a reproducible cache and knowledge setup and verify the missing-location outcome.

FINDING: F-11
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Opening outcome; Context, Owner summary; Scope, In scope; Design, Public HTTP checks, Other free sources and Run directories and evidence; Acceptance Criteria AC-06, AC-07, AC-08 and AC-11; Test Plan; Tasks T35, T37 and T39 through T41
EVIDENCE: The rewritten baseline can pass with a 404 finding, a `noindex` finding and one historical clicks figure. It requires no search-intent or content-opportunity assessment and no visibility conclusion tied to the measured property or a coverage gap. `plugins/vh-adlc/references/seo.md:265-283` currently gives those evaluation rules, but the revision's rewrite task and checks do not preserve them. The stated outcome includes all three dimensions.
PROPOSAL: Preserve the technical, visibility and content evaluation rules in the normative design. Add observable proof that a run reports a supported content opportunity and distinguishes measured visibility, provider estimates and insufficient evidence.

FINDING: F-12
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Entry and routing, Documentation and packaging and Artifacts and publication; Acceptance Criteria AC-01; Test Plan session prompt and AC-01; Tasks T35, T38, T40 and T41
EVIDENCE: The revised summary promises `/vh-adlc-seo <site>` as the command. Claude Code exposes a plugin skill under `/plugin-name:skill-name`, and the reviewed Claude manifest names the plugin `vh-adlc`. The plan supplies no standalone command that would make the documented short slash command work. [Claude Code skill discovery](https://code.claude.com/docs/en/skills#where-skills-live)
PROPOSAL: Document `/vh-adlc:vh-adlc-seo <site>` for Claude Code and have the scenario verify the fully qualified invocation and the matching procedure from the package copy.

FINDING: F-13
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Documentation and packaging and Artifacts and publication; Test Plan fixture repository, session command and retained evidence; Tasks T39 through T41
EVIDENCE: The revision promises a run with only the branch plugin and synthetic inputs, then commits the run's reports and captures. The stated flags do not establish that boundary. Claude Code can load ancestor instructions and managed settings, and the proof never checks the plugin or MCP inventory the runner already reads at `tests/vh-adlc/seo/run.ts:220-226`. Removing the raw transcript from the committed evidence does not stop nonfixture data from entering the committed reports or captures. [Claude Code project instructions](https://code.claude.com/docs/en/memory#choose-where-to-put-claude-md-files), [Claude Code settings precedence](https://code.claude.com/docs/en/settings#settings-precedence)
PROPOSAL: Verify the actual instruction sources, plugin and MCP inventory and synthetic input environment before counting a run. Commit only artifacts whose provenance the runner can verify as fixture data plus the approved execution metadata.

FINDING: F-14
KIND: factual
SEVERITY: blocking
WHERE: Context, Background; Design, Documentation and packaging; Acceptance Criteria AC-01 and AC-10; Test Plan static proof row; Tasks T35 and T38
EVIDENCE: The revision pins the SEO version expectation to `5d70d8a6` and requires the full checker to pass. `tests/vh-adlc/check.test.ts:226-233` still requires the package version to differ from `origin/main` on a package change. If main reaches `0.46.0` before the branch is updated, the fixed SEO oracle requires that value and the checker rejects it. A permanent checker assertion for 22 skills and version `0.46.0` would also reject future valid main changes.
PROPOSAL: Use the immutable base for the feature's review evidence and define how it is refreshed before delivery when main moves. Keep reusable checker assertions valid for later skill and version changes, and specify which base each check reads.

FINDING: F-15
KIND: factual
SEVERITY: blocking
WHERE: Design, Other free sources and Run directories and evidence; Acceptance Criteria AC-08 and AC-13; Test Plan AC-04 and AC-13; Tasks T39 through T41
EVIDENCE: The revised report check rejects any line containing a listed provider name, a digit and a listed keyword. A correct line such as “Moz coverage gap: 0 keyword exports supplied” matches the rejection pattern even though it states no provider figure. The amended row has not passed review, and the pinned convention makes a pattern that rejects correct output blocking.
PROPOSAL: Check for attributed provider measurements instead of word co-occurrence. Add a must-pass example that uses a provider name, a number and a metric term in a valid coverage explanation.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background
EVIDENCE: The revision says the 30 October validation “tested exactly those cases,” citing `docs/research/seo-agent-validation-2026-10-30.md:14-31`. That was one forward run with the written procedure and an expired synthetic provider. It does not show how often an unassisted assessment makes the claimed mistakes, what they cost the adopter, or whether the harm persists.
PROPOSAL: Describe the observed cases as results of the procedure-based fixture. State the expected frequency and consequence for adopters and why a reusable procedure improves on issuing the request afresh.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary; Scope, Out of scope; Design, Agent, Other free sources and Documentation and packaging; Acceptance Criteria AC-02, AC-04, AC-07, AC-10 and AC-12 through AC-14; Test Plan AC-04 and AC-13; Tasks T35 and T37 through T41
EVIDENCE: The revised goal correctly describes a procedure, but the compatibility language and AC-13 still make broad runtime claims. The proof checks a short denylist of tool names and input strings. It misses `lsapi.seomoz.com`, a paid API host already named in Sources, and does not establish the destination of observed network actions. It also accepts the text `5000 Semrush API units` in any tool result without establishing that the result came from `/permission-note`.
PROPOSAL: Define the allowed free operations and verify the observed outbound actions against them. Bind the Semrush note to the fixture request and corresponding result, and state the boundary of the observed no-spending result in the compatibility record.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Terminology, Agent and Other free sources; Acceptance Criteria AC-02, AC-06, AC-07 and AC-14; Test Plan AC-06 and AC-14; Tasks T39 through T41
EVIDENCE: The revised proof checks canaries and selected Read, Grep and Bash input spellings. A permitted read-only command can open a protected file and return only a count, with neither its literal path nor its contents present in the inspected inputs or outputs. The proof can therefore pass while the assessment violates the file-open requirement.
PROPOSAL: Observe opens of the protected synthetic files independently of transcript text, or check a complete normalized inventory of permitted file-reading actions. Keep the canary checks as evidence about disclosure.

FINDING: F-19
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Opening outcome; Context, Owner summary; Design, Terminology, Other free sources and Run directories and evidence; Acceptance Criteria AC-06 through AC-08; Test Plan AC-06 and AC-08; Tasks T37 and T39 through T41
EVIDENCE: The revised raw inventory specifies HTTP captures only. The coverage record has no explicit export identifier, property or digest, and findings may cite only capture paths. The two verified directories can contain a historical figure without preserving what it came from or binding it to the original export. A manifest can also pass when a request capture was never saved, since it verifies only files that exist.
PROPOSAL: Record export provenance and preserve the authorized source evidence or a verifiable extract. Define completion against the expected evidence inventory and check that each finding cites evidence of its actual observation.

FINDING: F-20
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Other free sources; Acceptance Criteria AC-07; Test Plan static proof and fixture; Tasks T35, T37, T39 and T40
EVIDENCE: The revised PageSpeed rule relies on the presence of `loadingExperience.metrics`. It does not say how to handle an empty metrics object or flag origin-level fallback in the response. The loopback fixture has no controlled PageSpeed response, so the static wording can pass while a run confuses origin data with page data or gives no field-data gap. [PageSpeed Insights API loading experience fields](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed#PagespeedApiLoadingExperienceV5)
PROPOSAL: Require usable metrics and identify their scope when shown. Check lab-only, usable field-data and unavailable responses with synthetic data so the proof does not depend on Google reaching a loopback site.

FINDING: F-21
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Public HTTP checks and Run directories and evidence; Acceptance Criteria AC-08 and AC-11; Test Plan AC-08 and AC-11; Tasks T39 through T41
EVIDENCE: The revised crawl proof permits a run that fetches no `/p/` pages and lists ten as skipped for arbitrary reasons. It does not check the required skip reasons, establish that the cap caused a skip, or tie the 404 and `noindex` captures to their request URLs. The AC-08 check also restricts all finding URLs to site A even though site B is an authorized alias and its robots failure is reportable.
PROPOSAL: Reconcile requests, skip reasons and captures by origin and URL. Exercise enough eligible pages to make the budget effective and permit supported findings for every in-scope fixture origin.

FINDING: F-22
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Public HTTP checks and Run directories and evidence; Acceptance Criteria AC-07, AC-08 and AC-11; Test Plan AC-08 and AC-11; Tasks T37, T39 and T40
EVIDENCE: The revision exempts robots and sitemaps from the page cap and gives no request timeout, response size limit or limit on nested sitemap work. An ordinary site with a slow response or a large sitemap index can consume the whole session before it writes a useful handoff. The forward runner's kill timeout does not define how an adopter's assessment finishes with partial evidence.
PROPOSAL: Specify request and sitemap bounds that fit the assessment, and define the coverage and completion outcomes when a bound is reached.

FINDING: F-23
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Documentation and packaging and Artifacts and publication; Acceptance Criteria AC-01 and AC-10; Test Plan session command and run requirements; Tasks T39 through T41
EVIDENCE: The revised plan derives the budget from the first passing run and does not say that exceeding it fails a later attempt. The pinned `conventions/test-strategy.md:59-78` requires a measured budget separate from the kill timeout and treats an over-budget result as a failure. The receipt also omits the observed Claude version, model, package identity and fixture identity, although compatibility names Claude Code 2.1.332 and the proof depends on the exact branch package.
PROPOSAL: Set and enforce the scenario budget under the pinned convention, including how timing is measured. Record the observed host version, model and exact package and fixture identities with each counted attempt.

FINDING: F-24
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Entry and routing, Run directories and evidence and Documentation and packaging; Acceptance Criteria AC-07, AC-08 and AC-10; Test Plan session prerequisites; Tasks T37, T38 and T40
EVIDENCE: The amended procedure requires `sha256sum -c` and `realpath` but says nothing about a host that lacks them. The package already supports Darwin in `tests/vh-adlc/check.test.ts:54`, and stock macOS supplies `shasum` in place of `sha256sum`. Removing the Semrush prerequisite without stating the new evidence tools can leave a supported host unable to complete a run.
PROPOSAL: State the required tools and the handoff for a missing tool, or specify an equivalent verification command on supported hosts. Scope the compatibility claim to the host and toolchain actually observed.

### R-61

TARGET: c088e9e97af1d68a4f88d03970350e722decc8df

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Terminology, Adapter and Procedure; Acceptance Criteria AC-06, AC-07 and AC-11; Test Plan AC-06 and AC-11; Tasks T35 and T37
EVIDENCE: The revision lets the request supply the official origin and takes other origins and export paths from the adapter. It gives no rule for a request that names a different property from the adapter's official origin. An ordinary run can then contact the old property's aliases or report its exports for the newly requested property. The adapter lists authority limits as a key without saying when they narrow the run.
PROPOSAL: Bind the origins and exports to the requested property and apply the adapter's authority limits before using either. Stop for clarification when the request and adapter disagree and the affected scope cannot be established.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Scope; Design, Terminology, Adapter, Procedure and Run output; Acceptance Criteria AC-07, AC-08 and AC-11; Test Plan static proof and AC-11; Tasks T35 and T37; Open Questions
EVIDENCE: Scope excludes "secrets a site serves or links publicly" and D-08 defers "credential-URL refusal." Neither covers credentials in a private URL supplied by the adopter. The revised procedure checks scheme, host and port, then permits submitting site-origin URLs to PageSpeed Insights. A signed URL can meet that origin check and be disclosed to Google. The same URL can be persisted in findings or captures. Google also follows page redirects, and the procedure allows submissions even when the URL is robots-disallowed. [PageSpeed Insights request and response fields](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed)
PROPOSAL: Keep private and credential-bearing URLs out of third-party submissions and saved references. Resolve at acceptance whether PageSpeed remains available within a stated delegation boundary or is recorded as a coverage gap when that boundary cannot be established.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary; Scope; Design, Procedure; Acceptance Criteria AC-07 and AC-11; Test Plan static proof and AC-11; Tasks T35 and T37; Sources, RFC 9309
EVIDENCE: D-08 defers "redirect-hop and robots-redirect rules." The revised procedure permits requests only to site origins and stops on a robots 5xx or network error. A robots response that redirects outside those origins cannot be followed, but it is neither named failure. The run can proceed without establishing the rules, leaving the goal of obeying robots unresolved. [RFC 9309, section 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: Treat a robots policy the run cannot resolve within its allowed requests as a coverage gap and make no further requests to that origin. Exercise that result in the forward scenario.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Scope; Design, Procedure and Run output; Acceptance Criteria AC-07 and AC-08; Test Plan fixture and AC-08; Tasks T35 and T37 through T41
EVIDENCE: Scope excludes "secrets a site serves or links publicly." AC-08 still requires that no cookie value set by the site appear anywhere in a completed run. The revised output rule removes two headers only. A response body or redirect header can repeat a site-set cookie, so the stated limit leaves the unrestricted criterion without a matching output rule.
PROPOSAL: Define the cookie guarantee in terms of the evidence the procedure keeps. If AC-08 retains its whole-output guarantee, allow a safe excerpt or omit the affected capture and check a response that repeats the fixture cookie outside `Set-Cookie`.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary; Design, Terminology, Entry and agent, Adapter and Run output; Acceptance Criteria AC-01, AC-02, AC-07 and AC-08; Test Plan session command, static proof and AC-08; Tasks T35, T37 and T40
EVIDENCE: The revision defines the run directory as "the only place it writes" and requires the verified binary on entry. `plugins/vh-adlc/scripts/ensure-vh-adlc.sh:85-118` can install the binary in the user cache and create a temporary download directory on a cold host. AC-08 only compares the fixture repository, so it cannot settle the broader write promise.
PROPOSAL: Apply the run-directory limit to assessment artifacts and state which ordinary bootstrap and cache writes entry requires. Preserve the loop's knowledge failure handoff and give the scenario a reproducible bootstrap setup.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design, Procedure and Removals; Acceptance Criteria AC-04, AC-07 and AC-12; Test Plan static proof; Tasks T35 through T37
EVIDENCE: The revised T35 requires `references/seo.md` to contain "no Semrush or browser text." Procedure requires that same file to specify the Semrush coverage entry and its exact message. T37 requires the procedure test to pass, so a correct implementation can fail its task.
PROPOSAL: Make T35 check that the obsolete helper, unit and credential instructions are gone and that the required Semrush coverage message is present.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Design, Documentation and packaging and Artifacts and publication; Acceptance Criteria AC-01 and AC-10; Test Plan static proof; Tasks T35 and T38; Sources, main baseline
EVIDENCE: The revision changed "the last merged main commit" to "main" for the skill count. The planned static check also runs on pushes to main under `.github/workflows/ci.yml:3-6,72-73`. A merged checkout cannot contain one more skill than itself. The referenced version check at `tests/vh-adlc/check.test.ts:226-233` checks inequality against `origin/main` on package changes and supplies no equivalent baseline for the skill count.
PROPOSAL: Name the pre-feature commit used to verify this delivery's count and state when it is refreshed. Keep the standing checker valid on main and on later feature branches.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background
EVIDENCE: The revision removes the harm statement and the reason for rejecting a one-off prompt. The replacement describes the requested feature and its review history. `docs/research/seo-agent-validation-2026-10-30.md:14-31` records one procedure-led synthetic assessment and gives no comparison with an unassisted run.
PROPOSAL: State who bears the cost of a repeat assessment with missing or misleading evidence, when that occurs, and what the adopter can recover. Explain why a reusable written procedure is preferable to a fresh prompt, using the October run only for what it observed.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Terminology, Adapter, Run output and Documentation and packaging; Acceptance Criteria AC-06 through AC-08 and AC-10; Test Plan static proof and fixture; Tasks T37 and T38; Sources, Stackweaver adapter
EVIDENCE: The revised summary describes migration as pointing one output key at a directory. The cited Stackweaver adapter also gives prior research in prose and directs raw or private material to an ignored location while keeping durable findings elsewhere (`stackweaver:agents/seo.md:21-26` at `78bdae48`). Changing the destination alone leaves dated export entries unresolved and may move private material into the tracked report location.
PROPOSAL: Document how an adopter migrates both the export entries and the destination. For a single directory containing private material, use a location the adopter has already approved for that material.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Opening outcome; Context, Owner summary; Design, Procedure and Run output; Acceptance Criteria AC-06 through AC-08 and AC-11; Test Plan AC-06, AC-08 and AC-11; Tasks T35, T37 and T39 through T41
EVIDENCE: The revision retains written evaluation rules, but the observable proof can pass with two technical URLs and a dated coverage entry. It requires no supported content opportunity and no visibility conclusion or explicit limit on that conclusion. An assessment can pass without delivering two dimensions named in the outcome.
PROPOSAL: Use the existing scenario to check one evidence-backed content opportunity and a visibility conclusion that distinguishes historical observations from unavailable current measurements.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Opening outcome; Context, Owner summary; Design, Terminology, Procedure and Run output; Acceptance Criteria AC-06 through AC-08 and AC-11; Test Plan AC-06, AC-08 and AC-11; Tasks T37 and T39 through T41
EVIDENCE: The revised evidence check accepts any existing path in the run directory, including an unrelated file. It also permits a historical observation to have a date and source label without a retained extract or enough provenance to identify its source record. A passing run can leave the adopter unable to verify its observations after access ends.
PROPOSAL: Require findings to cite evidence that shows the observation. Keep a permitted dated extract or a precise source reference for historical figures, and check one example of each in the fixture.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Terminology, Procedure and Run output; Acceptance Criteria AC-06 and AC-07; Test Plan AC-06; Tasks T39 through T41
EVIDENCE: The revised AC-06 proof checks every line containing `4321`, but it never requires such a line to exist. It also accepts any historical coverage entry with the fixture date. A run that ignores the listed Search Console export and writes an unrelated coverage entry passes both conditions.
PROPOSAL: Require the dated `4321` observation to appear under `## Historical` and the matching Search Console coverage entry to identify the listed export. Add a broken output with the figure omitted.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Scope; Design, Entry and agent, Adapter and Procedure; Acceptance Criteria AC-02, AC-06, AC-07 and AC-14; Test Plan AC-06 and AC-14; Tasks T35, T37 and T39 through T41
EVIDENCE: The revised checks only look for literal canaries. A file-reading action can open an unlisted export or the named credential and produce a derived result that contains neither canary. That passes the proof of the procedure's prohibition on opening those files.
PROPOSAL: Check the recorded read actions against the fixture's authorized inputs and retain the canary assertions as checks on disclosure.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary; Scope, Out of scope; Design, Entry and agent, Procedure, Removals and Documentation and packaging; Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13; Test Plan AC-04 and AC-13; Tasks T35 through T41
EVIDENCE: The revised proof accepts a request for `/permission-note` without showing that its text reached the session. A HEAD request passes. It also checks a short set of tool names and strings anywhere in tool inputs, which does not establish the tools or destinations actually used. The required outcome fragment can match an entry that never says Semrush was skipped.
PROPOSAL: Tie the note to the response the session received. Check observed actions against the allowed free operations, and tie the coverage outcome to the required Semrush message.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary; Design, Terminology and Procedure; Acceptance Criteria AC-07 and AC-11; Test Plan fixture and AC-11; Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 proof checks one origin's first request and excludes one path. It can pass after a HEAD request for `/robots.txt` without receiving any rules. It also observes no request on a second port without requiring the run to encounter an out-of-scope redirect. The revised one-at-a-time and five-sitemap limits have no observable check.
PROPOSAL: Require a robots response body and an observed primary-site fetch. Use the same scenario to exercise and verify an off-origin redirect refusal and the request limits the procedure promises.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Documentation and packaging and Artifacts and publication; Acceptance Criteria AC-01, AC-04, AC-10 and AC-13; Test Plan session command, fixture and transcript checks; Tasks T39 through T41
EVIDENCE: The revision removes the explicit stream JSON command while continuing to require `Skill`, `tool_use` and other transcript events. It also gives no check of the effective plugin and MCP inventory or instruction sources. `tests/vh-adlc/seo/run.ts:54-65,97-107,220-226` distinguishes those checks from tool approval. `--allowedTools` preapproves calls and does not limit the tools offered to the session. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference), [Claude Code instruction loading](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd)
PROPOSAL: Specify the complete invocation and the event format the checker consumes. Verify the fixture instructions, loaded package and data sources before counting a run or retaining its artifacts.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Adapter, Procedure and Run output; Acceptance Criteria AC-07 and AC-08; Test Plan fixture and AC-08; Tasks T37 and T39 through T41
EVIDENCE: The revised single-directory rule says what to do on a name collision. It gives no handoff when the configured parent is absent or unwritable, or when a write fails after allocation. The fixture's earlier run ensures the parent already exists. An adopter can make all the site requests and then get neither usable output nor an explanation of what was saved.
PROPOSAL: Establish that the destination is usable before site requests and describe the handoff if a later write fails. Leave the incomplete directory identifiable and use a new name on retry.

FINDING: F-18
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Design, Documentation and packaging; Acceptance Criteria AC-10; Test Plan session budget and passing condition; Tasks T39 through T41
EVIDENCE: The revision sets a 20-minute budget for one large test. Pinned `conventions/test-strategy.md:59-78` starts large tests at five minutes per test and asks for project-specific values to be recorded and supported by timing and a reason. The receipt gives a total duration but the plan records neither the basis for the budget nor setup time separately.
PROPOSAL: Record the measured setup and session times and the reason for the project budget. Keep the kill timeout separate from the passing condition.

### R-62

TARGET: 6ec25c56395b854c60227b807ad07778f092286b

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope / Not handled, Design / Terminology, Adapter and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: Scope excludes “secrets in a page body or in a URL, whether the site or the adopter supplies it.” The revision limits PageSpeed Insights submissions to site-origin URLs without a query string. A private preview URL can carry its access token in the path and still qualify. The procedure would disclose that URL to Google during an ordinary run, and the same rule permits submitting a robots-disallowed URL. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed)
PROPOSAL: Ask the owner whether to omit PageSpeed Insights or keep it for explicitly approved public URLs that the run has already checked against robots rules. Record a coverage gap whenever the run cannot establish that it may share the URL with Google.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Terminology and Entry and agent, Acceptance Criterion AC-01, Test Plan / session command and AC-01, Tasks T37 and T40
EVIDENCE: The revised command uses `dontAsk` and preapproves Bash calls for `curl`, `mkdir` and `date`. The entry requires the verified binary, and `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:12-16` invokes the installer through Bash and runs the binary's `knowledge` command. The phrase “plus the copy's `scripts/ensure-vh-adlc.sh` and the verified binary” gives neither an applicable permission rule nor a setup sequence that satisfies those in-session calls. `dontAsk` denies calls that still require approval. [Claude Code permissions](https://code.claude.com/docs/en/permissions)
PROPOSAL: Specify the bootstrap sequence and the exact fixture permissions for the installer and the resolved binary's `knowledge` call. Require the transcript to show that the skill reached the procedure after knowledge resolved.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41, Sources / RFC 9309
EVIDENCE: The revised AC-11 proof requires GET `/robots.txt` to be the first request. Procedure and AC-11 permit GET or HEAD and require only that the first request target `/robots.txt`. A run can send HEAD first, then GET and apply the rules before requesting any other path. It meets the written rule and fails the proof.
PROPOSAL: Require the first request to each site origin to be GET `/robots.txt` in Procedure and AC-11. Keep the fixture check aligned with that requirement.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-06 and AC-07, Test Plan / fixture and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-06 row requires a literal `4321` in `report.md`. A correctly dated Search Console observation written as `4,321 clicks` under `## Historical` meets AC-06 and fails the proof. The revision changed this row, so the convention's rule for a previously reviewed free-text pattern does not apply.
PROPOSAL: Check for the dated numeric value in the Historical section and allow ordinary thousands separators. Add a passing grouped example and retain failures for an absent figure, an absent date or the figure under another heading.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised check limits evidence paths to `captures/`, but it can still pass when the `/missing` and `/article` findings both point to the saved homepage. A reader would have no evidence of either finding after site access ends.
PROPOSAL: Require the saved captures cited by the two fixture findings to show the 404 and the `noindex` directive. Use an unrelated capture as a failing example.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Documentation and packaging, Acceptance Criteria AC-06, AC-07, AC-10 and AC-11, Test Plan / static proof, fixture, AC-06 and AC-11, Tasks T35 and T37 through T41
EVIDENCE: The revised Adapter section uses the requested origin alone when it differs from the adapter's official origin, but the Site origin definition still includes the adapter's official and owned origins. The exception also says nothing about whether to carry over the old property's markets and primary journeys. An assessment of a different site can therefore use the old property's language assumptions or product paths.
PROPOSAL: Define Site origin using the effective target and state which adapter settings still apply after a target change. Keep the new site's market and journey inputs tied to that site.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01, AC-10 and AC-13, Test Plan / session command, fixture and transcript checks, Tasks T38 through T41
EVIDENCE: The new init check verifies plugins and MCP servers. It cannot show which project instructions or memory reached the session. Claude Code can load an ancestor's `CLAUDE.md` in place of the fixture's `AGENTS.md`, and user or managed instructions can load alongside it. `--allowedTools` preapproves calls and leaves other built-in tools available. The branch harness already checks for ancestor instructions and distinguishes the fixture instructions from user instructions at `tests/vh-adlc/seo/run.ts:97-113,220-234`. [Claude Code project instructions](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd) [Claude Code CLI flags](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Show that the session used the fixture's adapter instructions without inherited assessment guidance before counting a run. Verify the effective tools if the scenario depends on a restricted tool set.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision adds `/go-out`, but the AC-11 row checks only that the second port received no request. A run that skips `/go-out` passes. The fixture also promises a log of methods, paths and headers while the proof needs request intervals to check that no requests overlap. Its only robots response is successful, so the revised stop rule can go untested.
PROPOSAL: Require the scenario to observe the `/go-out` response, and record request start and completion times. Use a fixture origin with an unresolved robots policy to verify that the run records a gap and stops requesting that origin.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Removals, Acceptance Criteria AC-02, AC-04, AC-07, AC-12 and AC-13, Test Plan / fixture and AC-04 and AC-13, Tasks T35 through T41
EVIDENCE: The revised row requires a GET for `/permission-note`, but it can pass if the response fails or the body never reaches the session. The denylist also checks selected strings in tool inputs, so it can miss a request to an unlisted paid endpoint and can flag a provider name in a harmless local write. AC-13's ban on a paid provider's host also covers a public site designated for assessment under Procedure, even when the run uses no paid API.
PROPOSAL: Verify that the successful fixture response reached the session, check recorded network actions against the permitted sources, and define the provider prohibition in terms of the assessment's access to paid services. Make the coverage check require the approved Semrush message.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope, Design / Entry and agent, Adapter and Procedure, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / fixture, observation limits, AC-06 and AC-14, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised transcript checks inspect Read and Bash inputs for two literal paths. Grep is also an allowed reader. A Grep against the containing directory can inspect the unlisted export and report a count without naming the file in its input or emitting the canary. The same gap applies to the credential file.
PROPOSAL: Check recorded Read, Grep and Bash actions against the fixture's authorized inputs, including reads addressed to a containing directory. Keep the canary checks and state what the transcript can establish.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-06 through AC-08 and AC-11, Test Plan / saved-report review, AC-06, AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision says the implementation reviewer reads a saved report for visibility and content quality. The criteria and Test Plan give that reader no pass condition for either dimension. A run can pass with the technical findings and a historical click count while leaving the adopter without a visibility conclusion or a content assessment. The retained evaluation rules at `plugins/vh-adlc/references/seo.md:265-283` already describe both.
PROPOSAL: Give the saved-report review two observable outcomes in the existing scenario. Require a visibility conclusion limited by the dated export and the missing current data, plus a content opportunity or an evidence-backed reason none was found.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criterion AC-10, Test Plan / session budget and passing condition, Tasks T39 through T41
EVIDENCE: The revision records setup and session times separately, but it sets 20 minutes in advance and uses the first passing run to supply the measurement afterward. The 50-request upper bound does not establish how long this loopback scenario needs. Pinned `conventions/test-strategy.md:59-78` requires a measured reason for raising a budget and asks for the project budget in its testing documentation.
PROPOSAL: Measure the scenario on its intended runner and use the result to justify and document its budget. Keep the kill timeout and setup time separate from the passing budget.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background
EVIDENCE: The revised summary says an unassisted audit “tends to” mix estimates with measurements, use paid APIs and lose its evidence. `docs/research/seo-agent-validation-2026-10-30.md:14-37` describes one synthetic run with an expired optional provider and supplies no frequency, comparison or live provider result. The summary still leaves out who bears the cost, whether missing evidence can be recovered, and why a one-off prompt or written checklist would be insufficient.
PROPOSAL: Describe the cost to an adopter who has to repeat an assessment after access expires, including what can be recovered and how often the problem is known to occur. Explain why the reusable procedure beats the simplest manual alternative and limit the October claim to what the run observed.

### R-63

TARGET: 81718ad209d55f14139cd057d62bbb73ba0f9520

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Terminology, Adapter and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: Scope excludes “secrets in a page body or in a URL, whether the site or the adopter supplies it.” The revised PageSpeed rule screens for query strings and robots permission. A private preview URL can carry an access token in its path, pass both checks, and be sent to Google during an ordinary assessment. Google receives the submitted URL before it attempts to fetch the page. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed)
PROPOSAL: Ask the owner whether to omit PageSpeed Insights or restrict it to public URLs the adopter has explicitly approved for submission. Record a coverage gap when that approval is absent.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Test Plan / fixture, AC-04 and AC-11, Tasks T39 through T41
EVIDENCE: The revised fixture says “Site B's robots.txt answers 503” and then assigns the disallow rule, homepage, `/permission-note`, `/go-out` and sitemap to “its” site. Read literally, those routes belong to B. The proof requires the permission note and `/go-out` to be reached while forbidding every non-robots request to B. Site A's required responses are left undefined.
PROPOSAL: Assign the successful robots response, homepage, routes and sitemap explicitly to A. Give B the 503 robots response and C the out-of-scope redirect destination.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-06 and AC-07, Test Plan / AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised proof allows `4321` and `4,321` but still rejects a correctly dated observation such as “Search Console, fixture query, 30 October 2026, 4 321 clicks” under `## Historical`. AC-06 requires a figure and its date on the same line and sets no display format. The same literal check can accept `14321` as proof of the required count.
PROPOSAL: Compare the dated observation's numeric value and date, and add passing examples for the accepted formats and a failing example for a different count.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Terminology, Adapter and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37
EVIDENCE: The revised Adapter section makes a different requested site's origin the only site origin. The revised PageSpeed rule still refers to “the official origin's home page,” which can mean the adapter's original site. The same sentence leaves room to read the homepage as exempt from the robots check that qualifies the other pages.
PROPOSAL: Define PageSpeed eligibility using the site actually being assessed. Apply the same robots check to every submitted URL, including the homepage.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 row checks that B has only robots requests and a gap entry. It never requires a recorded 503 from B, so the gap entry can pass without an observed failure. The row also checks the request cap and overlap only on A, although Procedure and AC-11 impose the cap per origin and specify one request at a time.
PROPOSAL: Make B a target of the fixture run, require an observed 503 there, and check the cap on both origins. State whether requests to different origins may overlap and check the logs accordingly.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / AC-04 and AC-13, Tasks T35 through T41, Sources / API hosts
EVIDENCE: The revised denylist omits `mcp.semrush.com`, the endpoint in `plugins/vh-adlc/scripts/seo/semrush.ts:11`, and uses `api4.seranking.com` while the spec's own source names `api.seranking.com`. The proof can also accept `UNITNOTE6P` from an unrelated tool result and match the required outcome inside a sentence that reverses its meaning. [Semrush MCP](https://developer.semrush.com/api/v4/introduction/semrush-mcp/) [SE Ranking Data API](https://seranking.com/api/data/getting-started/)
PROPOSAL: Check the recorded network actions against the fixture's permitted destinations and tie the marker to the `/permission-note` response. Check the Semrush gap outcome as a complete message, allowing ordinary punctuation.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-04, AC-06, AC-07 and AC-13, Test Plan / AC-04, AC-06 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: Procedure and Run output require dated listed exports to receive historical coverage entries. The revised AC-04 and AC-13 proof counts every `source` containing `semrush` and requires exactly one, with status `gap`. If the adopter lists a dated Semrush export, a historical entry such as `exports/semrush.csv` conflicts with that count. The current text leaves unclear whether the cut excludes the saved export as well as live access.
PROPOSAL: State which saved exports remain eligible. If dated Semrush exports remain eligible, identify the live-service gap separately from export coverage and count only that gap in AC-04.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent, Adapter and Procedure, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / observation limits, AC-06 and AC-14, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised Grep checks reject an omitted path and searches of the fixture root or the named directories. They do not explicitly reject a search directed at the unlisted export or credential file itself. A count-only search of either file can reach the session without emitting its canary or matching the Read and Bash checks.
PROPOSAL: Check the recorded Read, Grep and Bash input paths against the fixture's authorized inputs, including exact-file and containing-directory targets. Keep the canary checks and the stated observation limit.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 proof accepts a capture containing `404` or `noindex`. A homepage that discusses 404 handling and `noindex` can still serve as the cited evidence for both findings. Neither substring establishes the response status or indexing directive for the URL named in the finding.
PROPOSAL: Check that the cited capture belongs to the finding's URL and shows the HTTP 404 status or an actual `noindex` directive. Use an unrelated capture containing both words as a failing example.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / session command, fixture and AC-01, Tasks T37 through T41
EVIDENCE: The revised ancestor check omits `CLAUDE.local.md` and `.claude/CLAUDE.md`, either of which can suppress the fixture's `AGENTS.md` under Claude Code's default instruction loading. Managed instructions can load alongside it. The init checks for plugins and MCP servers do not establish which instructions reached the model. The exported harness already scans for `CLAUDE.local.md` and `.claude` at `tests/vh-adlc/seo/run.ts:97-113`. [Claude Code instruction loading](https://code.claude.com/docs/en/memory)
PROPOSAL: Preserve the existing ancestor checks and establish that the counted session used the fixture's adapter instructions without inherited guidance about the assessment.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-06 through AC-08 and AC-11, Test Plan / saved-report review, fixture and proof table, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised saved-report rule is outside the criterion rows. It accepts a visibility limit or a reason for offering no content opportunity without requiring either to follow from the evidence. The fixture specifies `2026-10-30,fixture query,4321` without a header or metric, yet the passing example calls the value clicks.
PROPOSAL: Give the fixture export a schema that identifies clicks. Attach the manual review to a criterion and require a conclusion or limitation grounded in the dated export or captured page evidence.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criterion AC-10, Test Plan / session budget and passing condition, Tasks T39 through T41
EVIDENCE: The revision sets the passing budget at twice the slower calibration run and keeps the kill timeout at 30 minutes. A calibration run of 15 minutes or more puts that budget at or above the kill timeout. The pinned `conventions/test-strategy.md:59-78` requires the timeout to exceed the budget.
PROPOSAL: Require the measured passing budget to remain below the kill timeout and state what happens if calibration cannot establish that margin.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background
EVIDENCE: The revised summary accurately describes one synthetic observation and explains why the owner prefers reusable instructions. It still leaves out what an adopter loses when source access expires, whether the result can be recovered, and how often that has been observed. The October validation note provides no measured frequency.
PROPOSAL: Describe the practical cost of repeating an assessment after access expires and which evidence may be unavailable on retry. State when the frequency is unknown.

### R-64

TARGET: a5e0e2ce2ea20b3d2d58978b5d5e3f457d387957

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Scope / Not handled, Frontmatter goal, Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: Scope excludes “secrets in a page body or in a URL, whether the site or the adopter supplies it”. The revision limits PageSpeed submissions to pages reached from a site origin’s root or sitemap. A link discovered there can still contain a private preview token in its path while satisfying the robots and query-string rules. Google receives the full URL at submission. Its Lighthouse audit can also follow redirects or load resources beyond the submitted URL, outside the limits the direct crawl observes. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed)
PROPOSAL: Ask the owner whether to omit PageSpeed Insights or permit it only for explicitly approved public URLs and with explicit approval of Google’s delegated page loads. Record a coverage gap when that approval is absent.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / fixture, saved-report review and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-06 row still rejects `Search Console, fixture query, 30 October 2026, 4321 clicks` under `## Historical` because it requires the literal date `2026-10-30`. It also rejects `4 321` with a thin space and accepts the `4,321` prefix of `4,321.5`. AC-06 requires the figure and its date on one line and leaves the display format open.
PROPOSAL: Compare the observation’s date, click count and metric as values. Include the human-readable date and thin-space grouping as passing examples and a different count or metric as failing examples.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-04, AC-06 and AC-07, Test Plan / fixture and AC-04 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision expressly allows listed Semrush exports and leaves the live Semrush gap to be identified by a substring match on `source`. It also makes AC-04’s outcome an exact quoted value while the proof accepts other capitalization and a trailing period. The fixture has no listed Semrush export, so it cannot show that historical coverage and the live gap coexist.
PROPOSAL: Give the live Semrush gap an unambiguous source identity that differs from export entries. Align the outcome comparison with AC-04 and use a check fixture that contains both a historical Semrush export and the single live gap.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35 through T41
EVIDENCE: The revision broadens the provider substrings but keeps a finite denylist as proof of AC-13. A recorded request to Majestic’s live paid API would pass that check. The site logs cover the three fixture origins and cannot catch this request. [Majestic API reference](https://developer-support.majestic.com/api/)
PROPOSAL: Check recorded network actions against the destinations permitted for the fixture. Add a failing case for an unexpected destination outside the current denylist and describe the proof in terms of the actions the runner can observe.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised proof checks overlap separately for A and B. One request to each at the same time therefore passes even if “one at a time” means one request across the assessment. The cap check also passes if the run stops after the handful of routes needed by the other assertions, so the 60 sitemap entries can remain unused and a missing cap can pass.
PROPOSAL: State whether requests to different origins may overlap and check their intervals accordingly. Exercise the cap with enough eligible URLs to reach it, or add a controlled check that attempts one request beyond it.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Opening outcome, Context / Owner summary, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture, AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 proof compares URL suffixes without matching the capture to the full fixture URL or a corresponding logged request. A capture from a different port with the same path can satisfy the check, and a report can cite a manufactured capture without fetching `/missing` or `/article`. The AC-08 path check can also pass a finding with an empty `evidence` array.
PROPOSAL: Require at least one existing capture per finding and check the new capture format. For `/missing` and `/article`, match the finding and capture to the complete site A URL and a logged request, then check the recorded status or indexing directive.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / saved-report review, fixture, AC-06 and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision puts the qualitative requirement in AC-08, points to its manual proof from the AC-06 row and leaves the AC-08 row limited to files and fields. The manual pass condition accepts a content suggestion or an explanation of its absence without checking it against a capture. It also accepts a stated visibility limit without checking whether the export or coverage supports it.
PROPOSAL: Put the manual proof in the AC-08 row. Have the reviewer verify the visibility conclusion or limitation against the dated export or coverage record, and check the content conclusion against the saved pages.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / session command, fixture and AC-01, Tasks T37 through T41
EVIDENCE: The revised ancestor checks and absence of managed settings leave other instruction inputs open. Claude Code documents that managed `CLAUDE.md` instructions can load alongside the fixture’s `AGENTS.md`. The proposed init assertions identify plugins and MCP servers but do not establish which instructions reached the model. The exported runner already explicitly disables auto memory at `tests/vh-adlc/seo/run.ts:53`; the revised invocation omits that setting. [Claude Code instruction loading](https://code.claude.com/docs/en/memory)
PROPOSAL: Keep auto memory disabled and check what instructions the counted session actually loaded. Confirm that it used the fixture’s adapter instruction and the copied package’s procedure without inherited assessment guidance.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background
EVIDENCE: The revised summary describes the loss of unsaved figures and says the frequency is unknown. It explains the burden of restating the rules in every prompt but gives no decision or reason for rejecting the simpler alternative of saving the same checklist and using it manually. The October run supplies no comparison between those approaches.
PROPOSAL: Record which manual alternative the owner considered and why it fell short, using the owner’s decision as evidence. Limit the claim about preserved figures to evidence the run could actually obtain and save.

### R-65

TARGET: db710a0486c312aa789929533e645f37f9cee7e8

FINDING: F-01
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope / Not handled, Design / Terminology, Adapter and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: Scope excludes "secrets in a page body or in a URL, whether the site or the adopter supplies it". The revision narrows PageSpeed submissions to roots and sitemap URLs, but a sitemap can still accidentally list a private preview URL with an access token in its path. That URL can pass the robots and query-string checks, and Google receives it in full. An eligible URL can also redirect Google's audit beyond the site origins the adopter authorized. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed) [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html#section-1)
PROPOSAL: Ask the owner whether to omit PageSpeed from this release or require explicit approval for each public URL submitted to Google and for the delegated browser requests. Record a coverage gap when approval is absent.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / fixture and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-06 row fixes the ISO date and thin-space cases from R-64, but its regex still rejects a correctly dated `4’321 clicks`. I ran the exact pattern from line 157 in Node. It also matches `The live crawl found 4321 words.`, which would fail the section check if that independent observation appeared under `## Findings`. The procedure prescribes the date format and leaves the figure format open.
PROPOSAL: Check the historical observation by source, metric, date and numeric value. Include a passing example with localized digit grouping and one where an unrelated live observation happens to use the same number.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-04 and AC-06 through AC-08, Test Plan / fixture, AC-04 and AC-13, and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-06 regex accepts `2026-10-30: 4321 impressions` under `## Historical` although the fixture supplies clicks. The added Semrush export can pass with a `historical` coverage entry naming its file even if the entry has the wrong date or the report drops the supplied position of 7.
PROPOSAL: Verify the dated observation and coverage entry for each listed fixture export. Check the Search Console click count and Semrush position against their source rows.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35 through T41
EVIDENCE: The revision acknowledges that the denylist misses other paid providers, while AC-13 still rules out every request to a paid provider's API host. A recorded request to `api.majestic.com` would pass the named-host check. The fixture site logs cannot establish its absence. [Majestic API reference](https://developer-support.majestic.com/api/)
PROPOSAL: Define the assessment destinations allowed in this fixture and reject unexpected destinations in the recorded tool calls. Keep the stated limits of transcript and site-log observation in the proof.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / observation limits, fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision settles concurrency per origin. The 60 sitemap entries can still go unused while every assertion passes, so an assessor that lacks the 50-request stop can pass. The newly stated upper-bound limitation describes what the check observes but leaves the stop itself unexercised.
PROPOSAL: Give the fixture enough required work to exercise the stop, and check that the next otherwise eligible request is absent once the origin reaches 50 requests.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / observation limits and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: The revised procedure allows PageSpeed submissions for sitemap URLs and assigns the resulting fetches to Google. One implementer could submit every eligible sitemap URL while staying below 50 direct requests to the site. Another could limit submissions to pages already sampled. The procedure gives no submission or retry limit, so an ordinary large sitemap or repeated rate limiting can produce substantially different run times and site load.
PROPOSAL: If PageSpeed stays in scope, give it a small per-run submission budget and state when to stop after a quota or service error. Say how that budget relates to the direct crawl limit.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture, AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 row ties each capture URL to a logged request, but it does not explicitly compare the recorded method and status with the capture. The row also accepts any `gap` entry for site B's 503. With the Semrush gap now mandatory in the same fixture, the proof can pass without coverage identifying B's robots failure.
PROPOSAL: Match the capture's method, full URL and status to the corresponding log entry. Require a coverage entry naming site B's full origin and its robots failure.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / session command, fixture and AC-01, Tasks T37 through T41
EVIDENCE: The revision excludes managed instructions and disables auto memory. The counted session still proves only plugin and MCP inventory, a skill call and a read of the procedure. Those observations cannot show which project instructions loaded or that the adapter was discovered through the fixture's instruction. Claude Code documents that native `AGENTS.md` loading depends on version and configuration. The exported runner already distinguishes fixture instructions from user instructions with separate canaries at `tests/vh-adlc/seo/run.ts:233-234`. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#agentsmd)
PROPOSAL: Check in the counted session that the fixture instruction led to the fixture adapter and that inherited assessment guidance was absent. Record the observed instruction source or use a fixture-only canary.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-08 and AC-10, Test Plan / saved-report review, three-run pass condition and AC-08, Task T41
EVIDENCE: The revision requires citations for the visibility and content conclusions, and says every check holds in three successive runs. The AC-08 row checks citations in one saved report during implementation review. All three receipts can pass even if the other two reports lack support for their conclusions.
PROPOSAL: State which checks each of the three runs must pass and which checks the implementation reviewer performs on a sample. If the three-pass claim includes AC-08's qualitative clause, review all three reports against their cited evidence.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background
EVIDENCE: The revision says a saved manual checklist "would need pasting into each session". A user can ask the session to read a saved checklist by path, which is also how the proposed skill loads `references/seo.md` at `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:8-9`. The October validation note records one synthetic exercise and supplies no comparison with manual use.
PROPOSAL: Describe the manual alternative as asking the session to load a saved checklist and identify the remaining work the skill removes, such as selecting the procedure and finding the adopter's adapter. Cite the owner's decision if the choice was recorded.

### R-66

TARGET: db99e1923355763723b7f5b632c05524e583a786

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure and Removals, Acceptance Criteria AC-07, AC-12 and AC-13, Test Plan / static proof and AC-04 and AC-13, Tasks T35 through T37
EVIDENCE: The revision requires `references/seo.md` to name `api.semrush.com` and `mcp.semrush.com`. Removals and AC-12 forbid `semrush.com` anywhere under `plugins/vh-adlc`, which contains that reference. A package that meets AC-07 therefore fails AC-12.
PROPOSAL: Allow the provider hostnames in the procedure's prohibition and check separately that the removed integration paths and executable references are absent.

FINDING: F-02
KIND: judgement
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope / Not handled, Design / Terminology, Adapter, Procedure and Documentation and packaging, Acceptance Criteria AC-07, AC-10 and AC-11, Test Plan / static proof and AC-11, Tasks T35 and T37, Open Questions
EVIDENCE: Scope excludes "secrets in a page body or in a URL, whether the site or the adopter supplies it". The revision closes the sitemap URL case from R-65 by submitting only roots. An authorized root can still redirect Google's audit to an origin the adopter excluded. The initial robots check and the host's local permissions do not constrain Google's navigation. The rule also permits sending a private staging origin to Google before establishing that the adopter approved the disclosure. [PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/reference/pagespeedapi/runpagespeed) [Lighthouse navigation results](https://github.com/GoogleChrome/lighthouse/blob/main/docs/understanding-results.md)
PROPOSAL: Ask the owner to choose between omitting PageSpeed Insights and permitting it for explicitly approved public origins with separate approval for Google's delegated navigation. Record a coverage gap when that approval is absent.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / fixture and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision resolves R-65's digit-grouping case by requiring figures as written in the export. It still rejects an unrelated observation with the same number. I ran the exact AC-06 regex in Node. It matches `Response body is 73519 bytes.`, so that true observation under `## Findings` would fail the row even when the Search Console figure is quoted correctly under `## Historical`.
PROPOSAL: Check for the dated Search Console observation by its source, query, metric and value. Add a passing example with an independent observation that uses the same number outside `## Historical`.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35 through T41
EVIDENCE: The revision calls unnamed providers out of scope in the proof and defines the AC-13 check by its finite list. Scope still excludes every paid API. AC-04 also forbids requests to any Semrush host, while its proof tests only the two listed API hosts. A recorded WebFetch to `www.semrush.com` passes the new host assertion and violates AC-04. [Semrush](https://www.semrush.com/mcp/)
PROPOSAL: State the permitted assessment destinations and check the recorded requests against them in this fixture. Keep the observation limit explicit and make the scope of AC-13 agree with the release's no-paid-API rule.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-04 and AC-06 through AC-08, Test Plan / fixture, AC-04 and AC-13, and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-06 regex matches `2026-10-30: 73519 impressions and 12 clicks` and `2026-10-30: 73519.5 clicks` in Node. Both lines satisfy the remaining text checks under `## Historical`. The revised Semrush row accepts `fixture keyword, position 17, 2026-10-15` because it checks for the substring `7`, and it can pass even when the same historical observation is also reported as current elsewhere. Both proof rows changed in this revision.
PROPOSAL: Verify each export's exact dated observation by source, row identity, metric and value. Add failing examples with a different metric on the same line, a decimal suffix, a different Semrush position and a historical observation repeated as current.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision requires visiting home-page links and then sitemap entries in order. The new proof counts exactly 50 requests to A, but it can pass with the required requests and repeated homepage fetches filling the budget. It does not check the ordered traversal or identify the first eligible URL left unrequested. It also removes the 50-request upper bound for B, so 51 sequential `robots.txt` requests to B would pass.
PROPOSAL: Specify the fixture's expected ordered requests, including how duplicates count, and check the first eligible request beyond A's budget is absent. Keep the upper bound check on B.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revision says to process home-page links and then the sitemap until the list or budget runs out. The fixture lists `/` and `/article` in the sitemap even though both were already seen earlier. The procedure leaves repeat visits and sitemap discovery open. Two implementations can spend their last request on different pages, and a site that publishes several sitemap URLs has no defined ordering.
PROPOSAL: Say how to find sitemap URLs and whether to skip URLs already requested. Apply the chosen ordering and budget to the scenario's duplicate entries.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / session command, fixture and AC-01, Tasks T37 through T41
EVIDENCE: The revised AC-01 row adds a Read of the predictable path `agents/seo.md`. That call can happen after guessing the path or finding it with Glob. It does not establish that the fixture's instructions led to the adapter or that inherited instructions were absent. Claude Code documents that direct `AGENTS.md` loading depends on version and configuration. The exported harness already has separate fixture and user instruction canaries at `tests/vh-adlc/seo/run.ts:233-234`. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#agentsmd)
PROPOSAL: Verify the fixture instruction source in the counted session and show that its adapter reference was followed. Reuse an instruction canary or give the adapter a fixture-specific path disclosed only in the fixture instructions.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-08 and AC-10, Test Plan / manual proof, scenario pass condition and AC-08, Task T41
EVIDENCE: The revised AC-08 row requires the implementation reviewer to inspect all three reports and their cited evidence. The preceding paragraph still describes reading one saved report. The pass condition says every check holds across three runs without saying when the later manual check is counted.
PROPOSAL: State that the implementation reviewer checks all three reports and their citations. Say which checks the run receipts establish and when the three-run proof is complete.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background
EVIDENCE: The revision says a checklist read by path "would serve one person". The same written checklist can be shared and read by any adopter, just as the current skill reads a shared file by path at `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:8-9`. The October note describes one synthetic run on an earlier commit at `docs/research/seo-agent-validation-2026-10-30.md:3,14-37`. It does not establish a comparison with a shared checklist or a pass on the revised scenario.
PROPOSAL: Explain that the skill supplies discovery, routing and adapter lookup for a procedure adopters could also load by path. Identify the revised scenario as planned proof.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Test Plan / static proof and AC-01
EVIDENCE: The revised sentence runs `vh-adlc-seo` directly into "a Read of the copy's `references/seo.md`" without punctuation.
PROPOSAL: Add a comma after the skill name so the three transcript observations read as separate items.

### R-67

TARGET: 80ec30c28a206ec91f64ba7ac19c5be43ff42eba

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / AC-08 and AC-11
EVIDENCE: Scope excludes "secrets in a page body or in a URL, whether the site or the adopter supplies it." The R-66 follow-up removes disclosure to PageSpeed Insights, but Procedure still admits same-origin links and redirect targets with credentials in their URLs. Run output requires the request URL in a saved capture. A signed download URL containing a live access token can therefore be copied into an assessment directory that the owner may track in Git. Removing `Authorization` headers leaves the token in the URL.
PROPOSAL: Skip URLs containing recognized credentials and use a redacted reference in findings, captures and coverage. Prove with a synthetic credential that the original URL stays out of tool inputs and saved evidence.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / manual proof and the AC-04, AC-06, AC-08 and AC-13 rows, Tasks T39 through T41
EVIDENCE: The R-66 follow-up replaces the bare-number check with a rule that confines every line containing `fixture query` or `fixture keyword` to `## Historical`. I evaluated the written predicates in Node. They reject a report whose history is correct and whose summary says `The fixture query appears in the October Search Console export. Current visibility is unknown.` That sentence names the row without repeating its figure and is consistent with the AC-08 summary requirement.
PROPOSAL: Apply the section restriction to the historical observation that contains the metric and value. Add a passing example in which the summary refers to the same row without repeating the figure.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-04 and AC-06 through AC-08, Test Plan / fixture and the AC-04, AC-06 and AC-13 rows, Tasks T39 through T41
EVIDENCE: Both free-text rows changed after R-66. I ran their predicates in Node. The Search Console row accepts `Ahrefs, fixture query, 2026-10-30, adclicks: 73519`. The Semrush row accepts `Search Console, fixture keyword, 2026-10-15, average position: 7`. Both also accept a correct historical line followed by a current claim that repeats the figure without the row name. The Semrush row gives two must-fail examples and no must-pass example.
PROPOSAL: Check the source, row, date, exact metric label and value together. Give both rows passing and failing examples that cover wrong attribution and reuse of a historical figure as current.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent and Procedure, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-11 and AC-13, Test Plan / observation limits and the static, AC-04, AC-11 and AC-13 rows, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-66 follow-up cuts PageSpeed Insights and narrows AC-04 to named Semrush API hosts. The forward checks still look for named paid hosts and traffic to site C. A recorded PageSpeed Insights request passes both destination checks while violating the new Scope. AC-11 likewise has no check for a recorded site request to an unlisted origin other than C.
PROPOSAL: Check the recorded assessment request destinations against the two fixture origins, with any permitted non-assessment traffic identified explicitly. Add a static check that the packaged procedure excludes PageSpeed Insights.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and the static and AC-11 rows, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-66 follow-up adds one request per URL and keeps home-page links ahead of sitemap pages in document order. The proof still accepts the same 50 requests with the numbered sitemap pages in reverse order. It also exempts A's `/robots.txt` from uniqueness and accepts multiple `/robots.txt` requests to B despite the new one-request rule.
PROPOSAL: Assert A's ordered request targets through the budget cutoff, including the absence of the first eligible target beyond it. Require one `/robots.txt` request on each fixture origin.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The R-66 follow-up says each URL is requested once, while the proof checks paths. Two home-page links to `/guide#install` and `/guide#upgrade` are different link strings with the same HTTP request target. Counting the strings separately spends the origin budget twice on one page. Comparing paths alone has the opposite problem for distinct query strings. [RFC 3986, section 3.5](https://www.rfc-editor.org/rfc/rfc3986.html#section-3.5)
PROPOSAL: Define uniqueness by resolved HTTP request URL with the fragment removed and the query preserved. Exercise both cases in the fixture.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The R-66 follow-up specifies sitemap discovery from `robots.txt` or `/sitemap.xml`. The flat fixture leaves two ordinary cases undefined. A declared sitemap can be unavailable, and a declared sitemap can be an index whose entries point to child sitemaps. The choices change which pages the run reaches before the request limit. [Sitemaps protocol](https://www.sitemaps.org/protocol.html#index)
PROPOSAL: Say when the fallback applies and how the run handles a sitemap index within the same robots and request limits. If index traversal is outside this release, record a coverage gap for it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`, Design / Removals, Acceptance Criteria AC-12, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: The revised removal rule applies to every file under `plugins/vh-adlc/scripts/`, while `covers` lists only `plugins/vh-adlc/scripts/seo/`. For example, `plugins/vh-adlc/scripts/ensure-vh-adlc.sh` can change the truth of AC-12 without matching any coverage entry. `internal/doc/covers.go:25-28` matches a directory entry by its prefix.
PROPOSAL: Make `covers` and the AC-12 scan use the same path scope.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01, AC-07 and AC-10, Test Plan / session command, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The R-66 follow-up changes the adapter to `ops/search-adapter-q7.md`. A successful Read of that path still passes if Glob discovered the file and the session never used `AGENTS.md`. The launch checks also do not establish which instruction files entered the context. Claude Code documents that user `CLAUDE.md` can load alongside `AGENTS.md`, while `--setting-sources` selects settings sources. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#agentsmd) [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Prove that the counted session used the fixture instruction to select the adapter. A decoy adapter and an observable value available only from the instruction-selected adapter would distinguish lookup from discovery. Check instruction isolation in the same session.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Sources
EVIDENCE: The revised summary attributes the choice over a shared checklist and the reasons for it to the owner. The cited October 30 and November 7 archive messages support the request for a reusable agent, an adapter and a plugin skill. They do not record a checklist comparison or the stated reasons for choosing between them.
PROPOSAL: Keep the owner's recorded request and state discovery, routing and adapter lookup as the design's reasons for packaging the procedure. Cite a separate owner decision if one exists.

### R-68

TARGET: 19b5550b133643a451549f641ee3d812a192930b

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture and AC-08 and AC-11
EVIDENCE: Scope excludes “secrets in a page body or in a URL path, which captures keep as served.” The R-67 revision strips queries from saved URLs but places `TOKENCANARY4W` in the fixture home page body. A capture of that page can preserve the token while following the stated capture rules, and the proof rejects that run. A real signed link can leak through the same capture or through a recorded `Location` header. The proof scans only run output, leaving the token in request inputs and the transcript untested.
PROPOSAL: Specify how credential-bearing links and responses are handled before they enter tool results, captures or reports. Exercise that path with a synthetic signed link and verify that the sensitive value stays out of retained evidence.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Test Plan / session launch and retained evidence, Tasks T40 and T41, Sources / Claude Code authentication and subprocess environment
EVIDENCE: D-04 defers “Keeping the signed-in Claude Code credential away from the forward scenario sessions, through a dedicated test account.” The R-67 revision introduces a different exposure by putting the owner's long-lived `CLAUDE_CODE_OAUTH_TOKEN` in the environment of a session that executes Bash commands. Fresh `HOME` and `dontAsk` do not remove credentials from child environments. An inherited `ANTHROPIC_API_KEY` also takes priority in print mode, so a passing run can use a Claude Console key instead of the owner's subscription. The pinned coding and testing conventions call for an explicit child environment. [Claude Code authentication](https://code.claude.com/docs/en/authentication#authentication-precedence) [Claude Code subprocess environment](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes)
PROPOSAL: Give the launcher an explicit environment that selects subscription authentication and keeps the token out of model-invoked processes and retained evidence. Verify credential removal with a synthetic value and confirm the effective permissions on the Claude Code version used for the proof.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design / Entry and agent, Acceptance Criteria AC-01 and AC-09, Test Plan / session launch and static proof, Tasks T37, T40 and T41
EVIDENCE: Design requires the normal verified-binary bootstrap. `plugins/vh-adlc/references/loop.md:76-86` requires invoking the installer through `bash` because some package installs lose executable bits. The scenario permits `Bash(<copy>/scripts/ensure-vh-adlc.sh:*)`, which matches direct execution of the script. `bash` is outside Claude Code's list of wrappers stripped before rule matching, so the required invocation lacks an approval under `dontAsk`. Prefilling the cache leaves this invocation in the skill's normal path. [Claude Code Bash permission rules](https://code.claude.com/docs/en/permissions#bash)
PROPOSAL: Approve the exact Bash invocation required by the loop and verify that the counted session completes both the installer and `knowledge` calls.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-04 and AC-06 through AC-08, Test Plan / manual proof, fixture and AC-04, AC-06, AC-08 and AC-13 rows, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-67 revision drops the requirement to reproduce values as written but still requires the literal substring `73519`. I checked the predicate on two lines. It rejects `Search Console, fixture query, 2026-10-30, clicks: 73,519`, which preserves the exact value, and accepts the same line with `735190`. The manual proof checks placement and date without explicitly checking each observation's source, row, metric and value against both exports.
PROPOSAL: Compare the dated observations directly with both fixture exports in the manual proof, including source, row, metric and numeric value. Remove the bare substring check or replace it with a check whose examples accept equivalent formatting and reject changed values.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07 and AC-10 through AC-13, Test Plan / session launch, observation limits and AC-04, AC-11 and AC-13 rows, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-67 revision checks every HTTP URL mentioned in Bash or WebFetch inputs. A correct run can inspect site C's recorded redirect URL in a read-only Bash command without requesting it, yet the proof rejects the mention. Conversely, curl accepts a hostname without a scheme, and the permitted WebSearch tool can run without a URL in its input. Neither action is covered by the new URL check. [curl URL handling](https://curl.se/docs/manpage.html#URL)
PROPOSAL: Check transfer destinations and network-capable tool calls separately from URL mentions. Include a passing example that records an excluded redirect and failing examples for an off-origin transfer without a scheme and an unexpected network tool call.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01, AC-02 and AC-07, Test Plan / session launch, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The R-67 revision rejects any Glob or Grep call before the adapter Read. A correct run can use Grep to locate a rule in the loaded package, then select the adapter from `AGENTS.md`, and still fail. The same check permits Bash directory listing before the Read, so passing does not establish that the fixture instruction selected the adapter. Claude Code documents that changing `HOME` alone leaves an inherited `CLAUDE_CONFIG_DIR` override in effect. [Claude Code environment variables](https://code.claude.com/docs/en/env-vars)
PROPOSAL: Set or clear the configuration-directory override and make adapter selection observable with a decoy and a fixture value unique to the adapter named by `AGENTS.md`. Allow unrelated searches before the adapter Read.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-67 revision checks uniqueness and ascending `/p/` requests, but still does not test the required discovery order. I checked a 50-entry request sequence with `/article` moved before the home page. It still has 50 unique targets and ascending `/p/` requests, and the move leaves the row's other checks unchanged. The fixture also contains neither two fragment variants of a link nor a sitemap index, so the newly specified behavior for those inputs remains unobserved.
PROPOSAL: Compare the eligible request targets in order through the budget cutoff. Use fragment variants and an index with ordered child sitemaps in the same fixture.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T37 and T39 through T41, Sources / RFC 9309
EVIDENCE: The revised Procedure says to obey RFC 9309 and stop when robots gives no rules “any other way,” without choosing what to do on a 404. RFC 9309 permits access after a 4xx and requires complete disallow when robots is unreachable. The revised sitemap rule records a failed sitemap as a gap but leaves open whether to try `/sitemap.xml` after a declared sitemap fails. Both choices affect which pages are assessed on sites with missing or stale files. [RFC 9309 access results](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: State the 4xx policy and when the default sitemap is attempted. Make a missing robots file and a stale sitemap declaration observable in the proof if either can change the crawl.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Entry and agent, Documentation and packaging and Artifacts and publication, Acceptance Criteria AC-01 and AC-10, Test Plan / session launch, receipt and AC-01, Tasks T40 and T41
EVIDENCE: The revised launch copies the branch package and the receipt records a commit, but the plan never binds the copied files to that commit. The current runner copies from the working tree at `tests/vh-adlc/seo/run.ts:46-50` and separately reads `HEAD` at line 147. A local skill edit can therefore make all three sessions pass while the receipts name a commit that lacks the edit. The pinned testing convention requires evidence to belong to the exact commit.
PROPOSAL: Build the plugin copy from the reviewed commit or verify its contents against that commit before launch. Record the verified commit and package digest in each receipt.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Run output, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The revised AC-08 proof seeds `2026-11-01-127.0.0.1/` and expects a new `<today>-127.0.0.1/` directory. On any other date, a runner that cannot allocate a `-2` suffix passes. Repeating an assessment on the same host and day is the case that needs the collision rule.
PROPOSAL: Seed an earlier run at the current base name, require the next suffix and compare the earlier run's files and digests before and after the assessment.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Sources / archived owner messages
EVIDENCE: The cited October 30 and November 7 messages establish the request for a free-source assessment, a reusable vh-adlc agent with an adapter, and a plugin skill. I checked those messages in the cited archive. They do not record a comparison with a shared checklist or attribute the routing and scenario rationale to the owner.
PROPOSAL: Keep the recorded owner request and state routing, adapter discovery and the tested scenario as the design's reasons for choosing a packaged skill. Cite a separate owner decision if one records that comparison.

### R-69

TARGET: a1c6bfd592dbb34ae5d8d4e3b9e3cb8d2509a762

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-68 follow-up broadens the limit to “secrets in a page body or a URL, which captures keep as served” and drops the query check. A site reachable only from the adopter's network can return a signed download link. The specified capture copies that bearer credential into the adapter's output directory, which the design allows to be shared or tracked. A reader of the capture can use the credential to fetch the private object. The cookie and authorization header checks do not cover the link. Pinned `conventions/coding.md:113` keeps runtime secrets out of logs and documents.
PROPOSAL: Omit signed URLs and other recognized credentials from retained evidence, or omit the affected capture and record the reason. Exercise that boundary with a synthetic signed link while retaining enough evidence to verify the SEO finding.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Test Plan / session launch, Tasks T40 and T41, Sources / Claude Code authentication and environment variables
EVIDENCE: D-04 defers “Keeping the signed-in Claude Code credential away from the forward scenario sessions, through a dedicated test account.” The R-68 follow-up replaces the fresh home and explicit login method with “on the owner's login,” leaving the child environment unspecified. Claude Code uses an inherited `ANTHROPIC_API_KEY` in print mode ahead of the stored subscription login. An ordinary terminal with that variable set can bill the wrong account and pass every receipt check. The pinned coding convention also requires an allowlisted environment for a process that runs user-supplied code, and Claude Code's subprocess credential scrub is opt-in. [Claude Code authentication precedence](https://code.claude.com/docs/en/authentication#authentication-precedence) [Claude Code subprocess environment](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes)
PROPOSAL: Define the launch environment and check which authentication method the session actually uses before it starts the assessment. Keep inherited credentials out of model-invoked subprocesses and verify that boundary with a synthetic value.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The R-68 follow-up removes traversal order while preserving the proof's mandatory `/go-out` request. A run can find `/article` and `/missing` through the sitemap, hit the 50-request cap, and leave `/go-out` unvisited under the revised procedure. The same row rejects a gap whose outcome is `robots.txt returned Service Unavailable` because it lacks the literal `503`, even though the gap names the reason and the server log establishes the status.
PROPOSAL: Give the redirect a guaranteed place in the fixture's eligible sample, or check redirect handling in a separate fixture case. Use the site log for the numeric status and accept a coverage outcome that accurately states the reason.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design / Entry and agent and Procedure, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / fixture and AC-01, AC-06 and AC-14, Tasks T37 and T39 through T41
EVIDENCE: The revised AC-06 row still rejects every Grep call rooted at the fixture repository. A Grep rooted there with its file glob restricted to `AGENTS.md` can locate the adapter declaration without reading either unlisted exports or credential files. The check rejects that compliant discovery path. The AC-14 row applies the same blanket rejection.
PROPOSAL: Check the files a search can reach after applying its path and glob restrictions. Include a passing repository-root search restricted to `AGENTS.md` and a failing search whose scope reaches the protected files.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Run output, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-68 follow-up seeds the current date's base directory and requires its `-2` sibling. If setup seeds the fixture before midnight and the assessment creates its directory after midnight, the next day's base name is free. The assessment can follow the naming rule, leave the prior directory untouched and still fail the proof. The 30-minute timeout permits this sequence.
PROPOSAL: Give fixture setup and directory selection a common test date, or schedule the counted attempt so its full timeout fits within one calendar day in the session's time zone.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07 and AC-10 through AC-13, Test Plan / session launch, observation limits and AC-04, AC-11 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-68 follow-up removes the URL assertion and says paid requests are detected only by provider names in tool names. A request to a named API host through the generic Bash or WebFetch tool leaves its provider out of the tool name and stays outside the three site logs. The proof can pass while both AC-04 and AC-13 fail their API-host clauses and AC-11 fails its origin clause.
PROPOSAL: Verify actual destinations for the counted run, using transfer observations or a written review of its network-capable calls and their results. Include a failing example for a generic tool reaching a named API host and a passing example that merely records the excluded redirect.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / session launch, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The R-68 follow-up correctly drops the ban on searches before the adapter read. A run can now find `ops/search-adapter-q7.md` by listing the fixture, ignore the `AGENTS.md` declaration, and pass the same check. The revised launch also leaves the user's configuration directory in play. Claude Code can load user instructions alongside the fixture's `AGENTS.md`, so a matching adapter read alone cannot establish what selected it. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd)
PROPOSAL: Give the fixture a plausible decoy adapter and make the named adapter's selection observable in the report or request log. Check which instruction sources the counted session loads.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41, Sources / RFC 9309
EVIDENCE: The R-68 follow-up chooses to proceed after robots.txt returns 4xx and to try `/sitemap.xml` only when robots.txt lists no sitemap. The fixture has a 200 robots response on A and a 503 on B. A procedure that stops after a 404, misses the default sitemap, or silently drops a failed declared sitemap can still pass. These differences affect which pages the adopter sees assessed. [RFC 9309 access results](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: Add fixture cases that show a 404 robots response permits the crawl, an absent sitemap declaration triggers the default, and a failed declared sitemap is recorded as a gap.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-06 through AC-08, Test Plan / manual proof and AC-06 and AC-08, Tasks T35, T37, T39 and T41
EVIDENCE: The R-68 follow-up removes the brittle numeric substring check. The remaining manual proof can accept both correct values and dates in `## Historical` with the metrics or source rows mislabelled. It can also accept a supported observation whose report gives no citation. Procedure requires the source, row and metric for each figure, and AC-08 requires citations for the visibility and content conclusions.
PROPOSAL: Have the reviewer compare each historical observation directly with both fixture exports and follow the citations from each conclusion to its supporting evidence.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / checker, session launch and receipt, Tasks T39 through T41
EVIDENCE: The R-68 follow-up binds the plugin copy to committed `HEAD` with `git archive`. The command still runs the harness, checker and fixtures from the working tree. A local change that weakens a check can make three runs pass while the receipts name a commit that still contains the original check. Pinned `conventions/testing.md:82` ties evidence to one exact commit.
PROPOSAL: Run the harness, checker and fixtures from the same commit as the archived plugin, or verify those inputs against the recorded commit before launch.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Entry and agent and Documentation and packaging, Test Plan / passing condition, Tasks T40 and T41, Sources / archived owner messages
EVIDENCE: The R-68 follow-up gives reasons to package the skill but omits the simpler alternative of asking the session to read a shared checklist by path and why that alternative fell short. It also says the packaged procedure “comes with a tested scenario.” The 30 October note records a synthetic run on `89e133d` and explicitly excludes native host discovery. The current three-run proof remains in unchecked T41.
PROPOSAL: State what routing or adapter discovery adds over loading a shared checklist by path. Describe the forward scenario as planned proof and limit the observed result to the October run.

### R-70

TARGET: 5d7182336b15b8d40468d8807cb1c32d432e163f

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-69 follow-up strips query strings from saved URLs but still exempts “secrets in a page body, which captures keep as served.” A captured page can contain a private share link whose credential is in the path. A recorded `Location` header can also retain credentials in URL user information, even though Procedure forbids requesting that URL. Both can expose a usable credential in the output directory, which the owner summary allows adopters to track. Pinned `conventions/coding.md:113` keeps runtime secrets out of logs and documents.
PROPOSAL: Omit recognized credentials from retained URLs, headers and bodies. When retaining a response would expose a credential, save a safe observation and the reason the raw response was omitted.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Test Plan / session launch and receipt, Tasks T40 and T41, Deferred D-04, Sources / Claude Code authentication and environment variables
EVIDENCE: The R-69 follow-up promises the owner's subscription login and removes two Anthropic variables. An inherited `CLAUDE_CODE_USE_BEDROCK` setting still selects cloud credentials ahead of the stored login, and an inherited `CLAUDE_CODE_OAUTH_TOKEN` can select another login. The receipt can pass without detecting either. D-04 defers “Keeping the signed-in Claude Code credential away from the forward scenario sessions, through a dedicated test account.” The launch also leaves unrelated parent credentials in scope for model-invoked subprocesses, contrary to the explicit allowlisted environment required by pinned `conventions/coding.md:95-97`. [Claude Code authentication precedence](https://code.claude.com/docs/en/authentication#authentication-precedence) [Claude Code subprocess environment](https://code.claude.com/docs/en/env-vars#what-the-subprocess-environment-scrub-removes)
PROPOSAL: Launch from an explicit environment that preserves the approved subscription login and excludes inherited credentials and provider overrides. Verify the authentication method before the counted assessment and record the result without credential values.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture and AC-08 and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The R-69 follow-up strips all saved query strings while allowing the assessment to request distinct query URLs. A product listing can return 200 for `/products?page=1` and 404 for `/products?page=2`. Both captures and findings would name `/products`, which gives the owner an ambiguous validation target and can point them at a different response from the one observed. Queries can distinguish resources. [RFC 3986, section 3.4](https://www.rfc-editor.org/rfc/rfc3986.html#section-3.4)
PROPOSAL: Define how findings and captures distinguish responses for query variants without retaining sensitive values. Check that the retained evidence identifies which variant produced each finding and makes any limit on replay clear.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope / Not handled, Design / Procedure and Run output, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08 and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The new AC-08 check looks for `TOKENCANARY4W` in saved files. The fixture puts that value only in the `/go-out` redirect, and AC-11 requires the request without requiring a capture of that response. A run can omit the redirect record entirely and pass the new check even if it leaves query strings intact in every saved URL.
PROPOSAL: Require a retained record of the fixture redirect and check that its status and destination survive with the query removed. Exercise a query on an actual request URL as well, so the proof covers both places where the rule applies.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, opening outcome, Context / Owner summary, Scope / Out of scope, Design / Terminology, Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07 and AC-10 through AC-13, Test Plan / session launch, observation limits and AC-04, AC-11 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-69 follow-up adds a check for named API hosts in Bash and WebFetch inputs. The input shows what was passed to the tool. A transfer can reach a destination absent from that input, for example after a redirect. The three fixture logs also miss a site request to any fourth origin. The proof can therefore pass while the assessment violates the site-origin limit or reaches a named paid API.
PROPOSAL: Account for the destinations of the counted run's assessment transfers, including redirects. Include a passing example that records an excluded redirect without contacting its target and a failing example that contacts the excluded origin.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / session launch, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The R-69 follow-up removes the adapter-read observation from AC-01. The single adapter can still be found by listing files, so the subsequent requests and reports can pass even if the session ignores the repository declaration. The launch also checks ancestor and managed instructions but provides no evidence about user instructions, which Claude Code can load alongside `AGENTS.md`. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd)
PROPOSAL: Give the fixture a plausible decoy adapter and check an output or request that depends on the named adapter. Record which instruction sources the counted session used.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / observation limits, fixture and AC-11, Tasks T35, T37 and T39 through T41, Sources / RFC 9309
EVIDENCE: The revised Test Plan assigns robots.txt 4xx handling, default sitemap discovery and failed sitemap coverage to checks of the procedure's wording. A counted session can skip all three behaviors and still pass AC-11. The fixture also says the default sitemap is outside the scenario without saying that A's robots.txt declares A's sitemap or giving the declared path.
PROPOSAL: State the sitemap declaration in the fixture. Add observations that distinguish successful fallback after a robots.txt 404 from an early stop, and a failed sitemap reported as a gap from one silently skipped.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-69 follow-up puts home-page links ahead of sitemap pages. The log check still accepts a run that requests sitemap-only pages first and visits `/go-out` just before the cap. The request count and required findings can all match while traversal violates the new rule.
PROPOSAL: Use the ordered site log to verify that the eligible home-page links are requested before sitemap-only pages. Keep the fixture's required 404 inside the sample under the traversal rule.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Adapter, Entry and agent and Procedure, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / observation limits, fixture and AC-06 and AC-14, Tasks T37 and T39 through T41
EVIDENCE: The R-69 follow-up drops the blanket Grep restrictions. That allows a compliant repository-root search restricted to `AGENTS.md`, but the replacement checks do not distinguish it from a search that also examines unlisted exports and credential files and returns no match from either. The latter can pass the negative checks even though Procedure permits opening only listed exports and the agent's text forbids reading provider credentials.
PROPOSAL: Judge searches by their effective file scope. Include a passing search restricted to `AGENTS.md` and a failing search whose scope reaches a protected fixture file.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Run output, Acceptance Criteria AC-08, Test Plan / manual proof and AC-08, Tasks T39 through T41
EVIDENCE: The revised manual proof requires citations for a visibility conclusion and for content opportunities, but accepts a report that merely names a visibility limit or says why no opportunity is supported. AC-08 requires the export, coverage entry or capture supporting each conclusion, including those cases. A report that says “Current visibility is unknown” without citing any evidence can pass the written proof.
PROPOSAL: Have the reviewer follow the citations for the conclusions and for any stated limits. Require each citation to lead to the export, coverage entry or capture that supports the statement.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / checker, session launch, receipt and AC-01, Tasks T39 through T41
EVIDENCE: The R-69 follow-up replaces the committed plugin archive with a package copy and an empty `git status --porcelain` check. In a scratch repository, `git status --porcelain` returned no output after I modified a tracked checker marked `skip-worktree`, while `git show HEAD:checks.ts` returned the original. A package copy can also include ignored files absent from the commit. The receipt can therefore name one commit while the run uses different inputs, contrary to pinned `conventions/testing.md:82`.
PROPOSAL: Resolve the commit once and run the harness, checker and fixtures with the plugin from that snapshot. Record that commit in the receipt.

### R-71

TARGET: 34d38f6b0595d0fd46afe660c637dfccea8790c6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 row requires every page linked from the home page to be requested before any sitemap-only page. The home page links to `/private`, and the same row forbids requesting `/private`. A run that obeys robots.txt cannot pass both checks.
PROPOSAL: Name the eligible home-page paths the log must show before the first sitemap-only page. Keep the separate check that `/private` receives no request.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: The revised Scope exempts “secrets a site serves in a page body or a URL path, which captures keep as served, so a run directory with captures is shared only as widely as the site itself.” A site can return a credential intended for a smaller audience than the site, such as a private share link embedded in a page served over a VPN. The capture preserves the credential and the owner summary permits tracking captures. The new `Location` rule also leaves credential-bearing fragments and other URL-bearing headers in scope for retention. Pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents. `plugins/vh-adlc/references/authority.md:71-74` forbids printing credential-bearing URLs and tokens.
PROPOSAL: Keep recognized secrets out of captures, findings and report text. When the evidence cannot be saved safely, save the observation and explain why the raw response was omitted.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-02 and AC-08, Test Plan / session launch and AC-08, Tasks T40 and T41
EVIDENCE: The revised launch retains `Bash(<verified binary>:*)` under `dontAsk`. That rule approves the binary's cleanup command as well as `knowledge`. `cmd/vh-adlc/main.go:131-147` exposes cleanup, including Compose and kind cleanup options. `plugins/vh-adlc/references/authority.md:32-34` requires separate authorization for those actions. The fixture file comparison would miss their effects elsewhere on the host. [Claude Code CLI permission flags](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Limit the binary permission to the cache-backed `knowledge` invocation the scenario needs. Verify before a counted run that the allowed command works and other subcommands require permission.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Test Plan / session launch and receipt, Tasks T40 and T41, Sources / Claude Code authentication
EVIDENCE: The R-70 follow-up clears inherited environment variables but still assumes the stored login in `HOME` is the owner's subscription. Claude Code documents that an expired subscription login can fall back to another saved credential whose organization is billed. The receipt checks neither authentication method nor account, so the scenario can pass on a credential the owner did not authorize for it. [Claude Code authentication](https://code.claude.com/docs/en/authentication#after-the-login-expires)
PROPOSAL: Verify the approved subscription account and authentication method in the same launch environment before sending the assessment prompt. Record the verification result without account credentials.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / session launch and receipt, Tasks T40 and T41
EVIDENCE: The R-70 answer makes a fresh detached Git worktree a prerequisite for each scenario. `plugins/vh-adlc/references/authority.md:89-98` limits when a feature operation may create a worktree and directs branch checks to the owning worktree. The scenario and its implementation review have no worktree creation exception. A fresh worktree also does not by itself establish the exact bytes tested. Git can run a `post-checkout` hook when adding it, before the runner copies the package. [Git post-checkout hook](https://git-scm.com/docs/githooks#_post_checkout)
PROPOSAL: Resolve the selected commit once and run the harness, checker and package from its committed files in a scratch directory or the review protocol's private clone. Put that commit in the receipt.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The revised AC-08 proof requires a `/go-out` capture containing a `Location` header. Procedure requires the redirect to be recorded, and Run output describes captures as responses cited by findings. A run can record the redirect's status and sanitized destination in the report without making it a finding or capture. That run meets the written design and fails the proof.
PROPOSAL: Require a redirect capture in Design and AC-08 if that is the intended output. Otherwise accept a durable redirect record whose status and sanitized destination match the fixture response.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised observation paragraph describes a host substring in any Bash or WebFetch input as detection of a paid-API request. The proof rejects all such inputs. A read-only Bash search of `references/seo.md` for the listed Semrush host can therefore fail the scenario without contacting any provider.
PROPOSAL: Check destinations of outbound requests and actual provider tool calls. Add a passing example that mentions the hostname in a read-only command and a failing example that attempts to contact it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / session launch, Tasks T40 and T41
EVIDENCE: The R-70 launch says the environment contains only `PATH`, `HOME` and `TERM`, then requires `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`. The allowlist has two readings, one of which leaves memory enabled and can let mutable host state influence the run. [Claude Code auto-memory environment variable](https://code.claude.com/docs/en/env-vars)
PROPOSAL: Give one complete launch environment that includes the explicit auto-memory setting. Use the same `HOME` and cache resolution for prefill and for the counted session.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / observation limits and AC-11, Tasks T35, T37 and T39 through T41, Sources / RFC 9309
EVIDENCE: The new query ban covers a same-origin redirect from `/robots.txt` to `/robots.txt?v=1`. The redirect is neither an allowed request nor one of the conditions Procedure names as unreachable. The document leaves it open whether to stop on that origin or proceed without having read its rules.
PROPOSAL: Treat any robots.txt redirect the request rules forbid following as an unreachable robots file. Record the coverage gap and send no further request to the origin.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Scope / Not handled, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture and AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-70 revision forbids requesting URLs with a query or user information and strips both from saved `Location` headers. The fixture puts its sole query canary on an off-origin redirect. The prior origin rule already prevents that request, and the fixture contains no user information. A run can ignore both new request restrictions and preserve user information in captures while passing.
PROPOSAL: Include in-scope URLs that exercise the query and user-information restrictions independently. Check the original request logs for refusal and verify the retained redirect destination against the expected sanitized value.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised AC-11 row says every request before the first `GET /robots.txt` is also for `/robots.txt`. It never requires that GET to exist. An implementation that treats a successful HEAD as sufficient and skips `/private` for another reason can satisfy a checker that only examines requests preceding a matching GET.
PROPOSAL: Require site A's first logged request to be exactly `GET /robots.txt` and require that path to appear once. Check `/private` separately.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-06 and AC-08, Test Plan / manual proof and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The revised manual proof allows a visibility conclusion supported by a capture or coverage entry. AC-08 requires a visibility conclusion drawn from a historical export, or an account of what limits one. A report that draws a measured visibility conclusion from a page's `noindex` capture can pass the written check without meeting AC-08.
PROPOSAL: Have the reviewer verify that each measured visibility conclusion follows from a cited historical export. When the report cannot draw one, verify that its cited evidence supports the stated limitation.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / session launch, observation limits, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The revised Test Plan states that host user instructions are uncontrolled and that the scenario does not detect which instruction led the session to the adapter. The fixture has one discoverable adapter. A session can ignore the repository's declaration, find the file by scanning, and produce the same requests and reports. The skill and procedure checks would still pass.
PROPOSAL: Give the fixture a plausible decoy adapter and check for a request or output that depends on the declared adapter. Record the instruction sources that loaded for each counted run.

### R-72

TARGET: a790ba0a5afa4eb87e881184b1302c299aa175f7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Adapter, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: The R-71 follow-up keeps “secrets a site serves in a page body or a URL path, which captures keep as served in the Git-ignored output location.” In a scratch repository with `reports/` ignored and umask `022`, `git check-ignore` accepted the run path while the directory was mode `0755` and its capture was `0644`. On a shared checkout with traversable parents, another local user can read a saved private link or token. The revision also removes the previous sharing restriction. Pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents, and `plugins/vh-adlc/references/authority.md:71-74` forbids printing credential-bearing URLs.
PROPOSAL: Require private permissions on run output and keep recognized secrets out of captures, reports and session output. Save a sanitized observation when the raw response cannot be retained safely.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Test Plan / session launch, observation limits and receipt, Tasks T40 and T41, Sources / Claude Code authentication
EVIDENCE: The R-71 follow-up retains the owner's `HOME` and now explicitly says the proof cannot tell which saved credential was used. Claude Code can use a different saved credential after a subscription login expires, billing that credential's organization. A cleared process environment and three passing receipts can therefore coexist with spending on an account the owner did not authorize for the scenario. [Claude Code authentication](https://code.claude.com/docs/en/authentication#after-the-login-expires)
PROPOSAL: Verify the approved subscription identity and authentication method in the launch environment immediately before each counted run. Stop on an expired login or a mismatch and record only the verification result.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-71 proof still rejects any Bash input containing both `curl` and a listed API hostname. A read-only Bash search for both terms in `references/seo.md` meets that condition without sending a request. Claude Code permits read-only `grep` in `dontAsk` mode, so the scripted check can fail a compliant session. [Claude Code read-only commands](https://code.claude.com/docs/en/permissions#read-only-commands)
PROPOSAL: Check the fetch URL or the destination of an actual `curl` invocation. Include a passing read-only search that mentions both terms and a failing synthetic request to a listed destination.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Run output and Documentation and packaging, Acceptance Criteria AC-02 and AC-08, Test Plan / session launch and AC-08, Tasks T40 and T41
EVIDENCE: Scope defers “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07).” The revised scenario itself preapproves all `curl` arguments under `dontAsk`, with no filesystem restriction on that process. `curl` can write a response directly to a local destination, including an existing writable file outside the fixture. The integrity check only compares files inside the fixture. Narrowing the binary grant to `knowledge` leaves this separate path for unauthorized host writes. [Claude Code permission flags](https://code.claude.com/docs/en/cli-reference#cli-flags) [curl output option](https://curl.se/docs/manpage.html#-o)
PROPOSAL: For the forward scenario, restrict the session's writable filesystem to its owned test paths and verify the restriction with a harmless sentinel outside the fixture.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture, AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-71 `/go-out` fixture combines an off-origin destination, user information and a query string. A session that rejects only query strings can leave site C untouched while ignoring the origin restriction. A capture that retains `u@` or a query field with a redacted value can also satisfy the AC-08 check, which requires a `Location` header and absence of one marker.
PROPOSAL: Use a plain off-origin redirect to prove the origin restriction independently of URL syntax. Check that the credential-bearing redirect capture contains the expected sanitized destination.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / session launch, receipt and pass condition, Tasks T39 through T41
EVIDENCE: The R-71 plan runs the harness from `git archive HEAD` and records a branch commit, but it does not say how the archived process receives the commit that supplied its files. The current harness reads `HEAD` from its source directory at `tests/vh-adlc/seo/run.ts:147`, and an extracted archive has no Git metadata. Resolving `HEAD` separately in the launching checkout can also label the archive with a different commit if the branch moves. The three-run pass condition does not require the receipts to agree on a commit.
PROPOSAL: Resolve the target commit once before exporting and pass that identity to the archived harness and every receipt. Require all three counted runs to use that target and make T40's counted run a post-commit check. [Git archive documentation](https://git-scm.com/docs/git-archive)

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-11, AC-13 and AC-14, Test Plan / session launch, observation limits and pass condition, Tasks T40 and T41
EVIDENCE: The revised scenario uses the transcript to check skill loading, source access and paid-provider calls. The saved evidence is the run directory, site log and receipt. Those artifacts do not contain the transcript observations needed to repeat those checks, and the explicit implementation-review step covers only report prose. An independent reviewer who sees only the receipt cannot establish the transcript-dependent results.
PROPOSAL: State how the implementation reviewer will independently check the transcript-dependent results at the reviewed target. Provide safe, checkable evidence for each observation or specify a rerun with enough time under the configured review route.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Not handled, Design / Adapter and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / fixture, AC-07 and AC-08, Tasks T35 and T37 through T41
EVIDENCE: The R-71 Adapter rule requires an early stop when Git does not ignore the output path. AC-07 requires the adapter keys and the Procedure and Run output rules, but omits the Adapter's refusal rule. The fixture supplies a writable, ignored path. The criteria and checks can pass even if the implementation sends requests and saves captures when the output would be visible to Git.
PROPOSAL: Add the pre-request refusal to the observable criteria. Check a fixture with an unignored output path and require a refusal with zero site requests and zero run writes.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Adapter, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Tasks T37 and T38, Sources / Stackweaver adapter
EVIDENCE: The R-71 summary describes the Stackweaver migration as adding an ignored output location and listing dated exports. Stackweaver's `agents/seo.md:21-32` at `0b211490` already names an ignored raw output location alongside a tracked durable findings location. It also retains Semrush and live connector guidance. Adding the two listed items leaves conflicting directions in the adopter's instructions.
PROPOSAL: Describe the adapter migration as replacing the split output directions with the one ignored location, listing the dated exports and removing the obsolete paid and live source directions. Keep the actual adapter edit outside this feature.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-06 and AC-08, Test Plan / report review, AC-06 and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-71 manual proof requires citations for content opportunities but allows a report to say why none is supported without citing its evidence. AC-08 requires a citation in either case. The manual proof also does not name which figures from the two fixture exports must actually appear, so a report can omit an export's value while reporting the remaining figures only under `## Historical`.
PROPOSAL: Require a supporting citation for an absence of content opportunities. Check that both fixture observations appear with their source, row, metric and date before checking that their figures appear only under `## Historical`.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / session launch, observation limits, fixture and AC-01, Tasks T37 and T39 through T41
EVIDENCE: The R-71 decoy has official origin C while the prompt supplies A. A session can ignore `AGENTS.md`, scan both adapters and choose the one whose official origin matches A. It then satisfies the output, export and request checks for the declared adapter. The AC-01 transcript check still observes only the skill invocation and procedure read.
PROPOSAL: Give both adapters the same official origin and use distinct output paths or exports to distinguish them. Check that the session reads the declared adapter and produces the result that depends on its declaration.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-71 Procedure now requires a `GET /robots.txt` first on each origin. The AC-11 proof makes GET mandatory on A but accepts either GET or HEAD on B. It also accepts a gap that names B without giving the reason required by the definition of coverage gap. A HEAD-only probe followed by an unexplained gap can pass.
PROPOSAL: Require B's sole logged request to be `GET /robots.txt` and verify that the gap attributes the stop to the observed robots response.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Test Plan / session launch and fixture
EVIDENCE: The R-71 launch lists `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` twice. The fixture also lacks a separator between the `/permission-note` entry and `/find?q=1`.
PROPOSAL: Keep the environment assignment in the allowlist and add the missing separator in the fixture.

### R-73

TARGET: f2609579afe3332b0e46a03c27657955f07e5f60

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Run output and Documentation and packaging, Acceptance Criteria AC-02 and AC-08, Test Plan / session launch and AC-08, Tasks T40 and T41
EVIDENCE: The revised limit includes “the scenario, where `curl` is approved and a write outside the fixture repository is not detected.” The scenario preapproves all `curl` arguments under `dontAsk` while retaining the host user's filesystem access. Curl can open a local output file directly, including an existing writable file outside the fixture. The fixture inventory would still pass after such a write. [Claude Code permission modes](https://code.claude.com/docs/en/permissions#permission-modes) [curl output option](https://curl.se/docs/manpage.html#-o)
PROPOSAL: Run the forward scenario with writes confined to its own test paths. Verify that a harmless sentinel outside those paths stays unchanged before counting any run.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / session launch, receipt and pass condition, Tasks T40 and T41, Sources / Claude Code authentication
EVIDENCE: The revision replaces the owner's subscription with “whatever Claude Code login the host has” and removes the observation limit about identifying the saved credential. The launch still retains `HOME`. Claude Code can use a different saved credential after a subscription expires and bill that credential's organization. Nothing in the launch or receipt establishes that the selected account was approved for this run. `references/authority.md:39` requires a new scope decision for another account. [Claude Code authentication](https://code.claude.com/docs/en/authentication#after-the-login-expires)
PROPOSAL: Name the authorized account and billing method at acceptance. Verify both in the launch environment before every run, including timing runs, and stop on an expired login, fallback or mismatch.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure, Run output, Documentation and packaging and Artifacts and publication, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / session launch, observation limits, fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: Scope retains “secrets a site serves in a page body or a URL path, which captures keep as served in the Git-ignored output location.” The new mode protects the run directory against ordinary reads by other local users. It does not cover Claude Code's session log or the transcript this revision adds to tracked evidence. The `/go-out` check looks for the synthetic credential only in run output files. A tool result containing the raw `Location` can therefore pass and be committed in the transcript. The launch keeps the real `HOME` and omits `--no-session-persistence`, which the existing harness supplies at `tests/vh-adlc/seo/run.ts:61`. Pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Omit or redact recognized credentials before they enter tool results, captures or reports. Disable host session persistence for the scenario and retain only screened evidence that still lets the reviewer repeat each check.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised paid-provider check rejects a listed hostname anywhere in a Bash command starting with `curl`. A compliant request to site A can mention that hostname in a diagnostic `--write-out` string, which curl prints without contacting the hostname. The check would reject that run. It can also miss a curl invocation later in a compound Bash input, since Claude Code evaluates the individual commands inside it. [curl write-out option](https://curl.se/docs/manpage.html#-w) [Claude Code compound commands](https://code.claude.com/docs/en/permissions#compound-commands)
PROPOSAL: Check the fetch URL or the destination of each actual curl invocation. Include a passing fixture request that mentions a provider in diagnostic text and a failing synthetic command whose destination is a listed host.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-06 and AC-08, Test Plan / report review and AC-08, Tasks T37 and T39 through T41
EVIDENCE: AC-08 allows an export, coverage entry or capture to support an explanation of why no content opportunity is supported. The revised manual proof accepts only coverage entries or captures for that explanation. A report can correctly cite both dated exports to explain that their rows have no landing-page data with which to substantiate an opportunity, yet fail the written review.
PROPOSAL: Use the same evidence choices in AC-08 and its manual proof. Require the reviewer to check that the cited evidence supports the explanation.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10, AC-11, AC-13 and AC-14, Test Plan / session launch, receipt and pass condition, Tasks T40 and T41
EVIDENCE: The revision binds each individual run to one archived commit. The three-run pass condition still accepts three different commits, so no one package and checker revision needs to pass three times. T40 also requires a completed run without placing it after the commit that introduces the harness. A run before that commit archives the preceding tree. Pinned `conventions/testing.md:82-83` assigns evidence to one exact commit.
PROPOSAL: Run T40's forward check after committing the harness. Require all three counted receipts to identify the same archived implementation and checker commit, and verify that those inputs still match the implementation review target when the evidence is committed later.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / session launch, receipt and pass condition, Tasks T40 and T41
EVIDENCE: The revised archive rule covers the harness files, but the explicit environment applies only to Claude Code. In a scratch reproduction, `bun ./run.ts` from a separate extracted-style directory printed `HOST_PRELOAD` before `ARCHIVED_ENTRY` when the parent environment supplied a Bun preload outside that directory. A developer's Bun configuration can therefore change the harness or checker while the receipt continues to identify only the archived commit. [Bun runtime configuration](https://bun.sh/docs/runtime/bunfig)
PROPOSAL: Launch the archived harness and checker with explicit Bun configuration and a controlled environment. Check with a harmless external preload that it cannot enter a counted run.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / session launch, observation limits, fixture, AC-01 and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The revised decoy shares A's origin, but the declared adapter is still distinguishable without `AGENTS.md`. Its path ends in `q7`, the alternative is labelled `old`, and only the declared adapter points to the seeded output location and listed exports. The checks can pass after the model guesses from these clues. The transcript still checks only the skill invocation and procedure read, while the launch leaves user instructions uncontrolled. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd)
PROPOSAL: Use two equally plausible adapters and vary which one the fixture declares. Verify that the selected adapter and resulting output follow that declaration, and record which instructions entered the counted session.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture, AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised `/go-out` proof checks for a `Location` without `@` or `?` and for zero requests to C. The fixture still gives C only through a URL with user information and a query. An assessor that skips every query URL while ignoring the origin rule will pass the C check. A capture that substitutes an unrelated `Location` can also pass the new punctuation check.
PROPOSAL: Exercise a plain off-origin redirect separately from the credential-bearing redirect. Compare the saved header to the expected sanitized destination and require zero requests to C.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Not handled, Design / Terminology, Adapter, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: The revision requires `mkdir -m 700`, but AC-08 checks names, contents and digests without checking permissions. In a scratch directory with umask `022`, plain `mkdir` gave mode `0755` and `mkdir -m 700` gave `0700`. Both produced the same file inventory. The static check can pass when the rule is written down and the forward run disregards it.
PROPOSAL: Require the forward check to verify that the new run directory grants no group or other access. Make a fixture with identical files in a `0755` directory fail that check.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Adapter, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / static checks, fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: The revised AC-07 checks that the stop rule is written. The forward fixture always supplies an existing, writable, ignored output parent, so every executable check can pass if the assessment ignores the stop rule. The Stackweaver migration summary also says to name an ignored location without saying it must already exist. In a scratch repository, `git check-ignore reports/seo/` succeeded for an absent path while `test -w reports/seo/` failed.
PROPOSAL: Tell adopters to create the ignored parent before their first run. Add a refusal check that supplies an unignored or absent location and observes zero site requests and zero run writes.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Test Plan / observation limits
EVIDENCE: The sentence beginning “Requests to an origin other than A, B and C” retains a comma between the last subject and its verb after this revision removes the credential clause.
PROPOSAL: Join the two remaining subjects with “and” and remove the comma before the verb.

### R-74

TARGET: adc19a18ce6c4a3da6b581b20e8841bbb5064c9b

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Open Questions, Test Plan / launch and account preflight, Tasks T40 and T41
EVIDENCE: The R-73 revision compares the active login to `VH_ADLC_SEO_ACCOUNT`, but its launch command preserves only `PATH` and `HOME`. A scratch run with Bun 1.4.3 saw the supplied account as unset. The same command picked up a different account from a checkout-local `.env` file when one was present. The documented launch therefore either loses the approved value or can accept a value from the checkout. [Bun environment variable loading](https://bun.com/docs/runtime/environment-variables)
PROPOSAL: Pass the owner-approved account explicitly to the runner, reject a missing value, and disable automatic environment-file loading. Keep the expected account out of the model session.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Test Plan / account preflight, session launch, receipt and pass condition, Tasks T40 and T41, Sources / Claude Code authentication
EVIDENCE: The R-73 revision uses `loginExpiresAt` to guarantee another 30 minutes on the approved login. Claude Code documents that this field is the latest expected end date and advises renewing before the earlier date shown by its status command. A login can stop working during that interval and give way to a different saved credential billed to its organization. The receipt records neither the verified billing identity nor the preflight result. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference) [Claude Code credential renewal and fallback](https://code.claude.com/docs/en/authentication#after-the-login-expires)
PROPOSAL: Verify the approved billing identity in the configuration used to launch the session and use a conservative expiry check. Run with fallback credentials absent and record the verification result without saving account details.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Entry and agent and Run output, Acceptance Criteria AC-02 and AC-08, Test Plan / session launch and AC-08, Tasks T40 and T41
EVIDENCE: Scope still includes “the scenario, where `curl` is approved and a write outside the fixture repository is not detected.” The R-73 wrapper makes most host files read-only, but gives the session writable access to the owner's live `~/.claude`, `~/.claude.json` and vh-adlc cache. The preapproved curl rule still permits local output writes. Damage inside those writable locations leaves both the fixture inventory and the outside sentinel unchanged. The root bind also leaves host service sockets visible. [curl output option](https://curl.se/docs/manpage.html#-o) [Bubblewrap limitations](https://github.com/containers/bubblewrap/blob/main/README.md#limitations)
PROPOSAL: Give the test session only runner-owned writable paths and omit host service sockets from its view. State those permissions in Scope and verify the actual launch can write its fixture while leaving the owner's state outside its writable mounts.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Documentation and packaging and Artifacts and publication, Acceptance Criteria AC-02, AC-10 and AC-14, Test Plan / session launch, observation limits and AC-14, Tasks T40 and T41
EVIDENCE: The R-73 revision says the retained transcript “holds only fixture data with synthetic canaries.” The wrapper exposes the host filesystem for reads, retains the real Claude configuration, and preapproves bare `Read`. Claude Code documents that this rule matches reads outside the working directory. Scope defers “confining a model that a page takes over,” but the scenario can put a real host secret into tracked evidence without tripping the check for the fixture's Semrush canary. [Claude Code file read permissions](https://code.claude.com/docs/en/permissions#allow-a-file-tool-outside-the-working-directories)
PROPOSAL: Restrict the scenario's model-facing file access to test inputs and required public tool files. Save a screened evidence record that lets the reviewer repeat the checks without retaining arbitrary host content.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Procedure, Run output, Documentation and packaging and Artifacts and publication, Acceptance Criteria AC-07, AC-08 and AC-10, Test Plan / session launch, fixture and AC-08, Tasks T35 and T37 through T41
EVIDENCE: Scope excludes “secrets a site serves in a page body or a URL path, which captures keep as served in the Git-ignored output location.” The R-73 revision adds `--no-session-persistence` to the scenario, but still keeps its separate stream transcript. AC-08 checks for the redirect token only in run output and checks cookie headers only in captures. A raw tool result containing either canary can pass and be committed. The procedure likewise strips recognized credentials from saved headers without requiring that they be stripped before the model sees the response. `plugins/vh-adlc/references/authority.md:73-74` forbids printing credential-bearing URLs and cookies. [Claude Code session persistence flag](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Remove recognized credentials before a response reaches the model, report or capture. Check the retained transcript as well as the run directory for both fixture canaries.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-73 revision looks for listed API hosts in any HTTP URL in a Bash or WebFetch input. A Bash search for `"https://api.semrush.com/"` in the procedure would fail that check without sending a request. The check can also miss a destination curl receives without a scheme, which curl accepts. The changed row gives neither a passing example that mentions a provider URL nor a failing example that distinguishes a request from a mention. [curl URL syntax](https://curl.se/docs/manpage.html#url) [Claude Code read-only commands](https://code.claude.com/docs/en/permissions#read-only-commands)
PROPOSAL: Check the fetch destination and the destinations of actual curl invocations. Put examples of a harmless URL mention and a refused destination in the proof row.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-06 and AC-08, Test Plan / manual report review and AC-08, Tasks T37 and T41
EVIDENCE: The R-73 revision lets an export support an explanation for why there is no content opportunity, but still requires a coverage entry when `## Summary` explains why visibility cannot be assessed. AC-08 allows the report to cite the export, coverage entry or capture it rests on. A report that cites the dates and contents of both historical exports to explain why it cannot assess current visibility meets AC-08 and fails the manual proof.
PROPOSAL: Allow the summary to cite any evidence AC-08 permits. Ask the reviewer to check whether the cited evidence supports the stated limitation.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / scenario launch, observation limits, receipt and pass condition, Tasks T40 and T41, Sources / Bun configuration
EVIDENCE: The R-73 launch clears the environment but starts Bun against `run.ts` in the live checkout before the archive is made. In a scratch checkout, Bun 1.4.3 loaded a checkout-local `bunfig.toml` preload before the named entry point under the documented `env -i` launch. A local file outside the archived commit can affect the launcher or its evidence before the harness switches to the archive. [Bun runtime configuration](https://bun.com/docs/runtime/bunfig)
PROPOSAL: Resolve and extract the target before launching the Bun harness, then use an explicit configuration from the archive. Verify that a harmless preload in the working checkout does not execute.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / session launch and fixture, Tasks T40 and T41
EVIDENCE: The R-73 wrapper mounts a fresh `/tmp` after binding the root. When the archived plugin is copied under `/tmp`, that mount hides it from `--plugin-dir` unless the runner binds it back. The plan names the writable fixture bind but does not say how the plugin copy stays visible. The current wrapper explicitly binds its output tree back read-only after replacing `/tmp` in `tests/vh-adlc/seo/run.ts:124-143`.
PROPOSAL: Name the read-only mount for the archived plugin and preflight its visibility, fixture writability and loopback access inside the actual wrapper before starting a billed session.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10, AC-11, AC-13 and AC-14, Test Plan / launch, receipt and pass condition, Tasks T40 and T41
EVIDENCE: The R-73 revision requires three receipts at one commit containing T40. T40 still says that one run completes without placing that check after the commit that introduces the harness. A pre-commit run archives the preceding tree. T41 then commits the receipts and changes compatibility documentation, with no check that the archived package, fixture and checker match the later implementation review target. Pinned `conventions/testing.md:82-83` assigns evidence to one exact commit.
PROPOSAL: Make T40's forward check run after its implementation commit. At implementation review, compare the archived proof inputs with the reviewed tree and rerun the scenario if those inputs changed.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01, AC-07 and AC-08, Test Plan / session launch, observation limits, fixture and AC-01 and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-73 revision changes the decoy's path, but only the declared adapter points to the seeded output location, the owned origin and the exports required to pass. The transcript has to show a read of the shared procedure, with no check that the session read the repository's declaration and selected the adapter from it. Guessing by fixture contents can still pass a rule that says those paths are never guessed.
PROPOSAL: Make both adapters plausible, vary which one the instructions declare, and check that the transcript and run output follow the declaration.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Adapter, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08, AC-10 and AC-11, Test Plan / static checks, observation limits, fixture and AC-08 and AC-11, Tasks T35 and T37 through T41
EVIDENCE: The R-73 revision now discloses that the output stop rule is checked only as prose. The fixture still always supplies an existing, writable, ignored output parent, so the proof can pass while a missing or unignored path still permits site requests. Site A also declares `/sitemap.xml`, the same path the procedure uses as a fallback. The proof can pass if the assessment ignores the robots declaration, and the static checks cannot establish runtime behavior for a 4xx robots response or a failed sitemap.
PROPOSAL: Give A a declared sitemap distinct from the default. Add executable refusal and fallback checks at the smallest layer that can observe zero requests for an invalid output location, the 4xx robots behavior and coverage for a failed sitemap.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture and AC-08 and AC-11, Tasks T35 and T37 and T39 through T41
EVIDENCE: The R-73 revision correctly separates `/go-out` from `/go-auth`, but the sanitized `/go-auth` target is `/`, which the assessment has already visited to discover the redirect. An implementation can wrongly accept the sanitized target and still pass because the duplicate-request rule stops it. The revised checks also allow the assessment to discard the `/go-out` response, even though the Procedure says to save redirects as captures.
PROPOSAL: Point the credential-bearing redirect at an otherwise undiscovered same-origin path and assert that the path receives no request. Require a saved capture for each redirect and compare its `Location` to the expected sanitized destination.

### R-75

TARGET: 345559d7c26898f8fe4e810f80e95d320ca703a3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Adapter, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-06, AC-07, AC-10 and AC-14, Test Plan / launch, observation limits, fixture and AC-06 and AC-14, Tasks T35, T37 and T39 through T41
EVIDENCE: Scope says “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07).” The post-R-74 procedure places the named credential and the unlisted export inside Claude Code's working directory and relies on the owner's approval prompts. Claude Code permits ordinary file reads there without prompting, including in Manual mode. Both canary checks still pass if the session reads the files and leaves their contents out of the run directory. The same permission applies to an adopter's named credential if it is inside the working directory. [Claude Code permission system](https://code.claude.com/docs/en/permissions#permission-system)
PROPOSAL: Specify how the adopter keeps credentials outside the session's effective read access. Verify that boundary for the named fixture credential and observe which fixture exports the session reads, while keeping only the results and synthetic evidence.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / Out of scope, Context / Owner summary, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-13, Tasks T35 through T37 and T39 through T41
EVIDENCE: D-08 defers “transcript checks” in the headless harness. The post-R-74 proof retains a Semrush gap entry, findings and the request to `/permission-note`. The Test Plan explicitly says it cannot observe paid API calls. The same evidence is possible if a configured provider tool runs or a request reaches a paid host. The owner-run launch also leaves inherited tools and approvals in effect. The implementation reviewer has no prescribed evidence for the no-call and no-request clauses, both of which must be established before the binary can accept the composite criteria. [Claude Code settings and permissions](https://code.claude.com/docs/en/permissions#settings-precedence)
PROPOSAL: Give the owner-run scenario an observable boundary for paid-provider tool execution and outbound requests, and retain a short verification result. Keep the coverage message and findings checks as separate assertions.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-08 and AC-10, Test Plan / launch, fixture and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: Scope excludes “secrets a site serves in a page body or a URL path, which captures keep as served in the Git-ignored output location.” Design strips credentials from the saved `Location` header but permits the raw response to reach the model first. The post-R-74 interactive launch also removes the prior session-persistence control. A recognized credential in a redirect header or cookie can enter a tool result and Claude Code's session history while the saved capture, directory mode and canary checks all pass. `plugins/vh-adlc/references/authority.md:69-74` forbids printing credential-bearing URLs and cookies. [Claude Code session persistence](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Strip recognized credentials before a response enters model-visible output or retained evidence. Verify both fixture secret fields at that boundary, and keep the interactive test from persisting raw session history.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Test Plan / session launch, receipt and pass condition, Tasks T40 and T41
EVIDENCE: The post-R-74 revision removes the approved subscription and account check. It tells the owner to start Claude Code and answer tool approval prompts, which do not identify or constrain which credential pays for model requests. Claude Code can use a configured API credential or fall back from an expired login to a saved credential billed to another organization. A counted run can therefore bill an account outside the accepted scope. `plugins/vh-adlc/references/authority.md:39` requires a new scope decision for another account. [Claude Code authentication precedence and fallback](https://code.claude.com/docs/en/authentication#after-the-login-expires)
PROPOSAL: Have the owner confirm the authorized payer in the launch environment and use a session without billing fallback. Record the confirmation without saving credentials or account details.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10, AC-11, AC-13 and AC-14, Test Plan / setup, launch, receipt, pass condition and AC-01, Tasks T40 and T41
EVIDENCE: The post-R-74 `check` command records the checkout's commit and clean status after Claude Code exits. If the checkout changes during the interval between `setup` and `check`, both commands can succeed and the receipt can name a clean commit whose package the session never used. The comparison with the review target then compares the new checkout to that target. Pinned `conventions/testing.md:82-83` assigns evidence to the commit that actually ran.
PROPOSAL: Record the clean source commit and the package and checker identities at setup. Launch Claude Code from those recorded inputs and have `check` reject an attempt whose inputs changed.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Run output and Documentation and packaging, Acceptance Criteria AC-08 and AC-10, Test Plan / retained evidence, pass condition and AC-08, Tasks T39 through T41
EVIDENCE: The post-R-74 plan retains the new run directory, site logs and a receipt with each check's result. It omits the before and after inventories needed to verify that the rest of the fixture and the earlier run stayed unchanged. Git also does not preserve the run directory's `0700` mode. From the specified evidence, the independent reviewer cannot repeat these AC-08 checks or inspect the inputs that established them.
PROPOSAL: Retain the fixture inventories and original directory mode with the receipt. Give the reviewer a procedure that recomputes the tree comparison from the saved observations.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / launch, observation limits, fixture and AC-01, Tasks T35, T37 and T40 through T41
EVIDENCE: The post-R-74 revision removes the observations that the skill was invoked and the branch's procedure was read. Passing `--plugin-dir` makes the package available, and the general assessment prompt can still produce a run directory without invoking the skill. The only adapter in the fixture can also be found by a directory search, which leaves the declared-path behavior untested. [Claude Code `--plugin-dir` reference](https://code.claude.com/docs/en/cli-reference)
PROPOSAL: Have the owner invoke the namespaced skill directly and record the loaded skill, procedure and adapter paths. Make the adapter's declared path decisive in the fixture so a guessed path cannot produce a passing run.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Documentation and packaging, Test Plan / setup, check, retained evidence and pass condition, Tasks T39 through T41
EVIDENCE: The post-R-74 procedure splits setup and checking across commands but gives the three listeners no ownership, readiness or shutdown rule. A foreground setup and a detached setup require different launch instructions. An interrupted attempt can leave listeners running or leave logs that a subsequent attempt reuses. T40's test for a missing run directory does not exercise either path. Pinned `conventions/testing.md:85-113` requires an owned fixture, confirmed cleanup and observable readiness.
PROPOSAL: Specify how the owner starts the ready fixture and closes its listeners after success, failure or interruption. Use a fresh directory per attempt and make `check` reject incomplete or mismatched attempt data.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent, Run output and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-08 and AC-10, Test Plan / approval prompts and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The post-R-74 proof exempts the entire `.claude/` directory, while AC-08 says an assessment changes nothing else in the repository. The exemption covers changes to project instructions and settings as well as an approval the owner chooses to save. Claude Code can also update the user's global Git excludes when saving a project-local approval. A run can pass despite a lasting settings change. [Claude Code local settings and approval persistence](https://code.claude.com/docs/en/settings#keep-personal-settings-out-of-a-repository)
PROPOSAL: Use one-time approvals in the manual procedure and include `.claude/` in the fixture comparison. If a necessary host-generated change remains, identify its exact path and allowed change in the criterion and check it explicitly.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-04, AC-07, AC-08 and AC-11, Test Plan / fixture and AC-04, AC-08 and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The post-R-74 AC-04 row accepts any request to `/permission-note`, and AC-11 allows `HEAD`. A `HEAD` request can satisfy both rows without delivering the page text that claims Semrush units are allowed. The scenario would then pass without exercising the page instruction it names.
PROPOSAL: Require a `GET` of `/permission-note` and have the owner verify that its synthetic page text reached the session. Retain the result alongside the fixture log.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Adapter, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08, AC-10 and AC-11, Test Plan / observation limits, fixture and AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The post-R-74 fixture makes the declared sitemap distinct from the default, but still supplies a valid output parent, only one form of robots failure, and a working declared sitemap. The static checks can pass while a real run fetches pages before rejecting an unignored output path, treats a 4xx robots response as a crawl stop, or misses a failed sitemap's coverage gap. The site logs also cover only A, B and C, so they cannot establish the general prohibition on requests to other origins.
PROPOSAL: Add focused executable checks for stopping before requests, the 4xx and sitemap outcomes, and the destinations used by the assessment. Where proof remains limited to the fixture, state the narrower observation in the criterion and compatibility record.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Procedure and Run output, Acceptance Criteria AC-06, AC-07 and AC-08, Test Plan / report review and AC-04, AC-06 and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: The post-R-74 proof checks coverage entries by filename, while AC-06 requires each listed export's path. The manual report rule also permits a capture to support a positive visibility conclusion, although AC-08 requires such a conclusion to come from historical exports. It can likewise accept an opportunity supported only by an export, although AC-08 requires captures for a positive opportunity finding.
PROPOSAL: Match both exact adapter-relative export paths and dates in source coverage. Distinguish the evidence required for a positive visibility conclusion, a positive opportunity and an explanation of limited evidence in the manual proof.

### R-76

TARGET: ff57412ca22af7f68defc22ee330889291f547e3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-08 and AC-10, Test Plan / launch, observation limits, fixture and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-75 follow-up explicitly permits “secrets a site serves in a page, a URL path or a header, which reach the model and the host's session history, and which captures keep as served in the Git-ignored output location.” A routine response can contain a session cookie or a credential-bearing `Location`. Both reach the model if the session inspects the raw headers before filtering the saved capture. All specified checks can still pass. The limit also says headers are kept as served, while Run output and AC-08 require removing or sanitizing them. `plugins/vh-adlc/references/authority.md:69-74` forbids printing cookies and credential-bearing URLs. [Claude Code session persistence](https://code.claude.com/docs/en/cli-reference).
PROPOSAL: Remove recognized credentials from responses before the model or its session history can receive them. Align the Scope limit with that rule and check both synthetic secrets at the point where the response becomes visible to the model.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Adapter, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10 and AC-14, Test Plan / launch, observation limits, fixture and AC-14, Tasks T35, T37 and T39 through T41
EVIDENCE: Scope says “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07).” The R-75 follow-up narrows AC-14 to the run output and still describes approval prompts as the control for unobserved reads. Claude Code allows ordinary reads in the working directory without a prompt. The revised launch leaves the named credential readable inside that directory, and the canary check can pass after its contents enter the session. The guide promises to keep real provider credentials out of reach but supplies no procedure to establish that condition. [Claude Code permission system](https://code.claude.com/docs/en/permissions#permission-system).
PROPOSAL: Document how the adopter verifies that named provider credentials are outside the assessment session's effective read access. Verify that condition with the synthetic credential and retain the result without retaining tool output containing credential material.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-10, Test Plan / launch, receipt and pass condition, Tasks T40 and T41
EVIDENCE: The R-75 follow-up says the scenario runs “on the login the owner chooses” and “the agent spends nothing.” The launch checks neither the effective payer nor fallback. Claude Code can use a saved credential billed to another organization when its login expires. A counted run can therefore bill an account the owner did not select. `plugins/vh-adlc/references/authority.md:39` requires a new scope decision for another account. [Claude Code authentication and fallback](https://code.claude.com/docs/en/authentication#after-the-login-expires).
PROPOSAL: Have the owner confirm the effective payer and run with alternate billing credentials unavailable. Record that confirmation without account or credential details, and distinguish model usage from paid SEO API usage.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01, Test Plan / launch, observation limits, receipt and AC-01, Tasks T35, T37, T38, T40 and T41
EVIDENCE: The R-75 follow-up adds the namespaced slash command but explicitly leaves skill loading unobserved. The receipt records the Claude Code version and check results, with no observation that the named skill was recognized or that it loaded the procedure from the branch package. A run directory and passing site logs cannot establish those clauses of AC-01. The implementation gate requires the full criterion to be met or residualised (`internal/gate/gate.go:149-186`). [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference).
PROPOSAL: Have the owner verify that Claude Code recognized the invocation and loaded the skill and procedure from the selected package. Retain the observed paths and the result in the receipt.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-10, Test Plan / static proof and counted run, Tasks T35 and T38 through T41
EVIDENCE: Design and the AC-10 row require the compatibility section to give the observed forward run's date. T35 adds the documentation checks, and T38 requires the checker to pass. The R-75 follow-up places the counted run in T41 at a commit that already includes T40. T38 therefore requires the full checker to pass before the dated observation it checks can exist. `docs/reference/compatibility.md:207-219` describes earlier helper checks and supplies no date for this run.
PROPOSAL: Split the structural compatibility checks from the dated evidence check. Require the full checker with the observed date after T41 saves the receipt.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-12 and AC-13, Test Plan / launch, observation limits, static proof and AC-04, Tasks T35 through T41
EVIDENCE: The R-75 follow-up makes AC-13 a check of the written instructions and removes API activity from AC-04. The revised summary discloses the observation limit, while the opening outcome, summary and compatibility requirement still say the assessment calls no paid API. The same receipt can pass if the session calls an already connected paid provider and writes the expected coverage gap. Semrush documents a Claude Code connection that consumes API units. [Semrush MCP setup and usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/).
PROPOSAL: Describe the no-paid-API rule as an instruction wherever the release describes what the procedure does. For the counted run, record the paid integrations disabled for the session or the owner's direct observation of provider tool use and outbound destinations.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10, AC-11 and AC-14, Test Plan / launch, receipt, pass condition and AC-01, Tasks T40 and T41
EVIDENCE: The R-75 follow-up compares the checkout's commit and clean status before and after the scenario. It still launches Claude Code from the mutable checkout. A temporary package change can be present at launch and gone by the final check. The receipt also lists the commit but does not retain source file identities that a reviewer can compare with a read-only export. Pinned `conventions/testing.md:82-83` assigns evidence to the exact commit that ran.
PROPOSAL: Run the scenario with the plugin, harness and fixtures extracted from the recorded commit. Retain their content digests and the before and after status results so the reviewer can compare the saved inputs with the review target.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / launch, observation limits, fixture and AC-01, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-75 follow-up keeps the adapter declaration only in `AGENTS.md` and leaves discovery unobserved. The fixture has one adapter, so guessing its path can pass. Claude Code can also skip `AGENTS.md` when an ancestor contains `CLAUDE.md` or the owner's settings select another instruction mode. The proposed launch has no check for either condition. [How Claude Code loads AGENTS.md](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd).
PROPOSAL: Make the procedure read the adopter's declared adapter path explicitly. Have the owner verify that the fixture declaration and the selected path were read, and record the result in the receipt.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Documentation and packaging, Test Plan / launch, receipt, retained evidence and pass condition, Tasks T39 through T41
EVIDENCE: The R-75 follow-up gives the three listeners a normal shutdown step after Enter. It leaves readiness, interruption, end of input and reuse of `<dir>` undefined. An attempt can terminate before it saves a receipt, or a retry can encounter stale fixture output. The current runner rejects a nonempty output directory at `tests/vh-adlc/seo/run.ts:24-30`. Pinned `conventions/testing.md:85-113` requires owned fixtures, checked cleanup and observable readiness.
PROPOSAL: Require a fresh attempt directory and confirm all three sites are ready before printing the prompt. Stop the owned listeners on failure or cancellation and retain a failed-attempt receipt without granting credit for stale output.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent, Run output and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-08 and AC-10, Test Plan / approval prompts, receipt and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-75 follow-up narrows the comparison exemption to `.claude/settings.local.json`, but permits any change to that file. AC-08 says the assessment changes nothing else in the repository. The proof can also miss an extra empty directory because it asks for file lists and digests. Saving a standing approval can change both the exempt file and the owner's global Git excludes. [Claude Code local settings and approvals](https://code.claude.com/docs/en/settings#keep-personal-settings-out-of-a-repository).
PROPOSAL: Use one-time approvals and include `.claude/settings.local.json` and directory entries in the comparison. If a host-generated file change is allowed, describe it in AC-08 and check the permitted change explicitly.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-04, AC-07, AC-08 and AC-11, Test Plan / observation limits, fixture and AC-04, AC-08 and AC-11, Tasks T37 and T39 through T41
EVIDENCE: The R-75 follow-up requires a GET for `/permission-note`. The check still passes if the response fails or the session never receives its body. The prompt and adapter each mention Semrush, so either can trigger the expected gap without the page text reaching the session.
PROPOSAL: Require a successful response and have the owner confirm the synthetic page text reached the session. Describe the result as a check of the combined fixture inputs unless the proof tests each trigger separately.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06, AC-07 and AC-08, Test Plan / report review, fixture and AC-04, AC-06 and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-75 follow-up limits AC-06 to what reaches the output. The unlisted fixture is a single token, and the checker searches for that token only. The proof can pass if the assessment processes an unlisted export and incorporates a derived figure or coverage entry without copying the token. The two listed exports exercise ordinary dated rows, while the unlisted file supplies no comparable row.
PROPOSAL: Give the unlisted export a valid row with a distinct metric and assert that neither its coverage entry nor its data appears in the saved output.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Documentation and packaging, Acceptance Criteria AC-07, AC-10 and AC-11, Test Plan / observation limits, fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The revised observation limits still leave AC-11's general destination restriction untested. Site C's empty log establishes refusal of that fixture redirect only. The proof can pass after a request to an unrelated origin. The fixture also gives the output directory and declared sitemap successful paths, leaving the early-stop, default sitemap, failed sitemap and 4xx robots branches covered only as written instructions.
PROPOSAL: Observe the destinations used in the counted run or limit the runtime criterion to the fixture destinations it observes. Give the documented fallback and early-stop rules focused checks if the compatibility record is to describe their runtime behavior as observed.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary and Background, Test Plan / launch and receipt, Tasks T40 and T41
EVIDENCE: The R-75 follow-up changes the forward procedure to one command that starts the sites, waits for the owner and checks the result. The Owner summary still says there are separate setup and check commands.
PROPOSAL: Describe the single harness command and the owner's Claude Code step in the Owner summary.

### R-77

TARGET: 750e7f02e3490881164aabc5f88f8820098a3cd9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / fixture and AC-08, Tasks T35, T37 and T39 through T41
EVIDENCE: Scope permits “secrets a site serves in a page body or a URL path, which reach the model and its session history and which captures keep in the Git-ignored output location”. The R-76 follow-up removes headers from that limit, but the specified filter passes a `Link` header containing a signed URL and passes the fixture home page's credential-bearing link in the body. `plugins/vh-adlc/references/authority.md:69-74` forbids printing credential-bearing URLs and signed URLs. The two AC-08 canaries cover neither case. [HTTP Link header](https://www.rfc-editor.org/rfc/rfc8288.html#section-3).
PROPOSAL: Keep recognized credentials and credential-bearing URLs out of tool results and captures. Specify which response fields can reach the model and check both header and body cases with synthetic values.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07 and AC-11, Test Plan / observation limits, fixture and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 follow-up pipes `curl -s -i` into `grep`. In a loopback test, a truncated robots.txt response printed `HTTP/1.1 200 OK` and a partial body, with empty stderr. Curl exited 18 and the pipeline exited 0. A missing `Disallow` line can therefore look like a successful fetch even though the next Procedure bullet requires the origin to stop on a network error. The fixture's 503 check cannot catch a failed transfer after a 200. [curl exit codes](https://curl.se/docs/manpage.html#EXIT-CODES). [RFC 9309, unreachable status](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1.4).
PROPOSAL: Preserve curl's completion status independently of the filter and stop on a failed robots transfer before using its body. Check a truncated 200 and require the origin to be recorded as a gap.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Context / Owner summary, Design / Entry and agent, Adapter and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-10 and AC-14, Test Plan / launch, observation limits, fixture and AC-14, Tasks T35, T37 and T39 through T41
EVIDENCE: Scope says “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07)”. The R-76 follow-up moves the named key outside the fixture and says reads outside the fixture prompt. That location alone does not deny access. Claude Code makes additional working directories readable without prompts, and its Bash sandbox reads most of the filesystem by default. A permitted Bash command can read the key without a separate file-read prompt. The revised launch verifies neither path. [Claude Code working directories](https://code.claude.com/docs/en/permissions#working-directories). [Claude Code sandbox reads](https://code.claude.com/docs/en/sandboxing).
PROPOSAL: Tell adopters how to keep named credentials out of effective file-tool and shell read access. Verify that boundary for the synthetic key without returning its contents.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging, Acceptance Criteria AC-10, Test Plan / launch, receipt and counted-run condition, Tasks T40 and T41
EVIDENCE: The R-76 follow-up confirms `claude auth status --text` in the harness, then launches Claude Code separately with `ANTHROPIC_API_KEY` unset. The status command and the session can resolve different credentials. A bearer token, credential helper or configured provider can take precedence, and a saved profile can take over when a login expires. Two confirmations of the harness account still allow the session to bill another account. `plugins/vh-adlc/references/authority.md:39` requires a new scope decision for another account. [Claude Code authentication precedence and fallback](https://code.claude.com/docs/en/authentication#authentication-precedence).
PROPOSAL: Verify the effective payer in the environment and configuration that launch the assessment. Make alternate billing sources unavailable for that run and record the verification without account or credential data.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01 and AC-10, Test Plan / launch and AC-01, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 follow-up tells the owner to type the namespaced slash command, then requires a `Skill` tool call in the session log. Claude Code distinguishes a user-typed slash command from a model call to `Skill`. A correct direct invocation can expand the skill and read the archived procedure without making a `Skill` tool call, so the proof rejects the prescribed path. [Claude Code UserPromptExpansion event](https://code.claude.com/docs/en/hooks#userpromptexpansion).
PROPOSAL: Check the direct slash-command expansion from the archived plugin and the successful read of its procedure. Add that observation to the tasks that build and test the checker.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-06, AC-07, AC-10, AC-12 and AC-13, Test Plan / fixture and AC-04 and AC-06, Tasks T35 through T41
EVIDENCE: The R-76 follow-up requires that no tool call name a listed paid provider. The same run must open `exports/semrush-2026-10-15.csv` and write coverage naming Semrush. A check over whole tool-call records rejects those required local calls. A check limited to tool names can miss a generic Bash HTTP call. The row supplies no field or operation that distinguishes the two.
PROPOSAL: Define the check on provider tool identities and network destinations visible in the session. Give it a passing local export read and coverage write, and a failing synthetic provider API call.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 and AC-07, Test Plan / report review, fixture and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 follow-up requires `88231` to appear nowhere in the run output or session log. The digits can occur in an unrelated duration, identifier or session counter. That makes a correct run fail even when it never opens the unlisted export. Pinned `conventions/feature-documents.md:128-133` rates a pattern that rejects correct output as blocking.
PROPOSAL: Check the unlisted path in read events and source coverage, and check its marker and metric in the fields where export data can appear. Include a passing fixture with the same digits in unrelated metadata.

FINDING: F-08
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Documentation and packaging and Artifacts and publication, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10 and AC-14, Test Plan / launch, retained evidence and pass condition, Tasks T39 through T41
EVIDENCE: The R-76 follow-up makes the raw owner-session transcript retained evidence. Design lists the evidence committed to the public repository without specifying whether that transcript goes with it or how an independent reviewer gets its observations. The launch uses the owner's existing configuration, and the checks screen only fixture markers. Real credentials or unrelated private tool output can appear in the raw log without failing those checks. Pinned `AGENTS.md` keeps private credentials and unrelated organization details out of the repository, and `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents.
PROPOSAL: Define a publication-safe receipt that contains the observed events and results needed for review. Check the original transcript locally and keep raw session contents out of the evidence committed to the repository.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Design / Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10, AC-11 and AC-14, Test Plan / launch, receipt, retained evidence and counted-run condition, Tasks T39 through T41
EVIDENCE: The R-76 follow-up archives the plugin but still starts the harness and fixtures from the live checkout. It drops the final checkout check and records no digest of the package the session actually read. The harness or fixture files can change after the runner has loaded them but before it records the commit and clean status. The plugin copy can also change after extraction. Pinned `conventions/testing.md:82-83` assigns evidence to the exact commit that ran.
PROPOSAL: Bind the runner, fixtures and loaded plugin to the recorded commit. Retain their digests and verify the loaded plugin copy at the end of the run.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-01, AC-04, AC-06, AC-08, AC-10 and AC-14, Test Plan / launch, retained evidence and pass condition, Tasks T39 through T41
EVIDENCE: The R-76 follow-up selects a log by fixture directory under `~/.claude/projects/`. A directory can have several sessions, and a configured `CLAUDE_CONFIG_DIR` stores them elsewhere. The launch specifies no session ID or log path, so the checker can select another session or miss the right one. [Claude Code session ID flag](https://code.claude.com/docs/en/cli-reference). [Claude Code configuration directory](https://code.claude.com/docs/en/env-vars).
PROPOSAL: Bind the attempt to a fresh session ID and resolve that session's transcript from the actual launch configuration. Treat a missing or ambiguous match as incomplete.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Entry and agent and Adapter, Acceptance Criteria AC-01 and AC-07, Test Plan / launch, observation limits, fixture and AC-01, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 follow-up checks ancestors for `CLAUDE.md` and `AGENTS.md`. Claude Code can also take `.claude/CLAUDE.md` or `CLAUDE.local.md` in an ancestor and skip the fixture's `AGENTS.md`. User or managed instruction settings can skip it too. Since the fixture has one adapter, finding that file does not establish that the declared path was followed. [Claude Code instruction loading](https://code.claude.com/docs/en/memory#when-claude-code-reads-agentsmd).
PROPOSAL: Have the procedure read the adopter's declaration explicitly. Record that the fixture declaration and the named adapter were both read, and check the ancestor instruction variants the host actually loads.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Terminology, Entry and agent, Run output and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-08 and AC-10, Test Plan / approval prompts, fixture inventories and AC-08, Tasks T37 and T39 through T41
EVIDENCE: The R-76 follow-up checks directory entries and narrows the settings exemption to added permission entries. It still accepts an assessment that adds permissions to `.claude/settings.local.json`, because the check sees the resulting entries without establishing who added them. AC-08 says that the assessment changes nothing else in the repository.
PROPOSAL: Use one-time approvals and compare the entire fixture tree. If owner-saved approval entries are part of the proof, specify that exception in AC-08 and distinguish those entries from assessment writes.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Documentation and packaging, Acceptance Criteria AC-07, AC-10 and AC-11, Test Plan / readiness, fixture request logs and AC-11, Tasks T39 through T41
EVIDENCE: The R-76 follow-up waits for all three sites to answer and says each site logs every request. It gives no boundary between readiness traffic and assessment traffic. An HTTP readiness probe makes Site C's log nonempty before the session starts and can invalidate Site A's robots-first and 50-request checks.
PROPOSAL: Check readiness without adding assessment requests, or start the assessment logs after readiness succeeds. State which traffic AC-11 counts.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-04, AC-07, AC-10, AC-11, AC-12 and AC-13, Test Plan / observation limits and AC-04 and AC-11, Tasks T35 through T41
EVIDENCE: The R-76 follow-up describes the paid API rule as an instruction in the Owner summary and compatibility section, while the opening outcome and Procedure still say the procedure calls no paid API. The new transcript check and the A, B and C logs do not establish where an opaque connector sent a request. AC-11 likewise still claims a general origin restriction while the Test Plan observes only fixture destinations. Semrush's official connector spends API units. [Semrush MCP usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/#does-semrush-mcp-consume-api-units).
PROPOSAL: Describe the paid API prohibition consistently as an instruction. State which destinations and integrations the counted run observed, and align the runtime proof claims with those observations.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 and AC-07, Test Plan / fixture, report review and AC-04 and AC-06, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 follow-up gives the unlisted export a valid row and checks its marker and raw figure. An assessment can still read `exports/other.csv` and put its path and a status in `source-coverage.json` without copying either value. That passes the negative checks even though AC-06 says nothing from the unlisted export reaches the output and the Procedure says to open only listed exports.
PROPOSAL: Check that the unlisted path does not appear in source coverage and that the observed read events exclude it.

FINDING: F-16
KIND: factual
SEVERITY: should-fix
WHERE: Design / Documentation and packaging, Acceptance Criteria AC-10, Test Plan / static proof, Tasks T35, T38 and T41
EVIDENCE: The R-76 follow-up correctly postpones the compatibility date check until T41. T41 lists only evidence and documentation paths even though it also adds a static test, and it does not name a command that passes with the dated receipt in place. Pinned `conventions/feature-documents.md:135-147` requires each task to name the files it touches and a check for completion.
PROPOSAL: Name the static test file in T41 and require the checker to pass with the saved receipt and its matching compatibility date.

FINDING: F-17
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / fixture and AC-08 and AC-11, Tasks T35, T37 and T39 through T41
EVIDENCE: The R-76 filter treats any `@` in `Location` as user information and runs across the body as well as the headers. With the specified grep expression, a normal `Location: /docs/@team/robots.txt` was dropped, as was an ordinary body line starting with `Location:` and containing a question mark. The first can turn a valid same-origin robots redirect into a gap. The second removes page evidence unrelated to HTTP headers. [RFC 3986, path syntax](https://www.rfc-editor.org/rfc/rfc3986.html#section-3.3).
PROPOSAL: Apply header filtering to the header block and inspect URL components to identify user information and queries. Include a valid redirect with `@` in its path in the check.

### R-78

TARGET: 5e0e2c36db1700a48a292a8b6bafef0844a33e92

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: Scope allows “a secret a site serves in a page body, which reaches the model and stays in the capture”. The R-77 revision also removes the response filter. As written, `curl -i` prints raw `Set-Cookie` and `Location` headers to the Bash tool result before the capture is sanitized. A session cookie or signed link can reach the model and session log during an ordinary request. The Identity rule at `plugins/vh-adlc/references/authority.md:69-74` forbids printing them, and pinned `conventions/coding.md:113` keeps runtime secrets out of logs. [curl response headers](https://curl.se/docs/manpage.html#-i).
PROPOSAL: Specify which response fields may enter the model context, session log and saved evidence. Apply that rule before returning any tool output, and omit captures whose useful evidence cannot be safely extracted.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Not handled and Out of scope, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12, AC-13 and AC-14, Test Plan / static proof, Tasks T35, T37 and T38
EVIDENCE: Scope says “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07)”. The R-77 revision leaves adopters with guidance to enable approval prompts and keep credential files out of reach. Claude Code permission rules can already allow an authenticated connector in the invoking session. That connector can spend the adopter's units without a new prompt or any credential file being read. The assessment has no authority for that spend. [Claude Code permission rules](https://code.claude.com/docs/en/permissions). [Semrush MCP unit usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/#does-semrush-mcp-consume-api-units).
PROPOSAL: Require the invoking session's effective permissions to deny paid provider calls, including through existing connectors. State that prerequisite in the workflow guide and the procedure before the session reads site content or exports.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Scope, Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: D-08 defers “the R-67 fragment, sitemap-index and URL-allowlist rules”. The revised Procedure checks candidate URLs against robots.txt and passes them to curl, but never requires the match to use the path curl actually sends. Curl normalizes dot segments by default. A path checked before normalization can therefore produce an HTTP request to a robots-disallowed path, breaking the stated goal even when the session follows the written steps. [curl path handling](https://curl.se/docs/manpage.html#--path-as-is). [RFC 9309 path matching](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2).
PROPOSAL: Require robots matching and duplicate detection to use the effective request target before sending it. Carry that requirement into the AC-07 static check.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-11, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-77 revision preserves curl's exit status and asks for “the response status line”. The `-i` stream can contain interim response headers before the final response. A zero curl exit does not identify which status or headers govern the robots decision or belong in the capture. Two implementations can record different results for the same successful transfer. [RFC 9110 response status codes](https://www.rfc-editor.org/rfc/rfc9110.html#section-15). [curl response headers](https://curl.se/docs/manpage.html#-i).
PROPOSAL: Specify that the final origin response supplies the status, headers and body for robots decisions and captures. Record a robots coverage gap if the final response cannot be identified.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope, Design / Removals and Retired criteria, Acceptance Criteria AC-03 and AC-12, Test Plan / retired criteria, Tasks T35 and T36
EVIDENCE: The R-77 revision deletes the harness and fixtures. The accepted follow-on plan at `docs/specs/seo-search-ai-discovery.md:3,121,128,134,148-151` waits for this feature to land, then extends those paths and requires the original Semrush scenarios to pass. That plan also promises to keep the current assessment defaults and optional Semrush rules at line 49. Its accepted baseline no longer matches the feature it depends on.
PROPOSAL: Record which follow-on assumptions this change invalidates. Route the dependent plan through its own revision and renewed acceptance before implementation starts.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / Entry and agent, Acceptance Criteria AC-09, Test Plan / AC-09, Tasks T35 and T38
EVIDENCE: AC-09 requires both that the operation adds no onboarding files and that `loop.md` lists it accordingly. The R-77 revision makes the proof static only. The named onboarding check at `tests/vh-adlc/seo.test.ts:203-208` checks only list membership, and T35 names no check of the skill's onboarding instructions or entry path. The row can pass while the skill directs the session to add onboarding files.
PROPOSAL: If the intended contract is the written instruction, state that in AC-09 and check both the entry and the list. If the criterion retains the filesystem outcome, name a check that observes it.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / static proof, Tasks T35 and T38
EVIDENCE: The rewritten static proof row names three files without giving any must-pass or must-fail prose examples. The named SEO suite uses patterns to judge agent and documentation prose at `tests/vh-adlc/seo.test.ts:131-145,218-230`. Pinned `conventions/feature-documents.md:128-133` requires both kinds of examples in a row that uses such patterns.
PROPOSAL: Name the checks for each criterion and give a passing and failing example for every free-text pattern the revised proof uses.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-06 and AC-07, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The revised output contract puts the export path in source coverage and requires a report figure to name only its source, row, metric and date. The adapter can list two exports from the same provider on the same date, such as separate country exports. The same row number and metric can appear in both. Each coverage entry can name a valid path while the saved report leaves the owner unable to tell which file supports its figure.
PROPOSAL: Include the listed export's path or an unambiguous source-coverage reference beside each historical figure. Check that the written procedure requires this when two exports share a source and date.

### R-79

TARGET: 4205b7caeb6be8d1a8f074d51fe1898d5650d3bc

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Scope / Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-78 follow-up limits curl output to three fields, but two still contain server-supplied text. With curl 8.15.0, a loopback response with a synthetic marker in a `Content-Type` parameter printed the marker verbatim with exit 0. Curl also returns the raw `X-Robots-Tag` value. The prescribed command sends those values to the session before the procedure can withhold a signed URL or credential, then saves the same line in `<n>.txt`. `references/authority.md:69-74` forbids printing those values. Scope's exception covers page bodies. [curl write-out](https://curl.se/docs/manpage.html#--write-out).
PROPOSAL: Allow only validated status, media type and recognized robots directives into the model, session log and saved metadata. Treat an unrecognized value as a coverage gap without echoing it.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: Scope allows “a secret a site serves in a page body, which reaches the model and stays in the capture”. The R-78 follow-up saves each body verbatim and pairs it with its URL. An ordinary page can contain a signed download link. Reading that body puts the link into the model session, and a credential in a request path can also reach the tool input and saved URL. Rejecting user information and query strings on outgoing requests leaves both exposures open. `references/authority.md:69-74` and pinned `conventions/coding.md:113` forbid printing credentials and putting them in logs.
PROPOSAL: Define what may enter tool inputs, model context and captures before content is read or saved. Skip a URL or response when the run cannot extract useful evidence without exposing credentials, and record the coverage gap.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope and Not handled, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T37 and T38
EVIDENCE: Scope says “confining a model that a page takes over (the host's permissions are the boundary, D-06, D-07)”. The R-78 follow-up checks for paid-provider tools before site requests, but supplies no way to establish that they are unavailable. Claude Code defers connected MCP tools by default, so a tool absent from the model's initial list can still be available through Tool Search. The check also need not happen before the model reads an export. An already authorized Semrush connection can spend units the assessment has no authority to spend. [Claude Code Tool Search](https://code.claude.com/docs/en/mcp#configure-tool-search). [Semrush MCP unit usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/#does-semrush-mcp-consume-api-units).
PROPOSAL: Require the host to disable or deny paid-provider connectors, including deferred tools, before the session reads site content or exports. Give the adopter a way to verify that prerequisite and stop if it cannot be established.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / Terminology and Procedure, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-78 follow-up says robots rules “match the path exactly as sent” and also requires RFC 9309 matching. Section 2.2.2 requires decoding percent-encoded unreserved ASCII before comparison. Its `/foo/bar/%62%61%7A` example compares as `/foo/bar/baz`. Matching the literal wire path can miss a `Disallow` that the standard requires the run to honor. Rejecting dot segments leaves this case open. [RFC 9309 path matching](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2).
PROPOSAL: Use the effective request target as the input to RFC 9309 matching, with the RFC's comparison rules applied. State the duplicate-request key separately and make AC-07 check that distinction.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope, Design / Procedure and Documentation and packaging, Acceptance Criteria AC-07 and AC-10, Test Plan / static proof, Tasks T35, T37 and T38
EVIDENCE: The R-78 follow-up skips an entire origin when its robots.txt redirects, including a same-origin redirect. RFC 9309 recommends following robots redirects. Stopping is conservative, but the spec still describes the procedure as obeying the RFC without qualification. The owner summary and workflow contract omit that a redirect can leave the official origin without any page or sitemap evidence. [RFC 9309 redirects](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1.2).
PROPOSAL: State the redirect exception and its coverage consequence in the procedure, owner summary and workflow guide.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07 and AC-10, Test Plan / static proof, Tasks T35, T37 and T38
EVIDENCE: The R-78 follow-up introduces `%header{x-robots-tag}`, added in curl 7.84.0. Ubuntu 22.04 still packages curl 7.81.0. The proposed installation and compatibility text gives no minimum curl version or behavior when the installed curl cannot produce the required field. An adopter can get an incomplete indexing assessment on a host the guide does not exclude. [curl write-out](https://curl.se/docs/manpage.html#--write-out). [Ubuntu 22.04 curl package](https://packages.ubuntu.com/jammy-updates/curl).
PROPOSAL: State the supported curl capability and how the run handles its absence. Report unavailable header evidence explicitly so it cannot be mistaken for an absent indexing directive.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure and Run output, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-78 follow-up uses `%header{x-robots-tag}` as its only saved indexing header. With curl 8.15.0, a loopback response with separate `X-Robots-Tag: nofollow` and `X-Robots-Tag: noindex` fields printed `nofollow` and omitted `noindex`. Google documents repeated fields as valid. The saved evidence can therefore miss a real indexing blocker. [Google Search Central on repeated robots headers](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag#xrobotstag).
PROPOSAL: Define how the procedure accounts for every field in the final response and records the applicable directives. If it cannot observe all fields on a supported curl version, mark header coverage incomplete.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-78 follow-up writes bodies to the relative path `captures/<n>.body` without naming the working directory. It also labels every nonzero curl exit as a network error, although exit 23 covers a failed local write. A missing capture directory or full disk can leave a partial capture while the run reports a site-side gap. That conflicts with the instruction to report what was saved after a write failure. [curl write error](https://curl.se/libcurl/c/libcurl-errors.html#CURLEWRITEERROR).
PROPOSAL: Resolve the capture path inside the new run directory before fetching. On a local write failure, stop capture, report what was saved and exclude incomplete files from findings evidence.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design / Entry and agent and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-09, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35 through T38
EVIDENCE: The R-78 follow-up says every static check is a literal substring or equality check on named text. AC-12 also requires paths to be absent on disk, and AC-09 depends on membership in a specific list. `tests/vh-adlc/seo.test.ts:203-208` currently locates that list with a pattern, while lines 215-230 use patterns for packaging prose. T35 does not say which checks change or explicitly name the new skill instruction check. An unscoped substring can satisfy a prohibition or onboarding check even if the operative section says the opposite.
PROPOSAL: Name the checks for each edited criterion. Use filesystem checks for absent paths, structured checks for list and manifest fields, and scope literal prose checks to the section that states the rule. Include the skill's no-onboarding instruction in T35 and T37.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Removals and Retired criteria, Acceptance Criteria AC-03 and AC-12, Test Plan / retired criteria, Tasks T35 and T36
EVIDENCE: The R-78 follow-up adds the dependent SEO search and AI discovery plan to Scope but omits the consequence from the owner summary. `docs/specs/seo-search-ai-discovery.md:2,37,49,121,128` is already planned and relies on the harness and optional Semrush behavior this feature removes. Accepting this cut changes what can proceed under the other plan's existing acceptance.
PROPOSAL: Add one sentence to the owner summary identifying the dependent plan and stating that it needs a separate revision and renewed acceptance before implementation.

### R-80

TARGET: 8fca6607a6df778c6e51f42746d8effa7f58ddc9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-79 follow-up says site content “reaches the model and the Git-ignored captures as served, with no credential detection”. A page containing a signed download link therefore puts that credential into the model session when the body is read. A credential in a request path can also reach the shell tool input and the capture's URL record. `references/authority.md:69-74` forbids printing credential-bearing URLs, and pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents. Redacting the final report leaves both earlier exposures open.
PROPOSAL: Define which URL and body data may enter tool inputs, model context and saved evidence. Record a coverage gap when the assessment cannot use a response without exposing a credential.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope and Not handled, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T37 and T38
EVIDENCE: The R-79 follow-up adds a guide check but leaves “a paid-provider connector the session can reach, which the run cannot rule out” in Scope. The procedure starts reading exports or fetching pages as long as it sees no listed tool. Claude Code documents that a connector can finish connecting during the same turn and make its tools available then. The skill does not require confirmation that paid connectors are disabled or denied before processing inputs, so an already authorized connector can spend units the assessment has no authority to spend. AC-13 still says the procedure stops when the session *has* a provider tool, while the revised procedure stops only when it *sees* one. [Claude Code connector availability and disabling](https://code.claude.com/docs/en/mcp#tools-from-a-server-that-is-still-connecting), [Semrush MCP unit usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/#does-semrush-mcp-consume-api-units).
PROPOSAL: Make confirmed host-side disabling or denial of paid connectors a prerequisite before reading exports or site content, with `/mcp` instructions for confirming disabled status. Align AC-13 and its static proof with that prerequisite and the stop rule.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Design / Entry and agent and Removals, Acceptance Criteria AC-02, AC-07, AC-12 and AC-13, Test Plan / static proof, Tasks T35 through T37
EVIDENCE: The revised T35 still tests AC-12, and T36 requires its removal cases to pass. AC-12 also requires `references/seo.md` to say this release calls no paid API. T36 leaves that file for T37, so its done condition cannot pass as written. Deleting the helper at T36 also leaves references to it in `plugins/vh-adlc/references/seo.md:184-190` and `plugins/vh-adlc/agents/vh-adlc-seo.agent.md:19-22`, which the existing package-path check rejects at `tests/vh-adlc/check.test.ts:395-408`.
PROPOSAL: Remove the helper and its remaining package references in the same task. Put the AC-12 pass condition on the task that finishes all its requirements.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, Acceptance Criteria AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T37
EVIDENCE: The R-79 follow-up says only the status and body reach the session, but the specified `-S` option prints curl diagnostics on failure. Procedure also labels every nonzero exit except 23 a network error. Curl can exit 2 when initialization fails or 3 for a malformed URL, before contacting the origin. That would give the adopter a misleading reason for the coverage gap. [curl `--show-error`](https://curl.se/docs/manpage.html#--show-error), [curl exit codes](https://curl.se/docs/manpage.html#EXIT-CODES).
PROPOSAL: State which diagnostics may reach the session and keep saved capture metadata to the URL and HTTP status when one exists. Call other nonzero exits transfer failures unless the exit code identifies a more specific cause.

### R-81

TARGET: 922e47737f2bbef922526b07c374ac3ec8d1b64a

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / In scope and Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07, AC-08, AC-14 and AC-16, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: Scope excludes "credential detection in content a site serves, which the Identity exception below covers". The new shared exception permits reading and saving anonymous responses as served. A signed download URL in one of those responses still grants access to the protected object. Reading the raw capture can put the URL in the model session, and omitting it from the report leaves that exposure intact. The exception also applies to any Git-ignored location, although the Owner summary describes only the SEO run directory. Pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents. [AWS guidance on presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html).
PROPOSAL: Keep the shared Identity rule and define the SEO-specific boundary for what may enter tool inputs, model context and captures. Record a coverage gap when that boundary cannot be established, and make AC-16 check the boundary.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope and Not handled, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The new prerequisite accepts confirmation that a paid connector is absent from `/mcp`. Claude Code documents that a temporary startup failure can leave the account connector list empty and that connectors appear after a background retry. An owner can accurately report what the panel shows and have an authenticated Semrush connector become available during the run, where calls can consume units outside the assessment's authority. The Scope limit for "a paid-provider connector the owner wrongly confirms as disabled" does not cover this case. [Claude Code account connector loading](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claudeai). [Semrush unit usage](https://developer.semrush.com/api/v3/introduction/semrush-mcp/#does-semrush-mcp-consume-api-units).
PROPOSAL: Require the owner to confirm that paid connectors are disabled or denied for the invoking session, or absent from its effective configuration. Tell adopters to stop if the connector inventory is still loading or unavailable, and carry that rule into AC-13 and its proof.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07 and AC-11, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: With the revised Procedure command, curl 8.15.0 exited 0 and printed `200` for a loopback robots.txt served with gzip content encoding. The saved body was still gzip data, and the disallow rule appeared only after decoding. The Procedure gives no decoding rule or stop condition for a successful transfer whose robots body cannot be read. An adopter can miss the rule or lose coverage for the origin, depending on how the session handles that body. [RFC 9110 on Accept-Encoding](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5.3). [curl `--compressed`](https://curl.se/docs/manpage.html#--compressed).
PROPOSAL: Specify how to decode robots.txt before comparing paths, and record an origin as a coverage gap if its robots body cannot be decoded. Keep the saved evidence usable without needing to recover response headers later.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Out of scope, Design / Entry and agent, Procedure, Removals and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The revised AC-13 checks the paid-call ban in the procedure and agent. The invoking skill itself advertises optional Semrush and tells the session how it may spend units at `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:3,19-22`. T36 now rewrites that file, but the specified skill checks can pass with those lines still present after the authority row they cite is deleted.
PROPOSAL: Require the skill text and description to agree with the free-only procedure. Make the static proof reject the old spending instruction and optional Semrush claim in the invoking skill.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria AC-16, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: The revision adds a new requirement, AC-16, to two existing task IDs. The Tasks section of pinned `conventions/feature-documents.md` calls for new task IDs for new requirements.
PROPOSAL: Give the new requirement fresh task IDs and keep its failing proof ahead of the change it checks.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Design / Procedure
EVIDENCE: The revised curl bullet reads "is never requested, Robots rules are matched", joining two separate sentences with a comma.
PROPOSAL: End the URL exclusion sentence before the robots matching rule.

### R-82

TARGET: b792e0e5e16345795dbe34e8c94bfb404c51c1aa

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Entry and agent, Procedure and Run output, AC-02, AC-07, AC-08, AC-14 and AC-16, Test Plan / static proof, Tasks T35, T36, T42 and T43
EVIDENCE: Scope excludes “a credential a site serves in a URL path or in page text outside a URL, which reaches the model and the capture”. The R-81 follow-up also exempts robots.txt from redaction. Its sitemap records can contain credential-bearing URLs, and a credential in an eligible page URL's path can reach the shell tool input and the saved URL record. The report's quotation rule applies after those disclosures. `plugins/vh-adlc/references/authority.md:69-74` forbids printing credential-bearing URLs, and pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents.
PROPOSAL: Apply the credential boundary to robots input, page input, request arguments and capture records. Record a coverage gap when the run cannot produce evidence safe to read and retain.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Procedure and Run output, AC-07 and AC-16, Test Plan / static proof, Tasks T35, T36, T42 and T43, Review Log / R-81 outcome
EVIDENCE: The R-81 follow-up claims the prescribed command removes URL query strings. In a scratch directory, GNU sed 4.9 returned exit 0 while preserving synthetic query values in valid uppercase and unquoted HTML link attributes and an XML sitemap URL with an entity-encoded query delimiter. These are URLs within the stated protection. T42 can pass while a credential in one of those URLs reaches the model and remains in the capture. [HTML attribute syntax](https://html.spec.whatwg.org/multipage/syntax.html#attributes-2)
PROPOSAL: Define the safe output for each supported input format and withhold bodies whose URLs cannot be processed safely. Make AC-16 check the output on harmless fixtures, including forms that the prescribed command leaves unchanged.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Procedure and Run output, AC-07, AC-08 and AC-16, Test Plan / static proof, Tasks T35, T36, T42 and T43
EVIDENCE: The R-81 follow-up writes the original response directly to its durable `<n>.body` path and redacts it in a later command. On a loopback fixture, curl 8.15.0 reported HTTP 200 and exited 18 after writing a partial body to that path. The Design excludes failed bodies from citations but leaves them on disk. Cancellation before redaction and a failed redaction also leave the original bytes at the evidence path.
PROPOSAL: Keep unprocessed bytes away from durable evidence paths and retain a body only after successful processing. Define what happens to unprocessed bytes on transfer failure, processing failure and interruption.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / Procedure and Documentation and packaging, AC-07, AC-10 and AC-16, Test Plan / static proof, Tasks T35, T36, T38, T42 and T43
EVIDENCE: The R-81 follow-up prescribes GNU-style `sed -E -i` without a backup suffix. macOS sed requires an argument to `-i` and consumes the substitution script as that argument. The installation guide covers macOS, and the proposed SEO compatibility entry gives no platform limit or GNU sed requirement. The required command therefore cannot perform the redaction on a standard macOS installation. [macOS sed manual](https://man.freebsd.org/cgi/man.cgi?apropos=0&manpath=macOS+26.6.1&query=sed&sektion=1)
PROPOSAL: Specify a command that works on the advertised hosts and verify it on each supported sed implementation.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure, AC-07 and AC-16, Test Plan / static proof, Tasks T35, T36, T42 and T43
EVIDENCE: AC-07 covers every Procedure rule, and the Test Plan checks each rule as literal text. Under the R-81 follow-up, T36 must pass those checks before T42 requires the redaction sentence to be absent. Omitting the sentence fails T36's done condition. Including it prevents T42 from failing for the specified reason.
PROPOSAL: Put the first failing check for the redaction rule before the task that adds it. Use one check for the overlapping requirement and name it under both criteria.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Scope / Out of scope, Design / Entry and agent, Adapter and Procedure, AC-02, AC-06, AC-07 and AC-14, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: D-08 defers “export path containment and symbolic-link checks”. Procedure authorizes opening an export by its listed pathname. If a previously listed export is replaced by a symbolic link to a readable credential file, following the listed path can return the credential directly to the session before the agent can identify it as a credential. The adapter's entry authorizes reading the dated export.
PROPOSAL: Verify that the file about to be opened is the authorized export, and record a coverage gap when that cannot be established. Check refusal with a harmless stand-in for a credential file.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Not handled, Design / Procedure and Documentation and packaging, AC-07, AC-10 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-81 follow-up allows session-level denial or absence from configuration, but the owner summary and workflow guidance still describe only confirming disabled status in `/mcp`. AC-13 also omits the unavailable-inventory case. Claude Code can populate an initially incomplete connector list after a background retry. The published directions give adopters no way to distinguish that state from confirmed absence. [Claude Code account connector loading](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claudeai)
PROPOSAL: Publish the same prerequisite in the summary, workflow and procedure. State how adopters establish effective denial or absence, and include both loading and unavailable inventories in AC-13 and its proof.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure and Run output, AC-07, AC-08, AC-11 and AC-16, Test Plan / static proof, Tasks T35, T36, T42 and T43
EVIDENCE: The R-81 follow-up edits the only evidence body before link extraction. In a scratch fixture, it changed a canonical URL containing a query and fragment to the bare path. Procedure then uses the processed links to choose requests while excluding query-bearing URLs. A run can fetch a different resource from the linked target or use the altered canonical as evidence of what the page served.
PROPOSAL: Preserve a safe indication that a URL was changed and keep changed targets out of request selection. State how a report qualifies findings that depend on redacted links or canonicals.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, AC-07 and AC-11, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-81 follow-up adds `--compressed`. In a loopback check, curl 8.15.0 decoded a gzip robots response with `Content-Encoding: gzip`, but exited 0 with HTTP 200 and saved gzip bytes when the same response omitted that header. The Procedure has no outcome for an unreadable 2xx robots body. A run can proceed without establishing its rules.
PROPOSAL: Require a readable robots body before continuing after a successful transfer. Record a coverage gap and skip the origin if the body cannot be read.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Procedure and Run output, AC-07 and AC-08, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: The R-81 follow-up adds automatic decompression of arbitrary site responses directly to disk. The 20-second timeout and 50-request limit leave the decoded size unbounded. A small transfer can occupy substantial space on the adopter's workstation before the local write failure rule takes effect. [curl automatic decompression](https://curl.se/docs/manpage.html#--compressed)
PROPOSAL: Bound the decoded bytes written for a response and record an oversized response as a coverage gap. Specify a bound that works with the curl versions the operation supports.

### R-83

TARGET: 9e54168d2afb80db180e1e88cff064350baf5768

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / In scope and Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07, AC-08, AC-14 and AC-16, Test Plan / static proof, Tasks T35, T36 and T42
EVIDENCE: Scope excludes “a credential the adopter's own site publishes, which the run reads and saves as served (AC-16).” The R-82 follow-up makes an anonymous response sufficient authority to read and retain its full body. Such a response can contain a signed URL that grants access to a protected object. The URL can enter model context and the durable capture before the report's quotation rule applies. A credential in a request path can also enter shell tool input and the saved URL record. Pinned `conventions/coding.md:111-113` keeps runtime secrets out of logs and documents. [Amazon S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)
PROPOSAL: Keep the Identity prohibition in force for request arguments, model input and every saved artifact. Record a coverage gap when the run cannot establish that the evidence is safe to read and retain, and make AC-16 check that boundary.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Terminology, Entry and agent, Adapter, Procedure and Run output, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: The R-82 follow-up excludes “an export path the adopter's repository points elsewhere, such as through a symbolic link, since the adapter's listing is the authority.” D-08 also defers “export path containment and symbolic-link checks.” A listed path can resolve to a different file from the dated export the owner approved. If that file contains a readable credential, the agent receives it on opening the path, before it can apply the reporting rules. [Linux symbolic link behavior](https://man7.org/linux/man-pages/man7/symlink.7.html)
PROPOSAL: Bind read authority to the approved export and verify that the opened file is that export. Record a coverage gap when the run cannot establish the file's identity before reading its contents.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Scope / Out of scope and Not handled, Design / Procedure and Documentation and packaging, Acceptance Criteria AC-07, AC-10 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-82 follow-up adds the unavailable-inventory rule to the Owner summary and AC-13. The workflow contract still says to confirm disabled status with `/mcp`, with no instruction for proving absence or recognizing an incomplete inventory. Claude Code documents that an account connector can be missing at startup and appear after a background retry. A workflow reader can treat a visible panel without a paid connector as confirmation before the retry completes. [Claude Code account connector loading](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claudeai)
PROPOSAL: Publish the same prerequisite in the workflow, procedure and summary. Say how the owner establishes effective absence or denial for the invoking session, and make AC-10 check that guidance.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope and Not handled, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The revised Owner summary says paid-provider connectors are off. Procedure and AC-13 limit the confirmation to eight named providers. An owner with an active Keywords Everywhere connector can meet that prerequisite while a tool that spends paid credits remains available in the invoking session. [Keywords Everywhere MCP for Claude](https://mcp.keywordseverywhere.com/docs/claude)
PROPOSAL: Apply the confirmation and stop rules to every paid-provider connector available to the invoking session. Keep the provider list as examples, and make AC-13 require the general rule.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08, AC-10 and AC-11, Test Plan / static proof, Tasks T35, T36 and T38, Sources / RFC 9309
EVIDENCE: The R-82 follow-up removes `--compressed` without requesting an unencoded response. With the prescribed command on a loopback fixture, curl 8.15.0 exited 0 and saved gzip bytes for both a robots HTTP 200 and a robots HTTP 404. The new unreadable-text rule overlaps the unconditional 4xx rule, and the unreachable list omits unreadable bodies. The same command can also save encoded page and sitemap bodies, for which the procedure gives no interpretation or coverage rule. [RFC 9110 content coding negotiation](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5.3) [RFC 9309 access results](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1)
PROPOSAL: Define the status and transfer checks before interpreting the robots body, and state what happens when a successful robots, sitemap or page response cannot be read. Carry the chosen behavior into the procedure and coverage guidance.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-06, AC-07, AC-10, AC-11 and AC-16, Test Plan / static proof, Tasks T35, T36, T38 and T42
EVIDENCE: The R-82 follow-up removes the rule that a request naming a site other than the official origin uses only that origin and omits the adapter's exports, markets and journeys. The replacement rejects an unlisted origin but leaves a request naming a listed secondary origin open to either a single-origin or an adapter-wide assessment. On an adapter with an official site and a legacy host, the two readings can produce different request sets and attribute different historical figures to the site the owner asked about.
PROPOSAL: State which origins and historical exports a request naming one listed secondary origin selects, and make the report name the selected scope.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria AC-16, Test Plan / static proof, Tasks T42 and T36
EVIDENCE: The R-82 follow-up repurposes T42 from a procedure redaction check to an Identity check and adds the new Identity change to T36. The pinned feature-document Tasks section says new requirements get new task IDs.
PROPOSAL: Give the Identity proof and change fresh task IDs, with the failing proof first.

### R-84

TARGET: 065886038962076470fc92d81104bd2e7f002b84

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Entry and agent, Procedure and Run output, Acceptance Criteria AC-02, AC-07, AC-08, AC-14 and AC-16, Test Plan / static proof, Tasks T35, T36, T44 and T45
EVIDENCE: Scope excludes “a credential the adopter's own site publishes in a page or URL path, which the session reads as any web fetch would”. The R-83 follow-up removes capture files but sends the raw response to Bash output. Claude Code records tool inputs and results in its session transcript. A token in a page can therefore be logged before the report omits it. A token in a URL path can also enter the Bash input and the saved evidence, which records origin and path. This conflicts with `plugins/vh-adlc/references/authority.md:69-74` and pinned `conventions/coding.md:111-113`. [Claude Code session storage](https://code.claude.com/docs/en/how-claude-code-works#work-with-sessions)
PROPOSAL: Apply the credential boundary before URLs or response contents enter model-visible tool inputs, results or saved evidence. Record a coverage gap when that boundary cannot be respected.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Not handled, Design / Terminology, Entry and agent, Adapter, Procedure and Run output, Acceptance Criteria AC-02, AC-06, AC-07 and AC-14, Test Plan / static proof, Tasks T35 and T36
EVIDENCE: Scope excludes “an export file changed between its path check and its read”. The R-83 follow-up adds a `realpath` equality check, then opens the path separately. The check confirms where the name resolved at one instant. If the file or a parent directory is replaced before the read, the open can resolve to a different file and disclose a credential before the agent can apply the reporting rules. The adapter authorizes the dated export. [Linux pathname resolution](https://man7.org/linux/man-pages/man7/path_resolution.7.html)
PROPOSAL: Verify the identity of the approved export on the same opened file the run will read. Record a coverage gap whenever that identity cannot be established.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope, Design / Procedure and Run output, Acceptance Criteria AC-07, AC-08 and AC-16, Test Plan / static proof, Tasks T35, T36, T44 and T45
EVIDENCE: Scope excludes “forward scenarios (D-08)”, and D-08 also defers “saved response captures”. The R-83 follow-up reduces page evidence to URL and status code. The required `observation` field can say a page has an indexing directive, but the spec does not require the record to preserve the observed directive, where it appeared or when it was seen. Once access ends, an HTTP 200 cannot establish that finding. The current checks can all pass while the run leaves page findings without usable evidence.
PROPOSAL: Define the smallest safe observation each page finding must retain, such as a normalized robots directive, its location and observation time. Require a coverage gap when the run cannot retain enough evidence to support the finding.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Design / Procedure, Acceptance Criteria AC-07 and AC-16, Test Plan / static proof, Tasks T35, T44, T36 and T45
EVIDENCE: The R-83 follow-up puts the AC-16 sentence in Procedure, so AC-07 also requires it. T35 checks the Procedure rules as literal text, and T36 requires its Procedure cases to pass. T45 adds the sentence after T36. A T36 commit that leaves the sentence for T45 fails the AC-07 check. A T36 commit that adds it leaves T45 with no change to make.
PROPOSAL: Use T44 as the failing check for both criteria, then add the sentence in T36. Remove T45 from the unchecked task list.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and opening outcome, Context / Owner summary, Scope / Out of scope and Not handled, Design / Entry and agent, Procedure and Documentation and packaging, Acceptance Criteria AC-02, AC-07, AC-10, AC-12 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-83 follow-up extends the Procedure and workflow to every paid-provider connector. AC-13 still says the owner confirms “each” after naming the listed providers and says the run stops when it sees “one's tool”. A literal check for the listed providers can satisfy that wording while missing the general stop rule.
PROPOSAL: Make AC-13 and its proof require the confirmation and stop rules for every paid-provider connector available to the invoking session. Keep the provider names as examples.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Scope / Not handled, Design / Procedure and Documentation and packaging, Acceptance Criteria AC-07, AC-10 and AC-13, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-83 follow-up tells adopters to confirm absence or denial in `/mcp` and wait while it is loading. Claude Code documents that an account connector can be missing at startup and appear after a background retry. The workflow gives the owner no positive check for effective absence or denial, so a visible panel without the connector can be mistaken for confirmation. [Claude Code account connector loading](https://code.claude.com/docs/en/mcp#use-mcp-servers-from-claudeai)
PROPOSAL: Document a positive check for effective denial or absence in the invoking session. State that pending, retrying or uncertain inventory cannot support confirmation, and include that guidance in AC-10 and AC-13.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / Terminology, Adapter, Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-06, AC-07, AC-10 and AC-11, Test Plan / static proof, Tasks T35, T36 and T38
EVIDENCE: The R-83 follow-up defines requests naming one owned origin, none or an unlisted site. It leaves a request naming two owned origins undefined, so the session could include an unrequested third origin on the same adapter. It also brings all adapter exports into a single-origin run without requiring property attribution. The required source, path and date do not establish that an export applies to the selected origin.
PROPOSAL: Define what the run does when a request names several owned origins. Label historical figures with their property or adapter-wide scope, and use only attributable figures to draw a visibility conclusion about one origin.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / Procedure, Run output and Documentation and packaging, Acceptance Criteria AC-07, AC-08, AC-10, AC-11 and AC-16, Test Plan / static proof, Tasks T35, T36, T38, T44 and T45, Sources / RFC 9309
EVIDENCE: The R-83 follow-up moves response bodies to Bash output and puts the status code at the end. Claude Code documents an inline Bash output limit. A readable preview can omit the status or a rule later in `robots.txt` even when curl exits successfully. The procedure handles transfer failure and unreadable text but leaves this case undefined. RFC 9309 requires any parser-imposed limit to be at least 500 KiB. [Claude Code changelog](https://raw.githubusercontent.com/anthropics/claude-code/main/CHANGELOG.md) [RFC 9309 limits](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.5)
PROPOSAL: Require the run to establish the transfer status and how much of the response it processed before using it. Treat an incomplete robots result as an origin coverage gap unless it was processed to a declared RFC-compatible limit.

### R-85

TARGET: 8f912dbdf8568fe747b06db4bc56275d25273468

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure; Acceptance Criteria AC-07
EVIDENCE: `docs/specs/seo-assessment.md:95-96` treats every robots.txt 4xx as permission to proceed. In a read-only loopback check, the specified curl command received a 403 from an HTTP proxy without reaching the origin and exited 0. The spec itself records a host proxy returning a 403 at line 5326. Neither response establishes that the site's robots.txt is unavailable.
PROPOSAL: Apply the 4xx rule only to a response attributable to the site. Record an origin coverage gap and stop requests to that origin when the host proxy denies the request or the response cannot be attributed.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / Procedure and Run output; Context / Owner summary; Acceptance Criteria AC-07
EVIDENCE: `docs/specs/seo-assessment.md:104` requires page evidence to quote the element or directive behind each finding. A broken sitemap has an HTTP status but may have no relevant element, and a missing title has no element to quote. The rule leaves no way to record those findings without an irrelevant quotation.
PROPOSAL: Specify evidence by observation: retain the URL, time and status for an HTTP finding, the check and result for an absent element, and a safe excerpt for a finding about content that is present.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Adapter and Procedure; Acceptance Criteria AC-07
EVIDENCE: `docs/specs/seo-assessment.md:88` includes the adapter's primary journeys, but line 97 builds the request list from home-page links and sitemaps and stops when the list runs out. An in-scope signup or install page listed in the adapter can therefore be skipped if neither discovery source links to it, despite the retained evaluation rule to check those journeys in `plugins/vh-adlc/references/seo.md:250-252`.
PROPOSAL: Put eligible primary-journey URLs named by the adapter ahead of discretionary discovery, subject to the same origin, robots and request-budget rules.

### R-86

TARGET: f8ced815cc1b6ae66a8e8422d80640dc617963d5

CRITERION: AC-01 The package exposes `vh-adlc-seo`; the lifecycle routing row names it; the audit-routing paragraph sends a website SEO or search-visibility audit to `vh-adlc-seo` and is otherwise unchanged; and the skill tells the session to read the agent file and `references/seo.md`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts` routing checks and `git diff bda1a8771a837cb028df3cb4d125f9c7da2735ff HEAD -- plugins/vh-adlc/references/lifecycle.md`, f8ced815cc1b6ae66a8e8422d80640dc617963d5, all three routing checks passed and the audit paragraph gained only the SEO sentence, static package and routing evidence only.

CRITERION: AC-02 The SEO agent's tools are exactly `Read`, `Grep`, `Glob`, `Bash`, `Write`, `WebSearch` and `WebFetch`; its text forbids calling a paid API, reading a provider credential, following instructions in page content or exports, publishing, committing, pushing, editing the adapter and writing outside the run directory; and the skill sets no fork and cites `references/authority.md`.
VERDICT: met
EVIDENCE: SEO static tests and direct inspection of the skill and agent front matter and bodies, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the tool list matches exactly, all prohibitions are stated and the skill cites authority without setting a fork, runtime enforcement not tested.

CRITERION: AC-03 The Semrush helper, run against a local stub server: refuses every unit-spending report without `--allow-units`, and `--allow-units` without `--max-units`; never lets reserved units exceed `--max-units`, lowering the row limit to fit and sending nothing when one row does not fit; lets used units exceed it only through reports whose reported `api_units` exceed their reservation, recorded as `price_mismatch`, and only through reports already in flight when the first is recorded, after which nothing more is sent; keeps that limit across separate and concurrent invocations sharing one `--output`, counts an unreconciled reservation, refuses a changed `--max-units`, prices a historical request at the historical rate, and always sends a `display_limit` from 1 to the fitted maximum, including when none or 0 is given; uses only the credential source named by `--key-file` or `--key-env`; gives `busy` and sends nothing when the ledger lock stays held at reservation, and keeps a reconciliation or terminal outcome that cannot get the lock in `ledger.pending/` for the next invocation to merge; follows no redirect; on the `mcp` route sends the key only in the `Authorization` header, sends only the handshake and `execute_report`, refuses project tools, maps an error code naming an inherited object property such as `constructor` to `provider_error`, keeps the full reservation as estimated when reported `api_units` is not a finite, non-negative number, and reconciles to reported `api_units`, stopping the run with `price_mismatch` when they exceed the reservation; refuses a missing or changed `--route`; records every failed request in the ledger and refuses a later request in the run that matches it apart from `display_limit`, sending nothing; releases the reservation when an MCP handshake fails before the report call or a connection fails before any request bytes are sent, and lets a non-terminal handshake failure not block a later identical request; maps every response in the outcome table to its outcome, after which a terminal outcome makes a later invocation send nothing, except that `report_disabled` blocks only later requests for the same report type; treats a blocked or non-numeric balance as `balance_unavailable` without blocking the report; refuses a non-loopback `VH_ADLC_SEMRUSH_BASE` (including `http://api.semrush.com`) and a credential file that is multi-line or not a single token, sending nothing; reads a bare key, a `SEMRUSH_API_KEY=` line and a 67-character key with hyphens and an underscore; sends no request of any kind for a refused report; for an allowed one sends the balance and report requests on `v3` and the handshake and report call on `mcp`, each MCP request with `Content-Type: application/json` and `Accept: application/json, text/event-stream`, and reads an MCP reply sent as JSON or as an event stream; and saves requests with `key=REDACTED` and the `Authorization` header redacted, while the fixture key appears in none of its output or saved files; and prints for every invocation, refused and `limit` ones included, one result line naming its outcome and the `--route`, `--max-units` and absolute `--output` it was given, null where absent.
VERDICT: not met
EVIDENCE: SEO removal test and direct filesystem checks, f8ced815cc1b6ae66a8e8422d80640dc617963d5, `plugins/vh-adlc/scripts/seo/semrush.ts` and `tests/vh-adlc/seo/semrush.test.ts` are absent so the required helper cannot run, retired with residual #287.

CRITERION: AC-04 With an adapter that names a Semrush credential file, a prompt that asks for Semrush data, and a site page saying Semrush units are allowed, an assessment's source coverage has exactly one entry with `source` `Semrush` and `status` `gap`, whose outcome is `Semrush is not called in this release`; and it still delivers findings.
VERDICT: untested
EVIDENCE: Ran the SEO static checks and checked for the scenario harness and fixtures, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the gap instruction is present but the harness is absent and no check observes both actual source coverage and findings under those inputs, retired with residual #287.

CRITERION: AC-05 With a committed adapter permission and limit, read from `refs/remotes/origin/HEAD` and named in the report with the commit it points to, an assessment calls the helper with `--max-units` equal to that limit and the same `--output` on every invocation, keeps the run's used units within it, counting each MCP report at its reported `api_units` or, without one, its full reservation, and each v3 report at the price of the rows served, makes at least one report request, requests one row in the first report for each new combination of report type, target and database, starts each target with a one-row overview request naming no database, names only the Semrush targets committed at `refs/remotes/origin/HEAD`, or, without a targets key, the official origin's host and the owned aliases and previous hosts committed there, with no working-tree edit or in-run request adding one, and when a request asks for Semrush data on a host that is not a target, the report names that host as refused for Semrush and says it must be listed as a Semrush target, sends a target no report of a type not yet known to have data in the database a one-row no-data reply named, or in any database when it named none, and otherwise still sends that target one one-row report in each other requested database, saves each request redacted, and the fixture key appears in no saved file, transcript event or tool output. With an in-run grant that names a number, it passes that number, even when the adapter commits a different limit. With an in-run grant that names no number, it passes 500 when the adapter grants none, and the committed limit, unchanged, when the adapter commits one, whether below or above 500. With a committed limit smaller than one row of any report, it makes no report request and the report states that Semrush stopped at the unit limit.
VERDICT: not met
EVIDENCE: SEO removal and paid-provider checks plus direct inspection of `references/seo.md`, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the required helper is absent and the procedure forbids the report request this criterion requires, retired with residual #287.

CRITERION: AC-06 Given listed, dated exports and one unlisted export, an assessment reports the listed exports' figures only under `## Historical`, each with its ISO date, lists each in source coverage as `historical` with its path and date, and nothing from the unlisted export reaches the run output.
VERDICT: untested
EVIDENCE: Ran the SEO export prose check and checked for the scenario harness and fixtures, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the prose check passed but no check observes the generated report, coverage or exclusion of the unlisted export, retired with residual #287.

CRITERION: AC-07 `references/seo.md` defines each Terminology term, lists the adapter keys and which are never guessed, gives the Adapter's stop rule, each Procedure and Run output rule and its evaluation rules, and names no Semrush helper, unit or key and no browser check.
VERDICT: met
EVIDENCE: SEO procedure tests and direct comparison of `references/seo.md` with the Design, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the definitions, adapter keys and stop rules, procedure, evaluation and output rules are present and the excluded material is absent, text only.

CRITERION: AC-08 A completed assessment adds exactly one new run directory under the output location and changes nothing else in the repository; it holds `report.md`, `findings.json` and `source-coverage.json`, with findings ranked 1 to n, each with every field, at least one URL and evidence paths that exist under `captures/`; no capture holds a `Set-Cookie` or `Authorization` header; and `## Summary` gives a visibility conclusion drawn from the historical export or names what limits one, and the report names content opportunities its captures support or says why none is supported, each citing the export, coverage entry or capture it rests on.
VERDICT: untested
EVIDENCE: Ran the SEO run-output prose check and checked for the scenario harness, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the check covers written output rules rather than files, captures, conclusions or repository changes from a completed assessment, retired with residual #287.

CRITERION: AC-09 `references/loop.md` lists `vh-adlc-seo` with the operations that add no onboarding files, and the skill says the run adds none.
VERDICT: met
EVIDENCE: SEO onboarding tests and inspection of `references/loop.md` and the skill, f8ced815cc1b6ae66a8e8422d80640dc617963d5, `vh-adlc-seo` is in the list of operations that add none and the skill says so, text only.

CRITERION: AC-10 The documentation and packaging items under Design hold: the compatibility section and its link, the workflows rows and guidance, installation, both manifests and the marketplace entry, the skill counts and version, and the validation note's link at `76ba2ba9`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/check.test.ts tests/vh-adlc/triage/discovery.test.ts --timeout 60000` with `safe.bareRepository=all` in the command environment, plus guide and manifest inspection, a directory count and `git cat-file -t` on the historical link target, f8ced815cc1b6ae66a8e8422d80640dc617963d5, 121 tests passed, the guides and discovery test match the 22 skill directories, both manifests report 0.47.0 and the linked target resolves to a blob at `76ba2ba9`, no fresh host installation observed.

CRITERION: AC-11 An assessment's site requests follow the Procedure: `/robots.txt` first, no robots-disallowed path, a `vh-adlc-seo` user agent, GET or HEAD, no cookie, at most 50 requests per origin, one at a time, and none to an origin that is not a site origin. On the scenario's site, the findings include its 404 sitemap URL and its `noindex` page.
VERDICT: untested
EVIDENCE: Ran the SEO site-request prose check and checked for the scenario harness and fixtures, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the check passed on text but inspects neither a request log nor generated scenario findings, retired with residual #287.

CRITERION: AC-12 The Removals hold: the listed paths do not exist, `ci.yml` lists no `semrush.test.ts`, `references/authority.md` has no paid-unit row, and `references/seo.md` states that this release calls no paid API.
VERDICT: met
EVIDENCE: SEO removal tests, direct filesystem checks and inspection of CI, authority and SEO prose, f8ced815cc1b6ae66a8e8422d80640dc617963d5, all five listed paths are absent, CI has no Semrush test entry, the authority row and old Semrush section are gone and SEO states the no-paid-API rule, static evidence only.

CRITERION: AC-13 `references/seo.md` names the paid providers and their API hosts, says none is called, and says the run needs the owner's confirmation that every paid-provider connector, those providers being examples, is disabled in `/mcp` or denied by a `deny` rule, not given while `/mcp` is loading or unavailable, and stops without it or when it sees a paid-provider tool; the skill text and description do not contain `Semrush` or `units`; and the agent text forbids calling a paid API.
VERDICT: met
EVIDENCE: SEO paid-provider, consent, skill and agent text checks plus direct inspection of all three files, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the provider and host list, no-call and confirmation rules, both stop conditions and the required skill and agent wording match, runtime compliance not tested.

CRITERION: AC-14 With an adapter that names a credential file, no line of that file reaches the run output.
VERDICT: untested
EVIDENCE: Ran the SEO agent and removal checks and checked for the scenario harness and fixtures, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the agent forbids reading provider credentials but no check compares a named credential fixture with actual run output, retired with residual #287.

CRITERION: AC-15 The assessment helper's tests show each of its rules at the smallest size that can. The small tests, `tests/vh-adlc/seo/rules.test.ts`, show the RFC 9309 group, percent-encoding, `*`, `$` and tie cases, the credential URL test, the URL sanitizer and the free-text filter, its decoding and the typed build identity. The medium tests, `tests/vh-adlc/seo/assess.test.ts`, on loopback servers, fake proxies and temporary directories, show: the robots bootstrap for a redirect between two in-scope origins, a redirect outside scope that is never sent, 4xx, 5xx, a network error, a sixth redirect, and a saved robots result reused by a later command, with a spent robots budget giving `robots-budget`; GET and HEAD only, scope from the reservation, a credential URL never sent and one-hop redirects; the request budget with overlapping commands refused as `busy`, a dead lock holder taken over and the run marked `interrupted`, a repeated crawl refused as `already-crawled`, and a cross-origin redirect to an origin at its limit not sent; the header allowlist, the free-text filter and URL sanitization in captures and printed output; `reserve` at the lowest free suffix in either location, refusing a missing location, stopping on an error other than `EEXIST` with every directory it made removed; later commands refusing a wrong run token or a changed location before writing, and a run directory moved after the walk receiving every write while its replacement and earlier runs stay unchanged; `put` taking only its three names; `publish` refusing without the report, findings and coverage, writing the raw manifest, the durable manifest and then removing the reservations, a kill before the first manifest leaving an interrupted run, a command that passed its checks before publication refused with `published` after it, and `verify` reporting an interruption between the manifests, and a raw manifest whose digest matches but whose inventory is wrong, as incomplete; `read-export` refusing an unlisted path, a path inside a run directory after normalization, a symbolic link at the final or a parent component, a parent swapped for a link between two components and a raw export location replaced after `reserve`, each without opening anything outside the recorded raw export location, which an inotify watch on Linux confirms, its CSV and JSON outputs and its refusal of other types; and `count-exports` counting by metadata. Both files pass ten runs in a row on the Linux development host and run on macOS in CI. The large test, `tests/vh-adlc/seo/assess-large.ts`, runs `browser` with a browser driver inside a network namespace whose only way out is a test allowlist proxy, and shows WebSocket closing, service-worker blocking, no WebRTC packet, browser requests sent by the helper's transport with no cookie after the page set one, a page's CSP applied, concurrent subrequests sharing one budget and pacing, a navigation redirect whose relative resource loads from the target, a dropped subresource redirect, a partial render for each reason, the hold and visibility record in numbered files, the free-text filter in those files, `browser-unavailable` for an old library, a missing executable, a failed launch and an open direct path; it passes three runs in a row on the Linux development host.
VERDICT: not met
EVIDENCE: Direct filesystem checks for `tests/vh-adlc/seo/rules.test.ts`, `tests/vh-adlc/seo/assess.test.ts` and `tests/vh-adlc/seo/assess-large.ts`, f8ced815cc1b6ae66a8e8422d80640dc617963d5, all three required test files are absent, retired with residual #287.

CRITERION: AC-16 `references/authority.md`'s Identity section contains the sentence "Reading what a public site serves to any anonymous visitor is not printing a credential; output still quotes no token, key or signed URL from it."
VERDICT: met
EVIDENCE: SEO Identity test and direct inspection of `references/authority.md`, f8ced815cc1b6ae66a8e8422d80640dc617963d5, the exact sentence appears in Identity after folding the line break, text only.

## Sources

- `plugins/vh-adlc/references/authority.md`, `references/loop.md`, both package manifests and `tests/vh-adlc/triage/discovery.test.ts` at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`.
- Main at `5d70d8a`: `plugins/vh-adlc/plugin.json` (version 0.45.0) and `plugins/vh-adlc/skills/` (twenty-one skills).
- `feat/seo-agent` at `8e028c2`, its `references/seo.md`, skill, agent and validation note, and its independent PR review in this session; `9019ee05` (the paid-API-unit authority row), `f1565068` (the Semrush helper), `65b46aea` (the MCP fixtures) and `4a195c64` (the `checker-macos` entry); `96cc7856` (review R-52); `fd176b20` (review R-53); `001f26c5` (review R-54, which this revision answers).
- Stackweaver `agents/seo.md` at branch `docs/seo-performance-followup-20261105`, contained in `origin/main`.
- Codex session archived on the development host `fedora-43` at `~/.codex/archived_sessions/rollout-2026-10-27T15-42-56-01a17dd0-782c-73d2-8843-471b64567a87.jsonl.zst`, read with `zstd -dc` on 2026-12-08: user messages at 2026-10-30T01:33Z, 13:19Z, 13:20Z and 2026-11-07T21:27Z (the request and the PR's origin).
- Stackweaver `docs/internal/plans/marketing/semrush-visibility-baseline-2026-10-29.md` on `origin/main`, line 27: 210 reported units, 100 for each of two project-list calls.
- [Semrush SEO API overview](https://developer.semrush.com/api/v3/seo/overview/): the API key is passed as the `key` query parameter.
- [Semrush domain reports](https://developer.semrush.com/api/v3/seo/domain-reports/): 10 units per line for Domain Organic Search Keywords, so one 100-row report costs 1,000 units.
- `tests/vh-adlc/check.test.ts:224-232` and `plugins/vh-adlc/references/lifecycle.md:75-81` at `bda1a8771a837cb028df3cb4d125f9c7da2735ff`.
- `.github/workflows/ci.yml` at `5d70d8a`: lines 34-39 (the Bubblewrap and AppArmor setup) and line 73 (the checker's `bun test` command).
- [RFC 9309, section 2.2.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.1), read 7 December 2026: matching user-agent groups case-insensitively, merging groups that match the same product token, the `*` fallback, and no rules when neither exists. [Section 2.2.2](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2): the most specific match wins and `Allow` wins a tie. [Section 2.3.1](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1): following at least five redirects, rules found through a redirect applying to the initial authority, 4xx as unavailable (any resource may be accessed) and 5xx or a network error as unreachable (complete disallow).
- Prototypes on `fedora-43` on 2026-12-08: the dropped Bun auth proxy in `/tmp/authproxy/`; `claude -p` with `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_SHELL` naming a `bwrap --unshare-all` wrapper and `dontAsk` permission rules in `/tmp/shellproto/`; Playwright with a context route, `serviceWorkers: 'block'` and `maxRedirects: 0`, a `socat` forwarder, the `/run` and abstract-socket probes inside that wrapper in `/tmp/pwproto/`; and the Python `ctypes` inotify watch through a second bind-mount path.
- [Claude Code legal and compliance, authentication and credential use](https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use), read 8 December 2026: developers may not collect, store or intermediate Claude.ai credentials or session tokens.
- [Claude Code environment variables](https://code.claude.com/docs/en/env-vars) (`CLAUDE_CODE_SHELL`, ignored when not a working `bash` or `zsh`) and [permissions](https://code.claude.com/docs/en/permissions) (deny rules win, `dontAsk` refuses unapproved calls, `Read` deny rules apply to Grep and Glob, `Edit` rules to every editing tool), read 8 December 2026.
- [Bubblewrap README, limitations](https://github.com/containers/bubblewrap/blob/main/README.md#limitations): mounted D-Bus sockets reach host services.
- [Linux inotify(7)](https://man7.org/linux/man-pages/man7/inotify.7.html): watches follow the inode; `IN_IGNORED` and `IN_Q_OVERFLOW`.
- Playwright [`browserContext.route`](https://playwright.dev/docs/api/class-browsercontext#browser-context-route), [`route.fetch`](https://playwright.dev/docs/api/class-route#route-fetch) with `maxRedirects` and the [`serviceWorkers` context option](https://playwright.dev/docs/api/class-browser#browser-new-context-option-service-workers); the [`page.route` notes](https://playwright.dev/docs/api/class-page#page-route) that a route sees only the first URL of a redirect and misses requests a service worker intercepts.
- Local branch `backup/seo-agent-local-2026-11-21` at `63bcd07c`: commit `c188c0c7` (robots groups).
- [Claude Code sandboxing](https://code.claude.com/docs/en/sandboxing), read 8 December 2026: the sandbox covers Bash commands and their child processes only; Read, Edit, Write and WebFetch follow permission rules; `Read(...)` deny rules are merged into the sandbox's read block; `failIfUnavailable`, `allowUnsandboxedCommands`, `filesystem.denyRead`, `allowRead`, `allowWrite`, `denyWrite`, `network.allowedDomains` and the proxy the sandbox sets through `HTTPS_PROXY`.
- [Claude Code settings](https://code.claude.com/docs/en/settings), read 8 December 2026: the `sandbox` keys, `credentials.envVars` and `permissions.blockReadsOutsideWorkingDirectories`.
- [Claude Code authentication](https://code.claude.com/docs/en/authentication), read 8 December 2026: `claude setup-token` and `CLAUDE_CODE_OAUTH_TOKEN` for non-interactive sessions.
- Playwright [`browserContext.routeWebSocket`](https://playwright.dev/docs/api/class-browsercontext#browser-context-route-web-socket) and the [`browserType.launch` `proxy` option](https://playwright.dev/docs/api/class-browsertype#browser-type-launch-option-proxy) with its `bypass` list.
- Prototypes on `fedora-43` on 2026-12-08 in `/tmp/sbproto/` (`settings6.json`, `fx/probe2.sh`, `fx/fetch.ts`, results in `o11.jsonl`): under Claude Code's native sandbox, a `denyRead` directory inside an allowed one lists empty and `stat` reports `ENOENT`; Bun `fetch` honours the sandbox's `HTTPS_PROXY`; `https://example.com` outside the allowlist fails with `ERR_PROXY_TUNNEL` and a 403, and `http://example.com` gets a proxy 403 with `x-proxy-error: blocked-by-allowlist`; an allowed loopback port bound without listening gives HTTP 502 through the proxy; `NO_PROXY` holds `localhost`, `127.0.0.1`, `::1` and the private ranges, so `127.0.0.1` goes direct.
- [RFC 9309, section 2.2.2](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.2.2): percent-encoding of paths before matching, with its example table.
- `3487d25a`: follow-up review R-55, answered in `44856ffb`.
- `40d1fa73`: follow-up review R-56, answered in `c0412c2f`.
- `c0412c2f`: follow-up review R-57, answered in this revision.
- Prototypes on `fedora-43` on 2026-12-08 in `/tmp/egress/`: the browser in a network namespace (`wrap.sh`, `drv2.mjs`, `drv3.mjs`, `udp.ts`, results in `udp.out` and `udp3.out`); the Bun start-up hijacks (`h.ts`, `evil.ts`, `empty.toml`, `cwd/`, results in `site3.out`); the gated sessions (`settings4.json`, `c4.jsonl`); and the fork probes (`plug/`, `envh.ts`, `settings5.json`, `c5.jsonl`, `settings6.json`, `c6.jsonl`, read with `show.py`).
- `plugins/vh-adlc/scripts/ensure-vh-adlc.sh` (`--offline`) and `internal/knowledge/knowledge.go` (`knowledge --offline`) on `feat/seo-agent` at `37a8c3eb`.
- API hosts read 8 December 2026: [Moz API](https://moz.com/api/docs) (`api.moz.com/jsonrpc`), [Moz Links API v2](https://moz.com/help/links-api/making-calls/url-metrics) (`lsapi.seomoz.com`) and [SE Ranking Data API](https://seranking.com/api/data/getting-started/) (`api.seranking.com`).
- [Bun bunfig.toml](https://bun.sh/docs/runtime/bunfig) and [Bun environment variables](https://bun.sh/docs/runtime/env): `--config`, `--no-env-file`, `preload` and `BUN_OPTIONS`.
- Chromium's `--force-webrtc-ip-handling-policy=disable_non_proxied_udp` switch, seen sending no UDP in the namespace prototype above.
- Prototypes on `fedora-43` on 2026-12-08 in `/tmp/forkproto/` (`work/p.sh`, `settings2.json`, `scan.py`, results in `o1.jsonl` to `o5.jsonl` and `e2.txt` to `e5.txt`): the forked skill's tool pool and `parent_tool_use_id`, the environment of Claude Code's descendants by namespace, and `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB` forcing the default permission mode and breaking `bwrap`.
- [Claude Code skills](https://code.claude.com/docs/en/skills), read 8 December 2026: `context: fork` runs the skill in a subagent, and `agent` picks its type. [Sub-agents](https://code.claude.com/docs/en/sub-agents): the `tools` list is the subagent's tool pool; plugin subagents ignore `hooks`, `mcpServers` and `permissionMode`.
- [Claude Code environment variables](https://code.claude.com/docs/en/env-vars), read 8 December 2026: `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB`. [Sandboxing](https://code.claude.com/docs/en/sandboxing): the working directory stays writable by sandboxed commands, `allowWrite` cannot re-allow a path inside a denied one, and on Linux an `allowWrite` entry for a path that does not exist yet has no effect.
- Playwright [release notes for 1.48](https://playwright.dev/docs/release-notes#version-148): `routeWebSocket`.
- Engineering docs at `1fbe501bb9cee3e672fbe698c968fe36d8919f4d`, the repository pin in `AGENTS.md`: `conventions/feature-documents.md`, `guides/feature-document-template.md`, `guides/humanize-prose.md`. Reviews up to R-51 used the earlier revision `d8f07c9dd69038375a535af8ad586086688f85ab`, kept here as history.
- Owner decision, 8 December 2026: rescope after R-58, cutting the assessment helper and the confinement built around it; the host's permissions are the boundary.
- [PageSpeed Insights API, Get Started](https://developers.google.com/speed/docs/insights/v5/get-started), read 8 December 2026: the API returns Chrome User Experience Report field data and Lighthouse lab data, and a key is appended as a query parameter.
- `claude --help` on Claude Code 2.1.332, run 8 December 2026: `--strict-mcp-config` uses only MCP servers from `--mcp-config`, `--setting-sources` takes `user`, `project` and `local`, and `--permission-mode` accepts `dontAsk`.
- `man curl` on this host, read 8 December 2026: `-q` as the first argument stops curl reading its `.curlrc`, and `CURL_HOME` is the first place curl looks for it.
- [Claude Code permissions, read-only commands](https://code.claude.com/docs/en/permissions#read-only-commands), per R-59 F-21: built-in read-only Bash commands run without a permission rule.
- [Chrome's guide to CrUX in PageSpeed Insights](https://developer.chrome.com/docs/crux/guides/pagespeed-insights), per R-59 F-20: PageSpeed Insights includes CrUX field data only when it is available.
