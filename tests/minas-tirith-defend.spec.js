// Defend the White City! (Irolas, Minas Tirith; TTA text): Irolas may use the Shielding special rule even though he is not armed
// with a shield. If he elects to shield and wins the Combat, he may make a single Strike against one enemy model in that Combat.
const { test, expect, startSmall, dice } = require('./helpers');

const MT_SIDES = {
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'irolas', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
};

test.describe('Defend the White City!', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_SIDES }); });

  // Irolas (no shield) and one Orc face each other; the Shielding box is checked when it shows
  async function fight(page) {
    await page.evaluate(() => {
      const G = ENGINE.G;
      const ir = G.models.find(m => m.uid === 'irolas'), o = G.models.find(m => m.uid === 'orc_w');
      ir.x = 0; ir.z = 10; ir.alive = 1; o.x = 0; o.z = 9; o.alive = 1; o.w = 50; o.F = 0; o.freeF = 0; ir.F = 0; ir.freeF = 0;
      G.ver++; G.phase = 'fight'; ENGINE.pairCombats();
      window.__done = false;
      window.__f = ENGINE.openCombat(G.fights.find(x => x.good.includes(ir.id))).then(() => { window.__done = true; });
    });
    const box = page.locator('input[name^="shield_good"]');
    for (let i = 0; i < 60; i++) {
      if (await box.isVisible().catch(() => false)) { if (!(await box.isChecked())) await box.check(); break; }
      await page.waitForTimeout(150);
    }
    for (let i = 0; i < 120; i++) {
      if (await page.evaluate(() => window.__done === true)) break;
      const go = page.locator('#duelGo');
      if (await go.isVisible().catch(() => false)) await go.click().catch(() => {});
      else { const b = page.locator('#box button').first(); if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); }
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => window.__f);
  }

  const logHas = (page, text) => page.evaluate(t => ENGINE.G.log.some(e => e.t.includes(t)), text);

  test('Irolas without a shield can elect Shielding, and if he wins he makes one Strike', async ({ app }) => {
    const { page } = app;
    // Irolas rolls his doubled Duel dice (all 6s), the Orc one 1, then the single Strike to-wound 6
    await dice(page, 6, 6, 6, 6, 1, 6, 1, 1, 1, 1, 1, 1, 1, 1);
    await fight(page);
    expect(await logHas(page, 'defends the White City: one Strike against')).toBe(true);
  });

  test('a losing Irolas who shielded makes no Strike', async ({ app }) => {
    const { page } = app;
    // the Orc wins the Duel, so the Shielding side makes no Strike
    await dice(page, 1, 1, 1, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
    await fight(page);
    expect(await logHas(page, 'defends the White City')).toBe(false);
  });
});
