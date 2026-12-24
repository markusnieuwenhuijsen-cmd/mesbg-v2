// Stand Fast is called at the END of the Hero's Activation (Rules Manual p.61: "at the end of their Activation they must call
// Stand Fast"). A Warrior that Activates afterwards measures the 6″ from where the Hero stands by then.
const { test, expect, startSmall, dice } = require('./helpers');

const CAP = 0, WARRIOR = 1;   // Captain of Minas Tirith and his first Warrior (startSmall deploys them in a row)
test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test.describe('Stand Fast at the end of the Hero’s Activation (Rules Manual p.61)', () => {
  test('a Hero who moves within 6″ of a Warrior saves him, but only once his own Activation has ended', async ({ app }) => {
    const { page } = app;
    // Good army Broken; the Captain stands 20″ from the Warrior, outside Stand Fast range
    await page.evaluate(({ cap, w }) => {
      const G = ENGINE.G; G.sides.good.broken = 1;
      G.models[cap].x = 0; G.models[cap].z = 20; G.models[w].x = 0; G.models[w].z = 40; G.ver++;
    }, { cap: CAP, w: WARRIOR });
    // The Captain passes his Broken Courage Test (6+6) and starts his Activation; he has not finished it yet
    await dice(page, 6, 6);
    await page.evaluate(id => { window.CAPP = ENGINE.beginActivation(ENGINE.G.models[id]).catch(() => null); }, CAP);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => ENGINE.G.cur)).toBe(CAP);
    expect(await page.evaluate(() => ENGINE.G.standFast.find(s => s.id === 0).pend)).toBe(CAP);   // called, but it counts only once his Activation is over
    // He moves to within 6″ of the Warrior, then his Activation ends (Stand Fast is called now)
    await page.evaluate(({ cap }) => { const G = ENGINE.G, c = G.models[cap]; c.x = 0; c.z = 36; c.st.act = 2; G.cur = null; G.ver++; }, { cap: CAP });
    expect(await page.evaluate(({ cap }) => ENGINE.G.standFast.some(s => s.id === cap && !s.pend || s.id === cap && ENGINE.G.cur !== cap), { cap: CAP })).toBe(true);
    // The Warrior fails his own Courage Test on the dice, but Stand Fast from the Captain saves him
    await dice(page, 1, 1);
    await page.evaluate(id => { window.WARP = ENGINE.beginActivation(ENGINE.G.models[id]).catch(() => null); }, WARRIOR);
    await page.waitForTimeout(300);
    expect(await page.evaluate(({ w }) => !!ENGINE.G.models[w].alive, { w: WARRIOR })).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
