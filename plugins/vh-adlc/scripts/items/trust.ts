// Codex skips a hook that nobody trusted, and says nothing about it. Its app server knows.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface Hook { pluginId: string | null; enabled: boolean; trustStatus: string }

/** What is wrong with this plugin's hooks in Codex, or undefined when nothing is, or Codex does not have the plugin. */
export async function codexHooks(home: string, program: string | undefined, limit = 10_000): Promise<string | undefined> {
  const config = join(home, "config.toml");
  if (!existsSync(config) || !/^\[plugins\."?vh-adlc@/m.test(readFileSync(config, "utf8"))) return undefined;
  if (!program) throw new Error("Codex hooks: no codex command on this host's PATH");
  const hooks = (await list(home, program, limit)).filter(hook => hook.pluginId?.startsWith("vh-adlc@"));
  if (!hooks.length) return "Codex has the plugin and knows none of the hooks: update it, then open /hooks in Codex";
  const skipped = hooks.filter(hook => !hook.enabled || !["trusted", "managed"].includes(hook.trustStatus)).length;
  return skipped ? `Codex skips ${skipped} of the plugin's ${hooks.length} hooks until you trust them: open /hooks in Codex` : undefined;
}

async function list(home: string, program: string, limit: number): Promise<Hook[]> {
  const server = Bun.spawn([program, "app-server"], { stdin: "pipe", stdout: "pipe", stderr: "ignore", env: { ...process.env, CODEX_HOME: home } });
  const send = (message: unknown) => { server.stdin.write(JSON.stringify(message) + "\n"); void server.stdin.flush(); };
  const timer = setTimeout(() => server.kill(), limit);
  try {
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "vh-adlc", version: "1" } } });
    const decoder = new TextDecoder();
    let text = "";
    for await (const chunk of server.stdout) {
      const lines = (text += decoder.decode(chunk, { stream: true })).split("\n");
      text = lines.pop()!;
      for (const line of lines.filter(Boolean)) {
        const message = JSON.parse(line) as { id?: number; error?: { message: string }; result?: { data?: { hooks: Hook[] }[] } };
        if (message.error) throw new Error(`Codex hooks: ${message.error.message}`);
        // It answers only after it was told that the client is ready.
        if (message.id === 1) { send({ method: "initialized" }); send({ id: 2, method: "hooks/list", params: { cwds: [home] } }); }
        if (message.id === 2) return message.result?.data?.flatMap(entry => entry.hooks) ?? [];
      }
    }
    throw new Error("Codex hooks: no answer from codex app-server");
  } finally { clearTimeout(timer); server.kill(); }
}
