/** Build an expensive fixture once per test file and give each test its unchanged original state. */
import { chmodSync, cpSync, existsSync, lstatSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";

/**
 * `build` pushes every directory it owns to `roots`. The first `get()` returns the freshly built fixture;
 * every later one first restores each owned directory to its pristine copy. Directories are restored in
 * place because the run directory's identity includes its inode. `used` names the paths the fixture
 * depends on, and each must lie inside an owned directory or a restore would miss it. Plain objects and
 * arrays in the fixture are frozen, so a test that changes one fails instead of affecting the next test.
 *
 * Wrap each test that calls `get()` in `test()`. When the body throws, or a timeout leaves it unfinished,
 * the directories are copied beside the originals and the paths printed before another test can restore them.
 */
export function sharedFixture<T extends object>(roots: string[], build: (owned: string[]) => Promise<T>, used: (fixture: T) => string[]) {
  let shared: { fixture: T; trees: [live: string, pristine: string][] } | undefined, inUse = false, failures = 0;
  function keep(): void {
    inUse = false;
    if (!shared) return;
    failures++;
    const kept = shared.trees.filter(([live]) => existsSync(live)).map(([live]) => {
      const copy = live + ".failed-" + failures;
      cpSync(live, copy, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
      return copy;
    });
    console.error("Kept failed shared fixture", JSON.stringify(kept));
  }
  async function get(): Promise<T> {
    if (inUse) keep();
    if (!shared) shared = await first();
    else for (const [live, pristine] of shared.trees) restoreTree(pristine, live);
    inUse = true;
    return shared.fixture;
  }
  async function first() {
    const start = roots.length, fixture = await build(roots), live = roots.slice(start);
    for (const path of used(fixture)) {
      const real = realpathSync(path);
      if (!live.some(root => real === realpathSync(root) || real.startsWith(realpathSync(root) + "/")))
        throw Error("Shared fixture path outside its owned roots: " + path);
    }
    const trees = live.map(root => {
      const pristine = root + ".pristine";
      roots.push(pristine);
      cpSync(root, pristine, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
      return [root, pristine] as [string, string];
    });
    freezePlain(fixture, new Set());
    return { fixture, trees };
  }
  return {
    get,
    test<A extends unknown[]>(body: (...args: A) => Promise<void>): (...args: A) => Promise<void> {
      return async (...args) => {
        try { await body(...args); inUse = false; }
        catch (error) { if (inUse) keep(); throw error; }
      };
    },
  };
}

function restoreTree(source: string, target: string): void {
  const wanted = new Set(readdirSync(source));
  for (const name of readdirSync(target)) if (!wanted.has(name)) rmSync(join(target, name), { recursive: true, force: true });
  for (const name of wanted) {
    const from = join(source, name), to = join(target, name), kind = lstatSync(from);
    const current = existsSync(to) || isSymlink(to) ? lstatSync(to) : null;
    if (kind.isDirectory() && current?.isDirectory()) { restoreTree(from, to); continue; }
    if (current) rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true, verbatimSymlinks: true, preserveTimestamps: true });
  }
  chmodSync(target, lstatSync(source).mode & 0o7777);
}

function isSymlink(path: string): boolean {
  try { return lstatSync(path).isSymbolicLink(); } catch { return false; }
}

function freezePlain(value: unknown, seen: Set<object>): void {
  if (value === null || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (value instanceof Map) { for (const item of value.values()) freezePlain(item, seen); return; }
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return;
  for (const key of Reflect.ownKeys(value)) {
    const entry = Object.getOwnPropertyDescriptor(value, key);
    if (entry && "value" in entry) freezePlain(entry.value, seen);
  }
  Object.freeze(value);
}
