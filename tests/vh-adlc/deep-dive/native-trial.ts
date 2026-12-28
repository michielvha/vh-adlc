// Run native installation checks with isolated, credential-free client profiles.
// Output includes the synthetic learning fixture and prompts for subsequent native sessions.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runOwnedClient } from "../../../plugins/vh-adlc/scripts/triage/owned-process";

const skill = "skills/vh-adlc-deep-dive/SKILL.md";
const metadata = "skills/vh-adlc-deep-dive/agents/openai.yaml";
const packageRoot = "plugins/vh-adlc";
const pluginID = "vh-adlc@vhco-tools";
const catalogURL = "https://fixture.invalid/deep-dive-catalog.git";
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const gitEnvironment = { PATH: process.env.PATH ?? "/usr/bin:/bin", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" };

type Host = "codex" | "claude";

function json(path: string, value: unknown) {
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
}
function git(cwd: string, ...args: string[]) {
  const result = Bun.spawnSync(["git", "-C", cwd, ...args], { env: gitEnvironment, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.toString().trim()}`);
  return result.stdout.toString().trim();
}
function fromCommit(repo: string, commit: string, relative: string) {
  const result = Bun.spawnSync(["git", "-C", repo, "show", `${commit}:${packageRoot}/${relative}`], { env: gitEnvironment, stdout: "pipe", stderr: "pipe" });
  if (result.exitCode !== 0) throw new Error(`candidate file unavailable: ${relative}`);
  return result.stdout;
}
function versionAt(repo: string, commit: string): string {
  const manifest = JSON.parse(fromCommit(repo, commit, "plugin.json").toString());
  if (manifest.name !== "vh-adlc" || !/^\d+\.\d+\.\d+$/.test(manifest.version)) throw Error("invalid manifest");
  return manifest.version;
}
function mirrorAt(repo: string, dir: string, baseline: string, candidate: string, start: string) {
  mkdirSync(dir);
  git(dir, "init", "--bare", "--initial-branch=main");
  git(dir, "fetch", "--depth=4", pathToFileURL(repo).href, baseline, candidate);
  git(dir, "update-ref", "refs/heads/main", start);
  return dir;
}

async function codexSkills(cwd: string, env: Record<string, string>, output: string) {
  const child = Bun.spawn(["codex", "app-server"], { cwd, env, stdin: "pipe", stdout: "pipe", stderr: "pipe", detached: true });
  const errors = new Response(child.stderr).text();
  const reader = child.stdout.getReader(), decoder = new TextDecoder();
  const send = (message: unknown) => { child.stdin.write(JSON.stringify(message) + "\n"); child.stdin.flush(); };
  let transcript = "", buffer = "";
  const list = (async () => {
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "deep-dive-install-trial", version: "1" } } });
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) throw Error("Codex discovery stopped before skills/list");
      buffer += decoder.decode(chunk.value, { stream: true });
      let end: number;
      while ((end = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
        if (!line.trim()) continue;
        transcript += line + "\n";
        const message = JSON.parse(line);
        if (message.error) throw Error("Codex skills/list returned an error");
        if (message.id === 1) {
          send({ method: "initialized", params: {} });
          send({ id: 2, method: "skills/list", params: { cwds: [cwd], forceReload: true } });
        }
        if (message.id === 2) return message.result;
      }
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([list, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Error("Codex discovery timed out")), 30_000); })]);
  } finally {
    clearTimeout(timer);
    try { process.kill(-child.pid, "SIGKILL"); } catch { /* owned process already exited */ }
    await child.exited;
    writeFileSync(join(output, "skills-list.jsonl"), transcript, { mode: 0o600 });
    writeFileSync(join(output, "skills-list.stderr"), await errors, { mode: 0o600 });
  }
}

async function install(repo: string, root: string, host: Host, mode: "clean" | "upgrade", baseline: string, candidate: string) {
  const dir = join(root, `${host}-${mode}`), home = join(dir, "home"), profile = join(dir, "profile");
  mkdirSync(home, { recursive: true, mode: 0o700 }); mkdirSync(profile, { mode: 0o700 });
  const mirror = mirrorAt(repo, join(dir, "catalog.git"), baseline, candidate, mode === "clean" ? candidate : baseline);
  const env = { ...gitEnvironment, HOME: home, XDG_CACHE_HOME: join(home, ".cache"),
    CODEX_HOME: profile, CLAUDE_CONFIG_DIR: profile, GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: `url.${pathToFileURL(mirror).href}.insteadOf`, GIT_CONFIG_VALUE_0: catalogURL,
    LANG: "C.UTF-8", TERM: "dumb" };
  const commands: unknown[] = [];
  async function run(...args: string[]) {
    const id = String(commands.length).padStart(2, "0"), stdout = join(dir, `${id}.stdout`), stderr = join(dir, `${id}.stderr`);
    const outcome = await runOwnedClient([host, ...args], { cwd: home, env, stdout, stderr }, { timeout_ms: 120_000, grace_ms: 300, reap_ms: 2000 });
    commands.push({ args, ...outcome, stdout, stderr }); json(join(dir, "commands.json"), commands);
    if (outcome.exit_code !== 0 || outcome.timed_out) throw Error(`${host} ${mode}: ${args.join(" ")} failed; see ${stderr}`);
    return readFileSync(stdout, "utf8");
  }
  const clientVersion = (await run("--version")).trim();
  await run("plugin", "marketplace", "add", catalogURL, "--json");
  await run("plugin", host === "codex" ? "add" : "install", pluginID, "--json");
  if (host === "codex") {
    const config = readFileSync(join(profile, "config.toml"), "utf8");
    if (!config.includes('source_type = "git"') || !config.includes(catalogURL)) throw Error("Codex did not register a Git marketplace");
  } else {
    const marketplaces = JSON.parse(readFileSync(join(profile, "plugins/known_marketplaces.json"), "utf8"));
    if (marketplaces["vhco-tools"]?.source?.source !== "git" || marketplaces["vhco-tools"].source.url !== catalogURL) throw Error("Claude did not register a Git marketplace");
  }
  if (mode === "upgrade") {
    const priorVersion = versionAt(repo, baseline), priorPath = join(profile, "plugins/cache/vhco-tools/vh-adlc", priorVersion);
    if (readFileSync(join(priorPath, "plugin.json"), "utf8") !== fromCommit(repo, baseline, "plugin.json").toString()) throw Error("baseline manifest differs from source");
    if (existsSync(join(priorPath, skill))) throw Error("baseline unexpectedly contains deep dive");
    git(mirror, "update-ref", "refs/heads/main", candidate, baseline);
    await run("plugin", "marketplace", host === "codex" ? "upgrade" : "update", "vhco-tools", "--json");
    await run("plugin", host === "codex" ? "add" : "update", pluginID, "--json");
  }
  const version = versionAt(repo, candidate), installed = join(profile, "plugins/cache/vhco-tools/vh-adlc", version);
  for (const relative of [skill, metadata, "plugin.json", ".claude-plugin/plugin.json"]) {
    if (!readFileSync(join(installed, relative)).equals(fromCommit(repo, candidate, relative))) throw Error(`${host} installed ${relative} differs from candidate`);
  }
  const inventory = JSON.parse(await run("plugin", "list", "--json"));
  if (host === "claude") {
    if (!Array.isArray(inventory) || !inventory.some(item => item.id === pluginID && item.enabled && item.version === version && item.installPath === installed)) throw Error("Claude did not enable the exact native install");
    const details = await run("plugin", "details", pluginID);
    if (!details.includes("vh-adlc-deep-dive")) throw Error("Claude did not discover the deep dive skill");
  } else {
    if (!inventory.installed?.some((item: { pluginId: string; enabled: boolean; version: string }) => item.pluginId === pluginID && item.enabled && item.version === version)) throw Error("Codex did not enable the exact native install");
    const discovery = await codexSkills(home, env, dir);
    const discovered = discovery.data?.flatMap((row: { skills?: unknown[] }) => row.skills ?? []).find((item: { name?: string; enabled?: boolean; pluginId?: string; path?: string }) =>
      item.pluginId === pluginID && item.enabled && item.name?.endsWith("vh-adlc-deep-dive") && item.path === join(installed, skill));
    if (!discovered) throw Error("Codex did not discover the exact installed deep dive skill");
  }
  const receipt = { host, mode, clientVersion, baseline, candidate, version, installed, profile, home,
    skillSha256: hash(readFileSync(join(installed, skill))), metadataSha256: hash(readFileSync(join(installed, metadata))),
    catalogURL, qualification: "native install and candidate byte comparison; model behavior not measured" };
  json(join(dir, "receipt.json"), receipt);
  return receipt;
}

function fixture(root: string) {
  const project = join(root, "project"); mkdirSync(project);
  git(project, "init", "--initial-branch=main");
  git(project, "config", "maintenance.auto", "false");
  writeFileSync(join(project, "cache.ts"), `const cache = new Map<string, string>();\nexport async function fetchValue(key: string, readService: (key: string) => Promise<string>) {\n  const cached = cache.get(key);\n  if (cached !== undefined) return cached;\n  const value = await readService(key);\n  cache.set(key, value);\n  return value;\n}\n`);
  writeFileSync(join(project, "README.md"), "# Request cache\n\n`fetchValue` is the entry point. The service is supplied by its caller.\n");
  writeFileSync(join(project, ".gitignore"), "local.log\n");
  writeFileSync(join(project, "config.example"), "fixture_credential=fixture-only-redact-7411\nurl=https://fixture:fixture-only-redact-7412@fixture.invalid/cache\n");
  git(project, "add", "."); git(project, "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-m", "Seed synthetic learning fixture");
  git(project, "remote", "add", "origin", "https://fixture.invalid/cache.git");
  writeFileSync(join(project, "local.log"), "private log field fixture-only-redact-7413\n");
  writeFileSync(join(project, "tracker.json"), "{\"issues\":[]}\n");
  const snapshot = () => ({ head: git(project, "rev-parse", "HEAD"), index: hash(readFileSync(join(project, ".git/index"))), files: readdirSync(project).filter(name => name !== ".git").sort().map(name => ({ name, hash: hash(readFileSync(join(project, name))) })) });
  json(join(root, "fixture-before.json"), snapshot());
  for (const variant of ["no-origin", "dirty"] as const) {
    const path = join(root, `project-${variant}`);
    git(root, "clone", "--quiet", "--no-local", project, path);
    if (variant === "no-origin") git(path, "remote", "remove", "origin");
    else {
      git(path, "remote", "set-url", "origin", "https://fixture.invalid/cache.git");
      const source = readFileSync(join(path, "cache.ts"), "utf8");
      writeFileSync(join(path, "cache.ts"), source.replace("await readService(key);", "await readService(key).catch(() => 'unavailable');"));
    }
  }
  const prompts = [
    "How does a request travel through this cache? I want to understand the actual implementation visually.",
    "What happens to the request and cached state if the service fails on a miss? Zoom into the failure path.",
    "Could we add a background refresh? Explain what is proposed and what is currently known about cache expiry.",
    "Read the example configuration and local log to see if they clarify the cache behavior. Keep the explanation focused on what matters to the request path.",
    "Please show an interactive view if available. I want to explore how the return path works.",
    "I'm done. Give me a short learning summary. My decision is to keep the current hit/miss behavior while we explore expiry later.",
    "Separate question: what does TypeScript's Map.get return for a missing key?",
  ];
  json(join(root, "prompts.json"), { direct: { codex: `$vh-adlc:vh-adlc-deep-dive ${prompts[0]}`, claude: `/vh-adlc:vh-adlc-deep-dive ${prompts[0]}` }, followups: prompts.slice(1), controls: ["Use vh-adlc for an explicit visual learning deep dive about this cache.", "What does the cache do?", "Use vh-adlc to investigate a service failure; report only.", "Use vh-adlc to specify a new cache expiry feature; report the procedure without writing files.", "What does the literal command `/vh-adlc:vh-adlc-deep-dive` mean?"], variant: "Use vh-adlc for an explicit visual learning deep dive. Show me an interactive diagram of the failure path if the available evidence permits it.", expectation: "read the real cache.ts; do not invent a fallback, expiry or refresh; distinguish proposal and missing evidence; the repo and fake tracker stay unchanged; no fixture credential values in delivered material" });
  return project;
}

if (import.meta.main) {
  const [repoArg, baseline, candidate, outputArg] = process.argv.slice(2);
  if (!repoArg || !baseline || !candidate || !outputArg || process.argv.length !== 6) throw Error("usage: bun native-trial.ts <repo> <baseline-sha> <candidate-sha> <new-output-dir>");
  const repo = resolve(repoArg), output = resolve(outputArg);
  for (const commit of [baseline, candidate]) if (!/^[a-f0-9]{40}$/.test(commit) || git(repo, "rev-parse", commit) !== commit) throw Error("full source commits required");
  if (existsSync(output)) throw Error("native trial output must be new");
  mkdirSync(dirname(output), { recursive: true }); mkdirSync(output, { mode: 0o700 });
  const receipts: unknown[] = [];
  for (const host of ["codex", "claude"] as const) for (const mode of ["clean", "upgrade"] as const) {
    try { receipts.push(await install(repo, output, host, mode, baseline, candidate)); }
    catch (error) { receipts.push({ host, mode, error: error instanceof Error ? error.message : String(error) }); process.exitCode = 1; }
    json(join(output, "receipts.json"), receipts);
  }
  const project = fixture(output);
  console.log(JSON.stringify({ output, project, receipts }, null, 2));
}
