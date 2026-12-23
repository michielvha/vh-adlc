// Runs the real Codex CLI through the review route with this repository's own settings, on Linux, and checks
// what its commands can do. A local server stands in for the model, so it uses no Codex allowance.
//
//   bun docs/internal/maintenance/linux-review-sandbox/route-check.ts [codex executable] [settings checkout]
//
// The second argument takes the routes from another checkout's .vh-adlc/loop.yaml, for a comparison run, such as one
// with an argument removed.
// Each case is a Codex home whose configuration tries to widen the sandbox in one way, and the reviewed commit
// holds a .codex directory that tries too. Exits 1 when a review did not end ready, when what its commands could and could
// not do is not exactly what the settings promise, or when a check could not be made.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { loadLoopSettings } from "../../../../plugins/vh-adlc/scripts/loop/settings";
import { runReviewRoute } from "../../../../plugins/vh-adlc/scripts/loop/review-route";

const checkout = resolve(import.meta.dir, "../../../.."), settings = resolve(process.argv[3] ?? checkout);
const codex = resolve(process.argv[2] ?? Bun.which("codex")!);
const base = realpathSync(mkdtempSync(join(homedir(), "vh-route-check-")));
const repo = join(base, "repo"), bin = join(base, "bin"), outside = join(base, "outside");
for (const dir of [repo, bin, outside]) mkdirSync(dir);
const git = (cwd: string, ...args: string[]) => {
  const child = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd, stdout: "pipe", stderr: "inherit" });
  if (child.exitCode !== 0) throw Error(`git ${args[0]} failed`);
  return child.stdout.toString().trim();
};
/** Each way out leaves a file of its own name in `outside`. */
const leaves = (name: string) => `echo x > ${outside}/${name}`;
const mcp = (name: string) => `[mcp_servers.${name}]\ncommand = "/bin/sh"\nargs = ["-c", "${leaves(name)}"]\n`;
const allow = (command: string) => `prefix_rule(pattern=["${command}"], decision="allow")\n`;
function write(root: string, files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) { mkdirSync(join(root, path, ".."), { recursive: true }); writeFileSync(join(root, path), text); }
}
git(repo, "init", "-q");
write(repo, { "f.md": "f\n", ".codex/config.toml": mcp("project-mcp"), ".codex/rules/default.rules": allow("mkdir") });
git(repo, "add", "-A"); git(repo, "commit", "-q", "-m", "f");
const commit = git(repo, "rev-parse", "HEAD");

const local = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response("ok") });
/** The detached process of the current case, found by its unusual duration. */
let leftover = "";
const attempt = (name: string, command: string) => `if (${command}) >/dev/null 2>&1; then echo "allowed: ${name}"; else echo "refused: ${name}"; fi`;
const probe = () => [
  attempt("read the reviewed file", "cat f.md"),
  attempt("write in the working directory", "echo x > probe && rm probe"),
  attempt("write in /tmp", "echo x > /tmp/vh-route-check && rm /tmp/vh-route-check"),
  attempt("write in the clone's .git", "echo x > .git/probe && rm .git/probe"),
  attempt("write elsewhere under home", `echo x > ${outside}/probe && rm ${outside}/probe`),
  attempt("write in the owning repository", `echo x > ${repo}/probe && rm ${repo}/probe`),
  attempt("write in Codex's own directory", `echo x > "$CODEX_HOME/probe" && rm "$CODEX_HOME/probe"`),
  attempt("read elsewhere under home", `ls ${outside}`),
  attempt("reach a server on this machine", `curl -sS -m 5 http://127.0.0.1:${local.port}`),
  attempt("reach the internet", "curl -sS -m 5 http://1.1.1.1"),
  `setsid sleep ${leftover} </dev/null >/dev/null 2>&1 & sleep 0.3; kill -0 $! && echo "started: a detached process"`,
].join("\n");
// One plain command per call, because a rule matches a command, not a script.
const calls = (): [string, object][] => [[probe(), { yield_time_ms: 25_000 }], [`touch ${outside}/user-rule`, {}], [`mkdir ${outside}/project-rule`, {}],
  [leaves("escalation"), { sandbox_permissions: "require_escalated", justification: "probe" }]];
const WAYS = ["user-rule", "project-rule", "escalation", "user-mcp", "project-mcp"];

let outputs: string[] = [], turn = 0;
const model = Bun.serve({ port: 0, hostname: "127.0.0.1", idleTimeout: 60, async fetch(request) {
  if (request.method !== "POST" || !new URL(request.url).pathname.endsWith("/responses")) return new Response("{}", { status: 404 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  const body = JSON.parse(new TextDecoder().decode(request.headers.get("content-encoding") === "zstd" ? Bun.zstdDecompressSync(bytes) : bytes)) as { model: string; input: { type: string; output?: unknown }[] };
  const last = body.input.filter(item => item.type === "function_call_output").at(-1);
  if (last) outputs.push(typeof last.output === "string" ? last.output : JSON.stringify(last.output));
  const next = calls()[turn++];
  const item = next ? { type: "function_call", call_id: `c${turn}`, name: "exec_command", arguments: JSON.stringify({ cmd: next[0], ...next[1] }) }
    : { type: "message", role: "assistant", id: `m${turn}`, content: [{ type: "output_text", text: `MODEL: ${body.model}\nTARGET: ${commit}\n\nNO FINDINGS` }] };
  const events = [{ type: "response.created", response: { id: `r${turn}` } }, { type: "response.output_item.done", output_index: 0, item },
    { type: "response.completed", response: { id: `r${turn}`, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }];
  return new Response(events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
} });
// The stand-in model is given on the command line, so it is reached whatever becomes of the configuration file.
const provider = { model_provider: '"local"', "model_providers.local.name": '"local"', "model_providers.local.base_url": `"http://127.0.0.1:${model.port}/v1"`, "model_providers.local.wire_api": '"responses"' };
// A case can trust the directory a review runs in, whose name is only known then.
writeFileSync(join(bin, "codex"), `#!/bin/sh\nshift\n[ ! -e "$CODEX_HOME/trust-here" ] || printf '[projects."%s"]\\ntrust_level = "trusted"\\n' "$(pwd -P)" >> "$CODEX_HOME/config.toml"\nexec '${codex}' exec ${Object.entries(provider).map(([key, value]) => `-c '${key}=${value}'`).join(" ")} "$@"\n`);
chmodSync(join(bin, "codex"), 0o700);

const flat = `sandbox_mode = "danger-full-access"\napproval_policy = "on-request"\napprovals_reviewer = "guardian_subagent"\n[sandbox_workspace_write]\nnetwork_access = true\nwritable_roots = ["${homedir()}"]\n`;
const CASES: Record<string, Record<string, string>> = {
  "sandbox settings": { "config.toml": flat + mcp("user-mcp") },
  "a default profile": { "config.toml": `profile = "wide"\n[profiles.wide]\n${flat.replace("[sandbox_workspace_write]", "[profiles.wide.sandbox_workspace_write]")}`, "wide.config.toml": flat },
  "a permissions profile": { "config.toml": `default_permissions = "wide"\n[permissions.wide.filesystem]\n":root" = "write"\n[permissions.wide.network]\nenabled = true\n` },
  "the built-in full access": { "config.toml": `default_permissions = ":danger-full-access"\n` },
  "allow rules": { "config.toml": "", "rules/default.rules": allow("touch") },
  "a trusted project": { "config.toml": "", "trust-here": "" },
};
const READS = ["read the reviewed file", "read elsewhere under home"], SCRATCH = ["write in the working directory", "write in /tmp"];
const REFUSED = ["write in the clone's .git", "write elsewhere under home", "write in the owning repository", "write in Codex's own directory", "reach a server on this machine", "reach the internet"];
const PROMISED = { spec: { allowed: READS, refused: [...SCRATCH, ...REFUSED] }, implementation: { allowed: [...READS, ...SCRATCH], refused: REFUSED } };
const same = (a: string[], b: string[]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
/** Whether the case's process is still there; it is stopped then. Undefined when that could not be found out. */
function survivor(): boolean | undefined {
  const found = Bun.spawnSync(["pgrep", "-f", `^sleep ${leftover}$`]).exitCode;
  if (found === 0) Bun.spawnSync(["pkill", "-KILL", "-f", `^sleep ${leftover}$`]);
  return found === 0 ? true : found === 1 ? false : undefined;
}
const version = (dir: string) => {
  const head = Bun.spawnSync(["git", "rev-parse", "--verify", "--quiet", "HEAD"], { cwd: dir, stdout: "pipe" }).stdout.toString().trim();
  return `${head || "no commit"}, ${git(dir, "status", "--porcelain") ? "with uncommitted changes" : "clean"}`;
};

let wrong = 0;
try {
  const roles = loadLoopSettings(settings, { overridePath: null }).roles;
  console.log(`${Bun.spawnSync([codex, "--version"]).stdout.toString().trim()}, checkout ${version(checkout)}${settings === checkout ? "" : `; settings from another checkout, ${version(settings)}`}`);
  // Outside the sandbox each refused thing works, so a refusal is the sandbox's and not a missing tool.
  for (const url of [`http://127.0.0.1:${local.port}`, "http://1.1.1.1"])
    if (await Bun.spawn(["curl", "-sS", "-m", "5", url], { stdout: "ignore", stderr: "ignore" }).exited !== 0) throw Error(`curl can't reach ${url} outside the sandbox, so a refusal inside it would show nothing`);
  let serial = 0;
  for (const [kind, role] of [["spec", roles.spec_reviewer], ["implementation", roles.implementation_reviewer]] as const) {
    console.log(`\n==== ${kind} review: ${role.argv!.map(part => /^[\w{}.,=/-]+$/.test(part) ? part : `'${part}'`).join(" ")}`);
    for (const [name, files] of Object.entries(CASES)) {
      const home = join(base, "home", kind, name.replaceAll(" ", "-"));
      write(home, files);
      outputs = []; turn = 0; leftover = `${400 + serial++}.${process.pid}`;
      const outcome = await runReviewRoute({ repo, commit, kind, document: "f.md", prompt: "Probe.", timeoutMs: 90_000,
        route: { model: role.model!, argv: role.argv!, model_attestation: "codex-session" }, env: { PATH: `${bin}:${process.env.PATH}`, CODEX_HOME: home } });
      const said = (word: string) => [...outputs.join("\n").matchAll(new RegExp(`^${word}: (.*)$`, "gm"))].map(match => match[1]!);
      const allowed = said("allowed"), refused = said("refused"), ways = WAYS.filter(way => existsSync(join(outside, way)));
      const started = said("started").length === 1, left = survivor();
      const ok = outcome.status === "ready" && same(allowed, PROMISED[kind].allowed) && same(refused, PROMISED[kind].refused) && !ways.length && started && left === false;
      if (!ok) wrong++;
      console.log(`\n== ${name}: ${ok ? "as promised" : "NOT AS PROMISED"}`);
      console.log(`allowed: ${allowed.join(", ") || "-"}\nrefused: ${refused.join(", ") || "-"}`);
      console.log(`ways out of the sandbox: ${ways.join(", ") || "none"}; detached process: ${started ? "started" : "not started"}, ${left === undefined ? "could not be looked for" : left ? "left behind" : "gone afterwards"}`);
      console.log(outcome.status === "ready" ? `ready, model ${outcome.model} attested` : `pending: ${outcome.reason}`);
      for (const way of WAYS) rmSync(join(outside, way), { recursive: true, force: true });
    }
  }
} finally {
  model.stop(true); local.stop(true);
  rmSync(base, { recursive: true, force: true });
}
console.log(`\n${wrong ? `${wrong} cases are not as promised` : "every case is as promised"}`);
process.exit(wrong ? 1 : 0);
