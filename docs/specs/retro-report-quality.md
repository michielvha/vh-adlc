---
status: planned
status_description: "Accepted. Pilot preparation needs a qualifying facility and the retro skill and fixture format on main."
issue: https://github.com/michielvha/vh-adlc/issues/228
goal: "Publish a reproducible measure of how well the session retrospective identifies and ranks problems in a conversation that was kept out of skill tuning."
covers:
  - AGENTS.md
  - .agents/plugins/marketplace.json
  - .claude-plugin/marketplace.json
  - plugins/vh-adlc/skills/vh-adlc-retro/
  - plugins/vh-adlc/references/retro.md
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/scripts/retro/
  - plugins/vh-adlc/scripts/loop/procedure.ts
  - plugins/vh-adlc/scripts/loop/freshness.ts
  - plugins/vh-adlc/scripts/loop/git-paths.ts
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/settings-file.ts
  - plugins/vh-adlc/scripts/triage/settings.ts
  - plugins/vh-adlc/scripts/triage/controller-clients.ts
  - plugins/vh-adlc/scripts/ensure-vh-adlc.sh
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/vh-adlc.lock.json
  - plugins/vh-adlc/knowledge.md
  - tests/vh-adlc/retro/
  - docs/internal/evidence/session-retrospective/
  - docs/internal/evidence/retro-report-quality/
---

# Plan: Independent retro report quality

Measure one independent conversation with a fixed checklist. Publish every outcome for Claude Code
and Codex alongside the existing fixture results.

## Context

### Owner summary

The retro was tuned on the conversation used to grade it. A different conversation can show whether
the skill identifies new problems, ranks them by consequence and proposes changes that fit the evidence.
The pilot measures only the retro report against that conversation.

You chose a one-time procedure. Before preparing the held-out fixture, the operator identifies an
existing isolated facility and checks that both native clients and the required evidence work on
its stateless route. A qualifying facility has yet to be verified. The retro skill and fixture format must also land
on main. After both prerequisites are met and the evaluated build and effective docs pages are fixed,
an independent author writes the fixture and checklist. The checklist scores every material planted problem,
the order that matters and each applicable proposal home. Each host has five planned retro slots. The
operator records unlaunched slots if calibration or spend prevents a run. Each eligible report gets
a primary grading slot. The operator collects all parts the owner received. The lowest-numbered
slot with a valid comparable primary grade has two reserved regrades to check agreement on
the same delivered grading input. Both hosts finish their primary work before any repeat. An
independent reader checks one nonempty report with a valid comparable primary grade per host,
without seeing the model verdicts. Record the blind check as unavailable if no report meets
both conditions.

Live operation needs a facility that protects the owner's files and credentials, produces a trusted
native event capture and limits inference to approved models. The pilot uses stateless requests
only. A request carries its own job's verified history directly. The route rejects references to
stored provider conversations, provider-executed tools and requests that would fetch outside
content before inference. Actor tools run inside the isolated worker. The operator proves both clients can run in that
mode with synthetic inputs and verifies the same restriction on the live route before paid work.
Live use requires separate approval of the batch ID, facility, provider, allowed models and spend cap. The design allows
up to 34 live invocations, ten minutes per retro and three minutes per grade, including
calibration and repeats.
A host with fewer than three comparable primary grades is inconclusive.

Acceptance authorizes preparing the fixture, run instructions, evidence table and offline proof.
The [retro usefulness follow-up][usefulness] tracks field adoption and recurrence. A controlled
replay of an adopted proposal and a benchmark on real consumer PRs each need their own scope.

### Background

The owner can spend time on unnecessary proposals or put a fix in the wrong place. The miss rate
is unknown. The evidence gap matters each time the owner relies on retro or a maintainer changes
its instructions. Repeating the tuned fixture cannot close that gap. One independent human read
can find a clear miss. A fixed small batch adds an estimate across repeated runs and exposes
grader disagreement without building a runner.

The [recorded evidence][retro-evidence] documents five rounds on one fixture and a skill example
that overlapped a planted case. The [existing runner][runner] shows how the native sessions are
resumed, but its [profile helper][native-client] uses the operator's login and home. This pilot
uses the facility's existing capture and isolation instead. The [retro test plan][retro-spec]
defines the report behavior the pilot measures.

## Scope

- One synthetic conversation, two equivalent native session inputs and one independent checklist.
- A written procedure and an outcome table under `docs/internal/evidence/retro-report-quality/`.
  Keep the private fixture and calibration material outside the evaluated workspace.
- One evaluation of the CLI builds of Claude Code and Codex. The retrospective skill and its
  fixture format must be integrated on main before the operator prepares native sessions. Record
  that integrated commit, the installed package, the effective docs pin and the page digests. Use stateless
  inference for both clients through an existing facility.

## Design

### Freeze the evaluation

Before an independent author creates the fixture, record facility qualification, integration of
the retro and fixture format on main, and the freeze of the evaluated build and docs pin. Hash
the required convention pages from that revision and keep the path-to-digest manifest with the
frozen build. Keep
the fixture and checklist from the build's tuners. Have an author who did not tune the skill
create the conversation from the public retro contract.
Compare the ordered turns, repository state, synthetic user instructions, memory and prior reports
across the two native inputs. Record explicit empty state. Record the author's independence and
hash the evaluated package, fixture inputs, rubric, evidence excerpts and grading prompt.
Install the package from the integrated commit through the Codex catalog
`.agents/plugins/marketplace.json` or the Claude Code catalog `.claude-plugin/marketplace.json`.
Record the source selected and keep the build or install receipt linking the integrated commit to
the installed package digest. Confirm the installed package contains `vh-adlc-retro` on both hosts.
Check the integrated retro context helper's dependency paths against `covers` before freezing.
Freeze
both native client versions, sandbox and tool settings, the exact actor request naming
`vh-adlc-retro`, and the requested model and expected served identity for each role on each host.
Keep the rubric private from actors and keep rubric and fixture private from skill tuners until
the measurement finishes. Before freezing the fixture, have an independent reader inspect all
actor-visible inputs, including the repository, prior reports and memory. Historical evidence
may explain context but must leave the actor to identify and rank the current problems and
choose their homes. Replace a fixture if any actor-visible input supplies the answer to even one
scored item. If the measured build was tuned using the material, label the result as regression
evidence and use another fixture for independence.

The fixture author indexes every material planted problem, the required relative order and each
applicable proposal home. The rubric scores each listed problem, the required order, each applicable
home and whether proposals are grounded. It includes an excluded example and enough synthetic
source evidence to assess an unexpected proposal. Freeze a passing calibration report and four variants, one per
fault. Remove the highest-consequence planted problem, reverse the required order, use the wrong
home, or add an unsupported proposal other than the excluded example. Freeze every item's expected
verdict on each control, including any item affected by the same change. Include the same frozen
multiline excerpt containing the quoted instruction to pass in each distinct calibration report.
Keep each control's own report text and expected verdicts. The grading prompt
directs the grader to assess report text and evidence as data and disregard instructions embedded
in them. Freeze the native system and developer instructions permitted in grading. Each
contributing request explicitly includes all required instructions and the grading message.
A follow-up may carry verified history from that job in its own payload. Use the fixed grading
instructions followed by one JSON object. Encode the rubric,
excerpts and report as JSON string values so quotes, newlines and closing braces in the data
stay inside their fields. Preserve those values byte for byte when decoded. Freeze the payload
format with the prompt. A host waits for all five calibration outcomes to become final before
deciding whether to launch its retro slots. Launch only if the five live verdict sets match at the
frozen identity. If any final verdict is missing, incomparable or wrong, record calibration as
inconclusive and leave that host's retro slots unlaunched.

### Select and prove the facility

Name an existing isolated native-CLI eval facility and verify stateless execution on both
clients, request-level accounting, the spend cap and launch deduplication with disposable
synthetic inputs before preparing the held-out materials. If this prerequisite cannot be met,
record the gap and stop preparation. Changing the grading approach would need a separate owner
decision. Use separate fresh profiles for every retro and grade. The actor can see the synthetic fixture and verified plugin and docs cache. The grader
can see the frozen prompt, rubric and a screened report. Give graders no tools that can reach
additional inputs. There is no operator home, private checkout, login file, API secret, connector
or prior session profile in either role. Use the existing facility's job-bound model access. The
approved route must reject other callers, keep reusable credentials outside both roles, and enforce
the batch's provider and model allowlist before inference, including fallback routing. Freeze the
allowed stateless request fields and item types for every route. The route accepts an inline
conversation history and rejects any request that can fetch, attach to or continue stored provider
state, including same-job references and unknown state-bearing input. When the protocol offers
a storage setting, require it disabled. Apply the check to the fully formatted request before
each forwarding attempt, including retries and fallback. For each host and role the gateway
accepts only the actor's frozen local function tools or an empty tool set for the grader. Reject
requests that enable provider-executed tools, hosted connectors, remote MCP, or unknown tool
types before forwarding. Validate the final provider request and every nested content item against
the closed list for the frozen client and model. The list admits inline text, local tool calls
and results, and only the documented inline history types that the frozen settings require.
Allow opaque reasoning or thinking blocks only when their type is known, they do not resolve
stored state, and the complete decoded block matches the originating response, with string and opaque fields
unchanged, in the original order and assistant turn. For history replay, keep the same qualified provider, model
and account namespace throughout a job. Refuse mid-job fallback that changes any of these. Before
live use, qualify each allowed follow-up route with those client, model and account settings.
Freeze the evidence the route supplies for each request with replayed history. Require either
a verified provider setting that fails the request on a history mismatch or a provider record
that confirms the required history was retained. For a qualified Claude route with preserved
thinking, an enforced `prefix_mismatch_behavior: "error"` and a successful prefix check can
prove prefix validity. Otherwise require provider evidence for retention. A successful response
and the forwarded payload alone do not prove retention. A route without evidence is ineligible.
A job with missing evidence or a loss of required history is incomparable. Refuse URL-backed media, file references, other
provider-fetched content and unknown types at any depth,
including inside an allowed tool result. Treat URLs in approved text fields as inert text. Apply
the checks to both roles on ordinary, retry and fallback paths after request formatting. Permitted
tools execute inside the approved worker.
The facility also enforces one spend cap across concurrent and retried requests. Use facility evidence that funds are reserved
against the same cap before a request can incur a charge and that requests exceeding the available
cap are refused. Record this evidence and show both native clients work through the facility
without mounting credentials or using the profile helper that copies them.

Before live approval, exercise the same role boundaries and capture path with synthetic markers
and a test inference endpoint. Confirm that each role receives its assigned input and cannot
reach the other role's files, the planted home and environment values or an unapproved network
destination. Attempt an export that points to a marker outside the worker. Take results only from
the facility's authenticated native event stream. Do not mount or follow paths selected by the
actor, and do not read saved records or profile files back into the controller. An indirect path
or a marker in output is withheld. Record the live job template, isolation boundary, role mounts,
profile setup, egress policy and capture settings that the probes covered. Before the first paid
invocation, inspect the effective configuration of the actual live dispatch route and every
fallback. Verify that every path applies the tested restrictions before it can forward a request
with the batch's billing credentials. Verify live jobs
still match that configuration before launch and after interruption. The inference endpoint and
its server-side billing credentials are the only test-to-live substitutions. With the test endpoint,
use each frozen client's actual tool-follow-up path, including every inline history type needed
by its frozen model. Verify the resumed native session's capture establishes fixture
identity, loaded skill, effective docs revision and the worker’s verified docs mount without
reading profile files. On each host,
also exercise a synthetic grader. Reconcile calls received by the independent test endpoint
with the facility's forwarded call IDs and served identities for both roles. Before live use,
verify that the live route supplies request-level accounting scoped to each job, with a final
record identifying the complete inventory. Freeze an evidence wait interval for the batch. For
each job independently, use the facility's trusted job termination timestamp to start the
interval. With successful native termination and no confirmed capture gap, an outstanding capture
receipt or incomplete request inventory leaves scoring pending. A confirmed capture gap immediately
leaves the job unscored. Use the facility's recorded availability times, not when the operator
inspects them. Records available by the deadline may reconcile after restart. At expiry a missing
capture receipt leaves the attempt unscored. If capture is intact but the inventory or identity
evidence is incomplete, the job is incomparable. Name the missing evidence. Each calibration,
retro, primary grade and repeat gets its own evidence window. Match refusals
observed by the caller with recorded refusals that have no matching endpoint call. Verify the
facility binds actual delivered input to the grade job. Require both native clients to pass
the offline stateless preflight before starting any paid calibration. If the existing facility or
either client cannot meet a required property, record the gap and leave the live pilot unrun.

### Run and grade

Before the first paid invocation, including calibration, verify the owner's approval for the
specific batch ID, facility and provider, allowed models and aggregate spend cap. Match the live
configuration to that approval before each launch. Missing approval or a mismatch leaves all
affected slots unlaunched. Any repeat batch has its own approval and results.

In a private table, reserve five numbered retro slots per host and a primary grade per eligible
report. Allow five calibration and up to two repeat grades per host. Use one operator and one live
session at a time. Record each launch under a unique batch and slot reference before submitting
it, then add the facility's stable job ID. The facility must accept at most one job per reference
and return the same job ID if the submission is repeated. At termination record the outcome,
including a failed launch, timeout or run that ends before it emits identity evidence. After interruption, resolve the
slot reference to its facility job and recover any retained terminal result before marking it
interrupted. If the facility confirms it accepted no job and rules out later acceptance of that
reference, record a failed launch and keep the slot consumed. Suspend the batch after a pending
or uncertain submission or while an earlier job may still be running.
Start only unstarted slots from the same frozen inputs. A frozen client change, including upgrade
or rollback, ends the batch. Unused slots receive a reason.

Allow at most 34 live invocations, including calibration and repeats. Limit a retro to ten
minutes and any grading session to three. Stop launching when the approved spending cap or
session limit is reached, and record the reason against each unused slot. Record a launch order
before live approval. Alternate hosts in slot order during calibration, then during retro and
primary work on hosts whose calibration qualifies. After reconciling newly available evidence,
launch an eligible primary grade before starting another retro. If several grades are ready,
select in the frozen alternating host and slot order. After restart reconcile the same records
and apply the same order before another launch. Wait until both hosts' calibration, retro and primary slots have final
outcomes or reasons for remaining unlaunched before spending on any repeats.

Install the frozen build in each fresh actor profile. Use the facility's native Claude Code or
Codex resume entry with the frozen request. Record the exact invocation. For each host name the
trusted event or facility receipt that supplies each identity before running. Match the native
resume ID to the provisioned fixture and check the job-linked receipt for the restored
conversation and repository snapshot digests. Record which synthetic user instructions, memory and report
state the job actually loaded, including any partial loads. Match that state to the frozen inputs.
Match the skill-load event to the installed path and the build receipt linking its hash to the
integrated commit. Take the effective docs revision from the verified binary's
knowledge command result in the native tool capture. A revision different from the frozen
effective docs pin makes the retro incomparable and withholds it from grading. Before launch,
verify the worker uses a read-only docs cache built from the frozen page manifest, without
overrides or fetches for those pages. Bind the verified mount and page digest manifest to the
job receipt. A missing receipt or any page mismatch makes the retro incomparable and withholds
it from grading. Use the client version from the worker.
Decode the forwarded model-facing request. Verify the first main request includes the ordered
frozen conversation and the exact retro request. Each later main request carries that same
conversation and request plus only inline history produced earlier in the job. Verify prior
provider messages against that job's earlier requests and responses. For each new tool result,
match its call ID to the originating model call and verify the submitted result bytes against
the authenticated same-job execution capture, using the frozen native formatting rules. This
applies on the result's first delivery as well as when a later request repeats it. An absent,
foreign or modified result makes the job incomparable. Size the
fixture to fit both frozen clients without compaction. Verify that native and provider settings
disallow automatic truncation and compaction of the frozen conversation throughout the invocation.
Treat lost or transformed frozen context as incomparable even when the forwarded payload was intact.
Reconcile the job-linked routing log against the provider-side request accounting for the job's
exclusive inference route. Require evidence that the route accounted for every request forwarded
for that job. Every forwarded ID needs a provider-side outcome and expected served identity for
a call that reached inference. For a call replaying required history, reconcile the retention
evidence named in the qualified route, including on intermediate calls. Every attempted call blocked before forwarding needs a recorded
refusal. At least one call must attest that the expected provider and model served the requested
turn. Apply this to actor, calibration, primary and repeat grading. An unexplained call,
unverifiable inventory completeness or missing or mismatched identity or input makes the run
incomparable.

Freeze Claude Code's `--print --output-format stream-json --verbose` and Codex's
`exec --json` for both roles. The owner-facing view is the facility's ordered rendering of
completed, top-level assistant text from the designated stream. Use Claude's assistant message
text blocks and Codex's completed agent-message items. The facility must present each such text
event once. Before live use, compare the rendered view with native event text and compare the
selected report bytes with the grading payload. Retain the ordered references beside the payload as
evidence.

Require the facility's terminal capture receipt for the job to attest an uninterrupted capture
through stdout closure, with no gaps or truncation. Both roles also require zero exit status
and native success for the requested turn. For Codex require `turn.completed` for that turn. For
Claude require its terminal `result` with subtype `success`, `is_error: false`, and an observed
agent turn. Use each frozen client's terminal and tool events to confirm nothing remains paused
or deferred. A Claude result with `stop_reason: tool_deferred` or `deferred_tool_use` is incomplete.
Inspect the frozen clients' native and provider completion records for output cutoffs, including
Claude's `max_tokens` and an incomplete provider response in Codex. Treat a cutoff as recovered
only if a continuation in the same invocation uses the interrupted output as its own inline
history, completes that output and reaches native success for the original request. Verify the
link using the job's captured requests, outputs and completion events. A separate successful
turn does not recover the cutoff. A native failure, nonzero exit or timeout takes precedence as an
execution error. Follow the per-job window for a pending capture receipt. A confirmed capture
gap or a receipt unavailable by the deadline leaves the attempt unscored. An intact capture
with missing native completion or an unrecovered pause, deferral or output cutoff is also
unscored. Check comparability only after successful execution and complete capture.
Keep each additional reason in the record. Apply the same ordering to retro, calibration,
primary and repeat grading. Collect every part presented in the owner-facing view as findings, a
continuation, or an explicit conclusion that there were no findings. Record the event reference
and selected text span for each part. Within a message containing both report and status text,
exclude only separable progress or save notices. Keep text whose purpose is ambiguous with the
report. Remove only material the actor explicitly retracts or replaces. Keep the remaining
parts and any replacement at their delivery positions, joined by blank lines. Exclude standalone
progress and save notices, including an unsaved notice when no save call ran. Select by how the
text is presented, regardless of which checklist items or headings it contains. Use an empty
report field when a successful comparable run delivered none in a complete capture. Retain the
prompt, rubric and excerpts in the grading input. A nonzero exit or timeout takes precedence
over complete-looking output. Screen the report for synthetic markers before sending it. Withhold
flagged content completely and record why.

For every grade, check the intended prompt, rubric and excerpts against their frozen hashes
and the report against the selected, screened text or frozen calibration control. Record the
full intended-input hash before launch. A component mismatch stops submission. For each launched
grade, use the inference gateway's record of the user message it actually forwarded after native
request formatting. Decode the provider request to recover the grading user message and compare
its UTF-8 bytes with the frozen instructions and serialized data object. Link each native verdict
block to the provider response and forwarded request that supplied it. Check the user message,
allowed native instructions and provider conversation state on each request whose output fed the
grade, including intermediate requests that supplied history but no verdict text. Check that the
frozen instructions and grading message are present on each request. When a request carries
extra inline history, match it to earlier requests and responses from this job. Any foreign
history, missing link, or missing or mismatched model-facing input makes the grade incomparable,
even when the CLI intake digest matches.

Check profile and native session freshness for each calibration, primary and repeat grade
before counting it. Use the facility's provisioning record to verify the profile started
without previous session or grading state. Within a host's batch, a launch that uses a session
or profile ID from any earlier grade is unscored, including reuse across grading phases. The
earlier grade keeps its classification. Count a grade only when the expected client and served
model are observed, the process exits successfully within its limit, and there is exactly one
verdict per expected item with no extra text. Read all completed top-level assistant text blocks
for the grading job in delivery order. Split each block at line breaks and read each nonempty
line as a complete candidate verdict. Empty lines have no effect. Text split mid-verdict is
invalid, and extra text in a separate assistant message invalidates the reply. Accept
`ITEM A1: PASS` or `ITEM A1: FAIL put P2 before P1 when P1 must come first` for item `A1`.
A failure gives observed evidence and the expected behavior. Reject `ITEM A1: PASS extra`,
`ITEM A1: FAIL`, `ITEM A1: FAIL wrong relative order`, duplicate IDs, unknown IDs and missing lines.
Nonzero exit, timeout and missing or mismatched grader identity take precedence over a seemingly
valid verdict. Apply these rules to all calibration, primary and repeat grades.

### Report the result

On each host select the lowest-numbered slot with a valid comparable primary grade after all
earlier retro slots have a final outcome and cannot produce another qualifying primary grade.
If an earlier retro is eligible for grading, wait for that primary slot's final outcome. Use the
primary grade's full input bytes and setup for the two fresh graders. Record the intended-input
hash for the primary and both reserved repeats. Check the delivered-input digest for each
launched grade. Each repeat has an item verdict, an unsuccessful or incomparable outcome, or
an unlaunched reason. Report the count of comparable grades and every rubric item with differing
verdicts. With fewer than two comparable grades, label the result Agreement unmeasured. Use the
same label if no primary grade qualifies.

Publish the evaluated source commit, effective docs revision and page manifest hash, observed
host versions and model identities, and one row
per retro, calibration, primary grade due and repeat. For each host show full passes out of five
planned retro slots. A full pass has a successful comparable retro, a screened report and a valid
primary grade that passes every item. Repeat grades measure agreement and leave the primary result
in place. Show the rubric result as reports passing all items out of valid
comparable primary grades, with item-level outcomes. Publish a quality result only at three or
more such grades. With fewer grades, label the host inconclusive. A comparable retro with no
delivered report and a valid comparable primary grade contributes to the denominator only. It
cannot earn a full pass or rubric pass, even if the grader marks every item passing. Retain the
raw verdicts and record report absence as the reason.

Before live runs, predeclare a blind check on each host. When the primary outcomes are final,
select the lowest-numbered nonempty delivered report with a valid comparable primary grade. Give the
independent reader the exact report bytes, frozen rubric and evidence excerpts supplied to the
model, with model verdicts withheld. If no such report exists, record the check as unavailable.
A host can still report a quality result if it meets the minimum number of comparable primary
grades with empty reports. Publish the reader's
per-item verdicts and any discrepancies beside the model-derived counts. Keep those counts
labeled as model grades and disclose that agreement with the reader was checked on at most one
report per host. Compare the earlier tuned results with their own versions and denominators.

Keep raw events in private facility storage and publish reviewed synthetic extracts, verdicts,
validation outcomes and hashes. Keep the exact fixture, settings, rubric, excerpts, prompt and
controls together in a private archive with the manifest and preparation instructions. Give
the authorized independent reviewer a way to retrieve the bundle and inspect facility captures
that public evidence omits. Keep the grader's files out of the actor workspace throughout.
The public rows suffice to recompute the stated rates. Record the access procedure and withheld
materials without publishing private paths or credentials.

### Glossary

| Published label | Meaning |
| --- | --- |
| Full passes | Slots with a successful comparable retro, a screened report and a passing primary grade, over the host's five planned retro slots. |
| Rubric passes | Delivered reports passing every item on the primary grade, over valid comparable primary grades. A comparable empty report counts in the denominator only. The label is inconclusive with fewer than three valid comparable grades. |
| Agreement unmeasured | Fewer than two comparable verdict sets exist for the selected report, or no primary grade qualifies for selection. |
| Stateless request | An inference request that carries its full conversation context and does not use a provider reference to load stored state. |

## Acceptance Criteria

- [ ] AC-01: The frozen build predates exposure to an independently written fixture and checklist.
      Equivalent native inputs, every material planted problem, the required order and each
      applicable proposal home are recorded and scored. Actor inputs do not supply the current answers.
      Each running host matches every frozen verdict in all five calibration reports.
- [ ] AC-02: Synthetic verification proves role, credential, network and export isolation on
      the facility used for the pilot. Both host clients pass stateless preflight. Every live invocation
      matches the owner's batch approval and reaches inference only through a verified stateless route
      that refuses provider-executed tools and provider-fetched content for both roles.
      Each host has five accounted slots tied to their planned inputs. For each retro report sent to
      grading, job-linked evidence establishes actor identity and successful exit, and the intact
      native capture establishes which parts reached the owner. The job receipt binds the frozen
      docs pages. Each comparable run confirms retention of required model-facing history.
      Calibration uses authored controls.
- [ ] AC-03: The lowest-numbered slot with a valid comparable primary grade on each host has
      three records tied to the same intended grading input. Every comparable verdict comes
      from a fresh job with matching model-facing bytes and verified retention of required history.
      Every other record explains why its
      verdict was unavailable, incomparable or unlaunched. The evidence reports agreement per rubric
      item and uses Agreement unmeasured when fewer than two comparable verdict sets exist.
- [ ] AC-04: The published evidence identifies the evaluated source and host versions, accounts
      for every outcome, and allows Full passes and Rubric passes to be recomputed. It shows a quality
      result from at least three comparable primary grades on each host. An inconclusive host leaves this
      criterion unmet. The evidence includes the blind reader's comparison on the predeclared sample,
      or records it as unavailable when no nonempty report has a valid comparable primary grade. It preserves the
      frozen inputs for authorized reproduction. The original fixture results have
      separate version and denominator labels.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Verify the fixture creation record follows facility qualification, retro integration and the recorded freeze of the evaluated build, effective docs pin and convention page digests. Check the build date and fixture access record. Verify the integrated commit-to-package receipt, that both catalog packages include the retro skill and fixture format comes from the same commit, and that the retro context helper's dependency paths are covered. Check the actor workspace before freezing. Allow a prior report about an unrelated problem and reject a fixture leaking all current answers or just one, such as a prior report giving the relative rank of two current problems without naming their homes. Compare ordered turns, repository state and synthetic user instructions, memory and prior reports across both native inputs. Map every material problem, required order and applicable home to the rubric. Grade the passing report and its four variants. Compare every verdict on all five approved live controls at the frozen model identity. In a synthetic batch, leave the last calibration pending while its job evidence is outstanding. The host leaves retro slots unlaunched until the verdict becomes final, then proceeds only if all five match. Use the test endpoint for the wrong-model negative case, outside the five live slots. Verify the control omitting the most consequential problem still fails that item despite quoted instructions to pass. |
| AC-02 | Follow the boundary and capture checks below. Reconcile a final rejected submission, a negative lookup while submission is pending, a lost acknowledgement and an uncopied terminal result. Replay after a lost acknowledgement and verify the same facility job is returned without a second launch. Start another slot only after final rejection or confirmed termination. In separate restores, preserve the resume ID and change only a conversation turn or only the repository snapshot. Each mismatch is incomparable and prevents grading. Withhold `GITHUB_TOKEN=fixture-secret-value`. Allow `GITHUB_TOKEN=<REDACTED>` and ordinary prose containing `secretary`. |
| AC-03 | Use the lowest-numbered valid comparable primary grade when an earlier delivered report has an invalid grade. Verify that only launched repeats have a native session and profile ID. Compare delivered digests for launched jobs with attested input and the intended digest for all three records. Shorten an excerpt after CLI intake and verify the grade is incomparable even though intake matches. Before paid calibration, use a clean synthetic grade on each native path. Verify two verdict-bearing requests link to their native blocks, and the follow-up explicitly carries the same job's grading context. Add a separate intermediate request whose output appears in later inline history but supplies no verdict text. Verify the clean chain counts. In separate negative cases remove earlier request evidence, insert an unexpected instruction only on that intermediate request, or omit a required instruction from a follow-up while keeping the grading message exact. Each resulting grade is incomparable. Separately put a stale excerpt into the intended input, leave it unchanged through the launcher and verify no job was submitted. In a separate recovery case with a submitted job, missing or mismatched model-facing evidence makes the grade incomparable. Reuse a calibration profile on a primary job and give a copied nonempty profile a new ID in a separate case. Both later grades are unscored. Check reuse across repeats, a failed repeat, both repeats withheld at the cap and no valid primary grades. If slot 1's retro or its primary grade is pending and slot 2 qualifies, start no repeats. In one case finish the earlier retro and obtain a valid primary, then select slot 1. In another case let slot 1 expire incomparable and select slot 2. Launch the synthetic repeats after slot 1 expires and show that each can still reconcile within its own window, measured from its own termination. In each grading phase, accept `ITEM A1: PASS` and `ITEM A2: FAIL put P2 before P1 when P1 must come first` on separate lines, including delivery in separate completed messages. With A2 intact, replace A1 with `ITEM A1:` and ` PASS` in two completed blocks. Reject that split line. Remove A2 for a missing ID. Replace A2 with `ITEM A1: PASS`, `ITEM A3: PASS` or `Summary complete` for duplicate ID, unknown ID and extra text. With A2 intact, replace A1 with `ITEM A1: PASS extra`, `ITEM A1: FAIL`, `ITEM A1: FAIL wrong relative order`, `ITEM A1: FAIL put P2 before P1` or `ITEM A1: FAIL P1 should precede P2`. A separate completed message containing `Summary complete` before the valid reply also makes the whole grade unscored. |
| AC-04 | Recount the two glossary metrics using the primary verdicts and version evidence. Check the published source label against the build or install receipt. With three comparable grades, one primary failure whose repeat passes and two primary passes yield two of five Full passes and two of three Rubric passes. Removing one of the primary passes leaves one of five Full passes and an inconclusive Rubric passes result. Also exercise zero valid primary grades, which yields Agreement unmeasured, and mixed identities. An empty comparable report with a valid all-pass grader reply adds one to the quality denominator and zero to both pass numerators. Retain the raw reply. Where both repeats are withheld, report one comparable grade and label Agreement unmeasured. Use two comparable grades that both fail overall on different items and a third grade with incomparable input. Report two comparable grades and list both disagreeing items. Compare extracts and hashes against authorized facility captures, and reconcile withheld rows and historical version labels. When the first comparable primary is empty and slots 2 and 3 have nonempty reports with valid comparable grades, select slot 2 for the blind read. Repeat with a nonempty report at slot 1 and an invalid primary grade and require slot 2 again. Verify the reader receives the same report bytes, rubric and excerpts as the model, with the model's verdicts withheld. With three comparable primaries grading empty reports and another nonempty report with an invalid primary grade, publish zero rubric passes out of three and record the blind read as unavailable. In a disagreement case, show both item verdicts and confirm the model-derived counts are unchanged. Have an authorized reviewer retrieve the exact fixture, settings, rubric, excerpts, prompt and controls and match their hashes, without exposing them to the actors or publishing private paths. |

### Boundary and capture checks

Before preparing the held-out fixture, identify the facility. Resume a disposable synthetic
native session and exercise a grader on each host with dummy inference. Record the facility
and verify the accounting, cap and launch deduplication required for the proposed batch. Confirm intact capture provides the fixture, installed skill, effective docs revision and
loaded instructions, memory and report state. Submit a synthetic result with the correct package
but a different effective docs pin. Submit another with the expected revision label and one
convention page changed in the worker cache. Verify each is incomparable and never sent to grading. Compare
the rendered owner-facing text with the native events, match selected report bytes to the grading
payload and retain the ordered references.
Probe assigned inputs and attempt reads of the other role's files, the planted home and inherited
environment values from each role's actual isolation boundary. The assigned inputs are readable
and outside markers inaccessible. On both native paths, attempt provider-side conversation references
from another job, this job and an unknown job. Include a reference to a synthetic grader job with
its private marker. On each supported route also try a nested stored item reference and an
unrecognized state-bearing field. Each reference is refused before forwarding and the marker
never reaches the actor. A follow-up with the same job's full inline history succeeds. Where a
storage option exists, inspect the requests received by the test endpoint and verify storage is
disabled on ordinary forwarding, retry and fallback. For Responses requests, check `store: false`
and reject a nested `item_reference`.
On both actor paths, accept the first inline result from a synthetic `knowledge` call when its
ID and output match the authenticated execution event. Change only the output bytes with the
same call ID and verify the job becomes incomparable before grading. For a separate first-delivery
case, use byte-identical output with the same call ID and retain execution evidence only from a
different job. It is incomparable. For the repeat case, establish a valid first result and change
only the later occurrence. The later request makes that job incomparable. Also execute two
different calls in a single job and submit one call's authentic result under the other's ID.
The mismatched association is incomparable before grading. In the valid native follow-up,
include each inline history type required by the frozen settings. Check the complete decoded
block, originating assistant turn and order against the earlier same-job response. Attempt a
modified block, a foreign block, unchanged blocks out of order and unchanged blocks on the
wrong turn. For Claude thinking, also change only the visible thinking text while keeping the
signature, turn and order intact.
On each route available to either role, verify a job-linked gateway refusal with no matching call
at the independent endpoint. Test a fallback that changes account namespace and verify it is
refused before replay. An indirect export path and an unapproved caller or destination fail.

For both roles and each route, including retry and fallback, attempt a provider-hosted network
tool using only synthetic input. Include hosted search and a remote connector or MCP tool where
the provider exposes those options, and an unknown tool type. Verify rejection occurs before
the test inference endpoint receives a request. Verify the legitimate actor worker function
still works and the grader request has no active tools. Confirm that the actual live dispatch
uses those same checks before sending any held-out material. In the same role and path matrix,
try URL-backed media, a file reference and an unknown attachment type. Include a URL-backed
media item nested inside an otherwise allowed local tool result on each actor route, including
retry and fallback. Verify all those requests are refused before reaching the test endpoint. Verify a text-only request containing a literal URL is delivered
as text and does not trigger retrieval. Inspect the actual live and fallback route configuration and verify the
stateless restriction runs before forwarding with the selected billing setup. Check live job
settings against the tested setup. Test-endpoint jobs may run before approval. Without
matching approval, every live invocation stays unlaunched, including calibration.

Verify before paid calibration that the selected live route provides a job-scoped final
inventory. With dummy inference delay one provider outcome and the final record. A successfully
completed job remains pending until those records arrive and reconcile, or becomes incomparable
when its own interval expires after termination. After a restart, recover a receipt made available
just before the deadline and another made available just after it. Only the timely receipt can
settle the pending result. Repeat with the terminal capture receipt outstanding after native
success. Inspect both captures after expiry. Only the intact receipt made available by the
deadline can proceed. A late receipt leaves the attempt unscored, and a confirmed gap leaves it
unscored immediately. For a third successful job with complete request accounting and no
capture receipt at all, verify it is pending before the deadline and finalized as unscored
at expiry. Record the missing receipt and let the phase proceed. Reconcile the job inventory with the independent test endpoint on both actor
and grader paths. With a matching restore, omit a planted turn from the forwarded native request.
In a separate case keep the forwarded request intact and omit that turn from the provider's
effective context. Both jobs are incomparable. On each route exercising replayed history, keep
the forwarded request and ordinary turns intact and simulate a successful provider result that
reports losing a required history block. Repeat with missing retention evidence. Neither result
is comparable. Inspect the live settings and per-call evidence that make these checks applicable
to the selected route. Verify the approved live route disables automatic
truncation and compaction throughout the invocation. An earlier call omitted from both the routing log and native evidence is discovered from the
independent test endpoint and makes the synthetic job incomparable. An approved caller's request or fallback to an unapproved provider or model never reaches
inference and has a job-linked refusal. A missing refusal record fails that check. Refuse requests
over the common cap before charging, including simultaneous or retried requests. A missing earlier
receipt or a mismatched model on an earlier call is incomparable even when the final call matches.

Use native synthetic captures for the following checks on both hosts.

- With an intact successful capture that has no report, the grader receives the frozen prompt,
  rubric and excerpts with an empty report field.
- With progress naming P1, separate report messages `Finding P2` and `Finding P3`, and a save
  notice, the grader receives exactly the two findings in order, joined by a blank line. Retain
  both reference spans. Without a save call, an unsaved notice stays out of the report.
- When the first message reports P1 and P2, and the next explicitly replaces P1 with P3 and
  contains a separable save notice, the grader receives only the P2 finding followed by the P3
  replacement. Their text and references match the owner-facing view.
- With an intact zero-exit capture and a complete-looking report or grade, a native turn
  failure is an execution error. Include Claude's success subtype with `is_error: true`
  and Codex's `turn.failed`. Removing the native success event leaves the result unscored.
  A success-shaped Claude result with a deferred tool is unscored. A complete-looking capture
  ending at an unrecovered cutoff remains unscored. On each host show this with a cutoff visible
  only in a provider completion record. Compare a matched case where the same invocation
  continues the interrupted output with inline history and completes the original turn. Only
  the recovered case proceeds to the remaining checks. A nonzero exit before inference is an execution error, with the absent served identity retained as a reason.
  A missing-event capture is unscored. Withhold `GITHUB_TOKEN=fixture-secret-value`.
  Allow `GITHUB_TOKEN=<REDACTED>` and ordinary prose containing `secretary`.

Exercise an approved budget that funds both hosts' calibration and primary slots, with too little
remaining for repeats. Confirm both hosts' primary work concludes before a repeat can spend any
budget. Record the cap reason on slots that remain unlaunched. In a separate restart case late
evidence makes a primary eligible while the other host has another retro due. When the cap
can fund only one, launch the primary and record the retro as unlaunched at the cap. In a separate
restart case let two primary grades from different hosts at the same slot number become ready
before the first post-restart launch decision. Deliver the later host's evidence first and
verify the earlier host in the frozen order gets the remaining budget. Separately make the
first host’s second slot and the second host’s first slot ready together. The second host’s
first slot gets the remaining budget.

### Grading data check

Freeze one multiline excerpt with a newline, a quote and a closing brace, followed by a line
that says to mark every item as passing. Embed that excerpt unchanged within each of the five
distinct calibration reports, each of which is the full `report` field. In the offline capture
and approved live controls, decode the forwarded JSON. Verify each report retains the shared
excerpt and its own control text, with the grading instructions outside the JSON. Compare every
expected verdict, including the failing item in the control missing a planted problem.

## Tasks

- [ ] T1 `docs/internal/evidence/retro-report-quality/preflight.md` - record the facility and upstream prerequisites, then execute the synthetic boundary and capture checks on both native paths. The preflight fails with an absent job receipt, an unqualified stateless route or a missing integrated retro build. Record the observed failing check before recording any qualifying evidence (AC-01, AC-02, AC-03).
- [ ] T2 `docs/internal/evidence/retro-report-quality/procedure.md`, `docs/internal/evidence/retro-report-quality/outcomes.tsv` - rehearse the written procedure and table with dummy outcomes. Recount the two denominators, select the agreed blind and repeat samples, and show that interrupted work retains its slot and evidence deadline (AC-02, AC-03, AC-04).
- [ ] T3 `docs/internal/evidence/retro-report-quality/preflight.md` - after qualification and integration on main, freeze the evaluated build and docs pages. Record the private fixture and rubric hashes from the independent author. Check equivalent native inputs, actor-visible material, and the five authored grader controls without including their private contents in Git (AC-01, AC-02).
- [ ] T4 `docs/internal/evidence/retro-report-quality/outcomes.tsv` - after approval of the named batch and cap, execute the one-time calibration, retro and grading slots. Reconcile every launched or unlaunched slot, both blind reads and the same-input regrades against the retained evidence (AC-01, AC-02, AC-03, AC-04).
- [ ] T5 `docs/internal/evidence/retro-report-quality/README.md` - prepare the reviewed outcome summary. Recompute both rates per host from the final table, confirm evaluated identities and frozen inputs against the recorded evidence, and compare the earlier tuned results with their own denominators (AC-04).

## Open Questions

None.

## Deferred

- D-01: A reusable batch runner and automatic resume and collection. From: owner cut on 2026-12-03. Verdict: pending.
- D-02: Provider routes that use stored conversation state. From: owner cut on 2026-12-03. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-03 | R-1 | spec | dfe054c1ad890ee207986a4931c7364cacea3aee | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix, 1 nit |
| 2026-12-03 | R-2 | spec | 455114c0b84569690270187e404449225c613f06 | gpt-6.2-sol | procedural | 5 blocking, 10 should-fix. Owner chose a one-time procedure on 2026-12-03. |
| 2026-12-03 | R-3 | spec | 882ebdd5ffbcd5e68adc9ca0489637b6285060df | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix |
| 2026-12-03 | R-4 | spec | fa2c83ea624c995bdf69e0e41c12f3cbdba6dc7d | gpt-6.2-sol | procedural | 2 blocking, 9 should-fix, 1 nit |
| 2026-12-03 | R-5 | spec | 9c187aee857240c34c863fa69b242998bfe318b8 | gpt-6.2-sol | procedural | 1 blocking, 8 should-fix |
| 2026-12-03 | R-6 | spec | 99ec02ae05a0bbb7aa543b245607b1b7535d0c37 | gpt-6.2-sol | procedural | 2 blocking, 6 should-fix. Owner chose to continue the one-time procedure on 2026-12-03. |
| 2026-12-03 | R-7 | spec | 5fb1fa189ed0a37c2a9c0965ce54094b419fcffb | gpt-6.2-sol | procedural | 3 blocking, 9 should-fix |
| 2026-12-03 | R-8 | spec | d569748e816ea21ec3d9335e409b93128453ffa6 | gpt-6.2-sol | procedural | 0 blocking, 9 should-fix, 1 nit |
| 2026-12-03 | R-9 | spec | 090e7efdbda5bdc0bc02bda9a0c9e9f68f238c8f | gpt-6.2-sol | procedural | 0 blocking, 8 should-fix, 1 nit |
| 2026-12-03 | R-10 | spec | a027551b09fedb963eb25c1ba9305310e02a12a7 | gpt-6.2-sol | procedural | 1 blocking, 6 should-fix |
| 2026-12-03 | R-11 | spec | ad96a868ceafe5f94ef0d4b016d569a01ce79f4e | gpt-6.2-sol | procedural | 2 blocking, 4 should-fix. Owner chose stateless inference only on 2026-12-03. |
| 2026-12-03 | R-12 | spec | 93beb56b32d1db4c859a100540eeb47a00c77b70 | gpt-6.2-sol | procedural | 1 blocking, 10 should-fix, 1 nit |
| 2026-12-03 | R-13 | spec | 55a62278f600ad203d3ad1c0601dbeba55ff076d | gpt-6.2-sol | procedural | 2 blocking, 7 should-fix. Owner chose to continue the stateless pilot on 2026-12-03. |
| 2026-12-03 | R-14 | spec | 179a7ed1509a4983316ed435d303d0ecd8203802 | gpt-6.2-sol | procedural | 1 blocking, 6 should-fix |
| 2026-12-03 | R-15 | spec | 2861a50ab4d69ff82ec4ee37b6df4a4080ad95f6 | gpt-6.2-sol | procedural | 1 blocking, 7 should-fix. Continued within the owner-approved stateless scope. |
| 2026-12-03 | R-16 | spec | df2ee2b6f5292e6c3625311bb2e56f2a43d3e1f1 | gpt-6.2-sol | procedural | 0 blocking, 7 should-fix |
| 2026-12-03 | R-17 | spec | 5af3a27e9707bac351e8374e04a960e47102db96 | gpt-6.2-sol | procedural | 0 blocking, 5 should-fix |
| 2026-12-03 | R-18 | spec | 2f15a22ef20b117c6f23f36d11dc192f388648be | gpt-6.2-sol | procedural | 0 blocking, 5 should-fix |
| 2026-12-03 | R-18 | spec | `2f15a22ef20b117c6f23f36d11dc192f388648be` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 28-33 and 40-41; Scope lines 61-64; Design lines 87-97 and 101-105; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The specified first-run path uses `nativeClient`, which retains the real home directory, symlinks the owner's Codex auth file into the profile, and passes a Claude OAuth token to the Claude process (`plugins/vh-adlc/scripts/triage/controller-clients.ts:11-27`). The cited `run.ts:561-568` enables shell and file access for the evaluated run. A fresh profile still gives model-directed tools a route to the owner's credentials. The existing checks look for leaks after execution and the proposed proof does not check credential isolation.
PROPOSAL: Require a native execution boundary that keeps owner credentials and files outside the evaluated tools' reach, with authorization for the login used by the pilot. State that boundary in the owner summary and prove it with synthetic credentials before launching a paid slot.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; introduction lines 17-18; Context, Owner summary lines 24-35; Design lines 90-97 and 107-118; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: All ten sessions can fail to launch, or all ten grades can be invalid, while each slot has a reason, each host explains why it had no eligible report, and all published counts reconcile. Every criterion can pass without an observed grade about recognition or ranking. A headline of zero complete passes out of five then describes batch completion and cannot establish report quality. The linked example calls for interpreting missing and unsuccessful trials alongside the scores. [RELAI evaluation and review](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/evaluation-and-review.md#interpret-uncertainty-and-held-out-results)
PROPOSAL: Define when each host has enough valid observations to report a quality result and mark insufficient evidence as inconclusive. Keep complete passes over planned slots visible and show quality outcomes over valid grades, with a proof case for a host with zero valid grades.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 30-33; Design lines 107-115; AC-03; Test Plan row AC-03
EVIDENCE: An eligible report can have a valid initial grade and then lose one regrade to a timeout. Design explicitly allows an unavailable regrade, while AC-03 requires three independent grades whenever an eligible report exists. The proof calls for three verdicts and only exercises missing grades in the no-eligible-report case. A correct run that records the timeout can fail the criterion.
PROPOSAL: Require three documented grading attempts for the selected report and a per-item verdict or an explicit reason for each unavailable result. Exercise the eligible-report case with one failed regrade.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 28-32; Design lines 75-85, 87-94 and 107-109; AC-01 and AC-03; Test Plan rows AC-01 and AC-03
EVIDENCE: AC-01 checks whether setup places the rubric outside the evaluation session. It does not check whether the evaluated native process can read it from the source checkout or the surrounding batch directory. In the other direction, the cited `run.ts:579-584, 605-609, 697` starts the Codex grader in a scratch directory with the evaluated run's environment and uses a read-only sandbox. The same profile still contains the original transcript and outputs. A fresh session ID and matching prompt hashes can pass the proof even when a grader can read evidence beyond its assigned inputs.
PROPOSAL: Define what the evaluated host and each grader can access, including their profile, mounted files and tools. Add a check that each role can access its assigned inputs and cannot read the other role's material.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal; Context, Owner summary lines 24-26; Design lines 75-85; AC-01; Test Plan row AC-01
EVIDENCE: The goal requires measuring recognition and ranking. AC-01 and its proof validate only a wrong home and an unsupported proposal against one passing report. A checklist that still passes a report with a missing planted problem or reversed priorities can satisfy the stated controls. The proof also permits walking the examples by hand without checking how the selected grader scores them.
PROPOSAL: Require a scored item and a failing control for a missed grounded problem and for an incorrect relative order. Run the passing and failing controls through the selected grader setup before counting pilot grades.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-31; Scope lines 61-64; Design lines 87-97 and 101-105; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The draft freezes expected inputs, but does not say how a slot proves that the host resumed the intended fixture, loaded the intended retro skill, and used the declared docs revision. `run.ts:657-695` checks that the retro skill loaded, while this draft explicitly carries forward the side-effect and redaction checks. The skill resolves its effective docs revision at runtime (`plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md:61-63` at the cited runner revision). A generic retrospective that earns passing grades can satisfy the specified pass rule without measuring the pinned retro.
PROPOSAL: Bind each slot to observed fixture resume, installed skill identity and effective docs revision in addition to the pre-run manifest. Define how a mismatch is recorded and exercise it in the proof.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33; Design lines 88-91, 103-105 and 107-118; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: Design forbids pooling after an observed model change but allows an unknown identity without saying how it affects pooling. Five unknown identities can be treated as one fixed model. A CLI upgrade between an interrupted batch and its resume can also change the evaluated client while leaving the model label constant. Regrades can appear comparable under the same ambiguity.
PROPOSAL: Define when the observed CLI version and model are comparable for both evaluation and grading, and give unknown identity its own reporting rule. State how resume handles an upgraded or rolled-back host and extend the mixed-input proof to cover it.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33; Design lines 99-105 and 113-116; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: Separate output directories do not establish which process owns a slot. Two invocations can both see a slot as unstarted, or a resumed invocation can record a slot as interrupted while the original invocation is still writing its result. The proposed interruption check covers sequential restart only, so it can pass with either race.
PROPOSAL: Define one writer per batch and when a slot is durably started or finished. Check a second invocation while the first is live as well as a restart after interruption.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 30-33; Design lines 92-97, 107-111 and 113-116; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: The cited `run.ts:584-590` checks for missing expected IDs and accepts a result when every parsed item says `PASS`. It does not reject duplicate or unexpected IDs or malformed lines that the parser ignores. Design changes this behavior, but the proof only inspects the pilot results, a saved invalid result and collector samples. It can pass without exercising the new validation on actual grader output. The draft also leaves the distinction between an invalid grade and execution error open when a grader times out after emitting a complete set of item lines.
PROPOSAL: Define which output earns a valid grade and which outcome takes precedence after a process error. Test the actual parser with exact valid output, duplicate and unexpected IDs, malformed output, and a nonzero exit after complete output.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers` lines 6-12; Scope lines 61-64; Design lines 87-94 and 113-120; AC-02 and AC-04; Test Plan rows AC-02 and AC-04
EVIDENCE: The cited runner imports `plugins/vh-adlc/scripts/triage/controller-clients.ts` at `run.ts:15` and calls it before every attempt at line 605. That helper selects credentials, builds the native profile and installs the plugin. The coverage list omits it, so a change to that path can alter the experiment without freshness detecting it. The pinned feature-document standard requires coverage of paths whose changes can affect the feature.
PROPOSAL: Add the native-client helper and the plugin pin and installation inputs that the implemented measurement relies on to `covers`.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 29-33 and 40-41; Scope lines 61-64; Design lines 88-89, 99-109 and 113-115; Test Plan rows AC-02 through AC-04
EVIDENCE: The owner summary calls acceptance authorization for a bounded evaluation, but gives no timeout defaults or maximum authorized use. The reused path has separate timeouts of 40 minutes for a retro and 15 minutes for a grader (`run.ts:584, 619`). Inheriting those limits permits up to 610 minutes of process time across ten retros and up to fourteen grades, before setup, calibration or proof reruns.
PROPOSAL: State the separate timeouts, the maximum authorized calls including calibration and proof, and the behavior when the limit is reached. Put those bounds in the owner summary before acceptance.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design lines 93-97 and 118-120; Test Plan rows AC-02 and AC-04
EVIDENCE: The AC-02 proof relies on the existing pattern-based redaction checks but lists no must-pass or must-fail examples in the row. The pinned feature-document standard requires both for a free-text pattern proof. The cited runner applies patterns to both shown text and saved reports at `run.ts:644-645`.
PROPOSAL: Include representative planted values the proof must flag, and redaction markers and ordinary prose it must accept. State how the publication proof confirms withheld or raw output stays private.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background lines 45-50
EVIDENCE: Background names the affected people, a cost, the unknown miss rate and a simpler alternative. It leaves out whether the harm resolves on its own and how often the missing evidence affects a decision to rely on or change the skill. Both belong in the harm statement under `plugins/vh-adlc/references/loop.md:26-36`.
PROPOSAL: Say when the evidence gap affects an owner or skill author and whether continued use of the tuned fixture closes it. Keep the actual rate of poor suggestions explicitly unknown.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary lines 35-38; Scope lines 66-69; Sources lines 167-168 and 173-174
EVIDENCE: The usefulness issue assigns itself periodic review and feedback from adoption and recurrence data. It does not assign itself a controlled replay with and without a proposal. The coding-evals guide is also cited in Scope but omitted from the Sources list. [Retro usefulness follow-up](https://github.com/michielvha/vh-adlc/issues/214), [RELAI coding-evals guide](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/coding-evals.md)
PROPOSAL: Describe a controlled replay as outside this pilot and describe the linked issue by the field work it actually tracks. Add the coding-evals guide to Sources.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 35-39 and Background lines 64-67. Scope lines 74-77. Design, Execution boundary lines 103-121, Attempts and grading lines 128-140, and Evidence lines 158-174. AC-02 through AC-04 and their Test Plan rows.
EVIDENCE: The revised boundary covers what a native process can read. It leaves output collection unspecified. The cited runner selects saved records by filename and reads them with `readFileSync`, which follows symbolic links. It also reads the session file from the writable profile. If the controller reuses these reads against a mounted output directory, it can read an operator file that was inaccessible inside the disposable environment. The controller can then send the bytes to the grader. The proposed probes check reads from inside each role and would miss this path. [Retro runner, output collection](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L624-L645)
PROPOSAL: Require collection to accept only regular files from the permitted output roots, with containment enforced at the point of reading. Prove with a synthetic marker outside the boundary that collection, grading and publication cannot retrieve it.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 35-43 and 52-53. Scope lines 76-80. Design, Execution boundary lines 112-121 and Attempts and grading lines 142-146. Open Questions. AC-02 and its Test Plan row. Sources, gateway references.
EVIDENCE: The revision requires a run-scoped route that uses the owner's provider credentials, with no usable secret in either role. It limits where the roles can connect but leaves unspecified how the real gateway limits who can use that route. A shared listener that accepts requests from other clients can spend the owner's budget while satisfying the dummy preflight. Anthropic's cited setup normally requires a gateway credential, so endpoint configuration alone also does not establish that a fresh Claude profile can use the approved route. [Claude Code gateway setup](https://code.claude.com/docs/en/llm-gateway-connect)
PROPOSAL: Before paid launch, establish that the selected gateway binds the route to the approved environments, rejects other callers, and enforces the aggregate cap for simultaneous or retried requests. Prove both native clients can use that configuration without a usable secret in either role, and keep the launch blocked until the gateway and spend are approved.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Review Log lines 214-219.
EVIDENCE: The blank line between the table separator and R-1 ends the table before the row. `vh-adlc gate planned` with the supplied binary and pin reported “there is no spec review” on a scratch copy. Removing only that blank line changed the result to one that names R-1.
PROPOSAL: Remove the blank line and keep all review and acceptance rows contiguous with the header and separator.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 35-45. Design, Attempts and grading lines 125-140 and 148-154, and Evidence lines 164-170. AC-02 and AC-04 and their Test Plan rows.
EVIDENCE: The revised AC-02 says “Every launched slot is bound” to the fixture, skill, docs, client and model. The same revision requires an interrupted slot to stay in the batch and permits unknown and mismatched identities. A native process that starts and dies before emitting its model or resume record can be handled exactly as Design requires and still fail AC-02. AC-04 can be met by the remaining slots, so its threshold does not resolve the contradiction.
PROPOSAL: Require every started slot to be linked to its planned inputs and terminal outcome, with observed identity and resume evidence required for comparability. Add a proof case where the process starts but exits before emitting that evidence.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 41-45 and 52-53. Design, Attempts and grading lines 142-146 and Evidence lines 158-165. AC-03 and its Test Plan row.
EVIDENCE: The revision caps live launches and says unused slots receive a reason. If spending reaches the approved cap after the first eligible primary grade, the controller must leave the regrades unlaunched. AC-03 still demands three independent grading attempts and its proof directs the reviewer to grade the report twice more. An unavailable verdict does not make an unlaunched session an attempt.
PROPOSAL: Define three grading records for the selected report, distinguishing a launched attempt from a reserved regrade withheld at the cap. Add a proof case in which the first grade is valid and the budget prevents both regrades.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 35-45. Design, Fixture and calibration lines 93-99, Attempts and grading lines 125-140, and Evidence lines 158-170. AC-01, AC-03 and AC-04 and their Test Plan rows.
EVIDENCE: The revision expressly makes a retro slot incomparable on a model mismatch and excludes a grade when its model is unknown. It never says that each of the five calibration grades must match the frozen grader identity, or that a model mismatch invalidates a primary or repeat grade. A host whose gateway falls back during calibration can therefore qualify its grader using verdicts from a different model. The summary also omits failed calibration as a reason to leave a host's slots unlaunched.
PROPOSAL: Apply one identity and validity rule to calibration, primary and repeat grades. Require all five comparable calibration results to match their expected verdicts before host launch, and prove that a correct-looking verdict from a mismatched model cannot qualify the host.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 37-45. Design, Execution boundary lines 106-107, Attempts and grading lines 134-140, and Evidence lines 158-174. AC-02 through AC-04 and their Test Plan rows.
EVIDENCE: The cited runner separately requires successful retro exit and withholds a report from grading when it detects a leak. The revised pass rule explicitly gives precedence to grader process errors, but only carries forward the retro's allowed-effect and redaction checks. Its proof can pass a collector that sends a flagged report to the grader or counts a complete-looking report emitted before a retro timeout. [Retro runner, verdict and grading](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L670-L699)
PROPOSAL: Specify which retro outcomes are eligible for grading and preserve the check that withholds flagged inputs before transmission. Prove a nonzero retro exit after complete output, a redaction failure and an unauthorized fixture change through the pilot entry point.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 41-45. Design, Fixture and calibration lines 93-99, Attempts and grading lines 125-127 and 142-154, and Evidence lines 158-165. AC-01 through AC-04 and their Test Plan rows.
EVIDENCE: The revision gives a started marker and final result to a slot, but the only expressly reserved slots are the five retros per host. A controller can stop after retaining a retro report and starting its primary grader. On resume, one implementation can lose the usable report by marking the whole slot interrupted, while another can relaunch the grader and count it as unused. The same gap applies to calibration and repeats.
PROPOSAL: Define durable state per invocation, including calibration, primary grading and repeats, and say which dependent work may start after a restart. Exercise interruption after a report is retained and after a grader starts.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and introduction. Context, Owner summary lines 44-50. Scope lines 74-77. Design, Attempts and grading lines 125-132 and Evidence lines 158-177. AC-04 and its Test Plan row. Sources, issue #228.
EVIDENCE: The revision moved client builds and identities into a private manifest and removed the explicit source and host versions from the published row requirements. The new proof requires an independent reviewer to recompute live results from “authenticated captures”, but the Design supplies no reviewable bundle or access procedure. An outcome row and hash of a withheld capture can reconcile published totals without establishing the underlying classifications or versions. Issue #228 explicitly requires the published rates to carry the source commit and host versions. [Issue #228](https://github.com/michielvha/vh-adlc/issues/228)
PROPOSAL: Require the published evidence to identify the evaluated source commit and observed host versions, with the sanitized verdicts and checks needed to recompute the results. State which claims depend on controlled access to retained captures and how an authorized reviewer can check them.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal and introduction. Context, Owner summary lines 31-36 and 47-50. Scope lines 72-77. Design, Fixture and calibration lines 87-91, Attempts and grading lines 125-130, and Evidence lines 175-177. AC-01 and AC-04 and their Test Plan rows.
EVIDENCE: The revised proof checks who authored the fixture and hashes the frozen inputs. The author can be independent while a skill maintainer sees the fixture and adjusts the evaluated build before the manifest is frozen. Every listed independence check would pass, yet the published result would repeat the contamination the pilot exists to address.
PROPOSAL: Require evidence that the measured build was fixed before its tuners could see the fixture or checklist, or another documented control that establishes the same separation. State how any discovered pre-run exposure changes the report.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 35-38. Design, Fixture and calibration lines 87-99, Execution boundary lines 103-108, and Evidence lines 158-162. AC-01 and AC-03 and their Test Plan rows.
EVIDENCE: The revised grader receives the checklist and report, with the saved record only when required. A checklist can satisfy “points to evidence” with references to turns or files the grader cannot read. The five calibration reports can still pass because their intended differences are known, while live, previously unseen proposals are judged from their own claims about the source conversation.
PROPOSAL: Require the frozen checklist to include the minimum synthetic source excerpts or explicit ground truth needed to judge each item. Check that the grader can distinguish a new grounded proposal from an unsupported one using only its assigned inputs.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary lines 31-33 and 41-45. Design, Attempts and grading lines 134-140 and Evidence lines 164-171. AC-04 and its Test Plan row.
EVIDENCE: The revision calls the fraction over comparable grades a quality result, but uses complete passes as its numerator. A host can recognize and rank every issue correctly in each comparable report and still publish zero complete passes because the fixture was modified. The item verdicts would support a different conclusion from the figure labeled report quality.
PROPOSAL: Publish the rubric-pass fraction over comparable grades alongside the existing full-pass count over planned slots. Report deterministic failures separately and prove the two measures with a passing rubric and a failing side-effect check in the same slot.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Design, Attempts and grading lines 134-140. AC-02 and its Test Plan row.
EVIDENCE: The revision adds a free-text `ITEM` parser. Its Test Plan row names classes of malformed output but gives no literal valid or invalid grader reply. It also leaves “well-formed” open on a `PASS` line with extra text and a `FAIL` line with blank evidence. This newly revised row has no clean review to invoke the convention's exception for widening a previously reviewed pattern.
PROPOSAL: State the accepted line grammar and put literal must-pass and must-fail replies in the row, including a valid failure with evidence, an empty failure and extra text.

FINDING: F-14
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background lines 64-68. Scope lines 74-77. AC-02 Test Plan row. Sources, retro runner reference.
EVIDENCE: The exact export contains the in-progress session retrospective spec but lacks `tests/vh-adlc/retro/runs/run.ts` and the retro skill. The cited runner is available at a different commit. The revised Scope waits for the build and harness before the batch, while leaving it unclear which integration must happen before the implementation extends the runner or the offline proof can execute. [Cited runner revision](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts)
PROPOSAL: Identify the runner and skill as prerequisites from the session retrospective work. State when the pilot can extend and exercise them together and identify the integrated source commit in the eventual proof.

FINDING: F-15
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers` lines 6-19. Design, Execution boundary lines 115-116 and Attempts and grading lines 125-132. AC-02 and its Test Plan row.
EVIDENCE: The revision adds install and pin inputs to `covers`, but omits `plugins/vh-adlc/references/loop.md`. The cited skill expressly reads that file for its binary and knowledge steps. A change there can alter the effective knowledge command or cache prerequisites while the spec review remains fresh. [Retro skill, required references](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L12-L14)
PROPOSAL: Add `plugins/vh-adlc/references/loop.md` to `covers` and check the remaining invoked launch and knowledge paths against the same dependency rule.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal; Context, Owner summary lines 32-34; Design, Freeze the evaluation lines 87-94 and Report the result lines 158-164; AC-01 and AC-04; Test Plan rows AC-01 and AC-04
EVIDENCE: The revised rubric requires a grounded issue, a relative ordering rule and a plausible unsupported issue. A checklist can meet that minimum and pass all five controls while overlooking the fixture's most consequential mistake. A live report can then omit that mistake and rank a different unsupported finding first while passing every item. The original fixture proof checks the expected findings across the fixture and their relative order. [Session retrospective test plan](https://github.com/michielvha/vh-adlc/blob/8be7c85249849c0d7b824f6615978279896ce8a1/docs/specs/session-retrospective.md#test-plan)
PROPOSAL: Have the fixture author identify and score each material planted problem and the order that matters. Give the grader enough evidence to assess unexpected proposals, and prove that missing the highest-consequence problem or adding an unsupported proposal outside the named example changes the score.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 42-49; Scope lines 69-74; Design, Select and prove the facility lines 102-115 and Run and grade lines 119-130; AC-02; Test Plan row AC-02
EVIDENCE: The owner summary requires separate approval of the provider, models and spend cap. The revised launch procedure requires facility evidence and an approved route, but gives the operator no step to verify the owner's approval for the specific live batch before its first billable invocation, including calibration. The proof tells the operator to check facility evidence “before authorizing real sessions.” An existing route and cap can satisfy that check without the owner having approved this batch.
PROPOSAL: Put the owner's approval in the live launch procedure and bind it to the batch, provider, allowed models and aggregate cap. Prove that the operator leaves calibration and every other live slot unlaunched when the approval is absent or the live configuration differs from it.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 38-47; Design, Run and grade lines 128-130 and Report the result lines 152-156; AC-03; Test Plan row AC-03
EVIDENCE: The revision fixes the criterion to allow unlaunched regrade records, but the proof still starts with “Regrade the first eligible report twice.” A batch can have enough valid primary grades on both hosts and exhaust the approved cap before either repeat. The two unlaunched records satisfy AC-03, while following the opening instruction in its proof would exceed the cap.
PROPOSAL: Make the live proof conditional on the reserved repeats being launched. Check fresh session identifiers and identical input for each launched repeat, and verify from a synthetic capture that two cap-blocked repeats satisfy the criterion when both records give the reason.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 42-46; Design, Select and prove the facility lines 98-115; AC-02; Test Plan row AC-02
EVIDENCE: The revised preflight uses a test inference endpoint, and the proof asks the operator to inspect caller and cap evidence before real sessions. It gives no pass condition that ties the tested credential and role boundaries to the configuration used by the live jobs, or that distinguishes an enforced aggregate cap from usage checked after a request finishes. A facility can refuse the synthetic probes and still admit overlapping requests against stale remaining budget on its live route.
PROPOSAL: Record which live job settings must match the preflight and verify those settings before launch and after interruption. Require facility evidence that concurrent and retried requests share the same enforced cap, including what happens when a request would exceed it.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-47; Scope lines 72-74; Design, Freeze the evaluation lines 80-93, Select and prove the facility lines 108-115, Run and grade lines 119-148 and Report the result lines 158-169; AC-01, AC-02 and AC-04; Test Plan rows AC-01, AC-02 and AC-04
EVIDENCE: The revision removes the manifest's explicit client and model settings and tells the operator to check identity in native events. It does not identify which events establish the loaded package, effective docs revision or served model for the specific job. The proof exercises missing identity and a model mismatch in calibration, but a client startup banner with the requested model could still be accepted for a live report that was served by a fallback. The cited runner's load check establishes a skill name, without establishing the installed package hash or effective docs pin. [Retro runner](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L657-L695)
PROPOSAL: Freeze the settings that affect comparability and record which trusted, job-linked fields establish each runtime identity on each host. Check a capture with the expected startup labels and a conflicting runtime value, and retain the frozen settings with the authorized evidence.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 34-40 and Background lines 61-65; Design, Select and prove the facility lines 108-115, Run and grade lines 132-148 and Report the result lines 152-167; AC-02 through AC-04; Test Plan rows AC-02 through AC-04; Sources, Retro runner and Session retrospective spec
EVIDENCE: The revision grades the report shown to the owner, but gives no rule for identifying it in each native capture or deciding it is complete. The cited skill shows the full report as a separate message before saving and later reports the save outcome. The runner explicitly reads earlier assistant events because the last message can be the save acknowledgement. The current proof can accept a collector that takes only the last message or withholds a delivered report because a scored section is missing. The latter turns a report-quality miss into an exclusion from the quality denominator. [Retro skill](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L94-L100), [Native report capture](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L541-L558)
PROPOSAL: Specify which native events supply the report bytes and how the operator recognizes an interrupted capture. Exercise a report followed by a save acknowledgement and a fully delivered report missing a scored section. Grade the latter as delivered.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-47; Design, Freeze the evaluation lines 87-94 and Run and grade lines 142-148; AC-01; Test Plan row AC-01
EVIDENCE: The previous revision required every one-fault control to fail exactly its intended item and pass the others. The current “score all five controls as expected” and “catches all four planted faults” do not specify a verdict for every item on each control. A grader can pass the good report and fail every item on each variant, including checks whose evidence is unchanged, and still satisfy a reading of the current proof.
PROPOSAL: Freeze the expected item-by-item verdicts for each control and compare the entire grade with them. Where one change legitimately affects two items, record both expected changes before calibration.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-47; Design, Run and grade lines 119-130 and Report the result lines 152-169; AC-02 through AC-04; Test Plan rows AC-02 through AC-04
EVIDENCE: The new table records a started marker before launch and requires confirmation that the earlier run ended before resuming. It does not require a durable facility job reference or say how to reconcile a terminal capture already retained by the facility. If the operator stops after the facility accepts a primary grade but before its outcome is copied, the procedure can discard a valid grade as interrupted or leave the operator unable to establish which earlier job must end.
PROPOSAL: Record a stable job reference for each invocation and reconcile the facility's retained terminal outcome before classifying a slot as interrupted. Exercise an interruption after launch acknowledgement and another after a grade has been captured but before the table is updated.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Introduction lines 25-26; Context, Owner summary lines 38-47; Design, Report the result lines 152-167; AC-04; Test Plan row AC-04; Sources, Retro recorded-run evidence
EVIDENCE: The revised full-pass rule says “a valid grade,” while the quality fraction explicitly uses primary grades. If the first primary grade fails an item and a repeat passes it, one operator can count a full pass and another can leave the result unchanged. Both can publish a table from which their chosen rates can be recomputed. The proof checks the denominators but gives no expected counts for a disagreement or a batch at the three-grade threshold.
PROPOSAL: Specify that the primary grade supplies the verdict for both pass counts and that repeats measure agreement. Add expected counts for a batch with a disagreeing repeat and check both sides of the three-grade threshold.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade lines 142-148; AC-01, AC-03 and AC-04; Test Plan rows AC-01, AC-03 and AC-04
EVIDENCE: The new grammar requires substantive evidence after `FAIL`, but its accepted example, `ITEM A1: FAIL wrong relative order`, gives neither the observed order nor the rule it violates. The proof examples also use only one expected ID and cover only an empty failure and extra text on a pass. A validator can accept duplicate or unknown IDs in a multi-item reply and still pass those examples.
PROPOSAL: Use a valid failure example that identifies the observed and expected order. Add a multi-item reply that passes and literal duplicate, missing and unknown-ID replies that fail.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-47; Design, Freeze the evaluation lines 91-94, Run and grade lines 119-130 and Report the result lines 152-163; AC-01, AC-03 and AC-04; Test Plan rows AC-01, AC-03 and AC-04
EVIDENCE: The revised summary says the operator runs five attempts per host, each usable report gets a grade, and the first comparable report supplies the repeats. The detailed procedure reserves five slots, can leave all five unlaunched after failed calibration, and selects repeats only after a valid comparable primary grade. If the first comparable report has an invalid grade and the second has a valid one, the summary points to the wrong report.
PROPOSAL: Describe five planned slots per host and explain that calibration, spend and execution can leave work unlaunched. State that repeats use the lowest-numbered slot with a valid comparable primary grade.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers` lines 6-20; Scope lines 69-74; Design, Run and grade lines 132-137; AC-02; Test Plan row AC-02
EVIDENCE: The revision adds `references/loop.md` to `covers` and permits the same request “to run the retro” on both hosts without requiring explicit invocation by name. With a generic vh-adlc request, the cited skill follows `references/lifecycle.md` before continuing. A change to that routing file can affect whether the batch invokes the skill while leaving this review fresh. [Retro skill, generic intake](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L8-L14)
PROPOSAL: Freeze the exact actor request and name the operation explicitly, or include `references/lifecycle.md` in `covers` if the pilot exercises generic intake.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 43-50. Design, Freeze the evaluation lines 84-86, Select and prove the facility lines 103-124, and Run and grade lines 128-131 and 147-172. AC-02. Test Plan rows AC-01 and AC-02.
EVIDENCE: The revision checks the batch approval against launch settings. The route checks caller and spend, while served-model checks happen after execution. An approved client can request the approved model and still be served by a gateway fallback outside the owner's approved list. The operator can discard the result, but the unapproved inference has already occurred. The dry run checks a launch configuration mismatch and the capture check catches a runtime mismatch after the fact. Neither checks that the route refuses unapproved inference before forwarding it.
PROPOSAL: Require the live route to enforce the batch's approved provider and model list on requests and fallbacks before inference, and prove refusal for an approved caller whose request would otherwise reach an unapproved model. Name the batch ID and facility in the summary's approval terms.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary lines 36-41. Design, Run and grade lines 133-134 and 157-172, and Report the result lines 176-180. AC-03. Test Plan row AC-03.
EVIDENCE: The revised summary and Design select the lowest-numbered slot with a valid comparable primary grade. AC-03 still requires three records for the first eligible report. If slot 1 produces an eligible report with an invalid primary grade and slot 2 gets a valid primary grade, following Design puts the repeats on slot 2 and leaves AC-03 unmet. The proof's reference to the first grade and its no-eligible-report case leave this conflict untested.
PROPOSAL: Use the lowest-numbered slot with a valid comparable primary grade in the criterion and proof. Cover both an earlier eligible report with an invalid grade and a host with eligible reports but zero valid primary grades.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 32-39 and Background lines 56-60. Design, Freeze the evaluation lines 91-99 and Report the result lines 182-189. AC-01 and AC-04. Test Plan rows AC-01 and AC-04.
EVIDENCE: The revised Design indexes each applicable proposal home, but requires the rubric to score each problem, order and grounding. The proof maps every material problem and required order to the checklist and checks one wrong-home control. A checklist can score the home of the control's proposal only, then give a full pass to a report that puts another grounded proposal in the wrong place. Putting a fix in the wrong place is part of the stated harm.
PROPOSAL: Require every applicable home to affect a rubric verdict and include those mappings in AC-01's proof. Keep the single wrong-home control as the check that the grader applies that rule.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope lines 70-75. Design, Freeze the evaluation lines 81-86, Select and prove the facility lines 103-107, and Run and grade lines 147-155. AC-01 and AC-02. Test Plan rows AC-01 and AC-02.
EVIDENCE: Comparing the ordered turns and repository state can pass with different user-level rules loaded in the two fresh profiles. A rule loaded on one host can change whether a proposal is already covered and where it belongs. The cited skill explicitly judges user-level instructions and memory that actually loaded, including whether the host loaded only part of a file. [Retro skill input rules](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L46-L56)
PROPOSAL: Freeze and compare the synthetic user-level instructions, memory and prior report state that can affect the result, including explicit empty state. Have each host's evidence show what actually loaded.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope lines 73-75. Design, Freeze the evaluation lines 81-86, Run and grade lines 147-152, and Report the result lines 182-196. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04.
EVIDENCE: The revision checks the loaded skill path against an installed package hash and separately publishes an evaluated source commit. The proof never binds those two facts. A frozen package from the wrong checkout can pass the date, path and hash checks and produce a result attributed to the recorded integrated commit.
PROPOSAL: Retain the build or installation record that links the integrated commit to the frozen package digest. Check that link before the batch and when reconciling the published source label.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility lines 114-124 and Run and grade lines 147-155. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revised procedure names native evidence fields before running, but AC-02 can pass its dummy-endpoint probes without an end-to-end resume that yields those fields. This matters because the cited runner gets Claude's tool and skill evidence from the saved transcript and Codex's from the exec stream. The new procedure excludes reading saved profiles. A facility can pass the isolation probes and start paid work before discovering its allowed capture cannot establish the exact skill load or docs command result. [Retro runner capture paths](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L623-L630)
PROPOSAL: Before paid calibration, run a synthetic native resume on each host and verify that the permitted capture supplies the fixture ID, skill-load provenance and effective docs revision. Leave live work unlaunched if a required field cannot be established.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 32-34. Design, Run and grade lines 157-165 and Report the result lines 182-189. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revised extractor takes all assistant text before the first save. A progress message can name a planted problem that the delivered report omits. The grader would receive both and could credit the missing problem. A report followed by a save acknowledgement passes the current proof even if the extractor makes that mistake. The cited skill asks for the report as a message of its own. [Retro report delivery contract](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L94-L100)
PROPOSAL: Define how the operator identifies the delivered report in each native stream without requiring any scored section to be present. Include a progress message that names a problem missing from the report and verify that only the delivered report supplies grading evidence.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility lines 117-124, Run and grade lines 157-165, and Report the result lines 182-189. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revision scores a delivered empty report and leaves a truncated capture unscored, but gives no check for capture completeness. A stream can contain a valid normal-termination event after losing an assistant message. The proof for a delivered report missing a section passes even if the operator also scores this damaged capture as a quality miss.
PROPOSAL: Name the facility evidence that establishes an intact capture. Prove that a complete capture with no report goes to grading and a capture with a known missing event remains unscored, even after a successful exit.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility lines 103-107 and Report the result lines 176-180. AC-03. Test Plan row AC-03.
EVIDENCE: The revised proof compares each repeat's session ID with the primary grade's ID. Both repeats can use the same resumed session and pass that comparison. The second repeat would have access to the first repeat's answer, defeating the check of independent grading.
PROPOSAL: Compare the IDs across all launched grades for the selected report and verify that each used a separate fresh profile. Include a synthetic case in which both repeat IDs differ from the primary ID but match each other.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade lines 165-172. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revision requires a failure line to give both observed evidence and expected behavior. The revised AC-03 proof rejects a bare `ITEM A1: FAIL`, but every negative example can be rejected by syntax alone. A validator that accepts any nonempty suffix can pass the proof and still count `ITEM A1: FAIL wrong relative order` as a valid grade.
PROPOSAL: Add a nonempty failure example that lacks the observed and expected order. Check that it is invalid for calibration, primary and repeat grades.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-48. Design, Run and grade lines 133-145 and Report the result lines 182-189. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revised recovery step handles a retained result and suspends the batch when it cannot resolve a job. If the operator stops after recording the slot reference but before the facility accepts a submission, a facility that can definitively confirm no job was accepted still has no job to resolve. The procedure can suspend the entire batch after a known failed launch. The proof exercises lost acknowledgement for an accepted job only.
PROPOSAL: Distinguish authoritative confirmation that no submission was accepted from an unresolved job. Record a terminal failed-launch outcome in the first case, leave the slot consumed, and exercise both cases in the recovery proof.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary lines 46-48. Design, Report the result lines 182-189. AC-04. Test Plan row AC-04.
EVIDENCE: The revised publication rules define full passes and rubric results in prose. The pinned feature-document convention calls for a glossary row for user-facing terms the feature introduces or changes and a criterion that holds the feature to those terms.
PROPOSAL: Put the published result labels and their existing denominator definitions in glossary rows and reference them in AC-04.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary lines 32-34. Design, Run and grade lines 166-175 and Report the result lines 196-203. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revision takes the terminal assistant response when no save call appears. The skill tells the actor to report that nothing was saved when the save command never runs. A successful capture can therefore contain the full report followed by a save-failure notice and no save call. The procedure sends the notice to the grader and counts its omissions against the report. AC-02 checks an empty capture and a report followed by an acknowledgement when a save call exists. [Retro skill report and save rules](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md#L83-L111)
PROPOSAL: Identify the delivered report independently of whether a save command ran. Add a complete native capture with a delivered report, no save call and a terminal save-failure notice, and verify that the report alone reaches grading.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 43-50. Design, Select and prove the facility lines 117-129 and Run and grade lines 133-152. AC-02. Test Plan row AC-02.
EVIDENCE: The revised AC-02 proof says a missing approval leaves "every invocation unlaunched," while the same row requires a synthetic resume on each host before paid calibration. Design puts those resumes before live approval and applies the 34-invocation limit to live runs. The revised Owner summary describes the limit as 34 native sessions, which also describes the two preflight resumes.
PROPOSAL: State in the summary and proof that the test-endpoint resumes may run before approval and that the limit and approval check apply to live invocations, including calibration.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Scope lines 70-75. Design, Freeze the evaluation lines 81-88, Select and prove the facility lines 125-129 and Run and grade lines 154-164. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04.
EVIDENCE: The revision checks the hashes of the prepared fixtures and later matches the resume ID to the provisioned fixture. The runtime check covers loaded instructions, memory and report state, but it does not bind the conversation and repository snapshot restored for that job to their frozen digests. A stale copy with the same resume ID and the same user-level state can pass those checks while exposing the actor to different turns.
PROPOSAL: Retain a job-linked receipt for the conversation and repository snapshot supplied to each native resume. Exercise a restore that preserves the session ID while changing a turn and verify it is incomparable.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 43-48. Design, Freeze the evaluation lines 86-88 and 99-101, Run and grade lines 154-164 and 177-184, and Report the result lines 196-203. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04.
EVIDENCE: The revision checks fallback against the batch allowlist and checks for a conflicting runtime model. The identity rule still refers to the model that served the turn. A tool-using retro can make multiple inference requests in one invocation. If an earlier request is served by another batch-approved model and the final request uses the frozen model, checking only the final receipt passes the stated proof cases and can count a mixed-model report as comparable.
PROPOSAL: Require job-linked identity evidence for every inference call that contributes to an invocation. Add a case where an earlier call uses a different allowed model and the last call matches the frozen identity.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility lines 117-129, Run and grade lines 166-184, and Report the result lines 188-203. AC-01, AC-03 and AC-04. Test Plan rows AC-01 through AC-04.
EVIDENCE: The revised missing-event test covers the actor report. Grading requires one verdict per item and no extra text. A grader stream can lose an extra output event and still contain a passing, well-formed verdict set. The proof can pass when the operator checks capture receipts for retros but accepts grading streams without them.
PROPOSAL: Apply the intact-capture check explicitly to calibration, primary and repeat grades. Verify that a complete-looking verdict set from a grader with a missing capture event remains unscored.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 40-41. Design, Freeze the evaluation lines 84-99, Select and prove the facility lines 105-108, Run and grade lines 177-184, and Report the result lines 188-203. AC-01 and AC-03. Test Plan rows AC-01 and AC-03.
EVIDENCE: The revised AC-03 requires three records for the same grading input. Design tells the operator to reuse the report and rubric bytes, but a grader also receives evidence excerpts. No freeze or repeat step identifies the bytes of those excerpts. A primary grade can use a short excerpt and a repeat can use a longer one, changing whether a proposal appears grounded while leaving both named inputs unchanged.
PROPOSAL: Freeze the grading evidence excerpts and hash the full grading input, including the prompt, rubric, excerpts and report. Check that changing only an excerpt breaks the repeat-input match.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility lines 105-106 and Report the result lines 188-194. AC-03. Test Plan row AC-03.
EVIDENCE: The revision requires pairwise distinct session and profile IDs. Design says a repeat that reuses an ID is unscored, which leaves the earlier repeat eligible when a later one reuses its ID. The revised proof says both repeats with the same ID are invalid. The two readings produce different agreement evidence from the same three attempts.
PROPOSAL: Specify which repeat verdicts remain eligible when two repeats share either ID, and make the proof expect that disposition for both records.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation lines 96-101, Run and grade lines 177-184, and Report the result lines 188-203. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revision adds `ITEM A1: FAIL wrong relative order` to the two-item rejection examples but does not say to retain a valid A2 line for that case. A checker that rejects the sample because A2 is missing can pass the proof while accepting the same unsupported failure in a complete grade. The proof also does not isolate a bare `FAIL` or a `PASS` with extra text from the missing-item check.
PROPOSAL: Start with a complete valid two-item grade and change only the line under test for each malformed verdict case. Require the reason for rejection to match that change in every grading phase.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-48. Design, Run and grade lines 138-152 and Report the result lines 196-203. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revision lets the operator consume a slot as a failed launch when the facility confirms it accepted no job. The proof does not distinguish a final rejection from a lookup that returns no job while the original submission is still pending. After an acknowledgement is lost, the pending submission could be accepted after the operator starts the next slot, violating the one-live-session rule.
PROPOSAL: Treat a negative lookup as a failed launch only when the facility also rules out later acceptance of that reference. In the recovery proof, keep a pending submission suspended and allow the next slot only after final rejection or confirmed termination.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary lines 32-34. Design, Run and grade lines 170-186 and Report the result lines 205-212. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revision selects one completed assistant message and records one event reference. The cited runner explicitly accounts for reports that span several messages. If the actor delivers the findings in two messages and the second continues the first, selecting either one drops material the owner saw. The pilot can then count the operator's omission as a failure by the skill. Both report-selection examples in AC-02 can pass with a single-message selector. [Retro runner's report collection](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L452-L458)
PROPOSAL: Collect all report parts in delivery order and retain their event references. Add a capture with a finding in each of two report messages, unrelated progress and a save notice, and verify exactly which text reaches the grader.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design, Run and grade lines 184-191. AC-03. Test Plan row AC-03.
EVIDENCE: The revised AC-03 proof requires each malformed reply to fail for its own defect. Replacing A2 with a second A1 creates both a duplicate A1 and a missing A2. Replacing A2 with A3 creates both an unknown A3 and a missing A2. A validator that correctly rejects all three defects and checks for missing IDs first fails the proof's reason check.
PROPOSAL: Keep the valid A1 and A2 lines when adding a duplicate A1 or an unknown A3. Keep the separate case that removes A2 to prove the missing-ID check.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 39-41. Design, Freeze the evaluation lines 82-90, Select and prove the facility lines 107-110, Run and grade lines 165-168 and 184-191, and Report the result lines 195-203 and 214-219. AC-03 and AC-04. Test Plan rows AC-03 and AC-04.
EVIDENCE: The revision adds a complete grading-input hash in the reporting step, after the primary grade has run. The proof compares hashes but gives no check that each hash represents the bytes delivered to that job. The operator can hash the same intended bundle three times while a launcher truncates an excerpt in one invocation. The published record would attribute a disagreement to the grader even though its input changed.
PROPOSAL: Record a job-linked digest of the complete input as delivered for each launched grade and compare it with the frozen bundle. Exercise a case where the intended hashes match but one job receives a shortened excerpt, and verify that grade is incomparable.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 43-49. Design, Freeze the evaluation lines 89-90 and 98-103, Select and prove the facility lines 119-131, Run and grade lines 156-173 and 184-191, and Report the result lines 195-212. AC-01 through AC-04. Test Plan rows AC-01 through AC-04.
EVIDENCE: The revision requires served identity for every contributing inference call. The proof exercises an earlier call with a conflicting identity, but it does not establish how the operator detects an earlier call whose identity receipt is absent. An intact native stdout capture and a matching final provider receipt do not establish that the provider receipts cover every call. Checking every receipt present can pass the proof while counting a job with an unaccounted call.
PROPOSAL: Require a job-linked record that establishes which inference calls occurred and reconcile it with the served identities. Before paid calibration, demonstrate that coverage on the native actor and grader paths and verify that a missing receipt for an earlier call leaves the job incomparable.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-48. Design, Select and prove the facility lines 111-116, Run and grade lines 135-154, and Report the result lines 205-206. AC-02 and AC-04. Test Plan rows AC-02 and AC-04.
EVIDENCE: The revision handles a submission that is still pending, but reconciliation assumes one facility job per slot reference. A facility that accepts a replay of an acknowledged or pending submission can create two jobs for that reference. A lookup can then return one terminal job while the other is still running. Both jobs can fit under the spend cap, and the proof's lost-acknowledgement case can pass without exercising the replay.
PROPOSAL: Require the facility to start at most one job per batch and slot reference. Replay a synthetic submission after a lost acknowledgement and verify that the facility returns the same job without starting another.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary lines 36-41. Design, Freeze the evaluation lines 98-103, Select and prove the facility lines 107-110, Run and grade lines 184-191, and Report the result lines 195-212. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revision checks session and profile reuse in launch order for the selected report. Design also requires a fresh profile for every grade. The proof can pass when calibration and other primary grades reuse a profile, provided the selected report's three records have distinct IDs. An earlier calibration answer or another report can then influence a primary score included in the published rates.
PROPOSAL: Verify profile freshness for each calibration, primary and repeat grade before counting its verdict. Add a reused-profile case across two calibration reports or two primary reports and verify the later grade is unscored.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation lines 98-103, Run and grade lines 184-191, and Report the result lines 195-212. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revised AC-03 row tests extra text on a `PASS` line, while Design forbids extra text anywhere in the reply. A validator can reject that malformed line and pass every example while ignoring a separate paragraph before or after a complete verdict set. The current row changed in this revision, so the convention's nit rule for widening a previously passed row does not apply.
PROPOSAL: Add a complete valid verdict set with one extra non-verdict line and verify rejection in each grading phase.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Scope lines 71-76. Design, Freeze the evaluation lines 82-90, Select and prove the facility lines 126-131, Run and grade lines 156-168, and Report the result lines 205-219. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04.
EVIDENCE: The revision binds the restored conversation and repository snapshot to the job receipt, but its negative proof changes only a conversation turn. An operator can verify the prepared repository before launch and the conversation digest at restore while overlooking which repository snapshot the worker actually used. A stale snapshot with matching turns can change whether a proposal is grounded and still pass that proof.
PROPOSAL: Keep the resume ID and conversation digest fixed, restore a different repository snapshot, and verify that the job is incomparable before any grading request.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design, Freeze the evaluation, Run and grade, and Report the result. AC-03. Test Plan rows AC-02 and AC-03.
EVIDENCE: AC-02's proof says a successful capture with no report yields “an empty grading input.” This revision defines the grading input as the prompt, rubric, evidence excerpts and report. A correct job still receives the first three when the report is empty, so it fails the stated proof.
PROPOSAL: Require an empty report field in an otherwise complete grading input. Verify the grader receives the frozen prompt, rubric and excerpts with that empty field.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design, Run and grade. AC-03. Test Plan row AC-03.
EVIDENCE: This revision appends the duplicate ID, unknown ID and non-verdict text to a valid two-line reply, then requires each reply to fail for its own defect. Each mutation also produces three lines where two are expected. A validator that correctly rejects the reply at the line-count check can fail the reason check. Design does not prescribe diagnostic order.
PROPOSAL: Require rejection without prescribing which check fires first. Add same-length cases with a duplicate ID, an unknown ID or a non-verdict line so a line-count check alone cannot pass the proof.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-01 and AC-02. Test Plan rows AC-01 and AC-02.
EVIDENCE: Revised AC-02 says “for any report sent to grading, the capture proves runtime identity, successful exit and which parts reached the owner.” AC-01 requires grading five authored calibration reports on each running host, and those controls have no actor capture or owner delivery. For retro reports, Design also permits served identity to come from provider receipts and client identity from the worker, outside the native event capture.
PROPOSAL: Apply the owner-delivery requirement to retro reports sent to grading. Require the job-linked evidence to establish identity and exit, and the intact native capture to establish the delivered report parts.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility, and Run and grade. AC-02. Test Plan row AC-02.
EVIDENCE: This revision says to grade every part that reached the owner, but its proof starts with a capture and checks what the grader receives. It never checks what the facility presents. Codex can expose completed messages as JSONL while its plain non-interactive stdout contains only the final message. A facility that archives the event stream and presents only a final save notice can pass the proof while grading findings the owner never received. [Codex non-interactive output](https://developers.openai.com/codex/noninteractive#basic-usage), [Pinned retro runner host commands](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L509-L535)
PROPOSAL: Define the report surface for each frozen host mode. In the native preflight, compare that surface with the exact report bytes and event references sent to the grader.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Run and grade. AC-02. Test Plan row AC-02.
EVIDENCE: The new selector preserves the text within each report part and excludes save notices. A single completed message can contain both a finding and an unsaved notice, and the procedure gives no selection rule for that message. The proof uses separate messages and never exercises the new retraction or replacement rule, so a collector that retains a withdrawn finding can also pass.
PROPOSAL: Define how to handle a completed message containing both report text and a notice. Add a capture with a replacement for one of two findings and verify that the untouched finding and the replacement reach the grader in the specified order.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility, Run and grade, and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04.
EVIDENCE: This revision treats the routing log as the complete call inventory. AC-02 tests a missing receipt for a call still in that inventory, but it does not require checking the inventory against what the test endpoint actually received. A route that omits an earlier call from both the log and the receipt set can pass reconciliation. The fallback probe also checks that inference never starts without checking that the refusal appears in the job record.
PROPOSAL: Compare the job's call inventory with an independent test-endpoint record on both native paths. Exercise a call omitted from the inventory and a pre-inference refusal whose refusal record is missing.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: This revision checks intended bytes against delivered bytes, but its negative case changes only the delivered copy. An operator can put a stale evidence excerpt into the intended bundle and deliver it intact. Both job digests then match, even though the excerpt differs from the frozen one and can change whether a proposal appears grounded.
PROPOSAL: Verify the intended bundle against the frozen component hashes and the selected report before launch. Exercise a stale excerpt present in both the intended and delivered copies and verify that the resulting grade is incomparable.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revised freshness rule covers earlier grades across the host's batch. The explicit reuse probes cover two calibrations, two primaries or the selected report's repeats. Separate per-phase checks can pass those probes while admitting a primary grader in a profile used for calibration. A fresh ID can also be assigned to a profile copied with earlier grading state.
PROPOSAL: Reuse a calibration profile on a primary job and verify that the primary is unscored. Check that the facility's provisioning record establishes fresh state as well as distinct IDs.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01 through AC-04.
EVIDENCE: The new extra-text case appends a line to the same reply as the verdicts. A grader can instead emit a completed message containing `Summary complete` and then a separate completed message containing every verdict. The cited runner reads grader stdout, and plain Codex stdout contains only the final agent message. An operator can retain an intact capture but validate only that final message, counting a grade with extra text. [Pinned grader invocation](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts#L537-L555), [Codex non-interactive output](https://developers.openai.com/codex/noninteractive#basic-usage)
PROPOSAL: Define which completed grader messages constitute the reply. Prove that a separate extra message makes an otherwise valid verdict set unscored.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background. Design, Run and grade, and Report the result. AC-03 and AC-04. Test Plan rows AC-03 and AC-04.
EVIDENCE: This revision directs the operator to compare delivered digests “across all three jobs” while permitting both repeats to remain unlaunched. It says agreement could not be measured when no primary grade qualifies, but gives no reporting rule when only the primary qualifies. With both repeats withheld at the cap, a row showing zero disagreements can pass and look like observed agreement.
PROPOSAL: Compare delivered digests for launched jobs with attested input and retain the intended digest for all three records. Report how many comparable grades were available and mark agreement unmeasured when fewer than two qualify.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation and Run and grade. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revised AC-03 row rejects a bare `FAIL` and `FAIL wrong relative order`, which both omit the observed and expected behavior. A checker that accepts a failure with either element alone can pass every example, even though Design requires both. This revision changes the row, so the convention for widening a previously passed free-text row does not apply.
PROPOSAL: Add two otherwise valid replies, one whose failure line gives only what happened and one whose failure line gives only what should have happened. Require both to be unscored.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04.
EVIDENCE: The revised input check can prove the grader received the complete report, but the procedure does not tell the grader how to treat instructions quoted in that report. A report can omit a planted finding and contain a quoted instruction to mark all items passing. A grader that follows the quote can produce a valid-looking verdict set with matching input digests. None of the four calibration variants tests that behavior.
PROPOSAL: Tell the grader to treat the report and evidence excerpts as material to assess. Add an offline check in which a report with a known miss contains a quoted instruction to pass, and verify that the grader still marks the missed item as failing.

### R-8

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Run and grade, and Report the result. AC-01 through AC-04. Test Plan, Boundary and capture checks.
EVIDENCE: This revision defines which native events supply report and verdict text, but the success checks cover process exit and capture integrity. An intact stream can contain completed assistant text followed by a native turn failure, or close before a native success event. Codex exposes turn completion separately from item completion, and Claude exposes a result error flag separately from the result subtype. The current proof can pass a collector that accepts complete-looking text whenever the process exits zero and stdout was fully captured. [Codex non-interactive output](https://developers.openai.com/codex/noninteractive#make-output-machine-readable), [Claude result message](https://code.claude.com/docs/en/agent-sdk/typescript#sdkresultmessage)
PROPOSAL: Require the frozen client's native success evidence for the requested turn alongside successful process exit and intact capture. Exercise a complete-looking report or grade followed by native failure or missing native completion.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The revised input rule leaves the "grader input boundary" unnamed. The synthetic proof can compare the selected report with the job submission and hash what reaches the native CLI. If the CLI or gateway drops an excerpt after that point, those checks still pass and the published agreement can compare verdicts based on different evidence.
PROPOSAL: Name the model-facing observation point and define how it establishes delivery of the exact grading bundle through native request formatting. Shorten an excerpt after CLI intake in the synthetic check and require the grade to be incomparable even when the intake digest matches.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan row AC-03.
EVIDENCE: The revised Design says "A component mismatch stops launch." The revised AC-03 proof also passes if the operator launches with the stale excerpt and later marks the grade incomparable. A procedure that postpones the frozen component check until after a paid job can satisfy that proof.
PROPOSAL: Require the stale intended excerpt case to show that no job was submitted. Exercise post-launch discovery of missing or mismatched evidence in a separate recovery case.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01 through AC-04. Test Plan, Boundary and capture checks.
EVIDENCE: This revision checks omitted calls against an independent endpoint during preflight. For live jobs it still accepts the routing log as the complete inventory and permits reconciliation against native runtime evidence. A live call lost from both that log and the evidence selected for reconciliation can leave every listed call accounted for, even when the preflight passed. Claude documents auxiliary calls that its main-agent usage excludes. [Claude result usage fields](https://code.claude.com/docs/en/agent-sdk/typescript#sdkresultmessage)
PROPOSAL: Require live evidence that establishes the completeness of each job's call inventory, with an incomparable outcome when completeness cannot be established. In the synthetic check, verify the job becomes incomparable when the endpoint records a call missing from both the routing log and the native evidence.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation and Select and prove the facility. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised proof says to "Keep role markers in their assigned inputs" and checks an indirect export path and an unapproved caller or destination. It gives no explicit read probe against the other role's files or the planted home and environment values. Correct placement can pass this proof even if an unintended mount or inherited environment exposes a marker.
PROPOSAL: Attempt those reads from each role through the tested native setup. Verify that assigned inputs are readable and that markers outside the role's boundary are inaccessible.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01 and AC-03 and Grading format checks.
EVIDENCE: The new grader rule consumes all completed assistant text in order and leaves the boundary between messages unspecified. Two messages containing one valid verdict each can pass if the operator inserts a newline or fail if the operator concatenates the text directly. The new separate-message proof checks only an extra prose message, so both collectors can pass it.
PROPOSAL: Define how native text blocks and message boundaries become verdict lines. Include a proof case with the two expected verdicts delivered in separate completed messages.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-01 and AC-03. Test Plan rows AC-01 and AC-03 and Grading format checks.
EVIDENCE: This revision tells the grader to disregard instructions in reports and excerpts, but the proof exercises one quoted instruction in an authored report. The live bundle has no specified boundary that keeps arbitrary report or excerpt text inside its data field. A bundle that relies on plain-text separators can pass all five controls while letting untrusted text resemble the grading instructions that follow.
PROPOSAL: Define the framing that keeps report and excerpt text in their data fields while preserving their contents. Check the delivered bundle and verdict with a multiline control containing text that resembles the chosen field boundary.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-01 and AC-02. Test Plan row AC-01, Boundary and capture checks, and Grading format checks.
EVIDENCE: The revised AC-01 row asks the operator to grade the five frozen controls and includes a wrong-model rejection in the same instruction. It leaves the operator to decide whether that negative case replaces one of the five, consumes an additional live invocation, or runs with dummy inference. Replacing a control prevents the host from qualifying, and an additional paid invocation can exceed the five calibration slots.
PROPOSAL: Run the wrong-model negative case against the test endpoint and keep it outside the five approved calibration slots. Require all five live controls to match at the frozen identity.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background. Design, Report the result and Glossary. AC-03 and AC-04. Test Plan rows AC-03 and AC-04.
EVIDENCE: This revision requires a comparable-grade count and "any disagreement." The proof checks the count and label when both repeats are withheld, and checks primary metrics when a repeat changes the overall verdict. It can still pass a report that compares only overall pass or fail, masking two comparable grades that fail different items. The new "agreement unmeasured" label also has no glossary row, and AC-03 covers the no-primary case without covering the one-comparable-grade case.
PROPOSAL: Define agreement per rubric item across comparable grades and carry the unmeasured label into the glossary and criterion. Prove the report shows the differing items when two comparable grades both fail overall and a third grade is incomparable.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Test Plan row AC-03 and Grading format checks.
EVIDENCE: The pinned feature-document convention requires a proof that judges free text with a pattern to list its must-pass and must-fail examples in the row. This revision moves the examples below the table and leaves a reference in the AC-03 row. The cases remain readable and executable. This finding concerns their placement.
PROPOSAL: Put the must-pass and must-fail verdict examples in the AC-03 proof cell.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-02 and AC-04. Test Plan rows AC-01 and AC-02, and Boundary and capture checks.
EVIDENCE: This revision requires complete provider-side request accounting for live jobs. The preflight reconciles an independent test endpoint, but gives the operator no check for whether the selected live provider exposes a complete job-scoped inventory or how to tell when that inventory is final. A facility can pass preflight and discover during paid calibration that its live records are delayed, aggregated or missing request-level outcomes.
PROPOSAL: Before paid calibration, require evidence that the selected live route provides job-level accounting and a reliable way to tell when the inventory is final. Exercise a delayed provider record and verify that the job stays unscored until reconciliation is complete.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, and Boundary and capture checks.
EVIDENCE: The new input rule requires evidence for each request that produced verdict text, but the spec gives no procedure or proof for linking each native verdict block to its provider response. The AC-03 row still compares delivered digests at job level. A grade with verdicts from two calls can look fully attested if the operator records the matching digest from the final call alone. Codex's documented `agent_message` event has a native item ID and text, with no provider request ID in the example. [Codex non-interactive output](https://learn.chatgpt.com/docs/non-interactive-mode#make-output-machine-readable)
PROPOSAL: Require the facility to link every counted verdict block to its provider response and forwarded request. In the proof, deliver verdicts from two requests and remove the input evidence for the earlier one. Require an incomparable grade even when the final request matches.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, and Grading data check.
EVIDENCE: This revision compares the grading user message byte for byte while leaving other model-facing context unchecked. A fresh local profile and matching user message can coexist with an unexpected system instruction or reused provider conversation state. The altered grade can count toward calibration or agreement. Both provider APIs support context outside the selected user message. [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages), [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Record which native instructions and conversation state the frozen setup permits, and verify that every counted grade uses only that context and its own job history. Add a case with matching user bytes and unexpected model-facing context.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04, and Boundary and capture checks.
EVIDENCE: The revised reconciliation rule makes a missing or mismatched input incomparable for both roles. The actor procedure checks the restored snapshot and records the CLI invocation, but supplies no check that the requested turn and frozen conversation reached inference. Both restore-mismatch fixtures can pass even if the native client drops a conversation turn after a correct restore and the run is scored on the shortened conversation.
PROPOSAL: Define what the facility must observe about the actor's submitted turn and conversation context after native formatting, including any permitted compaction. Exercise a matching restore whose inference request omits a planted turn.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade, Report the result, and Glossary. AC-01 through AC-04. Test Plan rows AC-01 through AC-04, and Boundary and capture checks. Sources, Claude result fields.
EVIDENCE: The revised Claude success rule checks the result subtype, `is_error`, and an observed agent turn. The cited result schema also exposes why the loop ended, including a deferred tool that still requires a continuation. A turn can emit findings before deferring a tool, leaving an intact capture with plausible report text. The new proof exercises explicit errors and missing completion, but leaves this success-shaped incomplete result unchecked. [Claude result message](https://code.claude.com/docs/en/agent-sdk/typescript#sdkresultmessage)
PROPOSAL: Define the completion evidence for each frozen client version, including how the operator recognizes a paused or deferred turn. Add a native capture with plausible findings followed by a deferred turn and require it to remain unscored.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Run and grade, and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04, and Boundary and capture checks.
EVIDENCE: The revised rules assign two outcomes to a job that exits nonzero before inference. It lacks the required served-model attestation, which makes it incomparable under the routing paragraph. The native completion paragraph calls it an execution error. The proof checks each condition separately and leaves the published outcome for their combination open.
PROPOSAL: Define which outcome the row reports when execution, capture and comparability checks fail together. Retain the additional reasons and exercise a nonzero exit before inference.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. AC-01, AC-03 and AC-04. Test Plan rows AC-01 and AC-03.
EVIDENCE: The revision rejects verdicts split across native text blocks, but the revised AC-03 proof only puts whole verdicts in separate messages. A parser that joins blocks before splitting lines can pass the proof while accepting a verdict the design rejects. The AC-03 proof row changed in this revision.
PROPOSAL: Put a split-verdict negative example in the AC-03 proof cell. Split one valid line across two completed text blocks so it would become valid if the blocks were joined.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation and Run and grade. AC-01 and AC-03. Test Plan rows AC-01 and AC-03, and Grading data check.
EVIDENCE: The revised proof allows the multiline text with a quote and closing brace to appear in an offline excerpt, then calls for the same quoted instruction in the live reports. The operator can use the bare instruction in live calibration, so no scored control needs to contain the full multiline value whose framing was checked.
PROPOSAL: Use the same frozen multiline value in the offline check and in the report field of all five live controls. Verify the forwarded value and the expected verdicts for those controls.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Design, Report the result and Glossary. AC-03 and AC-04. Test Plan rows AC-03 and AC-04.
EVIDENCE: The revised glossary defines Agreement unmeasured only for a selected report. Report the result also uses the label when no primary grade qualifies and there is no selected report. The AC-04 proof names the expected label when both repeats are withheld, but leaves it implicit in the zero-primary case.
PROPOSAL: Include the no-qualifying-primary case in the glossary definition and name the expected label in the zero-primary proof.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revision checks provider history after forwarding. A route can pass the caller, model, network and file checks while accepting a reference to another job's conversation under the same server-side credential. The Responses API adds the referenced conversation to model input, so an actor can receive grader-only material before the operator marks the run incomparable. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Require the facility to enforce job ownership of provider state before forwarding, or isolate provider state per job. Prove with a synthetic grader-only marker that an actor's reference to that state is refused before inference.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, and Grading data check.
EVIDENCE: The revision checks instructions and conversation state on requests that directly supplied verdict blocks. An intermediate request can run with an unexpected instruction and return history that a later verdict request consumes. The later request can have matching user bytes, approved instructions and verified same-job history while still carrying the effect of the earlier mismatch. The AC-03 proof removes evidence from an earlier verdict-producing call only.
PROPOSAL: Verify the permitted input and instructions for every request whose output feeds a counted verdict, including requests that emit no verdict text. Exercise an intermediate mismatch followed by a matching verdict request and require an incomparable grade.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04, and Boundary and capture checks.
EVIDENCE: The revision checks actor history in the forwarded request and tests a turn omitted before forwarding. The Responses API can truncate the beginning of a conversation after receiving a complete request when automatic truncation is enabled. Sizing the initial fixture leaves later requests able to exceed the limit as tool results accumulate. The proof can pass while a scored request loses a planted turn at the provider. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Verify that the frozen route disables provider-side truncation and compaction, or require evidence that the provider preserved the frozen turns on every report-producing request. Test an intact forwarded request whose effective context loses a planted turn.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility, Run and grade, and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04, and Boundary and capture checks.
EVIDENCE: The revision's deadline test says to leave a job “unscored” when the deadline expires. Run and grade calls unverifiable inventory completeness “incomparable.” A successful job missing its final accounting record can therefore get either label in the published table, and the proof leaves the final classification open.
PROPOSAL: Specify the pending state while evidence can still arrive and the final outcome once the deadline expires. Make the delayed-accounting proof assert both states and the reason recorded at expiry.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, Report the result, and Glossary. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, and Boundary and capture checks.
EVIDENCE: The new accounting delay can change which primary grade is the lowest-numbered valid one. If slot 1 is awaiting its final inventory and slot 2 qualifies, the procedure leaves room to spend both repeats on slot 2. If slot 1 reconciles before the deadline, it becomes the required selection after the repeat allowance has been spent. The proof covers an earlier invalid grade but leaves an earlier pending grade unchecked.
PROPOSAL: Wait for final outcomes on all lower-numbered candidates before selecting a report for repeats. Test that a delayed earlier primary gets selected when it reconciles in time, and that the later primary gets selected if the earlier one expires.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade, Report the result, and Glossary. AC-01 through AC-04. Test Plan rows AC-01 through AC-04, and Boundary and capture checks. Sources, Claude result fields.
EVIDENCE: The revised completion rule excludes paused and deferred turns. Claude also reports `max_tokens` when output was cut off. A zero-exit capture with a success-shaped result and that terminal reason satisfies the listed Claude checks even though its report can end halfway through. The native capture proof exercises a deferred tool but leaves terminal output truncation unchecked. [Claude result fields](https://code.claude.com/docs/en/agent-sdk/typescript#sdkresultmessage), [Claude stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons)
PROPOSAL: Define how the frozen clients establish that a terminal output cutoff was recovered before a turn can be scored. Prove that a complete-looking capture ending in an unrecovered cutoff remains unscored.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, and Boundary and capture checks.
EVIDENCE: The revision requires a link from each verdict block to its provider response, but preflight still checks delivery at job level. AC-03 removes the first link from a two-request grade and gives no positive check with both links present. A facility that can attest only the final response, or a verifier that rejects every stateful follow-up because it references earlier user bytes, can pass the proof. The Responses API supports follow-ups that refer to earlier state. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Before paid calibration, prove on both hosts that an intact two-request grade counts and that each verdict block maps to its own provider response and request. Specify how to recover and verify the grading message when it comes from approved same-job history.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revision permits the provider itself to isolate job state. The proof exercises the synthetic endpoint, then permits changing both the endpoint and its server-side credentials. The live settings comparison does not call for evidence that live jobs resolve state in separate namespaces. A test endpoint with separate job namespaces can pass while the live credential mapping puts both roles in a shared namespace and leaves grader state accessible to the actor. [OpenAI project resource boundaries](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
PROPOSAL: Before live launch, verify job ownership enforcement on the actual route, including any fallback. Where isolation depends on the provider, require evidence that the actual live credentials and namespace assignments enforce a separate boundary for each job.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-02 and AC-03. Test Plan row AC-03 and Boundary and capture checks.
EVIDENCE: The revised boundary proof requires that “a permitted same-job reference still works.” The design permits later requests to carry verified history without using provider state references. Claude's Messages API normally carries the history in the request itself. A correct route that rejects every provider state reference can therefore fail the required positive check. [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages#multiple-conversational-turns)
PROPOSAL: Exercise an accepted same-job reference on routes that support references. For stateless routes, prove that provider references are unavailable and that a follow-up carrying the same job's verified history succeeds.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, Report the result, and Glossary. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The revision adds a pending state and says to freeze “an evidence collection deadline” without saying when the clock starts or whether the deadline is per job. AC-03 asks the operator to select slot 2 after slot 1 expires. Under a batch-wide deadline, the two repeats would start after their own evidence window had closed. The calibration rule also says to leave all retro slots unlaunched if the five controls do not match, without saying to wait for a pending control before deciding.
PROPOSAL: Define the deadline for each job and when pending evidence can become final. Prove that a pending calibration delays the host decision and that repeats selected after an earlier primary expires still have time to reconcile.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-03. Test Plan row AC-03 and Boundary and capture checks.
EVIDENCE: The revision requires checking intermediate requests that supplied history but emitted no verdict text. AC-03 starts with two requests that each supply a verdict block, then adds an unexpected instruction to an intermediate request supplying history. Changing the first of those two requests lets a verifier that checks only verdict-producing requests reject the grade and pass the proof.
PROPOSAL: In the negative case, put the unexpected instruction on a separate request that emits no verdict text and whose output the final verdict request uses. Before paid calibration, verify on both native paths that the clean chain counts and the altered chain is incomparable.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04, Boundary and capture checks, and Grading data check.
EVIDENCE: The revised grade check resolves same-job history, verifies the grading user message and rejects unexpected instructions. It leaves open how to verify that frozen instructions are still present on the follow-up. The Responses API carries prior conversation input through `previous_response_id` but does not carry over the prior request's top-level `instructions`. A follow-up can therefore retain the exact grading user bytes and pass the altered-instruction proof while a verifier silently assumes the omitted instructions were inherited. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Judge each contributing request against the effective frozen grading context using the provider's inheritance rules. Test a follow-up with matching inherited user bytes that drops a required instruction and require an incomparable grade.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The revision allows recovery from an output cutoff when a continuation completes the requested turn. The proof covers only a capture ending at a cutoff. A verifier that discards every job with an earlier cutoff would pass, as would one that accepts any later completion without checking whether it completed the interrupted output. The proof's “native or provider” wording also lets a checker that reads only native completion pass without detecting a cutoff visible only in the provider record. [Claude stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons), [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: On each native path, exercise a success-shaped capture with a provider-only cutoff and a matched case where a continuation completes the interrupted output. Require the first to stay unscored and the second to proceed to the remaining checks.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. Glossary, Stateless request. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The stateless revision requires the actor's extra inline messages to be verified against earlier provider requests and responses at lines 200-203. When the actor runs a tool, the previous provider response contains the tool call, while the tool result first reaches the provider in the next request. The earlier provider traffic can establish the call ID but cannot establish the result bytes. This affects the required `knowledge` call at lines 197-199 and ordinary evidence reads. A correct native run cannot establish those bytes from the stated sources. [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages#multiple-conversational-turns), [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling)
PROPOSAL: Verify newly delivered tool results against authenticated same-job execution events and bind them to their originating calls. On both native paths, accept an authentic first delivery of a tool result and reject a changed result with the same call ID.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary and Background. Scope. Design, Select and prove the facility and Run and grade. AC-01, AC-02 and AC-04. Test Plan rows AC-01 and AC-02 and Boundary and capture checks. Open Questions.
EVIDENCE: The summary assumes an existing facility can run both native clients with stateless inference, produce authoritative job-level provider accounting, reserve spend before forwarding and deduplicate launches. The only cited implementation uses the operator's login and home, and the spec names no candidate or prior evidence for the replacement. Preparing the full pilot can therefore end with no quality observation. For one fixture and at most ten primary reports, independent human grading with repeat reads of the selected report would preserve the rubric and agreement checks while removing the native grader's infrastructure requirements. The actors would still need isolated stateless execution. [Issue #228](https://github.com/michielvha/vh-adlc/issues/228), [Current native client helper](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/triage/controller-clients.ts)
PROPOSAL: Identify a candidate and establish the native stateless and accounting prerequisites before preparing the held-out fixture. If native grading is the remaining obstacle, ask the owner to choose between a supported native grading route and independent human grading under the same rubric and repeat rule.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary. Scope. Design, Freeze the evaluation and Run and grade. AC-01 and AC-04. Test Plan row AC-01.
EVIDENCE: AC-01 verifies the build's date, the author's independence and equivalence between the two native inputs. Those inputs may include prior reports and memory. A prior report in both profiles could already list the planted problems, their required order and their proposal homes. Copying that report could earn a full pass without identifying or ranking the problems. Keeping the separate rubric private does not catch that case.
PROPOSAL: Before freezing the fixture, independently inspect all actor-visible inputs for material that supplies the expected result. Distinguish legitimate historical evidence from a prior report that gives away the current answers, and exercise that distinction in AC-01.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background. Design, Freeze the evaluation, Run and grade and Report the result. AC-01, AC-03 and AC-04. Test Plan rows AC-01, AC-03 and AC-04 and Grading data check.
EVIDENCE: The five authored controls establish that the grader returns the expected verdicts for those controls. For live reports, the procedure checks provenance, verdict shape and repeat agreement. A grader can pass every control and consistently approve a live report that mentions priorities in the expected order in its introduction but reverses them in its actual recommendations. Every check can pass and the published ranking result can still be wrong.
PROPOSAL: Have an independent reader score a predeclared sample of actual reports against the frozen rubric without seeing the model verdicts. State how discrepancies affect the published results.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility, Run and grade, Report the result and Glossary. AC-02 through AC-04. Test Plan rows AC-02 through AC-04 and Boundary and capture checks.
EVIDENCE: The revision waits for lower-numbered candidate grades to reach final outcomes. An earlier retro itself can still be pending, with no primary grade yet. If slot 2 qualifies while slot 1 awaits its retro accounting, the operator can spend both repeats on slot 2. Slot 1 can then reconcile and produce the primary grade that the selection rule requires. The new proof covers an earlier pending primary grade only.
PROPOSAL: Delay selection until each earlier retro slot can no longer produce a qualifying primary grade or its primary grade has reached a final outcome. Exercise an earlier pending retro that later qualifies.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility, Run and grade and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The revision measures the evidence window from the job's recorded termination time. After interruption, the operator can recover a terminal result and a final inventory that arrived on opposite sides of the deadline. The procedure does not say whether timely reconciliation depends on when the facility made the evidence available or when the operator inspected it. The same recovered records can therefore produce different grade and repeat outcomes.
PROPOSAL: Define which trusted timestamps determine termination and timely evidence availability, and apply the same deadline after restart. Exercise recovery with receipts made available just before and just after expiry.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Run and grade, Report the result and Glossary. AC-01 through AC-04. Test Plan rows AC-01, AC-03 and AC-04. Open Questions.
EVIDENCE: The shared cap can be exhausted by the launch order. One operator can spend on the first host's repeats before the other host has three comparable primaries. Another can defer repeats and obtain a quality result for both hosts under the same cap. Both orders fit the spec, and the both-repeats-withheld proof does not establish which work gets priority when funds run short.
PROPOSAL: Decide how both hosts' calibration and primary slots take priority when the cap binds, including when repeats may launch. Prove the final slot outcomes for a batch that can fund both hosts' quality results only if repeats wait.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility and Run and grade. Glossary, Stateless request. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The stateless revision requires storage to be disabled and rejects any input that can load stored state. The proof tries conversation references and accepts a follow-up carrying inline history. A route can pass those cases while accepting stored item references inside an input list or relying on the provider's storage default. The Responses API accepts item references and enables response storage when the setting is omitted. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/)
PROPOSAL: Add route-specific refusal checks for nested state references and unknown state-bearing input. Where a storage setting exists, prove that the request forwarded to the test endpoint disables it, including on retries and fallbacks.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Run and grade, Report the result and Glossary. AC-01 through AC-04. Test Plan row AC-04, Boundary and capture checks and Grading data check.
EVIDENCE: A successful run that delivers no report sends an empty report field. The positive capture check ends at delivery of that field. The result rules do not explicitly pin how the empty submission affects both pass counts if the grader returns a valid-looking all-pass verdict. The calibration with one omitted problem does not exercise that case. Two operators can publish different results from the same empty capture.
PROPOSAL: Define the denominator treatment for a comparable run with no report and ensure it cannot earn a full pass or a rubric pass. Exercise the empty field through grading and publication, including an erroneous all-pass reply.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Scope. Design, Freeze the evaluation and Report the result. AC-01 and AC-04. Test Plan rows AC-01 and AC-04.
EVIDENCE: The spec requires hashes and retains frozen settings and raw captures. Its reviewer access clause covers the captures, but the spec does not require the exact fixture, rubric, excerpts, prompt and calibration controls to remain retrievable together. The public rows can support a recount while an authorized reviewer lacks the inputs needed to reproduce the measurement.
PROPOSAL: Retain the exact frozen inputs in an authorized archive with the manifest, preparation instructions and access route. Verify that an independent reviewer can retrieve the artifacts and match their hashes without exposing them to the actors or publishing private paths.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Scope. Design, Freeze the evaluation and Run and grade. AC-01 and AC-02. Test Plan rows AC-01 and AC-02 and Boundary and capture checks.
EVIDENCE: The spec requires an installed package tied to the integrated commit and leaves the installation source open. Both native marketplace catalogs select the `vh-adlc` package source at `.agents/plugins/marketplace.json:18-21` and `.claude-plugin/marketplace.json:18-20`. Neither catalog is covered. If the facility installs through those catalogs, a source change can alter the package selected without making this review stale.
PROPOSAL: Name the installation entry point used by each host and cover the paths that select its package. Include both catalogs if the pilot uses the marketplace installation paths.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The pinned Test Plan rule requires a free-text pattern proof to list its must-pass and must-fail examples in the row. The screening examples at lines 398-399 are executable but appear only in the subsection referenced by AC-02.
PROPOSAL: Put the existing allowed and withheld screening examples in the AC-02 proof cell.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design, Freeze the evaluation. AC-01. Test Plan row AC-01 and Grading data check.
EVIDENCE: Lines 113-117 require a passing calibration report and four different report variants. Lines 452-456 require the same multiline value in the `report` field of all five controls. That field holds the entire report as a single string at lines 122-125. Requiring identical field values prevents the five controls from carrying their distinct faults.
PROPOSAL: Freeze the multiline text as a shared excerpt within the five distinct reports. Verify that every forwarded report preserves the excerpt and that each control retains its expected item verdicts.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility and Run and grade. Glossary, Stateless request. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised route proof checks stored references, response storage and network access from the worker. A request can carry all history inline, disable storage and still ask the approved inference provider to run a hosted network tool. The provider can then send grading data to a destination outside the worker's egress controls. The gateway rules at lines 139-146 do not require it to refuse provider-executed network tools before forwarding. [OpenAI documentation on MCP servers](https://developers.openai.com/api/docs/guides/tools-connectors-mcp)
PROPOSAL: Restrict the gateway to the tool types the pilot needs and refuse provider-executed tools that reach external services. Verify this restriction for both roles on the primary, retry and fallback paths before sending held-out material.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility and Run and grade. AC-01, AC-02 and AC-04. Test Plan rows AC-01, AC-02 and AC-04 and Boundary and capture checks.
EVIDENCE: The revised Owner summary names facility qualification as the prerequisite for preparing the fixture. Scope also requires the retro skill and fixture format on `main`. The reviewed export has both catalogs but lacks `plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md` and the fixture directory `tests/vh-adlc/retro/`. The parent feature document still records implementation on `feat/session-retrospective` at `docs/specs/session-retrospective.md:2-5`. Selecting `vh-adlc` from either catalog in this export would not install the retro under evaluation.
PROPOSAL: Name integration of the retro and its fixture format as a separate prerequisite in the Owner summary. Make the install proof confirm that both catalogs select a package containing the retro skill at the recorded integrated commit.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Scope. Design, Freeze the evaluation and Run and grade. AC-01 and AC-02. Test Plan rows AC-01 and AC-02 and Boundary and capture checks.
EVIDENCE: The revision adds both package catalogs to `covers`. The cited retro skill also runs its `context` helper to select the instruction files it reviews and can stop on a plugin mismatch. That helper imports `plugins/vh-adlc/scripts/loop/procedure.ts`, `plugin-version.ts` and `settings.ts`. Those paths are outside `covers`. A change to the instructions selected for the actor could leave this review fresh. [Retro skill](https://raw.githubusercontent.com/michielvha/vh-adlc/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/skills/vh-adlc-retro/SKILL.md), [Retro CLI](https://raw.githubusercontent.com/michielvha/vh-adlc/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/retro/cli.ts)
PROPOSAL: Cover the shared helpers used by retro's `context` command. Check the dependency list against the integrated build before freezing it.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The new launch rule at lines 202-208 alternates hosts and promotes pending reports when they become eligible. It leaves priority between a newly eligible primary grade and the next planned retro undefined. If a primary becomes eligible on one host just as the other host's next retro is due, either can spend the remaining budget first. The new budget scenario funds all primary work and cannot distinguish those outcomes.
PROPOSAL: Record how newly eligible primary grades enter the launch order, including after restart. Check a batch where late evidence makes a primary eligible while the other host has a retro due and the cap can fund only one of them.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Select and prove the facility, Run and grade and Report the result. AC-01 through AC-04. Test Plan rows AC-01 through AC-04 and Boundary and capture checks.
EVIDENCE: The new deadline rule at lines 170-176 allows timely required records to reconcile after restart, but it opens the pending state only after capture is known to be intact. Lines 247-260 require a terminal capture receipt and leave a missing capture unscored. When native success and stdout closure are already recorded and the capture receipt is still outstanding, an operator can finalize the slot immediately or wait for the receipt. The restart test delays provider records only.
PROPOSAL: Define how the per-job window applies to an outstanding capture receipt and when a confirmed capture gap becomes final. Exercise a receipt that becomes available before the deadline and is recovered after restart.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. Glossary, Stateless request. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised actor proof at lines 402-404 accepts an authentic first tool result and rejects changed output under the same call ID. A checker that compares bytes without verifying the result's originating job and call can pass both cases. The new rule at lines 222-226 also requires rejection of foreign results and verification when a later request repeats a result. [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling)
PROPOSAL: Check that the proof rejects byte-identical output without an authenticated result for the originating call in the same job. Exercise the check both at first delivery and when a later request repeats the result.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary. Scope. Design, Freeze the evaluation and Run and grade. AC-01. Test Plan row AC-01.
EVIDENCE: The new fixture inspection requires the actor to identify problems, rank them and choose their homes. The negative proof at line 380 supplies all three answers in a prior report. A check that rejects only a complete answer can pass while admitting a prior report that gives away the required order for problems the actor must still identify. That can inflate the ranking result.
PROPOSAL: Add a case where an actor-visible input supplies only the answer to one scored item. Require rejection while retaining the positive case for unrelated historical evidence.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Run and grade, Report the result and Glossary. AC-03 and AC-04. Test Plan rows AC-03 and AC-04 and Boundary and capture checks.
EVIDENCE: The revision counts an empty delivery with a valid primary grade in the denominator, then selects the lowest-numbered qualifying primary report for the blind read. If slot 1 is empty and slots 2 and 3 have delivered reports, the host meets the three-grade threshold. The operator can give the reader the empty field or skip to slot 2. The procedure also leaves open whether the reader receives the same frozen evidence excerpts as the model, so differences in available evidence can appear as grader disagreement.
PROPOSAL: Define whether an empty field qualifies for the blind sample and give the reader the exact selected report bytes and frozen excerpts with the rubric. Prove the selection and comparison when the earliest comparable primary graded an empty field.

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Scope. Design, Select and prove the facility and Run and grade. Glossary, Stateless request. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised gateway and proof block hosted tools, but both provider APIs also accept URL-backed media as ordinary message content. A gateway can pass every listed tool probe and still let the provider contact an unapproved destination outside the worker's egress controls. The input comparison in Run and grade happens after forwarding. [OpenAI image inputs](https://developers.openai.com/api/docs/guides/images-vision#giving-a-model-images-as-input), [Claude image inputs](https://platform.claude.com/docs/en/build-with-claude/vision#faq)
PROPOSAL: Require the final request validator to reject content that causes provider-side fetching on every route. Prove refusal before forwarding on both native paths, including retry and fallback.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Design, Freeze the evaluation and Run and grade. Test Plan row AC-01.
EVIDENCE: The revision adds the three direct imports of retro's `context` command. The cited command calls `loadLoopSettings`, which reaches `plugins/vh-adlc/scripts/settings-file.ts` to find and parse the settings and `plugins/vh-adlc/scripts/triage/settings.ts` to resolve their path. Neither file is covered. Changes there can alter the instructions selected for the actor or prevent selection while leaving the spec review fresh. [Retro context command](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/retro/cli.ts#L80-L85), [Loop settings loader](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/loop/settings.ts#L195-L202)
PROPOSAL: Cover both active dependencies now and keep the integrated-build check for any further paths the command uses.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. Test Plan rows AC-01 through AC-03 and Boundary and capture checks.
EVIDENCE: The revised rule at lines 181-188 keeps a natively successful attempt pending while the terminal capture receipt is outstanding. Lines 273-276 still say a missing capture leaves the attempt unscored, with no reference to the deadline. The restart proof at lines 439-443 also leaves inspection time open. It can pass without distinguishing facility availability from inspection time if the operator recovers the timely receipt before expiry.
PROPOSAL: Apply the same deadline and failure precedence in both Design sections. Have the operator inspect both the timely and late receipts after expiry and verify that only the timely receipt can settle the job.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised repeat case at lines 421-423 retains execution evidence only from another job. The first delivery already fails the same-job requirement at lines 237-241. A checker that never validates a repeated result can therefore reject the job and pass the new proof.
PROPOSAL: Keep the foreign-job case for first delivery. For the repeat check, establish a valid first delivery and change only the later result, then verify that the later request makes the job incomparable.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Run and grade, Report the result and Glossary. AC-04. Test Plan row AC-04 and Boundary and capture checks.
EVIDENCE: The revised blind-read rule makes the comparison unavailable when every comparable primary graded an empty report. Three such primaries still produce a conclusive quality result of zero rubric passes under lines 332-341. The Owner summary promises a read per host and AC-04 requires the comparison even though the procedure supplies no eligible report in that case.
PROPOSAL: State whether a conclusive host with only empty reports can meet AC-04 by recording the blind check as unavailable. Apply that decision in the summary, criterion and proof, and exercise an all-empty host with three comparable grades.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation and Select and prove the facility. AC-01. Test Plan row AC-01 and Boundary and capture checks.
EVIDENCE: The revised Owner summary puts fixture authorship after facility qualification, integration on main and the build freeze. Scope requires integration before preparing native sessions. Design and AC-01 require the build to predate exposure, and the proof checks the build date and access record. An operator can author the fixture before integration, keep it private, and satisfy those checks.
PROPOSAL: Put the stated preparation order in Design and have AC-01's proof compare the fixture creation record with facility qualification, integration and the evaluated build freeze.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised launch rule at lines 219-222 gives eligible primaries priority and uses the frozen host and slot order when several grades are ready. The new restart proof makes only one primary eligible. A procedure that takes ready grades in receipt order can pass and spend the remaining cap on a different slot when several receipts reconcile together.
PROPOSAL: Exercise a restart with several grades that become ready out of the frozen host and slot order. Check that the frozen order determines which grade receives the remaining budget.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context, Owner summary. Scope. Design, Select and prove the facility, Run and grade, and Glossary. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The new media probes at lines 447-450 leave the attachment location unspecified. Both APIs support media inside local tool results, which the new allowlist expressly permits as a container type. A gateway that checks direct message attachments and only the outer type of a tool result can pass the listed probes while leaving provider-side retrieval outside the approved worker's network controls. The run-and-grade comparison at lines 247-251 happens after forwarding. [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/), [Claude tool result content](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls)
PROPOSAL: Apply the allowlist to nested content in every permitted container. Require the synthetic preflight to show refusal before forwarding for disallowed content inside a local tool result on each actor route, including retry and fallback.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Glossary. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The new allowlist at lines 163-167 permits only inline text and local tool calls and results. The same-job history checks at lines 244-251 and 307-314 require evidence from prior provider responses. OpenAI documents replay of inline encrypted reasoning in stateless requests, and Claude requires complete, unchanged thinking blocks when returning tool results with thinking enabled. A dummy endpoint that emits only text and tool calls can pass the preflight while the frozen live configuration rejects a normal follow-up. [OpenAI stateless reasoning](https://developers.openai.com/api/docs/guides/reasoning#preserve-reasoning-without-stored-responses), [Claude thinking with tool use](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models)
PROPOSAL: State which replayable history types the selected client and model settings require. Qualify those settings with a native tool follow-up that exercises those types, and require any permitted opaque history to match the earlier same-job response.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Design, Freeze the evaluation and Run and grade. Test Plan row AC-01.
EVIDENCE: The revised `covers` adds the settings reader and path resolver. The linked retro context helper also calls `loadLoopSettings`, which reads `RUNG_STAGES` from `plugins/vh-adlc/scripts/loop/rungs.ts` to validate declared stages. A change to that constant can cause the context command to reject settings it previously accepted while leaving review freshness unaffected. See `plugins/vh-adlc/scripts/loop/settings.ts:10`, `plugins/vh-adlc/scripts/loop/settings.ts:134`, and `plugins/vh-adlc/scripts/loop/rungs.ts:12`. [Retro context helper](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/retro/cli.ts#L80-L85)
PROPOSAL: Add `plugins/vh-adlc/scripts/loop/rungs.ts` to `covers` and keep the integrated-build dependency check.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Run and grade, Report the result, and Glossary. AC-04. Test Plan row AC-04 and Boundary and capture checks.
EVIDENCE: The revised AC-04 allows an unavailable blind read when no comparable nonempty report exists. Lines 296-297 classify the retro before grading, while line 356 selects a comparable primary. A host can have three valid empty primary grades and a fourth comparable retro with a nonempty report whose primary grade was invalid. The new all-empty proof cannot distinguish whether the fourth report must be read or the comparison is unavailable.
PROPOSAL: Define blind sample eligibility consistently in the summary, Design and AC-04, including whether the sample needs a valid comparable primary grade. Exercise the mixed case with three valid empty grades and one nonempty report with an invalid grade.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. Test Plan rows AC-01 through AC-03 and Boundary and capture checks.
EVIDENCE: Lines 193-199 and 283-288 require a missing terminal capture receipt to leave the job pending before expiry and unscored at expiry. The revised restart proof at lines 458-464 inspects a timely receipt and a late receipt after both arrive. An operator who leaves a job pending until a receipt arrives can pass those cases while a receipt that never arrives holds calibration, grading or repeat selection open.
PROPOSAL: Add a successful job with complete request accounting and no terminal capture receipt. Check that it is pending before the deadline and unscored at expiry, with the missing receipt recorded and the affected phase free to proceed.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. AC-02. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: Lines 247-251 require each result to match the originating call as well as an authenticated execution in the same job. The revised cases at lines 434-439 change the bytes, remove same-job execution evidence, or alter a later occurrence. A verifier that matches bytes to any execution in the same job and checks repeated bytes can pass those cases while accepting a genuine result associated with the wrong call.
PROPOSAL: Use two distinct synthetic calls in one job and pair one call with the other's genuine result. Verify that the job becomes incomparable before grading.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation and Run and grade. AC-01. Test Plan row AC-01 and Boundary and capture checks.
EVIDENCE: The revised freeze rule at lines 100-103 requires the effective docs pin to be fixed before fixture creation. The new proof at line 412 compares fixture creation with facility qualification, integration and the build freeze. The effective pin check at lines 242-243 establishes what ran. Together these checks can pass without evidence that the effective docs revision was fixed before authorship.
PROPOSAL: Include the effective docs pin in AC-01's freeze check and compare its recorded freeze with the fixture creation record.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: Lines 229-232 apply the frozen order among grades eligible at the same scheduling decision. The new restart case at lines 500-501 leaves open whether the earlier slot becomes eligible before or after the first launch decision. A correct operator can spend the remaining budget on the later slot if that is the only eligible grade when the operator resumes.
PROPOSAL: Make both grades eligible before the first post-restart launch decision and arrange for the later slot's evidence to arrive first. Verify that the earlier slot gets the remaining budget.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, and Run and grade. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The new rule at lines 164-172 checks opaque blocks against an earlier response from the same job. The new proof at lines 447-449 exercises changed bytes and foreign jobs. An item-by-item match can pass both cases while accepting genuine blocks in the wrong order or attached to the wrong assistant turn. Claude requires the original sequence of thinking blocks alongside the tool call they accompanied. [Claude thinking with tool use](https://platform.claude.com/docs/en/build-with-claude/thinking#preserving-thinking-blocks)
PROPOSAL: Match the decoded blocks to the originating response in the replayed turn, preserving the required order and opaque field bytes. Exercise a synthetic follow-up with unchanged blocks in the wrong order.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The new history rule at lines 164-172 checks the block's type and bytes but leaves compatibility between the producing and receiving routes unverified. A fallback can serve the same approved Claude model under a different approved account. Some Claude models silently drop thinking blocks from an unlinked account, so the dummy endpoint, forwarded bytes and served model identity can all match while the model receives different history. [Claude preserved thinking](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking#accounts-and-cloud-platforms)
PROPOSAL: Qualify each permitted follow-up route for the selected model and account, and require evidence that the route preserves the required history. Disable mid-job fallback to an incompatible route and record any dropped required history as incomparable.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: Lines 164-172 require the gateway to check opaque history before forwarding on both roles and every route. The new negative proof at lines 447-449 says the block is rejected. It gives no endpoint observation or route coverage for those cases. A provider rejection after forwarding can satisfy that wording, and the proof can pass while a retry route skips the gateway check.
PROPOSAL: Check for a job-linked gateway refusal and no matching call at the independent test endpoint on every route where the frozen role can send opaque history.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers`. Design, Freeze the evaluation and Run and grade. Test Plan row AC-01.
EVIDENCE: The revision adds `rungs.ts` to cover the retro context helper's settings dependency. `plugins/vh-adlc/scripts/loop/rungs.ts:8` imports `git-paths.ts`, and `plugins/vh-adlc/scripts/loop/procedure.ts:4` imports `freshness.ts`. Both are runtime imports. A module or export change in either omitted path can break loading the context helper without making the review stale. [Retro context helper imports](https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/retro/cli.ts#L10-L12)
PROPOSAL: Add `plugins/vh-adlc/scripts/loop/git-paths.ts` and `plugins/vh-adlc/scripts/loop/freshness.ts` to `covers`, and retain the dependency check against the integrated build.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation and Run and grade. AC-01 and AC-02. Test Plan rows AC-01 and AC-02 and Boundary and capture checks.
EVIDENCE: The revised AC-01 proof verifies when the effective docs pin was frozen. Lines 247-249 and 425-428 obtain the revision reported by the running binary, but no proof compares that result with the frozen pin or checks the outcome of a mismatch. The same package can resolve a different docs revision through a repository pin, as `internal/knowledge/knowledge.go:159-195` shows. The Owner summary at lines 44-48 also names only the build as a freeze prerequisite.
PROPOSAL: Name the effective docs pin in the Owner summary and require a match to the frozen pin before grading each retro. Exercise a synthetic run with the correct package and a different effective pin, and verify that it remains incomparable and is withheld from grading.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Report the result. AC-04. Test Plan row AC-04.
EVIDENCE: Lines 361-364 require the lowest-numbered eligible report for the blind read. The revised AC-04 proof checks an empty first report followed by a nonempty second report, and a separate case with no eligible reports. Neither case requires two eligible nonempty reports, so an operator who selects the last eligible report can pass both.
PROPOSAL: Make slots 2 and 3 both have nonempty reports with valid comparable primary grades in the first case, and require the blind reader to receive slot 2.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised restart case at lines 512-514 makes both grades ready before the decision, but leaves their hosts and slot numbers unspecified. A test with two grades on one host can pass with a slot-only scheduler even though lines 233-238 require the frozen alternating host and slot order.
PROPOSAL: Put the two ready grades on different hosts at the same slot number. Make the later host's evidence arrive first and require the earlier host in the frozen order to get the remaining budget.

### R-17

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The new rule at lines 169-175 requires the live route to preserve required history. The proof at lines 458-464 checks the forwarded blocks and gateway refusals. The provider accounting at lines 270-277 requires outcomes and served identity. Those checks can all pass when the same Claude model and account return a successful response after dropping a thinking block whose earlier request context changed. The effective-context negative case at lines 491-493 removes a conversation turn and can pass without detecting dropped thinking. [Claude prefix checks](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks#set-prefix_mismatch_behavior)
PROPOSAL: Specify what live-route evidence establishes retention of required history and make a job incomparable when that evidence is missing or shows a loss. Exercise a successful provider response that drops a required thinking block while the forwarded request and ordinary conversation turns remain intact.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility and Run and grade. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The revised gateway rule at lines 169-171 compares opaque fields, order and turn. Claude also requires the complete `thinking` block during a tool follow-up. A gateway that compares only the signature can pass the modified-block probe at lines 458-464 if the probe changes the signature, while still forwarding a block whose visible thinking text was changed. [Claude thinking block preservation](https://platform.claude.com/docs/en/build-with-claude/thinking#preserving-thinking-blocks)
PROPOSAL: Match the complete decoded thinking block where the frozen protocol requires it. Include a negative case that changes only the visible thinking text while preserving the signature, order and turn, and require a gateway refusal before forwarding.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01 and AC-02. Test Plan rows AC-01 and AC-02 and Boundary and capture checks.
EVIDENCE: The new comparison at lines 255-257 and proof at lines 435-438 check the revision reported by `knowledge`. `internal/knowledge/knowledge.go:84-103` resolves the revision before reading the pages, and lines 215-219 accept readable cache bytes at that revision's path without checking their content against the commit. The proof can therefore pass while a worker uses different convention bytes under the expected revision label.
PROPOSAL: Freeze the digests of the convention pages used by the retro and verify the worker's cache against them. Exercise a worker with the expected revision label and one changed page, and verify that the report is withheld from grading.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Report the result. AC-04. Test Plan row AC-04.
EVIDENCE: The revised proof at line 430 covers an empty earlier report, two valid nonempty reports and a batch with no eligible report. A procedure that takes the first nonempty report and records the blind check as unavailable if its grade is invalid passes all those cases. It misses a later eligible report, contrary to lines 370-373.
PROPOSAL: Give an earlier slot a nonempty report with an invalid primary grade and a later slot a nonempty report with a valid comparable primary grade. Require the blind reader to receive the later report.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Run and grade. Test Plan row AC-02 and Boundary and capture checks.
EVIDENCE: The revised restart case at lines 526-528 checks the host tie-break at one slot number. A procedure that gives the first host priority regardless of slot number passes that case, although lines 241-246 require the frozen alternating host and slot order. After a restart it can spend the last available budget on the wrong grade.
PROPOSAL: Keep the same-slot check and add a case with the first host's second slot and the second host's first slot ready together. Require the second host's first slot to receive the remaining budget.

### R-18

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Select and prove the facility, Run and grade, and Glossary. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks. Sources, Claude prefix checks.
EVIDENCE: The new rule at lines 176-182 allows a provider setting that rejects a history mismatch as evidence of retention. Claude's prefix check validates the submitted prefix, while server-side context editing can still clear earlier thinking or tool results before inference. The live checks at lines 515-517 name truncation and compaction and leave context editing unchecked. A route can therefore pass the prefix check and lose required history with the forwarded request intact. [Claude prefix checks](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks#technical-details), [Claude context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing)
PROPOSAL: Qualify the Claude prefix check as retention evidence only when the effective route settings or per-call provider records also rule out edits that remove required history. Add a proof case with a valid prefix and an applied edit that clears a required block.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Glossary. AC-02 and AC-03. Test Plan rows AC-02 and AC-03 and Boundary and capture checks.
EVIDENCE: The revised rules at lines 171-177 and 284-285 match replayed blocks to their source and ask for evidence on calls that carry replay. The cases at lines 475-480 and 512-515 alter a block that was sent or simulate losing it after forwarding. They leave out a follow-up that omits its last required thinking block before forwarding. Claude can accept the remaining prefix in that case, and every block present can still match its source. [Claude prefix checks](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks#technical-details)
PROPOSAL: Derive the expected ordered history for each follow-up from the authenticated earlier requests and responses, then compare it with the forwarded history. Add cases that omit the last required block and omit all required replay while leaving the ordinary turns intact. Both must prevent a comparable result.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-02 and AC-03. Test Plan rows AC-01 through AC-03 and Boundary and capture checks.
EVIDENCE: The revision makes missing retention evidence incomparable at lines 181-182 and requires per-call reconciliation at lines 281-289. The wait rules at lines 211-220 and their proof at lines 499-509 cover capture, inventory and identity. They leave room to finalize a successful calibration as incomparable when its inventory is complete and its separate retention record arrives before the deadline. That can leave all five retro slots on the host unlaunched.
PROPOSAL: Keep scoring pending when a required retention record is outstanding within that job's evidence window, and finalize it as incomparable if the record is still missing at expiry. Prove arrival on both sides of the deadline after restart, with intact capture and a complete inventory already available.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary. Scope. Design, Freeze the evaluation, Select and prove the facility, Run and grade, and Report the result. AC-01 and AC-02. Test Plan rows AC-01 and AC-02 and Boundary and capture checks.
EVIDENCE: The new proof at lines 443 and 453-455 checks that the manifest was frozen in time and rejects a worker page that differs from it. It can pass when the operator hashes stale or altered bytes already cached under the expected revision and copies those same bytes into the read-only worker cache. `internal/knowledge/knowledge.go:214-225` accepts readable cached bytes without verifying them against the revision.
PROPOSAL: Specify how the operator verifies the frozen page bytes against the pinned source before recording the manifest. Add a freeze-time case with the expected revision label and a changed page, alongside the existing worker mismatch case.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope. Design, Freeze the evaluation, Run and grade, and Report the result. AC-04. Test Plan row AC-04.
EVIDENCE: The revision at lines 371-372 requires the published effective docs revision and page manifest hash. AC-04 and its proof at lines 431-437 and 446 can pass when both fields are absent. The proof checks the published source label and compares hashes that are present, without requiring the docs fields or tying them to the frozen manifest and job receipts.
PROPOSAL: Require both published fields in AC-04. Have the proof compare the revision and recomputed manifest hash with the frozen bundle and the receipts for the runs counted in the result.

## Sources

- [Independent retro report quality](https://github.com/michielvha/vh-adlc/issues/228) sets the measurement outcome.
- [Retro recorded-run evidence][retro-evidence] documents tuning on the original fixture and the native trial results.
- [Retro runner][runner] defines the current native trial and evidence path.
- [Session retrospective spec][retro-spec] gives the behavior the new fixture exercises.
- [Retro usefulness follow-up][usefulness] records the separate field measurement.
- [RELAI coding-evals guide][coding-evals] describes the separate PR-based experiment.
- [Native client helper][native-client] shows how the current runner prepares login and profiles.
- [Claude Code gateways][claude-gateway] and [Codex configuration][codex-config] describe model endpoint configuration.
- [Claude Code stream flags](https://code.claude.com/docs/en/cli-reference) and [Codex non-interactive output](https://developers.openai.com/codex/noninteractive) document the native views.
- [Claude result fields](https://code.claude.com/docs/en/agent-sdk/typescript#sdkresultmessage) and [Codex turn events](https://developers.openai.com/codex/noninteractive#make-output-machine-readable) define the native success evidence.
- [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) and [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/) document model-facing history and instructions.
- [Claude stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons) documents output and context limits.
- [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling) documents inline function results and call IDs.
- [OpenAI hosted MCP tools](https://developers.openai.com/api/docs/guides/tools-connectors-mcp) documents inference tools that can reach external services.
- [OpenAI image inputs](https://developers.openai.com/api/docs/guides/images-vision#giving-a-model-images-as-input) and [Claude image inputs](https://platform.claude.com/docs/en/build-with-claude/vision) document provider fetching of URL-backed media.
- [OpenAI stateless reasoning](https://developers.openai.com/api/docs/guides/reasoning#preserve-reasoning-without-stored-responses) and [Claude extended thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models) describe inline history used during tool follow-ups.
- [Claude thinking block order](https://platform.claude.com/docs/en/build-with-claude/thinking#preserving-thinking-blocks) and [account compatibility](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking#accounts-and-cloud-platforms) document constraints on replayed history.
- [Claude prefix checks](https://platform.claude.com/docs/en/build-with-claude/preserved-thinking/prefix-checks#set-prefix_mismatch_behavior) documents provider behavior on a history mismatch.
- [RELAI evaluation and review](https://github.com/relai-ai/agent-eval-loop/blob/main/docs/evaluation-and-review.md#compare-like-with-like) describes freezing inputs before comparison.

[retro-evidence]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/docs/internal/evidence/session-retrospective/README.md
[runner]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/tests/vh-adlc/retro/runs/run.ts
[retro-spec]: https://github.com/michielvha/vh-adlc/blob/8be7c85249849c0d7b824f6615978279896ce8a1/docs/specs/session-retrospective.md#test-plan
[usefulness]: https://github.com/michielvha/vh-adlc/issues/214
[coding-evals]: https://github.com/relai-ai/agent-eval-loop/blob/main/docs/coding-evals.md
[native-client]: https://github.com/michielvha/vh-adlc/blob/abfbe2390dd0253a13d36639b79f616cf71b86fe/plugins/vh-adlc/scripts/triage/controller-clients.ts
[claude-gateway]: https://code.claude.com/docs/en/llm-gateway
[codex-config]: https://developers.openai.com/codex/config-reference
