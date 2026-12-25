// The Fellowship as Tabletop Admiral lists it: profiles, options, single Warband, wargear with rules of its own. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const hero = (h, ...opts) => ({ hero: h, opts, f: [] });
const sides = (heroes, n = 4) => ({
  good: { key: 'FP', gen: 'Aragorn (Strider)', warbands: heroes },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n }] }] }
});

test.describe('The Fellowship next to Tabletop Admiral', () => {
  test('profiles, points, Heroic Actions, options and powers', async ({ app }) => {
    const r = await app.page.evaluate(() => {
      const o = {};
      for (const k of Object.keys(ARMY.FP.heroes)) { const u = UNITS[k]; o[k] = { pts: u.pts, stats: u.stats.join(), mwf: u.mwf.join(), tier: ARMY.FP.heroes[k], heroics: (u.heroics || []).slice().sort().join(), opts: u.opts.filter(x => !x.onlyIn || x.onlyIn.includes('FP')).map(x => x.id + x.pts).sort().join(), powers: (u.powers || []).map(p => p.join(' ')).join() }; }
      return o;
    });
    const A = 'Heroic Accuracy', C = 'Heroic Challenge', D = 'Heroic Defence', M = 'Heroic March', R = 'Heroic Resolve', S = 'Heroic Strength', K = 'Heroic Strike';
    const u = (pts, stats, mwf, tier, heroics, opts = '', powers = '') => ({ pts, stats, mwf, tier, heroics: heroics.join(), opts, powers });
    expect(r).toEqual({
      aragorn_strider: u(160, '6,7,3,4,5,3,3,4,3', '3,3,3', 'valour', [A, C, D, M, R, S, K], 'bow5'),
      gimli: u(100, '5,6,4,4,8,2,2,4,6', '3,2,3', 'valour', [S, K]),
      legolas: u(100, '6,6,2,4,4,2,2,4,4', '3,2,3', 'valour', [A, K]),
      boromir: u(95, '6,7,4,4,5,3,3,4,5', '6,1,0', 'valour', [D, M, S, K], 'horse20,sh5'),
      frodo: u(55, '4,3,3,2,3,1,2,4,5', '2,3,3', 'fortitude', [D], 'mithril15,sting5'),
      sam: u(40, '4,3,3,2,3,2,2,4,5', '2,2,2', 'fortitude', [S, K]),
      merry_fp: u(10, '4,3,3,2,3,1,1,6,6', '0,0,2', 'independent', []),
      pippin_fp: u(10, '4,3,3,2,3,1,1,6,7', '0,0,2', 'independent', []),
      bill: u(25, '8,2,6,3,4,1,2,6,7', '0,1,2', 'independent', []),
      gandalf_grey: u(170, '6,5,4,4,5,2,3,3,3', '3,6,3', 'legend', ['Heroic Channelling', D, R, K], '',
        'protection 6 3,terrifying 0 3,blinding 0 4,strengthen 12 4,transfix 12 4,collapse 12 5,foil 12 5,blast 12 5')
    });
  });

  test('the wargear and special rules are on the models', async ({ app }) => {
    await startSmall(app.page, { sides: sides([hero('aragorn_strider', 'bow'), hero('gandalf_grey'), hero('frodo', 'mithril', 'sting'), hero('sam')]) });
    const r = await app.page.evaluate(() => {
      const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), fl = (u, ...f) => f.map(x => !!ENGINE.flag(g(u), x));
      return { bow: g('aragorn_strider').gear.missile, ar: fl('aragorn_strider', 'mightyHero', 'resistMagic', 'barahir', 'horseLord'),
        ga: fl('gandalf_grey', 'narya', 'staffOfPower'), staff: g('gandalf_grey').staff, type: ENGINE.mType(g('gandalf_grey')),
        frodoD: ENGINE.S(g('frodo')).d, resist: [...fl('frodo', 'resistMagic'), ...fl('sam', 'resistMagic')], ring: g('frodo').gear.ring };
    });
    expect(r).toEqual({ bow: 'bow', ar: [true, true, true, true], ga: [true, true], staff: 1, type: 'hah', frodoD: 6, resist: [true, true], ring: 1 });
  });

  test('the whole army is one Warband led by its General', async ({ app }) => {
    await startSmall(app.page, { sides: sides([hero('boromir'), hero('aragorn_strider'), hero('frodo'), hero('bill')]) });
    const r = await app.page.evaluate(() => {
      const ms = ENGINE.G.models.filter(m => m.side === 'good');
      return { wbs: new Set(ms.map(m => m.wb)).size, captains: ms.filter(m => m.captain).map(m => m.uid), general: ms.filter(m => m.general).map(m => m.uid) };
    });
    expect(r).toEqual({ wbs: 1, captains: ['aragorn_strider'], general: ['aragorn_strider'] });
  });
});

test.describe('The Fellowship: a saved army', () => {
  test.use({ http: true });   // from a file the browser may forget what it saved when the page refreshes
  test('a saved army with King Elessar in The Fellowship gets Aragorn (Strider)', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => { sessionStorage.setItem('WT_KEEP', '1'); const R = JSON.parse(localStorage.getItem('wartable-roster')) || {}; localStorage.setItem('wartable-roster', JSON.stringify(Object.assign(R, { legacy: true, limit: 500, scenario: 'to_the_death', mode: 'npc', you: 'good', lists: { good: 'FP', evil: 'WH' }, sides: { good: [{ hero: 'aragorn', opts: ['ahorse'], f: [] }], evil: [] } }))); });
    await page.reload();
    await page.evaluate(() => window.showScreen('scrBuild'));
    await expect(page.locator('#buildGood')).toContainText('Aragorn (Strider)');
  });
});

/* a fight on clear ground: Boromir or Sam (0, 15) with the orcs round him */
const fight = (page, uid, n) => page.evaluate(({ uid, n }) => {
  const G = ENGINE.G, me = G.models.find(m => m.uid === uid), orcs = G.models.filter(m => m.uid === 'orc_w');
  G.models.forEach((m, i) => { m.x = -20 + (i % 10) * 3; m.z = m.side === 'good' ? 44 : -44; });
  me.x = 0; me.z = 15;
  orcs.slice(0, n).forEach((o, k) => { const a = k * 2 * Math.PI / 3; o.x = Math.sin(a) * (me.r + o.r + .01); o.z = 15 + Math.cos(a) * (me.r + o.r + .01); });
  G.phase = 'fight'; G.priority = 'good'; G.ver++; ENGINE.pairCombats();
  return { me: me.id, orcs: orcs.map(o => o.id) };
}, { uid, n });
const run = (page, id) => page.evaluate(async id => { const G = ENGINE.G; G.ctrl.good = G.ctrl.evil = 'ai'; window.__duelDice = null; await ENGINE.openCombat(G.fights.find(f => f.good.includes(id))); G.ctrl.good = G.ctrl.evil = 'human'; return { lost: G.fights.length && (G.fights.find(f => f.good.includes(id)) || {}).lost, duel: window.__duelDice }; }, id);

test.describe('Horn of Gondor', () => {
  test('outnumbered, and the enemy fails its Courage Test: Boromir wins without a Duel Roll', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('boromir')]) });
    const ids = await fight(page, 'boromir', 2);
    await dice(page, 1, 1, ...Array(40).fill(1));   // the Courage Test: 2; then Strikes that do not wound
    const r = await run(page, ids.me);
    expect(r.duel).toEqual({ good: [], evil: [] });
    expect(r.lost).toBe('evil');
  });
  test('the enemy passes: the Duel is rolled as normal', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('boromir')]) });
    const ids = await fight(page, 'boromir', 2);
    await dice(page, 6, 6, ...Array(60).fill(3));
    const r = await run(page, ids.me);
    expect(r.duel.good.length).toBe(3);
    expect(r.duel.evil.length).toBeGreaterThan(0);
  });
  test('one against one he is not outnumbered: no Horn', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('boromir')]) });
    const ids = await fight(page, 'boromir', 1);
    await dice(page, ...Array(60).fill(1));
    const r = await run(page, ids.me);
    expect(r.duel.good.length).toBe(3);
  });
});

test.describe('Frying Pan', () => {
  const swing = async (page, roll) => {
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('sam')]) });
    const ids = await fight(page, 'sam', 1);
    await page.evaluate(() => { AI.fryingPan = (w, pool) => pool[0]; });   // the choice itself is not under test
    await dice(page, 6, 6, 1, roll, 6, 6, 6);   // Sam's two Duel dice, the orc's, then the pan
    await run(page, ids.me);
    return page.evaluate(id => { const o = ENGINE.G.models[id]; return { alive: o.alive, stun: o.stunT === ENGINE.G.turn + 1 }; }, ids.orcs[0]);
  };
  test('a 4+ stuns the enemy instead of Strikes', async ({ app }) => { expect(await swing(app.page, 4)).toEqual({ alive: 1, stun: true }); expect(await diceLeft(app.page)).toBe(3); });
  test('a 3 does nothing', async ({ app }) => { expect(await swing(app.page, 3)).toEqual({ alive: 1, stun: false }); });
  test('a stunned model cannot Move in the following turn', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('sam')]) });
    const r = await page.evaluate(() => { const o = ENGINE.G.models.find(m => m.uid === 'orc_w'), b = ENGINE.moveBudget(o); o.st.stunned = 1; return { before: b, after: ENGINE.moveBudget(o) }; });
    expect(r).toEqual({ before: 6, after: 0 });
  });
});

test.describe('Fearful (Bill) and Protection of the Valar', () => {
  test('without Frodo, Bill must pass a Courage Test to Charge', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([hero('aragorn_strider'), hero('bill')]) });
    await dice(page, 1, 1);
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, bi = G.models.find(m => m.uid === 'bill'), o = G.models.find(m => m.uid === 'orc_w');
      G.models.forEach((m, i) => { m.x = -20 + (i % 10) * 3; m.z = m.side === 'good' ? 44 : -44; });
      bi.x = 0; bi.z = 15; bi.W = 0; o.x = 0; o.z = 11; G.phase = 'move'; G.active = G.priority = 'good'; G.ver++;
      await ENGINE.doCharge(bi, o);
      return { z: bi.z, noMove: bi.st.noMove, act: bi.st.act };
    });
    expect(r).toEqual({ z: 15, noMove: 1, act: 2 });
    expect(await diceLeft(page)).toBe(0);
  });
  test('the protected model cannot be the target of enemy powers and is harder to hit', async ({ app }) => {
    const { page } = app;
    const s = sides([hero('aragorn_strider'), hero('gandalf_grey')]); s.evil.warbands.push({ hero: 'saruman', opts: [], f: [] });
    await startSmall(page, { sides: s });
    const r = await page.evaluate(() => {
      const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), sa = g('saruman'), ar = g('aragorn_strider'), ga = g('gandalf_grey'), o = g('orc_w');
      G.models.forEach((m, i) => { m.x = -20 + (i % 10) * 3; m.z = m.side === 'good' ? 44 : -44; });
      ar.x = 0; ar.z = 15; sa.x = 0; sa.z = 8; ga.x = 4; ga.z = 15; G.ver++;
      const look = () => ({ why: ENGINE.canTarget(sa, 'transfix', ar), need: ENGINE.shootNeed(o, ar).need, own: ENGINE.canTarget(ga, 'strengthen', ar) });
      const before = look(); G.powers.push({ caster: ga.id, key: 'protection', dur: 't', target: ar.id });
      return { before, after: look() };
    });
    expect(r.before.why).toBe(''); expect(r.after.why).toBe('protected by the Valar');
    expect(r.after.need).toBe(r.before.need + 1); expect(r.after.own).toBe('');
  });
});
