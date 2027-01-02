# Lifecycle intake and execution

This is vh-adlc's framework procedure. Engineering conventions are external,
pinned inputs resolved through `knowledge.md`; the docs repository is not a
dispatcher, task store or workflow runtime. Do not require a new lifecycle page
or change its pin merely to run this procedure.

## Intake once

Use this procedure for an explicit generic vh-adlc request that does not select
an operation. Once a procedure is selected, follow it without entering intake
again. A direct named operation keeps its own contract. In particular, directly
invoking investigation never becomes permission to implement a repair.

1. Identify the requested result and inspect the current repository or artifact.
   Separate the outcome, the actions authorized in the owner's request, and the
   existing task's actual state. A question may need only an answer.
   For an ambiguous documentation audit, resolve its scope using the request,
   Git metadata and applicable instructions before opening candidate documents.
2. Identify persistent code-audit intent before its installer or knowledge call. Inspect only the request,
   local instructions and read-only repository evidence needed to choose the route. For code audit, use
   `scripts/audit/bootstrap.ts --offline` from the audit skill: verified cached binary, validated settings
   metadata, then offline knowledge for the exact normalized `knowledge_pages`. Missing prerequisites
   get the setup/onboarding handoff; never fall back online. If audit intent is ambiguous, defer bootstrap
   and resolve that scope first. Configuration alone does not choose audit. Clear non-audit requests
   use the ordinary installer and knowledge procedure. An SEO request starts in the order the SEO skill
   gives, offline: read that skill before any command that could use the network, and never fetch a page
   the repository's instructions link, its pinned `AGENTS.md` included, with `curl`. Read all resolved
   pinned pages and report the revision; local instructions still apply. A cached page is not a framework task record.
   For a documentation-impact request, or a feature request continuing through implement/ship,
   apply the entry preflight in `references/docs-impact.md` before the first knowledge request or
   repository write. Inspect root `AGENTS.md` at committed HEAD for the raw marker first. Clearly
   absent keeps the existing manual path; otherwise ordinary binary setup precedes the offline
   central roots parser. Declared roots add the documentation-impact convention to the full page
   list, including the first call; roots gaps and missing-page stop with the prescribed handoff.
   Plain documentation editing keeps its artifact-editing route.
3. Select the procedure below. State it briefly, then do the authorized work.
   Do not ask the owner to choose a skill name. Ask only a missing scope or
   authority question that changes the result, continuing independent reads.
4. Stop at an actual decision or authority boundary, an unavailable required
   source, an unresolved conflict, or a failed required check. A successful
   check does not create permission to publish.

For a repository-free question, resolve the plugin pin in a temporary Git
directory if the binary needs one. Do not initialize the owner's directory or
add onboarding files. A restriction on changing repository files still allows
ordinary cache and temporary work; honor a broader explicit no-write constraint.
If binary verification is unavailable, use the existing loop's read-only
fallback and report its limitation. Do not claim an unexecuted gate passed.

## Choose and continue

| Requested result | Procedure |
| --- | --- |
| Answer or advice | Inspect the relevant source and answer with its practical limits. No saved artifact unless requested. |
| Explicit visual learning deep dive | Use `skills/vh-adlc-deep-dive/SKILL.md` for the owner's interactive exploration of a system or technical design. Select only on an express learning request; ordinary advice, diagnosis and feature work keep their routes. |
| An outside source shared to learn from | Use `skills/vh-adlc-scout/SKILL.md` for a link, screenshot or file shared with a question such as “is there anything useful in this for us?”. A link given as background for other work does not select it. |
| Cross-repository GitHub Projects coordination | Use `skills/vh-adlc-projects/SKILL.md` for inventory and approved issue membership/single-select updates; board state never grants repository or live authority. |
| Orchestrating a workstream of sub-sessions | Use `skills/vh-adlc-orchestrate/SKILL.md` to admit, steer and close sub-sessions under `references/orchestrate.md`; it changes no feature status, and the request grants only the writes in its `references/authority.md` row. |
| Agent jobs: the list of issues that a service builds in the background, or that service | Use `skills/vh-adlc-jobs/SKILL.md` to manage labels and the pause variable under `references/jobs.md`; it never does a job itself, and installs or updates the service only on request. |
| Backlog triage | Use `skills/vh-adlc-triage/SKILL.md` to verify scope, rank ready work and save a report; GitHub writes require exact triage approval; every published verdict and local assessment patch also needs current proof in the confined controller from [the boundary guide](triage-boundary.md). |
| Persistent codebase audit or selected audit-finding repair | Use `skills/vh-adlc-audit/SKILL.md` for the named mode/ledger/source scope; status reads history, reverify/full proposes before selection, and selected fixes use `audit-record.md` and independent audit review. |
| Session retrospective, or changes to the agent's instructions, checks or tools after or about a session; recording that a retro proposal was applied or declined; showing how useful the retro has been | Use `skills/vh-adlc-retro/SKILL.md`; it reviews the current conversation, shows a ranked report and saves a recurrence record, or records or shows what became of its proposals, and is report-only. A request about a defect in the product or its code goes to the investigation row below. A request that asks what went wrong in a session without asking for either, such as "what went wrong in this session?", is ambiguous: ask whether a retrospective or an investigation is meant and run neither until the owner answers. |
| Website SEO or search visibility assessment | Use `skills/vh-adlc-seo/SKILL.md` with the adopter's domains, markets and evidence locations. Ordinary assessment exports findings without editing repository files; an explicit `vh-adlc-seo improve` request routes reproduced, authorized repairs into bounded maintenance or an accepted consumer feature while keeping publication and live submissions separate. |
| Diagnosis or findings | Use `skills/vh-adlc-investigate/SKILL.md` with the selected investigation intent. Reproduce the issue and respect report-only limits. |
| Article authoring and public-facing product copy | Use `skills/vh-adlc-blog/SKILL.md` for authoring, editing and rehearsing reader actions, including promotion drafts, standalone announcements, public task guides and community or support replies. Drafting needs no software feature document. A request for implementing a blog or changing application behavior stays in the feature procedure. |
| Review documentation affected by a code change | Use `skills/vh-adlc-docs-impact/SKILL.md`, for example “which docs need updating for this patch?”. A mixed feature-code request retains its underlying feature procedure and integrated docs check. |
| Whole-corpus documentation drift or selected stale documentation-audit PRs | Use `skills/vh-adlc-docs-drift/SKILL.md` in audit or resolve mode; an explicitly selected post-merge resolve entry freshly reviews a merged consolidation before its scoped closure effects. |
| Rolling factual documentation review | Use `skills/vh-adlc-docs-truth/SKILL.md` for an explicitly requested claim-by-claim review or recorded freshness. |
| Documentation or a convention | Edit the authoritative requested artifact using the resolved engineering rules, check the result and report it. For public documentation, follow the diagram and version rules in `references/blog.md` (Diagrams in public guides and articles, with the image permission under Asset and quote integrity; Versions in published examples). Only those rules apply, not the article workflow around them. No feature spec is needed solely to store prose. |
| Host cleanup, or a session blocked on space | Use `skills/vh-adlc-clean/SKILL.md`. It needs no feature document; `--compose` and `--kind` only on the user's request. |
| Dependency or security sweep | Use `skills/vh-adlc-maintenance/SKILL.md` for inventory, evidence, durable reporting and selected follow-up; publish reports only through its exact current/adopted authority. |
| Merge an approved PR, or remove stale merged branches | First run `bun scripts/loop/cli.ts context --repo <checkout> --default-branch <default branch>`, and merge nothing when it fails. When it prints `feature_guide` as `required`, the conditions in Feature guide merges of `references/authority.md` hold too. Merge only under the Merge row in that file: exact approval, a selected audit batch's `conditional-merge`, a contract-verified merge in an opted-in repository, or the owner's sign-off of a feature's guide, for that guide's PR. Then run `after-merge` from `references/branches.md`. Stale-branch cleanup uses that guide's plan and digest-approved apply; inside a sweep it is part of `skills/vh-adlc-maintenance/SKILL.md`. |
| Bounded maintenance | Follow the maintenance procedure below if the public contract is preserved and local instructions allow it. |
| New capability or wider behavior change | Locate any existing feature and use the existing spec/tasks/implement/review procedures and binary gates. No unaccepted implementation. |
| Bootstrap or onboarding | Read the applicable engineering guide; apply it within the selected task's authority. For a public guide, article or reference page, follow the diagram and version rules in `references/blog.md` (Diagrams in public guides and articles, with the image permission under Asset and quote integrity; Versions in published examples); for a README, follow only its version rule. Only those rules apply, not the article workflow around them. Check GitHub's automatic merged-branch deletion with `auto-delete` from `references/branches.md` and offer to enable it when it is off. Beside it, run the helper from `references/security-settings.md` in the mode `security-settings-mode` prints; neither holds up the onboarding commit. A read-only, draft-only, no-push or no-filesystem request selects `check` without the command, and a nonzero exit of the command leads to `check` with `committed-settings-unresolved` and the cause, never `apply`. Under `check`, report the states, say how to opt in with `security_settings: apply`, record the guide's security checklist item as pending the owner's choice, and never run the guide's manual commands or `apply` on an in-session yes. Creating application behavior still uses the feature procedure. |
| Verification or review | Observe the requested checks. For feature review, dispatch the canonical independent feature reviewer at an exact commit. |
| Resume | Reconstruct the artifact, Git history and owner handoff. Features use their existing resume operation; maintenance resumes a sweep from its run report/journal or an authored repair from its record and single/paired review target; docs use the requested artifact and remaining authorized edit. |
| Ship or a live operation | Require an explicit request and a supported procedure. Existing feature shipping uses its original preflight. Exact batch approval permits only the triage actions in `references/triage.md`, subject to its enforced proof requirement for every published verdict and local assessment patch; the maintenance operation supports only its scoped report-publication and explicitly selected consumer-delivery procedure; the audit [selected-batch route](audit.md) permits only its scoped live/remote effects under exact current permission or an adopted declaration plus all retained gates. Docs-drift publication and recovery use [their shared publisher](docs-drift-review.md), current-default adoption checks and each selected effect's actual authority. Other non-feature publishing or live-operation gaps remain unsupported. |

The paths in this table are relative to the plugin root. A generic request to
diagnose and fix can finish diagnosis, then enter maintenance or feature work
within the original authority. A report-only request stops after its findings.
An unresolved mixed request gets a focused scope question before dependent
runtime edits. Do not classify YAML or a small diff as documentation by filename.

Audit routing requires persistent source-audit intent: a named audit mode, maintaining/reverifying
the findings ledger, an explicit full persistent source audit or selected audit-finding repair.
Explicit audit without settings gets its onboarding handoff; configuration alone never changes
another route. Dependency/bot/advisory security sweeps stay maintenance, one-off failure diagnosis
stays investigation and backlog ranking stays triage, even with audit settings. Ambiguous "audit security"
or "audit the code for security issues" needs one focused persistent/full/dependency/diagnosis scope
question before dependent work. Never silently invoke full mode. Continue independent reads while waiting.
A request to audit a website's SEO or search visibility routes to `vh-adlc-seo` and is not persistent source-audit intent.

Feature intake and read-only review can identify a work item without acquiring it. When
routing into feature writing, the selected operation follows the
[feature writer entry](authority.md#feature-writer-entry) after resolving the issue or spec.

## Documentation drift intake

“Scan all docs for accumulated drift” selects docs-drift audit. “Recheck and
consolidate these docs-audit PRs” selects resolve. “Finish closing the audit
proposals consolidated in merged PR #N” selects resolve's post-merge sub-mode
with a fresh closure basis. The owner selects scope and effects. Configured
settings never choose an operation or grant a write.

An ambiguous “audit” or “audit the docs” gets one focused scope question
before any scan or write and before reading candidate documents. Ask whether the desired result is accumulated docs
drift, selected-change docs impact, persistent code audit or factual claim
review, using the context to keep the question short. An explicit rolling claim
review follows docs truth. A project command that names a local truth workflow
follows its own entry and authority. Plain doc edits keep artifact
editing. A mixed feature request keeps its feature procedure and docs-impact
obligation.

Docs-drift uses ordinary locked-binary setup, strict consumer settings and
pinned knowledge from its skill. Code audit's offline bootstrap applies to
persistent code audit. Missing docs-drift settings receive the greenfield setup
handoff in `references/docs-drift-settings.md`. Unpinned content assessment uses
the installed plugin pin and reports it without incidental onboarding files.
Resume docs-drift from its exact source, original artifacts, journal and actual
remaining authority through `references/docs-drift-review.md`. Recovery and
delivery acknowledgement retain their separate scope and proof requirements.

For an explicitly requested change that needs the feature procedure, continue
with its spec operation: locate the existing document or draft the requested
change and follow its review/decision steps. A missing accepted document blocks
implementation, but does not block that authorized drafting. If a contract,
permission, data or policy decision is missing, ask that concrete question and
continue independent specification work. Merely announcing that a feature spec
is needed does not finish intake.

Publication authority comes from the owner's request, not from selecting an
operation. A generic request that selects spec or tasks may draft, check,
independently review and commit its document locally. The operation's normal
default-branch push does not apply without a separate publication request.
Likewise, stop before an implementation claim that requires a push when that
push is not authorized. Report the ready local artifact and the exact remaining
boundary; do not attempt publication and rely on host approval to reject it.
An explicit request to ship the feature is the publication request for that
shipping operation, whether intake selects it or the owner names the skill.
Directly invoking a named operation retains the publication authority its
existing contract grants. This distinction changes no acceptance, branch,
review or completion gate, and grants no merge, release or live-operation
permission. The separately presented exact triage batch grants only its named tracker actions and
local plan patches/commit under `references/triage.md`; it grants no feature publication,
implementation, merge or release authority.

## Bounded maintenance

Eligible work repairs or maintains the published contract: a regression fix
restores it, a dependency update establishes compatibility, and a CI repair
preserves the intended validation and delivery policy. Scope is determined by
behavior and verified interfaces, not labels or a line-count threshold.

Changes to public interfaces or promised semantics, permission/trust boundaries,
stored-data formats/migrations, or tagging/release/deployment policy use the
feature route. If eligibility is uncertain, resolve that question before the
dependent change. Explicit repository requirements for a feature spec take
precedence; report that concrete requirement rather than overriding it.

For selected audit work, [audit.md](audit.md) makes the restoration distinction explicit: repairing
an already documented intended behavior, permission or data invariant may use bounded maintenance
without introducing a new boundary or promise. New semantics/boundary/format/migration/delivery policy
needs a separate feature, accepted spec and separate PR; the owner merges that feature. Keep the
routed members visible and require explicit reselection before reducing an audit batch; a planning
answer grants no in-batch exception. Local visible-restoration judgment/owner-merge stops remain.
The audit record/reviewer checks every selected disposition and
the full carried publication scope; ordinary maintenance review alone does not establish those facts.

A clearly requested eligible maintenance task authorizes its scoped local
edits, checks, record and commits. It authorizes no push, PR, merge or live
action. Use a short-lived maintenance branch in the task's owning checkout;
do not write into an unrelated feature or discard staged work to switch.
Apply the existing handoff rule to another session's claimed work.

1. Inspect the defect or update, interface, instructions and Git state. Reuse
   the record for this task when it exists.
2. Create a short record using `references/maintenance-record.md` in the declared
   repository task/maintenance location, otherwise
   `docs/internal/maintenance/<slug>.md`. The Definition records the requested
   outcome, preserved contract, affected paths, proposed change and required
   checks. Do not add feature frontmatter or create a second feature document.
3. For a regression, execute its failing check before the implementation and
   observe the corrected result afterward. For healthy dependency or CI upkeep,
   observe the baseline and relevant compatibility/lockfile/workflow checks;
   record why there is no meaningful failing regression. Invent no failure.
4. Run required verification and commit only the task's paths and record.
   Preserve unrelated index entries as well as working files. A missing required
   check leaves the task incomplete.
5. Get an independent review of the exact commit. Never substitute self-review.
   - When the owner named a reviewer model, or the task is paired, first run
     `bun scripts/loop/cli.ts route --repo <dir> --operation "maintenance review"`.
     On a `command` answer, a paired task stays `review pending`, because that
     route reviews one commit. So does a task whose owner named another model
     than the route's. When the owner named the route's own model, go on: the
     command route runs the review. On a `pending` or `error` answer, stop as
     described for those below.
   - Then, and for every other task at once, run `bun scripts/loop/cli.ts review
     --repo <dir> --document <record path> --commit <commit> --kind maintenance
     --outcome "<authorized outcome>" --docs-revision <source> --binary <path>
     --plugin-pin <pin>`. After a `route` call, add what it answered:
     `--expected-route <host|command>`, and `--expected-model <model>` when it
     named a model. `review` stays pending and starts nothing when the route has
     changed since; begin this step again, once. It reads the
     `maintenance_reviewer` role from the default branch, and
     `references/review-protocol.md` (Routes) explains `--default-branch` and the
     values.
   - `status: host`: dispatch an independent context with
     `references/maintenance-review.md`, the exact commit, record path,
     engineering-docs revision and requested scope. Reuse
     `references/review-protocol.md` for model identity and isolation. The
     requested model is the one the owner named, otherwise the one in the answer;
     with neither, pass no override.
   - `status: ready`: the configured CLI reviewed the commit. Go on with step 6.
   - `status: pending` or `error`: start no other reviewer. Report
     `review pending` with the `reason`.

   Every pending case uses the handoff in `references/review-protocol.md`
   (Independence).
6. Store the returned records verbatim in the task record, after a command route
   with the outcome's `target`, `model` and isolation `procedural`. A missing
   reviewer leaves `review pending`. Fix in-scope findings and obtain a new
   review of the resulting commit; take scope-expanding findings to the owner.
7. Complete locally only after required checks were observed and a current
   independent review has no open findings. Compare affected source paths and
   the record's Definition against the reviewed commit using Git. A changed
   Definition or source invalidates that review, even with identical filenames.
   Append-only review/evidence and state bookkeeping may preserve freshness;
   they cannot redefine scope or remove a required check. Commit the resulting
   record and report the local result and the publication boundary.

On resume, inspect the record and actual history before editing. Reassess a
changed definition and re-review stale work; do not repeat a completed repair
or publish it merely because the owner said continue. Preserve earlier reviews
as history. Maintenance completion is a framework check, not a feature-gate
status, and must never be reported as `vh-adlc gate complete`.


## Consumer dependency batches

The shared maintenance operation keeps pure selected bot aggregation on the consumer's existing
combined-PR/check/approval/release flow. Authored dependency, source, build/config and CI repairs use
the bounded-maintenance checks and independent review above before publication. Mechanical manager
normalization for unchanged selected bot inputs remains aggregation; intentional new constraints,
manual edits and unexplained changes do not.

A selected consumer procedure can keep an authored task's Definition/evidence outside the dependency
squash on a dedicated local primary evidence ref. Use maintenance-record.md and maintenance-review.md
with both source_target and record_target. The post-aggregation task base, relevant verification inputs,
exact source/Definition comparison and renewed review after changes still apply. Record placement
never grants publication or removes review. Ordinary repairs keep their existing one-target contract.
The authority guide's five declared maintenance location roles permit only scoped ordinary creation
and non-forced cleanup; unrelated worktrees and evidence remain preserved.

Audit resumes from its private snapshot/report/journal and actual owned branch/record using
`audit.md`. Its two declared audit roles are separate from dependency/report-publication grants.
Selected live/remote audit effects need current exact permission or the adopted audit declaration
plus its retained gates. Reverify/full has no standing remote delivery permission.
