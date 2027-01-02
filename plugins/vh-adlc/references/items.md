# Work items

A work item is one piece of work and everything made for it: chats, resources such as a test database, a worktree and a branch.
`start` writes down what it is for and how it ends. `finish` ends all of it together. State is what Git, GitHub, the running chats and one
small file for each item show, and every command is safe to run again.

A repository uses this once `.vh-adlc/items.yaml` is on its default branch. Run the commands from the plugin directory with
`bun scripts/items/cli.ts`, and pass `--repo <checkout>` when you are elsewhere. The host needs Bun, Git 2.36 or newer and an authenticated `gh`.

## How an item ends

| Ending | When |
| --- | --- |
| `merge` | Its last commit is in a merged pull request of its branch, or on the default branch. This is the default |
| `chat` | A worktree that a harness made for a chat, registered by the hook. It ends when the chat is archived; once it has a commit of its own, a merge ends it |
| `word` | Only when somebody says so. For a reserved test database, a preview or a release checkout: things that look empty and are still needed |

The chat that started an item is responsible for it. Only that chat can end it by a word or change it.

A chat that goes on after its branch is merged needs an item that ends by a word: `set <name> --ends word`. This holds for a chat that coordinates
others or makes releases. A Claude chat that waits for its next message may have no process, and then nothing shows that it is still needed. After the
merge a `finish --ready` takes its worktree away. Its commits are on the default branch by then, and changed files keep the worktree.

## Commands

| Command | Use it |
| --- | --- |
| `start <name> --purpose <text>` | For every new piece of work. Makes the branch and worktree from the default branch, or from `--base`, and each `--resource` |
| `start <name> --here --purpose <text>` | To register the linked worktree you are in |
| `finish --ready --hosts` | After a merge. Ends everything that is proven finished |
| `finish <name> --into <parent>` | When the branch went into another item's branch. Everything but the branch ends now, and the branch ends with the parent |
| `finish <name> --word <text>` | When work is done without a merge, or dropped. Quote the person who decided it. It takes several names |
| `finish --archived <chat>` | After you archived a Claude chat that `finish` named |
| `set <name>` | To change `--purpose`, `--ends` or `--waits`, or to make a `--resource` for it now |
| `set --take-from <chat> --word <text>` | To become responsible for the items of a chat that is gone. Needs the project owner's word |
| `status --hosts` | To see what waits for the owner, what is left and why, and which hosts did not answer. It also shows what the [automatic cleanup](clean.md#the-automatic-run) did. Changes nothing |
| `adopt --output <file> --hosts` | Once, to sort the worktrees that exist already into groups |
| `adopt --from <file>` | To register what a person decided about that list. Add `--names a,b --resource database` for worktrees that already have a test database: the list cannot know, and without it the database stays behind |

The name is also the branch. Give the type prefix your repository uses, as in `start docs/setup-guide`: the branch is `docs/setup-guide` and the item
`docs-setup-guide`. Every command takes either form, and `--help` lists all options.

More for `start`: `--ends word`, `--replaces <item>` for a new attempt, `--waits <url>` for the issue or pull request it waits for, `--host <name>`
to make it on another host, and `--for claude:<id>` or `--for codex:<id>` for the chat that will do the work. Where the plugin's hooks run, a
chat that starts in the worktree is added by itself.

A worktree that a harness made for a chat is registered when the chat starts, without resources. When that chat needs a test database, make it with
`set <name> --resource <resource>` and not with the repository's own command: only a resource on record goes when the item ends. If the database is there
already, run the same command: `create` is safe to repeat, and for a resource on record nothing runs. `status` shows the item's name.

`status` lists everything, with what needs somebody first. `--short` only counts the worktrees without a record and the decisions without a `Reply:` line. Every command takes `--json`.

## What finish keeps

`finish` reads everything first, also on GitHub, and a read that failed or stopped halfway keeps the whole item. It never uses force, and an interrupted run
proves the merge again. It names each thing it keeps with the reason:

- a chat that still runs. Archive a Claude chat with the host's own tool, by the exact ID; Codex chats are archived by the command.
- a worktree with changed or untracked files, with a process inside, or that somebody locked. `finish` names each process by program, number, age, memory and CPU time,
  and stops none. Unlock it when nobody needs the lock.
  Claude Code locks the worktrees it makes. Such a lock holds until the chat it names is archived: archive that chat, then run `finish --archived <chat>`,
  which also ends the item when its work is merged. The lock of a subagent holds while its process lives.
- a branch that is not proven merged, or that an open pull request on GitHub still uses.
- a branch or worktree that is not the one this item made. `start` puts a mark in Git's own data of both, which goes when Git removes them, so something new
  under the same name has none. If it is the right one, run `start <name> --here --purpose <the same purpose>` in the worktree.
- an item whose branch on GitHub is at a commit that is neither the merged one nor pushed from this host. When nobody needs that branch, delete it with the command that `finish` prints.
- a resource whose `create` was interrupted. Run `set <name> --resource <resource>` again.

Three things it cannot see. A file written in the last moment before Git removes the worktree goes with it; a commit made then stays under
`refs/vh-adlc/ended/`. A `remove` command does what the repository wrote in it, so each item needs an instance of its own. And a process that your
user may not inspect does not count as working in the folder.

A dropped or replaced branch goes from this host, and `finish` prints the `git branch` command that brings it back. On GitHub it stays, because nothing proves it
merged; `finish` prints the command that deletes it there.

An ignored file that the settings do not list, such as a changed `.env`, is moved to `~/.local/state/vh-adlc/saved/` when it cannot be made again and is
no copy of one the host still has. It can hold keys, so only your user can read the folder. `status` names it until somebody deletes it.
Never print the content of such a file.

Do not remove an item's worktree, branch or test database by hand, and do not use `after-merge` or a branch sweep for it. What nobody registered stays
under the rules of [branches.md](branches.md).

## Hooks

The plugin's hooks do four things. Three are for a repository that uses work items. When a chat starts in a worktree, it is told which item that is. After a
merge or a push by a responsible chat, and when such a chat starts or ends a turn, `finish --ready` runs in the background. When a responsible chat ends its turn
while a finished item is still there, it is reminded once with the exact command.

The fourth is for the whole Linux host: when a chat starts or ends a turn in any repository, `vh-adlc clean` runs in the background if it is due. [clean.md](clean.md#the-automatic-run)
says for which checkouts, and how to switch it off. `~/.local/state/vh-adlc/items/hook.log` holds what they did.

In Codex, a person trusts the hooks with `/hooks`, and again after each update of the plugin. Until then Codex skips them, and `status` says so. In a harness without hooks, run
`finish --ready --hosts` after a merge yourself.

## Settings

`.vh-adlc/items.yaml` on the default branch. Only `schema_version` is required.

```yaml
schema_version: 1
max_running: 3
worktrees: ../demo-wt
disposable:
  - .tmp/
scripts:
  - scripts/dev/
resources:
  database:
    create: scripts/dev/database.sh create "$VH_ADLC_ITEM"
    remove: scripts/dev/database.sh remove "$VH_ADLC_ITEM"
```

| Field | Meaning |
| --- | --- |
| `max_running` | How many items with a running chat one responsible chat may have, on every host. `start` refuses above it. Without it, the host decides, as below |
| `worktrees` | The folder for new worktrees, relative to the main checkout. Default `../<checkout>-wt` |
| `disposable` | Ignored paths that may go with a worktree. Everything in them can be made again |
| `resources` | Each has a `create` and a `remove` command. Both must be safe to run twice, and `remove` must succeed when nothing is there. They may touch only what belongs to this item |
| `scripts` | The files those commands need. They run from a temporary copy of the default branch, so a branch cannot change them |

Without `max_running`, a host runs one item for each CPU or one for each 4 GiB of memory, whichever gives less, and never fewer than 3. For one host you can write another
number, up or down, in its file `~/.config/vh-adlc/max-running`, which holds only that number, from 1 to 9999. When the repository and the host both name a number, the smaller one counts.
Write one for a container, which can show the CPUs and memory of the whole machine. `scripts/host/capacity.sh` prints the host's number, and `start` names the limit and where it
comes from when it refuses.

The commands get `VH_ADLC_REPO`, the main checkout, `VH_ADLC_ITEM`, `VH_ADLC_WORKTREE` and `VH_ADLC_ITEM_ID`, which a later item with the same name does not have.
`create` must fail when the instance belongs to something else. A resource goes on record only when `create` succeeds.

The other hosts are ssh names in `~/.config/vh-adlc/hosts`, one per line. Each needs Bun, and the repository at the same place under the home folder.
