import { expect, type Page } from '@playwright/test';

/** Collects uncaught errors, console errors and failed or erroring requests for one visit. */
export function watchPage(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', error => { problems.push(`pageerror: ${error.message}`); });
  page.on('console', message => { if (message.type() === 'error') problems.push(`console: ${message.text()}`); });
  page.on('requestfailed', request => {
    const error = request.failure()?.errorText ?? '';
    // The browser cancels in-flight chunks when a page navigates or reloads; that is not a failure.
    if (/ERR_ABORTED|NS_BINDING_ABORTED/.test(error)) return;
    problems.push(`requestfailed: ${request.method()} ${new URL(request.url()).pathname} ${error}`);
  });
  page.on('response', response => { if (response.status() >= 400) problems.push(`http ${response.status()}: ${new URL(response.url()).pathname}`); });
  return { expectClean: () => { expect(problems).toEqual([]); } };
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** The lid's opening, from 0 (edge on) to 1 (open), read from the stage's eased progress. */
export async function lidOpening(page: Page) {
  return page.locator('.stage').evaluate(element => Number(getComputedStyle(element).getPropertyValue('--e')));
}
