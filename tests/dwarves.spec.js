// Dwarf units that several lists share, as Tabletop Admiral lists them. The lists here are made up, so that a unit can be tested before its army is open.
const { test, expect, startSmall } = require('./helpers');

const start = async (page, key) => {
  await page.evaluate(k => { ARMY[k] = Object.assign({ naam: k, side: 'good', warriors: [], regels: [] }, ARMY[k], { heroes: Object.assign({ dwarf_king: 'valour' }, (ARMY[k] || {}).heroes) }); }, key);
  await startSmall(page, { sides: {
    good: { key, gen: 'Dwarf King', warbands: [{ hero: 'dwarf_king', opts: key === 'KD' ? ['tw'] : [], f: [] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
  } });
};

test('the Dwarf King: profile and Dwarven Lords in each list', async ({ app }) => {
  const { page } = app;
  expect(await page.evaluate(() => { const u = UNITS.dwarf_king; return [u.pts, u.stats.join(), u.mwf.join(), u.heroics.join()]; })).toEqual([85, '5,6,4,4,8,2,2,4,4', '2,2,2', 'Heroic March,Heroic Resolve']);
  const seen = {};
  for (const key of ['IH', 'KD', 'AT']) {
    await start(page, key);
    seen[key] = await page.evaluate(() => { const m = ENGINE.G.models.find(o => o.uid === 'dwarf_king'); return [ENGINE.courageAuto(m, 'broken'), ENGINE.flag(m, 'ancientEnemies') || '', m.gear.missile || '', FigModel.covers(m)]; });
  }
  expect(seen).toEqual({ IH: ['Fearless', '', '', true], KD: ['', '', 'tweapon', true], AT: ['', 'Orc', '', true] });
  expect(app.errors).toEqual([]);
});
