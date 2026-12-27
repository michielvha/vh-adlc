import { afterEach, expect, setDefaultTimeout, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { codexHooks } from "../../../plugins/vh-adlc/scripts/items/trust";
import { render, verdict, type HostStatus } from "../../../plugins/vh-adlc/scripts/items/status";

// Bun keeps this for one file only. These tests run git many times, and a busy host needs far more than 5 seconds.
setDefaultTimeout(120_000);

const plugin = join(import.meta.dir, "../../../plugins/vh-adlc"), dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

/** A `codex` that answers `hooks/list` as 0.179.0 does, and only after `initialized`, and a Codex folder. */
function codex(hooks: unknown[] | "silent", enabled = true) {
  const dir = mkdtempSync(join(tmpdir(), "wi-trust-")); dirs.push(dir);
  mkdirSync(join(dir, "bin")); mkdirSync(join(dir, "home"));
  if (enabled) writeFileSync(join(dir, "home/config.toml"), '[plugins."vh-adlc@vhco-tools"]\nenabled = true\n');
  const program = join(dir, "bin/codex");
  writeFileSync(program, `#!${process.execPath}
let ready = false;
for await (const line of console) {
  const m = JSON.parse(line);
  if (m.method === "initialize") console.log(JSON.stringify({ id: m.id, result: {} }));
  if (m.method === "initialized") ready = true;
  if (m.method === "hooks/list" && ready && ${hooks !== "silent"}) console.log(JSON.stringify({ method: "other" }) + "\\n" + JSON.stringify({ id: m.id, result: { data: [{ cwd: m.params.cwds[0], hooks: ${JSON.stringify(hooks)}, warnings: [], errors: [] }] } }));
}
`);
  chmodSync(program, 0o755);
  return { home: join(dir, "home"), program };
}
const hook = (trustStatus: string, over = {}) => ({ pluginId: "vh-adlc@vhco-tools", eventName: "stop", enabled: true, trustStatus, ...over });

test("hooks that Codex skips are named, and trusted ones are not", async () => {
  const say = async (...hooks: unknown[]) => { const c = codex(hooks); return codexHooks(c.home, c.program); };
  expect(await say(hook("trusted"), hook("managed"), hook("untrusted", { pluginId: "other@x" }))).toBeUndefined();
  expect(await say(hook("trusted"), hook("untrusted"))).toContain("/hooks");
  expect(await say(hook("modified"))).toContain("/hooks");
  expect(await say(hook("trusted", { enabled: false }))).toContain("/hooks");
  // The plugin is on, and Codex knows none of its hooks.
  expect(await say()).toContain("none of the hooks");
});

test("a host where Codex does not have the plugin says nothing, and a failed read is an error", async () => {
  const without = codex([], false);
  expect(await codexHooks(without.home, without.program)).toBeUndefined();
  expect(await codexHooks(join(without.home, "absent"), undefined)).toBeUndefined();
  const silent = codex("silent");
  await expect(codexHooks(silent.home, silent.program, 300)).rejects.toThrow("no answer");
  await expect(codexHooks(silent.home, undefined)).rejects.toThrow("no codex command");
});

test("status shows it and is not clean", () => {
  const nothing = { open: [], closed: [], decisions: [], cleared: [], unread: [] }, host: HostStatus = { host: "here", items: [], unregistered: [], saved: [], unread: [], hooks: "Codex skips them" };
  expect(render([host], nothing)).toContain("Hooks (1)\n  here  Codex skips them"); expect(verdict([host], nothing)).toBe("left");
  expect(render([host], nothing)).toEndWith("Result: left: no work; only the hooks need a step in Codex, named above");
  expect(render([{ ...host, unregistered: [{ path: "/x" }] }], nothing)).toEndWith("Result: left: 1 not registered, and the hooks need a step in Codex");
});

test("the manifest names the hooks, because Codex does not look for them in a plugin whose manifest has a schema", () => {
  const manifest = JSON.parse(readFileSync(join(plugin, "plugin.json"), "utf8"));
  expect(manifest.$schema).toBeString();
  expect(existsSync(join(plugin, manifest.extensions["com.openai"].hooks))).toBe(true);
});
