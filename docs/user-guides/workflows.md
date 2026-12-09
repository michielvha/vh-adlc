[Documentation](../README.md) / Workflows

# Workflows

Invoke vh-adlc explicitly. With the plugin selected, you can describe the work
without choosing an operation:

```text
Use vh-adlc to correct this README.
Use vh-adlc to diagnose this failure; report only.
Use vh-adlc to repair this regression and finish locally.
```

The generic `vh-adlc` entry reads lifecycle intake, which inspects the request and
repository and selects a procedure. The candidate package combines this entry,
eleven engineering operations, eight content operations, one host-cleanup
operation and one coordination operation, giving twenty-two skills. Check
[compatibility](../reference/compatibility.md) for the lifecycle trials and limits
on your host.

## Shared terminology in specs

The spec author checks code, examples and existing domain documentation when a
feature uses or changes a shared user-facing term. A term is shared when its
meaning applies across features or already appears in project domain
documentation. If competing meanings of a user-facing term change what the
feature does and no owner decision settles it, choose the meaning in the
draft's Open Questions. The spec records your answer in Design and uses it in
the behavior, examples and acceptance criteria.

The feature glossary links an applicable shared definition when it agrees.
Otherwise it records the feature's settled meaning and cites relevant evidence.
Agree to any shared documentation edit in the draft. The edit and its check
then belong to the feature's implementation.

## Choosing the work

| Work | What happens |
| --- | --- |
| A question | Inspect the source and answer. A saved artifact needs a request. |
| Backlog triage | Verify issues against source and observed checks, rank ready work, and save a report. Approve an exact batch before any tracker change. |
| Persistent codebase audit | Keep stable findings in a ledger, distinguish historical status from current verification, and select repairs under local policy. |
| Diagnosis | Investigate and report. A report-only request does not authorize a fix. |
| Documentation | Edit the requested document and check it. A prose edit does not need a feature spec. |
| Accumulated documentation drift | Assess the configured corpus and selected stale documentation-audit proposals through the released docs-drift operation. |
| Documentation truth review | Check claims in a bounded batch against source and record the evidence in the report. |
| Article or social draft | Read the project's evidence and the site's voice rules, draft or revise the requested prose, and obtain a source-comparing editorial pass. Publication is separate. |
| Website SEO assessment | Run `vh-adlc-seo` against the adopter's SEO adapter, using the site's own pages and the dated exports the adapter lists. It writes one run directory and calls no paid API. |
| Small maintenance | Preserve the public contract, keep a short task record, run appropriate checks, and obtain an independent review. |
| A new feature or a wider change | Use a feature document with acceptance, tests, reviews, and binary status gates. |

Changes to public interfaces, permissions, stored data, or release policy use the
feature procedure. Local repository instructions can impose stricter requirements.

## Operations

Choose these from your client's suggestions. Slash syntax differs between clients;
see [installation](../get-started/installation.md).

| Operation | Invocation name | Purpose |
| --- | --- | --- |
| Maintenance | `vh-adlc-maintenance` | Sweep dependency/security work, save a report and resume selected repairs under local project rules. |
| Audit | `vh-adlc-audit` | Inspect recorded findings, reverify them, run a full audit, or repair a selected workstream. |
| Projects | `vh-adlc-projects` | Inventory a configured cross-repository board and apply an explicitly approved issue/field batch; [setup and limits](../../plugins/vh-adlc/references/projects.md). |
| Triage | `vh-adlc-triage` | Sweep a backlog, verify a shortlist, propose closures, or inspect stale/explicit issues; apply only approved exact actions. |
| Investigate | `vh-adlc-investigate` | Measure an issue or failure and report; never fixes. |
| Spec | `vh-adlc-spec` | Write or revise the feature document. Add `review <path>` for an independent spec review. |
| Tasks | `vh-adlc-tasks` | Break accepted scope into one-commit tasks, or replan unfinished tasks. |
| Implement | `vh-adlc-implement` | Claim the feature and work through its tasks, test first. |
| Review | `vh-adlc-review` | Dispatch an independent implementation review of an exact commit. |
| Ship | `vh-adlc-ship` | On an explicit request, push the branch, open or update the PR, and update the issue. Never merges. |
| Resume | `vh-adlc-resume` | Reconstruct the state and continue the next safe step. |
| Architecture diagram | `vh-adlc-diagram` | Create and verify repository-grounded draw.io architecture diagrams. |
| Documentation impact | `vh-adlc-docs-impact` | Find and review docs affected by selected code changes. |
| Documentation drift | `vh-adlc-docs-drift` | Audit the configured corpus, resolve selected stale docs-audit PRs and freshly review selected post-merge closures. |
| Documentation truth review | `vh-adlc-docs-truth` | Review factual claims in selected docs or agent instructions, or show recorded verification freshness. |
| Retrospective | `vh-adlc-retro` | Review the current session, show a ranked report of environment changes that would have prevented its mistakes and waste, and save a small recurrence record so later runs see what comes back. Record which proposals you applied or declined, after your yes, and show how useful the retro has been. Report-only. |
| Article and product copy | `vh-adlc-blog` | Draft, revise or review articles, announcements and community copy, with a rehearsal of reader actions. |
| Portable session handoff | `vh-adlc-handoff` | Return a copyable Markdown note from the current conversation for the owner to review and save. |
| Website SEO | `vh-adlc-seo` | Assess technical search readiness, measured visibility and content opportunities from free sources and saved evidence. |
| Clean | `vh-adlc-clean` | Plan and remove what killed runs left in `/tmp` and the project's temp root; Compose projects and kind clusters only on request. |
| Orchestrate | `vh-adlc-orchestrate` | Drive a workstream of sub-sessions: admit work the host can carry, keep a ledger and status passes, route owner decisions and close sessions without losing work. Changes no feature status. |

Triage reports stay uncommitted unless requested. Every GitHub change, including comments and
labels, waits for the report and approval of the exact batch. Local plan patches and their commit
are shown separately and retain lifecycle checks. Every published triage verdict and local assessment
patch also requires current proof in the [confined controller](../../plugins/vh-adlc/references/triage-boundary.md).
Local reports remain available across harnesses. Plain-chat exceptions cover only attributed task data
and neutral vocabulary. Triage does not implement the selected issues.
Repository settings are optional; see the [settings contract](../../plugins/vh-adlc/references/triage-settings.md).

For a walkthrough, see [your first feature](../get-started/first-feature.md).

## Persistent codebase audit

Ask `Use vh-adlc-audit to reverify our persistent finding ledger; report only`, or use `status`,
`full` and `fix <IDs or workstream>` for recorded inventory, wider discovery and selected repairs.
The configured ledger keeps stable finding IDs and dated evidence. Recorded FIXED status is history;
current verification needs the original scenario, current source, observed checks and independent
challenge. Missing or stale evidence remains unknown or partial.

Create `.vh-adlc/audit.yaml` and a project procedure using the
[audit settings and complete example](../../plugins/vh-adlc/references/audit-settings.md).
Keep domain knowledge, finding format, verification commands and operating policy in your repository.
The shared operation requires plugin 0.8.0+, Bun 1.4+ with its Markdown renderer and Git. A missing operation is an installation blocker. Explicit setup must cache the locked verified binary and
every normalized `knowledge_pages` page at the consumer’s pinned revision. Audit entry is offline;
missing binary or pages gets a setup handoff without an automatic download.
A dependency/security sweep still uses maintenance; diagnosis without a persistent ledger still uses
investigation. Ambiguous audit requests need a scope question.

Status writes nothing. Reports and candidates stay private outside the checkout. Reverify/full ledger
updates and local commits require current authority and an owned worktree at the freshly assessed clean
default. Selected compatible repairs need observed red/green and independent batch review. Generic
repair authority covers local work only. Live tests, tracker writes, push/PR and conditional merge require
an explicit current grant or a valid committed consumer policy, plus their actual verification gates.
Receipts are operator attestations; audit does not use triage's enforced publication controller.
See [audit compatibility and outstanding acceptance](../reference/compatibility.md#persistent-codebase-audit).

Audit helpers require Bun 1.4+ with `Bun.markdown.render`, plus Git. An older or renderer-less
runtime reports that prerequisite before the operation starts. Use the same verified Bun version
when generating and reconstructing a candidate; renderer differences are not proof of equivalent
ledger bytes. A changed rendering result requires reconciliation and renewed verification.

## Dependency and security maintenance

Ask `Use vh-adlc-maintenance to sweep dependency and security work; report first`.
The operation inventories configured repositories, bot PRs, dashboards and security
surfaces, then checks release notes, affected usage, ownership and available checks.
It saves a dated report and presents proposed work for selection. A scoped request
stays scoped; unavailable alerts and incomplete pages remain visible limitations.
A green bot PR is not by itself compatibility evidence.

Security accounting retains findings even when there is no bot PR or an update needs another loop.
Every finding needs a verified outcome or a tracked next action before accounting is reconciled.
The report keeps coverage, outstanding remediation, exceptions and delivery separate. A dismissed
alert or an alert missing from the next list is not automatically a verified fix.

Supply scanner results through explicit versioned evidence packets; automatic CI artifact retrieval
is deferred. Keep deadlines, owners, risk decisions and required verification in the consumer policy.
The operation validates packet bytes and recorded evidence, then uses the existing repair loops.
It does not authorize fixes, dismissals or publication merely because accounting is reconciled.

Keep repository topology, bots, sync mappings, exclusions, verification commands
and release/merge rules in the consumer's
[maintenance settings and project procedure](../../plugins/vh-adlc/references/maintenance-settings.md).
The shared operation does not create a generic protection-changing permission.
Existing entries can forward to the installed operation while retaining their
local model and scope arguments. Missing plugin/version support blocks that route.

Report-only commits and pushes need explicit current permission or the documented
committed consumer grant. That grant can cover the initial report and later updates
for the same run. Current read-only/no-push restrictions still apply. Reports use
an isolated candidate ref and the consumer's owning default-branch checkout for
publication; unavailable or conflicting publication stays pending without rebasing
or forcing. Resume by the saved run ID so completed effects are reconciled before
any retry. Unpublished later outcomes stay in private run artifacts.

Selected compatible authored repairs use bounded maintenance and an independent
review of the exact source and Definition. A consumer may keep review evidence
outside a dependency squash, with both commits explicitly bound. Existing authorized
bot-only aggregation keeps its combined-PR/check flow. Major or public-contract
changes use the feature loop. Dependency pushes, merges, releases and live smoke
operations still require their own authority. See the
[canonical procedure](../../plugins/vh-adlc/references/maintenance.md) and
[tested compatibility](../reference/compatibility.md#dependency-and-security-maintenance).

## Stale branches

GitHub's automatic deletion of merged PR branches is the only setting that
guarantees no merged branch stays behind on GitHub. vh-adlc checks it when it
onboards a repository and in every maintenance sweep, and offers to turn it on.
Check one repository yourself:

```bash
bun plugins/vh-adlc/scripts/branches/cli.ts auto-delete --repository OWNER/NAME
```

It exits 1 while the setting is off; add `--enable` to turn it on. GitHub copies no
settings from a template repository, so check new repositories too.

A merged PR branch is removed as part of the merge. When you approve a merge, the
agent runs `after-merge` for that PR. It removes the remote branch, its tracking ref
and the local branch, as long as their tips are inside the merged PR head. That also
covers squash merges, which plain `git branch -d` refuses. It also removes the
branch's clean worktree, unless that worktree holds ignored files or the agent runs
from it; the next sweep removes those.

Every maintenance sweep also lists stale branches left by earlier merges and shows
a plan with a digest. Ask `Use vh-adlc-maintenance to sweep and remove stale branches`
to apply that plan in the same run. Open PR branches, protected branches, unmerged work
and branches whose worktree stays are kept, each with its reason. A clean
worktree, one with no changed tracked files and no untracked files, is removed with its
merged branch; ignored files such as `node_modules/` go with it. The plan lists those
ignored paths with their file counts and sizes, and gives each worktree it keeps a
`worktree` kept record with its path, its branch and the reason. Approving the plan, or
the merge, is all the asking needed. When the plan lists ignored paths, the agent waits
for you to approve its digest even if you asked for removal up front. A locked worktree
stays, and so does the one the agent runs from. See the
[branch hygiene guide](../../plugins/vh-adlc/references/branches.md).

## Issue labels

Every repository that uses vh-adlc carries the same standard label set: the type labels `bug`,
`enhancement`, `documentation`, `refactor` and `security`, and the state labels `ready`, `blocked`,
`partial` and `needs-decision`. Investigate gives an issue it files on request one type label and the
state its verdict names. Spec gives the issues it files a type label only. After filing, a state
change is a triage verdict. The
[issue labels reference](../../plugins/vh-adlc/references/issues.md) (`references/issues.md`) lists
each label's color and description.

Bring a repository to the set with the labels helper:

```bash
bun plugins/vh-adlc/scripts/labels/cli.ts plan --repo . --output labels-plan.json
```

The label plan shows each standard label as present, missing or different, every write with its
before and after values, and a digest. Nothing changes until you approve that exact digest and the
agent runs `apply` with it. Apply refuses if the account, repository, label set, mapping or labels
changed since the plan. It never deletes or renames a label, and labels outside the set stay as they
are. A repository that keeps its own name for a standard label maps it with `label_map` in
`.vh-adlc/triage.yaml`.

## Repository security settings

GitHub's free security settings, such as Dependabot alerts and secret scanning, are
off until someone turns them on. vh-adlc checks them in every maintenance sweep and
when it onboards a repository, and reports each setting's state in the sweep report.
By default it only checks. To let a full sweep or onboarding turn on the free ones,
commit this in the `.vh-adlc/maintenance.yaml` that `AGENTS.md` links on the default
branch:

```yaml
security_settings: apply
```

Committing it is your agreement to have them turned on. It never turns a setting
off. Dependabot security updates stay off beside Renovate, and settings that are not
free on private repositories are reported as unavailable. List a setting under
`security_settings_keep_off` to keep it off in one repository.

To check or switch them on yourself, as the onboarding guide in vhco-pro/docs shows:

```bash
gh api repos/OWNER/NAME --jq .security_and_analysis
gh api -i repos/OWNER/NAME/vulnerability-alerts
gh api -X PUT repos/OWNER/NAME/vulnerability-alerts
gh api -X PATCH repos/OWNER/NAME \
  -f 'security_and_analysis[secret_scanning][status]=enabled' \
  -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled'
gh api -X PUT repos/OWNER/NAME/automated-security-fixes
```

The second command returns `204` when alerts are on and `404` when they are off.
Secret scanning and push protection apply to public repositories. Turn on security
updates only where the repository has a Dependabot config and no Renovate. See the
[security settings reference](../../plugins/vh-adlc/references/security-settings.md).

## Host cleanup

Ask `Use vh-adlc-clean to free space`. The operation runs `vh-adlc clean --dry-run`,
reports the plan, and applies it when you asked for cleanup or the session is
blocked because `/tmp` is full. Without a request it removes only `/tmp` entries and
the project's temp root. Name `--compose` or `--kind` to also stop and remove an
abandoned Compose project or delete a kind cluster whose runs have all ended.

A project opts in with `.vh-adlc/cleanup.yaml` on its default branch. The binary's
own `go-build*` and `gopls-tempmod*` globs apply in every repository. A project's
build and test entry points can take their temp directory from
`vh-adlc env --sh`, so their files land in a root `clean` owns. The
[CLI reference](../reference/cli.md#host-cleanup) and the
[clean reference](../../plugins/vh-adlc/references/clean.md) give the format and
the report, and [installation](../get-started/installation.md#host-cleanup) the
binary and the allow rules.

## Portable session handoff

In the Codex CLI, select and submit `vh-adlc:vh-adlc-handoff` from the plugin.
In Claude Code, submit `/vh-adlc:vh-adlc-handoff`. The skill uses facts already
in the conversation and returns one Markdown source block in the reply. Copy it,
review the details and save it in a private location you choose.

In a fresh session, use the note as a reference and state your current request.
Select the intended workspace and recheck anything the note marks stale or
unknown. A note carries context. Use the ordinary feature workflow to verify current
permissions and obtain any required writer handoff in the receiving session.
Antigravity installation covers discovery of the shared skill.

## Articles and promotion

Ask for a draft, revision or editorial review in ordinary language, or invoke
`vh-adlc-blog <brief or article>`. Use `vh-adlc-blog promote <project or article>`
for promotion drafts. A product announcement or a community reply can stand on
its own. Shipping may suggest the command. Drafting starts with your request.

The shared writer reads the adopter's agent entry point, voice guide and article
schema. Keep personal samples and framework-specific frontmatter in the site
repository. An existing local writer/editor can be replaced with pointers to
this shared operation while retaining its site-specific rules. Each authorized
destination is checked separately when project and website are different repos.

The writer and independent editor preserve supported facts and the author's
positions. Exact-wording requests protect the supplied copy; a factual error is
reported outside it. New material can develop rough notes into prose, while
revisions retain sound existing passages. The handoff groups substantive
exceptions instead of asking the owner to approve every copy repair.

New long-form articles, with 800 words of body prose or more, get a visual
reading pass, including founder and opinion articles. The writer places
treatments inside the body: relevant illustrations, product images or exact
attributed quotes from the author's notes. It never adds filler or invents a
quote, and creates or edits images only with permission. Pull quotes must differ
from those in the current batch or related articles. A shorter article may record
a no-visual exception instead. The writer checks the rendered page on desktop and
phone in each supported theme, or reports the check as unverified, and the
independent editor reviews presentation as well as prose. A plain revision
changes no treatment and only reports presentation gaps; adding visuals to an
existing article needs an explicit request.

Promotion copy links to the relevant published article, release or product
documentation. The writer follows the actions a new draft asks readers to take
and rechecks directions that change in an edit. The handoff reports obstacles
and unverified steps. Release-day copy can remain pending until the destination
is ready. Keep private preview links in the owner handoff.

Tool availability is reported honestly. The writer uses the host's write-like-me
and humanizer skills where available, otherwise supplied references and the
pinned prose guide. A self-edit is identified when independent dispatch is
unavailable. Prompt checks and package installation do not establish a native
connector run; consult the [compatibility record](../reference/compatibility.md).

The complete procedure is in the [article reference](../../plugins/vh-adlc/references/blog.md).

## Website SEO assessment

Use `vh-adlc-seo <website or brief>` to assess technical search readiness,
measured visibility and content opportunities. The session reads `robots.txt` first,
fetches the site's own pages with `curl` within its rules, and reads only the dated
exports your SEO adapter lists. It writes `report.md`, `findings.json` and `source-coverage.json` into one new dated run directory under the adapter's output location.
Findings are ranked, each with affected URLs, impact, confidence, a validation step
and the evidence it rests on. A source the run cannot use is a coverage gap with an
explicit outcome, never an invented zero.

The adapter is prose in your repository. It names the official origin, other owned
origins, target countries and languages, primary journeys, prior research as dated
exports, the output location, and authority limits that only narrow what the run may
do. Owned origins, prior research and the output location are never guessed, and the
output location must be ignored by Git. The assessment never edits the adapter,
publishes, commits or pushes; a live recheck after a site change comes back as an
owner handoff item.

No paid API is called. Keep the host's approval prompts on, paid-provider credentials out of reach, and every paid-provider connector disabled in `/mcp` or denied by a `deny` rule for its `mcp__<server>` tools.
The run asks you to confirm this before any request. Do not confirm while `/mcp` is still loading or unavailable.
Response headers are not checked, and a redirected robots.txt leaves its origin a coverage gap.

Assessment runs also check AI-search provider crawler rules, bounded diagnostic homepage probes (detecting WAF blocks such as HTTP 403 while respecting `robots.txt` disallows), entity and JSON-LD alignment, answer-first positioning, optional `llms.txt` and IndexNow readiness, and a provider registration checklist in `## Owner handoff`. Use `vh-adlc-seo improve <repository and scope>` (or an equivalent explicit repair request) to route reproduced repository fixes through bounded maintenance or an accepted consumer feature; defects caused outside the repository (such as Cloudflare WAF, CDN or DNS settings) remain in `## Owner handoff` unless managed as code in the repository.

See the [SEO procedure](../../plugins/vh-adlc/references/seo.md) and the
[SEO assessment compatibility record](../reference/compatibility.md#seo-assessment)
for what has been observed.

## Reserve a feature while you work

A repository that enables feature reservations uses its Git remote to remember who is
working on each issue or spec. Start or resume through vh-adlc in an ordinary Codex or
Claude Code session. If another session has the item, vh-adlc shows the writer's host and
branch or spec. Ask to continue in the existing session or arrange a handoff. The same
session can move into its usual isolated worktree without asking for a handoff.

Edits, builds and tests run without further reservation checks. Read-only review and
independent work on other issues can continue. An idle session or one that runs out of
quota keeps its reservation.

For a handoff, stop the old writer and keep it stopped until the transfer is verified.
Use the existing checkout when possible. If the work moves, preserve the commits, index
and unfinished files first. The old session sees the current writer when it next tries
to resume through vh-adlc. The workflow relies on agents entering through vh-adlc and
on the owner's stop confirmation.

The [setup and handoff procedure](../../plugins/vh-adlc/references/authority.md#reservation-adoption)
covers adoption, rollback and the exact commands.

## Reviews

Reviews use an independent agent context. A host may register the reviewer
directly or dispatch a generic subagent that reads the same reviewer definition.
If neither is available, the review remains pending with a handoff.

Without a named reviewer model, the host's inherited default applies. When the
host cannot attest its identity, the Review Log records `unknown`. If you request
a specific model, the returned identity must match; a substituted or unknown
model does not satisfy that request.

Review isolation is procedural: the reviewer has a shell that can still write.
See the [compatibility details](../reference/compatibility.md).

A spec review rates each finding blocking, should-fix or nit by its consequence for your product. This
is severity by consequence. Describe the product in a `## Product profile` section of your root
`AGENTS.md`: what it is, who uses it, its stage and what is at stake, in a few lines. A failure path is
should-fix or blocking only when a user, tenant or operator of that product would plausibly hit it, and
how high depends on the harm. Without a profile, the reviewer judges as for production software with
users whose data matters. A false fact, an unmeetable criterion or a broken proof keeps its rating, and
an always-blocking defect (a security, data-loss or tenant-isolation defect) is blocking on every
product. A lens your repository declares keeps its own severity.

Under the conventions plugin 0.46.0 pins, whose feature-document page says "A spec review is one advisory
pass.", a spec gets one advisory review before you accept it. The reviewer reviews the whole document once,
rates findings should-fix or nit and never blocking, and receives your stated limits and Deferred entries,
which it leaves alone unless one hides a security, credential or data-loss defect, makes a criterion
unmeetable or excludes a case the goal names. The agent applies what it agrees with in one revision, lists
each finding's disposition and asks you to accept that revision; a later normative revision gets one more
advisory review. An implementation review returns a verdict per criterion, checks that each criterion's test
would fail if the criterion broke, and adds at most five advice findings; only a criterion that is not met
leads to one re-check review, and a third needs your yes. A repository that pins an older convention keeps
the rules below.

The agent may answer a finding with a stated limit instead of a new mechanism: a `Not handled:` line in
Scope that names the case, why, and the finding it answers. Later passes leave a stated limit alone unless
it leaves an always-blocking defect, makes a criterion unmeetable or leaves the problem unsolved. After the
first pass, each spec review is a scoped re-review: it covers what changed in the document since the
previous spec review, and every section that states a rule, ID or term the change touches, and elsewhere
it reports only blocking findings. A pass is full again when a covered file, or a file that pins your
conventions such as `AGENTS.md`, changed in between.

The agent asks you only where you could plausibly choose differently, which is a choice that the goal and
your recorded rules (the product profile, your instruction files and project procedure) do not decide. It
settles every other choice and records why in Design. A nit never causes a revision on its own: when a
pass's blocking or should-fix findings change the document, the same commit fixes that pass's nits. The
summary shows you only the unapplied nits your recorded rules do not settle, with a count of the rest,
and the full list follows at the end of the same reply. The agent applies each pass's findings as one
revision, after asking you about any question that remains, so one pass's fixes do not seed the next
pass's findings. An extra the agent added on its own, which no criterion, decision of yours or public
contract needs, is removed without asking you and noted in the Review Log.

Everything a spec defers is one line in its `## Deferred` section: a stated limit, something you cut, a
finding you defer when accepting, an extra the agent removed, or extra work you defer after a change on
the default branch. Editing that list never makes a review stale. After every deferral you direct, the
agent checks that nothing important was lost; an always-blocking defect, or something the goal or a
criterion names, becomes a question instead. Once the feature's PR is merged, ship's follow-up review
judges each pending item against what was built, as drop, follow-up or gap. In one answer you choose which
follow-ups and gaps become issues, and the verdicts land in a short docs PR. Resume and the ship report
point out a merged feature whose items are still pending.

These rules apply when your repository resolves a vhco-pro/docs revision whose feature-document convention
rates severity by consequence. A repository pinned to an earlier revision keeps the previous rules until it
moves its pin.

Every investigation and spec states the harm a fix prevents and the simplest
alternative without new machinery, such as a process rule or a manual step. The
reviewer flags a missing harm statement, and machinery out of proportion to the
harm. When two spec reviews in a row are blocking and the blocking count does not
fall, the agent stops revising. It asks whether to keep going, narrow the scope,
replace the feature with the simpler alternative, or park it.

An implementation review never skips a check it is able to run. When a criterion depends on what an
agent does in a session, the implementer proves it with a committed script that reruns that session and
keeps its transcript, so the reviewer can rerun it; a subagent's own report does not count as evidence.

A reviewer role can also run through an external command, such as the Codex CLI on
a model from another vendor. A spec review then reads a read-only export of the
commit; an implementation review runs in a private clone, where it may run checks.
The review is stored only when the reply names the requested model and commit and
the checkout is unchanged afterwards. Otherwise it stays pending.

On Linux the command runs in its own PID namespace, created with `unshare --user --pid`,
so no reviewer process outlives the review. Ubuntu 23.10 and later restrict unprivileged
user namespaces through AppArmor; allow them, for example with
`sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0`, to use these routes. On
macOS the command runs under a `sandbox-exec` profile instead, which refuses every reviewer
process writes to the worktree, its Git directories and the review's clone, and reads of a
fixed list of credential stores. A Codex route on macOS therefore passes
`-s danger-full-access`, because Codex's own sandbox can't start inside that profile. Either
way the reviewer gets only an allowlisted environment, not the session's credentials. On a
host with neither boundary, command-route reviews stay pending. The
[loop settings reference](../../plugins/vh-adlc/references/loop-settings.md) has the details
and limits.

## Loop settings

A repository may commit `.vh-adlc/loop.yaml` to tune the feature loop. It can:

- route each role (author, implementer, spec reviewer, implementation reviewer) to the
  host, optionally with a model, or route a reviewer role to an external command;
- name a project procedure, instruction files and review lenses every operation reads;
- declare verification rungs that must pass before push, completion and delivery, and limit an
  expensive rung to the completion stage so it runs once per feature instead of at every task;
- set manual CI, a post-merge watch and extra skip-CI paths for delivery;
- have implement continue in an isolated worktree, and have investigate always write
  a findings document;
- opt in to contract-verified merges, described under Authority and publication.

Without the file, the loop runs as described above. A per-user file may replace only
an external command's executable path. See the
[loop settings reference](../../plugins/vh-adlc/references/loop-settings.md).

## Authority and publication

A generic vh-adlc request authorizes the work you requested. Choosing a procedure
does not grant publication permission. Ask separately to push, open a PR, or ship.

Directly invoking `vh-adlc-spec` or `vh-adlc-tasks` retains their authority to
commit and push feature documents to the default branch before the feature has
an owning branch. A directly invoked implementation operation also has its
documented claim-commit authority. Repository instructions still apply.

A committed consumer maintenance grant can authorize its declared report-only
publication, including when a sweep is selected through generic intake. It grants
no dependency delivery permission.

Merging, tagging, releasing, deploying, and destructive operations need separate
approval, with one exception for merging. You decide open-ended work; mechanical
work that checks fully decide can merge through its gates. A repository opts in
with `contract_verified_merge` in its loop settings, naming classes of change such
as provider work against an API contract, each with its paths and the checks that
decide it. A PR in such a class merges without asking you only when the
`merge-eligibility` helper passes at its exact head, it implements accepted scope,
and no open question, owner decision or security judgment is pending. Changes to
the gates, spec acceptance, releases and open-ended features always come back to
you. No approval allows rewriting a commit that a Review Log row names: the
agent brings in default-branch work by merge, so every review stays reachable. See the [authority reference](../../plugins/vh-adlc/references/authority.md)
for the full contracts.

## Engineering conventions

The plugin owns its workflow. It reads engineering conventions from
[vhco-pro/docs](https://github.com/vhco-pro/docs), at the revision pinned in the
repository's `AGENTS.md`, or at the plugin's pin when the repository has none.
Each operation reports the revision it used. The conventions repository is also
usable independently of vh-adlc.

The [lifecycle procedure](../../plugins/vh-adlc/references/lifecycle.md) and
[feature loop](../../plugins/vh-adlc/references/loop.md) contain the agent-facing
execution rules.

## Documentation impact

Ask which docs a patch affects, or invoke `vh-adlc-docs-impact` with the repository
and source/base scope. It reads `covers` metadata directly, then reviews candidate
docs against source and searches for missing references. Report-only requests
make no corrections. Authorized updates make minimal doc edits under local rules.

Adopt integrated implement/ship checking by committing
`Documentation impact roots: ["docs/"]` in root `AGENTS.md`. An absent declaration
keeps manual review; malformed setup or incomplete checking is reported and stops
the applicable task/completion gate. Metadata overlays must be selected separately
from source paths. Ordinary mapping upkeep stays here; standard feature-spec
coverage revisions go through the spec operation. Project generators and visual
checks remain local. See the [procedure](../../plugins/vh-adlc/references/docs-impact.md)
and [complete runnable example](../../plugins/vh-adlc/examples/docs-impact/README.md).

## Documentation truth review

Ask to verify claims in the next batch of documents or name the docs or sections to check.
Use `vh-adlc-docs-truth` with no arguments for the project's default batch, `sweep` for
specific paths, `meta` for repository instructions, or `report` for recorded freshness.
The shared skill returns evidence and proposed corrections in the session. Repositories
declare their own sources, selection and exemptions. See the
[procedure](../../plugins/vh-adlc/references/docs-truth.md).

The 0.27.0 skill was verified on fresh installs and upgrades from 0.26.1 in
Codex CLI and Claude Code. Both passed the synthetic claim review and freshness
report. [Compatibility and test evidence](../reference/compatibility.md#documentation-truth-review)

In Stackweaver, continue to use `/docs-truth` for the next 15 documents or
`/docs-truth report` for recorded freshness. The repository still owns its
selection, ledger and rules for applying and publishing verified fixes.
[Stackweaver migration #1162](https://github.com/michielvha/stackweaver/pull/1162)

## Documentation drift

The released `vh-adlc-docs-drift` operation handles accumulated documentation
problems and selected stale documentation-audit proposals. Select the intended
work explicitly, for example with one of these requests.

```text
Use vh-adlc-docs-drift to audit our configured documentation corpus; report only.
Use vh-adlc-docs-drift to recheck docs-audit PRs #11 and #12 and propose a consolidation.
Use vh-adlc-docs-drift to review the remaining original-PR closures for merged consolidation #13; report first.
```

The local scanner accounts for document reads and required detectors. The
workflow then checks candidates against the documents and supporting source,
recording confirmed drift, still accurate or unknown with recommendations.
The report starts with a short summary and decisions. Collection counts and
finding counts retain their technical meaning. Accuracy and missing verification
remain explicit in the assessment.

Create the consumer's own settings, scanner protocol and companion procedure
from its actual source and rules. Keep detector exceptions, feedback history,
generators, schedules and delivery policy local. The shared operation uses
ordinary verified-binary setup and pinned knowledge. Missing configuration
gets a setup handoff. Start with the [settings reference](../../plugins/vh-adlc/references/docs-drift-settings.md)
and [complete collection example](../../plugins/vh-adlc/examples/docs-drift/README.md).

Report-only work saves its output at the selected private external location.
Selected corrections use an owned preparation branch, project checks and
independent review. Standard feature-document requirements and historical proof
stay protected. Claimed documents and overlapping active work receive their
writer handoff or an explicitly coordinated owner selection. Commits, pushes,
issue/PR publication and merge retain their actual current or adopted consumer
permissions. Each publication effect has its own scope.

Resolve reads the complete selected original PR diffs and gives every hunk a
current disposition. A reviewed consolidation includes its immutable resolution
record, corrections, delivered feedback and carried decisions. Originals stay
open through consolidation review. After observed merge, fresh full-diff and
per-hunk review establishes the proposed explanation and closure batch.
Explanation comments and closures each require their selected authority.
The canonical [procedure](../../plugins/vh-adlc/references/docs-drift.md) describes
zero-correction resolution and the fresh post-merge entry.

Interrupted publication resumes through the original operation's exact approved
retained controller, journal, artifacts and selected authority. Metadata recovery
uses the original retained plugin across upgrades. Missing original proof or
ownership, unknown requests and partial application stay pending. A fully
applied delivery that was later edited can receive non-success acknowledgement
only after native evidence and the owner's current approval of the exact lookup
and evidence digests. Retain its immutable receipt and explain the remaining
work. Follow the [review and recovery guide](../../plugins/vh-adlc/references/docs-drift-review.md).

Unchanged unresolved attention can finish green when eligible prior evidence
matches. A complete first-discovery report marked `new-attention` can be carried
from its verified red run. Incomplete scans, failed reviews and blocked delivery
retain failure status. Local completed and interrupted history metadata stays in
the selected private cache until explicit owned cleanup. Age/count limits bound
eligibility and inspection.

Consumer migration needs published marketplace installation checks, installed
role/forwarding tests, paired review, hosted advisory/history observations and
verified cutover/rollback. The example's staged collection diagnostic preserves
those later obligations. Current [acceptance and deferred surfaces](../reference/compatibility.md#shared-documentation-drift)
remain visible until their own tests pass.

## Architecture diagrams

Ask for `vh-adlc-diagram` with a diagram question, the repository files or design brief to use, and a new output directory. The skill writes a source brief, an editable draw.io file and an SVG. It renders in the same request when the sources support a useful view. Proposed connections are marked, and unresolved connections stay in the brief.

Configure a local draw.io Desktop executable and graphical environment, Bun, `xmllint` and GNU `mv` with no-replace support. Provide the local XML schema and provider shape assets with their expected SHA-256 digests. The [diagram procedure](../../plugins/vh-adlc/references/diagram.md) details the inputs and export command.
