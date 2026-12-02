import { defineConfig, devices } from '@playwright/test';

// The e2e suite runs against the production build served by `vite preview`.
// The build runs first so the suite never tests a stale dist/.
// /api/tmdb is not served by `vite preview`, so every spec mocks it with page.route.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // Locally the build runs first, so the preview never serves a stale dist/.
    // In CI the build is its own step (ci.yml) and Playwright starts vite directly:
    // pnpm in between leaves the real server alive after the tests end, and the
    // CI job then hangs until it is cancelled.
    command: process.env.CI
      ? 'node node_modules/vite/bin/vite.js preview --port 4173 --strictPort'
      : 'pnpm run build && pnpm run preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
  },
});
