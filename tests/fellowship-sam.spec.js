// Sam's "Let him go or I'll have you, Longshanks!" (Fellowship). Reading: a successful Heroic Combat (every enemy in his Combat falls)
// makes his Move to join Frodo's Combat, or as close to Frodo as he can get. Dice are fixed where a roll matters.
const { test, expect, startSmall, dice } = require('./helpers');

const SIDES = {
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: [
    { hero: 'aragorn_strider', opts: [], f: [] },
    { hero: 'frodo', opts: [], f: [] },
    { hero: 'sam', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

// Frodo engaged by one orc east of him; Sam 4" west of Frodo, engaged by another orc west of Sam; the rest far away.
const SETUP = () => {
  const G = ENGINE.G, g = uid => G.models.find(m => m.uid === uid && m.side === 'good'), ev = G.models.filter(m => m.side === 'evil');
  const fro = g('frodo'), sam = g('sam'), ar = g('aragorn_strider');
  const Z = 15;   // clear ground, away from the ruin in the middle of the classic map
  fro.x = 0; fro.z = Z;
  ev[0].x = fro.r + ev[0].r + 0.02; ev[0].z = Z;
  sam.x = -4; sam.z = Z;
  ev[1].x = sam.x - (sam.r + ev[1].r + 0.02); ev[1].z = Z;
  ar.x = 15; ar.z = -15;
  ev.slice(2).forEach((m, i) => { m.x = 25; m.z = 25 + i * 2; });
  G.models.forEach(m => { m.alive = 1; m.fx.transfix = 0; });
  G.ver++; ENGINE.pairCombats();
  return { fro: fro.id, sam: sam.id, o1: ev[0].id, o2: ev[1].id };
};

test.describe("Let him go or I'll have you, Longshanks! (Sam)", () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

  test('an NPC Sam declares the free Heroic Combat from his own Combat when Frodo is engaged within 6"', async ({ app }) => {
    const { page } = app;
    const ids = await page.evaluate(SETUP);
    const r = await page.evaluate(async ids => {
      const G = ENGINE.G;
      G.ctrl.good = 'ai';
      await ENGINE.letHimGoDeclare({});
      G.ctrl.good = 'human';
      const f = G.fights.find(x => x.good.includes(ids.sam));
      return { letGo: f.letGo, hc: f.hc, frodo: ids.fro, sam: ids.sam, sup: f.sup };
    }, ids);
    expect(r.letGo).toBe(r.frodo);
    expect(r.hc).toContain(r.sam);
  });

  test('not declared when Frodo is not Engaged', async ({ app }) => {
    const { page } = app;
    const ids = await page.evaluate(SETUP);
    const r = await page.evaluate(async ids => {
      const G = ENGINE.G;
      G.models.find(m => m.id === ids.o1).x = 30; G.ver++; ENGINE.pairCombats();
      G.ctrl.good = 'ai';
      await ENGINE.letHimGoDeclare({});
      G.ctrl.good = 'human';
      const f = G.fights.find(x => x.good.includes(ids.sam));
      return { letGo: f.letGo || null, hc: f.hc || [] };
    }, ids);
    expect(r.letGo).toBeNull();
    expect(r.hc).toEqual([]);
  });

  test('not declared when Sam is already in Frodo\'s Combat', async ({ app }) => {
    const { page } = app;
    const ids = await page.evaluate(SETUP);
    const r = await page.evaluate(async ids => {
      const G = ENGINE.G, sam = G.models.find(m => m.id === ids.sam), fro = G.models.find(m => m.id === ids.fro);
      sam.x = fro.x - 1; sam.z = 0.5; G.ver++; ENGINE.pairCombats();
      G.ctrl.good = 'ai';
      await ENGINE.letHimGoDeclare({});
      G.ctrl.good = 'human';
      const f = G.fights.find(x => x.good.includes(fro.id));
      return { letGo: f.letGo || null };
    }, ids);
    expect(r.letGo).toBeNull();
  });

  test('after a successful Heroic Combat Sam moves closer to Frodo', async ({ app }) => {
    const { page } = app;
    const ids = await page.evaluate(SETUP);
    const r = await page.evaluate(async ids => {
      const G = ENGINE.G, sam = G.models.find(m => m.id === ids.sam), fro = G.models.find(m => m.id === ids.fro);
      const o2 = G.models.find(m => m.id === ids.o2);
      o2.alive = 0; G.ver++; ENGINE.pairCombats();   // his Heroic Combat is won and every enemy in it falls
      const before = Math.hypot(sam.x - fro.x, sam.z - fro.z);
      G.ctrl.good = 'ai';
      await ENGINE.letHimGo(sam, fro.id);
      G.ctrl.good = 'human';
      return { before, after: Math.hypot(sam.x - fro.x, sam.z - fro.z), hcMove: !!G.hcMove };
    }, ids);
    expect(r.after).toBeLessThan(r.before);
    expect(r.hcMove).toBe(false);
  });

  test('a successful Heroic Combat: Sam joins Frodo, and the other winner in his Combat still moves', async ({ app }) => {
    const { page } = app;
    await dice(page, ...Array(300).fill(6));
    // Aragorn stands in Sam's Combat too (both good, one orc). All dice are sixes: the Duel is won and the orc falls.
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, g = uid => G.models.find(m => m.uid === uid && m.side === 'good'), ev = G.models.filter(m => m.side === 'evil');
      const fro = g('frodo'), sam = g('sam'), ar = g('aragorn_strider'), o2 = ev[1];
      const Z = 15;
      fro.x = 0; fro.z = Z; ev[0].x = fro.r + ev[0].r + 0.02; ev[0].z = Z;
      sam.x = -4; sam.z = Z; o2.x = sam.x - (sam.r + o2.r + 0.02); o2.z = Z; o2.wounds = 1;
      ar.x = o2.x - (ar.r + o2.r + 0.02); ar.z = Z;
      ev[2].x = 26; ev[2].z = 26;
      ev.slice(3).forEach((m, i) => { m.x = 25; m.z = 25 + i * 2; });
      G.models.forEach(m => { if (m.side === 'good' && !['frodo', 'sam', 'aragorn_strider'].includes(m.uid)) m.alive = 0; });
      G.ver++; ENGINE.pairCombats();
      const f = G.fights.find(x => x.good.includes(sam.id));
      G.ctrl.good = 'ai'; G.ctrl.evil = 'ai';
      f.hc = [sam.id]; f.letGo = fro.id;
      const before = Math.hypot(sam.x - fro.x, sam.z - fro.z);
      await ENGINE.openCombat(f);
      G.ctrl.good = 'human'; G.ctrl.evil = 'human';
      return { before, after: Math.hypot(sam.x - fro.x, sam.z - fro.z), o2Alive: o2.alive, aragornMoves: ar.st.hcMoved === G.turn, samMoves: sam.st.hcMoved === G.turn };
    });
    expect(r.o2Alive).toBe(0);
    expect(r.after).toBeLessThan(r.before);
    expect(r.samMoves).toBe(true);
    expect(r.aragornMoves).toBe(true);
  });
});
