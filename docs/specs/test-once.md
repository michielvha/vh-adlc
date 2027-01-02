---
status: draft
status_description: "Being specified; three questions wait for the owner and no review has run."
issue: https://github.com/michielvha/vh-adlc/issues/527
goal: "On one clone and its worktrees, a declared check that passed on the same inputs is answered from that pass and not run again."
covers:
  - plugins/vh-adlc/scripts/loop/saved-pass.ts
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/merge.ts
  - plugins/vh-adlc/scripts/loop/review-route.ts
  - plugins/vh-adlc/scripts/loop/command-hook.ts
  - plugins/vh-adlc/hooks/
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/concepts/authority.md
  - docs/get-started/installation.md
  - docs/user-guides/configuring-a-repository.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/loop/
  - tests/vh-adlc/check.test.ts
  - tests/vh-adlc/direct-operation-compatibility.test.ts
---

# Plan: Test once

A verification rung can declare what it depends on. When it has already passed on exactly that, the `rungs`
command reports the earlier pass and does not run it again.

## Context

### Owner summary

Implement runs a feature's checks at every task. Ship runs them again at completion, before a retried push
and after the merge. A merge without your approval runs them once more. Nothing looks at whether anything
changed in between. In one project, 3803 runs in three days repeated a check that had already passed.

After this change, a check in `.vh-adlc/loop.yaml` can have an `inputs` block: the files it depends on, the
files that cannot matter, and commands that print its tool versions. vh-adlc hashes those together with the
check's own command and the platform. If the check passed before with the same hash, the `rungs` command says so
and names the commit and date of that run. Otherwise it runs the check. A check without `inputs` runs every time,
as today.

Only a complete pass is saved. It counts in every worktree of the clone, on any branch, for 30 days.
`--again true` forces a run. In Claude Code and Codex, a hook refuses the bare command of such a check and
gives the command to use instead.

The main risk is an input nobody declared: the check is then skipped when it should have run. The advice is
therefore to start with all files and list only what cannot matter. Forgetting something on that list costs
an extra run, not a missed failure.

There is one saved pass per check, not per package. One changed file runs the whole check again, unless the
tool behind it has its own cache, as Go, Turborepo, Nx and Bazel do.

Sharing passes between machines and letting heavy runs wait for each other are left out. Three decisions are
yours: whether a saved pass is enough for a merge without your approval, whether this smaller first version is
right, and whether the shared testing convention may accept a saved pass.

Before you add `inputs`, update the plugin on every machine, because older versions stop on the new field.
Nothing is built and no review has run. Acceptance allows building this on a feature branch. Merging and
releasing stay separate.

### Background

**Harm.** Repeats cost a developer waiting time and machine load at every task, and nothing reduces them by
itself. One project measured its own runs over three days. Of 3803 repeats of a check that had passed, 21
failed. Four of those failures came from tests that read files of other packages, six looked like timing and
eleven were not settled. Runs that timed out or were killed cost as much as the repeats.

**The simplest alternative** is an instruction: do not run a check again when nothing changed. An agent can overlook it, and it
leaves each agent to judge what "nothing changed" means. A second alternative is to drop our own rule
and rely on the cache of the test tool. That works for checks whose tool has one. It leaves browser suites,
shell checks and `bun test` running in full. The design below is one helper file around the existing command,
so it beats both.

**Rules that repeat a check today.** All of them go through `runRungs`
(`plugins/vh-adlc/scripts/loop/rungs.ts:63`), which starts every rung it is given.

| Rule today | Where |
| --- | --- |
| Each task runs every applicable task-stage rung. | `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:49-53` |
| Ship runs every applicable rung at the head before it completes and pushes. | `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:51-55` |
| A retried or resumed push, or any commit after the verified one, runs them again. | `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:59-60` |
| After the merge they run again at the merge commit. | `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:61-63` |
| A contract-verified merge runs every rung its class names at the exact head. | `plugins/vh-adlc/references/authority.md:93-95`, `plugins/vh-adlc/scripts/loop/merge.ts:105` |
| A result recorded at another commit does not count. | `plugins/vh-adlc/references/loop-settings.md:64-65`, `plugins/vh-adlc/scripts/loop/rungs.ts:108-112` |
| A written procedure is performed again at each stage that needs it. | `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:61-63` |

**What existing tools do.** Read on 2027-01-02; the pages are under Sources.

| Tool | What it can reuse | What it leaves |
| --- | --- | --- |
| Go | A package's pass, when its test binary, flags, the files it opened in its module and the environment variables it read are unchanged | What a program started by the test reads. Passes did not carry over between worktrees in the trial below |
| Turborepo | A task, by declared inputs. Linked worktrees share the cache, and a remote cache can share it between machines | Only tasks it runs |
| Nx | A target, by declared inputs. An input can be a command such as `node --version` | Only targets it runs |
| Bazel | A test, until its declared dependencies change | Only tests built with Bazel |
| Task | A task, by a checksum of its `sources`, kept in `.task/` in the project folder | By default each worktree has its own checksums |

A trial with Go 1.27.5 on macOS used a test that opens one file and starts `cat` on another. The second run
was answered from the cache. In a second worktree of the same commit the test ran again, also with `-trimpath`.
Changing the opened file made it run. Changing the file that only `cat` reads, so that the test had to fail, gave a
cached `ok`; `-count=1` then failed. Hashing all files of the repository catches that case.

**Git's own view is not enough.** `git status` and `git diff` leave out a submodule change when `.gitmodules`
says `ignore = all` ([#461](https://github.com/michielvha/vh-adlc/issues/461)), and a changed file marked
`assume-unchanged`. In a trial repository with both, `git status` named neither. `git ls-files -s` still listed the
submodule, with mode 160000.

**Older plugins.** Plugin 0.66.0 on a settings file with `inputs` exits 2 with
`invalid loop settings: verification_rungs[0] contains unsupported fields`
(`plugins/vh-adlc/scripts/loop/settings.ts:70-72`).

## Scope

In scope:

- An optional `inputs` block on a command rung in `.vh-adlc/loop.yaml`.
- Saved passes, kept inside the clone, and their use by `cli.ts rungs` and `cli.ts merge-eligibility`.
- `--again true` on both commands and `--only <rung>` on `rungs`.
- A hook that refuses the bare command of a rung with `inputs`, in Claude Code and Codex.
- The procedures, references and guides that state today's rules.

Out of scope:

- Sharing passes between machines: it needs a store, network access at every run and a rule for whose pass to trust.
- Letting heavy runs wait for each other: it needs a lock with its own rules for waiting and crashes, and belongs in its own issue.
- A saved pass per package: the tools above already do this for their languages.
- Detecting inputs automatically: it needs tracing of each program a check starts, different on every system.
- Reusing the result of a written procedure: no command produced it, and its inputs are what a person or agent looked at.
- Reusing results in hosted CI: CI starts from a fresh clone and has no saved passes.
- An implementation reviewer that reads saved passes: the convention asks the reviewer to observe its own run.
- Fixing #461 for rung selection and the skip marker: it changes delivery decisions, so it stays its own issue.
- Hooks for other clients: the plugin installs none there today.

Limits that stay:

- An input nobody declared is not seen. Examples are a database's content, a network service, the clock, an
  environment variable, Git history, an installed package that differs from the lockfile, and a file that Git ignores. Declare
  it under `commands` or leave `inputs` out.
- A check that passes only sometimes keeps its pass once it has one, until its inputs change or 30 days pass.
- A file that changes during a run and is changed back before the end is not noticed.
- Two sessions that start the same check at the same moment both run it.
- Any process that can write to the clone can write a false saved pass. The same process can already change the plugin's scripts
  or the repository's hooks.

## Design

### Words

| Term | Meaning |
| --- | --- |
| Inputs | What a check's result depends on: files, tool versions, its command and the platform. |
| Saved pass | The note that a rung passed on exact inputs, kept in the clone. |
| Reused | A rung reported as passed from a saved pass, without running. |

"Saved pass" avoids "record", which already names the result of a written procedure (`--record`).

### Settings

```yaml
verification_rungs:
  - name: unit
    when: always
    command: go test ./...
    inputs:
      paths: ["**"]
      except: ["docs/specs/**"]
      commands: ["go env GOVERSION GOFLAGS"]
```

| Field | Value |
| --- | --- |
| `inputs.paths` | Required. At least one glob, matched from the root of the repository. |
| `inputs.except` | Optional globs of files that cannot change the result. |
| `inputs.commands` | Required. At least one shell command whose output is part of the inputs, such as a tool version, `echo "$DB_KIND"` or a checksum of an ignored file. |

`commands` is required because a missing tool version is the easiest input to forget. It also covers
environment variables and ignored files, so neither needs a field. Nx has the same kind of input. Only a hash of
the output is kept.

The parser refuses `inputs` on a written procedure, an empty or missing `paths` or `commands`, and unknown keys, with
the existing `invalid loop settings: verification_rungs[<i>].inputs...` form. A rung without `inputs` never reads or
writes a saved pass.

### The hash

`saved-pass.ts` holds the whole definition of the inputs and the form of a saved pass. It has three operations: compute the
hash, find a pass and save a pass. The hash covers:

- a version number of this format;
- the rung's `command`, `skipped_pattern` and `inputs` block;
- the folder the command runs in, relative to the repository's root;
- the operating system, its release and the processor type;
- the standard output of each command in `inputs.commands`;
- for each input file, its path, whether it is executable, and its bytes, or the target of a symbolic link.

The input files are the tracked files and the untracked files Git does not ignore, when they match `paths` and not
`except`. A file that matches the rung's own `when.paths` is always an input, even under `except`. Otherwise a
change could select the rung and then be left out of its hash.

The bytes come from the worktree, not from Git, so a test that runs before the commit and one that runs after it
have the same hash. It also makes `assume-unchanged` and Git's diff settings irrelevant. A tracked file that is missing counts
as missing. Reading and hashing the 3156 files of this repository (52 MB) took 0.4 seconds on a Mac.

No host name, user name or absolute path is added, so a later version can share passes without a new format.

**When the inputs cannot be known**, the rung runs as today, saves nothing and gives the reason:

- an input path is a submodule or another Git repository inside the worktree;
- a pattern in `paths` matches no file, which is usually a typing error;
- a file cannot be read, or its name is not valid UTF-8;
- a command in `inputs.commands` fails or takes more than 60 seconds.

An adopter whose check does not read a submodule puts it under `except`. This is why #461 need not come first:
a hidden submodule change cannot lead to a reused pass. #461 can still keep a rung from being selected, as it can today.

### Reuse and saving

For each rung it would start, `runRungs` does the following:

1. It computes the hash. If a saved pass with that hash is at most 30 days old and `--again true` is absent, the result is `passed`
   for the current head. It carries `reused` with the commit and time of the run, and the reason says the same in words.
2. Otherwise it runs the command as today.
3. After a pass it computes the hash again. If the hash is the same, it saves the pass. If an input changed during the run, it saves nothing.
4. After any other ending it removes a saved pass with that hash, so a failure found with `--again true` is not hidden afterwards.

These results are never saved: a failure, a timeout, a killed run, exit 126 or 127, a run with skipped mandatory
subchecks, a rung the owner allowed for one run, and at the completion stage a command that left the worktree changed.
A command always runs in full under its rung, so a run with a test filter never counts.

The 30 days limit how long an undeclared input can go unnoticed. Saving a pass also deletes older ones.

Saved passes are files in `vh-adlc/passes/` in the Git directory that all worktrees of a clone share
(`git rev-parse --git-common-dir`). They never appear in `git status` and disappear with the clone. Each holds the hash, the rung's name, the
commit, whether the worktree had uncommitted changes, the time and the duration. It holds no output. A file is written under a
temporary name and then renamed, so a reader never sees half of one. An unreadable one counts as absent. If
the directory cannot be written, for instance in a sandbox, the result of the run stands and the report says it was not saved.

### What replaces each rule

| Situation | New rule |
| --- | --- |
| Each task | The same command runs. Rungs with a saved pass for these inputs are reused. |
| Completion, before the push | The same. The last task's pass counts when only files under `except` changed since. |
| Retried or resumed push, later commit | The same. |
| After the merge | The same, in a checkout of the merge commit. If the default branch did not move in files that matter, the feature's pass counts. |
| Contract-verified merge | Each rung the class names passes at the exact head through a run or a saved pass for that head's inputs ([Q1](#q1-is-a-saved-pass-enough-for-a-merge-without-your-approval)). |
| A result at another commit | It counts only through a saved pass with the same hash. |
| Written procedure | Unchanged: performed again at each stage. |

Every other condition stays, such as the clean worktree at the completion stage, allowances, path classes and the owner's
paths. For a contract-verified merge, `merge-eligibility` takes the rung and its `inputs` from the default branch, as it already does for
its policy. The rung's own text is in the hash, so a pass saved under the branch's weaker definition does not match.
A suite against a live service depends on something no hash sees. Its rung declares no `inputs` and runs at each merge.

Ship and implement name each reused rung in their report, with the commit and date of its run.

### One saved pass per rung

| | Per rung (chosen) | Per package |
| --- | --- | --- |
| Saves | Every repeat on the same inputs, in any language | Also the unchanged packages when one file changed |
| Costs | One changed input runs the whole rung | A dependency graph and a list of files read for each language, which the tools above already maintain |
| Wrong skips | Hashing all files covers tests that read other packages | Each such test has to be observed, declared or always run |

A project that wants more splits a rung by module, each with its own `when.paths` and `inputs.paths`, or uses the
cache of its tool in `command`. A rung that must not use that cache says so itself, for example with `-count=1`.

### Running one rung

`rungs --only <rung> --run true` runs or reuses that rung alone, whatever its path condition and stage. It takes no
`--base`, `--merge` or `--stage`. It exits 0 when the rung passed and 3 otherwise. Its `advance` is always false, so it never
lets a task, push or merge go ahead. Its saved pass counts later. An unknown name or a written procedure exits 2.

### The hook

Claude Code and Codex can both refuse a shell command before it runs, through `PreToolUse`. The plugin already
ships one hooks file for both (`plugins/vh-adlc/hooks/hooks.json`). A fourth entry calls a small shell script.
The script ends at once unless the repository's `loop.yaml` has `inputs`. Otherwise it starts
`command-hook.ts`, which compares the typed command with the rungs that declare `inputs`.

It refuses when the rung's whole command is there as a command of its own, also after `cd x &&` or before a pipe
or redirection. The refusal names the rung and gives the full `rungs --only` command, and the same command with `--again true`.
Narrower or longer commands go through, such as one package or one test, so single tests while building stay free.

The implementation reviewer may run what it likes: the hook lets a command through when Claude Code names the
`vh-adlc-reviewer` agent, and when the `review` command has set `VH_ADLC_REVIEW=1` for the reviewer it starts.

The hook cannot see:

- a script, Makefile target or Git hook that runs the test tool itself;
- the same check written differently, for example with `-count=1` added;
- a terminal outside the agent;
- a command in Codex before the user has trusted the plugin's hooks, which is needed again after an update;
- any other client.

A hook that fails lets the command through. It saves time and is no safety measure, so nothing relies on it.

### Several machines

Each machine has its own saved passes, and the saving applies on each of them. Sharing would take a store that every machine can reach, such as Git
refs on the remote. It would also take permission to push to it, a network read before each check, a rule for deleting old passes and a
decision about whose pass to trust. Anybody who can write there could make a check disappear elsewhere. Machines with a
different system or tool version would not match anyway. Turborepo offers this today through its remote cache, inside the rung's command.

### Update and rollback

1. Update the plugin on every machine, and in every session, that works on the repository.
2. Add `inputs` to a rung in `.vh-adlc/loop.yaml` on the default branch. Start with `paths: ["**"]` and add to `except` only what the check never reads.
3. In Codex, trust the hooks again.

An older plugin stops every loop command in that repository until it is updated. To go back, remove `inputs` first and then
install the older plugin. Saved passes left in the clone do no harm. Nothing changes for a repository that does not add
`inputs`, so this is no breaking change. The compatibility page gets the order above.

## Acceptance Criteria

- [ ] AC-01: A rung with `inputs` that passed is not started again for the same inputs: not at either stage, at a later commit, on another branch, in another worktree of the clone, or after the merge. Its result is `passed` and names the commit and time of the run it relies on.
- [ ] AC-02: A rung runs when anything in its inputs differs from its saved pass: the bytes, executable bit, link target, presence or name of an input file, committed or not and also when marked `assume-unchanged`; its command, skipped pattern or `inputs`; the folder it runs in; the output of a declared command; the system, its release or the processor type. A file that matches `when.paths` counts even under `except`.
- [ ] AC-03: When the inputs cannot be known, for each case the Design lists, the rung runs, no pass is saved and the result gives the reason.
- [ ] AC-04: Only a complete pass is saved. A failure, timeout, killed run, command that could not run, skipped mandatory subcheck, allowed rung, input that changed during the run, or worktree left changed at the completion stage leaves no saved pass for those inputs.
- [ ] AC-05: A rung without `inputs` runs at every call and saves nothing, and a saved pass that is damaged or cannot be written never changes the result of a run.
- [ ] AC-06: `merge-eligibility` accepts a saved pass for the inputs of the exact head under the default branch's definition of the rung, and still refuses every change it refuses today.
- [ ] AC-07: `--again true` runs a rung that has a saved pass, a failure then removes that pass, and a pass older than 30 days is not reused.
- [ ] AC-08: `rungs --only <rung> --run true` runs or reuses that rung alone, its pass is reused by later stages, and it never reports that a stage may advance.
- [ ] AC-09: In Claude Code, the bare command of a rung with `inputs` is refused with the command to use instead, while a narrower command, a rung without `inputs`, the `vh-adlc-reviewer` agent and a failing hook are let through.
- [ ] AC-10: A wrong `inputs` block is refused with the name of the field.
- [ ] AC-11: From the last task of a feature through ship's completion stage, a session that follows implement and ship runs a rung with `inputs` once when only files under `except` change in between, and its report names the reused pass.
- [ ] AC-12: The loop settings reference, the authority reference and its concept page, the configuration guide, the installation page and the compatibility page state the new rules, the terms in Words with the same meaning, the limits, what the hook does and cannot see, whether it was tried in Codex, and the order of the update.

## Test Plan

Each check counts its own starts in a file outside the repository, so a test sees whether it ran and not only what was reported.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/saved-pass.test.ts`, through the command line in a real Git repository: pass with uncommitted work at the task stage, commit, then the completion stage, a second worktree on another branch and `--merge` on a merge commit. The counter stays at 1 and each result names the first run. |
| AC-02 | The same file: a table with one case for each part of the hash. Each case starts from a saved pass, changes only that part and expects the counter to rise. System, release and processor type are passed in. Leaving any one part out of the hash makes its case fail. |
| AC-03 | The same file: a submodule with `ignore = all`, a nested repository, a pattern without a match, an unreadable file, a name that is not UTF-8 (on Linux, since macOS refuses such a name) and a declared command that fails or takes too long. Two calls give two starts, no saved pass and the reason. |
| AC-04 | The same file: one case for each ending. The next call starts the check again. |
| AC-05 | The existing `rungs.test.ts` and `cli.test.ts` cases pass with their expectations unchanged. New cases: two calls without `inputs`, a saved pass cut in half, and a directory that cannot be written. |
| AC-06 | `tests/vh-adlc/loop/merge.test.ts`: eligible with a saved pass and no start; not eligible after a failing run; a pass saved under a different definition on the branch leads to a run; the existing refusals stay. |
| AC-07 | `saved-pass.test.ts`: a forced run that fails, followed by a normal call that starts the check again, and a saved pass dated 31 days back. |
| AC-08 | `tests/vh-adlc/loop/cli.test.ts`: exit codes, `advance: false`, a following stage that reuses the pass, an unknown name and a written procedure. |
| AC-09 | `tests/vh-adlc/loop/command-hook.test.ts` runs the script from `hooks.json` with the input format both clients document. Must refuse: `go test ./...`, `cd api && go test ./...`, `go test ./... 2>&1 \| tail`. Must let through: `go test ./api`, `go test ./... -run TestA`, `git commit -m "run go test ./..."`. It also covers the other cases in the criterion. A live session in Claude Code with the plugin from the branch is refused once and then uses the given command. |
| AC-10 | `tests/vh-adlc/loop/settings.test.ts`: each refusal named under Settings. |
| AC-11 | `tests/vh-adlc/loop/test-once-live.sh`, in a scratch repository with a local remote, runs a fresh Claude Code session on the last task of an accepted feature and another for ship's completion stage. It keeps both transcripts. Pass: the counter is 1 and ship's report names the commit of the run. |
| AC-12 | The documentation is read against the criterion by the implementation reviewer. `direct-operation-compatibility.test.ts` still finds the exact `rungs` commands in both skills. |

## Tasks

None yet; written once the document is planned.

## Open Questions

### Q1: Is a saved pass enough for a merge without your approval?

**Recommendation:** A. The saved pass is for the same files, command and tools, and a check against a live service runs at each merge anyway.

| Option | You get | It costs |
| --- | --- | --- |
| **A. Yes, the same rule as everywhere** | No repeat at the merge | An undeclared input can let a change merge without a new run and without you looking |
| **B. No, always run at the merge** | One real run right before a merge nobody reviews | The full check once more for each such merge |

**Why this is yours:** it changes what may reach the default branch without you.

### Q2: May the first version leave out sharing between machines and waiting for heavy runs?

**Recommendation:** A. It removes the repeats on each machine, and both other parts can follow without changing it.

| Option | You get | It costs |
| --- | --- | --- |
| **A. One clone first, two follow-up issues** | The saving soon, with no network and no question of trust | A second machine runs a check once more, and heavy runs can still overload a machine |
| **B. Everything in #527 at once** | The whole issue in one release | A shared store, its permissions and a lock, all to be specified first |

**Why this is yours:** #527 promises both parts, and this narrows it. With A, #527 stays open until the follow-up issues exist.

### Q3: May the shared testing convention accept a saved pass as evidence?

**Recommendation:** A. Otherwise the convention and this feature tell an agent opposite things.

The pinned `conventions/testing.md` says "Run evidence uncached" and "Evidence belongs to one exact commit". `conventions/test-strategy.md`
asks for one full, uncached run on the final change, and `conventions/delivery.md` merges mechanical work when "every check passes on the exact head".

| Option | You get | It costs |
| --- | --- | --- |
| **A. Add one exception to the convention** | A saved pass counts as evidence when the report names its commit and date | A separate pull request in `vhco-pro/docs`, and each repository moves its pin before it adds `inputs` |
| **B. Leave the convention as it is** | No change outside this repository | Saved passes work only where a repository's own instructions override the convention |

**Why this is yours:** it changes a rule for all your repositories, in another repository.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |

## Sources

- [go command, test caching](https://pkg.go.dev/cmd/go): which runs Go reuses, and that files opened in the module and environment variables count.
- [Turborepo, caching](https://turborepo.dev/docs/crafting-your-repository/caching): inputs, remote cache and the cache shared by Git worktrees.
- [Nx, inputs](https://nx.dev/docs/reference/inputs): file sets, environment variables and runtime commands as inputs.
- [Bazel, command-line reference](https://bazel.build/reference/command-line-reference): when `cache_test_results` runs a test again.
- [Task, up-to-date checks](https://taskfile.dev/docs/guide/up-to-date): checksums of `sources` and the `.task/` folder.
- [Claude Code, hooks](https://code.claude.com/docs/en/hooks.md): refusing a command in `PreToolUse`, `agent_type`, and that hooks also run in subagents.
- [Codex, hooks](https://learn.chatgpt.com/docs/hooks.md): refusing a command in `PreToolUse`, trust after each change, and that hooks are no complete boundary.
