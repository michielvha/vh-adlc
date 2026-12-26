// Checks the proportionality gate of michielvha/vh-adlc#148: the harm statement in investigate and
// spec authoring, the reviewer's proportionality findings, the convergence trigger and the
// prerequisite check. Prose wraps at any word, so phrases are matched with whitespace collapsed.

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const plugin = resolve(import.meta.dir, "../../plugins/vh-adlc");
const read = (path: string) => readFileSync(join(plugin, path), "utf8").replace(/\s+/g, " ");

describe("proportionality gate", () => {
  const loop = read("references/loop.md");
  const investigate = read("skills/vh-adlc-investigate/SKILL.md");
  const spec = read("skills/vh-adlc-spec/SKILL.md");
  const reviewer = read("agents/vh-adlc-reviewer.agent.md");

  test("loop.md defines the harm statement once, with the simplest alternative", () => {
    expect(loop).toContain("## Weigh the harm before building machinery");
    expect(loop).toContain("who is affected, how often, how bad it is, and whether it heals on its own");
    expect(loop).toContain("a process rule, a manual step, documentation, or waiting for a later milestone");
    expect(loop).toContain("Say what that alternative would leave unsolved.");
    expect(loop).toContain("Recommend machinery only when it clearly beats that alternative");
  });

  test("loop.md checks a prerequisite before it gates work or fan-out", () => {
    expect(loop).toContain("a prerequisite that loses to its alternative gates nothing");
  });

  test("investigate writes the harm statement before recommending or filing a fix", () => {
    expect(investigate).toContain("Before you recommend or file a fix, write the harm statement and the simplest alternative");
    expect(investigate).toContain("(Weigh the harm before building machinery)");
  });

  test("spec authoring starts Background with the harm statement and the rejected alternative", () => {
    expect(spec).toContain("Start Background with the harm statement");
    expect(spec).toContain("the simplest alternative without machinery, and why the design beats it");
  });

  test("the reviewer flags a missing harm statement and disproportionate machinery", () => {
    expect(reviewer).toContain("A missing harm statement or rejected alternative is a factual finding.");
    expect(reviewer).toContain("Machinery out of proportion to the stated harm is a judgement finding");
    expect(reviewer).toContain("The harm statement findings above keep the severity given there.");
  });

  test("spec review states the convergence trigger with an example and the four choices", () => {
    expect(spec).toContain("this pass and the spec review before it both have blocking findings, and this pass has at least as many");
    expect(spec).toContain("R-5 with 12 blocking after R-4 with 11 fires it; R-5 with 9 does not");
    expect(spec).toContain("When it fires, revise nothing.");
    expect(spec).toContain("keep going, narrow the scope, replace the feature with the alternative, or park it");
    expect(spec).toContain("Act on the answer before any further revision");
  });
});

// Native harness features come before vh-adlc-style fallback machinery (michielvha/vh-adlc#369). The rule
// lives in loop.md; each guard matches the whole sentence in the one section its reader follows.
describe("native harness feature check", () => {
  const raw = (path: string) => readFileSync(join(plugin, path), "utf8");
  const between = (text: string, start: string, end: string) => {
    const from = text.indexOf(start);
    if (from < 0) throw new Error(`missing: ${start}`);
    const to = text.indexOf(end, from + start.length);
    return text.slice(from, to < 0 ? undefined : to).replace(/\s+/g, " ");
  };

  test("loop.md puts the native feature first and bounds any fallback", () => {
    const harm = between(raw("references/loop.md"), "## Weigh the harm before building machinery\n", "\n## ");
    expect(harm).toContain("When the machinery would give an agent harness a capability, such as scheduling or messaging between sessions, first check whether each harness the repository supports already provides it. Use the native feature where one exists. Build a fallback only for the supported harnesses that lack it: name them, cite what you checked, and say how the fallback is retired once they provide the feature.");
  });

  test("spec authoring records the check and the fallback's end", () => {
    const author = between(raw("skills/vh-adlc-spec/SKILL.md"), "## Author mode\n", "\n## ");
    expect(author).toContain("When the design would give an agent harness a capability, record the native feature check that section describes and, for a fallback, the supported harnesses that lack the feature and how the fallback is retired.");
  });

  test("investigate runs the check before it recommends a fix", () => {
    const step = between(raw("skills/vh-adlc-investigate/SKILL.md"), "\n5. ", "\n6. ");
    expect(step).toContain("When the fix would give an agent harness a capability, include the native feature check that section describes.");
  });

  test("the reviewer flags an unjustified duplicate in both spec review modes", () => {
    const common = between(raw("agents/vh-adlc-reviewer.agent.md"), "## A spec review\n", "\n### ");
    expect(common).toContain("In both spec review modes, when the document adds machinery that would give an agent harness a capability, check whether the harnesses the repository supports already provide it. Raise a `should-fix` finding when the machinery duplicates a native feature and the document does not say which supported harnesses lack it and how the fallback is retired, or when the document records no such check.");
  });

  test("the public review page explains the check beside harm before machinery", () => {
    const page = readFileSync(resolve(plugin, "../../docs/concepts/reviews-and-acceptance.md"), "utf8");
    const harm = between(page, "### Harm before machinery\n", "\n## ");
    expect(harm).toContain("use a native feature of the harnesses your repository supports where one exists");
    expect(harm).toContain("names the supported harnesses that lack the feature and says how the fallback is retired");
    expect(harm).toContain("the reviewer flags a duplicate of a native feature that does not");
  });
});
