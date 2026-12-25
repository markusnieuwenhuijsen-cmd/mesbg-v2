// The Grief of Éomer as Tabletop Admiral lists it: units, options, warbands and army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const SIDES = {
  good: { key: 'GE', gen: 'Éomer, Marshal of the Riddermark', warbands: [wb('eomer', ['ffa', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 1 }]),
    wb('imrahil', ['ahorse'], [{ uid: 'knight_da', opt: 'ahorse', n: 1 }, { uid: 'knight_da', opt: 'ahorsebanner', n: 1 }, { uid: 'knight_da', opt: 'ahorsehorn', n: 1 }, { uid: 'knight_da', opt: '', n: 1 }])] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [{ uid: 'orc_w', opt: '', n: 3 }])] }
};
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n]; window.at = (u, x, z) => { const m = g(u); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
  });
};

test('units, points, Heroic tiers and options', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.GE, units = {};
    for (const k of Object.keys(A.heroes).concat(A.warriors)) units[k] = [UNITS[k].pts, A.heroes[k] || '', UNITS[k].opts.filter(x => (!x.onlyIn || x.onlyIn.includes('GE')) && !x.withHero).map(x => x.id + x.pts).sort().join()].join('|');
    return units;
  });
  expect(r).toEqual({
    eomer: '110|legend|ffa25,sh5,ts5', imrahil: '140|legend|ahorse30', hurin: '80|valour|horse20', cap_da: '65|fortitude|ahorse30', cap_mt: '60|fortitude|', cap_rohan: '45|fortitude|heavy5,horse20,sh5',
    rider_rohan: '14||banner25,ts2', w_rohan: '6||banner25,bow1,hornts28,sh1,shts3', knight_da: '11||ahorse9,ahorsebanner33,ahorsehorn33,banner25,horn25', maa_da: '10||', knight_mt: '15||banner25', w_mt: '8||banner25,bow1,hornsh26,sh1,shsp2'
  });
});

test('composition: Éomer is General, each people under its own Heroes; the armoured horses stay out of Men of the West', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = (good, key = 'GE') => WTB.check('good', { good }, { good: key }, 900), w = (hero, opts = [], f = []) => ({ hero, opts, f }), one = (uid, opt = '') => [{ uid, opt, n: 1 }], E = w('eomer'), n = (...a) => c(...a).err.length;
    return { ok: n([E]), gen: c([w('imrahil'), E]).gen, noEomer: n([w('imrahil')]), rohan: [n([w('eomer', [], one('w_rohan', 'sh'))]), n([E, w('cap_mt', [], one('w_rohan', 'sh'))])], gondor: [n([E, w('hurin', [], one('knight_mt'))]), n([w('eomer', [], one('maa_da'))])],
      motw: [n([w('aragorn'), w('imrahil')], 'MOTW'), n([w('aragorn'), w('imrahil', ['ahorse'])], 'MOTW')] };
  });
  expect(r).toEqual({ ok: 0, gen: 'Éomer, Marshal of the Riddermark', noEomer: 1, rohan: [0, 1], gondor: [0, 1], motw: [0, 1] });
});

test('the armoured horse options: mount, lance, banner and horn', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => ENGINE.G.models.filter(m => ['imrahil', 'knight_da'].includes(m.uid)).map(m => [m.uid, m.mount ? m.mount.key : '', m.gear.lance || 0, m.gear.banner || 0, m.gear.horn || 0, ENGINE.S(m).d].join()));
  expect(r).toEqual(['imrahil,armouredHorse,1,0,0,7', 'knight_da,armouredHorse,1,0,0,6', 'knight_da,armouredHorse,0,1,0,6', 'knight_da,armouredHorse,0,0,1,6', 'knight_da,,0,0,0,6']);
});

test('Éomer’s Wrath: he must Charge and re-rolls failed To Wound rolls from the start, with +1 Fight when he Charges', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => { const e = at('eomer', 0, 15); at('orc_w', 0, 8); at('rider_rohan', 6, 15); const f = ENGINE.S(e).f; const o = { forced: ENGINE.forcedCharges(e).length, rider: ENGINE.forcedCharges(g('rider_rohan')).length }; e.st.charged = 1; return { ...o, plus: ENGINE.S(e).f - f }; });
  expect(r).toEqual({ forced: 1, rider: 0, plus: 1 });
  await dice(page, 2, 2);
  await page.evaluate(() => { g('eomer').st.charged = 0; return ENGINE.woundRoll({ src: g('eomer'), str: 4, tgt: g('orc_w'), groups: [], label: 'x', strike: 1, noMight: 1 }); });
  expect(await diceLeft(page)).toBe(0);
});

test('Fear no enemy: Éomer, and the Rohan models that see him, pass every Courage Test', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => { at('eomer', 0, 15); at('rider_rohan', 6, 15); at('knight_da', -6, 15); const c = u => ENGINE.courageAuto(g(u), 'x'), a = [c('eomer'), c('rider_rohan'), c('knight_da')]; g('eomer').alive = 0; ENGINE.G.ver++; return a.concat(c('rider_rohan')); });
  expect(r).toEqual(['Fear no enemy', 'Fear no enemy', '', '']);
});

test('Ride of Dol Amroth: Gondor models that Charged re-roll 1s To Wound, Rohan does not', async ({ app }) => {
  const { page } = app;
  await start(page);
  const used = async (uid, charged, ...d) => { await dice(page, ...d); await page.evaluate(({ uid, charged }) => { const o = g('orc_w'); o.w = o.wMax = 9; g(uid).st.charged = charged; return ENGINE.woundRoll({ src: g(uid), str: 3, tgt: o, groups: [], label: 'x', strike: 1, noMight: 1 }); }, { uid, charged }); return d.length - await diceLeft(page); };
  expect(await used('knight_da', 1, 1, 6)).toBe(2); expect(await used('knight_da', 1, 2, 6)).toBe(1); expect(await used('knight_da', 0, 1, 6)).toBe(1); expect(await used('rider_rohan', 1, 1, 6)).toBe(1);
});
