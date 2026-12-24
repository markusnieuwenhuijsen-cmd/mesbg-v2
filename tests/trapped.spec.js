// Trapped (Rules Manual, Trapped section): a model that loses a Duel and cannot Back Away stays where it is, its enemies make
// two To Wound rolls per Strike, and afterwards the enemies are slightly separated from it so they are no longer in base contact.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];
test.beforeEach(async ({ app }) => { await startSmall(app.page); });

// every friend around the loser is fighting an Orc of its own, so the loser has nowhere to Back Away to
async function trappedFight(page) {
  await page.evaluate(() => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -1, 10); put(7, -2, 10); put(3, 1, 10); put(8, 2, 10); put(4, 0, 11); put(9, 0, 12); put(0, -30, -30); G.ver++; });
  await dice(page, 1, 6, 1, 1, 1, 1, 1, 1);     // the Orc wins the Duel; the loser (Warrior 1) is Trapped
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
}

test('a Trapped model stays in place and its enemy makes two To Wound rolls per Strike', async ({ app }) => {
  const { page } = app;
  await trappedFight(page);
  expect(await diceLeft(page)).toBe(4);          // the Orc's one Attack is two To Wound rolls
  expect(await page.evaluate(() => [ENGINE.G.models[1].x, ENGINE.G.models[1].z])).toEqual([0, 10]);
  expect(app.errors).toEqual([]);
});

test('after the Strikes the enemy is no longer in base contact with the Trapped model that survived', async ({ app }) => {
  const { page } = app;
  await trappedFight(page);
  expect(await page.evaluate(() => ENGINE.G.models[1].alive)).toBeTruthy();
  expect(await page.evaluate(() => ENGINE.touching(ENGINE.G.models[1], ENGINE.G.models[6]))).toBe(false);
  // the enemy moved only slightly, the Trapped model did not move
  expect(await page.evaluate(() => ENGINE.edge(ENGINE.G.models[1], ENGINE.G.models[6]))).toBeLessThan(1);
  expect(app.errors).toEqual([]);
});
