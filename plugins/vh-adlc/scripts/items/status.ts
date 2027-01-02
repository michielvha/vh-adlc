import { join } from "node:path";
import { Checkout, worktrees } from "../branches/branches";
import { recent, results, type Part, type Size, type Unmatched } from "./auto-clean";
import { holding, prove, said, tipOf } from "./finish";
import type { Forge } from "./forge";
import { saved, type Saved } from "./saved";
import { items, quote, type Context, type Item } from "./item";

export interface Row { name: string; purpose: string; state: "finished" | "open"; notes: string[]; next?: string }
export interface HostStatus { host: string; items: Row[]; unregistered: { path: string; branch?: string }[]; saved: Saved[]; unread: string[]; hooks?: string; cleaned?: Cleaned }
/** The one result of the automatic cleanup on a host. `next` shows more about a failure, on that host. */
export type Cleaned = { state: "other platform" } | { state: "not yet" } | { state: "failed"; at: string; code: string; next: string } | { state: "worked"; at: string; freed: number; month: number; unmatched?: Unmatched; caches: Size[] };

/** Everything about the items of one host. It writes no record, removes nothing and moves no branch. */
export function status(c: Context, forge: Forge, host: string): HostStatus {
  const result: HostStatus = { host, items: [], unregistered: [], saved: [], unread: [] };
  let checkout: Checkout, trees: ReturnType<typeof worktrees>, all: Item[];
  try {
    checkout = new Checkout({ repo: c.repo, repository: c.repository, run: c.run }); trees = worktrees(checkout); all = items(c);
  } catch (error) { return { ...result, unread: [said(error)] }; }
  const known = new Set(all.map(item => item.worktree));
  result.unregistered = trees.slice(1).filter(tree => !known.has(tree.path)).map(({ path, branch }) => ({ path, ...(branch ? { branch } : {}) }));
  for (const item of all) try { result.items.push(row(c, checkout, item, forge)); } catch (error) {
    result.items.push({ name: item.name, purpose: item.purpose, state: "open", notes: ["not read"] });
    result.unread.push(`${item.name}: ${said(error)}`);
  }
  try { result.saved = saved(c); } catch (error) { result.unread.push(`saved local files: ${said(error)}`); }
  return result;
}

/** Reads what the automatic cleanup saved on this host. */
export function cleaned(state: string, platform: string, now: number): Cleaned {
  if (platform !== "linux") return { state: "other platform" };
  const found = results(state), last = found?.last;
  if (!found || !last) return { state: "not yet" };
  const checkouts = Object.entries(found.checkouts).sort(([a], [b]) => a < b ? -1 : 1), broken = checkouts.find(([, part]) => part.failed);
  const failed = (part: Part, next: string): Cleaned => ({ state: "failed", at: part.at, code: part.failed!, next: part.failed === "no-binary" ? `bash ${quote(join(found.plugin, "scripts/ensure-vh-adlc.sh"))}` : next });
  if (found.caches?.failed) return failed(found.caches, "vh-adlc clean --caches --dry-run");
  if (broken) return failed(broken[1], `vh-adlc clean --dry-run --repo ${quote(broken[0])}`);
  // All checkouts look at the same /tmp, each with its own rules. What no rule of any of them names is at most the smallest count.
  const unmatched = checkouts.flatMap(([, part]) => part.unmatched ?? []).sort((a, b) => a.count - b.count)[0];
  return { state: "worked", ...last, month: Object.values(recent(found.days, now)).reduce((n, bytes) => n + bytes, 0), ...(unmatched?.count ? { unmatched } : {}), caches: [...found.caches?.caches ?? []].sort((a, b) => b.bytes - a.bytes) };
}

function row(c: Context, checkout: Checkout, item: Item, forge: Forge): Row {
  const base = { name: item.name, purpose: item.purpose }, chats = item.chats.filter(chat => c.running(chat.id));
  if (item.into && !item.worktree) return { ...base, state: "open", notes: [`in ${item.into.name}, and ends with it`, ...item.chats.map(chat => `archive Claude chat ${chat.id}`)] };
  const proof = item.ended ?? prove(c, checkout, item, tipOf(checkout, item.branch), {});
  if ("reason" in proof && proof.unread) throw new Error(proof.reason);
  if (!("reason" in proof)) {
    const waiting = item.bare ? item.chats.map(chat => `archive Claude chat ${chat.id}`) : [];
    return { ...base, state: "finished", notes: [...holding(c, checkout, item), ...waiting], next: item.bare && item.chats[0] ? `finish --archived ${item.chats[0].id}` : `finish ${item.name}` };
  }
  const notes = item.ends === "word" ? ["ends by a word"] : [];
  for (const chat of chats) notes.push(`${chat.harness} chat ${chat.id} runs${c.waiting?.(chat.id) ? `, waits for: ${c.waiting(chat.id)}` : ""}`);
  if (!chats.length && item.worktree) {
    const read = (...args: string[]) => checkout.git(["--no-optional-locks", "-C", item.worktree!, ...args]).split("\n").filter(Boolean).length;
    const loose = read("log", "--format=%H", item.branch, "--not", "--remotes", item.start), changed = read("status", "--porcelain");
    if (loose) notes.push(`${loose} commit${loose > 1 ? "s" : ""} not pushed`);
    if (changed) notes.push(`${changed} changed file${changed > 1 ? "s" : ""}`);
  }
  const open = forge.open.filter(pull => pull.branch === item.branch);
  for (const pull of open) {
    if (pull.conflict) notes.push(`#${pull.number} conflicts with its base`);
    if (pull.failing.length) notes.push(`#${pull.number} fails: ${pull.failing.join(", ")}`);
  }
  if (!open.length) for (const pull of forge.closed) if (pull.branch === item.branch && !item.earlier.includes(pull.number)) notes.push(`#${pull.number} was closed without a merge`);
  if (item.waits) notes.push(forge.cleared.includes(item.waits) ? `no longer waits for ${item.waits}` : `waits for ${item.waits}`);
  return { ...base, state: "open", notes };
}

const broke = (h: HostStatus) => h.cleaned?.state === "failed";
/** `clean` needs every read to have worked and nothing to be left. */
export function verdict(hosts: HostStatus[], forge: Forge): "clean" | "left" | "incomplete" {
  if (forge.unread.length || hosts.some(h => h.unread.length)) return "incomplete";
  return forge.decisions.length || hosts.some(h => h.items.length || h.unregistered.length || h.saved.length || h.hooks || broke(h)) ? "left" : "clean";
}

/** Names what is left, so that nobody has to work out why the result is not clean. */
function remains(hosts: HostStatus[], forge: Forge): string {
  const total = (of: (h: HostStatus) => number) => hosts.reduce((n, h) => n + of(h), 0), state = (s: Row["state"]) => total(h => h.items.filter(i => i.state === s).length);
  const work = ([[forge.decisions.length, "for the owner"], [state("finished"), "finished, not cleaned"], [state("open"), "open"], [total(h => new Set(h.saved.map(s => s.folder)).size), "saved local files"], [total(h => h.unregistered.length), "not registered"], [total(h => broke(h) ? 1 : 0), `failed cleanup${total(h => broke(h) ? 1 : 0) > 1 ? "s" : ""}`]] as const).filter(([n]) => n).map(([n, what]) => `${n} ${what}`);
  if (!hosts.some(h => h.hooks)) return work.join(", ");
  return work.length ? `${work.join(", ")}, and the hooks need a step in Codex` : "no work; only the hooks need a step in Codex, named above";
}

const gib = 2 ** 30, mib = 2 ** 20;
const room = (bytes: number) => bytes >= 100 * gib ? `${Math.round(bytes / gib)} GiB` : bytes >= gib ? `${(bytes / gib).toFixed(1)} GiB` : bytes >= mib ? `${Math.round(bytes / mib)} MiB` : bytes ? "under 1 MiB" : "nothing";
/** A time as somebody here reads it, also when another host wrote it. */
function when(at: string, now: number): string {
  const two = (n: number) => String(n).padStart(2, "0"), date = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, t = new Date(at), today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  return `${date(t) === date(today) ? "today" : date(t) === date(yesterday) ? "yesterday" : date(t)} ${two(t.getHours())}:${two(t.getMinutes())}`;
}
function cleanup(host: string, c: Cleaned, now: number): string[] {
  if (c.state === "other platform") return [`${host}  cleanup runs on Linux only`];
  if (c.state === "not yet") return [`${host}  has not run yet`];
  if (c.state === "failed") return [`${host}  failed ${when(c.at, now)}: ${c.code} -> ${c.next}`];
  const first = `${host}  ${when(c.at, now)}: ${room(c.freed)}; in 30 days ${room(c.month)}${c.unmatched ? `. No rule matched ${c.unmatched.count} thing${c.unmatched.count > 1 ? "s" : ""} in /tmp, ${room(c.unmatched.bytes)}` : ""}`;
  return [first, ...(c.caches.length ? [`${" ".repeat(host.length)}  caches: ${c.caches.map(s => `${s.name} ${room(s.bytes)}${s.unreadable ? " (not read in full)" : ""}`).join(", ")}`] : [])];
}

/** What needs somebody comes first. `short` counts the worktrees without a record and the decisions without a reply line. */
export function render(hosts: HostStatus[], forge: Forge, short = false, now = Date.now()): string {
  const lines: string[] = [], section = (title: string, count: number, rows: string[]) => { if (count) lines.push(`${title} (${count})`, ...rows.map(r => `  ${r}`), ""); };
  const rows = (state: Row["state"]) => hosts.flatMap(h => h.items.filter(i => i.state === state).map(i => `${h.host}  ${i.name}: ${[i.purpose, ...i.notes].join("; ")}${i.next ? ` -> ${i.next}` : ""}`));
  const listed = (title: string, found: string[]) => section(title, found.length, found);
  const ready = forge.decisions.filter(d => d.reply), rest = forge.decisions.filter(d => !d.reply), unread = [...forge.unread, ...hosts.flatMap(h => h.unread.map(u => `${h.host}  ${u}`))];
  section("Waits for the owner", forge.decisions.length, [...ready.map(d => `#${d.number} ${d.title}: reply "${d.reply}"  ${d.url}`), ...(!short ? rest.map(d => `#${d.number} ${d.title}: no reply line  ${d.url}`) : rest.length ? [`${rest.length} more without a reply line`] : [])]);
  listed("Not read", unread);
  listed("Hooks", hosts.flatMap(h => h.hooks ? [`${h.host}  ${h.hooks}`] : []));
  listed("Finished, not cleaned", rows("finished"));
  listed("Open", rows("open"));
  listed("Saved local files", hosts.flatMap(h => [...Map.groupBy(h.saved, s => s.folder)].map(([folder, list]) => `${h.host}  ${folder}: ${list.slice(0, 5).map(s => s.path).join(", ")}${list.length > 5 ? ` and ${list.length - 5} more` : ""}; look, then delete the folder`)));
  const strangers = hosts.filter(h => h.unregistered.length);
  section("Not registered", strangers.reduce((n, h) => n + h.unregistered.length, 0), strangers.flatMap(h => !short ? h.unregistered.map(t => `${h.host}  ${t.path.replaceAll("\n", "\\n")}${t.branch ? ` [${t.branch}]` : ""}`) : [`${h.host}  ${h.unregistered.length}`]));
  if (strangers.length) lines.splice(-1, 0, "  adopt sorts them into groups");
  section("Cleaned", hosts.filter(h => h.cleaned).length, hosts.flatMap(h => h.cleaned ? cleanup(h.host, h.cleaned, now) : []));
  if ((forge.decisions.length || hosts.some(h => h.saved.length)) && !unread.length && !hosts.some(h => h.items.length || h.unregistered.length || h.hooks || broke(h))) lines.push("Everything left waits for you.");
  const result = verdict(hosts, forge);
  return [...lines, `Result: ${result}${result === "left" ? `: ${remains(hosts, forge)}` : ""}`].join("\n");
}
