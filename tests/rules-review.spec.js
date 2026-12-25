// Rules review (PR 26): Crawling while Prone (Rules Manual p.18) and falling over the edge of a drop when there is nowhere
// else to Back Away (p.33-34, Falling p.17).
const { test, expect, startSmall, dice, diceLeft, put } = require('./helpers');

const W = n => ({ side: 'good', uid: 'w_mt', n });
const ORC = n => ({ side: 'evil', uid: 'orc_w', n });
test.beforeEach(async ({ app }) => {
  await startSmall(app.page);
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
});
const get = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: +m.x.toFixed(2), z: +m.z.toFixed(2), prone: !!m.prone, alive: !!m.alive, moved: +(m.st.moved || 0).toFixed(2) }; }, id);

test.describe('Prone models (Rules Manual p.18)', () => {
  test('a Prone model may Crawl 1″ and stays Prone; a longer Crawl is refused', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 10);
    await page.evaluate(id => { const G = ENGINE.G; ENGINE.G.models[id].prone = 1; G.phase = 'move'; G.active = 'good'; G.cur = null; }, a);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 10.8, false, true), a);
    let s = await get(page, a);
    expect(s.prone).toBe(true); expect(s.z).toBeCloseTo(10.8, 1); expect(s.moved).toBeCloseTo(.8, 1);
    await put(page, W(1), 0, 14);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.st = {}; m.prone = 1; m.x = 0; m.z = 10; ENGINE.G.ver++; }, a);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 12, false, true), a);
    s = await get(page, a);
    expect(s.z).toBeCloseTo(10, 1); expect(s.prone).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Crawl, then Stand Up (Rules Manual p.18, Example 18)', () => {
  test('a Prone model may Crawl 1″ and then Stand Up in the same Move; then it has done all its Moving', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 10);
    await page.evaluate(id => { const G = ENGINE.G; G.models[id].prone = 1; G.phase = 'move'; G.active = 'good'; G.cur = null; ENGINE.G.ver++; }, a);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 9.4, false, true), a);
    await page.evaluate(id => ENGINE.standUp(ENGINE.G.models[id]), a);
    let s = await page.evaluate(id => ({ prone: !!ENGINE.G.models[id].prone, z: +ENGINE.G.models[id].z.toFixed(2), act: ENGINE.G.models[id].st.act || 0 }), a);
    expect(s.prone).toBe(false); expect(s.z).toBeCloseTo(9.4, 1); expect(s.act).toBe(2);
    await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 0, 8, false, true), a);
    s = await page.evaluate(id => +ENGINE.G.models[id].z.toFixed(2), a);
    expect(s).toBeCloseTo(9.4, 1);
    expect(errors).toEqual([]);
  });
});

test.describe('Backing Away over a drop (Rules Manual p.33-35)', () => {
  test('a loser with nowhere to go but over a ledge is not Trapped: it falls after the Strikes', async ({ app }) => {
    const { page, errors } = app;
    // a big ledge; the loser stands on its east edge with foes to the west, north and south: only the drop is open
    await page.evaluate(() => { ENGINE.LEDGES.push([-5, -5, 0, 5, 1.6]); });
    const a = await put(page, W(0), -.55, 0);
    await put(page, ORC(0), -1.55, 0); await put(page, ORC(1), -.55, -1); await put(page, ORC(2), -.55, 1);
    await dice(page, 1, 6, 6, 6, 1, 1, 1, 1, 1, 1);   // the Orcs win the Duel; their Strikes and the fall do not wound
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const s = await get(page, a);
    expect(s.alive).toBe(true);
    expect(s.x).toBeGreaterThan(0);              // pushed over the edge
    expect(s.prone).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Monstrous Charge (Rules Manual p.89)', () => {
  test('a Cavalry model knocked Prone by Monstrous Charge is Knocked Flying: its rider takes a Strength 3 hit', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), -.55, 0), o = await put(page, ORC(0), -1.55, 0);
    await page.evaluate(({ a, o }) => {
      const G = ENGINE.G, m = G.models[a], t = G.models[o];
      UNITS[m.uid].flags = Object.assign({}, UNITS[m.uid].flags, { monstrousCharge: 1 });   // this Warrior is a Monster for the test
      m.st.charged = 1; m.withered = -2; t.mount = { key: "horse", alive: 1 }; ENGINE.G.ver++;   // Strength 5: stronger than the Orc rider (Strength 3)
    }, { a, o });
    await dice(page, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);   // Good wins; every To Wound and the Strength 3 hit roll 1
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const r = await page.evaluate(id => { const t = ENGINE.G.models[id]; return { prone: !!t.prone, mounted: !!t.mount, knocked: !!t.st.knocked, left: (window.WT_TEST_DICE || []).length }; }, o);
    expect(r.prone).toBe(true);
    expect(r.mounted).toBe(false);
    expect(r.knocked).toBe(true);
    expect(r.left).toBeLessThan(12);             // the rider's Strength 3 hit used a dice
    expect(errors).toEqual([]);
  });

  test('an enemy whose Strength is not lower than the charger is not knocked Prone', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), -.55, 0), o = await put(page, ORC(0), -1.55, 0);
    await page.evaluate(({ a, o }) => {
      const G = ENGINE.G, m = G.models[a], t = G.models[o];
      UNITS[m.uid].flags = Object.assign({}, UNITS[m.uid].flags, { monstrousCharge: 1 });
      m.st.charged = 1; m.withered = -2; t.withered = -2; ENGINE.G.ver++;   // both Strength 5: "lower than" fails
    }, { a, o });
    await dice(page, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);   // Good wins the Duel, as in the test above
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const prone = await page.evaluate(id => !!ENGINE.G.models[id].prone, o);
    expect(prone).toBe(false);
    expect(errors).toEqual([]);
  });

  test('a Monstrous Charge that loses the Duel knocks nobody Prone', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), -.55, 0), o = await put(page, ORC(0), -1.55, 0);
    await page.evaluate(({ a, o }) => {
      const G = ENGINE.G, m = G.models[a];
      UNITS[m.uid].flags = Object.assign({}, UNITS[m.uid].flags, { monstrousCharge: 1 });
      m.st.charged = 1; m.withered = -2; ENGINE.G.ver++;
    }, { a, o });
    await dice(page, 1, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);   // the Warrior's two Duel dice are 1s: the Orc's 6 wins the Duel
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const prone = await page.evaluate(id => !!ENGINE.G.models[id].prone, o);
    expect(prone).toBe(false);
    expect(errors).toEqual([]);
  });
});

/* Writhing Vines, Curse and Renew (Rules Manual p.119-120): the caster chooses where the Vine Marker goes, and for a Cavalry
   model whether the rider or the Mount is the target */
test.describe('Writhing Vines, Curse and Renew (Rules Manual p.119-120)', () => {
  test('the Vine Marker goes where the caster\'s player clicks, and not farther than 3″ from the caster', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, W(0), 0, 0);
    const r = await page.evaluate(async c => {
      const p = ENGINE.askVineSpot(ENGINE.G.models[c]);
      ENGINE.clickVine({ x: 5, z: 0 });                 // too far: still waiting
      const waiting = !!ENGINE.G.vinePick;
      ENGINE.clickVine({ x: 2, z: 1 });
      const sp = await p;
      return { waiting, sp, cleared: !ENGINE.G.vinePick };
    }, c);
    expect(r.waiting).toBe(true);
    expect(r.sp).toEqual({ x: 2, z: 1 });
    expect(r.cleared).toBe(true);
    expect(errors).toEqual([]);
  });

  test('the NPC puts the Vine Marker 2.5″ from the caster, toward the enemies nearby', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, W(0), 0, 0), o = await put(page, ORC(0), 4, 0);
    const sp = await page.evaluate(c => ENGINE.vineSpotFor(ENGINE.G.models[c]), c);
    expect(Math.hypot(sp.x, sp.z)).toBeCloseTo(2.5, 2);
    expect(sp.x).toBeGreaterThan(2);                  // the Orc stands along +x
    expect(Math.abs(sp.z)).toBeLessThan(0.01);
    expect(o).toBeTruthy();
    expect(errors).toEqual([]);
  });

  test('Renew on a Cavalry model: the caster can heal a wounded Mount instead of the rider', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, W(0), 0, 0), t = await put(page, ORC(0), 0, 8);
    await page.evaluate(t => { const m = ENGINE.G.models[t]; m.mount = { key: 'horse', alive: 1, w: 0, F: 0 }; m.w = m.wMax; ENGINE.G.ver++; }, t);
    await page.evaluate(({ c, t }) => { window.__renew = ENGINE.applyPower(ENGINE.G.models[c], 'renew', ENGINE.G.models[t], []); }, { c, t });
    await page.locator('#box button[data-v="mount"]').click();
    await page.evaluate(() => window.__renew);
    const r = await page.evaluate(t => { const m = ENGINE.G.models[t]; return { mount: m.mount.w, rider: m.w, max: m.wMax }; }, t);
    expect(r.mount).toBe(1);
    expect(r.rider).toBe(r.max);
    expect(errors).toEqual([]);
  });

  test('Curse on a Cavalry model: the caster chooses the rider, whose Fate point is lost', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, W(0), 0, 0), t = await put(page, ORC(0), 0, 8);
    await page.evaluate(t => { const m = ENGINE.G.models[t]; m.mount = { key: 'horse', alive: 1, w: 1, F: 1 }; m.F = 2; ENGINE.G.ver++; }, t);
    await page.evaluate(({ c, t }) => { window.__curse = ENGINE.applyPower(ENGINE.G.models[c], 'curse', ENGINE.G.models[t], []); }, { c, t });
    await page.locator('#box button[data-v="mount"]').click();
    await page.evaluate(() => window.__curse);
    const mountFate = await page.evaluate(t => ENGINE.G.models[t].mount.F, t);
    const riderFate = await page.evaluate(t => ENGINE.G.models[t].F, t);
    expect(riderFate).toBe(2);                         // the Mount was chosen: it has no Fate to lose, the rider keeps his
    expect(mountFate).toBe(0);                         // the Mount's one Fate point is lost
    await page.evaluate(({ c, t }) => { window.__curse = ENGINE.applyPower(ENGINE.G.models[c], 'curse', ENGINE.G.models[t], []); }, { c, t });
    await page.locator('#box button[data-v="rider"]').click();
    await page.evaluate(() => window.__curse);
    expect(await page.evaluate(t => ENGINE.G.models[t].F, t)).toBe(1);
    expect(errors).toEqual([]);
  });
});

/* a Cavalry model charging a model that defends a Barrier gets neither the Extra Attack nor Knock to the Ground
   (Rules Manual, Cavalry Charge): it rolls one Duel die, the Orc one, and no Strike knocks the Orc Prone */
test.describe('Cavalry against a defended Barrier (Rules Manual, Cavalry Charge)', () => {
  test('no Extra Attack for a charge into a model defending a Barrier', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; ENGINE.LEDGES.push([-5, -5, 5, 0, 1.3]); ENGINE.G.models.forEach(m => { m.f = 0; }); ENGINE.G.ver++; });
    const a = await put(page, W(0), -2, 3), d = await put(page, ORC(0), -2, -.55);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.mount = { key: 'horse', alive: 1 }; m.height = 2.35; ENGINE.G.ver++; }, a);
    const ok = await page.evaluate(({ a, d }) => ENGINE.doCharge(ENGINE.G.models[a], ENGINE.G.models[d]).then(r => r === true), { a, d });
    expect(ok).toBe(true);
    await page.evaluate(() => { ENGINE.pairCombats(); });
    const barrier = await page.evaluate(() => { const f = ENGINE.G.fights[0]; return f ? ENGINE.barrierOf(f) : null; });
    expect(barrier && barrier.what).toBe('ledge');
    const cav = await page.evaluate(({ a }) => ENGINE.G.models[a].st.charged && ENGINE.isCav(ENGINE.G.models[a]), { a });
    expect(cav).toBe(true);
    // the Duel: the knight wins (6 against 1), and his Strikes do not wound; with no Knock to the Ground the Orc stays up
    await dice(page, 6, 1, 1, 1, 1, 1, 1, 1, 1, 1);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const o = await page.evaluate(id => ({ prone: !!ENGINE.G.models[id].prone, alive: !!ENGINE.G.models[id].alive }), d);
    expect(o.alive).toBe(true);
    expect(o.prone).toBe(false);
    expect(errors).toEqual([]);
  });
});

/* Magical Powers (Rules Manual p.110-126): the effects of a few powers, checked by casting them directly */
test.describe('Magical Powers', () => {
  test('Sorcerous Blast knocks a rider Knocked Flying: the Strength 3 hit on the rider', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
    const c = await put(page, W(0), 0, 0), t = await put(page, ORC(0), 0, 8);
    await page.evaluate(id => { const m = ENGINE.G.models[id]; m.mount = { key: 'horse', alive: 1 }; m.height = 2.35; ENGINE.G.ver++; }, t);
    await dice(page, 1, 1, 1, 1);     // the S5 hit, the S3 hit: none wounds (a 1 fails)
    const n = await page.evaluate(async ({ c, t }) => { const groups = []; await ENGINE.applyPower(ENGINE.G.models[c], 'blast', ENGINE.G.models[t], groups); return groups.map(g => g.label); }, { c, t });
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; return { prone: !!m.prone, mounted: !!m.mount }; }, t);
    expect(r.prone).toBe(true); expect(r.mounted).toBe(false);
    expect(n.join(' | ')).toContain('Thrown Rider');   // the Thrown Rider Table roll (p.70-71): a 1 = Knocked Flying
    expect(n.join(' | ')).toContain('Fall S3');         // the rider's single Strength 3 hit (label used by the engine)
    expect(errors).toEqual([]);
  });
  test('Foil Magic ends one lasting power of the target, and Strengthen Will never passes the maximum', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, W(0), 0, 0), t = await put(page, ORC(0), 0, 8);
    await page.evaluate(({ c, t }) => {
      const G = ENGINE.G;
      G.powers = [{ caster: t, key: 'fog', dur: 'e' }, { caster: t, key: 'aura', dur: 'e' }];
      window.__foil = ENGINE.applyPower(G.models[c], 'foil', G.models[t], []);
      return true;
    }, { c, t });
    await page.locator('#box button[data-v="1"]').click();   // the caster's side picks the second power: Aura of Command
    await page.evaluate(() => window.__foil);
    const r = await page.evaluate(({ c }) => {
      const G = ENGINE.G, h = G.models[c], max = (UNITS[h.uid].mwf || [0, 0])[1];
      const left = G.powers.map(p => p.key).join(',');
      h.W = max; ENGINE.applyPower(h, 'strengthen', h, []);
      return { left, w: h.W, max };
    }, { c });
    expect(r.left).toBe('fog');
    expect(r.w).toBeLessThanOrEqual(r.max);
    expect(errors).toEqual([]);
  });
});

test.describe('Pike against a charging Cavalry model (Rules Manual p.79)', () => {
  test('+1 To Wound against the Mount of a Cavalry model that charged the pike', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
    const pk = await put(page, W(0), -.5, 0), cv = await put(page, ORC(0), .5, 0);   // the good pike Warrior faces the Orc knight
    await page.evaluate(({ pk, cv }) => {
      const G = ENGINE.G, p = G.models[pk], c = G.models[cv];
      p.gear.pike = 1; p.gear.spear = 1;
      c.mount = { key: "horse", alive: 1, w: 2 }; c.height = 2.35; c.st.charged = 1; c.gear.armour = 3;   // the rider is harder to wound than the horse (Defence 4): the Strike goes to the Mount
      G.ver++;
    }, { pk, cv });
    // Good (the pike Warrior) rolls a 6 and wins; the Strike rolls a 4: a wound on the Mount only with the pike's +1
    await dice(page, 6, 1, 1, 4, 1, 1, 1, 1);   // the knight has two Attacks (Charged): two Duel dice
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await page.evaluate(() => window.__fight);
    const mount = await page.evaluate(id => ENGINE.G.models[id].mount && ENGINE.G.models[id].mount.w, cv);
    expect(mount).toBe(1);             // the Mount took the wound
    expect(errors).toEqual([]);
  });
});
