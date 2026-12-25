/* The Gondor Avenger Bolt Thrower (Minas Tirith): profile, crew, points, Rapid Fire and Swift Reload, against Tabletop Admiral
   (game data 2026.12.18) and the siege pages of the Rules Manual. */
const { test, expect, startSmall } = require('./helpers');

const LIST = opts => ({
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1 }] }, { hero: 'avenger', opts, f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 3 }] }] }
});
/* the engine at (0,-16) facing up the table with its crew round it, three Orcs 8" ahead side by side, everyone else out of the way */
async function setUp(page, opts = []) {
  await startSmall(page, { sides: LIST(opts) });
  return page.evaluate(() => {
    const G = ENGINE.G, by = (s, u) => G.models.filter(m => m.side === s && m.uid === u), put = (m, x, z) => { m.x = x; m.z = z; ENGINE.refigure(m); };
    const e = by('good', 'mt_avenger')[0], crew = by('good', 'mt_siege_crew'), vet = by('good', 'avenger')[0], orcs = by('evil', 'orc_w');
    put(e, 0, -16); e.rot = 0; put(vet, 0, -16 - e.r - vet.r); put(crew[0], e.r + crew[0].r, -16); put(crew[1], -e.r - crew[1].r, -16);
    put(by('good', 'cap_mt')[0], 20, -20); put(by('good', 'w_mt')[0], -20, -20); put(by('evil', 'orc_cap')[0], 20, 20);
    orcs.forEach((o, i) => put(o, (i - 1) * 2, -8));
    for (const m of G.models) m.st = {}; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' }; G.ver++;
    return { e: e.id, vet: vet.id, crew: crew.map(c => c.id), orcs: orcs.map(o => o.id), cap: by('evil', 'orc_cap')[0].id, w: by('good', 'w_mt')[0].id };
  });
}

test('profile, crew, points and option follow Tabletop Admiral', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const pick = u => ({ pts: UNITS[u].pts, base: UNITS[u].base, stats: UNITS[u].stats, mwf: UNITS[u].mwf });
    const check = f => WTB.check('good', { good: [{ hero: 'cap_mt', opts: [], f: [] }, { hero: 'avenger', opts: ['swift'], f }] }, { good: 'MT' }, 500);
    return { tier: ARMY.MT.heroes.avenger, vet: pick('avenger'), eng: pick('mt_avenger'), crew: pick('mt_siege_crew'), siege: UNITS.avenger.siege, opts: UNITS.avenger.opts.map(o => [o.naam, o.pts]),
      W: MISSILES.avenger, rules: UNITS.mt_avenger.rules.concat(UNITS.mt_siege_crew.rules).map(n => [n, (RULE_TEXT[n] || [])[1]]), ok: check([]), bad: check([{ uid: 'w_mt', n: 1 }]) };
  });
  expect(r.tier).toBe('minor');
  expect(r.vet).toEqual({ pts: 60, base: 25, stats: [6, 3, 4, 3, 5, 1, 1, 7, 7], mwf: [1, 1, 1] });
  expect(r.crew).toMatchObject({ pts: 0, base: 25, stats: [6, 3, 4, 3, 5, 1, 1, 7, 7] });
  expect(r.eng.base).toBe(40);
  expect([r.eng.stats[3], r.eng.stats[4], r.eng.stats[6]]).toEqual([7, 9, 3]);   // Strength, Defence, Wounds
  expect(r.W).toMatchObject({ r: 36, s: 7 });
  expect(r.siege.crew).toEqual([['mt_siege_crew', 2]]);
  expect(r.opts).toEqual([['Swift Reload', 20]]);
  for (const [n, built] of r.rules) expect(built, n).toBe(1);
  expect(JSON.stringify(r.ok)).not.toContain('holds only the engine');
  expect(JSON.stringify(r.bad)).toContain('holds only the engine');
});

test('Rapid Fire: D6 shots, each at its own target, with no Scatter roll; then it has shot', async ({ app }) => {
  const id = await setUp(app.page);
  const r = await app.page.evaluate(async id => {
    const G = ENGINE.G, M = i => G.models[i], e = M(id.e), out = [];
    // 2 shots. The first: To Hit 4, To Wound 6. The second, at another Orc: To Hit 4, To Wound 1 (nobody else is hit, nobody falls)
    window.WT_TEST_DICE = [2, 4, 6]; await ENGINE.doShoot(e, M(id.orcs[1])); out.push([M(id.orcs[1]).alive, window.WT_TEST_DICE.length, ENGINE.canShoot(e)]);
    M(id.vet).M = 0;
    window.WT_TEST_DICE = [4, 1]; await ENGINE.doShoot(e, M(id.orcs[0])); out.push([M(id.orcs[0]).alive, window.WT_TEST_DICE.length, ENGINE.canShoot(e)]);
    return { out: out.map(([a, n, w]) => [!!a, n, w]), prone: !!M(id.orcs[0]).prone, rot: e.rot, crewShot: M(id.vet).st.shot };
  }, id);
  expect(r.out).toEqual([[false, 0, ''], [true, 0, 'has already shot']]);
  expect(r.prone).toBe(false);
  expect(r.rot).toBe(0);
  expect(r.crewShot).toBe(1);
  expect(app.errors).toEqual([]);
});

test('Swift Reload: two dice for the number of shots, the highest counts', async ({ app }) => {
  const id = await setUp(app.page, ['swift']);
  const r = await app.page.evaluate(async id => {
    const e = ENGINE.G.models[id.e]; window.WT_TEST_DICE = [2, 5, 1]; const w = ENGINE.doShoot(e, ENGINE.G.models[id.orcs[1]]); await w;
    return { shots: e.st.rapid, used: e.st.shots, left: window.WT_TEST_DICE.length };
  }, id);
  expect(r).toEqual({ shots: 5, used: 1, left: 0 });
});

test('a Wound takes one Wound: a Hero with two Wounds is not slain outright', async ({ app }) => {
  const id = await setUp(app.page);
  const r = await app.page.evaluate(async id => {
    const G = ENGINE.G, c = G.models[id.cap]; c.x = 0; c.z = -2; c.F = 0; for (const o of id.orcs) { G.models[o].x = 20; G.models[o].z = 10; } G.ver++;
    const w = c.w; window.WT_TEST_DICE = [1, 4, 6]; await ENGINE.doShoot(G.models[id.e], c);
    return { lost: w - c.w, alive: !!c.alive, w };
  }, id);
  expect(r.w).toBeGreaterThan(1);
  expect(r).toMatchObject({ lost: 1, alive: true });
});

test('the Siege Veteran may use his Might To Hit; the shot is at -1 after turning; an untrained model needs a 6', async ({ app }) => {
  const id = await setUp(app.page);
  const need = await app.page.evaluate(id => {
    const G = ENGINE.G, M = i => G.models[i], e = M(id.e), t = M(id.orcs[1]), out = [ENGINE.shootNeed(e, t).need];
    e.st.rotated = 1; out.push(ENGINE.shootNeed(e, t).need); e.st = {};
    const w = M(id.w), v = M(id.vet), at = [w.x, w.z];
    for (const i of [id.vet, ...id.crew]) { M(i).keep = [M(i).x, M(i).z]; M(i).x = -20; } w.x = v.keep[0]; w.z = v.keep[1]; G.ver++; out.push(ENGINE.shootNeed(e, t).need);
    [w.x, w.z] = at; for (const i of [id.vet, ...id.crew]) [M(i).x, M(i).z] = M(i).keep; G.ver++;
    return out;
  }, id);
  expect(need).toEqual([4, 5, 6]);
  await app.page.evaluate(id => { window.WT_TEST_DICE = [1, 3, 6]; window.__s = ENGINE.doShoot(ENGINE.G.models[id.e], ENGINE.G.models[id.orcs[1]]); }, id);
  await expect(app.page.locator('#box')).toContainText('To Hit roll');
  await app.page.locator('#box button[data-v="y"]').click();
  const r = await app.page.evaluate(async id => { await window.__s; return { M: ENGINE.G.models[id.vet].M, alive: !!ENGINE.G.models[id.orcs[1]].alive }; }, id);
  expect(r).toEqual({ M: 0, alive: false });
});

test('it cannot shoot outside its arc, beyond 36", into a fight, past a friend, after a move or with an enemy against it', async ({ app }) => {
  const id = await setUp(app.page);
  const r = await app.page.evaluate(id => {
    const G = ENGINE.G, M = i => G.models[i], e = M(id.e), t = M(id.orcs[1]), w = M(id.w), out = {}, why = () => { G.ver++; return ENGINE.canShoot(e) || ENGINE.shotInfo(e, t).err; };
    const at = (m, x, z, f) => { const o = [m.x, m.z]; m.x = x; m.z = z; const v = f(); m.x = o[0]; m.z = o[1]; G.ver++; return v; };
    out.free = why(); out.arc = at(t, 12, -14, why); out.far = at(t, 0, 23, why);
    out.fight = at(w, 0, -8 - t.r - w.r, why); out.friend = at(w, 0, -12, why); out.contact = at(t, 0, -16 + e.r + t.r, why);
    e.st.moved = 2; out.moved = why(); e.st = {};
    return out;
  }, id);
  expect(r.free).toBe('');
  expect(r.arc).toContain('Arc of Sight');
  expect(r.far).toContain('out of range');
  expect(r.fight).toContain('Good never shoots into a fight');
  expect(r.friend).toContain('a friend is in the way');
  expect(r.contact).toContain('base contact');
  expect(r.moved).toContain('was moved');
});

test('the NPC turns an engine towards enemies it can shoot, not towards the nearest one behind a friend', async ({ app }) => {
  const id = await setUp(app.page);
  const r = await app.page.evaluate(async id => {
    const G = ENGINE.G, M = i => G.models[i], e = M(id.e), at = (i, x, z) => { M(i).x = x; M(i).z = z; };
    // the nearest Orc stands behind a friend, two others to the left at 90 degrees: turned to those, the engine can shoot
    at(id.orcs[1], 9, -16); at(id.w, 6, -16); at(id.orcs[0], -12, -15); at(id.orcs[2], -12, -17); at(id.cap, 20, 20);
    G.phase = 'move'; G.active = 'good'; G.ctrl.good = 'ai'; for (const m of G.models) m.st = {}; e.st.pushers = [id.vet, ...id.crew]; G.ver++;
    await ENGINE.aiEngines('good'); G.ctrl.good = 'human';
    G.phase = 'shoot'; const err = ENGINE.shotInfo(e, M(id.orcs[0])).err;
    return { turned: e.st.rotated, left: Math.sin(e.rot) < -.9, err };
  }, id);
  expect(r).toEqual({ turned: 1, left: true, err: '' });
});

for (const scenario of ['to_the_death', 'domination']) {
  test(`NPC game with two Bolt Throwers, ${scenario}: they shoot and the game ends without errors`, async ({ app }) => {
    test.setTimeout(150000);
    const r = await app.page.evaluate(scenario => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 130000);
      const good = { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', opt: 'sh', n: 8 }] }, { hero: 'avenger', opts: ['swift'], f: [] }, { hero: 'avenger', opts: [], f: [] }] };
      let shots = 0; const shoot = ENGINE.doShoot; ENGINE.doShoot = (m, e, o) => { if (m.uid === 'mt_avenger') shots++; return shoot(m, e, o); };   // counted here: the log keeps only its last lines
      window.startGame({ limit: 500, scenario, sides: { good, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: WTB.preset('WH') } }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win, shots }); } });
    }), scenario);
    expect(['good', 'evil', null]).toContain(r.win);
    expect(r.shots).toBeGreaterThan(0);
    expect(app.errors).toEqual([]);
  });
}
