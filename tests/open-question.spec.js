// A question that waits for an answer holds the step of the game that asked it. Nothing else may take its place, or that step waits for
// ever: the last fight is then resolved, but "End turn" does nothing. Also: the sculpted models load after Continue, and after a failed download.
const { test, expect, startSmall } = require('./helpers');
test.use({ viewport: { width: 392, height: 760 } });

// the NPC shoots last, so "Heroic actions?" for the Fight Phase is asked in the middle of the NPC's own step
async function npcAsks(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startSmall(page);
  await page.evaluate(() => {
    FAST = false; pending = null; window.showScreen(null); document.getElementById('hud').hidden = false;
    const G = ENGINE.G, h = G.models[0], o = G.models.find(m => m.uid === 'orc_w'); h.x = 0; h.z = 0; o.x = 0; o.z = -1.02;
    Object.assign(G, { phase: 'shoot', sh: { sub: 'normal' }, active: 'evil', priority: 'good' }); G.ver++; G.rng = 7; G.ctrl.evil = 'ai';   // the same dice every time
    ENGINE.refresh();
  });
  await expect(page.locator('#box h3')).toHaveText('Heroic actions?');
}
const tapHero = page => page.evaluate(() => { clickAt(ENGINE.G.models[0], null, false); });
// answer the question, fight the one fight, and end the turn: the next turn must come
async function playOn(page) {
  await expect(page.locator('#box h3')).toHaveText('Heroic actions?');
  await page.locator('#box [data-v="ok"]').click();
  await expect.poll(() => page.evaluate(() => aiBusy)).toBe(false);
  await tapHero(page);
  // the fight may ask several things in a row: one click per look, ten looks a second
  await expect.poll(async () => {
    await page.evaluate(() => { const b = !document.getElementById('modal').hidden && (document.querySelector('#box .seal:not([disabled])') || document.querySelector('#box button:not([disabled])')); if (b) b.click(); if (G.backPick) { const k = G.backPick; G.backPick = null; k.res(k.all[0]); } });
    return page.evaluate(() => G.fights.every(f => f.done) && !busy);
  }, { intervals: [100], timeout: 20000 }).toBe(true);
  await page.locator('#next').click();
  await expect.poll(() => page.evaluate(() => ENGINE.G.turn)).toBe(2);
}

test('a tap on a fighter does not push an open question away', async ({ app }) => {
  await npcAsks(app.page);
  await tapHero(app.page);
  await expect(app.page.locator('#hint')).toHaveText('Answer the open question first.');
  await expect(app.page.locator('.mk')).toHaveCount(0);
  await playOn(app.page);
  expect(app.errors).toEqual([]);
});

test('nor while the player looks at a Hero from the question', async ({ app }) => {
  const { page } = app;
  await npcAsks(page);
  await page.locator('#box [data-peek]').first().click();
  await tapHero(page);
  await expect(page.locator('#modal')).toBeHidden();
  await page.locator('#peekbar [data-back]').click();
  await playOn(page);
  expect(app.errors).toEqual([]);
});

test('the question comes back after a visit to the menu', async ({ app }) => {
  const { page } = app;
  await npcAsks(page);
  await page.evaluate(() => document.getElementById('hMenu').click());
  await expect(page.locator('#modal')).toBeHidden();
  await page.locator('#mResume').click();
  await playOn(page);
  expect(app.errors).toEqual([]);
});

test('a battle left with an open question does not hold up the next one', async ({ app }) => {
  const { page } = app;
  await npcAsks(page);
  expect(await page.evaluate(() => aiBusy)).toBe(true);
  await page.evaluate(() => document.getElementById('hMenu').click());
  await startSmall(page);
  expect(await page.evaluate(() => [aiBusy, busy])).toEqual([false, false]);
});

test.describe('over the web', () => {
  test.use({ http: true });
  const sculpted = page => page.evaluate(() => { const m = ENGINE.G.models.find(m => m.uid === 'w_mt'); return FigModel.applies(m) && !FigModel.stale(m, objs[m.id]); });

  test('the sculpted models are there after a refresh and Continue', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => sessionStorage.setItem('WT_KEEP', '1'));
    await startSmall(page);
    await page.evaluate(() => { pending = null; });
    await page.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
    await page.reload();
    await page.waitForFunction(() => window.ENGINE && window.startGame && window.WTNET);
    await page.evaluate(() => { window.WT_RENDERER.render = () => { }; });
    await page.locator('#mResume').click();
    await expect.poll(() => sculpted(page), { timeout: 20000 }).toBe(true);
    expect(app.errors).toEqual([]);
  });

  test('a model whose download fails once is asked for again', async ({ app }) => {
    const { page } = app, failed = new Set();
    await page.route('**/*.glb', route => { const u = route.request().url(); if (failed.has(u)) return route.fallback(); failed.add(u); return route.abort(); });
    await startSmall(page);
    await expect.poll(() => sculpted(page), { timeout: 20000 }).toBe(true);
    expect(failed.size).toBeGreaterThan(0);
  });
});
