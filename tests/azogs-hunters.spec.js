// Azog's Hunters as Tabletop Admiral lists them: the unit list, the 50% bow limit, the army rules, the White Warg as a Hero Mount,
// and the rules of Yazneg, Narzug, Fimbul and the Hunter Orcs. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Azog, the Defiler';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)])] };
const EVIL = { key: 'AH', gen: GEN, warbands: [wb('azog', [one('hunter_orc_warrior', '', 3), one('hunter_orc_warrior', 'bow', 2), one('hunter_orc_warg_rider', '', 2)], ['whitewarg']), wb('yazneg'), wb('narzug'), wb('fimbul', [], ['fellwarg']), wb('hunter_orc_captain')] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'AH', ['yazneg', 'narzug', 'fimbul', 'hunter_orc_captain', 'hunter_orc_warrior', 'hunter_orc_warg_rider', 'white_warg'])).toEqual({
    heroes: { azog: '175|legend|whitewarg50', bolg: '175|valour|fellwarg20,bow5', yazneg: '55|fortitude|fellwarg25', narzug: '55|fortitude|', fimbul: '50|fortitude|fellwarg20', hunter_orc_captain: '45|fortitude|fellwarg20,bow5,2h5' },
    warriors: { hunter_orc_warrior: '8|bow1,2h1', hunter_orc_warg_rider: '15|bow1,2h1', fell_warg: '8|' },
    rules: ['Morgul Arrows', '“They Strike in the wee small hours when everyone’s asleep”', 'Relentless Hunters', 'The Pale Orc’s Demands'],
    fresh: {
      yazneg: '55|25|6,5,5,4,5,2,2,6,6|3,1,1|Orc,Gundabad,Infantry|Expert Rider,The Price of Failure|Heroic Strike',
      narzug: '55|25|6,4,3,4,4,2,2,6,6|2,1,1|Orc,Gundabad,Infantry|Expert Shot,Poisoned Attacks (Orc Bow),Lethal Aim (Narzug)|Heroic Accuracy',
      fimbul: '50|25|6,4,5,4,5,2,2,6,7|2,2,1|Orc,Gundabad,Infantry|Expert Rider,Hunt Master|Heroic Strength',
      hunter_orc_captain: '45|25|6,4,4,4,5,2,2,7,7|2,1,1|Orc,Gundabad,Infantry|Savage Hunters|Heroic March',
      hunter_orc_warrior: '8|25|6,3,4,4,4,1,1,8,8||Orc,Gundabad,Infantry|Savage Hunters|', hunter_orc_warg_rider: '15|25|6,3,4,4,4,1,1,8,8||Orc,Gundabad,Cavalry|Savage Hunters|',
      white_warg: '50|50|10,5,6,5,5,2,2,6,6|2,1,1|Warg,Gundabad,Infantry|Fearless,Fell Sight,Terror,Pack Master|'
    },
    open: ['Azog’s Hunters,evil,hobbit'], untold: []
  });
});

test('composition: half of the Warriors may have a bow, no Hero is compulsory, and the options of the Army of Gundabad stay there', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'AH' }, 900).err, p = WTB.check('evil', { evil: WTB.preset('AH') }, { evil: 'AH' }, 500), o = k => UNITS.azog.opts.find(q => q.id === k).onlyIn;
    return { half: c(w('narzug', ['hunter_orc_warrior', 5, 'bow'], ['hunter_orc_warrior', 5])), more: c(w('narzug', ['hunter_orc_warrior', 6, 'bow'], ['hunter_orc_warrior', 4])), only: [o('harm'), o('flail')], preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ half: [], more: ['Too many bows: 6, at most 5 (half of the warriors).'], only: [['GUN'], ['GUN']], preset: [[], GEN, expect.any(Number)] });
  expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('Savage Hunters, Hunt Master, Relentless Hunters and The Pale Orc’s Demands', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, o = {}, w = g('hunter_orc_warrior'), rd = g('hunter_orc_warg_rider'), f = g('fimbul'), y = g('yazneg');
    o.calm = [x.S(w).a, x.S(rd).a, x.S(f).f]; for (const m of [w, rd, f]) m.st.charged = 1; o.charged = [x.S(w).a, x.S(rd).a, x.S(f).f];
    ENGINE.AREAS.push({ kind: 'wood', x: 0, z: 0, r: 4 }, { kind: 'marsh', x: 30, z: 0, r: 4 }); x.bucketAreas();
    o.wood = [w, rd, f, g('w_mt')].map(m => x.costMul(m, 0, 0)); o.marsh = [w, rd, f].map(m => x.costMul(m, 30, 0)); o.land = [x.flag(w, 'woodland'), x.flag(rd, 'mountain')];
    o.far = x.courageBonus(w, 'terror'); gap(w, y, 5); o.near = [x.courageBonus(w, 'terror'), x.courageBonus(w, 'broken')]; gap(rd, y, 5); o.rider = x.courageBonus(rd, 'terror'); gap(f, y, 2); o.hero = x.courageBonus(f, 'terror'); return o;
  });
  expect(r).toEqual({ calm: [1, 1, 4], charged: [2, 2, 5], wood: [1, 1, 1, 2], marsh: [2, 4, 1], land: [1, 1], far: 0, near: [1, 0], rider: 1, hero: 0 });
  expect(errors).toEqual([]);
});

test('Morgul Arrows: a Wound from an arrow makes the victim roll in every End Phase, and only a 1 hurts', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, t = g('cap_mt'), s = g('hunter_orc_warrior', 3), o = {}; t.F = 0; t.w = t.wMax = 4; G.phase = 'shoot';
    window.WT_TEST_DICE = [6, 6, 6]; await x.woundRoll({ src: s, str: 2, tgt: t, shot: 1, groups: [], label: '' }); o.hit = [t.w, t.arrow];
    G.phase = 'end'; window.WT_TEST_DICE = [2]; await x.morgulArrows(); o.two = [t.w, WT_TEST_DICE.length]; window.WT_TEST_DICE = [1]; await x.morgulArrows(); o.one = t.w; window.WT_TEST_DICE = [1]; await x.morgulArrows(); o.again = t.w;
    const u = g('w_mt'); u.w = u.wMax = 3; G.phase = 'fight'; window.WT_TEST_DICE = [6, 6]; await x.woundRoll({ src: s, str: 4, tgt: u, strike: 1, groups: [], label: '' }); o.strike = [u.w, !!u.arrow]; window.WT_TEST_DICE = []; return o;
  });
  expect(r).toEqual({ hit: [3, 'rider'], two: [3, 0], one: 2, again: 1, strike: [2, false] });
  expect(errors).toEqual([]);
});

test('the White Warg shares its Might and Fate with Azog, and fights on without him', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, a = at('azog', 0, 0), o = {}, s = x.S(a); window.WT_TEST_FATE = 'auto';
    o.up = [a.r * 50, s.mv, s.f, s.s, x.might(a), x.fateOf(a), !!x.flag(a, 'terror'), !!x.flag(a, 'fearless'), !!x.flag(a, 'packlord')];
    x.spendMight(a, 1); o.first = [a.M, a.mount.M];
    a.F = 0; window.WT_TEST_DICE = [5]; await x.wound(a, 'rider', null, []); o.fate = [a.w, a.mount.F];
    a.w = 1; window.WT_TEST_DICE = [5, 5]; await x.wound(a, 'rider', null, []); const w = G.models.find(m => m.uid === 'white_warg');
    o.alone = [a.alive, !!w && w.alive, w && w.M, w && w.F, w && w.tier, w && w.r * 50, !!x.flag(w, 'fearless')]; window.WT_TEST_DICE = [];
    const orc = g('hunter_orc_warrior'), rider = g('hunter_orc_warg_rider'); o.pack = [x.heroicFor(w, orc), x.heroicFor(w, rider)]; return o;
  });
  expect(r).toEqual({ up: [50, 10, 7, 5, 5, 2, true, false, false], first: [3, 1], fate: [3, 0], alone: [0, 1, 1, 0, 'independent', 50, true], pack: [false, false] });
  expect(errors).toEqual([]);
});

test('Lethal Aim is a free Might Point for one roll of a shot each turn, and light armour helps against arrows only', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, n = g('narzug'), o = {}; G.ctrl.evil = 'ai'; G.phase = 'shoot'; n.M = 0;
    o.free = [await x.askMight(n, 2, 3, 'To Hit roll'), await x.askMight(n, 2, 3, 'To Hit roll'), n.M]; n.st = {}; o.other = await x.askMight(n, 2, 3, 'Courage'); G.phase = 'fight'; o.fight = await x.askMight(n, 2, 3, 'To Wound roll'); G.ctrl.evil = 'human';
    const bow = g('w_mt', 5), needs = []; for (const k of [{ shot: 1 }, { strike: 1 }]) { const gr = []; n.w = n.wMax = 9; window.WT_TEST_DICE = [1, 1]; await x.woundRoll(Object.assign({ src: bow, str: 2, tgt: n, groups: gr, label: '' }, k)); needs.push(gr.find(q => q.dice.length).label.trim()); } o.needs = needs; window.WT_TEST_DICE = []; return o;
  });
  expect(r).toEqual({ free: [3, 2, 0], other: 2, fight: 2, needs: ['(6+)', '(5+)'] });
  expect(errors).toEqual([]);
});

test('The Price of Failure: near Azog the losing dice are rolled again, and a lost Duel costs Yazneg a Wound', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const run = near => page.evaluate(near => { window.beforeFight = () => { const y = g('yazneg'), a = g('azog'); a.x = near ? 0 : 60; a.z = near ? 3.6 : 60; y.w = y.wMax = 5; ENGINE.G.ver++; }; }, near).then(() => fight(page, { win: 'good', rest: 1, hp: 0, evil: [['yazneg', 0]], good: [['w_mt', 0, Math.PI]] })).then(() => page.evaluate(() => [g('yazneg').w, ENGINE.G.log.filter(l => /Price of Failure/.test(l.t || l)).length > 0]));
  const far = await run(false), near = await run(true);
  expect(near[0]).toBe(far[0] - 1);
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'AH'], ['every other unit', { key: 'AH', gen: 'Bolg, Spawn of Azog', warbands: [wb('bolg', [one('hunter_orc_warg_rider', 'bow', 4)], ['fellwarg']), wb('yazneg', [], ['fellwarg']), wb('fimbul', [one('hunter_orc_warg_rider', '2h', 2)], ['fellwarg']), wb('hunter_orc_captain', [one('hunter_orc_warrior', '', 4)], ['fellwarg'])] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('AH ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('AH')), full: [wb('azog', [one('hunter_orc_warg_rider', '', 18)], ['whitewarg']), wb('hunter_orc_captain', [one('fell_warg', '', 12)], ['fellwarg'])] };
  expect(await deployBad(app.page, MEN, 'AH', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
