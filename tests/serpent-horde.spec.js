// The Serpent Horde as Tabletop Admiral lists it: the unit list, Suladân as General, who may lead the Serpent Guard and Riders, and the three army rules.
// Dice are fixed in each test.
const { test, expect, emptyTable, listOf, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Suladân, the Serpent Lord';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)])] };
const EVIL = { key: 'SH', gen: GEN, warbands: [wb('suladan', [one('serpent_guard', '', 3), one('serpent_rider', '', 2), one('harad_warrior', 'bow', 2)]), wb('raza', [one('serpent_guard')])] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'SH', ['serpent_guard', 'serpent_rider'])).toEqual({
    heroes: { suladan: '120|legend|ahorse25', harad_king: '70|valour|horse20', betrayer: '130|valour|horse20', raza: '75|fortitude|', harad_taskmaster: '45|fortitude|', harad_chieftain: '50|fortitude|bow5',
      war_mumak: '250|fortitude|gnarled25,mahud25,rocks20,sigils20,tusk20,foul15,rappel10' },
    warriors: { serpent_guard: '8|', serpent_rider: '14|', harad_raider: '11|banner25,bowsp2,bow1,sp1', harad_warrior: '6|banner25,horn25,bow1,sp1' },
    rules: ['The Scorpion’s Sting', 'Suladân’s Bodyguard', 'Lethal Toxins', 'Composition'],
    fresh: { serpent_guard: '8|25|6,4,4,3,4,1,1,7,7||Man,Harad,Infantry,Elite|Poisoned Attacks|', serpent_rider: '14|25|6,4,4,3,4,1,1,7,7||Man,Harad,Cavalry,Elite|Poisoned Attacks|' },
    open: ['The Serpent Horde,evil,more'], untold: []
  });
});

test('composition: Suladân is the General, the Leader rules, the Howdah and half of the Warriors with bows', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'SH' }, 900).err, S = w('suladan'), p = WTB.check('evil', { evil: WTB.preset('SH') }, { evil: 'SH' }, 500);
    return { none: c(w('raza')), gen: WTB.check('evil', { evil: [w('betrayer'), S] }, { evil: 'SH' }, 900).gen, suladan: c(w('suladan', ['serpent_guard', 9], ['serpent_rider', 9])), raza: c(S, w('raza', ['serpent_guard', 4])),
      razaRider: c(S, w('raza', ['serpent_rider'])), chief: c(S, w('harad_chieftain', ['serpent_guard'])), howdah: c(S, w('war_mumak', ['harad_raider', 1, 'sp'])), bows: c(w('suladan', ['harad_warrior', 5, 'bow'], ['harad_warrior', 5, 'sp'])),
      manyBows: c(w('suladan', ['harad_warrior', 6, 'bow'], ['harad_warrior', 4, 'sp'])), preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ none: [`The Serpent Horde must include ${GEN}, who is always the General.`], gen: GEN, suladan: [], raza: [], razaRider: ['Serpent Riders may only join the warband of Suladân.'], chief: ['Serpent Guard may only join the warband of Suladân or Raza.'],
    howdah: [expect.stringContaining('holds only Haradrim Warriors.')], bows: [], manyBows: ['Too many bows: 6, at most 5 (half of the warriors).'], preset: [[], GEN, expect.any(Number)] });
  expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('Scorpion’s Sting, and Suladân’s Bodyguard while he lives and has Will left', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const x = ENGINE, s = g('suladan'), all = () => ['serpent_guard', 'serpent_rider', 'harad_warrior'].map(u => x.courageAuto(g(u), 'terror')), o = {};
    o.poison = x.flag(g('harad_warrior'), 'poisoned'); o.kit = [g('serpent_guard').gear.spear, g('serpent_rider').gear.lance, x.isCav(g('serpent_rider'))];
    o.will = all(); s.W = 0; o.noWill = all(); s.W = 1; s.alive = 0; x.G.ver++; o.dead = all(); s.alive = 1; return o;
  });
  expect(r).toEqual({ poison: 'all', kit: [1, 1, true], will: ['Sworn Protector', 'Sworn Protector', ''], noWill: ['', '', ''], dead: ['', '', ''] });
  expect(errors).toEqual([]);
});

test('Lethal Toxins: asked once in a fight, lasts the turn, and failed To Wound rolls are rolled again', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await page.evaluate(() => ENGINE.lethalToxins());   // nobody fights: no question, or it would hang here
  const set = () => page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; at('suladan', 0, 20); at('serpent_guard', 0, 0); at('w_mt', 1, 0); G.fights = [{ good: [g('w_mt').id], evil: [g('serpent_guard').id], sup: { good: [], evil: [] } }]; });
  const bane = () => page.evaluate(() => ['serpent_guard', 'harad_warrior', 'suladan', 'w_mt'].map(u => !!ENGINE.flag(g(u), 'baneKings')));
  await set();
  await page.evaluate(async () => { g('suladan').fx.transfix = 1; await ENGINE.lethalToxins(); g('suladan').fx.transfix = 0; });   // an Active ability: not while he is Transfixed
  let p = page.evaluate(() => ENGINE.lethalToxins()); await page.locator('#box [data-v="n"]').click(); await p; expect(await bane()).toEqual([false, false, false, false]);
  p = page.evaluate(() => ENGINE.lethalToxins()); await page.locator('#box [data-v="y"]').click(); await p; expect(await bane()).toEqual([true, true, true, false]);
  const strike = dice => page.evaluate(async dice => { window.WT_TEST_DICE = dice; const t = g('cap_mt'), w = t.w = 9; t.F = 0; await ENGINE.woundRoll({ src: g('serpent_guard'), tgt: t, str: 3, strike: 1, failReroll: !!ENGINE.flag(g('serpent_guard'), 'baneKings'), groups: [], label: 'x' }); const r = [w - t.w, WT_TEST_DICE.length]; window.WT_TEST_DICE = []; return r; }, dice);
  expect(await strike([2, 6])).toEqual([1, 0]);
  await page.evaluate(async () => { ENGINE.G.turn++; ENGINE.G.ver++; await ENGINE.lethalToxins(); });   // never asked again
  expect(await bane()).toEqual([false, false, false, false]);
  expect(await strike([2, 6])).toEqual([0, 1]);
  expect(await page.evaluate(() => [3, 4].map(n => AI.lethalToxins(g('suladan'), Array(n))))).toEqual([false, true]);
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'SH'], ['a Mûmak and the other Heroes', { key: 'SH', gen: GEN, warbands: [wb('suladan', [one('serpent_rider', '', 3)]), wb('war_mumak', [one('harad_warrior', 'bow', 4)]), wb('betrayer', [one('harad_raider', 'sp', 3)]), wb('harad_king', [one('harad_warrior', 'sp', 4)], ['horse'])] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('SH ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('SH')), full: [wb('suladan', [one('serpent_rider', '', 18)], ['ahorse']), wb('war_mumak', [one('harad_warrior', 'sp', 12)])] };
  expect(await deployBad(app.page, MEN, 'SH', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
