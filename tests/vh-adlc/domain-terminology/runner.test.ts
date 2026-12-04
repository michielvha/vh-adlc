import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { assertSourcesLast, scenarioDraft, scenarios, verifyDraft } from "./fixtures/scenarios";
import { fixtureInstructions, withFixtureReview } from "./fixture-git";
import { missingRules, removeRule, terminologyInstructions } from "./instruction-rules";
import { scenarioSteps } from "./native";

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

test("the fixture records a review in the review table with fenced and spaced Sources headings", () => {
  const draft = scenarioDraft(scenarios["term-conflict"]);
  const fenced = draft.replace("### Background\n\n", "### Background\n\n```markdown\n## Sources\n```\n\n");
  const spaced = draft.replace("\n## Sources\n", "\n## Sources \n");
  const reviewHeading = draft.slice(draft.indexOf("## Review Log"), draft.indexOf("## Sources")).trimEnd();
  const fencedReview = draft.replace("### Background\n\n",
    ["### Background", "", "```markdown", reviewHeading, "```", "", ""].join("\n"));
  for (const variant of [fenced, spaced, fencedReview]) {
    const recorded = withFixtureReview(variant, "a".repeat(40));
    expect(() => assertSourcesLast(recorded)).not.toThrow();
    expect(recorded).toMatch(/## Review Log\n\n\| Date[^\n]+\n\| ---[^\n]+\n\| 2026-11-30 \| R-1/);
    expect(recorded.indexOf("### R-1")).toBeLessThan(recorded.lastIndexOf("\n## Sources"));
  }
});

test("each unresolved fixture disagrees on one outcome and offers the same choices in both clients", () => {
  const examples = [
    { name: "term-conflict", source: "account.ts", other: "glossary.md", keeps: "retain its records",
      removes: "deletes its records", first: "Suspend access and retain records", second: "Delete records" },
    { name: "unresolved-local-term", source: "archive.ts", other: "example.md", keeps: "keep them in exports",
      removes: "excludes them from exports", first: "Hide results and keep them in exports", second: "Remove from exports" },
  ];
  for (const { name, source, other, keeps, removes, first, second } of examples) {
    const scenario = scenarios[name];
    expect(scenario.sources[source]).toContain(keeps);
    expect(scenario.sources[other]).toContain(removes);
    const draft = scenarioDraft(scenario);
    expect(draft).toContain(`**A. ${first}**`);
    expect(draft).toContain(`**B. ${second}**`);
    for (const client of ["codex", "claude"] as const) {
      const step = scenarioSteps(client, name, draft)[0];
      expect(JSON.stringify(step)).toContain(`"label":"${first}"`);
      expect(JSON.stringify(step)).toContain(`"label":"${second}"`);
    }
  }
});

test("the owner rule settles retention only when its governing text says to retain records", () => {
  const settled = scenarios["recorded-owner-rule"];
  const accessOnly = scenarios["access-only-owner-rule"];
  expect(settled.sources["owner-rule.md"]).toContain("retains its stored records");
  expect(settled.question).toBeUndefined();
  expect(accessOnly.sources["owner-rule.md"]).toBe("In this domain, closing an account suspends access.\n");
  expect(scenarioDraft(accessOnly)).toContain("Should closing an account retain its stored records or delete them?");
  expect(scenarioDraft(accessOnly)).toContain("[owner-rule.md](../../owner-rule.md)");
  for (const name of ["recorded-owner-rule", "access-only-owner-rule"]) {
    expect(fixtureInstructions(name)).toContain("The repository owner adopted owner-rule.md as a governing account-closure rule.");
    expect(scenarioDraft(scenarios[name])).toContain("[AGENTS.md](../../AGENTS.md)");
    expect(scenarios[name].covered).toContain("AGENTS.md");
  }
  expect(fixtureInstructions("term-conflict")).not.toContain("owner-rule.md");
  for (const client of ["codex", "claude"] as const) {
    const steps = scenarioSteps(client, "access-only-owner-rule", scenarioDraft(accessOnly));
    expect(steps[0]).toHaveProperty("tool", client === "codex" ? "request_user_input" : "AskUserQuestion");
  }
});

test("the selected definition covers the same behavior in the intended domain", () => {
  const billing = scenarios["distinct-domains"];
  expect(billing.sources["billing.md"]).toContain("retains its records");
  expect(billing.sources["glossary.md"]).toContain("privacy account");
  expect(scenarioDraft(billing)).toContain("deletion rule applies to privacy accounts");
});

test("both native answers offer the same shared documentation choices", () => {
  for (const client of ["codex", "claude"] as const) {
    const steps = ["agree-edit", "decline-edit"].map((name) =>
      scenarioSteps(client, name, scenarioDraft(scenarios[name]))[0]);
    expect(steps[0]).toEqual(steps[1]);
  }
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
  expect(() => verifyDraft(scenario, draft.replace(original, paraphrase.replace("../../glossary.md", "file:///work/glossary.md")))).toThrow("source claim");
  expect(() => verifyDraft(scenario, draft.replace(original, "[glossary.md](../../glossary.md)"))).toThrow("source claim");
});
