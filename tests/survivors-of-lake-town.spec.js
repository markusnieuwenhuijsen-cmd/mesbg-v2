// Survivors of Lake-town as Tabletop Admiral lists it: the Militia and their Captain, Percy, Hilda-Bianca, Gandalf's Horse, Bard's armour and horse, the list and
// the army rules. Bard's own rules, his Family and Alfrid are tested with the Army of Lake-town. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Bard the Bowman';
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 6)])] };
const GOOD = [wb('bard', ['armhorse'], [one('lake_militia', 'lsh', 2), one('lake_militia', 'sp', 2), one('lake_militia', 'bow', 2), one('bilbo_mb'), one('alfrid')]), wb('percy'), wb('hilda'), wb('militia_captain'), wb('gandalf_grey', ['horse'])];
/* everyone far apart on a bare table; at() puts one model on its spot */
const start = async (page, scenario) => {
  await startSmall(page, { scenario, sides: { good: { key: 'SL', gen: GEN, warbands: GOOD }, evil: ORCS } });
  await page.evaluate(() => {
    const G = ENGINE.G; for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
  });
};

test('profiles and options of the four units, and of the two shared Heroes in this list', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const p = k => { const u = UNITS[k]; return [u.pts, u.stats.join(), (u.mwf || []).join(), u.heroics.join(), u.rules.join(), u.gear, u.opts.map(o => o.id + o.pts).join()].join(' | '); };
    const o = (k, id) => { const x = UNITS[k].opts.find(y => y.id === id); return [x.pts, x.mount, x.onlyIn.join()].join(); };
    return { cap: p('militia_captain'), percy: p('percy'), hilda: p('hilda'), mil: p('lake_militia'), horse: o('gandalf_grey', 'horse'), bard: o('bard', 'armhorse'), must: UNITS.bard.mustMount.SL };
  });
  expect(r).toEqual({
    cap: '50 | 6,3,4,4,6,2,2,6,7 | 2,1,1 | Heroic March |  | Armour, shield, spear, hand weapon | ',
    percy: '50 | 6,3,3,4,4,2,2,6,7 | 2,2,2 | Heroic Accuracy | Archers, this way! | Hand weapon, bow | ',
    hilda: '35 | 6,3,4,3,3,1,2,5,6 | 1,1,1 | Heroic Strength | Stand by our Men! | Spear | ',
    mil: '5 | 6,2,4,3,3,1,1,7,8 |  |  | Onwards Men of Esgaroth | Light armour, hand weapon | lsh1,sp1,bow1',
    horse: '20,horse,SL,BFA', bard: '20,horse,SL,BFA', must: ['armhorse']
  });
});

test('the list: tiers, units, composition and the sample army', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), n = (...good) => WTB.check('good', { good }, { good: 'SL' }, 900);
    const B = (f = []) => w('bard', f, ['armhorse']), p = WTB.check('good', { good: WTB.preset('SL') }, { good: 'SL' }, 500);
    return { heroes: ARMY.SL.heroes, warriors: ARMY.SL.warriors, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'SL').map(l => l.name),
      told: Object.keys(ARMY.SL.heroes).concat(ARMY.SL.warriors).flatMap(k => (UNITS[k].rules || []).filter(x => ['percy', 'hilda', 'lake_militia'].includes(k) && !RULE_TEXT[x])),
      alone: [n(B()).err, n(B()).pts, n(B()).gen], none: n(w('percy')).err, onFoot: n(w('bard')).err.length, bare: n(B([one('lake_militia')])).err.length,
      family: [n(B([one('bards_family')])).err.length, n(B(), w('percy', [one('bards_family')])).err.length], few: n(B([one('bilbo_mb'), one('alfrid')])).err, twice: n(B([one('bilbo_mb')]), w('bilbo_mb')).err.length, lead: n(B(), w('bilbo_mb', [one('lake_militia', 'sp')])).err.length,
      bows: [n(B([one('lake_militia', 'bow', 2), one('lake_militia', 'sp', 4)]), w('percy')).err.length, n(B([one('lake_militia', 'bow', 3), one('lake_militia', 'sp', 3)])).err.length],
      horse: [n(B(), w('gandalf_grey', [], ['horse'])).err, WTB.check('good', { good: [w('gandalf_grey', [], ['horse'])] }, { good: 'FP' }, 900).err.length], preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({
    heroes: { bard: 'legend', gandalf_grey: 'valour', militia_captain: 'fortitude', percy: 'fortitude', hilda: 'fortitude', bilbo_mb: 'independent', alfrid: 'independent' },
    warriors: ['lake_militia', 'bards_family', 'bilbo_mb', 'alfrid'], open: ['Survivors of Lake-town'], told: [], alone: [[], 150, GEN],
    none: ['Survivors of Lake-town must include Bard the Bowman, who is always the General.'], onFoot: 1, bare: 1, family: [0, 1], few: [], twice: 1, lead: 1, bows: [0, 1], horse: [[], expect.any(Number)], preset: [], pts: r.pts
  });
  expect(r.horse[1]).toBeGreaterThan(0); expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('on the table: Bard rides in armour without his bow, Gandalf rides, the Militia hold what they chose', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, b = g('bard'), G = E.G; at('bard', 0, 0);
    return { bard: [E.isCav(b), E.S(b).d, E.S(b).mv, b.gear.missile || null, b.general ? 1 : 0, b.r], gandalf: [E.isCav(g('gandalf_grey')), E.S(g('gandalf_grey')).mv, g('gandalf_grey').staff],
      mil: [0, 2, 4].map(n => { const m = g('lake_militia', n); return [!!m.gear.lightShield, !!m.gear.spear, m.gear.missile || null, E.S(m).d].join(); }),
      tier: ['bilbo_mb', 'alfrid', 'gandalf_grey', 'percy'].map(u => g(u).tier), kinds: G.models.filter(m => m.side === 'good').map(m => [FigModel.kindOf(m), FigModel.covers(m)].join()) };
  });
  expect(r.bard).toEqual([true, 5, 10, null, 1, .8]); expect(r.gandalf).toEqual([true, 10, 1]);
  expect(r.mil).toEqual(['true,false,,3', 'false,true,,3', 'false,false,bow,3']);
  expect(r.tier).toEqual(['independent', 'independent', 'valour', 'fortitude']);
  expect(r.kinds.filter(k => /false/.test(k))).toEqual([]); expect(r.kinds.filter(k => /^mounted/.test(k)).length).toBe(2); expect(errors).toEqual([]);
});

test('Saviour of Lake-town: +1 Fight and a banner within 6″ of Bard, but not for Bard himself, Alfrid, Bilbo or Gandalf', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const E = ENGINE, base = u => UNITS[u].stats[1], up = u => E.S(g(u)).f - base(u), who = ['lake_militia', 'percy', 'hilda', 'militia_captain', 'alfrid', 'bilbo_mb'];
    const ban = u => { const s = E.bannerFor({ good: [g(u).id], evil: [g('orc_w').id], sup: { good: [], evil: [] } }, 'good'); return s ? s.size : 0; };
    at('bard', 0, -30); const far = who.map(up); at('bard', 0, 15); who.forEach((u, i) => at(u, -5 + i * 2, 19)); const out = { far, near: who.map(up), ban: who.map(ban), self: [ban('bard'), up('bard')] };
    const m = at('lake_militia', 0, 15 + .8 + .5 + 5.95); out.edge = [up('lake_militia'), ban('lake_militia')]; m.z += .1; E.G.ver++; out.past = [up('lake_militia'), ban('lake_militia')];
    m.z = 19; E.G.ver++; g('bard').alive = 0; out.dead = [up('lake_militia'), ban('lake_militia')]; g('bard').alive = 1; E.G.sides.good.key = 'AR'; out.elsewhere = [up('lake_militia'), ban('lake_militia')]; return out;
  });
  expect(r).toEqual({ far: [0, 0, 0, 0, 0, 0], near: [1, 1, 1, 1, 0, 0], ban: [1, 1, 1, 1, 0, 0], self: [0, 0], edge: [1, 1], past: [0, 0], dead: [0, 0], elsewhere: [0, 0] });
});

test('Heir of Dale: a free Might Point each turn, and Fearless', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => { const E = ENGINE, b = g('bard'), s = () => [!!E.flag(b, 'mightyHero'), E.courageAuto(b, 'terror')]; const a = s(); E.G.sides.good.key = 'AR'; return [a, !!E.flag(b, 'mightyHero'), !!E.flag(b, 'fearless'), !!E.flag(g('percy'), 'mightyHero')]; });
  expect(r).toEqual([[true, 'Fearless'], false, false, false]);
});

/* one Strike of Strength 4 against an Orc: [dice used, the modifier on the roll] */
const strike = async (page, uid, d, n = 0, extra = {}) => {
  await dice(page, ...d);
  const mod = await page.evaluate(async ([uid, n, extra]) => { const o = g('orc_w'); o.w = o.wMax = 99; window.__wounds = []; await ENGINE.woundRoll(Object.assign({ src: g(uid, n), str: 4, tgt: o, groups: [], label: 'x', strike: 1, noMight: 1 }, extra)); return window.__wounds[0].mod; }, [uid, n, extra]);
  return [d.length - await diceLeft(page), mod];
};

test('Hold the Streets: Warriors by an Objective Marker re-roll 1s To Wound in Strikes, Heroes do not', async ({ app }) => {
  const { page } = app; await start(page, 'domination');
  expect(await strike(page, 'lake_militia', [1, 6])).toEqual([1, 0]);
  await page.evaluate(() => { const o = ENGINE.G.obj[0]; at('lake_militia', o.x + 2, o.z); at('percy', o.x - 2, o.z); });
  expect(await strike(page, 'lake_militia', [1, 6])).toEqual([2, 0]); expect(await strike(page, 'percy', [1, 6])).toEqual([1, 0]);
  expect(await strike(page, 'lake_militia', [1, 6], 0, { strike: 0, shot: 1 })).toEqual([1, 0]);
  await page.evaluate(() => { ENGINE.G.sides.good.key = 'AR'; }); expect(await strike(page, 'lake_militia', [1, 6])).toEqual([1, 0]);
});

test('Stand by our Men!: +1 To Wound for Hilda-Bianca and the Militia within 3″, only when she Charged', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => { at('hilda', 0, 0); at('lake_militia', 3.9, 0); at('percy', -2, 0); });
  expect(await strike(page, 'lake_militia', [3])).toEqual([1, 0]);
  await page.evaluate(() => { g('hilda').st.charged = 1; });
  expect(await strike(page, 'lake_militia', [3])).toEqual([1, 1]); expect(await strike(page, 'hilda', [3])).toEqual([1, 1]);
  expect(await strike(page, 'percy', [3])).toEqual([1, 0]);   // a Hero
  expect(await strike(page, 'lake_militia', [3], 0, { strike: 0, shot: 1 })).toEqual([1, 0]);
  await page.evaluate(() => at('lake_militia', 4.1, 0)); expect(await strike(page, 'lake_militia', [3])).toEqual([1, 0]);
});

test('Archers, this way!: a natural 1 To Hit is re-rolled within 6″ and sight of Percy', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const shot = (uid, n, d) => page.evaluate(async ([uid, n, d]) => {
    const E = ENGINE, G = E.G, m = g(uid, n), o = at('orc_w', 0, -10); o.w = o.wMax = 99; m.st = {}; m.M = 0; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal', queue: [], hero: null };
    window.WT_TEST_DICE = d.slice(); await E.doShoot(m, o); return d.length - window.WT_TEST_DICE.length;
  }, [uid, n, d]);
  await page.evaluate(() => { at('lake_militia', 0, 0, 4); at('percy', 6.9, 0); });
  expect(await shot('lake_militia', 4, [1, 2, 6])).toBe(2); expect(await shot('lake_militia', 4, [2, 6])).toBe(1);   // only the 1
  expect(await shot('percy', 0, [1, 2, 6])).toBe(2);
  await page.evaluate(() => at('percy', 7.1, 0)); expect(await shot('lake_militia', 4, [1, 6])).toBe(1);
  await page.evaluate(() => { at('percy', 5, 0).alive = 0; }); expect(await shot('lake_militia', 4, [1, 6])).toBe(1);
  expect(errors).toEqual([]);
});

test('Onwards Men of Esgaroth: no Courage Test for a Broken army within 3″ of a Lake-town Hero in Combat', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const E = ENGINE, m = at('lake_militia', 0, 0), a = (w = 'broken') => E.courageAuto(m, w), h = at('militia_captain', 3.9, 0), out = [a()];
    at('orc_w', 4.9, 0); out.push(a(), a('terror')); at('orc_w', 5.1, 0); at('militia_captain', 4.1, 0); out.push(a());
    at('militia_captain', 30, 0); at('gandalf_grey', 3, 0); at('orc_w', 3 + g('gandalf_grey').r + .5, 0); out.push(a()); return out;   // Gandalf is not of Lake-town
  });
  expect(r).toEqual(['', 'Onwards Men of Esgaroth', '', '', '']);
});

const ALL = [wb('bard', ['armhorse'], [one('bards_family'), one('lake_militia', 'lsh', 5), one('lake_militia', 'sp', 4), one('bilbo_mb'), one('alfrid')]), wb('percy', [], [one('lake_militia', 'bow', 4)]), wb('hilda', [], [one('lake_militia', 'lsh', 3)]), wb('gandalf_grey', ['horse'])];
for (const scenario of ['domination', 'to_the_death']) test(`NPC game with every unit, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(({ sides, scenario }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1000, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 8 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
  }), { sides: { good: { key: 'SL', gen: GEN, warbands: ALL }, evil: { key: 'GUN', gen: 'Azog, the Defiler', warbands: [wb('azog', ['harm'], [one('gundabad_orc_warrior', 'sh', 12), one('gundabad_ogre', '', 2)])] } }, scenario });
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
});
