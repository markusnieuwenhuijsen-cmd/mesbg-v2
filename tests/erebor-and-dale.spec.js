// Erebor & Dale as Tabletop Admiral lists it: Girion, the unit list, warbands, the limits per people and the three army rules.
// The Heroes and Warriors of Erebor are tested in army-of-thror.spec.js, the other Men of Dale in defenders-of-erebor.spec.js. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const SIDES = {
  good: { key: 'ED', gen: 'Thrór, King Under the Mountain', warbands: [
    wb('thror', [], [one('erebor_w', 'shsp', 2), one('grim_w')]),
    wb('girion', [], [one('dale_warrior', 'shsp', 2), one('dale_knight'), one('dale_warrior', 'bow')]), wb('young_balin')] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 3)])] }
};
/* everyone far apart; at() puts one model on its spot */
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    const G = ENGINE.G;
    G.models.forEach((m, i) => { m.x = -21 + (i % 14) * 3; m.z = (m.side === 'good' ? 60 : -60) + Math.floor(i / 14) * 3; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
  });
};

test('Girion, the list of units and the Heroic tiers', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const u = UNITS.girion, A = ARMY.ED;
    return { girion: [u.pts, u.stats.join(), u.mwf.join(), u.opts.filter(o => !o.onlyIn || o.onlyIn.includes('ED')).length, u.unique, u.heroics.join(), u.rules.join(), u.gear].join('|'), heroes: A.heroes, warriors: A.warriors, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'ED').map(l => l.name),
      told: Object.keys(A.heroes).concat(A.warriors).flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
  });
  expect(r.girion).toBe('80|6,5,3,4,6,3,2,4,5|3,2,1|0|1|Heroic Accuracy,Heroic Strike|Hatred (Dragon),Lord of Dale (Girion),Windlance Trained|Armour, hand weapon');
  expect(r.heroes).toEqual({ thror: 'legend', girion: 'legend', thrain: 'valour', young_thorin: 'valour', young_dwalin: 'valour', young_balin: 'valour', erebor_cap: 'fortitude', grim_cap: 'fortitude', dale_captain: 'fortitude' });
  expect(r.warriors).toEqual(['erebor_w', 'grim_w', 'dale_warrior', 'dale_knight']);
  expect(r.open).toEqual(['Erebor & Dale']);
  expect(r.told.filter(x => x !== 'Mountain Dweller' && x !== 'Fearless')).toEqual([]);
});

test('composition: Girion and a unique Hero of Erebor, and Warriors only with their own people', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), n = (...good) => WTB.check('good', { good }, { good: 'ED' }, 900).err;
    const p = WTB.check('good', { good: WTB.preset('ED') }, { good: 'ED' }, 500), all = ['thror', 'thrain', 'young_thorin', 'young_balin', 'young_dwalin'];
    return { ok: all.map(h => n(w(h), w('girion')).length), noGirion: n(w('thror'), w('dale_captain')), noErebor: n(w('erebor_cap'), w('grim_cap'), w('girion')).length,
      own: n(w('thror', [one('erebor_w', 'shsp', 3), one('grim_w', 'guardian', 2)]), w('girion', [one('dale_warrior', 'sh', 2)]), w('dale_captain', [one('dale_knight')])),
      mixed: n(w('thror', [one('dale_knight')]), w('girion', [one('erebor_w', 'sh')])).length, ring: [n(w('thror'), w('thrain', [], ['ringd']), w('girion')).length, n(w('thrain', [], ['ringd']), w('girion')).length], preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({ ok: [0, 0, 0, 0, 0], noGirion: ['Erebor & Dale must include Girion, Lord of Dale.'], noErebor: 1, own: [], mixed: 2, ring: [1, 0], preset: [], pts: r.pts });
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('limits per people: half of the Dale Warriors a bow, half of the Erebor Warriors throwing weapons', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
    const c = (dale, erebor) => { const k = WTB.check('good', { good: [{ hero: 'thror', opts: [], f: erebor }, { hero: 'girion', opts: [], f: dale }] }, { good: 'ED' }, 900); return [k.bows, k.bowLimit, k.throws, k.thrLimit, k.err.length]; };
    return [c([one('dale_warrior', 'bow', 4), one('dale_knight', '', 4)], [one('grim_w', '', 4), one('erebor_w', 'sh', 4)]),
      c([one('dale_warrior', 'bow', 5), one('dale_warrior', 'sh', 3)], [one('erebor_w', 'sh', 8)]),   // the Dwarves do not make room for bows
      c([one('dale_warrior', 'sh', 8)], [one('grim_w', '', 5), one('erebor_w', 'sh', 3)])];
  });
  expect(r).toEqual([[4, 4, 4, 4, 0], [5, 4, 0, 4, 1], [0, 4, 5, 4, 1]]);
});

test('Lords of the Kingdoms: Girion is a banner for Dale models, Thrór for Erebor models, 3″', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const o = at('orc_w', 0, 14), out = {};
    const ids = (...ms) => { ENGINE.G.ver++; const s = ENGINE.bannerFor({ good: ms.map(m => m.id), evil: [o.id], sup: { good: [], evil: [] } }, 'good'); return s ? [...s].map(i => ENGINE.G.models[i].uid) : []; };
    const e = at('erebor_w', -.6, 15), d = at('dale_warrior', .6, 15);
    out.none = ids(e, d);
    const h = at('girion', 3, 15.5); out.girion = ids(e, d); h.prone = 1; out.prone = ids(e, d); h.prone = 0; h.x = 5.2; out.far = ids(e, d); out.self = ids(h); h.x = 40;
    const t = at('thror', -3, 15.5); out.thror = ids(e, d); t.x = -5.2; out.throrFar = ids(e, d);
    ENGINE.G.sides.good.key = 'MOTW'; t.x = -3; out.elsewhere = ids(e, d); return out;
  });
  expect(r).toEqual({ none: [], girion: ['dale_warrior'], prone: [], far: [], self: ['girion'], thror: ['erebor_w'], throrFar: [], elsewhere: [] });
});

/* one Strike of Strength 4 against an Orc; returns how many dice were used: 2 when the 1 is re-rolled */
const strike = async (page, uid, d = [1, 6], n = 0) => { await dice(page, ...d); await page.evaluate(([uid, n]) => ENGINE.woundRoll({ src: g(uid, n), str: 4, tgt: g('orc_w'), groups: [], label: 'x', strike: 1, noMight: 1 }), [uid, n]); return d.length - await diceLeft(page); };

test('Alliance of Men and Dwarves: 1s To Wound are re-rolled with a friend of the other people Engaged in the same Combat', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const fight = (good, sup = []) => page.evaluate(([good, sup]) => { const id = u => g(...u).id; g('orc_w').w = g('orc_w').wMax = 99; ENGINE.G.phase = 'fight'; ENGINE.G.fights = [{ good: good.map(id), evil: [g('orc_w').id], sup: { good: sup.map(id), evil: [] }, supOf: {} }]; }, [good, sup]);
  await fight([['erebor_w'], ['dale_warrior']]);
  expect(await strike(page, 'erebor_w')).toBe(2); expect(await strike(page, 'dale_warrior')).toBe(2);
  expect(await strike(page, 'dale_warrior', [2, 6])).toBe(1);
  expect(await strike(page, 'dale_knight')).toBe(1);   // not in this Combat
  await fight([['erebor_w']], [['dale_warrior']]);
  expect(await strike(page, 'dale_warrior')).toBe(2);   // the spearman who Supports a Dwarf
  expect(await strike(page, 'erebor_w')).toBe(1);   // his supporter is not Engaged
  await fight([['erebor_w'], ['erebor_w', 1]]); expect(await strike(page, 'erebor_w')).toBe(1);
  await fight([['erebor_w'], ['dale_warrior']]); await page.evaluate(() => { ENGINE.G.sides.good.key = 'AT'; }); expect(await strike(page, 'erebor_w')).toBe(1);
  expect(errors).toEqual([]);
});

test('Lord of Dale: Dale models within 3″ of Girion re-roll 1s To Wound, and his Stand Fast reaches 12″', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { g('orc_w').w = g('orc_w').wMax = 99; at('girion', 0, 15); at('dale_warrior', 3.9, 15); at('erebor_w', -3, 15); });
  expect(await strike(page, 'dale_warrior')).toBe(2); expect(await strike(page, 'girion')).toBe(2); expect(await strike(page, 'erebor_w')).toBe(1);
  await page.evaluate(() => at('dale_warrior', 4.1, 15)); expect(await strike(page, 'dale_warrior')).toBe(1);
  const r = await page.evaluate(async () => { const G = ENGINE.G; G.sides.good.broken = 1; g('girion').general = 0; window.WT_TEST_DICE = [6, 6]; await ENGINE.beginActivation(g('girion')); return G.standFast.map(s => s.r); });
  expect(r).toEqual([12]); expect(errors).toEqual([]);
});

test('Great Prosperity: each Might Point of a Hero is free on a natural 6', async ({ app }) => {
  const { page } = app;
  await start(page);
  const spend = (uid, n, ...d) => page.evaluate(([uid, n, d]) => { const m = g(uid); m.M = 3; window.WT_TEST_DICE = d; ENGINE.spendMight(m, n); return [m.M, WT_TEST_DICE.length]; }, [uid, n, d]);
  expect(await spend('thror', 1, 6)).toEqual([3, 0]); expect(await spend('girion', 1, 5)).toEqual([2, 0]);
  expect(await spend('girion', 2, 6, 1)).toEqual([2, 0]);
  expect(await spend('orc_cap', 1, 6)).toEqual([2, 1]);   // not for the enemy
  await page.evaluate(() => { ENGINE.G.sides.good.key = 'AT'; }); expect(await spend('thror', 1, 6)).toEqual([2, 1]);
});

test('Girion has his sculpt', async ({ app }) => {
  await start(app.page);
  expect(await app.page.evaluate(() => [FigModel.kindOf(g('girion')), FigModel.covers(g('girion'))])).toEqual(['hero', true]);
});
