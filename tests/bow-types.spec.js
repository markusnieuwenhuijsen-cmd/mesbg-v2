// Missile weapons (Rules Manual p.108): the Missile Weapon Chart values, the crossbow that may not shoot after it Moved,
// and bows that may shoot after a Move of up to half the Move Value.
const { test, expect, startSmall, put } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] }
};
const BOW = 1, ORC = 5;

test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: SIDES });
  await app.page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; });
});

test('the missile weapons match the Missile Weapon Chart (range and Strength)', async ({ app }) => {
  const r = await app.page.evaluate(() => Object.fromEntries(['bow', 'elfbow', 'orcbow', 'urukbow', 'longbow', 'greatbow', 'crossbow', 'tspear', 'tweapon', 'stones', 'trollstones']
    .map(k => [k, [MISSILES[k].r, MISSILES[k].s]])));
  expect(r.bow).toEqual([24, 2]);
  expect(r.elfbow).toEqual([24, 3]);
  expect(r.orcbow).toEqual([18, 2]);
  expect(r.urukbow).toEqual([18, 3]);
  expect(r.longbow).toEqual([24, 3]);
  expect(r.greatbow).toEqual([24, 4]);
  expect(r.crossbow).toEqual([24, 4]);
  expect(r.tspear).toEqual([8, 3]);
  expect(r.tweapon).toEqual([6, 3]);
  expect(r.stones).toEqual([8, 1]);
  expect(app.errors).toEqual([]);
});

test('a crossbow cannot shoot in a turn in which it Moved, even a little; a bow can still shoot after a short Move, not after more than half', async ({ app }) => {
  const { page } = app;
  const bow = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 21, 14);
  const r = await page.evaluate(({ bow }) => {
    const G = ENGINE.G, m = G.models[bow], out = {};
    m.gear.missile = 'crossbow'; m.st.moved = 0.5;
    out.crossbowMoved = ENGINE.canShoot(m);
    m.st.moved = 0; out.crossbowStill = ENGINE.canShoot(m);
    m.gear.missile = 'bow'; m.st.moved = 0.5; out.bowShort = ENGINE.canShoot(m);
    m.st.moved = 3.5; out.bowTooFar = ENGINE.canShoot(m);   // a Warrior of Minas Tirith has Move 6: half is 3"
    return out;
  }, { bow });
  expect(r.crossbowMoved).toBe('a crossbow cannot shoot after moving');
  expect(r.crossbowStill).toBe('');
  expect(r.bowShort).toBe('');
  expect(r.bowTooFar).toBe('moved more than half');
  expect(app.errors).toEqual([]);
});
