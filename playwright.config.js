import { defineConfig, devices } from '@playwright/test';

const chrome = devices['Desktop Chrome'];

export default defineConfig({
  testDir: 'tests',
  timeout: 15_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: process.env.CI ? [['list'], ['blob']] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:4100',
    locale: 'en-US',
    timezoneId: 'America/Halifax',
    trace: 'retain-on-failure',
  },
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  // One set of baselines, always taken inside the Playwright Docker image
  snapshotPathTemplate: '{testDir}/visual/baselines/{arg}-{projectName}{ext}',
  projects: [
    { name: 'api', testMatch: 'api/*.spec.js' },
    { name: 'chromium', testMatch: /(e2e|a11y)\/.*\.spec\.js/, use: chrome },
    { name: 'firefox', testMatch: /(e2e|a11y)\/.*\.spec\.js/, use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: /(e2e|a11y)\/.*\.spec\.js/, use: devices['Desktop Safari'] },
    { name: 'desktop', testMatch: 'visual/*.spec.js', use: chrome },
    { name: 'mobile', testMatch: 'visual/*.spec.js', use: devices['Pixel 7'] },
  ],
});
