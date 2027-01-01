// Wolves of Isengard as Tabletop Admiral lists them: the unit list, Sharkû as General, everyone mounted, the army rules
// (free Heroic Combat, Savage Charge, Warg Scouts, Ambush) and the rules of Sharkû. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Sharkû, Warg Rider Captain';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)], ['ff'])] };
const EVIL = { key: 'WI', gen: GEN, warbands: [wb('sharku', [one('warg_rider', 'sh', 3), one('warg_rider', 'bow', 2), one('isengard_warg', '', 2)]), wb('orc_cap', [], ['warg']), wb('orc_shaman', [], ['warg'])] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'WI', ['sharku'])).toEqual({
    heroes: { sharku: '70|valour|', orc_cap: '45|fortitude|warg20', orc_shaman: '50|minor|warg20' },
    warriors: { warg_rider: '11|shts2,bow1,sh1,ts1', isengard_warg: '7|' },
    rules: ['Leader of the Pack', 'Savage Charge', 'Warg Scouts', 'Ambush', 'Throwing weapons', 'Composition'],
    fresh: { sharku: '70|25|6,4,5,4,5,2,2,6,6|3,1,1|Orc,Isengard,Cavalry|Expert Rider,Fury of the Pack,Riding Dagger|Heroic March,Heroic Strike' },
    open: ['Wolves of Isengard,evil,lotr'], untold: []
  });
});

test('composition: Sharkû is the General, the other Heroes ride, and half of the Warriors may throw', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, opts, ...f) => ({ hero, opts, f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'WI' }, 900).err, S = w('sharku', []), p = WTB.check('evil', { evil: WTB.preset('WI') }, { evil: 'WI' }, 500);
    return { none: c(w('orc_cap', ['warg'])), foot: c(S, w('orc_cap', [])).length, shaman: c(S, w('orc_shaman', [])).length, half: c(w('sharku', [], ['warg_rider', 5, 'ts'], ['warg_rider', 3, 'sh'], ['isengard_warg', 2])), more: c(w('sharku', [], ['warg_rider', 6, 'ts'], ['warg_rider', 4, 'sh'])), preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ none: [`Wolves of Isengard must include ${GEN}, who is always the General.`], foot: 1, shaman: 1, half: [], more: ['Too many throwing weapons: 6, at most 5.'], preset: [[], GEN, expect.any(Number)] });
  expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('Leader of the Pack, Fury of the Pack and Savage Charge', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const x = ENGINE, o = {}, s = g('sharku'), rd = g('warg_rider'), e = g('eomer'), t = g('w_mt'); o.free = [s, g('orc_cap')].map(x.freeCombat); o.calm = [x.S(s).f, x.S(s).a]; o.idle = !!x.cavExtra(rd, [e]); s.st.charged = rd.st.charged = 1; o.fury = [x.S(s).f, x.S(s).a];
    o.extra = [x.cavExtra(rd, [e]), x.cavExtra(rd, [t]), x.cavExtra(rd, [e, t])]; o.knock = [x.cavCharging(rd, [e]), x.cavCharging(rd, [t])]; s.mount.alive = 0; o.foot = [x.S(s).f, x.S(s).a]; s.mount.alive = 1; return o;
  });
  expect(r).toEqual({ free: [true, false], calm: [4, 2], idle: false, fury: [5, 3], extra: [true, true, true], knock: [false, true], foot: [4, 2] });
  expect(errors).toEqual([]);
});

test('Riding Dagger: a Strike against Sharkû that does not wound him earns a Strength 4 hit, one against his Warg does not', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, s = g('sharku'), t = g('w_mt'), out = []; ENGINE.G.phase = 'fight'; s.F = 0; s.w = s.wMax = 5; t.w = t.wMax = 5;
    for (const [part, d] of [['rider', [1, 6, 6]], ['rider', [6, 6, 6]], ['mount', [1, 6, 6]]]) { window.WT_TEST_DICE = d; await x.woundRoll({ src: t, str: 3, tgt: s, part, strike: 1, groups: [], label: '' }); out.push([s.w, t.w]); } window.WT_TEST_DICE = []; return out;
  });
  expect(r).toEqual([[5, 4], [4, 4], [4, 4]]);
  expect(errors).toEqual([]);
});

test('Warg Scouts: up to D6 Warriors move and shoot before the first turn, without charging', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, a = at('warg_rider', 0, 0), b = at('warg_rider', 5, 0, 1), c = at('isengard_warg', 10, 0), bow = at('warg_rider', 15, 0, 3), s = at('sharku', 20, 0), t = at('w_mt', 0, 6); G.turn = 0; G.phase = 'deploy';
    window.WT_TEST_DICE = [2]; await x.wargScouts(); o.phase = [G.phase, G.active, G.scouts.left]; o.hero = x.canActivate(s); o.charge = x.chargeSpot(a, t);
    await x.doMove(a, 0, -4); if (G.cur != null) x.finishActivation(G.models[G.cur]); await x.doMove(bow, 15, 3); if (G.cur != null) x.finishActivation(G.models[G.cur]); o.at = [a.z, bow.z]; o.full = [x.canActivate(b), x.canActivate(c)];
    t.x = 15; t.z = 14; G.ver++; await x.nextMove(); o.shoot = [G.phase, x.canShoot(bow), x.canShoot(g('warg_rider', 4))]; window.WT_TEST_DICE = [1]; await x.doShoot(bow, t); window.WT_TEST_DICE = [6, 1]; x.nextShoot(); await new Promise(q => setTimeout(q, 50)); o.turn = [G.turn, !!G.scouts, bow.st.shots || 0]; window.WT_TEST_DICE = []; return o;
  });
  expect(r).toEqual({ phase: ['move', 'evil', 2], hero: 'only Warriors scout ahead', charge: null, at: [-4, 3], full: ['all Warg Scouts have been chosen', 'all Warg Scouts have been chosen'], shoot: ['shoot', '', 'is not one of the Warg Scouts'], turn: [1, false, 0] });
  expect(errors).toEqual([]);
});

test('Ambush: the first Priority is won, scouts come on before turn 1, and arriving Wolves may charge at once', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(([good, evil]) => { startGame({ limit: 900, scenario: 'hold_ground', map: 'classic', sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true }); }, [MEN, EVIL]);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}; G.phase = 'deploy'; for (const m of G.models) { m.alive = 0; m.reserve = 1; m.wait = 1; m.undeployed = 0; } G.dep = { stage: 'done' }; G.ctrl.evil = 'ai'; window.WT_TEST_DICE = [3]; G.turn = 0; const go = await x.wargScouts();   // look at once: a moment later the NPC brings on its first Warbands of turn 1
    const up = G.models.filter(m => m.side === 'evil' && m.alive); o.scouts = [go, up.length, up.every(m => m.wb === 0 && !m.arrived && !m.wait)]; o.turn = G.turn; o.log = G.log.concat([]).some(l => /Ambush: Wolves/.test(l.t || l)) || !!G.ambushWin;
    const m = up[0]; m.arrived = G.turn; o.wolf = x.justCame(m); const h = g0('w_mt'); h.arrived = G.turn; o.man = x.justCame(h); return o; function g0(u) { return G.models.find(q => q.uid === u); }
  });
  expect(r).toEqual({ scouts: [true, 3, true], turn: 1, log: true, wolf: false, man: true });
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'WI'], ['every other unit', EVIL]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('WI ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('WI')), full: [wb('sharku', [one('warg_rider', 'sh', 15)]), wb('orc_cap', [one('isengard_warg', '', 12)], ['warg'])] };
  expect(await deployBad(app.page, MEN, 'WI', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
