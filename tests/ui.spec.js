// The menus: main menu, army cards, future armies and the folding warband cards.
const { test, expect } = require('./helpers');

test('main menu leads to the army cards and the builder', async ({ app }) => {
  const { page, errors } = app;
  await expect(page.locator('#mResume')).toBeDisabled();
  await page.click('#mMulti');
  await expect(page.locator('#mHot')).toBeVisible();
  await page.click('#mNpc');
  // only playable armies are cards; the rest wait behind the toggle
  const cards = page.locator('#listsGood .army');
  expect(await cards.count()).toBeGreaterThan(1);
  await expect(page.locator('#futureLists')).toBeHidden();
  await page.click('#futureTog');
  await expect(page.locator('#futureLists .tile.locked').first()).toBeVisible();
  // picking an army card selects it
  await page.locator('#listsGood .army:not(.pick)').first().click();
  await expect(page.locator('#listsGood .army.pick')).toHaveCount(1);
  await page.click('#toBuild');
  // warband cards start folded and open on a click; the totals stay in the footer
  await expect(page.locator('#buildGood .wb.open')).toHaveCount(0);
  await page.locator('#buildGood .wbhead').first().click();
  await expect(page.locator('#buildGood .wb.open .addunit')).toBeVisible();
  await expect(page.locator('#buildTotals .tot')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('how to play opens from the menu', async ({ app }) => {
  await app.page.click('#mHow');
  await expect(app.page.locator('#scrHow h2')).toHaveText('How to play');
});
