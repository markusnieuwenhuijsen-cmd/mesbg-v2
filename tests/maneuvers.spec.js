// Throwing weapons in a charge (Rules Manual p.107), Dismounting (p.69), Large Target and a Monster's free Strikes (p.89).
const { test, expect, startSmall, dice, diceLeft, put } = require('./helpers');

const W = n => ({ side: 'good', uid: 'w_mt', n });
const ORC = n => ({ side: 'evil', uid: 'orc_w', n });
test.beforeEach(async ({ app }) => {
  await startSmall(app.page);
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'LEDGES', 'DOORS', 'TREES', 'ROCKS', 'AREAS', 'HILLS']) ENGINE[k].length = 0; });
});
const set = (page, id, fields) => page.evaluate(({ id, fields }) => { const m = ENGINE.G.models[id]; for (const k in fields) if (k === 'gear') Object.assign(m.gear, fields.gear); else m[k] = fields[k]; ENGINE.G.ver++; }, { id, fields });
const get = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: +m.x.toFixed(2), z: +m.z.toFixed(2), r: m.r, alive: !!m.alive, moved: +(m.st.moved || 0).toFixed(2), act: m.st.act || 0, charged: !!m.st.charged, cav: ENGINE.isCav(m), gear: Object.keys(m.gear).filter(k => m.gear[k]), left: +ENGINE.moveBudget(m).toFixed(2), engaged: ENGINE.engaged(m) }; }, id);
/* start a charge and answer the throwing prompt */
async function chargeThrow(page, a, o, v = 'y') {
  await page.evaluate(({ a, o }) => { window.__c = ENGINE.doCharge(ENGINE.G.models[a], ENGINE.G.models[o]); }, { a, o });
  await page.click(`#box button[data-v="${v}"]`);
  await page.evaluate(() => window.__c);
}

test.describe('throwing weapons in a charge', () => {
  test('he halts 1″ away, throws without the penalty for moving, and completes the charge', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 5), o = await put(page, ORC(0), 0, 0);
    await set(page, a, { gear: { missile: 'tweapon' } });
    const need = await page.evaluate(({ a, o }) => ENGINE.shootNeed(ENGINE.G.models[a], ENGINE.G.models[o]).need, { a, o });
    await dice(page, need, 1);                    // just hits, fails to wound
    await chargeThrow(page, a, o);
    expect(await diceLeft(page)).toBe(0);
    const s = await get(page, a);
    expect(s.engaged).toBe(true); expect(s.charged).toBe(true);
    expect(s.moved).toBeCloseTo(4, 0);
    expect(errors).toEqual([]);
  });
  test('the target falls: the rest of the Move may go into another charge, without a second throw', async ({ app }) => {
    const { page } = app;
    const a = await put(page, W(0), 0, 4), o = await put(page, ORC(0), 0, 0), p = await put(page, ORC(1), 2.6, 0);
    await set(page, a, { gear: { missile: 'tweapon' } });
    await dice(page, 6, 6, 6);
    await chargeThrow(page, a, o);
    let s = await get(page, a);
    expect((await get(page, o)).alive).toBe(false);
    expect(s.z).toBeGreaterThan(1.85); expect(s.z).toBeLessThan(2.05); expect(s.moved).toBe(0); expect(s.left).toBeCloseTo(s.z + 2, 1);
    await dice(page);
    expect(await page.evaluate(({ a, p }) => ENGINE.doCharge(ENGINE.G.models[a], ENGINE.G.models[p]), { a, p })).toBe(true);
    s = await get(page, a);
    expect(s.engaged).toBe(true); expect(s.moved).toBeLessThanOrEqual(6);
  });
  test('the NPC throws and goes on fighting without help', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 4), o = await put(page, ORC(0), 0, 0);
    await set(page, a, { gear: { missile: 'tweapon' } });
    await dice(page, 6, 6, 6);
    await page.evaluate(async ({ a, o }) => { ENGINE.G.ctrl.good = 'ai'; await ENGINE.doCharge(ENGINE.G.models[a], ENGINE.G.models[o], true); }, { a, o });
    expect((await get(page, o)).alive).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('dismounting', () => {
  const ride = async (page, id) => set(page, id, { mount: { key: 'horse', alive: 1, w: 1 }, r: .8, height: 2.35, gear: { lance: 1 } });
  test('a rider steps down where the player clicks, drops his lance and walks on with what is left', async ({ app }) => {
    const { page, errors } = app;
    const a = await put(page, W(0), 0, 10); await ride(page, a);
    expect(await page.evaluate(a => ENGINE.doMove(ENGINE.G.models[a], 0, 7), a)).toBe(true);
    await page.evaluate(a => WTGAME.testClick(a), a);
    await page.dispatchEvent('#card button[data-act="dismount"]', 'click');
    await page.evaluate(() => WTGAME.testClick(null, { x: 0, y: 0, z: 3 }));
    let s = await get(page, a);
    expect(s.cav).toBe(false); expect(s.r).toBe(.5); expect(s.gear).not.toContain('lance');
    expect(s.z).toBeCloseTo(5.69, 1); expect(s.left).toBeCloseTo(3, 1);
    expect(await page.evaluate(a => ENGINE.doMove(ENGINE.G.models[a], 0, 2), a)).not.toBe(true);
    expect(await page.evaluate(a => ENGINE.doMove(ENGINE.G.models[a], 0, 3), a)).toBe(true);
    s = await get(page, a); expect(s.moved).toBeCloseTo(5.7, 1); expect(s.act).toBe(2);
    expect(errors).toEqual([]);
  });
  test('he may not be placed against an enemy; after riding further than his own Move he is done', async ({ app }) => {
    const { page } = app;
    const a = await put(page, W(0), 0, 10); await ride(page, a);
    await put(page, ORC(0), 0, 0);
    await page.evaluate(a => ENGINE.doMove(ENGINE.G.models[a], 0, 2.4), a);
    await page.evaluate(a => ENGINE.doDismount(ENGINE.G.models[a], 0, 0), a);
    const s = await get(page, a);
    expect(s.cav).toBe(false); expect(s.engaged).toBe(false); expect(s.act).toBe(2);
  });
  test('a Warrior with shield and bow keeps one of them', async ({ app }) => {
    const { page } = app;
    const a = await put(page, W(0), 0, 10); await ride(page, a);
    await set(page, a, { gear: { shield: 1, missile: 'bow' } });
    await page.evaluate(a => { window.__d = ENGINE.doDismount(ENGINE.G.models[a], 0, 0); }, a);
    await page.click('#box button[data-v="bow"]');
    await page.evaluate(() => window.__d);
    const s = await get(page, a);
    expect(s.gear).toContain('missile'); expect(s.gear).not.toContain('shield');
  });
  test('no dismounting in a fight or once another model has moved', async ({ app }) => {
    const { page } = app;
    const a = await put(page, W(0), 0, 10), b = await put(page, W(1), 6, 10); await ride(page, a);
    await page.evaluate(a => ENGINE.doMove(ENGINE.G.models[a], 0, 7), a);
    expect(await page.evaluate(a => ENGINE.canDismount(ENGINE.G.models[a]), a)).toBe(true);
    await page.evaluate(b => ENGINE.doMove(ENGINE.G.models[b], 6, 7), b);
    expect(await page.evaluate(a => ENGINE.canDismount(ENGINE.G.models[a]), a)).toBe(false);
  });
});

test.describe('Monsters', () => {
  test('Large Target: Infantry is never In The Way, a Monster or a Siege Engine is', async ({ app }) => {
    const { page } = app;
    const a = await put(page, ORC(0), 0, 8), t = await put(page, W(0), 0, 0), b = await put(page, ORC(1), 0, 4);
    await set(page, a, { gear: { missile: 'bow' } });
    const run = (uid, target) => page.evaluate(({ a, t, b, uid, target }) => { const M = ENGINE.G.models; M[b].uid = uid; M[t].uid = target; ENGINE.G.ver++; return ENGINE.shotInfo(M[a], M[t]).inway.length; }, { a, t, b, uid, target });
    expect(await run('orc_w', 'w_mt')).toBe(1);
    expect(await run('orc_w', 'gwaihir')).toBe(0);
    expect(await run('cave_troll', 'gwaihir')).toBe(1);
  });
  test('a Strike that slays gives one free Strike on the model supporting the slain one', async ({ app }) => {
    const { page, errors } = app;
    const t = await put(page, ORC(0), 0, 0), a = await put(page, W(0), 0, 1.31), s = await put(page, W(1), 0, 2.32), far = await put(page, W(2), 1.4, 2.32);
    await set(page, t, { uid: 'cave_troll', r: .8, height: 2.2, w: 3, wMax: 3 }); await set(page, s, { gear: { spear: 1 } });
    await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.pairCombats(); });
    expect(await page.evaluate(() => ENGINE.G.fights[0].sup.good.length)).toBe(1);
    await page.evaluate(() => { window.AI.bpa = () => null; ENGINE.G.ctrl.evil = 'ai'; });
    await page.evaluate(() => { Math.random = () => .99; ENGINE.G.rng = null; });   // every roll a 6 (rolls after the queue use Math.random, not the saved seed): the higher Fight or the roll-off decides, Strikes slay
    await dice(page, 1, 1, 6, 6, 6);
    await page.evaluate(() => { window.__f = ENGINE.openCombat(ENGINE.G.fights[0]); });
    for (let i = 0; i < 10; i++) { await page.waitForTimeout(60); await page.evaluate(() => { const b = !document.getElementById('modal').hidden && (document.querySelector('#duelGo') || document.querySelector('#duelClose') || document.querySelector('#box .seal')); if (b) { b.disabled = false; b.click(); } }); }
    expect((await get(page, a)).alive).toBe(false);
    expect((await get(page, s)).alive).toBe(false);
    expect((await get(page, far)).alive).toBe(true);
    expect(await page.evaluate(() => ENGINE.G.log.some(l => (l.t || '').includes('who was supporting')))).toBe(true);
    expect(errors).toEqual([]);
  });
});
