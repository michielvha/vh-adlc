import { basename, join } from "node:path";
import type { Run } from "../branches/branches";
import { readYAML } from "../settings-file";
import type { Settings } from "./item";

export const settingsPath = ".vh-adlc/items.yaml";
const fail = (reason: string): never => { throw new Error(`${settingsPath}: ${reason}`); };
const texts = (value: unknown, field: string): string[] =>
  Array.isArray(value) && value.every(v => typeof v === "string" && v.trim() !== "") ? value as string[] : fail(`${field} must be a list of paths`);
function record(value: unknown, field: string, known: string[]): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return fail(`${field} must be a mapping`);
  const extra = Object.keys(value).find(key => !known.includes(key));
  if (extra) fail(`${field} has an unknown field "${extra}"`);
  return value as Record<string, unknown>;
}

/** The settings on the fetched default branch, or undefined when the repository has none. `repo` is the main checkout.
 * `worktrees` stays as written, relative to the main checkout, because each host has its own. */
export function settings(run: Run, repo: string, main: string): Settings | undefined {
  const git = (...args: string[]) => run(["git", "-C", repo, ...args]);
  const tip = git("rev-parse", "--verify", "--quiet", `refs/remotes/origin/${main}^{commit}`);
  if (tip.code !== 0) throw new Error(`origin/${main} is not fetched yet`);
  const revision = tip.stdout.trim(), listed = git("ls-tree", "--name-only", revision, "--", settingsPath);
  if (listed.code !== 0) throw new Error(`reading ${settingsPath} failed: ${listed.stderr.trim()}`);
  if (!listed.stdout.trim()) return undefined;
  const text = git("show", `${revision}:${settingsPath}`);
  if (text.code !== 0) throw new Error(`reading ${settingsPath} failed: ${text.stderr.trim()}`);
  const v = record(readYAML(Buffer.from(text.stdout), fail), "the file", ["schema_version", "scripts", "resources", "disposable", "max_running", "worktrees"]);
  if (v.schema_version !== 1) fail("schema_version must be 1");
  const max = v.max_running ?? undefined, folder = v.worktrees ?? join("..", `${basename(repo)}-wt`);
  if (max !== undefined && (!Number.isSafeInteger(max) || (max as number) < 1)) fail("max_running must be a whole number from 1");
  if (typeof folder !== "string" || !folder.trim()) return fail("worktrees must be a folder");
  const scripts = texts(v.scripts ?? [], "scripts");
  if (scripts.some(path => path.startsWith("/") || path.startsWith(":") || path.split("/").includes(".."))) fail("scripts must be paths inside the repository");
  const resources: Settings["resources"] = {};
  for (const [name, value] of Object.entries(record(v.resources ?? {}, "resources", Object.keys(v.resources ?? {})))) {
    const { create, remove } = record(value, `resource ${name}`, ["create", "remove"]);
    if (typeof create !== "string" || !create.trim() || typeof remove !== "string" || !remove.trim()) return fail(`resource ${name} needs a create and a remove command`);
    resources[name] = { create, remove };
  }
  return { revision, scripts, resources, disposable: texts(v.disposable ?? [], "disposable"), max_running: max as number | undefined, worktrees: folder };
}
