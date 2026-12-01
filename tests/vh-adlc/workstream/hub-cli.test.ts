import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const publisher = fileURLToPath(new URL("../../../plugins/vh-adlc/scripts/workstream/hub-publisher.ts", import.meta.url));
const cli = fileURLToPath(new URL("../../../plugins/vh-adlc/scripts/workstream/cli.ts", import.meta.url));
const scope = ["--workspace", "local", "--workstream", "mac"];
const source = { workspaceId: "local", workstreamId: "mac", source: "Mac" };
const ids = { storeId: "store-test", grantId: "grant-test" };
const pairReceipt = ({ revision, requestId, questionId }: Record<string, unknown>, pairingId: string | null) =>
  Response.json({ ...ids, revision, requestId, questionId, pairingId });
const observedAt = "2026-11-30T12:01:00.000Z";
const prepared = JSON.stringify({ schemaVersion: 1, command: "prepare", status: "prepared", report: {
  ...source, observedAt, schemaVersion: 1, historyCoverage: "unknown", decisions: [], deliveries: [], sessions: [],
  questions: [{ id: "cookie", sessionId: null, title: "Hostile \u202e title", reason: "Recorded question", options: [] }],
} }) + "\n";

const pty = String.raw`
import errno, json, os, pty, select, sys, tempfile, time
data = json.load(sys.stdin)
with tempfile.TemporaryFile() as document, tempfile.TemporaryFile() as stdout, tempfile.TemporaryFile() as stderr:
    document.write(data["input"].encode("utf-8"))
    document.seek(0)
    pid, tty = pty.fork()
    if pid == 0:
        tty_keepalive = os.dup(0)
        os.set_inheritable(tty_keepalive, True)
        for index, handle in enumerate([document, stdout, stderr]):
            os.dup2(handle.fileno(), index)
        os.execv(sys.argv[1], sys.argv[1:])
    limit = time.monotonic() + 10
    output = b""
    secret_sent = False
    confirmation_sent = False
    try:
        while time.monotonic() < limit and select.select([tty], [], [], max(0, limit - time.monotonic()))[0]:
            try:
                chunk = os.read(tty, 65536)
                if not chunk: break
            except OSError as error:
                if error.errno == errno.EIO: break
                raise
            output += chunk
            if b"Administrator secret: " in output and not secret_sent:
                # The prompt is printed only once the owner terminal's echo is off.
                os.write(tty, data["secret"].encode() + b"\n")
                secret_sent = True
            if b"[yes/no] " in output and not confirmation_sent:
                os.write(tty, (data["answer"] + "\n").encode())
                confirmation_sent = True
        else:
            os.kill(pid, 9)
        _, code = os.waitpid(pid, 0)
    finally:
        os.close(tty)
    stdout.seek(0)
    stderr.seek(0)
    print(json.dumps({"terminal": output.decode("utf-8"), "stdout": stdout.read().decode("utf-8"),
        "stderr": stderr.read().decode("utf-8"), "exitCode": os.waitstatus_to_exitcode(code)}))
`;

type Behavior = (action: string, input: Record<string, unknown>, socket: string) => Response | undefined | Promise<Response | undefined>;

async function fixture(use: (f: {
  socket: string;
  tty: (command: string, args?: string[], answer?: string, budgetMs?: number, input?: string) => Promise<{
    terminal: string; stdout: string; stderr: string; exitCode: number;
    records: Record<string, unknown>[]; leaked: boolean;
  }>;
  requests: { action: string; input: Record<string, unknown> }[];
}) => Promise<void>, behavior?: Behavior) {
  const temp = mkdtempSync("/private/tmp/vh-hub-cli-");
  const socket = join(temp, "owner.sock");
  const secret = randomBytes(24).toString("base64url");
  const requests: { action: string; input: Record<string, unknown> }[] = [];
  const server = Bun.serve({ unix: socket, async fetch(request) {
    if (request.headers.get("authorization") !== "Bearer " + secret) return Response.json({ reason: "bad_credentials" }, { status: 403 });
    const action = new URL(request.url).pathname.split("/").at(-1)!;
    const input = request.method === "POST" ? await request.json() as Record<string, unknown> : {};
    requests.push({ action, input });
    const special = await behavior?.(action, input, socket);
    if (special) return special;
    switch (action) {
      case "meta": return Response.json({ schemaVersion: 1, ...source, ...ids, revision: 1, grantGeneration: "generation-test",
        pairingProtocol: 2, nativeChatProviders: ["claude", "codex"] });
      case "activate": return Response.json({ ...ids, maxAgeMs: input.maxAgeMs });
      case "attempt": return Response.json({ attemptId: "attempt-test" });
      case "publish": return Response.json({ ...ids, eventId: input.eventId, revision: 2, committedAt: observedAt });
      case "receipt": return Response.json({ reason: "not_found" }, { status: 404 });
      case "question": return Response.json({ pairingId: "old-pairing", question: { id: "cookie", title: "Cookie wait" } });
      case "pair": return Response.json({ schemaVersion: 1, reason: "conflict", field: "expectedPairingId" }, { status: 409 });
      default: return new Response(null, { status: 500 });
    }
  } });
  try {
    await use({ socket, requests, tty: async (command, args = [], answer = "yes", budgetMs = 5_000, input = prepared) => {
      const code = `import { runOwner } from ${JSON.stringify(publisher)};
        await runOwner(Bun.argv[1], Bun.argv.slice(2), { socket: ${JSON.stringify(socket)}, budgetMs: ${budgetMs} });`;
      const child = Bun.spawn(["/usr/bin/python3", "-c", pty, process.execPath, "-e", code, command, ...scope, ...args], {
        stdin: new Blob([JSON.stringify({ input: command === "publish" ? input : "", secret, answer })]),
        stdout: "pipe", stderr: "pipe",
      });
      const [stdout, stderr, status] = await Promise.all([
        new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited,
      ]);
      if (status) throw new Error(stderr);
      const result = JSON.parse(stdout);
      return { ...result, records: result.stdout.trim().split("\n").filter(Boolean).map(JSON.parse),
        leaked: (result.terminal + result.stdout + result.stderr).includes(secret) };
    } });
  } finally { void server.stop(true); rmSync(temp, { recursive: true, force: true }); }
}

const macTest = process.platform === "darwin" ? test : test.skip;

macTest("publish checks support for queue facts before preview or attempt and keeps compatible reports working", async () => {
  const body = JSON.parse(prepared);
  const repository = "https://github.com/example/work";
  const session = { id: "worker", name: "Worker", activity: "Working", state: "active",
    blockers: [], next: "Verify", owner: "None", host: "Mac", harness: "Codex", checkedAt: null };
  const newReports = [
    { references: [] },
    { sessions: [{ ...session, archived: false }] },
    { sessions: [{ ...session, reference: { kind: "issue", number: 179, state: "unknown" } }] },
    { referenceRepository: repository },
    { questions: [{ ...body.report.questions[0], options: [{ id: "keep", label: "Keep", detail: "", reply: "keep", replyChannel: "Worker" }] }] },
  ].map((facts) => JSON.stringify({ ...body, report: { ...body.report, ...facts } }) + "\n");
  await fixture(async ({ tty, requests }) => {
    for (const newReport of newReports) {
      const result = await tty("publish", [], "yes", 5000, newReport);
      expect(result.records).toEqual([{ schemaVersion: 1, command: "publish", status: "refused", reason: "unsupported_api" }]);
      expect(result.terminal).not.toContain("Publish this exact report?");
    }
    expect(requests.map(({ action }) => action)).toEqual(newReports.map(() => "meta"));
    expect((await tty("publish")).exitCode).toBe(0);
  });
  await fixture(async ({ tty, requests }) => {
    for (const report of newReports.slice(0, 3)) {
      expect((await tty("publish", [], "yes", 5000, report)).exitCode).toBe(0);
    }
    const previousRequests = requests.length;
    for (const report of newReports.slice(3)) {
      const result = await tty("publish", [], "yes", 5000, report);
      expect(result.records).toEqual([{ schemaVersion: 1, command: "publish", status: "refused", reason: "unsupported_api" }]);
      expect(result.terminal).not.toContain("Publish this exact report?");
    }
    expect(requests.slice(previousRequests).map(({ action }) => action)).toEqual(["meta", "meta"]);
  }, (action) => action === "meta" ? Response.json({ schemaVersion: 1, ...source, ...ids,
    revision: 1, queueFacts: true, repository }) : undefined);
  await fixture(async ({ tty, requests }) => {
    for (const newReport of newReports) expect((await tty("publish", [], "yes", 5000, newReport)).exitCode).toBe(0);
    expect(requests.filter(({ action }) => action === "publish").map(({ input }) => input.prepared)).toEqual(newReports);
  }, (action) => action === "meta" ? Response.json({ schemaVersion: 1, ...source, ...ids,
    revision: 1, queueFacts: true, queueFactsVersion: 2, repository }) : undefined);
});

macTest("publish checks the source repository of both Markdown modes before preview or attempt", async () => {
  const repository = "https://github.com/example/work";
  const markdown = `## Sub-sessions
| Feature | State | Next step |
| --- | --- | --- |
| #12 | working | Review draft PR #12 |

## Open decisions
`;
  const references = [{ kind: "pull-request", number: 12, state: "open" }];
  const reports = [["--markdown", markdown], ["--markdown-observations", JSON.stringify({ repository, markdown, references })]]
    .map(([mode, input]) => {
      const result = Bun.spawnSync([process.execPath, cli, "hub", "prepare", mode, ...scope,
        "--source", source.source, "--ledger-url", repository + "/issues/179", "--observed-at", observedAt],
      { stdin: new Blob([input]), stdout: "pipe", stderr: "pipe" });
      expect(result.exitCode, result.stderr.toString()).toBe(0);
      expect(JSON.parse(result.stdout.toString()).report).toMatchObject({
        referenceRepository: repository, references: [{ kind: "pull-request", number: 12 }],
      });
      return result.stdout.toString();
    });
  for (const destination of [undefined, "https://github.com/example/other", repository]) {
    await fixture(async ({ tty, requests }) => {
      for (const report of reports) {
        const previousRequests = requests.length;
        const result = await tty("publish", [], "yes", 5000, report);
        const actions = requests.slice(previousRequests).map(({ action }) => action);
        if (destination === repository) {
          expect(result.exitCode).toBe(0);
          expect(actions).toEqual(["meta", "attempt", "publish"]);
        } else {
          expect(result.records).toEqual([{ schemaVersion: 1, command: "publish", status: "refused", reason: "scope_mismatch" }]);
          expect(result.terminal).not.toContain("Publish this exact report?");
          expect(actions).toEqual(["meta"]);
        }
      }
    }, (action) => action === "meta" ? Response.json({ schemaVersion: 1, ...source, ...ids,
      revision: 1, queueFacts: true, queueFactsVersion: 2, repository: destination }) : undefined);
  }
});

macTest("activation refuses an older hub before confirmation and sends the current generation when supported", async () => {
  await fixture(async ({ tty, requests }) => {
    const result = await tty("activate");
    expect(result.exitCode).toBe(2);
    expect(result.records).toMatchObject([{ command: "activate", status: "refused", reason: "unsupported_api" }]);
    expect(result.terminal).not.toContain("Activate this publishing grant?");
    expect(requests.map(({ action }) => action)).toEqual(["meta"]);
    const withdrawn = await tty("withdraw");
    expect(withdrawn.exitCode).toBe(0);
    expect(withdrawn.records).toMatchObject([{ command: "withdraw", status: "withdrawn", ...ids }]);
    expect(requests.map(({ action }) => action)).toEqual(["meta", "meta", "withdraw"]);
    expect(requests.at(-1)?.input).toEqual({ schemaVersion: 1, storeId: ids.storeId, grantId: ids.grantId });
  }, (action) => {
    if (action === "meta") return Response.json({ schemaVersion: 1, ...source, ...ids, revision: 1 });
    if (action === "withdraw") return Response.json(ids);
  });
  await fixture(async ({ tty, requests }) => {
    expect((await tty("activate")).exitCode).toBe(0);
    expect(requests.at(-1)).toMatchObject({ action: "activate", input: { grantGeneration: "generation-test" } });
  });
});

macTest("an uncertain administrative mutation is not replayed and the owner can inspect the resulting pairing", async () => {
  const url = "https://claude.ai/code/session_test";
  await fixture(async ({ tty, requests }) => {
    const outcome = await tty("pair", ["--question", "cookie", "--url", url, "--request-id", "recovery-test"]);
    expect(outcome.exitCode).toBe(3);
    expect(outcome.records).toMatchObject([{ command: "pair", status: "unconfirmed", requestId: "recovery-test" }]);
    expect(requests.filter(({ action }) => action === "pair")).toHaveLength(1);
    const before = requests.length;
    const status = await tty("status", ["--question", "cookie"]);
    expect(status.exitCode).toBe(0);
    expect(status.records).toMatchObject([{ command: "status", status: "current", pairingId: "current-pairing", destination: url }]);
    expect(requests.slice(before).map(({ action }) => action)).toEqual(["meta", "question"]);
  }, (action) => action === "pair" ? Response.json({ reason: "state_unavailable" }, { status: 503 }) :
    action === "question" ? Response.json({ pairingId: "current-pairing", destination: url, question: { id: "cookie", title: "Cookie wait" } }) : undefined);
});

macTest("withdrawal keeps the confirmed grant when an earlier hub replaces it after discovery", async () => {
  const replacement = "replacement-grant";
  let active = ids.grantId;
  await fixture(async ({ tty, requests }) => {
    const outcome = await tty("withdraw");
    expect(outcome.exitCode).toBe(2);
    expect(outcome.records).toMatchObject([{ command: "withdraw", status: "refused", reason: "conflict" }]);
    expect(requests.map(({ action }) => action)).toEqual(["meta", "withdraw"]);
    expect(requests.at(-1)?.input.grantId).toBe(ids.grantId);
    expect(active).toBe(replacement);
  }, (action, input) => {
    if (action === "meta") {
      const observed = active;
      active = replacement;
      return Response.json({ schemaVersion: 1, ...source, ...ids, grantId: observed, revision: 1 });
    }
    if (action === "withdraw" && input.grantId !== active) return Response.json({ reason: "conflict" }, { status: 409 });
    active = "";
    return Response.json({ ...ids, grantId: replacement });
  });
});

macTest("an incomplete success response leaves a pairing unconfirmed", async () => {
  await fixture(async ({ tty, requests }) => {
    const outcome = await tty("pair", ["--question", "cookie", "--url", "https://claude.ai/code/session_test", "--request-id", "missing-receipt"]);
    expect(outcome.exitCode).toBe(3);
    expect(outcome.records).toMatchObject([{ status: "unconfirmed", requestId: "missing-receipt" }]);
    expect(requests.filter(({ action }) => action === "pair")).toHaveLength(1);
  }, action => action === "pair" ? Response.json({ pairingId: "wrong-or-missing-selectors" }) : undefined);
});

macTest("owner CLI refuses redirected nonterminal execution before touching a hub", () => {
  const run = Bun.spawnSync([process.execPath, cli, "hub", "publish", ...scope],
    { stdin: new Blob([prepared]), stdout: "pipe", stderr: "pipe", detached: true });
  expect(run.exitCode).toBe(2);
  expect(JSON.parse(run.stdout.toString())).toMatchObject({ schemaVersion: 1, command: "publish",
    status: "refused", reason: "terminal_required" });
});

macTest("PTY approval publishes only the exact previewed bytes and flushes versioned records", async () => {
  await fixture(async ({ tty, requests }) => {
    const grant = await tty("activate");
    expect(grant.exitCode).toBe(0);
    expect(grant.terminal).toContain("7200000");
    const result = await tty("publish");
    expect(result.exitCode).toBe(0);
    expect(result.leaked).toBe(false);
    expect(result.terminal).toContain("Hostile \\u202e title");
    expect(result.terminal).not.toContain("\u202e");
    expect(result.terminal).toContain(observedAt);
    expect(result.records).toEqual([
      { schemaVersion: 1, command: "publish", status: "attempt", ...ids, eventId: expect.any(String) },
      { schemaVersion: 1, command: "publish", status: "committed", ...ids, eventId: result.records[0].eventId,
        revision: 2, committedAt: observedAt },
    ]);
    expect(requests.find(({ action }) => action === "publish")?.input.prepared).toBe(prepared);
  });
});

macTest("cancelled confirmation never sends, receipts preserve absence and stale pairing fails", async () => {
  await fixture(async ({ tty, requests }) => {
    const cancelled = await tty("publish", [], "no");
    expect(cancelled.exitCode).toBe(2);
    expect(cancelled.records).toEqual([{ schemaVersion: 1, command: "publish", status: "refused", reason: "operator_cancelled" }]);
    expect(requests.map(({ action }) => action)).toEqual(["meta", "attempt"]);
    const absent = await tty("receipt", ["--store", ids.storeId, "--grant", ids.grantId, "--event", "event-x"]);
    expect(absent.exitCode).toBe(4);
    expect(absent.records).toEqual([{ schemaVersion: 1, command: "receipt", status: "not_found", ...ids, eventId: "event-x" }]);
    const stale = await tty("pair", ["--question", "cookie", "--url", "https://claude.ai/code/cse_test?private=removed"]);
    expect(stale.exitCode).toBe(2);
    expect(stale.terminal).toContain("https://claude.ai/code/cse_test");
    expect(stale.terminal).not.toContain("private=removed");
    expect(stale.records[0]).toMatchObject({ status: "refused", reason: "conflict" });
    expect(requests.at(-1)?.input).toMatchObject({ expectedPairingId: "old-pairing", url: "https://claude.ai/code/cse_test" });
  });
});

macTest("combined owner CLI network budget distinguishes pre-flush timeout and possible send", async () => {
  await fixture(async ({ tty }) => {
    const before = await tty("publish", [], "yes", 140);
    expect(before.exitCode).toBe(2);
    expect(before.records).toEqual([{ schemaVersion: 1, command: "publish", status: "refused", reason: "timeout" }]);
  }, async (action) => { if (action === "meta") await Bun.sleep(200); });
  await fixture(async ({ tty }) => {
    const after = await tty("publish", [], "yes", 450);
    expect(after.exitCode).toBe(3);
    expect(after.records.map(({ status }) => status)).toEqual(["attempt", "unconfirmed"]);
    expect(after.records[1]).toMatchObject({ ...ids, eventId: after.records[0].eventId });
  }, async (action) => {
    if (action === "meta") await Bun.sleep(150);
    if (action === "publish") await Bun.sleep(375);
  });
  await fixture(async ({ tty }) => {
    const absent = await tty("publish");
    expect(absent.exitCode).toBe(2);
    expect(absent.records.map(({ status }) => status)).toEqual(["attempt", "refused"]);
    expect(absent.records[1]).toMatchObject({ ...ids, eventId: absent.records[0].eventId, reason: "transport_unavailable" });
  }, (action, _input, socket) => { if (action === "attempt") rmSync(socket); });
});

macTest("owner CLI refuses either pairing provider or unpair on an older hub before confirmation", async () => {
  const link = "codex://threads/01A22E78-1AF9-7470-91A2-CB02677717D7";
  const args = ["--provider", "codex", "--question", "cookie", "--url", link];
  await fixture(async ({ tty, requests }) => {
    for (const [command, options] of [["pair", args], ["pair", ["--question", "cookie", "--url", "https://claude.ai/code/cse_test"]],
      ["unpair", ["--question", "cookie"]]] as [string, string[]][]) {
      const result = await tty(command, options);
      expect(result.records).toEqual([{ schemaVersion: 1, command, status: "refused", reason: "unsupported_api" }]);
      expect(result.terminal).not.toContain("[yes/no]");
    }
    expect(requests.map(({ action }) => action)).toEqual(["meta", "meta", "meta"]);
  }, (action) => action === "meta" ? Response.json({ schemaVersion: 1, ...source, ...ids, revision: 1 }) : undefined);
  await fixture(async ({ tty, requests }) => {
    const result = await tty("pair", args);
    expect(result.exitCode).toBe(0);
    expect(result.terminal).toContain(link.toLowerCase());
    expect(requests.find(({ action }) => action === "pair")?.input).toMatchObject({
      pairingProtocol: 2, provider: "codex", url: link.toLowerCase(), expectedPairingId: "old-pairing",
    });
  }, (action, input) => {
    if (action === "meta") return Response.json({ schemaVersion: 1, ...source, ...ids, revision: 1,
      pairingProtocol: 2, nativeChatProviders: ["claude", "codex"] });
    if (action === "pair") return pairReceipt(input, "new-pairing");
  });
});

macTest("a matched hub can advertise Claude pairing without offering Codex", async () => {
  await fixture(async ({ tty, requests }) => {
    const codex = await tty("pair", ["--provider", "codex", "--question", "cookie", "--url",
      "codex://threads/5ede960b-9e83-4919-9b47-04bc3d919af8"]);
    expect(codex.exitCode).toBe(2);
    expect(codex.records).toMatchObject([{ reason: "unsupported_api" }]);
    expect(codex.terminal).not.toContain("[yes/no]");
    expect(requests.map(({ action }) => action)).toEqual(["meta"]);
    const claude = await tty("pair", ["--question", "cookie", "--url", "https://claude.ai/code/session_test"]);
    expect(claude.exitCode).toBe(0);
    expect(claude.records).toMatchObject([{ status: "paired" }]);
    const unpair = await tty("unpair", ["--question", "cookie"]);
    expect(unpair.exitCode).toBe(0);
    expect(unpair.records).toMatchObject([{ status: "unpaired" }]);
    expect(requests.filter(({ action }) => action === "pair" || action === "unpair")
      .map(({ action, input }) => [action, input.pairingProtocol])).toEqual([["pair", 2], ["unpair", 2]]);
  }, (action, input) => {
    if (action === "meta") return Response.json({ schemaVersion: 1, ...source, ...ids, revision: 1,
      pairingProtocol: 2, nativeChatProviders: ["claude"] });
    if (action === "pair") return pairReceipt(input, "new-pairing");
    if (action === "unpair") return pairReceipt(input, null);
  });
});
