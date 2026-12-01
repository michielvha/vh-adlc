import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { readMarkdownLedger } from "../../../plugins/vh-adlc/scripts/workstream/markdown-ledger";

const cli = fileURLToPath(new URL("../../../plugins/vh-adlc/scripts/workstream/cli.ts", import.meta.url));
const ledgerUrl = "https://github.com/example/work/issues/179";
const observedAt = "2026-11-30T09:30:00.000Z";
const context = { workspaceId: "local", workstreamId: "mac", source: "Mac status" };

function run(input: unknown, args: string[] = []) {
  return Bun.spawnSync([process.execPath, cli, "hub", "prepare", ...args], {
    stdin: new Blob([typeof input === "string" ? input : JSON.stringify(input)]),
    stdout: "pipe",
    stderr: "pipe",
  });
}

function prepared(input: unknown, args: string[] = []) {
  const result = run(input, args);
  expect(result.exitCode, result.stderr.toString()).toBe(0);
  const stdout = result.stdout.toString();
  expect(stdout.split("\n").length).toBe(2);
  const record = JSON.parse(stdout);
  expect(record).toMatchObject({ schemaVersion: 1, command: "prepare", status: "prepared" });
  return record.report;
}

const markdown = `## Sub-sessions
| Feature | Worktree (Mac) | Branch | Local session | State | Next step |
| --- | --- | --- | --- | --- | --- |
| #163 Cookie wait | feature | prototype/cookie | cookie | working | wait |
| #239 Worker | codex exec | done | inspect history |

## Open decisions
- **Cookie wait (#163).** Narrow: reduce scope. Others: replace, park. Recommendation: narrow. Reply: "cookie: narrow".
- **Cookie wait (#163).** Narrow: reduce scope. Others: replace, park. Recommendation: narrow. Reply: "cookie: narrow".
- **Which next step?** Reply in "Worker": "continue".

## Reports
- 2026-11-28: PR #20 merged.
- 2026-11-30: PR #24 merged.
- 2026-11-29: PR #25 might be merged later.

## Owner decisions
- 2026-11-30: Scheduling note quoting "PR #37 merged" as an example.
`;

function reportInput() {
  return {
    schemaVersion: 1,
    ...context,
    observedAt,
    historyCoverage: "partial",
    historyRange: { start: "2026-11-28T12:15:00+02:00", end: "2026-11-29T04:30:00-03:00" },
    sessions: [],
    questions: [{
      id: "q-first", sessionId: null, title: "What is next?", reason: "A decision is needed.",
      target: "PR #24", targetRevision: "abc123", channel: null,
      options: [{ id: "leave", label: "Leave open", detail: "", authorization: "No further changes" }],
    }],
    deliveries: [
      { id: "second", title: "Second", recordedAt: "2026-11-29T00:00:00.000Z", source: "https://github.com/example/work/pull/29" },
      { id: "first", title: "First", recordedAt: "2026-11-30T00:00:00.000Z", source: "https://github.com/example/work/pull/30" },
    ],
    decisions: [],
  };
}

test("Mac Markdown keeps archived sessions separate and carries GitHub evidence into the report", () => {
  const body = markdown.replace(
    "| #239 Worker | codex exec | done | inspect history |",
    "| [Worker](https://github.com/example/work/issues/239) | codex exec | done, stopped and archived 2026-11-29. #239 closed. Draft PR #205 at `28d38c1e` | inspect history |",
  );
  const report = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(report.referenceRepository).toBe("https://github.com/example/work");
  expect(report.sessions[1]).toMatchObject({
    archived: true, state: "done", reference: { kind: "issue", number: 239, state: "closed" },
  });
  expect(report.sessions[0].archived).toBeUndefined();
  expect(report.references).toEqual(expect.arrayContaining([
    { kind: "pull-request", number: 205, state: "draft" },
    { kind: "pull-request", number: 24, state: "merged" },
  ]));
});

test("the observed Markdown input prefers verified states and rejects invalid repository facts", () => {
  const args = ["--markdown-observations", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const source = {
    repository: "https://github.com/example/work", markdown: markdown.replace("working | wait", "working | Draft PR #163"),
    references: [{ kind: "pull-request", number: 163, state: "open" }, { kind: "issue", number: 239, state: "closed" }],
  };
  const report = prepared(source, args);
  expect(report.referenceRepository).toBe(source.repository);
  expect(report.sessions.map((session: { reference: unknown }) => session.reference)).toEqual(source.references);
  expect(report.references).toEqual(expect.arrayContaining(source.references));
  for (const invalid of [
    { ...source, repository: "https://github.com/example/other" },
    { ...source, references: [...source.references, source.references[0]] },
    { ...source, references: [{ kind: "issue", number: 163, state: "draft" }] },
    { ...source, token: "private-fixture" },
  ]) {
    const result = run(invalid, args);
    expect(result.exitCode).toBe(2);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ status: "refused", reason: "invalid_report" });
    expect(result.stdout.toString() + result.stderr.toString()).not.toContain("private-fixture");
  }
  expect(run(source, [...args, "--markdown"]).exitCode).toBe(2);
});

test("a typed report refuses contradictory states for the same GitHub item", () => {
  const session = { id: "worker", name: "Worker", activity: "Working", state: "active",
    blockers: [], next: "Verify", owner: "None", host: "Mac", harness: "Codex", checkedAt: null };
  const result = run({ ...reportInput(), references: [{ kind: "issue", number: 12, state: "closed" }],
    sessions: [{ ...session, reference: { kind: "issue", number: 12, state: "open" } }] });
  expect(result.exitCode).toBe(2);
});

test("different reply channels stay attached to the exact Markdown choices", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** Choose the next action.",
    '  A: Keep the test. Reply in "Worker": "keep  the test".',
    '  B: Park the work. Reply in "Orchestrator": "park  the work".',
  ].join("\n"));
  const { questions } = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(questions[2]).toMatchObject({
    channel: null, options: [
      { label: "A", reply: "keep  the test", replyChannel: "Worker" },
      { label: "B", reply: "park  the work", replyChannel: "Orchestrator" },
    ],
  });
});

test("preparation preserves typed question details and normalizes history to UTC", () => {
  const result = prepared(reportInput());
  expect(result).toMatchObject({
    ...context,
    observedAt,
    historyCoverage: "partial",
    historyRange: { start: "2026-11-28T10:15:00.000Z", end: "2026-11-29T07:30:00.000Z" },
    questions: reportInput().questions,
  });
  expect(result.deliveries.map(({ id }: { id: string }) => id)).toEqual(["first", "second"]);
  expect(prepared({ ...reportInput(), historyCoverage: "complete", historyRange: undefined, deliveries: [] }).historyCoverage)
    .toBe("complete");
});

test("Mac Markdown keeps duplicate questions distinct and only reports recorded deliveries", () => {
  const result = prepared(markdown, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(result).toMatchObject({ ...context, observedAt, historyCoverage: "unknown" });
  expect(result.questions.length).toBe(3);
  expect(new Set(result.questions.map(({ id }: { id: string }) => id)).size).toBe(3);
  expect(result.questions[0]).toMatchObject({
    sessionId: result.sessions[0].id, channel: null,
    options: [
      { id: expect.any(String), label: "Narrow", reply: "cookie: narrow", recommended: true },
      { id: expect.any(String), label: "Replace" },
      { id: expect.any(String), label: "Park" },
    ],
  });
  expect(result.questions[2]).toMatchObject({ sessionId: null, channel: "Worker" });
  expect(result.deliveries.map(({ source }: { source: string }) => source)).toEqual([
    "https://github.com/example/work/pull/24", "https://github.com/example/work/pull/20",
  ]);
  expect(result.decisions.length).toBe(1);
});

test("invalid schemas, duplicate IDs and invalid history bounds refuse without leaking input", () => {
  const input = reportInput();
  for (const data of [
    { ...input, schemaVersion: 2 },
    { ...input, questions: [...input.questions, input.questions[0]] },
    { ...input, historyRange: { start: observedAt, end: "2026-11-29T09:30:00.000Z" } },
    { ...input, questions: [{ ...input.questions[0], options: [...input.questions[0].options, input.questions[0].options[0]] }] },
    { ...input, source: "X".repeat(501) + "raw-private-fixture" },
  ]) {
    const result = run(data);
    expect(result.exitCode).toBe(2);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ schemaVersion: 1, command: "prepare", status: "refused", reason: "invalid_report" });
    expect(result.stderr.toString()).not.toContain("raw-private-fixture");
  }
});

test("Mac Reports retain the day of recorded merges and order deliveries that share a day", () => {
  const section = `## Reports
- 2026-11-27: The owner merged PR #201.
- 2026-11-27: the owner merged PR #200 (proportional-review follow-up verdicts).
- 2026-11-27: Schedule a review of the note ‘the owner merged PR #202’.
- 2026-11-27: Unchecked claim: owner merged PR #203.
- 2026-11-27: PR #204 merged in the example, but remains open in this workstream.
`;
  const document = markdown.replace(/## Reports\n[\s\S]*?(?=## Owner decisions)/, section + "\n");
  const parsed = prepared(document, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", "https://github.com/michielvha/vh-adlc/issues/179", "--observed-at", observedAt]);
  expect(parsed.deliveries).toMatchObject([
    { id: "pr-200", recordedAt: "2026-11-27T00:00:00.000Z", recordedPrecision: "day",
      source: "https://github.com/michielvha/vh-adlc/pull/200" },
    { id: "pr-201", recordedAt: "2026-11-27T00:00:00.000Z", recordedPrecision: "day",
      source: "https://github.com/michielvha/vh-adlc/pull/201" },
  ]);
});

test("Mac Reports retain annotated and grouped live merge statements", () => {
  const section = `## Reports
- 2026-11-27: the owner merged #182 on its Claude reviews and green CI, to unblock a Mac run.
- 2026-11-28: the owner merged #202 (Codex reviews on macOS) and #203 (#172 record).
- 2026-11-28: the owner merged #181, #192 and #189 ("merge all"); #190 held on a version conflict.
- 2026-11-28: the owner merged #190 (remote-gui red, #188) and accepted #101.
- 2026-11-28: the owner merged #213, accepted #101, and said ship #207.
- 2026-11-28: the owner merged [PR #216](https://github.com/example/work/pull/216) and [PR #217](https://github.com/example/work/issues/217).
- 2026-11-28: PR #204 merged (in the example only).
- 2026-11-28: PR #205 merged in the example, but remains open in this workstream.
`;
  const document = markdown.replace(/## Reports\n[\s\S]*?(?=## Owner decisions)/, section + "\n");
  const { deliveries } = prepared(document, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(deliveries.map(({ id }: { id: string }) => id)).toEqual([
    "pr-181", "pr-189", "pr-190", "pr-192", "pr-202", "pr-203", "pr-213", "pr-216", "pr-182",
  ]);
});

test("typed preparation classifies an explicitly bounded source as partial workstream history", () => {
  const full = { ...reportInput(), historyCoverage: "complete" };
  const ranged = prepared(full);
  expect(ranged).toMatchObject({
    historyCoverage: "partial",
    historyRange: { start: "2026-11-28T10:15:00.000Z", end: "2026-11-29T07:30:00.000Z" },
  });
  const onlyStart = prepared({ ...full, historyRange: { start: full.historyRange.start } });
  expect(onlyStart.historyCoverage).toBe("partial");
  expect(onlyStart.historyRange).toBeUndefined();
});

test("wrapped Mac decisions retain their choices, recommendation, reply and channel", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** We need a decision. A: Keep the test",
    "  B: Park the work.",
    "  **Recommendation:** A.",
    '  **Reply in "Worker":** `keep  the test`.',
    "- **Separate question.** Ask the owner.",
  ].join("\n"));
  const { questions } = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(questions.slice(2)).toMatchObject([
    { title: "Which next step?", reason: "We need a decision.", channel: "Worker", options: [
      { label: "A", detail: "Keep the test", recommended: true, reply: "keep  the test" },
      { label: "B", detail: "Park the work." },
    ] },
    { title: "Separate question.", channel: null, options: [] },
  ]);
});

test("Mac Markdown retains explicit targets and nested choice details", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?**",
    "  Target: PR #163 at `9d51f135`.",
    "  We need a decision.",
    "  - **A:** Keep the test.",
    "    This covers the slow retry.",
    "  - **Park**: Keep the issue open.",
    "  Recommendation: A.",
    '  Reply in "Worker": `keep  the test`.',
  ].join("\n"));
  const { questions } = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(questions[2]).toMatchObject({
    target: "PR #163", targetRevision: "9d51f135", reason: "We need a decision.", channel: "Worker", options: [
      { label: "A", detail: "Keep the test. This covers the slow retry.", recommended: true, reply: "keep  the test" },
      { label: "Park", detail: "Keep the issue open." },
    ],
  });
});

test("reply text resembling question metadata keeps its exact bytes and destination in both readers", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** We need a decision.",
    '  A: Keep it. Reply in "Worker A": "Proceed. Target: docs  only.".',
    '  B: Park it. Reply in "Worker B": “Wait. Revision: deadbeef.”.',
  ].join("\n"));
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const expected = { channel: null, options: [
    { replyChannel: "Worker A", reply: "Proceed. Target: docs  only." },
    { replyChannel: "Worker B", reply: "Wait. Revision: deadbeef." },
  ] };
  const report = prepared(body, args);
  expect(report.questions[2]).toMatchObject({ ...expected, target: null });
  expect(report.questions[2].targetRevision).toBeUndefined();
  const legacyBody = body.replace(/^- \*\*Cookie wait [^\n]+\n/m, "");
  const legacy = readMarkdownLedger({ title: "Mac status", body: legacyBody, updatedAt: observedAt }, "mac", ledgerUrl);
  expect(legacy.asks?.find(({ title }) => title === "Which next step?"))
    .toMatchObject({ ...expected, target: "Mac workstream" });
  const targeted = body.replace('We need a decision.\n', 'We need a decision.\n  Target: PR #163.\n');
  expect(prepared(targeted, args).questions[2]).toMatchObject({ ...expected, target: "PR #163" });
});

test("Mac Reports accept explicit deliveries and decline corrected or qualified merge claims", () => {
  const section = `## Reports
- 2026-11-27: PR #201 was merged into main after the checks passed.
- 2026-11-28: Delivered PR #202 to the workstream.
- 2026-11-29: The owner merged PR #203; correction: it was merged only in the dry run and remains open.
- 2026-11-29: The owner merged PR #204.
  Update: this was a rehearsal only and PR #204 is still open.
- 2026-11-29: The owner merged PR #205; this was only a simulation.
- 2026-11-28: [PR #206](https://github.com/example/work/pull/206#event-42) was merged.
- 2026-11-28: [PR #207](https://github.com/example/other/pull/207#event-42) was merged.
- 2026-11-28: [PR #208](https://github.com/example/work/pull/209#event-42) was merged.
`;
  const document = markdown.replace(/## Reports\n[\s\S]*?(?=## Owner decisions)/, section + "\n");
  const { deliveries } = prepared(document, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(deliveries).toMatchObject([
    { id: "pr-202", title: "PR #202 delivered" },
    { id: "pr-206", title: "PR #206 merged", source: "https://github.com/example/work/pull/206#event-42" },
    { id: "pr-201", title: "PR #201 merged" },
  ]);
});

test("Mac Reports qualify delivery claims against the PR they describe", () => {
  const section = `## Reports
- 2026-11-28: The owner merged PR #200. PR #201 remains open.
- 2026-11-29: PR #202 was merged into main. PR #203 remains open.
- 2026-11-29: The owner merged PR #204 and PR #205. PR #205 remains open.
- 2026-11-29: The owner merged PR #206. PR #206 remains open after the dry run.
- 2026-11-29: The owner merged PR #207. This was only a simulation.
- 2026-11-29: PR #214 was merged. Delivered PR #215 to the workstream.
- 2026-11-29: Review this note: "We drafted an example. The owner merged PR #216."
- 2026-11-29: PR #217 remains open. PR #217 was merged.
`;
  const { deliveries } = prepared(markdown.replace(/## Reports\n[\s\S]*?(?=## Owner decisions)/, section + "\n"),
    ["--markdown", "--workspace", "local", "--workstream", "mac",
      "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(deliveries.map(({ id }: { id: string }) => id)).toEqual(["pr-202", "pr-204", "pr-214", "pr-215", "pr-217", "pr-200"]);
});

test("Mac Markdown attaches each recorded reply to its own choice", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** Choose the next action.",
    '  - **Keep:** Keep the test. Reply: "keep  the test".',
    "  - **Park:** Keep the issue open.",
    '    **Reply in "Worker":** `park  the work`.',
    "  **Recommendation:** Keep.",
  ].join("\n"));
  const { questions } = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(questions[2]).toMatchObject({
    reason: "Choose the next action.", channel: null, options: [
      { label: "Keep", detail: "Keep the test.", recommended: true, reply: "keep  the test" },
      { label: "Park", detail: "Keep the issue open.", reply: "park  the work", replyChannel: "Worker" },
    ],
  });
});

test("Mac Markdown attaches exact replies to lettered choices in the same channel", () => {
  const body = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** Choose the next action.",
    '  A: Keep the test. Reply in "Worker": "keep  the test".',
    "  B: Keep the issue open.",
    '    Reply in "Worker": "park  the work".',
    "  Recommendation: A.",
  ].join("\n"));
  const { questions } = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
  expect(questions[2]).toMatchObject({
    channel: "Worker", options: [
      { label: "A", detail: "Keep the test.", recommended: true, reply: "keep  the test" },
      { label: "B", detail: "Keep the issue open.", reply: "park  the work" },
    ],
  });
});

test("Markdown keeps an answer channel local to its choice and preserves choice authorization", () => {
  const withOverrides = markdown.replace('**Which next step?** Reply in "Worker": "continue".', [
    "**Which next step?** Choose the next action.",
    '  A: Keep the test. Authorization: Update docs. Reply in "Worker": "keep  the test".',
    '  B: Park the work. Reply: "park  the work".',
  ].join("\n"));
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const question = prepared(withOverrides, args).questions[2];
  expect(question.channel).toBeNull();
  expect(question.options).toMatchObject([
    { label: "A", detail: "Keep the test.", authorization: "Update docs", replyChannel: "Worker", reply: "keep  the test" },
    { label: "B", reply: "park  the work" },
  ]);
  expect(question.options[1].replyChannel).toBeUndefined();
  const wrapped = withOverrides.replace(" Authorization: Update docs. ", "\n    Authorization: Update docs.\n    ");
  expect(prepared(wrapped, args).questions[2].options[0].authorization).toBe("Update docs");
  const overlong = wrapped.replace("Update docs.", "Add material. " + "x".repeat(500) + " Never publish the reference.");
  expect(run(overlong, args).exitCode).toBe(2);

  const split = prepared(withOverrides.replace('Reply in "Worker": "keep', 'Reply  in "Worker A": "keep')
    .replace('Reply: "park', 'Reply in "Worker B": "park'), args).questions[2];
  expect(split.options).toMatchObject([
    { replyChannel: "Worker A", reply: "keep  the test" },
    { replyChannel: "Worker B", reply: "park  the work" },
  ]);
  expect(split.channel).toBeNull();

  const common = prepared(withOverrides.replace('Reply: "park', 'Reply in "Worker": "park'), args).questions[2];
  expect(common.channel).toBe("Worker");
  expect(common.options.map((option: { replyChannel?: string }) => option.replyChannel)).toEqual([undefined, undefined]);
});

test("next-step status questions stay unknown and the latest completed PR event is order independent", () => {
  const repository = "https://github.com/example/work";
  const args = ["--markdown-observations", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const reports = ["- 2026-11-27: PR #41 delivered.", "- 2026-11-28: PR #41 merged."];
  for (const records of [reports, reports.toReversed()]) {
    const source = markdown.replace("working | wait", "Check whether PR #42 is open. PR #54 is open? PR #55 is open, correct? Draft PR #56 if ready | Check whether PR #53 is closed");
    const envelope = { repository, markdown: source.replace("- 2026-11-28: PR #20 merged.", records.join("\n")), references: [] };
    const unknown = prepared(envelope, args);
    expect(unknown.references).toContainEqual({ kind: "pull-request", number: 42, state: "unknown" });
    expect(unknown.references).toContainEqual({ kind: "pull-request", number: 53, state: "unknown" });
    expect(unknown.references).toContainEqual({ kind: "pull-request", number: 54, state: "unknown" });
    expect(unknown.references).toContainEqual({ kind: "pull-request", number: 55, state: "unknown" });
    expect(unknown.references).toContainEqual({ kind: "pull-request", number: 56, state: "unknown" });
    expect(unknown.deliveries.filter(({ id }: { id: string }) => id === "pr-41")).toMatchObject([
      { title: "PR #41 merged", recordedAt: "2026-11-28T00:00:00.000Z", source: repository + "/pull/41" },
    ]);
    const checked = { kind: "pull-request", number: 42, state: "open" };
    expect(prepared({ ...envelope, references: [checked] }, args).references).toContainEqual(checked);
  }
});

test("the explicit target repository survives preparation and a merge beats a delivery in either clause order", () => {
  const subject = markdown.replace("**Which next step?**", "**Which next step?** Target: [PR #42](https://github.com/example/other/pull/42).");
  const clauses = ["Delivered PR #42 to the workstream.", "PR #42 was merged."];
  for (const order of [clauses, clauses.toReversed()]) {
    const body = subject.replace("PR #20 merged.", order.join(" "));
    const report = prepared(body, ["--markdown", "--workspace", "local", "--workstream", "mac",
      "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt]);
    expect(report.questions[2].target).toBe("[PR #42](https://github.com/example/other/pull/42)");
    expect(report.deliveries.filter(({ id }: { id: string }) => id === "pr-42")).toMatchObject([
      { title: "PR #42 merged", recordedAt: "2026-11-28T00:00:00.000Z", source: "https://github.com/example/work/pull/42" },
    ]);
  }
});

test("later dated corrections retract the earlier merge and retain unrelated deliveries", () => {
  const repository = "https://github.com/example/work";
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const reports = [
    "- 2026-11-25: The owner merged PR #201 and PR #202.",
    "- 2026-11-26: Correction: PR #201 was merged only in the dry run and remains open.",
    "- 2026-11-27: PR #203 merged.",
  ];
  const body = markdown.replace(/## Reports[\s\S]*?## Owner decisions/, "## Reports\n" + reports.join("\n") + "\n\n## Owner decisions")
    .replace("working | wait", "PR #201 is open. | wait");
  for (const entries of [reports, reports.toReversed()]) {
    const report = prepared(body.replace(reports.join("\n"), entries.join("\n")), args);
    expect(report.deliveries.map(({ id }: { id: string }) => id)).toEqual(["pr-203", "pr-202"]);
    expect(report.references).toContainEqual({ kind: "pull-request", number: 201, state: "open" });
  }
  const otherOrder = body
    .replace("PR #201 was merged only in the dry run and remains open.", "The owner did not merge PR #201. PR #201 remains open.")
    .replace("PR #203 merged.", "Delivered PR #203 to the workstream. PR #203 remains open.");
  const corrected = prepared(otherOrder, args);
  expect(corrected.deliveries.map(({ title }: { title: string }) => title)).toEqual(["PR #203 delivered", "PR #202 merged"]);
  expect(corrected.references).toContainEqual({ kind: "pull-request", number: 201, state: "open" });

  const recovered = prepared(body.replace("PR #203 merged.", "PR #201 merged."), args);
  expect(recovered.deliveries[0]).toMatchObject({ title: "PR #201 merged", source: repository + "/pull/201" });
});

test("a dated open correction restores a separately recorded delivery without preserving the merge", () => {
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const reports = [
    "- 2026-11-25: PR #41 delivered.",
    "- 2026-11-26: PR #41 merged.",
    "- 2026-11-27: Correction: PR #41 remains open.",
    "- 2026-11-28: PR #42 was delivered to the workstream.",
  ];
  const body = markdown.replace(/## Reports[\s\S]*?## Owner decisions/,
    "## Reports\n" + reports.join("\n") + "\n\n## Owner decisions")
    .replace("working | wait", "PR #41 remains open. | Compare the build at \x60deadbeef\x60");
  const report = prepared(body, args);
  expect(report.deliveries.map(({ title }: { title: string }) => title)).toEqual([
    "PR #42 delivered", "PR #41 delivered",
  ]);
  expect(report.references).toContainEqual({ kind: "pull-request", number: 41, state: "open" });
  expect(report.sessions[0].next).toBe("Compare the build at \x60deadbeef\x60");
});

test("every dated correction clause applies only to its own earlier merge", () => {
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const reports = [
    "- 2026-11-25: PR #41 delivered.",
    "- 2026-11-26: The owner merged PR #41, PR #42 and PR #43.",
    "- 2026-11-28: Checks reran. Correction: PR #41 remains open. Correction: PR #42 remains open. Correction: PR #43 remains open?",
  ];
  const doc = markdown.replace(/## Reports[\s\S]*?## Owner decisions/,
    "## Reports\n" + reports.join("\n") + "\n\n## Owner decisions")
    .replace("working | wait", "PR #41 remains open. PR #42 remains open. | wait");
  const report = prepared(doc, args);
  expect(report.deliveries.map(({ title }: { title: string }) => title)).toEqual([
    "PR #43 merged", "PR #41 delivered",
  ]);
  expect(report.references).toEqual(expect.arrayContaining([41, 42].map((number) =>
    ({ kind: "pull-request", number, state: "open" }))));
});

test("PR evidence with a generic label still binds the claimed PR to its actual repository", () => {
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const doc = markdown.replace("PR #20 merged.",
    "PR #42 merged ([source](https://github.com/example/other/pull/42)). " +
    "PR #43 merged ([source](https://github.com/example/work/pull/43#event-9)).");
  const report = prepared(doc, args);
  expect(report.deliveries).not.toContainEqual(expect.objectContaining({ id: "pr-42" }));
  expect(report.references).not.toContainEqual({ kind: "pull-request", number: 42, state: "merged" });
  expect(report.deliveries).toContainEqual(expect.objectContaining({ id: "pr-43", source: "https://github.com/example/work/pull/43#event-9" }));
});

test("qualified State assertions use their same-repository Markdown destination", () => {
  const args = ["--markdown", "--workspace", "local", "--workstream", "mac",
    "--source", "Mac status", "--ledger-url", ledgerUrl, "--observed-at", observedAt];
  const body = markdown.replace("working | wait",
    "[PR #163](https://github.com/example/work/pull/163) is open. PR #164 is open. " +
    "PR #165 is open. [PR #165](https://github.com/example/other/pull/165) is closed. | wait");
  const report = prepared(body, args);
  expect(report.references).toEqual(expect.arrayContaining([163, 164, 165].map((number) =>
    ({ kind: "pull-request", number, state: "open" }))));
});

test("invalid history bounds identify the field without echoing report contents", () => {
  const input = reportInput();
  for (const data of [
    { ...input, historyCoverage: "complete", historyRange: { start: "private-fixture-value" } },
    { ...input, historyRange: { start: observedAt, end: input.historyRange.end } },
  ]) {
    const result = run(data);
    expect(result.exitCode).toBe(2);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ reason: "invalid_report", field: "historyRange" });
    expect(result.stdout.toString() + result.stderr.toString()).not.toContain("private-fixture-value");
  }
});
