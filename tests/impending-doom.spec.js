// Sense of impending doom (The Mouth of Sauron, TTA): enemy models within 6″ cannot re-roll a 1 as part of a Duel Roll.
const { test, expect, startSmall } = require('./helpers');

const SIDES = { good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [] }] },
  evil: { key: 'BG', gen: 'The Mouth of Sauron', warbands: [{ hero: 'mouth', opts: [], f: [] }] } };

test.describe('Sense of impending doom (TTA keyword)', () => {
  test('a 1 is not re-rolled within 6″ of the Mouth, but is further away and a 2 is unaffected', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: SIDES });
    const r = await page.evaluate(() => {
      const G = ENGINE.G;
      const a = G.models.find(m => m.uid === 'aragorn'), mouth = G.models.find(m => m.uid === 'mouth');
      mouth.x = 0; mouth.z = 0;
      a.x = 3; a.z = 0;                   // within 6″ of the Mouth
      G.ver++;
      const near = { v: 1, mid: a.id };
      const near2 = { v: 2, mid: a.id };
      const inside = ENGINE.doomOn(a);
      const stopNear1 = ENGINE.doomStop(near), stopNear2 = ENGINE.doomStop(near2);
      a.x = 12; G.ver++;                  // out of range
      const far = ENGINE.doomOn(a), stopFar1 = ENGINE.doomStop(near);
      return { inside, stopNear1, stopNear2, far, stopFar1 };
    });
    expect(r.inside).toBe(true);
    expect(r.stopNear1).toBe(true);
    expect(r.stopNear2).toBe(false);
    expect(r.far).toBe(false);
    expect(r.stopFar1).toBe(false);
    expect(errors).toEqual([]);
  });
});
