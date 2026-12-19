import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "../..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8").replace(/\s+/g, " ");

const skill = read("plugins/vh-adlc/skills/vh-adlc-orchestrate/SKILL.md");
const reference = read("plugins/vh-adlc/references/orchestrate.md");
const guide = read("docs/concepts/orchestration.md");

const rules = [
  "On every automatic Goal continuation, read the current Goal status first.",
  "For an active Goal, read the ledger and the live sources for the previous turn's next action before replying.",
  "A turn that only repeats a report, plan, blocker or owner question without new evidence is a no-progress turn.",
  "Poll a verified live handle within the turn using the host's available wait mechanism instead of ending the turn with an unchanged report.",
  "When the same genuine blocker has persisted for the host's required blocked-audit threshold, set the Goal to blocked before ending the turn and verify the returned status.",
  "Never count a repeated tool error, an unchanged ledger write or a new timestamp as progress.",
  "When the owner pauses the Goal, stop Goal work immediately.",
  "Keep unchanged status tables and questions out of automatic continuation replies.",
  "A live wait is not a blocked Goal.",
  "Never claim completion for incomplete work.",
];

test("the orchestrator skill loads the continuation rules before replying", () => {
  expect(skill).toContain("For automatic Goal continuation, apply `references/orchestrate.md` (Goal continuation) before any reply or new action.");
});

test("an owner-directed recovery task remains runnable while the workstream Goal is paused", () => {
  expect(skill).toContain("For a new owner message, apply `references/orchestrate.md` (Owner-directed work) before any reply or new action.");
  const section = reference.split("## Owner-directed work ")[1]?.split(" ## ")[0] ?? "";
  expect(section).toContain("A paused Goal stops automatic Goal work. It does not stop a separately authorized task in a new owner message.");
  expect(section).toContain("When the owner authorizes a concrete pending action, attempt that action using the available tools in the same turn.");
  expect(section).toContain("Keep the workstream Goal paused until the owner resumes it through the host.");
  expect(section).toContain("A repeated final reply without a tool attempt or a newly observed blocker does not satisfy an execution request.");
  expect(guide).toContain("A paused Goal still permits explicitly authorized recovery tasks in a new owner turn.");
});

test("an unresolved delivery does not stall independent owner-approved work", () => {
  const section = reference.split("## Owner-directed work ")[1]?.split(" ## ")[0] ?? "";
  expect(section).toContain("Resolve each requested action's authority, prerequisites and dependency on the other actions separately.");
  expect(section).toContain("Apply the following steps when the owner requests execution.");
  expect(section).toContain("Begin with a concrete read-only tool check of the next permitted action's current state.");
  expect(section).toContain("Record the observed blocker against that action and continue any independently authorized runnable work in the same turn.");
  expect(section).toContain("Keep the owner's selected model and reasoning effort for recovery.");
  expect(section).toContain("A completed turn with no tool attempt or new evidence establishes no new execution blocker.");
  expect(section).toContain("Preserve existing permission decisions.");
});

test("the continuation reference prevents unchanged final-reply loops", () => {
  const section = reference.split("## Goal continuation ")[1]?.split(" ## ")[0] ?? "";
  for (const rule of rules) expect(section).toContain(rule);
  expect(reference).toContain("For automatic Goal continuations, Goal continuation governs when that table reaches chat.");
});

test("an unavailable status operation has a distinct fallback and cannot block runnable work", () => {
  expect(reference).toContain("If that operation is unavailable or refuses the change, retain the actual error and request an owner stop once.");
  expect(reference).toContain("A status-operation failure does not establish a genuine work blocker while independent work remains.");
  expect(reference).toContain("Once the threshold is met, finish after verifying the blocked status or applying the unavailable-operation fallback in step 4.");
});

test("unchanged permission prompts remain visible without repeated chat messages", () => {
  expect(reference).toContain("For automatic Goal continuation, send a newly observed or changed permission prompt to the owner immediately. Keep unchanged prompts visible in the ledger without repeating the chat report.");
});

test("the public guide describes the stop condition and repeated report handling", () => {
  expect(guide).toContain("A persistent Goal records a blocked status when the host's blocked-audit threshold is met and no meaningful work can advance.");
  expect(guide).toContain("Unchanged automatic status reports stay out of chat.");
});
