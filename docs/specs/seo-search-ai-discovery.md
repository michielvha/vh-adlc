---
status: draft
status_description: "Revised against merged v0.58.0 free-sources SEO assessment and 9 December 2026 Stackweaver and vhco.pro findings; ready for spec review."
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
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - docs/user-guides/workflows.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/seo.test.ts
---

# Plan: SEO repairs and AI discovery

Extend the merged `vh-adlc-seo` operation with AI-search provider checks, entity and positioning diagnostics, scoped citation-observation reporting, and an explicit improvement route into tested repository repairs.

## Context

### Owner summary

The base `vh-adlc-seo` assessment landed on `main` in [v0.58.0](https://github.com/michielvha/vh-adlc/commit/3fa0314a6afe30c7c1b32d32a3861982bdbc8519) as a free-sources, report-only procedure backed by static tests in `tests/vh-adlc/seo.test.ts`. That release removed the Semrush helper and headless forward-scenario harness, so the earlier November draft of this spec no longer matches the codebase.

Fresh live checks on 9 December 2026 show why AI-discovery checks and a repair route matter across brands. `https://stackweaver.sh` serves 101 sitemap URLs and returns HTTP 200 to all eight tested search and training crawler user agents, yet an unbranded web search for a unified open-source Terraform Enterprise and Ansible AWX replacement did not mention Stackweaver. `https://vhco.pro` returns HTTP 403 to `PerplexityBot` and `ClaudeBot`, carries Cloudflare Managed `robots.txt` training blocks, has no canonical link or JSON-LD entity markup, and uses `MVH` as its homepage title; a web search for `vhco.pro` returned third-party profiles instead of the site itself.

This revision updates `vh-adlc-seo` so any adopter can use the same reusable operation for its own brands through its SEO adapter. Ordinary `vh-adlc-seo` runs remain report-only and write only their run directory. They gain a dated provider matrix covering Google, Bing and Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok, diagnostic crawler user-agent checks that flag WAF blocks such as HTTP 403, entity and answer-first positioning checks, a provider registration and verification checklist (covering Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI ChatGPT Business Hub and merchant feeds where relevant, plus which providers have no public webmaster portal), and rules for recording supplied search exports and citation observations without conflating readiness with visibility. An explicit `vh-adlc-seo improve <repository and scope>` request hands reproduced, authorized repairs into vh-adlc's existing bounded maintenance or accepted-feature procedure, including preparing owner-supplied verification files, meta tags or IndexNow key files in canonical source while preserving each site's AI-training crawler policy on touched paths.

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
- Provider registration and domain-verification guidance: report official indexing/profile portals (Google Search Console, Bing Webmaster Tools and IndexNow, OpenAI ChatGPT Business Hub and merchant feeds where applicable, and note providers without a public submission portal such as Anthropic, Perplexity general web and xAI), inspect existing on-site verification artifacts, and in improvement mode prepare owner-supplied verification files, meta tags or IndexNow key files in canonical source.
- Rules for recording supplied search exports (Google Search Console, Bing Webmaster Tools, Bing AI Performance) and dated citation observations (branded and unbranded prompt suites, comparable-run limits).
- Explicit `vh-adlc-seo improve <repository and scope>` routing into existing vh-adlc bounded maintenance or accepted consumer features, preserving training policy on touched paths and keeping publication and submission separate.
- Static contract tests in `tests/vh-adlc/seo.test.ts` and documentation/manifest updates in `docs/user-guides/workflows.md`, `docs/reference/compatibility.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and `.agents/plugins/marketplace.json`.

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

`vh-adlc-seo <site or brief>` keeps the v0.58.0 report-only assessment behavior: it writes only its run directory and never edits repository files or the adapter. `vh-adlc-seo improve <repository and scope>` selects improvement mode. Merely asking what could improve a site stays in assessment mode. This is a skill argument, not a new Go binary subcommand.

Improvement scope names the consumer repository, owned origins or URLs, and selected findings or a bounded repair brief. If scope is missing, run assessment and propose the concrete repair set before any edit. Read the consumer's repository instructions and SEO adapter before writing anything. Existing v0.58.0 adapters continue to work with no new mandatory keys; optional adapter keys may declare brand/entity names, target unbranded queries, and prompt suites for citation observations.

### Provider-specific AI discovery

Add a dated provider matrix to `plugins/vh-adlc/references/seo.md` citing official documentation and the date each source was checked. Cover six provider families:

1. **Google Search and AI Overviews:** `Googlebot` (search and AI Overviews eligibility) versus `Google-Extended` (Gemini training opt-out, separate from search).
2. **Bing and Microsoft Copilot:** `Bingbot`, Bing Webmaster Tools, Bing AI Performance citation exports, and IndexNow discovery notifications.
3. **OpenAI (ChatGPT Search):** `OAI-SearchBot` (search indexing), `ChatGPT-User` (user-triggered fetch) and `GPTBot` (training).
4. **Anthropic (Claude):** `Claude-SearchBot` (search indexing), `Claude-User` (user-triggered fetch) and `ClaudeBot` (training).
5. **Perplexity:** `PerplexityBot` (search indexing) and `Perplexity-User` (user-triggered fetch).
6. **xAI (Grok):** standard web search retrieval and any officially documented crawler token at check time; undocumented user-agent tokens remain marked unverified rather than invented.

Keep the v0.58.0 bounded `curl` request rules (`curl -q -g -s --max-time 20`, no pipeline, no saved bodies, 50-request cap per origin, `robots.txt` first). Extend technical readiness with two bounded checks within the same 50-request budget per origin:

- **Robots policy check:** parse `robots.txt` groups separately for search crawlers, training crawlers and wildcard `*`, noting Cloudflare Managed Content or `Content-Signal` directives when present.
- **Diagnostic crawler access check:** send one bounded `GET` to each owned origin's homepage per provider search-crawler user-agent string (for example `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`) to detect WAF status blocks (such as HTTP 403) or challenge/error bodies under HTTP 200. Record these strictly as diagnostic user-agent checks, never as verified provider crawler traffic or server logs.

Preserve the effective AI-training crawler policy for every path a repair touches. Do not broaden or narrow training access as a side effect of allowing search crawlers, including edits to a shared wildcard group or WAF rules. Check resulting rules for both search and training agents on affected paths.

### Entity clarity, content positioning and optional standards

Evaluate each owned origin's initial HTML for machine-readable entity and answer-first signals:

- **Entity clarity:** presence and agreement of `<title>`, `<meta name="description">`, `<link rel="canonical">`, main heading, and JSON-LD structured data (`Organization`, `Person`, `SoftwareApplication`, `Product`, `FAQPage`, `TechArticle`) with visible text. Flag missing canonicals, generic titles/descriptions, missing entity schema, and broken links between a company origin and its product origins.
- **Answer-first positioning:** check whether primary journeys and comparison or alternative pages directly answer the adopter's declared user tasks and unbranded category queries in initial HTML (without requiring client-side JS to render core copy). Keep product claims grounded in repository source; introduce no unsupported capability, testimonial, review score or commercial claim.
- **Optional `llms.txt`, IndexNow and provider registration:** treat `/llms.txt` and `/llms-full.txt` as optional developer/agent documentation indexes rather than indexing blockers, and never claim a ranking boost from adding them. If selected for consumer repair, generate them from canonical public sources and check for stale or private links. Treat IndexNow and sitemap submission as discovery notifications, not indexing proof; local configuration may be prepared in improvement mode, while sending any live notification requires separate submission authority.
- **Provider registration and domain verification:** include a guided owner checklist in `## Owner handoff` for official indexing and brand-claim portals: Google Search Console (DNS TXT or hosted file, sitemap submission), Bing Webmaster Tools (verification, sitemap, Bing AI Performance, and IndexNow key file, which also feeds Copilot and downstream search ecosystems), OpenAI ChatGPT Business Hub (official brand/SaaS profile and domain verification via DNS TXT or hosted file, plus merchant product feeds for commerce sites and `utm_source=chatgpt.com` referral tracking), and note explicitly that Anthropic Claude, xAI Grok and Perplexity general web search offer no public URL-submission console (relying instead on crawler access, backing indexes such as Bing and Brave Search, and entity markup). In improvement mode, when the owner supplies a verification file, meta tag or IndexNow key from an official portal, the agent may prepare that file or tag in canonical source and test the built output; creating accounts, logging into portals, editing DNS and firing live submissions remain manual owner actions unless separately authorized.

### Measurement and citation observations

Keep the v0.58.0 free-sources and exports-only rule: no paid APIs and no live first-party connections. When the adapter lists exports from Google Search Console, Bing Webmaster Tools or Bing AI Performance, report them under `## Historical` with source, property/host, engine or surface, period, country, language, device, filters and export path. Mark missing dimensions as unavailable (`null` in JSON) with a reason; never report missing data as zero or assign a country from an English answer. Keep clicks, impressions, index verdicts, referrals, provider estimates and AI citation counts separate.

For citation observations, accept owner-supplied answers/exports or an explicitly authorized provider interface under the owner's current approval. Record for each observation: exact prompt, branded or unbranded classification, provider, exposed model or product label (or `unknown`), timestamp, search/browsing mode, language, exposed locale (or `unknown`), cited URLs, whether the brand or product was mentioned, and completed versus failed counts. Never infer a fixed prompt suite from a domain; the owner supplies or approves the suite.

When comparing two dated citation runs, require matching prompts, provider surface, language, locale and search mode, and report any change in exposed model identity or coverage. Keep mismatched runs separate without a comparative improvement claim. Report citation frequency only within that sample with its completed denominator; never present a sample rate as a universal rank or causal proof that a site edit changed placement.

### Repair route, recovery and packaging

In improvement mode:
1. Run assessment first to produce the dated run directory and findings.
2. For each selected repair, record consumer repository, base commit, affected URLs/source paths, observed defect, proposed behavior, current authorization and concrete check.
3. Route preserved-contract fixes (such as broken canonicals, duplicate titles, missing schema matching visible copy, or WAF/robots defect repairs) through `vh-adlc` bounded maintenance (`references/lifecycle.md`). Route new site behavior, new permissions, new publishing formats or delivery policy through a separate accepted consumer feature. Never create a duplicate feature or bypass a claimed writer's handoff.
4. Observe a failing baseline or regression before editing, edit canonical source inputs (not generated build output directly), run the consumer's real build and checks, and hand off for independent review. Shipping, pushing, PR creation, merging, deployment and live IndexNow submission remain separate authority boundaries.

For concurrent runs, retries and rollback:
- Concurrent assessments write distinct new run directories (`-2`, `-3`, and so on).
- Repairs follow single-writer claim/handoff rules, preserve unrelated staged and untracked files, and stop if the base commit or selected source drifted incompatibly.
- Partial patches or failed required checks stay visibly incomplete in the task record and resume from actual Git state.
- Retrying an improvement request reuses the existing task and rechecks current authorization; it never replays an earlier ship or IndexNow submission permission.
- Rolling back the plugin leaves consumer commits and run directories intact; consumer source rollback uses normal Git review and production rollback requires its own authority.

Update the existing skill, agent, SEO reference, authority and lifecycle references, user guides (`docs/user-guides/workflows.md`, `docs/reference/compatibility.md`), both plugin manifests (`plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`) and both marketplace manifests (`.claude-plugin/marketplace.json`, `.agents/plugins/marketplace.json`) together. Do not add a second SEO skill. Keep all existing v0.58.0 `tests/vh-adlc/seo.test.ts` assertions passing (including paid-provider exclusions and Semrush absence) and bump the plugin version from current `main` (`0.48.0`) per repository version policy.

## Acceptance Criteria

- [ ] AC-01: Ordinary `vh-adlc-seo` assessment runs keep the v0.58.0 report-only boundary (writing only the run directory and never editing repository files or adapters), while explicit `vh-adlc-seo improve` requests (or equivalent natural-language requests) route authorized fixes into the consumer's existing vh-adlc lifecycle.
- [ ] AC-02: `plugins/vh-adlc/references/seo.md` includes a dated official provider matrix covering Google, Bing/Copilot, OpenAI, Anthropic Claude, Perplexity and xAI/Grok, separates search crawlers, training crawlers and user-triggered fetchers, defines bounded diagnostic user-agent checks (flagging 403/WAF blocks without calling them verified crawler traffic), and preserves training policy on touched paths.
- [ ] AC-03: `plugins/vh-adlc/references/seo.md` defines entity-clarity checks (canonicals, titles/descriptions, JSON-LD matching visible content, brand-to-product links), answer-first positioning checks grounded in source, conditional rules for optional `llms.txt` and IndexNow without unsupported ranking claims, and a provider registration and domain-verification guide (Google Search Console, Bing Webmaster Tools, OpenAI ChatGPT Business Hub, plus non-portal providers) allowing improvement mode to prepare owner-supplied verification files or meta tags without automatic account signup or DNS edits.
- [ ] AC-04: `plugins/vh-adlc/references/seo.md` preserves source, property, period, engine/surface and dimension provenance for GSC, Bing Webmaster Tools and Bing AI Performance exports, keeps unavailable dimensions `null`, and defines scoped citation-observation recording and comparable-run rules (exact prompts, branded/unbranded split, completed/failed denominators, separate mismatched runs, no unapproved queries or paid APIs).
- [ ] AC-05: `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/references/lifecycle.md` and `plugins/vh-adlc/references/authority.md` specify the improvement-mode repair route (assessment first, maintenance vs. accepted consumer feature, failing baseline before edit, canonical source edits, single-writer handoff, base-drift stop, no replayed ship/submission permission, preserved unrelated work).
- [ ] AC-06: Packaging manifests, marketplace entries, `docs/user-guides/workflows.md` and `docs/reference/compatibility.md` agree on assessment versus improvement mode, existing v0.58.0 adapters remain compatible without new mandatory keys, and `bun test tests/vh-adlc --parallel --timeout 60000` passes including expanded `tests/vh-adlc/seo.test.ts` contract tests.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Extend `tests/vh-adlc/seo.test.ts` with static contract assertions checking `SKILL.md`, `vh-adlc-seo.agent.md`, `references/seo.md`, `references/lifecycle.md` and `references/authority.md` for ordinary assessment write confinement, explicit `vh-adlc-seo improve` routing, natural-language routing parity, and refusal of edits when repair scope is missing. |
| AC-02 | Extend `tests/vh-adlc/seo.test.ts` to verify all six provider families (Google, Bing/Copilot, OpenAI, Claude, Perplexity, xAI/Grok), dated official citations, separation of search/training/user fetchers, diagnostic user-agent check rules (distinct from verified crawler traffic, detecting 403/WAF blocks), and training-policy preservation rules in `references/seo.md`. |
| AC-03 | Extend `tests/vh-adlc/seo.test.ts` to verify entity-clarity rules (canonical, JSON-LD agreement with visible content, brand-to-product linking), answer-first positioning rules grounded in canonical source, conditional `llms.txt` / IndexNow rules with no promised ranking gain, and provider registration/verification guidance (Google Search Console, Bing Webmaster Tools, OpenAI ChatGPT Business Hub, no automatic account signup or DNS edits) in `references/seo.md`. |
| AC-04 | Extend `tests/vh-adlc/seo.test.ts` to verify GSC/Bing/Bing AI Performance export provenance and `null` unavailable dimensions, citation-observation fields (prompt, branded/unbranded, provider, exposed model/locale, cited URLs, mention count, completed/failed counts), comparable-run mismatch rules, and retained paid-provider exclusions (`SEO_ABSENT` checks still pass). |
| AC-05 | Extend `tests/vh-adlc/seo.test.ts` to verify improvement-mode lifecycle routing (maintenance vs. accepted feature), failing-baseline requirement, canonical-source edits, concurrent assessment directory isolation, single-writer handoff, base-drift stop, and non-replay of prior ship or IndexNow submission authority across `references/seo.md`, `references/lifecycle.md`, `references/authority.md` and `vh-adlc-seo.agent.md`. |
| AC-06 | Run `bun test tests/vh-adlc --parallel --timeout 60000` on the final source. Verify `tests/vh-adlc/seo.test.ts`, `tests/vh-adlc/check.test.ts` and `tests/vh-adlc/triage/discovery.test.ts` pass, confirming manifest/marketplace agreement, updated `workflows.md` and `compatibility.md`, single `vh-adlc-seo` skill count, and backward compatibility with existing adapter keys. |

## Tasks

None yet; written once the revised document is planned.

## Open Questions

None. The owner confirmed on 18 November 2026 and 9 December 2026 to keep local preparation followed by vh-adlc review and shipping, preserve AI-training policy on touched paths, cover major AI providers including xAI/Grok, and keep the operation reusable across any brand via each adopter's SEO adapter. Future consumer site repairs, prompt suites and live submissions keep their own separate authority.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-18 | R-1 | spec | `f69e8e2b0905eb98eb12e6b9f3c523b5967d004b` | unknown | procedural | Two should-fix findings in comparison and retry proofs; model identity not attested. |
| 2026-11-18 | R-2 | spec | `aabe627e581deb520bc74b1478aba4efd9037cfc` | unknown | procedural | No findings; model identity not attested. |
| 2026-11-18 | R-3 | spec | `2ad0443a658b40fd2d69a1d958370c620f730c49` | unknown | procedural | No findings; model identity not attested. |
| 2026-11-19 | R-3 | spec | `2ad0443a658b40fd2d69a1d958370c620f730c49` | n/a | n/a | accepted by owner |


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

## Sources

- [SEO assessment feature](seo-assessment.md): merged v0.58.0 free-sources assessment contract, static test baseline, and revision note for this spec.
- Merged `plugins/vh-adlc/references/seo.md`, `plugins/vh-adlc/agents/vh-adlc-seo.agent.md`, `plugins/vh-adlc/skills/vh-adlc-seo/SKILL.md` and `tests/vh-adlc/seo.test.ts` at `main` commit `6f243f3725c0dd716d6af9358b79d08f9d3cf8c5`: base write boundary, curl procedure, paid-provider exclusions and static test structure.
- Live bounded `curl` and web-search observations of `https://stackweaver.sh` and `https://vhco.pro` on 9 December 2026: baseline robots, sitemap, HTML metadata, JSON-LD, diagnostic crawler responses and unbranded search gap.
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots), checked 18 November 2026: independent search, training and user-triggered fetcher controls.
- [Google AI features and your website](https://developers.google.com/search/docs/appearance/ai-features), checked 18 November 2026: conventional SEO eligibility and separate Gemini training control.
- [Bing AI Performance public preview](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/), checked 18 November 2026: cited pages, grounding-query samples and interpretation limits.
- [IndexNow setup](https://www.bing.com/indexnow/getstarted), checked 18 November 2026: ownership key, hosted key file and submission steps.
- [Anthropic crawler controls](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), checked 18 November 2026: distinct search, training and user fetchers.
- [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers), checked 18 November 2026: search crawler and user fetcher guidance.
- Engineering conventions and `guides/humanize-prose.md` at `vhco-pro/docs@ad0abe541e165aef8a84c2dba682a7e51fdb2a31`: feature-document standard, severity by consequence, prose rules and delivery boundaries.
