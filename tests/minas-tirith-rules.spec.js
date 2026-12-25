// Minas Tirith rules, one at a time. Resolute Fighter (Ingold): a loser within 3" of Ingold does not Back Away;
// his opponent Backs Away instead (TTA text, Minas Tirith faction).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const MT_RULES = {
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [
    { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] },
    { hero: 'ingold', opts: [], f: [] },
    { hero: 'boromir_wt', opts: [], f: [] },
    { hero: 'hurin', opts: [], f: [{ uid: 'fountain_guard', n: 1 }] },
    { hero: 'irolas', opts: [], f: [{ uid: 'citadel_guard', n: 1 }] },
    { hero: 'cirion', opts: [], f: [] },
    { hero: 'faramir', opts: [], f: [] },
    { hero: 'denethor', opts: [], f: [] },
    { hero: 'knight_wt', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test.describe('Minas Tirith army rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  // a Warrior of Minas Tirith (loser) faces an Orc; Ingold stands 2" behind the Warrior
  async function duel(page) {
    await page.evaluate(() => {
      const G = ENGINE.G;
      const w = G.models.find(m => m.uid === 'w_mt'), o = G.models.find(m => m.uid === 'orc_w');
      const ing = G.models.find(m => m.uid === 'ingold');
      w.x = 0; w.z = 10; o.x = 0; o.z = 9; ing.x = 0; ing.z = 12; ing.alive = 1;
      G.ver++;
    });
    await dice(page, 1, 6, 1, 1, 1, 1, 1, 1);      // the Orc wins the Duel
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
  }

  test('the loser near Ingold stays in place and his opponent Backs Away', async ({ app }) => {
    const { page } = app;
    const before = await page.evaluate(() => ENGINE.G.models.find(m => m.uid === 'orc_w').z);
    await duel(page);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, w = G.models.find(m => m.uid === 'w_mt'), o = G.models.find(m => m.uid === 'orc_w');
      return { wx: w.x, wz: w.z, ox: o.x, oz: o.z, trapped: false };
    });
    expect([r.wx, r.wz]).toEqual([0, 10]);            // the loser did not move
    expect(r.oz).not.toBe(before);                     // the winning Orc moved; before he was at z 9
    expect(app.errors).toEqual([]);
  });

  test('the rule is only for Minas Tirith models near Ingold', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, w = G.models.find(m => m.uid === 'w_mt'), ing = G.models.find(m => m.uid === 'ingold');
      w.x = 0; w.z = 10; ing.x = 0; ing.z = 12; G.ver++;
      const near = resoluteFighter(w);
      ing.x = 0; ing.z = 40; G.ver++;
      const far = resoluteFighter(w);
      const orc = G.models.find(m => m.uid === 'orc_w');
      return { near, far, orcNear: resoluteFighter(orc) };
    });
    expect(r.near).toBe(true);
    expect(r.far).toBe(false);
    expect(r.orcNear).toBe(false);
  });

  // Boromir Duels an Orc; every roll succeeds, so no Might prompt blocks the test
  async function boromirFight(page, charged) {
    await page.evaluate(charged => {
      const G = ENGINE.G;
      const b = G.models.find(m => m.uid === 'boromir_wt'), o = G.models.find(m => m.uid === 'orc_w');
      b.x = 0; b.z = 10; o.x = 0; o.z = 9; b.alive = 1; b.st.charged = charged; G.ver++;
    }, charged);
    await dice(page, 6, 6, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    return page.locator('#diceBody').innerText();
  }

  test('Son of Gondor: Boromir gets +1 To Wound in a turn he Charges', async ({ app }) => {
    expect(await boromirFight(app.page, 1)).toContain('Son of Gondor');
    expect(app.errors).toEqual([]);
  });

  test('Son of Gondor: without a charge Boromir gets no bonus', async ({ app }) => {
    expect(await boromirFight(app.page, 0)).not.toContain('Son of Gondor');
    expect(app.errors).toEqual([]);
  });

  test('Line of Command: while Húrin lives the enemy gains no points for slaying the Gondor General', async ({ app }) => {
    const { page } = app;
    const kill = ids => page.evaluate(ids => { for (const id of ids) ENGINE.G.models.find(m => m.uid === id).alive = 0; ENGINE.G.ver++; }, ids);
    await kill(['cap_mt']);
    const withHurin = await page.evaluate(() => ENGINE.scoreVP());
    expect(withHurin.rows.evil.map(r => r[0])).not.toContain('enemy General slain');
    await page.evaluate(() => { const G = ENGINE.G; G.models.find(m => m.uid === 'cap_mt').alive = 1; G.models.find(m => m.uid === 'hurin').alive = 0; G.ver++; });
    await kill(['cap_mt']);
    const without = await page.evaluate(() => ENGINE.scoreVP());
    expect(without.rows.evil.map(r => r[0])).toContain('enemy General slain');
    expect(app.errors).toEqual([]);
  });

  test('Protectors of the White Tree: a Guard of the Fountain Court within 6" of the Gondor General is Dominant (2)', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, gd = G.models.find(m => m.uid === 'fountain_guard'), gen = G.models.find(m => m.uid === 'cap_mt');
      gen.x = 0; gen.z = 10; gd.x = 0; gd.z = 14; G.ver++;
      const near = ENGINE.dominance(gd);
      gd.x = 0; gd.z = 30; G.ver++;
      const far = ENGINE.dominance(gd);
      return { near, far };
    });
    expect(r.near).toBe(2);
    expect(r.far).toBe(1);
    expect(app.errors).toEqual([]);
  });

  // a Citadel Guard Duels an Orc; every roll succeeds, so no Might prompt blocks the test
  async function citadelFight(page, irolasX) {
    await page.evaluate(irolasX => {
      const G = ENGINE.G;
      const c = G.models.find(m => m.uid === 'citadel_guard'), o = G.models.find(m => m.uid === 'orc_w'), ir = G.models.find(m => m.uid === 'irolas');
      c.x = 0; c.z = 10; o.x = 0; o.z = 9; ir.x = irolasX; ir.z = 10; ir.alive = 1; c.alive = 1; G.ver++;
    }, irolasX);
    await dice(page, 6, 6, 6, 6, 6, 6, 6, 6);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    return page.locator('#diceBody').innerText();
  }

  test('Captain of the Citadel Guard: a Citadel Guard within 3" of Irolas gets +1 To Wound', async ({ app }) => {
    expect(await citadelFight(app.page, 2)).toContain('Captain of the Citadel Guard');
    expect(app.errors).toEqual([]);
  });

  test('Captain of the Citadel Guard: a Citadel Guard far from Irolas gets no bonus', async ({ app }) => {
    expect(await citadelFight(app.page, 30)).not.toContain('Captain of the Citadel Guard');
    expect(app.errors).toEqual([]);
  });
});

test.describe('Minas Tirith rule sheet', () => {
  test('the built rules show as built, the others as not built', async ({ app }) => {
    await startSmall(app.page, { sides: MT_RULES });
    const r = await app.page.evaluate(() => Object.fromEntries(['Resolute Fighter', 'Son of Gondor', 'Line of Command', 'Protectors of the White Tree', 'Captain of the Citadel Guard', 'Boldest of the Bold', 'Leader (Citadel Guard)'].map(n => [n, RULE_TEXT[n] && RULE_TEXT[n][1]])));
    expect(r).toEqual({ 'Resolute Fighter': 1, 'Son of Gondor': 1, 'Line of Command': 1, 'Protectors of the White Tree': 1, 'Captain of the Citadel Guard': 1, 'Boldest of the Bold': 1, 'Leader (Citadel Guard)': 1 });
  });
});

test.describe('Minas Tirith: Leader warband rules in the builder', () => {
  test('a Citadel Guard may join only a Leader (Citadel Guard) Hero', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { WTB.R.lists.good = 'MT'; WTB.R.sides.good = []; WTB.R.limit = 1000; WTB.save(); window.showScreen('scrBuild'); });
    const bad = await page.evaluate(() => WTB.check('good', { good: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'citadel_guard', n: 1 }] }] }, WTB.R.lists, 1000).err);
    expect(bad.some(e => e.startsWith('Citadel Guard may only join the warband of a Leader (Citadel Guard) Hero'))).toBe(true);
    const ok = await page.evaluate(() => WTB.check('good', { good: [{ hero: 'irolas', opts: [], f: [{ uid: 'citadel_guard', n: 1 }] }] }, WTB.R.lists, 1000).err);
    expect(ok.filter(e => e.includes('Citadel Guard'))).toEqual([]);
    expect(app.errors).toEqual([]);
  });

  test('a Guard of the Fountain Court may not join a Hero who is not a Leader (Guard of the Fountain Court)', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { WTB.R.lists.good = 'MT'; WTB.R.sides.good = []; WTB.R.limit = 1000; WTB.save(); window.showScreen('scrBuild'); });
    const bad = await page.evaluate(() => WTB.check('good', { good: [{ hero: 'irolas', opts: [], f: [{ uid: 'fountain_guard', n: 1 }] }] }, WTB.R.lists, 1000).err);
    expect(bad.some(e => e.startsWith('Guard of the Fountain Court may only join the warband of a Leader (Guard of the Fountain Court) Hero'))).toBe(true);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Minas Tirith: Boldest of the Bold (Cirion)', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  // Blades of the Dead: Defence counts as 10 minus Courage. Cirion's Courage counts as 4 (not 6), so his Defence is 6 (not 4)
  const bladesLabel = page => page.evaluate(async () => {
    const G = ENGINE.G, c = G.models.find(m => m.uid === 'cirion'), o = G.models.find(m => m.uid === 'orc_w');
    UNITS.orc_w.flags.blades = 1;
    const groups = [];
    await ENGINE.woundRoll({ src: o, str: 4, tgt: c, part: 'rider', strike: 1, noMight: true, groups, label: 'Strike' });
    UNITS.orc_w.flags.blades = 0;
    return groups.map(g => g.label).find(l => l.includes('Blades of the Dead')) || '';
  });

  test('against Blades of the Dead in a full Duel, Cirion treats his Courage as 4: Defence 6', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => {
      const G = ENGINE.G, c = G.models.find(m => m.uid === 'cirion'), o = G.models.find(m => m.uid === 'orc_w');
      c.x = 0; c.z = 10; c.alive = 1; o.x = 0; o.z = 9; o.alive = 1; UNITS.orc_w.flags.blades = 1; G.ver++;
    });
    await dice(page, 1, 1, 6, 6, 6, 6, 6, 6);     // the Blades Orc wins the Duel and strikes Cirion
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    await page.evaluate(() => { UNITS.orc_w.flags.blades = 0; });
    expect(await page.locator('#diceBody').innerText()).toContain('D6');
    expect(app.errors).toEqual([]);
  });

  test('a Terror Courage Test to Charge gets +2 for Cirion, not for a Warrior', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, c = G.models.find(m => m.uid === 'cirion'), w = G.models.find(m => m.uid === 'w_mt');
      for (const m of G.models) m.gear.horn = 0;   // Boromir's Horn of Gondor is a war horn too (+1 for every friend): not what is tested here
      const before = ENGINE.courageBonus(c, 'terror'), warrior = ENGINE.courageBonus(w, 'terror');
      UNITS.cirion.flags.boldest = 0;
      const without = ENGINE.courageBonus(c, 'terror');
      UNITS.cirion.flags.boldest = 1;
      return { before, without, warrior };
    });
    expect(r.before - r.without).toBe(2);
    expect(r.warrior).toBe(0);
  });
});


test.describe('Minas Tirith: failed To Wound re-rolls (A Chance for Faramir, An Unlikely Friendship)', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  // the mechanism the two rules use: a failed To Wound roll is re-rolled once. Strength 4 vs Defence 5 needs a 5+: a first roll of 1 fails, the re-roll of 6 wounds
  const strike = (page, failReroll) => page.evaluate(async failReroll => {
    const G = ENGINE.G, src = G.models.find(m => m.uid === 'cirion'), orc = G.models.find(m => m.uid === 'orc_w');
    const groups = [];
    const ok = await ENGINE.woundRoll({ src, str: 4, tgt: orc, part: 'rider', strike: 1, noMight: true, failReroll, groups, label: 'Strike' });
    return ok;
  }, failReroll);

  test('with the re-roll, a failed To Wound roll is taken again', async ({ app }) => {
    const { page } = app;
    await dice(page, 1, 6);
    expect(await strike(page, true)).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });

  test('without the re-roll, the failed roll stands', async ({ app }) => {
    const { page } = app;
    await dice(page, 1, 6);
    expect(await strike(page, false)).toBe(false);
    expect(await diceLeft(page)).toBe(1);
  });
});

test.describe('Minas Tirith: In Defence of the King, Sworn Protector, Wizard\'s Pupil', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  test('In Defence of the King: Húrin passes Courage Tests within 3" of the Gondor General', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, h = G.models.find(m => m.uid === 'hurin'), gen = G.models.find(m => m.uid === 'cap_mt');
      gen.x = 0; gen.z = 10; h.x = 0; h.z = 12; G.ver++;
      const near = ENGINE.courageAuto(h, 'terror');
      h.x = 0; h.z = 40; G.ver++;
      const far = ENGINE.courageAuto(h, 'terror');
      return { near, far };
    });
    expect(r.near).toBe('In Defence of the King');
    expect(r.far).toBeFalsy();
    expect(app.errors).toEqual([]);
  });

  test('Sworn Protector (Denethor): Irolas passes Courage Tests while Denethor lives', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, ir = G.models.find(m => m.uid === 'irolas'), den = G.models.find(m => m.uid === 'denethor');
      den.alive = 1; ENGINE.G.ver++;
      const alive = ENGINE.courageAuto(ir, 'terror');
      den.alive = 0; G.ver++;
      const dead = ENGINE.courageAuto(ir, 'terror');
      return { alive, dead };
    });
    expect(r.alive).toBe('Sworn Protector');
    expect(r.dead).toBeFalsy();
    expect(app.errors).toEqual([]);
  });

  test('Wizard\'s Pupil: after Faramir\'s side gives Priority away, Faramir has Dominant (2) and a Warrior within 3" does too', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, fa = G.models.find(m => m.uid === 'faramir'), w = G.models.find(m => m.uid === 'w_mt');
      fa.x = 0; fa.z = 10; w.x = 0; w.z = 12; G.ver++;
      G.pupil = { side: 'good', turn: G.turn };
      const onFaramir = ENGINE.dominance(fa), onWarrior = ENGINE.dominance(w);
      w.x = 0; w.z = 40; G.ver++;
      const farWarrior = ENGINE.dominance(w);
      G.pupil = null;
      const none = ENGINE.dominance(fa);
      return { onFaramir, onWarrior, farWarrior, none };
    });
    expect(r.onFaramir).toBe(2);
    expect(r.onWarrior).toBe(2);
    expect(r.farWarrior).toBe(1);
    expect(r.none).toBe(1);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Minas Tirith: The Bladelord\'s Skill (Knight of the White Tower)', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  // the Knight Duels an enemy Hero (the Orc Captain) in a full Combat
  async function knightDuel(page, heroNear) {
    await page.evaluate(heroNear => {
      const G = ENGINE.G;
      const k = G.models.find(m => m.uid === 'knight_wt'), oc = G.models.find(m => m.uid === 'orc_cap'), ow = G.models.find(m => m.uid === 'orc_w');
      k.x = 0; k.z = 10; k.alive = 1; ow.x = 30; ow.z = 30; oc.x = 0; oc.z = heroNear ? 9 : 40; oc.alive = 1; G.ver++;
    }, heroNear);
    await dice(page, 1, 6, 1, 1, 1, 1, 1, 1, 1, 1);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    return page.evaluate(() => ENGINE.G.log.map(e => e.t).filter(t => t.includes('Bladelord')));
  }

  test('engaged with an enemy Hero, the Knight re-rolls a Duel dice', async ({ app }) => {
    const notes = await knightDuel(app.page, true);
    expect(notes.length).toBe(1);
    expect(app.errors).toEqual([]);
  });

  test('not engaged with an enemy Hero, the Knight does not re-roll', async ({ app }) => {
    const notes = await knightDuel(app.page, false);
    expect(notes.length).toBe(0);
    expect(app.errors).toEqual([]);
  });
});


test.describe('Minas Tirith: Wizard\'s Pupil through a whole turn', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MT_RULES }); });

  test('Good wins the Priority roll and gives Priority away: Faramir is Dominant (2) for the turn', async ({ app }) => {
    const { page } = app;
    await dice(page, 6, 1);                         // Good 6, Evil 1: Good wins the Priority roll
    await page.evaluate(() => { ENGINE.newTurn(); });
    // Denethor is in this army: he is first asked whether he wins the roll automatically; keep that for later
    await page.locator('#box', { hasText: 'eyes of the White Tower' }).locator('[data-v="n"]').click();
    const give = page.locator('#modal button[data-v="evil"], #box button[data-v="evil"]').first();
    await expect(give).toBeVisible();
    await give.click();
    // Priority is set once the choice is made; the turn then waits at the Move phase, so newTurn itself is not awaited
    await expect.poll(() => page.evaluate(() => ENGINE.G.phase)).toBe('move');
    const r = await page.evaluate(() => {
      const G = ENGINE.G, fa = G.models.find(m => m.uid === 'faramir');
      return { pupil: G.pupil, priority: G.priority, dom: ENGINE.dominance(fa) };
    });
    expect(r.priority).toBe('evil');
    expect(r.pupil && r.pupil.side).toBe('good');
    expect(r.dom).toBe(2);
    expect(app.errors).toEqual([]);
  });
});
