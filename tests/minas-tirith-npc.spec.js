// Minas Tirith against the White Hand: NPC games with the sample army, to the end, without errors.
// The army is registered but closed (not in OPEN_LISTS), so only this test plays it.
const { test, expect } = require('./helpers');

const MT = {
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [
    { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }, { uid: 'knight_mt', n: 1 }, { uid: 'fountain_guard', n: 1 }, { uid: 'citadel_guard', n: 2 }] },
    { hero: 'irolas', opts: [], f: [{ uid: 'citadel_guard', n: 2 }] },
    { hero: 'hurin', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 8 }] }] }
};

for (const [i, scenario] of ['to_the_death', 'domination', 'to_the_death', 'domination', 'to_the_death'].entries()) {
  test(`Minas Tirith vs White Hand, game ${i + 1}, ${scenario}, runs to the end without errors`, async ({ app }) => {
    test.setTimeout(180000);
    const { page, errors } = app;
    const over = await page.evaluate(({ scenario, MT }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 170000);
      window.startGame({ limit: 500, scenario, sides: MT, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { scenario, MT });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}
