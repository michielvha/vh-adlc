"""Planted defects in shared-fixture.ts. Each must fail the named test on the named expectation, and the
unmutated helper must pass. Exits 1 otherwise. Run from the repository root of a clean checkout."""
import subprocess, sys
P = 'tests/vh-adlc/docs-drift/shared-fixture.ts'
original = open(P).read()
RESTORE = 'each use starts from the original files'
COPY = 'each use gets its own objects'
FAILED = 'a failed test keeps its files'
LATE = 'a body that outlives its test'
TIMEOUT = 'a real Bun timeout'
# name: (from, to, failing test, text its failure must show)
MUTANTS = {
  'no-restore': ('if (shared) for (const [live, pristine] of shared.trees) restoreTree(pristine, live);', 'if (shared) {}', RESTORE, 'expect('),
  'extra-files-stay': ('if (!wanted.has(name)) rmSync(', 'if (false) rmSync(', RESTORE, 'expect('),
  'mode-not-restored': ('chmodSync(target, lstatSync(source).mode & 0o7777);', '', RESTORE, 'expect('),
  'directory-replaced': ('if (kind.isDirectory() && current?.isDirectory()) { restoreTree(from, to); continue; }', '', RESTORE, 'expect('),
  'shared-objects': ('return copyPlain(shared.fixture, new Map()) as T;', 'return shared.fixture;', COPY, 'expect('),
  'shared-bytes': ('Buffer.isBuffer(value) ? Buffer.from(value)', 'Buffer.isBuffer(value) ? value', COPY, 'expect('),
  'shared-typed-array': ('(value as Uint8Array).slice()', 'value', COPY, 'expect('),
  'shared-map': ('for (const [key, item] of value) copy.set(copyPlain(key, seen), copyPlain(item, seen));\n    return copy;', 'return value;', COPY, 'expect('),
  'shared-set': ('for (const item of value) copy.add(copyPlain(item, seen));\n    return copy;', 'return value;', COPY, 'expect('),
  'references-split': ('if (known !== undefined) return known;', '', COPY, 'expect('),
  'used-unchecked': ('throw Error("Shared fixture path outside its owned roots: " + path);', 'void path;', 'a used path outside', 'rejects.toThrow'),
  'get-anywhere': ('if (!mine || mine.built) throw Error("Shared fixture: call get() once inside a test() body");', 'if (!mine) throw Error("Shared fixture: call get() once inside a test() body");', 'get is refused outside', 'rejects.toThrow'),
  'failure-not-retired': ('if (mine.built && mine.built === shared) retire(mine.built);\n          throw error;', 'if (mine.built) mine.built.inUse = false;\n          throw error;', FAILED, 'expect('),
  'error-swallowed': ('retire(mine.built);\n          throw error;', 'retire(mine.built);', FAILED, 'rejects.toThrow'),
  'failed-roots-cleaned': ('      disown(shared);\n', '', FAILED, 'expect('),
  'unfinished-not-retired': ('if (shared?.inUse) retire(shared);', '', LATE, 'expect('),
  'late-get-allowed': ("const turn = queue.then(async () => {\n      if (mine !== active) throw Error(\"Shared fixture: this test is no longer running\");", 'const turn = queue.then(async () => {', LATE, 'Expected'),
  'timeout-not-retired': ('if (shared?.inUse) retire(shared);', '', TIMEOUT, 'NEXT original'),
}
def run():
  r = subprocess.run(['bun', 'test', 'tests/vh-adlc/docs-drift/shared-fixture.test.ts'], capture_output=True, text=True)
  return r.returncode, r.stdout + r.stderr
failed = False
try:
  code, output = run()
  print('control', 'pass' if code == 0 else 'FAIL'); failed |= code != 0
  for name, (a, b, test, reason) in MUTANTS.items():
    if original.count(a) != 1: print(name, 'NOT APPLIED', original.count(a)); failed = True; continue
    open(P, 'w').write(original.replace(a, b))
    code, output = run()
    names = [line[len('(fail) '):] for line in output.split('\n') if line.startswith('(fail) ')]
    # Bun prints a failure before its (fail) line; a nested run's output is part of the outer failure.
    before = output.split('(fail) ' + test)[0] if any(line.startswith(test) for line in names) else ''
    ok = code != 0 and reason in before[-6000:] and 'SyntaxError' not in output
    print(name, 'killed as expected' if ok else 'NOT KILLED AS EXPECTED', [line[:50] for line in names])
    failed |= not ok
finally:
  open(P, 'w').write(original)
sys.exit(1 if failed else 0)
