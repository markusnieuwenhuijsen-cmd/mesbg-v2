// A model never ends its move, Back Away or Make Way with its base in or through a ruined wall.
const { test, expect, startSmall, put } = require('./helpers');

test.describe('walls', () => {
  const sides = {
    good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
  };
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides, map: 'classic' }); });

  test('Back Away, charges and moves never leave a base in a wall, from any side of it', async ({ app }) => {
    const { page } = app;
    const bad = await page.evaluate(() => {
      const G = ENGINE.G, out = { checked: 0, inWall: [] };
      const gap = (x, z) => { let g = 9; for (const w of ENGINE.WALLS) g = Math.min(g, Math.hypot(Math.max(w[0] - x, 0, x - w[2]), Math.max(w[1] - z, 0, z - w[3]))); return g; };
      for (let k = 0; k < 600; k++) {
        const wl = ENGINE.WALLS[k % ENGINE.WALLS.length], side = k % 4;
        const cx = (wl[0] + wl[2]) / 2, cz = (wl[1] + wl[3]) / 2;
        const x = cx + (Math.random() - .5) * 4, z = cz + (Math.random() - .5) * 4;
        const m = G.models[1 + (k % 4)], e = G.models[6 + (k % 4)];
        m.x = x; m.z = z; e.x = x + [1.2, -1.2, 0, 0][side]; e.z = z + [0, 0, 1.2, -1.2][side]; G.ver++;
        if (ENGINE.blockedAt(m.x, m.z, m)) continue;
        out.checked++;
        const sp = ENGINE.backAwaySpot(m, [e]);
        if (sp && gap(sp.x, sp.z) < m.r + .08) out.inWall.push(['back', k]);
        const c = ENGINE.chargeSpot(m, e);
        if (c && gap(c.x, c.z) < m.r + .08) out.inWall.push(['charge', k]);
      }
      return out;
    });
    expect(bad.checked).toBeGreaterThan(100);
    expect(bad.inWall).toEqual([]);
  });

  test('a loser with a wall behind it and enemies in front backs away along the wall or is Trapped, never into it', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, wl = ENGINE.WALLS[0], m = G.models[1], e = G.models[6];
      const cx = (wl[0] + wl[2]) / 2, cz = wl[3] + m.r + .15;  // right against the wall's far face
      m.x = cx; m.z = cz; e.x = cx; e.z = cz + 1.1; G.ver++;
      const sp = ENGINE.backAwaySpot(m, [e]);
      return sp ? { x: sp.x, z: sp.z, wallBlock: ENGINE.blockedAt(sp.x, sp.z, m) } : null;
    });
    if (r) expect(r.wallBlock).toBe('');
  });
});
