import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  reporter: [['list'], ['junit', { outputFile: 'reports/e2e.xml' }]],
  use: { baseURL: process.env.DV_URL || 'http://127.0.0.1:4040', browserName: 'chromium' },
});
