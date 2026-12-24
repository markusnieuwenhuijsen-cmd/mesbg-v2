// Kingdom of Rohan, step by step. The army is not open yet: its units are read from js/data.js and js/data-rohan.js.
// Each rule has a test that fails without the rule. Expert Rider is first: a Cavalry model may re-roll any Thrown Rider Test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

// Éomer on Firefoot in a Men of the West army, until the Kingdom of Rohan army is registered in the engine
const CAP = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'eomer', opts: ['ff'], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Expert Rider', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: CAP }); });

  test('a Cavalry model re-rolls a failed Thrown Rider Test', async ({ app }) => {
    const { page } = app;
    await dice(page, 2, 6);                                   // first roll 2 (cannot act this turn), re-roll 6 (leaps into action)
    const r = await page.evaluate(async () => {
      const m = ENGINE.G.models.find(x => x.uid === 'eomer');
      const g = []; await ENGINE.thrown(m, g);
      return { knocked: !!m.st.knocked, labels: g.map(e => e.label), res: g.map(e => e.res) };
    });
    expect(r.knocked).toBe(false);
    expect(r.labels.some(l => l.startsWith('Expert Rider'))).toBe(true);
    expect(r.res).toContain('leaps into action');
    expect(await diceLeft(page)).toBe(0);
  });

  test('without the rule the first roll stands', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { UNITS.eomer.flags.expertRider = 0; });
    await dice(page, 2, 6);
    const r = await page.evaluate(async () => {
      const m = ENGINE.G.models.find(x => x.uid === 'eomer');
      const g = []; await ENGINE.thrown(m, g);
      return { knocked: !!m.st.knocked, res: g.map(e => e.res) };
    });
    expect(r.knocked).toBe(true);
    expect(r.res).toContain('cannot act this turn');
    expect(await diceLeft(page)).toBe(1);                     // the 6 was not used
  });
});

/* The sample army: Éomer, Captain of Rohan on foot and Warriors of Rohan, placed on the table through the engine.
   The army is registered (ARMY.KR) but not open: the builder does not offer it yet. */
const KR_SAMPLE = {
  good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'w_rohan', n: 4 }] },
    { hero: 'cap_rohan', opts: [], f: [{ uid: 'w_rohan', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan sample army', () => {
  test('the army is registered but not open, and its sample army is on the table', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: KR_SAMPLE });
    const r = await page.evaluate(() => ({
      open: Object.values(OPEN_LISTS).includes('KR'),
      key: ENGINE.G.sides.good.key,
      good: ENGINE.G.models.filter(m => m.side === 'good').map(m => m.uid)
    }));
    expect(r.open).toBe(false);
    expect(r.key).toBe('KR');
    expect(r.good.filter(u => u === 'w_rohan').length).toBe(6);
    expect(r.good).toContain('eomer');
    expect(r.good).toContain('cap_rohan');
  });
});
