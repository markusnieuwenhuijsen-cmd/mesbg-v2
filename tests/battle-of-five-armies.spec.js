// The Battle of Five Armies as Tabletop Admiral lists it: the Heroes, their tiers and options, who joins whose warband, and the army rule We stand together.
// The units have their own spec files. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GOOD = [wb('dain', ['boar'], [one('iron_hills_warrior', 'shsp', 2)]), wb('thranduil'), wb('bard', ['armhorse'], [one('lake_militia', 'sp', 2)]), wb('bilbo_mb'), wb('percy'), wb('gandalf_grey', ['horse']),
  wb('radagast', ['eagle'], [one('great_eagle')]), wb('beorn'), wb('bofur_ch', ['brute'])];
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 6)])] };
/* everyone far apart on a bare table; at() puts one model on its spot */
const start = async page => {
  await startSmall(page, { sides: { good: { key: 'BFA', gen: 'Dáin Ironfoot, Lord of the Iron Hills', warbands: GOOD }, evil: ORCS } });
  await page.evaluate(() => {
    const G = ENGINE.G; for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    G.models.forEach((m, i) => { m.x = -66 + i * 6; m.z = m.side === 'good' ? 60 : -60; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
    /* one Orc in a Combat with these models; sup only Support it */
    window.fight = (ids, sup = []) => { G.phase = 'fight'; G.fights = [{ good: ids.map(u => g(...[].concat(u)).id), evil: [g('orc_w').id], sup: { good: sup.map(u => g(...[].concat(u)).id), evil: [] } }]; G.ver++; };
  });
};

test('the list: every Hero with his tier, the Warriors, and the options of the shared Heroes', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.BFA, tier = t => Object.keys(A.heroes).filter(h => A.heroes[h] === t).map(h => h + UNITS[h].pts).sort().join(' ');
    const opts = u => UNITS[u].opts.filter(o => !o.onlyIn || o.onlyIn.includes('BFA')).map(o => o.id + o.pts).sort().join();
    return { tiers: ['legend', 'valour', 'fortitude', 'independent'].map(tier), warriors: A.warriors.map(u => u + UNITS[u].pts), open: LISTS.filter(l => OPEN_LISTS[l.id] === 'BFA').map(l => l.name),
      opts: Object.fromEntries(['dain', 'thorin_king', 'bard', 'gandalf_grey', 'radagast', 'bofur_ch', 'iron_hills_captain', 'legolas_mw', 'tauriel'].map(u => [u, opts(u)])), must: ['bard', 'radagast'].map(u => UNITS[u].mustMount.BFA.join()) };
  });
  expect(r.tiers).toEqual([
    'bard130 dain160 gandalf_grey170 radagast145 thorin_king130 thranduil130',
    'balin_ch60 beorn200 dwalin_ch110 fili_ch70 gwaihir200 kili_ch70 legolas_mw105',
    'bifur_ch65 bilbo_mb75 bofur_ch65 bombur_ch60 dori_ch75 gloin_ch100 hilda35 iron_hills_captain80 militia_captain50 mirkwood_captain75 nori_ch75 oin_ch60 ori_ch50 percy50 tauriel90',
    'alfrid30']);
  expect(r.warriors).toEqual(['iron_hills_warrior10', 'iron_hills_goat_rider20', 'mirkwood_warrior9', 'mirkwood_knight16', 'lake_militia5', 'great_eagle100', 'fledgeling75', 'bards_family60', 'alfrid30']);
  expect(r.open).toEqual(['The Battle of Five Armies']);
  expect(r.opts).toEqual({ dain: 'boar25', thorin_king: 'orcrist10', bard: 'armhorse20', gandalf_grey: 'horse20', radagast: 'eagle55', bofur_ch: 'brute100', iron_hills_captain: 'mattock0', legolas_mw: 'cloak5,horse20,orcrist1010', tauriel: 'elfbow5' });
  expect(r.must).toEqual(['armhorse', 'eagle']);
});

test('who joins whose warband', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.BFA, one = u => { const c = (UNITS[u].must || UNITS[u].mustIn) && UNITS[u].opts[0]; return { uid: u, opt: c ? c.id : '', n: 1 }; }, out = {};
    for (const u of A.warriors) out[u] = Object.keys(A.heroes).filter(h => h !== 'alfrid' && !WTB.check('good', { good: [{ hero: h, opts: [], f: [one(u)] }] }, { good: 'BFA' }, 900).err.some(e => /may only join/.test(e)));
    out.all = Object.keys(A.heroes).length; return out;
  });
  const dwarves = ['dain', 'thorin_king', 'dwalin_ch', 'balin_ch', 'fili_ch', 'kili_ch', 'iron_hills_captain', 'gloin_ch', 'oin_ch', 'ori_ch', 'nori_ch', 'dori_ch', 'bifur_ch', 'bofur_ch', 'bombur_ch'].sort();
  const elves = ['legolas_mw', 'mirkwood_captain', 'tauriel', 'thranduil'], lake = ['bard', 'bilbo_mb', 'gandalf_grey', 'hilda', 'militia_captain', 'percy'], eagles = ['beorn', 'gwaihir', 'radagast'];
  expect(r.iron_hills_warrior.sort()).toEqual(dwarves); expect(r.iron_hills_goat_rider.sort()).toEqual(dwarves);
  expect(r.mirkwood_warrior.sort()).toEqual(elves); expect(r.mirkwood_knight.sort()).toEqual(elves); expect(r.lake_militia.sort()).toEqual(lake);
  expect(r.great_eagle.sort()).toEqual(eagles); expect(r.fledgeling.sort()).toEqual(eagles); expect(r.bards_family).toEqual(['bard']); expect(r.alfrid.length).toBe(r.all - 1);
});

test('composition: compulsory options, one Orcrist, Eagles, and the sample army', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, opts = [], f = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), n = (...good) => WTB.check('good', { good }, { good: 'BFA' }, 1500).err;
    const p = WTB.check('good', { good: WTB.preset('BFA') }, { good: 'BFA' }, 500), E = (a, b) => n(w('beorn', [], [one('great_eagle', '', a), one('fledgeling', '', b)]));
    return { free: n(w('hilda')), bard: [n(w('bard')).length, n(w('bard', ['armhorse'], [one('bards_family')])).length], rad: [n(w('radagast')).length, n(w('radagast', ['eagle'])).length],
      orcrist: [n(w('thorin_king', ['orcrist'])).length, n(w('legolas_mw', ['orcrist10'])).length, n(w('thorin_king', ['orcrist']), w('legolas_mw', ['orcrist10']))], eagles: [E(1, 1), E(1, 2)],
      family: n(w('dain', [], [one('bards_family')]), w('bard', ['armhorse'])).length, chariot: n(w('iron_hills_captain', ['chariot'])).length, alfrid: [n(w('beorn', [], [one('alfrid')])), n(w('alfrid', [], [one('lake_militia', 'sp')])).length],
      preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({ free: [], bard: [1, 0], rad: [1, 0], orcrist: [0, 0, ['There is only one Orcrist: Thorin or Legolas may carry it, not both.']],
    eagles: [[], ['The Battle of Five Armies may not include more Fledgeling Great Eagles than Great Eagles.']], family: 1, chariot: 1, alfrid: [[], 1], preset: [], pts: r.pts });
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('on the table: mounts and gear, and every model has its sculpt', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, k = u => [E.isCav(g(u)), E.S(g(u)).mv, g(u).staff || 0, g(u).gear.missile || null].join();
    return { on: Object.fromEntries(['dain', 'bard', 'gandalf_grey', 'radagast'].map(u => [u, k(u)])), brute: !!g('bofur_brute'), general: E.G.models.filter(m => m.general && m.side === 'good').map(m => m.uid),
      bare: E.G.models.filter(m => m.side === 'good' && !FigModel.covers(m)).map(m => [m.uid, FigModel.kindOf(m)].join()) };
  });
  expect(r).toEqual({ on: { dain: 'true,8,0,', bard: 'true,10,0,', gandalf_grey: 'true,10,1,', radagast: 'true,12,0,' }, brute: true, general: ['dain'], bare: [] }); expect(errors).toEqual([]);
});

/* one Strike of Strength 4 against an Orc: how many dice were used (2 = the 1 was re-rolled) */
const strike = async (page, uid, d = [1, 6], n = 0, extra = {}) => {
  await dice(page, ...d);
  await page.evaluate(([uid, n, extra]) => { const o = g('orc_w'); o.w = o.wMax = 99; return ENGINE.woundRoll(Object.assign({ src: g(uid, n), str: 4, tgt: o, groups: [], label: 'x', strike: 1, noMight: 1 }, extra)); }, [uid, n, extra]);
  return d.length - await diceLeft(page);
};

test('We stand together: a 1 To Wound is re-rolled in a Combat with a friend of another race', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const fight = (...a) => page.evaluate(a => window.fight(...a), a);
  await fight(['iron_hills_warrior', 'lake_militia']);
  expect(await strike(page, 'iron_hills_warrior')).toBe(2); expect(await strike(page, 'lake_militia')).toBe(2);
  expect(await strike(page, 'iron_hills_warrior', [2, 6])).toBe(1);   // only a natural 1
  expect(await strike(page, 'iron_hills_warrior', [1, 6], 0, { strike: 0, shot: 1 })).toBe(1);   // only Strikes
  await fight(['iron_hills_warrior', ['iron_hills_warrior', 1], 'dain']); expect(await strike(page, 'iron_hills_warrior')).toBe(1);   // all Dwarves
  await fight(['lake_militia', 'bard', 'percy']); expect(await strike(page, 'lake_militia')).toBe(1);   // all Men
  await fight(['iron_hills_warrior']); expect(await strike(page, 'iron_hills_warrior')).toBe(1); expect(await strike(page, 'lake_militia')).toBe(1);   // alone, and in no Combat
  await fight(['iron_hills_warrior', 'lake_militia']); await page.evaluate(() => { g('lake_militia').alive = 0; }); expect(await strike(page, 'iron_hills_warrior')).toBe(1);
  await page.evaluate(() => { g('lake_militia').alive = 1; ENGINE.G.sides.good.key = 'SL'; }); expect(await strike(page, 'iron_hills_warrior')).toBe(1);
  expect(errors).toEqual([]);
});

test('We stand together: a model that only Supports is not in the Combat', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => fight(['iron_hills_warrior', 'dain'], ['lake_militia']));
  expect(await strike(page, 'iron_hills_warrior')).toBe(1); expect(await strike(page, 'lake_militia')).toBe(1);
});

test('We stand together: every pair of races counts, Beorn as a Man and as a Bear', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const E = ENGINE, one = { Dwarf: 'dain', Elf: 'thranduil', Man: 'percy', Hobbit: 'bilbo_mb', Wizard: 'gandalf_grey', Eagle: 'great_eagle', Troll: 'bofur_brute' }, ks = Object.keys(one), pairs = [];
    for (const a of ks) for (const b of ks) pairs.push(E.otherRace(g(one[a]), g(one[b])) === (a !== b));
    const beorn = g('beorn'), man = [E.otherRace(beorn, g('percy')), E.otherRace(beorn, g('dain'))]; beorn.uid = 'beorn_bear';
    const heroes = Object.keys(ARMY.BFA.heroes).concat(ARMY.BFA.warriors).filter(u => !['Dwarf', 'Elf', 'Man', 'Hobbit', 'Wizard', 'Eagle'].some(k => UNITS[u].kw.includes(k)));
    return { pairs: pairs.every(Boolean), man, bear: [E.otherRace(beorn, g('percy')), E.otherRace(beorn, g('dain'))], wizards: E.otherRace(g('radagast'), g('gandalf_grey')), none: heroes };
  });
  expect(r).toEqual({ pairs: true, man: [false, true], bear: [true, true], wizards: false, none: [] });
});

const ALL = [
  [wb('dain', ['boar'], [one('iron_hills_warrior', 'shsp', 5), one('iron_hills_goat_rider', '', 2)]), wb('thranduil', ['harm', 'elk'], [one('mirkwood_warrior', 'gl', 2), one('mirkwood_warrior', 'bow'), one('mirkwood_knight', '', 2)]), wb('bard', ['armhorse'], [one('bards_family'), one('lake_militia', 'lsh', 4)]), wb('alfrid')],
  [wb('radagast', ['eagle'], [one('great_eagle'), one('fledgeling')]), wb('beorn'), wb('bofur_ch', ['brute']), wb('gandalf_grey', ['horse'], [one('lake_militia', 'sp', 4)]), wb('bilbo_mb', [], [one('lake_militia', 'bow', 2)])],
  [wb('thorin_king', ['orcrist'], [one('iron_hills_warrior', 'mattock', 3)]), wb('dwalin_ch'), wb('kili_ch'), wb('tauriel', ['elfbow']), wb('legolas_mw', ['horse', 'cloak']), wb('gwaihir'), wb('percy'), wb('hilda')]
];
ALL.forEach((warbands, i) => test(`NPC game with army ${i + 1}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(({ sides, scenario }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1000, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 8 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
  }), { sides: { good: { key: 'BFA', gen: null, warbands }, evil: { key: 'GUN', gen: 'Azog, the Defiler', warbands: [wb('azog', ['harm'], [one('gundabad_orc_warrior', 'sh', 14), one('gundabad_ogre', '', 3)])] } }, scenario: ['domination', 'to_the_death', 'domination'][i] });
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
}));
