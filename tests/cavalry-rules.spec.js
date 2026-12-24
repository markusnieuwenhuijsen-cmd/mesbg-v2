// Cavalry (Rules Manual p.52-53): a rider moves with his Mount's Move Value, and in a Combat uses the Mount's
// Fight, Strength and Attacks where they are higher than his own.
const { test, expect, startSmall } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a rider moves at his Mount’s Move Value (a horse: 10″)', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(() => {
    const m = ENGINE.G.models[1];
    const before = ENGINE.S(m).mv;
    m.mount = { key: 'horse', alive: 1 }; ENGINE.G.ver++;
    return { before, after: ENGINE.S(m).mv };
  });
  expect(r.before).toBeLessThan(10);
  expect(r.after).toBe(10);
  expect(app.errors).toEqual([]);
});

test('in a Combat the rider uses the Mount’s Attacks where they are higher', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(() => {
    const m = ENGINE.G.models[1];
    m.mount = { key: 'horse', alive: 1 };
    const own = ENGINE.U(m).stats[5];
    // a horse has 0 Attacks: the rider keeps his own
    return { own, after: ENGINE.S(m).a };
  });
  expect(r.after).toBe(r.own);
});
