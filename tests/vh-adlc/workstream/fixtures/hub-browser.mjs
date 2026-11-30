import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createConnection, createServer } from "node:net";
import { once } from "node:events";
import { browserProfile, makeFixture, owner, publish, scope, wrongCertificates } from "./private-hub.mjs";

export async function hubBrowserJourney({ chromium, firefox }, captures) {
  await mkdir(captures, { recursive: true });
  for (const [engine, launcher, viewport] of [
    ["chromium", chromium, { width: 1440, height: 900 }],
    ["firefox", firefox, { width: 390, height: 844 }],
  ]) {
    if (engine === "firefox" && process.env.WORKSTREAM_SKIP_FIREFOX === "1") continue;
    const fixture = await makeFixture();
    let hub;
    const proxy = createServer((connection) => {
      connection.once("data", (document) => {
        if (!hub || !document.toString().startsWith(`CONNECT ${hub.url.host} HTTP/1.`)) {
          connection.end("HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
          return;
        }
        const loopback = createConnection({ host: "127.0.0.1", port: Number(hub.url.port) }, () => {
          connection.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          connection.pipe(loopback).pipe(connection);
        });
        connection.on("close", () => loopback.destroy());
        loopback.on("error", () => connection.destroy());
      });
      connection.on("error", () => connection.destroy());
      connection.setTimeout(20_000, () => connection.destroy());
    }).listen(0, "127.0.0.1");
    await once(proxy, "listening");
    let context;
    try {
      hub = await fixture.start();
      const executablePath = (engine === "chromium" ? process.env.WORKSTREAM_CHROMIUM : process.env.WORKSTREAM_FIREFOX)
        ?? launcher.executablePath();
      const profile = await browserProfile(engine, fixture, executablePath);
      const attach = () => launcher.launchPersistentContext(profile, {
        viewport, ignoreHTTPSErrors: false,
        httpCredentials: { username: "owner", password: hub.browserSecret, origin: hub.url.origin },
        proxy: { server: "http://127.0.0.1:" + proxy.address().port },
        ...(engine === "chromium" ? {
          executablePath: process.env.WORKSTREAM_CHROMIUM,
          args: ["--enable-features=EnableCertManagementUIV2Write"],
        } : {
          executablePath,
          firefoxUserPrefs: { "network.dns.localDomains": hub.url.hostname,
            "security.enterprise_roots.enabled": fixture.externalTrust },
        }),
      });
      context = await attach();
      const page = await context.newPage();
      page.setDefaultTimeout(7_000);
      const errors = [];
      const outgoing = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const native = [];
      const destination = "https://claude.ai/code/session_dashboardfixture";
      page.on("request", (request) => {
        if (request.url() === destination) native.push(request);
        else if (!request.url().startsWith(hub.url.origin + "/")) outgoing.push(request.url());
      });
      const snapshot = (label) => page.screenshot({ path: join(captures, `${engine}-${label}.png`), fullPage: true });
      const status = (state) => page.locator("#read-status").getByText(state, { exact: true });
      const refresh = () => page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page.route("**" + scope + "/view", (route) => route.fulfill({ status: 503 }));
      await page.goto(hub.url.href);
      await status("Unavailable").waitFor();
      await snapshot("unavailable");
      await page.unroute("**" + scope + "/view");
      await refresh();
      await status("Empty").waitFor();
      await snapshot("empty");
      const call = owner(hub);
      const pairing = await publish(call, 120_000);
      await refresh();
      await status("Fresh").waitFor();
      assert.equal(await page.locator("img").count(), 0);
      assert.match(await page.locator("#built-outcomes").innerText(), /First delivered patch/);
      assert.match(await page.locator("#unlinked-decisions").innerText(), /Schedule decision/);
      assert.match(await page.locator("#read-status").innerText(), /Last read/);
      assert.match(await page.locator("#history-coverage").innerText(), /2026-11-25T01:00:00.000Z.*2026-11-27T23:10:00.000Z/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await snapshot("populated");
      const filter = page.getByRole("button", { name: "Needs you" });
      await filter.focus();
      await page.keyboard.press("Enter");
      assert.deepEqual(await page.locator("[data-hub-question] h3").allTextContents(), ["Cookie wait", "Unassigned question"]);
      assert.equal(await page.locator(".session:visible").count(), 0);
      await page.getByText("Recommended", { exact: true }).waitFor();
      assert.equal(await page.getByText("cookie: park", { exact: true }).count(), 1);
      await snapshot("needs-you");
      assert.equal(native.length, 0);

      await page.route("**" + scope + "/view", (route) => route.fulfill({ status: 503 }));
      await refresh();
      await status("Stale").waitFor();
      await page.getByRole("heading", { name: "Cookie wait" }).waitFor();
      assert.equal(await page.getByRole("link", { name: "Open chat" }).count(), 0);
      await snapshot("stale");
      await page.unroute("**" + scope + "/view");
      let release;
      const gate = new Promise((resolve) => { release = resolve; });
      await page.route("**" + scope + "/view", async (route) => { await gate; await route.continue(); });
      await refresh();
      assert.equal(await page.getByRole("link", { name: "Open chat" }).count(), 0);
      release();
      await status("Fresh").waitFor();
      await page.unroute("**" + scope + "/view");
      const link = page.getByRole("link", { name: "Open chat" });
      const old = await link.getAttribute("href");
      await snapshot("recovered");
      const navigation = page.waitForRequest(destination);
      const settled = page.waitForEvent("framenavigated", (frame) => frame === page.mainFrame());
      await link.click({ noWaitAfter: true });
      const attempted = await navigation;
      await settled;
      const headers = await attempted.allHeaders();
      assert.equal(headers.referer, undefined);
      assert.equal(headers.authorization, undefined);
      assert.equal(native.length, 1);
      await page.goto(hub.url.href);
      await status("Fresh").waitFor();

      await call("unpair", { ...pairing, expectedPairingId: pairing.pairingId, requestId: crypto.randomUUID() });
      const refused = await page.goto(new URL(old, hub.url).href);
      assert.equal(refused.status(), 409);
      assert.equal(native.length, 1);
      await page.goto(hub.url.href);
      await status("Fresh").waitFor();
      assert.equal(await page.getByRole("link", { name: "Open chat" }).count(), 0);

      const expiring = await publish(call, 4_000);
      await refresh();
      await status("Fresh").waitFor();
      await page.getByRole("link", { name: "Open chat" }).waitFor();
      const expiredPath = scope + "/open?" + new URLSearchParams(expiring).toString();
      await status("Stale").waitFor({ timeout: 8_000 });
      assert.equal(await page.getByRole("link", { name: "Open chat" }).count(), 0);
      assert.equal((await page.goto(new URL(expiredPath, hub.url).href)).status(), 409);
      await page.goto(hub.url.href);
      assert.deepEqual(errors, []);
      assert.deepEqual(outgoing, []);

      const retired = hub.url;
      const tlsReplacements = await wrongCertificates(fixture, retired);
      hub.close();
      for (const tls of [undefined, ...tlsReplacements]) {
        let requests = 0;
        const replacement = Bun.serve({ hostname: "127.0.0.1", port: Number(retired.port), ...(tls ? { tls } : {}),
          fetch: () => { requests += 1; return Response.json({ accepted: true }); } });
        try {
          await assert.rejects(page.goto(retired.href, { timeout: 4_000 }), /ERR_|SSL|SEC_ERROR|PR_END_OF_FILE/i);
          assert.equal(requests, 0);
        } finally { await replacement.stop(true); }
      }
      await context.close();
      context = undefined;
      hub = await fixture.start();
      context = await attach();
      const restarted = await context.newPage();
      await restarted.goto(hub.url.href);
      await restarted.locator("#read-status").getByText("Stale", { exact: true }).waitFor();
      await restarted.getByRole("heading", { name: "Cookie wait" }).waitFor();
      assert.equal(await restarted.getByRole("link", { name: "Open chat" }).count(), 0);
      await restarted.screenshot({ path: join(captures, `${engine}-restarted.png`), fullPage: true });
      console.log(`${engine} ${viewport.width}×${viewport.height}: private hub journey passed`);
    } finally {
      await context?.close();
      hub?.close();
      proxy.close();
      await fixture.close();
    }
  }
}
