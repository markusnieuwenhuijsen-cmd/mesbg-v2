// Kingdom of Rohan as Tabletop Admiral lists it: profiles, options, the Royal Guard and the Heroes' own rules. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = (warbands, gen = 'Théoden, King of Rohan', evil = [], key = 'WH') => ({
  good: { key: 'KR', gen, warbands },
  evil: { key, gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }, ...evil] }
});
// everyone to the table edges; the tests then place the models they need on clear ground
const clear = page => page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });
const at = (page, uid, x, z) => page.evaluate(({ uid, x, z }) => { const m = ENGINE.G.models.find(o => o.uid === uid && !o.placed); m.x = x; m.z = z; m.placed = 1; ENGINE.G.ver++; return m.id; }, { uid, x, z });

test.describe('Kingdom of Rohan next to Tabletop Admiral', () => {
  test('profiles, points and options of every unit', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const o = {};
      for (const k of Object.keys(ARMY.KR.heroes).concat(ARMY.KR.warriors)) { const u = UNITS[k]; o[k] = [u.pts, u.stats.join(), u.mwf ? u.mwf.join() : '', ARMY.KR.heroes[k] || '', u.opts.filter(x => !x.onlyIn || x.onlyIn.includes('KR')).map(x => x.pts).sort((a, b) => a - b).join()].join('|'); }
      return o;
    });
    expect(r).toEqual({
      theoden: '75|6,5,4,4,5,2,2,5,5|3,3,1|legend|5,5,20,25',
      theodred: '85|6,6,4,4,6,3,2,5,6|3,3,1|valour|5,20',
      eomer: '110|6,6,4,4,6,3,3,4,5|3,3,3|valour|5,5,20,25',
      eowyn: '60|6,5,4,4,4,2,2,4,5|2,2,3|minor|5,5,5,20',
      erkenbrand: '90|6,5,4,4,7,2,2,6,6|2,2,2|fortitude|',
      deorwine: '70|6,5,4,4,7,2,2,6,6|2,2,2|fortitude|20',
      elfhelm: '60|6,4,3,4,6,3,2,6,6|2,1,2|fortitude|20',
      gamling: '55|6,5,4,4,6,2,2,6,5|2,1,1|fortitude|20,40',
      hama: '60|6,5,4,4,6,2,2,6,6|2,1,1|fortitude|',
      grimbold: '65|6,5,4,4,5,2,2,6,6|2,2,1|fortitude|',
      king_huntsman: '55|6,3,3,4,5,1,2,6,6|2,1,1|minor|',
      cap_rohan: '45|6,4,4,4,5,2,2,6,6|2,1,1|fortitude|5,5,20',
      w_rohan: '6|6,3,4,3,4,1,1,7,6|||1,1,3,25,28',
      rohan_outrider: '8|6,3,3,3,4,1,1,7,6|||5',
      rider_rohan: '14|6,3,4,3,5,1,1,7,6|||1,2,3,25,26',
      rohan_guard: '11|6,4,4,3,6,1,1,7,6|||2,5,7'
    });
  });

  test('the Royal Guard only joins a Hero with Leader (Rohan Royal Guard)', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const e = hero => WTB.check('good', { good: [{ hero, opts: [], f: [{ uid: 'rohan_guard', opt: '', n: 1 }] }] }, { good: 'KR' }, 500).err;
      return Object.fromEntries(Object.keys(ARMY.KR.heroes).map(h => [h, !e(h).length]));
    });
    expect(Object.keys(r).filter(h => r[h]).sort()).toEqual(['deorwine', 'eomer', 'gamling', 'hama', 'theoden', 'theodred']);
  });

  test('Westfold Redshields only ride with Erkenbrand and treat him as a banner', async ({ app }) => {
    const { page } = app;
    const errs = hero => page.evaluate(hero => WTB.check('good', { good: [{ hero, opts: [], f: [{ uid: 'rider_rohan', opt: 'red', n: 1 }] }] }, { good: 'KR' }, 500).err.length, hero);
    expect([await errs('erkenbrand'), await errs('grimbold')]).toEqual([0, 1]);
    await startSmall(page, { sides: sides([wb('erkenbrand', [], [{ uid: 'rider_rohan', opt: 'red', n: 1 }, { uid: 'rider_rohan', opt: '', n: 1 }])], 'Erkenbrand, Captain of Rohan') });
    const look = z => page.evaluate(z => {
      const G = ENGINE.G, e = G.models.find(m => m.uid === 'erkenbrand'), rs = G.models.filter(m => m.uid === 'rider_rohan'); e.x = 0; e.z = z; rs[0].x = -2; rs[1].x = 2; rs[0].z = rs[1].z = 10; G.ver++;
      const b = ENGINE.bannerFor({ good: rs.map(m => m.id), evil: [], sup: { good: [], evil: [] } }, 'good'); return b ? rs.map(m => [!!m.gear.redshield, b.has(m.id)]) : null;
    }, z);
    expect(await look(13)).toEqual([[true, true], [false, false]]);
    expect(await look(17)).toBe(null);
  });

  test('armour on Snowmane protects the horse, not Théoden', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden', ['snow'])]) });
    expect(await page.evaluate(() => { const t = ENGINE.G.models.find(m => m.uid === 'theoden'); return [ENGINE.S(t).d, ENGINE.partD(t, 'mount')]; })).toEqual([5, 5]);
  });

  test('a Rider keeps his shield with a bow only while mounted, and may carry throwing spears', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden', [], [{ uid: 'rider_rohan', opt: 'ts', n: 1 }])]) });
    const r = await page.evaluate(() => { const m = ENGINE.G.models.find(o => o.uid === 'rider_rohan'), up = ENGINE.S(m).d; m.mount = null; return { up, down: ENGINE.S(m).d, guns: [m.gear.missile, m.gear.missile2], spear: ENGINE.canSpear(m) }; });
    expect(r).toEqual({ up: 5, down: 4, guns: ['bow', 'tspear'], spear: true });
  });
});

test.describe('Théoden and his household', () => {
  test('Stand Fast 12", Sworn Protectors and Doorward last while Théoden lives', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden'), wb('hama', [], [{ uid: 'rohan_guard', n: 1 }]), wb('gamling'), wb('deorwine')]) });
    await clear(page); await at(page, 'hama', 0, 15); await at(page, 'rohan_guard', 3, 15);
    const look = () => page.evaluate(() => { const g = u => ENGINE.G.models.find(m => m.uid === u); return { sworn: ['hama', 'gamling', 'deorwine'].map(u => ENGINE.courageAuto(g(u), 'broken')), dom: [ENGINE.dominance(g('hama')), ENGINE.dominance(g('rohan_guard'))], sf: ENGINE.flag(g('theoden'), 'standFast') }; });
    expect(await look()).toEqual({ sworn: ['Sworn Protector', 'Sworn Protector', 'Sworn Protector'], dom: [2, 2], sf: 12 });
    await page.evaluate(() => ENGINE.kill(ENGINE.G.models.find(m => m.uid === 'theoden')));
    const after = await look();
    expect(after.sworn).toEqual(['', '', '']); expect(after.dom).toEqual([1, 1]);
  });

  test('The will of men: near Gríma he fights at 3, spends no Will and declares nothing', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden')], undefined, [wb('saruman'), wb('grima')]) });
    await clear(page); await at(page, 'theoden', 0, 15); await at(page, 'grima', 0, 9);
    const look = () => page.evaluate(() => { const t = ENGINE.G.models.find(m => m.uid === 'theoden'); return [ENGINE.S(t).f, ENGINE.canDeclare(t, 'Heroic March', 'move'), ENGINE.corrupted(t)]; });
    expect(await look()).toEqual([3, false, true]);
    await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'grima').z = 0; ENGINE.G.ver++; });
    expect(await look()).toEqual([5, true, false]);
  });

  test('Faithful Servant: on Snowmane he re-rolls a failed test to charge a Terror model', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden', ['snow2'])]) });
    await dice(page, 1, 1, 6, 6);
    expect(await page.evaluate(() => ENGINE.courage(ENGINE.G.models.find(m => m.uid === 'theoden'), 'terror', []))).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });

  test('Royal Standard: 6" banner, no Duel penalty, and a natural 6 saves a Might Point', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden'), wb('gamling', ['standard'])]) });
    await clear(page); await at(page, 'theoden', 0, 15); await at(page, 'gamling', 5, 15);
    await dice(page, 6, 5);
    const r = await page.evaluate(() => { const g = u => ENGINE.G.models.find(m => m.uid === u), t = g('theoden'), f = { good: [t.id], evil: [], sup: { good: [], evil: [] } }; const b = !!ENGINE.bannerFor(f, 'good'); ENGINE.spendMight(t, 1); const free = t.M; ENGINE.spendMight(t, 1); return { b, pen: ENGINE.flag(g('gamling'), 'noBannerPen'), free, paid: t.M }; });
    expect(r).toEqual({ b: true, pen: 1, free: 3, paid: 2 });
  });
});

/* a fight on clear ground at (0, 15): the Hero with n orcs round him */
const fight = async (page, uid, n) => {
  await clear(page); const me = await at(page, uid, 0, 15);
  return page.evaluate(({ me, n }) => {
    const G = ENGINE.G, h = G.models[me], orcs = G.models.filter(m => m.uid === 'orc_w');
    orcs.slice(0, n).forEach((o, k) => { const a = k * 2 * Math.PI / 3; o.x = Math.sin(a) * (h.r + o.r + .01); o.z = 15 + Math.cos(a) * (h.r + o.r + .01); });
    G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats();
    return { me, orc: orcs[0].id };
  }, { me, n });
};
const run = (page, id) => page.evaluate(async id => { const G = ENGINE.G, f = G.fights.find(f => f.good.includes(id)); G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; return f.lost; }, id);

test.describe('Strikes and Duels', () => {
  test('Herugrim wins a tie at his own Fight Value without a roll-off', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden')]) });
    const ids = await fight(page, 'theoden', 1);
    await page.evaluate(id => { const o = ENGINE.G.models[id]; o.fx.hstrike = 5 - ENGINE.S(o).f; const t = ENGINE.G.models.find(m => m.uid === 'theoden'); t.M = 0; }, ids.orc);
    await dice(page, 4, 2, 4, 1, 1, 1, 1, 1);   // Théoden 4 and 2, the orc 4: a tie at Fight 5; then only Strikes
    expect(await run(page, ids.me)).toBe('evil');
  });

  test('Reckless Charge: Théodred re-rolls failed To Wound rolls on a turn he charged, and must charge when he can', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theodred')], 'Théodred, Prince of Rohan') });
    await clear(page); const id = await at(page, 'theodred', 0, 15); await at(page, 'orc_w', 0, 11);
    const forced = () => page.evaluate(id => { const G = ENGINE.G; G.phase = 'move'; G.active = G.priority = 'good'; return ENGINE.forcedCharges(G.models[id]).map(e => e.uid); }, id);
    expect(await forced()).toEqual(['orc_w']);
    const strike = () => page.evaluate(async id => { const G = ENGINE.G; return ENGINE.woundRoll({ src: G.models[id], str: 4, tgt: G.models.find(m => m.uid === 'orc_cap'), part: 'rider', strike: 1, noMight: true, groups: [], label: 'Strike' }); }, id);
    await dice(page, 2, 2); await strike(); expect(await diceLeft(page)).toBe(1);
    await page.evaluate(id => { ENGINE.G.models[id].st.charged = 1; }, id);
    await dice(page, 2, 2); await strike(); expect(await diceLeft(page)).toBe(0);
    expect(await forced()).toEqual(['orc_w']);
  });

  test('The Price of Grief lasts for the rest of the game and forces Éomer to charge', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden'), wb('eomer')]) });
    await clear(page); const id = await at(page, 'eomer', 0, 15); await at(page, 'orc_w', 0, 11);
    const forced = () => page.evaluate(id => { const G = ENGINE.G; G.phase = 'move'; G.active = G.priority = 'good'; return ENGINE.forcedCharges(G.models[id]).length; }, id);
    expect(await forced()).toBe(0);
    await page.evaluate(() => { ENGINE.kill(ENGINE.G.models.find(m => m.uid === 'theoden')); ENGINE.G.models.forEach(m => { m.st = {}; }); });   // the states of a new turn
    expect(await forced()).toBe(1);
    expect(await page.evaluate(id => ENGINE.G.models[id].priceGrief, id)).toBe(1);
  });

  test('Éowyn: 1s near Théoden; once he is slain she is Fearless and hunts the slayer', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden'), wb('eowyn')]) });
    await clear(page); const id = await at(page, 'eowyn', 0, 15); await at(page, 'theoden', 2, 15);
    const strike = who => page.evaluate(async ({ id, who }) => { const G = ENGINE.G; return ENGINE.woundRoll({ src: G.models[id], str: 4, tgt: G.models.find(m => m.uid === who), part: 'rider', strike: 1, noMight: true, groups: [], label: 'Strike' }); }, { id, who });
    await dice(page, 1, 2); await strike('orc_cap'); expect(await diceLeft(page)).toBe(0);
    await page.evaluate(async () => { const G = ENGINE.G, t = G.models.find(m => m.uid === 'theoden'); t.w = 1; t.F = 0; await ENGINE.wound(t, 'rider', G.models.find(m => m.uid === 'orc_cap'), []); });
    expect(await page.evaluate(id => ENGINE.courageAuto(ENGINE.G.models[id], 'broken'), id)).toBe('Fearless');
    await dice(page, 2, 2); await strike('orc_cap'); expect(await diceLeft(page)).toBe(0);
    await dice(page, 2, 2); await strike('orc_w'); expect(await diceLeft(page)).toBe(1);
  });

  test('For Théoden!: Déorwine declares a free Heroic Combat to reach him', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theoden'), wb('deorwine')]) });
    await clear(page);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), o = G.models.filter(m => m.uid === 'orc_w'), t = g('theoden'), d = g('deorwine');
      t.x = 0; t.z = 15; o[0].x = t.r + o[0].r + .01; o[0].z = 15; d.x = -4; d.z = 15; o[1].x = -4 - d.r - o[1].r - .01; o[1].z = 15;
      G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); G.ctrl.good = 'ai'; const M = d.M;
      await ENGINE.letHimGoDeclare({}); G.ctrl.good = 'human';
      const f = G.fights.find(f => f.good.includes(d.id)); return { hc: f.hc[0] === d.id, to: f.letGo === t.id, free: d.M === M };
    });
    expect(r).toEqual({ hc: true, to: true, free: true });
  });
});

test.describe('Shots, horses and the Horn', () => {
  test('Elfhelm has throwing spears without the -1 for Moving; he may not shoot into a fight as Legolas does', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('elfhelm')], 'Elfhelm, Captain of Rohan') });
    await clear(page); const id = await at(page, 'elfhelm', 0, 15); await at(page, 'orc_w', 0, 10);
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id]; m.st.moved = 2; return { w: m.gear.missile, need: ENGINE.shootNeed(m, ENGINE.G.models.find(o => o.uid === 'orc_w')).need, pin: !!ENGINE.flag(m, 'pinpoint') }; }, id);
    expect(r).toEqual({ w: 'tspear', need: 3, pin: false });
  });

  test('Master Archer: a 2 passes an In The Way Test and a slain Hero restores his Might', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('king_huntsman')], "King's Huntsman") });
    await clear(page); const id = await at(page, 'king_huntsman', 0, 15); await at(page, 'orc_w', 0, 8); await at(page, 'orc_cap', 0, 4);
    await dice(page, 6, 2, 6, 6, 6);   // hit, past the warrior on a 2, wound
    const r = await page.evaluate(async id => { const G = ENGINE.G, h = G.models[id], c = G.models.find(m => m.uid === 'orc_cap'); c.w = 1; c.F = 0; h.M = 0; G.phase = 'shoot'; G.active = 'good'; const err = ENGINE.shotInfo(h, c); await ENGINE.doShoot(h, c); return { way: err.inway.length, dead: !c.alive, M: h.M }; }, id);
    expect(r).toEqual({ way: 1, dead: true, M: 2 });
  });

  test('Sure-footed Steed: a 6 keeps Théodred on Brego', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theodred', ['brego'])], 'Théodred, Prince of Rohan') });
    const knock = () => page.evaluate(async () => { const m = ENGINE.G.models.find(o => o.uid === 'theodred'); m.M = 0; ENGINE.knockDown(m); await ENGINE.flushThrown([]); return { up: !m.prone, rides: !!m.mount }; });
    await dice(page, 6); expect(await knock()).toEqual({ up: true, rides: true });
    await dice(page, 5, 6); expect((await knock()).rides).toBe(false);
  });

  test('a Rohan rider can Dismount: he stands next to his horse', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('elfhelm', [], [{ uid: 'rider_rohan', opt: '', n: 1 }])], 'Elfhelm, Captain of Rohan') });
    await clear(page); const id = await at(page, 'rider_rohan', 0, 15);
    const r = await page.evaluate(async id => { const m = ENGINE.G.models[id]; await ENGINE.doDismount(m, m.x + 3, m.z); return { rides: ENGINE.isCav(m), far: Math.round(Math.hypot(m.x, m.z - 15) * 100) / 100, r: m.r }; }, id);
    expect(r).toEqual({ rides: false, far: 1.31, r: .5 });
  });

  test('Horn of the Hammerhand: once per game, -1 Courage within 24"', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('erkenbrand')], 'Erkenbrand, Captain of Rohan') });
    await clear(page); await at(page, 'erkenbrand', 0, 15); await at(page, 'orc_w', 0, 5);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, e = G.models.find(m => m.uid === 'erkenbrand'), o = G.models.find(m => m.uid === 'orc_w');
      const b0 = ENGINE.courageBonus(o, 'broken'); e.hornBlown = G.turn; const b1 = ENGINE.courageBonus(o, 'broken'); o.z = -20; const far = ENGINE.courageBonus(o, 'broken');
      return { near: b1 - b0, far: far - b0, mounted: !!e.mount, own: ENGINE.courageBonus(e, 'broken') };
    });
    expect(r).toEqual({ near: -1, far: 0, mounted: true, own: 1 });
  });
});
