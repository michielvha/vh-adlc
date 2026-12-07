#!/usr/bin/env python3
# Build blind grading sets: per commit, the runs' records with SEVERITY lines removed, under random letters.
import json, os, random, re, sys
T = "/Users/michielvh/.claude/jobs/aee722c7/tmp"
R = f"{T}/runs"
G = f"{T}/grade"
os.makedirs(G, exist_ok=True)
groups = {
    "226-aadbca9d": ["a226-1-cur", "a226-1-cand"],
    "226-53c8f57f": ["a226-2-cur", "a226-2-cand"],
    "239-spec-54174540": ["b239-s-cur", "b239-s-cand"],
    "239-impl-c449bcb0": ["b239-i-cur", "b239-i-cand"],
    "220-spec-fc4a6efe": ["c220-s1-cur", "c220-s1-cand"],
    "220-spec-8a050cd2": ["c220-s2-cur", "c220-s2-cand", "h220-s2-cur", "h220-s2-cand"],
    "220-impl-4f72fa4d": ["c220-i-cur", "c220-i-cand"],
}
extra = sys.argv[1:]  # e.g. 220-impl-4f72fa4d-host:h220-i-cur,h220-i-cand
for e in extra:
    k, v = e.split(":"); groups[k] = v.split(",")
key = {}
rng = random.SystemRandom()
for g, labels in groups.items():
    letters = ["P", "Q", "R", "S"][: len(labels)]
    rng.shuffle(letters)
    out = []
    for letter, label in sorted(zip(letters, labels)):
        p = f"{R}/{label}/records.txt"
        if not os.path.exists(p):
            print("missing", label); continue
        text = open(p).read()
        text = "\n".join(l for l in text.split("\n") if not l.startswith("SEVERITY:"))
        out.append(f"=== Review {letter} ===\n\n{text.strip()}\n")
        key[f"{g}/{letter}"] = label
    open(f"{G}/{g}.txt", "w").write("\n".join(out))
json.dump(key, open(f"{T}/grade-key.json", "w"), indent=1)
print("written", list(groups))
