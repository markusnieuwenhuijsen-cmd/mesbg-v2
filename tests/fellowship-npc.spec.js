/* NPC against NPC: The Fellowship against the White Hand, three turns, no errors. Five games with different Fellowship lists. */
const { test, expect } = require('./helpers');

const WH = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 8 }] }] };
const GAMES = [
  ['to_the_death', { good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] }, { hero: 'frodo', opts: [], f: [] }, { hero: 'sam', opts: [], f: [] }, { hero: 'bill', opts: [], f: [] }, { hero: 'gimli', opts: [], f: [] }] } }],
  ['domination', { good: { key: 'FP', gen: 'Boromir', warbands: [
    { hero: 'boromir', opts: [], f: [] }, { hero: 'frodo', opts: [], f: [] }, { hero: 'sam', opts: [], f: [] }, { hero: 'legolas', opts: [], f: [] }] } }],
  ['destroy_supplies', { good: { key: 'FP', gen: 'Gandalf the Grey', warbands: [
    { hero: 'gandalf_grey', opts: [], f: [] }, { hero: 'frodo', opts: [], f: [] }, { hero: 'bill', opts: [], f: [] }, { hero: 'merry_fp', opts: [], f: [] }, { hero: 'pippin_fp', opts: [], f: [] }] } }],
  ['to_the_death', { good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] }, { hero: 'merry_fp', opts: [], f: [] }, { hero: 'pippin_fp', opts: [], f: [] }, { hero: 'boromir', opts: [], f: [] }] } }],
  ['to_the_death', { good: { key: 'FP', gen: 'Gandalf the Grey', warbands: [
    { hero: 'gandalf_grey', opts: [], f: [] }, { hero: 'sam', opts: [], f: [] }, { hero: 'bill', opts: [], f: [] }, { hero: 'legolas', opts: [], f: [] }] } }],
  ['domination', { good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] }, { hero: 'gimli', opts: [], f: [] }, { hero: 'frodo', opts: [], f: [] }, { hero: 'sam', opts: [], f: [] }] } }],
];

test.describe('The Fellowship NPC games', () => {
  GAMES.forEach(([scenario, good], i) => {
    test(`Fellowship game ${i + 1} (${scenario}) runs to the end without errors`, async ({ app }) => {
      test.setTimeout(120000);
      const { page, errors } = app;
      const over = await page.evaluate(({ scenario, good, WH }) => new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
        window.startGame({ limit: 500, scenario, sides: { good: good.good, evil: WH },
          ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
          { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
      }), { scenario, good: { good: good.good }, WH });
      expect(['good', 'evil', null]).toContain(over.win);
      expect(over.vp.good).toBeGreaterThanOrEqual(0);
      expect(over.vp.evil).toBeGreaterThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  });
});
