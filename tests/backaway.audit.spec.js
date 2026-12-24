// Audit: random Duels, every Back Away checked against the Rules Manual points (Fight Phase, p.33-35).
const { test, expect, startSmall } = require('./helpers');
test('audit back away', async ({ app }) => { const { page } = app;
  await startSmall(page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] }, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } } });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, out = { n: 0, null: 0, bad: [], freeNull: 0, ex: [] };
    const ids = G.models.map(m => m.id);
    for (let k = 0; k < 3000; k++) {
      const L = G.models[1 + (k % 4)], W = G.models[6 + (k % 4)];
      const big = k % 5 === 0 ? .75 : .5; L.r = big;
      const cx = (Math.random() - .5) * 36, cz = (Math.random() - .5) * 36, ang = Math.random() * 6.28;
      G.models.forEach(o => { o.x = 40 + Math.random(); o.z = -40; });
      L.x = cx; L.z = cz; W.x = cx + Math.sin(ang) * (L.r + W.r); W.z = cz + Math.cos(ang) * (L.r + W.r);
      const extra = k % 3;   // 0: one winner, 1: a second winner, 2: a friend behind
      const others = [];
      if (extra >= 1) { const W2 = G.models[10 - 1 - (k % 2)] ; W2.side = 'evil'; W2.x = cx - Math.sin(ang) * (L.r + .5); W2.z = cz - Math.cos(ang) * (L.r + .5); others.push(W2); }
      if (extra === 2) { const F = G.models[2]; F.x = cx - Math.sin(ang) * (L.r + .5) * 1.0 + Math.cos(ang) * .6; F.z = cz - Math.cos(ang) * (L.r + .5) - Math.sin(ang) * .6; F.side = 'good'; }
      G.ver++;
      if (ENGINE.blockedAt(L.x, L.z, L, 1) || !ENGINE.touching(L, W)) continue;
      const winners = [W].concat(others);
      const sp = ENGINE.backAwaySpot(L, winners);
      out.n++;
      const foes = ENGINE.alive(ENGINE.other(L.side));
      if (!sp) {
        out.null++;
        // free straight line with no model, terrain, or foe contact at all
        let free = false;
        for (let a = 0; a < 36 && !free; a++) { const x = L.x + Math.sin(a * Math.PI / 18), z = L.z + Math.cos(a * Math.PI / 18);
          let ok = !foes.some(e => Math.hypot(x - e.x, z - e.z) - e.r - L.r <= .06);
          for (let i = 1; i <= 50 && ok; i++) { const q = L.x + (x - L.x) * i / 50, w = L.z + (z - L.z) * i / 50; const b = ENGINE.blockedAt(q, w, L, 1); if (b) ok = false; }   // every 0.02" (a wall band under 0.1" was stepped over before)
          if (ok) free = true; }
        if (free) { out.freeNull++; if (out.ex.length < 4) out.ex.push({ k, L: [L.x, L.z, L.r], W: [W.x, W.z], why: 'free line but Trapped' }); }
        continue;
      }
      const d = Math.hypot(sp.x - L.x, sp.z - L.z);
      const problems = [];
      if (Math.abs(d - 1) > .02 && (!sp.mw || !sp.mw.length)) problems.push('distance ' + d.toFixed(2));
      if (foes.some(e => Math.hypot(sp.x - e.x, sp.z - e.z) - e.r - L.r <= .06)) problems.push('ends in contact');
      const bl = ENGINE.blockedAt(sp.x, sp.z, L, 1); if (bl && bl !== 'another model') problems.push('ends on ' + bl);
      for (const w of sp.mw || []) { const o = G.models[w.id]; if (o.engaged || ENGINE.engaged(o)) problems.push('engaged friend makes way'); if (Math.hypot(w.x - o.x, w.z - o.z) > 1.001) problems.push('make way > 1'); }
      if (problems.length) { out.bad.push({ k, problems }); }
    }
    return { n: out.n, null: out.null, freeNull: out.freeNull, bad: out.bad.length, badEx: out.bad.slice(0, 5), ex: out.ex }; });
  expect(r.n).toBeGreaterThan(1000);
  expect(r.bad, JSON.stringify(r.badEx)).toBe(0);
  expect(r.freeNull, JSON.stringify(r.ex)).toBe(0);   // Trapped only when every straight line is blocked
});
