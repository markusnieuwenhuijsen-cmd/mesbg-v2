// Numenor: the three army bonuses (TTA text). Blood of Numenor, The Resolve of Men and The Line of Kings. Units are the Last Alliance ones.
const { test, expect, startSmall } = require('./helpers');

const NUM = {
  good: { key: 'NUM', gen: 'Elendil, High King of Gondor and Arnor', warbands: [
    { hero: 'elendil', opts: [], f: [{ uid: 'num_w', n: 4 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Numenor: army bonuses', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: NUM }); });

  test('Blood of Numenor: a Numenor warrior within 6" of Elendil is Resistant to Magic; a far one is not', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, el = G.models.find(m => m.uid === 'elendil'), w = G.models.filter(m => m.uid === 'num_w');
      el.x = 0; el.z = 15; w[0].x = 2; w[0].z = 15; w[1].x = 0; w[1].z = -20; G.ver++;
      return { near: ENGINE.armyResist(w[0]), far: ENGINE.armyResist(w[1]) };
    });
    expect(r.near).toBe(true);
    expect(r.far).toBeFalsy();
  });

  test('The Resolve of Men: Numenor models get +1 on their Courage tests', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, w = G.models.find(m => m.uid === 'num_w');
      return ENGINE.courageBonus(w, 'test');
    });
    expect(r).toBeGreaterThanOrEqual(1);
  });

  test('The Line of Kings: the Unique General gains General Hunter', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, el = G.models.find(m => m.uid === 'elendil'), w = G.models.find(m => m.uid === 'num_w');
      el.general = 1; w.general = 0;
      return { elendil: !!ENGINE.flag(el, 'generalHunter'), warrior: !!ENGINE.flag(w, 'generalHunter') };
    });
    expect(r.elendil).toBe(true);
    expect(r.warrior).toBe(false);
  });
});
