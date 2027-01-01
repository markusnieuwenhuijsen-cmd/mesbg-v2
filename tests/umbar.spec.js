// Umbar as Tabletop Admiral lists it: the unit list with its options, the Hasharin it must have, and the three army rules. Dice are fixed in each test.
const { test, expect, startSmall, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Dalamyr, Fleetmaster of Umbar';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2)]), wb('eomer', [one('w_rohan', 'sh', 3)])] };
const EVIL = { key: 'UMB', gen: GEN, warbands: [wb('dalamyr', [one('corsair_of_umbar', 'sp', 6)]), wb('hasharin'), wb('delgamar'), wb('knight_umbar', [one('bn_warrior', '', 3)], ['horse'])] };

test('the list: units, tiers, options and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'UMB', [])).toEqual({
    heroes: { dalamyr: '100|legend|', delgamar: '75|valour|', knight_umbar: '130|valour|horse20', hasharin: '80|fortitude|', corsair_captain: '55|fortitude|xb0', corsair_bosun: '50|fortitude|xb0', harad_chieftain: '50|fortitude|bow5', bn_marshal: '70|fortitude|' },
    warriors: { corsair_of_umbar: '8|bow1,lstw1,sp1', corsair_reaver: '9|', bn_warrior: '10|', harad_warrior: '6|banner25,horn25,bow1,sp1' },
    rules: ['Seize Command', 'Shadows of Umbar', 'Death to Gondor', 'Composition'], fresh: {}, open: ['Umbar,evil,more'], untold: []
  });
});

test('composition: at least one Hasharin, and the sample army', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = hero => ({ hero, opts: [], f: [] }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'UMB' }, 900), p = WTB.check('evil', { evil: WTB.preset('UMB') }, { evil: 'UMB' }, 500);
    return [c(w('dalamyr')).err, c(w('hasharin'), w('hasharin'), w('delgamar')).err, c(w('hasharin'), w('delgamar')).gen, p.err, p.gen, p.pts];
  });
  expect(r).toEqual([['Umbar must include at least one Hasharin.'], [], 'Delgamar, Gatemaster of Umbar', [], GEN, expect.any(Number)]);
  expect(r[5]).toBeGreaterThan(480); expect(r[5]).toBeLessThanOrEqual(500);
});

test('Shadows of Umbar and Death to Gondor', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  expect(await page.evaluate(() => { const x = ENGINE, c = g('corsair_of_umbar'); return [!!x.flag(c, 'stalk'), !!x.flag(g('bn_warrior'), 'stalk'), !!x.flag(g('w_mt'), 'stalk'), x.hatredOf(c, g('w_mt')), x.hatredOf(c, g('w_rohan')), x.hatredOf(g('w_mt'), c)]; })).toEqual([true, true, false, 1, 0, 0]);
  const mods = async uid => (await fight(page, { win: 'evil', evil: [['corsair_of_umbar', 0]], good: [[uid, 0, 0]] })).map(w => w[3]);
  expect(await mods('w_mt')).toEqual([1]); expect(await mods('w_rohan')).toEqual([0]);
  expect(errors).toEqual([]);
});

test('Shadows of Umbar: a Corsair partly hidden by terrain is out of sight beyond 6 inches, not nearer, and in Umbar only', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page, { sides: { good: MEN, evil: EVIL } });   // the classic battlefield with its terrain
  const r = await page.evaluate(() => {
    const x = ENGINE, G = x.G, a = G.models.find(m => m.uid === 'w_mt'), c = G.models.find(m => m.uid === 'corsair_of_umbar'), out = { far: 0, near: 0, wrong: 0 }, see = key => { G.sides.evil.key = key; G.ver++; return x.canSee(a, c); };
    for (let i = 0; i < 400; i++) {
      a.x = i * 7 % 40 - 20; a.z = i * 11 % 40 - 20; c.x = i * 13 % 40 - 20; c.z = i * 17 % 40 - 20; if (i % 2) { c.x = a.x + i % 9 - 4; c.z = a.z + i % 5 - 2; }
      if (!see('COR')) continue;
      const l = x.los(a, c), part = l.vis < l.total && l.pieces.length > 0, far = x.edge(a, c) > 6, hid = !see('UMB');
      if (part) out[far ? 'far' : 'near']++; if (hid !== (part && far)) out.wrong++;
    }
    return out;
  });
  expect(r.far).toBeGreaterThan(3); expect(r.near).toBeGreaterThan(0); expect(r.wrong).toBe(0); expect(errors).toEqual([]);
});

test('Seize Command: when it is offered, the choice of the new General, and the Victory Points', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const heirs = () => page.evaluate(() => ENGINE.seizeHeirs('evil').map(m => m.uid));
  await page.evaluate(() => { const d = at('dalamyr', 0, 0), h = at('hasharin', 0, 0); gap(h, d, 2.9); });
  expect(await heirs()).toEqual([]);   // two Wounds left
  await page.evaluate(() => { const d = g('dalamyr'); d.w = 1; d.lost = 1; });
  expect(await heirs()).toEqual(['delgamar', 'knight_umbar']);   // the Heroes of Valour, not the Hasharin
  await page.evaluate(() => gap(g('hasharin'), g('dalamyr'), 3.2)); expect(await heirs()).toEqual([]);
  await page.evaluate(() => gap(g('hasharin'), g('dalamyr'), 2.9));
  let p = page.evaluate(() => ENGINE.seizeCommand()); await page.locator('#box [data-v="n"]').click(); await p;
  expect(await page.evaluate(() => [g('dalamyr').alive, ENGINE.scoreVP().rows.good.map(r => r[0]).filter(t => /General/.test(t))])).toEqual([1, ['enemy General badly wounded']]);
  p = page.evaluate(() => ENGINE.seizeCommand()); await page.locator('#box button', { hasText: 'Delgamar' }).click(); await p;
  expect(await page.evaluate(() => { const G = ENGINE.G, d = g('delgamar'); return [g('dalamyr').alive, g('dalamyr').general, d.general, G.sides.evil.general === d.id, ENGINE.scoreVP().rows.good.map(r => r[0]).filter(t => /General/.test(t))]; })).toEqual([0, 0, 1, true, []]);
  // a Hasharin who is the General himself needs another one
  await page.evaluate(() => { const G = ENGINE.G, h = g('hasharin'); g('delgamar').general = 0; h.general = 1; h.w = 1; G.sides.evil.general = h.id; }); expect(await heirs()).toEqual([]);
  expect(errors).toEqual([]);
});

test('Seize Command: the NPC gives up only a General in danger', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, d = at('dalamyr', 0, 0), h = at('hasharin', 0, 0), pick = () => AI.seizeCommand(d, ENGINE.seizeHeirs('evil')), o = []; gap(h, d, 1); d.w = 1; d.lost = 1; d.F = 0;
    o.push(pick()); const e = at('w_mt', 0, 0); gap(e, h, 2); o.push(pick() === g('delgamar').id); d.F = 1; o.push(pick()); d.F = 0;
    G.ctrl.evil = 'ai'; await ENGINE.seizeCommand(); G.ctrl.evil = 'human'; o.push(d.alive, G.models[G.sides.evil.general].uid); return o;
  });
  expect(r).toEqual([null, true, null, 0, 'delgamar']); expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'UMB'], ['the other units', { key: 'UMB', gen: 'Delgamar, Gatemaster of Umbar', warbands: [wb('delgamar', [one('corsair_of_umbar', 'lstw', 4)]), wb('hasharin', [one('harad_warrior', 'sp', 4)]), wb('corsair_bosun', [one('corsair_reaver', '', 4)], ['xb']), wb('knight_umbar', [one('bn_warrior', '', 4)], ['horse']), wb('harad_chieftain', [one('harad_warrior', 'bow', 3)]), wb('corsair_captain')] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('UMB ' + name));
    expect(await npcBattle(app.page, 'MT', evil, name === 'the sample army' ? 'to_the_death' : 'hold_ground')).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army stands legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  expect(await deployBad(app.page, MEN, 'UMB', GEN, { sample: await app.page.evaluate(() => WTB.preset('UMB')) })).toEqual([]); expect(app.errors).toEqual([]);
});
