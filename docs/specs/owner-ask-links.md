---
status: draft
status_description: "Revised after spec review R-1; waiting for the next spec review."
issue: https://github.com/michielvha/vh-adlc/issues/207
goal: "Every item the orchestrator, or the spec, tasks, implement, review, ship, resume or investigate operation, puts to the owner can be decided from that one message: it names the work in plain words, links what to read, says what each answer authorises and where to give it, and gives the exact reply."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-review/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md
  - tests/vh-adlc/loop/owner-asks.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Owner asks the owner can act on

This feature makes every question, acceptance request and "waiting on you" list put to the owner
self-contained: each item says what the work is, links it, says what each answer allows and gives the
reply to send. It builds on the existing rule for linking artifacts in `references/loop.md`.

## Context

### Owner summary

On 2026-11-28 the workstream orchestrator ended a status message with "Also waiting on you: accept
101, accept blog, the #180 sentence". You couldn't tell what those meant, what you would be agreeing
to or where to read them. Two of the specs existed only on local branches, so there was nothing to
link. The loop already says to name and link an artifact the first time it comes up, but short,
repeated status messages drift into shorthand.

After this change, every item put to you has the same parts, every time it appears: what it is in
plain words (for a feature, its name, not only an issue number), a link to what you would read, what
each possible answer authorises and what still needs your separate approval, where to answer when it
must be a particular session, and the exact reply. Work whose document is only on a local branch is
pushed and linked first. The rule grants no new push: when the session may not push, the decision
stays pending and a separate item asks you to push that branch at one named commit. The orchestrator's
status table carries these items in full, so you never have to scroll back.

The rule goes in the "Link the work you refer to" section of `references/loop.md`. The orchestrator
and the spec, tasks, implement, review, ship, resume and investigate operations follow that file for
every step, so they pick it up without skill edits. Blog, diagram, audit, triage, maintenance and
docs-drift use that file only for named steps; they are left for a follow-up. One sentence in the
orchestration reference's Communication and stops section covers the status table. A new test file
checks all three sentences. The plugin's minor version goes up.

Nothing here changes what an operation may do, only how it asks. Planned checks: the new test file,
the plugin suite, and a manual check of this feature's own acceptance request and the next orchestrator
status message. Spec review R-1 found 3 blocking issues; this revision answers them, and no test has
run yet. Acceptance authorises building the wording and test on a feature branch; merging and
releasing still need you.

### Background

Harm: the owner can't act on a waiting item, or approves without knowing what they approve, and the
workstream stalls on their questions. It happened on 2026-11-28
([#207](https://github.com/michielvha/vh-adlc/issues/207)) and does not heal: each time it costs the owner
a round trip to ask what an item means, and shorthand returns with every repeated status message. The
simplest alternative without machinery is wording in the reference every in-scope operation already
follows. This design is that alternative. The presence test earns its place because the sentences
sit in files other features edit at the same time (the archive rules feature,
[#180](https://github.com/michielvha/vh-adlc/issues/180), is editing `references/orchestrate.md`), and a
lost sentence would otherwise go unnoticed until the next incident.

The rules today:

- "In updates, approval requests and handoffs, name the kind of artifact and link it the first time
  you refer to it." (`plugins/vh-adlc/references/loop.md:14-15`). Later mentions need no link. Only
  spec acceptance asks for what acceptance authorises
  (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:219-234`); no rule asks for the reply to give.
- "For unpublished work, label it local and link the actual file using its absolute path. When a link
  is unavailable, give the repository and exact path or identifier."
  (`plugins/vh-adlc/references/loop.md:18-20`). The owner can't open a path on another machine or from
  the Remote Control app.
- Orchestration: "Batch owner questions into one message, each with the decision, the options and a
  recommendation." (`plugins/vh-adlc/references/orchestrate.md:148`, S-27 at
  `docs/specs/workstream-orchestration.md:419`), and "Each status pass ends with one table of every
  sub-session and every open owner question." (`plugins/vh-adlc/references/orchestrate.md:115`, S-38 at
  `docs/specs/workstream-orchestration.md:404`). Neither asks for links or replies.
- These skills say to follow `references/loop.md` for every step it describes:
  `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:26`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md:15`; and to follow it outright:
  `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:16`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:16`,
  `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`, `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:15`.
  The blog skill points only to loop.md step 5 (`plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:20`), as
  does the diagram skill (`plugins/vh-adlc/skills/vh-adlc-diagram/SKILL.md:14`).
- Pushing a feature branch needs an explicit ship request (`plugins/vh-adlc/references/authority.md:27`);
  a feature document without a `branch` field may be pushed to the default branch by a directly invoked
  spec or tasks operation (`plugins/vh-adlc/references/authority.md:14`).
- A feature handoff needs the owner to say it in the receiving session
  (`plugins/vh-adlc/references/orchestrate.md:144`).
- When a release makes sessions stale, a stale orchestrator hands off and its replacement collects every
  sub-session's state again (`plugins/vh-adlc/references/orchestrate.md:154-178`).
- The orchestration required-sentence check reads only `docs/specs/workstream-orchestration.md`
  (`tests/vh-adlc/check.test.ts:533-546`). The archive rules feature changes `references/orchestrate.md`,
  `references/authority.md` and `tests/vh-adlc/check.test.ts`
  (`docs/specs/orchestration-archive-rules.md` on `origin/spec/orchestration-archive-rules`, Scope). A
  separate test file keeps the two features apart.
- A package change must come with a version change, and the two manifests must match
  (`tests/vh-adlc/check.test.ts:169-180`, `:226-233`). Both are at `0.37.0`
  (`plugins/vh-adlc/plugin.json:4`, `plugins/vh-adlc/.claude-plugin/plugin.json:3`).
- Both hosts install the plugin from this repository's marketplace: Claude Code through
  `.claude-plugin/marketplace.json` (`"source": "./plugins/vh-adlc"`), Codex through
  `.agents/plugins/marketplace.json`, checked by `tests/vh-adlc/check.test.ts` "native Codex
  marketplace points to the existing package". README gives both install routes (`README.md:39-64`).

## Scope

In scope:

- Two sentences appended to the "Link the work you refer to" section of
  `plugins/vh-adlc/references/loop.md`, given under Design as L-01 and L-02.
- One sentence added to the Communication and stops section of
  `plugins/vh-adlc/references/orchestrate.md`, as the paragraph directly after S-27, given under
  Design as O-01.
- `tests/vh-adlc/loop/owner-asks.test.ts`, a new file checking those three sentences.
- The minor version bump in both plugin manifests, to `0.41.0`, the version the orchestrator assigned
  this feature; if a feature merged before this one has taken it, the next free minor version at merge.

Out of scope:

- Any script, template or hook that formats or checks owner messages.
- Changes to `docs/specs/workstream-orchestration.md`, its required sentences, or
  `tests/vh-adlc/check.test.ts`.
- Edits to any skill. The in-scope operations inherit the rule from `references/loop.md`.
- New push authority. The rule only decides what the owner is asked when a push isn't allowed.
- Not handled: owner questions from the blog, diagram, audit, triage, maintenance, docs-drift and
  other operations that use `references/loop.md` only for named steps; reaching them needs edits to
  those skills, and the blog skill is owned by another session now (R-1 F-03).

## Design

The rule lives in `references/loop.md`, which the in-scope operations follow for every step, so one
paragraph covers spec acceptance, task and implementation questions, review and ship requests, resume
and investigation questions, and orchestrator status messages. The existing first-mention rule and the
local-path fallback stay for ordinary updates; L-01 and L-02 are stricter for anything put to the
owner to decide. The scope follows the owner's 2026-11-28 request and the orchestrator's reading of it, both recorded
in the [#207 scope comment](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7239635275):
orchestrator status messages and the owner questions of the operations that follow `references/loop.md`
for every step. The other operations are a stated limit under Scope.

Sentences appended to `## Link the work you refer to` in `plugins/vh-adlc/references/loop.md`:

- L-01: Give each item you put to the owner, whether a question, an acceptance request or an entry in a list of what waits on them, these parts every time, even when you named it earlier: what it is in plain words, for a feature its name and not only a number; a link to the document, pull request or issue they would read to decide, or a plain statement that there is none; what each answer they can give authorises and what still needs their separate approval; where to answer, when a rule requires a particular session; and the exact reply for each answer.
- L-02: Push and link a document that exists only on a local branch before you put it to the owner, when your operation may push that branch; otherwise keep the decision pending, label it local with its repository, branch and absolute path, and put the push to the owner as its own item naming the branch, its local path, the exact commit to push and what the owner gets to read once it is pushed, then push only that commit, ask again if the branch has moved, and after a rejected or uncertain push check the remote before trying again.

Sentence added to `## Communication and stops` in `plugins/vh-adlc/references/orchestrate.md`, as the
paragraph directly after S-27:

- O-01: In the table that ends each status pass, give every open owner question as `references/loop.md` (Link the work you refer to) lays it out, and when nothing waits on the owner, say so in one line, so the owner never has to look back at an earlier message.

How the parts apply:

- An item can be one line or a short block; the rule fixes the parts, not the formatting.
- A yes-or-no item gives what yes authorises; a choice between options (S-27) gives each option's
  effect and the reply that picks it.
- An item with nothing to read, such as asking where the ledger lives (`orchestrate.md:119-124`), says
  so instead of linking.
- A feature handoff names the receiving session as the place to answer (`orchestrate.md:144`).
- The push request in L-02 is an ordinary owner question. A yes authorises pushing that one commit to
  that branch and nothing else; it grants no pull request, merge or release. The original decision
  waits until its link to the pushed revision opens.
- O-01 does not add a second list: it says how S-38's table shows owner questions, and what the
  message says when there are none.

Upgrade: the change is reference text read at the start of each operation. Installing it makes running
sessions stale, and the existing upgrade path applies (`orchestrate.md:154-178`): the replacement
orchestrator collects each sub-session's state again, rechecks each pending owner item and its link,
and puts them in the new layout. Rolling back the plugin restores the old wording; no stored state
changes.

The test reads L-01, L-02 and O-01 by those exact IDs from this document's Design section and fails if
any is missing or appears twice. It checks each sentence appears in its named section of the reference
as a plain paragraph or list line, outside code fences and HTML comments, after whitespace
normalisation, the comparison the orchestration check uses (`tests/vh-adlc/check.test.ts:557-561`).
For O-01 it also checks the paragraph directly before it is S-27.

## Acceptance Criteria

- [ ] AC-01: `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
- [ ] AC-02: `references/loop.md`, under the same section, requires a local-only document to be pushed and linked before it is put to the owner, or, without push authority, the decision to stay pending while a separate item asks to push one named commit, as L-02 states.
- [ ] AC-03: `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
- [ ] AC-04: Both plugin manifests carry the same version, a minor bump over `origin/main`'s at merge (`0.41.0` as assigned).
- [ ] AC-05: A session running the candidate plugin puts an item to the owner with every part L-01 names, and the orchestrator's next status table does the same for each open owner question.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | `tests/vh-adlc/loop/owner-asks.test.ts`. Must pass: the reference at the feature commit. Must fail, each on a copy of the reference: L-01 with "the exact reply" reworded; L-02 moved into a code fence; L-02 inside an HTML comment; O-01 moved to another section; O-01 kept in its section but not directly after S-27. Must fail on a copy of this document with L-01 listed twice or O-01 removed. |
| AC-04 | Existing `tests/vh-adlc/check.test.ts` tests "a package change comes with a version change" and "portable and Claude metadata describe one shared package", plus a case in `owner-asks.test.ts` that parses `origin/main`'s `.claude-plugin/plugin.json` and the branch's and asserts the same major, a higher minor and patch 0; all run with `bun test tests/vh-adlc --parallel --timeout 60000`. |
| AC-05 | Manual procedure: from the feature branch, load the candidate plugin in a Claude Code session with `claude --plugin-dir plugins/vh-adlc`, and in Codex through `.agents/plugins/marketplace.json`; in each, confirm `bun plugins/vh-adlc/scripts/loop/cli.ts context` reports `0.41.0` and the loaded `references/loop.md` holds L-01. Then inspect this feature's own implementation-review request to the orchestrator and the orchestrator's next status table: pass when every item gives plain name, link or "none", each answer's effect, where to answer if a session is required, and the exact reply; fail on any item that gives only a number. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

## Deferred

- D-01: Owner questions from operations that use `references/loop.md` only for named steps (blog, diagram, audit, triage, maintenance, docs-drift and the others). From: R-1 F-03, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | R-1 | spec | `92079848` | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix, 2 nits |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary, Scope / No new push authority, Design / L-01 and L-02, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 to AC-03
EVIDENCE: L-01 requires a link for every item. L-02 replaces the original decision with a push request when the session lacks push authority and requires only a branch and local path. For a draft with no hosted artifact, the replacement item itself cannot meet L-01. `plugins/vh-adlc/references/loop.md:18-20` already specifies a fallback for unavailable links, but the design leaves its use in owner decisions unclear. This is the case that prompted https://github.com/michielvha/vh-adlc/issues/207.
PROPOSAL: Define what the owner receives when publication requires a decision, is expressly forbidden, or has no available destination. Keep the original acceptance pending and give the owner the available reference and enough information to decide the next permitted action from that message.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Scope / No new push authority, Design / L-01 and L-02 and state and concurrency paragraph, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 to AC-03
EVIDENCE: L-02 identifies a push request by branch and local path. A branch can gain commits between the request and the owner's reply, so pushing its current tip can publish commits the owner was never asked to approve. `plugins/vh-adlc/references/authority.md:14,27,44-53,68-73,213-219` limits publication by operation, destination and writer authority. The design has no check for a changed tip, a rejected push, or a push whose outcome is unknown, and says there is no state or concurrency concern.
PROPOSAL: Bind the request and reply to the repository, destination ref and exact proposed commit or outgoing range, then have the authorized writer recheck those details and the applicable gates before acting. After a rejected or uncertain push, check the remote before retrying and keep the original decision pending until the intended revision is available through a verified link.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Scope / Individual skills, Design / Shared rule and L-01, Acceptance Criteria / AC-01, Test Plan / AC-01 to AC-03
EVIDENCE: The document promises every owner question and says every operation already follows the shared rule. The blog skill points only to step 5 for naming hosted items in its report (`plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:17-20`), while its procedure also asks the owner for a destination (`plugins/vh-adlc/references/blog.md:84-88`). Adding L-01 under Link the work you refer to leaves that question outside the instruction the blog skill tells the agent to follow. The proposed test can pass with that gap intact.
PROPOSAL: Enumerate the in-scope routes that ask the owner and ensure each route loads the rule before asking. If the owner limits this feature to named routes, use that scope throughout the document and its proof.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary, Design / L-01 and O-01 and item layout, Acceptance Criteria / AC-01 and AC-03, Test Plan / AC-01 to AC-03
EVIDENCE: The rule asks for the feature's name, what a yes authorises and one exact reply. The orchestrator already has to ask the owner to name or create a ledger when none exists (`plugins/vh-adlc/references/orchestrate.md:119-124`), and S-27 requires decision options and a recommendation (`plugins/vh-adlc/references/orchestrate.md:148`). A ledger request can have no feature or existing artifact, and a choice between options can have no yes response. Some replies also have to be given in the receiving session (`plugins/vh-adlc/references/orchestrate.md:142-148`).
PROPOSAL: Specify the plain name, context and reply format for clarifications and decisions with multiple options. State the effect of each offered choice and identify where the owner must reply when the authority rules require a particular session.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope / O-01 and Existing required sentences, Design / O-01, Acceptance Criteria / AC-03, Test Plan / AC-01 to AC-03
EVIDENCE: O-01 says every status message ends with the full waiting list. The existing S-38 says each status pass ends with one table containing every sub-session and every open owner question (`docs/specs/workstream-orchestration.md:404`, `plugins/vh-adlc/references/orchestrate.md:115`). The draft leaves open whether to put the full items in that table or append a second list, and what to show when the list is empty.
PROPOSAL: Specify how the existing status-pass table carries the full owner items and what the message shows when nothing is waiting. Include both cases in the proof.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Planned checks, Scope / New test file, Design / Sentence comparison, Acceptance Criteria / AC-01 to AC-03, Test Plan / AC-01 to AC-03
EVIDENCE: All three behavior criteria can be ticked by finding strings in Markdown. The planned checks never observe an operation or orchestrator producing a message, so they can pass while a later status update still uses the shorthand that prompted the feature.
PROPOSAL: Keep the sentence check as a drift guard and add a short manual proof through the installed plugin. Inspect a repeated orchestrator update, a local-only item and a direct operation's owner question for the required details and an actionable reply.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Scope / O-01 and New test file, Design / Sentence placement and comparison, Test Plan / AC-01 to AC-03
EVIDENCE: The proposed checker counts two `L-` lines and one `O-` line and uses the same normalized substring comparison as `tests/vh-adlc/check.test.ts:549-561`. Counts alone allow duplicate IDs if each extracted line is also present in the reference. A matching sentence in a comment or example can pass, and O-01 can move anywhere within its section even though Scope and Design place it directly after S-27. The planned mutations cover rewording L-01 and moving O-01 to another section.
PROPOSAL: Check the three specific IDs once each and verify that each sentence appears as active guidance, including the required placement of O-01. Add passing and failing cases that distinguish those conditions.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope / Minor version bump, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: Scope promises a minor bump, AC-04 accepts any version above `0.37.0`, and `tests/vh-adlc/check.test.ts:169-180,226-233` checks matching metadata and inequality with `origin/main`. A matched patch bump satisfies AC-04 without meeting Scope. A matched downgrade can pass both existing checks. The archive-rules feature also plans to bump both manifests (`docs/specs/orchestration-archive-rules.md:103-112`).
PROPOSAL: State the same version rule in Scope and AC-04, with the current target branch as the base for the minor bump. Compare both manifest versions against that base and retain the equality check.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Planned checks, Scope / Plugin version bump, Design / Delivery, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The pinned `conventions/delivery.md:111-116` requires the feature document to name the affected artifacts and their publication paths and to check the real delivery path before merge. `README.md:39-64` identifies separate Codex and Claude Code marketplace installation routes. The draft names the two manifests and the package checker, but gives no proof that either host loads the changed references from its marketplace package.
PROPOSAL: Name both marketplace paths and plan a check from the candidate source that each host loads the bumped package and its updated references.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Design / State, concurrency and upgrade paragraph, Test Plan
EVIDENCE: The design says an old session follows the old wording until it upgrades and identifies no upgrade concern. At the reviewed commit, `plugins/vh-adlc/references/loop-settings.md:125-129` says a session keeps the plugin it started with and stops before writing when stale. `plugins/vh-adlc/references/orchestrate.md:154-177` requires the stale orchestrator to stop steering and hand off to a replacement. Installing this change mid-workstream therefore affects the session that holds the pending owner questions.
PROPOSAL: Describe the existing restart and handoff path for an active workstream. Say how the replacement recovers and verifies the pending items before repeating them and what an installed rollback means for the new wording.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Scope, Design / Shared rule, Open Questions
EVIDENCE: The owner-filed issue proposes changing orchestration's waiting lists and keeping the work to wording plus a sentence check. The draft applies the mandatory layout and local-only publication handling to every question in every operation, including those unrelated to orchestration, while Open Questions says `None.` Both an orchestration-only fix and a shared rule for other approval flows address the reported incident. They change different amounts of day-to-day communication. https://github.com/michielvha/vh-adlc/issues/207
PROPOSAL: Ask the owner whether the requirement should apply to orchestration's waiting lists or to the other named operations as well. Record the answer in the goal and scope before accepting the spec.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Scope, Design / Shared rule and L-02 and O-01
EVIDENCE: The pinned `conventions/feature-documents.md:44-45` requires coverage of the paths whose changes can affect the feature. The draft relies on skill instructions to load the shared rule, on `plugins/vh-adlc/references/authority.md` to determine which publication is permitted, and on the existing orchestration spec to preserve the status format. Those direct dependencies are outside `covers`, so changes to them can leave the spec review current while changing behavior the design relies on.
PROPOSAL: Add the direct rule-loading, authority and status-format dependencies for the agreed scope to `covers`.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background / Harm
EVIDENCE: `plugins/vh-adlc/references/loop.md:22-34` requires the harm statement to explain whether the problem heals on its own and why any added machinery beats the simplest alternative. Background identifies a stalled decision and calls the design wording plus a presence test, but leaves recovery implicit and gives no reason for choosing the presence guard over wording alone.
PROPOSAL: State how a stalled decision is recovered and why the sentence guard earns its place, given that it checks wording drift.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context / Background / Current rules and Concurrent archive work, Sources
EVIDENCE: Background says nothing already asks what approval authorises, though `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:219-234` requires this for spec acceptance. It also says the archive-rules feature is changing `docs/specs/workstream-orchestration.md`, which that feature explicitly leaves unchanged (`docs/specs/orchestration-archive-rules.md:103-117`). The two issues cited in Background are absent from Sources.
PROPOSAL: Describe what the shared rule adds to existing spec acceptance guidance, name the files the archive work actually shares, and list both issue sources.

FINDING: F-15
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, Scope / New test file, Design / Sentence comparison, Test Plan / AC-01 to AC-03
EVIDENCE: The summary says the test checks that both sentences are present. Scope, Design and the test row call for two loop sentences and one orchestration sentence.
PROPOSAL: Say the new test checks all three sentences.

## Sources

- [Feature documents, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): sections, statuses, owner summary and test plan format.
- [Feature document template, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/guides/feature-document-template.md): the document's layout.
- [#207](https://github.com/michielvha/vh-adlc/issues/207) and its [scope comment](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7239635275): the incident and the owner's scope.
- [#180](https://github.com/michielvha/vh-adlc/issues/180): the archive rules feature editing the same orchestration files.
