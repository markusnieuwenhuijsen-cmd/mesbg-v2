// The armies of Mordor, part three: the Legions of Mordor (LOM), with the Haradrim, the Easterlings and the War Mûmak.
// Profiles, points, tiers and options against Tabletop Admiral, the army's composition, the War Mûmak and its Howdah crew,
// and the special rules of its Heroes and Warriors.
const { test, expect, startSmall, dice } = require('./helpers');

/* Tabletop Admiral, MESBG game data 2026.12.18 (Legions of Mordor): points, Mv F Sh S D A W C I, Might/Will/Fate, Legacy,
   Heroic Tier, powers and option costs. One known difference: TTA puts the Catapult Troll's war drum (25 points) on the Troll
   inside the Catapult entry; War Table offers it on the Catapult entry for the same points. */
const TTA = {"golden_king":{"pts":130,"legacy":true,"kind":"h","opts":[],"stats":[6,5,4,4,5,4,4,6,5],"mwf":[2,6,2],"tier":"valour"},"harad_king":{"pts":70,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,5,2,2,5,5],"mwf":[2,2,2],"tier":"valour"},"great_beast":{"pts":175,"legacy":true,"kind":"h","opts":[],"tier":"fortitude"},"zagdush":{"pts":60,"legacy":true,"kind":"h","opts":[],"stats":[6,4,4,4,5,3,2,6,7],"mwf":[2,1,1],"tier":"fortitude"},"goroth":{"pts":85,"legacy":true,"kind":"h","opts":[],"stats":[6,5,5,5,6,2,2,6,6],"mwf":[2,2,2],"tier":"fortitude"},"knight_umbar":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,5],"mwf":[2,12,2],"tier":"valour","powers":[["Compel",12,4],["Drain Courage",12,4],["Transfix",12,4],["Black Dart",6,4],["Enchant Blades",12,5],["Instill Fear","Self",6]]},"betrayer":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,4],"mwf":[2,14,2],"tier":"valour","powers":[["Compel",12,4],["Drain Courage",12,4],["Transfix",12,4],["Black Dart",6,4],["Panic Steed",12,5],["Instill Fear","Self",6]]},"undying":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,4],"mwf":[2,18,0],"tier":"valour","powers":[["Compel",12,3],["Transfix",12,3],["Drain Courage",12,4],["Foil Magic",12,4],["Black Dart",6,5],["Instill Fear","Self",6]]},"shadow_lord":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,5,4],"mwf":[2,14,2],"tier":"valour","powers":[["Compel",12,3],["Fog of Disarray","Self",3],["Transfix",12,3],["Drain Courage",12,4],["Black Dart",6,5],["Instill Fear","Self",6]]},"dark_marshal":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,6,4,4,8,1,1,4,4],"mwf":[2,14,2],"tier":"valour","powers":[["Aura of Command","Self",3],["Compel",12,3],["Transfix",12,3],["Drain Courage",12,4],["Black Dart",6,5],["Instill Fear","Self",6]]},"dwimmerlaik":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,5],"mwf":[0,16,2],"tier":"valour","powers":[["Compel",12,3],["Transfix",12,3],["Curse",12,4],["Drain Courage",12,4],["Black Dart",6,5],["Instill Fear","Self",6]]},"tainted":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,4],"mwf":[2,14,2],"tier":"valour","powers":[["Compel",12,3],["Transfix",12,3],["Drain Courage",12,4],["Black Dart",6,5],["Wither",12,5],["Instill Fear","Self",6]]},"khamul":{"pts":130,"legacy":true,"kind":"h","opts":[20],"stats":[6,5,4,4,8,1,1,4,5],"mwf":[2,12,2],"tier":"valour","powers":[["Bladewrath",12,4],["Compel",12,4],["Transfix",12,4],["Drain Courage",12,5],["Black Dart",6,6],["Instill Fear","Self",6]]},"bn_marshal":{"pts":70,"legacy":false,"kind":"h","opts":[5,25],"stats":[6,5,4,4,7,2,2,5,6],"mwf":[2,1,1],"tier":"fortitude"},"mordor_shaman":{"pts":50,"legacy":false,"kind":"h","opts":[20],"stats":[6,3,5,3,5,1,2,7,7],"mwf":[1,3,1],"tier":"minor","powers":[["Fury (Mordor Orc)","Self",3],["Curse",12,4],["Transfix",12,5]]},"harad_taskmaster":{"pts":45,"legacy":false,"kind":"h","opts":[],"stats":[6,4,4,4,5,2,2,6,7],"mwf":[1,1,1],"tier":"fortitude"},"raza":{"pts":75,"legacy":false,"kind":"h","opts":[],"stats":[6,4,4,4,5,3,2,5,5],"mwf":[2,2,2],"tier":"fortitude"},"hasharin":{"pts":80,"legacy":false,"kind":"h","opts":[],"stats":[6,5,3,4,4,3,2,6,4],"mwf":[1,1,3],"tier":"fortitude"},"suladan":{"pts":120,"legacy":false,"kind":"h","opts":[25],"stats":[6,5,4,4,5,3,3,5,5],"mwf":[3,3,1],"tier":"valour"},"east_priest":{"pts":60,"legacy":false,"kind":"h","opts":[25],"stats":[6,4,4,3,5,1,2,6,6],"mwf":[1,3,1],"tier":"fortitude","powers":[["Bladewrath",6,3],["Fury (Easterling)","Self",3],["Enchant Blades",6,4]]},"amdur":{"pts":135,"legacy":false,"kind":"h","opts":[25],"stats":[6,7,4,4,6,3,3,5,5],"mwf":[3,3,1],"tier":"valour"},"dragon_knight":{"pts":70,"legacy":false,"kind":"h","opts":[25],"stats":[6,6,4,4,6,3,2,6,6],"mwf":[2,0,0],"tier":"minor"},"kata_captain":{"pts":90,"legacy":false,"kind":"h","opts":[],"stats":[6,5,4,4,7,2,2,6,5],"mwf":[2,1,1],"tier":"fortitude"},"witchking":{"pts":150,"legacy":false,"kind":"h","opts":[5,10,25,70],"stats":[6,6,4,4,8,3,1,4,4],"mwf":[3,18,3],"tier":"legend","powers":[["Compel",12,3],["Transfix",12,3],["Drain Courage",12,4],["Enchant Blades",12,4],["Black Dart",6,5],["Instill Fear","Self",5],["Your Staff is Broken",12,5]]},"gothmog":{"pts":120,"legacy":false,"kind":"h","opts":[5,20],"stats":[6,5,5,4,6,2,3,5,4],"mwf":[3,3,1],"tier":"valour"},"morannon_cap":{"pts":55,"legacy":false,"kind":"h","opts":[5,5],"stats":[6,4,5,5,6,2,2,7,7],"mwf":[2,1,1],"tier":"fortitude"},"wraith_c":{"pts":120,"legacy":false,"kind":"h","opts":[5,10,50],"stats":[6,5,4,4,8,2,1,4,4],"mwf":[2,14,2],"tier":"valour","powers":[["Compel",12,3],["Transfix",12,3],["Drain Courage",12,4],["Black Dart",6,5],["Instill Fear","Self",6]]},"mordor_cap":{"pts":45,"legacy":false,"kind":"h","opts":[],"stats":[6,4,5,4,6,2,2,7,7],"mwf":[2,1,1],"tier":"fortitude"},"enforcer":{"pts":55,"legacy":false,"kind":"h","opts":[],"stats":[6,4,5,4,6,2,2,7,6],"mwf":[1,3,1],"tier":"fortitude"},"guritz":{"pts":65,"legacy":false,"kind":"h","opts":[],"stats":[6,4,5,5,6,2,2,7,6],"mwf":[2,2,1],"tier":"fortitude"},"east_captain":{"pts":60,"legacy":false,"kind":"h","opts":[],"stats":[6,5,4,4,6,2,2,6,5],"mwf":[2,1,1],"tier":"fortitude"},"catapult":{"pts":150,"legacy":false,"kind":"h","opts":[10,20],"tier":"minor"},"siege_bow":{"pts":50,"legacy":false,"kind":"h","opts":[10],"tier":"minor"},"harad_chieftain":{"pts":50,"legacy":false,"kind":"h","opts":[5],"stats":[6,4,4,4,5,2,2,6,6],"mwf":[2,1,1],"tier":"fortitude"},"mumak_leader":{"pts":400,"legacy":false,"kind":"h","opts":[],"stats":[6,6,3,5,5,3,3,4,5],"mwf":[3,2,2],"tier":"valour"},"war_mumak":{"pts":250,"legacy":false,"kind":"h","opts":[10,15,20,20,20,25,25],"tier":"fortitude"},"watcher_karna":{"pts":9,"legacy":true,"kind":"w","opts":[1,1],"stats":[6,4,3,3,3,1,1,7,5]},"abrakhan_guard":{"pts":9,"legacy":true,"kind":"w","opts":[],"stats":[6,4,4,4,4,1,1,7,7]},"harad_raider":{"pts":11,"legacy":false,"kind":"w","opts":[1,1,2,25],"stats":[6,3,4,3,4,1,1,7,7]},"bn_warrior":{"pts":10,"legacy":false,"kind":"w","opts":[],"stats":[6,4,4,3,6,1,1,6,7]},"bn_knight":{"pts":20,"legacy":false,"kind":"w","opts":[25,25],"stats":[6,4,4,3,6,1,1,6,7]},"east_kataphrakt":{"pts":15,"legacy":false,"kind":"w","opts":[25,25],"stats":[6,4,4,3,6,1,1,7,6]},"black_dragon":{"pts":10,"legacy":false,"kind":"w","opts":[1,25],"stats":[6,4,4,3,6,1,1,6,6]},"mordor_orc":{"pts":5,"legacy":false,"kind":"w","opts":[1,1,1,1,25],"stats":[6,3,5,3,4,1,1,8,8]},"morannon_orc":{"pts":8,"legacy":false,"kind":"w","opts":[1,1,2,25],"stats":[6,3,4,4,5,1,1,8,7]},"mordor_troll":{"pts":90,"legacy":false,"kind":"w","opts":[25],"stats":[6,7,5,7,7,3,4,6,8]},"east_warrior":{"pts":8,"legacy":false,"kind":"w","opts":[1,1,2,25],"stats":[6,4,4,3,5,1,1,7,6]},"harad_warrior":{"pts":6,"legacy":false,"kind":"w","opts":[1,1,25,25],"stats":[6,3,4,3,4,1,1,7,7]}};
const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
/* ids: 0 Captain of Minas Tirith, 1-4 Warriors of Minas Tirith | 5 War Mûmak Commander (Mahud), 6 the War Mûmak (Sigils, Rappelling
   Lines), 7-9 Haradrim Warriors with bows in the Howdah, 10 Suladân, 11-12 Haradrim Warriors, 13 Raza, 14 Amdûr, 15 Black Dragon
   Warrior, 16 the Golden King, 17 Kataphrakt Captain, 18 Kataphrakt */
const EVIL = { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: [
  { hero: 'war_mumak', opts: ['mahud', 'sigils', 'rappel'], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }] },
  { hero: 'suladan', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }, { hero: 'raza', opts: [], f: [] },
  { hero: 'amdur', opts: [], f: [{ uid: 'black_dragon', n: 1 }] }, { hero: 'golden_king', opts: [], f: [] },
  { hero: 'kata_captain', opts: [], f: [{ uid: 'east_kataphrakt', n: 1 }] }] };
const CAP = 0, W1 = 1, CMD = 5, MUMAK = 6, CREW = 7, SUL = 10, HW = 11, RAZA = 13, AMDUR = 14, GK = 16, KATA = 18;
const clear = page => page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0; });
const set = (page, list) => page.evaluate(list => { const G = ENGINE.G; for (const [id, x, z, rot] of list) { const m = G.models[id]; m.x = x; m.z = z; m.alive = 1; if (rot != null) m.rot = rot; if (m.cmd != null) ENGINE.syncAboard(m); } G.ver++; }, list);
const start = async page => { await startSmall(page, { sides: { good: GOOD, evil: EVIL } }); await clear(page); };
/* one To Wound roll in a Strike; returns whether it wounded and how many queued dice were left over */
const strike = (page, src, tgt, str) => page.evaluate(async ([s, t, str]) => {
  const G = ENGINE.G, groups = [];
  const ok = await ENGINE.woundRoll({ src: G.models[s], tgt: G.models[t], str, strike: 1, groups, label: 'test' });
  return { ok, left: (window.WT_TEST_DICE || []).length, why: groups.map(g => g.label).join(' | ') };
}, [src, tgt, str]);

test.describe('profiles and list against Tabletop Admiral', () => {
  test('every profile, point cost, option, tier and power matches', async ({ app }) => {
    const r = await app.page.evaluate(TTA => {
      const out = [], A = ARMY.LOM, here = o => !o.onlyIn || o.onlyIn.includes('LOM');
      for (const [k, t] of Object.entries(TTA)) {
        const u = UNITS[k]; if (!u) { out.push(k + ' missing'); continue; }
        if (u.pts !== t.pts) out.push(`${k} points ${u.pts} vs ${t.pts}`);
        if (t.stats && JSON.stringify(u.stats) !== JSON.stringify(t.stats)) out.push(`${k} stats ${u.stats} vs ${t.stats}`);
        if (t.mwf && JSON.stringify(u.mwf) !== JSON.stringify(t.mwf)) out.push(`${k} M/W/F ${u.mwf} vs ${t.mwf}`);
        if (!!u.legacy !== t.legacy) out.push(`${k} legacy`);
        if (t.kind === 'h' && A.heroes[k] !== t.tier) out.push(`${k} tier ${A.heroes[k]} vs ${t.tier}`);
        if (t.kind === 'w' && !A.warriors.includes(k)) out.push(`${k} not a warrior`);
        if (t.powers) {
          const mine = (u.powers || []).map(([p, rng, cv]) => `${POWERS[p].naam} ${rng || 'Self'} ${cv}`).sort().join('; ');
          const theirs = t.powers.map(([p, rng, cv]) => `${p} ${rng} ${cv}`).sort().join('; ');
          if (mine !== theirs) out.push(`${k} powers: ${mine} vs ${theirs}`);
        }
        const mo = u.opts.filter(here).map(o => o.pts).sort((a, b) => a - b), to = t.opts.slice().sort((a, b) => a - b);
        if (k === 'catapult') to.push(25);   // the Troll's war drum, see above
        if (JSON.stringify(mo.sort((a, b) => a - b)) !== JSON.stringify(to.sort((a, b) => a - b))) out.push(`${k} options ${mo} vs ${to}`);
      }
      for (const k of Object.keys(A.heroes)) if (!TTA[k]) out.push(k + ' is not in TTA');
      for (const k of A.warriors) if (!TTA[k]) out.push(k + ' is not in TTA');
      // the War Mûmak and the Royal War Mûmak carry their own profiles (Rules Manual War Beasts; TTA)
      const mu = UNITS.mumak, ro = UNITS.royal_mumak;
      if (JSON.stringify(mu.stats) !== '[8,4,6,10,7,3,10,8,9]' || mu.howdah.d !== 9 || mu.howdah.w !== 5 || JSON.stringify(mu.trample) !== '[3,9]') out.push('War Mûmak');
      if (JSON.stringify(ro.stats) !== '[8,5,6,10,8,4,10,7,9]' || JSON.stringify(ro.trample) !== '[4,9]' || !ro.flags.sigils) out.push('Royal War Mûmak');
      return out;
    }, TTA);
    expect(r).toEqual([]);
  });
  test('the sample army is legal; warbands keep to their own people; the Howdah holds 12', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const chk = wbs => WTB.check('evil', { evil: wbs }, { evil: 'LOM' }, 1000).err.join(' ');
      const ok = WTB.check('evil', { evil: WTB.preset('LOM') }, { evil: 'LOM' }, 500);
      return {
        open: Object.values(OPEN_LISTS).includes('LOM'), ok: ok.err, pts: ok.pts,
        mixed: chk([{ hero: 'east_captain', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }]),
        cult: chk([{ hero: 'east_captain', opts: [], f: [{ uid: 'black_dragon', n: 2 }] }]),
        dragonOnly: chk([{ hero: 'dragon_knight', opts: [], f: [{ uid: 'east_warrior', n: 2, opt: 'sh' }] }]),
        howdah: chk([{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', n: 13 }] }]),
        crew: chk([{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_raider', n: 1 }] }]),
        wk: chk([{ hero: 'witchking', opts: [], f: [] }]),
        fine: chk([{ hero: 'war_mumak', opts: [], f: [{ uid: 'harad_warrior', n: 12, opt: 'sp' }] }, { hero: 'east_captain', opts: [], f: [{ uid: 'east_warrior', n: 4, opt: 'sh' }] }])
      };
    });
    expect(r.open).toBe(true);
    expect(r.ok).toEqual([]);
    expect(r.pts).toBeLessThanOrEqual(500);
    expect(r.mixed).toMatch(/only join the warband of a Harad Hero/);
    expect(r.cult).toMatch(/only join the warband of a Black Dragon Hero/);
    expect(r.dragonOnly).toMatch(/may only lead Black Dragon Warriors/);
    expect(r.howdah).toMatch(/holds at most 12 Haradrim Warriors/);
    expect(r.crew).toMatch(/holds only Haradrim Warriors/);
    expect(r.wk).toMatch(/must take/);
    expect(r.fine).toBe('');
  });
});

test.describe('the War Mûmak and its Howdah', () => {
  test('the crew board the Howdah; a Mahud drives from the neck; a slain Commander is replaced from the Howdah', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[MUMAK, 0, 0, 0]]);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, b = G.models[6], c = G.models[5], crew = [7, 8, 9].map(i => G.models[i]);
      const out = { start: G.sides.evil.start, cmd: b.cmd, on: crew.map(m => m.on), seats: crew.map(m => m.seat), bows: crew.map(m => m.gear.missile),
        mahud: ENGINE.U(c).name, neck: JSON.stringify(ENGINE.seatOf(c)) === JSON.stringify(ENGINE.U(b).neckSeat), high: ENGINE.seatOf(crew[0])[2] > 4 };
      ENGINE.kill(c);
      out.after = b.cmd; out.seat0 = G.models[b.cmd].seat;
      return out;
    });
    expect(r).toEqual({ start: 14, cmd: CMD, on: [MUMAK, MUMAK, MUMAK], seats: [1, 2, 3], bows: ['harbow', 'harbow', 'harbow'],
      mahud: 'Mahud Beastmaster Chieftain (War Mûmak)', neck: true, high: true, after: CREW, seat0: 0 });
    expect(app.errors).toEqual([]);
  });
  test('Sigils of Defiance: a Wound on the Mûmak or anyone in its Howdah is prevented on a 6', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[MUMAK, 0, 0, 0]]);
    const hit = v => page.evaluate(async v => { window.WT_TEST_DICE = [v]; const G = ENGINE.G; await ENGINE.wound(G.models[7], 'rider', G.models[1], []); return G.models[7].alive; }, v);
    expect(await hit(6)).toBe(1);
    expect(await hit(5)).toBe(0);
    expect(await page.evaluate(() => ENGINE.flag(ENGINE.G.models[8], 'resistMagic'))).toBeTruthy();
    expect(app.errors).toEqual([]);
  });
  test('Rappelling Lines: a crewman climbs down beside the Mûmak and may not shoot that turn; the Commander may not', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[MUMAK, 0, 0, 0]]);
    await page.evaluate(() => { const G = ENGINE.G; G.active = 'evil'; G.priority = 'evil'; });
    await dice(page, 4);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, m = G.models[7], ok = ENGINE.rappelOK(m), cmdOK = ENGINE.rappelOK(G.models[5]);
      await ENGINE.rappelDown(m, 6, 0);
      return { ok, cmdOK, on: m.on, rap: m.st.rappelled, out: ENGINE.edge(m, G.models[6]) < .2, alive: m.alive };
    });
    expect(r).toEqual({ ok: true, cmdOK: false, on: null, rap: 1, out: true, alive: 1 });
    expect(app.errors).toEqual([]);
  });
});

test.describe('the special rules of the Legions', () => {
  test('Poisoned Attacks re-roll a natural 1 To Wound; plain Haradrim Warriors only poison their arrows', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[SUL, 0, 0], [HW, 2, 0], [W1, 1, 1]]);
    await page.evaluate(() => { ENGINE.G.models[10].M = 0; });
    await dice(page, 1, 6);
    expect((await strike(page, SUL, W1, 6)).ok).toBe(true);
    await page.evaluate(() => { ENGINE.G.models[1].alive = 1; ENGINE.G.models[1].w = 1; });
    await dice(page, 1, 6);
    const r = await strike(page, HW, W1, 6);
    expect(r).toMatchObject({ ok: false, left: 1 });
    expect(app.errors).toEqual([]);
  });
  test('Bring the City to its Knees: a Hero re-rolls a natural 1 To Wound against an enemy Hero; Durtuz wounds a Hero on a natural 5', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[AMDUR, 0, 0], [RAZA, 1, 0], [CAP, 0, 1]]);
    await page.evaluate(() => { const G = ENGINE.G; G.models[14].M = 0; G.models[13].M = 0; G.models[0].F = 0; G.models[0].w = 3; });
    await dice(page, 1, 6);
    expect((await strike(page, RAZA, CAP, 9)).ok).toBe(true);   // Raza: the 1 is re-rolled into a 6
    await dice(page, 5);
    expect((await strike(page, AMDUR, CAP, 1)).ok).toBe(true);   // Durtuz: S1 against D7 would need a 6 and a 5
    await dice(page, 5);
    expect((await strike(page, RAZA, CAP, 1)).ok).toBe(false);
    expect(app.errors).toEqual([]);
  });
  test('The Serpent’s Weapon: Raza has +2 Fight only in a fight with his chosen Hero', async ({ app }) => {
    const { page } = app;
    await start(page);
    await page.evaluate(() => { window.__f0 = ENGINE.S(ENGINE.G.models[13]).f; window.__p = ENGINE.serpentTarget(); });
    await page.click('#modal button[data-v="0"]');   // the player secretly picks the Captain
    const r = await page.evaluate(async () => {
      await window.__p;
      const G = ENGINE.G, z = G.models[13], t = G.sides.evil.razaT, f0 = window.__f0;
      z.x = 0; z.z = 0; G.models[0].x = 0; G.models[0].z = 1.05; const near = ENGINE.S(z).f;
      G.models[0].z = 20; G.models[1].x = 0; G.models[1].z = 1.05; const other = ENGINE.S(z).f;
      return { t, f0, near, other };
    });
    expect(r).toEqual({ t: CAP, f0: r.f0, near: r.f0 + 2, other: r.f0 });
    expect(app.errors).toEqual([]);
  });
  test('Riches Beyond Renown: the Golden King spends Will to make an enemy Hero fail a Courage Test it had passed', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[GK, 0, 0], [CAP, 0, 6]]);
    await page.evaluate(() => {
      const G = ENGINE.G, c = G.models[0]; c.M = 0; c.W = 0; const need = ENGINE.S(c).c - ENGINE.courageBonus(c, 'test');
      window.WT_TEST_DICE = [Math.ceil(need / 2), Math.floor(need / 2)]; window.__w0 = ENGINE.will(G.models[16]);
      window.__c = ENGINE.courage(c, 'test', []);
    });
    await page.click('#modal button[data-v="y"]');
    const r = await page.evaluate(async () => ({ ok: await window.__c, spent: window.__w0 - ENGINE.will(ENGINE.G.models[16]) }));
    expect(r).toEqual({ ok: false, spent: 1 });
    expect(app.errors).toEqual([]);
  });
  test('Unyielding Combat Stance keeps Amdûr on his feet on a 4+; The Gleaming Horde adds 1 to a Shieldwall Kataphrakt’s horse', async ({ app }) => {
    const { page } = app;
    await start(page);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, a = G.models[14], k = G.models[18];
      window.WT_TEST_DICE = [4]; ENGINE.knockDown(a); const up = !a.prone;
      window.WT_TEST_DICE = [3]; ENGINE.knockDown(a); const down = !!a.prone;
      const d0 = ENGINE.partD(k, 'mount'); k.fx.shieldwall = 1; const d1 = ENGINE.partD(k, 'mount');
      return { up, down, horse: d1 - d0 };
    });
    expect(r).toEqual({ up: true, down: true, horse: 1 });
    expect(app.errors).toEqual([]);
  });
  test('The Lord of Blades answers an enemy Heroic Strike with a free one', async ({ app }) => {
    const { page } = app;
    await start(page);
    await set(page, [[AMDUR, 0, 0], [CAP, 0, 1.05]]);
    const r = await page.evaluate(() => { const dec = { 0: 'Heroic Strike' }; ENGINE.lordOfBlades(dec, 'fight'); const far = { 0: 'Heroic Strike' }; ENGINE.G.models[0].z = 10; ENGINE.lordOfBlades(far, 'fight'); return [dec[14], far[14]]; });
    expect(r).toEqual(['Heroic Strike', undefined]);
    expect(app.errors).toEqual([]);
  });
});

/* the Mûmak War Leader rides the Royal War Mûmak */
test('Imposing Presence: the Mûmak War Leader cancels an enemy Heroic Move within 12" on a 4+, once a turn', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: { good: GOOD, evil: { key: 'LOM', gen: 'x', warbands: [{ hero: 'mumak_leader', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }] } } });
  await clear(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, b = G.models.find(m => m.uid === 'royal_mumak'), l = G.models.find(m => m.uid === 'mumak_leader');
    b.x = 0; b.z = 0; ENGINE.syncAboard(b); G.models[0].x = 0; G.models[0].z = 8;
    window.WT_TEST_DICE = [4]; const dec = { 0: 'Heroic Move' }; ENGINE.imposingPresence(dec);
    const again = { 0: 'Heroic Move' }; ENGINE.imposingPresence(again);
    return { on: l.on === b.id, cmd: b.cmd === l.id, cancelled: !dec[0], second: again[0] };
  });
  expect(r).toEqual({ on: true, cmd: true, cancelled: true, second: 'Heroic Move' });
  expect(app.errors).toEqual([]);
});
