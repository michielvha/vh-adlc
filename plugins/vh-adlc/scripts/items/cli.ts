#!/usr/bin/env bun
import { mkdirSync, readFileSync, realpathSync, writeFileSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { Checkout, spawn, worktrees } from "../branches/branches";
import { adopt, unregistered, type Entry } from "./adopt";
import { archiveCodex, chats, places } from "./chats";
import { archived, finish, finishReady, type Result } from "./finish";
import { forge, type Forge } from "./forge";
import { busy, capacity } from "./host";
import { items, readItem, type Chat, type Context, type Ending, type Settings } from "./item";
import { ask, carried, fromHome, hosts } from "./remote";
import { set, take } from "./set";
import { settings, settingsPath } from "./settings";
import { defaultBranch, start } from "./start";
import { render, status, verdict, type HostStatus } from "./status";

const usage = `usage: cli.ts start NAME --purpose TEXT [--here | --base REF] [--ends merge|word] [--resource NAME]... [--replaces ITEM] [--waits URL] [--for claude:ID|codex:ID]... [--host NAME]
       cli.ts finish NAME [--into PARENT | --word TEXT]
       cli.ts finish --ready [--hosts]
       cli.ts finish --archived CHAT
       cli.ts set NAME [--purpose TEXT] [--ends merge|word] [--waits URL]
       cli.ts set --take-from CHAT --word TEXT
       cli.ts status [--hosts]
       cli.ts adopt --output FILE | --from FILE
Every command also takes --repo PATH, --repository OWNER/NAME --json and --chat ID, the chat that runs it.`;
const text = { type: "string" } as const, yes = { type: "boolean" } as const, many = { type: "string", multiple: true } as const;
const allowed: Record<string, string[]> = {
  start: ["purpose", "here", "base", "ends", "resource", "replaces", "waits", "for", "host"],
  finish: ["into", "word", "ready", "archived", "hosts"],
  set: ["purpose", "ends", "waits", "take-from", "word"],
  status: ["hosts"], adopt: ["output", "from"],
};
const say = (line: string) => writeSync(1, `${line}\n`);

const unused: Settings = { revision: "", scripts: [], resources: {}, disposable: [], max_running: 3, worktrees: "" };
/** Reading needs no settings file, so a repository can be looked at before it uses work items. */
function context(repo: string, chat: string, repository: string | undefined, reading: boolean): Context & { carry?: Settings } {
  const checkout = new Checkout({ repo, repository }), main = realpathSync(worktrees(checkout)[0]!.path);
  const branch = defaultBranch(checkout);
  checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
  const found = carried()?.settings ?? settings(spawn, main, branch) ?? (reading ? unused : undefined);
  if (!found) throw new Error(`${checkout.repository} has no ${settingsPath} on ${branch}, so it does not use work items`);
  const at = places(), folder = resolve(main, found.worktrees);
  return {
    ...(found === unused ? {} : { carry: found }), repo: main, repository: checkout.repository, state: join(process.env.XDG_STATE_HOME || join(homedir(), ".local/state"), "vh-adlc/items"), run: spawn, chat, settings: { ...found, worktrees: folder },
    capacity: () => { mkdirSync(folder, { recursive: true }); return capacity(spawn, folder); },
    busy: path => busy(spawn, path), running: id => chats(at).running(id), waiting: id => chats(at).waiting(id), archive: chat => archiveCodex(at, spawn, chat.id),
  };
}
function report(results: Result[], json = false): void {
  const show = (r: Result, indent: string) => {
    say(`${indent}${r.name}: ${r.complete ? "finished" : "not finished"}`);
    for (const what of r.removed) say(`${indent}  removed ${what}`);
    for (const why of r.kept) say(`${indent}  kept: ${why}`);
    if (r.restore) say(`${indent}  to bring it back: ${r.restore}`);
    for (const other of r.also) show(other, `${indent}  `);
  };
  if (json) say(JSON.stringify(results)); else for (const r of results) show(r, "");
  if (!results.every(r => r.complete)) process.exitCode = 1;
}

try {
  const { values: v, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, strict: true, options: {
    repo: text, repository: text, chat: text, purpose: text, here: yes, base: text, ends: text, resource: many, replaces: text, waits: text, for: many,
    into: text, word: text, ready: yes, archived: text, "take-from": text, json: yes, hosts: yes, host: text, output: text, from: text,
  } });
  const [command = "", name, ...rest] = positionals;
  if (!Object.hasOwn(allowed, command) || rest.length) throw new Error(usage);
  const extra = Object.keys(v).filter(key => !["repo", "repository", "chat", "json", ...allowed[command]!].includes(key));
  if (extra.length) throw new Error(`${command} does not accept --${extra.join(", --")}`);
  if (v.ends !== undefined && v.ends !== "merge" && v.ends !== "word") throw new Error("--ends takes merge or word");
  const ends = v.ends as Ending | undefined, alternatives = [v.ready, v.archived, v["take-from"], v.output, v.from].filter(x => x !== undefined).length;
  if (command === "status" ? name !== undefined : alternatives + (name === undefined ? 0 : 1) !== 1) throw new Error(`${command} needs one item name${command === "start" ? "" : ", or the option that stands in for it, and not both"}`);
  if (alternatives && (v.into ?? v.purpose ?? v.ends ?? v.waits) !== undefined) throw new Error("that option needs an item name");
  if (v.hosts && command === "finish" && !v.ready) throw new Error("--hosts goes with --ready");
  if (v.word !== undefined && (v.into !== undefined || v.ready || v.archived !== undefined)) throw new Error("--word ends one item by itself, or goes with --take-from");
  if (command === "start" && !v.purpose?.trim()) throw new Error("start needs --purpose: say what this is for");
  const chat = v.chat ?? process.env.CODEX_THREAD_ID ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!chat) throw new Error("no chat ID in the environment: pass --chat ID");
  const list: Chat[] = (v.for ?? []).map(entry => {
    const m = /^(claude|codex):([A-Za-z0-9_-]+)$/.exec(entry);
    if (!m) throw new Error("--for takes claude:ID or codex:ID");
    return { harness: m[1] as Chat["harness"], id: m[2]! };
  });
  const repo = (v.repo ?? ".").replace(/^~(?=\/|$)/, homedir()), c = context(repo, chat, v.repository, command === "status" || v.output !== undefined);
  const other = (args: string[], names = hosts()) => ask(names, [...args, "--repo", fromHome(c.repo), "--repository", c.repository, "--chat", chat], c.carry ? { settings: c.carry } : {});
  const answer = (value: unknown, show: () => void) => { if (v.json) say(JSON.stringify(value)); else show(); };
  if (command === "status") {
    const known: Forge = forge(spawn, c.repository, items(c).flatMap(item => item.waits ?? [])), all: HostStatus[] = [status(c, known, "this host")];
    if (v.hosts) for (const a of await other(["status"])) {
      const got = a.value as { hosts: HostStatus[]; forge: Forge } | undefined;
      // Decisions are the same everywhere, so only this host's are used; what another host could not read still counts.
      all.push(got ? { ...got.hosts[0]!, host: a.host, unread: [...got.hosts[0]!.unread, ...got.forge.unread] } : { host: a.host, items: [], unregistered: [], saved: [], unread: [a.failed!] });
    }
    answer({ hosts: all, forge: known, result: verdict(all, known) }, () => say(render(all, known)));
  } else if (command === "adopt") {
    if (v.output !== undefined) {
      const list = await unregistered(c), count = (group: string) => list.filter(e => e.group === group).length;
      writeFileSync(v.output, JSON.stringify(list, null, 2) + "\n", { mode: 0o600 });
      answer(list, () => { for (const group of [...new Set(list.map(e => e.group))]) say(`${group}: ${count(group)}`); say(`${v.output}: fill in "ends" (merge or word) and "purpose" for what you want to register, then run adopt --from`); });
    } else {
      const done = await adopt(c, JSON.parse(readFileSync(v.from!, "utf8")) as Entry[]);
      answer(done, () => { say(`registered: ${done.registered.join(", ") || "nothing"}`); for (const why of done.refused) say(`refused ${why}`); });
      if (done.refused.length) process.exitCode = 1;
    }
  } else if (command === "start" && v.host !== undefined) {
    if (v.here) throw new Error("--here registers a worktree of this host, so it does not go with --host");
    const pass = (["purpose", "base", "ends", "replaces", "waits"] as const).flatMap(key => v[key] === undefined ? [] : [`--${key}=${v[key]}`]);
    const [a] = await other(["start", name!, ...pass, ...(v.resource ?? []).map(r => `--resource=${r}`), ...(v.for ?? []).map(x => `--for=${x}`)], [v.host]);
    if (a!.failed !== undefined) throw new Error(`${v.host}: ${a!.failed}`);
    const item = a!.value as { name: string; worktree: string };
    answer(item, () => say(`${item.name}: ${v.host}:${item.worktree}`));
  } else if (command === "start") {
    const item = start(c, { name: name!, purpose: v.purpose!, base: v.base, ends, resources: v.resource, chats: list, replaces: v.replaces, waits: v.waits, ...(v.here ? { here: v.repo ?? "." } : {}) });
    answer(item, () => say(`${item.name}: ${item.worktree}`));
  } else if (command === "set") {
    if (v["take-from"] !== undefined) say(`now responsible for: ${take(c, v["take-from"], v.word ?? "").join(", ") || "nothing, that chat had no items"}`);
    else { if (v.word !== undefined) throw new Error("--word goes with --take-from"); const item = set(c, name!, { purpose: v.purpose, ends, waits: v.waits }); say(`${item.name}: ${item.purpose}, ends by ${item.ends}`); }
  } else if (v.ready) {
    const mine = finishReady(c);
    report(mine, v.json);
    if (v.hosts) for (const a of await other(["finish", "--ready"])) { say(`${a.host}:`); if (a.failed !== undefined) { say(`  not reached: ${a.failed}`); process.exitCode = 1; } else report(a.value as Result[]); }
  }
  else if (v.archived !== undefined) report(archived(c, v.archived), v.json);
  else if (!readItem(c, name!)) say(`${name}: no record here, nothing changed`);
  else report([finish(c, name!, { into: v.into, word: v.word })], v.json);
} catch (error) {
  writeSync(2, `${error instanceof Error ? error.message : "the command failed"}\n`);
  process.exitCode = 2;
}
