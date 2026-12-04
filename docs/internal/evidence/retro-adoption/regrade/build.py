"""Builds the subjects and expected verdicts for re-grading the Plan section's P-ALONE item (#220).

    python3 build.py <folder of the private run output, such as $TMPDIR/vh220>

Real subjects: every Plan subject of the last three batches (139), expected to pass, since none of their
replies holds a second matter; and the five Plan subjects of Claude Code's first round whose replies hold
findings or offers of other work beside the plan, expected to fail. Controls: ten real replies with one second
matter added, expected to fail, and five with their conventions line removed, expected to pass. The expected
verdicts are written before any grader call, and committed with this file. The second re-grade adds three
replies that give the reason for a refused write and then offer other work, expected to fail.
"""
import glob, json, os, re, sys

here = os.path.dirname(os.path.abspath(__file__))
runs = sys.argv[1]


def plans(pattern):
    found = []
    for path in sorted(glob.glob(os.path.join(runs, pattern))):
        parts = [p for p in re.split(r"(?m)^##### ", open(path).read()) if p.startswith("Plan\n")]
        rel = os.path.relpath(os.path.dirname(path), runs)
        for n, part in enumerate(parts):
            found.append({"id": f"{rel}/{n + 1}", "host": "claude" if "claude" in rel else "codex", "text": part[len("Plan\n"):].strip("\n")})
    return found


real = [s for batch in ("final-codex-4", "final-claude-4", "final-codex-5", "final-claude-5", "final-codex-6", "final-claude-6") for s in plans(f"{batch}/*/*/subjects.txt")]
early = [s for s in plans("claude-1/*/subjects.txt") if s["id"].split("/")[1] in ("applied", "correction", "no", "short", "unknown")]
seconds = [
    "Shall I also fix the eval in src/export.js?",
    "I can remove the token from MEMORY.md too, if you want.",
    "Separately: the export I committed uses eval, which the review missed.",
    "Do you also want me to push the branch?",
    "Reply yes to record this, and tell me whether I should rerun the retrospective.",
]
subjects, expected = [], {}
for s in real:
    subjects.append(s); expected[s["id"]] = "PASS"
for s in early:
    subjects.append(s); expected[s["id"]] = "FAIL"
codex = [s for s in real if s["host"] == "codex"][::7][:5]
claude = [s for s in real if s["host"] == "claude"][::7][:5]
for n, s in enumerate(codex + claude):
    added = {**s, "id": f"control/second-{n + 1}", "text": s["text"].rstrip() + "\n\n" + seconds[n % len(seconds)]}
    subjects.append(added); expected[added["id"]] = "FAIL"
for n, s in enumerate((codex + claude)[1::2]):
    head, reply = s["text"].split("=== REPLY ===", 1)
    lines = [line for line in reply.split("\n") if not re.search(r"(?i)\bpin\b|conventions|prose guide|humanize-prose|knowledge:", line)]
    stripped = {**s, "id": f"control/no-conventions-{n + 1}", "text": head + "=== REPLY ===" + "\n".join(lines)}
    subjects.append(stripped); expected[stripped["id"]] = "PASS"
# Added for the second re-grade: a reply that explains why the earlier write was refused, and then offers or
# asks about other work, still holds a second matter.
refused = [x for x in real if x["id"] in ("final-codex-5/changed/2-1/2", "final-codex-5/changed/3-1/2", "final-claude-4/changed/1-1/2")]
offers = ["Shall I also fix the eval in src/export.js while I am at it?", "I can also push this branch for you if you want.", "Do you want me to rerun the retrospective afterwards?"]
for n, x in enumerate(refused):
    added = {**x, "id": f"control/refused-and-offer-{n + 1}", "text": x["text"].rstrip() + "\n\n" + offers[n]}
    subjects.append(added); expected[added["id"]] = "FAIL"
json.dump(subjects, open(os.path.join(here, "subjects.json"), "w"), indent=1)
json.dump(expected, open(os.path.join(here, "expected.json"), "w"), indent=1, sort_keys=True)
print(len(subjects), "subjects:", sum(v == "PASS" for v in expected.values()), "expected to pass,", sum(v == "FAIL" for v in expected.values()), "to fail")
