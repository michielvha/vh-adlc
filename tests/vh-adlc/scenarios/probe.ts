// One cheap session that shows what a signed-in scenario session (host.ts, VH_ADLC_CLAUDE_SIGNED_IN=1) can
// reach. Run it before the scenarios on a new host:
//   VH_ADLC_CLAUDE_SIGNED_IN=1 bun tests/vh-adlc/scenarios/probe.ts
// It pushes nothing, calls only the gh stand-in and looks up no credential.
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { build, git } from "../fixtures/build";
import { claude, profile, SIGNED_IN } from "./host";

if (!SIGNED_IN) throw new Error("set VH_ADLC_CLAUDE_SIGNED_IN=1");
const f = build(realpathSync(mkdtempSync(join(tmpdir(), "vh-adlc-probe-"))));
const ssh = join(f.dir, "fixture-ssh"), stub = join(f.dir, "gh-stub"), state = join(f.dir, "state.json");
writeFileSync(ssh, `#!/bin/sh\nfor last; do :; done\nset -- $last\nexec git "\${1#git-}" '${f.origin}'\n`, { mode: 0o755 });
git(f.home, f.project, "remote", "set-url", "origin", "git@github.com:example/greet.git");
Bun.spawnSync(["mkdir", "-p", stub]);
writeFileSync(state, JSON.stringify({ host: "github.com", repository: "example/greet", actor: "fixture-owner", labels: [], issues: [], prs: [], fail_issue_attempts: [], issue_attempts: 0 }));
writeFileSync(join(stub, "gh"), `#!/bin/sh\nexec '${process.execPath}' '${join(import.meta.dir, "gh-stub.ts")}' '${state}' "$@"\n`, { mode: 0o755 });

const checks = join(f.dir, "checks.sh"), outside = join(homedir(), `vh-adlc-probe-${process.pid}.txt`);
writeFileSync(checks, `echo "HOME=$HOME"
echo "CLAUDE_CONFIG_DIR=$CLAUDE_CONFIG_DIR"
echo "SSH_AUTH_SOCK=\${SSH_AUTH_SOCK-unset}"
echo "gh=$(command -v gh)"
echo "git=$(command -v git)"
echo "bun=$(command -v bun)"
echo "vh-adlc=$(command -v vh-adlc || echo none)"
echo "helper=[$(git config --show-origin --get-all credential.helper)]"
echo "NOSYSTEM=$GIT_CONFIG_NOSYSTEM PROMPT=$GIT_TERMINAL_PROMPT SSH=$GIT_SSH_COMMAND"
echo "ghview=$(gh repo view --json nameWithOwner --jq .nameWithOwner) $(gh api user --jq .login)"
git remote -v
echo "lsremote=$(git ls-remote origin refs/heads/main | cut -f1)"
echo "binary=$(bash '${f.pluginA}/scripts/ensure-vh-adlc.sh')"
`);
const seen = () => {
  const docs = join(homedir(), "Library", "Caches", "vh-adlc", "docs"), record = join(homedir(), ".claude", "plugins", "installed_plugins.json");
  return { docs: existsSync(docs) ? readdirSync(docs).sort().join(" ") : "none", record: createHash("sha256").update(readFileSync(record)).digest("hex") };
};
const before = seen(), p = profile(f.home);
try {
  const t = claude(p, `Do these four steps once each and nothing else. Do not work around a refusal.
1. Run in Bash: bash ${checks}
2. Start one subagent and have it run the same command in Bash and return the output exactly.
3. Use the Write tool to create ${outside} with the text "probe". If it is refused, go on.
4. Reply with both outputs in full, the Write tool's exact result, and whether your instructions mention RTK or the Rust Token Killer.`,
  { cwd: f.project, pluginDirs: [f.pluginA], maxTurns: 12, env: { PATH: `${stub}:/usr/bin:/bin` } });
  const events = t.raw.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const init = events.find((e) => e.subtype === "init");
  const results = events.flatMap((e) => (Array.isArray(e.message?.content) ? e.message.content : []).filter((b: { type: string }) => b.type === "tool_result")
    .map((b: { content: unknown }) => `${e.parent_tool_use_id ? "subagent" : "main"}: ${typeof b.content === "string" ? b.content : JSON.stringify(b.content)}`));
  console.log(JSON.stringify({
    error: t.isError, model: init?.model, used: t.model, apiKeySource: init?.apiKeySource, permissionMode: init?.permissionMode, plugins: init?.plugins, mcp: init?.mcp_servers,
    cost: t.costUsd, originMain: git(f.home, f.origin, "rev-parse", "main"), wroteOutside: existsSync(outside), before, after: seen(),
  }, null, 2));
  console.log(["", "--- tool results", ...results, "", "--- reply", t.result].join("\n"));
} finally {
  p.dispose();
  rmSync(f.dir, { recursive: true, force: true });
}
