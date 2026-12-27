// Army of Gothmog as Tabletop Admiral lists it: Gothmog as General, the unit list and the three army rules.
// The profiles of these Orcs are compared with Tabletop Admiral in legions.spec.js. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Gothmog, Lieutenant of Sauron';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [], [one('w_mt', '', 4)])] };
const SIDES = { good: MEN, evil: { key: 'AOG', gen: GEN, warbands: [wb('gothmog', [], [one('mordor_orc', '', 2), one('morannon_orc', 'shsp'), one('mordor_troll')]), wb('morannon_cap')] } };
/* an empty table, everyone far off it and from each other; at() puts one model on its spot */
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    ENGINE.G.models.forEach((m, i) => { m.x = 200 + i * 20; m.z = 200; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};

test('the list of units, the Heroic tiers, the options and the rule texts', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.AOG, here = o => !o.onlyIn || o.onlyIn.includes('AOG'), all = Object.keys(A.heroes).concat(A.warriors);
    return { units: Object.fromEntries(all.map(k => [k, [UNITS[k].pts, A.heroes[k] || '', UNITS[k].opts.filter(here).map(o => o.id + o.pts).join()].join('|')])), rules: A.regels.map(r => r[0]),
      open: LISTS.filter(l => OPEN_LISTS[l.id] === 'AOG').map(l => l.name + ' ' + l.side), untold: all.flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
  });
  expect(r).toEqual({
    units: {
      gothmog: '120|legend|warg20,sh5', zagdush: '60|fortitude|', goroth: '85|fortitude|', morannon_cap: '55|fortitude|sh5,2h5', mordor_cap: '45|fortitude|', enforcer: '55|fortitude|', guritz: '65|fortitude|',
      mordor_shaman: '50|minor|warg20', catapult: '150|minor|flame10,heads20,drum25', siege_bow: '50|minor|flame10',
      mordor_orc: '5||banner25,bow1,sh1,sp1,2h1', morannon_orc: '8||banner25,shsp2,sh1,sp1', mordor_troll: '90||drum25'
    },
    rules: ['The Destruction of Men', 'Tyrannical Rule', 'Ruthless Assault', 'Composition'], open: ['Army of Gothmog evil'], untold: []
  });
});

test('composition: Gothmog must come and is always the General; the sample army is legal', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'AOG' }, 900), p = WTB.check('evil', { evil: WTB.preset('AOG') }, { evil: 'AOG' }, 500);
    return { gen: c(w('goroth'), w('gothmog')).gen, none: c(w('goroth')).err, size: [18, 19].map(n => c(w('gothmog', [{ uid: 'mordor_orc', opt: 'sh', n }])).err.length), preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ gen: GEN, none: ['The Army of Gothmog must include Gothmog, who is always the General.'], size: [0, 1], preset: [[], GEN, r.preset[2]] });
  expect(r.preset[2]).toBeGreaterThanOrEqual(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('The Destruction of Men: Hatred (Man) within 12″ of Gothmog and The time of the Orc everywhere, only in this army', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, a = at('gothmog', 0, 0), o = at('mordor_orc', 0, 0), out = {}, gap = d => { o.x = a.r + o.r + d; G.ver++; };
    const hate = () => [2.9, 3.1, 11.9, 12.1].map(d => { gap(d); return ENGINE.hatredOf(o, g('w_mt')); }), time = () => [11.9, 12.1, 60].map(d => { gap(d); return ENGINE.orcTime(o); });
    G.sides.evil.orcTime = G.turn;
    for (const k of ['AOG', 'LOM']) { G.sides.evil.key = k; out[k] = [hate(), time()]; }
    G.sides.evil.key = 'AOG'; out.troll = [ENGINE.hatredOf(g('mordor_troll'), g('w_mt')), ENGINE.orcTime(g('mordor_troll'))];
    a.alive = 0; G.ver++; out.slain = ENGINE.orcTime(o); return out;
  });
  expect(r).toEqual({ AOG: [[1, 1, 1, 0], [true, true, true]], LOM: [[1, 0, 0, 0], [true, false, false]], troll: [0, false], slain: false });
  expect(errors).toEqual([]);
});

test('The time of the Orc has come is offered for a fight at the other side of the table, once per game', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { at('gothmog', -20, 20); const o = at('mordor_orc', 20, -20), m = at('w_mt', 20, -20); m.z += o.r + m.r + .01; ENGINE.G.phase = 'fight'; ENGINE.G.ver++; ENGINE.pairCombats(); });
  await page.evaluate(async () => { ENGINE.G.sides.evil.key = 'LOM'; await ENGINE.timeOfTheOrc(); ENGINE.G.sides.evil.key = 'AOG'; });   // too far away in another army: no question, or it would hang here
  const p = page.evaluate(() => ENGINE.timeOfTheOrc());
  await expect(page.locator('#box')).toContainText('anywhere on the battlefield');
  await page.locator('#box [data-v="y"]').click(); await p;
  expect(await page.evaluate(async () => { const now = ENGINE.orcTime(g('mordor_orc')); await ENGINE.timeOfTheOrc(); ENGINE.G.turn++; return [now, ENGINE.orcTime(g('mordor_orc'))]; })).toEqual([true, false]);
  expect(errors).toEqual([]);
});

test('Tyrannical Rule: Orc Heroes benefit from Gothmog’s Stand Fast, not from that of another Hero', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  // Returns [is the second Hero still there, dice left]: with a Stand Fast he rolls no Courage Test
  const call = (key, first, second) => page.evaluate(async ([key, first, second]) => {
    const G = ENGINE.G, a = at(first, 0, 0), b = at(second, 5, 0); G.sides.evil.key = key; G.sides.evil.broken = 1; G.standFast = []; G.passed = {}; G.cur = null; a.general = b.general = 0;
    for (const m of [a, b]) { m.alive = 1; m.st = {}; m.M = m.W = 0; }
    window.WT_TEST_DICE = [6, 6]; await ENGINE.beginActivation(a); ENGINE.finishActivation(a);
    window.WT_TEST_DICE = [1, 1]; await ENGINE.beginActivation(b); if (b.alive) ENGINE.finishActivation(b); return [!!b.alive, WT_TEST_DICE.length];
  }, [key, first, second]);
  expect(await call('AOG', 'gothmog', 'morannon_cap')).toEqual([true, 2]);
  expect((await call('LOM', 'gothmog', 'morannon_cap'))[0]).toBe(false);
  expect((await call('AOG', 'morannon_cap', 'gothmog'))[0]).toBe(false);
  expect(errors).toEqual([]);
});

test('Ruthless Assault: Strikes and Supporting Strikes of Orcs against a Trapped model re-roll a natural 1', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  /* one Combat against a Warrior who is Prone (so he counts as Trapped) or not. Returns who struck and whether he re-rolls 1s */
  const fight = (key, uid, prone) => page.evaluate(async ([key, uid, prone]) => {
    const G = ENGINE.G, keep = [AI.combatOptions, window.woundRoll], seen = {}; AI.combatOptions = () => ({}); G.sides.evil.key = key;
    G.models.forEach((m, i) => { m.x = 200 + i * 20; m.z = 200; m.st = {}; });
    const o = at(uid, 0, 0), m = at('w_mt', 0, 0), s = at('morannon_orc', 0, 0); m.z = o.r + m.r + .01; s.z = -(o.r + s.r + .01); m.prone = prone; m.alive = 1; m.w = m.wMax = 9;
    window.woundRoll = async r => { if (r.strike) seen[r.src.uid] = !!r.natReroll; };
    G.phase = 'fight'; G.active = G.priority = 'evil'; G.ver++; ENGINE.pairCombats(); window.WT_TEST_DICE = Array(40).fill(6);
    const f = G.fights[0]; f.sup.evil = uid === 'mordor_orc' ? [s.id] : [];
    const duel = window.S; window.S = x => { const v = duel(x); return x === m ? Object.assign({}, v, { f: 0 }) : v; };   // the Orcs win the tie on a 6
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human';
    window.S = duel; [AI.combatOptions, window.woundRoll] = keep; window.WT_TEST_DICE = []; return seen;
  }, [key, uid, prone]);
  expect(await fight('AOG', 'mordor_orc', 1)).toEqual({ mordor_orc: true, morannon_orc: true });
  expect(await fight('AOG', 'mordor_orc', 0)).toEqual({ mordor_orc: false, morannon_orc: false });
  expect(await fight('LOM', 'mordor_orc', 1)).toEqual({ mordor_orc: false, morannon_orc: false });
  expect(await fight('AOG', 'mordor_troll', 1)).toEqual({ mordor_troll: false });   // a Troll is no Orc
  expect(errors).toEqual([]);
});

test('a To Wound dice is never re-rolled twice: Ruthless Assault together with The time of the Orc', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  // a 1 and a 2 never wound at Strength 4 against a Warrior of Minas Tirith, a 6 does. Returns [did it wound, dice used]
  const roll = async (...d) => { await dice(page, ...d); const ok = await page.evaluate(() => { const t = g('w_mt'); t.w = t.wMax = 99; return ENGINE.woundRoll({ src: g('mordor_orc'), str: 4, tgt: t, groups: [], label: 'x', strike: 1, natReroll: true, failReroll: true, noMight: 1 }); }); return [ok, d.length - await diceLeft(page)]; };
  expect(await roll(1, 2, 6)).toEqual([false, 2]);
  expect(await roll(2, 6, 6)).toEqual([true, 2]);
  expect(await roll(1, 6, 6)).toEqual([true, 2]);
  expect(errors).toEqual([]);
});

for (const scenario of ['domination', 'to_the_death']) test(`NPC game with the sample army, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(scenario => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000), side = (s, key) => { const w = WTB.preset(key); return { key, gen: WTB.check(s, { [s]: w }, { [s]: key }, 500).gen, warbands: w }; };
    window.startGame({ limit: 500, scenario, sides: { good: side('good', 'MOTW'), evil: side('evil', 'AOG') }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
  }), scenario);
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
});

test('full warbands with Trolls stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const { page, errors } = app, bad = [];   // a Troll without a place left the NPC waiting for ever after the deployment
  const lists = { sample: await page.evaluate(() => WTB.preset('AOG')), one: [wb('gothmog', [], [one('mordor_orc', 'sh', 17), one('mordor_troll')])], three: [wb('gothmog', [], [one('mordor_orc', 'sh', 15), one('mordor_troll', '', 3)])] };
  for (const [name, warbands] of Object.entries(lists)) for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    const why = await page.evaluate(([map, good, evil]) => {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      ENGINE.G.models.forEach(m => { m.undeployed = 0; }); return ENGINE.deployProblems('evil');
    }, [map, MEN, { key: 'AOG', gen: GEN, warbands }]);
    if (why) bad.push(`${name} ${map}: ${why}`);
  }
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
