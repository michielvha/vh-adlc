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

With the site's locked Playwright dependencies and browser binaries installed, run `node tests/vh-adlc/cockpit/observe-browser.mjs`. The script starts and closes its own loopback server and exercises both Chromium and Firefox at 320 by 568 and 960 by 800. It uses keyboard controls to switch and reconnect, checks expiry and overflow, and fails on browser errors. Set `COCKPIT_BROWSER_ARTIFACTS` to an output directory to keep screenshots. The chat controls are part of the fixture. The desktop trials use native chat controls.
