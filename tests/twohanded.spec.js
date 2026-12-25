// Two-handed weapon (Rules Manual p.104): -1 to the Duel Roll, except on a natural 6, which gets no penalty.
// A Warrior with a two-handed weapon fights Orc 6; Might and Fate are switched off so no question blocks the Duel.
const { test, expect, startSmall, dice } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

// click the default button of each prompt until the Combat has finished
async function driveCombat(page) {
  for (let i = 0; i < 120; i++) {
    if (await page.evaluate(() => window.__done === true)) return;
    const go = page.locator('#duelGo');
    if (await go.isVisible().catch(() => false)) { await go.click().catch(() => {}); }
    else { const b = page.locator('#box button').first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); }
    await page.waitForTimeout(250);
  }
}

async function duelValue(page, roll) {
  await dice(page, roll, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);        // Warrior 1's one Duel die, then the rest
  await page.evaluate(() => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30); put(0, -36, -30);
    for (const m of G.models) { m.F = 0; m.freeF = 0; }
    G.models[1].gear.twoH = 1; G.models[6].w = 50; G.ver++; G.phase = 'fight'; ENGINE.pairCombats(); window.__duelDice = null; window.__done = false;
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(1))).then(() => { window.__done = true; }); });
  await driveCombat(page);
  await page.evaluate(() => window.__f);
  return page.evaluate(() => window.__duelDice.good.filter(x => x.mid === 1).map(x => x.v)[0]);
}

test('a two-handed weapon takes -1 from a Duel die: a natural 4 counts as 3', async ({ app }) => {
  expect(await duelValue(app.page, 4)).toBe(3);
});

test('a natural 6 on a two-handed weapon is not penalised: it still counts as 6', async ({ app }) => {
  expect(await duelValue(app.page, 6)).toBe(6);
});

// p.104: a model with a two-handed weapon adds +1 to its To Wound roll on every Strike
async function strikeMod(page, twoH) {
  await dice(page, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  await page.evaluate(({ twoH }) => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30); put(0, -36, -30);
    for (const m of G.models) { m.F = 0; m.freeF = 0; }
    G.models[1].gear.twoH = twoH ? 1 : 0; G.models[6].w = 50; G.ver++; G.phase = 'fight'; ENGINE.pairCombats(); window.__wounds = []; window.__done = false;
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(1))).then(() => { window.__done = true; }); }, { twoH });
  await driveCombat(page);
  await page.evaluate(() => window.__f);
  return page.evaluate(() => window.__wounds.filter(x => x.src === 1).map(x => x.mod)[0]);
}

test('a two-handed weapon adds +1 To Wound on its Strikes (Rules Manual p.104)', async ({ app }) => {
  const plain = await strikeMod(app.page, false);
  const twoH = await strikeMod(app.page, true);
  expect(twoH - plain).toBe(1);
});

// Shielding (Rules Manual p.111): a model with a shield may declare Shielding before the Duel Roll. Its Attacks are doubled, but if it wins it makes no Strikes.
async function shieldingFight(page) {
  await dice(page, 6, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);     // Warrior 1 rolls two dice (Shielding doubles its one Attack), a 6 and a 6; the Orc rolls 1
  await page.evaluate(() => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30); put(0, -36, -30);
    for (const m of G.models) { m.F = 0; m.freeF = 0; }
    G.models[1].gear.shield = 1; G.models[6].w = 50; G.ver++; G.phase = 'fight'; ENGINE.pairCombats(); window.__duelDice = null; window.__wounds = []; window.__done = false;
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(1))).then(() => { window.__done = true; }); });
  const box = page.locator('input[name^="shield_good"]');
  for (let i = 0; i < 60; i++) {
    if (await box.isVisible().catch(() => false)) { if (!(await box.isChecked())) await box.check(); break; }
    await page.waitForTimeout(150);
  }
  await driveCombat(page);
  await page.evaluate(() => window.__f);
}

test('Shielding doubles the Duel dice of a shield-carrying Warrior, but if it wins it makes no Strikes (Rules Manual p.111)', async ({ app }) => {
  const { page } = app;
  await shieldingFight(page);
  const duel = await page.evaluate(() => window.__duelDice.good.filter(x => x.mid === 1).length);
  const strikes = await page.evaluate(() => window.__wounds.filter(x => x.src === 1).length);
  expect(duel).toBe(2);       // Attacks doubled: 1 becomes 2 Duel dice
  expect(strikes).toBe(0);    // a Shielding winner makes no Strikes
});
