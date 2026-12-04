import json, pathlib
here = pathlib.Path(__file__).resolve().parent / "codex-62.jsonl"
tid = next(json.loads(l)["thread_id"] for l in here.read_text().splitlines() if '"thread.started"' in l)
for log in (pathlib.Path.home() / ".codex/sessions").rglob(f"*{tid}*.jsonl"):
    rows = [json.loads(l) for l in log.read_text().splitlines()]
    print({r["payload"].get("model") for r in rows if r.get("type") == "turn_context"})
