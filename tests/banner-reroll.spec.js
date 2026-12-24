// Banner re-roll (Rules Manual p.80): once per side per Combat, on a Duel die that the side is losing with.
const { test, expect, startSmall, dice } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

async function driveCombat(page) {
  for (let i = 0; i < 120; i++) {
    if (await page.evaluate(() => window.__done === true)) return;
    const go = page.locator('#duelGo');
    if (await go.isVisible().catch(() => false)) { await go.click().catch(() => {}); }
    else { const b = page.locator('#box button').first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); }
    await page.waitForTimeout(250);
  }
}

test('a losing side re-rolls one Duel die with its banner, once per Combat', async ({ app }) => {
  const { page } = app;
  await dice(page, 1, 5, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1);   // Warrior 1 (banner) rolls 1, the Orc 5: Evil leads; the banner re-roll of Warrior 1's die gives 6, so Good wins
  await page.evaluate(() => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(1, 0, 10); put(6, 0, 9); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30); put(0, -36, -30);
    for (const m of G.models) { m.F = 0; m.freeF = 0; }
    G.models[1].gear.banner = 1; G.models[6].w = 50; G.ver++; G.phase = 'fight'; ENGINE.pairCombats(); window.__done = false;
    window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(1))).then(() => { window.__done = true; }); });
  await driveCombat(page);
  await page.evaluate(() => window.__f);
  const log = await page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e).join(' | '));
  expect(log).toMatch(/Good wins the Duel/);      // the banner re-roll changed the Duel
  expect(log).not.toMatch(/Evil wins the Duel/);
});
