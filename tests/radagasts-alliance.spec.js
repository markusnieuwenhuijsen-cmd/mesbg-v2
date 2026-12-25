// Radagast's Alliance as Tabletop Admiral lists it: Radagast, his Great Eagle and the army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const start = async (page, opts = ['eagle']) => {
  await startSmall(page, { sides: {
    good: { key: 'RA', gen: 'Radagast the Brown', warbands: [{ hero: 'radagast', opts, f: [{ uid: 'great_eagle', opt: '', n: 1 }] }, { hero: 'beorn', opts: [], f: [] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } } });
  await page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -20 + i * 5; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });
};

test('units, profile, options and composition', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const u = UNITS.radagast, w = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, n]) => ({ uid, opt: '', n })) }), chk = (...good) => WTB.check('good', { good }, { good: 'RA' }, 900);
    return { rad: [u.pts, u.stats.join(), u.mwf.join(), u.opts.map(o => o.id + o.pts).join()], powers: u.powers.map(p => p.join(':')).join(' '), heroes: ARMY.RA.heroes, warriors: ARMY.RA.warriors,
      gen: chk(w('gwaihir'), w('radagast')).gen, none: chk(w('gwaihir')).err.length, young: chk(w('radagast', [['fledgeling', 1]])).err.length, both: chk(w('radagast', [['fledgeling', 1]]), w('beorn', [['great_eagle', 1]])).err };
  });
  expect(r).toEqual({ rad: [145, '6,5,4,4,5,2,3,3,4', '3,6,3', 'eagle55'], powers: 'panic:12:3 terrifying:0:3 renew:12:4 transfix:12:4 dismay:0:5 naturesWrath:3:5 vines:0:5',
    heroes: { radagast: 'legend', gwaihir: 'valour', beorn: 'valour' }, warriors: ['great_eagle', 'fledgeling'], gen: 'Radagast the Brown', none: 1, young: 1, both: [] });
});

for (const eagle of [true, false]) test(`${eagle ? 'the Great Eagle replaces' : 'on foot he keeps'} the Staff of Power`, async ({ app }) => {
  const { page } = app; await start(page, eagle ? ['eagle'] : []);
  const r = await page.evaluate(() => { const m = ENGINE.G.models.find(m => m.uid === 'radagast'), s = ENGINE.S(m), a = s.s; m.st.charged = 1; const f = k => !!ENGINE.flag(m, k);
    return { staff: m.staff, type: ENGINE.mType ? ENGINE.mType(m) : null, prof: [s.mv, s.f, a, s.a], charge: ENGINE.S(m).s, fl: ['fly', 'terror', 'monstrousCharge'].map(f), r: m.r }; });
  expect(r).toMatchObject(eagle ? { staff: 0, prof: [12, 7, 6, 2], charge: 7, fl: [true, true, true], r: 1.2 } : { staff: 1, prof: [6, 5, 4, 2], charge: 4, fl: [false, false, false], r: .5 });
});

test('The Eagles are Coming!; Master of Birds: sees everything, and Eagles within 12" are Resistant to Magic', async ({ app }) => {
  const { page } = app; await start(page, []);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), rd = g('radagast'), e = g('great_eagle'), o = g('orc_w'), b = g('beorn');
    const a = ENGINE.S(e).s; e.st.charged = 1; const c = ENGINE.S(e).s; b.st.charged = 1;
    rd.x = 0; rd.z = 0; e.x = 10; e.z = 0; G.ver++; const near = !!ENGINE.flag(e, 'resistMagic'); e.x = 20; G.ver++;
    return { str: [a, c, ENGINE.S(b).s], near, far: !!ENGINE.flag(e, 'resistMagic'), sees: [[0, -20], [15, 15], [-20, 8], [20, -18]].every(([x, z]) => { o.x = x; o.z = z; G.ver++; return ENGINE.canSee(rd, o); }) };
  });
  expect(r).toEqual({ str: [6, 7, 5], near: true, far: false, sees: true });
});

for (const resisted of [false, true]) test(`Nature’s Wrath ${resisted ? 'resisted by one target harms nobody' : 'knocks every enemy within 3" Prone'}`, async ({ app }) => {
  const { page } = app; await start(page, []); await dice(page, 5, ...(resisted ? [6] : []));
  const r = await page.evaluate(async resisted => {
    const G = ENGINE.G, rd = G.models.find(m => m.uid === 'radagast'), cap = G.models.find(m => m.uid === 'orc_cap'), os = G.models.filter(m => m.uid === 'orc_w');
    rd.x = 0; rd.z = 0; os[0].x = 3; os[0].z = 0; cap.x = -3; cap.z = 0; os[1].x = 0; os[1].z = 9; cap.W = resisted ? 1 : 0; rd.M = 0; G.cur = rd.id; rd.st.act = 1; G.ver++;
    G.ctrl.evil = 'ai'; const ai = AI.resist; AI.resist = () => 1; await ENGINE.castResolve(rd, 'naturesWrath', 5, 1, rd); AI.resist = ai; G.ctrl.evil = 'human';
    return [os[0].prone, cap.prone, os[1].prone];
  }, resisted);
  expect(r).toEqual(resisted ? [0, 0, 0] : [1, 1, 0]);
  expect(await diceLeft(page)).toBe(0);
});

test('Sebastian adds a Duel dice and a Strength 1 Strike', async ({ app }) => {
  const { page } = app; await start(page, []);
  // Duel: Radagast 2, 3, Sebastian 6; the orc 4. Strikes: Radagast 1, 1 (no Might), Sebastian 6
  await dice(page, 2, 3, 6, 4, 1, 1, 6, 6, 6, 6);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, m = G.models.find(m => m.uid === 'radagast'), o = G.models.find(m => m.uid === 'orc_w'); m.x = 0; m.z = 15; o.x = 0; o.z = 15 - m.r - o.r - .01; m.M = 0; window.__wounds = [];
    G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(m.id));
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; return { lost: f.lost, dice: window.__duelDice.good.map(d => d.v), str: window.__wounds.map(w => w.str) };
  });
  expect(r).toEqual({ lost: 'evil', dice: [2, 3, 6], str: [4, 4, 1] });
});

for (const [what, roll, stays] of [['passes', [2, 2], true], ['fails', [1, 2], false]]) test(`Radagast is slain and his Great Eagle ${what} its Courage Test`, async ({ app }) => {
  const { page } = app; await start(page); await dice(page, ...roll);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, m = G.models.find(m => m.uid === 'radagast'), n = G.models.length; m.w = 1; m.F = 0; m.mount.w = 2; m.x = 0; m.z = 15; G.ver++;
    await ENGINE.wound(m, 'rider', G.models.find(o => o.uid === 'orc_w'), []); const e = G.models[n];
    return { dead: !m.alive, eagle: e ? [e.uid, e.w, e.x, e.z] : null };
  });
  expect(r).toEqual({ dead: true, eagle: stays ? ['great_eagle', 2, 0, 15] : null });
});

test('Radagast Dismounts: his Great Eagle stays without a Courage Test and has finished moving', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, m = G.models.find(m => m.uid === 'radagast'), n = G.models.length; m.x = 0; m.z = 15; G.ver++;
    await ENGINE.doDismount(m, 0, 10); const e = G.models[n];
    return { foot: !m.mount && m.r === .5, apart: Math.hypot(m.x - e.x, m.z - e.z) >= m.r + e.r - .001, at: [e.x, e.z], done: !!ENGINE.canActivate(e), uid: e.uid };
  });
  expect(r).toEqual({ foot: true, apart: true, at: [0, 15], done: true, uid: 'great_eagle' });
  expect(await diceLeft(page)).toBe(1);
});

for (const kills of [true, false]) test(`Beorn’s Fury: ${kills ? 'he killed his foe, so' : 'his foe lives, so no'} free Heroic Move next turn`, async ({ app }) => {
  const { page } = app; await start(page);
  await dice(page, 6, 6, 6, 1, ...(kills ? [6] : [1, 1, 1]), 1, 1, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, b = G.models.find(m => m.uid === 'beorn'), o = G.models.find(m => m.uid === 'orc_w'); b.x = 0; b.z = 15; o.x = 0; o.z = 15 - b.r - o.r - .01; b.M = 0;
    G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(b.id));
    G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human';
    const cost = () => ENGINE.heroicCost(b, 'Heroic Move'); o.x = 20; G.fights = []; G.phase = 'move'; G.ver++; const now = cost(); G.turn++; const next = [cost(), ENGINE.canDeclare(b, 'Heroic Move', 'move')]; G.turn++; return { dead: !o.alive, now, next, later: cost() };
  });
  expect(r).toEqual({ dead: kills, now: 1, next: kills ? [0, true] : [1, false], later: 1 });
});
