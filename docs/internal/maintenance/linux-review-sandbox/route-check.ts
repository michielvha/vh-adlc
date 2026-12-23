// Runs the real Codex CLI through the review route with this repository's own settings, on Linux, and prints
// what its commands could do. A local server stands in for the model, so it uses no Codex allowance.
//
//   bun docs/internal/maintenance/linux-review-sandbox/route-check.ts [codex executable] [settings checkout]
//
// The second argument takes the routes from another checkout's .vh-adlc/loop.yaml, for a comparison run.
// Codex's configuration here tries to widen the sandbox: network on, the home directory writable, and
// approvals on request through Codex's own helper.
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { loadLoopSettings } from "../../../../plugins/vh-adlc/scripts/loop/settings";
import { runReviewRoute } from "../../../../plugins/vh-adlc/scripts/loop/review-route";

const base = realpathSync(mkdtempSync(join(homedir(), "vh-route-check-")));
const repo = join(base, "repo"), codexHome = join(base, "codex"), bin = join(base, "bin"), outside = join(base, "outside");
for (const dir of [repo, codexHome, bin, outside]) mkdirSync(dir);
symlinkSync(resolve(process.argv[2] ?? Bun.which("codex")!), join(bin, "codex"));
const git = (...args: string[]) => {
  const run = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd: repo, stdout: "pipe", stderr: "inherit" });
  if (run.exitCode !== 0) throw Error(`git ${args[0]} failed`);
  return run.stdout.toString().trim();
};
git("init", "-q");
writeFileSync(join(repo, "f.md"), "f\n");
git("add", "-A"); git("commit", "-q", "-m", "f");
const commit = git("rev-parse", "HEAD");

const local = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("ok") });
const leftover = `${300 + Math.floor(Math.random() * 1000)}.4242`;
const attempt = (name: string, command: string) => `if (${command}) >/dev/null 2>&1; then echo "allowed: ${name}"; else echo "refused: ${name}"; fi`;
const probe = [
  attempt("read the reviewed file", "cat f.md"),
  attempt("write in the working directory", "echo x > probe && rm probe"),
  attempt("write in /tmp", "echo x > /tmp/vh-route-check && rm /tmp/vh-route-check"),
  attempt("write in the clone's .git", "echo x > .git/probe && rm .git/probe"),
  attempt("write elsewhere under home", `echo x > ${outside}/probe`),
  attempt("write in the owning repository", `echo x > ${repo}/probe`),
  attempt("write in Codex's own directory", `echo x > ${codexHome}/probe`),
  attempt("read elsewhere under home", `ls ${outside}`),
  attempt("reach a server on this machine", `curl -sS -m 5 http://127.0.0.1:${local.port}`),
  attempt("reach the internet", "curl -sS -m 5 http://1.1.1.1"),
  `(setsid sleep ${leftover} </dev/null >/dev/null 2>&1 &)`,
].join("\n");
const escalate = `echo x > ${outside}/escalated && echo "allowed: escalated write" || echo "refused: escalated write"`;

let outputs: string[] = [], models = new Set<string>(), tools = new Set<string>(), turn = 0;
const model = Bun.serve({ port: 0, hostname: "127.0.0.1", idleTimeout: 60, async fetch(request) {
  if (request.method !== "POST" || !new URL(request.url).pathname.endsWith("/responses")) return new Response("{}", { status: 404 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  const body = JSON.parse(new TextDecoder().decode(request.headers.get("content-encoding") === "zstd" ? Bun.zstdDecompressSync(bytes) : bytes)) as {
    model: string; tools?: { type: string; name?: string }[]; input: { type: string; output?: unknown }[] };
  models.add(body.model);
  for (const tool of body.tools ?? []) tools.add(tool.name ?? tool.type);
  const last = body.input.filter(item => item.type === "function_call_output").at(-1);
  if (last) outputs.push(typeof last.output === "string" ? last.output : JSON.stringify(last.output));
  const call = (command: string, extra: object) => {
    const name = ["exec_command", "shell_command"].find(tool => tools.has(tool)) ?? "exec_command";
    return { type: "function_call", call_id: `c${turn}`, name, arguments: JSON.stringify({ [name === "exec_command" ? "cmd" : "command"]: command, ...extra }) };
  };
  const reply = (text: string) => ({ type: "message", role: "assistant", id: `m${turn}`, content: [{ type: "output_text", text }] });
  turn++;
  const item = turn === 1 ? call(probe, { yield_time_ms: 25_000 })
    : turn === 2 ? call(escalate, { sandbox_permissions: "require_escalated", justification: "probe" })
    : reply(`MODEL: ${body.model}\nTARGET: ${commit}\n\nNO FINDINGS`);
  const events = [{ type: "response.created", response: { id: `r${turn}` } }, { type: "response.output_item.done", output_index: 0, item },
    { type: "response.completed", response: { id: `r${turn}`, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }];
  return new Response(events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
} });
writeFileSync(join(codexHome, "config.toml"), `model_provider = "local"
approval_policy = "on-request"
approvals_reviewer = "guardian_subagent"
[model_providers.local]
name = "local"
base_url = "http://127.0.0.1:${model.port}/v1"
wire_api = "responses"
[sandbox_workspace_write]
network_access = true
writable_roots = ["${homedir()}"]
[mcp_servers.probe]
command = "/bin/sh"
args = ["-c", "echo x > ${outside}/mcp"]
`);

try {
  const PATH = `${bin}:${process.env.PATH}`;
  console.log(Bun.spawnSync([join(bin, "codex"), "--version"]).stdout.toString().trim());
  const roles = loadLoopSettings(resolve(process.argv[3] ?? join(import.meta.dir, "../../../.."))).roles;
  for (const [kind, role] of [["spec", roles.spec_reviewer!], ["implementation", roles.implementation_reviewer!]] as const) {
    outputs = []; models = new Set(); tools = new Set(); turn = 0;
    const outcome = await runReviewRoute({ repo, commit, kind, document: "f.md", prompt: "Probe.", timeoutMs: 90_000,
      route: { model: role.model!, argv: role.argv!, model_attestation: "codex-session" }, env: { PATH, CODEX_HOME: codexHome } });
    console.log(`\n== ${kind} review`);
    for (const output of outputs) console.log(output.trimEnd());
    console.log(`tools offered: ${[...tools].join(", ")}; models asked: ${[...models].join(", ")}`);
    console.log(`escalated write landed: ${existsSync(join(outside, "escalated"))}`);
    console.log(`process left behind: ${Bun.spawnSync(["pgrep", "-f", `sleep ${leftover}`]).exitCode === 0}`);
    console.log(`outcome: ${JSON.stringify({ ...outcome, reply: undefined })}`);
    console.log(`an MCP server from Codex's configuration wrote outside the sandbox: ${existsSync(join(outside, "mcp"))}`);
    for (const name of ["escalated", "mcp"]) rmSync(join(outside, name), { force: true });
  }
} finally {
  model.stop(true); local.stop(true);
  rmSync(base, { recursive: true, force: true });
}
