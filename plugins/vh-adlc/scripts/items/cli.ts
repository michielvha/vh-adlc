#!/usr/bin/env bun
import { mkdirSync, readFileSync, realpathSync, writeFileSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { Checkout, spawn, worktrees } from "../branches/branches";
import { adopt, decide, unregistered, type Entry } from "./adopt";
import { archiveCodex, chats, places, stored } from "./chats";
import { archived, dropped, finish, finishReady, forget, type Result } from "./finish";
import { forge, known, type Forge } from "./forge";
import { busy, capacity } from "./host";
import { aways, dropAway, items, noteAway, plain, readItem, stateRoot, type Chat, type Context, type Ending, type Settings } from "./item";
import { ask, carried, fromHome, hosts, type Carried } from "./remote";
import { set, take } from "./set";
import { settings, settingsPath } from "./settings";
import { defaultBranch, start } from "./start";
import { codexHooks } from "./trust";
import { cleaned, render, status, verdict, type HostStatus } from "./status";

const usage = `usage: cli.ts start NAME --purpose TEXT [--here | --base REF] [--ends merge|word] [--resource NAME]... [--replaces ITEM] [--waits URL] [--for claude:ID|codex:ID]... [--host NAME]
       cli.ts finish NAME [--into PARENT]
       cli.ts finish NAME... --word TEXT [--hosts]
       cli.ts finish --ready [--hosts] [--owner CHAT]
       cli.ts finish --archived CHAT
       cli.ts set NAME [--purpose TEXT] [--ends merge|word] [--waits URL] [--resource NAME]...
       cli.ts set --take-from CHAT --word TEXT
       cli.ts status [--hosts] [--short]
       cli.ts adopt --output FILE [--hosts]
       cli.ts adopt --from FILE [(--group GROUP | --names A,B) --ends merge|word --purpose TEXT [--resource NAME]...]
NAME is also the branch. A name such as docs/one makes that branch, and the item docs-one.
Every command also takes --repo PATH, --repository OWNER/NAME, --json and --chat ID, the chat that runs it.`;
const text = { type: "string" } as const, yes = { type: "boolean" } as const, many = { type: "string", multiple: true } as const;
const allowed: Record<string, string[]> = {
  start: ["purpose", "here", "base", "ends", "resource", "replaces", "waits", "for", "host"],
  finish: ["into", "word", "ready", "archived", "hosts", "owner"],
  set: ["purpose", "ends", "waits", "resource", "take-from", "word"],
  status: ["hosts", "short"], adopt: ["output", "from", "hosts", "group", "names", "ends", "purpose", "resource"],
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
    ...(found === unused ? {} : { carry: found }), repo: main, repository: checkout.repository, state: stateRoot(), run: spawn, chat, settings: { ...found, worktrees: folder },
    capacity: () => { mkdirSync(folder, { recursive: true }); return capacity(spawn, folder); },
    busy: path => busy(spawn, path), running: id => chats(at).running(id), waiting: id => chats(at).waiting(id), archive: chat => archiveCodex(at, spawn, chat.id), stored: chat => stored(at, chat.id),
  };
}
function report(results: Result[], json = false): void {
  const show = (r: Result, indent: string) => {
    say(`${indent}${r.name}: ${r.complete ? "finished" : "not finished"}`);
    for (const what of r.removed) say(`${indent}  removed ${what}`);
    for (const why of r.kept) say(`${indent}  kept: ${why}`);
    if (r.left) say(`${indent}  ${r.left}`);
    if (r.restore) say(`${indent}  to bring it back: ${r.restore}`);
    for (const other of r.also) show(other, `${indent}  `);
  };
  if (json) say(JSON.stringify(results)); else for (const r of results) show(r, "");
  if (!results.every(r => r.complete)) process.exitCode = 1;
}

if (process.argv.slice(2).some(a => a === "--help" || a === "-h")) { say(usage); process.exit(0); }
try {
  const { values: v, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, strict: true, options: {
    repo: text, repository: text, chat: text, purpose: text, here: yes, base: text, ends: text, resource: many, replaces: text, waits: text, for: many,
    into: text, word: text, ready: yes, archived: text, "take-from": text, json: yes, hosts: yes, host: text, owner: text, short: yes, group: text, names: text, output: text, from: text,
  } });
  const [command = "", given, ...others] = positionals, name = given === undefined ? undefined : plain(given), rest = others.map(plain);
  if (!Object.hasOwn(allowed, command) || (rest.length && !(command === "finish" && v.word !== undefined))) throw new Error(usage);
  const extra = Object.keys(v).filter(key => !["repo", "repository", "chat", "json", ...allowed[command]!].includes(key));
  if (extra.length) throw new Error(`${command} does not accept --${extra.join(", --")}`);
  if (v.ends !== undefined && v.ends !== "merge" && v.ends !== "word") throw new Error("--ends takes merge or word");
  const ends = v.ends as Ending | undefined, alternatives = [v.ready, v.archived, v["take-from"], v.output, v.from].filter(x => x !== undefined).length;
  if (command === "status" ? name !== undefined : alternatives + (name === undefined ? 0 : 1) !== 1) throw new Error(`${command} needs one item name${command === "start" ? "" : ", or the option that stands in for it, and not both"}`);
  if (alternatives && command !== "adopt" && (v.into ?? v.purpose ?? v.ends ?? v.waits ?? v.resource) !== undefined) throw new Error("that option needs an item name");
  if (v.owner !== undefined && !v.ready) throw new Error("--owner goes with --ready");
  if (v.hosts && command === "finish" && !v.ready && v.word === undefined) throw new Error("--hosts goes with --ready or --word");
  const deciding = [v.group, v.names, v.ends, v.purpose].filter(x => x !== undefined).length;
  if (command === "adopt" && v.resource && !deciding) throw new Error("--resource goes with a decision: --names, --ends and --purpose");
  if (command === "adopt" && deciding && (v.from === undefined || deciding !== 3 || !v.ends || !v.purpose?.trim())) throw new Error("a decision needs --from, --ends, --purpose and either --group or --names");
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
  const away = aways(c), everywhere = [...new Set([...hosts(), ...away.map(a => a.host)])];
  const other = (args: string[], names = everywhere, carry: Partial<Carried> = {}) => ask(names, [...args, "--repo", fromHome(c.repo), "--repository", c.repository, "--chat", chat], { ...(c.carry ? { settings: c.carry } : {}), ...carry });
  const answer = (value: unknown, show: () => void) => { if (v.json) say(JSON.stringify(value)); else show(); };
  /** Forgets that a host has items which it says are finished or not there. */
  const settled = (host: string, results: Result[]): void => { for (const r of results) { if (r.complete) dropAway(c, host, r.name); settled(host, r.also); } };
  /** Tells every host that answered which branches are gone, so that none still lists one another host ended. */
  const tidy = async (results: Result[], reached: string[]) => {
    const gone = dropped(results), checkout = new Checkout({ repo: c.repo, repository: c.repository });
    if (!gone.length) return;
    for (const one of gone) forget(checkout, one);
    for (const a of reached.length ? await other(["finish", "--ready"], reached, { dropped: gone }) : []) if (a.failed !== undefined) { say(`${a.host}: may still list ended branches: ${a.failed}`); process.exitCode = 1; }
  };
  if (command === "status") {
    const facts: Forge = forge(spawn, c.repository, items(c).flatMap(item => item.waits ?? [])), own = status(c, facts, "this host"), all: HostStatus[] = [own];
    try { const hooks = await codexHooks(places().codex, Bun.which("codex") ?? undefined); if (hooks) own.hooks = hooks; } catch (error) { own.unread.push(error instanceof Error ? error.message : String(error)); }
    try { own.cleaned = cleaned(c.state, process.env.VH_ADLC_ITEMS_PLATFORM ?? process.platform, Date.now()); } catch (error) { own.unread.push(`the automatic cleanup: ${error instanceof Error ? error.message : String(error)}`); }
    if (v.hosts) for (const a of await other(["status"])) {
      const got = a.value as { hosts: HostStatus[]; forge: Forge } | undefined;
      // Decisions are the same everywhere, so only this host's are used; what another host could not read still counts.
      all.push(got ? { ...got.hosts[0]!, host: a.host, unread: [...got.hosts[0]!.unread, ...got.forge.unread] } : { host: a.host, items: [], unregistered: [], saved: [], unread: [a.failed!] });
    }
    answer({ hosts: all, forge: facts, result: verdict(all, facts) }, () => say(render(all, facts, v.short)));
  } else if (command === "adopt") {
    const here = "this host";
    if (v.output !== undefined) {
      const github = carried()?.known ? { known: carried()!.known!, unread: [] } : known(spawn, c.repository), list = await unregistered(c, here, github.known), missing = [...github.unread];
      if (v.hosts) for (const a of await other(["adopt", "--output", "-"], everywhere, { known: github.known })) {
        if (a.failed !== undefined) missing.push(`${a.host}: ${a.failed}`); else list.push(...(a.value as Entry[]).map(e => ({ ...e, host: a.host })));
      }
      for (const e of list) for (const twin of list) if (twin.host !== e.host && twin.commit === e.commit && e.commit) { const hint = `same commit on ${twin.host}`; if (!e.hints.includes(hint)) e.hints.push(hint); }
      if (v.output !== "-") writeFileSync(v.output, JSON.stringify(list, null, 2) + "\n", { mode: 0o600 });
      answer(list, () => {
        for (const [group, found] of Map.groupBy(list, e => e.group)) say(`${group}: ${found.length}`);
        for (const why of missing) say(`not read: ${why}`);
        say(`${v.output}: decide for a group or for names with adopt --from, or fill in "ends" and "purpose" there`);
        const made = Object.keys(c.settings.resources);
        if (made.length && list.length) say(`the list does not know which of them have a ${made.join(" or ")}: register those by --names with --resource, or it stays behind when they end`);
      });
      if (missing.length && !v.json) process.exitCode = 1;
    } else {
      let list = v.from === "-" ? carried()?.list ?? [] : JSON.parse(readFileSync(v.from!, "utf8")) as Entry[];
      if (deciding) list = decide(list, { ...(v.group === undefined ? { names: v.names!.split(",") } : { group: v.group }), ends: v.ends as Ending, purpose: v.purpose!, resources: v.resource });
      const done = await adopt(c, list.filter(e => v.from === "-" || e.host === here));
      for (const host of new Set(list.filter(e => e.ends && e.host !== here && v.from !== "-").map(e => e.host))) {
        const [a] = await other(["adopt", "--from", "-"], [host], { list: list.filter(e => e.host === host) }), got = a!.value as typeof done | undefined;
        if (got) { for (const n of got.registered) noteAway(c, host, n); done.registered.push(...got.registered.map(n => `${host}:${n}`)); done.refused.push(...got.refused.map(n => `${host}:${n}`)); } else done.refused.push(`${host}: ${a!.failed}`);
      }
      answer(done, () => { say(`registered: ${done.registered.join(", ") || "nothing"}`); for (const why of done.refused) say(`refused ${why}`); });
      if (done.refused.length) process.exitCode = 1;
    }
  } else if (command === "start" && v.host !== undefined) {
    if (v.here) throw new Error("--here registers a worktree of this host, so it does not go with --host");
    const pass = (["purpose", "base", "ends", "replaces", "waits"] as const).flatMap(key => v[key] === undefined ? [] : [`--${key}=${v[key]}`]);
    // First, so that a merge here also reaches an item whose start gave no answer.
    noteAway(c, v.host, name!);
    const [a] = await other(["start", given!, ...pass, ...(v.resource ?? []).map(r => `--resource=${r}`), ...(v.for ?? []).map(x => `--for=${x}`)], [v.host]);
    if (a!.failed !== undefined) throw new Error(`${v.host}: ${a!.failed}`);
    const item = a!.value as { name: string; worktree: string };
    answer(item, () => say(`${item.name}: ${v.host}:${item.worktree}`));
  } else if (command === "start") {
    const item = start(c, { name: name!, branch: given!, purpose: v.purpose!, base: v.base, ends, resources: v.resource, chats: list, replaces: v.replaces === undefined ? undefined : plain(v.replaces), waits: v.waits, ...(v.here ? { here: v.repo ?? "." } : {}) });
    answer(item, () => say(`${item.name}: ${item.worktree}`));
  } else if (command === "set") {
    if (v["take-from"] !== undefined) say(`now responsible for: ${take(c, v["take-from"], v.word ?? "").join(", ") || "nothing, that chat had no items"}`);
    else { if (v.word !== undefined) throw new Error("--word goes with --take-from"); const item = set(c, name!, { purpose: v.purpose, ends, waits: v.waits, resources: v.resource }); say(`${item.name}: ${item.purpose}, ends by ${item.ends}${item.resources.length ? `, with ${item.resources.join(", ")}` : ""}`); }
  } else if (v.ready && carried()?.dropped) {
    const checkout = new Checkout({ repo: c.repo, repository: c.repository });
    for (const one of carried()!.dropped!) forget(checkout, one);
    report([], v.json);
  } else if (v.ready) {
    const gone = (carried()?.away ?? []).filter(n => !readItem(c, n)).map((n): Result => ({ name: n, complete: true, removed: [], kept: [], also: [], absent: true }));
    const mine = [...finishReady(c, v.owner), ...gone], every = [...mine], reached: string[] = [];
    report(mine, v.json);
    if (v.hosts) for (const a of await other(["finish", "--ready", ...(v.owner === undefined ? [] : ["--owner", v.owner])], everywhere, { away: away.map(a => a.name) })) { say(`${a.host}:`); if (a.failed !== undefined) { say(`  not reached: ${a.failed}`); process.exitCode = 1; } else { const got = a.value as Result[]; reached.push(a.host); settled(a.host, got); every.push(...got); report(got.filter(r => !r.absent)); } }
    if (v.hosts) await tidy(every, reached);
  }
  else if (v.archived !== undefined) report(archived(c, v.archived), v.json);
  else {
    const names = [name!, ...rest], mine = names.filter(n => readItem(c, n)), absent = new Set(names.filter(n => !mine.includes(n)));
    const every = mine.map(n => finish(c, n, { into: v.into === undefined ? undefined : plain(v.into), word: v.word })), reached: string[] = [];
    report(every, v.json);
    if (v.hosts) for (const a of await other(["finish", ...names, `--word=${v.word}`])) {
      if (a.failed !== undefined) { say(`${a.host}: not reached: ${a.failed}`); process.exitCode = 1; continue; }
      const got = a.value as Result[]; reached.push(a.host); settled(a.host, got); every.push(...got); got.forEach(r => absent.delete(r.name));
      if (got.length) { say(`${a.host}:`); report(got); }
    }
    if (v.hosts) await tidy(every, reached);
    if (!v.json) for (const n of absent) say(`${n}: no record${v.hosts ? "" : " here"}, nothing changed`);
  }
} catch (error) {
  writeSync(2, `${error instanceof Error ? error.message : "the command failed"}\n`);
  process.exitCode = 2;
}
