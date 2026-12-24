// Heroic Actions checked against the Rules Manual (2024): Heroic Resolve for an Engaged Hero of a Broken army ,
// the Heroic Strike D3 at the start of the first Combat , a War Beast never moves after Heroic Combat ,
// and the choice to shout With Me! or At the Double!.
const { test, expect, startSmall, dice } = require('./helpers');

const CAP = 0, WARRIORS = [1, 2, 3, 4], ORC = 6;   // Captain of Minas Tirith; his Warriors; Isengard Orc Warrior
test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test.describe('Heroic Resolve and Stand Fast', () => {
  test('an Engaged Hero of a Broken army may Activate only to call Stand Fast', async ({ app }) => {
    const { page } = app;
    await page.evaluate(({ cap, orc }) => {
      const G = ENGINE.G; G.models[cap].x = 0; G.models[cap].z = 10; G.models[orc].x = 0; G.models[orc].z = 9.2;
      G.sides.good.broken = 1; G.models[cap].fx.hresolve = 1; G.ver++;
    }, { cap: CAP, orc: ORC });
    expect(await page.evaluate(id => ENGINE.touching(ENGINE.G.models[id], ENGINE.G.models[6]), CAP)).toBe(true);
    expect(await page.evaluate(id => ENGINE.canActivate(ENGINE.G.models[id]), CAP)).toBe('');
    expect(await page.evaluate(id => ENGINE.beginActivation(ENGINE.G.models[id]).then(ok => ok), CAP)).toBe(false);
    expect(await page.evaluate(id => ENGINE.G.models[id].st.act, CAP)).toBe(2);
    expect(await page.evaluate(() => ENGINE.G.standFast.map(s => s.id))).toContain(CAP);
    expect(await page.evaluate(id => ENGINE.G.models[id].x, CAP)).toBe(0);   // he did not move
    expect(app.errors).toEqual([]);
  });

  test('an Engaged Hero of a Broken army without Heroic Resolve still cannot Activate', async ({ app }) => {
    const { page } = app;
    await page.evaluate(({ cap, orc }) => {
      const G = ENGINE.G; G.models[cap].x = 0; G.models[cap].z = 10; G.models[orc].x = 0; G.models[orc].z = 9.2; G.sides.good.broken = 1; G.ver++;
    }, { cap: CAP, orc: ORC });
    expect(await page.evaluate(id => ENGINE.canActivate(ENGINE.G.models[id]), CAP)).toMatch(/locked in combat/);
  });
});

test.describe('Heroic Strike section', () => {
  test('the D3 is rolled at the start of the first Combat, not when the Heroic Strike is declared', async ({ app }) => {
    const { page } = app;
    await page.evaluate(({ cap, orc }) => {
      const G = ENGINE.G; G.models[cap].x = 0; G.models[cap].z = 10; G.models[orc].x = 0; G.models[orc].z = 9.2; G.models[orc].w = 9; G.ver++;
      G.phase = 'fight'; G.active = G.priority; G.fights = []; G.models[cap].fx.hstrikeDue = 1;
    }, { cap: CAP, orc: ORC });
    expect(await page.evaluate(() => ENGINE.G.models[0].fx.hstrike || 0)).toBe(0);
    await dice(page, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    await page.evaluate(() => { const G = ENGINE.G; ENGINE.pairCombats(); window.__started = ENGINE.openCombat(G.fights[0]); });
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => ENGINE.G.models[0].fx.hstrikeDue)).toBe(0);
    expect(await page.evaluate(() => ENGINE.G.models[0].fx.hstrike)).toBeGreaterThanOrEqual(1);
    expect(await page.evaluate(() => ENGINE.G.log.some(e => /Heroic Strike \+/.test(e.t || e.text || e)))).toBe(true);
    expect(app.errors).toEqual([]);
  });

  test('the Fight Value after Heroic Strike never exceeds 10', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; m.fx.hstrike = 3; m.fx.essence = 'f'; return ENGINE.S(m).f; }, CAP);
    expect(r).toBeLessThanOrEqual(10);
  });
});

test.describe('War Beast and Heroic Combat', () => {
  // good: a Mûmak Leader (id 0) riding a Royal War Mûmak (id 1); evil: an Orc Captain (4) and Orc Warriors (5-8)
  const MUMAK = { good: { key: 'LOM', gen: 'x', warbands: [{ hero: 'mumak_leader', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } };
  test('a War Beast does not move after a successful Heroic Combat, even when its rider declared it', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: MUMAK });
    await page.evaluate(() => { const G = ENGINE.G; G.models[1].x = 0; G.models[1].z = 10; G.models[0].x = 0; G.models[0].z = 10;
      G.models[5].x = 0; G.models[5].z = 8.2; G.models[5].w = 1; G.ver++; });
    await dice(page, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); G.fights[0].hc = [0]; window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => ENGINE.G.models[5].alive)).toBeFalsy();   // the Orc fell
    expect(await page.evaluate(() => ENGINE.G.hcMove || null)).toBeNull();      // the beast does not move; the rider is not in the fight
    expect(app.errors).toEqual([]);
  });
});

test.describe('With Me! and At the Double! are the Hero\'s choice', () => {
  test('a human Hero who keeps quiet does not bind his Warriors with With Me!', async ({ app }) => {
    const { page } = app;
    await page.evaluate(ids => { const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
      put(0, 0, 10); ids.forEach((id, i) => put(id, -2 + i, 13)); G.mv = { sub: 'heroic', queue: [], hero: 0 }; G.active = 'good'; G.ver++;
      window.WT_TEST_SHOUT = 'ask'; window.__ba = ENGINE.beginActivation(G.models[0]); }, WARRIORS);
    await page.locator('#box button[data-v="n"]').click();
    expect(await page.evaluate(() => window.__ba)).toBe(true);
    expect(await page.evaluate(ids => ids.map(id => ENGINE.G.models[id].st.withMe || null), WARRIORS)).toEqual([null, null, null, null]);
    expect(app.errors).toEqual([]);
  });
});
