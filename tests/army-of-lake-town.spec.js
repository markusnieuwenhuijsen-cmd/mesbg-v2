// Army of Lake-town as Tabletop Admiral lists it, with the people of Lake-town whom other lists share: Bard the Bowman, his Family and Alfrid.
// The dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Master of Lake-town';
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [one('orc_w', '', 6)])] };
const GOOD = [wb('master_laketown', [one('laketown_guard', '', 2), one('laketown_guard', 'bow'), one('laketown_guard', 'sp')]), wb('bard', [one('bards_family')]), wb('braga'), wb('guard_captain'), wb('alfrid'), wb('tauriel', [one('kili'), one('bofur')], ['elfbow'])];
/* everyone far apart on a bare table; at() puts one model on its spot, duel() a against b, straight north of him */
const start = async (page, { good = GOOD, evil = ORCS, gen = GEN, scenario } = {}) => {
  await startSmall(page, { scenario, sides: { good: { key: 'ALT', gen, warbands: good }, evil } });
  await page.evaluate(() => {
    const G = ENGINE.G; for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    G.models.forEach((m, i) => { m.x = -66 + (i % 20) * 7; m.z = m.side === 'good' ? 60 : -60; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    if (g('master_laketown')) g('master_laketown').greedBearer = g('orc_cap').id;
    window.at = (m, x, z) => { m.x = x; m.z = z; m.alive = 1; G.ver++; return m; };
    window.duel = (a, b, x = 0, z = 0, dz = -1) => { at(a, x, z); at(b, x, z + dz * (a.r + b.r + .01)); };
    window.pair = () => { G.phase = 'fight'; G.priority = G.active = 'good'; ENGINE.pairCombats(); };
    /* the Combat of who, resolved by the NPC without any choice at its start */
    window.fight = async who => {
      const keep = AI.combatOptions; AI.combatOptions = () => ({});
      const f = G.fights.find(f => !f.done && f.good.includes(who.id));
      G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep;
      return { lost: f.lost, dead: f.evil.every(i => !G.models[i].alive) };
    };
  });
};

test('profiles, points, tiers and options', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const p = k => { const u = UNITS[k]; return [u.pts, u.stats.join(), (u.mwf || []).join(), u.heroics.map(h => h.slice(7)).join(), u.opts.filter(o => !o.onlyIn || o.onlyIn.includes('ALT')).map(o => o.id + o.pts).join()].join(' | '); };
    const ks = Object.keys(ARMY.ALT.heroes).concat(ARMY.ALT.warriors, 'bain', 'sigrid', 'tilda');
    return { p: Object.fromEntries(['bard', 'alfrid', 'bain', 'sigrid', 'tilda', 'bards_family', 'master_laketown', 'braga', 'guard_captain', 'laketown_guard'].map(k => [k, p(k)])),
      tauriel: p('tauriel'), heroes: ARMY.ALT.heroes, warriors: ARMY.ALT.warriors, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'ALT').map(l => l.name),
      untold: [...new Set(ks.flatMap(k => UNITS[k].rules.filter(x => !RULE_TEXT[x])))] };
  });
  expect(r.p).toEqual({
    bard: '130 | 6,5,3,4,4,3,3,4,4 | 3,3,3 | Accuracy,Resolve,Strength,Strike | windlance50',
    alfrid: '30 | 6,2,4,3,3,1,1,8,7 | 1,3,1 |  | ',
    bain: '0 | 6,3,4,3,3,1,2,6,7 | 1,3,2 | Strike | ', sigrid: '0 | 6,2,4,2,2,1,1,7,7 | 0,1,2 |  | ', tilda: '0 | 6,1,4,2,2,1,1,8,7 | 0,1,2 |  | ',
    bards_family: '60 | 6,3,4,3,3,1,2,6,7 | 1,3,2 |  | ',
    master_laketown: '70 | 6,3,5,3,4,1,2,8,7 | 2,4,2 | Defence | ', braga: '55 | 6,4,4,4,5,2,2,7,7 | 2,2,1 | Defence,March | ',
    guard_captain: '45 | 6,4,4,4,5,2,2,7,7 | 2,1,1 | March | ', laketown_guard: '7 | 6,3,4,3,4,1,1,8,8 |  |  | bow1,sp1'
  });
  expect(r.tauriel).toContain('elfbow5'); expect(r.untold).toEqual([]); expect(r.open).toEqual(['Army of Lake-town']);
  expect(r.heroes).toEqual({ master_laketown: 'valour', bard: 'fortitude', braga: 'fortitude', guard_captain: 'fortitude', alfrid: 'fortitude', tauriel: 'fortitude', fili: 'fortitude', kili: 'fortitude', oin: 'fortitude', bofur: 'fortitude' });
  expect(r.warriors).toEqual(['laketown_guard', 'bards_family', 'fili', 'kili', 'oin', 'bofur']);
});

test('composition: the Family with Bard or Tauriel, the Guard under Lake-town Heroes, the Dwarves with Tauriel or alone', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), c = (...good) => WTB.check('good', { good }, { good: 'ALT' }, 900), n = (...a) => c(...a).err.length;
    const fam = one('bards_family'), all = c(w('master_laketown', [one('laketown_guard', '', 6)]), w('bard', [fam]), w('tauriel', [one('kili'), one('fili')], ['elfbow']), w('oin')), p = WTB.check('good', { good: WTB.preset('ALT') }, { good: 'ALT' }, 500);
    return { all: [all.err, all.pts, all.models, all.gen], tauriel: n(w('bard'), w('tauriel', [fam])), braga: n(w('bard'), w('braga', [fam])), noBard: n(w('tauriel', [fam])), twoFam: n(w('bard', [fam]), w('tauriel', [fam])),
      guard: [n(w('alfrid', [one('laketown_guard')])), n(w('tauriel', [one('laketown_guard')])), n(w('kili', [one('laketown_guard')]))], dwarf: [n(w('bard', [one('kili')])), n(w('kili'), w('tauriel', [one('kili')]))],
      bows: [n(w('braga', [one('laketown_guard', 'bow', 2), one('laketown_guard', '', 4)])), n(w('braga', [one('laketown_guard', 'bow', 3), one('laketown_guard', '', 3)]))], preset: [p.err, p.pts >= 480 && p.pts <= 500, p.gen] };
  });
  expect(r).toEqual({ all: [[], 70 + 42 + 130 + 60 + 95 + 50 + 50 + 50, expect.any(Number), GEN].map((x, i) => i === 1 ? r.all[1] : i === 2 ? 15 : x), tauriel: 0, braga: 1, noBard: 1, twoFam: 1, guard: [0, 1, 1], dwarf: [1, 1], bows: [0, 1], preset: [[], true, expect.any(String)] });
});

test('on the table: the Family stands as three Heroes, and every model has its own sculpt', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, good = G.models.filter(m => m.side === 'good'), t = g('tauriel');
    return { n: good.length, fam: ['bain', 'sigrid', 'tilda'].map(u => [ENGINE.isHero(g(u)), g(u).wb === g('bard').wb, g(u).M, g(u).W, g(u).F].join()), gen: G.models[G.sides.good.general].uid, bow: t.gear.missile,
      kinds: good.map(m => [m.uid, FigModel.kindOf(m), FigModel.covers(m)].join()), spear: g('laketown_guard', 3).gear.spear };
  });
  expect(r.n).toBe(15); expect(r.fam).toEqual(['true,true,1,3,2', 'true,true,0,1,2', 'true,true,0,1,2']);
  expect(r.gen).toBe('master_laketown'); expect(r.bow).toBe('elfbow'); expect(r.spear).toBeTruthy();
  expect(r.kinds.filter(k => /false/.test(k) || /undefined/.test(k))).toEqual([]);
  expect(errors).toEqual([]);
});

test('Da! Down Here!: +1 Fight near one of the girls, and a re-roll in the Duel near both', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const b = at(g('bard'), 0, 0), f = () => ENGINE.S(b).f, out = [f()];
    at(g('sigrid'), 6 + 2 * b.r, 0); out.push(f()); at(g('sigrid'), 6.1 + 2 * b.r, 0); out.push(f());
    at(g('sigrid'), 5, 0); at(g('tilda'), -5, 0); out.push(f(), ENGINE.downHere(b)); return out;
  });
  expect(r).toEqual([5, 6, 5, 6, 2]);
  // Bard rolls 2, 2, 1 against 4: the lowest die becomes a 6 near both girls, and he wins
  const run = async both => { await start(page); await page.evaluate(both => { duel(g('bard'), g('orc_w')); g('bard').M = 0; at(g('sigrid'), 5, 3); if (both) at(g('tilda'), -5, 3); pair(); }, both); await dice(page, ...[1, 2, 2, 4, 6, 6, 6, 6, 6, 6]); return page.evaluate(async () => (await fight(g('bard'))).lost); };
  expect(await run(true)).toBe('evil'); expect(await run(false)).toBe('good');
});

test('Da! Down Here!: a free Heroic Combat to reach a girl who is Engaged; the player chooses between the two', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, b = g('bard'); duel(b, g('orc_w', 0)); duel(g('sigrid'), g('orc_w', 1), 5, 0); const M = b.M;
    pair(); let p = ENGINE.letHimGoDeclare({}); const one = [...document.querySelectorAll('#modal button')].map(x => x.dataset.v); document.querySelector('#modal [data-v="n"]').click(); await p;
    const no = (G.fights.find(f => f.good.includes(b.id)).hc || []).length;
    duel(g('tilda'), g('orc_w', 2), -5, 0); pair(); p = ENGINE.letHimGoDeclare({}); const two = document.querySelectorAll('#modal button').length; document.querySelector(`#modal [data-v="${g('tilda').id}"]`).click(); await p;
    const f = G.fights.find(f => f.good.includes(b.id)); G.ctrl.good = 'ai';
    await ENGINE.letHimGo(b, f.letTo[b.id].id);
    return { one, no, two, hc: f.hc[0] === b.id, to: f.letTo[b.id].id === g('tilda').id, free: b.M === M, joined: ENGINE.touching(b, g('orc_w', 2)) };
  });
  expect(r).toEqual({ one: ['y', 'n'], no: 0, two: 3, hc: true, to: true, free: true, joined: true });
});

test('Bard’s Family: Bard has no fear while one of them lives; when one is slain he must Charge, the slayer first', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, G = E.G, b = at(g('bard'), 0, 0), near = at(g('orc_w', 0), 0, -4), slayer = at(g('orc_w', 1), 4, -4), brave = () => E.courageAuto(b, 'terror');
    const out = { before: [!!E.berserkTarget(b), brave()] };
    const t = g('tilda'); t.alive = 0; t.slain = 1; t.slayer = slayer.id; G.ver++;
    out.after = [E.berserkTarget(b) === slayer, brave()];
    await E.doCharge(b, near); out.held = !E.touching(b, near) && !b.st.charged;   // the player is told whom he must Charge
    slayer.x = 60; G.ver++; out.other = E.berserkTarget(b) === near;
    slayer.x = 4; G.ver++; await E.doCharge(b, near, true); out.npc = E.touching(b, slayer);
    for (const u of ['bain', 'sigrid']) g(u).alive = 0; out.alone = brave(); return out;
  });
  expect(r).toEqual({ before: [false, 'Sworn Protector'], after: [true, 'Sworn Protector'], held: true, other: true, npc: true, alone: '' });
});

test('Family Bond: Bain near a sister has 2 Attacks and +1 Courage', async ({ app }) => {
  const { page } = app; await start(page);
  expect(await page.evaluate(() => { const b = at(g('bain'), 0, 0), v = () => [ENGINE.S(b).a, ENGINE.courageBonus(b, 'terror')].join(), far = v(); at(g('tilda'), 3 + 2 * b.r, 0); const near = v(); at(g('tilda'), 3.1 + 2 * b.r, 0); return [far, near, v()]; })).toEqual(['1,0', '2,1', '1,0']);
});

test('Rapid Fire and Swift Shot: up to three shots while he hits, within 3″ of the first target, and no -1 for Moving', async ({ app }) => {
  const { page } = app; await start(page);
  const setup = () => page.evaluate(() => {
    const G = ENGINE.G, b = at(g('bard'), 0, 0); b.st = {}; b.M = 0; [0, 2, 9].forEach((x, i) => { const o = at(g('orc_w', i), x, -14); o.w = o.wMax = 9; }); G.phase = 'shoot'; G.active = G.priority = 'good'; G.sh = { sub: 'normal', queue: [], hero: null };
    b.st.moved = 3; window.shoot = async i => { const e = g('orc_w', i), err = ENGINE.shotInfo(g('bard'), e).err; if (!err && !ENGINE.canShoot(g('bard'))) await ENGINE.doShoot(g('bard'), e); return err || g('bard').st.shots || 0; };
  });
  await setup();
  expect(await page.evaluate(() => [ENGINE.shootNeed(g('bard'), g('orc_w', 0)).need, ENGINE.shotsAllowed(g('bard'))])).toEqual([3, 1]);
  await dice(page, ...[3, 1, 3, 1, 3, 1]);
  expect(await page.evaluate(async () => [await shoot(0), !ENGINE.canShoot(g('bard')), String(await shoot(2)).slice(0, 10), await shoot(1), await shoot(0), !ENGINE.canShoot(g('bard'))])).toEqual([1, true, 'Rapid Fire', 2, 3, false]);
  await setup(); await dice(page, ...[2]);   // a miss ends it
  expect(await page.evaluate(async () => [await shoot(0), !ENGINE.canShoot(g('bard'))])).toEqual([1, false]);
});

test('Bard’s own Windlance and The Black Arrow: both re-rolls and no Scatter roll, once per game', async ({ app }) => {
  const { page, errors } = app;
  /* Bard beside his Windlance, an Orc 23" ahead; screen puts another Orc in the way */
  const prep = async screen => { await start(page, { good: [wb('master_laketown'), wb('bard', [], ['windlance'])] }); await page.evaluate(screen => {
    const G = ENGINE.G, b = g('bard'), e = window.gun = G.models[b.gunOf]; b.M = 0; e.x = 30; e.z = 16; e.rot = 0; at(b, 30 + e.r + .52, 16); const t = at(g('orc_w'), 30, 40); t.w = t.wMax = 9; if (screen) at(g('orc_w', 1), 30, 34);
    window.go = async v => { for (const m of G.models) m.st = {}; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' }; const p = ENGINE.doShoot(gun, t); await new Promise(r => setTimeout(r, 30));
      const q = !document.getElementById('modal').hidden && /Black Arrow/.test(document.querySelector('#modal').textContent); if (q) document.querySelector(`#modal [data-v="${v}"]`).click(); await p; return [q, t.prone ? 1 : 0, b.blackArrow || 0]; };
  }, screen); };
  // a miss, re-rolled into a hit, goes straight to the To Wound roll
  await prep(); await dice(page, 1, 5, 2); expect(await page.evaluate(() => go('y'))).toEqual([true, 1, 1]); expect(await diceLeft(page)).toBe(0);
  await dice(page, 1, 5, 2); expect((await page.evaluate(() => go('y')))[0]).toBe(false); expect(await diceLeft(page)).toBe(2);   // spent: the miss stands
  await prep(); await dice(page, 1, 5, 2); expect(await page.evaluate(() => go('n'))).toEqual([true, 0, 0]); expect(await diceLeft(page)).toBe(2);
  await prep(true); await dice(page, 5, 1, 5, 2); expect(await page.evaluate(() => go('y'))).toEqual([true, 1, 1]); expect(await diceLeft(page)).toBe(0);   // past the Orc in the way at the second try
  expect(await page.evaluate(() => { const o = UNITS.bard.opts.find(o => o.id === 'windlance'); return [o.pts, o.onlyIn]; })).toEqual([50, ['ALT']]);
  expect(errors).toEqual([]);
});

test('Dubious Counsel: each result, and Will to change the roll', async ({ app }) => {
  const { page } = app; await start(page);
  /* the player lets Alfrid counsel Bard; pick is the result he settles for */
  const go = async (nat, pick, before = {}) => {
    await dice(page, ...[nat]);
    return page.evaluate(async ({ pick, before }) => {
      const E = ENGINE, a = at(g('alfrid'), 0, 0), b = at(g('bard'), 4, 0); a.M = 1; a.W = 3; a.st = {}; b.st = {}; Object.assign(b, { M: 3, W: 3 }, before); E.G.ver++; const f0 = E.S(b).f;
      const p = E.dubiousCounsel(a); document.querySelector(`#modal [data-v="${b.id}"]`).click();
      for (let i = 0; i < 80 && !/What does/.test(document.querySelector('#modal').textContent); i++) await new Promise(r => setTimeout(r, 25));
      document.querySelector(`#modal [data-v="${pick}"]`).click(); await p;
      return { b: [b.M, b.W].join(), a: [a.M, a.W].join(), f: E.S(b).f - f0, fearless: !!E.flag(b, 'fearless'), c: b.st.counsel || 0 };
    }, { pick, before });
  };
  expect(await go(1, 1)).toEqual({ b: '2,3', a: '2,3', f: 0, fearless: false, c: 0 });
  expect(await go(1, 1, { M: 0 })).toEqual({ b: '0,3', a: '1,3', f: 0, fearless: false, c: 0 });
  expect(await go(4, 2, { W: 1 })).toEqual({ b: '3,2', a: '1,1', f: 0, fearless: false, c: 0 });
  expect(await go(3, 3)).toEqual({ b: '3,3', a: '1,3', f: 0, fearless: false, c: 3 });
  expect(await go(4, 4)).toEqual({ b: '3,3', a: '1,3', f: 0, fearless: true, c: 4 });
  expect(await go(5, 5)).toEqual({ b: '3,3', a: '1,3', f: 1, fearless: false, c: 5 });
  expect(await go(3, 6, { M: 1 })).toEqual({ b: '2,3', a: '1,0', f: 0, fearless: false, c: 0 });
  // only a Lake-town Hero within 6", and it comes with his Activation, once
  expect(await page.evaluate(async () => { for (const m of ENGINE.G.models) if (m.side === 'good') m.x = 60; const a = at(g('alfrid'), 0, 0); at(g('tauriel'), 3, 0); at(g('laketown_guard'), -3, 0); a.st = {}; await ENGINE.beginActivation(a); return [document.getElementById('modal').hidden, a.st.counselled]; })).toEqual([true, 1]);
});

test('Moneybags: +1 Fight and a banner for the men within 6″, paid with a Will Point', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, G = E.G, m = at(g('master_laketown'), 0, 3), a = g('laketown_guard', 0), b = g('braga'), k = g('kili'), f = () => [a, b, k].map(o => E.S(o).f).join();
    duel(a, g('orc_w', 0)); at(b, 5, 3); at(k, -4, 3); pair(); const before = f(), p = E.moneybags(); document.querySelector('#modal [data-v="y"]').click(); await p;
    const ban = () => { const s = E.bannerFor(G.fights.find(x => x.good.includes(a.id)), 'good'); return !!(s && s.has(a.id)); }, near = ban(); m.z = 4.5; G.ver++; const far = ban();
    a.st = {}; m.z = 3; G.ver++; const unpaid = ban();
    return { before, after: f(), W: m.W, near, far, unpaid };
  });
  expect(r).toEqual({ before: '3,4,5', after: '3,5,5', W: 3, near: true, far: false, unpaid: false });
});

test('The Master’s Coin: a Will Point for Braga within 3″ at the end of his Activation', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, m = at(g('master_laketown'), 0, 0), b = at(g('braga'), 3.9, 0), full = E.coinTarget(m); b.W = 0; const t = E.coinTarget(m) === b; b.x = 9; E.G.ver++; const far = E.coinTarget(m); b.x = 3; E.G.ver++;
    await E.masterCoin(m); return { full, t, far, W: [m.W, b.W], act: m.st.act, again: E.coinTarget(m) };
  });
  expect(r).toEqual({ full: null, t: true, far: null, W: [3, 1], act: 2, again: null });
});

test('Air of Self-importance: the three stay out of Bard’s Heroic Actions, but his Stand Fast! holds them', async ({ app }) => {
  const { page } = app; await start(page);
  expect(await page.evaluate(() => ['master_laketown', 'alfrid', 'braga', 'guard_captain', 'tauriel'].map(u => ['bard', 'bain', 'tauriel'].map(h => +ENGINE.heroicFor(g(h), g(u))).join('') + +ENGINE.heroicFor(g('bard'), g(u), true)))).toEqual(['0011', '0011', '0011', '1111', '1111']);
  // Bard and Braga win a Heroic Combat of Bard's: only Bard Moves on
  await page.evaluate(() => { const o = g('orc_w'); duel(g('bard'), o); duel(g('braga'), o, 0, -2 * (o.r + g('braga').r + .01) + .0, 1); at(g('bard'), 0, 0); at(o, 0, -(o.r + g('bard').r + .01)); at(g('braga'), 0, o.z - o.r - g('braga').r - .01); pair(); ENGINE.G.fights[0].hc = [g('bard').id]; });
  await dice(page, ...[6, 6, 6, 6, 6, 1, 6, 6, 6, 6, 6]);
  const r = await page.evaluate(async () => { const G = ENGINE.G, w = await fight(g('bard')); return { w, ids: (G.hcMove ? G.hcMove.ids : []).map(i => G.models[i].uid), moved: [g('bard').st.hcMoved === G.turn, g('braga').st.hcMoved === G.turn] }; });
  expect(r.w).toEqual({ lost: 'evil', dead: true }); expect(r.moved).toEqual([true, false]); expect(r.ids).not.toContain('braga');
});

test('Price of Greed: the named Hero comes into contact and the Master must pass a Courage Test or flee', async ({ app }) => {
  const { page } = app;
  const run = async (uid, roll) => {
    await start(page); await page.evaluate(() => { ENGINE.G.active = ENGINE.G.priority = 'evil'; const m = at(g('master_laketown'), 0, 0); m.W = 0; m.M = 0; }); await dice(page, ...roll);
    return page.evaluate(async uid => { const m = g('master_laketown'), o = at(g(uid), 0, 4); await ENGINE.doCharge(o, m); return [ENGINE.touching(o, m), !!m.alive, !!m.slain]; }, uid);
  };
  expect(await run('orc_cap', [3, 4])).toEqual([true, false, false]);
  expect(await run('orc_cap', [4, 4])).toEqual([true, true, false]);
  expect(await run('orc_w', [1, 1])).toEqual([true, true, false]); expect(await diceLeft(page)).toBe(2);   // an Orc without the gold
  // the enemy player names the Hero
  await start(page, { evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap'), wb('orc_cap')] } });
  expect(await page.evaluate(async () => { const m = g('master_laketown'), t = g('orc_cap', 1); m.greedBearer = null; document.getElementById('modal').hidden = true; const p = ENGINE.priceOfGreed(); document.querySelector(`#modal [data-v="${t.id}"]`).click(); await p; return m.greedBearer === t.id; })).toBe(true);
});

test('Save the Gold!: a Will Point when an enemy Hero falls within 3″, and at an Objective Marker in the End Phase', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, G = E.G, m = at(g('master_laketown'), 0, 0), c = g('orc_cap'), out = []; m.W = 1;
    at(c, 9, 0); E.kill(c, 'is slain'); out.push(m.W); at(c, 3, 0); E.kill(c, 'is slain'); out.push(m.W); at(g('orc_w'), 2, 0); E.kill(g('orc_w'), 'is slain'); out.push(m.W);
    G.obj = [{ id: 1, kind: 'obj', x: 0, z: m.r + .5, r: .5 }]; G.phase = 'fight'; G.fights = []; G.ctrl.good = G.ctrl.evil = 'ai';
    E.saveAtMarkers(); out.push(m.W); m.z = -2; G.ver++; E.saveAtMarkers(); out.push(m.W); m.z = 0; m.W = 4; E.saveAtMarkers(); out.push(m.W); return out;
  });
  expect(r).toEqual([1, 2, 2, 3, 3, 4]);
});

test('The Master’s Puppet, Everyone has a Price and Captain of the Guard', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, m = at(g('master_laketown'), 30, 40), b = at(g('braga'), 30, 45), w = at(g('laketown_guard'), 30, 47.5), c = at(g('guard_captain'), 31.5, 45), brave = () => E.courageAuto(b, 'terror'), dom = () => [w, c, b].map(o => E.dominance(o)).join();
    const out = { brave: brave(), price: [!!E.masterNear(c), !!E.masterNear(w)], dom: dom() }; b.W = 0; out.noWill = dom(); m.W = 0; out.broke = [brave(), !!E.masterNear(c)]; return out;
  });
  expect(r).toEqual({ brave: 'The Master’s Puppet', price: [true, false], dom: '2,2,1', noWill: '1,1,1', broke: ['', false] });
  /* one Strike of S3 or S4 against D5: the second die only counts with a re-roll */
  const strike = async (uid, W, rolls) => { await start(page); await dice(page, ...rolls); return page.evaluate(async ({ uid, W }) => { const s = at(g(uid), 0, 0), t = at(g('orc_w'), 0, -1); at(g('master_laketown'), 0, 3).W = W; t.w = t.wMax = 5; return !!await ENGINE.woundRoll({ src: s, str: 3, tgt: t, part: 'rider', strike: 1, noMight: 1, groups: [], label: '' }); }, { uid, W }); };
  expect([await strike('laketown_guard', 1, [1, 6]), await strike('laketown_guard', 0, [1, 6]), await strike('laketown_guard', 1, [2, 6]), await strike('braga', 1, [2, 6]), await strike('braga', 0, [2, 6])]).toEqual([true, false, false, true, false]);
});

test('Stubborn to a Fault and “I Shall Protect You”', async ({ app }) => {
  const { page } = app;
  const roll = async (uid, kind, rolls, near) => { await start(page); await dice(page, ...rolls); return page.evaluate(async ({ uid, kind, near }) => {
    const s = at(g(uid), 0, 0), t = at(g('orc_w'), 0, -1); t.w = t.wMax = 5; if (near) duel(g('kili'), g('orc_w', 1), 3, 0); pair(); window.__wounds = [];
    const ok = !!await ENGINE.woundRoll({ src: s, str: 3, tgt: t, part: 'rider', [kind]: 1, noMight: 1, groups: [], label: '' }); return [ok, window.__wounds[0].mod]; }, { uid, kind, near }); };
  expect(await roll('bofur', 'strike', [2, 6])).toEqual([true, 0]); expect(await roll('bofur', 'shot', [2, 6])).toEqual([true, 0]); expect(await roll('bard', 'strike', [2, 6])).toEqual([false, 0]);
  expect((await roll('tauriel', 'strike', [6], true))[1]).toBe(1); expect((await roll('tauriel', 'strike', [6], false))[1]).toBe(0); expect((await roll('tauriel', 'shot', [6], true))[1]).toBe(0);
});

test('the NPC: counsel, purse and coin, and the Master and the girls stay back', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, a = at(g('alfrid'), 0, 0), b = at(g('bard'), 3, 0), m = g('master_laketown'); b.M = 0;
    const who = AI.counselWho(a, [b, m]) === b, what = AI.counselWhat(a, b, 5, [2, 3, 4, 5, 6]); b.M = 3;
    const out = { who, what, idle: AI.counselWho(a, [b, m]), purse: [AI.moneybags(m, [1]), AI.moneybags(m, [1, 2])] }; m.W = 1; out.last = AI.moneybags(m, [1, 2]); m.W = 4; g('braga').W = 0; out.coin = AI.masterCoin(m, g('braga'));
    at(g('orc_w'), 0, -10); at(m, 0, 0); at(g('sigrid'), 20, 0); out.back = [m, g('sigrid')].map(o => AI._dbg.posValue(o, o.x, 0, 'good', 0) > AI._dbg.posValue(o, 0, -7, 'good', 0)); return out;
  });
  expect(r).toEqual({ who: true, what: 6, idle: null, purse: [false, true], last: false, coin: true, back: [true, true] });
});

for (const scenario of ['domination', 'to_the_death']) test(`NPC game with the sample army, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(scenario => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000), side = (s, key) => { const w = WTB.preset(key); return { key, gen: WTB.check(s, { [s]: w }, { [s]: key }, 500).gen, warbands: w }; };
    window.startGame({ limit: 500, scenario, sides: { good: side('good', 'ALT'), evil: side('evil', 'WH') }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
  }), scenario);
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
});
