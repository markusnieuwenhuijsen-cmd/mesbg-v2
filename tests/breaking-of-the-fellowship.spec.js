// Breaking of the Fellowship as Tabletop Admiral lists it: units, composition and the four army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const FOLLOWERS = ['frodo', 'sam', 'merry_fp', 'pippin_fp', 'legolas', 'gimli', 'boromir'];
const SIDES = {
  good: { key: 'BF', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: FOLLOWERS.map(uid => ({ uid, opt: uid === 'frodo' ? 'stingmithril' : '', n: 1 })) },
    { hero: 'haldir', opts: ['bow'], f: [{ uid: 'lor_w', opt: 'wsp', n: 3 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'scout_cap', opts: [], f: [{ uid: 'uruk_scout', opt: 'sh', n: 2 }] }, { hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
const start = page => startSmall(page, { sides: SIDES });

test('units, Heroic tiers, options and points', async ({ app }) => {
  const r = await app.page.evaluate(() => Object.fromEntries(Object.keys(ARMY.BF.heroes).concat(ARMY.BF.warriors).map(k =>
    [k, [UNITS[k].pts, ARMY.BF.heroes[k] || ARMY.BF.tiers[k] || '', UNITS[k].opts.filter(x => !x.onlyIn || x.onlyIn.includes('BF')).map(x => x.id + x.pts).sort().join()].join('|')])));
  expect(r).toEqual({
    aragorn_strider: '160|legend|bow5', haldir: '70|valour|bow5', frodo: '55|fortitude|mithril15,sting5,stingmithril20', sam: '40|fortitude|', merry_fp: '10|independent|', pippin_fp: '10|independent|',
    legolas: '100|valour|', gimli: '100|valour|', boromir: '95|valour|sh5', lor_w: '8||banner25,bow2,throw2,wsp1'
  });
});

test('composition: Aragorn is compulsory, the Fellowship joins him, Lothlórien Warriors only join Haldir', async ({ app }) => {
  const r = await app.page.evaluate(followers => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, opt, n]) => ({ uid, opt, n })) }), chk = (...good) => WTB.check('good', { good }, { good: 'BF' }, 900);
    const all = followers.map(u => [u, '', 1]), full = chk(w('aragorn_strider', all), w('haldir', [['lor_w', 'bow', 1], ['lor_w', 'wsp', 2]]));
    return { full: [full.err, full.gen, full.warriors, full.bows], alone: chk(w('haldir')).err.length, elf: chk(w('aragorn_strider', [['lor_w', 'wsp', 1]])).err.length,
      wrong: followers.filter(u => chk(w('aragorn_strider'), w('haldir', [[u, '', 1]])).err.length).length, twice: chk(w('aragorn_strider', [['sam', '', 2]])).err.length, cloak: chk(w('aragorn_strider'), w('haldir', [], ['cloak'])).err.length };
  }, FOLLOWERS);
  // Legolas and his bow are no Warrior: only the three Lothlórien Warriors count for the Bow Limit
  expect(r).toEqual({ full: [[], 'Aragorn (Strider)', 3, 1], alone: 1, elf: 1, wrong: 7, twice: 1, cloak: 1 });
});

test('Elven cloaks for the Heroes; Fearless only for the Fellowship, and never Broken, while Frodo lives', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), good = G.models.filter(m => m.side === 'good'), fr = g('frodo');
    const cloaks = good.every(m => m.gear.cloak), look = () => [!!ENGINE.flag(g('aragorn_strider'), 'fearless'), !!ENGINE.flag(g('haldir'), 'fearless'), ENGINE.brokenNow('good')];
    for (const m of good) if (![fr, g('aragorn_strider'), g('haldir')].includes(m)) m.alive = 0;
    G.ver++; const withFrodo = look(), why = ENGINE.unbrokenWhy('good'); fr.alive = 0; G.ver++;
    return { cloaks, frodo: [fr.gear.sting, fr.gear.mithril, ENGINE.S(fr).d], withFrodo, why, without: look() };
  });
  expect(r).toMatchObject({ cloaks: true, frodo: [1, 1, 6], withFrodo: [true, false, false], without: [false, false, true] });
  expect(r.why).toContain('You have my sword');
});

for (const roll of [2, 3]) test(`Light of Eärendil: a ${roll} at the start of Frodo’s Activation ${roll > 2 ? 'casts Blinding Light' : 'does nothing'}`, async ({ app }) => {
  const { page } = app; await start(page); await dice(page, roll);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, fr = G.models.find(m => m.uid === 'frodo'), ar = G.models.find(m => m.uid === 'aragorn_strider'), o = G.models.find(m => m.uid === 'orc_w');
    fr.x = 0; fr.z = 0; ar.x = 2; ar.z = 0; o.x = 2; o.z = 9; o.gear.missile = 'orcbow'; G.ver++;
    const before = !!ENGINE.shootNeed(o, ar).only6;
    await ENGINE.beginActivation(fr); await ENGINE.beginActivation(fr);
    const near = !!ENGINE.shootNeed(o, ar).only6; ar.x = 12; G.ver++;
    return [before, near, !!ENGINE.shootNeed(o, ar).only6];
  });
  expect(r).toEqual([false, roll > 2, false]);
  expect(await diceLeft(page)).toBe(0);
});

test('Elven rope, golden belt, Elven daggers and Uruk-haibane', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), a = g('aragorn_strider');
    return { rope: ['sam', 'frodo'].map(u => ENGINE.skipsTests(g(u))), belt: ['boromir', 'aragorn_strider'].map(u => !!ENGINE.flag(g(u), 'woodland')),
      elven: ['merry_fp', 'pippin_fp', 'boromir'].map(u => ENGINE.elvenArms(g(u))), dagger: [ENGINE.elvenArms(a, false), ENGINE.elvenArms(a, true)], bane: [ENGINE.baneOf(a, false), ENGINE.baneOf(a, true)] };
  });
  expect(r).toEqual({ rope: [true, false], belt: [true, false], elven: [true, true, false], dagger: [true, false], bane: ['Uruk-hai', null] });
});

test('Merry’s dagger re-rolls a failed To Wound roll in a Strike', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 3, 6, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), o = g('orc_w'), groups = [];
    return ENGINE.woundRoll({ src: g('merry_fp'), str: 2, tgt: o, strike: 1, groups, label: 'x' });
  });
  expect(r).toBe(true);
  expect(await diceLeft(page)).toBe(1);
});

for (const [uid, wounds] of [['scout_cap', 2], ['orc_cap', 1]]) test(`Aragorn’s Elven dagger in a Combat: ${wounds} Wound(s) on the ${uid}`, async ({ app }) => {
  const { page } = app; await start(page);
  // Duel: Aragorn 6, 6, 6 and the captain 1, 1; one Strike wounds (6), the D3 is 2 (a 3 or 4), the other Strikes fail
  await dice(page, 6, 6, 6, 1, 1, 6, ...(wounds > 1 ? [3] : []), 1, 1, 1, 1);
  const r = await page.evaluate(async uid => {
    const G = ENGINE.G, a = G.models.find(m => m.uid === 'aragorn_strider'), o = G.models.find(m => m.uid === uid); a.x = 0; a.z = 15; o.x = 0; o.z = 15 - a.r - o.r - .01; o.F = 0; o.M = 0; a.M = 0; o.w = o.wMax = 5;
    G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(a.id));
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; return { lost: f.lost, wounds: 5 - o.w };
  }, uid);
  expect(r).toEqual({ lost: 'evil', wounds });
});

test('Galadriel’s locks: Gimli re-rolls single Duel dice, three times per game, only while he loses', async ({ app }) => {
  const { page } = app; await start(page);
  const run = (gimli, foe, answers) => page.evaluate(async ({ gimli, foe, answers }) => {
    const G = ENGINE.G, g = G.models.find(m => m.uid === 'gimli'), o = G.models.find(m => m.uid === 'orc_w'), dice = (m, vs) => vs.map(v => ({ mid: m.id, nat: v, v, pen: 0 }));
    const D = { f: { good: [g.id], evil: [o.id], sup: { good: [], evil: [] } }, dice: { good: dice(g, gimli), evil: dice(o, foe) }, use2h: {}, shielding: {}, notes: [] };
    const p = ENGINE.galadrielsLocks(D, s => [s === 'good' ? g : o]);
    for (const a of answers) { await new Promise(r => setTimeout(r)); document.querySelector(`#box [data-v="${a}"]`).click(); }
    await p; return [D.dice.good.map(d => d.v), g.locks];
  }, { gimli, foe, answers });
  expect(await run([5, 2], [4], [])).toEqual([[5, 2], 3]);          // he already wins: no question
  await dice(page, 1, 6);
  expect(await run([2, 3], [5], ['y', 'y'])).toEqual([[1, 6], 1]);  // both dice once each
  expect(await run([2, 3], [5], ['n'])).toEqual([[2, 3], 1]);       // he may keep it
  await dice(page, 4);
  expect(await run([2, 3], [5], ['y'])).toEqual([[4, 3], 0]);       // the third and last time
  expect(await run([2, 3], [5], [])).toEqual([[2, 3], 0]);
});

for (const near of [true, false]) test(`Bow of the Galadhrim: a miss is ${near ? 're-rolled near' : 'final without'} a Lothlórien model within 3"`, async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 1, ...(near ? [1] : []), 6);
  await page.evaluate(async near => {
    const G = ENGINE.G, l = G.models.find(m => m.uid === 'legolas'), e = G.models.find(m => m.uid === 'lor_w'), o = G.models.find(m => m.uid === 'orc_w');
    l.x = 0; l.z = 20; l.M = 0; e.x = near ? 2 : 8; e.z = 20; o.x = 0; o.z = 10; G.phase = 'shoot'; G.active = 'good'; G.ver++;
    await ENGINE.doShoot(l, o);
  }, near);
  expect(await diceLeft(page)).toBe(1);   // only the 6 that nobody rolled is left
});

test('Blessing of Galadriel: a free Resist dice without any Will', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 5, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, w = G.models.find(m => m.uid === 'lor_w'), o = G.models.find(m => m.uid === 'orc_cap');
    return ENGINE.resist(o, w, 5, [], 'transfix');
  });
  expect(r).toBe(true);
  expect(await diceLeft(page)).toBe(1);
});
