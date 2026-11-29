"""Summarise trace directories: python3 count.py <label>=<directory>..."""
import glob, json, os, sys

print("run command elapsed_ms git distinct_git settings_reads gh other")
for argument in sys.argv[1:]:
    label, directory = argument.split("=", 1)
    for path in sorted(glob.glob(os.path.join(directory, "*.jsonl")), key=lambda p: int(p.rsplit("-", 1)[1][:-6])):
        rows = [json.loads(line) for line in open(path)]
        total, rows = rows[-1]["total"], rows[:-1]
        name = lambda row: os.path.basename(row["argv"][0])
        git = [row for row in rows if name(row) == "git"]
        distinct = {(row.get("cwd"), tuple(row["argv"]), row.get("stdin")) for row in git}
        settings = sum("settings" in row["argv"] for row in rows)
        gh = sum(name(row) == "gh" for row in rows)
        print(label, os.path.basename(path).split("-")[0], round(total), len(git), len(distinct), settings, gh, len(rows) - len(git) - settings - gh)
