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

## Sources

- [Feature documents, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): sections, statuses, owner summary and test plan format.
- [Feature document template, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/guides/feature-document-template.md): the document's layout.
