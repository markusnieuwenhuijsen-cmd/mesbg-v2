// The Easterlings as Tabletop Admiral lists them: the unit list, Amdûr as General, who may lead the Dragon Cult, the three army rules,
// and the rules of the Dragon Cult Acolyte and the War Drake of Rhûn. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Amdûr, Lord of Blades';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)])] };
const EVIL = { key: 'EAS', gen: GEN, warbands: [wb('amdur', [one('black_dragon', 'halberd', 2), one('dragon_acolyte', '', 2), one('war_drake')]), wb('khamul', [one('east_warrior', 'halsh', 3)])] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'EAS', ['dragon_acolyte', 'war_drake'])).toEqual({
    heroes: { amdur: '135|valour|ahorse25', khamul: '130|valour|horse20', kata_captain: '90|fortitude|', east_captain: '60|fortitude|', east_priest: '60|fortitude|ahorse25', dragon_knight: '70|minor|ahorse25' },
    warriors: { east_warrior: '8|banner25,halsh2,bow1,sh1', east_kataphrakt: '15|banner25,drum25', black_dragon: '10|banner25,halberd1', dragon_acolyte: '11|', war_drake: '20|' },
    rules: ['No quarter was asked...', 'Press the advantage', 'Raze the White City', 'Composition'],
    fresh: { dragon_acolyte: '11|25|6,4,4,3,4,2,1,6,6||Man,Easterling,Black Dragon,Infantry|Unyielding Combat Stance,Supreme Agility,Warrior of the Dragon Cult|', war_drake: '20|40|6,4,6,4,5,2,2,6,9||Drake,Easterling,Infantry,Beast|Dominant (2),Terror,Venom,Slow-acting Venom|' },
    open: ['The Easterlings,evil,more'], untold: []
  });
});

test('composition: Amdûr is the General, the Dragon Cult only follows Black Dragon Heroes, and a Dragon Knight leads nobody else', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'EAS' }, 900).err, A = w('amdur'), p = WTB.check('evil', { evil: WTB.preset('EAS') }, { evil: 'EAS' }, 500);
    return { none: c(w('khamul')), gen: WTB.check('evil', { evil: [w('khamul'), A] }, { evil: 'EAS' }, 900).gen, amdur: c(w('amdur', ['black_dragon', 5], ['dragon_acolyte', 2], ['war_drake'], ['east_warrior', 1, 'sh'])), knight: c(A, w('dragon_knight', ['black_dragon', 4], ['dragon_acolyte', 2])), knightDrake: c(A, w('dragon_knight', ['war_drake'])),
      captain: c(A, w('east_captain', ['black_dragon'])), khamul: c(A, w('khamul', ['dragon_acolyte'], ['war_drake', 3])), throwing: c(w('amdur', ['dragon_acolyte', 4], ['war_drake', 2])), preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ none: [`The Easterlings must include ${GEN}, who is always the General.`], gen: GEN, amdur: [], knight: [], knightDrake: ['Easterling Dragon Knight may only lead Black Dragon Warriors and Dragon Cult Acolytes (Leader of the Dragon Cult).'],
    captain: ['Black Dragon Warrior may only join the warband of a Black Dragon Hero.'], khamul: ['Dragon Cult Acolyte may only join the warband of a Black Dragon Hero.'], throwing: ['Too many throwing weapons: 4, at most 2.'], preset: [[], GEN, expect.any(Number)] });
  expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('Press the advantage, No quarter was asked and Raze the White City', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, a = g('amdur'), k = g('khamul'), e = g('east_warrior'), o = {}, f = m => !!x.flag(m, 'fearless');
    o.before = [f(a), f(k), f(e)]; G.sides.good.broken = 1; o.enemyBroken = [f(a), f(k), f(e)]; G.sides.good.broken = 0;
    o.calm = x.courageBonus(e, 'terror'); G.sides.evil.broken = 1; o.broken = x.courageBonus(e, 'terror'); G.sides.evil.broken = 0; o.ancient = x.flag(g('war_drake'), 'ancientEnemies'); return o;
  });
  expect(r).toEqual({ before: [false, false, false], enemyBroken: [true, true, false], calm: 0, broken: 1, ancient: 'Gondor' });
  // a natural 1 is rolled again against Gondor, by the fighter and by the pike behind him, and not against Rohan
  const rolls = uid => page.evaluate(async uid => { const G = ENGINE.G, s = g('east_warrior'), t = g(uid); G.phase = 'fight'; window.WT_TEST_DICE = [1, 1, 1, 1, 1, 1]; await 0; return !!ENGINE.ancientFoe(s, t); }, uid);
  expect([await rolls('w_mt'), await rolls('w_rohan')]).toEqual([true, false]);
  expect(errors).toEqual([]);
});

test('once per game the dice that would end the battle is re-rolled', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const end = (ai, dice, broken = 1) => page.evaluate(async ([ai, dice, broken]) => { const G = ENGINE.G, x = ENGINE; G.scen = 'hold_ground'; G.obj = [{ x: 0, z: 0 }]; G.ctrl.evil = ai ? 'ai' : 'human'; G.sides.evil.broken = broken; window.WT_TEST_DICE = dice; const r = await x.battleEnds(); const left = WT_TEST_DICE.length; window.WT_TEST_DICE = []; G.ctrl.evil = 'human'; return [r, left]; }, [ai, dice, broken]);
  await page.evaluate(() => { const c = g('cap_mt'); c.x = c.z = 0; ENGINE.G.sides.evil.noQuarter = 0; });
  expect(await end(true, [2, 5])).toEqual([false, 0]);
  expect(await end(true, [2, 5])).toEqual([true, 1]);   // only once
  await page.evaluate(() => { ENGINE.G.sides.evil.noQuarter = 0; });
  const p = end(false, [1, 2]); await expect(page.locator('#box')).toContainText('No quarter was asked'); await page.locator('#box [data-v="y"]').click(); expect(await p).toEqual([true, 0]);
  expect(errors).toEqual([]);
});

test('War Drake: Slow-acting Venom takes 1 Fight and 1 Attack, once; Acolyte: past a barrier, +1 Fight near a Black Dragon Hero', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await fight(page, { win: 'evil', rest: 6, evil: [['war_drake', 0]], good: [['cap_mt', 0, 0]] });
  const r = await page.evaluate(() => { const x = ENGINE, c = g('cap_mt'), s = UNITS.cap_mt.stats, a = g('dragon_acolyte'), h = g('amdur'); const out = [c.w < 9, x.S(c).f - s[1], x.S(c).a - s[5]]; a.x = 60; a.z = 0; const far = x.S(a).f; gap(a, h, 2); return out.concat([far, x.S(a).f, x.dominance(g('war_drake')), a.gear.missile]); });
  expect(r).toEqual([true, -1, -1, 4, 5, 2, 'tweapon']);
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'EAS'], ['every other unit', { key: 'EAS', gen: GEN, warbands: [wb('amdur', [one('dragon_acolyte', '', 2), one('black_dragon', '', 3)], ['ahorse']), wb('kata_captain', [one('east_kataphrakt', '', 4), one('war_drake', '', 1)]), wb('khamul')] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('EAS ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('EAS')), full: [wb('amdur', [one('war_drake', '', 15)]), wb('kata_captain', [one('east_kataphrakt', '', 12)])] };
  expect(await deployBad(app.page, MEN, 'EAS', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
