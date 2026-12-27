// Expedition to the East (EE): the units and options against Tabletop Admiral, the builder's rules, and each army rule with fixed dice.
const { test, expect, startSmall, seedNpc, seedOf } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f: f.map(([uid, opt, n]) => ({ uid, opt, n })) });
const MO = { key: 'MO', gen: 'Goblin Captain', warbands: [wb('gob_cap', [['gob_w', 'sh', 4], ['gob_w', 'bow', 2]])] };
const ee = (warbands, evil = MO) => ({ good: { key: 'EE', gen: 'Múrin', warbands }, evil });
const SOME = [wb('murin', [['dwarf_warrior', 'sh', 2]]), wb('drar'), wb('cirion', [['ranger_gondor', '', 2], ['w_mt', 'sh', 1]])];
const begin = async (page, sides) => {
  await startSmall(page, { sides });
  await page.evaluate(() => {
    window.one = (uid, n = 0) => ENGINE.G.models.filter(m => m.uid === uid)[n];
    window.at = (uid, n, x, z) => { const m = one(uid, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
    window.away = () => ENGINE.G.models.forEach((m, i) => { m.x = -22 + (i % 20) * 2; m.z = m.side === 'good' ? 22 : -22; });
    // a free spot against a piece of terrain
    window.spot = (p, r) => ENGINE.spoilsSpots(p, r).find(([x, z]) => Math.abs(x) < 20 && Math.abs(z) < 20 && !ENGINE.terrainBlock(x, z, r, 1));
    window.wood = () => ENGINE.spoilsPieces().find(p => p.kind === 'wood');
  });
};

test('the list, its units, options and tiers are those of Tabletop Admiral', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const f = k => { const u = UNITS[k]; return [u.pts, u.stats, u.mwf, (u.heroics || []).join('+'), u.opts.filter(o => !o.onlyIn || o.onlyIn.includes('EE')).map(o => o.naam + o.pts).join('+')].join('|'); };
    return { units: Object.fromEntries([...Object.keys(ARMY.EE.heroes), ...ARMY.EE.warriors].map(k => [k, f(k)])), heroes: ARMY.EE.heroes, open: LISTS.filter(l => OPEN_LISTS[l.id] === 'EE').map(l => l.name),
      ranger: [UNITS.ranger_gondor.missile, UNITS.ranger_gondor.flags.woodland, UNITS.ranger_gondor.kw.includes('Gondor')], texts: ARMY.EE.warriors.flatMap(k => UNITS[k].rules).filter(n => !RULE_TEXT[n]) };
  });
  expect(r.units).toEqual({
    murin: '140|5,5,4,4,8,2,2,5,6|2,2,2|Heroic Strike|', drar: '0|5,5,4,4,7,2,2,5,5|2,2,2|Heroic Accuracy|',
    cirion: '65|6,5,3,4,6,2,2,6,6|2,2,1|Heroic Resolve+Heroic Strike|', cap_mt: '60|6,5,4,4,7,2,2,6,6|2,1,1|Heroic March|',
    dwarf_warrior: '8|5,4,4,3,6,1,1,6,6|||Banner25+War horn25+Dwarf bow1+Shield1+Two-handed weapon1', dwarf_ranger: '8|5,4,3,3,5,1,1,6,6|||Dwarf longbow1+Throwing weapons1+Two-handed weapon1',
    w_mt: '8|6,4,4,3,5,1,1,7,7|||War horn and shield26+Banner25+Shield and spear2+Bow1+Shield1', knight_mt: '15|6,4,4,3,6,1,1,7,7|||Exchange lance and shield for banner25',
    ranger_gondor: '8|6,4,3,3,4,1,1,7,6|||Banner25+War horn25+Spear1'
  });
  expect(r).toMatchObject({ heroes: { murin: 'fortitude', drar: 'fortitude', cirion: 'fortitude', cap_mt: 'fortitude' }, open: ['Expedition to the East'], ranger: ['bow', 1, true], texts: [] });
});

test('the builder: a unique Hero is the General, Dwarves follow Dwarves and Gondor follows Gondor', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const chk = (...w) => { const c = WTB.check('good', { good: w.map(([hero, ...f]) => ({ hero, opts: [], f: f.map(([uid, opt, n]) => ({ uid, opt, n })) })) }, { good: 'EE' }, 2000); return { gen: c.gen, err: c.err, warn: c.warn }; };
    return { ok: chk(['cap_mt', ['w_mt', 'sh', 3]], ['cirion', ['ranger_gondor', 'spear', 1]]), captain: chk(['cap_mt', ['w_mt', 'sh', 1]]), drar: chk(['cirion'], ['drar']).err, murin: chk(['murin']).warn,
      dwarf: chk(['cirion', ['dwarf_warrior', 'sh', 1]]).err, man: chk(['murin', ['w_mt', 'sh', 1]]).err, bows: chk(['cirion', ['ranger_gondor', '', 2], ['w_mt', 'sh', 1]]).err };
  });
  expect(r.ok).toEqual({ gen: 'Cirion, Lieutenant of Amon Barad', err: [], warn: [] });
  expect(r.captain.err).toEqual([expect.stringContaining('unique Hero')]);
  expect(r.drar).toEqual([expect.stringContaining('together with')]);
  expect(r.murin).toEqual([expect.stringContaining('Drár comes along')]);
  expect(r.dwarf).toEqual([expect.stringContaining('a Dwarf Hero')]);
  expect(r.man).toEqual([expect.stringContaining('a Gondor Hero')]);
  expect(r.bows).toEqual([expect.stringContaining('Too many bows')]);
});

test('Campaign in Rhûn: Hatred (Easterling), for this army only', async ({ app }) => {
  const { page } = app; await begin(page, ee(SOME));
  expect(await page.evaluate(() => {
    const as = kw => ({ uid: Object.keys(UNITS).find(k => UNITS[k].kw.includes(kw)), side: 'evil', gear: {}, st: {}, fx: {} }), m = one('ranger_gondor'), out = [ENGINE.hatredOf(m, as('Easterling')), ENGINE.hatredOf(m, one('gob_w'))];
    ENGINE.G.sides.good.key = 'MT'; out.push(ENGINE.hatredOf(m, as('Easterling'))); ENGINE.G.sides.good.key = 'EE'; return out;
  })).toEqual([1, 0, 0]);
});

test('Unlikely Allies: a natural 1 To Wound is re-rolled within 1″ of the other people, with Strikes and shots', async ({ app }) => {
  const { page, errors } = app; await begin(page, ee(SOME));
  const r = await page.evaluate(async () => {
    away(); const d = at('dwarf_warrior', 0, 0, 15), g = at('ranger_gondor', 0, 1.9, 15), t = at('gob_w', 0, 0, 8), out = {};
    // a 1, then a 6: only a re-roll wounds
    const hit = async (src, o) => { t.alive = 1; t.w = 1; window.WT_TEST_DICE = [1, 6]; const ok = await ENGINE.woundRoll(Object.assign({ src, str: 4, tgt: t, part: 'rider', noMight: 1, groups: [], label: 'x' }, o)); window.WT_TEST_DICE = null; return !!ok; };
    out.near = [await hit(d, { strike: 1 }), await hit(g, { strike: 1 }), await hit(g, { shot: 1 })];
    g.x = 2.1; ENGINE.G.ver++; out.far = [await hit(d, { strike: 1 }), await hit(g, { shot: 1 })];
    at('dwarf_warrior', 1, 0, 16.1); out.own = await hit(d, { strike: 1 }); return out;
  });
  expect(r).toEqual({ near: [true, true, true], far: [false, false], own: false });
  expect(errors).toEqual([]);
});

test('Spoils of War: every map has pieces to search, each with a name and a spot to stand', async ({ app }) => {
  const { page } = app; await begin(page, ee(SOME));
  const r = await page.evaluate(() => MAP_ORDER.map(k => { ENGINE.setMap(k); const ps = ENGINE.spoilsPieces(); return { k, n: ps.length, ids: ps.every((p, i) => p.id === i), spots: ps.every(p => spot(p, .5) || ENGINE.spoilsSpots(p, .5).length), touch: ps.every(p => ENGINE.spoilsSpots(p, .5).every(([x, z]) => ENGINE.pieceGap(p, x, z, .5) <= .12)), names: ps.map(p => ENGINE.pieceName(p, 1)) }; }));
  for (const m of r) { expect(m.n, m.k).toBeGreaterThanOrEqual(5); expect(m).toMatchObject({ ids: true, spots: true, touch: true }); expect(m.names.every(n => /^the .+ in the (north|south|east|west|middle)/.test(n)), m.k).toBe(true); }
});

test('Spoils of War: the enemy hides the treasure before anybody deploys, by clicking a piece of terrain', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(sides => { window.startGame({ limit: 500, scenario: 'domination', map: 'classic', sides, ctrl: { good: 'human', evil: 'human' }, guide: true }, { fast: true }); }, ee(SOME));
  const stage = () => page.evaluate(() => { const D = ENGINE.G.dep; return D && [D.stage, D.who, ENGINE.G.sides.good.treasure == null]; });
  expect(await stage()).toEqual(['treasure', 'evil', true]);
  await expect(page.locator('#hint')).toContainText('Spoils of War: Evil');
  await page.evaluate(() => ENGINE.clickAt(null, { x: 0, z: 14 }, false));   // open ground
  await expect(page.locator('#box')).not.toContainText('Hide the treasure');
  await page.evaluate(() => { window.hid = ENGINE.clickAt(null, { x: -15, z: -12 }, false); });
  await expect(page.locator('#box')).toContainText('the wood in the north-west');
  await page.locator('#box button[data-v="n"]').click();
  expect(await stage()).toEqual(['treasure', 'evil', true]);
  await page.evaluate(() => { window.hid = ENGINE.clickAt(null, { x: -15, z: -12 }, false); });
  await page.locator('#box button[data-v="y"]').click();
  await expect.poll(stage).toEqual(['objectives', expect.any(String), false]);
  const r = await page.evaluate(() => ({ kind: ENGINE.spoilsPieces()[ENGINE.G.sides.good.treasure].kind, secret: !ENGINE.G.log.some(l => /wood/.test(JSON.stringify(l))), guest: JSON.parse(WTGAME.snap().g).sides.good.treasure }));
  expect(r).toEqual({ kind: 'wood', secret: true, guest: -1 });
  expect(errors).toEqual([]);
});

test('Spoils of War: searching ends the Activation; the finder leaves with the treasure and is no casualty', async ({ app }) => {
  const { page, errors } = app; await begin(page, ee(SOME));
  await page.evaluate(() => {
    const G = ENGINE.G; away(); G.sides.good.treasure = wood().id; G.active = G.priority = 'good'; window.showScreen(null);
    const hill = ENGINE.spoilsPieces().find(p => p.kind === 'hill'), [a, b] = spot(hill, .5), [c, d] = spot(wood(), .5); at('dwarf_warrior', 0, a, b); at('ranger_gondor', 0, c, d); window.hillId = hill.id;
    ENGINE.select(one('dwarf_warrior').id); ENGINE.refresh();
  });
  await page.locator('#card button', { hasText: 'Search the hill' }).click();
  await expect.poll(() => page.evaluate(() => [ENGINE.G.sides.good.searched && ENGINE.G.sides.good.searched[0] === hillId, one('dwarf_warrior').st.act, one('dwarf_warrior').alive])).toEqual([true, 2, 1]);
  const mid = await page.evaluate(() => { const [a, b] = [one('dwarf_warrior').x, one('dwarf_warrior').z]; const m = one('dwarf_warrior', 1); m.x = a; m.z = b; const again = ENGINE.searchable(m).length; m.x = 20; m.z = 22; ENGINE.G.ver++;
    const r = one('ranger_gondor'), g = one('gob_w'), free = ENGINE.searchable(r).length; g.x = r.x + r.r + g.r; g.z = r.z; ENGINE.G.ver++; const held = ENGINE.searchable(r).length; g.x = -22; g.z = -22; ENGINE.G.ver++; ENGINE.select(r.id); ENGINE.refresh(); return { again, free, held, vp: ENGINE.scoreVP().vp.good }; });
  expect(mid).toMatchObject({ again: 0, free: 1, held: 0 });
  await page.locator('#card button', { hasText: 'Search the wood' }).click();
  await expect.poll(() => page.evaluate(() => ENGINE.G.sides.good.spoils)).toBe(1);
  const r = await page.evaluate(() => { const m = one('ranger_gondor'), s = ENGINE.scoreVP(); return { m: [m.alive, m.leftWith], lost: ENGINE.casualties('good'), vp: s.vp.good, row: s.rows.good.find(x => /Spoils/.test(x[0]))[1], none: ENGINE.searchable(one('ranger_gondor', 1)).length }; });
  expect(r).toEqual({ m: [0, 1], lost: 0, vp: mid.vp + 2, row: 2, none: 0 });
  // no more than 20 points, and an army of which only the finder is left has lost
  expect(await page.evaluate(() => { const cap = v => { const vp = { good: v, evil: 0 }; ENGINE.spoilsVP(vp, { good: [], evil: [] }); return vp.good; }, out = [cap(19), cap(20), ENGINE.fielded('good')]; ENGINE.G.models.forEach(m => { if (m.side === 'good') m.alive = 0; }); out.push(ENGINE.fielded('good')); return out; })).toEqual([20, 20, true, false]);
  expect(errors).toEqual([]);
});

for (const [scenario, map, evil] of [['domination', 'classic', MO], ['to_the_death', 'forest', { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', [['orc_w', '', 6]])] }]]) test(`NPC game with every kind of unit: the Expedition searches the terrain, ${scenario}`, async ({ app }, info) => {
  test.setTimeout(240000);
  const { page, errors } = app; await seedNpc(page, seedOf(info.title));
  const sides = ee([wb('murin', [['dwarf_warrior', 'sh', 3]]), wb('drar', [['dwarf_ranger', 'lbow', 1], ['dwarf_ranger', 'tw', 1]]), wb('cirion', [['ranger_gondor', '', 1], ['ranger_gondor', 'spear', 1], ['ranger_gondor', 'horn', 1], ['w_mt', 'banner', 1]]), wb('cap_mt', [['knight_mt', '', 1], ['w_mt', 'shsp', 2]])], evil);
  const r = await page.evaluate(({ sides, scenario, map }) => new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
    window.startGame({ limit: 1200, scenario, map, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 6 }, { fast: true, training: true, onOver: o => { clearTimeout(t); const s = ENGINE.G.sides.good; res({ vp: o.vp.good, hidden: s.treasure != null, tried: (s.searched || []).length + (s.spoils || 0), turn: ENGINE.G.turn, spoils: s.spoils || 0 }); } });
  }), { sides, scenario, map });
  console.log(JSON.stringify(r));
  expect(r).toMatchObject({ hidden: true });
  expect(r.tried).toBeGreaterThan(0);
  expect(r.vp).toBeLessThanOrEqual(20);
  expect(errors).toEqual([]);
});
