#!/usr/bin/env bun
// Session retrospective helper: locate the report folder, read report history, save a structured record.
// The skill calls it with fixed text only (`--repo .` from the repository root); the script works out
// every path itself, so nothing from the repository, a report or the session reaches a command line.
import { randomBytes } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loopContext } from "../loop/procedure";
import { pluginStatus } from "../loop/plugin-version";
import { loadLoopSettings } from "../loop/settings";
import { adopt, exitCode } from "./adopt";
import { reportFolder } from "./folder";
import { readHistory } from "./history";
import { REPORT_NAME } from "./record";
import { save } from "./save";
import { usefulness } from "./usefulness";

const USAGE = "usage: cli.ts context --repo PATH | folder --repo PATH | history (--repo PATH | --dir PATH) [--exclude NAME]... | usefulness (--repo PATH | --dir PATH) [--exclude NAME]... | delimiter | save (--repo PATH | --dir PATH) < record.json | adopt (--repo PATH | --dir PATH) < request.json";

function target(values: { repo?: string; dir?: string }): string {
  if (values.repo && values.dir) throw Error(USAGE);
  if (values.repo) return reportFolder(values.repo);
  if (values.dir) return values.dir;
  throw Error(USAGE);
}

// The stale check compares the running plugin with Claude Code's install record. That record speaks only
// for a plugin Claude Code installed, under its config folder; a plugin another host runs, such as Codex,
// would otherwise be called stale whenever the Claude install has another version (R-20 F-10).
function hostPluginStatus(repo: string): ReturnType<typeof pluginStatus> & { installed_unavailable?: string } {
  const status = pluginStatus(repo);
  const { installed: _installed, warning: _warning, stale: _stale, ...rest } = status as ReturnType<typeof pluginStatus> & { installed?: string; warning?: string };
  const config = process.env.CLAUDE_CONFIG_DIR?.trim() || join(homedir(), ".claude");
  const real = (path: string) => { try { return realpathSync(path); } catch { return resolve(path); } };
  const plugin = real(resolve(import.meta.dir, "../.."));
  const unavailable = { ...rest, stale: false, installed_unavailable: "no install record names the plugin that is running; the stale check does not apply" };
  // Claude's record speaks only for a plugin under its own config folder (R-29 F-10).
  const root = real(config);
  if (!plugin.startsWith(root + "/")) return unavailable;
  // Only the registration whose install path is this plugin speaks for it; another registration, or
  // another host's install, says nothing about it (R-20 F-10, R-22 F-14).
  let entries: { version?: unknown; installPath?: unknown }[] = [];
  try {
    const record = JSON.parse(readFileSync(join(config, "plugins", "installed_plugins.json"), "utf8")) as { plugins?: Record<string, unknown[]> };
    const plugins = (record.plugins ?? record) as Record<string, unknown[]>;
    entries = Object.entries(plugins).filter(([key]) => key.startsWith("vh-adlc@")).flatMap(([, list]) => (Array.isArray(list) ? list : []) as { version?: unknown; installPath?: unknown }[]);
  } catch { return unavailable; }
  // A path that may not exist yet, as after an update, resolved through its parent.
  const realPath = (path: string) => join(real(dirname(path)), basename(path));
  // The registration for this install path, or for the same plugin and marketplace at another version
  // path, which is how an update is recorded (R-23 F-10).
  const siblings = entries.filter((entry) => typeof entry.installPath === "string" && dirname(realPath(entry.installPath)) === dirname(plugin));
  // Among them, the registration that applies here: a project install for a folder holding this
  // repository, else the user install (R-24 F-15).
  const here = real(repo);
  const applies = (list: typeof entries) => {
    const scoped = list as { scope?: unknown; projectPath?: unknown; version?: unknown; installPath?: unknown }[];
    // Of several projects holding this repository, the most specific, as the shared selector picks (R-28 F-11).
    const holding = scoped.flatMap((entry) => {
      if (entry.scope !== "project" || typeof entry.projectPath !== "string") return [];
      const path = real(entry.projectPath);
      return here === path || here.startsWith(path + "/") ? [{ entry, length: path.length }] : [];
    }).sort((a, b) => b.length - a.length);
    return holding[0]?.entry ?? scoped.find((entry) => entry.scope === "user" || entry.scope === undefined);
  };
  // The applicable registration is chosen across this install path and its sibling versions together
  // (siblings includes the exact match), so an exact user match never outranks a project install for this
  // repository (R-27 F-07).
  const mine = applies(siblings);
  if (!mine || typeof mine.version !== "string") return unavailable;
  if (mine.version === status.running) return { ...rest, installed: mine.version, stale: false };
  return { ...rest, installed: mine.version, stale: true, warning: `this session runs vh-adlc ${status.running} but ${mine.version} is installed; restart the session to load it before continuing` };
}

async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    repo: { type: "string" }, dir: { type: "string" }, exclude: { type: "string", multiple: true },
  } });
  const [command] = parsed.positionals;
  if (parsed.positionals.length !== 1) throw Error(USAGE);
  // The reading list and plugin status, from the local checkout only. The loop's own `context` also
  // fetches origin to check instruction freshness; retro makes no remote call and changes no Git state,
  // so it reads the same list without that step (R-18 F-01).
  if (command === "context") {
    if (!parsed.values.repo) throw Error(USAGE);
    // Retro dispatches no reviewer, so the per-user override of reviewer executables is not read (R-19 F-06).
    const settings = loadLoopSettings(parsed.values.repo, { overridePath: null });
    console.log(JSON.stringify({ status: "ok", ...loopContext(settings), plugin: hostPluginStatus(settings.root) }));
    return 0;
  }
  if (command === "folder") {
    if (!parsed.values.repo) throw Error(USAGE);
    console.log(JSON.stringify({ status: "ok", folder: reportFolder(parsed.values.repo) }));
    return 0;
  }
  if (command === "history" || command === "usefulness") {
    const exclude = parsed.values.exclude ?? [];
    const bad = exclude.filter((name) => !REPORT_NAME.test(name));
    if (bad.length) throw Error(`--exclude takes only report names save printed, not ${JSON.stringify(bad)}`);
    const read = command === "history" ? readHistory : usefulness;
    console.log(JSON.stringify(read(target(parsed.values), exclude)));
    return 0;
  }
  // A fresh heredoc delimiter for piping the report to save: quoted, it keeps report text from running as
  // shell, and its random suffix keeps a quoted line from ending the heredoc early (R-11 F-02).
  if (command === "delimiter") {
    console.log(JSON.stringify({ status: "ok", delimiter: `RETRO_REPORT_${randomBytes(16).toString("hex").toUpperCase()}` }));
    return 0;
  }
  if (command === "save") {
    // The record is read before the destination is resolved, so a destination that fails once save has
    // started is reported unsaved, like any other write failure (R-21 F-18).
    const input = await Bun.stdin.text();
    let folder: string;
    try { folder = target(parsed.values); } catch (error) {
      console.log(JSON.stringify({ status: "unsaved", reason: error instanceof Error ? error.message : String(error) }));
      return 3;
    }
    const result = save(folder, input);
    console.log(JSON.stringify(result));
    return result.status === "saved" ? 0 : 3;
  }
  // The request holds the report folder and the keys, so it comes on stdin, as a record does (#220).
  if (command === "adopt") {
    if (!parsed.values.repo === !parsed.values.dir) throw Error(USAGE);
    const result = adopt(() => target(parsed.values), await Bun.stdin.text());
    console.log(JSON.stringify(result));
    return exitCode(result);
  }
  throw Error(USAGE);
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  console.log(JSON.stringify({ status: "error", reason: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
