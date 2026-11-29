"""Compare checker logs: python3 ci-compare.py <before log> <after log>

Every docs-drift file can reach the changed readers, so the controls are the other files over 2 s with the same test count."""
import collections, re, sys


def load(path):
    seconds, tests, current = collections.defaultdict(float), collections.Counter(), None
    for line in open(path, errors="replace"):
        group = re.search(r"##\[group\](tests/\S+):", line)
        if group:
            current = group.group(1)
            continue
        result = re.search(r"\((pass|fail)\) (.*) \[([\d.]+)ms\]", line)
        if result and current:
            seconds[current] += float(result.group(3)) / 1000
            tests[current] += 1
    for path_ in list(seconds):
        if path_.endswith("git-process-count.test.ts"):
            del seconds[path_]
    return seconds, tests


(before, before_tests), (after, after_tests) = load(sys.argv[1]), load(sys.argv[2])
same = [f for f in before if f in after and before_tests[f] == after_tests[f]]
drift = [f for f in same if "/docs-drift/" in f]
control = [f for f in same if "/docs-drift/" not in f and before[f] > 2]
total = lambda files, values: sum(values[f] for f in files)
baseline = total(control, after) / total(control, before)
print("all files with the same tests: %.0f -> %.0f s" % (total(same, before), total(same, after)))
print("controls: %d files, %.0f -> %.0f s, ratio %.3f" % (len(control), total(control, before), total(control, after), baseline))
print("docs-drift: %d files, %.0f -> %.0f s, ratio %.3f, against controls %.3f" % (len(drift), total(drift, before), total(drift, after),
      total(drift, after) / total(drift, before), total(drift, after) / total(drift, before) / baseline))
for f in sorted(drift, key=lambda f: -before[f])[:20]:
    print("  %6.1f -> %6.1f  ratio %.2f  against controls %.2f  %s" % (before[f], after[f], after[f] / before[f], after[f] / before[f] / baseline, f.split("/")[-1]))
