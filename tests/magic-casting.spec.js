// Casting and Resisting (Rules Manual p.81, p.114-116), checked with fixed dice:
// the number of Resist dice is chosen before the roll, with the free ones on top,
// a Prone model cannot Cast, only one power per Activation, a natural 6 on a paid Will dice gives the Will back,
// and a lasting power ends when the caster reaches 0 Will.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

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

  // start a Resist Test against a 5 and hand back its dialog; the answer is in window.__res
  const resistNow = (page, set) => page.evaluate(({ e, t, set }) => {
    const m = ENGINE.G.models[t]; Object.assign(m, { W: 2, M: 0, freeW: 0 }, set); if (set.free) UNITS[m.uid].flags.resistMagic = 1; ENGINE.G.ver++;
    window.__res = ENGINE.resist(ENGINE.G.models[e], m, 5, [], 'transfix'); window.__m = m;
  }, { e: ELROND, t: ORC_CAP, set });
  const outcome = page => page.evaluate(async () => ({ ok: await window.__res, W: window.__m.W, freeW: window.__m.freeW, mount: window.__m.mount && window.__m.mount.W }));
  const buttons = page => page.locator('#box .btnrow button');

  test('Resist: with Resistant to Magic the player chooses the total number of dice, and the first one is free', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await dice(page, 1, 2, 5);
    await resistNow(page, { free: 1 });
    await expect(buttons(page)).toHaveText(['1 dice · free', '2 dice · 1 Will', '3 dice · 2 Will']);
    await expect(page.locator('#box')).toContainText('1 dice free (Resistant to Magic)');
    expect(await diceLeft(page)).toBe(3);                   // nothing is rolled before the choice
    await buttons(page).nth(2).click();
    expect(await outcome(page)).toMatchObject({ ok: true, W: 0 });
    expect(await diceLeft(page)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('Resist: the free dice alone costs no Will, and its natural 6 gives none', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: LA });
    await dice(page, 6, 1);
    await resistNow(page, { free: 1 });
    await buttons(page).first().click();
    expect(await outcome(page)).toMatchObject({ ok: true, W: 2 });
    expect(await diceLeft(page)).toBe(1);
  });

  test('Resist: without a free dice the player may decline', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: LA });
    await dice(page, 6);
    await resistNow(page, {});
    await expect(buttons(page)).toHaveText(['Do not resist', '1 dice · 1 Will', '2 dice · 2 Will']);
    await buttons(page).first().click();
    expect(await outcome(page)).toMatchObject({ ok: false, W: 2 });
    expect(await diceLeft(page)).toBe(1);
  });

  test('Resist: a natural 6 on a Will Point that was free this turn gives nothing back', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: LA });
    await dice(page, 6, 1);
    await resistNow(page, { freeW: 1 });
    await buttons(page).nth(2).click();                     // the free Will Point rolls the 6, his own the 1
    expect(await outcome(page)).toMatchObject({ ok: true, W: 1, freeW: 0 });
  });

  test('Resist: a rider may spend the Will of his Hero Mount (Rules Manual p.75), and a 6 gives it back to the Mount', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: LA });
    await dice(page, 1, 6, 1);
    await resistNow(page, { mount: { key: 'shadowfax', w: 1, alive: 1, W: 2, F: 1 } });
    await expect(buttons(page)).toHaveCount(5);
    await buttons(page).nth(3).click();
    expect(await outcome(page)).toMatchObject({ ok: true, W: 1, mount: 1 });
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
