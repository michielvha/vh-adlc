# Codex Auto mode for dashboard review on macOS

The dashboard worktree uses a command route from [its loop settings](../../../.vh-adlc/loop.yaml).
Codex Auto mode needs access to update the shared Git directory during fetch. The review dispatcher
also needs a process outside the controller's Seatbelt sandbox so it can start its own reviewer
profile. Those are two separate approvals.

## One-time Git setup

1. Confirm the owning worktree, branch, common Git directory and resolved `origin` URL.
   The example uses `prototype/workstream-page` and the remote's `main` branch.
2. Save the launcher below as a local file. Fill in the account, remote owner and installed Codex
   plugin path. Review the file and install it with mode `700` at
   `<common Git directory>/vh-adlc-dashboard-git`. Keep this executable in the protected Git
   directory so a worktree edit cannot change an approved command.

```sh
#!/bin/sh -p
set -eu

owner_home=/Users/your-account
repo="$owner_home/code/vh-adlc/.claude/worktrees/investigate-orchestration-queue"
common_git_dir="$owner_home/code/vh-adlc/.git"
plugin="$owner_home/.codex/plugins/cache/vhco-tools/vh-adlc/0.43.0"
remote=https://github.com/OWNER/vh-adlc.git

fail() {
    /usr/bin/printf '%s\n' "$*" >&2
    exit 2
}

case "$#" in
    1) case "$1" in fetch|context) ;; *) fail "Expected fetch or context." ;; esac ;;
    *) fail "Expected fetch or context." ;;
esac

cd /
clean_env() {
    /usr/bin/env -i HOME="$owner_home" CODEX_HOME="$owner_home/.codex" \
        PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin \
        LANG=en_US.UTF-8 XDG_CONFIG_HOME=/var/empty GIT_NO_REPLACE_OBJECTS=1 \
        GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null \
        GIT_TERMINAL_PROMPT=0 CODEX_SESSION_ID=vh-adlc-codex-launcher "$@"
}
git_repo() {
    clean_env /usr/bin/git -C "$repo" "$@"
}
loop() {
    clean_env /opt/homebrew/bin/bun --no-env-file --no-install "$plugin/scripts/loop/cli.ts" "$@"
}

[ "$(git_repo rev-parse --show-toplevel)" = "$repo" ] || fail "Unexpected worktree."
[ "$(git_repo rev-parse --path-format=absolute --git-common-dir)" = "$common_git_dir" ] || fail "Unexpected Git directory."
[ "$(git_repo symbolic-ref --short HEAD)" = prototype/workstream-page ] || fail "Unexpected branch."
[ "$(git_repo remote get-url --all origin)" = "$remote" ] || fail "Unexpected origin remote."
[ "$(git_repo config --get-all remote.origin.fetch)" = '+refs/heads/*:refs/remotes/origin/*' ] || fail "Unexpected origin fetch refspec."

case "$1" in
    fetch) git_repo fetch --no-tags origin main ;;
    context) loop context --repo "$repo" --default-branch main ;;
esac
```

3. In Codex, request approval for the literal absolute launcher path with `fetch`, then
   with `context`. The context check performs its own fetch. After both commands succeed,
   save the following rules in `~/.codex/rules/vh-adlc-dashboard.rules`, using your
   actual absolute launcher path. The rules match prefixes and the launcher rejects extra arguments.

```python
# The launcher fixes the worktree and remote and rejects additional arguments.
prefix_rule(
    pattern=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-git", "fetch"],
    decision="allow",
    justification="Fetch only origin/main for the vh-adlc dashboard worktree",
)
prefix_rule(
    pattern=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-git", "context"],
    decision="allow",
    justification="Check the dashboard worktree's pinned vh-adlc context and fetch only origin/main",
)
```

## vh-adlc 0.43.0 version check

When vh-adlc 0.43.0 in Codex reports the version from Claude Code's separate installation,
check whether the Codex cache has the active-client fix. On this Mac the one-file fix came from local commit
`566382d9` (`fix(loop): use the active client for plugin version checks`). It replaced
`scripts/loop/plugin-version.ts` in the Codex 0.43.0 cache with the file from that commit.
After a plugin reinstall, rerun `context` and inspect the reported version and stale flag.

## One-time reviewer setup

The macOS dispatcher starts vh-adlc's Seatbelt profile before it launches the reviewer.
The profile denies writes to the worktree, export and Git metadata. The configured route
passes `-s danger-full-access` to the Codex child because macOS Seatbelt profiles cannot
nest. The review stays `pending` if the dispatcher cannot start the required boundary.
[Loop settings](../../../plugins/vh-adlc/references/loop-settings.md)

1. Inspect the committed `.vh-adlc/loop.yaml` at the review target and the installed
   plugin. The example below pins the reviewed dashboard policy and the 0.43.0 files
   with the active-client fix. It accepts a full commit reachable from the dashboard branch
   and always dispatches a spec review for `docs/specs/workstream-gui.md`.
2. Adjust the paths and remote owner. Review the script before installing it with mode
   `700` as `<common Git directory>/vh-adlc-dashboard-review`. If the policy or plugin
   changes, inspect the new code and policy before approving an updated launcher.

```sh
#!/bin/sh -p
set -eu

owner_home=/Users/your-account
repo="$owner_home/code/vh-adlc/.claude/worktrees/investigate-orchestration-queue"
common_git_dir="$owner_home/code/vh-adlc/.git"
plugin="$owner_home/.codex/plugins/cache/vhco-tools/vh-adlc/0.43.0"
binary="$owner_home/Library/Caches/vh-adlc/bin/0.49.0/darwin_arm64/vh-adlc"
pin=1fbe501bb9cee3e672fbe698c968fe36d8919f4d
remote=https://github.com/OWNER/vh-adlc.git
document=docs/specs/workstream-gui.md
plugin_sha=9942a432405ef56c191d4659b84b4aeba3b66b5c3f49b8cacf05f3a0cd3f24e3
policy_sha=9206a4b0dc862eb8f192d2fb6e78977d8070c6f5b6d452831792ea0e2947961f

fail() {
    /usr/bin/printf '%s\n' "$*" >&2
    exit 2
}

[ "$#" -eq 2 ] && [ "$1" = spec-review ] || fail "Expected spec-review COMMIT."
commit=$2
[ "${#commit}" -eq 40 ] || fail "Use a full 40-character Git commit."
case "$commit" in *[!0-9a-f]*) fail "Use a lowercase Git commit." ;; esac

cd /
clean_env() {
    /usr/bin/env -i HOME="$owner_home" CODEX_HOME="$owner_home/.codex" \
        PATH=/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin \
        LANG=en_US.UTF-8 XDG_CONFIG_HOME=/var/empty GIT_NO_REPLACE_OBJECTS=1 \
        GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/dev/null \
        GIT_TERMINAL_PROMPT=0 CODEX_SESSION_ID=vh-adlc-codex-launcher "$@"
}
git_repo() {
    clean_env /usr/bin/git -C "$repo" "$@"
}
repo_check() {
    [ "$(git_repo rev-parse --show-toplevel)" = "$repo" ] || fail "Unexpected worktree."
    [ "$(git_repo rev-parse --path-format=absolute --git-common-dir)" = "$common_git_dir" ] || fail "Unexpected Git directory."
    [ "$(git_repo symbolic-ref --short HEAD)" = prototype/workstream-page ] || fail "Unexpected branch."
    [ "$(git_repo remote get-url --all origin)" = "$remote" ] || fail "Unexpected origin remote."
    [ "$(git_repo rev-parse --verify "$commit^{commit}")" = "$commit" ] || fail "Unknown review commit."
    git_repo merge-base --is-ancestor "$commit" HEAD || fail "Review commit is outside this branch."
    git_repo cat-file -e "$commit:$document" || fail "The dashboard spec is missing at the review commit."
    policy_hash=$(git_repo show "$commit:.vh-adlc/loop.yaml" | /usr/bin/shasum -a 256)
    [ "${policy_hash%% *}" = "$policy_sha" ] || fail "Review policy changed. Recheck the launcher approval."
}

plugin_manifest() (
    cd "$plugin"
    [ ! -L scripts ] && [ ! -L agents ] || exit 2
    [ -z "$(/usr/bin/find scripts agents -type l -print -quit)" ] || exit 2
    export LC_ALL=C
    /usr/bin/find scripts agents -type f -print0 | /usr/bin/sort -z | /usr/bin/xargs -0 /usr/bin/shasum -a 256
    /usr/bin/shasum -a 256 plugin.json vh-adlc.lock.json
)

repo_check
manifest=$(plugin_manifest) || fail "Could not verify the pinned plugin files."
plugin_hash=$(/usr/bin/printf '%s\n' "$manifest" | /usr/bin/shasum -a 256)
[ "${plugin_hash%% *}" = "$plugin_sha" ] || fail "Plugin files changed. Recheck the launcher approval."
verified_binary=$(clean_env /bin/bash "$plugin/scripts/ensure-vh-adlc.sh" --offline)
[ "$verified_binary" = "$binary" ] || fail "Unexpected reviewer binary."

# The dispatcher fails closed unless it can start vh-adlc's macOS Seatbelt profile.
clean_env /opt/homebrew/bin/bun --no-env-file --no-install "$plugin/scripts/loop/cli.ts" review \
    --repo "$repo" --document "$document" --commit "$commit" --kind spec \
    --docs-revision "$pin" --binary "$binary" --plugin-pin "$pin"
```

3. In Ask for approval mode, request approval for the launcher and the rule below.
   Save the approved rule in `~/.codex/rules/vh-adlc-dashboard-review.rules`, replacing
   the example path with the actual absolute launcher path. The rule matches only
   `spec-review` through that launcher. The launcher checks the branch, remote,
   document, commit, policy, plugin files and locked binary before dispatch.

```python
# The launcher enforces the dashboard worktree, document, commit, and policy.
prefix_rule(
    pattern=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-review", "spec-review"],
    decision="allow",
    justification="Run only the pinned dashboard spec reviewer with vh-adlc's macOS Seatbelt profile",
    match=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-review spec-review f43bbfd53cfb14c622d11268358d24e4675dbfe0"],
    not_match=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-review implementation-review f43bbfd53cfb14c622d11268358d24e4675dbfe0", "bun scripts/loop/cli.ts review"],
)
```

## Verify from a fresh Auto session

Start a fresh local Codex session in Auto mode, or run `codex exec --approve-for-me`
with the dashboard worktree as its working directory. Ask it to run each literal
absolute launcher command in a separate tool call with default tool permissions.

| Launcher arguments | Expected result |
| --- | --- |
| `vh-adlc-dashboard-git fetch` | Git reports `main -> FETCH_HEAD`. |
| `vh-adlc-dashboard-git context` | The context reports the main tip and `plugin.stale: false`. |
| `vh-adlc-dashboard-review spec-review <full commit SHA>` | vh-adlc reports `ready` with the exact target and attested model. |

All three commands should exit zero without an approval request in the fresh session.
Keep the literal launcher invocation free of redirection and shell wrappers so Codex can
match the rule. Keep the owning worktree's HEAD, index, refs and files fixed
until the dispatcher finishes. Run verification in a separate clone during
the review. For a regular review, store the records against the exact commit and run
`vh-adlc review check`. A launch-only verification leaves the Review Log alone.
[Review protocol](../../../plugins/vh-adlc/references/review-protocol.md)

Use `codex execpolicy check --rules <rules file> -- <absolute launcher> <arguments>`
to inspect a match. Bare Git and Bun commands should have no match in these files.
The review launcher rejects additional arguments and commits outside the branch.
To revoke a grant, remove its dedicated rules file and start a fresh Codex session.

On 2026-11-30, a fresh local Auto session ran all three commands with exit code zero
and no approval requests. The reviewer returned `ready` for `f43bbfd5` with
`gpt-6.2-sol` attested. The control run inside the controller's sandbox returned
`pending` because it could not start the macOS boundary.

[Codex rules reference](https://learn.chatgpt.com/docs/agent-configuration/rules)

## Implementation review

Install a separate copy of the reviewer launcher as
`<common Git directory>/vh-adlc-dashboard-implementation-review` with mode
`700`. Change the accepted command from `spec-review` to
`implementation-review` in the argument check and its error message. Change
the dispatcher argument from `--kind spec` to `--kind implementation`.
Keep the same worktree, document, commit, policy, plugin and binary checks.
The dispatcher starts the implementation reviewer in its private clone
under vh-adlc's macOS Seatbelt profile.

Approve that exact launcher separately. Save its rule in
`~/.codex/rules/vh-adlc-dashboard-implementation-review.rules`, replacing the
example path with the actual launcher path.

```python
prefix_rule(
    pattern=["/Users/your-account/code/vh-adlc/.git/vh-adlc-dashboard-implementation-review", "implementation-review"],
    decision="allow",
    justification="Run only the pinned dashboard implementation reviewer with vh-adlc's macOS Seatbelt profile",
)
```

In a fresh Auto session, run the literal absolute launcher command with
`implementation-review <full commit SHA>`. Verify that the result names the
target commit and attested model. Record the returned criterion records
verbatim and verify them with `vh-adlc review check`. Keep open rehearsals and
criteria visible in the spec.
