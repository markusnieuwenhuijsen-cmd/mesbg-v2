// Bodyguard (Beregond, TTA) and Unbreakable Bond (Elladan / Elrohir, TTA): both rules are read from the TTA keyword text.
const { test, expect, startSmall } = require('./helpers');

const MW = { good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [] }, { hero: 'beregond', opts: [], f: [] }, { hero: 'elladan', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] } };

test.describe('Bodyguard (Beregond, TTA keyword)', () => {
  test('Beregond passes every Courage Test while the General (Aragorn) lives', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: MW });
    const r = await page.evaluate(() => {
      const G = ENGINE.G;
      const b = G.models.find(m => m.uid === 'beregond'), a = G.models.find(m => m.uid === 'aragorn');
      const alive = ENGINE.courageAuto(b, 'test');
      ENGINE.kill(a, 'is slain');
      const dead = ENGINE.courageAuto(b, 'test');
      return { alive, dead };
    });
    expect(r.alive).toBe('Bodyguard');
    expect(r.dead).toBeFalsy();     // the General is gone: no automatic pass from the Bodyguard rule
    expect(errors).toEqual([]);
  });
});

test.describe('Unbreakable Bond (Elladan / Elrohir, TTA keyword)', () => {
  test('after Elrohir is slain, Elladan must Charge, and he prefers the model that slew his brother', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page, { sides: MW });
    const r = await page.evaluate(() => {
      const G = ENGINE.G;
      const e = G.models.find(m => m.uid === 'elladan'), br = G.models.find(m => m.uid === 'elrohir');
      const orcs = G.models.filter(m => m.side !== e.side && m.uid && m.uid.startsWith('orc'));
      const killer = orcs.find(o => o.uid === 'orc_cap') || orcs[0];
      const other = orcs.find(o => o !== killer);
      e.x = 0; e.z = 0; killer.x = 4; killer.z = 0; other.x = -2.5; other.z = -1.5;
      if (br) { br.x = 1.5; br.z = 1.5; }
      G.ver++;
      const before = ENGINE.berserkTarget(e);           // brother alive: no compulsion
      br.slayer = killer.id;
      ENGINE.kill(br, 'is slain');
      const after = ENGINE.berserkTarget(e);
      return { before: before ? before.id : null, after: after ? after.id : null, killer: killer.id, other: other.id, has: !!br };
    });
    expect(r.has).toBe(true);
    expect(r.before).toBeNull();
    expect(r.after).toBe(r.killer);   // the killer is preferred even though the other orc is nearer
    expect(errors).toEqual([]);
  });
});
