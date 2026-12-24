// Trapped with a Supporting spear (Rules Manual p.18, p.105): a Prone loser is always Trapped, and each Strike against a Trapped model makes two To Wound rolls, the Supporting spear's Strike included.
const { test, expect, startSmall, dice } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a Prone (so Trapped) enemy takes two To Wound rolls for every Strike, including the Supporting spear\u2019s', async ({ app }) => {
  const { page } = app;
  await dice(page, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    G.models[1].gear.spear = 1; G.models[6].w = 50; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);
    G.phase = 'fight'; ENGINE.pairCombats();
    G.models[6].prone = 1;                                    // the enemy is Prone, so it is Trapped
    window.__wounds = [];
    const f = G.fights.find(x => x.good.includes(0));
    window.__f = ENGINE.openCombat(f);
    return { attacks: ENGINE.S(G.models[0]).a, sup: f.sup.good };
  });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__f);
  const w = await page.evaluate(() => window.__wounds);
  expect(r.sup).toEqual([1]);
  expect(w.filter(x => x.tgt === 6).length).toBe(2 * (r.attacks + 1));
  expect(app.errors).toEqual([]);
});

test('a Supporting pike, and the pike behind it, each make a Strike with two To Wound rolls against a Trapped enemy', async ({ app }) => {
  const { page } = app;
  await dice(page, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, 0.5, 16); put(3, -30, -30); put(4, -31, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    for (const id of [1, 2]) { G.models[id].gear.spear = 1; G.models[id].gear.pike = 1; }
    G.models[6].w = 50; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);
    await ENGINE.doSupport(G.models[2], G.models[1], true);
    G.phase = 'fight'; ENGINE.pairCombats();
    G.models[6].prone = 1;                                   // the enemy is Prone, so Trapped
    window.__wounds = [];
    const f = G.fights.find(x => x.good.includes(0));
    window.__f = ENGINE.openCombat(f);
    return { sup: f.sup.good.slice(), attacks: ENGINE.S(G.models[0]).a };
  });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__f);
  const w = await page.evaluate(() => window.__wounds.filter(x => x.tgt === 6));
  expect(r.sup.sort()).toEqual([1, 2]);                      // both pikes Support the Combat
  const bySrc = id => w.filter(x => x.src === id).length;
  expect(bySrc(1)).toBe(2);                                  // the supporting pike: one Strike, two To Wound rolls
  expect(bySrc(2)).toBe(2);                                  // the pike behind it: one Strike, two To Wound rolls
  expect(bySrc(0)).toBe(2 * r.attacks);                      // the Captain: two rolls per Strike
  expect(app.errors).toEqual([]);
});
