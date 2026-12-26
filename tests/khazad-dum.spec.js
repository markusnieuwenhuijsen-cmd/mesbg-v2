// The Kingdom of Khazad-dûm (KD): every unit against Tabletop Admiral (game data 2026.12.23), the builder's rules for the King's Champion Group,
// the Vault Warden Team and the Khazad Guard, and each army and special rule with fixed dice.
const { test, expect, startSmall, seedNpc, seedOf } = require('./helpers');

/* points | Mv F Sh S D A W C I | Might Will Fate | Heroic Tier | options with their points */
const TTA = {
  durin: '170|5,7,4,4,9,3,3,4,4|3,3,1|legend|',
  mardin: '80|5,5,4,4,8,2,2,5,5|2,2,2|valour|',
  dwarf_shieldbearer: '60|5,5,4,4,8,2,2,6,6|1,0,0|fortitude|',
  kings_champion: '140|5,6,4,5,7,3,2,5,6|2,1,1|fortitude|',
  dwarf_captain: '65|5,5,4,4,8,2,2,5,5|2,1,1|fortitude|',
  dwarf_ballista: '70|5,4,4,4,6,1,1,6,6|1,1,1|minor|',
  kings_herald: '0|5,4,4,4,7,1,1,6,6|0,1,2||',
  dwarf_siege_crew: '0|5,4,4,4,6,1,1,6,6|||',
  kd_ballista: '0|0,0,0,9,10,0,3,0,0|||',
  dwarf_warrior: '8|5,4,4,3,6,1,1,6,6|||banner 25,horn 25,bow 1,sh 1,2h 1',
  khazad_guard: '12|5,5,4,4,7,1,1,6,6|||hg 2',
  iron_guard: '15|5,4,4,4,6,2,1,6,6|||',
  dwarf_ranger: '8|5,4,3,3,5,1,1,6,6|||lbow 1,tw 1,2h 1',
  vault_warden_team: '25|5,4,4,4,9,1,1,6,6|||',
  iron_shield_bearer: '0|5,4,4,4,9,1,1,6,6|||',
  foe_spear_wielder: '0|5,4,4,4,6,1,1,6,6|||'
};
const wb = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, opt, n]) => ({ uid, opt, n })) });
const MO = { key: 'MO', gen: 'Goblin Captain', warbands: [wb('gob_cap', [['gob_w', 'sh', 4]])] };
const TROLLS = { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [wb('gundabad_orc_captain', [['gundabad_troll', 'club', 1], ['gundabad_orc_warrior', 'sh', 4]])] };
const kd = (warbands, evil = MO, gen = 'Durin, King of Khazad-dûm') => ({ good: { key: 'KD', gen, warbands }, evil });

/* in the page: put(uid, n, x, z) sets a model down; fight(dice) pairs the fights, plays the first one with these dice and returns the battle log */
const setUp = page => page.evaluate(() => {
  AI.combatOptions = () => ({});   // nobody shields or changes weapon: the dice go to the rule under test
  window.one = (uid, n = 0) => ENGINE.G.models.filter(m => m.uid === uid)[n];
  window.at = (uid, n, x, z) => { const m = one(uid, n); m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; return m; };
  window.fight = async (...dice) => {
    const G = ENGINE.G; G.ctrl.good = G.ctrl.evil = 'ai'; G.phase = 'fight'; ENGINE.pairCombats(); const n = G.log.length;
    window.__wounds = []; window.WT_TEST_DICE = dice; await ENGINE.openCombat(G.fights[0]); window.WT_TEST_DICE = null;
    G.ctrl.good = G.ctrl.evil = 'human'; return JSON.stringify(G.log.slice(0, G.log.length - n));
  };
});
const begin = async (page, sides, map) => { await startSmall(page, { sides, map }); await setUp(page); };

test('every unit has the profile, points, tier and options of Tabletop Admiral', async ({ app }) => {
  const r = await app.page.evaluate(ids => ({
    units: Object.fromEntries(ids.map(k => { const u = UNITS[k]; return [k, [u.pts, u.stats, u.mwf || '', ARMY.KD.heroes[k] || '', u.opts.map(o => `${o.id} ${o.pts}`)].join('|')]; })),
    king: [ARMY.KD.heroes.dwarf_king, UNITS.dwarf_king.mustMount.KD],
    texts: ids.flatMap(k => UNITS[k].rules).filter(n => !RULE_TEXT[n]),
    open: LISTS.filter(l => OPEN_LISTS[l.id] === 'KD').map(l => l.name), bases: [...new Set(ids.map(k => UNITS[k].base))],
    engine: UNITS.kd_ballista.engine, bows: ['dwarfbow', 'dwarflongbow'].map(k => [MISSILES[k].r, MISSILES[k].s]),
    listed: Object.keys(ARMY.KD.heroes).concat(ARMY.KD.warriors).sort()
  }), Object.keys(TTA));
  expect(r.units).toEqual(TTA);
  expect(r.king).toEqual(['valour', ['tw']]);
  expect(r.texts).toEqual([]);
  expect(r.open).toEqual(['Kingdom of Khazad-dum']);
  expect(r.bases.sort()).toEqual([25, 40]);
  expect(r.engine).toEqual({ s: 9, min: 6, max: 48, large: 0, direct: 1, accurate: 1, piercing: 1 });
  expect(r.bows).toEqual([[18, 3], [24, 3]]);
  for (const k of ['durin', 'mardin', 'dwarf_shieldbearer', 'kings_champion', 'dwarf_captain', 'dwarf_ballista', 'dwarf_warrior', 'khazad_guard', 'iron_guard', 'dwarf_ranger', 'vault_warden_team']) expect(r.listed).toContain(k);
});

test('the builder counts the group and the team, and guards the Khazad Guard, the gear and the limits', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const chkKing = (...w) => { const c = WTB.check('good', { good: w.map(([hero, ...f]) => ({ hero, opts: hero === 'dwarf_king' ? ['tw'] : [], f: f.map(([uid, opt, n]) => ({ uid, opt, n })) })) }, { good: 'KD' }, 2000); return { gen: c.gen, err: c.err }; };
    const chk = (...w) => { const c = WTB.check('good', { good: w.map(([hero, ...f]) => ({ hero, opts: [], f: f.map(([uid, opt, n]) => ({ uid, opt, n })) })) }, { good: 'KD' }, 2000); return { pts: c.pts, models: c.models, warriors: c.warriors, err: c.err, gen: c.gen, bows: c.bows, lim: c.bowLimit }; };
    return {
      king: chkKing(['mardin'], ['dwarf_king', ['khazad_guard', '', 3]]), kingAndDurin: chkKing(['durin'], ['dwarf_king', ['khazad_guard', '', 3]]).err, kingHg: chkKing(['mardin'], ['dwarf_king', ['khazad_guard', 'hg', 3]]).err,
      group: chk(['kings_champion', ['dwarf_warrior', 'sh', 10]]), tooMany: chk(['kings_champion', ['dwarf_warrior', 'sh', 11]]).err,
      team: chk(['dwarf_captain', ['vault_warden_team', '', 6]]), teams7: chk(['dwarf_captain', ['vault_warden_team', '', 7]]).err,
      guard: chk(['durin', ['khazad_guard', 'hg', 3]]), stray: chk(['durin'], ['dwarf_captain', ['khazad_guard', '', 1]]).err, noHg: chk(['durin'], ['mardin', ['dwarf_warrior', '', 1]]).err,
      bows: chk(['dwarf_captain', ['dwarf_ranger', 'lbow', 2], ['dwarf_warrior', 'sh', 1]]).err, iron: chk(['dwarf_captain', ['iron_guard', '', 6]]).err, throws: chk(['dwarf_captain', ['dwarf_ranger', 'tw', 6]]).err,
      ballista: chk(['dwarf_ballista'], ['dwarf_captain']), twoDurins: chk(['durin'], ['durin']).err, captains: chk(['dwarf_captain'], ['dwarf_captain'], ['dwarf_shieldbearer'], ['dwarf_shieldbearer']).err
    };
  });
  expect(r.king).toEqual({ gen: 'Dwarf King', err: [] });   // he leads Khazad Guard, so he is the General
  expect(r.kingAndDurin).toEqual([expect.stringContaining('Khazad Guard may only join')]);
  expect(r.kingHg.length).toBe(1);
  expect(r.group).toMatchObject({ pts: 230, models: 13, err: [] });
  expect(r.tooMany).toEqual([expect.stringContaining('at most 10 followers, now 11')]);
  expect(r.team).toMatchObject({ pts: 215, models: 13, warriors: 12, err: [] });
  expect(r.teams7).toEqual([expect.stringContaining('now 14')]);
  expect(r.guard).toMatchObject({ pts: 212, err: [], gen: 'Durin, King of Khazad-dûm' });
  expect(r.stray).toEqual([expect.stringContaining('Khazad Guard may only join')]);
  expect(r.noHg).toEqual([expect.stringContaining('must choose')]);
  expect(r.bows).toEqual([expect.stringContaining('Too many bows')]);
  expect(r.iron).toEqual([]);   // their throwing weapons are standard and not an option
  expect(r.throws).toEqual([expect.stringContaining('Too many throwing weapons')]);
  expect(r.ballista).toMatchObject({ pts: 135, models: 3, err: [] });
  expect(r.twoDurins.length).toBe(1);
  expect(r.captains).toEqual([]);
});

test('the group, the team and the Ballista come on the table with all their models', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin'), wb('kings_champion'), wb('dwarf_captain', [['vault_warden_team', '', 2]]), wb('dwarf_ballista')]));
  const r = await page.evaluate(() => {
    const G = ENGINE.G, ms = G.models.filter(m => m.side === 'good'), n = {}; for (const m of ms) n[m.uid] = (n[m.uid] || 0) + 1;
    return { n, start: G.sides.good.start, gen: G.models[G.sides.good.general].uid, tier: one('kings_herald').tier, sameWb: one('kings_herald', 1).wb === one('kings_champion').wb, wbs: [one('kings_champion').wb, one('iron_shield_bearer').wb, one('foe_spear_wielder').wb] };
  });
  expect(r.n).toEqual({ durin: 1, kings_champion: 1, kings_herald: 2, dwarf_captain: 1, iron_shield_bearer: 2, foe_spear_wielder: 2, dwarf_ballista: 1, kd_ballista: 1, dwarf_siege_crew: 1 });
  expect(r).toMatchObject({ start: 11, gen: 'durin', tier: 'fortitude', sameWb: true, wbs: [1, 2, 2] });
  expect(errors).toEqual([]);
});

test('The Herald’s Duty: +1 Defence for each touching model of the same group; The Life Guard: a touching Herald spends his Fate for the Champion', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('kings_champion'), wb('kings_champion')], MO, 'King’s Champion'));
  const r = await page.evaluate(async () => {
    const c = at('kings_champion', 0, 0, 0), h1 = at('kings_herald', 0, 1.02, 0), h2 = at('kings_herald', 1, -1.02, 0), foreign = at('kings_herald', 2, 0, 1.02), D = m => ENGINE.S(m).d, out = {};
    out.all = [D(c), D(h1), D(h2), D(foreign)];
    h2.x = -4; ENGINE.G.ver++; out.one = [D(c), D(h2)];
    c.F = 1; c.M = 0; const hit = async (...d) => { window.WT_TEST_DICE = d; await ENGINE.wound(c, 'rider', null, []); const left = window.WT_TEST_DICE.length; window.WT_TEST_DICE = null; return [c.w, h1.F, h2.F, foreign.F, c.F, left]; };
    out.saved = await hit(4); out.lost = await hit(1, 2);
    return out;
  });
  expect(r.all).toEqual([9, 8, 8, 7]);
  expect(r.one).toEqual([8, 7]);
  expect(r.saved).toEqual([2, 1, 2, 2, 1, 0]);   // the first Herald's Fate prevents the Wound
  expect(r.lost).toEqual([1, 0, 2, 2, 0, 0]);    // his last point and the Champion's own fail; the Herald who does not touch keeps his
  expect(errors).toEqual([]);
});

test('Iron Shield: -1 on the Duel Roll, unless a Foe Spear Supports him; the Foe Spear then has +1 To Wound against Monsters', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin'), wb('dwarf_captain', [['vault_warden_team', '', 1], ['dwarf_warrior', 'sh', 1]])], TROLLS));
  const r = await page.evaluate(async () => {
    const out = {}, dice = () => window.__duelDice.good.map(d => d.v);
    at('iron_shield_bearer', 0, 0, 0); const orc = at('gundabad_orc_warrior', 0, 0, 1.02);
    await fight(5, 2, 1); out.alone = dice();
    const again = () => { for (const m of ENGINE.G.models) { m.st = {}; m.prone = 0; } };
    again(); at('iron_shield_bearer', 0, 0, 0); at('foe_spear_wielder', 0, 0, -1.02); at('gundabad_orc_warrior', 0, 0, 1.02); out.D = ENGINE.S(one('iron_shield_bearer')).d;
    await fight(5, 5, 2, 1, 1, 1, 1); out.supported = dice(); out.orcMods = window.__wounds.map(w => w.mod);
    again(); const o = one('gundabad_orc_warrior'); o.x = 20; o.z = -40; at('iron_shield_bearer', 0, 0, 0); at('foe_spear_wielder', 0, 0, -1.02); const t = at('gundabad_troll', 0, 0, .5 + one('gundabad_troll').r + .02);
    await fight(6, 6, 1, 1, 1, 1, 1, 1, 1); const sp = one('foe_spear_wielder').id, sh = one('iron_shield_bearer').id;
    out.troll = { spear: window.__wounds.filter(w => w.src === sp).map(w => w.mod), shield: window.__wounds.filter(w => w.src === sh).map(w => w.mod) };
    return out;
  });
  expect(r.alone).toEqual([4]);
  expect(r.supported).toEqual([5, 5]);
  expect(r.D).toBe(9);
  expect(r.orcMods).toEqual([0, 0]);
  expect(new Set(r.troll.spear)).toEqual(new Set([1]));
  expect(new Set(r.troll.shield)).toEqual(new Set([0]));
  expect(errors).toEqual([]);
});

test('The Stubbornness of Dwarves: one dice again when the enemy rolls more, never twice, and not with as many dice', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin'), wb('dwarf_captain', [['dwarf_warrior', 'sh', 1], ['dwarf_warrior', 'banner', 1]])]));
  const r = await page.evaluate(async () => {
    const out = {}, w = one('dwarf_warrior'); w.x = 0; w.z = 0; at('gob_w', 0, 0, 1.02);
    out.even = /Stubbornness/.test(await fight(2, 5, 1, 1, 1, 1));
    const again = () => { for (const m of ENGINE.G.models) { m.st = {}; m.prone = 0; } w.alive = 1; w.w = 1; w.x = 0; w.z = 0; at('gob_w', 0, 0, 1.02); at('gob_w', 1, 1.02, 0); };
    again(); out.log = await fight(2, 5, 4, 6, 1, 1, 1); out.v = window.__duelDice.good.map(d => d.v);
    again(); at('dwarf_warrior', 1, 0, -2.5); const l = await fight(2, 5, 4, 3, 1, 1, 1, 1); out.v2 = window.__duelDice.good.map(d => d.v); out.banner = /banner/.test(JSON.stringify(ENGINE.G.duel && ENGINE.G.duel.notes || '') + l);
    return out;
  });
  expect(r.even).toBe(false);
  expect(r.log).toContain('The Stubbornness of Dwarves');
  expect(r.v).toEqual([6]);
  expect(r.v2).toEqual([3]);      // the re-rolled dice stands: the banner may not roll it once more
  expect(r.banner).toBe(false);
  expect(errors).toEqual([]);
});

test('Durin’s Axe re-rolls one Duel dice; the Mithril of Moria re-rolls a 1 To Wound; the Crown of Kings prevents a Wound on a 6', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin')]));
  const r = await page.evaluate(async () => {
    const out = {}, d = at('durin', 0, 0, 0), g = at('gob_w', 0, 0, 1.02); d.M = d.F = 0;
    const log = await fight(1, 2, 2, 4, 5, 1, 4, 4, 4); out.axe = /Durin’s Axe: .*re-rolls a Duel dice \(1 → 5\)/.test(log); out.dead = !g.alive; out.mod = window.__wounds[0].mod;
    const hit = async (...x) => { d.w = 3; window.WT_TEST_DICE = x; await ENGINE.wound(d, 'rider', null, []); window.WT_TEST_DICE = null; return d.w; };
    out.crown = [await hit(6), await hit(5)];
    out.passes = [ENGINE.flag(d, 'terror'), ENGINE.courageAuto(d, 'x'), d.gear.horn];
    // the re-roll of a 1 is for Strikes only
    const roll = async (o, ...x) => { const t = one('gob_w', 1); t.alive = 1; t.w = 1; t.prone = 0; window.WT_TEST_DICE = x; const ok = await ENGINE.woundRoll(Object.assign({ src: d, str: 4, tgt: t, part: 'rider', noMight: 1, groups: [], label: 'x' }, o)); const left = window.WT_TEST_DICE.length; window.WT_TEST_DICE = null; return [ok, left]; };
    out.strike = await roll({ strike: 1 }, 1, 6); out.shot = await roll({ shot: 1 }, 1, 6); out.two = await roll({ strike: 1 }, 2, 6);
    return out;
  });
  expect(r).toEqual({ axe: true, dead: true, mod: 1, crown: [3, 2], passes: [1, 'Fearless', 1], strike: [true, 0], shot: [false, 1], two: [false, 1] });
  expect(errors).toEqual([]);
});

test('Torozul, Mountain Fighters and Mountain Dweller', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin'), wb('mardin', [['dwarf_ranger', 'tw', 1], ['iron_guard', '', 1], ['dwarf_warrior', 'sh', 1]])], TROLLS), 'ruins');
  const r = await page.evaluate(async () => {
    const mod = async (a, t) => { window.__wounds = []; window.WT_TEST_DICE = [2, 2]; await ENGINE.woundRoll({ src: a, str: 4, tgt: t, part: 'rider', noMight: 1, strike: 1, groups: [], label: 'x' }); window.WT_TEST_DICE = null; return window.__wounds[0].mod; };
    const a = ENGINE.AREAS.find(a => a.kind === 'rubble'), out = { rubble: !!a }, m = one('mardin'), ra = one('dwarf_ranger'), orc = one('gundabad_orc_warrior'), troll = one('gundabad_troll');
    const to = (t, x, z) => { t.x = x; t.z = z; ENGINE.G.ver++; }; let open = null;
    for (let x = -15; x <= 15 && !open; x++) for (let z = -15; z <= 15 && !open; z++) if (ENGINE.AREAS.every(q => Math.hypot(q.x - x, q.z - z) > q.r + 3)) open = [x, z];
    to(orc, ...open); to(troll, ...open);
    out.torozul = [await mod(m, orc), await mod(m, troll)]; out.bane = ENGINE.baneOf(m); out.spear = !!m.gear.spear; out.open = await mod(ra, orc);
    to(orc, a.x, a.z); out.rough = [await mod(ra, orc), await mod(one('dwarf_warrior'), orc)];
    to(orc, a.x + a.r + .4, a.z); out.edge = await mod(ra, orc);   // part of the base is enough
    out.cost = ['dwarf_ranger', 'iron_guard', 'dwarf_warrior', 'mardin'].map(u => ENGINE.costMul(one(u), a.x, a.z));
    const k = a.kind; a.kind = 'marsh'; out.marsh = ENGINE.costMul(ra, a.x, a.z); a.kind = k;
    return out;
  });
  expect(r).toEqual({ rubble: true, torozul: [0, 1], bane: 'Troll', spear: true, open: 0, rough: [1, 0], edge: 1, cost: [1, 1, 2, 2], marsh: 2 });
  expect(errors).toEqual([]);
});

test('Durin’s Protector and In Defence of the King: a free Heroic Combat that ends in the General’s fight', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin'), wb('mardin'), wb('dwarf_shieldbearer'), wb('dwarf_shieldbearer')]));
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = {}; G.ctrl.good = 'ai';
const X = 0, Z = 15;   // open ground
    at('durin', 0, X, Z); at('gob_w', 0, X, Z + 1.02); const ma = at('mardin', 0, X + 4, Z), s0 = at('dwarf_shieldbearer', 0, X - 4, Z), s1 = at('dwarf_shieldbearer', 1, X, Z - 9), g1 = at('gob_w', 1, X + 4, Z + 1.02); at('gob_w', 2, X - 4, Z + 1.02); at('gob_w', 3, X, Z - 7.98);
    G.phase = 'fight'; ENGINE.pairCombats(); await ENGINE.letHimGoDeclare({});
    const fOf = m => G.fights.find(f => f.good.includes(m.id));
    out.hc = [ma, s0, s1].map(m => !!(fOf(m) && (fOf(m).hc || []).includes(m.id))); out.to = fOf(ma).letGo === one('durin').id; out.might = [ma.M, s0.M];
    G.ctrl.evil = 'ai'; window.WT_TEST_DICE = Array(60).fill(6); await ENGINE.openCombat(fOf(ma)); window.WT_TEST_DICE = null;
    out.slain = !g1.alive; out.joined = ENGINE.edge(ma, one('gob_w', 0)) <= .06;
    return out;
  });
  expect(r.hc).toEqual([true, true, false]);   // the other Shieldbearer stands more than 6" away
  expect(r).toMatchObject({ to: true, might: [2, 1], slain: true, joined: true });
  expect(errors).toEqual([]);
});

test('Dwarven Mirrors: placed after deployment, -1 To Hit, -1 Courage for Goblins, and taken away by an enemy that only moved', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('dwarf_captain', [['dwarf_warrior', 'sh', 2]])], { key: 'MO', gen: 'Goblin Captain', warbands: [wb('gob_cap', [['gob_w', 'bow', 4]])] }, 'Dwarf Captain'));
  const r = await page.evaluate(() => {
    const G = ENGINE.G, out = {}, w = at('dwarf_warrior', 0, 0, 0), g = at('gob_w', 0, 0, 10), need = () => ENGINE.shootNeed(g, w).need;
    G.props = []; out.base = need(); out.c0 = ENGINE.courageBonus(g, 'x');
    const foe = -ENGINE.edgeSg('good') * 20; out.why = [ENGINE.mirrorWhy('good', 0, foe), ENGINE.mirrorWhy('good', 0, 0)];
    ENGINE.setDwarfMirror('good', 0, 7); out.near = need(); out.c1 = ENGINE.courageBonus(g, 'x'); out.own = ENGINE.shootNeed(w, g).need === ENGINE.S(w).sh;
    out.block = ENGINE.blockedAt(0, 7, w); g.x = 0; g.z = 7 + 1.32;
    g.st = { shot: 1 }; ENGINE.removeDwarfMirrors(); out.shot = ENGINE.dwarfMirrors().length; g.st = { moved: 3 }; w.x = 0; w.z = 5.65; ENGINE.removeDwarfMirrors(); out.moved = ENGINE.dwarfMirrors().length;
    w.x = 0; w.z = -10; G.props = []; G.sides.good.mirrorsUp = 0; ENGINE.autoDwarfMirrors(); out.auto = ENGINE.dwarfMirrors('good').map(o => ENGINE.mirrorWhy('good', o.x, o.z)).length;
    out.dom = ['dwarf_captain', 'dwarf_warrior'].map(u => ENGINE.dominance(one(u)));
    return out;
  });
  expect(r.near).toBe(r.base + 1);
  expect(r.c1).toBe(r.c0 - 1);
  expect(r.why).toEqual(['in the enemy deployment zone', expect.stringContaining('model')]);
  expect(r).toMatchObject({ own: true, block: 'a Dwarven Mirror', shot: 1, moved: 0, auto: 2, dom: [2, 2] });
  expect(errors).toEqual([]);
});

test('the player sets down both mirrors by hand once both sides have deployed', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(({ good, evil }) => window.startGame({ limit: 500, scenario: 'to_the_death', sides: { good, evil }, ctrl: { good: 'human', evil: 'ai' } }, { fast: true }),
    kd([wb('dwarf_captain', [['dwarf_warrior', 'sh', 3]])], MO, 'Dwarf Captain'));
  await page.waitForFunction(() => {
    const G = ENGINE.G, D = G.dep, b = document.querySelector('#modal:not([hidden]) button'); if (b) b.click();
    if (D && D.cur && D.cur.side === 'good') ENGINE.depDone('good');
    return D && D.stage === 'mirrors';
  });
  await expect(page.locator('#hint')).toContainText('mirror 1 of 2');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, s = ENGINE.edgeSg('good'), out = {}, spots = []; for (let x = -8; x <= 8; x += 4) for (let z = -4; z <= 4; z += 2) if (!ENGINE.mirrorWhy('good', x, z)) spots.push([x, z]);
    out.bad = ENGINE.depPlaceMirror('good', 0, -s * 20); out.ok = ENGINE.depPlaceMirror('good', ...spots[0]); out.stage = G.dep.stage; ENGINE.depPlaceMirror('good', ...spots[spots.length - 1]); out.n = ENGINE.dwarfMirrors('good').length; return out;
  });
  expect(r).toEqual({ bad: false, ok: true, stage: 'mirrors', n: 2 });
  await page.waitForFunction(() => ENGINE.G.dep.stage === 'done' && ENGINE.G.phase !== 'deploy');
  expect(errors).toEqual([]);
});

test('The Ring of Durin: once per game his side re-rolls the Priority roll', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, kd([wb('durin')]));
  await page.evaluate(() => { window.WT_TEST_DICE = [6]; at('durin', 0, 0, 10); ENGINE.G.turn = 1; window.rolled = ENGINE.rerollPriority(2, 5, null); });
  await page.locator('#box button[data-v="ring"]').click();
  expect(await page.evaluate(() => window.rolled)).toEqual({ g: 6, e: 5 });
  expect(await page.evaluate(() => ENGINE.rerollPriority(2, 5, null))).toEqual({ g: 2, e: 5 });
  expect(errors).toEqual([]);
});

/* the special models together, played by the NPC to the end */
for (const [scenario, evil] of [['to_the_death', TROLLS], ['domination', MO]]) test(`NPC game with the King's Champion, Vault Wardens and the Ballista, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const sides = kd([wb('durin', [['khazad_guard', 'hg', 3]]), wb('mardin', [['vault_warden_team', '', 2], ['dwarf_ranger', 'lbow', 1], ['iron_guard', '', 2]]), wb('kings_champion', [['dwarf_warrior', '2h', 2]]), wb('dwarf_shieldbearer'), wb('dwarf_king', [], ['tw']), wb('dwarf_ballista')], evil);
  const over = await page.evaluate(({ sides, scenario }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1100, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win, up: ENGINE.G.sides.good.mirrorsUp }); } });
  }), { sides, scenario });
  expect(['good', 'evil', null]).toContain(over.win);
  expect(over.up).toBe(2);
  expect(errors).toEqual([]);
});
