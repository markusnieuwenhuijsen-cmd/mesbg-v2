// Balance: the sample armies are legal and close in points, and the NPC plays sensibly against
// Saruman's once-per-game Conjure Lightning. Official profiles and points are never changed here.
const { test, expect, startSmall, put } = require('./helpers');

// Wraiths on Wings cannot come closer to 500: two models with every option cost 425 points, and the cheapest three cost 510 (two Ringwraiths and the Witch-king, each 120 + 50).
// Desolator of the North is Smaug alone, 700 points: it can only be played at 700 points or more.
test('every sample army is a legal list of 500 points or less (Smaug: 700)', async ({ app }) => {
  const res = await app.page.evaluate(() => Object.keys(WTB.PRESETS).map(key => {
    const side = ARMY[key].side, sides = { [side]: WTB.preset(key) }, lists = { [side]: key }, lim = key === 'DS' ? 700 : 500;
    const c = WTB.check(side, sides, lists, lim);
    return { key, pts: c.pts, err: c.err, lim };
  }));
  for (const r of res) {
    expect(r.err, r.key).toEqual([]);
    expect(r.pts, r.key).toBeLessThanOrEqual(r.lim);
    if (r.key === 'WOW') expect(r.pts, r.key).toBe(425);
    else expect(r.pts, r.key).toBeGreaterThanOrEqual(r.lim - 20);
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

test.describe('the Balrog does not stay behind', () => {
  const sides = {
    good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
    evil: { key: 'DM', gen: 'The Balrog', warbands: [{ hero: 'balrog', opts: [], f: [{ uid: 'gob_w', opt: 'sh', n: 8 }] }] }
  };

  test('set up for a game, it stands clear of terrain with no Goblin in its way forward', async ({ app }) => {
    const res = await app.page.evaluate(sides => {
      const out = [];
      for (const scenario of ['to_the_death', 'domination', 'destroy_supplies']) {
        window.startGame({ limit: 500, scenario, sides: { good: sides.good, evil: { key: 'DM', gen: 'The Balrog', warbands: WTB.preset('DM') } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
        const G = ENGINE.G, b = G.models.find(m => m.uid === 'balrog'), band = G.models.filter(m => m.side === 'evil' && m.wb === b.wb && m !== b);
        out.push({ scenario, blocked: ENGINE.blockedAt(b.x, b.z, b), ahead: !band.some(m => m.z > b.z && Math.abs(m.x - b.x) < m.r + b.r), far: band.filter(m => Math.hypot(m.x - b.x, m.z - b.z) - m.r - b.r > 6).length, problems: G.models.filter(m => ENGINE.blockedAt(m.x, m.z, m)).length });
      }
      return out;
    }, sides);
    for (const r of res) expect(r, r.scenario).toEqual({ scenario: r.scenario, blocked: '', ahead: true, far: 0, problems: 0 });
  });

  test('boxed in by its own Goblins, it waits for them to move and then advances', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides });
    for (let i = 0; i < 5; i++) await put(page, { side: 'good', uid: i ? 'w_mt' : 'cap_mt', n: Math.max(0, i - 1) }, -4 + i * 2, 12);
    await put(page, { side: 'evil', uid: 'balrog' }, 0, -16);
    // eight Goblins in a ring round the Balrog: the gaps between them are far narrower than its base
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; await put(page, { side: 'evil', uid: 'gob_w', n: i }, Math.sin(a) * 1.8, -16 + Math.cos(a) * 1.8); }
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'balrog');
      const clear = ENGINE.blockedAt(b.x, b.z, b);
      G.priority = 'evil'; G.active = 'evil'; G.ver++;
      await AI.movePhase('evil');
      return { clear, z: b.z, moved: !!b.st.moved };
    });
    expect(r.clear).toBe('');
    expect(r.moved).toBe(true);
    expect(r.z).toBeGreaterThan(-16 + 3);
  });
});
