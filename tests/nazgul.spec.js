// The Black Riders and Wraiths on Wings as Tabletop Admiral lists them: the two lists, Terror in the Night, Screech of the Nazgûl, The Will of Sauron,
// Hunt the Ringbearer, Full Force Charge and Strafing Attack. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const KING = 'The Witch-king of Angmar';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 7), one('knight_da', 'ahorse')])] };
const FP = { key: 'FP', gen: 'Gandalf the Grey', warbands: [wb('gandalf_grey'), wb('aragorn_strider'), wb('frodo'), wb('sam')] };
const BR = { key: 'BR', gen: KING, warbands: [wb('witchking_b', [], ['horse']), ...[1, 2, 3].map(() => wb('wraith_b', [], ['horse15']))] };
const WOW = { key: 'WOW', gen: KING, warbands: [wb('witchking_b', [], ['afb', 'crown']), wb('wraith_c', [], ['afb']), wb('wraith_c', [], ['fb'])] };
const WRAITH = '90|25|6,5,4,4,8,2,1,4,4|1,10,1|Spirit,Ringwraith,Mordor,Infantry|Harbinger of Evil (12"),Terror,Will of Evil|Heroic Channelling';

test('the two lists: Heroes, tiers, options and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'BR', ['wraith_b'])).toEqual({
    heroes: { witchking_b: '120|legend|horse20,mblade10', wraith_b: '90|fortitude|mblade10,horse1515' }, warriors: {},
    rules: ['Terror in the Night', 'Screech of the Nazgûl', 'The Will of Sauron', 'Hunt the Ringbearer', 'Composition'], fresh: { wraith_b: WRAITH }, open: ['The Black Riders,evil,lotr'], untold: []
  });
  expect(await listOf(app.page, 'WOW', [])).toEqual({
    heroes: { witchking_b: '120|valour|afb70,fb50,mblade10,crown25', wraith_c: '120|fortitude|afb70,fb50,mblade10' }, warriors: {},
    rules: ['Full Force Charge', 'Strafing Attack', 'Composition'], fresh: {}, open: ['Wraiths on Wings,evil,lotr'], untold: []
  });
  // the other lists keep their options
  expect((await listOf(app.page, 'BD', [])).heroes).toMatchObject({ witchking_b: '120|valour|horse20,mblade10', wraith_b: '90|fortitude|horse20,mblade10' });
});

test('composition: the mounts are compulsory, nine models at most, and who is the General', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = (key, ...evil) => WTB.check('evil', { evil }, { evil: key }, 9000), w = (hero, ...opts) => ({ hero, opts, f: [] }), n = (k, x) => Array.from({ length: k }, () => x);
    const p = k => { const c = WTB.check('evil', { evil: WTB.preset(k) }, { evil: k }, 500); return [c.err, c.gen, c.pts]; };
    const K = w('witchking_b', 'horse'), R = w('wraith_b', 'horse15'), F = w('wraith_c', 'fb');
    return { nine: c('BR', K, ...n(8, R)).err, ten: c('BR', K, ...n(9, R)).err, none: c('BR', R).err, foot: c('BR', K, w('wraith_b')).err, gen: c('BR', R, K).gen,
      wow: c('WOW', F, F).err, wowTen: c('WOW', ...n(9, F)).err, wowFoot: c('WOW', w('wraith_c')).err, br: p('BR'), wo: p('WOW') };
  });
  expect(r).toEqual({ nine: [], ten: ['The Black Riders may include at most 8 Ringwraiths beside the Witch-king, now 9.'], none: ['The Black Riders must include The Witch-king of Angmar, who is always the General.'],
    foot: ['Ringwraith must take the Horse in The Black Riders.'], gen: KING, wow: [], wowTen: ['Wraiths on Wings may include at most 8 Ringwraiths beside the Witch-king, now 9.'],
    wowFoot: ['Ringwraith must take the Fell Beast or the Armoured Fell Beast in Wraiths on Wings.'], br: [[], KING, 495], wo: [[], KING, 425] });
});

test('Terror in the Night: -2 Courage in range of two Ringwraiths, -1 in range of one; no other list has it', async ({ app }) => {
  const { page, errors } = app;
  const look = () => page.evaluate(() => {
    const m = at('w_mt', 0, 0), king = g('witchking_b'), w = g(ENGINE.G.sides.evil.key === 'BR' ? 'wraith_b' : 'wraith_c'), c = () => ENGINE.courageBonus(m, 'terror'), out = [c()];
    gap(king, m, 11.9); out.push(c()); gap(w, m, 11.9); out.push(c()); gap(w, m, 12.1); out.push(c()); return out;
  });
  await emptyTable(page, { good: MEN, evil: BR }); expect(await look()).toEqual([0, -1, -2, -1]);
  await emptyTable(page, { good: MEN, evil: WOW }); expect(await look()).toEqual([0, -1, -1, -1]);
  expect(errors).toEqual([]);
});

test('Screech of the Nazgûl: a Transfix without a cast, one each turn, each Ringwraith once, and no power afterwards', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BR });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, a = at('wraith_b', 0, 0), b = at('wraith_b', 20, 0, 1), m = g('w_mt'), o = g('w_mt', 1), out = {};
    gap(m, a, 12.5); G.active = 'evil'; out.far = x.canScreech(a); gap(m, a, 11); gap(o, b, 5); out.near = x.canScreech(a); const W = a.W;
    out.did = await x.screech(a, m); out.fx = [m.fx.transfix, a.W - W, x.castable(a), x.moveBudget(a) > 0]; out.turn = x.canScreech(b);
    x.finishActivation(a); G.turn++; G.models.forEach(k => { k.st = {}; k.fx = {}; }); G.cur = null; G.ver++; out.next = [x.canScreech(a), x.canScreech(b)];
    await x.doMove(b, 20, -2, true); out.moved = x.canScreech(b); return out;
  });
  expect(r).toMatchObject({ far: false, near: true, did: true, turn: false, next: [false, true], moved: false });
  expect(r.fx[0]).toBe(1); expect(r.fx[1]).toBe(0); expect(r.fx[2]).not.toBe('ok'); expect(r.fx[3]).toBe(true);
  expect(errors).toEqual([]);
});

test('Screech of the Nazgûl: the player aims it with a button, and a target with Will may Resist it on a 6', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BR });
  const go = d => page.evaluate(async d => { const G = ENGINE.G, a = at('wraith_b', 0, 0), c = g('cap_mt'); G.turn++; a.screeched = 0; a.st = {}; G.cur = null; c.fx = {}; c.W = 1; c.M = 0; gap(c, a, 6); G.active = 'evil'; G.ctrl.good = 'ai'; AI.resist = () => 1; window.WT_TEST_DICE = [d, 1, 1]; await ENGINE.screech(a, c); G.ctrl.good = 'human'; window.WT_TEST_DICE = []; return [c.fx.transfix || 0, c.W]; }, d);
  expect(await go(5)).toEqual([1, 0]); expect(await go(6)).toEqual([0, 1]);   // a natural 6 gives the Will back
  await page.evaluate(() => { const G = ENGINE.G; G.turn++; const a = at('wraith_b', 0, 0, 1); a.st = {}; G.cur = null; gap(g('w_mt'), a, 4); ENGINE.select(a.id); ENGINE.refresh(); });
  await page.locator('[data-act="screech"]').dispatchEvent('click');
  expect(await page.evaluate(() => ENGINE.G.pick.key)).toBe('screech');
  expect(errors).toEqual([]);
});

test('The Will of Sauron: a Ringwraith keeps his Will after a Combat, in this list only', async ({ app }) => {
  const { page, errors } = app;
  const will = uid => page.evaluate(uid => { const G = ENGINE.G, w = at(uid, 0, 0), m = g('w_mt'), W = w.W; gap(m, w, .01); G.phase = 'fight'; G.fights = []; ENGINE.pairCombats(); const n = G.fights.length; ENGINE.willOfEvilEnd(); return [n, w.W - W]; }, uid);
  await emptyTable(page, { good: MEN, evil: BR }); expect(await will('wraith_b')).toEqual([1, 0]); expect(await will('witchking_b')).toEqual([1, 0]);
  await emptyTable(page, { good: MEN, evil: WOW }); expect(await will('wraith_c')).toEqual([1, -1]);
  expect(errors).toEqual([]);
});

/* a Ringwraith at 0,0 fights Sam; Frodo stands d inches from him */
const hunt = (page, d) => page.evaluate(d => {
  const G = ENGINE.G; away(); const w = at('wraith_b', 0, 0), s = g('sam'), f = g('frodo'); s.x = 0; s.z = -(w.r + s.r + .01); f.x = 0; f.z = w.r + f.r + d; w.M = 0;
  G.turn = 2; G.phase = 'fight'; G.active = G.priority = 'evil'; G.fights = []; G.ver++; ENGINE.pairCombats(); return G.fights.length;
}, d);

test('Hunt the Ringbearer: only a Ringwraith who could Charge him, for free, and it is fought first', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: FP, evil: BR });
  const dec = () => page.evaluate(async () => { const G = ENGINE.G, d = {}; G.ctrl.evil = 'ai'; AI.royalBond = () => true; await ENGINE.huntRingbearer(d); G.ctrl.evil = 'human'; return [d[g('wraith_b').id] || null, Object.keys(d).length]; });
  expect(await hunt(page, 8)).toBe(1); expect(await dec()).toEqual(['Heroic Combat', 1]);
  await hunt(page, 11); expect(await dec()).toEqual([null, 0]);
  await hunt(page, 8); await page.evaluate(() => { g('frodo').ringOn = 1; g('frodo').gear.ring = 0; }); expect(await dec()).toEqual([null, 0]);   // nobody carries the Ring
  await page.evaluate(() => { g('frodo').ringOn = 0; g('frodo').gear.ring = 1; });
  // against a Ringbearer he already fights there is nothing to declare
  await page.evaluate(() => { const G = ENGINE.G, w = g('wraith_b'), f = g('frodo'); g('sam').x = 200; gap(f, w, .01); G.fights = []; G.ver++; ENGINE.pairCombats(); }); expect(await dec()).toEqual([null, 0]);
  // the other Heroic Combats wait for it
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, a = at('aragorn_strider', 30, 0), k = g('wraith_b', 1); gap(k, a, .01); g('frodo').z = 200; gap(g('sam'), g('wraith_b'), .01); G.fights = []; G.ver++; ENGINE.pairCombats();
    const fa = G.fights.find(f => f.good.includes(a.id)), fh = G.fights.find(f => f !== fa); fa.hc = [a.id]; fh.hc = [g('wraith_b').id]; fh.hunt = 1; await ENGINE.openCombat(fa); return [G.fights.length, !!fa.done, !!G.duel, document.getElementById('modal').hidden];
  });
  expect(r).toEqual([2, false, false, true]);
  expect(errors).toEqual([]);
});

test('Hunt the Ringbearer: the player is asked; when he wins and slays he Charges the Ringbearer', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: FP, evil: BR }); await hunt(page, 6);
  await page.evaluate(() => { window.__d = {}; window.__p = ENGINE.huntRingbearer(window.__d); });
  await expect(page.locator('#box')).toContainText('Hunt the Ringbearer'); await page.locator('#box button', { hasText: 'Ringwraith' }).click(); await page.evaluate(() => window.__p);
  expect(await page.evaluate(() => [Object.values(window.__d), g('wraith_b').M])).toEqual([['Heroic Combat'], 0]);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, w = g('wraith_b'), s = g('sam'), rb = g('frodo'), f = G.fights[0]; s.w = 1; s.F = 0; s.M = 0;
    f.hc = [w.id]; f.hunt = 1; f.letGo = rb.id; f.letGoers = [w.id]; f.letTo = { [w.id]: { id: rb.id, rule: 'Hunt the Ringbearer' } };
    G.ctrl.good = G.ctrl.evil = 'ai'; window.WT_TEST_DICE = Array(200).fill(6); const D0 = window.resolveDuel;
    window.resolveDuel = async (...a) => { for (const k of ['good', 'evil']) for (const d of G.duel.dice[k]) d.v = d.nat = k === 'evil' ? 6 : 1; return D0(...a); };
    try { await ENGINE.openCombat(f); } finally { window.resolveDuel = D0; G.ctrl.good = G.ctrl.evil = 'human'; window.WT_TEST_DICE = []; }
    return [s.alive, ENGINE.edge(w, rb) < .1, !!G.hcMove, G.fights.some(k => !k.done && k.evil.includes(w.id) && k.good.includes(rb.id))];
  });
  expect(r).toEqual([0, true, false, true]);
  expect(errors).toEqual([]);
});

test('Full Force Charge: a Strength 5 hit on each model Charged, and it flies on when nobody is left', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: WOW });
  const charge = (uid, n, d, keep) => page.evaluate(async ([uid, n, d, keep]) => {
    const G = ENGINE.G, w = g('wraith_c'), o = g(uid, n); if (!keep) { away(); G.turn++; G.cur = null; at('wraith_c', 0, 0); gap(o, w, 2); } else gap(o, w, 2);
    G.active = 'evil'; window.__wounds = []; window.WT_TEST_DICE = Array(30).fill(d); G.ctrl.evil = 'ai'; const aim = G.active; G.active = 'evil';
    const p = ENGINE.doCharge(w, o, true); await p; G.ctrl.evil = 'human'; window.WT_TEST_DICE = []; const h = window.__wounds; window.__wounds = null;
    return { hits: h.map(k => k.str), alive: o.alive, act: w.st.act, rode: !!w.st.rode, charged: !!w.st.charged, on: w.st.moved ? 0 : ENGINE.moveBudget(w) > 0 };
  }, [uid, n, d, keep]);
  expect(await charge('w_mt', 0, 1)).toMatchObject({ hits: [5], alive: 1, rode: false, charged: true });
  expect(await charge('w_mt', 0, 6)).toMatchObject({ hits: [5], alive: 0, rode: true, charged: false, on: true });
  // the second Charge of the same Activation has no such hit
  expect(await charge('w_mt', 1, 6, true)).toMatchObject({ hits: [], alive: 1, charged: true });
  // a Cavalry model: rider and Mount
  expect((await charge('knight_da', 0, 1)).hits).toEqual([5, 5]);
  expect(errors).toEqual([]);
});

test('Strafing Attack: one enemy under the straight path, not Engaged; a survivor is knocked Prone', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: WOW });
  const fly = (d, set = '') => page.evaluate(async ([d, set]) => {
    const G = ENGINE.G, w = g('wraith_c'); away(); G.turn++; G.cur = null; at('wraith_c', 0, 0); const a = at('w_mt', 0, 5), side = at('w_mt', 4, 5, 1), behind = at('w_mt', 0, -3, 2), k = g('knight_da');
    if (set === 'engaged') gap(a, g('wraith_c', 1), 0), a.x = 0, a.z = 5, g('wraith_c', 1).x = -(a.r + g('wraith_c', 1).r + .01), g('wraith_c', 1).z = 5;
    if (set === 'cavalry') { a.x = 200; k.x = 0; k.z = 5; }
    G.ver++; G.active = 'evil'; G.ctrl.evil = 'ai'; window.__wounds = []; window.WT_TEST_DICE = Array(30).fill(d); await ENGINE.doMove(w, 0, 10, true);
    G.ctrl.evil = 'human'; window.WT_TEST_DICE = []; const h = window.__wounds; window.__wounds = null; return { at: w.z, hits: h.map(x => [G.models[x.tgt].uid, x.str]), alive: a.alive, prone: !!a.prone, others: [side.prone, behind.prone].map(Boolean) };
  }, [d, set]);
  expect(await fly(1)).toEqual({ at: 10, hits: [['w_mt', 5]], alive: 1, prone: true, others: [false, false] });
  expect(await fly(6)).toMatchObject({ hits: [['w_mt', 5]], alive: 0 });
  expect(await fly(1, 'engaged')).toMatchObject({ hits: [], prone: false });
  expect((await fly(1, 'cavalry')).hits.filter(h => h[1] === 5).length).toBe(2);   // rider and Mount; the rider who is thrown takes the usual hit as well
  expect(errors).toEqual([]);
});

test('Strafing Attack: the player chooses the target or no one; also after a Heroic Combat Move; other lists lack it', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: WOW });
  const set = () => page.evaluate(() => { const G = ENGINE.G; away(); G.turn++; G.cur = null; at('wraith_c', 0, 0); at('w_mt', 0, 4); at('w_mt', 0, 6, 1); G.active = 'evil'; window.WT_TEST_DICE = Array(30).fill(1); });
  await set(); await page.evaluate(() => { window.__p = ENGINE.doMove(g('wraith_c'), 0, 10); });
  const box = page.locator('#box'); await expect(box).toContainText('Strafing Attack'); await expect(box.locator('button[data-v]')).toHaveCount(3);
  await box.locator(`button[data-v="${await page.evaluate(() => g('w_mt', 1).id)}"]`).click(); await page.evaluate(() => window.__p);
  expect(await page.evaluate(() => [!!g('w_mt').prone, !!g('w_mt', 1).prone])).toEqual([false, true]);
  await set(); await page.evaluate(() => { const G = ENGINE.G; G.ctrl.evil = 'ai'; G.phase = 'fight'; G.fights = []; ENGINE.startHcMove([g('wraith_c').id]); return ENGINE.hcMoveTo(g('wraith_c'), 0, 10).then(() => { G.ctrl.evil = 'human'; G.phase = 'move'; }); });
  expect(await page.evaluate(() => [g('w_mt'), g('w_mt', 1)].filter(m => m.prone).length)).toBe(1);
  await page.evaluate(() => { ENGINE.G.sides.evil.key = 'MM'; }); expect(await page.evaluate(() => [ENGINE.strafer(g('wraith_c')), ENGINE.fullForce(g('wraith_c'))])).toEqual([false, false]);
  expect(errors).toEqual([]);
});

test('the NPC flies over an enemy to strafe it when it does not Charge', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: WOW });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; G.models.forEach(m => { if (!['w_mt', 'wraith_c'].includes(m.uid) || m !== g(m.uid)) { m.alive = 0; m.reserve = 1; } }); const w = at('wraith_c', 0, 0), t = at('w_mt', 0, 5); w.noCharge = G.turn; w.W = 1;
    G.active = G.priority = 'evil'; G.ctrl.evil = 'ai'; window.WT_TEST_DICE = Array(30).fill(1); await AI.movePhase('evil'); G.ctrl.evil = 'human'; window.WT_TEST_DICE = []; return [w.z > 5, !!t.prone];
  });
  expect(r).toEqual([true, true]);
  expect(errors).toEqual([]);
});

test('both armies find room on every map', async ({ app }) => {
  const { page, errors } = app;
  expect(await deployBad(page, MEN, 'BR', KING, { nine: [BR.warbands[0], ...Array(8).fill(BR.warbands[1])] })).toEqual([]);
  expect(await deployBad(page, MEN, 'WOW', KING, { nine: [WOW.warbands[0], ...Array(8).fill(WOW.warbands[1])] })).toEqual([]);
  expect(errors).toEqual([]);
});

for (const [name, good, evil, map] of [['The Black Riders', 'MOTW', 'BR', 'forest'], ['The Black Riders against the Ringbearer', 'FP', 'BR', 'classic'], ['Wraiths on Wings', 'MOTW', 'WOW', 'ruins']])
  test(`NPC battle: ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf(name));
    expect(await npcBattle(app.page, good, evil, 'to_the_death', map)).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });
