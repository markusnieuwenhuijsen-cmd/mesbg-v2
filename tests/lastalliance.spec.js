// The Last Alliance: army composition, Whirl of Steel, "There were some who resisted", Strength of Númenor,
// Lord of the West, Aiglos, Narsil, the Shards of Narsil, Foresight of the Eldar and Elrond's powers.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const LA = {
  good: { key: 'LA', gen: 'Elendil, High King of Gondor and Arnor', warbands: [
    { hero: 'elendil', opts: [], f: [{ uid: 'num_w', n: 2, opt: 'shsp' }] },
    { hero: 'gilgalad', opts: [], f: [{ uid: 'riv_w', n: 1, opt: 'shsp' }, { uid: 'riv_w', n: 1, opt: 'kg' }] },
    { hero: 'isildur', opts: ['ring'], f: [] },
    { hero: 'elrond', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
// model ids: 0 Elendil, 1-2 Warriors of Númenor, 3 Gil-galad, 4 Rivendell Warrior, 5 King's Guard, 6 Isildur (with the Ring), 7 Elrond | 8 Orc Captain, 9-12 Orc Warriors
const ELENDIL = 0, NUM = 1, GIL = 3, RIV = 4, KG = 5, ISILDUR = 6, ELROND = 7, ORC_CAP = 8, ORC = 9, ORC2 = 10;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function fight(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e).join(' | '));
}
const alive = (page, id) => page.evaluate(id => !!ENGINE.G.models[id].alive, id);

test.describe('army list', () => {
  test('the sample army follows the rules', async ({ app }) => {
    const c = await app.page.evaluate(() => WTB.check('good', { good: [
      { hero: 'elendil', opts: [], f: [{ uid: 'num_w', opt: 'shsp', n: 6 }, { uid: 'num_w', opt: 'bow', n: 2 }] },
      { hero: 'elrond', opts: [], f: [{ uid: 'riv_w', opt: 'shsp', n: 4 }, { uid: 'riv_w', opt: 'bow', n: 2 }] }] }, { good: 'LA' }, 500));
    expect(c.err).toEqual([]);
    expect(c.pts).toBe(497);
    expect(c.gen).toBe('Elendil, High King of Gondor and Arnor');
  });

  test('a unique Númenor and a unique Rivendell Hero are compulsory', async ({ app }) => {
    const c = await app.page.evaluate(() => WTB.check('good', { good: [{ hero: 'cap_num', opts: [], f: [] }, { hero: 'riv_cap', opts: [], f: [] }] }, { good: 'LA' }, 500));
    expect(c.err).toContain('The Last Alliance must include Elendil or Isildur.');
    expect(c.err.some(e => e.startsWith('The Last Alliance must include a unique Rivendell Hero'))).toBe(true);
  });

  test('Warriors of Númenor may only join a Númenor Hero', async ({ app }) => {
    const c = await app.page.evaluate(() => WTB.check('good', { good: [{ hero: 'isildur', opts: [], f: [] }, { hero: 'elrond', opts: [], f: [{ uid: 'num_w', opt: 'sh', n: 2 }] }] }, { good: 'LA' }, 500));
    expect(c.err).toContain('Warrior of Númenor may only join the warband of a Númenor Hero.');
  });
});

test.describe('rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LA }); });

  test('"There were some who resisted": 1s on a Courage Test are re-rolled', async ({ app }) => {
    const { page } = app;
    await dice(page, 1, 1, 4, 3);                          // double 1 re-rolled into 4 + 3 = 7: a Warrior of Númenor (7+) passes
    const r = await page.evaluate(async id => { const g = []; const ok = await ENGINE.courage(ENGINE.G.models[id], 'test', g); return { ok, label: g[0].label }; }, NUM);
    expect(r.ok).toBe(true);
    expect(r.label).toContain('1s re-rolled');
    expect(await diceLeft(page)).toBe(0);
  });

  test('Whirl of Steel: a 6 wounds the model charging a Rivendell Warrior', async ({ app }) => {
    const { page } = app;
    await place(page, [[RIV, 0, 10], [ORC, 0, 7]]);
    await page.evaluate(() => { ENGINE.G.active = 'evil'; ENGINE.G.priority = 'evil'; });
    await dice(page, 6);
    await page.evaluate(async ({ o, r }) => { await ENGINE.doCharge(ENGINE.G.models[o], ENGINE.G.models[r], true); }, { o: ORC, r: RIV });
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(false);
  });

  test('Whirl of Steel: anything but a 6 does nothing', async ({ app }) => {
    const { page } = app;
    await place(page, [[RIV, 0, 10], [ORC, 0, 7]]);
    await page.evaluate(() => { ENGINE.G.active = 'evil'; ENGINE.G.priority = 'evil'; });
    await dice(page, 5);
    await page.evaluate(async ({ o, r }) => { await ENGINE.doCharge(ENGINE.G.models[o], ENGINE.G.models[r], true); }, { o: ORC, r: RIV });
    expect(await alive(page, ORC)).toBe(true);
    expect(await page.evaluate(({ o, r }) => ENGINE.touching(ENGINE.G.models[o], ENGINE.G.models[r]), { o: ORC, r: RIV })).toBe(true);
  });

  test('Strength of Númenor: a Warrior of Númenor supported by a Rivendell Warrior re-rolls a 1 To Wound', async ({ app }) => {
    const { page } = app;
    await place(page, [[NUM, 0, 10], [RIV, 0, 11], [ORC, 0, 9]]);
    await dice(page, 5, 2, 3, 1, 4);                      // Duel 5 and 2 (support) against 3; To Wound 1 re-rolled into 4: S4 against D4 wounds
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(false);
  });

  test('without a Rivendell model the 1 To Wound stands', async ({ app }) => {
    const { page } = app;
    await place(page, [[NUM, 0, 10], [ORC, 0, 9]]);
    await dice(page, 5, 3, 1);
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(true);
  });

  test('Lord of the West re-rolls a losing Duel dice, and Aiglos adds 1 To Wound', async ({ app }) => {
    const { page } = app;
    await place(page, [[GIL, 0, 10], [ORC, 0, 9]]);
    await dice(page, 1, 1, 2, 3, 6, 3);                   // Gil-galad 1 1 2 against 3; a 1 re-rolled into 6; To Wound 3 + 1 (Aiglos) = 4 wounds the D4 Orc
    const log = await fight(page);
    expect(log).toContain('Lord of the West');
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(false);
  });

  test('Narsil: Elendil declares Heroic Combat without spending Might', async ({ app }) => {
    const cost = await app.page.evaluate(id => [ENGINE.heroicCost(ENGINE.G.models[id], 'Heroic Combat'), ENGINE.heroicCost(ENGINE.G.models[id], 'Heroic Strike')], ELENDIL);
    expect(cost).toEqual([0, 1]);
  });

  test('the Shards of Narsil: Isildur takes them up where Elendil fell', async ({ app }) => {
    const { page } = app;
    await place(page, [[ELENDIL, 0, 10], [ISILDUR, 0, 14]]);
    await page.evaluate(id => ENGINE.kill(ENGINE.G.models[id]), ELENDIL);
    expect(await page.evaluate(() => ENGINE.G.props.filter(p => p.kind === 'shards' && !p.gone).length)).toBe(1);
    await page.evaluate(async id => { await ENGINE.doMove(ENGINE.G.models[id], 0, 10.6); }, ISILDUR);
    const r = await page.evaluate(({ i, o }) => ({ held: ENGINE.G.models[i].shardsHeld, mod: ENGINE.allianceMod(ENGINE.G.models[i], ENGINE.G.models[o]), left: ENGINE.G.props.filter(p => p.kind === 'shards' && !p.gone).length }), { i: ISILDUR, o: ORC });
    expect(r).toEqual({ held: 1, mod: 1, left: 0 });
  });

  test('Foresight of the Eldar: points are spent to win the Priority roll', async ({ app }) => {
    const r = await app.page.evaluate(async () => {
      const G = ENGINE.G; G.ctrl.good = 'ai'; G.turn = 2; G.chooser = 'good'; G.sides.good.foresight = 3;
      const lose = await ENGINE.foresight(1, 5);           // needs 5 points: not enough
      const win = await ENGINE.foresight(3, 4);            // needs 2 points
      G.ctrl.good = 'human';
      return { lose, win, left: G.sides.good.foresight };
    });
    expect(r).toEqual({ lose: {}, win: { good: 2 }, left: 1 });
  });

  test('Renew heals a wounded friend', async ({ app }) => {
    const { page } = app;
    await place(page, [[ELROND, 0, 10], [GIL, 2, 10]]);
    await dice(page, 4);
    const w = await page.evaluate(async ({ e, g }) => { const G = ENGINE.G; G.models[g].w = 1; await ENGINE.castResolve(G.models[e], 'renew', 3, 1, G.models[g]); return G.models[g].w; }, { e: ELROND, g: GIL });
    expect(w).toBe(2);
  });

  test('Wrath of Bruinen knocks down every enemy within 3"', async ({ app }) => {
    const { page } = app;
    await place(page, [[ELROND, 0, 10], [ORC, 0, 8], [ORC2, 2, 10]]);
    await dice(page, 5, 1, 1);                            // cast on a 5; two S2 hits against D4 that need a 5 and fail
    await page.evaluate(({ e }) => { const G = ENGINE.G; window.__bruin = ENGINE.castResolve(G.models[e], 'bruinen', 4, 1, G.models[e]); }, { e: ELROND });
    await page.locator('#box button[data-v="0"]').click();   // the defender picks the first model in range (both are Warriors: no Resist)
    const r = await page.evaluate(async ({ e, a, b }) => { const G = ENGINE.G; await window.__bruin; return [G.models[a].prone, G.models[b].prone, G.models[a].alive, G.models[b].alive]; }, { e: ELROND, a: ORC, b: ORC2 });
    expect(r).toEqual([1, 1, 1, 1]);
    expect(await diceLeft(page)).toBe(0);
  });

  test('King’s Guard fight at Fight 6, only in Gil-galad’s warband', async ({ app }) => {
    const { page } = app;
    expect(await page.evaluate(({ a, b }) => [ENGINE.S(ENGINE.G.models[a]).f, ENGINE.S(ENGINE.G.models[b]).f], { a: RIV, b: KG })).toEqual([5, 6]);
    const c = await page.evaluate(() => WTB.check('good', { good: [{ hero: 'isildur', opts: [], f: [] }, { hero: 'elrond', opts: [], f: [{ uid: 'riv_w', opt: 'kg', n: 1 }] }] }, { good: 'LA' }, 500));
    expect(c.err.some(e => e.includes('Gil-galad'))).toBe(true);
  });
});

test.describe('The One Ring', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LA }); });

  test('Isildur puts on the Ring: Invisible to the enemy, no Control Zone, see-through', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ELROND, 3, 10], [ORC, 0, 4], [ORC_CAP, 3, 4]]);
    const r = await page.evaluate(async ({ i, o }) => {
      const G = ENGINE.G, m = G.models[i], e = G.models[o];
      await ENGINE.ringPut(m); m.w = 2;
      return { on: m.ringOn, seen: ENGINE.canSee(e, m), friendSees: ENGINE.canSee(G.models[0], m), cz: ENGINE.hasCZ(m), magic: ENGINE.canTarget(G.models[7], "renew", m) === "" };
    }, { i: ISILDUR, o: ORC });
    expect(r).toEqual({ on: 1, seen: false, friendSees: true, cz: false, magic: true });
    // the figure turns see-through
    expect(await page.evaluate(i => ENGINE.figureOpacity(i), ISILDUR)).toBeLessThan(.5);
    expect(await page.evaluate(i => ENGINE.figureOpacity(i), ELENDIL)).toBe(1);
  });

  test('a model charging him must pass an Intelligence Test at -1 per full inch', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC, 0, 6.5]]);    // 2.5" apart: -2
    await page.evaluate(id => { ENGINE.G.models[id].ringOn = 1; ENGINE.G.active = 'evil'; ENGINE.G.priority = 'evil'; }, ISILDUR);
    await dice(page, 4, 4);                                // 8 - 2 = 6, the Orc needs 8 (Intelligence 8+)
    await page.evaluate(async ({ o, i }) => { await ENGINE.doCharge(ENGINE.G.models[o], ENGINE.G.models[i], true); }, { o: ORC, i: ISILDUR });
    expect(await diceLeft(page)).toBe(0);
    expect(await page.evaluate(({ o, i }) => ENGINE.touching(ENGINE.G.models[o], ENGINE.G.models[i]), { o: ORC, i: ISILDUR })).toBe(false);
  });

  test('Sauron’s Will: on a 1-2 an NPC opponent drags him into the nearest enemy', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC, 0, 6]]);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.ringOn = 1; m.M = 0; ENGINE.G.ctrl.evil = 'ai'; }, ISILDUR);
    await dice(page, 2);
    const r = await page.evaluate(async ({ i, o }) => { const G = ENGINE.G, m = G.models[i]; const ok = await ENGINE.beginActivation(m); return { ok, touching: ENGINE.touching(m, G.models[o]) }; }, { i: ISILDUR, o: ORC });
    expect(r).toEqual({ ok: false, touching: true });
  });

  test('Sauron’s Will: a human opponent moves him by hand, or makes him charge', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC, 3, 6]]);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.ringOn = 1; m.M = 0; }, ISILDUR);
    await dice(page, 2);
    // Evil chooses to move him and clicks a spot: too far is refused, within his Move he goes there
    await page.evaluate(id => { window.P = ENGINE.beginActivation(ENGINE.G.models[id]).then(v => { window.DONE = v; }); }, ISILDUR);
    await expect(page.locator('#box')).toContainText('Sauron’s Will');
    await expect(page.locator('#box [data-v="n"]')).toBeVisible();
    await page.locator('#box [data-v="m"]').click();
    await page.waitForFunction(() => ENGINE.G.compel);
    await page.evaluate(() => WTGAME.testClick(null, { x: -20, z: 10 }));
    expect(await page.evaluate(id => ENGINE.G.models[id].x, ISILDUR)).toBe(0);
    await page.evaluate(() => WTGAME.testClick(null, { x: -4, z: 10 }));
    await page.evaluate(() => window.P);
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, act: m.st.act, done: window.DONE, compel: ENGINE.G.compel }; }, ISILDUR);
    expect(r).toEqual({ x: -4, act: 2, done: false, compel: null });   // his Activation is used up
  });

  test('Sauron’s Will: made to charge, he passes the Terror Test', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC, 0, 6]]);
    await page.evaluate(({ i, o }) => { const G = ENGINE.G, m = G.models[i]; m.ringOn = 1; m.M = 0; G.models[o].fx.lay = 1; }, { i: ISILDUR, o: ORC });
    await dice(page, 1);
    await page.evaluate(id => { window.P = ENGINE.beginActivation(ENGINE.G.models[id]); }, ISILDUR);
    await page.locator('#box [data-v^="c"]').first().click();
    await page.evaluate(() => window.P);
    expect(await diceLeft(page)).toBe(0);
    expect(await page.evaluate(({ i, o }) => ENGINE.touching(ENGINE.G.models[i], ENGINE.G.models[o]), { i: ISILDUR, o: ORC })).toBe(true);
  });

  test('Invisible: he walks through models and Control Zones, but may not end on or against anyone', async ({ app }) => {
    const { page } = app;
    // a wall of Orcs, 1" apart, across his way
    await place(page, [[ISILDUR, 0, 10], [ORC, 0, 8]]);
    const go = (z, ring) => page.evaluate(({ id, z, ring }) => { const m = ENGINE.G.models[id]; m.ringOn = ring; ENGINE.G.ver++; const p = ENGINE.findPath(m, 0, z, 'move'); return p.err || +p.cost.toFixed(2); }, { id: ISILDUR, z, ring });
    expect(await go(5, 1)).toBe(5);                         // straight through the Orc
    expect(await go(5, 0)).not.toBe(5);                     // seen, he has to go round
    expect(await go(8.2, 1)).toBe('another model');
    expect(await go(9.02, 1)).toContain('charge instead');
    // and an Orc may walk through him
    expect(await page.evaluate(({ i, o }) => { const G = ENGINE.G; G.models[i].ringOn = 1; G.ver++; return +ENGINE.findPath(G.models[o], 0, 12, 'move').cost.toFixed(2); }, { i: ISILDUR, o: ORC })).toBe(4);
  });

  test('taking it off needs a Courage Test', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10]]);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.ringOn = 1; m.st.ringWill = 1; m.M = 0; m.W = 0; }, ISILDUR);
    await dice(page, 1, 2, 2);                             // the 1 is re-rolled ("There were some who resisted"): 2 + 2 = 4, needs 4
    expect(await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.ringOff(m); return m.ringOn; }, ISILDUR)).toBe(0);
  });

  test('in a fight: no Supports for him or against him, and the enemy Fight Value is halved only while he fights alone', async ({ app }) => {
    const { page } = app;
    // Isildur fights an Orc; a Warrior of Númenor with a spear stands right behind him
    await place(page, [[ISILDUR, 0, 10], [ORC, 0, 9], [NUM, 0, 11]]);
    const alone = await page.evaluate(({ i, o }) => {
      const G = ENGINE.G; G.models[i].ringOn = 1; G.phase = 'fight'; ENGINE.pairCombats();
      const f = G.fights.find(f => f.good.includes(i));
      return { good: f.good, evil: f.evil, sup: f.sup.good, orcF: ENGINE.topF({ f }, 'evil'), full: ENGINE.S(G.models[o]).f };
    }, { i: ISILDUR, o: ORC });
    expect(alone.good).toEqual([ISILDUR]);
    expect(alone.sup).toEqual([]);                          // the spear cannot Support an Invisible model
    expect(alone.orcF).toBe(Math.ceil(alone.full / 2));
    // a Rivendell Warrior joins the fight: friends may fight beside him, but then the Orc's Fight Value is no longer halved
    await place(page, [[RIV, 1, 9.2]]);
    const together = await page.evaluate(({ i, o }) => {
      const G = ENGINE.G; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(i));
      return { good: f.good.slice().sort(), orcF: ENGINE.topF({ f }, 'evil'), full: ENGINE.S(G.models[o]).f };
    }, { i: ISILDUR, o: ORC });
    expect(together.good).toEqual([RIV, ISILDUR].sort());
    expect(together.orcF).toBe(together.full);
  });

  test('My Precious!: the last model of his army, Invisible, is lost', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(async id => {
      const G = ENGINE.G; G.models.filter(m => m.side === 'good' && m.id !== id).forEach(m => { m.alive = 0; });
      G.models[id].ringOn = 1; G.maxTurns = 1; await ENGINE.endPhase(); return G.models[id].alive;
    }, ISILDUR);
    expect(r).toBe(0);
  });
});

test.describe('Heroic Challenge', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LA }); });

  test('only Heroes of the same or a higher tier within 6" can be challenged', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC_CAP, 0, 5], [GIL, 10, 10]]);
    const r = await page.evaluate(({ i, c, g }) => { const G = ENGINE.G; return [ENGINE.challengeTargets(G.models[c]).map(m => m.id), ENGINE.challengeTargets(G.models[i]).map(m => m.id)]; }, { i: ISILDUR, c: ORC_CAP, g: GIL });
    expect(r).toEqual([[ISILDUR], []]);                    // the Orc Captain (Fortitude) may challenge Isildur (Valour), not the other way round
  });

  test('an accepted Challenge gives both +1 Attack and +1 To Wound, and they must charge each other', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC_CAP, 0, 5]]);
    await page.evaluate(({ i, c }) => { const G = ENGINE.G; G.ctrl.good = 'ai'; G.chal = []; }, { i: ISILDUR, c: ORC_CAP });
    await page.evaluate(async c => { await ENGINE.issueChallenge(ENGINE.G.models[c]); }, ORC_CAP);
    const r = await page.evaluate(({ i, c }) => { const G = ENGINE.G; G.ctrl.good = 'human'; return { chal: G.chal, foe: ENGINE.chalFoe(G.models[i], G.models[c]), must: (ENGINE.mustCharge(G.models[i]) || {}).id }; }, { i: ISILDUR, c: ORC_CAP });
    expect(r.chal).toEqual([{ by: ORC_CAP, tgt: ISILDUR, acc: 1 }]);
    expect(r.foe).toBe(true);
    expect(r.must).toBe(ORC_CAP);
    // a move elsewhere is refused while he can reach his foe
    await page.evaluate(async i => { await ENGINE.doMove(ENGINE.G.models[i], 3, 12); }, ISILDUR);
    expect(await page.evaluate(i => [ENGINE.G.models[i].x, ENGINE.G.models[i].z], ISILDUR)).toEqual([0, 10]);
  });

  test('a declined Challenge helps only the challenger', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC_CAP, 0, 5]]);
    await page.evaluate(() => { const G = ENGINE.G; G.chal = [{ by: 8, tgt: 6, acc: 0 }]; });
    const r = await page.evaluate(({ i, c }) => { const G = ENGINE.G; return [ENGINE.chalFoe(G.models[c], G.models[i]), ENGINE.chalFoe(G.models[i], G.models[c]), ENGINE.mustCharge(G.models[i])]; }, { i: ISILDUR, c: ORC_CAP });
    expect(r).toEqual([true, false, null]);
  });

  test('the Challenge foe faces an extra Attack and +1 To Wound, and slaying him returns a Might point', async ({ app }) => {
    const { page } = app;
    await place(page, [[ISILDUR, 0, 10], [ORC_CAP, 0, 9]]);
    await page.evaluate(() => { const G = ENGINE.G; G.chal = [{ by: 6, tgt: 8, acc: 0 }]; const o = G.models[8]; o.w = 1; o.F = 0; o.M = 0; G.models[6].M = 2; });
    // Isildur rolls 4 Duel dice (3 Attacks + 1), the Orc Captain 2; then the first Strike: S5 vs D6 needs a 5, a 4 + 1 (Challenge) wounds
    await dice(page, 6, 1, 1, 1, 2, 2, 4);
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    const r = await page.evaluate(() => [ENGINE.G.models[8].alive, ENGINE.G.models[6].M]);
    expect(r).toEqual([0, 3]);
  });
});
