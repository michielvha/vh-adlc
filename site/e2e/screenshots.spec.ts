import { test } from '@playwright/test';

// Review captures at deviceScaleFactor 2. Runs only when SCREENSHOT_DIR is set.
const dir = process.env.SCREENSHOT_DIR;

test.describe('review captures', () => {
  test.skip(!dir, 'set SCREENSHOT_DIR to capture');
  test.use({ deviceScaleFactor: 2 });

  test('landing and docs', async ({ page, browserName }, info) => {
    const name = (part: string) => `${dir}/${info.project.name}-${part}.png`;
    await page.goto('/');
    await page.waitForTimeout(400);
    await page.screenshot({ path: name('landing-hero') });
    const pinned = await page.locator('.hero-track').getAttribute('data-mode') === 'pinned';
    if (pinned) {
      const run = await page.locator('.hero-track').evaluate((element: HTMLElement) => element.offsetHeight - window.innerHeight);
      await page.evaluate(top => { window.scrollTo(0, top); }, run * 0.5);
      await page.waitForTimeout(300);
      await page.screenshot({ path: name('landing-midpoint') });
      await page.evaluate(top => { window.scrollTo(0, top); }, run);
      await page.waitForTimeout(300);
      await page.screenshot({ path: name('landing-open') });
    } else {
      await page.locator('.nb-stage').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.screenshot({ path: name('landing-notebook') });
    }
    await page.screenshot({ path: name('landing-full'), fullPage: true });
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.evaluate(() => { localStorage.removeItem('vh-adlc-theme'); });
      await page.goto('/docs');
      await page.waitForTimeout(400);
      await page.screenshot({ path: name(`docs-index-${scheme}`) });
      await page.goto('/docs/get-started/first-feature');
      await page.waitForTimeout(400);
      await page.screenshot({ path: name(`docs-page-${scheme}`) });
    }
    void browserName;
  });

  test('reduced motion', async ({ browser }, info) => {
    const context = await browser.newContext({ ...info.project.use, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('.nb-stage').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/${info.project.name}-reduced-motion.png` });
    await context.close();
  });
});
