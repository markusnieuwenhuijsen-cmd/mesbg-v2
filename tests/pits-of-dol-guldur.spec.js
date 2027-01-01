// Pits of Dol Guldur as Tabletop Admiral lists it: the unit list, Surprise Attack, Magical Void, Wizard Hunters, and the rules of
// Thráin the Broken and the Keeper of the Dungeons. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Azog, the Defiler';
const MEN = { key: 'MOTW', gen: 'Gandalf the White', warbands: [wb('gandalf_white', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('cap_mt'), wb('denethor')] };
const EVIL = { key: 'PDG', gen: GEN, warbands: [wb('azog', [one('gundabad_orc_warrior', 'sh', 3), one('gundabad_orc_warrior', 'sp', 2), one('giant_spider')], ['whitewarg']), wb('dungeon_keeper', [one('hunter_orc_warrior', '', 3), one('thrain_broken')])] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'PDG', ['thrain_broken', 'dungeon_keeper'])).toEqual({
    heroes: { azog: '175|legend|whitewarg50', dungeon_keeper: '80|valour|', hunter_orc_captain: '45|fortitude|fellwarg20,bow5,2h5', gundabad_orc_captain: '60|fortitude|', thrain_broken: '10|independent|' },
    warriors: { hunter_orc_warrior: '8|bow1,2h1', hunter_orc_warg_rider: '15|bow1,2h1', gundabad_orc_warrior: '9|bsh26,banner25,sh1,sp1', fell_warg: '8|', giant_spider: '20|', hunting_spider: '20|', thrain_broken: '10|' },
    rules: ['Surprise Attack', 'Magical Void', 'Thráin’s Imprisonment', 'Wizard Hunters', 'Composition'],
    fresh: {
      thrain_broken: '10|25|6,4,4,2,4,1,2,6,6|0,0,1|Dwarf,Erebor,Infantry|Shattered Spirit,Gandalf’s Intervention|',
      dungeon_keeper: '80|25|6,5,5,5,6,3,2,5,6|3,3,0|Orc,Dol Guldur,Infantry|Burly,Torturer,“You have something my master wants!”|Heroic Challenge,Heroic Strength,Heroic Strike'
    },
    open: ['Pits of Dol Guldur,evil,hobbit'], untold: []
  });
});

test('composition: Azog must be there and leads, the sample army is legal', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'PDG' }, 900), p = WTB.check('evil', { evil: WTB.preset('PDG') }, { evil: 'PDG' }, 500);
    return { none: c(w('dungeon_keeper', ['hunter_orc_warrior', 4])).err, both: c(w('dungeon_keeper'), w('azog')), preset: [p.err, p.gen, p.pts] };
  });
  expect(r.none).toEqual(['Pits of Dol Guldur must include Azog, the Defiler, who is always the General.']);
  expect([r.both.err, r.both.gen]).toEqual([[], GEN]);
  expect([r.preset[0], r.preset[1]]).toEqual([[], GEN]); expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

/* one Priority Phase (newTurn) with both sides played by hand and every window answered by `yes`; stops as soon as the Move Phase begins */
const priority = (page, dice, yes = true) => page.evaluate(async ([dice, yes]) => {
  const keep = window.ask; window.__asked = [];
  window.ask = async html => { __asked.push((/<h3>(.*?)<\/h3>/.exec(html) || [])[1]); const v = [...html.matchAll(/data-v="([^"]*)"/g)].map(k => k[1]); return { v: yes ? v[0] : v[v.length - 1], vals: {} }; };
  window.WT_TEST_DICE = dice; try { await ENGINE.newTurn(); } finally { window.ask = keep; window.WT_TEST_DICE = []; }
  return __asked;
}, [dice, yes]);

test('Surprise Attack: once per game Azog has Priority without a roll, and the enemy cannot declare a Heroic Move that turn', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await page.evaluate(() => { g('thrain_broken').alive = 0; g('denethor').alive = 0; ENGINE.G.ver++; });
  const look = () => page.evaluate(() => { const G = ENGINE.G, c = g('cap_mt'), a = g('azog'); return [G.priority, ENGINE.canDeclare(c, 'Heroic Move'), ENGINE.canDeclare(a, 'Heroic Move')]; });
  const calm = await look();
  expect(await priority(page, [6, 1, 6, 1, 6, 1])).toContain('Surprise Attack'); expect(await look()).toEqual(['evil', false, calm[2]]);
  expect(await priority(page, [6, 1, 6, 1, 6, 1])).not.toContain('Surprise Attack'); expect(await look()).toEqual(['good', calm[1], calm[2]]); expect(calm[1]).toBe(true);
  // not without Azog, and a No keeps it
  await page.evaluate(() => { ENGINE.G.sides.evil.surprise = 0; }); expect(await priority(page, [6, 1, 6, 1], false)).toContain('Surprise Attack'); expect(await page.evaluate(() => !!ENGINE.G.sides.evil.surprise)).toBe(false);
  await page.evaluate(() => { g('azog').alive = 0; ENGINE.G.ver++; }); expect(await priority(page, [6, 1, 6, 1])).not.toContain('Surprise Attack');
  expect(errors).toEqual([]);
});

test('two rules that win the roll cancel each other, and the NPC waits for a turn in which it can charge', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, keep = window.ask, o = {}; window.ask = async () => ({ v: 'y' });
    o.alone = [await x.surpriseAttack(null), G.sides.evil.surprise === G.turn]; G.sides.evil.surprise = 0; o.both = [await x.surpriseAttack('good'), G.sides.evil.surprise === G.turn]; window.ask = keep;
    G.turn = 2; G.sides.evil.surprise = 0; o.far = AI.surpriseAttack('evil');
    const c = at('cap_mt', 0, 0); [0, 1, 2].forEach(n => { const m = g('gundabad_orc_warrior', n); m.x = -3 + n * 3; m.z = 4; }); G.ver++; o.near = AI.surpriseAttack('evil'); return o;
  });
  expect(r).toEqual({ alone: ['evil', true], both: [null, true], far: false, near: true });
  expect(errors).toEqual([]);
});

test('Magical Void and Wizard Hunters', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => [g('hunter_orc_warrior'), g('giant_spider'), g('azog'), g('w_mt')].map(m => !!ENGINE.armyResist(m)));
  expect(r).toEqual([true, true, true, false]);
  const mods = async (good, evil) => (await fight(page, { win: 'evil', good: [good], evil: [evil] })).map(w => w[3]);
  expect([...new Set(await mods(['gandalf_white', 0], ['hunter_orc_warrior', 0]))]).toEqual([1]);      // an Orc Warrior against a caster
  expect([...new Set(await mods(['cap_mt', 0], ['hunter_orc_warrior', 0]))]).toEqual([0]);       // no caster
  expect([...new Set(await mods(['gandalf_white', 0], ['giant_spider', 0]))]).toEqual([0]);            // no Orc
  expect([...new Set(await mods(['gandalf_white', 0], ['dungeon_keeper', 0]))]).toEqual([2]);      // his two-handed weapon, and Narya: his master wants it
  expect([...new Set(await mods(['cap_mt', 0], ['dungeon_keeper', 0]))]).toEqual([1]);
  expect(errors).toEqual([]);
});

test('Torturer: after 1, 3 and 5 kills the Keeper re-rolls 1s, causes Terror and re-rolls every failed roll', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, k = g('dungeon_keeper'), o = []; G.phase = 'fight';
    for (let n = 0; n < 5; n++) { const t = g('w_mt', n); t.F = 0; t.w = 1; o.push([k.deathN || 0, !!x.flag(k, 'terror')]); await x.wound(t, 'rider', k, [], {}); }
    o.push([k.deathN, !!x.flag(k, 'terror')]); G.phase = 'shoot'; const c = g('w_mt', 5); await x.wound(c, 'rider', k, [], {}); o.push(k.deathN); return o;
  });
  expect(r).toEqual([[0, false], [1, false], [2, false], [3, true], [4, true], [5, true], 5]);
  // the dice his Strikes use when every roll shows a 1 or a 2: no re-roll, a re-roll of each 1, a re-roll of every failed roll
  const used = (kills, rest) => page.evaluate(k => {
    window.beforeFight = () => { g('dungeon_keeper').deathN = k; let v = []; window.__used = 0; Object.defineProperty(window, 'WT_TEST_DICE', { configurable: true, get: () => v, set: n => { if (!n.length) window.__used = 300 - v.length; v = n; } }); };
  }, kills).then(() => fight(page, { win: 'evil', rest, good: [['cap_mt', 0]], evil: [['dungeon_keeper', 0]] })).then(() => page.evaluate(() => { delete window.WT_TEST_DICE; window.WT_TEST_DICE = []; return __used; }));
  const none = await used(0, 1); expect(none).toBeGreaterThan(0); expect(await used(0, 2)).toBe(none);
  expect([await used(1, 1) > none, await used(1, 2) === none, await used(5, 2) > none]).toEqual([true, true, true]);
  expect(errors).toEqual([]);
});

const spirit = (page, dice) => page.evaluate(async d => { const t = g('thrain_broken'); if (t.mad) ENGINE.sane(t); t.st = {}; window.WT_TEST_DICE = d; await ENGINE.shatteredSpirit(); window.WT_TEST_DICE = []; const s = ENGINE.S(t); return { mad: t.mad || null, a: s.a, s: s.s, fear: !!ENGINE.flag(t, 'fearless'), F: t.F }; }, dice);
test('Shattered Spirit: failed, passed and passed on a double, and the Keeper’s grip on his prisoner', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await page.evaluate(() => { g('thrain_broken').F = 1; });
  expect(await spirit(page, [1, 2])).toEqual({ mad: 'good', a: 1, s: 2, fear: false, F: 1 });
  const reach = await page.evaluate(() => { const x = ENGINE, t = g('thrain_broken'), b = g('w_mt', 5), w = g('gandalf_white'), o = []; at('thrain_broken', 0, 0); b.x = 0; b.z = 8; w.x = 3; w.z = 8; x.G.phase = 'shoot'; x.G.ver++;
    o.push(x.canTarget(w, 'transfix', t)); x.sane(t); o.push(x.canTarget(w, 'transfix', t) === o[0]); return o; });
  expect(reach).toEqual(['his mind is not his own this turn (Shattered Spirit)', false]);
  expect(await spirit(page, [3, 4])).toEqual({ mad: null, a: 1, s: 2, fear: false, F: 1 });
  expect(await spirit(page, [3, 3])).toEqual({ mad: null, a: 3, s: 4, fear: true, F: 1 });
  await page.evaluate(() => gap(g('thrain_broken'), g('dungeon_keeper'), 5.9)); expect((await spirit(page, [1, 1])).mad).toBe(null); expect((await spirit(page, [1, 1])).a).toBe(1);
  await page.evaluate(() => gap(g('thrain_broken'), g('dungeon_keeper'), 6.2)); expect((await spirit(page, [1, 2])).mad).toBe('good');
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'PDG'], ['every other unit', { key: 'PDG', gen: GEN, warbands: [wb('azog', [one('hunter_orc_warg_rider', 'bow', 3), one('fell_warg', '', 3)]), wb('hunter_orc_captain', [one('hunting_spider', '', 2)], ['fellwarg']), wb('gundabad_orc_captain', [one('gundabad_orc_warrior', 'banner', 1), one('gundabad_orc_warrior', 'sh', 4)]), wb('thrain_broken')] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('PDG ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('PDG')), full: [wb('azog', [one('hunter_orc_warg_rider', '', 12), one('giant_spider', '', 4)], ['whitewarg']), wb('dungeon_keeper', [one('gundabad_orc_warrior', 'sh', 14), one('thrain_broken')])] };
  expect(await deployBad(app.page, MEN, 'PDG', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
