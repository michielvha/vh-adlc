import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const require = createRequire(new URL("../../../site/package.json", import.meta.url));
const { chromium } = require(process.env.COCKPIT_PLAYWRIGHT_CORE || "playwright");
const [launcher, codex, threadA, threadB] = process.argv.slice(2);
assert.ok(launcher && codex && threadA && threadB && threadA !== threadB,
  "Supply the launcher, installed Codex CLI, and two distinct disposable native thread IDs.");

const eventsDir = await mkdtemp(join(tmpdir(), "vh-cp-"));

async function post(kind, sessionId, agentId) {
  const hook = spawn(launcher, ["-events-dir", eventsDir, "record-hook"], {
    stdio: ["pipe", "ignore", "inherit"],
  });
  const closed = once(hook, "close");
  hook.stdin.end(JSON.stringify({
    hook_event_name: kind, session_id: sessionId, turn_id: "fixture-turn",
    agent_id: agentId, agent_type: "worker", model: "fixture-model",
  }));
  const [code] = await closed;
  assert.equal(code, 0);
}

async function check(browser, expected, other) {
  const page = await browser.newPage({ viewport: { width: 420, height: 730 } });
  const process = spawn(launcher, ["-codex", codex, "-events-dir", eventsDir, `codex://threads/${expected}`], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const exited = once(process, "exit");
  const output = createInterface({ input: process.stdout });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const [address] = await Promise.race([
      once(output, "line", { signal: AbortSignal.timeout(15_000) }),
      exited.then(() => { throw new Error("The read-only launcher exited before listening."); }),
    ]);
    const url = new URL(address);
    assert.equal(url.hostname, "127.0.0.1");
    await page.goto(url.href);
    await page.getByText(expected, { exact: true }).waitFor();
    assert.equal(await page.getByText(other, { exact: true }).count(), 0);
    await page.getByText("Pinned to this chat").waitFor();
    assert.equal(await page.locator(".skeleton").count(), 0, "The loading placeholder should be gone once a snapshot is drawn.");
    assert.equal(await page.locator("header").count(), 1);
    await page.getByText("Compact when idle · Unavailable").waitFor();
    await post("UserPromptSubmit", expected);
    await post("SubagentStart", expected, "fixture-child");
    await post("SubagentStart", other, "foreign-sentinel");
    const running = page.locator(".agent-label").getByText("Running", { exact: true });
    await running.waitFor();
    const childBox = await running.boundingBox();
    assert.ok(childBox.y + childBox.height <= page.viewportSize().height,
      "The running child should be visible without scrolling the embedded pane.");
    assert.equal(await page.getByText(/sentinel/).count(), 0);
    await post("PermissionRequest", expected, "fixture-child");
    await page.locator(".agent-label").getByText("Waiting for permission", { exact: true }).waitFor();
    // Going from the attention card to its agent must keep the read credential
    // in the URL fragment, or the reload below would lose the pane.
    await page.locator(".card button").click();
    assert.equal(page.url(), url.href);
    assert.match(await page.evaluate(() => document.activeElement?.id ?? ""), /^agent-/);
    await page.reload();
    await page.getByText(expected, { exact: true }).waitFor();
    await page.locator(".agent-label").getByText("Waiting for permission", { exact: true }).waitFor();
    await post("SubagentStop", expected, "fixture-child");
    await page.locator(".agent-label").getByText("Completed", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    output.close();
    process.kill("SIGINT");
    await exited;
  }
}

let browser;
try {
  browser = await chromium.launch({ headless: true });
  await check(browser, threadA, threadB);
  await check(browser, threadB, threadA);
  console.log("App Server verified both disposable bindings. Chromium rendered injected hook activity and preserved it on reload.");
} finally {
  await browser?.close();
  await rm(eventsDir, { recursive: true, force: true });
}
