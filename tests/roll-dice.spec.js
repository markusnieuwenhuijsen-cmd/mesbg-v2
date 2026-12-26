// The player throws the dice: every roll of a human player waits for a click on "Roll dice", NPC rolls do not.
const { test, expect, openApp, startSmall, dice, diceLeft, put } = require('./helpers');

/* a battle by hand at normal speed (the fast mode of the other tests never asks), with the question switched on */
async function startAsking(page) {
  await startSmall(page);
  await page.evaluate(() => { FAST = false; window.WT_TEST_ROLL = ''; });
}
const button = page => page.locator('#box button.rolldice');

test('a Courage Test waits for "Roll dice", and one click covers the rolls shown together', async ({ app }) => {
  const { page, errors } = app;
  await startAsking(page);
  await dice(page, 6, 6, 6, 6);
  await page.evaluate(() => { const M = ENGINE.G.models.filter(m => m.uid === 'orc_w'), groups = []; window.__two = (async () => [await courage(M[0], 'terror', groups), await courage(M[1], 'terror', groups)])(); });
  await expect(button(page)).toBeVisible();
  await expect(button(page)).toHaveText('Roll dice');
  await expect(page.locator('#box .cube.blank')).toHaveCount(2);
  expect(await diceLeft(page)).toBe(4);
  await button(page).click();
  expect(await page.evaluate(() => window.__two)).toEqual([true, true]);
  expect(await diceLeft(page)).toBe(0);
  await expect(page.locator('#modal')).toBeHidden();
  expect(await page.evaluate(() => busy)).toBe(false);
  expect(errors).toEqual([]);
});

test('the NPC rolls without a click', async ({ app }) => {
  const { page } = app;
  await startAsking(page);
  await dice(page, 6, 6);
  const ok = await page.evaluate(() => { ENGINE.G.ctrl.evil = 'ai'; return courage(ENGINE.G.models.find(m => m.uid === 'orc_w'), 'terror', []); });
  expect(ok).toBe(true);
  await expect(page.locator('#modal')).toBeHidden();
});

test('the View menu switches the question off, and the choice is kept', async ({ app }) => {
  const { page } = app;
  await startAsking(page);
  const box = page.locator('#viewMenu [data-view="askRoll"]');
  await page.evaluate(() => { document.querySelectorAll('.screen').forEach(x => { x.hidden = true; }); document.getElementById('hud').hidden = false; document.getElementById('viewMenu').hidden = false; applyView(); });
  await expect(box).toBeChecked();
  await box.uncheck();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wartable-view')).askRoll)).toBe(false);
  await dice(page, 6, 6);
  expect(await page.evaluate(() => courage(ENGINE.G.models.find(m => m.uid === 'orc_w'), 'terror', []))).toBe(true);
  await expect(page.locator('#modal')).toBeHidden();
});

test('a shot is one click: To Hit and To Wound follow each other', async ({ app }) => {
  const { page, errors } = app;
  await startAsking(page);
  const a = await put(page, { side: 'good', uid: 'w_mt' }, 20, 10), b = await put(page, { side: 'evil', uid: 'orc_w' }, 20, 4);
  await page.evaluate(a => { const G = ENGINE.G; G.models[a].gear.missile = 'bow'; G.phase = 'shoot'; G.sh = { sub: 'normal' }; G.active = 'good'; }, a);
  await dice(page, 6, 6, 6, 6, 6, 6);
  await page.evaluate(({ a, b }) => { const M = ENGINE.G.models; window.__shot = doShoot(M[a], M[b]).then(() => 1); }, { a, b });
  await expect(button(page)).toBeVisible();
  await expect(page.locator('#box .need')).toHaveText(/^\d\+$/);
  expect(await diceLeft(page)).toBe(6);
  await button(page).click();
  await page.evaluate(() => window.__shot);
  expect(await page.evaluate(b => ENGINE.G.models[b].alive, b)).toBe(0);
  expect(errors).toEqual([]);
});

test('a Duel asks before the Duel roll and before the Strikes', async ({ app }) => {
  const { page, errors } = app;
  await startAsking(page);
  await put(page, { side: 'good', uid: 'w_mt' }, 21, 10); await put(page, { side: 'evil', uid: 'orc_w' }, 21, 9);
  await page.evaluate(() => { const G = ENGINE.G; for (const m of G.models) { m.gear.shield = 0; m.gear.lightShield = 0; } G.phase = 'fight'; ENGINE.pairCombats(); });
  await dice(page, 6, 2, 6, 6);
  await page.evaluate(() => { window.__fight = ENGINE.openCombat(ENGINE.G.fights[0]); });
  const go = page.locator('#box button[data-v="go"]');
  await expect(go).toHaveText('Roll dice');
  expect(await diceLeft(page)).toBe(4);
  await go.click();
  await expect(page.locator('#duelGo')).toBeEnabled();
  expect(await diceLeft(page)).toBe(2);
  await page.locator('#duelGo').click();
  await expect(button(page)).toBeVisible();
  await expect(page.locator('#box h3')).toHaveText('Strikes');
  expect(await diceLeft(page)).toBe(2);
  await button(page).click();
  await expect(page.locator('#duelClose')).toBeVisible();
  expect(await diceLeft(page)).toBeLessThan(2);
  expect(errors).toEqual([]);
});

test('a new turn asks before the Priority roll', async ({ app }) => {
  const { page } = app;
  await startAsking(page);
  await dice(page, 6, 1);
  await page.evaluate(() => { newTurn(); });
  await expect(page.locator('#box h3')).toContainText('Priority');
  await expect(page.locator('#box .cube.blank')).toHaveCount(2);
  expect(await diceLeft(page)).toBe(2);
  await button(page).click();
  await expect(page.locator('#box h3')).toContainText('Priority');
  await expect(page.locator('#box .versus .won .vn')).toHaveText('6');
});

test.describe('online', () => {
  test.use({ http: true });
  test('the player whose model rolls gets the button, the other one waits', async ({ page, context }) => {
    test.setTimeout(240000);
    const host = page, guest = await context.newPage(), errs = [];
    for (const p of [host, guest]) { p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.WT_TEST_TRANSPORT = 'bc'; window.WT_TEST_DICE = [6, 1]; }); }
    await Promise.all([openApp(host, { http: true }), openApp(guest, { http: true })]);
    for (const p of [host, guest]) await p.evaluate(() => { window.showScreen('scrOnline'); });
    await host.locator('#onHost').click();
    const code = (await host.locator('.bigcode').innerText()).replace(/\s/g, '');
    await guest.locator('#onCode').fill(code); await guest.locator('#onJoin').click();
    for (const p of [host, guest]) { await p.evaluate(() => { const R = WTB.R; R.lists.evil = 'LS'; R.sides.evil = WTB.preset('LS'); WTB.save(); }); await p.locator('#onMuster').click(); await p.locator('#toBattle').click(); }
    await guest.waitForFunction(() => ENGINE.G && ENGINE.G.models.length);
    await host.locator('#modal [data-v="keep"]').click();
    await host.locator('#modal .choice [data-v]').first().click();
    await host.evaluate(() => { window.WT_TEST_ROLL = ''; window.WT_TEST_DICE = [6, 6]; window.__c = courage(ENGINE.G.models.find(m => m.side === 'evil' && !m.hero && !m.engine), 'terror', []); });
    await expect(button(guest)).toBeEnabled({ timeout: 40000 });
    await expect(button(host)).toBeDisabled({ timeout: 40000 });
    await button(guest).click();
    await host.evaluate(() => window.__c);
    await expect(host.locator('#modal')).toBeHidden({ timeout: 40000 });
    // a roll of both armies: each player clicks for his own dice, and nothing is thrown before both have
    await host.evaluate(() => { window.WT_TEST_DICE = [6, 1]; window.__p = rollGate(null, 'any', 'Priority').then(() => 'both'); });
    await expect(button(host)).toBeEnabled({ timeout: 40000 });
    await expect(button(guest)).toBeDisabled({ timeout: 40000 });
    await button(host).click();
    await expect(button(guest)).toBeEnabled({ timeout: 40000 });
    await expect(button(host)).toBeDisabled({ timeout: 40000 });
    expect(await diceLeft(host)).toBe(2);
    await button(guest).click();
    expect(await host.evaluate(() => window.__p)).toBe('both');
    // the switch in the View menu counts for one player: the guest turns it off, the host keeps his click
    await guest.evaluate(() => { UI.askRoll = false; tellAskRoll(); });
    await host.waitForFunction(() => peerAsks === false);
    await host.evaluate(() => { window.__q = (async () => { await rollGate(null, 'evil', 'Guest'); await rollGate(null, 'good', 'Host'); return 1; })(); });
    await expect(host.locator('#box h3')).toHaveText('Host', { timeout: 40000 });
    await button(host).click();
    expect(await host.evaluate(() => window.__q)).toBe(1);
    expect(errs).toEqual([]);
  });
});
