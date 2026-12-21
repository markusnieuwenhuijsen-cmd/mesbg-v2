// Moria (with its Dragon), Dragons of the North and Desolator of the North: army lists, profiles and every new special rule.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const MOTW = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 2 }] }] };
// 0 Captain, 1-2 bowmen, 3-4 Warriors of Minas Tirith | 5 Dragon (Breathe Fire, Superior Intellect, Tough Hide), 6 Cave Drake
const DN = { good: MOTW, evil: { key: 'DN', gen: 'Dragon', warbands: [{ hero: 'dragon', opts: ['breath', 'intellect', 'hide'], f: [] }, { hero: 'cave_drake', opts: [], f: [] }] } };
// 0 Captain, 1-2 bowmen, 3-4 Warriors | 5 Smaug
const DS = { good: MOTW, evil: { key: 'DS', gen: 'Smaug', warbands: [{ hero: 'smaug', opts: [], f: [] }] } };
// 0-4 as above | 5 Durbûrz, 6-8 Goblins, 9 Drúzhag, 10 Cave Drake, 11 Gróblog, 12 Goblin, 13 Dweller in the Dark
const MO = { good: MOTW, evil: { key: 'MO', gen: 'Durbûrz', warbands: [
  { hero: 'durburz', opts: [], f: [{ uid: 'gob_w', n: 3, opt: 'sh' }] }, { hero: 'druzhag', opts: [], f: [] }, { hero: 'cave_drake', opts: [], f: [] },
  { hero: 'groblog', opts: [], f: [{ uid: 'gob_w', n: 1 }, { uid: 'dweller', n: 1 }] }] } };
const CAP = 0, BOW = 1, BOW2 = 2, MT = 3, MT2 = 4;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const set = (page, id, v) => page.evaluate(({ id, v }) => { Object.assign(ENGINE.G.models[id], v); ENGINE.G.ver++; }, { id, v });
const get = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { alive: !!m.alive, w: m.w, M: m.M, prone: !!m.prone, ablaze: !!m.ablaze, x: m.x, z: m.z, gold: m.gold || 0 }; }, id);
const shoot = (page, a, b) => page.evaluate(async ({ a, b }) => { const G = ENGINE.G; G.phase = 'shoot'; G.active = G.models[a].side; return await ENGINE.doShoot(G.models[a], G.models[b]); }, { a, b });
const logText = page => page.evaluate(() => ENGINE.G.log.map(e => e.t).join(' | '));

test.describe('army lists', () => {
  const chk = (page, key, wbs, limit = 500) => page.evaluate(({ key, wbs, limit }) => WTB.check('evil', { evil: wbs }, { evil: key }, limit), { key, wbs, limit });
  const wb = arr => arr.map(([hero, opts, f]) => ({ hero, opts, f: (f || []).map(([uid, opt, n]) => ({ uid, opt, n })) }));

  test('the sample armies follow the rules', async ({ app }) => {
    const { page } = app;
    const p = await page.evaluate(() => ({ MO: WTB.preset('MO'), DN: WTB.preset('DN'), DS: WTB.preset('DS') }));
    const mo = await chk(page, 'MO', p.MO), dn = await chk(page, 'DN', p.DN), ds = await chk(page, 'DS', p.DS, 700);
    expect(mo.err).toEqual([]); expect(mo.pts).toBe(496); expect(mo.gen).toBe('Durbûrz, Goblin-King of Moria');
    expect(dn.err).toEqual([]); expect(dn.pts).toBe(500); expect(dn.gen).toBe('Dragon');
    expect(ds.err).toEqual([]); expect(ds.pts).toBe(700); expect(ds.gen).toBe('Smaug');
  });

  test('Smaug alone costs 700 points', async ({ app }) => {
    const c = await chk(app.page, 'DS', wb([['smaug', []]]), 500);
    expect(c.err).toContain('700 points is more than the limit of 500.');
  });

  test('a Dragon takes at most two options; the General of Dragons of the North three (Beast of Legend)', async ({ app }) => {
    const { page } = app;
    const three = ['breath', 'fly', 'hide'];
    expect((await chk(page, 'MO', wb([['durburz', []], ['dragon', three]]))).err).toContain('A Dragon may take at most 2 options, now 3.');
    expect((await chk(page, 'DN', wb([['dragon', three]]), 1000)).err).toEqual([]);
    expect((await chk(page, 'DN', wb([['dragon', three], ['dragon', ['breath', 'fly', 'wyrm']]]), 1000)).err).toContain('A Dragon may take at most 2 options, now 3.');
    expect((await chk(page, 'DN', wb([['dragon', ['breath', 'fly', 'hide', 'wyrm']]]), 1000)).err).toContain('The Dragon that is your General may take at most 3 options, now 4.');
  });

  test('Supreme Jealousy: every Dragon a different combination of options', async ({ app }) => {
    const { page } = app;
    expect((await chk(page, 'DN', wb([['dragon', ['breath', 'fly']], ['dragon', ['fly', 'breath']]]), 1000)).err).toContain('Supreme Jealousy: each Dragon must have a different combination of options.');
    expect((await chk(page, 'DN', wb([['dragon', ['breath', 'fly']], ['dragon', ['breath', 'hide']], ['dragon', []], ['dragon', []]]), 2000)).err).toEqual([]);
  });

  test('Dragons of the North needs a Dragon', async ({ app }) => {
    expect((await chk(app.page, 'DN', wb([['cave_drake', []]]))).err).toContain('Dragons of the North must include a Dragon as its General.');
  });
});

test.describe('Dragon options and rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: DN }); });

  test('Tough Hide gives Defence 9 and 9 Wounds; Fly gives Move 12', async ({ app }) => {
    const r = await app.page.evaluate(() => { const G = ENGINE.G, d = G.models[5]; const f = ENGINE.unitWith('dragon', ['fly']); return { d: ENGINE.S(d).d, w: d.w, wMax: d.wMax, mv: ENGINE.S(d).mv, fly: f.stats[0], flyFlag: !!f.flags.fly, plainD: ENGINE.U(G.models[6]).stats[4] }; });
    expect(r).toEqual({ d: 9, w: 9, wMax: 9, mv: 6, fly: 12, flyFlag: true, plainD: 7 });
  });

  test('Breathe Fire: the model hit is slain by any Wound; everyone else within 2" is Set Ablaze', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, -6], [CAP, 0, 4], [MT, 1.9, 4], [MT2, 6, 4]]);
    await set(page, CAP, { F: 0, M: 0 });
    await dice(page, 5, 5);                                     // hits; S10 wounds the Captain (2 Wounds)
    await shoot(page, 5, CAP);
    expect(await diceLeft(page)).toBe(0);
    expect((await get(page, CAP)).alive).toBe(false);           // two Wounds, but slain outright
    expect((await get(page, MT)).ablaze).toBe(true);
    expect((await get(page, MT2)).ablaze).toBe(false);
  });

  test('Superior Intellect: a spent Might point comes back on a 4+', async ({ app }) => {
    const { page } = app;
    await dice(page, 4);
    await page.evaluate(() => ENGINE.spendMight(ENGINE.G.models[5], 1));
    expect((await get(page, 5)).M).toBe(3);
    await dice(page, 3);
    await page.evaluate(() => ENGINE.spendMight(ENGINE.G.models[5], 1));
    expect((await get(page, 5)).M).toBe(2);
  });

  test('Survival Instinct: each unprevented Wound means a Courage Test, failed it flees', async ({ app }) => {
    const { page } = app;
    await set(page, 5, { F: 0, M: 0, W: 0 });
    await place(page, [[5, 0, -6]]);
    await dice(page, 4, 4);                                     // Courage 6+: 8 passes
    await page.evaluate(async () => { await ENGINE.wound(ENGINE.G.models[5], 'rider', null, []); });
    expect(await get(page, 5)).toMatchObject({ alive: true, w: 8 });
    await dice(page, 2, 2);                                     // 4 fails: the Dragon flees
    const g = await page.evaluate(async () => { const g = []; await ENGINE.wound(ENGINE.G.models[5], 'rider', null, g); return JSON.stringify(g); });
    expect((await get(page, 5)).alive, g).toBe(false);
    expect(await logText(page)).toContain('Survival Instinct');
  });

  test('The Dragon’s Hoard: gold on a 6, Fearless at 4 gold, a Victory Point at 6', async ({ app }) => {
    const { page } = app;
    await dice(page, 5, 6);
    await page.evaluate(() => { const d = ENGINE.G.models[6]; ENGINE.hoardRoll(d, []); ENGINE.hoardRoll(d, []); });
    expect((await get(page, 6)).gold).toBe(1);
    const r = await page.evaluate(() => {
      const d = ENGINE.G.models[6]; d.gold = 4; const fearless = ENGINE.courageAuto(d, 'x');
      d.gold = 6; const vp = { good: 0, evil: 3 }, rows = { good: [], evil: [] }; ENGINE.goldVP(vp, rows); return { fearless, vp: vp.evil };
    });
    expect(r.fearless).toContain('Hoard');
    expect(r.vp).toBe(4);
  });
});

test.describe('Cave Drake', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: DN }); });

  test('Protect the Nest: a Nest is placed, and near it the Drake is Fearless', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(() => {
      const G = ENGINE.G, d = G.models[6], n = G.props.find(o => o.kind === 'nest' && o.owner === 'evil');
      if (!n) return null;
      d.x = n.x + d.r + n.r + 1; d.z = n.z; const near = ENGINE.courageAuto(d, 'x');
      d.x = n.x + d.r + n.r + 5; const far = ENGINE.courageAuto(d, 'x');
      return { near, far };
    });
    expect(r).toEqual({ near: 'Fearless near its Nest', far: '' });
  });

  test('Gaping Maw: a 2+ swallows a 25mm model whole and the Drake heals', async ({ app }) => {
    const { page } = app;
    await place(page, [[6, 0, 0], [MT, 0, 2.6]]);
    await set(page, 6, { w: 4 });
    await dice(page, 2, 1);                                     // 2+: a Wound; then the Warrior's (absent) Fate is not rolled
    await page.evaluate(async () => { await ENGINE.doMaw(ENGINE.G.models[6], ENGINE.G.models[3], [], []); });
    expect((await get(page, MT)).alive).toBe(false);
    expect((await get(page, 6)).w).toBe(5);
    await dice(page, 1);
    await place(page, [[MT2, 0, 2.6]]);
    await page.evaluate(async () => { await ENGINE.doMaw(ENGINE.G.models[6], ENGINE.G.models[4], [], []); });
    expect((await get(page, MT2)).alive).toBe(true);
  });

  test('Cornered Beast: a Trapped Drake that lost hits everyone within 1" with Strength 4', async ({ app }) => {
    const { page } = app;
    await place(page, [[6, 0, 0], [MT, 0, 2.55], [MT2, 2.8, 0], [BOW, 0, -10]]);
    await dice(page, 6, 6);
    await page.evaluate(async () => { const f = { good: [3, 4], evil: [6], sup: { good: [], evil: [] } }; await ENGINE.afterStrikes(f, 'good', new Set([6]), [], []); });
    expect((await get(page, MT)).alive).toBe(false);
    expect((await get(page, MT2)).alive).toBe(false);
    expect((await get(page, BOW)).alive).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });
});

test.describe('Smaug', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: DS }); });

  test('Breathe Fire: everyone within 2" of the model hit takes Strength 10; survivors burn', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, -8], [MT, 0, 6], [MT2, 1.6, 6], [CAP, -1.8, 6]]);
    await set(page, CAP, { F: 0, M: 0 });
    await set(page, 5, { M: 0 });
    await dice(page, 5, 4, 1, 4);                               // hit; MT wounded; then the Captain (before MT2 in the roster) not; MT2 wounded
    await shoot(page, 5, MT);
    expect(await diceLeft(page)).toBe(0);
    expect((await get(page, MT)).alive).toBe(false);
    expect((await get(page, MT2)).alive).toBe(false);
    expect(await get(page, CAP)).toMatchObject({ alive: true, ablaze: true });
  });

  test('Immovable Object: never knocked Prone, never Compelled', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, 0]]);
    const r = await page.evaluate(() => { const s = ENGINE.G.models[5]; ENGINE.knockDown(s); UNITS.cap_mt.powers = [['compel', 12, 3]]; return { prone: !!s.prone, compel: ENGINE.canTarget(ENGINE.G.models[0], 'compel', s) }; });
    expect(r.prone).toBe(false);
    expect(r.compel).toContain('Immovable');
  });

  test('Missing Scale: a natural 6 to hit that wounds deals Wounds equal to its Strength', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, -4], [BOW, 0, 8]]);
    const need = await page.evaluate(() => ENGINE.woundNeed(2, 9));
    await dice(page, 6, ...need.map(() => 6));
    await shoot(page, BOW, 5);
    expect((await get(page, 5)).w).toBe(18);                    // a bow is Strength 2
  });

  test('Colossal Frame: Good may shoot at Smaug in a fight', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, 0], [MT, 0, 3.75], [BOW, 0, 12]]);
    const err = await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; return ENGINE.shotInfo(G.models[1], G.models[5]).err; });
    expect(err).toBe('');
  });

  test('Unstoppable Momentum: a Strength 9 hit on every enemy in the fight', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, 0], [MT, 0, 3.75], [MT2, 3.75, 0]]);
    await dice(page, 6, 6);
    await page.evaluate(async () => { await ENGINE.doMomentum(ENGINE.G.models[5], [], []); });
    expect((await get(page, MT)).alive).toBe(false);
    expect((await get(page, MT2)).alive).toBe(false);
  });

  test('“I will not part with a single coin!”: three Gold Markers, Lust for Gold and the 2 Victory Points', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, -12, -10], [CAP, -18, 4], [MT, -12, 4], [MT2, -6, 4], [BOW, 10, 10]]);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G; G.ctrl.good = 'ai';
      await ENGINE.goldSetup(); G.ctrl.good = 'human';
      const carriers = G.props.filter(o => o.kind === 'gold').map(o => o.carrier);
      const lust = ENGINE.lustTargets(G.models[5]).map(m => m.id);
      const why = carriers.map(i => [ENGINE.canSee(G.models[5], G.models[i]), !!ENGINE.chargeSpot(G.models[5], G.models[i]), ENGINE.edge(G.models[5], G.models[i])]);
      return { carriers, lust, why };
    });
    expect(r.carriers.length).toBe(3);
    expect(new Set(r.carriers).size).toBe(3);
    expect(r.lust.length, JSON.stringify(r.why)).toBeGreaterThan(0);
    expect(r.lust.every(id => r.carriers.includes(id))).toBe(true);
    // a carrier slain by Smaug in Combat gives the gold back; slain otherwise it drops, and a friend picks it up
    const s = await page.evaluate(async ({ BOW }) => {
      const G = ENGINE.G, sm = G.models[5], gold = G.props.filter(o => o.kind === 'gold');
      const [a, b, c] = gold.map(o => G.models[o.carrier]);
      G.phase = 'fight'; a.x = sm.x; a.z = sm.z + sm.r + a.r; ENGINE.goldDeath(a, sm); ENGINE.kill(a);
      G.phase = 'move'; ENGINE.kill(b);
      const dropped = gold[1].carrier == null && !gold[1].gone;
      const bw = G.models.find(m => m.side === 'good' && m.alive && !gold.some(o => o.carrier === m.id)); bw.x = gold[1].x + 1.05; bw.z = gold[1].z; ENGINE.goldPickup(bw);
      const vp = { good: 0, evil: 0 }, rows = { good: [], evil: [] }; ENGINE.goldVP(vp, rows);
      return { back: G.sides.evil.goldBack, first: !!gold[0].reclaimed, dropped, picked: gold[1].carrier === bw.id, vp };
    }, { BOW });
    expect(s).toEqual({ back: 1, first: true, dropped: true, picked: true, vp: { good: 2, evil: 0 } });
    const all = await page.evaluate(() => { const G = ENGINE.G; for (const o of G.props.filter(o => o.kind === 'gold')) { o.gone = 1; o.reclaimed = 1; o.carrier = null; } const vp = { good: 0, evil: 0 }, rows = { good: [], evil: [] }; ENGINE.goldVP(vp, rows); return vp; });
    expect(all).toEqual({ good: 0, evil: 2 });
  });

  test('Sheer Dominance: near Smaug the enemy has no models at an objective', async ({ app }) => {
    const { page } = app;
    const n = await page.evaluate(() => {
      const G = ENGINE.G, o = { x: 0, z: 0, r: .5 }, s = G.models[5];
      for (const m of G.models.filter(m => m.side === 'good')) { m.x = 1.5; m.z = 0; }
      s.x = 0; s.z = -4.3;
      return { good: ENGINE.objCount(o, 'good', 3), evil: ENGINE.objCount(o, 'evil', 3) };
    });
    expect(n.good).toBe(0);
    expect(n.evil).toBe(20);
  });
});

test.describe('Moria', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MO }); });

  test('Durbûrz’s Will: once per game, +2 Move for every Moria Goblin', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, -10], [6, 2, -10]]);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G; G.active = 'evil'; G.priority = 'evil';
      const d = G.models[5], g = G.models[6], before = ENGINE.S(g).mv, can = ENGINE.canWill(d);
      await ENGINE.durburzWill(d);
      return { before, after: ENGINE.S(g).mv, can, again: ENGINE.canWill(d) };
    });
    expect(r).toMatchObject({ before: 5, after: 7, can: true, again: false });
  });

  test('Iron Fist and Master of the Dark Wild: Beasts use Drúzhag’s Courage', async ({ app }) => {
    const { page } = app;
    await place(page, [[9, 0, 0], [10, 0, 6]]);
    const r = await page.evaluate(() => { const G = ENGINE.G; const near = ENGINE.S(G.models[10]).c; G.models[10].z = 20; return { near, far: ENGINE.S(G.models[10]).c, druzhag: ENGINE.S(G.models[9]).c }; });
    expect(r.near).toBe(r.druzhag);
    expect(r.far).toBe(6);
  });

  test('Master of the Dark Wild: on a 2+ a Beast within 2" takes Drúzhag’s Wound', async ({ app }) => {
    const { page } = app;
    await place(page, [[9, 0, 0], [10, 0, 2.6]]);
    await set(page, 9, { F: 0, M: 0 });
    await set(page, 10, { F: 0, M: 0 });
    await dice(page, 4);
    await page.evaluate(async () => { const G = ENGINE.G; G.ctrl.evil = 'ai'; await ENGINE.wound(G.models[9], 'rider', null, []); G.ctrl.evil = 'human'; });
    expect((await get(page, 9)).w).toBe(2);
    expect((await get(page, 10)).w).toBe(5);
  });

  test('Mithril Crown: Moria Goblins within 3" of Gróblog are Dominant (2)', async ({ app }) => {
    const { page } = app;
    await place(page, [[11, 0, 0], [12, 1.5, 0], [6, 10, 0]]);
    const r = await page.evaluate(() => ({ near: ENGINE.dominance(ENGINE.G.models[12]), far: ENGINE.dominance(ENGINE.G.models[6]) }));
    expect(r).toEqual({ near: 2, far: 1 });
  });

  test('Callous Leadership: +1 To Wound now, and a 1 wounds a Goblin that lost', async ({ app }) => {
    const { page } = app;
    await place(page, [[5, 0, 0], [6, 2, 0], [MT, 2, 1.05]]);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G; G.phase = 'fight'; ENGINE.pairCombats(); G.ctrl.evil = 'ai'; window.AI.callous = () => true;
      await ENGINE.callousLeadership(); G.ctrl.evil = 'human';
      return { d: !!G.models[5].fx.callous, g: !!G.models[6].fx.callous, risk: !!G.models[6].fx.callousRisk, dRisk: !!G.models[5].fx.callousRisk, used: G.sides.evil.callous };
    });
    expect(r).toEqual({ d: true, g: true, risk: true, dRisk: false, used: 1 });
    await dice(page, 1);
    await page.evaluate(async () => { const f = { good: [3], evil: [6], sup: { good: [], evil: [] } }; await ENGINE.afterStrikes(f, 'good', new Set(), [], []); });
    expect((await get(page, 6)).alive).toBe(false);
  });

  test('“We cannot get out, they are coming.”: +1 Fight against an enemy that would be Trapped', async ({ app }) => {
    const { page } = app;
    await place(page, [[6, 0, 0], [MT, 0, 1.05]]);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, f = { good: [3], evil: [6], sup: { good: [], evil: [] } };
      const free = [...ENGINE.cannotGetOut(f)]; G.models[3].prone = 1; const prone = [...ENGINE.cannotGetOut(f)];
      return { free, prone };
    });
    expect(r).toEqual({ free: [], prone: [6] });
  });

  test('Murderous Power: the Dweller heals a Wound for each model it slays with Strikes', async ({ app }) => {
    const { page } = app;
    await set(page, 13, { w: 1 });
    await page.evaluate(async () => { const G = ENGINE.G; G.models[13].st.murder = 1; const f = { good: [3], evil: [13], sup: { good: [], evil: [] } }; await ENGINE.afterStrikes(f, 'evil', new Set(), [], []); });
    expect((await get(page, 13)).w).toBe(2);
  });
});

// 0 Captain, 1-2 bowmen, 3-4 Warriors | 5 Ashrak, 6-7 Goblins, 8 Warg Marauder
const MO2 = { good: MOTW, evil: { key: 'MO', gen: 'Ashrak', warbands: [{ hero: 'ashrak', opts: [], f: [{ uid: 'gob_w', n: 2, opt: 'sh' }, { uid: 'warg_marauder', n: 1 }] }] } };
const ASH = 5, MAR = 8;

test.describe('Ashrak and the Warg Marauder (Moria, Legacy)', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: MO2 }); });

  test('both are in the Moria list; the Marauder counts once for the Bow Limit', async ({ app }) => {
    const c = await app.page.evaluate(() => WTB.check('evil', { evil: [{ hero: 'ashrak', opts: [], f: [{ uid: 'gob_w', opt: 'sh', n: 2 }, { uid: 'warg_marauder', n: 1 }] }] }, { evil: 'MO' }, 500));
    expect(c.err).toEqual([]);
    expect(c.pts).toBe(60 + 10 + 35);
    expect(c.bows).toBe(1);
  });

  test('Warg Marauder: three Goblins, +1 Defence for the shield, Terror and extra Attacks (Lethal Union)', async ({ app }) => {
    const r = await app.page.evaluate(id => {
      const m = ENGINE.G.models[id], s = ENGINE.S(m);
      const before = { w: m.w, d: s.d, mountD: ENGINE.partD(m, 'mount'), a: s.a, terror: ENGINE.terrorOf(m, ENGINE.G.models[0]) };
      m.st.shot = 1; before.aShot = ENGINE.S(m).a;
      return before;
    }, MAR);
    expect(r).toEqual({ w: 3, d: 5, mountD: 5, a: 3, terror: true, aShot: 1 });
  });

  test('On the Hunt: one shot per bow Goblin, after a full move and even in a fight', async ({ app }) => {
    const { page } = app;
    await place(page, [[MAR, -12, 0], [MT, -12, 1.32]]);
    const r = await page.evaluate(id => {
      const G = ENGINE.G, m = G.models[id]; G.phase = 'shoot'; G.active = 'evil'; m.st.moved = 10;
      const eng = ENGINE.engaged(m), first = ENGINE.canShoot(m); m.st.shots = 1; const second = ENGINE.canShoot(m); m.st.shots = 2; const third = ENGINE.canShoot(m);
      return { eng, first, second, third };
    }, MAR);
    expect(r).toEqual({ eng: true, first: '', second: '', third: 'has already shot' });
  });

  test('a Wound kills one Goblin at a time; the NPC loses a bow Goblin first', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, m = G.models[id]; G.ctrl.evil = 'ai';
      await ENGINE.wound(m, 'rider', null, []); const one = { w: m.w, bows: m.gob.bows, sh: m.gob.sh, d: ENGINE.S(m).d };
      await ENGINE.wound(m, 'rider', null, []); await ENGINE.wound(m, 'rider', null, []);
      G.ctrl.evil = 'human'; return { one, alive: !!m.alive };
    }, MAR);
    expect(r).toEqual({ one: { w: 2, bows: 1, sh: 1, d: 5 }, alive: false });
  });

  test('the Warg slain: each Goblin left dismounts as a Goblin Warrior', async ({ app }) => {
    const { page } = app;
    await place(page, [[MAR, -12, 0]]);
    await dice(page, 6, 6, 6);
    const r = await page.evaluate(async id => {
      const G = ENGINE.G, n0 = G.models.length, start0 = G.sides.evil.start;
      await ENGINE.marauderThrown(G.models[id], []);
      const gobs = [id, ...G.models.slice(n0).map(m => m.id)].map(i => G.models[i]);
      return { n: gobs.length, uids: gobs.map(m => m.uid), cav: gobs.some(m => ENGINE.isCav(m)), shields: gobs.filter(m => m.gear.shield).length, bows: gobs.filter(m => m.gear.missile === 'orcbow').length, start: G.sides.evil.start - start0, apart: ENGINE.edge(gobs[0], gobs[1]) >= -1e-6 };
    }, MAR);
    expect(r).toEqual({ n: 3, uids: ['gob_w', 'gob_w', 'gob_w'], cav: false, shields: 1, bows: 2, start: 2, apart: true });
    expect(await diceLeft(page)).toBe(0);
  });

  test('Death-touch: a model Ashrak wounds in Combat is Paralysed on a 4+', async ({ app }) => {
    const { page } = app;
    await place(page, [[ASH, 0, 0], [CAP, 0, 1.05]]);
    await set(page, CAP, { F: 0, M: 0 });
    await set(page, ASH, { M: 0 });
    await dice(page, 6, 4);
    await page.evaluate(async ({ a, c }) => { const G = ENGINE.G; G.phase = 'fight'; await ENGINE.woundRoll({ src: G.models[a], str: 3, tgt: G.models[c], strike: 1, groups: [], label: 't' }); }, { a: ASH, c: CAP });
    expect(await diceLeft(page)).toBe(0);
    const r = await page.evaluate(c => { const m = ENGINE.G.models[c]; ENGINE.G.phase = 'move'; return { w: m.w, para: !!m.paralysed, prone: !!m.prone, act: ENGINE.canActivate(m, true) }; }, CAP);
    expect(r).toEqual({ w: 1, para: true, prone: true, act: 'is Paralysed' });
  });

  test('Death-touch: wounding Ashrak in Combat risks Paralysis too; a 3 is shrugged off', async ({ app }) => {
    const { page } = app;
    await place(page, [[ASH, 0, 0], [MT, 0, 1.05]]);
    await set(page, ASH, { F: 0, M: 0, W: 0 });
    await dice(page, 6, 3);
    await page.evaluate(async ({ a, c }) => { const G = ENGINE.G; G.phase = 'fight'; await ENGINE.woundRoll({ src: G.models[c], str: 3, tgt: G.models[a], strike: 1, groups: [], label: 't' }); }, { a: ASH, c: MT });
    expect(await diceLeft(page)).toBe(0);
    expect((await get(page, ASH)).w).toBe(1);
    expect(await page.evaluate(c => !!ENGINE.G.models[c].paralysed, MT)).toBe(false);
  });

  test('Paralysed: no Duel dice or Fight; recovers on a 6, also rolled by a friend in base contact', async ({ app }) => {
    const { page } = app;
    await place(page, [[MT, 0, 0], [MT2, 0, 1.05], [ASH, 2, 0]]);
    const f = await page.evaluate(id => {
      const G = ENGINE.G; ENGINE.paralyse(G.models[id]);
      return ENGINE.topF({ f: { good: [id], evil: [5], sup: { good: [], evil: [] } } }, 'good');
    }, MT);
    expect(f).toBe(0);
    await dice(page, 5, 5);
    await page.evaluate(() => ENGINE.paralyseRecover());
    expect(await page.evaluate(id => !!ENGINE.G.models[id].paralysed, MT)).toBe(true);
    await dice(page, 2, 6);
    await page.evaluate(() => ENGINE.paralyseRecover());
    expect(await page.evaluate(id => !!ENGINE.G.models[id].paralysed, MT)).toBe(false);
    expect(await diceLeft(page)).toBe(0);
  });

  test('Spider-kin: no Goblin benefits from Ashrak’s Heroic Actions, and without Spiders he causes no Terror', async ({ app }) => {
    const r = await app.page.evaluate(() => { const G = ENGINE.G; return { hero: ENGINE.heroicFor(G.models[5], G.models[6]), self: ENGINE.heroicFor(G.models[5], G.models[5]), terror: ENGINE.terrorOf(G.models[5], G.models[0]) }; });
    expect(r).toEqual({ hero: false, self: true, terror: false });
  });
});
