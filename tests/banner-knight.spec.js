// A mounted Galadhrim Knight with a banner takes the sword and shield sculpt with the banner added; the army list marks Lothlórien as updated.
const { test, expect, openApp, startSmall } = require('./helpers');
test.setTimeout(240000);

test('a mounted Knight with a banner takes the sword and shield sculpt, with the banner on its back', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  await startSmall(page, { sides: { good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: ['bow'], f: [{ uid: 'gal_knight', n: 1, opt: 'banner' }] }] }, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } } });
  await page.evaluate(() => window.FigModel.load(['gal_knight', 'gal_w']));
  await page.waitForFunction(() => window.FigModel.ready('gal_knight') && window.FigModel.ready('gal_w'), null, { timeout: 150000 });
  const k = await page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'gal_knight'));
  await page.waitForFunction(k => { const f = ENGINE.figure(ENGINE.G.models[k].id); return f && f.userData.lod; }, k, { timeout: 150000 });
  expect(await page.evaluate(k => ENGINE.figure(ENGINE.G.models[k].id).userData.key, k)).toBe('gal_knight|mountedSh');
  expect(errors).toEqual([]);
});

test('the army list marks exactly the armies that have updated models', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const expected = await page.evaluate(() => Object.keys(ARMY).filter(k => ARMY[k].newModels).sort());
  const marks = await page.evaluate(() => { drawLists(); return Array.from(document.querySelectorAll('.army')).filter(b => b.querySelector('.nm')).map(b => b.dataset.list).sort(); });
  expect(expected.length).toBeGreaterThan(0);
  expect(marks).toEqual(expected);
  expect(errors).toEqual([]);
});
