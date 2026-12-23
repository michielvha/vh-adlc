// A commit's tree as files, byte for byte. A spec review reads it (review-route.ts), and settings are read from it (settings.ts).
import { createHash } from "node:crypto";
import { chmodSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, symlinkSync, writeFileSync } from "node:fs";
import { byteRecords } from "./git-paths";

function git(repo: string, args: string[], input?: Uint8Array): Buffer {
  const run = Bun.spawnSync(["git", "--no-replace-objects", ...args], { cwd: repo, stdin: input, stdout: "pipe", stderr: "pipe", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } });
  if (run.exitCode !== 0) throw Error(`git ${args[0]} failed`);
  return run.stdout as Buffer;
}
export type TreeEntry = { mode: string; oid: string; path: Buffer };
/** Every entry of the commit's tree, read past any replacement object. */
export function treeEntries(repo: string, commit: string): TreeEntry[] {
  return byteRecords(git(repo, ["ls-tree", "-r", "-z", "--full-tree", commit])).map(record => {
    const tab = record.indexOf(9), [mode, , oid] = record.subarray(0, tab).toString("ascii").split(" ");
    return { mode: mode!, oid: oid!, path: record.subarray(tab + 1) };
  });
}
/** The raw content of each distinct blob, all in memory; one the repository does not hold is left out. */
function rawBlobs(repo: string, wanted: string[]): Map<string, Buffer> {
  const oids = [...new Set(wanted)], held = new Map<string, Buffer>();
  if (!oids.length) return held;
  const out = git(repo, ["cat-file", "--batch"], Buffer.from(oids.map(oid => `${oid}\n`).join("")));
  let at = 0;
  for (const oid of oids) {
    const end = out.indexOf(10, at), [, type, size] = out.subarray(at, end).toString("ascii").split(" ");
    at = end + 1;
    if (size === undefined) continue;
    if (type === "blob") held.set(oid, out.subarray(at, at + Number(size)));
    at += Number(size) + 1;
  }
  return held;
}
const blobId = (content: Buffer, oid: string) => createHash(oid.length === 64 ? "sha256" : "sha1").update(`blob ${content.length}\0`).update(content).digest("hex");
const inside = (dir: string, path: Buffer) => Buffer.concat([Buffer.from(`${dir}/`), path]);

const MAX_LINKS = 40;
/** One spelling for the names a case-insensitive file system treats as the same file. */
const foldCase = (path: string) => path.normalize("NFC").toLowerCase().toUpperCase().toLowerCase().normalize("NFC");
const readable = (path: string) => Buffer.from(path, "latin1").toString();
/** Follows a path through the tree by its raw names, one part at a time, so no file system has a say in what a name means. */
export class TreeIndex {
  private entries = new Map<string, TreeEntry>();
  private directories = new Set([""]);
  private spellings: Map<string, string> | undefined;
  constructor(entries: TreeEntry[]) {
    for (const entry of entries) {
      const path = entry.path.toString("latin1");
      if (entry.mode === "160000") this.directories.add(path); else this.entries.set(path, entry);
      for (let at = path.lastIndexOf("/"); at > 0; at = path.lastIndexOf("/", at - 1)) this.directories.add(path.slice(0, at));
    }
  }
  /**
   * Where `path` ends, and each link, file and directory on the way, a directory as an empty one (mode 160000): a link
   * may climb back out of it. `links` gives a link's target. When a part is absent, `spelled` is the path the commit
   * has instead in another letter case, if there is one.
   */
  follow(path: Buffer, links: (entry: TreeEntry) => Buffer): { end: "file" | "directory" | "absent" | "outside"; via: TreeEntry[]; spelled?: string } {
    const via: TreeEntry[] = [], done: string[] = [];
    let parts = path.toString("latin1").split("/"), followed = 0;
    while (parts.length) {
      const part = parts.shift()!;
      if (part === "" || part === ".") continue;
      if (part === "..") { if (done.pop() === undefined) return { end: "outside", via }; continue; }
      const at = [...done, part].join("/"), entry = this.entries.get(at);
      if (!entry) { if (!this.directories.has(at)) { const spelled = this.spelling(at); return { end: "absent", via, ...(spelled === undefined ? {} : { spelled }) }; } via.push({ mode: "160000", oid: "", path: Buffer.from(at, "latin1") }); done.push(part); continue; }
      via.push(entry);
      if (entry.mode !== "120000") return { end: parts.length ? "absent" : "file", via };
      const target = links(entry).toString("latin1");
      if (target.startsWith("/") || ++followed > MAX_LINKS) return { end: "outside", via };
      parts = [...target.split("/"), ...parts];
    }
    return { end: "directory", via };
  }
  private spelling(path: string): string | undefined {
    this.spellings ??= new Map([...this.entries.keys(), ...this.directories].map(name => [foldCase(readable(name)), readable(name)]));
    return this.spellings.get(foldCase(readable(path)));
  }
}
/** Reads link targets of `entries`, once each. */
export function linkTargets(repo: string, entries: TreeEntry[]): (entry: TreeEntry) => Buffer {
  const held = rawBlobs(repo, entries.filter(entry => entry.mode === "120000").map(entry => entry.oid));
  return entry => { const target = held.get(entry.oid); if (!target) throw Error(`the repository does not hold the link ${entry.path}`); return target; };
}

/**
 * The first path at which `dir` is not exactly the commit's tree: a path missing or extra, or another type, mode or
 * content. A submodule is an empty directory, because its commit is not in this repository.
 */
export const treeDifference = (repo: string, commit: string, dir: string) => difference(treeEntries(repo, commit), dir);
function difference(entries: TreeEntry[], dir: string): string | undefined {
  const files = new Map<string, TreeEntry>(), directories = new Set<string>();
  for (const entry of entries) {
    const path = entry.path.toString("latin1");
    if (entry.mode === "160000") directories.add(path); else files.set(path, entry);
    for (let at = path.lastIndexOf("/"); at > 0; at = path.lastIndexOf("/", at - 1)) directories.add(path.slice(0, at));
  }
  const walk = (at: Buffer): string | undefined => {
    for (const name of readdirSync(at.length ? inside(dir, at) : dir, { encoding: "buffer" })) {
      const path = at.length ? Buffer.concat([at, Buffer.from("/"), name]) : name, key = path.toString("latin1"), full = inside(dir, path);
      const info = lstatSync(full);
      if (info.isDirectory()) {
        if (!directories.delete(key)) return path.toString();
        const found = walk(path);
        if (found !== undefined) return found;
        continue;
      }
      const entry = files.get(key), mode = info.isSymbolicLink() ? "120000" : !info.isFile() ? "" : info.mode & 0o111 ? "100755" : "100644";
      // Git reads the old group-writable mode as an ordinary file.
      if (!entry || (entry.mode === "100664" ? "100644" : entry.mode) !== mode) return path.toString();
      if (blobId(mode === "120000" ? readlinkSync(full, { encoding: "buffer" }) : readFileSync(full), entry.oid) !== entry.oid) return path.toString();
      files.delete(key);
    }
    return undefined;
  };
  const found = walk(Buffer.alloc(0)), [missing] = [...files.keys(), ...directories];
  return found ?? (missing === undefined ? undefined : Buffer.from(missing, "latin1").toString());
}

/**
 * Writes these entries of a tree to the empty directory `dir` from their raw blobs, and fails, naming the path, when the
 * result is not exactly them. `git archive` and `git checkout-index` both apply attributes, from the commit, the
 * repository and the user, which leave files out or change their content.
 */
export function writeEntries(repo: string, entries: TreeEntry[], dir: string) {
  const content = rawBlobs(repo, entries.filter(entry => entry.mode !== "160000").map(entry => entry.oid));
  const links: (() => void)[] = [];
  const writing = (path: Buffer, write: () => void) => { try { write(); } catch (error) { throw Error(`the export could not hold ${path} as the commit has it: ${(error as Error).message}`); } };
  for (const { mode, path } of entries) writing(path, () => {
    if (path.toString("latin1").split("/").some(part => part === "" || part === "." || part === ".." || part.toLowerCase() === ".git")) throw Error("not a usable path");
    const parent = path.lastIndexOf(47);
    mkdirSync(mode === "160000" ? inside(dir, path) : parent < 0 ? dir : inside(dir, path.subarray(0, parent)), { recursive: true });
  });
  for (const { mode, oid, path } of entries) {
    if (mode === "160000") continue;
    const bytes = content.get(oid), full = inside(dir, path);
    if (!bytes) throw Error(`the export could not hold ${path} as the commit has it: the repository does not hold its content`);
    // Links come last, so no file is ever written through one.
    if (mode === "120000") links.push(() => writing(path, () => symlinkSync(bytes, full)));
    else writing(path, () => { writeFileSync(full, bytes, { flag: "wx" }); chmodSync(full, mode === "100755" ? 0o755 : 0o644); });
  }
  for (const link of links) link();
  const found = difference(entries, dir);
  if (found !== undefined) throw Error(`the export differs from the commit at ${found}`);
}
