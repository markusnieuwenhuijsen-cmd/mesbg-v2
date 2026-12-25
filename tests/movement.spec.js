// Movement Phase rules: Move value, difficult terrain, Control Zones and charges.
const { test, expect, startSmall, put } = require('./helpers');

const W = n => ({ side: 'good', uid: 'w_mt', n });   // Warrior of Minas Tirith: Move 6", 25mm base
const ORC = n => ({ side: 'evil', uid: 'orc_w', n }); // Isengard Orc Warrior

async function move(page, id, x, z) {
  return page.evaluate(async ({ id, x, z }) => {
    const m = ENGINE.G.models[id], ok = await ENGINE.doMove(m, x, z);
    return { ok: ok === true, x: m.x, z: m.z, moved: m.st.moved };
  }, { id, x, z });
}

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a warrior moves up to its Move value of 6" and no further', async ({ app }) => {
  const { page } = app;
  const a = await put(page, W(0), 21, 14), b = await put(page, W(1), 19, 14);
  const r1 = await move(page, a, 21, 8);
  expect(r1.ok).toBe(true);
  expect(r1.moved).toBeCloseTo(6, 1);
  const r2 = await move(page, b, 19, 7.4);
  expect(r2.ok).toBe(false);
  expect([r2.x, r2.z]).toEqual([19, 14]);
  expect(app.errors).toEqual([]);
});

test('a model may move only once per turn', async ({ app }) => {
  const { page } = app;
  const a = await put(page, W(0), 21, 14);
  expect((await move(page, a, 21, 12)).ok).toBe(true);
  expect((await move(page, a, 21, 10)).ok).toBe(false);
});

test('only the side with the move may move', async ({ app }) => {
  const { page } = app;
  const o = await put(page, ORC(0), 21, -14);
  const r = await move(page, o, 21, -10);
  expect(r.ok).toBe(false);
  expect(await page.evaluate(id => ENGINE.canActivate(ENGINE.G.models[id]), o)).toBe('not their turn');
});

test('woods are difficult terrain: every inch costs two', async ({ app }) => {
  const { page } = app;
  const a = await put(page, W(0), -15.5, -14.5), b = await put(page, W(1), -16.5, -14.5);
  const cost = await page.evaluate(id => { const m = ENGINE.G.models[id]; return { inWood: ENGINE.inWood(m.x, m.z), mul: ENGINE.costMul(m, m.x, m.z), open: ENGINE.costMul(m, 20, 20) }; }, a);
  expect(cost).toEqual({ inWood: true, mul: 2, open: 1 });
  const r1 = await move(page, a, -15.5, -11.5);            // 3" through the woods = 6"
  expect(r1.ok).toBe(true);
  expect(r1.moved).toBeCloseTo(6, 0);
  const r2 = await move(page, b, -16.5, -11);              // 3.5" through the woods = 7": too far
  expect(r2.ok).toBe(false);
});

test('a model may not move into an enemy Control Zone (1") unless it charges', async ({ app }) => {
  const { page } = app;
  await put(page, ORC(0), 21, 4);
  const a = await put(page, W(0), 21, 9), b = await put(page, W(1), 22.5, 9);
  const into = await move(page, a, 21, 5.4);               // 0.4" from the orc
  expect(into.ok).toBe(false);
  const outside = await move(page, b, 22.5, 5.6);          // over 1" from the orc
  expect(outside.ok).toBe(true);
});

test('a charge ends in base contact and locks both models in combat', async ({ app }) => {
  const { page } = app;
  const o = await put(page, ORC(0), 21, 4), a = await put(page, W(0), 21, 9);
  const r = await page.evaluate(async ({ a, o }) => {
    const G = ENGINE.G, m = G.models[a], e = G.models[o];
    const ok = await ENGINE.doCharge(m, e);
    return { ok, touching: ENGINE.touching(m, e), charged: !!m.st.charged, engaged: ENGINE.engaged(e), canAct: ENGINE.canActivate(m) };
  }, { a, o });
  expect(r).toEqual({ ok: true, touching: true, charged: true, engaged: true, canAct: 'already activated' });
});

test('a model cannot charge an enemy beyond its Move value', async ({ app }) => {
  const { page } = app;
  const o = await put(page, ORC(0), 21, 0), a = await put(page, W(0), 21, 9);   // 8" between the bases
  const r = await page.evaluate(async ({ a, o }) => {
    const G = ENGINE.G, m = G.models[a];
    await ENGINE.doCharge(m, G.models[o]);
    return { z: m.z, charged: !!m.st.charged };
  }, { a, o });
  expect(r).toEqual({ z: 9, charged: false });
});

test('At the Double (Heroic March) adds 3" to the move', async ({ app }) => {
  const { page } = app;
  const a = await put(page, W(0), 21, 14);
  const budget = await page.evaluate(id => { const m = ENGINE.G.models[id]; const before = ENGINE.moveBudget(m); m.st.atDouble = id; return [before, ENGINE.moveBudget(m)]; }, a);
  expect(budget).toEqual([6, 9]);
});

test('a charge may not pass another model’s Control Zone on its way to the target (p.27-28)', async ({ app }) => {
  const { page } = app;
  const t = await put(page, ORC(0), 21, 4);     // the target
  const b = await put(page, ORC(1), 20, 7);     // a bystander beside the straight line, inside its Control Zone
  const a = await put(page, W(0), 21, 10);
  const r = await page.evaluate(({ a, t, b }) => {
    const G = ENGINE.G, m = G.models[a], tg = G.models[t], by = G.models[b];
    const spot = ENGINE.chargeSpot(m, tg);
    if (!spot) return { spot: false };
    let min = Infinity;
    for (let i = 1; i < spot.pts.length; i++) {
      const [x0, z0] = spot.pts[i - 1], [x1, z1] = spot.pts[i], n = 50;
      for (let k = 0; k <= n; k++) {
        const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
        min = Math.min(min, Math.hypot(x - by.x, z - by.z) - by.r - m.r);
      }
    }
    return { spot: true, min, ends: ENGINE.touching(m, tg) || Math.hypot(spot.x - tg.x, spot.z - tg.z) - tg.r - m.r < .05 };
  }, { a, t, b });
  // either it finds a way round the bystander's zone, or it has no way in at all; it never walks through the zone
  if (r.spot) { expect(r.min).toBeGreaterThanOrEqual(.98); expect(r.ends).toBe(true); }
  expect(app.errors).toEqual([]);
});

test('a charge inside its target’s Control Zone may ignore an overlapping zone (p.27-28, Examples 6-9)', async ({ app }) => {
  const { page } = app;
  const t = await put(page, ORC(0), 21, 4);      // the target
  const b = await put(page, ORC(1), 22.4, 4.9);  // its zone overlaps the target’s, and the straight route runs into it
  const a = await put(page, W(0), 21, 10);
  const r = await page.evaluate(({ a, t, b }) => {
    const G = ENGINE.G, m = G.models[a], tg = G.models[t], by = G.models[b];
    const spot = ENGINE.chargeSpot(m, tg);
    if (!spot) return { spot: false };
    // before the first point inside the target’s zone, the path may not enter the bystander’s zone
    const edgeTo = (x, z, o) => Math.hypot(x - o.x, z - o.z) - o.r - m.r;
    let entered = false, badBefore = Infinity, inside = false;
    for (let i = 1; i < spot.pts.length; i++) {
      const [x0, z0] = spot.pts[i - 1], [x1, z1] = spot.pts[i], n = 100;
      for (let k = 0; k <= n; k++) {
        const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
        if (!entered && edgeTo(x, z, tg) < 1 - 1e-3) entered = true;
        if (!entered) badBefore = Math.min(badBefore, edgeTo(x, z, by));
      }
    }
    return { spot: true, badBefore, entered, endsInContact: edgeTo(spot.x, spot.z, tg) < .05 };
  }, { a, t, b });
  if (r.spot) { expect(r.entered).toBe(true); expect(r.badBefore).toBeGreaterThanOrEqual(.9); expect(r.endsInContact).toBe(true); }   // the path is checked in steps of 0.1″: a little slack at the corner
  expect(app.errors).toEqual([]);
});

test('Difficult Terrain counts while any part of the base is in it, not only the centre (Rules Manual p.10)', async ({ app }) => {
  const { page } = app;
  const a = await put(page, W(0), -15.5, -14.5);
  const r = await page.evaluate(id => {
    const m = ENGINE.G.models[id], w = ENGINE.AREAS.find(q => q.kind === 'wood');
    // a spot just outside the wood: the centre is clear, but the edge of the base reaches into it
    const d = w.r + m.r * .5, x = w.x + d, z = w.z;
    return { centreOpen: !ENGINE.areaAt(x, z), mul: ENGINE.costMul(m, x, z), farOpen: ENGINE.costMul(m, w.x + w.r + m.r * 3, w.z) };
  }, a);
  expect(r).toEqual({ centreOpen: true, mul: 2, farOpen: 1 });
});
