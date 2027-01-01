// The war drum (Tabletop Admiral): in the Declare Heroic Actions step its bearer, Hero or not, may declare a Heroic March for free.
// It always calls At the Double!, 12" far, only for friends with the keyword of the drum, and nobody who marches may charge.
const { test, expect, startSmall } = require('./helpers');

const MOTW = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] };
const MM = { good: MOTW, evil: { key: 'MM', gen: 'Mordor Orc Captain', warbands: [
  { hero: 'mordor_cap', opts: [], f: [{ uid: 'mordor_orc', n: 2, opt: 'sh' }, { uid: 'mordor_troll', n: 1, opt: 'drum' }, { uid: 'spectre', n: 1 }] },
  { hero: 'mordor_drummer', opts: [], f: [] }] } };
// the drummer, one Orc near him, one Orc too far away, a Spectre (no Mordor Orc), the Troll with its own drum out of everybody's way
const setUp = page => page.evaluate(() => {
  const G = ENGINE.G, all = u => G.models.filter(m => m.uid === u), put = (m, x, z) => { m.x = x; m.z = z; }, o = all('mordor_orc');
  window.D = all('mordor_drummer')[0]; window.T = all('mordor_troll')[0]; window.O = o[0]; window.FAR = o[1]; window.SP = all('spectre')[0];
  put(D, 0, -10); put(O, 8, -10); put(FAR, 20, -10); put(SP, -6, -10); put(T, -20, -20);
  G.priority = G.active = 'evil'; G.ver++; ENGINE.refresh();
});
const pill = (page, v) => page.evaluate(v => `#box label:has(input[name="h${window[v].id}"][value="War Drum"])`, v);

for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 800 }]]) test.describe(name, () => {
  test.use({ viewport });
  test('a player declares the War Drum of Minas Morgul: free, 12", Mordor Orcs only, no charge', async ({ app }) => {
    const { page } = app; await startSmall(page, { sides: MM }); await setUp(page);
    await page.evaluate(() => { window.done = ENGINE.startMovePhase(); });
    await page.locator(await pill(page, 'D')).click();
    await page.locator('#box [data-v="ok"]').click();
    const r = await page.evaluate(async () => {
      await done; const before = [D, O].map(ENGINE.moveBudget); await ENGINE.beginActivation(D);
      return { before, after: [D, O, FAR, SP].map(ENGINE.moveBudget), double: [O, FAR, SP].map(m => m.st.atDouble === D.id), charge: [D, O, FAR].map(m => ENGINE.noMarchCharge(m)), tether: [ENGINE.endTether(O, 11, -10), !!ENGINE.endTether(O, 16, -10)] };
    });
    expect(r).toEqual({ before: [9, 6], after: [9, 9, 6, 6], double: [true, false, false], charge: [true, true, false], tether: ['', true] });
    expect(app.errors).toEqual([]);
  });
});

test('without the War Drum nobody marches, and the drummer may charge', async ({ app }) => {
  const { page } = app; await startSmall(page, { sides: MM }); await setUp(page);
  await page.evaluate(() => { window.done = ENGINE.startMovePhase(); });
  await page.locator('#box [data-v="ok"]').click();
  expect(await page.evaluate(async () => { await done; await ENGINE.beginActivation(D); return [ENGINE.moveBudget(D), ENGINE.moveBudget(O), ENGINE.noMarchCharge(D), ENGINE.noMarchCharge(O)]; })).toEqual([6, 6, false, false]);
});

test('a Mordor Troll with a war drum is no Hero and may declare it too; not while Engaged', async ({ app }) => {
  const { page } = app; await startSmall(page, { sides: MM }); await setUp(page);
  await page.evaluate(() => { T.x = 0; T.z = -14; ENGINE.G.ver++; window.done = ENGINE.startMovePhase(); });
  await page.locator(await pill(page, 'T')).click();
  await page.locator('#box [data-v="ok"]').click();
  const r = await page.evaluate(async () => {
    await done; await ENGINE.beginActivation(T); const out = [O, D].map(m => m.st.atDouble === T.id);
    const w = ENGINE.G.models.find(m => m.uid === 'w_mt'); w.x = D.x; w.z = D.z + D.r + w.r; ENGINE.G.ver++;
    return [...out, ENGINE.canDeclare(D, 'War Drum', 'move'), ENGINE.canDeclare(O, 'War Drum', 'move')];
  });
  expect(r).toEqual([true, true, false, false]);
});

test('the NPC beats the drum while the enemy is far, not when its friends can charge', async ({ app }) => {
  const { page } = app; await startSmall(page, { sides: MM }); await setUp(page);
  const r = await page.evaluate(() => {
    const list = () => [{ m: D, opts: ['War Drum'] }], far = AI.heroics('move', 'evil', list())[D.id];
    const w = ENGINE.G.models.find(m => m.uid === 'w_mt'); w.x = O.x; w.z = O.z + 4; ENGINE.G.ver++;
    return [far, AI.heroics('move', 'evil', list())[D.id] || ''];
  });
  expect(r).toEqual(['War Drum', '']);
});
