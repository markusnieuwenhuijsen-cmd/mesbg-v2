// Minas Tirith against the White Hand: NPC games with the sample army, to the end, without errors.
// The army is registered but closed (not in OPEN_LISTS), so only this test plays it.
const { test, expect } = require('./helpers');

// The lists come from the builder's sample presets (WTB.preset), so the test plays what the data file says.

for (const [i, scenario] of ['to_the_death', 'domination', 'to_the_death', 'domination', 'to_the_death'].entries()) {
  test(`Minas Tirith vs White Hand, game ${i + 1}, ${scenario}, runs to the end without errors`, async ({ app }) => {
    test.setTimeout(180000);
    const { page, errors } = app;
    const MT = await page.evaluate(() => ({
      good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: WTB.preset('MT') },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: WTB.preset('WH') }
    }));
    const over = await page.evaluate(({ scenario, MT }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 170000);
      window.startGame({ limit: 500, scenario, sides: MT, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { scenario, MT });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}
