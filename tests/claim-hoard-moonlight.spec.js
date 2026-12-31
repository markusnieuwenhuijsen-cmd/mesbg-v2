// Stake a Claim, Treasure Hoard and Clash by Moonlight (Matched Play Guide p.24, 33 and 37): deployment, special rules, Victory Points, and the computer opponent.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, startSmall, put, dice, seedOf, seedNpc } = require('./helpers');

const small = async (page, scenario) => { await startSmall(page, { scenario, map: 'open' }); await page.evaluate(() => { document.querySelectorAll('.screen').forEach(s => { s.hidden = true; }); ENGINE.G.models.forEach(m => { m.undeployed = 0; m.alive = 1; }); }); };
const rows = (page, side) => page.evaluate(s => ENGINE.scoreVP().rows[s].map(r => r[1]), side);
const level = page => page.evaluate(() => { AI.setLevel('morgoth'); });   // no noise, and none of its men dawdles
const man = (n, side = 'good') => ({ side, uid: side === 'good' ? 'w_mt' : 'orc_w', n });

test.describe('Stake a Claim', () => {
  test('each End Phase gives 1 Fortification Point for more models within 3″, 2 when the enemy has none there', async ({ app }) => {
    const { page, errors } = app; await small(page, 'stake_claim');
    expect(await page.evaluate(() => ENGINE.G.obj.map(o => [o.x, o.z]))).toEqual([[0, 0], [0, -12], [12, 0], [0, 12], [-12, 0]]);
    await put(page, man(0), 1, 0); await put(page, man(1), 2, 0); await put(page, man(0, 'evil'), -2, 0);   // 2 to 1
    await put(page, man(2), 12, 2);                                                                        // alone
    await put(page, man(1, 'evil'), -12, 1); await put(page, man(3), -12, -1);                               // even
    const fort = () => page.evaluate(() => { ENGINE.fortify(); return [ENGINE.fortOf('good'), ENGINE.fortOf('evil')]; });
    expect(await fort()).toEqual([3, 0]); expect(await fort()).toEqual([6, 0]);
    expect(await rows(page, 'good')).toEqual([12, 2]);   // three times as many, and the most objectives
    await expect(page.locator('#objBar')).toContainText('Fortification');
    expect(errors).toEqual([]);
  });

  test('4, 8 and 12 points; the points are counted in the End Phase of a real turn', async ({ app }) => {
    const { page, errors } = app; await small(page, 'stake_claim');
    const r = await page.evaluate(() => [[0, 0], [5, 5], [5, 4], [8, 4], [12, 4], [1, 0]].map(([a, b]) => { const S = ENGINE.G.sides; S.good.fort = a; S.evil.fort = b; const q = ENGINE.scoreVP().rows.good.find(r => /Fort/.test(r[0])); return q ? q[1] : 0; }));
    expect(r).toEqual([0, 0, 4, 8, 12, 12]);
    await page.evaluate(() => { const G = ENGINE.G; G.sides.good.fort = G.sides.evil.fort = 0; G.fights = []; });
    await put(page, man(0), 12, 2);
    await page.evaluate(() => { ENGINE.endPhase(); });   // the next turn then asks for the Priority roll
    await page.waitForFunction(() => ENGINE.fortOf('good') === 2);
    expect(errors).toEqual([]);
  });
});

test.describe('Treasure Hoard', () => {
  test('six Artefacts 18″ from the table edges, and a zone within 12″ of the middle of the own edge', async ({ app }) => {
    const { page, errors } = app; await small(page, 'treasure_hoard');
    const r = await page.evaluate(() => {
      const G = ENGINE.G, z = (s, x, z) => ENGINE.inZone(s, x, z, .5); G.phase = 'deploy';
      return { obj: G.obj.map(o => [o.x, o.z, o.art]), in: [z('good', 0, 13), z('good', 11, 23), z('evil', 8, -17)], out: [z('good', 0, 12), z('good', 11, 20), z('good', 20, 23), z('evil', 0, 20)], words: ENGINE.zoneWords() };
    });
    const at = [[-12, 6], [0, 6], [12, 6], [-12, -6], [0, -6], [12, -6]];   // a marker steps aside for a tree
    expect(r.obj.length).toBe(6); r.obj.forEach(([x, z, art], i) => { expect(art).toBe(1); expect(Math.hypot(x - at[i][0], z - at[i][1])).toBeLessThan(1.5); });
    expect(r.in).toEqual([true, true, true]); expect(r.out).toEqual([false, false, false, false]); expect(r.words).toContain('middle of your table edge');
    expect(errors).toEqual([]);
  });

  test('2 points for each Artefact that is held, in either half; 1 or 2 for models near the enemy edge; nobody carries one off', async ({ app }) => {
    const { page, errors } = app; await small(page, 'treasure_hoard');
    const a = await put(page, man(0), .8, 6);
    await page.evaluate(id => ENGINE.clickAt(ENGINE.G.models[id]), a); await dice(page, 6, 6); await page.click('#card [data-act="uncover:1"]');
    await page.waitForFunction(a => ENGINE.G.obj[1].carrier === a, a); expect(await rows(page, 'good')).toEqual([2]);
    await page.evaluate(a => { const o = ENGINE.G.obj[4]; o.found = 1; o.carrier = a; }, a); expect(await rows(page, 'good')).toEqual([4]);   // one model may hold more than one
    await put(page, man(1), 0, -12.6); expect(await rows(page, 'good')).toEqual([4, 1]);
    await put(page, man(1), 0, -12.2); expect(await rows(page, 'good')).toEqual([4]);   // not wholly within 12″
    for (let i = 1; i < 4; i++) await put(page, man(i), 2 * i, -20); expect(await rows(page, 'good')).toEqual([4, 2]);
    const off = await page.evaluate(a => { const G = ENGINE.G, m = G.models[a]; m.st = {}; G.cur = null; G.turn = 2; ENGINE.artTurn(); m.x = 15; m.z = -21; return ENGINE.exitSpot(m); }, a);
    expect(off).toBeNull();
    // the battle ends once one army is at 25%
    const end = n => page.evaluate(async n => { ENGINE.G.models.filter(m => m.side === 'evil' && m.alive).slice(0, n).forEach(m => { m.alive = 0; }); return ENGINE.battleEnds(); }, n);
    expect(await end(3)).toBe(false); expect(await end(1)).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Clash by Moonlight', () => {
  test('it is night for both sides, whatever the armies', async ({ app }) => {
    const { page, errors } = app; await small(page, 'clash_moonlight');
    const a = await put(page, man(0), 0, 10), e = await put(page, man(0, 'evil'), 0, -5);
    const dark = () => page.evaluate(([a, e]) => { const M = ENGINE.G.models; return [ENGINE.night(), ENGINE.tooDark(M[a], M[e]), ENGINE.tooDark(M[e], M[a]), ENGINE.nightMod(M[e])]; }, [a, e]);
    expect(await dark()).toEqual([true, true, true, 1]);
    await put(page, man(0, 'evil'), 0, -2); expect(await dark()).toEqual([true, false, false, 1]);
    await expect(page.locator('#turn')).toContainText('Night');
    await page.evaluate(() => { ENGINE.G.scen = 'to_the_death'; }); expect((await dark())[0]).toBe(false);
    expect(errors).toEqual([]);
  });

  test('1 or 4 points for the centre, 4 for the General and for a Broken army, 1 for a slain Hero, and the banners', async ({ app }) => {
    const { page, errors } = app; await small(page, 'clash_moonlight');
    await page.evaluate(() => { ENGINE.G.models.forEach(m => { m.gear.banner = 0; }); ENGINE.G.models.filter(m => m.uid === 'w_mt' || m.uid === 'orc_w').slice(0, 1).forEach(m => { m.gear.banner = 1; }); });
    expect(await rows(page, 'evil')).toEqual([]); expect(await rows(page, 'good')).toEqual([2, 2]);   // no enemy banner, more banners
    await put(page, man(1), 1, 0); expect(await rows(page, 'good')).toEqual([4, 2, 2]);
    await put(page, man(0, 'evil'), -1, 0); expect(await rows(page, 'good')).toEqual([2, 2]);
    await put(page, man(2), 2, 1); await put(page, man(3), 0, 2); expect(await rows(page, 'good')).toEqual([4, 2, 2]);   // 3 to 1
    await put(page, man(1, 'evil'), -1, 1.5); expect(await rows(page, 'good')).toEqual([1, 2, 2]);                        // 3 to 2
    await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'orc_cap').alive = 0; ENGINE.G.sides.evil.broken = 1; });
    expect(await rows(page, 'good')).toEqual([1, 1, 4, 4, 2, 2]);   // centre, Hero, General, Broken, banners
    await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; }); expect(await rows(page, 'good')).toEqual([1, 1, 4, 1, 2, 2]);
    expect(errors).toEqual([]);
  });
});

test('the computer opponent sends men to the objectives, and a bearer takes his Artefact home', async ({ app }) => {
  const { page, errors } = app;
  for (const [sc, least] of [['stake_claim', 2], ['treasure_hoard', 2], ['clash_moonlight', 2]]) {
    await small(page, sc); await level(page);
    for (let i = 0; i < 4; i++) { await put(page, man(i), 8 - 4 * i, 12); await put(page, man(i, 'evil'), -8 - 2 * i, -14); }
    await put(page, { side: 'good', uid: 'cap_mt' }, 0, 16);
    const n = await page.evaluate(() => { const G = ENGINE.G; G.turn = 3; G.ver++; return Object.keys(AI._dbg.plan('good')).length; });
    expect(n, sc).toBeGreaterThanOrEqual(least);
  }
  await small(page, 'treasure_hoard'); const a = await put(page, man(0), 0, -5); await put(page, man(0, 'evil'), 0, -12);
  const dz = await page.evaluate(a => { const G = ENGINE.G, m = G.models[a]; Object.assign(G.obj[4], { found: 1, carrier: a, x: m.x, z: m.z, x0: m.x, z0: m.z }); G.turn = 4; G.ver++; return AI._dbg.bestMove(m, 'good').z - m.z; }, a);
  expect(dz).toBeGreaterThan(3); expect(errors).toEqual([]);
});

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = [...new Set([...html.matchAll(/js\/(data[\w-]*\.js)/g)].map(m => m[1]))].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
const { ARMY, OPEN_LISTS } = vm.runInNewContext(src + '\n;({ ARMY, OPEN_LISTS })', {});
const open = Object.values(OPEN_LISTS), GOOD = open.filter(k => ARMY[k].side === 'good'), EVIL = open.filter(k => ARMY[k].side === 'evil');

test('Treasure Hoard: every sample army fits in its half circle', async ({ app }) => {
  test.setTimeout(300000);
  const { page, errors } = app;
  const bad = await page.evaluate(({ GOOD, EVIL }) => {
    const out = [], side = key => { const warbands = WTB.PRESETS[key] ? WTB.preset(key) : [{ hero: Object.keys(ARMY[key].heroes)[0], opts: [], f: [] }]; return { key, gen: UNITS[warbands[0].hero].name, warbands }; };
    const map = 'classic';
    for (let i = 0; i < Math.max(GOOD.length, EVIL.length); i++) {
      const g = GOOD[i % GOOD.length], e = EVIL[i % EVIL.length];
      window.startGame({ limit: 1000, scenario: 'treasure_hoard', map, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      for (const m of ENGINE.G.models) m.undeployed = 0;
      for (const [s, k] of [['good', g], ['evil', e]]) { const why = ENGINE.deployProblems(s); if (why) out.push(`${map} ${k}: ${why}`); }
    }
    return out;
  }, { GOOD, EVIL });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});

// NPC against NPC: each Evil army plays one of the three
const THREE = ['treasure_hoard', 'stake_claim', 'clash_moonlight'];
for (let i = 0; i < Math.max(GOOD.length, EVIL.length); i++) {
  const g = GOOD[(i + 5) % GOOD.length], e = EVIL[(i + 2) % EVIL.length], scenario = THREE[i % 3];
  test(`NPC game ${g} vs ${e}, ${scenario}, runs to the end without errors`, async ({ app }) => {
    test.setTimeout(300000);
    const { page, errors } = app;
    await seedNpc(page, seedOf(test.info().title));
    const over = await page.evaluate(({ g, e, scenario }) => new Promise((res, rej) => {
      const side = key => { const warbands = WTB.PRESETS[key] ? WTB.preset(key) : [{ hero: Object.keys(ARMY[key].heroes)[0], opts: [], f: [] }]; return { key, gen: UNITS[warbands[0].hero].name, warbands: warbands.slice(0, 3) }; };
      const t = setTimeout(() => rej(new Error(`game did not finish in time: ${ENGINE.G.phase}, turn ${ENGINE.G.turn}`)), 240000);
      window.startGame({ limit: 500, scenario, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res(Object.assign({ turn: ENGINE.G.turn, off: ENGINE.G.models.filter(m => m.alive && Math.max(Math.abs(m.x), Math.abs(m.z)) > 24.01).length }, o)); } });
    }), { g, e, scenario });
    if (process.env.SHOW) console.log(g, e, scenario, over.turn, JSON.stringify(over.rows));
    expect(['good', 'evil', null]).toContain(over.win); expect(over.off).toBe(0);
    for (const s of ['good', 'evil']) { expect(over.vp[s]).toBeGreaterThanOrEqual(0); expect(over.vp[s]).toBeLessThanOrEqual(20); }
    expect(errors).toEqual([]);
  });
}
