// The Corsair Fleets (COR): a draft, closed for players. Profiles and points against Tabletop Admiral (game data 2026.12.18),
// the sample army, and NPC games, to the end without script errors.
const { test, expect, startSmall } = require('./helpers');

/* Tabletop Admiral, Corsair Fleets: points and Mv F Sh S D A W C I */
const TTA = {
  corsair_captain: { pts: 55, stats: [6, 5, 3, 4, 4, 2, 2, 6, 6] },
  corsair_captain_leader: { pts: 55, stats: [6, 5, 3, 4, 4, 3, 3, 6, 6] },
  corsair_of_umbar: { pts: 8, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] }
};

test.describe('the Corsair Fleets (draft)', () => {
  test('its units cost and profile what Tabletop Admiral says; the list is registered and closed to players', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.COR, naam: ARMY.COR && ARMY.COR.naam,
      open: Object.values(OPEN_LISTS).includes('COR'),
      units: Object.fromEntries(Object.keys(TTA).map(k => [k, { pts: UNITS[k].pts, stats: UNITS[k].stats }]))
    }), TTA);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Corsair Fleets');
    expect(r.open).toBe(false);
    for (const [k, v] of Object.entries(TTA)) {
      expect(r.units[k].pts, k).toBe(v.pts);
      expect(r.units[k].stats, k).toEqual(v.stats);
    }
    expect(app.errors).toEqual([]);
  });

  test('the Corsair of Umbar options: a Bow for 1 point and a Spear for 1 point, one of them must be taken', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      must: UNITS.corsair_of_umbar.must,
      opts: UNITS.corsair_of_umbar.opts.map(o => [o.id, o.pts])
    }));
    expect(r.must).toBe(1);
    expect(r.opts).toEqual([['bow', 1], ['sp', 1]]);
  });

  test('the sample army is legal', async ({ app }) => {
    const r = await app.page.evaluate(W => WTB.check('evil', { evil: W }, { evil: 'COR' }, 500), [
      { hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 6, opt: 'sp' }] }]);
    expect(r.err).toEqual([]);
  });
});

/* NPC games: Corsair Fleets against the Men of the West, to the end without script errors. */
const MOTW_FOOT = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
for (const scenario of ['to_the_death', 'domination']) {
  test(`NPC game Corsair Fleets vs MOTW, ${scenario}`, async ({ app }) => {
    test.setTimeout(120000);
    const { page, errors } = app;
    const over = await page.evaluate(({ good, scenario, cor }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
      window.startGame({ limit: 500, scenario, sides: { good, evil: cor }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { good: MOTW_FOOT, scenario, cor: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 6, opt: 'sp' }] }] } });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}
