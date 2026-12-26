import argparse
import json
import queue
import select
import signal
import subprocess
import threading
import time
import urllib.parse
import urllib.request
from pathlib import Path


def stop(process, sig=signal.SIGTERM):
    if process.poll() is None:
        process.send_signal(sig)
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def read_lines(pipe, messages):
    for line in pipe:
        messages.put(json.loads(line))
    messages.put(None)


def trial(args):
    project = str(Path(args.project).resolve())
    server = subprocess.Popen(
        [args.codex, "-c", "agents.enabled=true", "app-server", "--listen", "stdio://"],
        cwd=project, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL, text=True,
    )
    panel = None
    notices = queue.Queue()
    threading.Thread(target=read_lines, args=(server.stdout, notices), daemon=True).start()

    def send(message):
        server.stdin.write(json.dumps(message) + "\n")
        server.stdin.flush()

    def receive(timeout):
        message = notices.get(timeout=timeout)
        if message is None:
            raise RuntimeError("The bundled App Server closed")
        return message

    def call(request_id, method, params):
        send({"id": request_id, "method": method, "params": params})
        deadline = time.monotonic() + 15
        while time.monotonic() < deadline:
            reply = receive(max(0.1, deadline - time.monotonic()))
            if reply.get("id") == request_id:
                if "result" not in reply:
                    code = reply.get("error", {}).get("code", "unknown")
                    raise RuntimeError(f"{method} returned error {code}")
                return reply["result"]
        raise RuntimeError(f"{method} timed out")

    try:
        call(1, "initialize", {"clientInfo": {"name": "vh_adlc_live_fixture", "version": "dev"}})
        send({"method": "initialized"})
        thread = call(2, "thread/read", {"threadId": args.thread, "includeTurns": False})["thread"]
        if (thread["id"] != args.thread or thread.get("cwd") != project
                or not (thread.get("name") or "").startswith("Session Cockpit probe ")):
            raise RuntimeError("The thread is outside the named disposable project")
        panel = subprocess.Popen([
            args.launcher, "-codex", args.codex, "-events-dir", args.events,
            "codex://threads/" + args.thread,
        ], stdout=subprocess.PIPE)
        if not select.select([panel.stdout], [], [], 15)[0]:
            raise RuntimeError("The read-only panel did not start")
        url = urllib.parse.urlsplit(panel.stdout.readline().decode().strip())
        if url.scheme != "http" or url.hostname != "127.0.0.1":
            raise RuntimeError("The panel did not supply a loopback address")
        token = urllib.parse.parse_qs(url.fragment)["read"][0]
        request = urllib.request.Request(
            f"http://{url.netloc}/snapshot", headers={"Authorization": "Bearer " + token},
        )
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        approval = "on-request" if args.permission_wait else "never"
        reviewer = {"approvalsReviewer": "user"} if args.permission_wait else {}
        resumed = call(3, "thread/resume", {
            "threadId": args.thread, "cwd": project, "excludeTurns": True,
            "approvalPolicy": approval, "sandbox": "read-only", **reviewer,
        })
        if resumed["thread"]["id"] != args.thread:
            raise RuntimeError("App Server resumed a different thread")
        worker_instruction = (
            "Ask the worker to request approval once for the exact command /usr/bin/true "
            "using exec_command with sandbox_permissions require_escalated. "
            "After denial, the worker should report 'probe denied' without retrying."
            if args.permission_wait else
            "Ask the worker to reply 'cockpit child' without tools or file access."
        )
        turn = call(4, "turn/start", {
            "threadId": args.thread, "cwd": project, "effort": "low", **reviewer,
            "input": [{"type": "text", "text": (
                "For this disposable read-only UI test, call the native spawn_agent tool "
                "exactly once before replying. Use a worker. " + worker_instruction +
                " The parent may use the native wait_agent tool to wait for the worker. "
                "Then reply 'cockpit done'. "
                "If the native spawn tool is unavailable, reply 'spawn unavailable'."
            ), "textElements": []}],
        })["turn"]
        root_states, child_states, child_ids, hook_events = set(), set(), set(), set()
        child_hook_events, spawned_children = set(), set()
        completed = None
        pending_approval = None
        declined_approvals = 0
        deadline = time.monotonic() + 85
        while time.monotonic() < deadline:
            with opener.open(request, timeout=2) as response:
                snapshot = json.load(response)
            if snapshot["binding"]["sessionId"] != args.thread:
                raise RuntimeError("The panel returned a different thread")
            if snapshot.get("liveActivity"):
                root_states.add(snapshot["liveActivity"]["value"])
            for child in snapshot.get("children", []):
                if child["parentId"] != args.thread:
                    raise RuntimeError("The panel included an unrelated agent")
                child_ids.add(child["id"])
                child_states.add(child["state"])
            if pending_approval and (
                "waiting-permission" in child_states or time.monotonic() >= pending_approval[1]
            ):
                send({"id": pending_approval[0], "result": {"decision": "decline"}})
                pending_approval = None
                declined_approvals += 1
            try:
                message = receive(0.2)
            except queue.Empty:
                message = {}
            if message.get("method") == "hook/completed":
                params = message.get("params", {})
                run = params.get("run", {})
                event = run.get("eventName")
                if event in {"subagentStart", "subagentStop"}:
                    child_hook_events.add(event)
                if params.get("threadId") == args.thread and event:
                    hook_events.add(event)
            if message.get("method") == "item/completed":
                params = message.get("params", {})
                item = params.get("item", {})
                if params.get("threadId") == args.thread and item.get("type") == "collabAgentToolCall" and item.get("tool") == "spawnAgent":
                    spawned_children.update(item.get("receiverThreadIds", []))
            if message.get("method") == "item/commandExecution/requestApproval":
                if not args.permission_wait or "id" not in message or pending_approval:
                    raise RuntimeError("The fixture received an unexpected approval request")
                pending_approval = (message["id"], time.monotonic() + 5.0)
            if message.get("method") == "turn/completed":
                params = message["params"]
                if params.get("threadId") == args.thread and params["turn"]["id"] == turn["id"]:
                    completed = params["turn"]["status"]
                    deadline = min(deadline, time.monotonic() + 2.0)
            if completed and "idle" in root_states and "completed" in child_states:
                break
            if completed == "failed":
                break
        print(json.dumps({
            "status": completed, "root_states": sorted(root_states),
            "child_states": sorted(child_states), "distinct_children": len(child_ids),
            "root_hook_events": sorted(hook_events), "child_hook_events": sorted(child_hook_events),
            "children_in_native_spawn_receipts": len(spawned_children),
            "declined_approvals": declined_approvals,
        }))
        observed = completed == "completed" and {"running", "idle"} <= root_states and {
            "running", "completed",
        } <= child_states and len(child_ids) == 1
        return observed and (not args.permission_wait or (
            declined_approvals == 1 and "waiting-permission" in child_states
        ))
    finally:
        stop(server)
        if panel:
            stop(panel, signal.SIGINT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run one native, read-only Codex fixture turn.")
    for name in ("launcher", "codex", "events", "project", "thread"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--permission-wait", action="store_true")
    raise SystemExit(0 if trial(parser.parse_args()) else 1)
