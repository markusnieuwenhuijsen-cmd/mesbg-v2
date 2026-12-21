// Fixes from the first play-test (Dec 2026): shooting into fights, the Balrog note on the end
// screen, Heroic Combat markers, colourless model parts, the phone camera and the data date.
const fs = require('fs');
const path = require('path');
const { test, expect, startSmall } = require('./helpers');

const MOTW_LEGOLAS = { key: 'MOTW', gen: 'Legolas Greenleaf', warbands: [{ hero: 'legolas', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 1 }] }] };
const WH = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 3 }] }] };
// roster order: 0 Legolas, 1-2 bowmen, 3 warrior | 4 orc captain, 5-7 orcs
const LEGOLAS = 0, BOW = 1, MT = 3, ORC = 5;

async function place(page, list) { await page.evaluate(list => { for (const [id, x, z] of list) { const m = ENGINE.G.models[id]; m.x = x; m.z = z; } ENGINE.G.ver++; }, list); }
const shotErr = (page, a, b) => page.evaluate(({ a, b }) => ENGINE.shotInfo(ENGINE.G.models[a], ENGINE.G.models[b]).err, { a, b });

test.describe('Good never shoots into a fight, except Legolas with Pinpoint Shot', () => {
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: { good: MOTW_LEGOLAS, evil: WH } });
    await app.page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; });
    await place(app.page, [[LEGOLAS, 14, 14], [BOW, 21, 14], [MT, 18, 2], [ORC, 18, 1]]);
  });
  test('a Good bowman may not shoot at an enemy in combat', async ({ app }) => {
    expect(await shotErr(app.page, BOW, ORC)).toBe('Good never shoots into a fight');
  });
  test('Legolas may, as long as it is his only shot this phase', async ({ app }) => {
    expect(await shotErr(app.page, LEGOLAS, ORC)).toBe('');
    await app.page.evaluate(id => { ENGINE.G.models[id].st.shots = 1; }, LEGOLAS);
    expect(await shotErr(app.page, LEGOLAS, ORC)).toBe('Pinpoint Shot must be his only shot this phase');
  });
});

test('the end screen says why Depths of Moria is not Broken while the Balrog has 6+ Wounds', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: {
    good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
    evil: { key: 'DM', gen: 'The Balrog', warbands: [{ hero: 'balrog', opts: [], f: [] }, { hero: 'gob_cap', opts: [], f: [{ uid: 'gob_w', n: 8 }] }] } } });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, gobs = G.models.filter(m => m.side === 'evil' && m.uid === 'gob_w');
    gobs.forEach(m => { m.alive = 0; });                       // 8 of 10 models lost
    const balrog = G.models.find(m => m.uid === 'balrog');
    const before = { broken: ENGINE.brokenNow('evil'), why: ENGINE.unbrokenWhy('evil'), w: balrog.w };
    G.onOver = () => { };                                       // no modal
    ENGINE.finishGame();
    const after = G.over.notes.slice();
    balrog.w = 5;                                               // at 5 Wounds the army Breaks as normal
    return { before, after, low: { broken: ENGINE.brokenNow('evil'), why: ENGINE.unbrokenWhy('evil') }, good: ENGINE.unbrokenWhy('good') };
  });
  expect(r.before.broken).toBe(false);
  expect(r.before.why).toContain('Dominion of the Balrog');
  expect(r.before.why).toContain(`${r.before.w} Wounds`);
  expect(r.after).toEqual([r.before.why]);
  expect(r.low).toEqual({ broken: true, why: '' });
  expect(r.good).toBe('');
});

test('fights with a Heroic Combat are marked, listed first, and the others wait', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, gd = G.models.filter(m => m.side === 'good'), ev = G.models.filter(m => m.side === 'evil');
    // two separate fights: captain v orc at the left, a warrior v orc at the right
    Object.assign(gd[0], { x: -10, z: 0 }); Object.assign(ev[1], { x: -10, z: -1 });
    Object.assign(gd[1], { x: 10, z: 0 }); Object.assign(ev[2], { x: 10, z: -1 });
    G.ver++; ENGINE.pairCombats();
    G.phase = 'fight'; G.priority = 'good'; G.active = 'good';
    const hcFight = G.fights.find(f => f.good.includes(gd[0].id));
    hcFight.hc = [gd[0].id];
    return { k: hcFight.k, n: G.fights.length };
  });
  expect(r.n).toBe(2);
  await page.evaluate(() => ENGINE.refresh());
  const marks = await page.$$eval('#markers .mk', bs => bs.map(b => ({ f: +b.dataset.f, cls: b.className, text: b.textContent })));
  expect(marks.length).toBe(2);
  expect(marks[0].f).toBe(r.k);
  expect(marks[0].cls).toContain('hc');
  expect(marks[0].text).toContain('Heroic Combat');
  expect(marks[1].cls).toContain('wait');
  expect(await page.textContent('#hint')).toContain('Heroic Combat');
});

test('every model is built without a part lacking its colour', async ({ app }) => {
  const bad = await app.page.evaluate(() => {
    const out = []; const w = console.warn; let cur = '';
    console.warn = (...a) => { const t = String(a[0]); if (/color|colour/i.test(t)) out.push(cur + ': ' + t); };
    try { for (const uid of Object.keys(UNITS)) { cur = uid; WT_PORTRAIT(UNITS[uid].side || 'good', uid, []); } } finally { console.warn = w; }
    return out;
  });
  expect(bad).toEqual([]);
});

for (const [w, h] of [[390, 844], [1280, 800]]) {
  test(`the starting view shows the whole width of the table at ${w}x${h}`, async ({ app }) => {
    const { page } = app;
    await page.setViewportSize({ width: w, height: h });
    await startSmall(page);
    const xs = await page.evaluate(() => {
      ENGINE.homeCam('good');
      const cam = ENGINE.camera, V = THREE.Vector3; cam.updateMatrixWorld();
      return [[-24, -24], [24, -24], [-24, 24], [24, 24]].map(([x, z]) => new V(x, 0, z).project(cam).x);
    });
    for (const x of xs) expect(Math.abs(x)).toBeLessThanOrEqual(1);
  });
}

test('the README and the Muster screen name the same Tabletop Admiral data date', async () => {
  const root = path.resolve(__dirname, '..');
  const dates = f => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/Tabletop Admiral \(game data (\d{4}\.\d\d\.\d\d)\)/g)].map(m => m[1]);
  const readme = dates('README.md'), screen = dates('js/builder.js');
  expect(readme.length).toBeGreaterThan(0);
  expect(screen.length).toBeGreaterThan(0);
  expect(new Set(readme.concat(screen)).size).toBe(1);
});
