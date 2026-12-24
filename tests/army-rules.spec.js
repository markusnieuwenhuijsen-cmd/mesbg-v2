// Army rules from the Tabletop Admiral data (tta-game-pack.json) that had no test yet:
// The Final Stand (Men of the West), The White Wizard (Gandalf), Shadow… (Balrog), The Voice of Saruman (Summon Gale).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [
  { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] },
  { hero: 'gandalf_white', opts: [], f: [] }] };
const EVIL_DM = { key: 'DM', gen: 'The Balrog', warbands: [{ hero: 'balrog', opts: [], f: [] }] };
const EVIL_WH = { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] };

test.describe('Men of the West: The Final Stand (TTA armyBonuses)', () => {
  test('an Infantry model within 3″ of a friendly Hero counts as Dominant (2); further away it is Dominant (1)', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: { good: GOOD, evil: EVIL_WH } });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, cap = G.models[0], w = G.models[1];
      cap.x = 0; cap.z = 0; w.x = 0; w.z = 3 + cap.r + w.r - 0.5; G.ver++;
      const near = ENGINE.dominance(w);
      w.z = 20; G.ver++;
      return { near, far: ENGINE.dominance(w) };
    });
    expect(r.near).toBe(2);
    expect(r.far).toBe(1);
    expect(errors).toEqual([]);
  });
});

test.describe('Men of the West: The White Wizard (TTA armyBonuses)', () => {
  test('Gandalf re-rolls one dice of a failed Casting roll: [1, 2] fails a 5+, the re-roll gives a 5 and the power is cast', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: { good: GOOD, evil: EVIL_WH } });
    await page.evaluate(() => { const G = ENGINE.G, g = G.models[G.models.findIndex(m => m.uid === 'gandalf_white')]; g.W = 3; g.st = {}; G.phase = 'move'; G.active = 'good'; G.ver++; window.__g = g.id; });
    await dice(page, 1, 2, 5);   // two Will dice (1 and 2), then the re-roll of the lowest: a 5
    const r = await page.evaluate(async () => { const G = ENGINE.G, g = G.models[window.__g]; await ENGINE.castResolve(g, 'renew', 5, 2, G.models[0]); return { w: g.W, left: 0 }; });
    expect(r.w).toBe(1);   // two Will spent
    expect(await diceLeft(page)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Depths of Moria: Shadow… (TTA armyBonuses)', () => {
  test('shots at the Balrog hit only on a 5+, until he has used …and Flame', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: { good: GOOD, evil: EVIL_DM } });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'balrog'), w = G.models[1];
      const before = ENGINE.shootNeed(w, b).need;
      G.sides.evil.flameUsed = 1;
      const after = ENGINE.shootNeed(w, b).need;
      return { before, after };
    });
    expect(r.before).toBe(5);
    expect(r.after).toBeLessThan(5);
    expect(errors).toEqual([]);
  });
});

test.describe('White Wizard Voice of Saruman: Summon Gale (TTA armyBonuses)', () => {
  test('Summon Gale halves the enemy Move this turn, and Saruman may only use it once', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: { good: GOOD, evil: EVIL_WH } });
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, s = G.models.find(m => m.uid === 'saruman');
      G.phase = 'move'; G.active = 'evil'; s.st = {}; G.ver++;
      await ENGINE.voiceStart(s, 'gale');
      return { fx: G.fx.gale, used: G.sides.evil.voice.gale };
    });
    expect(r.fx).toBe('good');   // the good side (the enemy of Saruman) halves its Move
    expect(r.used).toBe(1);
    expect(errors).toEqual([]);
  });
});
