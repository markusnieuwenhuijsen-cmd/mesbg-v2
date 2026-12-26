// Erebor Reclaimed as Tabletop Admiral lists it: Thorin, King Under the Mountain, the twelve Champions of Erebor, the army rules and Bofur's Troll Brute.
// The dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const CH = ['balin', 'dwalin', 'fili', 'kili', 'bifur', 'bofur', 'bombur', 'ori', 'nori', 'dori', 'oin', 'gloin'].map(n => n + '_ch');
const ORCS = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 5 }] }] };
const lead = (hero, opts = [], f = []) => ({ hero, opts, f });
/* Thorin and all Champions against orcs; every model far from the others until a test places it */
const start = async (page, { warbands = [lead('thorin_king', ['orcrist']), ...CH.map(h => lead(h))], evil = ORCS, scenario } = {}) => {
  await startSmall(page, { scenario, sides: { good: { key: 'ER', gen: 'Thorin Oakenshield, King Under the Mountain', warbands }, evil } });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    ENGINE.G.models.forEach((m, i) => { m.x = -66 + i * 7; m.z = m.side === 'good' ? 60 : -60; }); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (m, x, z) => { m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; return m; };
    /* run something that asks questions: each answer clicks the button with that value; the titles of the questions come back */
    window.drive = async (fn, answers = []) => {
      const asked = [], left = answers.slice(); let done = false, err = null;
      const p = Promise.resolve(fn()).then(v => { done = true; return v; }, e => { done = true; err = e; });
      for (let k = 0; k < 400 && !done; k++) {
        await new Promise(r => setTimeout(r, 5));
        const b = document.getElementById('box');
        if (document.getElementById('modal').hidden || b.querySelector('#duelGo')) continue;
        asked.push(b.querySelector('h3').textContent);
        if (!left.length) throw new Error('unexpected question: ' + b.textContent);
        const v = left.shift(), btn = b.querySelector(`[data-v="${v}"]`); if (!btn) throw new Error('no answer ' + v + ' in ' + b.textContent);
        btn.click();
      }
      if (err) throw err; if (!done) throw new Error('stuck');
      return { asked, left: left.length, out: await p };
    };
    /* a and b in contact at the middle of the table, b.z below a */
    window.duel = (a, b, x = 0, z = 0) => { at(a, x, z); at(b, x, z - a.r - b.r - .01); };
    /* a Combat resolved by the NPC, with the given choices at its start instead of its own */
    window.fight = async (who, opts = {}) => {
      const G = ENGINE.G, keep = AI.combatOptions; AI.combatOptions = side => side === 'good' ? opts : {};
      G.phase = 'fight'; G.priority = 'good'; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(who.id));
      window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep;
      return { lost: f.lost, dice: window.__duelDice.good.map(d => d.v), str: window.__wounds.map(w => w.str) };
    };
  });
};

test('profiles and options', async ({ app }) => {
  const r = await app.page.evaluate(ids => Object.fromEntries(ids.map(k => { const u = UNITS[k]; return [k, [u.pts, u.stats.join(), u.mwf.join(), u.heroics.map(h => h.slice(7)).join(), u.opts.map(o => o.id + o.pts).join()].join(' | ')]; })), ['thorin_king', ...CH]);
  expect(r).toEqual({
    thorin_king: '130 | 5,7,4,4,8,3,3,4,5 | 3,3,1 | Challenge,March,Strength,Strike | orcrist10',
    balin_ch: '60 | 5,4,4,4,8,2,2,4,4 | 1,3,2 | Defence,Resolve | ', dwalin_ch: '110 | 5,6,4,5,8,2,2,4,5 | 3,2,2 | Strength,Strike | ',
    fili_ch: '70 | 5,5,3,4,8,2,2,5,6 | 3,2,1 | Strength,Strike | ', kili_ch: '70 | 5,5,3,4,8,2,2,5,6 | 3,2,1 | Challenge,Strike | ',
    bifur_ch: '65 | 5,5,3,4,8,2,2,5,7 | 1,2,2 | Strength | ', bofur_ch: '65 | 5,5,4,4,8,2,2,5,6 | 2,1,2 | Resolve | brute100', bombur_ch: '60 | 5,4,4,4,7,2,3,6,6 | 1,3,2 | Defence | ',
    ori_ch: '50 | 5,4,3,3,7,2,2,6,6 | 2,2,2 | Defence | ', nori_ch: '75 | 5,5,4,4,9,3,2,5,5 | 2,2,2 | Strike | ', dori_ch: '75 | 5,5,4,4,8,2,2,5,5 | 2,2,2 | Resolve,Strength | ',
    oin_ch: '60 | 5,4,4,4,8,2,2,4,6 | 1,5,1 | Defence | ', gloin_ch: '100 | 5,6,4,4,8,3,2,4,5 | 3,2,3 | Strength,Strike | '
  });
});

test('composition: Heroes of three tiers, Iron Hills Warriors, every named Dwarf once; the Troll Brute costs 100 points', async ({ app }) => {
  const r = await app.page.evaluate(CH => {
    const w = (hero, opts = [], f = []) => ({ hero, opts, f }), chk = (...good) => WTB.check('good', { good }, { good: 'ER' }, 3000);
    const all = chk(w('thorin_king', ['orcrist']), ...CH.map(h => w(h)), w('dain'), w('iron_hills_captain')), iw = { uid: 'iron_hills_warrior', opt: 'shsp', n: 6 };
    const a = chk(w('thorin_king'), w('bofur_ch')), b = chk(w('thorin_king'), w('bofur_ch', ['brute']));
    return { all: all.err, gen: all.gen, tiers: Object.values(ARMY.ER.heroes).reduce((o, t) => (o[t] = (o[t] || 0) + 1, o), {}), warriors: ARMY.ER.warriors,
      ok: chk(w('thorin_king', [], [iw]), w('iron_hills_captain', [], [iw])).err, twice: chk(w('dwalin_ch'), w('dwalin_ch')).err.length > 0, brute: [b.pts - a.pts, b.models - a.models, b.err], none: chk(w('iron_hills_captain')).err };
  }, CH);
  expect(r).toEqual({ all: [], gen: 'Thorin Oakenshield, King Under the Mountain', tiers: { legend: 1, valour: 5, fortitude: 9 }, warriors: ['iron_hills_warrior'], ok: [], twice: true, brute: [100, 1, []], none: [] });
});

test('“The Dwarves, they’re rallying”: every Infantry Hero may March, and Infantry can Charge after it', async ({ app }) => {
  const { page } = app; await start(page, { warbands: [lead('thorin_king', [], [{ uid: 'iron_hills_warrior', opt: '', n: 2 }]), lead('ori_ch'), lead('bofur_ch', ['brute'])] });
  const r = await page.evaluate(async () => {
    const E = ENGINE, o = at(g('ori_ch'), 2, 18), w = at(g('iron_hills_warrior'), 0, 20), e = at(g('orc_w'), 0, 12), out = {};
    out.may = [E.canDeclare(o, 'Heroic March', 'move'), E.canDeclare(g('orc_cap'), 'Heroic March', 'move')];
    w.st.atDouble = o.id; e.st.atDouble = g('orc_cap').id; out.bar = [E.noMarchCharge(w), E.noMarchCharge(e), E.rallies(g('bofur_brute'))]; e.st = {};
    out.reach = E.moveBudget(w); await drive(() => E.doCharge(w, e)); out.charge = [E.touching(w, e), w.st.charged]; return out;
  });
  expect(r).toEqual({ may: [true, true], bar: [false, true, false], reach: 8, charge: [true, 1] });
});

test('“To the King!”: natural 1s To Wound are re-rolled while the army started with Infantry Heroes only', async ({ app }) => {
  const { page } = app, out = [];
  const roll = () => page.evaluate(async () => {
    const o = at(g('orc_w'), 0, -9), n = at(g('thorin_king'), 0, 0), w = async (src, tgt, strike) => { window.WT_TEST_DICE = [1, 1]; await ENGINE.woundRoll({ src, str: 4, tgt, strike, noMight: 1, groups: [], label: 'x' }); return 2 - window.WT_TEST_DICE.length; };
    return [await w(n, o, 1), await w(n, o, 0), await w(o, n, 1)];
  });
  for (const second of [lead('gloin_ch'), lead('gloin_ch', [], [{ uid: 'iron_hills_warrior', opt: '', n: 1 }]), lead('bofur_ch', ['brute'])]) { await start(page, { warbands: [lead('thorin_king'), second] }); out.push(await roll()); }
  expect(out).toEqual([[2, 1, 1], [1, 1, 1], [1, 1, 1]]);
});

test('Family Ties between Champions, and not with a cousin', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const o = at(g('oin_ch'), 0, 0), gl = at(g('gloin_ch'), 3, 0), d = at(g('dwalin_ch'), 0, 3), E = ENGINE; const near = [E.might(o), E.will(gl), E.fateOf(o), E.might(d)]; at(gl, 9, 0); return near.concat(E.might(o)); });
  expect(r).toEqual([4, 7, 4, 3, 1]);
});

test('Sworn Protector: a Champion passes every Courage Test while Thorin lives', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 1, 1, 1, 1);
  const r = await page.evaluate(async () => { const n = g('nori_ch'), t = async () => { n.M = n.W = 0; return !!(await ENGINE.courage(n, 'x', [])); }; const a = await t(), left = window.WT_TEST_DICE.length; g('thorin_king').alive = 0; return [a, left, await t()]; });
  expect(r).toEqual([true, 4, false]);
});

test('Du Bekar: Dwarves within 3" of Thorin have a banner', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => {
    const n = g('nori_ch'), t = g('thorin_king'), G = ENGINE.G, ban = x => { at(t, x, 0); G.phase = 'fight'; ENGINE.pairCombats(); const b = ENGINE.bannerFor(G.fights.find(f => f.good.includes(n.id)), 'good'); return !!(b && b.has(n.id)); };
    duel(n, g('orc_w')); const near = ban(3.9); return [near, ban(4.2)];
  });
  expect(r).toEqual([true, false]);
});

test('Ancestral Fury: a free Heroic Combat on the turn that Thorin Charged', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const t = g('thorin_king'), E = ENGINE; t.M = 0; duel(t, g('orc_w')); E.G.phase = 'fight'; const a = E.canDeclare(t, 'Heroic Combat', 'fight'); t.st.charged = 1; return [a, E.canDeclare(t, 'Heroic Combat', 'fight'), E.heroicCost(t, 'Heroic Combat')]; });
  expect(r).toEqual([false, true, 0]);
});

test('Orcrist: +Terror and D3 Wounds against Orcs, only when he carries it', async ({ app }) => {
  const { page } = app, out = [];
  for (const opts of [['orcrist'], []]) { await start(page, { warbands: [lead('thorin_king', opts)] }); out.push(await page.evaluate(() => { const t = g('thorin_king'), o = g('orc_w'); return [ENGINE.terrorOf(t, o), ENGINE.baneVs(t, o)]; })); }
  expect(out).toEqual([[true, 'Orc'], [false, null]]);
});

test('The King’s Axemen: +1 Strength when Dwalin wins, D3 less Defence when he loses, only near Thorin', async ({ app }) => {
  const { page } = app; await start(page);
  const won = await page.evaluate(async () => {
    const d = g('dwalin_ch'), o = g('orc_w'); duel(d, o); d.M = 0; const far = ENGINE.axemenNear(d); at(g('thorin_king'), 4, 0);
    window.WT_TEST_DICE = [6, 6, 6, 1, 1, 1, 1, 1, 1, 1]; const x = await fight(d, { ['axe' + d.id]: true }); return [far, ENGINE.axemenNear(d), x.lost, x.str[0], d.st.axemen || 0];
  });
  expect(won).toEqual([false, true, 'evil', 6, 0]);
  await start(page);
  const lost = await page.evaluate(async () => {
    const d = g('dwalin_ch'), o = g('orc_w'); duel(d, o); d.M = 0; d.F = 0; at(g('thorin_king'), 4, 0); let low = 0; const D0 = ENGINE.S(d).d; let v = 0;
    Object.defineProperty(d.st, 'axeLow', { configurable: true, get: () => v, set: n => { v = n; low = Math.max(low, n); } });
    // three dice of his own, the orc 6, the re-roll for Thorin's banner (Du Bekar), the D3, the Strike
    window.WT_TEST_DICE = [1, 1, 2, 6, 1, 5, 1, 1, 1]; const x = await fight(d, { ['axe' + d.id]: true }); return [x.lost, low, ENGINE.S(d).d === D0];
  });
  expect(lost).toEqual(['good', 3, true]);
});

test('Protect the Young: no -1 for two-handed weapons near Ori, but not for Ori himself', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 5, 5, 4, 1, 1, 1);
  const r = await page.evaluate(async () => {
    const b = g('balin_ch'), o = at(g('ori_ch'), 7, 0), E = ENGINE; duel(b, g('orc_w')); b.M = 0; const near = [E.freeTwoHanded(b), E.freeTwoHanded(o)], x = await fight(b);
    at(o, 7.2, 0); return near.concat(x.dice.join(), E.freeTwoHanded(b), E.freeTwoHanded(g('dwalin_ch')));
  });
  expect(r).toEqual([true, false, '5,5', false, true]);
});

test('Flail: Bombur strikes every enemy in the Combat once', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 6, 6, 1, 1, 1, 6, 6, 6);
  const r = await page.evaluate(async () => {
    const b = at(g('bombur_ch'), 0, 0), o = [0, 1, 2].map(n => g('orc_w', n)); at(o[0], 0, -1.01); at(o[1], .9, .47); at(o[2], -.9, .47); b.M = 0; const x = await fight(b); return [x.lost, o.map(m => m.alive), x.str.length];
  });
  expect(r).toEqual(['evil', [0, 0, 0], 3]); expect(await diceLeft(page)).toBe(0);
});

test('the care of Oin, Bombur, Ori and Bofur is for Erebor Heroes, not for the Iron Hills', async ({ app }) => {
  const { page } = app; await start(page, { warbands: [lead('thorin_king'), lead('oin_ch'), lead('bombur_ch'), lead('ori_ch'), lead('bofur_ch'), lead('nori_ch'), lead('iron_hills_captain')] });
  const r = await page.evaluate(async () => {
    const E = ENGINE, oin = at(g('oin_ch'), 0, 0), bo = at(g('bombur_ch'), 3, 0), t = at(g('thorin_king'), 1.01, 0), c = at(g('iron_hills_captain'), -1.01, 0), ids = l => l.map(m => m.uid), out = {};
    t.w = c.w = 1; t.W = c.W = 0; out.care = [ids(E.herbTargets(oin)), ids(E.spiritTargets(bo))];
    window.WT_TEST_DICE = [4, 4]; await drive(() => E.companyCare(oin, 'herbs'), [String(t.id)]); await drive(() => E.companyCare(bo, 'spirits'), [String(t.id)]); out.after = [t.w, t.W];
    const cap = at(g('orc_cap'), 0, -9); at(g('ori_ch'), 0, 4); c.M = 0; t.M = 0; out.iron = (await drive(() => E.chronicler(c, cap))).asked.length; await drive(() => E.chronicler(t, cap), ['M']); out.might = t.M;
    at(g('bofur_ch'), 0, 2); window.WT_TEST_DICE = [3, 3]; out.stead = [!!(await E.steadfast(t, 'x', [])), !!(await E.steadfast(c, 'x', []))]; return out;
  });
  expect(r).toEqual({ care: [['thorin_king'], ['thorin_king']], after: [2, 1], iron: 0, might: 1, stead: [true, false] });
});

test('A Good Sort, Axe Mastery, Weapon Master, Combat Synergy and the wargear of the Champions', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const E = ENGINE, d = at(g('dori_ch'), 0, 0), a = E.S(d).a; at(g('nori_ch'), 3, 0); const out = { dori: [a, E.S(d).a] };
    const f = g('fili_ch'), k = g('kili_ch'); duel(f, g('orc_w'), 20, 0); at(k, 20, 1.5); out.syn = (await drive(() => E.combatSynergy('fight'), ['y'])).asked; out.pos = [k.z, f.z];
    out.gear = Object.fromEntries(['bifur_ch', 'bofur_ch', 'ori_ch', 'nori_ch', 'dwalin_ch', 'bombur_ch', 'oin_ch'].map(u => [u, [E.mType(g(u)), g(u).gear.missile || '', E.hasShield(g(u)), !!g(u).gear.grasper].join()])); out.def = E.S(g('nori_ch')).d; return out;
  });
  expect(r).toEqual({ dori: [2, 3], syn: ['Combat Synergy'], pos: [0, 1.5], def: 9, gear: { bifur_ch: '2h,stones2,false,false', bofur_ch: '2h,tweapon,false,false', ori_ch: '2h,tweapon,false,false', nori_ch: 'hand,tweapon,true,false', dwalin_ch: 'hah,,false,true', bombur_ch: 'hah,,false,false', oin_ch: 'hand,,true,false' } });
});

test.describe('Bofur’s Troll Brute', () => {
  test.use({ http: true });
  test('Bofur is its Commander, sits in the saddle and tramples', async ({ app }) => {
    const { page, errors } = app; await start(page, { warbands: [lead('thorin_king'), lead('bofur_ch', ['brute'])] }); await dice(page, 6, 6, 6, 6, 6, 6);
    const r = await page.evaluate(async () => {
      const E = ENGINE, b = g('bofur_brute'), c = g('bofur_ch'), o = g('orc_cap'); at(b, 0, 0); b.rot = 0; E.syncAboard(b); at(o, 0, 5); o.w = 9; o.F = 0; const out = { on: c.on === b.id, cmd: b.cmd === c.id, r: b.r, kind: FigModel.kindOf(b), side: b.side };
      await E.doTrample(b, 0, 10); out.lost = 9 - o.w; out.ride = Math.hypot(c.x - b.x, c.z - b.z) < .5; return out;
    });
    expect(r).toEqual({ on: true, cmd: true, r: 1.6, kind: 'hero', side: 'good', lost: 2, ride: true });
    await dice(page, 1, 1, 1, 1, 1, 1, 1, 1);
    expect(await page.evaluate(async () => { const b = g('bofur_brute'), c = g('bofur_ch'); ENGINE.kill(b); await ENGINE.beastSlain(b, []); return [c.on, !!c.alive, !!c.prone]; })).toEqual([null, true, true]);
    expect(errors).toEqual([]);
  });
});

test('every Champion has his own sculpt', async ({ app }) => {
  const r = await app.page.evaluate(ids => ids.map(u => FigModel.covers({ uid: u, side: 'good', gear: {} })), ['thorin_king', 'bofur_brute', ...CH]);
  expect(r).toEqual(Array(14).fill(true));
});
