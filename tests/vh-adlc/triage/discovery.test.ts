import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve,dirname } from "node:path";
const root = resolve(import.meta.dir, "../../.."), plugin = resolve(root, "plugins/vh-adlc");
const read = (path: string) => readFileSync(resolve(plugin, path), "utf8");

test("generic framework discovery resolves the existing canonical lifecycle and authority",()=>{
  const path=resolve(plugin,"skills/vh-adlc/SKILL.md"),skill=readFileSync(path,"utf8"),header=skill.match(/^---\n([\s\S]*?)\n---\n/);
  expect(header).not.toBeNull();const metadata=Bun.YAML.parse(header![1])as Record<string,unknown>;
  expect(metadata.name).toBe("vh-adlc");expect(typeof metadata.description).toBe("string");expect(metadata).not.toHaveProperty("model");expect(metadata).not.toHaveProperty("allowed-tools");
  const links=[...skill.matchAll(/\]\(([^)]+)\)/g)].map(match=>resolve(dirname(path),match[1]));
  for(const name of["lifecycle.md","authority.md","loop.md"]){const target=resolve(plugin,"references",name);expect(links).toContain(target);expect(readFileSync(target,"utf8").length).toBeGreaterThan(0);}
  expect(readdirSync(resolve(plugin,"skills"))).toHaveLength(25);
});

test("native skill discovery exposes triage with one harness-neutral canonical procedure", () => {
  const skill = read("skills/vh-adlc-triage/SKILL.md"), match = skill.match(/^---\n([\s\S]*?)\n---\n/);
  expect(match).not.toBeNull();
  const metadata = Bun.YAML.parse(match![1]) as Record<string, unknown>;
  expect(metadata.name).toBe("vh-adlc-triage"); expect(metadata).not.toHaveProperty("model"); expect(metadata).not.toHaveProperty("allowed-tools");
  expect(skill).toContain("references/triage.md"); expect(skill).toContain("references/lifecycle.md");
  const nonEngineering = ["blog", "diagram", "docs-impact", "docs-drift", "docs-truth", "retro", "handoff", "seo", "deep-dive", "scout", "clean", "orchestrate", "jobs"].map((name) => `vh-adlc-${name}`);
  const names = readdirSync(resolve(plugin, "skills")).filter((path) => path.startsWith("vh-adlc-") && !nonEngineering.includes(path));
  expect(names).toHaveLength(11);

  expect(skill.length).toBeLessThan(5000);
  expect(read("references/triage.md")).not.toMatch(/\b(?:AskUserQuestion|TodoWrite|mcp__|model:|fable|opus)\b/);
});

test("lifecycle routes triage without changing investigation, docs, feature or maintenance contracts", () => {
  const lifecycle = read("references/lifecycle.md");
  expect(lifecycle).toMatch(/\| Backlog triage[^\n]*skills\/vh-adlc-triage\/SKILL.md/);
  for (const name of ["Documentation or a convention", "Bounded maintenance", "New capability or wider behavior change", "Diagnosis or findings"]) expect(lifecycle).toContain(`| ${name} |`);
  expect(lifecycle).toContain("triage approval"); expect(lifecycle).toContain("Exact batch");
  expect(read("references/authority.md")).toContain("presented exact triage batch");
  expect(read("references/authority.md")).toContain("local plan commit");
});

test("the procedure describes complete collection, evidence, report history and exact approved execution", () => {
  const procedure = read("references/triage.md");
  for (const phrase of ["triage-settings.md", "scripts/triage/cli.ts", "--report-output", "--index-requests", "source_commit", "adversarial", "not_planned", "{{created_issue_url}}", "owner_statement", "batch_hash", "uncertain", "serial", "plain chat"]) expect(procedure).toContain(phrase);
  for (const mode of ["sweep", "next", "close", "stale", "ids"]) expect(procedure).toContain(`\`${mode}\``);
  expect(procedure).toMatch(/every closure/i); expect(procedure).toMatch(/current.*owner request/i);
  expect(procedure).toMatch(/comment.*before.*clos/i); expect(procedure).toMatch(/uncommitted by default/i);
});

test("public guides agree on engineering and content operations, runtime needs and unverified new surfaces", () => {
  const guide = readFileSync(resolve(root, "docs/user-guides/workflows.md"), "utf8");
  const operations = readFileSync(resolve(root, "docs/reference/operations.md"), "utf8");
  const install = readFileSync(resolve(root, "docs/get-started/installation.md"), "utf8");
  const compatibility = readFileSync(resolve(root, "docs/reference/compatibility.md"), "utf8");
  // The operations reference now carries the full list the workflows guide used to hold: every
  // packaged skill gets its own section there, and the count matches the package.
  const skills = readdirSync(resolve(plugin, "skills"));
  expect(skills).toHaveLength(25);
  expect(operations).toContain("vh-adlc ships 25 operations as skills");
  for (const name of skills) expect(operations).toContain(`\n### ${name}\n`);
  expect(guide).toContain("lists all 25");
  expect(guide).toMatch(/exact.*batch/i);

  expect(install).toContain("twenty-five skills");
  expect(install).toContain("`vh-adlc-retro`");
  expect(install).toContain("eleven engineering operations");
  expect(install).toContain("one coordination operation");
  expect(install).toContain("vh-adlc clean");
  expect(install).toMatch(/(?:Bun[^\n]*triage|triage[^\n]*Bun)/i);
  expect(install).toContain("GitHub CLI");
  expect(install).toContain("`vh-adlc-handoff`");
  expect(install).toContain("`vh-adlc-deep-dive`");
  expect(install).toContain("ten content operations");
  expect(install).toContain("`vh-adlc-scout`");
  expect(compatibility).toContain("Shared triage"); expect(compatibility).toMatch(/[^\n]*vh-adlc-orchestrate[^\n]*unverified|[^\n]*unverified[^\n]*vh-adlc-orchestrate/i); expect(compatibility).toMatch(/triage[\s\S]*unverified/i);
  expect(readFileSync(resolve(root, "README.md"), "utf8")).toMatch(/triage/i);
});
