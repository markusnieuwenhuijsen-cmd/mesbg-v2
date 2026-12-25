// Ride Out as Tabletop Admiral lists it: units, compulsory wargear and the three army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = good => ({
  good: { key: 'RO', gen: 'Théoden, King of Rohan', warbands: good },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
});
const THEODEN = wb('theoden', ['snow', 'heavy', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 2 }]), ARAGORN = wb('aragorn_strider', ['arm', 'brego']);
const start = async page => {
  await startSmall(page, { sides: sides([THEODEN, ARAGORN]) });
  await page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; m.undeployed = 0; }); ENGINE.G.ver++; });
};

test('units, Heroic tiers, options and compulsory wargear', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const units = {}, w = (hero, opts, f = []) => ({ hero, opts, f }), errs = (...good) => WTB.check('good', { good }, { good: 'RO' }, 900).err.length;
    const full = { theoden: ['snow', 'heavy', 'sh'], aragorn_strider: ['arm', 'brego'], legolas: ['arm', 'horse'], gamling: ['horse'], cap_rohan: ['horse'] }, T = w('theoden', full.theoden);
    for (const k of Object.keys(ARMY.RO.heroes).concat(ARMY.RO.warriors)) units[k] = [UNITS[k].pts, ARMY.RO.heroes[k] || '', UNITS[k].opts.filter(x => (!x.onlyIn || x.onlyIn.includes('RO')) && !x.withHero).map(x => x.id + x.pts).sort().join()].join('|');
    const guard = h => { const wbs = h === 'theoden' ? [w(h, full[h])] : [T, w(h, full[h])]; wbs[wbs.length - 1].f = [{ uid: 'rohan_guard', opt: 'hts', n: 1 }]; return !errs(...wbs); };
    return { units, bare: errs(w('theoden', [])), none: errs(w('cap_rohan', ['horse'])), short: errs(T, ...Object.keys(full).slice(1).map(h => w(h, []))), good: errs(...Object.keys(full).map(h => w(h, full[h]))), guard: Object.keys(full).filter(guard).sort() };
  });
  expect(r).toEqual({
    units: { theoden: '75|legend|heavy5,sh5,snow25', aragorn_strider: '160|valour|arm5,brego20', legolas: '100|valour|arm5,cloak5,horse20', gamling: '55|fortitude|horse20,standard40', cap_rohan: '45|fortitude|heavy5,horse20,sh5',
      rider_rohan: '14||banner25,ts2', rohan_guard: '11||horse5,hts7' },
    bare: 3, none: 1, short: 6, good: 0, guard: ['gamling', 'theoden']
  });
});

test('Fearless; +1 Strength on a charge for all Cavalry, Aragorn too; the horn gives Cavalry Terror for one turn', async ({ app }) => {
  const { page } = app;
  await start(page);
  const look = () => page.evaluate(() => { const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), t = ['aragorn_strider', 'rider_rohan'].map(u => !!ENGINE.flag(g(u), 'terror')); return t; });
  const r = await page.evaluate(() => { const G = ENGINE.G, g = u => G.models.find(m => m.uid === u); return ['aragorn_strider', 'rider_rohan'].map(u => { const m = g(u), a = ENGINE.S(m).s; m.st.charged = 1; const b = ENGINE.S(m).s; m.st.charged = 0; return [ENGINE.courageAuto(m, 'broken'), b - a]; }); });
  expect(r).toEqual([['Fearless', 1], ['Fearless', 1]]);
  expect(await look()).toEqual([false, false]);
  const horn = async v => { const p = page.evaluate(() => ENGINE.deepHorn()); await page.locator(`#box [data-v="${v}"]`).click(); await p; };
  await horn('n'); expect(await look()).toEqual([false, false]);
  await horn('y'); expect(await look()).toEqual([true, true]);
  expect(await page.evaluate(async () => { const G = ENGINE.G, r = G.models.find(m => m.uid === 'rider_rohan'); r.mount = null; const foot = !!ENGINE.flag(r, 'terror'); G.turn++; await ENGINE.deepHorn(); return [foot, !!ENGINE.flag(G.models.find(m => m.uid === 'aragorn_strider'), 'terror')]; })).toEqual([false, false]);   // on foot: no; next turn: over, and not asked again
});

test('Cavalry that Moves must Charge if able; on foot or out of reach it is free', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, m = G.models.find(m => m.uid === 'rider_rohan'), o = G.models.find(m => m.uid === 'orc_w'); m.x = 0; m.z = 15; o.x = 0; o.z = 8; G.ver++;
    const near = ENGINE.forcedCharges(m).map(e => e.id === o.id); o.z = -15; G.ver++; const far = ENGINE.forcedCharges(m).length; o.z = 8; m.mount = null; G.ver++;
    return { near, far, foot: ENGINE.forcedCharges(m).length };
  });
  expect(r).toEqual({ near: [true], far: 0, foot: 0 });
});

for (const charged of [1, 0]) test(`a Rider that ${charged ? 'Charged re-rolls his 1s' : 'did not Charge keeps his 1'} in the Duel Roll`, async ({ app }) => {
  const { page } = app;
  await start(page);
  await dice(page, ...(charged ? [1, 2, 3, 6] : [1, 3]), 1, 1, 1, 1);   // the Rider, the orc, then the re-roll
  const r = await page.evaluate(async charged => {
    const G = ENGINE.G, m = G.models.find(m => m.uid === 'rider_rohan'), o = G.models.find(m => m.uid === 'orc_w'); m.x = 0; m.z = 15; o.x = 0; o.z = 15 - m.r - o.r - .01; m.st.charged = charged;
    G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(m.id));
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; return { good: window.__duelDice.good.map(d => d.v), lost: f.lost };
  }, charged);
  expect(r).toEqual(charged ? { good: [6, 2], lost: 'evil' } : { good: [1], lost: 'good' });
});
