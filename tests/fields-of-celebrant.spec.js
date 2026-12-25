// Fields of Celebrant as Tabletop Admiral lists it: units, options, warbands and army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const SIDES = {
  good: { key: 'FC', gen: 'Eorl the Young', warbands: [wb('eorl', [], [{ uid: 'son_eorl', opt: '', n: 1 }, { uid: 'rider_rohan', opt: '', n: 1 }]), wb('king_men', ['horse', 'heavy', 'lance', 'sh'], [{ uid: 'w_mt', opt: 'sh', n: 1 }, { uid: 'citadel_guard', opt: 'spear', n: 1 }])] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [{ uid: 'orc_w', opt: '', n: 3 }])] }
};
/* everyone far apart; at() puts one model on its spot */
const start = async (page, opts = {}) => {
  await startSmall(page, { sides: SIDES, ...opts });
  await page.evaluate(() => {
    ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n]; window.at = (u, x, z) => { const m = g(u); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};

test('units, points, Heroic tiers, options and stats', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.FC, units = {};
    for (const k of Object.keys(A.heroes).concat(A.warriors)) units[k] = [UNITS[k].pts, A.heroes[k] || '', UNITS[k].opts.filter(x => (!x.onlyIn || x.onlyIn.includes('FC')) && !x.withHero).map(x => x.id + x.pts).sort().join()].join('|');
    const st = k => UNITS[k].stats.join() + '/' + (UNITS[k].mwf || []).join();
    return { units, eorl: st('eorl'), king: st('king_men'), son: st('son_eorl'), felarof: [MOUNTS.felarof.mv, MOUNTS.felarof.f, MOUNTS.felarof.s, MOUNTS.felarof.d].join() };
  });
  expect(r).toEqual({
    units: { eorl: '120|legend|', king_men: '75|valour|heavy5,horse20,lance5,sh5', cap_rohan: '45|fortitude|heavy5,horse20,sh5', cap_mt: '60|fortitude|', son_eorl: '20||', rider_rohan: '14||banner25,ts2',
      w_mt: '8||banner25,bow1,hornsh26,sh1,shsp2', citadel_guard: '8||longbow1,spear1' },
    eorl: '6,6,4,4,7,3,3,5,5/3,2,2', king: '6,6,4,4,5,2,2,4,5/3,2,2', son: '6,4,4,4,6,2,1,6,6/', felarof: '12,3,3,5'
  });
});

test('composition: Eorl, exactly one King of Men, and each people under its own Heroes', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = good => WTB.check('good', { good }, { good: 'FC' }, 900), w = (hero, opts = [], f = []) => ({ hero, opts, f }), one = (uid, opt = '') => [{ uid, opt, n: 1 }], E = w('eorl'), K = w('king_men');
    const n = good => c(good).err.length;
    return { ok: n([E, K]), gen: c([K, E]).gen, noEorl: n([K]), noKing: n([E]), two: n([E, K, w('king_men')]), footCaptain: n([E, K, w('cap_rohan')]), captain: n([E, K, w('cap_rohan', ['horse'])]),
      sons: [n([w('eorl', [], one('son_eorl')), K]), n([E, K, w('cap_rohan', ['horse'], one('son_eorl'))])], guard: [n([E, w('king_men', [], one('citadel_guard', 'spear'))]), n([E, K, w('cap_mt', [], one('citadel_guard', 'spear'))])],
      rider: [n([w('eorl', [], [{ uid: 'rider_rohan', opt: '', n: 1 }]), K]), n([E, w('king_men', [], one('rider_rohan'))])], bows: c([w('eorl', [], [{ uid: 'rider_rohan', opt: '', n: 3 }]), K]).err.some(e => /bows/.test(e)) };
  });
  expect(r).toEqual({ ok: 0, gen: 'Eorl the Young', noEorl: 1, noKing: 1, two: 1, footCaptain: 1, captain: 0, sons: [0, 1], guard: [0, 1], rider: [0, 1], bows: true });
});

test('profiles in play: shields, heavy armour, Felarof, and Riders of Eorl', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const S = u => ENGINE.S(g(u)); at('eorl', 0, 15); at('son_eorl', 0, 30); const far = S('son_eorl').f; at('son_eorl', 0, 20); const near = S('son_eorl').f; g('eorl').alive = 0; ENGINE.G.ver++; const dead = S('son_eorl').f;
    return { eorl: [S('eorl').mv, S('eorl').d, g('eorl').gear.missile, g('eorl').mount.key], king: [S('king_men').d, g('king_men').gear.lance, g('king_men').mount.key], far, near, dead };
  });
  expect(r).toEqual({ eorl: [12, 7, 'tspear', 'felarof'], king: [7, 1, 'horse'], far: 4, near: 5, dead: 4 });
});

test('Legendary Hero: the first Might Point each turn is free on a 4+', async ({ app }) => {
  const { page } = app;
  await start(page);
  const spend = n => page.evaluate(n => { ENGINE.spendMight(g('eorl'), n); return g('eorl').M; }, n);
  await dice(page, 4); expect(await spend(1)).toBe(3);
  expect(await spend(1)).toBe(2);   // the second one this turn: no roll
  await page.evaluate(() => { ENGINE.G.turn++; g('eorl').M = 3; });
  await dice(page, 3); expect(await spend(2)).toBe(1); expect(await diceLeft(page)).toBe(0);
});

test('Birth of an Alliance: +1 to Courage and Intelligence near a Rohan Hero and a Gondor Hero', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    at('w_mt', 0, 15); at('eorl', 4, 15); const one = ENGINE.courageBonus(g('w_mt'), 'x'); at('king_men', -4, 15); const both = ENGINE.courageBonus(g('w_mt'), 'x'); return { one, both };
  });
  expect(r).toEqual({ one: 0, both: 1 });
  const int = () => page.evaluate(() => ENGINE.intTest(g('w_mt'), []));   // a Warrior of Minas Tirith needs 7+
  await dice(page, 3, 3); expect(await int()).toBe(true);
  await page.evaluate(() => at('king_men', -20, 40)); await dice(page, 3, 3); expect(await int()).toBe(false);
});

test('The Citadel Guard guards the King of Men, not Eorl', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => { const c = () => ENGINE.courageAuto(g('citadel_guard'), 'x'), a = c(); g('eorl').alive = 0; const b = c(); g('eorl').alive = 1; g('king_men').alive = 0; return [a, b, c()]; });
  expect(r).toEqual(['Bodyguard', 'Bodyguard', '']);
});

/* one Strike of a model against an orc: Strength 4 against Defence 5 needs a 5+; counts the dice that were used */
const strike = async (page, uid, ...d) => { await dice(page, ...d); const ok = await page.evaluate(uid => ENGINE.woundRoll({ src: g(uid), str: 4, tgt: g('orc_w'), groups: [], label: 'x', strike: 1, noMight: 1 }).then(x => !!x), uid); return [ok, d.length - await diceLeft(page)]; };

test('The Charge of Eorl: once per game, Cavalry must Charge and re-rolls failed To Wound rolls if it Charged', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { at('son_eorl', 0, 15); at('orc_w', 0, 8); g('orc_w').w = g('orc_w').wMax = 9; });
  const forced = () => page.evaluate(() => { const m = g('son_eorl'); m.st = {}; return ENGINE.forcedCharges(m).length; });
  expect(await forced()).toBe(0);
  const p = page.evaluate(() => ENGINE.chargeOfEorl('good'));
  await page.locator('#modal [data-v="y"]').click(); await p;
  expect(await forced()).toBe(1);
  await page.evaluate(() => { g('son_eorl').st.charged = 1; g('w_mt').st.charged = 1; });
  expect((await strike(page, 'son_eorl', 2, 6))[1]).toBe(2);
  expect((await strike(page, 'w_mt', 2, 6))[1]).toBe(1);   // not Cavalry
  await page.evaluate(() => { g('son_eorl').st.charged = 0; }); expect((await strike(page, 'son_eorl', 2, 6))[1]).toBe(1);
  await page.evaluate(() => { ENGINE.G.turn++; g('son_eorl').st.charged = 1; }); expect((await strike(page, 'son_eorl', 2, 6))[1]).toBe(1);   // the next turn it is over
  await page.evaluate(() => ENGINE.chargeOfEorl('good'));   // no second question: it would hang here
  expect(await page.evaluate(() => ENGINE.G.sides.good.eorl)).toBe(1); expect(errors).toEqual([]);
});

test('no Charge of Eorl once Eorl is on foot', async ({ app }) => {
  const { page } = app;
  await start(page);
  await page.evaluate(() => { g('eorl').mount.alive = 0; return ENGINE.chargeOfEorl('good'); });
  expect(await page.evaluate(() => ENGINE.G.sides.good.eorl || 0)).toBe(0);
});

test('Gondor’s Last Defence: Gondor models by an Objective Marker re-roll 1s To Wound, Rohan does not', async ({ app }) => {
  const { page } = app;
  await start(page, { scenario: 'domination' });
  await page.evaluate(() => { ENGINE.G.obj = [{ id: 0, kind: 'obj', x: 0, z: 15, r: .5 }]; at('w_mt', 3, 15); at('son_eorl', -3, 15); g('orc_w').w = g('orc_w').wMax = 9; });
  expect((await strike(page, 'w_mt', 1, 6))[1]).toBe(2); expect((await strike(page, 'w_mt', 2, 6))[1]).toBe(1);
  expect((await strike(page, 'son_eorl', 1, 6))[1]).toBe(1);
  await page.evaluate(() => at('w_mt', 10, 15)); expect((await strike(page, 'w_mt', 1, 6))[1]).toBe(1);
});
