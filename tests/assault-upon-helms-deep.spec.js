// Assault Upon Helm's Deep as Tabletop Admiral lists it: the list, the Isengard Assault Ballista with its crew, the Demolition Team with its Demolition Charge
// and the army rules. The Captain, Warrior and Berserker are tested with the Muster of Isengard. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [], [one('w_mt', '', 6), one('rider_rohan', '', 1)])] };
const AUH = { key: 'AUH', gen: 'Uruk-hai Captain', warbands: [wb('uruk_captain', [], [one('demo_team'), one('demo_team'), one('uruk_warrior', 'sh', 2)]), wb('uruk_captain'), wb('isengard_ballista')] };
/* everyone far apart; at() puts one model on its spot. c0 is the Charge of the first team, a0 and b0 its Warriors, t0 the Berserker with the torch */
const start = async (page, o = {}) => {
  await startSmall(page, { sides: { good: o.good || MEN, evil: AUH }, map: o.map });
  await page.evaluate(() => {
    const G = ENGINE.G;
    G.models.forEach((m, i) => { m.x = -21 + (i % 14) * 3; m.z = (m.side === 'good' ? 60 : -60) + Math.floor(i / 14) * 3; m.st = {}; }); G.active = G.priority = 'evil'; G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m = typeof m === 'string' ? g(m) : m; m.x = x; m.z = z; G.ver++; return m; };
    window.gun = g('uruk_ballista'); window.vet = g('isengard_ballista'); window.crew = [g('uruk_siege_crew'), g('uruk_siege_crew', 1)];
    [window.c0, window.c1] = G.models.filter(m => m.uid === 'demo_charge');
    [window.a0, window.b0, window.t0] = G.models.filter(m => m.demo === c0.id);
    // the first team round its Charge at (0, 0): carriers left and right, the torch behind it
    window.team = () => { at(c0, 0, 0); at(a0, -1.02, 0); at(b0, 1.02, 0); at(t0, 0, -1.02); };
    window.fightPhase = async () => { G.phase = 'fight'; G.fights = []; ENGINE.pairCombats(); return ENGINE.demolitions(); };
    window.answer = async v => { for (let i = 0; i < 200; i++) { const b = document.querySelector(`#modal:not([hidden]) [data-v="${v}"]`); if (b) { b.click(); return true; } await new Promise(r => setTimeout(r, 10)); } return false; };
    window.xz = m => [m.x, m.z].map(v => Math.round(v * 100) / 100);
  });
};

test('the list, the Heroic tiers and the profiles of its own units', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.AUH, p = k => { const u = UNITS[k]; return [u.name, u.pts, u.stats.join(), (u.mwf || []).join(), u.kw.join(' '), u.rules.join()].join('|'); };
    return { heroes: A.heroes, warriors: A.warriors, breakAt: A.breakAt, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'AUH').map(l => l.name), units: ['isengard_ballista', 'uruk_ballista', 'uruk_siege_crew', 'demo_team', 'demo_charge'].map(p),
      siege: UNITS.isengard_ballista.siege, engine: UNITS.uruk_ballista.engine, team: UNITS.demo_team.team, same: ['demo_warrior', 'demo_berserker'].map((k, i) => UNITS[k].stats.join() === UNITS[['uruk_warrior', 'uruk_berserker'][i]].stats.join()),
      torch: [!!UNITS.demo_warrior.flags.torch, !!UNITS.demo_berserker.flags.torch],
      told: Object.keys(A.heroes).concat(A.warriors, 'uruk_ballista', 'demo_berserker', 'demo_charge').flatMap(k => UNITS[k].rules.filter(x => !RULE_TEXT[x])).filter(x => !/Throw Stones/.test(x)) };
  });
  expect(r.heroes).toEqual({ uruk_captain: 'fortitude', uruk_shaman: 'minor', isengard_ballista: 'minor' });
  expect(r.warriors).toEqual(['uruk_warrior', 'uruk_berserker', 'demo_team', 'troll']);
  expect(r.breakAt).toBe(.66);
  expect(r.open).toEqual(['Assault Upon Helm’s Deep']);
  expect(r.units).toEqual([
    'Uruk-hai Siege Veteran|75|6,4,4,4,5,1,1,7,7|1,1,1|Uruk-hai Isengard Infantry|Siege Veteran',
    'Isengard Assault Ballista|0|0,0,0,9,10,0,4,0,0||Siege Engine Isengard|Siege Engine (Large),Direct Shot,Accurate,Piercing Shot (Isengard),Raise the Ladders!',
    'Uruk-hai Crew|0|6,4,4,4,5,1,1,7,7||Uruk-hai Isengard Infantry|',
    'Uruk-hai Demolition Team|80|6,4,4,4,5,1,1,7,7||Uruk-hai Isengard Infantry|Moving the Charge,Detonating the Charge,Attacking the Charge',
    'Demolition Charge|0|0,0,0,6,7,0,3,0,0||Heavy Object Isengard|Moving the Charge,Detonating the Charge,Attacking the Charge']);
  expect(r.siege.crew).toEqual([['uruk_siege_crew', 2]]);
  expect(r.engine).toMatchObject({ s: 9, min: 12, max: 60, large: 1, direct: 1, accurate: 1, piercing: 1 });
  expect(r.team).toEqual(['demo_warrior', 'demo_warrior', 'demo_berserker']);
  expect([r.same, r.torch, r.told]).toEqual([[true, true], [false, true], []]);
});

test('composition: an Uruk-hai Captain is always the General; a Demolition Team counts as three models', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, opts = [], f = []) => ({ hero, opts, f }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'AUH' }, 900);
    const p = WTB.check('evil', { evil: WTB.preset('AUH') }, { evil: 'AUH' }, 500), t = n => [{ uid: 'demo_team', opt: '', n }], full = c(w('uruk_shaman'), w('uruk_captain', [], t(4)));
    return { full: [full.err, full.pts, full.models, full.gen, full.bp], none: c(w('uruk_shaman')).err, five: c(w('uruk_captain', [], t(5))).err.length, gun: c(w('uruk_captain'), w('isengard_ballista', [], t(1))).err.length, preset: p.err, pts: p.pts };
  });
  expect(r.full).toEqual([[], 440, 14, 'Uruk-hai Captain', 9]);
  expect(r.none).toEqual(['Assault Upon Helm’s Deep must include an Uruk-hai Captain, who is always the General.']);
  expect([r.five, r.gun, r.preset]).toEqual([1, 1, []]);
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('Commander of the Uruk-hai: the General has 3 Attacks and 3 Wounds, another Captain does not; the Charges count for nothing', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const [a, b] = [g('uruk_captain'), g('uruk_captain', 1)], x = ENGINE;
    return { gen: [a.general, a.w, x.S(a).a, x.S(a).w], other: [b.w, x.S(b).a, x.S(b).w], start: x.G.sides.evil.start, engaged: x.engaged(c0), cz: x.hasCZ(c0), points: x.objPoints ? undefined : 0 };
  });
  expect(r).toMatchObject({ gen: [1, 3, 3, 3], other: [2, 2, 2], start: 13, engaged: false, cz: false });
});

test('the Break Point is 66%: Broken with 9 of the 13 models lost, not with 8', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const own = ENGINE.G.models.filter(m => m.side === 'evil' && !m.engine); own.slice(0, 8).forEach(m => { m.alive = 0; });
    const eight = ENGINE.brokenNow('evil'); own[8].alive = 0; return [eight, ENGINE.brokenNow('evil')];
  });
  expect(r).toEqual([false, true]);
});

test('deployment on every map: the Ballista in reach of its crew, each team round its Charge', async ({ app }) => {
  for (const map of await app.page.evaluate(() => MAP_ORDER)) {
    await startSmall(app.page, { sides: { good: MEN, evil: AUH }, map });
    const r = await app.page.evaluate(() => {
      const x = ENGINE, G = x.G; x.deployAuto(); const gun = G.models.find(m => m.uid === 'uruk_ballista');
      return { crew: G.models.filter(m => m.siegeOf === gun.id).map(m => x.edge(m, gun) <= .06), team: G.models.filter(m => m.demo != null).map(m => x.edge(m, G.models[m.demo]) <= .06), out: G.models.filter(m => m.side === 'evil' && !x.inZone('evil', m.x, m.z, m.r)).map(m => m.uid), edge: x.HALF - Math.abs(gun.z) + gun.r <= 6, bad: G.models.filter(m => m.side === 'evil' && x.blockedAt(m.x, m.z, m, 1)).map(m => m.uid) };
    });
    expect({ map, ...r }).toEqual({ map, crew: [true, true, true], team: Array(6).fill(true), out: [], edge: true, bad: [] });
  }
});

test.describe('the Isengard Assault Ballista', () => {
  /* one shot with the crew at the Ballista; the target stands at the given distance */
  const shoot = async (page, d, uid = 'w_mt') => {
    await start(page); await dice(page, ...d);
    const r = await page.evaluate(async uid => {
      const G = ENGINE.G; at(gun, 0, -18); gun.rot = 0; vet.M = 0;
      [90, -90, 180].forEach((deg, i) => { const a = deg * Math.PI / 180, R = gun.r + .52; at([vet, ...crew][i], Math.sin(a) * R, -18 + Math.cos(a) * R); });
      const t = at(uid, 0, 6); G.phase = 'shoot'; G.sh = { sub: 'normal' }; G.ver++;
      const info = ENGINE.siegeInfo(gun, t).err; await ENGINE.doSiegeShot(gun, t); return { info, alive: t.alive, prone: t.prone, z: Math.round(t.z * 100) / 100 };
    }, uid);
    return { ...r, left: await diceLeft(page) };
  };
  test('Break the Walls: a 1 To Hit and a 1 on the Scatter Table are re-rolled', async ({ app }) => {
    // To Hit 1, again 4; Scatter 1, again 6: Dead On; To Wound 3 (S9 against D6)
    expect(await shoot(app.page, [1, 4, 1, 6, 3])).toMatchObject({ info: '', alive: 0, left: 0 });
    expect(await shoot(app.page, [3])).toMatchObject({ alive: 1, left: 0 });   // a 3 misses and is not re-rolled
    expect(await shoot(app.page, [1, 1])).toMatchObject({ alive: 1, left: 0 });   // one re-roll, no more
  });
  test('Piercing Shot: who survives is flung back D6″ and lies Prone', async ({ app }) => {
    expect(await shoot(app.page, [4, 6, 2, 5])).toMatchObject({ alive: 1, prone: 1, z: 11, left: 0 });
  });
  test('a Large Siege Engine: two crew fire it, at 12″ to 60″', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G; at(gun, 0, -18); gun.rot = 0; at(vet, gun.r + .52, -18); G.phase = 'shoot'; G.sh = { sub: 'normal' };
      const oneMan = ENGINE.canShoot(gun); at(crew[0], -gun.r - .52, -18); const t = at('w_mt', 0, -6);
      return [oneMan, ENGINE.canShoot(gun), ENGINE.siegeInfo(gun, t).err];
    });
    expect(r).toEqual(['needs 2 crew in base contact who are not in a fight', '', 'too close (at least 12″)']);
  });
});

test.describe('Moving the Charge', () => {
  test('two who touch it carry it at their full Move, stay in contact with it and have finished', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE; team(); x.aimLug(a0, c0.id, b0.id); const aimed = [a0.st.lug, a0.st.lugMate], far = x.lugPlan(c0, [a0, b0], 0, 9).err;
      await x.clickAt(null, new THREE.Vector3(0, 0, 0), false); x.select(a0.id); await x.clickAt(null, new THREE.Vector3(0, 0, 5.5), false);
      return { aimed: aimed[0] === c0.id && aimed[1] === b0.id, far, at: xz(c0), touch: [a0, b0].map(m => x.edge(m, c0) <= .06), act: [a0.st.act, b0.st.act], moved: [a0, b0].every(m => m.st.moved > 4 && m.st.moved <= 6), torch: t0.st.act || 0, again: x.lugCharges(t0).length };
    });
    expect(r).toEqual({ aimed: true, far: expect.stringMatching(/too far|no way there/), at: [0, 5.5], touch: [true, true], act: [2, 2], moved: true, torch: 0, again: 0 });
  });
  test('one alone carries it at half Move, and may pick it up on his way', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE; at(c0, 0, 0); at(a0, 0, 1.02);
      const far = !!x.lugPlan(c0, [a0], 0, -3.2).err, near = x.lugPlan(c0, [a0], 0, -3).err || ''; at(a0, 0, 3.02);   // 2" to reach it: half of the 4" that are left (the route makes a small bend)
      const plan = z => x.lugPlan(c0, [a0], 0, z), ok = plan(-1.9), no = plan(-2.3); await x.doLug(c0, [a0], 0, -1.9);
      return { far, near, ok: !ok.err, no: !!no.err, at: xz(c0), who: xz(a0), moved: Math.round(a0.st.moved * 10) / 10 };
    });
    expect(r).toEqual({ far: true, near: '', ok: true, no: true, at: [0, -1.9], who: [0, -.88], moved: 4 });
  });
  test('Cavalry, Engaged models and those who Moved cannot carry it; Undo puts everything back', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE; team(); const n = x.lugCharges(a0).length; a0.st.moved = 1; const moved = x.lugCharges(a0).length; a0.st = {};
      const e = at('w_mt', -2.03, 0), eng = x.lugCharges(a0).length; at(e, -20, 40);
      await x.doLug(c0, [a0, b0], 0, 4); const gone = xz(c0); document.getElementById('tUndo').click();
      return { n, moved, eng, gone, at: [c0, a0, b0].map(xz), st: [a0.st.act || 0, b0.st.act || 0, c0.st.lugged || 0], again: x.lugCharges(a0).length };
    });
    expect(r).toEqual({ n: 1, moved: 0, eng: 0, gone: [0, 4], at: [[0, 0], [-1.02, 0], [1.02, 0]], st: [0, 0, 0], again: 1 });
  });
  test('the buttons on the card: alone, or with the other who touches it', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(() => { team(); at(t0, 0, -9); ENGINE.select(a0.id); ENGINE.refresh(); return [...document.querySelectorAll('#card [data-act^="lug:"]')].map(b => b.textContent); });
    expect(r).toEqual(['Carry the Charge alone', 'Carry the Charge with the Uruk-hai Warrior']);
  });
});

test.describe('Detonating the Charge', () => {
  /* the team at (0, 0) and the given enemies; answers: what the player clicks, in order */
  const light = async (page, foes, d, answers) => {
    await start(page); await dice(page, ...d);
    const r = await page.evaluate(async ({ foes, answers }) => {
      team(); const ms = foes.map(([u, n, x, z]) => at(g(u, n), x, z)); const p = fightPhase(); let said = 0;
      for (const v of answers) if (await answer(v)) said++;
      const boom = await p; return { boom, said, charge: c0.alive, foes: ms.map(m => m.alive), own: [a0, b0, t0].map(m => m.alive), ms: ms.map(m => [m.w, !!(m.mount && m.mount.alive)]), fights: ENGINE.G.fights.length, again: await ENGINE.demolitions() };
    }, { foes, answers });
    return { ...r, left: await diceLeft(page) };
  };
  const TWO = [['w_mt', 0, 0, 2.5], ['w_mt', 1, 1.2, 2.5]];
  test('a Courage Test, then two dice of which the player picks one: everyone within 2″ suffers D6 Wounds, his own men too', async ({ app }) => {
    // Courage 1+2 (needs 3+); table 1 and 4, he takes the 4; then a D6 for each of the five, and Oblivious to Pain for the Berserker (5: no use)
    const r = await light(app.page, TWO, [1, 2, 1, 4, 1, 1, 1, 1, 1, 5], ['y', '4']);
    expect(r).toMatchObject({ boom: true, said: 2, charge: 0, foes: [0, 0], own: [0, 0, 0], again: false, left: 0 });
  });
  test('a failed Courage Test: nothing happens this turn', async ({ app }) => {
    const r = await light(app.page, TWO, [1, 1], ['y']);
    expect(r).toMatchObject({ boom: false, charge: 1, foes: [1, 1], own: [1, 1, 1], again: false, left: 0 });
  });
  test('a dud when both dice show a 1', async ({ app }) => {
    const r = await light(app.page, TWO, [3, 3, 1, 1], ['y']);
    expect(r).toMatchObject({ boom: true, charge: 0, foes: [1, 1], own: [1, 1, 1], left: 0 });
  });
  test('a rider and his Mount both suffer; a 6 gives 2D6 Wounds', async ({ app }) => {
    // the Rider gets 9 Wounds here, to see that his horse suffers the same number and that he loses two at least
    await start(app.page); await dice(app.page, 3, 3, 6, 2, 1, 1, 1, 1);
    const r = await app.page.evaluate(async () => {
      team(); at(g('w_mt'), -1, 2.5); const m = at('rider_rohan', .8, 2.6); m.w = m.wMax = 9; const p = fightPhase(); await answer('y'); await answer('6'); await p;
      return [g('w_mt').alive, ENGINE.isCav(m), m.w <= 7, c0.alive];
    });
    expect(r).toEqual([0, false, true, 0]);
  });
  test('not for a single Warrior, and not by a model that is Engaged or has no torch', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE, G = x.G; team(); at(g('w_mt', 0), 0, 2.5); const single = x.blastCounts(c0), asked = await fightPhase();
      at(g('w_mt', 1), 1.2, 2.5); const two = x.blastCounts(c0); at(g('w_mt', 2), 0, -2.03); G.detTurn = 0; const engaged = await fightPhase(); at(g('w_mt', 2), -20, 50); at(t0, -20, -50); G.detTurn = 0;
      return [single, asked, two, engaged, await fightPhase(), c0.alive];
    });
    expect(r).toEqual([false, false, true, false, false, 1]);
  });
  test('only after the Heroic Combats; the Combats are then paired anew', async ({ app }) => {
    await start(app.page); await dice(app.page, 3, 3, 4, 4, 1, 1, 1, 1, 1, 5);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE, G = x.G; team(); at(g('w_mt', 0), 0, 2.5); at(g('w_mt', 1), 1.02, 1.01);   // the second fights a Warrior of the team
      at('uruk_captain', 10, 10); at(g('w_mt', 3), 10, 11.01); G.phase = 'fight'; G.fights = []; x.pairCombats(); const n = G.fights.length;
      const hc = G.fights.find(f => f.evil.includes(g('uruk_captain').id)); hc.hc = [g('uruk_captain').id]; const early = await x.demolitions(); hc.hc = []; const p = x.demolitions(); await answer('y'); await p;
      return { n, early, charge: c0.alive, left: G.fights.map(f => f.evil.map(i => G.models[i].uid)) };
    });
    expect(r).toEqual({ n: 2, early: false, charge: 0, left: [['uruk_captain']] });
  });
});

test.describe('Attacking the Charge', () => {
  const hit = async (page, d, opt) => {
    await start(page); await dice(page, ...d);
    const r = await page.evaluate(async opt => { at(c0, 0, 0); at(c1, 0, 2.5); at('w_mt', 1.8, 0); await ENGINE.wound(c0, 'rider', null, [], opt); return [c0.alive, c0.w, c1.alive, c1.w, g('w_mt').alive]; }, opt || {});
    return [...r, await diceLeft(page)];
  };
  test('a Wound sets it off on a 6; without Wounds left it breaks apart; one Charge sets off the next on a 4+', async ({ app }) => {
    expect(await hit(app.page, [5])).toEqual([1, 2, 1, 3, 1, 0]);
    expect((await hit(app.page, [5], { slay: 1 })).slice(0, 2).concat(await diceLeft(app.page))).toEqual([0, 0, 0]);
    // it goes off (6): the table 2, 2. The Warrior suffers 1 Wound, the other Charge 1 Wound: a 3 and it holds
    await start(app.page);
    expect(await hit(app.page, [6, 2, 2, 1, 1, 3])).toEqual([0, 2, 1, 2, 0, 0]);
    expect(await hit(app.page, [6, 2, 2, 1, 1, 4, 1, 1])).toEqual([0, 2, 0, 2, 0, 0]);   // a 4 sets it off: a dud (1, 1)
  });
  test('it can be shot; an enemy who only Moved against it disables it in the End Phase, one who struck it does not', async ({ app }) => {
    await start(app.page);
    const r = await app.page.evaluate(async () => {
      const x = ENGINE, G = x.G; at(c0, 0, 0); at(c1, 10, 0); at(g('w_mt', 0), 1.02, 0); const m = at(g('w_mt', 1), 11.02, 0); m.st.struck = 1;
      G.phase = 'fight'; G.fights = []; const target = (at('rider_rohan', 0, -8), G.phase = 'shoot', x.shotInfo(g('rider_rohan'), c0).err || ''); x.disableEngines(); return [target, c0.alive, c1.alive];
    });
    expect(r).toEqual(['', 0, 1]);
  });
});
