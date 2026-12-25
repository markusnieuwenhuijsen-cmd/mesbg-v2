// Minas Tirith: wargear and Hero rules against the Tabletop Admiral profiles, played through the real game code.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const sides = (warbands, orcs = 3) => ({
  good: { key: 'MT', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [] }, ...warbands] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: orcs }] }] }
});
// everybody far apart, then the named models where the test wants them; no Fate and no Might, so no prompts
const place = (page, spots) => page.evaluate(spots => {
  const G = ENGINE.G, seen = {};
  G.models.forEach((m, i) => { m.x = (m.side === 'good' ? -20 : 20); m.z = -20 + i * 3; m.M = m.F = m.W = 0; m.freeM = m.freeF = m.freeW = 0; });
  for (const [uid, x, z] of spots) { const n = seen[uid] = (seen[uid] || 0) + 1, m = G.models.filter(o => o.uid === uid)[n - 1]; m.x = x; m.z = z; }
  G.ver++;
}, spots);
async function fight(page, uid, clicks = []) {
  await page.evaluate(uid => {
    const G = ENGINE.G, m = G.models.find(o => o.uid === uid); G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__done = false; window.__wounds = [];
    ENGINE.openCombat(G.fights.find(f => f.good.includes(m.id))).then(() => { window.__done = true; });
  }, uid);
  for (let i = 0; i < 100 && !(await page.evaluate(() => window.__done)); i++) {
    const two = page.locator('#box input[name^="two"]'); if (clicks.includes('two') && await two.first().isVisible().catch(() => false)) await two.first().check().catch(() => {});
    const go = page.locator('#duelGo'), b = page.locator('#box button').first();
    if (await go.isVisible().catch(() => false)) await go.click().catch(() => {}); else if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    await page.waitForTimeout(100);
  }
  expect(await page.evaluate(() => window.__done)).toBe(true);
}
const logged = (page, t) => page.evaluate(t => ENGINE.G.log.some(e => e.t.includes(t)), t);

test('every hero and warrior carries the wargear of his Tabletop Admiral profile', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([
    { hero: 'faramir', opts: [], f: [{ uid: 'knight_mt', n: 1 }, { uid: 'knight_mt', opt: 'banner', n: 1 }, { uid: 'fountain_guard', n: 1 }] },
    { hero: 'boromir_wt', opts: [], f: [] }, { hero: 'ingold', opts: [], f: [] }, { hero: 'cirion', opts: [], f: [] }, { hero: 'hurin', opts: [], f: [] }, { hero: 'knight_wt', opts: [], f: [] }, { hero: 'beregond', opts: [], f: [] }]) });
  const r = await page.evaluate(() => {
    const g = u => ENGINE.G.models.filter(m => m.uid === u), k = g('knight_mt');
    return { faramir: g('faramir')[0].gear.missile, fFlags: ['resistMagic', 'sharpshooter', 'woodland'].every(f => ENGINE.flag(g('faramir')[0], f)),
      lance: k.map(m => !!m.gear.lance), def: k.map(m => ENGINE.S(m).d), spear: !!g('fountain_guard')[0].gear.spear, horn: !!g('boromir_wt')[0].gear.horn,
      shields: ['ingold', 'cirion'].map(u => !!UNITS[u].shieldBase), wall: !!ENGINE.flag(g('ingold')[0], 'shieldwall'), hah: ['hurin', 'knight_wt'].map(u => ENGINE.mType(g(u)[0])),
      beregond: g('beregond')[0].gear.missile, legacy: ['cirion', 'knight_wt'].map(u => UNITS[u].legacy), leaders: ['boromir_wt', 'faramir', 'irolas'].map(u => UNITS[u].flags.leaderCitadel) };
  });
  expect(r).toEqual({ faramir: 'bow', fFlags: true, lance: [true, false], def: [6, 5], spear: true, horn: true, shields: [true, true], wall: true, hah: ['hah', 'hah'], beregond: 'longbow', legacy: [1, 1], leaders: [1, 1, 1] });
});

test('Faramir gives up his bow for a shield or for heavy armour', async ({ app }) => {
  const { page } = app;
  for (const [opts, d] of [[['shield_without_bow'], 6], [['exchange_armour_and_bow_for_heavy_armour'], 6], [['shield_without_bow', 'exchange_armour_and_bow_for_heavy_armour'], 7]]) {
    await startSmall(page, { sides: sides([{ hero: 'faramir', opts, f: [] }]) });
    expect(await page.evaluate(() => { const m = ENGINE.G.models.find(o => o.uid === 'faramir'); return [m.gear.missile || null, ENGINE.S(m).d]; }), opts.join()).toEqual([null, d]);
  }
});

test('Faramir\'s Charge: Knights within 6" are Fearless and get +1 Fight only when they Charge', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([{ hero: 'faramir', opts: ['horse'], f: [{ uid: 'knight_mt', n: 2 }] }]) });
  await place(page, [['faramir', 0, 10], ['knight_mt', 3, 10], ['knight_mt', 15, 10], ['orc_w', 0, 5]]);
  const r = await page.evaluate(async () => {
    const G = ENGINE.G, fa = G.models.find(m => m.uid === 'faramir'), [near, far] = G.models.filter(m => m.uid === 'knight_mt'), o = G.models.find(m => m.uid === 'orc_w');
    G.phase = 'move'; G.active = 'good'; const f0 = ENGINE.S(near).f;
    await ENGINE.doCharge(fa, o, true);
    const still = ENGINE.S(near).f; near.st.charged = far.st.charged = 1;
    return { charged: !!fa.st.charged, still: still - f0, near: ENGINE.S(near).f - f0, far: ENGINE.S(far).f - f0, fearless: [near, far].map(m => !!ENGINE.courageAuto(m, 'terror')) };
  });
  expect(r).toEqual({ charged: true, still: 0, near: 1, far: 0, fearless: [true, false] });
});

test('Faramir\'s Quality: once his army is Broken a Heroic Resolve is free, even without Might', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([{ hero: 'faramir', opts: [], f: [] }]) });
  const r = await page.evaluate(() => { const G = ENGINE.G, m = G.models.find(o => o.uid === 'faramir'); m.M = m.freeM = 0; const ask = () => [ENGINE.heroicCost(m, 'Heroic Resolve'), ENGINE.canDeclare(m, 'Heroic Resolve', 'move'), ENGINE.canDeclare(m, 'Heroic Move', 'move')]; const a = ask(); G.sides.good.broken = 1; return [a, ask()]; });
  expect(r).toEqual([[1, false, false], [0, true, false]]);
});

test('Faramir\'s Quality: in a real Combat his failed To Wound rolls are re-rolled only when his army is Broken', async ({ app }) => {
  const { page } = app, used = [];
  for (const broken of [0, 1]) {
    await startSmall(page, { sides: sides([{ hero: 'faramir', opts: [], f: [] }]) });
    await place(page, [['faramir', 0, 10], ['orc_w', 0, 9]]);
    await page.evaluate(b => { ENGINE.G.sides.good.broken = b; ENGINE.G.models.find(m => m.uid === 'orc_w').w = 50; }, broken);
    await dice(page, 6, 6, 6, 1, ...Array(30).fill(1));   // Faramir's three Duel dice, the Orc's one, then only failed Strikes
    await fight(page, 'faramir'); used.push(34 - await diceLeft(page));
  }
  expect(used).toEqual([7, 10]);   // 4 Duel dice and 3 Strikes; Broken: each failed Strike once more
});

test('Horn of Gondor: outnumbered, Boromir wins without a Duel Roll when the enemy fails the Courage Test', async ({ app }) => {
  const { page } = app;
  for (const [roll, wins] of [[1, true], [6, false]]) {
    await startSmall(page, { sides: sides([{ hero: 'boromir_wt', opts: [], f: [] }]) });
    await place(page, [['boromir_wt', 0, 10], ['orc_w', 0, 9], ['orc_w', 0, 11]]);
    await dice(page, roll, roll, ...Array(40).fill(1));
    await fight(page, 'boromir_wt');
    expect(await logged(page, 'blows the Horn of Gondor')).toBe(true);
    expect(await logged(page, 'without a Duel Roll')).toBe(wins);
  }
});

test('Horn of Gondor: not offered when Boromir is not outnumbered', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([{ hero: 'boromir_wt', opts: [], f: [] }]) });
  await place(page, [['boromir_wt', 0, 10], ['orc_w', 0, 9]]);
  await dice(page, ...Array(40).fill(1));
  await fight(page, 'boromir_wt');
  expect(await logged(page, 'Horn of Gondor')).toBe(false);
});

test('White Sword of Gondor: two-handed, each Wound becomes two; one-handed it does not', async ({ app }) => {
  const { page } = app, lost = [];
  for (const clicks of [['two'], []]) {
    await startSmall(page, { sides: sides([{ hero: 'knight_wt', opts: [], f: [] }]) });
    await place(page, [['knight_wt', 0, 10], ['orc_w', 0, 9]]);
    await page.evaluate(() => { const o = ENGINE.G.models.find(m => m.uid === 'orc_w'); o.w = o.wMax = 50; });
    await dice(page, 6, 6, 1, ...Array(20).fill(6));   // he wins, and both Strikes wound
    await fight(page, 'knight_wt', clicks);
    lost.push(await page.evaluate(() => 50 - ENGINE.G.models.find(m => m.uid === 'orc_w').w));
  }
  expect(lost).toEqual([4, 2]);
});
