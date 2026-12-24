import { defineConfig, devices } from '@playwright/test';

/** Tests run against the production build. Run `npm run data && npm run build` first. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env['CI'],
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
    viewport: { width: 960, height: 600 },
    baseURL: 'http://127.0.0.1:4300',
    trace: 'retain-on-failure',
    launchOptions: {
      // Uses an installed Chromium when Playwright's own cannot be downloaded.
      executablePath: process.env['CHROMIUM_PATH'],
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'python3 scripts/serve_dist.py',
    url: 'http://127.0.0.1:4300',
    reuseExistingServer: !process.env['CI'],
  },
});
