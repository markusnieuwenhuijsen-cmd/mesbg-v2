// Jumping and climbing (Rules Manual p.31-34), defended positions (p.54-57) and Making Way (p.51).
const { test, expect, startSmall, dice, diceLeft, put } = require('./helpers');

const W = n => ({ side: 'good', uid: 'w_mt', n });
const ORC = n => ({ side: 'evil', uid: 'orc_w', n });

/* an empty table with only the terrain a test asks for */
async function table(page, terrain = {}) {
  await startSmall(page);
  await page.evaluate(t => {
    for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0;
    for (const k in t) ENGINE[k].push(...t[k]);
    ENGINE.G.models.forEach(m => { m.f = 0; }); ENGINE.G.ver++;
  }, terrain);
}
const state = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: +m.x.toFixed(2), z: +m.z.toFixed(2), prone: !!m.prone, act: m.st.act || 0, moved: +(m.st.moved || 0).toFixed(1), charged: !!m.st.charged, alive: !!m.alive, engaged: ENGINE.engaged(m), jumped: !!m.st.jumped }; }, id);
const move = (page, id, x, z) => page.evaluate(({ id, x, z }) => ENGINE.doMove(ENGINE.G.models[id], x, z).then(r => r === true), { id, x, z });
const charge = (page, a, d) => page.evaluate(({ a, d }) => ENGINE.doCharge(ENGINE.G.models[a], ENGINE.G.models[d]).then(r => r === true), { a, d });
const BARR = [-4, -.2, 4, .2, .8];
const SHELF = [-5, -5, 5, 0, 1.9];

test.describe('jumping', () => {
  for (const [r, what] of [[1, 'stays where he is'], [3, 'is placed across and stops'], [6, 'carries on']]) {
    test(`a ${r} on the Jump Test: he ${what}`, async ({ app }) => {
      const { page } = app;
      await table(page, { LOWWALLS: [BARR] });
      const a = await put(page, W(0), 0, 2);
      await dice(page, r);
      expect(await move(page, a, 0, -2.5)).toBe(true);
      const s = await state(page, a);
      expect(s.jumped).toBe(true);
      expect(await diceLeft(page)).toBe(0);
      if (r === 1) { expect(s.z).toBeGreaterThan(.69); expect(s.act).toBe(2); }
      if (r === 3) { expect(s.z).toBeLessThan(-.69); expect(s.z).toBeGreaterThan(-.95); }
      if (r === 6) expect(s.z).toBeCloseTo(-2.5, 1);
      expect(s.prone).toBe(false);
    });
  }
  test('a wall of up to half his height is no Obstacle, and nobody may stop astride one that is', async ({ app }) => {
    const { page } = app;
    await table(page, { LOWWALLS: [[-4, -.2, 4, .2, .6], [6, -.2, 12, .2, .8]] });
    const a = await put(page, W(0), 0, 2), b = await put(page, W(1), 9, 2);
    await dice(page, 1);
    expect(await move(page, a, 0, -2)).toBe(true);
    expect((await state(page, a)).z).toBeCloseTo(-2, 1);
    expect(await diceLeft(page)).toBe(1);
    expect(await move(page, b, 9, .1)).toBe(false);
  });
  test('landing in a Control Zone he must charge, if he has the Move left', async ({ app }) => {
    const { page } = app;
    await table(page, { LOWWALLS: [BARR] });
    const a = await put(page, W(0), 0, 1.2), far = await put(page, ORC(0), 0, -4), near = await put(page, ORC(1), 1.6, -1.6);
    await dice(page, 3);
    await charge(page, a, far);
    expect(await page.evaluate(({ a, near }) => ENGINE.touching(ENGINE.G.models[a], ENGINE.G.models[near]), { a, near })).toBe(true);
    const s = await state(page, a);
    expect(s.charged).toBe(true);
    expect(s.engaged).toBe(true);
    expect(s.moved).toBeLessThanOrEqual(6.01);
  });
});

test.describe('climbing', () => {
  test('up a shelf: the height counts double, a 6 lets him walk on, and he then stands on top', async ({ app }) => {
    const { page } = app;
    await table(page, { LEDGES: [SHELF] });
    const a = await put(page, W(0), 0, 1);
    await dice(page, 6);
    expect(await move(page, a, 0, -1)).toBe(true);
    const s = await state(page, a);
    expect(s.moved).toBeCloseTo(2 + 3.8, 1);
    expect(await page.evaluate(id => ENGINE.levelAt(ENGINE.G.models[id].x, ENGINE.G.models[id].z), a)).toBe(1.9);
  });
  test('too little Move left: no climb', async ({ app }) => {
    const { page } = app;
    await table(page, { LEDGES: [SHELF] });
    const a = await put(page, W(0), 0, 2);
    expect(await move(page, a, 0, -1)).toBe(false);
  });
  test('a 1 going up: Prone at the foot; a 1 coming down: Prone below with Falling Damage', async ({ app }) => {
    const { page } = app;
    await table(page, { LEDGES: [SHELF] });
    const a = await put(page, W(0), 0, 1), b = await put(page, W(1), 3, -1);
    await dice(page, 1);
    await move(page, a, 0, -1);
    const s = await state(page, a);
    expect(s.prone).toBe(true); expect(s.z).toBeGreaterThan(.49); expect(s.act).toBe(2);
    await dice(page, 1, 6, 6);                     // falls, and the Strength 3 hit wounds
    await move(page, b, 3, 1);
    const t = await state(page, b);
    expect(t.z).toBeGreaterThan(.49);
    expect(t.alive).toBe(false);
  });
  test('Cavalry cannot climb, and no base may hang over the edge', async ({ app }) => {
    const { page } = app;
    await table(page, { LEDGES: [[-5, -5, 5, 0, 2.5]] });
    const a = await put(page, W(0), 0, 2), b = await put(page, W(1), 3, -1);
    const e = await page.evaluate(({ a, b }) => { const m = ENGINE.G.models[a], n = ENGINE.G.models[b]; m.mount = { key: 'horse', alive: 1 }; m.height = 2.35; ENGINE.G.ver++;
      return [!!ENGINE.findPath(m, 0, -2.5, 'move').err, ENGINE.findPath(n, 3, -.2, 'move').err]; }, { a, b });
    expect(e[0]).toBe(true);
    expect(e[1]).toContain('edge of the ledge');
  });
});

/* one Good attacker against one Evil defender behind the barricade, ready to fight */
async function wallFight(page, extra = {}) {
  await table(page, Object.assign({ LOWWALLS: [BARR] }, extra));
  const d = await put(page, ORC(0), 0, -.72), a = await put(page, W(0), 0, 3);
  expect(await charge(page, a, d)).toBe(true);
  return { a, d };
}
async function fight(page, ...rolls) {
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.pairCombats(); });
  await dice(page, ...rolls);
  await page.evaluate(() => { ENGINE.openCombat(ENGINE.G.fights.find(f => !f.done)); });
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(60);
    const more = await page.evaluate(() => { const b = document.querySelector('#duelGo, #duelClose') || document.querySelector('#modal:not([hidden]) .seal'); if (!document.getElementById('modal').hidden && b) { b.disabled = false; b.click(); return true; } return false; });
    if (!more) break;
  }
}

test.describe('defended positions', () => {
  test('charging over a barricade: against the far side, engaged, and only one attacker', async ({ app }) => {
    const { page } = app;
    const { a, d } = await wallFight(page);
    const s = await state(page, a);
    expect(s.engaged).toBe(true);
    expect(s.z).toBeGreaterThan(.69); expect(s.z).toBeLessThan(.76);
    expect(s.jumped).toBe(false);
    const b = await put(page, W(1), 1.2, 3);
    expect(await page.evaluate(({ b, d }) => !!ENGINE.overSpot(ENGINE.G.models[b], ENGINE.G.models[d]), { b, d })).toBe(false);
  });
  test('nobody crosses the barricade inside the defender’s Control Zone', async ({ app }) => {
    const { page } = app;
    await table(page, { LOWWALLS: [BARR] });
    await put(page, ORC(0), 0, -.72);
    const a = await put(page, W(0), 1.3, 2), b = await put(page, W(1), 3.2, 2);
    const e = await page.evaluate(({ a, b }) => [ENGINE.findPath(ENGINE.G.models[a], 1.3, -2, 'move'), ENGINE.findPath(ENGINE.G.models[b], 3.2, -2, 'move')].map(p => p.err ? 'no' : ENGINE.crossings(ENGINE.G.models[a], p.pts).map(c => c.kind).join()), { a, b });
    expect(e[1]).toBe('jump');
    expect(await page.evaluate(() => ENGINE.holders(ENGINE.G.models.find(m => m.side === 'good')).length)).toBe(1);
  });
  test('the attacker wins: a 4+ to get past the barrier, then he Backs Away and the defender stays', async ({ app }) => {
    const { page, errors } = app;
    const { a, d } = await wallFight(page);
    await fight(page, 6, 1, 3);                   // Duel 6-1, In The Way 3: the Strike hits the barricade
    const s = await state(page, a), t = await state(page, d);
    expect(await diceLeft(page)).toBe(0);
    expect(t.alive).toBe(true); expect(t.z).toBeCloseTo(-.72, 2);
    expect(s.z).toBeCloseTo(1.71, 1);
    expect(errors).toEqual([]);
  });
  test('the attacker slays the defender and takes his place', async ({ app }) => {
    const { page, errors } = app;
    const { a, d } = await wallFight(page);
    await fight(page, 6, 1, 4, 6);
    expect((await state(page, d)).alive).toBe(false);
    expect((await state(page, a)).z).toBeCloseTo(-.72, 2);
    expect(errors).toEqual([]);
  });
  test('the defender wins: he strikes without a test, and the attacker still Backs Away', async ({ app }) => {
    const { page } = app;
    const { a, d } = await wallFight(page);
    await fight(page, 1, 6, 1);
    expect(await diceLeft(page)).toBe(0);
    expect((await state(page, a)).z).toBeCloseTo(1.71, 1);
    expect((await state(page, d)).z).toBeCloseTo(-.72, 2);
  });
  test('charged on his own side as well, the fight is an ordinary one', async ({ app }) => {
    const { page } = app;
    await wallFight(page);
    const b = await put(page, W(1), 0, -3), d = await page.evaluate(() => ENGINE.G.links[0].d);
    expect(await charge(page, b, d)).toBe(true);
    const r = await page.evaluate(() => { ENGINE.pairCombats(); const B = ENGINE.barrierOf(ENGINE.G.fights[0]); return [ENGINE.G.fights.length, B.safe, B.cross]; });
    expect(r).toEqual([1, false, true]);
  });
  test('a model at the edge of a ledge defends it; a ledge taller than the attacker keeps him out', async ({ app }) => {
    const { page } = app;
    await table(page, { LEDGES: [[-5, -5, 0, 0, 1.1], [2, -5, 8, 0, 1.9]] });
    const d = await put(page, ORC(0), -2, -.55), a = await put(page, W(0), -2, 3), d2 = await put(page, ORC(1), 5, -.55), b = await put(page, W(1), 5, 3);
    expect(await charge(page, a, d)).toBe(true);
    const s = await state(page, a);
    expect(s.engaged).toBe(true); expect(s.z).toBeCloseTo(.51, 1);
    expect(await page.evaluate(() => { ENGINE.pairCombats(); return ENGINE.barrierOf(ENGINE.G.fights[0]).what; })).toBe('ledge');
    expect(await page.evaluate(({ b, d2 }) => !!ENGINE.overSpot(ENGINE.G.models[b], ENGINE.G.models[d2]), { b, d2 })).toBe(false);
  });
  test('a doorway: the defender counts as behind a Barrier and only one attacker per side fits', async ({ app }) => {
    const { page } = app;
    await table(page, { WALLS: [[-6, -.2, -.9, .2, 2], [.9, -.2, 6, .2, 2]], DOORS: [[-.9, -.2, .9, .2]] });
    const d = await put(page, ORC(0), 0, 0), a = await put(page, W(0), 0, 3), b = await put(page, W(1), 1.2, 3);
    expect(await charge(page, a, d)).toBe(true);
    const r = await page.evaluate(({ b, d }) => { ENGINE.pairCombats(); const B = ENGINE.barrierOf(ENGINE.G.fights[0]); return [B.what, B.safe, !!ENGINE.chargeSpot(ENGINE.G.models[b], ENGINE.G.models[d])]; }, { b, d });
    expect(r).toEqual(['doorway', true, false]);
  });
  test('a doorway two models could stand in cannot be defended', async ({ app }) => {
    const { page } = app;
    await table(page, { WALLS: [[-6, -.2, -1.1, .2, 2], [1.1, -.2, 6, .2, 2]], DOORS: [[-1.1, -.2, 1.1, .2]] });
    const d = await put(page, ORC(0), 0, 0), a = await put(page, W(0), 0, 3);
    await charge(page, a, d);
    expect(await page.evaluate(() => { ENGINE.pairCombats(); return ENGINE.barrierOf(ENGINE.G.fights[0]); })).toBe(null);
  });
});

test.describe('Making Way', () => {
  test('a Prone friend may Make Way, up to 1″; one who cannot move may not', async ({ app }) => {
    const { page } = app;
    await table(page, { WALLS: [[-.9, -3, -.6, 3, 2], [.6, -3, .9, 3, 2]] });   // a corridor: only straight back
    const l = await put(page, W(0), 0, 0), w = await put(page, ORC(0), 0, 1.02), f = await put(page, W(1), 0, -1.3);
    const run = set => page.evaluate(({ l, w, f, set }) => { const M = ENGINE.G.models; Object.assign(M[f], { prone: 0 }); M[f].fx.transfix = 0; if (set === 'prone') M[f].prone = 1; if (set === 'transfix') M[f].fx.transfix = 1; ENGINE.G.ver++;
      const s = ENGINE.backAwaySpot(M[l], [M[w]]); return s && s.mw.length ? +Math.hypot(s.mw[0].x - M[f].x, s.mw[0].z - M[f].z).toFixed(1) : null; }, { l, w, f, set });
    expect(await run('')).toBeCloseTo(.7, 0);
    expect(await run('prone')).toBeLessThanOrEqual(1);
    expect(await run('transfix')).toBe(null);
  });
});
