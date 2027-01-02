---
status: in-progress
status_description: "Accepted by the owner on 2027-01-02; being built on feat/test-once."
issue: https://github.com/michielvha/vh-adlc/issues/527
branch: feat/test-once
goal: "On one clone and its worktrees, a declared check that passed on the same inputs is answered from that pass and not run again."
covers:
  - plugins/vh-adlc/scripts/loop/saved-pass.ts
  - plugins/vh-adlc/scripts/loop/rungs.ts
  - plugins/vh-adlc/scripts/loop/settings.ts
  - plugins/vh-adlc/scripts/loop/cli.ts
  - plugins/vh-adlc/scripts/loop/merge.ts
  - plugins/vh-adlc/references/loop-settings.md
  - plugins/vh-adlc/references/authority.md
  - plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md
  - plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md
  - plugins/vh-adlc/plugin.json
  - plugins/vh-adlc/.claude-plugin/plugin.json
  - plugins/vh-adlc/.antigravity-plugin/plugin.json
  - docs/concepts/authority.md
  - docs/user-guides/configuring-a-repository.md
  - docs/reference/compatibility.md
  - tests/vh-adlc/loop/
  - tests/vh-adlc/direct-operation-compatibility.test.ts
---

# Plan: Test once

A verification rung can declare what it depends on. When it has already passed on exactly that, the `rungs`
command reports the earlier pass and does not run it again.

## Context

### Owner summary

Implement runs a feature's checks at every task. Ship runs them again at completion, before a retried push
and after the merge. A merge without your approval runs them once more, even when nothing
changed in between. In one project, 3803 runs in three days repeated a check that had already passed.

After this change, a check in `.vh-adlc/loop.yaml` can have an `inputs` block: the files it depends on, the
files that cannot matter, and commands that print its tool versions. vh-adlc hashes those together with the
check's own command and the platform. If the check passed before with the same hash, the `rungs` command says so
and names the commit and date of that run. Otherwise it runs the check. A check without `inputs` runs every time,
as today.

Only a complete pass is saved. It counts in every worktree of the clone, on any branch, for 30 days. `--again true` forces a
run, and `--only <check>` runs a single check.

This version cannot stop an agent that types the bare test command. It removes the repeats at tasks, pushes, completion and merges, which
all go through `rungs`. A hook that refuses the bare command is a possible next step, once the first numbers show how often
that happens.

You asked that this lets you do more at the same time and never makes work slower. No session waits for another one. Reading the files took 0.2 to
0.8 seconds for this repository, once per call. The command names a check that takes less than that, and the guide says to leave `inputs` out there.

The main risk is an input nobody declared: the check is then skipped when it should have run. The advice is
therefore to start with all files and list only what cannot matter. With all files as inputs, one changed file runs the whole check again. Splitting a
check by module, or the cache of its own tool, narrows that.

You made four choices, listed under [Choices of the owner](#choices-of-the-owner): merges without your approval, one clone first, the shared testing convention, and a first step without the hook.

Update the plugin on every machine before you add `inputs`, because older versions stop on the new field.
Nothing is built. Two reviews are applied, but no reviewer has read the last cuts. Acceptance allows building this on a
feature branch. Merging and releasing stay separate.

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
- The procedures, references and guides that state today's rules.

Out of scope:

- A hook that refuses the bare test command: every task, push, completion and merge already goes through `rungs`. Recognising a typed command reliably took
  more machinery than the rest of this feature. It is its own next step, decided when the first numbers show how often agents type the bare command.
- An input list that a command prints, such as `go list`: a list that leaves out a fixture skips the check without any sign of it.
- Sharing passes between machines: it needs a store, network access at every run and a rule for whose pass to trust.
- Letting heavy runs wait for each other: it needs a lock with its own rules for waiting and crashes, and belongs in its own issue.
- A saved pass per package: the tools above already do this for their languages.
- Detecting inputs automatically: it needs tracing of each program a check starts, different on every system.
- Reusing the result of a written procedure: no command produced it, and its inputs are what a person or agent looked at.
- Reusing results in hosted CI: CI starts from a fresh clone and has no saved passes.
- A reviewer that relies on saved passes: the convention asks the reviewer to observe its own run.
- Keeping file hashes between calls: reading sizes and times alone took 0.04 seconds against 0.17 for hashing everything, too little to keep a second store correct.
- Fixing #461 for rung selection and the skip marker: it changes delivery decisions, so it stays its own issue.

Limits that stay:

- An input nobody declared is not seen. Examples are a database's content, a network service, the clock, an
  environment variable, Git history, an installed package that differs from the lockfile, and a file that Git ignores. Declare
  it under `commands` or leave `inputs` out.
- A check that passes only sometimes keeps its pass once it has one, until its inputs change or 30 days pass. The same holds for a test tool that
  retries failed tests by itself.
- An agent that types the bare test command runs it, and that run saves nothing.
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
environment variables, build tags set outside the command, and ignored files such as generated code, so none of those needs a field. Nx has the same kind of
input. Only a hash of the output is kept.

`paths: ["**"]` with a short `except` is the safe start. Its price is that one edit runs the whole check again.

The parser refuses `inputs` on a written procedure, an empty or missing `paths` or `commands`, and unknown keys, with
the existing `invalid loop settings: verification_rungs[<i>].inputs...` form. A rung without `inputs` never reads or
writes a saved pass.

### The hash

`saved-pass.ts` holds the whole definition of the inputs and the form of a saved pass. It has three operations: compute the
hash, find a pass, and save or remove one. The hash covers:

- a version number of this format;
- the rung's `command`, `skipped_pattern`, time limit and `inputs` block;
- the operating system, its release and the processor type;
- what each command in `inputs.commands` prints, with standard output and standard error apart, since `java -version` uses the second;
- for each input file, its path, its permission bits and its bytes, or the target of a symbolic link.

The input files are the tracked files and the untracked files Git does not ignore, when they match `paths` and not
`except`. A file that matches the rung's own `when.paths` is always an input, even under `except`. Otherwise a
change could select the rung and then be left out of its hash.

The bytes come from the worktree, not from Git, so a test that runs before the commit and one that runs after it
have the same hash. It also makes `assume-unchanged` and Git's diff settings irrelevant. A tracked file that is missing counts
as missing.

**One reading per call.** The files and the output of the declared commands are read once and shared by all rungs of a call. They are read
again only after a command has run. Before each rung, the list of files and the size, times and file number of each are looked at again. A file where these did not change
keeps its hash, unless it changed less than two seconds before it was read. On a Mac with a load of 16, reading and hashing the 3172 files
of this repository (52 MB) took 0.8 seconds the first time and 0.2 the second.

The report gives the time spent on this. When a rung ran in less time than that, the report names it and advises to remove its `inputs`.

No host name, user name or absolute path is added, so a later version can share passes without a new format.

**When the inputs cannot be known**, the rung runs as today, saves nothing and gives the reason:

- an input path is a submodule or another Git repository inside the worktree;
- an input is a symbolic link that leads to anything but an input file, or a folder whose files are all inputs;
- an input lies below a folder that is a symbolic link;
- a pattern in `paths` matches no file, which is usually a typing error;
- a file cannot be read, or its name is not valid UTF-8;
- a command in `inputs.commands` fails or takes more than 60 seconds. `saved-pass.ts` takes this limit as an option, and tests pass a short one.

An adopter whose check does not read a submodule or link puts it under `except`. This is why #461 need not come first:
a hidden submodule change cannot lead to a reused pass. #461 can still keep a rung from being selected, as it can today.

### Reuse and saving

For each rung it would start, `runRungs` does the following:

1. It computes the hash. If a saved pass with that hash is at most 30 days old and `--again true` is absent, the result is `passed`
   for the current head. It carries `reused` with the commit and time of the run, and the reason says the same in words.
2. Otherwise it runs the command as today.
3. After a pass it reads the worktree again. It saves the pass only if the hash is the same, `HEAD` did not move, and no file that Git does not
   ignore changed, `except` included. Files in a submodule or another repository in the worktree count here too, and so does its commit. This holds at every stage and for `--only`.
4. After any ending that saves no pass it removes a saved pass with that hash. A later clean pass may be saved again.

At the completion stage and for a merge, the result speaks for a commit. So between steps 1 and 2, and before a pass is reused, `runRungs` checks that the worktree holds exactly that commit: as today
through `git status`, and for a rung with `inputs` also by comparing each file with the commit itself. A file marked `assume-unchanged` or `skip-worktree`, or left out by a sparse checkout, can differ while
`git status` is silent. The rung then neither runs nor counts, and the reason names the file. Line endings and filters that Git applies are no difference, and submodules keep today's rule.

These results never become a saved pass: a failure, a timeout, a killed run, exit 126 or 127, a run with skipped mandatory
subchecks, a rung the owner allowed for one run, and a run that changed the worktree.
A command always runs in full under its rung, so a run with a test filter never counts.

The 30 days limit how long an undeclared input can go unnoticed. Saving a pass also deletes older ones.

There is no lock. Sessions never wait for each other, and the work on saved passes starts nothing in the background.

Saved passes are files in `vh-adlc/passes/` in the Git directory that all worktrees of a clone share
(`git rev-parse --git-common-dir`). They never appear in `git status` and disappear with the clone. Each holds the hash, the rung's name, the
commit, whether the worktree had uncommitted changes, the time and the duration. It holds no output. A file is written under a
temporary name and then renamed, so a reader never sees half of one. One that is unreadable, or has a missing or wrong field, counts as absent. If
the directory cannot be written, for instance in a sandbox, the result of the run stands and the report says it was not saved.

### What replaces each rule

Each stage in the Background table runs the same command as today, and that command reuses a rung that has a saved pass for the
inputs at hand:

- At completion, the last task's pass counts when only files under `except` changed since. A retried push and a later commit work the same way.
- After the merge, the feature's pass counts in a checkout of the merge commit when the default branch did not move in files that matter.
- In a contract-verified merge, each rung the class names passes at the exact head through a run or a saved pass for that head's inputs ([Choices of the owner](#choices-of-the-owner)).
- A result at another commit counts only through a saved pass with the same hash.
- A written procedure is performed again at each stage, as today.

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

One saved pass per rung works for any language, and hashing all files covers tests that read other packages. Its cost is that one changed
input runs the whole rung. A saved pass per package would also skip the unchanged packages. It needs a dependency graph and a list of files read for each
language, which the tools above already maintain, and each test that reads other packages would have to be found and declared.

A project that wants more splits a rung by module, each with its own `when.paths` and `inputs.paths`, or uses the cache of its tool in
`command`. A rung that must not use that cache says so itself, for example with `-count=1`.

### Running one rung

`rungs --only <rung> --run true` runs or reuses that rung alone, whatever its path condition and stage. It exits 0 when the rung passed
and 3 otherwise. Its `advance` is always false, so it never lets a task, push or merge go ahead. Its saved pass counts later.

When the rung does not pass, it prints the check's whole output on standard error before its JSON answer, so the first error is there to
read. The JSON itself keeps only the last 2000 characters, as today (`plugins/vh-adlc/scripts/loop/cli.ts:218`).

An unknown name, a written procedure, a missing `--run true`, and `--base`, `--merge`, `--stage`, `--record` or `--allow` beside `--only` exit 2.

### Several machines

Each machine has its own saved passes. Sharing them would take a store every machine can reach, permission to write there, a network read before each
check, and a decision about whose pass to trust, since a false pass would make a check disappear elsewhere. Turborepo offers this today through its
remote cache, inside the rung's command.

### Update and rollback

1. Update the plugin on every machine, and in every session, that works on the repository.
2. Move the conventions pin in `AGENTS.md` to a revision that accepts a saved pass as evidence.
3. Add `inputs` to a rung in `.vh-adlc/loop.yaml` on the default branch. Start with `paths: ["**"]` and add to `except` only what the check never reads.

An older plugin stops every loop command in that repository until it is updated. To go back, remove `inputs` first and then
install the older plugin. Saved passes left in the clone do no harm. Nothing changes for a repository that does not add
`inputs`, so this is no breaking change. The compatibility page gets the order above.

### Choices of the owner

Made on 2027-01-02, each as recommended:

- **A saved pass is enough for a merge without the owner's approval**, by the same rule as everywhere. A check against a live service runs at each
  merge anyway. The cost: an undeclared input can let a change merge without a new run and without the owner looking.
- **One clone first.** Sharing between machines and waiting for heavy runs each get a follow-up issue. #527 stays open until those exist.
- **The shared testing convention gets one exception.** The pinned `conventions/testing.md` says "Run evidence uncached" and "Evidence belongs to one exact commit",
  `conventions/test-strategy.md` asks for one full, uncached run on the final change, and `conventions/delivery.md` merges mechanical work when "every check passes on
  the exact head". A separate pull request in `vhco-pro/docs` changes all three pages: a saved pass counts as evidence when the report names its commit and date. Each
  repository moves its pin before it adds `inputs`.
- **A first step without the hook.** Every stage of the loop goes through `rungs`. An agent can still type the bare test command, and only the instructions ask
  it not to. A hook can be added later without changing this.

## Acceptance Criteria

- [ ] AC-01: A rung with `inputs` that passed is not started again for the same inputs: not at either stage, at a later commit, on another branch, in another worktree of the clone, or after the merge. Its result is `passed` and names the commit and time of the run it relies on.
- [ ] AC-02: A rung runs when anything in its inputs differs from its saved pass: the bytes, permission bits, link target, presence or name of an input file, committed or not and also when marked `assume-unchanged`; its command, skipped pattern, time limit or `inputs`; what a declared command prints on either output; the system, its release or the processor type. A file that matches `when.paths` counts even under `except`.
- [ ] AC-03: When the inputs cannot be known, for each case the Design lists, the rung runs, no pass is saved and the result gives the reason.
- [ ] AC-04: Only a complete pass is saved, at every stage. A failure, timeout, killed run, command that could not run, skipped mandatory subcheck, allowed rung, input that changed during the run, moved `HEAD`, or changed file that Git does not ignore leaves no saved pass for those inputs, and a later clean pass may be saved.
- [ ] AC-05: A rung without `inputs` runs at every call and saves nothing. A saved pass that is damaged or cannot be written never changes the result of a run, and the report says when a pass could not be saved.
- [ ] AC-06: `merge-eligibility` accepts a saved pass for the inputs of the exact head under the default branch's definition of the rung, names each reused rung in its `reason`, and still refuses every change it refuses today. A file that differs from the head counts also when `git status` does not show it.
- [ ] AC-07: On `rungs` and `merge-eligibility`, `--again true` runs a rung that has a saved pass, a failure then removes that pass, and a pass older than 30 days is not reused.
- [ ] AC-08: `rungs --only <rung> --run true` runs or reuses that rung alone, its pass is reused by later stages, a failure prints the check's whole output, and it never reports that a stage may advance.
- [ ] AC-10: A wrong `inputs` block is refused with the name of the field.
- [ ] AC-11: From the last task of a feature through ship's completion stage, a session that follows implement and ship runs a rung with `inputs` once when only files under `except` change in between, and its report names the reused rung with the commit and date of that run.
- [ ] AC-12: The loop settings reference, the authority reference and its concept page, the configuration guide and the compatibility page state the new rules, the terms in Words with the same meaning, the limits, among them the bare test command, and the order of the update. The guide says to leave `inputs` out for a check that is faster than reading the files, and how generated files and build tags become inputs.
- [ ] AC-13: One call reads the files and runs each declared command once, and again only after a check has run. It waits for no other session, and its report gives the time spent on reading and names a rung that ran faster than that.

## Test Plan

Each check counts its own starts in a file outside the repository, so a test sees whether it ran and not only what was reported.

| Criterion | Proof |
| --- | --- |
| AC-01 | `tests/vh-adlc/loop/saved-pass.test.ts`, through the command line in a real Git repository: pass with uncommitted work at the task stage, commit, then the completion stage, a second worktree on another branch and `--merge` on a merge commit. The counter stays at 1 and each result names the first run. |
| AC-02 | The same file: a table with one case for each part of the hash, among them a tool that prints its version on standard error only. Each case starts from a saved pass, changes only that part and expects the counter to rise. System, release and processor type are passed in. Leaving any one part out of the hash makes its case fail. |
| AC-03 | The same file: a submodule with `ignore = all`, a nested repository, a link to an ignored file, to a file under `except` and out of the worktree, a folder above an input that became a link, a pattern without a match, an unreadable file, a name that is not UTF-8 (on Linux, since macOS refuses such a name), and a declared command that fails or exceeds a limit of 0.2 seconds passed in by the test. Two calls give two starts, no saved pass and the reason. A link to an input file is reused. |
| AC-04 | The same file: one case for each ending, each asserting that the directory is empty, whatever the hash. For a changed input the test then checks both the old and the new content. For a file left behind or a moved `HEAD` it uses a file under `except`, at the task stage, the completion stage and with `--only`, and cleans up before the next call, which has to start the check. Changed permission bits, and a changed file or commit in a nested repository and in a submodule with `ignore = all`, leave no saved pass either. A fail followed by a clean pass leaves that pass saved. |
| AC-05 | The existing `rungs.test.ts` and `cli.test.ts` cases pass with their expectations unchanged. New cases: two calls without `inputs` start twice and create no file in the directory; a saved pass cut in half, or with any one field missing or wrong, leads to a run; with a directory that cannot be written the rung passes and the report says that the pass was not saved. |
| AC-06 | `tests/vh-adlc/loop/merge.test.ts`: eligible with a saved pass, no start, and a `reason` that names the rung, commit and date; not eligible after a failing run; a pass saved under a different definition on the branch, or under another time limit, leads to a run; a pass for bytes that `assume-unchanged` hides gives no eligible merge; the existing refusals stay. |
| AC-07 | `saved-pass.test.ts` and `merge.test.ts`: with a saved pass, `--again true` starts the check. When that run fails, a normal call starts it again. A saved pass dated 31 days back is not reused. |
| AC-08 | `tests/vh-adlc/loop/cli.test.ts`, with two rungs and separate counters: `--only` starts a rung whose path condition does not hold and one that runs only at completion, and leaves the other alone; a second call reuses; the next stage reuses. It checks the exit codes, `advance: false`, a failing check whose first of 5000 output lines arrives on standard error, and exit 2 for each refused use in the Design. |
| AC-10 | `tests/vh-adlc/loop/settings.test.ts`: each refusal named under Settings. |
| AC-11 | `tests/vh-adlc/loop/test-once-live.sh`, in a scratch repository with a local remote, runs a fresh Claude Code session on the last task of an accepted feature and another for ship's completion stage. It keeps both transcripts. The feature document is under `except`, so ship's head is a later commit than the one of the run. Pass: the counter is 1, and ship's report names the rung as reused, with the commit and date in the saved pass and not the pushed commit. |
| AC-12 | The documentation is read against the criterion by the implementation reviewer. `direct-operation-compatibility.test.ts` still finds the exact `rungs` commands in both skills. |
| AC-13 | `saved-pass.test.ts`, with four rungs on the same inputs and a declared command that counts its starts: four reused rungs give 1, four rungs that run give 5. With a check that ends at once the report names it. While one call is held inside a check, a second call in another worktree finishes. |

## Tasks

In T1 to T7 the tests are written first and seen failing, and go into the same commit as the change that makes them pass.
Every new test of a run counts the starts of its check, as the Test Plan says.

- [x] T1 `plugins/vh-adlc/scripts/loop/settings.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts`, `tests/vh-adlc/loop/settings.test.ts` - the parser accepts `inputs` and refuses each wrong form with the name of its field; `bun test tests/vh-adlc/loop/settings.test.ts` passes (AC-10)
      Evidence: `bun test tests/vh-adlc/loop/settings.test.ts`: 41 pass, 0 fail; 11 failed before the change.
- [x] T2 `plugins/vh-adlc/scripts/loop/saved-pass.ts`, `tests/vh-adlc/loop/saved-pass.test.ts` - the hash and the reasons for unknown inputs: changing any one part of the hash changes it, the same files before and after a commit give the same hash, and each case that cannot be known gives its reason; `bun test tests/vh-adlc/loop/saved-pass.test.ts` passes (AC-02, AC-03)
      Evidence: `bun test tests/vh-adlc/loop/saved-pass.test.ts` on macOS: 32 pass, 0 fail; the file name that is not UTF-8 is a case for Linux only.
- [x] T3 `plugins/vh-adlc/scripts/loop/saved-pass.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/saved-pass.test.ts`, `tests/vh-adlc/loop/rungs.test.ts`, `tests/vh-adlc/loop/cli.test.ts` - `rungs --run true` saves only a complete pass and reuses it at both stages, in another worktree and after the merge, through the command line; a rung without `inputs` behaves as before and the existing cases keep their expectations; the three test files pass (AC-01, AC-02, AC-03, AC-04, AC-05)
      Evidence: `bun test tests/vh-adlc/loop/saved-pass.test.ts` on macOS: 80 pass, 0 fail; `rungs`, `cli` and `merge` tests: 167 pass, 0 fail, with their expectations unchanged. Leaving out any one part of the hash makes its case fail. `cli.ts` needed no change.
- [x] T4 `plugins/vh-adlc/scripts/loop/saved-pass.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/saved-pass.test.ts` - one call reads the inputs once and again only after a check has run, and the report gives the time and names a rung that ran faster; four reused rungs start a declared command once and four that run start it five times (AC-13)
      Evidence: `bun test tests/vh-adlc/loop/saved-pass.test.ts`: 87 pass, 0 fail; the report test failed before the change. The count of one and five starts and the two worktrees held already with T3. In one commit with T5.
- [x] T5 `plugins/vh-adlc/scripts/loop/saved-pass.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/saved-pass.test.ts` - `rungs --again true` runs a rung that has a saved pass, a failure then removes that pass, and a pass dated 31 days back is not reused and is deleted at the next save (AC-07)
      Evidence: The same run; the two `--again` tests failed before the change, and the 30 days held already with T2.
- [x] T6 `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/cli.test.ts` - `rungs --only <rung> --run true` runs or reuses that rung alone, prints the whole output of a failure on standard error, never advances a stage, and exits 2 for each refused use; `bun test tests/vh-adlc/loop/cli.test.ts` passes (AC-08)
      Evidence: `bun test tests/vh-adlc/loop/cli.test.ts -t "one rung alone"`: 3 fail before the change, 3 pass after it.
- [x] T7 `plugins/vh-adlc/scripts/loop/merge.ts`, `plugins/vh-adlc/scripts/loop/cli.ts`, `tests/vh-adlc/loop/merge.test.ts` - `merge-eligibility` accepts a saved pass under the default branch's definition, names it in `reason` and takes `--again true`; the existing refusals stay; `bun test tests/vh-adlc/loop/merge.test.ts` passes (AC-06, AC-07)
      Evidence: `bun test tests/vh-adlc/loop/merge.test.ts`: two of the four new tests failed before the change and hold the criterion; with it, the merge, cli, rungs and saved-pass tests pass, 261 of 261.
- [x] T8 `plugins/vh-adlc/skills/vh-adlc-implement/SKILL.md`, `plugins/vh-adlc/skills/vh-adlc-ship/SKILL.md`, `plugins/vh-adlc/references/loop-settings.md`, `plugins/vh-adlc/references/authority.md`, `tests/vh-adlc/direct-operation-compatibility.test.ts` - the rules of "What replaces each rule" are in the texts sessions follow, and both skills change only in Loop routes; `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts` passes (AC-11, AC-12)
      Evidence: `bun test tests/vh-adlc/direct-operation-compatibility.test.ts tests/vh-adlc/check.test.ts`: both operation-body tests failed before the texts and pass now. The one failure left is the version check, which T10 settles.
- [x] T9 `docs/concepts/authority.md`, `docs/user-guides/configuring-a-repository.md`, `docs/reference/compatibility.md` - the concept page and its diagram, the guide and the compatibility entry state everything AC-12 lists; `bun test tests/vh-adlc/check.test.ts` passes and the diagram renders (AC-12)
      Evidence: `bun test tests/vh-adlc/check.test.ts --timeout 120000`: 135 pass, 0 fail, with the placeholder version 0.999.0 in the manifests. Mermaid parses the changed flowchart without warnings; it was not looked at as a picture.
- [x] T10 `plugins/vh-adlc/plugin.json`, `plugins/vh-adlc/.claude-plugin/plugin.json`, `plugins/vh-adlc/.antigravity-plugin/plugin.json`, `docs/reference/compatibility.md` - the three manifests and the compatibility entry carry the same new version; `bun test tests/vh-adlc --parallel --timeout 60000` passes in CI (AC-12)
      Evidence: The three manifests and the compatibility entry hold 0.76.0; `bun test tests/vh-adlc/check.test.ts`: 135 pass, 0 fail. CI runs the whole suite on the pull request.
- [x] T11 `tests/vh-adlc/loop/test-once-live.sh` - the live run with two fresh sessions: the counter is 1, and ship's report names the reused rung with the commit and date of its run; the evidence names the kept transcripts (AC-11)
      Evidence: Second live run on macOS at `a8268429`: PASS. The check started once, in the implement session at `108db52` with uncommitted changes; ship stood at `34dae26` and named `suite` as reused, with that commit and the date 2027-01-02 09:40:47 UTC. The first run, at `c0052a88`, failed: both skills saw another installed plugin version, and the implement session stopped. The prompts now say that the owner runs the candidate on purpose. Transcripts, reports and the saved pass of both runs are kept in `~/.local/share/vh-adlc/test-once-live/`, one folder for each commit.
- [x] T12 `plugins/vh-adlc/scripts/loop/saved-pass.ts`, `plugins/vh-adlc/scripts/loop/rungs.ts`, `plugins/vh-adlc/scripts/loop/git-paths.ts`, `tests/vh-adlc/loop/saved-pass.test.ts`, `tests/vh-adlc/loop/merge.test.ts`, `plugins/vh-adlc/references/loop-settings.md`, `docs/user-guides/configuring-a-repository.md` - the findings of implementation review R-3: all permission bits and the time limit in the hash, a new look at the files before each rung, a folder that became a link, other repositories in the worktree, every field of a saved pass, files compared with the commit itself, and the texts; each new case fails first, then the loop test files pass (AC-02, AC-03, AC-04, AC-05, AC-06, AC-12)
      Evidence: 40 new cases failed on the old code. Then `bun test` on the `saved-pass`, `merge`, `cli`, `rungs` and `settings` files of `tests/vh-adlc/loop`, `direct-operation-compatibility.test.ts` and `check.test.ts` with `--timeout 60000` passed 492 of 492 on macOS.

## Open Questions

None.

## Review Log

| Date | Review | Kind | Commit | Model | Isolation | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2027-01-02 | R-1 | spec | `6e4e7eb5efb32dc328a76a1fc35794e258f4d27a` | gemini-4-neon-high | procedural | Eight should-fix findings and one nit. The reply names no model; the dispatching session took the ID from the event log. One home directory path in the list of checks is written as `~` |
| 2027-01-02 | R-2 | spec | `07819effa7efaeef0c769a1746bd6a6dad1168fd` | gemini-4-neon-high | procedural | Four should-fix findings, all about parts the previous revision added. The reply names no model; the dispatching session took the ID from the event log. One home directory path is written as `~` |
| 2027-01-02 | R-2 | spec | `0ff377ae83791d9d256caca29192b7d880e5a94c` | n/a | n/a | accepted by owner |
| 2027-01-02 | R-3 | implementation | `fab354b53b3d9993428e3011a5217c507fcb3fe3` | gpt-6.2-sol | procedural | AC-01, AC-07, AC-08, AC-10 and AC-13 met; AC-11 not verified; AC-02 to AC-06 and AC-12 not met, and one should-fix finding. Ran through Copilot. T12 holds the fixes |
| 2027-01-02 | R-2 | spec | `a2f726551f7f78eefc70fbd7e2545edd253de135` | n/a | n/a | accepted by owner |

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

### R-3

CRITERION: AC-01 A rung with `inputs` that passed is not started again for the same inputs: not at either stage, at a later commit, on another branch, in another worktree of the clone, or after the merge. Its result is `passed` and names the commit and time of the run it relies on.
VERDICT: met
EVIDENCE: The cross-worktree CLI test at `fab354b53b3d` passed on the focused rerun. One start covered task, completion, a later commit on another branch and worktree, and the merge commit. Each reuse named the original commit and time. The first run hit Bun's five-second test timeout.

CRITERION: AC-02 A rung runs when anything in its inputs differs from its saved pass: the bytes, executable bit, link target, presence or name of an input file, committed or not and also when marked `assume-unchanged`; its command, skipped pattern or `inputs`; what a declared command prints on either output; the system, its release or the processor type. A file that matches `when.paths` counts even under `except`.
VERDICT: not met
EVIDENCE: Scratch probes at `fab354b53b3d` changed a file's mode from `0744` to `0740`. The rung reused a pass, while a forced run failed. `saved-pass.ts:214` hashes only owner execute. In a separate probe, a selected file's bytes changed while the second rung computed its fingerprint. It reused the first rung's earlier file reading and skipped the check; a fresh call failed. Declared environment and ignored-file changes did trigger new runs.

CRITERION: AC-03 When the inputs cannot be known, for each case the Design lists, the rung runs, no pass is saved and the result gives the reason.
VERDICT: not met
EVIDENCE: In a scratch repository at `fab354b53b3d`, a declared file's parent became a symlink outside the worktree. With identical bytes at the destination, the CLI reused the pass; a forced run failed. `saved-pass.ts:199-214,237-249` checks the final component, not an unselected ancestor. Separately, when an inputs command and the rung both failed, no pass was saved but the result omitted the input failure reason (`rungs.ts:99-107`).

CRITERION: AC-04 Only a complete pass is saved, at every stage. A failure, timeout, killed run, command that could not run, skipped mandatory subcheck, allowed rung, input that changed during the run, moved `HEAD`, or changed file that Git does not ignore leaves no saved pass for those inputs, and a later clean pass may be saved.
VERDICT: not met
EVIDENCE: At `fab354b53b3d`, a scratch `--only` rung changed a tracked file from `0644` to `0600`, exited zero, and left a saved pass. A separate rung changed a file in a nonignored nested repository outside its declared inputs and also saved. The worktree comparison drops permission bits other than owner execute and represents nested repositories by path alone (`saved-pass.ts:101-111,208-214`).

CRITERION: AC-05 A rung without `inputs` runs at every call and saves nothing. A saved pass that is damaged or cannot be written never changes the result of a run, and the report says when a pass could not be saved.
VERDICT: not met
EVIDENCE: The requested tests at `fab354b53b3d` passed the truncated JSON and unwritable-store cases. But a scratch pass file missing `rung`, `uncommitted`, and `duration_ms` was accepted and skipped the check (`saved-pass.ts:116-121`). A future-dated pass was rejected. The no-input comparison against the base produced identical JSON, four starts in four calls, and no cache directory.

CRITERION: AC-06 `merge-eligibility` accepts a saved pass for the inputs of the exact head under the default branch's definition of the rung, names each reused rung in its `reason`, and still refuses every change it refuses today.
VERDICT: not met
EVIDENCE: The 52 merge tests passed at `fab354b53b3d`. In a separate scratch probe, Git status reported clean with a tracked file marked `assume-unchanged`. The merge helper reused a pass for the local bytes and reported the PR head eligible, but a forced run on the actual committed bytes failed (`merge.ts:99-102,115-121`; `saved-pass.ts:191-214`). Another probe left the worktree dirty during a fingerprint command and still returned eligible because the reuse path skips the post-check drift check (`rungs.ts:81-95`). A pass earned under a longer effective timeout also counted under a shorter timeout that a forced run exceeded.

CRITERION: AC-07 On `rungs` and `merge-eligibility`, `--again true` runs a rung that has a saved pass, a failure then removes that pass, and a pass older than 30 days is not reused.
VERDICT: met
EVIDENCE: The requested suites at `fab354b53b3d` observed forced starts, invalidation on failure, and expiry at 31 days. A scratch merge sequence independently observed four starts across an initial pass, a run after expiry, a forced failure, and a subsequent normal failure. The store was empty after the forced failure.

CRITERION: AC-08 `rungs --only <rung> --run true` runs or reuses that rung alone, its pass is reused by later stages, a failure prints the check's whole output, and it never reports that a stage may advance.
VERDICT: met
EVIDENCE: The scratch CLI probe at `fab354b53b3d` ran one rung and then reused it, both with `advance: false`. Completion reused that pass but still ran a separate required rung and exited 3 when it failed. Running the failing rung alone sent all 5,000 lines to stderr. The prohibited flag combinations, missing `--run true`, unknown name, and written procedure each exited 2.

CRITERION: AC-10 A wrong `inputs` block is refused with the name of the field.
VERDICT: met
EVIDENCE: `settings.test.ts` at `fab354b53b3d` passed the field-specific refusal cases for malformed blocks, missing or empty required lists, invalid entries, unknown keys, and `inputs` on written procedures.

CRITERION: AC-11 From the last task of a feature through ship's completion stage, a session that follows implement and ship runs a rung with `inputs` once when only files under `except` change in between, and its report names the reused rung with the commit and date of that run.
VERDICT: not verified
EVIDENCE: Read `tests/vh-adlc/loop/test-once-live.sh` and both skills at `fab354b53b3d`. I could not start the model client needed to observe the implement and ship sessions. The second reviewer runs this check.

CRITERION: AC-12 The loop settings reference, the authority reference and its concept page, the configuration guide and the compatibility page state the new rules, the terms in Words with the same meaning, the limits, among them the bare test command, and the order of the update. The guide says to leave `inputs` out for a check that is faster than reading the files, and how generated files and build tags become inputs.
VERDICT: not met
EVIDENCE: At `fab354b53b3d`, the configuration guide's `cat gen/*.go | shasum` example reused a pass after a generated file was renamed without changing its contents. A forced run failed because the check needed the original filename. The example does not fingerprint names or file boundaries (`docs/user-guides/configuring-a-repository.md:309-315`). The guide also tells users to add `inputs` immediately after updating the plugin, omitting the convention-pin update required by `docs/reference/compatibility.md:325-327`.

CRITERION: AC-13 One call reads the files and runs each declared command once, and again only after a check has run. It waits for no other session, and its report gives the time spent on reading and names a rung that ran faster than that.
VERDICT: met
EVIDENCE: The focused tests at `fab354b53b3d` observed one fingerprint-command start for four reused rungs and five for four executed rungs, reported reading time, named the faster rung, and completed a second worktree's call while the first was held. A separate scratch probe started both worktrees before releasing either, observed one readable shared pass, and reused it afterward. The same-call freshness defect is recorded separately under AC-02.

FINDING: F-01
KIND: factual
SEVERITY: should-fix
WHERE: `tests/vh-adlc/loop/saved-pass.test.ts:363-394`
EVIDENCE: The requested test command hit Bun's five-second deadline during the cross-worktree CLI test. Bun killed a child, and the helper reported `Unexpected EOF` while parsing empty stdout. The focused run with a 30-second per-test limit passed.
PROPOSAL: Bound the multi-process fixture explicitly and check child exit status and stderr before parsing stdout so a timeout reports which command did not finish.

CHECKS RUN

- `git rev-parse HEAD`, `git --no-optional-locks status --porcelain=v1`, and `git diff --check refs/review/main fab354b53b3d9993428e3011a5217c507fcb3fe3`: exact target, clean checkout, no diff whitespace errors. Read the protocol, reviewer instructions, pinned conventions, spec, and changed source and documentation.
- `timeout 285s bun test tests/vh-adlc/loop/saved-pass.test.ts tests/vh-adlc/loop/rungs.test.ts tests/vh-adlc/loop/settings.test.ts`: 162 passed, 1 failed at the five-second test deadline.
- `timeout 285s bun test tests/vh-adlc/loop/merge.test.ts`: 52 passed, 0 failed.
- `timeout 120s bun test --timeout 30000 --test-name-pattern 'a pass with uncommitted work|the report gives the time|one worktree does not hold|four rungs on the same inputs' tests/vh-adlc/loop/saved-pass.test.ts`: 4 passed, 0 failed.
- Scratch probes via `timeout 90s python3 -`, `timeout 120s bun run -`, `timeout 90s bun run -`, and `timeout 45s python3 -`: all completed. Observed the counterexamples and controls above. The no-input comparison showed no slowdown in the sampled calls; it was not a benchmark.
- Did not run AC-11's live model client, the Linux-only invalid UTF-8 filename fixture, or any other test file.

## Sources

- [go command, test caching](https://pkg.go.dev/cmd/go): which runs Go reuses, and that files opened in the module and environment variables count.
- [Turborepo, caching](https://turborepo.dev/docs/crafting-your-repository/caching): inputs, remote cache and the cache shared by Git worktrees.
- [Nx, inputs](https://nx.dev/docs/reference/inputs): file sets, environment variables and runtime commands as inputs.
- [Bazel, command-line reference](https://bazel.build/reference/command-line-reference): when `cache_test_results` runs a test again.
- [Task, up-to-date checks](https://taskfile.dev/docs/guide/up-to-date): checksums of `sources` and the `.task/` folder.
