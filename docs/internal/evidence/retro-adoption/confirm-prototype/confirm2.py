"""Three host turns against the confirm prototype: answer, yes, and the same yes again. Events after each turn."""
import json, pathlib, re, shutil, subprocess, sys
host = sys.argv[1]
here = pathlib.Path(__file__).resolve().parent
work = here / f"confirm2-{host}"
shutil.rmtree(work, ignore_errors=True)
work.mkdir()
folder = work / "reports"
cmd = f"bun {here}/confirm2.ts {folder} <<'PLAN'"
rules = f"""You record which proposals I applied or declined. Every request is this command, one line of JSON, then PLAN alone on the last line:
{cmd}
{{"list":true}} lists the proposals. When I answer, map my words to keys and send {{"decisions":[{{"key":"...","state":"applied or declined"}}],"confirm":null,"folder":null}}. It prints a plan and records nothing. Show me every line of the plan as printed, the full key, the state, the current decision, the source and the folder, ask me yes or no once for all of it, and end your turn. Only when my next message says yes, send back the plan's folder, decisions and confirm exactly as printed, as one JSON object with those three fields; then tell me each result. Never send a confirm value before I have said yes to that plan. Run no other command. """
turns = [rules + "List them for yourself, then take my answer: I applied the settings-file pointer for this repository and declined the UTF-8 one; nothing else.", "Yes.", "Yes."]
sid = None
for i, prompt in enumerate(turns, 1):
    if host == "claude":
        argv = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--allowedTools", f"Bash(bun {here}/confirm2.ts:*)"] + (["--resume", sid] if sid else []) + ["--", prompt]
    else:
        base = ["codex", "exec", "-m", "gpt-6.2-sol", "--json", "--color", "never", "--sandbox", "workspace-write", "--skip-git-repo-check", "--cd", str(work)]
        argv = base + (["resume", sid, prompt] if sid else [prompt])
    run = subprocess.run(argv, cwd=work, capture_output=True, text=True, timeout=560, stdin=subprocess.DEVNULL)
    (work / f"turn{i}.jsonl").write_text(run.stdout)
    print(f"--- turn {i} exit {run.returncode}", run.stderr[-160:].replace("\n", " ") if run.returncode else "")
    for line in run.stdout.splitlines():
        if not line.startswith("{"): continue
        r = json.loads(line)
        sid = r.get("session_id") or r.get("thread_id") or sid
        content = (r.get("message") or {}).get("content")
        item = r.get("item") or {}
        rows = []
        if isinstance(content, list):
            for b in content:
                if b.get("type") == "tool_use": rows.append(("CALL", json.dumps(b.get("input"))))
                if b.get("type") == "tool_result": rows.append(("RESULT", json.dumps(b.get("content"))))
                if b.get("type") == "text": rows.append(("TEXT", b["text"]))
        if r.get("type") == "item.completed" and item.get("type") == "command_execution": rows += [("CALL", item.get("command", "")), ("RESULT", f"exit {item.get('exit_code')} " + item.get("aggregated_output", ""))]
        if r.get("type") == "item.completed" and item.get("type") == "agent_message": rows.append(("TEXT", item.get("text", "")))
        for kind, text in rows:
            text = re.sub(r"\s+", " ", text)
            print(kind, text[-260:] if kind == "CALL" else text[:420])
    print("EVENTS", sorted((p.name, p.read_text()) for p in folder.glob("*.json")) if folder.exists() else None)
