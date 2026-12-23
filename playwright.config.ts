import { defineConfig, devices } from '@playwright/test';

const PORT = 3210;
const STAND_IN = 'http://127.0.0.1:4011';

/**
 * Runs the production build against the local stand-in in e2e/stand-in.mjs, so
 * results never depend on what is trending or on a provider being up. Libraries
 * are kept in TEST_DATABASE_URL when it is set, and in the browser when not.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    channel: process.env.PLAYWRIGHT_CHANNEL,
    launchOptions: { args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] },
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1360, height: 860 } },
      testIgnore: /phone/,
    },
    { name: 'phone', use: { ...devices['Pixel 7'] }, testMatch: /phone/ },
  ],
  webServer: [
    {
      command: 'node e2e/stand-in.mjs',
      url: `${STAND_IN}/health`,
      env: { STAND_IN_PORT: '4011', STAND_IN_SECONDS: '40' },
      reuseExistingServer: false,
    },
    {
      command: `node -e "fs.rmSync('.next/cache/fetch-cache',{recursive:true,force:true})" && npx next start -p ${PORT}`,
      url: `http://127.0.0.1:${PORT}/credits`,
      // Set even when empty, so a developer's own .env.local never reaches the tests.
      env: {
        AUDIUS_API_URL: `${STAND_IN}/audius`,
        ARCHIVE_URL: `${STAND_IN}/archive`,
        NEXT_PUBLIC_SUPABASE_URL: `${STAND_IN}/supabase`,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'stand-in',
        NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${PORT}`,
        DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      },
      reuseExistingServer: false,
    },
  ],
});
