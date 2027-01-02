# Host cleanup

`vh-adlc clean` removes what a repository's killed runs left behind on this host. It touches only
top-level `/tmp` entries that the binary's built-in globs (`go-build*`, `gopls-tempmod*`, 24 hours) or the
repository's `.vh-adlc/cleanup.yaml` match, entries inside the project's temp root, and, with their flags,
Compose projects and kind clusters that manifest names and entries beside the repository that its
`siblings` rules match. It reads the manifest from `origin`'s default
branch, so a rule counts once it is pushed there. `vh-adlc env` creates the temp root a project's own
entry points can point `TMPDIR` and `GOTMPDIR` at.

`vh-adlc clean --caches` works for the user and the host instead of a repository. It removes old entries of
the [Go build cache](#caches) and measures the caches of other tools.

On Linux the plugin's hooks run both commands [by themselves](#the-automatic-run). The procedure below is for
an agent.

## Procedure

1. Use this procedure when the user asks for cleanup or the session is blocked on space. Add
   `--siblings` when the user asks for cleanup. Add `--compose` or `--kind` only when the user requests
   the corresponding flag. A session blocked on space alone uses plain cleanup.
2. Run `vh-adlc clean --dry-run` with the authorized flags from the repository, or with `--repo <dir>`.
   Report what it would remove, what it keeps and why, and what needs a flag. If the dry run has a
   failing finding, report it and stop.
3. When the dry run answers without a failing finding, run `vh-adlc clean`. Use the same cleanup
   flags in the dry run and the applied run. Report what it removed and the space freed.
4. Run `vh-adlc clean --caches --dry-run`, and after an `answered` run `vh-adlc clean --caches`. Report the
   space freed and the largest caches. An older binary answers `usage`: say so and go on. Clean no other
   cache yourself.
5. If the session is still blocked, list the kept entries and the `unmatched` count and size for the
   user. Remove nothing by hand.

`--older-than <duration>` raises every age for one run and never lowers one.

## The automatic run

The hooks for the start of a chat and the end of a turn start a cleanup in the background when the host runs
Linux and the last look was more than an hour ago. No chat waits for it or is told about it. It runs with the lowest CPU priority and,
where `ionice` is installed, the lowest disk priority. The chat can be in
any repository.

A checkout counts when `start` or `adopt` ran there, or an item from before plugin 0.77.0 names it, and its
default branch, as last fetched, has `.vh-adlc/items.yaml`. An item that ends with its chat does not make a
checkout count, because the hook records those by itself. Nothing runs on a host without a checkout that counts.

| Command | For | Runs again |
| --- | --- | --- |
| `clean --caches` | The host | 24 hours after its last run |
| `clean` | Each checkout that counts and has `.vh-adlc/cleanup.yaml` on its default branch | 6 hours after its last run there |

After a failure, a command runs again at the next look. The applied run follows only after a dry run with exit
code 0, a valid report and the result `answered`. Both use the binary that `scripts/ensure-vh-adlc.sh --offline`
prints, so nothing is downloaded and no `vh-adlc` on `PATH` counts. Each command gets ten minutes.

`status` in [items.md](items.md#commands) shows one result for each host. The results are in
`~/.local/state/vh-adlc/items/auto-clean.json`, without the names of what went. A failure has the code of the
finding that caused it, or one of these:

| Code | Meaning |
| --- | --- |
| `no-binary` | The binary of the plugin's lock file is not on the host. Run the command that `status` shows |
| `timeout` | A command took more than ten minutes |
| `unreadable` | The answer was no valid report |
| `exit-<number>` | The command ended with that code and named no cause |

To switch it off, set `go: off` for the [Go build cache](#caches), leave `.vh-adlc/cleanup.yaml` out of a
repository for its folders, or switch off the plugin's hooks for everything.

## Caches

`vh-adlc clean --caches` takes `--dry-run` and no other option. It reads no repository and starts no other tool,
and it needs neither Git nor the host's PID namespace.

It cleans the Go build cache: the `GOCACHE` that `go env -w` saved in `~/.config/go/env`, or else
`~/.cache/go-build`. An entry goes when nobody used it for the age plus one hour. The age is 24 hours unless
`~/.config/vh-adlc/caches.yaml` on the host says otherwise:

```yaml
go: 48h
```

`go` takes an age from 24 hours, or `off`. Environment variables such as `GOCACHE` and `XDG_CONFIG_HOME` change
nothing, so a repository cannot choose the folder.

Outputs go before the files that name them, so a build that runs meanwhile finds an entry whole or builds it
again. One gap is left: a build can fail when it stores an old output again just before that output goes. It
passes when it is started again.

`data` of its report holds:

| Field | Meaning |
| --- | --- |
| `dry_run` | Whether this run only planned. |
| `entries` | How many entries of the Go build cache went, or would go. |
| `freed_bytes` | The space they free. |
| `outputs_kept` | Why every output stayed: a file that names outputs could not be read or has another form. |
| `caches` | The `name` and size in `bytes` of each cache that is there: `go`, `go-modules`, `npm`, `pnpm`, `yarn1`, `yarn`, `bun`, `uv`, `pip`, `poetry`, `cargo`, `gradle`, `maven`, `nuget`, `composer`, `ccache`, `sccache`, `swift` and `ruby`. `unreadable` marks one that could not be read in full. |

| Result | When |
| --- | --- |
| `answered` | A dry run, also when the Go cleanup is off or there is no Go cache |
| `pass` | The Go cache was cleaned, its cleanup is off, or there is none |
| `fail` | `cache-refused`: the folder is a link, another user's, in a Git worktree, the home folder or `/`, or has no `trim.txt`. `caches-invalid`: `caches.yaml` is wrong. `removal-failed`: an entry stayed, and the others went. The sizes are in the report too |
| `error` | `unsupported-platform` or `running-as-root`. Nothing was cleaned or measured |

## Reports

This is the report of `clean` without `--caches`. The binary prints one JSON report. `knowledge` is `null`, because neither command reads conventions, and
`data` holds:

| Field | Meaning |
| --- | --- |
| `dry_run` | Whether this run only planned. |
| `removed` | What went, or in a dry run what would go: `kind`, `name`, `rule`, `reason` and `bytes`. A sibling has the kind `sibling`, an entry inside an archive the kind `sibling_entry`. |
| `kept` | What a rule matched and the run kept, with its `reason`: `younger`, `in-use`, `mount-point`, `symlink`, `other-owner`, `unreadable`, `live`, `unmarked` or `removal-failed`, and for siblings also `repository`, `worktree`, `git-repository`, `not-a-directory` or `changed`. |
| `needs_flag` | Abandoned Compose projects, kind clusters and siblings left for `--compose`, `--kind` or `--siblings` (reason `needs --siblings`). |
| `unmerged` | In a dry run, what a working-tree manifest that differs from the default branch would add. An applied run never uses it. |
| `freed_bytes` | The space `removed` frees. |
| `unmatched` | The count and size of the user's top-level `/tmp` entries no rule matched. |

| Result | When | What to do |
| --- | --- | --- |
| `answered` | A dry run with no failing finding | Report the plan and apply it with the same authorized flags when the procedure allows. |
| `pass` | An applied run that removed what it planned | Report what went. |
| `fail` | `removal-failed`, `manifest-invalid`, `engine-unreachable`, `kind-unavailable`, `temp-base-refused` or `host-settings-invalid`; a dry run fails on them too | Report the finding and do not apply. |
| `error` | `unsupported-platform`, `running-as-root`, `pid-namespace` or `git-too-old`, or the code `error` when Git cannot run in the repository, such as a missing directory | Report it; nothing was read or removed. |

`manifest-missing`, `default-branch-unknown`, `manifest-unmerged`, `engine-absent` and
`siblings-unavailable` are notes. `siblings-unavailable` names why no `siblings` rule ran: a bare
repository, a main checkout that cannot be located (a linked worktree of a repository whose Git directory
is kept apart from its checkout), or a repository directly in `/tmp` or inside the temp base, where the
other rules already look. With
`engine-absent`, no Docker engine answered, so container bind mounts were not checked. A working-tree
manifest that differs from the default branch and is invalid is a `manifest-unmerged` note naming the
refusal: a dry run plans nothing from it and does not fail, because an applied run never reads it. For
`clean`, only an invalid default-branch manifest is `manifest-invalid`. `default-branch-unknown` also
covers an `origin/HEAD` that names a branch which no longer exists, and `manifest-missing` also covers a
manifest a partial clone has not fetched; that note names the
`git show origin/<branch>:.vh-adlc/cleanup.yaml` that fetches it, because `git fetch` keeps the clone's
filter. Both skip only the project rules.

## What counts as in use

An entry is in use when a process of the same user holds the entry or a path inside it, through its
`cwd`, `exe`, an open file, a mapping or a bound socket, or when a container, running or stopped,
bind-mounts the entry or a path inside it. A container that bind-mounts `/tmp` or any directory above it
marks no top-level `/tmp` entry as in use. One that bind-mounts the project's temp root or any directory
above it, the temp base included, marks no temp-root entry as in use; `-v "$TMPDIR:$TMPDIR"` once `env`
has set `TMPDIR` is one, and so is a `$HOME` mount with a temp base under `$HOME`. Only age then protects
what the container uses. A container mounting all of `/tmp` or `/` should never run on a host that uses
`clean`. Age is also the only protection against other users' processes, same-user processes whose
`/proc` entries cannot be read, and Podman bind mounts.

## When the binary cannot run

- No `vh-adlc` on `PATH`, or `clean` answered with `usage` by an older binary: say in one line that the
  binary with `clean` must be installed on `PATH`, as the installation guide's host cleanup step shows,
  and stop.
- `pid-namespace`: explain that the session's sandbox prevents `clean` from seeing the host's
  processes. A default `workspace-write` Codex session may have this restriction.
- A shell that cannot start because `/tmp` is full: use a terminal that can run the binary.
  The binary writes nothing to `/tmp`.

In either case, give the user the terminal procedure. Start with `vh-adlc clean --dry-run` in a terminal.
Use the same authorized cleanup flags in both runs, from the same repository or with the same `--repo`.
Run `vh-adlc clean` to apply only if the preview succeeds without a failing finding. If it fails, stop
and inspect the finding.

## Allow rules

One rule per harness, in user scope, lets any session run the operation without a prompt:

- Claude Code, `~/.claude/settings.json`: `"permissions": {"allow": ["Bash(vh-adlc clean *)"]}`
- Codex, `~/.codex/rules/default.rules`: `prefix_rule(pattern=["vh-adlc", "clean"], decision="allow")`

The rules also match `--compose` and `--kind`, so step 3 is what keeps those to a user's request.

## The manifest

```yaml
schema_version: 1
project: example
temp_root: {max_age: 24h}
tmp:
  - {glob: "example-run-*", max_age: 12h}
compose:
  - {project: "example-*", volumes: true}
kind:
  - {cluster: example-e2e, liveness: {kind: pid, label: example.kind-run}}
siblings:
  - {glob: "example-maintenance-*", max_age: 72h}
  - {glob: ".example-review-archive", max_age: 336h, entries: true}
```

Every glob and name needs four literal characters before its first wildcard and no path separator, and
every age is at least an hour. A Compose project goes only when the working directory of every one of
its containers is gone. A kind cluster goes only when it has marks, volumes carrying the liveness label
and `io.x-k8s.kind.cluster=<name>`, and every mark has ended.

`temp_root` counts only on the default branch: `env` creates the root from the working tree, but `clean`
ages its entries only once the rule is pushed there.

## Siblings

A `siblings` glob matches names in the folder that holds the repository's main checkout, also when
`clean` runs from a linked worktree. The binary has no built-in sibling globs, because that folder holds
other repositories and your own files. A matched entry goes once it is older than its `max_age`; with
`entries: true`, the matched folder stays and each entry inside it is aged on its own, which keeps a
review archive to its recent reviews. A glob may not be only dots.

A sibling is kept when it is the repository or holds it (`repository`), holds a registered worktree
(`worktree`), is a Git repository with a `.git` entry or a bare Git folder (`git-repository`), or for any
reason a `/tmp` entry is kept. With `entries: true`, a matched folder that is mounted, or that a process
or container holds itself, keeps everything inside it. Before removing a sibling, `clean` checks that the
entry is still the one it planned and keeps it as `changed` otherwise. A candidate holding any file or folder
the user cannot read is kept as `unreadable` and not counted; one whose removal fails partway, such as on a
root-owned file, is `removal-failed`.

Operations put their scratch, clones and retained review output under the temp root or `/tmp`, never
beside the repository, as `references/loop.md` says, so `siblings` rules are for what older runs left
there. An older binary refuses a manifest with a `siblings` section as `manifest-invalid`, which stops
its `clean` and `env`. Add the section once every host that uses the repository runs a binary that
accepts `vh-adlc clean --dry-run --siblings`; an older one answers that with `usage`.
