// Wargear and rules that several Dwarf armies share (Tabletop Admiral): the Mattock, The Oakenshield, Grasper & Keeper, the Ring of Durin,
// Longbeard, and Mountain Dwellers in rubble. The gear is put on models of open armies, so these tests do not depend on a Dwarf army.
const { test, expect, startSmall, dice, diceLeft, put } = require('./helpers');

/* one Warrior of Minas Tirith (and a friend) against Orcs, in the Fight Phase */
async function fight(page, { gear = {}, friend = 0, foes = 1, hero = 0, rolls = [] } = {}) {
  await startSmall(page);
  const w = await put(page, { side: 'good', uid: hero ? 'cap_mt' : 'w_mt' }, 21, 10);
  const o = await put(page, { side: 'evil', uid: 'orc_w' }, 21, 9);
  const o2 = foes > 1 ? await put(page, { side: 'evil', uid: 'orc_w', n: 1 }, 21.72, 9.35) : null;
  const w2 = friend ? await put(page, { side: 'good', uid: 'w_mt', n: 1 }, 21.72, 9.35) : null;
  await page.evaluate(({ w, gear, rolls }) => {
    const G = ENGINE.G; for (const m of G.models) { m.gear.shield = 0; m.gear.lightShield = 0; m.gear.spear = 0; }
    Object.assign(G.models[w].gear, gear);
    window.__wounds = []; window.WT_TEST_DICE = rolls; G.phase = 'fight'; G.ver++; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]);
  }, { w, gear, rolls });
  return { w, w2, o, o2 };
}
const go = page => page.locator('#box button[data-v="go"]').click();
const closed = page => page.waitForFunction(() => ENGINE.G.fights[0].done);

test('Mattock: the winner knocks an enemy down instead of striking, and the friend’s Strikes are doubled', async ({ app }) => {
  const { page, errors } = app;
  // Duel; Mattock: 4+3 against 3+3; then two To Wound rolls of the friend for his one Attack
  const id = await fight(page, { gear: { mattock: 1, twoH: 1 }, friend: 1, rolls: [6, 5, 1, 4, 3, 1, 1] });
  await page.locator('#duelGo').click();
  await expect(page.locator('#box h3')).toHaveText('Mattock');
  await page.locator(`#box button[data-v="${id.w}-${id.o}"]`).click();
  await closed(page);
  const r = await page.evaluate(id => ({ prone: ENGINE.G.models[id.o].prone, src: window.__wounds.map(w => w.src) }), id);
  expect(r.prone).toBe(1);
  expect(r.src).toEqual([id.w2, id.w2]);   // only the friend struck, twice
  expect(await diceLeft(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('Mattock: a lower total leaves the enemy standing, and the bearer has given up his Strikes', async ({ app }) => {
  const { page } = app;
  const id = await fight(page, { gear: { mattock: 1, twoH: 1 }, rolls: [6, 1, 2, 5] });
  await page.locator('#duelGo').click();
  await page.locator(`#box button[data-v="${id.w}-${id.o}"]`).click();
  await closed(page);
  expect(await page.evaluate(id => [ENGINE.G.models[id.o].prone, ENGINE.G.models[id.o].alive, window.__wounds.length], id)).toEqual([0, 1, 0]);
});

test('Mattock: the bearer may also just strike, two-handed with +1 To Wound', async ({ app }) => {
  const { page } = app;
  await fight(page, { gear: { mattock: 1, twoH: 1 }, rolls: [6, 1, 4] });
  await page.locator('#duelGo').click();
  await page.locator('#box button[data-v="n"]').click();
  await closed(page);
  expect(await page.evaluate(() => window.__wounds.map(w => w.mod))).toEqual([1]);
});

test('Mattock: the NPC uses it for the friends who strike after it, and never alone', async ({ app }) => {
  const { page } = app;
  await fight(page, { friend: 1 });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, g = G.models.filter(m => m.uid === 'w_mt'), o = G.models.find(m => m.uid === 'orc_w'), cap = G.models.find(m => m.uid === 'cap_mt'), none = new Set();
    return { alone: AI.mattock([g[0]], [o], [g[0]], none), withCap: !!AI.mattock([g[0]], [o], [g[0], cap, g[1], g[2]], none), down: AI.mattock([g[0]], [o], [g[0], cap, g[1], g[2]], new Set([o.id])) };
  });
  expect(r).toEqual({ alone: null, withCap: true, down: null });
});

test('The Oakenshield: after shielding and winning, one Strength 4 hit on an enemy of choice', async ({ app }) => {
  const { page, errors } = app;
  const id = await fight(page, { gear: { shield: 1, oakenshield: 1 }, foes: 2, hero: 1 });
  await dice(page, 6, 5, 4, 3, 1, 1, 6);
  await page.locator('input[name="shield_good"]').check(); await go(page);
  await page.locator('#duelGo').click();
  await expect(page.locator('#box h3')).toHaveText('The Oakenshield');
  await page.locator(`#box button[data-v="${id.o2}"]`).click();
  await closed(page);
  expect(await page.evaluate(() => window.__wounds.map(w => [w.str, w.tgt, w.mod]))).toEqual([[4, id.o2, 0]]);
  expect(await page.evaluate(id => [ENGINE.G.models[id.o].alive, ENGINE.G.models[id.o2].alive], id)).toEqual([1, 0]);
  expect(errors).toEqual([]);
});

test('Grasper & Keeper: +1 Attack, not in a Combat fought two-handed; a natural 6 deals 2 Wounds, unless Fate prevents it', async ({ app }) => {
  const { page } = app;
  await fight(page, { gear: { grasper: 1 }, hero: 1 });
  expect(await page.evaluate(() => { const c = ENGINE.G.models.find(m => m.uid === 'cap_mt'); return ENGINE.S(c).a; })).toBe(3);   // the Captain has 2
  const hit = async (rolls, fate) => {
    await dice(page, ...rolls);
    return page.evaluate(async fate => {
      const G = ENGINE.G, c = G.models.find(m => m.uid === 'cap_mt'), t = G.models.find(m => m.uid === 'orc_cap'); t.w = 2; t.F = fate; t.M = 0; t.alive = 1;
      await ENGINE.woundRoll({ src: c, str: 4, tgt: t, strike: 1, grasper: 1, noMight: 1, groups: [], label: 'x' }); return t.w;
    }, fate);
  };
  expect(await hit([6], 0)).toBe(0);
  expect(await hit([5], 0)).toBe(1);
  expect(await hit([6, 5], 1)).toBe(2);   // Fate prevents the Wound, so there is no second one
  expect(await hit([6, 2], 1)).toBe(0);
});

test.describe('after the Priority roll', () => {
  const start = (page, set) => page.evaluate(set => { const c = ENGINE.G.models.find(m => m.uid === 'cap_mt'); if (set.ring) c.gear.ringDurin = 1; if (set.balin) { UNITS.cap_mt.flags = Object.assign({}, UNITS.cap_mt.flags, { longbeard: 1 }); c.W = 1; } c.x = 0; c.z = 10; ENGINE.G.turn = 1; ENGINE.G.chooser = 'evil'; newTurn(); }, set);
  test('the Ring of Durin re-rolls the bearer’s own dice, once per game', async ({ app }) => {
    const { page } = app;
    await startSmall(page); await dice(page, 2, 5, 6); await start(page, { ring: 1 });
    await expect(page.locator('#box h3')).toHaveText('Re-roll the Priority roll?');
    await page.locator('#box button[data-v="ring"]').click();
    await expect(page.locator('#box h3')).toContainText('Priority – turn 2');
    expect(await page.evaluate(() => [ENGINE.G.chooser, ENGINE.G.sides.good.durinRing])).toEqual(['good', 1]);
    await dice(page, 2, 5);
    expect(await page.evaluate(() => ENGINE.rerollPriority(2, 5, null))).toEqual({ g: 2, e: 5 });   // used up: no question, no dice
    expect(await diceLeft(page)).toBe(2);
  });
  test('Longbeard costs Balin a Will point, and nobody is asked when his side is ahead', async ({ app }) => {
    const { page } = app;
    await startSmall(page); await dice(page, 1, 4, 5); await start(page, { balin: 1 });
    await page.locator('#box button[data-v="balin"]').click();
    await expect(page.locator('#box h3')).toContainText('Priority – turn 2');
    expect(await page.evaluate(() => [ENGINE.G.chooser, ENGINE.G.models.find(m => m.uid === 'cap_mt').W])).toEqual(['good', 0]);
    expect(await page.evaluate(() => { ENGINE.G.models.find(m => m.uid === 'cap_mt').W = 1; return ENGINE.rerollPriority(5, 4, null); })).toEqual({ g: 5, e: 4 });
  });
});

test('Mountain Dwellers cross rubble as open ground; others do not, and it does not help in a wood', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { map: 'ruins', sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] }, evil: { key: 'MO', gen: 'Moria Goblin Captain', warbands: [{ hero: 'gob_cap', opts: [], f: [{ uid: 'gob_w', n: 2, opt: 'sh' }] }] } } });
  const r = await page.evaluate(() => {
    const [w, g] = ['w_mt', 'gob_w'].map(u => ENGINE.G.models.find(m => m.uid === u)), a = ENGINE.AREAS.find(a => a.kind === 'rubble'), wood = ENGINE.AREAS.find(a => a.kind === 'wood');
    return { man: ENGINE.costMul(w, a.x, a.z), goblin: ENGINE.costMul(g, a.x, a.z), wood: wood ? ENGINE.costMul(g, wood.x, wood.z) : 2 };
  });
  expect(r).toEqual({ man: 2, goblin: 1, wood: 2 });
});
