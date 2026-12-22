// The army builder for Dragons of the North and Desolator of the North: a Hero's options can be ticked.
// These armies have no warriors, so the warband card must still draw (it used to throw and hide the options).
const { test, expect } = require('./helpers');

for (const [name, viewport] of [['desktop', { width: 1280, height: 800 }], ['phone', { width: 412, height: 915 }]]) {
  test.describe(`builder on ${name}`, () => {
    test.use({ viewport });

    test('Dragons of the North: the Dragon’s options can all be ticked', async ({ app }) => {
      const { page, errors } = app;
      await page.evaluate(() => {
        WTB.R.lists.evil = 'DN'; WTB.R.sides.evil = [{ hero: 'dragon', opts: [], f: [] }, { hero: 'cave_drake', opts: [], f: [] }];
        WTB.R.limit = 1000; WTB.save(); window.showScreen('scrBuild');
        document.querySelector('.build').dataset.tab = 'evil';
      });
      await page.locator('[data-act="fold"][data-side="evil"]').first().click();
      const box = id => page.locator(`[data-act="hopt"][data-side="evil"][data-o="${id}"]`).first();
      for (const id of ['breath', 'fly', 'hide']) await box(id).check();
      const opts = await page.evaluate(() => WTB.R.sides.evil[0].opts);
      expect(opts.sort()).toEqual(['breath', 'fly', 'hide']);
      expect(errors).toEqual([]);
    });

    test('Dragons of the North: the General may take three options, another Dragon only two', async ({ app }) => {
      const { page } = app;
      await page.evaluate(() => {
        WTB.R.lists.evil = 'DN'; WTB.R.sides.evil = [{ hero: 'dragon', opts: ['breath', 'fly', 'hide'], f: [] }, { hero: 'dragon', opts: ['breath', 'fly'], f: [] }];
        WTB.R.limit = 1000; WTB.save(); window.showScreen('scrBuild');
      });
      const c = await page.evaluate(() => WTB.check('evil', WTB.R.sides, WTB.R.lists, 1000));
      expect(c.err).toEqual([]);
      await page.evaluate(() => { WTB.R.sides.evil[1].opts.push('hide'); });
      const c2 = await page.evaluate(() => WTB.check('evil', WTB.R.sides, WTB.R.lists, 1000));
      expect(c2.err.some(e => e.startsWith('A Dragon may take at most 2 options'))).toBe(true);
    });

    test('Desolator of the North: Smaug’s warband card draws without errors', async ({ app }) => {
      const { page, errors } = app;
      await page.evaluate(() => { WTB.R.lists.evil = 'DS'; WTB.R.sides.evil = WTB.preset('DS'); WTB.save(); window.showScreen('scrBuild'); document.querySelector('.build').dataset.tab = 'evil'; });
      await expect(page.locator('[data-act="fold"][data-side="evil"]').first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
