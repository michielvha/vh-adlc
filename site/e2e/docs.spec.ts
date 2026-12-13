import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, watchPage } from './helpers';

test.describe('documentation', () => {
  test('the index lists the guides and opens a page by its link', async ({ page }) => {
    const watch = watchPage(page);
    await page.goto('/docs');
    await expect(page.getByRole('link', { name: /Your first feature/ }).first()).toBeVisible();
    await page.getByRole('link', { name: /Your first feature/ }).first().click();
    await expect(page).toHaveURL(/\/docs\/get-started\/first-feature$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Your first feature' })).toBeVisible();
    await page.waitForLoadState('networkidle');
    watch.expectClean();
    const reloaded = watchPage(page);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Your first feature' })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expectNoHorizontalOverflow(page);
    reloaded.expectClean();
  });

  test('links that leave the published guides point at the repository', async ({ page }) => {
    await page.goto('/docs/reference/cli');
    await expect(page.getByRole('heading', { level: 1, name: 'CLI reference' })).toBeVisible();
    const knowledge = page.getByRole('main').getByRole('link', { name: 'knowledge.md' }).first();
    await expect(knowledge).toHaveAttribute('href', 'https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/knowledge.md');
  });

  test('unpublished maintainer material is not served as a page', async ({ request }) => {
    const index = await (await request.get('/docs-index.json')).text();
    expect(index).not.toContain('internal/');
    expect(index).not.toContain('specs/');
    expect(index).toContain('get-started/installation.md');
  });

  test('the page starts just below the header, which stays on screen while it scrolls', async ({ page }) => {
    await page.goto('/docs/get-started/installation');
    await expect(page.getByRole('heading', { level: 1, name: 'Install vh-adlc' })).toBeVisible();
    const top = (selector: string) => page.locator(selector).evaluate(element => element.getBoundingClientRect().top);
    const headerBottom = await page.locator('.docs-header').evaluate(element => element.getBoundingClientRect().bottom);
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(await top('main')).toBe(headerBottom + 2 * rem);
    await page.mouse.wheel(0, 1200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await top('.docs-header')).toBe(0);
  });

  test('the theme switch persists across a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/docs/get-started/installation');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Use light theme' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByRole('button', { name: 'Use dark theme' })).toBeVisible();
    await page.getByRole('link', { name: 'vh-adlc home' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
