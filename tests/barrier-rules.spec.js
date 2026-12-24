// Defended positions (Rules Manual p.38-40): a Barrier protects its defender only while the Combat is one attacker against one defender.
// If another model of the defender's side is in base contact with the attacker, the Barrier counts for nothing.
const { test, expect, startSmall } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('attacked from both sides (p.40): the Barrier gives no protection; the defender alone keeps it', async ({ app }) => {
  const { page } = app;
  const r = await page.evaluate(() => {
    const G = ENGINE.G, A = G.models[1], D = G.models[5], D2 = G.models[6];   // A: Good attacker; D and D2: Evil defender side
    A.x = 0; A.z = 0; D.x = 0; D.z = -1.2; D2.x = 2 * A.r; D2.z = 0;           // D2 stands in base contact with A
    G.links = [{ a: A.id, d: D.id, ax: A.x, az: A.z, dx: D.x, dz: D.z }];       // A charged D over a Barrier
    G.ver++;
    const alone = ENGINE.barrierOf({ good: [A.id], evil: [D.id] });
    const both = ENGINE.barrierOf({ good: [A.id], evil: [D.id, D2.id] });
    return { alone: alone && alone.safe, both: both && both.safe };
  });
  expect(r.alone).toBe(true);
  expect(r.both).toBe(false);
  expect(app.errors).toEqual([]);
});

test('a Prone model never defends a Barrier (p.39): the Barrier gives it no protection', async ({ app }) => {
  const { page } = app;
  const safe = await page.evaluate(() => {
    const G = ENGINE.G, A = G.models[1], D = G.models[5];
    A.x = 0; A.z = 0; D.x = 0; D.z = -1.2; D.prone = 1;
    G.links = [{ a: A.id, d: D.id, ax: A.x, az: A.z, dx: D.x, dz: D.z }];
    G.ver++;
    const B = ENGINE.barrierOf({ good: [A.id], evil: [D.id] });
    return B ? B.safe : null;
  });
  expect(safe).not.toBe(true);   // a Prone defender is no defended position
});
