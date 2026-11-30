import { expect, test } from "bun:test";
import { readMarkdownLedger } from "../../../plugins/vh-adlc/scripts/workstream/markdown-ledger";

const url = "https://github.com/example/project/issues/1";
const issue = {
  title: "Current Mac work",
  updatedAt: "2026-11-30T10:19:17Z",
  body: [
    "## Open decisions",
    '- **#17 add a test?** Recommendation: yes. Reply: "17 test yes".',
    "- **Workstream budget.** Discuss in the owner chat.",
    "",
    "## Sub-sessions",
    "| Feature | Worktree (Mac) | Branch | Local session | State | Next step |",
    "| --- | --- | --- | --- | --- | --- |",
    "| [#17](https://github.com/example/project/issues/17) Queue | local | main | Codex exec | waits on fixture | Review A \\| B |",
    "| [#18](https://github.com/example/project/issues/18) Setup | helper session | done, archived | Retained as history |",
    "",
    "## Owner decisions",
    "- 2026-11-30: Review the queue once the fixture is ready.",
    "## Reports",
    "- 2026-11-29: the owner merged PR #19.",
    "- 2026-11-30: PR #21 should be merged later.",
  ].join("\n"),
};

test("the Mac ledger's full and compact rows keep their states, exact replies and recorded deliveries", () => {
  const result = readMarkdownLedger(issue, "mac-workstream", url);
  expect(result.publishedAt).toBe("2026-11-30T10:19:17.000Z");
  expect(result.sessions).toMatchObject([
    { name: "#17 Queue", state: "blocked", next: "Review A | B", checkedAt: null },
    { name: "#18 Setup", state: "done", next: "Retained as history" },
  ]);
  expect(result.asks).toMatchObject([
    { sessionId: result.sessions[0].id, options: [{ reply: "17 test yes" }] },
    { sessionId: null, options: [] },
  ]);
  expect(result.outcomes).toMatchObject([
    { kind: "decision", detail: "Review the queue once the fixture is ready." },
    { kind: "built", title: "PR #19 merged", source: "https://github.com/example/project/pull/19" },
  ]);
});

test("an issue with unrelated or damaged Markdown cannot become a live dashboard", () => {
  expect(() => readMarkdownLedger({ ...issue, body: "## Sub-sessions\nA paragraph." }, "mac-workstream", url))
    .toThrow("does not use the Mac workstream ledger format");
  expect(() => readMarkdownLedger({ ...issue, body: issue.body.replace("helper session |", "") }, "mac-workstream", url))
    .toThrow("row has the wrong columns");
});

test("the cookie decision shows the recommendation and every named alternative", () => {
  const body = issue.body.replace(
    "- **Workstream budget.** Discuss in the owner chat.",
    '- **Cookie wait (#18).** Current proof is noisy. Narrow: document the longer wait. Others: keep going (one more review, then stop if blocked), replace, park. Recommendation: narrow. Reply: "cookie: narrow".',
  );
  const parsed = readMarkdownLedger({ ...issue, body }, "mac-workstream", url);
  const ask = parsed.asks?.[1];
  expect(ask?.reason).toBe("Current proof is noisy.");
  expect(ask?.options).toEqual([
    { label: "Narrow", detail: "document the longer wait.", recommended: true, reply: "cookie: narrow" },
    { label: "Keep going", detail: "One more review, then stop if blocked." },
    { label: "Replace", detail: "" },
    { label: "Park", detail: "" },
  ]);
});

test("lettered choices remain separate and the exact reply keeps its bytes", () => {
  const body = issue.body.replace(
    'Recommendation: yes. Reply: "17 test yes".',
    'A: Keep a test. B: Remove it. Recommendation: A. Reply: `17  test A`.',
  );
  const ask = readMarkdownLedger({ ...issue, body }, "mac-workstream", url).asks?.[0];
  expect(ask?.options).toEqual([
    { label: "A", detail: "Keep a test.", recommended: true, reply: "17  test A" },
    { label: "B", detail: "Remove it." },
  ]);
});
