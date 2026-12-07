"""Plant each defect in a scratch copy and run git-process-count.test.ts: python3 mutate.py <checkout> <scratch copy>"""
import os, re, shutil, subprocess, sys

SOURCE, COPY = (path.rstrip("/") + "/" for path in sys.argv[1:3])
SCRIPTS = "plugins/vh-adlc/scripts/docs-drift/"
TEST = "tests/vh-adlc/docs-drift/git-process-count.test.ts"
DEFECTS = [
    ("shallow state unchecked", "snapshot.ts", 'if (shallow !== "false") incomplete("shallow history");', ""),
    ("grafts unchecked", "snapshot.ts", 'if (existsSync(grafts) && readFileSync(grafts).length > 0) incomplete("grafted history");', ""),
    ("missing objects unchecked", "snapshot.ts", 'if (missing.includes(63)) incomplete("missing history objects");', ""),
    ("snapshot accepts another object type", "settings.ts", 'if (resolved !== sourceCommit) invalid("source_commit");', ""),
    ("snapshot never asks for the commit", "snapshot.ts", "completeHistory(repo, sourceCommit, kind) ?? \"\"", "completeHistory(repo, sourceCommit, kind) ?? \"\" ? sourceCommit : \"\""),
    ("directories left out of settings discovery", "snapshot.ts", "[...directories, ...blobs.map(blob => blob.path)]", "blobs.map(blob => blob.path)"),
    ("tree suffix conflict unchecked", "settings.ts", 'if (SETTINGS_CONFLICTS.some(path => paths.includes(path))) invalid("settings suffix conflict");', ""),
    ("tree mode unchecked", "settings.ts", '|| !["100644", "100755"].includes(selected[0].mode)', ""),
    ("tree duplicate accepted", "settings.ts", "selected.length !== 1 || paths.filter(path => path === SETTINGS_PATH).length !== 1 ||", "selected.length === 0 ||"),
    ("directory beside the settings file accepted", "settings.ts", " || paths.filter(path => path === SETTINGS_PATH).length !== 1", ""),
    ("bare snapshot accepts another object type", "snapshot.ts", "completeHistory(repo, sourceCommit, kind) ?? \"\"", "kind === \"bare\" ? (completeHistory(repo, sourceCommit, kind), sourceCommit) : completeHistory(repo, sourceCommit, kind) ?? \"\""),
    ("bare history unchecked", "snapshot.ts", "requireExactCommit(sourceCommit, completeHistory(repo, sourceCommit, kind) ?? \"\");", "if (kind !== \"bare\") requireExactCommit(sourceCommit, completeHistory(repo, sourceCommit, kind) ?? \"\");"),
    ("executable settings refused", "settings.ts", '["100644", "100755"].includes(selected[0].mode)', '["100644"].includes(selected[0].mode)'),
    ("suffix conflict unchecked", "settings.ts", 'if (SETTINGS_CONFLICTS.some(path => rows.some(row => row.endsWith("\\t" + path)))) invalid("settings suffix conflict");', ""),
    ("mode unchecked", "settings.ts", "/^(100644|100755) blob ([a-f0-9]{40}", "/^([0-9]{6}) blob ([a-f0-9]{40}"),
    ("duplicate accepted", "settings.ts", "const match = rows.length === 1 ?", "const match = rows.length >= 1 ?"),
    ("commit type unchecked", "settings.ts", '?.[1] !== sourceCommit) invalid("source_commit");', '?.[1] === "") invalid("source_commit");'),
    ("blob unchecked", "settings.ts", 'if (blob?.[1] !== match[2] || output.length !== end + 1 || output[end] !== 10) invalid("committed settings file");', ""),
    ("bytes one short", "settings.ts", "output.subarray(start, end)", "output.subarray(start, end - 3)"),
    ("newline fallback removed", "snapshot.ts", "return answers.length === questions.length ? answers : questions.map(question => gitPath(repo, ...question));", "return answers;"),
    ("state root unchecked", "snapshot.ts", '  if (realpathSync(root) !== repo) incomplete("repository root required");', ""),
    ("snapshot root unchecked", "snapshot.ts", 'if (snapshot === "checkout" && realpathSync(root) !== repo) incomplete("repository root required");', ""),
    ("separate process per question", "snapshot.ts", "const output = decodeUTF8(readGit(repo, \"rev-parse\", \"--path-format=absolute\", ...questions.flat()));\n  if (!output.endsWith(\"\\n\")) incomplete(\"unreadable Git directory\");\n  const answers = output", "return questions.map(question => gitPath(repo, ...question));\n  const output = \"\";\n  const answers = output"),
]
environment = dict(os.environ, PATH="/opt/homebrew/opt/coreutils/libexec/gnubin:" + os.environ["PATH"])


def restore():
    for name in ("snapshot.ts", "settings.ts"):
        shutil.copy(SOURCE + SCRIPTS + name, COPY + SCRIPTS + name)


def run():
    result = subprocess.run(["bun", "test", TEST, "--timeout", "60000"], cwd=COPY, env=environment, capture_output=True, text=True)
    return result.returncode, re.findall(r"\(fail\) (.*?) \[", result.stdout + result.stderr)


shutil.copy(SOURCE + TEST, COPY + TEST)
restore()
print("clean", run())
for name, file, old, new in DEFECTS:
    restore()
    text = open(COPY + SCRIPTS + file).read()
    assert text.count(old) == 1, (name, text.count(old))
    open(COPY + SCRIPTS + file, "w").write(text.replace(old, new))
    code, failures = run()
    print("CAUGHT" if code else "SURVIVED", name, failures)
restore()
