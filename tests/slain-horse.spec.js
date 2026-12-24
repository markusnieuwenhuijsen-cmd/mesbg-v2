// A Galadhrim Knight whose horse is slain by a shot: he is thrown and fights on foot as the Galadhrim Warrior with the same gear.
const { test, expect, openApp, startSmall, put, dice } = require('./helpers');
test.setTimeout(240000);

const SIDES = opt => ({
  good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: ['bow'], f: [{ uid: 'gal_knight', n: 1, opt }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1, opt: 'bow' }] }] }
});
const KNIGHT = 1, ARCHER = 5;   // roster order: Haldir, the Knight | the orc captain, the archer
// the wound on the mount is the real shot code: hit, wound the rider's D, rider-or-mount die, wound the mount
async function slay(page, opt, prone = false) {
  await startSmall(page, { sides: SIDES(opt) });
  await page.evaluate(() => window.FigModel.load(['gal_knight', 'gal_w']));
  await page.waitForFunction(() => window.FigModel.ready('gal_knight') && window.FigModel.ready('gal_w'), null, { timeout: 150000 });
  await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
  const k = await page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'gal_knight'));
  const a = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
  await put(page, { side: 'good', uid: 'gal_knight', n: 0 }, 0, 6);
  await page.evaluate(({ a, k }) => { const m = ENGINE.G.models[a]; m.gear.missile = 'bow'; m.st.moved = 0; ENGINE.G.phase = 'shoot'; ENGINE.G.active = 'evil'; const h = ENGINE.G.models[k]; h.mount.F = 0; h.mount.w = 1; }, { a, k });
  // hit, a 1 on the rider-or-mount die (the mount), the wound on the mount, then the thrown rider's die (1: lands prone, Fall S3 does not wound)
  await dice(page, 6, 1, 6, prone ? 1 : 6, 1, 1, 1);
  await page.evaluate(async ({ a, k }) => { const G = ENGINE.G; window.__s = await ENGINE.doShoot(G.models[a], G.models[k]); }, { a, k });
  await page.waitForFunction(k => { const f = ENGINE.figure(ENGINE.G.models[k].id); return f && f.userData.lod; }, k, { timeout: 150000 });
  const r = await page.evaluate(k => { const G = ENGINE.G, m = G.models[k], f = ENGINE.figure(m.id); return { mount: m.mount, r: m.r, prone: m.prone, key: f && f.userData.key, left: (window.WT_TEST_DICE || []).length}; }, k);
  return { k, ...r };
}

test('a bow Knight whose horse is slain fights on foot as the bow Warrior', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const r = await slay(page, 'bow');
  expect(r.mount).toBeNull();
  expect(r.r).toBeCloseTo(0.5, 2);   // 25 mm, his own base
  expect(r.key).toBe('gal_knight|archer');
  expect(errors).toEqual([]);
});

test('a bow Knight whose horse is slain and who is thrown lands prone', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const r = await slay(page, 'bow', true);
  expect(r.mount).toBeNull();
  expect(r.prone).toBe(1);
  expect(r.key).toBe('gal_knight|archer');
  expect(errors).toEqual([]);
});

test('a banner Knight whose horse is slain fights on foot as the banner bearer', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const r = await slay(page, 'banner');
  expect(r.mount).toBeNull();
  expect(r.r).toBeCloseTo(0.5, 2);
  expect(r.key).toBe('gal_knight|banner');
  expect(errors).toEqual([]);
});
