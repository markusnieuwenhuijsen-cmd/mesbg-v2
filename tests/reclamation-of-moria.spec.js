// Reclamation of Moria (RM): its own Heroes and the tiers against Tabletop Admiral, the builder's rules, and each army and special rule with fixed dice.
const { test, expect, startSmall, seedNpc, seedOf } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, opt, n]) => ({ uid, opt, n })) });
const MO = { key: 'MO', gen: 'Goblin Captain', warbands: [wb('gob_cap', [['gob_w', 'sh', 4], ['gob_w', 'bow', 2]])] };
const TROLLS = { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [wb('gundabad_orc_captain', [['gundabad_troll', 'club', 1], ['gundabad_orc_warrior', 'sh', 4]])] };
const rm = (warbands, evil = MO) => ({ good: { key: 'RM', gen: 'Balin the Dwarf, King of Moria', warbands }, evil });
const begin = async (page, sides) => {
  await startSmall(page, { sides });
  await page.evaluate(() => {
    AI.combatOptions = () => ({});
    window.one = (uid, n = 0) => ENGINE.G.models.filter(m => m.uid === uid)[n];
    window.at = (uid, n, x, z) => { const m = one(uid, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
    window.mod = async (a, t, o = { strike: 1 }) => { window.__wounds = []; window.WT_TEST_DICE = [2, 2]; await ENGINE.woundRoll(Object.assign({ src: a, str: 4, tgt: t, part: 'rider', noMight: 1, groups: [], label: 'x' }, o)); window.WT_TEST_DICE = null; return window.__wounds[0].mod; };
    window.away = () => ENGINE.G.models.forEach((m, i) => { m.x = -22 + (i % 20) * 2; m.z = m.side === 'good' ? 22 : -22; });
  });
};

test('Balin, Flói and the list are those of Tabletop Admiral', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const f = k => { const u = UNITS[k]; return [u.pts, u.stats, u.mwf, u.heroics, u.unique, u.legacy, u.base].join('|'); };
    return { balin: f('balin_moria'), floi: f('floi'), heroes: ARMY.RM.heroes, champions: ['ori_ch', 'oin_ch'].map(k => { const u = UNITS[k]; return [u.pts, u.stats, u.mwf, u.heroics].join('|'); }), warriors: ARMY.RM.warriors, throwing: UNITS.dwarf_king.mustMount.RM,
      open: LISTS.filter(l => OPEN_LISTS[l.id] === 'RM').map(l => l.name), texts: ['balin_moria', 'floi'].flatMap(k => UNITS[k].rules).filter(n => !RULE_TEXT[n]) };
  });
  expect(r.balin).toBe('110|5,6,4,4,8,2,2,4,4|3,3,1|Heroic Defence,Heroic March,Heroic Resolve,Heroic Strike|1|1|25');
  expect(r.floi).toBe('75|5,4,4,4,6,2,2,5,4|1,3,1|Heroic Resolve|1|1|25');
  expect(r.heroes).toEqual({ balin_moria: 'legend', dwarf_king: 'valour', floi: 'fortitude', kings_champion: 'fortitude', dwarf_captain: 'fortitude', ori_ch: 'fortitude', oin_ch: 'fortitude', dwarf_shieldbearer: 'minor' });
  expect(r.champions).toEqual(['50|5,4,3,3,7,2,2,6,6|2,2,2|Heroic Defence', '60|5,4,4,4,8,2,2,4,6|1,5,1|Heroic Defence']);
  expect(r.warriors).toEqual(['dwarf_warrior', 'khazad_guard', 'iron_guard', 'dwarf_ranger']);
  expect(r).toMatchObject({ throwing: ['tw'], open: ['Reclamation of Moria'], texts: [] });
});

test('the builder: Balin is compulsory and the General, only he leads Khazad Guard, a Shieldbearer is a Minor Hero', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const chk = (...w) => { const c = WTB.check('good', { good: w.map(([hero, ...f]) => ({ hero, opts: hero === 'dwarf_king' ? ['tw'] : [], f: f.map(([uid, opt, n]) => ({ uid, opt, n })) })) }, { good: 'RM' }, 2000); return { gen: c.gen, err: c.err }; };
    return { ok: chk(['dwarf_king'], ['balin_moria', ['khazad_guard', '', 18]]), none: chk(['floi']).err, king: chk(['balin_moria'], ['dwarf_king', ['khazad_guard', '', 1]]).err,
      hg: chk(['balin_moria', ['khazad_guard', 'hg', 1]]).err.length, minor: chk(['balin_moria'], ['dwarf_shieldbearer', ['dwarf_warrior', 'sh', 7]]).err };
  });
  expect(r.ok).toEqual({ gen: 'Balin the Dwarf, King of Moria', err: [] });
  expect(r.none).toEqual([expect.stringContaining('must include Balin')]);
  expect(r.king).toEqual([expect.stringContaining('only join Balin')]);
  expect(r.hg).toBe(1);
  expect(r.minor).toEqual([expect.stringContaining('at most 6 followers')]);
});

test('Loremaster: the player names an enemy; friends within 6″ have +1 To Wound against it, with Strikes and shots, this turn', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria'), wb('floi', [['dwarf_ranger', 'lbow', 2]])]));
  await page.evaluate(() => {
    const G = ENGINE.G; away(); at('floi', 0, 0, 15); at('dwarf_ranger', 0, 3, 15); at('dwarf_ranger', 1, 12, 15); at('gob_w', 0, 0, 8); at('gob_w', 1, 2, 8); at('gob_w', 2, 0, -4);
    G.phase = 'move'; G.active = G.priority = 'good'; window.showScreen(null); ENGINE.select(one('floi').id); ENGINE.refresh();
  });
  await page.locator('#card button[data-act="lore"]').click();
  await expect(page.locator('#hint')).toContainText('Loremaster');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, f = one('floi'), g = one('gob_w'), g2 = one('gob_w', 1), [r1, r2] = [one('dwarf_ranger'), one('dwarf_ranger', 1)], out = { why: [ENGINE.loreTarget(f, one('gob_w', 2)), ENGINE.loreTarget(f, r1)] };
    await ENGINE.clickAt(one('gob_w', 2), null, false); out.still = !!G.pick; await ENGINE.clickAt(g, null, false);
    out.will = f.W; out.pick = G.pick; out.again = ENGINE.canLore(f);
    out.mods = [await mod(r1, g), await mod(r1, g, { shot: 1 }), await mod(r1, g, {}), await mod(f, g), await mod(r2, g), await mod(r1, g2), await mod(g2, r1)];
    f.x = 12; G.ver++; out.moved = [await mod(r1, g), await mod(r2, g)]; f.alive = 0; out.slain = await mod(r2, g); return out;
  });
  expect(r.why).toEqual([expect.stringContaining('out of range'), 'choose an enemy']);
  expect(r).toMatchObject({ still: true, will: 2, pick: null, again: false, mods: [1, 1, 0, 1, 0, 0, 0], moved: [0, 1], slain: 0 });
  expect(errors).toEqual([]);
});

test('The Living Lore: a Will point back for a slain Hero or Monster that Flói sees, never above his own three', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria'), wb('floi')], TROLLS));
  const r = await page.evaluate(async () => {
    away(); const f = at('floi', 0, 0, 15), b = at('balin_moria', 0, 3, 15), out = [];
    const slay = async (t, W, src = b) => { f.W = W; t.alive = 1; t.w = 1; t.F = 0; window.WT_TEST_DICE = [1, 1]; await ENGINE.wound(t, 'rider', src, []); window.WT_TEST_DICE = null; out.push(f.W + (t.alive ? ' alive' : '')); };
    const troll = at('gundabad_troll', 0, 0, 8), cap = at('gundabad_orc_captain', 0, 4, 8), orc = at('gundabad_orc_warrior', 0, -3, 8);
    await slay(troll, 1); await slay(cap, 1); await slay(orc, 1); await slay(cap, 3); await slay(b, 1, cap); return out;
  });
  expect(r).toEqual(['2', '2', '1', '3', '1']);
  expect(errors).toEqual([]);
});

test('A Desperate Defence: +1 To Wound with Strikes, only for this army and only while it is Broken', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria', [['dwarf_warrior', 'sh', 1]])]));
  const r = await page.evaluate(async () => {
    away(); const d = one('dwarf_warrior'), g = one('gob_w'), out = [await mod(d, g)]; ENGINE.G.sides.good.broken = ENGINE.G.sides.evil.broken = 1;
    out.push(await mod(d, g), await mod(d, g, { shot: 1 }), await mod(g, d)); return out;
  });
  expect(r).toEqual([0, 1, 0, 0]);
  expect(errors).toEqual([]);
});

test('Balin’s Last Stand: a surrounded Dwarf Hero declares a Heroic Defence for free, one with room does not', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria'), wb('floi')]));
  const r = await page.evaluate(() => {
    const G = ENGINE.G, out = {}, f = one('floi'), b = one('balin_moria'); away();
    f.x = 0; f.z = 15; f.M = 0; at('gob_w', 0, 0, 16.02); G.phase = 'fight'; ENGINE.pairCombats();
    out.room = [ENGINE.lastStandDefence(f), ENGINE.canDeclare(f, 'Heroic Defence', 'fight')];
    const ring = ms => ms.forEach((m, i) => { const a = i / ms.length * Math.PI * 2; m.x = Math.sin(a) * 1.02; m.z = 15 + Math.cos(a) * 1.02; });
    ring(G.models.filter(m => m.uid === 'gob_w')); G.ver++; ENGINE.pairCombats();
    out.ringed = [ENGINE.lastStandDefence(f), ENGINE.canDeclare(f, 'Heroic Defence', 'fight'), ENGINE.heroicCost(f, 'Heroic Defence'), ENGINE.canDeclare(f, 'Heroic Strike', 'fight')];
    f.fx.transfix = 1; out.transfix = ENGINE.canDeclare(f, 'Heroic Defence', 'fight'); f.fx.transfix = 0;
    out.idle = ENGINE.lastStandDefence(b); G.sides.good.key = 'KD'; out.other = ENGINE.lastStandDefence(f); G.sides.good.key = 'RM'; return out;
  });
  expect(r).toEqual({ room: [false, false], ringed: [true, true, 0, false], transfix: false, idle: false, other: false });
  await page.evaluate(() => { window.decl = ENGINE.declareHeroics('fight'); });
  await expect(page.locator('#box')).toContainText('Defence is free');
  await page.locator('#box input[value="Heroic Defence"]').check({ force: true });
  await page.locator('#box button[data-v="ok"]').click();
  expect(await page.evaluate(async () => [Object.values(await decl), one('floi').M])).toEqual([['Heroic Defence'], 0]);
  // the NPC takes it too
  expect(await page.evaluate(async () => { ENGINE.G.ctrl.good = 'ai'; return Object.values(await ENGINE.declareHeroics('fight')); })).toContain('Heroic Defence');
  expect(errors).toEqual([]);
});

test('Reclaim Moria: 2 Victory Points for more objectives than the enemy, never above 20', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria', [['dwarf_warrior', 'sh', 2]])]));
  const r = await page.evaluate(() => {
    const G = ENGINE.G, line = () => { const s = ENGINE.scoreVP(); return [s.vp.good, (s.rows.good.find(x => /Reclaim/.test(x[0])) || [])[1] || 0]; }, out = {};
    away(); G.scen = 'domination'; G.obj = [[0, 0], [10, 0], [-10, 0], [10, 10], [-10, 10], [0, 12], [0, -12]].map(([x, z], id) => ({ id, kind: 'obj', x, z, r: .5 }));
    out.none = line()[1]; at('dwarf_warrior', 0, 0, 1.5); out.one = line()[1]; at('gob_w', 0, 10, 1.5); out.level = line()[1];
    const far = G.obj; at('gob_w', 0, 20, -22); G.obj = far.map(o => Object.assign({}, o, { x: 0, z: 0 })); out.cap = line();
    G.scen = 'to_the_death'; G.obj = []; out.death = line()[1]; return out;
  });
  expect(r).toMatchObject({ none: 0, one: 2, level: 0, death: 0 });
  expect(r.cap[0]).toBeLessThanOrEqual(21);   // seven objectives of 3 points are 21 on their own: the bonus adds nothing
  expect(r.cap[1]).toBe(0);
  expect(errors).toEqual([]);
});

test('Longbeard and Durin’s Axe work for Balin, and the Dwarf King is a Khazad-dûm Dwarf here', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria'), wb('dwarf_king', [], ['tw'])]));
  expect(await page.evaluate(() => { const k = one('dwarf_king'), b = one('balin_moria'); return [ENGINE.kwHas(k, 'Khazad-dûm'), k.gear.missile, !!b.general, ENGINE.flag(b, 'durinsAxe')]; })).toEqual([true, 'tweapon', true, 1]);
  await page.evaluate(() => { window.WT_TEST_DICE = [6]; ENGINE.G.turn = 1; window.rolled = ENGINE.rerollPriority(2, 5, null); });
  await page.locator('#box button[data-v="balin"]').click();
  expect(await page.evaluate(async () => [await rolled, one('balin_moria').W])).toEqual([{ g: 6, e: 5 }, 2]);
  expect(errors).toEqual([]);
});

test('Ori and Óin have both keywords here; Chronicler works for them and not for Balin', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, rm([wb('balin_moria'), wb('ori_ch'), wb('oin_ch')], TROLLS));
  const r = await page.evaluate(async () => {
    away(); const o = at('ori_ch', 0, 0, 15), n = at('oin_ch', 0, 2, 15), b = at('balin_moria', 0, 4, 15), out = {};
    out.kw = [o, n].map(m => ['Erebor', 'Khazad-dûm'].map(k => ENGINE.kwHas(m, k)));
    const slay = async (src, i) => { for (const m of [o, n, b]) { m.M = ENGINE.U(m).mwf[0]; m.W = ENGINE.U(m).mwf[1]; m.F = ENGINE.U(m).mwf[2]; } src.W--; const w = src.W, t = at('gundabad_troll', 0, 0, 8); t.alive = 1; t.w = 1; ENGINE.G.ctrl.good = 'ai'; await ENGINE.wound(t, 'rider', src, []); return src.W - w; };
    out.back = [await slay(n), await slay(b)]; return out;
  });
  expect(r).toEqual({ kw: [[true, true], [true, true]], back: [1, 0] });
  expect(errors).toEqual([]);
});

for (const [scenario, evil] of [['domination', TROLLS], ['destroy_supplies', MO]]) test(`NPC game with every kind of unit, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const sides = rm([wb('balin_moria', [['khazad_guard', '', 4]]), wb('floi', [['iron_guard', '', 2], ['dwarf_ranger', 'lbow', 2]]), wb('dwarf_king', [], ['tw']), wb('kings_champion', [['dwarf_warrior', 'sh', 2]]), wb('dwarf_shieldbearer'), wb('ori_ch'), wb('oin_ch')], evil);
  const r = await page.evaluate(({ sides, scenario }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1200, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win, vp: o.vp.good, floi: ENGINE.G.models.find(m => m.uid === 'floi').W }); } });
  }), { sides, scenario });
  expect(['good', 'evil', null]).toContain(r.win);
  expect(r.vp).toBeLessThanOrEqual(20);
  expect(errors).toEqual([]);
});
