import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(new URL("../../../site/package.json", import.meta.url));
const playwright = require(process.env.COCKPIT_PLAYWRIGHT_CORE || "playwright");
const root = new URL("../../../", import.meta.url);
const fixture = "/tests/vh-adlc/cockpit/observe-browser.html";
const assets = new Map([
  [fixture, "text/html"],
  ["/tests/vh-adlc/cockpit/observe-fixture.js", "text/javascript"],
  ["/plugins/vh-adlc-cockpit/observe.js", "text/javascript"],
  ["/plugins/vh-adlc-cockpit/claude/hooks/observe.js", "text/javascript"],
  ["/plugins/vh-adlc-cockpit/panel.js", "text/javascript"],
  ["/plugins/vh-adlc-cockpit/panel.css", "text/css"],
]);
// The Codex page as the launcher serves it, with a snapshot endpoint that never
// answers, for the retry check below.
const codexPage = new Map([
  ["/codex.html", ["plugins/vh-adlc-cockpit/codex.html", "text/html"]],
  ["/codex-client.js", ["plugins/vh-adlc-cockpit/codex-client.js", "text/javascript"]],
  ["/panel.js", ["plugins/vh-adlc-cockpit/panel.js", "text/javascript"]],
  ["/panel.css", ["plugins/vh-adlc-cockpit/panel.css", "text/css"]],
  ["/observe.js", ["plugins/vh-adlc-cockpit/claude/hooks/observe.js", "text/javascript"]],
]);
let snapshotRequests = 0;
const server = createServer(async (request, response) => {
  if (request.url === "/snapshot") {
    snapshotRequests += 1;
    response.writeHead(503).end();
    return;
  }
  if (codexPage.has(request.url)) {
    const [file, type] = codexPage.get(request.url);
    response.writeHead(200, { "Content-Type": type }).end(await readFile(new URL(file, root)));
    return;
  }
  const contentType = assets.get(request.url);
  if (!contentType) {
    response.writeHead(request.url === "/favicon.ico" ? 204 : 404).end();
    return;
  }
  const path = request.url === "/plugins/vh-adlc-cockpit/observe.js"
    ? "/plugins/vh-adlc-cockpit/claude/hooks/observe.js" : request.url;
  try {
    const file = await readFile(new URL(path.slice(1), root));
    response.writeHead(200, { "Content-Type": contentType }).end(file);
  } catch (error) {
    response.writeHead(500).end(String(error));
  }
});

async function check(browser, base, engine, viewport, artifactDir) {
  const page = await browser.newPage({ viewport, locale: "en-US", timezoneId: "Europe/Brussels" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.setDefaultTimeout(10_000);
  try {
    await page.goto(base);
    const cockpit = page.getByRole("main");
    const tree = cockpit.getByRole("region", { name: "Agent tree" });
    const timeline = cockpit.getByRole("region", { name: "Timeline" });
    await tree.getByText("Waiting for permission").waitFor();
    const observed = await cockpit.innerText();
    for (const phrase of [
      "Stale · Last-turn usage · 1m 30s ago", "Estimated · Adapter estimate · 4s ago",
      "Rate limits · 4s ago", "Keep warm · Unavailable", "Compact when idle · Unavailable",
      "Session Cockpit policy checks · 1s ago",
      "30,592 tokens", "0 tokens", "Activity is stale.",
    ]) assert.ok(observed.includes(phrase), `Expected panel to show "${phrase}"`);
    assert.doesNotMatch(observed, /Unrelated chat/);
    for (const state of ["Running", "Completed", "Unknown"]) {
      assert.equal(await tree.getByText(state, { exact: true }).count(), 1);
    }

    const treeBox = await tree.boundingBox();
    const timelineBox = await timeline.boundingBox();
    if (artifactDir) await page.screenshot({
      path: join(artifactDir, `${engine}-${viewport.width}.png`), fullPage: true,
    });
    const positions = JSON.stringify({ treeBox, timelineBox });
    if (viewport.width < 600) {
      assert.ok(Math.abs(timelineBox.x - treeBox.x) < 0.5, positions);
      assert.ok(timelineBox.y >= treeBox.y + treeBox.height - 0.5, positions);
    } else {
      assert.ok(Math.abs(timelineBox.y - treeBox.y) < 0.5, positions);
      assert.ok(timelineBox.x > treeBox.x + treeBox.width, positions);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // Side by side the timeline hides its names, so each span must sit in the
    // row of the agent it belongs to.
    const rows = await page.evaluate(() => {
      const read = (selector) => [...document.querySelectorAll(selector)]
        .map((node) => [node.dataset.key, Math.round(node.getBoundingClientRect().top)]);
      return { tree: read(".tree > li"), timeline: read(".timeline > li") };
    });
    assert.deepEqual(rows.tree.map(([key]) => key), ["review", "verify", "inspect", "unknown"]);
    assert.deepEqual(rows.timeline.map(([key]) => key), rows.tree.map(([key]) => key));
    // Indentation alone does not tell a screen reader whose child an agent is.
    assert.equal(await tree.getByText("Child of Review changes", { exact: true }).count(), 1);
    if (viewport.width >= 600) assert.deepEqual(rows.timeline, rows.tree);

    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "switch");
    await page.keyboard.press("Enter");
    await cockpit.getByRole("status").getByText(/active chat changed/).waitFor();
    assert.doesNotMatch(await cockpit.innerText(), /chat-a|Model A|Review changes|30,592|Session Cockpit policy checks/);
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "reconnect");
    await page.keyboard.press("Enter");
    await cockpit.getByText("Model B").waitFor();
    assert.match(await cockpit.innerText(), /No confirmed child agents/);
    assert.match(await cockpit.innerText(), /5-hour window · 12.5% used/);
    assert.match(await cockpit.innerText(), /Host cache event/);
    assert.doesNotMatch(await cockpit.innerText(), /Estimated|Model A|Review changes|Unrelated chat/);
    await page.getByRole("button", { name: "Expire connection" }).click();
    await cockpit.getByRole("status").getByText(/connection expired/).waitFor();
    assert.doesNotMatch(await cockpit.innerText(), /Model B|12.5% used/);
    assert.deepEqual(errors, []);
    console.log(`${engine} ${viewport.width}×${viewport.height}: Observe, switch, reconnect, expiry and layout passed`);
  } finally {
    await page.close();
  }
}

// A new snapshot updates the pane in place: the focused link and the layout
// stay where they were. Runs on its own page so the keyboard journey above
// starts from an untouched document.
async function checkInPlace(browser, base, engine, viewport, artifactDir) {
  const page = await browser.newPage({ viewport, locale: "en-US", timezoneId: "Europe/Brussels", colorScheme: "dark" });
  try {
    await page.goto(base);
    const cockpit = page.getByRole("main");
    await cockpit.getByText("Session Cockpit policy checks · 1s ago").waitFor();
    const kept = await page.evaluate(() => {
      const link = document.querySelector("#cockpit button[data-target]");
      const tops = () => [...document.querySelectorAll("#cockpit section, #cockpit li")]
        .map((node) => Math.round(node.getBoundingClientRect().top)).join();
      link.focus();
      const before = tops();
      document.querySelector("#refresh").dispatchEvent(new Event("click"));
      return { focused: document.activeElement === link, still: before === tops() };
    });
    assert.deepEqual(kept, { focused: true, still: true });
    await cockpit.getByText("Session Cockpit policy checks · 2s ago").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    // The Codex pane keeps its read credential in the URL fragment. Going from
    // a card to its agent must leave the fragment alone and focus the row.
    await page.evaluate(() => { history.replaceState(null, "", "#read=fixture-credential"); });
    await cockpit.getByRole("button", { name: "Verify fixtures is waiting for permission" }).click();
    assert.deepEqual(await page.evaluate(() => [location.hash, document.activeElement?.id]),
      ["#read=fixture-credential", "agent-verify"]);
    if (artifactDir) await page.screenshot({ path: join(artifactDir, `${engine}-${viewport.width}-dark.png`), fullPage: true });

    // Readings that are old or estimated are never summarised as plain fact,
    // a row built from two readings names both sources, a reset on another day
    // carries its date, a pinned pane says whose request it is, and a card
    // keeps its node and focus when the card above it leaves.
    const probe = await page.evaluate(async () => {
      const { observeSession } = await import("/plugins/vh-adlc-cockpit/claude/hooks/observe.js");
      const { renderObserve } = await import("/plugins/vh-adlc-cockpit/panel.js");
      const { child, now, reading, selection, snapshot } = await import("/tests/vh-adlc/cockpit/observe-fixture.js");
      const scratch = document.createElement("main");
      scratch.className = "cockpit";
      document.body.append(scratch);
      const draw = (data, options) => renderObserve(scratch, observeSession(selection(), data, now), { now, ...options });
      const text = (selector) => scratch.querySelector(selector)?.innerText ?? "";
      const context = () => [...scratch.querySelectorAll(".reading")].find((row) => row.querySelector("dt").innerText === "Context").innerText;

      const old = snapshot(selection());
      old.telemetry.activity = reading("running", { source: "At launch", observedAt: now - 300_000 });
      old.telemetry.contextUsed = reading(120_000);
      old.telemetry.contextCapacity = reading(128_000, { source: "Model table", observedAt: now - 120_000, estimated: true });
      old.telemetry.cacheExpiry = reading(now + 60_000, { source: "Adapter estimate", estimated: true });
      old.telemetry.planWindows = reading([{ name: "7-day window", usedPercent: 41, resetAt: now + 3 * 86_400_000 }]);
      old.children = [];
      draw(old);
      const stale = { headline: text("h1"), context: context(), attention: text(".attention"), pane: scratch.innerText };

      const current = snapshot(selection());
      current.telemetry.contextUsed = reading(120_000);
      current.telemetry.cacheExpiry = reading(now + 60_000, { source: "Adapter estimate", estimated: true });
      current.children = [
        child("first", { name: "First request", state: "waiting-permission" }),
        child("second", { name: "Second request", state: "waiting-permission" }),
      ];
      draw(current, { pinned: true });
      const pinned = { headline: text("h1"), attention: text(".attention"), policy: text(".policy-region") };
      const second = [...scratch.querySelectorAll(".card button")][1];
      second.focus();
      current.children[0] = child("first", { name: "First request" });
      draw(current, { pinned: true });
      const keyed = { focused: document.activeElement === second, label: document.activeElement?.innerText };
      scratch.remove();

      // Rows that could share a key must not pile up over repeated snapshots,
      // and the loading placeholder must be gone once a snapshot is drawn.
      const { renderLoading } = await import("/plugins/vh-adlc-cockpit/panel.js");
      const repeat = document.createElement("main");
      repeat.className = "cockpit";
      document.body.append(repeat);
      const twins = snapshot(selection());
      twins.telemetry.planWindows = reading([
        { name: "5-hour window", usedPercent: 20, resetAt: now + 3_600_000 },
        { name: "7-day window", usedPercent: 41, resetAt: now + 3 * 86_400_000 },
      ]);
      twins.children = [
        child("twin-a", { name: "Same name", state: "waiting-permission" }),
        child("twin-b", { name: "Same name", state: "waiting-permission" }),
      ];
      renderLoading(repeat);
      const count = (selector) => repeat.querySelectorAll(selector).length;
      const plans = () => [...repeat.querySelectorAll(".reading dt")].filter((node) => node.innerText === "Plan window").length;
      const rounds = [];
      for (let round = 0; round < 3; round++) {
        renderObserve(repeat, observeSession(selection(), twins, now), { now });
        rounds.push({ skeletons: count(".skeleton"), headers: count("header"), plans: plans(), cards: count(".card"),
          tree: count(".tree > li"), sections: count("section") });
      }
      repeat.remove();
      return { stale, pinned, keyed, rounds };
    });
    const settled = { skeletons: 0, headers: 1, plans: 2, cards: 2, tree: 2, sections: 5 };
    assert.deepEqual(probe.rounds, [settled, settled, settled]);
    assert.match(probe.stale.headline, /Running · stale reading/);
    assert.match(probe.stale.context, /Used: Host telemetry · 4s ago/);
    assert.match(probe.stale.context, /Capacity: Estimated · Stale · Model table · 2m 0s ago/);
    assert.doesNotMatch(probe.stale.attention, /Context is/);
    assert.match(probe.stale.attention, /Prompt cache expires in 1m 0s \(estimated\)/);
    assert.match(probe.stale.pane, /resets Dec 15, 2026/);
    assert.match(probe.pinned.headline, /pinned chat is waiting for you/);
    assert.match(probe.pinned.attention, /Answer the request in the pinned chat\./);
    assert.match(probe.pinned.attention, /Context is 94% full/);
    // A pinned pane can sit beside another chat, so the manual route names the
    // pinned chat. An unpinned pane keeps "the active chat".
    assert.match(probe.pinned.attention, /Run \/compact in the pinned chat to summarize it manually\./);
    assert.match(probe.pinned.policy, /Run \/compact in the pinned chat to summarize it manually\./);
    assert.doesNotMatch(probe.pinned.policy, /the active chat/);
    assert.match(probe.stale.pane, /Run \/compact in the active chat to summarize it manually\./);
    assert.deepEqual(probe.keyed, { focused: true, label: "Second request is waiting for permission" });
    console.log(`${engine} ${viewport.width}×${viewport.height}: in-place update kept focus and layout in the dark theme`);
  } finally {
    await page.close();
  }
}

// A pane that never gets a first snapshot stops asking: one request, five
// retries at growing intervals (31 seconds in all), then a visible stopped
// state and no more requests. It runs on the real clock, because Firefox does
// not settle a fetch under Playwright's installed clock.
async function checkRetry(browser, origin, engine) {
  const page = await browser.newPage({ viewport: { width: 420, height: 700 } });
  try {
    snapshotRequests = 0;
    await page.goto(`${origin}/codex.html#read=fixture-credential`);
    await page.getByRole("status").getByText("Session Cockpit stopped trying to connect").waitFor({ timeout: 60_000 });
    await page.getByText("Reopen it from the chat with its deep link.").waitFor();
    assert.equal(snapshotRequests, 6, "one request and five retries");
    assert.equal(await page.locator(".skeleton").count(), 0);
    await new Promise((resolve) => setTimeout(resolve, 5_000));
    assert.equal(snapshotRequests, 6, "no request after stopping");
    console.log(`${engine}: a pane that never connects stopped after six requests`);
  } finally {
    await page.close();
  }
}

const artifactDir = process.env.COCKPIT_BROWSER_ARTIFACTS;
if (artifactDir) await mkdir(artifactDir, { recursive: true });
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
try {
  const url = `http://127.0.0.1:${server.address().port}${fixture}`;
  for (const engine of ["chromium", "firefox"]) {
    const browser = await playwright[engine].launch({ headless: true });
    try {
      for (const viewport of [{ width: 320, height: 568 }, { width: 960, height: 800 }]) {
        await check(browser, url, engine, viewport, artifactDir);
        await checkInPlace(browser, url, engine, viewport, artifactDir);
      }
      await checkRetry(browser, new URL(url).origin, engine);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
