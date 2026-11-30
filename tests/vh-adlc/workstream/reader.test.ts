import { afterEach, expect, test } from "bun:test";
import { initializeLedger, publishLedger } from "../../../plugins/vh-adlc/scripts/workstream/ledger";
import { startReader, type WorkstreamSource } from "../../../plugins/vh-adlc/scripts/workstream/reader";

const fixture = new URL("../../../docs/internal/prototypes/workstream-page/fixtures/", import.meta.url);
const initial: unknown = await Bun.file(new URL("initial.json", fixture)).json();
const batch: unknown = await Bun.file(new URL("clear-startup-probe.json", fixture)).json();
const legacy = await Bun.file(new URL("ledger.md", fixture)).text();
const first = initializeLedger(legacy, initial);
const second = publishLedger(first, batch).body;
const readers: Awaited<ReturnType<typeof startReader>>[] = [];

async function reader(readLedger: WorkstreamSource["readLedger"],
    options: Pick<WorkstreamSource, "pollIntervalMs" | "ledgerUrl"> = {}) {
  const running = await startReader({ workspaceId: "owner", workstreamId: "stackweaver-rehearsal", readLedger, ...options });
  readers.push(running);
  return {
    ...running,
    get(path = "/api/snapshot", options: RequestInit = {}) {
      const headers = new Headers(options.headers);
      if (!headers.has("Authorization")) headers.set("Authorization", "Basic " +
        Buffer.from(`${running.username}:${running.password}`).toString("base64"));
      return fetch(new URL(path, running.server.url), { ...options, headers });
    },
  };
}

afterEach(async () => {
  for (const reader of readers.splice(0)) await reader.server.stop(true);
});

test("local authentication and workspace selectors refuse before reading a cold or warm cache", async () => {
  let reads = 0;
  const running = await reader(async () => { reads++; return first; });
  const unauthenticated = await fetch(new URL("/", running.server.url));
  expect(unauthenticated.status).toBe(401);
  expect(unauthenticated.headers.get("WWW-Authenticate")).toStartWith("Basic ");
  expect((await running.get("/api/snapshot", { headers: { Origin: "https://elsewhere.example" } })).status).toBe(403);
  expect((await running.get("/api/snapshot", { headers: { Host: "localhost:9" } })).status).toBe(403);
  expect((await running.get("/api/snapshot", { method: "POST" })).status).toBe(405);
  expect((await running.get("/api/snapshot?workspace=other&workstream=stackweaver-rehearsal")).status).toBe(404);
  expect(reads).toBe(0);

  const response = await running.get("/api/snapshot?workspace=owner&workstream=stackweaver-rehearsal");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
  expect(await response.json()).toMatchObject({ state: "current", snapshot: { revision: 1 } });
  expect((await running.get("/api/snapshot?workspace=other")).status).toBe(404);
  expect((await running.get("/api/snapshot?workstream=other")).status).toBe(404);
  expect(reads).toBe(1);

  const replacement = await reader(async () => first);
  expect(replacement.password).not.toBe(running.password);
  expect((await replacement.get("/api/snapshot", {
    headers: { Authorization: "Basic " + Buffer.from(`owner:${running.password}`).toString("base64") },
  })).status).toBe(401);
});

test("legacy and stale responses preserve the latest valid revision and recover", async () => {
  let body = legacy;
  const running = await reader(async () => body);
  expect(await (await running.get()).json()).toMatchObject({ state: "legacy", snapshot: null });

  body = first;
  const good = await (await running.get()).json();
  expect(good).toMatchObject({ state: "current", snapshot: { revision: 1 } });

  body = "<!-- vh-adlc:workstream:start -->";
  const stale = await (await running.get()).json();
  expect(stale).toEqual({ ...good, state: "stale" });

  body = second;
  expect(await (await running.get()).json()).toMatchObject({ state: "current", snapshot: { revision: 2 } });

  body = first;
  expect(await (await running.get()).json()).toMatchObject({ state: "stale", snapshot: { revision: 2 } });
});

test("the installed reader serves its bundled dashboard with no prototype assets", async () => {
  const running = await reader(async () => { throw new Error("missing"); });
  expect(await (await running.get()).json()).toEqual({ state: "unavailable", snapshot: null, lastReadAt: null });
  expect(await (await running.get("/")).text()).toContain('src="/dashboard.js"');
  expect((await running.get("/dashboard.js")).status).toBe(200);
  expect((await running.get("/dashboard.css")).status).toBe(200);
  expect((await running.get("/ledger.ts")).status).toBe(404);
});


test("GitHub polling returns the same read time to multiple clients inside the polling interval", async () => {
  let reads = 0;
  const running = await reader(async () => {
    reads++;
    return { title: "Mac workstream issue", updatedAt: "2026-11-30T10:19:17Z", body: [
      "## Sub-sessions",
      "| Feature | State | Next step |",
      "| --- | --- | --- |",
      "| Prepare checks | active | Read the report |",
      "",
      "## Open decisions",
      "- **Choose the fixture.**",
    ].join("\n") };
  }, { ledgerUrl: "https://github.com/example/project/issues/1", pollIntervalMs: 90_000 });

  const first = await (await running.get()).json();
  expect(first).toMatchObject({ state: "current", format: "github-markdown",
    snapshot: { sessions: [{ name: "Prepare checks" }] } });
  expect(await (await running.get()).json()).toEqual(first);
  expect(reads).toBe(1);
});
