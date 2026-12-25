// Minas Tirith, group 1: the Warriors, the Knight and the Captain. The army is registered (ARMY.MT) but not open:
// the builder does not offer it yet. Points below are the TTA values, checked against the TTA pack.
const { test, expect, startSmall } = require('./helpers');

const TTA_PTS = { cap_mt: 60, w_mt: 8, knight_mt: 15, fountain_guard: 10, citadel_guard: 8 };
const HERO_PTS = { cirion: 65, knight_wt: 75, hurin: 80, ingold: 70, boromir_wt: 160, faramir: 100, denethor: 50, irolas: 65 };

const MT_SAMPLE = {
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [
    { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }, { uid: 'knight_mt', n: 1 }, { uid: 'fountain_guard', n: 1 }, { uid: 'citadel_guard', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Minas Tirith group 1: units and sample army', () => {
  test('the group 1 units match the TTA points', async ({ app }) => {
    const { page } = app;
    const pts = await page.evaluate(names => Object.fromEntries(names.map(n => [n, UNITS[n] && UNITS[n].pts])), Object.keys(TTA_PTS));
    expect(pts).toEqual(TTA_PTS);
  });

  test('the army is open, and its sample warband is on the table', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: MT_SAMPLE });
    const r = await page.evaluate(() => ({
      open: Object.values(OPEN_LISTS).includes('MT'),
      armyKeys: typeof ARMY !== 'undefined' && !!ARMY.MT,
      good: ENGINE.G.models.filter(m => m.side === 'good').map(m => m.uid)
    }));
    expect(r.armyKeys).toBe(true);
    expect(r.open).toBe(true);
    expect(r.good.filter(u => u === 'w_mt').length).toBe(4);
    expect(r.good.filter(u => u === 'citadel_guard').length).toBe(2);
    expect(r.good).toContain('knight_mt');
    expect(r.good).toContain('fountain_guard');
    expect(r.good).toContain('cap_mt');
  });

  test('the group 2 heroes match the TTA points and are in the army list', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(names => ({
      pts: Object.fromEntries(names.map(n => [n, UNITS[n] && UNITS[n].pts])),
      inArmy: names.filter(n => n !== 'denethor').every(n => n in ARMY.MT.heroes),
      denethorOut: !('denethor' in ARMY.MT.heroes)   // Denethor is not in the list until his Broken Mind is built
    }), Object.keys(HERO_PTS));
    expect(r.pts).toEqual(HERO_PTS);
    expect(r.inArmy).toBe(true);
    expect(r.denethorOut).toBe(true);
  });

  test('a sample warband with the group 2 heroes can be placed', async ({ app }) => {
    const { page } = app;
    const SAMPLE = { ...MT_SAMPLE, good: { ...MT_SAMPLE.good, warbands: [
      ...MT_SAMPLE.good.warbands,
      { hero: 'hurin', opts: [], f: [{ uid: 'w_mt', n: 2 }] },
      { hero: 'boromir_wt', opts: [], f: [{ uid: 'citadel_guard', n: 2 }] }] } };
    await startSmall(page, { sides: SAMPLE });
    const good = await page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'good').map(m => m.uid));
    expect(good).toContain('hurin');
    expect(good).toContain('boromir_wt');
  });
});
