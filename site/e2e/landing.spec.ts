import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, lidOpening, watchPage } from './helpers';

test.describe('landing page', () => {
  test('renders the hero, sections and footer without errors', async ({ page }) => {
    const watch = watchPage(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /From first question to reviewed pull request/ })).toBeVisible();
    await expect(page.locator('[data-field] canvas.field-leds').first()).toBeAttached();
    for (const name of [/One document, four statuses/, /What the binary checks/, /More than features/, /Take one feature from spec to pull request/]) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeAttached();
    }
    await expect(page.getByText('Sample session in an example repository. Output is abridged.').first()).toBeAttached();
    await expectNoHorizontalOverflow(page);
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Compatibility' })).toBeAttached();
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await expectNoHorizontalOverflow(page);
    watch.expectClean();
  });

  test('renders the original Content Intelligence MacBook photo and key crops', async ({ page }) => {
    await page.goto('/');
    const deck = page.locator('.nb-deck');
    await expect(deck).toHaveJSProperty('naturalWidth', 1912);
    await expect(deck).toHaveJSProperty('naturalHeight', 823);
    const url = await deck.evaluate((image: HTMLImageElement) => image.currentSrc);
    const response = await page.request.get(url);
    expect(response.ok()).toBe(true);
    expect(createHash('sha256').update(await response.body()).digest('hex'))
      .toBe('fa587702a8fe734074543542b44678cf8c913e9c7739adf5cbdead03380f34b8');
    await expect(page.locator('.nb-key').first()).toHaveCSS('background-image', `url("${url}")`);
  });

  test('the motion switch pauses and resumes the background', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Pause background motion' });
    await toggle.click();
    await expect(page.getByRole('button', { name: 'Resume background motion' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Resume background motion' }).click();
    await expect(page.getByRole('button', { name: 'Pause background motion' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('Get started leads to the installation guide and back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Get started' }).first().click();
    await expect(page).toHaveURL(/\/docs\/get-started\/installation$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Install vh-adlc' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: /From first question/ })).toBeVisible();
  });
});

test.describe('notebook reveal on desktop', () => {
  test('scrolling opens the lid, reveals the session, releases and reverses', async ({ page }, info) => {
    test.skip(info.project.name.endsWith('-phone'), 'phones use the static open notebook');
    // A long scroll scenario; it needs more than the default budget on a busy machine.
    test.slow();
    await page.goto('/');
    const stage = page.locator('.hero-track');
    await expect(stage).toHaveAttribute('data-mode', 'pinned');
    const action = page.getByRole('button', { name: 'See a session' });
    await action.evaluate(async button => {
      await document.fonts.ready;
      await Promise.all((button.parentElement?.getAnimations() ?? []).map(animation => animation.finished));
    });
    expect(await lidOpening(page)).toBeLessThan(0.02);
    const last = page.locator('.session-line').last();
    await expect(last).toHaveCSS('opacity', '0');

    const run = await stage.evaluate((element: HTMLElement) => element.offsetHeight - window.innerHeight);
    await page.evaluate(top => { window.scrollTo(0, top); }, run / 2);
    await expect.poll(() => lidOpening(page)).toBeGreaterThan(0.3);
    await expect.poll(() => lidOpening(page)).toBeLessThan(0.7);

    await page.evaluate(() => { window.scrollTo(0, 0); });
    await expect.poll(() => lidOpening(page)).toBeLessThan(0.02);
    await expect(stage).toHaveAttribute('data-copy', 'shown');
    await action.click();
    await expect.poll(() => lidOpening(page), { timeout: 5000 }).toBeGreaterThan(0.99);
    await expect(last).toHaveCSS('opacity', '1');
    await expect(page.locator('.nb-display')).toBeInViewport({ ratio: 0.9 });
    // Every session line fits on the screen.
    const clipped = await page.locator('.nb-display').evaluate(display => {
      const bottom = display.getBoundingClientRect().bottom;
      return [...display.querySelectorAll('.session-line')].filter(line => getComputedStyle(line).display !== 'none' && line.getBoundingClientRect().bottom > bottom + 1).length;
    });
    expect(clipped).toBe(0);

    await page.evaluate(top => { window.scrollTo(0, top + window.innerHeight); }, run);
    await expect(page.getByRole('heading', { level: 2, name: /One document, four statuses/ })).toBeInViewport();

    await page.evaluate(() => { window.scrollTo(0, 0); });
    await expect.poll(() => lidOpening(page)).toBeLessThan(0.02);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the open notebook with every session line and no pinning', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-track')).toHaveAttribute('data-mode', 'static');
    expect(await lidOpening(page)).toBe(1);
    const lines = page.locator('.session-line:visible');
    const count = await lines.count();
    expect(count).toBeGreaterThan(5);
    for (let i = 0; i < count; i++) await expect(lines.nth(i)).toHaveCSS('opacity', '1');
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('phone layout', () => {
  test('the session stays readable on the notebook screen', async ({ page }, info) => {
    test.skip(!info.project.name.endsWith('-phone'), 'phone projects only');
    await page.goto('/');
    await expect(page.locator('.hero-track')).toHaveAttribute('data-mode', 'static');
    const sizes = await page.locator('.session-line:visible').evaluateAll(items => items.map(item => parseFloat(getComputedStyle(item).fontSize)));
    expect(sizes.length).toBeGreaterThan(5);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(10);
    const fits = await page.locator('.session-lines').evaluate(list => list.scrollWidth <= list.clientWidth + 1);
    expect(fits).toBe(true);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('status illustration', () => {
  test('the switch shows the completed feature and its passing gate', async ({ page }) => {
    await page.goto('/');
    const illustration = page.locator('.demo');
    await expect(illustration.getByText('result: fail')).toBeVisible();
    const toggle = page.getByRole('switch', { name: 'Show the completed feature' });
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(illustration.getByText('result: pass')).toBeVisible();
    await expect(illustration.locator('.status-pill')).toHaveText('complete');
    await toggle.press('Space');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
  });
});

test.describe('navigation', () => {
  test('section links mark the section in view', async ({ page }, info) => {
    test.skip(info.project.name.endsWith('-phone'), 'the phone layout uses the menu');
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Checks' }).click();
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Checks' })).toHaveAttribute('aria-current', 'true');
  });

  test('the phone menu opens, lists the sections and closes', async ({ page }, info) => {
    test.skip(!info.project.name.endsWith('-phone'), 'phone projects only');
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('navigation', { name: 'Menu' });
    await expect(menu.getByRole('link', { name: 'Operations' })).toBeVisible();
    await menu.getByRole('link', { name: 'Operations' }).click();
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: /More than features/ })).toBeInViewport();
  });
});
