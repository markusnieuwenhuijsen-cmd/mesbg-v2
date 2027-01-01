// The Iron Hills, against Tabletop Admiral (game data 2026.12.18): profiles, army rules and special rules, the Chariot (Rules Manual p.98-101) and the Ballista.
const { test, expect, startSmall, diceLeft, seedNpc } = require('./helpers');

const DAIN = 'Dáin Ironfoot, Lord of the Iron Hills';
const ALL = {
  good: { key: 'IH', gen: DAIN, warbands: [
    { hero: 'dain', opts: [], f: [{ uid: 'iron_hills_warrior', n: 3, opt: 'shsp' }, { uid: 'iron_hills_goat_rider', n: 1 }, { uid: 'iron_hills_chariot', n: 1 }] },
    { hero: 'murin', opts: [], f: [] }, { hero: 'drar', opts: [], f: [] }, { hero: 'iron_hills_ballista', opts: [], f: [] }, { hero: 'iron_hills_captain', opts: ['chariot'], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 6 }] }] }
};
/* an empty table: everybody stands off the board until a test puts him down; returns the ids per unit */
async function setUp(page, sides = ALL) {
  await startSmall(page, { sides });
  return page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    const G = ENGINE.G, ids = {};
    G.models.forEach((m, i) => { m.x = 200 + i * 20; m.z = 200; m.st = {}; (ids[m.uid] = ids[m.uid] || []).push(m.id); });
    G.ver++;
    // setAt(id, x, z, rot): a short way to place a model, for the tests below
    window.setAt = (id, x, z, rot) => { const m = G.models[id]; m.x = x; m.z = z; if (rot != null) m.rot = rot; m.alive = 1; G.ver++; return m; };
    return ids;
  });
}
/* a Combat between the models placed, with fixed dice; resolves when it is closed */
async function fight(page, rolls) {
  await page.evaluate(rolls => { const G = ENGINE.G; window.WT_TEST_DICE = rolls; G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); }, rolls);
  const roll = page.locator('#box button[data-v="go"]');
  await expect(roll.or(page.locator('#duelGo'))).toBeVisible();
  if (await roll.isVisible()) await roll.click();   // somebody has a choice before the dice (Shielding, two-handed)
  await page.locator('#duelGo').click();
}
const closed = page => page.waitForFunction(() => ENGINE.G.fights[0].done);

test.describe('the list', () => {
  test('profiles, points, Might, Will and Fate, options and Heroic Tiers', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const out = {};
      for (const u of ['dain', 'murin', 'drar', 'iron_hills_captain', 'iron_hills_ballista', 'iron_hills_warrior', 'iron_hills_goat_rider', 'iron_hills_chariot', 'ih_siege_crew']) {
        const x = UNITS[u]; out[u] = [x.pts, x.stats.join(), (x.mwf || []).join(), (x.opts || []).map(o => o.id + ' ' + o.pts).join(), x.heroics.join()];
      }
      return { out, tiers: ARMY.IH.heroes, eng: UNITS.ih_ballista.stats, impact: UNITS.iron_hills_chariot.impact, car: UNITS.iron_hills_captain_chariot.stats.join(), goat: MOUNTS.warGoat, boar: MOUNTS.warBoar,
        W: ['crossbow', 'dwarfbow', 'rapidbolt', 'ihballista'].map(k => [MISSILES[k].r, MISSILES[k].s]), army: ARMY.IH.warriors };
    });
    expect(r.out).toEqual({
      dain: [160, '5,7,4,5,8,3,3,3,5', '3,3,3', 'boar 25', 'Heroic Challenge,Heroic March,Heroic Strength,Heroic Strike'],
      murin: [140, '5,5,4,4,8,2,2,5,6', '2,2,2', '', 'Heroic Strike'],
      drar: [0, '5,5,4,4,7,2,2,5,5', '2,2,2', '', 'Heroic Accuracy'],
      iron_hills_captain: [80, '5,5,4,4,8,2,2,5,5', '2,1,1', 'chariot 170,mattock 0', 'Heroic March'],
      iron_hills_ballista: [130, '5,4,4,4,6,1,1,6,6', '1,1,1', '', ''],
      iron_hills_warrior: [10, '5,4,4,4,6,1,1,6,6', '', 'shsp 2,mattock 1,xbow 2,bsh 26,banner 25', ''],
      iron_hills_goat_rider: [20, '5,4,4,4,6,1,1,6,6', '', 'mattock 0', ''],
      iron_hills_chariot: [170, '8,4,4,4,8,2,4,6,6', '', '', ''],
      ih_siege_crew: [0, '5,4,4,4,6,1,1,6,6', '', '', '']
    });
    expect(r.tiers).toEqual({ dain: 'legend', dwarf_king: 'valour', murin: 'fortitude', drar: 'fortitude', iron_hills_captain: 'fortitude', iron_hills_ballista: 'minor' });
    expect([r.eng[3], r.eng[4], r.eng[6]]).toEqual([8, 10, 4]);   // Strength, Defence, Wounds
    expect(r.impact).toEqual([3, 6]);
    expect(r.car).toBe('8,5,4,4,8,4,4,5,5');   // the Captain's Fight, Courage and Intelligence, his two Attacks added
    expect(r.goat).toMatchObject({ mv: 8, f: 2, s: 4, d: 5, a: 0, w: 1, c: 7, base: 40 });
    expect(r.boar).toMatchObject({ mv: 8, f: 4, s: 4, d: 6, a: 0, w: 2, c: 7, base: 40 });
    expect(r.W).toEqual([[24, 4], [18, 3], [24, 4], [60, 8]]);
    expect(app.errors).toEqual([]);
  });

  test('every special rule on the profiles has a text, and is built', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const units = Object.keys(ARMY.IH.heroes).concat(ARMY.IH.warriors, ['ih_ballista', 'ih_siege_crew', 'iron_hills_captain_chariot']);
      return [...new Set(units.flatMap(u => UNITS[u].rules))].filter(n => !/^Dominant/.test(n)).filter(n => (RULE_TEXT[n] || [])[1] !== 1);
    });
    expect(r).toEqual([]);
  });

  test('the army builder: Dáin is compulsory and the General, Drár only comes with Múrin, a Ballista has no followers', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const check = wbs => { const c = WTB.check('good', { good: wbs.map(([hero, ...opts]) => ({ hero, opts, f: [] })) }, { good: 'IH' }, 700); return { err: c.err.join(' | '), warn: c.warn.join(' | '), pts: c.pts, gen: c.gen }; };
      const crewed = WTB.check('good', { good: [{ hero: 'dain', opts: [], f: [] }, { hero: 'iron_hills_ballista', opts: [], f: [{ uid: 'iron_hills_warrior', opt: null, n: 1 }] }] }, { good: 'IH' }, 700).err.join(' | ');
      const must = WTB.check('good', { good: [{ hero: 'dain', opts: [], f: [{ uid: 'iron_hills_warrior', opt: null, n: 1 }] }] }, { good: 'IH' }, 700).err.join(' | ');
      return { none: check([['iron_hills_captain']]), alone: check([['dain'], ['drar']]), both: check([['dain'], ['murin'], ['drar']]), murin: check([['dain'], ['murin']]), car: check([['dain', 'boar'], ['iron_hills_captain', 'chariot']]), crewed, must };
    });
    expect(r.none.err).toContain('must include Dáin');
    expect(r.alone.err).toContain('Drár may only be taken together with Múrin');
    expect(r.both.err).not.toContain('Drár');
    expect(r.both.pts).toBe(300);
    expect(r.both.gen).toBe(DAIN);
    expect(r.murin.warn).toContain('Drár');
    expect(r.car.pts).toBe(160 + 25 + 80 + 170);
    expect(r.crewed).not.toBe('');
    expect(r.must).not.toBe('');   // a Warrior must take one of his options
    expect(app.errors).toEqual([]);
  });

  test('the army stands under Dwarves on the start screen', async ({ app }) => {
    expect(await app.page.evaluate(() => [OPEN_LISTS.the_iron_hills, LISTS.some(l => l.id === 'the_iron_hills')])).toEqual(['IH', true]);
  });
});

test.describe('special rules', () => {
  test('army rules: Mountain Dweller for everyone, Master of Battle for Dáin, and his 12" of Courage', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(id => {
      const G = ENGINE.G, w = id.iron_hills_warrior, d = setAt(id.dain[0], 0, 0);
      setAt(w[0], 0, 12 + 1); setAt(w[1], 0, 13.1 + 0);   // 12" and just over 12" from base to base
      const auto = i => ENGINE.courageAuto(G.models[i], 'broken');
      const out = { mountain: G.models.filter(m => m.side === 'good').every(m => ENGINE.flagOf(m, 'mountain')), mob: ENGINE.flagOf(d, 'masterBattle'), dain: auto(id.dain[0]), near: auto(w[0]), far: auto(w[1]), car: auto(id.iron_hills_chariot[0]) };
      d.alive = 0; G.ver++; out.gone = auto(w[0]); return out;
    }, id);
    expect(r).toEqual({ mountain: true, mob: 5, dain: 'Fearless', near: 'Lord of the Iron Hills', far: '', car: 'Chariot', gone: '' });
  });

  test('Dáin: Fearsome Charge gives Terror in the turn he Charges, Fiery Temper makes him Charge once he has killed', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, d = setAt(id.dain[0], 0, 0), o = setAt(id.orc_w[0], 0, 4), T = () => !!ENGINE.flagOf(d, 'terror'), out = {};
      out.before = [T(), ENGINE.forcedCharges(d).length];
      d.kills = 1; G.ver++; out.temper = ENGINE.forcedCharges(d).map(m => m.id === o.id);
      await ENGINE.doMove(d, 3, 0); out.stays = [d.x, !!d.st.moved];
      window.WT_TEST_DICE = [6, 6, 6, 6]; await ENGINE.doCharge(d, o); out.charged = [!!d.st.charged, T()];
      return out;
    }, id);
    expect(r).toEqual({ before: [false, 0], temper: [true], stays: [0, false], charged: [true, true] });
  });

  test('Headbutt: Dáin wins but does not slay everybody: a 5+ knocks one of them Prone', async ({ app }) => {
    const { page } = app;
    for (const [roll, prone] of [[5, true], [4, false]]) {
      const id = await setUp(page);
      await page.evaluate(id => { const d = setAt(id.dain[0], 0, 0), o = setAt(id.orc_w[0], 0, d.r + .5); d.a = 1; d.M = 0; return o.id; }, id);
      // Duel: Dáin 6 5 5 against 1; three To Wound rolls of 1, then the Headbutt
      await fight(page, [6, 5, 5, 1, 1, 1, 1, roll]);
      await closed(page);
      expect(await page.evaluate(id => { const o = ENGINE.G.models[id.orc_w[0]]; return [!!o.alive, !!o.prone]; }, id)).toEqual([true, prone]);
      expect(await diceLeft(page)).toBe(0);
    }
    expect(app.errors).toEqual([]);
  });

  test('Kalazâl: Múrin has +1 To Wound against Orcs, Goblins and Uruk-hai, not against Men', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    expect(await page.evaluate(id => {
      const m = ENGINE.G.models[id.murin[0]], as = uid => ENGINE.hatredOf(m, { uid, side: 'evil', gear: {}, st: {}, fx: {} });
      return [as('orc_w'), as('gob_w'), as('uruk_scout'), as('harad_warrior')];
    }, id)).toEqual([1, 1, 1, 0]);
  });

  test('Drár shoots twice (Expert Shot)', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    expect(await page.evaluate(id => ENGINE.shotsAllowed(ENGINE.G.models[id.drar[0]]), id)).toBe(2);
  });

  test('Yanad Durinul: re-roll natural 1s To Wound with two friendly Infantry models in base contact', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(id => {
      const w = id.iron_hills_warrior.map(i => ENGINE.G.models[i]), out = [];
      setAt(w[0].id, 0, 0); setAt(w[1].id, 1, 0); out.push(ENGINE.yanad(w[0]));
      setAt(w[2].id, -1, 0); out.push(ENGINE.yanad(w[0]), ENGINE.yanad(w[1]));
      const goat = setAt(id.iron_hills_goat_rider[0], -1 - .5 + -.3, 0); setAt(w[2].id, 40, 0); goat.x = -(goat.r + w[0].r); ENGINE.G.ver++; out.push(ENGINE.yanad(w[0]));   // Cavalry does not count
      return out;
    }, id);
    expect(r).toEqual([false, true, false, false]);
    // in a Combat: the natural 1 is rolled again
    await page.evaluate(id => { const w = id.iron_hills_warrior; setAt(id.iron_hills_goat_rider[0], 60, 0); setAt(w[0], 0, 0); setAt(w[1], .7, -.7); setAt(w[2], -.7, -.7); const o = setAt(id.orc_w[0], 0, 1); for (const i of w) ENGINE.G.models[i].gear.spear = 0; return o.id; }, id);
    await fight(page, [6, 1, 1, 6]);
    await closed(page);
    expect(await page.evaluate(id => ENGINE.G.models[id.orc_w[0]].alive, id)).toBeFalsy();
    expect(app.errors).toEqual([]);
  });

  test('Devastating Charge: a War goat knocks an enemy down on a 5+ when it Charges', async ({ app }) => {
    const { page } = app;
    for (const [roll, prone] of [[5, true], [4, false]]) {
      const id = await setUp(page);
      const r = await page.evaluate(async ([id, roll]) => {
        const g = setAt(id.iron_hills_goat_rider[0], 0, 0), o = setAt(id.orc_w[0], 0, 6);
        window.WT_TEST_DICE = [roll]; await ENGINE.doCharge(g, o);
        return [!!g.st.charged, !!o.prone, window.WT_TEST_DICE.length];
      }, [id, roll]);
      expect(r).toEqual([true, prone, 0]);
    }
  });

  test('Mountain Dweller: rubble does not slow a War goat, a Warrior or the Chariot; it does slow the War boar', async ({ app }) => {
    const { page } = app, sides = { good: { key: 'IH', gen: DAIN, warbands: [Object.assign({}, ALL.good.warbands[0], { opts: ['boar'] })] }, evil: ALL.evil }, id = await setUp(page, sides);
    const r = await page.evaluate(id => {
      ENGINE.AREAS.push({ kind: 'rubble', x: 0, z: 0, r: 10 }, { kind: 'wood', x: 0, z: 24, r: 6 }); ENGINE.bucketAreas();
      return ['iron_hills_goat_rider', 'iron_hills_warrior', 'iron_hills_chariot', 'dain'].map(u => { const m = ENGINE.G.models[id[u][0]]; return [ENGINE.costMul(m, 0, 0), ENGINE.costMul(m, 0, 22)]; });
    }, id);
    expect(r).toEqual([[1, 4], [1, 2], [1, 2], [4, 4]]);
    // a Charge in the rubble keeps the bonuses of a Cavalry Charge
    expect(await page.evaluate(async id => {
      const g = setAt(id.iron_hills_goat_rider[0], 0, 0), o = setAt(id.orc_w[0], 0, 6); window.WT_TEST_DICE = [1]; await ENGINE.doCharge(g, o);
      return [!!g.st.charged, ENGINE.cavCharging(g, [o])];
    }, id)).toEqual([true, true]);
  });

  test('a Goat Rider has a lance in the saddle and a spear on foot', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    expect(await page.evaluate(id => { const g = ENGINE.G.models[id.iron_hills_goat_rider[0]]; return [!!g.gear.lance, !!g.gear.spear, FigModel.kindOf(g), g.r]; }, id)).toEqual([true, true, 'mounted', .8]);
  });
});

test.describe('the Chariot', () => {
  test('the way it drives: a pivot of up to 45°, straight on, and another pivot after each full 4"', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(id => {
      const c = setAt(id.iron_hills_chariot[0], 0, 0, 0), deg = p => Math.round(p.rot * 180 / Math.PI), P = (x, z, t) => { const p = ENGINE.chariotPath(c, x, z, t); return [+p.x.toFixed(1), +p.z.toFixed(1), deg(p), +p.dist.toFixed(1)]; };
      const out = { ahead: P(0, 20, true), near: P(0, 5), right: P(20, 0, true), knee: ENGINE.chariotPath(c, 20, 0, true).pts.map(([x, z]) => [+x.toFixed(1), +z.toFixed(1)]) };
      ENGINE.WALLS.push([-3, 6, 3, 6.5, 2]); out.wall = [P(0, 20, true)[3], ENGINE.chariotPath(c, 0, 20, true).why]; ENGINE.WALLS.length = 0;
      ENGINE.WALLS.push([2.3, -5, 2.8, 15, 2], [-2.8, -5, -2.3, 15, 2]); out.lane = P(0, 20, true)[3]; ENGINE.WALLS.length = 0;   // its base is 105 mm wide: a lane of 4.6" is enough
      return out;
    }, id);
    expect(r.ahead).toEqual([0, 8, 0, 8]);
    expect(r.near).toEqual([0, 5, 0, 5]);
    expect(r.right[2]).toBe(90);   // 45° at the start and 45° after 4"
    expect(r.right[3]).toBe(8);
    expect(r.knee).toEqual([[0, 0], [2.8, 2.8], [6.8, 2.8]]);
    expect(r.wall[1]).toBe('wall');
    expect(r.wall[0]).toBeGreaterThan(2.8);
    expect(r.wall[0]).toBeLessThan(3.4);
    expect(r.lane).toBe(8);
  });

  test('Impact Hits: three Strength 6 hits on everybody it meets; it goes on over the slain and stops at a survivor, whom it has Charged', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, c = setAt(id.iron_hills_chariot[0], 0, 0, 0), [a, b, far] = id.orc_w; setAt(a, 0, 5); setAt(b, 0, 8.6); setAt(far, 9, 5);
      window.WT_TEST_DICE = [1, 6, 1, 1, 1]; await ENGINE.chariotCharge(c, 0, 20, { through: true });   // the first falls to the second hit; the second survives three
      return { a: !!G.models[a].alive, b: !!G.models[b].alive, far: !!G.models[far].alive, left: window.WT_TEST_DICE.length, gap: +ENGINE.edge(c, G.models[b]).toFixed(1), charged: c.st.charged, z: c.z, again: ENGINE.canActivate(c) };
    }, id);
    expect(r).toMatchObject({ a: false, b: true, far: true, left: 0, gap: 0, charged: 1 });
    expect(r.z).toBeGreaterThan(5);
    expect(r.again).not.toBe('');
    expect(errors).toEqual([]);
  });

  test('friends in the way are hit too, and it does not count as Charging them', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const c = setAt(id.iron_hills_chariot[0], 0, 0, 0), w = setAt(id.iron_hills_warrior[0], 0, 5);
      window.WT_TEST_DICE = [1, 1, 1]; await ENGINE.chariotCharge(c, 0, 20, { through: true });
      return [!!w.alive, !!c.st.charged, +ENGINE.edge(c, w).toFixed(1), window.WT_TEST_DICE.length];
    }, id);
    expect(r).toEqual([true, false, 0, 0]);
  });

  test('Difficult Terrain halves the Move, and a 1 costs it a Wound; an Obstacle costs it three Strength 6 hits', async ({ app }) => {
    const { page } = app;
    let id = await setUp(page);
    const rough = await page.evaluate(async id => {
      const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); ENGINE.AREAS.push({ kind: 'wood', x: 0, z: 0, r: 20 }); ENGINE.bucketAreas();
      window.WT_TEST_DICE = [1]; await ENGINE.chariotCharge(c, 0, 20, { through: true }); return [+c.z.toFixed(1), c.w, window.WT_TEST_DICE.length];
    }, id);
    expect(rough).toEqual([4, 3, 0]);
    id = await setUp(page);
    const wall = await page.evaluate(async id => {
      const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); ENGINE.WALLS.push([-3, 6, 3, 6.5, 2]);
      window.WT_TEST_DICE = [6, 1, 6]; await ENGINE.chariotCharge(c, 0, 20, { through: true }); return [c.w, window.WT_TEST_DICE.length];
    }, id);
    expect(wall).toEqual([2, 0]);
  });

  test('it must Move if it can: the Move Phase does not end before it has driven or turned on the spot', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, c = setAt(id.iron_hills_chariot[0], 0, 0, 0); ENGINE.G.models[id.iron_hills_captain_chariot[0]].alive = 0;
      await ENGINE.nextMove(); const held = G.active === 'good' && G.phase === 'move';
      await ENGINE.chariotTurn(c, 0, -10); const rot = Math.abs(c.rot);
      await ENGINE.nextMove(); return [held, +rot.toFixed(2), c.x, c.z, G.active];
    }, id);
    expect(r).toEqual([true, 3.14, 0, 0, 'evil']);
  });

  test('in Combat after a Charge: one more Attack, and the losers are knocked Prone', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    await page.evaluate(id => { const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); c.st.charged = 1; setAt(id.orc_w[0], 0, c.r + .5); }, id);
    // three Attacks (2 + 1): 6 1 1 against 2; a Prone model takes two To Wound rolls a Strike: six 1s
    await fight(page, [6, 1, 1, 2, 1, 1, 1, 1, 1, 1]);
    await closed(page);
    expect(await page.evaluate(id => { const o = ENGINE.G.models[id.orc_w[0]]; return [!!o.alive, !!o.prone, window.WT_TEST_DICE.length]; }, id)).toEqual([true, true, 0]);
    expect(errors).toEqual([]);
  });

  test('it never Backs Away and is never knocked Prone', async ({ app }) => {
    const { page } = app, id = await setUp(page);
    await page.evaluate(id => { const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); setAt(id.orc_w[0], 0, c.r + .5); ENGINE.knockDown(c); }, id);
    await fight(page, [1, 1, 6, 1]);
    await closed(page);
    expect(await page.evaluate(id => { const c = ENGINE.G.models[id.iron_hills_chariot[0]]; return [c.x, c.z, !!c.prone, c.w]; }, id)).toEqual([0, 0, false, 4]);
  });

  test('Rapid-fire Bolt Thrower: D6 shots, 45° to either side, after a full Move and in Combat, never into a friend’s fight', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, c = setAt(id.iron_hills_chariot[0], 0, 0, 0), [a, b, d, e] = id.orc_w, out = {}; setAt(a, 0, 12); setAt(b, 12, 12); setAt(d, 12, 0); setAt(e, 0, c.r + .5);
      c.st.moved = 8; G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' }; G.ver++;
      const M = i => G.models[i], err = i => ENGINE.shotInfo(c, M(i)).err;
      out.can = ENGINE.canShoot(c); out.err = [a, b, d].map(err); out.own = err(e); out.need = ENGINE.shootNeed(c, M(a)).need; out.way = ENGINE.shotInfo(c, M(a)).inway.length;
      window.WT_TEST_DICE = [2, 4, 6]; await ENGINE.doShoot(c, M(a)); out.first = [!!M(a).alive, c.st.rapid, ENGINE.canShoot(c), c.rot];
      window.WT_TEST_DICE = [1]; await ENGINE.doShoot(c, M(b)); out.last = [window.WT_TEST_DICE.length, ENGINE.canShoot(c) !== ''];
      setAt(id.iron_hills_warrior[0], 0, c.r + 1.5); out.mixed = err(e); return out;
    }, id);
    expect(r.can).toBe('');
    expect(r.err.slice(0, 2)).toEqual(['', '']);
    expect(r.err[2]).toContain('45°');
    expect(r.own).toBe('');
    expect(r.need).toBe(4);
    expect(r.way).toBe(0);
    expect(r.first).toEqual([false, 2, '', 0]);
    expect(r.last).toEqual([0, true]);
    expect(r.mixed).toContain('Good never shoots into a fight');
    expect(errors).toEqual([]);
  });

  test('Dwarven Crew: a Warrior in base contact joins the crew and gives it a Wound back', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    const r = await page.evaluate(id => {
      const G = ENGINE.G, c = setAt(id.iron_hills_chariot[0], 0, 0, 0), w = setAt(id.iron_hills_warrior[0], c.r + .5, 0), out = [!!ENGINE.crewFor(w)];   // undamaged: no room on board
      c.w = 2; G.ver++; out.push(!!ENGINE.crewFor(w)); ENGINE.select(w.id); return out;
    }, id);
    expect(r).toEqual([false, true]);
    await page.locator('[data-act="crew"]').dispatchEvent('click');
    expect(await page.evaluate(id => [ENGINE.G.models[id.iron_hills_chariot[0]].w, !!ENGINE.G.models[id.iron_hills_warrior[0]].alive, ENGINE.casualties('good') > 0], id)).toEqual([3, false, true]);
    expect(errors).toEqual([]);
  });

  test('a Captain on a Chariot is one model with it; when it is wrecked he goes on on foot, thrown to the ground', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, c = setAt(id.iron_hills_captain_chariot[0], 0, 0, 0), S = ENGINE.S(c), out = { stats: [S.mv, S.f, S.a, c.w, c.wMax], r: c.r, mwf: [c.M, c.W, c.F], hc: ENGINE.canDeclare(c, 'Heroic Combat', 'fight') };
      c.F = 0; c.w = 1; window.WT_TEST_DICE = [1]; const g = []; await ENGINE.wound(c, 'rider', null, g);
      return Object.assign(out, { after: [c.uid, !!c.alive, c.w, !!c.prone, c.r, !!c.gear.shield || ENGINE.hasShield(c), c.M], kind: FigModel.kindOf(c) });
    }, id);
    expect(r).toEqual({ stats: [8, 5, 4, 4, 4], r: 2.76, mwf: [2, 1, 1], hc: false, after: ['iron_hills_captain', true, 2, true, .5, true, 2], kind: 'hero' });
    expect(errors).toEqual([]);
  });

  test('a player drives it with a click, and is asked first when a friend is in the way', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    await page.evaluate(id => { const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); setAt(id.iron_hills_warrior[0], 0, 6); ENGINE.select(c.id); ENGINE.clickAt(null, { x: 0, z: 8 }); }, id);
    await expect(page.locator('#box h3')).toContainText('Chariot Charge');
    await page.locator('#box button[data-v="x"]').click();
    await page.evaluate(id => { setAt(id.iron_hills_warrior[0], 60, 6); ENGINE.clickAt(null, { x: 0, z: 6 }); }, id);
    await page.waitForFunction(id => ENGINE.G.models[id.iron_hills_chariot[0]].st.moved > 0, id);
    expect(await page.evaluate(id => +ENGINE.G.models[id.iron_hills_chariot[0]].z.toFixed(1), id)).toBe(6);
    expect(errors).toEqual([]);
  });

  test('the NPC drives it into the enemy', async ({ app }) => {
    const { page, errors } = app, id = await setUp(page);
    const r = await page.evaluate(async id => {
      const c = setAt(id.iron_hills_chariot[0], 0, 0, 0); id.orc_w.forEach((i, k) => setAt(i, (k - 2.5) * 1.1, 7)); window.WT_TEST_DICE = Array(40).fill(6);
      await AI.driveChariot(c); return id.orc_w.filter(i => !ENGINE.G.models[i].alive).length;
    }, id);
    expect(r).toBeGreaterThan(1);
    expect(errors).toEqual([]);
  });

  test('default deployment: it stands clear of terrain, within 6" of its Captain, on every map', async ({ app }) => {
    test.setTimeout(120000);
    const { page } = app;
    const bad = await page.evaluate(sides => {
      const out = [];
      for (const map of MAP_ORDER) for (const scenario of ['to_the_death', 'domination']) {
        startGame({ limit: 1500, scenario, map, sides, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
        const G = ENGINE.G; for (const m of G.models) m.undeployed = 0; ENGINE.deployAuto();
        for (const wb of new Set(G.models.filter(m => m.side === 'good').map(m => m.wb))) { const p = ENGINE.deployProblems('good', wb); if (p) out.push(map + ': ' + p); }
        for (const c of G.models.filter(m => m.r > 2.5 && !m.engine)) if (ENGINE.terrainBlock(c.x, c.z, 2.1, 1)) out.push(map + ': the Chariot stands in terrain');
      }
      return out;
    }, ALL);
    expect(bad).toEqual([]);
  });
});

test.describe('the Ballista', () => {
  /* the engine at (0,-16) with its crew, an Orc 20" ahead */
  async function gun(page) {
    const id = await setUp(page);
    await page.evaluate(id => {
      const G = ENGINE.G, e = setAt(id.ih_ballista[0], 0, -16, 0), v = setAt(id.iron_hills_ballista[0], 0, -16 - e.r - .5); v.M = 0;
      setAt(id.ih_siege_crew[0], e.r + .5, -16); setAt(id.ih_siege_crew[1], -e.r - .5, -16); setAt(id.ih_siege_crew[2], .75, -16 - e.r - 1);
      setAt(id.orc_w[0], 0, 4); G.phase = 'shoot'; G.active = 'good'; G.sh = { sub: 'normal' }; G.ver++;
    }, id);
    return id;
  }

  test('a hit draws a line: no shot of Strength 6 or lower crosses it or aims within 3" of it, for either side', async ({ app }) => {
    const { page, errors } = app, id = await gun(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, M = i => G.models[i], out = {}, d = setAt(id.drar[0], -8, -6), o = id.orc_w;
      setAt(o[1], 8, -6); setAt(o[2], -8, 6); setAt(o[3], 3, -6);
      const err = i => ENGINE.shotInfo(d, M(i)).err;
      out.before = [o[1], o[2]].map(err);
      window.WT_TEST_DICE = [6, 6, 1, 1, 1, 1]; await ENGINE.doSiegeShot(M(id.ih_ballista[0]), M(o[0]));
      out.lines = ENGINE.twirls().length; out.after = [o[1], o[2], o[3]].map(err);
      M(o[1]).gear.missile = 'dwarfbow'; out.foe = ENGINE.shotInfo(M(o[1]), d).err;
      G.turn++; out.next = [ENGINE.twirls().length, err(o[1])]; return out;
    }, id);
    expect(r.before).toEqual(['', '']);
    expect(r.lines).toBe(1);
    expect(r.after[0]).toContain('Twirly Whirlies');
    expect(r.after[1]).toBe('');
    expect(r.after[2]).toContain('Twirly Whirlies');
    expect(r.foe).toContain('Twirly Whirlies');
    expect(r.next).toEqual([0, '']);
    expect(errors).toEqual([]);
  });

  test('it shoots first: a Heroic Shoot every turn, for free', async ({ app }) => {
    const { page, errors } = app, id = await gun(page);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, v = G.models[id.iron_hills_ballista[0]], e = G.models[id.ih_ballista[0]]; for (const m of G.models) m.M = 0; G.priority = 'evil'; G.active = 'evil';
      ENGINE.startShootPhase({}); await new Promise(r => setTimeout(r, 300)); return [G.sh.sub, G.sh.hero === e.id, G.active, ENGINE.canShoot(v) !== '', ENGINE.canShoot(e)];
    }, id);
    expect(r).toEqual(['heroic', true, 'good', true, '']);
    expect(errors).toEqual([]);
  });
});

test('NPC against NPC with a Chariot, a Ballista and a Captain on a Chariot: the battle runs to its end without errors', async ({ app }) => {
  test.setTimeout(300000);
  const { page, errors } = app;
  await seedNpc(page, 4711);
  const over = await page.evaluate(sides => new Promise(res => startGame({ limit: 1500, scenario: 'to_the_death', map: 'forest', sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 }, { fast: true, training: true, onOver: res })).then(o => o.vp), ALL);
  expect(over.good).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('The Old Twirly Whirlies: the line also guards models within 3" of it, when the shot itself does not cross it', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', opt: 'bow', n: 1 }] }] }, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', opt: '', n: 1 }] }] } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
    const G = ENGINE.G, m = G.models.find(o => o.uid === 'w_mt'), e = G.models.find(o => o.uid === 'orc_w'); m.x = 15; m.z = 0;
    G.twirl = [{ turn: G.turn, x1: 0, z1: -10, x2: 0, z2: 10 }]; return [2.9, 3.1, -2].map(d => { e.x = d < 0 ? d : d + e.r; e.z = 0; return ENGINE.twirlCross(m, e); });
  });
  expect(r).toEqual([true, false, true]);
  expect(app.errors).toEqual([]);
});
