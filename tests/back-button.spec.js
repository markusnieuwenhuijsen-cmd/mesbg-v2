// The Back button of the browser (and of the Android app) goes one screen back in the game instead of out of it (js/back.js).
const { test, expect } = require('./helpers');
test.use({ http: true });
const open = page => page.evaluate(() => { const s = document.querySelector('.screen:not([hidden])'); return s ? s.id : document.getElementById('hud').hidden ? '' : 'table'; });
const at = (page, id) => expect.poll(() => open(page)).toBe(id);
const back = page => page.evaluate(() => { history.back(); });
const step = page => page.evaluate(() => (history.state || {}).wtStep || 0);

test('Back walks from the builder to the menu, and the buttons on the screen keep the history in step', async ({ app }) => {
  const { page } = app;
  await page.click('#mNpc'); await page.click('#toBuild'); await at(page, 'scrBuild');
  await back(page); await at(page, 'scrArmies');
  await back(page); await at(page, 'scrMenu');
  expect(await step(page)).toBe(0);   // the next Back leaves the site, as it should on the menu
  await page.click('#mNpc'); await page.click('#toBuild'); await page.click('#buildBack'); await at(page, 'scrArmies');
  await expect.poll(() => step(page)).toBe(1);
  await page.click('#scrArmies .back'); await page.click('#mHow'); await at(page, 'scrHow');   // at once after each other
  await expect.poll(() => step(page)).toBe(1);
  await back(page); await at(page, 'scrMenu');
  expect(app.errors).toEqual([]);
});

test('Back in a battle closes the log first, then opens the menu, and Continue brings the battle back', async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => { showScreen('scrArmies'); showScreen('scrBuild'); document.getElementById('toBattle').click(); });
  await at(page, 'table'); await expect.poll(() => step(page)).toBe(1);
  const gid = await page.evaluate(() => ENGINE.G.gid);
  await page.evaluate(() => document.getElementById('tLog').click());
  await back(page); await expect(page.locator('#logView')).toBeHidden(); expect(await open(page)).toBe('table');
  await expect.poll(() => step(page)).toBe(1);
  await back(page); await at(page, 'scrMenu');
  await page.click('#mResume'); await at(page, 'table');
  expect(await page.evaluate(() => ENGINE.G.gid)).toBe(gid);
  expect(app.errors).toEqual([]);
});

test('Back in a lesson opens the lessons; after a refresh Back is in step again', async ({ app }) => {
  const { page } = app;
  await page.click('#mLearn'); await page.locator('[data-lesson]').first().click(); await at(page, 'table');
  await back(page); await at(page, 'scrLearn');
  expect(await page.evaluate(() => WTLEARN.at)).toBe(null);
  await page.reload(); await page.waitForFunction(() => window.WTBACK && window.WTLEARN);
  await at(page, 'scrMenu'); await expect.poll(() => step(page)).toBe(0);
  expect(app.errors).toEqual([]);
});

test('the Android app asks the game: one screen back, or nothing left to go back to', async ({ app }) => {
  const { page } = app;
  await page.click('#mHow');
  expect(await page.evaluate(() => WTBACK.press())).toBe(true); await at(page, 'scrMenu');
  expect(await page.evaluate(() => WTBACK.press())).toBe(false);
  expect(app.errors).toEqual([]);
});
