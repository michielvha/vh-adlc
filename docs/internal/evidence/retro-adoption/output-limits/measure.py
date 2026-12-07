"""Run one host once; compare what its session log says the model received with what the script printed."""
import json, os, re, subprocess, sys, pathlib
host = sys.argv[1]
here = pathlib.Path(__file__).resolve().parent
work = here / "work"
work.mkdir(exist_ok=True)
gen = here / "gen.ts"
sizes = [4000, 8000, 16000, 24000, 32000, 64000]
cmds = [f"bun {gen} {s}" for s in sizes]
prompt = ("Run each of these commands exactly as written, one per tool call, in order, with the shell tool and its default "
          "output limits (set no output limit yourself). Do nothing else, then reply DONE.\n" + "\n".join(cmds))
if host == "claude":
    argv = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--strict-mcp-config",
            "--allowedTools", f"Bash(bun {gen}:*)", "--no-session-persistence", "--", prompt]
else:
    argv = ["codex", "exec", "--json", "--color", "never", "--sandbox", "read-only", "--skip-git-repo-check", "--cd", str(work), prompt]
run = subprocess.run(argv, cwd=work, capture_output=True, text=True, timeout=540, stdin=subprocess.DEVNULL)
(here / f"{host}.jsonl").write_text(run.stdout)
print("exit", run.returncode, run.stderr[-300:].replace("\n", " "))
lines = [json.loads(x) for x in run.stdout.splitlines() if x.startswith("{")]
calls, seen = [], []
if host == "codex":
    tid = next((x.get("thread_id") for x in lines if x.get("type") == "thread.started"), None)
    root = pathlib.Path(os.environ.get("CODEX_HOME", pathlib.Path.home() / ".codex")) / "sessions"
    logs = list(root.rglob(f"*{tid}*.jsonl")) if tid else []
    print("session logs", len(logs))
    for log in logs:
        for x in log.read_text().splitlines():
            r = json.loads(x); p = r.get("payload", {})
            if r.get("type") == "response_item":
                if p.get("type") in ("function_call", "custom_tool_call"):
                    calls.append(str(p.get("arguments") or p.get("input")))
                if p.get("type") in ("function_call_output", "custom_tool_call_output"):
                    seen.append(json.dumps(p.get("output")))
else:
    for r in lines:
        content = (r.get("message") or {}).get("content")
        if isinstance(content, list):
            for b in content:
                if b.get("type") == "tool_use": calls.append(json.dumps(b.get("input")))
                if b.get("type") == "tool_result": seen.append(json.dumps(b.get("content")))
for c in calls: print("CALL", c[:230])
for text in seen:
    got = {int(x) for x in re.findall(r"ROW(\d{5})", text)}
    m = re.search(r'\\+"size\\+":(\d+)', text)
    size = int(m.group(1)) if m else None
    if size:
        want = {int(x) for x in re.findall(r"ROW(\d{5})", subprocess.run(["bun", str(gen), str(size)], capture_output=True, text=True).stdout)}
        missing = sorted(want - got)
        real = len(subprocess.run(["bun", str(gen), str(size)], capture_output=True).stdout)
        print("SEEN size", size, "bytes", real, "rows", len(want), "received", len(got), "missing", (missing[0], missing[-1]) if missing else "none",
              "| end marker seen", bool(re.search(r'complete\\+":true', text)))
    else:
        print("SEEN other", len(text), text[:200])
