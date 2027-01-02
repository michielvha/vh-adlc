import json
import os
import sys
from pathlib import Path
from uuid import UUID


def main() -> None:
    root = Path(__file__).resolve().parent
    event = json.load(sys.stdin)
    cwd = Path(event["cwd"]).resolve()
    if event.get("hook_event_name") != "SessionStart":
        return
    if cwd.parent != root or cwd.name not in {"chat-a", "chat-b"}:
        return

    session_id = str(UUID(event["session_id"]))
    os.umask(0o077)
    (root / f"claude-{cwd.name}.id").write_text(f"{session_id}\n", encoding="utf-8")
    if event.get("source") == "startup" and not event.get("session_title"):
        fixture = cwd.name[-1].upper()
        print(json.dumps({
            "hookSpecificOutput": {
                "hookEventName": "SessionStart",
                "sessionTitle": f"Session Cockpit probe Claude {fixture}",
            },
        }))


if __name__ == "__main__":
    main()
