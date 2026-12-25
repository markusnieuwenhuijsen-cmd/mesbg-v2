// The Fellowship: the army is registered (ARMY.FP) but not open, and a sample army is on the table.
const { test, expect, startSmall } = require('./helpers');

const FP = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'gimli', opts: [], f: [] },
    { hero: 'legolas', opts: [], f: [] },
    { hero: 'boromir', opts: ['horse'], f: [{ uid: 'bill', n: 1 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('The Fellowship', () => {
  test('the army is registered and open, and its heroes are on the table', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: FP });
    const r = await page.evaluate(() => ({
      open: Object.values(OPEN_LISTS).includes('FP'),
      key: ENGINE.G.sides.good.key,
      uids: ENGINE.G.models.filter(m => m.side === 'good').map(m => m.uid)
    }));
    expect(r.open).toBe(true);
    expect(r.key).toBe('FP');
    for (const u of ['aragorn_strider', 'gimli', 'legolas', 'boromir', 'bill']) expect(r.uids).toContain(u);
  });
});
