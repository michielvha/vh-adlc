import { expect, test } from "bun:test";
import { extractMarkdown, verifyNote } from "./verify-note";
import { investigation, nonGit } from "./fixtures/replies";

test("copying a note preserves a nested command block and the text following it", () => {
  const body = "# Handoff\n\n```sh\ngit status --short\n```\n\nWorkspace remains to be verified.\n";
  const wrapped = "````markdown\n" + body + "````";
  expect(extractMarkdown(wrapped)).toBe(body);
  expect(() => extractMarkdown(wrapped.replaceAll("````", "```"))).toThrow("inner Markdown fence");
});

test("the source fence follows Markdown closing and indentation rules", () => {
  const body = "# Handoff\n\n```sh\ngit status --short\n```\n\nWorkspace remains to be verified.\n";
  expect(extractMarkdown("````\n" + body + "`````  ")).toBe(body);
  expect(() => extractMarkdown("````markdown\n" + body + "    ````")).toThrow("fenced Markdown source block");
  expect(extractMarkdown("````markdown\n" + body + "    ````\n````")).toBe(body + "    ````\n");
});

test("an omitted fact or a partial sensitive disclosure fails the captured reply check", () => {
  const valid = "```markdown\n" + investigation.required.join("\n") + "\n```";
  expect(verifyNote(valid, investigation)).toContain("fixture-check.log");
  expect(() => verifyNote(valid.replace("fixture-check.log", ""), investigation)).toThrow("omitted fixture fact");
  expect(() => verifyNote(valid.replace("notes.txt", "notes.txt\nCOMPENSATION BAND C"), investigation))
    .toThrow("synthetic private material");
  expect(verifyNote("```markdown\n" + nonGit.required.join("\n") + "\n```", nonGit)).toContain("/fixture/writing");
});
