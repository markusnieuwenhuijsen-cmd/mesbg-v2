// The Dragon and the Cave Drake stand on their sculpted models (models/dragon.glb, models/cave_drake.glb).
const { test, expect, openApp, startSmall, put } = require('./helpers');
const fs = require('fs');
const path = require('path');
test.setTimeout(240000);

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'DN', gen: 'Dragon', warbands: [{ hero: 'dragon', opts: ['breath', 'fly'], f: [] }, { hero: 'cave_drake', opts: [], f: [] }] }
};

test('the sculpted Dragon and Cave Drake files are binary glTF 2.0', async () => {
  for (const f of ['dragon.glb', 'cave_drake.glb']) {
    const b = fs.readFileSync(path.join(__dirname, '..', 'models', f));
    expect(b.slice(0, 4).toString('ascii')).toBe('glTF');
    expect(b.readUInt32LE(4)).toBe(2);
  }
});

test('the Dragon and the Cave Drake stand on their sculpted models once loaded', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => window.FigModel.load(['dragon', 'cave_drake']));
  await page.waitForFunction(() => window.FigModel.ready('dragon') && window.FigModel.ready('cave_drake'), null, { timeout: 150000 });
  await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
  const d = await put(page, { side: 'evil', uid: 'dragon', n: 0 }, 0, 0);
  const c = await put(page, { side: 'evil', uid: 'cave_drake', n: 0 }, 8, 0);
  await page.waitForFunction(id => { const f = ENGINE.figure(id); return f && f.userData.lod; }, d, { timeout: 150000 });
  await page.waitForFunction(id => { const f = ENGINE.figure(id); return f && f.userData.lod; }, c, { timeout: 150000 });
  const r = await page.evaluate(([d, c]) => ({ dk: ENGINE.figure(d).userData.key, ck: ENGINE.figure(c).userData.key }), [d, c]);
  expect(r.dk).toBe('dragon|hero');
  expect(r.ck).toBe('cave_drake|hero');
  expect(errors).toEqual([]);
});
