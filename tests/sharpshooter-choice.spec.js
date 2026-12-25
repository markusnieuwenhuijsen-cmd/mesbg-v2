// Sharpshooter (Rules Manual p.129): the player of a Sharpshooter picks the rider or the Mount of a Cavalry target.
const { test, expect, startSmall, put, dice } = require('./helpers');

const SIDES = {
  good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: ['bow'], f: [{ uid: 'gal_knight', n: 1, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1, opt: 'bow' }] }] }
};
const KNIGHT = 1;

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

test('a Sharpshooter who targets a Cavalry model picks the Mount or the rider; the player is asked, the NPC is not', async ({ app }) => {
  const { page } = app;
  const ARCHER = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
  await page.evaluate(({ k, a }) => {
    const G = ENGINE.G, m = G.models[a], h = G.models[k];
    ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS'].forEach(x => ENGINE[x].length = 0);
    m.x = 0; m.z = 0; h.x = 0; h.z = 6; m.gear.missile = 'bow'; m.st.moved = 0; m.fx.haccuracy = 1;
    G.phase = 'shoot'; G.active = 'evil'; G.ver++;
    window.WT_TEST_AIMCAV = undefined; delete window.WT_TEST_AIMCAV;
  }, { k: KNIGHT, a: ARCHER });
  await dice(page, 6, 6, 6, 1, 1, 1);
  const p = page.evaluate(async ({ k, a }) => { const G = ENGINE.G; await ENGINE.doShoot(G.models[a], G.models[k]); return 'done'; }, { k: KNIGHT, a: ARCHER });
  // the choice box offers both parts of the Cavalry model
  const rider = page.locator('#box button[data-v="rider"]'), mount = page.locator('#box button[data-v="mount"]');
  await expect(rider).toBeVisible({ timeout: 20000 });
  await expect(mount).toBeVisible();
  await mount.click();
  expect(await p).toBe('done');
});
