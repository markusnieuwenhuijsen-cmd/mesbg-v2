// Hold Ground (Maelstrom of Battle), Reconnoitre and Lead from the Front: armies that arrive during the battle, models that leave the table,
// and the Victory Points and the end of these scenarios (Matched Play Guide p.12, 13, 18, 20 and 38).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, startSmall, put, dice, seedOf, seedNpc, openApp } = require('./helpers');

const wb = (hero, uid, n) => ({ hero, opts: [], f: uid ? [{ uid, n }] : [] });
const ONE = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', 'w_mt', 5)] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', 'orc_w', 5)] }
};
const TWO = { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', 'w_mt', 3), wb('cap_mt', 'w_mt', 2)] }, evil: ONE.evil };

/* starts the battle and stops in Good's first Activation Phase, with nobody on the table */
async function begin(page, scenario, sides = ONE, ctrl = { good: 'human', evil: 'human' }) {
  await page.evaluate(({ sides, scenario, ctrl }) => {
    window.WT_TEST_DICE = scenario === 'reconnoitre' ? [6, 1, 6, 1] : [6, 1];   // Good wins every roll-off
    window.startGame({ limit: 500, scenario, map: 'open', sides, ctrl }, { fast: true });
    document.querySelectorAll('.screen').forEach(s => { s.hidden = true; });
  }, { sides, scenario, ctrl });
  if (scenario === 'reconnoitre') await page.click('#box [data-v="keep"]');
  await page.waitForFunction(() => !document.getElementById('modal').hidden || ENGINE.G.phase === 'move');
  await page.evaluate(async () => {
    const G = ENGINE.G;
    for (let k = 0; k < 40 && G.phase !== 'move'; k++) { const b = document.querySelector('#modal:not([hidden]) #box button.seal'); if (b) b.click(); await new Promise(r => setTimeout(r, 20)); }
  });
  await page.waitForFunction(() => ENGINE.G.phase === 'move' && document.getElementById('modal').hidden);
}
const next = page => page.evaluate(() => { document.getElementById('next').click(); return new Promise(r => setTimeout(r, 60)); });
const men = (page, side) => page.evaluate(side => ENGINE.G.models.filter(m => m.side === side).map(m => ({ id: m.id, wb: m.wb, x: m.x, z: m.z, r: m.r, alive: m.alive, wait: m.wait || 0, walked: m.st.walked || 0 })), side);
/* startSmall leaves the armies waiting in these scenarios: put them on the table (off the board) for a test of the rules */
async function small(page, scenario) {
  await startSmall(page, { scenario, sides: ONE });
  await page.evaluate(() => { document.querySelectorAll('.screen').forEach(s => { s.hidden = true; }); ENGINE.G.models.forEach((m, i) => { Object.assign(m, { alive: 1, wait: 0, reserve: 0, x: -20 + i * 2, z: m.side === 'good' ? 40 : -40 }); }); });
}
const click = (page, x, z) => page.evaluate(([x, z]) => ENGINE.clickAt(null, { x, z }), [x, z]);

test('Hold Ground: nobody starts on the table, and nobody counts as a casualty', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'hold_ground');
  const s = await page.evaluate(() => { const G = ENGINE.G; return { alive: G.models.filter(m => m.alive).length, wait: G.models.filter(m => m.wait).length, stand: ['good', 'evil'].map(ENGINE.standing), obj: G.obj.map(o => [o.x, o.z]), broken: ['good', 'evil'].map(ENGINE.brokenNow) }; });
  expect(s).toEqual({ alive: 0, wait: 12, stand: [6, 6], obj: [[0, 0]], broken: [false, false] });
  await expect(page.locator('#next')).toContainText('roll for arrivals');
  expect(errors).toEqual([]);
});

for (const [roll, who, edges] of [[2, 'evil', 'ns'], [3, 'evil', 'ew'], [4, 'good', 'ns'], [5, 'good', 'ew'], [6, 'good', 'nsew']]) {
  test(`Maelstrom of Battle, a ${roll}: ${who === 'good' ? 'the own player' : 'the opponent'} picks a point on ${edges}`, async ({ app }) => {
    const { page, errors } = app;
    await begin(page, 'hold_ground');
    await dice(page, roll); await next(page);
    if (roll < 6) await page.click(`#box [data-v="${roll}"]`);   // no Might
    await page.waitForFunction(() => ENGINE.G.placeW);
    expect(await page.evaluate(() => { const { who, edges } = ENGINE.G.placeW; return { who, edges }; })).toEqual({ who, edges });
    await click(page, 0, 0);                                    // nowhere near an edge
    expect((await men(page, 'good')).every(m => !m.alive)).toBe(true);
    const ew = edges === 'ew';
    await click(page, ew ? 23.5 : 23, ew ? -23 : 23.5);         // near a corner: moved to 6" from it
    const ms = await men(page, 'good');
    expect(ms.every(m => m.alive && !m.wait)).toBe(true);
    const cap = ms[0], along = m => ew ? m.z : m.x, deep = m => 24 - (ew ? m.x : m.z);
    expect(Math.abs(along(cap))).toBeCloseTo(18, 1);
    for (const m of ms) { expect(Math.abs(along(m) - along(cap))).toBeLessThanOrEqual(6); expect(deep(m)).toBeGreaterThanOrEqual(m.r); expect(deep(m)).toBeLessThanOrEqual(6 + m.r); }
    for (const a of ms) for (const b of ms) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(a.r + b.r);
    // the same side goes on: they may use what is left of their Move, but they may not Charge
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, m = G.models[1], e = G.models.find(o => o.side === 'evil'), left = ENGINE.moveBudget(m);
      Object.assign(e, { alive: 1, wait: 0, reserve: 0, x: m.x * .8, z: m.z * .8, st: {} });
      await ENGINE.doCharge(m, e); const charged = !!m.st.charged; Object.assign(e, { alive: 0, wait: 1, reserve: 1, x: 1000, z: 1000 });
      return { active: G.active, left, charged, can: ENGINE.canActivate(m) };
    });
    expect(r.active).toBe('good'); expect(r.charged).toBe(false); expect(r.can).toBeFalsy(); expect(r.left).toBeGreaterThan(3); expect(r.left).toBeLessThan(6);
    expect(errors).toEqual([]);
  });
}

test('Maelstrom of Battle: a 1 keeps the Warband away, the Captain’s Might can change that, and each Warband rolls for itself', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'hold_ground', TWO);
  await dice(page, 1, 1); await next(page);
  await page.click('#box [data-v="3"]');                        // the first Captain spends his two Might
  await page.waitForFunction(() => ENGINE.G.placeW);
  expect(await page.evaluate(() => ENGINE.G.models.filter(m => m.captain && m.side === 'good').map(m => m.M))).toEqual([0, 2]);
  await expect(page.locator('#diceBody .da')).toHaveText('(+2 Might)');
  await click(page, 24, 0);
  expect(await page.evaluate(() => ENGINE.arrivalsLeft('good'))).toEqual([1]);
  await next(page);
  await page.click('#box [data-v="1"]');                        // the second stays away
  await page.waitForFunction(() => ENGINE.G.active === 'evil');
  expect((await men(page, 'good')).map(m => !!m.wait)).toEqual([false, false, false, false, true, true, true]);
  expect(errors).toEqual([]);
});

test('a Warband that does not fit comes next turn, with 1 added to its roll', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'hold_ground');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, evil = G.models.filter(m => m.side === 'evil'), many = [];
    // enemies all along the north and south edges
    for (let k = 0; k < 24; k++) for (const z of [-22, 22]) { const c = JSON.parse(JSON.stringify(evil[1])); Object.assign(c, { id: G.models.length, alive: 1, wait: 0, reserve: 0, x: -23 + k * 2, z, st: {} }); G.models.push(c); many.push(c); }
    window.WT_TEST_DICE = [4]; const p = ENGINE.arrivals('good'); await new Promise(r => setTimeout(r, 20)); document.querySelector('#box [data-v="4"]').click(); const came = await p;
    const plus = G.sides.good.arrPlus[0]; G.turn = 2; window.WT_TEST_DICE = [4];
    for (const c of many) c.alive = 0;
    const q = ENGINE.arrivals('good'); await new Promise(r => setTimeout(r, 20)); const txt = document.getElementById('box').textContent, now = document.querySelector('#box .seal').dataset.v; document.querySelector('#box .seal').click(); await q;
    return { came, plus, now, txt, edges: G.placeW.edges, after: G.sides.good.arrPlus[0] };
  });
  expect(r).toMatchObject({ came: false, plus: 1, now: '5', edges: 'ew' }); expect(r.after).toBeUndefined(); expect(r.txt).toContain('(+1)');
  expect(errors).toEqual([]);
});

test('Reconnoitre: 4+ from the own edge, one better each turn, and without a roll in turn 4', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'reconnoitre');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = []; G.models.forEach(m => { m.M = 0; });
    for (const [turn, d] of [[1, 3], [1, 4], [2, 2], [2, 3], [3, 1], [3, 2], [4, null]]) { G.turn = turn; window.WT_TEST_DICE = d ? [d] : []; const a = await ENGINE.arriveRoll('good', 0); out.push(a && a.who + a.edges); }
    return out;
  });
  expect(r).toEqual([null, 'goods', null, 'goods', null, 'goods', 'goods']);
  expect(errors).toEqual([]);
});

test('Find the Halflings, Master of Reserves and “Ironfoot has come!” change the roll', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'hold_ground');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = {}; G.models.forEach(m => { m.M = 0; });
    const roll = async side => { const p = ENGINE.arriveRoll(side, 0); await new Promise(r => setTimeout(r, 20)); const o = document.getElementById('modal').hidden ? [] : [...document.querySelectorAll('#box [data-v]')].map(b => +b.dataset.v); if (o.length) document.querySelector('#box .seal').click(); await p; return o; };
    window.WT_TEST_DICE = [3]; out.plain = await roll('evil');
    G.sides.good.key = 'IH'; window.WT_TEST_DICE = [3]; out.iron = await roll('good');
    const cap = G.models.find(m => m.side === 'evil' && m.captain); cap.uid = 'guritz'; window.WT_TEST_DICE = [6]; out.guritz = await roll('evil');
    cap.uid = 'lurtz'; window.WT_TEST_DICE = []; out.lurtz = await roll('evil');
    return out;
  });
  expect(r).toEqual({ plain: [], iron: [4, 3, 2], guritz: [6, 5], lurtz: [6, 5, 4, 3, 2, 1] });
  expect(errors).toEqual([]);
});

test('Reconnoitre: a model that can reach the enemy edge may leave, is no casualty, and scores', async ({ app }) => {
  const { page, errors } = app;
  await small(page, 'reconnoitre');
  const far = await put(page, { side: 'good', uid: 'w_mt' }, 0, -10), near = await put(page, { side: 'good', uid: 'w_mt', n: 1 }, 4, -20), cap = await put(page, { side: 'good', uid: 'cap_mt' }, -4, -20);
  await page.evaluate(() => { ENGINE.G.edge = { good: 1, evil: -1 }; });
  expect(await page.evaluate(ids => ids.map(i => !!ENGINE.exitSpot(ENGINE.G.models[i])), [far, near, cap])).toEqual([false, true, true]);
  await page.evaluate(id => ENGINE.clickAt(ENGINE.G.models[id]), near);
  await page.click('#card [data-act="exit"]');
  const s = () => page.evaluate(() => ({ esc: ENGINE.escapedN('good'), vp: ENGINE.scoreVP().vp.good, stand: ENGINE.standing('good'), wiped: ENGINE.wipedOut('good') }));
  await page.waitForFunction(() => ENGINE.escapedN('good') === 1);
  expect(await s()).toEqual({ esc: 1, vp: 4, stand: 6, wiped: false });
  await page.evaluate(id => ENGINE.exitTable(ENGINE.G.models[id]), cap);
  expect(await s()).toEqual({ esc: 2, vp: 9, stand: 6, wiped: false });      // twice as many, and a Hero
  await page.evaluate(() => { const m = ENGINE.G.models.filter(m => m.side === 'good'); m[3].escaped = 1; ENGINE.G.models.find(m => m.side === 'evil').escaped = 1; });
  expect((await s()).vp).toBe(13);                                            // 3 against 1
  await page.evaluate(() => { for (const m of ENGINE.G.models) if (m.side === 'good' && !m.escaped) m.alive = 0; });
  expect((await s()).wiped).toBe(false);
  expect(errors).toEqual([]);
});

test('Hold Ground: 4, 8 and 12 points for more, twice and three times as many within 6″', async ({ app }) => {
  const { page, errors } = app;
  await small(page, 'hold_ground');
  const vp = await page.evaluate(() => {
    const G = ENGINE.G, g = G.models.filter(m => m.side === 'good'), e = G.models.filter(m => m.side === 'evil'), out = {};
    g.forEach(m => { m.uid = 'orc_w'; });   // nobody with Dominant: every model counts as one
    for (const [a, b] of [[1, 0], [1, 1], [3, 2], [4, 2], [5, 2], [3, 1], [6, 2]]) {
      g.forEach((m, i) => { m.x = i < a ? 6.9 : 15 + i; m.z = i * .05; }); e.forEach((m, i) => { m.x = i < b ? -6.9 : -15 - i; m.z = i * .05; });
      const row = ENGINE.scoreVP().rows.good.find(r => /centre/.test(r[0])); out[`${a}-${b}`] = row ? row[1] : 0;
    }
    return out;
  });
  expect(vp).toEqual({ '1-0': 12, '1-1': 0, '3-2': 4, '4-2': 8, '5-2': 8, '3-1': 12, '6-2': 12 });
  expect(errors).toEqual([]);
});

test('Hold Ground ends on a 1 or 2 once an Army is Broken, and not before', async ({ app }) => {
  const { page, errors } = app;
  await small(page, 'hold_ground');
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, out = [], go = async d => { window.WT_TEST_DICE = [d]; const e = await ENGINE.battleEnds(); return [e, window.WT_TEST_DICE.length]; };
    out.push(await go(1)); G.models.filter(m => m.side === 'evil').slice(0, 5).forEach(m => { m.alive = 0; });   // 1 of 6 left: below 25%, which does not count here
    G.sides.evil.broken = 1; out.push(await go(3)); out.push(await go(2)); out.push(await go(1)); return out;
  });
  expect(r).toEqual([[false, 1], [false, 0], [true, 0], [true, 0]]);
  expect(errors).toEqual([]);
});

test('Lead from the Front: only Heroes hold an objective, and the higher tier wins', async ({ app }) => {
  const { page, errors } = app;
  await small(page, 'lead_from_the_front');
  const g = await put(page, { side: 'good', uid: 'cap_mt' }, 0, 2), w = await put(page, { side: 'good', uid: 'w_mt' }, 12, 1), e = await put(page, { side: 'evil', uid: 'orc_cap' }, 0, 10);
  const r = await page.evaluate(([g, e]) => {
    const G = ENGINE.G, M = G.models, pts = () => ['good', 'evil'].map(s => ENGINE.leadPoints(G.obj[0], s)), out = { obj: G.obj.map(o => [o.x, o.z]), warrior: ENGINE.leadPoints(G.obj.find(o => o.x === 12), 'good') };
    out.alone = pts(); M[e].z = -2; M[g].tier = 'fortitude'; M[e].tier = 'minor'; out.higher = pts(); M[e].tier = 'fortitude'; out.equal = pts(); return out;
  }, [g, e]);
  expect(r).toEqual({ obj: [[0, 0], [-12, 0], [12, 0]], warrior: 0, alone: [4, 0], higher: [2, 0], equal: [0, 0] });
  expect(errors).toEqual([]);
});

test('A Time of Heroes: a Hero in the fight where an enemy Hero falls regains a spent Might point, never above his start', async ({ app }) => {
  const { page, errors } = app;
  await small(page, 'lead_from_the_front');
  const g = await put(page, { side: 'good', uid: 'cap_mt' }, 0, 0), e = await put(page, { side: 'evil', uid: 'orc_cap' }, 0, 1), o = await put(page, { side: 'evil', uid: 'orc_w' }, 5, 5);
  const r = await page.evaluate(async ([g, e, o]) => {
    const G = ENGINE.G, M = G.models, h = M[g], max = h.M, out = []; G.phase = 'fight'; G.fights = [{ good: [g], evil: [e, o], sup: { good: [], evil: [] } }];
    h.M = max - 1; await ENGINE.timeOfHeroes(M[o], h); out.push(h.M - max); await ENGINE.timeOfHeroes(M[e], h); out.push(h.M - max); await ENGINE.timeOfHeroes(M[e], h); out.push(h.M - max);
    h.M = max - 1; G.phase = 'shoot'; await ENGINE.timeOfHeroes(M[e], h); out.push(h.M - max); return out;
  }, [g, e, o]);
  expect(r).toEqual([-1, 0, 0, -1]);
  expect(errors).toEqual([]);
});

test.describe('after a refresh', () => {
  test.use({ http: true });
  test('a battle saved while a Warband waits for its point goes on from there', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => sessionStorage.setItem('WT_KEEP', '1'));
    await begin(page, 'hold_ground');
    await dice(page, 6); await next(page); await page.waitForFunction(() => ENGINE.G.placeW);
    await page.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
    await page.reload(); await page.waitForFunction(() => window.ENGINE && window.startGame && window.WTNET);
    await page.evaluate(() => { window.WT_RENDERER.render = () => { }; });
    await page.locator('#mResume').click(); await page.waitForFunction(() => ENGINE.G && ENGINE.G.placeW);
    await click(page, 0, 23);
    expect((await men(page, 'good')).every(m => m.alive && m.z > 14)).toBe(true);
    expect(errors).toEqual([]);
  });
});

// every army of each side plays each of the three scenarios once, NPC against NPC (tests/smoke.spec.js plays every pair in the older three)
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = [...new Set([...html.matchAll(/js\/(data[\w-]*\.js)/g)].map(m => m[1]))].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
const { ARMY, OPEN_LISTS } = vm.runInNewContext(src + '\n;({ ARMY, OPEN_LISTS })', {});
const open = Object.values(OPEN_LISTS), GOOD = open.filter(k => ARMY[k].side === 'good'), EVIL = open.filter(k => ARMY[k].side === 'evil');
['hold_ground', 'reconnoitre', 'lead_from_the_front'].forEach((scenario, n) => {
  for (let i = 0; i < Math.max(GOOD.length, EVIL.length); i++) {
    const g = GOOD[i % GOOD.length], e = EVIL[(i + n * 5) % EVIL.length];
    test(`NPC game ${g} vs ${e}, ${scenario}, runs to the end without errors`, async ({ app }) => {
      test.setTimeout(300000);
      const { page, errors } = app;
      await seedNpc(page, seedOf(test.info().title));
      const over = await page.evaluate(({ g, e, scenario }) => new Promise((res, rej) => {
        // the army's own sample list, so that beasts, engines, riders and props arrive too
        const side = key => { const warbands = WTB.PRESETS[key] ? WTB.preset(key) : [{ hero: Object.keys(ARMY[key].heroes)[0], opts: [], f: [] }]; return { key, gen: UNITS[warbands[0].hero].name, warbands: warbands.slice(0, 3) }; };
        const t = setTimeout(() => rej(new Error(`game did not finish in time: ${ENGINE.G.phase}, turn ${ENGINE.G.turn}`)), 240000);
        window.startGame({ limit: 500, scenario, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res(Object.assign({ wait: ENGINE.G.models.filter(m => m.wait).length }, o)); } });
      }), { g, e, scenario });
      expect(['good', 'evil', null]).toContain(over.win);
      for (const s of ['good', 'evil']) { expect(over.vp[s]).toBeGreaterThanOrEqual(0); expect(over.vp[s]).toBeLessThanOrEqual(20); }
      if (scenario === 'reconnoitre') expect(over.wait).toBe(0);   // turn 4: everybody has arrived
      expect(errors).toEqual([]);
    });
  }
});
