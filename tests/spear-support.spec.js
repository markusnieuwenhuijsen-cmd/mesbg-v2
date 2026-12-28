// Who may Support with a spear or a pike (Rules Manual p.104): Infantry only, never a friend on a bigger base,
// one spear per friend (a pike may stand behind a pike), and one Combat per spear in each Fight Phase.
const { test, expect, startSmall } = require('./helpers');

const SIDES = {
  good: { key: 'LL', gen: 'Galadhrim Captain', warbands: [{ hero: 'gal_cap', opts: [], f: [{ uid: 'gal_w', opt: 'sh', n: 4 }, { uid: 'guard_gc', opt: null, n: 3 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: SIDES });
  await app.page.evaluate(() => {
    const G = ENGINE.G, of = u => G.models.filter(m => m.uid === u);
    window.W = of('gal_w'); window.PK = of('guard_gc'); window.ORC = of('orc_w');
    for (const m of W) m.gear.spear = 1;
    // stand b straight behind a, at the side away from the enemy (dir 1: larger z), dx shifts it sideways round the base
    window.behind = (a, b, ang = 0) => { const d = a.r + b.r + .005; b.x = a.x + Math.sin(ang) * d; b.z = a.z + Math.cos(ang) * d; G.ver++; };
    window.sup = () => { G.phase = 'fight'; ENGINE.pairCombats(); return G.fights.map(f => f.sup.good.slice().sort((a, b) => a - b)); };
    W[0].x = 0; W[0].z = 0; ORC[0].x = 0; ORC[0].z = -(W[0].r + ORC[0].r + .005); G.ver++;
  });
});

test('one friend has one spear behind him, and a second spear is told so', async ({ app }) => {
  const r = await app.page.evaluate(async () => {
    W[1].x = -1; W[1].z = 3; W[2].x = 1; W[2].z = 3; ENGINE.G.ver++;
    await ENGINE.doSupport(W[1], W[0], true);
    const bar = ENGINE.supportBar(W[2], W[0]), was = [W[2].x, W[2].z];
    await ENGINE.doSupport(W[2], W[0], true);
    const stayed = W[2].x === was[0] && W[2].z === was[1];
    behind(W[0], W[1], -.6); behind(W[0], W[2], .7);   // both in base contact all the same
    const badges = [1, 2].map(i => ENGINE.supportingNow(W[i]));
    return { bar, stayed, badges, sup: sup(), first: W[1].id };
  });
  expect(r.bar).toContain('only one spear per friend');
  expect(r.stayed).toBe(true);
  expect(r.badges).toEqual([true, false]);
  expect(r.sup).toEqual([[r.first]]);
  expect(app.errors).toEqual([]);
});

test('in a Combat of two friends against one enemy each friend may have his own spear', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const o = ORC[0]; W[3].x = o.x + o.r + W[3].r + .005; W[3].z = o.z;
    behind(W[0], W[1], -.3); behind(W[3], W[2], .5);
    return { sup: sup(), want: [W[1].id, W[2].id] };
  });
  expect(r.sup).toEqual([r.want]);
});

test('no Support for a friend on a bigger base, and none from horseback', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const E = ENGINE, horse = { key: 'horse', alive: 1 };
    behind(W[0], W[1]); const same = sup()[0].length;
    E.G.phase = 'move'; W[0].mount = horse; E.G.ver++;
    const bar = E.supportBar(W[1], W[0]), can = E.canSupport(W[1], W[0]), badge = E.supportingNow(W[1]), big = sup()[0].length;
    W[1].mount = { ...horse }; E.G.ver++; const bothRide = sup()[0].length;
    return { same, bar, can, badge, big, bothRide };
  });
  expect(r.same).toBe(1);
  expect(r.bar).toContain('bigger base');
  expect(r.can).toBe(false); expect(r.badge).toBe(false);
  expect(r.big).toBe(0); expect(r.bothRide).toBe(0);
});

test('a model on a bigger base may Support a friend on a smaller one', async ({ app }) => {
  expect(await app.page.evaluate(() => { ENGINE.U(PK[0]).base = 40; behind(W[0], PK[0]); return sup()[0].length; })).toBe(1);
});

test('pikes: two Supports for one friend, the third pike in the column adds nothing', async ({ app }) => {
  const r = await app.page.evaluate(() => { behind(W[0], PK[0]); behind(PK[0], PK[1]); behind(PK[1], PK[2]); return { sup: sup(), want: [PK[0].id, PK[1].id] }; });
  expect(r.sup).toEqual([r.want]);
});

test('a spear that Supported a fought Combat does not Support a second one', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const G = ENGINE.G;
    behind(W[0], W[1], .4);
    W[3].x = W[1].x + W[1].r + W[3].r + .005; W[3].z = W[1].z; ORC[1].x = W[3].x + W[3].r + ORC[1].r + .005; ORC[1].z = W[3].z; G.ver++;
    W[1].st.supports = W[0].id;
    sup(); const f = G.fights.find(f => f.good.includes(W[0].id)), before = f.sup.good.slice();
    f.done = 1; ORC[0].alive = 0; G.ver++; ENGINE.repairCombats();
    const open = G.fights.find(f => !f.done);
    return { before, me: W[1].id, open: open.good, other: W[3].id, after: open.sup.good };
  });
  expect(r.before).toEqual([r.me]);
  expect(r.open).toEqual([r.other]);
  expect(r.after).toEqual([]);
});

test('a model that has fought Supports no other Combat, unless a Heroic Combat gave it a Move', async ({ app }) => {
  const go = hc => app.page.evaluate(hc => {
    const G = ENGINE.G; ORC[0].alive = 1; W[0].st.hcMoves = 0;
    W[3].x = W[0].x + W[0].r + W[3].r + .005; W[3].z = 0; ORC[1].x = W[3].x + W[3].r + ORC[1].r + .005; ORC[1].z = 0; G.ver++;
    sup(); G.fights.find(f => f.good.includes(W[0].id)).done = 1; ORC[0].alive = 0; if (hc) W[0].st.hcMoves = 1; G.ver++; ENGINE.repairCombats();
    return G.fights.find(f => !f.done).sup.good.length;
  }, hc);
  expect(await go(false)).toBe(0);
  expect(await go(true)).toBe(1);
});

test('a Hero who declared a Heroic Action in the Fight Phase does not Support', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const cap = ENGINE.G.models.find(m => m.uid === 'gal_cap'); cap.gear.spear = 1; behind(W[0], cap);
    const before = sup()[0].length; cap.st.fightHeroic = 1; return [before, sup()[0].length];
  });
  expect(r).toEqual([1, 0]);
});
