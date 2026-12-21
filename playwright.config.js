// Automated tests for War Table. The app itself needs no build: these tools are only for `npm test`.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { browserName: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, trace: 'off' }
});
