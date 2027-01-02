---
title: "CLI reference"
description: "The vh-adlc binary: its commands, JSON output and exit codes."
nav_order: 3
---

# CLI reference

The plugin calls the `vh-adlc` binary for document and Git checks. You normally
invoke the plugin's operations; direct CLI use is useful when inspecting a result
or integrating the checks into another tool.

The binary answers mechanical questions and prints a JSON report. It does not
edit feature documents, fetch Git refs, or run the agent workflow. Three commands
act on the host: `env` creates a project's temp root, `clean` removes what a
project's killed runs left behind, and `cockpit` serves the optional
[Session Cockpit](../get-started/installation.md#optional-session-cockpit) for a Codex chat.

## Get the binary

Download the archive for your platform from
[releases](https://github.com/michielvha/vh-adlc/releases) and
[verify it](../security/verifying-releases.md) before running it. The plugin uses
the exact binary in its lock file, which can differ from the latest release.

From a source checkout, the plugin installer prints the path to its verified binary:

```sh
VH_ADLC=$(bash plugins/vh-adlc/scripts/ensure-vh-adlc.sh)
"$VH_ADLC" --version
```

The work item commands are not in the binary. They are a script in the plugin, run with
`bun plugins/vh-adlc/scripts/items/cli.ts`; see [Work item commands](#work-item-commands).

## Commands

| Command | Question |
| --- | --- |
| `knowledge --page <path>` | Which conventions source and feature root apply? Repeat `--page` for each needed page. |
| `find --issue <number>` or `find --slug <slug>` | Is there an existing feature document? |
| `lint <doc>` | Is the document well formed? |
| `fresh <doc>` | Are its reviews current? |
| `gate <target-status> <doc>` | May the document change to this status? |
| `next <doc>` | What is the next step? |
| `review check <doc> --review <id> --returned <file>` | Were the reviewer's records stored as returned? |
| `settings read --stdin` | What value does the YAML settings file on stdin hold? |
| `env [--sh]` | Where is this project's temp root? Creates it if needed. |
| `clean [--dry-run] [--older-than <duration>] [--compose] [--kind] [--siblings]` | What did killed runs leave behind? Removes it unless `--dry-run` is given. |
| `clean --caches [--dry-run]` | How large are the caches on this host? Removes old entries of the Go build cache unless `--dry-run` is given. |
| `jobs install`, `jobs update`, `jobs uninstall`, `jobs status` and `jobs serve` | Which [agent jobs](../user-guides/agent-jobs.md) run on this host? `status` only reads; the others manage the service. |

`lint` also lists, under `data.uncovered_paths`, the repository files that Scope, Design, the criteria, the
Test Plan and Tasks name but `covers` leaves out. The list never fails the document: add the files whose
change can affect the feature. It skips directories, patterns, files cited with a line number, new
files at the repository root or without a lowercase extension, and, outside Tasks, new files under a new
top-level directory.

Every command above except `settings read`, `env`, `clean` and `jobs` requires
`--plugin-pin`, a full 40-character lowercase SHA. Those four read no
conventions, so they need no pin, ignore one if given and report `knowledge: null`.
Read the current value from [knowledge.md](../../plugins/vh-adlc/knowledge.md).
`--repo <dir>` selects the repository and defaults to the current directory.
`--offline` reads documentation from the cache only.

The pin applies only when the repository names no source of its own. A
[conventions source](../user-guides/configuring-a-repository.md#use-your-own-conventions-repository)
or pin in `AGENTS.md`, `CLAUDE.md` or `.github/copilot-instructions.md` comes first.

For example, replace the placeholders with the pin and paths for your checkout:

```sh
"$VH_ADLC" knowledge --repo <repo> --plugin-pin <sha> \
  --page conventions/feature-documents.md --page guides/humanize-prose.md
"$VH_ADLC" lint <doc> --repo <repo> --plugin-pin <sha>
"$VH_ADLC" next <doc> --repo <repo> --plugin-pin <sha>
```

Before `fresh` or `gate`, fetch the repository's default branch yourself. The
binary never fetches. `fresh` lists under `inherited` the covered files that changed only because the feature
branch merged the default branch, which leave the
[implementation review current](../concepts/reviews-and-acceptance.md#changes-merged-from-the-default-branch).
A gate checks the current document; it does not change its
status. Apply a status change only after a passing result and follow the
[feature loop](../../plugins/vh-adlc/references/loop.md).

`settings read` takes one file's bytes, puts its value in `data.value` with
mapping keys sorted, and reports `knowledge: null`. It refuses anything outside
its strict subset of YAML with `malformed`, `data: null` and one
`settings-invalid` finding. The finding gives a fixed reason and, when known, a
line number. It never holds text from the file.

## Session Cockpit

`cockpit` belongs to the separate **vh-adlc-cockpit** plugin and does not follow the report format or the exit
codes below. It takes no pin.

| Command | Does |
| --- | --- |
| `cockpit <codex://threads/ID>` | Shows the chat with that deep link, and prints the address to open. |
| `cockpit --events-dir <directory> hooks-config` | Prints the project hook definitions for live activity, for you to review. |
| `cockpit --help` | Lists the options. |

## Host cleanup

`env` and `clean` run on Linux only and report `unsupported-platform` elsewhere.
Each project declares what it owns in `.vh-adlc/cleanup.yaml`; the
[clean reference](../../plugins/vh-adlc/references/clean.md) gives the format and
every report field.

`env` reads the manifest from the working tree and creates `<temp_base>/<project>`
with mode 0700. `temp_base` defaults to `/tmp/vh-adlc-<uid>`; set another
absolute path in `host.yaml` under your user config directory
(`~/.config/vh-adlc/host.yaml` on Linux):

```yaml
temp_base: /home/me/.cache/vh-adlc-tmp
```

It may not be your home directory, a directory inside a Git work tree or a
parent of the repository. `env` reports `TMPDIR` and `GOTMPDIR` in `data`. With
`--sh` it prints two shell-quoted `export` lines instead, for a build to `eval`:

```sh
if lines=$(vh-adlc env --sh); then eval "$lines"; fi
```

On failure `env --sh` prints nothing to stdout, writes the report to stderr and
exits non-zero, and `env` creates nothing.

`clean` requires Git 2.45 or newer and refuses to run as root or outside the
initial PID namespace. It reads the manifest from `origin`'s default branch
without fetching, and always applies the built-in `go-build*` and
`gopls-tempmod*` globs, 24 hours old. `--dry-run` changes nothing and also plans
a differing working-tree manifest under `unmerged`. `--older-than` can only
raise an age. Compose projects and kind clusters change only with `--compose`
and `--kind`, and entries beside the repository that the manifest's `siblings`
rules match only with `--siblings`; without them a run lists them under
`needs_flag`. A session passes `--siblings` when you ask for cleanup. A repository
with no folder to look in, such as a bare one, gets
the note `siblings-unavailable`. An older binary refuses a manifest with a
`siblings` section, so add one only once every host runs a binary that accepts
`vh-adlc clean --dry-run --siblings`.

`clean --caches` works for the user and the host. It reads no repository, needs no Git and
starts no other tool. It removes entries of the Go build cache that were not used for 25
hours, and reports the size of that cache and of those of npm, pnpm, Yarn, Bun, uv, pip,
Poetry, Cargo, Gradle, Maven, NuGet, Composer, ccache, sccache, Swift, Ruby and Go modules. It
changes nothing in those others. `~/.config/vh-adlc/caches.yaml` on the host raises the
age of 24 hours, to which Go's own hour is added, or switches the Go cleanup off:

```yaml
go: 48h
```

`go` takes an age from 24 hours, or `off`. A wrong file gives `caches-invalid`, and a
cache folder that is not safe to clean gives `cache-refused`. `--caches` goes with
`--dry-run` only; any other option gives `usage`.

On Linux the plugin's hooks run `clean` and `clean --caches` [by themselves](../get-started/installation.md#host-cleanup).

## Output and exit codes

Commands return one JSON object with `schema_version`, `command`, `result`,
`knowledge`, `data`, and `findings`. The `--version` option prints a plain version
line, and `env --sh` prints shell lines. See the
[JSON schema](../../schema/vh-adlc.schema.json) for the full contract. When the
conventions resolved, `knowledge.conventions_repository` names the repository they came
from and `knowledge.revision` its commit.

| Exit | Result |
| --- | --- |
| `0` | `answered` or `pass` |
| `1` | `fail` |
| `2` | `usage` |
| `3` | `malformed` or `local-format` |
| `4` | `error` |
| `5` | `invalid-pin`, `missing-page`, or `unreachable` |

`local-format` means the repository uses its own feature format; the binary did
not decide the gate. Read the report's findings before continuing. A failed or
unavailable deterministic check must not be reported as a pass.

## Work item commands

These start, show and end [work items](../concepts/orchestration.md#work-items). They need Bun, Git and an authenticated `gh`.

| Command | What it does |
| --- | --- |
| `start <name> --purpose <text>` | Makes a branch, a worktree and each `--resource`, and records them. `--here` registers the present worktree |
| `finish <name>`, `finish --ready` | Ends one item, or every item that is proven finished |
| `finish <name> --into <parent>` | Ends all but the branch, which ends with the parent |
| `finish <name> --word <text>` | Ends items because somebody said so |
| `finish --archived <chat>` | Records that a Claude chat was archived |
| `set <name>` | Changes the purpose, the ending or what it waits for. `--resource` adds a resource, such as a test database, and makes it |
| `status` | Shows everything, with the last [automatic cleanup](../get-started/installation.md#host-cleanup) of each host, and changes nothing |
| `adopt --output <file>`, `adopt --from <file>` | Lists unregistered worktrees in groups, and registers what you decided |

`finish --ready`, `finish --word`, `status` and `adopt --output` take `--hosts` for all your hosts. Every command takes `--repo` and `--json`, and `--help` lists all
options. A name may have a type prefix: `start docs/setup-guide` makes that branch, for the item `docs-setup-guide`.

| Exit code | Meaning |
| --- | --- |
| 0 | Done. For `status`: everything was printed; read its last line for `clean`, `left` or `incomplete`. A failed automatic cleanup gives `left` |
| 1 | Something is left or was refused, and the output names it |
| 2 | The command could not run |

The [work items reference](../../plugins/vh-adlc/references/items.md) has every option.
