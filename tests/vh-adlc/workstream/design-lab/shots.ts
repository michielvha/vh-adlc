// Screenshots and checks for the design lab.
//
//   bun tests/vh-adlc/workstream/design-lab/shots.ts <playwright-core entry> <base url> <output directory> [quick]
//
// For every design it captures both themes at phone, laptop and wide sizes, and
// checks WCAG AA contrast of every text node, horizontal overflow, layout shift
// after the first paint, visible focus, console errors and reduced motion.
import { mkdir } from "node:fs/promises";

const [entry, base, out, mode] = Bun.argv.slice(2);
if (!entry || !base || !out) throw new Error("Pass a playwright-core entry point, the lab URL and an output directory");
const { chromium } = await import(entry);
await mkdir(out, { recursive: true });

const sizes = { phone: { width: 390, height: 844 }, laptop: { width: 1366, height: 800 }, wide: { width: 1920, height: 1080 } };
const designs = (process.env.DESIGNS ?? "d,a,b,c").split(",");
const states = ["busy", "demo", "rehearsal-2", "quiet", "empty", "legacy", "stale", "error"];
const problems: string[] = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

// Runs in the page: contrast of each text node against the nearest solid background.
function audit() {
  const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
  const luminance = ([r, g, b]: number[]) => [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, c, index) => sum + c * [0.2126, 0.7152, 0.0722][index], 0);
  const failures = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement!;
    if (!node.textContent?.trim() || parent.closest(".sr, .lab-bar, script, style, [hidden], dialog:not([open])")) continue;
    const style = getComputedStyle(parent);
    if (style.visibility === "hidden" || style.display === "none" || !parent.getClientRects().length || parseFloat(style.fontSize) === 0) continue;
    let ground: number[] | undefined;
    for (let element: Element | null = parent; element && !ground; element = element.parentElement) {
      const [r, g, b, a = 1] = parse(getComputedStyle(element).backgroundColor);
      if (a === 1) ground = [r, g, b];
    }
    const [l1, l2] = [luminance(parse(style.color)), luminance(ground ?? [255, 255, 255])].sort((a, b) => b - a);
    const ratio = (l1 + 0.05) / (l2 + 0.05);
    const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) failures.add(`${ratio.toFixed(2)} "${node.textContent.trim().slice(0, 30)}" in .${parent.className}`);
  }
  return {
    contrast: [...failures],
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    small: [...document.querySelectorAll<HTMLElement>("main button, main a, main summary")]
      .filter((control) => control.getClientRects().length && (control.getBoundingClientRect().height < 24 || control.getBoundingClientRect().width < 24))
      .map((control) => control.className + " " + control.textContent?.trim().slice(0, 20)),
  };
}

async function open(design: string, scenario: string, theme: string, size: keyof typeof sizes, options: Record<string, unknown> = {}) {
  const context = await browser.newContext({ viewport: sizes[size], colorScheme: theme, ...options });
  const page = await context.newPage();
  const label = `${design}-${scenario}-${theme}-${size}`;
  page.on("console", (message: { type(): string; text(): string }) => { if (message.type() === "error" && !/503/.test(message.text())) problems.push(`${label}: console ${message.text()}`); });
  page.on("pageerror", (error: Error) => problems.push(`${label}: ${error.message}`));
  await page.addInitScript(() => {
    (window as unknown as { shifts: number }).shifts = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!entry.hadRecentInput) (window as unknown as { shifts: number }).shifts += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(`${base}/${design}?scenario=${scenario}`);
  return { context, page, label };
}

async function settle(page: { waitForSelector(selector: string, options?: object): Promise<unknown>; waitForTimeout(ms: number): Promise<void> }) {
  await page.waitForSelector('#view[aria-busy="false"]', { timeout: 20_000 });
  await page.waitForTimeout(250);
}

for (const design of designs) {
  for (const theme of ["light", "dark"]) {
    for (const size of Object.keys(sizes) as (keyof typeof sizes)[]) {
      for (const scenario of mode === "quick" ? ["busy"] : states) {
        if (mode !== "quick" && scenario !== "busy" && size === "wide") continue;
        const { context, page, label } = await open(design, scenario, theme, size);
        await settle(page);
        const result = await page.evaluate(audit);
        for (const failure of result.contrast) problems.push(`${label}: contrast ${failure}`);
        for (const control of result.small) problems.push(`${label}: target under 24px ${control}`);
        if (result.overflow) problems.push(`${label}: page scrolls sideways`);
        const shifts = await page.evaluate(() => (window as unknown as { shifts: number }).shifts);
        if (shifts > 0.02) problems.push(`${label}: layout shift ${shifts.toFixed(3)}`);
        await page.screenshot({ path: `${out}/${label}.png`, fullPage: true });
        await context.close();
      }
    }
  }

  // Loading: the skeleton, then the report, with no shift of anything that stays on the page.
  const loading = await open(design, "loading", "light", "laptop");
  await loading.page.waitForSelector(".skeleton");
  await loading.page.screenshot({ path: `${out}/${design}-loading-light-laptop.png` });
  await settle(loading.page);
  const loadShift = await loading.page.evaluate(() => (window as unknown as { shifts: number }).shifts);
  if (loadShift > 0.02) problems.push(`${design}: layout shift ${loadShift.toFixed(3)} when the report arrives`);
  await loading.context.close();

  // Keyboard: every stop shows a focus ring, and the first stop is the skip link.
  const keys = await open(design, "busy", "dark", "laptop", { reducedMotion: "reduce" });
  await settle(keys.page);
  const animated = await keys.page.evaluate(() => document.getAnimations().length);
  if (animated) problems.push(`${design}: ${animated} animations run with reduced motion`);
  for (let stop = 0; stop < 14; stop++) {
    await keys.page.keyboard.press("Tab");
    const focus = await keys.page.evaluate(() => {
      const active = document.activeElement as HTMLElement;
      const style = getComputedStyle(active);
      return { name: active.className || active.tagName, ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2 };
    });
    if (stop === 0 && focus.name !== "skip") problems.push(`${design}: first tab stop is ${focus.name}`);
    if (!focus.ring) problems.push(`${design}: no focus ring on ${focus.name}`);
    if (stop === 8) await keys.page.screenshot({ path: `${out}/${design}-focus-dark-laptop.png` });
  }
  await keys.context.close();
}

await browser.close();
console.log(problems.length ? problems.join("\n") : "No problems found.");
process.exit(problems.length ? 1 : 0);
