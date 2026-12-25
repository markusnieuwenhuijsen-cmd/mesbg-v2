// Riders of Éomer as Tabletop Admiral lists it: units, compulsory wargear and the three army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = good => ({
  good: { key: 'RE', gen: 'Éomer, Marshal of the Riddermark', warbands: good },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
});
const EOMER = wb('eomer', ['ffa', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 2 }]), GANDALF = wb('gandalf_white', ['sfax']);
const clear = page => page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });

test('units, Heroic tiers, options and compulsory wargear', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const units = {};
    for (const k of Object.keys(ARMY.RE.heroes).concat(ARMY.RE.warriors)) units[k] = [UNITS[k].pts, ARMY.RE.heroes[k] || '', UNITS[k].opts.filter(x => !x.onlyIn || x.onlyIn.includes('RE')).map(x => x.id).sort().join()].join('|');
    const errs = good => WTB.check('good', { good }, { good: 'RE' }, 700).err.length, w = (hero, opts, f = []) => ({ hero, opts, f }), full = w('eomer', ['ffa', 'sh']);
    return { units, bareEomer: errs([w('eomer', [])]), noEomer: errs([w('erkenbrand', [])]), onFoot: errs([full, w('gandalf_white', []), w('cap_rohan', [])]), good: errs([full, w('gandalf_white', ['sfax']), w('cap_rohan', ['horse'])]),
      riders: WTB.check('good', { good: [w('eomer', ['ffa', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 12 }])] }, { good: 'RE' }, 700).bows };
  });
  expect(r).toEqual({
    units: { eomer: '110|legend|ffa,sh,ts', gandalf_white: '200|valour|sfax', erkenbrand: '90|fortitude|', cap_rohan: '45|fortitude|heavy,horse,sh', rider_rohan: '14||banner,bannerred,red,ts,tsred' },
    bareEomer: 2, noEomer: 1, onFoot: 2, good: 0, riders: 0
  });
});

test('Gandalf has his Staff of Power here, not in Men of the West; a charge gives Rohan Cavalry +1 Strength, not Gandalf', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([EOMER, GANDALF]) });
  const r = await page.evaluate(() => {
    const g = u => ENGINE.G.models.find(m => m.uid === u), s = u => { const a = ENGINE.S(g(u)).s; g(u).st.charged = 1; const b = ENGINE.S(g(u)).s; g(u).st.charged = 0; return b - a; };
    return { staff: g('gandalf_white').staff, rider: s('rider_rohan'), eomer: s('eomer'), gandalf: s('gandalf_white') };
  });
  expect(r).toEqual({ staff: 1, rider: 1, eomer: 1, gandalf: 0 });
  await startSmall(page, { sides: Object.assign(sides([]), { good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [wb('aragorn'), GANDALF] } }) });
  expect(await page.evaluate(() => ENGINE.G.models.find(m => m.uid === 'gandalf_white').staff)).toBe(0);
});

/* a Rider at (0, 15) in Combat with one orc */
const fight = (page, uid) => page.evaluate(uid => {
  const G = ENGINE.G, r = G.models.find(m => m.uid === uid), o = G.models.find(m => m.uid === 'orc_w');
  r.x = 0; r.z = 15; o.x = 0; o.z = 15 - r.r - o.r - .01; G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats();
  return r.id;
}, uid);

test('“To the King!”: Éomer declares a Heroic Combat without Might, other Heroes do not', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([EOMER, wb('erkenbrand')]) });
  const look = async uid => { await clear(page); await fight(page, uid); return page.evaluate(uid => { const m = ENGINE.G.models.find(m => m.uid === uid); m.M = 0; return ENGINE.canDeclare(m, 'Heroic Combat', 'fight'); }, uid); };
  expect(await look('eomer')).toBe(true);
  expect(await look('erkenbrand')).toBe(false);
});

for (const [name, charged, sun, lost] of [['a Rider that Charged: the enemy has -1', true, true, 'evil'], ['a Rider that did not Charge gets nothing', false, true, 'good'], ['not used this turn: no penalty', true, false, 'good']]) {
  test(`Look to the Sun: ${name}`, async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([EOMER, GANDALF]) });
    await clear(page); const id = await fight(page, 'rider_rohan');
    // the orc rolls a 5, the Rider a best of 4 (4 and 4 if he Charged): with -1 it is a tie at 4, which his higher Fight wins
    await page.evaluate(({ id, charged, sun }) => { const G = ENGINE.G; G.models[id].st.charged = charged ? 1 : 0; G.sides.good.sun = sun ? G.turn : 0; const o = G.models.find(m => m.uid === 'orc_w'); o.fx.withered = 0; window.__F = [ENGINE.S(G.models[id]).f, ENGINE.S(o).f]; }, { id, charged, sun });
    const [f1, f2] = await page.evaluate(() => window.__F);
    await dice(page, 4, ...(charged ? [4] : []), 5, ...(f1 === f2 ? [6] : []), 1, 1, 1, 1);
    const r = await page.evaluate(async id => { const G = ENGINE.G, f = G.fights.find(f => f.good.includes(id)); G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; return { lost: f.lost, orc: window.__duelDice.evil[0].v }; }, id);
    expect(r.orc).toBe(charged && sun ? 4 : 5);
    expect(r.lost).toBe(lost);
  });
}

test('Look to the Sun is asked once per game when the side starts to Activate, and only while Gandalf lives', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([EOMER, GANDALF]) });
  const use = async v => { const p = page.evaluate(() => ENGINE.lookToTheSun('good').then(() => ENGINE.G.sides.good.sun || 0)); await page.locator(`#box [data-v="${v}"]`).click(); return p; };
  expect(await use('n')).toBe(0);
  expect(await use('y')).toBeGreaterThan(0);
  expect(await page.evaluate(async () => { const s = ENGINE.G.sides.good; s.sun = 0; ENGINE.kill(ENGINE.G.models.find(m => m.uid === 'gandalf_white')); await ENGINE.lookToTheSun('good'); return s.sun; })).toBe(0);
});
