# Contributing

Bug reports and pull requests are welcome. For a bug, include the client and
version, installed plugin version, command or operation, and steps to reproduce.
Keep credentials and private repository details out of reports.

## Work locally

Read [AGENTS.md](AGENTS.md) and its pinned conventions before changing the project.
Use a separate branch and worktree when another session is using the checkout:

```sh
git worktree add -b docs/my-change ../vh-adlc-my-change origin/main
```

Choose a branch name that describes your work. Preserve other sessions' changes
and check [existing feature documents](docs/specs/) before starting a feature.

## Project layout

| Path | Contents |
| --- | --- |
| `cmd/vh-adlc/`, `internal/` | Go binary and its tests. |
| `plugins/remote-gui/` | Independent Go runtime, source build helper and remote-access skill. |
| `plugins/paseo-hosts/` | Independent Go CLI, source build helper and the skill for Paseo servers and clients. |
| `plugins/vh-adlc/` | Shared skills, reviewer, workflow references, and binary lock. |
| `plugins/github-app-registration/` | GitHub App registration plugin and Bun scripts. |
| `.agents/plugins/`, `.claude-plugin/` | Native marketplace catalogs. |
| `docs/` | User documentation, maintainer guides, and feature documents. |
| `site/` | The documentation website: landing page and the published `docs/` guides, built with vhcopress. |
| `tests/vh-adlc/` | Package checks, scenario fixtures, and host evidence. |

Auth-refresh is a separate component. Make its implementation changes in
[its repository](https://github.com/michielvha/auth-refresh).

## Checks

For Go changes, use the toolchain in [go.mod](go.mod) and golangci-lint v2.15.0:

```sh
go test ./...
go vet ./...
golangci-lint config verify
golangci-lint run
go mod tidy -diff
```

For the vh-adlc package, run:

```sh
bun test tests/vh-adlc --parallel --timeout 60000
```

`--parallel` runs the test files in separate processes, one per CPU core, in no
fixed order. On a machine that other work already loads, give a smaller count, such as
`--parallel=4`: some tests time child processes and fail when every core is
oversubscribed.

`--timeout 60000` matches CI. Many tests build Git repositories and run the
plugin's commands, and on a busy machine they take longer than Bun's 5-second
default. Bun 1.4 does not read either setting from `bunfig.toml`, so both stay on
the command line.

The suite needs `go` on `PATH` and network access to GitHub, because the fixture
builder fetches the pinned shared docs. Name a directory or file instead of
`tests/vh-adlc` to run part of the suite.

For the GitHub App registration scripts, run:

```sh
bun test --cwd plugins/github-app-registration/skills/github-app-registration/scripts
```

For the documentation website, see [site/README.md](site/README.md):

```sh
cd site && bun install --frozen-lockfile && bun run verify
```

Documentation changes should keep relative links working and commands consistent
with the source. Keep installation steps in the [installation guide](docs/get-started/installation.md),
host claims in [compatibility](docs/reference/compatibility.md), and the README short.
Host support needs a recorded scenario run; passing unit tests alone does not
establish it.

CI runs on pull requests, not on branch pushes. To have a branch checked before it is ready,
open a draft PR. CI checks the exact head commit of the PR, and does not start while the
PR conflicts with `main`. Marking the draft ready starts no new run: the checks on its head
commit count.

Describe the change and the checks you ran in your PR. Maintainers can find the
release process in [publishing releases](docs/internal/releasing.md).

For remote-gui, run the Go checks above from `plugins/remote-gui/`, including
`go test -race ./...`, then run `bun test tests/remote-gui` from the repository root.
Its optional headed-browser and clipboard-helper tests use only existing host
dependencies and fresh profiles with `REMOTE_GUI_BROWSER_E2E=1`, and the viewer
tests run with `REMOTE_GUI_VIEWER_E2E=1`, as described in `tests/remote-gui/README.md`. See the [plugin setup](plugins/remote-gui/README.md).

For paseo-hosts, run the same Go checks from `plugins/paseo-hosts/`, including
`go test -race ./...`, then run `bun test tests/paseo-hosts` from the repository root.
The PowerShell snippet tests need `pwsh` on `PATH` and skip without it. See the
[plugin README](plugins/paseo-hosts/README.md).
