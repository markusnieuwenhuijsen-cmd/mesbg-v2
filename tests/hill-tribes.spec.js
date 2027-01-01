// Usurpers of Edoras (UE) and Besiegers of the Hornburg (BH) as Tabletop Admiral lists them: the unit lists, who may lead whom,
// the army rules and the rules of Freca, Wulf, Targg, Lord Thorne, Shank, Wrot and the Snow Troll. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const FRECA = 'Freca, Lord of the West March', WULF = 'Wulf, High Lord of the Hill Tribes';
const MEN = { key: 'KR', gen: 'Captain of Rohan', warbands: [wb('cap_rohan', [one('w_rohan', 'sh', 4)])] };
const UE = { key: 'UE', gen: FRECA, warbands: [wb('freca', [one('hill_tribesman', 'ls', 3), one('hill_tribesman', 'bow'), one('crebain')]), wb('targg', [one('hill_tribesman', '2h')]), wb('thorne', [one('rohirrim_traitor', 'shts', 2), one('rohirrim_traitor', 'hornts'), one('rohirrim_traitor', 'banner'), one('rohirrim_traitor', 'bow'), one('rohirrim_traitor')]), wb('hill_chieftain'), wb('wulf', [], ['horse'])] };
const BH = { key: 'BH', gen: WULF, warbands: [wb('wulf', [one('hill_tribesman', 'sp', 2), one('hill_tribesman', 'banner'), one('hill_tribesman', 'fb'), one('hill_tribesman', 'lsfb')]), wb('targg'), wb('shank')] };
const TRIBE = 'lsfb2,bow1,fb1,ls1,sp1,2h1,banner25,bannerls26,horn25,hornls26';

test('the lists: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'UE', ['freca', 'wulf', 'targg', 'thorne', 'hill_chieftain', 'hill_tribesman', 'rohirrim_traitor'])).toEqual({
    heroes: { freca: '80|valour|', wulf: '110|valour|horse20', targg: '80|fortitude|horse20', thorne: '70|fortitude|', hill_chieftain: '40|fortitude|ls5,2h5', war_mumak: '250|minor|rocks20,sigils20,tusk20,foul15,rappel10' },
    warriors: { hill_tribesman: '5|' + TRIBE, crebain: '20|', rohirrim_traitor: '6|hornts28,banner25,shts3,bow1,sh1', harad_warrior: '6|bow1,sp1' },
    rules: ['Whipped into a frenzy', 'Barbarous Killers', 'Composition'],
    fresh: {
      freca: '80|25|6,5,4,4,6,2,2,6,6|3,2,1|Man,Dunland,Infantry|Hatred (Rohan),Dunlending Heritage,Claim the Throne|Heroic Challenge,Heroic Strength',
      wulf: '110|25|6,6,3,4,5,3,3,5,5|3,3,2|Man,Dunland,Infantry|General Hunter,Hatred (Rohan),The Usurper King|Heroic Challenge,Heroic Strength,Heroic Strike',
      targg: '80|25|6,5,4,4,5,2,2,6,4|2,2,2|Man,Dunland,Infantry|Hatred (Rohan),Master of Battle (4+),Dunlending Commander|Heroic Defence,Heroic March',
      thorne: '70|25|6,5,4,4,6,2,2,6,6|2,2,1|Man,Rohan,Infantry|Hatred (Rohan),Traitor of Rohan,Edoras Shall Fall|Heroic Challenge',
      hill_chieftain: '40|25|6,4,4,4,4,2,2,6,7|2,1,1|Man,Dunland,Infantry|Hatred (Rohan)|Heroic March',
      hill_tribesman: '5|25|6,3,4,3,3,1,1,7,8||Man,Dunland,Infantry|Hatred (Rohan)|', rohirrim_traitor: '6|25|6,3,4,3,4,1,1,7,6||Man,Rohan,Infantry|Hatred (Rohan),Spear Mastery|'
    },
    open: ['Usurpers of Edoras,evil,lotr'], untold: []
  });
  expect(await listOf(app.page, 'BH', ['shank', 'wrot', 'snow_troll'])).toEqual({
    heroes: { wulf: '110|legend|horse20', targg: '80|fortitude|horse20', hill_chieftain: '40|fortitude|ls5,2h5', shank: '150|minor|' },
    warriors: { hill_tribesman: '5|' + TRIBE, crebain: '20|' },
    rules: ['Wulf’s Revenge', 'The Promise of Wealth', 'Shank & Wrot', 'Composition'],
    fresh: {
      shank: '150|25|6,4,4,4,5,2,2,7,7|2,3,1|Orc,Mordor,Infantry|Loot the Bodies,Call ‘the Beast’|Heroic Strike',
      wrot: '0|25|6,4,5,4,5,3,2,6,9|1,1,1|Orc,Mordor,Infantry|Loot the Bodies,Tasty Fingers|Heroic Strength',
      snow_troll: '0|50|6,6,4,6,7,3,3,5,8||Troll,Mordor,Infantry,Monster|Dominant (3),Mountain Dweller,Terror,Horned Charge|'
    },
    open: ['Besiegers of the Hornburg,evil,lotr'], untold: []
  });
  // the same units keep their full options elsewhere
  expect(await app.page.evaluate(() => ['war_mumak', 'harad_warrior'].flatMap(u => UNITS[u].opts.filter(o => (o.notIn || []).includes('UE')).map(o => o.id)).join())).toBe('gnarled,mahud,banner,horn');
});

test('composition: the General, the warbands of Lord Thorne and the War Mûmak, and the sample armies', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, ...f) => ({ hero, opts: [], f: f.map(([uid, n = 1, opt = '']) => ({ uid, opt, n })) }), c = (key, ...evil) => WTB.check('evil', { evil }, { evil: key }, 2000);
    const p = key => { const q = WTB.check('evil', { evil: WTB.preset(key) }, { evil: key }, 500); return [q.err, q.gen, q.pts >= 480 && q.pts <= 500]; }, h = ['hill_tribesman', 1];
    return { ue: c('UE', w('targg'), w('wulf'), w('freca')).gen, noFreca: [c('UE', w('targg', h), w('wulf', h)).err, c('UE', w('targg'), w('wulf')).gen], mumak: c('UE', w('freca'), w('war_mumak', ['harad_warrior', 2, 'sp'])).err, mumakOk: c('UE', w('wulf'), w('war_mumak', ['harad_warrior', 6, 'sp'])).err,
      crew: c('UE', w('wulf'), w('war_mumak', h)).err, traitor: c('UE', w('wulf', ['rohirrim_traitor'])).err, thorne: c('UE', w('wulf'), w('thorne', h)).err, harad: c('UE', w('wulf', ['harad_warrior', 1, 'sp'])).err,
      bh: [c('BH', w('targg'), w('wulf')).gen, c('BH', w('targg')).err], shank: [c('BH', w('wulf'), w('shank')).err, c('BH', w('wulf'), w('shank')).models, c('BH', w('wulf'), w('shank', h)).err.length], legend: c('BH', w('wulf', ['hill_tribesman', 18])).err, presets: [p('UE'), p('BH')] };
  });
  expect(r).toEqual({ ue: FRECA, noFreca: [[], WULF], mumak: ['Usurpers of Edoras cannot include both Freca and a War Mûmak of Harad.'], mumakOk: [], crew: ['The Howdah of War Mûmak of Harad holds only Haradrim Warriors.'],
    traitor: ['Rohirrim Traitors may only join Lord Thorne’s warband.'], thorne: ['Only Rohirrim Traitors may join Lord Thorne’s warband.'], harad: ['Haradrim Warriors may only be the crew of a War Mûmak.'],
    bh: [WULF, [`Besiegers of the Hornburg must include ${WULF}, who is always the General.`]], shank: [[], 4, 1], legend: [], presets: [[[], FRECA, true], [[], WULF, true]] });
});

test('on the table: every model has its sculpt, Shank brings Wrot and the Snow Troll, and there is room on all maps', async ({ app }) => {
  const { page, errors } = app, out = {};
  for (const evil of [UE, BH]) {
    await emptyTable(page, { good: MEN, evil });
    out[evil.key] = await page.evaluate(() => { const ms = ENGINE.G.models.filter(m => m.side === 'evil'); return [ms.filter(m => !FigModel.covers(m)).map(m => m.uid), ms.filter(m => /hill_tribesman|traitor|wulf/.test(m.uid)).map(FigModel.kindOf).join(), ms.slice(-3).map(m => [m.uid, m.tier || null, ENGINE.isHero(m)].join())]; });
  }
  expect(out.UE.slice(0, 2)).toEqual([[], 'shield,shield,shield,archer,twohand,sword,sword,hornblower,banner,archer,sword,mounted'.replace('sword,sword,hornblower', 'shield,shield,hornblower')]);
  expect(out.BH).toEqual([[], 'hero,spear,spear,sword,brand,shieldBrand', ['shank,minor,true', 'wrot,minor,true', 'snow_troll,minor,false']]);
  for (const key of ['UE', 'BH']) expect(await deployBad(page, MEN, key, key === 'UE' ? FRECA : WULF, { preset: await page.evaluate(k => WTB.preset(k), key) })).toEqual([]);
  expect(errors).toEqual([]);
});

test('Dunlending Heritage and Edoras Shall Fall: +1 Fight within 6 inches', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: UE });
  expect(await page.evaluate(() => {
    const x = ENGINE, G = x.G, F = m => x.S(m).f, fr = at('freca', 0, 0), t = g('hill_tribesman'), c = g('crebain'), ta = g('targg'), th = at('thorne', 60, 0), tr = g('rohirrim_traitor'), o = {};
    const all = () => [F(t), F(c), F(ta), F(tr)]; o.far = all(); gap(t, fr, 5.9); gap(ta, fr, 1); gap(c, fr, 3); gap(tr, th, 5.9); G.phase = 'move'; o.move = all(); G.phase = 'fight'; G.ver++; o.fight = all(); gap(t, fr, 6.2); gap(tr, th, 6.2); o.out = [F(t), F(tr)]; return o;
  })).toEqual({ far: [3, 2, 5, 3], move: [4, 3, 5, 3], fight: [4, 3, 5, 4], out: [3, 3] });
  expect(errors).toEqual([]);
});

test('Barbarous Killers and The Promise of Wealth: +1 To Wound, and The Usurper King re-rolls 1s against a Hero', async ({ app }) => {
  const { page, errors } = app, mod = l => [...new Set(l.map(w => w.join()))];
  await emptyTable(page, { good: MEN, evil: UE });
  // Hatred (Rohan) is +1 already; against the Hero Barbarous Killers adds another. Lord Thorne is no Dunland model
  expect(mod(await fight(page, { good: [['cap_rohan', 0]], evil: [['hill_tribesman', 0], ['thorne', 0, 2]], win: 'evil' }))).toEqual(['thorne,cap_rohan,4,1', 'hill_tribesman,cap_rohan,3,2']);
  expect(mod(await fight(page, { good: [['w_rohan', 0]], evil: [['hill_tribesman', 0]], win: 'evil' }))).toEqual(['hill_tribesman,w_rohan,3,1']);
  const reroll = tgt => page.evaluate(async tgt => { const x = ENGINE, s = at('wulf', 0, 0), t = g(tgt); t.F = 0; t.M = 0; s.M = 0; t.w = t.wMax = 5; x.G.phase = 'fight'; window.WT_TEST_DICE = [1, 6, 6]; await x.woundRoll({ src: s, str: 4, tgt: t, part: 'rider', strike: 1, groups: [], label: '' }); const w = t.w; window.WT_TEST_DICE = []; return w; }, tgt);
  expect([await reroll('cap_rohan'), await reroll('w_rohan')]).toEqual([4, 5]);
  await emptyTable(page, { good: MEN, evil: BH });
  expect(await page.evaluate(() => { const x = ENGINE, G = x.G, a = at('hill_tribesman', 0, 0), w = at('wulf', 2, 0), s = at('snow_troll', -2, 0), t = g('cap_rohan'), all = () => [a, w, s].map(m => x.hillMod(m, t)), o = [all()]; G.obj = [{ id: 1, kind: 'obj', x: 0, z: 2, r: .5 }]; G.ver++; o.push(all()); return o; })).toEqual([[0, 0, 0], [1, 0, 0]]);
  expect(errors).toEqual([]);
});

test('Whipped into a frenzy: a natural 6 ignores the Wound, only for the Hill Tribes of Usurpers of Edoras', async ({ app }) => {
  const { page, errors } = app, go = list => page.evaluate(async list => { const out = []; ENGINE.G.phase = 'shoot'; for (const [u, d] of list) { const m = g(u); m.F = 0; m.w = m.wMax = 3; window.WT_TEST_DICE = [d]; await ENGINE.wound(m, 'rider', null, []); out.push(m.w); } window.WT_TEST_DICE = []; return out; }, list);
  await emptyTable(page, { good: MEN, evil: UE });
  expect(await go([['hill_tribesman', 6], ['hill_tribesman', 5], ['hill_chieftain', 6], ['freca', 6]])).toEqual([3, 2, 3, 2]);
  await emptyTable(page, { good: MEN, evil: BH });
  expect(await go([['hill_tribesman', 6]])).toEqual([2]);
  expect(errors).toEqual([]);
});

test('Claim the Throne: once the enemy General falls within 6 inches, Freca is a banner for Dunland models', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: UE });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, k = at('cap_rohan', 0, 0), fr = g('freca'), t = g('hill_tribesman'), tr = g('rohirrim_traitor'), e = g('w_rohan'), o = {}, f = { good: [e.id], evil: [t.id, tr.id], sup: { good: [], evil: [] } };
    k.F = 0; G.phase = 'fight'; gap(fr, k, 7); k.w = 1; await x.wound(k, 'rider', null, []); o.far = [k.alive, fr.throne || 0];
    k.alive = 1; k.w = 1; gap(fr, k, 5.9); await x.wound(k, 'rider', null, []); o.near = [k.alive, fr.throne || 0];
    gap(t, fr, 5.9); tr.x = t.x + 1; tr.z = t.z; G.ver++; const b = x.bannerFor(f, 'evil'); o.who = b && [...b].map(i => G.models[i].uid); gap(t, fr, 6.2); o.out = x.bannerFor(f, 'evil'); return o;
  });
  expect(r).toEqual({ far: [0, 0], near: [0, 1], who: ['hill_tribesman'], out: null });
  expect(errors).toEqual([]);
});

test('Dunlending Commander: only on a turn when Priority was won and given away', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: UE });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, ta = at('targg', 0, 0), t = g('hill_tribesman'), e = g('w_rohan'), o = [];
    const roll = async () => { e.w = e.wMax = 5; G.phase = 'fight'; window.WT_TEST_DICE = [1, 6]; await x.woundRoll({ src: t, str: 3, tgt: e, part: 'rider', strike: 1, groups: [], label: '' }); window.WT_TEST_DICE = []; return 5 - e.w; };
    gap(t, ta, 5.9); o.push(await roll()); G.gaveWay = { side: 'evil', turn: G.turn }; o.push(await roll()); gap(t, ta, 6.2); o.push(await roll()); gap(t, ta, 2); ta.alive = 0; G.ver++; o.push(await roll()); ta.alive = 1; G.turn++; o.push(await roll()); return o;
  });
  expect(r).toEqual([0, 1, 0, 0, 0]);
  // the real roll for Priority: Evil wins it and gives it away, or keeps it
  for (const [give, want] of [['good', true], ['evil', false]]) {
    await page.evaluate(() => { const G = ENGINE.G; G.gaveWay = null; G.models.forEach(m => { m.alive = m.uid === 'targg' || m.uid === 'cap_rohan' ? 1 : 0; }); G.phase = 'end'; window.WT_TEST_DICE = [1, 6]; ENGINE.newTurn(); });
    await page.locator(`#modal button[data-v="${give}"]`).click();
    await page.waitForFunction(() => ENGINE.G.phase === 'move');
    expect(await page.evaluate(() => !!ENGINE.G.gaveWay && ENGINE.G.gaveWay.side === 'evil')).toBe(want);
  }
  expect(errors).toEqual([]);
});

test('Wulf’s Revenge: he must Charge when he Moves, and once per game challenges the enemy General for free', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BH });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, w = at('wulf', 0, 0), e = at('w_rohan', 0, 5), k = g('cap_rohan'), o = {}; G.active = 'evil'; G.phase = 'move';
    await x.doMove(w, 4, 0); o.stuck = [w.x, x.forcedCharges(w).map(m => m.uid).join()]; e.x = 40; G.ver++; await x.doMove(w, 2, 0); o.free = w.x; if (G.cur != null) x.finishActivation(w);
    G.phase = 'fight'; w.M = 0; o.tiers = [x.tierRank(k) < x.tierRank(w), x.challengeTargets(w).length]; gap(k, w, 6.5); o.far = x.canDeclare(w, 'Heroic Challenge', 'fight'); gap(k, w, 5.5); o.near = [x.canDeclare(w, 'Heroic Challenge', 'fight'), x.heroicCost(w, 'Heroic Challenge')];
    o.wrong = x.revengeFoe(g('targg')); o.used = await x.wulfsRevenge(w); G.ctrl.good = 'ai'; await x.issueChallenge(w, G.models[w.st.revenge]); G.ctrl.good = 'human'; o.chal = [G.chal.length, G.models[G.chal[0].tgt].uid]; G.chal = []; o.again = [x.canDeclare(w, 'Heroic Challenge', 'fight'), w.M]; return o;
  });
  expect(r).toEqual({ stuck: [0, 'w_rohan'], free: 2, tiers: [true, 0], far: false, near: [true, 0], wrong: null, used: true, chal: [1, 'cap_rohan'], again: [false, 0] });
  // in Usurpers of Edoras he is free to go where he likes, and has no such Challenge
  await emptyTable(page, { good: MEN, evil: UE });
  expect(await page.evaluate(() => { const x = ENGINE, w = at('wulf', 0, 0); at('cap_rohan', 0, 5); return [x.forcedCharges(w).length, x.revengeFoe(w)]; })).toEqual([0, null]);
  expect(errors).toEqual([]);
});

test('The Usurper King: Engaged with a Hero he re-rolls one Duel dice when he is losing', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BH });
  const go = foe => page.evaluate(async foe => {
    const x = ENGINE, G = x.G, keep = AI.combatOptions; AI.combatOptions = () => ({}); away(); for (const m of G.models) { m.M = 0; m.F = 0; m.w = m.wMax = 9; }
    const w = at('wulf', 0, 0), e = g(foe); gap(e, w, .01); G.phase = 'fight'; G.active = G.priority = 'evil'; G.fights = []; G.ver++; x.pairCombats(); G.log.length = 0;
    G.ctrl.good = G.ctrl.evil = 'ai'; window.WT_TEST_DICE = (foe === 'cap_rohan' ? [6, 5] : [6]).concat([2, 1, 3], Array(200).fill(2)); await x.openCombat(G.fights[0]);
    G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep; window.WT_TEST_DICE = []; return G.log.filter(l => /Usurper King/.test(l.t || l.m || JSON.stringify(l))).length;
  }, foe);
  expect([await go('cap_rohan'), await go('w_rohan')]).toEqual([1, 0]);
  expect(errors).toEqual([]);
});

test('Shank & Wrot: Mordor and Dunland gain nothing from each other’s Heroic Actions and Stand Fast', async ({ app }) => {
  const { page } = app;
  await emptyTable(page, { good: MEN, evil: BH });
  expect(await page.evaluate(() => { const x = ENGINE, [w, t, s, r, b] = ['wulf', 'hill_tribesman', 'shank', 'wrot', 'snow_troll'].map(u => g(u)); return [[w, t], [w, s], [s, t], [s, b], [s, r], [w, b]].map(([a, c]) => [x.heroicFor(a, c), x.heroicFor(a, c, true)].join()); }))
    .toEqual(['true,true', 'false,false', 'false,false', 'true,true', 'true,true', 'false,false']);
});

test('Call ‘the Beast’ and Horned Charge: for a Will Point the Snow Troll must Charge, is Fearless and re-rolls', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BH });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, s = at('shank', 0, 0), b = g('snow_troll'), e = g('w_rohan'), o = {}; G.active = 'evil'; G.phase = 'move'; gap(b, s, 5.5); G.ctrl.evil = 'ai';
    o.nobody = [(await x.callBeast(s), b.st.called || 0), s.W]; gap(e, b, 4); o.calm = [x.forcedCharges(b).length, !!x.flag(b, 'fearless'), x.S(b).f, x.S(b).a]; gap(b, s, 6.5); gap(e, b, 4); o.far = x.calledBeast(s); gap(b, s, 5.5); gap(e, b, 4);
    await x.beginActivation(s); o.called = [s.W, b.st.called, !!x.flag(b, 'fearless'), x.forcedCharges(b).map(m => m.uid).join()]; x.finishActivation(s); await x.doMove(b, b.x + 3, b.z); o.charge = [!!b.st.charged, x.S(b).f, x.S(b).a]; if (G.cur != null) x.finishActivation(b);
    G.ctrl.evil = 'human'; e.w = e.wMax = 5; G.phase = 'fight'; window.WT_TEST_DICE = [1, 6]; await x.woundRoll({ src: b, str: 6, tgt: e, part: 'rider', strike: 1, groups: [], label: '' }); o.wound = e.w; window.WT_TEST_DICE = []; return o;
  });
  expect(r).toEqual({ nobody: [0, 3], calm: [0, false, 6, 3], far: null, called: [2, 1, true, 'w_rohan'], charge: [true, 7, 4], wound: 4 });
  expect(errors).toEqual([]);
});

test('Loot the Bodies and Tasty Fingers: trinkets are Victory Points, a slain enemy gives a Wound back', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: BH });
  const r = await page.evaluate(async () => {
    const x = ENGINE, G = x.G, s = g('shank'), w = g('wrot'), sd = G.sides.evil, vp = () => x.scoreVP().rows.evil.filter(q => /trinket/.test(q[0])).map(q => q[1]).join(), o = {}; G.ctrl.evil = 'ai'; G.phase = 'fight';
    const slay = async (m, n, ...d) => { const e = g('w_rohan', n); e.alive = 1; e.w = 1; window.WT_TEST_DICE = d; await x.wound(e, 'rider', m, []); const left = window.WT_TEST_DICE.length; window.WT_TEST_DICE = []; return left; };
    o.none = vp(); await slay(s, 0, 6); await slay(s, 1, 5); o.one = [sd.trinkets, vp()]; w.w = 1; await slay(w, 2, 1, 3); o.fail = w.w; await slay(w, 2, 6, 4); o.back = [w.w, sd.trinkets]; w.F = 0; await slay(w, 3, 1, 4); o.fate = w.F; o.whole = await slay(w, 3, 1, 4); sd.trinkets = 9; o.max = vp(); G.phase = 'shoot'; o.shot = await slay(s, 0, 6); s.alive = 0; G.ver++; o.wrot = vp(); w.alive = 0; G.ver++; o.dead = vp(); return o;
  });
  expect(r).toEqual({ none: '', one: [1, '1'], fail: 1, back: [2, 2], fate: 1, whole: 1, max: '5', shot: 1, wrot: '5', dead: '' });
  expect(errors).toEqual([]);
});

for (const [evil, scenario, map] of [['UE', 'domination', 'classic'], ['BH', 'to_the_death', 'forest'], ['UE', 'reconnoitre', 'ruins'], ['BH', 'hold_ground', 'pass']]) test(`the NPC plays ${evil} through a whole battle (${scenario})`, async ({ app }) => {
  test.setTimeout(240000);
  await seedNpc(app.page, seedOf(`${evil} ${scenario}`));
  expect(await npcBattle(app.page, 'KR', evil, scenario, map)).toEqual(['over', true]);
  expect(app.errors).toEqual([]);
});
