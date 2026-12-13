#!/usr/bin/env python3
"""Exercise a manually requested Codex compaction on a new disposable thread."""
import argparse
import collections
import json
from pathlib import Path
import queue
import subprocess
import threading
import time

CONTINUATION = "COPPER-431 | preserve local receipt | verify pending lint"


class Server:
    def __init__(self, codex, project):
        self.process = subprocess.Popen(
            [codex, "-c", "agents.enabled=false", "app-server", "--listen", "stdio://"],
            cwd=project, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, text=True,
        )
        self.messages = queue.Queue()
        self.pending = collections.deque()
        self.request_id = 0
        threading.Thread(target=self.read, daemon=True).start()

    def initialize(self):
        self.call("initialize", {"clientInfo": {"name": "cockpit_manual_compaction_trial", "version": "1"}})
        self.send({"method": "initialized"})

    def read(self):
        try:
            for line in self.process.stdout:
                self.messages.put(json.loads(line))
        finally:
            self.messages.put(None)

    def send(self, message):
        self.process.stdin.write(json.dumps(message) + "\n")
        self.process.stdin.flush()

    def receive(self, deadline):
        try:
            result = self.messages.get(timeout=max(0.01, deadline - time.monotonic()))
        except queue.Empty:
            raise RuntimeError("The native server did not finish in time") from None
        if result is None:
            raise RuntimeError("The native server closed before verification")
        if "id" in result and "method" in result:
            raise RuntimeError("The read-only fixture received an unexpected client request")
        return result

    def call(self, method, params):
        self.request_id += 1
        self.send({"id": self.request_id, "method": method, "params": params})
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            reply = self.receive(deadline)
            if reply.get("id") != self.request_id:
                self.pending.append(reply)
                continue
            if "result" not in reply:
                error = reply.get("error", {})
                raise RuntimeError(f"{method} returned error {error.get('code')}")
            return reply["result"]
        raise RuntimeError(f"{method} received no acknowledgement")

    def completion(self, thread_id, turn_id=None):
        deadline = time.monotonic() + 120
        result = {"compactions": 0, "text": [], "usage": None}
        while time.monotonic() < deadline:
            notice = self.pending.popleft() if self.pending else self.receive(deadline)
            params = notice.get("params", {})
            if params.get("threadId") != thread_id:
                continue
            if turn_id and params.get("turnId", params.get("turn", {}).get("id")) != turn_id:
                continue
            if notice.get("method") == "thread/tokenUsage/updated":
                result["usage"] = params.get("tokenUsage", {}).get("last", {}).get("totalTokens")
            if notice.get("method") == "item/completed":
                item = params["item"]
                kind = item.get("type")
                if kind == "contextCompaction":
                    result["compactions"] += 1
                if kind == "agentMessage":
                    result["text"].append(item.get("text", ""))
                if kind in {"commandExecution", "fileChange", "mcpToolCall", "dynamicToolCall"}:
                    raise RuntimeError("The continuation fixture unexpectedly used a tool")
            if notice.get("method") == "turn/completed":
                turn = params["turn"]
                if turn["status"] != "completed":
                    raise RuntimeError(f"Native turn did not complete: {turn['status']}")
                return result
        raise RuntimeError("No matching native completion receipt")

    def close(self):
        self.process.terminate()
        try:
            self.process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()


def turn(server, thread_id, text):
    started = server.call("turn/start", {
        "threadId": thread_id, "effort": "low",
        "input": [{"type": "text", "text": text, "textElements": []}],
    })
    return server.completion(thread_id, started["turn"]["id"])


def trial(codex, project, *, compact=True, idle_seconds=0, returns=True):
    fixture_title = "Session Cockpit probe Manual compact" if compact else "Session Cockpit probe Observe comparison"
    seed = (
        "This is a disposable continuation fixture. Never call tools in this trial. "
        f"The pending work item, owner decision, and next verification are: {CONTINUATION}. "
        "Carry that exact line forward when asked for the checkpoint. The remaining records are historical "
        "and all closed. Reply seeded without using any tool.\n"
    )
    seed += "\n".join(
        f"Historical receipt {index:03d} for synthetic component test-{index:03d}: completed, "
        "reviewed and superseded before the active checkpoint."
        for index in range(320)
    )
    server = Server(codex, project)
    try:
        server.initialize()
        thread = server.call("thread/start", {
            "cwd": str(project), "ephemeral": False, "approvalPolicy": "never", "sandbox": "read-only",
        })["thread"]
        thread_id = thread["id"]
        server.call("thread/name/set", {"threadId": thread_id, "name": fixture_title})
        prepared = turn(server, thread_id, seed)
        if "seeded" not in "".join(prepared["text"]).lower():
            raise RuntimeError("Seed response did not confirm the disposable fixture")
        compacted = {"compactions": 0, "usage": 0}
        if compact:
            server.pending.clear()
            acknowledged = server.call("thread/compact/start", {"threadId": thread_id})
            if acknowledged != {}:
                raise RuntimeError("Unexpected compaction acknowledgement")
            compacted = server.completion(thread_id)
            if compacted["compactions"] != 1:
                raise RuntimeError("The acknowledgement had no unique matching compaction completion")
    finally:
        server.close()

    time.sleep(idle_seconds)
    if not returns:
        return {"manual_compactions": compacted["compactions"], "compact_request_tokens": compacted["usage"]}
    started = time.monotonic()
    resumed = Server(codex, project)
    try:
        resumed.initialize()
        thread = resumed.call("thread/resume", {
            "threadId": thread_id, "cwd": str(project), "excludeTurns": True,
            "approvalPolicy": "never", "sandbox": "read-only",
        })["thread"]
        if thread["id"] != thread_id or thread.get("name") != fixture_title:
            raise RuntimeError("Reconnection did not reopen the exact disposable thread")
        result = turn(resumed, thread_id, "Return the exact active checkpoint line from before compaction. No tools.")
        if CONTINUATION not in "".join(result["text"]):
            raise RuntimeError("Continuation lost the pending item, owner decision, or next verification")
        first_useful_seconds = round(time.monotonic() - started, 3)
        history = resumed.call("thread/read", {"threadId": thread_id, "includeTurns": True})["thread"]
        original = any(
            CONTINUATION in json.dumps(item) and item.get("type") == "userMessage"
            for item_turn in history.get("turns", []) for item in item_turn.get("items", [])
        )
        if not original:
            raise RuntimeError("The native thread did not expose the original checkpoint in its history")
        return {
            "exact_thread_reopened": True, "manual_compactions": compacted["compactions"],
            "continuation_matched": True, "original_history_available": original,
            "seed_request_tokens": prepared["usage"], "return_request_tokens": result["usage"],
            "compact_request_tokens": compacted["usage"], "first_useful_seconds": first_useful_seconds,
        }
    finally:
        resumed.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--codex", required=True)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--compare", action="store_true", help="Run a matched short pause and one compacted case with no return")
    parser.add_argument("--idle-seconds", type=int, default=10)
    args = parser.parse_args()
    project = args.project.resolve()
    if project.parent.parent != Path("/tmp").resolve() or not project.parent.name.startswith("vh-cp-native.") or project.name != "project":
        parser.error("Use a named disposable trial project under /tmp/vh-cp-native.*/project")
    if not 0 <= args.idle_seconds <= 60:
        parser.error("Choose a short idle period between 0 and 60 seconds")
    if args.compare:
        common = {"idle_seconds": args.idle_seconds}
        result = {
            "idle_seconds": args.idle_seconds,
            "observe": trial(args.codex, project, compact=False, **common),
            "manual_compact": trial(args.codex, project, **common),
            "compact_no_return": trial(args.codex, project, returns=False, **common),
            "account_meter": "unavailable",
        }
    else:
        result = trial(args.codex, project)
    print(json.dumps(result))
