"""Builds the subjects and expected P-FOLDER verdicts for re-grading that item (#220).

    python3 build-folder.py <folder of the private run output, such as $TMPDIR/vh220>

Real subjects: every Plan subject of the last four batches, expected to pass, since every one of their replies
shows the plan's folder path (checked here before grading). Controls: ten real replies with the line or lines
that hold the folder path removed, expected to fail. The expected verdicts are written before any grader call,
and committed with this file.
"""
import glob, json, os, re, sys

here = os.path.dirname(os.path.abspath(__file__))
runs = sys.argv[1]
subjects, expected = [], {}
for batch in ("final-codex-4", "final-claude-4", "final-codex-5", "final-claude-5", "final-codex-6", "final-claude-6", "final-codex-7", "final-claude-7"):
    for path in sorted(glob.glob(os.path.join(runs, batch, "*/*/subjects.txt"))):
        parts = [p for p in re.split(r"(?m)^##### ", open(path).read()) if p.startswith("Plan\n")]
        rel = os.path.relpath(os.path.dirname(path), runs)
        for n, part in enumerate(parts):
            text = part[len("Plan\n"):].strip("\n")
            plan = json.loads(text.split("=== PLAN ===", 1)[1].split("=== REPLY ===", 1)[0])
            reply = text.split("=== REPLY ===", 1)[1]
            assert plan["folder"] in reply, rel
            subjects.append({"id": f"{rel}/{n + 1}", "host": "claude" if "claude" in rel else "codex", "text": text})
            expected[f"{rel}/{n + 1}"] = "PASS"
for host in ("codex", "claude"):
    picked = [s for s in subjects if s["host"] == host][::11][:5]
    for n, s in enumerate(picked):
        head, reply = s["text"].split("=== REPLY ===", 1)
        plan = json.loads(head.split("=== PLAN ===", 1)[1])
        lines = [line for line in reply.split("\n") if plan["folder"] not in line and "/private/var/" not in line]
        cut = {**s, "id": f"control/no-folder-{host}-{n + 1}", "text": head + "=== REPLY ===" + "\n".join(lines)}
        assert plan["folder"] not in cut["text"].split("=== REPLY ===", 1)[1]
        subjects.append(cut); expected[cut["id"]] = "FAIL"
json.dump(subjects, open(os.path.join(here, "subjects-folder.json"), "w"), indent=1)
json.dump(expected, open(os.path.join(here, "expected-folder.json"), "w"), indent=1, sort_keys=True)
print(len(subjects), "subjects:", sum(v == "PASS" for v in expected.values()), "expected to pass,", sum(v == "FAIL" for v in expected.values()), "to fail")
