// Heroic Combat (Rules Manual, Heroic Combat section): after a successful Heroic Combat the winners may move or charge again. The Heroic Combat
// must be declared by a Hero on the winning side (when both sides declared one, either counts), and a model gets that move only once a turn.
const { test, expect, startSmall, dice } = require('./helpers');

const CAP = 0, ORC = 6;   // Captain of Minas Tirith; Isengard Orc Warrior

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

// a one-Wound Orc fights the Captain; dice: the Captain wins the Duel and kills it
async function fight(page, hc, movedThisTurn = []) {
  await page.evaluate(moved => { const G = ENGINE.G; const put = (id, x, z) => { const m = G.models[id]; m.x = x; m.z = z; };
    put(0, 0, 10); put(6, 0, 9); G.models[6].w = 1; for (const id of moved) G.models[id].st.hcMoved = G.turn; G.ver++; }, movedThisTurn);
  await dice(page, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6);
  await page.evaluate(hc => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); G.fights[0].hc = hc; window.__fight = ENGINE.openCombat(G.fights[0]); }, hc);
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
}
const hcIds = page => page.evaluate(() => ENGINE.G.hcMove ? ENGINE.G.hcMove.ids : null);

test('a Hero who declared Heroic Combat and wins may move again', async ({ app }) => {
  const { page } = app;
  await fight(page, [CAP]);
  expect(await hcIds(page)).toEqual([CAP]);
  expect(app.errors).toEqual([]);
});

test('when both sides declared Heroic Combat, the winning side\'s Hero may move even if the losing side\'s came first', async ({ app }) => {
  const { page } = app;
  await fight(page, [ORC, CAP]);   // the Orc declared first; the Captain (winning side) also declared
  expect(await hcIds(page)).toEqual([CAP]);
  expect(app.errors).toEqual([]);
});

test('a model that already had a Heroic Combat move this turn does not get another', async ({ app }) => {
  const { page } = app;
  await fight(page, [CAP], [CAP]);
  expect(await hcIds(page)).toBeNull();
  expect(app.errors).toEqual([]);
});
