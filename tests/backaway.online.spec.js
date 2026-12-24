// Online: the guest's Warrior loses a Duel and the guest moves it by hand (Back Away). The host runs the rules
// and applies the guest's click; both screens then show the same place, and no page throws.
const { test, expect, openApp, dice } = require('./helpers');

test.use({ http: true });

test('online: the guest moves its own Warrior after losing a Duel', async ({ page, context }) => {
  test.setTimeout(120000);
  const host = page, guest = await context.newPage(), errs = [];
  for (const p of [host, guest]) p.on('pageerror', e => errs.push(e.message));
  for (const p of [host, guest]) await p.addInitScript(() => { window.WT_TEST_TRANSPORT = 'bc'; window.WT_TEST_DICE = [6, 1]; });
  await Promise.all([openApp(host, { http: true }), openApp(guest, { http: true })]);
  // openApp's own init script runs last: the human choice is switched on here
  for (const p of [host, guest]) await p.evaluate(() => { window.WT_TEST_BACKAWAY = ''; window.showScreen('scrOnline'); });
  await host.locator('#onHost').click();
  const code = (await host.locator('.bigcode').innerText()).replace(/\s/g, '');
  await guest.locator('#onCode').fill(code); await guest.locator('#onJoin').click();
  for (const p of [host, guest]) {
    await p.evaluate(() => { const R = WTB.R; R.lists.evil = 'LS'; R.sides.evil = WTB.preset('LS'); WTB.save(); });
    await p.locator('#onMuster').click();
    await p.locator('#toBattle').click();
  }
  await guest.waitForFunction(() => ENGINE.G && ENGINE.G.models.length);
  await host.locator('#modal [data-v="keep"]').click();
  await host.locator('#modal .choice [data-v]').first().click();
  await host.waitForFunction(() => ENGINE.G && ENGINE.G.phase);
  // one Good Warrior and one Evil Warrior face to face; the Evil one belongs to the guest
  const eid = await host.evaluate(() => {
    const G = ENGINE.G, pick = side => G.models.filter(m => m.side === side && m.alive).find(m => !m.hero) || G.models.find(m => m.side === side);
    const g = pick('good'), e = pick('evil'); g.x = 0; g.z = 10; e.x = 0; e.z = 9; G.ver++;
    G.phase = 'fight'; G.priority = G.priority || 'good'; G.active = G.priority; ENGINE.pairCombats();
    window.__fight = ENGINE.openCombat(G.fights[0]);
    return e.id;
  });
  await dice(host, 6, 1, 1, 1, 1, 1);
  // the host (Good) confirms the fight order, Evil (the guest) rolls the Duel, then the host resolves it
  const hconf = host.locator('#box button[data-v="go"]');
  if (await hconf.isVisible({ timeout: 5000 }).catch(() => false)) await hconf.click();
  const groll = guest.locator('#box button[data-v="go"]');
  await expect(groll).toBeEnabled({ timeout: 15000 });
  await groll.click();
  await expect(host.locator('#duelGo')).toBeEnabled({ timeout: 15000 });
  await host.locator('#duelGo').click();
  // the guest picks its line on the board
  await expect.poll(() => guest.evaluate(() => !!ENGINE.G.backPick), { timeout: 20000 }).toBe(true);
  const pt = await guest.evaluate(() => { const c = ENGINE.G.backPick.all.find(c => Math.abs(c.x) > .1 && Math.abs(c.x) < .2); return { x: c.x, z: c.z }; });
  await guest.evaluate(p => WTGAME.testClick(null, p), { x: pt.x + .02, z: pt.z });
  await expect.poll(() => host.evaluate(() => !!ENGINE.G.backPick), { timeout: 10000 }).toBe(false);
  // the host's log shows the move, and the loser stands where the guest put it on both screens
  await expect.poll(() => host.evaluate(() => ENGINE.G.log.slice(0, 6).some(e => String(e.t || e.text || e).includes('backs away'))), { timeout: 10000 }).toBe(true);
  const at = p => p.evaluate(id => { const m = ENGINE.G.models[id]; return { x: +m.x.toFixed(2), z: +m.z.toFixed(2) }; }, eid);
  const hp = await at(host);
  expect(Math.abs(hp.x - pt.x)).toBeLessThan(.03);
  await expect.poll(() => at(guest).then(gp => gp.x === hp.x && gp.z === hp.z), { timeout: 15000 }).toBe(true);
  expect(errs).toEqual([]);
});
