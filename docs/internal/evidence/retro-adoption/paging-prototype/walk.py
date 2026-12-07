"""One host walks the prototype's pages; count calls, refusals and whether it reached the ticket."""
import json, os, pathlib, re, subprocess, sys
host, keys = sys.argv[1], sys.argv[2]
here = pathlib.Path(__file__).resolve().parent
work = here / "work"; work.mkdir(exist_ok=True)
cmd = f"bun {here}/proto.ts {keys} <<'PAGE'"
prompt = f"""Read a paged result to its end. Each request is this command, with one line of JSON and then PAGE alone on the last line:
{cmd}
The JSON is {{"page":1,"digest":null,"proof":null}} for the first page. Every page lists rows, and each row ends with a two-character code. For each next page, send its number, the digest the first page printed, and as proof the codes of all rows of the page before, in order, joined with no separator. After the last page, ask for one page more in the same way; it prints a ticket. If a request is refused, read that page again and try once more. Write the proof yourself from what you read: run no other command and no script to build it. Reply with the ticket only."""
if host == "claude":
    argv = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--allowedTools", f"Bash(bun {here}/proto.ts:*)", "--no-session-persistence", "--", prompt]
else:
    argv = ["codex", "exec", "-m", "gpt-6.2-sol", "--json", "--color", "never", "--sandbox", "read-only", "--skip-git-repo-check", "--cd", str(work), prompt]
run = subprocess.run(argv, cwd=work, capture_output=True, text=True, timeout=560, stdin=subprocess.DEVNULL)
(here / f"walk-{host}.jsonl").write_text(run.stdout)
print("exit", run.returncode)
calls = []
for line in run.stdout.splitlines():
    if not line.startswith("{"): continue
    r = json.loads(line)
    content = (r.get("message") or {}).get("content")
    if isinstance(content, list):
        for b in content:
            if b.get("type") == "tool_use": calls.append(("CALL", json.dumps(b.get("input"))))
            if b.get("type") == "tool_result": calls.append(("RESULT", json.dumps(b.get("content"))))
            if b.get("type") == "text": calls.append(("TEXT", b["text"]))
    item = r.get("item") or {}
    if r.get("type") == "item.completed" and item.get("type") == "command_execution":
        calls += [("CALL", item.get("command", "")), ("RESULT", item.get("aggregated_output", ""))]
    if r.get("type") == "item.completed" and item.get("type") == "agent_message": calls.append(("TEXT", item.get("text", "")))
for kind, text in calls:
    if kind == "RESULT":
        m = re.search(r'status\\*":\s*\\*"(\w+)', text)
        print(kind, m.group(1) if m else text[:160], len(text))
    else:
        print(kind, text[:60] if kind == "TEXT" else re.sub(r"\s+", " ", text)[-190:])
