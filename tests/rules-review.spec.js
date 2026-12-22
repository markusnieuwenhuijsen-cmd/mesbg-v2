// Rules review (PR 26): Crawling while Prone (Rules Manual p.18) and falling over the edge of a drop when there is nowhere
// else to Back Away (p.33-34, Falling p.17).
const { test, expect, startSmall, dice, diceLeft, put } = require('./helpers');

const W = n => ({ side: 'good', uid: 'w_mt', n });
const ORC = n => ({ side: 'evil', uid: 'orc_w', n });
test.beforeEach(async ({ app }) => {
  await startSmall(app.page);
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
});
const get = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: +m.x.toFixed(2), z: +m.z.toFixed(2), prone: !!m.prone, alive: !!m.alive, moved: +(m.st.moved || 0).toFixed(2) }; }, id);

test.describe('Prone models (Rules Manual p.18)', () => {
  test('a Prone model may Crawl 1″ and stays Prone; a longer Crawl is refused', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 10);
    await page.evaluate(id => { const G = ENGINE.G; ENGINE.G.models[id].prone = 1; G.phase = 'move'; G.active = 'good'; G.cur = null; }, a);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 10.8, false, true), a);
    let s = await get(page, a);
    expect(s.prone).toBe(true); expect(s.z).toBeCloseTo(10.8, 1); expect(s.moved).toBeCloseTo(.8, 1);
    await put(page, W(1), 0, 14);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.st = {}; m.prone = 1; m.x = 0; m.z = 10; ENGINE.G.ver++; }, a);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 12, false, true), a);
    s = await get(page, a);
    expect(s.z).toBeCloseTo(10, 1); expect(s.prone).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Backing Away over a drop (Rules Manual p.33-35)', () => {
  test('a loser with nowhere to go but over a ledge is not Trapped: it falls after the Strikes', async ({ app }) => {
    const { page, errors } = app;
    // a big ledge; the loser stands on its east edge with foes to the west, north and south: only the drop is open
    await page.evaluate(() => { ENGINE.LEDGES.push([-5, -5, 0, 5, 1.6]); });
    const a = await put(page, W(0), -.55, 0);
    await put(page, ORC(0), -1.55, 0); await put(page, ORC(1), -.55, -1); await put(page, ORC(2), -.55, 1);
    await dice(page, 1, 6, 6, 6, 1, 1, 1, 1, 1, 1);   // the Orcs win the Duel; their Strikes and the fall do not wound
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const s = await get(page, a);
    expect(s.alive).toBe(true);
    expect(s.x).toBeGreaterThan(0);              // pushed over the edge
    expect(s.prone).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Monstrous Charge (Rules Manual p.89)', () => {
  test('a Cavalry model knocked Prone by Monstrous Charge is Knocked Flying: its rider takes a Strength 3 hit', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), -.55, 0), o = await put(page, ORC(0), -1.55, 0);
    await page.evaluate(({ a, o }) => {
      const G = ENGINE.G, m = G.models[a], t = G.models[o];
      UNITS[m.uid].flags = Object.assign({}, UNITS[m.uid].flags, { monstrousCharge: 1 });   // this Warrior is a Monster for the test
      m.st.charged = 1; m.withered = -2; t.mount = { key: "horse", alive: 1 }; ENGINE.G.ver++;   // Strength 5: stronger than the Orc rider (Strength 3)
    }, { a, o });
    await dice(page, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);   // Good wins; every To Wound and the Strength 3 hit roll 1
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const r = await page.evaluate(id => { const t = ENGINE.G.models[id]; return { prone: !!t.prone, mounted: !!t.mount, knocked: !!t.st.knocked, left: (window.WT_TEST_DICE || []).length }; }, o);
    expect(r.prone).toBe(true);
    expect(r.mounted).toBe(false);
    expect(r.knocked).toBe(true);
    expect(r.left).toBeLessThan(12);             // the rider's Strength 3 hit used a dice
    expect(errors).toEqual([]);
  });
});
