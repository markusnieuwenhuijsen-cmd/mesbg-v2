// The Troll Brute (Army of Gundabad): a War Beast ridden by an Orc Commander. Profiles from Tabletop Admiral, War Beast rules from the
// Rules Manual p.93-98: Trample with 2 Strength 10 hits, the Stampede test on the Commander's Courage, and what happens when either falls.
const { test, expect, startSmall, dice } = require('./helpers');

const SIDES = { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] }] },
  evil: { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [{ hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 2, opt: 'sh' }] }, { hero: 'troll_brute', opts: [], f: [] }] } };

test.describe('the Troll Brute', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: SIDES });
    await app.page.evaluate(() => {
      for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'gund_brute'), c = G.models.find(m => m.uid === 'troll_brute');
      G.models.forEach((m, i) => { if (m !== b && m !== c) { m.x = m.side === 'good' ? 40 : -40; m.z = -20 + i * 2; } });
      b.x = 0; b.z = 0; b.rot = 0; ENGINE.syncAboard(b); G.active = 'evil'; G.priority = 'evil'; G.ver++;
      window.BR = b; window.CO = c;
    });
  });

  test('the entry of 120 points is an Independent Hero without a warband, and puts two models on the table', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const chk = f => WTB.check('evil', { evil: [{ hero: 'azog', opts: ['harm'], f: [] }, { hero: 'troll_brute', opts: [], f }] }, { evil: 'GUN' }, 700);
      return { tier: ARMY.GUN.heroes.troll_brute, mwf: UNITS.troll_brute.mwf, heroics: UNITS.troll_brute.heroics, pts: chk([]).pts, ok: chk([]).err, led: chk([{ uid: 'gundabad_orc_warrior', n: 1, opt: 'sh' }]).err.length,
        on: CO.on === BR.id, cmd: BR.cmd === CO.id, r: BR.r, dom: ENGINE.dominance(BR), howdah: !!BR.howdah, flags: ['warBeast', 'monster', 'largeTarget', 'terror', 'fearless', 'immovable'].every(f => ENGINE.flagOf(BR, f)) };
    });
    expect(r).toEqual({ tier: 'independent', mwf: [1, 1, 1], heroics: ['Heroic March'], pts: 305, ok: [], led: expect.any(Number), on: true, cmd: true, r: 1.6, dom: 5, howdah: false, flags: true });
    expect(r.led).toBeGreaterThan(0);
  });

  test('Trample: two Strength 10 hits on the model in its way, and the Commander rides along', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => { const c = ENGINE.G.models.find(m => m.uid === 'cap_mt'); c.x = 0; c.z = 5; c.w = 9; c.F = 0; ENGINE.G.ver++; });
    await dice(page, 6, 6, 6, 6, 6, 6);
    const r = await page.evaluate(async () => { const c = ENGINE.G.models.find(m => m.uid === 'cap_mt'); await ENGINE.doTrample(BR, 0, 10); return { lost: 9 - c.w, moved: BR.z > 1, stopped: Math.abs(c.z - BR.z - BR.r - c.r) < .1, charged: BR.st.charged, ride: Math.hypot(CO.x - BR.x, CO.z - BR.z) < .5 }; });
    expect(r).toEqual({ lost: 2, moved: true, stopped: true, charged: 1, ride: true });
    expect(errors).toEqual([]);
  });

  test('Stampede: a Wound tests the Commander’s Courage; without a Commander the Troll itself is Fearless', async ({ app }) => {
    const { page } = app;
    await dice(page, 1, 1);
    expect(await page.evaluate(async () => { CO.M = CO.W = 0; await ENGINE.stampedeTest(BR, []); return BR.stampede; })).toBe(1);
    await dice(page, 1, 1);
    expect(await page.evaluate(async () => { BR.stampede = 0; ENGINE.kill(CO); await ENGINE.stampedeTest(BR, []); return [BR.stampede, !!BR.alive]; })).toEqual([0, true]);
  });

  test('a slain Troll Brute throws its Commander: he takes Falling Damage and lies Prone', async ({ app }) => {
    const { page, errors } = app;
    await dice(page, 1, 1, 1, 1, 1, 1, 1, 1);
    const r = await page.evaluate(async () => { ENGINE.kill(BR); await ENGINE.beastSlain(BR, []); return { on: CO.on, alive: !!CO.alive, prone: !!CO.prone }; });
    expect(r).toEqual({ on: null, alive: true, prone: true });
    expect(errors).toEqual([]);
  });

  test('its sculpt shows the rider only while someone rides it', async ({ app }) => {
    const r = await app.page.evaluate(() => { const a = FigModel.kindOf(BR); ENGINE.kill(CO); return [a, FigModel.kindOf(BR), Object.keys(FigFiles.table().gund_brute).sort()]; });
    expect(r).toEqual(['ridden', 'hero', ['hero', 'ridden']]);
  });
});
