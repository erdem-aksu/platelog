import { defineConfig } from '@playwright/test';
import { BROWSER_URL, SERVER_URL } from './tests/smoke/urls';

export default defineConfig({
  testDir: './tests/smoke',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 90_000,
  reporter: [['list']],
  globalSetup: './tests/smoke/global-setup.ts',
  use: {
    channel: 'chrome',
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
    locale: 'en-US',
  },
  projects: [
    { name: 'self-hosted', use: { baseURL: SERVER_URL } },
    { name: 'browser', use: { baseURL: BROWSER_URL } },
  ],
});
