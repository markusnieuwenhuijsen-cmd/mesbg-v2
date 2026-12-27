// Halls of Thranduil as Tabletop Admiral lists it: the Elves of Mirkwood (shared with Rangers of Mirkwood and The Battle of Five Armies), their special rules and
// the two army rules. The dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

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
