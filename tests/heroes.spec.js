// Beorn's Berserk at the end of the Move Phase, the crown over Heroes, Heroic Moves and the lock message,
// and banners as in the Rules Manual (p.80): keyword banners and passing the banner on.
const { test, expect, startSmall, dice, put } = require('./helpers');

const G_ = page => page.evaluate(() => { const G = ENGINE.G; return { phase: G.phase, active: G.active, sub: G.mv && G.mv.sub }; });
const place = (page, id, x, z) => page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; m.alive = 1; ENGINE.G.ver++; }, { id, x, z });

test.describe('Berserk: Beorn the Bear cannot be left out of the Move Phase', () => {
  const BE = {
    good: { key: 'BE', gen: 'Beorn', warbands: [{ hero: 'beorn', opts: [], f: [{ uid: 'beorning', n: 1 }] }] },
    evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] }
  };
  // ids: 0 Beorn, 1 Beorning | 2 Orc Captain, 3-4 Orc Warriors
  test.beforeEach(async ({ app }) => {
    await startSmall(app.page, { sides: BE });
    await place(app.page, 0, 0, 10); await place(app.page, 3, 0, 4);
    await app.page.evaluate(() => { const m = ENGINE.G.models[0]; m.uid = 'beorn_bear'; ENGINE.sizeModel(m); ENGINE.G.ver++; });
  });

  test('ending the side\'s moves while he can charge is refused, after the charge it goes on', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => ENGINE.nextMove());
    expect(await G_(page)).toEqual({ phase: 'move', active: 'good', sub: 'normal' });
    expect(await page.evaluate(() => ENGINE.G.models[0].st.act || 0)).toBe(0);
    await page.evaluate(() => ENGINE.doCharge(ENGINE.G.models[0], ENGINE.G.models[3]));
    expect(await page.evaluate(() => ENGINE.touching(ENGINE.G.models[0], ENGINE.G.models[3]))).toBe(true);
    await page.evaluate(() => ENGINE.nextMove());
    expect((await G_(page)).active).toBe('evil');
    expect(app.errors).toEqual([]);
  });

  test('with no enemy in reach the side may end its moves without him', async ({ app }) => {
    const { page } = app;
    await place(page, 3, 0, -30);
    await page.evaluate(() => ENGINE.nextMove());
    expect((await G_(page)).active).toBe('evil');
  });
});

test.describe('Heroic Moves', () => {
  // ids: 0 Captain of Minas Tirith, 1-4 Warriors | 5 Orc Captain, 6-9 Orc Warriors
  test.beforeEach(async ({ app }) => { await startSmall(app.page); });

  test('a Hero who made a Heroic Move cannot Activate again later in the phase, even if he stood still', async ({ app }) => {
    const { page } = app;
    await place(page, 0, 0, 10);
    await page.evaluate(() => { const G = ENGINE.G; G.mv = { sub: 'heroic', queue: [], hero: 0 }; G.active = 'good'; });
    await page.evaluate(() => ENGINE.nextMove());
    expect(await G_(page)).toEqual({ phase: 'move', active: 'good', sub: 'normal' });
    expect(await page.evaluate(() => ENGINE.canActivate(ENGINE.G.models[0]))).toBe('already activated');
  });

  test('a Hero charged by an enemy Heroic Move is told why he cannot move although his side has Priority', async ({ app }) => {
    const { page } = app;
    await place(page, 0, 0, 10); await place(page, 5, 0, 6);
    await page.evaluate(() => { const G = ENGINE.G; G.priority = 'good'; G.mv = { sub: 'heroic', queue: [], hero: 5 }; G.active = 'evil'; });
    await page.evaluate(() => ENGINE.doCharge(ENGINE.G.models[5], ENGINE.G.models[0]));
    expect(await page.evaluate(() => ENGINE.touching(ENGINE.G.models[0], ENGINE.G.models[5]))).toBe(true);
    await page.evaluate(() => ENGINE.nextMove());
    expect(await G_(page)).toEqual({ phase: 'move', active: 'good', sub: 'normal' });
    const why = await page.evaluate(() => ENGINE.canActivate(ENGINE.G.models[0]));
    expect(why).toContain('locked in combat');
    expect(why).toContain('Heroic Move');
    // an ordinary lock names the enemy
    await place(page, 1, 10, 10); await place(page, 6, 10, 8.99);
    expect(await page.evaluate(() => ENGINE.canActivate(ENGINE.G.models[1]))).toMatch(/^is locked in combat with Isengard Orc Warrior/);
  });
});

test.describe('a crown over every Hero', () => {
  test('Heroes get a crown, the General a brighter one, and the View menu turns them off', async ({ app }) => {
    const { page } = app;
    await page.evaluate(() => window.startGame({ limit: 500, scenario: 'to_the_death', ctrl: { good: 'human', evil: 'human' }, sides: {
      good: { key: 'MOTW', gen: 'Aragorn, King Elessar', warbands: [{ hero: 'aragorn', opts: [], f: [{ uid: 'w_mt', n: 3 }] }, { hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } } }));
    await expect(page.locator('#badges .hk')).toHaveCount(3);
    await expect(page.locator('#badges .hk.gen')).toHaveCount(2);
    await expect(page.locator('#badges .hk.good')).toHaveCount(2);
    const heroIds = await page.locator('#badges .bdg:has(.hk)').evaluateAll(els => els.map(e => +e.dataset.id).sort((a, b) => a - b));
    expect(heroIds).toEqual(await page.evaluate(() => ENGINE.G.models.filter(m => ENGINE.isHero(m)).map(m => m.id)));
    const toggle = () => page.evaluate(() => document.querySelector('[data-view="heroes"]').click());
    await toggle();
    await expect(page.locator('#badges .hk')).toHaveCount(0);
    await toggle();
    await expect(page.locator('#badges .hk')).toHaveCount(3);
    expect(app.errors).toEqual([]);
  });
});

test.describe('banners (Rules Manual p.80)', () => {
  test('a banner for some models only (Imrahil for Dol Amroth) re-rolls only their dice', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Prince Imrahil', warbands: [{ hero: 'imrahil', opts: [], f: [{ uid: 'w_mt', n: 1 }, { uid: 'knight_da', n: 1 }] }] },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } } });
    // ids: 0 Imrahil, 1 Warrior of Minas Tirith, 2 Knight of Dol Amroth | 3 Orc Captain, 4 Orc Warrior
    await place(page, 1, 0, 0); await place(page, 2, 1.01, 0); await place(page, 4, .505, -.87); await place(page, 0, 3.2, 0);
    const may = await page.evaluate(() => { ENGINE.pairCombats(); const s = ENGINE.bannerFor(ENGINE.G.fights[0], 'good'); return s ? [...s] : null; });
    expect(may).toEqual([2]);
    await dice(page, 1, 1, 4, 6);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; window.__f = ENGINE.openCombat(G.fights[0]); });
    const roll = page.locator('#box button[data-v="go"]');
    if (await roll.isVisible().catch(() => false)) await roll.click();
    await expect.poll(() => page.evaluate(() => !!ENGINE.G.duel)).toBe(true);
    const d = await page.evaluate(() => ENGINE.G.duel.dice.good.map(x => [x.mid, x.v]).sort());
    expect(d).toEqual([[1, 1], [2, 6]]);   // the Knight re-rolled his 1 into a 6; the Warrior of Minas Tirith may not
  });

  test('an ordinary banner still lets any model of the Combat re-roll', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1 }, { uid: 'w_mt', n: 1, opt: 'banner' }] }] },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } } });
    await place(page, 1, 0, 0); await place(page, 4, 0, -1.01); await place(page, 2, 2.5, 0);
    expect(await page.evaluate(() => { ENGINE.pairCombats(); const s = ENGINE.bannerFor(ENGINE.G.fights[0], 'good'); return s ? [...s] : null; })).toEqual([1]);
    await page.evaluate(() => { ENGINE.G.models[2].prone = 1; });   // a banner must be flying
    expect(await page.evaluate(() => ENGINE.bannerFor(ENGINE.G.fights[0], 'good'))).toBe(null);
  });

  test('a fallen Warrior passes his banner to a free friendly Warrior in base contact, who drops his spear and shield', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1, opt: 'banner' }, { uid: 'w_mt', n: 2, opt: 'shsp' }] }] },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] } } });
    // ids: 0 Captain, 1 banner, 2-3 shield and spear | 4 Orc Captain, 5 Orc Warrior
    await place(page, 1, 0, 0); await place(page, 2, 1.01, 0); await place(page, 3, -1.01, 0); await place(page, 5, -1.01, -1.01);
    await page.evaluate(() => ENGINE.kill(ENGINE.G.models[1], 'is slain'));
    const g = await page.evaluate(() => [2, 3].map(i => ENGINE.G.models[i].gear));
    expect(g[0]).toEqual({ banner: 1 });                 // took it up: a Warrior of Minas Tirith with a banner has no spear or shield
    expect(g[1]).toEqual({ shield: 1, spear: 1 });       // the one in combat could not
    expect(await page.evaluate(() => ENGINE.G.log.map(e => e.t || e).join('|'))).toContain('takes up the banner');
  });

  test('no one takes up the banner when no free Warrior is in base contact', async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: {
      good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 1, opt: 'banner' }, { uid: 'w_mt', n: 1, opt: 'shsp' }] }] },
      evil: SMALL_EVIL } });
    await place(page, 1, 0, 0); await place(page, 2, 3, 0);
    await page.evaluate(() => ENGINE.kill(ENGINE.G.models[1], 'is slain'));
    expect(await page.evaluate(() => ENGINE.G.models[2].gear)).toEqual({ shield: 1, spear: 1 });
  });
});
const SMALL_EVIL = { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] };
