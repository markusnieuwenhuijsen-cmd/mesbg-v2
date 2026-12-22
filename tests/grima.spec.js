// A Traitor Within (Tabletop Admiral): Gríma deployed among the enemy, who take him for a friend.
const { test, expect, startSmall, dice, put } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3 }] }] },
  evil: { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [{ uid: 'orc_w', n: 3 }] }, { hero: 'grima', opts: [], f: [] }] }
};
async function begin(page, sides = SIDES, ctrl = { good: 'human', evil: 'human' }, rolls = [2, 5]) {
  await page.evaluate(({ sides, ctrl, rolls }) => {
    window.startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides, ctrl }, { fast: true });
    window.WT_TEST_DICE = rolls;
    document.querySelectorAll('.screen').forEach(s => { s.hidden = true; });
  }, { sides, ctrl, rolls });
  // Saruman's Deceit and the choice of a zone come first
  for (let i = 0; i < 6; i++) {
    const h = await page.locator('#modal:not([hidden]) #box h3').textContent({ timeout: 1500 }).catch(() => '');
    if (!h || h.includes('Traitor')) break;
    if (h.includes('Deployment zone')) await page.click('#box [data-v="keep"]'); else await page.locator('#box button').first().click();
  }
}
const grima = page => page.evaluate(() => { const G = ENGINE.G, g = G.models.find(m => m.uid === 'grima'), c = G.models.find(m => m.uid === 'cap_mt'), s = G.models.find(m => m.uid === 'saruman'); return { traitor: !!g.traitor, hidden: !!g.undeployed, wb: g.wb, z: g.z, near: c ? ENGINE.edge(g, c) : 0, sWb: s && s.wb, cur: G.dep.cur, phase: G.phase }; });

test('the player hides him in an enemy Warband: he is placed once that Warband stands, in the enemy zone', async ({ app }) => {
  const { page, errors } = app;
  await begin(page);
  await expect(page.locator('#box h3')).toHaveText('A Traitor Within');
  await page.locator('#box button', { hasText: 'Captain of Minas Tirith' }).click();
  let g = await grima(page);
  expect(g).toMatchObject({ traitor: true, hidden: true });
  await page.click('#next');                                    // one side's Warband
  await page.click('#next');                                    // and the other's
  g = await grima(page);
  expect(g.hidden).toBe(false); expect(g.cur.side).toBe('evil'); expect(g.cur.wb).toBe(g.wb);
  expect(g.z).toBeGreaterThan(12); expect(g.near).toBeLessThanOrEqual(6);
  await page.click('#next');
  expect((await grima(page)).phase).not.toBe('deploy');
  expect(errors).toEqual([]);
});
test('or he deploys with Saruman, as part of his Warband', async ({ app }) => {
  const { page } = app;
  await begin(page);
  await page.click('#box [data-v="s"]');
  const g = await grima(page);
  expect(g.traitor).toBe(false); expect(g.wb).toBe(g.sWb);
});
test('the NPC hides him with the enemy Hero who has the most Might, and the game goes on', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, SIDES, { good: 'human', evil: 'ai' });
  await expect.poll(async () => (await grima(page)).traitor).toBe(true);
  for (let i = 0; i < 4; i++) { if ((await grima(page)).phase !== 'deploy') break; await page.evaluate(() => { const D = ENGINE.G.dep; if (D.cur && D.cur.side === 'good') document.getElementById('next').click(); }); await page.waitForTimeout(300); }
  const g = await grima(page);
  expect(g.phase).not.toBe('deploy'); expect(g.near).toBeLessThanOrEqual(6);
  expect(errors).toEqual([]);
});

test.describe('while they take him for a friend', () => {
  let g, w, s;
  test.beforeEach(async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: SIDES });
    g = await put(page, { side: 'evil', uid: 'grima' }, 21, 5); w = await put(page, { side: 'good', uid: 'w_mt' }, 21, 8); s = await put(page, { side: 'evil', uid: 'saruman' }, 0, -20);
    await page.evaluate(g => { ENGINE.G.models[g].traitor = 1; ENGINE.G.ver++; }, g);
  });
  test('they cannot charge or shoot him, nor shoot past him, and may walk through him', async ({ app }) => {
    const { page } = app;
    const o = await put(page, { side: 'evil', uid: 'orc_w' }, 21, 1);
    const r = await page.evaluate(({ g, w, o }) => {
      const M = ENGINE.G.models; M[w].gear.missile = 'bow';
      return { charge: !!ENGINE.chargeSpot(M[w], M[g]), shot: ENGINE.shotInfo(M[w], M[g]).err, past: ENGINE.shotInfo(M[w], M[o]).err, through: ENGINE.findPath(M[w], 21, 3.2, 'move'), on: ENGINE.findPath(M[w], 21, 5.2, 'move').err, power: ENGINE.hasCZ ? ENGINE.hasCZ(M[g]) : false };
    }, { g, w, o });
    expect(r.charge).toBe(false); expect(r.shot).toContain('friend'); expect(r.past).toContain('in the way');
    expect(r.through.err).toBeFalsy(); expect(r.through.cost).toBeCloseTo(4.8, 1);
    expect(r.on).toBeTruthy(); expect(r.power).toBe(false);
  });
  test('he walks through them but may not stop against them; standing next to one is no Combat', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(({ g, w }) => { const M = ENGINE.G.models; const a = ENGINE.findPath(M[g], 21, 10, 'move'), b = ENGINE.findPath(M[g], 21, 9.03, 'move').err; M[w].z = 6.01; ENGINE.G.ver++; return [a.err || '', b, ENGINE.engaged(M[g]), ENGINE.engaged(M[w])]; }, { g, w });
    expect(r[0]).toBe(''); expect(r[1]).toBeTruthy(); expect(r[2]).toBe(false); expect(r[3]).toBe(false);
  });
  test('charging gives him away', async ({ app }) => {
    const { page } = app;
    const r = await page.evaluate(async ({ g, w }) => { const G = ENGINE.G, M = G.models; G.active = G.priority = 'evil'; const ok = await ENGINE.doCharge(M[g], M[w]); return [ok, M[g].traitor, ENGINE.engaged(M[g])]; }, { g, w });
    expect(r).toEqual([true, 0, true]);
  });
  test('a Wound on Saruman gives him away; one saved by Fate does not', async ({ app }) => {
    const { page } = app;
    await dice(page, 6);
    const r = await page.evaluate(async ({ g, s }) => { const M = ENGINE.G.models; M[s].F = 1; await ENGINE.wound(M[s], 'rider', null, []); const a = M[g].traitor; M[s].F = 0; await ENGINE.wound(M[s], 'rider', null, []); return [a, M[g].traitor]; }, { g, s });
    expect(r).toEqual([1, 0]);
  });
  test('the NPC moves him near their Heroes without charging', async ({ app }) => {
    const { page, errors } = app;
    const c = await put(page, { side: 'good', uid: 'cap_mt' }, 21, 14);
    const r = await page.evaluate(async ({ g, c }) => { const G = ENGINE.G, M = G.models; G.active = G.priority = 'evil'; await window.AI.traitorMove(M[g], 'evil'); return [M[g].traitor, ENGINE.edge(M[g], M[c]) <= 6.01, ENGINE.engaged(M[g])]; }, { g, c });
    expect(r).toEqual([1, true, false]);
    expect(errors).toEqual([]);
  });
});
