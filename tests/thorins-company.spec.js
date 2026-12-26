// Thorin's Company as Tabletop Admiral lists it: profiles, composition, army rules and the special rules of every member. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const ALL = ['balin', 'dwalin', 'fili', 'kili', 'bifur', 'bofur', 'bombur', 'ori', 'nori', 'dori', 'oin', 'gloin', 'bilbo_tc'];
/* the whole Company against orcs; every model far from the others until a test places it */
const start = async (page, { opts = ['orcrist', 'oak'], f = ALL.map(uid => ({ uid, opt: uid === 'bilbo_tc' ? 'stingring' : '', n: 1 })), more = [], evil, scenario } = {}) => {
  await startSmall(page, { scenario, sides: {
    good: { key: 'TC', gen: 'Thorin Oakenshield', warbands: [{ hero: 'thorin', opts, f }, ...more] },
    evil: evil || { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 5 }, { uid: 'uruk_scout', opt: '', n: 2 }] }] } } });
  await page.evaluate(() => {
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
    window.fight = async (who, pre) => {
      const G = ENGINE.G; G.phase = 'fight'; G.priority = 'good'; ENGINE.pairCombats(); const f = G.fights.find(f => f.good.includes(who.id)); if (pre) pre(f);
      window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human';
      return { lost: f.lost, dice: window.__duelDice.good.map(d => d.v), str: window.__wounds.map(w => w.str) };
    };
  });
};

test('profiles and options', async ({ app }) => {
  const r = await app.page.evaluate(() => Object.fromEntries(['thorin', ...Object.keys(ARMY.TC.tiers)].map(k => { const u = UNITS[k]; return [k, [u.pts, u.stats.join(), u.mwf.join(), u.heroics.map(h => h.slice(7)).join(), u.opts.map(o => o.id + o.pts).join()].join(' | ')]; })));
  expect(r).toEqual({
    thorin: '100 | 5,6,4,4,7,3,3,4,5 | 3,3,3 | Defence,March,Strength,Strike | orcrist10,oak5',
    balin: '40 | 5,4,4,4,5,1,2,4,4 | 1,3,2 | Defence,Resolve | ', dwalin: '95 | 5,6,4,5,6,2,2,4,5 | 2,2,2 | Strength,Strike | ',
    fili: '50 | 5,5,3,4,5,2,2,5,6 | 2,1,2 | Strength,Strike | ', kili: '50 | 5,5,3,4,5,2,2,5,6 | 2,1,2 | Accuracy,Strike | ',
    bifur: '45 | 5,4,3,4,5,2,2,5,7 | 1,1,2 | Strength | ', bofur: '45 | 5,4,4,4,5,2,2,5,6 | 2,1,2 | Resolve | ', bombur: '45 | 5,4,4,4,4,2,3,6,6 | 1,3,2 | Defence | ',
    ori: '40 | 5,3,3,3,4,1,2,6,6 | 1,2,2 | Accuracy | ', nori: '55 | 5,5,4,4,5,2,2,5,5 | 2,1,2 | Strike | ', dori: '55 | 5,5,4,4,5,2,2,5,5 | 2,2,2 | Resolve | ',
    oin: '50 | 5,4,4,4,4,1,2,4,6 | 1,5,1 | Defence | ', gloin: '85 | 5,6,4,4,7,3,2,4,5 | 2,2,2 | Strength,Strike | ',
    bilbo_tc: '55 | 4,3,3,2,3,1,2,4,4 | 2,3,3 | Defence,Resolve,Strike | sting5,ring0,stingring5',
    gandalf_tc: '170 | 6,5,4,4,5,2,3,3,3 | 3,6,3 | Channelling,Defence,Resolve,Strike | ', radagast_tc: expect.stringMatching(/^145 \| 6,5,4,4,5,2,3,3,4 \| 3,6,3 \| Channelling,Defence/)
  });
});

test('composition: Thorin leads the Company, the Eagles need Gandalf', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), chk = (...good) => WTB.check('good', { good }, { good: 'TC' }, 2000);
    const all = ['balin', 'dwalin', 'fili', 'kili', 'bifur', 'bofur', 'bombur', 'ori', 'nori', 'dori', 'oin', 'gloin', 'bilbo_tc', 'gandalf_tc', 'radagast_tc'].map(u => [u]);
    return { all: chk(w('thorin', all), w('gwaihir', [['great_eagle', 2]])), none: chk(w('gwaihir', [])).err, eagle: chk(w('thorin'), w('gwaihir')).err, twice: chk(w('thorin', [['oin', 2]])).err,
      swap: chk(w('thorin', [['gandalf_tc'], ['great_eagle']])).err, swap2: chk(w('thorin', [['gandalf_tc']]), w('gwaihir', [['oin']])).err };
  });
  expect(r.all.err).toEqual([]); expect(r.all.gen).toBe('Thorin Oakenshield'); expect(r.all.pts).toBe(100 + 12 * 0 + 655 + 55 + 170 + 145 + 400);
  expect(r.none.join()).toContain('must include Thorin'); expect(r.eagle).toEqual(['The Eagles only join Thorin’s Company if the army includes Gandalf the Grey.']);
  expect(r.twice.join()).toContain('only be taken once'); expect(r.swap.join()).toContain('Gwaihir’s warband'); expect(r.swap2.join()).toContain('Thorin’s warband');
});

test('Family Ties: Might, Will and Fate of a relative within 3"', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 4, 4);
  const r = await page.evaluate(async () => {
    const oin = at(g('oin'), 0, 0), gl = at(g('gloin'), 3, 0), b = g('balin'), E = ENGINE, out = {};
    out.near = [E.might(oin), E.will(gl), E.fateOf(oin), E.might(b)];
    E.spendMight(oin, 2); out.might = [oin.M, gl.M];                 // his own first
    gl.kinFirst = 1; E.spendMight(gl, 0); await E.wound(gl, 'rider', null, []); out.fate = [oin.F, gl.F, gl.w];
    at(gl, 9, 0); out.far = [E.might(oin), E.will(gl), E.fateOf(oin)];
    return out;
  });
  expect(r).toEqual({ near: [3, 7, 3, 1], might: [0, 1], fate: [0, 2, 2], far: [0, 2, 0] });
});

test('relatives who counted on the same Might Point: the second declaration falls away', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const o = at(g('oin'), 0, 0), gl = at(g('gloin'), 2, 0), G = ENGINE.G; o.M = 1; gl.M = 0; at(g('orc_w'), 0, 5);
    const keep = AI.heroics; AI.heroics = (p, s) => s === 'good' ? { [o.id]: 'Heroic Move', [gl.id]: 'Heroic Move' } : {}; G.ctrl.good = G.ctrl.evil = 'ai';
    const dec = await ENGINE.declareHeroics('move'); AI.heroics = keep; G.ctrl.good = G.ctrl.evil = 'human'; return [Object.keys(dec).length, o.M, gl.M];
  });
  expect(r).toEqual([1, 0, 0]);
});

test('March to the Lonely Mountain: any Dwarf, paid with Will, only without Eagles', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const c = u => ENGINE.canDeclare(g(u), 'Heroic March', 'move'); g('ori').M = 0; const a = [c('ori'), c('bombur'), c('bilbo_tc'), c('thorin')]; g('ori').W = 0; return a.concat(c('ori')); });
  expect(r).toEqual([true, true, false, true, false]);
  await page.evaluate(() => { window.showed = null; window.p = ENGINE.declareHeroics('move'); });
  await page.evaluate(() => { const i = document.querySelector(`#box input[name="h${g('bombur').id}"][value="Heroic March"]`); i.checked = true; document.querySelector('#box [data-v="ok"]').click(); });
  expect(await page.evaluate(async () => { const d = await window.p, b = g('bombur'); return [d[b.id], b.M, b.W]; })).toEqual(['Heroic March', 1, 2]);
  await start(page, { f: [{ uid: 'gandalf_tc', opt: '', n: 1 }, { uid: 'ori', opt: '', n: 1 }], more: [{ hero: 'gwaihir', opts: [], f: [] }] });
  expect(await page.evaluate(() => ENGINE.canDeclare(g('ori'), 'Heroic March', 'move'))).toBe(false);
});

test('a long-term deposit: Dwarves within 3" of the chosen objective count as 2', async ({ app }) => {
  const { page } = app; await start(page, { scenario: 'domination' });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; ENGINE.setupObjectives(); G.obj.push({ id: 7, kind: 'obj', x: 10, z: 10, r: .5 }); at(g('oin'), 10, 13); at(g('bilbo_tc'), 13, 10);
    const q = await drive(() => ENGINE.longTermDeposit(), ['7']), D = ENGINE.dominance;
    return { q: q.asked, dep: G.sides.good.deposit, d: [D(g('oin')), D(g('bilbo_tc')), D(g('bombur')), D(g('ori'))] };
  });
  expect(r).toEqual({ q: ['“We’re making a long-term deposit”'], dep: 7, d: [2, 1, 2, 1] });
});

test('Longbeard: a Will Point for a new Priority roll', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 5, 4);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, b = g('balin'), roll = (x, y, ans) => drive(() => ENGINE.rerollPriority(x, y, null), ans); G.turn = 1;
    const a = await roll(2, 4, ['balin']), w1 = b.W, c = await roll(2, 4, ['n']), d = await roll(5, 4);
    return [a.out, w1, c.out, d.asked.length, b.W];
  });
  expect(r).toEqual([{ g: 5, e: 4 }, 2, { g: 2, e: 4 }, 0, 2]); expect(await diceLeft(page)).toBe(1);
});

test('shared wargear: Thorin’s Oakenshield, Dwalin’s Grasper & Keeper and Bofur’s Mattock', async ({ app }) => {
  const { page } = app; await start(page);
  const kit = await page.evaluate(() => ({ thorin: [!!g('thorin').gear.oakenshield, !!g('thorin').gear.orcrist, ENGINE.S(g('thorin')).d], dwalin: [!!g('dwalin').gear.grasper, ENGINE.S(g('dwalin')).a], bofur: ENGINE.hasMattock(g('bofur')), oin: ENGINE.hasMattock(g('oin')) }));
  expect(kit).toEqual({ thorin: [true, true, 8], dwalin: [true, 3], bofur: true, oin: false });
  // Dwalin (the NPC picks Grasper & Keeper, not two-handed) rolls three dice, and a natural 6 To Wound takes both Wounds of the Captain
  await dice(page, 6, 6, 6, 1, 1, 6, 1, 1);
  const r = await page.evaluate(async () => {
    const d = g('dwalin'), c = g('orc_cap'); duel(d, c); c.w = 2; c.F = 0; c.M = 0; d.M = 0;
    const x = await fight(d); return [x.dice, x.str.length, c.alive];
  });
  expect(r).toEqual([[6, 6, 6], 1, 0]);
});

test('Combat Synergy: Kili and Fili swap places and each re-roll one Duel dice', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const f = g('fili'), k = g('kili'), o = g('orc_w'), G = ENGINE.G; duel(f, o); at(k, 0, 1.5);
    const q = await drive(() => ENGINE.combatSynergy('fight'), ['y']);
    return { q: q.asked, pos: [k.z, f.z], eng: [ENGINE.engaged(k), ENGINE.engaged(f)], syn: [k.syn, f.syn], moved: !!k.st.moved, again: (await drive(() => ENGINE.combatSynergy('fight'), ['n'])).asked.length };
  });
  expect(r).toEqual({ q: ['Combat Synergy'], pos: [0, 1.5], eng: [true, false], syn: [1, 1], moved: false, again: 1 });
  // Kili 1, 2 against a 4: he re-rolls the 1 once, to a 6; then two Strikes
  await dice(page, 1, 2, 4, 6, 1, 1, 1, 1);
  const d = await page.evaluate(async () => { const k = g('kili'); k.M = g('fili').M = 0; const x = await fight(k); return [x.lost, k.synDuel]; });
  expect(d).toEqual(['evil', 1]);
});

test('Thorin: the Company re-rolls natural 1s To Wound within 6"; Orcrist: +Terror and D3 Wounds against Orcs, Goblins and Uruk-hai', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const t = at(g('thorin'), 0, 0), n = at(g('nori'), 5, 0), o = at(g('orc_w'), 5, -10), u = g('uruk_scout'), cap = g('orc_cap'), E = ENGINE, out = {};
    const w = async src => { window.WT_TEST_DICE = [1, 1]; await E.woundRoll({ src, str: 4, tgt: o, strike: 1, noMight: 1, groups: [], label: 'x' }); return 2 - window.WT_TEST_DICE.length; };
    out.near = await w(n); at(n, 9, 0); out.far = await w(n); out.self = await w(t);
    out.terror = [o, u].map(e => E.terrorOf(t, e)).concat(E.terrorOf(n, o)); out.elven = E.elvenArms(t); out.bane = [E.baneVs(t, o), E.baneVs(t, u), E.baneVs(n, o)];
    window.WT_TEST_DICE = [6, 5]; cap.F = 0; await E.woundRoll({ src: t, str: 4, tgt: cap, strike: 1, noMight: 1, bane: E.baneVs(t, cap), groups: [], label: 'x' }); out.cap = [cap.alive, cap.lost];
    return out;
  });
  expect(r).toEqual({ near: 2, far: 1, self: 2, terror: [true, true, false], elven: true, bane: ['Orc', 'Uruk-hai', null], cap: [0, 2] });
});

test('A Good Sort and Axe Mastery: more Attacks; Dori re-rolls every 1', async ({ app }) => {
  const { page } = app; await start(page);
  await dice(page, 1, 1, 3, 4, 5, 2, 1, 1, 1);   // three dice near Ori, the orc 4, the two re-rolls
  const r = await page.evaluate(async () => {
    const d = g('dori'), o = g('orc_w'), a = ENGINE.S(d).a; duel(d, o); at(g('ori'), 3, 0); d.M = 0; const b = ENGINE.S(d).a, x = await fight(d), G = ENGINE.G, gl = g('gloin');
    const o1 = g('orc_w', 1), o2 = g('orc_w', 2), two = []; at(gl, 20, 0); at(o1, 20, -1.01); G.ver++; ENGINE.pairCombats(); two.push(ENGINE.S(gl).a); at(o2, 20, 1.01); ENGINE.pairCombats(); two.push(ENGINE.S(gl).a);
    return { a, b, lost: x.lost, two };
  });
  expect(r).toEqual({ a: 2, b: 3, lost: 'evil', two: [3, 4] });
});

test('Reading the Portents: Oin spends Will for one Duel dice at a time', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 2, 2, 5, 3, 6, 1, 1, 1);   // Nori 2 2, the orc 5; first re-roll 3, second 6
  const r = await page.evaluate(async () => { const n = g('nori'), o = g('oin'); duel(n, g('orc_w')); at(o, 6, 0); n.M = 0; const x = await fight(n); return [x.lost, o.W]; });
  expect(r).toEqual(['evil', 3]);
});

test('Embedded Axe: one Strength 4 Strike instead of his Strikes; the freed axe gives a free Heroic Move', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 6, 6, 2, 6);
  const r = await page.evaluate(async () => {
    const b = g('bifur'), o = g('orc_w'); duel(b, o); AI.headbutt = () => o; const x = await fight(b), out = { str: x.str, dead: !o.alive, free: b.axeFree };
    window.WT_TEST_DICE = [4, 3, 3, 3]; b.M = 0; b.st = {}; ENGINE.G.phase = 'move'; await ENGINE.freedAxe(); out.move = [b.st.freeMove, ENGINE.canDeclare(b, 'Heroic Move', 'move')];
    b.st = {}; await ENGINE.freedAxe(); return Object.assign(out, { fail: [b.st.freeMove || 0, ENGINE.canDeclare(b, 'Heroic Move', 'move')] });
  });
  expect(r).toEqual({ str: [4], dead: true, free: 1, move: [1, true], fail: [0, false] });
});

test('Hearing Trumpet: 5+ declares the same Heroic Action for free, a 1 costs a Will Point or his Move', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 5, 1, 1, 3);
  const r = await page.evaluate(async () => {
    const o = at(g('oin'), 0, 0), c = at(g('orc_cap'), 0, -5); o.M = 0; const run = async () => { const dec = { [c.id]: 'Heroic Move' }, free = new Set(), q = await drive(() => ENGINE.hearingTrumpet(dec, 'move', [], free), ['y']); return [dec[o.id] || '', free.has(o.id), o.W, o.st.stunned || 0, q.asked[0]]; };
    const a = await run(), b = await run(); o.W = 0; const d = await run(), mv = ENGINE.moveBudget(o); o.st = {}; const e = await run(); at(c, 0, -9); return [a, b, d, mv, e, (await drive(() => ENGINE.hearingTrumpet({ [c.id]: 'Heroic Move' }, 'move', [], new Set()))).asked.length];
  });
  expect(r).toEqual([['Heroic Move', true, 5, 0, 'Hearing Trumpet'], ['', false, 4, 0, 'Hearing Trumpet'], ['', false, 0, 1, 'Hearing Trumpet'], 0, ['', false, 0, 0, 'Hearing Trumpet'], 0]);
});

test('Healing Herbs and Raising Spirits: once per turn in the Activation; Lumbering', async ({ app }) => {
  const { page } = app; await start(page); await dice(page, 4, 4, 6, 1);
  const r = await page.evaluate(async () => {
    const oin = at(g('oin'), 0, 0), th = at(g('thorin'), 1.01, 0), bo = at(g('bombur'), 4, 0), E = ENGINE, G = E.G; th.w = 1; th.W = 1; const ids = l => l.map(m => m.uid);
    const a = [ids(E.herbTargets(oin)), ids(E.spiritTargets(bo))];
    await drive(() => E.companyCare(oin, 'herbs'), [String(th.id)]); E.finishActivation(oin); const again = E.herbTargets(oin).length;
    await drive(() => E.companyCare(bo, 'spirits'), [String(th.id)]);
    return { a, w: th.w, W: th.W, again, act: [oin.st.act, bo.st.act], move: [E.canDeclare(bo, 'Heroic Move', 'move'), E.canDeclare(g('nori'), 'Heroic Move', 'move')] };
  });
  expect(r).toEqual({ a: [['thorin'], ['thorin']], w: 2, W: 2, again: 0, act: [2, 1], move: [false, true] });
});

test('Ori: the sling, Deadeye and Chronicler', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const o = at(g('ori'), 0, 0), cap = at(g('orc_cap'), 0, -9), E = ENGINE, G = E.G, out = {}; G.phase = 'shoot';
    out.shots = [E.shotsAllowed(o)]; o.st.moved = 2; out.shots.push(E.shotsAllowed(o), E.shootBar(o)); o.st.moved = 3; out.shots.push(E.shootBar(o)); o.st = {};
    cap.w = 1; cap.F = 0; o.M = 0; window.WT_TEST_DICE = [6]; await drive(() => E.doShoot(o, cap)); out.dead = [cap.alive, window.WT_TEST_DICE.length, o.M];
    // a friend in sight slays a Hero: he chooses the point; when he has lost nothing, somebody else gets it
    const n = at(g('nori'), 4, 0), cap2 = at(g('orc_cap'), 0, -9); n.W = 0; n.M = 1; out.q = (await drive(() => E.chronicler(n, cap2), ['W'])).asked; out.nori = [n.M, n.W];
    n.M = 2; n.W = 1; o.F = 1; out.q2 = (await drive(() => E.chronicler(n, cap2), [String(o.id)])).asked; out.ori = o.F; return out;
  });
  expect(r).toEqual({ shots: [2, 1, '', 'moved more than half'], dead: [0, 0, 1], q: ['Chronicler'], nori: [1, 1], q2: ['Chronicler'], ori: 2 });
});

test('Steadfast: near Bofur a Hero of the Company ignores a power on a 3+, after his Resist Test', async ({ app }) => {
  const { page } = app; await start(page, { evil: { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [{ uid: 'orc_w', opt: '', n: 2 }] }] } });
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, s = at(g('saruman'), 0, -8), n = at(g('nori'), 0, 0), pw = UNITS.saruman.powers.find(p => p[0] === 'transfix') ? 'transfix' : 'compel', out = [pw]; at(g('bofur'), 3, 0); n.W = 0; s.M = 0;
    G.active = 'evil'; G.priority = 'evil'; const cast = async (...d) => { s.st = { act: 1 }; G.cur = s.id; n.fx = {}; window.WT_TEST_DICE = d; await drive(() => ENGINE.castResolve(s, pw, 3, 1, n)); return [!!n.fx.transfix, window.WT_TEST_DICE.length]; };
    out.push(await cast(6, 3), await cast(6, 2)); at(g('bofur'), 9, 0); out.push(await cast(6)); return out;
  });
  expect(r).toEqual(['transfix', [false, 0], [true, 0], [true, 0]]);
});

test('Bilbo: no Sauron’s Will, and the last of the army does not succumb to the Ring', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, b = at(g('bilbo_tc'), 0, 0); b.ringOn = 1; await ENGINE.beginActivation(b); const will = b.st.ringWill || 0;
    for (const m of G.models) if (m.side === 'good' && m !== b) m.alive = 0; await ENGINE.endPhase(); return [will, b.gear.sting, b.gear.ring, b.alive];
  });
  expect(r).toEqual([0, 1, 1, 1]);
});

test('Dwalin, Bofur and the throwing Dwarves carry their weapons', async ({ app }) => {
  const { page } = app; await start(page);
  const r = await page.evaluate(() => { const E = ENGINE, m = u => [E.mType(g(u)), g(u).gear.missile || '']; g('thorin'); return { th: [E.mType(g('thorin')), E.S(g('thorin')).d, E.hasShield(g('thorin'))], dw: m('dwalin'), bo: m('bofur'), bi: [...m('bifur'), g('bifur').gear.spear], gl: m('gloin'), ki: m('kili'), fi: m('fili'), balin: m('balin') }; });
  expect(r).toEqual({ th: ['hah', 8, true], dw: ['hah', ''], bo: ['2h', ''], bi: ['hah', 'stones2', 1], gl: ['hand', 'tweapon'], ki: ['hand', 'dwarfbow'], fi: ['hand', 'tweapon'], balin: ['hah', ''] });
});

test.describe('Radagast’s Sleigh', () => {
  const sleigh = page => start(page, { f: [{ uid: 'radagast_tc', opt: 'sleigh', n: 1 }, { uid: 'oin', opt: '', n: 1 }] });
  test('one model that joins the two profiles, for 35 points', async ({ app }) => {
    const { page } = app; await sleigh(page);
    const r = await page.evaluate(() => {
      const s = g('radagast_sleigh'), S = ENGINE.S(s), pts = opt => WTB.check('good', { good: [{ hero: 'thorin', opts: [], f: [{ uid: 'radagast_tc', opt, n: 1 }] }] }, { good: 'TC' }, 2000);
      return { S: [S.mv, S.f, S.s, S.d, S.a, S.c, S.i], w: s.w, mwf: [s.M, s.W, s.F], staff: s.staff, foot: [s.foot.uid, s.foot.w], dom: ENGINE.dominance ? ENGINE.dominance(s) : 3, pts: pts('sleigh').pts - pts('').pts, err: pts('sleigh').err, r: s.r, hc: ENGINE.canDeclare(s, 'Heroic Combat', 'fight') };
    });
    expect(r).toEqual({ S: [10, 5, 4, 3, 4, 3, 4], w: 4, mwf: [3, 6, 3], staff: 1, foot: ['radagast_tc', 3], dom: 3, pts: 35, err: [], r: 2.12, hc: false });
  });

  test('Chariot Charge: two Strength 4 hits on everyone it meets, and he may still use a power after it', async ({ app }) => {
    const { page } = app; await sleigh(page); await dice(page, 6, 1, 1);
    const r = await page.evaluate(async () => {
      const s = g('radagast_sleigh'), a = g('orc_w'), b = g('orc_w', 1); at(s, 20, 18); s.rot = Math.PI; at(a, 20, 13); at(b, 20, 11); window.__wounds = [];
      await ENGINE.chariotCharge(s, 20, 0, { through: true });
      return { alive: [a.alive, b.alive], hits: window.__wounds.map(w => w.str), charged: s.st.charged, touch: ENGINE.touching(s, b), wood: ENGINE.costMul(s, ...(w => [w.x, w.z])(ENGINE.AREAS.find(a => a.kind === 'wood'))), open: ENGINE.G.cur === s.id, act: s.st.act };
    });
    expect(r).toEqual({ alive: [0, 1], hits: [4, 4, 4], charged: 1, touch: true, wood: 1, open: true, act: 1 });
  });

  test('Transfix and Compel take hold of the driver: the Sleigh stays where it is and cannot act', async ({ app }) => {
    const { page } = app;
    const r = [];
    for (const key of ['transfix', 'compel']) {
      await sleigh(page);
      r.push(await page.evaluate(async key => {
        const s = g('radagast_sleigh'), c = g('orc_cap'); at(s, 20, 18); at(c, 20, 10); const was = [s.x, s.z];
        await ENGINE.applyPower(c, key, s, []); return [!!ENGINE.canActivate(s), s.x === was[0] && s.z === was[1], !!ENGINE.G.compel];
      }, key));
    }
    expect(r).toEqual([[true, true, false], [true, true, false]]);
  });

  test('when it is wrecked Radagast goes on on foot with his own Wounds, his powers and his staff', async ({ app }) => {
    const { page } = app; await sleigh(page); await dice(page, 1);
    const r = await page.evaluate(async () => {
      const s = g('radagast_sleigh'); at(s, 0, 8); s.w = 1; s.F = 0; s.M = 0; await ENGINE.wound(s, 'rider', null, []);
      return [s.uid, s.alive, s.w, s.prone, s.staff, !!UNITS[s.uid].powers, s.W, s.r];
    });
    expect(r).toEqual(['radagast_tc', 1, 3, 1, 1, true, 6, .5]);
  });
});
