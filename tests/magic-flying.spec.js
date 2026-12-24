// A Flying model must land before it Casts, so it cannot Cast while above other models (Rules Manual p.114).
// Smaug flies and has Magical Powers, so this case is in the playable lists.
const { test, expect, startSmall, put } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'DS', gen: 'Smaug', warbands: [{ hero: 'smaug', opts: [], f: [] }] }
};

test.describe('Flying casters (Rules Manual p.114)', () => {
  test('Smaug cannot Cast while he is above a model, and can once he has landed clear of it', async ({ app }) => {
    const { page, errors } = app; await startSmall(page, { sides: SIDES });
    await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
    const s = await put(page, { side: 'evil', uid: 'smaug', n: 0 }, 0, 0);
    const w = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 0, 1);
    await page.evaluate(id => { const G = ENGINE.G; G.phase = 'move'; G.active = 'evil'; G.models[id].W = 3; G.ver++; }, s);
    const above = await page.evaluate(id => ENGINE.castable(ENGINE.G.models[id]), s);
    expect(above).toContain('above other models');
    await page.evaluate(id => { ENGINE.G.models[id].x = 0; ENGINE.G.models[id].z = -30; ENGINE.G.ver++; }, w);
    const landed = await page.evaluate(id => ENGINE.castable(ENGINE.G.models[id]), s);
    expect(landed).toBe('ok');
    expect(errors).toEqual([]);
  });
});
