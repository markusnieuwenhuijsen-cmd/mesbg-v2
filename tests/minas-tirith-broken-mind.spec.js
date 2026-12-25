// Broken Mind (Denethor, Minas Tirith; TTA text) and the two army bonuses that need him.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const sides = (extra = []) => ({
  good: { key: 'MT', gen: 'Denethor, Steward of Gondor', warbands: [{ hero: 'denethor', opts: [], f: [{ uid: 'fountain_guard', n: 3 }] }, ...extra] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 3 }] }] }
});
// Denethor with a Fountain Guard in base contact, a second one 4" away; the enemy far off
const setUp = (page, extra) => startSmall(page, { sides: sides(extra) }).then(() => page.evaluate(() => {
  const G = ENGINE.G; G.models.forEach((m, i) => { m.x = m.side === 'good' ? -20 : 20; m.z = -20 + i * 3; });
  const d = G.models.find(m => m.uid === 'denethor'), [a, b] = G.models.filter(m => m.uid === 'fountain_guard');
  d.x = 0; d.z = 0; a.x = 1; a.z = 0; b.x = 0; b.z = 5; G.ver++;
}));
const mind = async (page, a, b) => { await dice(page, a, b, ...Array(40).fill(1)); await page.evaluate(() => ENGINE.brokenMind()); };
const den = (page, f) => page.evaluate(src => { const d = ENGINE.G.models.find(m => m.uid === 'denethor'); return new Function('d', 'G', 'ENGINE', 'return ' + src)(d, ENGINE.G, ENGINE); }, f);

test('a passed Intelligence Test changes nothing, a failed one hands him to the enemy without his Might, Will and Fate', async ({ app }) => {
  const { page } = app;
  await setUp(page);
  await mind(page, 3, 2);   // Intelligence 5+
  expect(await den(page, '[d.side, d.M, d.W, d.F]')).toEqual(['good', 2, 3, 1]);
  await mind(page, 2, 2);
  expect(await den(page, '[d.side, ENGINE.armySide(d), d.M, d.W, d.F]')).toEqual(['good', 'good', 0, 0, 0]);
  expect(await den(page, 'd.mad')).toBe('evil');
  expect(await den(page, '[ENGINE.standing("good"), ENGINE.standing("evil"), ENGINE.casualties("good")]')).toEqual([4, 4, 0]);
  await page.evaluate(() => ENGINE.sane(ENGINE.G.models.find(m => m.uid === 'denethor')));
  expect(await den(page, '[d.side, d.mad === undefined, d.M, d.W, d.F]')).toEqual(['good', true, 2, 3, 1]);
});

test('Boromir alive: he passes without a roll. Boromir slain: the next test fails, the one after is rolled', async ({ app }) => {
  const { page } = app;
  await setUp(page, [{ hero: 'boromir_wt', opts: [], f: [] }]);
  await mind(page, 1, 1);
  expect(await den(page, '!!d.mad')).toBe(false); expect(await diceLeft(page)).toBe(42);
  await page.evaluate(() => ENGINE.kill(ENGINE.G.models.find(m => m.uid === 'boromir_wt')));
  await mind(page, 6, 6);
  expect(await den(page, 'd.mad')).toBe('evil'); expect(await diceLeft(page)).toBe(42);
  await den(page, 'ENGINE.sane(d)');
  await mind(page, 6, 6);
  expect(await den(page, '!!d.mad')).toBe(false);
});

test('the enemy Activates him in his own Move Phase and may Charge the men of Minas Tirith; touching a friend does not Engage him', async ({ app }) => {
  const { page } = app;
  await setUp(page); await mind(page, 1, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, d = G.models.find(m => m.uid === 'denethor'), [a, b] = G.models.filter(m => m.uid === 'fountain_guard'), out = {};
    G.phase = 'move'; G.cur = null; out.calm = [ENGINE.engaged(d), ENGINE.engaged(a)];
    G.active = 'good'; out.good = !ENGINE.canActivate(d, true); G.active = 'evil'; out.take = ENGINE.canTake(d); ENGINE.lend(d); out.calm.push(ENGINE.engaged(d), ENGINE.engaged(a)); out.evil = !ENGINE.canActivate(d, true);
    await ENGINE.doCharge(d, b, true); out.after = [!!d.st.charged, ENGINE.engaged(d), ENGINE.engaged(b)];
    return out;
  });
  expect(r).toEqual({ calm: [false, false, false, false], good: false, take: true, evil: true, after: [true, true, true] });
});

test('his own army cannot Charge, shoot or target him with a damaging power', async ({ app }) => {
  const { page } = app;
  await setUp(page, [{ hero: 'faramir', opts: [], f: [] }]); await mind(page, 1, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, d = G.models.find(m => m.uid === 'denethor'), b = G.models.filter(m => m.uid === 'fountain_guard')[1], fa = G.models.find(m => m.uid === 'faramir');
    G.phase = 'move'; G.active = 'good'; G.cur = null; ENGINE.lend(d); fa.x = 0; fa.z = -8; G.ver++;
    await ENGINE.doCharge(b, d, true);
    UNITS.faramir.powers = [['blast', 12, 3], ['transfix', 12, 3]];
    const out = { charged: !!b.st.charged, spot: ENGINE.chargeSpot(b, d), foe: ENGINE.foesOf('good').includes(d), shot: ENGINE.shotInfo(fa, d).err, blast: ENGINE.canTarget(fa, 'blast', d), transfix: ENGINE.canTarget(fa, 'transfix', d) };
    delete UNITS.faramir.powers; return out;
  });
  expect(r).toEqual({ charged: false, spot: null, foe: false, shot: 'Denethor, Steward of Gondor is still a friend (Broken Mind)', blast: 'still a friend (Broken Mind)', transfix: '' });
});

test('he loses a Combat against his own men: nobody strikes him; against them he does strike when he wins', async ({ app }) => {
  const { page } = app, lost = [];
  for (const denWins of [false, true]) {
    await setUp(page); await mind(page, 1, 1);
    // Duel: the Guard rolls first (Good), then Denethor's two dice; every Strike then rolls a 6
    await dice(page, ...(denWins ? [1, 6, 6] : [6, 1, 1]), ...Array(40).fill(6));
    await page.evaluate(() => {
      const G = ENGINE.G, d = G.models.find(m => m.uid === 'denethor'), b = G.models.filter(m => m.uid === 'fountain_guard')[1];
      b.x = 0; b.z = 1; G.models.filter(m => m.uid === 'fountain_guard')[0].x = -30; b.w = b.wMax = 9; ENGINE.lend(d); d.st.charged = 1; G.ver++; G.phase = 'fight'; ENGINE.pairCombats(); window.__done = false;
      ENGINE.openCombat(G.fights.find(f => f.evil.includes(d.id))).then(() => { window.__done = true; });
    });
    for (let i = 0; i < 80 && !(await page.evaluate(() => window.__done)); i++) { const go = page.locator('#duelGo'), b = page.locator('#box button').first(); if (await go.isVisible().catch(() => false)) await go.click().catch(() => {}); else if (await b.isVisible().catch(() => false)) await b.click().catch(() => {}); await page.waitForTimeout(100); }
    lost.push(await den(page, '[2 - d.w, 9 - G.models.filter(m => m.uid === "fountain_guard")[1].w > 0]'));
  }
  expect(lost).toEqual([[0, false], [0, true]]);
});

test('slain while the enemy controls him, he is a casualty of Minas Tirith', async ({ app }) => {
  const { page } = app;
  await setUp(page); await mind(page, 1, 1);
  await den(page, 'ENGINE.kill(d)');
  expect(await den(page, '[d.side, d.alive, ENGINE.casualties("good"), ENGINE.casualties("evil")]')).toEqual(['good', 0, 1, 0]);
});

test('Faramir does his lord\'s will: no Courage Tests, and he must Charge', async ({ app }) => {
  const { page } = app;
  await setUp(page, [{ hero: 'faramir', opts: [], f: [] }]);
  const r = await page.evaluate(() => {
    const G = ENGINE.G, fa = G.models.find(m => m.uid === 'faramir'), o = G.models.find(m => m.uid === 'orc_w'); fa.x = 10; fa.z = 10; o.x = 10; o.z = 6; G.ver++; G.phase = 'move'; G.active = 'good';
    const ask = () => [ENGINE.courageAuto(fa, 'terror'), (ENGINE.berserkTarget(fa) || {}).id === o.id]; const a = ask(); ENGINE.kill(G.models.find(m => m.uid === 'denethor')); return [a, ask()];
  });
  expect(r).toEqual([['His lord’s will', true], ['', false]]);
});

test('Denethor must be the General, and only he may lead the Guard of the Fountain Court', async ({ app }) => {
  const r = await app.page.evaluate(() => { const c = WTB.check('good', { good: [{ hero: 'boromir_wt', opts: [], f: [] }, { hero: 'denethor', opts: [], f: [{ uid: 'fountain_guard', opt: '', n: 2 }] }] }, { good: 'MT' }, 500); return [c.gen, c.err]; });
  expect(r).toEqual(['Denethor, Steward of Gondor', []]);
});

for (const seed of [11, 12, 13]) test(`NPC games with a Denethor who always fails run to the end (${seed})`, async ({ app }) => {
  test.setTimeout(180000);
  const { page, errors } = app, { seedNpc } = require('./helpers');
  await seedNpc(page, seed);
  const r = await page.evaluate(() => new Promise((res, rej) => {
    UNITS.denethor.stats[8] = 13; let lent = 0;
    const t = setTimeout(() => rej(new Error('stuck in ' + ENGINE.G.phase)), 170000), iv = setInterval(() => { if (ENGINE.G && ENGINE.G.models.some(m => m.mad)) lent++; }, 5);
    window.startGame({ limit: 500, scenario: 'domination', maxTurns: 4, ctrl: { good: 'ai', evil: 'ai' }, sides: {
      good: { key: 'MT', gen: 'Denethor, Steward of Gondor', warbands: [{ hero: 'denethor', opts: [], f: [{ uid: 'fountain_guard', n: 5 }, { uid: 'citadel_guard', n: 3 }] }, { hero: 'faramir', opts: ['horse'], f: [{ uid: 'knight_mt', n: 4 }] }] },
      evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: WTB.preset('WH').slice(0, 2) } } },
      { fast: true, training: true, onOver: o => { clearTimeout(t); clearInterval(iv); res({ win: o.win, lent, left: ENGINE.G.models.filter(m => m.lent || m.mad).length }); } });
  }));
  expect(r.lent).toBeGreaterThan(0); expect(r.left).toBe(0); expect(errors).toEqual([]);
});

test('the eyes of the White Tower: once per game Denethor wins the roll for Priority', async ({ app }) => {
  const { page } = app;
  await setUp(page);
  const turn = async use => {
    await dice(page, 1, 6, ...Array(40).fill(6));   // Good rolls 1 and Evil 6: Evil would win
    await page.evaluate(() => { window.__p = ENGINE.newTurn(); });
    const eyes = page.locator('#box', { hasText: 'eyes of the White Tower' }), shown = await eyes.waitFor({ timeout: 1500 }).then(() => true, () => false);
    if (shown) await page.locator(`#box [data-v="${use}"]`).click();
    await page.locator('#box', { hasText: 'Priority – turn' }).waitFor();
    const chooser = await page.evaluate(() => ENGINE.G.chooser); await page.locator('#box .seal').click(); await page.waitForFunction(() => ENGINE.G.phase === 'move');
    if (await page.locator('#box button[data-v="ok"]').isVisible().catch(() => false)) await page.locator('#box button[data-v="ok"]').click();
    return [shown, chooser];
  };
  expect(await turn('n')).toEqual([true, 'evil']);
  expect(await turn('y')).toEqual([true, 'good']);
  expect(await turn('y')).toEqual([false, 'evil']);
});

test('he stays a model of Minas Tirith: the enemy may Charge him, and his own army may not Charge or Activate him', async ({ app }) => {
  const { page } = app;
  await setUp(page); await mind(page, 1, 1);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, d = G.models.find(m => m.uid === 'denethor'), o = G.models.find(m => m.uid === 'orc_w'), out = {};
    o.x = 0; o.z = -4; G.ver++; G.phase = 'move'; G.cur = null; G.active = 'good'; out.good = [ENGINE.foesOf('good').includes(d), ENGINE.canActivate(d, true)];
    G.active = 'evil'; out.foe = ENGINE.foesOf('evil').includes(d); await ENGINE.doCharge(o, d, true);
    out.fight = [!!o.st.charged, ENGINE.engaged(d), d.side, ENGINE.canTake(d)]; return out;
  });
  expect(r).toEqual({ good: [false, 'the enemy controls him this turn (Broken Mind)'], foe: true, fight: [true, true, 'good', false] });
});

test('the enemy player takes him with a button; a Move without a Charge puts him back on his own side', async ({ app }) => {
  const { page } = app;
  await setUp(page); await mind(page, 1, 1);
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'move'; G.active = 'evil'; G.cur = null; G.mv = { sub: 'normal', queue: [], hero: null }; ENGINE.select(G.models.find(m => m.uid === 'denethor').id); });
  await page.locator('#card [data-act="madden"]').dispatchEvent('click');
  expect(await den(page, '[d.side, d.lent]')).toEqual(['evil', 'good']);
  await page.evaluate(async () => { const d = ENGINE.G.models.find(m => m.uid === 'denethor'); await ENGINE.doMove(d, d.x - 3, d.z, true); ENGINE.finishActivation(d); });
  expect(await den(page, '[d.side, d.lent === undefined, d.mad, d.x < -2, d.st.act]')).toEqual(['good', true, 'evil', true, 2]);
});
