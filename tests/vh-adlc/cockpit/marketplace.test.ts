import { expect, test } from "bun:test";

const root = new URL("../../../", import.meta.url);
const slug = "vh-adlc-cockpit";
const plugin = new URL(`plugins/${slug}/`, root);

interface Catalog {
  plugins: Array<{ name: string }>;
}

interface Manifest {
  name: string;
  version: string;
}

async function json<T>(url: URL): Promise<T> {
  return Bun.file(url).json();
}

test("both marketplaces package Session Cockpit as a separate optional plugin", async () => {
  const codex = await json<Catalog>(new URL(".agents/plugins/marketplace.json", root));
  const claude = await json<Catalog>(new URL(".claude-plugin/marketplace.json", root));
  expect(codex.plugins.find((item) => item.name === slug)).toMatchObject({
    source: { source: "local", path: `./plugins/${slug}` },
    policy: { installation: "AVAILABLE" },
  });
  expect(claude.plugins.find((item) => item.name === slug)).toMatchObject({
    source: `./plugins/${slug}`,
  });
  const codexManifest = await json<Manifest>(new URL("plugin.json", plugin));
  const claudeManifest = await json<Manifest>(new URL(".claude-plugin/plugin.json", plugin));
  expect(codexManifest.name).toBe(slug);
  expect(claudeManifest.name).toBe(slug);
  expect(codexManifest.version).toBe(claudeManifest.version);
  expect(await Bun.file(new URL("skills/session-cockpit/SKILL.md", plugin)).exists()).toBe(true);
  const hooks = new URL("hooks/hooks.json", plugin);
  const config = await json<{ modules: string[] }>(hooks);
  expect(config.modules).toHaveLength(1);
  const observer = new URL(config.modules[0], hooks);
  expect(observer.href.startsWith(plugin.href)).toBe(true);
  expect(await Bun.file(observer).exists()).toBe(true);
});
