# SEO agent: what it misses for AI answers (2026-12-25)

Conventions: vhco-pro/docs@6be2e0614b4d69c778986319dc45a211855e3800 (repository pin); prose edited with guides/humanize-prose.md.

An adopter reported that their product site reaches the first results page for some search
combinations, yet Google's AI answers and other AI search engines do not recognise the product.
This review reads the `vh-adlc-seo` skill, agent and procedure at `6f671969` and runs one live
assessment twice: once as the current procedure directs, and once with extra checks. It lists what
the current procedure cannot find. Two feature documents take the gaps forward:
[SEO answer-engine readiness](../specs/seo-answer-engine-readiness.md) and
[SEO answer-engine observations](../specs/seo-answer-engine-observations.md).

The assessed site is a public product site for a self-hosted developer tool, with 115 sitemap URLs.
Its name and findings stay in the adopter's own repository.

## Verdict

The procedure covers crawl access well and stops at the site's edge. An answer engine decides
whether to name a product from what its search index returns for the question, and from whether
other sources describe the product the same way. The procedure looks at neither. It never runs a
search, never opens a page outside the site's own origins, and can only record citations from an
export the owner is unlikely to have. On the assessed site every current check passed, while
five web searches for the product's own category returned competitors and not the product.

## What the current procedure reports

Run as `plugins/vh-adlc/references/seo.md` directs, the assessment found a healthy site:

| Check | Result |
| --- | --- |
| `robots.txt` | 200, `User-agent: *`, `Allow: /`, one sitemap line |
| Sitemap | 200, 115 URLs |
| Diagnostic crawler probes (five search tokens) | all 200 with the full body |
| Canonical, title, description on 12 inspected pages | present and distinct |
| Core copy in initial HTML | present on every inspected page |
| JSON-LD | present on the home page and articles |
| `/llms.txt` | present |

The procedure would raise thin entity markup as its main finding. It would report citation
observations and measured visibility as coverage gaps, because no export exists. That report is
accurate and does not explain the owner's problem.

## What the extra checks found

| Extra check | Observation | Why the current procedure cannot see it |
| --- | --- | --- |
| Web search for five category and brand queries | Zero results from the site. Six competing products named, through directory, list and vendor comparison pages | No rule gives the agent's web search tool a role (gap 1) |
| Web search for the bare product name | Two unrelated entities with near-identical names; the product absent | No name-collision check (gap 3) |
| Public repository metadata | Zero stars on every public repository, no website link set on any of them, the product split over several repositories with none named as the product | Requests go only to site origins (gap 2) |
| Knowledge base, package registries, community archive | No knowledge-base item; listed in one of three relevant registries, with an empty description; no community thread | Same (gap 2) |
| Response headers of the Markdown documentation | Served as `application/octet-stream` | Headers are never read (gap 5) |
| Links and claims in `/llms.txt` | Every link resolves, but its statement about where Markdown pages live is false for a page the site lists | `llms.txt` is "optional" and never verified (gap 6) |
| User-fetcher tokens | 200 for all three tested | Only search tokens are probed (gap 7) |
| Home page definition | The main heading is the product name alone; the first sentence names no category a reader would search for | "Answer-first positioning" has no test (gap 8) |
| JSON-LD depth | No `sameAs`, no organisation URL, no publisher, no author URL, no markup on documentation or product pages, FAQ text without markup | Presence-only check (gap 4) |

## Gaps

### 1. The agent never observes retrieval

The agent's tool list includes `WebSearch` and `WebFetch`
(`plugins/vh-adlc/agents/vh-adlc-seo.agent.md:4`). The procedure mentions neither. The adapter may
supply "target unbranded category queries" (`plugins/vh-adlc/references/seo.md:40`), and the only
use the procedure makes of them is to map them to pages on the site
(`plugins/vh-adlc/references/seo.md:211`). Whether any search index returns the site for those
queries, and which products it returns instead, is never recorded.

This is the largest gap. A search-grounded answer can only cite what its retrieval step returns.
The host's web search tool is itself such a retrieval step, costs nothing extra and needs no
account. One dated search per supplied query gives the report its first real evidence about AI
visibility: the site appears or it does not, and these other sources and products do.

### 2. The agent cannot look off-site

"Site requests go only to site origins" (`plugins/vh-adlc/references/seo.md:66`). The rule is
right for crawling. It also blocks the handful of read-only lookups that show whether anything
outside the site says the product exists: the public source repository, the package registries the
product publishes to, an open knowledge base, community archives with a free search API. An answer
engine weighs those sources when deciding what a name refers to. When they are empty, the site is
the only witness to its own product.

### 3. No name check

Nothing asks whether the brand name is unique. A product that shares its name with a company, a
library class or a common phrase needs a qualifying category in titles and descriptions, and needs
`sameAs` links, more than a product with a unique name does. One search for the bare name answers
the question.

### 4. Structured data is checked for presence only

The procedure lists six types and says markup "must agree with visible content"
(`plugins/vh-adlc/references/seo.md:154`). It does not say what a useful entity description
contains. Missing rules:

- the product, its publisher and its author are linked, not repeated as bare names;
- `sameAs` points at the official profiles ([schema.org sameAs](https://schema.org/sameAs): "URL of
  a reference Web page that unambiguously indicates the item's identity");
- articles carry publisher and dates, and the visible date matches;
- every JSON-LD block parses;
- page types the site has (documentation, comparison, product) carry markup at all.

It also lists `FAQPage` without the caveat that Google shows that rich result only for government
and health sites. FAQ markup is still machine-readable; the report should not promise a search
feature from it.

### 5. Response headers are invisible

"Response headers, `X-Robots-Tag` included, are not checked"
(`plugins/vh-adlc/references/seo.md:69`). That hides the content type of machine-readable files,
header-level `noindex`, and `Link` canonicals on alternate formats. curl can print named headers
only, with `-w '%header{content-type}'`, so the procedure can read a short allowlist without
letting cookies or other headers into the session.

### 6. `llms.txt` is never verified

The procedure treats `/llms.txt` as optional and warns against ranking claims
(`plugins/vh-adlc/references/seo.md:158`), which is correct: Google states that Search "doesn't use"
such files. Coding agents and user-triggered fetchers do read them. When the file exists, nothing
checks that its links resolve, that they stay on owned origins, that its statements about the site
are true, or that it is served as text.

### 7. The probe set and provider table are narrow and undated in practice

Probes cover five search tokens (`plugins/vh-adlc/references/seo.md:97`). The tokens that fetch a
page while a person waits for an answer (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) are in
the table and not probed, and a firewall rule can block one class and not the other. The table
carries a "Last checked" date (`plugins/vh-adlc/references/seo.md:103`) with no rule for what a run
does when that date is old.

### 7a. Google's two eligibility conditions are not checked

Google states two conditions for its generative AI features beyond ordinary indexing: the page must
be "eligible to be shown in Google Search with a snippet", and the site "must be included in Search
generative AI features in Search Console". The procedure reports `noindex` and never looks for
snippet restrictions (`nosnippet`, `max-snippet:0`, `data-nosnippet`) in the robots meta tag or the
`X-Robots-Tag` header. Its owner checklist (`plugins/vh-adlc/references/seo.md:160`) does not ask
the owner to confirm the Search Console inclusion setting.

### 8. Answer content has no rubric

One sentence asks the agent to "evaluate answer-first positioning"
(`plugins/vh-adlc/references/seo.md:156`). Two careful agents would check different things. The
checks that matter are few and observable:

- the home page states in one sentence, in initial HTML, what the product is, its category and who
  it is for;
- that sentence, or one consistent with it, appears on each owned surface: page description,
  JSON-LD description, `llms.txt`, repository and registry descriptions;
- for each supplied category query, one page answers it directly near the top, with the product's
  limits stated;
- comparison pages name the alternatives, use a table of checkable facts and cite the other
  product's own documentation;
- pages that will date carry a visible date.

### 9. Measurement has no free path

Citation observations need "owner-supplied answer exports or an explicitly authorized provider
interface" (`plugins/vh-adlc/references/seo.md:197`). No owner has such an export on day one, so the
section is a coverage gap on every run. Free sources exist and the procedure names only part of
them:

| Source | What it measures | Named today |
| --- | --- | --- |
| The host's web search tool | Whether a search index returns the site for a query | no |
| A prompt suite the owner runs by hand in each assistant | Whether an answer names or cites the product | accepted, but no template and no prompts are proposed |
| Bing Webmaster Tools AI Performance export | Citations in Microsoft AI answers, sampled | yes |
| Site analytics or CDN export filtered by AI referrer host | Visits that arrived from an assistant | only `utm_source=chatgpt.com` |
| Server or CDN log export filtered by crawler token | Which AI crawlers fetch which pages | no |
| Google Search Console generative AI performance report, as an export | How the site performs in AI Overviews and AI Mode | no; the procedure names Search Console only for verification, sitemaps and classic performance |

Nothing proposes a prompt suite for the owner to approve, so the owner never supplies one. Nothing
stores observations in a form a later run can compare.

### 10. The report has no place for the result

Viability is rated "per dimension" (`plugins/vh-adlc/references/seo.md:265`) and the dimensions are
not named. Findings carry no dimension field, so an answer-engine gap sits in one ranked list with
a missing image description. An owner asking "why do AI answers not know us" has to assemble the
answer.

## What should not change

- No paid API, no provider credential, no account login by the agent.
- Robots rules still bind every request to a site origin.
- No ranking or citation promise from any file or markup. Google's guidance is that no special file
  or markup is needed for its AI features, that structured data "isn't required", and that seeking
  inauthentic mentions across the web does not help. The report should say so when it recommends
  markup for other readers, and it should only ever ask for profiles the adopter really maintains.
- Missing data stays a coverage gap, never a zero.
- The adapter keeps the adopter's names, markets and prompts. The shared package names none.

## Proposed features

| Feature document | Closes gaps |
| --- | --- |
| [SEO answer-engine readiness](../specs/seo-answer-engine-readiness.md) | 2, 4, 5, 6, 7, 7a, 8 |
| [SEO answer-engine observations](../specs/seo-answer-engine-observations.md) | 1, 3, 9, 10 |

## Sources

- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features): no special file, markup or Markdown is needed for Google's AI features and Search does not use them; structured data is not required; a page must be eligible for a snippet and the site included in generative AI features in Search Console; Search Console has a generative AI performance report (read 2026-12-25).
- [Google: FAQPage structured data](https://developers.google.com/search/docs/appearance/structured-data/faqpage): the FAQ rich result is shown only for well-known government and health sites (read 2026-12-25).
- [OpenAI crawlers](https://developers.openai.com/api/docs/bots): `OAI-SearchBot` surfaces sites in ChatGPT search; `ChatGPT-User` and `GPTBot` are separate tokens (read 2026-12-25).
- [Anthropic crawler controls](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): `Claude-User` fetches pages when a person asks a question; `ClaudeBot` collects training data (read 2026-12-25).
- [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers): `PerplexityBot` surfaces sites in results; `Perplexity-User` acts for a user request (read 2026-12-25).
- [Bing: AI Performance in Webmaster Tools](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview): citation counts are a sample, aggregated across surfaces, and indicate no ranking (read 2026-12-25).
- [The /llms.txt file](https://llmstxt.org/): a proposal for a file that helps agents use a website (read 2026-12-25).
- [schema.org sameAs](https://schema.org/sameAs): the definition quoted in gap 4 (read 2026-12-25).
- [curl manual](https://curl.se/docs/manpage.html): `%header{name}` in `--write-out` prints one named response header (read 2026-12-25).
