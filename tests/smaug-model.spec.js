// Smaug, the Desolator of the North: his figure is the project owner's own sculpted model (models/smaug.glb), not the code-built dragon.
const { test, expect, openApp, startSmall, put } = require('./helpers');
const fs = require('fs');
const path = require('path');
test.setTimeout(240000);

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'DS', gen: 'Smaug', warbands: [{ hero: 'smaug', opts: [], f: [] }] }
};

test('the sculpted Smaug file is a binary glTF in models/', async () => {
  const file = path.join(__dirname, '..', 'models', 'smaug.glb');
  const b = fs.readFileSync(file);
  expect(b.slice(0, 4).toString('ascii')).toBe('glTF');
  expect(b.readUInt32LE(4)).toBe(2);   // glTF 2.0
});

test('Smaug stands on his sculpted model once it has loaded', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => window.FigModel.load(['smaug']));
  await page.waitForFunction(() => window.FigModel.ready('smaug'), null, { timeout: 150000 });
  await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
  const id = await put(page, { side: 'evil', uid: 'smaug', n: 0 }, 0, 0);
  await page.waitForFunction(id => { const f = ENGINE.figure(id); return f && f.userData.lod; }, id, { timeout: 150000 });
  const r = await page.evaluate(id => { const m = ENGINE.G.models.find(o => o.id === id), f = ENGINE.figure(id); return { key: f.userData.key, applies: window.FigModel.applies(m), kids: f.userData.lod.far.children.length }; }, id);
  expect(r.key).toBe('smaug|hero');
  expect(r.applies).toBe(true);
  expect(r.kids).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
