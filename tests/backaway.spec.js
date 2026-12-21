// Backing Away after a lost Duel (Rules Manual, Fight Phase): a full 1" in a straight line in any direction,
// never into base contact with an enemy; friends that are not Engaged Make Way; otherwise the model is Trapped.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

// models in the default small roster: 0 Captain of Minas Tirith, 1-4 Warriors of Minas Tirith | 5 Orc Captain, 6-9 Orc Warriors
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function fight(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
  const log = await page.evaluate(() => ENGINE.G.log.slice(0, 12).map(e => e.t || e.text || e).join(' | '));
  const notes = await page.evaluate(() => document.getElementById('box') ? document.getElementById('box').innerText : '');
  return log + ' | ' + notes;
}
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z, alive: !!m.alive }; }, id);
const gap = (page, a, b) => page.evaluate(({ a, b }) => ENGINE.edge(ENGINE.G.models[a], ENGINE.G.models[b]), { a, b });
const moved = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a loser hemmed in by friends on both sides backs away once the friend behind Makes Way', async ({ app }) => {
  const { page } = app;
  // the Warrior fights an Orc in front; friends stand to its left, its right and behind it
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9], [MT[1], -1, 10], [MT[2], 1, 10], [MT[3], 0, 11]]);
  const before = await pos(page, MT[3]);
  await dice(page, 1, 6, 1, 1, 1, 1);          // Evil wins the Duel; the Orc's Strike fails
  await fight(page);
  expect(await diceLeft(page)).toBe(3);       // not Trapped: one Strike
  const after = await pos(page, MT[0]);
  expect(moved(after, { x: 0, z: 10 })).toBeCloseTo(1, 2);
  expect(moved(await pos(page, MT[3]), before)).toBeGreaterThan(.1);   // the friend behind stepped aside
  for (const o of [MT[1], MT[2], MT[3], ORC[0]]) expect(await gap(page, MT[0], o)).toBeGreaterThan(-.03);   // no overlaps
  expect(await gap(page, MT[0], ORC[0])).toBeGreaterThan(.06);
  expect(app.errors).toEqual([]);
});

test('friends that are themselves Engaged cannot Make Way, so the loser is Trapped', async ({ app }) => {
  const { page } = app;
  // every friend around the loser is fighting an Orc of its own
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9], [MT[1], -1, 10], [ORC[1], -2, 10], [MT[2], 1, 10], [ORC[2], 2, 10], [MT[3], 0, 11], [ORC[3], 0, 12]]);
  await dice(page, 1, 6, 1, 1, 1, 1, 1, 1);
  await fight(page);
  expect(await diceLeft(page)).toBe(4);       // Trapped: the Orc's one Attack is two Strikes
  const p = await pos(page, MT[0]);
  expect(moved(p, { x: 0, z: 10 })).toBeLessThan(.01);
});

test('a loser caught between two enemies backs away sideways', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9], [ORC[1], 0, 11]]);
  await dice(page, 1, 1, 6, 1, 1, 1, 1, 1);   // Evil wins with the second Orc's 6
  await fight(page);
  expect(await diceLeft(page)).toBe(3);       // two Orcs, one Strike each: not Trapped
  const p = await pos(page, MT[0]);
  expect(moved(p, { x: 0, z: 10 })).toBeCloseTo(1, 2);
  expect(await gap(page, MT[0], ORC[0])).toBeGreaterThan(.06);
  expect(await gap(page, MT[0], ORC[1])).toBeGreaterThan(.06);
});

test('a model never Backs Away into base contact with another enemy', async ({ app }) => {
  const { page } = app;
  // straight back would end touching a second Orc that is not in this fight
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9], [ORC[1], 0, 12.05]]);
  await dice(page, 1, 6, 1, 1, 1, 1);
  await fight(page);
  expect(await gap(page, MT[0], ORC[1])).toBeGreaterThan(.06);
  expect(moved(await pos(page, MT[0]), { x: 0, z: 10 })).toBeCloseTo(1, 2);
});

test('the engine finds a Make Way move only for friends that are free', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9], [MT[1], -1, 10], [MT[2], 1, 10], [MT[3], 0, 11]]);
  const r = await page.evaluate(() => { const G = ENGINE.G, l = G.models[1], w = [G.models[6]];
    const a = ENGINE.backAwaySpot(l, w, { noMakeWay: true }), b = ENGINE.backAwaySpot(l, w);
    return { a, mw: b && b.mw.map(m => m.id) }; });
  expect(r.a).toBeNull();
  expect(r.mw).toEqual([4]);
});
