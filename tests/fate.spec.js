// Fate is optional: a player is asked before each Fate roll and may keep the point; the NPC spends it.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const CAP = 0, ORC_CAP = 5;   // SMALL: 0 Captain of Minas Tirith, 1-4 Warriors | 5 Orc Captain, 6-9 Orc Warriors

// A Strength 10 hit on the model; the dice are queued beforehand. Resolves when the Wound is dealt with.
const hit = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; m.M = 0; m.x = 0; m.z = 0;
  window.__hit = ENGINE.woundRoll({ str: 10, tgt: m, groups: [], label: 'test', noMight: 1 }); }, id);
const state = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { w: m.w, F: m.F }; }, id);

test.describe('Fate rolls are optional', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page);
    await app.page.evaluate(() => { window.WT_TEST_FATE = ''; ENGINE.G.models.forEach(m => { m.F = 2; m.w = 2; }); });
  });

  test('the player is asked, and saying no keeps the Fate point and takes the Wound', async ({ app }) => {
    const { page } = app;
    await dice(page, 6);                                   // the To Wound roll; no Fate dice is rolled
    await hit(page, CAP);
    await expect(page.locator('#box h3')).toHaveText('Spend Fate?');
    await page.locator('#box button[data-v="n"]').click();
    await page.evaluate(() => window.__hit);
    expect(await diceLeft(page)).toBe(0);
    expect(await state(page, CAP)).toEqual({ w: 1, F: 2 });
    expect(app.errors).toEqual([]);
  });

  test('saying yes spends the point and rolls; a failed roll asks again for the next point', async ({ app }) => {
    const { page } = app;
    await dice(page, 6, 2, 5);                             // To Wound; Fate 2 fails; Fate 5 saves
    await hit(page, CAP);
    await page.locator('#box button[data-v="y"]').click();
    await expect(page.locator('#box h3')).toHaveText('Spend Fate?');
    await expect(page.locator('#box')).toContainText('1 Fate left');
    await page.locator('#box button[data-v="y"]').click();
    await page.evaluate(() => window.__hit);
    expect(await diceLeft(page)).toBe(0);
    expect(await state(page, CAP)).toEqual({ w: 2, F: 0 });
  });

  test('the player may stop after a failed roll and keep the rest', async ({ app }) => {
    const { page } = app;
    await dice(page, 6, 3);                                // To Wound; Fate 3 fails
    await hit(page, CAP);
    await page.locator('#box button[data-v="y"]').click();
    await page.locator('#box button[data-v="n"]').click();
    await page.evaluate(() => window.__hit);
    expect(await state(page, CAP)).toEqual({ w: 1, F: 1 });
  });

  test('the NPC spends its Fate without a prompt', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { ENGINE.G.ctrl.evil = 'ai'; });
    await dice(page, 6, 4);                                // To Wound; Fate 4 saves
    await hit(page, ORC_CAP);
    await page.evaluate(() => window.__hit);
    expect(await page.locator('#modal').isHidden()).toBe(true);
    expect(await state(page, ORC_CAP)).toEqual({ w: 2, F: 1 });
  });
});
