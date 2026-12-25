// Casting and Resisting (Rules Manual p.81, p.114-116), checked with fixed dice:
// a Prone model cannot Cast, only one power per Activation, a natural 6 on a paid Will dice gives the Will back,
// and a lasting power ends when the caster reaches 0 Will.
const { test, expect, startSmall, dice } = require('./helpers');

const LA = {
  good: { key: 'LA', gen: 'Elendil, High King of Gondor and Arnor', warbands: [
    { hero: 'elendil', opts: [], f: [{ uid: 'num_w', n: 2, opt: 'shsp' }] },
    { hero: 'gilgalad', opts: [], f: [{ uid: 'riv_w', n: 1, opt: 'shsp' }, { uid: 'riv_w', n: 1, opt: 'kg' }] },
    { hero: 'isildur', opts: ['ring'], f: [] },
    { hero: 'elrond', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
const ELROND = 7, GIL = 3, ORC_CAP = 8;   // indexes in the Last Alliance roster (same order as lastalliance.spec.js)

test.describe('Casting and Resisting (Rules Manual p.81, p.114-116)', () => {
  test('a Prone model cannot Cast a Magical Power', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    const why = await page.evaluate(e => {
      const G = ENGINE.G; G.phase = 'move'; G.active = 'good'; G.models[e].prone = 1; G.ver++;
      return ENGINE.castable(G.models[e]);
    }, ELROND);
    expect(why).toBe('is Prone');
    expect(errors).toEqual([]);
  });

  test('a model casts only one power per Activation', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(e => { const G = ENGINE.G; G.phase = 'move'; G.active = 'good'; G.models[e].W = 3; G.ver++; }, ELROND);
    expect(await page.evaluate(e => ENGINE.castable(ENGINE.G.models[e]), ELROND)).toBe('ok');
    await dice(page, 6);   // Renew (casting value 3+): the first power succeeds
    await page.evaluate(async ({ e, g }) => { await ENGINE.castResolve(ENGINE.G.models[e], 'renew', 3, 1, ENGINE.G.models[g]); }, { e: ELROND, g: GIL });
    expect(await page.evaluate(e => ENGINE.castable(ENGINE.G.models[e]), ELROND)).toBe('has already used a power');
    expect(errors).toEqual([]);
  });

  test('Resist: a natural 6 on a Will dice the target paid for gives the Will back', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(({ e, t }) => { const G = ENGINE.G; G.models[t].W = 2; window.__w0 = G.models[t].W; window.__e = e; window.__t = t; }, { e: ELROND, t: ORC_CAP });
    await dice(page, 6);                                    // the one Will dice the target spends rolls a 6
    await page.evaluate(() => { window.__res = ENGINE.resist(ENGINE.G.models[window.__e], ENGINE.G.models[window.__t], 5, [], 'transfix'); });
    await page.locator('#box button[data-v="1"]').click();  // the target spends 1 Will
    const r = await page.evaluate(async () => ({ resisted: await window.__res, w0: window.__w0, w: ENGINE.G.models[window.__t].W }));
    expect(r.resisted).toBe(true);
    expect(r.w).toBe(r.w0);                                 // spent 1, got it back on the 6
    expect(errors).toEqual([]);
  });

  test('a lasting power ends when its caster reaches 0 Will', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(e => { const G = ENGINE.G; G.models[e].W = 1; G.powers.push({ caster: e, key: 'aura', dur: 'e' }); G.ver++; }, ELROND);
    await dice(page, 6);
    await page.evaluate(async ({ e, g }) => { await ENGINE.castResolve(ENGINE.G.models[e], 'renew', 3, 1, ENGINE.G.models[g]); }, { e: ELROND, g: GIL });
    const r = await page.evaluate(e => ({ w: ENGINE.G.models[e].W, aura: ENGINE.G.powers.some(p => p.caster === e && p.key === 'aura') }), ELROND);
    expect(r.w).toBe(0);
    expect(r.aura).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('Wrath of Bruinen can be Resisted (Rules Manual p.116)', () => {
  test('a Resist by the enemy Hero in range stops the whole Wrath: nobody is knocked Prone', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(({ e, t }) => { const G = ENGINE.G; G.models[e].x = 0; G.models[e].z = 0; G.models[t].x = 0; G.models[t].z = 2; G.models[t].W = 2; G.ver++; }, { e: ELROND, t: ORC_CAP });
    await dice(page, 6, 6);            // the casting die (4+) and the Resist die (a 6)
    await page.evaluate(() => { window.__b = ENGINE.castResolve(ENGINE.G.models[7], 'bruinen', 4, 1, ENGINE.G.models[7]); });
    await page.locator('#box button[data-v="1"]').click();   // the orc Captain spends 1 Will to Resist
    await page.evaluate(() => window.__b);
    const r = await page.evaluate(({ t }) => ({ prone: !!ENGINE.G.models[t].prone, alive: !!ENGINE.G.models[t].alive }), { t: ORC_CAP });
    expect(r.prone).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('Wrath of Bruinen: the defending player chooses the Resisting model', () => {
  test('with two enemies in range the defender picks which one may Resist; picking the warrior (no Will) lets the Wrath through', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(({ e, t, w }) => {
      const G = ENGINE.G; G.models[e].x = 0; G.models[e].z = 0;
      G.models[t].x = 0; G.models[t].z = 2; G.models[t].W = 2;
      G.models[w].x = 1; G.models[w].z = 2; G.ver++;
    }, { e: ELROND, t: ORC_CAP, w: ORC_CAP + 1 });
    // the casting die, then 6s for every later roll (the Strength 2 hits): no Resist is rolled if the warrior is chosen,
    // and a queue that runs out would fall back to random dice
    await dice(page, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { window.__b = ENGINE.castResolve(ENGINE.G.models[7], 'bruinen', 4, 1, ENGINE.G.models[7]); });
    await page.locator('#box button[data-v="1"]').click(); // defender picks the warrior
    await page.evaluate(() => window.__b);
    const r = await page.evaluate(({ t, w }) => ({ cap: !!ENGINE.G.models[t].prone, war: !!ENGINE.G.models[w].prone, warAlive: !!ENGINE.G.models[w].alive }), { t: ORC_CAP, w: ORC_CAP + 1 });
    expect(r.cap).toBe(true);
    // the S2 hit takes the warrior down (Prone, or removed if its wound is lost)
    expect(r.war || !r.warAlive).toBe(true);
    expect(errors).toEqual([]);
  });
});
