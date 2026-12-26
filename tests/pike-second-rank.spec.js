// A pike in the second rank Supports through the friend in front of it. Selecting that model
// shows its card, which names the friend it Supports.
const { test, expect, startSmall } = require('./helpers');

test('the card of a pike in the second rank names the friend it Supports', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page, { sides: {
    good: { key: 'LL', gen: 'Galadhrim Captain', warbands: [{ hero: 'gal_cap', opts: [], f: [{ uid: 'gal_w', opt: 'sh', n: 1 }, { uid: 'guard_gc', opt: null, n: 2 }] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
  } });
  const cards = await page.evaluate(() => {
    const G = ENGINE.G, foe = G.models.find(m => m.uid === 'orc_w'), front = G.models.find(m => m.uid === 'gal_w');
    const [first, second] = G.models.filter(m => m.uid === 'guard_gc');
    // a column: the enemy, the warrior who fights it, a pike, and a second pike behind that
    let z = 0, prev = null;
    for (const m of [foe, front, first, second]) { if (prev) z += prev.r + m.r + .005; m.x = 0; m.z = z; m.alive = 1; prev = m; }
    G.ver++;
    return [first, second].map(m => { ENGINE.select(m.id); ENGINE.refresh(); return document.getElementById('card').textContent; });
  });
  expect(cards[0]).toContain('supports Galadhrim Warrior with its pike');
  expect(cards[1]).toContain('supports Guard of the Galadhrim Court with its pike');
  expect(errors.filter(e => !/ERR_FAILED/.test(e))).toEqual([]);
});
