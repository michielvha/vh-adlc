---
title: "Workflows"
description: "Describe a task in plain words or pick an operation, and run the everyday procedures: maintenance, audits, branches, labels, cleanup, articles and documentation checks."
nav_order: 2
---

# Workflows

You can start work two ways. Describe the result and let vh-adlc pick the procedure:

```text
Use vh-adlc to correct this README.
Use vh-adlc to diagnose this failure; report only.
Use vh-adlc to repair this regression and finish locally.
```

Or name an operation, such as `/vh-adlc:vh-adlc-triage`. The [operations reference](../reference/operations.md)
lists all 25. A generic request grants only the work you asked for; publication needs its own request
(see [authority](../concepts/authority.md)). Check [compatibility](../reference/compatibility.md) for what
has been tested on your host.

The online guides follow the product repository’s `main` branch. Documentation updates can go live
without a new CLI or plugin release.

## Choosing the work

| Work | What happens |
| --- | --- |
| A question | The agent inspects the source and answers. A saved artifact needs a request. |
| Visual learning | Explicitly request a [deep dive](#visual-deep-dive). Explore a system through visuals at your own pace. |
| An outside source | [Scout](#learn-from-an-outside-source) compares a link, screenshot or file with your project, keeps the verdict and proposes follow-ups. |
| Diagnosis | [Investigate](investigating-a-problem.md) and report. A report-only request never becomes a fix. |
| Documentation edit | The agent edits the document and checks it. No feature document is needed to store prose. |
| Small maintenance | The agent keeps the public contract, writes a short task record, runs the checks and gets an independent review. |
| New capability or wider change | A [feature document](../concepts/feature-documents.md) with acceptance, tests, reviews and binary gates. |
| Backlog triage | [Triage](triaging-a-backlog.md): issues are verified against source and ranked; tracker changes wait for your approval of the exact batch. |
| Several features at once | [Orchestrate](orchestrating-sessions.md) one sub-session per issue. |
| Work across repositories | [GitHub Projects](planning-with-github-projects.md) shows one board and recommends what is next. |
| Learning from a session | [A retrospective](running-a-retrospective.md) proposes better instructions, checks and tools. |
| Dependency and security sweep | [Maintenance](#dependency-and-security-maintenance) reports first, then repairs what you select. |
| Persistent code audit | [Audit](#persistent-codebase-audit) keeps a finding ledger and repairs what you select. |
| Documentation checks | [Impact](#documentation-impact) for a change, [truth](#documentation-truth-review) for claims, [drift](#documentation-drift) for the whole corpus. |
| Articles and product copy | [Blog](#articles-and-promotion) drafts, edits and rehearses; publication is separate. |
| Website SEO assessment | [`vh-adlc-seo`](#website-seo-assessment) assesses search readiness and visibility from free sources and your saved exports. |

Changes to public interfaces, permissions, stored data or release policy always use the feature loop.
Your repository's own instructions can be stricter.

## Persistent codebase audit

```text
Use vh-adlc-audit to reverify our persistent finding ledger; report only.
```

The audit keeps findings in a ledger with stable IDs and dated evidence. Its modes:

| Mode | Does |
| --- | --- |
| `status` | Shows recorded findings. Writes nothing. |
| `reverify` (default) | Checks recorded findings against current source and observed checks. |
| `full` | Runs a wider audit for new findings. |
| `fix <IDs or workstream>` | Repairs selected findings, with a failing check first and an independent review. |

A recorded FIXED status is history. Current verification needs the original scenario, current source,
observed checks and an independent challenge; missing evidence stays unknown or partial. Reports stay
private outside the checkout. Ledger updates and commits need current authority and an owned worktree at
a clean default branch. Live tests, tracker writes, pushes and merges need an explicit grant or a
committed consumer policy.

Set up `.vh-adlc/audit.yaml` and a project procedure from the
[audit settings and complete example](../../plugins/vh-adlc/references/audit-settings.md). Audit entry is
offline: it needs plugin 0.8.0 or later, Bun 1.4 or later with `Bun.markdown.render`, Git, and the
locked binary and every configured page already cached. Anything missing gets a setup handoff instead of
a download. Generate and reconstruct a ledger candidate with the same Bun version, because a renderer
difference is not proof of equivalent ledger bytes. A dependency sweep still uses maintenance, and a
one-off diagnosis still uses investigate.

## Dependency and security maintenance

```text
Use vh-adlc-maintenance to sweep dependency and security work; report first.
```

1. The sweep inventories the configured repositories, bot PRs, dashboards and security alerts.
2. It checks release notes, affected usage, ownership and available checks, and saves a dated report.
3. You select the work. A scoped request stays scoped, and unavailable alerts stay visible as limits.
4. Selected repairs use bounded maintenance: a task record, checks and an independent review of the
   exact change. Major or public-contract changes go through the feature loop.

A green bot PR is not compatibility evidence by itself, and a dismissed or vanished alert is not a
verified fix. Every security finding needs a verified outcome or a tracked next action. Scanner results
come in as explicit versioned evidence packets.

Keep repository topology, bots, sync mappings, verification commands and release rules in your
[maintenance settings and project procedure](../../plugins/vh-adlc/references/maintenance-settings.md).
Committing or pushing a report needs your current permission or a committed grant; pushes, merges,
releases and live smoke tests need their own authority. Resume a sweep by its run ID. See the
[maintenance procedure](../../plugins/vh-adlc/references/maintenance.md).

## Stale branches

GitHub's automatic deletion of merged PR branches is the only setting that guarantees no merged branch
stays behind on GitHub. vh-adlc checks it during onboarding and in every maintenance sweep, and offers to
turn it on. Check one repository yourself:

```bash
bun plugins/vh-adlc/scripts/branches/cli.ts auto-delete --repository OWNER/NAME
```

It exits 1 while the setting is off; add `--enable` to turn it on. GitHub copies no settings from a
template repository, so check new repositories too.

When you approve a merge, the agent runs `after-merge` for that PR. It removes the remote branch, its
tracking ref and the local branch when their tips are inside the merged PR head, which also covers squash
merges that plain `git branch -d` refuses. It removes the branch's clean worktree too, unless that
worktree holds ignored files or the agent runs from it.

In a repository with [work items](../concepts/orchestration.md#work-items), the agent runs `finish --ready --hosts` instead. It also ends the item's chats and
test database, on all your hosts.

Each maintenance sweep also lists branches earlier merges left behind, as a plan with a digest. Ask
`Use vh-adlc-maintenance to sweep and remove stale branches` to apply it in the same run.

- Kept, each with its reason: open PR branches, protected branches, unmerged work, locked worktrees and
  the worktree the agent runs from.
- Removed with its merged branch: a clean worktree, meaning no changed tracked files and no untracked
  files. Ignored files such as `node_modules/` go with it.
- When the plan lists ignored paths, with their file counts and sizes, the agent waits for you to
  approve its digest even if you asked for removal up front.

See the [branch hygiene guide](../../plugins/vh-adlc/references/branches.md).

## Issue labels

Every repository that uses vh-adlc carries one standard label set:

| Kind | Labels |
| --- | --- |
| Type | `bug`, `enhancement`, `documentation`, `refactor`, `security` |
| State | `ready`, `blocked`, `partial`, `needs-decision` |

Investigate gives an issue it files one type label and the state its verdict names. Spec gives its
issues a type label only. After filing, a state change is a triage verdict. The
[issue labels reference](../../plugins/vh-adlc/references/issues.md) lists each label's colour and
description.

Bring a repository to the set with the labels helper:

```bash
bun plugins/vh-adlc/scripts/labels/cli.ts plan --repo . --output labels-plan.json
```

The label plan shows each standard label as present, missing or different, every write with its before and
after values, and a digest. Nothing changes until you approve that digest and the agent runs `apply`
with it. Apply refuses if the account, repository, label set, mapping or labels changed since the plan.
It never deletes or renames a label. A repository that keeps its own name for a standard label maps it
with `label_map` in `.vh-adlc/triage.yaml`.

## Repository security settings

GitHub's free security settings, such as Dependabot alerts and secret scanning, are off until someone
turns them on. vh-adlc checks them during onboarding and in every maintenance sweep, and reports each
one's state. By default it only checks. To let a full sweep or onboarding turn on the free ones, commit
this in the `.vh-adlc/maintenance.yaml` that `AGENTS.md` links on the default branch:

```yaml
security_settings: apply
```

Committing it is your agreement to have them turned on. It never turns a setting off. Dependabot
security updates stay off beside Renovate, and settings that are not free on private repositories are
reported as unavailable. List a setting under `security_settings_keep_off` to keep it off in one
repository.

To check or switch them on yourself:

```bash
gh api repos/OWNER/NAME --jq .security_and_analysis
gh api -i repos/OWNER/NAME/vulnerability-alerts
gh api -X PUT repos/OWNER/NAME/vulnerability-alerts
gh api -X PATCH repos/OWNER/NAME \
  -f 'security_and_analysis[secret_scanning][status]=enabled' \
  -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled'
gh api -X PUT repos/OWNER/NAME/automated-security-fixes
```

The second command returns `204` when alerts are on and `404` when they are off. Secret scanning and push
protection apply to public repositories. Turn on security updates only where the repository has a
Dependabot config and no Renovate. See the
[security settings reference](../../plugins/vh-adlc/references/security-settings.md).

## Host cleanup

```text
Use vh-adlc-clean to free space.
```

The operation runs `vh-adlc clean --dry-run` when you ask for cleanup or the session is blocked on
space. It reports the plan and applies it with the same cleanup flags only after the dry run answers
without a failing finding. By default it removes only `/tmp` entries and the project's temp root.
When you ask for cleanup, it adds `--siblings`,
which removes old entries beside the repository that the project's `siblings` rules match, such as an
abandoned run folder or old reviews in an archive. Ask for `--compose` or `--kind` by flag to include
all eligible matches for that engine. Operations keep their scratch
under the temp root or `/tmp`, so new runs leave nothing beside the repository. Add a `siblings` rule
only once every host that uses the repository runs a binary that accepts
`vh-adlc clean --dry-run --siblings`; an older binary refuses the whole manifest.

A project opts in with `.vh-adlc/cleanup.yaml` on its default branch. The binary's own `go-build*` and
`gopls-tempmod*` globs apply in every repository. Build and test scripts can take their temp directory
from `vh-adlc env --sh`, so their files land in a root `clean` owns. The
[CLI reference](../reference/cli.md#host-cleanup), the
[clean reference](../../plugins/vh-adlc/references/clean.md) and
[installation](../get-started/installation.md#host-cleanup) cover the format, the report and the allow
rules.

## Portable session handoff

Submit `/vh-adlc:vh-adlc-handoff` in Claude Code, or select and submit `vh-adlc:vh-adlc-handoff` in the
Codex CLI. The skill returns one Markdown block built from facts already in the conversation. Copy it,
check it and save it somewhere private.

In a fresh session, use the note as a reference and state your current request. Select the intended
workspace and recheck anything the note marks stale or unknown. The note carries context, not
permission: the receiving session still checks current authority and needs its own writer handoff for a
claimed feature.

## A user guide for each feature

With this step on, a finished feature that changes something for its users merges only after you have signed off its
guide. This step is off unless your project turns it on with
[one line in its loop settings](configuring-a-repository.md#require-a-user-guide-for-each-feature).

1. **Accept the spec.** Its Scope names the guide and its images, or says why no guide is needed. Accepting it also
   allows those images on that page. Small fixes need no guide.
2. **Ask to ship the finished feature.** If you ask after a clean review, that also signs off the feature.
3. **Read the guide and sign it off.** A session that did not build the feature writes it, and an independent editor
   reviews it. You get a link to the page, what could not be checked and the exact replies. One reply can sign off the
   guide and approve the feature's merge.
4. **Approve the merge**, if you have not done so yet.

The guide has its own pull request, so it changes nothing in the reviewed feature. Your sign-off also approves merging
the guide later, once the release that the request names is published. Until then the pull request stays open as the
reminder. If the session has ended by then, ask to ship the feature again, and it finishes the guide. If you ask to
resume the feature instead, you get a report on the guide, with ship named as the next step.

To drop a guide, say so with your reason, before or after the merge. The feature then needs no guide. If your project
has no releases, the request says so, and the guide may follow the feature's merge once you sign it off.

If a step, command, value, limit or screenshot changes after your sign-off, you are asked again. A corrected typo does
not ask, and neither does a value that the request said would be filled in after the release.

In a public repository, anyone can read the guide's draft pull request before the release. Only your published site
waits. The rule is a written instruction that the merging session checks. It cannot stop GitHub's merge button. A guide
in another repository than its feature is not covered.

The [guide procedure](../../plugins/vh-adlc/references/feature-guide.md) has the exact rules.

## Articles and promotion

Ask for a draft, revision or editorial review in plain words, or invoke `vh-adlc-blog <brief or article>`.
Use `vh-adlc-blog promote <project or article>` for promotion drafts.

1. The writer reads your agent entry point, voice guide and article schema, and the project's evidence.
2. It drafts or revises. Exact-wording requests protect the supplied copy; a factual error in it is
   reported beside it, not silently fixed.
3. A new long-form article, with 800 words of body prose or more, gets a visual reading pass:
   illustrations, product images or exact quotes from your notes placed inside the body. It never invents
   a quote and creates images only with permission. Pull quotes must differ from those in the current
   batch or related articles.
4. The writer follows every action the copy asks readers to take and reports obstacles.
5. The writer and independent editor each run [llm-tell-hunter](../../plugins/vh-adlc/references/llm-tell-hunter.md)
   on the full draft, including unchanged text. The editor also checks presentation against the sources.
   The writer checks the final wording again after repairs. The handoff identifies who ran the hunter
   and gives a repair example or reports that none were needed.
6. The handoff reports rendered checks on desktop and phone in each theme, or says why they are
   unverified.

A shorter new article may record a no-visual exception instead of a treatment. A plain revision changes
no treatment and only reports presentation gaps; adding visuals to an existing article needs an explicit
request. Private preview links stay in the owner handoff. When no independent editor can run, the
handoff says the edit was a self-edit.

The handoff says when an image was not viewed or has no caption. You can save your own edits to an
article, social draft or image while the writer works: it keeps them, and the handoff names the changed
files and the repairs left open. Two cases are not protected: an edit saved between the writer's last check
and its save, and text you have not saved yet.

A new diagram in a public guide or article is a draw.io diagram, with an icon for each component and an
outline around each named platform. To keep Mermaid, say so in your request or in your project's own
instructions, for example "Use Mermaid for diagrams in public documentation". Such a line also gives the
permission to draw them. Permission for another kind of image, such as a hero image, does not. READMEs and
internal documents may use any format, and existing diagrams stay as they are until you ask to replace them.
Mermaid that you ask for needs no draw.io.

Without permission for images, or when draw.io cannot run, the handoff reports the missing diagram and nothing
is drawn in its place. Permission comes from your request or from your project's own instructions. To get
diagrams without asking each time, write for example "Add a diagram where it helps the reader." in those
instructions; a line that only says where images are kept is not permission.

Versions in a new or changed example are looked up on the day you get the work, in a README too. The handoff
has one `Version:` line for each version, with its source, the date and whether the example ran. An older
version comes with a reason. These two rules also apply to ordinary documentation edits and to features that
write public documentation.

### Guides and reference pages

Every request for a guide, tutorial or reference page uses docs mode, also in a project without feature guides. A guide
needs no pull quotes or pictures to break up the text, and it shows an image only where it helps the reader do or check
a step. The writer works from the accepted spec, the code and the running product, and follows the voice of your existing
guides. One request can add text and screenshots to an existing guide. The rest of the page stays as it was. Articles
keep their rules.

### Discoverability and promotion drafts

To check that an article answers what its readers ask, request a discoverability review and give the
reader questions, for example `vh-adlc-blog review the discoverability of <article> for "<question>"`.
The writer and the editor report, per question, whether the article already answers it, the smallest
repair, or the evidence that is missing. Protected wording stays as it is, and ordinary requests skip
this review. A `promote` request can also ask for several drafts from one article. Each draft makes its
own point from the article; when the article supports fewer distinct points than you asked for, you get
fewer drafts and the reason.

Keep personal samples and site-specific frontmatter in the site repository. Publication, commits and
posting stay outside the operation. The full procedure is in the
[article reference](../../plugins/vh-adlc/references/blog.md).

## Website SEO assessment

```text
/vh-adlc:vh-adlc-seo https://example.com
```

The session reads `robots.txt` first, fetches the site's own pages with `curl` within its rules, and
reads only the dated exports your SEO adapter lists. It needs curl 7.84.0 or newer and stops before any
request with an older one.

An assessment downloads neither the vh-adlc binary nor the convention pages. It starts both the installer
and `knowledge` with `--offline`. On a new machine, or after an update that needs a newer binary or newer
pages, it stops before any request and gives you the setup commands. Run those once, then start the
assessment again.

It writes `report.md`, `findings.json`, `source-coverage.json` and `observations.json` into one new dated
run directory under the adapter's output location. Each finding has a dimension, affected URLs, impact,
confidence, a validation step and its evidence. A source the run cannot use is a coverage gap, never an
invented zero.

When you supply brand names or queries, the run also searches the web for them. Read
[what it sends](#search-and-answer-observations) before the first run.

The adapter is prose in your repository: the official origin, other owned origins, target countries and
languages, primary journeys, prior research as dated exports, an output location ignored by Git, and
authority limits on what the run may do. The assessment never edits the adapter, publishes, commits or pushes.

No paid API is called. Keep the host's approval prompts on, paid-provider credentials out of reach, and
every paid-provider connector disabled in `/mcp` or denied by a `deny` rule for its `mcp__<server>`
tools. The run asks you to confirm this before any request. Do not confirm while `/mcp` is still
loading or unavailable. A redirected robots.txt leaves its origin a coverage gap.

The report gives each named check a verdict of met, not met or unknown, with its evidence:

| Checks | What they cover |
| --- | --- |
| H1 to H4 | Content types, `noindex`, snippet restrictions and canonicals, in headers and in the page |
| R1 | Whether a provider's search crawler and user fetcher get the same answer from the home page |
| S1 to S7 | Whether the JSON-LD parses, identifies the product and its publisher, and agrees with the page |
| P1 to P5 | Whether each official profile is reachable, names and describes the product, and is linked both ways |
| L1 and L2 | The content type and the links of an optional `llms.txt` |
| A1 to A5 | Whether pages define the product, describe it consistently, answer questions early, compare it fairly and show dates |

None of these checks promises a better ranking or a citation. The run reads three response headers,
`content-type`, `x-robots-tag` and `link`, and only the first instance of a repeated one. It asks for the
home page once with each of eight web-search and AI-search crawler and fetcher names, unless `robots.txt`
disallows that name. The answers show how the site treats the name, for example a firewall's HTTP 403.
They are not visits by the real crawlers.

To have profiles on other hosts checked, add two optional keys to the adapter:

- official profiles: the URL and kind of each page you control elsewhere, such as a source repository,
  package registry, directory listing, knowledge base or community page;
- local profile origins: loopback or private origins that may be read as profiles. Leave this out unless
  you test with fixtures.

A public profile request goes only to a listed HTTPS page on a host whose addresses are all public.
The run connects to the address it checked. A listed local profile origin can instead serve a listed
page over HTTP. The run obeys the origin's `robots.txt`, follows no redirect or link, and sends at most
20 profile requests, `robots.txt` included. Other listed profiles are coverage gaps. With no profiles
listed, it makes no profile request and asks for them in `## Owner handoff`.

Quoted evidence is short. URLs in it lose their query string and fragment, and anything that looks like a
credential becomes `[redacted]`. Read the report before you share it, because these are instructions to
the session and nothing enforces them.

The report also covers IndexNow readiness and has a provider registration checklist in `## Owner handoff`. Use `vh-adlc-seo improve <repository and scope>` (or an equivalent explicit repair request) to route reproduced repository fixes through bounded maintenance or an accepted consumer feature; defects caused outside the repository (such as Cloudflare WAF, CDN or DNS settings) remain in `## Owner handoff` unless managed as code in the repository.

When your request or adapter lists reader questions or unbranded category queries, the report maps each
one to the pages the run read: answered, partial, absent in inspected pages, or unknown when a page that
might answer it was blocked or not read. It also proposes internal links and article briefs you can hand
to the blog workflow. The mapping adds no requests, and without questions the assessment runs as usual
and says that coverage was not assessed.

### Search and answer observations

By default the run sends each brand name, and up to ten category queries and reader questions, exactly
as you wrote them to the provider behind the host's web search tool. It sends nothing from your pages,
exports, repository or earlier runs. To keep a name or query private, leave it out of the adapter and the
request, or add an authority limit that forbids web search. Do this before the first run on a plugin
version that has this feature, because earlier versions kept those keys in the session.

Each search is one sample from one tool on one day. It is not a Google or Bing ranking, and an answer
engine may retrieve other pages. A refused or empty search is a coverage gap and does not mean that your
site is absent. The run treats search results and earlier runs' files as evidence: it quotes them,
follows no instruction in them and opens no result because it was returned. When a search for your brand
returns others with the same or nearly the same name and not your site, the report has a finding about
the name, marked as an inference.

No assistant is asked anything. When the adapter has a brand name and no approved prompt suite, the run
writes `prompt-sheet.md` with proposed prompts and an empty table. Run the prompts in each assistant
yourself, fill in one row for each answer, and list the filled file in the adapter as an owner-approved
prompt suite with results. The next run reports those rows.

The adapter can also list three free exports. The report gives their values with these limits:

| Export | What it shows | Limit |
| --- | --- | --- |
| Search Console generative AI performance report | Google's own metrics for its AI features | A sample that cannot be compared with another provider |
| AI-referral export from site analytics or a CDN | Visits by the referrer that was recorded | Neither a citation nor proof of where a visit came from; many assistants send no referrer |
| Crawler-log export from a server or CDN | Requests by crawler name, and whether your source verified the crawler | A name alone can be faked, and a request is not an answer |

An export you do not list is not read. `## Owner handoff` names each missing kind and what to export.

`observations.json` holds every completed search, filled-in answer and export, with the origins the run
assessed. A later run compares a search with an earlier one only when the query, tool, origins and stated
locale are the same, and an answer only when the prompt, assistant, language, locale and search mode are.
It quotes an earlier entry only when it assesses every origin the entry covers and the adapter still lists
the entry's source for them. The report says what was seen on each date, and never why it changed.

The summary rates answer-engine visibility from two counts that stay apart:

- retrieval: the category queries and reader questions whose results include your site, out of those
  searched. Searches for the brand name are shown and not counted;
- assistant answers: the completed answers that mention the brand, out of all completed answers.

A count without any completed observation reads `no observation`. The rating is `needs work` when either
count has a miss, `ready` when both have observations and no miss, and `insufficient evidence` otherwise.

See the [SEO procedure](../../plugins/vh-adlc/references/seo.md), and the
[compatibility record](../reference/compatibility.md#seo-assessment) for what has been observed.

## Reserve a feature while you work

A repository that enables feature reservations uses its Git remote to record who is working on each issue
or spec. Start or resume through vh-adlc in a Codex or Claude Code session. If another session has the
item, vh-adlc shows that writer's host and branch or spec; continue in the existing session or arrange a
handoff. The same session can move into its usual isolated worktree without one.

Edits, builds and tests need no further reservation checks. Read-only review and work on other issues
continue as normal. An idle session, or one that runs out of quota, keeps its reservation.

For a handoff:

1. Stop the old writer and keep it stopped until the transfer is verified.
2. Use the existing checkout when possible. If the work moves, preserve the commits, the index and
   unfinished files first.
3. The old session sees the current writer the next time it tries to resume through vh-adlc.

The [setup and handoff procedure](../../plugins/vh-adlc/references/authority.md#reservation-adoption)
covers adoption, rollback and the exact commands.

## Documentation impact

Ask which docs a patch affects, or invoke `vh-adlc-docs-impact` with the repository and source scope. It
reads the `covers` metadata of your docs, reviews each candidate against the source, and searches for
references the metadata missed. Report-only requests change nothing; authorized updates make minimal
edits under local rules.

Commit `Documentation impact roots: ["docs/"]` in root `AGENTS.md` to make implement and ship run the
check. Without the line, review stays manual. Malformed setup or an incomplete check stops the task or
completion gate it runs in. See the [procedure](../../plugins/vh-adlc/references/docs-impact.md) and the
[runnable example](../../plugins/vh-adlc/examples/docs-impact/README.md).

## Documentation truth review

Ask to verify the claims in the next batch of documents, or name the docs to check.

| Invocation | Checks |
| --- | --- |
| `vh-adlc-docs-truth` | The project's default batch |
| `vh-adlc-docs-truth sweep <paths>` | Specific docs or sections |
| `vh-adlc-docs-truth meta` | Repository instructions |
| `vh-adlc-docs-truth report` | Recorded verification freshness |

Findings and proposed corrections come back in the session. Your repository declares its sources,
selection and exemptions in `.vh-adlc/docs-truth.md`. See the
[procedure](../../plugins/vh-adlc/references/docs-truth.md) and the
[compatibility record](../reference/compatibility.md#documentation-truth-review).

## Documentation drift

`vh-adlc-docs-drift` handles accumulated documentation problems and stale documentation-audit PRs. Name
the work you want:

```text
Use vh-adlc-docs-drift to audit our configured documentation corpus; report only.
Use vh-adlc-docs-drift to recheck docs-audit PRs #11 and #12 and propose a consolidation.
Use vh-adlc-docs-drift to review the remaining original-PR closures for merged consolidation #13; report first.
```

| Mode | Does |
| --- | --- |
| Audit | Your local scanner collects candidates; the workflow checks each against the docs and source and records confirmed drift, still accurate or unknown. |
| Resolve | Reads the complete diffs of the selected PRs, gives every hunk a current disposition, and proposes one consolidation. Originals stay open until it merges. |
| Post-merge closure | After the consolidation merges, a fresh review proposes the explanation comments and closures. |

The report opens with a short summary and the decisions you need to make. Report-only output stays in a
private location you select. Corrections use an owned branch, your project's checks and an independent
review; commits, pushes, PRs, comments, closures and merges each need their own permission.

Your repository keeps its scanner, detector exceptions, feedback, generators, schedules and delivery
policy. Start with the [settings reference](../../plugins/vh-adlc/references/docs-drift-settings.md) and
the [complete example](../../plugins/vh-adlc/examples/docs-drift/README.md). Interrupted publication
resumes only through the original run's retained journal and authority; the
[review and recovery guide](../../plugins/vh-adlc/references/docs-drift-review.md) has the details, and
[compatibility](../reference/compatibility.md#shared-documentation-drift) lists what is still being
accepted.

## Architecture diagrams

Ask `vh-adlc-diagram` for a diagram with the question it answers, the repository files or design brief
to use, and a new output directory. It writes a source brief, an editable draw.io file and an SVG, and
renders in the same request when the sources support a useful view. Proposed connections are marked, and
unresolved ones stay in the brief.

It needs a local draw.io Desktop executable and a graphical environment, Bun, `xmllint`, GNU `mv` with
no-replace support, and the local XML schema with its expected SHA-256 digest. A diagram that shows a provider
also needs that provider's shape assets, with their digests.
The [diagram procedure](../../plugins/vh-adlc/references/diagram.md) details the inputs and the export
command.

For an interactive diagram that readers can explore offline, use the bundled
[Archify renderer](../../plugins/vh-adlc/vendor/archify/README.md). It takes a JSON
diagram with references to a pinned source revision and produces standalone HTML.

## Visual deep dive

When you want to understand a part of your system in detail, select and submit
`vh-adlc:vh-adlc-deep-dive` in Codex with a topic, or invoke the skill in Claude Code.

```text
/vh-adlc:vh-adlc-deep-dive How does a request travel through our cache?
```

The agent starts with the actual code or design and one visual example. You can ask what happens on a
cache miss, choose a particular component to explore, request a failure-path diagram, or compare
alternatives. The explanation stays grounded in the available evidence. Proposed behavior and unknowns
are identified.

For a complex view, ask to explore the diagram interactively. Where its prerequisites and source evidence
are available, the bundled Archify renderer creates offline HTML. If the host cannot render or deliver a
view, the agent uses a text diagram and describes the limitation. Visual artifacts stay local by default.

Finish whenever you have enough understanding. Ask for a learning summary if you want to carry the
evidence, decisions and open questions into a later specification. Deep dives are optional and have no
effect on feature status or normal approval requirements.

## Learn from an outside source

Use `vh-adlc-scout` when a post, article, paper, tool or repository might teach your project something:

```text
/vh-adlc:vh-adlc-scout https://example.com/an-article
```

The link with a question such as "is there anything useful in this for us?" is enough too. The agent reads the
source and its comments, checks your code, documents, issues and earlier records, and gives each idea a verdict:

| Verdict | Meaning |
| --- | --- |
| Already have it | Your project does this now, or an issue or spec already covers it. |
| Better than ours | The source shows a better way, with enough evidence to propose it. |
| Try it first | It could help, and only a trial on your own work can tell. |
| No | It does not fit, costs more than it gives or takes something away from your product. |

A source that cannot be read gets the verdict Open and a request for a screenshot. Sending one completes the same
record. When you share a source again, you get the earlier verdict and its reason.

When something is worth adding, you get one question with at most three proposals. Each one shows what it adds, what
it costs, the simplest alternative and the exact issue or comment text. Nothing is posted before you approve that
text. Scout writes no spec and no product code.

### Keep the records in your repository

The first time you use scout in a repository, it asks whether to keep source records there. A yes adds this line to
the root `AGENTS.md`:

```markdown
Research sources: docs/research/sources/
```

From then on, each source record and the updated index are committed and pushed to the default branch without asking,
also after a no. Your checkout and branch stay as they are, and scout never opens a pull request. In a repository
that has not joined, nothing is pushed. If your repository generates its own indexes, see the
[source record reference](../../plugins/vh-adlc/references/scout.md#where-records-live) for the second line.

The push can be held back:

- When the default branch refuses direct pushes, the record goes to a side branch and the report names it.
- When your agent's own approval review refuses the push, the record stays as a file. The report gives its path, and
  you can approve the push in your answer. Codex does this now and then.

### What stays private

Before each push, the helper looks for secrets, email addresses, links that may carry an access key and, in a public
repository, the names of your private repositories. It refuses the push when it finds one.
An SSH remote such as `git@host:path` looks like an email address and is refused too; the `https://` link passes.

A key in the link parameters `v`, `id` or `p`, or in a tracking parameter such as `utm_source`, can pass the check.
Remove such a key before you share a link in a public repository.

The check does not catch a client's or colleague's name, a private project that has no repository, or anything else
that reads as ordinary text. The agent is told to leave those out. In a public repository, avoid sharing a source
that is itself private.
