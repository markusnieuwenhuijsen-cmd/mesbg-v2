// Leader of the Dragon Cult (Easterling Dragon Knight, TTA): the warband may only include Black Dragon Warriors (builder rule).
// Bone-breaker (Razgush, TTA): an enemy Elf engaged with him, or supporting a model engaged with him, gets no Elven bonus in a drawn roll-off.
const { test, expect, startSmall, dice } = require('./helpers');

const check = (page, key, wbs, limit = 500) => page.evaluate(({ key, wbs, limit }) => WTB.check('evil', { evil: wbs }, { evil: key }, limit), { key, wbs, limit });

test.describe('Leader of the Dragon Cult (builder)', () => {
  test('the Dragon Knight’s warband takes Black Dragon Warriors only', async ({ app }) => {
    const { page } = app;
    const ok = await check(page, 'LOM', [{ hero: 'dragon_knight', opts: [], f: [{ uid: 'black_dragon', n: 3 }] }]);
    expect(ok.err.filter(e => /Dragon Cult/.test(e))).toEqual([]);
    const bad = await check(page, 'LOM', [{ hero: 'dragon_knight', opts: [], f: [{ uid: 'black_dragon', n: 2 }, { uid: 'harad_warrior', n: 1 }] }]);
    expect(bad.err.some(e => /Black Dragon Warriors/.test(e))).toBe(true);
  });
});

const BB = { good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [] }, { hero: 'legolas', opts: [], f: [] }] },
  evil: { key: 'AGE', gen: 'Razgush, War Leader of the North', warbands: [{ hero: 'razgush', opts: [], f: [] }] } };

async function drawnRoll(page, sides, victim, noBone = false) {
  await startSmall(page, { sides });
  const ids = await page.evaluate(({ v, noBone }) => {
    const G = ENGINE.G;
    const l = G.models.find(m => m.uid === 'legolas'), e = G.models.find(m => m.uid === v);
    for (const [m, x, z] of [[l, 21, 10], [e, 21, 9.4]]) { m.x = x; m.z = z; }
    if (noBone) ENGINE.U(e).melee.boneBreaker = 0;   // control: the same fight without the Bone-breaker
    l.M = 0; e.M = 0;                 // no Might prompts in the test
    ENGINE.G.ver++;
    return { l: l.id, e: e.id };
  }, { v: victim, noBone });
  // every Duel die shows 3: the highest dice tie, so the drawn roll-off decides
  await dice(page, ...Array(40).fill(3));
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  // only the Duel decision is checked: wait for its log line, not for the Strikes (a Hero's Might prompt would block them)
  await page.waitForFunction(() => ENGINE.G.log.some(e => /tie, /.test(e.t || e.text || e || '')), null, { timeout: 15000 });
  return page.evaluate(() => ENGINE.G.log.slice(0, 40).map(e => e.t || e.text || e).join(' | '));
}

test.describe('Bone-breaker (Razgush, TTA)', () => {
  test('an Elven enemy of Razgush gets no Elven bonus in a drawn roll-off', async ({ app }) => {
    const { page, errors } = app;
    const log = await drawnRoll(page, BB, 'razgush');
    expect(log).not.toContain('Elven weapon');
    expect(log).toContain('tie, roll-off');
    expect(errors).toEqual([]);
  });
  test('without the Bone-breaker the Elven bonus still applies in a drawn roll-off', async ({ app }) => {
    const { page, errors } = app;
    const log = await drawnRoll(page, BB, 'razgush', true);
    expect(log).toContain('tie, Elven weapon');
    expect(errors).toEqual([]);
  });
});
