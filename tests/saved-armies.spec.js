// Armies that a player saves under a name (js/armies.js, the bar and the cards in js/builder.js). Two devices: tests/account.spec.js.
const { test, expect, openApp } = require('./helpers');

const good = page => page.locator('#buildGood');
const btn = (page, name) => good(page).locator('.mybar').getByRole('button', { name, exact: true });
const stored = page => page.evaluate(() => WTARMIES.all().map(a => [a.name, a.key, a.side]));

test('save an army, pick it again from the cards, change it, copy it and delete it', async ({ page }) => {
  const errors = await openApp(page, { http: true });
  await page.click('#mNpc'); await expect(page.locator('#scrArmies .theme.mine')).toHaveCount(0);
  await page.click('#toBuild');
  await good(page).locator('[data-act=clear]').click();
  await page.evaluate(() => { WTB.R.lists.good = 'MT'; WTB.R.sides.good = [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', opt: 'sh', n: 5 }] }]; WTB.save(); WTB.drawBuild(); });
  // the name survives other clicks, and Enter saves
  await good(page).locator('[data-name]').fill('My <b>wall</b>'); await good(page).locator('.wbhead').click();
  await expect(good(page).locator('[data-name]')).toHaveValue('My <b>wall</b>');
  await good(page).locator('[data-name]').press('Enter');
  await expect(btn(page, 'Saved')).toBeDisabled(); expect(await stored(page)).toEqual([['My <b>wall</b>', 'MT', 'good']]);

  // another army, and back through the cards; the change that was not saved is gone
  await good(page).locator('[data-act=inc]').click(); await expect(btn(page, 'Save changes')).toBeEnabled();
  await page.click('#buildBack');
  const card = page.locator('#listsGood .mine .army'); await expect(card).toHaveClass(/pick/); await expect(card).toContainText('My <b>wall</b>');
  await expect(page.locator('#listsGood .army.pick')).toHaveCount(1);
  await page.locator('#listsGood [data-list=MT]').click(); await expect(card).not.toHaveClass(/pick/);
  expect(await page.evaluate(() => JSON.stringify(WTB.R.sides.good) === JSON.stringify(WTB.preset('MT')))).toBe(true);
  await page.fill('#armyFind', 'wall'); await expect(page.locator('#listsGood .army:visible')).toHaveCount(1); await page.fill('#armyFind', '');
  await card.click(); expect(await page.evaluate(() => WTB.R.sides.good[0].f)).toEqual([{ uid: 'w_mt', opt: 'sh', n: 5 }]);

  // a refresh keeps it; change and rename, then a copy under the same name gets a number
  await page.evaluate(() => sessionStorage.setItem('WT_KEEP', '1')); await page.reload(); await page.waitForFunction(() => window.WTB && window.ENGINE);
  await page.click('#mNpc'); await page.click('#toBuild');
  await expect(btn(page, 'Saved')).toBeDisabled(); await good(page).locator('.wbhead').click(); await good(page).locator('[data-act=inc]').click();
  await good(page).locator('[data-name]').fill('Wall'); await btn(page, 'Save changes').click(); await expect(btn(page, 'Saved')).toBeDisabled();
  await btn(page, 'Save as new').click(); expect((await stored(page)).map(a => a[0])).toEqual(['Wall', 'Wall (2)']);
  await good(page).locator('[data-act=openmine]').selectOption({ label: 'Wall' });
  expect(await page.evaluate(() => WTARMIES.get(WTB.R.from.good).wbs[0].f[0].n)).toBe(6);

  // deleting asks twice and leaves the army on the screen
  await btn(page, 'Delete').click(); expect((await stored(page)).length).toBe(2);
  await btn(page, 'Sure? Click again').click(); expect(await stored(page)).toEqual([['Wall (2)', 'MT', 'good']]);
  await expect(good(page).locator('.wb')).toHaveCount(1); await expect(btn(page, 'Save army')).toBeEnabled();
  // it belongs to one side only, and the battle starts with it
  await expect(page.locator('#buildEvil [data-act=openmine]')).toHaveCount(0);
  await good(page).locator('[data-act=openmine]').selectOption({ label: 'Wall (2)' }); await page.click('#toBattle');
  expect(await page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'good').length)).toBe(7);
  expect(errors).toEqual([]);
});

test('a saved army of a list that is no longer there does no harm, and a full browser says so', async ({ page }) => {
  const errors = await openApp(page);
  await page.evaluate(() => localStorage.setItem('wartable-armies', JSON.stringify([{ id: 'x', name: 'Old', key: 'NOPE', side: 'good', wbs: [], at: 1 }, { id: 'y', name: 'Odd', key: 'MT', side: 'good', wbs: [{ hero: 'nobody' }, { hero: 'cap_mt', opts: ['zz'], f: [{ uid: 'gone', n: 1 }] }], at: 1 }, null])));
  await page.click('#mNpc'); await expect(page.locator('#listsGood .mine .army')).toHaveCount(1); await page.locator('#listsGood .mine .army').click();
  expect(await page.evaluate(() => WTB.R.sides.good)).toEqual([{ hero: 'cap_mt', opts: [], f: [] }]);
  await page.click('#toBuild');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await btn(page, 'Save as new').click(); await expect(good(page).locator('.mybar [role=alert]')).toContainText('no room');
  expect(errors).toEqual([]);
});
