// Brutal Power Attack: Rend (Rules Manual p.91). Against a Cavalry model the attacker's player chooses the rider or the Mount.
const { test, expect, startSmall, put, dice } = require('./helpers');

const SIDES = {
  good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: ['bow'], f: [{ uid: 'gal_knight', n: 1, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1, opt: 'bow' }] }] }
};
const KNIGHT = 1;

test('Rend on a Cavalry model: the player picks the Mount, and the To Wound rolls are made against the Mount', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: SIDES });
  const w = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
  await page.evaluate(() => { delete window.WT_TEST_AIMCAV; });
  await dice(page, 6, 6, 6, 6, 6, 6);
  const p = page.evaluate(async ({ w, k }) => { const G = ENGINE.G, groups = []; await ENGINE.doRend(G.models[w], G.models[k], groups); return groups.map(g => g.label); }, { w, k: KNIGHT });
  const mount = page.locator('#box button[data-v="mount"]');
  await expect(mount).toBeVisible({ timeout: 20000 });
  await mount.click();
  const labels = await p;
  // the first To Wound roll is against the Mount the player chose; the rider is only thrown afterwards
  expect(labels[0]).toContain('Rend → Galadhrim Steed');
  expect(labels.some(l => l.includes('Rend → Galadhrim Knight'))).toBe(false);
  expect(app.errors).toEqual([]);
});

test('Rend on an infantry model needs no choice of part and does not fail', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: SIDES });
  const w = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
  const t = await put(page, { side: 'good', uid: 'haldir', n: 0 }, 0, 0);
  await dice(page, 6, 6, 6, 6, 6, 6);
  const labels = await page.evaluate(async ({ w, t }) => { const G = ENGINE.G, groups = []; G.models[t].alive = 1; G.models[t].w = ENGINE.U(G.models[t]).w; await ENGINE.doRend(G.models[w], G.models[t], groups); return groups.map(g => g.label); }, { w, t });
  expect(labels.some(l => l.includes('Rend →'))).toBe(true);
  expect(app.errors).toEqual([]);
});
