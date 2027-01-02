#!/usr/bin/env bun
// Runs `vh-adlc clean` by itself, for the host and for each checkout that uses work items. The hooks start it in the background.
// Nobody waits for it and it tells no chat anything: `status` shows the result of each part.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { constants, homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { alone, stateRoot, type Context, type Item } from "./item";

export interface Size { name: string; bytes: number; unreadable?: true }
export interface Unmatched { count: number; bytes: number }
/** The last run of one part. */
export interface Part { at: string; failed?: string; count: number; freed: number; unmatched?: Unmatched; caches?: Size[] }
/** What one host saved. `days` has the bytes freed per day, in UTC. */
export interface Stored { /** The plugin that wrote it, because `status --hosts` runs without one on another host. */ plugin: string; last?: { at: string; freed: number }; days: Record<string, number>; caches?: Part; checkouts: Record<string, Part> }
export interface Look { state: string; platform: string; now: number; plugin: string; env?: Record<string, string | undefined>; /** What one command may take, in milliseconds. */ limit?: number }

const hour = 3_600_000, day = 24 * hour;
const files = { items: ".vh-adlc/items.yaml", cleanup: ".vh-adlc/cleanup.yaml" };
/** Findings that never make a run of `clean` fail. */
const notes = new Set(["manifest-missing", "default-branch-unknown", "manifest-unmerged", "engine-absent", "siblings-unavailable"]);
const resultFile = (state: string) => join(state, "auto-clean.json"), lookFile = (state: string) => join(state, "auto-clean.look");

/** Notes the checkout that an item was started or adopted in. The note stays when the item ends. */
export function noteCheckout(c: Pick<Context, "state" | "repository">, repo: string): void {
  const folder = join(c.state, c.repository.replace("/", "-"), "checkouts"), path = join(folder, `${Bun.hash(repo).toString(36)}.json`);
  if (existsSync(path)) return;
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  replace(path, { repo });
}
/** A rename replaces the file whole, so a reader never sees half of one. */
function replace(path: string, value: unknown): void {
  const next = `${path}.${process.pid}`;
  writeFileSync(next, JSON.stringify(value) + "\n", { mode: 0o600 }); renameSync(next, path);
}
const parsed = (path: string): unknown => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return undefined; } };
const jsonIn = (folder: string) => { try { return readdirSync(folder).filter(n => n.endsWith(".json")).map(n => parsed(join(folder, n))); } catch { return []; } };
/** Whether a person or an agent started the item. The hook records the worktrees that a client makes, and those say nothing about the repository. */
const chosen = (item: Partial<Item>) => item.ends === "merge" || item.ends === "word" || (item.ends === undefined && typeof item.purpose === "string" && !/^worktree of (claude|codex) chat /.test(item.purpose));

/** The environment without what ties a command to the repository of the chat that started this. */
const clear = (env: Record<string, string | undefined>) => ({ ...Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith("GIT_"))), GIT_NO_LAZY_FETCH: "1" });
/** Which of the two files the default branch has, as it was last fetched. */
function declared(repo: string, env: Record<string, string | undefined>): Set<string> {
  if (!existsSync(repo)) return new Set();
  const r = Bun.spawnSync(["git", "-C", repo, "ls-tree", "--full-tree", "--name-only", "refs/remotes/origin/HEAD", "--", files.items, files.cleanup], { stdin: "ignore", stdout: "pipe", stderr: "ignore", env: { ...clear(env), GIT_CEILING_DIRECTORIES: dirname(repo) } });
  return new Set(r.exitCode === 0 ? r.stdout.toString().split("\n").filter(Boolean) : []);
}
function counting(state: string, env: Record<string, string | undefined>): { repo: string; cleanup: boolean }[] {
  const named = readdirSync(state, { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => [
    ...jsonIn(join(state, d.name, "checkouts")), ...jsonIn(join(state, d.name)).filter(item => chosen((item ?? {}) as Partial<Item>)),
  ]).map(entry => (entry as { repo?: unknown } | null | undefined)?.repo).filter(repo => typeof repo === "string" && isAbsolute(repo)) as string[];
  return [...new Set(named)].sort().map(repo => ({ repo, has: declared(repo, env) })).filter(({ has }) => has.has(files.items)).map(({ repo, has }) => ({ repo, cleanup: has.has(files.cleanup) }));
}
/** The checkouts on this host that take part. */
export const checkouts = (state: string, env: Record<string, string | undefined> = process.env): string[] => existsSync(state) ? counting(state, env).map(c => c.repo) : [];

/** What this host saved, or nothing when it never ran or the file cannot be used. */
export function results(state: string): Stored | undefined {
  const found = parsed(resultFile(state)) as Partial<Stored> | null | undefined;
  return found && typeof found.plugin === "string" && found.days && found.checkouts ? found as Stored : undefined;
}
/** A time that is still to come is from a clock that was wrong, so it does not hold anything up. */
const passed = (at: number, now: number, wait: number) => !(at <= now && now - at < wait);
/** The hooks ask this each time, so it reads one small file. */
export function lookDue(state: string, now: number): boolean {
  let last: string;
  try { last = readFileSync(lookFile(state), "utf8"); } catch { return true; }
  return passed(last.trim() ? Number(last) : NaN, now, hour);
}

const size = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
type Read = Pick<Part, "count" | "freed" | "unmatched" | "caches">;
/** The numbers of a report, or nothing when one of them is missing. */
function numbers(kind: "caches" | "checkout", data: any): Read | undefined {
  if (!data || !size(data.freed_bytes)) return undefined;
  if (kind === "checkout") {
    if (!Array.isArray(data.removed) || !size(data.unmatched?.count) || !size(data.unmatched.bytes)) return undefined;
    return { count: data.removed.length, freed: data.freed_bytes, unmatched: { count: data.unmatched.count, bytes: data.unmatched.bytes } };
  }
  if (!size(data.entries) || !Array.isArray(data.caches) || !data.caches.every((c: any) => c && /^[a-z0-9-]{1,20}$/.test(c.name) && size(c.bytes))) return undefined;
  return { count: data.entries, freed: data.freed_bytes, caches: data.caches.map((c: any): Size => ({ name: c.name, bytes: c.bytes, ...(c.unreadable ? { unreadable: true } : {}) })) };
}
/** Runs the command once. `failed` is its one code, unless it gave `wanted`. */
function once(argv: string[], kind: "caches" | "checkout", wanted: "answered" | "pass", env: Record<string, string | undefined>, limit: number): { failed?: string; read?: Read } {
  let r;
  try { r = Bun.spawnSync(argv, { cwd: homedir(), stdin: "ignore", stdout: "pipe", stderr: "ignore", env, timeout: limit, killSignal: "SIGKILL" }); } catch { return { failed: "no-binary" }; }
  if (r.exitedDueToTimeout) return { failed: "timeout" };
  const code = r.exitCode ?? 128 + (constants.signals[r.signalCode as NodeJS.Signals] ?? 0), out = r.stdout.toString(), exit = `exit-${code}`;
  if (!out.trim() && code !== 0) return { failed: exit };
  let report: any;
  try { report = JSON.parse(out); } catch { return { failed: "unreadable" }; }
  const findings = report?.findings;
  if (report?.command !== "clean" || !Array.isArray(findings) || !findings.every(f => typeof f?.code === "string" && /^[a-z][a-z0-9-]{0,60}$/.test(f.code))) return { failed: "unreadable" };
  const read = numbers(kind, report.data);
  if (code === 0 && report.result === wanted && read) return { read };
  return { failed: findings.find(f => !notes.has(f.code))?.code ?? (code === 0 ? "unreadable" : exit), ...(read ? { read } : {}) };
}
/** Cleans one part: first a dry run, and the real one only when that was good. */
function part(binary: string | undefined, kind: "caches" | "checkout", args: string[], at: string, env: Record<string, string | undefined>, limit: number): Part {
  if (!binary) return { at, failed: "no-binary", count: 0, freed: 0 };
  const dry = once([binary, "clean", ...args, "--dry-run"], kind, "answered", env, limit);
  if (dry.failed) return { at, ...dry.read, failed: dry.failed, count: 0, freed: 0 };
  const real = once([binary, "clean", ...args], kind, "pass", env, limit);
  return { at, count: 0, freed: 0, ...real.read, ...(real.failed ? { failed: real.failed } : {}) };
}
/** The binary that matches the plugin's lock file. Nothing is downloaded for it, and one on PATH does not count. */
function installed(plugin: string, env: Record<string, string | undefined>, limit: number): string | undefined {
  try {
    const r = Bun.spawnSync(["bash", join(plugin, "scripts/ensure-vh-adlc.sh"), "--offline"], { cwd: homedir(), stdin: "ignore", stdout: "pipe", stderr: "ignore", env, timeout: limit, killSignal: "SIGKILL" }), path = r.stdout.toString().trim();
    return r.exitCode === 0 && isAbsolute(path) && !path.includes("\n") ? path : undefined;
  } catch { return undefined; }
}

/** Runs what is due, unless another look runs or the last one was less than an hour ago. */
export function autoClean(o: Look): void {
  if (o.platform !== "linux" || !existsSync(o.state)) return;
  // The process of a lock this old is gone, and its number may belong to another one by now.
  const lock = join(o.state, "auto-clean.lock");
  try { if (Date.now() - statSync(lock).mtimeMs > day) rmSync(lock, { force: true }); } catch { /* there is none */ }
  let mine = false;
  try { alone({ state: o.state, repository: "." } as Context, "auto-clean", () => { mine = true; look(o); }); } catch (error) {
    if (mine || !/is being changed by process/.test(String(error))) throw error;
  }
}
function look({ state, now, plugin, env: given = process.env, limit = 10 * 60_000 }: Look): void {
  if (!lookDue(state, now)) return;
  writeFileSync(lookFile(state), String(now), { mode: 0o600 });
  const env = clear(given), all = counting(state, given), before = results(state), at = new Date(now).toISOString(), today = at.slice(0, 10);
  const cleaned = all.filter(c => c.cleanup).map(c => c.repo);
  // A result that nothing will renew any more would stay a failure for ever.
  const next: Stored = {
    plugin, ...(before?.last ? { last: before.last } : {}), days: recent(before?.days ?? {}, now), ...(before?.caches && all.length ? { caches: before.caches } : {}),
    checkouts: Object.fromEntries(Object.entries(before?.checkouts ?? {}).filter(([repo]) => cleaned.includes(repo))),
  };
  const due = (last: Part | undefined, wait: number) => !last || last.failed !== undefined || passed(Date.parse(last.at), now, wait);
  const caches = all.length > 0 && due(next.caches, day), repos = cleaned.filter(repo => due(next.checkouts[repo], 6 * hour));
  if (!caches && !repos.length) { if (before) replace(resultFile(state), next); return; }
  const binary = installed(plugin, env, limit);
  let freed = 0;
  // Saved after each part, so a run that is cut off keeps what it did.
  const done = (result: Part) => { freed += result.freed; next.last = { at, freed }; if (result.freed) next.days[today] = (next.days[today] ?? 0) + result.freed; replace(resultFile(state), next); };
  if (caches) done(next.caches = part(binary, "caches", ["--caches"], at, env, limit));
  for (const repo of repos) done(next.checkouts[repo] = part(binary, "checkout", ["--repo", repo], at, env, limit));
}
/** The days of the last 30, with today. */
export const recent = (days: Record<string, number>, now: number): Record<string, number> => { const first = new Date(now - 29 * day).toISOString().slice(0, 10); return Object.fromEntries(Object.entries(days).filter(([date, bytes]) => date >= first && size(bytes))); };

// cli.ts also holds this code when it is sent to another host as one file, so `import.meta.main` would be true there too.
if (Bun.main.endsWith("/auto-clean.ts")) {
  try { autoClean({ state: stateRoot(), platform: process.env.VH_ADLC_ITEMS_PLATFORM ?? process.platform, now: Date.now(), plugin: resolve(import.meta.dir, "../..") }); } catch (error) {
    console.error(`${new Date().toISOString()} auto-clean: ${error instanceof Error ? error.message : String(error)}`);
  }
}
