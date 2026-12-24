// The losing player chooses the Back Away (Rules Manual p.33-35): every legal line is offered, the suggested one first.
// The NPC keeps its own choice (see backaway.spec.js for the automatic cases).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];
async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z }; }, id);

test.beforeEach(async ({ app }) => { await startSmall(app.page); await app.page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; }); });

test('the player picks a different Back Away from the suggested one', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9]]);
  await dice(page, 1, 6, 1, 1, 1, 1);          // Evil wins the Duel
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  const box = page.locator('#box');
  await expect(box).toContainText('choose the Back Away');
  const btns = box.locator('button[data-v]');
  expect(await btns.count()).toBeGreaterThan(1);
  await page.screenshot({ path: 'test-results/backaway-choice.png' });
  await btns.nth(1).click();
  await page.evaluate(() => window.__fight);
  const p = await pos(page, MT[0]);
  expect(Math.hypot(p.x, p.z - 10)).toBeCloseTo(1, 1);   // one inch
  expect(Math.abs(p.x)).toBeGreaterThan(.1);             // turned aside, not straight back: the player's choice
  expect(app.errors).toEqual([]);
});

test('the suggested Back Away is the first button and goes straight back', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT[0], 0, 10], [ORC[0], 0, 9]]);
  await dice(page, 1, 6, 1, 1, 1, 1);
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await expect(page.locator('#box')).toContainText('choose the Back Away');
  await page.locator('#box button[data-v="0"]').click();
  await page.evaluate(() => window.__fight);
  const p = await pos(page, MT[0]);
  expect(Math.abs(p.x)).toBeLessThan(.01);
  expect(p.z).toBeCloseTo(11, 1);
  expect(app.errors).toEqual([]);
});

