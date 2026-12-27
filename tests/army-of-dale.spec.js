// Army of Dale as Tabletop Admiral lists it: Brand as General, the unit list and the three army rules.
// The profiles and own rules of the Men of Dale are tested in defenders-of-erebor.spec.js. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const SIDES = {
  good: { key: 'AOD', gen: 'Brand, King of Dale', warbands: [
    wb('brand', [], [one('dale_warrior', 'shsp', 2), one('dale_warrior', 'bow'), one('dale_knight')]), wb('bard2'), wb('windlance')] },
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

test('the list of units, the Heroic tiers and the rule texts', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.AOD, own = ['brand', 'bard2', 'dale_captain', 'dale_warrior', 'dale_knight'];
    return { tiers: own.slice(0, 3).map(k => A.heroes[k]).concat(A.heroes.windlance), warriors: own.slice(3).filter(k => A.warriors.includes(k)), girion: 'girion' in A.heroes, rules: A.regels.map(r => r[0]), open: LISTS.filter(l => OPEN_LISTS[l.id] === 'AOD').map(l => l.name + ' ' + l.side),
      told: Object.keys(A.heroes).concat(A.warriors).flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
  });
  expect(r).toEqual({ tiers: ['legend', 'valour', 'fortitude', 'minor'], warriors: ['dale_warrior', 'dale_knight'], girion: false, rules: ['Skilled Bowmen', 'Protect the King', 'Stoic Defence', 'Composition'], open: ['Army of Dale good'], told: [] });
});

test('composition: Brand must come and is always the General; a third of the Warriors may have a bow', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), c = (...good) => WTB.check('good', { good }, { good: 'AOD' }, 900);
    const p = WTB.check('good', { good: WTB.preset('AOD') }, { good: 'AOD' }, 500);
    return { gen: c(w('bard2'), w('dale_captain'), w('brand')).gen, none: c(w('bard2'), w('dale_captain')).err, twice: c(w('brand'), w('brand')).err.length,
      bows: [2, 3].map(n => c(w('brand', [one('dale_warrior', 'bow', n), one('dale_knight', '', 6 - n)])).err.length), preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({ gen: 'Brand, King of Dale', none: ['The Army of Dale must include Brand, King of Dale, who is always the General.'], twice: 1, bows: [0, 1], preset: [], pts: r.pts });
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('Skilled Bowmen: Dale models shoot on a 3+, only in this army', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const all = () => ['brand', 'bard2', 'dale_warrior', 'dale_knight', 'windlance', 'dale_siege_crew'].map(u => ENGINE.S(g(u)).sh), a = all();
    const need = ENGINE.shootNeed(g('dale_warrior', 2), g('orc_w')).need; ENGINE.G.sides.good.key = 'DE';
    return { a, need, elsewhere: all(), orc: ENGINE.S(g('orc_w')).sh === UNITS.orc_w.stats[2] };
  });
  expect(r).toEqual({ a: [3, 3, 3, 3, 3, 3], need: 3, elsewhere: [4, 4, 4, 4, 4, 4], orc: true });
});

test('Protect the King: everyone passes Courage Tests while Brand is alive and on the battlefield', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const c = () => ['bard2', 'dale_warrior', 'orc_w'].map(u => ENGINE.courageAuto(g(u), 'broken')), out = [c()];
    g('brand').alive = 0; ENGINE.G.ver++; out.push(c()); g('brand').alive = 1; ENGINE.G.sides.good.key = 'DE'; ENGINE.G.ver++; out.push(c()); return out;
  });
  expect(r).toEqual([['Protect the King', 'Protect the King', ''], ['', '', ''], ['', '', '']]);
});

test('Stoic Defence: asked once an enemy is near, once per game, and then nobody Moves', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => ENGINE.stoicDefence());   // no enemy within 24″: no question, or it would hang here
  await page.evaluate(() => { at('brand', 0, 15); at('dale_warrior', 0, 11.5); at('dale_warrior', 3, 15, 1); at('dale_warrior', 6, 15, 2); g('dale_warrior', 1).prone = 1; at('orc_w', 0, 9); at('orc_w', -9, 9, 1); });
  let p = page.evaluate(() => ENGINE.stoicDefence()); await page.locator('#box [data-v="n"]').click(); await p;
  expect(await page.evaluate(() => [ENGINE.stoicStand(g('brand')), ENGINE.moveBudget(g('brand')), ENGINE.dominance(g('brand'))])).toEqual([false, 6, 1]);
  p = page.evaluate(() => ENGINE.stoicDefence()); await page.locator('#box [data-v="y"]').click(); await p;
  const r = await page.evaluate(async () => {
    const pos = () => ENGINE.G.models.map(m => [m.x, m.z, m.prone ? 1 : 0].join()).join(' '), before = pos();
    await ENGINE.doMove(g('brand'), 0, 17); await ENGINE.doCharge(g('dale_warrior'), g('orc_w')); await ENGINE.standUp(g('dale_warrior', 1)); await ENGINE.doMove(g('dale_warrior', 1), 3, 15.5);
    return { still: pos() === before, acted: ENGINE.G.models.filter(m => m.st.act || m.st.moved).length, dom: [ENGINE.dominance(g('bard2')), ENGINE.dominance(g('orc_w'))], budget: [ENGINE.moveBudget(g('brand')), ENGINE.moveBudget(g('orc_w'))] };
  });
  expect(r).toEqual({ still: true, acted: 0, dom: [2, 1], budget: [0, r.budget[1]] }); expect(r.budget[1]).toBeGreaterThan(0);
  // after the Move Phase they may Move again (a Heroic Combat), next turn it is over, and it is never asked again
  expect(await page.evaluate(async () => { const G = ENGINE.G, out = []; G.phase = 'fight'; out.push(ENGINE.stoicStand(g('brand')), ENGINE.dominance(g('brand'))); G.phase = 'move'; G.turn++; G.ver++; out.push(ENGINE.stoicStand(g('brand')), ENGINE.dominance(g('brand'))); await ENGINE.stoicDefence(); return out; })).toEqual([false, 2, false, 1]);
  expect(errors).toEqual([]);
});

test('the Windlance: its crew touch it on every map, and Stoic Defence keeps its crew from pushing or turning it', async ({ app }) => {
  const { page, errors } = app;
  for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    const r = await page.evaluate(([map, sides]) => {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      const G = ENGINE.G, f = u => G.models.find(m => m.uid === u), e = f('dale_windlance');
      return ['windlance', 'dale_siege_crew'].map(u => ENGINE.edge(f(u), e) <= .1 && ENGINE.inZone('good', f(u).x, f(u).z, 0));
    }, [map, SIDES]);
    expect(r, map).toEqual([true, true]);
  }
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, e = at('dale_windlance', 0, 15), a = at('windlance', 0, 15 + e.r + .52), b = at('dale_siege_crew', e.r + .52, 15); e.st.pushers = [a.id, b.id]; e.st.moved = 0;
    const out = [ENGINE.engineMoveWhy(e)]; G.sides.good.stoic = G.turn; out.push(ENGINE.engineMoveWhy(e)); return out;
  });
  expect(r).toEqual(['', 'its crew cannot Move this Move Phase (Stoic Defence)']);
  expect(errors).toEqual([]);
});

test('Stoic Defence: a bowman who stood still shoots without the penalty for Moving', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => { const G = ENGINE.G; at('dale_warrior', 0, 15, 2); at('orc_w', 0, 4); G.sides.good.stoic = G.turn; G.phase = 'shoot'; G.sh = { sub: 'normal' }; G.ver++; return [ENGINE.canShoot(g('dale_warrior', 2)), ENGINE.shootNeed(g('dale_warrior', 2), g('orc_w')).need]; });
  expect(r).toEqual(['', 3]);
});

test('Stoic Defence: failed To Wound rolls in Strikes are re-rolled once, that turn only', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { g('orc_w').w = g('orc_w').wMax = 99; g('dale_warrior').w = g('dale_warrior').wMax = 99; });
  // Strength 4 against an Orc: Defence 4 needs a 4+. Returns [did it wound, how many dice were used]
  const strike = async (src, tgt, d, strike = 1) => { await dice(page, ...d); const ok = await page.evaluate(([src, tgt, strike]) => ENGINE.woundRoll({ src: g(src), str: 4, tgt: g(tgt), groups: [], label: 'x', strike, noMight: 1 }), [src, tgt, strike]); return [ok, d.length - await diceLeft(page)]; };
  expect(await strike('dale_warrior', 'orc_w', [3, 6])).toEqual([false, 1]);
  await page.evaluate(() => { ENGINE.G.sides.good.stoic = ENGINE.G.turn; });
  expect(await strike('dale_warrior', 'orc_w', [3, 6, 6])).toEqual([true, 2]);
  expect(await strike('dale_warrior', 'orc_w', [3, 2, 6])).toEqual([false, 2]);
  expect(await strike('dale_warrior', 'orc_w', [4, 6])).toEqual([true, 1]);
  expect((await strike('dale_warrior', 'orc_w', [3, 6], 0))[1]).toBe(1);   // a shot is not a Strike
  expect((await strike('orc_w', 'dale_warrior', [1, 6]))[1]).toBe(1);   // not for the enemy
  await page.evaluate(() => { ENGINE.G.turn++; });
  expect(await strike('dale_warrior', 'orc_w', [3, 6])).toEqual([false, 1]);
  expect(errors).toEqual([]);
});

test('the NPC stands firm when half of the enemy can reach its line, and not before', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const foes = ENGINE.G.models.filter(m => m.side === 'evil'), mine = ENGINE.G.models.filter(m => m.side === 'good'), out = [AI.stoicDefence('good')];
    mine.forEach((m, i) => { m.x = -9 + i * 3; m.z = 10; }); foes.forEach((m, i) => { m.x = -9 + i * 3; m.z = 6; }); ENGINE.G.ver++; out.push(AI.stoicDefence('good')); return out;
  });
  expect(r).toEqual([false, true]);
});
