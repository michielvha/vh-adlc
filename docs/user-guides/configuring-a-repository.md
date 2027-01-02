---
title: "Configuring a repository"
description: "Set up AGENTS.md, loop settings and a project procedure so vh-adlc follows your repository's rules, checks and review routes."
nav_order: 1
---

# Configuring a repository

vh-adlc works in a repository with no configuration at all: every role runs on your host, verification
commands come from `AGENTS.md`, and the plugin's own conventions pin applies. Add configuration when you
want the loop to know more about your project.

| File | What it sets | Needed? |
| --- | --- | --- |
| `AGENTS.md` | Conventions pin or conventions source, feature root, product profile, documentation roots | Recommended; the first writing operation adds the pin |
| `.vh-adlc/loop.yaml` | Review routes, project procedure, lenses, verification rungs, delivery, merge policy | Optional |
| Project procedure (any path) | Local rules every loop operation reads, including orchestration settings | Optional |
| `~/.config/vh-adlc/loop.local.yaml` | Your machine's path to a reviewer CLI | Optional, per user |

## Set up AGENTS.md

The first spec, tasks, implement or ship run in an unpinned repository adds a pinned root `AGENTS.md` and
its bridges (`CLAUDE.md` with `@AGENTS.md`, and `.github/copilot-instructions.md`) in a separate commit.
You can also write it yourself. The parts vh-adlc reads:

```markdown
# Repository instructions

Read the personal conventions at
https://github.com/vhco-pro/docs/blob/<full 40-character SHA>/AGENTS.md
and follow the task routes there before implementation.

## Local commands and constraints

Feature documents: docs/specs/

- Tests: `go test ./...`
- Lint: `golangci-lint run`

## Product profile

A command-line tool for platform engineers that changes cloud infrastructure. Used in production by
small teams; it holds cloud credentials, so security and data loss outweigh convenience.
```

| Part | What vh-adlc does with it |
| --- | --- |
| The pin | One full commit SHA of [vhco-pro/docs](https://github.com/vhco-pro/docs). Operations read the feature document format, delivery rules and prose guide at that revision. Move it in a reviewed change. To follow another repository, declare a [conventions source](#use-your-own-conventions-repository) instead. |
| `Feature documents:` | Names the folder for feature documents. Leave it out to use the convention's default. |
| The commands | Implement and ship run them as verification when no rungs are declared. |
| `## Product profile` | Tells reviewers what is at stake: what the product is, who uses it, its stage, and what could go wrong (tenants, user data, money, credentials). Spec reviews rate findings by it. A few lines are enough. |
| `Documentation impact roots: ["docs/"]` | Optional. Makes implement and ship run the documentation impact check on those roots. |

## Use your own conventions repository

A conventions source is the public GitHub repository and full commit SHA that vh-adlc reads its engineering
conventions from. Without a declaration that is `vhco-pro/docs`, at your pin or the plugin's. To follow your
organization's rules, replace the pin in `AGENTS.md` with this line:

```markdown
Conventions source: https://github.com/example-org/conventions/blob/<full 40-character SHA>/AGENTS.md
```

Everyone who works in the repository needs a plugin that supports the line. An older one ignores it and
applies its default rules without a warning; [compatibility](../reference/compatibility.md#support-matrix) says
which versions support it. To check, run any operation: its report opens with a line such as
`Conventions: example-org/conventions@0e52f51 (repository pin, AGENTS.md)`.

Write the line exactly in this form, alone on its line, without a list marker, bold text or a trailing
comment. The commit is 40 lowercase hexadecimal characters; a branch, tag or short SHA is refused. GitHub
ignores case in owner and repository names, and so does vh-adlc. Operations also accept the line in
`CLAUDE.md` or `.github/copilot-instructions.md`, but keep it in one place.

A link to another repository without `Conventions source:` in front of it changes nothing.

### What the repository must contain

Start from a copy of [vhco-pro/docs](https://github.com/vhco-pro/docs) and edit it. vh-adlc reads these
pages at the same paths:

| Page | Read by |
| --- | --- |
| `AGENTS.md` | Reviews that run through another CLI, which also read every page it links |
| `conventions/feature-documents.md` | Every command and operation. It must hold one `yaml vh-adlc-rules` block with `schema: 1` |
| `guides/humanize-prose.md` | Every operation that writes prose |
| `guides/feature-document-template.md` | Spec and tasks |
| `conventions/delivery.md` | Spec, tasks, implement, review, ship, resume, orchestration, triage, maintenance, audit and documentation drift |
| `conventions/coding.md` | Implement, triage, maintenance and audit |
| `conventions/documentation.md` | Spec, ship, investigate, triage, maintenance, audit, articles, SEO, projects and documentation checks |
| `conventions/documentation-impact.md` | Documentation impact and drift checks, and implement and ship when `Documentation impact roots` is declared |

It also needs each page your own `AGENTS.md` sends agents to, and any page you list under `knowledge_pages` in
your audit or documentation drift settings. A missing page stops the operation that needs it; vh-adlc does not
take the page from `vhco-pro/docs`.

### What the source decides

The rules block in `conventions/feature-documents.md` defines the statuses and the gates, so your organization
owns them and can make them stricter or weaker. Keep the section names `Open Questions` and `Review Log`, because
the binary finds those two by name. Permissions, merge approval, reviewer independence and the
GitHub security settings policy come from the plugin, and a conventions source does not change them. The plugin's
reviewer instructions also limit which kinds of findings a spec review raises. For one
project's extra rules, keep the default source and add local instructions, [lenses](#add-review-lenses) or a
[project procedure](#write-the-project-procedure).

### When the source is wrong or unavailable

vh-adlc stops with a message and never falls back to the default rules.

| Result | Cause | What to do |
| --- | --- | --- |
| `invalid-pin` | The line is not in the exact form, or your files name two different sources. A `vhco-pro/docs` link left beside the line counts as a second source | Correct the line, or remove the other link |
| `missing-page` | GitHub has no such page at that commit, or the repository is not public | Make the repository public, or move the line to a commit that has the page |
| `unreachable` | GitHub could not be reached, or `--offline` was given and the page is not cached | Try again when GitHub answers. Pages already cached keep working |
| `malformed` | The feature document page has no usable rules block | Correct that page and move the line to the new commit |

### Limits

- The repository must be public on github.com. vh-adlc sends no credentials.
- One source per repository, at one commit. Sources cannot be combined or inherited.
- vh-adlc does not check that the commit is on a branch of the named repository. Whoever reviews the
  `AGENTS.md` change approves the commit.
- A review checks the source it was given against your checkout. The skip-CI and delivery checks do not: they
  use the source the agent passes to them.
- Changing the source does not make existing reviews stale, as with moving a pin. To make it do so, list
  `AGENTS.md` in a feature's `covers`.
- An edit to `AGENTS.md` always needs your approval to merge; the contract-verified route refuses it.

## Add loop settings

`.vh-adlc/loop.yaml` is block YAML with `schema_version: 1`. The smallest useful file names a project
procedure and the instruction files every operation reads:

```yaml
schema_version: 1
project_procedure: docs/agents/project-procedure.md
instruction_files: [AGENTS.md, CLAUDE.md]
```

Every loop operation runs `bun scripts/loop/cli.ts context` before acting. It fetches the default branch
and reads each listed file at the default branch's tip when your checkout is behind, so a checkout behind
the default branch still reads the current rules. When the tip cannot be found, it reads the local copies
and says so.

### Add review lenses

A lens is a named check every spec review applies, at its own severity:

```yaml
lenses:
  - name: migration-safety
    check: Every schema change states how a running older version reads the new data.
    severity: should-fix
```

Severity is `blocking`, `should-fix` or `nit`.

## Write the project procedure

The project procedure is a Markdown file of local rules: anything every loop operation should know that
is not in `AGENTS.md`. vh-adlc reads it as is. One section has a fixed shape, `## Orchestration`, used by
[orchestration](../concepts/orchestration.md):

```markdown
## Orchestration

- Tracking issues: https://github.com/OWNER/REPO/issues/121 (merge order)
- Exclusive resources: the kind test cluster
- Heavy jobs: `make test-e2e`, `make images`
- Suspend after: 3 status passes or 12 hours
- Scratch directory: `.scratch/`
```

Missing fields keep the defaults: suspension after two idle passes or 24 hours, and handoff files in
`.tmp/` when Git ignores it. `Suspend after` sets how long an idle sub-session waits. A sub-session that has
finished its one operation does not wait: it is suspended at once when its next step needs nothing from you.

### Hold a ceiling on session size

Every model call sends the conversation again, so a session costs more the longer it runs. In
[a measurement of 61 Claude Code sessions on one host](../internal/analysis/session-usage-2026-12-25.md),
reading the cached conversation again was 97 percent of all tokens, half of the sessions peaked above 386,000
tokens, and the sessions open for more than four hours took 88 percent of the weighted usage. To measure your
own host, run `python3 -I docs/internal/evidence/session-usage/measure.py` in a vh-adlc checkout, which runs
[this script](../internal/evidence/session-usage/measure.py).

The loop's rules keep a session to one job, and one long job can still grow large. In Claude Code, set
`autoCompactWindow` in `~/.claude/settings.json`, and the host compacts the conversation as it nears that size.
Try 400,000 as a pilot value:

```json
{
  "autoCompactWindow": 400000
}
```

This was checked on Claude Code 2.1.358 with Opus 4.8. `/autocompact` with no argument reported
`200k tokens (from settings)` with the key at 200,000 and `400k tokens (from settings)` at 400,000. No session
was filled far enough to watch it compact. Without the key, do not count on a limit: on four hosts, with clients
2.1.354 and 2.1.358, the window without it was 400,000 tokens in some cases and one million in others, and on
one host it changed within a day. Run `/autocompact` with no argument on each host to see the window in use.

The pilot value comes from the analysis, which modelled handing over to a fresh session, not compaction. In
that model a 400,000 limit saved 36 percent of weighted usage with 57 handovers, and a 300,000 limit saved 40
percent with 133.

For any other host, no equivalent setting was verified.

## Turn on work items

A [work item](../concepts/orchestration.md#work-items) keeps the chats, test database, worktree and branch of one piece of work together, and
ends them together. Commit `.vh-adlc/items.yaml` to the default branch to turn this on. The smallest file is one line:

```yaml
schema_version: 1
```

This one also sets one limit of running items for every host, the folder for worktrees, what may be thrown away, and a test database for each item that asks for one:

```yaml
schema_version: 1
max_running: 4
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

Both resource commands must be safe to run twice. Each item needs an instance of its own: name it after `VH_ADLC_ITEM`, as above. The plugin cannot see what
a `remove` command deletes, so one that deletes something two items share takes it from both. The commands run from a copy of the default branch, so a feature branch cannot change them.

A chat whose worktree your client made has no test database on record. Tell your agents to ask for one with `set <name> --resource database`, for example in
`AGENTS.md`. A database made in another way stays behind when the worktree goes.

A chat that you want to keep using after its branch is merged must end by a word: ask it to set its work item to end only when you say so. Otherwise its
worktree can go after the merge, while the chat waits for you.
The [work items reference](../../plugins/vh-adlc/references/items.md#settings) describes each field.

### How many items run at once

Leave `max_running` out to let each host decide: one item for each CPU or for each 4 GiB of memory, whichever gives less, and at least 3. So 4 CPUs with 8 GiB run 3, and 18 CPUs with
48 GiB run 12. The number counts for each orchestrator. New items, builds and tests also wait while the processor is too busy or the disk has too little room.

To set the number for one host, write it in a file there:

```sh
mkdir -p ~/.config/vh-adlc && echo 5 > ~/.config/vh-adlc/max-running
```

When the repository names a number too, the smaller one counts. Set one in a container, which can show the CPUs and memory of the whole machine, and on a host that runs more than one orchestrator.

### Other hosts

If you work on more than one host, list the ssh names of the others in `~/.config/vh-adlc/hosts`, one per line. Each host needs Bun, and the
repository at the same place under the home folder.

Then sort the worktrees you have already. Ask:

```text
Use vh-adlc-orchestrate to list my present worktrees in groups, and ask me what to do with each group.
```

If some of them already have a test database, say which: the list cannot know, and a database that nobody names stays behind when its worktree ends.

Nothing is removed by that. Work you say is needed gets a purpose and an ending; the rest stays listed until you decide.

## Declare verification rungs

Rungs replace the commands in `AGENTS.md` with named checks that run at the right moments:

```yaml
verification_rungs:
  - name: unit
    when: always
    command: go test ./...
  - name: e2e
    when: {paths: ["web/**", "api/**"]}
    stages: [completion]
    command: make test-e2e
    timeout_minutes: 45
```

| Field | Meaning |
| --- | --- |
| `when` | `always`, or path globs matched against the whole feature change |
| `stages` | `task` (each task's verification) and `completion` (before push, completion and delivery). Default both; `completion` is required. Use `[completion]` for an expensive check that should run once per feature. |
| `command` | Exit 0 passes; 126 or 127 means it could not run; any other exit fails |
| `procedure` | Instead of a command: written steps the agent performs and records |
| `timeout_minutes` | Default 60 |
| `inputs` | Optional. What the result depends on, so that a check that passed is not run again. See below |

A failed rung always blocks. A rung that could not run blocks unless you allow that exact rung for that
run. With rungs declared, a feature lands by merge commit only.

### Do not repeat a check that already passed

Implement runs your checks at every task, and ship runs them again before a push and after the merge. Often nothing changed in between. A rung with `inputs` is then answered from
the earlier pass, in every worktree of the clone:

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

| Field | Meaning |
| --- | --- |
| `paths` | The files the check depends on |
| `except` | Files that cannot change its result |
| `commands` | Commands whose output is an input too. At least one, and the version of the tool is the one to start with |

1. Update the plugin on every machine, and in every session, that works on the repository. An older plugin refuses `inputs` and then stops every loop command there.
2. Move the conventions pin in `AGENTS.md` to a revision whose testing page accepts a saved pass as evidence.
3. Add `inputs` on the default branch. Start with `paths: ["**"]`, and add to `except` only what the check never reads. A test often reads more than its own folder.
4. Declare what is not a tracked file through a command:

| Input | Command |
| --- | --- |
| A tool version | `node --version` |
| An environment variable or build tag | `echo "$DB_KIND $BUILD_TAGS"` |
| Generated files that Git ignores | `find gen -type f -name '*.go' \| sort \| xargs shasum` |

The command for generated files has to print the name of each file beside its checksum, as this one does. A checksum of all contents together misses a renamed file.

Leave `inputs` out for a check against a live service, because no file shows that the service changed. Leave it out also for a check that is faster than reading the files. The report names such a rung.

A saved pass counts for 30 days and stays on the machine, inside the clone. A change in a declared input gives a new run. An input you forgot does not, so after such a surprise add it and run the check once with
`--again true`. An agent that types the bare test command goes around all this; `rungs --only <rung> --run true` runs one check and saves its pass.

Before a push or a merge, a check with `inputs` needs the files of the commit itself. It stops when you told Git to hide a change, for example with `assume-unchanged` or a sparse checkout, and names the file.

To stop, remove `inputs`. Do that before you go back to an older plugin.

## Set delivery options

```yaml
ci_trigger: manual
post_merge_watch:
  argv: [scripts/watch-release.sh, "{merge_sha}"]
```

- `ci_trigger: manual` makes ship report CI as not triggered by policy and dispatch nothing.
- `post_merge_watch` runs after a merge; exit 0 means every release path published.
- `skip_ci_paths` adds skip-eligible paths, when your pinned delivery convention allows it.

## Require a user guide for each feature

To have a user guide written and signed off before a feature merges, add:

```yaml
feature_guide: required
```

Update the plugin on every host before you commit this line. It needs plugin 0.75.0 or later, and an older plugin stops
at a settings file that has it. With `none`, the default, nothing changes.

Each spec then says which guide its feature gets, or why it gets none. A feature that is already accepted without that
line is not reopened: you are asked once when it ships. In a public repository, anyone can read the guide's draft pull
request before the release. [Workflows](workflows.md#a-user-guide-for-each-feature) explains what you do for each feature.

Ship waits for the release before it merges the guide. With `post_merge_watch` set, its success means that the release is
published. Without it, name the release paths in your project's instructions, such as a package registry.

## Route a reviewer to another CLI

To have Claude Code write and Codex review, route both reviewer roles to the Codex CLI:

```yaml
roles:
  spec_reviewer:
    route: command
    model: <model id>
    model_attestation: codex-session
    argv: [sh, -c, 'f=$1; shift; exec "$@" - < "$f"', sh, "{prompt_file}", codex, exec, -m, "{model}", --skip-git-repo-check, --json]
  implementation_reviewer:
    route: command
    model: <model id>
    model_attestation: codex-session
    argv: [sh, -c, 'f=$1; shift; exec "$@" - < "$f"', sh, "{prompt_file}", codex, exec, -m, "{model}", --skip-git-repo-check, --json]
```

- Merge these settings to the default branch first. That branch decides who reviews every commit, so a reviewer that exists
  only on a feature branch is not used, and the change that adds one is reviewed by the reviewer you already have.
- In a repository with a remote named `origin`, each review asks origin for its default branch. Without access to it the
  review stays pending, also for a reviewer on the host: restore the connection and run the review again.
- A repository without such a remote uses its local `main` or `master`, and the output says so. Whoever can commit to that
  branch can change the reviewer. If it has both or neither, tell the agent the name of the default branch.
- Keep the reviewer's program, and everything it loads, outside the repository. The reviewer starts in the files of the commit
  under review, so that commit could change a script kept there. A route whose `argv` plainly names a file of the commit stays
  pending, also when only instruction text names it. That check catches common mistakes and proves nothing.
- `argv` must contain `{prompt}` or `{prompt_file}`; prefer `{prompt_file}`, since a large re-review
  prompt can pass Linux's 128 KiB argument limit.
- `model_attestation: codex-session` reads the served model from Codex's session log and needs `--json`.
- On macOS, add `-s danger-full-access` to the Codex arguments: the route runs Codex inside its own
  `sandbox-exec` profile, where Codex's sandbox cannot start. On Linux the route limits no files and no
  network, so choose Codex's sandbox there. The
  [loop settings reference](../../plugins/vh-adlc/references/loop-settings.md#claiming-and-isolation) says what
  each host limits and has an `argv` that serves both.
- On Linux the route needs plugin 0.60.2 or later for Codex's sandbox, and unprivileged user namespaces that
  may mount their own `/proc`. Ubuntu 23.10 and later restrict user namespaces through AppArmor; allow them, for
  example with `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0`.
- On Linux, also give Codex `--ignore-user-config` and `--ignore-rules`, so that a user's configuration can't widen
  its sandbox. Settings from the user's `config.toml`, such as the model provider or the reasoning effort, then apply
  on macOS only.
- `review_scratch` lists directories a reviewer may write to without leaving the review pending, such as
  build output. It comes from the default branch too.

After the review, your worktree, the repository's local Git configuration and its hooks must be as they were. If not, the
review stays pending and names what changed. The check reports a change and does not undo it, and it leaves out other branches,
tags, stashes and your user-wide Git configuration. The
[reference](../../plugins/vh-adlc/references/loop-settings.md#what-the-check-after-a-review-covers) has the full list.

The executable path is machine-specific. Each user can replace it, and no other part of the route, in
`~/.config/vh-adlc/loop.local.yaml`:

```yaml
schema_version: 1
roles:
  spec_reviewer:
    executable: /home/me/bin/codex
```

The `author` and `implementer` roles accept only `host`, optionally with a `model`.

## Allow contract-verified merges

To let the agent merge changes whose checks fully decide them, declare classes. This example assumes
`unit` and `acceptance` rungs are declared under `verification_rungs`:

```yaml
contract_verified_merge:
  owner_gated_paths: ["internal/auth/**"]
  classes:
    - name: provider-acceptance
      contract: The API wire contract, decided by the acceptance suite against the live API.
      paths: ["internal/**", "docs/**", "examples/**", "go.mod", "go.sum"]
      rungs: [unit, acceptance]
```

Every rung a class names must be declared under `verification_rungs`. Changes to the
[gate paths](../../plugins/vh-adlc/references/loop-settings.md#contract-verified-merge), such as the loop
settings, CI workflows and agent instructions, always need you. [Authority](../concepts/authority.md#contract-verified-merge) explains the conditions.

## Leave release version bumps out of freshness

A feature that ships with a package usually lists its manifest in `covers`, so every release's
version bump would make the feature's reviews stale. `.vh-adlc/fresh.yaml` lists the JSON files whose
version moves on each release:

```yaml
schema_version: 1
version_only:
  - path: plugins/vh-adlc/plugin.json
    version: version
  - path: plugins/vh-adlc/vh-adlc.lock.json
    version: version
    with: [name, url, asset_sha256, binary_sha256]
```

Each entry names one file (`path`, no globs), the top-level key that holds its version (`version`)
and, optionally, the other keys the release writes with it (`with`). A change to that file leaves a
review current only when:

- the version is a string at both commits and changed;
- the file is otherwise byte for byte the same once the top-level `version` string and the string
  values of the `with` keys, wherever they stand in the file, are blanked. A reformatted file, a
  removed version or a new digest under the same version still counts, and so does a key named like
  the version key below the top level, such as a dependency's version in a lock file;
- both the reviewed commit's `fresh.yaml` and the current one list the entry. Adding an entry later
  grants an older review nothing, and removing one withdraws it.

`vh-adlc fresh` lists each file it left out under `version_only`. An invalid file is reported as
`fresh-settings-invalid` by `fresh`, `gate` and `next`, and every covered change then counts.

## Other options

| Setting | Effect |
| --- | --- |
| `implement_worktree: isolated` | Implement never claims or edits in the primary worktree. |
| `findings_document: always` | Investigate always writes a findings document. |
| `analysis_dir` | Where findings documents go; default `docs/analysis`. |

Other operations read their own settings files in `.vh-adlc/`:

| File | Operation | Reference |
| --- | --- | --- |
| `triage.yaml` | Triage, label mapping | [triage settings](../../plugins/vh-adlc/references/triage-settings.md) |
| `maintenance.yaml` | Maintenance, security settings | [maintenance settings](../../plugins/vh-adlc/references/maintenance-settings.md) |
| `audit.yaml` | Audit | [audit settings](../../plugins/vh-adlc/references/audit-settings.md) |
| `docs-drift.yaml` | Documentation drift | [docs-drift settings](../../plugins/vh-adlc/references/docs-drift-settings.md) |
| `docs-truth.md` | Documentation truth review | [docs-truth procedure](../../plugins/vh-adlc/references/docs-truth.md) |
| `projects.yaml` | Projects | [projects reference](../../plugins/vh-adlc/references/projects.md) |
| `fresh.yaml` | Freshness of reviews | [above](#leave-release-version-bumps-out-of-freshness) |
| `cleanup.yaml` | Clean | [clean reference](../../plugins/vh-adlc/references/clean.md) |
| `work-ownership.yaml` | Feature reservations | [reservation adoption](../../plugins/vh-adlc/references/authority.md#reservation-adoption) |

The [loop settings reference](../../plugins/vh-adlc/references/loop-settings.md) has every field and
its exact rules.
