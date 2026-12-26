// The Gundabad Ogre and the Gundabad Catapult Troll (Army of Gundabad). Profiles, points and rules from Tabletop Admiral;
// the Catapult shoots by the Siege Engine rules of the Rules Manual, with the exceptions Tabletop Admiral gives.
const { test, expect, startSmall, dice } = require('./helpers');

const SIDES = { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] }] },
  evil: { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [{ hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_ogre', n: 1, opt: '' }, { uid: 'gundabad_orc_warrior', n: 3, opt: 'sh' }] }, { hero: 'gundabad_catapult_troll', opts: [], f: [] }] } };

/* everything off the table except what a test puts down */
const begin = async page => {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    const G = ENGINE.G, by = u => G.models.filter(m => m.uid === u);
    G.models.forEach((m, i) => { m.x = 500 + i * 9; m.z = 500; m.M = 0; });
    G.active = 'evil'; G.priority = 'evil'; G.ver++;
    window.CT = by('gundabad_catapult_troll')[0]; window.OG = by('gundabad_ogre')[0]; window.OW = by('gundabad_orc_warrior'); window.MEN = by('w_mt'); window.CAP = by('cap_mt')[0];
    window.lay = (m, x, z, rot) => { m.x = x; m.z = z; m.rot = rot || 0; G.ver++; };
    window.shoot = () => { G.phase = 'shoot'; G.active = 'evil'; G.sh = { sub: 'normal' }; G.ver++; };
  });
};

test('profiles, points and tiers are those of Tabletop Admiral', async ({ app }) => {
  await begin(app.page);
  const r = await app.page.evaluate(() => {
    const o = UNITS.gundabad_ogre, c = UNITS.gundabad_catapult_troll, chk = f => WTB.check('evil', { evil: [{ hero: 'azog', opts: ['harm'], f: [{ uid: 'gundabad_ogre', n: 1 }] }, { hero: 'gundabad_catapult_troll', opts: [], f }] }, { evil: 'GUN' }, 700);
    return { ogre: [o.pts, o.base, o.stats], cat: [c.pts, c.base, c.stats, c.mwf, c.heroics, ARMY.GUN.heroes.gundabad_catapult_troll], pts: chk([]).pts, ok: chk([]).err, led: chk([{ uid: 'gundabad_orc_warrior', n: 1, opt: 'sh' }]).err.length > 0,
      dom: [ENGINE.dominance(OG), ENGINE.dominance(CT)], monster: [OG, CT].map(m => ENGINE.isMonster ? ENGINE.isMonster(m) : UNITS[m.uid].kw.includes('Monster')) };
  });
  expect(r).toEqual({ ogre: [60, 50, [8, 5, 6, 6, 5, 3, 3, 7, 7]], cat: [180, 160, [6, 7, 4, 8, 8, 3, 5, 6, 7], [0, 0, 0], [], 'independent'], pts: 185 + 60 + 180, ok: [], led: true, dom: [3, 5], monster: [true, true] });
});

test.describe('the Catapult', () => {
  test('shoots from 12" to 96", without crew, on a 4+; the target is slain and models within 2" take a Strength 5 hit', async ({ app }) => {
    const { page, errors } = app; await begin(page);
    await page.evaluate(() => { lay(CT, 0, -12); lay(CAP, 0, 12); lay(MEN[0], 1.5, 12); lay(MEN[1], 6, 12); CAP.F = 0; shoot(); });
    const r0 = await page.evaluate(() => { const near = MEN[2]; lay(near, 0, -4); const e = ENGINE.siegeInfo(CT, near).err; lay(near, 600, 600); return [e, ENGINE.canShoot(CT)]; });
    expect(r0).toEqual(['too close (at least 12″)', '']);
    await dice(page, 4, 6, 6, 6);   // hit, Dead On, Wound on the Captain, Wound on the man beside him
    const r = await page.evaluate(async () => { await ENGINE.doShoot(CT, CAP); return { cap: !!CAP.alive, near: !!MEN[0].alive, far: !!MEN[1].alive, again: ENGINE.canShoot(CT) }; });
    expect(r).toEqual({ cap: false, near: false, far: true, again: 'has already shot' });
    expect(errors).toEqual([]);
  });

  test('after its full Move it may still shoot, but only hits on a natural 6', async ({ app }) => {
    const { page } = app; await begin(page);
    await page.evaluate(() => { lay(CT, 0, -12); lay(CAP, 0, 12); shoot(); CT.st.moved = 6; });
    expect(await page.evaluate(() => [ENGINE.canShoot(CT), ENGINE.shootNeed(CT, CAP).only6])).toEqual(['', true]);
    await dice(page, 5);
    expect(await page.evaluate(async () => { await ENGINE.doShoot(CT, CAP); return !!CAP.alive; })).toBe(true);
    await dice(page, 6, 6, 6);
    expect(await page.evaluate(async () => { CT.st.shots = 0; CAP.F = 0; await ENGINE.doShoot(CT, CAP); return !!CAP.alive; })).toBe(false);
  });

  test('it turns to a target outside its 45° arc and shoots at -1', async ({ app }) => {
    const { page } = app; await begin(page);
    await page.evaluate(() => { lay(CT, 0, -12, Math.PI); lay(CAP, 0, 12); shoot(); });
    expect(await page.evaluate(() => [ENGINE.shotInfo(CT, CAP).err, ENGINE.shootNeed(CT, CAP).need])).toEqual(['', 5]);
    await dice(page, 4);
    expect(await page.evaluate(async () => { await ENGINE.doShoot(CT, CAP); return [!!CAP.alive, Math.abs(CT.rot) < .01]; })).toEqual([true, true]);
  });

  test('it may shoot while Engaged; a natural 1 then costs it a Wound, and otherwise does not', async ({ app }) => {
    const { page } = app; await begin(page);
    await page.evaluate(() => { lay(CT, 0, -12); lay(CAP, 0, 12); lay(MEN[0], 0, -12 + CT.r + MEN[0].r + .01); shoot(); });
    expect(await page.evaluate(() => [ENGINE.engaged(CT), ENGINE.canShoot(CT)])).toEqual([true, '']);
    await dice(page, 1);
    expect(await page.evaluate(async () => { await ENGINE.doShoot(CT, CAP); return CT.w; })).toBe(4);
    await dice(page, 1);
    expect(await page.evaluate(async () => { lay(MEN[0], 600, 600); CT.st.shots = 0; await ENGINE.doShoot(CT, CAP); return CT.w; })).toBe(4);
  });

  test('an enemy in base contact does not disable it, and the NPC stands still and shoots', async ({ app }) => {
    const { page, errors } = app; await begin(page);
    await dice(page, 3, 3, 3);   // the shot misses: a hit followed by a 1 goes Wide of the Mark, and then the game waits for Good to choose another target
    const r = await page.evaluate(async () => {
      lay(CT, 0, -16); lay(CAP, 0, 14); lay(MEN[0], 0, -16 + CT.r + MEN[0].r + .01); ENGINE.G.fights = []; ENGINE.disableEngines(); const alive = !!CT.alive;
      lay(MEN[0], 600, 600); shoot(); ENGINE.G.ctrl.evil = 'ai'; await AI.shootPhase('evil'); return { alive, shots: CT.st.shots };
    });
    expect(r).toEqual({ alive: true, shots: 1 });
    expect(errors).toEqual([]);
  });
});

/* a whole Combat between the Catapult Troll and the Captain (60 Wounds, Defence 8), with every die the same */
const combat = (page, die) => page.evaluate(async die => {
  const G = ENGINE.G; lay(CT, 0, 0); lay(CAP, 0, CT.r + CAP.r + .01); CAP.w = 60; CAP.F = 0; UNITS.cap_mt.stats[4] += 8 - ENGINE.S(CAP).d; G.ctrl = { good: 'ai', evil: 'human' }; G.phase = 'fight'; G.priority = 'evil'; G.ver++;
  ENGINE.pairCombats(); const f = G.fights.find(f => f.evil.includes(CT.id));
  window.WT_TEST_DICE = Array(300).fill(die); let seen = '';
  const p = ENGINE.openCombat(f), box = setInterval(() => { const b = document.querySelector('#modal:not([hidden]) button.seal'); if (b) b.click(); }, 40);
  await Promise.race([p, new Promise(r => setTimeout(r, 8000))]); clearInterval(box); window.WT_TEST_DICE = null; seen += document.body.textContent;
  return { d: ENGINE.S(CAP).d, lost: 60 - CAP.w, crew: (seen.match(/Goblin Crew: \d more Strikes at Strength \d/) || [])[0] };
}, die);

test('Metal Gauntlets: its three Strikes are at Strength 10 (a 3 wounds Defence 8), those of the Goblin Crew at Strength 3', async ({ app }) => {
  await begin(app.page);
  expect(await combat(app.page, 3)).toEqual({ d: 8, lost: 3, crew: 'Goblin Crew: 3 more Strikes at Strength 3' });
  expect(app.errors).toEqual([]);
});

test('Goblin Crew: D6 more Strikes after its own', async ({ app }) => {
  await begin(app.page);
  expect(await combat(app.page, 6)).toEqual({ d: 8, lost: 9, crew: 'Goblin Crew: 6 more Strikes at Strength 3' });
});

test.describe('Relentless Advance', () => {
  // the Ogre behind a full line of Orcs, wall to wall between two rocks
  const line = page => page.evaluate(() => {
    lay(OG, 0, 0); lay(CAP, 0, 5.5); lay(OW[0], 0, 2.2); lay(OW[1], 1.05, 2.2); lay(OW[2], -1.05, 2.2);
    ENGINE.WALLS.push([-24, 2, -1.6, 2.4], [1.6, 2, 24, 2.4]);
  });

  test('with no clear way it charges through friendly Orcs, who each suffer a Strength 3 hit', async ({ app }) => {
    const { page, errors } = app; await begin(page); await line(page);
    const spot = await page.evaluate(() => { const s = ENGINE.chargeSpot(OG, CAP); return s && { tread: s.tread.length > 0, crushed: s.crushed.length }; });
    expect(spot).toEqual({ tread: true, crushed: 0 });
    const r = await page.evaluate(async () => {
      window.WT_TEST_DICE = Array(60).fill(6); const p = ENGINE.doCharge(OG, CAP); let asked = '';
      const box = setInterval(() => { const m = document.querySelector('#modal:not([hidden])'), b = m && m.querySelector('button.seal'); if (b) { asked += m.textContent; b.click(); } }, 40);
      await p; clearInterval(box); window.WT_TEST_DICE = null;
      return { asked: asked.includes('Relentless Advance'), touch: ENGINE.touching(OG, CAP), dead: OW.filter(o => !o.alive).length };
    });
    expect(r.asked).toBe(true); expect(r.touch).toBe(true); expect(r.dead).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('a clear way is always taken first, and a Troll cannot do it', async ({ app }) => {
    const { page } = app; await begin(page);
    const r = await page.evaluate(() => {
      lay(OG, 0, 0); lay(CAP, 0, 5.5); lay(OW[0], 0, 2.2); const free = ENGINE.chargeSpot(OG, CAP);
      lay(OW[1], 1.05, 2.2); lay(OW[2], -1.05, 2.2); ENGINE.WALLS.push([-24, 2, -1.6, 2.4], [1.6, 2, 24, 2.4]); ENGINE.G.ver++;
      OG.uid = 'gundabad_troll'; const troll = ENGINE.chargeSpot(OG, CAP); OG.uid = 'gundabad_ogre';
      return { free: !!free && !free.tread, troll };
    });
    expect(r).toEqual({ free: true, troll: null });
  });

  test('friends it ends on top of are slain; only a player is offered that, never the NPC', async ({ app }) => {
    const { page } = app; await begin(page);
    const r = await page.evaluate(() => {
      lay(OG, 0, 0); lay(CAP, 0, 4); const R = CAP.r + OW[0].r + .02;
      // ring the Captain with Orcs so that no clear place is left
      const G = ENGINE.G, extra = [...OW, ...G.models.filter(m => m.uid === 'gundabad_orc_captain')]; extra.forEach((o, i) => lay(o, Math.sin(i * Math.PI / 2 + Math.PI / 4) * R, 4 + Math.cos(i * Math.PI / 2 + Math.PI / 4) * R));
      const human = ENGINE.chargeSpot(OG, CAP); G.ctrl.evil = 'ai'; G.ver++; const npc = ENGINE.chargeSpot(OG, CAP);
      return { human: human && human.crushed.length > 0, npc };
    });
    expect(r).toEqual({ human: true, npc: null });
  });
});
