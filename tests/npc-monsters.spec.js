// The NPC with its War Beasts, big monsters and fighting casters: mistakes found in the balance games of December 2026.
const { test, expect, startSmall, put, seedNpc } = require('./helpers');

const MOTW = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 6 }] }] };

test('a War Mûmak starts with an open way ahead on every battlefield and does not get stuck', async ({ app }) => {
  test.setTimeout(180000);
  const { page, errors } = app;
  await seedNpc(page, 11);
  const res = await page.evaluate(async good => {
    const out = [];
    for (const map of MAP_ORDER) {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil: { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: WTB.preset('LOM') } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true, training: true });
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'mumak');
      const blocked = ENGINE.blockedAt(b.x, b.z, b);
      let way = 0;
      for (let t = 1; t <= 2; t++) {
        G.models.forEach(m => { m.st = {}; }); G.turn = t; G.phase = 'move'; G.priority = G.active = 'evil'; G.cur = null; G.mv = { sub: 'normal', queue: [], hero: null }; G.ver++;
        const x = b.x, z = b.z; await AI.movePhase('evil'); way += Math.hypot(b.x - x, b.z - z);
      }
      out.push({ map, blocked, way });
    }
    return out;
  }, MOTW);
  for (const r of res) { expect(r.blocked, r.map).toBe(''); expect(r.way, r.map).toBeGreaterThan(8); }
  expect(errors).toEqual([]);
});

test('a War Mûmak tramples the enemy and steers clear of its own men', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: { good: MOTW, evil: { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: [{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', opt: 'sp', n: 8 }] }, { hero: 'suladan', opts: [], f: [{ uid: 'harad_warrior', opt: 'sp', n: 4 }] }] } } });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, b = G.models.find(m => m.uid === 'mumak'), own = G.models.filter(m => m.side === 'evil' && m.on == null && m !== b), foe = G.models.filter(m => m.side === 'good');
    b.x = 0; b.z = 19; G.models.filter(m => m.on === b.id).forEach(m => { m.x = 0; m.z = 19; });
    foe.slice(0, 3).forEach((m, i) => { m.x = -7 - i * 1.2; m.z = 19 + i * .2; });   // a file of three, to the left
    own.slice(0, 3).forEach((m, i) => { m.x = 7 + i * 1.2; m.z = 19 + i * .2; });    // friends, to the right
    G.priority = G.active = 'evil'; G.ver++;
    const p = AI.trampleTo(b), path = ENGINE.tramplePath(b, Math.atan2(p.x - b.x, p.z - b.z), 8);
    return { met: path.met.map(h => G.models[h.id].side), at: [b.x, b.z] };
  });
  expect(r.at).toEqual([0, 19]);   // looking ahead leaves it where it is
  expect(r.met).toContain('good');
  expect(r.met).not.toContain('evil');
});

test('the Witch-king goes forward with the line, a Shaman stays back', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: { good: MOTW, evil: { key: 'MM', gen: 'The Witch-king of Angmar', warbands: [{ hero: 'witchking', opts: ['crown'], f: [{ uid: 'mordor_orc', opt: 'sh', n: 4 }] }, { hero: 'mordor_shaman', opts: [], f: [] }] } } });
  await put(page, { side: 'good', uid: 'w_mt' }, 0, 14);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, v = (uid, z) => { const m = G.models.find(o => o.uid === uid); return AI._dbg.posValue(m, 0, z, 'evil', 3); };
    G.priority = 'good'; G.active = 'evil'; G.ver++;
    return { king: v('witchking', 7) - v('witchking', 1), shaman: v('mordor_shaman', 7) - v('mordor_shaman', 1) };
  });
  expect(r.king).toBeGreaterThan(0);
  expect(r.shaman).toBeLessThan(0);
});
