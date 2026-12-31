// Differences with Tabletop Admiral (MESBG game data 2026.12.18) fixed in the game:
// Drums in the Deep, the One Ring's restriction, removed mount options, the Wild Man Chieftain,
// Lothlórien units that are not Legacy, the Elven lance in Difficult Terrain and Wrath of Bruinen on Cavalry.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const DM = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'DM', gen: 'Moria Goblin Captain', warbands: [{ hero: 'gob_cap', opts: [], f: [{ uid: 'gob_w', n: 2 }] }] }
};
// model ids: 0 Captain of Minas Tirith, 1-2 Warriors of Minas Tirith | 3 Goblin Captain, 4-5 Goblin Warriors
const WMT = 1;

const LA = {
  good: { key: 'LA', gen: 'Elrond, Master of Rivendell', warbands: [
    { hero: 'elrond', opts: [], f: [] },
    { hero: 'riv_cap', opts: ['horse'], f: [] },
    { hero: 'isildur', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'warg_rider', n: 1 }] }] }
};
// model ids: 0 Elrond, 1 Rivendell Captain (mounted), 2 Isildur | 3 Orc Captain, 4 Warg Rider
const ELROND = 0, RIVCAP = 1, WARG = 4;

test.describe('army lists', () => {
  test('Isildur may not take the One Ring with Elendil or Gil-galad in the army', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const chk = heroes => WTB.check('good', { good: heroes.map(h => ({ hero: h, opts: h === 'isildur' ? ['ring'] : [], f: [] })) }, { good: 'LA' }, 800).err;
      return { elendil: chk(['isildur', 'elendil', 'elrond']), gil: chk(['isildur', 'gilgalad']), elrond: chk(['isildur', 'elrond']) };
    });
    expect(r.elendil.some(e => e.includes('The One Ring'))).toBe(true);
    expect(r.gil.some(e => e.includes('The One Ring'))).toBe(true);
    expect(r.elrond).toEqual([]);
  });

  test('profiles and options follow Tabletop Admiral', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      rohanHorse: UNITS.cap_rohan.opts.some(o => o.mount && (!o.onlyIn || o.onlyIn.includes('MOTW'))),   // in Men of the West he has no horse
      orcWarg: UNITS.orc_cap.opts.some(o => o.mount && (o.onlyIn || ['']).join() !== 'WI'),   // only the Wolves of Isengard give him a Warg
      chiefInt: UNITS.chieftain.stats[8],
      legacy: ['rumil', 'orophin', 'guard_gc', 'gal_knight', 'sentinel'].filter(k => UNITS[k].legacy)
    }));
    expect(r).toEqual({ rohanHorse: false, orcWarg: false, chiefInt: 7, legacy: [] });
  });
});

test.describe('Drums in the Deep', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: DM }); });

  test('only once per game, and only until the End Phase', async ({ app }) => {
    const { page } = app;
    const courage = () => page.evaluate(async id => ENGINE.courage(ENGINE.G.models[id], 'test', []), WMT);
    await dice(page, 4, 3);                               // 7: a Warrior of Minas Tirith (7+) passes without the drums
    expect(await courage()).toBe(true);
    expect(await page.evaluate(() => ENGINE.drumsDeep('evil'))).toBe(false);

    const asked = page.evaluate(() => ENGINE.drumsInTheDeep());
    await page.locator('#box button[data-v="y"]').click();
    await asked;
    expect(await page.evaluate(() => ENGINE.drumsDeep('evil'))).toBe(true);
    await page.evaluate(() => { ENGINE.G.passed = {}; });
    await dice(page, 4, 3);                               // 7 - 1 for the drums: fails
    expect(await courage()).toBe(false);

    // next turn the drums are silent and cannot be used again
    await page.evaluate(async () => { ENGINE.G.turn++; ENGINE.G.passed = {}; await ENGINE.drumsInTheDeep(); });
    expect(await page.locator('#modal').isHidden()).toBe(true);
    expect(await page.evaluate(() => ENGINE.drumsDeep('evil'))).toBe(false);
    await dice(page, 4, 3);
    expect(await courage()).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });
});

test.describe('The Last Alliance', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LA }); });

  test('the Elven lance gives no bonus after a charge into Difficult Terrain', async ({ app }) => {
    const r = await app.page.evaluate(id => {
      const G = ENGINE.G, m = G.models[id], t = G.models[3];
      m.st.charged = 1; m.st.chargeTerrain = 0; const open = ENGINE.allianceMod(m, t);
      m.st.chargeTerrain = 1; const wood = ENGINE.allianceMod(m, t);
      return [open, wood];
    }, RIVCAP);
    expect(r).toEqual([1, 0]);
  });

  test('Wrath of Bruinen: a rider is Knocked Flying and takes a Strength 3 hit', async ({ app }) => {
    const { page } = app;
    await page.evaluate(({ e, w }) => { const G = ENGINE.G; G.models[e].x = 0; G.models[e].z = 10; G.models[w].x = 0; G.models[w].z = 7.5; G.ver++; }, { e: ELROND, w: WARG });
    // cast on a 5; the S2 hit fails (1); the Warg's Mount Courage test (2d6, 6+6 vs its Courage 8: passes, but a Mount with no rider is removed anyway);
    // the Thrown Rider chart (1 = Knocked Flying, S3 hit); the S3 hit wounds (6)
    await dice(page, 5, 1, 6, 6, 1, 6);
    const r = await page.evaluate(async ({ e, w }) => { const G = ENGINE.G; await ENGINE.castResolve(G.models[e], 'bruinen', 4, 1, G.models[e]); const m = G.models[w]; return { alive: !!m.alive, mount: !!(m.mount && m.mount.alive) }; }, { e: ELROND, w: WARG });
    expect(r).toEqual({ alive: false, mount: false });
    expect(await diceLeft(page)).toBe(0);
  });
});
