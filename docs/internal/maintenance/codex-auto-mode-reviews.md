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

## Verify from a fresh session

Start a fresh local Codex session in Auto mode, or run `codex exec --approve-for-me` with
the dashboard worktree as its working directory. Ask it to run the two literal launcher
commands separately with normal tool permissions. Expect `fetch` to print the GitHub remote
and `main -> FETCH_HEAD`, and `context` to report a main tip and `plugin.stale: false`.
Both commands should exit zero without an approval request.

Use `codex execpolicy check --rules ~/.codex/rules/vh-adlc-dashboard.rules -- <launcher> fetch`
and the same command for `context` to inspect each rule. A bare `git fetch` should have no
match in this file. An extra argument such as `<launcher> fetch --force` should fail in
the launcher before Git runs. Remove this dedicated rules file to revoke the reusable approvals,
then start a fresh session.

### vh-adlc 0.43.0 version check

When Codex 0.43.0 reports the version from Claude Code's separate installation, check whether
the Codex cache has the active-client fix. On this Mac the one-file fix came from local commit
`566382d9` (`fix(loop): use the active client for plugin version checks`). It replaced
`scripts/loop/plugin-version.ts` in the Codex 0.43.0 cache with the file from that commit.
After a plugin reinstall, rerun `context` and inspect the reported version and stale flag.

## Review launcher approval

Inspect the route at the exact review commit and use the verified binary for that plugin
version. The vh-adlc dispatcher runs a spec review against a read-only export.
Its macOS profile blocks reviewer writes to the worktree, export and Git metadata.
The configured 0.43.0 command passes `-s danger-full-access` to the Codex child
because macOS Seatbelt profiles cannot nest. The vh-adlc profile provides the review
boundary in that configuration. [Loop settings](../../../plugins/vh-adlc/references/loop-settings.md)

On 2026-11-29, Codex Auto review rejected the reusable launcher because of the child
Codex sandbox setting. It approved a one-time dispatch of the configured review at
`f43bbfd5` with the vh-adlc Seatbelt profile active. The dispatcher returned `ready`
for the exact commit and attested model `gpt-6.2-sol`. The fresh Auto session verified
the Git rules above. It did not verify a reusable reviewer rule.

Before adding a reviewer rule, obtain approval for an exact, inspected launcher that
keeps the required reviewer sandbox active. In a fresh Auto session, verify the
launcher reaches the configured reviewer without an approval request. Record a result
only when vh-adlc returns `ready` for the requested model and commit, then validate the
returned records with `vh-adlc review check`. [Review protocol](../../../plugins/vh-adlc/references/review-protocol.md)

[Codex rules reference](https://learn.chatgpt.com/docs/agent-configuration/rules)
