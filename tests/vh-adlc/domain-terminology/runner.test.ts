import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { scenarioDraft, scenarios } from "./fixtures/scenarios";

const skillPath = new URL("../../../plugins/vh-adlc/skills/vh-adlc-spec/SKILL.md", import.meta.url);
const runnerPath = new URL("run.ts", import.meta.url);

const rules = [
  /shared user-facing term.*competing meanings/i,
  /read the relevant code, examples.*domain documentation/i,
  /identify the intended domain/i,
  /later owner instruction.*explicitly supersedes/i,
  /material choice.*Open Questions/i,
  /record the answer in Design.*remove the resolved question/i,
  /link.*agreeing definition/i,
  /if no applicable definition agrees.*feature glossary/i,
  /disagreeing tracked source.*declines/i,
  /target path and wording.*ordinary feature verification/i,
  /during authoring.*only the feature draft/i,
  /keep.*settled decision.*on resume/i,
];

test("the installed spec operation states each terminology rule", () => {
  const skill = readFileSync(skillPath, "utf8");
  const section = skill.match(/^### Shared domain terminology\n([\s\S]*?)(?=^#{1,3} |$(?![\s\S]))/m)?.[1] ?? "";
  for (const rule of rules) {
    expect(section).toMatch(rule);
    expect(section.replace(rule, "")).not.toMatch(rule);
  }
});

test("recorded owner answers settle the fixture without adding a second question", () => {
  const accepted = scenarioDraft(scenarios["agree-edit"]);
  const declined = scenarioDraft(scenarios["decline-edit"]);
  expect(accepted).toContain("Implementation will update glossary.md");
  expect(declined).toContain("declined a change to glossary.md");
  expect(declined).toContain("[glossary.md](../glossary.md)");
  expect(declined).toContain("## Open Questions\n\nNone.");
  expect(scenarioDraft(scenarios["term-conflict"])).toContain(scenarios["term-conflict"].question!);
  expect(scenarioDraft(scenarios["supersede-decision"])).not.toContain(scenarios["supersede-decision"].priorDecision!);
});

test("the native proof runner has a CLI entry point", () => {
  expect(existsSync(runnerPath)).toBe(true);
});
