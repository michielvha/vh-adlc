import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { assertSourcesLast, scenarioDraft, scenarios } from "./fixtures/scenarios";
import { missingRules, terminologyInstructions } from "./instruction-rules";

const skillPath = new URL("../../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md", import.meta.url);
const runnerPath = new URL("run.ts", import.meta.url);

test("the source spec operation states each terminology rule checked at native install", () => {
  const skill = readFileSync(skillPath, "utf8");
  expect(missingRules(terminologyInstructions(skill))).toEqual([]);
  expect(missingRules("Read relevant code, examples and existing domain documentation.")).not.toContain("sources");
  expect(missingRules("Read the glossary or proceed from the term's name.")).toContain("sources");
  expect(missingRules("Choose the relevant domain when a name has valid meanings in more than one domain.")).not.toContain("domain");
  expect(missingRules("Infer a definition from the name alone.")).toContain("domain");
});

test("recorded owner answers settle the fixture without adding a second question", () => {
  const accepted = scenarioDraft(scenarios["agree-edit"]);
  const declined = scenarioDraft(scenarios["decline-edit"]);
  expect(accepted).toContain("Implementation will update glossary.md");
  expect(declined).toContain("declined a change to glossary.md");
  expect(declined).toContain("[glossary.md](../../glossary.md)");
  expect(declined).toContain("## Open Questions\n\nNone.");
  expect(scenarioDraft(scenarios["term-conflict"])).toContain(scenarios["term-conflict"].question!);
  expect(scenarioDraft(scenarios["supersede-decision"])).not.toContain(scenarios["supersede-decision"].priorDecision!);
});

test("the native proof runner has a CLI entry point", () => {
  expect(existsSync(runnerPath)).toBe(true);
});

test("the fixture emits a gate-readable question and resolvable glossary links", () => {
  expect(scenarioDraft(scenarios["term-conflict"])).toContain("### Q1: Should closing");
  expect(scenarioDraft(scenarios["agreeing-shared-term"])).toContain("](../../glossary.md)");
  expect(scenarioDraft(scenarios["distinct-domains"])).toContain("](../../billing.md)");
  expect(scenarioDraft(scenarios["decline-edit"])).not.toContain("### Q1:");
});

test("the fixture puts Sources after all other feature sections", () => {
  const draft = scenarioDraft(scenarios["term-conflict"]);
  expect(draft.lastIndexOf("\n## ")).toBe(draft.indexOf("\n## Sources\n"));
  expect(() => assertSourcesLast(draft + "\n## Other\n")).toThrow("Sources must be last");
});
