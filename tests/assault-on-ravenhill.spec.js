// Assault on Ravenhill as Tabletop Admiral lists it: Thorin with one Warband of Heroes, Legolas, Prince of Mirkwood, Tauriel, Bilbo, Master Burglar and the five
// army rules. The dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const GEN = 'Thorin Oakenshield, King Under the Mountain', ALL = ['dwalin_ch', 'fili_ch', 'kili_ch', 'legolas_mw', 'tauriel', 'bilbo_mb'];
const wbOf = ids => [{ hero: 'thorin_king', opts: [], f: ids.map(uid => ({ uid, opt: uid === 'legolas_mw' ? 'orcrist' : '', n: 1 })) }];
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 6 }] }] };
/* everyone far from everyone until a test places him, on a bare table */
const start = async (page, { ids = ALL, evil = ORCS, scenario } = {}) => {
  await startSmall(page, { scenario, sides: { good: { key: 'AR', gen: GEN, warbands: wbOf(ids) }, evil } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    ENGINE.G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; return m; };
    /* b stands against a, straight north (or south) of him */
    window.duel = (a, b, x = 0, z = 0, dz = -1) => { at(a, x, z); at(b, x, z + dz * (a.r + b.r + .01)); };
    window.pair = () => { ENGINE.G.phase = 'fight'; ENGINE.G.priority = ENGINE.G.active = 'good'; ENGINE.pairCombats(); };
    /* the Combat of who, resolved by the NPC without any choice at its start */
    window.fight = async who => {
      const G = ENGINE.G, keep = AI.combatOptions; AI.combatOptions = () => ({});
      const f = G.fights.find(f => !f.done && f.good.includes(who.id));
      window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep;
      return { lost: f.lost, n: window.__duelDice.good.filter(d => d.mid === who.id).length, str: window.__wounds.map(w => w.str) };
    };
  });
};

test('profiles, tiers and options', async ({ app }) => {
  const r = await app.page.evaluate(() => Object.assign(Object.fromEntries(['legolas_mw', 'tauriel', 'bilbo_mb'].map(k => { const u = UNITS[k]; return [k, [u.pts, u.stats.join(), u.mwf.join(), u.heroics.map(h => h.slice(7)).join(), u.kw.join(), u.opts.filter(o => !o.onlyIn || o.onlyIn.some(k => ['AR', 'ALT'].includes(k))).map(o => o.id + o.pts).join()].join(' | ')]; })), { tiers: ARMY.AR.tiers, heroes: ARMY.AR.heroes }));
  expect(r).toEqual({
    legolas_mw: '105 | 6,6,2,4,5,2,2,4,4 | 3,2,3 | Accuracy,Strike | Elf,Mirkwood,Infantry,Unique | orcrist0',
    tauriel: '90 | 6,6,3,4,5,3,2,4,4 | 3,2,3 | Accuracy,Strike | Elf,Mirkwood,Infantry,Unique | elfbow5',
    // the Elf bow is an option of Army of Lake-town only
    bilbo_mb: '75 | 4,3,3,2,6,2,2,4,4 | 3,3,3 | Defence,Resolve,Strike | Hobbit,Thorin’s Company,Infantry,Unique | ',
    tiers: { dwalin_ch: 'valour', fili_ch: 'valour', kili_ch: 'valour', legolas_mw: 'valour', tauriel: 'fortitude', bilbo_mb: 'fortitude' }, heroes: { thorin_king: 'legend' }
  });
});

test('composition: one Warband under Thorin, Legolas always with Orcrist, everyone once', async ({ app }) => {
  const r = await app.page.evaluate(all => {
    const chk = (...good) => WTB.check('good', { good }, { good: 'AR' }, 1000), T = (f, opts = []) => ({ hero: 'thorin_king', opts, f }), F = (uid, opt = '', n = 1) => ({ uid, opt, n });
    const full = chk(T(all.map(u => F(u, u === 'legolas_mw' ? 'orcrist' : ''))));
    return { full: [full.pts, full.models, full.err, full.gen], bare: chk(T([F('legolas_mw')])).err.length, twice: chk(T([F('dwalin_ch', '', 2)])).err.length, sword: chk(T([], ['orcrist'])).err.length, none: chk().err };
  }, ALL);
  expect(r.full).toEqual([650, 7, [], GEN]);
  expect([r.bare, r.twice, r.sword]).toEqual([1, 1, 1]);
  expect(r.none).toContain('Assault on Ravenhill must include Thorin, who is always the General.');
});

test('what the army rules do to the profiles; the wargear on the table', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, s = u => { const x = E.S(g(u)); return [x.f, x.a, x.d].join(); }, b = g('bilbo_mb'), l = g('legolas_mw'), t = g('tauriel');
    return { s: ['legolas_mw', 'fili_ch', 'kili_ch', 'dwalin_ch', 'tauriel', 'bilbo_mb'].map(s), bilbo: [b.gear.missile, b.gear.ring, b.gear.sting, b.gear.mithril], leg: [l.gear.missile, l.gear.orcrist, E.shotsAllowed(l), E.terrorOf(l, g('orc_w')), E.mType(l)],
      tau: [t.gear.missile || null, t.gear.cloak], wb: [...new Set(E.G.models.filter(m => m.side === 'good').map(m => m.wb))], tier: [l.tier, t.tier, b.tier], sworn: !!E.courageAuto(g('kili_ch'), 'test') };
  });
  expect(r).toEqual({ s: ['7,3,5', '5,3,8', '5,3,8', '6,3,8', '6,3,5', '3,2,6'], bilbo: ['stonesT', 1, 1, 1], leg: ['elfbow', 1, 3, true, 'hah'], tau: [null, 1], wb: [0], tier: ['valour', 'fortitude', 'fortitude'], sworn: true });
  // the same Dwarves have 2 Attacks in Erebor Reclaimed, and Thorin is a banner of 3" for Dwarves only
  await startSmall(page, { sides: { good: { key: 'ER', gen: GEN, warbands: [{ hero: 'thorin_king', opts: [], f: [] }, { hero: 'kili_ch', opts: [], f: [] }] }, evil: ORCS } });
  expect(await page.evaluate(() => [ENGINE.S(g('kili_ch')).a, ENGINE.flag(g('thorin_king'), 'bannerRange') || 0])).toEqual([2, 0]);
  expect(errors).toEqual([]);
});

test('The Line of Durin: a banner of 6" for everybody, also for Victory Points while he lives', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const l = g('legolas_mw'), t = g('thorin_king'), G = ENGINE.G, ban = x => { at(t, x, 0); pair(); const b = ENGINE.bannerFor(G.fights.find(f => f.good.includes(l.id)), 'good'); return !!(b && b.has(l.id)); };
    duel(l, g('orc_w')); const near = [ban(6.9), ban(7.2)], rows = () => { const v = ENGINE.scoreVP(); return [v.rows.good, v.rows.evil].map(x => x.filter(y => /banner/.test(y[0])).map(y => y[1])); };
    const live = rows(); t.alive = 0; return { near, live, dead: rows() };
  });
  expect(r).toEqual({ near: [true, false], live: [[2, 2], []], dead: [[2], [2]] });
});

test('Orcrist: Legolas throws it to Thorin at the start of a Fight Phase', async ({ app }) => {
  const { page } = app; await start(page);
  const at0 = await page.evaluate(async () => { const t = g('thorin_king'), l = g('legolas_mw'); at(l, 4, 0); at(t, 0, 0); pair(); await ENGINE.throwOrcrist(); duel(t, g('orc_w')); at(l, 7.2, 0); await ENGINE.throwOrcrist(); return document.getElementById('modal').hidden; });
  expect(at0).toBe(true);   // Thorin is not Engaged, then Legolas is too far: no question
  await page.evaluate(() => { at(g('legolas_mw'), 6.9, 0); window.thrown = ENGINE.throwOrcrist(); });
  await page.locator('#box button[data-v="n"]').click();
  expect(await page.evaluate(async () => { await thrown; return g('legolas_mw').gear.orcrist; })).toBe(1);
  await page.evaluate(() => { window.thrown = ENGINE.throwOrcrist(); });
  await page.locator('#box button[data-v="y"]').click();
  const r = await page.evaluate(async () => {
    await thrown; const t = g('thorin_king'), l = g('legolas_mw'), o = g('orc_w'), E = ENGINE, w = m => [!!m.gear.orcrist, E.baneVs(m, o), E.terrorOf(m, o), E.mType(m), E.elvenArms(m)];
    return { t: w(t), l: w(l), kind: FigModel.kindOf(l), keep: l.gear.missile };
  });
  expect(r).toEqual({ t: [true, 'Orc', true, 'hah', true], l: [false, null, false, 'hand', true], kind: 'hero', keep: 'elfbow' });
});

test('Orcrist and the NPC: only when Thorin has the better use for it', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const t = g('thorin_king'), l = g('legolas_mw'); ENGINE.G.ctrl.good = 'ai'; duel(t, g('orc_w')); duel(l, g('orc_cap'), 4, 0); pair();
    await ENGINE.throwOrcrist(); const kept = !!l.gear.orcrist; at(g('orc_cap'), 0, -60); await ENGINE.throwOrcrist(); return [kept, !!t.gear.orcrist];
  });
  expect(r).toEqual([true, true]);
});

test.describe('The King’s Protector', () => {
  test('free only while Thorin is Engaged within 6"', async ({ app }) => {
    const { page } = app; await start(page);
    const r = await page.evaluate(() => {
      const d = g('dwalin_ch'), t = g('thorin_king'), E = ENGINE; d.M = 0; duel(d, g('orc_w')); at(t, 5, 0); pair(); const c = () => E.canDeclare(d, 'Heroic Combat', 'fight'), out = [c()];
      duel(t, g('orc_w', 1), 5, 0); pair(); out.push(c(), E.heroicCost(d, 'Heroic Combat')); duel(t, g('orc_w', 1), 7.2, 0); pair(); out.push(c()); return out;
    });
    expect(r).toEqual([false, true, 0, false]);
  });
  test('the player sees that it is free, and what it asks of him', async ({ app }) => {
    const { page } = app; await start(page);
    await page.evaluate(() => { const d = g('dwalin_ch'), t = g('thorin_king'); d.M = 0; duel(d, g('orc_w')); duel(t, g('orc_cap'), 5, 0); pair(); window.dec = ENGINE.declareHeroics('fight'); });
    await expect(page.locator('#box')).toContainText('The King’s Protector');
    await page.locator('#box .hrow', { hasText: 'Dwalin' }).locator('input[value="Heroic Combat"]').check({ force: true });
    await page.locator('#box button[data-v="ok"]').click();
    expect(await page.evaluate(async () => [Object.values(await dec), g('dwalin_ch').M])).toEqual([['Heroic Combat'], 0]);
  });
  /* the whole Fight Phase, with the declaration made for him */
  const phase = page => page.evaluate(async () => {
    const G = ENGINE.G, keep = AI.heroics; G.phase = 'shoot'; G.active = 'evil'; G.priority = 'good'; G.sh = { sub: 'normal', queue: [], hero: null };
    AI.heroics = (p, s) => s === 'good' && p === 'fight' ? { [g('dwalin_ch').id]: 'Heroic Combat' } : {};
    G.ctrl.good = G.ctrl.evil = 'ai'; G.models.forEach(m => { if (m.side === 'good') m.M = 0; }); g('legolas_mw').gear.orcrist = 0;
    await window.fightPhase(); const f = G.fights.find(f => f.good.includes(g('dwalin_ch').id)), before = { hc: (f.hc || []).length, to: f.letTo && f.letTo[g('dwalin_ch').id].rule };
    AI.heroics = keep; G.ctrl.good = G.ctrl.evil = 'human'; return before;
  });
  test('Dwalin alone, and Dwalin beside Thorin', async ({ app }) => {
    const { page, errors } = app;
    // in a Combat of his own: he slays the orc and his Move takes him into the Combat of Thorin
    await start(page); await dice(page, 6, 6, 6, 1, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { window.fightPhase = async () => { await ENGINE.startFightPhase(); }; duel(g('dwalin_ch'), g('orc_w')); duel(g('thorin_king'), g('orc_cap'), 5, 0); });
    expect(await phase(page)).toEqual({ hc: 1, to: 'The King’s Protector' });
    const own = await page.evaluate(async () => { const d = g('dwalin_ch'), t = g('thorin_king'), G = ENGINE.G; await fight(d); const f = G.fights.find(f => !f.done); return [g('orc_w').alive, ENGINE.touching(d, g('orc_cap')), f.good.sort((a, b) => a - b).join() === [t.id, d.id].sort((a, b) => a - b).join(), G.hcMove]; });
    expect(own).toEqual([0, true, true, null]);
    // in the same Combat: Thorin Moves first and Charges, and Dwalin follows him into the new Combat
    await start(page); await dice(page, 6, 6, 6, 1, 1, 1, 1, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { at(g('orc_w'), 0, 0); at(g('dwalin_ch'), -1.01, 0); at(g('thorin_king'), 1.01, 0); at(g('orc_w', 1), 3.2, 0); });
    expect(await phase(page)).toEqual({ hc: 1, to: 'The King’s Protector' });
    await page.evaluate(() => fight(g('dwalin_ch')));
    const both = await page.evaluate(async () => {
      const d = g('dwalin_ch'), t = g('thorin_king'), G = ENGINE.G, e = g('orc_w', 1), who = G.hcMove && G.hcMove.ids.slice(), join = G.hcMove && G.hcMove.join; if (!who) return { who, join };
      await ENGINE.hcMoveTo(t, 0, 0, e); const f = G.fights.find(f => !f.done); return { who: who.join() === String(t.id), join: join.id === d.id, t: ENGINE.touching(t, e), d: ENGINE.touching(d, e), n: f && f.good.length, hc: G.hcMove };
    });
    expect(both).toEqual({ who: true, join: true, t: true, d: true, n: 2, hc: null });
    expect(errors).toEqual([]);
  });
});

test('Heroes of Mirkwood: Tauriel re-rolls failed To Wound rolls in Strikes', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => { const t = g('tauriel'); t.M = 0; duel(t, g('orc_cap')); g('orc_cap').M = g('orc_cap').F = 0; pair(); });
  await dice(page, 6, 6, 6, 1, 1, 1, 6, 1, 6, 1, 1);   // her three dice, his two, then 1 re-rolled into 6, 1 into 6
  const r = await page.evaluate(async () => { const x = await fight(g('tauriel')); return [x.lost, g('orc_cap').alive]; });
  expect(r).toEqual(['evil', 0]);
});

test('Blade Mistress: more Attacks for each enemy after the first while outnumbered', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, t = at(g('tauriel'), 0, 0), o = [0, 1, 2].map(n => g('orc_w', n)), a = () => { pair(); return E.S(t).a; }, out = []; t.M = 0;
    at(o[0], 0, -1.01); out.push(a()); at(o[1], .9, .47); out.push(a()); at(o[2], -.9, .47); out.push(a());
    at(g('fili_ch'), 0, -2.02); at(g('kili_ch'), 1.8, .95); out.push(a());   // three against three: not outnumbered
    at(g('fili_ch'), 30, 0); at(g('kili_ch'), 32, 0); a();
    window.WT_TEST_DICE = [6, 6, 6, 6, 6, 1, 1, 1, 6, 6, 6, 6, 6, 6, 6]; const f = await fight(t); out.push(f.n, f.str.length, o.map(m => m.alive).join(), t.st.blades); return out;
  });
  expect(r).toEqual([3, 4, 5, 3, 5, 3, '0,0,0', null]);
});

test('Vengeful Fury: Strength 5 and Defence 4 once Kili has fallen, and she must Charge', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, t = at(g('tauriel'), 0, 0), e = at(g('orc_w'), 0, -5), s = () => { const x = E.S(t); return [x.s, x.d].join(); }, out = [s(), E.forcedCharges(t).length];
    E.kill(g('fili_ch')); out.push(s()); E.kill(g('kili_ch')); out.push(s(), E.forcedCharges(t).length); await E.doMove(t, 0, 4); out.push(t.z); await E.doCharge(t, e); out.push(E.touching(t, e)); return out;
  });
  expect(r).toEqual(['4,5', 0, '4,5', '5,4', 1, 0, true]);
});

test('Throwing Stones: Bilbo throws after moving and as he Charges, and re-rolls To Wound', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, G = E.G, b = at(g('bilbo_mb'), 0, 0), o = at(g('orc_w'), 0, -8), out = []; b.M = 0; b.st.moved = 2;
    G.phase = 'shoot'; G.sh = { sub: 'normal', queue: [], hero: null }; out.push(E.canShoot(b), E.shotInfo(b, o).err);
    window.WT_TEST_DICE = [4, 1, 6, 6, 6]; await E.doShoot(b, o); out.push(o.alive, window.WT_TEST_DICE.length); return out;   // 3+, a 4+ after moving; the 1 To Wound is re-rolled
  });
  expect(r.slice(0, 2)).toEqual(['', '']); expect(r[3]).toBeLessThanOrEqual(2); expect(r[2]).toBe(0);
  await page.evaluate(() => { const G = ENGINE.G, b = at(g('bilbo_mb'), 0, 0), o = at(g('orc_w', 1), 0, -4); b.st = {}; G.phase = 'move'; G.cur = null; ENGINE.G.ver++; window.ch = ENGINE.doCharge(b, o); });
  await expect(page.locator('#box')).toContainText('Throw during the charge?');
  await page.locator('#box button[data-v="n"]').click(); await page.evaluate(() => ch);
});

test('Bilbo: Sting, the Mithril Coat and the Ring', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => { const b = g('bilbo_mb'); b.M = 0; duel(b, g('orc_w')); pair(); }); await dice(page, 6, 6, 1, 1, 1);
  const r = await page.evaluate(async () => { const b = g('bilbo_mb'), x = await fight(b), E = ENGINE; for (const m of E.G.models) if (m.side === 'good' && m !== b) m.alive = 0; b.ringOn = 1; return [x.str[0], E.flag(b, 'notAwoken'), E.flag(b, 'resistMagic')]; });
  expect(r).toEqual([3, 1, 1]);
});

test('the whole army, with its models, on the start screen', async ({ app }) => {
  const r = await app.page.evaluate(ids => { const c = (uid, gear = {}) => { const m = { uid, side: 'good', gear }; return [FigModel.covers(m), FigModel.kindOf(m)].join(); }; return { open: OPEN_LISTS.assault_on_ravenhill, listed: Object.values(LISTS).flat(3).includes('Assault on Ravenhill') || JSON.stringify(LISTS).includes('Assault on Ravenhill'), figs: ids.map(u => c(u)), orc: c('legolas_mw', { orcrist: 1 }) }; }, ALL);
  expect(r).toEqual({ open: 'AR', listed: true, figs: Array(6).fill('true,hero'), orc: 'true,orcrist' });
});

for (const [scenario, evil] of [['domination', ORCS], ['destroy_supplies', { key: 'GUN', gen: 'Azog, the Defiler', warbands: [{ hero: 'azog', opts: ['harm'], f: [{ uid: 'gundabad_orc_warrior', opt: 'sh', n: 10 }, { uid: 'gundabad_ogre', opt: '', n: 2 }] }] }]]) test(`NPC game with all seven Heroes, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(({ sides, scenario }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1000, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 8 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win, vp: o.vp.good }); } });
  }), { sides: { good: { key: 'AR', gen: GEN, warbands: wbOf(ALL) }, evil }, scenario });
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
});
