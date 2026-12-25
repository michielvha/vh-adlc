#!/usr/bin/env python3
"""Where Claude Code sessions on this host spent their tokens.

Reads the session transcripts the host keeps (one JSON Lines file per session)
and prints totals only: no file name, command, path or text from a session.
Run it with `python3 -I measure.py [--root DIR] [--since YYYY-MM-DD]`. `--since` keeps the
sessions whose first counted call is on or after that day, in UTC.

Method, so the numbers can be checked:
- A call is one model request. Transcripts repeat a request once per content
  block, so calls are counted once per request ID.
- The context of a call is its uncached input, cache writes and cache reads.
- Weighted usage uses the published price ratios between the four token
  classes: input 1, cache write 1.25, cache read 0.1, output 5. A subscription
  may count them otherwise; the ratios only make the classes comparable.
- A session is one transcript file with three or more calls. A resumed session
  stays one session; a subagent's own usage is not counted, only the call that
  started it.
- The handover table is a model on the recorded calls, not a trial: it resets
  the context to the median at call 20 whenever a call is over the limit,
  charges the working set written once plus a note of 2,500 output tokens, and
  credits the difference at the cache-read ratio on every later call. It knows
  nothing of natural breaks, repeated work or compaction.
- Carried characters: a tool result of n characters that arrives before call
  k of a session with N calls is counted n * (N - k) times, once for every
  later call that sends it again. Compaction is ignored, so this is an upper
  estimate for sessions that compacted.
"""
import argparse, collections, datetime, glob, json, os, re, statistics

WEIGHT = (1, 1.25, 0.1, 5)


def weighted(u):
    return sum(w * t for w, t in zip(WEIGHT, u))


def stamp(s):
    try:
        return datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
    except (ValueError, AttributeError):
        return None


def size(content):
    if isinstance(content, str):
        return len(content)
    if isinstance(content, list):
        total = 0
        for block in content:
            if not isinstance(block, dict):
                total += len(str(block))
            elif block.get("type") == "tool_result":
                total += size(block.get("content"))
            elif block.get("type") == "text":
                total += len(block.get("text", ""))
            else:
                total += len(json.dumps(block))
        return total
    return 0 if content is None else len(json.dumps(content))


READ = re.compile(r"^\s*(cd [^;&]+(&&|;)\s*)*(cat|sed -n|head|tail|nl|grep|rg|ls|find|wc|git (log|show|diff|status))\b")
WAIT = re.compile(r"\bsleep\b|\buntil\b.*\bdo\b|gh run (watch|view)|gh pr checks|--watch\b|kubectl wait")
PROCEDURE = re.compile(r"\.cache/vh-adlc/docs/|Caches/vh-adlc/docs/|vh-adlc[^ ]*/(skills|references|agents)/")
DOCUMENT = re.compile(r"docs/specs/|docs/internal/(plans|specs)/")


def what(name, inp):
    command = inp.get("command", "") if name == "Bash" else ""
    if name in ("ScheduleWakeup", "Monitor") or WAIT.search(command):
        return "wait or poll"
    if name == "Read" or READ.search(command):
        return "read or search"
    if name in ("Edit", "Write", "NotebookEdit"):
        return "edit"
    if name == "Bash":
        return "run a command"
    if name == "SendMessage" or name.startswith("mcp__claude-code-remote"):
        return "message another session"
    if name in ("Agent", "Task"):
        return "start a subagent"
    return "other tool"


def source(name, inp):
    text = inp.get("file_path", "") if name == "Read" else inp.get("command", "") if name == "Bash" else ""
    if PROCEDURE.search(text):
        return "vh-adlc procedures and conventions pages"
    if DOCUMENT.search(text):
        return "feature documents"
    return "everything else"


def load(path):
    calls, seen, tools, results, messages = [], {}, {}, [], 0
    for line in open(path, errors="replace"):
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        message = entry.get("message") if isinstance(entry.get("message"), dict) else None
        if not message:
            continue
        if entry.get("type") == "assistant":
            usage = message.get("usage") or {}
            request = entry.get("requestId") or message.get("id")
            if usage and request not in seen:
                seen[request] = len(calls)
                calls.append({
                    "u": tuple(usage.get(k, 0) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")),
                    "t": stamp(entry.get("timestamp")), "what": set()})
            for block in message.get("content") or []:
                if isinstance(block, dict) and block.get("type") == "tool_use" and request in seen:
                    name, inp = block.get("name", ""), block.get("input") or {}
                    calls[seen[request]]["what"].add(what(name, inp))
                    tools[block.get("id")] = source(name, inp)
        elif entry.get("type") == "user" and not entry.get("isMeta"):
            content = message.get("content")
            blocks = content if isinstance(content, list) else []
            got = [b for b in blocks if isinstance(b, dict) and b.get("type") == "tool_result"]
            for block in got:
                results.append((len(calls), size(block.get("content")), tools.get(block.get("tool_use_id"), "everything else")))
            if not got:
                messages += 1
    return calls, results, messages


def pct(part, whole):
    return f"{100 * part / whole:.1f}%" if whole else "n/a"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=os.path.expanduser("~/.claude/projects"))
    parser.add_argument("--since", default="")
    args = parser.parse_args()
    since = stamp(args.since + "T00:00:00+00:00") if args.since else None
    sessions = []
    for path in glob.glob(os.path.join(args.root, "*", "*.jsonl")):
        calls, results, messages = load(path)
        if len(calls) < 3 or (since and (calls[0]["t"] or 0) < since):
            continue
        sessions.append((calls, results, messages))
    if not sessions:
        print("no session with three or more calls found")
        return
    every = [c for calls, _, _ in sessions for c in calls]
    total = sum(weighted(c["u"]) for c in every)
    classes = [sum(c["u"][i] for c in every) for i in range(4)]
    tokens = sum(classes)
    times = [c["t"] for c in every if c["t"]]
    day = lambda t: datetime.datetime.fromtimestamp(t, datetime.timezone.utc).date().isoformat()
    print(f"sessions: {len(sessions)}, calls: {len(every)}, from {day(min(times))} to {day(max(times))}")
    print("\ntokens by class (share of tokens, share of weighted usage)")
    for name, n, w in zip(("uncached input", "cache write", "cache read", "output"), classes, WEIGHT):
        print(f"  {name:15} {n:>14,} {pct(n, tokens):>7} {pct(n * w, total):>7}")

    context = lambda c: sum(c["u"][:3])
    peaks = sorted(max(context(c) for c in calls) for calls, _, _ in sessions)
    first = [context(calls[0]) for calls, _, _ in sessions]
    settled = [context(calls[19]) for calls, _, _ in sessions if len(calls) >= 20]
    floor = statistics.median(settled) if settled else None
    print("\ncontext per call")
    print(f"  at the first call: median {statistics.median(first):,.0f}")
    print(f"  at call 20: median {floor:,.0f} ({len(settled)} sessions that long)" if settled else "  at call 20: not available, no session has 20 calls")
    print(f"  peak: median {statistics.median(peaks):,.0f}, 90th percentile {peaks[int(0.9 * len(peaks))]:,.0f}, largest {peaks[-1]:,.0f}")
    fixed = sum(context(calls[0]) * len(calls) for calls, _, _ in sessions)
    print(f"  first-call context sent again on every call: {pct(fixed, classes[2])} of all cache reads")
    for limit in (150_000, 250_000, 400_000):
        after = [len(calls) - i for calls, _, _ in sessions
                 for i in [next((k for k, c in enumerate(calls) if context(c) > limit), None)] if i is not None]
        print(f"  crossed {limit // 1000}k: {len(after)} sessions" + (f", {statistics.median(after):.0f} calls after that at the median" if after else ""))

    share = sorted((sum(weighted(c["u"]) for c in calls), len(calls), messages,
                    ((calls[-1]["t"] or 0) - (calls[0]["t"] or 0)) / 3600) for calls, _, messages in sessions)
    print("\nwhere the usage sits")
    print(f"  ten largest sessions: {pct(sum(s[0] for s in share[-10:]), total)}")
    for label, keep in (("80 calls or fewer", lambda s: s[1] <= 80), ("spanning more than 4 hours", lambda s: s[3] > 4),
                        ("more than 8 owner or peer messages", lambda s: s[2] > 8)):
        some = [s for s in share if keep(s)]
        print(f"  sessions {label}: {len(some)} of {len(share)}, {pct(sum(s[0] for s in some), total)}")

    kinds, counts = collections.Counter(), collections.Counter()
    rebuilt = rebuilt_n = idle = idle_n = idle_saved = 0
    gaps = []
    handover = 1.25 * (floor - statistics.median(first)) + 5 * 2500 if settled else None
    for calls, _, _ in sessions:
        for i, c in enumerate(calls):
            kind = "wait or poll" if "wait or poll" in c["what"] else sorted(c["what"])[0] if c["what"] else "reply without a tool"
            kinds[kind] += weighted(c["u"])
            counts[kind] += 1
            previous = calls[i - 1]["t"] if i else None
            if i and c["u"][1] > 0.5 * context(c) and context(c) > 60_000:
                rebuilt += 1.25 * c["u"][1]
                rebuilt_n += 1
                if c["t"] and previous:
                    gaps.append((c["t"] - previous) / 60)
            if i and c["t"] and previous and c["t"] - previous > 3600:
                idle += 1.25 * c["u"][1]
                idle_n += 1
                if settled and context(c) > floor:
                    idle_saved += 1.25 * c["u"][1] - handover
    print("\nweighted usage by what the call did")
    for kind, cost in kinds.most_common():
        print(f"  {kind:26} {counts[kind]:>5} calls {pct(cost, total):>7}")
    gaps.sort()
    print("\ncache written again")
    print(f"  calls that wrote more than half their context again: {rebuilt_n}, {pct(rebuilt, total)} of weighted usage,"
          f" {pct(rebuilt, 1.25 * classes[1])} of all cache writes")
    if gaps:
        print(f"  minutes idle before such a call: median {statistics.median(gaps):.0f}, quartiles {gaps[len(gaps) // 4]:.0f} and {gaps[3 * len(gaps) // 4]:.0f}")
    print(f"  calls after more than 60 minutes idle: {idle_n}, cache they wrote {pct(idle, total)} of weighted usage"
          + (f"; a fresh session instead would have saved {pct(idle_saved, total)}" if settled else ""))

    carried, once, large, chars = collections.Counter(), collections.Counter(), 0, 0
    for calls, results, _ in sessions:
        for at, n, where in results:
            carried[where] += n * max(0, len(calls) - at)
            once[where] += n
            chars += n
            large += n if n > 20_000 else 0
    whole = sum(carried.values())
    print("\ntool results by what was read (share of carried characters, share when first loaded)")
    for where, n in carried.most_common():
        print(f"  {where:42} {pct(n, whole):>7} {pct(once[where], sum(once.values())):>7}")
    print(f"  results over 20,000 characters: {pct(large, chars)} of all tool-result characters")

    if not settled:
        print("\nhanding over to a fresh session: not available, no session has 20 calls")
        return
    print(f"\nmodel of handing over to a fresh session (it settles at {floor:,.0f}; one handover costs {handover:,.0f} weighted)")
    for limit in (300_000, 400_000, 500_000, 600_000):
        saved = n = 0
        for calls, _, _ in sessions:
            drop = 0
            for c in calls:
                now = context(c) - drop
                if now > limit:
                    drop += now - floor
                    n += 1
                    saved -= handover
                    now = floor
                saved += 0.1 * (context(c) - now)
        even = handover / (0.1 * (limit - floor))
        print(f"  above {limit // 1000}k: {n} handovers, {pct(saved, total)} of weighted usage saved, pays for itself after {even:.0f} calls")


if __name__ == "__main__":
    main()
