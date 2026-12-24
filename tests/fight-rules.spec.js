// Fight Phase (Rules Manual p.54 Multiple Attacks and Outnumbered; p.104 Supporting). Dice are fixed with WT_TEST_DICE where a roll is made.
const { test, expect, startSmall } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

// the ids of one side's models, in order
const ids = page => page.evaluate(() => ({ good: ENGINE.G.models.filter(m => m.side === ENGINE.G.models[0].side && m.alive).map(m => m.id) }));

// put a model at (x,z), with or without a spear
async function place(page, id, x, z, gear = {}) {
  await page.evaluate(({ id, x, z, gear }) => {
    const m = ENGINE.G.models[id]; m.x = x; m.z = z; Object.assign(m.gear, gear); ENGINE.refigure(m); ENGINE.G.ver++;
  }, { id, x, z, gear });
}

test.describe('Supporting (Rules Manual p.104, spears and pikes)', () => {
  test('a spear Supports a friend engaged with the enemy: it moves behind him and is recorded as Supporting him', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIDES });
    const { good } = await ids(page);
    const [F, S] = good;
    await place(page, F, 0, 10);
    const enemy = await page.evaluate(() => ENGINE.G.models.find(m => m.side !== ENGINE.G.models[0].side).id);
    await place(page, enemy, 0, 9);
    await place(page, S, 0.5, 13, { spear: 1 });   // a spear moves in from just behind its friend
    await page.evaluate(async ({ S, F }) => { const G = ENGINE.G; await ENGINE.doSupport(G.models[S], G.models[F], true); }, { S, F });
    const r = await page.evaluate(({ S, F }) => { const G = ENGINE.G; return { supports: G.models[S].st.supports, dist: Math.hypot(G.models[S].x - G.models[F].x, G.models[S].z - G.models[F].z) }; }, { S, F });
    expect(r.supports).toBe(F);
    expect(r.dist).toBeLessThan(2.5);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Supporting with a pike (Rules Manual p.104)', () => {
  test('a pike Supports a pike that is itself Supporting a friend engaged with the enemy', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIDES });
    const { good } = await ids(page);
    const [F, P1, P2] = good;
    await place(page, F, 0, 10);
    const enemy = await page.evaluate(() => ENGINE.G.models.find(m => m.side !== ENGINE.G.models[0].side).id);
    await place(page, enemy, 0, 9);
    await place(page, P1, 0.5, 13, { pike: 1, spear: 1 });
    await place(page, P2, 0.5, 16, { pike: 1, spear: 1 });
    await page.evaluate(async ({ F, P1, P2 }) => { const G = ENGINE.G; await ENGINE.doSupport(G.models[P1], G.models[F], true); await ENGINE.doSupport(G.models[P2], G.models[P1], true); }, { F, P1, P2 });
    const sup = await page.evaluate(({ P1, P2 }) => ENGINE.G.models[P2].st.supports, { P1, P2 });
    expect(sup).toBe(P1);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Outnumbered (Rules Manual p.54)', () => {
  test('a model fighting two enemies with no friend in the Combat is Outnumbered', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIDES });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, good = G.models.filter(m => m.side === G.models[0].side), evil = G.models.filter(m => m.side !== G.models[0].side);
      const F = good[0], O = [evil[0], evil[1]];
      G.phase = 'fight';
      G.fights = [{ [F.side]: [F.id], [evil[0].side]: O.map(o => o.id) }];
      return ENGINE.outnumbered(F);
    });
    expect(r).toBe(true);
  });
});
