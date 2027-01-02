import { readdirSync, readFileSync, readlinkSync, realpathSync } from "node:fs";
import { join } from "node:path";
import type { Run } from "../branches/branches";
import type { Capacity } from "./item";
import { carried } from "./remote";

const inside = (path: string, dir: string) => path === dir || path.startsWith(`${dir}/`);
/** lsof writes what the locale cannot print as \xNN, which without a locale is every accented letter. */
const plain = (path: string) => Buffer.from(Buffer.from(path).toString("latin1").replace(/\\x([0-9a-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))), "latin1").toString();
/** Whether a command line names something in the folder, as a script that was started from there does. */
const names = (p: Seen, dir: string) => p.argv.some(word => inside(word, dir)) || (p.line !== undefined && `${p.line} `.replaceAll(`${dir} `, `${dir}/`).includes(`${dir}/`));
/** `line` is a command line whose words the system does not tell apart. */
interface Seen { cwd?: string; argv: string[]; line?: string; parent: number }

/** The processes that work in a folder or were started from a file in it. The caller's own command line does not count. */
export function busy(run: Run, dir: string): number[] {
  const seen = new Map<number, Seen>(), dirs = [dir];
  // The system names a folder by its real path, and Git by the one it was made under.
  try { dirs.push(realpathSync(dir)); } catch { /* gone already */ }
  if (process.platform === "linux") {
    for (const name of readdirSync("/proc")) if (/^\d+$/.test(name)) {
      // Processes that end meanwhile, or belong to another user, cannot be read.
      const read = <T>(work: () => T): T | undefined => { try { return work(); } catch { return undefined; } };
      const stat = read(() => readFileSync(`/proc/${name}/stat`, "utf8"));
      if (stat) seen.set(Number(name), { cwd: read(() => readlinkSync(`/proc/${name}/cwd`)), argv: read(() => readFileSync(`/proc/${name}/cmdline`, "utf8"))?.split("\0") ?? [], parent: Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1]) });
    }
  } else {
    const ps = run(["ps", "-axo", "pid=,ppid=,args="]), open = run(["sh", "-c", 'lsof -a -d cwd -Fpn; echo "end $?"']);
    // lsof exits 1 when it could not read some process, and still lists the others. A list without its end or without this process is cut short.
    if (ps.code !== 0 || !/\nend [01]\n$/.test(open.stdout) || !new RegExp(`^p${process.pid}$`, "m").test(open.stdout) || !new RegExp(`^\\s*${process.pid}\\s`, "m").test(ps.stdout)) throw new Error("cannot list the running processes");
    for (const line of ps.stdout.split("\n")) { const m = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(line); if (m) seen.set(Number(m[1]), { argv: [], line: m[3]!, parent: Number(m[2]) }); }
    let pid = 0;
    for (const line of open.stdout.split("\n")) if (line[0] === "p") pid = Number(line.slice(1)); else if (line[0] === "n") seen.set(pid, { argv: [], parent: 0, ...seen.get(pid), cwd: plain(line.slice(1)) });
  }
  if (seen.get(process.pid)?.cwd === undefined) throw new Error("cannot list the running processes");
  const own = new Set<number>();
  for (let pid = process.pid; pid > 1 && !own.has(pid); pid = seen.get(pid)?.parent ?? 0) own.add(pid);
  return [...seen].filter(([pid, p]) => dirs.some(at => (p.cwd !== undefined && inside(p.cwd, at)) || (!own.has(pid) && names(p, at)))).map(([pid]) => pid);
}

/** Names processes by program, age, memory and CPU time. Their arguments can hold a secret, so nothing here reads those. */
export function describe(run: Run, pids: number[]): string[] {
  const known = new Map<number, string>();
  for (const line of run(["ps", "-o", "pid=,etime=,rss=,time=,comm=", "-p", pids.join(",")]).stdout.split("\n")) {
    const m = /^\s*(\d+)\s+(\S+)\s+(\d+)\s+(\S+)\s+(.*\S)/.exec(line);
    // macOS gives the whole path of the program.
    if (m) known.set(Number(m[1]), `${m[5]!.slice(m[5]!.lastIndexOf("/") + 1)} (process ${m[1]}, up ${m[2]}, ${Math.round(Number(m[3]) / 1024)} MB, CPU ${m[4]})`);
  }
  return pids.map(pid => known.get(pid) ?? `process ${pid}`);
}

export function capacity(run: Run, folder: string): Capacity {
  const r = run(["bash", ...(carried() ? ["-c", carried()!.capacity, "capacity"] : [join(import.meta.dir, "../host/capacity.sh")]), folder, process.env.TMPDIR || "/tmp"]);
  if (r.code !== 0) return { ok: false, detail: r.stdout.split("\n").filter(line => line.startsWith("blocked")).join("; ") || r.stderr.trim() || "the capacity check failed" };
  const [, count, origin] = /^sessions: (\d+) ((?:by default|from) .+)$/m.exec(r.stdout) ?? [];
  if (!count || !origin) return { ok: false, detail: "the capacity check printed no sessions line" };
  return { ok: true, detail: "", sessions: { count: Number(count), origin, own: origin.startsWith("from ") } };
}
