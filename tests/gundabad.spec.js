// The Army of Gundabad (GUN): open for players. Profiles and points against Tabletop Admiral (game data 2026.12.23),
// Ancient Enemies (Dwarf)(Elf) with fixed dice, the sample army, and NPC games.
const { test, expect, startSmall, dice } = require('./helpers');

/* Tabletop Admiral, list "Army of Gundabad": points and Mv F Sh S D A W C I. Not in the list: the Catapult Troll, the Ogre
   and the Goblin Mercenaries (see data-gundabad.js). */
const TTA = {
  bolg: { pts: 175, stats: [6, 7, 4, 5, 7, 3, 3, 5, 5] },
  azog: { pts: 175, stats: [6, 7, 4, 5, 5, 3, 3, 5, 5] },
  gundabad_orc_captain: { pts: 60, stats: [6, 5, 5, 5, 7, 2, 2, 6, 7] },
  gundabad_orc_warrior: { pts: 9, stats: [6, 4, 5, 4, 5, 1, 1, 7, 8] },
  gundabad_berserker: { pts: 15, stats: [8, 4, 5, 4, 5, 2, 1, 4, 8] },
  gundabad_troll: { pts: 120, stats: [6, 7, 4, 7, 8, 3, 4, 6, 7] },
  gundabad_war_bat: { pts: 25, stats: [12, 3, 6, 4, 4, 2, 2, 7, 8] },
  troll_brute: { pts: 120, stats: [6, 5, 5, 5, 6, 2, 2, 6, 7] },
  gund_brute: { pts: 0, stats: [6, 5, 6, 7, 6, 3, 4, 6, 9] }
};

const GUN_BIG = { key: 'GUN', gen: 'Azog, the Defiler', warbands: [
  { hero: 'azog', opts: ['harm'], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sp' }] },
  { hero: 'bolg', opts: [], f: [{ uid: 'gundabad_berserker', n: 4, opt: '2h' }] }] };
const GUN = (warbands) => ({ key: 'GUN', gen: 'Gundabad Orc Captain', warbands: warbands || [
  { hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 4, opt: 'sp' }, { uid: 'gundabad_berserker', n: 2, opt: '2h' }] }] });
const LL_HALDIR = { key: 'LL', gen: 'Haldir of Lórien', warbands: [{ hero: 'haldir', opts: [], f: [{ uid: 'lor_w', n: 2 }] }] };
const GUN_BIG_WB = [
  { hero: 'azog', opts: ['harm'], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sp' }] },
  { hero: 'bolg', opts: [], f: [{ uid: 'gundabad_berserker', n: 4, opt: '2h' }] }];
const MOTW_FOOT = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };

test.describe('the Army of Gundabad', () => {
  test('War Bat: Piercing Talons adds +1 To Wound only in a turn it Charges; Pluck knocks a 25mm enemy it moved over Prone on a 4+', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [{ hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_war_bat', n: 2 }] }] } } });
    const ids = await page.evaluate(() => {
      const G = ENGINE.G;
      return { bat: G.models.find(m => m.side === 'evil' && m.uid === 'gundabad_war_bat').id, foe: G.models.find(m => m.side === 'good' && m.uid === 'w_mt').id };
    });
    await page.evaluate(({ bat, foe }) => {
      const G = ENGINE.G, b = G.models[bat], f = G.models[foe];
      b.x = 0; b.z = 10; f.x = 0; f.z = 13; ENGINE.refigure(b); ENGINE.refigure(f); G.ver++;
    }, ids);
    // Piercing Talons: a Strike made in the turn of a charge gets +1 To Wound; the same Strike without a charge does not
    const mods = await page.evaluate(({ bat, foe }) => {
      const G = ENGINE.G, b = G.models[bat], f = G.models[foe], out = [];
      window.__wounds = [];
      b.st = { charged: 1 }; ENGINE.woundRoll({ src: b, str: 4, tgt: f, strike: 1, part: 'rider', noMight: 1, groups: [], label: 'x' });
      b.st = {}; ENGINE.woundRoll({ src: b, str: 4, tgt: f, strike: 1, part: 'rider', noMight: 1, groups: [], label: 'y' });
      return window.__wounds.map(w => w.mod);
    }, ids);
    expect(mods).toEqual([1, 0]);
    // Pluck: the bat moves from (0,10) to (0,16) over the enemy at (0,13); a 4 knocks it Prone
    await dice(page, 4);
    const pr = await page.evaluate(({ bat, foe }) => {
      const G = ENGINE.G, b = G.models[bat], f = G.models[foe];
      const groups = [];
      f.alive = true; f.prone = 0; f.x = 0; f.z = 13; G.ver++;   // the Strikes above may have slain it; Pluck needs a live model
      return ENGINE.pluck(b, { id: -1, alive: true, side: 'evil', x: 0, z: 16, r: 0.5 }, [[0, 10], [0, 16]], groups).then(() => ({ prone: !!f.prone }));
    }, ids);
    expect(pr.prone).toBe(true);
    expect(app.errors).toEqual([]);
  });


  test('its units cost what Tabletop Admiral says, the list is registered and open to players', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.GUN, naam: ARMY.GUN && ARMY.GUN.naam,
      open: Object.values(OPEN_LISTS).includes('GUN'),
      units: Object.fromEntries(Object.keys(TTA).map(k => [k, { pts: UNITS[k] && UNITS[k].pts, stats: UNITS[k] && UNITS[k].stats }]))
    }), TTA);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Army of Gundabad');
    expect(r.open).toBe(true);
    for (const k of Object.keys(TTA)) expect(r.units[k], k).toEqual(TTA[k]);
  });

  test('Ancient Enemies (Dwarf)(Elf): the Orc Captain has both races as Ancient Enemies, and an Elf is one of them', async ({ app }) => {
    await startSmall(app.page, { sides: { good: LL_HALDIR, evil: GUN() } });
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, src = G.models.find(m => m.side === 'evil' && m.uid === 'gundabad_orc_captain');
      const elf = G.models.find(m => m.side === 'good' && m.uid === 'lor_w');
      // the same test as the strike in game.js: any listed race the target has
      const ancient = t => [].concat(ENGINE.flagOf(src, 'ancientEnemies') || []).some(k => ENGINE.kwHas(t, k));
      return { flag: ENGINE.flagOf(src, 'ancientEnemies'), elf: ancient(elf) };
    });
    expect(r.flag).toEqual(['Dwarf', 'Elf']);
    expect(r.elf).toBe(true);
    expect(app.errors).toEqual([]);
  });

  test('Azog: 175 points, Heavy Armour (10) is required, the Stone Flail (15) is a choice, the White Warg is not in this list', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const a = UNITS.azog, lead = WTB.check('evil', { evil: [{ hero: 'azog', opts: ['harm', 'flail'], f: [] }] }, { evil: 'GUN' }, 500), bare = WTB.check('evil', { evil: [{ hero: 'azog', opts: [], f: [] }] }, { evil: 'GUN' }, 500);
      return { pts: a.pts, mwf: a.mwf, tier: ARMY.GUN.heroes.azog, unique: a.unique, opts: a.opts.filter(o => !o.onlyIn || o.onlyIn.includes('GUN')).map(o => o.id), err: lead.err, cost: lead.pts, bare: bare.err };
    });
    expect(r.pts).toBe(175);
    expect(r.mwf).toEqual([3, 3, 1]);
    expect(r.tier).toBe('legend');
    expect(r.unique).toBe(1);
    expect(r.opts).toEqual(['harm', 'flail']);
    expect(r.bare.join(' ')).toContain('must take the Heavy armour');
    expect(r.err).toEqual([]);
    expect(r.cost).toBe(200);
  });

  test('Bolg: 175 points, a Hero of Valour with Ancient Enemies (Dwarf)(Elf) and Burly', async ({ app }) => {
    const r = await app.page.evaluate(() => ({ pts: UNITS.bolg.pts, tier: ARMY.GUN.heroes.bolg, flag: ENGINE.flagOf({ uid: 'bolg', side: 'evil', id: -1 }, 'ancientEnemies') }));
    expect(r.pts).toBe(175);
    expect(r.tier).toBe('valour');
    expect(r.flag).toEqual(['Dwarf', 'Elf']);
  });

  test('The Bringer of Death: Bolg is Terror after two kills and Harbinger of Evil (12") after five; Commander of Legions gives a General Azog or Bolg Master of Battle (5+)', async ({ app }) => {
    await startSmall(app.page, { sides: { good: LL_HALDIR, evil: { key: 'GUN', gen: 'Bolg, Spawn of Azog', warbands: [{ hero: 'bolg', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 2, opt: 'sp' }] }] } } });
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, b = G.models.find(m => m.side === 'evil' && m.uid === 'bolg');
      const at = k => { b.deathN = k; return { terror: ENGINE.flagOf(b, 'terror') || 0, harb: ENGINE.flagOf(b, 'harbinger') || 0 }; };
      const none = at(1), two = at(2), five = at(5);
      const mob = (general) => { b.general = general; return ENGINE.flagOf(b, 'masterBattle') || 0; };
      return { none, two, five, generalMob: mob(true), notGeneralMob: mob(false) };
    });
    expect(r.none).toEqual({ terror: 0, harb: 0 });
    expect(r.two.terror).toBe(1);
    expect(r.two.harb).toBe(0);
    expect(r.five.harb).toBe(12);
    expect(r.generalMob).toBe(5);
    expect(r.notGeneralMob).toBe(0);
  });

  test('the sample army with Azog and Bolg is legal and at most 500 points', async ({ app }) => {
    const r = await app.page.evaluate(wbs => WTB.check('evil', { evil: wbs }, { evil: 'GUN' }, 500), GUN_BIG_WB);
    expect(r.err).toEqual([]);
    expect(r.pts).toBeLessThanOrEqual(500);
  });

  test('Mighty Hero from eight kills (Bolg); I am the Master: a natural 3+ wounds (the choice is passed in)', async ({ app }) => {
    await startSmall(app.page, { sides: { good: LL_HALDIR, evil: { key: 'GUN', gen: 'Bolg, Spawn of Azog', warbands: [{ hero: 'bolg', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 2, opt: 'sp' }] }] } } });
    const k = await app.page.evaluate(() => {
      const G = ENGINE.G, b = G.models.find(m => m.side === 'evil' && m.uid === 'bolg');
      b.deathN = 7; const seven = ENGINE.flagOf(b, 'mightyHero') || 0;
      b.deathN = 8; const eight = ENGINE.flagOf(b, 'mightyHero') || 0;
      return { seven, eight };
    });
    expect(k).toEqual({ seven: 0, eight: 1 });
    const ids = await app.page.evaluate(() => {
      const G = ENGINE.G;
      // a Warrior strikes, so no Might prompt opens for a Hero; the option is passed in directly
      const az = G.models.find(m => m.side === 'evil' && m.uid === 'gundabad_orc_warrior'), w = G.models.find(m => m.side === 'good' && m.uid === 'lor_w');
      return { src: az.id, tgt: w.id };
    });
    const run = async (master) => {
      await dice(app.page, 3);
      return app.page.evaluate(async ([s, t, master]) => {
        const G = ENGINE.G, groups = [];
        const ok = await ENGINE.woundRoll({ src: G.models[s], tgt: G.models[t], str: 2, strike: 1, groups, label: 'test', iAmTheMaster: master });
        return ok;
      }, [ids.src, ids.tgt, master]);
    };
    expect(await run(true)).toBe(true);
    expect(await run(false)).toBe(false);
    expect(app.errors).toEqual([]);
  });

  test('Chittering Hordes: a Goblin supports a Goblin friend that is engaged, but not an engaged Orc Warrior', async ({ app }) => {
    const { page } = app;
    // a test-only army holding a Goblin Mercenary Captain, two Goblin Mercenaries and an Orc Warrior
    await page.evaluate(() => { ARMY.GOBTEST = { naam: 'Goblin test', side: 'evil', heroes: { goblin_merc_captain: 'fortitude' }, warriors: ['goblin_merc', 'orc_w'], regels: [] }; });
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
      evil: { key: 'GOBTEST', gen: 'Goblin Mercenary Captain', warbands: [{ hero: 'goblin_merc_captain', opts: [], f: [{ uid: 'goblin_merc', n: 2 }, { uid: 'orc_w', n: 1 }] }] } } });
    const ids = await page.evaluate(() => {
      const G = ENGINE.G, ev = G.models.filter(m => m.side === 'evil');
      return { goblins: ev.filter(m => m.uid === 'goblin_merc').map(m => m.id), orc: ev.find(m => m.uid === 'orc_w').id,
        enemy: G.models.find(m => m.side !== 'evil').id };
    });
    const place = (id, x, z, gear = {}) => page.evaluate(({ id, x, z, gear }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; Object.assign(m.gear, gear); ENGINE.refigure(m); ENGINE.G.ver++; }, { id, x, z, gear });
    const [g1, g2] = ids.goblins;
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'move'; G.active = 'evil'; G.priority = 'evil'; G.ver++; });
    // Goblin g1 is engaged by the enemy; g2 stands just behind it and may Support it
    await place(g1, 0, 10); await place(ids.enemy, 0, 9); await place(g2, 0.5, 13);
    await page.evaluate(({ S, F }) => ENGINE.doSupport(ENGINE.G.models[S], ENGINE.G.models[F], true), { S: g2, F: g1 });
    expect(await page.evaluate(id => ENGINE.G.models[id].st.supports || null, g2)).toBe(g1);
    // the Orc Warrior is engaged by the enemy instead; g2 may not Support it
    await place(ids.orc, 4, 10); await place(ids.enemy, 4, 9); await place(g2, 4.5, 13);
    await page.evaluate(id => { const G = ENGINE.G; G.models[id].st = {}; G.phase = 'move'; G.active = 'evil'; G.ver++; }, g2);
    await page.evaluate(({ S, F }) => ENGINE.doSupport(ENGINE.G.models[S], ENGINE.G.models[F], true), { S: g2, F: ids.orc });
    expect(await page.evaluate(id => ENGINE.G.models[id].st.supports || null, g2)).toBe(null);
    expect(app.errors).toEqual([]);
  });

  test('the sample army is legal', async ({ app }) => {
    const r = await app.page.evaluate(() => WTB.check('evil', { evil: [
      { hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sh' }, { uid: 'gundabad_berserker', n: 2, opt: '2h' }] }] }, { evil: 'GUN' }, 500));
    expect(r.err).toEqual([]);
  });
});

/* Wargear and army rules, each against the Tabletop Admiral text (2026-12-25). */
test.describe('Gundabad wargear and army rules', () => {
  const ARMY_WB = { key: 'GUN', gen: 'Azog, the Defiler', warbands: [
    { hero: 'azog', opts: ['harm', 'flail'], f: [{ uid: 'gundabad_troll', n: 1, opt: 'club' }, { uid: 'gundabad_troll', n: 1, opt: 'scythe' }, { uid: 'gundabad_berserker', n: 1, opt: '' }] },
    { hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 2, opt: 'sp' }] }] };
  const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
  const begin = page => startSmall(page, { sides: { good: MEN, evil: ARMY_WB } });

  test('profiles with wargear: Azog D7, the Scythe Troll 4 Attacks, the Captain can Shield, the Berserker needs no weapon option', async ({ app }) => {
    const { page } = app; await begin(page);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, by = (u, f = () => true) => G.models.find(m => m.uid === u && f(m)), S = ENGINE.S;
      const az = by('azog'), club = by('gundabad_troll', m => m.gear.club), scy = by('gundabad_troll', m => m.gear.scythe);
      const out = { d: S(az).d, club: S(club).a, scythe: S(scy).a, cap: ENGINE.hasShield(by('gundabad_orc_captain')), capD: S(by('gundabad_orc_captain')).d, bers: !!by('gundabad_berserker').gear.twoH, f: S(az).f };
      az.fx.hstrike = 3; out.strike = S(az).f; az.st.flail = 1; out.flail = S(az).f;
      return out;
    });
    expect(r).toEqual({ d: 7, club: 3, scythe: 4, cap: true, capD: 7, bers: false, f: 7, strike: 10, flail: 6 });
  });

  test('The Bringer of Death counts each enemy slain in Combat once, and not outside Combat', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: { good: MEN, evil: { key: 'GUN', gen: 'Bolg, Spawn of Azog', warbands: [{ hero: 'bolg', opts: ['fellwarg'], f: [] }] } } });
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, b = G.models.find(m => m.uid === 'bolg'), men = G.models.filter(m => m.uid === 'w_mt'), out = [];
      G.phase = 'shoot'; await ENGINE.wound(men[0], 'rider', b, []); out.push(!!ENGINE.flag(b, 'terror'));
      G.phase = 'fight'; await ENGINE.wound(men[1], 'rider', b, []); out.push(!!ENGINE.flag(b, 'terror'));
      await ENGINE.wound(men[2], 'rider', b, []); out.push(!!ENGINE.flag(b, 'terror'));
      return { out, dead: men.slice(0, 3).every(m => !m.alive), fell: !!ENGINE.flag(b, 'fellSight') };
    });
    expect(r).toEqual({ out: [false, false, true], dead: true, fell: true });
  });

  test('Crushing Club and Stone Flail: a Wound counts double (Mighty Blow)', async ({ app }) => {
    const { page } = app; await begin(page);
    await dice(page, 6, 6, 6);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, c = G.models.find(m => m.uid === 'cap_mt'), t = G.models.find(m => m.uid === 'gundabad_troll' && m.gear.club);
      c.w = 3; c.F = 0; c.M = 0; G.phase = 'fight';
      await ENGINE.woundRoll({ src: t, str: 7, tgt: c, strike: 1, mighty: true, groups: [], label: 'x' });
      const a = c.w; c.w = 3; await ENGINE.woundRoll({ src: t, str: 7, tgt: c, strike: 1, groups: [], label: 'x' });
      return [a, c.w];
    });
    expect(r).toEqual([1, 2]);
  });

  test('a whole Combat: a man struck by the Crushing Club and not slain is knocked Prone', async ({ app }) => {
    const { page, errors } = app; await begin(page);
    await page.evaluate(() => { ENGINE.G.ctrl = { good: 'ai', evil: 'human' }; });
    const r = await page.evaluate(async () => {
      const G = ENGINE.G; for (const m of G.models) { m.x = 500 + m.id * 9; m.z = 500; }
      const c = G.models.find(m => m.uid === 'cap_mt'), t = G.models.find(m => m.uid === 'gundabad_troll' && m.gear.club);
      t.x = 0; t.z = 0; c.x = 0; c.z = t.r + c.r + .01; c.w = 40; c.F = 0; c.M = 0; G.phase = 'fight'; G.priority = 'evil'; G.ver++;
      ENGINE.pairCombats(); const f = G.fights.find(f => f.evil.includes(t.id));
      window.WT_TEST_DICE = Array(200).fill(6);   // the Troll wins on Fight, every Strike wounds, every 3+ succeeds
      const p = ENGINE.openCombat(f); const box = setInterval(() => { const b = document.querySelector('#modal:not([hidden]) button.seal'); if (b) b.click(); }, 50);
      await Promise.race([p, new Promise(r => setTimeout(r, 8000))]); clearInterval(box); window.WT_TEST_DICE = null;
      return { lost: 40 - c.w, prone: !!c.prone, left: t.st.struck };
    });
    expect(r.lost).toBeGreaterThanOrEqual(6);   // three Strikes, two Wounds each
    expect(r.prone).toBe(true);
    expect(r.left).toBe(null);
    expect(errors).toEqual([]);
  });

  test('The Horn of Gorgoroth: once per game, +2 and -2 Courage this turn, and only while the General lives', async ({ app }) => {
    const { page } = app; await begin(page);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, o = G.models.find(m => m.uid === 'gundabad_orc_warrior'), w = G.models.find(m => m.uid === 'w_mt'), az = G.models.find(m => m.uid === 'azog'), sd = G.sides.evil, cb = () => [ENGINE.courageBonus(o, 'x'), ENGINE.courageBonus(w, 'x')];
      G.ctrl.evil = 'ai'; const base = cb();
      G.turn = 6; az.alive = 0; await ENGINE.hornOfGorgoroth(); const dead = sd.hornG || 0;
      az.alive = 1; await ENGINE.hornOfGorgoroth(); const on = cb(), first = sd.hornG;
      G.turn = 7; await ENGINE.hornOfGorgoroth();
      return { general: G.models[sd.general].uid, base, dead, on, first, again: sd.hornG, off: cb() };
    });
    expect(r).toEqual({ general: 'azog', base: [0, 0], dead: 0, on: [2, -2], first: 6, again: 6, off: [0, 0] });
  });

  test('Raise the Banners: never the same one twice in a row; banner, free March and Angmar', async ({ app }) => {
    const { page } = app; await begin(page);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, sd = G.sides.evil, o = G.models.find(m => m.uid === 'gundabad_orc_warrior'), b = G.models.find(m => m.uid === 'gundabad_berserker'), w = G.models.find(m => m.uid === 'w_mt'), cap = G.models.find(m => m.uid === 'gundabad_orc_captain'), out = {};
      G.ctrl.evil = 'ai'; const seen = []; for (let t = 2; t < 7; t++) { G.turn = t; await ENGINE.raiseTheBanners(); seen.push(sd.raised.k); }
      out.repeat = seen.some((k, i) => i && k === seen[i - 1]);
      const f = { good: [w.id], evil: [o.id], sup: { good: [], evil: [] } }, up = k => { sd.raised = { k, turn: G.turn }; };
      G.phase = 'fight'; up('angmar'); out.no = !!ENGINE.bannerFor(f, 'evil'); up('dolguldur'); out.yes = !!(ENGINE.bannerFor(f, 'evil') || new Set()).has(o.id);
      out.cost = [ENGINE.heroicCost(cap, 'Heroic March')]; up('gundabad'); out.cost.push(ENGINE.heroicCost(cap, 'Heroic March'), ENGINE.heroicCost(cap, 'Heroic Move'));
      up('angmar'); const hit = async (m, d) => { m.w = 1; m.alive = 1; window.WT_TEST_DICE = [d]; await ENGINE.wound(m, 'rider', w, []); return m.w; };
      out.orc6 = await hit(o, 6); out.orc5 = await hit(o, 5); out.b5 = await hit(b, 5); sd.raised = null; out.b5off = await hit(b, 5); window.WT_TEST_DICE = null;
      return out;
    });
    expect(r).toEqual({ repeat: false, no: false, yes: true, cost: [1, 0, 1], orc6: 1, orc5: 0, b5: 1, b5off: 0 });
  });
});

/* NPC games: Gundabad against the Men of the West and against Lothlórien (Elves), to the end without script errors. */
const RUNS = [
  ['MOTW', 'to_the_death'], ['MOTW', 'domination'], ['LL', 'destroy_supplies']
];
const BIG = process.env.GUN_BIG === '0' ? false : true;
for (const [opp, scenario] of RUNS) {
  test(`NPC game Gundabad vs ${opp}, ${scenario}`, async ({ app }) => {
    test.setTimeout(120000);
    const { page, errors } = app;
    const good = opp === 'MOTW' ? MOTW_FOOT : { key: 'LL', gen: 'Haldir of Lórien', warbands: [{ hero: 'haldir', opts: [], f: [{ uid: 'lor_w', n: 4 }] }] };
    const over = await page.evaluate(({ good, scenario, gun }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase))), 100000);
      window.startGame({ limit: 500, scenario, sides: { good, evil: gun }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { good, scenario, gun: BIG ? { key: 'GUN', gen: 'Azog, the Defiler', warbands: GUN_BIG_WB } : GUN() });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(errors).toEqual([]);
  });
}
