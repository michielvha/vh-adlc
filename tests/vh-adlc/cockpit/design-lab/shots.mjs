// Screenshots and checks for the lab: console errors, horizontal overflow,
// layout shift across a loading-to-loaded update and live ticks, focus survival.
// Usage: node shots.mjs [base-url] [out-dir]
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const playwright = require(process.env.COCKPIT_PLAYWRIGHT_CORE || "playwright");
const base = (process.argv[2] ?? "http://127.0.0.1:8979") + "/tests/vh-adlc/cockpit/design-lab/";
const out = process.argv[3] ?? "/tmp/cockpit-lab-shots";
const variants = ["d", "a", "b", "c", "current"];
const engines = (process.env.COCKPIT_ENGINES ?? "chromium,firefox").split(",");
const states = ["busy", "working", "empty", "codex", "fixture", "loading", "mismatch", "expired", "unbound"];
await mkdir(out, { recursive: true });

const problems = [];
for (const engine of engines) {
const browser = await playwright[engine].launch();
const tag = engine === "chromium" ? "" : `${engine}-`;
try {
  for (const variant of variants) {
    for (const theme of ["dark", "light"]) {
      for (const width of [320, 420, 960]) {
        const page = await browser.newPage({ viewport: { width, height: 700 }, locale: "en-US", timezoneId: "Europe/Brussels" });
        page.on("pageerror", (error) => problems.push(`${engine} ${variant} ${theme} ${width}: ${error.message}`));
        page.on("console", (message) => { if (message.type() === "error") problems.push(`${engine} ${variant} ${theme} ${width}: ${message.text()}`); });
        for (const state of states) {
          if (width !== 420 && !["busy", "codex"].includes(state)) continue;
          await page.goto(`${base}frame.html?v=${variant}#s=${state}&t=${theme}`);
          await page.reload();
          await page.waitForSelector("html[data-ready]");
          if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
            problems.push(`${engine} ${variant} ${theme} ${width} ${state}: horizontal overflow`);
          }
          await page.screenshot({ path: join(out, `${tag}${variant}-${theme}-${width}-${state}.png`), fullPage: true });
        }
        await page.close();
      }
    }
    if (variant === "current") continue;
    // Layout shift: a pane that loads, then ticks three times on a live clock.
    const page = await browser.newPage({ viewport: { width: 420, height: 900 }, reducedMotion: "reduce" });
    await page.goto(`${base}frame.html?v=${variant}#s=loading&t=dark`);
    await page.waitForSelector("html[data-ready]");
    await page.evaluate(() => {
      window.shift = 0;
      // Firefox has no layout-shift entries; the position comparison below covers it.
      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        new PerformanceObserver((list) => { for (const entry of list.getEntries()) window.shift += entry.value; })
          .observe({ type: "layout-shift", buffered: false });
      }
    });
    await page.evaluate(() => { location.hash = "s=busy&t=dark&live=1"; });
    await page.waitForSelector("details summary, a[href^='#agent-']");
    await page.waitForTimeout(400); // shift entries arrive after the frame that caused them
    const loadShift = await page.evaluate(() => window.shift);
    await page.evaluate(() => { window.shift = 0; });
    const tops = () => page.evaluate(() => [...document.querySelectorAll("#cockpit section, #cockpit li, #cockpit .d-row")]
      .map((node) => Math.round(node.getBoundingClientRect().top * 10)).join(","));
    const before = await tops();
    await page.locator("a[href^='#agent-'], details summary").first().focus();
    const focused = await page.evaluate(() => document.activeElement.textContent);
    await page.waitForTimeout(3_300);
    const tickShift = await page.evaluate(() => window.shift);
    if (before !== await tops()) problems.push(`${engine} ${variant}: element positions moved while ticking`);
    const still = await page.evaluate(() => document.activeElement.textContent);
    console.log(`${engine} ${variant}: shift on load ${loadShift.toFixed(4)}, over three live ticks ${tickShift.toFixed(4)}, focus kept ${focused === still && still !== ""}`);
    if (tickShift > 0.001) problems.push(`${engine} ${variant}: layout shifts while ticking (${tickShift.toFixed(4)})`);
    if (focused !== still) problems.push(`${engine} ${variant}: focus lost on tick`);
    const animated = await page.evaluate(() => document.getAnimations().length);
    if (animated) problems.push(`${engine} ${variant}: ${animated} animations run with reduced motion`);
    await page.close();
  }
} finally {
  await browser.close();
}
}
console.log(problems.length ? `PROBLEMS\n${problems.join("\n")}` : "No console errors, overflow, tick shift, lost focus or reduced-motion animation.");
process.exitCode = problems.length ? 1 : 0;
