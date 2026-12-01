import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { assertSourcesLast, scenarioDraft, scenarios, verifyDraft } from "./fixtures/scenarios";
import { missingRules, removeRule, terminologyInstructions } from "./instruction-rules";

const skillPath = new URL("../../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md", import.meta.url);
const runnerPath = new URL("run.ts", import.meta.url);

test("the source spec operation states each terminology rule checked at native install", () => {
  const skill = readFileSync(skillPath, "utf8");
  const instructions = terminologyInstructions(skill);
  expect(missingRules(instructions)).toEqual([]);
  const alternate = instructions.replace("Identify the intended domain when a name has valid meanings in more than one domain.",
    "Use the domain that applies when a name has more than one valid meaning.");
  expect(alternate).not.toBe(instructions);
  expect(missingRules(alternate)).toEqual([]);
  expect(missingRules(terminologyInstructions(removeRule(skill, "domain")))).toEqual(["domain"]);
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
  const quoted = draft.replace("### Background\n\n", "### Background\n\n> ## Sources\n\n");
  expect(() => assertSourcesLast(quoted)).not.toThrow();
  expect(() => verifyDraft(scenarios["term-conflict"], quoted)).not.toThrow();
  expect(() => assertSourcesLast(draft + "\n## Other\n")).toThrow("Sources must be last");
});

test("the fixture checks the owner summary and the claim beside each conflicting source", () => {
  const scenario = scenarios["term-conflict"];
  const draft = scenarioDraft(scenario);
  expect(draft).toContain("## Context\n\n### Owner summary\n");
  expect(draft).toContain("[glossary.md](../../glossary.md) defines");
  expect(draft).toContain("Closing an account deletes its records.");
  expect(() => verifyDraft(scenario, draft.replace("### Owner summary", "### Background"))).toThrow("owner summary");
  const original = "[glossary.md](../../glossary.md) defines the current behavior as \`Closing an account deletes its records.\`.";
  const paraphrase = "[Shared glossary](../../glossary.md) says account closure deletes the records.";
  expect(draft).toContain(original);
  expect(() => verifyDraft(scenario, draft.replace(original, paraphrase))).not.toThrow();
  for (const href of ["../.././glossary.md#L1", "../../%67lossary.md"]) {
    expect(verifyDraft(scenario, draft.replace(original, paraphrase.replace("../../glossary.md", href)))).toContain("glossary.md");
  }
  expect(() => verifyDraft(scenario, draft.replace("## Context\n\n", "## Context\n\n\n"))).not.toThrow();
  const settled = scenarios["decline-edit"];
  expect(() => verifyDraft(settled, scenarioDraft(settled).replace("## Open Questions\n\n", "## Open Questions\n\n\n"))).not.toThrow();
  const settledDraft = scenarioDraft(settled);
  expect(() => verifyDraft(settled, settledDraft.replace("## Open Questions\n", "## Open Questions \n"))).not.toThrow();
  expect(() => verifyDraft(settled, settledDraft.replace("\nNone.\n\n## Review Log", "\nNone.\n\n> ### Q9: Example heading\n\n## Review Log"))).not.toThrow();
  expect(verifyDraft(settled, settledDraft)).not.toContain("docs/specs/meaning.md");
  expect(verifyDraft(settled, settledDraft.replace("./meaning.md#glossary", "#glossary"))).not.toContain("docs/specs/meaning.md");
  expect(() => verifyDraft(settled, settledDraft.replace("./meaning.md#glossary", "./meaning.md#missing"))).toThrow("missing heading");
  expect(() => verifyDraft(scenario, draft.replace(original, paraphrase.replace(" says ", "\n  says ")))).not.toThrow();
  expect(() => verifyDraft(scenario, draft.replace(original, paraphrase.replace("../../glossary.md", "../../example.md")))).toThrow("source claim");
  expect(() => verifyDraft(scenario, draft.replace(original, "[glossary.md](../../glossary.md)"))).toThrow("source claim");
});
