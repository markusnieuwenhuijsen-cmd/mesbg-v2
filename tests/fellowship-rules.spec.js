// The Fellowship army rules: "You have my sword", The Bond of Fellowship and Traverse the Wilderness. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const FP = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'gimli', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
const id = (page, uid) => page.evaluate(uid => ENGINE.G.models.find(m => m.uid === uid).id, uid);

test.describe('The Fellowship: army rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: FP }); });

  test('"You have my sword": Fellowship models are Fearless and the army is not Broken while Frodo lives', async ({ app }) => {
    const { page } = app;
    const more = ['boromir', 'sam', 'merry_fp'].map(hero => ({ hero, opts: [], f: [] }));
    await startSmall(page, { sides: { ...FP, good: { ...FP.good, warbands: FP.good.warbands.concat(more) } } });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn_strider'), frodo = G.models.find(m => m.uid === 'frodo');
      const look = () => ({ fear: ENGINE.courageAuto(ar, 'test'), broken: ENGINE.brokenNow('good'), why: ENGINE.unbrokenWhy('good') });
      const whole = look();
      // everyone but Aragorn and Frodo is slain: more than half the army
      for (const m of G.models) if (m.side === 'good' && m !== ar && m !== frodo) m.alive = 0;
      G.ver++; const withFrodo = look();
      frodo.alive = 0; G.ver++;
      return { whole, withFrodo, withoutFrodo: look(), lost: ENGINE.casualties('good') / G.sides.good.start };
    });
    expect(r.whole).toEqual({ fear: 'Fearless', broken: false, why: '' });
    expect(r.withFrodo).toMatchObject({ fear: 'Fearless', broken: false });
    expect(r.withFrodo.why).toContain('You have my sword');
    expect(r.lost).toBeGreaterThan(.5);
    expect(r.withoutFrodo.fear).toBeFalsy();
    expect(r.withoutFrodo).toMatchObject({ broken: true, why: '' });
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
    const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn_strider'), orc = G.models.find(m => m.uid === 'orc_w');
    const groups = [];
    const ok = await ENGINE.woundRoll({ src: ar, str: 4, tgt: orc, part: 'rider', strike: 1, noMight: true, groups, label: 'Strike' });
    return { ok };
  });

  test('The Bond of Fellowship: a Fellowship model within 3" of another re-rolls a failed To Wound once', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => {
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn_strider'), gi = G.models.find(m => m.uid === 'gimli'), orc = G.models.find(m => m.uid === 'orc_w');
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
      const G = ENGINE.G, ar = G.models.find(m => m.uid === 'aragorn_strider'), gi = G.models.find(m => m.uid === 'gimli'), orc = G.models.find(m => m.uid === 'orc_w');
      ar.x = 0; ar.z = 0; gi.x = 20; gi.z = 0; orc.x = 0; orc.z = 1.5; G.ver++;
    });
    await dice(page, 2, 6);
    const r = await strike(page);
    expect(r.ok).toBe(false);
    expect(await diceLeft(page)).toBe(1);
  });
});

/* Boromir: "Protect the little ones!" Within 3" of a friendly Fellowship Hobbit he is Fearless and re-rolls failed To Wound rolls in Strikes. */
const BOR = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'boromir', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Boromir', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: BOR }); });

  const place = (page, hobbitX) => page.evaluate(hobbitX => {
    const G = ENGINE.G, b = G.models.find(m => m.uid === 'boromir'), fr = G.models.find(m => m.uid === 'frodo'), orc = G.models.find(m => m.uid === 'orc_w');
    b.x = 0; b.z = 0; fr.x = hobbitX; fr.z = 0; orc.x = 0; orc.z = 1.5; G.ver++;
  }, hobbitX);

  test('Protect the little ones!: Boromir is Fearless within 3" of a Hobbit, and not otherwise', async ({ app }) => {
    const { page } = app;
    await place(page, 2);
    const near = await page.evaluate(() => ({ fear: !!ENGINE.flag(ENGINE.G.models.find(m => m.uid === 'boromir'), 'fearless') }));
    // Frodo gone (not alive): no Hobbit near, and no "You have my sword" either
    await place(page, 2);
    await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'frodo').alive = 0; ENGINE.G.ver++; });
    const far = await page.evaluate(() => ({ fear: !!ENGINE.flag(ENGINE.G.models.find(m => m.uid === 'boromir'), 'fearless') }));
    expect(near.fear).toBe(true);
    expect(far.fear).toBe(false);
  });

  test('Protect the little ones!: near a Hobbit Boromir re-rolls failed To Wound rolls in Strikes', async ({ app }) => {
    const { page } = app;
    await place(page, 2);
    await dice(page, 2, 6);
    const ok = await page.evaluate(async () => {
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'boromir'), orc = G.models.find(m => m.uid === 'orc_w');
      return ENGINE.woundRoll({ src: b, str: 4, tgt: orc, part: 'rider', strike: 1, noMight: true, groups: [], label: 'Strike' });
    });
    expect(ok).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });
});

/* Frodo: The One Ring option. He carries the ring from deployment; he is only Invisible once he puts it on in his Activation. */
const FRO = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Frodo and The One Ring', () => {
  test('Frodo can take The One Ring as an option and carries it, not yet worn', async ({ app }) => {
    await startSmall(app.page, { sides: FRO });
    const r = await app.page.evaluate(() => {
      const fr = ENGINE.G.models.find(m => m.uid === 'frodo');
      return { ring: !!fr.gear.ring, ringOn: !!fr.ringOn };
    });
    expect(r.ring).toBe(true);
    expect(r.ringOn).toBe(false);
  });
});

/* The Fellowship versions of Merry and Pippin use the TTA profile (10 pts, Defence 3, Wounds 1, Courage 6). */
const FPM = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'merry_fp', opts: [], f: [] },
    { hero: 'pippin_fp', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Merry and Pippin profiles', () => {
  test('Merry and Pippin of The Fellowship have the TTA profile, not the Men of the West one', async ({ app }) => {
    await startSmall(app.page, { sides: FPM });
    const r = await app.page.evaluate(() => {
      const f = uid => { const m = ENGINE.G.models.find(m => m.uid === uid); const s = ENGINE.S(m); return { d: s.d, w: s.w, c: s.c, i: s.i }; };

      return { merry: f("merry_fp"), pippin: f("pippin_fp") };
    });
    expect(r.merry).toMatchObject({ d: 3, w: 1, c: 6, i: 6 });
    expect(r.pippin).toMatchObject({ d: 3, w: 1, c: 6, i: 7 });
  });
});

/* Only a Pony: Bill the Pony never provides a Stand Fast, though he is a Hero. */
const BILL = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'bill', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Only a Pony', () => {
  test('Bill the Pony never provides a Stand Fast', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BILL });
    const bill = await page.evaluate(() => ENGINE.G.models.find(m => m.uid === 'bill').id);
    await page.evaluate(id => { ENGINE.G.active = 'good'; ENGINE.G.priority = 'good'; ENGINE.G.phase = 'move'; }, bill);
    const sf = await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.beginActivation(m); return ENGINE.G.standFast.find(x => x.id === id) || null; }, bill);
    expect(sf).toBeNull();
  });
});

/* Second Breakfast: a Fellowship model that ends its Activation in base contact with Bill rolls a D6; on a 5+ it regains a spent point. */
const SB = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'bill', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Second Breakfast', () => {
  const setup = async (page, touch) => page.evaluate(touch => {
    const G = ENGINE.G, fr = G.models.find(m => m.uid === 'frodo'), bi = G.models.find(m => m.uid === 'bill');
    fr.F = 1; G.sbTurn = undefined;
    fr.x = bi.x + bi.r + fr.r + (touch ? 0 : 3); fr.z = bi.z;
    return { fr: fr.id, bi: bi.id };
  }, touch);

  test('Frodo in base contact with Bill rolls a 5 and regains a spent Fate point', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SB });
    const ids = await setup(page, true);
    await dice(page, 5);
    await page.evaluate(id => ENGINE.secondBreakfast(ENGINE.G.models[id]), ids.fr);
    expect(await page.evaluate(id => ENGINE.G.models[id].F, ids.fr)).toBe(2);
    expect(await diceLeft(page)).toBe(0);
  });

  test('a roll of 4 regains nothing', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SB });
    const ids = await setup(page, true);
    await dice(page, 4);
    await page.evaluate(id => ENGINE.secondBreakfast(ENGINE.G.models[id]), ids.fr);
    expect(await page.evaluate(id => ENGINE.G.models[id].F, ids.fr)).toBe(1);
  });

  test('without base contact with Bill there is no roll', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SB });
    const ids = await setup(page, false);
    await dice(page, 6);
    await page.evaluate(id => ENGINE.secondBreakfast(ENGINE.G.models[id]), ids.fr);
    expect(await page.evaluate(id => ENGINE.G.models[id].F, ids.fr)).toBe(1);
    expect(await diceLeft(page)).toBe(1);
  });
});

/* Official Meals: friendly Fellowship models treat Bill the Pony as a banner (3″, with Line of Sight). Other friendly models do not. */
const OM = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'gimli', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'bill', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: Official Meals', () => {
  test('Frodo within 3" of Bill may re-roll as if Bill were a banner; a far Fellowship model may not', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: OM });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, fr = G.models.find(m => m.uid === 'frodo'), bi = G.models.find(m => m.uid === 'bill'), ar = G.models.find(m => m.uid === 'gimli');
      fr.x = bi.x + bi.r + fr.r + 1; fr.z = bi.z;
      ar.x = bi.x - 30; ar.z = bi.z;
      const enemy = G.models.find(m => m.side === 'evil');
      const f = { good: [fr.id, ar.id], evil: [enemy.id], sup: { good: [], evil: [] } };
      const out = ENGINE.bannerFor(f, 'good');
      return { fr: !!(out && out.has(fr.id)), ar: !!(out && out.has(ar.id)) };
    });
    expect(r).toEqual({ fr: true, ar: false });
  });
});

/* For the Shire!: within 3" of Boromir, Merry and Pippin spend Boromir's Might points as if they were their own (fixed dice: no prompt needed in the donor check). */
const FTS = {
  good: { key: 'FP', gen: 'Boromir', warbands: [
    { hero: 'boromir', opts: [], f: [] },
    { hero: 'merry_fp', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship: For the Shire!', () => {
  const place = page => page.evaluate(() => {
    const G = ENGINE.G, me = G.models.find(m => m.uid === 'merry_fp'), bo = G.models.find(m => m.uid === 'boromir');
    me.x = bo.x + bo.r + me.r + 1; me.z = bo.z;
    return { me: me.id, bo: bo.id };
  });
  test('Merry within 3" of Boromir spends Boromir\'s Might', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: FTS });
    const ids = await place(page);
    const r = await page.evaluate(ids => ({ donor: ENGINE.mightDonor(ENGINE.G.models[ids.me]).id === ids.bo }), ids);
    expect(r.donor).toBe(true);
  });
  test('Merry far from Boromir spends his own Might', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: FTS });
    const ids = await place(page);
    const r = await page.evaluate(ids => { const G = ENGINE.G; G.models[ids.me].x += 20; return ENGINE.mightDonor(G.models[ids.me]).id === ids.me; }, ids);
    expect(r).toBe(true);
  });
});
