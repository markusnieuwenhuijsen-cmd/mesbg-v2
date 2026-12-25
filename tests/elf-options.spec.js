// The Rivendell, Lindon and Last Alliance wargear options with their own models: each option's sculpt loads in the game.
// Options without a model (shield, The One Ring) show as an icon instead; see gearKeys in game.js.
const { test, expect, openApp, startSmall } = require('./helpers');
const CASES = [
  { uid: 'riv_cap', opts: ['horse'], name: 'Rivendell Captain on horse' },
  { uid: 'arwen', opts: ['asfaloth'], name: 'Arwen on Asfaloth' },
  { uid: 'riv_knight', opts: ['banner'], name: 'Rivendell Knight with banner' },
  { uid: 'riv_w', opts: [], name: 'Rivendell Warrior with banner', warrior: 'banner' }
];
test.describe('elf wargear options have models', () => {
  for (const c of CASES) {
    test(c.name + ' loads', async ({ page }) => {
      test.setTimeout(120000);
      await openApp(page, { render: true, http: true });
      const wb = c.warrior
        ? { hero: 'cap_num', opts: [], f: [{ uid: c.uid, n: 1, opt: c.warrior }] }
        : { hero: c.uid, opts: c.opts, f: [] };
      await startSmall(page, { sides: { good: { key: 'LA', gen: 'Elendil, High King of Gondor and Arnor', warbands: [wb] },
        evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [] }] } } });
      const ok = await page.evaluate(async uid => { await FigModel.load([uid]); return FigModel.ready(uid); }, c.uid);
      expect(ok).toBe(true);
    });
  }
});
