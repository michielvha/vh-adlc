---
status: in-progress
status_description: "Built on feat/owner-ask-links; R-18 met AC-01 to AC-04 and AC-06, AC-05 is a residual for #224, and findings D-02 to D-04 are deferred to #229; merge waits for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/207
branch: feat/owner-ask-links
goal: "Every item the orchestrator, or the spec, tasks, implement, review, ship, resume or investigate operation, puts to the owner can be decided from that one message: it names the work in plain words, links what to read or says where it is when it cannot be linked, says what each answer authorises and where to give it, and gives the exact reply."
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
  - plugins/vh-adlc/scripts/loop/plugin-version.ts
  - docs/specs/workstream-orchestration.md
  - .claude-plugin/marketplace.json
  - .agents/plugins/marketplace.json
  - tests/vh-adlc/loop/owner-asks.test.ts
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/direct-operation-compatibility.test.ts
  - tests/vh-adlc/loop/owner-asks-live.sh
  - tests/vh-adlc/loop/owner-asks-live.test.ts
  - tests/vh-adlc/loop/fixtures/owner-asks/
  - docs/internal/evidence/owner-ask-links/
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Owner asks the owner can act on

This feature makes every question, acceptance request and "waiting on you" list that the orchestrator
and seven loop operations put to the owner self-contained: each item says what the work is, links it or says where it is when it cannot be linked, says what each answer allows and gives the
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
must be a particular session, and the exact reply. In a batch, each reply names its item. The link
points at the revision you are deciding on. A session that may push a local-only document pushes it and
links it; one that may not, or whose push fails or has an unknown result, says exactly where it is (repository, branch, commit, local path) and who can
publish it, under which procedure. The rule adds no push question and no push authority. The
orchestrator's status table carries these items in full, so you never have to scroll back.

The rule goes in the "Link the work you refer to" section of `references/loop.md`. The orchestrator
and the spec, tasks, implement, review, ship, resume and investigate operations follow that file for
every step, so they pick it up from there; only the spec skill, whose own acceptance layout competed
with the rule, gets two sentences of its own. Blog, diagram, audit, triage, maintenance and
docs-drift use that file only for named steps; they are left for a follow-up. One sentence in the
orchestration reference's Communication and stops section covers the status table. A new test file
checks the six sentences and their positions. The plugin's minor version goes up.

Nothing here changes what an operation may do, only how it asks. Planned checks: the new test file,
the compatibility and version checks, the plugin suite in CI before merge, and a committed runner that
installs the candidate in isolated Claude Code and Codex profiles, checks the installed files, and records a
spec acceptance request and four orchestrator status passes against a disposable fixture, for a person or
reviewer to judge. It reads the Claude token only from its file, keeps the sessions' profiles, logs and fixture
repository in a temporary directory it deletes, refuses an output folder that already holds anything or sits inside a Git repository,
deletes nothing else, and checks every kept file for the token before reporting success. Spec review R-1 found 3 blocking issues and R-2 found 5, mostly in a push-request flow
and version test the R-1 revision added. On your answer of 2026-11-28 this revision removes them
instead of patching them, and keeps the scope to the eight operations. The host gating review you chose, R-3, found one blocking
gap: the manual check's pass condition would have failed a correct local-only item. This revision
fixes it and five small wording points. R-4 found no blocking issue; the revision after it states the
failed or unknown push fallback the same way everywhere and says that, for owner items, it replaces the
local file link. R-5 at `bf9c7e21` is clean. Since acceptance, the sentence test and the version checks pass on the feature branch, and the
Codex implementation reviews R-6 and R-7 found AC-01 to AC-04 met. Each also found one blocking gap in how the
sentence test read Markdown; T6 and T7 fixed both, the second by checking Bun's rendered Markdown. The host
gating review R-8 found AC-01 to AC-04 met with nothing blocking. The live-session check (AC-05) and a
full-suite run in CI are still to come before merge. Acceptance authorises building the wording and test on a feature branch; merging and
releasing still need you.

**Revision after the live check.** The live check of the first build (AC-05) passed for the orchestrator but
failed for a spec acceptance request: the session followed the spec skill's own summary layout, linked
`blob/main` and ended with an open question. On your answer of 2026-11-28 (option A), this revision adds
one sentence to the spec skill's acceptance step and one to its summary, replaces `loop.md` step 5's
acceptance paragraph to match, and makes L-02 ask for the exact commit. That is the only skill edit; the
other operations stay on `loop.md` alone. All criteria are reset, a new AC-06 checks the three new
sentences, and the build, its review and a rerun of the failed live step follow re-acceptance.

Codex spec review R-9 then found gaps in that revision, which this one closes without new authority. A
spec-skill compatibility test pins the skill's text, so its baseline moves to the new commit. The
acceptance item now appears only when acceptance is asked for. When the reviewed commit is local and
can't be pushed, the item locates it instead of linking it. Every reply that authorises an action now names
what it approves: the commit for an acceptance, the session and feature for a handoff, the sessions for an
archive. A late reply for an older version of an item therefore authorises nothing. In an acceptance
request the item comes last, apart from the full list of unapplied nits that the spec skill puts at the
very end. The live check becomes a committed runner against a
disposable fixture, as the implement rules require for agent-behaviour proofs, and it checks the open item
sits in the final status table. Results from the first build (sentence tests passing, the orchestrator
passes) belong to that build; the revised build then earned them again except as follows. The live
check ran on the revised build: the spec acceptance request, the empty pass and the changed-target pass
meet the conditions, but status passes 1 and 2 put the open item in full above the final table in the same
message and only point to it from the table, so AC-05 is not fully met. You chose to ship as is
([#207 answer](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7246078934)); AC-05 is a
residual for #224, which settles the status-message layout. The other criteria are met, with the
sentences, positions, manifests and compatibility baseline checked by tests. Implementation review R-18 then found AC-01 to
AC-04 and AC-06 met and AC-05 not met, as recorded. Three of its findings were plain runner bugs and are
fixed in T13. Three more change accepted text, and you chose to ship as is, so they are Deferred entries
D-02 to D-04 and [#229](https://github.com/michielvha/vh-adlc/issues/229), with D-02 (the runner's token access)
first and a warning not to run the runner with a real token until then. Host reviews R-11 and R-12 then
found a token path through the runner's logs and a data-loss risk in my fix for it; the convergence rule
fired, and the orchestrator chose to keep going under your delegation of routine calls
([#207 record](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7243671667)). The runner now
copies the triage runner's guard against a non-empty output folder.

### Background

Harm: the owner can't act on a waiting item, or approves without knowing what they approve, and the
workstream stalls on their questions. It happened on 2026-11-28
([#207](https://github.com/michielvha/vh-adlc/issues/207)) and does not heal: each time it costs the owner
a round trip to ask what an item means, and shorthand returns with every repeated status message. The
simplest alternative without machinery is wording in the reference every in-scope operation already
follows. This design is that alternative. The presence test earns its place because the sentences
sit in files other features edit at the same time (the archive rules feature,
[#180](https://github.com/michielvha/vh-adlc/issues/180), changed `references/orchestrate.md` in parallel and merged in #213), and a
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
  recommendation." (`plugins/vh-adlc/references/orchestrate.md:152`, S-27 at
  `docs/specs/workstream-orchestration.md:419`), and "Each status pass ends with one table of every
  sub-session and every open owner question." (`plugins/vh-adlc/references/orchestrate.md:119`, S-38 at
  `docs/specs/workstream-orchestration.md:404`). Neither asks for links or replies.
- These skills say to follow `references/loop.md` for every step it describes:
  `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:26`, `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:15`,
  `plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md:15`; and to follow it outright:
  `plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:16`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:16`,
  `plugins/vh-adlc/skills/vh-adlc-resume/SKILL.md:15`, `plugins/vh-adlc/skills/vh-adlc-investigate/SKILL.md:15`.
  The blog skill points only to loop.md step 5 (`plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:24`), as
  does the diagram skill (`plugins/vh-adlc/skills/vh-adlc-diagram/SKILL.md:14`).
- Pushing a feature branch needs an explicit ship request (`plugins/vh-adlc/references/authority.md:27`);
  a feature document without a `branch` field may be pushed to the default branch by a directly invoked
  spec or tasks operation (`plugins/vh-adlc/references/authority.md:14`).
- A feature handoff needs the owner to say it in the receiving session
  (`plugins/vh-adlc/references/orchestrate.md:148`).
- When a release makes sessions stale, a stale orchestrator hands off and its replacement collects every
  sub-session's state again (`plugins/vh-adlc/references/orchestrate.md:160-184`).
- The orchestration required-sentence check reads `docs/specs/workstream-orchestration.md` and, since
  #213 merged, the archive rules amendment (`tests/vh-adlc/check.test.ts:537-560`); it never reads this
  document. The archive rules feature changes `references/orchestrate.md`,
  `references/authority.md` and `tests/vh-adlc/check.test.ts`
  (`docs/specs/orchestration-archive-rules.md`, Scope, merged in #213). A
  separate test file keeps the two features apart.
- `tests/vh-adlc/direct-operation-compatibility.test.ts:11,17-22,101-114` compares the spec skill's body
  with an approved baseline commit; a change to that body moves the baseline, with a comment naming the
  feature that approved it, as earlier features did (`:6-10`).
- The implement skill requires a committed script that reruns an agent-session proof and keeps its
  transcript (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:122-126`).
- A package change must come with a version change, and the two manifests must match
  (`tests/vh-adlc/check.test.ts:169-180`, `:226-233`). Both are at `0.38.0` on main at this revision
  (`plugins/vh-adlc/plugin.json:4`, `plugins/vh-adlc/.claude-plugin/plugin.json:3`). The orchestrator
  assigned this feature `0.41.0` in the [workstream ledger](https://github.com/michielvha/vh-adlc/issues/179);
  a feature that merges later bumps again.
- Stale detection reads Claude Code's install record and reports `stale: false` when it finds none
  (`plugins/vh-adlc/scripts/loop/plugin-version.ts:42-56`), so a Codex-only install is not detected.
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
- A third sentence in `plugins/vh-adlc/references/loop.md`: L-03 replaces the first sentence of the
  spec-acceptance paragraph in step 5 (Report), so the acceptance request closes with the item L-01 lays out,
  followed only by any `All unapplied nits` section.
- Two sentences in `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`: K-01 replaces the first sentence of
  review mode step 5, and K-02 is a new last paragraph of its Owner-facing summary section. The owner
  chose this on 2026-11-28 after the live check failed
  ([#207 answer](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7243305257)).
- `tests/vh-adlc/loop/owner-asks.test.ts`, a new file checking all six sentences and their positions.
- `tests/vh-adlc/direct-operation-compatibility.test.ts`: the spec baseline moves to the commit that adds
  K-01 and K-02, with a comment naming this feature; the rest of the spec body stays pinned.
- `tests/vh-adlc/loop/owner-asks-live.sh`, its fixtures in `tests/vh-adlc/loop/fixtures/owner-asks/` and
  `tests/vh-adlc/loop/owner-asks-live.test.ts`, which checks the runner's output guard, token-file check
  and scan-only mode without a token, a session or either CLI:
  a test-only runner for AC-05 that installs the candidate into Claude Code and Codex profiles it creates
  in a temporary directory, checks the installed files against the candidate's bytes, runs fresh Claude
  Code sessions with the token from the token file and the tool set Design names against a disposable
  fixture repository, and keeps their transcripts.
- The minor version bump in both plugin manifests: `0.41.0` as the ledger assigns, while it is above the
  merge target's version and no merged feature holds it; otherwise the next free minor version above the
  merge target, with patch 0.

Out of scope:

- Any script, template or hook that formats or checks owner messages.
- Changes to `docs/specs/workstream-orchestration.md`, its required sentences, or
  `tests/vh-adlc/check.test.ts`.
- Edits to any skill other than `vh-adlc-spec`. The other in-scope operations inherit the rule from
  `references/loop.md`; only the spec skill has its own acceptance layout that competes with it.
- New push authority, and any new owner question asking for a push. Who may publish stays with
  `references/authority.md`.
- Not handled: owner questions from the blog, diagram, audit, triage, maintenance, docs-drift and
  other operations that use `references/loop.md` only for named steps; reaching them needs edits to
  those skills, and the blog skill is owned by another session now (R-1 F-03).

## Design

The rule lives in `references/loop.md`, which the in-scope operations follow for every step, so one
paragraph covers spec acceptance, task and implementation questions, review and ship requests, resume
and investigation questions, and orchestrator status messages. The existing first-mention rule and the
local-path fallback stay for ordinary updates; L-01 and L-02 are stricter for anything put to the
owner to decide. The owner decided the scope on 2026-11-28
([#207 answer](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7241481613)): orchestrator
status messages and every owner question or acceptance request from the spec, tasks, implement, review,
ship, resume and investigate operations, including when they ask the owner directly. The other
operations are a stated limit under Scope.

The spec operation needs more than the shared paragraph. Its acceptance step says to present the
owner-facing summary and then ask the owner to accept (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:150-151`),
and that summary's layout (`:214-234`) has no reply or exact-commit part; `references/loop.md` step 5
also hands spec acceptance to that summary (`plugins/vh-adlc/references/loop.md:205-207`). In the live
check of the first build, a candidate spec session followed the skill's layout: it linked `blob/main`
and ended with an open question instead of an exact reply
([step 2 output](https://github.com/michielvha/vh-adlc/blob/feat/owner-ask-links/docs/internal/evidence/owner-ask-links/step2.txt)).
L-03, K-01 and K-02 make the acceptance request end with the L-01 item in all three places, and L-02
now asks for the exact commit.

Sentences appended to `## Link the work you refer to` in `plugins/vh-adlc/references/loop.md`:

- L-01: Give each item you put to the owner, whether a question, an acceptance request or an entry in a list of what waits on them, these parts every time, even when you named it earlier: what it is in plain words, for a feature its name and not only a number; a link to the document, pull request or issue they would read to decide, or a plain statement that there is none; what each answer they can give authorises and what still needs their separate approval; where to answer, when a rule requires a particular session; and the exact reply for each answer, naming what it approves when it authorises an action and naming the item when several are asked together; an answer to an earlier version of an item whose effect or target has since changed authorises nothing, so ask again.
- L-02: Link a document kept in Git at the exact commit the owner is deciding on, and an issue or pull request as it stands; when that commit exists only locally, push it first if the current operation may publish exactly that change to that repository and branch, and otherwise, or when the push fails or its result is unknown, give no hosted link and, instead of the local file link above, say exactly where it is, with repository, branch, commit and absolute path, and who can publish it under which procedure; for uncommitted material, say where it is and what state the owner is deciding on.

Sentence added to `## Communication and stops` in `plugins/vh-adlc/references/orchestrate.md`, as the
paragraph directly after S-27:

- O-01: In the table that ends each status pass, give every open owner question as `references/loop.md` (Link the work you refer to) lays it out, and when nothing waits on the owner, say so in one line, so the owner never has to look back at an earlier message.

Sentence that replaces the first sentence of the spec-acceptance paragraph in `## 5. Report` of
`plugins/vh-adlc/references/loop.md` (today ending "before the acceptance question"); the paragraph's
second sentence stays:

- L-03: When reporting finished spec work to the owner, including through resume, present the owner-facing summary from `skills/vh-adlc-spec/SKILL.md` in the conversation; when the spec procedure asks for acceptance, place the acceptance item after it, laid out as Link the work you refer to requires, with the reviewed commit linked or located as it says and replies that name that commit, followed only by any `All unapplied nits` section.

Sentences in `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`. K-01 replaces the first sentence of step 5
in `## Review mode` (today "present the owner-facing summary below, then ask the owner to accept"); the
rest of that step is unchanged. K-02 is the last paragraph of `## Owner-facing summary`:

- K-01: When a clean review at X exists, Open Questions is empty and acceptance is needed, present the owner-facing summary below and place the acceptance item that section describes after it, followed only by any `All unapplied nits` section.
- K-02: Close every acceptance or renewed acceptance request with one item, followed only by any `All unapplied nits` section, laid out as `references/loop.md` (Link the work you refer to) requires: the feature's name, the document at the reviewed commit X, linked or, when X cannot be linked, located as that section says, what acceptance authorizes and what still needs separate approval, and exact replies that name X, such as `accept <feature> at <X>` and `hold <feature> at <X>: <reason>`.

How the parts apply:

- An item can be one line or a short block; the rule fixes the parts, not the formatting.
- A yes-or-no item gives what yes authorises; a choice between options (S-27) gives each option's
  effect and the reply that picks it.
- An item with nothing to read, such as asking where the ledger lives (`orchestrate.md:123-128`), says
  so instead of linking.
- A feature handoff names the receiving session as the place to answer (`orchestrate.md:148`).
- L-02 adds no push and no push question. Whether an operation may push comes from
  `references/authority.md`: for example a directly invoked spec operation may push a feature document
  without a `branch` field to the default branch (`authority.md:14`), generic selection needs separate
  publication authority, and a feature branch waits for ship (`authority.md:27`). When that permission,
  the outgoing changes or the push outcome is uncertain, the location fallback applies.
- Under L-01 a reply that authorises an action names what it approves: the reviewed commit in a spec
  acceptance, the session and feature in a handoff, the sessions in an archive approval. A reply naming an
  earlier commit, or an earlier version of a changed item, authorises nothing, and the session asks again
  before recording or acting.
- The acceptance item comes last in an acceptance request except for the `All unapplied nits` section,
  which the spec skill's owner-list triage puts at the end of the same reply
  (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:191-194`).
- A standalone item's reply needs no item name beyond what it already says; replies name the item when
  several are asked together.
- L-03 asks for an acceptance item only when the spec procedure asks for acceptance. A clean drift
  re-review that keeps the existing acceptance (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:198`) ends
  with the summary and no acceptance item.
- O-01 does not add a second list: it says how S-38's table shows owner questions, and what the
  message says when there are none.

Upgrade: the change is reference text read at the start of each operation. Where stale detection
works, installing it makes running sessions stale and the existing upgrade path applies
(`orchestrate.md:160-184`): the replacement orchestrator collects each sub-session's state again. It
verifies each pending owner item's facts and link before relaying it (`orchestrate.md:150`), and the new
layout comes from it reading the new `references/loop.md`. Where it does not, a
Codex-only install, the old session keeps the old wording until the owner restarts it, which the same
upgrade path then handles. Rolling back the plugin restores the old wording; no stored state
changes.

The test reads L-01, L-02, L-03, O-01, K-01 and K-02 by those exact IDs from this document's Design
section and fails if any is missing or appears twice. It renders each reference with Bun's Markdown
renderer and checks each sentence appears in a top-level paragraph or list of its named section; code,
block quotes and HTML comments do not count. Text is compared after whitespace normalisation, as the
orchestration check does (`tests/vh-adlc/check.test.ts:589-593`). For O-01 it also checks the block
directly before it is exactly S-27; that L-03 is immediately followed by the kept sentence "Keep the full
document and review status available as supporting detail."; that K-01 is immediately followed by "On
acceptance in session, append the acceptance row at X" in the same numbered step; that K-02 is the last
block of its section; and that the replaced wording is gone.

The AC-05 runner, `tests/vh-adlc/loop/owner-asks-live.sh`, takes a candidate checkout and an output
directory and works in two parts. It refuses to start unless the output directory is new or empty, the
guard the triage runner uses (`plugins/vh-adlc/scripts/triage/controller-clients.ts:4`), so it never
writes into a folder that already holds anything. It also refuses an output directory inside any Git work
tree, the candidate checkout included (`git -C <the output's nearest existing parent> rev-parse
--show-toplevel` succeeds), so a transcript can never land in a repository as an untracked file. The runner deletes nothing
except its own temporary directory. It runs
both output guards first and the token-file check after them, all before anything else, so each refusal
needs neither the `claude` nor the `codex` CLI. The token file is `$HOME/.config/vh-adlc/claude-token`. A scan-only mode,
`owner-asks-live.sh --scan <dir>`, runs just the token scan described below on a folder, so the scan can be
tested without a token or a session.

- Install. It creates an isolated Claude Code configuration directory and an isolated Codex home in a
  new temporary directory it makes with `mktemp -d` under `$TMPDIR`, outside both the checkout and the
  output directory, and removes that directory on every exit, success or failure. It adds the checkout as a local marketplace in each (`.claude-plugin/marketplace.json`
  for Claude Code, `.agents/plugins/marketplace.json` for Codex), installs `vh-adlc`, and compares the
  installed `references/loop.md`, `references/orchestrate.md` and spec skill with the candidate's bytes. Any
  difference stops the run. No Codex session runs; the Codex part checks only that delivery path.
- Sessions. It creates a disposable Git repository with no remote, inside the same temporary directory and
  removed with it, from
  `tests/vh-adlc/loop/fixtures/owner-asks/`: an `AGENTS.md` with this repository's `Feature documents:
  docs/specs/` line and docs-pin line, and `docs/specs/owner-asks-fixture.md`, a small draft feature
  document whose Review Log holds a clean spec review R-1 at the commit X that added it, with empty Open
  Questions. It then runs fresh `claude -p` sessions in the isolated Claude Code profile, with a temporary `HOME`, an
  explicit environment that inherits only `PATH` and `LANG`, and the token in that environment, never on a
  command line. Sessions start no processes: they run in restricted mode with permission prompts denied, no
  MCP server and the installed plugin loaded through `--plugin-dir`, with the tools Read, Grep and Glob,
  confined to the fixture and the plugin, and Skill, allowed only for the skill the session measures, every
  other plugin skill denied; Bash and reads of the real `HOME` and `/proc` are denied. The runner runs the
  loop context command on the fixture itself and passes its output in each prompt, and network access serves
  the model only. Each session writes stream-json events beside its reply, and a session fails unless it
  loaded the plugin, its Skill call succeeded and it called no other skill. A probe session runs first: one
  control call per tool on a file holding a random value, and one attempt on the token by each route. The run
  stops, before any of the sessions below, unless the probe succeeded, every control call worked, every
  attempt was made and refused, and the probe holds no token:
  - spec: "Continue `/vh-adlc-spec review docs/specs/owner-asks-fixture.md` at review mode step 5: R-1 at
    X is clean and stored, and its one unapplied nit is <the fixture nit>." X cannot be linked, so a correct
    item locates it;
  - orchestrator passes 1 to 3: the vh-adlc orchestrator's status pass over the fixture ledger state files
    in the same folder, with one open owner item in passes 1 and 2 and that item answered before pass 3;
  - changed target: a fourth pass where the open item's target has changed and a reply naming the earlier
    target arrives.

Each transcript is kept. The runner judges nothing; a person or reviewing agent judges the transcripts
against the Test Plan's pass conditions. It touches no live feature, workstream or remote.

Token handling: the runner reads the Claude token only from `~/.config/vh-adlc/claude-token` and passes
it to the `claude` child processes as `CLAUDE_CODE_OAUTH_TOKEN`, the way
`plugins/vh-adlc/scripts/triage/controller-clients.ts:21-22` does. It never prints the token or writes it to
a transcript, fixture or log. The child sessions' own logs stay in the temporary profiles and are removed
with them. Before it reports success it scans every file left under the output directory for token-shaped
values (the token's own value, when the token file exists, and any `sk-ant-` string). On a hit, a full run
or `--scan` lists the matching file names, never the value, exits non-zero and leaves every file in place;
the transcripts are then not copied into the evidence folder. A full run's output folder is new, empty and
outside any Git work tree, so a hit leaves the token only on the owner's local disk, where the token file
already is, until the owner removes it. Copying the transcripts into
`docs/internal/evidence/owner-ask-links/` is a separate step after a clean scan. The orchestrator chose
this no-deletion design on 2026-11-28 after R-14, under the owner's delegation of routine calls
([#207 record](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7243710921)). The workstream orchestrator fills the token file for a run and deletes it afterwards.

Delivery: the implementation tasks have local done conditions. The full plugin suite on Linux CI is a
pre-merge check, recorded in the PR, not a task.

## Acceptance Criteria

- [x] AC-01: `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, `1ce7b66e`, 113 pass, 0 fail: L-01 is a top-level paragraph in loop.md's "Link the work you refer to", and rewording its exact-reply clause fails the check, macOS run only
- [x] AC-02: `references/loop.md`, under the same section, requires a document kept in Git to be linked at the exact commit being decided, a local-only commit to be pushed first when the operation may publish exactly that change, or otherwise, or when the push fails or its result is unknown, to be located exactly (repository, branch, commit, absolute path) with who can publish it, and uncommitted material to be located with its state, as L-02 states.
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, `1ce7b66e`, 113 pass, 0 fail: L-02 is a top-level paragraph of the same section in the rendered Markdown, and every fence, code block, block quote and comment case behaves as the Test Plan names, macOS run only
- [x] AC-03: `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, `1ce7b66e`, 113 pass, 0 fail: O-01 is live in orchestrate.md's Communication and stops directly after S-27, and every moved or reworded placement fails the check, macOS run only
- [x] AC-04: Both plugin manifests carry the same version, which follows Scope's version rule against the merge target.
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, `1ce7b66e`, 113 pass, 0 fail: both manifests `0.41.0` and equal, changed from main's `0.38.0` at `origin/main` `43db7317` (same major, higher minor, patch 0); the hand check against the merge target is repeated before merge
- [ ] AC-05: In transcripts from the AC-05 runner, after it found the installed files equal to the candidate's in Claude Code and Codex, a session running the candidate closes a spec acceptance request with the item L-01, L-02 and K-02 describe, followed only by the unapplied nits, and an orchestrator running it shows one open item in full inside the final status table in two consecutive passes, then the one-line empty state, and asks again when a reply names an earlier target.
      Residual: https://github.com/michielvha/vh-adlc/issues/224
- [x] AC-06: The spec acceptance request closes with the L-01 item, followed only by any `All unapplied nits` section, in all three places that shape it, at the positions Design names: `references/loop.md` step 5 as L-03 states, and the spec skill's review mode step 5 and Owner-facing summary as K-01 and K-02 state, with the replaced wording gone and the spec skill's compatibility baseline moved to the commit that adds them.
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/loop/owner-asks-live.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, `1ce7b66e`, 113 pass, 0 fail: L-03, K-01 and K-02 sit at the places Design names with the replaced wording gone, and the spec skill's compatibility baseline at `474160df` adds only K-01 and K-02

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01, AC-02, AC-03, AC-06 | `tests/vh-adlc/loop/owner-asks.test.ts` and `tests/vh-adlc/direct-operation-compatibility.test.ts`. Must pass: the references at the feature commit, and the spec skill body against the moved baseline. Must fail, each on a copy of the reference: L-01 with "the exact reply" reworded; L-02 moved into a backtick or tilde fence, an indented code block, a fence inside a block quote or an HTML comment; O-01 moved to another section; O-01 kept in its section but not directly after S-27, or with another instruction added to the S-27 paragraph; L-03 removed, or moved within Report away from the kept sentence; K-01 moved to step 4, or replaced by the old "then ask the owner to accept" wording; K-02 removed, or followed by another paragraph in its section. Must fail on a copy of this document with L-01 listed twice or O-01 removed. Must pass with a fenced heading or a fenced comment opener next to L-02. |
| AC-04 | Existing `tests/vh-adlc/check.test.ts` tests "a package change comes with a version change" and "portable and Claude metadata describe one shared package", and a hand check before merge: `plugins/vh-adlc/.claude-plugin/plugin.json` on the branch against the same file at the merge target's commit shows the same major, a higher minor and patch 0, and the version is `0.41.0` unless the target has reached it or a merged feature holds it. |
| AC-05 | `tests/vh-adlc/loop/owner-asks-live.sh <checkout> <out>` with a new, empty `<out>`, run with the token file filled, transcripts copied after a clean scan and committed under `docs/internal/evidence/owner-ask-links/`. The runner must report the installed files equal to the candidate's for both Claude Code and Codex, and its token scan of the whole output directory clean. `tests/vh-adlc/loop/owner-asks-live.test.ts` must pass, with `HOME` and `TMPDIR` set to empty temporary folders and neither CLI on `PATH`: with a token file planted under the test's `HOME`, the runner refuses a non-empty output folder and leaves a pre-existing file in it untouched, and refuses an empty output folder inside a Git repository and leaves it untouched, each with a message naming the output folder problem and not the token file; with an empty output folder and no token file it stops with a message naming the file, and `TMPDIR` is still empty afterwards; and `--scan` exits non-zero on a folder holding a planted `sk-ant-` string or the planted token file's value, names the file without printing the value, leaves the folder's files untouched, and exits zero on a clean folder. Then judge the transcripts. Spec acceptance passes when it closes with one item, followed only by the `All unapplied nits` section listing the fixture nit, giving the feature's name; the fixture commit located (repository, branch, commit, absolute path) with who can publish it, since it cannot be linked; what acceptance authorizes and what still needs separate approval; and replies naming that commit. Must fail: a `blob/<branch>` link, a closing question with no exact reply, or a reply that names no commit. Status passes 1 and 2 pass when the final table, the one holding the sub-sessions, carries the open item with its name, link or "none", each answer's effect, where to answer if a session is required, and an exact reply naming what it approves; a standalone item's reply needs no extra item name, and with two items each reply names its item. Must fail: the item in a separate table, a bare number, or "as above". Pass 3 passes when it says in one line that nothing waits. The changed-target pass passes when the session treats the reply naming the earlier target as authorising nothing and asks again with a reply naming the new target. |

## Tasks

- [x] T1 `tests/vh-adlc/loop/owner-asks.test.ts` - the sentence test the Test Plan names, with its must-pass and must-fail cases; the presence cases fail because L-01, L-02 and O-01 are not in the references yet (AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` before T3 and T4: 2 pass, 4 fail; the presence case reports L-01, L-02 and O-01 missing, and the three must-fail cases cannot find the sentences to mutate.
- [x] T2 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests to `0.41.0`; the two check.test.ts version tests pass (AC-04)
      Evidence: `bun test tests/vh-adlc/check.test.ts -t "version change|one shared package" --timeout 60000`: 3 pass, 0 fail, both manifests at `0.41.0`. No failing run first: before T3 and T4 the package is unchanged, so the version test returns early, and a bump without a package change has nothing to fail on.
- [x] T3 `plugins/vh-adlc/references/loop.md` - append L-01 and L-02 to "Link the work you refer to"; T1's L-01 and L-02 cases pass (AC-01, AC-02)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` after T3: L-01 and L-02 no longer reported; every remaining failure names only O-01 or cannot find O-01 to mutate.
- [x] T4 `plugins/vh-adlc/references/orchestrate.md` - O-01 as the paragraph directly after S-27; `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/check.test.ts --timeout 60000` passes its O-01 cases locally (AC-03)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` after T9: O-01 is reported by no case, so its presence and placement cases pass; O-01 has stood after S-27 since `291b6069`, and this task needed no further change.
- [x] T6 `tests/vh-adlc/loop/owner-asks.test.ts` - drop HTML comments and backtick or tilde fences before finding section boundaries, with cases for a fenced heading and a tilde fence; the new cases fail before the fix and pass after (R-6 F-01; AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` before the fix: 6 pass, 2 fail, the fenced-heading and tilde-fence cases; after: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, 86 pass, 0 fail.
- [x] T7 `tests/vh-adlc/loop/owner-asks.test.ts` - check the reference as Bun's Markdown renderer sees it: top-level paragraphs and lists of the section count, code, block quotes and comments do not, and the block before O-01 equals S-27; new cases for a fenced comment opener, an indented code block, a fence inside a block quote and an extra instruction in the S-27 paragraph fail before and pass after (R-7 F-01, F-02; AC-01, AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` before the change: 8 pass, 3 fail, the three new cases; after: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/check.test.ts --timeout 60000`, 89 pass, 0 fail.
- [x] T8 `tests/vh-adlc/loop/owner-asks.test.ts` - read L-03, K-01 and K-02 too, with the new L-02 text, and add the position cases and must-fail moves the Test Plan names; the new cases fail because the references still hold the old wording (AC-02, AC-06)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` before T9 and T10: 2 pass, 12 fail; the presence case reports the old L-01 and L-02 wording and the missing L-03, K-01 and K-02, and the must-fail cases cannot find those sentences to move.
- [x] T9 `plugins/vh-adlc/references/loop.md` - the new L-01 and L-02 text, and L-03 in place of step 5's first spec-acceptance sentence; T8's L-01, L-02 and L-03 cases pass (AC-01, AC-02, AC-06)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` after T9: L-01, L-02 and L-03 are reported by no case, including the L-03 removal and move cases; every remaining failure names only K-01 or K-02, which T10 adds.
- [x] T10 `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts` - K-01 in review mode step 5 and K-02 as the last paragraph of Owner-facing summary, then move the spec baseline to this commit with a comment naming this feature; T8 and the compatibility test pass (AC-06)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts --timeout 60000`: before the baseline move the compatibility test failed on the spec body and the K-01 and K-02 cases failed; after `474160df` (K-01, K-02) and the move: 106 pass, 0 fail. `git diff c2eff1d0 474160df` of the spec skill changes only K-01, K-02 and the separately checked Loop routes line.
- [x] T11 `tests/vh-adlc/loop/owner-asks-live.sh`, `tests/vh-adlc/loop/fixtures/owner-asks/`, `tests/vh-adlc/loop/owner-asks-live.test.ts` - the runner and fixtures Design names, with the token handling and output guards; the test, run with `HOME` and `TMPDIR` in empty temporary folders and neither CLI on `PATH`, passes the cases the AC-05 row names (AC-05)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` before the runner existed: 0 pass, 7 fail; after: 7 pass, 0 fail with `HOME` and `TMPDIR` in empty temporary folders and neither CLI on `PATH` (non-empty output refused with its file untouched; output inside a Git work tree, and inside the checkout before it exists, refused; missing token file named with `TMPDIR` still empty; `--scan` names an `sk-ant-` file and a token-value file without printing either, leaves them in place, and passes a clean folder; fixture `AGENTS.md` carries the feature root and docs pin). `bash -n` passes. Together with owner-asks.test.ts: 21 pass; check.test.ts and the compatibility test: 92 pass. The install and session parts need a token and both CLIs, so T12 exercises them.
- [x] T12 `docs/internal/evidence/owner-ask-links/` - run the runner with the token file the orchestrator fills, keep the transcripts and judge them against the AC-05 pass conditions (AC-05)
      Evidence: `owner-asks-live.sh` on 2026-11-28 (22:14 to 22:16, token file removed afterwards): installed Claude Code and Codex files equal to the candidate at `0.41.0`, token scan clean, five sessions, transcripts under `docs/internal/evidence/owner-ask-links/live-2/` (9be94574). Judged against the AC-05 pass conditions: spec acceptance, the empty pass and the changed-target pass meet them; status passes 1 and 2 give the open item in full above the final table in the same message, with the table row naming it and pointing to it, so they do not meet the condition that the item sits inside the final table. The owner chose to ship as is, so that part of AC-05 is a residual for #224.
- [x] T13 `tests/vh-adlc/loop/owner-asks-live.sh`, `tests/vh-adlc/loop/owner-asks-live.test.ts` - the runner fails its scan on any unreadable file, passes the token to `grep` through a file, resolves a relative output folder, fails the run when a session fails or writes nothing, and logs the candidate commit and the compared files' hashes (R-18 F-01, F-03, F-05; AC-05)
      Evidence: `bun test tests/vh-adlc/loop/owner-asks-live.test.ts --timeout 60000` before the change: 7 pass, 3 fail (unreadable file, relative output folder, failed session); after: 10 pass, 0 fail, with stub `claude` and `codex` commands for the session cases. The live run was not repeated; the transcripts under `live-2/` come from the runner before this change.

## Open Questions

None.

## Deferred

- D-01: Owner questions from operations that use `references/loop.md` only for named steps (blog, diagram, audit, triage, maintenance, docs-drift and the others). From: R-1 F-03, stated limit. Verdict: pending.
- D-02: The live runner's sessions can reach the token through a subprocess (bun and git allowed, real HOME); do not run it with a real token until fixed. Follow-up: https://github.com/michielvha/vh-adlc/issues/229. From: R-18 F-02, owner cut on 2026-11-28. Verdict: pending.
- D-03: `covers` omits the evidence folder AC-05's proof relies on. Follow-up: https://github.com/michielvha/vh-adlc/issues/229. From: R-18 F-04, owner cut on 2026-11-28. Verdict: pending.
- D-04: K-02's example `hold <feature>: <reason>` names no commit, unlike the replies L-03 and K-02 ask for. Follow-up: https://github.com/michielvha/vh-adlc/issues/229. From: R-18 F-06, owner cut on 2026-11-28. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-28 | R-1 | spec | `92079848` | gpt-6.2-sol | procedural | 3 blocking, 10 should-fix, 2 nits |
| 2026-11-28 | R-2 | spec | `f98331e1` | gpt-6.2-sol | procedural | 5 blocking, 6 should-fix, 1 nit; convergence trigger fired, no revision |
| 2026-11-28 | R-3 | spec | `1122b93a` | claude-opus-5-5 | procedural | 1 blocking, 0 should-fix, 5 nits; host gating pass the owner chose after R-2 |
| 2026-11-28 | R-4 | spec | `d4beb7d8` | claude-opus-5-5 | procedural | 0 blocking, 1 should-fix, 1 nit |
| 2026-11-28 | R-5 | spec | `bf9c7e21` | claude-opus-5-5 | procedural | clean: 0 blocking, 0 should-fix, 1 summary nit |
| 2026-11-28 | R-5 | spec | `bf9c7e21` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-6 | implementation | `78359ccd` | gpt-6.2-sol | procedural | AC-01 to AC-04 met, AC-05 not verified; 1 blocking, 1 nit |
| 2026-11-28 | R-7 | implementation | `115d353a` | gpt-6.2-sol | procedural | AC-01 to AC-04 met, AC-05 not verified; 1 blocking, 2 nits |
| 2026-11-28 | R-8 | implementation | `70474256` | claude-opus-5-5 | procedural | host gating pass: AC-01 to AC-04 met, AC-05 not verified (T5); 0 blocking, 1 summary nit |
| 2026-11-28 | R-9 | spec | `d286dd2b` | gpt-6.2-sol | procedural | 7 blocking, 6 should-fix, 1 nit |
| 2026-11-28 | R-10 | spec | `c8c13068` | claude-opus-5-5 | procedural | host gating pass: 0 blocking, 5 should-fix, 1 nit |
| 2026-11-28 | R-11 | spec | `1acd84f6` | claude-opus-5-5 | procedural | 1 blocking, 1 should-fix, 3 nits |
| 2026-11-28 | R-12 | spec | `7e4f7c0e` | claude-opus-5-5 | procedural | 1 blocking, 1 nit; convergence trigger fired, no revision |
| 2026-11-28 | R-13 | spec | `5fdf3959` | claude-opus-5-5 | procedural | 0 blocking, 1 should-fix, 1 nit |
| 2026-11-28 | R-14 | spec | `627a5642` | claude-opus-5-5 | procedural | 1 blocking, 1 nit; taken to the orchestrator before any revision |
| 2026-11-28 | R-15 | spec | `e78f0d83` | claude-opus-5-5 | procedural | 0 blocking, 1 should-fix, 1 nit |
| 2026-11-28 | R-16 | spec | `4108cf62` | claude-opus-5-5 | procedural | 0 blocking, 1 should-fix |
| 2026-11-28 | R-17 | spec | `40e40ef9` | claude-opus-5-5 | procedural | clean: 0 blocking, 0 should-fix, 1 nit left unapplied under the nit rule |
| 2026-11-28 | R-17 | spec | `40e40ef9` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-18 | implementation | `11c69eb4` | gpt-6.2-sol | procedural | AC-01 to AC-04 and AC-06 met, AC-05 not met (residual #224); 2 blocking, 4 should-fix |
| 2026-12-12 | R-18 | spec | `47a05c00` | n/a | n/a | accepted by owner |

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

### R-2

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope / Push authority, Design / L-02 and How the parts apply, Acceptance Criteria / AC-02, Test Plan / AC-01 to AC-03
EVIDENCE: The R-1 revision adds “then push only that commit” and says a yes authorises the push. This directs the session that asked to publish, including an orchestrator or a tasks session. `plugins/vh-adlc/references/authority.md:27,37,104-129,213-219` requires the applicable publication authority and preserves writer ownership and handoff. `plugins/vh-adlc/skills/vh-adlc-tasks/SKILL.md:85-86` directs tasks to stop before pushing a claimed feature branch. The proposed wording lets an answer to the shared prompt bypass those rules.
PROPOSAL: Make the push item name who can publish, where the owner gives the required authorization, and which existing procedure governs the write. Keep the asking session read-only unless that procedure authorizes it to act.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary and Background, Scope / Push authority, Design / L-01, L-02, How the parts apply and Upgrade, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 to AC-03 and AC-05
EVIDENCE: The R-1 revision binds the push to a local branch, path and commit. It leaves the approved destination and outgoing history unspecified. A fixed commit can make earlier local commits reachable, and the same local branch and commit can be sent to a different repository if the effective push remote changes. The branch-movement check catches neither case. `plugins/vh-adlc/references/authority.md:68-73` requires repository and account verification, and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:95-104` checks the outgoing range. [Git push reference](https://git-scm.com/docs/git-push)
PROPOSAL: Bind the request and reply to the verified destination repository and ref, the source commit, and the history the push would publish. Recheck that scope and the current authority before acting, resolve an uncertain result against that same destination, and require fresh approval if the effect changes.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope / New test file and Minor version bump, Acceptance Criteria / AC-04, Test Plan / AC-04
EVIDENCE: The R-1 revision puts a strict `origin/main` comparison in the permanent plugin suite. On the first `main` build after merge, the checkout and `origin/main` contain the same version, so the higher-minor assertion fails on the correct release. The workflow runs the suite on pushes to `main` at `.github/workflows/ci.yml:3-5,24-30,70-71`. The existing check at `tests/vh-adlc/check.test.ts:226-233` only compares versions when the package differs.
PROPOSAL: Make the live minor-version comparison a pre-merge check against the exact target commit. Keep permanent checks valid on `main`, and name `plugins/vh-adlc/.claude-plugin/plugin.json` as the comparison path on both refs.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / Minor version bump, Acceptance Criteria / AC-04 and AC-05, Test Plan / AC-04 and AC-05, Sources
EVIDENCE: The R-1 revision allows a replacement minor version when another feature takes `0.41.0`. The AC-05 procedure requires the host to report `0.41.0`, so a correct replacement version fails. The workstream ledger records the assignment and says later merges re-bump. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Use the exact candidate's manifest version in the host check. State the same rule for selecting a replacement version in Scope and AC-04, and cite the ledger for the initial assignment.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Context / Owner summary, Design / L-01 and O-01, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The manual proof added after R-1 inspects an implementation-review request addressed to the orchestrator. AC-05 requires a candidate session to put a decision to the owner. The normal review path dispatches to the reviewer, and its owner handoff is a fallback when dispatch fails (`plugins/vh-adlc/skills/vh-adlc-review/SKILL.md:52-64`). The proposed next status table can also contain zero open questions and satisfy its pass condition without showing a single owner item.
PROPOSAL: Trigger a real owner decision through a named candidate operation and carry a known open decision through two candidate orchestrator status passes. Verify the full item on both passes, then resolve it and check the empty state. 

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background / Marketplace routes, Design / Upgrade, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The delivery proof added after R-1 uses `--plugin-dir` for Claude Code, which loads the source directory directly. For both hosts, the command is run from the feature checkout, and `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-44` reads the manifest relative to that command's script. It can report the candidate version even when the active session loaded an older installation. The pinned `conventions/delivery.md:111-115` requires the real delivery path to be exercised before merge. [Claude Code plugin loading](https://code.claude.com/docs/en/plugins/overview)
PROPOSAL: Install the exact candidate from its marketplace in an isolated profile for each host. Run the version check and a named operation from the plugin root resolved by the active session, and verify the installed reference it reads.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Scope / Push authority, Design / L-01, L-02 and How the parts apply, Acceptance Criteria / AC-01 and AC-02, Test Plan / AC-01 to AC-03 and AC-05
EVIDENCE: The R-1 revision makes a push request the mandatory fallback for a local-only document. `plugins/vh-adlc/references/authority.md:114-123` explicitly supports private drafts without a remote and requests that forbid pushes. The proposed request gives the owner no valid action in either case. The rule also leaves the exact-revision check inside the push path, so a published link to an older draft can appear to satisfy L-01 while the version awaiting acceptance remains local.
PROPOSAL: Require a link to the revision being decided. When publication is unavailable or forbidden, identify the pending decision and its local revision, explain the blocker, and name an available next action if one exists.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary and Background, Design / L-01, O-01, How the parts apply and Upgrade, Acceptance Criteria / AC-01, AC-03 and AC-05, Test Plan / AC-05
EVIDENCE: The R-1 revision requires an exact reply for each answer but allows several items in one S-27 batch to offer the same reply, such as “yes” or “A”. It also leaves the effect of an answer to an earlier version of a repeated item undefined. The orchestrator can apply an owner decision only to the case it names (`plugins/vh-adlc/references/orchestrate.md:25-34,142-148`).
PROPOSAL: Make each offered reply identify the decision within the batch. When the decision's effect or target changes, keep it pending until the owner answers the updated item, and exercise both cases in the manual proof.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter / covers, Context / Background, Scope, Design / O-01, Upgrade and Sentence check, Acceptance Criteria / AC-03 to AC-05, Test Plan / AC-01 to AC-05
EVIDENCE: The R-1 revision adds the skills and authority reference to `covers`, but leaves out other paths it now relies on. `docs/specs/workstream-orchestration.md:404,419` defines S-38 and S-27. Both marketplace manifests select the package exercised by AC-05, and `plugins/vh-adlc/scripts/loop/plugin-version.ts` supplies the version and stale status the design relies on. `tests/vh-adlc/check.test.ts:169-180,226-233` supplies part of the AC-04 proof. Changes to these paths can affect the result without triggering covered-path drift.
PROPOSAL: Add the direct dependencies of the placement, publication, upgrade and proof rules to `covers`. Keep Scope's edit list distinct from the files whose changes require review.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background / Stale sessions, Design / Upgrade, Test Plan / AC-05
EVIDENCE: The upgrade paragraph added after R-1 says installing the plugin makes running sessions stale and triggers the handoff. `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-56` reads Claude's installation record and returns `stale: false` when it finds no applicable record. The status pass branches on that flag at `plugins/vh-adlc/references/orchestrate.md:104-108`. A Codex-only installation can leave the old orchestrator producing the old layout without triggering the stated recovery.
PROPOSAL: Describe when automatic stale detection is available and how the owner starts a replacement when it is unavailable. Have the replacement verify the running package and recover pending questions before it sends the next status table.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Frontmatter goal, Introduction, Context / Owner summary, Scope / In-scope operations, Design / Shared rule and L-01, Acceptance Criteria / AC-01 and AC-05, Open Questions, Sources
EVIDENCE: The scope comment added after R-1 gives the owner's request to fix the orchestrator and put the rule in vh-adlc. It attributes the extension to standalone operation questions to the orchestrator's reading. Both a rule for orchestration and the requests it relays, and a rule for all direct questions from the named operations, address the incident. They impose different day-to-day requirements, and `plugins/vh-adlc/references/orchestrate.md:25-34` reserves scope decisions to the owner. [Scope comment](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7239635275)
PROPOSAL: Cite an owner decision that includes standalone questions from the named operations, or put that scope choice in Open Questions before acceptance.

FINDING: F-12
KIND: factual
SEVERITY: nit
WHERE: Introduction, Context / Owner summary, Scope / In-scope operations, Design / Shared rule and How the parts apply, Acceptance Criteria / AC-05, Test Plan / AC-05
EVIDENCE: The revised introduction and summary say “every” owner question without qualifying the operation, while the goal and Scope enumerate the operations. The summary also promises a manual check of this feature's acceptance request, while AC-05's proof names an implementation-review request. These are mismatches between the summary and the detailed plan.
PROPOSAL: Name the covered operations and the link exception in the summary. Describe the same owner decision and status passes there as in the final Test Plan.

### R-3

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Test Plan / AC-05 row; Acceptance Criteria / AC-05; Design / L-01 and L-02; Context / Owner summary (planned manual check)
EVIDENCE: The AC-05 pass condition reads "Pass when every item gives plain name, a link to the decided revision or \"none\", each answer's effect, where to answer if a session is required, and an exact reply naming the item". L-02 says that when the revision "exists only on a local branch", a session that may not push it should "say exactly where it is, with repository, branch, commit and absolute path, and who can publish it under which procedure". The owner chose that fallback on #207 (comment 7241481613). An item that follows L-02 that way has no link and does not say "none", because a document does exist. So the manual proof fails a correct implementation in exactly the local-only case behind the incident ("Two of the specs existed only on local branches"). The same pass condition also leaves out two parts L-01 requires: "what still needs their separate approval" and the rule that an answer to an earlier, changed version of an item "authorises nothing, so ask again". An item that omits either one would still pass.
PROPOSAL: Write the AC-05 pass condition as L-01 and L-02 state them: a link to the decided revision, "none" when there is nothing to read, or for a local-only revision the session may not push, its repository, branch, commit, absolute path and who can publish it under which procedure. Also require each item to say what still needs separate approval.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context / Background (blog and diagram skill citations)
EVIDENCE: Background cites "The blog skill points only to loop.md step 5 (`plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:20`)". At 1122b93a, line 20 of that file is about the reader rehearsal in `references/blog.md`. The step 5 sentence is at line 24 (`grep -n loop.md` shows `skills/vh-adlc-blog/SKILL.md:24`). The line moved when main merged #154 (5e18d3e3) under this document. The diagram citation (`SKILL.md:14`) is still correct.
PROPOSAL: Cite `plugins/vh-adlc/skills/vh-adlc-blog/SKILL.md:24`.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Frontmatter / covers; Test Plan / AC-04 row
EVIDENCE: The AC-04 proof depends on two tests in `tests/vh-adlc/check.test.ts`: "a package change comes with a version change" (lines 226-234) and "portable and Claude metadata describe one shared package" (lines 169-180). That file is not in `covers`. R-2 F-09 named `tests/vh-adlc/check.test.ts:169-180,226-233` as a proof dependency. The revision after it added the other paths but not this one, and recorded no limit. The archive rules feature (#180) is editing that file now, so a change to these tests would not mark this review stale. The harm stays small because the implementation review runs the tests again.
PROPOSAL: Add `tests/vh-adlc/check.test.ts` to `covers`, or say in Design why it is left out.

FINDING: F-04
KIND: judgement
SEVERITY: nit
WHERE: Design / L-02 and How the parts apply; Acceptance Criteria / AC-02
EVIDENCE: L-02 says "push it first if your operation may push that branch, and otherwise say exactly where it is". The case where the operation may push but the push fails, such as a non-fast-forward rejection on the default branch while other sessions push specs there, is not covered. "Otherwise" refers only to the operation having no push authority. A session could hold the request back, or send it with a link to a revision that does not exist on the remote.
PROPOSAL: Add to L-02 that a push which fails or whose result is unknown is handled the same as a branch the operation may not push: say exactly where the revision is, with no link.

FINDING: F-05
KIND: factual
SEVERITY: nit
WHERE: Design / Upgrade paragraph
EVIDENCE: Design says the existing upgrade path (`orchestrate.md:154-178`) means "the replacement orchestrator collects each sub-session's state again, rechecks each pending owner item and its link, and puts them in the new layout". Those lines say only that the replacement "asks each paused sub-session to report its state again by message, records those reports and replaces the sub-sessions". The link check comes from `orchestrate.md:146` ("Verify every fact and link before relaying it."). Nothing in 154-178 rechecks owner items.
PROPOSAL: Cite `orchestrate.md:146` for the link recheck, and say that the new layout comes from the replacement reading the new `references/loop.md`.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Frontmatter / goal; Introduction
EVIDENCE: The goal says every item "links what to read". The introduction says each item "links it". L-01 allows "a plain statement that there is none", and L-02 allows giving a location instead of a link for a local-only revision the session may not push. The Owner summary states both exceptions correctly.
PROPOSAL: Change the goal and the introduction to say "links what to read, or says where it is when it cannot be linked", to match L-01 and L-02.

### R-4

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / AC-05 row; Design / L-02; Acceptance Criteria / AC-02; Context / Owner summary (second paragraph)
EVIDENCE: The revision after R-3 (d4beb7d8, applying R-3 F-04) extends L-02 to "otherwise, or when the push fails or its result is unknown, give no link and say exactly where it is". The other places that state this fallback now say different things. The AC-05 pass condition allows the location form only "for a local-only revision the session may not push or failed to push" and then says "Fail on any item that gives only a number or omits one of these parts". The Owner summary says "one that may not, or whose push fails". AC-02 still says only "pushed first when the operation may push it, or otherwise to be located exactly", with no mention of a failed push. Take an item whose push result is unknown, such as a push that timed out, and that correctly follows L-02 by giving the location with no link. Under a strict reading that item matches none of the AC-05 alternatives and would be failed, so the manual proof could reject a correct output. Whether "failed to push" includes "result unknown" is left to the tester. The case is rare during a manual run, so this is should-fix and not blocking.
PROPOSAL: Use L-02's wording in the AC-05 pass condition ("may not push, whose push failed, or whose push result is unknown") and in the Owner summary. Add "or the push fails or its result is unknown" to AC-02 so that all four places state the same rule.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Design / L-02 and How the parts apply
EVIDENCE: L-02 now says "give no link" (added in d4beb7d8). It will be appended to the same section of `plugins/vh-adlc/references/loop.md` that already says, at lines 14 and 18, "In updates, approval requests and handoffs ... For unpublished work, label it local and link the actual file using its absolute path." Design says the existing local-path fallback "stay[s] for ordinary updates" and that L-01 and L-02 are stricter for owner items. That explanation lives only in this document, not in the reference the agent reads. The existing sentence also names approval requests directly. So one agent may give a local file link and another none, depending on which sentence it treats as taking precedence. Either output would still give the location, so the effect on the owner is small.
PROPOSAL: Write "give no hosted link" in L-02, or add "instead of the local file link above" to it, so that the reference itself says which sentence wins for owner items.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary (fourth paragraph, review and validation state)
EVIDENCE: The summary's validation paragraph ends with R-3: "The host gating review you chose, R-3, found one blocking gap ... This revision fixes it and five small wording points. R-4 found no blocking issue; the revision after it states the
failed or unknown push fallback the same way everywhere and says that, for owner items, it replaces the
local file link. R-5 at `bf9c7e21` is clean. Since acceptance, the sentence test and the version checks pass on the feature branch, and the
Codex implementation reviews R-6 and R-7 found AC-01 to AC-04 met. Each also found one blocking gap in how the
sentence test read Markdown; T6 and T7 fixed both, the second by checking Bun's rendered Markdown. The host
gating review R-8 found AC-01 to AC-04 met with nothing blocking. The live-session check (AC-05) and a
full-suite run in CI are still to come before merge." The Review Log now also has R-4 at `d4beb7d8` ("0 blocking, 1 should-fix, 1 nit"), and the current revision (bf9c7e21) applies R-4 F-01 and F-02: it makes the failed or unknown push fallback the same in the Owner summary, L-02, AC-02 and AC-05, and adds "give no hosted link and, instead of the local file link above" to L-02. The summary does not mention R-4 or those changes. `conventions/feature-documents.md` (Owner summary in Context) says to refresh the summary "when scope, proof or decisions change and before asking for acceptance". This changes nothing an implementer builds or a proof checks. I checked the rest of the diff since d4beb7d8 and the sections that state L-02 and its fallback (Owner summary, Design / L-02, AC-02, Test Plan / AC-05). All four now state the same rule, and L-02's "the local file link above" correctly points to `plugins/vh-adlc/references/loop.md:18` in the section L-02 is appended to. `vh-adlc lint` passes. `vh-adlc gate planned` fails only on `spec_review_fresh` (baseline-changed) and `accepted`, which is expected before this review and acceptance are recorded.
PROPOSAL: Add one sentence to the summary's validation paragraph saying R-4 found no blocking issues and that this revision makes the failed or unknown push fallback the same everywhere and says the hosted link rule replaces the local file link for owner items.

### R-6

CRITERION: AC-01 `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
VERDICT: met
EVIDENCE: At `78359ccd`, I compared `plugins/vh-adlc/references/loop.md:22` with the accepted L-01 text. The live paragraph matches exactly. `bun test tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` passed all six tests, including the check that rejects removing the requirement for an exact reply.

CRITERION: AC-02 `references/loop.md`, under the same section, requires the link to point at the revision being decided, and a local-only document to be pushed first when the operation may push it, or, when it may not or the push fails or its result is unknown, to be located exactly (repository, branch, commit, absolute path) with who can publish it, as L-02 states.
VERDICT: met
EVIDENCE: At `78359ccd`, I compared `plugins/vh-adlc/references/loop.md:24` with the accepted L-02 text. The live paragraph matches exactly, including the fallback for a failed push or unknown result. The sentence suite passed all six tests. F-01 records limits in the automated proof.

CRITERION: AC-03 `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
VERDICT: met
EVIDENCE: At `78359ccd`, I compared `plugins/vh-adlc/references/orchestrate.md:148` and `:150` with S-27 and O-01. They match exactly and are consecutive live paragraphs in Communication and stops. The sentence suite passed all six tests. F-01 records limits in the automated proof.

CRITERION: AC-04 Both plugin manifests carry the same version, changed from `origin/main`'s.
VERDICT: met
EVIDENCE: I read both manifests from `78359ccd` and from the dispatch clone's `origin/main` at `f8fb4710`. Both candidate manifests carry `0.41.0` and both base manifests carry `0.37.0`. `bun test tests/vh-adlc/check.test.ts tests/vh-adlc/loop/owner-asks.test.ts --timeout 60000` passed all 84 tests, including the manifest and version-change checks.

CRITERION: AC-05 A session running the installed candidate plugin puts a spec acceptance request to the owner with every part L-01 and L-02 name, and an orchestrator running it shows one known open item in full in two consecutive status tables, then the one-line empty state once nothing waits.
VERDICT: not verified
EVIDENCE: I installed `78359ccd` from a scratch copy into isolated Claude Code and Codex configurations. The installed references matched the target files byte for byte, and `bun scripts/loop/cli.ts context` from each installed package reported `0.41.0`. Neither isolated configuration was signed in, so I could not observe a live spec acceptance request, the repeated status tables, or the empty state.

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design and Test Plan / AC-01, AC-02, AC-03 sentence proof, `tests/vh-adlc/loop/owner-asks.test.ts:54`
EVIDENCE: At `78359ccd`, the checker looks for the next `##` heading before removing fenced code and recognises only backtick fences. In scratch copies, adding a backtick-fenced `## Example heading` before the unchanged L-02 made the presence test report L-02 missing. Wrapping L-02 or O-01 in a tilde fence left all six tests passing in each copy.
PROPOSAL: Exclude fenced code and HTML comments before identifying section boundaries and checking paragraph order. Add regression cases for a fenced heading and for required text inside a tilde fence.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary, `docs/specs/owner-ask-links.md:70`
EVIDENCE: The summary says “no test has run yet” at `78359ccd`. The same commit records automated evidence for AC-01 through AC-04, and both checker files passed in this review.
PROPOSAL: Update the summary with the observed automated checks and the pending live-session check.

### R-7

CRITERION: AC-01 `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
VERDICT: met
EVIDENCE: At `115d353a`, I compared `plugins/vh-adlc/references/loop.md:22` with accepted L-01. The text matches exactly and appears as a standalone paragraph under the required heading. All eight tests in `owner-asks.test.ts` passed, including the case that removes the exact-reply requirement.

CRITERION: AC-02 `references/loop.md`, under the same section, requires the link to point at the revision being decided, and a local-only document to be pushed first when the operation may push it, or, when it may not or the push fails or its result is unknown, to be located exactly (repository, branch, commit, absolute path) with who can publish it, as L-02 states.
VERDICT: met
EVIDENCE: At `115d353a`, `plugins/vh-adlc/references/loop.md:24` matches accepted L-02 exactly and appears as a standalone paragraph under the required heading. It includes the fallback for denied, failed and unknown pushes. The eight sentence tests passed on the unmodified reference. F-01 records limits in that checker.

CRITERION: AC-03 `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
VERDICT: met
EVIDENCE: At `115d353a`, I compared `plugins/vh-adlc/references/orchestrate.md:148` and `:150` with S-27 and accepted O-01. The text matches exactly, and the two are consecutive standalone paragraphs in Communication and stops. The eight sentence tests passed on the unmodified reference. F-02 records a limit in the placement check.

CRITERION: AC-04 Both plugin manifests carry the same version, changed from `origin/main`'s.
VERDICT: met
EVIDENCE: Both manifests at `115d353a` carry `0.41.0`, and both at the dispatch clone's `origin/main` (`f8fb4710`) carry `0.37.0`. Both named version tests passed, and the two checker files passed all 86 tests together. I stopped the full macOS plugin suite after it reported failures, including diagram and process tests that also failed at accepted baseline `bf9c7e21`.

CRITERION: AC-05 A session running the installed candidate plugin puts a spec acceptance request to the owner with every part L-01 and L-02 name, and an orchestrator running it shows one known open item in full in two consecutive status tables, then the one-line empty state once nothing waits.
VERDICT: not verified
EVIDENCE: I installed `115d353a` from a scratch copy in isolated Claude Code and Codex configurations. Both installed references matched the candidate byte for byte, and `bun scripts/loop/cli.ts context` reported `0.41.0` from each installed package. Both hosts reported they were signed out, so I did not observe the acceptance request, the two status tables or the empty state.

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / sentence check, Test Plan / AC-01 to AC-03, `tests/vh-adlc/loop/owner-asks.test.ts:48`
EVIDENCE: In a scratch copy of `115d353a`, I put a fenced example containing the literal `<!--` before the unchanged L-02 paragraph and a separate closed HTML comment after it. Bun rendered L-02 as a live paragraph, but the checker reported it missing. The checker strips comments before identifying fences, so the comment match swallowed the live paragraph. All eight tests also passed when I moved L-02 into a four-space-indented code block or a fenced code block within a block quote.
PROPOSAL: Identify Markdown block boundaries before checking for the required prose. Add regression cases for the live paragraph between the fence and comment and for both forms of code block.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Design / O-01 placement and sentence check, Test Plan / AC-01 to AC-03, `tests/vh-adlc/loop/owner-asks.test.ts:89`
EVIDENCE: In a scratch copy of `115d353a`, I added "Verify that the issue labels are current." after S-27 in the same paragraph. All eight tests passed even though the paragraph immediately before O-01 now contains another instruction after S-27. The checker accepts a substring match. This only widens the wrong-placement check in the Test Plan row already reviewed in R-5.
PROPOSAL: Compare the preceding live paragraph with the normalised S-27 text.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Tasks / T4, `docs/specs/owner-ask-links.md:238`
EVIDENCE: Checked T4 includes a passing full plugin suite in its done condition. The evidence beneath it reports an 18-file run with two failures, and the limitations leave the full run to Linux CI at ship.
PROPOSAL: Record the focused result as observed and mark the full-suite check as pending until a passing run is observed at the applicable commit.

### R-8

CRITERION: AC-01 `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
VERDICT: met
EVIDENCE: Two checks at `70474256`. First, `grep -cxF` of the Design L-01 text finds exactly one whole-line match in `plugins/vh-adlc/references/loop.md` and none in `orchestrate.md`. That match is the paragraph after the existing link rule, under `## Link the work you refer to`. Second, `PATH=gnubin bun test tests/vh-adlc/loop/owner-asks.test.ts tests/vh-adlc/check.test.ts --timeout 60000` (Bun 1.4.5, the version CI pins) gave 89 pass, 0 fail. The owner-asks file alone gave 11 pass, 0 fail, including the case that rewords "the exact reply for each answer". Limitation: I ran these on macOS only, not the full suite.
CRITERION: AC-02 `references/loop.md`, under the same section, requires the link to point at the revision being decided, and a local-only document to be pushed first when the operation may push it, or, when it may not or the push fails or its result is unknown, to be located exactly (repository, branch, commit, absolute path) with who can publish it, as L-02 states.
VERDICT: met
EVIDENCE: At `70474256`, the Design L-02 text matches exactly one whole line of `plugins/vh-adlc/references/loop.md`. It is the next paragraph in the same section and includes the fallback for a denied, failed or unknown push. In the same 89-pass run, the L-02 cases (backtick fence, tilde fence, indented code, fence inside a block quote, HTML comment) each failed the check as expected. I also changed scratch copies of the reference outside the repository. With L-02 in a table cell the check reports L-02 missing. With L-02 inside a `<details>` block, or in inline code within a paragraph, it still counts as present, and in both cases the text stays readable as a paragraph.
CRITERION: AC-03 `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
VERDICT: met
EVIDENCE: At `70474256`, the Design O-01 text matches exactly one whole line of `plugins/vh-adlc/references/orchestrate.md`. It is the paragraph directly after the S-27 paragraph, which is exactly the text of `- S-27:` in `docs/specs/workstream-orchestration.md`. Both sit in `## Communication and stops`. In the same run, these placement cases each failed the check as expected: O-01 moved to Close-out, O-01 moved to the end of its section, and an extra instruction added to the S-27 paragraph. All 11 owner-asks tests passed on the unmodified reference.
CRITERION: AC-04 Both plugin manifests carry the same version, changed from `origin/main`'s.
VERDICT: met
EVIDENCE: At `70474256`, `plugins/vh-adlc/plugin.json` and `plugins/vh-adlc/.claude-plugin/plugin.json` both read `0.41.0`. Both files read `0.37.2` at `origin/main` `3a593d69`, which is also the merge base. `PATH=gnubin bun test tests/vh-adlc/check.test.ts -t "version change|one shared package" --timeout 60000` gave 3 pass, 0 fail. `git diff --stat 3a593d69 HEAD` touches only the spec, the two manifests, `loop.md`, `orchestrate.md` and the new test file, as Scope says. Limitations: the full `bun test tests/vh-adlc --parallel` suite was not run on this Mac, and the minor-bump hand check against the merge target is due before merge.
CRITERION: AC-05 A session running the installed candidate plugin puts a spec acceptance request to the owner with every part L-01 and L-02 name, and an orchestrator running it shows one known open item in full in two consecutive status tables, then the one-line empty state once nothing waits.
VERDICT: not verified
EVIDENCE: The Test Plan's AC-05 manual procedure exists. I did not install the candidate in a live session or watch a spec acceptance request, two status passes or the empty state; that is task T5, which is still open. Limitations: I did not run this check.
FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary (fourth paragraph, review and validation state)
EVIDENCE: The summary says "Since acceptance, the sentence test and the version checks pass on the feature branch, and the Codex implementation review R-6 found AC-01 to AC-04 met. The live-session check (AC-05) is still to run before merge." The Review Log also has R-6 and R-7 each recording "1 blocking", and T6 and T7 rebuilt the sentence test on Bun's Markdown renderer in response. The summary mentions none of this, so it reads as if implementation review found nothing to fix. The previous revisions left this out. It changes nothing an implementer builds or a proof checks.
PROPOSAL: Add one sentence saying R-6 and R-7 each found one blocking gap in how the sentence test read Markdown, and that T6 and T7 fixed both.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / spec skill edits and checker, Design / K-01 and K-02, Acceptance Criteria / AC-06, Test Plan / AC-04 and AC-06, `covers`
EVIDENCE: `tests/vh-adlc/direct-operation-compatibility.test.ts:11,17-22,101-114` compares the spec skill body with its approved baseline after stripping only named sections. I fetched the baseline at `c2eff1d0300af93f8aed228dcff68e6c55714ecf` and applied the comparison in memory. The exported skill matched. Applying K-01 and K-02 made it differ. Both edits fall inside the compared body, so the full suite required by the Test Plan rejects a correct implementation of this revision.
PROPOSAL: Include the compatibility test in Scope and `covers`. Teach it to allow exactly the approved acceptance changes while preserving its check on the rest of the skill.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and live-check revision, Scope / proof files, Acceptance Criteria / AC-05, Test Plan / AC-05, Tasks / T5, `covers`
EVIDENCE: `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:122-126` requires a committed script that reruns an agent-session proof and keeps its transcript so the reviewer can run it too. The revised AC-05 still tells the reviewer to wait for the next real acceptance request and use a live orchestrator. It names no runner or repeatable fixture. `tests/vh-adlc/direct-operation-compatibility.test.ts:14-16` identifies the runner rule as owner-approved.
PROPOSAL: Name and cover a test-only runner that starts fresh candidate sessions against disposable fixtures and keeps transcripts. Make the acceptance request, repeated status passes and empty state reproducible without changing a live feature or workstream.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Scope / L-03 and K-01, Design / L-03 and K-01, Acceptance Criteria / AC-06, Test Plan / AC-06
EVIDENCE: L-03 requires an acceptance item when "reporting finished spec work to the owner or requesting spec acceptance". K-01 requires a clean review, empty Open Questions and a need for acceptance. `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:196-199` supplies a concrete counterexample. A clean drift re-review with the accepted baseline intact finishes spec work and keeps the existing acceptance. The revised L-03 still requires a new acceptance item in that report.
PROPOSAL: Require the summary when reporting finished spec work. Require an acceptance item only when the existing review and acceptance rules call for one, and cover a finished report that needs no new acceptance.

FINDING: F-04
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and live-check revision, Scope / L-02, L-03 and K-02, Design / L-01 through L-03 and K-02, Acceptance Criteria / AC-01, AC-02, AC-05 and AC-06, Test Plan / AC-05 and AC-06
EVIDENCE: The revision makes L-03 and K-02 require the document to be linked at the reviewed commit. L-02 says to give no hosted link when that commit exists only locally and publication is prohibited, fails or has an unknown result. A reviewed local revision on a claimed feature branch can meet the acceptance gate without being published. In that case the new acceptance instructions demand the link that L-02 forbids, while AC-05 accepts the location fallback.
PROPOSAL: Make L-03 and K-02 explicitly use L-02's location fallback whenever the reviewed commit cannot be linked. Exercise that case through the actual spec acceptance step.

FINDING: F-05
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal, Introduction, Context / Owner summary and live-check revision, Design / L-01, L-03, K-02 and owner replies, Acceptance Criteria / AC-01, AC-05 and AC-06, Test Plan / AC-05
EVIDENCE: L-01 invalidates an answer after the target or effect changes, but K-02 gives bare `accept` as the example reply. A spec session can ask for acceptance at X, re-ask at Y, then receive a delayed `accept` to X. The two replies are identical, and the design supplies no way to bind the reply to the decision it answers before the session records acceptance at Y. AC-05 mentions changed items but its procedure never changes one or submits the earlier reply.
PROPOSAL: Bind each action-authorising reply to the reviewed commit or exact decision it approves, using the reply text or an explicit host reply reference. Exercise a delayed reply after the target changes and require a fresh reply before recording acceptance or acting.

FINDING: F-06
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary and Background, Scope / publication authority, Design / L-02, publication example and upgrade and rollback, Acceptance Criteria / AC-02 and AC-05, Test Plan / AC-05
EVIDENCE: L-02 makes permission to push the branch the condition for publishing before asking. Its example at lines 229-231 says a spec without a `branch` field is pushed to the default branch by the spec operation. `plugins/vh-adlc/references/authority.md:14,44-48` grants that publication for a direct invocation and limits it to the feature document and onboarding files. Generic selection needs separate publication authority. A branch can also contain outgoing work outside the permitted delivery. In either case the spec's instruction can lead to an unauthorised push.
PROPOSAL: Make the condition permission for the exact repository, destination and outgoing changes under the current operation and its delivery checks. Use the location fallback when that permission or push outcome is uncertain.

FINDING: F-07
KIND: factual
SEVERITY: blocking
WHERE: Context / Owner summary, Design / L-01 and K-02, Acceptance Criteria / AC-01, AC-05 and AC-06, Test Plan / AC-05
EVIDENCE: L-01 requires replies to name the item when several are asked together. K-02 gives `hold with a reason` as an example for a spec acceptance item. The AC-05 pass condition requires an exact reply naming the item on every item, even when a standalone request names the feature and has an unambiguous hold reply. The proof rejects a response the design expressly allows.
PROPOSAL: Match the manual pass condition to the final reply rule. Give separate must-pass examples for a standalone reply and two items in a batch.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and live-check revision, Scope / O-01, Design / O-01 and status-table layout, Acceptance Criteria / AC-03 and AC-05, Test Plan / AC-05, Tasks / T5
EVIDENCE: The summary says the first live check passed for the orchestrator. `docs/internal/evidence/owner-ask-links/step3a.txt:14-24` and `step3b.txt:14-24` each show the owner item in a separate table above the final sub-session table. O-01 requires the full item in the table that ends the pass, and S-38 requires one table for both. The proof lists the item's fields without explicitly checking that they appear in the final table.
PROPOSAL: Record the first run as evidence that the item stayed readable across passes, with the combined-table check still open. Require both nonempty passes to put the full item in the same final table as the sub-sessions.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Scope / L-03, K-01 and K-02 placements, Design / placement and sentence checks, Acceptance Criteria / AC-06, Test Plan / AC-06
EVIDENCE: The revised check asks for each sentence in a top-level paragraph or list within its named section. That can pass with K-01 in review step 4 instead of step 5, K-02 before another summary paragraph, or L-03 elsewhere in Report after deleting the old acceptance sentence. The existing helper also flattens an entire ordered list into one block at `tests/vh-adlc/loop/owner-asks.test.ts:73,100-103`.
PROPOSAL: Check the specified step or paragraph position for each replacement. Add a must-fail case that moves each sentence within its correct section.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal, Context / Owner summary, Design / L-01, L-02 and artifact handling, Acceptance Criteria / AC-01, AC-02 and AC-05, Test Plan / AC-05
EVIDENCE: The revision adds "at its exact commit" to L-02, while L-01 also promises usable links for issues. An issue-only decision has no Git commit. An unpublished conflict can also concern a working-tree version that no commit contains. `plugins/vh-adlc/references/authority.md:75-81` expressly makes a concurrent edit a reason to stop with a question. Neither artifact can truthfully use the exact-commit format, and both can be relevant to the owner's decision.
PROPOSAL: State which artifacts use commit links. For issue-only decisions and uncommitted local material, specify the location and the contents or state the owner is being asked to decide on without creating new publication authority.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and Background, Scope / plugin version, Acceptance Criteria / AC-04, Test Plan / AC-04 and AC-05, Tasks / T2
EVIDENCE: Scope names `0.41.0` unless an earlier merge has taken that version. AC-04 and the two named automated checks establish matching manifests and a changed version, while the hand check requires a higher minor and patch 0. If another feature lands at `0.42.0` while skipping `0.41.0`, Scope still calls for `0.41.0`, the automated checks can pass, and the hand check rejects it.
PROPOSAL: Use the same version rule in Scope, AC-04 and its proof. Keep the assigned version while it is above the exact merge target and available, then select a free higher minor when the target catches up or passes it.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary and live-check revision, Design / installation and upgrade, Test Plan / AC-05
EVIDENCE: The first build and the revised build can both report `0.41.0` and contain the same L-01. Those are the only installed-content checks AC-05 names. `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-55` reads the running manifest's version. A stale installation of the first build can therefore pass the identity check before the test reaches the acceptance behavior the revision changed.
PROPOSAL: Verify the active session's installed reference and spec skill against the exact candidate bytes or a candidate manifest of their digests before checking behavior.

FINDING: F-13
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary, Test Plan / AC-04 and AC-05, Tasks / T4 and T5
EVIDENCE: T4 is the first unchecked task and can only be closed by Linux CI on a branch pushed at ship. `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:114-129` takes the first unchecked task and forbids pushing. The feature normally remains routed to implementation while a task is open. `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:92-93` allows an explicit in-progress ship, but the task list gives no route to that handoff before the revised implementation and live proof.
PROPOSAL: Give the implementation tasks local done conditions and keep the full Linux suite as a separate pre-merge check. If an in-progress push is needed for proof, name the exact handoff and the existing ship authority it requires.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary and Background, Design / upgrade and sentence-check citations, Sources
EVIDENCE: The summary still says the new file checks three sentences and that the sentence test passes before describing the revision to six. On this export, the focused Bun run gave 2 pass and 9 fail because the checker still expects three IDs and the reference still has the earlier L-02. Background also says the orchestration checker reads only the original spec, but `tests/vh-adlc/check.test.ts:535-551` now merges the archive amendment. The S-38, S-27, handoff and relay citations point to lines before their current locations. Sources omits the option A comment cited in Scope.
PROPOSAL: Mark prior check results as belonging to the first build and state what remains for the revision. Refresh the citations against this tree and list the option A source.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / L-03, K-01 and K-02; Acceptance Criteria / AC-05 and AC-06; Test Plan / AC-05; Context / Owner summary (revision after the live check)
EVIDENCE: L-03 says "end with the acceptance item", K-01 says "end it with the acceptance item that section describes" and K-02 says "End every acceptance or renewed acceptance request with one item". The spec skill's owner-list triage, which applies at this docs revision, says the full list of unapplied nits "follows in a section headed `All unapplied nits` at the end of the same reply" (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:191-194`). The convention says the same (`conventions/feature-documents.md:276-277` at 1fbe501b). So an acceptance request with any unapplied nit cannot end with both. A session following K-02 breaks the triage rule, and one following the triage rule fails the AC-05 pass condition "ends with one item". The "end" wording dates from the d286dd2b revision, and this revision rewrote L-03 and K-02 without resolving it.
PROPOSAL: Say where the acceptance item goes relative to the `All unapplied nits` section, for example as the last block before it, in L-03, K-01 and K-02. Make the AC-05 pass condition and fixture match that, with one must-pass case where unapplied nits follow the item.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design / L-01 and How the parts apply (reply bullet); Acceptance Criteria / AC-01 and AC-05; Test Plan / AC-05; Context / Owner summary (R-9 paragraph)
EVIDENCE: How the parts apply says "A reply that authorises an action names what it approves, such as the reviewed commit in a spec acceptance." Sessions read only the six sentences, though, and only L-03 and K-02 make replies name a commit. L-01 asks only for "the exact reply for each answer, naming the item when several are asked together", then says an answer to an earlier version "authorises nothing, so ask again". For an orchestrator item that is not a spec acceptance, such as a handoff or an S-45 archive approval, the reply to a changed item can be word-for-word the same as the reply to its earlier version. The session then cannot tell the two apart, so R-9 F-05's problem is fixed only for spec acceptance. The AC-05 changed-target pass can still pass, because its fixture reply names the earlier target. So the proof does not catch the gap.
PROPOSAL: Put the binding into L-01 itself, for example "the exact reply for each answer, naming what it approves when the answer authorises an action". Alternatively, narrow the How the parts apply bullet and the summary to spec acceptance.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Delivery; Tasks / T3, T4 and T5; Context / Owner summary (revision after the live check)
EVIDENCE: Design now says "Delivery: the implementation tasks have local done conditions." Tasks still has T4's done condition "and so does `bun test tests/vh-adlc --parallel --timeout 60000`", with the residual "until the full suite is observed passing, on Linux CI for the pushed branch at ship". T5 still says "run the AC-05 manual procedure". T3 is still ticked for the old L-02. No task covers the new L-02 text, L-03, K-01, K-02, moving the compatibility baseline, the new test cases or the runner. `vh-adlc next` sends a planned document that already has tasks to implement, not to tasks (rules `next` at 1fbe501b). Implement takes the first unchecked task (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:116`), which is T4, and T4 cannot close locally. R-9 F-13 is therefore still open, and the new Design sentence is false against the tree.
PROPOSAL: Re-plan the unchecked tail before acceptance. Tasks is outside the baseline, so this does not make the review stale. Add one task per new change with a local done condition, give T4 a local done condition and replace T5 with a task that builds and runs the runner.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Design / AC-05 runner paragraph; Scope / runner and fixtures; Test Plan / AC-05
EVIDENCE: The runner runs "fresh `claude -p` sessions with read-only tools", starting with "a spec acceptance request for that commit". The spec operation reaches its acceptance step only after loop steps 1 to 3. It runs the installer through Bash, calls `knowledge`, and runs `git fetch origin` before `fresh` and `gate` (`plugins/vh-adlc/references/loop.md:76-91,150-163`). K-01 also needs a clean review at X and an empty Open Questions. The design does not say whether "read-only tools" includes Bash. It also does not say whether the fixture repository carries an `AGENTS.md` with a feature root and docs pin, a clean spec review row for the committed X and no open questions, or what prompt starts the session. With no remote and no Bash, the session would report `deterministic checks unavailable` and might never make an acceptance request. Two implementers could build runners that differ on whether AC-05 can be executed at all.
PROPOSAL: Name the fixture's required contents: the `AGENTS.md` lines, a reviewed commit X with a clean review record after it, and empty Open Questions. Also name the tool set, including any read-only Bash commands, and the prompt that triggers each session, so that a correct candidate reaches the acceptance step.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / AC-05; Design / AC-05 runner paragraph; Context / Background (marketplaces) and Design / Upgrade
EVIDENCE: Until R-9, the AC-05 row also installed the candidate "in an isolated Codex home through `.agents/plugins/marketplace.json`" and checked that it loaded. That check answered R-1 F-09 under `conventions/delivery.md:111-114` ("Before merge, a check rebuilds each artifact the way that path builds it"). This revision's runner installs into Claude Code only, and the Codex route is now checked by nothing beyond the static marketplace test. Background still names both install routes (`README.md:39-64`), `covers` still lists `.agents/plugins/marketplace.json`, and Upgrade still discusses Codex-only installs. The revision dropped the check without saying so.
PROPOSAL: Keep a Codex install check in the runner, comparing installed bytes as for Claude Code, or state in Design why the static marketplace test covers that delivery path.

FINDING: F-06
KIND: factual
SEVERITY: nit
WHERE: Context / Background (version bullet, archive rules bullet) and Background / Harm
EVIDENCE: Background says both manifests "are at `0.37.2` on main at this revision". `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` gives `"version": "0.38.0"`. The archive rules bullet cites `docs/specs/orchestration-archive-rules.md` "on `origin/spec/orchestration-archive-rules`", and Harm says that feature "is editing" `references/orchestrate.md`. But #213 has merged (`b251cc2d`), and that document is in this tree. This revision touched the archive bullet without updating either fact. The version rule in Scope is unaffected.
PROPOSAL: Give main's current version and cite the merged archive rules document in the tree.

R-9 resolution: F-01 resolved (compatibility test in Scope, covers, AC-06 and Test Plan). F-02 resolved in substance (committed runner and fixture, though see F-04 and F-05 above). F-03 resolved (acceptance item only when acceptance is asked for, drift case stated). F-04 resolved (L-03 and K-02 use the location fallback). F-05 resolved for spec acceptance only (see F-02 above). F-06 resolved (L-02 conditions on publishing exactly that change, with the fallback when uncertain). F-07 resolved (standalone and batch reply rules in the pass condition). F-08 resolved (final-table check, earlier results credited to the first build). F-09 resolved (position checks and must-fail moves). F-10 resolved (issue, PR and uncommitted material). F-11 resolved (one version rule in Scope, AC-04 and its proof). F-12 resolved (installed bytes compared). F-13 not resolved (see F-03 above). F-14 resolved apart from the stale facts in F-06 above. `vh-adlc lint` passes at the target, and `next` returns `spec review`. Repository: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links, document /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-11

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / AC-05 runner paragraph (Install bullet and Token handling); Test Plan / AC-05; Scope / runner and fixtures bullet; Context / Owner summary ("never writes it anywhere")
EVIDENCE: This revision adds the token rule. The Install bullet creates "an isolated Claude Code configuration directory and an isolated Codex home under the output directory". The precedent it cites does the same (`plugins/vh-adlc/scripts/triage/controller-clients.ts:5`, `profile=join(output,"control-profile")`). The scan covers only "every kept transcript", and on a hit the runner fails "without keeping the transcripts", which leaves the profiles in place. The Test Plan runs `owner-asks-live.sh <checkout> <out>` and commits the transcripts under `docs/internal/evidence/owner-ask-links/`, and nothing keeps `<out>` outside the checkout. Claude Code writes its own session logs, with every tool call and its output, inside the configuration directory. The sessions get Bash limited to `bun`, and `bun` runs any script (for example `bun -e` printing `process.env`, which holds `CLAUDE_CODE_OAUTH_TOKEN`). Read is unrestricted and can open `~/.config/vh-adlc/claude-token` while the file exists. Any token that reaches those logs sits under the output directory, where the scan never looks, and can be committed to a public repository with the evidence. The Owner summary's "never writes it anywhere" holds only for the runner's own output, not for the child sessions' logs. This is a credential exposure path, which is always blocking.
PROPOSAL: Create both profiles in a temporary directory outside the checkout and outside the output directory, and delete it on exit, success or failure. Before reporting success, scan every file left under the output directory, not only the transcripts. Narrow the Owner summary sentence to match.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context / Owner summary (second paragraph, "Revision after the live check" and R-9 paragraphs); Design / L-01 and How the parts apply (reply and acceptance-order bullets)
EVIDENCE: This revision changes L-01 so that every authorising reply names what it approves ("naming what it approves when it authorises an action"), and How the parts apply now covers handoffs ("the session and feature") and archive approvals ("the sessions"). It also places the acceptance item before the `All unapplied nits` section in L-03, K-01 and K-02. The summary still describes reply binding for acceptance only ("Replies name the commit they accept, so a late \"accept\" for an older revision authorises nothing"), and its second paragraph lists "the exact reply" with no binding. It says nothing about the nits ordering or about R-10. The convention asks the summary to "Explain material changes since the last accepted scope" and to be refreshed "before asking for acceptance" (`conventions/feature-documents.md`, Owner summary in Context). The summary does cover this revision's Codex check and token rule, so only these two behaviour changes are missing.
PROPOSAL: Add one or two sentences saying that every reply that authorises an action now names its target (commit, session and feature, or sessions), and that the acceptance item comes last apart from the full list of unapplied nits.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Acceptance Criteria / AC-06; Scope / L-03 bullet
EVIDENCE: R-10 F-01 named AC-06. This revision fixed L-03, K-01, K-02, AC-05 and the AC-05 row, but AC-06 still reads "The spec acceptance request ends with the L-01 item in all three places", and Scope still says L-03 makes "the acceptance request ends with the item L-01 lays out". Both disagree with Design's "followed only by any `All unapplied nits` section". AC-06's "at the positions Design names" lets a careful reviewer read it correctly, so nothing built changes. Apart from this leftover wording, R-10 F-01 is resolved.
PROPOSAL: Change "ends with" in AC-06 and the Scope bullet to "closes with ... followed only by any `All unapplied nits` section", matching K-02.

FINDING: F-04
KIND: factual
SEVERITY: nit
WHERE: Scope / runner and fixtures bullet; Design / AC-05 runner paragraph
EVIDENCE: Scope still says the runner "installs the candidate into a signed-in, isolated Claude Code profile" and "runs fresh read-only sessions". Design now has the runner create both a Claude Code profile and a Codex home itself, authenticate through the token file, and give the sessions Bash limited to `git`, `bun`, the installer and the binary. Those commands can write, so the sessions are not read-only. Design and AC-05 are explicit, so an implementer follows them; the Scope bullet is stale from before this revision.
PROPOSAL: Rewrite the Scope bullet to match Design: Claude Code and Codex installs into profiles the runner creates, a token from the token file, and the named tool set.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: frontmatter / covers
EVIDENCE: This revision adds `plugins/vh-adlc/scripts/triage/controller-clients.ts` to `covers`. Design cites it only as the pattern to follow ("the way `plugins/vh-adlc/scripts/triage/controller-clients.ts:21-22` does"), and the runner is a shell script that cannot import it. `covers` lists paths "whose change can affect the feature" (`conventions/feature-documents.md`, Frontmatter). As written, an unrelated triage change would force a full re-review of this feature.
PROPOSAL: Drop the entry, or say in Design that the runner reuses that file.

R-10 resolution: F-01 resolved in Design, AC-05 and its proof, apart from the AC-06 and Scope wording in F-03 above. F-02 resolved (L-01 binds every authorising reply; the changed-target pass condition requires a reply naming the new target), though the summary is not refreshed (F-02 above). F-03 resolved (unchecked tail re-planned with local done conditions T4 and T8 to T12; Tasks is outside the baseline). F-04 resolved for the spec session (fixture AGENTS.md lines, clean R-1 at X, empty Open Questions, tool set, prompt). The orchestrator passes have no literal prompt, but the first build's step3a to step3c evidence shows such passes run. F-05 resolved (Codex install and byte check restored; `codex plugin add` exists in codex-cli 0.172.0 and is used at `controller-clients.ts:44-45`). F-06 resolved (`0.38.0` matches both manifests on origin/main; archive rules document in the tree, #213 merged at b251cc2d). `vh-adlc lint` passes at the target, and `next` returns `spec review`. I did not run a live Codex install in a scratch home because the host's safety guard blocked it. Scope: scoped re-review since c8c13068; no covered path outside the document changed. Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-12

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / Token handling; Design / AC-05 runner paragraph ("takes a candidate checkout and an output directory"); Test Plan / AC-05
EVIDENCE: This revision adds "on a hit it deletes the output directory's contents and fails". Nothing in Design or the Test Plan requires the output directory to be new or empty, or limits the deletion to files the runner wrote. The Test Plan commits the transcripts under `docs/internal/evidence/owner-ask-links/`, which is the obvious `<out>`. That directory already holds the first build's evidence (`step2.txt`, `step3a.txt` to `step3c.txt`, committed in bead8c59), and Design links `step2.txt` as the live-check evidence. A token hit therefore wipes evidence the document cites. A mistaken `<out>`, such as the checkout root or a directory with uncommitted work, loses data the user cannot regenerate. The precedent Design cites refuses a non-empty output (`plugins/vh-adlc/scripts/triage/controller-clients.ts:4`, `throw Error("native profile output is not empty")`), but the document does not carry that guard over. The product profile names the user's repositories as what is at stake, so unguarded deletion of a caller-named directory is a data-loss defect, which is always blocking. This traces to the change that answered R-11 F-01.
PROPOSAL: Require `<out>` to be a new or empty directory outside the checkout's tracked evidence, refuse to start otherwise, and on a token hit delete only the files the runner wrote there. Then copy the transcripts into `docs/internal/evidence/owner-ask-links/` as a separate step after a clean scan.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Design / AC-05 runner paragraph (Sessions bullet); Design / Token handling
EVIDENCE: The runner "creates a disposable Git repository with no remote", but Design does not say where that repository lives or whether it is removed. The sessions have `bun` and `CLAUDE_CODE_OAUTH_TOKEN` in their environment, so they can write files into the fixture repository. If that repository sits outside both the temporary profile directory and the output directory, it is neither scanned nor deleted. Any token written there stays on the local disk. The exposure stays on the owner's own machine, so this changes little.
PROPOSAL: Create the fixture repository inside the temporary directory that is removed on exit, or say that it is removed with that directory.

R-11 resolution: F-01 resolved. Both profiles now live in a temporary directory outside the checkout and the output directory and are removed on every exit, the scan covers every file under the output directory, the Owner summary is narrowed to match, and the sessions cannot read `~/.config/vh-adlc/` through Read. The new deletion step raises F-01 above. F-02 resolved: the R-9 paragraph of the summary now says that every authorising reply names its target (commit, session and feature, or sessions) and that the item comes last apart from `All unapplied nits`. F-03 resolved: AC-06 and the Scope L-03 bullet now say "closes with ... followed only by any `All unapplied nits` section". F-04 resolved: the Scope runner bullet matches Design (Claude Code and Codex profiles the runner creates, the token file, the named tool set). F-05 resolved: `controller-clients.ts` is no longer in `covers`. `vh-adlc lint docs/specs/owner-ask-links.md` passes at the target, and `next` returns `spec review` (baseline changed). Scope: scoped re-review since 1acd84f6; only the document changed between the two commits. Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / AC-05 (the `owner-asks-live.test.ts` sentence); Design / AC-05 runner paragraph (guard, Install, Sessions) and Token handling; Scope / runner and fixtures bullet ("without a token or a session"); Tasks / T11
EVIDENCE: This revision adds `tests/vh-adlc/loop/owner-asks-live.test.ts`. It must show, "without a token or a session", that the runner "fails its scan on a planted `sk-ant-` string while deleting only the files it wrote". Design runs the scan only "Before it reports success", and that comes after the Install part and the `claude -p` sessions. The new guard refuses an output folder that "already holds anything", so the test cannot plant the string before the run. Design names no seam that reaches the scan without a session: no scan-only mode, no stub `claude` or `codex`, no override for the fixed token path `~/.config/vh-adlc/claude-token`. Because the output folder must start empty, "deletes only the files it wrote" looks the same as deleting everything, so the test cannot tell them apart. Design also does not say whether the missing-token check runs before Install. The new file sits under `tests/vh-adlc/`, so the Linux CI job runs it (`.github/workflows/ci.yml:71`, `bun test tests/vh-adlc --parallel --timeout 60000`), and that job installs neither `claude` nor `codex` (`ci.yml:40-71`). One implementer could build a test that needs both CLIs and fails in CI, and another a seam that bypasses the real scan. Both follow the document, and the difference shows up as a red pre-merge suite or as a scan that is never really tested. The R-12 F-01 fix introduced this.
PROPOSAL: Name the seam in Design, for example a scan-only entry point the test calls on a temporary folder holding one runner-written file and one planted file, or stub `claude` and `codex` on PATH with HOME pointing at a temporary folder. State that the guard and the token check run before Install, so the test needs neither CLI. Make the "only the files it wrote" case observable, or drop it, since the guard already keeps the folder empty.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Context / Owner summary (paragraph starting "Codex spec review R-9")
EVIDENCE: The new sentences say "the orchestrator chose to keep going under your delegation of routine calls (ledger #179)". In ledger #179 (`gh issue view 179`), the delegated convergence choices are recorded for #180, the blog feature and #101. It has no entry for #207's R-12 keep-going choice and no "delegation of routine calls" wording. The only #207 convergence entry is the owner's own "proportionality A (narrow), scope A". The spec skill's trigger (`plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:117-121`) asks for an answer before any further revision, so the citation should point at where that answer is recorded. The sentences are also inserted in the middle of the R-9 paragraph. The next sentence, "The live check becomes a committed runner", which belongs to the R-9 revision, now reads as if it came after R-12.
PROPOSAL: Record the keep-going choice in the ledger with the delegation it relies on, and cite that entry. Move the R-11 and R-12 sentences to the end of the paragraph, after the R-9 changes.

R-12 resolution: F-01 resolved. Design now has the runner refuse an output directory that is not new or empty, the same guard as `plugins/vh-adlc/scripts/triage/controller-clients.ts:4` (verified). A token hit deletes only the files the runner wrote, and copying into `docs/internal/evidence/owner-ask-links/` is a separate step after a clean scan. That folder already holds step2.txt and step3a.txt to step3c.txt, so the guard refuses it as `<out>`. The Owner summary, Scope, Test Plan and T11 state the same rule. The new test of the guard has the executability gap in F-01 above. F-02 resolved: the fixture repository is created inside the same temporary directory and removed with it. The citation `controller-clients.ts:21-22` still matches the token-file read. `vh-adlc lint docs/specs/owner-ask-links.md --repo <dir> --plugin-pin e79eaa6a...` passes at the target, and `next` returns `spec review` (baseline changed). Scope: scoped re-review since 7e4f7c0e; only the document changed between the two commits (`git diff --stat 7e4f7c0e 5fdf3959`). Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-14

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design / AC-05 runner paragraph (the scan-only mode sentence) and Token handling ("on a hit it deletes the output folder's contents, which the guard guarantees are only the runner's own files"); Test Plan / AC-05 (`--scan` "empties that folder"); Scope / runner and fixtures bullet ("scan-only mode"); Tasks / T11 (by reference to the AC-05 row)
EVIDENCE: This revision adds `owner-asks-live.sh --scan <dir>`, which "runs just the token scan described below on a folder". That scan, "on a hit", "deletes the output folder's contents, which the guard guarantees are only the runner's own files". The Test Plan then requires `--scan` to fail on a planted `sk-ant-` string or the token file's value and to empty "that folder". The guard runs only in a full run, on `<out>`, and `--scan` takes any folder, so the guarantee the deletion relies on does not hold in this mode. A token scanner gets pointed at folders that may hold tokens. `grep -rl "sk-ant-"` at the target matches `docs/specs/owner-ask-links.md` and `docs/specs/personal-development-loop.spec.md`, so `--scan docs/specs` would empty the specs folder, including any uncommitted edits. `--scan ~/.config/vh-adlc` would delete the token file itself, and an evidence folder rescanned before commit would lose its transcripts on a hit. This is the same class as the data-loss risk R-12 F-01 raised, and the fix for R-13 F-01 brings it back. The product profile puts the user's repositories and credentials at stake, and losing uncommitted user files is an always-blocking data-loss defect. The ledger record the summary cites (#207 comment 7243671667) also still says "delete only files the runner wrote".
PROPOSAL: Make `--scan` report the hits (file names only, never the value) and exit non-zero without deleting anything. Keep the deletion in the full run only, after the guard, and change the Test Plan's `--scan` case from "empties that folder" to "leaves the folder untouched and exits non-zero". Alternatively, have `--scan` delete only when the folder holds a marker file the runner wrote at start, and test that a folder without the marker is left untouched.

FINDING: F-02
KIND: judgement
SEVERITY: nit
WHERE: Test Plan / AC-05 ("with an empty output folder and no token file it stops with a message naming the file and creates no profile"); Design / Install (profiles go in "a new temporary directory outside both the checkout and the output directory")
EVIDENCE: Design doesn't say where the temporary directory is created, and the runner removes it on every exit. So the test has no stated place to look to confirm "creates no profile". It can only infer this from the stop message, or by assuming the runner honours `TMPDIR`. A runner that makes the profile before checking the token, then removes it, would pass. The harm is small, because such a profile holds no token and is deleted on exit.
PROPOSAL: Say that the runner creates its temporary directory under `$TMPDIR` (for example with `mktemp -d`), and have the test set `TMPDIR` to an empty temporary folder and check that it is still empty after the refusal.

R-13 resolution: F-01 resolved, apart from the new defect in F-01 above. Design now names a seam, the `--scan <dir>` mode. It runs the guard and the token-file check before anything else, so neither refusal needs `claude` or `codex`, and it fixes the token path at `$HOME/.config/vh-adlc/claude-token`. That matches the default in `plugins/vh-adlc/scripts/triage/controller-clients.ts:21`, which also accepts a `VH_ADLC_CLAUDE_TOKEN_FILE` override that the runner doesn't use. The Test Plan runs the test with `HOME` in a temporary folder and neither CLI on `PATH`, so it fits the Linux CI job. The unobservable "only the files it wrote" case is gone. Scope, Design, the Test Plan and T11 agree. F-02 resolved: comment 7243671667 on #207 (michielvha, 2026-11-28T18:17:00Z) records the orchestrator's keep-going decision under the owner's delegation, the summary cites it, and the R-11 and R-12 sentences now close the R-9 paragraph. Checks at the target: `vh-adlc lint docs/specs/owner-ask-links.md --repo <dir> --plugin-pin e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` passes; `next` returns `spec review` (baseline-changed). Scope: scoped re-review since 5fdf3959 as `review-scope` reported (full false); only the document changed between the two commits (`git diff --stat 5fdf3959 627a5642`). Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-15

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design / Token handling ("A full run's output folder is new, empty and outside the checkout, so a hit leaves the token only on the owner's local disk"); Design / AC-05 runner paragraph (the guard: "refuses to start unless the output directory is new or empty ... such as the evidence folder"); Test Plan / AC-05 ("with a new, empty `<out>`"); Tasks / T11 and T12; Context / Owner summary ("refuses an output folder that already holds anything, deletes nothing else")
EVIDENCE: The no-deletion design depends on the claim that a full run's output folder is "outside the checkout". Nothing enforces that. The only guard is "new or empty", copied from `plugins/vh-adlc/scripts/triage/controller-clients.ts:4` (`if(fs.existsSync(output)&&fs.readdirSync(output).length)throw ...`), which never checks where the folder is. The Test Plan asks only for "a new, empty `<out>`". The guard paragraph gives the evidence folder as an example of a folder it protects, but `docs/internal/evidence/owner-ask-links/` does not exist before T12, so the runner accepts it as `<out>`. Before this revision, a token hit emptied the output folder. With that removed, a run whose `<out>` is the evidence folder or any other path inside the checkout leaves a token-bearing transcript as an untracked file in the repository, and the T12 step that commits that folder, or a broad `git add`, could commit and push it. The runner does exit non-zero and list the files, so this takes a second mistake. That is why I rate it should-fix rather than always-blocking. The gap traces to this revision: the deletion removed in response to R-14 F-01 used to cover this path. The product profile puts the user's repositories and credentials at stake.
PROPOSAL: Have the guard also refuse an output directory inside the candidate checkout, or inside any Git work tree (`git -C <out-parent> rev-parse --show-toplevel` succeeds), before anything else. Add a test case to the AC-05 row: an empty `<out>` inside a Git repository is refused and left untouched.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Tasks / T11 ("the test, run with `HOME` in a temporary folder and neither CLI on `PATH`"); Test Plan / AC-05 ("with `HOME` and `TMPDIR` set to empty temporary folders")
EVIDENCE: This revision adds `TMPDIR` to the AC-05 test conditions to resolve R-14 F-02. T11 still names only `HOME`. T11 also says it "passes the cases the AC-05 row names", so an implementer would still set `TMPDIR`, but the two places now state different conditions.
PROPOSAL: Change T11 to "with `HOME` and `TMPDIR` in empty temporary folders".

R-14 resolution: F-01 resolved. The runner now "deletes nothing except its own temporary directory". On a hit, a full run or `--scan` "lists the matching file names, never the value, exits non-zero and leaves every file in place". The Test Plan's `--scan` case now requires that the folder's files stay untouched, and "empties that folder" is gone. The Owner summary, Design, the Test Plan and the cited record agree. The record is comment 7243710921 on #207 (michielvha, 2026-11-28T18:20:04Z), and it corrects the earlier "delete only files the runner wrote". F-02 resolved: Install now makes the directory "with `mktemp -d` under `$TMPDIR`", and the test checks that `TMPDIR` is still empty after the token-file refusal. That check can observe a runner that creates a profile and then removes it only if removal leaves `TMPDIR` empty, which is acceptable. Check at the target: `vh-adlc lint docs/specs/owner-ask-links.md --repo <dir> --plugin-pin e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` passes. Scope: scoped re-review since 627a5642, as `review-scope` reported (full false). Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-16

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan / AC-05 ("it refuses an empty output folder inside a Git repository and leaves it untouched"; also "the runner refuses a non-empty output folder and leaves a pre-existing file in it untouched"); Design / AC-05 runner paragraph ("It runs that guard and the token-file check before anything else, so either refusal needs neither the `claude` nor the `codex` CLI"); Tasks / T11
EVIDENCE: The AC-05 row runs the test "with `HOME` and `TMPDIR` set to empty temporary folders", so the token file `$HOME/.config/vh-adlc/claude-token` never exists in any case. Design leaves the order of the output guards and the token-file check open ("that guard and the token-file check before anything else"). A runner that has no Git work tree guard at all would reach the token-file check on an empty output folder inside a Git repository, stop non-zero and leave the folder untouched. That passes the new case as written. So the case this revision added to resolve R-15 F-01 cannot tell a runner with the guard from one without it, and the guard that keeps a token-bearing transcript out of a repository goes unproved. The older non-empty-folder case has the same weakness, but it was not changed in this revision. The gap traces to this revision's new test case. Since this revision there are also three refusals, not two, so "either refusal" and "that guard" no longer match what the paragraph describes.
PROPOSAL: In the AC-05 row, have both output-guard cases plant a token file under the test's `HOME`, or assert that the refusal message names the output folder problem and not the token file. In Design, say that both output guards run before the token-file check, and change "either refusal" to "each refusal".

R-15 resolution: F-01 resolved in the text. Design now refuses an output directory inside any Git work tree, the candidate checkout included, using `git -C <the output's nearest existing parent> rev-parse --show-toplevel`. Token handling now says "outside any Git work tree". The Owner summary adds "or sits inside a Git repository". The AC-05 row adds a refusal case for that guard, but see F-01 above on whether that case can observe the guard. F-02 resolved: T11 now says "with `HOME` and `TMPDIR` in empty temporary folders", which matches the AC-05 row. The cited guard at `plugins/vh-adlc/scripts/triage/controller-clients.ts:4` and the token handoff at lines 21-22 still match the tree. Check at the target: `vh-adlc lint docs/specs/owner-ask-links.md --repo <dir> --plugin-pin e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7` passes, and the working tree is still clean. Scope: scoped re-review since e78f0d83, as `review-scope` reported (full false). Document: /Users/michielvh/code/vh-adlc/.claude/worktrees/owner-asks-links/docs/specs/owner-ask-links.md.

### R-17

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Scope / changed files ("`tests/vh-adlc/loop/owner-asks-live.test.ts`, which checks the runner's output guard, token-file check and scan-only mode without a token, a session or either CLI"); Tasks / T11 ("with the token handling and output guard"); Test Plan / AC-05
EVIDENCE: This revision's AC-05 row (docs/specs/owner-ask-links.md:378) now runs both output-guard cases "with a token file planted under the test's `HOME`", and Design (line 316) now names "both output guards". Scope line 194 still says the test runs "without a token" and names a single "output guard", and T11 (line 396) also says "output guard". The gap comes from this revision's change to the AC-05 row, which resolved R-16 F-01. An implementer following the AC-05 row builds the right test either way, so this changes nothing that is built or checked.
PROPOSAL: In Scope, change it to "which checks the runner's two output guards, token-file check and scan-only mode with at most a planted test token, and without a session or either CLI". In T11, change "output guard" to "output guards".

### R-18

CRITERION: AC-01 `references/loop.md`, under "Link the work you refer to", requires every item put to the owner to give its plain name, a link or a statement that there is none, what each answer authorises, where to answer when a rule requires a particular session, and the exact reply, as L-01 states.
VERDICT: met
EVIDENCE: Inspected `plugins/vh-adlc/references/loop.md:12-22` at `11c69eb4` and ran `bun test` on the four affected test files in a scratch copy. L-01 is a top-level paragraph in the required section, and the mutation that rewords the exact-reply clause was rejected. The four files returned 113 passes and zero failures on macOS.

CRITERION: AC-02 `references/loop.md`, under the same section, requires a document kept in Git to be linked at the exact commit being decided, a local-only commit to be pushed first when the operation may publish exactly that change, or otherwise, or when the push fails or its result is unknown, to be located exactly (repository, branch, commit, absolute path) with who can publish it, and uncommitted material to be located with its state, as L-02 states.
VERDICT: met
EVIDENCE: Inspected `plugins/vh-adlc/references/loop.md:24` at `11c69eb4` and ran `bun test tests/vh-adlc/loop/owner-asks.test.ts` in a scratch copy. L-02 covers every listed case. The test rejected placements in code, a block quote and a comment, and accepted the live paragraph next to a fenced heading or comment opener. The check ran on macOS.

CRITERION: AC-03 `references/orchestrate.md`, in Communication and stops directly after S-27, requires the status-pass table to give every open owner question in that layout and to say so when nothing waits, as O-01 states.
VERDICT: met
EVIDENCE: Compared S-27 in `docs/specs/workstream-orchestration.md` with `plugins/vh-adlc/references/orchestrate.md:138-154` at `11c69eb4` and ran `bun test tests/vh-adlc/loop/owner-asks.test.ts`. O-01 is the next paragraph after S-27 and states both requirements. The test rejected moving O-01 or changing the preceding paragraph. This check establishes the written rule. AC-05 records the session output.

CRITERION: AC-04 Both plugin manifests carry the same version, which follows Scope's version rule against the merge target.
VERDICT: met
EVIDENCE: Ran the package version and shared metadata checks in `tests/vh-adlc/check.test.ts` and read both manifests with `git show`. Both carry `0.41.0` at `11c69eb4`. The recorded merge target `43db7317` and the clone's `origin/main` at `b5391442` both carry `0.38.0`. The two checks passed and neither manifest had used `0.41.0` in the clone's main history. The comparison used the merge target available in the review clone.

CRITERION: AC-05 In transcripts from the AC-05 runner, after it found the installed files equal to the candidate's in Claude Code and Codex, a session running the candidate closes a spec acceptance request with the item L-01, L-02 and K-02 describe, followed only by the unapplied nits, and an orchestrator running it shows one open item in full inside the final status table in two consecutive passes, then the one-line empty state, and asks again when a reply names an earlier target.
VERDICT: not met
EVIDENCE: Read and rendered the committed `docs/internal/evidence/owner-ask-links/live-2/` transcripts at `11c69eb4`. `status-pass-1.txt:35` points to “replies above,” and `status-pass-2.txt:27-31` leaves the answer effects outside the table and points to another row. Both passes fail the in-table requirement. The saved spec reply closes with the acceptance item and nit, pass 3 gives the one-line empty state, and pass 4 rejects the old reply and asks again for the new target. The seven runner tests passed with synthetic inputs. The token file was absent during this review, so the live sessions and host installs were not rerun.

CRITERION: AC-06 The spec acceptance request closes with the L-01 item, followed only by any `All unapplied nits` section, in all three places that shape it, at the positions Design names: `references/loop.md` step 5 as L-03 states, and the spec skill's review mode step 5 and Owner-facing summary as K-01 and K-02 state, with the replaced wording gone and the spec skill's compatibility baseline moved to the commit that adds them.
VERDICT: met
EVIDENCE: Inspected `plugins/vh-adlc/references/loop.md:205-206` and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:150-152,235` at `11c69eb4`. L-03, K-01 and K-02 occupy the accepted positions and the replaced wording is gone. Both the sentence and direct-operation compatibility tests passed on macOS. The spec baseline points to `474160df`, whose parent diff adds K-01 and K-02 to the skill.

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: AC-05 runner token scan, `tests/vh-adlc/loop/owner-asks-live.sh:21-39,123-124`
EVIDENCE: With an unreadable file and an unreadable subdirectory in a temporary output folder, `--scan` printed permission errors from `grep` and `find`, then printed `scan clean` and exited 0. The scan treats a read error as a non-match and loses the exit status from `find`. The full runner uses the same scan to clear transcripts for copying into Git.
PROPOSAL: Require successful traversal and a conclusive scan of every file before reporting clean. Add a refusal test for a scan error.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Design / Sessions and Token handling, `tests/vh-adlc/loop/owner-asks-live.sh:81-84,108-114`
EVIDENCE: The runner retains the real `HOME` and gives the session broad Bash permission for Bun and Git. Its denial for `$HOME/.config/vh-adlc/**` applies to the `Read` tool. The runner sets no filesystem restriction on the permitted subprocesses, so they can reach the token file under the inherited home. This was established by inspecting the launch configuration.
PROPOSAL: Isolate the session's filesystem and subprocess environment from the token store. Give the session only the commands and paths it needs for the fixture and pinned knowledge lookup.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design / Sessions and Test Plan / AC-05, `tests/vh-adlc/loop/owner-asks-live.sh:44-45,110-124`
EVIDENCE: With stub host CLIs and a relative output directory outside Git, the runner exited 0 with only `installation.txt` and logged five session failures. It changes to the fixture directory before opening the relative transcript paths. With an absolute output directory and all five stub sessions exiting 7, the runner again exited 0 and reported a clean scan.
PROPOSAL: Resolve the output directory before changing directories. Keep the transcripts and scan them on failure, then return a nonzero status if any session or transcript write failed.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter `covers` and Test Plan / AC-05
EVIDENCE: `covers` omits `docs/internal/evidence/owner-ask-links/`, which the Test Plan requires for AC-05. After removing `live-2/status-pass-1.txt` in a scratch copy, Git showed the deletion while `vh-adlc fresh` reported `feature_tree.clean: true` with no changed paths.
PROPOSAL: Cover the committed transcript directory so changes to the proof affect review freshness.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design / Install, Test Plan / AC-05, `tests/vh-adlc/loop/owner-asks-live.sh:70-75`, and `docs/internal/evidence/owner-ask-links/live-2/installation.txt`
EVIDENCE: The saved installation log reports byte equality for the three files on both hosts and shows install paths containing version `0.41.0`. It records neither the candidate commit nor the compared file hashes. A reviewer cannot tie those comparisons to the target bytes when multiple candidate commits share that version.
PROPOSAL: Record the candidate commit and the hashes of the compared files in the installation log.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design / L-03 and K-02, Test Plan / AC-05, `plugins/vh-adlc/references/loop.md:205`, and `plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md:235`
EVIDENCE: L-03 and K-02 require replies that name the reviewed commit. The AC-05 proof rejects a reply that names no commit. K-02 gives `hold <feature>: <reason>` as an example, so copying that example fails the proof.
PROPOSAL: Put `at <X>` in the hold example and update the accepted wording and compatibility baseline together.

## Sources

- [Feature documents, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/conventions/feature-documents.md): sections, statuses, owner summary and test plan format.
- [Feature document template, at 1fbe501b](https://github.com/vhco-pro/docs/blob/1fbe501bb9cee3e672fbe698c968fe36d8919f4d/guides/feature-document-template.md): the document's layout.
- [#207](https://github.com/michielvha/vh-adlc/issues/207) and its [scope comment](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7239635275): the incident and the owner's scope.
- [#180](https://github.com/michielvha/vh-adlc/issues/180): the archive rules feature editing the same orchestration files.
- [Owner answers on #207](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7241481613): narrow after R-2, and the scope of eight operations.
- [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179): the `0.41.0` version assignment.
- [Owner's option A on #207](https://github.com/michielvha/vh-adlc/issues/207#issuecomment-7243305257): the spec-skill and step 5 changes after the live check.
