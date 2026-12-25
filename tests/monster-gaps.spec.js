// Brutal Power Attack Hurl (Rules Manual p.92): if the Intelligence Test is failed, the opposing player (the side of the
// hurled model) chooses the target, among its own models in Line of Sight within the Hurl Distance.
const { test, expect, startSmall, dice } = require('./helpers');

const MT = 1, MT2 = 2, MT3 = 3, ORC_CAP = 5;

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('Hurl: a failed Intelligence Test lets the hurled model\'s own side choose the target', async ({ app }) => {
  const { page } = app;
  // the Orc Captain at the origin hurls Warrior MT, who stands in front of him; Warriors MT2 and MT3 are both in reach
  await page.evaluate(([[a, ax, az], [b, bx, bz], [c, cx, cz], [d, dx, dz]]) => {
    const G = ENGINE.G;
    for (const [id, x, z] of [[a, ax, az], [b, bx, bz], [c, cx, cz], [d, dx, dz]]) { const m = G.models[id]; m.x = x; m.z = z; m.alive = 1; }
    G.phase = 'fight'; G.ver++;
  }, [[ORC_CAP, 0, 0], [MT, 0, 1.2], [MT2, 0, -1.7], [MT3, 1.5, -0.5]]);
  await dice(page, 1, 1, 1);                    // D3 = 1; Intelligence 1+1 fails, so the Warriors' side chooses
  const p = page.evaluate(() => {
    const G = ENGINE.G;
    return ENGINE.doHurl(G.models[5], G.models[1], 'good', [], []).then(() => G.log.map(e => e.t || e.text || e).join(' | '));
  });
  const pick = page.locator(`#box button.who[data-v="${MT2}"]`);
  await expect(pick).toBeVisible({ timeout: 20000 });
  await pick.click();
  const log = await p;
  expect(log).toContain('Isengard Orc Captain hurls Warrior of Minas Tirith at');
  const s = await page.evaluate(([b, c]) => ({ t: { prone: !!ENGINE.G.models[b].prone, alive: !!ENGINE.G.models[b].alive }, o: { prone: !!ENGINE.G.models[c].prone, alive: !!ENGINE.G.models[c].alive } }), [MT2, MT3]);
  expect(s.o).toEqual({ prone: false, alive: true });          // the Warrior that was not chosen is untouched
  expect(s.t.prone || !s.t.alive).toBe(true);                  // the chosen target is knocked Prone (or slain)
  expect(app.errors).toEqual([]);
});

// Barge (Rules Manual p.91): a model that cannot be pushed the full 3″ is knocked Prone where it stops.
test('Barge with no room for 3″ knocks the model Prone where it stops; with room it goes the full 3″ and stays up', async ({ app }) => {
  const { page } = app;
  const run = async (walled) => {
    await page.evaluate(([walled]) => {
      const G = ENGINE.G;
      ENGINE.WALLS.length = 0; ENGINE.LOWWALLS.length = 0;
      // walls on both sides and in front of the Warrior: the only way out is back, where the Orc Captain stands
      if (walled) ENGINE.WALLS.push([-3, 0.9, 3, 1.0, 3], [0.9, -3, 1.0, 3, 3], [-1.0, -3, -0.9, 3, 3]);
      const place = (id, x, z) => { const m = G.models[id]; m.x = x; m.z = z; m.alive = 1; m.prone = 0; };
      place(1, 0, 0);                      // Warrior of Minas Tirith, pushed away from the Captain
      place(5, 0, -1.1);                   // the Orc Captain, in base contact in front of it
      G.phase = 'fight'; G.ver++;
    }, [walled]);
    await page.evaluate(() => { const G = ENGINE.G; return ENGINE.doBarge(G.models[5], [G.models[1]], []); });
    return page.evaluate(() => { const m = ENGINE.G.models[1]; return { z: m.z, prone: !!m.prone }; });
  };
  const boxed = await run(true);
  expect(boxed.prone).toBe(true);
  expect(boxed.z).toBeLessThan(0.6);              // it could only move about 0.4″
  const open = await run(false);
  expect(open.prone).toBe(false);
  expect(open.z).toBeCloseTo(3, 0);               // a full 3″ back, still upright
  await page.evaluate(() => { ENGINE.WALLS.length = 0; });
  expect(app.errors).toEqual([]);
});
