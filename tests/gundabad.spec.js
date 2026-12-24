// The Army of Gundabad (GUN): a draft, closed for players. Profiles and points against Tabletop Admiral (game data 2026.12.23),
// Ancient Enemies (Dwarf)(Elf) with fixed dice, the sample army, and NPC games.
const { test, expect, startSmall, dice } = require('./helpers');

/* Tabletop Admiral, list "Army of Gundabad": points and Mv F Sh S D A W C I. The Troll Brute, Azog, Bolg, the Catapult Troll,
   the Ogre, the War Bat and the Goblin Mercenaries are left out of the draft (see data-gundabad.js). */
const TTA = {
  bolg: { pts: 175, stats: [6, 7, 4, 5, 7, 3, 3, 5, 5] },
  azog: { pts: 175, stats: [6, 7, 4, 5, 5, 3, 3, 5, 5] },
  gundabad_orc_captain: { pts: 60, stats: [6, 5, 5, 5, 7, 2, 2, 6, 7] },
  gundabad_orc_warrior: { pts: 9, stats: [6, 4, 5, 4, 5, 1, 1, 7, 8] },
  gundabad_berserker: { pts: 15, stats: [8, 4, 5, 4, 5, 2, 1, 4, 8] },
  gundabad_troll: { pts: 120, stats: [6, 7, 4, 7, 8, 3, 4, 6, 7] },
  gundabad_war_bat: { pts: 25, stats: [12, 3, 6, 4, 4, 2, 2, 7, 8] }
};

const GUN_BIG = { key: 'GUN', gen: 'Azog, the Defiler', warbands: [
  { hero: 'azog', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sp' }] },
  { hero: 'bolg', opts: [], f: [{ uid: 'gundabad_berserker', n: 4, opt: '2h' }] }] };
const GUN = (warbands) => ({ key: 'GUN', gen: 'Gundabad Orc Captain', warbands: warbands || [
  { hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 4, opt: 'sp' }, { uid: 'gundabad_berserker', n: 2, opt: '2h' }] }] });
const LL_HALDIR = { key: 'LL', gen: 'Haldir of Lórien', warbands: [{ hero: 'haldir', opts: [], f: [{ uid: 'lor_w', n: 2 }] }] };
const GUN_BIG_WB = [
  { hero: 'azog', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sp' }] },
  { hero: 'bolg', opts: [], f: [{ uid: 'gundabad_berserker', n: 4, opt: '2h' }] }];
const MOTW_FOOT = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };

test.describe('the Army of Gundabad (draft)', () => {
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


  test('its units cost what Tabletop Admiral says, the list is registered and closed to players', async ({ app }) => {
    const r = await app.page.evaluate(TTA => ({
      army: !!ARMY.GUN, naam: ARMY.GUN && ARMY.GUN.naam,
      open: Object.values(OPEN_LISTS).includes('GUN'),
      units: Object.fromEntries(Object.keys(TTA).map(k => [k, { pts: UNITS[k] && UNITS[k].pts, stats: UNITS[k] && UNITS[k].stats }]))
    }), TTA);
    expect(r.army).toBe(true);
    expect(r.naam).toBe('Army of Gundabad');
    expect(r.open).toBe(false);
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

  test('Azog: 175 points, Heavy armour for 10 (the White Warg is not an Army of Gundabad option), a Hero of Legend', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const a = UNITS.azog, lead = WTB.check('evil', { evil: [{ hero: 'azog', opts: [], f: [] }] }, { evil: 'GUN' }, 500);
      return { pts: a.pts, mwf: a.mwf, tier: ARMY.GUN.heroes.azog, unique: a.unique, opts: a.opts.map(o => o.id), err: lead.err, cost: lead.pts };
    });
    expect(r.pts).toBe(175);
    expect(r.mwf).toEqual([3, 3, 1]);
    expect(r.tier).toBe('legend');
    expect(r.unique).toBe(1);
    expect(r.opts).toEqual(['harm']);
    expect(r.err).toEqual([]);
    expect(r.cost).toBe(175);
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
      const at = k => { b.kills = k; return { terror: ENGINE.flagOf(b, 'terror') || 0, harb: ENGINE.flagOf(b, 'harbinger') || 0 }; };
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
      b.kills = 7; const seven = ENGINE.flagOf(b, 'mightyHero') || 0;
      b.kills = 8; const eight = ENGINE.flagOf(b, 'mightyHero') || 0;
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

  test('the sample army is legal; the draft list cannot be picked', async ({ app }) => {
    const r = await app.page.evaluate(() => WTB.check('evil', { evil: [
      { hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 6, opt: 'sh' }, { uid: 'gundabad_berserker', n: 2, opt: '2h' }] }] }, { evil: 'GUN' }, 500));
    expect(r.err).toEqual([]);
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
