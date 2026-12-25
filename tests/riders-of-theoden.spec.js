// Riders of Théoden as Tabletop Admiral lists it: units, compulsory wargear, the army rules, and Merry as a Passenger on Éowyn's horse. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = good => ({
  good: { key: 'RT', gen: 'Théoden, King of Rohan', warbands: good },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
});
const THEODEN = wb('theoden', ['snow', 'heavy', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 2 }]), EOWYN = wb('eowyn', ['horse', 'arm', 'merry']);
const clear = page => page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });
const start = async (page, warbands = [THEODEN, EOWYN]) => { await startSmall(page, { sides: sides(warbands) }); await clear(page); };

test('units, Heroic tiers, options and compulsory wargear', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const units = {};
    for (const k of Object.keys(ARMY.RT.heroes).concat(ARMY.RT.warriors)) units[k] = [UNITS[k].pts, ARMY.RT.heroes[k] || '', UNITS[k].opts.filter(x => (!x.onlyIn || x.onlyIn.includes('RT')) && !x.withHero).map(x => x.id).sort().join()].join('|');
    const w = (hero, opts, f = []) => ({ hero, opts, f }), errs = (...good) => WTB.check('good', { good }, { good: 'RT' }, 900).err.length, full = w('theoden', ['snow', 'heavy', 'sh']);
    const c = WTB.check('good', { good: [w('theoden', ['snow', 'heavy', 'sh'], [{ uid: 'rider_rohan', opt: '', n: 12 }])] }, { good: 'RT' }, 700);
    return { units, bare: errs(w('theoden', [])), none: errs(w('elfhelm', [])), short: errs(full, w('eowyn', []), w('gamling', []), w('cap_rohan', []), w('eomer', [])),
      good: errs(full, w('eowyn', ['horse', 'arm', 'merry']), w('gamling', ['horse']), w('cap_rohan', ['horse']), w('eomer', ['ffa', 'sh'])), bows: c.bows };
  });
  expect(r).toEqual({
    units: { theoden: '75|legend|heavy,sh,snow', eomer: '110|valour|ffa,sh,ts', eowyn: '60|fortitude|arm,horse,merry,sh,ts', deorwine: expect.stringContaining('|fortitude|'), elfhelm: expect.stringContaining('|fortitude|'),
      gamling: expect.stringContaining('55|fortitude|'), cap_rohan: '45|fortitude|heavy,horse,sh', rider_rohan: '14||banner,ts', rohan_guard: '11||horse,hts' },
    bare: 3, none: 1, short: 7, good: 0, bows: 0
  });
});

test('the Rohan Royal Guard are always mounted and only join four of the Heroes', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const base = { theoden: ['snow', 'heavy', 'sh'], eomer: ['ffa', 'sh'], eowyn: ['horse', 'arm', 'merry'], gamling: ['horse'], cap_rohan: ['horse'] };
    const ok = (h, opt) => { const wbs = [{ hero: 'theoden', opts: base.theoden, f: [] }]; if (h !== 'theoden') wbs.push({ hero: h, opts: base[h] || [], f: [] }); wbs[wbs.length - 1].f = [{ uid: 'rohan_guard', opt, n: 1 }]; return !WTB.check('good', { good: wbs }, { good: 'RT' }, 900).err.length; };
    return { heroes: Object.keys(ARMY.RT.heroes).filter(h => ok(h, 'horse')).sort(), gear: ['', 'ts', 'horse', 'hts'].filter(o => ok('theoden', o)) };
  });
  expect(r).toEqual({ heroes: ['deorwine', 'eomer', 'gamling', 'theoden'], gear: ['horse', 'hts'] });
});

test('while Merry rides along, Éowyn has 3 Attacks, is Resistant to Magic and may spend his Might, Will and Fate', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'), look = () => [ENGINE.S(e).a, ENGINE.flag(e, 'resistMagic') ? 1 : 0, e.M, e.W, e.F, G.models.filter(m => m.uid === 'merry').length];
    const riding = look(); e.M -= 1; e.F -= 1;   // the first points she spends are Merry's
    const n = ENGINE.passengerOff(e);
    return { riding, apart: look(), merry: [n.M, n.W, n.F, n.w, ENGINE.S(n).d], casualties: ENGINE.casualties('good') };
  });
  expect(r).toEqual({ riding: [3, 1, 3, 3, 5, 0], apart: [2, 0, 2, 2, 3, 1], merry: [0, 1, 1, 2, 5], casualties: 0 });
});

test('when Éowyn Dismounts, Merry gets down too, next to her, and can Move no further', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'); e.x = 0; e.z = 10; G.ver++;
    await ENGINE.doDismount(e, 3, 10);
    const n = G.models.find(m => m.uid === 'merry');
    return { horse: !!(e.mount && e.mount.alive), act: n.st.act, near: Math.hypot(n.x - e.x, n.z - e.z) < 4, overlap: Math.hypot(n.x - e.x, n.z - e.z) < n.r + e.r - 1e-6 };
  });
  expect(r).toEqual({ horse: false, act: 2, near: true, overlap: false });
});

test('when the horse is slain, Éowyn and Merry each take a Thrown Rider Test', async ({ app }) => {
  const { page } = app;
  await start(page);
  // a Wound on the horse, Horse Lord fails (1); Éowyn (Expert Rider) rolls a 6 and lands on her feet, Merry a 1: he falls and takes a Strength 3 hit, which needs a 5
  await dice(page, 6, 1, 6, 1, 4);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'), o = G.models.find(m => m.uid === 'orc_w'); e.x = 0; e.z = 10; e.F = 0; G.ver++;   // no Fate left to save the horse
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.woundRoll({ src: o, str: 3, tgt: e, part: 'mount', groups: [], label: 'x', noMight: 1 }); G.ctrl.good = G.ctrl.evil = 'human';
    const n = G.models.find(m => m.uid === 'merry');
    return { horse: !!(e.mount && e.mount.alive), eowynProne: !!e.prone, merryProne: !!(n && n.prone), merryW: n && n.w };
  });
  expect(r).toEqual({ horse: false, eowynProne: false, merryProne: true, merryW: 2 });
  expect(await diceLeft(page)).toBe(0);
});

test('when Éowyn is slain in the saddle, Merry is thrown and fights on; slain himself, he counts as a casualty', async ({ app }) => {
  const { page } = app;
  await start(page);
  await dice(page, 6, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'), o = G.models.find(m => m.uid === 'orc_w'); e.x = 0; e.z = 10; e.w = 1; e.F = 0; G.ver++;
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.woundRoll({ src: o, str: 3, tgt: e, part: 'rider', groups: [], label: 'x', noMight: 1 }); G.ctrl.good = G.ctrl.evil = 'human';
    const n = G.models.find(m => m.uid === 'merry');
    return { eowyn: !!e.alive, merry: !!(n && n.alive), prone: !!(n && n.prone), casualties: ENGINE.casualties('good') };
  });
  expect(r).toEqual({ eowyn: false, merry: true, prone: false, casualties: 1 });
  expect(await diceLeft(page)).toBe(0);
  await start(page);
  await dice(page, 6, 1, 1, 6, 1, 1);
  const s = await page.evaluate(async () => {
    const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'), o = G.models.find(m => m.uid === 'orc_w'); e.x = 0; e.z = 10; e.pass.w = 1; G.ver++;
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.woundRoll({ src: o, str: 3, tgt: e, part: 'pass', groups: [], label: 'x', noMight: 1 }); G.ctrl.good = G.ctrl.evil = 'human';
    return { eowyn: [e.w, e.F], pass: !!e.pass, attacks: ENGINE.S(e).a, casualties: ENGINE.casualties('good'), models: G.models.filter(m => m.uid === 'merry').length };
  });
  expect(s).toEqual({ eowyn: [2, 3], pass: false, attacks: 2, casualties: 1, models: 0 });   // both his Fate Points failed; hers are untouched
});

test('“Forth Eorlingas!” and “Ride for ruin”: Riders near Théoden are Dominant (2) and charge at +1 Strength', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), t = g('theoden'), a = g('rider_rohan'); t.x = 0; t.z = 10; a.x = 4; a.z = 10; G.ver++;
    const near = ENGINE.dominance(a); a.x = 20; G.ver++; const far = ENGINE.dominance(a);
    const s0 = ENGINE.S(a).s; a.st.charged = 1; const s1 = ENGINE.S(a).s;
    return { near, far, merry: ENGINE.dominance(g('eowyn')), charge: s1 - s0 };
  });
  expect(r).toEqual({ near: 2, far: 1, merry: 2, charge: 1 });
});

test('“Death!”: once per game the Rohan Heroes within 12" may declare a free Heroic Combat or Heroic Strike', async ({ app }) => {
  const { page } = app;
  await start(page, [THEODEN, wb('elfhelm')]);
  await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), t = g('theoden'), e = g('elfhelm'), [a, b] = G.models.filter(m => m.uid === 'orc_w');
    t.x = 0; t.z = 10; a.x = 0; a.z = 10 - t.r - a.r - .01; e.x = 6; e.z = 10; b.x = 6; b.z = 10 - e.r - b.r - .01; t.M = e.M = 0; G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats();
  });
  const can = () => page.evaluate(() => ['theoden', 'elfhelm'].map(u => { const m = ENGINE.G.models.find(o => o.uid === u); return ['Heroic Combat', 'Heroic Strike'].map(h => ENGINE.canDeclare(m, h, 'fight')); }));
  const cry = async v => { const p = page.evaluate(() => ENGINE.deathCry()); await page.locator(`#box [data-v="${v}"]`).click(); await p; };
  expect(await can()).toEqual([[false, false], [false, false]]);
  await cry('n'); expect(await can()).toEqual([[false, false], [false, false]]);
  await cry('y'); const after = await can();
  expect(after.map(r => r[0])).toEqual([true, true]);
  // once per game: the second time nothing is asked
  await page.evaluate(() => ENGINE.deathCry());
});

test('a shot that would hit Éowyn hits Merry on a 1-3', async ({ app }) => {
  const { page } = app;
  for (const [roll, hit] of [[3, 'pass'], [4, 'rider']]) {
    await start(page);
    // hit, the rider rather than the horse, rider or Passenger, no Wound
    await dice(page, 6, 6, roll, 1);
    const part = await page.evaluate(async () => {
      const G = ENGINE.G, e = G.models.find(m => m.uid === 'eowyn'), o = G.models.find(m => m.uid === 'orc_w'); e.x = 0; e.z = 12; o.x = 0; o.z = 0; o.gear.missile = 'orcbow'; G.phase = 'shoot'; G.active = 'evil'; G.ver++;
      const seen = []; const push = G.log.unshift; G.log.unshift = function (...a) { seen.push(JSON.stringify(a)); return push.apply(this, a); };
      window.__wounds = []; await ENGINE.doShoot(o, e); G.log.unshift = push; return seen.join(' ');
    });
    expect(part.includes('the shot hits Meriadoc')).toBe(hit === 'pass');
    expect(part.includes('the shot hits the rider')).toBe(hit === 'rider');
  }
});
