import { lstatSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { Checkout, digest, worktrees } from "../branches/branches";
import { said } from "./finish";
import type { Known } from "./forge";
import { items, itemName, type Context, type Ending } from "./item";
import { defaultBranch, start } from "./start";

/** A worktree nobody registered. A person decides `ends` and `purpose`; an entry without `ends` is left alone. */
export interface Entry {
  host: string; name: string; group: "changed files" | "on main" | "probably replaced" | "work of its own"; hints: string[]; ends: Ending | ""; purpose: string; resources?: string[];
  path: string; branch: string; commit: string; last: string; commits: number; files: string;
}
export interface Decision { group?: string; names?: string[]; ends: Ending; purpose: string; resources?: string[] }

const plain = (title: string) => title.replace(/ \(#\d+\)$/, "");
/** What `git status` says of each folder, eight at a time: on a cold disk one large worktree can take seconds. */
async function changes(paths: string[]): Promise<Map<string, string | undefined>> {
  const found = new Map<string, string | undefined>(), rest = [...paths];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let path = rest.shift(); path !== undefined; path = rest.shift()) {
      // Without optional locks Git does not refresh the index file, so reading changes nothing.
      const child = Bun.spawn(["git", "--no-optional-locks", "-C", path, "status", "--porcelain", "-z", "--no-renames", "--untracked-files=all"], { stdin: "ignore", stdout: "pipe", stderr: "ignore", timeout: 60_000 });
      const out = await new Response(child.stdout).text();
      found.set(path, await child.exited === 0 ? out : undefined);
    }
  }));
  return found;
}
/** Changes with every edit, also of a file that was changed or new already. */
const stamp = (path: string, changed: string) => changed ? digest(changed.split("\0").filter(Boolean).map(line => { try { const s = lstatSync(join(path, line.slice(3))); return `${line} ${s.size} ${s.mtimeMs}`; } catch { return line; } }).join("\0")) : "";
function describe(changed: string): string {
  const files = changed.split("\0").filter(Boolean), names = files.map(line => line.slice(3));
  return `${files.length} changed file${files.length > 1 ? "s" : ""}, ${files.every(line => line.startsWith("??")) ? "only new ones" : "not only new ones"}: ${names.slice(0, 3).join(", ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
}

/** Sorts the worktrees without a record. Every hint is a fact to look at; none of them proves that work can go. */
export async function unregistered(c: Context, host: string, known: Known = { pulls: [], closedIssues: [] }): Promise<Entry[]> {
  const checkout = new Checkout({ repo: c.repo, repository: c.repository, run: c.run }), main = `origin/${defaultBranch(checkout)}`, lines = (args: string[]) => checkout.git(args).split("\n").filter(Boolean);
  const all = items(c), registered = new Set(all.map(item => item.worktree)), names = new Set(all.map(item => item.name)), closed = new Set(known.closedIssues);
  const titles = new Set(checkout.git(["log", "--format=%s", main]).split("\n").map(plain));
  const trees = worktrees(checkout).slice(1).filter(tree => !registered.has(tree.path)), state = await changes(trees.filter(t => !t.prunable).map(t => t.path));
  return trees.map(tree => {
    const folder = basename(tree.path), name = itemName(tree.branch ?? (folder === basename(c.repo) ? basename(dirname(tree.path)) : folder), names), hints: string[] = [];
    names.add(name);
    const entry: Entry = { host, name, group: "changed files", hints, ends: "", purpose: "", path: tree.path, branch: tree.branch ?? "", commit: tree.head ?? "", last: "", commits: 0, files: "" };
    const changed = state.get(tree.path);
    // Nobody can say what such a worktree holds, so it needs a decision by name, as one with changed files does.
    if (changed === undefined || !tree.head) { hints.push(tree.prunable ? "its folder is not there: moved or deleted" : "its files could not be read"); return entry; }
    try {
      const own = lines(["log", "--no-merges", "--format=%s", tree.head, "--not", main]), merged = checkout.ok(["merge-base", "--is-ancestor", tree.head, main]);
      if (changed) hints.push(describe(changed));
      if (!merged) {
        if (!lines(["log", "-1", "--format=%H", tree.head, "--not", "--remotes=origin"]).length) hints.push("pushed");
        const holders = lines(["for-each-ref", "--format=%(refname:lstrip=2)", "--contains", tree.head, "refs/heads"]).filter(branch => branch !== tree.branch);
        if (holders.length) hints.push(`contained in ${holders.slice(0, 3).join(", ")}${holders.length > 3 ? ` and ${holders.length - 3} more` : ""}`);
      }
      for (const pull of known.pulls) if (tree.branch && pull.branch === tree.branch) hints.push(`pull request #${pull.number} ${pull.state}`);
      for (const [, number] of (tree.branch ?? "").matchAll(/(?<![\w.])(\d{1,6})(?![\w.])/g)) if (closed.has(Number(number))) hints.push(`issue #${number} is closed`);
      return { ...entry, last: checkout.git(["log", "-1", "--format=%cs", tree.head]).trim(), commits: own.length, files: stamp(tree.path, changed),
        group: changed ? "changed files" : merged ? "on main" : own.length && own.every(title => titles.has(plain(title))) ? "probably replaced" : "work of its own" };
    } catch { hints.push("its commits could not be read"); return entry; }
  });
}

/** Fills one decision in for a group or for names. A name on several hosts is written as `host:name`. */
export function decide(list: Entry[], d: Decision): Entry[] {
  if (d.resources && !d.names) throw new Error("--resource goes with --names: a group can hold worktrees without one");
  // What is only in a worktree's files is on no branch, so nobody decides about it without naming it.
  if (d.group === "changed files") throw new Error(`the group "${d.group}" needs a decision for each worktree by name`);
  if (d.group !== undefined && !list.some(e => e.group === d.group)) throw new Error(`the list has no group "${d.group}"`);
  for (const name of d.names ?? []) {
    const found = list.filter(e => e.name === name || `${e.host}:${e.name}` === name).length;
    if (found !== 1) throw new Error(found ? `"${name}" is on several hosts: write host:name` : `the list has no "${name}"`);
  }
  return list.map(e => e.group === d.group || d.names?.some(name => name === e.name || name === `${e.host}:${e.name}`) ? { ...e, ends: d.ends, purpose: d.purpose, ...(d.resources ? { resources: d.resources } : {}) } : e);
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
    if (stamp(entry.path, changed) !== entry.files) throw new Error("its files changed since the list was written");
    start(c, { name: entry.name, purpose: entry.purpose, ends: entry.ends, resources: entry.resources, here: entry.path, adopted: true });
    result.registered.push(entry.name);
  } catch (error) { result.refused.push(`${entry.name}: ${said(error)}`); }
  return result;
}
