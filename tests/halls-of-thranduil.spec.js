// Halls of Thranduil as Tabletop Admiral lists it: the Elves of Mirkwood (shared with Rangers of Mirkwood and The Battle of Five Armies), their special rules and
// the two army rules. The dice are fixed in each test.
const { test, expect, startSmall, dice, seedOf, seedNpc } = require('./helpers');

const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 6 }] }] };
const F = (uid, opt = '', n = 1) => ({ uid, opt, n }), T = (f = [], opts = []) => ({ hero: 'thranduil', opts, f });
/* everyone far from everyone until a test places him, on a bare table */
const start = async (page, warbands, evil = ORCS) => {
  await startSmall(page, { sides: { good: { key: 'HT', gen: warbands.some(w => w.hero === 'thranduil') ? 'Thranduil, King of the Woodland Realm' : 'Mirkwood Elf Captain', warbands }, evil } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    ENGINE.G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; return m; };
    /* b stands against a, in the direction deg */
    window.foe = (a, b, deg = 0) => { const r = a.r + b.r + .01, t = deg * Math.PI / 180; return at(b, a.x + Math.sin(t) * r, a.z - Math.cos(t) * r); };
    window.pair = () => { ENGINE.G.phase = 'fight'; ENGINE.G.priority = ENGINE.G.active = 'good'; ENGINE.pairCombats(); };
    /* the Combat of who, resolved by the NPC with the choices opt */
    window.fight = async (who, opt = {}) => {
      const G = ENGINE.G, keep = AI.combatOptions; AI.combatOptions = () => opt;
      const f = G.fights.find(f => !f.done && f.good.includes(who.id));
      window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep;
      return { n: window.__duelDice.good.filter(d => d.mid === who.id).length, hits: window.__wounds.filter(w => w.src === who.id).map(w => `S${w.str}+${w.mod}`) };
    };
  });
};

test('profiles, tiers, options and composition', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const p = k => { const u = UNITS[k], o = u.opts.filter(o => !o.onlyIn || o.onlyIn.includes('HT')); return [u.pts, u.stats.join(), (u.mwf || []).join(), u.heroics.map(h => h.slice(7)).join(), o.map(o => o.id + o.pts).join()].join(' | '); };
    const chk = (...good) => WTB.check('good', { good }, { good: 'HT' }, 5000), W = (hero, uid, opt) => chk({ hero, opts: [], f: uid ? [{ uid, opt, n: 1 }] : [] }).err.length;
    const list = Object.keys(ARMY.HT.heroes).concat(ARMY.HT.warriors);
    return { units: Object.fromEntries(list.filter(k => k !== 'sentinel').map(k => [k, p(k)])), tiers: ARMY.HT.heroes, sentinel: ARMY.HT.warriors.includes('sentinel'),
      guard: Object.keys(ARMY.HT.heroes).filter(h => !W(h, 'palace_guard', 'sh')), bare: [W('thranduil', 'palace_guard', ''), W('mirkwood_captain', 'mirkwood_warrior', '')],
      ravenhill: UNITS.legolas_mw.opts.filter(o => !o.onlyIn || o.onlyIn.includes('AR')).map(o => o.id + o.pts), elk: MOUNTS.greatElk };
  });
  expect(r.units).toEqual({
    thranduil: '130 | 6,7,3,4,4,3,3,4,4 | 3,3,3 | Resolve,Strength,Strike | harm10,elk30',
    legolas_mw: '105 | 6,6,2,4,5,2,2,4,4 | 3,2,3 | Accuracy,Strike | cloak5,horse20,orcrist1010',
    tauriel: '90 | 6,6,3,4,5,3,2,4,4 | 3,2,3 | Accuracy,Strike | elfbow5',
    palace_guard_captain: '80 | 6,6,3,4,6,2,2,4,4 | 2,1,1 | March | sh5',
    mirkwood_captain: '75 | 6,6,3,4,6,2,2,4,5 | 2,1,1 | March | ',
    mirkwood_ranger_captain: '75 | 6,6,3,4,4,2,2,4,5 | 2,1,1 | Accuracy | ',
    mirkwood_warrior: '9 | 6,5,3,3,5,1,1,5,6 |  |  | gl2,bow2,sh1',
    palace_guard: '12 | 6,5,3,3,5,1,1,5,5 |  |  | shsp2,sp1,sh1',
    mirkwood_knight: '16 | 6,5,3,3,5,1,1,5,6 |  |  | ',
    mirkwood_ranger: '14 | 6,5,3,3,3,1,1,5,6 |  |  | '
  });
  expect(r.tiers).toEqual({ thranduil: 'legend', legolas_mw: 'valour', tauriel: 'fortitude', palace_guard_captain: 'fortitude', mirkwood_captain: 'fortitude', mirkwood_ranger_captain: 'fortitude' });
  expect(r.sentinel).toBe(true);
  expect(r.guard).toEqual(['thranduil', 'legolas_mw', 'palace_guard_captain']);
  expect(r.bare).toEqual([1, 1]);
  expect(r.ravenhill).toEqual(['orcrist0']);
  expect(r.elk).toMatchObject({ mv: 10, f: 4, s: 4, d: 5, a: 0, w: 2, c: 6, base: 50, woodland: 1 });
});

test('Knife Fighter: one Attack more for each enemy after the first, at most 3 more', async ({ app }) => {
  const { page, errors } = app; await start(page, [{ hero: 'mirkwood_ranger_captain', opts: [], f: [F('mirkwood_ranger')] }]);
  const r = await page.evaluate(() => {
    const m = at(g('mirkwood_ranger'), 0, 0), out = [];
    for (let n = 0; n < 6; n++) { foe(m, g('orc_w', n), n * 60); pair(); out.push(ENGINE.S(m).a); }
    ENGINE.G.phase = 'move'; return { out, move: ENGINE.S(m).a };
  });
  expect(r).toEqual({ out: [1, 2, 3, 4, 4, 4], move: 1 });
  expect(errors).toEqual([]);
});

test('Elven glaive: one more Duel dice or one more Strike, and nothing while Supported', async ({ app }) => {
  const { page, errors } = app; await start(page, [{ hero: 'mirkwood_captain', opts: [], f: [F('mirkwood_warrior', 'gl', 3), F('mirkwood_warrior', 'sh', 1)] }]);
  const set = i => page.evaluate(i => { const m = at(g('mirkwood_warrior', i), 0, 0), o = foe(m, g('orc_w', i)); o.w = 9; pair(); return m.id; }, i);
  const go = (i, opt) => page.evaluate(([i, opt]) => fight(g('mirkwood_warrior', i), opt ? { ['gla' + g('mirkwood_warrior', i).id]: opt } : {}), [i, opt]);
  await set(0); await dice(page, 6, 5, 1, 1, 1, 1, 1, 1, 1, 1);
  expect((await go(0, 'duel'))).toMatchObject({ n: 2 });
  await page.evaluate(() => { at(g('mirkwood_warrior', 0), -40, 40); at(g('orc_w', 0), -40, -40); });
  await set(1); await dice(page, 6, 1, 1, 1, 1, 1, 1, 1);
  const s = await go(1, 'strikes'); expect(s.n).toBe(1); expect(s.hits.length % 2).toBe(0);
  const r = await page.evaluate(() => {
    const [a, b, , plain] = [0, 1, 2, 3].map(i => g('mirkwood_warrior', i)), f = { good: [a.id], evil: [], sup: { good: [], evil: [] }, supOf: {} }, out = [ENGINE.glaiveFree(a, f), ENGINE.glaiveFree(plain, f)];
    f.sup.good.push(b.id); f.supOf[b.id] = a.id; return out.concat(ENGINE.glaiveFree(a, f));
  });
  expect(r).toEqual([true, false, false]);
  expect(errors).toEqual([]);
});

test('King’s Guard, King’s Knights, the Elves of Mirkwood and Stoic Command need Thranduil near', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([F('palace_guard', 'sh'), F('mirkwood_knight'), F('mirkwood_warrior', 'sh')])]);
  const r = await page.evaluate(() => {
    const t = at(g('thranduil'), 0, 0), pg = g('palace_guard'), kn = g('mirkwood_knight'), w = g('mirkwood_warrior'), out = {};
    const put = (m, d) => at(m, t.r + m.r + d, 0), S = m => { const s = ENGINE.S(m); return [s.f, s.d]; }, ban = m => { const f = { good: [m.id], evil: [], sup: { good: [], evil: [] } }, b = ENGINE.bannerFor(f, 'good'); return !!b && b.has(m.id); };
    out.guard = [2.9, 3.1].map(d => S(put(pg, d))[0]); at(pg, 60, 60);
    out.knight = [5.9, 6.1].map(d => S(put(kn, d))); const horse = kn.mount; kn.mount = null; out.onFoot = S(put(kn, 1)); kn.mount = horse; at(kn, 60, 50);
    out.mod = [2.9, 3.1].map(d => ENGINE.elvesOfMirkwood(put(w, d))); out.banner = [2.9, 3.1].map(d => ban(put(w, d))); out.self = ban(t);
    t.alive = 0; ENGINE.G.ver++; out.gone = [ENGINE.elvesOfMirkwood(put(w, 1)), ban(w)]; return out;
  });
  expect(r).toEqual({ guard: [6, 5], knight: [[6, 6], [5, 5]], onFoot: [5, 5], mod: [true, false], banner: [true, false], self: false, gone: [false, false] });
  // a Strike next to him: +1 To Wound
  await page.evaluate(() => { const t = at(g('thranduil'), 0, 0), w = at(g('mirkwood_warrior'), 1.5, 0); foe(w, g('orc_w')); pair(); });
  await dice(page, 6, 1, 4, 1, 1, 1);
  expect((await page.evaluate(() => fight(g('mirkwood_warrior')))).hits[0]).toBe('S3+1');
  expect(errors).toEqual([]);
});

test('Bladelord and Fury of the Elvenking: outnumbered on foot he re-rolls failed rolls, and killing everyone earns a free Heroic Combat', async ({ app }) => {
  const { page, errors } = app; await start(page, [T()]);
  await page.evaluate(() => { const t = at(g('thranduil'), 0, 0); foe(t, g('orc_w', 0), 0); foe(t, g('orc_w', 1), 120); pair(); });
  // Duel: 3 dice for him, 1 for each Orc; the first Strike fails and is re-rolled, the others wound
  await dice(page, 6, 6, 6, 1, 1, 2, 6, 2, 6, 6, 6);
  await page.evaluate(() => fight(g('thranduil')));
  const r = await page.evaluate(() => {
    const G = ENGINE.G, t = g('thranduil'), cost = () => ENGINE.heroicCost(t, 'Heroic Combat'), dead = [g('orc_w', 0), g('orc_w', 1)].map(o => o.alive), now = cost();
    G.turn++; const next = cost(); G.turn++; return { dead: dead.map(Boolean), now, next, after: cost(), left: t.st.outnum || 0 };
  });
  expect(r).toEqual({ dead: [false, false], now: 1, next: 0, after: 1, left: 0 });
  expect(errors).toEqual([]);
});

test('Bladelord on the Great Elk re-rolls only natural 1s, and against one enemy nothing', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([], ['elk'])]);
  const go = n => page.evaluate(async n => {
    const t = at(g('thranduil'), 0, 0), foes = [0, 1].map(i => g('orc_w', i)); foes.forEach(o => { o.w = o.wMax = 9; o.alive = 1; at(o, 50, -50 + o.id); });
    for (let i = 0; i < n; i++) foe(t, foes[i], i * 170); pair(); ENGINE.G.fights.forEach(f => f.done = 0);
    await fight(t); return { w: foes.map(o => 9 - o.w) };
  }, n);
  await dice(page, 6, 6, 6, 1, 1, 1, 6, 2, 2, 2, 2, 2, 2);
  const two = await go(2); expect(two.w[0] + two.w[1]).toBe(1);
  await page.evaluate(() => { ENGINE.G.turn++; ENGINE.G.models.forEach(m => m.st = {}); });
  await dice(page, 6, 6, 6, 1, 1, 1, 1, 1, 1, 1, 1);
  expect((await go(1)).w).toEqual([0, 0]);
  expect(errors).toEqual([]);
});

const moving = page => page.evaluate(() => { const G = ENGINE.G; G.phase = 'move'; G.mv = { sub: 'normal', queue: [], hero: null }; G.active = G.priority = 'good'; G.cur = null; G.models.forEach(m => { m.st = {}; }); G.ver++; });

test('Do not talk to me of Dragon fire: Terror for a Will Point, and on foot enemies within 3″ flee', async ({ app }) => {
  const { page, errors } = app; await start(page, [T()]); await moving(page);
  await page.evaluate(() => { const t = at(g('thranduil'), 0, 0); [[2, 0], [0, 2.5], [-6, 0]].forEach(([x, z], i) => at(g('orc_w', i), x, z)); });
  await dice(page, 1, 1, 6, 6);
  const r = await page.evaluate(async () => {
    const t = g('thranduil'), o = [0, 1, 2].map(i => g('orc_w', i)), before = ENGINE.terrorOf(t, o[0]);
    const p = ENGINE.dragonFire(t); await new Promise(r => setTimeout(r, 300));
    const all = document.querySelector('#modal [data-v="all"], [data-v="all"]'); if (all) all.click(); await p;
    return { before, asked: !!all, W: t.W, terror: ENGINE.terrorOf(t, o[2]), pos: o.map(m => [m.x, m.z].map(v => Math.round(v * 10) / 10)), st: o.map(m => m.st.stunned || 0), budget: o.map(m => ENGINE.moveBudget(m)), again: ENGINE.canDragonFire(t) };
  });
  // the farthest first: the Orc at z 2.5 rolls 2 and flees straight back 6", the one beside him rolls 12 and stands
  expect(r).toEqual({ before: false, asked: true, W: 2, terror: true, pos: [[2, 0], [0, 8.5], [-6, 0]], st: [0, 2, 0], budget: [6, 0, 6], again: false });
  await page.evaluate(() => { ENGINE.G.models.forEach(m => { m.st = {}; }); });
  expect(await page.evaluate(() => ENGINE.terrorOf(g('thranduil'), g('orc_w')))).toBe(false);
  expect(errors).toEqual([]);
});

test('on the Great Elk Dragon fire only gives Terror', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([], ['elk'])]); await moving(page);
  const r = await page.evaluate(async () => { const t = at(g('thranduil'), 0, 0), o = at(g('orc_w'), 2.5, 0); await ENGINE.dragonFire(t); return { x: o.x, terror: ENGINE.terrorOf(t, o), W: t.W }; });
  expect(r).toEqual({ x: 2.5, terror: true, W: 2 });
  expect(errors).toEqual([]);
});

test('Majestic Steed: a Strength 4 hit on the Charge, he rides on after a kill, and his Strikes have Strength 5', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([], ['elk'])]); await moving(page);
  await page.evaluate(() => { at(g('thranduil'), 0, 0); at(g('orc_w', 0), 0, -4); at(g('orc_w', 1), 0, -8); });
  await dice(page, 6);
  const a = await page.evaluate(async () => { const t = g('thranduil'), o = g('orc_w'); await ENGINE.doCharge(t, o); return { dead: !o.alive, act: t.st.act, moved: t.st.moved, left: ENGINE.moveBudget(t), z: t.z }; });
  expect(a.dead).toBe(true); expect(a.act).toBe(1); expect(a.moved).toBe(0); expect(a.left).toBeCloseTo(10 + a.z, 1);
  await dice(page, 1);
  const b = await page.evaluate(async () => { const t = g('thranduil'), o = g('orc_w', 1); await ENGINE.doCharge(t, o); return { alive: o.alive, eng: ENGINE.engaged(t), act: t.st.act, ch: t.st.charged }; });
  expect(b).toEqual({ alive: 1, eng: true, act: 2, ch: 1 });
  await page.evaluate(() => { g('orc_w', 1).w = 9; pair(); });
  await dice(page, 6, 6, 6, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);
  const c = await page.evaluate(() => fight(g('thranduil')));
  expect(c.n).toBe(4); expect(new Set(c.hits)).toEqual(new Set(['S5+0']));
  expect(errors).toEqual([]);
});

test('Majestic Steed: a Cavalry model is hit twice, rider and Mount; on foot there is no hit', async ({ app }) => {
  const { page, errors } = app;
  await start(page, [T([], ['elk'])], { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'warg_rider', opt: '', n: 1 }, { uid: 'orc_w', opt: '', n: 2 }] }] }); await moving(page);
  const r = await page.evaluate(async () => {
    const t = at(g('thranduil'), 0, 0), o = ENGINE.G.models.find(m => m.side === 'evil' && m.mount); if (!o) return null; foe(t, o); window.__wounds = [];
    window.WT_TEST_DICE = Array(8).fill(1); const free = await ENGINE.elkCharge(t, o), n = window.__wounds.length; t.mount = null; window.__wounds = []; const none = await ENGINE.elkCharge(t, o);
    return { free, n, none, foot: window.__wounds.length };
  });
  expect(r).toEqual({ free: false, n: 2, none: false, foot: 0 });
  expect(errors).toEqual([]);
});

test('Majestic Steed also counts for the Charge after a Heroic Combat, and he rides on from there', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([], ['elk'])]);
  await page.evaluate(() => {
    const t = at(g('thranduil'), 0, 0); foe(t, g('orc_w', 0)); at(g('orc_w', 1), 0, -5); at(g('orc_w', 2), 0, -9); pair();
    const f = ENGINE.G.fights.find(f => f.good.includes(t.id)); f.hc = [t.id];
  });
  await dice(page, 6, 6, 6, 1, 6, 6, 6); await page.evaluate(() => fight(g('thranduil')));
  const go = (n, d) => page.evaluate(async ([n, d]) => { window.WT_TEST_DICE = [d]; const t = g('thranduil'), o = g('orc_w', n), G = ENGINE.G; await ENGINE.hcMoveTo(t, 0, 0, o); return { dead: !o.alive, on: !!G.hcMove, left: G.hcMove ? Math.round(ENGINE.moveBudget(t)) : 0, maj: t.st.majestic }; }, [n, d]);
  const a = await go(1, 6); expect(a).toMatchObject({ dead: true, on: true, maj: 1 }); expect(a.left).toBeLessThan(10);
  expect(await go(2, 1)).toMatchObject({ dead: false, on: false });
  expect(errors).toEqual([]);
});

test('a player chooses with the glaive before the Duel, and the sword in two hands is one of the choices', async ({ app }) => {
  const { page, errors } = app; await start(page, [T([F('mirkwood_warrior', 'gl')])]);
  const id = await page.evaluate(() => { const m = at(g('mirkwood_warrior'), 0, 0); foe(m, g('orc_w')); pair(); window.WT_TEST_DICE = [6, 1, 1, 1, 1, 1]; window.__p = ENGINE.openCombat(ENGINE.G.fights[0]); return m.id; });
  const sel = page.locator(`select[name="gla${id}"]`); await expect(sel).toBeVisible();
  expect(await sel.locator('option').evaluateAll(l => l.map(o => o.value))).toEqual(['duel', 'strikes', '2h']); await expect(page.locator(`input[name="two${id}"]`)).toHaveCount(0);
  await sel.selectOption('2h'); await page.locator('#box button[data-v="go"]').click(); await expect(page.locator('#duelGo')).toBeVisible();
  expect(await page.evaluate(id => [ENGINE.G.duel.use2h[id], ENGINE.G.duel.dice.good.length], id)).toEqual([true, 1]);
  await page.locator('#duelGo').click(); await page.evaluate(() => window.__p);
  expect(errors).toEqual([]);
});

/* whole games between NPCs: the sample army, and one with all the rest (the Elk, glaives, Knights, Rangers) */
for (const [name, scenario, sides] of [
  ['the sample army', 'domination', null],
  ['the Great Elk, glaives, Knights and Rangers', 'to_the_death', [T([F('palace_guard', 'shsp', 4), F('mirkwood_ranger', '', 2), F('mirkwood_knight', '', 2)], ['harm', 'elk']),
    { hero: 'mirkwood_captain', opts: [], f: [F('mirkwood_warrior', 'gl', 6), F('mirkwood_warrior', 'bow', 2)] }]]
]) test(`NPCs play a whole game with Halls of Thranduil: ${name}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(([scenario, own]) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('the game stopped')), 200000), wb = own || WTB.preset('HT');
    const evil = { key: 'WH', gen: UNITS[WTB.preset('WH')[0].hero].name, warbands: WTB.preset('WH') };
    window.startGame({ limit: 600, scenario, sides: { good: { key: 'HT', gen: 'Thranduil, King of the Woodland Realm', warbands: wb }, evil }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 },
      { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: 'win' in o, turn: ENGINE.G.turn }); } });
  }), [scenario, sides]);
  expect(r.win).toBe(true); expect(r.turn).toBeGreaterThan(1);
  expect(errors).toEqual([]);
});
