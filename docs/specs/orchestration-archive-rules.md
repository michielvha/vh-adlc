---
status: complete
status_description: "Implemented on feat/orchestration-archive-rules; Codex implementation review R-14 met all criteria at 8b0995e8. Linux CI on the PR is still due."
issue: https://github.com/michielvha/vh-adlc/issues/180
branch: feat/orchestration-archive-rules
goal: "An orchestrator archives a sub-session only when its work is finished, as the forge or a recorded owner answer shows, when it is taken over and its worktree, branch and uncommitted changes are kept, or when the owner approves ending a pending or failed session that nobody takes over and its open work is kept; and it archives nothing outside its workstream that the owner has not picked."
covers:
  - docs/specs/workstream-orchestration.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - tests/vh-adlc/check.test.ts
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
---

# Plan: Orchestration archive rules

This feature tightens when the workstream orchestrator may archive a session. It names the two ways a
sub-session ends, work finished and taken over, and gives each its own archive rule. It also limits the
archive grant to the workstream. It amends the required sentences of
[workstream orchestration](workstream-orchestration.md), which stays `complete` and unchanged.

## Context

### Owner summary

On 2026-11-27 the orchestrator archived three sessions with open work: blog visual reading (PR #75),
SEO assessment (PR #76), and "README quality improvement", which was not part of the workstream.
Archiving can't be undone in the Remote Control app. No work was lost, but the owner lost the sidebar
entries for open work. Blog visual reading was a workstream sub-session, and the reference allowed its
archive because it let the orchestrator archive a sub-session "once each is done", and "done" was the
session's own word. The other two were outside the workstream, which the old grant didn't cover either;
nothing in the reference said so plainly enough to stop it.

With this feature, a sub-session ends in one of two ways, and the reference names both side by side.
**Work finished** means the forge CLI shows the work item merged, or, for work with no branch or PR
that the ledger shows has nothing to merge, its issue closed, or the owner has said the work is
abandoned. Only then is the session archived. The
owner accepted that a mistakenly closed issue lets the orchestrator archive such a session. **Taken
over** means another session carries the feature on, or the owner has approved one to: a paused or
stale session's replacement, or a resumed copy. A paused session archived before its replacement starts
counts as taken over; the owner's batched approval lets the orchestrator archive it only once the
taken-over conditions below hold. A taken-over session may be
archived before its work is finished, but only once its handoff or state report, naming its worktree,
is in the workstream ledger, and only in a way that keeps its worktree, branch and uncommitted changes.
If the host's archive would remove the worktree, branch or uncommitted changes, or the orchestrator
can't tell, the session stays unarchived and the orchestrator asks the owner how to proceed. Taking over doesn't close the work: it
passes to the new session and closes when it meets a work-finished condition. Pending or failed
sessions the owner approves ending stay an exception, archived under that approval, but the same
worktree rule holds: if the host's archive would remove their worktree, branch or uncommitted changes,
or that can't be told, they stay unarchived until the owner says how to proceed. One the owner approves
recreating is taken over instead. Its handoff or state report must name its worktree or record that it
has none; letting the orchestrator's own ledger entry stand in for a session that never had a worker
is deferred as D-12. This covers #166.

The grant covers only the workstream's sub-sessions. When the owner asks for a general cleanup, the
orchestrator lists every candidate with its work state and archives only the ones the owner picks. A
picked workstream sub-session still has to be finished, taken over, or a pending or failed session the
owner approves ending. The pick doesn't say the work is abandoned: for an open one that is neither
taken over nor a pending or failed session the owner approves ending, the orchestrator asks the owner,
records the dated answer, and archives it only on a yes. Ending a pending or failed session leaves its
work item open unless the item meets a work-finished condition on its own.

The change is rule text in `references/orchestrate.md` and the orchestration row of
`references/authority.md`, plus tests that read the rules from this document. The feature adds no script or watcher; Close-out
uses the existing forge CLI to check whether work has finished.
The plugin's minor version goes up: both manifests are at 0.38.0, above main's 0.37.2.

State: the owner first accepted the document at spec review R-4 on 2026-11-27, and T1 to T7 were
built on `feat/orchestration-archive-rules`. After main moved, Codex reviews R-5 to R-8 found gaps that
could lose work or make the rules contradict each other, and the revisions after them fixed those: the
ask-first rule for a host archive leaves the session unarchived, S-45's batched approval archives a
paused session only once the taken-over rules allow it, issue closure counts only for a work item with
no branch or PR that the ledger shows has nothing to merge, and the worktree rule covers every pending
or failed session the owner approves ending. Twelve extras are deferred (D-01 to D-12), three with
stated limits in Scope. The owner accepted again at R-9 on 2026-11-28. Merging main twice brought drift
re-reviews R-10 and R-12 on Codex; they raised only new edge cases, so host gating passes R-11 and R-13
ran under the owner's delegation and found nothing blocking. T8 and T9 are built. The Codex
implementation review R-14 returned all four criteria met at `8b0995e8`, with `check.test.ts` at 84
pass and 0 fail on macOS. Its extra findings repeat R-10's edge cases and go to follow-up. Linux CI on
the PR is still due, and merging and releasing still need the owner.

### Background

Harm: the owner loses track of open work in the app. It happens whenever an orchestrator cleans up
after an environment loss or a replacement, and archiving can't be undone from the app, so it doesn't
heal. The simplest alternative is rule text plus a forge check the orchestrator already knows how to
run. That alternative is this design: it adds no machinery. A smaller change was rejected: limiting
cleanup to the workstream while keeping the session's own "done" report would still let a workstream
session with an open PR disappear from the app, as blog visual reading (PR #75) did.

The rules on `origin/main` `4f17f9a0`, measured on 2026-11-27 before this feature:

- The grant ends "and archiving the workstream's sub-sessions, including those a previous orchestrator
  started, once each is done" (`plugins/vh-adlc/references/orchestrate.md:29`, sentence S-02 of
  `docs/specs/workstream-orchestration.md:370`). The authority row repeats it
  (`plugins/vh-adlc/references/authority.md:37`).
- Close-out: "archive a sub-session only after it has reported done and confirmed its cleanup
  finished" (`plugins/vh-adlc/references/orchestrate.md:200`, S-36 at
  `docs/specs/workstream-orchestration.md:444`). Neither rule asks whether the work is merged, and
  neither asks for a forge check.
- The worktree safeguard for paused sessions is explanation, not a required sentence
  (`plugins/vh-adlc/references/orchestrate.md:170-172`); issue #166 asks for it to be required.
- The status pass already treats a failed forge read as unknown: "A read that fails, times out or
  returns an error is unknown, never merged, clear, idle or done."
  (`plugins/vh-adlc/references/orchestrate.md:128`).
- `tests/vh-adlc/check.test.ts:532-546` reads the required sentences from
  `docs/specs/workstream-orchestration.md` only, and `:595-598` asserts each appears in the
  reference under its section.
- `workstream-orchestration.md` is `complete`. The feature-documents convention at `e79eaa6a` says
  "`complete` is terminal for its scope; new scope is a new feature", and allows `complete` to move only
  to `archived` or `superseded`. That is why this is a new document; the owner chose it on 2026-11-27
  ([#180 comment](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213799472)).
- A package change must come with a version change (`tests/vh-adlc/check.test.ts:226-233`). The
  manifests were at `0.33.0` (`plugins/vh-adlc/plugin.json:4`); main moved to `0.34.0` in `d57e27ac` and
  carried it at `d0deac94`, the base merged on 2026-11-28.

## Scope

In scope:

- Replacing required sentences S-02, S-36 and S-45 and adding new ones, listed under Design, in
  `plugins/vh-adlc/references/orchestrate.md`.
- A two-row glossary for the two ways a session ends, carried verbatim into the reference's glossary.
- The orchestration row in `plugins/vh-adlc/references/authority.md`: the archive write points to the
  Close-out rules and the row says the grant covers no session outside the workstream.
- Incident 13's Rules cell in the reference's incident table, from `S-36, S-37` to `S-36, S-55, S-37`,
  because S-55 now holds the cleanup condition that stops it.
- `tests/vh-adlc/check.test.ts`: the required-sentence and glossary checks also read this document,
  and its sentences replace those with the same ID; IDs are unique within each document, and the
  glossary rows sit inside the reference's `## Glossary` section.
- The minor version bump in both plugin manifests.

Out of scope:

- Any change to `docs/specs/workstream-orchestration.md`. Its text stays as accepted; this document
  amends its sentence list through the test.
- A script or watcher that archives sessions or checks merge state. The orchestrator runs the forge
  read itself, as in the status pass.
- The host's archive action. Whether it keeps a worktree is the host's behavior; the rule leaves a taken-over
  session, or a pending or failed session the owner approves ending, unarchived when the action would
  remove its worktree, branch or uncommitted changes, or when that can't be told, and asks the owner how
  to proceed.
- A new row in the reference's incident table. The test fixes that table at sixteen rows under the
  earlier feature's AC-15, and the incident is recorded in this document's Background and in #180. Only
  row 13's Rules cell changes, as listed above.
- Unarchiving. The Remote Control app has no way back.

Not handled: a fresh forge read of every archive candidate, and cleanup states for an unknown read or a
PR closed without merging, because they are mechanisms beyond the accepted scope; S-55 still needs the
forge to show the finish condition, and issue closure counts only for work the ledger shows has nothing
to merge, as the owner decided under Q1 (R-5 F-04).
Not handled: holding archives until the running plugin version is confirmed during a rollout or
rollback, because it is a mechanism beyond the accepted scope; an orchestrator that hasn't yet
detected an update runs the rules of the plugin it loaded (R-5 F-06).
Not handled: a second orchestrator on the same host archiving a session another one listed, binding
picks to host session IDs, and an archive request whose result is unclear, because they are
mechanisms beyond the accepted scope (R-5 F-07).

## Design

### Glossary

| Term | Meaning |
| --- | --- |
| Work finished | A sub-session's work item is merged, or for a work item with no branch or PR that the ledger shows has nothing to merge its issue is closed, or the owner has said the work is abandoned, as the forge CLI or a recorded owner answer shows. |
| Taken over | Another session carries a sub-session's feature on, or the owner has approved one to: the replacement of a paused or stale session, including one archived before its replacement starts, or a resumed copy. Taking over keeps the work item open and passes it to the session taking over; it closes when it meets a work-finished condition. |

The reference's `## Glossary` table gains both rows exactly as written here.

### Required sentences

These sentences amend the list in `docs/specs/workstream-orchestration.md` (its Required sentences).
A sentence here with an ID from that list replaces that sentence; a new ID adds one. Each is stated
exactly in the reference, under the section its heading names.

**Decision boundary** (`## Decision boundary`):

- S-02: The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.
- S-54: The archive grant covers only the workstream's sub-sessions; any other session is archived only when the owner picks it.

**Plugin upgrades** (`## Plugin upgrades`):

- S-45: Archiving paused sessions, and a replaced stale orchestrator, needs the owner's approval, asked for in one batch; under that approval, archive each paused session once its report is in the workstream ledger and the Close-out rules for a taken-over session allow it, before its replacement starts.

**Close-out** (`## Close-out`):

- S-36: Apart from pending or failed sessions the owner approves ending, a sub-session ends in one of two ways, and each has its own archive rule: work finished, or taken over; a paused session archived before its replacement starts is taken over, a pending or failed session the owner approves ending is archived under that approval and the worktree rule below, and one the owner approves recreating is taken over, so the taken-over archive rules below apply to it instead.
- S-55: Work finished: archive a sub-session only once the forge CLI shows its work item merged, or for a work item with no branch or PR that the ledger shows has nothing to merge its issue closed, or the owner has said the work is abandoned, never on the session's own report of done, and only after it has confirmed its cleanup finished; archive finished sub-sessions promptly.
- S-56: Taken over: a sub-session that is taken over may be archived before its work is finished, but only once its handoff or state report, naming its worktree or recording that it has none, is in the workstream ledger, and only in a way that keeps its worktree, branch and uncommitted changes for the session taking over.
- S-57: Where the host's archive action would remove the worktree, branch or uncommitted changes of a taken-over session, or of a pending or failed session the owner approves ending, or the orchestrator cannot tell whether it keeps them, leave the session unarchived and ask the owner how to proceed, keeping its worktree, branch and uncommitted changes.
- S-59: When the owner asks to clean up sessions in general, list every candidate with its work state (PR merged, PR open, waiting on the owner, or nothing to merge) and archive only the ones the owner picks; a picked workstream sub-session is still archived only when its work is finished, it is taken over, or it is a pending or failed session the owner approves ending that nobody takes over, and the pick is not a statement that its work is abandoned: for a picked sub-session whose work is open, that is not taken over and that is not a pending or failed session the owner approves ending, ask the owner whether it is abandoned, record the dated answer, and archive it only on that answer.

S-45 is amended so the owner's batched approval still governs archiving paused sessions and a replaced
stale orchestrator, but archives a paused session only once the Close-out rules for a taken-over session
allow it. Before, it said to archive "as soon as its report is in the workstream ledger", which could
override S-57 when the host would remove a worktree with uncommitted changes. A paused session S-45
archives is taken over because S-36 says so. Its ledger state report is the report S-56 accepts, and
S-56 and S-57 apply to it before its replacement starts. The explanation at `orchestrate.md:170-172` becomes redundant with S-56 and S-57 and is
removed, leaving one statement of the rule.

### How the rules read together

- **Forge read.** For work finished, the orchestrator reads the state of the PR the ledger records for
  the work item with the forge CLI. Work with nothing to merge, such as an investigation, a triage or an
  issue closed by a decision, is finished once the forge CLI shows the work item's issue closed. The
  orchestrator uses closure only for a work item with no branch or PR that the ledger shows has nothing
  to merge; a known branch or PR rules it out whatever the ledger said earlier; the owner chose this and accepted that a mistakenly closed issue lets such a session be archived. The status pass rule already makes a failed read unknown, never
  merged or done, so a failed read leaves the session running and the read repeats on the next pass. No
  new sentence restates it.
- **Owner abandonment.** "The owner has said the work is abandoned" means a dated owner answer
  recorded as the Communication section requires (`orchestrate.md:142`), so the orchestrator can point
  to it.
- **Taken over is not finished.** The glossary row keeps the work item open after a takeover and
  passes it to the session taking over. The ledger keeps it until it meets a work-finished condition:
  merged, closed with nothing to merge, or abandoned by the owner.
- **Pending and failed sessions.** S-36 keeps the exception the old S-36 opened with and states
  that such a session is archived under the owner's approval to end it, with S-57 keeping its worktree,
  branch and uncommitted changes. Ending it leaves its work item open unless that item meets a work-finished condition on its own; S-46 already requires the owner's
  approval to recreate one. The ID S-58 stays unused.
- **Cleanup listing.** The work states are the four the issue names. Sessions outside the workstream
  appear in the list too, but S-54 means none is archived unless the owner picks it. For the
  workstream's own sub-sessions, S-59 keeps S-36, S-55 and S-56 in force: a picked one that is taken over is archived
  under S-56, a picked pending or failed session the owner approves ending is archived under that
  approval, and a pick of an open one that is neither taken over nor such a pending or failed session
  is not an archive approval, so the orchestrator asks the owner whether its work is abandoned, records the dated
  answer as the Communication section requires, and archives it only on that answer. The goal settles this: the incident began with a general cleanup request.

### Authority row

The orchestration row's first cell ends "and archiving the workstream's sub-sessions, including those
a previous orchestrator started, under the Close-out rules in `references/orchestrate.md`". Its second
cell adds archiving a session outside the workstream to what keeps the authority of its own row, which
is the owner's pick.

### Test changes

`requiredSentences()` reads both documents. It takes the earlier list, then for each sentence in this
document replaces the one with the same ID or appends it. The existing checks then run on the merged
list: every sentence under its section, unique IDs, at least 53 sentences, the rewording check, and
incident rows that name existing IDs. A new glossary check asserts that the reference carries this
document's two glossary rows verbatim. A new authority check asserts the row says "under the Close-out
rules" and no longer says "once each is done". A new incident check asserts row 13 names S-55. The
version stays the existing check that the package version differs from `origin/main`'s; a feature
takes the next minor version by the delivery convention's commit types, which no test checks. The parser reads this document with the same functions,
so the sentence format above is the earlier one exactly. Before the merge, each document's IDs must be
unique within it, so a duplicate ID in this document fails instead of being overwritten. The glossary
check reads the reference's `## Glossary` section only, so a row moved elsewhere fails.

### Upgrade, rollback and concurrency

The rules take effect with the plugin release that carries them; an orchestrator follows the rules of
the plugin it runs. Rolling back is reverting the commit; the old sentences and test return together.
Archiving is the only irreversible step, and every rule here only adds conditions before it. Version
confirmation during a rollout and a second orchestrator on the host are stated limits in Scope.

## Acceptance Criteria

- [x] AC-01: `plugins/vh-adlc/references/orchestrate.md` states every required sentence of
      `docs/specs/workstream-orchestration.md`, with S-02, S-36 and S-45 replaced by this document's text, and
      every sentence this document adds, each under the section its heading names, and the incident
      table's row 13 names S-55.
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T9 applied (on top of e456afae), macOS, 84 pass, 0 fail: the merged-list sentence check, the per-document uniqueness test (a second S-59 reports `["S-59"]`), the merge proofs (`["S-56"]`, `["S-36"]`) and the incident 13 test pass. Limitations: macOS only; the full plugin-checker suite has not run on this revision; Linux CI has not run.
- [x] AC-02: The reference's `## Glossary` section carries this document's two glossary rows
      verbatim, so work finished and taken over are defined side by side.
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T9 applied (on top of e456afae), macOS, 84 pass, 0 fail: the glossary test passes, and its copies with a row deleted or moved under Close-out each report that row missing from `## Glossary`. Limitations: macOS only; the full plugin-checker suite has not run on this revision; Linux CI has not run.
- [x] AC-03: The orchestration row in `plugins/vh-adlc/references/authority.md` limits the archive
      write to the workstream's sub-sessions under the Close-out rules, and neither it nor the reference
      grants archiving a sub-session "once each is done".
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T9 applied (on top of e456afae), macOS, 84 pass, 0 fail: both archive rules AC-03 tests and the existing authority row tests pass; `grep -c 'once each is done'` counts 0 in the reference and in authority.md. Limitations: macOS only; the full plugin-checker suite has not run on this revision; Linux CI has not run.
- [x] AC-04: Both plugin manifests carry the same version, and it differs from the version on the
      default branch.
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T9 applied (on top of e456afae), macOS, 84 pass, 0 fail: "a package change comes with a version change" and the manifest tests pass, and both manifests on the branch read 0.38.0; `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` at `cdb8f32b`, fetched, read 0.37.2; the branch version equals in both manifests and differs from the base. Limitations: macOS only; the full plugin-checker suite has not run on this revision; Linux CI has not run.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/check.test.ts`, "states every required sentence under the section its heading names", run on the merged sentence list. A new test proves the merge: removing S-56 from a copy of the reference reports `["S-56"]`, and restoring the old S-36 text in a copy reports `["S-36"]`. A new test asserts incident row 13 lists S-55, and fails on a copy where row 13 reads `S-36, S-37`. A per-document uniqueness check fails on a copy of this document with a second S-59. |
| AC-02 | `tests/vh-adlc/check.test.ts`, a new test that the reference's `## Glossary` section contains each glossary row of this document; it fails when either row is deleted from a copy or moved to another section. |
| AC-03 | `tests/vh-adlc/check.test.ts`, the authority tests extended: the one orchestration row contains "under the Close-out rules" and "outside the workstream", and neither the row nor the reference contains "once each is done". The existing "the row check fails when any one write is removed" test stays. |
| AC-04 | `tests/vh-adlc/check.test.ts`, the existing "a package change comes with a version change" test and the manifest checks, run on the feature branch with `origin/main` fetched. The evidence records both manifest versions on the branch and the version `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` returned, and compares them; equal branch and base versions fail AC-04, and a comparison that could not be completed leaves it unverified, because the test returns early when the read fails or the package shows no difference. |

## Tasks

- [x] T1 `tests/vh-adlc/check.test.ts` - `requiredSentences()` merges this document's sentences into the earlier list by ID, with the merge proofs (a copy without S-56 reports `["S-56"]`, a copy with the old S-36 reports `["S-36"]`) and the incident row 13 check; `bun test tests/vh-adlc/check.test.ts -t "workstream orchestration reference"` fails on S-02, S-36, S-54 to S-57, S-59 and row 13 because the reference lacks them (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"` on the feature branch before T2: 6 pass, 4 fail. The sentence check reports S-02, S-36, S-54 to S-57 and S-59 missing, the merge-proof test fails because the reference has no S-56 text, the incident test receives `["S-36", "S-37"]` for row 13, and the rewording check fails because the new sentences are missing as well as S-09.
- [x] T2 `plugins/vh-adlc/references/orchestrate.md` - S-02 and S-36 replaced, S-54 to S-57 and S-59 added under their sections, the explanation that S-56 and S-57 now state removed, incident row 13 reads `S-36, S-55, S-37`; the T1 tests pass (AC-01)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"`: 10 pass, 0 fail. The whole file gives 79 pass and 1 fail, "a package change comes with a version change", which T7 addresses.
- [x] T3 `tests/vh-adlc/check.test.ts` - a check that the reference carries this document's two glossary rows verbatim, failing on a copy without either row; it fails because the rows are missing (AC-02)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "archive rules AC-02"` before T4: 0 pass, 1 fail, expecting the reference to contain the Work finished row.
- [x] T4 `plugins/vh-adlc/references/orchestrate.md` - the Work finished and Taken over rows added to the glossary table; the T3 test passes (AC-02)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"`: 11 pass, 0 fail, including the glossary test from T3 and the earlier nine-row glossary test.
- [x] T5 `tests/vh-adlc/check.test.ts` - the authority tests extended: the one orchestration row contains "under the Close-out rules" and "outside the workstream", and neither the row nor the reference contains "once each is done"; they fail on the current row (AC-03)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "archive rules AC-03"` before T6: 1 pass, 1 fail; the row test expects "under the close-out rules". The reference test passes because T2 already removed the phrase; `grep -c 'once each is done'` counts 1 in `origin/main`'s reference, the defect it guards, and 0 on the branch.
- [x] T6 `plugins/vh-adlc/references/authority.md` - the orchestration row's archive write ends "under the Close-out rules in `references/orchestrate.md`" and its second cell names archiving a session outside the workstream; the T5 tests pass (AC-03)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000`: 82 pass, 1 fail. Both AC-03 tests and the existing row tests pass; the one failure is "a package change comes with a version change", which T7 addresses.
- [x] T7 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json` - both manifests move to the next minor version above `origin/main`'s; "a package change comes with a version change" and the manifest tests pass, and `bun test tests/vh-adlc/check.test.ts` passes in full (AC-04)
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T1 to T7 applied, 83 pass, 0 fail; `bun test tests/vh-adlc/triage/discovery.test.ts --timeout 60000`, 5 pass, 0 fail. The full suite, `caffeinate -dimsu bun test tests/vh-adlc --parallel --timeout 60000` at `e6b430ea` on macOS, gave 4218 pass, 7 skip, 204 fail and 20 errors, against 205 fail and 19 errors for `origin/main` `4f17f9a0` on the same Mac. Compared by name, one failure was not in main's list: a docs-drift concurrency test that timed out after 365 s, and `tests/vh-adlc/docs-drift/native-controller-concurrency.test.ts` passed alone, 1 pass, 0 fail. Linux CI has not run.

- [x] T8 `tests/vh-adlc/check.test.ts` - IDs checked unique within each document before the merge, with a copy of this document holding a second S-59 failing it, and the glossary check limited to the reference's `## Glossary` section, with a copy that moves a row failing it; the merged-list checks fail because the reference still has the earlier S-36, S-45, S-55, S-56, S-57, S-59 and glossary text (AC-01, AC-02)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t "workstream orchestration reference"` before T9: 8 pass, 4 fail. The new uniqueness test passes on both documents, and its copy with a second S-59 reports `["S-59"]`. The sentence check reports S-45, S-36, S-55, S-56, S-57 and S-59 missing; the merge-proof, rewording and glossary tests fail because the reference still holds the earlier text and rows.
- [x] T9 `plugins/vh-adlc/references/orchestrate.md` - S-36, S-45, S-55, S-56, S-57 and S-59 and both glossary rows carry this revision's text; `bun test tests/vh-adlc/check.test.ts --timeout 60000` passes in full, and the evidence names both manifest versions, the `origin/main` version and their comparison (AC-01, AC-02, AC-03, AC-04)
      Evidence: `PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:$PATH" bun test tests/vh-adlc/check.test.ts --timeout 60000` on feat/orchestration-archive-rules with T9 applied (on top of e456afae), macOS, 84 pass, 0 fail; `bun test tests/vh-adlc/triage/discovery.test.ts --timeout 60000`, 5 pass, 0 fail; both manifests on the branch read 0.38.0; `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` at `cdb8f32b`, fetched, read 0.37.2; the branch version equals in both manifests and differs from the base. The pointer sentence under Plugin upgrades that the revised S-45 now states was removed.

## Open Questions

None.

## Deferred

- D-01: A fresh forge read of every archive candidate, with unknown and closed-unmerged cleanup states. From: drift re-review R-5. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/217.
- D-02: Holding archives until the running plugin version is confirmed during a rollout or rollback. From: drift re-review R-5. Verdict: drop, a stale orchestrator already writes nothing, archives included, so a rollout can't trigger an archive on old rules.
- D-03: Archiving with two orchestrators on one host, picks bound to host session IDs, and unclear archive results. From: drift re-review R-5. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/218.
- D-04: A written walkthrough of the incidents as an extra proof of the delivered rules. From: drift re-review R-5. Verdict: drop, the incident table and the checker already tie every incident to the rules that stop it.
- D-05: Checks that both marketplace catalogs deliver the plugin at exactly the next minor version. From: drift re-review R-5. Verdict: drop, CI's version check already fails an unchanged version, and #211 takes the version churn.
- D-06: Rollback and update wording that follows a running session through republishing, client update and a new session. From: drift re-review R-6. Verdict: drop, the stale-session rule already covers a running session through an update or rollback.
- D-07: A must-fail case for an old Close-out sentence left beside its replacement. From: drift re-review R-6. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/219.
- D-08: A glossary check that reads table rows only, with a must-fail case for rows in a code block. From: drift re-review R-6. Verdict: drop, the merged glossary check reads only the reference's Glossary section, where a code block is not expected.
- D-09: The marketplace catalogs, direct-install path and orchestrate skill in `covers`, with the delivery path named. From: drift re-review R-6. Verdict: drop, the document is complete, so covers no longer drives freshness or review scope.
- D-10: When a replacement may start while its paused session can't be archived safely, and whether the batched approval covers a later safe archive. From: drift re-review R-7. Verdict: drop, S-57 already leaves an unsafe archive undone and asks the owner how to proceed.
- D-11: A must-fail case for the old S-45 left beside the amended one. From: drift re-review R-7. Verdict: follow-up https://github.com/michielvha/vh-adlc/issues/219.
- D-12: For a pending or failed session with no worker, the orchestrator's own ledger record that it found no worktree, branch or uncommitted changes standing in for the handoff or state report S-56 asks for. From: R-9 F-01, deferred at acceptance. Verdict: gap https://github.com/michielvha/vh-adlc/issues/216.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-27 | R-1 | spec | `41080f61` | claude-opus-5-5 | procedural | 1 blocking, 3 should-fix, 1 nit |
| 2026-11-27 | R-2 | spec | `b3f58301` | claude-opus-5-5 | procedural | 0 blocking, 2 should-fix, 1 nit |
| 2026-11-27 | R-3 | spec | `53c00e17` | claude-opus-5-5 | procedural | 0 blocking, 1 should-fix, 1 nit |
| 2026-11-27 | R-4 | spec | `0ae4eab6` | claude-opus-5-5 | procedural | clean: 0 blocking, 0 should-fix, 1 nit left unapplied under the nit rule |
| 2026-11-27 | R-4 | spec | `0ae4eab6` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-5 | spec | `bcdc2ea3` | gpt-6.2-sol | procedural | drift re-review: 1 blocking, 11 should-fix, 3 nit |
| 2026-11-28 | R-6 | spec | `e23b29e8` | gpt-6.2-sol | procedural | drift follow-up: 2 blocking, 6 should-fix, 3 nit; convergence trigger fired, stopped for the owner |
| 2026-11-28 | R-7 | spec | `9940c726` | gpt-6.2-sol | procedural | after the narrowing: 2 blocking, 5 should-fix, 1 nit; stopped, no further revision without a decision |
| 2026-11-28 | R-8 | spec | `c0d460c3` | gpt-6.2-sol | procedural | 2 blocking, 4 should-fix, 1 nit; F-01 traces to the R-7 revision, F-02 to the pending-or-failed exception the earlier rules already had |
| 2026-11-28 | R-9 | spec | `c82dd924` | claude-opus-5-5 | procedural | gating pass on the host route, directed by the orchestrator under the owner's delegation (ledger #179) after Codex passes R-5 to R-8 kept raising new edge cases; clean: 0 blocking, 1 should-fix, 2 nit |
| 2026-11-28 | R-9 | spec | `c82dd924` | n/a | n/a | accepted by owner |
| 2026-11-28 | R-10 | spec | `2b6b30d6` | gpt-6.2-sol | procedural | drift re-review after merging main (docs 1fbe501): 3 blocking, 4 should-fix, 2 nit; none traces to the drift |
| 2026-11-28 | R-11 | spec | `d2533d6d` | claude-opus-5-5 | procedural | gating pass on the host route under the owner's delegation to the orchestrator (ledger #179), because R-10 blocked only on new edge cases and deferred items; clean: NO FINDINGS; the R-9 acceptance stands with the baseline unchanged |
| 2026-11-28 | R-12 | spec | `22c2bb6c` | gpt-6.2-sol | procedural | drift re-review after merging main again (manifests only): 2 blocking, 0 should-fix, 0 nit; repeats R-10 F-01 and F-02 |
| 2026-11-28 | R-13 | spec | `564ac7ae` | claude-opus-5-5 | procedural | gating pass on the host route under the owner's delegation to the orchestrator (ledger #179), because R-12 repeated R-10's edge cases; clean: 0 blocking, 0 should-fix, 1 nit left unapplied under the nit rule; the R-9 acceptance stands with the baseline unchanged |
| 2026-11-28 | R-14 | implementation | `8b0995e8` | gpt-6.2-sol | procedural | AC-01 to AC-04 met; F-01 (blocking) and F-02 repeat R-10's spec edge cases, F-03 asks for an owner summary refresh |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Design, Required sentences (S-36, S-56, S-57 and the paragraph on S-45 and `orchestrate.md:170-172`); Design, Glossary ("Taken over"); Context, Owner summary ("Taken over means another session carries the feature on"); frontmatter goal
EVIDENCE: S-45 stays unchanged and says "archive each paused session as soon as its report is in the workstream ledger, before its replacement starts" (`docs/specs/workstream-orchestration.md:429`). The glossary defines Taken over as "Another session carries a sub-session's feature on", and S-56 only applies "when another session takes a sub-session's feature over". Before its replacement starts, no other session carries the feature, so a paused session archived under S-45 is not taken over by this document's own definition. New S-36 also drops the old "Apart from paused sessions" exception (`orchestrate.md:200`). The design then deletes the only text that protects paused sessions without that condition, `orchestrate.md:170-172` ("Archive a paused session only in a way that keeps its worktree, branch and uncommitted changes for its replacement ... Where the host's archive action would remove the worktree, ask the owner before archiving it"). That is the case issue #166 exists for: "Under Q28 a paused session may be archived before its replacement starts. If the host's archive action removes the session's worktree, the replacement loses the claimed feature's uncommitted changes." S-56 also asks for a "handoff, naming its worktree", while paused sessions only send a state "report" (S-30, S-44, S-45). Read literally, S-56 and S-57 do not cover the S-45 archive, so the worktree safeguard no longer applies to the case where uncommitted changes can be lost. The Design sentence "S-56 and S-57 add the conditions every taken-over session meets" does not close this gap, because the paused session is not yet taken over.
PROPOSAL: Make the Taken over term and S-56/S-57 cover a session whose replacement is approved or recorded in the ledger but not yet started (for example "is being or has been replaced"), and accept the paused session's ledger report as its handoff. Or keep a required sentence under Plugin upgrades that applies the worktree, branch and uncommitted-changes safeguard and the ask-first rule to every paused session S-45 archives. Then say in S-36 how the S-45 archive fits the two ways a session ends.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Required sentences (S-55, S-59); Design, How the rules read together ("Cleanup listing"); Context, Owner summary (cleanup paragraph); frontmatter goal
EVIDENCE: S-59: "When the owner asks to clean up sessions in general, list every candidate with its work state (PR merged, PR open, waiting on the owner, or nothing to merge) and archive only the ones the owner picks." S-55 allows archiving a finished sub-session "only once the forge CLI shows its work item merged, or ... its issue closed, or the owner has said the work is abandoned". The design does not say which rule wins when the owner picks a workstream sub-session listed as "PR open" in a general cleanup. One implementer will archive it on the pick. Another will treat the pick as not enough under S-55 and refuse, or treat the pick as abandonment. The 2026-11-27 incident in #180 started with exactly this kind of request ("the owner said to archive sessions that were no longer used"). The goal decides the answer: a sub-session is archived only when its work is finished or it has been taken over.
PROPOSAL: Add to S-59, or to a new sentence, that S-55 and S-56 still govern the workstream's own sub-sessions in a cleanup listing, so an owner pick of an open one is not an archive approval unless the owner says the work is abandoned. Change the Cleanup listing bullet and the Owner summary to match.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design, Required sentences (S-36, S-55); Scope, Out of scope (the incident table bullet)
EVIDENCE: Incident 13 in the reference reads "A session was archived while still cleaning up, and handoff files in `/tmp` were swept away. | S-36, S-37" (`plugins/vh-adlc/references/orchestrate.md:242`). The earlier feature built that table so that "a later change that drops a rule shows which incident returns" (`docs/specs/workstream-orchestration.md:485-487`). This document replaces S-36 with "A sub-session ends in one of two ways, and each has its own archive rule: work finished, or taken over." and moves "only after it has confirmed its cleanup finished" into S-55. Incident 13 would then cite a sentence that no longer holds the rule that stops it. The test only checks that the cited IDs exist (`tests/vh-adlc/check.test.ts:615-623`), so it stays green. Scope rules out a new incident row but says nothing about rewriting row 13's rule IDs.
PROPOSAL: Add to Scope and Design that incident 13's Rules cell changes to name S-55 (with S-36 if wanted) and S-37, and add that to AC-01 or its Test Plan row, for example by asserting row 13 names S-55.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Acceptance Criteria (AC-04); Test Plan (AC-04 row)
EVIDENCE: AC-04 requires "one minor version above the version on the default branch when the feature branch is cut". The named proof, "a package change comes with a version change", only asserts `expect(now.version).not.toBe(JSON.parse(base.out).version)` (`tests/vh-adlc/check.test.ts:226-233`). The manifest test asserts the two manifests are equal (`tests/vh-adlc/check.test.ts:169-180`). A patch bump to 0.33.1 or a jump to 1.0.0 passes both, so the proof can pass on a wrong implementation.
PROPOSAL: Add a check, a test or a written procedure, that compares the version with the one on `origin/main` and asserts the minor is one higher and the patch is 0. Or loosen AC-04 to what the existing test proves.

FINDING: F-05
KIND: judgement
SEVERITY: nit
WHERE: Design, Required sentences (S-36, S-58); Design, How the rules read together ("Pending and failed sessions")
EVIDENCE: S-36 says "A sub-session ends in one of two ways", but S-58 adds a third: "A pending or failed session that the owner approves ending is archived under that approval." The old S-36 stated that exception inside the same sentence ("Apart from ... pending or failed sessions the owner approves ending"). The new S-36 leaves it out, so a reader of S-36 alone sees exactly two cases.
PROPOSAL: Word S-36 so that it names the owner-approved ending of a pending or failed session as an exception, for example "Apart from pending or failed sessions the owner approves ending, a sub-session ends in one of two ways ...".

### R-2

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Required sentences (S-56, S-36, and the paragraph on S-45 "has an approved replacement"); Design, Glossary ("Taken over"); Context, Owner summary ("or is approved to"); frontmatter goal ("takes or is approved to take")
EVIDENCE: This revision widened Taken over in response to R-1 F-01. S-56 now reads "when another session takes, or is approved to take, a sub-session's feature over, the old session may be archived before the merge", and the glossary row reads "Another session carries a sub-session's feature on, or is approved to". Neither says who approves. The owner's answer on #180 limited the case to "when another session takes over the feature ... allowed only after the handoff is recorded". The reference lets the orchestrator decide alone on "sequencing, batch membership" (`plugins/vh-adlc/references/orchestrate.md:27`), and replacements go through the orchestrator's own admission (S-53, `orchestrate.md:174`). So an orchestrator can read its own plan to start or resume a replacement as the approval, and archive a stale or resumed session with open work before any replacement exists. That is the harm in the 2026-11-27 incident: the owner loses the sidebar entry for open work, and archiving cannot be undone. Only the Owner summary ties the approval to "the batched approval" (S-45). S-56 and the glossary row, which are what the reference carries, do not.
PROPOSAL: Name the approver in S-56 and the glossary row, for example "or the owner has approved it to take", or limit the "approved" case to a paused session archived under S-45's batched owner approval. Change the goal and the Owner summary to the same wording.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Required sentences (S-59, S-55); Design, How the rules read together ("Cleanup listing" and "Owner abandonment"); Context, Owner summary (cleanup paragraph: "for an open one, the orchestrator asks the owner whether the work is abandoned before archiving it")
EVIDENCE: The fix for R-1 F-02 put the decisive behavior only in Design prose and the Owner summary: "a pick of an open one is not an archive approval, so the orchestrator asks the owner whether its work is abandoned, and archives it only on that answer." The reference carries only S-59: "a picked workstream sub-session is still archived only when its work is finished or it is taken over". Work finished includes "the owner has said the work is abandoned" (S-55). No required sentence says that a pick is not such a statement, or that the orchestrator asks. The Owner abandonment bullet, which requires a dated recorded answer (`orchestrate.md:142`), is not a required sentence either. Suppose an owner in a general cleanup picks a sub-session listed as "PR open". One orchestrator reads the pick as "the owner has said the work is abandoned" and archives it. Another refuses silently. Neither asks, which is what the Owner summary promises. The incident began with this kind of request.
PROPOSAL: Extend S-59, or add a sentence, so that the owner's pick is not a statement that the work is abandoned. For a picked open sub-session, the orchestrator asks the owner whether its work is abandoned, records the dated answer, and archives it only on that answer.

FINDING: F-03
KIND: judgement
SEVERITY: nit
WHERE: Design, Required sentences (S-36, S-02); Design, How the rules read together ("Pending and failed sessions"); Context, Owner summary ("Pending or failed sessions the owner approves ending stay an exception, as before")
EVIDENCE: This revision dropped S-58 ("A pending or failed session that the owner approves ending is archived under that approval"). New S-36 now only exempts these sessions: "Apart from pending or failed sessions the owner approves ending, a sub-session ends in one of two ways, and each has its own archive rule". New S-02 grants archiving "under the Close-out rules", and no Close-out rule now states how such a session is archived. Design says "S-36 keeps the exception the old S-36 opened with". That is true of the wording, but the exception now sits next to a grant that points to rules that are silent on it.
PROPOSAL: Close S-36 with the archive rule for the exception, for example "; a pending or failed session the owner approves ending is archived under that approval".

### R-3

FINDING: F-01
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Required sentences (S-59, with S-56 and S-36); Design, Glossary ("Taken over": "The old session's work stays open until its work item is merged"); Design, How the rules read together ("Cleanup listing": "a pick of an open one is not an archive approval, so the orchestrator asks the owner whether its work is abandoned"); Context, Owner summary (cleanup paragraph: "for an open one, the orchestrator asks the owner, records the dated answer, and archives it only if the answer is that the work is abandoned")
EVIDENCE: This revision extended S-59 in response to R-2 F-02. S-59 now reads "a picked workstream sub-session is still archived only when its work is finished or it is taken over, and the pick is not a statement that its work is abandoned: for a picked sub-session whose work is open, ask the owner whether it is abandoned, record the dated answer, and archive it only on that answer." The glossary row for Taken over says the old session's work "stays open until its work item is merged", and S-56 lets a taken-over session be archived "before the merge". So a taken-over sub-session that the owner picks in a general cleanup is both archivable under the first clause of S-59 and S-56, and an open-work sub-session that the second clause of S-59 lets the orchestrator archive "only on that answer". The honest answer for a session whose feature a replacement carries on is "not abandoned", so a literal reader can never archive it from the cleanup list, though S-56 allows it without any pick. Another reader applies S-56 and archives it. The harm statement names this exact situation ("whenever an orchestrator cleans up after an environment loss or a replacement"), so two careful implementers would behave in ways the owner notices: one asks a misleading abandonment question and keeps the session, the other archives it.
PROPOSAL: Limit the abandonment question in S-59 to a picked sub-session whose work is open and that is not taken over (for example "for a picked sub-session whose work is open and that no other session has taken over"), and word the Cleanup listing bullet and the Owner summary to match.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Design, Required sentences (paragraph after the list: "A paused session S-45 archives has the owner's batched approval of its replacement"); Context, Owner summary ("A paused session archived under the owner's batched approval before its replacement starts counts as taken over"); frontmatter goal ("or the owner has approved its replacement")
EVIDENCE: This revision changed the paragraph from "has an approved replacement" to "has the owner's batched approval of its replacement". S-45 is an approval of archiving, not of replacement: "Archiving paused sessions, and a replaced stale orchestrator, needs the owner's approval, asked for in one batch" (`plugins/vh-adlc/references/orchestrate.md:168`). Replacing paused sessions is the orchestrator's step under S-30 ("replace the paused sessions once, when the release they wait for has landed", `orchestrate.md:160`), and the owner's part is the handoff "in its own session" after the replacement starts (`orchestrate.md:164`). The Owner summary itself says "the orchestrator's own plan to replace a session is not that approval". S-36 already states outright that "a paused session archived before its replacement starts is taken over", so the S-45 case does not depend on this claim and nothing built changes, but the paragraph misstates what S-45 approves.
PROPOSAL: Say the paused session S-45 archives is taken over because S-36 says so and its archive has the owner's batched approval, rather than calling that approval an approval of its replacement.

### R-4

FINDING: F-01
KIND: judgement
SEVERITY: nit
WHERE: Design, Required sentences (S-59: "for a picked sub-session whose work is open and that no other session has taken over"); Design, How the rules read together ("Cleanup listing": "a pick of an open one that nobody has taken over"); Context, Owner summary (cleanup paragraph: "for an open one that nobody has taken over"); Design, Glossary ("Taken over": "or the owner has approved one to")
EVIDENCE: This revision added the "not taken over" condition in response to R-3 F-01. The glossary term Taken over, and S-56 and S-36, also count as taken over a session whose replacement the owner has approved but has not started yet: "Another session carries a sub-session's feature on, or the owner has approved one to". S-59 and the two prose places word the condition as "no other session has taken over" and "nobody has taken over". Read literally, that phrasing leaves out the approved-but-not-started case. So if the owner picks such a session in a general cleanup, one reader asks the abandonment question and another archives it under S-56. The path is rare: a general cleanup that falls while a replacement is approved but not yet started. The harm is one misleading question, so this is a nit.
PROPOSAL: Use the glossary term itself in S-59, for example "for a picked sub-session whose work is open and that is not taken over", and use the same wording in the Cleanup listing bullet and the Owner summary.

### R-5

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary (worktree safeguard). Scope, Out of scope (host archive action). Design, Required sentences (S-56, S-57 and the S-45 explanation).
EVIDENCE: S-56 makes preservation mandatory. S-57 says to ask before using an archive action that would remove the worktree, and Scope says the rule “only decides when to ask the owner.” An orchestrator can read that as permission to proceed after the owner approves the archive, even with uncommitted changes still in the worktree. The repository requires separate approval for destructive operations (`plugins/vh-adlc/references/authority.md:32`), and the pinned delivery convention permits worktree removal only at the owner's request and when the tree is clean. The owner explicitly required the takeover to keep the worktree, branch and uncommitted changes. [Owner decision on #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213799472)
PROPOSAL: State that the orchestrator leaves the session unarchived when it cannot establish that the host action preserves the worktree, branch and uncommitted changes. Ask the owner how to proceed while keeping that safeguard in force.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (taken over). Design, Glossary (Taken over) and Required sentences (S-36, S-56 and the S-45 explanation).
EVIDENCE: The R-3 revision clarified that S-45's batched approval covers archiving. S-36 classifies a paused session archived before its replacement starts as taken over, but S-56 opens with two different triggers, an actual takeover or owner approval of the replacement. Under the recorded Q28 decision, the owner can approve the archive before the replacement starts and give the feature handoff after it starts (`docs/specs/workstream-orchestration.md:179`; `plugins/vh-adlc/references/orchestrate.md:168-175`). The explanation says S-56 applies then, while its operative sentence still reads as if a second approval is needed. Paused sessions can hold the slots their replacements need.
PROPOSAL: Make S-56 apply to every session classified as taken over, including the explicit S-45 case. Keep the batched archive approval and the receiving session's owner handoff distinct.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (pending or failed sessions and general cleanup). Design, Required sentences (S-36 and S-59) and How the rules read together (Pending and failed sessions and Cleanup listing).
EVIDENCE: S-36 allows archiving a pending or failed sub-session under the owner's approval to end it. S-59 says a picked workstream sub-session may be archived only when its work is finished or taken over. During general cleanup the owner can pick a failed session and explicitly approve ending that session while leaving its feature open. S-36 permits the archive and S-59 bars it or prompts an abandonment question that the owner has no reason to answer yes.
PROPOSAL: Carry the S-36 exception into S-59 and the summary. Require the owner to approve ending the exact pending or failed session while keeping the work item open unless it independently meets a finish condition.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (forge check). Scope, Out of scope (merge-state checker). Design, Glossary (Work finished), Required sentences (S-55), and How the rules read together (Forge read and Cleanup listing).
EVIDENCE: The existing status pass checks recorded blockers (`plugins/vh-adlc/references/orchestrate.md:130-134`). It does not already read the forge state of every archive candidate. Design calls for reading the PR recorded in the ledger, but S-55 does not say how to tie a result to the candidate when the ledger has no current PR. A closed issue with unpublished changes and no PR is not the no-merge case the owner approved. S-59 also lists four work states with no accurate label for a failed read or a PR closed without merging. [Owner decision on #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213902293)
PROPOSAL: Require a forge read for the candidate's current work item before using the finished rule. Carry unknown and closed-unmerged into cleanup reporting, and require an established no-merge work item before treating issue closure as finish evidence.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Design, Glossary (Work finished and Taken over) and How the rules read together (Forge read, Owner abandonment and Taken over is not finished). Acceptance Criteria (AC-02).
EVIDENCE: The Taken over glossary row says the work stays open until merged, and Design says the ledger keeps it until it is merged. The Work finished rule also applies when the owner abandons it or when a work item with nothing to merge has its issue closed. A taken-over investigation can meet the approved finish rule and still remain open in the ledger under the takeover rule.
PROPOSAL: Say that takeover itself keeps the work item open and transfers it to the replacement. Close it when it meets any of the existing finish conditions.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Design, Upgrade, rollback and concurrency.
EVIDENCE: The claim that an older session writes nothing after the release assumes that the host reports an installed version and that the orchestrator has checked it. `plugins/vh-adlc/scripts/loop/plugin-version.ts:42-56` returns `stale: false` when it cannot find an installed version. I observed that result with an empty install-record location in a temporary copy. The orchestrator checks at startup and at the start of each status pass, so even a host with an install record can update after that check and before an archive (`plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md:24-29`; `plugins/vh-adlc/references/orchestrate.md:110-112`).
PROPOSAL: Define when archiving is enabled during rollout and rollback. Require a confirmed running version before archive activity resumes, including an explicit restart on hosts where stale detection cannot establish it.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (general cleanup). Design, Required sentences (S-55, S-56 and S-59), How the rules read together (Cleanup listing), and Upgrade, rollback and concurrency.
EVIDENCE: The claim that two orchestrators never archive the same session does not follow from S-49. The existing procedure allows an owner-approved second orchestrator on the same host (`plugins/vh-adlc/references/orchestrate.md:88-91`), and a general cleanup list can include sessions from both workstreams. A cleanup pick can therefore arrive after another orchestrator archives the listed session. The design also gives no rule for an archive request that times out after the host applied it.
PROPOSAL: Bind picks and retries to the exact host session ID. Check that session's current state and archive eligibility immediately before acting, and re-read the host state after an ambiguous result before trying again.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers. Scope (required-sentence and glossary checks). Design, Required sentences, Test changes, and Upgrade, rollback and concurrency. Test Plan (AC-01).
EVIDENCE: `tests/vh-adlc/check.test.ts:509-510,535-543` directly reads `docs/specs/workstream-orchestration.md` as an input, but `covers` omits it. The upgrade guarantee also depends on `references/loop-settings.md` and `scripts/loop/plugin-version.ts`, which are absent. A default-branch change limited to these paths will not trigger covered drift (`internal/fresh/fresh.go:165-191`).
PROPOSAL: Add the imported document and the files that govern the archive rule's version check to `covers`. Coverage does not authorize editing those files.

FINDING: F-09
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test changes. Acceptance Criteria (AC-01 and AC-02). Test Plan (AC-01 and AC-02). Tasks (T1 and T3).
EVIDENCE: `tests/vh-adlc/check.test.ts:535-543,604-607` checks IDs after the merge has overwritten duplicates. Adding a second S-59 with conflicting instructions to a temporary copy of the spec still gave 15 passes in `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t 'workstream orchestration'`. Moving both new glossary rows from Glossary to Incidents in another copy also left all 15 checks green. The AC-02 check searches the entire reference (`tests/vh-adlc/check.test.ts:649-655`).
PROPOSAL: Check IDs for uniqueness within each source before applying intentional replacements across sources. Require both glossary rows inside `## Glossary` and add the duplicate-ID and misplaced-row cases to the Test Plan.

FINDING: F-10
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Design, Test changes. Acceptance Criteria (AC-01 through AC-03). Test Plan (AC-01 through AC-03).
EVIDENCE: Every listed proof can pass while the reference gives conflicting instructions about when to archive. The 15 orchestration checks passed at the export, including the checks for the worktree rules and cleanup language. None exercises the interaction between a paused archive before replacement, a destructive host action, or an owner pick of a session with open work. The original orchestration Test Plan already uses a written incident walkthrough for this kind of policy (`docs/specs/workstream-orchestration.md:565-569`).
PROPOSAL: Add a written walkthrough of the rules as delivered, with expected archive or wait decisions for the #180 incident, the #166 worktree case, and the existing owner-approved pending or failed exception. Use the published reference and authority row as the inputs.

FINDING: F-11
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (minor version). Scope, In scope (both manifests). Design, Test changes and Upgrade, rollback and concurrency. Acceptance Criteria (AC-04). Test Plan (AC-04). Tasks (T7).
EVIDENCE: Scope still requires a minor increment, but AC-04 only requires a difference and its version test returns early if it cannot read `origin/main` (`tests/vh-adlc/check.test.ts:226-233`). The target manifests both read `0.35.0`, and the manifest at the cited `d0deac94` base reads `0.34.0`, but the same proof would accept a patch bump. Design also omits the marketplace delivery path. Both catalogs source the plugin from this repository, while the Go release has its own version sequence (`docs/reference/marketplace.md:13-21`; `docs/internal/releasing.md:43-45`). The pinned delivery convention requires a check of the actual artifact path before merge.
PROPOSAL: Specify how both marketplace catalogs deliver the plugin and verify in the candidate package that each resolves the new reference and the same next-minor version. Make missing default-branch evidence a failed or unverified check.

FINDING: F-12
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (validation and acceptance) and Background (rules and versions). Frontmatter status description. Acceptance Criteria and Tasks (evidence).
EVIDENCE: The summary says the implementation does not exist and no Test Plan check has run. The reviewed export contains the new rules, checker and manifests, and I ran the 15 orchestration checks successfully in an unchanged temporary copy. The Background also presents the old rule and `0.33.0` as current while citing paths in the reviewed tree that now show the new rules and `0.35.0`.
PROPOSAL: Date the Background observations and cite the baseline where they were measured. Update the owner summary to reflect the implemented state, the evidence and its limits, and the pending review and CI work.

FINDING: F-13
KIND: factual
SEVERITY: nit
WHERE: Context, Background (harm and simplest alternative).
EVIDENCE: The harm paragraph describes the chosen rule text and forge check. It does not name a simpler rejected option or explain why it would leave the problem open. The document is past draft.
PROPOSAL: Record why keeping the session's “done” report and limiting cleanup to the workstream would still allow a workstream session with open work to disappear from the app.

FINDING: F-14
KIND: factual
SEVERITY: nit
WHERE: Design, Test changes. Acceptance Criteria (AC-03). Test Plan (AC-03). Tasks (T5).
EVIDENCE: The AC-03 free-text row is unchanged from the clean R-4 pass, and no R-4 finding names it. In a temporary copy I changed the authority row to say that archiving a session outside the workstream “needs no owner pick.” The same 15 orchestration checks passed because the required fragments were still present (`tests/vh-adlc/check.test.ts:726-735`). This finding only widens the previously reviewed pattern to catch another wrong output.
PROPOSAL: Add the inverted owner-pick sentence as a must-fail example for the authority check.

FINDING: F-15
KIND: judgement
SEVERITY: nit
WHERE: Context, Owner summary (cleanup paragraph). Design, Glossary (Taken over), Required sentences (S-36, S-56 and S-59), and How the rules read together (Cleanup listing).
EVIDENCE: The wording left for implementation in R-4 is still in the shipped reference at `plugins/vh-adlc/references/orchestrate.md:211`. “No other session has taken over” can describe an approved replacement that has yet to start, even though the glossary counts the original session as taken over. A cleanup pick in that interval can trigger an unnecessary abandonment question. [Owner acceptance on #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7217295952)
PROPOSAL: Use the defined term Taken over for the cleanup decision in each location.

### R-6

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary (paused sessions and worktree preservation). Scope, In scope (required sentences) and Out of scope (host archive action). Design, Glossary (Taken over) and Required sentences (S-36, S-56, S-57 and S-45). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).
EVIDENCE: This revision tells the orchestrator to leave the session unarchived under S-57 but expressly keeps S-45 unchanged. S-45 directs the orchestrator to archive an approved paused session "as soon as its report is in the workstream ledger, before its replacement starts" (`docs/specs/workstream-orchestration.md:429`, `plugins/vh-adlc/references/orchestrate.md:172`). The reference's cross-reference applies both instructions to the same session. When the report is recorded and the host would remove a dirty worktree, one instruction says to archive immediately and the other says to wait. Acting on S-45 can destroy uncommitted work. S-57 also makes its uncertainty check explicit for the worktree alone, though S-56 requires preserving the branch and uncommitted changes too.
PROPOSAL: Amend S-45 through this document so that batched approval permits archiving a paused session only after the ledger and preservation checks pass. Apply S-57 whenever preservation of the worktree, branch or uncommitted changes cannot be established.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope (R-5 F-04 stated limit). Frontmatter goal. Context, Owner summary (Work finished). Design, Glossary (Work finished), Required sentences (S-55 and S-59), and How the rules read together (Forge read and Taken over is not finished).
EVIDENCE: The new Scope limit says that "a closed issue with unpublished work is the risk the owner accepted under Q1". Q1 accepts mistaken issue closure for work with nothing to merge, such as an investigation. Unpublished changes may still need to be merged. Using issue closure as proof in that case can make the same open work disappear from the app that this feature is meant to protect. [Owner answer to Q1](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213902293)
PROPOSAL: Keep the stated limit on fresh reads and extra cleanup states. Say that the orchestrator must establish that the item has nothing to merge before using issue closure as finish evidence.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (pending or failed sessions and general cleanup). Design, Required sentences (S-36 and S-59) and How the rules read together (Pending and failed sessions and Cleanup listing).
EVIDENCE: This revision adds the pending or failed exception to the first part of S-59. Its last clause still requires an abandonment answer for any picked sub-session whose work is open and that is not taken over. A failed session the owner expressly approves ending while its feature stays open meets both clauses. S-36 permits archiving it, while the final clause of S-59 can leave it unarchived or elicit an abandonment decision the owner never intended to make.
PROPOSAL: Limit the abandonment question to picked workstream sub-sessions with open work that qualify for neither takeover nor the approved pending or failed exception. Say that ending a pending or failed session leaves its work item open unless it independently meets a finish condition.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Scope (R-5 F-06 stated limit). Design, Upgrade, rollback and concurrency.
EVIDENCE: The new Scope text says "a stale orchestrator follows the earlier rules until it is replaced". The existing rules at `plugins/vh-adlc/references/orchestrate.md:112,164-170` require an orchestrator that detects staleness to stop writing before doing anything else. An older running version and detected staleness are different conditions. Design also calls a source revert a rollback, but a running session keeps the plugin it loaded, and the documented update procedures include refreshing or reinstalling the plugin and starting a new session (`plugins/vh-adlc/references/loop-settings.md:124-127`, `docs/user-guides/managing-plugins.md:5-35`).
PROPOSAL: Distinguish an older session that has yet to detect an update from an orchestrator that must stop after detecting staleness. Describe rollback through the running session, including publishing the reverted package, updating the client and starting a new session.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Scope, In scope (required sentences and checker). Design, Required sentences (S-57) and Test changes. Acceptance Criteria and Test Plan (AC-01). Tasks (T8 and T9).
EVIDENCE: AC-01's proof checks for the presence of the required text. T8's new uniqueness check is limited to the source documents. In a scratch copy with the revised S-56, S-57 and S-59 installed, I left the old ask-first S-57 paragraph in Close-out beside the new leave-unarchived rule. `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t 'workstream orchestration'` reported 15 passes. The planned checks can still pass with the conflicting instruction that prompted this revision.
PROPOSAL: Require replacement of the old Close-out instructions in AC-01. Add a must-fail example that leaves the old ask-first S-57 paragraph beside the revised rule.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, In scope (glossary and checker). Design, Glossary and Test changes. Acceptance Criteria and Test Plan (AC-02). Tasks (T8 and T9).
EVIDENCE: Design requires both definitions as rows of the glossary table. The revised AC-02 proof checks that the row text occurs inside `## Glossary` and tests moving it to another section. I put both revised rows in a fenced text block inside `## Glossary` in a scratch copy. The orchestration checks gave 15 passes. The proposed section restriction still sees both strings, even though neither is a table row.
PROPOSAL: Check membership in the glossary table itself. Add a must-fail example with the two verbatim lines in a code block under the same heading.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Design, Test changes (version comparison). Acceptance Criteria and Test Plan (AC-04). Tasks (T7 and T9).
EVIDENCE: The cited check returns early when `git show origin/main:plugins/vh-adlc/.claude-plugin/plugin.json` fails (`tests/vh-adlc/check.test.ts:226-233`). I ran the named Bun test in a scratch repository without an `origin/main` ref and observed one pass with no assertions. Manifest agreement and a green run in that state cannot establish the default-branch comparison required by AC-04.
PROPOSAL: Require evidence of a successful read of the default-branch manifest and a comparison against that value. Treat an unavailable base as unverified for AC-04.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter covers. Context, Owner summary (plugin release). Scope, In scope (plugin manifests). Design, Upgrade, rollback and concurrency.
EVIDENCE: The pinned `conventions/delivery.md:111-118` requires the document to name the affected artifacts and their publishing paths. Design names a plugin release but leaves out how the package reaches clients. Both marketplace catalogs point to `plugins/vh-adlc`. Antigravity also installs that directory directly from `main` (`.agents/plugins/marketplace.json:18-21`, `.claude-plugin/marketplace.json:18-19`, `docs/get-started/installation.md:98-106`). The catalogs and the skill that loads the reference are absent from `covers`, so changes to those paths can escape the feature's drift check (`internal/fresh/fresh.go:165-189`).
PROPOSAL: Name the shared source package and its catalog and direct-install paths. Add the two catalogs and the orchestration skill to `covers` because they determine whether clients load the revised rules.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (incident and old grant) and Background (rejected alternative and baseline grant).
EVIDENCE: The new rejected-alternative paragraph counts two archived open-PR sessions as workstream members. The ledger marks SEO #76 as outside the workstream and says another harness owns it. The old grant also expressly covered only the workstream's sub-sessions (`plugins/vh-adlc/references/orchestrate.md:29` at `4f17f9a0`), so the Owner summary overstates what that grant allowed when it attributes all three archives to it. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Use blog visual reading as the example that the narrower change would still allow. Describe the outside-workstream archives separately from the early archive allowed by the old finish rule.

FINDING: F-10
KIND: factual
SEVERITY: nit
WHERE: Context, Owner summary (validation and version) and Background (main release). Tasks (T7 evidence).
EVIDENCE: The revised summary says the full suite matched main's macOS failures. T7 records one additional timeout in the feature suite and a pass in a separate run of that test. Background also credits `d0deac94` with releasing 0.34.0, but both manifests changed to 0.34.0 in `d57e27ac`. The later `d0deac94` is the base that already carried that version. [0.34.0 manifest change](https://github.com/michielvha/vh-adlc/commit/d57e27ac551b07dad02193019e9e6e534f70cd8e), [Later main base](https://github.com/michielvha/vh-adlc/commit/d0deac947b0a4c332783eccb37da2cd4adc8d8e6)
PROPOSAL: Qualify the macOS comparison with the extra timeout and its separate rerun. Cite `d57e27ac` for the version change and `d0deac94` for the rebase comparison.

FINDING: F-11
KIND: factual
SEVERITY: nit
WHERE: Scope (R-5 F-07 stated limit). Design, Upgrade, rollback and concurrency.
EVIDENCE: The new Scope line lists the second-orchestrator, session-ID and unclear-result cases but gives no reason for the limit. The pinned feature-document convention requires a reason on the Scope line. The ledger already records the reason for the cut. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Add the recorded reason that these mechanisms go beyond the accepted scope.

### R-7

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary (takeover and pending or failed sessions). Scope, Out of scope (host archive action). Design, Glossary (Taken over), Required sentences (S-36, S-45, S-56, S-57 and S-59), and How the rules read together (Pending and failed sessions and Cleanup listing). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).
EVIDENCE: A failed session can still have a dirty worktree and an owner-approved replacement. The existing procedure allows the owner to approve recreating a failed session (`plugins/vh-adlc/references/orchestrate.md:82`). The revised S-59 allows archiving it under approval to end the session, and S-36 puts that route outside the two Close-out rules. The same session qualifies as taken over under the glossary, so S-56 and S-57 require it to stay unarchived if preservation is uncertain. Following the exception can destroy the uncommitted changes the replacement needs. [Issue #166](https://github.com/michielvha/vh-adlc/issues/166)
PROPOSAL: Make S-36 and S-59 say that approval to end a pending or failed session leaves the takeover safeguards in force whenever its work is being handed over. Apply the same rule in the owner summary and cleanup explanation.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Scope (R-5 F-04 stated limit). Frontmatter goal. Context, Owner summary (Work finished). Design, Glossary (Work finished and Taken over), Required sentences (S-55 and S-59), and How the rules read together (Forge read, Taken over is not finished and Cleanup listing). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).
EVIDENCE: The revision says that “issue closure counts only for work the ledger shows has nothing to merge,” but leaves that condition out of S-55 and the glossary text that reaches the orchestrator. T9 leaves the shipped S-55 unchanged. The reference and checker can therefore satisfy AC-01 while the orchestrator still treats an absent PR as evidence that a closed issue has nothing to merge. Q1's accepted risk applies to work that actually has nothing to merge. [Owner answer to Q1](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213902293)
PROPOSAL: Put the ledger condition in S-55 so the existing required-sentence check enforces it. Keep the session open when the ledger lacks evidence that the item has nothing to merge.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Scope, In scope (required sentences and checker). Design, Required sentences (S-45 and its explanation) and Test changes. Acceptance Criteria and Test Plan (AC-01). Tasks (T8 and T9).
EVIDENCE: This revision adds S-45 to the replacements. In a scratch copy with the revised required sentences installed, all four selected AC-01 checks passed both with the old S-45 removed and with it left beside the new one under Plugin upgrades. `tests/vh-adlc/check.test.ts:571-574` checks for presence, and T8's uniqueness check applies only to the source documents. The old S-45 can still direct immediate archive of a paused session whose worktree the host would delete.
PROPOSAL: Make the AC-01 proof fail when the old Plugin upgrades instruction remains beside the amended S-45.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary (paused sessions). Scope, Out of scope (host archive action). Design, Glossary (Taken over) and Required sentences (S-45, S-36, S-56 and S-57, and the S-45 explanation). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).
EVIDENCE: The revised S-45 makes a paused archive conditional but keeps “before its replacement starts.” If the host cannot archive safely and admission has a spare slot, S-53 allows the replacement to start. When the owner later identifies a safe archive action, S-56 allows it but S-45 still puts it before a start that already happened. The reference's upgrade explanation also assumes paused sessions will free their slots for replacements (`plugins/vh-adlc/references/orchestrate.md:177-182`).
PROPOSAL: State when a replacement may start while the paused session remains unarchived, and whether the batched approval can be used for a later safe archive. Keep the existing admission limits in both cases.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (Work finished and general cleanup). Design, Glossary (Work finished), Required sentences (S-36, S-55 and S-59), and How the rules read together (Owner abandonment, Pending and failed sessions and Cleanup listing).
EVIDENCE: The new S-59 exempts an approved pending or failed session from the abandonment question, but the Cleanup listing explanation still directs the orchestrator to ask that question for a picked open session whenever it is not taken over. The Owner summary also says that ending such a session always leaves the item open, while Design allows it to finish independently. The frontmatter goal omits the approved ending route and describes finish evidence as forge-only, although S-55 also accepts a recorded owner answer.
PROPOSAL: Make the cleanup explanation follow S-59. Update the goal and summary to reflect recorded abandonment, approved ending, and the separate conditions for closing the work item.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background (manifest versions). Scope, In scope (manifest bump). Design, Test changes (version comparison). Acceptance Criteria and Test Plan (AC-04). Tasks (T7 and T9).
EVIDENCE: The revised proof requires a successful base-manifest read, but the version test also returns early when the package has no tracked or untracked difference from `origin/main` (`tests/vh-adlc/check.test.ts:226-233`). In a scratch repository with both versions at `0.35.0`, the named `git show` succeeded and the named Bun test reported one pass with no assertions. The revised proof can pass with equal versions.
PROPOSAL: Require the evidence to record both manifest versions and explicitly compare them with the fetched base version.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description. Context, Owner summary (scope and validation state). Scope (stated limits). Design, How the rules read together (Forge read). Tasks (T8 and T9).
EVIDENCE: The status describes the R-6 narrowing, but the Owner summary stops at R-5 and describes five deferrals. It omits the later cuts and the S-45 amendment now awaiting renewed acceptance. It also says “No new code or tool runs,” although S-55 requires a forge read at close-out and the existing Status pass only requires a forge read for recorded blockers (`plugins/vh-adlc/references/orchestrate.md:130-134`).
PROPOSAL: Refresh the summary for the R-6 revision. Name the S-45 change, the limits carried forward, the forge read that close-out requires, and the checks still due under T8 and T9.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Frontmatter goal. Context, Owner summary (takeover preservation). Scope, Out of scope (host archive action). Design, Required sentences (S-45, S-56 and S-57), and the S-45 explanation.
EVIDENCE: The revised S-57 covers the worktree, branch and uncommitted changes. The Scope paragraph still describes leaving the session unarchived only when the worktree would be removed or its preservation is uncertain.
PROPOSAL: Make the Scope paragraph refer to all three forms of preservation, as S-57 does.

### R-8

FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal. Context, Owner summary (takeover and approved ending). Scope, Out of scope (host archive action). Design, Glossary (Taken over), Required sentences (S-36, S-55 to S-57 and S-59), and How the rules read together (Pending and failed sessions and Cleanup listing). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).  
EVIDENCE: The R-7 revision adds the recreation clause to S-36 but keeps its unconditional instruction to archive a pending or failed session under the owner's approval to end it. If the owner approves both ending a failed session and recreating it, S-36 still gives the orchestrator a route that bypasses S-57. S-59 excludes taken-over sessions from that exception during general cleanup, while ordinary Close-out keeps the conflicting instruction. A host that removes the worktree can destroy the changes the replacement needs. The existing reference and authority checks passed 15 of 15 after I applied the T9 text in a scratch copy.  
PROPOSAL: Say in S-36 and S-59 that the takeover safeguards govern whenever another session is carrying on the work or the owner has approved one to do so. Limit the approved-ending exception to the remaining pending or failed sessions and use the same boundary in the summary and explanations.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal. Context, Owner summary (approved ending and general cleanup). Scope, Out of scope (host archive action). Design, Required sentences (S-36, S-57 and S-59), How the rules read together (Pending and failed sessions and Cleanup listing), and Authority row. Acceptance Criteria and Test Plan (AC-01 and AC-03). Tasks (T9).  
EVIDENCE: The revised goal expressly permits ending a failed session whose work is still open and has no successor. A session can fail after writing uncommitted changes. S-36 and S-59 permit archiving it on approval to end the session alone, and S-57 covers only takeovers. On the destructive host described in Scope, that can erase irreplaceable work even after the takeover exception is fixed. `plugins/vh-adlc/references/authority.md:31-32` gives ending a live session and destructive Git or data operations separate approval requirements.  
PROPOSAL: State that approval to end a pending or failed session leaves its open work intact. If the archive would remove that work or its effects are uncertain, leave the session unarchived and ask the owner how to proceed under the existing destructive-action rule.

FINDING: F-03  
KIND: factual  
SEVERITY: should-fix  
WHERE: Frontmatter goal. Context, Owner summary (takeover and recreation). Design, Glossary (Taken over), Required sentences (S-36 and S-56 to S-57), and How the rules read together (Pending and failed sessions). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).  
EVIDENCE: The R-7 revision makes every owner-approved recreation a takeover, and S-56 requires a ledger report naming the old worktree. The inherited Admission rules expressly cover a pending session with no worker, and incident 15 records one that had to be recreated (`plugins/vh-adlc/references/orchestrate.md:76-82,255`). A start that failed before provisioning has no worktree to name. The revised rule gives the orchestrator no way to safely archive that session when it occupies a slot needed for admission.  
PROPOSAL: Allow the orchestrator to record that it verified no worktree, branch or uncommitted changes were created. Keep the existing refusal when it cannot establish what the old session holds, and keep the admission checks for its replacement.

FINDING: F-04  
KIND: factual  
SEVERITY: should-fix  
WHERE: Scope, In scope (required sentences and incident table). Design, Required sentences (S-36 and S-56 to S-57). Acceptance Criteria and Test Plan (AC-01). Tasks (T9).  
EVIDENCE: The new S-36 tells the orchestrator that “S-56 and S-57 apply to it.” The shipped Close-out section prints the rules as unnumbered prose (`plugins/vh-adlc/references/orchestrate.md:201-213`), and T9 carries the sentences verbatim without adding those labels. The skill directs the orchestrator to that reference, while the sentence IDs are defined in the feature document. The required-sentence test accepts the unresolved pointer.  
PROPOSAL: Refer to the taken-over archive rules under Close-out by name, as S-45 does.

FINDING: F-05  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary (work finished). Scope (R-5 F-04 stated limit). Design, Glossary (Work finished and Taken over), Required sentences (S-55 and S-59), and How the rules read together (Forge read, Taken over is not finished and Cleanup listing). Acceptance Criteria and Test Plan (AC-01 and AC-02). Tasks (T9).  
EVIDENCE: The R-7 revision adds the ledger condition to the shipped sentence and glossary. Design also says the issue-closure route requires the item to have “no branch or PR of its own.” T9 ships no instruction to reconcile those two facts. If an investigation later produces a branch while its ledger entry still says there is nothing to merge, following the shipped wording can archive it when the issue closes. The owner's answer accepts mistaken issue closure for work that actually has nothing to merge. [Owner answer to Q1](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213902293)  
PROPOSAL: Carry the no-branch-or-PR condition into the shipped close-out rule. Make clear that a known branch or PR disqualifies the issue-closure route even if the ledger still has an earlier classification.

FINDING: F-06  
KIND: factual  
SEVERITY: should-fix  
WHERE: Context, Owner summary (version and validation). Scope, In scope (plugin manifests). Design, Test changes (version comparison). Acceptance Criteria and Test Plan (AC-04). Tasks (T7 and T9).  
EVIDENCE: The revised Test Plan adds a direct comparison but labels every no-difference run unverified. In a scratch Git repository, both branch manifests and the readable `origin/main` manifest were `0.35.0`. Both named tests passed because the version-change test returned early, while the direct comparison established that AC-04 was not met. T9 still names AC-04 with only a passing Bun command as its done condition.  
PROPOSAL: Make T9's evidence include the three version values and their comparison. Treat equal branch and base versions as a failed criterion and reserve unverified for a comparison that could not be completed.

FINDING: F-07  
KIND: factual  
SEVERITY: nit  
WHERE: Context, Owner summary (scope of the change). Scope, Out of scope (script or watcher). Design, Required sentences (S-55) and How the rules read together (Forge read).  
EVIDENCE: The revised summary keeps “No new code or tool runs” and then says the orchestrator reads the work item's state with the forge CLI before archiving. S-55 adds that read to Close-out, while the existing status pass requires forge reads for recorded blockers (`plugins/vh-adlc/references/orchestrate.md:130-134`).  
PROPOSAL: Say that the feature adds no script or watcher and that Close-out uses the existing forge CLI to check whether work has finished.

### R-9

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Required sentences (S-56, and S-36 where it sends a recreated pending or failed session to the taken-over rules); Context, Owner summary ("a session that never got a worktree can be archived once the orchestrator records that it has none"); Design, How the rules read together (Pending and failed sessions)
EVIDENCE: The R-8 revision answers R-8 F-03 by changing S-56 to "only once its handoff or state report, naming its worktree or recording that it has none, is in the workstream ledger". In the reference, both kinds of report come from the sub-session. A handoff is something "Sub-sessions send ... to the orchestrator by message" (`plugins/vh-adlc/references/orchestrate.md:213`, S-37), and a state report is the paused session's "report its state by message" (`orchestrate.md:164`, S-44). The case R-8 F-03 raised is a pending session with no worker, or a start that failed before provisioning (`orchestrate.md:80`, incident 15 at `:255`). Such a session has no worker, so it can send neither report, and S-56 still requires "its" report. The Owner summary instead says the orchestrator records it. One implementer would let the orchestrator write that record itself. Another would wait for a report that never comes, so the pending session keeps its slot, and S-12 (`orchestrate.md:80`) blocks new starts until another session is archived. The pending-or-failed bullet in How the rules read together does not mention the case at all.
PROPOSAL: Say in S-56 that for a session with no worker, the orchestrator's own ledger record that it checked and found no worktree, branch or uncommitted changes takes the place of the handoff or state report. Use the same wording in the Owner summary and in the pending-or-failed bullet.

FINDING: F-02
KIND: factual
SEVERITY: nit
WHERE: Scope, first "Not handled" line ("issue closure counts only for work the ledger shows has nothing to merge"); Context, Owner summary, State paragraph (same phrase)
EVIDENCE: The R-8 revision narrows the issue-closure route in S-55, the Work finished glossary row, the Owner summary and the Forge read bullet to "a work item with no branch or PR that the ledger shows has nothing to merge". The Scope stated limit still gives the older condition, the ledger only, and so does the State paragraph's list of earlier fixes. Neither contradicts S-55, since "only" sets no sufficient condition, but this leaves two statements of the same rule.
PROPOSAL: Add "with no branch or PR" to the Scope stated limit. Leave the State paragraph alone or make the same edit there.

FINDING: F-03
KIND: factual
SEVERITY: nit
WHERE: Review Log, ### R-8
EVIDENCE: `vh-adlc lint docs/specs/orchestration-archive-rules.md --repo . --plugin-pin e79eaa6a...` at c82dd924 returns `"result":"fail"` with `review-records-malformed`: "review R-8 does not hold complete finding records or exactly NO FINDINGS" (line 659). The R-8 record lines end in two trailing spaces, for example `FINDING: F-01  `, and so they do not match `record_finding: '^FINDING: F-\d{2,}$'` or `record_severity`. This is outside the normative baseline and changes nothing that gets built.
PROPOSAL: Remove the trailing spaces from the R-8 record lines so lint passes, or confirm that lint passes once a newer review is the latest.

### R-10

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary (worked-finished and general cleanup rules). Scope, Out of scope (host archive action). Design, Required sentences (S-02, S-45, S-55, S-57 and S-59), How the rules read together (Cleanup listing), and Authority row. Acceptance Criteria and Test Plan (AC-01 and AC-03). Tasks (T9).
EVIDENCE: S-57 limits the preservation check to takeovers and approved endings of pending or failed sessions. S-55 directs prompt archive after a work item finishes and the session confirms cleanup. A session can confirm cleanup while reporting a dirty worktree it deliberately kept. `plugins/vh-adlc/references/loop.md:224-232` tells sessions to keep resources open work depends on and report anything they kept. On the destructive host described in Scope, following S-55 can erase those changes. The same gap applies to the replaced stale orchestrator in S-45 and to an outside session picked under S-59. `plugins/vh-adlc/references/authority.md:31-32` requires separate approval for ending a live session and for destructive Git or data operations.
PROPOSAL: Apply the preservation check before every archive route. If the host would remove user work or its effects are unknown, leave the session unarchived and ask how to proceed under the existing destructive-action rules.

FINDING: F-02
KIND: factual
SEVERITY: blocking
WHERE: Frontmatter goal. Context, Owner summary (takeovers and approved endings). Design, Glossary (Taken over), Required sentences (S-36, S-56, S-57 and S-59), and How the rules read together (Pending and failed sessions and Cleanup listing). Acceptance Criteria and Test Plan (AC-01 and AC-02). Tasks (T9).
EVIDENCE: S-36 exempts a pending or failed session the owner approves ending and redirects only an owner-approved recreation to the takeover rules. If the owner has already resumed a copy that carries on the work, the glossary classifies the old session as taken over even without a separate recreation approval. Ordinary Close-out can still follow the S-36 exception and archive it under S-57 before recording the handoff S-56 requires. General cleanup excludes that same session from the exception under S-59. The owner's decision requires the recorded handoff for a takeover. [Owner answers on issue #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213799472)
PROPOSAL: Make S-36 apply the taken-over rules whenever the glossary classifies the session as taken over. Use the same boundary in S-59, the summary and both explanations.

FINDING: F-03
KIND: factual
SEVERITY: blocking
WHERE: Scope (R-5 F-07 stated limit). Frontmatter goal. Context, Owner summary (general cleanup). Design, Required sentences (S-54 and S-59), How the rules read together (Cleanup listing), Authority row, and Upgrade, rollback and concurrency. Acceptance Criteria and Test Plan (AC-01 and AC-03).
EVIDENCE: Scope defers “binding picks to host session IDs.” S-59 requires a candidate list with work states, but gives no instruction for a pick that cannot be tied to one session. A resumed copy and its predecessor can share a title and PR state. If the owner picks the old copy and it disappears before the archive runs, resolving the pick again by title can archive the active copy. This can happen with one orchestrator. The authority row requires approval for the exact live session, and the ledger records a real resumed-copy case for blog visual reading. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: Require the orchestrator to establish that the archive target is the exact listed session the owner picked. Leave the session unarchived when the match is ambiguous or the selected session is gone. This can use whatever identifier the host already exposes.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (Work finished). Design, Glossary (Work finished), Required sentences (S-55 and S-59), and How the rules read together (Forge read, Taken over is not finished and Cleanup listing). Acceptance Criteria and Test Plan (AC-01 and AC-02).
EVIDENCE: The Forge read paragraph calls for checking “the PR” recorded for a work item. The workstream ledger records two PRs for the test-value audit item, #189 and #190. If one has merged and the other remains open, the procedure leaves it to the orchestrator to decide whether one merge establishes that the work item is finished. Checking only the merged PR can repeat the early archive this feature addresses. [Workstream ledger #179](https://github.com/michielvha/vh-adlc/issues/179)
PROPOSAL: State that the merge route requires evidence that all PRs needed to finish the session's work item have merged. Apply that rule to the associated PRs already recorded in the ledger.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter goal. Context, Owner summary (Taken over). Design, Glossary (Taken over), Required sentences (S-36, S-45 and S-56), and How the rules read together (Taken over is not finished). Acceptance Criteria and Test Plan (AC-01 and AC-02).
EVIDENCE: The Taken over definition refers to carrying on a sub-session's “feature,” while `plugins/vh-adlc/references/orchestrate.md:3-5,15-17` permits a sub-session for an issue or a feature. The Forge read paragraph expressly includes investigation and triage work. An open investigation resumed in another session can therefore qualify as a takeover under the summary's intended rule while falling outside the glossary's literal definition, leaving the predecessor unarchivable through ordinary Close-out.
PROPOSAL: Define Taken over using the sub-session's work item and use that wording in the owner summary.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Context, Owner summary and Background (manifest versions). Scope, In scope (minor version bump). Design, Test changes. Acceptance Criteria and Test Plan (AC-04). Tasks (T7 and T9).
EVIDENCE: Scope and T7 require the next minor version, while AC-04 and its proof require only a different version. In a temporary Git fixture with the base at `0.37.2` and both candidate manifests at `0.37.3`, `bun test tests/vh-adlc/check.test.ts --timeout 60000 -t 'a package change comes with a version change'` passed with one assertion. The direct comparison in the Test Plan also accepts that pair. This gap affects the two manifests themselves.
PROPOSAL: Require AC-04 and its direct comparison to establish that both manifests carry the same next minor version above the fetched base.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Frontmatter status description. Context, Owner summary (archive conditions, version and validation state). Design, Required sentences (S-55 and S-56). Review Log (R-9 acceptance).
EVIDENCE: The changes since R-9 record renewed acceptance and defer the orchestrator-authored ledger entry for a recreated session with no worker. The summary still says renewed acceptance is due and describes an orchestrator-authored entry as sufficient for that archive, although S-56 requires the sub-session's handoff or state report. The summary also omits S-55's cleanup confirmation and calls `0.35.0` the current branch version. The manifests changed during the drift and both now read `0.38.0` at `plugins/vh-adlc/plugin.json:4` and `plugins/vh-adlc/.claude-plugin/plugin.json:3`. [Owner acceptance on issue #180](https://github.com/michielvha/vh-adlc/issues/180)
PROPOSAL: Refresh the summary with the current manifest version, the recorded acceptance and pending drift review, and the cleanup prerequisite. Describe the workerless record as deferred and keep any historical acceptance or test results dated.

FINDING: F-08
KIND: factual
SEVERITY: nit
WHERE: Scope (R-5 F-04 stated limit). Context, Owner summary (Work finished and State). Design, Glossary (Work finished), Required sentences (S-55), and How the rules read together (Forge read and Taken over is not finished).
EVIDENCE: The R-8 revision added the no-branch-or-PR condition to S-55, the glossary and the Forge read paragraph. Scope and the State paragraph still summarize the condition as the ledger showing there is nothing to merge. Those summaries omit one of the conditions and do not change the operative rule.
PROPOSAL: Include the no-branch-or-PR condition in both summaries of the issue-closure rule.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Scope, In scope (authority row). Design, Required sentences (S-54 and S-59), Authority row, and Test changes. Acceptance Criteria and Test Plan (AC-03). Tasks (T5 and T6).
EVIDENCE: In a temporary copy with the planned reference text applied, I changed the authority row from requiring an owner pick to saying that archiving outside the workstream needs no owner pick. The `workstream orchestration authority` Bun selection still passed all four tests because the row kept the two required substrings. The AC-03 proof row is unchanged from the clean R-4 pass, whose sole finding concerns S-59 wording. This finding only widens that previously reviewed free-text pattern to catch another wrong output. [AC-03 proof at R-4](https://github.com/michielvha/vh-adlc/blob/0ae4eab6/docs/specs/orchestration-archive-rules.md#L231)
PROPOSAL: Record the affirmative owner-pick clause as a must-pass example and its inverted wording as a must-fail example.

### R-11

NO FINDINGS

### R-12

FINDING: F-01  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal. Context, Owner summary (finished work, worktree protection and general cleanup). Scope, In scope (authority row) and Out of scope (host archive action). Design, Required sentences (S-02, S-45 and S-54 to S-57 and S-59), the S-45 explanation, How the rules read together (Cleanup listing), Authority row, and Upgrade, rollback and concurrency. Acceptance Criteria and Test Plan (AC-01 and AC-03). Tasks (T9).  
EVIDENCE: S-55 directs prompt archive after the work finishes and the session confirms cleanup. The cleanup rules explicitly tell sessions to keep resources that open work depends on and report what they kept (`plugins/vh-adlc/references/loop.md:224-232`). A session can therefore confirm cleanup while its worktree still holds uncommitted changes needed elsewhere. On a host whose archive removes that worktree, following S-55 can erase those changes. S-57 applies only to takeovers and approved endings of pending or failed sessions. The same gap affects a replaced stale orchestrator under S-45 or an outside session picked under S-59. The authority table requires separate approval for the exact destructive operation (`plugins/vh-adlc/references/authority.md:31-32`).  
PROPOSAL: Apply the work preservation check to every archive route. Leave the session unarchived if the host would remove retained work or its effects are unknown, and ask the owner how to proceed under the existing destructive-action rule.

FINDING: F-02  
KIND: factual  
SEVERITY: blocking  
WHERE: Frontmatter goal. Context, Owner summary (takeovers, pending or failed sessions and general cleanup). Design, Glossary (Taken over), Required sentences (S-36, S-56, S-57 and S-59), and How the rules read together (Taken over is not finished, Pending and failed sessions, and Cleanup listing). Acceptance Criteria and Test Plan (AC-01 and AC-02). Tasks (T9).  
EVIDENCE: The glossary treats a resumed copy carrying on the work as a takeover. S-36 lets ordinary Close-out archive a pending or failed session under the owner's approval to end it and redirects only an owner-approved recreation to the takeover rules. If a resumed copy is already carrying on the work, S-36 can therefore send the old session through S-57 alone and archive it before its handoff is recorded. S-59 excludes that same session from the exception during general cleanup. The owner explicitly required a recorded handoff before archiving a taken-over session, including a resumed copy. [Owner answers on the archive rules](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213799472)  
PROPOSAL: Apply S-56 whenever the glossary classifies a session as taken over, including when the owner approves ending a pending or failed predecessor. Use the same condition in ordinary Close-out and general cleanup.

### R-13

FINDING: F-01
KIND: factual
SEVERITY: nit
WHERE: Review Log, ### R-12
EVIDENCE: `vh-adlc lint docs/specs/orchestration-archive-rules.md --repo . --plugin-pin 1fbe501bb9cee3e672fbe698c968fe36d8919f4d` at 564ac7ae returns `"result":"fail"` with `review-records-malformed`: "review R-12 does not hold complete finding records or exactly NO FINDINGS" (line 808). The R-12 record lines end in two trailing spaces, for example `FINDING: F-01  `. R-9 F-03 found the same thing in R-8. This sits outside the normative baseline and changes nothing that gets built. It also stops mattering once a newer spec review is recorded as the latest, because R-12 then becomes history. The defect came in with the commit under review, which added the R-12 subsection. Separately, I checked R-12 F-01 and F-02, which repeat R-10 F-01 and F-02, against a baseline that has not changed since the R-9 acceptance at c82dd924. Neither is blocking. F-01 asks for a preservation check on the work-finished route. That route only covers work that is merged or that the owner has abandoned, which is exactly what the owner decided on #180 (issuecomment-7213799472). It is also strictly narrower than the earlier S-36 rule it replaces. F-02 is a wording gap: S-36 omits "that nobody takes over", which the goal and S-59 both state. S-57 still keeps the worktree, branch and uncommitted changes in that case, so no data is lost. Neither finding falls in an always-blocking class, and this scoped pass reports only blocking findings outside its scope.
PROPOSAL: Strip the trailing spaces from the R-12 record lines, or let them stand once this pass is recorded as the latest spec review.

### R-14

CRITERION: AC-01 `plugins/vh-adlc/references/orchestrate.md` states every required sentence of `docs/specs/workstream-orchestration.md`, with S-02, S-36 and S-45 replaced by this document's text, and every sentence this document adds, each under the section its heading names, and the incident table's row 13 names S-55.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at `8b0995e8` in a temporary copy on macOS returned 84 pass and 0 fail. A separate comparison of the committed text found all 58 required sentences under their named headings, confirmed the three replaced sentences were absent, and read `S-36, S-55, S-37` in incident 13's Rules cell. These checks establish the reference text.

CRITERION: AC-02 The reference's `## Glossary` section carries this document's two glossary rows verbatim, so work finished and taken over are defined side by side.
VERDICT: met
EVIDENCE: The glossary test passed at `8b0995e8` and detected each row's deletion and move to Close-out. A separate byte comparison of the committed rows found both verbatim and adjacent within `## Glossary`. These checks establish the glossary text.

CRITERION: AC-03 The orchestration row in `plugins/vh-adlc/references/authority.md` limits the archive write to the workstream's sub-sessions under the Close-out rules, and neither it nor the reference grants archiving a sub-session "once each is done".
VERDICT: met
EVIDENCE: The orchestration authority tests passed at `8b0995e8`. Direct inspection of `authority.md:37` confirmed the grant names workstream sub-sessions under Close-out and requires an owner pick for an outside session. An exact search found zero occurrences of `once each is done` in either reference. These checks establish the written grant.

CRITERION: AC-04 Both plugin manifests carry the same version, and it differs from the version on the default branch.
VERDICT: met
EVIDENCE: `git ls-remote --symref` identified GitHub's default branch as `main` at `cdb8f32bdb6ba6c0eea5019a851a857e0b86528a`. Parsing both committed manifests with `git show` gave `0.38.0` at `8b0995e8` and `0.37.2` in both manifests on `main`. The manifest and version-change tests passed with that default-branch commit in the temporary copy. This comparison covers the default-branch tip observed during the review.

FINDING: F-01
KIND: factual
SEVERITY: blocking
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Plugin upgrades and Close-out, S-45 and S-55 to S-59. `plugins/vh-adlc/references/authority.md:31-32,37`. Feature document, Scope (host archive action) and Design (Required sentences and Cleanup listing).
EVIDENCE: S-55 directs prompt archive after cleanup confirmation. `plugins/vh-adlc/references/loop.md:224-232` tells sessions to retain resources that open work still depends on and list them in the cleanup report. A session can therefore finish its assigned item and confirm cleanup while retaining a worktree with uncommitted changes needed elsewhere. The host action described in Scope can remove that worktree. S-57 requires checking for that effect only on takeover and approved pending or failed endings. The finished-work route, the replaced-orchestrator route and the outside-session pick lack that check. The authority table requires separate approval for the exact destructive operation. This is a gap in the shipped instructions. No live archive was exercised.
PROPOSAL: Apply the preservation check before every archive route. Leave the session unarchived when the action could remove retained work or its effects are unknown, and apply the existing destructive-action approval rule.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/references/orchestrate.md`, Glossary (Taken over) and Close-out, S-36, S-56 and S-59. Feature document, frontmatter goal, Owner summary, and Design (Required sentences, Pending and failed sessions, and Cleanup listing).
EVIDENCE: The glossary treats a resumed copy carrying on the work as a takeover. At `orchestrate.md:200`, S-36 sends an owner-approved ending of a pending or failed session through the worktree rule and expressly redirects only an approved recreation to the takeover rules. If a resumed copy is already carrying on the work, ordinary Close-out can archive the predecessor before the ledger holds the handoff required by S-56. S-59 expressly excludes taken-over sessions from the same exception during general cleanup.
PROPOSAL: Apply S-56 whenever the session meets the Taken over definition. Limit the approved-ending exception to pending or failed sessions that nobody takes over in both Close-out paths.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: `docs/specs/orchestration-archive-rules.md`, Context, Owner summary (workerless sessions, version and validation state).
EVIDENCE: Lines 51-53 say the orchestrator's own entry that a session has no worktree is enough to archive it after approved recreation. S-56 requires the session's handoff or state report, and D-12 records the substitute entry as deferred. Lines 66-79 also name `0.35.0`, say the criterion ticks are reset, and list renewed acceptance and T8 and T9 as pending. Both manifests at the reviewed commit read `0.38.0`, R-9 records acceptance, and T8 and T9 are committed.
PROPOSAL: Describe the handoff requirement and the workerless case as recorded in S-56 and D-12. Refresh the version, acceptance and validation state against the reviewed commit.

## Sources

- [Feature documents, at e79eaa6a](https://github.com/vhco-pro/docs/blob/e79eaa6a0126f2e8ddca2cf14e3db3067b244cc7/conventions/feature-documents.md): `complete` is terminal, and new scope is a new feature.
- [Issue #180](https://github.com/michielvha/vh-adlc/issues/180): the incident on 2026-11-27, the two gaps and the harm statement.
- [Issue #166](https://github.com/michielvha/vh-adlc/issues/166): the paused-session worktree safeguard to make required.
- [Owner answers on #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213799472): a new document, #166 included, and the two ways a session ends named side by side.
- [Owner answer to Q1 on #180](https://github.com/michielvha/vh-adlc/issues/180#issuecomment-7213902293): work with nothing to merge is finished once its issue is closed.
