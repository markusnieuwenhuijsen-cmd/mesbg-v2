// Rules Manual p.26: when an Evil shot reaches a Combat and misses the target (1-3), the shot hits the friend of the
// shooter that is in that Combat and closest to the shooter, not only one touching the target.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'bow' }, { uid: 'orc_w', n: 3 }] }] }
};
// models in the roster order: 0 captain, 1-2 bowmen, 3-4 warriors | 5 orc captain, 6-7 orc bowmen, 8-10 orcs
const MT = 3, OBOW = 6, ORC = 8, ORC2 = 9;

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

test('a shot into a fight that misses the target hits the closest friend of the shooter in that Combat', async ({ app }) => {
  const { page } = app;
  // a Good warrior (MT) is in base contact with an Orc (ORC) on the shooter's side of it; a second Orc (ORC2)
  // touches ORC but not MT, and stands closer to the Orc bowman who shoots. Only ORC touches the target.
  await page.evaluate(({ MT, OBOW, ORC, ORC2 }) => {
    const G = ENGINE.G, M = G.models;
    const gap = (a, b) => (M[a].r + M[b].r) * .99;
    M[MT].x = 21; M[MT].z = -2;
    M[ORC].x = 21; M[ORC].z = -2 - gap(MT, ORC);
    M[ORC2].x = 21; M[ORC2].z = M[ORC].z - gap(ORC, ORC2);
    M[OBOW].x = 21; M[OBOW].z = -14;
    G.phase = 'shoot'; G.active = 'evil'; G.ver++;
  }, { MT, OBOW, ORC, ORC2 });
  const inCombat = await page.evaluate(({ MT, ORC, ORC2 }) => ({ eng: ENGINE.engaged(ENGINE.G.models[MT]), o: ENGINE.engaged(ENGINE.G.models[ORC2]) }), { MT, ORC, ORC2 });
  expect(inCombat.eng).toBe(true);
  // hit (6); the shot into the fight misses the target (2 < 4) and hits the closest friend of the shooter in the Combat;
  // its To Wound roll is 6
  await dice(page, 6, 2, 6);
  await page.evaluate(async ({ OBOW, MT }) => { const G = ENGINE.G; await ENGINE.doShoot(G.models[OBOW], G.models[MT]); }, { OBOW, MT });
  expect(await diceLeft(page)).toBe(0);
  expect(await page.evaluate(id => !!ENGINE.G.models[id].alive, ORC2)).toBe(false);
  expect(await page.evaluate(id => !!ENGINE.G.models[id].alive, ORC)).toBe(true);
  expect(await page.evaluate(id => !!ENGINE.G.models[id].alive, MT)).toBe(true);
});
