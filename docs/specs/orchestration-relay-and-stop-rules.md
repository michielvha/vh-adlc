---
status: complete
status_description: "Built; R-6 met five criteria, and AC-05 is a residual on #524. The PR waits for the owner's merge."
issue: null
branch: feat/orchestration-relay-and-stop-rules
goal: "An orchestrator's workstream no longer loses turns to a forwarded result the receiver already had, a message that contradicts a brief, a session stopped by a limit that nobody reports, or an acceptance nobody is sure who records."
covers:
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - docs/concepts/orchestration.md
  - docs/user-guides/orchestrating-sessions.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
---

# Plan: Orchestration rules for relays, brief changes and stopped sessions

Five new sentences and one replaced sentence in the orchestration reference. They cover four gaps seen in
running workstreams. No command, no setting and no script changes.

## Context

### Owner summary

Four things went wrong, or went unanswered, in workstreams run with the orchestration rules.

A review service sent each result to the author and a summary to the orchestrator, and the orchestrator
forwarded several summaries to authors who already had the result. Three workers got an instruction that did
not fit their brief, and each had to stop and ask. Three workers stopped within seconds of each other on a
spend limit and no message reached the orchestrator; a worker whose sign-in had expired was found two days
later. Sub-sessions disagreed on whether your answer, relayed by the orchestrator, lets them record an
acceptance (#191).

The fix is wording. A message that delivers a result says which sessions already have it, and it is passed on
only to the others. A brief changes only by a message that names the old rule and states the new one; a wider
scope or an exception to a rule still needs your decision. A worker keeps its handoff file current, so a
sudden stop leaves it behind. Each status pass reads the host's record of every session and tells you once
about a stopped one. You decide how it goes on, as for any failed session.

The session that hears your acceptance records it, as you decided on 2026-12-25 (Q1: C). For a feature nobody
has claimed yet, that can be the orchestrator. A claimed feature is accepted in its own session. In a
repository that reserves features, the session that goes on after the orchestrator recorded your acceptance
still needs your approval to take the reservation over.

On 2026-12-29 you dropped the changes to how running sessions are counted, because the program now refuses to
start one above the limit. On 2026-12-30 two more rules
went: one that let the orchestrator continue a stopped session by itself, and one that woke the orchestrator to look
for stops. Review R-5 found that both clashed with rules that already stand, and each wake-up after an hour of rest
pays for the orchestrator's whole conversation again.

The cost is six sentences every orchestrator reads and small writes to the handoff file. A stop is noticed only at the
next status pass. When nothing else causes a pass, that can take long, and you may see the stop first in your own list
of sessions. The checks below test the wording; none shows that a session follows it.

An earlier version is built on the feature branch: T7 to T11, with the two rules that now go. T12 to T14 take them out
and correct the pages. Accepting this document authorises that work; merging and releasing stay separate.

### Background

Harm: each gap costs owner or session turns, and two of them cost time nobody sees. A stopped session waits
until someone looks, two days in one reported case. A disputed acceptance is asked twice or stays
uncertain. The incidents come from the reported workstreams of one adopter; how often they recur elsewhere
was not measured.

The simplest alternative without machinery is what this document does: state the rules. What rules alone
leave unsolved is detection time for a stopped session, bounded by the next successful status pass. A watcher
process, or a wake-up on a schedule, would shorten it at a cost for every quiet hour, so neither is added.

Measured at `58ad02e9`; line numbers without a file are in `plugins/vh-adlc/references/orchestrate.md`:

- S-02 lists the orchestrator's writes (`:48`): the ledger, dated owner-answer comments, its own harm
  statements and handoffs, and archiving. An acceptance row is not among them, and the orchestration row of
  the authority table says the grant does not cover "writing a feature document"
  (`plugins/vh-adlc/references/authority.md:41`).
- S-24 has each owner answer recorded as a dated comment and the sub-session pointed there (`:225`). The
  conventions: "The owner accepts the resulting commit in session" and "an issue comment never changes a
  status" (`conventions/feature-documents.md:358-363` at `vhco-pro/docs@bccc0899`). #191 records three
  sub-sessions that accepted on a relayed answer and a fourth that refused the same relay.
- The brief names the work item, its scope and the recorded decisions (`:101`), and the sub-session verifies
  its claims (`:108`). Nothing says how a brief changes. Scope and any bending of a repository rule go to the
  owner (`:53`).
- A status pass gives the owner the table `status --hosts` prints (`:112`). For a chat that table can show that
  it runs or waits on a permission prompt (`plugins/vh-adlc/scripts/items/chats.ts`, `running` and `waiting`);
  it does not show that a chat's last turn ended in an error or a limit. No rule tells the orchestrator to look.
- The [work item lifecycle](work-item-lifecycle.md) retired S-18, which asked for a pass at least every two
  hours. Passes now happen before new work and before a report, so a workstream that only waits has none.
- Recreating a pending or failed session needs the owner's approval (`:80`), a restart is the owner's decision
  (`:122`), and a pending or failed session is not suspended (`:209`).
- A sub-session writes its handoff file when it is suspended (`:201`). No rule leaves a current handoff behind
  when a turn ends without warning. A stale session writes nothing (`:248`).
- The same document retired S-20, S-71 and S-84. `start` refuses when `max_running` items of the orchestrator
  have a running chat (`plugins/vh-adlc/scripts/items/start.ts:82-83`). S-83 stays in the reference (`:76`): it
  has the orchestrator check the limit before it tells a waiting session to continue, which `start` never sees.
- Reported: the three workers stopped by the spend limit showed status idle with the host's failed marker
  and the limit's message in their record; their notes were current, so one message each continued them
  after the owner reset the limit. The worker with the expired sign-in was found two days later.
- Reported: a worker with a specs-only brief was asked to implement, one that never merges was told to merge
  once green, and a third got "never skip hooks" with no scope. In all three cases a plain statement naming the
  old rule and the change settled it, and the refusal to implement on a specs-only brief was right. The
  forwarding stopped once the review service wrote in each message that the author had the result.

Native feature check: reading a session's record is the host's own session tool, and the rules add no other machinery.

## Scope

In scope:

- Five new sentences, S-02 replaced and one glossary row in `references/orchestrate.md`, with three new
  incident rows.
- The orchestration row of the authority table.
- The orchestration concept page and the guide to orchestrating sessions.
- The sentence checker reading this document last, the existing checks that pin text this feature changes, and
  the version in the three plugin manifests.
- #191 can close after the merge.

Out of scope, by name:

- How running sessions are counted. The owner dropped it on 2026-12-29, because `start` enforces `max_running`.
  S-83 keeps its present words, and #310 is not settled by this feature.
- A watcher, a command or a setting.
- #295, checks after a merge, which has its own draft (`post-merge-watch-example.md`).
- A shortcut for a reservation the orchestrator holds after it recorded an acceptance. The existing transfer applies.
- Requests still in flight when the orchestrator acts on a work item, such as a test run on a commit that is
  merged meanwhile. It happened once and cost one cancelled request.
- Not handled: a live scenario on a supported host, as in the earlier orchestration features.
- Not handled: a stop that no status pass comes to see, and a stopped orchestrator. The owner notices those
  (R-5 F-03, F-04).
- Not handled: continuing a stopped session without the owner. It is a failed session, and the present rules for one
  apply (R-5 F-01, F-02).
- Not handled: a sub-session that may not write, because it is stale or has no ignored scratch directory.
  It keeps no file, and after a sudden stop its last report is all there is.

## Design

### Glossary

This row joins the reference's glossary word for word:

| Term | Meaning |
| --- | --- |
| Stopped | A live sub-session whose last turn ended in an error, a usage or spend limit, or an expired sign-in, as the host's own record of the session shows. |

### Required sentences

Each is stated exactly in the reference, on one line, under the section its heading names. S-02 replaces the
sentence with that ID; the others are new. S-92, S-94 and S-96 are not used.

**Decision boundary** (`## Decision boundary`):

- S-02: The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.

**The brief** (`## The brief`):

- S-91: A brief changes only by a message from the orchestrator that names the rule or scope it replaces and states the new one with its limits; such a message changes coordination within the orchestrator's own grant only, a wider scope or an exception to a rule needs the owner's decision, which the sub-session reads in the dated record and never takes from a quotation, and a sub-session that gets an instruction neither its brief nor such a record covers holds that action, asks, and goes on with its other work.

**Status pass** (`## Status pass`):

- S-93: Each status pass reads the host's own record of every live sub-session, records each stopped one as a failed session in the workstream ledger with the kind of stop and any reset time but without copying the host's message, and reports each stop once to the owner, who decides how it goes on.

**Suspending** (`## Suspending`):

- S-95: Once its ready message has arrived, a sub-session that may write keeps the handoff this section describes current in the same file whenever one of its facts changes, so that a turn that ends without warning leaves it behind.

**Communication and stops** (`## Communication and stops`):

- S-90: A message that delivers a result names the request and the exact commit or item it answers and every session already known to have that result, also by a separate message, and a session passes the result on only to a session not named there.
- S-97: The session in which the owner gave an acceptance records it: for a feature document without a `branch` field the orchestrator, after the feature writer entry, commits the acceptance row with the owner's words in the commit message and changes no status, a relayed acceptance never lets a sub-session write that row, the session that continues the feature moves its status only on a passing gate, and for a claimed feature the owner accepts in its owning session.

### How the rules fit together

Stops. S-93 adds one read to the status pass: why a session is idle or failed. A record that cannot be read is
unknown, as the status pass already says, and a stop is reported once, not at every pass. The ledger gets the
kind of stop, such as a spend limit, and the reset time. The host's message is free text that can hold a link or
a key, and a ledger can be a public issue, so it stays in the host's record.

A stopped session is a failed one, and the reference already covers that: it is not suspended, and recreating it needs
the owner's approval. So the rule adds no second way to continue, suspend or replace it, and changes nothing about a
stale session. The last error by itself does not show that a limit was reset, which is why the owner decides.

Handoffs. S-95 reuses the handoff of S-75 and its file of S-76, with the same check that the directory is
ignored, and adds only when it starts and when it is refreshed. A session that may not write keeps none. S-73
now suspends a sub-session as soon as its one operation is finished, so S-95 matters while that operation runs.

Briefs. S-91 covers all three reported cases. The orchestrator may re-sequence and re-scope within what
the owner already allowed. A wider scope, a merge instruction and an exception to a hook rule are the
owner's under S-03 and the authority table; the worker reads the decision where S-24 has it recorded, and a
rule that needs the owner in the session itself stands. The worker holds only the disputed action.

Results. S-90 asks the sender to say who already has the result, which is what stopped the forwarding. It
changes nothing about relaying a changed interface contract to every consumer or about verifying a fact
before relaying it.

Acceptance. Under S-97 the acceptance row is always committed by the session whose transcript holds the
owner's words, and the commit message carries them. The writer entry applies to the orchestrator as to any
writer: when the document's reservation is held by another session, the row waits and the orchestrator
reports it. The grant covers the commit. Pushing it needs the authority the repository asks for any commit of
the orchestrator's own, as the Decision boundary already says. The session that continues the feature then runs
`vh-adlc gate planned`, which reads the row from the document, and moves the status on a pass; it relies on
nothing a peer told it. It needs that commit in its own checkout first. S-24 stays: the dated record on the issue
is for the reader and changes no status.

In a repository that uses reservations, the writer entry makes the orchestrator the holder, and the session that
continues would get `held`. It first takes the reservation over as `references/authority.md` (Transfer a
reservation) describes, with the owner's approval for that transfer. This feature adds no shortcut.

### The authority row

The orchestration row of `references/authority.md` changes in two places and nowhere else:

- after `its own harm statements and handoffs in the ledger,` it gains ``the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session,``;
- `writing a feature document` becomes `any other write to a feature document`, so that the row does not take back
  what it grants.

### Incidents

Three rows join the reference's table:

| Incident | What happened | Rules |
| --- | --- | --- |
| 18 | A review result went to its author and a summary to the orchestrator, which forwarded the summary to the author again. | S-90 |
| 19 | A specs-only worker was asked to implement, another was told to merge against its brief, and a third got a hook rule without scope; each stopped to ask. | S-91 |
| 20 | Three workers stopped on a spend limit without a message, and a worker with an expired sign-in was found two days later. | S-93, S-95 |

### Checker and guides

`requiredSentences()` in `tests/vh-adlc/check.test.ts` reads this document last, after the clean-up rules
document. These existing checks in that file pin text this feature changes and are updated, not duplicated:

- the count of active sentences, 48, which becomes 53;
- the archive-rules test that takes S-02 from that document as the active text; the former S-02 becomes a
  history fixture and the active one comes from the merged list;
- `ORCHESTRATION_GRANT`, the writes the authority row must name, and `PINNED_ORCHESTRATION_ROW`;
- `PINNED_GUIDE["## Status passes"]`, the pinned section of the concept page;
- the incident check, which expects seventeen rows and will expect twenty.

No other test file changes. `tests/vh-adlc/direct-operation-compatibility.test.ts` holds the wording of the operation
skills, and this feature edits no skill. It runs with the other tests that read the edited files, as T11 lists.

`docs/concepts/orchestration.md` says, in its own words: that a result message names who already has the result;
how a brief changes and what a worker holds; that workers keep their handoff current and the orchestrator
reports a stopped session once; and who records an acceptance. The first, second and fourth go under
`## Messages, not interrupts`, the third under `## Status passes`, and the list of writes under
`## What the orchestrator decides, and what it asks` gains the acceptance row.
`docs/user-guides/orchestrating-sessions.md` tells the owner to answer in the orchestrator session; it gains the
exception that a claimed feature is accepted in its own session, and a row for a stopped sub-session under
`## If something is wrong`.

Both pages treat a stopped session as a failed one: it is reported once and not suspended, and the owner decides how it
goes on. Neither page says that the orchestrator continues it by itself.

### Upgrade and rollback

The rules apply from the release that carries them. Nothing breaks: ledger entries need no migration and no
operator action is needed. Reverting the commits restores the old wording.

## Acceptance Criteria

- [x] AC-01: The reference states S-90, S-91, S-93 and S-95 exactly as Design gives them, each on one line
      under its section, and its glossary has the row `Stopped` as Design gives it.
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `ba530832`, 135 pass: the exact-line, glossary and dropped-sentence cases.
- [x] AC-02: The reference states S-02 and S-97 exactly as Design gives them, the old wording of S-02 is gone,
      and the authority table's orchestration row differs from the row before this feature only in the two
      places Design names.
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `ba530832`, 135 pass: the exact-line, former S-02 and pinned authority row cases.
- [x] AC-04: The incidents table has rows 18 to 20 naming the sentences Design gives.
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `ba530832`, 135 pass: the incident cases.
- [ ] AC-05: The orchestration concept page states the four points Design lists for it, the guide to
      orchestrating sessions states the exception and the row Design gives it, and neither page contradicts
      the reference on them.
      Evidence: R-6 at `53103068`: not met. Both pages have the four points, the exception and the row, but their plugin upgrade passages suspend every stale worker, a stopped one included.
      Residual: https://github.com/michielvha/vh-adlc/issues/524
- [x] AC-06: The three plugin manifests carry the same version, and it is above the version on the default
      branch before this change.
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `ba530832`, 135 pass: the equal-manifest and version-above-main cases, at 0.68.0 over 0.67.0.
- [x] AC-07: The reference holds none of the retired sentences, and S-73, S-79 and S-83 stand as they were
      before this feature.
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `ba530832`, 135 pass: the retired-sentence, session hygiene and session context cases.

AC-03 went with the running-slot changes. These criteria are about the text of the procedures. None claims that
a session follows it.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`: this document's list parsed by `sentencesFrom` has exactly the IDs S-02, S-90, S-91, S-93, S-95 and S-97; a reference that still holds the built wording of S-94 or S-96 fails; the exact-line helper `misspelledSentences` returns none for them in the reference; a copy of the reference without S-93 reports `["S-93"]`; and `missingGlossaryRows` finds the `Stopped` row, and reports it on a copy without the row. These fail on the reference at `58ad02e9` |
| AC-02 | The same exact-line check for S-02 and S-97; `sentenceViolations` rejects a reference that still holds the former S-02; the archive-rules test updated so the former S-02 is a history fixture; and the pinned authority row updated to the text Design gives, which fails on the row at `58ad02e9` and on a row that keeps `writing a feature document` |
| AC-04 | The existing incident parser in the same file: twenty rows, and rows 18, 19 and 20 name exactly S-90; S-91; and S-93 and S-95 |
| AC-05 | The pinned `## Status passes` section in `tests/vh-adlc/check.test.ts`, updated in the same change, and a written check by the implementation reviewer: read both pages at the reviewed commit for each point and for text that contradicts one, such as a worker recording a relayed acceptance, a claimed feature accepted in the orchestrator session, or a stopped session that the orchestrator continues, restarts or suspends without the owner |
| AC-06 | Two existing cases in the same file: the one that holds the three manifests equal, and the one that runs `scripts/release/check-plugin-version.sh` against `origin/main` and fails when the plugin changed without a higher version |
| AC-07 | Existing cases in the same file: each of the 35 retired sentences is rejected in the reference, and the exact-line cases for the session hygiene and session context documents, which hold S-73, S-79 and S-83. They pass without an edit to their expectations |

## Tasks

Of the features this one shares files with, the session context rules have landed. Combined checks, which edits
the same reference and the same sentence checker, is built after this one. T1 to T6 belonged to the earlier scope;
none was started, and T7 to T11 replace them.

- [x] T7 `tests/vh-adlc/check.test.ts` - this document read last by `requiredSentences()`, 55 active sentences, its exact ID set, the exact-line and glossary checks, the archive-rules test with the former S-02 as a history fixture, the grant list and pinned authority row, and twenty incident rows with rows 18 to 20; they fail on the current reference and authority table (AC-01, AC-02, AC-04)
      Evidence: `bun test tests/vh-adlc/check.test.ts` at the T7 change: 120 pass, 15 fail, each on the missing sentences, glossary row, incident rows 18 to 20 or the unchanged authority row.
- [x] T8 `plugins/vh-adlc/references/orchestrate.md`, `plugins/vh-adlc/references/authority.md` - the eight sentences under their sections, the glossary row, incident rows 18 to 20 and the authority row; every case of T7 passes (AC-01, AC-02, AC-04, AC-07)
      Evidence: `bun test tests/vh-adlc/check.test.ts` at the T8 change: 134 pass, 1 fail. The failure is the version case that T10 addresses; every T7 case passes. Docs impact: the only candidates are earlier feature documents, left as they are; the concept page and guide change in T9.
- [x] T9 `docs/concepts/orchestration.md`, `docs/user-guides/orchestrating-sessions.md`, `tests/vh-adlc/check.test.ts` - the points Design lists in the pages' own words, with the pinned `## Status passes` section updated in the same commit; the guide cases of `check.test.ts` pass (AC-05)
      Evidence: `bun test tests/vh-adlc/check.test.ts` at the T9 change: 134 pass, 1 fail, the version case that T10 addresses; the pinned guide cases pass.
- [x] T10 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json` - all three at the next minor version above `origin/main`; `bun test tests/vh-adlc/check.test.ts` passes (AC-06)
      Evidence: all three manifests at 0.67.0, one minor above 0.66.0 on `origin/main`; `bun test tests/vh-adlc/check.test.ts`: 135 pass, 0 fail.
- [x] T11 `docs/specs/orchestration-relay-and-stop-rules.md` - record a run of every test file that reads an edited file, found with `grep -rlE "orchestrate\.md|authority\.md|orchestration\.md|orchestrating-sessions" tests/vh-adlc --include='*.test.ts'`, `check.test.ts`, `direct-operation-compatibility.test.ts`, `clean-siblings.test.ts`, `criterion-verdict-review.test.ts`, `orchestration-goal-no-progress.test.ts` and `proportional-review.test.ts` among them; no failure that the merge base does not have (AC-01 to AC-07)
      Evidence: at `1b8896c2`, `bun test` with `--timeout 60000` on the 30 test files that name an edited file, the six listed among them: 639 pass, 9 fail. The nine are in `loop/owner-asks-live.test.ts`, which fails the same nine by name on the merge base `58ad02e9`. The full suite was not run here.
- [x] T12 `tests/vh-adlc/check.test.ts`, `plugins/vh-adlc/references/orchestrate.md` - S-93 in its new wording, S-94 and S-96 gone, 53 active sentences and incident row 20 naming S-93 and S-95; the cases are seen failing on the reference as it stands, then pass, and a copy that keeps either old sentence fails (AC-01, AC-04, AC-07)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` with the cases changed and the reference as it stood: 122 pass, 15 fail, on S-93, the dropped S-94 and S-96, incident row 20 and the version. After the edits and the move to 0.68.0: 135 pass, 0 fail. The relay case adds each dropped sentence back and sees it rejected.
- [x] T13 `docs/concepts/orchestration.md`, `docs/user-guides/orchestrating-sessions.md`, `tests/vh-adlc/check.test.ts` - both pages treat a stopped session as a failed one, with the pinned sections updated in the same commit; `bun test tests/vh-adlc/check.test.ts` passes (AC-05)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000` with the pinned `## Status passes` text changed first: 134 pass, 1 fail, that pinned section. With both pages changed: 135 pass, 0 fail.
- [x] T14 `docs/specs/orchestration-relay-and-stop-rules.md` - the run of T11 repeated at the new head, with no failure that the merge base does not have (AC-01 to AC-07)
      Evidence: at `ba530832`, `bun test` without `--parallel`, with `--timeout 60000`, on the 31 test files that name an edited file, the plugin manifests included: 662 tests, 653 pass, 9 fail. The nine are in `loop/owner-asks-live.test.ts`, which fails the same nine by name on the merge base `48a28579`. The full suite was not run here.

## Open Questions

None.

## Deferred

- D-01: Count occupied running slots in the reference, as #310 asks. From: owner cut on 2026-12-29. Verdict: pending.
- D-02: Notice a stopped session when no status pass comes, for example from a host notification. From: R-5 F-04, stated limit. Verdict: pending.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `ee07953a` | gpt-6.2-sol | procedural | Advisory full pass through the review service on the Copilot CLI: 11 should-fix, 2 nit. |
| 2026-12-25 | R-1 | spec | `22a581b2` | n/a | n/a | accepted by owner |
| 2026-12-29 | R-2 | spec | `cc27e294` | gpt-6.2-sol | procedural | Advisory scoped pass on the revision without the running-slot changes, run by hand through the Copilot CLI because the Codex allowance was used up, in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call: 4 should-fix. |
| 2026-12-30 | R-2 | spec | `0b6cf0fe` | n/a | n/a | accepted by owner |
| 2026-12-30 | R-3 | implementation | `d809640a` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI because the Codex allowance was used up, in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call. AC-05 not met; the other five met; 1 should-fix. |
| 2026-12-30 | R-4 | implementation | `e31bdf8c` | gpt-6.2-sol | procedural | Re-check of AC-05, run by hand through the Copilot CLI in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call. AC-05 not met: no rule says whether a stopped session that is also stale is suspended. The other five met; 1 should-fix on the same gap. |
| 2026-12-30 | R-5 | spec | `680432b7` | gpt-6.2-sol | procedural | Advisory scoped pass after R-4, run by hand through the Copilot CLI in a disposable clone without a remote; the event log names the model in every call: 6 should-fix. |
| 2027-01-02 | R-5 | spec | `dad721d0` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-6 | implementation | `53103068` | gpt-6.2-sol | procedural | Run by hand through the Copilot CLI because the Codex allowance was used up, in a disposable clone without a remote, with pushes and file edits denied; the event log names the model in every call. AC-05 not met on stale workers that have stopped; the other five met; 1 should-fix on the same gap. |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design — Slots; AC-01 and AC-03
EVIDENCE: The active S-20 still requires Admission to check the running-session limit before notifying each dependent (`plugins/vh-adlc/references/orchestrate.md:180`). The checker requires S-20 and tests that condition (`tests/vh-adlc/check.test.ts:856-863`). Removing the check as Design directs fails the existing suite; keeping it preserves a conflicting instruction at a full limit.
PROPOSAL: Amend S-20 alongside S-71, S-83 and S-84. Keep the authoritative blocker read, then distinguish a live worker continuing in its own slot from a suspended item that must pass fresh admission. Update the existing regression to cover that distinction.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Test Plan — AC-02 and AC-05
EVIDENCE: Under the draft's Q1 wording, a correct S-02 replacement fails `tests/vh-adlc/check.test.ts:813-826`, which assumes the archive-rules S-02 is still active and asserts that replacing that line changes the reference. The authority row is also pinned whole at :1099 and :1149-1154. A correct concept-page update fails the old blocker-and-slot wording still required at :1277-1299 and pinned at :1089-1090.
PROPOSAL: Name and update these existing checks rather than adding parallel pins. Keep the former S-02 as a history fixture, derive the active one from the merged list, and update the whole authority-row expectation if Q1 changes the grant.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-91 and S-92
EVIDENCE: S-91 lets an orchestrator change a brief, including naming a replacement for a check. S-92 requires dated owner words only for a change that widens the brief. A worker could treat a hook exception or a merge instruction as an ordinary brief revision, or mistake a peer's dated quotation for authorization. The Decision boundary and `plugins/vh-adlc/references/authority.md:31-32,39,48-51` reserve those decisions or actions to their own authority rules.
PROPOSAL: Put both rules together under The brief: the orchestrator may revise coordination within its grant; wider scope and exceptions require the applicable verified owner decision. A relay may point to that decision but cannot supply missing approval, replace a required in-session instruction, or override a non-waivable check. Hold only the disputed action and continue unrelated authorized work.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Open Questions — Q1 option C; Design — S-02 and S-97
EVIDENCE: No `branch` field means unclaimed, not necessarily unwritten or unreserved. `plugins/vh-adlc/references/authority.md:159-183` applies writer entry before spec and review-recording writes, and a held reservation stops the write. Option C nevertheless promises recording “at once” for every unclaimed document. S-97 also leaves the later status writer without a stated way to use the canonical row without treating S-24's relay as approval.
PROPOSAL: If option C stays on the ballot, state when writer entry can delay or prevent recording and distinguish permission to append the row from permission to commit or publish it. Spell out how the later spec operation verifies the row names the exact accepted commit and uses it for the normal gate without relying on a peer's message as approval.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-93 and S-94
EVIDENCE: A worker can be idle with the host's failed marker, as in the reported spend-limit incident. S-94 directs the orchestrator to continue it once the cause clears or suspend it when it “cannot be continued.” The current rules require owner approval to recreate a failed session, leave restart to the owner, and exclude failed sessions from ordinary suspension (`plugins/vh-adlc/references/orchestrate.md:105-107,191,280-281`). The last error alone does not show that a limit was reset or that sign-in works again. It can also remain the last recorded turn after a continue message, prompting another message next pass.
PROPOSAL: Tie recovery to a positive host signal or recorded owner confirmation, keep unreadable or unconfirmed states unknown, and record notification and resume delivery per stop so unchanged passes do not repeat them. Distinguish messaging the same resumable session from restarting, recreating or archiving it; preserve the existing approval and Close-out checks.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-95 and Stops
EVIDENCE: “From its first step” can require a file write before the verified ready message, contrary to `plugins/vh-adlc/references/orchestrate.md:127`, or while stale, contrary to :318. “Otherwise where its brief says” gives no safe default if there is no ignored directory. The glossary also omits the reservation operation required by S-75 and used by the handover at :274, although Design calls the note an early handoff.
PROPOSAL: Reuse S-75 and S-76 for note contents and storage. Start after verified ready, update when handoff facts change, and use the existing message-only route when writes are disallowed or no safe scratch location exists. Before archive, verify the available note meets the handoff and preservation requirements; if it does not, report the gap and leave the session open.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Background; Design — S-96 and Stops
EVIDENCE: The two-hour rule is an instruction, not a timer (`plugins/vh-adlc/references/orchestrate.md:150`). A wake-up scheduled just before turn end cannot cover a turn cut off before registration, and the cited sources do not show that a scheduled turn survives the same spend or sign-in failure. Unconditional rearming also conflicts with an owner-paused Goal (:224-253) and can stack wake-ups after report-triggered passes.
PROPOSAL: Keep the wording-only approach and no watcher. Qualify the detection bound as the next successful pass, cite the native capability where it can actually deliver, and keep at most one verified wake-up due under the existing interval while coordination is active. Honor pause and end conditions, and state what remains unnoticed if scheduling or delivery fails.

FINDING: F-08
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-90 and Incidents
EVIDENCE: In incident 18, the full result goes to the author and a different summary goes to the orchestrator. “Every session it was sent to” can mean recipients of the summary alone, so literal compliance still forwards it to the author. Conversely, the rule can suppress a changed interface contract if a consumer is merely named; the existing rule requires delivery to every consumer and a ledger record (`plugins/vh-adlc/references/orchestrate.md:297-305`).
PROPOSAL: Have the sender name the request and result revision and identify sessions already confirmed to have received that result, including by a separate message. Skip only those recipients; preserve fact verification, delivery to remaining consumers, and the interface-contract ledger record. Keep existing owner-question and status batching unchanged.

FINDING: F-09
KIND: judgement
SEVERITY: should-fix
WHERE: Design — S-71, S-83 and S-84
EVIDENCE: A slot starts at the admission decision but ends only when the host shows suspension or archive. If a start is definitively rejected and no worker exists, neither end condition can happen. Conversely, S-83 tells every newly unblocked live worker to continue, even if it still awaits verified ready or has a separate blocker or stop.
PROPOSAL: Release the slot when a start is confirmed not to have created a worker; retain it while the result is unknown and reconcile before starting another. Continue in an existing slot only after verifying ready, clearing the last applicable blocker and satisfying the stop rules. Keep one continuation rule instead of repeating it in S-83 and S-94.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Checker and guide; Test Plan — AC-01 and AC-02
EVIDENCE: `requiredSentences()` merges source lists by ID and retains superseded text; it does not inspect the reference. `sentenceViolations()` checks `plugins/vh-adlc/references/orchestrate.md` for normalized substrings under the named heading and superseded text across the file. Normalization folds case and whitespace and strips Markdown decoration; it cannot recognize a contradictory paraphrase next door. The separate `misspelledSentences()` checks exact whole lines (`tests/vh-adlc/check.test.ts:129-135,581-663,714-726`). The merged normalized check alone can pass wrapped or case-changed text and does not ensure all twelve intended IDs were parsed.
PROPOSAL: Name the expected ID set and use the existing exact-line helper for the positive checks, with the history check for obsolete wording. Describe AC-01 and AC-02 as text and authority-table checks, and separately read the surrounding instructions for contradictions; neither check shows that a session follows the rules.

FINDING: F-11
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan — AC-03 through AC-06
EVIDENCE: AC-03's phrase check can reject correct wording such as “occupied slots” or pass “hold a running slot” followed by a runnable-only exception. AC-05 permits the guide's own wording, but whole-section pins reject correct paraphrases and removing each point does not show that conflicting text elsewhere fails. AC-06's existing version check can return without comparing versions when the candidate is already `origin/main` or the baseline manifest cannot be read (`tests/vh-adlc/check.test.ts:232-239`). AC-04's numbered rows and exact rule lists, by contrast, are directly checkable with the existing incident parser at :677-697,995-1003.
PROPOSAL: Use a bounded read-through for AC-03 and AC-05, checking the named statements and nearby conflicting text, or specify canonical wording where exact pins are intended. Record AC-04 as incident text and mapping evidence, and compare AC-06's matching manifest versions to a readable pre-change base. None of these rows claims to prove runtime compliance.

FINDING: F-12
KIND: judgement
SEVERITY: nit
WHERE: Background; Design — Required sentences
EVIDENCE: The proposed rules are generic, and a watcher is disproportionate to the incidents described. Twelve required lines are not necessary: S-92 qualifies the same brief-change decision as S-91, S-95 restates part of the existing handoff procedure, and S-83 and S-94 prescribe overlapping continuation messages. Flattening all those clauses into longer sentences would make the order harder to follow.
PROPOSAL: Keep one short brief-change rule with its authority condition, amend the existing handoff rule to establish when the note starts, and put continuation in one place that both Admission and Status pass point to. Keep the distinct detection and conditional wake-up steps.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Context — Background
EVIDENCE: The cited line ranges in `plugins/vh-adlc/references/orchestrate.md` support the existing slot and owner-answer wording, but “a handoff is written only when the orchestrator asks for a suspension” is too broad. The same reference accepts a handoff or state report for taken-over work (:357) and requires a stale orchestrator's handoff (:322). The local record corroborates the #310 slot discrepancy and the broader #191 relay problem, but not the draft's universal recurrence claim.
PROPOSAL: Describe the missing piece as a current worker handoff when a turn ends without warning. Attribute the incident details and recurrence to the reported workstreams.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, S-93; AC-01
EVIDENCE: S-93 directs the orchestrator to write the host's error message into the ledger. The ledger can be a public GitHub issue (`plugins/vh-adlc/references/orchestrate.md:17`). Host error text is free-form, and `plugins/vh-adlc/references/authority.md:125-130` prohibits publishing credentials and signed URLs. The required wording does not distinguish a private diagnostic from text safe for the issue's readers.
PROPOSAL: Record the stop category, a summary safe for the ledger's audience, and the reset time when safe to share. Leave the raw diagnostic in the host record.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, S-02, S-97 and Acceptance; AC-02
EVIDENCE: The revised flow checks whether someone else holds the reservation before the orchestrator writes the acceptance row, but omits what happens afterward. Writer entry can create a persistent reservation for the orchestrator, and a different session then receives `held` (`plugins/vh-adlc/scripts/ownership/entry.ts:205-223`). Even if the acceptance commit is visible and `gate planned` passes, that session cannot write the status until writer authority is transferred.
PROPOSAL: Keep Q1 option C and state how the continuing session obtains the acceptance commit and, where required, an owner-authorized reservation transfer before changing status.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, S-94 and Stops; AC-01 and AC-07
EVIDENCE: The revised Stops paragraph sends a recovered worker through unchanged S-83. If the owner confirms the limit reset, the last turn can still be marked failed until the worker runs again. With no free slot, S-83 says to suspend it, while the existing Suspending rules expressly forbid suspending a failed session (`plugins/vh-adlc/references/orchestrate.md:76,197,209-210`).
PROPOSAL: Keep the current slot count and limit check. State that if the cause has cleared but the worker still cannot be suspended under the existing rules, the orchestrator records the cleared blocker and leaves the worker open for rechecking.

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Owner summary; Design, S-96 and Wake-ups; AC-01
EVIDENCE: The design says S-96 covers a workstream that only waits, but S-96 ends the wake-up when no worker has runnable work. The reference defines runnable work as a step the worker can take now (`plugins/vh-adlc/references/orchestrate.md:27`). If the only worker hits a spend limit, the pass that reports the stop can also be the last pass, even on a host that can wake the orchestrator to check the reset.
PROPOSAL: Keep the two-hour bound and honor pauses, but keep one native wake-up while an unfinished item has a stop or reset that another status pass can recheck. State when the host's existing Goal continuation already provides that pass.

### R-3

CRITERION: AC-01 The reference states S-90, S-91 and S-93 to S-96 exactly as Design gives them, each on one line under its section, and its glossary has the row `Stopped` as Design gives it.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, selected relay and glossary cases, matched the exact lines in their required sections and the exact glossary row. The cases also detected removal of S-93 and removal of the row. This checks text, not live session behavior.

CRITERION: AC-02 The reference states S-02 and S-97 exactly as Design gives them, the old wording of S-02 is gone, and the authority table's orchestration row differs from the row before this feature only in the two places Design names.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, selected relay, archive-history and authority cases, matched S-02 and S-97, confirmed the former S-02 is absent and rejected its return. `git diff --word-diff=plain 58ad02e9 HEAD -- plugins/vh-adlc/references/authority.md` showed only the two specified row edits.

CRITERION: AC-04 The incidents table has rows 18 to 20 naming the sentences Design gives.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, selected incident mapping case, parsed twenty consecutive rows and found exactly S-90 in row 18, S-91 in row 19, and S-93 through S-96 in row 20.

CRITERION: AC-05 The orchestration concept page states the four points Design lists for it, the guide to orchestrating sessions states the exception and the row Design gives it, and neither page contradicts the reference on them.
VERDICT: not met
EVIDENCE: The pinned Status passes case passed, and reading both pages confirmed the four points, the acceptance exception and the troubleshooting row are present. But `docs/concepts/orchestration.md:137-143` tells readers to suspend a newly unblocked session when no slot is free and applies the idle timeout to any other session without excluding stopped ones. `docs/user-guides/orchestrating-sessions.md:70-72` also applies the timeout to any other idle session. S-94 in `plugins/vh-adlc/references/orchestrate.md:131` says a stopped session is not suspended and stays open for the next pass if no slot is free.

CRITERION: AC-06 The three plugin manifests carry the same version, and it is above the version on the default branch before this change.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, selected manifest equality and release version cases, both passed. `git rev-parse origin/main` confirmed the baseline was `58ad02e9`, and the diff showed all three manifests changing from `0.66.0` to `0.67.0`.

CRITERION: AC-07 The reference holds none of the retired sentences, and S-73, S-79 and S-83 stand as they were before this feature.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000`, selected retired-sentence, session hygiene and session context cases, confirmed the retired text is absent and rejected reintroduction of each of the 35 retired sentences. `git diff --unified=0 58ad02e9 HEAD -- plugins/vh-adlc/references/orchestrate.md` confirmed no change to S-73, S-79 or S-83.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Status pass and Plugin upgrades
EVIDENCE: S-94 at line 131 says a stopped sub-session is not suspended. Lines 261-263 say to suspend a stale sub-session at once and have it report by message. If the owner updates the plugin while a worker is stopped on a usage limit or expired sign-in, both rules apply and the worker may be unable to report.
PROPOSAL: State which rule takes precedence when a stopped worker becomes stale. Clarify what the orchestrator can do while the worker cannot send its handoff.

### R-4

CRITERION: AC-01 The reference states S-90, S-91 and S-93 to S-96 exactly as Design gives them, each on one line under its section, and its glossary has the row `Stopped` as Design gives it.
VERDICT: met
EVIDENCE: The relay and glossary cases in `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed. They matched the exact lines under their required headings and the exact glossary row, and detected removal of S-93 or the row.

CRITERION: AC-02 The reference states S-02 and S-97 exactly as Design gives them, the old wording of S-02 is gone, and the authority table's orchestration row differs from the row before this feature only in the two places Design names.
VERDICT: met
EVIDENCE: The exact-line, superseded S-02 and pinned authority row cases in `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed. `git diff 58ad02e9 HEAD -- plugins/vh-adlc/references/authority.md` showed only the two specified edits to the row.

CRITERION: AC-04 The incidents table has rows 18 to 20 naming the sentences Design gives.
VERDICT: met
EVIDENCE: The incident case in `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed. It found exactly S-90 in row 18, S-91 in row 19, and S-93 through S-96 in row 20.

CRITERION: AC-05 The orchestration concept page states the four points Design lists for it, the guide to orchestrating sessions states the exception and the row Design gives it, and neither page contradicts the reference on them.
VERDICT: not met
EVIDENCE: The pinned Status passes case passed, and reading both pages at the target confirmed the four points, the acceptance exception and the troubleshooting row. The revised status text exempts stopped sessions from ordinary suspension. But `docs/concepts/orchestration.md:200-205` still says to suspend a stale worker at once without waiting for archive approval, and `docs/user-guides/orchestrating-sessions.md:67` says to suspend and replace every worker on the old version. Neither makes an exception for a worker stopped on a limit or expired sign-in, which S-94 says is not suspended.

CRITERION: AC-06 The three plugin manifests carry the same version, and it is above the version on the default branch before this change.
VERDICT: met
EVIDENCE: The manifest equality and version-above-main cases in `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed. `git rev-parse origin/main` identified `58ad02e9` as the baseline, and the manifest diff showed all three versions rising from `0.66.0` to `0.67.0`.

CRITERION: AC-07 The reference holds none of the retired sentences, and S-73, S-79 and S-83 stand as they were before this feature.
VERDICT: met
EVIDENCE: The retired-sentence, session hygiene and session context cases in `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed. The checker found none of the retired text and rejected each of the 35 sentences when reinserted. The reference diff against `58ad02e9` left S-73, S-79 and S-83 unchanged.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Status pass, Suspending and Plugin upgrades
EVIDENCE: S-94 at line 131 forbids suspending a stopped worker. Lines 261-271 say to suspend a stale worker at once and allow archiving it without further approval. A worker stopped on an expired sign-in when the plugin is updated meets both conditions and may be unable to send the handoff required at line 206.
PROPOSAL: State which rule takes precedence when a stopped worker becomes stale and what the orchestrator may do if the worker cannot send its handoff.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Scope; Design, S-94 and Stops; AC-01; Test Plan; T12
EVIDENCE: Replacing only S-94 and S-96 makes the exact-line check pass while leaving Plugin upgrades in conflict with S-94. The reference says to suspend a stale worker at once, allows its archive without further approval, and directs a replacement orchestrator to collect reports and suspend stale workers (`plugins/vh-adlc/references/orchestrate.md:261-277`). None of those instructions accounts for a worker that cannot send its handoff. The session hygiene check also requires the immediate-suspension wording of S-30 as it stands (`tests/vh-adlc/check.test.ts:1095-1101`).
PROPOSAL: Amend S-30 and the affected Plugin upgrades branches, including replacement on a host that scopes workers to their starting orchestrator. State what waits for recovery and preserve the existing no-write, handoff and Close-out checks. Add a proof that rejects a reference with the new S-94 but the old unconditional upgrade instructions.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Stopped glossary row, S-94 and Stops; AC-01 and AC-07; T12
EVIDENCE: The owner can confirm a reset while the host still marks the last turn failed, the state described in the R-2 finding and in the reported spend-limit incident (`docs/specs/orchestration-relay-and-stop-rules.md:100,463-466`). S-94 now sends that worker to suspension if it is stale, but Suspending still says a failed worker is not suspended (`plugins/vh-adlc/references/orchestrate.md:220-221`). For a non-stale worker with no slot, S-94 says to leave it open while unchanged S-83 says to suspend it (`:77`). The proof can pass with both instructions still in force.
PROPOSAL: State which rule applies after clearance when the last-turn marker still says failed. Distinguish a stale worker's message-only handoff from permission to resume work, and point Admission and Suspending to the S-94 exceptions without changing the slot count or S-83's text. Check both cases in the reference.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary; Design, S-96 and Wake-ups; AC-01; T12
EVIDENCE: S-96 allows one wake-up but does not choose between competing deadlines. On a host without stop notifications, a known reset tomorrow can replace the eight-hour check for another runnable worker; if that worker stops silently, the owner's eight-hour bound is missed. Two stopped workers with different reset times present the same choice. The instruction to replace the previous wake-up also leaves open whether to keep an already-due check or reschedule from the current pass.
PROPOSAL: Keep one wake-up at the earliest applicable future deadline, handle an already-due check in the current pass, and preserve the pause and Goal rules. Add a written proof that rejects deferring a due check in either mixed-work or multiple-reset cases.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Background, Native feature check; Design, S-96 and Wake-ups; AC-01
EVIDENCE: The cited Claude Code tool description promises a turn when a remote worker's turn fails or its worker restarts. The spec does not establish that this covers every S-93 stop, including an expired sign-in that prevents a turn from starting. An orchestrator that treats the notification as a host-wide capability can disable the only scheduled check for a stop that does not generate that event.
PROPOSAL: Make notification coverage specific to the worker and stop types the host guarantees. Keep the native scheduled check where that coverage is incomplete or unknown.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Checker and guides; AC-05; Test Plan; T13
EVIDENCE: T13 can add the exception to the upgrade passages while leaving `docs/user-guides/orchestrating-sessions.md:85` telling the owner that the same stopped session goes on when a slot is free. The concept page similarly treats every recovered stop as an ordinary cleared blocker (`docs/concepts/orchestration.md:152-157`). AC-05 does not explicitly require those recovery instructions to distinguish stale workers, and its revised example looks only for premature suspension. The existing guide check also requires the unqualified immediate-suspension phrase (`tests/vh-adlc/check.test.ts:1545-1547`).
PROPOSAL: Require both pages to distinguish recovery of a current worker from handoff and replacement of a stale one wherever they describe either path. Update the old phrase check and make the proof reject both premature suspension and same-session continuation on the old version.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary; Tasks
EVIDENCE: The summary says “Nothing is built” and presents acceptance as permission to build the feature. At the reviewed commit, the reference already contains the earlier stop and relay rules, T7 to T11 are marked done, and the scoped exact-line run reports only S-94 and S-96 missing from the relay wording. The current decision is about a revision to work already on the branch.
PROPOSAL: Say what is already built and distinguish it from the revised wording, guide updates and checks still pending under T12 to T14.

### R-6

CRITERION: AC-01 The reference states S-90, S-91, S-93 and S-95 exactly as Design gives them, each on one line under its section, and its glossary has the row `Stopped` as Design gives it.
VERDICT: met
EVIDENCE: The filtered `bun test tests/vh-adlc/check.test.ts` run passed the exact-line checks under the required headings and the verbatim `Stopped` glossary check. Removing S-93 or the glossary row in the test fixture was detected. This verifies the text, not live host behavior.

CRITERION: AC-02 The reference states S-02 and S-97 exactly as Design gives them, the old wording of S-02 is gone, and the authority table's orchestration row differs from the row before this feature only in the two places Design names.
VERDICT: met
EVIDENCE: The filtered Bun run passed the exact-line, superseded-wording and pinned authority-row checks. The Git diff against `48a28579` confirmed the row changed only by adding the acceptance grant and replacing `writing a feature document` with `any other write to a feature document`.

CRITERION: AC-04 The incidents table has rows 18 to 20 naming the sentences Design gives.
VERDICT: met
EVIDENCE: The filtered Bun run parsed twenty incident rows in order and verified that rows 18, 19 and 20 name exactly S-90, S-91, and S-93 plus S-95, respectively.

CRITERION: AC-05 The orchestration concept page states the four points Design lists for it, the guide to orchestrating sessions states the exception and the row Design gives it, and neither page contradicts the reference on them.
VERDICT: not met
EVIDENCE: The pinned `Status passes` test passed, and direct reads found the four points, the claimed-feature exception and the stopped-session row. But `docs/concepts/orchestration.md:202` and `docs/user-guides/orchestrating-sessions.md:67` both direct the orchestrator to suspend and replace stale workers without excluding stopped ones. A worker stopped by an expired sign-in can also be stale. Those instructions conflict with the failed-session rule in `plugins/vh-adlc/references/orchestrate.md:216` and the owner's decision under S-93.

CRITERION: AC-06 The three plugin manifests carry the same version, and it is above the version on the default branch before this change.
VERDICT: met
EVIDENCE: The filtered Bun run passed manifest parity and the release version check against `origin/main`. The Git diff confirmed that all three manifests moved from `0.67.0` at `48a28579` to `0.68.0` at the reviewed commit.

CRITERION: AC-07 The reference holds none of the retired sentences, and S-73, S-79 and S-83 stand as they were before this feature.
VERDICT: met
EVIDENCE: The filtered Bun run rejected each of the 35 retired sentences when reinserted and found no superseded wording in the actual reference. The session hygiene and session context checks passed for S-73, S-79 and S-83, and the Git diff against `48a28579` showed none of those lines changed.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Suspending and Plugin upgrades
EVIDENCE: Line 216 says a failed session is not suspended. Lines 257 and 267 require immediate suspension of stale workers without excluding a worker already classified as failed. An orchestrator following the upgrade rule can replace a stopped worker before the owner decides.
PROPOSAL: Make the stopped-session rule take precedence in the reference's upgrade and stale-orchestrator recovery instructions. Reserve automatic suspension and replacement for stale workers that have not stopped.
