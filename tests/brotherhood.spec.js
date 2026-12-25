// Strength of Brotherhood (Elladan / Elrohir, TTA keyword): within 3″ of his brother, a model re-rolls a natural 1 To Wound when making Strikes.
const { test, expect, startSmall, dice } = require('./helpers');

const MW = { good: { key: 'MOTW', gen: 'Elladan', warbands: [{ hero: 'elladan', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } };

// Strike once from Elladan at the orc, with the given dice. Returns the To Wound dice shown and dice left.
async function strike(page, dieList, brotherNear) {
  await startSmall(page, { sides: MW });
  const ids = await page.evaluate(() => {
    const G = ENGINE.G;
    return { e: G.models.find(m => m.uid === 'elladan').id, b: (G.models.find(m => m.uid === 'elrohir') || {}).id, o: G.models.find(m => m.uid === 'orc_cap').id };
  });
  await page.evaluate(({ e, b, o, near }) => {
    const G = ENGINE.G;
    G.models[e].x = 0; G.models[e].z = 0;
    G.models[o].x = 0; G.models[o].z = 30;
    if (b != null) { G.models[b].x = near ? 2 : 30; G.models[b].z = near ? 0 : -30; }
    ENGINE.G.ver++;
  }, { ...ids, near: brotherNear });
  await dice(page, ...dieList);
  return page.evaluate(async (o) => {
    const G = ENGINE.G;
    const groups = [];
    const ok = await ENGINE.woundRoll({ src: G.models.find(m => m.uid === 'elladan'), str: 4, tgt: G.models[o], strike: 1, groups, label: 'test' });
    return { ok, dice: groups[0] && groups[0].dice };
  }, ids.o);
}

test.describe('Strength of Brotherhood (TTA keyword)', () => {
  test('with Elrohir within 3″, a natural 1 To Wound is re-rolled', async ({ app }) => {
    const { page, errors } = app;
    const r = await strike(page, [1, 6, 6, 6], true);
    expect(r.dice).toEqual([6]);              // the 1 was re-rolled into a 6
    expect(r.ok).toBe(true);
    expect(errors).toEqual([]);
  });
  test('without Elrohir within 3″, the natural 1 stands', async ({ app }) => {
    const { page, errors } = app;
    const r = await strike(page, [1, 6, 6, 6], false);
    expect(r.dice).toEqual([1]);              // no re-roll: the 1 fails
    expect(r.ok).toBe(false);
    expect(errors).toEqual([]);
  });
});
