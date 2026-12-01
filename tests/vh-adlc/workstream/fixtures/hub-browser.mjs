import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createConnection, createServer } from "node:net";
import { once } from "node:events";
import { binding, browserProfile, makeFixture, owner, publish, repository, scope, wrongCertificates } from "./private-hub.mjs";

function prepareMarkdown() {
  const markdown = `## Sub-sessions
| Feature | Worktree (Mac) | Branch | Local session | State | Next step |
| --- | --- | --- | --- | --- | --- |
| #163 Cookie wait | feature | prototype/cookie | cookie | done, archived | Draft PR #163 |

## Open decisions
- **Cookie wait (#163).**
  Target: PR #163 at 9d51f135.
  Choose a path for the wait.
  A: Keep the test.
    Authorization: Update docs.
    **Reply in "Worker":** "cookie:  keep".
  B: Park the work.
    **Reply in "Orchestrator":** "cookie:  park".
  **Recommendation:** A.
- **Foreign target.** Target: [PR #163](https://github.com/example/other/pull/163) at deadbeef.
- **Evidence only.** Review [the evidence](https://github.com/example/dashboard-fixture/pull/313).

## Reports
- 2026-11-25: [PR #201](https://github.com/example/dashboard-fixture/pull/201#event-42) was merged into main after the checks passed. PR #207 remains open.
- 2026-11-26: PR #204 was merged. Delivered PR #202 to the workstream.
- 2026-11-27: The owner merged PR #203; correction: it was merged only in the dry run and remains open.
`;
  const scripts = process.env.WORKSTREAM_INSTALLED_SCRIPTS ?? join(import.meta.dir, "../../../../plugins/vh-adlc/scripts/workstream");
  const references = [{ kind: "pull-request", number: 163, state: "open" }, { kind: "pull-request", number: 313, state: "open" }];
  const result = Bun.spawnSync([process.execPath, join(scripts, "cli.ts"), "hub", "prepare", "--markdown-observations",
    "--workspace", binding.workspaceId, "--workstream", binding.workstreamId, "--source", binding.source,
    "--ledger-url", repository + "/issues/179", "--observed-at", new Date().toISOString()],
  { stdin: new Blob([JSON.stringify({ repository, markdown, references })]), stdout: "pipe", stderr: "pipe" });
  assert.equal(result.exitCode, 0, result.stderr.toString());
  return JSON.parse(result.stdout.toString()).report;
}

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
          executablePath,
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
      const lastRead = () => page.locator("#read-status time").getAttribute("datetime");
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
      const { queueFacts, queueFactsVersion } = await call("meta");
      assert.equal(queueFacts, true);
      assert.equal(queueFactsVersion, 2);
      let pairing = await publish(call, 120_000);
      await refresh();
      await status("Fresh").waitFor();
      assert.equal(await page.locator("img").count(), 0);
      assert.match(await page.locator("#built-outcomes").innerText(), /First delivered patch/);
      assert.equal(await page.locator("#built-outcomes time").getAttribute("datetime"), "2026-11-26");
      assert.match(await page.locator("#unlinked-decisions").innerText(), /Schedule decision/);
      assert.match(await page.locator("#read-status").innerText(), /Last read/);
      assert.match(await page.locator("#history-coverage").innerText(), /2026-11-25T01:00:00.000Z.*2026-11-27T23:10:00.000Z/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.locator('[data-session="archived"], [data-session="legacy-archive"]').count(), 0);
      assert.deepEqual(await page.locator("#overview .metric dd").allTextContents(), ["3", "0", "1", "2"]);
      assert.equal(await page.locator('[data-session="finished"]').count(), 1);
      const next = page.locator('[data-session="worker"] .fact').filter({ hasText: "Next step" });
      assert.deepEqual(await next.locator("a").evaluateAll((anchors) => anchors.map(({ href, textContent }) => [href, textContent])),
        [[repository + "/commit/cafebabe", "cafebabe"]]);
      assert.match(await next.textContent(), /deadline and deadbeef as text/);
      const delivery = page.locator("#built-outcomes");
      assert.equal(await delivery.getByRole("link", { name: /Draft pull request.*PR #163/ }).getAttribute("href"), repository + "/pull/163");
      assert.equal(await delivery.getByRole("link", { name: /Closed issue.*#40/ }).getAttribute("href"), repository + "/issues/40");
      assert.equal(await delivery.getByRole("link", { name: /9d51f135/ }).getAttribute("href"), repository + "/commit/9d51f135");
      assert.equal(await delivery.locator('a[href*="example.invalid"]').count(), 0);
      assert.equal(await delivery.locator('a[href$="/issues/999999"]').count(), 0);
      assert.equal(await delivery.getByRole("link", { name: /Draft pull request.*issue #163/i }).getAttribute("href"),
        repository + "/pull/163");
      assert.match(await delivery.innerText(), /#999999/);
      const explicitIssue = delivery.getByRole("link", { name: /Explicit issue/ });
      assert.equal(await explicitIssue.getAttribute("href"), repository + "/issues/163");
      assert.match(await explicitIssue.locator(".reference-icon").getAttribute("aria-label"), /not recorded/i);
      assert.equal(await page.locator("#unlinked-decisions").getByRole("link", { name: /PR #164/ }).getAttribute("href"),
        repository + "/pull/164");
      assert.equal(await page.locator("#unlinked-decisions").getByRole("link", { name: "deadbeef" }).getAttribute("href"),
        repository + "/commit/deadbeef");
      assert.equal(await page.locator("#unlinked-decisions").getByRole("link", { name: /Merge 165/ }).getAttribute("href"),
        repository + "/pull/165");
      assert.equal(await page.locator("#unlinked-decisions").getByRole("link", { name: "abcdefa" }).getAttribute("href"),
        repository + "/commit/abcdefa");
      await snapshot("populated");
      await page.getByRole("button", { name: "Finished", exact: true }).click();
      assert.deepEqual(await page.locator(".session-name strong").allTextContents(), ["Finished worker"]);
      await page.getByRole("button", { name: "Archived", exact: true }).click();
      assert.deepEqual(await page.locator(".session-name strong").allTextContents(), ["Archived worker #40", "Older archived worker"]);
      await snapshot("archived");
      const filter = page.getByRole("button", { name: "Needs you" });
      await filter.focus();
      await page.keyboard.press("Enter");
      assert.deepEqual(await page.locator("[data-hub-question] h3").allTextContents(), ["Cookie wait", "Unassigned question"]);
      assert.equal(await page.locator(".session:visible").count(), 0);
      await page.getByText("Recommended", { exact: true }).waitFor();
      assert.match(await page.locator('[data-hub-question="cookie"]').innerText(),
        /Narrow keeps the longer wait documented while leaving the test in place/);
      assert.equal(await page.locator('[data-hub-question="cookie"] .choice-row').nth(1).locator("code").innerText(), "cookie:  park");
      await snapshot("needs-you");
      assert.equal(native.length, 0);

      const { storeId, grantId, revision } = pairing;
      const codex = await call("pair", { storeId, grantId, revision, requestId: crypto.randomUUID(), questionId: "unknown",
        expectedPairingId: null, pairingProtocol: 2, provider: "codex", url: "codex://threads/5ede960b-9e83-4919-9b47-04bc3d919af8" });
      const links = page.getByRole("link", { name: "Open chat" });
      const destinations = () => links.evaluateAll(items => items.map(link => link.getAttribute("href")));
      await refresh();
      await links.nth(1).waitFor();
      const originalDestinations = await destinations();
      await page.evaluate(() => {
        window.resumeSignals = 0;
        for (const type of ["focus", "pageshow"]) window.addEventListener(type, () => window.resumeSignals++);
        document.addEventListener("visibilitychange", () => window.resumeSignals++);
      });
      const viewRoute = "**" + scope + "/view";
      await page.route(viewRoute, route => route.abort("internetdisconnected"));
      await status("Stale").waitFor({ timeout: 22_000 });
      assert.equal(await links.count(), 0);
      await page.unroute(viewRoute);
      await status("Fresh").waitFor({ timeout: 22_000 });
      assert.deepEqual(await destinations(), originalDestinations);
      assert.equal(await page.evaluate(() => window.resumeSignals), 0);
      assert.equal((await call("meta")).revision, revision);
      await call("unpair", { storeId, grantId, revision, requestId: crypto.randomUUID(), questionId: "unknown",
        expectedPairingId: codex.pairingId, pairingProtocol: 2 });

      await page.evaluate(view => {
        const fetchView = window.fetch;
        const wallClock = Date.now;
        window.heldView = { reads: [], wallClock, restore: () => { window.fetch = fetchView; Date.now = wallClock; } };
        window.fetch = async (target, options) => {
          const response = await fetchView(target, options);
          if (target !== view || !response.ok) return response;
          const body = await response.clone().json();
          await new Promise((release, fail) => window.heldView.reads.push({ body, release, fail }));
          return response;
        };
      }, scope + "/view");
      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length === 1);
      const heldFresh = await page.evaluate(() => window.heldView.reads[0].body);
      assert.equal(heldFresh.state, "fresh");
      assert.ok(heldFresh.remainingMs > 0);
      await page.evaluate(remaining => {
        Date.now = () => window.heldView.wallClock() + remaining + 1000;
        window.heldView.reads[0].release();
      }, heldFresh.remainingMs);
      await status("Stale").waitFor();
      assert.equal(await links.count(), 0);
      await page.evaluate(() => { Date.now = window.heldView.wallClock; });
      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 2);
      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 3);
      const retainedRead = await lastRead();
      await page.waitForFunction(previous => Date.now() > Date.parse(previous), retainedRead);
      await page.evaluate(async () => {
        window.heldView.reads[1].release();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await status("Stale").waitFor();
      assert.equal(await links.count(), 0);
      assert.equal(await lastRead(), retainedRead);
      await page.evaluate(() => window.heldView.reads[2].release());
      await status("Fresh").waitFor();
      assert.deepEqual(await destinations(), [originalDestinations[0]]);

      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 4);
      const replacement = await call("pair", { storeId, grantId, revision, requestId: crypto.randomUUID(), questionId: pairing.questionId,
        expectedPairingId: pairing.pairingId, pairingProtocol: 2, url: destination });
      pairing = { ...pairing, pairingId: replacement.pairingId };
      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 5);
      await page.evaluate(() => window.heldView.reads[4].release());
      await links.waitFor();
      const replacedDestinations = await destinations();
      const replacementRead = await lastRead();
      assert.equal(new URL(replacedDestinations[0], hub.url).searchParams.get("pairingId"), pairing.pairingId);
      await page.waitForFunction(previous => Date.now() > Date.parse(previous), replacementRead);
      await page.evaluate(async () => {
        window.heldView.reads[3].release();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      assert.deepEqual(await destinations(), replacedDestinations);
      assert.equal(await status("Fresh").count(), 1);
      assert.equal(await lastRead(), replacementRead);

      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 6);
      await refresh();
      await page.waitForFunction(() => window.heldView.reads.length >= 7);
      await page.evaluate(() => window.heldView.reads[6].release());
      await links.waitFor();
      const lastSuccessfulRead = await lastRead();
      await page.waitForFunction(previous => Date.now() > Date.parse(previous), lastSuccessfulRead);
      await page.evaluate(async () => {
        window.heldView.reads[5].fail(new Error("Late diagnostic failure"));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      assert.deepEqual(await destinations(), replacedDestinations);
      assert.equal(await status("Fresh").count(), 1);
      assert.equal(await lastRead(), lastSuccessfulRead);
      await page.evaluate(() => {
        const { remainingMs } = window.heldView.reads[6].body;
        Date.now = () => window.heldView.wallClock() + remainingMs + 1000;
      });
      await page.waitForFunction(() => window.heldView.reads.length >= 8, undefined, { timeout: 22_000 });
      await status("Stale").waitFor();
      await page.getByRole("heading", { name: "Cookie wait" }).waitFor();
      assert.equal(await links.count(), 0);
      await page.evaluate(() => {
        window.heldView.restore();
        window.heldView.reads[7].release();
      });
      await status("Fresh").waitFor();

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

      await link.focus();
      await call("unpair", { ...pairing, expectedPairingId: pairing.pairingId, pairingProtocol: 2, requestId: crypto.randomUUID() });
      await refresh();
      await page.waitForFunction(() => document.activeElement?.id === "sessions-title");
      const refused = await page.goto(new URL(old, hub.url).href);
      assert.equal(refused.status(), 409);
      assert.equal(native.length, 1);
      await page.goto(hub.url.href);
      await status("Fresh").waitFor();
      assert.equal(await page.getByRole("link", { name: "Open chat" }).count(), 0);

      const deliveryEvidence = page.locator('#built-outcomes a[href$="/pull/1"]');
      await deliveryEvidence.focus();
      const markdown = prepareMarkdown();
      await publish(call, 120_000, { deliveries: markdown.deliveries, references: markdown.references,
        referenceRepository: markdown.referenceRepository, sessions: markdown.sessions,
        questions: [{ ...markdown.questions[0], id: "cookie" }, markdown.questions[1],
          { ...markdown.questions[2], reason: "Read the recorded evidence." }] });
      await refresh();
      await deliveryEvidence.waitFor({ state: "detached" });
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sessions-title");
      assert.deepEqual(await page.locator("#built-outcomes .outcome-meta a").evaluateAll((links) => links.map((link) => link.href)),
        [repository + "/pull/202", repository + "/pull/204", repository + "/pull/201#event-42"]);
      assert.deepEqual(await page.locator("#built-outcomes li strong").allTextContents(),
        ["PR #202 delivered", "PR #204 merged", "PR #201 merged"]);
      const foreignTarget = page.locator('[data-hub-question="question-2"] .question-facts dd').first();
      assert.equal(await foreignTarget.innerText(), "PR #163");
      assert.equal(await foreignTarget.locator("a").count(), 0);
      const foreignRevision = page.locator('[data-hub-question="question-2"] .question-facts dd').nth(1);
      assert.equal(await foreignRevision.innerText(), "deadbeef");
      assert.equal(await foreignRevision.locator("a").count(), 0);
      const sourceOnly = page.locator('[data-hub-question="question-3"]').getByRole("link", { name: /Source/ });
      assert.equal(await sourceOnly.getAttribute("href"), repository + "/pull/313");
      assert.equal(await sourceOnly.locator(".reference-icon").getAttribute("aria-label"), "Open pull request");
      const recordedQuestion = page.locator('[data-hub-question="cookie"]');
      assert.deepEqual(await recordedQuestion.locator(".question-facts dd").allTextContents(), ["PR #163", "9d51f135", "Per choice"]);
      assert.equal(await recordedQuestion.getByRole("link", { name: /Open pull request.*PR #163/ }).getAttribute("href"),
        repository + "/pull/163");
      assert.deepEqual(await recordedQuestion.locator(".choice-heading strong").allTextContents(), ["A", "B"]);
      assert.deepEqual(await recordedQuestion.locator("code").evaluateAll((replies) => replies.map((reply) => reply.innerText)),
        ["cookie:  keep", "cookie:  park"]);
      assert.deepEqual(await recordedQuestion.locator(".choice-channel").allTextContents(), ["Reply in Worker", "Reply in Orchestrator"]);
      assert.match(await recordedQuestion.locator(".recommended-option").innerText(), /^A\s+Recommended\b/);
      assert.equal(await recordedQuestion.locator(".option-authority").innerText(), "Allows Update docs");
      assert.equal(await page.locator(".session").count(), 0);
      await page.getByRole("button", { name: "Needs you" }).click();
      await recordedQuestion.waitFor({ state: "visible" });

      await page.getByRole("button", { name: "Archived", exact: true }).click();
      const sessionSummary = page.locator(".session summary").first();
      await sessionSummary.focus();
      const previousSession = markdown.sessions[0];
      await publish(call, 120_000, {
        referenceRepository: undefined, references: markdown.references,
        sessions: [{ ...previousSession, name: "Different session #163", state: "done", archived: true }],
        questions: [{ ...markdown.questions[0], id: "cookie", channel: "Fallback",
          options: markdown.questions[0].options.map((option, index) => ({...option, replyChannel: index === 1 ? undefined : "Worker"})) }],
      });
      await refresh();
      await page.locator(".session-name strong").filter({ hasText: "Different session #163" }).waitFor();
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sessions-title");
      assert.equal(await sessionSummary.locator("a").count(), 0);
      assert.equal(await page.locator('#built-outcomes a[href$="/pull/1"]').count(), 1);
      assert.equal(await page.locator('#built-outcomes a[href$="/pull/163"], #built-outcomes a[href*="/commit/"]').count(), 0);
      await page.getByRole("button", { name: "Needs you" }).click();
      assert.deepEqual(await recordedQuestion.locator(".choice-channel").allTextContents(), ["Reply in Worker", "Reply in Fallback"]);

      const expiring = await publish(call, 4_000);
      await refresh();
      await status("Fresh").waitFor();
      await page.getByRole("link", { name: "Open chat" }).waitFor();
      await link.focus();
      const expiredPath = scope + "/open?" + new URLSearchParams(expiring).toString();
      await status("Stale").waitFor({ timeout: 8_000 });
      assert.equal(await page.evaluate(() => document.activeElement?.id), "sessions-title");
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
        const probe = await context.newPage();
        try {
          await assert.rejects(probe.goto(retired.href, { timeout: 4_000 }), /ERR_|SSL|SEC_ERROR|PR_END_OF_FILE/i);
          assert.equal(requests, 0);
        } finally {
          await probe.close();
          await replacement.stop(true);
        }
      }
      await context.close();
      context = undefined;
      hub = await fixture.start();
      context = await attach();
      const restarted = await context.newPage();
      await restarted.goto(hub.url.href);
      await restarted.locator("#read-status").getByText("Stale", { exact: true }).waitFor();
      await restarted.getByRole("heading", { name: "Cookie wait" }).waitFor();
      assert.equal(await restarted.locator("#built-outcomes time").getAttribute("datetime"), "2026-11-26");
      assert.match(await restarted.locator("#history-coverage").innerText(), /2026-11-25T01:00:00.000Z.*2026-11-27T23:10:00.000Z/);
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
