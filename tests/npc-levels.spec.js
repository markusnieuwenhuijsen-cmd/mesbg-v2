// The four levels of the computer opponent, and what the two highest know: the plan for the objectives, Trapping, and when Might pays.
// A level changes only the choices: no dice, no rule, no profile and no points.
const { test, expect, startSmall, put } = require('./helpers');

const level = (page, l) => page.evaluate(l => { AI.setLevel(l); }, l);
const turn = (page, n, side = 'good') => page.evaluate(([n, side]) => { const G = ENGINE.G; G.turn = n; G.priority = side; G.active = side; G.phase = 'move'; G.ver++; }, [n, side]);

test.describe('the menu', () => {
  test('offers Orc, Nazgûl, Sauron and Morgoth, starts at Nazgûl and remembers the choice', async ({ app }) => {
    const { page } = app;
    expect(await page.locator('#npcLevel option').allTextContents()).toEqual(['Orc (easy)', 'Nazgûl (medium)', 'Sauron (hard)', 'Morgoth (nightmare)']);
    expect(await page.locator('#npcLevel').inputValue()).toBe('nazgul');
    const about = await page.locator('#npcAbout').textContent();
    await page.evaluate(() => { const s = document.getElementById('npcLevel'); s.value = 'morgoth'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(await page.evaluate(() => AI.brain.level)).toBe('morgoth');
    expect(await page.locator('#npcAbout').textContent()).not.toBe(about);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wartable-npc-v1')).level)).toBe('morgoth');
  });

  test('a level saved under one of the old names still means the same step', async ({ app }) => {
    const r = await app.page.evaluate(() => ['squire', 'veteran', 'warlord', 'nonsense'].map(l => { AI.setLevel(l); return AI.brain.level; }));
    expect(r).toEqual(['orc', 'nazgul', 'sauron', 'nazgul']);
  });

  test('the levels make different mistakes and nothing else: Morgoth makes none, the Orc most', async ({ app }) => {
    const n = await app.page.evaluate(() => ['orc', 'nazgul', 'sauron', 'morgoth'].map(l => AI.LEVELS[l].noise));
    expect(n[3]).toBe(0);
    expect(n[0]).toBeGreaterThan(n[1]);
  });

  test('some of the Orc army dawdles each turn, the same men all turn and others the next; under Morgoth nobody does', async ({ app }) => {
    const { page } = app; await startSmall(page, { map: 'open' });
    for (let i = 0; i < 4; i++) { await put(page, { side: 'good', uid: 'w_mt', n: i }, -3 + 2 * i, 0); await put(page, { side: 'evil', uid: 'orc_w', n: i }, -3 + 2 * i, 4); }
    const seen = () => page.evaluate(() => { const G = ENGINE.G, out = []; for (let t = 1; t <= 12; t++) { G.turn = t; G.ver++; const a = () => G.models.filter(m => m.uid === 'w_mt').map(m => AI._dbg.bestCharge(m, 'good') ? 1 : 0).join(''); out.push([a(), a()]); } return out; });
    await level(page, 'orc'); const orc = await seen();
    expect(orc.every(([a, b]) => a === b)).toBe(true);
    expect(orc.some(([a]) => a.includes('0'))).toBe(true); expect(new Set(orc.map(o => o[0])).size).toBeGreaterThan(1);
    await level(page, 'morgoth'); expect((await seen()).map(o => o[0])).toEqual(Array(12).fill('1111'));
  });
});

test.describe('the plan for the objectives', () => {
  test('Domination: Sauron sends men to the empty objectives, the Orc has no plan', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { scenario: 'domination' });
    await page.evaluate(() => { ENGINE.G.obj = [{ x: 0, z: 0, r: .5 }, { x: 14, z: 0, r: .5 }, { x: -14, z: 0, r: .5 }]; });
    for (let i = 0; i < 4; i++) { await put(page, { side: 'good', uid: 'w_mt', n: i }, -14 + 9 * i, 12); await put(page, { side: 'evil', uid: 'orc_w', n: i }, -2 + i * 1.5, -14); }
    await put(page, { side: 'good', uid: 'cap_mt' }, 0, 13); await put(page, { side: 'evil', uid: 'orc_cap' }, 0, -16);
    await turn(page, 3); await level(page, 'sauron');
    const p = await page.evaluate(() => { const t = AI._dbg.plan('good'), G = ENGINE.G; return Object.keys(t).map(i => ({ hero: !!ENGINE.isHero(G.models[i]), x: t[i].o.x })); });
    expect(p.length).toBeGreaterThanOrEqual(2);
    expect(p.every(q => !q.hero)).toBe(true);
    expect(new Set(p.map(q => q.x)).size).toBe(p.length);   // each his own objective
    await level(page, 'orc');
    expect(await page.evaluate(() => Object.keys(AI._dbg.plan('good')).length)).toBe(0);
  });

  test('Reconnoitre: a runner with a free lane goes for the edge and starts no fight', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { scenario: 'reconnoitre' });
    await page.evaluate(() => { for (const m of ENGINE.G.models) { m.wait = 0; m.reserve = 0; m.alive = 1; } });
    const run = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 15, -8);
    for (let i = 1; i < 4; i++) await put(page, { side: 'good', uid: 'w_mt', n: i }, -10 + i, 14);
    await put(page, { side: 'good', uid: 'cap_mt' }, -10, 15);
    await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 11, -8);
    for (let i = 1; i < 4; i++) await put(page, { side: 'evil', uid: 'orc_w', n: i }, -10 + i, 6);
    await put(page, { side: 'evil', uid: 'orc_cap' }, -10, 5);
    await turn(page, 4); await level(page, 'morgoth');
    const r = await page.evaluate(id => { const m = ENGINE.G.models[id], t = AI._dbg.plan('good')[id], b = AI._dbg.bestMove(m, 'good'); return { exit: !!(t && t.exit), charge: AI._dbg.bestCharge(m, 'good'), dz: b.z - m.z }; }, run);
    expect(r.exit).toBe(true);
    expect(r.charge).toBeNull();
    expect(r.dz).toBeLessThan(-3);   // Good leaves the table by the far edge
  });
});

test.describe('fighting', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page); });

  test('a third man takes the far side of the enemy, where it leaves him Trapped', async ({ app }) => {
    const { page } = app;
    await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 0, 0);
    await put(page, { side: 'good', uid: 'w_mt', n: 0 }, .87, .5);
    await put(page, { side: 'good', uid: 'w_mt', n: 1 }, -.87, .5);
    const m3 = await put(page, { side: 'good', uid: 'w_mt', n: 2 }, 2.6, 1.5);
    await turn(page, 3); await level(page, 'morgoth');
    const r = await page.evaluate(id => {
      const m = ENGINE.G.models[id], b = AI._dbg.bestCharge(m, 'good'); if (!b) return null;
      const s = ENGINE.chargeSpot(m, b.e, b.pref || undefined), near = ENGINE.chargeSpot(m, b.e), pals = ENGINE.G.models.filter(o => o.uid === 'w_mt' && o.id !== id && Math.abs(o.z) < 1);
      return { far: s.z < -.8, trapped: AI._dbg.trapsAt(m, s, b.e, [m, ...pals]), near: AI._dbg.trapsAt(m, near, b.e, [m, ...pals]) };
    }, m3);
    expect(r).toMatchObject({ far: true, trapped: true });
  });

  test('three men on one Orc is worth more to them than one man alone, and a Hero is worth more than a Warrior', async ({ app }) => {
    const { page } = app; await level(page, 'morgoth');
    const r = await page.evaluate(() => { const G = ENGINE.G, w = G.models.filter(m => m.uid === 'w_mt'), o = G.models.filter(m => m.uid === 'orc_w'), cap = G.models.find(m => m.uid === 'orc_cap');
      return { one: AI._dbg.combatWorth('good', [w[0]], [o[0]]).v, three: AI._dbg.combatWorth('good', w.slice(0, 3), [o[0]]).v, alone: AI._dbg.combatWorth('good', [w[0]], o.slice(0, 3)).v, orc: AI._dbg.value(o[0], 'good'), cap: AI._dbg.value(cap, 'good') }; });
    expect(r.three).toBeGreaterThan(r.one); expect(r.one).toBeGreaterThan(r.alone); expect(r.cap).toBeGreaterThan(r.orc);
  });

  test('Might in a Duel: spent to save a Hero on his last Wound, kept when nothing is at stake', async ({ app }) => {
    const { page } = app; await level(page, 'morgoth');
    const cap = await put(page, { side: 'good', uid: 'cap_mt' }, 0, 0);
    const orcs = []; for (let i = 0; i < 3; i++) orcs.push(await put(page, { side: 'evil', uid: 'orc_w', n: i }, -1 + i, -1));
    const ask = (w, shield) => page.evaluate(({ cap, orcs, w, shield }) => {
      const G = ENGINE.G, h = G.models[cap]; h.w = w; h.F = 0; h.M = 2; G.phase = 'fight';
      const f = { good: [cap], evil: orcs, sup: { good: [], evil: [] } };
      const D = { f, dice: { good: [{ mid: cap, v: 5 }], evil: orcs.map((id, i) => ({ mid: id, v: i ? 2 : 6 })) }, shielding: shield ? { good: true, evil: true } : {} };
      return { spent: AI.duelMight('good', D), left: h.M };
    }, { cap, orcs, w, shield });
    expect(await ask(1, false)).toEqual({ spent: true, left: 1 });
    expect(await ask(2, true)).toEqual({ spent: false, left: 2 });
  });
});
