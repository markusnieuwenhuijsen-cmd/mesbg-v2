// Might on a To Wound roll (Rules Manual p.77): a Hero with Might may spend it to turn a failed To Wound roll into a wound.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('a Hero with 1 Might spends it to make a To Wound roll that failed by 1', async ({ app }) => {
  const { page } = app;
  await dice(page, 3, 4, 6, 6, 6, 6);          // To Wound 3 (needs 4): fails by 1; the Might is spent; then the wound dice
  await page.evaluate(() => { const G = ENGINE.G; const cap = G.models[0], orc = G.models[6];
    cap.M = 1; cap.freeM = 0; cap.F = 0; orc.F = 0; orc.x = 0; orc.z = 10; cap.x = 0; cap.z = 4;
    G.phase = 'fight'; G.active = G.priority; G.ver++;
    window.__hit = ENGINE.woundRoll({ src: cap, str: 4, tgt: orc, groups: [], label: 'To Wound test' }); });
  const yes = page.locator('#box button[data-v="y"]');
  await expect(yes.first()).toBeVisible({ timeout: 10000 });
  await yes.first().click();
  await page.evaluate(() => window.__hit);
  expect(await page.evaluate(() => ENGINE.G.models[0].M)).toBe(0);
});
