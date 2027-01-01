// Wolf Pack of Angmar as Tabletop Admiral lists it: the unit list, the Wild Warg Chieftain as General and the army rules
// (Leader of the Pack, Feral Charge, Protect the Alpha, Howl of the Wolf Pack, Werewolves as part of the pack). Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Wild Warg Chieftain';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)], ['ff'])] };
const EVIL = { key: 'WPA', gen: GEN, warbands: [wb('wild_warg_chieftain', [one('werewolf', '', 3), one('wild_warg', '', 4), one('fell_warg', '', 2)]), wb('wild_warg_chieftain', [one('wild_warg', '', 3)])] };

test('the list: units, tiers, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'WPA', ['wild_warg', 'werewolf'])).toEqual({
    heroes: { wild_warg_chieftain: expect.stringMatching(/^\d+\|valour\|$/) },
    warriors: { wild_warg: '7|', fell_warg: expect.stringMatching(/^\d+\|$/), werewolf: '25|' },
    rules: ['Leader of the Pack', 'Feral Charge', 'Protect the Alpha', 'Howl of the Wolf Pack', 'The pack', 'Composition'],
    fresh: { wild_warg: '7|40|10,3,6,4,4,1,1,8,8||Warg,Angmar,Infantry,Beast||', werewolf: '25|50|10,5,6,5,5,2,2,5,8||Spirit,Angmar,Infantry,Beast|Fell Sight,Terror,Feral Charge|' },
    open: [expect.stringMatching(/^Wolf Pack of Angmar,evil,/)], untold: []
  });
});

test('composition: a Wild Warg Chieftain leads, and the sample army fits in 500 points', async ({ app }) => {
  const r = await app.page.evaluate(() => { const p = WTB.check('evil', { evil: WTB.preset('WPA') }, { evil: 'WPA' }, 500); return { none: WTB.check('evil', { evil: [] }, { evil: 'WPA' }, 500).err.some(e => /must include a Wild Warg Chieftain/.test(e)), preset: [p.err, p.gen, p.pts] }; });
  expect(r).toEqual({ none: true, preset: [[], GEN, expect.any(Number)] });
  expect(r.preset[2]).toBeGreaterThan(480); expect(r.preset[2]).toBeLessThanOrEqual(500);
});

test('Leader of the Pack, Protect the Alpha and the Werewolves in the pack', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, o = {}, a = at('wild_warg_chieftain', 0, 0), b = at('wild_warg_chieftain', 60, 0, 1), w = at('wild_warg', 0, 0), man = at('w_mt', 0, 0), wolf = at('werewolf', 0, 0);
    o.lead = [a.M - b.M, a.W - b.W, a.F - b.F]; gap(w, a, 5.9); man.x = w.x; man.z = w.z + w.r + man.r; G.ver++;
    const f = { good: [man.id], evil: [w.id], sup: { good: [], evil: [] } }, ban = () => (x.bannerFor(f, 'evil') || new Set()).has(w.id);
    o.banner = [ban()]; a.lost = 1; G.ver++; o.banner.push(ban()); gap(w, a, 6.1); o.banner.push(ban());
    o.heroic = [w, wolf, g('fell_warg')].map(m => x.heroicFor(a, m)); o.feral = [w, wolf, g('fell_warg'), a].map(m => x.feral(m)); return o;
  });
  expect(r).toEqual({ lead: [1, 1, 1], banner: [false, true, false], heroic: [true, true, true], feral: [true, true, true, true] });
  expect(errors).toEqual([]);
});

test('Feral Charge: a charging Warg knocks Infantry to the Ground, without an Extra Attack; not after a charge by Cavalry, nor against Cavalry', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const run = async (foe, st) => {
    await page.evaluate(st => { window.beforeFight = () => { Object.assign(g('wild_warg').st, st); }; }, st);
    const n = (await fight(page, { good: [[foe, 0]], evil: [['wild_warg', 0]], win: 'evil' })).length;
    return [n, await page.evaluate(foe => !!g(foe).prone, foe)];
  };
  expect({ charge: await run('w_mt', { charged: 1 }), still: await run('w_mt', {}), over: await run('w_mt', { charged: 1, overCharge: 1 }), rider: await run('eomer', { charged: 1 }) })
    .toEqual({ charge: [2, true], still: [1, false], over: [1, false], rider: [1, false] });
  expect(errors).toEqual([]);
});

test('Howl of the Wolf Pack: once per game, +1 Fight and natural 1s To Wound again until the End Phase', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, x = ENGINE, o = {}, a = at('wild_warg_chieftain', 30, 0), w = at('wild_warg', 0, 0), t = at('w_mt', 0, 0), sd = G.sides.evil; t.w = t.wMax = 5; gap(t, w, 0); G.phase = 'fight';
    const wound = async strike => { window.WT_TEST_DICE = [1, 6, 6, 6]; const w0 = t.w; await x.woundRoll({ src: w, str: 4, tgt: t, strike, groups: [], label: '' }); const d = w0 - t.w; window.WT_TEST_DICE = []; return d; };
    o.calm = [x.S(w).f, await wound(1)]; G.ctrl.evil = 'ai'; const keep = AI.wolfHowl; AI.wolfHowl = () => true;
    a.alive = 0; await x.wolfHowl(); o.dead = !!sd.howl; a.alive = 1; await x.wolfHowl(); G.ctrl.evil = 'human'; AI.wolfHowl = keep;
    o.howl = [x.S(w).f, await wound(1), await wound(0)]; G.turn++; G.ver++; o.next = [x.S(w).f, x.howling('evil')]; await x.wolfHowl(); o.once = sd.howl; return o;
  });
  expect(r).toEqual({ calm: [3, 0], dead: false, howl: [4, 1, 0], next: [3, false], once: 1 });
  // a player is asked
  await page.evaluate(() => { const G = ENGINE.G; G.sides.evil.howl = 0; G.ver++; window.__h = ENGINE.wolfHowl(); });
  await page.locator('#modal button[data-v="y"]').click(); await page.evaluate(() => window.__h);
  expect(await page.evaluate(() => ENGINE.howling('evil'))).toBe(true);
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'WPA'], ['every unit', EVIL]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('WPA ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('WPA')), full: [wb('wild_warg_chieftain', [one('werewolf', '', 15)]), wb('wild_warg_chieftain', [one('wild_warg', '', 15)])] };
  expect(await deployBad(app.page, MEN, 'WPA', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
