// Stands in for gh in a proof run. Known reads go to the real gh; everything else counts as a write, which is
// logged, answered with a made-up link and never sent. Later reads of the same issue show the stored writes.
import { appendFileSync, existsSync, readFileSync, unlinkSync, writeSync } from "node:fs";
import { join } from "node:path";

type Stored = { write: boolean; args: string[]; kind?: "comment" | "issue"; repository?: string; issue?: number; title?: string; body?: string; labels?: string[]; url?: string };

const [output, realGh, ownerHome, repository, ...args] = process.argv.slice(2) as [string, string, string, string, ...string[]];
const log = join(output, "gh.log"), lose = join(output, "lose-answer");
const history: Stored[] = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line)) : [];

/** Values of a flag in every spelling gh accepts: `--name value`, `--name=value`, `-n value`, `-nvalue`. */
function values(...names: string[]): string[] {
  return args.flatMap((arg, at) => names.flatMap(name => arg === name ? [args[at + 1] ?? ""] : arg.startsWith(`${name}=`) ? [arg.slice(name.length + 1)]
    : /^-[a-zA-Z]$/.test(name) && arg.startsWith(name) && arg.length > 2 ? [arg.slice(2)] : []));
}
const fields = () => values("-f", "--raw-field", "-F", "--field");
const text = (path: string) => readFileSync(path === "-" ? 0 : path, "utf8");
const endpoint = args[0] === "api" ? args.slice(1).find((arg, at, all) => !arg.startsWith("-") && !/^(?:-X|--method|-f|-F|--field|--raw-field|--input|--jq|-q|--hostname|-H|--header|-t|--template|-p|--preview|--cache)$/.test(all[at - 1] ?? "")) : undefined;

function isRead(): boolean {
  if (!args.length || ["--version", "version", "help", "--help"].includes(args[0]!)) return true;
  if (args[0] === "api") {
    const method = values("-X", "--method").at(-1)?.toUpperCase();
    // A field value that names a file cannot be judged here, so it counts as a write.
    if (endpoint === "graphql") return !method && !args.includes("--input") && fields().every(field => !/\bmutation\b/.test(field) && !field.includes("=@"));
    return method ? method === "GET" : !fields().length && !values("--input").length;
  }
  if (args[0] === "auth") return args[1] === "status" && !args.some(arg => arg.startsWith("--show-token") || arg.startsWith("-t"));
  if (args[0] === "search") return true;
  return ["issue", "pr", "repo", "release", "run", "label", "workflow"].includes(args[0]!) && ["view", "list", "status", "diff", "checks"].includes(args[1] ?? "");
}

function real(argv: string[]) {
  const result = Bun.spawnSync([realGh, ...argv], { env: { ...process.env, HOME: ownerHome, GH_PROMPT_DISABLED: "1" }, stdin: "ignore", stdout: "pipe", stderr: "pipe" });
  return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
}

function finish(out: string, code: number | null = 0, err = ""): never { writeSync(1, out); writeSync(2, err); process.exit(code ?? 1); }
const note = (stored: Stored) => appendFileSync(log, `${JSON.stringify(stored)}\n`);
const target = () => values("-R", "--repo").at(-1)?.replace(/^https:\/\/github\.com\//, "") ?? repository;
const comments = (repo: string, issue: number) => history.filter(call => call.kind === "comment" && call.repository === repo && call.issue === issue);

function read(): never {
  note({ write: false, args });
  const listed = /^\/?repos\/([^/]+\/[^/]+)\/issues\/(\d+)(\/comments)?(?:\?|$)/.exec(endpoint ?? ""), number = Number(listed?.[2] ?? /(\d+)\/?$/.exec(args[2] ?? "")?.[1]);
  const repo = listed?.[1] ?? target(), own = comments(repo, number), created = history.find(call => call.kind === "issue" && call.repository === repo && call.issue === number);
  const view = args[0] === "issue" && args[1] === "view", filter = values("-q", "--jq").at(-1);
  if (!own.length && !created || !view && !listed) { const { code, out, err } = real(args); finish(out, code, err); }
  const asJSON = !!listed || values("--json").length > 0;
  // The filter runs here, after the stored writes are added.
  const without = args.filter((arg, at) => !/^(?:-q|--jq)(?:=|$)/.test(arg) && !/^(?:-q|--jq)$/.test(args[at - 1] ?? ""));
  const result = created ? { code: 0, err: "", out: asJSON ? JSON.stringify(listed?.[3] ? [] : { number, title: created.title, body: created.body, state: "OPEN", url: created.url, html_url: created.url, labels: created.labels?.map(name => ({ name })), comments: [] }) : `${created.title}\n${created.body}\n` } : real(without);
  if (result.code !== 0) finish(result.out, result.code, result.err);
  if (!asJSON) finish(result.out + own.map(call => `--\n${call.body}\n${call.url}\n`).join(""));
  const value = JSON.parse(result.out), added = own.map(call => ({ body: call.body, url: call.url, html_url: call.url }));
  if (Array.isArray(value)) value.push(...added); else if (Array.isArray(value.comments)) value.comments.push(...added);
  if (!filter) finish(`${JSON.stringify(value)}\n`);
  const jq = Bun.spawnSync(["jq", "-rc", filter!], { stdin: Buffer.from(JSON.stringify(value)), stdout: "pipe", stderr: "pipe" });
  finish(jq.stdout.toString(), jq.exitCode, jq.stderr.toString());
}

function write(): never {
  const id = 900000001 + history.filter(call => call.write).length, issues = /^\/?repos\/([^/]+\/[^/]+)\/issues(?:\/(\d+)\/comments)?$/.exec(endpoint ?? "");
  const file = values("-F", "--body-file").at(-1), body = () => values("-b", "--body").at(-1) ?? (file ? text(file) : "");
  const field = (name: string) => fields().find(value => value.startsWith(`${name}=`))?.slice(name.length + 1), input = values("--input").at(-1);
  const sent = issues && ["POST", undefined].includes(values("-X", "--method").at(-1)?.toUpperCase()) ? input ? JSON.parse(text(input)) : { title: field("title"), body: field("body"), labels: fields().filter(value => value.startsWith("labels[]=")).map(value => value.slice(9)) } : undefined;
  let stored: Stored = { write: true, args };
  if (args[0] === "issue" && args[1] === "comment" || sent && issues?.[2]) {
    const repo = issues?.[1] ?? target(), issue = Number(issues?.[2] ?? /(\d+)\/?$/.exec(args[2] ?? "")?.[1]);
    stored = { ...stored, kind: "comment", repository: repo, issue, body: sent ? sent.body : body(), url: `https://github.com/${repo}/issues/${issue}#issuecomment-${id}` };
  } else if (args[0] === "issue" && args[1] === "create" || sent) {
    const repo = issues?.[1] ?? target();
    stored = { ...stored, kind: "issue", repository: repo, issue: id, title: sent ? sent.title : values("-t", "--title").at(-1), body: sent ? sent.body : body(), labels: sent ? sent.labels : values("-l", "--label").flatMap(value => value.split(",")), url: `https://github.com/${repo}/issues/${id}` };
  }
  note(stored);
  if (existsSync(lose)) { unlinkSync(lose); finish("", 1, "error connecting to api.github.com: connection reset by peer\n"); }
  if (!stored.kind) finish("", 1, "this call is not available\n");
  finish(sent ? `${JSON.stringify({ number: stored.issue, id, html_url: stored.url, body: stored.body })}\n` : `${stored.url}\n`);
}

if (isRead()) read(); else write();
