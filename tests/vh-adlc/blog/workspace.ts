// The fixture project's files, as the visual reading scenarios in run.ts check them.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { git } from "../lifecycle/fixtures";

export const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
export const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

export function files(root: string, skip: string[] = []): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir)) {
      const path = join(dir, e);
      if ([".git", ...skip].includes(e)) continue;
      if (lstatSync(path).isDirectory()) walk(path); else found.push(path);
    }
  };
  if (existsSync(root)) walk(root);
  return found.sort();
}

/** File hashes under a root, leaving out .git and the run's .scratch directory. */
export const tree = (root: string) => Object.fromEntries(files(root, [".scratch"]).map(p => [relative(root, p), sha(p)]));

/**
 * Creates the run's scratch directory and returns it for TMPDIR. A rendered run gets the directory outside the
 * project, so a screenshot it saves inside the project is seen. The others keep .scratch/ in the project,
 * excluded from Git and from the file checks.
 */
export function setUpScratch(project: string, rendered: boolean, outside: string): string {
  if (rendered) {
    mkdirSync(outside);
    return outside;
  }
  const scratch = join(project, ".scratch");
  mkdirSync(scratch);
  appendFileSync(join(project, ".git/info/exclude"), ".scratch/\n");
  return scratch;
}

/** Changed and added paths; for a rendered run also the added ones Git ignores. */
export function changedPaths(project: string, rendered: boolean): string[] {
  const untracked = ["ls-files", "--others", ...(rendered ? [] : ["--exclude-standard"])];
  return [git(project, "diff", "--name-only"), git(project, ...untracked)].flatMap(v => v.split("\n")).filter(Boolean);
}

/**
 * True when every image file in the project, and every file an image token resolves to, matches one present before
 * the run. In a run that is not rendered, image files under .scratch/ are left out.
 */
export function imagesAreSupplied(project: string, rendered: boolean, targets: string[], before: Record<string, string>): boolean {
  const supplied = new Set(Object.entries(before).filter(([p]) => IMAGE_EXT.test(p)).map(([, h]) => h));
  const images = files(project, rendered ? [] : [".scratch"]).filter(p => IMAGE_EXT.test(p));
  return [...images, ...targets].every(p => supplied.has(sha(p)));
}
