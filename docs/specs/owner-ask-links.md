---
status: draft
status_description: "Being written; not yet reviewed."
issue: https://github.com/michielvha/vh-adlc/issues/207
goal: "Every item an operation or orchestrator puts to the owner can be decided from that one message: it names the work in plain words, links what to read, says what a yes authorises and gives the exact reply."
covers:
  - plugins/vh-adlc/references/loop.md
  - plugins/vh-adlc/references/orchestrate.md
  - tests/vh-adlc/loop/owner-asks.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Owner asks the owner can act on

This feature makes every question, acceptance request and "waiting on you" list put to the owner
self-contained: each item says what the work is, links it, says what a yes allows and gives the reply
to send. It builds on the existing rule for linking artifacts in `references/loop.md`.

## Context

### Owner summary

On 2026-11-28 the workstream orchestrator ended a status message with "Also waiting on you: accept
101, accept blog, the #180 sentence". You couldn't tell what those meant, what you would be agreeing
to or where to read them. Two of the specs existed only on local branches, so there was nothing to
link. The loop already says to name and link an artifact the first time it comes up, but short,
repeated status messages drift into shorthand.

After this change, every item put to you gets four things: what it is in plain words (the feature's
name, not only an issue number), a link to the document, pull request or issue you would read, what a
yes authorises and what still needs your separate approval, and the exact reply to send. Work whose
document is only on a local branch is pushed and linked before it is put to you. The rule grants no
push: when the session may not push that branch, the item becomes the request to push it. The
orchestrator also repeats the full waiting list, in this layout, in every status message, so you never
have to scroll back.

The rule goes in one place every operation already reads, the "Link the work you refer to" section of
`references/loop.md`, so the spec, tasks, implement, review, ship and orchestrate operations all
pick it up without edits to their skills. One sentence in the orchestration reference's Communication
and stops section adds the repeat-every-status-message rule. A new test file checks that both
sentences are present. The plugin's minor version goes up.

Out of scope: any tool that formats or validates owner messages, and changes to the existing
orchestration sentences. Nothing here changes what an operation may do, only how it asks.

Planned checks: the new test file, the existing plugin suite, `vh-adlc lint`. No check has run yet,
and no spec review has happened. Acceptance authorises building the wording and test on a feature
branch; merging and releasing still need you.

### Background

Harm: the owner can't act on a waiting item, or approves without knowing what they approve, and the
workstream stalls on their questions. It happened on 2026-11-28
([#207](https://github.com/michielvha/vh-adlc/issues/207)) and recurs whenever a session sends repeated
short status messages. The simplest alternative without machinery is wording: a rule in the reference
every operation already follows. This design is that alternative, plus a presence test.

The rules today:

- "In updates, approval requests and handoffs, name the kind of artifact and link it the first time
  you refer to it." (`plugins/vh-adlc/references/loop.md:14-15`). Later mentions need no link, and
  nothing asks for what a yes authorises or the reply to give.
- "For unpublished work, label it local and link the actual file using its absolute path."
  (`plugins/vh-adlc/references/loop.md:18`). The owner can't open a path on another machine or from
  the Remote Control app.
- Orchestration: "Batch owner questions into one message, each with the decision, the options and a
  recommendation." (`plugins/vh-adlc/references/orchestrate.md:148`, sentence S-27 at
  `docs/specs/workstream-orchestration.md:419`). It says nothing about links or repeating the list.
- Every operation's skill tells it to follow `references/loop.md`, for example
  `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:26`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:16` and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:16`.
- Pushing a feature branch needs an explicit ship request (`plugins/vh-adlc/references/authority.md:27`);
  a feature document without a `branch` field may be pushed to the default branch by a directly invoked
  spec or tasks operation (`plugins/vh-adlc/references/authority.md:14`).
- The orchestration required-sentence check reads only `docs/specs/workstream-orchestration.md`
  (`tests/vh-adlc/check.test.ts:533-546`), and the orchestration archive rules feature
  ([#180](https://github.com/michielvha/vh-adlc/issues/180)) is changing that file now. A separate test
  file keeps the two features apart.
- A package change must come with a version change (`tests/vh-adlc/check.test.ts:226-233`). The
  manifests are at `0.37.0` (`plugins/vh-adlc/plugin.json:4`, `plugins/vh-adlc/.claude-plugin/plugin.json:3`).

## Scope

In scope:

- Two sentences appended to the "Link the work you refer to" section of
  `plugins/vh-adlc/references/loop.md`, given under Design as L-01 and L-02.
- One sentence added to the Communication and stops section of
  `plugins/vh-adlc/references/orchestrate.md`, after S-27, given under Design as O-01.
- `tests/vh-adlc/loop/owner-asks.test.ts`, a new file checking those three sentences.
- The minor version bump in both plugin manifests.

Out of scope:

- Any script, template or hook that formats or checks owner messages.
- Changes to `docs/specs/workstream-orchestration.md`, its required sentences, or
  `tests/vh-adlc/check.test.ts`.
- Edits to individual skills' owner-question text. They inherit the rule from `references/loop.md`.
- New push authority. The rule only decides what an item says when the push isn't allowed.

## Design

The rule lives in `references/loop.md`, which every operation follows, so one paragraph covers spec
acceptance, task and implementation questions, review and ship requests, and orchestrator status
messages. The existing first-mention rule and the local-path rule stay for ordinary updates; L-01 and
L-02 are stricter for anything put to the owner to decide.

Sentences appended to `## Link the work you refer to` in `plugins/vh-adlc/references/loop.md`:

- L-01: Give each item you put to the owner, whether a question, an acceptance request or an entry in a list of what waits on them, these four parts every time, even when you named it earlier: what it is in plain words, with the feature's name and not only a number; a link to the document, pull request or issue they would read to decide; what a yes authorises and what still needs their separate approval; and the exact reply that gives it.
- L-02: Push and link a document that exists only on a local branch before you put it to the owner; when you may not push that branch, the item asks for the push instead, naming the branch and the local path.

Sentence added to `## Communication and stops` in `plugins/vh-adlc/references/orchestrate.md`,
directly after S-27:

- O-01: End every status message with the full list of what waits on the owner, each item laid out as `references/loop.md` (Link the work you refer to) requires, so the owner never has to look back at an earlier message.

The test reads these sentences from this document's Design section, by the `L-` and `O-` prefixes,
and checks each appears in its named section of the reference after whitespace normalisation, the same
comparison the orchestration check uses (`tests/vh-adlc/check.test.ts:557-561`). A reference that
rewords a sentence fails the test; a feature document that drops one fails it too, because the test
expects exactly two `L-` and one `O-` sentence.

An item can be one line or a short block; the rule fixes the parts, not the formatting. "What a yes
authorises" covers both the grant and its limit, for example "builds it on a feature branch; merging
still needs you". When the owner has nothing to approve, the item is not a waiting item and needs no
reply line.

There is no state, concurrency or upgrade concern: the change is reference text read at the start of
each operation. A session running the previous plugin follows the old wording until it upgrades.

## Acceptance Criteria

- [ ] AC-01: `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link, what a yes authorises, and the exact reply, as L-01 states.
- [ ] AC-02: `references/loop.md`, under the same section, requires a local-only document to be pushed and linked before it is put to the owner, or the item to ask for that push, as L-02 states.
- [ ] AC-03: `references/orchestrate.md`, under "Communication and stops", requires every status message to end with the full waiting list in that layout, as O-01 states.
- [ ] AC-04: Both plugin manifests carry a version above `0.37.0` and equal to each other.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03 | `tests/vh-adlc/loop/owner-asks.test.ts`: reads L-01, L-02 and O-01 from this document's Design and asserts each appears, normalised, in its named section; a case that rewords "the exact reply" in a copy of loop.md must report L-01 missing, and a case that moves O-01 to another section must report it missing. |
| AC-04 | Existing `tests/vh-adlc/check.test.ts` tests "a package change comes with a version change" and "portable and Claude metadata describe one shared package" (which requires the two manifests to match), run with `bun test tests/vh-adlc --parallel --timeout 60000`. |

## Tasks

None yet; written once the document is planned.

## Open Questions

None.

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
