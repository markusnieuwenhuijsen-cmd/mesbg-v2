// The Three Trolls as Tabletop Admiral lists them: Bill, Bert and Tom, the Campfire, the twelve upgrades of A Troll's Hoard
// and the Trolls' own ways to end a Combat. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Bill the Troll';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)], ['ff'])] };
const trolls = (...opts) => ({ key: 'TT', gen: GEN, warbands: [wb('bill_troll', [one('bert_troll'), one('tom_troll')], opts)] });
const HOARD = ['bellies', 'endurance', 'warmfire', 'momentum', 'bowl', 'presence', 'savvy', 'livestock', 'dark', 'cunning', 'utensils', 'mine'];
const table = (app, ...opts) => emptyTable(app.page, { good: MEN, evil: trolls(...opts) });
/* in the page: the Campfire at a spot (setMarker puts it into the game) */
const fireAt = (page, x, z) => page.evaluate(([x, z]) => { ENGINE.G.props = (ENGINE.G.props || []).filter(o => o.kind !== 'campfire'); ENGINE.setMarker('campfire', 'evil', x, z); }, [x, z]);

test('the list: profiles, tiers, the twelve upgrades and rule texts', async ({ app }) => {
  const kw = 'Troll,Trollshaws,Infantry,Monster', big = 'Large Target,Terror,Throw Stones (12", S8)';
  const l = await listOf(app.page, 'TT', ['bill_troll', 'bert_troll', 'tom_troll']);
  expect(l).toEqual({
    heroes: { bill_troll: '150|valour|' + HOARD.map(k => k + 50).join(), bert_troll: '130|fortitude|', tom_troll: '120|valour|' },
    warriors: { bert_troll: '130|', tom_troll: '120|' }, rules: expect.any(Array),
    fresh: {
      bill_troll: `150|60|6,8,4,7,7,3,3,6,7|3,1,1|${kw}|Dominant (5),${big},Mince ’em Fine,Keep ’em for Later|Heroic Challenge,Heroic Strike`,
      bert_troll: `130|60|6,7,4,7,7,3,3,6,7|2,1,1|${kw}|Dominant (3),${big},Roast ’em Slowly,Keep ’em for Later|Heroic Defence,Heroic Strength`,
      tom_troll: `120|60|6,7,4,6,6,3,3,7,8|1,3,1|${kw}|Dominant (3),${big},Keep ’em for Later,Lingering Cold,Squash ’em to Jelly|Heroic Defence`
    },
    open: [expect.stringMatching(/^The Three Trolls,evil,/)], untold: []
  });
  expect(l.rules.length).toBe(15);
});

test('composition: all three must be there, Bill is the General, and the sample army costs 500 points', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'TT' }, 1000), w = (hero, ...f) => ({ hero, opts: [], f: f.map(uid => ({ uid, opt: '', n: 1 })) }), p = WTB.check('evil', { evil: WTB.preset('TT') }, { evil: 'TT' }, 500), need = q => q.err.some(e => /must include Bill, Bert and Tom/.test(e));
    const a = c(w('bill_troll', 'bert_troll', 'tom_troll')), b = c(w('bert_troll'), w('bill_troll', 'tom_troll')); return { all: [a.err, a.gen, a.pts], apart: [b.err, b.gen], no: need(c(w('bill_troll', 'bert_troll'))), twice: c(w('bill_troll', 'bert_troll', 'tom_troll'), w('tom_troll')).err.length > 0, preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ all: [[], GEN, 400], apart: [[], GEN], no: true, twice: true, preset: [[], GEN, 500] });
});

test('The Campfire: a banner in sight, Resistant to Magic and +1 Courage within 6", 18" with a warmer fire', async ({ app }) => {
  const { page, errors } = app;
  for (const [opts, far] of [[[], 6], [['warmfire'], 18]]) {
    await table(app, ...opts); await fireAt(page, 0, 0);
    const r = await page.evaluate(far => {
      const G = ENGINE.G, x = ENGINE, b = at('bert_troll', 0, 0), fire = x.campfires('evil')[0], out = [], t = at('w_mt', 0, 0), c0 = (b.z = 500, G.ver++, x.courageBonus(b));
      for (const d of [far - .1, far + .1]) { b.x = 0; b.z = fire.r + b.r + d; gap(t, b, 0); const f = { good: [t.id], evil: [b.id], sup: { good: [], evil: [] } }; out.push([!!x.flag(b, 'resistMagic'), x.courageBonus(b) - c0, (x.bannerFor(f, 'evil') || new Set()).has(b.id)]); }
      b.z = fire.r + b.r + 1; G.ver++; out.push(x.fireVP('evil')); t.x = 0; t.z = -fire.r - t.r; G.ver++; out.push(x.fireVP('evil')); return out;
    }, far);
    expect(r).toEqual([[true, 1, true], [false, 0, false], opts.length ? 1 : 0, 0]);
  }
  expect(errors).toEqual([]);
});

test('Full Bellies, Bowl them over, Rumbling Momentum and Savvy Fighters', async ({ app }) => {
  const { page, errors } = app, out = {};
  for (const [k, opts] of [['plain', []], ['hoard', ['bellies', 'bowl', 'momentum', 'savvy']]]) {
    await table(app, ...opts);
    out[k] = await page.evaluate(async () => {
      const G = ENGINE.G, x = ENGINE, o = {}, ts = ['bill_troll', 'bert_troll', 'tom_troll'].map(u => g(u)), c = at('cap_mt', 0, 0), b = at('bert_troll', 0, 0); o.mwf = ts.map(m => [m.M, m.W, m.F].join('/')).join(' '); o.stones = b.gear.missile; gap(c, b, 0);
      o.a = [x.S(b).a]; b.st.charged = 1; G.ver++; o.a.push(x.S(b).a); b.st.charged = 0; G.ver++;
      G.phase = 'fight'; x.pairCombats(); o.may = x.canDeclare(b, 'Heroic Strike', 'fight');
      const went = async (d, dec) => { b.fx = {}; b.st.fightHeroic = 0; window.WT_TEST_DICE = [d, 1, 1]; await x.savvyFighters(dec); window.WT_TEST_DICE = []; return !!b.fx.hstrikeDue; };
      o.free = [await went(3, { [c.id]: 'Heroic Strike' }), await went(4, { [c.id]: 'Heroic Strike' }), await went(4, { [c.id]: 'Heroic Combat' })]; return o;
    });
  }
  expect(out).toEqual({
    plain: { mwf: '3/1/1 2/1/1 1/3/1', stones: 'trollstones', a: [3, 3], may: false, free: [false, false, false] },
    hoard: { mwf: '3/3/3 3/3/3 3/3/3', stones: 'trollthrow', a: [3, 4], may: true, free: [false, true, false] }
  });
  expect(errors).toEqual([]);
});

test('Stone Troll Endurance, Kitchen Utensils, and Troll Cunning with its re-rolls against the Trapped', async ({ app }) => {
  const { page, errors } = app;
  await table(app, 'endurance', 'utensils', 'cunning');
  const r = await page.evaluate(async () => {
    const x = ENGINE, o = {}, b = g('bert_troll'), t = g('w_mt'); b.F = b.M = 0; ENGINE.G.phase = 'fight'; t.w = t.wMax = 9;
    window.WT_TEST_DICE = [6]; await x.wound(b, 'rider', t, []); o.hide = [b.w]; window.WT_TEST_DICE = [5]; await x.wound(b, 'rider', t, []); o.hide.push(b.w);
    const hit = async strike => { const w0 = t.w; window.WT_TEST_DICE = [1, 6, 6]; await x.woundRoll({ src: b, str: 7, tgt: t, strike, groups: [], label: '' }); window.WT_TEST_DICE = []; return w0 - t.w; };
    o.pots = [await hit(1), await hit(0)]; o.free = [!!x.flag(b, 'agility')]; b.prone = 1; ENGINE.G.ver++; o.free.push(!!x.flag(b, 'agility')); return o;
  });
  expect(r).toEqual({ hide: [3, 2], pots: [1, 0], free: [true, false] });
  // a Troll who lost the Duel with foes all round him: one Strike each instead of two
  const lose = async () => (await fight(page, { good: [['w_mt', 0], ['w_mt', 1, 2.1], ['w_mt', 2, 4.2]], evil: [['bert_troll', 0]], win: 'good' })).length, now = await lose();
  await table(app); expect([now, await lose()]).toEqual([3, 6]);
  expect(errors).toEqual([]);
});

test('Cover of Darkness: the battle is fought at night, and the Trolls see as by day', async ({ app }) => {
  const { page, errors } = app;
  await table(app, 'dark');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, b = at('bert_troll', 0, 0), t = at('w_mt', 0, 15), o = { day: [x.night(), x.canSee(t, b)] }; G.sides.evil.night = null; G.ctrl.evil = 'ai'; await x.chooseNight(); G.ctrl.evil = 'human'; o.night = [x.night(), x.canSee(t, b), x.canSee(b, t)]; return o;
  });
  expect(r).toEqual({ day: [false, true], night: [true, false, true] });
  expect(errors).toEqual([]);
});

test('Tasty Livestock: where it may stand, and a wounded Troll eats it', async ({ app }) => {
  const { page, errors } = app;
  await table(app, 'livestock');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, t = at('w_mt', 0, 0), b = at('bert_troll', 10, 0); G.obj = []; G.active = 'evil'; const ok = (X, Z) => !x.markerWhy('livestock', 'evil', X, Z);
    o.foe = [ok(0, t.r + .5 + 2.9), ok(0, t.r + .5 + 3.1)]; o.edge = [ok(0, 17.6), ok(0, 17.4)]; x.setMarker('campfire', 'evil', -12, 0); x.setMarker('livestock', 'evil', 10, 8); o.own = [ok(10, 1.1), ok(10, 14.9), ok(10, 15.1)];
    o.full = x.canEat(b); b.w = 1; o.far = x.canEat(b); b.z = 8 - .5 - b.r - 2.9; G.ver++; o.near = x.canEat(b); o.ate = [await x.eatLivestock(b), b.w, x.canEat(b)];
    x.setMarker('livestock', 'evil', -10, 10); o.due = x.markerDue().kind; x.autoMarkers(); o.up = [x.markerDue(), G.props.filter(p => p.kind === 'livestock').length]; return o;
  });
  expect(r).toEqual({ foe: [false, true], edge: [false, true], own: [false, false, true], full: false, far: false, near: true, ate: [true, 2, false], due: 'livestock', up: [null, 4] });
  expect(errors).toEqual([]);
});

test('That’s Mine That Is! and Dominant presence count for an objective', async ({ app }) => {
  const { page, errors } = app, out = {};
  await table(app, 'mine');
  out.mine = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, ob = { id: 0, kind: 'obj', x: 0, z: 0, r: .5 }, b = at('tom_troll', 0, 2.5), t = at('w_mt', 30, 0); G.obj = [ob]; G.active = 'evil'; G.ver++;
    o.before = [x.objCount(ob, 'evil', 3), x.canStash(b)]; o.set = await x.setStash(b); o.after = [x.objCount(ob, 'evil', 3), x.canStash(b)]; b.z = 40; G.ver++; o.alone = x.objCount(ob, 'evil', 3);
    const s = G.props.find(p => p.kind === 'stash'); t.x = s.x + s.r + t.r; t.z = s.z; t.st.shots = 1; G.ver++; x.removeStashes(); o.busy = !!s.gone; t.st = {}; G.ver++; x.removeStashes(); o.gone = !!s.gone; return o;
  });
  for (const k of ['none', 'presence']) {
    await table(app, ...(k === 'none' ? [] : [k]));
    out[k] = await page.evaluate(() => { const G = ENGINE.G, x = ENGINE, ob = { id: 0, kind: 'obj', x: 0, z: 0, r: .5 }, b = at('tom_troll', 0, 0), t = at('w_mt', 1.5, 0); G.obj = [ob]; b.z = .5 + b.r + 2.9; G.ver++; const a = x.objCount(ob, 'good', 3); b.z += .2; G.ver++; return [a, x.objCount(ob, 'good', 3)]; });
  }
  expect(out).toEqual({ mine: { before: [3, true], set: true, after: [4, false], alone: 1, busy: false, gone: true }, none: [1, 1], presence: [0, 1] });
  expect(errors).toEqual([]);
});

test('Lingering Cold, Keep ’em for Later and Mince ’em Fine', async ({ app }) => {
  const { page, errors } = app;
  await table(app);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, tom = at('tom_troll', 0, 0), c = at('cap_mt', 0, 0), man = g('w_mt'), bill = g('bill_troll'); gap(c, tom, 0); G.ctrl.evil = 'ai'; const keep = AI.lingeringCold; AI.lingeringCold = (t, pool) => pool[0];
    const f0 = x.S(c).f; await x.lingeringCold({ good: [c.id], evil: [tom.id] }); o.cold = [tom.W, x.S(c).f === Math.ceil(f0 / 2)]; G.turn++; G.ver++; o.warm = x.S(c).f === f0; AI.lingeringCold = keep; G.ctrl.evil = 'human';
    await x.doTrollMeal(tom, { k: 'bag', t: man }, [], []); o.bag = [!!man.paralysed, !!man.bagged];
    const er = g('eomer'); er.F = 0; er.w = er.wMax = 9; window.WT_TEST_DICE = [1, 6]; await x.doTrollMeal(bill, { k: 'mince', t: er }, [], []); o.mince = 9 - er.w; o.want = Math.abs(1 + x.S(bill).s - 6 - x.S(er).s); window.WT_TEST_DICE = [];
    const free = g('w_mt', 1); free.bagged = 1; free.paralysed = 0; x.emptyBags(); o.end = [man.alive, free.alive]; return o;
  });
  expect(r).toEqual({ cold: [2, true], warm: true, bag: [true, true], mince: r.want, want: expect.any(Number), end: [0, 1] });
  // in a Combat the bag comes in place of the Strikes, and only for a 25 mm base
  const got = async (foe, n0) => { await page.evaluate(() => { const k = AI.trollMeal, b = AI.bpa; AI.bpa = () => null; AI.trollMeal = (w, bag) => { window.__bag = bag.map(m => m.uid); AI.trollMeal = k; AI.bpa = b; return bag[0] ? { k: 'bag', t: bag[0] } : null; }; window.__bag = null; }); const n = (await fight(page, { good: [[foe, n0]], evil: [['bert_troll', 0]], win: 'evil' })).length; return [n, await page.evaluate(([f, n0]) => [__bag, !!g(f, n0).paralysed], [foe, n0])]; };
  expect(await got('w_mt', 3)).toEqual([0, [['w_mt'], true]]);
  expect((await got('eomer', 0))[0]).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Roast ’em Slowly and Squash ’em to Jelly', async ({ app }) => {
  const { page, errors } = app;
  await table(app); await fireAt(page, 0, 0);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, b = at('bert_troll', 0, 0), t = at('w_mt', 0, 0), t2 = g('w_mt', 1), tom = g('tom_troll'), fire = x.campfires('evil')[0]; G.phase = 'fight';
    b.z = fire.r + b.r + 6.1; G.ver++; o.fire = [!!x.roastFire(b)]; b.z -= .2; G.ver++; o.fire.push(!!x.roastFire(b)); gap(t, b, 0);
    await x.doRoast(b, t, [], []); o.roast = [!!t.ablaze, Math.abs(Math.hypot(t.x - fire.x, t.z - fire.z) - fire.r - t.r) < .05];
    t2.w = t2.wMax = 3; window.WT_TEST_DICE = Array(20).fill(6); const t3 = g('w_mt', 2); t3.w = 1; t3.F = 0; await x.doSquash(tom, [t2, t3], [], []); window.WT_TEST_DICE = []; o.squash = [t2.w, !!t2.prone, t3.alive]; return o;
  });
  expect(r).toEqual({ fire: [false, true], roast: [true, true], squash: [2, true, 0] });
  // offered to the winner of a Combat; the NPC picks one
  for (const [u, k] of [['bert_troll', 'roast'], ['tom_troll', 'squash']]) {
    await page.evaluate(k => { const b = AI.bpa; AI.bpa = (w, rend, opts, hurl, sup, maw, losers) => { AI.bpa = b; window.__opts = opts; return { k, t: losers[0] }; }; }, k);
    await fight(page, { good: [['w_mt', 3]], evil: [[u, 0]], win: 'evil' });
    expect(await page.evaluate(k => [__opts.includes(k), !!g('w_mt', 3)[k === 'roast' ? 'ablaze' : 'prone']], k)).toEqual([true, true]);
  }
  expect(errors).toEqual([]);
});

test('the player lights the Campfire and sets down the Livestock once both sides have deployed', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(([good, evil]) => startGame({ limit: 700, scenario: 'to_the_death', map: 'classic', sides: { good, evil }, ctrl: { good: 'ai', evil: 'human' } }, { fast: true }), [MEN, trolls('livestock')]);
  await page.waitForFunction(() => {
    const D = ENGINE.G.dep, b = document.querySelector('#modal:not([hidden]) button'); if (b) b.click();
    if (D && D.cur && D.cur.side === 'evil') ENGINE.depDone('evil');
    return D && D.stage === 'markers';
  });
  await expect(page.locator('#hint')).toContainText('The Campfire');
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, s = x.edgeSg('evil'), out = {}, put = k => { for (let X = -14; X <= 14; X += 1) for (let Z = 0; Z <= 14; Z += 1) if (!x.markerWhy(k, 'evil', X, s * Z)) return x.depPlaceMarker('evil', X, s * Z); return 'no spot'; };
    out.bad = x.depPlaceMarker('evil', 0, -s * 20); out.fire = put('campfire'); out.kind = G.dep.mk; out.sheep = [put('livestock'), put('livestock')]; x.depSkipMarkers(); out.end = [G.dep ? G.dep.stage : 'done', G.props.filter(o => o.kind === 'livestock').length, x.campfires('evil').length]; return out;
  });
  expect(r).toEqual({ bad: false, fire: true, kind: 'livestock', sheep: [true, true], end: [expect.not.stringMatching('markers'), 2, 1] });
  expect(errors).toEqual([]);
});

const NPC = [['the sample army', 'TT', 'to_the_death'], ['half of the Hoard', trolls('warmfire', 'momentum', 'bowl', 'presence', 'savvy', 'livestock'), 'domination'], ['the other half', trolls('bellies', 'endurance', 'dark', 'cunning', 'utensils', 'mine'), 'hold_ground']];
for (const [name, evil, scenario] of NPC)
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('TT ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, scenario)).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the army stands legally on every map, and the Campfire finds a place', async ({ app }) => {
  test.setTimeout(120000);
  expect(await deployBad(app.page, MEN, 'TT', GEN, { all: trolls().warbands, apart: [wb('bill_troll'), wb('bert_troll'), wb('tom_troll')] })).toEqual([]);
  for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    await app.page.evaluate(([map, good, evil]) => startGame({ limit: 900, scenario: 'to_the_death', map, sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true }), [map, MEN, trolls('livestock')]);
    expect([map, await app.page.evaluate(() => { const n = k => ENGINE.G.props.filter(o => o.kind === k).length; ENGINE.G.props = []; ENGINE.G.sides.evil.fireUp = ENGINE.G.sides.evil.stockUp = 0; ENGINE.autoMarkers(); return [n('campfire'), n('livestock')]; })]).toEqual([map, [1, 4]]);
  }
  expect(app.errors).toEqual([]);
});
