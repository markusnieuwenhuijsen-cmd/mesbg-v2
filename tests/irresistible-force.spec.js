// Irresistible Force (Rules Manual p.98): a War Beast that ends a Trample in base contact with an enemy Charges it. If the War
// Beast then wins the Combat, every enemy in it with a Strength equal to or lower than its own is knocked Prone.
const { test, expect, startSmall, put, dice } = require('./helpers');

const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
const EVIL = { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: [
  { hero: 'war_mumak', opts: ['mahud', 'sigils', 'rappel'], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }] },
  { hero: 'suladan', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }, { hero: 'raza', opts: [], f: [] },
  { hero: 'amdur', opts: [], f: [{ uid: 'black_dragon', n: 1 }] }, { hero: 'golden_king', opts: [], f: [] },
  { hero: 'kata_captain', opts: [], f: [{ uid: 'east_kataphrakt', n: 1 }] }] };

// Answer the prompts of the Combat until it is over. Each prompt is waited for, so a slow run cannot click
// before the prompt has come: a fixed number of clicks made these tests race under load.
async function answerUntilDone(page) {
  for (let i = 0; i < 40; i++) {
    await page.waitForFunction(() => window.__done || (!document.getElementById('modal').hidden && document.querySelector('#box button[data-v]')), null, { timeout: 30000 }).catch(() => {});
    if (await page.evaluate(() => !!window.__done)) return;
    await page.locator('#box button[data-v]').first().click({ timeout: 5000 }).catch(() => {});
  }
}

test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: { good: GOOD, evil: EVIL } });
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0; });
});

test('a War Beast that charged and wins the Combat knocks the enemies of its Strength or less Prone', async ({ app }) => {
  const { page } = app;
  const b = await page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'mumak' && m.alive));
  const w = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 0, 0);
  await page.evaluate(({ b, w }) => {
    const G = ENGINE.G, B = G.models[b], W = G.models[w];
    B.x = 0; B.z = 10; B.st.charged = 1; B.st.moved = 1;
    W.x = 0; W.z = 10 - ENGINE.U(B).base / 100 - .2 - ENGINE.U(W).base / 100; W.w = 50;   // a warrior in base contact, which survives
    G.phase = 'fight'; G.ver++;
    ENGINE.pairCombats();
    window.__b = b; window.__f = ENGINE.openCombat(G.fights[0]).then(() => { window.__done = true; });
  }, { b, w });
  // the Good warrior rolls one Duel die first; the War Beast rolls sixes and wins; the rest of the Strikes are sixes too
  await dice(page, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  // answer the questions that come up (Brutal Power Attack: Strikes; targets: the only enemy) without changing the rules
  await answerUntilDone(page);
  await page.waitForFunction(() => window.__done, null, { timeout: 30000 });
  const r = await page.evaluate(({ w }) => ({ prone: !!ENGINE.G.models[w].prone, alive: !!ENGINE.G.models[w].alive, mumakAlive: !!ENGINE.G.models[window.__b].alive }), { w });
  expect(r.alive).toBe(true);
  expect(r.prone).toBe(true);
  expect(app.errors).toEqual([]);
});

test('a War Beast that did not charge does not knock the enemy Prone', async ({ app }) => {
  const { page } = app;
  const b = await page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'mumak' && m.alive));
  const w = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 0, 0);
  await page.evaluate(({ b, w }) => {
    const G = ENGINE.G, B = G.models[b], W = G.models[w];
    B.x = 0; B.z = 10; B.st.charged = 0; B.st.moved = 1;
    W.x = 0; W.z = 10 - ENGINE.U(B).base / 100 - .2 - ENGINE.U(W).base / 100; W.w = 50;   // a warrior in base contact, which survives
    G.phase = 'fight'; G.ver++;
    ENGINE.pairCombats();
    window.__b = b; window.__f = ENGINE.openCombat(G.fights[0]).then(() => { window.__done = true; });
  }, { b, w });
  // the Good warrior rolls one Duel die first; the War Beast rolls sixes and wins; the rest of the Strikes are sixes too
  await dice(page, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6);
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  // answer the questions that come up (Brutal Power Attack: Strikes; targets: the only enemy) without changing the rules
  await answerUntilDone(page);
  await page.waitForFunction(() => window.__done, null, { timeout: 30000 });
  const r = await page.evaluate(({ w }) => ({ prone: !!ENGINE.G.models[w].prone, alive: !!ENGINE.G.models[w].alive, mumakAlive: !!ENGINE.G.models[window.__b].alive }), { w });
  expect(r.alive).toBe(true);
  expect(r.prone).toBe(false);
  expect(app.errors).toEqual([]);
});
