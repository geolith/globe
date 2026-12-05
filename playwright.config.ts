import { defineConfig, devices } from '@playwright/test';

// The fixture is the console's shape in miniature: SSR, a ClientOnly globe, a
// pane that has no size when the data arrives. Chromium and WebKit, the two
// engines the console ships to.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  retries: 0,
  use: { baseURL: 'http://127.0.0.1:4319' },
  projects: [
    {
      name: 'chromium-1440',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'webkit-393',
      use: { ...devices['iPhone 15'], viewport: { width: 393, height: 852 } },
    },
  ],
  webServer: {
    command:
      'pnpm --filter @geolith/globe-fixture run build && pnpm --filter @geolith/globe-fixture exec nuxt preview --port 4319',
    url: 'http://127.0.0.1:4319',
    // Never reuse: another worker's server on this port would answer for a
    // build that is not this tree's.
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
