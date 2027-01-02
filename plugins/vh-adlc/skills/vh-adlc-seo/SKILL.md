---
name: vh-adlc-seo
description: Assess a website's technical SEO, measured search visibility and content opportunities from free sources and the exports the adopter lists, saving one dated run directory. Use for website SEO audits and search-readiness assessments; it calls no paid API and does not publish or fix anything.
---

# Website SEO assessment

This skill runs in the current session: read `agents/vh-adlc-seo.agent.md` and
`references/seo.md` from the plugin root, two directories above this skill, and
follow them. Read the adopter's SEO adapter; its domains, markets and output
location stay outside the shared package.

Start in this order, which replaces the online start in `references/loop.md`:

1. Run `curl --version` by itself, as the run's first shell command.
   Below 7.84.0, stop there: name the version the run needs, and start neither the
   installer nor `knowledge`.
2. Resolve the verified binary from its cache:
   `bash <plugin root>/scripts/ensure-vh-adlc.sh --offline`.
3. Request `conventions/documentation.md`, `conventions/feature-documents.md` and
   `guides/humanize-prose.md` with `knowledge --offline`, using the plugin pin in
   `knowledge.md`. When the repository's instructions link a page of the pinned docs,
   `AGENTS.md` included, request it with `knowledge` too; never fetch it with `curl`.

An assessment contacts no host for its own binary or pages. When the binary or a page is
not cached, stop before any site request and give the owner the setup commands: the
installer and the same `knowledge` call, both without `--offline`. Never run them yourself
during an assessment. Give them as one block that works as given in a new shell:

- Set a variable from the installer's output and call the binary through it, or call a
  cached binary by its absolute path. Never call a bare `vh-adlc`: the one on `PATH` may be
  unverified.
- Give `knowledge` the assessed repository with `--repo`, the pin from `knowledge.md` with
  `--plugin-pin`, and every page the run needs that is not known to be cached.
- Write absolute paths and use no variable the block does not set. When this session's
  environment sets `XDG_CACHE_HOME`, export the same value first.

Read the resolved pages and report their revision. Use the knowledge failure handling
in `references/loop.md`. The run adds no onboarding files. Without a repository pin
it works with the plugin pin and reports the missing pin. An SEO assessment is a
report, not a software feature, and changes no feature state.

After the offline start and the paid-provider check, apply the adapter's authority
limits before any host web search. Follow the Search observations and Prompt sheet
rules in the procedure. Read only the exports and filled sheets the adapter lists.

Every action follows `references/authority.md`. Ordinary assessment writes only its run
directory, and edits the report's prose with `guides/humanize-prose.md`.

When the request or adapter supplies reader questions or unbranded category queries,
the report maps them to the inspected pages under Question coverage in `references/seo.md`.
When the adapter lists official profiles, the run reads them within the limits under
Official profiles in `references/seo.md`; it requests no other host outside the site.

## Assessment versus improvement mode

`vh-adlc-seo <site or brief>` runs a report-only assessment.
`vh-adlc-seo improve <repository and scope>` (or an explicit natural-language request to apply repairs in a named repository) enters improvement mode and routes reproduced, authorized fixes through the consumer's existing vh-adlc bounded maintenance or accepted-feature procedure.
If scope is missing, run assessment and propose the concrete repair set before any edit.

Must route to improvement mode:
- "vh-adlc-seo improve <repo> fix missing canonical on homepage"
- "fix the missing canonical and Organization JSON-LD in <repo> using vh-adlc-seo"
- "apply the approved SEO metadata repairs to <repo>"

Must stay in assessment mode:
- "vh-adlc-seo https://example.com"
- "what could improve SEO and AI discovery on example.com?"
- "audit AI crawler access for example.com"
