// The Beornings: profiles against Tabletop Admiral, the army rules (Great Resilience, Natural Resistance,
// Ursine Fury) and the hero and warrior rules (Skin-changer, Berserk, Crushing Strength, Burly,
// Leader of the Beornings, Followers of the Bear, the great bow).
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const WH = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 3 }] }] };
const BE = {
  good: { key: 'BE', gen: 'Beorn', warbands: [
    { hero: 'beorn', opts: [], f: [{ uid: 'beorning', n: 2 }, { uid: 'beorning', n: 1, opt: 'gbow' }] },
    { hero: 'grimbeorn', opts: [], f: [] }] },
  evil: WH
};
// model ids: 0 Beorn, 1-2 Beornings, 3 Beorning with great bow, 4 Grimbeorn | 5 Orc Captain, 6-8 Orc Warriors
const BEORN = 0, BNG = 1, BNG2 = 2, BOW = 3, GRIM = 4, ORC_CAP = 5, ORC = 6, ORC2 = 7, ORC3 = 8;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const model = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { uid: m.uid, alive: !!m.alive, w: m.w, M: m.M, W: m.W, F: m.F, x: m.x, z: m.z, r: m.r, missile: m.gear.missile || null, act: m.st.act || 0, moved: m.st.moved || 0 }; }, id);
const toBear = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; m.uid = ENGINE.U(m).form; ENGINE.sizeModel(m); if (!ENGINE.U(m).missile) delete m.gear.missile; ENGINE.G.ver++; }, id);
async function fight(page, pick) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) { if (pick) await pick(page); await roll.click(); }
  await go.click();
  return page;
}
const logText = page => page.evaluate(() => ENGINE.G.log.map(e => e.t || e).join(' | '));

test.describe('profiles and army list', () => {
  // Tabletop Admiral, game data 2026.12.18: [Mv, F, Sv, S, D, A, W, C, I], points, [Might, Will, Fate], base
  const TTA = {
    beorn: [[6, 6, 4, 5, 5, 3, 3, 3, 4], 200, [3, 3, 3], 25],
    beorn_bear: [[8, 8, 4, 8, 8, 3, 3, 3, 6], 200, [3, 3, 3], 60],   // M/W/F are Beorn's own, kept when he changes form
    grimbeorn: [[6, 6, 4, 5, 5, 3, 3, 4, 4], 200, [3, 3, 3], 25],
    grimbeorn_bear: [[8, 7, 4, 8, 8, 3, 3, 3, 6], 200, [3, 3, 3], 60],
    beorning: [[6, 5, 4, 4, 4, 2, 2, 5, 5], 20, null, 25]
  };
  test('every profile, points value and Might/Will/Fate matches Tabletop Admiral', async ({ app }) => {
    const ours = await app.page.evaluate(keys => Object.fromEntries(keys.map(k => [k, [UNITS[k].stats, UNITS[k].pts, UNITS[k].mwf, UNITS[k].base]])), Object.keys(TTA));
    expect(ours).toEqual(TTA);
  });
  test('special rules and wargear follow Tabletop Admiral', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      rules: Object.fromEntries(['beorn', 'beorn_bear', 'grimbeorn', 'grimbeorn_bear', 'beorning'].map(k => [k, UNITS[k].rules])),
      kw: Object.fromEntries(['beorn', 'beorn_bear', 'beorning'].map(k => [k, UNITS[k].kw])),
      heroics: UNITS.beorn.heroics.concat(UNITS.beorn_bear.heroics),
      bow: MISSILES.greatbow, grim: UNITS.grimbeorn.missile, gbow: UNITS.beorning.opts
    }));
    expect(r.rules.beorn).toEqual(['Burly', 'Dominant (2)', 'Fearless', 'Resistant to Magic', 'Woodland Creature', 'Skin-changer']);
    expect(r.rules.beorn_bear).toEqual(['Burly', 'Dominant (5)', 'Fearless', 'Monstrous Charge', 'Resistant to Magic', 'Terror', 'Woodland Creature', 'Skin-changer', 'Berserk', 'Crushing Strength']);
    expect(r.rules.grimbeorn).toContain('Leader of the Beornings');
    expect(r.rules.grimbeorn_bear).not.toContain('Berserk');
    expect(r.rules.grimbeorn_bear).toContain('Crushing Strength');
    expect(r.rules.beorning).toEqual(['Burly', 'Woodland Creature', 'Followers of the Bear']);
    expect(r.kw.beorn_bear).toEqual(['Bear', 'Beorning', 'Infantry', 'Monster']);
    expect(r.bow).toMatchObject({ r: 24, s: 4, bow: 1 });
    expect(r.grim).toBe('greatbow');
    expect(r.gbow).toEqual([expect.objectContaining({ pts: 0, missile: 'greatbow', noHah: 1 })]);
  });
  test('Beorn is a Hero of Legend, Grimbeorn a Hero of Valour; the Bear forms are not picked in the builder', async ({ app }) => {
    const r = await app.page.evaluate(() => ({ heroes: ARMY.BE.heroes, warriors: ARMY.BE.warriors, open: OPEN_LISTS.the_beornings,
      preset: WTB.check('good', { good: WTB.preset('BE') }, { good: 'BE' }, 500) }));
    expect(r.heroes).toEqual({ beorn: 'legend', grimbeorn: 'valour' });
    expect(r.warriors).toEqual(['beorning']);
    expect(r.open).toBe('BE');
    expect(r.preset.err).toEqual([]);
    expect(r.preset.pts).toBe(500);
  });
  test('the great bow counts towards the Bow Limit', async ({ app }) => {
    const c = await app.page.evaluate(() => WTB.check('good', { good: [{ hero: 'beorn', opts: [], f: [{ uid: 'beorning', opt: 'gbow', n: 2 }, { uid: 'beorning', opt: null, n: 1 }] }] }, { good: 'BE' }, 500));
    expect(c.bows).toBe(2);
    expect(c.err.join(' ')).toContain('Too many bows');
  });
});

test.describe('Skin-changer', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: BE });
    await place(app.page, [[BEORN, 0, 10], [ORC, 0, -10]]);
  });

  test('at the start of his Activation Beorn becomes a Bear in base contact and keeps Wounds, Might, Will and Fate', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.w = 2; m.M = 1; m.F = 2; }, BEORN);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(true);
    await page.evaluate(id => ENGINE.changeForm(ENGINE.G.models[id]), BEORN);
    const b = await model(page, BEORN);
    expect(b.uid).toBe('beorn_bear');
    expect([b.w, b.M, b.W, b.F]).toEqual([2, 1, 3, 2]);
    expect(b.r).toBeCloseTo(1.2, 5);                                   // 60mm base
    expect(Math.hypot(b.x - 0, b.z - 10)).toBeCloseTo(0.5 + 1.2 + .01, 2); // placed touching where the Man stood
    expect(b.z).toBeLessThan(10);                                       // on the side of the enemy
    expect(b.act).toBe(1);                                              // his Activation goes on
    expect(await page.evaluate(id => ENGINE.moveBudget(ENGINE.G.models[id]), BEORN)).toBe(8);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(false); // once per Activation
    expect(await logText(page)).toContain('Skin-changer: Beorn becomes Beorn the Bear');
    expect(app.errors).toEqual([]);
  });

  test('he cannot change form after moving, or when there is no room for the new model', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 8, true), BEORN);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(false);
    // next turn: Beorn in a corner, boxed in by his own Beornings
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.st = {}; ENGINE.G.cur = null; }, BEORN);
    await place(page, [[BEORN, 23.4, 23.4], [BNG, 21.9, 23.4], [BNG2, 23.4, 21.9], [BOW, 22.3, 22.3]]);
    expect(await page.evaluate(id => ENGINE.formSpot(ENGINE.G.models[id], 'beorn_bear'), BEORN)).toBe(null);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(false);
  });

  test('Grimbeorn changes back from Bear to Man and has his great bow again', async ({ app }) => {
    const { page } = app;
    await place(page, [[GRIM, 10, 10]]);
    await toBear(page, GRIM);
    expect((await model(page, GRIM)).missile).toBe(null);
    await page.evaluate(id => ENGINE.changeForm(ENGINE.G.models[id]), GRIM);
    const g = await model(page, GRIM);
    expect(g.uid).toBe('grimbeorn');
    expect(g.missile).toBe('greatbow');
    expect(g.r).toBeCloseTo(.5, 5);
  });

  test('the model card offers the change', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => ENGINE.select(id), BEORN);
    await expect(page.locator('#card button[data-act="form"]')).toHaveText('Change into a Bear');
    await page.evaluate(() => document.querySelector('#card button[data-act="form"]').click());
    await expect.poll(async () => (await model(page, BEORN)).uid).toBe('beorn_bear');
    await expect(page.locator('#card button[data-act="form"]')).toHaveCount(0);
  });
});

test.describe('Berserk', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: BE });
    await place(app.page, [[BEORN, 0, 10], [ORC, 0, 4]]);
    await toBear(app.page, BEORN);
  });

  test('Beorn the Bear with an enemy in reach must charge: no normal move, no change of form', async ({ app }) => {
    const { page } = app;
    expect(await page.evaluate(id => { const t = ENGINE.berserkTarget(ENGINE.G.models[id]); return t && t.id; }, BEORN)).toBe(ORC);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(false);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 6, 10), BEORN);   // a player trying to walk away
    expect((await model(page, BEORN)).moved).toBe(0);
    await page.evaluate(({ b, o }) => ENGINE.doCharge(ENGINE.G.models[b], ENGINE.G.models[o]), { b: BEORN, o: ORC });
    expect(await page.evaluate(({ b, o }) => ENGINE.touching(ENGINE.G.models[b], ENGINE.G.models[o]), { b: BEORN, o: ORC })).toBe(true);
  });

  test('with no enemy in reach he may move and change form freely; Grimbeorn is never Berserk', async ({ app }) => {
    const { page } = app;
    await place(page, [[ORC, 0, -20]]);
    expect(await page.evaluate(id => ENGINE.berserkTarget(ENGINE.G.models[id]), BEORN)).toBe(null);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), BEORN)).toBe(true);
    await place(page, [[GRIM, 10, 10], [ORC, 10, 4]]);
    await toBear(page, GRIM);
    expect(await page.evaluate(id => ENGINE.berserkTarget(ENGINE.G.models[id]), GRIM)).toBe(null);
    expect(await page.evaluate(id => ENGINE.canChangeForm(ENGINE.G.models[id]), GRIM)).toBe(true);
  });

  test('a Bear changed from a Man this Activation is not bound by Berserk', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.uid = 'beorn'; ENGINE.sizeModel(m); }, BEORN);
    await place(page, [[ORC, 0, 2]]);
    await page.evaluate(id => ENGINE.changeForm(ENGINE.G.models[id]), BEORN);
    expect((await model(page, BEORN)).uid).toBe('beorn_bear');
    expect(await page.evaluate(id => ENGINE.berserkTarget(ENGINE.G.models[id]), BEORN)).toBe(null);
  });

  test('Heroic Actions: Berserk and Leader of the Beornings', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(ids => {
      const G = ENGINE.G, m = i => G.models[i], hf = (h, o) => ENGINE.heroicFor(m(h), m(o));
      return {
        bearToBeorning: hf(ids.BEORN, ids.BNG),         // Beorn the Bear's Heroic Actions reach Beornings
        bearToOrc: hf(ids.BEORN, ids.ORC),              // but no other model
        grimToBear: hf(ids.GRIM, ids.BEORN),            // Grimbeorn's reach Bear and Beorning models
        beorningToBear: hf(ids.BNG, ids.BEORN),         // (a Beorning is no Hero, only for the check:) Beorn the Bear gains only from Bears
        grimToOrc: hf(ids.GRIM, ids.ORC)
      };
    }, { BEORN, BNG, GRIM, ORC });
    expect(r).toEqual({ bearToBeorning: true, bearToOrc: false, grimToBear: false, beorningToBear: false, grimToOrc: false });
    // Grimbeorn as a Bear may pass his Heroic Actions on to Beorn the Bear
    await toBear(page, GRIM);
    expect(await page.evaluate(({ g, b }) => ENGINE.heroicFor(ENGINE.G.models[g], ENGINE.G.models[b]), { g: GRIM, b: BEORN })).toBe(true);
  });
});

test.describe('Crushing Strength', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: BE });
    await place(app.page, [[BEORN, 0, 10], [ORC_CAP, 0, 8.69]]);
    await toBear(app.page, BEORN);
  });

  test('Strength 10 hits go on until a To Wound roll fails', async ({ app }) => {
    const { page } = app;
    await page.evaluate(ids => { const [b, o] = ids.map(i => ENGINE.G.models[i]); o.F = 0; o.M = 0; o.w = 3; b.M = 0; }, [BEORN, ORC_CAP]);
    await dice(page, 3, 4, 2);      // S10 against the Orc Captain's D6 wounds on a 3+: two Wounds, then a 2 ends it
    await page.evaluate(({ b, o }) => ENGINE.doCrush(ENGINE.G.models[b], ENGINE.G.models[o], []), { b: BEORN, o: ORC_CAP });
    expect(await diceLeft(page)).toBe(0);
    const o = await model(page, ORC_CAP);
    expect(o.w).toBe(1);
    expect(o.alive).toBe(true);
  });

  test('a Wound prevented by Fate still counts as a successful roll', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.F = 1; m.M = 0; m.w = 2; }, ORC_CAP);
    await dice(page, 5, 6, 3, 3, 1);   // wound, Fate saves on a 6; wound; wound (slain): the last dice is not used
    await page.evaluate(({ b, o }) => ENGINE.doCrush(ENGINE.G.models[b], ENGINE.G.models[o], []), { b: BEORN, o: ORC_CAP });
    expect(await diceLeft(page)).toBe(1);
    expect((await model(page, ORC_CAP)).alive).toBe(false);
  });

  test('a Bear that wins the Duel is offered Crushing Strength next to Rend, Barge and Hurl', async ({ app }) => {
    const { page } = app;
    await page.evaluate(id => { ENGINE.G.models[id].M = 0; }, ORC_CAP);
    await dice(page, 6, 6, 6, 1, 1);  // the Bear's 3 Duel dice, the Orc Captain's 2
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await expect(page.locator('#box button[data-v="crush"]')).toBeVisible();
    await expect(page.locator('#box button[data-v="rend"]')).toBeVisible();
    await page.evaluate(id => { ENGINE.G.models[id].F = 0; }, ORC_CAP);
    await dice(page, 4, 5);           // two S10 hits on D6 (3+... 4+) slay the 2-Wound Captain
    await page.locator('#box button[data-v="crush"]').click();
    await page.evaluate(() => window.__fight);
    expect((await model(page, ORC_CAP)).alive).toBe(false);
    expect(await logText(page)).toContain('Crushing Strength');
    expect(app.errors).toEqual([]);
  });
});

test.describe('army rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: BE }); });

  test('Great Resilience: a Wound on a Bear is ignored on a 6, not on a Man', async ({ app }) => {
    const { page } = app;
    await place(page, [[BEORN, 0, 10]]);
    await page.evaluate(id => { ENGINE.G.models[id].F = 0; ENGINE.G.models[id].M = 0; }, BEORN);
    await toBear(page, BEORN);
    await dice(page, 6, 5);           // S10 wounds D8 on a 4+: rolled 6; Great Resilience 5: not ignored
    await page.evaluate(id => ENGINE.woundRoll({ str: 10, tgt: ENGINE.G.models[id], groups: [], label: 't', noMight: 1 }), BEORN);
    expect((await model(page, BEORN)).w).toBe(2);
    await dice(page, 6, 6);           // this time the 6 saves it
    await page.evaluate(id => ENGINE.woundRoll({ str: 10, tgt: ENGINE.G.models[id], groups: [], label: 't', noMight: 1 }), BEORN);
    expect((await model(page, BEORN)).w).toBe(2);
    expect(await diceLeft(page)).toBe(0);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.uid = 'beorn'; ENGINE.sizeModel(m); }, BEORN);
    await dice(page, 6);              // as a Man: no Great Resilience roll
    await page.evaluate(id => ENGINE.woundRoll({ str: 10, tgt: ENGINE.G.models[id], groups: [], label: 't', noMight: 1 }), BEORN);
    expect((await model(page, BEORN)).w).toBe(1);
    expect(await diceLeft(page)).toBe(0);
  });

  test('Natural Resistance: every model of the army is Resistant to Magic', async ({ app }) => {
    const r = await app.page.evaluate(() => ENGINE.G.models.map(m => !!ENGINE.flag(m, 'resistMagic')));
    expect(r).toEqual([true, true, true, true, true, false, false, false, false]);
  });

  test('Ursine Fury: a 6 for a Bear gives enemies -1 on Courage Tests to charge Terror', async ({ app }) => {
    const { page } = app;
    await place(page, [[BEORN, 0, 10], [GRIM, 5, 10]]);
    await toBear(page, BEORN); await toBear(page, GRIM);
    await dice(page, 3, 5);           // no 6
    await page.evaluate(() => ENGINE.ursineFury());
    expect(await page.evaluate(() => ENGINE.G.sides.good.ursine || 0)).toBe(0);
    await dice(page, 2, 6);
    await page.evaluate(() => ENGINE.ursineFury());
    expect(await page.evaluate(() => ENGINE.G.sides.good.ursine)).toBe(1);
    const b = await page.evaluate(id => ({ terror: ENGINE.courageBonus(ENGINE.G.models[id], 'terror'), other: ENGINE.courageBonus(ENGINE.G.models[id], 'broken') }), ORC);
    expect(b).toEqual({ terror: -1, other: 0 });
    // no Bear on the battlefield: no dice at all
    await page.evaluate(ids => ids.forEach(i => { const m = ENGINE.G.models[i]; m.uid = ENGINE.U(m).form; ENGINE.sizeModel(m); }), [BEORN, GRIM]);
    await dice(page, 6);
    await page.evaluate(() => { ENGINE.G.turn = 2; return ENGINE.ursineFury(); });
    expect(await diceLeft(page)).toBe(1);
    expect(await page.evaluate(() => ENGINE.G.sides.good.ursine)).toBe(1);
  });

  test('Followers of the Bear: Beornings treat a friendly Bear within 3" as a banner', async ({ app }) => {
    const { page } = app;
    await place(page, [[BNG, 0, 0], [ORC, 0, -1.01], [BEORN, 2.5, 1.5]]);
    const banner = () => page.evaluate(() => { ENGINE.pairCombats(); return !!ENGINE.bannerFor(ENGINE.G.fights[0], 'good'); });
    expect(await banner()).toBe(false);          // Beorn as a Man is no banner
    await toBear(page, BEORN);
    expect(await banner()).toBe(true);
    await place(page, [[BEORN, 8, 3]]);
    expect(await banner()).toBe(false);          // too far away
  });

  test('Burly: a Beorning fights two-handed without the -1 on the Duel roll', async ({ app }) => {
    const { page } = app;
    await place(page, [[BNG, 0, 0], [ORC, 0, -1.01]]);
    await page.evaluate(id => { ENGINE.G.models[id].M = 0; }, ORC);
    // Beorning F5 (2 Attacks) against the Orc Warrior F3: 5 and 1 against 5 is a tie that goes to the higher Fight.
    // With the usual -1 for a two-handed weapon the Beorning's 5 would be a 4 and the Orc would win.
    await dice(page, 5, 1, 5, 6, 6);
    await fight(page, async p => { await expect(p.locator('#box input[name="two' + 1 + '"]')).toBeChecked(); });
    await page.evaluate(() => window.__fight);
    const t = await logText(page);
    expect(t).toContain('Good wins the Duel');      // 5 against 5: tie, higher Fight (5): no -1 took the Beorning to 4
  });

  test('two-handed: +1 To Wound, so a Beorning (S4) wounds an Uruk-hai Scout (D4) on a natural 3', async ({ app }) => {
    const { page } = app;
    const LS = { key: 'LS', gen: 'Lurtz', warbands: [{ hero: 'lurtz', opts: [], f: [{ uid: 'uruk_scout', n: 2 }] }] };
    await startSmall(page, { sides: { good: { key: 'BE', gen: 'Beorn', warbands: [{ hero: 'beorn', opts: [], f: [{ uid: 'beorning', n: 1 }] }] }, evil: LS } });
    // ids: 0 Beorn, 1 Beorning | 2 Lurtz, 3-4 Uruk-hai Scouts
    await place(page, [[0, 0, 10], [2, 8, -10], [1, 0, 0], [3, 0, -1.01]]);
    await page.evaluate(() => { ENGINE.G.models[3].F = 0; ENGINE.G.models[3].M = 0; });
    // Duel: Beorning 6 and 1, Scout 1. Strikes: a 3 (4 with the +1: wound), then a 2 (3: no wound)
    await dice(page, 6, 1, 1, 3, 2);
    await fight(page);
    await page.evaluate(() => window.__fight);
    expect((await model(page, 3)).alive).toBe(false);
    // the die shows the 3 that was rolled, with the bonus beside it
    await expect(page.locator('#diceBody .da .dw').first()).toHaveAttribute('aria-label', '3');
    await expect(page.locator('#diceBody .da .plus').first()).toHaveText('(+1)');
  });
  test('the great bow Beorning fights with his axe only (no hand-and-a-half axe)', async ({ app }) => {
    const r = await app.page.evaluate(ids => [ENGINE.mType(ENGINE.G.models[ids[0]]), ENGINE.mType(ENGINE.G.models[ids[1]]), ENGINE.G.models[ids[1]].gear.missile], [BNG, BOW]);
    expect(r).toEqual(['hah', 'hand', 'greatbow']);
  });
});

test.describe('NPC', () => {
  test('the NPC turns Beorn and Grimbeorn into Bears and plays a game without errors', async ({ app }) => {
    test.setTimeout(300000);
    const { page, errors } = app;
    await seedNpc(page, seedOf(test.info().title));
    const r = await page.evaluate(() => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('timeout, phase ' + (ENGINE.G && ENGINE.G.phase) + ', turn ' + (ENGINE.G && ENGINE.G.turn))), 240000);
      const evil = { key: 'WH', warbands: WTB.preset('WH'), gen: WTB.check('evil', { evil: WTB.preset('WH') }, { evil: 'WH' }, 9999).gen };
      window.startGame({ limit: 500, scenario: 'to_the_death', sides: { good: { key: 'BE', gen: 'Beorn', warbands: WTB.preset('BE') }, evil }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 },
        { fast: true, training: true, onOver: () => { clearTimeout(t); res(ENGINE.G.models.filter(m => m.side === 'good' && m.captain).map(m => m.uid)); } });
    }));
    expect(r.every(u => u.endsWith('_bear'))).toBe(true);
    expect(errors).toEqual([]);
  });
});
