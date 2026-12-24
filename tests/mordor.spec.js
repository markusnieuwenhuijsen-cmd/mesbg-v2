// The armies of Mordor, part one: Minas Morgul (MM) and The Black Gate (BG).
// Profiles, points, tiers and powers against Tabletop Admiral, the army composition rules, the army bonuses
// (The Dead City, Call of Morgul, Lead through fear, Greatest of the Trolls, The Hordes of Mordor, Temptation of Sauron)
// and the special rules of the new models (Will of Evil, Crown of Morgul, Morgul Blade, Blades of the Dead, Whips of the Master...).
const { test, expect, startSmall, dice } = require('./helpers');

/* Tabletop Admiral, MESBG game data 2026.12.18: points, Mv F Sh S D A W C I, Might/Will/Fate, Legacy, Heroic Tier per list, powers */
const TTA = {"witchking": {"pts": 150, "stats": [6, 6, 4, 4, 8, 3, 1, 4, 4], "legacy": false, "mwf": [3, 18, 3], "tier": {"MM": "legend"}, "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Enchant Blades", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 5], ["Your Staff is Broken", 12, 5]]}, "wraith_b": {"pts": 90, "stats": [6, 5, 4, 4, 8, 2, 1, 4, 4], "legacy": false, "mwf": [1, 10, 1], "tier": {"MM": "valour"}, "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]]}, "wraith_c": {"pts": 120, "stats": [6, 5, 4, 4, 8, 2, 1, 4, 4], "legacy": false, "mwf": [2, 14, 2], "tier": {"BG": "fortitude"}, "powers": [["Compel", 12, 3], ["Transfix", 12, 3], ["Drain Courage", 12, 4], ["Black Dart", 6, 5], ["Instill Fear", "Self", 6]]}, "mouth": {"pts": 75, "stats": [6, 5, 4, 4, 6, 2, 2, 5, 6], "legacy": false, "mwf": [2, 4, 1], "tier": {"BG": "valour"}, "powers": [["Drain Courage", 12, 3], ["Curse", 12, 4], ["Transfix", 12, 4]]}, "troll_chief": {"pts": 150, "stats": [6, 8, 4, 7, 8, 3, 4, 6, 6], "legacy": false, "mwf": [2, 1, 1], "tier": {"BG": "fortitude"}}, "morannon_cap": {"pts": 55, "stats": [6, 4, 5, 5, 6, 2, 2, 7, 7], "legacy": false, "mwf": [2, 1, 1], "tier": {"BG": "fortitude", "MM": "fortitude"}}, "mordor_cap": {"pts": 45, "stats": [6, 4, 5, 4, 6, 2, 2, 7, 7], "legacy": false, "mwf": [2, 1, 1], "tier": {"MM": "fortitude", "BG": "fortitude"}}, "taskmaster": {"pts": 45, "stats": [6, 4, 5, 4, 5, 2, 2, 7, 7], "legacy": false, "mwf": [1, 1, 1], "tier": {"MM": "fortitude", "BG": "fortitude"}}, "mordor_shaman": {"pts": 50, "stats": [6, 3, 5, 3, 5, 1, 2, 7, 7], "legacy": false, "mwf": [1, 3, 1], "tier": {"MM": "minor", "BG": "minor"}, "powers": [["Fury (Mordor Orc)", "Self", 3], ["Curse", 12, 4], ["Transfix", 12, 5]]}, "kardush": {"pts": 65, "stats": [6, 3, 5, 3, 4, 1, 2, 7, 5], "legacy": true, "mwf": [1, 3, 1], "tier": {"MM": "fortitude"}, "powers": [["Flameburst", 6, 3], ["Fury (Mordor Orc)", "Self", 3]]}, "mordor_drummer": {"pts": 30, "stats": [6, 3, 5, 4, 5, 1, 1, 7, 8], "legacy": false, "mwf": [0, 0, 1], "tier": {"MM": "independent"}}, "orc_tracker": {"pts": 6, "stats": [6, 3, 4, 3, 3, 1, 1, 8, 7], "legacy": true}, "morgul_stalker": {"pts": 10, "stats": [6, 3, 5, 4, 4, 2, 1, 7, 7], "legacy": true}, "mordor_orc": {"pts": 5, "stats": [6, 3, 5, 3, 4, 1, 1, 8, 8], "legacy": false}, "morannon_orc": {"pts": 8, "stats": [6, 3, 4, 4, 5, 1, 1, 8, 7], "legacy": false}, "mordor_troll": {"pts": 90, "stats": [6, 7, 5, 7, 7, 3, 4, 6, 8], "legacy": false}, "spectre": {"pts": 15, "stats": [6, 2, 6, 3, 6, 1, 1, 4, 7], "legacy": false}};
const LISTS = {
  MM: { heroes: ['witchking', 'wraith_b', 'kardush', 'morannon_cap', 'mordor_cap', 'taskmaster', 'mordor_shaman', 'mordor_drummer'], warriors: ['orc_tracker', 'morgul_stalker', 'mordor_orc', 'morannon_orc', 'mordor_troll', 'spectre'] },
  BG: { heroes: ['mouth', 'wraith_c', 'troll_chief', 'morannon_cap', 'mordor_cap', 'taskmaster', 'mordor_shaman'], warriors: ['mordor_orc', 'morannon_orc', 'mordor_troll'] }
};
const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
// ids: 0 Captain of Minas Tirith, 1-4 Warriors of Minas Tirith | 5 Witch-king, 6-7 Mordor Orcs, 8 Ringwraith on a Fell Beast, 9 Spectre, 10 Mordor Orc Captain, 11 Mordor Orc
const MM = { good: GOOD, evil: { key: 'MM', gen: 'The Witch-king of Angmar', warbands: [
  { hero: 'witchking', opts: ['crown', 'mblade'], f: [{ uid: 'mordor_orc', n: 2, opt: 'sh' }] },
  { hero: 'wraith_b', opts: ['fb'], f: [{ uid: 'spectre', n: 1 }] },
  { hero: 'mordor_cap', opts: [], f: [{ uid: 'mordor_orc', n: 1, opt: 'sp' }] }] } };
const CAP = 0, WMT = 1, WMT2 = 2, WK = 5, ORC = 6, ORC2 = 7, WRAITH = 8, SPECTRE = 9, MCAP = 10;
// ids: 5 Mordor Troll Chieftain (General), 6-7 Morannon Orcs, 8 Mouth of Sauron, 9-10 Mordor Orcs, 11 Taskmaster, 12 Ringwraith on a Fell Beast
const BG = { good: GOOD, evil: { key: 'BG', gen: 'Mordor Troll Chieftain', warbands: [
  { hero: 'troll_chief', opts: [], f: [{ uid: 'morannon_orc', n: 2, opt: 'sh' }] },
  { hero: 'mouth', opts: [], f: [{ uid: 'mordor_orc', n: 2, opt: 'sh' }] },
  { hero: 'taskmaster', opts: [], f: [] },
  { hero: 'wraith_c', opts: ['fb'], f: [] }] } };
const CHIEF = 5, MOR = 6, MOUTH = 8, BORC = 9, BORC2 = 10, TASK = 11, BWRAITH = 12;

const check = (page, key, wbs, limit = 600) => page.evaluate(({ key, wbs, limit }) => WTB.check('evil', { evil: wbs }, { evil: key }, limit), { key, wbs, limit });
const place = (page, list) => page.evaluate(list => { for (const [id, x, z] of list) { const m = ENGINE.G.models[id]; m.x = x; m.z = z; } ENGINE.G.ver++; }, list);

test.describe('profiles and lists against Tabletop Admiral', () => {
  test('every profile, point cost, tier and power matches', async ({ app }) => {
    const r = await app.page.evaluate(({ TTA, LISTS }) => {
      const out = [];
      for (const [k, t] of Object.entries(TTA)) {
        const u = UNITS[k];
        if (u.pts !== t.pts) out.push(`${k} points ${u.pts} vs ${t.pts}`);
        if (JSON.stringify(u.stats) !== JSON.stringify(t.stats)) out.push(`${k} stats ${u.stats} vs ${t.stats}`);
        if (t.mwf && JSON.stringify(u.mwf) !== JSON.stringify(t.mwf)) out.push(`${k} M/W/F ${u.mwf} vs ${t.mwf}`);
        if (!!u.legacy !== t.legacy) out.push(`${k} legacy`);
        for (const [a, tier] of Object.entries(t.tier || {})) if (ARMY[a].heroes[k] !== tier) out.push(`${k} tier in ${a}: ${ARMY[a].heroes[k]} vs ${tier}`);
        if (t.powers) {
          const mine = (u.powers || []).map(([p, rng, cv]) => `${POWERS[p].naam} ${rng || 'Self'} ${cv}`).sort().join('; ');
          const theirs = t.powers.map(([p, rng, cv]) => `${p} ${rng} ${cv}`).sort().join('; ');
          if (mine !== theirs) out.push(`${k} powers: ${mine} vs ${theirs}`);
        }
      }
      for (const [a, l] of Object.entries(LISTS)) {
        const A = ARMY[a];
        if (JSON.stringify(Object.keys(A.heroes).sort()) !== JSON.stringify(l.heroes.slice().sort())) out.push(`${a} heroes ${Object.keys(A.heroes)}`);
        if (JSON.stringify(A.warriors.slice().sort()) !== JSON.stringify(l.warriors.slice().sort())) out.push(`${a} warriors ${A.warriors}`);
      }
      return out;
    }, { TTA, LISTS });
    expect(r).toEqual([]);
  });

  test('both lists can be chosen and their sample armies are legal', async ({ app }) => {
    const r = await app.page.evaluate(() => ({ open: Object.values(OPEN_LISTS), mm: WTB.check('evil', { evil: WTB.preset('MM') }, { evil: 'MM' }, 500), bg: WTB.check('evil', { evil: WTB.preset('BG') }, { evil: 'BG' }, 500) }));
    expect(r.open).toEqual(expect.arrayContaining(['MM', 'BG']));
    expect(r.mm.err).toEqual([]); expect(r.bg.err).toEqual([]);
    expect(r.mm.gen).toBe('The Witch-king of Angmar');
    expect(r.bg.gen).toBe('Mordor Troll Chieftain');
    expect(r.mm.pts).toBeLessThanOrEqual(500); expect(r.bg.pts).toBeLessThanOrEqual(500);
  });
});

test.describe('army composition', () => {
  test('Minas Morgul must include the Witch-king, who is always the General', async ({ app }) => {
    const no = await check(app.page, 'MM', [{ hero: 'wraith_b', opts: [], f: [] }]);
    expect(no.err.join(' ')).toContain('must include the Witch-king');
    const yes = await check(app.page, 'MM', [{ hero: 'wraith_b', opts: [], f: [] }, { hero: 'witchking', opts: [], f: [] }]);
    expect(yes.err).toEqual([]); expect(yes.gen).toBe('The Witch-king of Angmar');
  });
  test('The Black Gate needs a Mordor Troll Chieftain as General and the Mouth of Sauron', async ({ app }) => {
    const a = await check(app.page, 'BG', [{ hero: 'mouth', opts: [], f: [] }]);
    expect(a.err.join(' ')).toContain('Mordor Troll Chieftain');
    const b = await check(app.page, 'BG', [{ hero: 'troll_chief', opts: [], f: [] }]);
    expect(b.err.join(' ')).toContain('Mouth of Sauron');
    // the Chieftain General is a Hero of Valour: he may lead 15, not 12
    const c = await check(app.page, 'BG', [{ hero: 'troll_chief', opts: [], f: [{ uid: 'mordor_orc', n: 15, opt: 'sh' }] }, { hero: 'mouth', opts: [], f: [] }], 700);
    expect(c.err).toEqual([]); expect(c.gen).toBe('Mordor Troll Chieftain');
    const d = await check(app.page, 'BG', [{ hero: 'troll_chief', opts: [], f: [] }, { hero: 'troll_chief', opts: [], f: [{ uid: 'mordor_orc', n: 13, opt: 'sh' }] }, { hero: 'mouth', opts: [], f: [] }], 900);
    expect(d.err.join(' ')).toContain('at most 12');
  });
  test('a Ringwraith of The Black Gate rides a Fell Beast; Mordor Orc Warriors choose their gear', async ({ app }) => {
    const a = await check(app.page, 'BG', [{ hero: 'troll_chief', opts: [], f: [] }, { hero: 'mouth', opts: [], f: [] }, { hero: 'wraith_c', opts: [], f: [{ uid: 'mordor_orc', n: 1 }] }]);
    expect(a.err.join(' ')).toContain('must take the Fell Beast');
    expect(a.err.join(' ')).toContain('must choose an equipment option');
  });
});

test.describe('special rules', () => {
  test('Greatest of the Trolls: the Chieftain General gains Fearless and +1 Might, Will and Fate', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: BG });
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; return { M: m.M, W: m.W, F: m.F, tier: m.tier, gen: m.general, auto: ENGINE.courageAuto(m, 'terror') }; }, CHIEF);
    expect(r).toEqual({ M: 3, W: 2, F: 2, tier: 'valour', gen: 1, auto: 'Fearless' });
  });

  test('The Dead City: Mordor Orcs of Minas Morgul strike with Blades of the Dead (Defence = 10 - Courage)', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(async ({ o, w }) => {
      const G = ENGINE.G, orc = G.models[o], t = G.models[w], groups = [];
      window.WT_TEST_DICE = [5];
      const ok = await ENGINE.woundRoll({ src: orc, str: 3, tgt: t, strike: 1, groups, label: 'test' });
      return { blades: ENGINE.flag(orc, 'blades'), c: ENGINE.S(t).c, label: groups[0].label, ok };
    }, { o: ORC, w: WMT });
    expect(r.blades).toBeTruthy();
    expect(r.label).toContain(`Blades of the Dead: D${10 - r.c}`);
  });

  test('outside Minas Morgul a Mordor Orc strikes normally', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: BG });
    expect(await page.evaluate(id => !!ENGINE.flag(ENGINE.G.models[id], 'blades'), BORC)).toBe(false);
  });

  test('Will of Evil: a Ringwraith never casts with its last Will point, loses Will for fighting and is banished at 0', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(({ wk, wr, w }) => {
      const G = ENGINE.G, k = G.models[wk], r = G.models[wr];
      G.phase = 'move'; G.active = 'evil';
      k.W = 1; const why = ENGINE.castable(k, true);
      r.W = 1; G.fights = [{ k: 0, good: [w], evil: [wr], done: 1, sup: { good: [], evil: [] } }];
      ENGINE.willOfEvilEnd();
      return { why, cw: ENGINE.castWill(k), alive: r.alive, log: G.log.slice(0, 3).map(e => e.t || e.text || e).join(' | ') };
    }, { wk: WK, wr: WRAITH, w: WMT });
    expect(r.why).toContain('last Will point');
    expect(r.cw).toBe(0);
    expect(r.alive).toBe(0);
    expect(r.log).toContain('banished');
  });

  test('Will of Evil: a Ringwraith sees through the One Ring', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(({ wk, w, o }) => {
      const G = ENGINE.G, k = G.models[wk], t = G.models[w], orc = G.models[o];
      k.x = 0; k.z = 0; orc.x = 1; orc.z = 0; t.x = 0; t.z = 5; t.ringOn = 1;
      return { wraith: ENGINE.canSee(k, t), orc: ENGINE.canSee(orc, t) };
    }, { wk: WK, w: WMT, o: ORC });
    expect(r).toEqual({ wraith: true, orc: false });
  });

  test('Crown of Morgul: nearby enemies cannot pass Courage Tests automatically', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(({ wk, w }) => {
      const G = ENGINE.G, k = G.models[wk], t = G.models[w];
      t.fx.enrage = 1; k.x = 0; k.z = 0; t.x = 0; t.z = 4;
      const near = ENGINE.courageAuto(t, 'terror'); t.z = 12;
      return { near, far: ENGINE.courageAuto(t, 'terror') };
    }, { wk: WK, w: WMT });
    expect(r).toEqual({ near: '', far: 'Fearless' });
  });

  test('Crown of Morgul: after the blade is lit, a model wounded by the Witch-king is Set Ablaze', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(async ({ wk, c }) => {
      const G = ENGINE.G, k = G.models[wk], t = G.models[c]; k.crownLit = G.turn; t.M = 0; t.F = 0; t.w = 2;
      window.WT_TEST_DICE = [6];
      await ENGINE.woundRoll({ src: k, str: 4, tgt: t, strike: 1, groups: [], label: 'test' });
      return { w: t.w, ablaze: t.ablaze };
    }, { wk: WK, c: CAP });
    expect(r).toEqual({ w: 1, ablaze: 1 });
  });

  test('Morgul Blade: a Wound that is not prevented slays outright', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(async ({ wk, c }) => {
      const G = ENGINE.G, k = G.models[wk], t = G.models[c]; t.M = 0; t.F = 0;
      window.WT_TEST_DICE = [6];
      await ENGINE.woundRoll({ src: k, str: 4, tgt: t, strike: 1, morgul: 1, groups: [], label: 'test' });
      return { w: t.w, alive: t.alive, gear: !!k.gear.morgulBlade };
    }, { wk: WK, c: CAP });
    expect(r).toEqual({ w: 0, alive: 0, gear: true });
  });

  test('Drain Courage worsens Courage for the rest of the battle; Black Dart is a Strength 6 hit', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(async ({ wk, w, w2 }) => {
      const G = ENGINE.G, k = G.models[wk], t = G.models[w], t2 = G.models[w2];
      G.phase = 'move'; G.active = 'evil'; k.x = 0; k.z = 0; t.x = 0; t.z = 5; t2.x = 2; t2.z = 4;
      const c0 = ENGINE.S(t).c;
      window.WT_TEST_DICE = [6];
      await ENGINE.castResolve(k, 'drain', 4, 1, t);
      const c1 = ENGINE.S(t).c; k.st.cast = 0;
      window.WT_TEST_DICE = [6, 6];
      await ENGINE.castResolve(k, 'blackdart', 5, 1, t2);
      return { c0, c1, dead: !t2.alive, W: k.W };
    }, { wk: WK, w: WMT, w2: WMT2 });
    expect(r.c1).toBe(r.c0 + 1);
    expect(r.dead).toBe(true);
    expect(r.W).toBe(16);
  });

  test('a Fell Beast: Monster mount with Fly and Terror; a shot hits the rider only on a 5+', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; return { cav: ENGINE.isCav(m), monster: ENGINE.isMonster(m), fly: !!ENGINE.flag(m, 'fly'), terror: !!ENGINE.flag(m, 'terror'), mv: ENGINE.S(m).mv, s: ENGINE.S(m).s }; }, WRAITH);
    expect(r).toEqual({ cav: true, monster: true, fly: true, terror: true, mv: 12, s: 6 });
  });

  test('Hordes of Mordor: Mordor Orcs of The Black Gate gain +1 To Wound against an outnumbered enemy', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: BG });
    const r = await page.evaluate(({ a, b, w, w2, m, c }) => {
      const f2 = { good: [w], evil: [a, b], sup: { good: [], evil: [] } }, f1 = { good: [w, w2], evil: [a], sup: { good: [], evil: [] } }, fm = { good: [w], evil: [m, a], sup: { good: [], evil: [] } };
      const M = ENGINE.G.models, ft = { good: [w], evil: [c, a], sup: { good: [], evil: [] } };
      // Morannon Orcs are Orcs of Mordor too (the Mordor Orc keyword); a Troll is not
      return { two: ENGINE.hordesOfMordor(M[a], f2, 'evil'), even: ENGINE.hordesOfMordor(M[a], f1, 'evil'), morannon: ENGINE.hordesOfMordor(M[m], fm, 'evil'), troll: ENGINE.hordesOfMordor(M[c], ft, 'evil') };
    }, { a: BORC, b: BORC2, w: WMT, w2: WMT2, m: MOR, c: CHIEF });
    expect(r).toEqual({ two: true, even: false, morannon: true, troll: false });
  });

  test('Whips of the Master: a Heroic March near the Taskmaster is free on a 4+', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: BG });
    const r = await page.evaluate(({ mo, t }) => {
      const G = ENGINE.G, m = G.models[mo], k = G.models[t]; m.x = 0; m.z = 0; k.x = 3; k.z = 0;
      window.WT_TEST_DICE = [4, 3]; const g = [];
      const a = ENGINE.whipsFree(m, 'Heroic March', g), b = ENGINE.whipsFree(m, 'Heroic March', g), c = ENGINE.whipsFree(m, 'Heroic Strike', g);
      k.z = 10; const d = ENGINE.whipsFree(m, 'Heroic Move', g);
      return [a, b, c, d];
    }, { mo: MOUTH, t: TASK });
    expect(r).toEqual([true, false, null, null]);
  });

  test('Call of Morgul: against Minas Morgul a Ring-bearer needs a 4+ for Sauron’s Will', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    expect(await page.evaluate(id => ENGINE.ringNeed(ENGINE.G.models[id]), CAP)).toBe(4);
    await startSmall(page, { sides: BG });
    expect(await page.evaluate(id => ENGINE.ringNeed(ENGINE.G.models[id]), CAP)).toBe(3);
  });

  test('Lead through fear: Orcs near a Spirit charge Terror models without a test', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM });
    const r = await page.evaluate(({ o, s, cap }) => {
      const G = ENGINE.G, orc = G.models[o], sp = G.models[s], c = G.models[cap];
      orc.x = 0; orc.z = 0; sp.x = 2; sp.z = 0; const near = ENGINE.courageAuto(orc, 'terror', c);
      sp.x = 10; return { near, far: ENGINE.courageAuto(orc, 'terror', c) };
    }, { o: ORC, s: SPECTRE, cap: CAP });
    expect(r.near).toBeTruthy(); expect(r.far).toBe('');
  });
});

test('NPC games: Minas Morgul and The Black Gate with their sample armies play to the end', async ({ app }) => {
  test.setTimeout(900000);
  const { page, errors } = app;
  for (const [g, e] of [['MOTW', 'MM'], ['LL', 'BG']]) {
    // A slow runner may take minutes, so the game gets a long limit. A real stall is caught sooner:
    // if nothing new happens for 30 seconds (no log line, turn or phase change), the game fails.
    const over = await page.evaluate(({ g, e }) => new Promise((res, rej) => {
      const side = key => ({ key, gen: WTB.check('x', { x: WTB.preset(key) }, { x: key }, 600).gen, warbands: WTB.preset(key) });
      const sig = () => { const G = ENGINE.G; return G ? [(G.log || []).length, G.turn, G.phase, G.cur, G.active].join('|') : 'none'; };
      let last = sig(), since = Date.now();
      const watch = setInterval(() => { const now = sig(); if (now !== last) { last = now; since = Date.now(); } else if (Date.now() - since > 30000) { clearInterval(watch); clearTimeout(t); rej(new Error('game stalled for 30 s, phase ' + (ENGINE.G && ENGINE.G.phase) + ', turn ' + (ENGINE.G && ENGINE.G.turn))); } }, 1000);
      const t = setTimeout(() => { clearInterval(watch); rej(new Error('game did not finish in 600 s, phase ' + (ENGINE.G && ENGINE.G.phase))); }, 600000);
      window.startGame({ limit: 600, scenario: 'to_the_death', sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 }, { fast: true, training: true, onOver: o => { clearInterval(watch); clearTimeout(t); res(o); } });
    }), { g, e });
    expect(['good', 'evil', null]).toContain(over.win);
  }
  expect(errors.filter(e => !/ERR_FAILED/.test(e))).toEqual([]);
});
