// The NPC's play: mistakes found in test games and what it does now. No rule is changed by any of this.
const { test, expect, startSmall, put } = require('./helpers');

test.describe('moving', () => {
  const sides = {
    good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [{ uid: 'w_mt', opt: 'sh', n: 6 }] }] },
    evil: { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [{ uid: 'uruk_scout', opt: 'sh', n: 4 }] }] }
  };
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides }); });

  test('a model among the trees of a wood still finds a way out towards the enemy', async ({ app }) => {
    const { page } = app;
    // the wood of The Watchtower Ruins: in test games these Uruk-hai stood here all game
    await put(page, { side: 'evil', uid: 'saruman' }, -17.5, -11.3);
    const P = [[-15.9, -12.2], [-17.6, -5.6], [-14.6, -11.2], [-15.5, -3.9]];
    for (let i = 0; i < 4; i++) await put(page, { side: 'evil', uid: 'uruk_scout', n: i }, ...P[i]);
    for (let i = 0; i < 7; i++) await put(page, { side: 'good', uid: i ? 'w_mt' : 'aragorn', n: Math.max(0, i - 1) }, -2 + i, 5);
    const r = await page.evaluate(() => {
      const G = ENGINE.G; G.turn = 4; G.priority = 'evil'; G.active = 'evil'; G.ver++;
      return G.models.filter(m => m.uid === 'uruk_scout').map(m => !AI._dbg.bestMove(m, 'evil').stay);
    });
    expect(r).toEqual([true, true, true, true]);
  });

  test('a Good archer with every enemy locked in combat walks up to the fight instead of standing back', async ({ app }) => {
    const { page } = app;
    const bow = await page.evaluate(() => { const m = ENGINE.G.models.find(o => o.uid === 'w_mt'); m.gear.missile = 'bow'; return m.id; });
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.x = 0; m.z = 18; ENGINE.G.ver++; }, bow);
    // every Uruk-hai is fighting one of the Warriors
    for (let i = 0; i < 4; i++) { await put(page, { side: 'evil', uid: 'uruk_scout', n: i }, -3 + 2 * i, 0); await put(page, { side: 'good', uid: 'w_mt', n: i + 1 }, -3 + 2 * i, 1); }
    await put(page, { side: 'evil', uid: 'saruman' }, 8, -1); await put(page, { side: 'good', uid: 'aragorn' }, 8, 0);
    const v = await page.evaluate(id => { const G = ENGINE.G, m = G.models[id]; G.turn = 3; G.priority = 'good'; G.active = 'good'; G.ver++;
      return [AI._dbg.posValue(m, 0, 18, 'good'), AI._dbg.posValue(m, 0, 12, 'good')]; }, bow);
    expect(v[1]).toBeGreaterThan(v[0]);
  });

  test('moving first, a model fears a spot where three enemies can charge it more than moving second', async ({ app }) => {
    const { page } = app;
    for (let i = 0; i < 3; i++) await put(page, { side: 'good', uid: 'w_mt', n: i }, -2 + 2 * i, 6);
    await put(page, { side: 'evil', uid: 'uruk_scout', n: 0 }, 0, -10);
    const v = await page.evaluate(() => { const G = ENGINE.G, m = G.models.find(o => o.uid === 'uruk_scout'); G.turn = 3; G.active = 'evil'; G.ver++;
      G.priority = 'evil'; const first = AI._dbg.posValue(m, 0, 0, 'evil') - AI._dbg.posValue(m, 0, -8, 'evil');
      G.priority = 'good'; G.ver++; const second = AI._dbg.posValue(m, 0, 0, 'evil') - AI._dbg.posValue(m, 0, -8, 'evil');
      return { first, second }; });
    expect(v.first).toBeLessThan(v.second);
  });
});

test.describe('striking', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page); });

  test('two strikers against two Trapped Orcs share them out instead of both hitting the same one', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, a = G.models[1], b = G.models[2], t1 = G.models[6], t2 = G.models[7];
      return AI.strikeAim([{ m: a, tg: [t1, t2] }, { m: b, tg: [t1, t2] }], new Set([6, 7]), 'good');
    });
    expect(r[1]).not.toBe(r[2]);
  });

  test('the NPC aims at the enemy Hero when its Strikes can slay him', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, a = G.models[1], cap = G.models[5], orc = G.models[6];
      cap.w = 1; cap.F = 0;   // the Orc Captain is down to his last Wound and has no Fate left
      return AI.strikeAim([{ m: a, tg: [orc, cap] }], new Set([5, 6]), 'good');
    });
    expect(r[1]).toBe(5);
  });
});
