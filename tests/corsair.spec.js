// The Corsair Fleets (COR): a draft, closed for players. Profiles and points against Tabletop Admiral (game data 2026.12.18),
// the sample army, and NPC games, to the end without script errors.
const { test, expect, startSmall } = require('./helpers');

/* Tabletop Admiral, Corsair Fleets: points and Mv F Sh S D A W C I */
const TTA = {
  corsair_captain: { pts: 55, stats: [6, 5, 3, 4, 4, 2, 2, 6, 6] },
  corsair_captain_leader: { pts: 55, stats: [6, 5, 3, 4, 4, 3, 3, 6, 6] },
  corsair_of_umbar: { pts: 8, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_crossbowman: { pts: 10, stats: [6, 4, 4, 3, 3, 1, 1, 7, 7] },
  corsair_bosun: { pts: 50, stats: [6, 4, 3, 4, 4, 2, 2, 6, 6] },
  delgamar: { pts: 75, stats: [6, 5, 3, 4, 5, 3, 2, 6, 6] },
  dalamyr: { pts: 100, stats: [6, 6, 3, 4, 4, 3, 2, 6, 4] }
};

test.describe('the Corsair Fleets (draft)', () => {
  test('its units cost and profile what Tabletop Admiral says; the list is registered and closed to players', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.COR, naam: ARMY.COR && ARMY.COR.naam,
      open: Object.values(OPEN_LISTS).includes('COR'),
      units: Object.fromEntries(Object.keys(TTA).map(k => [k, { pts: UNITS[k].pts, stats: UNITS[k].stats }]))
    }), TTA);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Corsair Fleets');
    expect(r.open).toBe(false);
    for (const [k, v] of Object.entries(TTA)) {
      expect(r.units[k].pts, k).toBe(v.pts);
      expect(r.units[k].stats, k).toEqual(v.stats);
    }
    expect(app.errors).toEqual([]);
  });

  test('the Corsair of Umbar options: a Bow for 1 point and a Spear for 1 point, one of them must be taken', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      must: UNITS.corsair_of_umbar.must,
      opts: UNITS.corsair_of_umbar.opts.map(o => [o.id, o.pts])
    }));
    expect(r.must).toBe(1);
    expect(r.opts).toEqual([['bow', 1], ['sp', 1]]);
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
      const out = { backstab: !!ENGINE.flagOf(d, 'backstab'), stalk: !!ENGINE.flagOf(d, 'stalk'), fight: ENGINE.S(d).f, smokeMissile: UNITS.dalamyr.missile };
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
    expect(r.missileAfter).toBe(null);
    expect(app.errors).toEqual([]);
  });
});

test.describe('the Corsair Fleets list builder', () => {
  const ok = (page, W) => page.evaluate(W => WTB.check('evil', { evil: W }, { evil: 'COR' }, 500), W);
  const W = (hero, n = 1) => ({ hero, opts: [], f: [{ uid: 'corsair_of_umbar', n, opt: 'sp' }] });
  test('Dalamyr is not taken with the Corsair Captain Leader', async ({ app }) => {
    const r = await ok(app.page, [W('dalamyr'), W('corsair_captain_leader')]);
    expect(r.err.join(' ')).toMatch(/Dalamyr cannot be taken with a Corsair Captain Leader/);
    expect(app.errors).toEqual([]);
  });
  test('a Corsair Captain is the General unless Dalamyr is taken: a Captain Leader alone is not legal, and the Captain is the General', async ({ app }) => {
    const bad = await ok(app.page, [W('corsair_captain_leader')]);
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

/* NPC games: Corsair Fleets against the Men of the West, to the end without script errors. */
const MOTW_FOOT = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
for (const scenario of ['to_the_death', 'domination']) {
  test(`NPC game Corsair Fleets vs MOTW, ${scenario}`, async ({ app }) => {
    test.setTimeout(120000);
    const { page, errors } = app;
    const over = await page.evaluate(({ good, scenario, cor }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
      window.startGame({ limit: 500, scenario, sides: { good, evil: cor }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { good: MOTW_FOOT, scenario, cor: { key: 'COR', gen: 'Corsair Captain', warbands: [{ hero: 'corsair_captain', opts: [], f: [{ uid: 'corsair_of_umbar', n: 6, opt: 'sp' }] }] } });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}
