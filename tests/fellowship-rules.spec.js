// The Fellowship army rules: "You have my sword", The Bond of Fellowship and Traverse the Wilderness. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const FP = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'gimli', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
const id = (page, uid) => page.evaluate(uid => ENGINE.G.models.find(m => m.uid === uid).id, uid);

test.describe('The Fellowship: army rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: FP }); });

  test('"You have my sword": Fellowship models are Fearless and the army is not Broken while Frodo lives', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn');
      const withFrodo = { fear: ENGINE.courageAuto(ar, 'test'), unbroken: ENGINE.unbrokenWhy('good') };
      G.models.find(m => m.uid === 'frodo').alive = 0; G.ver++;
      return { withFrodo, withoutFrodo: { fear: ENGINE.courageAuto(ar, 'test'), unbroken: ENGINE.unbrokenWhy('good') } };
    });
    expect(r.withFrodo.fear).toBe('Fearless');
    expect(r.withFrodo.unbroken).toContain('You have my sword');
    expect(r.withoutFrodo.fear).toBeFalsy();
    expect(r.withoutFrodo.unbroken).toBe('');
  });

  test('Traverse the Wilderness: Fellowship models gain Woodland Creature and Mountain Dweller', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const gi = ENGINE.G.models.find(m => m.uid === 'gimli');
      return { woodland: !!ENGINE.flag(gi, 'woodland'), mountain: !!ENGINE.flag(gi, 'mountain') };
    });
    expect(r.woodland).toBe(true);
    expect(r.mountain).toBe(true);
  });

  // Aragorn Strikes at Strength 4 into a Defence 5 model: a 5+ wounds. A first roll of 2 fails.
  const strike = page => page.evaluate(async () => {
    const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn'), orc = G.models.find(m => m.uid === 'orc_w');
    const groups = [];
    const ok = await ENGINE.woundRoll({ src: ar, str: 4, tgt: orc, part: 'rider', strike: 1, noMight: true, groups, label: 'Strike' });
    return { ok };
  });

  test('The Bond of Fellowship: a Fellowship model within 3" of another re-rolls a failed To Wound once', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => {
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn'), gi = G.models.find(m => m.uid === 'gimli'), orc = G.models.find(m => m.uid === 'orc_w');
      ar.x = 0; ar.z = 0; gi.x = 2; gi.z = 0; orc.x = 0; orc.z = 1.5; G.ver++;
    });
    await dice(page, 2, 6);
    const r = await strike(page);
    expect(r.ok).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });

  test('without a friend within 3" Aragorn does not re-roll', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => {
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn'), gi = G.models.find(m => m.uid === 'gimli'), orc = G.models.find(m => m.uid === 'orc_w');
      ar.x = 0; ar.z = 0; gi.x = 20; gi.z = 0; orc.x = 0; orc.z = 1.5; G.ver++;
    });
    await dice(page, 2, 6);
    const r = await strike(page);
    expect(r.ok).toBe(false);
    expect(await diceLeft(page)).toBe(1);
  });
});
