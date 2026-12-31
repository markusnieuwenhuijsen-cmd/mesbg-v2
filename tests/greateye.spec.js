// The armies of Mordor, part two: the Army of the Great Eye (AGE).
// Profiles, points, tiers and powers against Tabletop Admiral, the army's composition, and the new game systems it brings:
// War Beasts (the Great Beast of Gorgoroth), Siege Engines (the War Catapult and the Siege Bow) and the Great Eye Marker.
const { test, expect, startSmall, dice } = require('./helpers');

/* Tabletop Admiral, MESBG game data 2026.12.18 (Army of the Great Eye): points, Mv F Sh S D A W C I, Might/Will/Fate, Legacy, Heroic Tier, powers.
   Two known differences: TTA lists the two Drummers as warriors (War Table makes drummers Independent Heroes, as everywhere else),
   and it puts the Troll's war drum option on the Troll inside the Catapult entry (War Table: on the Catapult entry, same 25 points). */
const TTA = {"muzgur": {"pts": 70, "legacy": true, "stats": [6, 4, 4, 4, 5, 2, 2, 6, 6], "mwf": [2, 4, 1], "tier": "fortitude", "powers": [["Drain Courage", 12, 3], ["Wither", 12, 3], ["Transfix", 12, 4]], "kind": "h"}, "razgush": {"pts": 120, "legacy": true, "stats": [6, 6, 4, 4, 7, 3, 3, 5, 5], "mwf": [3, 3, 1], "tier": "valour", "kind": "h"}, "great_beast": {"pts": 175, "legacy": true, "tier": "fortitude", "kind": "h"}, "kardush": {"pts": 65, "legacy": true, "stats": [6, 3, 5, 3, 4, 1, 2, 7, 5], "mwf": [1, 3, 1], "tier": "fortitude", "powers": [["Flameburst", 6, 3], ["Fury (Mordor Orc)", "Self", 3]], "kind": "h"}, "bg_drummer": {"pts": 35, "legacy": true, "stats": [6, 4, 4, 5, 5, 1, 1, 6, 6], "kind": "w"}, "bg_cap": {"pts": 70, "legacy": true, "stats": [6, 5, 4, 5, 7, 2, 2, 6, 6], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "zagdush": {"pts": 60, "legacy": true, "stats": [6, 4, 4, 4, 5, 3, 2, 6, 7], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "goroth": {"pts": 85, "legacy": true, "stats": [6, 5, 5, 5, 6, 2, 2, 6, 6], "mwf": [2, 2, 2], "tier": "fortitude", "kind": "h"}, "knight_umbar": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 5], "mwf": [2, 12, 2], "tier": "valour", "powers": [["Compel", 12, 4], ["Drain Courage", 12, 4], ["Transfix", 12, 4], ["Black Dart", 6, 4], ["Enchant Blades", 12, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "betrayer": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 4], "mwf": [2, 14, 2], "tier": "valour", "powers": [["Compel", 12, 4], ["Drain Courage", 12, 4], ["Transfix", 12, 4], ["Black Dart", 6, 4], ["Panic Steed", 12, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "undying": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 4], "mwf": [2, 18, 0], "tier": "valour", "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Foil Magic", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "shadow_lord": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 5, 4], "mwf": [2, 14, 2], "tier": "valour", "powers": [["Compel", 12, 3], ["Fog of Disarray", "Self", 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "dark_marshal": {"pts": 130, "legacy": true, "stats": [6, 6, 4, 4, 8, 1, 1, 4, 4], "mwf": [2, 14, 2], "tier": "valour", "powers": [["Aura of Command", "Self", 3], ["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "dwimmerlaik": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 5], "mwf": [0, 16, 2], "tier": "valour", "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Curse", 12, 4], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "tainted": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 4], "mwf": [2, 14, 2], "tier": "valour", "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Wither", 12, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "khamul": {"pts": 130, "legacy": true, "stats": [6, 5, 4, 4, 8, 1, 1, 4, 5], "mwf": [2, 12, 2], "tier": "valour", "powers": [["Bladewrath", 12, 4], ["Compel", 12, 4], ["Transfix", 12, 4], ["Drain Courage", 12, 5], ["Black Dart", 6, 6], ["Instill Fear", "Self", 6]], "kind": "h"}, "bn_marshal": {"pts": 70, "legacy": false, "stats": [6, 5, 4, 4, 7, 2, 2, 5, 6], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "mordor_shaman": {"pts": 50, "legacy": false, "stats": [6, 3, 5, 3, 5, 1, 2, 7, 7], "mwf": [1, 3, 1], "tier": "minor", "powers": [["Fury (Mordor Orc)", "Self", 3], ["Curse", 12, 4], ["Transfix", 12, 5]], "kind": "h"}, "witchking": {"pts": 150, "legacy": false, "stats": [6, 6, 4, 4, 8, 3, 1, 4, 4], "mwf": [3, 18, 3], "tier": "legend", "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Enchant Blades", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 5], ["Your Staff is Broken", 12, 5]], "kind": "h"}, "gothmog": {"pts": 120, "legacy": false, "stats": [6, 5, 5, 4, 6, 2, 3, 5, 4], "mwf": [3, 3, 1], "tier": "valour", "kind": "h"}, "mouth": {"pts": 75, "legacy": false, "stats": [6, 5, 4, 4, 6, 2, 2, 5, 6], "mwf": [2, 4, 1], "tier": "valour", "powers": [["Drain Courage", 12, 3], ["Curse", 12, 4], ["Transfix", 12, 4]], "kind": "h"}, "shagrat": {"pts": 110, "legacy": false, "stats": [6, 6, 4, 5, 5, 3, 3, 5, 5], "mwf": [3, 3, 3], "tier": "fortitude", "kind": "h"}, "gorbag": {"pts": 60, "legacy": false, "stats": [6, 5, 5, 4, 5, 2, 2, 6, 5], "mwf": [3, 2, 1], "tier": "fortitude", "kind": "h"}, "morannon_cap": {"pts": 55, "legacy": false, "stats": [6, 4, 5, 5, 6, 2, 2, 7, 7], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "uruk_cap_m": {"pts": 55, "legacy": false, "stats": [6, 5, 4, 5, 5, 2, 2, 6, 6], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "wraith_c": {"pts": 120, "legacy": false, "stats": [6, 5, 4, 4, 8, 2, 1, 4, 4], "mwf": [2, 14, 2], "tier": "valour", "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]], "kind": "h"}, "mordor_cap": {"pts": 45, "legacy": false, "stats": [6, 4, 5, 4, 6, 2, 2, 7, 7], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "taskmaster": {"pts": 45, "legacy": false, "stats": [6, 4, 5, 4, 5, 2, 2, 7, 7], "mwf": [1, 1, 1], "tier": "fortitude", "kind": "h"}, "troll_chief": {"pts": 150, "legacy": false, "stats": [6, 8, 4, 7, 8, 3, 4, 6, 6], "mwf": [2, 1, 1], "tier": "fortitude", "kind": "h"}, "shelob": {"pts": 100, "legacy": false, "stats": [10, 7, 4, 7, 7, 1, 6, 6, 5], "mwf": [0, 6, 0], "tier": "independent", "kind": "h"}, "mordor_drummer": {"pts": 30, "legacy": false, "stats": [6, 3, 5, 4, 5, 1, 1, 7, 8], "kind": "w"}, "enforcer": {"pts": 55, "legacy": false, "stats": [6, 4, 5, 4, 6, 2, 2, 7, 6], "mwf": [1, 3, 1], "tier": "fortitude", "kind": "h"}, "guritz": {"pts": 65, "legacy": false, "stats": [6, 4, 5, 5, 6, 2, 2, 7, 6], "mwf": [2, 2, 1], "tier": "fortitude", "kind": "h"}, "catapult": {"pts": 150, "legacy": false, "tier": "minor", "kind": "h"}, "siege_bow": {"pts": 50, "legacy": false, "tier": "minor", "kind": "h"}, "bat_swarm": {"pts": 35, "legacy": false, "stats": [12, 1, 6, 3, 3, 2, 4, 8, 9], "kind": "w"}, "giant_spider": {"pts": 20, "legacy": false, "stats": [10, 2, 5, 5, 3, 2, 2, 7, 8], "kind": "w"}, "hunting_spider": {"pts": 20, "legacy": false, "stats": [10, 3, 6, 5, 3, 2, 2, 8, 8], "kind": "w"}, "fell_warg": {"pts": 8, "legacy": false, "stats": [10, 3, 6, 4, 4, 1, 1, 8, 7], "kind": "w"}, "orc_tracker": {"pts": 6, "legacy": true, "stats": [6, 3, 4, 3, 3, 1, 1, 8, 7], "kind": "w"}, "morgul_stalker": {"pts": 10, "legacy": true, "stats": [6, 3, 5, 4, 4, 2, 1, 7, 7], "kind": "w"}, "black_guard": {"pts": 12, "legacy": true, "stats": [6, 4, 4, 5, 6, 1, 1, 7, 7], "kind": "w"}, "bn_warrior": {"pts": 10, "legacy": false, "stats": [6, 4, 4, 3, 6, 1, 1, 6, 7], "kind": "w"}, "bn_knight": {"pts": 20, "legacy": false, "stats": [6, 4, 4, 3, 6, 1, 1, 6, 7], "kind": "w"}, "mordor_orc": {"pts": 5, "legacy": false, "stats": [6, 3, 5, 3, 4, 1, 1, 8, 8], "kind": "w"}, "morannon_orc": {"pts": 8, "legacy": false, "stats": [6, 3, 4, 4, 5, 1, 1, 8, 7], "kind": "w"}, "mordor_uruk": {"pts": 8, "legacy": false, "stats": [6, 4, 4, 4, 4, 1, 1, 6, 7], "kind": "w"}, "mordor_warg": {"pts": 11, "legacy": false, "stats": [6, 3, 5, 3, 4, 1, 1, 8, 8], "kind": "w"}, "mordor_troll": {"pts": 90, "legacy": false, "stats": [6, 7, 5, 7, 7, 3, 4, 6, 8], "kind": "w"}};
const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
const clear = page => page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0; });
const set = (page, list) => page.evaluate(list => { const G = ENGINE.G; for (const [id, x, z, rot] of list) { const m = G.models[id]; m.x = x; m.z = z; m.alive = 1; if (rot != null) m.rot = rot; if (m.cmd != null) ENGINE.syncAboard(m); } G.ver++; }, list);
const evilTurn = (page, phase = 'move') => page.evaluate(phase => { const G = ENGINE.G; G.active = 'evil'; G.priority = 'evil'; G.phase = phase; }, phase);

test.describe('profiles and list against Tabletop Admiral', () => {
  test('every profile, point cost, tier and power matches', async ({ app }) => {
    const r = await app.page.evaluate(TTA => {
      const out = [], A = ARMY.AGE;
      for (const [k, t] of Object.entries(TTA)) {
        const u = UNITS[k]; if (!u) { out.push(k + ' missing'); continue; }
        if (u.pts !== t.pts) out.push(`${k} points ${u.pts} vs ${t.pts}`);
        if (t.stats && JSON.stringify(u.stats) !== JSON.stringify(t.stats)) out.push(`${k} stats ${u.stats} vs ${t.stats}`);
        if (t.mwf && JSON.stringify(u.mwf) !== JSON.stringify(t.mwf)) out.push(`${k} M/W/F ${u.mwf} vs ${t.mwf}`);
        if (!!u.legacy !== t.legacy) out.push(`${k} legacy`);
        if (t.tier && A.heroes[k] !== t.tier) out.push(`${k} tier ${A.heroes[k]} vs ${t.tier}`);
        if (t.kind === 'w' && !A.warriors.includes(k) && !/drummer/.test(k)) out.push(`${k} not a warrior`);
        if (t.powers) {
          const mine = (u.powers || []).map(([p, rng, cv]) => `${POWERS[p].naam} ${rng || 'Self'} ${cv}`).sort().join('; ');
          const theirs = t.powers.map(([p, rng, cv]) => `${p} ${rng} ${cv}`).sort().join('; ');
          if (mine !== theirs) out.push(`${k} powers: ${mine} vs ${theirs}`);
        }
      }
      for (const k of Object.keys(A.heroes)) if (!TTA[k]) out.push(k + ' is not in TTA');
      for (const k of A.warriors) if (!TTA[k]) out.push(k + ' is not in TTA');
      // the War Beast and the engines carry their own profiles
      const gb = UNITS.gb_beast; if (JSON.stringify(gb.stats) !== '[8,4,6,6,7,3,6,7,8]' || gb.howdah.d !== 7 || gb.howdah.w !== 9 || gb.howdah.sh !== 5) out.push('Great Beast');
      const c = UNITS.mw_catapult; if (c.engine.s !== 10 || c.stats[4] !== 10 || c.stats[6] !== 4 || c.engine.min !== 12 || c.engine.max !== 96) out.push('Catapult');
      const b = UNITS.mw_siegebow; if (b.engine.s !== 8 || b.stats[4] !== 9 || b.stats[6] !== 3 || b.engine.min !== 6 || b.engine.max !== 48) out.push('Siege Bow');
      if (JSON.stringify(UNITS.catapult_troll.stats) !== '[6,7,4,7,6,3,4,6,7]' || JSON.stringify(UNITS.siege_crew.stats) !== '[6,3,4,3,4,1,1,8,8]') out.push('crew');
      return out;
    }, TTA);
    expect(r).toEqual([]);
  });
  test('the sample army is legal; a Ringwraith must be General; a Siege Veteran leads only his engine', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const ok = WTB.check('evil', { evil: WTB.preset('AGE') }, { evil: 'AGE' }, 500);
      const noWraith = WTB.check('evil', { evil: [{ hero: 'gothmog', opts: [], f: [{ uid: 'mordor_orc', n: 4 }] }] }, { evil: 'AGE' }, 500);
      const crew = WTB.check('evil', { evil: [{ hero: 'khamul', opts: [], f: [] }, { hero: 'siege_bow', opts: [], f: [{ uid: 'mordor_orc', n: 2 }] }] }, { evil: 'AGE' }, 500);
      return { open: Object.values(OPEN_LISTS).includes('AGE'), ok: ok.err, gen: ok.gen, noWraith: noWraith.err.join(' '), crew: crew.err.join(' ') };
    });
    expect(r.open).toBe(true);
    expect(r.ok).toEqual([]);
    expect(r.noWraith).toMatch(/must include a Ringwraith/);
    expect(r.crew).toMatch(/holds only the engine and its crew/);
  });
});

/* ids: 0 Captain of Minas Tirith, 1-4 Warriors of Minas Tirith | 5 Ringwraith, 6 Orc Commander, 7 Great Beast, 8-9 Mordor Orcs */
const BEAST = { good: GOOD, evil: { key: 'AGE', gen: 'Ringwraith', warbands: [{ hero: 'wraith_c', opts: [], f: [] }, { hero: 'great_beast', opts: [], f: [{ uid: 'mordor_orc', n: 2 }] }] } };
const CAP = 0, W1 = 1, W2 = 2, CMD = 6, GB = 7;
test.describe('War Beasts: the Great Beast of Gorgoroth', () => {
  test('two models for the Break Point; the Commander rides it and cannot be charged or move himself', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BEAST }); await clear(page);
    await set(page, [[GB, 0, 0, 0], [CAP, 0, 6]]);
    await evilTurn(page);
    const r = await page.evaluate(() => { const G = ENGINE.G, c = G.models[6], b = G.models[7]; return { start: G.sides.evil.start, on: c.on, cmd: b.cmd, act: ENGINE.canActivate(c, true), touching: ENGINE.touching(c, b), howdah: b.howdah.w, missile: b.gear.missile, cz: ENGINE.hasCZ(c) }; });
    expect(r).toEqual({ start: 5, on: GB, cmd: CMD, act: 'rides the War Beast: it moves with the Beast', touching: false, howdah: 9, missile: 'orcbow', cz: false });
    expect(app.errors).toEqual([]);
  });
  test('Trample: Impact Hits on everyone met, past the slain, stopping at a survivor as a charge', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BEAST }); await clear(page);
    await set(page, [[GB, 0, 0, 0], [W1, 0, 4], [W2, 0, 6]]);
    await evilTurn(page);
    await dice(page, 6, 1, 1, 1);   // the first Warrior is wounded by the first S6 hit and slain; the second shrugs off all three
    await page.evaluate(() => ENGINE.doTrample(ENGINE.G.models[7], 0, 10));
    const r = await page.evaluate(() => { const G = ENGINE.G, b = G.models[7]; return { w1: G.models[1].alive, w2: G.models[2].alive, charged: b.st.charged, eng: ENGINE.engaged(b), moved: b.st.moved > 3, cmdZ: G.models[6].z > 2 }; });
    expect(r).toEqual({ w1: 0, w2: 1, charged: 1, eng: true, moved: true, cmdZ: true });
    expect(app.errors).toEqual([]);
  });
  test('held fast by chargers stronger than it; otherwise it Tramples them first; a Stampede off the board loses it with its riders', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BEAST }); await clear(page);
    await set(page, [[GB, 0, -20, 0], [W2, 2.62, -20], [3, -2.62, -20], [CAP, 0, -22.62]]);
    await evilTurn(page);
    let r = await page.evaluate(() => ENGINE.canActivate(ENGINE.G.models[7], true));
    expect(r).toMatch(/held fast: .* Strength 10/);   // Captain S4 + two Warriors S3 = 10 > 6
    await set(page, [[CAP, 20, 20]]);
    r = await page.evaluate(() => ENGINE.canActivate(ENGINE.G.models[7], true));
    expect(r).toBe('');   // 6 is not more than its Strength 6
    await dice(page, 1, 1, 1, 1, 1, 1);
    await page.evaluate(() => ENGINE.doTrample(ENGINE.G.models[7], 0, 0));
    r = await page.evaluate(() => ({ log: ENGINE.G.log.map(l => l.t || l).join(' | '), z: ENGINE.G.models[7].z }));
    expect(r.log).toMatch(/tramples the models that charged it/);
    expect(r.z).toBeGreaterThan(-13);
    await page.evaluate(() => { const b = ENGINE.G.models[7]; b.st = {}; b.x = 0; b.z = -(ENGINE.HALF - 4); b.stampede = 1; ENGINE.syncAboard(b); ENGINE.G.ctrl.good = 'ai'; window.AI.stampedeDir = () => Math.PI; });
    await page.evaluate(() => ENGINE.stampedes('evil'));
    r = await page.evaluate(() => ({ b: ENGINE.G.models[7].alive, c: ENGINE.G.models[6].alive }));
    expect(r).toEqual({ b: 0, c: 0 });
    expect(app.errors).toEqual([]);
  });
  test('Plenty of Orcs, a wrecked Howdah drops the Commander, Orc Archers shoot once per Howdah Wound', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BEAST }); await clear(page);
    await set(page, [[GB, 0, 0, 0], [W1, 0, 12]]);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, b = G.models[7], c = G.models[6], out = {};
      c.w = 1; c.F = 0; await ENGINE.wound(c, 'rider', null, []); out.cmdW = c.w; out.howW = b.howdah.w;
      G.phase = 'shoot'; G.active = 'evil'; out.shots = ENGINE.canShoot(b) === '' ? b.howdah.w : 0; out.cmdShoot = ENGINE.canShoot(c);
      out.need = ENGINE.shootNeed(b, G.models[1]).need;
      window.WT_TEST_DICE = [6, 6, 6, 6];
      b.howdah.w = 1; await ENGINE.wound(b, 'howdah', null, []); out.cmdOn = c.on; out.cmdProne = c.prone; out.bow = b.gear.missile;
      return out;
    });
    expect(r.cmdW).toBe(1); expect(r.howW).toBe(8);
    expect(r.shots).toBe(8); expect(r.cmdShoot).not.toBe(''); expect(r.need).toBe(5);
    expect(r.cmdOn).toBeNull(); expect(r.cmdProne).toBe(1);
    expect(app.errors).toEqual([]);
  });
});

/* ids: 5 Ringwraith | 6 Siege Veteran, 7 War Catapult, 8-9 Siege Crew, 10 Troll | 11 Siege Veteran, 12 Siege Bow, 13-14 Siege Crew */
const SIEGE = { good: GOOD, evil: { key: 'AGE', gen: 'Ringwraith', warbands: [{ hero: 'wraith_c', opts: [], f: [] }, { hero: 'catapult', opts: ['heads', 'flame'], f: [] }, { hero: 'siege_bow', opts: [], f: [] }] } };
const CAT = 7, BOW = 12;
const crewUp = page => set(page, [[CAT, 0, -12, 0], [6, -2.62, -12], [8, 2.62, -12], [10, 0, -15.32], [9, 1.9, -13.8]]);
test.describe('Siege Engines', () => {
  test('an engine is no model: not in the Break Point, no Control Zone, never Activates, cannot be charged', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIEGE }); await clear(page); await crewUp(page);
    await evilTurn(page);
    const r = await page.evaluate(() => { const G = ENGINE.G, e = G.models[7]; return { start: G.sides.evil.start, cz: ENGINE.hasCZ(e), act: ENGINE.canActivate(e, true), dom: ENGINE.dominance(e), drum: G.models[10].gear.drum || 0, ammo: e.ammo }; });
    expect(r.start).toBe(8);   // ten models less the two engines
    expect(r.cz).toBe(false); expect(r.act).toMatch(/does not Activate/); expect(r.dom).toBe(0);
    expect(r.ammo).toEqual({ flame: true, heads: true });
    expect(app.errors).toEqual([]);
  });
  test('the Catapult: To Hit with the crew, Dead On, a Wound slays outright, Area Effect around the target', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIEGE }); await clear(page); await crewUp(page);
    await set(page, [[W1, 0, 10], [W2, 1.2, 10]]);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'evil'; G.ctrl.evil = 'ai'; G.ctrl.good = 'ai'; window.AI.siegeHeads = () => false; });
    let r = await page.evaluate(() => ({ can: ENGINE.canShoot(ENGINE.G.models[7]), err: ENGINE.shotInfo(ENGINE.G.models[7], ENGINE.G.models[1]).err, crew: ENGINE.siegeFiring(ENGINE.G.models[7]).map(o => o.uid) }));
    expect(r.can).toBe(''); expect(r.err).toBe('');
    expect(r.crew[0]).toBe('catapult_troll');   // the Troll Loader fires it whenever he can
    await dice(page, 4, 6, 5, 6);   // To Hit 4+, scatter 6 Dead On, S10 vs D6 wounds and slays, Area Effect S5 wounds the Warrior beside it
    // read the result in the same step as the shot: the NPC (ai) can end the phase between two evaluates, which clears m.st
    r = await page.evaluate(async () => { await ENGINE.doShoot(ENGINE.G.models[7], ENGINE.G.models[1]); return { w1: ENGINE.G.models[1].alive, w2: ENGINE.G.models[2].alive, shots: ENGINE.G.models[7].st.shots }; });
    expect(r).toEqual({ w1: 0, w2: 0, shots: 1 });
    expect(app.errors).toEqual([]);
  });
  test('range, the 45° arc, enough crew, and the -1 after turning it', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIEGE }); await clear(page); await crewUp(page);
    await set(page, [[W1, 0, -4], [W2, 16, -4]]);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'evil'; });
    let r = await page.evaluate(() => { const e = ENGINE.G.models[7]; return { near: ENGINE.shotInfo(e, ENGINE.G.models[1]).err, side: ENGINE.shotInfo(e, ENGINE.G.models[2]).err }; });
    expect(r.near).toMatch(/too close/); expect(r.side).toMatch(/Arc of Sight/);
    await set(page, [[8, 30, 30], [9, 30, 32], [10, 30, 34]]);
    r = await page.evaluate(() => ENGINE.canShoot(ENGINE.G.models[7]));
    expect(r).toMatch(/needs 2 crew/);
    expect(app.errors).toEqual([]);
  });
  test('pushing an engine needs three models that started touching it; it then cannot shoot; crew stay within 6"', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIEGE }); await clear(page); await crewUp(page);
    await page.evaluate(async () => { const G = ENGINE.G; G.active = 'evil'; G.priority = 'evil'; G.ctrl.good = 'ai'; G.ctrl.evil = 'ai'; await ENGINE.startMovePhase(); G.active = 'evil'; G.ctrl.good = G.ctrl.evil = 'human'; });   // the NPC only answers the Heroic Actions prompt
    let r = await page.evaluate(() => ENGINE.engineMoveWhy(ENGINE.G.models[7]));
    expect(r).toBe('');
    await page.evaluate(() => ENGINE.moveEngine(ENGINE.G.models[7], 0, 10, false));
    r = await page.evaluate(() => { const G = ENGINE.G, e = G.models[7]; G.phase = 'shoot'; G.active = 'evil'; return { z: e.z, moved: e.st.moved, can: ENGINE.canShoot(e), crewAct: G.models[8].st.act, tether: ENGINE.endTether(G.models[13], 0, 10) }; });
    expect(r.z).toBeGreaterThan(-6.15); expect(r.z).toBeLessThan(-5.85);   // the slowest pusher has Move 6
    expect(r.can).toBe('was moved this turn'); expect(r.crewAct).toBe(2);
    expect(r.tether).toMatch(/within 6″/);
    expect(app.errors).toEqual([]);
  });
  test('Severed Heads: Courage Tests instead of a To Wound roll; an enemy that only moved disables the engine in the End Phase', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIEGE }); await clear(page); await crewUp(page);
    await set(page, [[W1, 0, 10], [W2, 1.2, 10]]);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'evil'; G.ctrl.evil = 'ai'; G.ctrl.good = 'ai'; window.AI.siegeHeads = () => true; });
    await dice(page, 4, 6, 1, 1, 6, 6);   // hit, Dead On; the target fails its Courage Test (2), the other passes (12)
    await page.evaluate(() => ENGINE.doShoot(ENGINE.G.models[7], ENGINE.G.models[1]));
    let r = await page.evaluate(() => ({ w1: ENGINE.G.models[1].alive, w2: ENGINE.G.models[2].alive, log: ENGINE.G.log.map(l => l.t || l).join(' | ') }));
    expect(r.w1).toBe(0); expect(r.w2).toBe(1); expect(r.log).toMatch(/severed heads/);
    await page.evaluate(() => { const G = ENGINE.G, e = G.models[7], w = G.models[3]; w.z = e.z + e.r + w.r; w.x = e.x; G.models[3].st = { moved: 3 }; ENGINE.disableEngines(); });
    r = await page.evaluate(() => ENGINE.G.models[7].alive);
    expect(r).toBe(0);
    expect(app.errors).toEqual([]);
  });
});

test.describe('The Great Eye', () => {
  test('a marker in the deployment zone; banner for friends; -1 Courage and Intelligence for enemies within 3"; it moves at the end of the Move Phase', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: BEAST }); await clear(page);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, o = G.props.find(p => p.kind === 'greatEye'), out = { has: !!o, owner: o.owner, inZone: ENGINE.inZone('evil', o.x, o.z, o.r) };
      const w = G.models[1]; w.x = o.x + 2; w.z = o.z; out.near = ENGINE.eyeNear(w);
      out.bonus = ENGINE.courageBonus(w, 'x');
      w.x = o.x + 6; out.far = ENGINE.eyeNear(w);
      G.ctrl.evil = 'ai'; G.ctrl.good = 'ai'; window.WT_TEST_DICE = [3]; const x0 = o.x, z0 = o.z;
      w.x = o.x + 4; w.z = o.z + 3;
      await ENGINE.moveGreatEye(); out.moved = Math.hypot(o.x - x0, o.z - z0); out.watch = ENGINE.eyeNear(w);
      return out;
    });
    expect(r.has).toBe(true); expect(r.owner).toBe('evil'); expect(r.inZone).toBe(true);
    expect(r.near).toBe(true); expect(r.bonus).toBe(-1); expect(r.far).toBe(false);
    expect(r.moved).toBeLessThanOrEqual(6.01); expect(r.watch).toBe(true);
    expect(app.errors).toEqual([]);
  });
});
