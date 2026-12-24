// Supporting (Rules Manual p.105): a spear-armed model not Engaged, in base contact with a friend who is Engaged, Supports that friend's Combat.
const { test, expect, startSmall, dice } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a spear behind an Engaged friend is registered as Supporting that Combat after pairCombats', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    G.models[1].gear.spear = 1; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);   // the move is asynchronous: await it
    G.phase = 'fight'; ENGINE.pairCombats();
    const f = G.fights.find(x => x.good.includes(0));
    return { sup: f.sup.good, supOf: f.supOf[1] };
  });
  expect(r.sup).toEqual([1]);
  expect(r.supOf).toBe(0);
});

test('in the Duel the Captain rolls one die per Attack and the Supporting spear adds one more (3 for Good)', async ({ app }) => {
  const { page } = app;
  await dice(page, 6, 6, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    G.models[1].gear.spear = 1; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);
    G.phase = 'fight'; ENGINE.pairCombats();
    window.__duelDice = null;
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(0)));   // waits for the Duel button, as in trapped.spec.js
    return { attacks: ENGINE.S(G.models[0]).a };
  });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__f);
  const duel = await page.evaluate(() => window.__duelDice && window.__duelDice.good.map(d => d.mid));
  expect(duel).toBeTruthy();
  expect(duel.length).toBe(r.attacks + 1);     // one die per Attack, plus the supporter's
  expect(duel.filter(m => m === 1).length).toBe(1);
});

test('Good strikes three times when it wins (the Captain twice, the Supporting spear once at its own Strength)', async ({ app }) => {
  const { page } = app;
  await dice(page, 6, 6, 6, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);   // Good's three Duel dice win; Strike rolls are sixes
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    G.models[1].gear.spear = 1; G.models[6].w = 50; G.ver++;   // the enemy survives all Strikes, so each Strike is made
    await ENGINE.doSupport(G.models[1], G.models[0], true);
    G.phase = 'fight'; ENGINE.pairCombats();
    window.__wounds = [];
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(0)));
    return { spearS: ENGINE.S(G.models[1]).s, capA: ENGINE.S(G.models[0]).a };
  });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__f);
  const w = await page.evaluate(() => window.__wounds);
  const byCap = w.filter(x => x.src === 0), bySpear = w.filter(x => x.src === 1);
  expect(byCap.length + bySpear.length).toBeGreaterThanOrEqual(3);      // a winner makes Strikes; the dice do not decide this
  expect(bySpear.length).toBe(1);                                       // the supporting spear makes one Strike
  expect(bySpear[0].str).toBe(r.spearS);                                // at its own Strength
  expect(byCap.length).toBe(r.capA);                                    // the Captain's Attacks
});

test('Outnumbered: a supporting spear does not count as a friend in the Combat (Rules Manual p.54)', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(9, 1, 9.5); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30);
    G.models[1].gear.spear = 1; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);
    G.phase = 'fight';
    G.fights = [{ k: 0, good: [0], evil: [6, 9], done: 0, sup: { good: [1], evil: [] }, supOf: { 1: 0 } }];   // two Orcs against the Captain, the spear Supporting him
    return { outnumbered: ENGINE.outnumbered(G.models[0]), goodInCombat: G.fights[0].good.length, supporters: G.fights[0].sup.good.length };
  });
  expect(r.supporters).toBe(1);             // the spear Supports the Captain
  expect(r.goodInCombat).toBe(1);           // the supporter is not counted in the Combat
  expect(r.outnumbered).toBe(true);         // one fighter against two Orcs: Outnumbered, whatever the supporter does
});
