// Regression: the losing human player taps where the model backs away (Rules Manual p.33-35), while the NPC holds
// the priority in the Fight Phase. The board is closed to clicks then, but the tap for the Back Away must still count.
const { test, expect, startSmall, dice } = require('./helpers');
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z }; }, id);
const tap = (page, pt) => page.evaluate(pt => WTGAME.testClick(null, pt), pt);

async function startDuelNpcPriority(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.ctrl.evil = 'ai'; G.phase = 'fight'; G.priority = 'evil'; G.active = 'evil'; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
}

for (const [name, size] of [['desktop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 844 }]]) {
  test(`${name}: a tap behind the loser moves it while the NPC has the priority`, async ({ app }) => {
    const { page } = app;
    await startSmall(page);
    await page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; });
    await page.setViewportSize(size);
    await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9]]);
    await dice(page, 1, 6, 1, 1, 1, 1);     // Evil wins the Duel, so the Warrior of Minas Tirith loses
    await startDuelNpcPriority(page);
    await expect.poll(() => page.evaluate(() => !!ENGINE.G.backPick)).toBe(true);
    // the tap is straight behind the model, on the table, well away from its own base
    await tap(page, { x: 0, z: 11 });
    await page.evaluate(() => window.__fight);
    const p = await pos(page, MT[0]);
    expect(p.z).toBeCloseTo(11, 1);
    expect(Math.abs(p.x)).toBeLessThan(.01);
    expect(await page.evaluate(() => !!ENGINE.G.backPick)).toBe(false);
    expect(app.errors).toEqual([]);
  });
}
