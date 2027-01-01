// Lurtz's Scouts and Uglúk's Scouts: profiles against Tabletop Admiral, army composition, the army rules
// (Relentless March, "Their pace has quickened", the 66% Break Point, "Kill the others", "Get a fire going",
// Animosity) and the hero rules (Shield Throw, General Hunter, Head Taker, "Looks like meat's back on the menu, boys!",
// Unhinged Charge, "Let's put a maggot hole in your belly", Cunning Mind, the Uruk-hai war drum, the whip).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const MOTW = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3, opt: 'sh' }] }] };

const LS = {
  good: MOTW,
  evil: { key: 'LS', gen: 'Lurtz, Uruk-hai Scout Captain', warbands: [
    { hero: 'lurtz', opts: ['sh'], f: [{ uid: 'uruk_scout', n: 2, opt: 'sh' }] },
    { hero: 'mauhur', opts: [], f: [] },
    { hero: 'uruk_drummer', opts: [], f: [] }] }
};
// model ids: 0 Captain of Minas Tirith, 1-3 Warriors of Minas Tirith | 4 Lurtz, 5-6 Uruk-hai Scouts, 7 Mauhúr, 8 Uruk-hai Drummer
const CAP = 0, WMT = 1, WMT2 = 2, WMT3 = 3, LURTZ = 4, SCOUT = 5, SCOUT2 = 6, MAUHUR = 7, DRUMMER = 8;

const US = {
  good: MOTW,
  evil: { key: 'US', gen: 'Uglúk, Uruk-hai Scout Captain', warbands: [
    { hero: 'ugluk', opts: [], f: [{ uid: 'uruk_scout', n: 2, opt: 'sh' }] },
    { hero: 'grishnakh', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'sh' }] },
    { hero: 'snaga', opts: [], f: [{ uid: 'orc_w', n: 1, opt: 'sp' }] },
    { hero: 'uruk_drummer', opts: [], f: [] }] }
};
// model ids: 0 Captain, 1-3 Warriors of Minas Tirith | 4 Uglúk, 5-6 Uruk-hai Scouts, 7 Grishnákh, 8-9 Orc Warriors, 10 Snaga, 11 Orc Warrior (spear), 12 Drummer
const UGLUK = 4, U_SCOUT = 5, U_SCOUT2 = 6, GRISH = 7, ORC = 8, ORC2 = 9, SNAGA = 10, ORC3 = 11, U_DRUM = 12;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function fight(page, pick) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) { if (pick) await pick(page); await roll.click(); }
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e).join(' | '));
}
const alive = (page, id) => page.evaluate(id => !!ENGINE.G.models[id].alive, id);
const noMight = (page, ...ids) => page.evaluate(ids => ids.forEach(i => { ENGINE.G.models[i].M = 0; }), ids);

test.describe('profiles and army lists', () => {
  // Tabletop Admiral, game data 2026.12.18: [Mv, F, Sv, S, D, A, W, C, I], points, [Might, Will, Fate]
  const TTA = {
    lurtz: [[6, 6, 3, 5, 6, 3, 3, 4, 5], 100, [3, 3, 1]],
    ugluk: [[6, 5, 4, 5, 5, 2, 2, 6, 6], 75, [3, 1, 1]],
    mauhur: [[8, 5, 3, 5, 5, 3, 2, 6, 6], 65, [2, 1, 1]],
    grishnakh: [[6, 4, 5, 4, 5, 2, 2, 7, 5], 55, [2, 2, 1]],
    snaga: [[6, 4, 4, 4, 5, 2, 2, 7, 6], 50, [2, 1, 1]],
    uruk_drummer: [[6, 4, 4, 4, 5, 1, 1, 6, 7], 35, [0, 0, 1]],
    scout_cap: [[6, 5, 4, 5, 5, 2, 2, 6, 6], 55, [2, 1, 1]],
    orc_cap: [[6, 4, 5, 4, 6, 2, 2, 7, 7], 45, [2, 1, 1]],
    uruk_shaman: [[6, 4, 4, 4, 4, 1, 2, 6, 6], 55, [1, 3, 1]],
    orc_shaman: [[6, 3, 5, 3, 5, 1, 2, 7, 7], 50, [1, 3, 1]],
    uruk_scout: [[6, 4, 4, 4, 4, 1, 1, 7, 7], 8, null],
    orc_w: [[6, 3, 5, 3, 4, 1, 1, 8, 8], 5, null]
  };

  test('every profile, points value and Might/Will/Fate matches Tabletop Admiral', async ({ app }) => {
    const ours = await app.page.evaluate(keys => Object.fromEntries(keys.map(k => [k, [UNITS[k].stats, UNITS[k].pts, UNITS[k].mwf]])), Object.keys(TTA));
    expect(ours).toEqual(TTA);
  });

  test('heroes, tiers and warriors of both lists match Tabletop Admiral', async ({ app }) => {
    const r = await app.page.evaluate(() => ({ LS: ARMY.LS.heroes, LSw: ARMY.LS.warriors, US: ARMY.US.heroes, USw: ARMY.US.warriors, legacy: ['mauhur'].filter(k => UNITS[k].legacy), open: [OPEN_LISTS.lurtz_s_scouts, OPEN_LISTS.uglu_k_s_scouts] }));
    expect(r).toEqual({
      LS: { lurtz: 'valour', ugluk: 'fortitude', mauhur: 'fortitude', scout_cap: 'fortitude', uruk_shaman: 'minor', uruk_drummer: 'independent' },
      LSw: ['uruk_scout'],
      US: { ugluk: 'valour', mauhur: 'fortitude', scout_cap: 'fortitude', grishnakh: 'fortitude', snaga: 'fortitude', orc_cap: 'fortitude', uruk_shaman: 'minor', orc_shaman: 'minor', uruk_drummer: 'independent' },
      USw: ['uruk_scout', 'orc_w'],
      legacy: ['mauhur'],
      open: ['LS', 'US']
    });
  });

  test('both sample armies follow the rules, with the right General', async ({ app }) => {
    const r = await app.page.evaluate(() => ['LS', 'US'].map(k => { const c = WTB.check('evil', { evil: WTB.preset(k) }, { evil: k }, 500); return { err: c.err, pts: c.pts, gen: c.gen }; }));
    expect(r[0]).toEqual({ err: [], pts: 500, gen: 'Lurtz, Uruk-hai Scout Captain' });
    expect(r[1]).toEqual({ err: [], pts: 483, gen: 'Uglúk, Uruk-hai Scout Captain' });
  });

  test('Lurtz and Uglúk are compulsory and always the General', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      ls: WTB.check('evil', { evil: [{ hero: 'scout_cap', opts: [], f: [] }] }, { evil: 'LS' }, 500).err,
      us: WTB.check('evil', { evil: [{ hero: 'scout_cap', opts: [], f: [] }] }, { evil: 'US' }, 500).err,
      gen: WTB.check('evil', { evil: [{ hero: 'scout_cap', opts: [], f: [] }, { hero: 'lurtz', opts: [], f: [] }] }, { evil: 'LS' }, 500).gen
    }));
    expect(r.ls).toContain('Lurtz’s Scouts must include Lurtz, who is always the General.');
    expect(r.us).toContain('Uglúk’s Scouts must include Uglúk, who is always the General.');
    expect(r.gen).toBe('Lurtz, Uruk-hai Scout Captain');
  });

  test('Uglúk’s Scouts: Orc Warriors only with Orc Heroes, Uruk-hai only with Uruk-hai Heroes', async ({ app }) => {
    const r = await app.page.evaluate(() => WTB.check('evil', { evil: [
      { hero: 'ugluk', opts: [], f: [{ uid: 'orc_w', opt: 'sh', n: 1 }] },
      { hero: 'snaga', opts: [], f: [{ uid: 'uruk_scout', opt: 'sh', n: 1 }] }] }, { evil: 'US' }, 500).err);
    expect(r).toContain('Isengard Orc Warrior may only join the warband of an Orc Hero.');
    expect(r).toContain('Uruk-hai Scout may only join the warband of an Uruk-hai Hero.');
  });

  test('the Isengard Orc Shaman has no Warg in Uglúk’s Scouts', async ({ app }) => {
    const r = await app.page.evaluate(() => ({
      us: WTB.check('evil', { evil: [{ hero: 'ugluk', opts: [], f: [] }, { hero: 'orc_shaman', opts: ['warg'], f: [] }] }, { evil: 'US' }, 500).err,
      wh: WTB.check('evil', { evil: [{ hero: 'orc_shaman', opts: ['warg'], f: [] }] }, { evil: 'WH' }, 500).err
    }));
    expect(r.us.some(e => e.includes('Warg'))).toBe(true);
    expect(r.wh).toEqual([]);
  });
});

test.describe('Lurtz’s Scouts', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LS }); });

  test('Relentless March: every model moves 8" and treats woods as open ground', async ({ app }) => {
    const r = await app.page.evaluate(ids => ids.map(i => { const m = ENGINE.G.models[i]; return [ENGINE.S(m).mv, !!ENGINE.flag(m, 'woodland')]; }), [LURTZ, SCOUT, DRUMMER, CAP]);
    expect(r).toEqual([[8, true], [8, true], [8, true], [6, false]]);
  });

  test('“You do not know pain, you do not know fear”: Broken only after more than 66% losses', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, ev = G.models.filter(m => m.side === 'evil'); G.sides.evil.start = 5;   // 5 models: 66% is 3.3, half would be 2.5
      ev.forEach(m => { m.alive = 1; }); ev.slice(0, 3).forEach(m => { m.alive = 0; });
      const three = ENGINE.brokenNow('evil'); ev[3].alive = 0; const four = ENGINE.brokenNow('evil');
      return { three, four };
    });
    expect(r).toEqual({ three: false, four: true });
  });

  test('“Kill the others”: Lurtz’s Heroic Combat is free; General Hunter gives back Might for the enemy General', async ({ app }) => {
    const { page } = app;
    expect(await page.evaluate(id => [ENGINE.heroicCost(ENGINE.G.models[id], 'Heroic Combat'), ENGINE.heroicCost(ENGINE.G.models[id], 'Heroic Strike')], LURTZ)).toEqual([0, 1]);
    await dice(page, 6);                                    // S5 against D5: a 6 wounds
    const m = await page.evaluate(async ({ l, c }) => {
      const G = ENGINE.G; G.phase = 'fight'; const lz = G.models[l], cap = G.models[c]; lz.M = 1; cap.w = 1; cap.F = 0;
      await ENGINE.woundRoll({ src: lz, str: 5, tgt: cap, groups: [], strike: 1, noMight: 1, label: 'test' });
      return { M: lz.M, capAlive: cap.alive, general: !!cap.general };
    }, { l: LURTZ, c: CAP });
    expect(m).toEqual({ M: 2, capAlive: 0, general: true });
  });

  test('General Hunter does not work for slaying a warrior', async ({ app }) => {
    const { page } = app;
    await dice(page, 6);
    const M = await page.evaluate(async ({ l, w }) => { const G = ENGINE.G; G.phase = 'fight'; const lz = G.models[l]; lz.M = 1; await ENGINE.woundRoll({ src: lz, str: 5, tgt: G.models[w], groups: [], strike: 1, noMight: 1, label: 'test' }); return lz.M; }, { l: LURTZ, w: WMT });
    expect(M).toBe(1);
  });

  test('Shield Throw: once per game, To Hit re-rolled, the target knocked Prone, Defence kept', async ({ app }) => {
    const { page } = app;
    await place(page, [[LURTZ, 0, 0], [WMT, 0, 5]]);
    await noMight(page, LURTZ);
    expect(await page.evaluate(id => ENGINE.S(ENGINE.G.models[id]).d, LURTZ)).toBe(7);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'evil'; });
    await dice(page, 1, 4, 1);                              // To Hit 1 re-rolled into 4 (Lurtz shoots 3+); S4 against D6 needs a 5: 1 fails
    const r = await page.evaluate(async ({ l, w }) => {
      const G = ENGINE.G, lz = G.models[l]; ENGINE.aimShield(lz, true); const before = lz.gear.missile;
      await ENGINE.doShoot(lz, G.models[w]);
      return { before, after: lz.gear.missile, prone: G.models[w].prone, d: ENGINE.S(lz).d, ready: ENGINE.shieldReady(lz), shield: ENGINE.hasShield(lz) };
    }, { l: LURTZ, w: WMT });
    expect(r).toEqual({ before: 'shieldthrow', after: 'urukbow', prone: 1, d: 7, ready: false, shield: false });
    expect(await diceLeft(page)).toBe(0);
  });

  test('Shield Throw reaches only 6"', async ({ app }) => {
    const { page } = app;
    await place(page, [[LURTZ, 0, 0], [WMT, 0, 8]]);
    const err = await page.evaluate(({ l, w }) => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'evil'; ENGINE.aimShield(G.models[l], true); return ENGINE.shotInfo(G.models[l], G.models[w]).err; }, { l: LURTZ, w: WMT });
    expect(err).toContain('out of range');
  });

  test('Unhinged Charge: -1 on Mauhúr’s Duel dice', async ({ app }) => {
    const { page } = app;
    await place(page, [[MAUHUR, 0, 9], [WMT, 0, 10]]);
    await noMight(page, MAUHUR);
    await page.evaluate(id => { ENGINE.G.models[id].st.charged = 1; }, MAUHUR);
    await dice(page, 5, 5, 1, 1);                            // Warrior 5; Mauhúr 5 1 1, made 4 0 0: Good wins (without it a tie goes to Mauhúr's Fight 5)
    const log = await fight(page, async p => { await p.locator(`#box input[name="unh${MAUHUR}"]`).check(); });
    expect(log).toContain('Unhinged Charge');
    expect(log).toContain('Good wins the Duel');
  });

  test('Unhinged Charge: if Mauhúr wins he re-rolls failed To Wound rolls', async ({ app }) => {
    const { page } = app;
    await place(page, [[MAUHUR, 0, 9], [CAP, 0, 10]]);
    await noMight(page, MAUHUR, CAP);
    await page.evaluate(id => { ENGINE.G.models[id].F = 0; }, CAP);
    await page.evaluate(id => { ENGINE.G.models[id].st.charged = 1; }, MAUHUR);
    // Captain 1 1; Mauhúr 6 6 6 (5 5 5). Strikes S5 vs D7 need 5: 1 re-rolled 6, 1 re-rolled 6: both Wounds slay the Captain
    await dice(page, 1, 1, 6, 6, 6, 1, 6, 1, 6);
    await fight(page, async p => { await p.locator(`#box input[name="unh${MAUHUR}"]`).check(); });
    expect(await alive(page, CAP)).toBe(false);
    expect(await diceLeft(page)).toBe(0);
  });

  test('the Uruk-hai war drum: At the Double for Uruk-hai within 12", without Might', async ({ app }) => {
    const { page } = app;
    await place(page, [[DRUMMER, 0, -10], [SCOUT, 8, -10], [MAUHUR, -10, -10]]);
    const r = await page.evaluate(async ({ d, s, m }) => { const G = ENGINE.G; G.active = 'evil'; G.models[d].st.drum = G.models[d].fx.hmarch = 1; await ENGINE.beginActivation(G.models[d]); return [G.models[s].st.atDouble, G.models[m].st.atDouble, ENGINE.moveBudget(G.models[s])]; }, { d: DRUMMER, s: SCOUT, m: MAUHUR });
    expect(r).toEqual([DRUMMER, DRUMMER, 11]);
  });
});

test.describe('Uglúk’s Scouts', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: US }); });

  test('“Their pace has quickened”: Uruk-hai move 8" through woods, Orcs do not', async ({ app }) => {
    const r = await app.page.evaluate(ids => ids.map(i => { const m = ENGINE.G.models[i]; return [ENGINE.S(m).mv, !!ENGINE.flag(m, 'woodland')]; }), [UGLUK, U_SCOUT, U_DRUM, GRISH, ORC]);
    expect(r).toEqual([[8, true], [8, true], [8, true], [6, false], [6, false]]);
  });

  test('the break point stays at 50%', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, ev = G.models.filter(m => m.side === 'evil'); G.sides.evil.start = 5;
      ev.forEach(m => { m.alive = 1; }); ev.slice(0, 3).forEach(m => { m.alive = 0; });
      return ENGINE.brokenNow('evil');
    });
    expect(r).toBe(true);
  });

  test('Animosity: +1 To Wound with an Uruk-hai and an Orc in the same fight', async ({ app }) => {
    const { page } = app;
    await place(page, [[WMT, 0, 10], [U_SCOUT, -.8, 9.4], [ORC, .8, 9.4], [WMT2, 10, 10], [ORC2, 10, 9]]);
    const r = await page.evaluate(({ s, o, o2 }) => { const G = ENGINE.G; ENGINE.pairCombats(); const f = id => G.fights.find(x => x.evil.includes(id)); return [ENGINE.animosity(G.models[s], f(s)), ENGINE.animosity(G.models[o], f(o)), ENGINE.animosity(G.models[o2], f(o2))]; }, { s: U_SCOUT, o: ORC, o2: ORC2 });
    expect(r).toEqual([1, 1, 0]);
  });

  test('Animosity in a fight: the Uruk-hai wounds a D6 Warrior on a 4 instead of a 5', async ({ app }) => {
    const { page } = app;
    await place(page, [[WMT, 0, 10], [U_SCOUT, -.8, 9.4], [ORC, .8, 9.4]]);
    // Duel: Warrior 1, Evil 6 6. Strikes 4 and 4: the Orc (S3 vs D6) needs 6, 5 with Animosity; the Scout (S4) needs 5, 4 with Animosity
    await dice(page, 1, 6, 6, 4, 4);
    await fight(page);
    expect(await alive(page, WMT)).toBe(false);
  });

  test('“Looks like meat’s back on the menu, boys!”: an Orc Warrior slain, Uruk-hai within 6" Fearless and +1 To Wound', async ({ app }) => {
    const { page } = app;
    await place(page, [[UGLUK, 0, -10], [ORC, 1.5, -10], [U_SCOUT, 4, -10], [U_SCOUT2, 12, -10]]);
    await page.evaluate(() => { ENGINE.G.active = 'evil'; });
    const go = page.evaluate(id => ENGINE.beginActivation(ENGINE.G.models[id]), UGLUK);
    await page.locator('#box button[data-v="meat"]').click();
    await go;
    const r = await page.evaluate(({ o, s, s2, u }) => { const G = ENGINE.G; return { orc: G.models[o].alive, near: G.models[s].fx.meat, far: !!G.models[s2].fx.meat, fearless: ENGINE.courageAuto(G.models[s], 'test'), mod: ENGINE.scoutsMod(G.models[s], null), ugluk: G.models[u].fx.meat }; }, { o: ORC, s: U_SCOUT, s2: U_SCOUT2, u: UGLUK });
    expect(r).toEqual({ orc: 0, near: 1, far: false, fearless: 'Fearless (meat’s back on the menu)', mod: 1, ugluk: 1 });
  });

  test('no Orc Warrior within 2": Uglúk is not asked', async ({ app }) => {
    const { page } = app;
    await place(page, [[UGLUK, 0, -10], [ORC, 4, -10]]);
    const ok = await page.evaluate(id => { ENGINE.G.active = 'evil'; return ENGINE.beginActivation(ENGINE.G.models[id]); }, UGLUK);
    expect(ok).toBe(true);
    expect(await alive(page, ORC)).toBe(true);
  });

  test('Head Taker: in a Broken army Uglúk slays a Warrior, passes and calls a 12" Stand Fast for everyone', async ({ app }) => {
    const { page } = app;
    await place(page, [[UGLUK, 0, -10], [U_SCOUT, 1.5, -10]]);
    await page.evaluate(() => { ENGINE.G.active = 'evil'; ENGINE.G.sides.evil.broken = 1; });
    const go = page.evaluate(id => ENGINE.beginActivation(ENGINE.G.models[id]), UGLUK);
    await page.locator('#box button[data-v="head"]').click();
    expect(await go).toBe(true);
    const r = await page.evaluate(({ s, u }) => ({ scout: ENGINE.G.models[s].alive, sf: ENGINE.G.standFast.find(x => x.id === u) }), { s: U_SCOUT, u: UGLUK });
    expect(r.scout).toBe(0);
    expect(r.sf).toMatchObject({ r: 12, heroes: true });
    expect(await diceLeft(page)).toBe(0);
  });

  test('“Let’s put a maggot hole in your belly”: alone, Grishnákh knocks his foe Prone on a 4+', async ({ app }) => {
    const { page } = app;
    await place(page, [[GRISH, 0, 9], [CAP, 0, 10]]);
    await noMight(page, GRISH, CAP);
    await page.evaluate(id => { ENGINE.G.models[id].F = 0; }, CAP);
    // Duel: Captain 1 1; Grishnákh 6 1. Maggot hole 4: Prone, so 2 Attacks make 4 Strikes, S4 vs D6 need 5: 1 1 1 1
    await dice(page, 1, 1, 6, 1, 4, 1, 1, 1, 1);
    const log = await fight(page);
    expect(log).toContain('knocks Captain of Minas Tirith to the ground');
    expect(await page.evaluate(id => ENGINE.G.models[id].prone, CAP)).toBe(1);
    expect(await diceLeft(page)).toBe(0);
  });

  test('no maggot hole when a friend fights alongside Grishnákh', async ({ app }) => {
    const { page } = app;
    await place(page, [[CAP, 0, 10], [GRISH, -.8, 9.4], [ORC, .8, 9.4]]);
    await noMight(page, GRISH, CAP);
    await page.evaluate(id => { ENGINE.G.models[id].F = 0; }, CAP);
    await dice(page, 1, 1, 6, 1, 1, 1, 1, 1);                // Duel won; three Strikes that fail, no 4+ roll for the maggot hole
    const log = await fight(page);
    expect(log).not.toContain('to the ground');
    expect(await page.evaluate(id => ENGINE.G.models[id].prone, CAP)).toBe(0);
  });

  test('Cunning Mind: moving At the Double with Uglúk’s Heroic March gives Snaga back a Might point on a 5+', async ({ app }) => {
    const { page } = app;
    await place(page, [[UGLUK, 0, -10], [SNAGA, 3, -10]]);
    await page.evaluate(({ u, s }) => { const G = ENGINE.G; G.active = 'evil'; G.models[u].fx.hmarch = 1; G.models[s].M = 1; }, { u: UGLUK, s: SNAGA });
    await page.evaluate(id => ENGINE.beginActivation(ENGINE.G.models[id]), UGLUK);
    await page.evaluate(id => ENGINE.finishActivation(ENGINE.G.models[id]), UGLUK);
    await dice(page, 5);
    const r = await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.beginActivation(m); return { M: m.M, at: m.st.atDouble }; }, SNAGA);
    expect(r).toEqual({ M: 2, at: UGLUK });
    expect(await diceLeft(page)).toBe(0);
  });

  test('Cunning Mind: Snaga may ignore the Heroic March and charge', async ({ app }) => {
    const { page } = app;
    await place(page, [[UGLUK, 0, -10], [SNAGA, 3, -10], [WMT, 3, -6]]);
    await page.evaluate(({ u }) => { const G = ENGINE.G; G.active = 'evil'; G.models[u].fx.hmarch = 1; }, { u: UGLUK });
    await page.evaluate(id => ENGINE.beginActivation(ENGINE.G.models[id]), UGLUK);
    await page.evaluate(id => ENGINE.finishActivation(ENGINE.G.models[id]), UGLUK);
    const r = await page.evaluate(async ({ s, w }) => { const G = ENGINE.G; await ENGINE.doCharge(G.models[s], G.models[w], true); return ENGINE.touching(G.models[s], G.models[w]); }, { s: SNAGA, w: WMT });
    expect(r).toBe(true);
  });

  test('“Get a fire going”: the chosen objective makes friends within 3" count double while Uglúk lives', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: US, scenario: 'domination' });
    const r = await page.evaluate(async ({ u, s, o }) => {
      const G = ENGINE.G, ob = G.obj[0], ug = G.models[u];
      G.active = 'evil'; ug.x = ob.x; ug.z = ob.z - ob.r - ug.r; G.models[s].x = ob.x + 2; G.models[s].z = ob.z; G.models[o].x = ob.x - 3; G.models[o].z = ob.z + 1; G.ver++;   // the Orc stays more than 2" from Uglúk
      const can = !!ENGINE.fireOK(ug); await ENGINE.getFire(ug);
      const before = [ENGINE.dominance(G.models[s]), ENGINE.dominance(G.models[o])], again = !!ENGINE.fireOK(ug);
      ENGINE.kill(ug); const after = ENGINE.dominance(G.models[s]);
      return { can, before, again, after };
    }, { u: UGLUK, s: U_SCOUT, o: ORC });
    expect(r).toEqual({ can: true, before: [2, 2], again: false, after: 1 });
  });

  test('“Get a fire going” only in a scenario with objectives', async ({ app }) => {
    const r = await app.page.evaluate(u => { const G = ENGINE.G; G.active = 'evil'; return !!ENGINE.fireOK(G.models[u]); }, UGLUK);
    expect(r).toBe(false);
  });

  test('Uglúk’s whip is a throwing weapon (2", S1)', async ({ app }) => {
    const r = await app.page.evaluate(u => { const m = ENGINE.G.models[u]; return [m.gear.missile, MISSILES.whip.r, MISSILES.whip.s, !!MISSILES.whip.thrown]; }, UGLUK);
    expect(r).toEqual(['whip', 2, 1, true]);
  });
});
