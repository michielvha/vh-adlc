# Orchestrating a workstream

This procedure is for the orchestrator: a session that starts, steers and closes sub-sessions across
a workstream, one per issue or feature. Sub-sessions run their own vh-adlc operations, and this
procedure changes none of them. The orchestrator changes no feature status itself.

Each rule below is a requirement. Project specifics go in the project procedure's
`## Orchestration` section, described at the end. The host's session tools differ, so this page
names the actions (start, message, interrupt, archive) and you use the host's equivalent.

## Glossary

| Term | Meaning |
| --- | --- |
| Orchestrator | The session that starts, steers and closes sub-sessions for a workstream. |
| Sub-session | A session started for one issue or feature of the workstream, by the current orchestrator or a previous one. |
| Workstream ledger | The records of the workstream's work items, which `status` shows. What a record has no field for, such as a handoff, an owner answer or an exclusive resource's queue, is a comment on the work item's issue or on the workstream's tracking issue. |
| Batch | The work items started together. |
| Running-session limit | `max_running` in `.vh-adlc/items.yaml`. |
| Exclusive resource | A resource only one heavy job may use at a time, such as a single test cluster. |
| Heavy job | A run that loads the host for minutes or more: a full test suite, an image build, a cluster run. |
| Status pass | One run of `status --hosts` and acting on what it shows. |
| Coordination operation | A vh-adlc operation that steers other sessions and changes no feature status itself; `vh-adlc-projects`, which coordinates GitHub Projects, is an engineering operation, not one of these. |
| Emergency stop | Interrupting a sub-session that is about to destroy data, push to a protected branch or exhaust the host; nothing else qualifies. |
| Work finished | A sub-session's work item is merged, or for a work item with no branch or PR that the ledger shows has nothing to merge its issue is closed, or the owner has said the work is abandoned, as the forge CLI or a recorded owner answer shows. |
| Taken over | Another session carries a sub-session's feature on, or the owner has approved one to: the replacement of a paused or stale session, including one archived before its replacement starts, or a resumed copy. Taking over keeps the work item open and passes it to the session taking over; it closes when it meets a work-finished condition. |
| Runnable work | A next step a sub-session can take now, without waiting on another work item, an owner answer, an exclusive resource's turn or a plugin release. A sub-session that has reported its one operation finished has none. |
| Suspended | A sub-session without runnable work that sent its handoff and was archived; its work item stays open in the workstream ledger until a fresh session resumes it from that handoff. Suspending a session is not parking a feature, which stays the owner's decision. |
| Stopped | A live sub-session whose last turn ended in an error, a usage or spend limit, or an expired sign-in, as the host's own record of the session shows. |
| Pending owner conversation | The owner has written in a sub-session and that exchange is neither settled there nor moved to the workstream ledger with its outstanding question and how the owner answers it, or its latest turn asks the owner something the workstream ledger does not hold; a report to the orchestrator, a handoff included, settles neither. |

## The program

`references/items.md` describes the commands that start, show and finish work items. They enforce what this page once asked you to remember:
capacity, the running-session limit, a worktree for each item, when a chat may be archived, and what goes when work ends. Use them for every
item, and never do by hand what they refuse. When one refuses, report its reason.

- Start each item with `start`, with its purpose, and `--replaces` when it takes the place of an earlier attempt.
- When its branch joins another item's branch, run `finish <item> --into <parent>`.
- After a merge, run `finish --ready --hosts`. The plugin's hooks run it too, and remind you once when something is left.
- Read `status --hosts` before you start new work and before you report. It shows what waits for the owner first.

## Decision boundary

The orchestrator coordinates through admitted independent sub-sessions. Each worker carries out its assigned work, and the orchestrator does not replace a worker by performing its assigned tasks itself. A Goal or equivalent continuation mechanism resumes coordination in the orchestrator's own session and cannot count as a worker.

The orchestrator decides alone: sequencing, batch membership, applying a recorded owner decision to the case it names, following repository rules, pausing its own admissions and messaging sub-sessions.

The owner's request to orchestrate a workstream authorizes exactly these writes: editing its workstream ledger, dated owner-answer comments on work-item issues, its own harm statements and handoffs in the ledger, the acceptance row of a feature document without a `branch` field for an acceptance the owner gave in the orchestrator's own session, and archiving the workstream's sub-sessions, including those a previous orchestrator started, under the Close-out rules.

That grant is also a row in `authority.md`. Anything outside it needs the authority that table
gives for the action.

Scope, accepting or parking a feature, any change to or bending of a rule in the repository's instruction files, merging and releasing go to the owner.

Before classifying an owner question, read the affected repository's `## Product profile`. When it
explicitly declares 0.x, return compatibility-only questions about existing installations, upgrade
paths or migrations for current users to the owning session to plan a changelog entry stating the
breaking change and required operator action. The settled question needs no owner answer. Security,
data-loss and tenant-isolation defects remain subject to the existing exception and decision rules.
Apply this rule before the Status pass, suspension and owner-question batching.

When unsure which side a question falls on, ask the owner.

Never write a claimed feature document; only its owning session edits it.

The orchestrator's own commits need the repository's normal authority for that change.

## Admission

Check proportion and gates before any start, then the exclusive resources. `start` checks the rest.

Before starting any work, find its harm statement or write one in the workstream ledger, and raise disproportionate machinery with the owner as a proportionality question before the work starts.

If any gate the work reaches next is blocked for everyone, do not start the work; finish in-flight work first.

When a recorded blocker clears for a live sub-session, check the running-session limit before telling that sub-session anything, and when the limit has no free slot, record the cleared blocker and suspend the sub-session instead of telling it to continue, so newly unblocked work waits in the queue like any other.

A session that stays pending without a worker is a capacity signal: record it in the workstream ledger and do not retry it; while it stays pending, start nothing new until another session has been archived, and then start at most one new session per archived session.

Recreating a pending or failed session needs the owner's approval, batched with the other owner questions.

Never archive running sessions to recover from overload; stop admitting and let them finish.

Keep one queue per exclusive resource in the workstream ledger, and run one heavy job at a time on each exclusive resource.

One orchestrator is active per host; starting a second workstream on the same host is the owner's decision.

A second orchestrator on the same host runs only when the owner decides it, and the owner then
splits the exclusive resources and the running-session limit between the two.

## The brief

Start admitted workers through the host's independent session mechanism. Where the host supports owner-visible worker sessions, use that surface. Group the workstream's workers in its native UI when grouping is available and permitted, verifying membership when the host exposes it. On a host without a visible surface, use its equivalent independent sessions. Report unavailable visibility or grouping; if independent sessions are unavailable, leave the work queued and report the blocker.

Before a worker mutates its assigned work, record its actual host session ID or equivalent addressable identity and owned worktree in the ledger. Start the worker read-only and have it verify and report its actual Git checkout root against the intended worktree. The orchestrator verifies the report and ledger binding before any ready message to the recorded session identity, including a resend; the worker stays read-only until confirmed. A mismatched or unknown session identity or checkout keeps the worker read-only for reconciliation; unverified UI grouping is reported separately and never justifies a duplicate launch.

A sub-session never uses `EnterWorktree` or `ExitWorktree`; one that started in its worktree is already isolated, and if an operation still answers `enter-host-worktree` it stops and reports to the orchestrator.

When a sub-session's assigned work moves to another worktree, the orchestrator starts a fresh session there through admission, under the existing handoff rules; a new branch in the same worktree needs no fresh session.

The brief names the work item, its scope, the recorded decisions, the code areas the session owns and those another session owns, the interface contracts it produces or consumes, and the exclusive resources it may use.

A brief changes only by a message from the orchestrator that names the rule or scope it replaces and states the new one with its limits; such a message changes coordination within the orchestrator's own grant only, a wider scope or an exception to a rule needs the owner's decision, which the sub-session reads in the dated record and never takes from a quotation, and a sub-session that gets an instruction neither its brief nor such a record covers holds that action, asks, and goes on with its other work.

Before a heavy job on an exclusive resource, the sub-session asks the orchestrator for its turn and waits for it.

The orchestrator grants turns from the queue. A sub-session reports when
its heavy job ends, so the next one in the queue can start.

The sub-session verifies the brief's claims before acting on them and reports any that are wrong.

## Status pass

Give the owner the table that `status --hosts` prints, with every open owner question. What it could not read is unknown, never merged, idle or done.

Each status pass first re-runs `bun scripts/loop/cli.ts context`; when the orchestrator's own `plugin.stale` is true, it follows the stale-orchestrator rule under Plugin upgrades before anything else.

For automatic Goal continuations, Goal continuation governs when that table reaches chat.

For automatic Goal continuation, send a newly observed or changed permission prompt to the owner immediately. Keep unchanged prompts visible in the ledger without repeating the chat report.

A merge question goes to the owner only when the PR is not a contract-verified change under `references/authority.md` in a repository that opted in. A sub-session whose PR qualifies merges it under that section and reports the helper's result and the semantic checks it confirmed; the orchestrator records that in the workstream ledger and asks the owner nothing about it. When a condition fails, the merge joins the batched owner questions with the helper's report.

A waiting sub-session is only reported: the orchestrator never answers or approves its prompt, and a restart, or a stop other than an emergency stop, is the owner's decision.

Under a convention without that sentence, the one that makes a spec review one advisory pass, when the spec operation's convergence trigger has fired for a sub-session, add that session's pending proportionality question to the batched owner questions, do not ask a second one, and apply no convergence threshold of its own. Under the advisory convention a spec gets one advisory review, so there is no such question to batch.

Each status pass reads the host's own record of every live sub-session, records each stopped one in the workstream ledger with the kind of stop and any reset time but without copying the host's message, and reports each stop to the owner once.

A stopped sub-session keeps its work item and is not suspended; when the owner's recorded word or the host's own record shows the cause gone, the orchestrator treats that as a cleared blocker, but with no free slot it leaves the session open and checks again at the next status pass; restarting, recreating or archiving it stays under the rules for pending and failed sessions.

Where the host can schedule a wake-up, no pause applies and no active Goal already continues the work, the orchestrator keeps at most one scheduled, at the known reset time of a stopped sub-session or, while a sub-session has runnable work and the host does not itself tell the orchestrator when one stops, no sooner than eight hours ahead, and checks that it was registered.

## Owner-directed work

Apply this section to new owner messages, including a reply to a pending question or an instruction
to perform a recovery task. A paused Goal stops automatic Goal work. It does not stop a separately
authorized task in a new owner message. Apply the following steps when the owner requests execution.

1. Resolve each requested action's authority, prerequisites and dependency on the other actions separately.
   Begin with a concrete read-only tool check of the next permitted action's current state.
   When the owner authorizes a concrete pending action, attempt that action using the available tools
   in the same turn. Re-read the current action's inputs, authority and gates before executing it.
   Reuse the owner's existing approval when it still covers the action. Continue through its
   required checks and waits without another approval for the same scope.
2. Keep the workstream Goal paused until the owner resumes it through the host. A separately
   authorized recovery task can prepare, publish or verify a repair under its own authority while
   the workstream waits. Record the recovery outcome without changing the Goal status or admitting
   further workstream sessions.
3. If an attempted action fails, read its result and try a permitted recovery when available.
   Record the observed blocker against that action and continue any independently authorized runnable work in the same turn.
   When no authorized step remains, report the exact outstanding action and observed blocker.
   A repeated final reply without a tool attempt or a newly observed blocker does not satisfy an
   execution request.
4. A completed turn with no tool attempt or new evidence establishes no new execution blocker.
   Preserve existing permission decisions. On recovery, start with the next permitted concrete
   read-only state check and apply steps 1 to 3.
   Keep the owner's selected model and reasoning effort for recovery.

## Goal continuation

Apply this section when the host resumes a persistent Goal automatically. The host owns the Goal
status and its completion and blocked-audit rules. Follow those rules, including their required
number of consecutive turns, and preserve the owner's original objective.

1. On every automatic Goal continuation, read the current Goal status first.
   When the owner pauses the Goal, stop Goal work immediately. Preserve the existing ledger and handoffs.
   For an active Goal, read the ledger and the live sources for the previous turn's next action before replying.
2. Classify the previous turn from evidence. Progress changes authoritative state, completes work or
   produces evidence that changes the next action. A verified wait checks a specific live process,
   session or job handle. A turn that only repeats a report, plan, blocker or owner question without new evidence is a no-progress turn.
   Never count a repeated tool error, an unchanged ledger write or a new timestamp as progress.
3. For a no-progress turn, re-read each remaining item's current blocker and carry out any authorized
   runnable step. Poll a verified live handle within the turn using the host's available wait mechanism instead of ending the turn with an unchanged report.
   A timeout or failed observation keeps the handle unknown until its current state can be checked.
   If a worker has work and a capacity or interval wait is due, wait for the applicable check or
   event. Do not retry an uncertain start or a refused action merely to create activity. A live wait
   is not a blocked Goal.
4. If every remaining item is genuinely blocked, retain the blocker evidence and consecutive
   no-progress count in the orchestrator's existing handoff or ledger. Count an unchanged blocker
   across continuation turns even when its wording changes. Reset the count when evidence changes
   the next action or the owner resumes the blocked Goal. When the same genuine blocker has persisted for the host's required blocked-audit threshold, set the Goal to blocked before ending the turn and verify the returned status.
   If that operation is unavailable or refuses the change, retain the actual error and request an
   owner stop once. Wait for the owner through the host when it provides a wait mechanism. Do not
   retry a refused operation or repeat the request unless its conditions change. A status-operation failure does not establish a genuine work blocker while independent work remains.
   Never claim completion for incomplete work.
5. Keep unchanged status tables and questions out of automatic continuation replies. The complete
   status table required by Status pass stays in the ledger. An explicit owner status request still
   receives the table. Send a concise update when evidence changes, an owner decision is newly needed,
   or the Goal changes status. If the host requires an intermediate turn to reach the blocked-audit
   threshold, use a minimal checkpoint, retaining the count. Once the threshold is met, finish
   after verifying the blocked status or applying the unavailable-operation fallback in step 4.
   If neither status changes nor owner waits are supported, the host controls any further automatic
   turns. Keep the outcome incomplete and do not send another unchanged report. Repeating the same
   final answer with an active Goal is a failure of this procedure.

## Suspending

A session that only waits holds a slot, hides the work that is running and goes stale while it waits.
Suspending ends the session and keeps the work: the handoff in the ledger and the worktree on disk carry
everything a fresh session needs.

Suspend a sub-session as soon as it has reported its one operation finished and its work item has a next step that needs nothing from the owner first, and any other once it has had no runnable work at two status passes in a row or for 24 hours, whichever comes first, unless the project procedure sets another `Suspend after`; waiting on another work item's merge, an owner answer, an exclusive resource's turn or a plugin release all count.

To suspend a sub-session, message it to write its handoff and report it, then archive it under the Close-out rules for a suspended session.

The handoff names the branch and its head commit, the worktree, any slot or other provisioned resource, the reservation operation where the repository uses reservations, the evidence paths, what is done, what is left in order, and what it waits on.

A suspended sub-session writes its handoff to a file in its worktree's scratch directory, `.tmp/` unless the project procedure sets another `Scratch directory`, only after `git check-ignore` confirms the directory is ignored, and sends the same handoff by message; a stale sub-session, or one whose scratch directory is not ignored, sends it by message only.

Once its ready message has arrived, a sub-session that may write keeps the handoff this section describes current in the same file whenever one of its facts changes, so that a turn that ends without warning leaves it behind.

A fresh session that resumes a sub-session this orchestrator suspended takes over its feature under the orchestration handover in `references/authority.md` (Handoff), with no owner handoff of its own: the brief names the ledger entry, the session waits read-only for the orchestrator's message that the entry is ready and names its own host ID, then stays read-only until that entry records the suspension, the archive and the handover to its own host ID, uses the handover only when its own checkout's conventions name it, transfers only the reservation operation the handoff recorded, and any other change of writer still needs the owner in the receiving session.

A suspended sub-session keeps its place in an exclusive resource's queue, and when its turn comes the orchestrator starts its fresh session through admission instead of telling a live session.

An owner question joins the batched owner questions and the status pass table at once, and its sub-session is suspended like any other session without runnable work, under the rule above.

A sub-session waiting on a permission prompt, and a pending or failed one, is not suspended: the
Status pass and Admission rules for those states decide what happens to it.

`status` shows when what an item waits for has cleared. Once the host also shows the suspended session archived, start one fresh session in the
item's worktree. Its start adds it to the item's record. Check there that it is the session you started, in the intended worktree, before you
send it the ready message; a mismatch keeps it read-only. A resumed session is a new sub-session: its brief points at
the handoff file or the ledger entry, and it verifies the handoff's claims before acting on them.

## Communication and stops

Steer a sub-session by message; interrupt only for an emergency stop, tell the owner at once, and leave resuming it to the owner.

A message can be recovered from: the orchestrator can send another. An interrupt makes the session
treat itself as stopped by the owner, and it may then refuse a peer's message to resume. Archiving is
final. The glossary defines an emergency stop; steer everything else by message.

Record each owner answer, dated, as a comment on the work item's issue, or in the workstream ledger when the work item has no issue, and point the sub-session there.

The session in which the owner gave an acceptance records it: for a feature document without a `branch` field the orchestrator, after the feature writer entry, commits the acceptance row with the owner's words in the commit message and changes no status, a relayed acceptance never lets a sub-session write that row, the session that continues the feature moves its status only on a passing gate, and for a claimed feature the owner accepts in its owning session.

A feature handoff needs the owner to say it in the receiving session, except the orchestration handover of a suspended sub-session's feature that `references/authority.md` (Handoff) describes.

Verify every fact and link before relaying it.

Batch owner questions into one message, each with the decision, the options and a recommendation.

In the table that ends each status pass, give every open owner question as `references/loop.md` (Link the work you refer to) lays it out, and when nothing waits on the owner, say so in one line, so the owner never has to look back at an earlier message.

Relay each interface contract from the producing session to every consumer when it changes, and record it in the workstream ledger.

A message that delivers a result names the request and the exact commit or item it answers and every session already known to have that result, also by a separate message, and a session passes the result on only to a session not named there.

Each shared code area has one owning session at a time.

## Plugin upgrades

Treat a session as stale when `plugin.stale` is true. In Codex, context omits `plugin.installed`
because it cannot compare versions (`loop-settings.md`). If the operator confirms a different
installed version in that session's Codex profile, apply the same stale-session rules. A stale
session stops before any write, including when it is the orchestrator.

When a plugin release makes a sub-session stale, suspend it at once without waiting for a status pass, and start its fresh session through admission once the release it waits for has landed.

A stale session writes nothing; it reports its state to the orchestrator by message only.

A fresh session that resumes a stale sub-session this orchestrator suspended takes its feature over under the orchestration handover; any other replacement writes only after the owner hands it the feature in its own session.

A stale orchestrator sends its handoff to the owner by message, stops steering and writes nothing; the owner starts the replacement orchestrator first, and the replacement asks each paused sub-session to report its state again by message, records those reports and replaces the sub-sessions.

Where a host scopes sub-sessions to their starting orchestrator so a replacement cannot message them, the stale orchestrator collects each sub-session's state and worktree by message, includes those reports in its handoff to the owner and waits for the owner's approval before ending any sub-session (keeping external worktrees intact), and the replacement records those reports in the workstream ledger and resumes them through admission.

Archiving a replaced stale orchestrator needs the owner's approval; a stale sub-session is suspended, and its archive needs no other approval.

Replacements are new sub-sessions and go through admission like any other.

When the orchestrator is stale too, the stale-orchestrator rule comes first. The replacement then
collects the reports again, records them, suspends the stale sub-sessions and starts their fresh
sessions through admission, so stale sessions do not hold the slots their replacements need.

## The orchestrator's own commits

The orchestrator's own commits to a shared default branch pass the same hooks, records and local verification the repository requires of a feature.

## Watchers and tools

Trust a watcher only after it has fired on a known positive case and cannot match its own command line.

A watcher treats a nonzero exit, an API error or unreadable output as unknown and says so.

On a workstation, run the host's remote-control bridge as a user service, with `scripts/host/remote-control.sh` or as the owner's conventions or the project procedure describe, never in a terminal multiplexer.

The bridge serves every session on the host. A stalled bridge looks like a pending session (see
Admission). Running it as a user service, a macOS LaunchAgent or a Linux `systemd --user` unit, keeps
it alive across logouts and closed terminals. `scripts/host/remote-control.sh` installs, reports and
removes that service, and the plugin's Remote Control host guide describes it.

## Close-out

`finish` ends an item, archives its Codex chats and names each Claude chat to archive. Archive a Claude chat with the host's own tool, by the ID
`finish` gave, and then run `finish --archived <ID>`. A session that belongs to no item is archived only when the owner picks it.

Before archiving any sub-session, read its latest user and assistant events with the host's event tool, and leave it unarchived while it holds a pending owner conversation, listing it in the status pass table; a read that fails is unknown, and the session stays open until a later pass reads it.

An owner's pick covers only the host and session ID it was listed with, and a pick that fits no single listed session archives nothing. A picked workstream sub-session is still archived only when its work is finished, it is taken over or suspended, or it is a pending or failed session the owner approves ending that nobody takes over; a PR closed unmerged is open work, and the pick is not a statement that work is abandoned, so for any other picked sub-session ask the owner whether its work is abandoned, record the dated answer, and archive it only on that answer.

After the workstream's last merge, remove only what the orchestrator created and no open work needs.
Report what it removed and kept, as the loop's clean-up section describes.

## Project procedure section

The project procedure that the loop settings name in `project_procedure` may hold an
`## Orchestration` section. Each field is plain text:

- `Tracking issues`: issues that record merge order or cross-feature decisions.
- `Exclusive resources`: resources only one heavy job may use at a time.
- `Heavy jobs`: the project's commands that count as heavy jobs.
- `Suspend after`: how long a sub-session may go without runnable work before it is suspended.
- `Scratch directory`: the ignored directory inside a worktree that holds a suspended sub-session's handoff file.

The defaults above apply to any missing section or field. The running-session limit and the folder for worktrees are in `.vh-adlc/items.yaml`.

## Incidents

Each row is a failure from a real workstream and what stops it: a rule on this page, or `program` for the commands and hooks of
`references/items.md`. If a change drops one of these, the incident can happen again.

| Incident | What happened | Rules |
| --- | --- | --- |
| 1 | Sessions started without a disk check; btrfs metadata filled and the host stopped writing. | program |
| 2 | An urgent request started fourteen sessions while the capacity check said blocked, and the recovery tried to archive them all. | program, S-13 |
| 3 | Spec drafts started while spec reviews were paused for everyone, so they queued behind the same blocker. | S-06 |
| 4 | An interrupted sub-session read the interrupt as an owner stop and refused a peer's resume message. | S-23 |
| 5 | A merged upstream dependency went unnoticed for a day while dependent sessions sat idle. | program |
| 6 | Spec reviews ran 9 and 38 rounds on features whose machinery outweighed their harm. | S-05, S-22 |
| 7 | Plugin upgrades made sessions stale, and replacing them one by one caused churn. | S-30, S-31, S-53 |
| 8 | One watcher matched its own command line and never fired; another read an API error as success. | S-34, S-35 |
| 9 | The orchestrator's own commit skipped a record the default branch requires, and CI went red for every session. | S-33 |
| 10 | The orchestrator settled a question that bent a repository rule instead of asking the owner. | S-03, S-04 |
| 11 | An issue link pointed at the wrong repository, and a relayed technical fact was wrong. | S-26, S-17 |
| 12 | A cluster run and several integration suites ran at once, and every job waited hours on capacity. | S-14, S-48 |
| 13 | A session was archived while still cleaning up, and handoff files in `/tmp` were swept away. | program |
| 14 | Sessions read rules from a shared checkout that another session had moved. | program |
| 15 | The host's remote-control bridge stalled at about twenty workers, and a new session stayed pending until others were archived and it was recreated. | program, S-12, S-46 |
| 16 | On a workstation, the remote-control bridge ran in a terminal multiplexer instead of as a user service. | S-50 |
| 17 | More than fifteen sub-sessions stayed open: finished ones, ones waiting days on an owner answer, ones queued behind one heavy test lane and ones on a stale plugin; the orchestrator cleaned up only after the owner asked. | program, S-73, S-79, S-30, S-82 |
| 18 | A review result went to its author and a summary to the orchestrator, which forwarded the summary to the author again. | S-90 |
| 19 | A specs-only worker was asked to implement, another was told to merge against its brief, and a third got a hook rule without scope; each stopped to ask. | S-91 |
| 20 | Three workers stopped on a spend limit without a message, and a worker with an expired sign-in was found two days later. | S-93, S-94, S-95, S-96 |
