// Scenarios: Victory Points for To the Death!, Domination and Destroy the Supplies, Broken armies and Dominant.
const { test, expect, startSmall } = require('./helpers');

// models in the default small roster: 0 Captain of Minas Tirith (General), 1-4 Warriors of Minas Tirith | 5 Orc Captain (General), 6-9 Orc Warriors
const CAP = 0, ORC_CAP = 5, ORCS = [6, 7, 8, 9];

const kill = (page, ids) => page.evaluate(ids => { for (const id of ids) ENGINE.G.models[id].alive = 0; ENGINE.G.ver++; }, ids);
const score = page => page.evaluate(() => ENGINE.scoreVP());
const rowsOf = (r, side) => Object.fromEntries(r.rows[side].map(([t, n]) => [t, n]));

test.describe('To the Death!', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page); });

  test('no casualties: each side scores only for the enemy having no banner', async ({ app }) => {
    const r = await score(app.page);
    expect(r.vp).toEqual({ good: 2, evil: 2 });
    expect(rowsOf(r, 'good')).toEqual({ 'enemy has no banner left': 2 });
  });

  test('slaying the General, Breaking the army and slaying Heroes all score', async ({ app }) => {
    const { page } = app;
    await kill(page, [ORC_CAP, 6, 7]);                     // 3 of 5 lost: more than half, so Evil is Broken
    expect(await page.evaluate(() => ENGINE.brokenNow('evil'))).toBe(true);
    expect(await page.evaluate(() => ENGINE.brokenNow('good'))).toBe(false);
    const r = await score(page);
    expect(rowsOf(r, 'good')).toEqual({ 'enemy General slain': 5, 'enemy Broken, we are not': 5, 'enemy has no banner left': 2, 'enemy Heroes slain': 1 });
    expect(r.vp).toEqual({ good: 13, evil: 2 });
  });

  test('an army is Broken only when more than half of it is lost', async ({ app }) => {
    const { page } = app;
    await kill(page, [6, 7]);                              // 2 of 5: not yet
    expect(await page.evaluate(() => ENGINE.brokenNow('evil'))).toBe(false);
    await kill(page, [8]);
    expect(await page.evaluate(() => ENGINE.brokenNow('evil'))).toBe(true);
  });

  test('a wounded General scores 1, a badly wounded one 3', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.lost = 1; m.w = 2; }, ORC_CAP);
    expect(rowsOf(await score(page), 'good')['enemy General wounded']).toBe(1);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.lost = 2; m.w = 1; }, ORC_CAP);
    expect(rowsOf(await score(page), 'good')['enemy General badly wounded']).toBe(3);
  });

  test('both armies Broken: 3 points each instead of 5', async ({ app }) => {
    const { page } = app;
    await kill(page, [1, 2, 3, 6, 7, 8]);
    const r = await score(page);
    expect(rowsOf(r, 'good')['enemy Broken']).toBe(3);
    expect(rowsOf(r, 'evil')['enemy Broken']).toBe(3);
  });

  test('reducing the enemy to 25% scores 3, and the most a side can score is 20', async ({ app }) => {
    const { page } = app;
    await kill(page, [ORC_CAP, 6, 7, 8]);                  // 1 of 5 left
    const r = await score(page);
    expect(rowsOf(r, 'good')['enemy reduced to 25%']).toBe(3);
    expect(r.vp.good).toBeLessThanOrEqual(20);
  });

  test('a banner still flying: 1 point, and more banners than the enemy: 2', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { ENGINE.G.models[1].gear.banner = 1; });
    const r = await score(page);
    expect(rowsOf(r, 'good')['more banners than the enemy']).toBe(2);
    expect(rowsOf(r, 'evil')['enemy has no banner left']).toBeUndefined();
  });
});

test.describe('Domination', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { scenario: 'domination' }); });

  test('five objectives, the first in the centre, the others mirrored through it', async ({ app }) => {
    const obj = await app.page.evaluate(() => ENGINE.G.obj.map(o => [o.x, o.z]));
    expect(obj.length).toBe(5);
    expect(obj[0]).toEqual([0, 0]);
    expect(obj[1][0]).toBeCloseTo(-obj[2][0]); expect(obj[1][1]).toBeCloseTo(-obj[2][1]);
    expect(obj[3][0]).toBeCloseTo(-obj[4][0]); expect(obj[3][1]).toBeCloseTo(-obj[4][1]);
  });

  test('objective points: 3 when alone, 2 for twice as many, 1 for more', async ({ app }) => {
    const p = await app.page.evaluate(() => [[0, 0], [1, 0], [4, 2], [5, 2], [3, 2], [2, 2], [1, 2]].map(([f, e]) => ENGINE.objPoints(f, e)));
    expect(p).toEqual([0, 3, 2, 2, 1, 0, 0]);
  });

  test('models within 3" of an objective count for it', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, o = G.obj[0];
      Object.assign(G.models[1], { x: 2, z: 1 }); Object.assign(G.models[2], { x: -2, z: 1 });   // two Warriors, 1.5-2" away
      Object.assign(G.models[6], { x: 0, z: -3 });                                              // one Orc, 2" away
      Object.assign(G.models[7], { x: 0, z: -4.5 });                                            // one Orc, 3.5" away: too far
      G.ver++;
      return { good: ENGINE.objCount(o, 'good', 3), evil: ENGINE.objCount(o, 'evil', 3), holder: ENGINE.objHolder(o), vp: ENGINE.scoreVP() };
    });
    expect(r).toMatchObject({ good: 2, evil: 1, holder: 'good' });
    expect(Object.fromEntries(r.vp.rows.good)['objective 1 (centre): 2 against 1']).toBe(2);   // twice as many
  });

  test('Men of the West, The Final Stand: Infantry within 3" of a Hero count double (Dominant 2)', async ({ app }) => {
    const { page } = app;
    const d = await page.evaluate(() => {
      const G = ENGINE.G, w = G.models[1], cap = G.models[0];
      Object.assign(w, { x: 2, z: 1 }); G.ver++;
      const alone = ENGINE.dominance(w);
      Object.assign(cap, { x: 4, z: 1 }); G.ver++;
      return { alone, near: ENGINE.dominance(w), orc: ENGINE.dominance(G.models[6]) };
    });
    expect(d).toEqual({ alone: 1, near: 2, orc: 1 });
  });

  test('the General is worth 2 here, not 5', async ({ app }) => {
    const { page } = app;
    await kill(page, [ORC_CAP]);
    expect(rowsOf(await score(page), 'good')['enemy General slain']).toBe(2);
  });
});

test.describe('Destroy the Supplies', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { scenario: 'destroy_supplies' }); });

  test('three Supply Markers per army, on its own half', async ({ app }) => {
    const s = await app.page.evaluate(() => ENGINE.G.obj.map(o => ({ side: o.side, z: Math.sign(o.z) })));
    expect(s.filter(o => o.side === 'good').length).toBe(3);
    expect(s.filter(o => o.side === 'evil').length).toBe(3);
    expect(s.every(o => o.z === (o.side === 'good' ? 1 : -1))).toBe(true);
  });

  test('3 points per enemy marker burnt, and 1 for burning more than the enemy', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { const ev = ENGINE.G.obj.filter(o => o.side === 'evil'); ev[0].gone = 1; ev[1].gone = 1; });
    const r = await score(page);
    expect(rowsOf(r, 'good')).toMatchObject({ '2 enemy Supply Markers destroyed': 6, 'destroyed more supplies than the enemy': 1 });
    expect(r.vp.good).toBe(6 + 1 + 2);                     // + 2 for the enemy having no banner
  });
});
