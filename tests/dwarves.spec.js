// Dwarf units that several lists share, as Tabletop Admiral lists them. The lists here are made up, so that a unit can be tested before its army is open.
const { test, expect, startSmall } = require('./helpers');

const start = async (page, key) => {
  await page.evaluate(k => { ARMY[k] = Object.assign({ naam: k, side: 'good', warriors: [], regels: [] }, ARMY[k], { heroes: Object.assign({ dwarf_king: 'valour' }, (ARMY[k] || {}).heroes) }); }, key);
  await startSmall(page, { sides: {
    good: { key, gen: 'Dwarf King', warbands: [{ hero: 'dwarf_king', opts: key === 'KD' ? ['tw'] : [], f: [] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
  } });
};

test('the Dwarf King: profile and Dwarven Lords in each list', async ({ app }) => {
  const { page } = app;
  expect(await page.evaluate(() => { const u = UNITS.dwarf_king; return [u.pts, u.stats.join(), u.mwf.join(), u.heroics.join()]; })).toEqual([85, '5,6,4,4,8,2,2,4,4', '2,2,2', 'Heroic March,Heroic Resolve']);
  const seen = {};
  for (const key of ['IH', 'KD', 'AT']) {
    await start(page, key);
    seen[key] = await page.evaluate(() => { const m = ENGINE.G.models.find(o => o.uid === 'dwarf_king'); return [ENGINE.courageAuto(m, 'broken'), ENGINE.flag(m, 'ancientEnemies') || '', m.gear.missile || '', FigModel.covers(m)]; });
  }
  expect(seen).toEqual({ IH: ['Fearless', '', '', true], KD: ['', '', 'tweapon', true], AT: ['', 'Orc', '', true] });
  expect(app.errors).toEqual([]);
});

/* the later Kings of Erebor, in a made-up list with an Iron Hills Captain and a Dwarf King beside them */
const kings = async page => {
  await page.evaluate(() => { ARMY.XX = { naam: 'XX', side: 'good', heroes: { dain_king: 'legend', thorin3: 'valour', erebor_cap: 'fortitude', iron_hills_captain: 'fortitude' }, warriors: ['erebor_w'], regels: [] }; });
  await startSmall(page, { sides: {
    good: { key: 'XX', gen: 'Dáin Ironfoot, King Under the Mountain', warbands: [{ hero: 'dain_king', opts: [], f: [{ uid: 'erebor_w', n: 1 }] }, { hero: 'thorin3', opts: [], f: [] }, { hero: 'erebor_cap', opts: [], f: [] }, { hero: 'iron_hills_captain', opts: [], f: [] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
  } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    window.at = (uid, x, z) => { const m = ENGINE.G.models.find(o => o.uid === uid); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};

test('Dáin, King Under the Mountain, and Thorin III Stonehelm: profiles, rule texts and figures', async ({ app }) => {
  const { page } = app;
  const P = await page.evaluate(() => ['dain_king', 'thorin3'].map(k => { const u = UNITS[k]; return [u.name, u.pts, u.stats.join(), u.mwf.join(), u.heroics.join(), u.kw.join(), u.rules.every(r => (RULE_TEXT[r] || [])[1] === 1)]; }));
  expect(P).toEqual([
    ['Dáin Ironfoot, King Under the Mountain', 130, '5,6,4,4,8,3,3,3,4', '3,3,1', 'Heroic Challenge,Heroic Resolve,Heroic Strength,Heroic Strike', 'Dwarf,Erebor,Infantry', true],
    ['Thorin III Stonehelm', 110, '5,6,4,4,9,3,2,4,5', '3,3,3', 'Heroic Defence,Heroic Strength,Heroic Strike', 'Dwarf,Erebor,Infantry', true]]);
  await kings(page);
  expect(await page.evaluate(() => ['dain_king', 'thorin3'].map(u => FigModel.covers(ENGINE.G.models.find(m => m.uid === u))))).toEqual([true, true]);
  expect(app.errors).toEqual([]);
});

test('Dáin’s Stand Fast covers the battlefield: Warriors and Erebor Heroes, no other Heroes', async ({ app }) => {
  const { page } = app; await kings(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = {}; G.sides.good.broken = 1;
    const d = at('dain_king', -20, 22); await ENGINE.beginActivation(d); ENGINE.finishActivation(d);
    let z = 15; out.calls = G.standFast.map(s => s.r); for (const u of ['erebor_w', 'erebor_cap', 'iron_hills_captain']) { const m = at(u, 12, z += 2); m.M = m.W = 0; window.WT_TEST_DICE = [1, 1, 1, 1]; out[u] = await ENGINE.beginActivation(m); if (m.alive) ENGINE.finishActivation(m); }
    return out;
  });
  expect(r).toEqual({ calls: [99], erebor_w: true, erebor_cap: true, iron_hills_captain: false });   // the last one takes a Courage Test, and flees on a 2
});

test('Venerable: the lowest of two dice counts for a Jump or Climb Test', async ({ app }) => {
  const { page } = app; await kings(page);
  const r = await page.evaluate(async () => {
    ENGINE.LOWWALLS.push([-1, -1.2, 1, 1.2, .8, 'barricade']);
    const run = async (uid, ...dice) => { const m = at(uid, 0, -3); m.M = 0; m.st = {}; window.WT_TEST_DICE = dice; const r = await ENGINE.obstacleTests(m, [[0, -3], [0, 3]], false); return [!!r.failed, window.WT_TEST_DICE.length]; };
    return { low: await run('dain_king', 5, 1), high: await run('dain_king', 4, 3), other: await run('thorin3', 5, 1) };
  });
  expect(r).toEqual({ low: [true, 0], high: [false, 0], other: [false, 1] });
});

test('Cool-headed: on a 5+ a Heroic Action is free, on a 4 it costs Might', async ({ app }) => {
  const { page } = app;
  for (const [die, left] of [[5, 3], [4, 2]]) {
    await kings(page);
    await page.evaluate(die => {
      const G = ENGINE.G, t = at('thorin3', 0, 0), o = at('orc_w', 0, 1); G.phase = 'fight'; ENGINE.pairCombats(); window.WT_TEST_DICE = [die];
      window.__t = t.id; window.__dec = null; ENGINE.declareHeroics('fight').then(d => { window.__dec = d; });
    }, die);
    const id = await page.evaluate(() => window.__t);
    await page.locator(`#box input[name="h${id}"][value="Heroic Strike"]`).check({ force: true });
    await page.locator('#box button[data-v="ok"]').click();
    await page.waitForFunction(() => window.__dec);
    expect(await page.evaluate(() => ENGINE.G.models[window.__t].M)).toBe(left);
  }
});

test('Cool-headed: he may change his action when an enemy declares one after him', async ({ app }) => {
  const { page } = app; await kings(page);
  await page.evaluate(() => {
    const G = ENGINE.G, t = at('thorin3', 0, 0), o = at('orc_cap', 0, 1); window.__t = t.id; window.__o = o.id; G.phase = 'fight'; ENGINE.pairCombats();
    window.__ch = ENGINE.coolHeaded; window.__run = when => { const dec = { [t.id]: 'Heroic Combat', [o.id]: 'Heroic Strike' }; window.__out = null; ENGINE.coolHeaded(dec, 'fight', when).then(() => { window.__out = dec[t.id]; }); };
    window.__run({ [t.id]: 1, [o.id]: 2 });
  });
  await page.locator('#box button[data-v="Heroic Strike"]').click();
  await page.waitForFunction(() => window.__out);
  expect(await page.evaluate(() => window.__out)).toBe('Heroic Strike');
  // the enemy declared first, or at the same time: no question
  await page.evaluate(() => window.__run({ [window.__t]: 1, [window.__o]: 1 }));
  await page.waitForFunction(() => window.__out);
  expect(await page.evaluate(() => window.__out)).toBe('Heroic Combat');
  // the NPC answers a Heroic Strike in his own Combat with a Strike
  expect(await page.evaluate(() => { const G = ENGINE.G; G.ctrl.good = 'ai'; window.__run({ [window.__t]: 0, [window.__o]: 1 }); return new Promise(ok => setTimeout(() => ok(window.__out), 300)); })).toBe('Heroic Strike');
  expect(app.errors).toEqual([]);
});
