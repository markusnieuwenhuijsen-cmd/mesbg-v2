// Shoot Phase rules: To Hit, In The Way and the Good-side restrictions.
const { test, expect, startSmall, put, dice, diceLeft } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'bow' }, { uid: 'orc_w', n: 3 }] }] }
};
// models in the roster order: 0 captain, 1-2 bowmen, 3-4 warriors | 5 orc captain, 6-7 orc bowmen, 8-10 orcs
const BOW = 1, BOW2 = 2, MT = 3, MT2 = 4, OBOW = 6, ORC = 8, ORC2 = 9, ORC3 = 10;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function shootPhase(page, side = 'good') { await page.evaluate(s => { const G = ENGINE.G; G.phase = 'shoot'; G.active = s; }, side); }
const info = (page, a, b) => page.evaluate(({ a, b }) => { const G = ENGINE.G, i = ENGINE.shotInfo(G.models[a], G.models[b]); return { err: i.err, inway: i.inway.map(m => m.id), pieces: i.l.pieces.map(p => p.label), vis: i.l.vis }; }, { a, b });
const shoot = (page, a, b) => page.evaluate(async ({ a, b }) => { const G = ENGINE.G; return await ENGINE.doShoot(G.models[a], G.models[b]); }, { a, b });
const isAlive = (page, id) => page.evaluate(id => !!ENGINE.G.models[id].alive, id);

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); await shootPhase(app.page); });

test('a model between shooter and target is In The Way; one off to the side is not', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [ORC, 21, 2], [ORC2, 21, 8], [ORC3, 18, 8]]);
  const i = await info(page, BOW, ORC);
  expect(i.err).toBe('');
  expect(i.pieces).toEqual([]);
  expect(i.inway).toEqual([ORC2]);
});

test('a shot hits on the Shoot value and then needs a To Wound roll', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [ORC, 21, 6], [BOW2, 18, 14], [ORC2, 18, 6]]);
  const need = await page.evaluate(({ a, b }) => ENGINE.shootNeed(ENGINE.G.models[a], ENGINE.G.models[b]).need, { a: BOW, b: ORC });
  expect(need).toBe(4);                                     // Warrior of Minas Tirith: Shoot 4+
  await dice(page, 3);                                      // a 3 misses: nothing else is rolled
  expect(await shoot(page, BOW, ORC)).toBe(true);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, ORC)).toBe(true);
  await dice(page, 4, 4);                                   // a 4 hits; bow S2 against Orc D4 needs a 5+, so a 4 does not wound
  await shoot(page, BOW2, ORC2);
  expect(await isAlive(page, ORC2)).toBe(true);
  await page.evaluate(id => { ENGINE.G.models[id].st = {}; }, BOW2);
  await dice(page, 4, 5);                                   // a 5 wounds and slays the one-Wound Orc
  await shoot(page, BOW2, ORC2);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, ORC2)).toBe(false);
});

test('moving before shooting makes the shot one harder', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [ORC, 21, 6]]);
  const r = await page.evaluate(({ a, b }) => { const G = ENGINE.G, m = G.models[a]; m.st.moved = 2; return ENGINE.shootNeed(m, G.models[b]); }, { a: BOW, b: ORC });
  expect(r.need).toBe(5);
  expect(r.movePen).toBe(true);
  const far = await page.evaluate(({ a }) => { const m = ENGINE.G.models[a]; m.st.moved = 3.5; return ENGINE.canShoot(m); }, { a: BOW });
  expect(far).toBe('moved more than half');                 // a bow may not shoot after moving more than half
});

test('In The Way: a 1-3 hits the model in the way instead', async ({ app }) => {
  const { page } = app;
  await place(page, [[OBOW, 21, -14], [MT, 21, -2], [MT2, 21, -8]]);
  await shootPhase(page, 'evil');
  expect((await info(page, OBOW, MT)).inway).toEqual([MT2]);
  // hit (6), In The Way test fails (3), the shot now wounds the model in the way: S2 vs D5 needs 6
  await dice(page, 6, 3, 6);
  await shoot(page, OBOW, MT);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, MT2)).toBe(false);
  expect(await isAlive(page, MT)).toBe(true);
});

test('In The Way: a 4+ goes past and the target takes the shot', async ({ app }) => {
  const { page } = app;
  await place(page, [[OBOW, 21, -14], [MT, 21, -2], [MT2, 21, -8]]);
  await shootPhase(page, 'evil');
  await dice(page, 6, 4, 6);
  await shoot(page, OBOW, MT);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, MT)).toBe(false);
  expect(await isAlive(page, MT2)).toBe(true);
});

test('a friend in base contact with the shooter, no bigger than it, is not In The Way', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [MT, 21, 13], [ORC, 21, 4]]);
  const i = await info(page, BOW, ORC);
  expect(i.inway).toEqual([]);
  expect(i.err).toBe('');
});

test('Good models may not shoot when a friend is In The Way', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [MT, 21, 9], [ORC, 21, 2]]);
  expect((await info(page, BOW, ORC)).err).toBe('a friend is in the way');
});

test('Good models may not shoot into a fight; Evil models may', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [MT, 18, 2], [ORC, 18, 1], [OBOW, 14, -8]]);
  expect((await info(page, BOW, ORC)).err).toBe('Good never shoots into a fight');
  await shootPhase(page, 'evil');
  expect((await info(page, OBOW, MT)).err).toBe('');
});

test('a shot cannot go beyond the weapon range', async ({ app }) => {
  const { page } = app;
  await place(page, [[OBOW, 21, -10], [MT, 21, 9.5]]);         // orc bow: 18"
  await shootPhase(page, 'evil');
  expect((await info(page, OBOW, MT)).err).toBe('out of range (18″)');
});

test('a model in combat cannot shoot', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 21, 14], [ORC, 21, 13]]);
  expect(await page.evaluate(id => ENGINE.canShoot(ENGINE.G.models[id]), BOW)).toBe('is in combat');
});

test('a low wall partly hiding the target is In The Way: on a 1-3 the shot strikes the wall', async ({ app }) => {
  const { page } = app;
  await place(page, [[BOW, 10, 11], [ORC, 10, 4.9], [BOW2, 12, 11], [ORC2, 12, 4.9]]);
  const i = await info(page, BOW, ORC);
  expect(i.err).toBe('');
  expect(i.pieces).toEqual(['low wall']);
  expect(i.vis).toBeGreaterThan(0);
  await dice(page, 6, 2);                                   // hit, then the wall stops it: no To Wound roll
  await shoot(page, BOW, ORC);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, ORC)).toBe(true);
  await dice(page, 6, 4, 5);                                // hit, past the wall, wound
  await shoot(page, BOW2, ORC2);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, ORC2)).toBe(false);
});
