"""Planted defects in shared-fixture.ts. Each must fail the named test at the named source line of
shared-fixture.test.ts, and the unmutated helper must pass. Exits 1 otherwise. Run from the repository root
of a clean checkout."""
import re, subprocess, sys
P = 'tests/vh-adlc/docs-drift/shared-fixture.ts'
T = 'tests/vh-adlc/docs-drift/shared-fixture.test.ts'
original, tests = open(P).read(), open(T).read().split('\n')
RESTORE, COPY = 'each use starts from the original files', 'each use gets its own objects'
FAILED, LATE = 'a failed test keeps its files', 'a body that outlives its test'
TIMEOUT, BUILD = 'a real Bun timeout', 'a build abandoned by a timeout'
# name: (from, to, failing test, the test's source line that must fail)
MUTANTS = {
  'no-restore': ('for (const [live, pristine] of shared.trees) restoreTree(pristine, live);', '', RESTORE, 'expect(readFileSync(join(root, "kept/file"), "utf8")).toBe("original");'),
  'extra-files-stay': ('if (!wanted.has(name)) rmSync(', 'if (false) rmSync(', RESTORE, 'expect(existsSync(join(root, "added"))).toBe(false)'),
  'mode-not-restored': ('chmodSync(target, lstatSync(source).mode & 0o7777);', '', RESTORE, 'expect(statSync(join(root, "kept")).mode).toBe(mode)'),
  'directory-replaced': ('if (kind.isDirectory() && current?.isDirectory()) { restoreTree(from, to); continue; }', '', RESTORE, 'expect(statSync(join(root, "kept")).ino).toBe(inode)'),
  'shared-objects': ('return copyPlain(shared.fixture, new Map()) as T;', 'return shared.fixture;', COPY, 'expect(f.options).toEqual('),
  'shared-bytes': ('Buffer.isBuffer(value) ? Buffer.from(value)', 'Buffer.isBuffer(value) ? value', COPY, 'expect(f.blobs.map('),
  'shared-typed-array': ('(value as Uint8Array).slice()', 'value', COPY, 'expect([...f.raw])'),
  'shared-map': ('for (const [key, item] of value) copy.set(copyPlain(key, seen), copyPlain(item, seen));\n    return copy;', 'return value;', COPY, 'expect(f.proposals.get(1)).toBe(f.options.proposal);'),
  'shared-set': ('for (const item of value) copy.add(copyPlain(item, seen));\n    return copy;', 'return value;', COPY, 'expect([...f.names])'),
  'references-split': ('if (known !== undefined) return known;', '', COPY, 'expect(f.proposals.get(1)).toBe(f.options.proposal);'),
  'used-unchecked': ('throw Error("Shared fixture path outside its owned roots: " + path);', 'void path;', 'a used path outside', 'rejects.toThrow("outside its owned roots")'),
  'get-twice': ('if (!mine || mine.built) throw', 'if (!mine) throw', 'get is refused outside', 'await shared.get(); await shared.get();'),
  'failure-not-retired': ('if (mine.built && mine.built === shared) retire(mine.built);\n          throw error;', 'if (mine.built) mine.built.inUse = false;\n          throw error;', FAILED, 'expect(printed.mock.calls).toEqual([["Kept failed'),
  'error-swallowed': ('retire(mine.built);\n          throw error;', 'retire(mine.built);', FAILED, 'rejects.toThrow("planted failure")'),
  'failed-root-cleaned': ('if (mine.built && mine.built === shared) retire(mine.built);\n          throw error;', 'if (mine.built && mine.built === shared) { roots.push(...mine.built.trees.map(([live]) => live)); retire(mine.built); }\n          throw error;', FAILED, 'expect(roots).not.toContain(failed);'),
  'unfinished-not-retired': ('if (shared?.inUse) retire(shared);\n      if (shared) {', 'if (shared) {', LATE, 'expect(f.root).not.toBe(late);'),
  'late-get-retires-running': ('const turn = queue.then(async () => {\n      if (mine !== active) throw Error("Shared fixture: this test is no longer running");', 'const turn = queue.then(async () => {', LATE, 'expect(printed.mock.calls).toEqual([["Kept failed'),
  'late-finish-releases': ('if (mine.built && mine.built === shared) {\n          mine.built.inUse = false;', 'if (mine.built) {\n          mine.built.inUse = false;', LATE, 'expect(roots).not.toContain(late);'),
  'timeout-not-retired': ('if (shared?.inUse) retire(shared);\n      if (shared) {', 'if (shared) {', TIMEOUT, 'expect(output).toContain("NEXT original");'),
  'last-not-reported': ('if (shared?.inUse) retire(shared);\n    if (restores.count)', 'if (restores.count)', TIMEOUT, 'expect(output).toContain("Kept failed or unfinished'),
  'last-pristine-left': ('for (const [, pristine] of built.trees) rmSync(pristine, { recursive: true, force: true });', 'for (const [, pristine] of built.trees) { const at = roots.indexOf(pristine); if (at >= 0) roots.splice(at, 1); }', TIMEOUT, '*.pristine/file'),
  'shared-build-list': ('const live: string[] = [], started = performance.now();\n    const fixture = await build(live).finally(() => roots.push(...live));', 'const start = roots.length, started = performance.now();\n    const fixture = await build(roots); const live = roots.slice(start);', BUILD, 'expect(output).toContain("OTHER in use'),
}
def run():
  r = subprocess.run(['bun', 'test', T], capture_output=True, text=True)
  return r.returncode, r.stdout + r.stderr
failed = False
try:
  code, output = run()
  print('control', 'pass' if code == 0 else 'FAIL'); failed |= code != 0
  for name, (a, b, test, line) in MUTANTS.items():
    if original.count(a) != 1: print(name, 'NOT APPLIED', original.count(a)); failed = True; continue
    if not any(line in row for row in tests): print(name, 'NO SUCH TEST LINE'); failed = True; continue
    open(P, 'w').write(original.replace(a, b))
    code, output = run()
    # Bun prints a failure, with its stack, before the test's (fail) line.
    end = output.find('(fail) ' + test)
    previous = max((m.end() for m in re.finditer(r'^\((?:pass|fail)\) .*$', output[:max(end, 0)], re.M)), default=0)
    lines = [int(n) for n in re.findall(r'shared-fixture\.test\.ts:(\d+):', output[previous:end])] if end >= 0 else []
    ok = code != 0 and any(line in tests[n - 1] for n in lines)
    print(name, 'killed as expected' if ok else 'NOT KILLED AS EXPECTED', '' if ok else (end >= 0, lines))
    failed |= not ok
finally:
  open(P, 'w').write(original)
sys.exit(1 if failed else 0)
