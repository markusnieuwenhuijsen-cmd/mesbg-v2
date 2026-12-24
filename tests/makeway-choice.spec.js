// Make Way is optional (Rules Manual p.35): when every straight Back Away needs a friend to Make Way, the player may decline
// and the model is Trapped instead. The NPC always takes the Make Way it can. Dice are not used: the choice is asked directly.
const { test, expect, startSmall } = require('./helpers');
const MT = [1, 2, 3, 4], ORC = [5, 6, 7, 8, 9, 10];
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }

test.beforeEach(async ({ app }) => { await startSmall(app.page); await app.page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; }); });

test('Make Way is optional: the player may decline and let the loser be Trapped', async ({ app }) => {
  const { page } = app;
  // the loser (a Captain) stands with a friend straight behind him and Orcs all round him: no line is free
  const ring = [[ORC[0], 60], [ORC[1], 120], [ORC[2], 180], [ORC[3], 240], [ORC[4], 300]];
  await place(page, [[MT[0], 0, 10], [MT[1], 0, 11]]);
  await place(page, ring.map(([id, deg]) => [id, 1.5 * Math.sin(deg * Math.PI / 180), 10 + 1.5 * Math.cos(deg * Math.PI / 180)]));
  const lines = await page.evaluate(id => { const G = ENGINE.G, l = G.models[id], w = G.models.filter(o => o.alive && o.side === 'evil'); return ENGINE.backAwayAll(l, w).map(c => c.mw.length); }, MT[0]);
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.every(n => n > 0)).toBe(true);   // precondition: every legal line needs a friend to Make Way
  await page.evaluate(id => { const G = ENGINE.G, l = G.models[id]; window.__bp = 'pending'; ENGINE.pickBackAway(l, G.models.filter(o => o.alive && o.side === 'evil')).then(r => { window.__bp = r ? 'moved' : 'trapped'; }); }, MT[0]);
  await expect(page.locator('#box button[data-v="n"]')).toBeVisible();
  await page.locator('#box button[data-v="n"]').click();
  await expect.poll(() => page.evaluate(() => window.__bp)).toBe('trapped');
  expect(app.errors).toEqual([]);
});
