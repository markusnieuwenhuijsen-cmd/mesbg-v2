// Lance (Rules Manual p.107): a Cavalry model with a lance gets +1 To Wound in a Combat in which it Charged. Not when it
// Charged within Difficult Terrain. A model that Dismounts or loses its Mount discards the lance.
const { test, expect, startSmall, put } = require('./helpers');

const SIDES = {
  good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: ['bow'], f: [{ uid: 'gal_knight', n: 1, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1, opt: 'bow' }] }] }
};
const KNIGHT = 1;

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

test('a lance adds 1 To Wound only in the Combat it Charged in, and not from Difficult Terrain', async ({ app }) => {
  const { page } = app;
  const foe = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
  const r = await page.evaluate(({ k, foe }) => {
    const G = ENGINE.G, K = G.models[k], F = G.models[foe];
    K.gear.lance = 1;
    const mod = () => ENGINE.allianceMod(K, F);
    const out = {};
    K.st.charged = 1; K.st.chargeTerrain = false; out.charged = mod();
    K.st.chargeTerrain = true; out.inDifficult = mod();
    K.st.charged = 0; K.st.chargeTerrain = false; out.notCharged = mod();
    K.st.charged = 1; K.st.chargeTerrain = false; delete K.gear.lance; out.noLance = mod();
    return out;
  }, { k: KNIGHT, foe });
  expect(r.charged).toBe(1);
  expect(r.inDifficult).toBe(0);
  expect(r.notCharged).toBe(0);
  expect(r.noLance).toBe(0);
  expect(app.errors).toEqual([]);
});
