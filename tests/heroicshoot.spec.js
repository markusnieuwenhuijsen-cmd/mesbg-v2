// Heroic Shoot (Rules Manual p.81): the Hero shoots before everybody else, and may shout Loose!
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 3, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'bow' }] }] }
};
// 0 captain, 1-3 bowmen | 4 orc captain, 5-6 orc bowmen
const CAP = 0, NEAR = 1, NEAR2 = 2, FAR = 3, OCAP = 4, OBOW = 5, OBOW2 = 6;
async function setup(page) {
  await startSmall(page, { sides: SIDES });
  await page.evaluate(() => {
    const M = ENGINE.G.models, put = (i, x, z) => { M[i].x = x; M[i].z = z; };
    put(0, 20, 14); put(1, 21.5, 14); put(2, 18.5, 14); put(3, 20, 23); put(4, 20, -2); put(5, 21.5, -2); put(6, 18.5, -2);
    ENGINE.G.priority = 'evil'; ENGINE.G.ver++;
  });
}
const may = page => page.evaluate(() => ENGINE.G.models.filter(m => !ENGINE.canShoot(m)).map(m => m.id));

test('Loose!: the Hero and the friends within 6″ shoot first, and those who hold their shot lose it', async ({ app }) => {
  const { page } = app;
  await setup(page);
  await page.evaluate(() => { window.P = ENGINE.startShootPhase(); });
  await page.locator(`#box input[name="h${CAP}"][value="Heroic Shoot"]`).check({ force: true });   // a Hero without a bow may declare it
  await page.locator('#box [data-v="ok"]').click();
  await expect(page.locator('#box')).toContainText('2 friends within 6″');
  await page.locator('#box [data-v="y"]').click();
  await page.evaluate(() => window.P);
  // Evil has Priority, but Good's bowmen shoot now
  expect(await page.evaluate(() => [ENGINE.G.active, ENGINE.G.sh.sub, ENGINE.G.models[0].M])).toEqual(['good', 'heroic', 1]);
  expect(await may(page)).toEqual([NEAR, NEAR2]);
  await dice(page, 4, 6);
  await page.evaluate(async ({ a, b }) => { await ENGINE.doShoot(ENGINE.G.models[a], ENGINE.G.models[b]); }, { a: NEAR, b: OBOW });
  expect(await diceLeft(page)).toBe(0);
  expect(await page.evaluate(id => !!ENGINE.G.models[id].alive, OBOW)).toBe(false);
  await page.evaluate(() => ENGINE.nextShoot());                          // the Heroic Shoot is over: Evil, with Priority, shoots
  expect(await page.evaluate(() => [ENGINE.G.active, ENGINE.G.sh.sub])).toEqual(['evil', 'normal']);
  expect(await may(page)).toEqual([OBOW2]);
  await page.evaluate(() => ENGINE.nextShoot());
  expect(await may(page)).toEqual([FAR]);                                 // NEAR2 was called and did not shoot
});

test('both sides declare it: a roll decides who goes first, 1-3 Evil', async ({ app }) => {
  const { page } = app;
  await setup(page);
  for (const [roll, first] of [[3, OCAP], [4, CAP]]) {
    await dice(page, roll);
    expect(await page.evaluate(async ids => (await ENGINE.heroicOrder(ids, 'Heroic Shoot'))[0], [CAP, OCAP])).toBe(first);   // heroicOrder is async (the player picks the order of two Heroes on one side)
  }
});

test('it is offered only when somebody could shoot, never to a Hero in combat', async ({ app }) => {
  const { page } = app;
  await setup(page);
  const can = id => page.evaluate(id => { ENGINE.G.phase = 'shoot'; return ENGINE.canDeclare(ENGINE.G.models[id], 'Heroic Shoot', 'shoot'); }, id);
  expect(await can(CAP)).toBe(true);
  await page.evaluate(() => { const M = ENGINE.G.models; M[4].x = 20; M[4].z = 13; ENGINE.G.ver++; });
  expect(await can(CAP)).toBe(false);
  await page.evaluate(() => { const M = ENGINE.G.models; M[4].z = -2; for (const i of [1, 2]) M[i].z = 23; ENGINE.G.ver++; });
  expect(await can(CAP)).toBe(false);
});
