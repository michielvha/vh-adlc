---
title: Backlog pass, 25 December 2026
type: analysis
issue: null
---

# Analysis: what is left in the backlog, and what still needs a document

Read on 2026-12-25 against `69151e75` (origin/main), plugin 0.60.9. The question: before implementation
continues, is there open work that no feature document covers, and which open items are already done, small
enough to fix without a document, or waiting only for the owner?

This is a read-only pass. Nothing was closed, merged or relabelled. Every verdict names what it rests on: a
merged pull request, a feature document and its criterion, a file in the tree, or the issue's own latest
comment. Where a claim was checked by running something, the row says so.

## Summary

88 issues and 6 pull requests are open. 14 feature documents are `planned` and 17 are `in-progress`.

| Verdict | Issues | Meaning |
| --- | ---: | --- |
| Done | 7 | The work is on the default branch, or in a pull request that only waits for a merge. Close after a look. |
| Covered | 15 | A named feature document holds it. No new document is needed. |
| Bounded fix | 22 | One commit or one short task, with a brief below. No document is needed. |
| Needs a spec | 0 | No document covers it and it is too large or too risky for a brief. After this pass one draft was written, for [#80](https://github.com/michielvha/vh-adlc/issues/80). |
| Needs the owner | 25 | A hands-on check, a decision between named options, or a "not now" that only the owner can give. |
| Close | 14 | Overtaken, delivered, parked with its parent, or an accepted limit with no planned work. |
| Keep | 5 | A ledger, a recorded verdict or deferred research. No work attached. |

What this means for the question:

1. **Almost nothing is unspecified.** One issue needed a document, usage measurement
   ([#80](https://github.com/michielvha/vh-adlc/issues/80)); it is measured and drafted now. Wording-only
   corrections ([#169](https://github.com/michielvha/vh-adlc/issues/169)) need a decision and three
   sentences, not a document. The review-route issues are bounded fixes that belong in one batch.
2. **A quarter of the backlog is waiting on the owner, not on work.** Seven of those are hands-on GUI,
   device or account checks from October to December that nothing depends on. One decision on the supported
   hosts ([#3](https://github.com/michielvha/vh-adlc/issues/3)) settles three issues.
3. **21 issues can close now** (Done and Close), which is a quarter of the list.
4. **Five in-progress documents are finished work that cannot change status.** Their pull requests merged
   and every task is ticked. They wait for
   [landed-feature-completion](../../specs/landed-feature-completion.md), which is itself claimed and has no
   task done.
5. **Four in-progress documents are being built on branches that are not on origin**
   ([scratch-placement](../../specs/scratch-placement.md),
   [unattended-workstream-dispatch](../../specs/unattended-workstream-dispatch.md),
   [landed-feature-completion](../../specs/landed-feature-completion.md) and
   [native-upgrade-recovery-rehearsal](../../specs/native-upgrade-recovery-rehearsal.md)). A session on
   another host cannot continue them.

## Open issues

| Issue | Title | Verdict | Evidence and next step |
| --- | --- | --- | --- |
| [#3](https://github.com/michielvha/vh-adlc/issues/3) | vh-adlc: prove the GUI hosts for AC-02 (desktop app, VS Code extens... | Needs the owner | Hands-on GUI checks from October. The README lists the three hosts as unsupported until they pass, so nothing is promised wrongly. Either the owner runs the checks or narrows the v1 hosts, which closes it together with [#33](https://github.com/michielvha/vh-adlc/issues/33). |
| [#25](https://github.com/michielvha/vh-adlc/issues/25) | Portable auth-refresh: desktop GUI acceptance on macOS | Needs the owner | Only the desktop check on the Mac is left. The third task in the issue, publishing a stable v0.2.0, is overtaken: the marketplace pins v0.3.0 since [#324](https://github.com/michielvha/vh-adlc/pull/324). [portable-auth-refresh](../../specs/portable-auth-refresh.md) stays in progress for T5. |
| [#33](https://github.com/michielvha/vh-adlc/issues/33) | Verify shared triage discovery in Codex desktop and VS Code Local | Needs the owner | Hands-on GUI discovery checks, deferred on 2026-10-26. Same decision as [#3](https://github.com/michielvha/vh-adlc/issues/3). |
| [#52](https://github.com/michielvha/vh-adlc/issues/52) | Explore evidence-based observability and continuous improvement for... | Needs the owner | An exploration with no accepted scope. The retrospective and its adoption tracking shipped since ([#101](https://github.com/michielvha/vh-adlc/issues/101) and [#220](https://github.com/michielvha/vh-adlc/issues/220) are closed). The measurable part, usage per role and per workflow, moves into the usage document proposed below. Recommend closing this in favour of that document and [#283](https://github.com/michielvha/vh-adlc/issues/283). |
| [#71](https://github.com/michielvha/vh-adlc/issues/71) | Add the paseo-hosts plugin for Paseo server onboarding | Close | [#94](https://github.com/michielvha/vh-adlc/pull/94) merged on 2026-11-16 and [paseo-hosts](../../specs/paseo-hosts.md) is complete. Only AC-12 is left and [#77](https://github.com/michielvha/vh-adlc/issues/77) tracks it. |
| [#77](https://github.com/michielvha/vh-adlc/issues/77) | paseo-hosts: check the marketplace install after merge (AC-12) | Needs the owner | A marketplace install in two hosts on the operator host, then one agent request. About ten minutes of hands-on work, or one authorised session on that host. |
| [#80](https://github.com/michielvha/vh-adlc/issues/80) | Measure where vh-adlc sessions spend tokens before adopting terse output | Covered | Measured in [where sessions spend their tokens](session-usage-2026-12-25.md): 97 percent of tokens are cache reads, and the procedure text is under 2 percent of what sessions carry. [session-context-rules](../../specs/session-context-rules.md) is the draft that follows from it. |
| [#85](https://github.com/michielvha/vh-adlc/issues/85) | Prove the shared loop's agent-run criteria in live sessions after i... | Needs the owner | The live run of 2026-11-16 proved AC-02, AC-03 and AC-14, and AC-08 and AC-12 for the commands it used. AC-07, AC-17 and AC-18 are not proven. Recommend the owner accepts the three as residuals that stay with the adopter and closes this. |
| [#100](https://github.com/michielvha/vh-adlc/issues/100) | Agent document writing: pinned guide and trial-gated skill rewrites | Needs the owner | [agent-document-writing](../../specs/agent-document-writing.md) is still a draft. Its Codex trial finished on 2026-12-21: the median saving was 12.2 percent against a threshold of 15 percent, and the spread between baseline runs was larger than the saving. The Claude Code arm never ran. Recommend abandoning the rewrite and keeping the pinned guide, which already exists in the conventions. |
| [#118](https://github.com/michielvha/vh-adlc/issues/118) | Explore a review queue and PR demos from verification runs | Needs the owner | No accepted scope. [pr-visual-record](../../specs/pr-visual-record.md) is a cut-down draft of its first stage and waits for a review. Not now. |
| [#145](https://github.com/michielvha/vh-adlc/issues/145) | feat(spec): keep shared append-only files out of covers so other se... | Covered | [document-landing](../../specs/document-landing.md), AC-05: the spec skill's covers step excludes shared generated and append-only files. The optional lint warning is not in any document and can be dropped. |
| [#150](https://github.com/michielvha/vh-adlc/issues/150) | fix(host): don't hold read-only reviews on the CPU load limit | Bounded fix | Not done: `scripts/host/capacity.sh` has one load limit and `references/loop.md` does not say which work it gates. Brief below. |
| [#158](https://github.com/michielvha/vh-adlc/issues/158) | Website release check: opt-in Firefox runner | Close | Its parent, [website-release-check](../../specs/website-release-check.md), has been parked since 2026-11-23. Close it and reopen it with the parent. |
| [#163](https://github.com/michielvha/vh-adlc/issues/163) | remote-gui: TestRealReusableProfileCookieSetBeforeStop lost a cooki... | Bounded fix | A real flake: seen again on 2026-12-23 at load 0.72, inside the load the test guarantees. Cause unknown. Brief below: diagnose first. |
| [#168](https://github.com/michielvha/vh-adlc/issues/168) | feat(seo): measured SEO change loop on the SEO assessment | Needs the owner | The `blocked` label is stale: its prerequisite merged in [#76](https://github.com/michielvha/vh-adlc/pull/76). The owner settled the metric on 2026-12-12. It needs a document, and it needs Search Console access that only the owner can give. Not now, unless the owner wants SEO work ahead of the loop. |
| [#169](https://github.com/michielvha/vh-adlc/issues/169) | Accept wording-only corrections to normative sections without a new review round | Needs the owner | No document needed. The issue's own design lets the session that wants the change declare it harmless, which no gate can check. A three-sentence rule does the same work without touching a gate; it needs the owner's yes because it adds an exception to "never edit the accepted text". Brief and options below. |
| [#170](https://github.com/michielvha/vh-adlc/issues/170) | Test-value audit: measure what each test costs and proves, and prop... | Close | The audit ran here in two phases ([#231](https://github.com/michielvha/vh-adlc/pull/231) and its follow-ups) and its report is `docs/internal/analysis/test-value-audit.md`. The continuous operation the title asks for was never specified. Close this; [#230](https://github.com/michielvha/vh-adlc/issues/230) and [#223](https://github.com/michielvha/vh-adlc/issues/223) hold what is left. The `blocked` label is stale. |
| [#172](https://github.com/michielvha/vh-adlc/issues/172) | Finish the proportional review Codex replay when usage returns | Close | The owner recorded on 2026-11-28 that no fix is planned for D-17, D-18 and D-19. `docs/internal/analysis/proportional-review-label-losses.md` holds the findings. An issue with no planned work can close with that link. |
| [#176](https://github.com/michielvha/vh-adlc/issues/176) | Explore broader host portability and lower-friction adoption (inclu... | Needs the owner | Exploration, labelled needs-decision. [conventions-source](../../specs/conventions-source.md) removes the largest adoption obstacle it names. Not now. |
| [#177](https://github.com/michielvha/vh-adlc/issues/177) | Investigate optional upstream product discovery before feature specs | Needs the owner | Exploration, labelled needs-decision. Not now. |
| [#179](https://github.com/michielvha/vh-adlc/issues/179) | Workstream: in-flight features on the Mac (blog visual reading, rem... | Keep | A workstream ledger, not a work item. Its body is 218 KB, which every session that reads it pays for. When that workstream ends, close it and start a new ledger for the next one. |
| [#183](https://github.com/michielvha/vh-adlc/issues/183) | Binary spec: say that record matching ignores trailing spaces and tabs | Bounded fix | One sentence. The binary spec is complete, so put the sentence in `docs/reference/cli.md` under `lint` instead of in a reviewed Design section. Brief below. |
| [#185](https://github.com/michielvha/vh-adlc/issues/185) | Retro: review saved session transcripts (option B, after v1) | Needs the owner | Deferred by the owner until the retro has run for a while. The usage document below needs the same transcript reading, so decide it after that. |
| [#188](https://github.com/michielvha/vh-adlc/issues/188) | remote-gui: phone e2e drops a typed combining accent (U+0301) on Ch... | Close | Its cause, the combining accent missing from the keyboard map, is removed by [#447](https://github.com/michielvha/vh-adlc/pull/447). The emoji loss and the later-step failures are tracked in [#243](https://github.com/michielvha/vh-adlc/issues/243) and [#278](https://github.com/michielvha/vh-adlc/issues/278). |
| [#191](https://github.com/michielvha/vh-adlc/issues/191) | Orchestration: say whether a relayed, recorded owner answer counts... | Covered | [orchestration-relay-and-stop-rules](../../specs/orchestration-relay-and-stop-rules.md), accepted with question 1 answered. |
| [#195](https://github.com/michielvha/vh-adlc/issues/195) | macOS review boundary: residuals from Codex implementation review R... | Bounded fix | Four edge cases in the macOS review boundary, each with a known fix shape. Brief below. Needs a Mac. |
| [#204](https://github.com/michielvha/vh-adlc/issues/204) | Blog visual reading: follow-ups from Codex review R-51 (long text-o... | Covered | [blog-image-gaps-and-owner-edits](../../specs/blog-image-gaps-and-owner-edits.md) covers F-04 and F-05 and is built on its branch. F-03, F-11 and F-12 are in no document; recommend dropping them when this closes. |
| [#205](https://github.com/michielvha/vh-adlc/issues/205) | Review route: add a maintenance-review kind so bounded maintenance... | Covered | [maintenance-reviewer-role](../../specs/maintenance-reviewer-role.md), accepted, tasks not written yet. Finding F-13 of [#438](https://github.com/michielvha/vh-adlc/issues/438) waits for it. |
| [#214](https://github.com/michielvha/vh-adlc/issues/214) | Retro: measure whether vh-adlc-retro is actually useful, and improv... | Needs the owner | Adoption tracking shipped with [#220](https://github.com/michielvha/vh-adlc/issues/220). What is left is reading the saved records after some weeks of use, which is an owner-triggered task and needs no document. |
| [#223](https://github.com/michielvha/vh-adlc/issues/223) | Make the macOS plugin-checker suite stable enough to compare two trees | Covered | In effect by [docs-drift-reduction](../../specs/docs-drift-reduction.md): the unstable tests are docs-drift journeys, and that feature removes the publication and recovery code they exercise. Measure again after it lands, then close or reopen. |
| [#224](https://github.com/michielvha/vh-adlc/issues/224) | Orchestration: a 'status' request gives a full overview (Work / Sta... | Bounded fix | Mostly present: `references/orchestrate.md` ends every status pass with one table of every sub-session and open owner question, and an explicit status request receives it. Missing is the Work and State layout by feature. Brief below, or close as good enough. |
| [#225](https://github.com/michielvha/vh-adlc/issues/225) | 0.x products: breaking changes need a changelog entry, never an ins... | Done | In the tree: the reviewer agent, the spec skill (Start) and `references/orchestrate.md` all apply the 0.x rule, and `AGENTS.md` carries the changelog sentence. The shared conventions page does not have it; that belongs to the conventions repository. |
| [#228](https://github.com/michielvha/vh-adlc/issues/228) | Independent measure of retro report quality | Covered | [retro-report-quality](../../specs/retro-report-quality.md), accepted, five tasks. |
| [#230](https://github.com/michielvha/vh-adlc/issues/230) | docs-drift tests still over the medium time budgets after test-valu... | Covered | In effect by [docs-drift-reduction](../../specs/docs-drift-reduction.md), as for [#223](https://github.com/michielvha/vh-adlc/issues/223). Measure again after it lands. |
| [#232](https://github.com/michielvha/vh-adlc/issues/232) | Tighten five harness checks in the blog visual reading scenarios | Bounded fix | The five repairs merged in [#394](https://github.com/michielvha/vh-adlc/pull/394). Left: rerun the nineteen native scenarios on the repaired harness, one of them on Linux. A live run that costs usage; brief below. |
| [#236](https://github.com/michielvha/vh-adlc/issues/236) | Page `history` output in the retro skill | Bounded fix | A known stated limit with a measured cause. Low priority. Brief below. |
| [#238](https://github.com/michielvha/vh-adlc/issues/238) | owned-process test: a load-time probe can answer no on CI and silen... | Done | [#388](https://github.com/michielvha/vh-adlc/pull/388) makes the Linux checker fail when the owned-process tests are skipped, and [#466](https://github.com/michielvha/vh-adlc/pull/466) fixed the probe race behind the one sighting. |
| [#240](https://github.com/michielvha/vh-adlc/issues/240) | Investigate Codex task creation and Remote Control from a clean chat | Close | Written against plugin 0.43.0. The dispatch pilot ([#320](https://github.com/michielvha/vh-adlc/issues/320)) later completed a Codex turn from a separate process and recovered the thread, which answers the question asked here. |
| [#243](https://github.com/michielvha/vh-adlc/issues/243) | remote-gui: characters missing from the remote keymap are lost when... | Needs the owner | [#447](https://github.com/michielvha/vh-adlc/pull/447) fixed the 66 most common characters. Emoji and other scripts still take the old path. The remaining fix changes how typed input reaches the browser and needs a document. Recommend accepting the limit until someone types those scripts. |
| [#244](https://github.com/michielvha/vh-adlc/issues/244) | remote-gui: TestSocketLeasePreservesAReplacedPath fails intermitten... | Done | The cause was confirmed and option A, the test change, merged on 2026-12-23 (`socket_test.go`). The product gap needs a clock set back between a crash and a recovery; no wrong removal was reproduced. |
| [#252](https://github.com/michielvha/vh-adlc/issues/252) | Investigate stale session cache reads and auto-compaction | Done | The trial ran: all twelve continuations finished, a handoff into a fresh session cut the estimated continuation cost by 72.5 percent and native compaction by 46.4 percent. The report and the guide text are on a docs branch that never merged. Landing them is a bounded task; brief below. |
| [#258](https://github.com/michielvha/vh-adlc/issues/258) | Verify portable handoff in signed-in Claude Code | Bounded fix | A signed-in live trial, T4 and T5 of [portable-session-handoff.](../../specs/portable-session-handoff..md) Costs usage. Brief below. |
| [#259](https://github.com/michielvha/vh-adlc/issues/259) | Finish the private Mac orchestration dashboard | Close | Its document, `workstream-gui.md`, is not in this repository any more; the dashboard moved to its own project. Move or close. |
| [#260](https://github.com/michielvha/vh-adlc/issues/260) | Enroll a second workstation in the private orchestration dashboard | Close | As [#259](https://github.com/michielvha/vh-adlc/issues/259). |
| [#267](https://github.com/michielvha/vh-adlc/issues/267) | Track the SEO repairs and AI discovery feature | Close | Delivered in [#323](https://github.com/michielvha/vh-adlc/pull/323). The `blocked` label is stale. [seo-search-ai-discovery](../../specs/seo-search-ai-discovery.md) stays in progress only for the status move, see [#326](https://github.com/michielvha/vh-adlc/issues/326). |
| [#272](https://github.com/michielvha/vh-adlc/issues/272) | Retro report quality below the bar: Codex first runs and Claude Cod... | Covered | [retro-report-quality](../../specs/retro-report-quality.md) measures it on an unseen fixture. The repair of ordering and citations is not specified and should wait for that measurement. |
| [#273](https://github.com/michielvha/vh-adlc/issues/273) | Retro: repeat the recorded runs at the shipped head (AC-01, AC-06) | Bounded fix | Repeat recorded native runs on both hosts at the shipped head. Costs usage. Brief below. |
| [#274](https://github.com/michielvha/vh-adlc/issues/274) | Trial an evidence check for hard-to-reverse spec decisions | Close | A trial to run inside the next real spec and implement task, not a work item. [#473](https://github.com/michielvha/vh-adlc/pull/473) already added the related question about the simplest alternative. Close, or keep as a reminder with no work attached. |
| [#275](https://github.com/michielvha/vh-adlc/issues/275) | remote-gui: TestPendingSupervisorExitsWithoutItsRecord can fail rem... | Done | [#390](https://github.com/michielvha/vh-adlc/pull/390) detaches the pending supervisor's state atomically; the failure has not been seen since. |
| [#278](https://github.com/michielvha/vh-adlc/issues/278) | remote-gui: phone e2e fails at later steps when the host runs a sec... | Bounded fix | One cause is found and is a product problem: the viewer ends editing on a single empty focus reply, so a phone keyboard can close while a URL is typed. Brief below. |
| [#279](https://github.com/michielvha/vh-adlc/issues/279) | Add an in-harness session cockpit to Codex and Claude Code | Needs the owner | [session-cockpit.](../../specs/session-cockpit..md) [#339](https://github.com/michielvha/vh-adlc/pull/339) holds the Observe pane and is green. The owner holds it until Keep warm and Compact when idle qualify, and [#338](https://github.com/michielvha/vh-adlc/issues/338) says neither is available on the current hosts. As it stands the pull request cannot merge. The owner's choice: merge Observe alone, or park the feature. |
| [#283](https://github.com/michielvha/vh-adlc/issues/283) | Check review quality after the criterion-verdict model ships (#270) | Needs the owner | A measurement plan with no accepted scope. It becomes cheaper once run records exist ([run-records-for-reviews](../../specs/run-records-for-reviews.md)). Not now. |
| [#285](https://github.com/michielvha/vh-adlc/issues/285) | Criterion-verdict reviews: residual AC-01, AC-02, AC-05, AC-06 and... | Bounded fix | AC-01: one more Scope layout the limit parser reads wrongly, a bounded parser fix. AC-05 and AC-06 need a reviewer that can run the route; [run-records-for-reviews](../../specs/run-records-for-reviews.md) gives the general answer. |
| [#295](https://github.com/michielvha/vh-adlc/issues/295) | Show how to verify every required check after a merge | Needs the owner | [post-merge-watch-example](../../specs/post-merge-watch-example.md) is a draft. It needs one review and the owner's acceptance. Small and self-contained. |
| [#310](https://github.com/michielvha/vh-adlc/issues/310) | Orchestration: count occupied slots against the running-session limit | Covered | [orchestration-relay-and-stop-rules](../../specs/orchestration-relay-and-stop-rules.md): the running-session count. |
| [#311](https://github.com/michielvha/vh-adlc/issues/311) | clean: find the folder beside a separate-Git-directory checkout fro... | Close | A limit the owner accepted on 2026-12-12 and that [clean-sibling-leftovers](../../specs/clean-sibling-leftovers.md) records as D-01. Nothing is planned. |
| [#318](https://github.com/michielvha/vh-adlc/issues/318) | The scratch rule has no fallback for a checkout directly in /tmp | Covered | [scratch-placement.](../../specs/scratch-placement..md) Review R-16 met AC-01 and AC-02; AC-03 failed only on the version number. The head is on a local branch that is not on origin. |
| [#320](https://github.com/michielvha/vh-adlc/issues/320) | Pilot GitHub issue intake and unattended vh-adlc dispatch on one host | Needs the owner | [unattended-workstream-dispatch](../../specs/unattended-workstream-dispatch.md), claimed, no task ticked on main, and its code is on a branch that is not on origin. The verdict on [#353](https://github.com/michielvha/vh-adlc/issues/353) depends on it. The owner's choice: finish the pilot, or park it until usage allows. |
| [#326](https://github.com/michielvha/vh-adlc/issues/326) | AI-discovery follow-ups: Cloudflare PerplexityBot unblock, GSC/Bing... | Needs the owner | Part 1 needs the owner's accounts (Cloudflare, Search Console, Bing). Part 3 is the status move of [seo-search-ai-discovery](../../specs/seo-search-ai-discovery.md), which [landed-feature-completion](../../specs/landed-feature-completion.md) makes possible. |
| [#337](https://github.com/michielvha/vh-adlc/issues/337) | Verify Session Cockpit in Codex and Claude Code desktop | Needs the owner | Hands-on desktop checks on a Mac; follows the decision on [#279](https://github.com/michielvha/vh-adlc/issues/279). |
| [#338](https://github.com/michielvha/vh-adlc/issues/338) | Qualify automatic idle policies for Session Cockpit | Needs the owner | Blocked on host features that do not exist yet; follows the decision on [#279](https://github.com/michielvha/vh-adlc/issues/279). |
| [#351](https://github.com/michielvha/vh-adlc/issues/351) | Revisit Unity Ontology’s approach to shared project knowledge | Keep | Deferred research the owner asked to keep. No work attached. |
| [#353](https://github.com/michielvha/vh-adlc/issues/353) | Spec vh-adlc integration for automatic GitHub issue intake | Keep | Verdict recorded on 2026-12-25: not now, with the conditions that would change it. |
| [#358](https://github.com/michielvha/vh-adlc/issues/358) | Offer optional visual previews across vh-adlc host capabilities | Bounded fix | Its own first step is a paragraph of guidance: use the host's native preview when the session has one. Brief below. The label `ready` overstates it: how often it helps is unmeasured. |
| [#359](https://github.com/michielvha/vh-adlc/issues/359) | Human verification: test the live visual deep-dive skill | Needs the owner | A human trial by design. [deep-dive](../../specs/deep-dive.md) stays in progress for T2 until the owner reports. |
| [#361](https://github.com/michielvha/vh-adlc/issues/361) | Make the shared conventions repository configurable through AGENTS.md | Covered | [conventions-source](../../specs/conventions-source.md), built on its branch with four of six criteria met; waits for a reviewer run and a re-check of AC-05 and AC-06. |
| [#363](https://github.com/michielvha/vh-adlc/issues/363) | Deep dive into Compound Engineering and organization rule packs | Keep | Deferred research. No work attached. |
| [#364](https://github.com/michielvha/vh-adlc/issues/364) | Deep dive into Superpowers for reusable workflow ideas | Keep | Deferred research. No work attached. |
| [#366](https://github.com/michielvha/vh-adlc/issues/366) | Investigate public harness marketplace listings and bundled VH & Co... | Close | The investigation led to a feature that shipped: [#436](https://github.com/michielvha/vh-adlc/issues/436) lists what was verified at plugin 0.58.0. Public directory submissions were never decided; if the owner wants them, that is a new issue. |
| [#373](https://github.com/michielvha/vh-adlc/issues/373) | Review route: let the implementation reviewer reach an isolated tes... | Covered | [run-records-for-reviews](../../specs/run-records-for-reviews.md) takes the other route: the reviewer does not run the check, it reads a record captured at the reviewed commit. That removes the owner question without opening the sandbox. Close this when that feature lands, unless a repository still needs a reviewer that runs integration tests itself. |
| [#378](https://github.com/michielvha/vh-adlc/issues/378) | Review route: Codex reviewer reports 'page not cached' without tryi... | Done | [#405](https://github.com/michielvha/vh-adlc/pull/405) and [#463](https://github.com/michielvha/vh-adlc/pull/463): a reviewer that ran no command, or that claims a missing page the route can read, is left pending with a reason, and the Codex route tells the reviewer to inspect the repository first (32 of 32 trials). One host where commands returned no output is unexplained and was not seen again. |
| [#409](https://github.com/michielvha/vh-adlc/issues/409) | knowledge: verify convention pages against the pinned commit | Needs the owner | Hardening against a changed cache or a broken connection. It needs a design for where the tree listing comes from. Low harm today; decide after [conventions-source](../../specs/conventions-source.md) lands, because that feature changes the same resolver. |
| [#412](https://github.com/michielvha/vh-adlc/issues/412) | audit: nested or repeated headings misplace new findings or block a... | Bounded fix | Reproduced defects in the audit ledger renderer. Brief below. |
| [#418](https://github.com/michielvha/vh-adlc/issues/418) | Claude Code refuses vh-adlc gate complete in a worktree-isolated se... | Bounded fix | A host fault: the refusal text is in the client, not in this repository. Not reproduced on Linux in this pass (`/usr/bin/true gate complete docs/x.md` ran in a worktree session). Brief below: one sentence in the ship skill. |
| [#420](https://github.com/michielvha/vh-adlc/issues/420) | fresh: git status can run a clean filter configured on the host | Close | A limit the owner accepted on 2026-12-22, with the reason a fix would be worse. Nothing is planned. |
| [#430](https://github.com/michielvha/vh-adlc/issues/430) | fresh: report the compared default-branch commit, and document part... | Bounded fix | Two small defects, with the analysis already written. Brief below. |
| [#431](https://github.com/michielvha/vh-adlc/issues/431) | Review route: Git metadata lost during a review gives an error inst... | Bounded fix | Three unguarded Git calls in `runReviewRoute`. Brief below. |
| [#434](https://github.com/michielvha/vh-adlc/issues/434) | Follow-up verdicts: have an independent reviewer run the two live s... | Covered | [run-records-for-reviews](../../specs/run-records-for-reviews.md) names it. Until then it is one live run of two scenarios, about 4 USD of usage. |
| [#436](https://github.com/michielvha/vh-adlc/issues/436) | Residual (AC-08, #366): Antigravity direct agent tool-name limit an... | Close | The first item waits on another vendor and the fallback is documented in `docs/reference/compatibility.md`. The second is a hands-on look at three GUIs. Fold it into the decision on [#3](https://github.com/michielvha/vh-adlc/issues/3). |
| [#438](https://github.com/michielvha/vh-adlc/issues/438) | Repair the gate findings of the loop gate correctness review | Covered | [strict-gate-rules](../../specs/strict-gate-rules.md) ([#462](https://github.com/michielvha/vh-adlc/pull/462)) for five findings, and [#205](https://github.com/michielvha/vh-adlc/issues/205) for F-13. Ten are repaired. |
| [#443](https://github.com/michielvha/vh-adlc/issues/443) | Review route: a reviewer keeps running when its controller is stopp... | Bounded fix | Confirmed in the code: a signal to the controller skips the cleanup. Brief below. |
| [#444](https://github.com/michielvha/vh-adlc/issues/444) | Two branches can take the same plugin version without a conflict or... | Done | [#470](https://github.com/michielvha/vh-adlc/pull/470) holds the fix, green on every check, still a draft. Waits for the owner's merge. |
| [#445](https://github.com/michielvha/vh-adlc/issues/445) | Local clones can fail while Git maintenance runs in the source repo... | Bounded fix | Seven of forty clones failed under the measured condition. Brief below. |
| [#450](https://github.com/michielvha/vh-adlc/issues/450) | cli.test.ts: a review pages test failed once in CI after 35 seconds... | Bounded fix | One sighting. The useful change is the diagnostics. Brief below. |
| [#454](https://github.com/michielvha/vh-adlc/issues/454) | Give a host reviewer the instruction files and lenses of the review... | Bounded fix | Two routes can judge one commit by different rules. Brief below. |
| [#461](https://github.com/michielvha/vh-adlc/issues/461) | Skip and rung decisions can miss a submodule change that Git settin... | Bounded fix | Measured. Brief below. It builds on [#457](https://github.com/michielvha/vh-adlc/pull/457), which adds the full-diff arguments for the gate paths. |
| [#467](https://github.com/michielvha/vh-adlc/issues/467) | owned-process: one empty scan confirms cleanup, so a helper that is... | Bounded fix | Read from the code, rare. Brief below. |
| [#472](https://github.com/michielvha/vh-adlc/issues/472) | Session Cockpit: show other chats that need you | Needs the owner | A draft on a lab branch that builds on [#339](https://github.com/michielvha/vh-adlc/pull/339). Follows the decision on [#279](https://github.com/michielvha/vh-adlc/issues/279). |

## Open pull requests

| Pull request | State | Verdict |
| --- | --- | --- |
| [#470](https://github.com/michielvha/vh-adlc/pull/470) refuse a plugin version another merge already took | Draft, mergeable, every check green | Done. Waits for the owner's merge; closes [#444](https://github.com/michielvha/vh-adlc/issues/444). Merge it first: every other plugin pull request below needs its check. |
| [#462](https://github.com/michielvha/vh-adlc/pull/462) strict gate rules, step 1 | Draft, conflicts with main, 127 commits behind | Covered by [strict-gate-rules](../../specs/strict-gate-rules.md). Needs a merge of main, a real version in place of the 0.999.0 placeholder, and the owner's yes. Steps 2 and 3 wait behind it. |
| [#457](https://github.com/michielvha/vh-adlc/pull/457) owner for agent configuration, links and submodules | Ready, conflicts with main | Bounded. It takes plugin 0.60.6 and main is at 0.60.9, so it needs a merge of main and a new version, then the one short review its body says is pending. |
| [#383](https://github.com/michielvha/vh-adlc/pull/383) actor reliability research | Draft, green, 62 lines of documentation | Needs the owner. The "not now" verdict on [#353](https://github.com/michielvha/vh-adlc/issues/353) cites it. Merge it as a record or close it with that issue. |
| [#339](https://github.com/michielvha/vh-adlc/pull/339) Session Cockpit in Observe mode | Ready, green, 5,689 lines | Needs the owner, see [#279](https://github.com/michielvha/vh-adlc/issues/279). |
| [#92](https://github.com/michielvha/vh-adlc/pull/92) dependency and recovery paths in spec review | Draft since 2026-11-14, prepares plugin 0.19.1 | Close. It is 41 plugin versions old and neither the spec skill nor the reviewer agent has the wording today. If the check is still wanted, redo it as one commit on main. |

## In-progress feature documents

"Merged" means the feature's pull request is on the default branch. Counts are ticked boxes on main unless a
branch is named.

| Document | Where the work is | What is really left |
| --- | --- | --- |
| [blog-authoring](../../specs/blog-authoring.md) | Merged ([#36](https://github.com/michielvha/vh-adlc/pull/36)), tasks 5 of 5, criteria 11 of 12 | AC-03 needs two tools that are not installed. An owner residual, then the status move. |
| [blog-image-gaps-and-owner-edits](../../specs/blog-image-gaps-and-owner-edits.md) | `feat/blog-image-gaps-and-owner-edits`, tasks 6 of 7, AC-03 met | One reviewer trial (T6) and a re-check of AC-01 and AC-02. Main's copy of the document is behind the branch. |
| [context-freshness-hardening](../../specs/context-freshness-hardening.md) | Merged ([#315](https://github.com/michielvha/vh-adlc/pull/315)), tasks 9 of 9 | Nothing to build. Three criteria were made residuals on an issue that is closed. Only the status move. |
| [conventions-source](../../specs/conventions-source.md) | `feat/conventions-source`, tasks 11 of 12, criteria 4 of 6 | One implementation review and a re-check of AC-05 and AC-06, then ship. Main's copy shows 0 of 10. |
| [deep-dive](../../specs/deep-dive.md) | Merged ([#360](https://github.com/michielvha/vh-adlc/pull/360)), tasks 1 of 2 | The owner's own trial ([#359](https://github.com/michielvha/vh-adlc/issues/359)). |
| [investigate-hypothesis-checks](../../specs/investigate-hypothesis-checks.md) | `feat/investigate-hypothesis-checks`, complete on the branch since 2026-12-04, never merged, 1,344 commits behind | The rule is not in the investigate skill on main. Either rebuild the two-line rule on main as one commit, or abandon the document. The old branch is not worth merging. |
| [landed-feature-completion](../../specs/landed-feature-completion.md) | Claimed today, tasks 0 of 20, no branch on origin | All of it. Five documents in this table wait for it. |
| [native-upgrade-recovery-rehearsal](../../specs/native-upgrade-recovery-rehearsal.md) | Claimed 2026-12-03, tasks 0 of 1, no branch on origin | One checklist in `docs/internal/releasing.md`. Three weeks without a commit: finish it in one sitting or abandon it. |
| [owner-ask-links](../../specs/owner-ask-links.md) | Merged ([#215](https://github.com/michielvha/vh-adlc/pull/215)), tasks 12 of 12, criteria 5 of 6 | AC-05 is a residual on [#224](https://github.com/michielvha/vh-adlc/issues/224). Only the status move. |
| [portable-auth-refresh](../../specs/portable-auth-refresh.md) | Merged, tasks 6 of 7 | The desktop check on a Mac ([#25](https://github.com/michielvha/vh-adlc/issues/25)). |
| [portable-session-handoff](../../specs/portable-session-handoff.md) | Merged ([#255](https://github.com/michielvha/vh-adlc/pull/255)), tasks 3 of 5 | The signed-in trial ([#258](https://github.com/michielvha/vh-adlc/issues/258)), then a version and guide task. |
| [scratch-placement](../../specs/scratch-placement.md) | A local branch, review met AC-01 and AC-02 | Merge main, take the next version, re-check AC-03. Main's copy shows 0 of 4. |
| [seo-search-ai-discovery](../../specs/seo-search-ai-discovery.md) | Merged ([#323](https://github.com/michielvha/vh-adlc/pull/323)), tasks 3 of 3, criteria 5 of 6 | AC-06 passed in hosted CI on that pull request and was never recorded. Record it, then the status move. |
| [session-cockpit](../../specs/session-cockpit.md) | `feat/session-cockpit`, tasks 9 of 9, [#339](https://github.com/michielvha/vh-adlc/pull/339) | The owner's decision on [#279](https://github.com/michielvha/vh-adlc/issues/279). No criterion is ticked. |
| [strict-gate-rules](../../specs/strict-gate-rules.md) | `feat/strict-gate-rules`, tasks 18 of 22, [#462](https://github.com/michielvha/vh-adlc/pull/462) | Step 1 waits for the owner's merge; then the conventions change and the pin moves, each with its own approval. |
| [unattended-workstream-dispatch](../../specs/unattended-workstream-dispatch.md) | Claimed 2026-12-17, tasks 0 of 8 on main, code on a local branch | The recovery criteria AC-02 and AC-06 and an independent review. Usage-heavy. The owner's choice: finish or park. |
| [version-only-freshness](../../specs/version-only-freshness.md) | Merged ([#314](https://github.com/michielvha/vh-adlc/pull/314)), tasks 9 of 9, criteria 7 of 8 | AC-05 is a residual on an issue that is closed. Only the status move. |

Two things repeat in this table. A document on main does not show what its branch has done, so `next` on main
gives the wrong step for five of them. And a residual that points at a closed issue has no tracker left; the
five merged documents should be checked for that when they are completed.

## Briefs for the bounded fixes

Each is one commit unless it says otherwise, with its test written first and watched failing. Paths are from
the repository root. `P` stands for `plugins/vh-adlc`.

### Review route batch

These six touch `P/scripts/loop/review-route.ts` or its callers and should land as one reviewed batch, in this
order.

1. **[#431](https://github.com/michielvha/vh-adlc/issues/431), Git metadata lost during a review.** In
   `runReviewRoute`, the commit lookup and both `snapshot` calls can throw after the first readability check.
   Catch a failure there, call `unreadableRepository(repo)` again, and return `pending` with its reason when
   it reports one; rethrow otherwise. Test: remove `HEAD` after the first check through the stub reviewer,
   expect exit 3 and `pending`. A commit that does not exist still gives an error.
2. **[#445](https://github.com/michielvha/vh-adlc/issues/445), clone fails during Git maintenance.** The
   private clone is `git clone -q --no-hardlinks`. Add `--no-local`, which fetches through the transport and
   copies no file under `objects` directly. Test: a loop that creates and removes
   `.git/objects/maintenance.lock` in the source while forty clones run; none may fail. In the two fixtures
   the issue names, set `maintenance.auto=false`.
3. **[#443](https://github.com/michielvha/vh-adlc/issues/443), reviewer outlives a stopped controller.** In
   `P/scripts/loop/cli.ts`, the `review` command installs SIGTERM and SIGINT handlers that abort the running
   `runOwnedClient` (it already accepts a cancellation reason), wait for its cleanup, remove the review's
   temporary directory and exit with the signal's code. Test: start a review with a stub reviewer that
   sleeps, send SIGTERM to the CLI, expect no process with the owner marker and no temporary directory
   within the grace period. SIGKILL of the controller stays a stated limit.
4. **[#454](https://github.com/michielvha/vh-adlc/issues/454), host reviewer reads other rules than a command
   reviewer.** Give `context` an optional `--commit <sha>` in `P/scripts/loop/procedure.ts` (`contextReport`)
   that lists the settings, instruction files, project procedure and lenses as `<sha>:<path>`.
   `P/references/review-protocol.md` tells the caller to pass that list to a host reviewer. Test: three
   versions of one instruction file, in the checkout, on the default branch and at the commit; the last is
   named. What an operation reads for itself does not change.
5. **[#450](https://github.com/michielvha/vh-adlc/issues/450), a test that hides its own failure.** In
   `tests/vh-adlc/loop/cli.test.ts`, the `review pages` cases assert the exit code and reply before the cached
   pages, and `cliWith` returns stderr so a failing assertion can print it. No product change. Do not chase
   the 35 seconds until the test can say what happened.
6. **[#467](https://github.com/michielvha/vh-adlc/issues/467), one empty scan confirms cleanup.** In
   `P/scripts/triage/owned-process.ts`, `stopMarked` scans again after a short wait when a scan finds nothing,
   and confirms only when both are empty. Test: a helper that takes on the marker late, as the test added in
   [#466](https://github.com/michielvha/vh-adlc/pull/466) does.

### Loop and binary

- **[#461](https://github.com/michielvha/vh-adlc/issues/461).** Do this after
  [#457](https://github.com/michielvha/vh-adlc/pull/457) merges. That branch gives
  `P/scripts/loop/git-paths.ts` a `mergePaths` function and one argument list for a full diff
  (`--no-replace-objects`, `--ignore-submodules=none`, `--no-relative`); on main today neither exists. Make
  `diffPaths` and `rangePaths` both use that list. Test: the issue's table, one row per setting, both
  functions return all three paths. `docs/reference/compatibility.md` names the change.
- **[#430](https://github.com/michielvha/vh-adlc/issues/430).** In `internal/fresh/fresh.go`, resolve the
  default branch to a commit once in `defaultBranch` and pass that commit on, so the reported commit is the
  compared one. `docs/reference/cli.md` says that in a partial clone Git may download missing objects. Test:
  a fake Git that returns a second commit on the second resolve.
- **[#150](https://github.com/michielvha/vh-adlc/issues/150).** `P/scripts/host/capacity.sh` takes `--no-load`
  and skips only the load check. `P/references/loop.md` (capacity before fan-out) says the load limit gates
  builds, test suites, end-to-end runs and new sessions or worktrees, and that a read-only review or
  investigation uses `--no-load`. Test: a fake `/proc/loadavg` above the limit gives `blocked` without the
  flag and `ok` with it.
- **[#418](https://github.com/michielvha/vh-adlc/issues/418).** No code. `P/skills/vh-adlc-ship/SKILL.md`,
  at the completion gate: when the host refuses the command because of the word `complete`, run the gate from
  a session that is not confined to a worktree, and report the refusal. Do not add a second spelling to the
  binary.
- **[#183](https://github.com/michielvha/vh-adlc/issues/183).** One sentence in `docs/reference/cli.md` under
  `lint`: trailing spaces and tabs on review record lines are ignored when records are matched, and
  `review check` still compares bytes. Then close the issue; the complete binary spec is left as reviewed.
- **[#285](https://github.com/michielvha/vh-adlc/issues/285), AC-01 only.** The Scope limit parser groups a
  standalone `Not handled:` paragraph inside a list item with the paragraphs around it. Add that layout as a
  test and fix the parser. The host dispatch passes the heading and the `(none)` marker as the command route
  does.
- **[#224](https://github.com/michielvha/vh-adlc/issues/224).** In `P/references/orchestrate.md` (Status
  pass): on an explicit status request the table has one row per work item with the columns Work and State,
  the state in plain words. One contract test on the sentence. Then
  [owner-ask-links](../../specs/owner-ask-links.md) AC-05 has no open residual.
- **[#358](https://github.com/michielvha/vh-adlc/issues/358).** One paragraph in `P/references/loop.md`: when
  a decision is visual and the session offers a native preview, show the options there; otherwise describe
  them in Markdown. No renderer and no host detection.
- **[#236](https://github.com/michielvha/vh-adlc/issues/236).** `history` in the retro script prints a final
  line with the row count and a digest, and the skill reads that line before it calls a problem new. Paging
  can wait until the count check fails in use.

### Other plugins and tests

- **[#412](https://github.com/michielvha/vh-adlc/issues/412).** `P/scripts/audit/ledger.ts`: place a new
  finding above a nested section of another severity; match the ledger's own section before a summary title;
  normalise CRLF before the duplicate check; compare the committed ledger with its candidate as bytes. One
  test per case from the issue. Add the previous rendering to `EARLIER_RENDERINGS`.
- **[#278](https://github.com/michielvha/vh-adlc/issues/278).** In remote-gui's `mobile.js`, `sample()` ends
  editing on a single empty focus reply. Require two consecutive empty replies, or one that arrives after a
  key was sent and acknowledged. Test: a focus helper that answers empty once in the middle of typing an
  address; the whole address arrives. The other failures in the issue stay undiagnosed.
- **[#163](https://github.com/michielvha/vh-adlc/issues/163).** Diagnose before changing anything: make the
  test log whether Chromium had flushed the cookie store when the stop began. The withdrawn draft on the
  branch `cookie-wait-review` holds the earlier reasoning. A fix follows only from a logged failing run.
- **[#195](https://github.com/michielvha/vh-adlc/issues/195).** Four cases on a Mac, each a test first: an
  alternate index through `GIT_INDEX_FILE`, a content change to an already modified file, `HEAD` removed
  after the index check, and a dangling scratch symlink under a protected directory.
- **[#252](https://github.com/michielvha/vh-adlc/issues/252).** Land the trial report and the guide paragraph
  from the branch `docs/issue-252-session-cache-trial` on main, then close the issue.

### Live runs that cost usage

These prove something a test cannot. Each needs a signed-in client and the owner's go for the usage.

- **[#232](https://github.com/michielvha/vh-adlc/issues/232):** the nineteen blog scenarios on the repaired
  harness, `visual-rendered` on Linux.
- **[#258](https://github.com/michielvha/vh-adlc/issues/258):** the handoff trial in a signed-in client.
- **[#273](https://github.com/michielvha/vh-adlc/issues/273):** the retro's recorded runs at the shipped head.
- **[#434](https://github.com/michielvha/vh-adlc/issues/434):** two follow-up scenarios by a reviewer that did
  not write the feature.

## What still needs a document

One did, and it is drafted: [session context rules](../../specs/session-context-rules.md), from the
measurement in [where sessions spend their tokens](session-usage-2026-12-25.md). It answers
[#80](https://github.com/michielvha/vh-adlc/issues/80), takes the measurable part of
[#52](https://github.com/michielvha/vh-adlc/issues/52) and uses the result of
[#252](https://github.com/michielvha/vh-adlc/issues/252). The measurement also settles
[#100](https://github.com/michielvha/vh-adlc/issues/100): shorter skills do not save usage.

### Wording-only corrections need a decision, not a document

[#169](https://github.com/michielvha/vh-adlc/issues/169): a one-word fix to an accepted Test Plan row needs a
return to draft, a review, a new acceptance and a reset of every tick and evidence line. The strict gate
rules will also refuse a re-acceptance without a newer review.

The issue proposes a correction record that `fresh` and `accepted` treat as preserving the baseline. The
session that writes the record is the one that wants the change, and nothing in a gate can tell a wording
change from a weaker guarantee. That is a way past the gate by declaration.

Three options for the owner:

| Option | What happens on wording drift | Cost |
| --- | --- | --- |
| A. Note it on the evidence line (recommended) | The accepted text stays. The implementer adds a dated note to the evidence line of the criterion the drift touches: what the text says, what was built, why the guarantee is the same. The implementation reviewer, who runs anyway, returns the criterion as not met when the note changes what is guaranteed. | The accepted text stays literally out of date until the next real revision folds the notes in. |
| B. An owner-accepted correction | The text is edited, the owner accepts the exact old and new text in session, and a new row kind lets `accepted` and the coming `revision_reviewed` pass without a review. Ticks and evidence stay. | A change to the rules block, the binary and the conventions page, and one owner turn per correction. |
| C. Leave it | Every wording fix is a revision. | The cost the issue describes. |

Brief for option A, three commits or one:

- `P/skills/vh-adlc-implement/SKILL.md`, after "Never edit a criterion, the Test Plan, Scope, Design or
  `covers` to fit what was built": when the accepted text only names an order, a file or a symbol that
  changed while every criterion, guarantee and proof stays the same, leave the text, add a dated note to the
  evidence line of the criterion it touches, and continue. Anything that changes behaviour, a guarantee, a
  proof's strength, Scope or `covers` still routes to `/vh-adlc-spec`.
- `P/agents/vh-adlc-reviewer.agent.md`, criterion-verdict review: an evidence line may carry such a note;
  judge the criterion by its accepted text read with the note, and return it as not met when the note
  changes what is guaranteed or weakens its proof.
- `P/references/orchestrate.md`: an orchestrator does not offer a spec revision or a rerun for wording-only
  drift; it points the sub-session at the implement rule.
- Text tests for the three sentences in `tests/vh-adlc/check.test.ts`.

Not a document: the review route that survives interruptions. Its issues
([#431](https://github.com/michielvha/vh-adlc/issues/431), [#443](https://github.com/michielvha/vh-adlc/issues/443),
[#445](https://github.com/michielvha/vh-adlc/issues/445), [#454](https://github.com/michielvha/vh-adlc/issues/454),
[#461](https://github.com/michielvha/vh-adlc/issues/461)) are independent defects with a known fix each, and
[#378](https://github.com/michielvha/vh-adlc/issues/378) is repaired. A feature around them would add review
rounds and no design. The retry rule they lack is finding 3 of the
[core review](loop-core-review-2026-12-25.md).

Not a document either: an isolated database for the reviewer
([#373](https://github.com/michielvha/vh-adlc/issues/373)).
[run-records-for-reviews](../../specs/run-records-for-reviews.md) was accepted today and answers the same
harm without opening the reviewer's sandbox. Whether a reviewer that runs integration tests itself is still
wanted can be judged once that feature has been used.

## Sources

- [Open issues](https://github.com/michielvha/vh-adlc/issues) and
  [open pull requests](https://github.com/michielvha/vh-adlc/pulls) of this repository, read through the
  GitHub API on 2026-12-25: every body, and the latest comments of each issue.
- The merged pull requests named in the tables, for their state and merge date.
- An adopter's reports are cited only where an issue in this repository already carries them.
