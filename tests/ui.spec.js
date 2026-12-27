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

test('the search box finds armies by name or by Hero, without accents', async ({ app }) => {
  const { page, errors } = app;
  await page.click('#mNpc');
  const shown = side => page.locator(`#lists${side} .army:visible`).evaluateAll(l => l.map(b => b.dataset.list));
  const all = (await shown('Good')).length;
  await page.fill('#armyFind', 'eomer');
  const eomer = await shown('Good');
  expect(eomer).toContain('RE');
  expect(eomer.length).toBeLessThan(all);
  await expect(page.locator('#listsEvil .noarmy')).toBeVisible();
  await page.fill('#armyFind', 'saruman');
  expect(await shown('Evil')).toEqual(['WH', 'MI']);
  await page.fill('#armyFind', '');
  expect((await shown('Good')).length).toBe(all);
  expect(errors).toEqual([]);
});

test('every playable army has its own look and stands under a heading', async ({ app }) => {
  const r = await app.page.evaluate(() => ({ missing: Object.values(OPEN_LISTS).filter(k => !ARMY_LOOK[k] || !EMBLEMS[ARMY_LOOK[k].e] || !ARMY_GROUPS.includes(ARMY_LOOK[k].g)) }));
  expect(r.missing).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 393, height: 852 } });
  test('the army page shows one side at a time', async ({ app }) => {
    const { page } = app;
    await page.click('#mNpc');
    await expect(page.locator('#listsGood .army').first()).toBeVisible();
    await expect(page.locator('#listsEvil .army').first()).toBeHidden();
    await page.click('.armybar [data-aside="evil"]');
    await expect(page.locator('#listsEvil .army').first()).toBeVisible();
    await expect(page.locator('#listsGood .army').first()).toBeHidden();
  });
});
