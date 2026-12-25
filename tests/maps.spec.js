// The battlefields of js/maps.js: choosing one, its terrain under the rules, fair set-up, and NPC games on each.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, startSmall, put } = require('./helpers');

function load() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'maps.js'), 'utf8'), ctx);
  const src = ['data.js', 'data-mordor.js', 'data-harad.js', 'data-harad-army.js', 'data-rohan.js', 'data-riders-of-eomer.js', 'data-fords-of-isen.js', 'data-fellowship.js', 'data-gundabad.js', 'data-riders-of-theoden.js', 'data-road-to-helms-deep.js', 'data-ride-out.js', 'data-eagles.js', 'data-breaking-of-the-fellowship.js', 'data-radagasts-alliance.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
  const data = vm.runInNewContext(src + '\n;({ ARMY, OPEN_LISTS })', {});
  return { MAPS: ctx.window.MAPS, ORDER: ctx.window.MAP_ORDER, ...data };
}
const { MAPS, ORDER, ARMY, OPEN_LISTS } = load();
const NEW = ORDER.filter(k => k !== 'classic');

const W = n => ({ side: 'good', uid: 'w_mt', n });   // Warrior of Minas Tirith: Move 6", 25mm base
const ORC = n => ({ side: 'evil', uid: 'orc_w', n });

async function move(page, id, x, z) {
  return page.evaluate(async ({ id, x, z }) => {
    const m = ENGINE.G.models[id], ok = await ENGINE.doMove(m, x, z);
    return { ok: ok === true, x: m.x, z: m.z, moved: m.st.moved };
  }, { id, x, z });
}

test('there are four new battlefields besides the original table, each with its own look', () => {
  expect(ORDER[0]).toBe('classic');
  expect(NEW.length).toBe(4);
  const names = new Set(ORDER.map(k => MAPS[k].name)), grounds = new Set(ORDER.map(k => MAPS[k].theme.ground));
  expect(names.size).toBe(5);
  expect(grounds.size).toBe(5);
  for (const k of ORDER) expect(MAPS[k].about.length, k).toBeGreaterThan(30);
});

for (const k of NEW) {
  test(`${k}: the same for both armies when turned half a circle, and open ground in the centre`, () => {
    const mp = MAPS[k], key = a => a.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v).join(',');
    const wall = w => key(w), wallT = ([x0, z0, x1, z1, ...r]) => key([-x1, -z1, -x0, -z0, ...r]);
    const pt = p => key(p), ptT = ([x, z, ...r]) => key([-x, -z, ...r]);
    const ob = o => key([o.x, o.z, o.r]) + o.kind, obT = o => key([-o.x, -o.z, o.r]) + o.kind;
    for (const [list, f, fT] of [[mp.walls, wall, wallT], [mp.lowWalls, wall, wallT], [mp.ledges || [], wall, wallT], [mp.doors || [], wall, wallT], [mp.trees, pt, ptT], [mp.rocks, pt, ptT], [mp.areas, ob, obT]]) {
      const all = new Set(list.map(f));
      for (const it of list) expect(all.has(fT(it)), `${k} ${f(it)}`).toBe(true);
    }
    // hills come in turned pairs too, or sit on the centre
    const hills = new Set(mp.hills.map(h => key([h.x, h.z, h.r, h.h])));
    for (const h of mp.hills) expect(hills.has(key([-h.x, -h.z, h.r, h.h])), `${k} hill`).toBe(true);
    // nothing impassable within 2" of the centre (Domination puts an objective there)
    const near = (x, z) => Math.hypot(x, z) < 2;
    expect([...mp.walls, ...(mp.ledges || [])].some(([x0, z0, x1, z1]) => x0 < 2 && x1 > -2 && z0 < 2 && z1 > -2)).toBe(false);
    expect(mp.trees.some(([x, z]) => near(x, z))).toBe(false);
    expect(mp.rocks.some(([x, z, r]) => Math.hypot(x, z) < r + 2)).toBe(false);
  });
}

test('choosing a battlefield builds it; the next game can go back to the original table', async ({ app }) => {
  const { page, errors } = app;
  const seen = [];
  for (const k of [...NEW, 'classic']) {
    await startSmall(page, { map: k });
    seen.push(await page.evaluate(() => ({ id: ENGINE.G.map, map: ENGINE.MAP.id, walls: ENGINE.WALLS.length, areas: ENGINE.AREAS.length, trees: ENGINE.TREES.length })));
  }
  expect(seen.map(s => s.id)).toEqual([...NEW, 'classic']);
  expect(seen.map(s => s.map)).toEqual([...NEW, 'classic']);
  for (const [i, k] of [...NEW, 'classic'].entries()) {
    expect(seen[i].walls, k).toBe(MAPS[k].walls.length);
    expect(seen[i].areas, k).toBe(MAPS[k].areas.length);
    expect(seen[i].trees, k).toBe(MAPS[k].trees.length);
  }
  expect(errors).toEqual([]);
});

test('a random battlefield is one of the maps, and an unknown one falls back to the original table', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { map: 'random' });
  expect(ORDER).toContain(await page.evaluate(() => ENGINE.G.map));
  await startSmall(page, { map: 'no-such-map' });
  expect(await page.evaluate(() => ENGINE.G.map)).toBe('classic');
});

test('the Battlefield menu lists every map, and the chosen one is the one played on', async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => window.showScreen('scrArmies'));
  const opts = await page.$$eval('#battlefield option', os => os.map(o => o.value));
  expect(opts).toEqual([...ORDER, 'random']);
  await page.selectOption('#battlefield', 'pass');
  await expect(page.locator('#mapAbout')).toContainText('crags');
  await page.evaluate(() => window.WT_RENDERER && (window.WT_RENDERER.render = () => { }));
  await page.click('#toBuild');
  await page.click('#toBattle');
  expect(await page.evaluate(() => ENGINE.G.map)).toBe('pass');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wartable-roster')).map)).toBe('pass');
});

test.describe('terrain under the rules', () => {
  test('marsh is Difficult Terrain: every inch costs two', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'marsh' });
    const a = await put(page, W(0), -14, -2.5), b = await put(page, W(1), -14, -1.5);
    expect(await page.evaluate(id => { const m = ENGINE.G.models[id]; return [ENGINE.areaAt(m.x, m.z).kind, ENGINE.costMul(m, m.x, m.z), ENGINE.inWood(m.x, m.z)]; }, a)).toEqual(['marsh', 2, false]);
    const r1 = await move(page, a, -11, -2.5);                // 3" through the pool = 6"
    expect(r1.ok).toBe(true);
    expect(r1.moved).toBeCloseTo(6, 0);
    const r2 = await move(page, b, -10.5, -1.5);              // 3.5" = 7": too far
    expect(r2.ok).toBe(false);
  });

  test('the brook and the rubble are Difficult Terrain too; open ground is not', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'forest' });
    const id = await put(page, W(0), 0, 10);
    const forest = await page.evaluate(id => { const m = ENGINE.G.models[id], w = ENGINE.AREAS.find(a => a.kind === 'water');
      return [ENGINE.areaAt(w.x, w.z).kind, ENGINE.costMul(m, w.x, w.z), ENGINE.costMul(m, 0, 0), ENGINE.costMul(m, 0, 10)]; }, id);
    expect(forest).toEqual(['water', 2, 1, 1]);   // the centre is a ford
    await startSmall(page, { map: 'ruins' });
    const id2 = await put(page, W(0), 0, 10);
    expect(await page.evaluate(id => { const m = ENGINE.G.models[id]; return [ENGINE.areaAt(-4.5, -6.2).kind, ENGINE.costMul(m, -4.5, -6.2), ENGINE.inDifficult(0, 0)]; }, id2)).toEqual(['rubble', 2, false]);
  });

  test('Woodland Creatures ignore woods but not marsh or water; cavalry pay four times', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'forest' });
    const id = await put(page, W(0), 0, 10);
    const r = await page.evaluate(id => {
      const m = ENGINE.G.models[id], wood = ENGINE.AREAS.find(a => a.kind === 'wood'), water = ENGINE.AREAS.find(a => a.kind === 'water');
      const out = {};
      m.mount = { key: 'galadhrimSteed', alive: 1 };   // a Woodland Creature's steed
      out.elfWood = ENGINE.costMul(m, wood.x, wood.z); out.elfWater = ENGINE.costMul(m, water.x, water.z);
      m.mount = { key: 'horse', alive: 1 };
      out.horseWood = ENGINE.costMul(m, wood.x, wood.z); out.horseWater = ENGINE.costMul(m, water.x, water.z);
      m.mount = null;
      return out;
    }, id);
    expect(r).toEqual({ elfWood: 1, elfWater: 4, horseWood: 4, horseWater: 4 });
  });

  test('a charge that ends in rubble or marsh counts as a charge in Difficult Terrain', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'marsh' });
    const o = await put(page, ORC(0), -12, -2.5), a = await put(page, W(0), -12, 1);
    const r = await page.evaluate(async ({ a, o }) => { const m = ENGINE.G.models[a], t = ENGINE.G.models[o]; await ENGINE.doCharge(m, t); return { engaged: ENGINE.touching(m, t), terrain: !!m.st.chargeTerrain }; }, { a, o });
    expect(r).toEqual({ engaged: true, terrain: true });
  });

  test('the walls of the Ruined City block movement and sight', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'ruins' });
    // behind the tall gable end a model is out of sight altogether
    const g = await put(page, W(2), 19.5, -4.25), go = await put(page, ORC(1), 15.5, -4.25);
    expect(await page.evaluate(({ a, o }) => ENGINE.canSee(ENGINE.G.models[a], ENGINE.G.models[o]), { a: g, o: go })).toBe(false);
    // the hall's broken west wall hides part of the model inside
    const a = await put(page, W(0), -15, -5), o = await put(page, ORC(0), -11, -5);
    const r = await page.evaluate(({ a, o }) => { const m = ENGINE.G.models[a], t = ENGINE.G.models[o]; const l = ENGINE.los(m, t);
      return { partly: l.vis < l.total, wall: l.pieces.some(p => p.label === 'ruin'), block: ENGINE.blockedAt(-13, -5, m) }; }, { a, o });
    expect(r).toEqual({ partly: true, wall: true, block: 'wall' });
    // straight through the west wall of the hall is no way in: the route round to a doorway is too long
    const b = await put(page, W(1), -15, -4);
    const mv = await move(page, b, -11.5, -4);
    expect(mv.ok).toBe(false);
    // the same two models on the original table see each other
    await startSmall(page, { map: 'classic' });
    const a2 = await put(page, W(0), -15, -5), o2 = await put(page, ORC(0), -11, -5);
    expect(await page.evaluate(({ a, o }) => ENGINE.canSee(ENGINE.G.models[a], ENGINE.G.models[o]), { a: a2, o: o2 })).toBe(true);
  });

  test('the crags of the High Pass are impassable and hide what stands behind them', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'pass' });
    const a = await put(page, W(0), -21, 6.6), o = await put(page, ORC(0), -21, -2.6);
    const r = await page.evaluate(({ a, o }) => { const m = ENGINE.G.models[a], t = ENGINE.G.models[o];
      return { see: ENGINE.canSee(m, t), rock: ENGINE.los(m, t).pieces.some(p => p.label === 'rock'), block: ENGINE.blockedAt(-21, 2, m) }; }, { a, o });
    expect(r).toEqual({ see: false, rock: true, block: 'rock' });
  });

  test('marsh pools and the brook do not block sight', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { map: 'marsh' });
    const a = await put(page, W(0), -12, 2), o = await put(page, ORC(0), -12, -7);   // across the big pool
    expect(await page.evaluate(({ a, o }) => ENGINE.canSee(ENGINE.G.models[a], ENGINE.G.models[o]), { a, o })).toBe(true);
  });
});

// The armies of every list, at full strength, must fit their deployment zones, and every objective and
// Supply Marker must stand clear of walls, trees and rocks, on every map.
for (const k of NEW) for (const scenario of ['to_the_death', 'domination', 'destroy_supplies']) {
  test(`${k}, ${scenario}: both armies deploy clear of terrain and the markers are reachable`, async ({ app }) => {
    const { page, errors } = app;
    const bad = await page.evaluate(({ k, scenario }) => {
      const W = window.WTB, out = [];
      const goods = Object.values(OPEN_LISTS).filter(l => ARMY[l].side === 'good'), evils = Object.values(OPEN_LISTS).filter(l => ARMY[l].side === 'evil');
      for (let i = 0; i < Math.max(goods.length, evils.length); i++) {
        const lists = { good: goods[i % goods.length], evil: evils[i % evils.length] }, sides = {};
        for (const s of ['good', 'evil']) { const wb = W.preset(lists[s]); sides[s] = { key: lists[s], warbands: wb, gen: UNITS[wb[0].hero].name }; }
        window.startGame({ limit: 800, scenario, map: k, ctrl: { good: 'human', evil: 'human' }, sides }, { fast: true });
        const G = ENGINE.G;
        for (const m of G.models) if (m.alive && !m.reserve && (!ENGINE.inZone(m.side, m.x, m.z, m.r) || ENGINE.blockedAt(m.x, m.z, m, 1)))
          out.push(`${lists[m.side]} ${m.uid} at ${m.x.toFixed(1)},${m.z.toFixed(1)}: ${ENGINE.blockedAt(m.x, m.z, m, 1) || 'outside its zone'}`);
        for (const o of G.obj || []) { const t = ENGINE.blockedAt(o.x, o.z, { r: o.r + .2 }, 1); if (t && t !== 'another model' && t !== 'supplies') out.push(`${o.kind} ${o.id} on ${t}`); }
      }
      return out;
    }, { k, scenario });
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// NPC against NPC on every new map and every scenario. The armies differ per map so that, together with the
// smoke tests on the original table, each army fights on more than one kind of ground.
const GOOD = Object.values(OPEN_LISTS).filter(k => ARMY[k].side === 'good'), EVIL = Object.values(OPEN_LISTS).filter(k => ARMY[k].side === 'evil');
NEW.forEach((k, i) => {
  for (const [j, scenario] of ['to_the_death', 'domination', 'destroy_supplies'].entries()) {
    const g = GOOD[(i + j) % GOOD.length], e = EVIL[(i * 2 + j) % EVIL.length];
    test(`NPC game on ${k}, ${g} vs ${e}, ${scenario}: the armies close in and fight to the end`, async ({ app }) => {
      test.setTimeout(300000);
      const { page, errors } = app;
      // The NPC's random choices come from Math.random, so the game is seeded from the test name: a failing game can be replayed exactly with the same seed.
      const seed = [...test.info().title].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
      const r = await page.evaluate(({ g, e, scenario, k, seed }) => new Promise((res, rej) => {
        let s = seed; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
        const side = key => {
          const A = ARMY[key], hero = Object.keys(A.heroes).find(h => UNITS[h] && !UNITS[h].unique && UNITS[h].hero) || Object.keys(A.heroes)[0];
          const w = A.warriors.find(u => UNITS[u] && !UNITS[u].hero && !UNITS[u].crew);
          return { key, gen: UNITS[hero].name, warbands: [{ hero, opts: [], f: w ? [{ uid: w, n: 8 }] : [] }] }; // Dragons of the North and Desolator of the North have no warriors
        };
        let start = null, fights = 0;
        const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase) + ', turn ' + (ENGINE.G && ENGINE.G.turn) + ', prompt ' + (document.getElementById('modal').hidden ? 'none' : 'open'))), 240000);
        window.startGame({ limit: 500, scenario, map: k, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 5 },
          { fast: true, training: true, onOver: o => { clearTimeout(t); const G = ENGINE.G;
            const moved = G.models.filter(m => start[m.id] && (!m.alive || Math.hypot(m.x - start[m.id][0], m.z - start[m.id][1]) > 3)).length; // a model slain in the fight took part, it counts as moved
            const still = G.models.filter(m => m.alive && start[m.id] && Math.hypot(m.x - start[m.id][0], m.z - start[m.id][1]) <= 3).map(m => `${m.side} ${m.uid} at ${m.x.toFixed(1)},${m.z.toFixed(1)}${m.st && m.st.noMove ? ' (no move)' : ''}`);
            res({ o, moved, n: G.models.length, dead: G.models.filter(m => !m.alive).length, map: G.map, turn: G.turn, still }); } });
        start = ENGINE.G.models.map(m => [m.x, m.z]);
      }), { g, e, scenario, k, seed });
      expect(r.map).toBe(k);
      expect(['good', 'evil', null]).toContain(r.o.win);
      // most of the models leave their deployment spot or take part in the fight: nobody is stuck behind the scenery
      expect(r.moved, `seed ${seed}, turn ${r.turn}, still in place: ${r.still.join('; ')}`).toBeGreaterThan(r.n / 2);
      // the armies engaged: somebody was slain, or every model moved (a domination game can be won with no casualties)
      expect(r.dead > 0 || r.moved === r.n, `seed ${seed}, turn ${r.turn}, no casualties and not every model moved`).toBe(true);
      expect(errors).toEqual([]);
    });
  }
});
