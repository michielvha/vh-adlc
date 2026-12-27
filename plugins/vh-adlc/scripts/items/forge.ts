// What GitHub knows and a status needs. Each read that fails is named, so nothing unread passes for absent.
import type { Run } from "../branches/branches";

export interface Pull { number: number; branch: string; conflict: boolean; failing: string[]; url: string }
export interface Decision { number: number; title: string; url: string; reply?: string }
export interface Forge { open: Pull[]; closed: { number: number; branch: string }[]; decisions: Decision[]; cleared: string[]; unread: string[] }
type Comment = { body: string };
type Raw = { number: number; title: string; url: string; headRefName: string; state: string; mergeable: string; labels: { name: string }[]; comments: Comment[]; statusCheckRollup: { name?: string; context?: string; conclusion?: string; state?: string }[] };

const label = "needs-decision", failed = ["FAILURE", "ERROR", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE"];
/** The exact answer the owner can send: the `Reply:` line of the newest comment that has one. */
function reply(comments: Comment[]): string | undefined {
  for (const { body } of [...comments].reverse()) { const line = /^Reply:\s*(.+?)\s*$/m.exec(body)?.[1]; if (line) return line.replace(/^`(.*)`$/, "$1"); }
  return undefined;
}
const decision = ({ number, title, url, comments }: Raw): Decision => { const said = reply(comments); return { number, title, url, ...(said ? { reply: said } : {}) }; };

export function forge(run: Run, repository: string, waits: string[]): Forge {
  const result: Forge = { open: [], closed: [], decisions: [], cleared: [], unread: [] };
  const read = <T>(what: string, args: string[], use: (value: T) => void) => {
    const r = run(["gh", ...args]);
    if (r.code !== 0) { result.unread.push(`GitHub, ${what}: ${r.stderr.trim().split("\n")[0] || `exit ${r.code}`}`); return; }
    try { use(JSON.parse(r.stdout) as T); } catch { result.unread.push(`GitHub, ${what}: unexpected answer`); }
  };
  const list = (kind: string, args: string[], fields: string) => [kind, "list", ...args, "--repo", repository, "--limit", "200", "--json", fields];
  read<Raw[]>(`${label} issues`, list("issue", ["--state", "open", "--label", label], "number,title,url,comments"), found => { result.decisions.push(...found.map(decision)); });
  read<Raw[]>("open pull requests", list("pr", ["--state", "open"], "number,title,url,headRefName,mergeable,labels,comments,statusCheckRollup"), found => {
    result.open = found.map(p => ({ number: p.number, branch: p.headRefName, conflict: p.mergeable === "CONFLICTING", failing: p.statusCheckRollup.filter(c => failed.includes(c.conclusion || c.state || "")).map(c => c.name ?? c.context ?? "a check"), url: p.url }));
    result.decisions.push(...found.filter(p => p.labels.some(l => l.name === label)).map(decision));
  });
  read<Raw[]>("closed pull requests", list("pr", ["--state", "closed"], "number,headRefName,state"), found => { result.closed = found.filter(p => p.state === "CLOSED").map(p => ({ number: p.number, branch: p.headRefName })); });
  for (const url of new Set(waits)) {
    const m = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/(?:issues|pull)\/(\d+)$/.exec(url);
    if (!m) result.unread.push(`${url}: not a GitHub issue or pull request, so look yourself`);
    else read<{ state: string }>(url, ["api", `repos/${m[1]}/issues/${m[2]}`], v => { if (v.state === "closed") result.cleared.push(url); });
  }
  return result;
}
