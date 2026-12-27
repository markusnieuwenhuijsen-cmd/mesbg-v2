// Muster of Isengard as Tabletop Admiral lists it: Saruman as General, the armoured Uruk-hai (Captain, Warrior, Berserker) and the three army rules.
// The dice are fixed in each test.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const LIST = [
  { hero: 'saruman', opts: [], f: [{ uid: 'uruk_warrior', opt: 'sh', n: 3 }, { uid: 'uruk_warrior', opt: 'pike', n: 2 }] },
  { hero: 'uruk_captain', opts: [], f: [{ uid: 'uruk_berserker', opt: '', n: 1 }, { uid: 'uruk_warrior', opt: 'xbow', n: 1 }] },
  { hero: 'scout_cap', opts: [], f: [] }, { hero: 'uruk_shaman', opts: [], f: [] }, { hero: 'uruk_drummer', opts: [], f: [] }];
const start = async (page, key = 'MI', list = LIST) => {
  await startSmall(page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4, opt: 'shsp' }] }, { hero: 'legolas', opts: [], f: [] }] }, evil: { key, gen: 'Saruman', warbands: list } } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    ENGINE.G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m.x = x; m.z = z; ENGINE.G.ver++; return m; };
    window.pair = () => { ENGINE.G.phase = 'fight'; ENGINE.G.priority = ENGINE.G.active = 'evil'; ENGINE.pairCombats(); };
  });
};

test('the profiles, points and options, and the list', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const u = k => { const x = UNITS[k]; return [x.pts, x.base, x.stats.join(), (x.mwf || []).join(), x.opts.map(o => o.id + o.pts).join()]; };
    return { cap: u('uruk_captain'), war: u('uruk_warrior'), ber: u('uruk_berserker'), key: OPEN_LISTS.muster_of_isengard, listed: LISTS.some(l => l.id === 'muster_of_isengard' && l.side === 'evil'), tiers: ARMY.MI.heroes, warriors: ARMY.MI.warriors };
  });
  expect(r).toEqual({
    cap: [65, 25, '6,5,4,5,7,2,2,6,6', '2,1,1', ''], war: [9, 25, '6,4,4,4,5,1,1,7,7', '', 'banner25,xbow2,pike1,sh1'], ber: [15, 25, '6,5,4,4,5,2,1,3,8', '', ''], key: 'MI', listed: true,
    tiers: { saruman: 'legend', uruk_captain: 'fortitude', scout_cap: 'fortitude', vrasku: 'fortitude', uruk_shaman: 'minor', uruk_drummer: 'independent', grima: 'independent' },
    warriors: ['uruk_warrior', 'uruk_berserker', 'uruk_scout', 'feral', 'troll']
  });
});

test('composition: Saruman is the General, a Warrior chooses his wargear, the sample army is legal', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const chk = (evil, l = 500) => WTB.check('evil', { evil }, { evil: 'MI' }, l), H = (hero, f = []) => ({ hero, opts: [], f }), s = chk(WTB.preset('MI'));
    return { s: [s.pts, s.err, s.gen, s.bows, s.bp], none: chk([H('uruk_captain')]).err, bare: chk([H('saruman', [{ uid: 'uruk_warrior', opt: '', n: 1 }])]).err };
  });
  expect(r).toEqual({ s: [497, [], 'Saruman', 3, 15], none: ['Muster of Isengard must include Saruman, who is always the General.'], bare: ['Uruk-hai Warrior must choose an equipment option.'] });
});

test('wargear on the table: Defence, pikes, the crossbow, and Shieldwall for Captain and Warriors', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, w = i => g('uruk_warrior', i), out = { d: [0, 3, 5].map(i => E.S(w(i)).d).concat(E.S(g('uruk_captain')).d), pike: [w(3).gear.pike, w(3).gear.spear], bow: w(5).gear.missile };
    at(w(0), 0, 0); at(g('uruk_captain'), 1, 0); at(w(1), -1, 0); at(w(3), 0, -1); at(g('w_mt'), 0, 1); pair();
    out.wall = [w(0), g('uruk_captain'), w(1), w(3)].map(m => m.fx.shieldwall || 0); return out;
  });
  expect(r).toEqual({ d: [6, 5, 5, 7], pike: [1, 1], bow: 'crossbow', wall: [1, 0, 0, 0] });
});

test('“There will be no dawn for Men”: Uruk-hai have Hatred (Man), Saruman has not, and no other list gets it', async ({ app }) => {
  const { page } = app; await start(page);
  const hate = () => page.evaluate(() => ['uruk_warrior', 'uruk_captain', 'uruk_berserker', 'uruk_shaman', 'saruman'].map(u => g(u) ? [ENGINE.hatredOf(g(u), g('w_mt')), ENGINE.hatredOf(g(u), g('legolas'))].join('') : '-'));
  expect(await hate()).toEqual(['10', '10', '10', '10', '00']);
  await page.evaluate(() => { ENGINE.G.sides.evil.key = 'WH'; });
  expect(await hate()).toEqual(['00', '00', '00', '00', '00']);
});

test('the Break Point is 66%', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const G = ENGINE.G, ms = G.models.filter(m => m.side === 'evil'), out = []; ms.forEach((m, i) => { m.alive = false; out.push(ENGINE.brokenNow('evil')); }); return [ms.length, out.indexOf(true) + 1]; });
  expect(r).toEqual([12, 8]);
});

test('Isengard Unleashed: a free Heroic March for every Uruk-hai Hero in the first turn only; Captains have Heroic Strike', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const E = ENGINE, G = E.G, us = ['uruk_captain', 'scout_cap', 'uruk_shaman', 'uruk_drummer', 'saruman'].map(u => g(u)), look = () => us.map(m => E.canDeclare(m, 'Heroic March', 'move') ? 'c' + E.heroicCost(m, 'Heroic March') : '-').join(' ');
    G.turn = 1; const one = look(); g('uruk_captain').M = 0; const dry = look(); g('uruk_captain').M = 2; G.turn = 2; const two = look();
    at(g('uruk_captain'), 0, 0); at(g('w_mt'), 0, 1); at(g('scout_cap'), 10, 0); at(g('w_mt', 1), 10, 1); pair();
    return { one, dry, two, strike: [E.canDeclare(g('uruk_captain'), 'Heroic Strike', 'fight'), E.canDeclare(g('scout_cap'), 'Heroic Strike', 'fight')], cost: E.heroicCost(g('uruk_captain'), 'Heroic Strike') };
  });
  expect(r).toEqual({ one: 'c0 c0 c0 c0 -', dry: 'c0 c0 c0 c0 -', two: 'c1 c1 - - -', strike: [true, false], cost: 1 });
});

test('declaring the free March spends no Might', async ({ app }) => {
  const { page } = app; await start(page);
  await page.evaluate(() => { ENGINE.G.turn = 1; ENGINE.G.phase = 'move'; window.done = ENGINE.declareHeroics('move'); });
  const id = await page.evaluate(() => g('uruk_captain').id);
  await page.locator(`#box label:has(input[name="h${id}"][value="Heroic March"])`).click();
  await page.locator('#box [data-v="ok"]').click();
  expect(await page.evaluate(async () => { const d = await window.done, c = g('uruk_captain'); return [d[c.id], c.M]; })).toEqual(['Heroic March', 2]);
});

/* a Berserker against three Warriors, with a fourth in support of the first; two: he uses the blade two-handed */
const swing = async (page, two, foes = 3) => page.evaluate(async ({ two, foes }) => {
  const E = ENGINE, G = E.G, b = at(g('uruk_berserker'), 0, 0), keep = AI.combatOptions; b.alive = true;
  [[0, 1.01], [.9, -.47], [-.9, -.47]].slice(0, foes).forEach(([x, z], i) => at(g('w_mt', i), x, z)); at(g('w_mt', 3), 0, 2.02); pair();
  const f = G.fights.find(f => f.evil.includes(b.id)); AI.combatOptions = s => s === 'evil' && two ? { ['two' + b.id]: true } : {};
  window.__wounds = []; const roll = G.ctrl; G.ctrl = Object.assign({}, roll, { good: 'ai', evil: 'ai' });
  // the Duel: Good first, then Evil; a natural 6 wins it also two-handed. After that every To Wound roll is a 1
  window.WT_TEST_DICE = []; const D = Math.random; Math.random = () => 0;
  const rolls = f.good.length + f.sup.good.length; window.WT_TEST_DICE = Array(rolls).fill(1).concat([6, 6], Array(30).fill(1));
  await E.openCombat(f); Math.random = D; G.ctrl = roll; AI.combatOptions = keep; window.WT_TEST_DICE = [];
  return { lost: f.lost, sup: f.sup.good.length, hit: window.__wounds.filter(w => w.src === b.id).map(w => w.tgt) .length, who: new Set(window.__wounds.filter(w => w.src === b.id).map(w => w.tgt)).size };
}, { two, foes });

test('Berserker Blade: two-handed, one Strike at each enemy he fights, not at a supporter; one-handed his two Strikes', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const a = await swing(page, true); expect(a.lost).toBe('good'); expect(a.sup).toBe(1); expect(a.who).toBe(3); expect(a.hit).toBe(3);
  await start(page);
  const b = await swing(page, false); expect(b.lost).toBe('good'); expect(b.hit).toBe(2);
  expect(errors).toEqual([]);
});

test('the NPC takes the blade in two hands when three weak enemies stand around the Berserker and he should win', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const b = g('uruk_berserker'), W = [0, 1, 2].map(i => g('w_mt', i)), f = { good: W.map(m => m.id), evil: [b.id], sup: { good: [], evil: [] } }, S = [g('uruk_captain'), g('uruk_warrior'), g('uruk_warrior', 1)];
    return [!!AI.combatOptions('evil', [b, ...S], W, f)['two' + b.id], !!AI.combatOptions('evil', [b], W, f)['two' + b.id]]; });
  expect(r).toEqual([true, false]);
});

test('Saruman keeps his own rules, but the Voice of Saruman belongs to the White Hand', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => [!!UNITS.saruman.flags.curunir, ARMY.MI.regels.some(([n]) => /Voice|White Wizard/.test(n)), ENGINE.courageBonus(at(g('uruk_warrior'), g('saruman').x + 2, g('saruman').z), 'broken')]);
  expect(r).toEqual([true, false, 0]);
});

for (const [name, good, map] of [['Men of the West', 'MOTW', 'domination'], ['Lothlórien', 'LL', 'destroy_supplies']]) test(`the NPC plays the sample army against ${name} to the end`, async ({ app }) => {
  test.setTimeout(300000);
  const { page, errors } = app; await seedNpc(page, seedOf(test.info().title));
  const over = await page.evaluate(({ good, map }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in ' + ENGINE.G.phase)), 240000), P = WTB.preset(good), c = WTB.check('good', { good: P }, { good }, 1000);
    window.startGame({ limit: 700, scenario: map, sides: { good: { key: good, gen: c.gen, warbands: P }, evil: { key: 'MI', gen: 'Saruman', warbands: WTB.preset('MI').concat([{ hero: 'grima', opts: [], f: [] }, { hero: 'uruk_drummer', opts: [], f: [] }, { hero: 'uruk_shaman', opts: [], f: [{ uid: 'feral', opt: '', n: 2 }] }]) } }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 },
      { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
  }), { good, map });
  expect(['good', 'evil', null]).toContain(over.win);
  expect(errors).toEqual([]);
});
