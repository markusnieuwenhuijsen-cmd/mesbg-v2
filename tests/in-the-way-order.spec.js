// Rules Manual p.22: when a shot has several obstructions In The Way, each one is tested in turn,
// starting with the one closest to the shooter. Terrain and models are one list.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'bow' }, { uid: 'orc_w', n: 3 }] }] }
};
// models in the roster order: 0 captain, 1-2 bowmen, 3-4 warriors | 5 orc captain, 6-7 orc bowmen, 8-10 orcs
const BOW = 1, BOW2 = 2, ORC = 8, ORC2 = 9;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function shootPhase(page, side = 'good') { await page.evaluate(s => { const G = ENGINE.G; G.phase = 'shoot'; G.active = s; }, side); }
const shoot = (page, a, b) => page.evaluate(async ({ a, b }) => { const G = ENGINE.G; return await ENGINE.doShoot(G.models[a], G.models[b]); }, { a, b });
const isAlive = (page, id) => page.evaluate(id => !!ENGINE.G.models[id].alive, id);

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); await shootPhase(app.page); });

test('In The Way: a model closer to the shooter is tested before a low wall nearer the target', async ({ app }) => {
  const { page } = app;
  // the classic table's low wall stands across x 6..15 at z 5.6..6; the Orc at z 4.9 is behind it.
  // An Orc (ORC2) stands between the bowman and the wall, at z 9.
  await place(page, [[BOW, 10, 11], [ORC, 10, 4.9], [ORC2, 10, 9]]);
  expect((await page.evaluate(({ a, b }) => ENGINE.shotInfo(ENGINE.G.models[a], ENGINE.G.models[b]).inway.map(o => o.id), { a: BOW, b: ORC }))).toEqual([ORC2]);
  // hit (6); the first In The Way test is the model's (1: it hits the Orc in the way); its To Wound roll is 6
  await dice(page, 6, 1, 6);
  await shoot(page, BOW, ORC);
  expect(await diceLeft(page)).toBe(0);
  expect(await isAlive(page, ORC2)).toBe(false);
  expect(await isAlive(page, ORC)).toBe(true);
});
