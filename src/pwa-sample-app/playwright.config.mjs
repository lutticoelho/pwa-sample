import { defineConfig } from '@playwright/test';

const preview = process.env.SMOKE_PREVIEW_URL;
const local = 'http://127.0.0.1:8787';
if (
  preview &&
  !/^https:\/\/[0-9a-f]{8}-pwa-sample-preview\.[a-z0-9-]+\.workers\.dev$/.test(preview)
) {
  throw new Error('Use the verified preview version URL, without a path or trailing slash.');
}

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.mjs',
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', { open: 'never' }],
  ],
  use: {
    browserName: 'chromium',
    baseURL: preview || local,
    colorScheme: 'light',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: preview
    ? undefined
    : {
        command:
          'npm run preview -- --local --config wrangler.preview.jsonc --ip 127.0.0.1 --port 8787 --inspector-port 0',
        url: local + '/version.json',
        reuseExistingServer: false,
        env: { WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' },
      },
});
