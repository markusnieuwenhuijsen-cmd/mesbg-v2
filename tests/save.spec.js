// The battle is kept in this browser: after a refresh Continue picks it up where it was.
const { test, expect, openApp, startSmall, put, SMALL, seedOf, seedNpc } = require('./helpers');

test.use({ http: true });
const keepStore = page => page.evaluate(() => sessionStorage.setItem('WT_KEEP', '1'));
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('wartable-battle')));
const saveNow = page => page.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
// startSmall skips the deployment: answer its question first, so that nothing is open any more
const start = async page => { await startSmall(page); await page.evaluate(() => document.querySelector('#modal [data-v="keep"]').click()); };
async function reload(page) {
  await page.reload();
  await page.waitForFunction(() => window.ENGINE && window.startGame && window.WTNET);
  await page.evaluate(() => { window.WT_RENDERER.render = () => { }; });
}
const plain = page => page.evaluate(() => { const g = JSON.parse(JSON.stringify(ENGINE.G)); for (const k of ['pick', 'compel', 'lightning', 'duel', 'onOver', 'ver']) delete g[k]; return g; });

test('a refresh in the middle of the Move Phase loses nothing, and the same action rolls the same dice', async ({ app }) => {
  const { page, errors } = app;
  await keepStore(page); await start(page);
  const a = await put(page, { side: 'good', uid: 'w_mt' }, 0, 0);
  await put(page, { side: 'evil', uid: 'orc_w' }, 5, 5);
  await page.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 3, -2), a);
  await saveNow(page);
  const before = await plain(page);
  const roll = () => page.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8].map(() => ENGINE.d6()));
  const dice = await roll();
  await reload(page);
  await expect(page.locator('#mResume')).toBeEnabled();
  await expect(page.locator('#mResumeNote')).toHaveText('Turn 1 · Men of the West against Army of the White Hand');
  await page.locator('#mResume').click();
  await expect(page.locator('#hud')).toBeVisible();
  expect(await plain(page)).toEqual(before);
  expect(await roll()).toEqual(dice);
  expect(await page.evaluate(() => document.querySelectorAll('#logList li').length)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('nothing is saved while a question is open, and the battle before it stays', async ({ app }) => {
  const { page } = app;
  await start(page); await saveNow(page);
  await page.evaluate(() => { ENGINE.G.phase = 'fight'; ENGINE.G.fights = []; });
  await page.evaluate(() => { window.ENGINE.newTurn(); });
  await expect(page.locator('#modal')).toBeVisible();
  expect(await page.evaluate(() => WTSAVE.now())).toBe(false);
  expect((await saved(page)).g.phase).toBe('move');
});

test('deployment goes on after a refresh', async ({ app }) => {
  const { page, errors } = app;
  await keepStore(page);
  await page.evaluate(sides => window.startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides, ctrl: { good: 'human', evil: 'human' } }), SMALL);
  await page.locator('#modal [data-v="keep"]').click();
  await saveNow(page);
  const D = await page.evaluate(() => ENGINE.G.dep);
  expect(D.stage).toBe('warbands');
  await reload(page);
  await expect(page.locator('#mResumeNote')).toContainText('Deployment');
  await page.locator('#mResume').click();
  expect(await page.evaluate(() => ENGINE.G.dep)).toEqual(D);
  await page.evaluate(() => ENGINE.depDone(ENGINE.G.dep.cur.side));
  await expect.poll(() => page.evaluate(() => ENGINE.G.dep.stage === 'done' || ENGINE.G.dep.cur.side)).not.toBe(D.cur.side);
  expect(errors).toEqual([]);
});

test('the save goes when the battle ends or a new one starts, not when the NPC trains', async ({ app }) => {
  const { page } = app;
  await start(page); await saveNow(page);
  await seedNpc(page, seedOf(test.info().title));
  await page.evaluate(sides => window.startGame({ limit: 500, scenario: 'to_the_death', sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 1 }, { fast: true, training: true }), SMALL);
  await page.evaluate(() => { window.stopGame(); window.showScreen('scrMenu'); });
  expect(await saved(page)).not.toBeNull();
  await expect(page.locator('#mResume')).toBeEnabled();
  await page.locator('#mResume').click();
  expect(await page.evaluate(() => [ENGINE.G.training, ENGINE.G.phase])).toEqual([false, 'move']);
  await page.evaluate(() => ENGINE.finishGame());
  expect(await saved(page)).toBeNull();
  await page.evaluate(() => window.showScreen('scrMenu'));
  await expect(page.locator('#mResume')).toBeDisabled();
});

test('a damaged save does not get in the way', async ({ app }) => {
  const { page, errors } = app;
  await keepStore(page);
  await page.evaluate(() => localStorage.setItem('wartable-battle', JSON.stringify({ at: 1, g: { v: 3, models: [{ uid: 'no_such_unit' }], sides: {} } })));
  await reload(page);
  await expect(page.locator('#mResume')).toBeDisabled();
  await page.evaluate(() => localStorage.setItem('wartable-battle', '{half'));
  await reload(page);
  await expect(page.locator('#mResume')).toBeDisabled();
  expect(errors).toEqual([]);
});

// NPC against NPC with the page refreshed again and again; every save must hold the whole battle
for (const [g, e, scenario] of [['MOTW', 'WH', 'destroy_supplies'], ['LL', 'DM', 'domination'], ['RIV', 'LOM', 'to_the_death'], ['BE', 'AGE', 'domination'], ['LA', 'MO', 'destroy_supplies']]) {
  test(`${g} against ${e} plays to the end through refreshes`, async ({ app }) => {
    test.setTimeout(300000);   // every refresh loads the whole page again
    const { page, errors } = app;
    await keepStore(page); await page.emulateMedia({ reducedMotion: 'reduce' });   // no waiting for figures and dice
    // after every save: nothing in the battle that a file cannot hold, and nothing that hangs on two places.
    // The page refreshes itself right after its second save, up to four times, and goes on with Continue. The test does not
    // time the refresh from outside: on a slow machine the battle could then be over before enough of them.
    await page.addInitScript(() => {
      const set = Storage.prototype.setItem, left = () => +sessionStorage.getItem('WT_LEFT'); window.SAVES = 0;
      const BAD = { push(t) { set.call(sessionStorage, 'WT_BAD', (sessionStorage.getItem('WT_BAD') || '') + t + '\n'); } };
      addEventListener('load', () => {
        if (sessionStorage.getItem('WT_LEFT') == null) return;
        window.WT_RENDERER.render = () => { }; document.getElementById('mResume').click();
      });
      Storage.prototype.setItem = function (k, v) {
        set.call(this, k, v); if (k !== 'wartable-battle' || !window.ENGINE) return;
        SAVES++; const seen = new Map();
        (function walk(o, path) {
          if (typeof o === 'function' || typeof o === 'number' && !Number.isFinite(o)) return BAD.push(path + ' ' + typeof o);
          if (!o || typeof o !== 'object') return;
          const proto = Object.getPrototypeOf(o); if (proto !== Object.prototype && proto !== Array.prototype) return BAD.push(path + ' ' + o.constructor.name);
          if (seen.has(o)) BAD.push(path + ' = ' + seen.get(o)); seen.set(o, path);
          for (const i in o) walk(o[i], path + '.' + i);
        })(ENGINE.G, 'G');
        if (SAVES === 2 && left() > 0) { set.call(sessionStorage, 'WT_LEFT', left() - 1); leaving = true; location.reload(); }
      };
      // the page plays on for a moment after reload(): a battle that ends in that moment must not take the save away that the next page opens
      const remove = Storage.prototype.removeItem; let leaving = false;
      Storage.prototype.removeItem = function (k) { if (!(leaving && k === 'wartable-battle')) remove.call(this, k); };
    });
    await reload(page);
    // Last Alliance against Moria: seed 1037 plays the full three turns
    await seedNpc(page, g === 'LA' && e === 'MO' ? 1037 : seedOf(test.info().title));
    await page.evaluate(({ g, e, scenario }) => {
      sessionStorage.setItem('WT_LEFT', 4);
      const side = key => {
        const A = ARMY[key], hero = Object.keys(A.heroes).find(h => UNITS[h] && !UNITS[h].unique && UNITS[h].hero) || Object.keys(A.heroes)[0];
        const ws = A.warriors.filter(u => UNITS[u] && !UNITS[u].hero && !UNITS[u].crew).slice(0, 3);
        return { key, gen: UNITS[hero].name, warbands: [{ hero, opts: [], f: ws.map(uid => ({ uid, n: 3, opt: UNITS[uid].must ? UNITS[uid].opts[0].id : '' })) }] };
      };
      window.startGame({ limit: 500, scenario, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 }, { fast: true });
    }, { g, e, scenario });
    await page.waitForFunction(() => window.ENGINE && ENGINE.G && ENGINE.G.phase === 'over', null, { timeout: 240000 });
    expect(await page.evaluate(() => ENGINE.G.over.vp.good)).toBeGreaterThanOrEqual(0);
    expect(4 - await page.evaluate(() => +sessionStorage.getItem('WT_LEFT'))).toBeGreaterThan(2);   // refreshes
    expect(await page.evaluate(() => sessionStorage.getItem('WT_BAD'))).toBeNull();
    expect(errors).toEqual([]);
  });
}

test('online: both the host and the guest can refresh and play on', async ({ page, context }) => {
  test.setTimeout(300000);
  const guest = await context.newPage(), host = page;
  for (const p of [host, guest]) { await p.addInitScript(() => { window.WT_TEST_TRANSPORT = 'bc'; window.WT_TEST_DICE = [6, 1]; }); }
  const errors = (await Promise.all([openApp(host, { http: true }), openApp(guest, { http: true })]));
  for (const p of [host, guest]) { await keepStore(p); await p.evaluate(() => window.showScreen('scrOnline')); }
  await host.locator('#onHost').click();
  const code = (await host.locator('.bigcode').innerText()).replace(/\s/g, '');
  await guest.locator('#onCode').fill(code); await guest.locator('#onJoin').click();
  for (const p of [host, guest]) {
    await p.evaluate(() => { const R = WTB.R; R.lists.evil = 'LS'; R.sides.evil = WTB.preset('LS'); WTB.save(); });
    await p.locator('#onMuster').click();
    await p.locator('#toBattle').click();
  }
  await guest.waitForFunction(() => ENGINE.G && ENGINE.G.models.length);
  // the dice let Good win the roll-off: the host picks the edge
  await host.locator('#modal [data-v="keep"]').click();
  await host.locator('#modal .choice [data-v]').first().click();   // the first Warband
  await host.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
  expect(await guest.evaluate(() => ENGINE.G.rng)).toBeUndefined();   // the guest's screen does not know the coming dice
  const n = await host.evaluate(() => ENGINE.G.models.length);

  await reload(guest);
  await expect(guest.locator('#mResumeNote')).toHaveText('Rejoin online game ' + code);
  await guest.locator('#mResume').click();
  await guest.waitForFunction(k => ENGINE.G && ENGINE.G.models.length === k, n);
  expect(await guest.evaluate(() => WTGAME.side)).toBe('evil');

  await reload(host);
  await expect(host.locator('#mResumeNote')).toContainText('online');
  await host.locator('#mResume').click();
  expect(await host.evaluate(() => WTGAME.side)).toBe('good');
  // the guest finds the game again by itself
  await expect(host.locator('#netBar')).toBeHidden({ timeout: 25000 });
  await expect(guest.locator('#netBar')).toBeHidden({ timeout: 25000 });
  await host.evaluate(() => ENGINE.depDone(ENGINE.G.dep.cur.side));
  await expect.poll(async () => await guest.evaluate(() => WTGAME.sig()) === await host.evaluate(() => WTGAME.sig())).toBe(true);
  expect(errors.flat()).toEqual([]);
});
