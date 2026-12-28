---
status: in-progress
status_description: "Built, with the proof through the Codex route recorded; R-3 found every criterion met except AC-05, which it could not run inside the review sandbox; waits for the owner's decision on it (see Handoff under Tasks)."
issue: https://github.com/michielvha/vh-adlc/issues/361
branch: feat/conventions-source
goal: "A repository selects its own public, version-pinned conventions repository with one line in AGENTS.md, and every vh-adlc operation, check and review uses exactly that source or stops."
covers:
  - internal/knowledge/
  - internal/report/report.go
  - schema/vh-adlc.schema.json
  - cmd/vh-adlc/conventions_source_test.go
  - cmd/vh-adlc/testdata/golden/
  - plugins/vh-adlc/scripts/loop/pages.ts
  - plugins/vh-adlc/scripts/loop/delivery.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/triage/controller.ts
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/review-protocol.md
  - tests/vh-adlc/loop/pages.test.ts
  - tests/vh-adlc/loop/pages-stub.ts
  - tests/vh-adlc/triage/engineering-inputs.test.ts
  - docs/user-guides/configuring-a-repository.md
  - docs/concepts/how-the-loop-works.md
  - docs/reference/cli.md
  - docs/reference/compatibility.md
---

# Plan: Choose the conventions repository in AGENTS.md

One line in `AGENTS.md` names the public conventions repository and commit that vh-adlc follows. Without that
line the current pin or the plugin's default applies.

## Context

### Owner summary

vh-adlc reads its engineering rules from `vhco-pro/docs`. A repository can pin a revision of it but cannot use
another repository. A team that tries gets no error: vh-adlc ignores the link and applies the plugin's default
rules.

After this change, one line in `AGENTS.md` selects the source:

```markdown
Conventions source: https://github.com/example-org/conventions/blob/<full commit SHA>/AGENTS.md
```

Every check, operation and independent review then reads that repository at that commit, and reports name it. A
malformed line, two sources that disagree, or a page that cannot be read stops the work with a message. vh-adlc
never falls back to the default in those cases.

Repositories without the line keep the default rules and their existing `vhco-pro/docs` pins. They see two
differences: the binary's JSON output names the repository used, and a review started with a conventions
revision other than the checkout's now always stays pending. Today it can still run when its pages are cached.

The cost is a small change to the resolver, four plugin scripts and their instructions, and one binary and
plugin release. An organization that uses this must keep a complete copy of the pages vh-adlc reads. It also
owns the status gates, because those are defined in its conventions. The plugin's own rules on permissions,
merging and GitHub security settings stay in force.

Left out: private repositories, sign-in, hosts other than GitHub, branches or tags, combining sources, and
making existing reviews stale when the source changes. Moving today's pin does not make them stale either.

Everyone working in such a repository needs the new version. An older plugin ignores the line and uses its
default rules.

Nothing is implemented; the Test Plan lists planned checks. The one advisory review returned six findings. Five
led to changes and one to a stated limit. Acceptance authorizes implementation on a feature branch and one pull
request. Merging and releasing follow their own approval.

### Background

**Harm.** An organization that adopts vh-adlc cannot use its own shared rules, and an attempt to do so silently
applies different ones. [Issue #361](https://github.com/michielvha/vh-adlc/issues/361) records the measurement:
with the repository name in the link changed, the resolver answered `source: plugin`. Few people are affected
today, but the failure does not heal and gives no error.

**Simplest alternative without machinery.** A team can already add local instructions, review lenses and a
project procedure on top of the `vhco-pro/docs` pin (`docs/user-guides/configuring-a-repository.md:14`). That
remains the better choice for one project's rules. It cannot replace the feature document format, the gates or
the delivery rules, and several repositories would each keep their own copy. This design changes a few lines in
the resolver that already does the work, so it is worth its cost.

Current state:

- The pin pattern accepts only `github.com/vhco-pro/docs` links (`internal/knowledge/knowledge.go:38`). With no
  match, the plugin pin applies (`internal/knowledge/knowledge.go:178`).
- Pages are fetched from a fixed `vhco-pro/docs` path and cached by revision alone
  (`internal/knowledge/knowledge.go:218`, `:225`).
- All commands that read conventions use this one resolver. The audit entry and the triage gate call the binary
  (`plugins/vh-adlc/scripts/audit/bootstrap.ts:18`, `plugins/vh-adlc/scripts/triage/lifecycle-gate.ts:15`).
- Three scripts work out the cache path themselves (`plugins/vh-adlc/scripts/loop/pages.ts:15`,
  `plugins/vh-adlc/scripts/loop/delivery.ts:43`, `plugins/vh-adlc/scripts/triage/controller.ts:165`), and so do two
  instruction files (`plugins/vh-adlc/references/loop.md:111`,
  `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:28`).
- A review whose pages are all cached starts without asking the binary which revision the checkout uses
  (`plugins/vh-adlc/scripts/loop/pages.ts:58`).
- `vh-adlc fresh` compares the normative baseline and covered paths, never the conventions revision
  (`internal/fresh/fresh.go:180`).
- A change to `AGENTS.md` can never use the contract-verified merge route
  (`plugins/vh-adlc/scripts/loop/merge.ts:16`).

## Scope

In scope:

- The `Conventions source:` line, its validation and its conflicts with an existing pin.
- One resolved source for the binary, the page cache, the reviewer dispatch, the skip-CI check and the pages
  triage copies into its confined run.
- The source repository's name in the binary's output and in the operations' reports.
- Public documentation of the line and of what the chosen repository must contain.

Out of scope, by name:

- Private repositories, credentials and any sign-in.
- Hosts other than github.com, and local paths. `--docs-source` stays a test option.
- Branches, tags and short SHAs.
- Several sources, inheritance or overlays.
- Changing `vhco-pro/docs`, its pin or the onboarding of a repository without a pin.
- The GitHub security settings policy. The plugin links one fixed page for it
  (`plugins/vh-adlc/references/security-settings.md:5`), and its helper implements that page, so it stays plugin
  policy like the permission rules.

Not handled: changing the source does not make an existing review stale, because moving today's pin does not
either. A repository that wants this can list `AGENTS.md` in a feature's `covers`.

Not handled: an older plugin ignores the line and applies its default rules, because released versions cannot be
changed. The documentation states the required version.

Not handled: vh-adlc does not check that the commit is on a branch of the named repository. The person who
reviews the `AGENTS.md` change chooses the commit, as with today's pin.

Not handled: `skip` and `delivery` do not check the source an operation passes to them, because they do not call
the binary and trust a passed SHA in the same way today. The operation passes what `vh-adlc knowledge` answered
(R-1 F-02).

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Conventions source | The public GitHub repository and full commit SHA that vh-adlc reads its engineering conventions from |

### The declaration

The line reads `Conventions source: https://github.com/<owner>/<repo>/blob/<sha>/AGENTS.md`, alone on its line.
It uses the `Name: value` form of `Feature documents:` and a link an agent can follow.

- `<sha>` is 40 lowercase hexadecimal characters. `<owner>` holds letters, digits and hyphens. `<repo>` also
  allows `.` and `_`, and is never `.` or `..`, so neither can leave its place in a URL or cache path.
- GitHub ignores case in names, so vh-adlc lowercases owner and repository before comparing, caching and
  reporting.
- A line counts as a declaration when it starts with `Conventions source:` in any case, after optional list,
  quote or emphasis markers. A declaration that does not have the exact form, list marker included, is
  `invalid-pin`, and the message shows the expected form. A near miss therefore never selects the default.

The resolver looks for the line in the three files it already reads pins from, and the documented place is
`AGENTS.md`. All declarations and `vhco-pro/docs` pins found there must name one repository and one SHA.
Otherwise the result is `invalid-pin`, listing each source with its files. A team that switches replaces its old
pin link. Declaring `vhco-pro/docs` itself is valid and equals the pin.

A link to another repository without the declaration still has no effect, so ordinary links in `AGENTS.md` never
become policy by accident.

### Resolution and failure

`report.Knowledge` gains `conventions_repository`, always present: `vhco-pro/docs` by default, otherwise the
declared `owner/repo`. `source` stays `repository` or `plugin`; a declaration reports `repository`. The output
keeps `schema_version` 1, because it only gains a field, and the published schema gains it too.

The fetcher takes the repository from the resolved source for its URL and messages. It still sends no
credentials. Existing results cover each failure:

| Case | Result |
| --- | --- |
| Malformed declaration, or sources that disagree | `invalid-pin` (exit code 5), before any request |
| GitHub answers 404 | `missing-page` (exit code 5), naming the page, repository and SHA; for a declared source it adds that the repository must be public |
| Network failure, another HTTP status, or `--offline` without a cached page | `unreachable` (exit code 5) |
| The feature document standard has no usable schema-1 rules block | `malformed` (exit code 3), as today; the message names the repository |

Operations already stop on the first three (`plugins/vh-adlc/references/loop.md:114`); that sentence gains
`malformed`. Pages already cached keep working while the source is unavailable. Otherwise the owner restores the
repository or changes the line.

The declared repository's rules block defines the statuses and gates, so an organization can make them weaker or
stricter. Permissions, merge approval, reviewer independence and the security settings policy come from the
plugin (`plugins/vh-adlc/references/authority.md`, `plugins/vh-adlc/references/security-settings.md`), and a
conventions source does not change them.

### Cache

`vhco-pro/docs` pages keep their path, `vh-adlc/docs/<sha>/<page>`. Pages from any other repository go to
`vh-adlc/sources/<owner>/<repo>/<sha>/<page>`. Two repositories never share an entry, so a wrong repository name
cannot be answered from another one's cached pages. Existing caches stay valid, and a rollback leaves only an
unused directory.

### Plugin scripts and instructions

Wherever an operation passes or states the conventions revision, a declared source is written
`<owner>/<repo>@<sha>`. A bare SHA means `vhco-pro/docs`. This applies to `--docs-revision` on `review`, `skip`
and `delivery`, so no command gets a new flag. One sentence in `loop.md` states the rule for all operations, and
the reviewer's instructions use it to find the cached pages.

- `docsCache` in `pages.ts` turns that value into the cache directory. `delivery.ts` uses the same function in
  place of its own copy of the path. So does `engineeringInputs` in `triage/controller.ts`, with the repository and
  SHA from the `knowledge` answer it already holds.
- `cacheReviewPages` always asks `vh-adlc knowledge`, also when every page is cached, and compares both repository
  and SHA with the answer. A mismatch leaves the review pending. The checkout decides the source, as
  `plugins/vh-adlc/references/loop-settings.md:249` already requires for the revision. With cached pages the call
  needs no network. An answer without the new field, from an older binary, counts as `vhco-pro/docs`.
- The review prompt names the source instead of the fixed `vhco-pro/docs`.

An operation that forgets the repository part therefore cannot review against the default by mistake. `skip` and
`delivery` then find no page and give the stricter answer, as for any uncached revision.

### Concurrency and release

Each run resolves the source from the checkout and keeps no state beyond the cache, whose writes are already
atomic (`internal/knowledge/knowledge.go:269`). The feature works from the first plugin version whose lock names
the new binary, and the compatibility page records both versions. A rollback returns to the default rules, so a
team that rolls back should expect them.

## Acceptance Criteria

- [x] AC-01: In a repository whose `AGENTS.md` declares a public conventions source, every `vh-adlc` command that reads conventions uses the pages and rules of that repository at that commit and reports the repository's name; two sources with the same SHA string stay separate, online and from the cache.
      Evidence: `TestConventionsSource` and `TestConventionsSourceCommands` pass in CI run https://github.com/michielvha/vh-adlc/actions/runs/51030663047 at `d24dbdfc56b5cc4f0ea2e8ee2a065ca772ba08e4`; manual fetch: the built binary, with a fresh cache and `Michielvha/VH-ADLC` declared at `ed4d90a5`, stored `README.md` in `vh-adlc/sources/michielvha/vh-adlc/<sha>/`, byte for byte the file at that commit; it then answered `missing-page`, because that repository holds no feature document standard. No repository other than `vhco-pro/docs` with a complete set of pages was used online.
- [x] AC-02: A malformed declaration, or declarations and pins that name different sources, makes those commands answer `invalid-pin` without any network request, with a message that names the problem.
      Evidence: `TestConventionsSourceInvalid` passes in CI run https://github.com/michielvha/vh-adlc/actions/runs/51030663047 at `d24dbdfc56b5cc4f0ea2e8ee2a065ca772ba08e4`: 20 malformed forms and 3 conflicts each give one `invalid-pin` finding and no request.
- [x] AC-03: When the declared source or one of its pages cannot be read, those commands answer `missing-page` or `unreachable` naming that repository, and never use pages from the default source; a source whose feature document standard has no usable rules block gives `malformed`, and operations stop on it.
      Evidence: `TestConventionsSourceUnavailable` passes in CI run https://github.com/michielvha/vh-adlc/actions/runs/51030663047 at `d24dbdfc56b5cc4f0ea2e8ee2a065ca772ba08e4`, with the default source usable in every case; the stop list in `plugins/vh-adlc/references/loop.md` names `malformed`.
- [x] AC-04: Without a declaration, pins, the plugin default, links to other repositories and existing caches behave as before, and the output differs only by the `conventions_repository` field.
      Evidence: the earlier `internal/knowledge` tests pass unchanged, with the added case of a link without a declaration, and the golden files changed only by the new field; CI run https://github.com/michielvha/vh-adlc/actions/runs/51030663047 at `d24dbdfc56b5cc4f0ea2e8ee2a065ca772ba08e4`.
- [ ] AC-05: An independent review in a repository with a declared source applies the conventions of that source, and stays pending when the dispatched source differs from the one the checkout declares, whether or not its pages are cached. The skip-CI check and the confined triage run read their pages from the declared source too.
      Evidence: `pages.test.ts`, `cli.test.ts`, `delivery.test.ts` and `engineering-inputs.test.ts` pass at `777fad9c4df2166ac4e8e83c1fee970c511513d3`, after main's changes to the review route. The spec review through the configured Codex route ran six times: four passed, one failed and one stayed pending (T9). The three runs fixed beforehand at `9d2328d3e5734b9018483a042ef9ed0ba5f0da79`, after T14, all passed. In every run the reviewer opened the declared source and no other. The trial source was placed in the cache, so these runs fetched nothing from GitHub.
      Evidence: R-3 at `af66b948` returned not verified: the reviewer ran inside the route's macOS sandbox, where the route cannot start a second reviewer, so it could not observe the run with the source's own rule. The mismatch, skip-CI and triage checks passed in that review.
- [x] AC-06: The public documentation shows how to declare a conventions source, which pages it must contain, what happens when it is invalid or unavailable, the limits in Scope, which policies stay with the plugin and the required version, and uses "conventions source" as the glossary defines it.
      Evidence: the four pages read against the Design and the glossary after the merge of main. The eight listed pages still match a search of `plugins/vh-adlc`, because main added no convention page name, and no public page says that only `vhco-pro/docs` can be used. The compatibility page names the required release by its line in the release notes, because the number exists only after the merge (T13). R-2 returned not met for a predicted version, so the re-check decided: R-3 at `af66b948` returned met.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `TestConventionsSource` in `internal/knowledge`: a test server holds two repositories with the same SHA and different rules blocks; each declaration gives its own feature root and repository name, mixed case included, first online and then with `--offline` on the shared cache. `TestConventionsSourceCommands` in `cmd/vh-adlc`: the built binary, with both sources in a temporary cache, runs `knowledge`, `find`, `lint`, `fresh`, `gate`, `next` and `review check` and names the declared source each time; the two rules blocks require different conditions for `planned`, so the same document passes `gate planned` under one source and fails under the other. One manual run fetches `README.md` from a public repository other than `vhco-pro/docs` and shows it in that source's cache directory |
| AC-02 | `TestConventionsSourceInvalid` in `internal/knowledge`, each case expecting `invalid-pin` and no request: short SHA, branch name, uppercase SHA, other host, `http`, missing or different page, `..` as repository, trailing text, a correct link in a list item, in bold or after a lowercase name, two declarations that differ, and a declaration beside a different `vhco-pro/docs` pin |
| AC-03 | `TestConventionsSourceUnavailable` in `internal/knowledge`: 404, a 500 answer, a closed server and a cold `--offline` cache, each with the default source's pages available on the server or in the cache; the result and message name the declared repository and no default page is requested. A standard without a rules block and one with schema 2 each give `malformed`. Read the stop list in `loop.md` for `malformed` |
| AC-04 | The existing `internal/knowledge` tests pass unchanged, plus a case where a link to another repository without a declaration resolves to the plugin default. The golden files change only by the new field, checked in the diff |
| AC-05 | `tests/vh-adlc/loop/pages.test.ts`: pages for `<owner>/<repo>@<sha>` are cached and read under that source; a bare SHA, another repository or another SHA leaves the review pending, both with an empty cache and with the pages of both sources cached; the skip-CI check gives different answers for two cached sources whose delivery pages differ. `tests/vh-adlc/triage/engineering-inputs.test.ts`: with different pages cached for both sources, `engineeringInputs` copies those of the declared one. One manual `cli.ts review` spec review through the configured Codex route in a scratch repository with a declared source, whose pages are placed in the cache beforehand: that source's feature document standard requires a line in Scope that `vhco-pro/docs` does not, the reviewed document lacks it, and the review passes the check when a returned finding cites that rule |
| AC-06 | Read the four documentation pages in `covers` against the Design and the glossary, compare the listed pages with a search of the plugin for convention page names, and search `docs/` outside `docs/specs/` and `docs/internal/` for statements that only `vhco-pro/docs` can be used |

## Tasks

Each task writes its test first and watches it fail before the change it names.

- [x] T1 `internal/report/report.go`, `internal/knowledge/knowledge.go`, `schema/vh-adlc.schema.json`, `cmd/vh-adlc/testdata/golden/` - every resolved report carries `conventions_repository`, `vhco-pro/docs` by default; the golden and schema tests fail on the missing field, then pass, and the golden diff holds only that field (AC-04)
      Evidence: `go test ./cmd/vh-adlc -run TestGolden -count=1` failed 21 cases on the missing field before the change; the golden cases, `TestSchema` and the `internal/knowledge` tests then pass. The golden files changed only by inserting the field. On macOS the two `clean` and `env` golden cases fail as on main, because those commands support Linux only; CI decides them.
- [x] T2 `internal/knowledge/conventions_source_test.go`, `internal/knowledge/knowledge.go` - the declaration, its validation and conflicts, and the fetch URL and cache path of the declared repository; `TestConventionsSource` and `TestConventionsSourceInvalid` fail because the line is ignored, then pass with the existing package tests unchanged (AC-01, AC-02, AC-04)
      Evidence: `go test ./internal/knowledge -run ConventionsSource -count=1` failed every declaration, malformed and conflict case while the line was ignored; the two controls without a declaration passed, as they must. The whole package then passes, its earlier tests unchanged, and the new tests pass ten times in a row. `golangci-lint run` reports 0 issues.
- [x] T3 `internal/knowledge/conventions_source_test.go`, `internal/knowledge/knowledge.go` - failures name the declared repository and never reach the default source; `TestConventionsSourceUnavailable` fails on the messages, then passes (AC-03)
      Evidence: `go test ./internal/knowledge -run ConventionsSourceUnavailable -count=1` failed the 404 case, which did not say that the repository must be public, and both rules block cases, which did not name the repository. The 500, closed server and cold offline cases already passed, because the T2 change put the repository in those messages. All six then pass, ten times in a row, and no case requests a page of the default source.
- [x] T4 `cmd/vh-adlc/conventions_source_test.go` - `TestConventionsSourceCommands` runs every document command of the built binary under two cached sources with different gates; it passes, and fails when the resolver ignores the declaration (AC-01)
      Evidence: `go test ./cmd/vh-adlc -run ConventionsSourceCommands -count=10` passes; with the resolver made to ignore the declaration, the same test failed at its first command with `unreachable` for `vhco-pro/docs`. The same document passes `gate planned` under one source and fails it on `all_met` under the other, which has the same SHA.
- [x] T5 `tests/vh-adlc/loop/pages.test.ts`, `tests/vh-adlc/loop/pages-stub.ts`, `plugins/vh-adlc/scripts/loop/pages.ts`, `plugins/vh-adlc/scripts/loop/delivery.ts`, `plugins/vh-adlc/scripts/loop/cli.ts` - reviews, `skip` and `delivery` read the named source's cache, and a dispatched source other than the checkout's leaves the review pending; the new cases fail first, then the `tests/vh-adlc/loop` tests pass (AC-05)
      Evidence: `bun test tests/vh-adlc/loop/pages.test.ts --timeout 60000` failed all 17 new cases before the change (the two earlier cases passed) and passes 19 of 19 after it, also five more times in a row. `bun test tests/vh-adlc/loop --timeout 60000` on macOS: 382 passed, 5 skipped, 9 failed. All nine are in `owner-asks-live.test.ts`, which imports none of the changed files and whose isolation probe finds no working `Read` call on this host; CI on Linux decides them.
- [x] T6 `tests/vh-adlc/triage/engineering-inputs.test.ts`, `plugins/vh-adlc/scripts/triage/controller.ts` - the confined triage run copies the declared source's pages; the test fails because it copies the default ones, then passes (AC-05)
      Evidence: `bun test tests/vh-adlc/triage/engineering-inputs.test.ts` failed the declared case because the copied pages came from `vhco-pro/docs`, and passes 2 of 2 after the change, with a binary built from this branch. `acceptance.test.ts` on macOS passes its 16 portable tests; the other eight need the Linux boundary (`/proc/self/ns`), so CI decides them.
- [x] T7 `plugins/vh-adlc/references/loop.md`, `plugins/vh-adlc/references/review-protocol.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` - how operations and reviewers name a source and find its pages, and `malformed` in the stop list; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes and a search finds no other instruction with the old cache path (AC-03, AC-05)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 121 passed and 1 failed, the check that a package change comes with a version change; T8 raises the version and reruns it. No instruction names the old cache path or a fixed `vhco-pro/docs` revision any more, and the stop list in `loop.md` reads `invalid-pin`, `missing-page`, `unreachable` or `malformed`. The change is instruction text, so no test failed first.
- [x] T8 `docs/user-guides/configuring-a-repository.md`, `docs/concepts/how-the-loop-works.md`, `docs/reference/cli.md`, `docs/reference/compatibility.md`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - the public documentation and plugin version 0.62.0; the page list matches a search of the plugin, and no public page says that only `vhco-pro/docs` can be used (AC-06)
      Evidence: `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/seo.test.ts tests/vh-adlc/blog.test.ts --timeout 60000` passes 243 of 243, including the version check that failed in T7. The eight listed pages match a search of `plugins/vh-adlc` for `conventions/`, `guides/` and `knowledge/` page names. Three names are left out on purpose: `guides/onboard-a-repository.md` is read only without a pin or declaration, `conventions/repository-security.md` is fixed plugin policy, and `conventions/typescript.md` is an example of an optional page. A search of the public docs for `vhco-pro/docs` and for the conventions pin finds no statement that only that repository can be used.
- [x] T9 `docs/specs/conventions-source.md` - the two manual runs of the Test Plan, a fetch from a public repository and a spec review through the Codex route, recorded with their results (AC-01, AC-05)
      Evidence: the built binary, with a fresh cache and `Michielvha/VH-ADLC` declared at `ed4d90a5`, stored `README.md` in `vh-adlc/sources/michielvha/vh-adlc/<sha>/`, byte for byte the file at that commit; it then answered `missing-page`, because that repository holds no feature document standard. Every run of `bun tests/vh-adlc/conventions-source/run.ts` with the real reviewer, `gpt-6.2-sol` attested from its session log, on macOS on 26 and 27 December 2026:

      | Run | Commit | Rule in the page | Result |
      | --- | --- | --- | --- |
      | 1 | `777fad9c` | under Sections | passed; the reviewer read part of the page, and the rule was in it |
      | 2 | `3db96f52` | under Sections | failed: one valid finding, none on the rule. The orchestrator ran it on a fresh clone. The reviewer opened the declared source only, but no command printed the part with the rule |
      | 3 | `9d2328d3` | at the top | pending: the reviewer named its model `GPT-6`, and the route refuses that name beside the attested ID ([#487](https://github.com/michielvha/vh-adlc/issues/487)). The refused reply cited the rule; it is not counted |
      | 4, 5, 6 | `9d2328d3` | at the top | passed, three in a row, each citing the rule against Scope |

      Before run 4 the series was fixed at three passes, with every start recorded and any failure ending it. No start was replaced. A reviewer that skips most of a conventions page is a weakness of the review route for every source, tracked in [#486](https://github.com/michielvha/vh-adlc/issues/486).
- [x] T10 `docs/specs/conventions-source.md` - the full Go and plugin suites pass in CI at the implementation commit, recorded with the run (AC-01, AC-02, AC-03, AC-04, AC-05)
      Evidence: CI run https://github.com/michielvha/vh-adlc/actions/runs/51030663047 at `d24dbdfc56b5cc4f0ea2e8ee2a065ca772ba08e4`: all jobs passed. `verify` ran the Go suite on Linux; `checker` ran the full plugin suite with 5311 passed, 30 skipped and 0 failed; `checker-macos` ran its portable subset with 1578 passed, 2 skipped and 0 failed.
- [x] T11 `tests/vh-adlc/loop/pages.test.ts`, `plugins/vh-adlc/scripts/loop/pages.ts`, `docs/user-guides/configuring-a-repository.md`, `docs/reference/compatibility.md` - the fixes for R-2: a bare revision that is no plain SHA cannot leave the cache's `docs/` directory, the page table names implement and ship, and no page names a predicted version; the new skip-CI case fails first, then the loop and triage tests pass (AC-05, AC-06)
      Evidence: `bun test tests/vh-adlc/loop/pages.test.ts -t skip-CI` failed because `../sources/example-org/conventions/abc` read another source's page. After the fix the pages, CLI, delivery and engineering-inputs tests pass 61 of 61.
- [x] T12 `tests/vh-adlc/conventions-source/run.ts` - a script that performs the Codex proof of AC-05 and keeps its result; it passes with a stand-in reviewer that reads the declared source and fails with one that does not (AC-05)
      Evidence: `bun tests/vh-adlc/conventions-source/run.ts <settings file>` with two stand-in reviewers on macOS: exit 0 and `passed` when the reviewer cited the source's own rule from the page the prompt names, exit 1 and `failed` when it answered `NO FINDINGS`. The trial pages were gone from the user cache after both runs. This proves the script; T9 is the run with the real reviewer.
- [x] T13 `docs/reference/compatibility.md`, `docs/user-guides/configuring-a-repository.md`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - main merged, with what its changes ask of this feature: the compatibility page identifies the required release without a predicted number, the user guide names two section names a source must keep and says that the plugin's reviewer instructions limit what a spec review raises, and the third manifest has the same version; the checker tests pass (AC-05, AC-06)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes 135 of 135 with the three manifests equal. The conflicts in the merge were the version, one import line and four golden files, which keep main's `inherited` and `uncovered_paths` beside `conventions_repository`.
- [x] T14 `tests/vh-adlc/conventions-source/run.ts` - the trial's rule opens the page, so the proof measures which source the reviewer reads and not how much of it; the stand-in that reads the source passes and the one that does not fails (AC-05)
      Evidence: at `9d2328d3e5734b9018483a042ef9ed0ba5f0da79` the two stand-ins give exit 0 with `passed` and exit 1 with `failed`. The scratch repository does not mention the rule.

### Handoff

Main is merged at `777fad9c` and again at `5a65a80b`, and draft PR https://github.com/michielvha/vh-adlc/pull/485 is
open. What the first merge changed in the code R-2 reviewed, so the re-check covered it:

- `review-route.ts` (#441, #453, #463): a review through Codex is stored only when a command returned text of the
  document, and the export and the settings come from the commit's own tree. AC-05.
- `vh-adlc-reviewer.agent.md` and `review-protocol.md`: the plugin now limits what a spec review raises, over the
  feature document standard of the source. AC-05 and AC-06.
- `internal/doc`, `internal/gate`, `internal/fresh`, `internal/review` and `internal/rules`: the commands of AC-01
  read documents more strictly, and the binary now fixes the section name `Review Log`, as it already fixed
  `Open Questions`, so a source cannot rename it. AC-01, and AC-06 for the sentence that says so.

Compared with `git diff f1323e3e` per path, these are the same bytes as R-2 judged: `internal/knowledge`,
`internal/report`, `internal/next`, `internal/settings`, the schema, `delivery.ts`, `triage/controller.ts` and
`conventions_source_test.go`. The stop list in `loop.md` is unchanged too, so AC-02, AC-03 and AC-04 rest on what R-2
judged. `pages.ts` changed only by T11.

The second merge changed nothing that R-3 judged. Compared per file, the feature's change against main is the same
before and after it, apart from the version. `cli.ts` and `review-route.ts` gained cancellation, a resolved re-check
base and another way to make the private clone (#488, #491, #495); how a source is resolved, checked and passed to
the reviewer did not change. The new `jobs` command reads no conventions.

The plugin version is 0.65.0 in the three manifests, which are outside `covers`. Left, in this order:

1. AC-05 waits for the owner's decision. R-3 could not start the route from inside the review sandbox, because macOS
   sandbox profiles do not nest, and the convention accepts `met` only for evidence observed in the review itself.
   The proposal is a residual with its own issue. Otherwise a third implementation review, which also needs the
   owner's yes, runs where it can start the route itself.
2. With every criterion `met` or residualised, run `git fetch origin main` and `vh-adlc gate complete`, set `complete`, remove this
   subsection and commit with the gate's line.
3. Check that 0.65.0 is still free on main, push and mark the PR ready. The owner decides the merge.

## Open Questions

None.

## Deferred

- D-01: `skip` and `delivery` check the passed conventions source against the checkout. From: R-1 F-02, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-22 | R-1 | spec | `762ff836` | gpt-6.2-sol | procedural | 6 should-fix: 5 applied, 1 answered with a stated limit (F-02). F-01 compares with the checkout, not the reviewed commit, as loop-settings.md already requires |
| 2026-12-22 | R-1 | spec | `11787f3b1d4982ce284e7005427b4d1406eb3e38` | n/a | n/a | accepted by owner |
| 2026-12-22 | R-2 | implementation | `f1323e3e` | gemini-4-neon-high | procedural | AC-01 to AC-04 met, AC-05 not verified (the Codex run), AC-06 not met (a predicted version); 1 should-fix and 1 nit, both applied in T11. The orchestrator ran it from its own session in place of the configured Codex route, as the owner chose, and added one paragraph of facts to the prompt: no full suite in that sandbox, public CI runs and no Codex until 26 December. The reply says `MODEL: unknown`; the name comes from the event log |
| 2026-12-27 | R-3 | implementation | `af66b948` | gpt-6.2-sol | procedural | Re-check of AC-01, AC-05 and AC-06 through the configured Codex route: AC-05 not verified, because the reviewer's sandbox cannot start the route a second time; the other five met; no findings |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Plugin scripts and instructions; AC-05; Test Plan AC-05
EVIDENCE: `plugins/vh-adlc/scripts/loop/pages.ts:58` returns immediately when all dispatched pages are cached, before checking the resolved source. The existence of a separate cache directory does not prevent a review from using an incorrect source whose pages were cached earlier. Furthermore, the knowledge call at line 60 reads the current checkout rather than the reviewed commit.
PROPOSAL: Verify the dispatched source against the declarations at the reviewed commit regardless of cache availability. Test mismatches with both caches populated and with different declarations at HEAD and the reviewed commit.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Plugin scripts and instructions; Acceptance Criteria; Test Plan AC-05
EVIDENCE: `plugins/vh-adlc/scripts/loop/cli.ts:171` and `:178` trust the supplied `--docs-revision`. Changing the cache path alone still allows skip and delivery decisions against an unrelated cached convention. The criteria do not require these commands to reject a source mismatch.
PROPOSAL: Require both commands to verify the source identity before making their decisions. Test correct and mismatched source identities with different delivery policies already cached.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Current state; covers; Design, Plugin scripts and instructions; Acceptance Criteria
EVIDENCE: `plugins/vh-adlc/scripts/triage/controller.ts:155-169` independently collects engineering pages for confined triage using the default cache layout. This third cache reader is absent from the design and covers. A custom source can therefore resolve successfully while triage fails or receives unrelated cached pages.
PROPOSAL: Include the triage engineering-page collector in the source-aware cache changes and prove that its exported pages match the resolved source.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan AC-01 and AC-05
EVIDENCE: The binary integration proof requires each command to report the declared repository. The native review proof requires records and a prompt naming that source. Both checks can pass while the command or reviewer applies the default rules.
PROPOSAL: Use distinguishable rules that produce different observable gate decisions and review findings. Assert those decisions and findings through the normal command and reviewer routes.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Scope; Design, Resolution and failure; AC-06
EVIDENCE: `plugins/vh-adlc/references/security-settings.md:3-7` explicitly delegates repository security policy to a fixed vhco-pro/docs convention. This conflicts with the promise that every operation follows the declared source, while the design also preserves plugin-owned permissions.
PROPOSAL: Define whether repository security policy follows the declared conventions source or remains a fixed plugin policy. Document and verify that boundary.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Resolution and failure; AC-03; Test Plan AC-03
EVIDENCE: `internal/report/report.go:46-49` assigns `malformed` exit code 3, contradicting the introduction to the failure table. The cited stopping procedure in `plugins/vh-adlc/references/loop.md:114-116` also omits malformed knowledge results. AC-03 has no proof for an unusable rules block.
PROPOSAL: Specify the correct exit codes, require operations to stop on malformed convention rules, and add an unavailable or unsupported rules-block scenario to the proof.

### R-2

CRITERION: AC-01 In a repository whose `AGENTS.md` declares a public conventions source, every `vh-adlc` command that reads conventions uses the pages and rules of that repository at that commit and reports the repository's name; two sources with the same SHA string stay separate, online and from the cache.
VERDICT: met
EVIDENCE: `go test -v -count=1 ./internal/knowledge` (all 18 `TestConventionsSource` subtests passed online and offline on a shared cache with two repositories sharing one SHA), `go test -v -count=1 ./cmd/vh-adlc -run TestConventionsSourceCommands` (passed both repositories across `knowledge`, `find`, `lint`, `fresh`, `gate planned`, `next` and `review check`, with `gate planned` passing under one rules block and failing on `all_met` under the other), `grep -rn "knowledge\.Resolve\|knowledge\.Command" cmd/ internal/` (confirmed every convention-reading command uses `knowledge.Resolve`), and a manual run of the binary built from `f1323e3e` against `Michielvha/VH-ADLC` at `ed4d90a53406fedf89d973b10aa0e2c5d8e09a41` with `--page README.md` and an empty cache (stored `README.md` at `vh-adlc/sources/michielvha/vh-adlc/ed4d90a53406fedf89d973b10aa0e2c5d8e09a41/README.md`, byte for byte equal to `git show ed4d90a53406fedf89d973b10aa0e2c5d8e09a41:README.md`, then returned exit 5 `missing-page` for `conventions/feature-documents.md`). Limitation: no public repository other than `vhco-pro/docs` with a complete conventions page set was fetched live over GitHub; full-set online tests ran against `httptest.Server`.

CRITERION: AC-02 A malformed declaration, or declarations and pins that name different sources, makes those commands answer `invalid-pin` without any network request, with a message that names the problem.
VERDICT: met
EVIDENCE: `go test -v -count=1 ./internal/knowledge -run TestConventionsSourceInvalid` at `f1323e3e` passed all 23 subtests (20 malformed declaration forms and 3 conflicting source combinations), asserting result `invalid-pin`, zero HTTP requests, `AGENTS.md:2` and the expected form on malformed lines, and each conflicting source with its files on conflicts; inspection of `internal/knowledge/knowledge.go:104-107` and `internal/doc/command.go:28,105` confirmed every convention-reading command returns `invalid-pin` before creating the fetcher. No limitations.

CRITERION: AC-03 When the declared source or one of its pages cannot be read, those commands answer `missing-page` or `unreachable` naming that repository, and never use pages from the default source; a source whose feature document standard has no usable rules block gives `malformed`, and operations stop on it.
VERDICT: met
EVIDENCE: `go test -v -count=1 ./internal/knowledge` at `f1323e3e` passed all 6 `TestConventionsSourceUnavailable` subtests (404, 500, closed server, cold `--offline` cache, missing rules block and schema 2 rules block) with `vhco-pro/docs` populated on both server and cache, verifying `missing-page`, `unreachable` and `malformed` results naming the declared repository and zero requests to `vhco-pro/docs`; inspection of `plugins/vh-adlc/references/loop.md:124-127` confirmed operations stop on `invalid-pin`, `missing-page`, `unreachable` and `malformed`. No limitations.

CRITERION: AC-04 Without a declaration, pins, the plugin default, links to other repositories and existing caches behave as before, and the output differs only by the `conventions_repository` field.
VERDICT: met
EVIDENCE: `git diff f1a7631e..HEAD -- internal/knowledge/knowledge_test.go` at `f1323e3e` was empty, and `go test -v -count=1 ./internal/knowledge` passed all existing tests (`TestPins`, `TestPagesAndCache`, `TestUnreachable`, `TestBadPage`, `TestDocsSource`, `TestRepositoryDeclarations`, `TestRulesProblem`, plus the undeclared-link cases in `TestConventionsSource`; `TestUserCacheDir` skips on macOS as Linux-only); `git diff f1a7631e..HEAD -- cmd/vh-adlc/testdata/golden/` showed all 21 changed golden files differ only by adding `"conventions_repository":"vhco-pro/docs"`, and `go test -v -count=1 ./cmd/vh-adlc -run 'TestGolden|TestSchema'` passed all 24 `TestGolden` cases, 3 `TestGoldenSettingsRead` cases and `TestSchema`. Limitation: Linux-only `TestUserCacheDir` and `TestGoldenCleanAndEnv` could not pass locally on macOS; CI run 51030663047 passed `verify` on Linux at `d24dbdfc` (only docs and spec changed between `d24dbdfc` and `f1323e3e`).

CRITERION: AC-05 An independent review in a repository with a declared source applies the conventions of that source, and stays pending when the dispatched source differs from the one the checkout declares, whether or not its pages are cached. The skip-CI check and the confined triage run read their pages from the declared source too.
VERDICT: not verified
EVIDENCE: `bun test tests/vh-adlc/loop/pages.test.ts --timeout 60000` (19 of 19 passed), `bun test tests/vh-adlc/loop/cli.test.ts --timeout 60000` (22 of 22 passed), `bun test tests/vh-adlc/loop/delivery.test.ts --timeout 60000` (18 of 18 passed) and `bun test tests/vh-adlc/triage/engineering-inputs.test.ts --timeout 60000` (2 of 2 passed) at `f1323e3e` established source-specific caching, mismatch refusal with empty and warm caches, reviewer prompt paths, `skip_ci_paths` lookup and confined triage page export. The Test Plan's manual `cli.ts review` spec review through the configured Codex route with a custom Scope rule in a declared source is an adequate check for whether a real independent reviewer applies the declared source's conventions (unlike the stub script in `pages.test.ts`), and it could not be run because Codex has no allowance until 26 December 2026.

CRITERION: AC-06 The public documentation shows how to declare a conventions source, which pages it must contain, what happens when it is invalid or unavailable, the limits in Scope, which policies stay with the plugin and the required version, and uses "conventions source" as the glossary defines it.
VERDICT: not met
EVIDENCE: Read `docs/user-guides/configuring-a-repository.md`, `docs/concepts/how-the-loop-works.md`, `docs/reference/cli.md` and `docs/reference/compatibility.md` at `f1323e3e`, verified the page list against `grep -rEo '(conventions|guides|knowledge)/[A-Za-z0-9._-]+\.md' plugins/vh-adlc/` and checked `docs/` outside `docs/specs/` and `docs/internal/`. Declaration syntax, required pages, error handling, Scope limits, plugin-owned policies and glossary usage match Design and Scope, but `docs/reference/compatibility.md:261-262` states that a declared conventions source needs `binary 0.71.0 or later`. At `f1323e3e`, tags `v0.71.0` (`ed4d90a5`) and `v0.72.0` (`53ef6cb0`) are already released ancestors and `git show v0.71.0:internal/knowledge/knowledge.go` and `git show v0.72.0:internal/knowledge/knowledge.go` both contain zero matches for `conventions_repository`, so both ignore `Conventions source:`. No limitations.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: plugins/vh-adlc/scripts/loop/pages.ts:31-38
EVIDENCE: `docsCache` checks the path-component pattern only when `source.includes("@")`. A bare revision argument without `@` containing `..` or `/` (such as `../sources/example-org/conventions/abc`) skips validation and joins directly onto `<cache>/vh-adlc/docs`, escaping the `docs/` directory in `delivery.ts:44` and `pages.ts:56,85,104` contrary to the comment on line 33.
PROPOSAL: Validate bare revisions against `^[A-Za-z0-9]+$` in `docsCache` as well, and add a test case in `tests/vh-adlc/loop/pages.test.ts` for a bare traversal string without `@`.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: docs/user-guides/configuring-a-repository.md:89
EVIDENCE: The required-pages table says `conventions/documentation-impact.md` is read by "Documentation impact and drift checks", while `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:28` and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:29` also add `conventions/documentation-impact.md` to every knowledge request when `Documentation impact roots` is declared.
PROPOSAL: Mention implement and ship (when `Documentation impact roots` is set) in the `conventions/documentation-impact.md` row of the required-pages table.

### R-3

CRITERION: AC-01 In a repository whose `AGENTS.md` declares a public conventions source, every `vh-adlc` command that reads conventions uses the pages and rules of that repository at that commit and reports the repository's name; two sources with the same SHA string stay separate, online and from the cache.
VERDICT: met
EVIDENCE: `go test -count=1 ./cmd/vh-adlc -run TestConventionsSourceCommands` passed. All seven commands reported the declared repository and SHA. The same document passed `gate planned` under one source and failed on `all_met` under the other. `TestConventionsSource` passed against an HTTP test server and then offline with the shared cache, resolving different feature roots for the same SHA. I built the reviewed binary and ran `knowledge --page README.md` against `Michielvha/VH-ADLC` at the target commit with a fresh cache. The cached file under `sources/michielvha/vh-adlc/<sha>/` matched the checkout byte for byte. The command returned `missing-page` for the absent feature document standard. The two complete sources were served locally.

CRITERION: AC-02 A malformed declaration, or declarations and pins that name different sources, makes those commands answer `invalid-pin` without any network request, with a message that names the problem.
VERDICT: met
EVIDENCE: `go test -count=1 ./internal/knowledge ./cmd/vh-adlc -run "TestConventionsSource|TestGolden|TestPin|TestKnowledge|TestSchema"` passed the `internal/knowledge` package, including `TestConventionsSourceInvalid`. The cases checked the result, diagnostic and zero requests to the test server. I traced `knowledge`, `find` and the document commands through `knowledge.Resolve` in `internal/knowledge/knowledge.go` and `internal/doc/command.go`. Pin errors return before the fetcher runs.

CRITERION: AC-03 When the declared source or one of its pages cannot be read, those commands answer `missing-page` or `unreachable` naming that repository, and never use pages from the default source; a source whose feature document standard has no usable rules block gives `malformed`, and operations stop on it.
VERDICT: met
EVIDENCE: `TestConventionsSourceUnavailable` passed in the `internal/knowledge` run. With default pages available, the test checked 404, 500, a closed server, a cold offline cache, a missing rules block and an unknown schema. It checked the result, repository name and absence of default requests. The live `knowledge --page README.md` run also named `michielvha/vh-adlc` in its `missing-page` finding. `plugins/vh-adlc/references/loop.md:124` directs operations to stop on `malformed`, and `scripts/loop/pages.ts` rejects any knowledge result other than `answered`.

CRITERION: AC-04 Without a declaration, pins, the plugin default, links to other repositories and existing caches behave as before, and the output differs only by the `conventions_repository` field.
VERDICT: met
EVIDENCE: The `internal/knowledge` run passed the pin, cache and undeclared-link cases. I compared all 21 changed golden JSON files with `777fad9c^2`, the merged main parent. Removing `knowledge.conventions_repository` with value `vhco-pro/docs` made every pair equal. The document and settings golden tests passed. The wider Go command failed on `TestGoldenCleanAndEnv` because both commands returned `unsupported-platform` on macOS. Those commands read no conventions.

CRITERION: AC-05 An independent review in a repository with a declared source applies the conventions of that source, and stays pending when the dispatched source differs from the one the checkout declares, whether or not its pages are cached. The skip-CI check and the confined triage run read their pages from the declared source too.
VERDICT: not verified
EVIDENCE: The four-file Bun run passed 108 tests and failed 7. The mismatch cases passed with empty and populated caches, as did the skip-CI and confined triage checks. Calling `reviewPrompt` directly printed the declared repository and its cache path. The command-route tests returned `pending` because the host lacked the required process boundary. A separate `pages.test.ts` run reproduced that result for the matching source. The route stopped before launching a reviewer, so I could not observe the source-only `Retention period:` finding required by `tests/vh-adlc/conventions-source/run.ts`.

CRITERION: AC-06 The public documentation shows how to declare a conventions source, which pages it must contain, what happens when it is invalid or unavailable, the limits in Scope, which policies stay with the plugin and the required version, and uses "conventions source" as the glossary defines it.
VERDICT: met
EVIDENCE: I read the relevant sections of `docs/user-guides/configuring-a-repository.md`, `docs/concepts/how-the-loop-works.md`, `docs/reference/cli.md` and `docs/reference/compatibility.md` against Design and Scope. The plugin search matched the eight listed pages plus the optional audit example, onboarding guide and fixed security policy. The public docs search found no restriction to `vhco-pro/docs`. The compatibility page identifies the minimum release by its notes and the following plugin update. `git show -s --format=%s 2f857ef1` confirmed the quoted change title. The current plugin lock names 0.75.1, and its tagged resolver lacks declaration support. The future release number remains unspecified.
