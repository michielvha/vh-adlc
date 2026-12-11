import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, lidOpening, watchPage } from './helpers';

test.describe('landing page', () => {
  test('renders the hero, sections and footer without errors', async ({ page }) => {
    const watch = watchPage(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /From first question to reviewed pull request/ })).toBeVisible();
    await expect(page.locator('canvas[data-field]').first()).toBeAttached();
    for (const name of [/One document, four statuses/, /Questions with fixed answers/, /More than features/, /Runs in the clients you already use/, /Start with one feature/]) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeAttached();
    }
    await expect(page.getByText('Sample session in an example repository. Output is abridged.').first()).toBeAttached();
    await expectNoHorizontalOverflow(page);
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    await expectNoHorizontalOverflow(page);
    watch.expectClean();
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
    await page.goto('/');
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-mode', 'pinned');
    expect(await lidOpening(page)).toBeLessThan(0.02);
    const last = page.locator('.session-line').last();
    await expect(last).toHaveCSS('opacity', '0');

    const run = await stage.evaluate((element: HTMLElement) => element.offsetHeight - window.innerHeight);
    await page.evaluate(top => { window.scrollTo(0, top); }, run / 2);
    await expect.poll(() => lidOpening(page)).toBeGreaterThan(0.3);
    await expect.poll(() => lidOpening(page)).toBeLessThan(0.7);

    await page.evaluate(() => { window.scrollTo(0, 0); });
    await expect.poll(() => lidOpening(page)).toBeLessThan(0.02);
    await page.getByRole('button', { name: 'See a session' }).click();
    await expect.poll(() => lidOpening(page), { timeout: 5000 }).toBeGreaterThan(0.99);
    await expect(last).toHaveCSS('opacity', '1');
    await expect(page.locator('.lid')).toBeInViewport({ ratio: 0.9 });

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
    await expect(page.locator('.stage')).toHaveAttribute('data-mode', 'static');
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
    await expect(page.locator('.stage')).toHaveAttribute('data-mode', 'static');
    const sizes = await page.locator('.session-line:visible').evaluateAll(items => items.map(item => parseFloat(getComputedStyle(item).fontSize)));
    expect(sizes.length).toBeGreaterThan(5);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(10);
    const fits = await page.locator('.session-lines').evaluate(list => list.scrollWidth <= list.clientWidth + 1);
    expect(fits).toBe(true);
    await expectNoHorizontalOverflow(page);
  });
});
