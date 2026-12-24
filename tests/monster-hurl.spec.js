// Brutal Power Attack: Hurl (Rules Manual p.92). D3 + the Strength difference is the distance; an Intelligence Test
// chooses the target; the hurled model suffers two Strength 6 hits and is knocked Prone.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const MT = 1, ORC = 6, ORC_CAP = 5;
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('Hurl: the hurled model is slain by its two Strength 6 hits and the hurler takes no hit', async ({ app }) => {
  const { page } = app;
  // the Orc Captain (Strength above a Warrior's) hurls Warrior MT at the Orc Warrior next to it
  await place(page, [[MT, 0, 0], [ORC, 0, 3], [ORC_CAP, 0, -3]]);
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.ver++; });
  // D3 = 1 (distance); Intelligence 6+6 passes; the first Strength 6 hit kills the Warrior, so the second is not rolled
  await dice(page, 1, 6, 6, 6);
  const r = await page.evaluate(({ h, w, lose }) => {
    const G = ENGINE.G;
    return ENGINE.doHurl(G.models[w], G.models[h], [G.models[lose]], [], []).then(() => ({ alive: !!G.models[h].alive }));
  }, { h: MT, w: ORC_CAP, lose: ORC });
  expect(r.alive).toBe(false);
  expect(await diceLeft(page)).toBe(0);
  expect(app.errors).toEqual([]);
});
