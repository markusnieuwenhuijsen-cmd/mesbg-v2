// Road to Helm's Deep as Tabletop Admiral lists it: units, compulsory wargear, Gimli on Legolas' horse and "Back on your horses". Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = good => ({
  good: { key: 'RH', gen: 'Théoden, King of Rohan', warbands: good },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
});
const THEODEN = wb('theoden', ['snow2'], [{ uid: 'rider_rohan', opt: '', n: 2 }]), PAIR = [wb('legolas', ['horse']), wb('gimli', [], [{ uid: 'rider_rohan', opt: '', n: 1 }])];
const start = async (page, warbands) => {
  await startSmall(page, { sides: sides(warbands) });
  await page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });
};

test('units, Heroic tiers, options and compulsory wargear', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const units = {}, w = (hero, opts, f = []) => ({ hero, opts, f }), errs = (...good) => WTB.check('good', { good }, { good: 'RH' }, 900).err.length, T = w('theoden', ['snow2']);
    for (const k of Object.keys(ARMY.RH.heroes).concat(ARMY.RH.warriors)) units[k] = [UNITS[k].pts, ARMY.RH.heroes[k] || '', UNITS[k].opts.filter(x => (!x.onlyIn || x.onlyIn.includes('RH')) && !x.withHero).map(x => x.id + x.pts).sort().join()].join('|');
    const guard = h => { const wbs = h === 'theoden' ? [w('theoden', ['snow2'])] : [T, w(h, { aragorn_strider: ['bow', 'brego'], legolas: ['horse'], gamling: ['horse'], cap_rohan: ['horse'] }[h] || [])]; wbs[wbs.length - 1].f = [{ uid: 'rohan_guard', opt: 'horse', n: 1 }]; return !errs(...wbs); };
    return { units, bare: errs(w('theoden', [])), none: errs(w('hama', [])), short: errs(T, w('aragorn_strider', []), w('legolas', []), w('gamling', []), w('cap_rohan', [])),
      good: errs(T, w('aragorn_strider', ['bow', 'brego']), w('legolas', ['horse']), w('gamling', ['horse']), w('cap_rohan', ['horse'])),
      guard: Object.keys(ARMY.RH.heroes).filter(guard).sort(), onFoot: ['rohan_outrider', 'rohan_guard'].map(uid => errs(w('theoden', ['snow2'], [{ uid, opt: '', n: 1 }]))) };
  });
  expect(r).toEqual({
    units: { theoden: '75|legend|snow220', aragorn_strider: '160|valour|bow5,brego20,cloak5', legolas: '100|valour|cloak5,horse20', gimli: '100|valour|cloak5', gamling: '55|fortitude|horse20', hama: '60|fortitude|',
      cap_rohan: '45|fortitude|heavy5,horse20,sh5', rohan_outrider: '8||horse5', rider_rohan: '14||banner25,ts2', rohan_guard: '11||horse5,hts7' },
    bare: 1, none: 1, short: 5, good: 0, guard: ['gamling', 'hama', 'theoden'], onFoot: [1, 1]
  });
});

test('Gimli starts on Legolas’ horse: 3 Attacks and his Might, Will and Fate, a model of his own, no Resistant to Magic', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, ...PAIR]);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), l = g('legolas'), gi = g('gimli');
    return { a: ENGINE.S(l).a, mwf: [l.M, l.W, l.F], magic: !!ENGINE.flag(l, 'resistMagic'), start: G.sides.good.start, models: G.models.filter(m => m.side === 'good').length, onTable: !!gi.alive, casualties: ENGINE.casualties('good'), wb: G.models.filter(m => m.side === 'good' && m.wb === l.wb).length };
  });
  expect(r).toEqual({ a: 3, mwf: [6, 4, 6], magic: false, start: 6, models: 6, onTable: false, casualties: 0, wb: 3 });
});

test('Gimli gets down during Legolas’ Move: he may Activate once Legolas has finished, with what is left of his points', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, ...PAIR]);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), l = g('legolas'), gi = g('gimli'); l.x = 0; l.z = 15; l.M -= 1; G.ver++;
    return new Promise(res => { G.cur = l.id; l.st.act = 1; ENGINE.passengerOff(l); gi.st.after = l.id;
      const wait = ENGINE.canActivate(gi); l.st.act = 2; res({ wait, then: ENGINE.canActivate(gi) || null, alive: !!gi.alive, M: [l.M, gi.M], a: ENGINE.S(l).a, d: ENGINE.S(gi).d, near: Math.hypot(gi.x - l.x, gi.z - l.z) < 3 }); });
  });
  expect(r).toEqual({ wait: 'may Activate once Legolas Greenleaf has finished', then: null, alive: true, M: [3, 2], a: 2, d: 8, near: true });
});

test('the button puts Gimli down and he waits for Legolas', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, ...PAIR]);
  await page.evaluate(() => { const G = ENGINE.G, l = G.models.find(m => m.uid === 'legolas'); l.x = 0; l.z = 15; G.ver++; ENGINE.select(l.id); });
  await page.dispatchEvent('#card button[data-act="passoff"]', 'click');
  expect(await page.evaluate(() => { const gi = ENGINE.G.models.find(m => m.uid === 'gimli'); return [!!gi.alive, gi.st.after === ENGINE.G.models.find(m => m.uid === 'legolas').id, gi.st.act || 0]; })).toEqual([true, true, 0]);
});

test('Legolas cannot use Gimli’s Might for a shot, but can in a Fight', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, ...PAIR]);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, l = G.models.find(m => m.uid === 'legolas'), out = []; G.ctrl.good = 'ai'; AI.might = () => true;
    l.M = 4;   // one of his own is spent... of 3 and 3: Gimli's 3 are spent first, so 1 of Gimli's is left
    G.phase = 'shoot'; out.push(await ENGINE.askMight(l, 1, 4, 'To Hit roll'), l.M, ENGINE.passLeft(l, 'M'));
    out.push(await ENGINE.askMight(l, 3, 4, 'To Hit roll'), l.M);
    G.phase = 'fight'; out.push(await ENGINE.askMight(l, 3, 4, 'To Wound roll'), l.M); G.ctrl.good = 'human'; return out;
  });
  // own 3 and Gimli's 1: the first shot takes all his own Might, the next cannot use Gimli's, the Fight can
  expect(r).toEqual([4, 1, 1, 3, 1, 4, 0]);
});

test('Gimli slain in the saddle is a casualty and a slain Hero; Legolas goes on with 2 Attacks', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, ...PAIR]);
  await dice(page, 6, 1, 1, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, l = G.models.find(m => m.uid === 'legolas'), o = G.models.find(m => m.uid === 'orc_w'); l.x = 0; l.z = 10; l.pass.w = 1; G.ver++;
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.woundRoll({ src: o, str: 5, tgt: l, part: 'pass', groups: [], label: 'x', noMight: 1 }); G.ctrl.good = G.ctrl.evil = 'human';
    const gi = G.models.find(m => m.uid === 'gimli'); return { gimli: [gi.alive, gi.reserve], F: l.F, a: ENGINE.S(l).a, casualties: ENGINE.casualties('good') };
  });
  expect(r.gimli).toEqual([0, 0]); expect(r).toMatchObject({ F: 3, a: 2, casualties: 1 });
  expect(await diceLeft(page)).toBe(0);
});

test('“Back on your horses”: Háma takes the horse of a Rider in base contact, not of an Engaged one; Gimli may not', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, wb('hama'), wb('gimli')]);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), h = g('hama'), gi = g('gimli'), rd = g('rider_rohan'), o = g('orc_w');
    h.x = 0; h.z = 15; rd.x = 0; rd.z = 15 - h.r - rd.r - .005; gi.x = 0; gi.z = rd.z - rd.r - gi.r - .005; G.ver++;
    const before = ENGINE.horseOffers(h).length; h.st.moved = gi.st.moved = 3; const after = ENGINE.horseOffers(h).length, gimli = ENGINE.horseOffers(gi).length;
    o.x = rd.r + o.r + .005; o.z = rd.z; G.ver++; const busy = ENGINE.horseOffers(h).length; o.z = -44; G.ver++;
    const a = [h.x, h.z], b = [rd.x, rd.z]; ENGINE.takeHorse(h, rd);
    return { before, after, gimli, busy, swapped: h.x === b[0] && h.z === b[1] && rd.x === a[0] && rd.z === a[1], horse: h.mount && h.mount.key, bases: [h.r, rd.r], rider: !!rd.mount };
  });
  expect(r).toEqual({ before: 0, after: 1, gimli: 0, busy: 0, swapped: true, horse: 'horse', bases: [.8, .5], rider: false });
});

test('“Back on your horses”: the button on the card makes the swap', async ({ app }) => {
  const { page, errors } = app;
  await start(page, [THEODEN, wb('hama')]);
  await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), h = g('hama'), rd = g('rider_rohan');
    h.x = 0; h.z = 15; rd.x = 0; rd.z = 15 - h.r - rd.r - .005; h.st.moved = 3; G.phase = 'move'; G.active = 'good'; G.cur = h.id; G.ver++; ENGINE.select(h.id); ENGINE.refresh();
  });
  await page.evaluate(() => document.querySelector('#card [data-act^="gethorse:"]').click());
  expect(await page.evaluate(() => { const g = u => ENGINE.G.models.find(m => m.uid === u); return [!!g('hama').mount, !!g('rider_rohan').mount]; })).toEqual([true, false]);
  expect(errors).toEqual([]);
});
