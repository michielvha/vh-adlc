// Which vh-adlc plugin this session runs, and whether the Claude Code install record differs.
// Non-Claude hosts (Codex, Antigravity, plain shells, etc.) report the running version and skip the install comparison.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export type PluginStatus = { running: string; installed?: string; stale: boolean; warning?: string;
  path_binary?: string; locked_binary?: string; binary_warning?: string };

/**
 * A `vh-adlc` on PATH that is not the plugin's locked binary: operations must use the locked binary.
 * It is identified by its digest and never run, because an unverified program named vh-adlc can be a
 * wrapper that calls scripts/ensure-vh-adlc.sh, and running it to ask its version recursed without end.
 */
function pathBinary(): Pick<PluginStatus, "path_binary" | "locked_binary" | "binary_warning"> {
  const found = Bun.which("vh-adlc");
  if (!found) return {};
  const lock = JSON.parse(readFileSync(resolve(import.meta.dir, "../../vh-adlc.lock.json"), "utf8")) as
    { version: string; assets?: Record<string, { binary_sha256?: string }> };
  const platform = `${process.platform === "darwin" ? "darwin" : "linux"}_${process.arch === "arm64" ? "arm64" : "amd64"}`;
  const expected = lock.assets?.[platform]?.binary_sha256;
  let actual: string | undefined;
  try { actual = createHash("sha256").update(readFileSync(found)).digest("hex"); } catch { /* unreadable: unverified */ }
  if (expected && actual === expected) return { path_binary: lock.version, locked_binary: lock.version };
  return { path_binary: "unverified", locked_binary: lock.version,
    binary_warning: `vh-adlc on PATH (${found}) is not the locked ${lock.version} binary: its digest does not match the lock; run the binary scripts/ensure-vh-adlc.sh prints, never the one on PATH` };
}

/** The install that applies to `repo`: a project-scope install for it (or a directory holding it), else the user install. */
function installedFor(entries: { scope?: string; version?: string; projectPath?: string }[], repo: string): string | undefined {
  const holds = (path?: string) => !!path && (repo === path || repo.startsWith(path.replace(/\/+$/, "") + "/"));
  const project = entries.filter(entry => entry.scope === "project" && holds(entry.projectPath))
    .sort((a, b) => (b.projectPath?.length ?? 0) - (a.projectPath?.length ?? 0))[0];
  const chosen = project ?? entries.find(entry => entry.scope === "user") ?? entries.find(entry => entry.scope !== "project");
  return typeof chosen?.version === "string" ? chosen.version : undefined;
}

function isClaudeCodeSession(env: NodeJS.ProcessEnv = process.env): boolean {
  // A nested non-Claude host (such as Codex or Antigravity) can inherit Claude markers from its parent shell.
  if (env.CODEX_THREAD_ID || env.CODEX_SESSION_ID) return false;
  if (env.ANTIGRAVITY_AGENT || env.ANTIGRAVITY_CONVERSATION_ID) return false;
  return Boolean(env.CLAUDECODE || env.CLAUDE_CODE_SESSION_ID);
}

export function pluginStatus(repo: string): PluginStatus {
  const running = JSON.parse(readFileSync(resolve(import.meta.dir, "../../plugin.json"), "utf8")).version as string;
  const binary = pathBinary();
  if (!isClaudeCodeSession()) return { running, stale: false, ...binary };

  let installed: string | undefined;
  try {
    const config = process.env.CLAUDE_CONFIG_DIR?.trim() || join(homedir(), ".claude");
    const record = JSON.parse(readFileSync(join(config, "plugins", "installed_plugins.json"), "utf8"));
    const plugins = (record.plugins ?? record) as Record<string, unknown[]>;
    const entries = Object.entries(plugins).find(([key]) => key.startsWith("vh-adlc@"))?.[1] ?? [];
    installed = installedFor(entries as { scope?: string; version?: string; projectPath?: string }[], repo);
  } catch { /* no install record on this host */ }
  if (installed === undefined) return { running, stale: false, ...binary };
  if (installed === running) return { running, installed, stale: false, ...binary };
  return { running, installed, stale: true,
    warning: `this session runs vh-adlc ${running} but ${installed} is installed; restart the session to load it before continuing`, ...binary };
}
