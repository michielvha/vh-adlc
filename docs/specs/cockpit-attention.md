---
status: planned
status_description: "Accepted by the owner at c1d45af2 and broken into tasks; waits for implementation. Builds on the Session Cockpit pane in PR 339."
issue: https://github.com/michielvha/vh-adlc/issues/472
goal: "From any chat's Session Cockpit, the user sees which of their other chats in the same harness are waiting on them, why and for how long, and can go to one, while everything else in the pane stays about the current chat."
covers:
  - plugins/vh-adlc-cockpit/
  - tests/vh-adlc/cockpit/
---

# Plan: Session Cockpit attention across chats

Adds a list of the user's other chats that are waiting on a person to the Session Cockpit pane, raises plan windows near their limit as attention, and fixes the pane's layout to the design the owner accepted in the design lab.

## Context

### Owner summary

Today a chat that needs you shows only a coloured dot in the harness's chat list. The dot does not say why the chat waits or for how long. This feature adds a section named "Other chats that need you" directly under the cockpit's headline. Each row gives the chat's title, the reason (waiting for permission, asked you a question, failed, or finished) and how long it has waited. Rows are ordered by urgency, then by longest wait.

The list covers the same harness only. A Codex pane lists Codex chats and a Claude Code pane lists Claude Code chats. A view across harnesses stays with the workstream dashboard. The rest of the pane does not change its rule: readings, agents and the idle policy show the current chat and nothing else.

Delivery has two steps. Codex comes first and starts with a short spike, because it is unproven that the cockpit's own App Server connection sees wait states for chats the desktop app holds. If it does not, the Codex step stops and comes back to you. The spike also decides two things the thread list alone cannot give: whether Codex can report "finished and unread", and how long a chat has waited. Without a read signal, Codex ships without finished rows only if you say so. On Codex a permission row cannot name the tool.

Claude Code follows through a small record each chat's cockpit writes about itself. Claude has limits you should expect: it has no signal for "read", so a finished chat stays listed until its next turn or for 24 hours, and it has no link that opens a chat, so its rows say to open the chat from the chat list. Only chats where the cockpit is loaded appear. The Claude step starts with its own spike: whether two real chats see each other's records without losing writes, and whether the harness's own list of local sessions can replace or shorten the record.

Stored data stays small: a chat's ID, title, reason, on Claude Code the tool name behind a permission wait, and two timestamps. Question text, command arguments and transcripts are never stored or shown. On Codex nothing is written to disk.

The feature also makes a plan window at 80% used or more an attention item, and records variant D of the design lab as the pane's layout. PR 339 already carries that layout for the current chat. This feature adds the two sections D has beyond it.

Nothing has been built or run against a live host. The lab shows the list with fixture data. The planned proofs are browser checks in Chromium and Firefox, Go handler tests, the Claude mod test runner, a run with two real Claude Code processes, and manual journeys on both desktop apps. One spec review ran; its seven findings are applied in this version. Acceptance authorizes the tasks and the implementation on a feature branch. Merging stays a separate decision.

### Background

The harm: a user who runs several chats at once has to visit the harness's chat list and open chats one by one to learn which one waits on them and why. It happens every time more than one chat is active. A missed permission wait costs the whole time the chat sat idle, and nothing surfaces it later. The simplest alternative without machinery is the chat list as it is, plus the harness's own notifications. The owner uses that today and reports that the dot "isn't useful" because it carries no reason and no wait time (owner, 2026-12-25, relayed by the orchestrating session). The pane is already open beside the chat, so one section there removes the trip to the list.

Native feature check. Codex App Server has a call that lists threads with their name and status, including flags for waiting on approval and waiting on user input, and a notification for read state: `codex app-server generate-json-schema` on codex-cli 0.163.0 emits `thread/list`, `ThreadStatus` with `activeFlags: [waitingOnApproval, waitingOnUserInput]`, `systemError`, and `thread/readState/changed`. The thread object it returns has a nullable `name`, `status`, `updatedAt`, `parentThreadId` and `ephemeral`. It has no read state, no time the status was entered and no tool name, and no request returns read state; it arrives only as the notification.

On Claude Code, the `$.session` reads of the mod API (Claude Code 2.1.332 types: `session.id`, `session.model`, `session.usage`, `session.info`) cover the current session only. The same types define a `ListAgents` tool that lists reachable peer sessions on the machine with `name`, `id`, `type` and `status`, and a plugin can run tools through `$.tool.call`. Nobody has checked what that listing returns for other local chats, or whether its `status` tells a waiting chat from a working one. The types also give each plugin a store described as "a JSON file of the plugin's own", "kept between sessions", and hook inputs carry `session_title`. So Codex gets its native list. Claude Code gets a record in the shared store as the fallback, and the Claude spike checks `ListAgents` first: if it reports wait states it replaces the record, and if it reports only which sessions are alive it is used to drop records of sessions that are gone. The record is retired when the harness reports wait states itself.

The completed [Session Cockpit](session-cockpit.md) feature bound the pane to one chat. Its Scope sent every cross-chat view to the workstream dashboard (`docs/specs/session-cockpit.md:52`) and its first criterion requires that the pane "isolates unrelated chat data" (`docs/specs/session-cockpit.md:116`). The shipped view model enforces it: `observeSession` admits an agent only when its root session is the bound chat (`plugins/vh-adlc-cockpit/claude/hooks/observe.js:112`). That document is complete and stays as written.

The Codex launcher today reads one thread over its own App Server process with `thread/read` (`plugins/vh-adlc-cockpit/codex.go:84`) and serves one snapshot behind a loopback origin check and a bearer token (`plugins/vh-adlc-cockpit/codex.go:174-205`). Its panel already tells the user that "Live activity is unavailable" on that connection (`plugins/vh-adlc-cockpit/codex-client.js:50`), which is why live activity comes from hook events. Those events are routed to a socket named after their own thread and dropped when nobody listens there (`plugins/vh-adlc-cockpit/codex_events.go:83-99`), and the launcher listens only for its bound thread (`plugins/vh-adlc-cockpit/codex.go:249`), so they are no source for other threads. The same doubt about the App Server connection applies to wait states of other threads, and the spike below settles it.

The owner reviewed four layouts in the design lab on 2026-12-25 and chose variant D with two changes: no separate history log, and the account-wide parts kept.

## Scope

In scope:

- A section "Other chats that need you" in the Session Cockpit pane, for chats of the same harness on the same machine and account.
- A plan window at 80% used or more raises an attention item.
- Variant D of the design lab as the pane's layout in the Codex browser pane, and the same order and content in the Claude Code pane within its native elements.
- Codex first, after a spike. Claude Code second.

Out of scope:

- Chats of another harness. A Codex pane never lists Claude Code chats, and the reverse. That view is the [workstream dashboard](https://github.com/michielvha/vh-adlc/issues/259).
- Acting on another chat from the pane: approving, answering or stopping. The pane only names the chat and, where the host allows, links to it.
- Telemetry, agents or policy of another chat. Those stay bound to the current chat as the completed feature requires.
- Idle policies. Observe, Keep warm and Compact when idle are unchanged.
- Terminal surfaces.

This feature supersedes two sentences of the completed Session Cockpit document, for the other-chats section only: its Scope sentence that the cockpit "covers the conversation in front of the user", and "isolates unrelated chat data" in its AC-01. Both still hold for every other part of the pane.

Not handled: read state on Claude Code, the mod API has no signal for it.
Not handled: a link that opens another Claude Code chat, no deep link to a chat is known.
Not handled: Claude Code chats where the cockpit plugin is not loaded, they write no record.
Not handled: the tool name on a Codex permission row, the thread list does not carry it (R-1 F-01).

## Design

### Accepted layout

The layout is variant D of the design lab. The lab files are `tests/vh-adlc/cockpit/design-lab/` on this branch, first complete at commit `946d7122`. `NOTE.md` there records what is wrong with the earlier pane and which part of D came from which variant. `variants/d.js`, `variants/d.css`, `others.js` and `tokens.css` are the reference for order, wording, states and colours. `shots.mjs` and `contrast.mjs` are the checks the lab ran.

The pane's sections, top to bottom:

1. Headline: the current chat's state in words with an icon. It reads "Waiting for you" when one of its agents waits for permission.
2. Other chats that need you.
3. This chat needs attention: permission waits and failures of its agents, context at 80% or more, a plan window at 80% or more.
4. Agents: tree and timeline as two regions, side by side when wide with shared rows, stacked when narrow.
5. Session telemetry as ledger rows, each with its source and age.
6. Idle policy: the chooser with Observe selected and the two alternatives locked, with their reasons.

PR 339 implements sections 1, 3 without the plan window, 4, 5 and 6 in `plugins/vh-adlc-cockpit/panel.js` and `panel.css`. This feature adds section 2 and the plan-window item. The lab drew tree and timeline as one list at narrow widths. The shipped panel keeps two stacked regions there, and this feature keeps the shipped form.

The lab sets styles with `style` attributes, which the launcher's `style-src 'self'` policy blocks (`plugins/vh-adlc-cockpit/codex.go:173`). The implementation uses the panel's own element helper, which sets styles through the CSSOM. The lab's fixture rows also show a command line and a question's text. Under the storage rule below the built list shows neither.

Thresholds: a plan window raises attention at 80% used, by the owner's decision. Context raises attention at 80% and turns to the failure colour at 95%, and cache expiry is noted under two minutes. Those three are the values the accepted lab shows and PR 339 ships.

### The list

One entry per other chat that waits on a person:

| Field | Content |
| --- | --- |
| Title | The chat's title as the harness names it, as plain text, cut to 120 characters. A Codex thread without a name shows "Untitled chat" and the last eight characters of its ID. |
| Reason | One of the four in the glossary. |
| Detail | On Claude Code, the tool's name for a permission wait. Nothing else, and nothing on Codex. |
| Waiting since | When the chat entered this reason, from the source each host section names. Shown as a duration. |
| Link | On Codex, `codex://threads/<id>`. On Claude Code, none. |

Order: reason, in the glossary's order, then longest wait first. The pane shows five rows and then one line with the count of the rest. The current chat is never listed. A fork of the current chat is another chat and is listed. Child agents are not chats and are not listed.

With no entry the section shows one line, "No other chat needs you." When the source cannot be read it shows that other chats are not reported, with the age of the last good read once there was one. The rest of the pane keeps updating in both cases.

The list is read on its own schedule, every five seconds, and never delays the current chat's snapshot. A failed or slow read leaves the last list in place for 60 seconds, marked with its age, and then replaces it with the not-reported line.

### Codex

Step 1 is a spike with three disposable threads in the Codex desktop app: one waiting on an approval, one waiting on a question, one finished and not opened since. It answers these questions and records the result in `tests/vh-adlc/cockpit/README.md`:

1. Does `thread/list` on the cockpit's own App Server process return the desktop-held threads with `waitingOnApproval` and `waitingOnUserInput`, or `notLoaded`?
2. While a thread waits, does its `updatedAt` stay at the moment the wait began?
3. Does a connection the launcher keeps open receive `thread/readState/changed` for desktop-held threads, and can it learn the read state of a thread that was already unread when it connected?
4. What does a thread whose last turn ended in an error report as its status?
5. Does a `codex://threads/<id>` link opened from the in-app browser switch the app to that thread?

A `notLoaded` answer to question 1 blocks the Codex step: the document moves to `blocked` naming that result and the owner decides. The hook events are not a second source, for the reason Background gives.

The other answers set these behaviours:

- Waiting since is the thread's `updatedAt` when question 2 is yes. Otherwise it is the moment the launcher first saw the wait, and the row reads "at least" before the duration.
- Finished rows need a yes to question 3. With a no, the owner decides whether the Codex step ships without finished rows, because the thread list cannot tell a finished chat from one that never ran.
- Failed is the `systemError` status. If question 4 shows a failed turn reports something else, failed rows on Codex cover `systemError` only and the README says so.
- A no to question 5 leaves Codex rows without a link, worded as on Claude Code.

The launcher asks for non-archived threads without turns, drops the bound thread, ephemeral threads and threads with a parent, and maps `waitingOnApproval` to waiting for permission, `waitingOnUserInput` to asked a question and `systemError` to failed. Today it starts an App Server process for one read and stops it (`plugins/vh-adlc-cockpit/codex.go:42-63`). The list needs one process kept for the life of the launch, which also receives the read-state notifications. The launcher keeps the result in memory and serves it inside the existing snapshot response. Nothing about other threads is written to disk.

Read scope. The read credential stays what it is: one token per launch, read-only, loopback, same origin and expiry checks. What it can read grows by the entry fields above for the account's other threads. It never returns a thread's preview, working directory, turns or model. The agent in a Codex chat can operate the in-app browser and so can read these titles. They are the same user's chat titles in the same app, which the app's own chat list already shows that agent's user. The handler still rejects writes, foreign origins and missing or wrong credentials for the widened response.

### Claude Code

Each chat's cockpit mod writes one record about its own chat to the plugin store under a key that holds the session ID, so two chats never write the same key. It writes when a permission request is left undecided (waiting for permission, with the tool name), when the chat asks the user a question, when a turn ends in an error, and when a turn completes (finished). A wait record is removed as soon as the wait is decided: when the tool runs, fails or is denied, and when the question is answered. The mod already hooks those three tool events (`plugins/vh-adlc-cockpit/claude/hooks/register.js:116-133`). Every record is removed when a new turn starts and when the session ends. A pane reads all records, drops its own, and drops any record older than 24 hours.

Limits, stated in the pane's help: finished means the turn completed and no new turn has started. Rows carry no link and say to open the chat from the chat list. Chats without the plugin loaded are absent.

The Claude step starts with a spike in two real Claude Code processes that share the plugin's store, recorded in the trial README:

1. Does a record one process writes appear in the other's `$.store` reads without a restart, and within how long?
2. When both write their own key at the same moment, repeated 50 times, are both records always present afterwards?
3. What does `ListAgents`, run through `$.tool.call`, return for the other chat: is it listed, and does `status` tell a chat that waits from one that works?

A no to question 1 or a lost record in question 2 stops the Claude step and returns it to the owner, and Codex ships without it. The answer to question 3 is used as Background says. The mod test runner answers the store from memory, so it proves the record logic and nothing about the file.

### Storage rule

Stored per other chat, on Claude Code only: session ID, title, reason, tool name, waiting-since and written-at. Never stored and never shown: prompt or question text, command arguments, tool input or output, transcripts, working directories. Records are removed on session end and after 24 hours. An unknown record format is ignored. The store holds at most 200 records and drops the oldest first.

### Failure, retry and upgrade

A list read that fails changes only the other-chats section. A record that outlives a crashed Claude session expires after 24 hours. An older cockpit ignores the new store keys, and a newer one ignores records it cannot parse, so installing or removing this version needs no migration. There is no change that breaks an existing install.

### Glossary

| Term | Meaning |
| --- | --- |
| Other chats that need you | Chats of the same harness, other than the current one, that wait on a person. |
| Waiting for permission | The chat or one of its agents asked to use a tool and has no decision yet. |
| Asked you a question | The chat stopped to ask the user something and has no answer yet. |
| Failed | The chat stopped on an error. On Claude Code its last turn ended in one. On Codex the thread reports a system error. |
| Finished | The chat's last turn completed and the user has not continued it. On Codex only while the thread is unread, and only if the spike finds a read signal. |

## Acceptance Criteria

- [ ] AC-01: In the Codex pane, every other Codex chat that waits on a person appears under "Other chats that need you" with its title or the untitled form, its reason in words, how long it has waited and a way to reach it, ordered by reason and then longest wait, five rows and a count of the rest. The reasons are waiting for permission, asked you a question and failed, and finished where the spike found a read signal. The current chat, child agents, archived and ephemeral threads never appear. A chat leaves the list within ten seconds of no longer waiting.
- [ ] AC-02: In the Claude Code pane, every other Claude Code chat with the cockpit loaded that waits on a person appears with its title, reason and wait time. A chat whose permission request or question has been answered leaves the list within ten seconds. A finished chat leaves the list when its next turn starts or after 24 hours. Rows carry no link and tell the user to open the chat from the chat list. Two chats writing at the same moment both appear.
- [ ] AC-03: A pane lists chats of its own harness only.
- [ ] AC-04: The current chat's telemetry, agents and idle policy never include data from another chat, and they keep updating while the other-chats source is unreadable. The section then says other chats are not reported and, after a good read, how old the last one is.
- [ ] AC-05: Only a chat's ID, title of at most 120 characters, reason, two timestamps and, on Claude Code, a tool name are stored or served. Question text, command arguments, previews, working directories and transcripts are never stored, served or shown. The Codex launcher writes nothing about other threads to disk, and its handler rejects writes, foreign origins and missing or wrong credentials for the widened response. Claude records are gone after session end and after 24 hours.
- [ ] AC-06: A plan window at 80% used or more appears under "This chat needs attention" with its reset time. A window below 80% and an unreported window raise nothing.
- [ ] AC-07: Both panes show the sections in the accepted order with every state named in words. The Codex browser pane does so in light and dark themes, at 320 and 960 pixels wide without horizontal scrolling. There a new snapshot or list changes the pane in place: keyboard focus and the position of unchanged rows stay, and nothing animates under reduced motion.
- [ ] AC-08: The installed help and the plugin README use the glossary terms with these meanings and state Claude Code's limits: no read signal, no link, and only chats with the cockpit loaded.

## Test Plan

| Criterion | Proof |
| --- | --- |
| AC-01 | Go test of the launcher's list mapping with a recorded `thread/list` reply: each status, a thread without a name, the bound thread, a child thread, an archived and an ephemeral thread, six waiting threads, a thread that stops waiting, and the waiting-since source the spike selected. Where the spike found a read signal, a recorded `thread/readState/changed` sequence adds and removes a finished row. Browser check in `tests/vh-adlc/cockpit/observe-browser.mjs` in Chromium and Firefox for order, the five-row cut and the count line. Manual journey on the Mac with three disposable Codex threads: one waits on an approval, one on a question, one is the bound chat; the pane lists the two others, the link opens the right thread, and each row leaves within ten seconds of being answered. |
| AC-02 | `claude plugin test` fixture for the record logic, with three sessions on the runner's in-memory store: a permission wait, a question, a completed turn and the pane's own session; then the permission is approved, the question answered, a new turn starts, a session ends, and a record is dated 25 hours ago. Scripted run with two real Claude Code processes on one store: each writes its own key at the same moment 50 times and both records are present every time, and a record written by one is listed by the other within ten seconds. Manual journey in Claude Code desktop with two disposable chats: approve the waiting chat's request and watch its row leave. |
| AC-03 | Browser check with a fixture that holds entries of both harnesses: the Codex pane shows only Codex entries. The Claude store is the Claude plugin's own file, which Codex never writes; the Claude fixture holds one record of an unknown format and the pane omits it. |
| AC-04 | Unit test of the view model: a snapshot whose other-chats entries carry agents and telemetry fields leaves the current chat's view unchanged. Browser check: the list source fails while snapshots continue; readings advance, the section shows the not-reported line with an age, and after 60 seconds drops the old rows. |
| AC-05 | Go test: the served snapshot for a list reply that includes preview, working directory and turns contains none of them, and a title of 300 characters is cut to 120. Handler tests repeat the existing wrong-origin, wrong-credential and write cases against the widened response. Test that the launcher's state directory holds no other-thread data after a run. Claude fixture: a permission request with a command argument stores only the tool name and a question with text stores no text; records are absent after session end and after expiry. |
| AC-06 | Browser check with windows at 79.9%, 80% and unreported: only the 80% window raises an item, and it shows the reset time. |
| AC-07 | Browser check in Chromium and Firefox at 320 and 960 pixels, light and dark: section order, no horizontal overflow, states present as text. The existing in-place check extended to a list change: focus and row positions kept. The lab's `contrast.mjs`, pointed at the panel's colour tokens: text 4.5:1, marks 3:1. Reduced-motion run reports no running animation. `claude plugin test` render check of the Claude pane: the sections appear in the accepted order and each listed chat's reason is present as text. |
| AC-08 | `TestCockpitHelpInCoreBinary` extended to the new terms and the three limits; a check that `plugins/vh-adlc-cockpit/README.md` and the Claude plugin README contain them. |

## Implementation Phases

1. Spike on Codex, recorded in the trial README. Decides the Codex source or blocks the feature.
2. Codex: the list in the launcher and the snapshot, the section and the plan-window item in the panel, their tests.
3. Claude Code: its spike, then the store records, the section and D's order in the native pane, their tests.
4. Help and README.

## Tasks

- [ ] T1 `tests/vh-adlc/cockpit/codex-list-trial.py`, `tests/vh-adlc/cockpit/README.md` - a trial script that keeps one App Server connection open, calls `thread/list` and prints each thread's status, `updatedAt` and any `thread/readState/changed` it receives; the README records the answers to the five Codex spike questions from three disposable desktop threads, with the client version. Done when all five answers are written down. A `notLoaded` answer to question 1 stops the list here and moves the document to `blocked`; a "no" to question 3 goes to the owner before T6 (AC-01)
- [ ] T2 `plugins/vh-adlc-cockpit/codex_list_test.go` - failing Go test of the list mapping over a recorded `thread/list` reply: each status, a thread without a name, the bound thread, a child thread, an archived and an ephemeral thread, six waiting threads, a thread that stops waiting, the waiting-since source T1 selected, a 300-character title cut to 120, and no preview, working directory or turns in the result; fails because the mapping does not exist (AC-01, AC-05)
- [ ] T3 `plugins/vh-adlc-cockpit/codex_list.go`, `plugins/vh-adlc-cockpit/codex.go` - one App Server process kept for the life of the launch, `thread/list` read every five seconds without turns, the mapping, results held in memory only; T2 passes (AC-01, AC-05)
- [ ] T4 `plugins/vh-adlc-cockpit/codex_test.go` - failing handler tests: the snapshot carries the other chats; wrong origin, wrong or missing credential and writes are rejected for the widened response; a failed list read leaves the bound chat's snapshot served, with the age of the last good list; the launcher's state directory holds no other-thread data after a run (AC-04, AC-05)
- [ ] T5 `plugins/vh-adlc-cockpit/codex.go` - the list and its read state and age served inside the existing snapshot response; T4 passes (AC-04, AC-05)
- [ ] T6 `plugins/vh-adlc-cockpit/codex_list_test.go`, `plugins/vh-adlc-cockpit/codex_list.go` - finished rows from a recorded `thread/readState/changed` sequence, test first: a row appears for an unread idle thread and leaves when it is read. Built only if T1 found a read signal; otherwise this task stays unticked with the owner's decision from T1 written under it (AC-01)
- [ ] T7 `tests/vh-adlc/cockpit/observe.test.ts` - failing unit tests of the other-chats projection: the current chat dropped, order by reason then longest wait, malformed and unknown-format entries dropped, entries of another harness dropped, a list older than 60 seconds reported as not available with its age, and entries that carry agent or telemetry fields leave the current chat's view unchanged; fails because the projection does not exist (AC-01, AC-03, AC-04)
- [ ] T8 `plugins/vh-adlc-cockpit/claude/hooks/observe.js` - the other-chats projection beside `observeSession`, after `observeOthers` in the lab's `others.js`; T7 passes (AC-01, AC-03, AC-04)
- [ ] T9 `tests/vh-adlc/cockpit/observe-browser.mjs`, `tests/vh-adlc/cockpit/observe-browser.html`, `tests/vh-adlc/cockpit/observe-fixture.js` - failing browser checks in Chromium and Firefox at 320 and 960 pixels, light and dark: the section order with "Other chats that need you" second, each reason as text, five rows then the count line, only entries of the pane's harness, the not-reported line with an age while snapshots keep advancing and the old rows gone after 60 seconds, plan windows at 79.9%, 80% and unreported with only the 80% one raising an item that shows its reset time, a list change keeping focus and row positions, no horizontal overflow, and no running animation under reduced motion; fails because the section and the plan item do not exist (AC-01, AC-03, AC-04, AC-06, AC-07)
- [ ] T10 `plugins/vh-adlc-cockpit/panel.js`, `plugins/vh-adlc-cockpit/panel.css`, `plugins/vh-adlc-cockpit/codex-client.js` - the section and the plan-window attention item, drawn with the panel's own element helper so no style attribute is set, with unique row keys; T9 passes and `codex-launch.mjs` still passes (AC-01, AC-03, AC-04, AC-06, AC-07)
- [ ] T11 `tests/vh-adlc/cockpit/contrast.mjs` - the lab's contrast check pointed at the colour tokens in `panel.css`; it exits 0 with text at 4.5:1 and marks at 3:1 in both themes, and exits 1 when a token is changed to fail (AC-07)
- [ ] T12 `tests/vh-adlc/cockpit/README.md` - the manual Codex journey on the Mac recorded with client version: three disposable threads, one waiting on an approval, one on a question, one bound; the pane lists the two others, the link opens the right thread, and each row leaves within ten seconds of being answered (AC-01)
- [ ] T13 `tests/vh-adlc/cockpit/claude-store-trial.sh`, `tests/vh-adlc/cockpit/README.md` - a script that starts two real Claude Code processes on one plugin store; the README records the answers to the three Claude spike questions with the client version. Done when all three are written down. A "no" to question 1 or a lost record in question 2 stops the Claude step and returns it to the owner (AC-02)
- [ ] T14 `tests/vh-adlc/cockpit/claude-observe.fixture.ts` - failing mod-runner tests: a permission wait stores the tool name and no command argument, a question stores no text, an approved request and an answered question leave the list, a completed turn lists as finished, a new turn and a session end remove the record, a record dated 25 hours ago and one of an unknown format are omitted, the pane's own session is omitted, and the pane renders the sections in the accepted order with each listed chat's reason as text and no link; fails because the mod writes no records (AC-02, AC-03, AC-05, AC-07)
- [ ] T15 `plugins/vh-adlc-cockpit/claude/hooks/register.js` - the store records, the other-chats section and the accepted section order in the native pane, using what T13 found about the harness's own session list; T14 passes and the existing fixture tests still pass (AC-02, AC-03, AC-05, AC-07)
- [ ] T16 `tests/vh-adlc/cockpit/claude-store-trial.sh`, `tests/vh-adlc/cockpit/README.md` - the scripted run against the built mod, recorded: two real processes write their own key at the same moment 50 times and both records are present every time, and a record written by one is listed by the other within ten seconds (AC-02)
- [ ] T17 `tests/vh-adlc/cockpit/README.md` - the manual Claude Code desktop journey recorded with client version: two disposable chats, the waiting chat appears in the other's pane, and its row leaves after the request is approved (AC-02)
- [ ] T18 `cmd/vh-adlc/main_test.go`, `tests/vh-adlc/cockpit/marketplace.test.ts` - failing checks that `vh-adlc cockpit --help`, `plugins/vh-adlc-cockpit/README.md` and `plugins/vh-adlc-cockpit/claude/README.md` use the glossary terms and state the three Claude Code limits; fails because none of them mentions the list (AC-08)
- [ ] T19 `plugins/vh-adlc-cockpit/cli.go`, `plugins/vh-adlc-cockpit/README.md`, `plugins/vh-adlc-cockpit/claude/README.md`, `plugins/vh-adlc-cockpit/skills/session-cockpit/SKILL.md` - the help and README text; T18 passes (AC-08)

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-25 | R-1 | spec | `5fbff1eda3d3af3c40b10955d78e6ca241d9646d` | claude-opus-5-5 | procedural | Advisory pass on the host vh-adlc-reviewer, opus requested, because Codex rejects the configured model for this account. Six should-fix findings and one nit. |
| 2026-12-25 | R-1 | spec | `c1d45af2` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design, Codex (mapping paragraph and spike questions); Design, The list (Waiting since, Detail, Title); Glossary (Failed, Finished); AC-01
EVIDENCE: `codex app-server generate-json-schema` (codex-cli 0.163.0) into /tmp: the `Thread` object in v2/ThreadListResponse.json has `name` ("Optional user-facing thread title", nullable), `status`, `updatedAt`, `recencyAt`, `parentThreadId`, `ephemeral`, and no read state, no time the status was entered, and no tool name. Read state exists only in the `thread/readState/changed` notification; no client request returns it (ClientRequest.json lists `thread/list`, `thread/read`, `thread/loaded/list`, none for read state). `systemError` is a thread status, while the glossary defines Failed as "The chat's last turn ended in an error", which `thread/list` without turns cannot see. The launcher today spawns a fresh `codex app-server` per read and kills it (`plugins/vh-adlc-cockpit/codex.go:43-62`), so no subscription would exist to receive read-state notifications. So "maps ... idle with unread state to finished" cannot be done from `thread/list`, "Waiting since: When the chat entered this reason" and "longest wait first" have no Codex source for a thread already waiting when the pane opens, a permission row's tool name has no Codex source, and a thread with a null `name` has no defined title because the preview is forbidden. The spike's three questions cover none of these.
PROPOSAL: Add spike questions for read state (does a persistent connection receive `thread/readState/changed` for desktop-held threads, and what is the initial state) and for failure, and state in Design the Codex source for waiting-since (for example first observed by the launcher, marked as such), that Codex permission rows carry no tool name, and what a null `name` shows. Align AC-01 and the glossary with what Codex can report.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design, Codex (spike question 2 and the hook-event fallback); Owner summary
EVIDENCE: `RecordCodexHook` routes each event to a socket named by a digest of that event's own thread ID and drops it when nobody listens (`plugins/vh-adlc-cockpit/codex_events.go:83-99`, comment "With the panel closed there is no listener"); the launcher listens only on its bound thread's socket (`listenCodexEvents(eventsDir, thread.ID)`, `plugins/vh-adlc-cockpit/codex.go:250`). The recorded kinds are `SessionStart, UserPromptSubmit, PreModelRequest, PermissionRequest, SubagentStart, SubagentStop, Stop, Interrupt` (`codex_events.go:20-23`), with no question or failure kind. So events of other threads never reach the launcher as built, spike question 2 is a "no" by construction, and even with rerouting a hook source sees only transitions after the pane opened, so a chat already waiting at launch is missed and AC-01's "every other Codex chat that waits" cannot be met from it.
PROPOSAL: Either state the routing change the fallback needs (a shared listener for other threads, still memory-only) and the limit that chats already waiting at launch are absent, or drop the hook fallback and let a "notLoaded" answer block the Codex step directly.

FINDING: F-03
KIND: judgement
SEVERITY: should-fix
WHERE: Design, Claude Code (write and remove events); AC-02
EVIDENCE: Design: the mod "writes when a permission request is left undecided ... when the chat asks the user a question ... It removes the record when a new turn starts and when the session ends." Approving a permission or answering a question continues the same turn, so nothing clears the record: other panes keep showing "Waiting for permission" or "Asked you a question" for a chat that no longer waits, until the turn completes. The existing mod already hooks `classic.PostToolUse`, `classic.PostToolUseFailure` and `classic.PermissionDenied` (`plugins/vh-adlc-cockpit/claude/hooks/register.js:116-128`), which mark the decision. AC-02 only bounds removal of a finished chat, so the stale wait would pass its proof.
PROPOSAL: Remove or replace the record when the waiting tool call is decided (PostToolUse, PostToolUseFailure, PermissionDenied, or the answer to AskUserQuestion), and add to AC-02 and its fixture that an answered wait leaves the list.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Context, Background (Native feature check)
EVIDENCE: The check states "The Claude Code mod API has no call that lists other sessions". The cited types (claude-code.d.ts, 2.1.332) define a `ListAgents` tool whose result has `sections[].rows[]` with `name`, `id`, `type`, `status` (line 28601), described with peer sessions on this machine ("Recipient: a peer session name from ListAgents", line 24236; "Ask a session ON THIS MACHINE to send you ONE notice when it next goes idle", line 24250), and plugins can run tools through `$.tool.call` (line 172). The document records no check of whether this native peer listing gives the other sessions, their titles or a wait state, or at least liveness that would retire crashed records sooner than 24 hours.
PROPOSAL: Record whether `ListAgents` through `$.tool.call` lists other local Claude Code chats and what its `status` reports, and either use it or say why the store fallback is still needed and when it is retired.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Test Plan, AC-02; Design, Claude Code (Concurrent writes)
EVIDENCE: `claude plugin test` answers `$.store` through `mock.store`, "a store in memory" (claude-code.d.ts line 22650). A fixture where "two sessions write in the same tick and reads both records back" over that mock passes whether or not the real store file loses a concurrent write, and it cannot show that a live session's `$.store.get`/`keys` sees another process's writes at all (the type only says the store is "A JSON file of the plugin's own ... kept between sessions and hot reloads"). Design says "The implementation proves with two sessions writing at once that neither record is lost", and the stop condition depends on that proof; the manual journey with two chats does not write at the same moment.
PROPOSAL: Make the concurrent-write and cross-session read proof a manual or scripted run with two real Claude Code processes on one store file, with a pass condition, and keep the mock fixture for record logic only. Add stale reads to the stop condition.

FINDING: F-06
KIND: judgement
SEVERITY: should-fix
WHERE: Scope (Variant D in the Claude Code pane); AC-07; Test Plan, AC-07
EVIDENCE: Scope promises "the same order and content in the Claude Code pane within its native elements" and Phase 3 builds "D's order in the native pane", but every AC-07 proof is a browser check, `contrast.mjs` or the in-place browser check, which exercise the Codex panel (`panel.js`), not the Claude native pane rendered by `register.js` `ui.render`. A Claude pane with the wrong section order passes AC-07.
PROPOSAL: Add a `claude plugin test` render check of section order (and in-place update where it applies) for the Claude pane, or state in AC-07 which pane it covers and add a criterion for the Claude pane.

FINDING: F-07
KIND: factual
SEVERITY: nit
WHERE: Test Plan, AC-03; Design, Storage rule; AC-05
EVIDENCE: AC-03 proof: "The Claude fixture store holds a record tagged for Codex and the Claude pane omits it." The storage rule lists the only stored fields (session ID, title, reason, tool name, waiting-since, written-at) with no harness tag, and the Claude store is the plugin's own file under the Claude Code configuration directory, which Codex never writes. The fixture tests a field the design forbids, and the pane would omit it only as an unknown format.
PROPOSAL: Describe the AC-03 Claude fixture as a record of an unknown format, or drop that half of the row and rely on the store being Claude-only.
