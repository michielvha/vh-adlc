// What a host can tell about chats, read from the files each harness keeps. Nothing here needs a model or a sign-in.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Run } from "../branches/branches";
import { alive } from "./item";

/** The harness folders. `held` says whether a process holds a lock file; undefined when this host cannot tell. */
export interface Places { claude: string; codex: string; held?: (path: string) => boolean | undefined }
export const places = (env: Record<string, string | undefined> = process.env): Places =>
  ({ claude: env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), codex: env.CODEX_HOME || join(homedir(), ".codex") });

/** A folder that does not exist holds nothing. One that cannot be read is an error, so nothing passes for absent. */
function list(path: string): string[] {
  try { return readdirSync(path); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
type Session = { pid: number; procStart?: string; sessionId?: string; bridgeSessionId?: string; status?: string; waitingFor?: string };

/** A process ID can be used again, so on Linux the start time has to match as well. */
export function same(session: Pick<Session, "pid" | "procStart">): boolean {
  if (!alive(session.pid)) return false;
  if (!session.procStart || process.platform !== "linux") return true;
  try { const stat = readFileSync(`/proc/${session.pid}/stat`, "utf8"); return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19] === session.procStart; } catch { return false; }
}
function locked(path: string): boolean | undefined {
  if (!Bun.which("flock")) return undefined;
  const code = Bun.spawnSync(["flock", "--nonblock", "--conflict-exit-code", "75", path, "true"]).exitCode;
  return code === 0 ? false : code === 75 ? true : undefined;
}

export function chats(p: Places) {
  let read: Session[] | undefined;
  const sessions = () => read ??= list(join(p.claude, "sessions")).filter(name => name.endsWith(".json")).flatMap(name => {
    let text: string;
    try { text = readFileSync(join(p.claude, "sessions", name), "utf8"); } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
    try { return [JSON.parse(text) as Session]; } catch { throw new Error(`cannot read the Claude chat record ${name}`); }
  }).filter(same);
  const claude = (id: string) => sessions().find(s => s.sessionId === id || s.bridgeSessionId === id);
  const codex = (id: string) => {
    const lock = join(p.codex, "thread-writer-locks", `${id}.lock`);
    try { statSync(lock); } catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return false; throw error; }
    if ((p.held ?? locked)(lock) === false) return false;
    const log = rollout(p, id);
    // Held, or this host cannot tell: only a finished last turn proves that nothing runs.
    if (!log) return true;
    const text = readFileSync(log, "utf8"), last = text.match(/"type":"(task_started|task_complete|turn_aborted)"/g)?.at(-1);
    return last === undefined || last.includes("task_started") || !text.endsWith("\n");
  };
  /** Every ID a chat goes by here. The last is the one its app knows, which an archive needs. */
  const names = (id: string) => { const s = claude(id); return [...new Set([s?.sessionId ?? id, s?.bridgeSessionId ?? id])]; };
  return { names, running: (id: string) => claude(id) !== undefined || codex(id), waiting: (id: string) => claude(id)?.waitingFor };
}

const rollout = (p: Places, id: string): string | undefined => {
  const root = join(p.codex, "sessions");
  return existsSync(root) ? [...new Bun.Glob(`*/*/*/rollout-*-${safe(id)}.jsonl`).scanSync({ cwd: root, absolute: true })][0] : undefined;
};
function safe(id: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error(`"${id}" is not a chat ID`);
  return id;
}

/** Whether a Codex chat is in the archive. */
export const stored = (p: Places, id: string) => list(join(p.codex, "archived_sessions")).some(name => name.endsWith(`-${safe(id)}.jsonl`));

/** Codex gives the same error for an archived and an unknown chat, so its archive folder is the proof. */
export function archiveCodex(p: Places, run: Run, id: string): void {
  if (stored(p, id)) return;
  const result = run(["codex", "archive", id]);
  if (!stored(p, id)) throw new Error(`Codex chat ${id} is not in the archive${result.stderr.trim() ? `: ${result.stderr.trim()}` : ""}`);
}
