# Session Cockpit desktop trial

Use two disposable local chats in each app. Record both native chat IDs independently of the pane. In chat A, open the probe and check that the composer remains usable. Switch to B, reopen the probe if it closes, then reopen A by its native link or resume entry. Record whether the pane closes, rebinds, or stays pinned. Capture only the disposable chats in screenshots.

- **Claude Code.** Load the `claude-pane` fixture at local scope in each disposable session's actual workspace. Place `macos/record-claude-session.py` beside `chat-a` and `chat-b` and call it from a local `SessionStart` hook. It records the UUID and names a new unnamed fixture chat. The native `/status` command also shows the session ID. In the Desktop Code tab, run `/cockpit-pane-probe` in each chat. Compare the pane ID with its `/status` value or independent hook receipt. If you install the mod after the chat starts, run `/reload-plugins` before opening the pane. [Claude Code mod panes](https://code.claude.com/docs/en/plugins/mods/interface) · [Claude Code SessionStart hook](https://code.claude.com/docs/en/hooks#sessionstart)
- **Codex.** Serve only `codex-pane` on loopback. Use `#a` and `#b` as synthetic markers to observe native browser tab placement. For the exact-ID check, invoke **Copy chat deep link** in the active disposable chat. Validate the `codex://threads/<thread-id>` value against the independent App Server record and render that ID in a read-only fixture beside the same chat. Repeat in B, then use the native thread links to return to A and visit its fork. Verify A restores its own panel, and the fork does not inherit it. [ChatGPT desktop browser](https://learn.chatgpt.com/docs/browser) · [Codex desktop commands](https://learn.chatgpt.com/docs/app/commands)

The probe has no policy controls. Codex can operate its in-app browser, so a click in that view cannot authorize an idle action. `SessionStart` can supply a Codex session ID after the owner trusts the hook. This candidate still needs a native check that matches the exact thread ID for the session and its fork. For each host, the native trial still needs a confirmation path that the agent's available tools cannot exercise. Record the permission evidence before enabling any policy. [ChatGPT desktop browser controls](https://learn.chatgpt.com/docs/browser) · [Codex hooks](https://learn.chatgpt.com/docs/hooks)

From `tests/vh-adlc/cockpit`, stage the Claude fixture in a temporary directory before loading it. The active `plugin.json` is created only in that fixture directory.

```bash
trial_dir=$(mktemp -d)
fixture="$trial_dir/claude-pane"
mkdir -p "$fixture/.claude-plugin"
cp claude-pane/manifest.json "$fixture/.claude-plugin/plugin.json"
cp -R claude-pane/hooks "$fixture/"
```

Run `bash macos/verify-pane-ids.sh "$a_id" "$b_id" a-pane.png b-pane.png a-restored.png` on the Mac after capturing only the disposable windows. It checks the screenshots for the expected UUID and rejects one that contains the other chat's UUID. Take the expected values from native session metadata before comparing them with the panels.

## On-demand macOS screenshots

On the Mac, run `bash macos/install.sh` to build the window-only helper in `~/Applications`. Invoke the helper over the existing SSH connection and give it a private path for the PNG on the Mac. It starts no service. With the owner's authorization, run `bash macos/probe.sh request` to show the macOS Screen Recording prompt. The owner approves the helper in macOS. Run `bash macos/probe.sh status` to verify the grant before capturing. The test Mac also has `~/.local/bin/vh-adlc-desktop-probe` installed as a shortcut for `bash macos/probe.sh`. [Apple Screen Recording settings](https://support.apple.com/en-euro/guide/mac-help/mchld6aa7d23/27/mac/27)

Re-running the installer with the same sources keeps the installed app and its signature. An explicit `--replace` keeps a backup of the old app and installs the new build. macOS may keep the previous signature in the Screen Recording entry even if the toggle is on. If the system log reports a code requirement mismatch, remove only the Desktop Probe entry and approve the installed build again.

Run the following on the Mac with the disposable window visible. Keep screenshots in a private temporary directory and retrieve them over SSH if needed. The helper requires an exact title beginning with `Session Cockpit probe ` and rejects ambiguous matches. Use `com.anthropic.claudefordesktop` for a named Claude test window.

```bash
evidence_dir=$(mktemp -d)
bash macos/probe.sh capture com.openai.codex 'Session Cockpit probe A' "$evidence_dir/codex-a.png"
```

To remove the helper, revoke its Screen Recording permission in macOS and remove its bundle from `~/Applications`. Remove `~/.local/bin/vh-adlc-desktop-probe` if the shortcut is installed.

## Evidence from December 12, 2026

- The Bun check passed using mock Claude sessions A, B and A. It caught an injected defect that rendered the first session ID for every chat. Claude Code CLI 2.1.332 validated the fixture and its desktop render test harness drew A, B and A with synthetic `session.id` responses.
- Chromium 156 on Fedora rendered Codex fixture markers A and B and the unavailable state for an unknown marker.
- On the MacBook, ChatGPT `26.1123.92249` bundled Codex CLI `0.173.0-alpha.4.1`. App Server created two persistent, empty threads in separate test projects. The native app's **Copy chat deep link** returned the exact App Server thread IDs for A, B and A's fork. I used the IDs from that action to open read-only pages beside the corresponding composers. A reopened with its own ID, and B's ID stayed out of its panel. This qualifies the manual launch route. Automatic discovery through a trusted host hook still needs proof.
- While the desktop held A, a second App Server could read both IDs but reported `notLoaded` for both. It rejected `thread/resume` for A because the thread already had an active writer. A standalone server read cannot identify the active desktop chat.
- The bundled App Server created a fork of disposable chat A without a model turn. Reading the original and fork from a fresh server returned distinct `thread.id` values. On this build, `sessionId` equaled `thread.id` on both chats, and the fork's `forkedFromId` named the original. Switching the native desktop from A to the fork hid A's panel. Use each chat's own `thread.id` for the desktop binding check.
- Claude `19.9903.1` ran engine `2.1.345` in a native local Code session. A started in a host-generated scratch workspace after the requested folder was omitted. Installing the probe only in that scratch workspace and running `/reload-plugins` made the command available. A's native pane showed the UUID from `/status`. I selected and trusted only the inspected disposable `chat-b` folder for B. B's pane showed the independently recorded `SessionStart` UUID. Returning to A restored its own UUID and excluded B's.
- Claude Code CLI `2.1.332` also ran the receipt hook with `--init-only` in an isolated configuration and wrote a fixture UUID without a model turn. Its desktop handoff requested a CLI sign-in. The live trial used the native app instead.
- Desktop Probe captured the named windows over SSH. Re-running the installer retained its granted permission. The helper rejected Finder and an absent test window with the grant active and wrote neither PNG. Cropped or redacted screenshots were kept locally.
- Neither app demonstrated an owner-only control for idle policies. Codex's browser and Claude's disposable workspace dialog responded to agent-driven UI actions. The workspace trust click authorized only the inspected test files. Treat the live panel routes as read-only and leave Keep warm and Compact when idle unavailable until an owner-only flow passes its own proof.

## Observe fixture verification

From the repository root, run `bun test tests/vh-adlc/cockpit`. The Observe fixture uses a fixed clock and two synthetic chats. It checks missing, expired and foreign bindings, removes disconnected agents and keeps metric sources, age and confidence visible.

With the site's locked Playwright dependencies and browser binaries installed, run `node tests/vh-adlc/cockpit/observe-browser.mjs`. The script starts and closes its own loopback server and exercises both Chromium and Firefox at 320 by 568 and 960 by 800. It uses keyboard controls to switch and reconnect, checks expiry and overflow, and fails on browser errors. On a second page in the dark theme it checks that a new snapshot updates the pane in place, keeping keyboard focus and the position of every row. It also loads the Codex page against a snapshot endpoint that never answers and checks that the pane stops after six requests with a notice; that step takes about 40 seconds per browser. Set `COCKPIT_BROWSER_ARTIFACTS` to an output directory to keep screenshots. The chat controls are part of the fixture. The desktop trials use native chat controls.

To run the Claude Observe marketplace package through the installed mod test runner, stage it in a temporary directory from the repository root.

```bash
trial_dir=$(mktemp -d)
cp -R plugins/vh-adlc-cockpit/claude/. "$trial_dir/"
cp tests/vh-adlc/cockpit/claude-observe.fixture.ts "$trial_dir/observe.test.ts"
claude plugin test "$trial_dir"
```

The test runner supplies synthetic host data and draws the desktop render surface. It checks telemetry, child activity and a chat switch during a read. The live desktop journey also checks that the composer stays available.

The Codex launcher accepts the exact link from **Copy chat deep link**. It verifies the thread with the installed App Server and prints a short-lived URL for the in-app browser. The panel is pinned to that thread. An App Server that only reads the stored thread leaves live activity unavailable.

To check the launcher using two disposable native threads, build it from the repository root and pass their independently observed IDs to the browser check. The check opens and stops both launcher processes.

```bash
trial_dir=$(mktemp -d)
go build -o "$trial_dir/codex-observe" ./plugins/vh-adlc-cockpit/cmd/codex-observe
node tests/vh-adlc/cockpit/codex-launch.mjs "$trial_dir/codex-observe" "$codex_cli" "$thread_a" "$thread_b"
```

The browser check injects hook metadata for each disposable thread through the recorder process. It verifies running, permission wait, completion, and reload, while a second thread's event stays out of the selected pane. These events exercise the renderer and recorder. The native trial must still observe hooks emitted by the desktop session.

For the native hook trial, generate the hook definitions in a new disposable project's `.codex/hooks.json`. Use the same short, private event directory for the hooks and the manually opened launcher.

```bash
project=$(mktemp -d /tmp/vh-cockpit-project.XXXXXXXX)
events=$(mktemp -d /tmp/vh-cp.XXXXXXXX)
git -C "$project" init -q
mkdir "$project/.codex"
node tests/vh-adlc/cockpit/codex-hook-config.mjs "$trial_dir/codex-observe" "$events" > "$project/.codex/hooks.json"
"$trial_dir/codex-observe" -codex "$codex_cli" -events-dir "$events" "$native_chat_link"
```

The Codex hook review shows the exact recorder command before any hook runs. The recorder forwards session and child identifiers, model names, and activity to the open panel over a private local socket. When the panel closes, the launcher removes the socket. The recorder keeps no event history. Permission requests without a host-provided child identifier supply only root activity.

After the owner approves the disposable project's hooks, `codex-live-trial.py` can verify one live child through the bundled App Server while the desktop is locked. Use a disposable thread with a name beginning with `Session Cockpit probe ` and a matching project folder. The script starts one read-only test turn and reports only observed states and receipt counts. With `--permission-wait`, it selects client review and declines the fixture's command request.

```bash
python3 tests/vh-adlc/cockpit/codex-live-trial.py \
  --launcher "$trial_dir/codex-observe" --codex "$codex_cli" \
  --events "$events" --project "$project" --thread "$thread_id"
```

## Live Observe evidence from December 13, 2026

The desktop trials used ChatGPT `26.1123.92249` with Codex `0.173.0-alpha.4.1` and Claude `19.9903.1` with its Code engine `2.1.345`. Both ran in named, disposable local chats. The Claude adapter was loaded from the workspace-local test marketplace.

- **Codex.** Open a viewer from each test chat's **Copy chat deep link**. Use the same private event directory in both viewers and in the approved fixture hooks. Ask the first chat to spawn one worker that returns a phrase without tools. Its panel showed the child running and completing. The second chat opened with an empty agent tree. Set only that test chat to **Ask for approval**, then ask one child to request permission through `exec_command` for exactly `/usr/bin/true`. With the card open, the panel showed **Waiting for permission** on the child row. Deny the request and verify that the child finishes. The bundled App Server trial also exercised the request and denial with a recorded native spawn receipt. The Chromium check verifies that a 420-pixel-wide view shows the live child without scrolling and preserves the exact thread and child status on reload.
- **Claude.** Within the test project, create two local Code sessions. Open `/session-cockpit` from the native command picker in both. In the first, ask one general-purpose child to return a short phrase without tools. The native pane showed the child running and completing. The second pane opened with a different ID and an empty child tree. In the disposable project's local settings, add `Bash(/usr/bin/true)` to `permissions.ask`. Ask a single child to request that command and leave the approval card open long enough to verify **Waiting for permission**. Deny the fixture request and verify **Stopped**. Return to the first chat, then close and reopen the pane in the second chat. `macos/verify-pane-ids.sh` matched both captured panes to independent session IDs through the switch and reconnect. At a window size of 780 by 700, the session ID, status and composer stayed visible. The native pane distinguished estimated cache expiry, stale readings, and unavailable values.

The standalone Codex viewer can verify its thread and display live hook metadata while connected. The installed Codex build did not expose context usage, cache counts, cache expiry, or plan windows to this viewer. Those rows display **Unavailable**. A new launcher connection starts with an empty activity history. Observe remains selected on both hosts.

## Keep warm qualification

Codex App Server `0.173.0-alpha.4.1` exposes cache counters in `thread/tokenUsage/updated`. The current viewer has no authoritative expiry or verified same-prefix renewal control. Claude Code documents that a model fork can reuse the most recent request prefix, preserve the tool definitions, and bill through the session's provider. Its result exposes the fork's usage. An authoritative expiry and a same-prefix renewal receipt for the active desktop chat remain unverified. Keep warm shows the applicable requirement in each viewer and stays unavailable. [Codex App Server](https://learn.chatgpt.com/docs/app-server) · [Claude Code mod API](https://code.claude.com/docs/en/plugins/mods/api#call-a-model)

The policy code and its tests are on the branch `feat/session-cockpit-idle-policies` and are not part of the merged plugin ([#338](https://github.com/michielvha/vh-adlc/issues/338)). There, `go test ./plugins/vh-adlc-cockpit/internal/policy` uses a controlled clock and a fixture adapter to test the lead window, activity and budget holds, full-prefix hits, bounded suffix writes, and rejection of renewals with tool use, workspace access, or a new turn.

## Compaction qualification

The manual Codex trial used the bundled App Server to compact a new disposable chat. It observed one native completion after the immediate acknowledgement, reopened the exact thread, recovered the checkpoint from its original history, and verified the pending item, owner decision, and next verification in the resumed reply. The test recorded request token counts rather than before-and-after active context. [Codex App Server](https://learn.chatgpt.com/docs/app-server#trigger-thread-compaction)

```bash
python3 tests/vh-adlc/cockpit/codex-compact-trial.py --codex "$codex_cli" --project "$project"
```

The earlier Claude Code `2.1.332` manual trial preserved the same session and passed its continuation check. The desktop panes direct the owner to the native `/compact` command. The Codex request schema accepts a thread ID without an explicit compare-and-dispatch condition. For Claude Code, the desktop adapter still needs verified owner consent, lifecycle revocation, and a native interlock for automatic compaction. The controller fixture checks each trigger, skips a missed cache window, and separates native completion, recoverable history, and a measured context reduction. [Claude Code trial](https://github.com/michielvha/vh-adlc/blob/4bd834093a012cd61efb792b63be5dbe34374eb6/docs/internal/analysis/session-resume-cache-trial.md#claude-code) · [Claude Code commands](https://code.claude.com/docs/en/commands) · [Codex commands](https://learn.chatgpt.com/docs/developer-commands)

## Matched usage

`codex-compact-trial.py --compare` used the same fixture in disposable Codex threads. Both 10-second return cases preserved the checkpoint. Observe used 33,334 reported tokens and returned a useful result in 3.012 seconds. Manual compaction and return used 70,268 reported tokens, including 36,873 for compaction, and returned a useful result in 7.628 seconds. The no-return case used 36,868 reported tokens for compaction. The figures exclude the common seed. Each row is one observation. The [earlier Claude and Codex trial](https://github.com/michielvha/vh-adlc/blob/4bd834093a012cd61efb792b63be5dbe34374eb6/docs/internal/analysis/session-resume-cache-trial.md) also tested longer waits.

These are diagnostic token counts. The trial had no attributable quota or billed-usage meter, so it leaves the policy unavailable. The comparison fixture includes preparation in total usage, requires a valid continuation, and checks each governing meter when a plan and billing both apply.

## Optional package verification

The Codex CLI installed the optional plugin in a disposable profile with networking disabled. It replaced the local package with a version-bumped fixture, rolled back to version 0.1.0, and removed the cockpit. The core vh-adlc plugin remained enabled. The native Claude CLI installed version 0.1.0 from a project-local marketplace, upgraded to a version-bumped fixture, removed it, and reinstalled version 0.1.0. For the 0.1.1 candidate, the Mac Codex CLI installed and removed the package in a disposable profile. Its cached manifest and skill matched the marketplace source. The Claude CLI upgraded the workspace-local test install to 0.1.1, and the exact package passed the native mod tests.

GoReleaser built the Linux and macOS archives for amd64 and arm64, including a rebuild from the 0.1.1 package source. All four passed checksum and signature verification with a test-only key. The extracted Linux binary showed cockpit help and returned the expected core `vh-adlc next` result. The earlier signed Linux smoke fixture also generated all eight recorder hook definitions. On macOS, the built core binary opened the read-only viewer for two disposable thread IDs and passed the Chromium reconnect fixture.

In Codex desktop, open the disposable repository's local marketplace entry, then check for the installed Session Cockpit skill in the chat's composer. The app server reported the package installed and enabled for the test project. The installed skill appeared in the native picker. Following its launch instructions opened the rebuilt viewer alongside the composer, pinned to the independently recorded thread ID.

The original Claude package also exposed the Codex launcher skill in the Claude picker. Version 0.1.1 gives Claude a separate package root. The test chat that was already open picked up the corrected package on reload but still lacked the command. A fresh local Code session in the same disposable project showed the native `/session-cockpit` command, opened the installed pane beside its composer, and displayed the exact session ID from the independent startup receipt. The pane showed Observe selected, both automatic policies unavailable, and native `/compact` guidance.

The 0.1.2 package adds the portable manifest schema and names the policies and manual `/compact` route in both the launcher help and the Codex skill. The help regression checks failed before the wording fix and passed afterward. In a networking-disabled profile, Codex CLI 0.167.2 reported the earlier package as `local` and reported `0.1.2` after the upgrade. The cached skill matched the source, and removal deleted that cached version.

After review R-4, both panes show the Session Cockpit checks as the source of the policy decision and report its snapshot age. The browser check displays a one-second-old decision and hides it when the chat binding changes. The Mac Claude mod test checks the source and age in the pane and their absence during a chat switch.
