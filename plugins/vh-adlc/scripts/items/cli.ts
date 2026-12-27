#!/usr/bin/env bun
import { mkdirSync, realpathSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Checkout, spawn, worktrees } from "../branches/branches";
import { archiveCodex, chats, places } from "./chats";
import { archived, finish, finishReady, type Result } from "./finish";
import { busy, capacity } from "./host";
import { readItem, type Chat, type Context, type Ending } from "./item";
import { set, take } from "./set";
import { settings, settingsPath } from "./settings";
import { defaultBranch, start } from "./start";

const usage = `usage: cli.ts start NAME --purpose TEXT [--here | --base REF] [--ends merge|word] [--resource NAME]... [--replaces ITEM] [--waits URL] [--for claude:ID|codex:ID]...
       cli.ts finish NAME [--into PARENT | --word TEXT]
       cli.ts finish --ready
       cli.ts finish --archived CHAT
       cli.ts set NAME [--purpose TEXT] [--ends merge|word] [--waits URL]
       cli.ts set --take-from CHAT --word TEXT
Every command also takes --repo PATH, --repository OWNER/NAME and --chat ID, the chat that runs it.`;
const text = { type: "string" } as const, yes = { type: "boolean" } as const, many = { type: "string", multiple: true } as const;
const allowed: Record<string, string[]> = {
  start: ["purpose", "here", "base", "ends", "resource", "replaces", "waits", "for"],
  finish: ["into", "word", "ready", "archived"],
  set: ["purpose", "ends", "waits", "take-from", "word"],
};
const say = (line: string) => writeSync(1, `${line}\n`);

function context(repo: string, chat: string, repository?: string): Context {
  const checkout = new Checkout({ repo, repository }), main = realpathSync(worktrees(checkout)[0]!.path);
  const branch = defaultBranch(checkout);
  checkout.git(["fetch", "--quiet", "--no-tags", "origin"]);
  const found = settings(spawn, main, branch);
  if (!found) throw new Error(`${checkout.repository} has no ${settingsPath} on ${branch}, so it does not use work items`);
  const at = places();
  return {
    repo: main, repository: checkout.repository, state: join(process.env.XDG_STATE_HOME || join(homedir(), ".local/state"), "vh-adlc/items"), run: spawn, chat, settings: found,
    capacity: () => { mkdirSync(found.worktrees, { recursive: true }); return capacity(spawn, found.worktrees); },
    busy: path => busy(spawn, path), running: id => chats(at).running(id), archive: chat => archiveCodex(at, spawn, chat.id),
  };
}
function report(results: Result[]): void {
  const show = (r: Result, indent: string) => {
    say(`${indent}${r.name}: ${r.complete ? "finished" : "not finished"}`);
    for (const what of r.removed) say(`${indent}  removed ${what}`);
    for (const why of r.kept) say(`${indent}  kept: ${why}`);
    if (r.restore) say(`${indent}  to bring it back: ${r.restore}`);
    for (const other of r.also) show(other, `${indent}  `);
  };
  for (const r of results) show(r, "");
  if (!results.every(r => r.complete)) process.exitCode = 1;
}

try {
  const { values: v, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, strict: true, options: {
    repo: text, repository: text, chat: text, purpose: text, here: yes, base: text, ends: text, resource: many, replaces: text, waits: text, for: many,
    into: text, word: text, ready: yes, archived: text, "take-from": text,
  } });
  const [command = "", name, ...rest] = positionals;
  if (!Object.hasOwn(allowed, command) || rest.length) throw new Error(usage);
  const extra = Object.keys(v).filter(key => !["repo", "repository", "chat", ...allowed[command]!].includes(key));
  if (extra.length) throw new Error(`${command} does not accept --${extra.join(", --")}`);
  if (v.ends !== undefined && v.ends !== "merge" && v.ends !== "word") throw new Error("--ends takes merge or word");
  const ends = v.ends as Ending | undefined, alternatives = [v.ready, v.archived, v["take-from"]].filter(x => x !== undefined).length;
  if (alternatives + (name === undefined ? 0 : 1) !== 1) throw new Error(`${command} needs one item name${command === "start" ? "" : ", or the option that stands in for it, and not both"}`);
  if (alternatives && (v.into ?? v.purpose ?? v.ends ?? v.waits) !== undefined) throw new Error("that option needs an item name");
  if (v.word !== undefined && (v.into !== undefined || v.ready || v.archived !== undefined)) throw new Error("--word ends one item by itself, or goes with --take-from");
  if (command === "start" && !v.purpose?.trim()) throw new Error("start needs --purpose: say what this is for");
  const chat = v.chat ?? process.env.CODEX_THREAD_ID ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (!chat) throw new Error("no chat ID in the environment: pass --chat ID");
  const list: Chat[] = (v.for ?? []).map(entry => {
    const m = /^(claude|codex):([A-Za-z0-9_-]+)$/.exec(entry);
    if (!m) throw new Error("--for takes claude:ID or codex:ID");
    return { harness: m[1] as Chat["harness"], id: m[2]! };
  });
  const c = context(v.repo ?? ".", chat, v.repository);
  if (command === "start") {
    const item = start(c, { name: name!, purpose: v.purpose!, base: v.base, ends, resources: v.resource, chats: list, replaces: v.replaces, waits: v.waits, ...(v.here ? { here: v.repo ?? "." } : {}) });
    say(`${item.name}: ${item.worktree}`);
  } else if (command === "set") {
    if (v["take-from"] !== undefined) say(`now responsible for: ${take(c, v["take-from"], v.word ?? "").join(", ") || "nothing, that chat had no items"}`);
    else { if (v.word !== undefined) throw new Error("--word goes with --take-from"); const item = set(c, name!, { purpose: v.purpose, ends, waits: v.waits }); say(`${item.name}: ${item.purpose}, ends by ${item.ends}`); }
  } else if (v.ready) report(finishReady(c));
  else if (v.archived !== undefined) report(archived(c, v.archived));
  else if (!readItem(c, name!)) say(`${name}: no record here, nothing changed`);
  else report([finish(c, name!, { into: v.into, word: v.word })]);
} catch (error) {
  writeSync(2, `${error instanceof Error ? error.message : "the command failed"}\n`);
  process.exitCode = 2;
}
