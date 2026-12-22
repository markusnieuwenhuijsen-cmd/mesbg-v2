// A model may step over a low wall, hedge, barricade or ledge edge, but never ends its move with its base on one.
const { test, expect, startSmall } = require('./helpers');

test.describe('low walls', () => {
  const sides = {
    good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
  };
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides, map: 'classic' }); });

  test('no move, charge or Back Away ends with a base on a low wall, however tall the model', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, out = { checked: 0, onWall: [] };
      const onLow = (m, x, z) => ENGINE.LOWWALLS.some(w => x > w[0] - m.r && x < w[2] + m.r && z > w[1] - m.r && z < w[3] + m.r);
      for (let k = 0; k < 400; k++) {
        const w = ENGINE.LOWWALLS[k % ENGINE.LOWWALLS.length];
        const m = G.models[1 + (k % 4)], e = G.models[6 + (k % 4)];
        m.x = (w[0] + w[2]) / 2 + (Math.random() - .5) * 3; m.z = (w[1] + w[3]) / 2 + (Math.random() - .5) * 3;
        e.x = m.x + 1.5; e.z = m.z + (k % 2 ? 1.2 : -1.2); G.ver++;
        if (ENGINE.blockedAt(m.x, m.z, m, 0)) continue;
        out.checked++;
        const c = ENGINE.chargeSpot(m, e); if (c && onLow(m, c.x, c.z)) out.onWall.push(['charge', k]);
        const sp = ENGINE.backAwaySpot(m, [e]); if (sp && onLow(m, sp.x, sp.z)) out.onWall.push(['back', k]);
        const p = ENGINE.findPath(m, m.x + 3, m.z, 'move'); if (p && p.pts && onLow(m, p.pts[p.pts.length - 1][0], p.pts[p.pts.length - 1][1])) out.onWall.push(['move', k]);
      }
      return out;
    });
    expect(r.checked).toBeGreaterThan(50);
    expect(r.onWall).toEqual([]);
  });
});
