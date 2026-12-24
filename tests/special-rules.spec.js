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
    const r = await page.evaluate(async e => { const G = ENGINE.G, m = G.models[e]; const pts = [[0, -3], [0, 3]]; const res = await ENGINE.obstacleTests(m, pts, false); return { stumble: !!(res && res.fell), labels: (G.log || []).slice(-3).map(l => l.t || l).join(' | ') }; }, ELROND);
    expect(r.stumble).toBe(false);
    expect(await diceLeft(page)).toBe(0);   // both dice were used: the Jump Test really was rolled and re-rolled
    expect(errors).toEqual([]);
  });
});
