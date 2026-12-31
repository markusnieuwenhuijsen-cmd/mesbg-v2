// Assault on Lothlórien as Tabletop Admiral lists it: the unit list, Muzgûr as General, Fighting at Night, Ruthless Savagery, and the rules of
// the Wild Warg Chieftain, the Bat Swarm and the Mirkwood Spiders. Dice are fixed in each test.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Muzgûr, Orc Shaman';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('gandalf_white')] };
const EVIL = { key: 'ASL', gen: GEN, warbands: [wb('muzgur', [one('mordor_orc', '', 4), one('mordor_orc', 'sp', 2), one('orc_tracker')]), wb('druzhag', [one('giant_spider'), one('hunting_spider'), one('bat_swarm'), one('gob_w', '', 2), one('warg_marauder')]), wb('ashrak', [one('hunting_spider', 'venom')]), wb('wild_warg_chieftain')] };
/* an empty table, everyone far off it and from each other; at() puts one model on its spot */
const start = async (page, sides = { good: MEN, evil: EVIL }) => {
  await startSmall(page, { sides });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    window.away = () => ENGINE.G.models.forEach((m, i) => { m.x = 200 + i * 30; m.z = 200; m.st = {}; m.fx = {}; m.prone = 0; m.paralysed = 0; }); away(); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
    /* model a stands d inches (edge to edge) in front of b */
    window.gap = (a, b, d) => { a.x = b.x; a.z = b.z + a.r + b.r + d; ENGINE.G.ver++; };
  });
};

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.ASL, here = o => (!o.onlyIn || o.onlyIn.includes('ASL')) && !(o.notIn || []).includes('ASL'), all = Object.keys(A.heroes).concat(A.warriors);
    const show = k => { const u = UNITS[k]; return [u.pts, u.base, u.stats.join(), (u.mwf || []).join(), u.kw.join(), u.rules.join(), u.heroics.join()].join('|'); };
    return { units: Object.fromEntries(all.map(k => [k, [UNITS[k].pts, A.heroes[k] || '', UNITS[k].opts.filter(here).map(o => o.id + o.pts).join()].join('|')])), rules: A.regels.map(r => r[0]), night: A.night,
      fresh: ['wild_warg_chieftain', 'bat_swarm', 'giant_spider', 'hunting_spider'].map(show), legacy: all.filter(k => UNITS[k].legacy),
      open: LISTS.filter(l => OPEN_LISTS[l.id] === 'ASL').map(l => [l.name, l.side, l.book].join()), untold: all.flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
  });
  expect(r).toEqual({
    units: {
      muzgur: '70|valour|', druzhag: '80|valour|', ashrak: '60|valour|', mordor_cap: '45|fortitude|', mordor_shaman: '50|fortitude|', gob_cap: '40|fortitude|bow5', gob_shaman: '45|fortitude|', wild_warg_chieftain: '80|fortitude|',
      mordor_orc: '5||banner25,bow1,sh1,sp1,2h1', mordor_warg: '11||shts2,bow1,sh1,ts1', orc_tracker: '6||', gob_w: '4||bow1,sh1,sp1', prowler: '7||', warg_marauder: '35||', bat_swarm: '35||', giant_spider: '20||', hunting_spider: '20||venom2', isengard_warg: '7||'
    },
    rules: ['Cover of Darkness', 'Ruthless Savagery', 'Composition'], night: 1,
    fresh: ['80|40|10,5,5,6,5,3,3,6,7|2,2,1|Warg,Angmar,Infantry,Beast|Packlord,Terror|Heroic March,Heroic Strength',
      '35|40|12,1,6,3,3,2,4,8,9||Bat,Moria,Infantry,Beast,Swarm|Cave Dweller,Fly,Blinding Swarm,Swarm|',
      '20|60|10,2,5,5,3,2,2,7,8||Spider,Dol Guldur,Infantry,Beast|Poisoned Attacks (Fangs),Swift Movement,Terror,Spider Webs|',
      '20|40|10,3,6,5,3,2,2,8,8||Spider,Dol Guldur,Infantry,Beast|Poisoned Attacks (Fangs),Stalk Unseen,Swift Movement,Terror,Silent Hunters|'],
    legacy: ['muzgur', 'ashrak', 'orc_tracker', 'warg_marauder'], open: ['Assault on Lothlórien,evil,legacy'], untold: []
  });
});

test('composition: Muzgûr, a unique Goblin Hero, Spiders only with Drúzhag or Ashrak, and no more Goblins than Orcs', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f }), f = (uid, n = 1, opt = '') => ({ uid, opt, n });
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'ASL' }, 900), M = w('muzgur', [f('mordor_orc', 9, 'sh')]), D = w('druzhag'), p = WTB.check('evil', { evil: WTB.preset('ASL') }, { evil: 'ASL' }, 500);
    return {
      gen: c(D, M).gen, right: c(M, D).err, ashrak: c(M, w('ashrak')).err, noMuzgur: c(w('mordor_cap'), D).err, noGoblin: c(M, w('gob_cap')).err,
      spiders: [c(M, w('druzhag', [f('giant_spider'), f('hunting_spider'), f('bat_swarm')])).err, c(M, w('ashrak', [f('giant_spider'), f('hunting_spider', 1, 'venom')])).err, c(w('muzgur', [f('giant_spider'), f('bat_swarm')]), D).err, c(M, D, w('gob_cap', [f('hunting_spider')])).err],
      venom: c(M, w('druzhag', [f('hunting_spider', 1, 'venom')])).err,
      // ten Orcs with Muzgûr: Drúzhag and nine Goblins are as many, a tenth is one too many; bats and Spiders are neither
      goblins: [c(M, w('druzhag', [f('gob_w', 8), f('warg_marauder'), f('bat_swarm'), f('giant_spider')])).err, c(M, w('druzhag', [f('gob_w', 9), f('warg_marauder')])).err],
      // nine Warriors: three may have throwing weapons, and Webs are none
      prowlers: [c(M, w('druzhag', [f('prowler', 3), f('giant_spider', 3)])).err, c(M, w('druzhag', [f('prowler', 6)])).err],
      warg: c(M, D, w('mordor_shaman', [], ['warg'])).err, preset: [p.err, p.gen, p.pts]
    };
  });
  const lords = n => [`${n} may only join the warband of Drúzhag or Ashrak.`];
  expect(r).toEqual({
    gen: GEN, right: [], ashrak: [], noMuzgur: ['Assault on Lothlórien must include Muzgûr, who is always the General.'], noGoblin: ['Assault on Lothlórien must include a unique Goblin Hero (Drúzhag or Ashrak).'],
    spiders: [[], [], lords('Mirkwood Giant Spider'), lords('Mirkwood Hunting Spider')], venom: ['Mirkwood Hunting Spider cannot take Venom-back outside the warband of Ashrak.'],
    goblins: [[], ['Assault on Lothlórien may not include more Goblin models (11) than Orc models (10).']], prowlers: [[], ['Too many throwing weapons: 6, at most 5.']],
    warg: ['Mordor Orc Shaman cannot take Warg in Assault on Lothlórien.'], preset: [[], GEN, 496]
  });
});

test('Fighting at Night: sight, shooting and powers reach 12", except for Cave Dwellers and lit models', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, out = {}; G.phase = 'shoot';
    const m = at('w_mt', 0, 0, 5), o = at('mordor_orc', 0, 0), gob = g('gob_w'), t = g('orc_tracker');
    const shot = (a, b) => x.shotInfo(a, b).err;
    gap(o, m, 12); out.at12 = [x.canSee(m, o), x.canSee(o, m), shot(m, o)];
    gap(o, m, 12.2); out.past12 = [x.canSee(m, o), x.canSee(o, m), shot(m, o)];
    G.sides.evil.key = 'WH'; out.byDay = [x.canSee(m, o), shot(m, o), x.nightMod(o)]; G.sides.evil.key = 'ASL';
    // a Cave Dweller sees by night, but is itself no easier to see
    o.x = 300; gap(gob, m, 14); out.cave = [x.canSee(gob, m), x.canSee(m, gob)]; gob.x = 320;
    // Blinding Light lights up friend and foe within 6" of its caster
    gap(o, m, 14); const w = at('gandalf_white', 5, 0); w.z = o.z; w.x = o.r + w.r + 5; G.powers = [{ caster: w.id, key: 'blinding', dur: 't' }]; G.ver++;
    out.lit = [x.canSee(m, o), shot(m, o), x.nightMod(o)]; w.x += 2; G.ver++; out.unlit = [x.canSee(m, o), x.nightMod(o)]; G.powers = [];
    // a power: Transfix reaches 12"; with a longer range the dark is in the way
    away(); const c = at('muzgur', 0, 0), k = g('cap_mt'); gap(k, c, 11.9); out.near = x.canTarget(c, 'transfix', k);
    const P = UNITS.muzgur.powers.find(p => p[0] === 'transfix'), was = P[1]; P[1] = 18; gap(k, c, 13); out.far = x.canTarget(c, 'transfix', k); P[1] = was;
    // +1 To Wound against whom: an Orc, a Man, the Goblins of a Marauder and their Warg, a Bat Swarm
    const w0 = g('warg_marauder'); out.mods = [x.nightMod(o), x.nightMod(m), x.nightMod(gob), x.nightMod(w0), x.nightMod(w0, 'mount'), x.nightMod(g('bat_swarm')), x.nightMod(t)];
    return out;
  });
  const dark = 'too dark: more than 12″ away';
  expect(r).toEqual({ at12: [true, true, ''], past12: [false, false, dark], byDay: [true, '', 0], cave: [true, false], lit: [true, '', 0], unlit: [false, 1], near: '', far: dark, mods: [1, 1, 0, 0, 1, 0, 1] });
  await page.evaluate(() => ENGINE.refresh()); await expect(page.locator('#turn')).toContainText('Night');
  expect(errors).toEqual([]);
});

test('Fighting at Night: a bow wounds an Orc one better, Strikes do not', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const shoot = (uid, night) => page.evaluate(async ([uid, night]) => {
    const G = ENGINE.G; away(); G.sides.evil.key = night ? 'ASL' : 'WH'; const m = at('w_mt', 0, 0, 5), o = g(uid); gap(o, m, 6); o.alive = 1; o.w = o.wMax; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' };
    window.WT_TEST_DICE = [6, ENGINE.woundNeed(MISSILES[m.gear.missile].s, ENGINE.partD(o, 'rider'))[0] - 1]; window.__wounds = []; await ENGINE.doShoot(m, o); const mod = __wounds[0].mod; window.__wounds = null; return [mod, !!o.alive];
  }, [uid, night]);
  expect(await shoot('mordor_orc', true)).toEqual([1, false]);
  expect(await shoot('mordor_orc', false)).toEqual([0, true]);
  expect(await shoot('gob_w', true)).toEqual([0, true]);   // a Cave Dweller
  expect(errors).toEqual([]);
});

test('Fighting at Night: Siege Engines shoot past 12" but then only hit on a 6; a Dwarven Mirror lights up what stands near it', async ({ app }) => {
  const { page, errors } = app;
  await start(page, { good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt'), wb('avenger'), wb('windlance')] }, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = g('mordor_orc'), out = {}; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' };
    const set = (e, d) => { away(); for (const m of G.models) if (m.id !== o.id) m.M = 0; const E = at(e, 0, -10); E.rot = 0; const crew = G.models.filter(m => m.side === 'good' && ['avenger', 'windlance'].includes(m.uid) || /siege_crew/.test(m.uid)).filter(m => (e === 'mt_avenger') === (m.uid === 'avenger' || m.uid === 'mt_siege_crew'));
      crew.forEach((c, i) => { const a = Math.PI * (.6 + i * .4), l = E.r + c.r + .005; c.x = Math.sin(a) * l; c.z = -10 + Math.cos(a) * l; }); o.alive = 1; o.w = o.wMax; o.prone = 0; gap(o, E, d); return E; };
    let e = set('mt_avenger', 14); out.bolt = [x.siegeInfo(e, o).err, x.shootNeed(e, o).only6]; e = set('mt_avenger', 10); out.boltNear = [x.siegeInfo(e, o).err, x.shootNeed(e, o).only6];
    const fire = async (d, dice) => { e = set('dale_windlance', d); window.WT_TEST_DICE = dice; window.__wounds = []; const err = x.siegeInfo(e, o).err; await x.doSiegeShot(e, o); const w = __wounds.map(w => w.mod); window.__wounds = null; window.WT_TEST_DICE = []; return [err, w[0]]; };
    out.five = await fire(20, [5]); out.six = await fire(20, [6, 6, 6, 1]); out.near = await fire(10, [5, 6, 6, 1]);
    // the Mirror lights up friend and foe within 6" of it
    away(); const m = at('cap_mt', 0, 0); gap(o, m, 15); out.dark = x.canSee(m, o); x.setDwarfMirror('good', o.x, o.z + 4); out.mirror = [x.canSee(m, o), x.nightMod(o)]; return out;
  });
  expect(r).toEqual({ bolt: ['', true], boltNear: ['', false], five: ['', undefined], six: ['', 1], near: ['', 1], dark: false, mirror: [true, 0] });
  expect(errors).toEqual([]);
});

/* one Combat with fixed Duel dice that the side `win` wins. men: [uid, n, x, z] placed round the origin. Returns the To Wound bonus of each Strike by name */
const combat = (page, o) => page.evaluate(async ({ good, evil, sup, win, key, trap }) => {
  const G = ENGINE.G, x = ENGINE, keep = AI.combatOptions; AI.combatOptions = () => ({}); away(); G.sides.evil.key = key || 'ASL';
  for (const m of G.models) { m.M = 0; m.F = 0; }
  const put = ([u, n, a, d], c) => { const m = g(u, n); m.alive = 1; m.w = m.wMax = 9; const r = c.r + m.r + .01; m.x = c.x + Math.sin(a) * r; m.z = c.z + Math.cos(a) * r; return m; };
  const first = o => { const m = at(o[0], 0, 0, o[1]); m.alive = 1; m.w = m.wMax = 9; return m; };
  const [solo, many] = evil.length === 1 && good[0].length > 2 ? [evil, good] : [good, evil], c = first(solo[0]), rest = many.map(p => put(p, c));
  if (sup) { const b = rest[0], s = g(sup[0], sup[1]); s.alive = 1; s.w = s.wMax = 9; const l = Math.hypot(b.x, b.z); s.x = b.x / l * (l + b.r + s.r + .01); s.z = b.z / l * (l + b.r + s.r + .01); }
  if (trap) x.WALLS.push(...trap);
  G.phase = 'fight'; G.active = G.priority = 'evil'; G.ver++; x.pairCombats(); const f = G.fights[0];
  if (sup) { const s = g(sup[0], sup[1]); f.sup.evil = [s.id]; f.supOf = { [s.id]: rest[0].id }; }
  window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai';
  // the winner has sixes in the Duel, the loser ones; every To Wound roll after that is a 1
  window.WT_TEST_DICE = Array(200).fill(1);
  const D0 = window.resolveDuel; window.resolveDuel = async (...a) => { for (const s of ['good', 'evil']) for (const d of G.duel.dice[s]) d.v = d.nat = s === win ? 6 : 1; return D0(...a); };
  await x.openCombat(f); window.resolveDuel = D0; G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep; window.WT_TEST_DICE = [];
  const out = {}; for (const w of __wounds) if (w.src != null) { const k = G.models[w.src].uid; (out[k] = out[k] || []).push(w.mod); } window.__wounds = null; busy = false; x.WALLS.length = 0;
  return out;
}, o);

test('Ruthless Savagery: +1 To Wound in Strikes for Orcs and Goblins, only against an outnumbered enemy', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const uniq = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...new Set(v)]]));
  const go = async o => uniq(await combat(page, Object.assign({ win: 'evil', good: [['w_mt', 0]] }, o)));
  expect(await go({ evil: [['mordor_orc', 0, 0], ['mordor_orc', 1, 3.1]] })).toEqual({ mordor_orc: [1] });
  expect(await go({ evil: [['mordor_orc', 0, 0], ['gob_w', 0, 3.1]] })).toEqual({ mordor_orc: [1], gob_w: [1] });
  expect(await go({ evil: [['mordor_orc', 0, 0]] })).toEqual({ mordor_orc: [0] });
  // a Spider helps to outnumber, but gains nothing herself
  expect(await go({ evil: [['mordor_orc', 0, 0], ['hunting_spider', 0, 3.1]] })).toEqual({ mordor_orc: [1], hunting_spider: [0] });
  // the spearman behind does not count for the numbers, but his Strike has the bonus once they are right
  expect(await go({ evil: [['mordor_orc', 0, 0]], sup: ['mordor_orc', 4] })).toEqual({ mordor_orc: [0] });
  const two = await combat(page, { win: 'evil', good: [['w_mt', 0]], evil: [['mordor_orc', 0, 0], ['mordor_orc', 1, 3.1]], sup: ['mordor_orc', 4] });
  expect(two.mordor_orc.length).toBeGreaterThanOrEqual(3); expect([...new Set(two.mordor_orc)]).toEqual([1]);
  // not in another army, and not for the enemy
  expect(await go({ key: 'AGE', evil: [['mordor_orc', 0, 0], ['mordor_orc', 1, 3.1]] })).toEqual({ mordor_orc: [0] });
  expect(await go({ win: 'good', good: [['w_mt', 0], ['w_mt', 1]].map((m, i) => [...m, i * 3.1]), evil: [['mordor_orc', 0]] })).toEqual({ w_mt: [0] });
  expect(errors).toEqual([]);
});

test('Bat Swarm: halves the Fight of the enemies it fights, never Prone, never Trapped', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, c = at('cap_mt', 0, 0), w = at('w_mt', 0, 0), b = at('bat_swarm', 0, 0), o = at('mordor_orc', 0, 0), out = {}; G.phase = 'fight';
    const D = () => ({ f: { good: [c.id, w.id], evil: [b.id, o.id], sup: { good: [], evil: [] } }, dice: { good: [], evil: [] } });
    // the captain touches only the Orc, the Warrior both
    gap(o, c, 0); w.z = 100; out.f = [x.S(c).f, x.S(w).f]; gap(b, w, 0); b.x = w.x; G.ver++;
    out.free = x.topF(D(), 'good'); gap(b, c, 0); G.ver++; out.both = x.topF(D(), 'good');
    c.x = 50; c.z = 50; gap(b, w, 0); const d = D(); d.f.good = [w.id]; out.alone = x.topF(d, 'good'); d.f.good = [w.id]; d.f.sup.good = [c.id]; out.support = x.topF(d, 'good');
    x.knockDown(b); x.paralyse(b); out.prone = [b.prone, !!b.paralysed]; b.paralysed = 0; b.fx = {};
    return out;
  });
  expect(r.free).toBe(r.f[0]); expect(r.both).toBe(Math.max(Math.ceil(r.f[0] / 2), r.f[1])); expect(r.alone).toBe(Math.ceil(r.f[1] / 2)); expect(r.support).toBe(r.f[0]); expect(r.prone).toEqual([0, true]);
  // with walls behind and beside it and the enemy in front: an Orc is Trapped and takes two rolls per Strike, the bats are not
  const boxed = uid => page.evaluate(uid => { const r = UNITS[uid].base / 50 + .1; return [[-r - 1, -r - 1, -r, r + 2], [r, -r - 1, r + 1, r + 2], [-r - 1, -r - 1, r + 1, -r]]; }, uid)
    .then(trap => combat(page, { win: 'good', evil: [[uid, 0]], good: [['w_mt', 0, 0]], trap })).then(o => o.w_mt.length);
  expect([await boxed('mordor_orc'), await boxed('bat_swarm')]).toEqual([2, 1]);
  expect(errors).toEqual([]);
});

test('Spider Webs: Paralysed without a To Wound roll, rider and Mount at once; a Hero may pay a Fate Point', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const web = (uid, dice, opt = {}) => page.evaluate(async ([uid, dice, opt]) => {
    const G = ENGINE.G; away(); const s = at('giant_spider', 0, 0), t = g(uid); gap(t, s, opt.d || 6); t.F = opt.F == null ? 0 : opt.F; G.phase = 'shoot'; G.active = 'evil'; G.sh = { sub: 'normal' };
    window.WT_TEST_DICE = dice; window.__wounds = []; const err = ENGINE.shotInfo(s, t).err; if (!err) await ENGINE.doShoot(s, t);
    const r = [err, !!t.paralysed, t.prone, t.F, t.w === t.wMax, __wounds.length, WT_TEST_DICE.length]; window.__wounds = null; window.WT_TEST_DICE = []; return r;
  }, [uid, dice, opt]);
  expect(await web('w_mt', [5])).toEqual(['', true, 1, 0, true, 0, 0]);
  expect(await web('w_mt', [4])).toEqual(['', false, 0, 0, true, 0, 0]);
  expect(await web('cap_mt', [5], { F: 2 })).toEqual(['', false, 0, 1, true, 0, 0]);   // one point, no roll
  expect(await web('cap_mt', [5], { F: 0 })).toEqual(['', true, 1, 0, true, 0, 0]);
  expect((await web('w_mt', [], { d: 8.2 }))[0]).toBe('out of range (8″)');
  // asked of a human player
  await page.evaluate(() => { window.WT_TEST_FATE = ''; }); const p = web('cap_mt', [5], { F: 1 });
  await expect(page.locator('#box')).toContainText('Caught in the webs'); await page.locator('#box [data-v="n"]').click(); expect(await p).toEqual(['', true, 1, 1, true, 0, 0]);
  expect(errors).toEqual([]);
});

test('Spider Webs hit a rider and his Mount together', async ({ app }) => {
  const { page, errors } = app;
  await start(page, { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('knight_da', 'ahorse')])] }, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, s = at('giant_spider', 0, 0), t = g('knight_da'); gap(t, s, 6); const was = ENGINE.isCav(t); G.phase = 'shoot'; G.active = 'evil'; G.sh = { sub: 'normal' }; window.WT_TEST_DICE = [5];
    await ENGINE.doShoot(s, t); return [was, WT_TEST_DICE.length, !!t.paralysed, t.prone];   // no dice for "Rider or Mount?"
  });
  expect(r).toEqual([true, 0, true, 1]);
  expect(errors).toEqual([]);
});

test('Silent Hunters: in or behind woodland a Hunting Spider is seen from 6" at most', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const x = ENGINE, m = at('w_mt', 0, 0), h = g('hunting_spider'), s = g('giant_spider'), o = at('mordor_orc', 3, 20); const see = (t, d) => { gap(t, m, d); const r = x.canSee(m, t); return r; };
    const open = see(h, 8); x.AREAS.push({ kind: 'wood', x: 0, z: 9, r: 6 }); x.bucketAreas(); x.G.ver++;
    const inWood = x.inWood(0, 9), out = [open, inWood, see(h, 8), see(h, 5.9)]; gap(o, h, 8); out.push(x.canSee(o, h)); h.x = 90; out.push(see(s, 8)); return out;
  });
  // a bare spot on the table (Wrath of Bruinen looks for one) is no model, and must not stop the search
  expect(await page.evaluate(() => ENGINE.los(g('w_mt'), { x: 0, z: 10, r: .5, height: 1.3 }).vis > 0)).toBe(true);
  expect(r).toEqual([true, true, false, true, true, true]);   // friends still see it, and a Giant Spider does not hide
  expect(errors).toEqual([]);
});

test('Venom-back re-rolls every failed To Wound roll, a plain Hunting Spider only the 1s', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const strike = (n, dice) => page.evaluate(async ([n, dice]) => {
    const G = ENGINE.G, s = g('hunting_spider', n), t = g('w_mt'); t.alive = 1; t.w = t.wMax = 5; G.phase = 'fight';
    const groups = [], venom = !!ENGINE.flag(s, 'venom'); window.WT_TEST_DICE = dice; await ENGINE.woundRoll({ src: s, str: 5, tgt: t, strike: 1, failReroll: venom, groups, label: '' }); const r = [venom, WT_TEST_DICE.length, t.w]; window.WT_TEST_DICE = []; return r;
  }, [n, dice]);
  expect(await strike(0, [1, 6])).toEqual([false, 0, 4]);
  expect(await strike(0, [2, 6])).toEqual([false, 1, 5]);
  expect(await strike(1, [2, 6])).toEqual([true, 0, 4]);
  expect(errors).toEqual([]);
});

test('Packlord: only Wargs follow the Wild Warg Chieftain, for Heroic Actions and Stand Fast! alike', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  expect(await page.evaluate(() => { const c = g('wild_warg_chieftain'); return [ENGINE.heroicFor(c, c), ...['mordor_orc', 'warg_marauder', 'giant_spider', 'muzgur'].flatMap(u => [ENGINE.heroicFor(c, g(u)), ENGINE.heroicFor(c, g(u), true)]), ENGINE.heroicFor(g('muzgur'), c)]; }))
    .toEqual([true, false, false, false, false, false, false, false, false, true]);
  expect(errors).toEqual([]);
});

for (const [name, scenario, warbands] of [['the sample army', 'to_the_death', null], ['every other unit', 'domination', [wb('muzgur', [one('mordor_warg', 'bow', 2), one('mordor_warg', 'shts', 2), one('orc_tracker', '', 6)]), wb('ashrak', [one('hunting_spider', 'venom', 2), one('giant_spider', '', 2), one('prowler', '', 2), one('warg_marauder')]), wb('wild_warg_chieftain', [one('bat_swarm')]), wb('mordor_shaman')]]])
  test(`NPC battle at night with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    const { page, errors } = app;
    await seedNpc(page, seedOf('ASL ' + name));
    const r = await page.evaluate(([scenario, warbands]) => new Promise(res => {
      const good = { key: 'LL', gen: WTB.check('good', { good: WTB.preset('LL') }, { good: 'LL' }, 500).gen, warbands: WTB.preset('LL') }, evil = { key: 'ASL', gen: 'Muzgûr, Orc Shaman', warbands: warbands || WTB.preset('ASL') };
      startGame({ limit: 700, scenario, map: 'forest', sides: { good, evil }, ctrl: { good: 'ai', evil: 'ai' } }, { fast: true, training: true, onOver: () => res([ENGINE.G.phase, ENGINE.G.turn > 1]) });
    }), [scenario, warbands]);
    expect(r).toEqual(['over', true]);
    expect(errors).toEqual([]);
  });

test('the sample army and an army with every kind of base stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const { page, errors } = app, bad = [];   // a model without a place leaves the NPC waiting for ever after the deployment
  const lists = { sample: await page.evaluate(() => WTB.preset('ASL')), full: [wb('muzgur', [one('mordor_warg', 'sh', 15)]), wb('ashrak', [one('giant_spider', '', 8), one('hunting_spider', 'venom', 4), one('bat_swarm', '', 3)]), wb('wild_warg_chieftain', [one('warg_marauder', '', 4), one('bat_swarm', '', 4)])] };
  for (const [name, warbands] of Object.entries(lists)) for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    const why = await page.evaluate(([map, good, evil]) => {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      ENGINE.G.models.forEach(m => { m.undeployed = 0; }); return ENGINE.deployProblems('evil');
    }, [map, MEN, { key: 'ASL', gen: GEN, warbands }]);
    if (why) bad.push(`${name} ${map}: ${why}`);
  }
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
