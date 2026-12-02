import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { claudeQuotedMention, codexQuotedMention, investigation, nonGit, unknownGit } from "./fixtures/replies";

const skill = new URL("../../../plugins/vh-adlc/skills/vh-adlc-handoff/", import.meta.url);

test("handoff is an explicit, chat-only operation", () => {
  const instructions = readFileSync(new URL("SKILL.md", skill), "utf8");
  const codex = readFileSync(new URL("agents/openai.yaml", skill), "utf8");
  expect(instructions).toMatch(/^name: vh-adlc-handoff$/m);
  expect(instructions).toMatch(/^disable-model-invocation: true$/m);
  expect(codex).toMatch(/^  allow_implicit_invocation: false$/m);
  expect(instructions).toContain("current user turn");
  expect(instructions).toContain("Use no tools");
  expect(instructions).toContain("The user chooses whether and where to save the note.");
  expect(instructions).not.toMatch(/!`|^`{3,}!/m);
  expect(codexQuotedMention).toContain("`$vh-adlc:vh-adlc-handoff`");
  expect(claudeQuotedMention).toContain("`/vh-adlc:vh-adlc-handoff`");
});

test("the handoff instructions cover the facts the synthetic fixtures need", () => {
  const instructions = readFileSync(new URL("SKILL.md", skill), "utf8");
  for (const phrase of ["objective", "decisions", "open questions", "working directory",
    "checkout", "branch", "commit", "staged, unstaged or untracked", "artifacts",
    "facts established in user-visible turns", "observed", "pending", "missing or stale",
    "credential-bearing", "sensitive output",
    "raw transcripts", "Markdown source block", "anything inside the note"]) {
    expect(instructions).toContain(phrase);
  }
  expect(investigation.facts.some((fact) => fact.includes("unknown"))).toBe(true);
  expect(unknownGit.facts.some((fact) => fact.includes("not checked"))).toBe(true);
  expect(nonGit.facts.some((fact) => fact.includes("outside Git"))).toBe(true);
});
