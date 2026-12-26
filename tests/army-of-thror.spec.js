// Army of Thrór as Tabletop Admiral lists it: units, options, warbands, army rules and the rules of its Heroes. Dice are fixed in each test.
// The shared Dwarf wargear (Mattock, Oakenshield, Grasper & Keeper, Ring of Durin, Longbeard) is in tests/dwarf-wargear.spec.js.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const SIDES = {
  good: { key: 'AT', gen: 'Thrór, King Under the Mountain', warbands: [wb('thror', [], [one('grim_w', 'guardian'), one('grim_w'), one('erebor_w', 'shsp'), one('erebor_w', 'sh'), one('erebor_w')]),
    wb('thrain'), wb('young_thorin'), wb('young_balin'), wb('young_dwalin'), wb('erebor_cap'), wb('grim_cap'), wb('dwarf_king')] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 3)])] }
};
/* everyone far apart; at() puts one model on its spot */
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 14) * 3; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n]; window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};

test('units, points, Heroic tiers, options and stats', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.AT, units = {};
    for (const k of Object.keys(A.heroes).concat(A.warriors)) {
      const u = UNITS[k];
      units[k] = [u.pts, A.heroes[k] || '', u.stats.join(), (u.mwf || []).join(), u.opts.map(x => x.id + x.pts).join(), u.heroics ? u.heroics.map(h => h.replace('Heroic ', '')).join() : ''].join('|');
    }
    return { units, guardian: UNITS.grim_w.opts[0].up.stats.join() };
  });
  expect(r).toEqual({
    units: {
      thror: '130|legend|5,6,4,4,9,3,3,4,5|3,3,1||Challenge,Strike',
      thrain: '130|valour|5,6,4,4,8,3,3,4,5|3,3,3|ringd0|Strength,Strike',
      young_thorin: '110|valour|5,6,4,4,8,3,3,4,5|3,3,3||Challenge,Defence,Strength,Strike',
      young_balin: '60|valour|5,5,4,4,6,2,2,4,4|2,3,2||Defence,Resolve',
      young_dwalin: '90|valour|5,6,4,5,6,2,2,4,5|2,2,2||Challenge,Strength',
      dwarf_king: '85|valour|5,6,4,4,8,2,2,4,4|2,2,2|tw0|March,Resolve',
      erebor_cap: '75|fortitude|5,5,4,4,7,3,2,5,6|2,1,1||March',
      grim_cap: '80|fortitude|5,5,4,4,8,2,2,5,5|2,1,1||March',
      erebor_w: '9||5,4,4,3,6,1,1,6,7||sh1,sp1,shsp2|',
      grim_w: '11||5,4,4,3,7,1,1,6,6||guardian1|'
    },
    guardian: '5,4,4,4,7,1,1,6,6'
  });
});

test('composition: Guardians only with Thrór, the Ring of Durin only without him, half throwing weapons', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = good => WTB.check('good', { good }, { good: 'AT' }, 900), w = (hero, opts = [], f = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n });
    const n = good => c(good).err.length;
    const c1 = c([w('thror', [], [one('grim_w', 'guardian', 4), one('erebor_w', 'sh', 4)])]);
    return { guard: [c1.err.length, n([w('thrain', [], [one('grim_w', 'guardian', 1), one('erebor_w', '', 1)])])], throws: [c1.throws, c1.thrLimit, n([w('thror', [], [one('grim_w', '', 5), one('erebor_w', '', 3)])])],
      ring: [n([w('thrain', ['ringd'])]), n([w('thror'), w('thrain', ['ringd'])])], twice: n([w('thror'), w('thror')]), gen: c([w('grim_cap'), w('thror')]).gen };
  });
  expect(r).toEqual({ guard: [0, 1], throws: [4, 4, 1], ring: [0, 1], twice: 1, gen: 'Thrór, King Under the Mountain' });
});

test('profiles in play: shields already counted, the Guardian’s Strength, wargear', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const d = (u, n) => ENGINE.S(g(u, n)).d;
    return { d: [d('thror'), d('young_thorin'), d('erebor_w', 0), d('erebor_w', 1), d('erebor_w', 2)], s: [ENGINE.S(g('grim_w', 0)).s, ENGINE.S(g('grim_w', 1)).s], dwalin: ENGINE.S(g('young_dwalin')).a,
      mattock: ['grim_w', 'grim_cap', 'thrain'].map(u => ENGINE.hasMattock(g(u))), throwing: ['grim_w', 'grim_cap'].map(u => g(u).gear.missile), ring: [g('thror').gear.ringDurin, g('thrain').gear.ringDurin || 0], oak: g('young_thorin').gear.oakenshield };
  });
  expect(r).toEqual({ d: [9, 8, 7, 7, 6], s: [4, 3], dwalin: 3, mattock: [true, true, false], throwing: ['tweapon', 'tweapon'], ring: [1, 0], oak: 1 });
});

test('Thrór is a banner with a range of 6″ for Erebor models, himself included, while he stands', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const out = [], th = at('thror', 0, 5), w = at('erebor_w', 6.5, 5), o = at('orc_w', 6.5, 4), f = { good: [w.id], evil: [o.id], sup: { good: [], evil: [] } };
    const b = (fight = f) => { ENGINE.G.ver++; const s = ENGINE.bannerFor(fight, 'good'); return s ? [...s].length : 0; };
    out.push(b()); w.x = 7.5; out.push(b()); w.x = 6.5; th.prone = 1; out.push(b()); th.prone = 0; out.push(b({ ...f, good: [th.id] })); th.alive = 0; out.push(b()); return out;
  });
  expect(r).toEqual([1, 0, 0, 1, 0]);
});

/* one Strike of a model against an Orc: Strength 4 against Defence 5 needs a 5+; counts the dice that were used */
const strike = async (page, uid, ...d) => { await dice(page, ...d); await page.evaluate(uid => ENGINE.woundRoll({ src: g(uid), str: 4, tgt: g('orc_w'), groups: [], label: 'x', strike: 1, noMight: 1 }), uid); return d.length - await diceLeft(page); };

test('Erebor Treasure Hoard: in its own deployment zone an Erebor model re-rolls 1s To Wound', async ({ app }) => {
  const { page } = app;
  await start(page);
  const edgeZ = await page.evaluate(() => { g('orc_w').w = g('orc_w').wMax = 9; for (let z = -24; z <= 24; z += .05) if (ENGINE.inZone('good', 0, z, 0)) return z; });
  expect(edgeZ).toBeGreaterThan(8);
  await page.evaluate(z => at('erebor_w', 0, z + 2), edgeZ);
  expect(await strike(page, 'erebor_w', 1, 6)).toBe(2); expect(await strike(page, 'erebor_w', 2, 6)).toBe(1);
  await page.evaluate(z => at('erebor_w', 0, z - .3), edgeZ); expect(await strike(page, 'erebor_w', 1, 6)).toBe(2);   // part of the base is in the zone
  await page.evaluate(z => at('erebor_w', 0, z - 1), edgeZ); expect(await strike(page, 'erebor_w', 1, 6)).toBe(1);
  await page.evaluate(z => at('orc_cap', 0, -z - 2), edgeZ); expect(await strike(page, 'orc_cap', 1, 6)).toBe(1);   // not a rule of the enemy
});

test('The Arkenstone: Fate on a 3+, and a 4 or better does not spend the point', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const hit = async (uid, ...d) => { await dice(page, ...d); return page.evaluate(async uid => { const m = g(uid); m.F = 1; m.M = 0; m.w = 3; await ENGINE.wound(m, 'rider', null, []); return [m.w, m.F, WT_TEST_DICE.length]; }, uid); };
  expect(await hit('thror', 4)).toEqual([3, 1, 0]);
  expect(await hit('thror', 3)).toEqual([3, 0, 0]);
  expect(await hit('thror', 2)).toEqual([2, 0, 0]);
  expect(await hit('thrain', 3)).toEqual([2, 0, 0]);   // everybody else needs a 4+ and spends the point
  expect(await hit('thrain', 4)).toEqual([3, 0, 0]);
  expect(errors).toEqual([]);
});

test('To Arms!: once per game, +1 Strength for Erebor models within 3″ until the end of the turn', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { at('young_thorin', 0, 5); at('erebor_w', 3, 5); at('grim_w', 9, 5); at('orc_w', 0, -3); });
  const s = () => page.evaluate(() => ['young_thorin', 'erebor_w', 'grim_w'].map(u => ENGINE.S(g(u)).s));
  expect(await s()).toEqual([4, 3, 4]);
  await page.evaluate(() => { window.__a = ENGINE.beginActivation(g('young_thorin')); });
  await expect(page.locator('#modal h3')).toHaveText('To Arms!');
  await page.locator('#modal [data-v="y"]').click(); await page.evaluate(() => window.__a);
  expect(await s()).toEqual([5, 4, 4]);
  await page.evaluate(() => { at('grim_w', -3, 5); }); expect(await s()).toEqual([5, 4, 5]);   // an aura: who comes near has it too
  expect(await page.evaluate(() => { at('dwarf_king', 0, 8); return ENGINE.S(g('dwarf_king')).s; })).toBe(5);   // Dwarven Lords: he is of Erebor here
  await page.evaluate(() => { ENGINE.G.turn++; ENGINE.G.ver++; }); expect(await s()).toEqual([4, 3, 4]);
  await page.evaluate(() => { const m = g('young_thorin'); ENGINE.G.cur = null; m.st = {}; return ENGINE.beginActivation(m); });   // no second question: it would hang here
  expect(await s()).toEqual([4, 3, 4]); expect(errors).toEqual([]);
});

test('To Arms!: the NPC waits until three Erebor models can use it', async ({ app }) => {
  const { page } = app;
  await start(page);
  const go = () => page.evaluate(async () => { const G = ENGINE.G, m = g('young_thorin'); G.cur = null; m.st = {}; G.ctrl.good = 'ai'; const p = ENGINE.toArms(m); G.ctrl.good = 'human'; await p; return G.sides.good.toArms || 0; });
  await page.evaluate(() => { at('young_thorin', 0, 5); at('erebor_w', 2, 5); at('orc_w', 0, 2); });
  expect(await go()).toBe(0);
  await page.evaluate(() => at('grim_w', -2, 5)); expect(await go()).toBe(1);
});

/* Dwalin (Fight 6, 3 Attacks with Grasper & Keeper) against one Orc; the first dice is his Dwarven Fury */
const dwalin = async (page, ...rolls) => {
  await start(page);
  await page.evaluate(rolls => {
    const G = ENGINE.G; at('young_dwalin', 0, 0); const o = at('orc_w', 0, -.99); g('young_dwalin').M = 0; o.w = o.wMax = 9;
    window.WT_TEST_DICE = rolls; G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]);
  }, rolls);
  await page.locator('#duelGo').waitFor();
  return page.evaluate(() => [ENGINE.S(g('young_dwalin')).f, g('young_dwalin').st.fury]);
};
const closed = page => page.waitForFunction(() => ENGINE.G.fights[0].done);

test('Dwarven Fury: on a 5+ Dwalin re-rolls failed To Wound rolls in this Combat only', async ({ app }) => {
  const { page, errors } = app;
  // Fury 5; Duel 6 4 2 against 1; three Strikes: S5 against D5 needs a 4+: 2 then 4, 5, 3 then 1
  expect(await dwalin(page, 5, 6, 4, 2, 1, 2, 4, 5, 3, 1)).toEqual([6, 1]);
  await page.locator('#duelGo').click(); await closed(page);
  expect(await diceLeft(page)).toBe(0);
  expect(await page.evaluate(() => [g('orc_w').w, g('young_dwalin').st.fury])).toEqual([7, 0]); expect(errors).toEqual([]);
});

test('Dwarven Fury: a 1 lowers his Fight by a D3 before the Duel, a 2-4 does nothing', async ({ app }) => {
  const { page } = app;
  // Fury 1, D3 of a 5 is 3: Fight 3, the same as the Orc has
  expect(await dwalin(page, 1, 5, 6, 4, 2, 1, 1, 1, 1)).toEqual([3, 0]);
  await page.locator('#duelGo').click(); await closed(page);
  expect(await page.evaluate(() => ENGINE.S(g('young_dwalin')).f)).toBe(6);
  expect(await dwalin(page, 3, 6, 4, 2, 1)).toEqual([6, 0]);
});

test('Durin’s Heir: Thráin’s Stand Fast reaches 12″ and Dwarf Heroes', async ({ app }) => {
  const { page } = app;
  await start(page);
  await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; at('thrain', 0, 5); at('young_balin', 11, 5); at('erebor_cap', 0, 20); });
  await dice(page, 6, 6); await page.evaluate(() => ENGINE.beginActivation(g('thrain')));
  const r = await page.evaluate(async () => { const G = ENGINE.G; window.WT_TEST_DICE = [1, 1, 1, 1]; await ENGINE.beginActivation(g('young_balin')); const near = [g('young_balin').alive, WT_TEST_DICE.length]; return { near, sf: G.standFast.find(s => s.id === g('thrain').id) }; });
  expect(r.near).toEqual([1, 4]);   // no Courage Test
  expect([r.sf.r, r.sf.heroes]).toEqual([12, 'Dwarf']);
});

test('Hatred (Gundabad) and Ancient Enemies (Orc) name the right enemies', async ({ app }) => {
  const r = await app.page.evaluate(() => ({ hatred: UNITS.thrain.flags.hatred, orcs: ['thror', 'grim_cap', 'grim_w'].map(u => UNITS[u].flags.ancientEnemies), gundabad: Object.values(UNITS).find(u => u.kw.includes('Gundabad')).kw, orc: UNITS.orc_w.kw }));
  expect(r.hatred).toBe('Gundabad'); expect(r.gundabad).toContain('Gundabad');
  expect(r.orcs).toEqual(['Orc', 'Orc', 'Orc']); expect(r.orc).toContain('Orc');
});
