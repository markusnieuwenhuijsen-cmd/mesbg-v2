// Heroic Combat: after winning, the Hero may move again. The table shows where he can go just as in the Move Phase.
const { test, expect, startSmall } = require('./helpers');

const CAP = 0, ORC = 6;

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

// the circles drawn under the selected model: their centres and radii
const circles = page => page.evaluate(() => ENGINE.selG.children.map(l => {
  const p = l.geometry.attributes.position, n = p.count, xs = [], zs = [];
  for (let i = 0; i < n; i++) { xs.push(p.getX(i)); zs.push(p.getZ(i)); }
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  return { cx, cz, r: Math.hypot(xs[0] - cx, zs[0] - cz) };
}));

test('a Hero making a Heroic Combat move gets the same reach circle as in the Move Phase', async ({ app }) => {
  const { page } = app;
  const want = await page.evaluate(id => {
    const G = ENGINE.G, m = G.models[id]; m.x = 0; m.z = 10; G.models[6].x = 5; G.models[6].z = 4; G.ver++;
    G.phase = 'fight'; G.active = 'good'; G.fights = [];
    ENGINE.startHcMove([id]); ENGINE.refresh();
    return { mv: ENGINE.S(m).mv, r: m.r, budget: ENGINE.moveBudget(m) };
  }, CAP);
  expect(want.budget).toBe(want.mv);
  const c = await circles(page);
  expect(c.some(o => Math.abs(o.cx) < .05 && Math.abs(o.cz - 10) < .05 && Math.abs(o.r - (want.mv + want.r)) < .05)).toBe(true);
  // the enemy's Control Zone is shown too
  expect(c.some(o => Math.abs(o.cx - 5) < .05 && Math.abs(o.cz - 4) < .05)).toBe(true);
  expect(app.errors).toEqual([]);
});

test('a Barge move shows the D3+3 reach, not the full Move', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(id => {
    const G = ENGINE.G, m = G.models[id]; m.x = 0; m.z = 10; G.ver++;
    G.phase = 'fight'; G.active = 'good'; G.fights = [];
    ENGINE.startHcMove([id], 4, 'Barge'); ENGINE.refresh();
    return { r: m.r, budget: ENGINE.moveBudget(m) };
  }, CAP);
  expect(r.budget).toBe(4);
  expect((await circles(page)).some(o => Math.abs(o.r - (4 + r.r)) < .05)).toBe(true);
});

test('a Heroic Combat charge reaches an enemy within the Hero\'s Move', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(async ({ id, e }) => {
    const G = ENGINE.G, m = G.models[id], o = G.models[e]; m.x = 0; m.z = 10; o.x = 0; o.z = 5; G.ver++;
    G.phase = 'fight'; G.active = 'good'; G.fights = [];
    ENGINE.startHcMove([id]);
    await ENGINE.hcMoveTo(m, 0, 0, o);
    return ENGINE.edge(m, o);
  }, { id: CAP, e: ORC });
  expect(r).toBeLessThan(.07);
});
