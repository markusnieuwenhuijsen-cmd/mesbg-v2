// Fight Phase rules: the Duel roll, tie-breaks, Strikes, backing away and Trapped models, and the wound chart.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');


// models in the default small roster: 0 Captain of Minas Tirith, 1-4 Warriors of Minas Tirith | 5 Orc Captain, 6-9 Orc Warriors
const MT = 1, ORC = 6, ORC_CAP = 5;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }

/* Start the Fight Phase, run the only fight and press "Resolve the Duel" as a player would. */
async function fight(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();          // the choices before the Duel (Shielding, two-handed): keep the defaults
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ({ fights: ENGINE.G.fights.length, log: ENGINE.G.log.slice(0, 8).map(e => e.t || e.text || e) }));
}
const state = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { alive: !!m.alive, w: m.w, x: m.x, z: m.z }; }, id);
const gap = (page, a, b) => page.evaluate(({ a, b }) => ENGINE.edge(ENGINE.G.models[a], ENGINE.G.models[b]), { a, b });

test.beforeEach(async ({ app }) => { await startSmall(app.page); });

test('the highest Duel dice wins and the winner strikes', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC, 21, 9]]);
  await dice(page, 5, 3, 6);                  // Good rolls 5, Evil 3; S3 against the Orc's D4 wounds on a 5+
  await fight(page);
  expect(await diceLeft(page)).toBe(0);
  expect((await state(page, ORC)).alive).toBe(false);
  expect((await state(page, MT)).alive).toBe(true);
  expect(app.errors).toEqual([]);
});

test('the loser backs away 1" and the winner\'s failed Strike does nothing', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC, 21, 9]]);
  await dice(page, 2, 5, 4);                  // Evil wins; S3 against D5 needs a 5+, a 4 fails
  await fight(page);
  expect(await diceLeft(page)).toBe(0);
  expect((await state(page, MT)).alive).toBe(true);
  expect(await gap(page, MT, ORC)).toBeCloseTo(1, 1);
});

test('a tied Duel goes to the higher Fight value', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC, 21, 9]]);
  await dice(page, 4, 4, 6);                  // tie 4-4: Warrior of Minas Tirith F4 beats Orc F3
  const r = await fight(page);
  expect(r.log.join(' ')).toContain('Good wins the Duel (tie, higher Fight (4))');
  expect((await state(page, ORC)).alive).toBe(false);
});

test('a tie with equal Fight and a roll-off of 4+ goes to Good', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC_CAP, 21, 9]]);   // both Fight 4; the Orc Captain has 2 Attacks
  await dice(page, 4, 4, 2, 5, 1);            // tie 4-4, roll-off 5: Good wins; S3 against D6 needs a 6, a 1 fails
  const r = await fight(page);
  expect(r.log.join(' ')).toContain('Good wins the Duel (tie, roll-off 5)');
  expect(await diceLeft(page)).toBe(0);
  expect((await state(page, ORC_CAP)).alive).toBe(true);
});

test('a tie with equal Fight and a roll-off of 1-3 goes to Evil', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC_CAP, 21, 9]]);
  await dice(page, 4, 3, 4, 3, 6);            // tie 4-4, roll-off 3: Evil wins; the first Strike (6) slays the Warrior
  const r = await fight(page);
  expect(r.log.join(' ')).toContain('Evil wins the Duel (tie, roll-off 3)');
  expect(await diceLeft(page)).toBe(0);
  expect((await state(page, MT)).alive).toBe(false);
});

test('a model that cannot back away is Trapped and suffers two Strikes for each Attack', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, -22.79, -22.79], [ORC, -23.5, -23.5]]);   // the Orc stands in a corner of the board, the Warrior across the corner
  await dice(page, 6, 1, 1, 6);               // Good wins; one Attack = two Strikes: the first fails, the second wounds
  await fight(page);
  expect(await diceLeft(page)).toBe(0);
  expect((await state(page, ORC)).alive).toBe(false);
});

// Rules Manual p.52: both To Wound rolls of a Strike against a Trapped model are made against that same model
test('a charging rider with two Attacks slays at most two of the three Orcs he knocks down', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 0, 10]]);
  await page.evaluate(id => { const G = ENGINE.G, m = G.models[id]; m.mount = { key: 'horse', w: 1, alive: 1, F: 0 }; m.st.charged = 1; ENGINE.sizeModel(m); ENGINE.refigure(m);
    [-.9, 0, .9].forEach((a, i) => { const o = G.models[6 + i], d = m.r + o.r + .01; o.x = m.x + Math.sin(a) * d; o.z = m.z - Math.cos(a) * d; }); G.ver++; }, MT);
  await dice(page, 6, 1, 1, 1, 1, 6, 6, 6, 6);   // two Duel dice for the rider, three for the Orcs; then every To Wound roll is a 6
  const strike = page.locator('#box button[data-v="ok"]');
  const done = fight(page);
  await strike.click();                          // the choice of targets: keep the default
  await done;
  expect(await page.evaluate(() => [6, 7, 8].filter(id => !ENGINE.G.models[id].alive).length)).toBe(2);
  expect(await diceLeft(page)).toBe(2);          // the second roll at a slain Orc is not made against another one
  expect(app.errors).toEqual([]);
});

test('fights pair up models in base contact', async ({ app }) => {
  const { page } = app;
  await place(page, [[MT, 21, 10], [ORC, 21, 9], [2, 10, 10], [7, 10, 9]]);
  const f = await page.evaluate(() => { ENGINE.pairCombats(); return ENGINE.G.fights.map(f => [f.good, f.evil]); });
  expect(f).toEqual([[[MT], [ORC]], [[2], [7]]]);
});

test('the wound chart matches the Rules Manual', async ({ app }) => {
  const chart = await app.page.evaluate(() => {
    const out = {};
    for (let s = 1; s <= 10; s++) for (let d = 1; d <= 10; d++) { const n = ENGINE.woundNeed(s, d); out[`${s}/${d}`] = n ? n.join('/') : '-'; }
    return out;
  });
  // Defence minus Strength: -2 or less 3+, -1..0 4+, 1..2 5+, 3..4 6+, 5 6/4+, 6 6/5+, 7 6/6+, more cannot wound
  const expected = k => k <= -2 ? '3' : k <= 0 ? '4' : k <= 2 ? '5' : k <= 4 ? '6' : k === 5 ? '6/4' : k === 6 ? '6/5' : k === 7 ? '6/6' : '-';
  for (let s = 1; s <= 10; s++) for (let d = 1; d <= 10; d++) expect(chart[`${s}/${d}`], `S${s} vs D${d}`).toBe(expected(d - s));
  // a few rows spelled out
  expect([chart['3/3'], chart['3/4'], chart['3/5'], chart['3/6'], chart['3/7'], chart['3/8'], chart['3/9'], chart['3/10'], chart['5/3']]).toEqual(['4', '5', '5', '6', '6', '6/4', '6/5', '6/6', '3']);
});

test('armour and shields add to Defence', async ({ app }) => {
  const d = await app.page.evaluate(() => {
    const G = ENGINE.G, m = G.models[1], base = ENGINE.S(m).d;
    m.gear.shield = 1; const sh = ENGINE.S(m).d; m.gear.shield = 0;
    return { base, sh, orc: ENGINE.S(G.models[6]).d, cap: ENGINE.S(G.models[5]).d };
  });
  expect(d).toEqual({ base: 5, sh: 6, orc: 4, cap: 6 });
});
