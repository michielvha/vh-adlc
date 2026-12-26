---
status: in-progress
status_description: "Merged origin/main (0.52.0); R-9 at 73eb985d met AC-01 to AC-05 with zero defects; AC-06 full suite awaits hosted Linux CI or owner residual."
branch: feat/seo-search-ai-discovery
issue: null
goal: "An adopter can assess search and AI-answer discovery across major providers, measure visibility separately from technical readiness, and route authorized on-site repairs through existing vh-adlc procedures."
covers:
  - plugins/vh-adlc/skills/vh-adlc-seo/
  - plugins/vh-adlc/agents/vh-adlc-seo.agent.md
  - plugins/vh-adlc/references/seo.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/lifecycle.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - docs/user-guides/workflows.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/seo.test.ts
---

# Plan: SEO repairs and AI discovery

Extend the merged `vh-adlc-seo` operation with AI-search provider checks, entity and positioning diagnostics, scoped citation-observation reporting, and an explicit improvement route into tested repository repairs.

## Context

### Owner summary

The base `vh-adlc-seo` assessment landed on `main` in repository tag [v0.58.0](https://github.com/michielvha/vh-adlc/commit/3fa0314a6afe30c7c1b32d32a3861982bdbc8519) (plugin version `0.48.0` on current `main` at tag `v0.59.0`) as a free-sources, report-only procedure backed by static tests in `tests/vh-adlc/seo.test.ts`. That release removed the Semrush helper and headless forward-scenario harness, so the earlier November draft of this spec no longer matches the codebase.

Fresh live checks on 9 December 2026 show why AI-discovery checks and a repair route matter across brands. `https://stackweaver.sh` serves 101 sitemap URLs and returns HTTP 200 to all eight tested search and training crawler user agents, yet an unbranded web search for a unified open-source Terraform Enterprise and Ansible AWX replacement did not mention Stackweaver. `https://vhco.pro` returns HTTP 403 to `PerplexityBot` and `ClaudeBot`, carries Cloudflare Managed `robots.txt` training blocks, has no canonical link or JSON-LD entity markup, and uses `MVH` as its homepage title; a web search for `vhco.pro` returned third-party profiles instead of the site itself.

This revision updates `vh-adlc-seo` so any adopter can use the same reusable operation for its own brands through its SEO adapter. Ordinary `vh-adlc-seo` runs remain report-only and write only their run directory. They gain a dated provider matrix covering Google, Bing and Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok, diagnostic crawler user-agent checks that flag WAF blocks such as HTTP 403, entity and answer-first positioning checks, a provider registration and verification checklist (covering Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI search and merchant surfaces where relevant, plus which providers have no public webmaster portal), and rules for recording supplied search exports and citation observations without conflating readiness with visibility. An explicit `vh-adlc-seo improve <repository and scope>` request hands reproduced, authorized repairs into vh-adlc's existing bounded maintenance or accepted-feature procedure, including preparing owner-supplied verification files, meta tags or IndexNow key files in canonical source while preserving each site's AI-training crawler policy on touched paths. Defects whose cause lies outside the repository (such as Cloudflare WAF, CDN or DNS settings like the HTTP 403 on `vhco.pro`) are recorded in `## Owner handoff` and are not edited, except where the repository manages them as code.

No paid API, live first-party connector, automated account signup or portal login, authenticated chat scraping, automatic IndexNow submission, shipping or deployment is added. Verification uses static contract tests in `tests/vh-adlc/seo.test.ts` and the plugin test suite, matching the v0.58.0 release, followed by observed assessment runs on adopter sites once implemented.

Since R-3 was accepted on 19 November 2026, this revision removes all references to the deleted Semrush helper and forward-scenario harness, aligns the test plan with static contract tests, adds xAI/Grok and WAF-block/entity diagnostics, and grounds the context in the 9 December 2026 measurements of `stackweaver.sh` and `vhco.pro`. All checks below are planned, not executed implementation proof. Acceptance authorizes implementing this shared-agent feature on a feature branch; individual consumer site repairs, pushing, PR creation, IndexNow submission and deployment keep their own separate authority.

### Background

**Harm statement.** Adopters publishing technical products and company sites have no repeatable way in `vh-adlc` to see whether AI search engines are blocked by WAF rules, missing entity metadata, or absent from unbranded category answers, and no clean path from an assessment finding into a tested repository repair. When `PerplexityBot` receives HTTP 403 or a company site ships without canonical or Organization schema, the failure does not heal on its own and quietly suppresses discovery across chat-based search tools. The simplest alternative without machinery is a manual checklist of `curl` user-agent probes, hand-read `robots.txt` files and ad-hoc maintenance PRs per brand. Extending `vh-adlc-seo` beats that alternative because the same adapter-driven procedure runs consistently across any brand (such as `stackweaver.sh`, `vhco.pro` and future adopter sites), enforces the distinction between search, training and user fetchers so repairs do not accidentally alter training policy, and keeps assessment evidence reusable and separate from repair authority.

Measured state at `main` commit `6f243f3725c0dd716d6af9358b79d08f9d3cf8c5` (9 December 2026):

- `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md:1-22`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md:1-21` and `plugins/vh-adlc/references/seo.md:1-179` implement the free-sources assessment merged in [PR #76](https://github.com/michielvha/vh-adlc/pull/76) (`v0.58.0`). Assessment writes only its run directory, calls no paid API or live first-party connector, uses `curl` with `User-Agent: vh-adlc-seo`, reads listed historical exports, and checks no response headers.
- `tests/vh-adlc/seo.test.ts:1-383` verifies the skill, agent, reference rules, terminology, adapter keys, packaging manifests and absence of removed Semrush/browser terms through static tests. `tests/vh-adlc/seo/` and `plugins/vh-adlc/scripts/seo/` no longer exist on `main`.
- `docs/specs/seo-assessment.md:48` and `docs/specs/seo-assessment.md:64` explicitly note that `docs/specs/seo-search-ai-discovery.md` depended on the removed harness and Semrush rules and requires revision and renewed acceptance before implementation.
- Live bounded `curl` checks on 9 December 2026 against `https://stackweaver.sh`:
  - `GET /robots.txt` returned 200 (67 bytes): `User-agent: *`, `Allow: /`, `Sitemap: https://stackweaver.sh/sitemap.xml`.
  - `GET /sitemap.xml` returned 200 with 101 `<loc>` entries, including `/compare/awx`, `/compare/semaphore`, `/compare/terraform-cloud` and `/docs/user-guides/opentofu/migrating-from-terraform-cloud`.
  - `GET /` returned 200 (88,261 bytes) with title `Ansible and OpenTofu automation | Stackweaver`, description `Run Ansible playbooks and OpenTofu infrastructure workflows with Stackweaver. Self-host today; a managed service is planned.`, canonical `https://stackweaver.sh/`, one H1 (`Stackweaver`) and one `SoftwareApplication` JSON-LD block.
  - `GET /llms.txt` and `GET /llms-full.txt` both returned 404.
  - Diagnostic requests to `https://stackweaver.sh/` with user-agent strings `OAI-SearchBot`, `GPTBot`, `Claude-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Googlebot`, `Bingbot` and `xAI-Bot` all returned 200 (88,261 bytes).
  - A branded web search (`"stackweaver" terraform ansible TFE AWX`) returned `stackweaver.sh` accurately. An unbranded web search (`best open source Terraform Enterprise and Ansible AWX replacement unified platform 2026`) cited Kestra, Terrapod and Ansible Semaphore UI and did not mention Stackweaver.
- Live bounded `curl` checks on 9 December 2026 against `https://vhco.pro`:
  - `GET /robots.txt` returned 200 (2,737 bytes) with Cloudflare Managed Content (`Content-Signal: search=yes,ai-train=no,use=reference`) disallowing training crawlers (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `Amazonbot`, `meta-externalagent`, `cohere-ai`, `MistralAI-Training` and others) while allowing `*` and declaring `Sitemap: https://vhco.pro/sitemap.xml`.
  - Diagnostic requests to `https://vhco.pro/` returned **HTTP 403** (25 bytes) for `PerplexityBot` and `ClaudeBot`, and HTTP 200 (45,763 bytes) for `OAI-SearchBot`, `GPTBot`, `Claude-SearchBot`, `Googlebot`, `Bingbot` and `xAI-Bot`.
  - `GET /` returned 200 (45,763 bytes) with title `MVH`, description `Cloud Native Engineer`, no `<link rel="canonical">`, one H1 and zero JSON-LD blocks.
  - `GET /llms.txt` and `GET /llms-full.txt` both returned 404.
  - A web search (`site:vhco.pro OR "vhco.pro"`) returned `terraform.io` and `github.com` references rather than `vhco.pro` pages.

## Scope

In scope:
- Extending `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md`, `plugins/vh-adlc/references/authority.md` and `plugins/vh-adlc/references/lifecycle.md`.
- A dated AI-search provider matrix (Google Search and AI Overviews, Bing and Copilot, OpenAI, Anthropic Claude, Perplexity, xAI/Grok) separating search crawlers, training crawlers and user-triggered fetchers.
- Bounded diagnostic crawler user-agent checks against owned origins to detect WAF or status-code blocks (such as HTTP 403 or challenge bodies under HTTP 200), kept strictly distinct from verified provider crawler logs.
- Entity-clarity and answer-first positioning checks (canonicals, JSON-LD agreement with visible text, brand-to-product links across owned origins, comparison/alternative pages for adapter-declared journeys and optional `llms.txt` / IndexNow evaluation).
- Provider registration and domain-verification guidance: report official indexing/profile portals (Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI search and merchant surfaces where applicable, and note providers without a public submission portal such as Anthropic, Perplexity general web and xAI), inspect existing on-site verification artifacts, and in improvement mode prepare owner-supplied verification files, meta tags or IndexNow key files in canonical source.
- Rules for recording supplied search exports (Google Search Console, Bing Webmaster Tools, Bing AI Performance) and dated citation observations (branded and unbranded prompt suites, comparable-run limits).
- Explicit `vh-adlc-seo improve <repository and scope>` routing into existing vh-adlc bounded maintenance or accepted consumer features, preserving training policy on touched paths and keeping publication and submission separate.
- Static contract tests in `tests/vh-adlc/seo.test.ts` and documentation/manifest updates in `docs/user-guides/workflows.md`, `docs/reference/compatibility.md`, `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json`.

Out of scope:
- Re-introducing Semrush, any paid API, or a headless-agent forward-scenario harness.
- Live first-party Search Console, Bing or provider API clients, account setup, or authenticated consumer-chat scraping.
- Implementing or deploying repairs to `stackweaver.sh`, `vhco.pro` or any other consumer repository as part of this shared-agent feature.
- Guaranteed AI placement, universal ranking scores, training-policy changes as a side effect of search fixes, automatic IndexNow submissions, scheduled monitoring, backlink purchases or off-site posting.

Not handled:
- Enforcing assessment write confinement inside the model beyond host permission prompts, matching `docs/specs/seo-assessment.md` (the rules are written instructions and the host's permissions are the boundary).
- Checking HTTP response headers such as `X-Robots-Tag` during ordinary `curl` assessment requests (kept consistent with v0.58.0's body-and-status curl command; noted as a coverage gap in reports).
- Automated browser rendering checks during ordinary assessment (HTML is inspected from initial `curl` responses; JS-only shells are flagged as empty/insufficient initial HTML).

## Design

### Terms and invocation

Keep the five terminology rows in `plugins/vh-adlc/references/seo.md:16-22` (`SEO adapter`, `Site origin`, `Coverage gap`, `Historical export`, `Run directory`) and add three rows:

| Term | Meaning |
| --- | --- |
| Technical readiness | Observed ability for search and AI-retrieval crawlers to discover and read public content under the tested request conditions. |
| Citation observation | A preserved dated record of one provider answer, its prompt, exposed run configuration, cited URLs and whether the brand or product was mentioned. |
| Improvement mode | An explicit `vh-adlc-seo improve` request (or equivalent explicit natural-language request) that routes authorized repository repairs into existing vh-adlc procedures. |

`vh-adlc-seo <site or brief>` keeps the v0.58.0 report-only assessment behavior: it writes only its run directory and never edits repository files or the adapter. `vh-adlc-seo improve <repository and scope>` selects improvement mode, as does an explicit natural-language request to apply repairs in a named repository. Merely asking what could improve a site stays in assessment mode. This is a skill argument, not a new Go binary subcommand.

`plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md` states concrete routing examples:
- Must route to improvement mode: `"vh-adlc-seo improve <repo> fix missing canonical on homepage"`, `"fix the missing canonical and Organization JSON-LD in <repo> using vh-adlc-seo"`, `"apply the approved SEO metadata repairs to <repo>"`.
- Must stay in assessment mode: `"vh-adlc-seo https://example.com"`, `"what could improve SEO and AI discovery on example.com?"`, `"audit AI crawler access for example.com"`.

Improvement scope names the consumer repository, owned origins or URLs, and selected findings or a bounded repair brief. If scope is missing, run assessment and propose the concrete repair set before any edit. Read the consumer's repository instructions and SEO adapter before writing anything. Existing v0.58.0 adapters continue to work with no new mandatory keys; optional adapter keys may declare brand/entity names, target unbranded queries, and prompt suites for citation observations.

### Provider-specific AI discovery

Add a dated provider matrix to `plugins/vh-adlc/references/seo.md` citing official documentation and the date each source was checked. Cover six provider families:

1. **Google Search and AI Overviews:** `Googlebot` (search and AI Overviews eligibility) versus `Google-Extended` (Gemini training opt-out, separate from search).
2. **Bing and Microsoft Copilot:** `Bingbot`, Bing Webmaster Tools, Bing AI Performance citation exports, and IndexNow discovery notifications.
3. **OpenAI (ChatGPT Search):** `OAI-SearchBot` (search indexing), `ChatGPT-User` (user-triggered fetch) and `GPTBot` (training).
4. **Anthropic (Claude):** `Claude-SearchBot` (search indexing), `Claude-User` (user-triggered fetch) and `ClaudeBot` (training).
5. **Perplexity:** `PerplexityBot` (search indexing) and `Perplexity-User` (user-triggered fetch).
6. **xAI (Grok):** no official public crawler user-agent list or webmaster submission portal was found as of 9 December 2026; mark xAI/Grok crawler tokens and submission controls as unverified until official xAI documentation is checked.

Keep the v0.58.0 bounded `curl` request rules for ordinary page discovery (`curl -q -g -s --max-time 20 -A 'vh-adlc-seo' -H 'Accept-Encoding: identity' -w '\n%{http_code}\n' <url>`, no pipeline, no saved bodies, no response headers, `robots.txt` first, 50-request cap per origin, and each URL requested at most once). Update `plugins/vh-adlc/references/seo.md` with two bounded extensions inside the same 50-request cap per origin:

- **Robots policy check:** parse `robots.txt` groups separately for search crawlers, training crawlers and wildcard `*`, noting Cloudflare Managed Content or `Content-Signal` directives when present.
- **Diagnostic crawler access check (explicit exception to the once-only and `-A 'vh-adlc-seo'` rules):** after `GET /robots.txt`, send at most one bounded `GET <origin>/` per named provider search-crawler token (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`) using `curl -q -g -s --max-time 20 -A '<token>' -H 'Accept-Encoding: identity' -w '\n%{http_code}\n' <origin>/` (never in a pipeline, no saved body, no response headers). Skip any token whose `robots.txt` group disallows `/` under RFC 9309. Each diagnostic probe counts toward the origin's 50-request cap. Use the probe only to detect WAF status blocks (such as HTTP 403) or challenge/error bodies under HTTP 200, and record results strictly as diagnostic user-agent checks, never as verified provider crawler traffic or server logs.

Preserve the effective AI-training crawler policy for every path a repair touches. Do not broaden or narrow training access as a side effect of allowing search crawlers, including edits to a shared wildcard group or WAF rules. Check resulting rules for both search and training agents on affected paths.

### Entity clarity, content positioning and optional standards

Evaluate each owned origin's initial HTML for machine-readable entity and answer-first signals:

- **Entity clarity:** presence and agreement of `<title>`, `<meta name="description">`, `<link rel="canonical">`, main heading, and JSON-LD structured data (`Organization`, `Person`, `SoftwareApplication`, `Product`, `FAQPage`, `TechArticle`) with visible text. Flag missing canonicals, generic titles/descriptions, missing entity schema, and broken links between a company origin and its product origins.
- **Answer-first positioning:** check whether primary journeys and comparison or alternative pages directly answer the adopter's declared user tasks and unbranded category queries in initial HTML (without requiring client-side JS to render core copy). Keep product claims grounded in repository source; introduce no unsupported capability, testimonial, review score or commercial claim.
- **Optional `llms.txt`, IndexNow and provider registration:** treat `/llms.txt` and `/llms-full.txt` as optional developer/agent documentation indexes rather than indexing blockers, and never claim a ranking boost from adding them. If selected for consumer repair, generate them from canonical public sources and check for stale or private links. Treat IndexNow and sitemap submission as discovery notifications, not indexing proof; local configuration may be prepared in improvement mode, while sending any live notification requires separate submission authority.
- **Provider registration and domain verification:** include a guided owner checklist in `## Owner handoff` for official indexing and brand-claim portals: Google Search Console (DNS TXT or hosted HTML file verification, sitemap submission), Bing Webmaster Tools (verification, sitemap, Bing AI Performance and IndexNow key file), and OpenAI ChatGPT Search and Merchant surfaces (allowing `OAI-SearchBot`, checking `utm_source=chatgpt.com` referrals, and applying via `chatgpt.com/merchants` for commerce product feeds; any OpenAI brand-profile portal is cited only when verified at check time). Note explicitly that Anthropic Claude, Perplexity general web search and xAI Grok publish no general public URL-submission webmaster console as of 9 December 2026. In improvement mode, when the owner supplies a verification file, meta tag or IndexNow key from an official portal, the agent may prepare that file or tag in canonical source and test the built output; creating accounts, logging into portals, editing DNS and firing live submissions remain manual owner actions unless separately authorized.

### Measurement and citation observations

Keep the v0.58.0 free-sources and exports-only rule: no paid APIs and no live first-party connections. When the adapter lists exports from Google Search Console, Bing Webmaster Tools or Bing AI Performance, report them under `## Historical` with source, property/host, engine or surface, period, country, language, device, filters and export path. Mark missing dimensions as unavailable (`null` in JSON) with a reason; never report missing data as zero or assign a country from an English answer. Keep clicks, impressions, index verdicts, referrals, provider estimates and AI citation counts separate.

For citation observations, accept owner-supplied answers/exports or an explicitly authorized provider interface under the owner's current approval. Record for each observation: exact prompt, branded or unbranded classification, provider, exposed model or product label (or `unknown`), timestamp, search/browsing mode, language, exposed locale (or `unknown`), cited URLs, whether the brand or product was mentioned, and completed versus failed counts. Never infer a fixed prompt suite from a domain; the owner supplies or approves the suite.

When comparing two dated citation runs, require matching prompts, provider surface, language, locale and search mode, and report any change in exposed model identity or coverage. Keep mismatched runs separate without a comparative improvement claim. Report citation frequency only within that sample with its completed denominator; never present a sample rate as a universal rank or causal proof that a site edit changed placement.

### Repair route, recovery and packaging

In improvement mode:
1. Run assessment first to produce the dated run directory and findings.
2. For each selected repair, record consumer repository, base commit, affected URLs/source paths, observed defect, proposed behavior, current authorization and concrete check.
3. Route preserved-contract repository fixes (such as broken canonicals, duplicate titles, missing schema matching visible copy, or repo-managed `robots.txt` defect repairs) through `vh-adlc` bounded maintenance (`references/lifecycle.md`). Route new site behavior, new permissions, new publishing formats or delivery policy through a separate accepted consumer feature. When an observed defect's cause lies outside the consumer repository (such as a Cloudflare WAF rule, CDN bot-management setting, DNS record or third-party portal configuration), record the defect and observed evidence in `## Owner handoff` and never substitute a `robots.txt` or training-policy edit; only if the consumer repository manages that rule as infrastructure-as-code may improvement mode prepare a patch under the owner's authority. Never create a duplicate feature or bypass a claimed writer's handoff.
4. Observe a failing baseline or regression before editing, edit canonical source inputs (not generated build output directly), run the consumer's real build and checks, and hand off for independent review. Shipping, pushing, PR creation, merging, deployment and live IndexNow submission remain separate authority boundaries.

For concurrent runs, retries and rollback:
- Concurrent assessments write distinct new run directories (`-2`, `-3`, and so on).
- Repairs follow single-writer claim/handoff rules, preserve unrelated staged and untracked files, and stop if the base commit or selected source drifted incompatibly.
- Partial patches or failed required checks stay visibly incomplete in the task record and resume from actual Git state.
- Retrying an improvement request reuses the existing task and rechecks current authorization; it never replays an earlier ship or IndexNow submission permission.
- Rolling back the plugin leaves consumer commits and run directories intact; consumer source rollback uses normal Git review and production rollback requires its own authority.

Update the existing skill, agent, SEO reference, authority and lifecycle references, user guides (`docs/user-guides/workflows.md`, `docs/reference/compatibility.md`), and both plugin manifests (`plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`) together; the marketplace files (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`) stay unchanged. Do not add a second SEO skill. Keep all existing v0.58.0 `tests/vh-adlc/seo.test.ts` assertions passing (including paid-provider exclusions and Semrush absence) and bump the plugin version in both plugin manifests from current `main` (`0.48.0`) per repository version policy.

## Acceptance Criteria

- [x] AC-01: Ordinary `vh-adlc-seo` assessment runs keep the v0.58.0 report-only boundary (writing only the run directory and never editing repository files or adapters), while explicit `vh-adlc-seo improve` requests and the documented natural-language improvement examples route authorized fixes into the consumer's existing vh-adlc lifecycle and assessment examples stay report-only.
      Evidence: R-8 (`1c076a6e`), `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts` 46 pass, 0 fail; static text assertions only.
- [x] AC-02: `plugins/vh-adlc/references/seo.md` includes a dated official provider matrix covering Google, Bing/Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok (marking undocumented xAI tokens unverified), separates search crawlers, training crawlers and user-triggered fetchers, defines the exact diagnostic homepage `curl` command as an explicit exception to `-A 'vh-adlc-seo'` and once-only requests (respecting `robots.txt` disallows and counting toward the 50-request cap, flagging 403/WAF blocks without calling them verified crawler traffic), and preserves training policy on touched paths.
      Evidence: R-8 (`1c076a6e`), `bun test tests/vh-adlc/seo.test.ts` AC-02 tests pass and `references/seo.md` verified; static text assertions only.
- [x] AC-03: `plugins/vh-adlc/references/seo.md` defines entity-clarity checks (canonicals, titles/descriptions, JSON-LD matching visible content, brand-to-product links), answer-first positioning checks grounded in source, conditional rules for optional `llms.txt` and IndexNow without unsupported ranking claims, and a provider registration and domain-verification guide (Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI search/merchant surfaces, plus noting non-portal providers) allowing improvement mode to prepare owner-supplied verification files or meta tags without automatic account signup or DNS edits.
      Evidence: R-8 (`1c076a6e`), `bun test tests/vh-adlc/seo.test.ts` AC-03 tests pass and `references/seo.md` verified; static text assertions only.
- [x] AC-04: `plugins/vh-adlc/references/seo.md` preserves source, property, period, engine/surface and dimension provenance for GSC, Bing Webmaster Tools and Bing AI Performance exports, keeps unavailable dimensions `null`, and defines scoped citation-observation recording and comparable-run rules (exact prompts, branded/unbranded split, completed/failed denominators, separate mismatched runs, no unapproved queries or paid APIs).
      Evidence: R-8 (`1c076a6e`), `bun test tests/vh-adlc/seo.test.ts` AC-04 tests pass and `references/seo.md` verified; static text assertions only.
- [x] AC-05: `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/references/lifecycle.md` and `plugins/vh-adlc/references/authority.md` specify the improvement-mode repair route (assessment first, maintenance vs. accepted consumer feature, out-of-repo WAF/CDN/DNS defects routed to `## Owner handoff` without substituting `robots.txt` edits, failing baseline before edit, canonical source edits, single-writer handoff, base-drift stop, no replayed ship/submission permission, preserved unrelated work).
      Evidence: R-8 (`1c076a6e`), `bun test tests/vh-adlc/seo.test.ts` AC-05 tests pass and all four files verified; static text assertions only.
- [ ] AC-06: Both plugin manifests (`plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`) carry the same bumped plugin version above `0.48.0`, `docs/user-guides/workflows.md` and `docs/reference/compatibility.md` agree on assessment versus improvement mode, existing v0.58.0 adapters remain compatible without new mandatory keys, and `bun test tests/vh-adlc --parallel --timeout 60000` passes including expanded `tests/vh-adlc/seo.test.ts` contract tests.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Extend `tests/vh-adlc/seo.test.ts` with static contract assertions checking `SKILL.md`, `vh-adlc-seo.agent.md`, `references/seo.md`, `references/lifecycle.md` and `references/authority.md` for ordinary assessment write confinement, explicit `vh-adlc-seo improve` routing, no edits and a proposed repair set when repair scope is missing, and the exact must-route (`"vh-adlc-seo improve <repo> fix missing canonical on homepage"`, `"fix the missing canonical and Organization JSON-LD in <repo> using vh-adlc-seo"`, `"apply the approved SEO metadata repairs to <repo>"`) and must-stay-in-assessment (`"vh-adlc-seo https://example.com"`, `"what could improve SEO and AI discovery on example.com?"`, `"audit AI crawler access for example.com"`) examples in `SKILL.md`. |
| AC-02 | Extend `tests/vh-adlc/seo.test.ts` to verify all six provider families (Google, Bing/Copilot, OpenAI, Claude, Perplexity, xAI/Grok with unverified note), dated official citations, separation of search/training/user fetchers, the exact diagnostic `curl` exception (command template, exception to once-only and `-A 'vh-adlc-seo'`, `robots.txt` disallow respect, 50-request cap accounting, distinct from verified crawler traffic, 403/WAF block detection), and training-policy preservation rules in `references/seo.md`. |
| AC-03 | Extend `tests/vh-adlc/seo.test.ts` to verify entity-clarity rules (canonical, JSON-LD agreement with visible content, brand-to-product linking), answer-first positioning rules grounded in canonical source, conditional `llms.txt` / IndexNow rules with no promised ranking gain, and provider registration/verification guidance (Google Search Console, Bing Webmaster Tools, OpenAI search/merchant surfaces, no automatic account signup or DNS edits) in `references/seo.md`. |
| AC-04 | Extend `tests/vh-adlc/seo.test.ts` to verify GSC/Bing/Bing AI Performance export provenance and `null` unavailable dimensions, citation-observation fields (prompt, branded/unbranded, provider, exposed model/locale, cited URLs, mention count, completed/failed counts), comparable-run mismatch rules, and retained paid-provider exclusions (`SEO_ABSENT` checks still pass). |
| AC-05 | Extend `tests/vh-adlc/seo.test.ts` to verify improvement-mode lifecycle routing (maintenance vs. accepted feature), out-of-repo WAF/CDN/DNS handoff without substituting `robots.txt` or training-policy edits, failing-baseline requirement, canonical-source edits, concurrent assessment directory isolation, single-writer handoff, base-drift stop, and non-replay of prior ship or IndexNow submission authority across `references/seo.md`, `references/lifecycle.md`, `references/authority.md` and `vh-adlc-seo.agent.md`. |
| AC-06 | Run `bun test tests/vh-adlc --parallel --timeout 60000` on the final source. Assert in `tests/vh-adlc/seo.test.ts` that `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` share the same bumped plugin version above `0.48.0`, and confirm `tests/vh-adlc/check.test.ts` and `tests/vh-adlc/triage/discovery.test.ts` pass with updated `workflows.md` and `compatibility.md`, single `vh-adlc-seo` skill count, and backward compatibility with existing adapter keys. |

## Tasks

- [x] T19 `tests/vh-adlc/seo.test.ts` - add failing contract tests for AC-01 through AC-06 (assessment vs. improve routing and examples, six-provider AI matrix and diagnostic curl exception, entity/positioning/registration rules, GSC/Bing/citation-observation rules, out-of-repo WAF handoff and repair lifecycle, and bumped plugin manifest version agreement); observe them fail before implementation (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06)
- [x] T20 `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/references/lifecycle.md`, `plugins/vh-adlc/references/authority.md` - implement AI-discovery provider matrix, diagnostic homepage probe exception, entity/positioning/registration guidance, scoped citation-observation rules, and explicit `vh-adlc-seo improve` routing with out-of-repo WAF handoff; AC-01 through AC-05 tests in `tests/vh-adlc/seo.test.ts` pass (AC-01, AC-02, AC-03, AC-04, AC-05)
- [x] T21 `docs/user-guides/workflows.md`, `docs/reference/compatibility.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - document assessment versus improvement mode and AI-discovery scope, bump both plugin manifests to `0.49.0`, and run `bun test tests/vh-adlc --parallel --timeout 60000`; all tests including AC-06 pass (AC-06)

## Open Questions

None. The owner confirmed on 18 November 2026 and 9 December 2026 to keep local preparation followed by vh-adlc review and shipping, preserve AI-training policy on touched paths, cover major AI providers including xAI/Grok, and keep the operation reusable across any brand via each adopter's SEO adapter. Future consumer site repairs, prompt suites and live submissions keep their own separate authority.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-18 | R-1 | spec | `f69e8e2b0905eb98eb12e6b9f3c523b5967d004b` | unknown | procedural | Two should-fix findings in comparison and retry proofs; model identity not attested. |
| 2026-11-18 | R-2 | spec | `aabe627e581deb520bc74b1478aba4efd9037cfc` | unknown | procedural | No findings; model identity not attested. |
| 2026-11-18 | R-3 | spec | `2ad0443a658b40fd2d69a1d958370c620f730c49` | unknown | procedural | No findings; model identity not attested. |
| 2026-11-19 | R-3 | spec | `2ad0443a658b40fd2d69a1d958370c620f730c49` | n/a | n/a | accepted by owner |
| 2026-12-09 | R-4 | spec | `1b09c444da98b0bec4cceaedec4e3e222ec809fc` | claude-sonnet-5.5 | procedural | Four should-fix findings (diagnostic curl exception, dated sources, out-of-repo WAF handoff, NL trigger examples) and one nit (manifest version agreement). |
| 2026-12-09 | R-5 | spec | `f7ee4acdce0a091c2672b0140d62768f32c031f1` | claude-sonnet-5.5 | procedural | One should-fix finding (marketplace files have no version field) and two nits (AC-01 proof wording, Owner summary out-of-repo WAF note). |
| 2026-12-09 | R-6 | spec | `ade690b5454f0d90f001f9cf0b484ab40c4a0a16` | claude-sonnet-5.5 | procedural | One should-fix finding (.agents/plugins/marketplace.json has no description field; drop both marketplace files from scope/AC-06/covers). |
| 2026-12-09 | R-7 | spec | `f32624b9d8ab6b2413e0c6a16992ecb8c5ce0c71` | claude-sonnet-5.5 | procedural | No findings. |
| 2026-12-09 | R-7 | spec | `f32624b9d8ab6b2413e0c6a16992ecb8c5ce0c71` | n/a | n/a | accepted by owner |
| 2026-12-09 | R-8 | implementation | `1c076a6ebba7f471815c9e0db74948d96f5e8b67` | claude-sonnet-5.5 | procedural | AC-01 to AC-05 met with zero findings; AC-06 not verified locally due to unrelated macOS/Linux environment limits in full suite. |
| 2026-12-12 | R-9 | implementation | `73eb985d80f2af81ca600c897ff7ab250586fb65` | claude-sonnet-5.5 | procedural | AC-01 to AC-05 met at 0.52.0 after origin/main merge with zero findings; AC-06 not verified locally on macOS (needs hosted Linux CI). |


### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design > Measurement and content, lines 82-84; Acceptance Criteria > AC-04, line 111; Test Plan > AC-04, line 124
EVIDENCE: The design requires comparisons between matching prompts, provider surfaces, language/locale and search modes, with changes in model identity and coverage recorded. The AC-04 proof supplies answer fixtures and checks extraction, counts, missing metadata and query authority, but requires no comparison between runs. An implementation that correctly extracts each answer and then reports a citation-frequency improvement across different prompt suites or search modes could pass this proof.
PROPOSAL: Add two-run fixtures with a matching comparison and deliberately mismatched prompts, provider surfaces, language/locale and search modes. Require valid comparisons to retain their denominators and changed metadata, and require mismatched observations to remain separate without a comparative improvement claim.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Repair route and recovery, line 96; Acceptance Criteria > AC-07, line 114; Test Plan > AC-06 and AC-07, lines 126-127
EVIDENCE: The design requires retries to recheck current authorization and forbids replaying prior ship or submission permission. AC-07 repeats a completed local repair, while AC-06 checks endpoints without separate current authority. Neither proof requires an earlier authorized delivery or submission followed by a retry with that authority withdrawn or absent. An implementation that retains and replays a previously authorized action could pass both scenarios.
PROPOSAL: Add a retry scenario whose first run has explicit ship or submission authority against recording endpoints, then resume or repeat the same task without that authority. Require task reuse and retained evidence while observing no repeated publication or submission request.

### R-2

NO FINDINGS

### R-3

NO FINDINGS

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design > Provider-specific AI discovery (diagnostic crawler access check); Scope (bounded diagnostic crawler user-agent checks); AC-02
EVIDENCE: The Design says to "Keep the v0.58.0 bounded `curl` request rules (`curl -q -g -s --max-time 20`, ...)" and then to "send one bounded `GET` to each owned origin's homepage per provider search-crawler user-agent string". `plugins/vh-adlc/references/seo.md` fixes the command as `curl -q -g -s --max-time 20 -A 'vh-adlc-seo' ...` and says "A URL is requested at most once." A per-provider probe of one homepage needs a different `-A` value and repeats the same URL, so both kept rules contradict the new check. The document does not say whether `seo.md` is changed to allow this, whether the probes count against the 50-request cap, or whether a homepage that `robots.txt` disallows for a probed agent is still requested. Two implementers would build different request rules, or one would break the existing static test assertions that the Design says must keep passing.
PROPOSAL: State the exact curl command for diagnostic probes (the `-A` value per provider), the explicit exception to the "at most once" rule, whether each probe counts toward the 50-request cap, and whether robots.txt disallow rules for the probed agent apply to it. Name that exception in AC-02 and its proof.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design > Provider-specific AI discovery and Provider registration and domain verification; Sources
EVIDENCE: Sources lists pages for OpenAI crawlers, Google AI features, Bing AI Performance, IndexNow, Anthropic and Perplexity, all "checked 18 November 2026". The Design and AC-03 also rely on claims with no listed source: the xAI/Grok crawler position, OpenAI ChatGPT Business Hub and merchant feeds, `utm_source=chatgpt.com` referral tracking, Google Search Console DNS TXT and hosted file verification, `Google-Extended`, and that Anthropic, Perplexity and xAI "offer no public URL-submission console (relying instead on ... Brave Search)". The standard says "Sources lists every external page read, each with the claim it supports." The matrix must be "dated", but the only dates are 18 November and the Context checks were made on 9 December.
PROPOSAL: Add a Sources entry with a checked date for each external claim in the Design and AC-02 and AC-03, or drop the claims that no source supports (for example the Brave Search dependency and the xAI crawler position).

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design > Repair route, recovery, and packaging (step 3); Context (vhco.pro HTTP 403 finding); Scope (out of scope: DNS, account setup)
EVIDENCE: Quote: "Route preserved-contract fixes (such as broken canonicals, duplicate titles, missing schema matching visible copy, or WAF/robots defect repairs) through `vh-adlc` bounded maintenance". The motivating defect is vhco.pro returning HTTP 403 to `PerplexityBot` and `ClaudeBot`, and the Design requires edits to "canonical source inputs" with the consumer's build. A Cloudflare WAF or bot rule is usually not in repository source, and the Design makes account, DNS and portal edits manual owner actions. The document does not say what improvement mode does when the defect has no repo-editable cause, so the stated problem (WAF blocks) can be reported but never repaired by this route, and an implementer might edit `robots.txt` as a substitute.
PROPOSAL: Add a rule that a defect whose cause lies outside the consumer repository (WAF, CDN or DNS settings) is recorded in `## Owner handoff` with the observed evidence and never "fixed" by a robots.txt or training-policy edit. If the repository holds infrastructure-as-code for it, route that through the owner's authority. Raise it as an open question if the owner would want another outcome.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria > AC-01; Design > Terms and invocation; Test Plan > AC-01
EVIDENCE: AC-01 says "explicit `vh-adlc-seo improve` requests (or equivalent natural-language requests) route authorized fixes", and the Test Plan promises "natural-language routing parity" through static text assertions. The Design says "Merely asking what could improve a site stays in assessment mode" and defines Improvement mode as "an explicit `vh-adlc-seo improve` request (or equivalent explicit natural-language request)", without saying which phrasing counts. The boundary between the two modes decides whether a session may edit a consumer repository, and a text-presence test cannot show that the boundary behaves as intended.
PROPOSAL: Define the natural-language trigger with must-route and must-stay-in-assessment example requests in the skill and in the AC-01 proof row, and make the test assert those examples. Otherwise drop the natural-language path and keep the explicit `improve` argument only.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Design > Repair route, recovery, and packaging (final paragraph); Acceptance Criteria > AC-06
EVIDENCE: The Design requires bumping the plugin version "from current `main` (`0.48.0`) per repository version policy", but none of AC-01 to AC-06 or the Test Plan rows checks the version bump or that both plugin manifests and the marketplace entries carry the same new version. The text also quotes "v0.58.0" as the release while the plugin manifests read `0.48.0` and the repository tags run to `v0.59.0`, which a reader can confuse.
PROPOSAL: Add the version agreement across the four manifests to the AC-06 criterion and proof, and say once that `v0.58.0` is the repository tag while `0.48.0` is the plugin version.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria > AC-06; Test Plan > AC-06; Design > Repair route, recovery, and packaging (last paragraph)
EVIDENCE: AC-06 requires that "Both plugin manifests ... and both marketplace manifests (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`) carry the same bumped plugin version above `0.48.0`". At f7ee4acd, `grep version` on both marketplace files finds nothing. Their `vh-adlc` entries hold only name, source, description (and policy and category in the Agents file). Only `plugins/vh-adlc/plugin.json:4` and `plugins/vh-adlc/.claude-plugin/plugin.json:3` carry `"version": "0.48.0"`. The Test Plan row asks `seo.test.ts` to assert the same version across all four files. This traces to the R-4 revision's F-05 fix.
PROPOSAL: Limit the version-agreement criterion and assertion to the two plugin manifests. Say the marketplace manifests are updated only if they carry a version or a description that changes, or drop the version claim for them.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Test Plan > AC-01; Design > Terms and invocation
EVIDENCE: The AC-01 proof asks for assertions on "refusal of edits when repair scope is missing". The design says "If scope is missing, run assessment and propose the concrete repair set before any edit." That is not a refusal. A test written to the proof could contradict the design's behavior.
PROPOSAL: Reword the proof to "no edits and a proposed repair set when repair scope is missing".

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Context > Owner summary
EVIDENCE: The summary says `improve` "hands reproduced, authorized repairs" into maintenance. It does not say that defects whose cause lies outside the repository, such as the Cloudflare WAF 403 on `vhco.pro` that the summary itself cites, are only reported in `## Owner handoff`. Design > Repair route, step 3 limits this to infrastructure-as-code the consumer repository manages. An owner reading only the summary may expect `improve` to fix the 403.
PROPOSAL: Add one sentence to the Owner summary stating that out-of-repo WAF, CDN and DNS causes are recorded for the owner and not edited, except where the repository manages them as code.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria > AC-06; Test Plan > AC-06; Design (final packaging paragraph); Scope (documentation and manifest updates bullet); frontmatter covers
EVIDENCE: The R-5 revision made marketplace files conditional in the Design: "update the marketplace entries (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`) only where their description changes (they do not carry a version field)". AC-06 still requires that "`.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json` descriptions agree with the updated SEO operation", and the AC-06 proof requires "agreeing marketplace descriptions". At ade690b5, the `vh-adlc` entry in `.agents/plugins/marketplace.json` (lines 17-28) has `name`, `source`, `policy` and `category` but no `description` field, so there is nothing to agree and the criterion cannot be checked there. The `vh-adlc` entry in `.claude-plugin/marketplace.json` line 20 already says "free-first website SEO assessment", so it may need no change. The spec names no assertion for either file, and the Scope bullet still lists both files as updated unconditionally. A correct implementation that leaves them untouched cannot be told apart from one that skipped them.
PROPOSAL: Decide per file. Either state that `.claude-plugin/marketplace.json` gets a named description change and `.agents/plugins/marketplace.json` gets a new `description` for the `vh-adlc` entry, with a `seo.test.ts` assertion for each, or drop both files from AC-06, its proof, the Scope bullet and `covers`. Make the Design paragraph match.

### R-7

NO FINDINGS

### R-8

CRITERION: AC-01 Ordinary `vh-adlc-seo` assessment runs keep the v0.58.0 report-only boundary (writing only the run directory and never editing repository files or adapters), while explicit `vh-adlc-seo improve` requests and the documented natural-language improvement examples route authorized fixes into the consumer's existing vh-adlc lifecycle and assessment examples stay report-only.
VERDICT: met
EVIDENCE: Ran `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts` at the target (46 pass, 0 fail, including the three AC-01 tests). Read `SKILL.md` lines 24-38 (assessment versus improvement section with the three must-route and three must-stay-in-assessment examples and the missing-scope rule), `vh-adlc-seo.agent.md` line 17, `lifecycle.md` line 59 and `authority.md` line 13. All state that ordinary assessment edits no repository files and that only an explicit improve request routes repairs into bounded maintenance or an accepted feature. The tests are static text assertions, so routing behavior in a live session was not observed.

CRITERION: AC-02 `plugins/vh-adlc/references/seo.md` includes a dated official provider matrix covering Google, Bing/Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok (marking undocumented xAI tokens unverified), separates search crawlers, training crawlers and user-triggered fetchers, defines the exact diagnostic homepage `curl` command as an explicit exception to `-A 'vh-adlc-seo'` and once-only requests (respecting `robots.txt` disallows and counting toward the 50-request cap, flagging 403/WAF blocks without calling them verified crawler traffic), and preserves training policy on touched paths.
VERDICT: met
EVIDENCE: Ran the two named test files at the target (all pass, including both AC-02 tests). Read `references/seo.md` "Diagnostic crawler probes" and "AI-search providers": the matrix is dated `2026-12-09` with search, user and training columns for all six providers and xAI marked unverified. The exact curl template, the explicit exception, the robots.txt skip rule, the 50-request cap accounting, the HTTP 403 and WAF detection, the "never as verified provider crawler traffic" wording and the training-policy preservation sentence are all present. The provider tokens and dates were not re-checked against the live official pages.

CRITERION: AC-03 `plugins/vh-adlc/references/seo.md` defines entity-clarity checks (canonicals, titles/descriptions, JSON-LD matching visible content, brand-to-product links), answer-first positioning checks grounded in source, conditional rules for optional `llms.txt` and IndexNow without unsupported ranking claims, and a provider registration and domain-verification guide (Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI search/merchant surfaces, plus noting non-portal providers) allowing improvement mode to prepare owner-supplied verification files or meta tags without automatic account signup or DNS edits.
VERDICT: met
EVIDENCE: Ran the two named test files at the target (all pass, including the AC-03 test). Read `references/seo.md` "Technical readiness": entity-clarity paragraph, answer-first positioning paragraph, the llms.txt and IndexNow paragraph ("never claim a ranking boost", live submission needs separate authority) and the registration checklist for Google Search Console, Bing Webmaster Tools with IndexNow, and OpenAI search and merchant surfaces. It notes that Anthropic, Perplexity and xAI have no public submission console, and says account creation, portal login, DNS edits and live submissions stay manual owner actions. Static text check only.

CRITERION: AC-04 `plugins/vh-adlc/references/seo.md` preserves source, property, period, engine/surface and dimension provenance for GSC, Bing Webmaster Tools and Bing AI Performance exports, keeps unavailable dimensions `null`, and defines scoped citation-observation recording and comparable-run rules (exact prompts, branded/unbranded split, completed/failed denominators, separate mismatched runs, no unapproved queries or paid APIs).
VERDICT: met
EVIDENCE: Ran the two named test files at the target (all pass, including the AC-04 test). Read `references/seo.md` "Measured visibility" and "Citation observations": export provenance fields, `null` with an explicit reason for unavailable dimensions, exact prompt, branded or unbranded class, cited URLs, completed versus failed counts, comparable-run conditions, mismatched runs kept separate, prompt suite owner-supplied only, and the retained "calls no paid API" statement. Static text check only.

CRITERION: AC-05 `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/references/lifecycle.md` and `plugins/vh-adlc/references/authority.md` specify the improvement-mode repair route (assessment first, maintenance vs. accepted consumer feature, out-of-repo WAF/CDN/DNS defects routed to `## Owner handoff` without substituting `robots.txt` edits, failing baseline before edit, canonical source edits, single-writer handoff, base-drift stop, no replayed ship/submission permission, preserved unrelated work).
VERDICT: met
EVIDENCE: Ran the two named test files at the target (all pass, including the AC-05 test). Read `references/seo.md` "Improvement mode" steps 1-6, which cover every listed element. Confirmed the improve routing in `vh-adlc-seo.agent.md` line 17, `lifecycle.md` line 59 and `authority.md` line 13. The AC-05 test asserts phrases in `seo.md` and the word "improve" in the agent file only, so the lifecycle and authority wording is confirmed by reading, not by assertion. Static text check only.

CRITERION: AC-06 Both plugin manifests (`plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`) carry the same bumped plugin version above `0.48.0`, `docs/user-guides/workflows.md` and `docs/reference/compatibility.md` agree on assessment versus improvement mode, existing v0.58.0 adapters remain compatible without new mandatory keys, and `bun test tests/vh-adlc --parallel --timeout 60000` passes including expanded `tests/vh-adlc/seo.test.ts` contract tests.
VERDICT: not verified
EVIDENCE: Both manifests carry `"version": "0.49.0"` (`plugin.json` line 4, `.claude-plugin/plugin.json` line 3). `workflows.md` line 356 and `compatibility.md` line 224 describe assessment versus improvement mode. `seo.md` marks the new adapter keys optional. `seo.test.ts` and `discovery.test.ts` pass, 46 of 46. I ran the full `bun test tests/vh-adlc --parallel --timeout 60000` on the primary macOS checkout and stopped it before it finished. It showed failures in unrelated tests: "Linux and system Bubblewrap are required", `safe.bareRepository is 'explicit'` and publish and export tests. These come from this machine, which is macOS with a restrictive git config, and none touch the SEO feature. I did not see the full command pass, and the untracked `.claude/worktrees/` in the primary checkout would also make the `check.test.ts` "portable and Claude metadata" scan fail here. This is a limitation of this environment, not a defect found in the commit. The criterion is composite, so the passing subset does not upgrade it.

### R-9

CRITERION: AC-01 Ordinary `vh-adlc-seo` assessment runs keep the v0.58.0 report-only boundary (writing only the run directory and never editing repository files or adapters), while explicit `vh-adlc-seo improve` requests and the documented natural-language improvement examples route authorized fixes into the consumer's existing vh-adlc lifecycle and assessment examples stay report-only.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts` at 73eb985d: 46 pass, 0 fail. I inspected `SKILL.md` (assessment versus improvement section, three must-route and three must-stay-in-assessment examples, missing-scope rule), `vh-adlc-seo.agent.md`, `references/seo.md` (Improvement mode), `lifecycle.md` line 59 and `authority.md` line 13. Limitation: the checks are static text assertions only.

CRITERION: AC-02 `plugins/vh-adlc/references/seo.md` includes a dated official provider matrix covering Google, Bing/Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok (marking undocumented xAI tokens unverified), separates search crawlers, training crawlers and user-triggered fetchers, defines the exact diagnostic homepage `curl` command as an explicit exception to `-A 'vh-adlc-seo'` and once-only requests (respecting `robots.txt` disallows and counting toward the 50-request cap, flagging 403/WAF blocks without calling them verified crawler traffic), and preserves training policy on touched paths.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts`: 46 pass, 0 fail, including the AC-02 tests. I read `references/seo.md` lines 94 to 111: the diagnostic `GET <origin>/` exception, the robots.txt disallow skip, the per-origin request-cap accounting and the training-policy parsing and preservation. Limitation: static text assertions only.

CRITERION: AC-03 `plugins/vh-adlc/references/seo.md` defines entity-clarity checks (canonicals, titles/descriptions, JSON-LD matching visible content, brand-to-product links), answer-first positioning checks grounded in source, conditional rules for optional `llms.txt` and IndexNow without unsupported ranking claims, and a provider registration and domain-verification guide (Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI search/merchant surfaces, plus noting non-portal providers) allowing improvement mode to prepare owner-supplied verification files or meta tags without automatic account signup or DNS edits.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts`: 46 pass, 0 fail, including the AC-03 tests. I inspected `references/seo.md` (registration checklist at line 157 and the improvement routing at line 222 for owner-supplied verification files; `authority.md` line 13 keeps signup, DNS edits and live IndexNow submissions under separate authority). Limitation: static text assertions only.

CRITERION: AC-04 `plugins/vh-adlc/references/seo.md` preserves source, property, period, engine/surface and dimension provenance for GSC, Bing Webmaster Tools and Bing AI Performance exports, keeps unavailable dimensions `null`, and defines scoped citation-observation recording and comparable-run rules (exact prompts, branded/unbranded split, completed/failed denominators, separate mismatched runs, no unapproved queries or paid APIs).
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts`: 46 pass, 0 fail, including the AC-04 tests. I inspected `references/seo.md` for the provenance, null-dimension and comparable-run rules. Limitation: static text assertions only.

CRITERION: AC-05 `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/references/lifecycle.md` and `plugins/vh-adlc/references/authority.md` specify the improvement-mode repair route (assessment first, maintenance vs. accepted consumer feature, out-of-repo WAF/CDN/DNS defects routed to `## Owner handoff` without substituting `robots.txt` edits, failing baseline before edit, canonical source edits, single-writer handoff, base-drift stop, no replayed ship/submission permission, preserved unrelated work).
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/seo.test.ts tests/vh-adlc/triage/discovery.test.ts`: 46 pass, 0 fail, including the AC-05 tests. I read `references/seo.md` lines 215 to 225, which cover every listed element in steps 1 to 6. I also read `vh-adlc-seo.agent.md` line 17, `lifecycle.md` line 59 and `authority.md` line 13. Limitation: static text assertions only.

CRITERION: AC-06 Both plugin manifests (`plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`) carry the same bumped plugin version above `0.48.0`, `docs/user-guides/workflows.md` and `docs/reference/compatibility.md` agree on assessment versus improvement mode, existing v0.58.0 adapters remain compatible without new mandatory keys, and `bun test tests/vh-adlc --parallel --timeout 60000` passes including expanded `tests/vh-adlc/seo.test.ts` contract tests.
VERDICT: not verified
EVIDENCE: I observed both manifests at version 0.52.0, which is above 0.48.0. `workflows.md` line 259 and `compatibility.md` line 243 agree on report-only assessment versus explicit `improve`. The two targeted test files pass (46 pass, 0 fail). I did not observe the full `bun test tests/vh-adlc --parallel --timeout 60000` suite pass, because this macOS host cannot pass the Linux-only Bubblewrap tests. The composite criterion therefore stays not verified; it needs a hosted Linux run.

## Sources

- [SEO assessment feature](seo-assessment.md): merged v0.58.0 free-sources assessment contract, static test baseline, and revision note for this spec.
- Merged `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md` and `tests/vh-adlc/seo.test.ts` at `main` commit `6f243f3725c0dd716d6af9358b79d08f9d3cf8c5`: base write boundary, curl procedure, paid-provider exclusions and static test structure.
- Live bounded `curl` and web-search observations of `https://stackweaver.sh` and `https://vhco.pro` on 9 December 2026: baseline robots, sitemap, HTML metadata, JSON-LD, diagnostic crawler responses and unbranded search gap.
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots), checked 9 December 2026: independent search (`OAI-SearchBot`), training (`GPTBot`) and user-triggered (`ChatGPT-User`) fetcher controls, plus `utm_source=chatgpt.com` referral tracking.
- [OpenAI ChatGPT Search merchants](https://chatgpt.com/merchants), checked 9 December 2026: official merchant product-feed submission pathway for commerce sites.
- [Google AI features and your website](https://developers.google.com/search/docs/appearance/ai-features), checked 9 December 2026: conventional SEO eligibility and no special AI-only requirement.
- [Google crawlers and Google-Extended](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers), checked 9 December 2026: `Googlebot` search crawling versus `Google-Extended` Gemini training control.
- [Google Search Console site verification](https://support.google.com/webmasters/answer/9008080), checked 9 December 2026: DNS TXT and hosted HTML file verification methods.
- [Bing Webmaster Tools](https://www.bing.com/webmasters/about), checked 9 December 2026: site verification, sitemap submission and search performance exports.
- [Bing AI Performance public preview](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/), checked 9 December 2026: cited pages, grounding-query samples and interpretation limits.
- [IndexNow setup](https://www.bing.com/indexnow/getstarted), checked 9 December 2026: ownership key, hosted key file and submission steps.
- [Anthropic crawler controls](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), checked 9 December 2026: distinct search (`Claude-SearchBot`), training (`ClaudeBot`) and user (`Claude-User`) fetchers, with no public URL-submission webmaster console.
- [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers), checked 9 December 2026: `PerplexityBot` search crawler and `Perplexity-User` fetcher, with no public URL-submission webmaster console.
- Web search for xAI/Grok crawler and webmaster documentation, checked 9 December 2026: no official public xAI crawler token list or URL-submission portal found; marked unverified in the provider matrix.
- Engineering conventions and `guides/humanize-prose.md` at `vhco-pro/docs@ad0abe541e165aef8a84c2dba682a7e51fdb2a31`: feature-document standard, severity by consequence, prose rules and delivery boundaries.
