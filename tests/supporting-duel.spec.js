// Supporting (Rules Manual p.105): a spear-armed model not Engaged, in base contact with a friend who is Engaged, Supports that friend's Combat.
const { test, expect, startSmall } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a spear behind an Engaged friend is registered as Supporting that Combat after pairCombats', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; const put = (id, x, z) => { G.models[id].x = x; G.models[id].z = z; };
    put(0, 0, 10); put(6, 0, 9); put(1, 0.5, 13); put(2, -30, -30); put(3, -31, -30); put(4, -32, -30); put(7, -33, -30); put(8, -34, -30); put(9, -35, -30);
    G.models[1].gear.spear = 1; G.ver++;
    await ENGINE.doSupport(G.models[1], G.models[0], true);   // the move is asynchronous: await it
    G.phase = 'fight'; ENGINE.pairCombats();
    const f = G.fights.find(x => x.good.includes(0));
    return { sup: f.sup.good, supOf: f.supOf[1] };
  });
  expect(r.sup).toEqual([1]);
  expect(r.supOf).toBe(0);
});
