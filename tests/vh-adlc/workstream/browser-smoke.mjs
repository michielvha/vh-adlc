import assert from "node:assert/strict";
import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [packageEntry, captures, mode] = Bun.argv.slice(2);
if (!packageEntry || !captures) throw new Error("Pass a playwright-core entry point and capture directory");
const { chromium, firefox } = await import(packageEntry);
if (mode === "--hub") {
  const { hubBrowserJourney } = await import("./fixtures/hub-browser.mjs");
  await hubBrowserJourney({ chromium, firefox }, captures);
  process.exit(0);
}
const { initializeLedger, publishLedger } = await import("../../../plugins/vh-adlc/scripts/workstream/ledger.ts");
const { startReader } = await import("../../../plugins/vh-adlc/scripts/workstream/reader.ts");
const fixture = new URL("../../../docs/internal/prototypes/workstream-page/fixtures/", import.meta.url);
const legacy = await Bun.file(new URL("ledger.md", fixture)).text();
const initial = await Bun.file(new URL("initial.json", fixture)).json();
const batch = await Bun.file(new URL("clear-startup-probe.json", fixture)).json();
const selected = initial.sessions.find(({ id }) => id === initial.asks[0].sessionId);
const { reference, ...waiting } = selected;
initial.sessions.push({ ...waiting, id: "waiting-no-question", name: "Waiting without a question",
  owner: '<img src="https://elsewhere.invalid/probe" alt="inert">' });
const first = initializeLedger(legacy, initial);
const answered = { ...initial.asks[0], revision: 1, status: "answered", delivery: "pending" };
const second = publishLedger(first, { ...batch, asks: [answered] }).body;
const third = publishLedger(second, {
  schemaVersion: 1,
  workstreamId: initial.workstream.id,
  expectedRevision: 2,
  publishedAt: "2026-11-28T22:10:00.000Z",
  sessions: [],
  asks: [{ ...answered, delivery: "confirmed" }],
}).body;
const directory = await mkdtemp(join(tmpdir(), "vh-adlc-workstream-browser-"));
const path = join(directory, "ledger.md");
const writeLedger = async (body) => {
  await writeFile(path + ".next", body);
  await rename(path + ".next", path);
};

let active;
try {
  const source = { workspaceId: "owner", workstreamId: initial.workstream.id, readLedger: () => Bun.file(path).text() };
  for (const [engine, launcher, executablePath, sizes] of [
    ["chromium", chromium, process.env.WORKSTREAM_CHROMIUM, [[1440, 900], [390, 844]]],
    ["firefox", firefox, process.env.WORKSTREAM_FIREFOX, [[390, 844]]],
  ]) {
    if (engine === "firefox" && process.env.WORKSTREAM_SKIP_FIREFOX === "1") continue;
    const browser = await launcher.launch({ executablePath });
    try {
      for (const [width, height] of sizes) {
        await active?.server.stop(true);
        await writeLedger(first);
        active = await startReader(source);
        const settings = { viewport: { width, height }, httpCredentials: { username: active.username, password: active.password } };
        const context = await browser.newContext(settings);
        try {
          const page = await context.newPage();
          const errors = [];
          const outbound = [];
          page.on("pageerror", (error) => errors.push(error.message));
          page.on("request", (request) => {
            if (!request.url().startsWith(active.server.url.origin + "/")) outbound.push(request.url());
          });
          const denied = await page.request.get(active.server.url.href, { headers: { Authorization: "Basic Zm9vOmJhcg==" } });
          assert.equal(denied.status(), 401);
          await page.clock.install();
          const document = await page.goto(active.server.url.href);
          assert.equal(document?.status(), 200);
          await page.getByRole("heading", { name: "Stackweaver" }).waitFor();
          assert.equal(await page.locator("img").count(), 0);
          await page.locator(".session[data-session='1127'] > summary").focus();
          await page.keyboard.press("Enter");
          assert.equal(await page.locator(".session[data-session='1127']").getAttribute("open"), "");
          assert.match(await page.locator(".session[data-session='1127']").innerText(), /Keep API compatibility in scope/);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await page.screenshot({ path: join(captures, `${engine}-${width}-overview.png`), fullPage: true });
          await page.getByRole("button", { name: "Needs you" }).click();
          const visible = page.locator(".session");
          assert.equal(await visible.count(), 1);
          assert.equal(await visible.first().getAttribute("data-session"), initial.asks[0].sessionId);
          assert.match(await visible.first().innerText(), /Reply in Workstream chat/);
          assert.match(await visible.first().innerText(), /1115 narrow/);
          await page.getByRole("button", { name: /Copy reply for Limits only/ }).click();
          await page.locator(".copy-note").filter({ hasText: /Reply copied|Reply selected|Select and copy/ }).waitFor();
          await page.screenshot({ path: join(captures, `${engine}-${width}-needs-you.png`), fullPage: true });

          await writeLedger("<!-- vh-adlc:workstream:start -->");
          await page.clock.fastForward(15_000);
          await page.getByText("Showing the last successful read.", { exact: false }).waitFor();
          assert.equal(await visible.count(), 1);

          await writeLedger(second);
          await page.clock.fastForward(15_000);
          await page.getByText("Mac dashboard · Revision 2", { exact: true }).waitFor();
          await page.getByText("No sessions need your reply.", { exact: true }).waitFor();
          await page.getByRole("button", { name: "All", exact: true }).click();
          const ownerRow = page.locator(`[data-session="${initial.asks[0].sessionId}"]`);
          await ownerRow.locator("summary").click();
          await ownerRow.getByText("Answered · delivery unconfirmed", { exact: true }).waitFor();

          await writeLedger(third);
          await page.clock.fastForward(15_000);
          await ownerRow.getByText("Answer delivered", { exact: true }).waitFor();
          assert.match(await page.locator("#built-outcomes").innerText(), /Chart startup probe fix merged/);
          await page.reload();
          await page.getByText("Mac dashboard · Revision 3", { exact: true }).waitFor();
          assert.deepEqual(errors, []);
          assert.deepEqual(outbound, []);

          await writeLedger(initializeLedger(legacy, { ...initial, sessions: [], asks: [], outcomes: [] }));
          const empty = await startReader(source);
          try {
            const emptyContext = await browser.newContext({ viewport: { width, height },
              httpCredentials: { username: empty.username, password: empty.password } });
            try {
              const page = await emptyContext.newPage();
              await page.goto(empty.server.url.href);
              await page.getByText("No sessions have been recorded.", { exact: true }).waitFor();
              assert.equal(await page.locator(".session").count(), 0);
            } finally {
              await emptyContext.close();
            }
          } finally {
            await empty.server.stop(true);
          }
          console.log(`${engine} ${width}×${height}: authentication, filtering, history, clipboard, refresh and empty state passed`);
        } finally {
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await active?.server.stop(true);
  await rm(directory, { force: true, recursive: true });
}
