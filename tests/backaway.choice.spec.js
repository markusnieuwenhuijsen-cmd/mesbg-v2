// The losing player moves the model by hand after a Duel (Rules Manual p.33-35): a click on one of the legal 1″ lines.
// Clicks that are not on a legal line are refused; the NPC keeps its own choice (see backaway.spec.js).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z }; }, id);
async function startDuel(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
}
const legal = page => page.evaluate(() => ENGINE.G.backPick ? ENGINE.G.backPick.all.map(c => ({ x: c.x, z: c.z })) : null);
const click = (page, pt) => page.evaluate(pt => WTGAME.testClick(null, pt), pt);

test.beforeEach(async ({ app }) => { await startSmall(app.page); await app.page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; }); });

test('the player moves the loser by hand to a legal line', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9]]);
  await dice(page, 1, 6, 1, 1, 1, 1);          // Evil wins the Duel
  await startDuel(page);
  await expect.poll(() => page.evaluate(() => !!ENGINE.G.backPick)).toBe(true);
  await page.evaluate(() => window.showScreen && window.showScreen(null));
  await page.screenshot({ path: 'test-results/backaway-choice.png' });
  const all = await legal(page);
  expect(all.length).toBeGreaterThan(2);
  const pick = all.find(c => Math.abs(c.x) > .1 && Math.abs(c.x) < .2);   // about 10° to one side
  await click(page, { x: pick.x + .02, z: pick.z });   // a click close to the mark is accepted
  await page.evaluate(() => window.__fight);
  const p = await pos(page, MT[0]);
  expect(Math.hypot(p.x, p.z - 10)).toBeCloseTo(1, 1);
  expect(Math.abs(p.x - pick.x)).toBeLessThan(.03);
  expect(app.errors).toEqual([]);
});

test('a click off the legal lines is refused and the player picks again', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9]]);
  await dice(page, 1, 6, 1, 1, 1, 1);
  await startDuel(page);
  await expect.poll(() => page.evaluate(() => !!ENGINE.G.backPick)).toBe(true);
  await click(page, { x: 0, z: 12 });   // forward, into the Orc's side of the table: not a Back Away
  await expect.poll(() => page.evaluate(() => !!ENGINE.G.backPick)).toBe(true);
  await click(page, { x: 0, z: 11 });   // straight back
  await page.evaluate(() => window.__fight);
  const p = await pos(page, MT[0]);
  expect(Math.abs(p.x)).toBeLessThan(.01);
  expect(p.z).toBeCloseTo(11, 1);
  expect(app.errors).toEqual([]);
});
