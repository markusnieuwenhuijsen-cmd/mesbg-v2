// War Horn (Tabletop Admiral): Dominant (2), and once per game a friendly Hero's Stand Fast reaches 3″ further while the
// bearer is in range of that Stand Fast before the increase.
const { test, expect, startSmall, dice } = require('./helpers');

const ROSTER = { sides: {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'HAR', gen: 'Haradrim Chieftain', warbands: [{ hero: 'harad_chieftain', opts: [], f: [{ uid: 'harad_warrior', n: 1, opt: 'horn' }, { uid: 'harad_warrior', n: 3, opt: 'sp' }] }] } } };

/* a Broken Harad army: the Chieftain has called a 6″ Stand Fast, the horn stands `hornAt`″ from him, the Warriors at 8″ and further */
const setUp = (page, hornAt) => page.evaluate(hornAt => {
  const G = ENGINE.G, h = G.models.find(m => m.uid === 'harad_chieftain'), b = G.models.find(m => m.gear.horn), men = G.models.filter(m => m.uid === 'harad_warrior' && !m.gear.horn);
  for (const m of G.models) if (m.side === 'good') { m.x = 500 + m.id * 5; m.z = 500; }
  const put = (m, d, a) => { const r = h.r + m.r + d; m.x = Math.cos(a) * r; m.z = Math.sin(a) * r; };
  h.x = 0; h.z = 0; put(b, hornAt, 2); put(men[0], 8, 0); put(men[1], 8, -1); put(men[2], 10, -.85);
  G.sides.evil.broken = 1; G.standFast = [{ id: h.id, r: 6, heroes: false }]; G.phase = 'move'; G.active = 'evil'; G.ctrl = { good: 'human', evil: 'human' };
  h.st.act = 2; G.cur = null; G.ver++;
  return { horn: b.id, men: men.map(m => m.id), seen: men.map(m => !!ENGINE.canSee(m, h)) };
}, hornAt);
const activate = (page, id) => page.evaluate(async id => { const G = ENGINE.G, m = G.models[id]; await ENGINE.beginActivation(m); G.cur = null; m.st.act = 2; return !!m.alive; }, id);

test.describe('War Horn', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, ROSTER); });

  test('the bearer is Dominant (2), a plain Warrior is not', async ({ app }) => {
    expect(await app.page.evaluate(() => { const ms = ENGINE.G.models.filter(m => m.uid === 'harad_warrior'); return ms.map(m => [!!m.gear.horn, ENGINE.dominance(m)]).sort(); }))
      .toEqual([[false, 1], [false, 1], [false, 1], [true, 2]]);
  });

  test('it makes a Stand Fast reach 9″ for the whole turn, no further, and only once per game', async ({ app }) => {
    const { page, errors } = app, ids = await setUp(page, 5);
    expect(ids.seen).toEqual([true, true, true]);
    await dice(page, 1, 1, 1, 1, 1, 1, 1, 1);
    expect(await activate(page, ids.men[0])).toBe(true);
    expect(await activate(page, ids.men[1])).toBe(true);
    expect(await page.evaluate(id => [ENGINE.G.standFast[0].r, ENGINE.G.models[id].hornUsed], ids.horn)).toEqual([9, 1]);
    expect(await activate(page, ids.men[2])).toBe(false);   // 10″ away: he takes the Courage Test and flees
    // next turn's Stand Fast is 6″ again
    await page.evaluate(id => { const G = ENGINE.G, h = G.models.find(m => m.uid === 'harad_chieftain'); G.standFast = [{ id: h.id, r: 6, heroes: false }]; G.passed = {}; const m = G.models[id]; m.st.act = 0; }, ids.men[0]);
    await dice(page, 1, 1, 1, 1);
    expect(await activate(page, ids.men[0])).toBe(false);
    expect(errors).toEqual([]);
  });

  test('a bearer outside the Stand Fast himself cannot extend it', async ({ app }) => {
    const { page } = app, ids = await setUp(page, 7);
    await dice(page, 1, 1, 1, 1);
    expect(await activate(page, ids.men[0])).toBe(false);
  });

  test('a player may keep the horn and take the Courage Test', async ({ app }) => {
    const { page } = app, ids = await setUp(page, 5);
    await dice(page, 6, 6, 6, 6);
    await page.evaluate(id => { window.WT_TEST_SHOUT = 'ask'; window.__p = ENGINE.beginActivation(ENGINE.G.models[id]); }, ids.men[0]);
    await expect(page.locator('#box')).toContainText('Sound the War Horn?');
    await page.locator('#box button[data-v="n"]').click();
    await page.evaluate(() => window.__p);
    expect(await page.evaluate(id => [ENGINE.G.standFast[0].r, !!ENGINE.G.models[id].hornUsed], ids.horn)).toEqual([6, false]);
  });
});
