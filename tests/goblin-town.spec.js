// Goblin-town as Tabletop Admiral lists it: the unit list, the Goblin King as General, the larger warbands, his songs, Strength in Numbers, prisoners,
// and the rules of the Goblin King, Grinnah, the Goblin Scribe and Gollum. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'The Goblin King';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)])] };
const EVIL = { key: 'GT', gen: GEN, warbands: [wb('goblin_king', [one('goblin_warrior', '', 4), one('goblin_warrior', '2h', 2), one('gollum')]), wb('grinnah'), wb('goblin_scribe'), wb('goblin_captain')] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'GT', ['goblin_king', 'grinnah', 'goblin_scribe', 'gollum', 'goblin_captain', 'goblin_warrior'])).toEqual({
    heroes: { goblin_king: '150|legend|', grinnah: '50|fortitude|', goblin_scribe: '50|fortitude|', goblin_captain: '40|fortitude|', gollum: '40|independent|' },
    warriors: { goblin_warrior: '5|2h1', gollum: '40|' },
    rules: ['“I Feel A Song Coming On”', 'Strength in Numbers', '“If they won’t talk, we’ll make them squawk!”', '“Down down down in Goblin-town”', 'Composition'],
    fresh: {
      goblin_king: '150|40|6,6,5,5,5,3,3,6,6|3,2,1|Goblin,Goblin-town,Infantry,Monster|Burly,Cave Dweller,Resistant to Magic,Terror,Relentless Advance (Goblin King),Blubbery Mass,Goblin Projectile|Heroic Challenge,Heroic Strength,Heroic Strike',
      grinnah: '50|25|5,3,5,4,4,2,2,7,7|2,1,1|Goblin,Goblin-town,Infantry|Cave Dweller,Chittering Hordes,Swap with Me|Heroic Challenge',
      goblin_scribe: '50|60|0,1,5,2,2,1,1,7,7|0,1,1|Goblin,Goblin-town,Infantry|Immobile,The Goblin King’s Command|',
      gollum: '40|25|5,4,4,4,4,2,2,6,5|1,0,1|Hobbit,Goblin-town,Infantry|Cave Dweller,Mountain Dweller,Stalk Unseen,The Precious,The One Ring|',
      goblin_captain: '40|25|5,3,5,4,4,2,2,7,7|2,1,1|Goblin,Goblin-town,Infantry|Cave Dweller,Chittering Hordes|Heroic March', goblin_warrior: '5|25|5,2,5,3,3,1,1,8,8||Goblin,Goblin-town,Infantry|Cave Dweller,Chittering Hordes|'
    },
    open: ['Goblin-town,evil,hobbit'], untold: []
  });
});

test('composition: the Goblin King is the General, Goblin Heroes lead six more, and there is one Gollum', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'GT' }, 900).err, K = w('goblin_king'), p = WTB.check('evil', { evil: WTB.preset('GT') }, { evil: 'GT' }, 500);
    return { none: c(w('grinnah')), full: c(w('goblin_king', ['goblin_warrior', 24]), w('grinnah', ['goblin_warrior', 18]), w('goblin_scribe', ['goblin_warrior', 18])), over: c(w('goblin_king', ['goblin_warrior', 25])).length, cap: c(K, w('goblin_captain', ['goblin_warrior', 19])).length,
      gollum: [c(w('goblin_king', ['gollum'])), c(K, w('gollum')), c(K, w('gollum', ['goblin_warrior'])).length, c(w('goblin_king', ['gollum']), w('gollum')).length], preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ none: [`Goblin-town must include ${GEN}, who is always the General.`], full: [], over: 1, cap: 1, gollum: [[], [], 1, 1], preset: [[], GEN, 500] });
});

test('the four songs, and never the same one twice running', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, k = at('goblin_king', 0, 0), a = g('goblin_warrior'), b = g('goblin_warrior', 1), t = g('w_mt'); gap(a, k, 5); b.x = 0; b.z = -9; G.ver++;
    const sing = n => { G.sides.evil.song = { k: n, turn: G.turn }; };
    sing('yelp'); o.terror = [a, b, k].map(m => x.terrorOf(m, t)); sing('bones'); o.on = [a, b, k, g('gollum')].map(m => x.singing(m, 'bones'));
    const f = { good: [t.id], evil: [a.id], sup: { good: [], evil: [] } }; o.none = !!x.bannerFor(f, 'evil'); sing('batter'); o.banner = !!x.bannerFor(f, 'evil');
    sing('mutate'); G.phase = 'fight'; a.w = a.wMax = 3; window.WT_TEST_DICE = [6]; await x.wound(a, 'rider', null, []); window.WT_TEST_DICE = [5]; await x.wound(a, 'rider', null, []); o.saved = a.w; window.WT_TEST_DICE = [];
    G.turn++; o.over = x.singing(a, 'mutate'); return o;
  });
  expect(r).toEqual({ terror: [true, false, true], on: [true, false, false, false], none: false, banner: true, saved: 2, over: false });
  const p = page.evaluate(() => ENGINE.goblinSong()); await expect(page.locator('#box')).toContainText('may not repeat'); await expect(page.locator('#box [data-v="mutate"]')).toHaveCount(0);
  await page.locator('#box [data-v="bones"]').click(); await p; expect(await page.evaluate(() => ENGINE.G.sides.evil.song.k)).toBe('bones');
  expect(errors).toEqual([]);
});

test('Strength in Numbers, Blubbery Mass and the prisoners', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, k = g('goblin_king'), a = g('goblin_warrior'), t = g('w_mt'), c = g('cap_mt'); k.F = 0; k.w = k.wMax = 9;
    o.brave = [x.courageBonus(a, 'terror'), x.courageBonus(a, 'broken'), x.courageBonus(g('gollum'), 'terror')]; G.sides.evil.broken = 1; o.broken = x.courageBonus(a, 'terror'); G.sides.evil.broken = 0;
    const hit = async (opt, d) => { window.WT_TEST_DICE = [d]; const w = k.w; await x.wound(k, 'rider', t, [], opt); const n = WT_TEST_DICE.length; window.WT_TEST_DICE = []; return [w - k.w, n]; };
    o.blub = [await hit({}, 3), await hit({}, 2), await hit({ by: 'elfshot' }, 3), await hit({ by: 'elven' }, 6), await hit({ by: 'magic' }, 6)];
    G.phase = 'fight'; const vp = () => x.scoreVP().rows.evil.filter(q => /prisoner/.test(q[0])); c.w = 1; c.F = 0; o.before = vp(); await x.wound(c, 'rider', k, []); o.taken = [c.alive, vp()]; const e = g('eomer'); e.w = 1; e.F = 0; await x.wound(e, 'rider', k, []); o.second = [e.alive, vp()]; k.alive = 0; o.lost = vp(); return o;
  });
  expect(r).toEqual({ brave: [1, 0, 0], broken: 0, blub: [[0, 0], [1, 0], [1, 0], [1, 1], [1, 1]], before: [], taken: [0, [['1 prisoner taken', 1]]], second: [0, [['1 prisoner taken', 1]]], lost: [] });
  expect(errors).toEqual([]);
});

test('Goblin Projectile: the Goblin in base contact is thrown, and who is hit falls Prone', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, k = at('goblin_king', 0, 0), a = g('goblin_warrior'), t = at('cap_mt', 0, 8); t.F = 0; t.w = t.wMax = 5; G.phase = 'shoot'; G.active = 'evil';
    o.none = x.canShoot(k); a.x = 0; a.z = -(k.r + a.r + .005); G.ver++; o.ready = x.canShoot(k); window.WT_TEST_DICE = [6, 6, 6]; await x.doShoot(k, t); o.after = [a.alive, t.prone, t.w, x.canShoot(k)]; window.WT_TEST_DICE = []; return o;
  });
  expect(r).toEqual({ none: 'no free Goblin in base contact to throw', ready: '', after: [0, 1, 4, expect.any(String)] });
  expect(errors).toEqual([]);
});

test('Swap with Me: Grinnah leaves the combat and a Goblin takes his place', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await page.evaluate(() => { const e = at('cap_mt', 0, 0), gr = g('grinnah'), a = g('goblin_warrior'); gap(gr, e, .005); gap(a, gr, 2); ENGINE.G.phase = 'fight'; });
  const p = page.evaluate(() => ENGINE.swapWithMe()); await expect(page.locator('#box')).toContainText('Swap with Me');
  await page.locator('#box .btnrow button').first().click(); await p;
  expect(await page.evaluate(() => [ENGINE.engaged(g('grinnah')), ENGINE.engaged(g('goblin_warrior')) || ENGINE.engaged(g('goblin_warrior', 1)), ENGINE.G.fights.length])).toEqual([false, true, 1]);
  expect(errors).toEqual([]);
});

test('the Goblin Scribe: Immobile, always Trapped, carried by a friend, and his Command', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, s = at('goblin_scribe', 0, 0), c = g('goblin_captain'), k = g('goblin_king'); G.phase = 'move'; G.active = 'evil'; G.mv = { sub: 'normal', queue: [], hero: null }; G.cur = null;
    gap(c, s, 1); o.budget = x.moveBudget(s); o.loads = x.lugCharges(c).map(m => m.uid); o.plan = !x.lugPlan(s, [c], 0, 1.5).err; o.far = !!x.lugPlan(s, [c], 0, 8).err;
    k.M = 1; G.ctrl.evil = 'ai'; await x.scribeCommand(c); o.might = [c.M, k.M]; await x.scribeCommand(c); o.once = [c.M, k.M]; G.ctrl.evil = 'human';
    await x.doLug(s, [c], 0, 1.5); o.moved = Math.round(s.z * 10) / 10; return o;
  });
  expect(r).toEqual({ budget: 0, loads: ['goblin_scribe'], plan: true, far: true, might: [1, 2], once: [1, 2], moved: 1.5 });
  await fight(page, { win: 'good', rest: 6, evil: [['goblin_scribe', 0]], good: [['w_mt', 0, 0]] });
  expect(await page.evaluate(() => ENGINE.G.models.find(m => m.uid === 'goblin_scribe').w)).toBeLessThanOrEqual(7);   // two hits for one Attack
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'GT'], ['every other unit', { key: 'GT', gen: GEN, warbands: [wb('goblin_king', [one('goblin_warrior', '', 10), one('gollum')]), wb('goblin_scribe', [one('goblin_warrior', '2h', 6)]), wb('grinnah', [one('goblin_warrior', '', 8)])] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(240000);
    await seedNpc(app.page, seedOf('GT ' + name));
    expect(await npcBattle(app.page, name === 'the sample army' ? 'MOTW' : 'FP', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('GT')), full: [wb('goblin_king', [one('goblin_warrior', '', 24)]), wb('goblin_scribe', [one('goblin_warrior', '', 18)])] };
  expect(await deployBad(app.page, MEN, 'GT', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
