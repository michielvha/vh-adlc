---
status: draft
status_description: "Being specified; review R-1 is applied, a second look at the changes follows, and three questions wait for the owner."
issue: https://github.com/michielvha/vh-adlc/issues/527
goal: "On one clone and its worktrees, a declared check that passed on the same inputs is answered from that pass and not run again."
covers:
  - plugins/vh-adlc/scripts/loop/saved-pass.ts
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/merge.ts
  - plugins/vh-adlc/scripts/loop/command-hook.ts
  - plugins/vh-adlc/hooks/
  - plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md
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
  - tests/vh-adlc/items/hooks.test.ts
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

You asked that this lets you do more at the same time and never makes work slower. No session waits for another one. The files
are read once per call, which took 0.2 to 0.8 seconds for this repository. That is a loss for a check that takes less, so the command names
such a check and the guide says to leave `inputs` out there. For an ordinary shell command the hook costs about as much as starting an empty shell.

The main risk is an input nobody declared: the check is then skipped when it should have run. The advice is
therefore to start with all files and list only what cannot matter. Forgetting something on that list costs
an extra run, not a missed failure.

There is one saved pass per check, not per package. With all files as inputs, one changed file runs the whole check again. A
check can narrow that with a command that prints the files it depends on, or rely on the cache of its tool.

Sharing passes between machines and letting heavy runs wait for each other are left out. Three decisions are
yours: whether a saved pass is enough for a merge without your approval, whether this smaller first version is
right, and whether the shared testing convention may accept a saved pass.

Before you add `inputs`, update the plugin on every machine, because older versions stop on the new field.
Nothing is built. One review ran, and its nine findings are applied. Acceptance allows building this on a feature branch. Merging and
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
| A contract-verified merge runs every rung its class names at the exact head. | `plugins/vh-adlc/references/authority.md:93-95`, `plugins/vh-adlc/scripts/loop/merge.ts:111` |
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
- `--again true` on both commands, and `--only <rung>` on `rungs`.
- A hook that refuses the bare command of a rung with `inputs`, in Claude Code and Codex.
- The procedures, references and guides that state today's rules.

Out of scope:

- Sharing passes between machines: it needs a store, network access at every run and a rule for whose pass to trust.
- Letting heavy runs wait for each other: it needs a lock with its own rules for waiting and crashes, and belongs in its own issue.
- A saved pass per package: the tools above already do this for their languages.
- Detecting inputs automatically: it needs tracing of each program a check starts, different on every system.
- Reusing the result of a written procedure: no command produced it, and its inputs are what a person or agent looked at.
- Reusing results in hosted CI: CI starts from a fresh clone and has no saved passes.
- A reviewer that relies on saved passes: the convention asks the reviewer to observe its own run.
- Keeping file hashes between calls: reading sizes and times alone took 0.04 seconds against 0.17 for hashing everything, too little to keep a second store correct.
- Fixing #461 for rung selection and the skip marker: it changes delivery decisions, so it stays its own issue.
- Hooks for other clients: the plugin installs none there today.

Limits that stay:

- An input nobody declared is not seen. Examples are a database's content, a network service, the clock, an
  environment variable, Git history, an installed package that differs from the lockfile, and a file that Git ignores. Declare
  it under `commands` or leave `inputs` out.
- A check that passes only sometimes keeps its pass if its first run on those inputs passed.
- A test tool that retries failed tests by itself and then exits 0 looks like a pass. Turn its retries off in the command.
- A file that changes during a run and is changed back before the end is not noticed.
- Two sessions that start the same check at the same moment both run it. Neither waits.
- An edit to any file in the worktree during a run, by you or another session, means that its pass is not saved.
- Any process that can write to the clone can write a false saved pass. The same process can already change the plugin's scripts
  or the repository's hooks.

## Design

### Words

| Term | Meaning |
| --- | --- |
| Inputs | What a check's result depends on: files, tool versions, its command and the platform. |
| Saved pass | The note that a rung passed on exact inputs, kept in the clone. |
| Failure note | The note that a rung failed on exact inputs. It keeps a retry on them from being saved as a pass. |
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
| `inputs.paths` | At least one glob, matched from the root of the repository. |
| `inputs.except` | Optional globs of files that cannot change the result. Only with `paths`. |
| `inputs.list` | Instead of `paths`: a shell command that prints the files the check depends on, one path per line from the root of the repository. |
| `inputs.commands` | Required. At least one shell command whose output is part of the inputs, such as a tool version, `echo "$DB_KIND"` or a checksum of an ignored file. |

`commands` is required because a missing tool version is the easiest input to forget. It also covers
environment variables, build tags set outside the command, and ignored files such as generated code, so none of those needs a field. Nx has the same kind of
input. Only a hash of the output is kept.

`paths: ["**"]` with a short `except` is the safe start. Its price is that one edit runs the whole check again. `list` lets a
check bring a narrower answer from a tool that knows its dependencies, such as `go list`, without vh-adlc knowing the language. The author of
the command answers for its completeness: a file that a test opens and the command does not print is an undeclared input. A printed file
counts even when Git ignores it.

The parser refuses `inputs` on a written procedure, an empty or missing `commands`, anything but exactly one of `paths` and `list`, `except` beside `list`, and unknown keys, with
the existing `invalid loop settings: verification_rungs[<i>].inputs...` form. A rung without `inputs` never reads or
writes a saved pass.

### The hash

`saved-pass.ts` holds the whole definition of the inputs and the form of a saved pass. It has three operations: compute the
hash, find the note for it, and save a pass or a failure. The hash covers:

- a version number of this format;
- the rung's `command`, `skipped_pattern` and `inputs` block;
- the operating system, its release and the processor type;
- what each command in `inputs.commands` prints, with standard output and standard error apart, since `java -version` uses the second;
- for each input file, its path, whether it is executable, and its bytes, or the target of a symbolic link.

The input files are the tracked files and the untracked files Git does not ignore, when they match `paths` and not
`except`, or the files `list` prints. A file that matches the rung's own `when.paths` is always an input. Otherwise a
change could select the rung and then be left out of its hash.

The bytes come from the worktree, not from Git, so a test that runs before the commit and one that runs after it
have the same hash. It also makes `assume-unchanged` and Git's diff settings irrelevant. A tracked file that is missing counts
as missing.

**One reading per call.** The files and the output of the declared commands are read once and shared by all rungs of a call. They are read
again only after a command has run, and that reading serves the next rung. In the same call, a file whose size, times and file number did not change
keeps its hash, unless it changed less than two seconds before it was read. On a Mac with a load of 16, reading and hashing the 3172 files
of this repository (52 MB) took 0.8 seconds the first time and 0.2 the second.

The report gives the time spent on this. When a rung ran in less time than that, the report names it and advises to remove its `inputs`.

No host name, user name or absolute path is added, so a later version can share passes without a new format.

**When the inputs cannot be known**, the rung runs as today, saves nothing and gives the reason:

- an input path is a submodule or another Git repository inside the worktree;
- an input is a symbolic link that leads to anything but an input file, or a folder whose files are all inputs;
- a pattern in `paths` matches no file, which is usually a typing error;
- `list` fails, takes too long, prints nothing, or prints anything but files in the worktree;
- a file cannot be read, or its name is not valid UTF-8;
- a command in `inputs.commands` fails or takes more than 60 seconds. `saved-pass.ts` takes this limit as an option, and tests pass a short one.

An adopter whose check does not read a submodule or link puts it under `except`. This is why #461 need not come first:
a hidden submodule change cannot lead to a reused pass. #461 can still keep a rung from being selected, as it can today.

### Reuse and saving

For each rung it would start, `runRungs` does the following:

1. It computes the hash. If a saved pass with that hash is at most 30 days old and `--again true` is absent, the result is `passed`
   for the current head. It carries `reused` with the commit and time of the run, and the reason says the same in words.
2. Otherwise it runs the command as today.
3. After a pass it reads the worktree again. It saves the pass only if the hash is the same, `HEAD` did not move, no file that Git does not
   ignore changed, `except` included, and there is no failure note for the hash. This holds at every stage and for `--only`.
4. After a failure it replaces any saved pass with that hash by a failure note. A later run on the same inputs that passes is a retry. Its
   result counts for that call, as today, and leaves no saved pass, so the check runs each time until an input changes.
5. After any other ending it saves nothing and removes a saved pass with that hash.

These results never become a saved pass: a failure, a timeout, a killed run, exit 126 or 127, a run with skipped mandatory
subchecks, a rung the owner allowed for one run, a retry after a failure, and a run that changed the worktree.
A command always runs in full under its rung, so a run with a test filter never counts.

The 30 days limit how long an undeclared input can go unnoticed. They hold for failure notes too, and saving either deletes older ones.

There is no lock. Sessions never wait for each other, and the work on saved passes starts nothing in the background.

Saved passes are files in `vh-adlc/passes/` in the Git directory that all worktrees of a clone share
(`git rev-parse --git-common-dir`). They never appear in `git status` and disappear with the clone. Each holds the hash, the rung's name, the
commit, whether the worktree had uncommitted changes, the result, the time and the duration. It holds no output. A file is written under a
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

The texts that state today's rules change as follows. In both skills only the Loop routes section changes, because the other sections are
locked to their approved text by `tests/vh-adlc/direct-operation-compatibility.test.ts`.

- **Implement.** A reused rung counts as passed at the task's commit and as verification observed in this run. The evidence line names the rung, says that it was reused, and gives the commit and date of the run it relies on.
- **Ship.** The retried push and the delivery check still run the completion stage, which may reuse. "Results from any other commit block" becomes: a result from another commit counts only when the command reports it as reused. Ship's report names each reused rung with the commit and date of its run.
- **Authority reference.** "Runs every rung the class names" becomes "requires a pass of every rung the class names, by a run or a saved pass for that head's inputs". The merge report names each reused rung with the commit and date. The diagram on the concept page follows.
- **Loop settings reference.** The same change for the class's `rungs`, for the results recorded at another commit and for the retried push.
- **`merge-eligibility`.** It takes `--again true`. Its `reason` no longer says that every check passed at this head when some were reused, and names those.

### One saved pass per rung

| | Per rung (chosen) | Per package |
| --- | --- | --- |
| Saves | Every repeat on the same inputs, in any language | Also the unchanged packages when one file changed |
| Costs | One changed input runs the whole rung | A dependency graph and a list of files read for each language, which the tools above already maintain |
| Wrong skips | Hashing all files covers tests that read other packages | Each such test has to be observed, declared or always run |

A project that wants more splits a rung by module, each with its own `when.paths` and its own `inputs.paths` or `inputs.list`, or uses the
cache of its tool in `command`. A rung that must not use that cache says so itself, for example with `-count=1`.

### Running one rung

`rungs --only <rung> --run true` runs or reuses that rung alone, whatever its path condition and stage. It exits 0 when the rung passed
and 3 otherwise. Its `advance` is always false, so it never lets a task, push or merge go ahead. Its saved pass counts later.

When the rung does not pass, it prints the check's whole output on standard error before its JSON answer. The first error is then there to
read, also through `2>&1 | head`; the JSON itself keeps only the last 2000 characters, as today (`plugins/vh-adlc/scripts/loop/cli.ts:218`).

An unknown name, a written procedure, a missing `--run true`, and `--base`, `--merge`, `--stage`, `--record` or `--allow` beside `--only` exit 2.

### The hook

Claude Code and Codex can both refuse a shell command before it runs, through `PreToolUse`. The plugin already
ships one hooks file for both (`plugins/vh-adlc/hooks/hooks.json`). A fourth entry calls a plain `sh` script, which decides in two steps:

1. The script looks for the text of a declared `command` in what the agent typed, up to the command's first quote or backslash. It reads
   `loop.yaml` line by line and starts no other program. Without a match it ends. That covers `git status`, `go test ./api` and every repository without the file.
2. Only after a match it starts `command-hook.ts`, which reads the settings properly and refuses when the rung has `inputs` and its
   whole command is there as a command of its own, also after `cd x &&` or before a pipe or redirection.

A trial version of the first step took 4.9 to 5.5 ms at the median for `git status` in a repository with rungs. Starting an empty `sh` took 4.8 to 5.7 ms in the
same runs, and the hook the plugin already has after each command took 7.2 to 8.3 ms.

The refusal names the rung and gives the full `rungs --only` command, and the same command with `--again true`. Refusing a piped command loses
nothing, because `--only` prints the whole output of a failure. Narrower or longer commands go through, such as one package or one test, so single tests
while building stay free.

A command that starts with a variable assignment also goes through, because it is a different run. Reviewers use this: the reviewer's
instructions, which every review route and host passes on, say to start a declared check with `VH_ADLC_REVIEW=1`. No client-specific way to recognise a reviewer is
needed. A reviewer that forgets it is refused once and can use the command with `--again true`.

The hook cannot see:

- a script, Makefile target or Git hook that runs the test tool itself;
- the same check written differently, for example with `-count=1` or a variable in front;
- a command whose text in `loop.yaml` spans lines, apart from its first line;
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
- [ ] AC-02: A rung runs when anything in its inputs differs from its saved pass: the bytes, executable bit, link target, presence or name of an input file, committed or not and also when marked `assume-unchanged`; its command, skipped pattern or `inputs`; the files `list` prints; what a declared command prints on either output; the system, its release or the processor type. A file that matches `when.paths` counts even under `except`.
- [ ] AC-03: When the inputs cannot be known, for each case the Design lists, the rung runs, no pass is saved and the result gives the reason.
- [ ] AC-04: Only a complete pass is saved, at every stage. A failure, timeout, killed run, command that could not run, skipped mandatory subcheck, allowed rung, retry after a failure on the same inputs, input that changed during the run, moved `HEAD`, or changed file that Git does not ignore leaves no saved pass.
- [ ] AC-05: A rung without `inputs` runs at every call and saves nothing. A saved pass that is damaged or cannot be written never changes the result of a run, and the report says when a pass could not be saved.
- [ ] AC-06: `merge-eligibility` accepts a saved pass for the inputs of the exact head under the default branch's definition of the rung, names each reused rung in its `reason`, and still refuses every change it refuses today.
- [ ] AC-07: On `rungs` and `merge-eligibility`, `--again true` runs a rung that has a saved pass, a failure then removes that pass, and a pass older than 30 days is not reused.
- [ ] AC-08: `rungs --only <rung> --run true` runs or reuses that rung alone, its pass is reused by later stages, a failure prints the check's whole output, and it never reports that a stage may advance.
- [ ] AC-09: In Claude Code, the bare command of a rung with `inputs` is refused with the command to use instead, while a narrower command, a rung without `inputs`, a command that starts with `VH_ADLC_REVIEW=1` and a failing hook are let through. A command without the text of a declared check, up to that check's first quote or backslash, starts nothing beyond the hook's own shell.
- [ ] AC-10: A wrong `inputs` block is refused with the name of the field.
- [ ] AC-11: From the last task of a feature through ship's completion stage, a session that follows implement and ship runs a rung with `inputs` once when only files under `except` change in between, and its report names the reused rung with the commit and date of that run.
- [ ] AC-12: The loop settings reference, the authority reference and its concept page, the configuration guide, the installation page and the compatibility page state the new rules, the terms in Words with the same meaning, the limits, what the hook does and cannot see, whether it was tried in Codex, and the order of the update. The guide says to leave `inputs` out for a check that is faster than reading the files, and how generated files and build tags become inputs.
- [ ] AC-13: One call reads the files and runs each declared command once, and again only after a check has run. It waits for no other session, and its report gives the time spent on reading and names a rung that ran faster than that.

## Test Plan

Each check counts its own starts in a file outside the repository, so a test sees whether it ran and not only what was reported.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/saved-pass.test.ts`, through the command line in a real Git repository: pass with uncommitted work at the task stage, commit, then the completion stage, a second worktree on another branch and `--merge` on a merge commit. The counter stays at 1 and each result names the first run. |
| AC-02 | The same file: a table with one case for each part of the hash, among them a tool that prints its version on standard error only. Each case starts from a saved pass, changes only that part and expects the counter to rise. System, release and processor type are passed in. Leaving any one part out of the hash makes its case fail. |
| AC-03 | The same file: a submodule with `ignore = all`, a nested repository, a link to an ignored file, to a file under `except` and out of the worktree, a pattern without a match, a `list` that fails, prints nothing or prints a folder, an unreadable file, a name that is not UTF-8 (on Linux, since macOS refuses such a name), and a declared command that fails or exceeds a limit of 0.2 seconds passed in by the test. Two calls give two starts, no saved pass and the reason. A link to an input file is reused. |
| AC-04 | The same file: one case for each ending, each asserting that the directory holds no saved pass at all, whatever the hash. For a changed input the test then checks both the old and the new content. For a file left behind or a moved `HEAD` it uses a file under `except`, at the task stage, the completion stage and with `--only`, and cleans up before the next call, which has to start the check. For a retry: fail, pass, and a third call that starts again. |
| AC-05 | The existing `rungs.test.ts` and `cli.test.ts` cases pass with their expectations unchanged. New cases: two calls without `inputs` start twice and create no file in the directory; a saved pass cut in half leads to a run; with a directory that cannot be written the rung passes and the report says that the pass was not saved. |
| AC-06 | `tests/vh-adlc/loop/merge.test.ts`: eligible with a saved pass, no start, and a `reason` that names the rung, commit and date; not eligible after a failing run; a pass saved under a different definition on the branch leads to a run; the existing refusals stay. |
| AC-07 | `saved-pass.test.ts` and `merge.test.ts`: with a saved pass, `--again true` starts the check. When that run fails, a normal call starts it again. A saved pass dated 31 days back is not reused. |
| AC-08 | `tests/vh-adlc/loop/cli.test.ts`, with two rungs and separate counters: `--only` starts a rung whose path condition does not hold and one that runs only at completion, and leaves the other alone; a second call reuses; the next stage reuses. It checks the exit codes, `advance: false`, a failing check whose first of 5000 output lines arrives on standard error, and exit 2 for each refused use in the Design. |
| AC-09 | `tests/vh-adlc/loop/command-hook.test.ts` runs the entry from `hooks.json` with the input format both clients document and a `bun` that logs its starts. Must refuse: `go test ./...`, `cd api && go test ./...`, `go test ./... 2>&1 \| tail`, and a declared command with quotes. Must let through: `go test ./api`, `go test ./... -run TestA`, `git commit -m "run go test ./..."`, `VH_ADLC_REVIEW=1 go test ./...`, a rung without `inputs`, and settings that cannot be read. `git status` and `go test ./api` start no `bun`, and with a `PATH` of only `sh` and `cat` the entry ends quietly, as `items/hooks.test.ts` asks of each hook. `tests/vh-adlc/loop/command-hook-live.sh` starts a Claude Code session with the plugin from the branch and keeps its transcript: one refusal, then the given command. |
| AC-10 | `tests/vh-adlc/loop/settings.test.ts`: each refusal named under Settings. |
| AC-11 | `tests/vh-adlc/loop/test-once-live.sh`, in a scratch repository with a local remote, runs a fresh Claude Code session on the last task of an accepted feature and another for ship's completion stage. It keeps both transcripts. The feature document is under `except`, so ship's head is a later commit than the one of the run. Pass: the counter is 1, and ship's report names the rung as reused, with the commit and date in the saved pass and not the pushed commit. |
| AC-12 | The documentation is read against the criterion by the implementation reviewer. `direct-operation-compatibility.test.ts` still finds the exact `rungs` commands in both skills. |
| AC-13 | `saved-pass.test.ts`, with four rungs on the same inputs and a declared command that counts its starts: four reused rungs give 1, four rungs that run give 5. With a check that ends at once the report names it. While one call is held inside a check, a second call in another worktree finishes. |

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

**Recommendation:** A. It removes the repeats on each machine and lets no session wait, and both other parts can follow without changing it.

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
| **A. Add one exception, on each of the three pages** | A saved pass counts as evidence when the report names its commit and date. `delivery.md` changes only if Q1 is A | A separate pull request in `vhco-pro/docs`, and each repository moves its pin before it adds `inputs` |
| **B. Leave the convention as it is** | No change outside this repository | Saved passes work only where a repository's own instructions override the convention |

**Why this is yours:** it changes a rule for all your repositories, in another repository.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2027-01-02 | R-1 | spec | `6e4e7eb5efb32dc328a76a1fc35794e258f4d27a` | gemini-4-neon-high | procedural | Eight should-fix findings and one nit. The reply names no model; the dispatching session took the ID from the event log. One home directory path in the list of checks is written as `~` |
| 2027-01-02 | R-2 | spec | `07819effa7efaeef0c769a1746bd6a6dad1168fd` | gemini-4-neon-high | procedural | Four should-fix findings, all about parts the previous revision added. The reply names no model; the dispatching session took the ID from the event log. One home directory path is written as `~` |

### R-1

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Design (The hash), Acceptance Criteria (AC-02), Test Plan (AC-02)
EVIDENCE: `docs/specs/test-once.md:198` puts "the folder the command runs in, relative to the repository's root" in the hash, `AC-02` (`docs/specs/test-once.md:325`) requires the rung to run when "the folder it runs in" differs, and `Test Plan` (`docs/specs/test-once.md:343-344`) tests AC-01 "through the command line in a real Git repository" and AC-02 in the same file by changing each part of the hash one at a time, noting only that "System, release and processor type are passed in." In the codebase, `Rung` (`plugins/vh-adlc/scripts/loop/rungs.ts:13`) has no working-directory field, `runRung` (`plugins/vh-adlc/scripts/loop/rungs.ts:86`) always runs with `cwd: repo`, `cli.ts rungs` (`plugins/vh-adlc/scripts/loop/cli.ts:199-233`) accepts no directory flag, and `loadLoopSettings` (`plugins/vh-adlc/scripts/loop/settings.ts:249-252`, `plugins/vh-adlc/scripts/settings-file.ts:18-31`) loads `.vh-adlc/loop.yaml` relative to `repo`, so calling `cli.ts rungs --repo <subdir>` finds no settings file and runs no rungs.
PROPOSAL: Either specify a test seam or option on `saved-pass.ts` and `runRungs` for passing a subdirectory working folder (and state in Test Plan AC-02 that those cases call the module directly), or remove the unreachable folder input from Design, AC-02 and Test Plan until rungs can declare a working directory.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Design (The hash), Test Plan (AC-03)
EVIDENCE: `docs/specs/test-once.md:218` refuses saving when a command in `inputs.commands` "takes more than 60 seconds," and `Test Plan` (`docs/specs/test-once.md:345`) tests "a declared command that fails or takes too long. Two calls give two starts, no saved pass and the reason." `AGENTS.md:33` runs the plugin suite with `bun test tests/vh-adlc --parallel --timeout 60000`, and `conventions/test-strategy.md:96` sets a 30-second per-test budget for medium tests. Without a configurable timeout parameter on `saved-pass.ts` (unlike `rungs.test.ts:296-298`, which overrides `timeout_minutes`), a correct implementation with a 60-second timeout exceeds 120 seconds across two calls and fails CI's 60-second test timeout.
PROPOSAL: Add an injectable command-timeout option to `saved-pass.ts` (defaulting to 60 seconds) in Design and state in Test Plan AC-03 that the test passes a short timeout for the slow-command case.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (Reuse and saving), Acceptance Criteria (AC-04)
EVIDENCE: `docs/specs/test-once.md:230,233-234` saves a pass after a task-stage or `--only` run whenever the post-run input hash matches the pre-run hash, excluding a command that left the worktree changed only "at the completion stage." In `plugins/vh-adlc/scripts/loop/rungs.ts:65-78`, `drift()` checks `HEAD` movement and `uncommittedPaths(repo)` only when `options.committedOnly` is true (`stage === "completion"` and `merge-eligibility`). With the advised `paths: ["**"]` and an `except` list such as `docs/specs/**`, a rung command that creates or modifies a file under `except`, or moves `HEAD` to a commit with identical non-`except` files, during `stage: task` or `rungs --only` produces the same pre-run and post-run hash and saves a pass; a later `rungs --stage completion` or `merge-eligibility` run on a clean worktree then reuses that saved pass without running the command, bypassing the clean-worktree and `HEAD`-preservation invariant (`plugins/vh-adlc/references/loop-settings.md:67-68`, `tests/vh-adlc/loop/rungs.test.ts:179-195`).
PROPOSAL: Record `HEAD` and the worktree status (including paths under `except`) before and after every rung run at every stage, and do not save a pass when the command moved `HEAD` or changed any non-ignored worktree file.

FINDING: F-04
KIND: factual
SEVERITY: should-fix
WHERE: Design (The hash), Acceptance Criteria (AC-02, AC-03)
EVIDENCE: Two gaps in the hash definition skip checks with the advised `paths: ["**"]` and `except` settings when real inputs change. First, `docs/specs/test-once.md:201` hashes only "the target of a symbolic link" (the link string). If a tracked or untracked symlink inside the repository points to a file under `except`, a Git-ignored file, a path outside the worktree (compare `tests/vh-adlc/loop/settings.test.ts:169`), or a directory whose files `git ls-files` does not enumerate, changing the target's bytes leaves the link string and hash unchanged and reuses the stale pass. Second, `docs/specs/test-once.md:200` hashes only "the standard output of each command in `inputs.commands`." Version commands that write to standard error and exit 0 with empty standard output (for example `java -version`, `nginx -v`, or `ssh -V`) produce identical empty stdout across versions and silently skip the check after a tool upgrade.
PROPOSAL: Hash both stdout and stderr separately for every command in `inputs.commands`, and treat any symlink whose resolved target lies outside the hashed regular-file input set (into `except`, an ignored path, outside the worktree, or to a directory) as an unknown input like a submodule, or hash its resolved target.

FINDING: F-05
KIND: judgement
SEVERITY: should-fix
WHERE: Design (The hash, Reuse and saving, Update and rollback)
EVIDENCE: `docs/specs/test-once.md:209` measures hashing this 52 MB repository (3,157 files at HEAD) at 0.4 seconds, and `docs/specs/test-once.md:225-231` runs the full hash and every `inputs.commands` shell command for each rung in `runRungs`, and a second time after each passing rung. Nothing is shared across rungs in one `runRungs` call: with four rungs using the advised `paths: ["**"]`, four reused rungs hash the whole repository four times even though nothing executed between them, and four running rungs hash it eight times (including a post-run hash for rung `i` immediately followed by an identical pre-run hash for rung `i+1`). In a 500 MB to 1 GB repository or on a busy host running parallel sessions, that becomes tens of seconds of disk I/O per call, and even in a small repository it makes fast checks such as `go vet` or `go mod tidy -diff` slower than running them directly, against the settled requirement to never make work slower.
PROPOSAL: Share the file listing, file hashes and `inputs.commands` outputs across rungs within a single `runRungs` call (reusing rung `i`'s post-run snapshot as rung `i+1`'s pre-run snapshot and re-reading only after a rung executes), and tell adopters in Design and the configuration guide not to add `inputs` to checks faster than hashing the repository.

FINDING: F-06
KIND: factual
SEVERITY: should-fix
WHERE: Scope, Design (What replaces each rule, Running one rung), Acceptance Criteria (AC-06, AC-07, AC-11, AC-12), Test Plan (AC-06, AC-07)
EVIDENCE: The changes to the existing repeat rules are incomplete in four concrete places. First, Scope (`docs/specs/test-once.md:125`) puts "`--again true` on both commands" in scope, but Design never mentions `--again true` on `merge-eligibility`, `plugins/vh-adlc/scripts/loop/cli.ts:158-162` and `plugins/vh-adlc/scripts/loop/merge.ts:85-113` take no `again` option, and neither AC-06, AC-07 nor their Test Plan rows test `merge-eligibility --again true`. Second, Design (`docs/specs/test-once.md:262`) requires only ship and implement to name reused rungs in their reports; it omits the contract-verified merge report (`plugins/vh-adlc/references/authority.md:96-97`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:130-134`) and leaves `merge.ts:112` reporting "every named check passed at this head" with no reuse wording. Third, `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:53,122-123` ("passed at its commit"; "verification you observed in this run") and `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:57-63,113` ("results from any other commit block"; "Never report a result you did not see") govern task and criterion evidence lines as well as reports, yet Design does not specify how `## Loop routes` reconciles those lines (noting `tests/vh-adlc/direct-operation-compatibility.test.ts:22-53` locks all sections outside `## Loop routes`). Fourth, `plugins/vh-adlc/references/loop-settings.md:121,140-141` still says `merge-eligibility` "runs every rung the class names," which needs updating alongside `authority.md:93-95`.
PROPOSAL: Specify `--again true` on `merge-eligibility` in Design, AC-06 or AC-07 and `merge.test.ts`; require contract-verified merge reports to name reused rungs with their commit and date; and state the exact `## Loop routes` updates for task/criterion evidence lines in `vh-adlc-implement/SKILL.md`, post-merge/retry reuse in `vh-adlc-ship/SKILL.md`, and `merge-eligibility` in `loop-settings.md`.

FINDING: F-07
KIND: judgement
SEVERITY: should-fix
WHERE: Scope, Design (The hook), Acceptance Criteria (AC-09), Test Plan (AC-09)
EVIDENCE: The `PreToolUse` hook adds ongoing cost and failure modes for a narrow benefit that `cli.ts rungs` and `cli.ts merge-eligibility` already enforce inside the loop. First, unlike `plugins/vh-adlc/hooks/after-command.sh:5` (which exits in `sh` unless the input contains `push` or `merge`), `docs/specs/test-once.md:284-286` runs `command-hook.ts` on every `Bash` tool call whenever `.vh-adlc/loop.yaml` contains `inputs`, adding Bun startup and YAML/settings parsing overhead to routine commands like `git status`, `git diff`, and `rg` in every adopted repository; and `tests/vh-adlc/items/hooks.test.ts:156-162` invokes every entry in `hooks.json` with a `PATH` containing only `sh` and `cat` and requires `[0, "", ""]`. Second, refusing piped commands such as `go test ./... 2>&1 | tail` (`docs/specs/test-once.md:288,351`) blocks inspecting the first error of a failing suite (`conventions/testing.md:19`) because `cli.ts:216` truncates `output_tail` to the last 2000 characters. Third, the reviewer bypass (`docs/specs/test-once.md:292-293`) covers only Claude Code's `vh-adlc-reviewer` agent and `VH_ADLC_REVIEW=1` from `cli.ts review`, missing a `host`-route reviewer in Codex (including `fallback_to_host_without_boundary: true` in `settings.ts:348-350`) and a generic independent subagent (`plugins/vh-adlc/references/review-protocol.md:57-60`); meanwhile neither AC-09 nor Test Plan AC-09 tests `VH_ADLC_REVIEW=1`, and Test Plan AC-09's live Claude Code session names no committed script or transcript (`plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md:123-126`).
PROPOSAL: Drop the `PreToolUse` hook (`command-hook.ts`, the fourth `hooks.json` entry, and `VH_ADLC_REVIEW=1` in `review-route.ts`) from this first version and keep `rungs --only` as an explicit helper. If the hook stays, pre-filter by command tokens in `sh` before starting Bun, stop blocking piped debugging commands or return untruncated output on failure, cover `VH_ADLC_REVIEW=1` and host/generic reviewers, and back AC-09's live check with a committed script that saves its transcript.

FINDING: F-08
KIND: factual
SEVERITY: should-fix
WHERE: Design (Running one rung), Acceptance Criteria (AC-04, AC-05, AC-08, AC-11), Test Plan (AC-04, AC-05, AC-08, AC-11)
EVIDENCE: Four Test Plan rows can pass on wrong builds. (1) AC-04 (`docs/specs/test-once.md:346`) tests each ending by asserting "The next call starts the check again." For "input that changed during the run" (from `v1`/hash `H1` to `v2`/hash `H2`), a wrong build that skips the post-run hash check and saves under `H1` still misses on the next call at `H2`, while a test that only restores `v1` lets a wrong build that saved under `H2` pass; similarly, for "worktree left changed at the completion stage," a wrong build that saves `H1` before `drift()` rejects still blocks on the next call unless the dirty file is removed before re-checking `H1`. (2) AC-05 (`docs/specs/test-once.md:347`) can pass if a rung without `inputs` still writes pass files that it ignores on read, or if an unwritable pass directory omits the "not saved" notice (`docs/specs/test-once.md:243`). (3) AC-08 (`docs/specs/test-once.md:350`) does not assert that `--only` ignores `when.paths` and `stages`, skips other rungs, reuses an existing saved pass, or refuses `--base`/`--merge`/`--stage` (`docs/specs/test-once.md:277`), and Design leaves `rungs --only <rung>` without `--run true` undefined. (4) AC-11 (`docs/specs/test-once.md:353`) passes when "ship's report names the commit of the run," which `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md:220` already prints as the pushed commit if the task ran `rungs` after committing, even when ship never reports the reused rung or its date.
PROPOSAL: Tighten those four Test Plan rows: in AC-04 check both `H1` and `H2` (or an empty pass directory) and clean the worktree before re-checking the completion-stage case; in AC-05 assert no pass file is written without `inputs` and assert the unwritable-directory notice; in AC-08 define `--only` without `--run true` and test path/stage override, single-rung isolation, reuse, and rejected flags; in AC-11 assert ship's report names the reused rung, the reused pass's commit and its date, with the task run occurring before the final commit so the reused commit differs from the pushed commit.

FINDING: F-09
KIND: factual
SEVERITY: nit
WHERE: Open Questions (Q3)
EVIDENCE: `docs/specs/test-once.md:384-393` titles Q3 "May the shared testing convention accept a saved pass as evidence?" and describes Option A as "Add one exception to the convention," while its own paragraph (`docs/specs/test-once.md:388-389`) cites three separate pages in `vhco-pro/docs`: `conventions/testing.md`, `conventions/test-strategy.md`, and `conventions/delivery.md` ("merges mechanical work when 'every check passes on the exact head'").
PROPOSAL: State in Q3 Option A that the pull request in `vhco-pro/docs` updates all three cited convention pages (`testing.md`, `test-strategy.md`, and `delivery.md` if Q1 is A).

CHECKS RUN
- `git rev-parse HEAD && git status --short`: exited 0; HEAD `6e4e7eb5efb32dc328a76a1fc35794e258f4d27a`, clean working tree.
- `bun test tests/vh-adlc/loop/settings.test.ts`: exited 0; 29 pass, 0 fail, 53 expect() calls in 831 ms.
- `git ls-files --cached --others --exclude-standard | wc -l && git ls-files -s | grep '^160000' || true`: exited 0; 3,157 files, 0 submodules.
- Read-only `ls` and `rg` searches across `plugins/`, `docs/`, and `tests/`, and direct reads of `docs/specs/test-once.md`, `plugins/vh-adlc/scripts/loop/{rungs,merge,settings,cli,review-route,git-paths,delivery}.ts`, `plugins/vh-adlc/scripts/settings-file.ts`, `plugins/vh-adlc/scripts/items/hook.ts`, `plugins/vh-adlc/hooks/{hooks.json,after-command.sh}`, `plugins/vh-adlc/references/{review-protocol,authority,loop-settings}.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-{implement,ship,review}/SKILL.md`, `docs/{concepts/authority,get-started/installation,user-guides/configuring-a-repository,reference/compatibility}.md`, `tests/vh-adlc/{check,direct-operation-compatibility}.test.ts`, `tests/vh-adlc/loop/{settings,rungs,merge,cli,glossary}.test.ts`, `tests/vh-adlc/items/hooks.test.ts`, and the cached conventions at `~/Library/Caches/vh-adlc/docs/bccc0899925ba4e1a1d1ea801b500160d6a982e1/`.
- Could not check: other test files (`rungs.test.ts`, `merge.test.ts`, `cli.test.ts`, `items/hooks.test.ts`, `direct-operation-compatibility.test.ts`, `check.test.ts`) were excluded by the dispatch's check restriction; external pages under Sources (`pkg.go.dev`, `turborepo.dev`, `nx.dev`, `bazel.build`, `taskfile.dev`, `code.claude.com`, `learn.chatgpt.com`) and GitHub issues `#461` and `#527` could not be fetched without network access; the cited 0.4-second hashing benchmark and Go 1.27.5 trial were not re-executed.

### R-2

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (Settings, The hash, One saved pass per rung), Acceptance Criteria (AC-02, AC-03, AC-13), Test Plan (AC-03)
EVIDENCE: This revision adds `inputs.list` (`docs/specs/test-once.md:63-64,190,197-200,217-218,239,307`), which no R-1 finding requested. First, Design (`docs/specs/test-once.md:198`) recommends `go list` as the example, but `go list` omits `testdata/` fixtures, golden files, `go.mod`/`go.sum`, and files opened by child processes or other packages: the exact failure mode Background (`docs/specs/test-once.md:78,110-113`) measured in 4 of 21 repeat failures and the Go 1.27.5 `cat` trial. Combined with `when: always` (where the `when.paths` fallback at `docs/specs/test-once.md:218` does not apply), editing any unlisted file leaves the hash unchanged and silently skips the check with no sign of it. Second, Design (`docs/specs/test-once.md:239`) treats `list` as unknown when it "takes too long" or "prints anything but files in the worktree", yet unlike `inputs.commands` (`docs/specs/test-once.md:241`, 60 seconds with an injectable option), Design never defines the timeout for `list`; and although AC-03 (`docs/specs/test-once.md:373`) covers every case Design lists, Test Plan AC-03 (`docs/specs/test-once.md:393`) only tests a `list` that fails, prints nothing, or prints a folder, omitting slow `list`, missing files, paths outside the worktree, and symlinks to unhashed targets. Third, Design (`docs/specs/test-once.md:225`) and AC-13 (`docs/specs/test-once.md:383`) require running "each declared command" once per call without saying whether `inputs.list` is cached per call too.
PROPOSAL: Remove `inputs.list` from this version and keep `inputs.paths` (which already supports per-module globs at `docs/specs/test-once.md:307`) with `except` and `inputs.commands`. If `inputs.list` stays, give it the same explicit 60-second injectable timeout and per-call caching rules as `inputs.commands`, warn that `go list` omits fixtures and subprocess-read files, and add the missing timeout, missing-file, out-of-worktree, and symlink cases to Test Plan AC-03.

FINDING: F-02
KIND: factual
SEVERITY: should-fix
WHERE: Context (Owner summary), Design (The hook), Acceptance Criteria (AC-09), Test Plan (AC-09)
EVIDENCE: To address R-1 F-07, this revision replaces the hook entry with a plain `sh` filter that reads `.vh-adlc/loop.yaml` line by line without starting another program and searches for each declared `command` up to its first quote or backslash (`docs/specs/test-once.md:325-326`), claiming at line 345 that it misses only lines after the first of a multiline command. In valid block YAML (`plugins/vh-adlc/references/loop-settings.md:3`), a literal or folded scalar (`command: |` or `command: >`) puts `|` or `>` on the `command:` line rather than the command text: matching it starts Bun on every piped or redirected shell command (such as `git log | head` or `echo x > f`), while skipping it misses the declared check completely. Inline YAML comments (`command: go test ./... # unit`) append `# unit` to the needle and miss `go test ./...`. A command starting with a quote or backslash yields an empty prefix before the first quote, either matching every command (including `git status`) or missing the check. A command with a short prefix before its first quote (such as `command: "echo 'passed 5 failed 0 skipped 0'"` in `tests/vh-adlc/loop/rungs.test.ts:26`, or `sh -c '...'`) or a rung without `inputs` (such as `command: "true"` in `tests/vh-adlc/loop/rungs.test.ts:30,33`, since Step 1 does not check for `inputs`) matches ordinary commands (`echo ...`, `sh -c ...`, or any command containing `true`, like `--run true`) and starts Bun and `vh-adlc settings read`; matching against raw stdin JSON also matches `tool_input.description`. Design also never states how the `sh` filter finds `.vh-adlc/loop.yaml` from a subdirectory or from the stdin JSON `cwd` (`tests/vh-adlc/items/hooks.test.ts:26-27` sets `cwd` only in stdin JSON), and Test Plan AC-09 (`docs/specs/test-once.md:399`) logs only `bun` starts even though AC-09 (`docs/specs/test-once.md:379`) forbids starting any external program (such as `cat` in `plugins/vh-adlc/hooks/after-command.sh:4`, `grep`, or `sed`).
PROPOSAL: Specify how the `sh` script locates `.vh-adlc/loop.yaml` from `cwd`, reads stdin with shell built-ins only, strips outer YAML quotes and comments, ignores rungs without `inputs` and block-scalar indicators (`|`, `>`), and avoids matching empty or generic prefixes before a quote or backslash. Update Design's "cannot see" list and Test Plan AC-09 to cover block-scalar commands, rungs without `inputs`, subdirectory `cwd`, and zero external process starts on non-matching commands.

FINDING: F-03
KIND: factual
SEVERITY: should-fix
WHERE: Design (The hook), Acceptance Criteria (AC-09), Test Plan (AC-09)
EVIDENCE: To address R-1 F-07, this revision removes Claude Code `agent_type` handling and `review-route.ts` environment injection and instead lets any command starting with a variable assignment through, instructing reviewers in `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md` to prefix declared checks with `VH_ADLC_REVIEW=1` (`docs/specs/test-once.md:337-339`). First, that directly contradicts `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:40-41` ("The command comes first, then its arguments and flags"), which keeps host prefix-based permission allow-rules (`Bash(<cmd> *)` and Codex `prefix_rule`) matching the leading executable. Second, letting any command that starts with a variable assignment pass through (`docs/specs/test-once.md:337`) defeats the hook for any rung whose own declared `command` starts with an environment variable (such as `CGO_ENABLED=0 go test ./...` or `NODE_ENV=test bun test`), while documenting `VH_ADLC_REVIEW=1` as a command prefix in `vh-adlc-reviewer.agent.md` gives non-reviewer agents a ready-made bypass. Third, Design (`docs/specs/test-once.md:337`) and AC-09 (`docs/specs/test-once.md:379`) leave compound commands (`cd api && VH_ADLC_REVIEW=1 go test ./...`) ambiguous, and Design line 339 tells a refused reviewer to run `rungs --only <rung> --run true --again true`, which writes or removes files under `<common-git-dir>/vh-adlc/passes/` in a host-route review against `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md:24-25` ("Read only. Never edit, write...").
PROPOSAL: Match the full parsed simple command (including any declared leading variable assignments) against the rung's `command` so only extra leading assignments pass through, and keep `VH_ADLC_REVIEW=1` out of the reviewer's typed command by setting it in `review-route.ts` for command routes and honouring Claude Code's `agent_type` for `vh-adlc-reviewer`. For a generic host reviewer where neither applies, document the fallback (and add a read-only `--no-save` option if reviewers use `rungs --only --again true`).

FINDING: F-04
KIND: judgement
SEVERITY: should-fix
WHERE: Scope, Design (Words, The hash, Reuse and saving), Acceptance Criteria (AC-04), Test Plan (AC-04)
EVIDENCE: This revision adds 30-day failure notes (`docs/specs/test-once.md:152,168,209,253-256,263,269,374,394`), which R-1 did not request. Because `runRung` (`plugins/vh-adlc/scripts/loop/rungs.ts:98`) records every non-zero exit other than 126/127 as `failed` and Step 4 (`docs/specs/test-once.md:255`) neither checks whether the worktree changed during the run (unlike Step 3 at line 253) nor provides any command or flag to clear a failure note (even a passing `--again true` run cannot replace it), a single machine or environment failure (such as a port clash from a parallel worktree, a stopped service, or a load-induced test timeout; see `conventions/testing.md:122-124`) or a failure caused by concurrent edits during the run forces that check to repeat at every stage and in every worktree for 30 days until an input changes. Meanwhile, Scope (`docs/specs/test-once.md:152`) still accepts that a flaky check passing on its first run keeps its pass, so failure notes add state, a glossary term, and a `result` field without preventing flaky passes while undermining the settled goal of parallel work without repeating passing checks. Test Plan AC-04 (`docs/specs/test-once.md:394`) also checks that the directory holds no saved pass for every ending without accounting for the failure-note file written into `vh-adlc/passes/` at line 255.
PROPOSAL: Remove failure notes from this version and keep the R-1 rule that any non-passing ending removes an existing saved pass for that hash without blocking a later clean pass from being saved. If failure notes stay, do not write one when the worktree or inputs changed during the run and allow a passing `--again true` run to replace it.

CHECKS RUN
- `git rev-parse HEAD && git status --short && git diff 6e4e7eb5efb32dc328a76a1fc35794e258f4d27a 07819effa7efaeef0c769a1746bd6a6dad1168fd -- docs/specs/test-once.md`: exited 0; HEAD `07819effa7efaeef0c769a1746bd6a6dad1168fd`, clean working tree, full spec diff inspected (ignoring Review Log).
- `TMPDIR=/tmp git rev-parse HEAD && TMPDIR=/tmp git status --short && TMPDIR=/tmp git diff --stat 6e4e7eb5efb32dc328a76a1fc35794e258f4d27a 07819effa7efaeef0c769a1746bd6a6dad1168fd && TMPDIR=/tmp git diff 6e4e7eb5efb32dc328a76a1fc35794e258f4d27a 07819effa7efaeef0c769a1746bd6a6dad1168fd -- docs/specs/test-once.md`: exited 0; 93 files changed between R-1 and HEAD.
- `bun test tests/vh-adlc/loop/settings.test.ts`: exited 0; 29 pass, 0 fail, 53 expect() calls in 717.00ms.
- `ls tests/vh-adlc/loop/ && ls plugins/vh-adlc/hooks/ && ls plugins/vh-adlc/scripts/loop/` and `ls -la .vh-adlc/`: exited 0; verified loop scripts, hook files, test files, and `.vh-adlc/loop.yaml`.
- `rg -n "The command comes first|prefix_rule|Bash\(" plugins/ docs/ tests/ && git ls-files --cached --others --exclude-standard | wc -l`: exited 0; 3172 files in the repository (matching `docs/specs/test-once.md:227`) and verified Claude Code and Codex prefix allow-rule usage.
- Direct reads of `docs/specs/test-once.md`, `.vh-adlc/loop.yaml`, `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/references/{review-protocol,loop-settings,authority}.md`, `plugins/vh-adlc/agents/vh-adlc-reviewer.agent.md`, `plugins/vh-adlc/skills/vh-adlc-{implement,ship}/SKILL.md`, `plugins/vh-adlc/hooks/{hooks.json,after-command.sh}`, `plugins/vh-adlc/scripts/{settings-file.ts,items/hook.ts}`, `plugins/vh-adlc/scripts/loop/{rungs,merge,cli,settings,git-paths,review-route}.ts`, `docs/{concepts/authority,reference/compatibility}.md`, `tests/vh-adlc/{direct-operation-compatibility,check}.test.ts`, `tests/vh-adlc/items/hooks.test.ts`, `tests/vh-adlc/loop/{settings,rungs,cli,merge,glossary}.test.ts`, and cached conventions at `~/Library/Caches/vh-adlc/docs/bccc0899925ba4e1a1d1ea801b500160d6a982e1/` (`conventions/{feature-documents,testing,test-strategy,delivery}.md`, `guides/humanize-prose.md`).
- Could not check: other test files (`rungs.test.ts`, `cli.test.ts`, `merge.test.ts`, `glossary.test.ts`, `items/hooks.test.ts`, `direct-operation-compatibility.test.ts`, `check.test.ts`) were not run because the dispatch permitted only `bun test tests/vh-adlc/loop/settings.test.ts`; the cited Mac hashing timings (0.8s / 0.2s, 0.04s / 0.17s) and `sh` hook median timings (4.9 to 5.5 ms) were not re-measured; external pages under Sources and GitHub issues #461 and #527 could not be fetched without network access.

## Sources

- [go command, test caching](https://pkg.go.dev/cmd/go): which runs Go reuses, and that files opened in the module and environment variables count.
- [Turborepo, caching](https://turborepo.dev/docs/crafting-your-repository/caching): inputs, remote cache and the cache shared by Git worktrees.
- [Nx, inputs](https://nx.dev/docs/reference/inputs): file sets, environment variables and runtime commands as inputs.
- [Bazel, command-line reference](https://bazel.build/reference/command-line-reference): when `cache_test_results` runs a test again.
- [Task, up-to-date checks](https://taskfile.dev/docs/guide/up-to-date): checksums of `sources` and the `.task/` folder.
- [Claude Code, hooks](https://code.claude.com/docs/en/hooks.md): refusing a command in `PreToolUse`, `agent_type`, and that hooks also run in subagents.
- [Codex, hooks](https://learn.chatgpt.com/docs/hooks.md): refusing a command in `PreToolUse`, trust after each change, and that hooks are no complete boundary.
