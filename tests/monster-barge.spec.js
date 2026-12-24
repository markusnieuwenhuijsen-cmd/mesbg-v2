// Brutal Power Attack: Barge (Rules Manual p.91). Every enemy in the fight is pushed back 3″; one that cannot go the full 3″ is knocked Prone.
const { test, expect, startSmall } = require('./helpers');

const MT = 1, ORC = 6;
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('Barge pushes an enemy back the full 3″ in the open, and it is not knocked Prone', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 0, 0], [ORC, 0, 1.5]]);
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.active = ENGINE.G.priority; ENGINE.G.ver++; });
  const r = await page.evaluate(({ MT, ORC }) => {
    const G = ENGINE.G, w = G.models[MT], l = G.models[ORC];
    const before = ENGINE.edge(w, l), notes = [];
    ENGINE.doBarge(w, [l], notes);
    return { before, after: ENGINE.edge(w, l), prone: !!l.prone, alive: !!l.alive, notes };
  }, { MT, ORC });
  expect(r.after - r.before).toBeGreaterThanOrEqual(2.95);
  expect(r.prone).toBe(false);
  expect(r.alive).toBe(true);
  expect(app.errors).toEqual([]);
});

test('Barge: a model that can go the full 3″ in some direction must choose it, and is not knocked Prone', async ({ app }) => {
  const { page } = app;
  // the Orc stands at the table edge with the Monster straight in front: it can slide sideways and still go the full 3″
  const z0 = await page.evaluate(() => ENGINE.HALF);
  await place(page, [[MT, 0, z0 - 2.2], [ORC, 0, z0 - .6]]);
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.ver++; });
  const r = await page.evaluate(({ MT, ORC }) => {
    const G = ENGINE.G, w = G.models[MT], l = G.models[ORC];
    const x0 = l.x, z0 = l.z;
    ENGINE.doBarge(w, [l], []);
    return { moved: Math.hypot(l.x - x0, l.z - z0), prone: !!l.prone, alive: !!l.alive };
  }, { MT, ORC });
  expect(r.alive).toBe(true);
  expect(r.moved).toBeGreaterThanOrEqual(2.95);
  expect(r.prone).toBe(false);
  expect(app.errors).toEqual([]);
});
