// The Goblin Mercenaries (Army of Gundabad) and Mercenary Ambush. Tabletop Admiral has two texts for that rule; the game follows the one with
// the Intelligence Test at the end of the Activation Phase, the terms of the Rules Manual 2024.
const { test, expect, startSmall, dice } = require('./helpers');

const SIDES = { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] }] },
  evil: { key: 'GUN', gen: 'Gundabad Orc Captain', warbands: [{ hero: 'gundabad_orc_captain', opts: [], f: [{ uid: 'gundabad_orc_warrior', n: 2, opt: 'sh' }] }, { hero: 'goblin_merc_captain', opts: [], f: [{ uid: 'goblin_merc', n: 12, opt: '' }] }] } };

/* the Goblins in reserve, turn 2, no terrain but what a test puts down */
const begin = async (page, map) => {
  await startSmall(page, { sides: SIDES, map });
  await page.evaluate(keep => {
    if (!keep) for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    const G = ENGINE.G; window.GOB = G.models.filter(m => m.uid.startsWith('goblin_merc')); window.CAPT = GOB.find(m => m.captain);
    for (const m of GOB) { m.alive = 0; m.reserve = 1; m.x = 1000 + m.id * 3; m.z = 1000; }
    G.turn = 2; G.active = G.priority = 'evil'; G.ver++;
    window.spots = () => GOB.map(m => [m.x, m.z]);
    window.apart = () => GOB.every((a, i) => GOB.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.z - b.z) >= a.r + b.r - .02));
    window.tap = v => new Promise(res => { const t = setInterval(() => { const b = document.querySelector(`#modal:not([hidden]) button[data-v="${v}"]`); if (b) { clearInterval(t); b.click(); res(); } }, 20); });
  }, !!map);
};

test('profiles and points are those of Tabletop Admiral, and the Warband is legal', async ({ app }) => {
  const r = await app.page.evaluate(sides => { const c = UNITS.goblin_merc_captain, g = UNITS.goblin_merc, k = WTB.check('evil', { evil: sides.evil.warbands }, { evil: 'GUN' }, 500);
    return { cap: [c.pts, c.stats, c.mwf, c.heroics, ARMY.GUN.heroes.goblin_merc_captain], gob: [g.pts, g.stats], pts: k.pts }; }, SIDES);
  expect(r).toEqual({ cap: [50, [5, 3, 5, 4, 5, 2, 2, 7, 6], [2, 1, 1], ['Heroic March'], 'fortitude'], gob: [6, [5, 2, 5, 3, 4, 1, 1, 8, 7]], pts: 60 + 20 + 50 + 72 });
});

test('who may ambush: only a Warband of Goblin Mercenaries alone, and never the whole army', async ({ app }) => {
  await startSmall(app.page, { sides: SIDES });
  expect(await app.page.evaluate(() => {
    const G = ENGINE.G, w = G.models.find(m => m.uid === 'goblin_merc_captain').wb, o = G.models.find(m => m.uid === 'gundabad_orc_captain').wb, out = [ENGINE.canAmbush('evil', w), ENGINE.canAmbush('evil', o)];
    const orc = G.models.find(m => m.uid === 'gundabad_orc_warrior'); orc.wb = w; out.push(ENGINE.canAmbush('evil', w)); orc.wb = o;
    for (const m of G.models) if (m.wb === o && m.side === 'evil') m.reserve = 1; out.push(ENGINE.canAmbush('evil', w)); return out;
  })).toEqual([true, false, false, false]);
});

test('test passed: the player lets them arrive by clicking a wood; all inside it, none may move this turn', async ({ app }) => {
  const { page, errors } = app; await begin(page);
  await page.evaluate(() => { ENGINE.AREAS.push({ kind: 'wood', x: 8, z: 0, r: 4 }); });
  await dice(page, 3, 3);
  const r = await page.evaluate(async () => {
    const p = ENGINE.mercenaryAmbush('evil'); await tap('y'); await new Promise(r => setTimeout(r, 100)); const waiting = !!ENGINE.G.placeW;
    await ENGINE.clickAt(null, { x: -15, y: 0, z: 0 }); const refused = !!ENGINE.G.placeW; await ENGINE.clickAt(null, { x: 8, y: 0, z: 1 }); await p;
    return { waiting, refused, here: GOB.every(m => m.alive && !m.reserve), wood: GOB.every(m => Math.hypot(m.x - 8, m.z) <= 4 + m.r + .05), apart: apart(), acted: GOB.every(m => m.st.act === 2), can: !!ENGINE.canActivate(GOB[1]) };
  });
  expect(r).toEqual({ waiting: true, refused: true, here: true, wood: true, apart: true, acted: true, can: true });
  expect(errors).toEqual([]);
});

test('test failed: the opponent decides, and an NPC opponent keeps them away', async ({ app }) => {
  const { page } = app; await begin(page); await page.evaluate(() => { ENGINE.AREAS.push({ kind: 'wood', x: 8, z: 0, r: 4 }); });
  await dice(page, 2, 3);
  expect(await page.evaluate(async () => { ENGINE.G.ctrl.good = 'ai'; await ENGINE.mercenaryAmbush('evil'); return GOB.some(m => m.alive); })).toBe(false);
  await dice(page, 2, 3);
  expect(await page.evaluate(async () => { ENGINE.G.ctrl = { good: 'human', evil: 'ai' }; const p = ENGINE.mercenaryAmbush('evil'); await tap('y'); await p; return GOB.every(m => m.alive); })).toBe(true);
});

test('not in turn 1; in reserve they are neither casualties nor a slain General', async ({ app }) => {
  const { page } = app; await begin(page);
  expect(await page.evaluate(async () => { const G = ENGINE.G; G.turn = 1; G.sides.evil.general = CAPT.id; await ENGINE.mercenaryAmbush('evil'); const v = ENGINE.scoreVP();
    return { off: GOB.every(m => m.reserve), lost: ENGINE.casualties('evil'), slain: JSON.stringify(v.rows).includes('General slain') }; })).toEqual({ off: true, lost: 0, slain: false });
});

test('against a ruin: in base contact with it and outside enemy Control Zones; a piece that is too small does not count', async ({ app }) => {
  const { page } = app; await begin(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, foe = G.models.find(m => m.uid === 'w_mt'), ms = ENGINE.ambushMen(CAPT);
    ENGINE.WALLS.push([-6, -.2, 6, .2, 2]); ENGINE.ROCKS.push([15, 15, .8]); foe.x = 0; foe.z = 1; G.ver++;
    const plans = ENGINE.ambushPlans(ms, foe), p = plans[0];
    return { plans: plans.length, n: p.length, touch: p.every(s => Math.hypot(Math.max(0, Math.abs(s.x) - 6), Math.max(0, Math.abs(s.z) - .2)) - .5 < .15), cz: p.every(s => Math.hypot(s.x - foe.x, s.z - foe.z) - foe.r - .5 >= 1) };
  });
  expect(r).toEqual({ plans: 1, n: 13, touch: true, cz: true });
});

test('no terrain that can hide them: they enter from a table edge, within their Move', async ({ app }) => {
  const { page } = app; await begin(page);
  const r = await page.evaluate(() => { const p = ENGINE.ambushPlans(ENGINE.ambushMen(CAPT), { x: 0, z: -23 }); const H = ENGINE.HALF; return { some: p.length > 0, near: p.every(q => q.length === 13 && q.every(s => Math.min(H - Math.abs(s.x), H - Math.abs(s.z)) <= 5.01)) }; });
  expect(r).toEqual({ some: true, near: true });
});

test('every battlefield has room for a full Warband, or lets it in from an edge', async ({ app }) => {
  const { page } = app; const out = {};
  for (const map of await page.evaluate(() => Object.keys(MAPS))) { await begin(page, map); out[map] = await page.evaluate(() => ENGINE.ambushPlans(ENGINE.ambushMen(CAPT), { x: 0, z: 0 }).length > 0); }
  expect(Object.values(out).every(Boolean)).toBe(true);
});

test('deployment: the player keeps the Warband in reserve and the battle goes on with the rest', async ({ app }) => {
  const { page, errors } = app;
  const r = await page.evaluate(async sides => {
    startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides, ctrl: { good: 'ai', evil: 'human' } });
    const t0 = Date.now(); while (Date.now() - t0 < 15000) {
      await new Promise(r => setTimeout(r, 40)); const G = ENGINE.G; if (G.turn === 1) break;
      const m = document.querySelector('#modal:not([hidden])'); if (!m) { if (G.dep && G.dep.cur && G.dep.cur.side === 'evil') ENGINE.depDone('evil'); continue; }
      const b = /Mercenary Ambush/.test(m.textContent) ? m.querySelector('[data-v="y"]') : m.querySelector('button.seal') || m.querySelector('button'); if (b) b.click();
    }
    const G = ENGINE.G; return { turn: G.turn, res: G.models.filter(m => m.reserve).length, shown: G.models.filter(m => m.uid === 'goblin_merc' && m.alive).length };
  }, SIDES);
  expect(r).toEqual({ turn: 1, res: 13, shown: 0 });
  expect(errors).toEqual([]);
});
