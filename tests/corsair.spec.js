// The Corsair Fleets (COR). Profiles and points against Tabletop Admiral (game data 2026.12.18),
// the sample army, and NPC games, to the end without script errors.
const { test, expect, startSmall } = require('./helpers');
const MOTW_FOOT = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };

/* Tabletop Admiral, Corsair Fleets: points and Mv F Sh S D A W C I */
const TTA = {
  corsair_captain: { pts: 55, stats: [6, 5, 3, 4, 4, 2, 2, 6, 6] },
  corsair_reaver: { pts: 9, stats: [6, 4, 4, 3, 3, 2, 1, 6, 8] },
  corsair_ballista: { pts: 70, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_siege_crew: { pts: 0, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_of_umbar: { pts: 8, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_crossbowman: { pts: 10, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_bosun: { pts: 50, stats: [6, 4, 3, 4, 4, 2, 2, 6, 6] },
  delgamar: { pts: 75, stats: [6, 5, 3, 4, 5, 3, 2, 6, 6] },
  dalamyr: { pts: 100, stats: [6, 6, 3, 4, 4, 3, 2, 6, 4] }
};

test.describe('the Corsair Fleets: profiles and options', () => {
  test('its units cost and profile what Tabletop Admiral says; the list is open to players', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.COR, naam: ARMY.COR && ARMY.COR.naam,
      open: Object.values(OPEN_LISTS).includes('COR'),
      units: Object.fromEntries(Object.keys(TTA).map(k => [k, { pts: UNITS[k].pts, stats: UNITS[k].stats }]))
    }), TTA);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Corsair Fleets');
    expect(r.open).toBe(true);
    for (const [k, v] of Object.entries(TTA)) {
      expect(r.units[k].pts, k).toBe(v.pts);
      expect(r.units[k].stats, k).toEqual(v.stats);
    }
    expect(app.errors).toEqual([]);
  });

  test('the wargear options are those of Tabletop Admiral', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      must: UNITS.corsair_of_umbar.must,
      opts: Object.fromEntries(['corsair_of_umbar', 'corsair_captain', 'corsair_bosun', 'delgamar', 'dalamyr', 'corsair_ballista', 'corsair_crossbowman', 'corsair_reaver'].map(k => [k, UNITS[k].opts.map(o => [o.id, o.pts])])),
      heroics: ['dalamyr', 'delgamar', 'corsair_captain', 'corsair_bosun'].map(k => UNITS[k].heroics),
      mwf: ['dalamyr', 'delgamar', 'corsair_captain', 'corsair_bosun', 'corsair_ballista'].map(k => UNITS[k].mwf),
      tiers: ARMY.COR.heroes, texts: ARMY.COR.heroes && Object.keys(ARMY.COR.heroes).concat(ARMY.COR.warriors, 'cor_ballista').flatMap(k => UNITS[k].rules).filter(n => !RULE_TEXT[n])
    }));
    expect(r.must).toBe(1);   // one of the three has to be taken
    expect(r.opts).toEqual({ corsair_of_umbar: [['bow', 1], ['lstw', 1], ['sp', 1]], corsair_captain: [['xb', 0]], corsair_bosun: [['xb', 0]],
      delgamar: [], dalamyr: [], corsair_ballista: [], corsair_crossbowman: [], corsair_reaver: [] });
    expect(r.heroics).toEqual([['Heroic Defence', 'Heroic Strike'], ['Heroic Strength'], ['Heroic March'], ['Heroic March']]);
    expect(r.mwf).toEqual([[2, 2, 3], [3, 1, 1], [2, 1, 1], [1, 1, 1], [1, 1, 1]]);
    expect(r.tiers).toEqual({ dalamyr: 'legend', delgamar: 'valour', corsair_captain: 'fortitude', corsair_bosun: 'fortitude', corsair_ballista: 'minor' });
    expect(r.texts).toEqual([]);   // every rule has its text
  });

  test('each model carries the wargear of its option', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: MOTW_FOOT,
      evil: { key: 'COR', gen: 'Corsair Captain', warbands: [
        { hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 1, opt: 'lstw' }, { uid: 'corsair_of_umbar', n: 1, opt: 'bow' }, { uid: 'corsair_of_umbar', n: 1, opt: 'sp' }] },
        { hero: 'corsair_captain', opts: ['xb'], f: [] }, { hero: 'corsair_bosun', opts: [], f: [] }, { hero: 'corsair_bosun', opts: ['xb'], f: [] },
        { hero: 'delgamar', opts: [], f: [] }] } } });
    const r = await page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'evil').map(m => [m.uid, m.gear, ENGINE.mType(m), m.wMax, m.w]));
    expect(r).toEqual([
      ['corsair_captain', { missile: 'tweapon' }, 'hah', 3, 3],                          // the General: The Fleetmaster
      ['corsair_of_umbar', { lightShield: 1, missile: 'tweapon' }, 'hand', 1, 1],
      ['corsair_of_umbar', { missile: 'bow' }, 'hand', 1, 1],
      ['corsair_of_umbar', { spear: 1 }, 'hand', 1, 1],
      ['corsair_captain', { missile: 'crossbow', missile2: 'tweapon', noHah: 1 }, 'hand', 2, 2],
      ['corsair_bosun', { missile: 'tweapon', spear: 1 }, 'hand', 2, 2],
      ['corsair_bosun', { missile: 'crossbow', missile2: 'tweapon' }, 'hand', 2, 2],
      ['delgamar', { missile: 'tweapon', missile2: 'whip' }, 'hand', 2, 2]]);
    expect(app.errors).toEqual([]);
  });

  test('the sample army is legal', async ({ app }) => {
    const r = await app.page.evaluate(W => WTB.check('evil', { evil: W }, { evil: 'COR' }, 500), [
      { hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 6, opt: 'sp' }] }]);
    expect(r.err).toEqual([]);
  });
});

test.describe('the Corsair Fleets: Pavise, The Fleetmaster, The Last Stroke of Doom', () => {
  test('Pavise gives +3 Defence (not +1) while not Engaged; The Fleetmaster makes the General Captain A3 W3, Fearless and Sharpshooter; Corsairs have Backstabbers', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_crossbowman', n: 2 }, { uid: 'corsair_of_umbar', n: 2, opt: 'sp' }] }] } } });
    const ids = await page.evaluate(() => {
      const G = ENGINE.G, ev = G.models.filter(m => m.side === 'evil');
      return { cap: ev.find(m => m.uid === 'corsair_captain').id, xb: ev.find(m => m.uid === 'corsair_crossbowman').id,
        foe: G.models.find(m => m.side === 'good').id };
    });
    const r = await page.evaluate(({ cap, xb, foe }) => {
      const G = ENGINE.G, c = G.models[cap], x = G.models[xb], f = G.models[foe];
      const place = (m, px, pz) => { m.x = px; m.z = pz; ENGINE.refigure(m); };
      place(c, -6, 10); place(x, 0, 10); place(f, 0, -10); G.ver++;
      const away = { d: ENGINE.S(x).d, a: ENGINE.S(c).a, w: ENGINE.S(c).w, fear: !!ENGINE.flagOf(c, 'fearless'), sharp: !!ENGINE.flagOf(c, 'sharpshooter'),
        stab: !!ENGINE.flagOf(x, 'backstab'), stabFoe: !!ENGINE.flagOf(f, 'backstab') };
      place(f, 0, 10.9); G.ver++;
      const engaged = { d: ENGINE.S(x).d };
      return { away, engaged, general: !!c.general };
    }, ids);
    expect(r.general).toBe(true);
    expect(r.away.d).toBe(6);       // Defence 3 + Pavise 3
    expect(r.engaged.d).toBe(3);    // Pavise gives nothing while Engaged
    expect(r.away.a).toBe(3);       // The Fleetmaster
    expect(r.away.w).toBe(3);
    expect(r.away.fear).toBe(true);
    expect(r.away.sharp).toBe(true);
    expect(r.away.stab).toBe(true); // The Last Stroke of Doom
    expect(r.away.stabFoe).toBe(false);
    expect(app.errors).toEqual([]);
  });
});

test.describe("the Corsair Bo'sun: Commanding Bellow", () => {
  test("a Corsair within 3\" of the Bo'sun in combat may use the banner re-roll; a prone Bo'sun or one more than 3\" away gives none; he keeps no banner kit", async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_bosun', opts: [], f: [{ uid: 'corsair_crossbowman', n: 2 }] }] } } });
    const ids = await page.evaluate(() => {
      const G = ENGINE.G, ev = G.models.filter(m => m.side === 'evil');
      return { bo: ev.find(m => m.uid === 'corsair_bosun').id, xb: ev.find(m => m.uid === 'corsair_crossbowman').id };
    });
    const r = await page.evaluate(({ bo, xb }) => {
      const G = ENGINE.G, b = G.models[bo], x = G.models[xb];
      b.x = 0; b.z = 10; x.x = 0; x.z = 12; ENGINE.refigure(b); ENGINE.refigure(x); G.ver++;
      const fight = { evil: [x.id], good: [], sup: { evil: [], good: [] } };
      const near = ENGINE.bannerFor(fight, 'evil');
      b.prone = 1; const prone = ENGINE.bannerFor(fight, 'evil'); b.prone = 0;
      x.x = 0; x.z = 16; G.ver++;
      const far = ENGINE.bannerFor(fight, 'evil');
      return { near: near ? [...near] : null, prone: prone ? [...prone] : null, far: far ? [...far] : null, xb: x.id, bannerGear: !!b.gear.banner };
    }, ids);
    expect(r.near).toEqual([r.xb]);
    expect(r.prone).toBe(null);
    expect(r.far).toBe(null);
    expect(r.bannerGear).toBe(false);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Delgamar: Ruthless Commander', () => {
  const place = (page, id, x, z) => page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.refigure(m); ENGINE.G.ver++; }, { id, x, z });
  const dice = (page, ...v) => page.evaluate(v => { window.WT_TEST_DICE = v; }, v);
  test('a Corsair Warrior within 3" of Delgamar re-rolls its lowest Duel dice once; if the Corsairs then lose, it suffers a Strength 2 hit', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1 }] }] },
      evil: { key: 'COR', gen: 'Delgamar, Gatemaster of Umbar', warbands: [{ hero: 'delgamar', opts: [], f: [{ uid: 'corsair_crossbowman', n: 1 }] }] } } });
    // ids: 0 Captain of Minas Tirith, 1 Warrior of Minas Tirith | 2 Delgamar, 3 Corsair Crossbowman
    await place(page, 0, 0, 0); await place(page, 1, 0, 1.01); await place(page, 2, 0, -2.5); await place(page, 3, 0, 0);
    // good rolls 6 and 6 for the Captain and 5 for the Warrior; the Crossbowman rolls a 2, re-rolled to a 5, and still loses
    await dice(page, 6, 6, 5, 2, 5);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__f = ENGINE.openCombat(G.fights[0]); });
    const roll = page.locator('#box button[data-v="go"]');
    if (await roll.isVisible().catch(() => false)) await roll.click();
    await expect.poll(() => page.evaluate(() => !!ENGINE.G.duel)).toBe(true);
    const r = await page.evaluate(() => { const D = ENGINE.G.duel; return { notes: D.notes.filter(n => n.includes('Ruthless')), rr: D.ruthless ? D.ruthless.side : null }; });
    expect(r.rr).toBe('evil');
    expect(r.notes.join(' | ')).toMatch(/Ruthless Commander: Corsair Crossbowman re-rolls a 2 → 5/);
    // the Corsairs lose the Duel, so the Crossbowman suffers the Strength 2 hit (recorded by the wound hook)
    await page.evaluate(() => { window.__wounds = []; ENGINE.resolveDuel(); });
    await expect.poll(() => page.evaluate(() => (window.__wounds || []).some(w => w.str === 2 && w.tgt === 3 && w.src === 2))).toBe(true);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Dalamyr: Smoke Bombs', () => {
  test('Dalamyr has the Tabletop Admiral profile; Smoke Bombs: an NPC target spends a Will Point if it has one, else is Transfixed with Fight halved; a natural 1 ends his supply', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
      evil: { key: 'COR', gen: 'Dalamyr, Fleetmaster of Umbar', warbands: [{ hero: 'dalamyr', opts: [], f: [{ uid: 'corsair_of_umbar', n: 2, opt: 'sp' }] }] } } });
    const ids = await page.evaluate(() => {
      const G = ENGINE.G;
      return { dal: G.models.find(m => m.side === 'evil' && m.uid === 'dalamyr').id, cap: G.models.find(m => m.side === 'good' && m.uid === 'cap_mt').id,
        war: G.models.find(m => m.side === 'good' && m.uid === 'w_mt').id };
    });
    const r = await page.evaluate(async ({ dal, cap, war }) => {
      const G = ENGINE.G, d = G.models[dal], c = G.models[cap], w = G.models[war];
      const out = { backstab: !!ENGINE.flagOf(d, 'backstab'), stalk: !!ENGINE.flagOf(d, 'stalk'), fight: ENGINE.S(d).f, smokeMissile: d.gear.missile, second: d.gear.missile2 };
      d.fx.smoked = 1; out.halved = ENGINE.S(d).f; d.fx.smoked = 0;
      G.ctrl.good = 'ai';   // the NPC decides for its own models
      c.W = 2; c.freeW = 0; c.fx.transfix = 0; c.fx.smoked = 0;
      await ENGINE.smokeBombed(c);
      out.willBefore = 2; out.willAfter = c.W; out.willTransfix = !!c.fx.transfix; out.willSmoked = !!c.fx.smoked;
      w.W = 0; w.freeW = 0; w.fx.transfix = 0; w.fx.smoked = 0;
      await ENGINE.smokeBombed(w);
      out.noWillTransfix = !!w.fx.transfix; out.noWillSmoked = !!w.fx.smoked;
      G.ctrl.good = 'human';
      // a natural 1 To Hit with the Smoke Bombs: the supply runs out
      d.x = 0; d.z = 10; c.x = 0; c.z = 14; ENGINE.refigure(d); ENGINE.refigure(c); G.ver++;
      G.phase = 'shoot'; G.active = 'evil'; d.st = {}; d.gear.missile = 'smoke'; d.smokeOut = 0;
      window.WT_TEST_DICE = [1];
      out.shotInfo = ENGINE.shotInfo(d, c).err || null;
      G.ctrl.evil = 'ai';   // the shot resolves without a prompt
      await ENGINE.doShoot(d, c);
      G.ctrl.evil = 'human';
      out.supplyOut = !!d.smokeOut; out.missileAfter = d.gear.missile;
      return out;
    }, ids);
    expect(r.backstab).toBe(true);
    expect(r.stalk).toBe(true);
    expect(r.fight).toBe(6);
    expect(r.halved).toBe(3);
    expect(r.smokeMissile).toBe('smoke');
    expect(r.willAfter).toBe(1);          // the Will Point was spent instead
    expect(r.willTransfix).toBe(false);
    expect(r.willSmoked).toBe(false);
    expect(r.noWillTransfix).toBe(true);  // no Will Point: Transfix and Fight halved
    expect(r.noWillSmoked).toBe(true);
    expect(r.supplyOut).toBe(true);
    expect(r.missileAfter).toBe('tweapon');   // his ordinary throwing weapons are left
    expect(r.second).toBe('tweapon');
    expect(app.errors).toEqual([]);
  });
});

test.describe('the Corsair Fleets list builder', () => {
  const ok = (page, W) => page.evaluate(W => WTB.check('evil', { evil: W }, { evil: 'COR' }, 500), W);
  const W = (hero, n = 1) => ({ hero, opts: [], f: [{ uid: 'corsair_of_umbar', n, opt: 'sp' }] });
  test('a Corsair Captain is the General unless Dalamyr is taken: a Bo\'sun alone is not legal, and the Captain is the General', async ({ app }) => {
    const bad = await ok(app.page, [W('corsair_bosun')]);
    expect(bad.err.join(' ')).toMatch(/must include a Corsair Captain, who is always the General/);
    const good = await ok(app.page, [W('corsair_captain'), W('corsair_bosun')]);
    expect(good.err).toEqual([]);
    expect(good.gen).toBe('Corsair Captain');
    const withD = await ok(app.page, [W('dalamyr')]);
    expect(withD.err).toEqual([]);
    expect(withD.gen).toBe('Dalamyr, Fleetmaster of Umbar');
    expect(app.errors).toEqual([]);
  });
});

test.describe('the Corsair Reaver: Mindless Killers', () => {
  // a Reaver at the origin of the table, a Corsair .3" beside him (or far away), a Man of Gondor at the given distance, the Bo'sun near or far
  async function setUp(page, { bosun, friend, foe }) {
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1 }] }] },
      evil: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 1, opt: 'sp' }] }, { hero: 'corsair_bosun', opts: [], f: [{ uid: 'corsair_reaver', n: 1 }] }] } } });
    return page.evaluate(({ bosun, friend, foe }) => {
      const G = ENGINE.G, by = (s, u) => G.models.find(m => m.side === s && m.uid === u), put = (m, x, z) => { m.x = x; m.z = z; ENGINE.refigure(m); };
      const rv = by('evil', 'corsair_reaver'), fr = by('evil', 'corsair_of_umbar');
      put(rv, 0, -6); put(fr, friend, -6); put(by('evil', 'corsair_bosun'), -bosun, -6); put(by('evil', 'corsair_captain'), -18, -20);
      put(by('good', 'w_mt'), 0, -6 + foe); put(by('good', 'cap_mt'), 18, 20);
      G.phase = 'move'; G.turn = 1; G.active = G.priority = 'evil'; G.mv = { sub: 'normal', queue: [], hero: null }; G.cur = null; for (const m of G.models) m.st = {}; G.ver++;
      return { rv: rv.id, fr: fr.id, foe: by('good', 'w_mt').id };
    }, { bosun, friend, foe });
  }
  const begin = (page, id, v) => page.evaluate(async ({ id, v }) => { window.WT_TEST_DICE = v; const m = ENGINE.G.models[id], ok = await ENGINE.beginActivation(m); return { ok: !!ok, act: m.st.act, mindless: !!m.st.mindless, left: window.WT_TEST_DICE.length, must: ENGINE.berserkTarget(m) ? ENGINE.berserkTarget(m).id : null }; }, { id, v });

  test("within 6\" of the Bo'sun he takes no test; further away a passed test lets him act as normal", async ({ app }) => {
    const { page } = app;
    const a = await setUp(page, { bosun: 4, friend: 1.3, foe: 5 });
    expect(await begin(page, a.rv, [1, 1])).toEqual({ ok: true, act: 1, mindless: false, left: 2, must: null });
    const b = await setUp(page, { bosun: 12, friend: 1.3, foe: 5 });
    expect(await begin(page, b.rv, [4, 4])).toEqual({ ok: true, act: 1, mindless: false, left: 0, must: null });   // Intelligence 8+
    expect(app.errors).toEqual([]);
  });

  test('a failed test: a friend within 1" suffers a Strength 3 hit, then the Reaver must charge if he can', async ({ app }) => {
    const { page } = app;
    const a = await setUp(page, { bosun: 12, friend: 1.3, foe: 5 });
    // Intelligence 3 + 4: failed; To Wound a 4: Strength 3 against Defence 3 slays the friend
    expect(await begin(page, a.rv, [3, 4, 4])).toEqual({ ok: false, act: 1, mindless: true, left: 0, must: a.foe });
    expect(await page.evaluate(id => ENGINE.G.models[id].alive, a.fr)).toBeFalsy();
    // he cannot move elsewhere, and charges
    const r = await page.evaluate(async ({ rv, foe }) => {
      const m = ENGINE.G.models[rv], z = m.z; await ENGINE.doMove(m, 3, -7); const stayed = m.z === z && !m.st.moved;
      window.WT_TEST_DICE = []; await ENGINE.doCharge(m, ENGINE.G.models[foe]); return { stayed, engaged: ENGINE.engaged(m) };
    }, a);
    expect(r).toEqual({ stayed: true, engaged: true });
    expect(app.errors).toEqual([]);
  });

  test('with no friend within 1" a failed test ends his Activation', async ({ app }) => {
    const { page } = app;
    const a = await setUp(page, { bosun: 12, friend: 6, foe: 5 });
    const r = await begin(page, a.rv, [3, 4]);
    expect([r.ok, r.act, r.mindless]).toEqual([false, 2, true]);
    expect(app.errors).toEqual([]);
  });
});

test.describe('the Corsair Ballista', () => {
  async function setUp(page) {
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1 }] }] },
      evil: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_captain', opts: [], f: [] }, { hero: 'corsair_ballista', opts: [], f: [] }] } } });
    return page.evaluate(() => {
      const G = ENGINE.G, by = (s, u) => G.models.filter(m => m.side === s && m.uid === u), put = (m, x, z) => { m.x = x; m.z = z; ENGINE.refigure(m); };
      const e = by('evil', 'cor_ballista')[0], crew = by('evil', 'corsair_siege_crew'), vet = by('evil', 'corsair_ballista')[0];
      put(e, 0, -16); e.rot = 0; put(crew[0], e.r + crew[0].r, -16); put(crew[1], -e.r - crew[1].r, -16); put(vet, 0, -20); put(by('evil', 'corsair_captain')[0], -20, -20);
      put(by('good', 'w_mt')[0], 0, -8); put(by('good', 'cap_mt')[0], 20, 20); for (const m of G.models) m.st = {}; G.ver++;
      return { e: e.id, crew: crew.map(c => c.id), t: by('good', 'w_mt')[0].id, siegeOf: crew.map(c => c.siegeOf).concat(vet.siegeOf) };
    });
  }
  test('comes with a Siege Veteran and two crew, shoots 0"-48" at Strength 8, and re-rolls a 1 To Wound (Bladed Bolts)', async ({ app }) => {
    const { page } = app;
    const id = await setUp(page);
    expect(id.siegeOf).toEqual([id.e, id.e, id.e]);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, e = G.models[id.e], t = G.models[id.t]; G.phase = 'shoot'; G.active = 'evil'; G.sh = { sub: 'normal' };
      const info = ENGINE.siegeInfo(e, t).err;
      // To Hit 6, scatter 6 (Dead On), To Wound 1 re-rolled to a 6
      window.WT_TEST_DICE = [6, 6, 1, 6]; await ENGINE.doShoot(e, t);
      return { info, alive: !!t.alive, left: window.WT_TEST_DICE.length, eng: UNITS.cor_ballista.engine };
    }, id);
    expect(r.info).toBe('');
    expect(r.eng).toMatchObject({ s: 8, min: 0, max: 48, bladed: 1, piercing: 1 });
    expect(r.eng.accurate).toBeFalsy();
    expect(r.alive).toBe(false);
    expect(r.left).toBe(0);
    expect(app.errors).toEqual([]);
  });

  test('Ballistae Assault: before the first turn its player may shoot with one Ballista; the phase is put back afterwards', async ({ app }) => {
    const { page } = app;
    const id = await setUp(page);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'deploy'; if (G.dep) { G.dep.stage = 'done'; G.dep.cur = null; } for (const m of G.models) m.undeployed = 0; window.WT_TEST_DICE = [6, 6, 6]; window.__b = ENGINE.ballistaeAssault(); });
    await expect(page.locator('#box')).toContainText('Ballistae Assault');
    await page.locator('#box button[data-v="0"]').click();
    const r = await page.evaluate(async t => { await window.__b; return { phase: ENGINE.G.phase, alive: !!ENGINE.G.models[t].alive }; }, id.t);
    expect(r).toEqual({ phase: 'deploy', alive: false });
    expect(app.errors).toEqual([]);
  });
});

/* NPC games: Corsair Fleets against the Men of the West, to the end without script errors. */
for (const scenario of ['to_the_death', 'domination']) {
  test(`NPC game Corsair Fleets vs MOTW, ${scenario}`, async ({ app }) => {
    test.setTimeout(120000);
    const { page, errors } = app;
    const over = await page.evaluate(({ good, scenario, cor }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
      window.startGame({ limit: 500, scenario, sides: { good, evil: cor }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { good: MOTW_FOOT, scenario, cor: { key: 'COR', gen: 'Corsair Captain', warbands: [
      { hero: 'corsair_captain', opts: ['xb'], f: [{ uid: 'corsair_of_umbar', n: 3, opt: 'sp' }, { uid: 'corsair_of_umbar', n: 2, opt: 'lstw' }] },
      { hero: 'corsair_bosun', opts: [], f: [{ uid: 'corsair_reaver', n: 3 }, { uid: 'corsair_crossbowman', n: 1 }] }, { hero: 'corsair_ballista', opts: [], f: [] }] } });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}

test('the crew of a Siege Engine deploy in base contact with it, ready to fire', async ({ app }) => {
  for (const [key, hero, uid, lead] of [['COR', 'corsair_ballista', 'cor_ballista', 'corsair_captain'], ['AGE', 'siege_bow', 'mw_siegebow', 'khamul'], ['AGE', 'catapult', 'mw_catapult', 'khamul']]) {
    const r = await app.page.evaluate(({ key, hero, uid, lead, good }) => {
      window.startGame({ limit: 800, scenario: 'to_the_death', sides: { good, evil: { key, gen: UNITS[lead].name, warbands: [{ hero: lead, opts: [], f: [] }, { hero, opts: [], f: [] }] } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      const G = ENGINE.G, e = G.models.find(m => m.uid === uid), crew = G.models.filter(m => m.siegeOf === e.id);
      return { crew: crew.length, touching: crew.filter(c => ENGINE.edge(c, e) <= .06).length, firing: ENGINE.siegeFiring(e).length };
    }, { key, hero, uid, lead, good: MOTW_FOOT });
    expect(r.touching, uid).toBe(r.crew);
    expect(r.firing, uid).toBeGreaterThan(0);
  }
  expect(app.errors).toEqual([]);
});
