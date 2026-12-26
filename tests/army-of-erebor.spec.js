// Army of Erebor as Tabletop Admiral lists it: units, tiers, options and army rules. Dice are fixed in each test.
// Dáin and Thorin III are tested in tests/dwarves.spec.js, the Iron Hills units in tests/iron-hills.spec.js and the Champions of Erebor with their own list.
const { test, expect, startSmall, diceLeft, seedNpc } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const DAIN = 'Dáin Ironfoot, King Under the Mountain';
const SIDES = {
  good: { key: 'AE', gen: DAIN, warbands: [wb('dain_king', [], [{ uid: 'iron_hills_warrior', opt: 'shsp', n: 3 }]), wb('thorin3'), wb('gimli'), wb('gloin_ch'), wb('dwarf_king'), wb('iron_hills_captain')] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [{ uid: 'orc_w', opt: '', n: 3 }])] }
};
/* an empty table, everyone far off it; at() puts one model on its spot */
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    ENGINE.G.models.forEach((m, i) => { m.x = 200 + i * 20; m.z = 200; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n]; window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};
async function fight(page, rolls) {
  await page.evaluate(rolls => { const G = ENGINE.G; window.WT_TEST_DICE = rolls; G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); }, rolls);
  const roll = page.locator('#box button[data-v="go"]');
  await expect(roll.or(page.locator('#duelGo'))).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await page.locator('#duelGo').click();
  await page.waitForFunction(() => ENGINE.G.fights[0].done);
}

test('units, points, Heroic tiers and options in this list', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.AE, here = o => !o.onlyIn || o.onlyIn.includes('AE');
    return Object.fromEntries(Object.keys(A.heroes).concat(A.warriors).map(k => [k, [UNITS[k].pts, A.heroes[k] || '', (UNITS[k].opts || []).filter(here).map(o => o.id + o.pts).join()].join('|')]));
  });
  expect(r).toEqual({
    dain_king: '130|legend|', thorin3: '110|valour|', dwarf_king: '85|valour|', dwalin_ch: '110|valour|', gimli: '100|fortitude|', gloin_ch: '100|fortitude|', nori_ch: '75|fortitude|', dori_ch: '75|fortitude|',
    bifur_ch: '65|fortitude|', bofur_ch: '65|fortitude|', iron_hills_captain: '80|fortitude|mattock0',
    iron_hills_warrior: '10||shsp2,mattock1,xbow2,bsh26,banner25', iron_hills_goat_rider: '20||mattock0'
  });
  expect(app.errors).toEqual([]);
});

test('the builder: the sample army is legal, Dáin is the General, no Chariot, no Elven cloak and no Troll Brute', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = good => WTB.check('good', { good }, { good: 'AE' }, 900), w = (hero, opts = [], f = []) => ({ hero, opts, f }), p = WTB.check('good', { good: WTB.preset('AE') }, { good: 'AE' }, 500);
    return { preset: [p.err, p.pts, p.gen], gen: c([w('thorin3'), w('dain_king')]).gen, alone: c([w('iron_hills_captain')]).err, car: c([w('iron_hills_captain', ['chariot'])]).err.length, cloak: c([w('gimli', ['cloak'])]).err.length,
      troll: (UNITS.bofur_ch.opts || []).filter(o => !o.onlyIn || o.onlyIn.includes('AE')).length, open: OPEN_LISTS.army_of_erebor, listed: LISTS.some(l => l.id === 'army_of_erebor') };
  });
  expect(r).toEqual({ preset: [[], 492, DAIN], gen: DAIN, alone: [], car: 1, cloak: 1, troll: 0, open: 'AE', listed: true });
});

test('every Dwarf gains the Erebor keyword and keeps his own; Dáin’s Stand Fast holds the Heroes, and the Dwarf King hates Orcs', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = {}, good = G.models.filter(m => m.side === 'good');
    out.erebor = good.every(m => ENGINE.kwHas(m, 'Erebor')); out.orcs = G.models.some(m => m.side === 'evil' && ENGINE.kwHas(m, 'Erebor'));
    out.keeps = [ENGINE.kwHas(g('iron_hills_warrior'), 'Iron Hills'), ENGINE.kwHas(g('gimli'), 'Fellowship')]; out.king = ENGINE.flag(g('dwarf_king'), 'ancientEnemies');
    G.sides.good.broken = 1; const d = at('dain_king', -20, 22); await ENGINE.beginActivation(d); ENGINE.finishActivation(d);
    let z = 15; for (const u of ['gimli', 'iron_hills_captain']) { const m = at(u, 12, z += 2); m.M = m.W = 0; window.WT_TEST_DICE = [1, 1]; out[u] = await ENGINE.beginActivation(m); if (m.alive) ENGINE.finishActivation(m); }
    return out;
  });
  expect(r).toEqual({ erebor: true, orcs: false, keeps: [true, true], king: 'Orc', gimli: true, iron_hills_captain: true });
});

test('Wall of Steel: +1 To Wound for the Supporting model only', async ({ app }) => {
  const { page } = app;
  // Strength 4 against Defence 4 wounds on a 4+: a 3 wounds with the +1 of a Supporting model, not without it
  for (const [mine, support, dead] of [[1, 3, true], [3, 2, false]]) {
    await start(page);
    await page.evaluate(() => { const o = at('orc_w', 0, 0), a = at('iron_hills_warrior', 0, o.r * 2, 0); at('iron_hills_warrior', 0, o.r * 4, 1); a.rot = Math.PI; });
    await fight(page, [6, 5, 1, mine, support]);
    expect(await page.evaluate(() => !g('orc_w').alive)).toBe(dead);
    expect(await diceLeft(page)).toBe(0);
  }
  expect(app.errors).toEqual([]);
});

test('“For Erebor!”: each Hero has one free Heroic Combat per game, also without Might', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, c = at('iron_hills_captain', 0, 0), o = at('orc_w', 0, 1); c.M = 0; G.phase = 'fight'; ENGINE.pairCombats(); window.__c = c.id;
    const out = { can: ENGINE.canDeclare(c, 'Heroic Combat', 'fight'), cost: ENGINE.heroicCost(c, 'Heroic Combat'), move: ENGINE.canDeclare(c, 'Heroic Move', 'move') };
    ENGINE.declareHeroics('fight').then(d => { window.__dec = d; }); return out;
  });
  expect(r).toEqual({ can: true, cost: 0, move: false });
  const id = await page.evaluate(() => window.__c);
  await expect(page.locator('#box')).toContainText('one free Combat');
  await page.locator(`#box input[name="h${id}"][value="Heroic Combat"]`).check({ force: true });
  await page.locator('#box button[data-v="ok"]').click();
  await page.waitForFunction(() => window.__dec);
  expect(await page.evaluate(() => { const c = ENGINE.G.models[window.__c]; return [window.__dec[c.id], c.M, ENGINE.canDeclare(c, 'Heroic Combat', 'fight'), ENGINE.heroicCost(g('thorin3'), 'Heroic Combat')]; })).toEqual(['Heroic Combat', 0, false, 0]);
  // no other list has it
  expect(await page.evaluate(() => { ENGINE.G.sides.good.key = 'IH'; return ENGINE.ereborFree(g('thorin3'), 'Heroic Combat'); })).toBe(false);
});

test('Like Father, Like Son: Gimli and Glóin re-roll failed To Wound rolls within 3″ of each other', async ({ app }) => {
  const { page } = app; await start(page);
  const near = (x, who) => page.evaluate(([x, who]) => { const a = at('gimli', 0, 0), b = at('gloin_ch', a.r + g('gloin_ch').r + x, 0); b.alive = 1; return ENGINE.fatherSon(who === 'gimli' ? a : b); }, [x, who]);
  expect([await near(2.9, 'gimli'), await near(2.9, 'gloin'), await near(3.1, 'gimli')]).toEqual([true, true, false]);
  expect(await page.evaluate(() => { at('gloin_ch', 1, 0).alive = 0; return ENGINE.fatherSon(g('gimli')); })).toBe(false);
  // in a fight: Glóin stands by, Gimli's failed Strikes are rolled again
  await page.evaluate(() => { const a = at('gimli', 0, 0), o = at('orc_w', 0, -(a.r + g('orc_w').r)); at('gloin_ch', 2, 2).alive = 1; ENGINE.G.models[a.id].M = 0; });
  await fight(page, [6, 6, 6, 1, 1, 6]);
  expect(await page.evaluate(() => g('orc_w').alive)).toBeFalsy();
  expect(await diceLeft(page)).toBe(0);
  expect(app.errors).toEqual([]);
});

test('the NPC keeps its free Heroic Combat for a Combat it should win, with another enemy in reach', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, t = at('thorin3', 0, 0), o = at('orc_w', 0, 1, 0); G.phase = 'fight'; ENGINE.pairCombats();
    const go = () => ENGINE.G && AI.heroics('fight', 'good', [{ m: t, opts: ['Heroic Combat'] }])[t.id] || '';
    const out = [go()]; at('orc_w', 5, 1, 1); out.push(go()); t.ereborUsed = 1; t.M = 0; out.push(ENGINE.canDeclare(t, 'Heroic Combat', 'fight')); return out;
  });
  expect(r).toEqual(['', 'Heroic Combat', false]);
});

for (const [side, map] of [['good', 'classic'], ['evil', 'random']]) test(`a whole battle of the sample army, ${side === 'good' ? 'against the White Hand' : 'on a random battlefield'}`, async ({ app }) => {
  test.setTimeout(240000);
  const { page } = app; await seedNpc(page, 'erebor-' + side);
  const over = await page.evaluate(map => new Promise(ok => {
    window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good: { key: 'AE', gen: 'Dáin Ironfoot, King Under the Mountain', warbands: WTB.preset('AE') }, evil: { key: 'WH', gen: WTB.check('evil', { evil: WTB.preset('WH') }, { evil: 'WH' }, 500).gen, warbands: WTB.preset('WH') } }, ctrl: { good: 'ai', evil: 'ai' } }, { fast: true });
    const t = setInterval(() => { if (ENGINE.G.over) { clearInterval(t); ok(ENGINE.G.turn); } }, 200);
  }), map);
  expect(over).toBeGreaterThan(1);
  expect(app.errors).toEqual([]);
});
