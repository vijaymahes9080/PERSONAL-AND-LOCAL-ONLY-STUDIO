import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
      : undefined,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://127.0.0.1:4174/PERSONAL-AND-LOCAL-ONLY-STUDIO/',
        viewport: { width: 1440, height: 900 },
      },
      testMatch: /studio\.spec\.ts/,
    },
    {
      name: 'chromium-subpath',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://127.0.0.1:4174/PERSONAL-AND-LOCAL-ONLY-STUDIO/',
        viewport: { width: 1440, height: 900 },
      },
      testMatch: /subpath\.spec\.ts/,
    },
  ],
});
