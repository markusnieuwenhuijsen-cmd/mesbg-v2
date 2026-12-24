// Unbreakable Bond (TTA): a Hero engaged with the model that slew his brother must declare a free Heroic Challenge against him.
// Arwen's option Hadhafang (0 points, TTA): an Elven hand-and-a-half weapon, +1 To Wound when making Strikes against a Spirit model.
const { test, expect, startSmall } = require('./helpers');

const MW = { good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [] }, { hero: 'elladan', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } };
const RIV = { good: { key: 'RIV', gen: 'Elrond, Master of Rivendell', warbands: [{ hero: 'elrond', opts: [], f: [] }, { hero: 'arwen', opts: ['hadh'], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } };

test.describe('Unbreakable Bond: free Heroic Challenge against the slayer of the brother', () => {
  test('the Hero who slew Elrohir is challenged, even though the Bond does not depend on tier', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: MW });
    const pre = await page.evaluate(() => {
      const G = ENGINE.G;
      const e = G.models.find(m => m.uid === 'elladan'), br = G.models.find(m => m.uid === 'elrohir');
      const k = G.models.find(m => m.uid === 'orc_cap');
      e.x = 0; e.z = 0; k.x = 0.6; k.z = 0; G.ver++;
      const none = ENGINE.bondKiller(e);                       // brother alive: nothing
      br.slayer = k.id; ENGINE.kill(br, 'is slain');
      const got = ENGINE.bondKiller(e);
      return { none: none ? 'set' : null, got: got ? got.id : null, k: k.id, e: e.id };
    });
    expect(pre.none).toBeNull();
    expect(pre.got).toBe(pre.k);
    // Issue the challenge; the evil Captain is a human-controlled Hero here, so he gets the Accept prompt.
    await page.evaluate(() => { const G = ENGINE.G; window.__bc = ENGINE.issueChallenge(G.models.find(m => m.uid === 'elladan'), G.models.find(m => m.uid === 'orc_cap')); });
    await page.locator('#box button[data-v="y"]').click();
    await page.evaluate(() => window.__bc);
    const chal = await page.evaluate(() => ENGINE.G.chal.map(c => ({ by: ENGINE.G.models[c.by].uid, tgt: ENGINE.G.models[c.tgt].uid, acc: c.acc })));
    expect(chal).toEqual([{ by: 'elladan', tgt: 'orc_cap', acc: 1 }]);
    // Afterwards no second free Challenge while the first stands
    const again = await page.evaluate(() => { const G = ENGINE.G; return ENGINE.bondKiller(G.models.find(m => m.uid === 'elladan')); });
    expect(again).toBeNull();
    expect(errors).toEqual([]);
  });
});

test.describe('Arwen’s option Hadhafang (TTA, 0 points)', () => {
  test('Arwen with Hadhafang fights as an Elven hand-and-a-half weapon and gets the bonus against Spirits', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: RIV });
    const r = await page.evaluate(() => {
      const G = ENGINE.G;
      const a = G.models.find(m => m.uid === 'arwen'), o = G.models.find(m => m.uid === 'orc_cap');
      const before = ENGINE.allianceMod(a, o);
      ENGINE.U(o).kw.push('Spirit');                           // a Spirit target for the test
      const spirit = ENGINE.allianceMod(a, o);
      return { pts: a.pts, gear: !!a.gear.hadhafang, type: ENGINE.mType(a), before, spirit };
    });
    expect(r.gear).toBe(true);
    expect(r.type).toBe('hah');
    expect(r.before).toBe(0);
    expect(r.spirit).toBe(1);
    expect(errors).toEqual([]);
  });
  test('Arwen without the option has no Hadhafang', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: { ...RIV, good: { ...RIV.good, warbands: [{ hero: 'elrond', opts: [], f: [] }, { hero: 'arwen', opts: [], f: [] }] } } });
    const r = await page.evaluate(() => { const a = ENGINE.G.models.find(m => m.uid === 'arwen'); return { gear: !!a.gear.hadhafang, type: ENGINE.mType(a) }; });
    expect(r.gear).toBe(false);
    expect(r.type).not.toBe('hah');
    expect(errors).toEqual([]);
  });
});
