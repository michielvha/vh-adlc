#!/usr/bin/env bun
// The plugin's hooks. They read local files and refs only; anything that needs the network runs in the background.
// Every turn of every chat runs one, so what is slow to load is loaded where it is needed.
// A hook must never hold up a chat, so every failure goes to a log and the hook ends as if it had nothing to say.
import { appendFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { lookDue } from "./auto-clean";
import { chats, places } from "./chats";
import { alive, alone, aways, items, itemName, ownWork, quote, readItem, stateRoot, writeItem, type Away, type Chat, type Context, type Item } from "./item";

interface Input { session_id?: string; transcript_path?: string; cwd?: string; hook_event_name?: string; stop_hook_active?: boolean; tool_input?: { command?: unknown } }
const state = stateRoot(), at = places(), cli = join(import.meta.dir, "cli.ts"), seen = chats(at);
const git = (repo: string, ...args: string[]) => { const r = Bun.spawnSync(["git", "-C", repo, ...args], { stdin: "ignore", stdout: "pipe", stderr: "ignore" }); return r.exitCode === 0 ? r.stdout.toString().trim() : undefined; };
/** Enough of a context to read and write records; it cannot end anything. */
const records = (repository: string, chat: string) => ({ state, repository, chat }) as Context;

const repositories = () => existsSync(state) ? readdirSync(state, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [];
type Mine = Item & { folder: string };
const all = (): Mine[] => repositories().flatMap(folder => items(records(folder, "")).map(item => ({ ...item, folder })));

/** Changes a record as it is now, and leaves it to a command that is busy with it. */
function change(item: Mine, id: string, edit: (now: Item) => Item): void {
  const c = records(item.folder, id);
  try { alone(c, item.name, () => { const now = readItem(c, item.name); if (now && now.id === item.id) writeItem(c, edit(now)); }); } catch { /* the next hook does it */ }
}

/** Starts `finish --ready` for the items of these responsible chats, once at a time for each checkout. */
async function background(found: Pick<Away, "owner" | "repo" | "repository">[], hosts: boolean): Promise<void> {
  if (!found.length) return;
  const { spawn: detach } = await import("node:child_process");
  for (const key of new Set(found.map(item => `${item.owner}\n${item.repo}`))) {
    const [owner, repo] = key.split("\n") as [string, string], mark = join(state, `${owner}-${Bun.hash(repo).toString(36)}.running`);
    try { const pid = Number(readFileSync(mark, "utf8")); if (pid > 0 && alive(pid)) continue; } catch { /* none runs */ }
    const log = openSync(join(state, "hook.log"), "a", 0o600);
    // The shell removes the mark, so it is gone also when the command fails.
    const child = detach("sh", ["-c", '"$@"; rm -f "$0"', mark, process.execPath, cli, "finish", "--ready", "--owner", owner, "--chat", owner, "--repo", repo, "--repository", found.find(i => i.repo === repo)!.repository, ...(hosts ? ["--hosts"] : [])], { cwd: homedir(), detached: true, stdio: ["ignore", log, log] });
    if (child.pid) writeFileSync(mark, String(child.pid), { mode: 0o600 });
    child.unref();
  }
}

/** The items that this host can already see are finished, without asking GitHub. */
function finished(mine: Mine[]): Mine[] {
  const merged = new Map<string, Set<string>>();
  return mine.filter(item => {
    if (item.into) return false;
    if (item.ended || (item.proven && item.proven === git(item.repo, "rev-parse", "--verify", "--quiet", `refs/heads/${item.branch}`))) return true;
    if (item.ends !== "merge") return false;
    if (!merged.has(item.repo)) merged.set(item.repo, new Set((git(item.repo, "for-each-ref", "--format=%(refname:lstrip=2)", "--merged", "refs/remotes/origin/HEAD", "refs/heads") ?? "").split("\n")));
    if (!merged.get(item.repo)!.has(item.branch)) return false;
    try { return ownWork(readFileSync(join(item.repo, ".git/logs/refs/heads", item.branch), "utf8").split("\n").map(line => line.split("\t")[1] ?? "")); } catch { return false; }
  });
}

async function stop(input: Input, id: string): Promise<string | undefined> {
  const everything = all(), belongs = (item: Mine) => item.chats.some(chat => seen.names(id).includes(chat.id));
  const mine = everything.filter(item => item.owner === id || belongs(item));
  if (!mine.length) return undefined;
  // A chat can get the ID its app knows only after its start. Archiving needs that one.
  const [first, last] = [seen.names(id)[0]!, seen.names(id).at(-1)!];
  if (first !== last) for (const item of mine) if (item.chats.some(chat => chat.id === first)) change(item, id, now => ({ ...now, chats: now.chats.map(chat => chat.id === first ? { ...chat, id: last } : chat) }));
  const owners = new Set(mine.map(item => item.owner)), said: string[] = [];
  // Refused once already in this turn: the background does what it can, and the chat may end.
  if (!input.stop_hook_active) for (const item of finished(mine)) {
    // A chat cannot end an item while it runs in it itself.
    if (item.owner !== id || belongs(item)) continue;
    const about = `${item.ended?.tip ?? item.start}${item.bare ? "-chats" : ""}`;
    if (item.reminded === about) continue;
    const command = ["bun", cli, "finish", ...(item.bare && item.chats[0] ? ["--archived", item.chats[0].id] : [item.name]), "--repo", item.repo, "--repository", item.repository].map(quote).join(" ");
    const running = item.chats.filter(chat => seen.running(chat.id));
    said.push(`"${item.name}" (${item.purpose}) is finished.${running.length || item.bare ? ` First archive ${(running.length ? running : item.chats).map(chat => `${chat.harness} chat ${chat.id}`).join(", ")}.` : ""} Run: ${command}`);
    change(item, id, now => ({ ...now, reminded: about }));
  }
  if (said.length) return JSON.stringify({ decision: "block", reason: `Work that you are responsible for is finished and still has things on this host.\n${said.join("\n")}\nWhoever starts an item also ends it, so this needs no new permission. What it keeps, it names with the reason. This reminder comes once.` });
  await background(everything.filter(item => owners.has(item.owner)), false);
  return undefined;
}

async function begin(input: Input, id: string): Promise<string | undefined> {
  const everything = all(), names = seen.names(id);
  const told = await enter(input, id, names, everything);
  const owners = new Set(everything.filter(item => item.owner === id || item.chats.some(chat => names.includes(chat.id))).map(item => item.owner));
  if (owners.size) await background(everything.filter(item => owners.has(item.owner)), false);
  return told;
}

/** Connects a chat with the worktree it starts in. */
async function enter(input: Input, id: string, names: string[], everything: Mine[]): Promise<string | undefined> {
  if (!input.cwd || !existsSync(input.cwd)) return undefined;
  const read = git(input.cwd, "rev-parse", "--path-format=absolute", "--show-toplevel", "--git-dir", "--git-common-dir")?.split("\n");
  if (!read || read[1] === read[2]) return undefined;
  const [path, admin, common] = read as [string, string, string], repo = realpathSync(dirname(common));
  const chat: Chat = { harness: codex(input) ? "codex" : "claude", id: names.at(-1)! };
  const item = everything.find(i => i.worktree === path);
  if (item) {
    const others = item.chats.filter(x => !names.includes(x.id) && seen.running(x.id));
    if (others.length === item.chats.length || !item.chats.some(x => names.includes(x.id))) change(item, id, now => now.chats.some(x => names.includes(x.id)) ? now : { ...now, chats: [...now.chats, chat] });
    const ends = item.ends === "word" ? "somebody says so" : item.ends === "chat" ? "its chat is archived" : "its branch is merged";
    return tell(`This worktree is the work item "${item.name}": ${item.purpose}. It ends when ${ends}, and then its chats, resources, worktree and branch go together.${others.length ? ` Another chat runs here too: ${others.map(x => `${x.harness} ${x.id}`).join(", ")}.` : ""}`);
  }
  if (git(repo, "cat-file", "-e", "refs/remotes/origin/HEAD:.vh-adlc/items.yaml") === undefined) return undefined;
  const branch = git(path, "symbolic-ref", "--short", "HEAD"), head = git(path, "rev-parse", "HEAD"), repository = (await import("../branches/branches")).parseOrigin(git(repo, "remote", "get-url", "origin") ?? "")?.repository;
  if (!branch || !head || everything.some(i => i.repo === repo && i.branch === branch)) return undefined;
  const known = everything.find(i => i.repo === repo)?.repository ?? repository ?? "";
  if (!known) return undefined;
  const c = records(known, id), name = itemName(branch, new Set(items(c).map(i => i.name)));
  const own = crypto.randomUUID().slice(0, 8);
  const { branchKey, branchMark, markTree } = await import("./mark");
  alone(c, name, () => {
    if (readItem(c, name)) return;
    // Marked first: an item whose worktree or branch has no mark of it is never ended.
    if (git(repo, "config", branchKey(branch), branchMark(own, branch, common)) === undefined) return;
    markTree(own, admin);
    writeItem(c, { id: own, name, purpose: `worktree of ${chat.harness} chat ${chat.id}`, ends: "chat", owner: id, repo, repository: known, start: head, branch, worktree: path, resources: [], chats: [chat], earlier: [] });
  });
  return undefined;
}
const tell = (text: string) => JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } });
const codex = (input: Input) => input.transcript_path ? input.transcript_path.startsWith(at.codex) || /\/rollout-[^/]*$/.test(input.transcript_path) : process.env.CODEX_THREAD_ID === input.session_id;

/** Starts the cleanup of this host, with the lowest CPU and disk priority, when its last look was more than an hour ago. Two that start together are sorted out by the script. */
async function cleanup(): Promise<void> {
  if ((process.env.VH_ADLC_ITEMS_PLATFORM ?? process.platform) !== "linux" || !existsSync(state) || !lookDue(state, Date.now())) return;
  const { spawn: detach } = await import("node:child_process"), out = openSync(join(state, "hook.log"), "a", 0o600);
  // nice adds to the priority that the chat has, from -20, and the system stops at the lowest one.
  const child = detach("sh", ["-c", 'command -v ionice >/dev/null 2>&1 && exec ionice -c 3 nice -n 39 "$@"; exec nice -n 39 "$@"', "sh", process.execPath, join(import.meta.dir, "auto-clean.ts")], { cwd: homedir(), detached: true, stdio: ["ignore", out, out] });
  child.on("error", log); child.unref();
}
/** Keeps a failure out of the chat. */
function log(error: unknown): void {
  try {
    const file = join(state, "hook.log"); mkdirSync(state, { recursive: true, mode: 0o700 });
    if (existsSync(file) && statSync(file).size > 1 << 20) rmSync(file);
    appendFileSync(file, `${new Date().toISOString()} ${event}: ${error instanceof Error ? error.message : String(error)}\n`, { mode: 0o600 });
  } catch { /* nothing left to tell */ }
}

const merges = /\bgh\s+pr\s+merge\b|\bgit\b[^|;&\n]*\spush\b/;
let event = "hook";
try {
  const input = JSON.parse(await Bun.stdin.text()) as Input, id = input.session_id;
  event = input.hook_event_name ?? event;
  // It is for the whole host, so it does not depend on the chat or its items.
  if (event === "SessionStart" || event === "Stop") await cleanup().catch(log);
  if (id && existsSync(state) || id && event === "SessionStart") {
    let out: string | undefined;
    if (event === "Stop") out = await stop(input, id!);
    else if (event === "SessionStart") out = await begin(input, id!);
    else if (event === "PostToolUse" && typeof input.tool_input?.command === "string" && merges.test(input.tool_input.command)) await background([...all(), ...repositories().flatMap(folder => aways(records(folder, "")))].filter(item => item.owner === id), true);
    if (out) writeSync(1, out + "\n");
  }
} catch (error) { log(error); }
