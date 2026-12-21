// Balance: the sample armies are legal and close in points, and the NPC plays sensibly against
// Saruman's once-per-game Conjure Lightning. Official profiles and points are never changed here.
const { test, expect, startSmall, put } = require('./helpers');

test('every sample army is a legal list of 500 points or less', async ({ app }) => {
  const res = await app.page.evaluate(() => Object.keys(WTB.PRESETS).map(key => {
    const side = ARMY[key].side, sides = { [side]: WTB.preset(key) }, lists = { [side]: key };
    const c = WTB.check(side, sides, lists, 500);
    return { key, pts: c.pts, err: c.err };
  }));
  for (const r of res) {
    expect(r.err, r.key).toEqual([]);
    expect(r.pts, r.key).toBeLessThanOrEqual(500);
    expect(r.pts, r.key).toBeGreaterThanOrEqual(480);
  }
});

test.describe('spreading out against Conjure Lightning', () => {
  const sides = {
    good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [{ uid: 'w_mt', opt: 'sh', n: 4 }] }] },
    evil: { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [{ uid: 'uruk_scout', opt: 'sh', n: 4 }] }] }
  };
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides });
    const { page } = app;
    await put(page, { side: 'evil', uid: 'saruman' }, 0, -20);
    for (let i = 0; i < 4; i++) await put(page, { side: 'good', uid: 'w_mt', n: i }, -3 + i * 1.1, 10);
  });
  const risk = (page, x, z, dN) => page.evaluate(({ x, z, dN }) => {
    const m = ENGINE.G.models.find(o => o.uid === 'aragorn'); return AI._dbg.lightningRisk(m, x, z, 'good', dN);
  }, { x, z, dN });

  test('a spot packed among friends counts as risky while the lightning is unused', async ({ app }) => {
    const { page } = app;
    expect(await risk(page, -1.3, 11, 20)).toBeGreaterThan(0);
    expect(await risk(page, 12, 11, 20)).toBe(0);           // far from everyone: no risk
  });

  test('no risk once the lines have met, once it is used, or without Saruman', async ({ app }) => {
    const { page } = app;
    expect(await risk(page, -1.3, 11, 6)).toBe(0);           // the enemy is close: close up for the fight
    await page.evaluate(() => { ENGINE.G.sides.evil.voice.lightning = 1; });
    expect(await risk(page, -1.3, 11, 20)).toBe(0);
    await page.evaluate(() => { ENGINE.G.sides.evil.voice.lightning = 0; ENGINE.G.models.find(o => o.uid === 'saruman').alive = 0; });
    expect(await risk(page, -1.3, 11, 20)).toBe(0);
  });
});
