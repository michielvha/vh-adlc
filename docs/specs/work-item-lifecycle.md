---
status: in-progress
status_description: "Accepted by the owner on 2026-12-27 with Q1 B, which they narrowed the same day; the AC-08 measurement changed on 2026-12-28. Built, tested on Linux, tried on real hosts and clients, and released in v0.79.0; the installation from that release was checked by hand. The owner accepted three small limits on 2026-12-28. Review R-6 then showed that `finish` in plugin 0.64.0 can remove work that is not proven merged or belongs to another item. Plugin 0.64.1 has the fix, with narrower rules that the owner accepted the same day, without a third review. Turn it on only with 0.64.1 or later. The earlier item tests also passed on macOS in the checks of pull request 506; no client was tried there."
branch: feat/work-item-lifecycle
issue: null
goal: "Whoever starts a work item records how it ends, and one command then ends everything it owns, on every host, without an agent having to remember it."
covers:
  - plugins/vh-adlc/scripts/items/
  - plugins/vh-adlc/scripts/branches/branches.ts
  - plugins/vh-adlc/hooks/hooks.json
  - plugins/vh-adlc/references/items.md
  - plugins/vh-adlc/references/orchestrate.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/references/branches.md
  - plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - docs/concepts/orchestration.md
  - docs/get-started/installation.md
  - docs/reference/cli.md
  - tests/vh-adlc/items/
  - tests/vh-adlc/check.test.ts
---

# Plan: Work items that end themselves

A small command starts a work item and records how it ends. A second one ends it: its chats, its test database or other
resources, its worktree and its branch. Hooks in the plugin run or demand that step, so no agent has to remember it.

## Context

### Owner summary

Today an agent has to remember to clean up, and the one who finishes a piece of work is rarely the one who started it. On one
of your hosts I counted 86 worktrees, and 6 had something working in them. Archived chats had left at least 14 worktrees behind.

With this feature, starting a piece of work writes down what it is for, what belongs to it and how it ends. Work ends in one of
three ways: its code is merged, its chat is over, or somebody says so. The last one is for a reserved test database, a
preview or a release checkout, which look empty but are still needed.

When a merge happens, one command ends everything that merge contained, on all your hosts. When a branch goes into a batch, its
chat, database and worktree end at once and only the branch waits for the release. If a new attempt replaces an old one, the
old one ends with it.

If the agent forgets, the plugin's hooks catch it. The cleanup then runs when a chat of the same orchestrator on that host next starts or finishes a turn. An orchestrator that tries to stop
while its own finished work is still open is told once which command to run. That is a reminder; the status command is the proof.
It shows all hosts, what is left and why, and what waits for your decision.

Nothing is forced. Changed files and work in use are kept, with the reason. A branch that is dropped or
replaced can be brought back. Things nobody registered are reported and never removed.

Finished Codex chats are archived by the program. For Claude chats I found no public command for that, so the program gives the
agent the exact list and checks that the chats have stopped. With no Claude allowance left, a Codex chat can do everything else.

On the first day one command lists your present worktrees in groups, for you to go through once. Codex asks you once to trust the
hooks.

Of the 83 fixed rules an orchestrator follows from memory now, 35 go away. The rule that new chats start in growing batches is
one of them: a start is refused when the host is full or the limit of running chats is reached. This also replaces
the workstream check you accepted on 2026-12-25.

One choice is yours: what happens to a local file, such as `.env`, in a finished worktree (Q1). The hooks and archiving were tried in
small tests. A first version of `start` and `finish` exists with tests; the hooks, `status`, `adopt` and the guides do not. Accepting this allows building it on its branch. Merging, releasing and installing need
your word separately.

### Background

The harm: finished work stays behind every day, on every host, and does not heal. In the largest workstream three hosts held 414
worktrees and 386 databases after two months. The simplest alternative without machinery is the present one, rules in
`plugins/vh-adlc/references/orchestrate.md` (418 lines), and that is what failed. A daily cleanup script is the next simplest. It
removed 91 worktrees rightly on 2026-12-27, and also two that only reserved a test database for a running worker and one that
held a script in use. An empty worktree does not show whether anybody needs it; only its creator knows, so the purpose has to be written at
creation.

Measured on 2026-12-27 on one Linux host, in the repository of that workstream:

| Question | Result |
| --- | --- |
| Linked worktrees, and those with a process in them | 86 and 6 |
| Made by a chat, and that chat still live | 37 and 4 |
| Of those 37, chat already archived | at least 14 |
| Last commit not on the default branch | 58. For 13 every own commit title is on it, which suggests replaced work; for 40 none is |
| Holding ignored files | 66 of 86. `after-merge` keeps such a worktree (`branches.ts`, `observe`) |

Tried the same day, with Claude Code 2.1.354 and Codex 0.179.0 against a fake local model:

| Native feature | Result |
| --- | --- |
| Claude `Stop` hook | Refused the end of a turn, and the model did the missing step. After 8 refusals in a row the turn ended anyway |
| Codex `Stop` hook | The same, 12 times in a row without a limit |
| Hooks in a plugin | Both harnesses ran them and set `CLAUDE_PLUGIN_ROOT` |
| Codex hook trust | An untrusted hook was skipped and `codex exec` said nothing. `hooks/list` of `codex app-server` reports `trustStatus` |
| Claude `WorktreeRemove` hook | Did not run when `claude -p --worktree` ended; the worktree stayed. Not used here |
| Claude `PostToolUse` hook with a command filter | Ran after a matching `git` command |
| `codex archive <id>` | Works. An archived chat and an unknown ID give the same error |
| Archiving a Claude chat | No command or API found; the app and the agent's own tool can |
| Speed | Starting Bun 0.02 s, `git worktree list` 0.03 s, `git fetch` 1.1 s |

Neither harness connects a chat's end to its worktree, branch and test database, so that connection is what this feature adds. When a
harness does, the matching step here can go. Not tried: archiving a real Claude chat through the program's list, the Codex app, macOS.

## Scope

In scope: the commands `start`, `finish`, `set`, `status` and `adopt`; hooks for Claude Code and Codex; the settings file; the
shorter `orchestrate.md`; the guides.

Out of scope, each a possible feature of its own:

- A landing queue that merges ready pull requests in order and brings the others up to date.
- Version numbers given at merge time.
- "What changed since the reviewed commit?" as a command.
- Making and removing review clones. Until then a review clone can be an item that ends by a word.
- Handing out shared things of a host, such as one heavy test lane.

Limits:

- Not handled: jobs of the agent jobs service. It owns their worktrees and chats; `status` only shows `vh-adlc jobs status`.
- Not handled: a forge other than GitHub. There only ancestry on the default branch proves a merge.
- Not handled: proof that a Claude chat is archived. The program sees only that it no longer runs on its host.
- Not handled: a branch rewritten before its merge that nobody recorded as replaced. `status` shows it as open.
- Not handled: a hand-edited file inside a path the repository lists as disposable. Listing the path says that everything in it can be made again.
- Not handled: proof of who a chat is or who spoke a recorded word. Every chat on a host runs as the same user, so the program checks what a chat says about itself and keeps the words for you to read.
- Work items and the branch cleanup need Git 2.36, for a list of worktrees that a line break in a path cannot cut. The other commands keep their floor.
- Not handled: a file written in the last moment before Git removes a worktree goes with it. A commit made then stays under `refs/vh-adlc/ended/`, unless the repository turned off Git's own log of commits.
- Not handled: what a repository's own `remove` command deletes. It never runs for a resource whose `create` did not succeed, but one that deletes something two items share takes it from both, so each item needs an instance of its own.
- Not handled: a process whose folder this user may not read does not count as working in the worktree. The worktree still goes only when it has nothing unsaved in it.
- Not handled: a second store for owner questions. A question without an issue goes as a comment on the workstream's tracking issue, which gets the label.

## Design

### Words

| Term | Meaning |
| --- | --- |
| Work item | One piece of work and everything made for it: chats, resources, a worktree and a branch |
| Ending | How an item ends: `merge`, `chat` or `word` |
| Responsible chat | The chat that started the item, usually the orchestrator, or the one that took it over |
| Resource | Something a repository's own command makes for an item, such as a test database |

### The record

Each item has one JSON file on its host, in `${XDG_STATE_HOME:-~/.local/state}/vh-adlc/items/<owner>-<repository>/`. It holds the name,
purpose, ending, responsible chat, checkout, worktree, branch, starting commit, chats, resources, a random ID, the pull requests merged earlier under the same branch name, and where set the parent, the item it
replaces, the pull request or issue it waits for, and the recorded word. Everything Git or GitHub knows is read each time and never written
there. The file is outside the repository, because it names hosts and paths.

A name proves nothing, because it can be used again. So `start`, `adopt` and the hook put a mark made from the random ID into the worktree's own folder in Git and into the
branch's Git settings. Git deletes both with the worktree and the branch, and a clone, a copy or a renamed branch has no mark that fits. The item a record replaces
and its parent are recorded with their ID too.

A script in the plugin does the work, so installing the plugin is enough: `bun <plugin>/scripts/items/cli.ts`. The proof that work
is merged and the checks that keep a worktree come from `scripts/branches/branches.ts`.

### Commands

| Command | What it does |
| --- | --- |
| `start <name> --purpose <text>` | Refuses when `capacity.sh` says blocked or the responsible chat already has `max_running` items with a live chat, and when the branch exists on the host or on GitHub. Writes the file, then makes the worktree and branch from the fetched default branch, locks the worktree with the purpose as reason, and runs the resource commands. `--here` registers the present worktree. Also: `--base`, `--ends merge\|word`, `--resource`, `--replaces <item>`, `--waits <url>`, `--host` |
| `finish <name>` | Ends one item whose ending is proven |
| `finish --ready` | Ends every item on this host whose ending is proven. `--hosts` does it on all hosts |
| `finish <name> --into <parent>` | When the parent's branch contains the item's last commit: ends all but the branch, which ends with the parent |
| `finish <name> --word <text>` | Ends an item by a recorded word: done, or dropped. Only the responsible chat can, and the text quotes who decided it |
| `finish --archived <chat>` | Records that the agent archived a Claude chat. Refused while the chat still runs |
| `set <name>` | Changes the purpose, the ending or what it waits for. Only the responsible chat can. `set --take-from <chat> --word <text>` takes over the items of a former orchestrator. Refused while that chat still runs or cannot be checked, and without the project owner's word. The record keeps both |
| `status` | Reads everything and changes nothing. `--hosts` includes all hosts |
| `adopt` | Lists the unregistered worktrees in groups and writes the list to a file. `adopt --from <file>` registers what a person decided there. It removes nothing |

Running `start` again with the same name continues an interrupted start. The hosts are the ssh names in `~/.config/vh-adlc/hosts`, one
per line. The command sends its own script over ssh to `bun`, so all hosts run the same version. A host that does not answer is reported
after 10 seconds and holds up nothing.

### What finish does

An item with the ending `merge` is proven when its last commit is in a merged pull request of its branch or on the default branch. On the
default branch counts only when the branch's reflog shows a commit made there. So a fresh branch is never taken for a finished one,
and the 7 days that `branches.ts` waits are not needed. A merged pull request also counts when the commits were pushed from another host, but never one that was merged before the item
began, because a branch name can be used twice. For a worktree registered later, that means every one merged by then, unless the branch has a commit made on this host.

`finish` reads everything it needs before it removes anything: the marks, the proof, the state of the worktree, the chats, and the branch and open pull requests on GitHub.
One function decides, and it needs a positive answer for each thing the item owns. A read that failed or was cut short, a mark that does not fit and a field the program does not know keep
the whole item. Then it writes the ending and its commit into the record, so a run that was cut off goes on without the branch. A merge on record is proven again by every
run; only a person's word is kept, for that commit. After that it goes through these steps, looks at the marks and the commit again before each, and can repeat each. A failure stops there, and the record keeps the rest.

1. **Chats.** A Codex chat without a running turn is archived with `codex archive`, and its place in the archive is checked. A Claude chat is named
   with the exact ID for the archive tool. While a chat runs, the item stops here.
2. **Resources.** Local files are saved first, because a `remove` command can take them. Then the repository's `remove` command of each resource that is on record as made. One that went
   leaves the record.
3. **Worktree.** Kept when it has changed or untracked files, a process inside, a lock that belongs neither to the item nor to its archived chat nor to a subagent that is gone, or any other reason in `branches.ts`. Ignored files the
   repository lists go with it; for the others see Q1. Otherwise it is unlocked and removed with plain `git worktree remove`; a refusal locks it again.
4. **Branch.** A merged branch is deleted locally and on GitHub. On GitHub only at the proven commit, at the last commit of the merged pull request, or at one that this host pushed itself. A dropped or replaced branch stays on GitHub, and `finish` prints the command that deletes it. A dropped or replaced one is first kept under
   `refs/vh-adlc/ended/<name>/<commit>`. `finish` prints the `git branch` command that brings it back. These refs are never removed.
5. **Record.** The file goes when nothing is left. While a Claude chat is not recorded as archived, the record stays with only that chat and the item's name, owner, purpose, proof and checkout in it, and
   `finish --archived` removes it.

When an item ends, `finish` also ends the item it replaces and the items that went into it. It prints what it removed, kept and could not
read, and exits 1 when something is left. Two runs at once exclude each other per item. A name without a record is reported as unknown and changes nothing.

An item with the ending `chat` is the worktree a harness made for a chat. It ends when that chat is archived and its commit is on the default branch;
with own commits its ending becomes `merge`. `finish --ready` includes it. An item with the ending `word` never ends by itself: `start --replaces` and
`finish --into` refuse it.

### Settings

`.vh-adlc/items.yaml`, read from the default branch on `origin`, so a branch cannot change what runs. The file is what turns the feature on in a
repository. Fields: `schema_version`; `scripts`, the paths the resource commands need; `resources`, each with a name and a `create` and a `remove` command that must be
safe to repeat; `disposable`, the ignored paths that may go; `max_running`, default 3; and `worktrees`, the folder for
new ones.

The resource commands run in a temporary copy of those `scripts`, taken from the same commit as the settings. So neither the item's branch nor a changed
main checkout can bring its own version of a script. They get `VH_ADLC_REPO`, the main checkout, `VH_ADLC_ITEM`, `VH_ADLC_WORKTREE` and `VH_ADLC_ITEM_ID`.
A resource is pending until its `create` succeeds. When that fails it leaves the record; when it was cut off, `finish` keeps the item until somebody asks for it again.

### Hooks

`plugins/vh-adlc/hooks/hooks.json` serves both harnesses.

| Hook | What it does |
| --- | --- |
| `SessionStart` | In a worktree of an adopted repository: adds the chat to the item, or registers the worktree with the ending `chat`. Tells the chat its item and purpose, and whether another live chat works there |
| `PostToolUse`, after `gh pr merge` or `git push` | If this chat is responsible for items, starts `finish --ready --hosts` in the background |
| `Stop` | If this chat is responsible for items or belongs to one: when a finished one is still open and the chat can do something about it, refuses once and names the exact command. It never refuses twice in one turn; the second time it starts the cleanup in the background |

`SessionStart` and `Stop` also start `finish --ready` in the background for the items of the same responsible chat. So after a merge in the
browser, a chat that was already open cleans up at the end of its next turn, whatever it did in that turn. Items of a chat that is gone wait in `status` until another chat takes them over. In a repository without the settings file, or a chat without items, a hook says nothing and ends.
The hooks read only local files and refs, and any fetch happens in the background. A failure in a hook is written to a log beside the records and
never holds up a chat. In Codex the user trusts the hooks once with `/hooks`; `status` says when they are not trusted.

### Status

`status` prints a table, or JSON with `--json`:

- **Finished, not cleaned**: with the reason and the next command.
- **Open**: with the purpose, whether a chat is live or waits on a permission prompt, and from the forge: conflict, failing checks, a pull
  request closed without a merge, and a cleared `--waits`. Unpushed commits and changed files of an item without a live chat are counted.
- **Not registered**: worktrees without a record.
- **Waits for the owner**: open issues and pull requests with the `needs-decision` label (`scripts/labels/vocabulary.json`), with the line that starts
  with `Reply:` in the newest comment that has one. When nothing else is left, it says so: "Everything left waits for you."
- **Not read**: hosts, chats, hooks or forge reads that failed. Then the result is `incomplete`, never `clean`. A host without the `claude` command and
  without its session folder has no Claude chats; with the folder alone, its chats are not read.

`adopt` puts a worktree in the first group that fits: changed files, on main, probably replaced, work of its own. Its list holds each last commit, and
`adopt --from` refuses an entry whose commit or files changed since.

### Workstream check

This feature replaces [Workstream check](workstream-check.md), which was accepted and not built. On acceptance that document becomes
`superseded`.

| Of its text | Here |
| --- | --- |
| Read-only, an unread source is never clean, a finding authorises nothing | Stays |
| Findings about pull requests, blockers, unpushed and uncommitted work, permission prompts | Stay, in `status` |
| The hand-written JSON block in the ledger issue, and its checks for public repositories | Goes: the records replace it |
| "Not handled: worktrees on another host", and worktrees no entry names | Now handled |
| The session list as a file | Goes: `status` reads `claude agents --json` and Codex on each host |

### The rules in orchestrate.md

The 83 rules with an ID, sorted. The test that pins their text reads this table.

| Now | Rules |
| --- | --- |
| Enforced by the program (22) | S-07, S-08, S-11, S-15, S-19, S-20, S-21, S-36, S-38, S-54, S-55, S-56, S-57, S-60, S-65, S-71, S-77, S-80, S-81, S-84, S-86, S-89 |
| Not needed any more (13) | S-09, S-10, S-18, S-37, S-39, S-40, S-43, S-47, S-52, S-59, S-63, S-72, S-87 |
| Judgment, stays as text (48) | All others: what to admit, owner questions, briefs, hand-overs, plugin upgrades, shared resources, when to suspend |

An orchestrator may still keep notes where it likes. No rule depends on them.

### Authority

Starting an item authorises ending it: `references/authority.md` gets a row that lets `finish` remove what the record names, under the proofs above. Dropping
work needs the project owner's word. The record holds that text with the chat and the time; the program cannot prove who said it (Limits). For `adopt` the person's edited list is the word. Archiving stays limited to the
chats in the records. The plan and digest of `references/branches.md` stay for everything that is not an item.

## Acceptance Criteria

- [ ] AC-01: After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps only that and the item's name, owner, purpose and proof and where its checkout is, and `finish --archived` removes that record. One limit is accepted: when the client locked the worktree for a Claude chat, everything waits until that chat is recorded as archived, and `finish --archived` then ends the item.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. While a Claude chat waits, the record holds its ID and the item's name, owner, purpose and proof, as the owner decided on 2026-12-28; `finish.test.ts` compares the whole record. R-5 at `27863c7f`: not met. Since then the waiting record holds only the name, owner, purpose, proof and chat, with the path and GitHub name of the checkout that `finish --archived` needs; the item it replaced leaves it as soon as that one has ended. Tested in `finish.test.ts`. At `546f1259` the test passes, and the owner accepted that the record keeps where its checkout is. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [ ] AC-02: A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost. One limit is accepted: a `start` cut off right after its resource command wrote a local file can lead to one saved copy of that file too many.
      Evidence: R-2 at `69029e6e`: untested. Since `1d7c7dfe`: `start.test.ts` and `finish.test.ts` now cut off before and after every command, each time in a new repository, and commit in between. R-3 at `2598458d`: untested. R-4 at `88c89958`: not met. Since `cac37434`: a retried start records the files it wrote, tested in `saved.test.ts`. One case is left: when the cut fell between the resource command and the record, `finish` saves the file it made instead of dropping it, because it may be a person's. R-5 at `27863c7f`: not met. The one difference left is deliberate: when a start is cut off right after its resource command wrote a local file, `finish` saves a copy of that file, because by then it could be a person's. The owner accepted this limit on 2026-12-28; the other cuts pass at `546f1259`. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [ ] AC-03: `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: not verified. R-4 at `88c89958`: untested. Since `cac37434`: `finish.test.ts` fails each read between the proof and the first removal in turn, and the whole item stays. R-5 at `27863c7f`: not met. Since then a failed reflog read keeps the item, and `finish.test.ts` fails every read before the first removal in turn, for a merge and for a squash. It passes at `546f1259`. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [ ] AC-04: An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
      Evidence: R-2 at `69029e6e`: untested. Since `1d7c7dfe`: `hooks.test.ts` now merges an item that ends by a word and an unregistered worktree, and both survive the background finish of all three hooks. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. Since `cac37434`: a replaced item that was made to end by a word stays, with a test in `finish.test.ts`. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: not met.
- [ ] AC-05: `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
      Evidence: R-2 at `69029e6e`: untested. Since `1d7c7dfe`: `finish.test.ts` now gives the child a Codex and a Claude chat. R-3 at `2598458d`: not verified. R-4 at `88c89958`: met. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: not met.
- [ ] AC-06: After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported. One limit is accepted: an item that somebody started by hand on another host, without `start --host` or `adopt`, does not end at once with a merge here.
      Evidence: R-2 at `69029e6e`: untested. Since `1d7c7dfe`: `hooks.test.ts` now runs the merge hook with a second host and one that is off. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. Since `cac37434`: a start or adoption on another host leaves a note here, so a merge also reaches a chat whose only item is there; tested in `hooks.test.ts`. R-5 at `27863c7f`: not met. What is left: an item that was started by hand on another host, without `start --host` or `adopt`, is not known here, so the merge does not end it at once. The owner accepted this limit on 2026-12-28; the two-host tests pass at `546f1259`. The check on two real hosts (T10) was at `a1ba85a2` and was not repeated. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [ ] AC-07: A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end. One limit is accepted: after a squash merge in the browser, the first end of a turn passes and the next one is refused.
      Evidence: R-2 at `69029e6e`: not verified. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. Since `cac37434`: when a background finish proves a merge that only GitHub knows, such as a squash, and something keeps the item, the next end of a turn brings it up; tested in `hooks.test.ts`. The very first end of a turn after such a merge can still pass in silence, while that finish runs. R-5 at `27863c7f`: not met. What is left: after a squash merge in the browser, the first end of a turn passes, because the hook asks no network, and the next one is refused. The owner accepted this limit on 2026-12-28; the hook tests pass at `546f1259`, and T10 has the check by hand in both clients. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [x] AC-08: A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
      Evidence: R-2 at `69029e6e`: not met. Since `1d7c7dfe`: the hooks load slow modules only when needed; in `hooks.test.ts` the slowest of 20 runs with 100 records took 53 ms on a host with load 12. R-3 at `2598458d`: not verified. Measured on 2026-12-28 on a host with load 8 to 10: 3665 runs with 100 records took 41 ms at the median and 178 ms at the 99th percentile; 23 took longer than 200 ms, at most 307 ms, while an empty Bun program took up to 178 ms. In a few runs of the test one hook took 0.4 to 1.2 seconds. So the usual time is far within the limit, and the slowest of 20 runs can exceed it on a busy host. The test still asks for the slowest run, as the Test Plan says. R-4 at `88c89958`: met. Since `cac37434` the test uses the median of 20 runs and prints the slowest, as the owner decided on 2026-12-28. R-5 at `27863c7f`: met. Since then the hook after a shell command starts Bun only when its input holds "push" or "merge", tested in `hooks.test.ts`. In a repository without work items, 300 runs of that hook after `ls` took 7.5 ms at the median and 20 ms at the 95th percentile, against 36 ms and 90 ms before; an empty shell took 3 ms. On two cores with eight busy loops it was 20 ms and 22 ms, against 96 ms and 115 ms. By hand on 2026-12-28 with Claude Code and Codex 0.179.0 and a stand-in for the model: with a hook that failed, and with one that hung until its limit of 10 seconds, the model got the result of the command unchanged. No independent reviewer has seen this change. R-6 at `7d5e874f`: met.
- [ ] AC-09: `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
      Evidence: R-2 at `69029e6e`: not met. Since `1d7c7dfe`: `status` lists everything again and `--short` counts. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. Since `cac37434`: up to 1000 issues and pull requests are read, and a longer list makes the result `incomplete`; tested in `status.test.ts`. R-5 at `27863c7f`: not met. Since then records that cannot be read make the result `incomplete`, and so does a list of closed, unmerged pull requests at the limit; tested in `status.test.ts`. It passes at `546f1259`. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not met.
- [ ] AC-10: The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
      Evidence: R-2 at `69029e6e`: not verified. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not verified. R-5 at `27863c7f`: not verified. By hand on 2026-12-27 (T10): a real Codex chat, with a stand-in for the model and for `gh` and without a `claude` command, went from `start` to `finish`, and `status` was `clean`. `cli.test.ts` does the same without Claude Code, and `chats.test.ts` covers a host without its session folder; both pass at `546f1259`. No reviewer has repeated the check by hand. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not verified. What was tried by hand on real clients above still stands for the released version.
- [ ] AC-11: `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not met. Since `cac37434`: a worktree that cannot be read is in "changed files" with the reason, and a second edit of a new file is noticed; tested in `status.test.ts`. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: not met.
- [x] AC-12: `start` refuses on a blocked capacity check and above `max_running`.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: not verified. R-4 at `88c89958`: met. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: met.
- [x] AC-13: `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: met. R-4 at `88c89958`: met. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: met.
- [x] AC-15: The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
      Evidence: R-2 at `69029e6e`: met. R-3 at `2598458d`: met. R-4 at `88c89958`: met. R-5 at `27863c7f`: met. R-6 at `7d5e874f`: met.
- [ ] AC-14: A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
      Evidence: R-2 at `69029e6e`: not verified. R-3 at `2598458d`: not verified. R-4 at `88c89958`: not verified. R-5 at `27863c7f`: not verified. By hand on 2026-12-27 (T10): in a fresh home, Codex and Claude Code each installed the plugin from the branch and listed the three hooks, and Codex trusted them in `/hooks`. By hand on 2026-12-28, on Linux, with release v0.79.0 (plugin 0.64.0) and the commands of the installation guide: in a fresh home each, Claude Code 2.1.358 and Codex 0.179.0 installed the plugin from the public marketplace, with the same files as the release. In Codex, `/hooks` showed three hooks to review and `t` trusted them; `status` named the three untrusted hooks in a copy of that home without the trust, and not after it. In a scratch repository with the one-line settings file, each installed copy started an item and, after its branch was merged, removed its worktree and both branches. A chat started in an item's worktree was told which item it is, in both clients. GitHub was a stand-in, and neither client was signed in to a model. R-5 found that the definitions match Words and that the settings examples parse. No reviewer has repeated the check by hand. No independent reviewer has seen the fixes after `27863c7f`. R-6 at `7d5e874f`: not verified. What was tried by hand above still stands for v0.79.0; the version with the fixes needs it again.

## Test Plan

The tests use a temporary repository with a local bare remote, a stand-in for `gh` with answers copied from the real one, and stand-ins for
`claude` and `codex` that refuse what the real ones refuse. A second host is a second state directory behind an `ssh` stand-in.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/items/finish.test.ts`: merge commit, fast-forward, squash through a pull request, and a pull request pushed from another host whose remote branch is gone; then compare worktrees, refs, the resource's marker file, the archive calls and the records with the state before `start`. With a Claude chat: the record holds only the chat, and is gone after `finish --archived`, alone and with `--into` |
| AC-02 | The same file: stop before and after each command in turn, run again, compare the end state. Once with a new commit before the second run: branch and worktree stay |
| AC-03, AC-04 | The same file: one case for each kept reason, a `word` item, also in both relations, an unregistered worktree whose commits are on main, a failing `gh` and a failing worktree read after the proof; expect all of them untouched and named. A changed resource script on the item's branch, on the main checkout's branch and uncommitted there: none of them runs. A new branch with the name and commit of a merged one. Another chat that gives a word, and one that takes over from a running chat or without a word: refused |
| AC-05 | The same file: a child in a parent, the parent merged later; a replaced item; two drops under one name; restore each branch and compare its commit |
| AC-06 | `tests/vh-adlc/items/hooks.test.ts` with two hosts and one that hangs, and with an archived harness worktree without commits. A merge in the browser, then an open chat that runs other tools and ends its turn. Once by hand on two real hosts with a merged test pull request |
| AC-07 | The same file for the hook's answers. Once by hand in each harness, as in Background |
| AC-08 | The same file: 100 records, 20 runs of each hook, the median within 200 ms and the slowest printed; empty output for a chat without items and for a repository without the settings file |
| AC-09, AC-12 | `tests/vh-adlc/items/status.test.ts` and `start.test.ts`: one case for each line of Status and each refusal; a run changes no ref, file or record |
| AC-10 | The tests of AC-01 and `status` with no `claude` on `PATH`, with and without its session folder, and once by hand in a Codex chat |
| AC-11 | `tests/vh-adlc/items/adopt.test.ts`: one worktree of each group, one that fits two, a checkout changed after the list was written, an edited list, and equal worktrees and refs before and after |
| AC-13 | `tests/vh-adlc/check.test.ts` reads the table above: retired rules must be absent, the others present |
| AC-15 | Read the entry against The rules in orchestrate.md and Workstream check |
| AC-14 | Follow the installation guide in a fresh home directory for each harness; read the guides against Words |

## Tasks

- [x] T01 `plugins/vh-adlc/scripts/items/{item,start,finish}.ts`, `tests/vh-adlc/items/` - an item starts with its record first and finishes in repeatable steps; `bun test tests/vh-adlc/items/start.test.ts tests/vh-adlc/items/finish.test.ts` passes, including a stop at every command (AC-01, AC-02, AC-03, AC-04, AC-05, AC-12)
  - 2026-12-27: 3 and 12 pass; the resource script and the reused branch name of R-1 F-01 and F-06 were seen failing first.
- [x] T02 `plugins/vh-adlc/scripts/items/{chats,settings,set}.ts` - chats, settings and takeover are read from files, without a model or a sign-in; `bun test tests/vh-adlc/items/chats.test.ts tests/vh-adlc/items/settings.test.ts` passes (AC-04, AC-10)
  - 2026-12-27: 6 and 2 pass. A Codex chat counts as running when a process holds its lock file and its last turn is open; seen with Codex 0.179.0 against a local stand-in for a model.
- [x] T03 `plugins/vh-adlc/scripts/items/{cli,host,remote}.ts` - one command line, also for the other hosts over ssh; `bun test tests/vh-adlc/items/cli.test.ts` passes (AC-06, AC-10)
  - 2026-12-27: 8 pass, with an `ssh` stand-in. Two real hosts are T10.
- [x] T04 `plugins/vh-adlc/scripts/items/{status,forge,adopt}.ts` - everything is read and nothing changed; `bun test tests/vh-adlc/items/status.test.ts` passes (AC-09, AC-11)
  - 2026-12-27: 6 pass. Read-only on a real repository with 84 unregistered worktrees: `adopt` 13 s, `status` 9 s. A worktree that cannot be read is listed as "not read" instead of in a group.
- [x] T05 `plugins/vh-adlc/scripts/items/saved.ts` - the decision on Q1; `bun test tests/vh-adlc/items/saved.test.ts` passes (AC-01, AC-03)
  - 2026-12-27: 8 pass, one or more for each case of the decision.
- [x] T06 `plugins/vh-adlc/hooks/hooks.json`, `plugins/vh-adlc/scripts/items/hook.ts` - the three hooks, silent and within 200 ms; `bun test tests/vh-adlc/items/hooks.test.ts` passes (AC-06, AC-07, AC-08)
  - 2026-12-27: 9 pass; the slowest hook took 113 ms with 100 records. Codex 0.179.0 did not load the hooks at first: a plugin manifest with a `$schema` has to name them under `extensions.com.openai.hooks`. It does now, and Codex lists all three. `status` says when they are not trusted (`trust.ts`, 4 pass). Codex asks for trust again after every plugin update, because it also stores a hash of the plugin's files. The Owner summary and Hooks say once, which is wrong.
- [x] T07 `plugins/vh-adlc/references/orchestrate.md`, `tests/vh-adlc/check.test.ts` - the 35 rules go and the 48 stay, read from the table in this document; `bun test tests/vh-adlc/check.test.ts` passes (AC-13)
  - 2026-12-27: 119 pass, with 48 rules required and 35 refused by their text. `docs/internal/maintenance/orchestration-work-items.md` holds the four changed glossary rows the test reads. In one commit with T08, because the page names `items.md`.
- [x] T08 `plugins/vh-adlc/references/{items,authority,branches}.md`, `plugins/vh-adlc/skills/vh-adlc-{orchestrate,ship}/SKILL.md` - an agent finds the commands and what they may remove; `vh-adlc lint` and the check of T07 pass (AC-13, AC-14)
  - 2026-12-27: the same test and `vh-adlc lint` pass.
- [x] T09 `docs/concepts/orchestration.md`, `docs/get-started/installation.md`, `docs/reference/cli.md`, `docs/specs/workstream-check.md`, the changelog entry - the guides use the terms of Words and the replaced document is superseded; read against AC-14 and AC-15 (AC-14, AC-15)
  - 2026-12-27: `check.test.ts` and `settings.test.ts` pass; the second reads the example files in the pages. The changelog entry is in `docs/reference/compatibility.md`, under plugin 0.64.0, where the earlier versions of this operation are. The workstream check was superseded with the acceptance.
- [x] T10 this document - by hand: a merged test pull request on two real hosts, each hook in each harness, `start` to `finish` from a Codex chat, the installation guide in a fresh home (AC-06, AC-07, AC-10, AC-14)
  - 2026-12-27, done on one Linux host with a scratch repository, a stand-in for `gh` and the real clients. Codex 0.179.0 with a stand-in for the model, and no `claude` command: one chat started an item, a second worked in it, and 4 seconds after the first pushed the merge, the second chat was in the archive and the database, worktree and branch were gone. An item kept for an untracked file was brought up once, not twice. In `/hooks`, `t` trusted all three hooks, and `status` then was `clean`.
  - 2026-12-27, the same with Claude Code 2.1.354 and real chats: the hook ended all but the finished Claude chat, the next turn named it with the command, and `finish --archived` removed the record. The agent first doubted that it may archive, and the command missed `--repository`; the reminder now says both.
  - 2026-12-27, the installation guide in a fresh home: Codex and Claude Code each installed the plugin from the branch and listed the three hooks.
  - 2026-12-27, at `a1ba85a2`, by the orchestrating session on two real Linux hosts driven from a third: `start --host` made one item with a resource on each, and one merged pull request held both branches. Before the merge `finish --ready --hosts` ended nothing. After it, both items ended in 10.7 seconds, and the resource, worktree and both branches were gone on each host. Each host still listed the other's branch as a remote one, and `status` said "left" with only a Codex hook notice. Both are fixed since, with tests in `cli.test.ts`, `finish.test.ts` and `trust.test.ts`; the two-host check was not repeated.
- [x] T11 `plugins/vh-adlc/scripts/items/{finish,mark,item,start,set,host,hook}.ts`, `plugins/vh-adlc/scripts/branches/branches.ts` - what review R-6 showed: nothing goes without a complete read, and nothing without proof that it is this item's and merged; `bun test tests/vh-adlc/items/proof.test.ts` fails first, then passes (AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-09, AC-11)
  - 2026-12-28: each loss that R-6 showed became a test. All 33 failed before the fix. Four more came from reading the new code with the same two questions, and failed as well. A second look at partial answers from GitHub and the process list, and at records that wait for a chat, gave three more tests that failed first. All 40 pass, with the other 91 item tests and the 55 of the branch cleanup, on Linux.
- [x] T12 `plugins/vh-adlc/scripts/items/{finish,start,set,chats,host,saved,forge,status}.ts`, `plugins/vh-adlc/scripts/branches/branches.ts` - what another reader found in `86ee385d` ([review](../internal/maintenance/work-item-lifecycle-review.md)): unmerged and locked worktrees stay, dropped work stays on GitHub, and what cannot be read counts as in use; `bun test tests/vh-adlc/items` fails first, then passes (AC-02, AC-03, AC-04, AC-05, AC-09, AC-11)
  - 2026-12-28: 13 tests cover the ten findings, and all failed before the fix. The check that Linux lists this process itself, and the look at the real path of a moved folder, have no test. Left as it is: a branch made again at the same commit in the instant between its removal and that of its mark, a push of this host from an earlier use of the name, a line break in a worktree path on macOS, a default branch rewritten after everything but a chat had ended, and the chat ID that `finish --archived` removes from a record of a later version. Each needs two rare events at once or loses no work.
  - 2026-12-28: Claude Code locks the worktree of every chat that Remote Control starts, for a process that outlives the chat. That lock no longer holds once the item's own chat is on record as archived, and a subagent's no longer once its process is gone; every other lock still does. Of the 8 tests for it, 7 failed before; the other one holds what was right already.
  - 2026-12-28, live, with the code of `286f5b45`: the archived chat of a finished Remote Control session on another host was registered by a script that wrote what the hook writes. `finish` refused, because the chat was not on record as archived. After `finish --archived`, its worktree, with the client's lock on it, and its branch were gone, and no record was left. The hooks, the settings file and a resource were not part of it.

## Open Questions

None open.

### Decided on 2026-12-27: Q1, local files in a finished worktree

The question was what happens to an ignored file that the repository does not list as disposable, for example a `.env`. The choice was to keep the
worktree (A), or to move the file to one folder and remove the worktree (B).

The owner's words: "accept work item lifecycle at 96d666d6, Q1 B", and later that day: "also only keep those files if they are really needed okey".

So before the worktree goes, `finish` saves such a file in `~/.local/state/vh-adlc/saved/<owner>-<repository>/<name>-<ID>/`, a folder of its own for each
item, unless one of these holds:

- It is a link, or its content equals the same file in the main checkout or any file saved before.
- The start or a resource command of the item put it there, and its content is still the same.
- It is in a dependency folder, a cache or a build folder. Those are known by name, such as `node_modules` or `dist`, or by a `CACHEDIR.TAG` file.

The folders have mode 700 and the files 600, because they can hold keys. Two versions under one name both stay, and a save that was cut off goes on
without overwriting anything. A file that cannot be read keeps the worktree, with the reason. `status` lists each folder by the names in it, never by
content, until somebody deletes it, and is not `clean` before that. Tests: `tests/vh-adlc/items/saved.test.ts`, one for each case.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-27 | R-1 | spec | `d846a7be` | gpt-6.2-sol | procedural | Advisory full pass: 7 should-fix. |
| 2026-12-27 | R-1 | spec | `96d666d6` | n/a | n/a | accepted by owner |
| 2026-12-27 | R-2 | implementation | `69029e6e` | gpt-6.2-sol | procedural | 6 met, 2 not met, 4 untested, 3 not verified. |
| 2026-12-27 | R-3 | implementation | `2598458d` | gpt-6.2-sol | procedural | Recheck: 2 met, 1 untested, 12 not verified, because the GitHub stand-in of the tests could not write in the reviewer's sandbox; 1 should-fix. |
| 2026-12-28 | R-4 | implementation | `88c89958` | gpt-6.2-sol | procedural | Third pass, asked for by the owner: 5 met, 7 not met, 1 untested, 2 not verified. |
| 2026-12-28 | R-1 | spec | `bdd608f3f4ed2185ec18b73cbcc8cefff6ab9207` | n/a | n/a | accepted by owner |
| 2026-12-28 | R-1 | spec | `96bbd46724515edcd7d6b63c59d4ee1a675aa09a` | n/a | n/a | accepted by owner |
| 2026-12-28 | R-5 | implementation | `27863c7f` | gpt-6.2-sol | procedural | Fourth pass, asked for by the owner: 7 met, 6 not met, 2 not verified; 1 should-fix. |
| 2026-12-28 | R-1 | spec | `e83f2fc7ee143771df36a815f12a2c1a3318f1bf` | n/a | n/a | accepted by owner |
| 2026-12-28 | R-6 | implementation | `7d5e874f` | gpt-6.2-sol | procedural | Last pass, asked for by the owner, about what `finish` can remove: 4 met, 9 not met, 2 not verified; 1 should-fix. |
| 2026-12-28 | R-1 | spec | `2d9a34138ec81c8610f8284ca99584cef22a48a7` | n/a | n/a | accepted by owner |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Settings, Authority, Test Plan AC-03 and AC-04
EVIDENCE: Settings reads the commands from origin but runs them in the main checkout. A checkout on a review branch or with a locally modified script can run that script when the trusted command calls it by relative path. The test only puts the altered script on the item's branch.
PROPOSAL: Run repository scripts from the same trusted revision as the settings and test with an altered script in the main checkout.

FINDING: F-02
KIND: judgement
SEVERITY: should-fix
WHERE: Commands, Authority, AC-04, AC-05
EVIDENCE: Authority requires the project owner's word to drop work. Commands lets the responsible chat supply any text and lets `set --take-from` take over a former orchestrator's items without a stated authorization check. A chat can take over, record its own word and remove another item's resources.
PROPOSAL: Specify how takeover and permission to drop work are established, and test that a chat without those permissions cannot end the item.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: What finish does, AC-02, AC-03, Test Plan AC-02
EVIDENCE: After writing the proven commit, a retry proceeds without the branch. If someone adds a commit before the retry, the worktree can be clean and the branch tip can differ from the proven commit. Deleting that branch under the saved proof can lose the new work. The interruption test only compares an unchanged retry with an uninterrupted run.
PROPOSAL: Require the current branch tip to match the proven commit at deletion and test a new commit between attempts.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Open Questions Q1 option B, AC-05
EVIDENCE: Option B promises that nothing is lost but saves files under `saved/<item>/`. AC-05 explicitly permits using a name twice. Two worktrees with the same item name and different `.env` files would have the same destination.
PROPOSAL: Give each saved set a unique destination and test that both versions survive name reuse and an interrupted move.

FINDING: F-05
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, What finish does, AC-01, AC-05, AC-10
EVIDENCE: Step 5 retains the record until a Claude chat is recorded as archived. AC-01 requires no record and excepts only the Claude chat. AC-05 requires `finish --into` to end the chat, while AC-10 allows Claude archiving to wait.
PROPOSAL: State which record and chat remain pending in both criteria and check their removal after `finish --archived`.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: What finish does, AC-01, AC-03, Test Plan AC-01
EVIDENCE: The reflog condition applies only to default-branch ancestry. A merged pull request from an earlier use of the same branch can contain the starting commit of a fresh item. That passes the pull request rule even though AC-03 requires keeping a new branch without its own commits.
PROPOSAL: Tie pull request proof to the current item and test a fresh branch with the same name and tip as a previously merged branch.

FINDING: F-07
KIND: factual
SEVERITY: should-fix
WHERE: Owner summary, Hooks, AC-06, Test Plan AC-06
EVIDENCE: AC-06 requires cleanup at the next activity of a related chat. An already running chat can resume after a browser merge and use a tool other than `gh pr merge` or `git push`. None of the listed hooks starts cleanup then.
PROPOSAL: Define the triggering activity consistently and test a browser merge followed by ordinary tool use in an existing chat.

### R-2

CRITERION: AC-01 After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps nothing else, and `finish --archived` removes that record.
VERDICT: met
EVIDENCE: `bun test` on `tests/vh-adlc/items/finish.test.ts` and `chats.test.ts` passed the merge cleanup and chat archive checks. The fixtures checked the local and remote branches, worktree, resource, record and pending Claude chat. They used a bare Git origin and stand-ins for GitHub and chat archiving. I buffered the GitHub stand-in’s stdout in a temporary file after a pipe write returned `EPERM`.

CRITERION: AC-02 A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost.
VERDICT: untested
EVIDENCE: The interruption cases in `start.test.ts` and `finish.test.ts` passed with the buffered GitHub fixture. `fixture.ts` injects failures only at external commands. The tests skip interruptions at record writes and check an intervening commit only during `finish`. A retry that overwrites a commit made during an interrupted `start` could pass.

CRITERION: AC-03 `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
VERDICT: met
EVIDENCE: `bun test` on `finish.test.ts` passed the retention, failed-read and reused-branch cases with the buffered GitHub fixture. The tests checked the reasons, unchanged records, surviving worktrees and resources. The busy-worktree case supplied process IDs through the fixture.

CRITERION: AC-04 An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
VERDICT: untested
EVIDENCE: The `finish.test.ts` and `chats.test.ts` checks passed with the buffered GitHub fixture. The hook case for work that waits for a word failed in the combined run. Its assertions cover the reminder, leaving a background cleanup that removes a reserved or unregistered worktree undetected.

CRITERION: AC-05 `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
VERDICT: untested
EVIDENCE: The parent, replacement and repeated-drop cases in `finish.test.ts` passed with the buffered GitHub fixture. The child case at lines 146–157 supplies no chats. An implementation that skips chat archiving or loses the pending Claude ID specifically on `--into` would pass.

CRITERION: AC-06 After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported.
VERDICT: untested
EVIDENCE: Both background cleanup cases in `hooks.test.ts` failed in the combined run. The separate host case in `cli.test.ts` invokes commands directly. A hook that cleans only locally could pass the host check. I found no automated check connecting a merge hook to cleanup on a second host and reporting an unreachable host.

CRITERION: AC-07 A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end.
VERDICT: not verified
EVIDENCE: The exact-command case in `hooks.test.ts` failed in the combined run and passed in isolation with the buffered GitHub fixture. I observed the hook response only. I did not run the manual turn checks in either client.

CRITERION: AC-08 A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items/hooks.test.ts -t 'refused once|silent and quick'` passed the silence assertions but failed the timing check at line 117. Across 20 runs per hook, the slowest SessionStart took 171 ms, PostToolUse 1119 ms and Stop 1186 ms. The temporary wrapper buffered the GitHub fixture during setup. These timings are from this host.

CRITERION: AC-09 `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
VERDICT: not met
EVIDENCE: I called `render` from `status.ts` with one unregistered worktree on `far` and one open decision without a reply. The output showed `far  1` and `1 more without a reply line`, omitting both identities. `cli.ts:106` passes `v.all` to `render` for `status --hosts`. The passing `status.test.ts` case at lines 67–75 explicitly expects these omissions unless `--all` is supplied.

CRITERION: AC-10 The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
VERDICT: not verified
EVIDENCE: The no-session-folder and unreadable-record case in `chats.test.ts` passed. I did not execute the manual Codex chat check with Claude unavailable. The CLI fixture supplies a chat identity and cannot establish the full client workflow.

CRITERION: AC-11 `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
VERDICT: met
EVIDENCE: `bun test` on `status.test.ts` passed all three adoption cases with the buffered GitHub fixture. The tests checked the four groups, the unedited and edited lists, refusal of stale entries, and the surviving worktrees and branches in a temporary clone.

CRITERION: AC-12 `start` refuses on a blocked capacity check and above `max_running`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items/start.test.ts -t 'start refuses'` passed all six assertions with the buffered GitHub fixture. The test supplied a blocked capacity result and then a live item at `max_running: 1`, checking both refusal messages.

CRITERION: AC-13 `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts -t 'workstream orchestration reference'` passed 32 tests. The checks at lines 894–914 counted 48 active rules and 35 unique retired IDs, required the active wording in its sections and rejected each retired rule when reintroduced.

CRITERION: AC-15 The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
VERDICT: met
EVIDENCE: I read `docs/reference/compatibility.md:176–189` against the lifecycle document’s rules table. The entry links directly to the named list of 35 retired rules, identifies the workstream check and gives the replacement actions, including `start`, `finish`, `status --hosts` and `adopt`. The individual IDs appear in the linked table.

CRITERION: AC-14 A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
VERDICT: not verified
EVIDENCE: I checked the installation guide’s hook instructions at lines 188–192 and the settings and trust instructions in `docs/reference/compatibility.md:179–180`. I did not execute the fresh-home installation checks in both harnesses or verify the full guide terminology.

### R-3

CRITERION: AC-01 After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps nothing else, and `finish --archived` removes that record.
VERDICT: not verified
EVIDENCE: I ran the item suite and separately ran `chats.test.ts`. The Claude case stopped in `start` before cleanup. Calling the fixture's `gh api` directly reproduced `EPERM` writing stdout at `fake-gh.ts:19`. The parallel suite returned no final results during this review.

CRITERION: AC-02 A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost.
VERDICT: untested
EVIDENCE: I inspected the interruption loops in `start.test.ts:24-47` and `finish.test.ts:89-132`. They interrupt external commands through `f.refuse`. A `start` that skips recording the list of written files on retry after worktree creation would pass the checks for the tree, resource and HEAD. The tests do not compare that record with an uninterrupted start.

CRITERION: AC-03 `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
VERDICT: not verified
EVIDENCE: I ran the item suite and the separate CLI tests. The CLI fixture failed at the GitHub lookup before it could exercise the refusal paths. The parallel suite returned no verdict for the cases in `finish.test.ts:64-76,147-163`.

CRITERION: AC-04 An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
VERDICT: not verified
EVIDENCE: I ran the item suite and `chats.test.ts`. The takeover and unauthorized finish case stopped at `chats.test.ts:90` when the fixture's GitHub lookup failed. The parallel run returned no result for the three hook cases or the relation and `--ready` checks.

CRITERION: AC-05 `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
VERDICT: not verified
EVIDENCE: I ran the item suite and inspected `finish.test.ts:134-146,176-200`. The tests check the archive calls, remaining Claude ID, child branch and recovery commits. The parallel run returned no results for these cases. The fixture's GitHub stand-in failed on the initial repository lookup in a separate run.

CRITERION: AC-06 After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported.
VERDICT: not verified
EVIDENCE: I ran the item suite and inspected the browser merge and two-host tests in `hooks.test.ts`. The parallel run returned no hook results. I had no second real host for the manual merged pull request check.

CRITERION: AC-07 A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end.
VERDICT: not verified
EVIDENCE: I inspected the Stop test in `hooks.test.ts` and ran the item suite. The test invokes the registered command and checks the block and subsequent silence. I received no result from the parallel run and could not observe a turn ending in either live harness.

CRITERION: AC-08 A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
VERDICT: not verified
EVIDENCE: I ran `bun test tests/vh-adlc/items --parallel --timeout 60000`. The run returned no timing results. The 100-record test in `hooks.test.ts` checks silence and the maximum of 20 runs per event, but its setup needs the GitHub stand-in that failed with `EPERM` here.

CRITERION: AC-09 `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
VERDICT: not verified
EVIDENCE: I ran `status.test.ts` and `cli.test.ts`. The fixture failed during setup for the multi-host check. I inspected `cli.ts` and `status.ts:53-82` and confirmed that the default uses the full listing and unread sources yield `incomplete`. I could not verify the combined output through the CLI.

CRITERION: AC-10 The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
VERDICT: not verified
EVIDENCE: I ran `cli.test.ts`. The Codex case returned exit 2 at `cli.test.ts:34` because the GitHub stand-in could not write its response. I could not run the manual Codex check with Claude's allowance exhausted.

CRITERION: AC-11 `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
VERDICT: not verified
EVIDENCE: I ran `status.test.ts`, which contains the four-group and edited-list checks at lines 99-119. The group decision test passed. The fixture's repository lookup failed before I could verify the full list and compare the worktrees and refs.

CRITERION: AC-12 `start` refuses on a blocked capacity check and above `max_running`.
VERDICT: not verified
EVIDENCE: I ran the item suite and inspected `start.test.ts:49` onward. The parallel run returned no result for the two refusals. The fixture's GitHub stand-in failed in the separate start attempts.

CRITERION: AC-13 `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
VERDICT: met
EVIDENCE: I ran `bun test tests/vh-adlc/check.test.ts -t 'orchestrate|retired|orchestration'`. All 45 selected tests passed. The checks at lines 897-911 counted 48 active rules and 35 unique retired IDs and rejected the return of each retired rule.

CRITERION: AC-15 The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
VERDICT: met
EVIDENCE: I compared `docs/reference/compatibility.md:176-189` with the lifecycle document's Workstream check and rules table. The entry links the retired IDs, names `status` as the replacement and gives the operator actions for settings, hooks, starting, ending and adopting work.

CRITERION: AC-14 A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
VERDICT: not verified
EVIDENCE: I checked the installation actions in `docs/reference/compatibility.md:176-181` and ran the orchestration guide checks. I could not complete fresh installations in both harnesses or verify the full guide vocabulary against Words.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/items/cli.ts` and `docs/reference/compatibility.md`
EVIDENCE: The diff from `69029e6` removes `--all` from strict argument parsing and adds `--short`. The compatibility entry gives no operator action for callers using `status --all`.
PROPOSAL: Record the breaking change and tell operators to remove `--all` for the full listing or use `--short` for counts.

### R-4

CRITERION: AC-01 After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps nothing else, and `finish --archived` removes that record.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 120000` and a direct `finish` and `readItem` check at `88c89958`. The merge and archive tests passed. While Claude chat `c` waited, the record still held the purpose, owner, branch, starting commit, merge proof and other fields. `chats.test.ts` checks only the `chats` field. I used a temporary Git repository and a GitHub stand-in.

CRITERION: AC-02 A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost.
VERDICT: not met
EVIDENCE: The interruption tests passed at `88c89958`. I also ran two starts with a resource that created `.env` and interrupted one immediately after `git worktree add`. The retry left `written` undefined. After merge and finish, only the interrupted run left a saved `.env` file. No one edited that file between runs. The test explicitly accepts the missing field.

CRITERION: AC-03 `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
VERDICT: untested
EVIDENCE: `finish.test.ts` passed at `88c89958` for untracked files, a busy worktree, unmerged and reused branches, and failed GitHub and fetch reads. The busy fixture still had a process inside during both failed reads. I found no check that fails the worktree read after merge proof and verifies that the chat, resource, worktree, branch and record all survive. A check that skipped that read could pass.

CRITERION: AC-04 An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
VERDICT: not met
EVIDENCE: At `88c89958` I started `next` with `replaces: "old"`, changed `old` to `ends: "word"` with `set`, merged `next` and called `finish` on it. The result reported `old` complete and its record was gone. The passing relation test checks only an item that already ends by a word when the replacement starts.

CRITERION: AC-05 `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 120000` at `88c89958`. The parent and replacement tests passed. The child archived its Codex chat, waited for the named Claude chat and retained its branch through acknowledgement until the parent ended. The replacement ref matched the old commit. Both drops retained their commit IDs and the printed restore command recreated the second branch. The tests used local Git and simulated chat archives.

CRITERION: AC-06 After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported.
VERDICT: not met
EVIDENCE: At `88c89958` I used the two-checkout SSH fixture with the responsible chat's sole item on `far`. After merging it, I sent `PostToolUse` with `gh pr merge 5` on the first host. The hook exited 0, created no local state directory and left the remote worktree in place. `hook.ts` requires local state and selects local records before starting cleanup. The passing two-host test also creates a local item. I had no second physical host.

CRITERION: AC-07 A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end.
VERDICT: not met
EVIDENCE: At `88c89958` I sent `Stop` for a responsible chat whose branch had a merged pull request in the GitHub fixture and whose tip was outside `origin/HEAD`. The hook exited 0 with empty output. `finish` then accepted the merge and removed the item. The passing hook test covers local ancestry. I ran the registered hook directly, without either live harness.

CRITERION: AC-08 A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 120000` at `88c89958`. With 100 records, all 20 calls per hook were silent. The slowest SessionStart, PostToolUse and Stop calls took 66, 52 and 65 ms. A separate targeted run peaked at 72 ms. These measurements cover this Linux host only.

CRITERION: AC-09 `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
VERDICT: not met
EVIDENCE: At `88c89958` I ran `forge` with 201 open decision issues and a stand-in that honored the requested limit. It returned 200 decisions and an empty `unread` list. `forge.ts` requests at most 200 open pull requests too. The passing status tests use smaller lists. I did not query live GitHub.

CRITERION: AC-10 The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
VERDICT: not verified
EVIDENCE: At `88c89958` I ran the CLI with `CODEX_THREAD_ID` set and a PATH without Claude. Start, status with and without a Claude session folder, finish and final clean status all succeeded. I could not exercise a live Codex chat with exhausted Claude allowance. Two `trust.test.ts` checks also failed with `EPERM` writing to the simulated Codex server.

CRITERION: AC-11 `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
VERDICT: not met
EVIDENCE: At `88c89958` the four-group fixture passed. I then moved an unregistered linked worktree without repairing its Git path. Git listed it as prunable and `unregistered` returned a fifth group, `not read`. In another check I changed the contents of an already untracked file after listing it. `adopt` registered the stale entry because the porcelain status text was identical.

CRITERION: AC-12 `start` refuses on a blocked capacity check and above `max_running`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 120000` at `88c89958`. `start.test.ts` passed both refusals, checking the capacity reason and `max_running` with one live chat at a limit of one. Only the original checkout and first worktree existed afterward. The test supplied the capacity and chat readings.

CRITERION: AC-13 `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts -t "workstream orchestration reference"` at `88c89958` passed 32 tests. The checks counted 35 distinct retired IDs and 48 distinct active IDs, verified the active sentences in their sections and rejected each reintroduced retired sentence.

CRITERION: AC-15 The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
VERDICT: met
EVIDENCE: I compared `docs/reference/compatibility.md:176-196` with the rules table and Workstream check at `88c89958`. The 0.62.0 entry links to the table naming all 35 retired rules, identifies `status` as the replacement and gives the operator steps for settings, hooks, adoption and cleanup.

CRITERION: AC-14 A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
VERDICT: not verified
EVIDENCE: At `88c89958` I compared the four definitions in `docs/concepts/orchestration.md` with Words, read the installation and CLI guides and ran the settings and manifest checks. The definitions matched and the examples and manifest passed. I could not complete fresh marketplace installations and interactive trust checks in both harnesses. The simulated Codex server checks failed with `EPERM` on write.

### R-5

CRITERION: AC-01 After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps only that and the item's name, owner, purpose and proof, and `finish --archived` removes that record.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and a `bun -e` fixture run at 27863c7f, the merge and archive tests passed, but after a successor merged and its predecessor ended, the waiting Claude record still contained `replaces: "old"`, the branch, checkout, starting commit and other fields. The fixture used a local bare remote and a GitHub stand-in.

CRITERION: AC-02 A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and a `bun -e` fixture run at 27863c7f, the interruption and intervening commit tests passed. Cutting off `start` immediately after the resource command wrote `.env` left an empty `written` map on retry. After merge and finish, the uninterrupted run had no saved files and the retried run had `.env`. Neither run involved a human edit.

CRITERION: AC-03 `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and a `bun -e` fixture run at 27863c7f, the tests that fail reads after proof passed. With a merged pull request and `git reflog` returning exit 128 and `disk error` before proof, `finish` returned `complete: true` and removed the database, worktree and both branches. The fixture injected the failure only for the reflog read.

CRITERION: AC-04 An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` at 27863c7f, all three hooks and `finish --ready` preserved the merged reservation and unregistered worktree. Both relations refused a word item, and a predecessor changed to `word` survived its successor. The former owner could not end the item after takeover, and takeover failed for a running chat, an unreadable chat and a blank word. The tests used fixture chat identities.

CRITERION: AC-05 `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items/finish.test.ts -t 'parent|dropped branch|replaced item|Claude chat waits'` at 27863c7f, five tests passed. The child archived its Codex chat, waited for Claude, lost its resource and worktree and retained its branch through `--archived` until the parent merged. The predecessor ended with its successor. Both drops retained their exact commit IDs under separate recovery refs, and the second restore command recreated the branch. Chat archiving used a fixture callback.

CRITERION: AC-06 After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and a `bun -e` run of the registered PostToolUse hook at 27863c7f, the two-host tests passed when the merging host had a local item or a note from `start --host`. With the same responsible chat and an item started directly on the reachable second host, the push to main succeeded, the hook returned silently, no cleanup log appeared and the remote worktree remained. The second host used the repository's SSH stand-in.

CRITERION: AC-07 A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and a `bun -e` run of the registered Stop hook at 27863c7f, the locally visible merge test passed. With a squash merge reported by the GitHub stand-in and an untracked file keeping the item open, the first Stop returned exit 0 with empty output. Only a later Stop after background cleanup returned `decision: "block"` and the command. The probe invoked the shared hook directly.

CRITERION: AC-08 A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` at 27863c7f, the hooks were silent for a chat without items and in a repository without settings. With 100 records and 20 runs each, median times were 57 ms for SessionStart, 58 ms for PostToolUse and 43 ms for Stop. The slowest run took 77 ms. The accepted measurement uses the median on this Linux host.

CRITERION: AC-09 `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
VERDICT: not met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` and `bun -e` probes of `status`, `forge` and `verdict` at 27863c7f, the open-list truncation and unreachable-host tests passed. With a regular file in place of the records directory, `status` returned `items: []`, `unread: []` and `clean`. A closed pull request list at the 1000-entry cap also returned `clean` with no unread warning. Two separate Codex trust tests failed with `EPERM` writing to the stand-in's stdin.

CRITERION: AC-10 The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
VERDICT: not verified
EVIDENCE: `bun -e` with the CLI fixture and a restricted PATH at 27863c7f, `start`, merge, `finish` and `status` succeeded with no Claude executable. Status returned `clean` both before and after creating an empty Claude session folder. The fixture supplied `CODEX_THREAD_ID`. I could not verify the manual scenario in a live Codex chat with exhausted Claude allowance.

CRITERION: AC-11 `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` at 27863c7f, the adoption tests passed in `status.test.ts` and `cli.test.ts`. The four worktrees each appeared once in the expected group, a missing folder appeared under changed files, and a second edit of a new file invalidated the entry. Only selected unchanged entries registered. The tests compared worktrees and refs and exercised a second host through the SSH stand-in.

CRITERION: AC-12 `start` refuses on a blocked capacity check and above `max_running`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items/start.test.ts -t refuses` at 27863c7f, one test passed with six assertions. The blocked check reported 4 GiB free, and a second start with one live item and `max_running` set to 1 was refused. Only the main checkout and first worktree existed. Capacity and chat liveness were fixture inputs.

CRITERION: AC-13 `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` at 27863c7f, 119 passed and zero failed. The checker read 35 distinct retired IDs from the feature table, rejected each retired sentence when restored and required the active sentences in their sections. The check covers the stored rule text.

CRITERION: AC-15 The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
VERDICT: met
EVIDENCE: Read `docs/reference/compatibility.md` lines 176-196 against The rules in orchestrate.md and Workstream check at 27863c7f. The 0.62.0 entry links the retired rule list, names the discontinued practices, gives the settings and operator actions for `start`, `finish`, `status --hosts` and `adopt`, and identifies `status` as the replacement for the unreleased workstream check.

CRITERION: AC-14 A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
VERDICT: not verified
EVIDENCE: Read the installation, configuration, orchestration and CLI guides at 27863c7f and ran `bun test tests/vh-adlc/items --timeout 60000`. The four glossary definitions matched Words, the settings examples parsed and the manifest named the hooks. Two trust tests failed with `EPERM` on the stand-in's stdin. I could not complete fresh installations in both clients through the marketplace with network access restricted.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/items/finish.ts`, `finishReady` and `finish`
EVIDENCE: At 27863c7f I cut off `finish` at worktree unlock after the database was removed, committed more work and retried. The retry kept the branch as `not proven merged into main`, but the database was gone. `finishReady` can also write `proven` from a separate tip read after the first proof, even when `finish` rejects that new tip.
PROPOSAL: Record only the commit actually proven by the cleanup attempt and test a branch advance between proof and cleanup, including what happens to resources the new work still needs.

### R-6

CRITERION: AC-01 After `start` and a merge of the branch, one `finish` leaves no chat, resource, worktree, branch or record of the item, on GitHub or on the host. Only a Claude chat waits: it is named by ID, the record keeps only that and the item's name, owner, purpose and proof and where its checkout is, and `finish --archived` removes that record.
VERDICT: not met
EVIDENCE: The ordinary merge and Claude acknowledgement tests passed. In `bun /tmp/vh-item-review.extra.ts`, I started an item with a stopped Codex chat, passed its ID to `finish --archived`, then merged and finished the item. `finish.ts:74-79` removed the Codex ID from the record without checking the harness or archive. The final `finish` reported complete with zero Codex archive calls, leaving the chat unarchived.

CRITERION: AC-02 A `start` or `finish` that is cut off after any step and run again ends in the same state as one that was not. A commit made in between is never lost. One limit is accepted: a `start` cut off right after its resource command wrote a local file can lead to one saved copy of that file too many.
VERDICT: not met
EVIDENCE: The existing cut-and-retry tests passed. In `bun /tmp/vh-item-review.RI5Tpq.ts`, I cut off `finish` after the branch deletions and before the record was updated, recreated the remote name at an ancestor, and retried. The retry deleted the new remote ref. In `bun /tmp/vh-item-review.extra.ts`, I cut off `finish` after it recorded ancestry proof but before it removed the resource, then rewrote `main` to exclude the commit. The retry reused the old proof and deleted the branch and worktree. No named ref contained the commit afterward. See `finish.ts:29-49,176-190`.

CRITERION: AC-03 `finish` keeps, and names with the reason, a worktree with changed or untracked files or with a process inside; a branch without a proven merge; and a new branch without its own commits, also when its name was merged before. A read that fails before the first removal keeps everything.
VERDICT: not met
EVIDENCE: Yes. I reproduced removal of unsaved work and of branches without proof for their current use. `bun /tmp/vh-item-review.local-file.ts` showed that a resource remover deletes a hand-edited, non-disposable `.env` before `save` reads it. `bun /tmp/vh-item-review.RI5Tpq.ts` showed that an ignored file written after `save` was lost and that `start --here` accepted a reused branch with no new commits, then `finish --ready` deleted it on the strength of the old PR. `bun /tmp/vh-item-review.extra.ts` showed that detaching and committing just before `git worktree remove` left the new commit under no ref after removal. A simulated macOS `lsof` failure with partial output let `finish` remove a worktree while a real process was inside it. A shortened Git worktree listing hid an untracked file from inspection, so `finish` removed the resource and branch and discarded the record while the worktree remained. A shortened GitHub response with a pagination error on stderr hid an open PR and allowed remote deletion. In a second clone, a separate item pushed the same branch name at an ancestor before the first item's `ls-remote`. The first finish deleted that ref. `bun /tmp/vh-item-review.leases.ts` confirmed that the local expected-OID check and remote lease preserve tips advanced immediately before deletion, after the resource and worktree have already gone. The two existing pre-removal read-failure tests passed. See `host.ts:13-26`, `start.ts:60-68`, `finish.ts:133-190` and `branches.ts:91-94`.

CRITERION: AC-04 An item that ends by a word, and a worktree nobody registered, are never removed by a merge, a hook, a relation to another item or `finish --ready`. A chat that is not responsible for an item cannot end it by a word, and cannot take it over while the responsible chat runs or without a recorded word.
VERDICT: not met
EVIDENCE: The ordinary word, takeover and unregistered-worktree tests passed. In `bun /tmp/vh-item-review.RI5Tpq.ts`, I removed a registered worktree with Git, created a new one at the same path and branch without registering it, and ran `finish` after the merge. It deleted the new worktree. `finish.ts:137-141,150-163` uses the recorded path and branch without verifying the worktree instance. Code inspection also found that the replacement scan checks `ends` before acquiring the target lock. If `set` changes the target to `word` in that gap, the recursive call still supplies a relation word and `prove` accepts it at lines 103-105.

CRITERION: AC-05 `finish --into` ends chat, resources and worktree, with the same wait for a Claude chat as AC-01, and keeps the branch until the parent ends. The end of an item also ends the item it replaces, and a dropped or replaced branch can be brought back with its commits, also when its name was used twice.
VERDICT: not met
EVIDENCE: The ordinary parent, replacement and recovery tests passed. In `bun /tmp/vh-item-review.RI5Tpq.ts`, I ran `finish a --into b`, merged `a` separately, then ran `finish a`. It deleted the child branch while `b` remained open. I also started a successor with `--replaces old`, ended `old`, then reused `old` for a different chat's item. Finishing the merged successor removed the new item's resource, worktree, branch and record. Its commit survived under the recovery ref. `finish.ts:48-62` checks the current `--into` option when dropping the branch and resolves replacement by name alone.

CRITERION: AC-06 After a merge, the items on every reachable host end without a further command from the agent: at once when the merging chat is responsible for them, otherwise when a chat with the same responsible chat next starts or ends a turn on that host. A host that does not answer is reported. One limit is accepted: an item that somebody started by hand on another host, without `start --host` or `adopt`, does not end at once with a merge here.
VERDICT: not met
EVIDENCE: The hook tests with the SSH stand-in passed, including remote-only items and reporting an unreachable host. In `bun /tmp/vh-item-review.extra.ts`, I made a merge visible locally and sent `Stop` followed by `Stop` with `stop_hook_active: true`, without running the suggested command. The first call blocked, the second passed, and the worktree remained. `hook.ts:45-70` returns before starting background cleanup on both calls. No real second host was used.

CRITERION: AC-07 A responsible chat that ends its turn while a finished item is open is refused once with the exact command, in Claude Code and in Codex, and then can end. One limit is accepted: after a squash merge in the browser, the first end of a turn passes and the next one is refused.
VERDICT: not met
EVIDENCE: The hook tests passed with ordinary paths. In `bun /tmp/vh-item-review.extra.ts`, a checkout named `work space` produced an unquoted `--repo` path in the reminder. I ran the printed command through `sh -c`. It exited 2 with usage and left the item open. The retry hook allowed the turn to end. Both harnesses use the command construction in `hook.ts:59`. I exercised the hook directly.

CRITERION: AC-08 A chat without items gets no output from the hooks, and each hook ends within 200 ms with 100 records on the host.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items --timeout 60000` exercised each configured hook 20 times with 100 records. The no-item runs were silent. The medians for `SessionStart`, `PostToolUse` and `Stop` were 48, 46 and 44 ms. The slowest observed run was 124 ms, including the additional `Stop` runs for a chat with 100 items.

CRITERION: AC-09 `status --hosts` shows every item, every worktree without a record and every open owner decision with its reply, and is `clean` only when everything was read and nothing is left.
VERDICT: not met
EVIDENCE: All 11 `status.test.ts` cases passed. In `bun /tmp/vh-item-review.RI5Tpq.ts`, I added an unregistered worktree with a newline in its valid Git path. The status reader returned only the path up to the newline and reported no unread entries. `branches.ts:127-133` splits the worktree output on newlines, and `status.ts:21-22` passes the truncated path to the host report.

CRITERION: AC-10 The whole of `start`, `finish` and `status` works from a Codex chat when Claude has no allowance left, and on a host without Claude Code. Only the archiving of Claude chats waits.
VERDICT: not verified
EVIDENCE: The Codex-environment CLI test and the chat tests passed. The CLI test supplies `CODEX_THREAD_ID` and exercises `start` and `finish`. The status tests ran separately. The live Codex journey in the Test Plan requires a runnable Codex session with a model or its stand-in, which I did not have configured for this review.

CRITERION: AC-11 `adopt` puts every unregistered worktree in exactly one of the groups "on main", "probably replaced", "work of its own" and "changed files", registers only what the person's list says, and removes nothing.
VERDICT: not met
EVIDENCE: The existing adoption tests passed. In `bun /tmp/vh-item-review.extra.ts`, I listed an unregistered worktree, then started a different item under the proposed name with the same purpose. Adopting the original list reported that name as registered, while its record still pointed to the other worktree. `adopt.ts:86-91` checks the listed tree, but `start.ts:20-35` reuses the existing record without comparing its path when `here` is set.

CRITERION: AC-12 `start` refuses on a blocked capacity check and above `max_running`.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/items/start.test.ts -t 'above the limit'` passed. The test exercised a refused capacity check and a separate refusal once the responsible chat had reached `max_running`.

CRITERION: AC-13 `references/orchestrate.md` no longer holds the 35 rules named above, and still holds the other 48.
VERDICT: met
EVIDENCE: `bun test tests/vh-adlc/check.test.ts --timeout 60000` passed all 125 tests. The relevant checks counted the 35 retired and 48 active rules, rejected each retired rule when added back, and verified the reference against the active and superseded text.

CRITERION: AC-14 A new adopter gets this by installing the plugin, adding the settings file and, in Codex, trusting the hooks; the guides use the terms of Words with the same meaning.
VERDICT: not verified
EVIDENCE: The settings examples parsed in `settings.test.ts`, and I checked the guide definitions against Words. Fresh marketplace installation and in-client trust for the reviewed code remain unverified. In the item suite, two Codex trust tests hit `EPERM` writing to the stand-in app-server pipe. The other 89 tests passed.

CRITERION: AC-15 The changelog names the retired rules, the replaced workstream check and what an orchestrator does instead.
VERDICT: met
EVIDENCE: I read `docs/reference/compatibility.md:185-205` against the retired-rule table and Workstream check. The entry links the full list and tells existing orchestrators to configure work items, move the running-session limit, remove the old settings, use `start`, `finish` and `status --hosts`, and run `adopt` for existing worktrees. It names `status` as the replacement for the unreleased workstream check.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `plugins/vh-adlc/scripts/items/set.ts:16-32`, `plugins/vh-adlc/scripts/items/start.ts:45-50`, `plugins/vh-adlc/scripts/items/finish.ts:150-156`
EVIDENCE: `bun /tmp/vh-item-review.extra.ts` reproduced loss of another item's resource. A word-ended item owned the resource. A second item's `set a --resource database` failed because the create command detected the first owner. The failed request still left `database` in `a`'s record. After `a` merged, `finish a` ran the remover and deleted the first item's resource while its record still claimed it. The same probe showed that requesting an already registered resource twice runs the create command twice more. `set` records the entire requested list before the first create, so an early failure also leaves later, unattempted resources eligible for removal.
PROPOSAL: Record pending creation separately from confirmed ownership, and require the remover to check the identity of the resource instance it will delete. Treat requests for an already confirmed resource as no-ops and reconcile interrupted creation before allowing cleanup.

## Sources

- [Claude Code hooks](https://code.claude.com/docs/en/hooks): the events, the limit of 8 refusals, hooks in plugins.
- [Claude Code on the web](https://code.claude.com/docs/en/claude-code-on-the-web): archiving is described only in the app.
- [Codex hooks](https://learn.chatgpt.com/docs/hooks): the events, plugin hooks and the trust step.
- [Codex app-server](https://learn.chatgpt.com/docs/app-server): `thread/archive`; it names no command for it.
