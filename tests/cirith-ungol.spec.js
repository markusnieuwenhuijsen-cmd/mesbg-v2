// Cirith Ungol as Tabletop Admiral lists it: Shagrat as General, Gorbag beside him, the unit list and the three army rules.
// The profiles of these models are compared with Tabletop Admiral in greateye.spec.js and mordor.spec.js. Dice are fixed in each test.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Shagrat, Captain of Cirith Ungol';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [], [one('w_mt', '', 4)])] };
const SIDES = { good: MEN, evil: { key: 'CU', gen: GEN, warbands: [wb('shagrat', [], [one('mordor_uruk', '', 2)]), wb('gorbag', [], [one('mordor_orc', 'sh', 6)]), wb('shelob')] } };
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
    const A = ARMY.CU, here = o => !o.onlyIn || o.onlyIn.includes('CU'), all = Object.keys(A.heroes).concat(A.warriors.filter(k => !A.heroes[k]));
    return { units: Object.fromEntries(all.map(k => [k, [UNITS[k].pts, A.heroes[k] || '', UNITS[k].opts.filter(here).map(o => o.id + o.pts).join()].join('|')])), warriors: A.warriors, rules: A.regels.map(r => r[0]),
      open: LISTS.filter(l => OPEN_LISTS[l.id] === 'CU').map(l => l.name + ' ' + l.side), untold: all.flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
  });
  expect(r).toEqual({
    units: {
      shagrat: '110|valour|', gorbag: '60|valour|', uruk_cap_m: '55|fortitude|2h5', mordor_cap: '45|fortitude|', taskmaster: '45|fortitude|', mordor_shaman: '50|minor|warg20',
      shelob: '100|independent|', mordor_drummer: '30|independent|', mordor_orc: '5||banner25,bow1,sh1,sp1,2h1', mordor_uruk: '8||2h1', orc_tracker: '6||'
    },
    warriors: ['mordor_orc', 'mordor_uruk', 'orc_tracker', 'mordor_drummer'],
    rules: ['Animosity', 'Rivals for Power', 'Swift Hunter', 'Composition'], open: ['Cirith Ungol evil'], untold: []
  });
});

test('composition: Shagrat and Gorbag must come, and Warriors join a Hero of their own race', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), f = (uid, n = 1) => ({ uid, opt: uid === 'mordor_orc' ? 'sh' : '', n });
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'CU' }, 900), p = WTB.check('evil', { evil: WTB.preset('CU') }, { evil: 'CU' }, 500), both = (a, b) => c(w('shagrat', a), w('gorbag', b)).err;
    return { gen: c(w('gorbag'), w('shagrat')).gen, noShagrat: c(w('gorbag')).err, noGorbag: c(w('shagrat')).err, right: both([f('mordor_uruk', 15)], [f('mordor_orc', 13), f('orc_tracker'), f('mordor_drummer')]),
      wrong: [both([f('mordor_orc')], []), both([f('mordor_drummer')], []), both([], [f('mordor_uruk')])], shelob: c(w('shagrat'), w('gorbag'), w('shelob', [f('mordor_orc')])).err.length > 0, preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({
    gen: GEN, noShagrat: ['Cirith Ungol must include Shagrat, who is always the General.'], noGorbag: ['Cirith Ungol must include Gorbag.'], right: [],
    wrong: [['Mordor Orc Warrior may only join the warband of an Orc Hero.'], ['Mordor Orc Drummer may only join the warband of an Orc Hero.'], ['Mordor Uruk-hai may only join the warband of an Uruk-hai Hero.']],
    shelob: true, preset: [[], GEN, 497]
  });
});

test('Animosity: Orcs and Uruk-hai in one Combat have +1 To Wound, only in this army and never through Shelob', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, bonus = (...ids) => ids.map(u => ENGINE.animosity(g(u), { good: [g('w_mt').id], evil: ids.map(x => g(x).id), sup: { good: [], evil: [] } }));
    const out = [bonus('mordor_orc', 'mordor_uruk'), bonus('gorbag', 'shagrat'), bonus('mordor_orc', 'gorbag'), bonus('shelob', 'mordor_orc')];
    G.sides.evil.key = 'AGE'; out.push(bonus('mordor_orc', 'mordor_uruk')); return out;
  });
  expect(r).toEqual([[1, 1], [1, 1], [0, 0], [0, 0], [0, 0]]);
  expect(errors).toEqual([]);
});

test('Rivals for Power: the one with fewer kills re-rolls his lowest Duel dice', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  /* one Combat against a Warrior who rolls a 5. Returns the Duel dice of the rival and the dice left in the queue */
  const fight = (key, uid, kills, queue) => page.evaluate(async ([key, uid, kills, queue]) => {
    const G = ENGINE.G, keep = [AI.combatOptions, window.resolveDuel]; AI.combatOptions = () => ({}); G.sides.evil.key = key;
    G.models.forEach((m, i) => { m.x = 200 + i * 20; m.z = 200; m.st = {}; m.fx = {}; });
    [g('shagrat').kills, g('gorbag').kills] = kills;
    const o = at(uid, 0, 0), m = at('w_mt', 0, 0); m.z = o.r + m.r + .01; m.alive = 1; m.w = m.wMax = 9; o.M = 0;
    G.phase = 'fight'; G.active = G.priority = 'evil'; G.ver++; ENGINE.pairCombats(); window.WT_TEST_DICE = queue.slice();
    // stop the Combat once the Duel Roll stands: the test only looks at the dice
    G.ctrl.good = G.ctrl.evil = 'ai'; const left = await new Promise(res => { window.resolveDuel = async () => res(WT_TEST_DICE.length); ENGINE.openCombat(G.fights[0]); }); busy = false; G.ctrl.good = G.ctrl.evil = 'human';
    const dice = G.duel.dice.evil.map(d => d.v); G.duel = null; [AI.combatOptions, window.resolveDuel] = keep; window.WT_TEST_DICE = []; return [dice, left];
  }, [key, uid, kills, queue]);
  // Good rolls first (5), then Gorbag's two dice, then the dice for a re-roll
  expect(await fight('CU', 'gorbag', [1, 0], [5, 2, 3, 6])).toEqual([[6, 3], 0]);
  expect(await fight('CU', 'gorbag', [1, 1], [5, 2, 3, 6])).toEqual([[2, 3], 1]);   // level: no re-roll
  expect(await fight('CU', 'gorbag', [0, 1], [5, 2, 3, 6])).toEqual([[2, 3], 1]);   // ahead
  expect(await fight('CU', 'gorbag', [1, 0], [5, 6, 3, 4])).toEqual([[6, 3], 1]);   // winning already
  expect(await fight('CU', 'shagrat', [0, 2], [5, 2, 3, 4, 6])).toEqual([[6, 3, 4], 0]);
  expect(await fight('AGE', 'gorbag', [1, 0], [5, 2, 3, 6])).toEqual([[2, 3], 1]);
  // the kills of a slain rival still count
  expect(await page.evaluate(() => { ENGINE.G.sides.evil.key = 'CU'; g('shagrat').kills = 2; g('gorbag').kills = 1; g('shagrat').alive = 0; return [ENGINE.rivalBehind(g('gorbag')), ENGINE.rivalBehind(g('shagrat')), ENGINE.rivalBehind(g('shelob'))]; })).toEqual([true, false, false]);
  expect(errors).toEqual([]);
});

test('Swift Hunter: Shelob eats a friend for a free Heroic Move, without With Me!', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  /* Shelob with one Orc within 1" and one further off. Returns nothing: the question stays open */
  const offer = key => page.evaluate(key => {
    const G = ENGINE.G, s = at('shelob', 0, 0), a = at('mordor_orc', 0, 0, 0), b = at('mordor_orc', 0, 0, 1); G.sides.evil.key = key; s.st = {}; s.fx = {};
    a.x = s.r + a.r + .9; b.x = -(s.r + b.r + 1.1); G.phase = 'move'; G.ver++; for (const m of G.models) if (m.mwf || m.M) m.M = 0;
    window.dec = null; ENGINE.declareHeroics('move').then(d => { window.dec = d; });
  }, key);
  await offer('AGE'); await page.waitForFunction(() => window.dec); expect(await page.evaluate(() => dec)).toEqual({});   // no such rule elsewhere
  await offer('CU');
  await expect(page.locator('#box')).toContainText('Swift Hunter');
  expect(await page.locator('#box [data-mid]').count()).toBe(1);
  await page.locator('#box [data-v="n"]').click(); await page.waitForFunction(() => window.dec); expect(await page.evaluate(() => [dec, g('mordor_orc').alive])).toEqual([{}, 1]);
  await offer('CU'); await page.locator('#box [data-mid]').click(); await page.waitForFunction(() => window.dec);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, s = g('shelob'), out = [Object.values(dec), dec[s.id], !!g('mordor_orc').alive, s.M, s.W];
    // she acts first and binds nobody
    G.active = 'evil'; G.cur = null; G.mv = { sub: 'heroic', queue: [], hero: s.id }; at('mordor_orc', 4, 0, 1); await ENGINE.beginActivation(s, true);
    return out.concat([G.models.filter(m => m.st.withMe != null).length]);
  });
  expect(r).toEqual([['Heroic Move'], 'Heroic Move', false, 0, 6, 0]);
  expect(errors).toEqual([]);
});

test('Swift Hunter: a Shelob in combat or held by magic cannot use it; the NPC only without Priority, with an enemy in reach, and never to Break its army', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, s = at('shelob', 0, 0), a = at('mordor_orc', 0, 0), e = at('w_mt', 0, 0), out = []; a.x = s.r + a.r + .5; e.z = 8; G.phase = 'move'; G.ctrl.evil = 'ai'; const start0 = G.sides.evil.start;
    const go = async (prep, undo = () => { }) => { a.alive = 1; s.st = {}; s.fx = {}; prep(); G.ver++; const dec = {}; await ENGINE.swiftHunter('evil', dec, {}); out.push(dec[s.id] || '-'); undo(); };
    G.priority = 'good'; await go(() => { });
    await go(() => { G.priority = 'evil'; }, () => { G.priority = 'good'; });
    await go(() => { e.z = 30; }, () => { e.z = 8; });
    await go(() => { G.sides.evil.start = 1; }, () => { G.sides.evil.start = start0; });
    await go(() => { s.fx.transfix = 1; });
    await go(() => { e.z = s.r + e.r + .01; }, () => { e.z = 8; });
    G.ctrl.evil = 'human'; return out;
  });
  expect(r).toEqual(['Heroic Move', '-', '-', '-', '-', '-']);
  expect(errors).toEqual([]);
});

for (const scenario of ['domination', 'to_the_death']) test(`NPC game with the sample army, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const r = await page.evaluate(scenario => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000), side = (s, key) => { const w = WTB.preset(key); return { key, gen: WTB.check(s, { [s]: w }, { [s]: key }, 500).gen, warbands: w }; };
    window.startGame({ limit: 500, scenario, sides: { good: side('good', 'MOTW'), evil: side('evil', 'CU') }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
  }), scenario);
  expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
});

test('the sample army and a full army with a Drummer stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const { page, errors } = app, bad = [];   // a model without a place leaves the NPC waiting for ever after the deployment
  const lists = { sample: await page.evaluate(() => WTB.preset('CU')), full: [wb('shagrat', [], [one('mordor_uruk', '', 15)]), wb('gorbag', [], [one('mordor_orc', 'sh', 14), one('mordor_drummer')]), wb('shelob')] };
  for (const [name, warbands] of Object.entries(lists)) for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    const why = await page.evaluate(([map, good, evil]) => {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      ENGINE.G.models.forEach(m => { m.undeployed = 0; }); return ENGINE.deployProblems('evil');
    }, [map, MEN, { key: 'CU', gen: GEN, warbands }]);
    if (why) bad.push(`${name} ${map}: ${why}`);
  }
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
