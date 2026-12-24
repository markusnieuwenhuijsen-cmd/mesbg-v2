// A docked choice in a battle: the Confirm row never covers a choice, on a phone in landscape or portrait.
const { test, expect, startSmall } = require('./helpers');

const rectsOverlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const [name, viewport] of [['landscape phone', { width: 844, height: 390 }], ['portrait phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('no choice button is under the Confirm row', async ({ app }) => {
      const { page } = app;
      await startSmall(page);
      await page.evaluate(() => {
        const M = ENGINE.G.models; M[0].x = -4; M[0].z = 6; ENGINE.snap(M[0]); ENGINE.G.ver++; ENGINE.refresh();
        ENGINE.declareHeroics('move');
      });
      await expect(page.locator('#box .dockbody')).toBeAttached();
      await expect(page.locator('#box .btnrow')).toBeVisible();
      const confirm = await page.locator('#box [data-v="ok"]').boundingBox();
      const labels = page.locator('#box .pills label');
      const n = await labels.count();
      expect(n).toBeGreaterThan(0);
      // each choice, scrolled into the list, must be clear of Confirm
      for (let i = 0; i < n; i++) {
        await labels.nth(i).scrollIntoViewIfNeeded();
        const c = await labels.nth(i).boundingBox();
        expect(rectsOverlap(c, confirm), `choice ${i} under Confirm`).toBe(false);
      }
      // Confirm itself is on screen
      expect(confirm.y + confirm.height).toBeLessThanOrEqual(viewport.height);
      expect(app.errors).toEqual([]);
    });
  });
}
