// The local files a finished worktree would take with it. Only what removing it would really lose is saved.
import { chmodSync, closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, dirname, join, relative } from "node:path";
import type { Context, Item } from "./item";

/** Folders whose content a tool makes again. A file with such a name is not one. */
const remade = new Set(["node_modules", "bower_components", ".venv", "venv", "__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache", ".tox", ".cache", ".parcel-cache", ".turbo", ".next", ".nuxt", ".svelte-kit", ".gradle", ".terraform", "dist", "build", "out", "target", "coverage", ".nyc_output", "test-results", "playwright-report"]);
const root = (c: Context) => join(dirname(c.state), "saved", c.repository.replace("/", "-"));
/** Read in pieces, because a local file can be larger than the memory. */
function hash(path: string): string {
  const sum = createHash("sha256"), piece = Buffer.alloc(1 << 20), fd = openSync(path, "r");
  try { for (let n = readSync(fd, piece); n > 0; n = readSync(fd, piece)) sum.update(piece.subarray(0, n)); } finally { closeSync(fd); }
  return sum.digest("hex");
}
const under = (path: string, listed: string) => { const at = listed.replace(/\/+$/, ""); return path === at || path.startsWith(`${at}/`); };

/** Every file below `path`, without following links and without entering a folder that `skip` names. */
function files(path: string, skip: (folder: string) => boolean = () => false): string[] {
  const stat = lstatSync(path);
  if (stat.isFile()) return [path];
  if (!stat.isDirectory() || skip(path)) return [];
  return readdirSync(path).sort().flatMap(name => files(join(path, name), skip));
}
const cached = (folder: string) => remade.has(basename(folder)) || existsSync(join(folder, "CACHEDIR.TAG"));

/** The files under Git's ignored paths that no tool, list or link accounts for. */
function candidates(c: Context, tree: string): string[] {
  const found = c.run(["git", "-C", tree, "ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--directory"]);
  if (found.code !== 0 || found.timedOut || found.stderr.trim() || (found.stdout && !found.stdout.endsWith("\0"))) throw new Error(`cannot list its ignored files: ${found.stderr.trim()}`);
  const listed = (path: string) => c.settings.disposable.some(entry => under(relative(tree, path), entry));
  return found.stdout.split("\0").filter(Boolean).flatMap(path => files(join(tree, path.replace(/\/$/, "")), folder => listed(folder) || cached(folder))).filter(path => !listed(path) && !/\.tsbuildinfo$|(^|\/)\.DS_Store$/.test(path));
}

/** The content of what the start and the resource commands put there, to recognise it again at the end. */
export const written = (c: Context, tree: string): Record<string, string> =>
  Object.fromEntries(candidates(c, tree).map(path => [relative(tree, path), hash(path)]));

export interface Saved { folder: string; path: string; bytes: number }
export function saved(c: Context): Saved[] {
  if (!existsSync(root(c))) return [];
  return readdirSync(root(c)).sort().flatMap(name => { const folder = join(root(c), name); return files(folder).map(path => ({ folder, path: relative(folder, path), bytes: lstatSync(path).size })); });
}

/** Copies what would be lost, before the worktree goes. The originals go with it, so a cut-off run still has them. */
export function save(c: Context, item: Item): string[] {
  const tree = item.worktree!, folder = join(root(c), `${item.name}-${item.id}`), done: string[] = [];
  let kept: Map<number, string[]> | undefined;
  for (const path of candidates(c, tree)) {
    const name = relative(tree, path), size = lstatSync(path).size, content = hash(path), main = join(item.repo, name);
    if (item.written?.[name] === content) continue;
    if (existsSync(main) && lstatSync(main).isFile() && lstatSync(main).size === size && hash(main) === content) continue;
    if (!kept) { kept = new Map(); for (const s of saved(c)) kept.set(s.bytes, [...(kept.get(s.bytes) ?? []), join(s.folder, s.path)]); }
    if (kept.get(size)?.some(other => hash(other) === content)) continue;
    let to = join(folder, name);
    for (let n = 2; existsSync(to); n++) to = join(folder, `${name}.${n}`);
    mkdirSync(root(c), { recursive: true, mode: 0o700 }); mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
    // Outside the folder until it is whole, so a cut-off copy never looks like a saved file.
    const part = join(dirname(root(c)), `.part-${item.id}`);
    copyFileSync(path, part); chmodSync(part, 0o600);
    if (hash(part) !== content) throw new Error(`${name} changed while it was being saved`);
    renameSync(part, to);
    kept.set(size, [...(kept.get(size) ?? []), to]); done.push(`${name} in ${folder}`);
  }
  return done;
}
