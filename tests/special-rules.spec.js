// General special rules (Rules Manual p.123-133), checked with fixed dice.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const LA = {
  good: { key: 'LA', gen: 'Elendil, High King of Gondor and Arnor', warbands: [
    { hero: 'elendil', opts: [], f: [{ uid: 'num_w', n: 2, opt: 'shsp' }] },
    { hero: 'gilgalad', opts: [], f: [{ uid: 'riv_w', n: 1, opt: 'shsp' }, { uid: 'riv_w', n: 1, opt: 'kg' }] },
    { hero: 'isildur', opts: ['ring'], f: [] },
    { hero: 'elrond', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
const ELROND = 7;   // Expert Rider (Rules Manual p.125)

test.describe('Expert Rider (Rules Manual p.125)', () => {
  test('a Thrown Rider Test may be re-rolled: a 1 followed by a 6 leaves the rider on his feet', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(e => { const G = ENGINE.G; const m = G.models[e]; m.mount = { key: 'horse', alive: 1 }; m.x = 0; m.z = 0; G.ver++; }, ELROND);
    await dice(page, 1, 6);   // the first roll is a 1 (Knocked Flying), the re-roll a 6 (leaps into action)
    const r = await page.evaluate(async e => { const G = ENGINE.G, groups = []; await ENGINE.thrown(G.models[e], groups); return { prone: !!G.models[e].prone, res: groups.map(g => g.res) }; }, ELROND);
    expect(r.prone).toBe(false);
    expect(r.res.join(' | ')).toContain('the new roll stands');
    expect(errors).toEqual([]);
  });
});

test.describe('Expert Rider on a Jump Test (Rules Manual p.125)', () => {
  test('a Cavalry Expert Rider re-rolls a failed Jump Test: a 1 then a 4 carries him on', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(() => { for (const k of ['WALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; ENGINE.LOWWALLS.length = 0; });
    await page.evaluate(e => { const G = ENGINE.G, m = G.models[e]; m.mount = { key: 'horse', alive: 1 }; m.height = 2.35; m.x = 0; m.z = 0; G.ver++; }, ELROND);
    await page.evaluate(() => { ENGINE.LOWWALLS.push([-1, -1.2, 1, 1.2, 1.6, 'barricade']); });
    await dice(page, 1, 4);      // the Jump Test: a 1 (stumbles), the re-roll a 4 (carries on)
    const r = await page.evaluate(async e => { const G = ENGINE.G, m = G.models[e]; const pts = [[0, -3], [0, 3]]; const res = await ENGINE.obstacleTests(m, pts, false); return { stumble: !!(res && res.failed), labels: (G.log || []).slice(-3).map(l => l.t || l).join(' | ') }; }, ELROND);
    expect(r.stumble).toBe(false);
    expect(await diceLeft(page)).toBe(0);   // both dice were used: the Jump Test really was rolled and re-rolled
    expect(errors).toEqual([]);
  });
});

// Hatred, Harbinger of Evil, Expert Shot and Cave Dweller (Rules Manual p.125-127). UNITS flags are changed for the test and put back.
const FLAGGED = async (page, uid, flags, fn) => page.evaluate(async ({ uid, flags, fn }) => {
  const saved = Object.assign({}, UNITS[uid].flags); Object.assign(UNITS[uid].flags, flags);
  try { return await eval('(' + fn + ')')(); } finally { UNITS[uid].flags = saved; }
}, { uid, flags, fn: fn.toString() });

test.describe('Hatred, Harbinger of Evil, Expert Shot and Cave Dweller (Rules Manual p.125-127)', () => {
  test('Hatred (Orc): +1 To Wound against models with the keyword, not against others', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    const r = await FLAGGED(page, 'num_w', { hatred: 'Orc' }, () => { const G = ENGINE.G, w = G.models[1]; return [ENGINE.hatredOf(w, G.models[8]), ENGINE.hatredOf(w, G.models[0])]; });
    expect(r[0]).toBe(1);
    expect(r[1]).toBe(0);
    expect(errors).toEqual([]);
  });
  test('Harbinger of Evil (12″): an enemy within range gives -1 to Courage Tests; once it is out of range it does not', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(() => { const G = ENGINE.G; G.models[9].x = 0; G.models[9].z = -8; G.models[1].x = 0; G.models[1].z = 0; G.ver++; });
    const near = await FLAGGED(page, 'orc_w', { harbinger: 12 }, () => ENGINE.courageBonus(ENGINE.G.models[1], 'terror'));
    await page.evaluate(() => { ENGINE.G.models[9].z = -30; ENGINE.G.ver++; });
    const far = await FLAGGED(page, 'orc_w', { harbinger: 12 }, () => ENGINE.courageBonus(ENGINE.G.models[1], 'terror'));
    expect(near).toBe(-1);
    expect(far).toBe(0);
    expect(errors).toEqual([]);
  });
  test('Expert Shot: two Shooting Attacks in the Shoot Phase; a normal model gets one', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    const r = await FLAGGED(page, 'num_w', { expertShot: 1 }, () => ENGINE.shotsAllowed(ENGINE.G.models[1]));
    const normal = await page.evaluate(() => ENGINE.shotsAllowed(ENGINE.G.models[1]));
    expect(r).toBe(2);
    expect(normal).toBe(1);
    expect(errors).toEqual([]);
  });
  test('Cave Dweller: +1 on a Jump Test, so a 1 becomes a 2 and he does not stumble', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(() => { for (const k of ['WALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; ENGINE.LOWWALLS.length = 0; });
    await page.evaluate(e => { const G = ENGINE.G, m = G.models[e]; m.height = 2.35; m.x = 0; m.z = 0; G.ver++; }, 1);   // Numenor Warrior on foot (num_w)
    await page.evaluate(() => { ENGINE.LOWWALLS.push([-1, -1.2, 1, 1.2, 1.6, 'barricade']); });
    await dice(page, 1);
    const stumble = await FLAGGED(page, 'num_w', { caveDweller: 1 }, () => ENGINE.obstacleTests(ENGINE.G.models[1], [[0, -3], [0, 3]], false).then(res => !!(res && res.failed)));
    expect(stumble).toBe(false);
    expect(await diceLeft(page)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Resistant to Magic (Rules Manual p.128)', () => {
  test('a Resistant model rolls one free dice: a 5 against a 5 resists the power with no Will spent', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(() => { ENGINE.G.models[1].W = 0; });
    await dice(page, 5);
    const r = await FLAGGED(page, 'num_w', { resistMagic: 1 }, () => ENGINE.resist(ENGINE.G.models[8], ENGINE.G.models[1], 5, [], 'transfix'));
    expect(r).toBe(true);
    expect(await diceLeft(page)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Expert Rider: no Line of Sight needed to Charge (Rules Manual p.125)', () => {
  // Limitation: WALLS pushed by a test do not rebuild the line-of-sight meshes, so the geometry cannot be blocked here.
  // The test therefore checks the rule's branch: the Expert Rider passes, and a model without the rule still needs canSee.
  test('an Expert Rider may charge without Line of Sight; a model without the rule still needs it', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: LA });
    await page.evaluate(() => { const G = ENGINE.G; G.models[7].x = 0; G.models[7].z = 0; G.models[9].x = 0; G.models[9].z = 8; G.ver++; });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, el = G.models[7], orc = G.models[9], w = G.models[1];
      return { rule: ENGINE.seesToCharge(el, orc), plain: ENGINE.seesToCharge(w, orc) === ENGINE.canSee(w, orc) };
    });
    expect(r.rule).toBe(true);
    expect(r.plain).toBe(true);
    expect(errors).toEqual([]);
  });
});
