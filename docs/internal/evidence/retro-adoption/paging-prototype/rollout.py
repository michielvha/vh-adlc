import json, pathlib
here = pathlib.Path(__file__).resolve().parent / "walk-codex.jsonl"
tid = next(json.loads(l)["thread_id"] for l in here.read_text().splitlines() if '"thread.started"' in l)
for log in (pathlib.Path.home() / ".codex/sessions").rglob(f"*{tid}*.jsonl"):
    for line in log.read_text().splitlines():
        r = json.loads(line); p = r.get("payload", {})
        if r.get("type") == "turn_context": print("MODEL", p.get("model"))
        if r.get("type") == "response_item" and p.get("type") in ("function_call", "custom_tool_call"):
            print("INPUT", str(p.get("arguments") or p.get("input"))[:420])
