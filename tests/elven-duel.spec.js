// Elven weapons (Rules Manual p.107): when a Duel is tied, a Good model with an Elven weapon wins the roll-off on a 3+,
// an Evil model with one on a 1-4. If both sides have an Elven weapon, neither gains the benefit.
const { test, expect, startSmall, put, dice } = require('./helpers');

const SIDES = {
  good: { key: 'LL', gen: 'Haldir', warbands: [{ hero: 'haldir', opts: [], f: [{ uid: 'gal_w', n: 1 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 1 }] }] }
};

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

/* Both Fight 4 (set for these tests only: the Galadhrim Warrior and the Orc Warrior), in base contact, one Attack each. */
async function fightTied(page, { goodElven = true, evilElven = false } = {}) {
  const good = await put(page, { side: 'good', uid: 'gal_w', n: 0 }, 21, 10);
  const evil = await put(page, { side: 'evil', uid: 'orc_w', n: 0 }, 21, 9);
  await page.evaluate(({ goodElven, evilElven }) => {
    UNITS.gal_w.stats[1] = 4; UNITS.orc_w.stats[1] = 4;
    UNITS.gal_w.melee.elven = goodElven ? 1 : 0;
    UNITS.orc_w.melee.elven = evilElven ? 1 : 0;
    const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]);
  }, { goodElven, evilElven });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e).join(' | '));
}

test('a tied Duel: a Good Elven weapon wins the roll-off on a 3+', async ({ app }) => {
  const { page } = app;
  await dice(page, 4, 4, 3);                       // tie 4-4, roll-off 3: Good wins with the Elven weapon
  const log = await fightTied(page);
  expect(log).toContain('Good wins the Duel (tie, Elven weapon: rolled 3)');
  expect(app.errors).toEqual([]);
});

test('a tied Duel: a Good Elven weapon does not win the roll-off on a 2', async ({ app }) => {
  const { page } = app;
  await dice(page, 4, 4, 2);                       // roll-off 2: Evil wins, the Elven weapon is no help
  const log = await fightTied(page);
  expect(log).toContain('Evil wins the Duel (tie, Elven weapon: rolled 2)');
  expect(app.errors).toEqual([]);
});

test('a tied Duel: an Evil Elven weapon wins the roll-off on a 4', async ({ app }) => {
  const { page } = app;
  await dice(page, 4, 4, 4);                       // roll-off 4: Evil with an Elven weapon wins on 1-4
  const log = await fightTied(page, { goodElven: false, evilElven: true });
  expect(log).toContain('Evil wins the Duel (tie, Elven weapon: rolled 4)');
  expect(app.errors).toEqual([]);
});

test('a tied Duel with an Elven weapon on both sides: neither gains, the roll-off is 4+ for Good', async ({ app }) => {
  const { page } = app;
  await dice(page, 4, 4, 4);                       // both Elven: roll-off 4 goes to Good, as with no Elven weapon
  const log = await fightTied(page, { goodElven: true, evilElven: true });
  expect(log).toContain('Good wins the Duel (tie, roll-off 4)');
  expect(app.errors).toEqual([]);
});
