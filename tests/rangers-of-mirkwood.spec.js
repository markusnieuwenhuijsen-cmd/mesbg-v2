// Rangers of Mirkwood as Tabletop Admiral lists it: Legolas or Tauriel as General, Mirkwood Rangers, the Dwarves of Thorin's Company as Heroes with a Warband of
// their own, and the five army rules. The dice are fixed in each test.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const GEN = 'Legolas Greenleaf, Prince of Mirkwood';
const W = (hero, opts = [], f = []) => ({ hero, opts, f });
const LIST = [W('legolas_mw', ['cloak'], [{ uid: 'mirkwood_ranger', opt: '', n: 3 }]), W('tauriel', ['elfbow']), W('thorin', ['orcrist']), W('kili'), W('bilbo_tc', ['stingring'])];
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 6 }] }] };
/* everyone far from everyone until a test places him, on a bare table */
const start = async (page, { list = LIST, gen = GEN, evil = ORCS } = {}) => {
  await startSmall(page, { sides: { good: { key: 'RMW', gen, warbands: list }, evil } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    ENGINE.G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; return m; };
    window.duel = (a, b) => { at(a, 0, 0); at(b, 0, -(a.r + b.r + .01)); };
    window.pair = () => { ENGINE.G.phase = 'fight'; ENGINE.G.priority = ENGINE.G.active = 'good'; ENGINE.pairCombats(); };
    /* n orcs round m */
    window.round = (m, n) => { at(m, 0, 0); [[0, -1.01], [.9, .47], [-.9, .47], [0, 1.01]].slice(0, n).forEach(([x, z], i) => at(g('orc_w', i), x, z)); pair(); };
    /* the Combat of who, with the choices the test gives (vals) in place of those of the NPC */
    window.fight = async (who, vals = {}) => {
      const G = ENGINE.G, keep = AI.combatOptions; AI.combatOptions = s => s === 'good' ? vals : {};
      const f = G.fights.find(f => !f.done && f.good.includes(who.id));
      window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep;
      return { lost: f.lost, n: window.__duelDice.good.filter(d => d.mid === who.id).length, wounds: window.__wounds.filter(w => w.src === who.id).length };
    };
  });
};

test('the list: Heroic tiers, units and the options of this list', async ({ app }) => {
  const r = await app.page.evaluate(() => { const A = ARMY.RMW, o = u => UNITS[u].opts.filter(x => !x.onlyIn || x.onlyIn.includes('RMW')).map(x => x.id + x.pts).join(); return { key: OPEN_LISTS.rangers_of_mirkwood, tiers: A.heroes, warriors: A.warriors, opts: ['legolas_mw', 'tauriel', 'thorin', 'bilbo_tc', 'mirkwood_ranger_captain', 'mirkwood_ranger'].map(o) }; });
  expect(r).toEqual({
    key: 'RMW', warriors: ['mirkwood_ranger'], opts: ['cloak5', 'elfbow5', 'orcrist10,oak5', 'stingring5', '', ''],
    tiers: { legolas_mw: 'valour', tauriel: 'valour', mirkwood_ranger_captain: 'fortitude', thorin: 'valour', dwalin: 'valour', kili: 'valour', fili: 'valour', balin: 'valour', bifur: 'fortitude', bofur: 'fortitude',
      bombur: 'fortitude', ori: 'fortitude', nori: 'fortitude', dori: 'fortitude', oin: 'fortitude', gloin: 'fortitude', bilbo_tc: 'fortitude' }
  });
});

test('composition: the General, compulsory wargear, who leads the Rangers and the Bow Limit', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const chk = (...good) => WTB.check('good', { good }, { good: 'RMW' }, 1000), H = (hero, opts = [], n = 0) => ({ hero, opts, f: n ? [{ uid: 'mirkwood_ranger', opt: '', n }] : [] });
    const both = chk(H('tauriel', [], 6), H('legolas_mw', [], 12), H('mirkwood_ranger_captain', [], 6)), T = chk(H('thorin', ['orcrist']), H('tauriel'));
    return { both: [both.pts, both.err, both.gen, both.bows], T: [T.err, T.gen], none: chk(H('thorin', ['orcrist']), H('mirkwood_ranger_captain')).err, dwarf: chk(H('legolas_mw'), H('dwalin', [], 2)).err,
      bare: chk(H('legolas_mw'), H('thorin'), H('bilbo_tc')).err, twice: chk(H('legolas_mw'), H('legolas_mw')).err.length, orcrist: chk(H('legolas_mw', ['orcrist'])).err.length };
  });
  expect(r).toEqual({
    both: [105 + 90 + 75 + 24 * 14, [], GEN, 0], T: [[], 'Tauriel, Ranger of Mirkwood'], none: ['Rangers of Mirkwood must include Legolas or Tauriel, who is always the General.'],
    dwarf: ['Mirkwood Ranger may only join the warband of a Mirkwood Hero.'], bare: ['Thorin Oakenshield must take the Orcrist in Rangers of Mirkwood.', 'Bilbo Baggins must take the Sting and The One Ring in Rangers of Mirkwood.'], twice: 1, orcrist: 1
  });
});

test('Knife Mastery and The Prince of Mirkwood: more Attacks while outnumbered, or Shielding, never both in a turn', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, l = g('legolas_mw'), t = g('tauriel'), k = g('mirkwood_ranger'), a = (m, n) => { round(m, n); const x = E.S(m).a; E.G.models.forEach((o, i) => { if (o.side === 'evil' || o === m) { o.x = -66 + i * 7; o.z = o.side === 'good' ? 60 : -60; } }); return x; }, out = {};
    for (const m of [l, t, k]) m.M = 0;
    out.a = [a(l, 1), a(l, 3), a(t, 3), a(k, 1), a(k, 4)];
    // Shielding: twice his own Attacks and no Strikes; the bonus is gone for the rest of the turn
    round(l, 3); window.WT_TEST_DICE = Array(40).fill(6); const s = await fight(l, { shield_good: true }); out.shield = [s.n, s.lost, s.wounds, l.st.noKnives, l.st.knivesOut || 0];
    round(l, 3); out.after = E.S(l).a;
    // the bonus first: then no Shielding later in the turn
    at(l, -60, 60); round(t, 3); window.WT_TEST_DICE = Array(60).fill(6); const u = await fight(t); out.blades = [u.n, t.st.knivesOut]; window.WT_TEST_DICE = [];
    return out;
  });
  expect(r).toEqual({ a: [2, 4, 5, 1, 4], shield: [4, 'evil', 0, 1, 0], after: 2, blades: [5, 1] });
  expect(errors).toEqual([]);
});

test('Shielding is offered to the Elves only, and no longer after the extra Attacks', async ({ app }) => {
  const { page } = app; await start(page);
  const offered = who => page.evaluate(async who => {
    const m = g(who); round(m, 1); const f = ENGINE.G.fights.find(f => f.good.includes(m.id)); ENGINE.openCombat(f); await new Promise(r => setTimeout(r, 300)); return !!document.querySelector('#box input[name="shield_good"]');
  }, who);
  expect(await offered('mirkwood_ranger')).toBe(true);
  await start(page); await page.evaluate(() => { g('mirkwood_ranger').st.knivesOut = 1; });
  expect(await offered('mirkwood_ranger')).toBe(false);
  await start(page); expect(await offered('kili')).toBe(false);
});

test('Knife Mastery: Elves re-roll a natural 1 To Wound in Strikes, not with a bow; Dwarves do not', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => at(g('thorin'), 40, 0));   // away from Kili: Thorin has a re-roll of his own for his Company
  const left = (who, how) => page.evaluate(async ({ who, how }) => { window.WT_TEST_DICE = [1, 1, 1]; await ENGINE.woundRoll({ src: g(who), str: 4, tgt: g('orc_w'), [how]: 1, noMight: 1, groups: [], label: 'x' }); return window.WT_TEST_DICE.length; }, { who, how });
  expect([await left('mirkwood_ranger', 'strike'), await left('legolas_mw', 'strike'), await left('mirkwood_ranger', 'shot'), await left('kili', 'strike')]).toEqual([1, 1, 2, 2]);
});

test('Dwarven Resilience: Dwarves re-roll a failed Fate roll, Elves and Bilbo do not', async ({ app }) => {
  const { page } = app; await start(page);
  const fate = who => page.evaluate(async who => { const m = g(who); m.M = 0; m.F = 1; const w = m.w; window.WT_TEST_DICE = [3, 4, 6]; await ENGINE.wound(m, 'rider', g('orc_w'), []); return [w - m.w, m.F, window.WT_TEST_DICE.length]; }, who);
  expect(await fate('thorin')).toEqual([0, 0, 1]);
  expect(await fate('legolas_mw')).toEqual([1, 0, 2]);
  expect(await fate('bilbo_tc')).toEqual([1, 0, 2]);
});

test('Clear the Nests: Hatred (Spider) for the whole army', async ({ app }) => {
  const { page } = app;
  await start(page, { evil: { key: 'BG', gen: 'Mordor Troll Chieftain', warbands: [{ hero: 'troll_chief', opts: [], f: [] }] } });
  const r = await page.evaluate(() => { const e = g('troll_chief'), us = ['legolas_mw', 'mirkwood_ranger', 'thorin', 'bilbo_tc'].map(u => g(u)), no = us.map(m => ENGINE.hatredOf(m, e)); e.uid = 'shelob'; return [no, us.map(m => ENGINE.hatredOf(m, e))]; });
  expect(r).toEqual([[0, 0, 0, 0], [1, 1, 1, 1]]);
});

test('Elves and Dwarves gain nothing from each other’s Heroic Actions and Stand Fast!; Bilbo gains from both', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const h = (a, b) => [ENGINE.heroicFor(g(a), g(b)), ENGINE.heroicFor(g(a), g(b), true), !ENGINE.snubs(g(a), g(b))].map(Number).join(''); return [h('legolas_mw', 'kili'), h('thorin', 'tauriel'), h('thorin', 'mirkwood_ranger'), h('legolas_mw', 'mirkwood_ranger'), h('thorin', 'kili'), h('legolas_mw', 'bilbo_tc'), h('thorin', 'bilbo_tc')]; });
  expect(r).toEqual(['000', '000', '000', '111', '111', '111', '111']);
});

test('Tauriel’s Vengeful Fury does not apply', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const t = at(g('tauriel'), 0, 0), s = () => { const x = ENGINE.S(t); return [x.s, x.d].join(); }; at(g('orc_w'), 0, -5); const a = s(); ENGINE.kill(g('kili')); return [a, s(), ENGINE.forcedCharges(t).length]; });
  expect(r).toEqual(['4,5', '4,5', 0]);
});

test('the wargear on the table: Orcrist, Sting and the Ring, the cloak and the bow', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const b = g('bilbo_tc').gear, t = g('tauriel').gear; return [!!g('thorin').gear.orcrist, !!b.sting, !!b.ring, !!g('legolas_mw').gear.cloak, t.missile, !!t.cloak, g('mirkwood_ranger').gear.missile, g('legolas_mw').general]; });
  expect(r).toEqual([true, true, true, true, 'elfbow', true, 'elfbow', 1]);
});

test('the builder: Thorin and Bilbo come with their compulsory wargear', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(() => ['thorin', 'bilbo_tc'].map(u => UNITS[u].mustMount.RMW.join()));
  expect(r).toEqual(['orcrist', 'stingring']);
});

for (const [name, evil] of [['White Hand', 'WH'], ['Moria', 'MO']]) test(`the NPC plays the sample army with Dwarves beside it against ${name} to the end`, async ({ app }) => {
  test.setTimeout(300000);
  const { page, errors } = app; await seedNpc(page, seedOf(test.info().title));
  const over = await page.evaluate(({ evil, GEN }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in ' + ENGINE.G.phase)), 240000), P = WTB.preset(evil), c = WTB.check('evil', { evil: P }, { evil }, 1000);
    window.startGame({ limit: 700, scenario: 'domination', sides: { good: { key: 'RMW', gen: GEN, warbands: WTB.preset('RMW').concat([{ hero: 'thorin', opts: ['orcrist'], f: [] }, { hero: 'bilbo_tc', opts: ['stingring'], f: [] }]) }, evil: { key: evil, gen: c.gen, warbands: P } }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 },
      { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
  }), { evil, GEN });
  expect(['good', 'evil', null]).toContain(over.win);
  expect(errors).toEqual([]);
});
