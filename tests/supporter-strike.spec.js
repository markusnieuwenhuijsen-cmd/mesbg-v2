// KNOWN GAP (test.fail): doSupport records the support, but resolveDuel never rolls the supporter's die (p.105).
// Supporting (Rules Manual p.105): "they contribute a single dice to the Duel Roll of the Combat the model they are Supporting is part of".
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

// the trapped-spec setup: Warrior 1 is engaged by Orc 6; the rest of the friends are around them
async function fight(page, support) {
  await page.evaluate(({ support }) => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -1, 10); put(7, -2, 10); put(3, 1, 10); put(8, 2, 10); put(4, 0, 11); put(9, 0, 12); put(0, -30, -30);
    if (support) { const S = G.models[5]; S.x = 0.5; S.z = 12.5; S.gear.spear = 1; }
    G.ver++;
    if (support) ENGINE.doSupport(G.models[5], G.models[1], true);
  }, { support });
}

test.fail('a spear that Supports a friend in the Duel adds one die to the Duel Roll (p.105)', async ({ app }) => {
  const { page } = app;
  await fight(page, false);
  await dice(page, 1, 6, 1, 1, 1, 1, 1, 1, 1, 1);
  const base = await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.active = ENGINE.G.priority; return ENGINE.G.models[5].side; });
  expect(base).toBeDefined();
  await page.evaluate(() => { ENGINE.pairCombats(); window.__f = ENGINE.openCombat(ENGINE.G.fights[0]); });
  await page.locator('#duelGo').click().catch(() => {});
  const leftNo = await diceLeft(page);

  // with a supporter
  await startSmall(page);
  await fight(page, true);
  await dice(page, 1, 6, 1, 1, 1, 1, 1, 1, 1, 1);
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.active = ENGINE.G.priority; ENGINE.pairCombats(); window.__f = ENGINE.openCombat(ENGINE.G.fights[0]); });
  await page.locator('#duelGo').click().catch(() => {});
  const leftYes = await diceLeft(page);
  expect(leftYes).toBe(leftNo - 1);                  // the supporter's one extra die is rolled in the Duel
  expect(app.errors).toEqual([]);
});
