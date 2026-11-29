/** Build an expensive fixture once per test file and give each test its unchanged original state. */
import { afterAll } from "bun:test";
import { AsyncLocalStorage } from "node:async_hooks";
import { chmodSync, cpSync, existsSync, lstatSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";

type Built<T> = { fixture: T; trees: [live: string, pristine: string][]; inUse: boolean };
type Running<T> = { built?: Built<T> };

/**
 * `build` pushes every directory it owns to its own list, never to `roots`. The first `get()` returns the freshly built fixture;
 * every later one first restores each owned directory to its pristine copy. Directories are restored in
 * place because the run directory's identity includes its inode. `used` names the paths the fixture
 * depends on, and each must lie inside an owned directory or a restore would miss it. Each `get()` returns
 * its own copy of plain objects, arrays, maps, sets and bytes; functions and other instances are shared.
 *
 * `get()` works only inside a body wrapped in `test()`, once. A body that throws or times out keeps its
 * directories, printed and out of `roots`, and its fixture is retired: the next test builds its own,
 * because a timed-out body can still be writing. The last test's is reported when the file ends.
 */
export function sharedFixture<T extends object>(roots: string[], build: (owned: string[]) => Promise<T>, used: (fixture: T) => string[]) {
  const running = new AsyncLocalStorage<Running<T>>();
  let shared: Built<T> | undefined, active: Running<T> | undefined, queue: Promise<unknown> = Promise.resolve();
  const restores = { count: 0, milliseconds: 0 };
  onFileEnd(() => {
    if (shared?.inUse) retire(shared);
    if (restores.count) console.log("Shared fixture restored " + restores.count + " times in " + Math.round(restores.milliseconds) + " ms");
  });
  async function get(): Promise<T> {
    const mine = running.getStore();
    if (!mine || mine.built) throw Error("Shared fixture: call get() once inside a test() body");
    // Wait for an abandoned build so a late one cannot run beside this one's restore or build.
    const turn = queue.then(async () => {
      if (mine !== active) throw Error("Shared fixture: this test is no longer running");
      if (shared?.inUse) retire(shared);
      if (shared) {
        const started = performance.now();
        for (const [live, pristine] of shared.trees) restoreTree(pristine, live);
        restores.count++; restores.milliseconds += performance.now() - started;
      } else shared = await first();
      // The test may have timed out during its build; the fixture is then clean for the next one.
      if (mine !== active) throw Error("Shared fixture: this test is no longer running");
      mine.built = shared;
      shared.inUse = true;
      disown(shared);
      return copyPlain(shared.fixture, new Map()) as T;
    });
    queue = turn.catch(() => {});
    return turn;
  }
  function disown(built: Built<T>): void {
    for (const [live] of built.trees) { const at = roots.indexOf(live); if (at >= 0) roots.splice(at, 1); }
  }
  function retire(built: Built<T>): void {
    if (shared === built) shared = undefined;
    for (const [, pristine] of built.trees) rmSync(pristine, { recursive: true, force: true });
    console.error("Kept failed or unfinished shared fixture", JSON.stringify(built.trees.map(([live]) => live)));
  }
  async function first(): Promise<Built<T>> {
    const live: string[] = [], started = performance.now();
    const fixture = await build(live).finally(() => roots.push(...live));
    const built = performance.now() - started;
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
    console.log("Shared fixture built in " + Math.round(built) + " ms, copied in " + Math.round(performance.now() - started - built) + " ms");
    return { fixture, trees, inUse: false };
  }
  return {
    get,
    test<A extends unknown[]>(body: (...args: A) => Promise<void>): (...args: A) => Promise<void> {
      return async (...args) => {
        const mine: Running<T> = {};
        active = mine;
        try { await running.run(mine, () => body(...args)); }
        catch (error) {
          if (mine.built && mine.built === shared) retire(mine.built);
          throw error;
        }
        // A body that outlived its timeout finishes here after its fixture was retired.
        if (mine.built && mine.built === shared) {
          mine.built.inUse = false;
          roots.push(...mine.built.trees.map(([live]) => live));
        }
      };
    },
  };
}

/** Files that define a helper at the top level get a report at their end; a helper made inside a test has none. */
function onFileEnd(report: () => void): void {
  try { afterAll(report); } catch { /* bun:test refuses hooks inside a running test. */ }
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

/** Copy plain data so a test's changes stay its own. Shared references stay shared within one copy. */
function copyPlain(value: unknown, seen: Map<object, unknown>): unknown {
  if (value === null || typeof value !== "object") return value;
  const known = seen.get(value);
  if (known !== undefined) return known;
  if (ArrayBuffer.isView(value)) {
    const bytes = Buffer.isBuffer(value) ? Buffer.from(value) : value instanceof DataView ? value : (value as Uint8Array).slice();
    seen.set(value, bytes);
    return bytes;
  }
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    for (const [key, item] of value) copy.set(copyPlain(key, seen), copyPlain(item, seen));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    for (const item of value) copy.add(copyPlain(item, seen));
    return copy;
  }
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return value;
  const copy: object = Array.isArray(value) ? [] : Object.create(prototype);
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    const entry = Object.getOwnPropertyDescriptor(value, key)!;
    if (Array.isArray(value) && key === "length") continue;
    if ("value" in entry) { entry.value = copyPlain(entry.value, seen); entry.writable = true; }
    entry.configurable = true;
    Object.defineProperty(copy, key, entry);
  }
  return copy;
}
