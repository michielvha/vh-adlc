// Runs Claude Code headless in an isolated profile for the vh-adlc scenarios.
//
// Each profile is a throwaway CLAUDE_CONFIG_DIR. It authenticates with a
// long-lived token from `claude setup-token`, read from the file
// VH_ADLC_CLAUDE_TOKEN_FILE names (default ~/.config/vh-adlc/claude-token) and
// passed as CLAUDE_CODE_OAUTH_TOKEN, so no session refreshes a login. Without
// that file it falls back to copying the owner's Claude Code login into the
// profile, as the owner chose on 2026-10-18. A long run then fails once that
// login expires, and a refresh inside a copy can leave the owner's own login
// stale. The copy is deleted when the run ends. Nothing of the owner's own
// profile (plugins, settings, memory) is read or changed.
//
// VH_ADLC_CLAUDE_SIGNED_IN=1 selects a third route for a host whose login is in the macOS Keychain. claude
// starts with the real HOME and signs in by itself; no credential is read or copied here. Its Bash commands
// get the fixture HOME, profile, PATH and Git settings from CLAUDE_ENV_FILE, and its file tools may only
// touch the fixture directory. That file checks HOME, gh and the credential helper before every command and
// logs each check. A session fails when it reports an API key, a foreign plugin or an MCP server, when a
// command ran without the check, or when a command names the real home or takes GitHub over HTTPS.
//
// This is not a proven boundary: Bash is not confined and could reach a real path, which the scan can only
// report afterwards. Claude Code keeps these sessions' transcripts in the real ~/.claude/projects.

import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

export const CLAUDE = process.env.VH_ADLC_CLAUDE ?? join(homedir(), ".local", "bin", "claude");
const OWNER_CREDENTIALS = join(homedir(), ".claude", ".credentials.json");
const TOKEN_FILE = process.env.VH_ADLC_CLAUDE_TOKEN_FILE ?? join(homedir(), ".config", "vh-adlc", "claude-token");
export const SIGNED_IN = process.env.VH_ADLC_CLAUDE_SIGNED_IN === "1";
const SIGNED_IN_MODEL = "claude-opus-5-6";
export const CLAUDE_TOKEN = !SIGNED_IN && existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, "utf8").trim() : "";
if (!CLAUDE_TOKEN && !SIGNED_IN) console.warn(`vh-adlc scenarios: no token at ${TOKEN_FILE}; copying the Claude Code login into each profile instead`);

export type Profile = { config: string; home: string; dispose: () => void };

// profile creates an isolated Claude Code profile whose HOME is the fixture home.
export function profile(home: string, settings: Record<string, unknown> = {}): Profile {
  const config = mkdtempSync(join(tmpdir(), "vh-adlc-claude-"));
  if (!CLAUDE_TOKEN && !SIGNED_IN) {
    if (!existsSync(OWNER_CREDENTIALS)) throw new Error("no token file and no Claude Code login to copy into the isolated profile");
    copyFileSync(OWNER_CREDENTIALS, join(config, ".credentials.json"));
  }
  writeFileSync(join(config, "settings.json"), `${JSON.stringify({ includeCoAuthoredBy: false, ...settings }, null, 2)}\n`);
  mkdirSync(join(config, "projects"), { recursive: true });
  return {
    config,
    home,
    dispose: () => rmSync(config, { recursive: true, force: true }),
  };
}

const SESSION_PATH = [join(homedir(), ".bun", "bin"), "/usr/local/bin", "/usr/bin", "/bin"];

// sessionPath keeps every session PATH directory but never shows a host vh-adlc. The installer rejects a
// PATH binary that reports the locked version with another digest, so a system vh-adlc of the same
// version as a fixture copy's lock would stop every scenario at "deterministic checks unavailable". A
// directory that holds vh-adlc is replaced by a profile directory linking all of its other entries.
function sessionPath(p: Profile): string {
  return SESSION_PATH.map((dir, i) => {
    if (!existsSync(join(dir, "vh-adlc"))) return dir;
    const mirror = join(p.config, "path", String(i));
    if (!existsSync(mirror)) {
      mkdirSync(mirror, { recursive: true });
      for (const name of readdirSync(dir)) if (name !== "vh-adlc") symlinkSync(join(dir, name), join(mirror, name));
    }
    return mirror;
  }).join(":");
}

function env(p: Profile): Record<string, string> {
  return {
    PATH: sessionPath(p),
    HOME: p.home,
    XDG_CACHE_HOME: join(p.home, ".cache"),
    CLAUDE_CONFIG_DIR: p.config,
    GIT_CONFIG_GLOBAL: join(p.home, ".gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    LANG: "C.UTF-8",
    TERM: "dumb",
    ...(CLAUDE_TOKEN ? { CLAUDE_CODE_OAUTH_TOKEN: CLAUDE_TOKEN } : {}),
  };
}

export type Turn = {
  result: string;
  sessionId: string;
  isError: boolean;
  turns: number;
  costUsd: number;
  model: string;
  raw: string;
};

export type RunOptions = {
  cwd: string;
  pluginDirs?: string[];
  resume?: string;
  model?: string;
  maxTurns?: number;
  timeoutMs?: number;
  // Extra environment, such as a token for a scenario that writes to GitHub.
  env?: Record<string, string>;
};

// SIGNED_IN_LIMITS goes into the evidence of every run on the signed-in route.
export const SIGNED_IN_LIMITS = "Signed-in route: Bash was not confined and could have reached real paths; its commands were scanned afterwards. Transcripts stay in the real ~/.claude/projects. The real docs cache was compared by entry names only, the plugin record by hash.";

/** The real files a run must leave alone: the plugin record's hash and the docs cache's entry names. */
export function realHostState(): string {
  const record = join(homedir(), ".claude", "plugins", "installed_plugins.json"), docs = join(homedir(), "Library", "Caches", "vh-adlc", "docs");
  return JSON.stringify({ record: existsSync(record) ? createHash("sha256").update(readFileSync(record)).digest("hex") : null, docs: existsSync(docs) ? readdirSync(docs).sort() : null });
}

type Init = { apiKeySource?: string; plugins?: { path?: string }[]; mcp_servers?: unknown[] } | undefined;
const resolved = (path: string) => (existsSync(path) ? realpathSync(path) : path);

/** What a session's start report shows beyond the subscription and the given plugins. */
export function foreignInit(init: Init, pluginDirs: string[]): string[] {
  // Claude Code lists the plugins built into it with the path "builtin"; every other one must be ours.
  const plugins = (init?.plugins ?? []).map((x) => x.path ?? "").filter((x) => x !== "builtin").map(resolved).sort();
  return [
    ...(init?.apiKeySource === "none" ? [] : [`API key source ${init?.apiKeySource}`]),
    ...(JSON.stringify(plugins) === JSON.stringify(pluginDirs.map(resolved).sort()) ? [] : [`plugins ${plugins.join(", ") || "none"}`]),
    ...((init?.mcp_servers ?? []).length ? ["an MCP server was loaded"] : []),
  ];
}

/** Why a Bash command leaves the fixture: it names the real home, or fetches from GitHub over HTTPS. */
export function commandLeaves(command: string, home = homedir(), sessionId = ""): string | null {
  // Only a plain, complete path to the session's own stored output may name the real home: no pattern,
  // variable or escape in it, and nothing glued on after a closing quote.
  for (let at = command.indexOf(home); at >= 0; at = command.indexOf(home, at + home.length)) {
    const path = command.slice(at).match(/^[\w./@+:-]+/)?.[0] ?? "", after = command.slice(at + path.length);
    if (!/^(?:["']?(?:[\s;|&)]|$))/.test(after) || fileLeaves(path, sessionId, home)) return "names the real home";
  }
  // A GitHub link in a verdict or a message is text; only a command that would open it counts.
  if (/\b(?:curl|wget|git\s+(?:-\S+\s+\S+\s+)*(?:clone|fetch|pull|push|ls-remote|remote|submodule|config))\b[^\n;|&]*https?:\/\/[^\s/]*github(?:usercontent)?\.com/.test(command)) return "opens a GitHub URL over HTTPS";
  if (/\bssh\b[^\n;|&]*\bgithub\.com\b/.test(command)) return "opens GitHub over ssh";
  if (/\bgh\b[^\n;|&]*--hostname\b|\bGH_HOST=/.test(command)) return "names a host for gh";
  // A script may write a link into the document; it counts when the script also makes a network call.
  if (/\b(?:bun|node|python3?)\b/.test(command) && /github(?:usercontent)?\.com/.test(command) && /\bfetch\s*\(|\burlopen\b|\burllib\b|\brequests\.|\bhttps?\.(?:get|request|client)\b|\bnode:https?\b|\bsocket\b/.test(command)) return "opens GitHub from a script";
  return null;
}

/** Whether a file tool reached the real home. A session may read back its own oversized tool output, which Claude Code keeps there. */
export function fileLeaves(path: string, sessionId: string, home = homedir()): boolean {
  if (!path) return false;
  // Compare real locations, so neither a symlink nor ".." can pass for another path.
  const real = (p: string): string => { const full = resolve(p); return existsSync(full) || dirname(full) === full ? resolved(full) : join(real(dirname(full)), full.slice(dirname(full).length)); };
  home = real(home);
  path = real(path);
  if (path !== home && !path.startsWith(`${home}/`)) return false;
  const own = path.slice(`${home}/.claude/projects/`.length).split("/");
  return !(path.startsWith(`${home}/.claude/projects/`) && sessionId !== "" && own.length === 4 && own[1] === sessionId && own[2] === "tool-results");
}

const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

// signedInEnvironment writes the file Claude Code sources before each Bash command, and returns its path.
// Every setting closes a way from the fixture to the owner's own logins, binaries or install records.
function signedInEnvironment(p: Profile, extra: Record<string, string> = {}): string {
  const root = dirname(p.home), bin = join(p.config, "bin"), tmp = join(root, "tmp");
  mkdirSync(bin, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  mkdirSync(join(p.config, "gh"), { recursive: true });
  if (!existsSync(join(bin, "bun"))) symlinkSync(process.execPath, join(bin, "bun"));
  const gitconfig = join(p.config, "gitconfig");
  writeFileSync(gitconfig, `${readFileSync(join(p.home, ".gitconfig"), "utf8")}[credential]\n\thelper =\n`);
  const values: Record<string, string> = {
    ...env(p), TMPDIR: tmp, ...extra, PATH: `${extra.PATH ?? sessionPath(p)}:${bin}`,
    GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: join(root, "fixture-ssh"),
    GH_TOKEN: "fixture-invalid", GITHUB_TOKEN: "fixture-invalid", GH_CONFIG_DIR: join(p.config, "gh"),
  };
  const file = join(p.config, "bash-env.sh");
  // The last lines run before every command: one whose environment differs never starts.
  writeFileSync(file, `${Object.entries(values).map(([k, v]) => `export ${k}=${quote(v)}`).join("\n")}
unset SSH_AUTH_SOCK
case "$(command -v gh)" in ""|${quote(`${root}/`)}*) ;; *) echo "isolation: gh is $(command -v gh)" >&2; exit 97;; esac
if [ "$HOME" != ${quote(p.home)} ] || [ -n "$(git config --get-all credential.helper)" ]; then echo "isolation: HOME or the credential helper differs" >&2; exit 97; fi
echo ok >> ${quote(join(p.config, "bash-env.log"))}
`);
  // Fail before the session starts when the file does not hold in a plain shell with the real environment.
  const r = Bun.spawnSync(["/bin/bash", "-c", `. ${quote(file)} && printf '%s' "$HOME"`], { stdout: "pipe", stderr: "pipe" });
  if (r.exitCode !== 0 || r.stdout.toString() !== p.home) throw new Error(`the signed-in route is not isolated: ${r.stderr.toString()}`);
  return file;
}

// keepTranscripts copies one session's transcripts, its subagents' included, into the profile, where toolUses
// reads them. On the signed-in route Claude Code writes them in the real profile; no other session's are read.
export function keepTranscripts(from: string, to: string, session: string) {
  if (!/^[\w-]+$/.test(session) || !existsSync(from)) return;
  for (const project of readdirSync(from)) for (const name of [`${session}.jsonl`, session]) {
    const source = join(from, project, name);
    if (existsSync(source)) cpSync(source, join(to, project, name), { recursive: true });
  }
}

// signedIn runs one turn on the signed-in route.
function signedIn(p: Profile, prompt: string, o: RunOptions): Turn {
  const outer: Record<string, string> = { SHELL: "/bin/bash", CLAUDE_ENV_FILE: signedInEnvironment(p, o.env) };
  // Without the file a command still finds no gh: the outer PATH holds system directories only.
  outer.PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
  for (const k of ["HOME", "USER", "LOGNAME", "LANG", "TMPDIR", "TERM"]) if (process.env[k]) outer[k] = process.env[k]!;
  const root = realpathSync(dirname(p.home));
  const roots = [...new Set([root, dirname(p.home)])];
  const args = [CLAUDE, "-p", "--verbose", "--output-format", "stream-json", "--setting-sources", "project", "--settings", join(p.config, "settings.json"),
    "--strict-mcp-config", "--permission-mode", "dontAsk", "--model", o.model ?? SIGNED_IN_MODEL, "--add-dir", root,
    "--allowedTools", ["Bash", "Skill", "Agent", "Task", ...roots.flatMap((r) => [`Read(/${r}/**)`, `Edit(/${r}/**)`])].join(","),
    "--disallowedTools", "WebSearch,WebFetch,Bash(/opt/homebrew/bin/gh *),Bash(/usr/local/bin/gh *)"];
  for (const d of o.pluginDirs ?? []) args.push("--plugin-dir", d);
  if (o.resume) args.push("--resume", o.resume);
  if (o.maxTurns) args.push("--max-turns", String(o.maxTurns));
  const count = join(p.config, "bash-env.log"), before = readFileSync(count, "utf8").split("\n").filter(Boolean).length;
  const r = Bun.spawnSync([...args, "--", prompt], { cwd: o.cwd, env: outer, stdout: "pipe", stderr: "pipe", timeout: o.timeoutMs ?? 1_200_000 });
  const raw = r.stdout.toString();
  const events = raw.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const init = events.find((e) => e.type === "system" && e.subtype === "init"), j = events.findLast((e) => e.type === "result");
  const blocks = events.flatMap((e) => (Array.isArray(e.message?.content) ? e.message.content : []) as Record<string, any>[]);
  const ran = new Set(blocks.filter((x) => x.type === "tool_result" && !x.is_error).map((x) => x.tool_use_id));
  const uses = blocks.filter((x) => x.type === "tool_use"), bash = uses.filter((x) => x.name === "Bash");
  keepTranscripts(join(homedir(), ".claude", "projects"), join(p.config, "projects"), String(j?.session_id ?? init?.session_id ?? ""));
  const log = join(p.config, "bash-env.log"), checked = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).length - before : 0;
  const wrong = [
    ...foreignInit(init, o.pluginDirs ?? []),
    ...(checked >= bash.filter((x) => ran.has(x.id)).length ? [] : ["a Bash command ran without the isolation check"]),
    ...bash.flatMap((x) => { const why = commandLeaves(String(x.input?.command ?? ""), homedir(), String(init?.session_id ?? "")); return why ? [`a Bash command ${why}`] : []; }),
    ...uses.filter((x) => x.name !== "Bash" && ran.has(x.id) && [x.input?.file_path, x.input?.path].some((y) => fileLeaves(String(y ?? ""), String(init?.session_id ?? "")))).map((x) => `${x.name} reached the real home: ${x.input?.file_path ?? x.input?.path}`),
  ];
  return {
    result: wrong.length ? `signed-in route refused: ${wrong.join("; ")}` : String(j?.result ?? r.stderr.toString()),
    sessionId: String(j?.session_id ?? ""),
    isError: wrong.length > 0 || !j || Boolean(j.is_error) || r.exitCode !== 0,
    turns: Number(j?.num_turns ?? 0),
    costUsd: Number(j?.total_cost_usd ?? 0),
    model: Object.keys(j?.modelUsage ?? {}).join(", "),
    raw,
  };
}

// claude runs one headless turn and returns its JSON result.
export function claude(p: Profile, prompt: string, o: RunOptions): Turn {
  if (SIGNED_IN) return signedIn(p, prompt, o);
  const args = [CLAUDE, "-p", prompt, "--output-format", "json", "--dangerously-skip-permissions"];
  for (const d of o.pluginDirs ?? []) args.push("--plugin-dir", d);
  if (o.resume) args.push("--resume", o.resume);
  if (o.model) args.push("--model", o.model);
  if (o.maxTurns) args.push("--max-turns", String(o.maxTurns));
  const r = Bun.spawnSync(args, {
    cwd: o.cwd,
    env: { ...env(p), ...o.env },
    stdout: "pipe",
    stderr: "pipe",
    timeout: o.timeoutMs ?? 1_200_000,
  });
  const raw = r.stdout.toString();
  let j: Record<string, unknown> = {};
  try {
    j = JSON.parse(raw);
  } catch {
    return { result: r.stderr.toString(), sessionId: "", isError: true, turns: 0, costUsd: 0, model: "", raw };
  }
  const usage = (j.modelUsage ?? {}) as Record<string, unknown>;
  return {
    result: String(j.result ?? ""),
    sessionId: String(j.session_id ?? ""),
    isError: Boolean(j.is_error) || r.exitCode !== 0,
    turns: Number(j.num_turns ?? 0),
    costUsd: Number(j.total_cost_usd ?? 0),
    model: Object.keys(usage).join(", "),
    raw,
  };
}

// cli runs a non-interactive claude subcommand, such as plugin install.
export function cli(p: Profile, cwd: string, ...args: string[]) {
  const r = Bun.spawnSync([CLAUDE, ...args], { cwd, env: env(p), stdout: "pipe", stderr: "pipe", timeout: 300_000 });
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
}

export function version(): string {
  const r = Bun.spawnSync([CLAUDE, "--version"], { stdout: "pipe" });
  return r.stdout.toString().trim();
}

export type ToolUse = { name: string; input: Record<string, unknown>; error: boolean; output: string; subagent: boolean; model: string; at: string; file: string; agent?: string };

// toolUses reads every tool call from the profile's session transcripts, subagents included, with
// whether its result was an error. Call it before the profile is disposed.
export function toolUses(p: Profile): ToolUse[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) walk(path);
      else if (e.name.endsWith(".jsonl")) files.push(path);
    }
  };
  walk(join(p.config, "projects"));
  const uses: ToolUse[] = [];
  for (const file of files) {
    const subagent = file.includes(`${sep}subagents${sep}`) || /agent-[^/]*\.jsonl$/.test(file);
    const byId = new Map<string, ToolUse>();
    // Claude Code names a subagent's type beside its transcript.
    const meta = file.replace(/\.jsonl$/, ".meta.json"), agent = existsSync(meta) ? String(JSON.parse(readFileSync(meta, "utf8")).agentType ?? "") : "";
    for (const line of readFileSync(file, "utf8").split("\n")) {
      if (!line.trim()) continue;
      let entry: { message?: { content?: unknown; model?: string }; timestamp?: string };
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      const content = entry.message?.content;
      if (!Array.isArray(content)) continue;
      for (const block of content as Record<string, unknown>[]) {
        if (block.type === "tool_use") {
          const use = { name: String(block.name), input: (block.input ?? {}) as Record<string, unknown>, error: false, output: "", subagent, model: String(entry.message?.model ?? ""), at: String(entry.timestamp ?? ""), file, agent };
          byId.set(String(block.id), use);
          uses.push(use);
        } else if (block.type === "tool_result") {
          const use = byId.get(String(block.tool_use_id));
          if (!use) continue;
          use.error = Boolean(block.is_error);
          const c = block.content;
          use.output = (typeof c === "string" ? c : Array.isArray(c) ? c.map((x: Record<string, unknown>) => String(x.text ?? "")).join("\n") : "").slice(0, 4000);
        }
      }
    }
  }
  return uses;
}
