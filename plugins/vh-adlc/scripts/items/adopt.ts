import { Checkout, digest, worktrees } from "../branches/branches";
import { said } from "./finish";
import { items, type Context, type Ending } from "./item";
import { defaultBranch, start } from "./start";

/** A worktree nobody registered. A person fills in `ends` and `purpose`; an entry without `ends` is left alone. */
export interface Entry { name: string; group: "changed files" | "on main" | "probably replaced" | "work of its own" | "not read"; ends: Ending | ""; purpose: string; path: string; branch: string; commit: string; last: string; commits: number; files: string }

const plain = (title: string) => title.replace(/ \(#\d+\)$/, "");
/** What `git status` says of each folder, eight at a time: on a cold disk one large worktree can take seconds. */
async function changes(paths: string[]): Promise<Map<string, string | undefined>> {
  const found = new Map<string, string | undefined>(), rest = [...paths];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let path = rest.shift(); path !== undefined; path = rest.shift()) {
      // Without optional locks Git does not refresh the index file, so reading changes nothing.
      const child = Bun.spawn(["git", "--no-optional-locks", "-C", path, "status", "--porcelain"], { stdin: "ignore", stdout: "pipe", stderr: "ignore", timeout: 60_000 });
      const out = await new Response(child.stdout).text();
      found.set(path, await child.exited === 0 ? out : undefined);
    }
  }));
  return found;
}

export async function unregistered(c: Context): Promise<Entry[]> {
  const checkout = new Checkout({ repo: c.repo, repository: c.repository, run: c.run }), main = `origin/${defaultBranch(checkout)}`;
  const all = items(c), known = new Set(all.map(item => item.worktree)), names = new Set(all.map(item => item.name));
  const titles = new Set(checkout.git(["log", "--format=%s", main]).split("\n").map(plain));
  const trees = worktrees(checkout).slice(1).filter(tree => !known.has(tree.path)), state = await changes(trees.filter(t => !t.prunable).map(t => t.path));
  return trees.map(tree => {
    let name = (tree.path.split("/").at(-1) ?? "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/\.{2,}/g, ".").replace(/^[^A-Za-z0-9]+|\.(json|lock)$/g, "").slice(0, 70) || "worktree";
    for (let n = 2, base = name; names.has(name); n++) name = `${base}-${n}`;
    names.add(name);
    const entry: Entry = { name, group: "not read", ends: "", purpose: "", path: tree.path, branch: tree.branch ?? "", commit: tree.head ?? "", last: "", commits: 0, files: "" };
    const changed = state.get(tree.path);
    if (changed === undefined || !tree.head) return entry;
    try {
      const own = checkout.git(["log", "--no-merges", "--format=%s", tree.head, "--not", main]).split("\n").filter(Boolean);
      const merged = checkout.ok(["merge-base", "--is-ancestor", tree.head, main]);
      return { ...entry, last: checkout.git(["log", "-1", "--format=%cs", tree.head]).trim(), commits: own.length, files: changed ? digest(changed) : "",
        group: changed ? "changed files" : merged ? "on main" : own.length && own.every(title => titles.has(plain(title))) ? "probably replaced" : "work of its own" };
    } catch { return entry; }
  });
}

/** Registers what a person decided in the list. An entry that changed since is refused. It removes nothing. */
export async function adopt(c: Context, list: Entry[]): Promise<{ registered: string[]; refused: string[] }> {
  const result = { registered: [] as string[], refused: [] as string[] };
  const checkout = new Checkout({ repo: c.repo, repository: c.repository, run: c.run }), trees = worktrees(checkout), state = await changes(list.filter(e => e.ends).map(e => e.path));
  for (const entry of list) if (entry.ends) try {
    if (entry.ends !== "merge" && entry.ends !== "word") throw new Error('"ends" takes merge or word');
    const tree = trees.find(t => t.path === entry.path);
    if (!tree || tree.head !== entry.commit || (tree.branch ?? "") !== entry.branch) throw new Error("its commit changed since the list was written");
    const changed = state.get(entry.path);
    if (changed === undefined) throw new Error("its files cannot be read");
    if ((changed ? digest(changed) : "") !== entry.files) throw new Error("its files changed since the list was written");
    start(c, { name: entry.name, purpose: entry.purpose, ends: entry.ends, here: entry.path });
    result.registered.push(entry.name);
  } catch (error) { result.refused.push(`${entry.name}: ${said(error)}`); }
  return result;
}
