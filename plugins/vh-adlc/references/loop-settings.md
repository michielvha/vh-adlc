# Loop settings

The optional `.vh-adlc/loop.yaml` is data, schema_version 1, written as block YAML.
`scripts/loop/settings.ts` reads it through the verified `vh-adlc` binary, with the file rules in
`triage-settings.md`: a settings file under another suffix fails and names `.vh-adlc/loop.yaml`. With
no settings file, every loop role keeps the host default and no binary is needed.

Settings read at a commit, for a review or a merge check, come from that commit's own files. Their paths must then match
the commit's exact letter case on every host, the settings file's own path included. A path the commit has only in
another letter case is refused, with both spellings in the reason. This comes before the check on the suffix, so a
leftover such as `.vh-adlc/loop.YML` is refused for its letter case.

## Terms

| Term | Meaning |
| --- | --- |
| Loop role | One of `author`, `implementer`, `spec_reviewer` and `implementation_reviewer`; each has a route. |
| Route | How a role runs: `host` (in the current harness, optionally with a named model) or `command` (an external CLI, reviewer roles only). |
| Enrolled spec | A spec whose Review Log uses the shared header; a consumer's adapted commands send it to the vh-adlc operations. |
| Verification rung | A declared check with a path condition or `always` and the stages it runs at: each task's verification, and push, completion and delivery. |
| Inputs | What a check's result depends on: files, tool versions, its command and the platform. |
| Saved pass | The note that a rung passed on exact inputs, kept in the clone. |
| Reused | A rung reported as passed from a saved pass, without running. |
| Project procedure | The consumer's file of local rules that every SDD operation reads, named by `project_procedure`. |
| Primary worktree | The first entry of `git worktree list`; with `implement_worktree: isolated`, implement never writes there. |
| No publication path | The delivery verdict for a merge commit that carries the skip marker and touches only skip-eligible paths. |
| Delivered | A feature whose release paths have all published, or whose merge has no publication path. |
| Contract-verified change | A PR whose correctness the checks of a declared class decide against a fixed contract; under `authority.md` it may merge without a separate owner approval. |
| Instruction freshness | The state `context` reports for a listed file against origin's default branch tip, with the version an operation reads. |

## Roles

| Loop role | Operations |
| --- | --- |
| `author` | spec authoring, tasks, investigate |
| `implementer` | implement, ship |
| `spec_reviewer` | spec review |
| `implementation_reviewer` | implementation review |

Resume takes the route of the operation it continues.

**The default branch decides who reviews.** For both reviewer roles, a resumed review included, `route` and `review` read the
route, model, `argv`, `model_attestation` and `review_scratch` from `.vh-adlc/loop.yaml` at the tip of the default branch.
The reviewed commit and the working tree have no say, so a commit that changes these settings is reviewed by the reviewer the
default branch already has. Without a settings file there, the host reviews. In a command-route review the instruction files,
project procedure and lenses come from the reviewed commit. The other roles read the working tree.

| The repository | Which branch decides | What it costs |
| --- | --- | --- |
| Has a remote named `origin` | The one origin's `HEAD` names, asked and fetched each time. `--default-branch <branch>` fills in only when origin names none; if it contradicts origin, the review stays pending. | No review without access to origin, by the host either. |
| Has no remote of that name | The local branch `--default-branch` names, or else `main` or `master` when only one of them exists. `reviewer_settings` in the output names it. | Whoever can commit to that branch can change the reviewer. |
| Has a reviewer only on an unmerged branch | The default branch, as always. | New reviewer settings run for the first time after their merge. |

When the branch can't be determined or fetched, both commands print `status: pending` with a `reason` and exit with 3, and no
reviewer starts. If another fetch holds the lock on the ref, they try once more after a second. Run the command again later.
An `origin` without a URL is refused the same way. Git's own rewriting of URLs (`url.<base>.insteadOf`) applies and counts as
trusted local configuration.

**The reviewer's program, and everything it loads, must lie outside the repository.** The CLI starts in the files of the
reviewed commit, so a script from the repository would be that commit's own version. Whoever writes the route on the default
branch has to see to this. What `vh-adlc` guarantees is that the branch under review can't change the route.

`review` catches common mistakes: it stays pending and starts nothing when `argv[0]` is a relative path with a slash, when the
program or a whole argument leads to a file the reviewed commit holds, or when an argument contains the path of such a file as
text. In a path with a slash the extension may be missing. So instruction text in `argv` may not name a repository file either.
This check proves nothing: a command can reach a file in many ways that its arguments don't show.

| Field | Value |
| --- | --- |
| `schema_version` | Required integer `1` when the file exists. |
| `roles.<role>.route` | `host` or `command`. A role that is not listed uses `host` with no model. |
| `roles.<role>.model` | Optional for `host`, passed to the host as a requested model under `review-protocol.md`. Required for `command`. |
| `roles.<role>.argv` | `command` only: the executable, then its arguments. It must contain `{prompt}` or `{prompt_file}`, and may use `{model}` and `{export_dir}`. No other placeholder is accepted. `{prompt}` passes the whole prompt as one argument, which Linux limits to 128 KiB, and a scoped spec re-review's prompt carries the document diff, so a large revision can pass that limit. Prefer `{prompt_file}`, for example `sh -c 'f=$1; shift; exec "$@" - < "$f"' sh {prompt_file} codex exec ...` for a CLI that reads `-` from standard input. |
| `roles.<role>.model_attestation` | Optional, `command` only: `codex-session` reads the served model from Codex's session log for the run's thread id instead of the reviewer's self-report; the `argv` must include `--json`. A missing log, no turn that names a model, several recorded models, or a mismatch leaves the review pending. The one name left out is `codex-auto-review` in the record Codex writes when its own approval helper answers. |
| `review_scratch` | Optional list of directories inside the checkout left out of the [before-and-after check](#what-the-check-after-a-review-covers): build output a shell-enabled implementation reviewer may write to, and ignored directories other sessions or tools write while a review runs, such as other worktrees, temp roots and `node_modules`. Changes there do not leave the review pending. The settings check an entry by its path alone, so it may be a symlink, such as a worktree's shared `node_modules`; under the macOS boundary the route also resolves it and leaves the review pending when it points onto a protected path. Never `.`, an absolute path, `..` or `.git`. |
| `project_procedure` | Optional contained file of local rules. Every SDD operation reads it before acting. |
| `instruction_files` | Optional contained files, such as `AGENTS.md` and `CLAUDE.md`. Every SDD operation reads them, and every spec review checks the document against them. |
| `lenses` | Optional list of `{name, check, severity}`: a named check every spec review applies, with severity `blocking`, `should-fix` or `nit`. |

## Verification rungs

| Field | Value |
| --- | --- |
| `verification_rungs[].name` | Lowercase name, unique. |
| `verification_rungs[].when` | `always`, or `{paths: [glob, ...]}` matched against the whole feature delta. |
| `verification_rungs[].stages` | Optional list of `task` and `completion`, default both, with no duplicates. It must include `completion`. A rung with `stages: [completion]` is skipped at each task's verification and still runs before push, completion and delivery. Needs plugin 0.29.0 or later; older versions refuse the field. |
| `verification_rungs[].command` | A shell command run from the worktree. Exit 0 passes; exit 126 or 127 means it could not run; any other exit fails. |
| `verification_rungs[].procedure` | Instead of a command: a written procedure the operation performs and records. |
| `verification_rungs[].timeout_minutes` | Optional whole number of minutes a command may run, default 60. A command that runs longer is stopped with every process it started and reported as not run, with a reason that says it timed out. |
| `verification_rungs[].skipped_pattern` | Optional regular expression for an output line that reports a skipped mandatory subcheck; its first group names the subcheck. |
| `verification_rungs[].inputs` | Optional, for a rung with a command: what its result depends on, so that a pass can be reused. See [Inputs of a rung](#inputs-of-a-rung). |

Before merge the feature delta is the branch against its merge base with the default branch, plus every
uncommitted change; after merge it is the merge commit against its first parent. Every applicable rung
must pass at the commit being pushed or delivered; a result from another commit counts only when the command reports the rung as reused. At
the completion stage, a staged, unstaged or untracked file that Git does not ignore leaves every rung not run,
recorded procedures included, and no allowance applies. A command that leaves such a file behind or moves
`HEAD` blocks too, and the rungs after it do not run. Commit or undo only what the feature or its checks changed;
when any of it is other work, leave it alone and run the stage in a clean worktree at the same commit. Send a
report that a check generates outside the checkout or to an ignored path, or every run is stopped by it. The task stage still runs
and lists such files under `uncommitted`; the task's commit must hold them. The
one exemption is ship's completion commit: ship runs the completion stage just before its Gate step, and
pushes the completion commit that follows without a second run when that commit changes only the feature
document and the push happens in the same ship run. A retried or resumed push runs the completion stage
again at the head, which may reuse a rung. Implement's Finish sets `complete` only when no rung was deferred, every rung having
passed at its task commits; a push still goes through ship's completion run. A failed rung always blocks. A rung that could not run, or that reported a skipped mandatory
subcheck, blocks unless the owner allows that exact rung (`<rung>`) or subcheck (`<rung>/<subcheck>`) for
that run, and the report records the allowance. With rungs or a post-merge watch declared, a feature
lands by merge commit only. Without rungs, operations keep reading verification commands from
`AGENTS.md`. `bun scripts/loop/cli.ts rungs --repo <dir> --base <default branch> --stage task|completion --run true`
reports the stage, the delta, the applicable rungs, `deferred`, a result for every declared rung and whether
the stage may advance; a rung whose path condition does not hold is listed as not run with that reason and
does not block. `--stage task` selects the rungs whose `stages` include `task`; `deferred` lists the rungs
whose path condition holds but which run at the completion stage only, reported as not run without being
executed. `--stage completion` selects every applicable rung, and `deferred` is empty. Without `--stage`,
the command runs the completion stage, so a caller that leaves it out never checks less. `--stage task`
with `--merge` is refused, as is any other value. Without `--run true`, the command still reports
`deferred` and exits 3 when rungs are declared, with `blocking` listing the stage's applicable rungs. A written procedure rung
counts only through `--record <rung>=passed|failed:<what was observed>`, given by the operation that
performed it, at the current head. Repeat `--record` for each procedure rung, or join records with `;`; a `;` inside a record's own text
stays in it.

### Inputs of a rung

A rung with `inputs` that passed is not run again while its inputs stay the same: not at either stage, at a later commit, on another branch, in another worktree of the clone or after
the merge. Without `inputs`, a rung runs at every call and saves nothing.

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
| `inputs.commands` | Required. At least one shell command whose output is part of the inputs: a tool version, an environment variable, or a checksum of a file that Git ignores. |

**What is compared.** The rung's `command`, `skipped_pattern`, time limit and `inputs`, the system, its release and the processor type, both outputs of each declared command, and the path, permission bits and bytes
of every input file, as they are in the worktree. Input files are the tracked files and the untracked ones that Git does not ignore, when they match `paths` and not `except`. A file that matches the rung's
`when.paths` is always one.

**When the inputs cannot be known**, the rung runs, saves nothing and gives the reason in `not_saved`: an input is a submodule, another Git repository, a link to something that is not an input, or a file below a folder that is a link; a pattern in
`paths` matches no file; a file cannot be read or its name is not valid UTF-8; or a declared command fails or takes more than 60 seconds. Put a submodule or link that the check does not read under `except`.

**What is saved.** Only a complete pass, at any stage, when its inputs, `HEAD` and every file that Git does not ignore are the same after the run, files in a submodule or another repository included. Any other ending removes a saved pass for those inputs. A saved
pass counts for 30 days. It is a file in `vh-adlc/passes/` in the Git directory that the worktrees of a clone share, and holds no output. Other machines and clones do not see it.

**At the completion stage and for a merge**, the files must also be those of the commit. A rung with `inputs` compares them with the commit itself and not with what `git status` says. When a file differs because it is marked
`assume-unchanged` or `skip-worktree`, or is left out by a sparse checkout, the rung neither runs nor counts, and the reason names the file.

**In the report**, a reused rung is `passed` at the present head, and `reused` gives the commit and time of the run it relies on. `inputs` gives the time spent on reading and names a rung that ran in less time than that;
remove `inputs` from a rung that usually does.

- `--again true`, on `rungs` and `merge-eligibility`, runs a rung that has a saved pass.
- `bun scripts/loop/cli.ts rungs --repo <dir> --only <rung> --run true` runs or reuses one rung, whatever its path condition and stage. It exits 0 when the rung passed and 3 otherwise, and a failure prints the whole output
  on standard error. Its `advance` is always false. It takes no `--base`, `--merge`, `--stage`, `--record` or `--allow`.

**Limits.** An input that nobody declared is not noticed, for at most 30 days. A check against a live service depends on something no hash sees, so leave `inputs` out there. The same goes for a check that is faster than reading
the files. A test command typed by hand does not go through this, and always runs. A written procedure is performed again at each stage.

An older plugin refuses `inputs` and then stops every loop command in the repository, so update the plugin on every machine first. Then move the conventions pin to a revision whose testing page accepts a saved pass as evidence, and only then add `inputs`.

## Delivery

| Field | Value |
| --- | --- |
| `ci_trigger` | `automatic` (default) or `manual`. With `manual`, ship reports CI as not triggered by policy and never dispatches a run. With `automatic` in a private or internal GitHub repository, `cli.ts ci` adds a `warning`, because the delivery convention runs private repository CI locally; the owner may keep hosted checks, so it never blocks. |
| `skip_ci_paths` | Optional globs of extra skip-eligible paths for feature deliveries, honoured only when the resolved delivery convention allows them; otherwise ship reports them ignored and names the pin update. |
| `post_merge_watch.argv` | A command run after a merge; it must contain `{merge_sha}`. Exit 0 means every release path published. |
| `post_merge_watch.no_publication_pattern` | Optional regular expression for watch output that means no workflow ran at all. |

After a merge, ship reads the actual merge commit. If its message carries the skip marker and its diff
against the first parent touches only skip-eligible paths, the feature is delivered with no publication
path and the watch does not run. Every other merge runs the watch: exit 0 means delivered; a failure
whose output matches `no_publication_pattern` leaves the feature blocked until the owner confirms
delivery; any other failure leaves it not delivered. Commands: `cli.ts ci`, `cli.ts skip` and
`cli.ts delivery`.

## Contract-verified merge

The optional `contract_verified_merge` block is a repository's opt-in to the merge route in
[authority.md](authority.md#contract-verified-merge): the owner decides open-ended work, and a change that
executable checks fully decide against a fixed contract merges through its gates. Without the block,
every merge keeps needing separate owner approval.

| Field | Value |
| --- | --- |
| `contract_verified_merge.classes[].name` | Lowercase name, unique. The operator passes it as `--class`. |
| `contract_verified_merge.classes[].contract` | One sentence naming the fixed contract and what decides it, such as "The API wire contract, decided by the acceptance suite against the live API." |
| `contract_verified_merge.classes[].paths` | Globs. Every path the PR changes against the default branch must match one of them. |
| `contract_verified_merge.classes[].rungs` | At least one declared verification rung. Each must pass at the exact PR head, by a run or a saved pass for that head's inputs, whatever its path condition says; no allowance applies. The rung and its `inputs` are read from the default branch. |
| `contract_verified_merge.owner_gated_paths` | Optional globs that always need the owner, even inside a class: security-sensitive code, a CI system outside `.github/workflows/`, release configuration. |

Gate paths need the owner whatever the settings say:

- `.vh-adlc/**`, the project procedure and every declared instruction file;
- agent instructions: every `AGENTS.md`, `AGENTS.override.md`, `CLAUDE.md`, `CLAUDE.local.md` and `GEMINI.md`, and
  `.github/copilot-instructions.md`;
- `workflows`, `instructions`, `agents`, `prompts`, `skills` and `hooks` under `.github`;
- agent configuration in any directory: `.claude`, `.codex`, `.cursor`, `.gemini` and `.agents`, and `.mcp.json`;
- Git hooks in any `.githooks` or `.husky` directory, every `.gitattributes`, and `.gitmodules`;
- `CODEOWNERS` in the root, `.github` or `docs`.

These and `owner_gated_paths` match in any letter case. In `owner_gated_paths` a leading `./` or `/` is ignored, and a
trailing `/` covers everything below; without it, `deploy` names only that path.

Every symlink and submodule the PR adds, changes, moves or removes needs the owner, wherever it is and whatever takes its
place, because it decides which files answer to the paths below it. So a submodule update waits for the owner, a bot's
included, and so does a harmless link. The links and submodules a PR leaves alone cost nothing.

One change is not seen: a PR that adds or changes files where an existing link points, or below it. Such a file counts
under its own path only, so add that path to `owner_gated_paths` when the link leads there from a protected one.

The check needs the full history: a shallow clone, or one with grafts, is refused.

`scripts/loop/gate-paths.ts` holds the list. Declare anything else that needs the owner in `owner_gated_paths`.

```yaml
contract_verified_merge:
  owner_gated_paths: ["internal/auth/**"]
  classes:
    - name: provider-acceptance
      contract: The API wire contract, decided by the acceptance suite against the live API.
      paths: ["internal/**", "docs/**", "examples/**", "go.mod", "go.sum"]
      rungs: [unit, acceptance]
```

`bun scripts/loop/cli.ts merge-eligibility --repo <checkout> --base origin/<default branch> --head <PR head sha> --class <name>`
checks one PR head. It reads the block from `--base`, never from the working tree, so a PR cannot opt
itself in or widen a class. The checkout must be exactly `--head` with no uncommitted change. It refuses
a path outside the class, an owner-gated path or a gate path before running anything, then runs every
rung the class names; a written-procedure rung counts only through `--record`, as with `rungs`. It prints
`eligible`, `opted_in`, the class and contract, the changed paths, each refused path by reason, the rung
results, `blocking` and `semantic_checks`, and exits 0 only when eligible, 3 otherwise. Exit 0 settles
the mechanical half; the operator still confirms every entry of `semantic_checks` before merging.

## Investigation

| Field | Value |
| --- | --- |
| `findings_document` | `on_request` (default) or `always`. With `always`, invoking investigate is the request to write its findings document. |
| `analysis_dir` | Where findings documents live (default `docs/analysis`). |

Before writing, investigate searches the analysis documents and open issues for the case. A covering
document is extended, never duplicated. An existing issue never holds the only copy of the findings: they
go in a document, and an issue update, where investigate has authority to make one, is a summary with a
link. An investigation ends with one verdict: act now, track (with the conditions that would change
it), or reject.

## Feature guides

| Field | Value |
| --- | --- |
| `feature_guide` | `none` (default) or `required`. With `required`, each spec says which user guide its feature gets, and ship has that guide written and signed off by the owner before the feature PR merges. `cli.ts context` prints the value. Needs plugin 0.75.0 or later. |

Update the plugin on every host before you set `feature_guide`. An older plugin refuses a settings file that has
the field, so its operations stop there until the host is updated.

Ship opens the guide as a draft PR, which stays a draft until the feature is released. In a public repository,
anyone can read a guide's draft PR before the release.

## Claiming and isolation

| Field | Value |
| --- | --- |
| `implement_worktree` | `shared` (default) or `isolated`. With `isolated`, implement never claims or edits in the primary worktree, the first entry of `git worktree list`. |

`bun scripts/loop/cli.ts claim` claims a planned feature from any worktree at the freshly fetched
default-branch tip with no tracked change, whether `HEAD` is detached, on the default branch or on a
branch this session created or was handed (`--owned`). It refuses an unrelated branch, a stale tip or a
stray change before writing anything; the fetch may move only remote-tracking refs. Before
it reserves or writes anything, it refuses a branch name that is invalid or that exists on `origin` or locally,
also as a parent or child of another branch and in other letter case. It refuses a document that is not `planned`
or names another branch. It sets `status`, `status_description` and `branch`, and only where each stands at most
once, on one line, as a plain or quoted value without a comment; for any other form it names the line. It does not
judge the rest of the document: run `vh-adlc gate in-progress <doc>` first. A document that changes during the
claim is left alone and the claim is refused. It pushes the claim
with `git push origin HEAD:<default branch>` and then creates the feature branch in that worktree. A
rejected push keeps the local claim commit, creates no feature branch and reports the claim pending.
`bun scripts/loop/cli.ts isolation --host-worktree-tool true|false` says whether to continue, to ask the
host's own worktree tool for a worktree, or to stop before writing.

`bun scripts/loop/cli.ts context --repo <dir> [--default-branch <branch>]` prints the reading list
(instruction files, then the project procedure), the lenses, `freshness` (see Instruction freshness
below), and `plugin`, which includes the running plugin version. In a Claude Code session, when the
applicable Claude Code install record names a different version, `plugin.stale` is true and
operations stop before writing. On other hosts, including Codex, Antigravity, plain shells, or a nested non-Claude host that
inherited Claude markers, context omits `plugin.installed` and returns `plugin.stale: false`; the
install comparison is unavailable in those cases, including after a non-Claude plugin update. When a `vh-adlc`
on PATH is not the plugin's locked binary, because its digest does not match the lock, `plugin.binary_warning`
says so and `plugin.path_binary` is `unverified`, and operations run only the binary
`scripts/ensure-vh-adlc.sh` prints. Neither the context command nor the installer ever runs an unverified
PATH entry.

Only `spec_reviewer` and `implementation_reviewer` accept a `command` route; settings that give one to
`author` or `implementer` are refused, naming the role. Agent and skill files never name a model.

A command route keeps every process its CLI starts, even one that left its group and cleared its
environment, from changing the owning worktree or the private clone after the review has been judged.
On Linux it runs the CLI in its own PID namespace (`unshare --user --pid --mount-proc`), so all of them stop
when the CLI exits. A host that refuses the namespace its own `/proc`, such as some containers, has no
boundary. On macOS it runs the CLI under a `sandbox-exec` profile that denies every process it starts
writes to the owning worktree, its Git directory and common Git directory, the private clone or export,
and each of their parent directories, outside `review_scratch`. Everything else stays writable, such as
the temporary directory, `~/.codex` and build caches. After the CLI exits, the route stops the CLI's own
process group. On Linux it also stops every process that still carries the review's owner marker. On macOS
it stops nothing else, because it can't prove that another process belongs to the review. It names any that
may, and leaves the review pending: a process that shows the marker, a detached one that started during the
review from the same terminal or app, and one the system won't describe. Another program's process can match
too. A process list that can't be read has the same result.
On macOS a review also stays pending when a protected file already has a second hard
link, when a `review_scratch` entry resolves onto a protected path, and when a protected file, the
index included, is missing or can't be read while the route checks for hard links, which is worth a retry.
An index or `HEAD` that is a symlink is refused the same way. On a host with neither
boundary, including a process already inside another Seatbelt sandbox, a command-route review stays
pending.

Codex can end its turn on its first message, before it has run a command, and return a reply that
reviewed nothing. Give each Codex route this pair of arguments, which makes it inspect first:

```text
-c
developer_instructions="Inspect the repository with shell commands before you answer. Your first message is a short commentary update followed by a command, never the final answer: a reply written before you have run any command is not a review."
```

In the `argv` it also covers a prompt written by hand and run with the same arguments. With
`model_attestation: codex-session`, the route leaves a review pending unless one of the reviewer's successful commands returned
text of the document (`references/review-protocol.md`, Routes).

The route's boundary limits different things on each host, so the sandbox Codex needs differs too:

| | macOS | Linux |
| --- | --- | --- |
| The route itself | Refuses writes to the protected paths, and any access to the credential stores listed below. Does not limit other files or the network. | Stops leftover processes. Does not limit files or the network. |
| Codex argument | `-s danger-full-access`: Codex's own sandbox cannot start inside the route's profile. | `-s workspace-write` for an implementation review, `-s read-only` for a spec review. |
| Commands Codex runs can write | Everywhere else, such as the home directory. | `workspace-write`: `/tmp`, `$TMPDIR` and the private clone, but not its `.git`. A checkout kept under `/tmp` is writable too. `read-only`: nowhere. |
| Commands Codex runs can reach the network | Yes. | No, not even a server on the same machine. |
| Commands Codex runs can read | Everything except those stores. | Everything the user can, those stores included. |

On Linux, `workspace-write` in a spec review makes every command exit with an error, because the export is
read-only and Codex cannot clean up in it. Update the plugin to 0.60.2 or later on every Linux
host before a repository relies on Codex's sandbox; 0.60.1 is not enough. An older route keeps the host's `/proc`, where Codex's
commands hang and the review ends pending.

Configuration can widen Codex's sandbox or run commands outside it: the user's `config.toml`, profiles, `allow` rules
and MCP servers, and a `.codex` directory in the reviewed commit. A route that relies on the sandbox leaves both out:

| Argument | What it does |
| --- | --- |
| `--ignore-user-config` | Codex does not read the user's `config.toml`, so no setting, profile, MCP server or plugin there applies. The user's trust in a directory is kept there too, and without it Codex does not load the reviewed commit's `.codex` directory. OpenAI's documentation says that authentication still uses `CODEX_HOME`. Other settings there, such as the model provider, the reasoning effort and where credentials are stored, no longer apply either. One the whole repository needs goes into the committed `argv` with `-c`; `loop.local.yaml` takes no arguments, so a single user's own setting has no place on Linux. |
| `--ignore-rules` | Codex reads no command rules, the user's or the commit's. |

The three `-c` values in the example below, for approvals, network and writable directories, repeat Codex's own defaults
once the user's configuration is ignored. They state what the route relies on; they do not replace the two arguments above.

These were checked with Codex 0.167.2 and 0.179.0. The sandbox covers the commands Codex runs; Codex itself and its web
search run outside it. Not checked: hooks, skills and `AGENTS.md` files in the user's Codex directory, configuration an administrator
installs for the whole system, and signing in with a real model under these arguments. A check that needs
the network, a local server or a cache under the home directory fails in the Linux sandbox; for Go, set `GOCACHE` to a
directory under `/tmp`.

One settings file can serve both hosts by choosing in the route's shell script, as an implementation reviewer's
`argv` does here:

```yaml
argv: [sh, -c, 'f=$1; shift; case $(uname -s) in Darwin) set -- "$@" -s danger-full-access ;; *) set -- "$@" -s workspace-write --ignore-user-config --ignore-rules -c approval_policy=never -c sandbox_workspace_write.network_access=false -c "sandbox_workspace_write.writable_roots=[]" ;; esac; exec "$@" - < "$f"', sh, "{prompt_file}", codex, exec, -m, "{model}", --skip-git-repo-check, --json]
```

A spec reviewer's script has `-s read-only` instead, and leaves out the two `sandbox_workspace_write` values.

Seatbelt profiles do not nest, so a reviewer inside the macOS profile cannot run tests that start their
own `sandbox-exec`, such as the route's own boundary tests; those tests need a run outside any sandbox, and
run inside one they report a single "unsandboxed run" failure.

The reviewer CLI never inherits the controller's environment, which holds the session's credentials: it
gets `PATH`, `HOME`, `TMPDIR`, `USER`, `LOGNAME`, `SHELL`, `LANG`, every `LC_*`, `TERM`, `CODEX_HOME` and
the `XDG_*` base directories, when set, and nothing else. On macOS the profile also refuses reads, writes
and renames of a fixed list of credential stores under the reviewer's home: `.ssh`, `.aws`, `.kube`,
`.docker`, `.config/gh`, `.config/gcloud`, `.netrc` and `.git-credentials`. On either system the review
stays pending, and the CLI never starts, when `HOME` is empty or a relative path, because those stores
can't be found; an unset `HOME` falls back to the account's home. A `review_scratch` entry that
equals, contains or lies inside one of those stores, or equals a store's parent, leaves the review
pending. The macOS Keychain stays reachable, because denying it also breaks Codex's network connections,
so a token kept there can still be read by a reviewer command; other readable files stay readable; and on
Linux the PID namespace denies no reads, so the listed stores stay readable there.

Feature reservations use the adopted remote's committed `.vh-adlc/work-ownership.yaml`,
independent of local loop overrides or a stale feature checkout. See
[reservation adoption](authority.md#reservation-adoption) before enabling them.

## What the check after a review covers

A command route compares the owning worktree before and after the review. A difference leaves the review pending, stores
nothing and is named in the `reason`. The check reports a change; it does not prevent or undo one, and it can't tell who made it.

| Entry | Compared | Left out |
| --- | --- | --- |
| `head`, `head_ref`, `refs`, `index`, `status`, `ignored`, `contents` | The worktree's files, index, `HEAD` and branch | `review_scratch`; other branches, tags, stashes and worktrees |
| `configuration` | The values of the local and worktree Git configuration, included files counted, `info/exclude` and `info/attributes` | `branch.*`, which another session's push or new branch writes; comments; the user's and the system's configuration |
| `hooks` | Names, modes and contents in the hooks directory in effect for the worktree, which `core.hooksPath` can name | Other hooks directories; files a hook calls elsewhere |

`configuration` and `hooks` need plugin 0.73.0. They are compared first, and a difference there is reported alone. A
configuration that Git can no longer read counts as changed. No configured value is printed. A review on the host has no such check. The
private clone of an implementation review is compared too, with all its refs but without these two entries, because it is thrown away.

## Instruction freshness

A checkout behind the default branch holds old copies of the repository's rules, and nothing in the
files says so. `context` therefore fetches origin's default branch, with `--no-tags` and a 30-second
timeout, which moves only `refs/remotes/origin/<branch>`. It then compares the settings file and each
listed file with that tip and with the merge base of `HEAD` and the tip:

| State | When | `read` |
| --- | --- | --- |
| `current` | The local copy equals the tip's | the path |
| `edited` | The local copy differs from the tip's and from the merge base's: this branch changed it | the path, or `null` with a `reason` when the local copy is absent |
| `stale` | The local copy equals the merge base's, and the tip changed it | `<tip sha>:<path>` |
| `removed` | The local copy equals the merge base's, and the tip deleted it | `null` |
| `unverified` | No tip or merge base could be found, and `freshness.reason` says why; or the entry's own `reason` says why this path cannot be read | the path, or `null` when the entry has its own `reason` |

The settings file is compared at `.vh-adlc/loop.yaml` itself, so deleting a symlinked settings file
reads as `removed` even when its target stays. When the settings file is `stale` or `removed`, the
reading list and lenses come from the tip's settings, so a rule file added on the default branch is
listed too, and a deleted settings file leaves an empty list. If the tip's settings fail to load, for
example because the tip renamed the file or marked it `export-ignore`, `freshness.settings.error` says
why, the local list stays, and `freshness.settings.read` names the local settings file. A tip that marks
an unchanged settings file, or a directory holding it, `export-ignore` gets the same error, because a review of that commit would
refuse it.

A path in a commit is resolved one component at a time, following symlinks inside the tree, so a
`stale` entry's `read` names the file `git show` prints. A directory or submodule counts as no file. A
working-tree copy that resolves outside the checkout or into `.git`, or a committed symlink that leaves
the tree, makes the entry `unverified` with a `reason` and nothing to read.

Every operation that reads these files follows the same rule:

- Run `context` with `--repo <checkout>` and `--default-branch <default branch>`. Without the branch,
  `context` uses `origin/HEAD` or asks origin with `git ls-remote`.
- Read each entry of `freshness.files` as its `read` value says: skip the entry when `read` is `null`,
  read a path with the file tools and a revision with `git show <read>`. Open the report with one notice
  line for each of `freshness.reason`, every entry `reason` and `freshness.settings.error` that is
  present. `freshness.settings` is not read; it says which settings supplied the list.
- The conventions revision is always the one `vh-adlc knowledge` resolves from the checkout. A pin line
  in a copy read from the tip changes neither the revision the operation follows nor the one it passes
  to the binary and reviewers, so the operation and the binary's gates judge by the same conventions.

## Per-user override

The executable path in `argv` is machine-specific. A file outside every repository,
`$XDG_CONFIG_HOME/vh-adlc/loop.local.yaml` (default `~/.config/vh-adlc/loop.local.yaml`), may replace
a command route's executable and may opt into falling back to the host's default reviewer when no
command-route process boundary is available on the machine (for example, inside an outer macOS
Seatbelt sandbox where `sandbox-exec` cannot nest):

```yaml
schema_version: 1
fallback_to_host_without_boundary: true
roles:
  spec_reviewer:
    executable: /home/me/bin/copilot
```

The file serves every repository on the machine, so an entry for a role that this repository routes
to the host is ignored. One naming a model or arguments is refused.
The model, the arguments and the role mapping of a reviewer always come from the default branch ([Roles](#roles)). When
`fallback_to_host_without_boundary` is `true` and the host has neither a Linux PID namespace with its own `/proc` nor a
macOS `sandbox-exec` write boundary, `cli.ts route` and `cli.ts review` return `route: host` with
`fallback: no-process-boundary` instead of leaving the command-route review pending; on hosts that
have a boundary, or when the flag is absent or `false`, the committed command route stays unchanged.
