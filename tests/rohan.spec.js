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

/* Kingdom of Rohan rules after Expert Rider: Arise, Riders of Rohan! (a Rider that charges within 12" of the General
   fights at +1 Fight), and "Ride for ruin and the world's ending" (Rohan Cavalry that charge fight at +1 Strength). */
const ROH = {
  good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'rider_rohan', n: 1 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan: Arise and Ride for ruin', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: ROH }); });

  const stats = page => page.evaluate(() => {
    const G = ENGINE.G, gen = G.models.find(m => m.uid === 'eomer'), rider = G.models.find(m => m.uid === 'rider_rohan');
    return { gen, rider, f: ENGINE.S(rider).f, s: ENGINE.S(rider).s };
  });

  test('Arise, Riders of Rohan!: a charging Rider within 12" of the General gets +1 Fight', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => {
      const G = ENGINE.G, gen = G.models.find(m => m.uid === 'eomer'), rider = G.models.find(m => m.uid === 'rider_rohan');
      gen.x = 0; gen.z = 0; rider.x = 8; rider.z = 0; rider.st.charged = 1; G.ver++;
    });
    const near = await stats(page);
    await page.evaluate(() => { const G = ENGINE.G, rider = G.models.find(m => m.uid === 'rider_rohan'); rider.x = 30; G.ver++; });
    const far = await stats(page);
    await page.evaluate(() => { const G = ENGINE.G, rider = G.models.find(m => m.uid === 'rider_rohan'); rider.st.charged = 0; rider.x = 8; G.ver++; });
    const notCharged = await stats(page);
    expect(near.f).toBe(far.f + 1);                      // in range: +1 Fight; out of range: none
    expect(notCharged.f).toBe(far.f);                    // no charge: no Fight bonus
  });

  test('Ride for ruin: a Rohan Cavalry model that charges fights at +1 Strength, a model not charging does not', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { const rider = ENGINE.G.models.find(m => m.uid === 'rider_rohan'); rider.st.charged = 1; ENGINE.G.ver++; });
    const charged = await stats(page);
    await page.evaluate(() => { const rider = ENGINE.G.models.find(m => m.uid === 'rider_rohan'); rider.st.charged = 0; ENGINE.G.ver++; });
    const plain = await stats(page);
    expect(charged.s).toBe(plain.s + 1);
  });
});

/* Vanguard: an Outrider may benefit from a friendly Hero's Stand Fast regardless of range. */
const VAN = {
  good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'rohan_outrider', n: 1 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan: Vanguard', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: VAN }); });

  // The army is Broken; Éomer has called Stand Fast! and stands 20" away, far beyond his 6" range.
  const setup = page => page.evaluate(() => {
    const G = ENGINE.G, gen = G.models.find(m => m.uid === 'eomer'), out = G.models.find(m => m.uid === 'rohan_outrider');
    G.sides.good.broken = 1; gen.x = 0; gen.z = 0; out.x = 20; out.z = 0;
    G.standFast = [{ id: gen.id, r: 6, heroes: false, windlord: false }]; G.ver++;
    return out.id;
  });

  test('Vanguard: Stand Fast from a Hero out of range still holds the Outrider', async ({ app }) => {
    const { page } = app;
    const id = await setup(page);
    await dice(page, 1, 1);                                   // would fail a Courage Test: must not be rolled
    const r = await page.evaluate(async id => { const m = ENGINE.G.models[id]; const ok = await ENGINE.beginActivation(m, false); return { ok, alive: !!m.alive }; }, id);
    expect(r.alive).toBe(true);
    expect(await diceLeft(page)).toBe(2);                     // no Courage Test was taken
  });

  test('without Vanguard the Outrider out of range takes the Courage Test and flees', async ({ app }) => {
    const { page } = app;
    const id = await setup(page);
    // Éomer is taken off the table: otherwise Fear no enemy (Line of Sight to him) passes the Courage Test
    await page.evaluate(() => { UNITS.rohan_outrider.flags.vanguard = 0; ENGINE.G.models.find(m => m.uid === 'eomer').alive = 0; });
    await dice(page, 1, 1);
    const r = await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.beginActivation(m, false); return { alive: !!m.alive }; }, id);
    expect(r.alive).toBe(false);
    expect(await diceLeft(page)).toBe(0);
  });
});

/* Spear Mastery: a Warrior of Rohan may use its throwing spears as a spear in the Fight Phase. */
const SPEAR = {
  good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'w_rohan', n: 1, opt: 'shts' }, { uid: 'w_rohan', n: 1, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan: Spear Mastery', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SPEAR }); });

  test('Spear Mastery: throwing spears count as a spear for a Warrior of Rohan', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, ws = G.models.filter(m => m.uid === 'w_rohan');
      const withTs = ws.find(m => m.gear.missile === 'tspear'), withBow = ws.find(m => m.gear.missile === 'bow');
      return { withTs: !!ENGINE.canSpear(withTs), withBow: !!ENGINE.canSpear(withBow) };
    });
    expect(r.withTs).toBe(true);
    expect(r.withBow).toBe(false);
  });

  test('without Spear Mastery the throwing spears are not a spear', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { UNITS.w_rohan.flags.spearMastery = 0; });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, m = G.models.find(x => x.uid === 'w_rohan' && x.gear.missile === 'tspear');
      return !!ENGINE.canSpear(m);
    });
    expect(r).toBe(false);
  });
});

/* NPC against NPC: a Kingdom of Rohan army against the White Hand, three turns, no errors. */
test.describe('Kingdom of Rohan NPC games', () => {
  for (const scenario of ['to_the_death', 'domination']) {
    test(`Kingdom of Rohan vs White Hand, ${scenario}, runs to the end without errors`, async ({ app }) => {
      test.setTimeout(120000);
      const { page, errors } = app;
      const over = await page.evaluate(({ scenario }) => new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
        window.startGame({ limit: 500, scenario, sides: {
          good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
            { hero: 'eomer', opts: ['ff'], f: [{ uid: 'w_rohan', n: 6 }, { uid: 'rohan_outrider', n: 2 }] }] },
          evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 8 }] }] } },
          ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
          { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
      }), { scenario });
      expect(['good', 'evil', null]).toContain(over.win);
      expect(over.vp.good).toBeGreaterThanOrEqual(0);
      expect(over.vp.evil).toBeGreaterThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
});

/* The Price of Grief: when Théoden or Éowyn is removed as a casualty, Éomer re-rolls failed To Wound rolls in Strikes. */
const POG = {
  good: { key: 'KR', gen: 'Théoden, King of Rohan', warbands: [
    { hero: 'theoden', opts: [], f: [] },
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'w_rohan', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan: The Price of Grief', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: POG }); });

  // a Strike of Éomer at Strength 4 into a Defence 5 warrior needs a 5+: a first roll of 2 fails, and a re-roll of 6 wounds
  const strike = page => page.evaluate(async () => {
    const G = ENGINE.G, eo = G.models.find(m => m.uid === 'eomer'), orc = G.models.find(m => m.uid === 'orc_w');
    const groups = [];
    const ok = await ENGINE.woundRoll({ src: eo, str: 4, tgt: orc, part: 'rider', strike: 1, noMight: true, groups, label: 'Strike' });
    return { ok, first: groups.map(g => g.dice).flat() };
  });

  test('when Théoden is slain, Éomer re-rolls failed To Wound rolls in Strikes', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { const G = ENGINE.G, t = G.models.find(m => m.uid === 'theoden'); ENGINE.kill(t, 'is slain'); });
    await dice(page, 2, 6);
    const r = await strike(page);
    expect(r.ok).toBe(true);
    expect(await diceLeft(page)).toBe(0);                 // the 2 was re-rolled into the 6
  });

  test('before Théoden falls, Éomer does not re-roll', async ({ app }) => {
    const { page } = app;
    await dice(page, 2, 6);
    const r = await strike(page);
    expect(r.ok).toBe(false);
    expect(await diceLeft(page)).toBe(1);                 // the 6 was not used
  });
});

/* Fear no enemy (Kingdom of Rohan army bonus): Éomer is Fearless, and friendly Rohan models that can draw Line of Sight to him pass their Courage Tests. */
const FNE = {
  good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [
    { hero: 'eomer', opts: ['ff'], f: [{ uid: 'w_rohan', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Kingdom of Rohan: Fear no enemy', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: FNE }); });

  test('Éomer is Fearless, and a Rohan warrior with Line of Sight to him passes Courage automatically', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, eo = G.models.find(m => m.uid === 'eomer'), w = G.models.find(m => m.uid === 'w_rohan');
      w.x = eo.x + 3; w.z = eo.z;
      return { eoFearless: !!ENGINE.flag(eo, 'fearless'), auto: ENGINE.courageAuto(w, 'Test') };
    });
    expect(r.eoFearless).toBe(true);
    expect(r.auto).toBe('Fear no enemy');
  });
});

/* Composition (Kingdom of Rohan, TTA): Riders of Rohan do not count towards the Bow Limit. */
test.describe('Kingdom of Rohan: Composition', () => {
  test('Riders of Rohan do not count towards the Bow Limit; Rohan Warriors with bows still do', async ({ app }) => {
    const { page } = app;
    const riders = [{ uid: 'rider_rohan', opt: '', n: 4 }];
    const archers = [{ uid: 'w_rohan', opt: 'bow', n: 4 }];
    const r = await page.evaluate(({ riders, archers }) => {
      const chk = wbs => WTB.check('good', { good: wbs }, { good: 'KR' }, 500);
      return { riders: chk([{ hero: 'eomer', opts: ['ff'], f: riders }]).bows, archers: chk([{ hero: 'eomer', opts: ['ff'], f: archers }]).bows };
    }, { riders, archers });
    expect(r.riders).toBe(0);
    expect(r.archers).toBe(4);
  });
});

/* Home of the Horse Lords (Kingdom of Rohan army bonus): a friendly model passes its Horse Lord roll on a natural 5. */
test.describe('Kingdom of Rohan: Home of the Horse Lords', () => {
  test('a natural 5 on the Horse Lord roll ignores a Mount wound', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: { good: { key: 'KR', gen: 'Éomer, Marshal of the Riddermark', warbands: [{ hero: 'eomer', opts: ['ff'], f: [] }] }, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } } });
    const id = await page.evaluate(() => ENGINE.G.models.find(m => m.uid === 'eomer').id);
    await dice(page, 5);
    await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.wound(m, 'mount', null, []); }, id);
    expect(await diceLeft(page)).toBe(0);
    expect(await page.evaluate(id => ENGINE.G.models[id].mount.alive, id)).toBe(1);
  });
});
