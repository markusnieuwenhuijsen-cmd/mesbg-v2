// Swift Parry (Rúmil, Lothlórien; TTA keyword): Rúmil MAY force the enemy to re-roll one Duel dice. It is never forced on a 1–3.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const LL = { good: { key: 'LL', gen: 'Rúmil, Warden of Caras Galadhon', warbands: [{ hero: 'rumil', opts: [], f: [{ uid: 'lor_w', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] } };

async function duel(page, dieList) {
  await startSmall(page, { sides: LL });
  const ids = await page.evaluate(() => ({ r: ENGINE.G.models.find(m => m.uid === 'rumil').id, o: ENGINE.G.models.find(m => m.uid === 'orc_cap').id }));
  await page.evaluate(({ r, o }) => { for (const [id, x, z] of [[r, 21, 10], [o, 21, 9]]) { const m = ENGINE.G.models[id]; m.x = x; m.z = z; } ENGINE.G.ver++; }, ids);
  await dice(page, ...dieList);
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ENGINE.G.log.slice(0, 20).map(e => e.t || e.text || e).join(' | '));
}

test.describe('Swift Parry (TTA keyword)', () => {
  test('the enemy’s highest dice of 6 is made to re-roll', async ({ app }) => {
    const { page, errors } = app;
    const log = await duel(page, [1, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
    expect(log).toContain('Swift Parry');
    expect(errors).toEqual([]);
  });
  test('a 1 is never forced to re-roll (a re-roll of a 1 can only make the dice worse)', async ({ app }) => {
    const { page, errors } = app;
    const left0 = 12;
    const log = await duel(page, [1, 1, 1, 1, 1, 1, 1, 1, 6, 6, 6, 6]);
    expect(log).not.toContain('Swift Parry');
    expect(await diceLeft(page)).toBeGreaterThan(left0 - 12);   // not all dice used: no forced re-roll
    expect(errors).toEqual([]);
  });
});
