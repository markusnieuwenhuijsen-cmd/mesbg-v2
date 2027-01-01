// Rise of the Necromancer as Tabletop Admiral lists it: the unit list, the two Magical Powers of the Necromancer, the Nazgûl of Dol Guldur
// with their Unholy Resurrection, and the Castellan. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Sauron, the Necromancer';
const MEN = { key: 'MOTW', gen: 'Gandalf the White', warbands: [wb('gandalf_white', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('cap_mt'), wb('eomer')] };
const NINE = ['dg_witchking', 'dg_khamul', 'dg_headsman', 'dg_forsaken', 'dg_shadow'];
const EVIL = { key: 'RN', gen: GEN, warbands: [wb('necromancer', [one('castellan', '', 2), one('dungeon_keeper')].concat(NINE.map(k => one(k)), [one('dg_abyssal', '', 2), one('dg_slayer', '', 2)]))] };
const NAZ = (a, mw, extra) => `80|25|6,${a},1,4,5|${mw}|Spirit,Ringwraith,Dol Guldur,Infantry|Dominant (2),Harbinger of Evil (12"),Terror,One of Nine,Unholy Resurrection,${extra}|Heroic Strike`;

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  const nazgul = NINE.concat('dg_abyssal', 'dg_slayer');
  expect(await listOf(app.page, 'RN', ['castellan', 'necromancer', ...nazgul])).toEqual({
    heroes: Object.assign({ necromancer: '200|legend|', dungeon_keeper: '80|valour|', hunter_orc_captain: '45|fortitude|fellwarg20,bow5,2h5', castellan: '50|independent|' }, Object.fromEntries(nazgul.map(k => [k, '80|valour|']))),
    warriors: Object.assign({ hunter_orc_warrior: '8|bow1,2h1', hunter_orc_warg_rider: '15|bow1,2h1', fell_warg: '8|', giant_spider: '20|', hunting_spider: '20|', castellan: '50|', necromancer: '200|', dungeon_keeper: '80|' }, Object.fromEntries(nazgul.map(k => [k, '80|']))),
    rules: ['Power of the Necromancer', '“His spirit has lost none of its potency”', 'Composition'],
    fresh: {
      castellan: '50|25|6,5,4,5,6,2,1,4,7|0,10,0|Spirit,Dol Guldur,Infantry|Terror,Will of Evil,Automatons,Will of the Necromancer,Bound in Shadow|',
      necromancer: '200|40|6,7,6,6,8,2,1,4,3|3,25,0|Spirit,Dol Guldur,Infantry|Dominant (5),Harbinger of Evil (18"),Spectral Walk,Terror,Will of Evil,He cannot yet take physical form,Drain Soul,Master of the Nazgûl|Heroic Challenge,Heroic Channelling,Heroic Strength',
      dg_witchking: NAZ('6,4,4,6,2', '3,1,0', 'Angmar Arise'), dg_khamul: NAZ('5,4,4,6,3', '1,1,0', 'Rhûnish Fury'), dg_headsman: NAZ('5,4,4,6,2', '1,1,0', 'Executioner'), dg_forsaken: NAZ('5,4,4,6,2', '1,1,0', 'Bane of Kings'),
      dg_shadow: NAZ('5,4,4,6,2', '1,1,0', 'Unnatural Speed'), dg_abyssal: NAZ('5,4,4,6,2', '1,1,0', 'Spiritual Displacement'), dg_slayer: NAZ('5,4,4,6,2', '1,1,0', 'Angmar Arise (Slayer of Men)')
    },
    open: ['Rise of the Necromancer,evil,hobbit'], untold: []
  });
});

test('composition: two Abyssal Knights at most, and Heroes in one Warband only in an army of Heroes', async ({ app }) => {
  const r = await app.page.evaluate(nine => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'RN' }, 2000).err, p = WTB.check('evil', { evil: WTB.preset('RN') }, { evil: 'RN' }, 500);
    return {
      two: c(w('necromancer'), w('dg_abyssal'), w('dg_abyssal')), three: c(w('necromancer', ['dg_abyssal', 2]), w('dg_abyssal')), nine: c(w('necromancer', ...nine.map(k => [k]), ['dg_abyssal', 2], ['dg_slayer', 2], ['dungeon_keeper'])),
      mixed: c(w('necromancer', ['dg_khamul'], ['hunter_orc_warrior', 2])), captain: c(w('necromancer', ['dg_khamul']), w('hunter_orc_captain')), castellan: c(w('necromancer', ['castellan', 3], ['hunter_orc_warrior', 2])), preset: [p.err, p.gen, p.pts]
    };
  }, NINE);
  const mix = 'Heroes may only join another Warband if the army holds nothing but Heroes, and no Hunter Orc Captain (the Castellan may always join one).';
  expect(r.two).toEqual([]); expect(r.three).toEqual(['The Abyssal Knight (Nazgûl of Dol Guldur) may be taken at most 2 times.']); expect(r.nine).toEqual([]);
  expect(r.mixed).toEqual([mix]); expect(r.captain).toEqual([mix]); expect(r.castellan).toEqual([]);
  expect([r.preset[0], r.preset[1]]).toEqual([[], GEN]); expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('the Necromancer casts two different powers, not at the same enemy, each with one free dice', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, n = at('necromancer', 0, 0), a = at('w_mt', 0, 6, 0), b = at('w_mt', 0, -6, 1), o = {}; G.active = 'evil'; G.priority = 'evil'; G.phase = 'move'; G.ver++; n.M = 0; x.beginActivation(n);
    // one Will, two dice: the 1 fails and the free 5 casts it; the target has no Will to resist with
    window.WT_TEST_DICE = [1, 5]; await x.castResolve(n, 'transfix', 3, 1, a); o.first = [n.W, WT_TEST_DICE.length, !!a.fx.transfix, x.castDone(n), x.castable(n)];
    o.again = [x.canTarget(n, 'transfix', b), x.canTarget(n, 'compel', a), x.canTarget(n, 'compel', b)];
    window.WT_TEST_DICE = [1, 2]; await x.castResolve(n, 'compel', 3, 1, b); o.second = [n.W, x.castDone(n), x.castable(n)]; window.WT_TEST_DICE = [];
    const gw = g('gandalf_white'); o.others = [x.maxCasts(gw), x.potency(gw)]; return o;
  });
  expect(r.first).toEqual([24, 0, true, false, 'ok']);
  expect(r.again).toEqual(['he already tried this power this turn', 'already the target of his first power', '']);
  expect(r.second).toEqual([23, true, 'has already used a power']); expect(r.others).toEqual([1, 0]);
  expect(errors).toEqual([]);
});

test('Will as Fate for the Necromancer and the Castellan, never the last one', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const hit = (uid, W, dice) => page.evaluate(async ([uid, W, dice]) => { const m = g(uid); m.alive = 1; m.slain = 0; m.w = 1; m.M = 0; m.W = W; window.WT_TEST_DICE = dice; await ENGINE.wound(m, 'rider', g('cap_mt'), [], {}); const r = [m.alive, m.W, WT_TEST_DICE.length]; window.WT_TEST_DICE = []; return r; }, [uid, W, dice]);
  expect(await hit('necromancer', 10, [2, 4])).toEqual([1, 8, 0]);
  expect(await hit('castellan', 3, [2, 3])).toEqual([0, 1, 0]);
  expect(await hit('necromancer', 1, [6])).toEqual([0, 1, 1]);
  expect(errors).toEqual([]);
});

test('Drain Soul, Executioner and the Slayer of Men in Combat', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  // every Wound roll is a 6: one Wound takes them all
  await fight(page, { win: 'evil', rest: 6, hp: 9, good: [['cap_mt', 0]], evil: [['necromancer', 0]] }); expect(await page.evaluate(() => g('cap_mt').alive)).toBe(0);
  const left = async uid => { await fight(page, { win: 'evil', rest: 6, hp: 9, good: [['cap_mt', 0]], evil: [[uid, 0]] }); return 9 - await page.evaluate(() => g('cap_mt').w); };
  const plain = await left('dg_witchking'); expect(await left('dg_headsman')).toBe(plain * 2);
  const r = await page.evaluate(() => { const x = ENGINE, a = at('dg_slayer', 0, 0, 0), b = g('dg_slayer', 1), o = []; gap(b, a, 1); o.push(!!x.flag(a, 'burly')); gap(b, a, 1.2); o.push(!!x.flag(a, 'burly')); return o; }); expect(r).toEqual([true, false]);
  expect(errors).toEqual([]);
});

test('the Castellan: no Stand Fast! for Warriors, and sure of himself near Sauron or a Ringwraith', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => { const x = ENGINE, c = g('castellan'), k = g('dg_khamul'), o = []; gap(k, c, 6); o.push(x.courageAuto(c, 'terror')); gap(k, c, 6.3); o.push(x.courageAuto(c, 'terror')); gap(g('necromancer'), c, 5); o.push(x.courageAuto(c, 'terror')); return [...o, !!c.gear.morgulBlade]; });
  expect([r[0], !!r[1], r[2], r[3]]).toEqual(['Bound in Shadow', false, 'Bound in Shadow', true]);
  expect(errors).toEqual([]);
});

/* slays the n-th model of this unit at 0, 0 and rolls for him with these dice; the Necromancer stands at distance `master` with this Will */
const rise = (page, o) => page.evaluate(async o => {
  const x = ENGINE, G = x.G; away(); G.props = (G.props || []).filter(p => p.kind !== 'unholy'); const m = at(o.uid || 'dg_khamul', 0, 0), n = g('necromancer'); m.reserve = 0; m.M = 1; m.W = 0; n.W = o.W || 25; if (o.master) gap(n, m, o.master + m.r - .5);
  await x.wound(m, 'rider', g('cap_mt'), [], { by: o.by }); const down = [m.alive, !!m.reserve, x.unholyMarks().length, x.casualties ? G.models.filter(q => q === m && !q.alive && !q.reserve).length : 0];
  if (o.only) return { down }; const keep = window.ask; window.ask = async () => ({ v: o.pay ? 'y' : 'n' }); window.WT_TEST_DICE = [o.roll];
  const p = x.unholyResurrection(); for (let i = 0; i < 50 && !G.placeW; i++) await new Promise(r => setTimeout(r, 1));
  const asked = !!G.placeW; let bad = null; if (G.placeW) { x.clickWatcher({ x: 0, z: .3 }); bad = !!G.placeW; x.clickWatcher({ x: 9, z: 0 }); bad = bad && !!G.placeW; x.clickWatcher({ x: 2, z: 0 }); } await p; window.ask = keep; window.WT_TEST_DICE = [];
  return { down, back: [m.alive, !!m.reserve, m.w, m.M, m.W], at: asked && [m.x, m.z], bad, marks: x.unholyMarks().length, will: n.W };
}, o);
test('Unholy Resurrection: a Marker, a 3+ in the next Priority Phase, and the player picks the place', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  expect(await rise(page, { roll: 3 })).toEqual({ down: [0, true, 1, 0], back: [1, false, 1, 1, 0], at: [2, 0], bad: true, marks: 0, will: 25 });
  const lost = await rise(page, { roll: 2 }); expect([lost.back[0], lost.back[1], lost.marks, lost.at]).toEqual([0, false, 0, false]);
  expect((await rise(page, { roll: 3, by: 'magic' })).back[0]).toBe(0); expect((await rise(page, { roll: 4, by: 'elven' })).back[0]).toBe(1);
  // the Necromancer: +1 within 18" with 20 Will, 12" with 10, 6" with 9; and Will for the rest
  for (const [master, W, back] of [[18, 20, 1], [18.3, 20, 0], [12, 19, 1], [12.3, 19, 0], [6, 9, 1], [6.3, 9, 0]]) expect([master, W, (await rise(page, { roll: 2, master, W })).back[0]]).toEqual([master, W, back]);
  const paid = await rise(page, { roll: 1, master: 5, W: 20, pay: 1 }); expect([paid.back[0], paid.will]).toEqual([1, 19]);
  const kept = await rise(page, { roll: 1, master: 5, W: 20 }); expect([kept.back[0], kept.will]).toEqual([0, 20]);
  expect(errors).toEqual([]);
});

test('the Marker is in the way, and those who still lie there are casualties when the battle ends', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, k = at('dg_khamul', 0, 0), t = at('w_mt', 6, 0), o = {}; await x.wound(k, 'rider', t, [], {});
    o.block = [!!x.blockedAt(0, .4, t, 1), !!x.blockedAt(0, 3, t, 1)]; o.now = x.casualties('evil'); x.unholyEnd(); o.end = x.casualties('evil') - o.now; o.marks = x.unholyMarks().length; return o;
  });
  expect(r).toEqual({ block: [true, false], now: 0, end: 1, marks: 0 }); expect(errors).toEqual([]);
});

test('Unnatural Speed and Spiritual Displacement place a model before the Move Phase', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, s = at('dg_shadow', 0, 0), a = at('dg_abyssal', -20, 0, 0), b = at('dg_abyssal', 20, 0, 1), f = at('w_mt', 0, 8), h = at('w_mt', 20, 10, 1); G.ctrl.evil = 'ai'; G.ver++; await x.wraithSteps(); G.ctrl.evil = 'human';
    return { speed: [x.edge(s, { x: 0, z: 0, r: s.r }) <= 3, x.edge(s, f) < 5, x.edge(s, f) > 1], near: x.edge(a, b) <= 3 + 1e-6, spot: x.spotWhy(s, f.x, f.z - 1.02, { c: { x: s.x, z: s.z, r: s.r }, R: 9, noFoe: 1 }) };
  });
  expect(r).toEqual({ speed: [true, true, true], near: true, spot: 'in contact with an enemy' }); expect(errors).toEqual([]);
});

const HEROES = { key: 'RN', gen: GEN, warbands: [wb('necromancer', [one('dg_abyssal', '', 2), one('dg_shadow'), one('dg_forsaken'), one('dg_headsman')])] };
for (const [name, evil] of [['the sample army', 'RN'], ['only Heroes', HEROES], ['every other unit', { key: 'RN', gen: GEN, warbands: [wb('necromancer', [one('castellan'), one('hunter_orc_warg_rider', 'bow', 2), one('fell_warg', '', 2)]), wb('dg_slayer'), wb('dungeon_keeper'), wb('hunter_orc_captain', [one('hunter_orc_warrior', '2h', 2)])] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('RN ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'every other unit' ? 'hold_ground' : 'to_the_death')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('RN')), heroes: HEROES.warbands, full: [wb('necromancer', [one('hunter_orc_warg_rider', '', 12), one('giant_spider', '', 6)]), wb('dg_khamul', [one('fell_warg', '', 12)])] };
  expect(await deployBad(app.page, MEN, 'RN', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
