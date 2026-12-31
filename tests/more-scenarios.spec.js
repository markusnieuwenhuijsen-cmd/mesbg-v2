// Capture & Control, Lords of Battle, Command the Battlefield, Seize the Prizes and Storm the Camp (Matched Play Guide p.22, 25, 30, 32 and 34):
// deployment, special rules, Victory Points, the end of the battle, and what the computer opponent makes of them.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, startSmall, put, dice, seedOf, seedNpc } = require('./helpers');

const wb = (hero, uid, n) => ({ hero, opts: [], f: uid ? [{ uid, n }] : [] });
const TWO = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', 'w_mt', 5), wb('cap_mt', 'w_mt', 4)] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [wb('orc_cap', 'orc_w', 5), wb('orc_cap', 'orc_w', 4)] }
};
async function start(page, scenario, rolls, sides = TWO, ctrl = { good: 'human', evil: 'human' }) {
  await page.evaluate(({ sides, scenario, rolls, ctrl }) => {
    window.WT_TEST_DICE = rolls; window.startGame({ limit: 500, scenario, map: 'open', sides, ctrl }, { fast: true });
    document.querySelectorAll('.screen').forEach(s => { s.hidden = true; });
  }, { sides, scenario, rolls, ctrl });
}
const pick = async (page, v) => { await page.locator(`#box [data-v="${v}"]`).first().click(); };
const small = async (page, scenario) => { await startSmall(page, { scenario, map: 'open' }); await page.evaluate(() => { document.querySelectorAll('.screen').forEach(s => { s.hidden = true; }); ENGINE.G.models.forEach(m => { m.undeployed = 0; m.alive = 1; m.wait = 0; m.reserve = 0; }); }); };
const vp = (page, side) => page.evaluate(s => ENGINE.scoreVP().rows[s].map(r => r[1]), side);
const ends = (page, ...d) => page.evaluate(async d => { window.WT_TEST_DICE = d; return ENGINE.battleEnds(); }, d);
const kill = (page, side, n) => page.evaluate(([side, n]) => { ENGINE.G.models.filter(m => m.side === side && m.alive).slice(0, n).forEach(m => { m.alive = 0; }); }, [side, n]);

test('the scenarios of the Matched Play Guide that are ready can be chosen', async ({ app }) => {
  await app.page.click('#mNpc');
  const s = await app.page.evaluate(() => [...document.querySelectorAll('#scenario option')].filter(o => !o.disabled).map(o => o.textContent));
  for (const n of ['Capture & Control', 'Lords of Battle', 'Command the Battlefield', 'Seize the Prizes', 'Storm the Camp', 'Stake a Claim', 'Treasure Hoard', 'Clash by Moonlight']) expect(s).toContain(n);
  expect(s.length).toBe(14);
});

test.describe('Capture & Control', () => {
  test('a 1-3 puts the Warband within 12″ of the centre line, a 4-6 anywhere in its half, never within 1″ of the enemy', async ({ app }) => {
    const { page, errors } = app;
    await start(page, 'capture_control', [6, 1, 3, 4]);
    await pick(page, 'keep'); await pick(page, 0);
    await page.waitForFunction(() => ENGINE.G.dep.cur);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, ms = G.models.filter(m => m.side === 'good' && m.wb === 0), out = { lim: G.dep.lim.near, ok: ms.every(m => m.z - m.r >= -1e-6 && m.z + m.r <= 12 + 1e-6), obj: G.obj.map(o => [o.x, o.z]) }, m = ms[1];
      out.back = ENGINE.inZone('good', 0, 14, m.r); out.front = ENGINE.inZone('good', 0, 5, m.r); ENGINE.depDone('good'); return out;
    });
    expect(r).toEqual({ lim: true, ok: true, obj: [[0, 0], [0, -12], [12, 0], [0, 12], [-12, 0]], back: false, front: true });
    await pick(page, 0); await page.waitForFunction(() => ENGINE.G.dep.cur && ENGINE.G.dep.cur.side === 'evil');
    const e = await page.evaluate(() => {
      const G = ENGINE.G, ms = G.models.filter(m => m.side === 'evil' && m.wb === 0), g = G.models[0]; g.x = 0; g.z = .5;
      return { lim: G.dep.lim.near, back: ENGINE.inZone('evil', 0, -20, .5), close: ENGINE.inZone('evil', 0, -.9, .5), free: ENGINE.inZone('evil', 0, -1.6, .5), ok: ms.every(m => m.z + m.r <= 1e-6) };
    });
    expect(e).toEqual({ lim: false, back: true, close: false, free: true, ok: true });
    expect(errors).toEqual([]);
  });

  test('an objective belongs to the side that alone touches it in the End Phase, stays theirs, and is neutral when both touch it', async ({ app }) => {
    const { page, errors } = app; await small(page, 'capture_control');
    const a = await put(page, { side: 'good', uid: 'w_mt' }, .9, 0), b = await put(page, { side: 'evil', uid: 'orc_w' }, 13.5, 0);
    const own = () => page.evaluate(() => { ENGINE.takeObjectives(); return ENGINE.G.obj.map(o => o.own || null); });
    expect(await own()).toEqual(['good', null, null, null, null]);   // the Orc stands near the third, but does not touch it
    await put(page, { side: 'good', uid: 'w_mt' }, 5, 5); await put(page, { side: 'evil', uid: 'orc_w' }, 12.9, 0);
    expect(await own()).toEqual(['good', null, 'evil', null, null]);
    expect((await vp(page, 'good'))[0]).toBe(3);
    await page.evaluate(([a, b]) => { const M = ENGINE.G.models; M[a].x = .9; M[a].z = 0; M[b].x = -.9; M[b].z = 0; }, [a, b]);
    expect(await own()).toEqual([null, null, 'evil', null, null]);
    // Broken gives 2 here, not 3
    await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; }); expect(await vp(page, 'evil')).toEqual([3, 2]);
    expect(await ends(page, 3)).toBe(false); expect(await ends(page, 2)).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Lords of Battle', () => {
  test('Wounds, spent Fate and the unspent Fate of a slain Hero go on the Wound Tally', async ({ app }) => {
    const { page, errors } = app; await small(page, 'lords_of_battle');
    const r = await page.evaluate(async () => {
      const G = ENGINE.G, cap = G.models.find(m => m.uid === 'cap_mt'), men = G.models.filter(m => m.uid === 'w_mt'), out = [], t = () => out.push(ENGINE.tallyOf('evil'));
      cap.F = 2; cap.w = cap.wMax = 2;
      window.WT_TEST_DICE = [6]; await ENGINE.wound(cap, 'rider', null, []); t();        // Fate saves him: 1
      window.WT_TEST_DICE = [1]; await ENGINE.wound(cap, 'rider', null, []); t();        // the Fate point and a Wound: 3
      cap.F = 1; window.WT_TEST_FATE = null; const p = ENGINE.wound(cap, 'rider', null, []); await new Promise(r => setTimeout(r, 30)); const b = [...document.querySelectorAll('#box [data-v]')].find(b => /no|don|accept|take/i.test(b.textContent)); b.click(); await p; t();   // slain without spending it: 5
      await ENGINE.wound(men[0], 'rider', null, []); t();                                // a Warrior: 6
      ENGINE.kill(men[1], 'flees the battle'); t();                                      // one that flees: 7
      return { out, good: ENGINE.tallyOf('good') };
    });
    expect(r).toEqual({ out: [1, 3, 5, 6, 7], good: 0 });
    expect(errors).toEqual([]);
  });

  test('4, 8 and 12 points for a higher tally, twice and three times as high, and 1 for a slain Hero', async ({ app }) => {
    const { page } = app; await small(page, 'lords_of_battle');
    const r = await page.evaluate(() => [[0, 0], [5, 5], [5, 4], [8, 4], [12, 4], [1, 0]].map(([a, b]) => { const S = ENGINE.G.sides; S.evil.hurt = a; S.good.hurt = b; const q = ENGINE.scoreVP().rows.good.find(r => /Tally/.test(r[0])); return q ? q[1] : 0; }));
    expect(r).toEqual([0, 0, 4, 8, 12, 12]);
    await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'orc_cap').alive = 0; });
    expect(await vp(page, 'good')).toEqual([12, 1, 3]);   // the Hero is the General too
  });
});

test.describe('Command the Battlefield', () => {
  test('nobody starts on the table, and the quarters count without the worthless land', async ({ app }) => {
    const { page, errors } = app;
    await start(page, 'command_battlefield', [6, 1]);
    await page.waitForFunction(() => ENGINE.G.models.every(m => m.wait));
    const r = await page.evaluate(() => {
      const G = ENGINE.G, g = G.models.filter(m => m.uid === 'w_mt'), e = G.models.filter(m => m.uid === 'orc_w'), at = (m, x, z) => Object.assign(m, { alive: 1, wait: 0, reserve: 0, x, z });
      for (const m of G.models) m.wait = m.reserve = 0;
      const out = { q: [[5, 5], [.3, 20], [20, .3], [15, 15], [-15, 15], [15, -15], [-15, -15], [8, 8], [12, 1]].map(([x, z]) => ENGINE.quarterAt(x, z, .5)) };
      G.models.forEach(m => { m.alive = 0; }); at(g[0], 15, 15); at(g[1], 15, -15); at(g[2], 17, -15); at(e[0], 15, -18); at(g[3], -15, -15); at(g[4], -17, -15); at(g[5], -19, -15); at(e[1], -15, -18); at(e[2], -17, -18); at(e[3], 5, 5);
      for (const m of G.models) if (m.alive) m.uid = 'orc_w';
      out.vp = ENGINE.scoreVP().rows.good.filter(r => /quarter:/.test(r[0])).map(r => r[1]); return out;
    });
    expect(r.q).toEqual([-1, -1, -1, 3, 2, 1, 0, -1, 3]);
    expect(r.vp).toEqual([1, 2, 3]);   // 3 to 2, 2 to 1, alone; the Orc near the centre does not count
    expect(errors).toEqual([]);
  });
});

test.describe('Seize the Prizes', () => {
  const act = (page, id) => page.evaluate(id => { const G = ENGINE.G; ENGINE.clickAt(G.models[id]); return ENGINE.buried(G.models[id]).map(o => o.id); }, id);
  test('an Infantry model frees an Artefact with an Intelligence Test, one try for each side a turn', async ({ app }) => {
    const { page, errors } = app; await small(page, 'seize_prizes');
    const a = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, .8, 0), b = await put(page, { side: 'good', uid: 'w_mt', n: 1 }, -.8, 0), c = await put(page, { side: 'good', uid: 'w_mt', n: 2 }, 12.9, 0);
    expect(await act(page, a)).toEqual([0]);
    await dice(page, 1, 1); await page.click('#card [data-act="uncover:0"]'); await page.waitForFunction(() => ENGINE.G.models.some(m => m.st.act === 2));
    expect(await page.evaluate(b => [ENGINE.G.obj[0].found || 0, ENGINE.buried(ENGINE.G.models[b]).length], b)).toEqual([0, 0]);   // the second may not try again
    await act(page, c); await dice(page, 6, 6); await page.click('#card [data-act="uncover:2"]');
    await page.waitForFunction(c => ENGINE.G.obj[2].carrier === c, c);
    await expect(page.locator('#card')).toContainText('carries Artefact 3');
    expect(await vp(page, 'good')).toEqual([1, 2]);   // the others: more models near Artefact 1; ours is carried in our own half
    expect(errors).toEqual([]);
  });

  test('a carrier may pass it on once; when it has moved, whoever gets it stays where he is', async ({ app }) => {
    const { page, errors } = app; await small(page, 'seize_prizes');
    const a = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 6, 10), b = await put(page, { side: 'good', uid: 'w_mt', n: 1 }, 6, 6);
    const r = await page.evaluate(async ([a, b]) => {
      const G = ENGINE.G, A = G.models[a], B = G.models[b], o = G.obj[0]; Object.assign(o, { found: 1, carrier: a, x: A.x, z: A.z, x0: A.x, z0: A.z });
      await ENGINE.doMove(A, 6, B.z + A.r + B.r + .01, true); const mates = ENGINE.artMates(A).map(m => m.id);
      await ENGINE.passArt(A, b); return { mates, carrier: o.carrier, act: B.st.act, again: ENGINE.artMates(B).length };
    }, [a, b]);
    expect(r).toEqual({ mates: [b], carrier: b, act: 2, again: 0 });
    // not moved this turn: the new bearer may go on with it
    const s = await page.evaluate(async ([a, b]) => {
      const G = ENGINE.G, A = G.models[a], B = G.models[b], o = G.obj[0]; G.turn = 2; A.st = {}; B.st = {}; G.cur = null; ENGINE.artTurn();
      await ENGINE.passArt(B, a); return { carrier: o.carrier, may: ENGINE.canActivate(A, true) || 'yes' };
    }, [a, b]);
    expect(s).toEqual({ carrier: a, may: 'yes' });
    expect(errors).toEqual([]);
  });

  test('a loose Artefact is picked up on the way, not by Cavalry; a slain bearer loses it to his slayer or drops it', async ({ app }) => {
    const { page, errors } = app; await small(page, 'seize_prizes');
    const a = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 0, 3), e = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 20, -20);
    const r = await page.evaluate(async ([a, e]) => {
      const G = ENGINE.G, A = G.models[a], E = G.models[e], o = G.obj[0], out = {}; o.found = 1; await ENGINE.doMove(A, 0, -2, true); out.picked = o.carrier === a; out.moved = ENGINE.artMoved(o);
      A.w = 1; E.x = A.x; E.z = A.z - A.r - E.r - .01; G.phase = 'fight'; G.fights = [{ good: [a], evil: [e], sup: { good: [], evil: [] } }];
      await ENGINE.wound(A, 'rider', E, []); out.taken = o.carrier === e; out.stays = ENGINE.artsOf(E).some(ENGINE.artMoved);
      ENGINE.kill(E, 'flees the battle'); out.dropped = [o.carrier, +o.x.toFixed(2) === +E.x.toFixed(2)];
      return out;
    }, [a, e]);
    expect(r).toEqual({ picked: true, moved: true, taken: true, stays: true, dropped: [null, true] });
    expect(errors).toEqual([]);
  });

  test('2 points in the own half, 3 in the enemy half, 4 off the table by the enemy edge; the battle ends when all are gone or both armies are at 25%', async ({ app }) => {
    const { page, errors } = app; await small(page, 'seize_prizes');
    const a = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 6, 10);
    await page.evaluate(a => { const G = ENGINE.G; G.edge = { good: 1, evil: -1 }; Object.assign(G.obj[0], { found: 1, carrier: a, x0: 6, z0: -20 }); }, a);
    const art = () => page.evaluate(() => ENGINE.artPoints('good')[0][1]);
    expect(await art()).toBe(2);
    await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 6, -20); expect(await art()).toBe(3);
    await page.evaluate(a => ENGINE.clickAt(ENGINE.G.models[a]), a); await page.click('#card [data-act="exit"]');
    await page.waitForFunction(() => ENGINE.G.obj[0].gone); expect(await art()).toBe(4);
    expect(await page.evaluate(() => ENGINE.standing('good'))).toBe(5);   // he is no casualty
    await kill(page, 'evil', 4); expect(await ends(page)).toBe(false);     // only one army at 25%
    await page.evaluate(() => { ENGINE.G.obj.forEach(o => { o.gone = 1; }); }); expect(await ends(page)).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('Storm the Camp', () => {
  test('the winner picks a corner and sets up his whole army within 18″ of it, then the enemy opposite', async ({ app }) => {
    const { page, errors } = app;
    await start(page, 'storm_camp', [2, 5]);
    await pick(page, 1); await pick(page, 0); await page.waitForFunction(() => ENGINE.G.dep.cur);
    const seen = () => page.evaluate(() => { const G = ENGINE.G, c = G.dep.cur, [x, z] = G.camp[c.side]; return { cur: [c.side, c.wb], camp: [x, z], ok: G.models.filter(m => m.side === c.side && m.wb === c.wb).every(m => Math.hypot(m.x - x * 24, m.z - z * 24) + m.r <= 18.001 && objs[m.id].position.x === m.x && objs[m.id].position.z === m.z) }; });
    expect(await seen()).toEqual({ cur: ['evil', 0], camp: [1, -1], ok: true });
    // no need to stay near the Captain
    expect(await page.evaluate(() => { const m = ENGINE.G.models.find(m => m.side === 'evil' && m.uid === 'orc_w'); ENGINE.deployMove(m, 8, -22); return [m.x, m.z, ENGINE.deployProblems('evil', 0)]; })).toEqual([8, -22, '']);
    await page.evaluate(() => ENGINE.depDone('evil')); await page.waitForFunction(() => ENGINE.G.dep.cur && ENGINE.G.dep.cur.wb === 1);
    expect((await seen()).cur).toEqual(['evil', 1]);
    await page.evaluate(() => ENGINE.depDone('evil')); await pick(page, 0); await page.waitForFunction(() => ENGINE.G.dep.cur && ENGINE.G.dep.cur.side === 'good');
    expect(await seen()).toEqual({ cur: ['good', 0], camp: [-1, 1], ok: true });
    expect(errors).toEqual([]);
  });

  test('5 points for the camp, 7 with a Hero, 10 with a banner, and 1 for each model; the camp gives its own men courage', async ({ app }) => {
    const { page, errors } = app; await small(page, 'storm_camp');
    await page.evaluate(() => { const G = ENGINE.G; G.camp = { good: [1, 1], evil: [-1, -1] }; G.edge = { good: 1, evil: -1 }; });
    await put(page, { side: 'good', uid: 'w_mt', n: 0 }, -15, -15); await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, -18, -18);
    expect((await vp(page, 'good')).slice(0, 2)).toEqual([1]);
    await put(page, { side: 'good', uid: 'w_mt', n: 1 }, -13, -15); expect((await vp(page, 'good')).slice(0, 2)).toEqual([5, 2]);
    await put(page, { side: 'good', uid: 'cap_mt' }, -15, -13); expect((await vp(page, 'good')).slice(0, 2)).toEqual([7, 5]);   // a Captain counts as three
    await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'w_mt').gear.banner = 1; }); expect((await vp(page, 'good')).slice(0, 2)).toEqual([10, 5]);
    const c = await page.evaluate(() => { const G = ENGINE.G, o = G.models.filter(m => m.uid === 'orc_w'); o[1].x = 10; o[1].z = 10; ENGINE.guardCamps(); return [ENGINE.courageAuto(o[0], 'broken'), ENGINE.courageAuto(o[1], 'broken')]; });
    expect(c).toEqual(['Defends the camp', '']);
    expect(errors).toEqual([]);
  });

  test('whoever does not fit walks on at the corner at the end of the first Move Phase, and is no casualty', async ({ app }) => {
    const { page, errors } = app; await small(page, 'storm_camp');
    const r = await page.evaluate(() => {
      const G = ENGINE.G, m = G.models.find(m => m.uid === 'w_mt'); G.camp = { good: [1, 1], evil: [-1, -1] };
      ENGINE.campFull(m); const n = ENGINE.standing('good'); ENGINE.campLate('good'); return { n, alive: m.alive, act: m.st.act, d: Math.hypot(24 - m.x, 24 - m.z) < 2 };
    });
    expect(r).toEqual({ n: 5, alive: 1, act: 2, d: true });
    expect(errors).toEqual([]);
  });
});

test.describe('the computer opponent', () => {
  const level = page => page.evaluate(() => { AI.setLevel('morgoth'); });   // no noise, and none of its men dawdles
  test('Seize the Prizes: it sends Infantry to the Artefacts, and a bearer runs for the edge and charges nobody', async ({ app }) => {
    const { page, errors } = app; await small(page, 'seize_prizes'); await level(page);
    for (let i = 0; i < 4; i++) await put(page, { side: 'good', uid: 'w_mt', n: i }, -9 + 6 * i, 8); await put(page, { side: 'good', uid: 'cap_mt' }, 0, 12);
    await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 14, 6);
    const r = await page.evaluate(() => {
      const G = ENGINE.G, m = G.models.filter(m => m.uid === 'w_mt')[3]; G.edge = { good: 1, evil: -1 }; G.turn = 3; G.ver++; const t = Object.values(AI._dbg.plan('good')).map(t => t.o.id);
      Object.assign(G.obj[2], { found: 1, carrier: m.id, x0: m.x, z0: m.z }); G.turn = 4; G.ver++; const b = AI._dbg.bestMove(m, 'good');
      return { arts: t.slice().sort(), exit: !!AI._dbg.plan('good')[m.id].exit, charge: AI._dbg.bestCharge(m, 'good'), dz: b.z - m.z };
    });
    expect([...new Set(r.arts)]).toEqual([0, 1, 2]); expect(r.exit).toBe(true); expect(r.charge).toBeNull(); expect(r.dz).toBeLessThan(-3);
    expect(errors).toEqual([]);
  });

  test('Capture & Control, Command the Battlefield and Storm the Camp: some of the army gets a place to go to', async ({ app }) => {
    const { page, errors } = app;
    for (const sc of ['capture_control', 'command_battlefield', 'storm_camp']) {
      await small(page, sc); await level(page);
      for (let i = 0; i < 4; i++) { await put(page, { side: 'good', uid: 'w_mt', n: i }, 8 + 2 * i, 10); await put(page, { side: 'evil', uid: 'orc_w', n: i }, -8 - 2 * i, -10); }
      const n = await page.evaluate(() => { const G = ENGINE.G; if (G.camp) { G.camp = { good: [1, 1], evil: [-1, -1] }; G.edge = { good: 1, evil: -1 }; } G.turn = 3; G.ver++; return Object.keys(AI._dbg.plan('good')).length; });
      expect(n, sc).toBeGreaterThanOrEqual(2);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('after a refresh', () => {
  test.use({ http: true });
  test('the camps are kept', async ({ app }) => {
    const { page, errors } = app;
    await page.evaluate(() => sessionStorage.setItem('WT_KEEP', '1'));
    await start(page, 'storm_camp', [6, 1]); await pick(page, 1); await pick(page, 0); await page.waitForFunction(() => ENGINE.G.dep.cur);
    await page.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
    await page.reload(); await page.waitForFunction(() => window.ENGINE && window.startGame && window.WTNET);
    await page.evaluate(() => { window.WT_RENDERER.render = () => { }; });
    await page.locator('#mResume').click(); await page.waitForFunction(() => ENGINE.G && ENGINE.G.dep);
    expect(await page.evaluate(() => ENGINE.G.camp)).toEqual({ good: [-1, 1], evil: [1, -1] });
    expect(errors).toEqual([]);
  });
});

// NPC against NPC: every army sets up in a camp once, and plays one of the other four scenarios
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = [...new Set([...html.matchAll(/js\/(data[\w-]*\.js)/g)].map(m => m[1]))].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
const { ARMY, OPEN_LISTS } = vm.runInNewContext(src + '\n;({ ARMY, OPEN_LISTS })', {});
const open = Object.values(OPEN_LISTS), GOOD = open.filter(k => ARMY[k].side === 'good'), EVIL = open.filter(k => ARMY[k].side === 'evil');
const OTHER = ['capture_control', 'lords_of_battle', 'command_battlefield', 'seize_prizes'];
for (let n = 0; n < 2; n++) for (let i = 0; i < Math.max(GOOD.length, EVIL.length); i++) {
  const g = GOOD[i % GOOD.length], e = EVIL[(i + 3 + n * 4) % EVIL.length], scenario = n ? OTHER[(i + Math.floor(i / EVIL.length)) % 4] : 'storm_camp';
  test(`NPC game ${g} vs ${e}, ${scenario}, runs to the end without errors`, async ({ app }) => {
    test.setTimeout(300000);
    const { page, errors } = app;
    await seedNpc(page, seedOf(test.info().title));
    const over = await page.evaluate(({ g, e, scenario }) => new Promise((res, rej) => {
      const side = key => { const warbands = WTB.PRESETS[key] ? WTB.preset(key) : [{ hero: Object.keys(ARMY[key].heroes)[0], opts: [], f: [] }]; return { key, gen: UNITS[warbands[0].hero].name, warbands: warbands.slice(0, 3) }; };
      const t = setTimeout(() => rej(new Error(`game did not finish in time: ${ENGINE.G.phase}, turn ${ENGINE.G.turn}`)), 240000);
      window.startGame({ limit: 500, scenario, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 4 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res(Object.assign({ off: ENGINE.G.models.filter(m => m.alive && Math.max(Math.abs(m.x), Math.abs(m.z)) > 24.01).length }, o)); } });
    }), { g, e, scenario });
    expect(['good', 'evil', null]).toContain(over.win); expect(over.off).toBe(0);
    for (const s of ['good', 'evil']) { expect(over.vp[s]).toBeGreaterThanOrEqual(0); expect(over.vp[s]).toBeLessThanOrEqual(20); }
    expect(errors).toEqual([]);
  });
}
