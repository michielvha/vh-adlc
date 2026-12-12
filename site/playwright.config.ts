import { defineConfig, devices } from '@playwright/test';

// Runs against the production build served by `vite preview`, or against a deployed
// origin when SITE_URL is set (the smoke check after deployment).
const external = process.env.SITE_URL;
const port = process.env.SITE_PORT ?? '4173';
const baseURL = external ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  outputDir: 'test-results',
  expect: { timeout: 10_000 },
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
    { name: 'chromium-phone', use: { ...devices['Pixel 7'] } },
    { name: 'firefox-phone', use: { browserName: 'firefox', viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: external ? undefined : {
    command: `bunx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
