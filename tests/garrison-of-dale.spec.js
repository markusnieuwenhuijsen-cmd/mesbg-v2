// Garrison of Dale as Tabletop Admiral lists it: the list, the Windlance with its Dale Siege Veteran and Dale Crew, Girion's own Windlance (Windlance Trained)
// and the four army rules. Girion's other rules are tested in erebor-and-dale.spec.js, the Men of Dale in defenders-of-erebor.spec.js. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 3)])] };
const TROLLS = { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [wb('gundabad_orc_captain', [], [one('gundabad_troll', '', 1), one('gundabad_orc_warrior', 'sh', 2)])] };
const SMAUG = { key: 'DS', gen: 'Smaug', warbands: [wb('smaug')] };
const GD = { key: 'GD', gen: 'Girion, Lord of Dale', warbands: [
  wb('girion', ['windlance'], [one('dale_warrior', 'bow', 2), one('dale_knight', '', 2), one('dale_warrior', 'shsp', 2)]), wb('dale_captain'), wb('windlance')] };
/* everyone far apart; at() puts one model on its spot. gun is Girion's Windlance, gun2 that of the Siege Veteran */
const start = async (page, evil = ORCS, map) => {
  await startSmall(page, { sides: { good: GD, evil }, map });
  await page.evaluate(() => {
    const G = ENGINE.G;
    G.models.forEach((m, i) => { m.x = -21 + (i % 14) * 3; m.z = (m.side === 'good' ? 60 : -60) + Math.floor(i / 14) * 3; m.st = {}; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
    window.gun = G.models[g('girion').gunOf]; window.gun2 = G.models[g('windlance').siegeOf];
    window.shootPhase = () => { G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' }; };
    // Girion beside his Windlance at (0, -16), aimed at +z
    window.man = () => { gun.x = 0; gun.z = -16; gun.rot = 0; at('girion', gun.r + .52, -16); g('girion').M = 0; G.ver++; };
  });
};
/* one shot of Girion's Windlance; returns the dice left and what happened */
const shoot = async (page, uid, d) => { await dice(page, ...d); await page.evaluate(u => { for (const m of ENGINE.G.models) m.st = m === gun ? { rotated: gun.st.rotated, turnedBy: gun.st.turnedBy } : {}; shootPhase(); return ENGINE.doShoot(gun, g(u)); }, uid); return diceLeft(page); };

test('the list, the Heroic tiers and the profile of the Windlance and its crew', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.GD, p = k => { const u = UNITS[k]; return [u.pts, u.stats.join(), (u.mwf || []).join(), u.base, u.kw.join(' '), u.gear, u.rules.join()].join('|'); };
    return { heroes: A.heroes, warriors: A.warriors, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'GD').map(l => l.name), units: ['windlance', 'dale_windlance', 'dale_siege_crew'].map(p),
      siege: UNITS.windlance.siege, engine: UNITS.dale_windlance.engine, opts: UNITS.girion.opts.map(o => [o.naam, o.pts, o.onlyIn.join()]),
      told: Object.keys(A.heroes).concat(A.warriors, 'dale_windlance', 'dale_siege_crew').flatMap(k => UNITS[k].rules.filter(x => !RULE_TEXT[x])) };
  });
  expect(r.heroes).toEqual({ girion: 'legend', dale_captain: 'fortitude', windlance: 'minor' });
  expect(r.warriors).toEqual(['dale_warrior', 'dale_knight']);
  expect(r.open).toEqual(['Garrison of Dale']);
  expect(r.units).toEqual([
    '70|6,4,4,3,4,1,1,7,7|1,1,1|25|Man Dale Infantry|Armour, sword|Siege Veteran',
    '0|0,0,0,10,10,0,3,0,0||50|Siege Engine Dale|Range 6"-60", Strength 10 (Small Siege Engine)|Siege Engine (Small),Direct Shot,Accurate,Piercing Shot (Windlance)',
    '0|6,4,4,3,4,1,1,7,7||25|Man Dale Infantry|Armour, sword|']);
  expect(r.siege.crew).toEqual([['dale_siege_crew', 1]]);
  expect(r.engine).toMatchObject({ s: 10, min: 6, max: 60, large: 0, accurate: 1, piercing: 'd3' });
  expect(r.opts).toEqual([['Windlance', 50, 'GD']]);
  expect(r.told).toEqual([]);
});

test('composition: Girion is there and is the General; his Windlance costs 50 points and only in this list', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, opts = [], f = []) => ({ hero, opts, f }), c = (key, ...good) => WTB.check('good', { good }, { good: key }, 900);
    const p = WTB.check('good', { good: WTB.preset('GD') }, { good: 'GD' }, 500), full = c('GD', w('dale_captain'), w('girion', ['windlance']), w('windlance'), w('windlance'));
    return { full: [full.err, full.pts, full.models, full.gen], none: c('GD', w('dale_captain')).err, follow: c('GD', w('girion'), w('windlance', [], [{ uid: 'dale_knight', opt: '', n: 1 }])).err.length,
      elsewhere: c('ED', w('thror'), w('girion', ['windlance'])).err.length, preset: p.err, pts: p.pts };
  });
  expect(r.full).toEqual([[], 325, 6, 'Girion, Lord of Dale']);   // a Siege Engine is not a model
  expect(r.none).toEqual(['Garrison of Dale must include Girion, Lord of Dale, who is always the General.']);
  expect([r.follow, r.elsewhere, r.preset]).toEqual([1, 1, []]);
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('deployment on every map: both Windlances in place, Girion and the crew touch theirs, and his warband stands within 6″ of him', async ({ app }) => {
  test.setTimeout(120000);
  for (const map of await app.page.evaluate(() => MAP_ORDER)) {
    const r = await app.page.evaluate(map => {
      const good = { key: 'GD', gen: 'Girion, Lord of Dale', warbands: WTB.preset('GD').map(w => ({ hero: w.hero, opts: w.opts, f: w.f })) };
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [] }] } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      const G = ENGINE.G, ms = G.models.filter(m => m.side === 'good'), gi = ms.find(m => m.uid === 'girion'), gun = G.models[gi.gunOf], crew = ms.filter(m => m.siegeOf != null);
      return { n: ms.length, start: G.sides.good.start, engines: ms.filter(m => m.engine).length, own: ENGINE.edge(gi, gun) <= .06, crew: crew.map(m => ENGINE.edge(m, G.models[m.siegeOf]) <= .06),
        far: ms.filter(m => m.wb === gi.wb && m !== gun && m !== gi && ENGINE.edge(m, gi) > 6).length, out: ms.filter(m => !ENGINE.inZone('good', m.x, m.z, m.r)).length,
        front: ms.filter(m => m.wb === gi.wb && m !== gun && m !== gi && ENGINE.inArc(gun, m)).length, overlap: ms.some(a => ms.some(b => a !== b && ENGINE.edge(a, b) < -.02)) };
    }, map);
    expect(r, map).toEqual({ n: 32, start: 30, engines: 2, own: true, crew: [true, true], far: 0, out: 0, front: 0, overlap: false });
  }
  expect(app.errors).toEqual([]);
});

test('Shoot 3+ for all Dale models, and Girion is Fearless; not in another list', async ({ app }) => {
  await start(app.page);
  const f = () => app.page.evaluate(() => [['girion', 'dale_captain', 'dale_warrior', 'dale_knight', 'windlance', 'dale_siege_crew'].map(u => ENGINE.S(g(u)).sh).join(), !!ENGINE.flag(g('girion'), 'fearless'), !!ENGINE.flag(g('dale_captain'), 'fearless')]);
  expect(await f()).toEqual(['3,3,3,3,3,3', true, false]);
  await app.page.evaluate(() => { ENGINE.G.sides.good.key = 'ED'; });
  expect(await f()).toEqual(['3,4,4,4,4,4', false, false]);
});

test('Girion’s Last Stand: +1 Courage for a Dale model that sees him', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const m = at('dale_knight', 0, 15), h = at('girion', 8, 15), b = () => ENGINE.courageBonus(m, 'x'), out = [b()];
    h.alive = 0; ENGINE.G.ver++; out.push(b()); h.alive = 1; ENGINE.G.sides.good.key = 'ED'; ENGINE.G.ver++; out.push(b()); return out;
  });
  expect(r).toEqual([1, 0, 0]);
});

test('Defenders of Dale: +1 To Wound with Strikes in the own deployment zone or within 6″ of a Windlance, never +2', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(async () => {
    const sg = ENGINE.edgeSg('good'), t = g('orc_w'), m = g('dale_warrior'), out = {}; t.w = t.wMax = 99; gun.x = gun2.x = 40;
    const mod = async (o = { strike: 1 }) => { window.__wounds = []; window.WT_TEST_DICE = [2, 2]; await ENGINE.woundRoll(Object.assign({ src: m, str: 3, tgt: t, noMight: 1, groups: [], label: 'x' }, o)); window.WT_TEST_DICE = null; return window.__wounds[0].mod; };
    const to = (x, z) => { m.x = x; m.z = z; ENGINE.G.ver++; };
    to(0, 0); out.middle = await mod(); to(0, sg * 20); out.zone = await mod(); out.shot = await mod({ shot: 1 });
    gun.x = 3; gun.z = sg * 20; ENGINE.G.ver++; out.both = await mod();
    to(0, 0); gun.x = 0; gun.z = -7.4; ENGINE.G.ver++; out.near = await mod(); gun.z = -7.6; ENGINE.G.ver++; out.far = await mod(); gun.z = -7.4; gun.alive = 0; ENGINE.G.ver++; out.gone = await mod();
    return out;
  });
  expect(r).toEqual({ middle: 0, zone: 1, shot: 0, both: 1, near: 1, far: 0, gone: 0 });
});

test('Bring down the Dragon: bows re-roll a miss against a Monster only, and wound a Dragon with +1', async ({ app }) => {
  const { page, errors } = app;
  await start(page, TROLLS);
  const bow = async (uid, n, d) => { await dice(page, ...d); await page.evaluate(([uid, n]) => { for (const m of ENGINE.G.models) m.st = {}; window.__wounds = []; at('dale_warrior', 0, -16, n); at('gundabad_troll', 40, 40); at('gundabad_orc_warrior', 40, 44); at(uid, 0, -8); shootPhase(); return ENGINE.doShoot(g('dale_warrior', n), g(uid)); }, [uid, n]); return [d.length - await diceLeft(page), await page.evaluate(() => window.__wounds.map(w => w.mod))]; };
  expect(await bow('gundabad_troll', 0, [2, 3, 1])).toEqual([3, [0]]);   // a miss, the re-roll hits
  expect(await bow('gundabad_troll', 0, [3, 1])).toEqual([2, [0]]);
  expect(await bow('gundabad_orc_warrior', 0, [2, 3, 1])).toEqual([1, []]);
  await start(page, SMAUG);
  expect((await page.evaluate(async () => { window.__wounds = []; window.WT_TEST_DICE = [1]; const f = async u => ENGINE.woundRoll({ src: g(u), str: 3, tgt: g('smaug'), shot: 1, groups: [], label: 'x' }); await f('dale_warrior'); window.WT_TEST_DICE = [1]; await f('dale_knight'); window.WT_TEST_DICE = null; return window.__wounds.map(w => w.mod); }))).toEqual([1, 0]);   // the Knight has no Hatred (Dragon)
  expect(errors).toEqual([]);
});

test('Girion works his Windlance: his Shoot value, slain outright, and a survivor is flung back D3″', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { man(); at('orc_w', 0, -8); });
  expect(await page.evaluate(() => [ENGINE.siegeFiring(gun).map(m => m.uid), ENGINE.siegeInfo(gun, g('orc_w')).err])).toEqual([['girion'], '']);
  expect(await shoot(page, 'orc_w', [3, 6, 5])).toBe(0);   // To Hit 3+, Dead On, To Wound
  expect(await page.evaluate(() => g('orc_w').alive)).toBeFalsy();
  // a survivor flies D3″ (a 4 is 2″)
  await page.evaluate(() => at('orc_w', 0, -8, 1));
  await dice(page, 3, 6, 1, 4);
  const r = await page.evaluate(async () => { const t = g('orc_w', 1), z = t.z; for (const m of ENGINE.G.models) m.st = {}; shootPhase(); await ENGINE.doShoot(gun, t); return [!!t.alive, !!t.prone, +(t.z - z).toFixed(1)]; });
  expect(r).toEqual([true, true, 2]);
  expect(errors).toEqual([]);
});

test('Windlance Trained: +1 on the Scatter Table against a Monster, and the miss is re-rolled', async ({ app }) => {
  const { page, errors } = app;
  await start(page, TROLLS);
  await page.evaluate(() => { man(); at('gundabad_troll', 0, -6); at('gundabad_orc_warrior', 1.9, -6); g('gundabad_troll').F = 0; });
  // To Hit 1 re-rolled to a 3, Scatter 5 + 1 = Dead On (without the +1 the Orc beside the Troll could take the shot), To Wound 1
  expect(await shoot(page, 'gundabad_troll', [1, 3, 5, 1])).toBe(0);
  expect(await page.evaluate(() => [!!g('gundabad_troll').alive, !!g('gundabad_troll').prone, !!g('gundabad_orc_warrior').prone])).toEqual([true, true, false]);
  expect(errors).toEqual([]);
});

test('he turns his Windlance alone and without −1, cannot push it alone, and may walk away from it', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = {}, h = g('girion'); man(); gun.st.pushers = [h.id]; at('orc_w', 0, -8);
    out.push = /needs 2 models/.test(ENGINE.engineMoveWhy(gun)); out.turn = ENGINE.engineMoveWhy(gun, true);
    await ENGINE.moveEngine(gun, .1, 20, true); out.done = [gun.st.rotated, gun.st.turnedBy === h.id, h.st.act];
    // the crew of the other Windlance: one man of them cannot turn it
    gun2.x = 10; gun2.z = -16; const v = at('windlance', 10 + gun2.r + .52, -16); gun2.st.pushers = [v.id]; out.vet = /needs 2 models/.test(ENGINE.engineMoveWhy(gun2, true));
    const c = at('dale_siege_crew', 10 - gun2.r - .52, -16); out.tether = [h, c].map(m => { m.st = {}; const e = G.models[m.gunOf ?? m.siegeOf]; return ENGINE.endTether(m, e.x, e.z + 9) ? 1 : 0; });
    return out;
  });
  expect(r).toMatchObject({ push: true, turn: '', done: [1, true, 2], vet: true, tether: [0, 1] });
  expect(await shoot(page, 'orc_w', [3, 6, 2])).toBe(0);   // still 3+ after turning
  await page.evaluate(() => { at('orc_w', 0, -8, 1); gun.st.turnedBy = null; });
  expect(await shoot(page, 'orc_w', [3, 6, 6])).toBe(2);   // turned by others: 4+, the 3 misses
  expect(errors).toEqual([]);
});

test('Smaug: the Windlance re-rolls the miss, wounds with +1 for Hatred, and a natural 6 finds the Missing Scale', async ({ app }) => {
  const { page, errors } = app;
  await start(page, SMAUG);
  await page.evaluate(() => { man(); const s = at('smaug', 0, 4); s.F = 0; });
  const w = () => page.evaluate(() => g('smaug').wMax - g('smaug').w), need = await page.evaluate(() => ENGINE.woundNeed(10, ENGINE.S(g('smaug')).d)[0]);
  expect(await shoot(page, 'smaug', [1, 3, need - 1])).toBe(0); expect(await w()).toBe(1);
  expect(await shoot(page, 'smaug', [4, need - 2])).toBe(0); expect(await w()).toBe(1);
  await dice(page, 6, need);
  await page.evaluate(() => { g('smaug').w = g('smaug').wMax = 20; }); expect(await shoot(page, 'smaug', [6, need])).toBe(0); expect(await w()).toBe(10);
  expect(errors).toEqual([]);
});

test('Girion’s Heroic Accuracy re-rolls the In The Way Tests of his Windlance', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(() => { man(); at('orc_w', 0, -6); at('orc_w', 0, -9, 1); });
  const go = acc => page.evaluate(async acc => { for (const m of ENGINE.G.models) { m.st = {}; m.fx = {}; m.prone = 0; m.w = m.wMax; m.alive = 1; } g('girion').fx.haccuracy = acc; window.WT_TEST_DICE = [3, 6, 1, 5, 1, 1]; shootPhase(); await ENGINE.doShoot(gun, g('orc_w')); return [!!g('orc_w').prone, !!g('orc_w', 1).prone]; }, acc);
  expect(await go(1)).toEqual([true, false]);   // the 1 becomes a 5: past the Orc in between
  expect((await go(0))[1]).toBe(true);
  expect(errors).toEqual([]);
});

test('the sculpts: Windlance, Siege Veteran and crew', async ({ app }) => {
  await start(app.page);
  expect(await app.page.evaluate(() => [gun, g('windlance'), g('dale_siege_crew')].map(m => FigModel.covers(m)))).toEqual([true, true, true]);
});
