import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startReader } from "../../../plugins/vh-adlc/scripts/workstream/reader";
import { claudeChat, claudeChatLink, replyDelivery, type Chat } from "../../../plugins/vh-adlc/scripts/workstream/replies";

const ledger = `## Sub-sessions
| Work | State | Next step |
| --- | --- | --- |
| Fixture | active | Wait for owner |

## Open decisions
- **Which path?** Narrow: shorten the fixture. Others: park. Recommendation: narrow. Reply in "Disposable orchestrator": "fixture: narrow".
- **Ask the worker.** Reply in "feature worker": "fixture: ask worker".
`;
const chatUrl = "https://claude.ai/code/session_fixture123";
const workerLink = { label: "feature worker", url: "https://claude.ai/code/session_worker123" };

test("the reply endpoint rechecks the ledger, sends only its exact open choice once, and rejects cross-origin calls", async () => {
  const directory = await mkdtemp(join(tmpdir(), "workstream-reply-test-"));
  const replies: string[] = [];
  const chat: Chat = { label: "Disposable orchestrator", url: chatUrl, async send(reply) {
    replies.push(reply);
    return "queued";
  } };
  const updated = "2026-11-30T12:47:02.000Z";
  let rechecked = 0;
  let updatedAt = updated;
  const reader = await startReader({
    workspaceId: "local",
    workstreamId: "reply-fixture",
    ledgerUrl: "https://github.com/example/project/issues/2",
    readLedger: async () => { rechecked++; return { body: ledger, title: "Fixture", updatedAt }; },
    pollIntervalMs: 90_000,
    replies: replyDelivery(chat, "fixture-ledger", directory),
    chatLinks: [workerLink],
  });
  try {
    const authorization = "Basic " + Buffer.from(`${reader.username}:${reader.password}`).toString("base64");
    const snap = await fetch(new URL("/api/snapshot", reader.server.url), { headers: { authorization } });
    const view = await snap.json();
    const request = { askId: view.snapshot.asks[0].id, revision: +new Date(updated), option: 0 };
    expect(view.replyTo).toEqual({ label: chat.label, url: chat.url });
    expect(view.chatLinks).toEqual([workerLink]);
    const post = (data: unknown, origin = reader.server.url.origin, auth = authorization) =>
      fetch(new URL("/api/replies", reader.server.url), {
        method: "POST",
        headers: { authorization: auth, origin, "content-type": "application/json" },
        body: JSON.stringify(data),
      });

    expect((await post(request, "https://elsewhere.example")).status).toBe(403);
    expect((await post(request, reader.server.url.origin, "")).status).toBe(401);
    expect((await post({ ...request, text: "call a different chat" })).status).toBe(422);
    expect(rechecked).toBe(1);
    expect((await post({ ...request, option: 1 })).status).toBe(422);
    expect((await post({ ...request, askId: view.snapshot.asks[1].id })).status).toBe(409);
    updatedAt = "2026-11-30T12:49:00.000Z";
    expect((await post(request)).status).toBe(409);
    expect(replies).toEqual([]);
    const current = { ...request, revision: +new Date(updatedAt) };
    const pair = await Promise.all([post(current), post(current)]);
    expect(pair.map(({ status }) => status).sort()).toEqual([202, 409]);
    expect(replies).toEqual(["fixture: narrow"]);
    expect(await replyDelivery(chat, "fixture-ledger", directory).queue(request.askId, "fixture: narrow")).toBe("duplicate");
    expect(rechecked).toBeGreaterThan(2);
  } finally {
    await reader.server.stop(true);
    await rm(directory, { recursive: true, force: true });
  }
});

test("uncertain delivery is never retried and a confirmed rejection releases its reservation", async () => {
  const directory = await mkdtemp(join(tmpdir(), "workstream-reply-test-"));
  try {
    let outcome: Awaited<ReturnType<Chat["send"]>> = "unknown";
    const chat: Chat = { label: "Disposable chat", url: chatUrl, async send() { return outcome; } };
    const delivery = replyDelivery(chat, "fixture", directory);
    expect(await delivery.queue("uncertain", "answer")).toBe("unknown");
    outcome = "queued";
    expect(await delivery.queue("uncertain", "answer")).toBe("duplicate");
    outcome = "rejected";
    expect(await delivery.queue("refused", "answer")).toBe("rejected");
    outcome = "queued";
    expect(await delivery.queue("refused", "answer")).toBe("queued");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("the native route accepts only a Claude chat URL", () => {
  expect(() => claudeChat("https://elsewhere.example/code/session_fixture")).toThrow("exact");
  expect(() => claudeChat("https://claude.ai/code")).toThrow("exact");
  expect(() => claudeChatLink("https://elsewhere.example/code/session_worker123", workerLink.label)).toThrow("exact");
});
