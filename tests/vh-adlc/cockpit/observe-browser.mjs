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
const server = createServer(async (request, response) => {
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
    assert.deepEqual(rows.timeline.map(([key]) => key), rows.tree.map(([key]) => key));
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
      const link = document.querySelector("#cockpit a[href^='#agent-']");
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
    if (artifactDir) await page.screenshot({ path: join(artifactDir, `${engine}-${viewport.width}-dark.png`), fullPage: true });

    // An old activity reading never becomes an unqualified headline, and a
    // context row built from two readings names the source and age of both.
    const qualified = await page.evaluate(async () => {
      const { observeSession } = await import("/plugins/vh-adlc-cockpit/claude/hooks/observe.js");
      const { renderObserve } = await import("/plugins/vh-adlc-cockpit/panel.js");
      const { now, reading, selection, snapshot } = await import("/tests/vh-adlc/cockpit/observe-fixture.js");
      const data = snapshot(selection());
      data.telemetry.activity = reading("running", { source: "At launch", observedAt: now - 300_000 });
      data.telemetry.contextCapacity = reading(128_000, { source: "Model table", observedAt: now - 120_000, estimated: true });
      data.children = [];
      const scratch = document.createElement("main");
      scratch.className = "cockpit";
      document.body.append(scratch);
      renderObserve(scratch, observeSession(selection(), data, now), { now });
      const result = { headline: scratch.querySelector("h1").innerText, pane: scratch.innerText };
      scratch.remove();
      return result;
    });
    assert.match(qualified.headline, /Running · stale reading/);
    assert.match(qualified.pane, /Used: Host telemetry · 4s ago/);
    assert.match(qualified.pane, /Capacity: Estimated · Stale · Model table · 2m 0s ago/);
    console.log(`${engine} ${viewport.width}×${viewport.height}: in-place update kept focus and layout in the dark theme`);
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
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
