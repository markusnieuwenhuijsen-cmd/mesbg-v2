// Defenders of Erebor and the Men of Dale as Tabletop Admiral lists them: units, options, warbands, army rules and the rules of the Heroes of Dale.
// The Lords of Erebor and the Champions have their own spec files. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const SIDES = {
  good: { key: 'DE', gen: 'Brand, King of Dale', warbands: [
    wb('brand', [], [one('dale_warrior', 'sh'), one('dale_warrior', 'shsp'), one('dale_warrior', 'bow'), one('dale_warrior', 'banner'), one('dale_warrior', 'horn'), one('dale_warrior'), one('dale_knight', '', 2)]),
    wb('bard2'), wb('dale_captain'), wb('dain_king', [], [one('iron_hills_warrior', 'shsp', 2)]), wb('thorin3')] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [], [one('orc_w', '', 12)])] }
};
/* everyone far apart; at() puts one model on its spot; ring() sets n Orcs in base contact round a model, so that he has nowhere to go */
const start = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    const G = ENGINE.G;
    G.models.forEach((m, i) => { m.x = -21 + (i % 14) * 3; m.z = (m.side === 'good' ? 60 : -60) + Math.floor(i / 14) * 3; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
    window.ring = (m, from, n) => { for (let k = 0; k < n; k++) at('orc_w', m.x + Math.sin(k * 2 * Math.PI / n) * (m.r * 2 + .01), m.z + Math.cos(k * 2 * Math.PI / n) * (m.r * 2 + .01), from + k); };
    window.fightOf = m => G.fights.find(f => f.good.includes(m.id) || f.evil.includes(m.id));
    window.fighting = () => { G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); };
  });
};

test('units, points, Heroic tiers, options and stats', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const units = {};
    for (const k of ['bard2', 'brand', 'dale_captain', 'dale_warrior', 'dale_knight']) {
      const u = UNITS[k]; units[k] = [u.pts, ARMY.DE.heroes[k] || '', u.stats.join(), (u.mwf || []).join(), u.opts.map(x => x.id + x.pts).join(), u.heroics.map(h => h.replace('Heroic ', '')).join(), u.rules.join()].join('|');
    }
    return { units, heroes: ARMY.DE.heroes, warriors: ARMY.DE.warriors, bow: MISSILES.esgarothbow, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'DE').map(l => l.name) };
  });
  expect(r.units).toEqual({
    bard2: '100|valour|6,5,4,4,7,3,2,4,5|3,2,2||Defence,Resolve,Strike|Wall of Blades',
    brand: '110|legend|6,5,4,4,7,3,3,5,5|3,3,1||Resolve,Strength,Strike|Lord of Dale,Stoic Fighter',
    dale_captain: '55|fortitude|6,5,4,4,6,2,2,6,6|2,1,1||March|Hatred (Dragon)',
    dale_warrior: '7||6,4,4,3,4,1,1,7,7||sh1,shsp2,bow2,banner25,horn25||Hatred (Dragon)',
    dale_knight: '11||6,4,4,3,6,1,1,6,7||||Wall of Blades'
  });
  expect(r.heroes).toEqual({ dain_king: 'legend', brand: 'legend', thorin3: 'valour', bard2: 'valour', dwalin_ch: 'valour', gloin_ch: 'fortitude', nori_ch: 'fortitude', dori_ch: 'fortitude',
    bifur_ch: 'fortitude', bofur_ch: 'fortitude', iron_hills_captain: 'fortitude', dale_captain: 'fortitude' });
  expect(r.warriors).toEqual(['iron_hills_warrior', 'iron_hills_goat_rider', 'dale_warrior', 'dale_knight']);
  expect(r.bow).toEqual({ naam: 'Esgaroth bow', r: 24, s: 3, bow: 1 });
  expect(r.open).toEqual(['Defenders of Erebor']);
});

test('composition: a unique Hero of each people, and Warriors only with their own', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = [], opts = []) => ({ hero, opts, f }), one = (uid, opt = '', n = 1) => ({ uid, opt, n }), n = (...good) => WTB.check('good', { good }, { good: 'DE' }, 900).err;
    const both = [w('dain_king'), w('brand')], p = WTB.check('good', { good: WTB.preset('DE') }, { good: 'DE' }, 500);
    return { ok: n(...both), two: n(w('thorin3'), w('bard2')), noDale: n(w('dain_king'), w('dale_captain')).length, noErebor: n(w('iron_hills_captain'), w('brand')).length,
      own: n(w('dain_king', [one('iron_hills_warrior', 'shsp')]), w('brand', [one('dale_warrior', 'bow', 1)]), w('dale_captain', [one('dale_knight', '', 2)]), w('iron_hills_captain', [one('iron_hills_goat_rider')])),
      mixed: n(w('dain_king', [one('dale_knight')]), w('brand', [one('iron_hills_warrior', 'shsp')])).length, chariot: n(...both, w('iron_hills_captain', [], ['chariot'])).length, preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({ ok: [], two: [], noDale: 1, noErebor: 1, own: [], mixed: 2, chariot: 1, preset: [], pts: r.pts });
  expect(r.pts).toBeGreaterThanOrEqual(480);
});

test('profiles in play: shields already counted, wargear, keywords', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(() => {
    const d = (u, n) => ENGINE.S(g(u, n)).d, k = (u, w) => ENGINE.kwHas(g(u), w);
    return { d: [d('bard2'), d('brand'), d('dale_captain'), d('dale_knight'), ...[0, 1, 2, 5].map(n => d('dale_warrior', n))], spear: [!!g('bard2').gear.spear, !!g('dale_knight').gear.spear, !!g('brand').gear.spear],
      horn: !!g('dale_warrior', 4).gear.horn, bow: g('dale_warrior', 2).gear.missile, iron: [k('iron_hills_warrior', 'Iron Hills'), k('iron_hills_warrior', 'Erebor'), k('dale_knight', 'Erebor'), k('dain_king', 'Erebor')] };
  });
  expect(r).toEqual({ d: [7, 7, 6, 6, 5, 5, 4, 4], spear: [true, true, false], horn: true, bow: 'esgarothbow', iron: [false, true, false, true] });
});

test('every figure has its sculpt', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => ENGINE.G.models.filter(m => ['bard2', 'brand'].includes(m.uid) || m.uid.startsWith('dale_')).map(m => [m.uid, FigModel.kindOf(m), FigModel.covers(m)].join()));
  expect(r).toEqual(['brand,hero,true', 'dale_warrior,sword,true', 'dale_warrior,spear,true', 'dale_warrior,archer,true', 'dale_warrior,banner,true', 'dale_warrior,horn,true', 'dale_warrior,sword,true',
    'dale_knight,spear,true', 'dale_knight,spear,true', 'bard2,hero,true', 'dale_captain,hero,true']);
});

/* one Strike of Strength 4 against an Orc: Defence 5 needs a 5+. Returns [did it wound, how many dice were used] */
const strike = async (page, uid, d, n = 0) => { await dice(page, ...d); const ok = await page.evaluate(([uid, n]) => ENGINE.woundRoll({ src: g(uid, n), str: 4, tgt: g('orc_w'), groups: [], label: 'x', strike: 1, noMight: 1 }), [uid, n]); return [ok, d.length - await diceLeft(page)]; };

test('Long-standing Alliance: 1s To Wound are re-rolled within 1″ of the other people', async ({ app }) => {
  const { page } = app;
  await start(page);
  await page.evaluate(() => { g('orc_w').w = g('orc_w').wMax = 99; at('dale_knight', 0, 15); at('iron_hills_warrior', 1.9, 15); });
  expect((await strike(page, 'dale_knight', [1, 6]))[1]).toBe(2); expect((await strike(page, 'iron_hills_warrior', [1, 6]))[1]).toBe(2);
  expect((await strike(page, 'dale_knight', [2, 6]))[1]).toBe(1);
  await page.evaluate(() => { at('iron_hills_warrior', 2.1, 15); }); expect((await strike(page, 'dale_knight', [1, 6]))[1]).toBe(1);   // more than 1″
  await page.evaluate(() => { at('dale_warrior', 1, 15); }); expect((await strike(page, 'dale_knight', [1, 6]))[1]).toBe(1);   // his own people do not count
});

test('Wall of Blades: +1 To Wound only against a model that Charged him this turn', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  await page.evaluate(async () => {
    const G = ENGINE.G; at('dale_knight', 0, 15); at('dale_knight', 0, 21, 1); at('bard2', 9, 15); const o = at('orc_w', 0, 11); o.w = o.wMax = 99; o.rot = 0;
    G.active = 'evil'; await ENGINE.doCharge(o, g('dale_knight'));
  });
  expect(await strike(page, 'dale_knight', [4])).toEqual([true, 1]);
  expect((await strike(page, 'dale_knight', [4], 1))[0]).toBe(false);   // the other Knight was not Charged
  expect((await strike(page, 'bard2', [4]))[0]).toBe(false);
  await page.evaluate(() => { g('orc_w').st = {}; }); expect((await strike(page, 'dale_knight', [4]))[0]).toBe(false);   // the next turn
  expect(errors).toEqual([]);
});

test('Hatred (Dragon)', async ({ app }) => {
  await start(app.page);
  expect(await app.page.evaluate(() => { const o = g('orc_w'), kw = UNITS.orc_w.kw, h = () => ['dale_warrior', 'dale_captain', 'dale_knight'].map(u => ENGINE.hatredOf(g(u), o)); const a = h(); UNITS.orc_w.kw = ['Dragon']; const b = h(); UNITS.orc_w.kw = kw; return [a, b]; }))
    .toEqual([[0, 0, 0], [1, 1, 0]]);
});

test('Royal Bloodlines: each of the four is a banner for every friendly model within 3″', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const w = at('iron_hills_warrior', 0, 15), o = at('orc_w', 0, 14), f = { good: [w.id], evil: [o.id], sup: { good: [], evil: [] } }, b = () => { ENGINE.G.ver++; return !!ENGINE.bannerFor(f, 'good'); }, out = {};
    out.none = b();
    for (const u of ['dain_king', 'thorin3', 'brand', 'bard2', 'dale_captain']) { const h = at(u, 3, 15); const near = b(); h.x = 4.2; const far = b(); h.x = 40; out[u] = [near, far]; }
    const h = at('brand', 3, 15); h.prone = 1; out.prone = b(); h.prone = 0;
    out.self = !!ENGINE.bannerFor({ ...f, good: [h.id] }, 'good'); ENGINE.G.sides.good.key = 'MOTW'; out.elsewhere = b(); return out;
  });
  const yes = [true, false];
  expect(r).toEqual({ none: false, dain_king: yes, thorin3: yes, brand: yes, bard2: yes, dale_captain: [false, false], prone: false, self: true, elsewhere: false });
});

test('Lord of Dale: Brand’s Stand Fast reaches 12″', async ({ app }) => {
  const { page } = app;
  await start(page);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G; at('brand', 0, 15); G.sides.good.broken = 1; g('brand').general = 0; window.WT_TEST_DICE = [6, 6]; await ENGINE.beginActivation(g('brand')); return G.standFast.map(s => s.r);
  });
  expect(r).toEqual([12]);
});

/* Brand fights Orcs: n of them round him. Returns after the Duel Roll */
const brandFights = async (page, n, rolls) => {
  await start(page);
  await page.evaluate(([n, rolls]) => {
    const G = ENGINE.G, b = at('brand', 0, 15); b.M = 0; ring(b, 0, n); for (let k = 0; k < n; k++) { g('orc_w', k).w = g('orc_w', k).wMax = 9; } fighting();
    window.__trap = ENGINE.wouldBeTrapped(b, fightOf(b)); ENGINE.G.sides.good.key = 'MOTW';   // without Royal Bloodlines, whose re-roll comes first
    window.WT_TEST_DICE = rolls; window.__fight = ENGINE.openCombat(fightOf(b));
  }, [n, rolls]);
};

test('Stoic Fighter: surrounded, Brand re-rolls one Duel dice and one To Wound roll', async ({ app }) => {
  const { page, errors } = app;
  // a shield: first the question of Shielding. Duel 3 2 2 against 4 1 1 1: the lowest dice becomes a 6. Strikes, S4 against D5 needs a 5+: 2 is re-rolled into 5, then 3 and 3 fail
  await brandFights(page, 4, [3, 2, 2, 4, 1, 1, 1, 6, 2, 5, 3, 3, 3, 3]);
  expect(await page.evaluate(() => window.__trap)).toBe(true);
  await page.locator('#modal [data-v="go"]').click();
  await page.locator('#duelGo').waitFor();
  await expect(page.locator('.dnotes')).toContainText('Stoic Fighter');
  expect(await page.evaluate(() => Math.max(...ENGINE.G.duel.dice.good.map(d => d.v)))).toBe(6);
  await page.locator('#duelGo').click();
  await page.locator('#modal [data-v="ok"], #modal [data-v="go"], #duelClose').first().waitFor();
  if (await page.locator('#duelClose').count() === 0) await page.locator('#modal button.seal').click();
  await page.waitForFunction(() => ENGINE.G.duel === null || document.querySelector('#duelClose'));
  expect(await page.evaluate(() => ENGINE.G.models.filter(m => m.uid === 'orc_w').reduce((s, m) => s + (m.wMax - m.w), 0))).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('Stoic Fighter: no re-roll while he can Back Away', async ({ app }) => {
  const { page } = app;
  await brandFights(page, 1, [3, 2, 2, 4, 6]);
  await page.locator('#modal [data-v="go"]').click();
  await page.locator('#duelGo').waitFor();
  expect(await page.evaluate(() => [window.__trap, Math.max(...ENGINE.G.duel.dice.good.map(d => d.v)), WT_TEST_DICE.length])).toEqual([false, 3, 1]);
});

/* a is Trapped by Orcs at (0, 15), his friend b fights one Orc at (x, 15) */
const pair = (page, a, b, x = 9) => page.evaluate(([a, b, x]) => { ring(at(a, 0, 15), 0, 4); const h = at(b, x, 15), o = at('orc_w', x + h.r * 2 + .01, 15, 5); fighting(); return { a: g(a).id, b: h.id, o: o.id }; }, [a, b, x]);

for (const [a, b, rule] of [['brand', 'dain_king', 'A Bond Forged in War'], ['dain_king', 'brand', 'A Bond Forged in War'], ['bard2', 'thorin3', 'The Heirs to the Kingdoms'], ['thorin3', 'bard2', 'The Heirs to the Kingdoms']])
  test(`${rule}: ${b} declares a free Heroic Combat for ${a}`, async ({ app }) => {
    const { page, errors } = app;
    await start(page);
    const id = await pair(page, a, b);
    await page.evaluate(b => { g(b).M = 0; window.__p = ENGINE.startFightPhase(); }, b);
    await expect(page.locator('#modal h3')).toHaveText(rule);
    await page.locator('#modal [data-v="y"]').click();
    await page.waitForFunction(b => (document.querySelector('#modal h3') || {}).textContent === 'Heroic actions?' || (fightOf(g(b)) || {}).hc, b);
    const names = await page.evaluate(() => [...document.querySelectorAll('#modal:not([hidden]) [data-peek]')].map(x => +x.dataset.peek));
    expect(names).not.toContain(id.b);   // one Heroic Action a phase
    if (await page.locator('#modal [data-v="ok"]').isVisible()) await page.locator('#modal [data-v="ok"]').click();
    await page.evaluate(() => window.__p);
    expect(await page.evaluate(b => { const f = fightOf(g(b)); return [f.hc, f.letTo[g(b).id].id, g(b).M]; }, b)).toEqual([[id.b], id.a, 0]);
    expect(errors).toEqual([]);
  });

test('the bonds: not when the friend is safe, in the same Combat, of the other pair, or in another army', async ({ app }) => {
  const { page } = app;
  const ask = () => page.evaluate(async () => { const G = ENGINE.G, dec = {}; G.models.forEach(m => { m.st = {}; }); G.ctrl.good = 'ai'; await ENGINE.royalBonds(dec); G.ctrl.good = 'human'; return Object.keys(dec).length; });
  await start(page); await pair(page, 'brand', 'dain_king'); expect(await ask()).toBe(1);
  await page.evaluate(() => { ENGINE.G.sides.good.key = 'KR'; }); expect(await ask()).toBe(0);
  await start(page); await pair(page, 'brand', 'thorin3'); expect(await ask()).toBe(0);
  await start(page); await pair(page, 'brand', 'dain_king'); await page.evaluate(() => { for (const n of [1, 2, 3]) at('orc_w', -10 - n * 3, -20, n); fighting(); }); expect(await ask()).toBe(0);
  await start(page); await page.evaluate(() => { const o = at('orc_w', 0, 15); at('brand', 0, 16); at('dain_king', 0, 14); fighting(); }); expect(await ask()).toBe(0);
  // the NPC keeps his Might for something else when he cannot slay everyone he fights
  await start(page); await pair(page, 'brand', 'dain_king'); await page.evaluate(() => { g('orc_w', 5).w = 9; }); expect(await ask()).toBe(0);
});

test('a Heroic Combat that succeeds brings Dáin into Brand’s Combat, and other declared Heroic Combats stay declared', async ({ app }) => {
  const { page, errors } = app;
  await start(page);
  const id = await pair(page, 'brand', 'dain_king', 5);
  const r = await page.evaluate(async id => {
    const G = ENGINE.G, bard = at('bard2', -9, 15), o = at('orc_w', -9, 14, 6); fighting(); G.ctrl.good = G.ctrl.evil = 'ai';
    const dec = {}; await ENGINE.royalBonds(dec); const f = fightOf(g('dain_king')); f.hc = [id.b]; f.letGo = id.a; f.letGoers = [id.b]; f.letTo = { [id.b]: { id: id.a, rule: 'A Bond Forged in War' } };
    fightOf(bard).hc = [bard.id];
    window.WT_TEST_DICE = Array(40).fill(6); await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; window.WT_TEST_DICE = [];
    const joined = G.fights.find(f => !f.done && f.good.includes(id.b));
    return { dec, dead: !G.models[id.o].alive, d: ENGINE.edge(g('dain_king'), g('brand')), joined: !!joined, hc: (fightOf(bard).hc || []).join() === String(bard.id), move: !!G.hcMove };
  }, id);
  expect(r.dead).toBe(true); expect(r.joined).toBe(true); expect(r.d).toBeLessThan(3); expect(r.hc).toBe(true); expect(r.move).toBe(false);
  expect(errors).toEqual([]);
});
