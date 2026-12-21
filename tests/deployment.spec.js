// Deployment as in the Matched Play Guide: a roll-off for the zone, then one Warband at a time,
// and in Domination the players place four of the five objectives themselves.
const { test, expect } = require('./helpers');

const ONE = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 3 }] }] }
};
const TWO = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }, { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: ONE.evil
};

async function start(page, { sides = ONE, scenario = 'to_the_death', dice = [], ctrl = { good: 'human', evil: 'human' } } = {}) {
  await page.evaluate(({ sides, scenario, dice, ctrl }) => {
    window.WT_TEST_DICE = dice;
    window.startGame({ limit: 500, scenario, map: 'classic', sides, ctrl }, { fast: true });
    document.querySelectorAll('.screen').forEach(s => { s.hidden = true; });
  }, { sides, scenario, dice, ctrl });
}
const state = page => page.evaluate(() => { const G = ENGINE.G, D = G.dep || {}; return { phase: G.phase, stage: D.stage, who: D.who, cur: D.cur, done: D.done, edge: { good: ENGINE.edgeSg('good'), evil: ENGINE.edgeSg('evil') }, hidden: G.models.filter(m => ENGINE.hiddenM(m)).map(m => m.id), obj: G.obj.length }; });
const choose = (page, v) => page.click(`#box [data-v="${v}"]`);
const placed = page => page.click('#next');

test('the roll-off winner picks the zone and deploys first; then the armies alternate Warbands', async ({ app }) => {
  const { page, errors } = app;
  await start(page, { sides: TWO, dice: [2, 2, 3, 5] });      // a tie is rolled again; then Evil wins 5 to 3
  await expect(page.locator('#box h3')).toHaveText('Deployment zone');
  await expect(page.locator('#box')).toContainText('Evil');
  let s = await state(page);
  expect(s.stage).toBe('zone');
  expect(s.hidden.length).toBe(10);                             // nothing is on the table yet
  await choose(page, 'keep');
  s = await state(page);
  expect(s).toMatchObject({ stage: 'warbands', cur: { side: 'evil', wb: 0 }, edge: { good: 1, evil: -1 } });
  expect(s.hidden.length).toBe(6);                              // Good's two Warbands wait off the table
  await placed(page);
  // Good has two Warbands: the player chooses which goes first
  await expect(page.locator('#box h3')).toHaveText('Deploy a Warband');
  await choose(page, '1');
  s = await state(page);
  expect(s.cur).toEqual({ side: 'good', wb: 1 });
  const can = await page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'good').map(m => [m.wb, ENGINE.canDeployNow(m)]));
  for (const [wb, ok] of can) expect(ok).toBe(wb === 1);       // only the Warband being deployed may be moved
  await placed(page);
  s = await state(page);
  expect(s.cur).toEqual({ side: 'good', wb: 0 });               // Evil has nothing left: Good deploys the rest
  await placed(page);
  s = await state(page);
  expect(s.phase).not.toBe('deploy');
  expect(s.hidden).toEqual([]);
  expect(errors).toEqual([]);
});

test('choosing the other edge turns the armies and their markers round', async ({ app }) => {
  const { page } = app;
  await start(page, { scenario: 'destroy_supplies', dice: [6, 1] });
  await choose(page, 'swap');
  const r = await page.evaluate(() => {
    const G = ENGINE.G;
    return { edge: [ENGINE.edgeSg('good'), ENGINE.edgeSg('evil')], good: G.models.filter(m => m.side === 'good').every(m => m.z < 0 && ENGINE.inZone('good', m.x, m.z, m.r)),
      evil: G.models.filter(m => m.side === 'evil').every(m => m.z > 0), sup: G.obj.filter(o => o.kind === 'supply').map(o => [o.side, Math.sign(o.z), Math.abs(o.z)]) };
  });
  expect(r.edge).toEqual([-1, 1]);
  expect(r.good).toBe(true);
  expect(r.evil).toBe(true);
  for (const [side, sg, z] of r.sup) { expect(sg).toBe(side === 'good' ? -1 : 1); expect(z).toBeCloseTo(12); }
});

test('a Warband that is not deployed yet is not drawn, and blocks nothing', async ({ app }) => {
  const { page } = app;
  await start(page, { dice: [6, 1] });
  await choose(page, 'keep');
  const r = await page.evaluate(() => {
    const G = ENGINE.G, orc = G.models.find(m => m.side === 'evil'), man = G.models.find(m => m.side === 'good' && !m.captain);
    ENGINE.updateObjVis && ENGINE.updateObjVis();
    return { hidden: ENGINE.hiddenM(orc), block: ENGINE.blockedAt(orc.x, orc.z, man, 1) };
  });
  expect(r).toEqual({ hidden: true, block: '' });
});

test('Domination: the roll-off winner places the second objective, then the players take turns', async ({ app }) => {
  const { page } = app;
  await start(page, { scenario: 'domination', dice: [2, 4] });   // Evil wins the objective roll-off
  let s = await state(page);
  expect(s).toMatchObject({ stage: 'objectives', who: 'evil', obj: 1 });
  const tries = await page.evaluate(() => [
    ENGINE.objSpotWhy(0, 8),      // too near the centre
    ENGINE.objSpotWhy(20, 0),     // too near the edge
    ENGINE.objSpotWhy(12, -12)
  ]);
  expect(tries).toEqual(['less than 12″ from another objective', 'less than 6″ from a table edge', '']);
  expect(await page.evaluate(() => ENGINE.depPlaceObj('good', 12, -12))).toBe(false);   // not Good's turn
  expect(await page.evaluate(() => ENGINE.depPlaceObj('evil', 12, -12))).toBe(true);
  s = await state(page);
  expect(s).toMatchObject({ who: 'good', obj: 2 });
  await page.evaluate(() => { window.WT_TEST_DICE = [5, 1]; });   // the deployment roll-off that follows the last objective
  // the next three at the first free spot of a 1" grid
  for (const side of ['good', 'evil', 'good']) expect(await page.evaluate(side => { for (let x = -18; x <= 18; x++) for (let z = -18; z <= 18; z++) if (!ENGINE.objSpotWhy(x, z)) return ENGINE.depPlaceObj(side, x, z); return false; }, side)).toBe(true);
  s = await state(page);
  expect(s.obj).toBe(5);
  expect(s.stage).toBe('zone');
  await expect(page.locator('#box h3')).toHaveText('Deployment zone');
});

test('the NPC places objectives and deploys its Warbands on its own', async ({ app }) => {
  const { page, errors } = app;
  await start(page, { scenario: 'domination', ctrl: { good: 'human', evil: 'ai' }, dice: [1, 6] });   // the NPC wins and places first
  await expect.poll(() => state(page).then(s => s.who), { timeout: 10000 }).toBe('good');
  const s = await state(page);
  expect(s.obj).toBe(2);
  expect(errors).toEqual([]);
});
