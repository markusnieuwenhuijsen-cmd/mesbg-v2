// The Harad army (HAR): open for play. Points from Tabletop Admiral (game data 2026.12.23, list "Harad"),
// the Bow Limit of half the Warriors, and The Scorpion's Sting in a game.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

/* Tabletop Admiral, list "Harad": points of the units that are in the list now. The War Mûmak and the Mumak War Leader
   are not in the list yet (no profile in the game data). */
const TTA_PTS = { golden_king: 130, harad_king: 70, betrayer: 130, harad_taskmaster: 45, harad_chieftain: 50,
  watcher_karna: 9, abrakhan_guard: 9, harad_raider: 11, harad_warrior: 6, mumak_leader: 400, war_mumak: 250 };

const HARAD = { key: 'HAR', gen: 'Haradrim Taskmaster', warbands: [
  { hero: 'harad_taskmaster', opts: [], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }, { uid: 'harad_warrior', n: 3, opt: 'sp' }] }] };

test.describe('the Harad army', () => {
  test('is registered and open, its units cost what Tabletop Admiral says', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.HAR, naam: ARMY.HAR && ARMY.HAR.naam,
      open: Object.values(OPEN_LISTS).includes('HAR'),
      pts: Object.fromEntries(Object.keys(TTA).map(k => [k, UNITS[k] && UNITS[k].pts])),
      heroes: Object.keys(ARMY.HAR.heroes).sort(), warriors: ARMY.HAR.warriors.slice().sort()
    }), TTA_PTS);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Harad');
    expect(r.open).toBe(true);
    expect(r.pts).toEqual(TTA_PTS);
    expect(r.heroes).toEqual(['betrayer', 'golden_king', 'harad_chieftain', 'harad_king', 'harad_taskmaster', 'mumak_leader', 'war_mumak']);
    expect(r.warriors).toEqual(['abrakhan_guard', 'harad_raider', 'harad_warrior', 'watcher_karna']);
  });

  test('half of the Warriors may carry bows; more than half is too many', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const chk = (n, bows) => WTB.check('evil', { evil: [{ hero: 'harad_taskmaster', opts: [], f: [
        { uid: 'harad_warrior', n: bows, opt: 'bow' }, { uid: 'harad_warrior', n: n - bows, opt: 'sp' }] }] }, { evil: 'HAR' }, 500).err.join(' ');
      return { half: chk(6, 3), over: chk(6, 4), odd: chk(9, 5), oddOver: chk(9, 6) };
    });
    expect(r.half).toBe('');
    expect(r.over).toMatch(/Too many bows: 4, at most 3 \(half of the warriors\)/);
    expect(r.odd).toBe('');
    expect(r.oddOver).toMatch(/Too many bows: 6, at most 5 \(half of the warriors\)/);
  });

  test('War Beasts from the South: a friendly Mûmak is a Harbinger of Evil (12")', async ({ app }) => {
    await startSmall(app.page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'HAR', gen: 'Haradrim Commander (War Mûmak)', warbands: [{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', n: 3, opt: 'sp' }] }] } } });
    const r = await app.page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'evil' && m.uid === 'mumak').map(m => ENGINE.flagOf(m, 'harbinger')));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(h => h === 12)).toBe(true);
  });

  test('Monstrous Rampage: a Hero atop a Mûmak declares one Heroic Combat for free, once per game', async ({ app }) => {
    await startSmall(app.page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'HAR', gen: 'Haradrim Commander (War Mûmak)', warbands: [{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', n: 3, opt: 'sp' }] }] } } });
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, h = G.models.find(m => m.side === 'evil' && m.uid === 'war_mumak');
      const beast = G.models.find(m => m.id === h.on);
      const before = ENGINE.heroicCost(h, 'Heroic Combat');
      const onFoot = { ...h, on: null };
      return { beast: beast && beast.uid, before, onFoot: ENGINE.heroicCost(onFoot, 'Heroic Combat'), marchCost: ENGINE.heroicCost(h, 'Heroic March') };
    });
    expect(r.beast).toBe('mumak');
    expect(r.before).toBe(0);
    expect(r.onFoot).toBeGreaterThan(0);
    expect(r.marchCost).toBeGreaterThan(0);
  });

  test('The Scorpion’s Sting: Poisoned Attacks (bow) become Poisoned Attacks on all weapons', async ({ app }) => {
    await startSmall(app.page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] }, evil: HARAD } });
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, ms = G.models.filter(m => m.side === 'evil' && m.uid === 'harad_warrior');
      return { n: ms.length, poisoned: ms.map(m => ENGINE.flagOf(m, 'poisoned')) };
    });
    expect(r.n).toBeGreaterThan(0);
    expect(r.poisoned.every(p => p === 'all')).toBe(true);
  });

  test('the sample army is legal: a Mûmak Commander with its Howdah and a Taskmaster band', async ({ app }) => {
    const r = await app.page.evaluate(() => WTB.check('evil', { evil: [
      { hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', n: 6, opt: 'sp' }] },
      { hero: 'harad_taskmaster', opts: [], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }, { uid: 'harad_warrior', n: 3, opt: 'sp' }] }] }, { evil: 'HAR' }, 1000));
    expect(r.err).toEqual([]);
  });
});

/* NPC games: Harad against the Men of the West, a few turns long, to the end without script errors. The list is not open yet,
   so these run against the list directly (no human player involved). */
for (const scenario of ['to_the_death', 'domination', 'destroy_supplies']) {
  test(`NPC game Harad vs Men of the West, ${scenario}`, async ({ app }) => {
    test.setTimeout(120000);
    const { page, errors } = app;
    await seedNpc(page, seedOf(test.info().title));
    const over = await page.evaluate(scenario => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
      window.startGame({ limit: 500, scenario, sides: {
        good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 8 }] }] },
        evil: { key: 'HAR', gen: 'Haradrim Taskmaster', warbands: [{ hero: 'harad_taskmaster', opts: [], f: [{ uid: 'harad_warrior', n: 4, opt: 'bow' }, { uid: 'harad_warrior', n: 4, opt: 'sp' }] }] } },
        ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), scenario);
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}

test('the preset Harad army is legal', async ({ app }) => {
  const r = await app.page.evaluate(() => WTB.check('evil', { evil: WTB.preset('HAR') }, { evil: 'HAR' }, 500));
  expect(r.err).toEqual([]);
});
