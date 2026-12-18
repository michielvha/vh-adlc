---
name: session-cockpit
description: Open the read-only Session Cockpit beside the current Codex chat using its native deep link.
---

# Open the Session Cockpit

Use the current chat's **Copy chat deep link** command. Use the exact `codex://threads/…` link, including after a fork or a reconnect.

Run `vh-adlc cockpit --help` with the signed vh-adlc release binary to check that it supports the cockpit. Start `vh-adlc cockpit 'codex://threads/…'` with the copied link. Pass `--codex /path/to/codex` before the link if the installed CLI needs an explicit path.

Open the printed loopback address in Codex's built-in Browser beside the same chat. Keep its temporary read credential in that browser. Stop the launcher when you close the cockpit. The panel stays pinned to its chosen thread, and a fresh launch binds a different chat.

Observe is the read-only default. Fields without a verified host reading show as unavailable. Keep warm renews the existing cached prompt prefix. Compact when idle summarizes the idle chat to use less context on resume. Both automatic policies are unavailable. Run `/compact` in the active chat for manual compaction.

For live activity, first create a private event directory and generate the proposed project hook configuration.

```bash
cockpit_events=$(mktemp -d /tmp/vh-cp-events.XXXXXXXX)
vh-adlc cockpit --events-dir "$cockpit_events" hooks-config
```

Ask the owner to review the recorder command. Add the definitions under `hooks` in the project's `.codex/hooks.json`, preserving existing entries. Use `--events-dir "$cockpit_events"` before the chat link when starting the viewer. The owner reviews the project's hooks in Codex before the recorder runs.
