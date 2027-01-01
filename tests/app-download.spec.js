// The download page of the Windows and Android apps, and that the apps themselves do not offer it.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('the menu leads to both downloads, and back', async ({ page }) => {
  await openApp(page);
  await page.click('#mApp');
  await expect(page.locator('#scrApp')).toBeVisible();
  const links = await page.locator('#scrApp a.getapp').evaluateAll(a => a.map(x => x.href));
  expect(links.map(l => l.split('/releases/latest/download/')[1])).toEqual(['WarTable-Windows.exe', 'WarTable-Android.apk']);
  await page.click('#scrApp .back');
  await expect(page.locator('#scrMenu')).toBeVisible();
});
test('inside the app there is no download button', async ({ page }) => {
  await page.addInitScript(() => { window.WT_SHELL = { redirect: 'wartable://auth', open() { } }; });
  await openApp(page);
  await expect(page.locator('#mRules')).toBeVisible();
  await expect(page.locator('#mApp')).toBeHidden();
});
