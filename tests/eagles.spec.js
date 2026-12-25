// The Eagles as Tabletop Admiral lists them: units, the composition rule and the two army rules. Dice are fixed in each test.
const { test, expect, startSmall } = require('./helpers');

const sides = {
  good: { key: 'EG', gen: 'Gwaihir', warbands: [{ hero: 'gwaihir', opts: [], f: [{ uid: 'great_eagle', opt: '', n: 1 }, { uid: 'fledgeling', opt: '', n: 1 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

test('profiles, points and the limit on Fledgelings', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const u = k => [UNITS[k].pts, UNITS[k].stats.join(), UNITS[k].base, UNITS[k].rules.join()].join('|'), errs = (a, b) => WTB.check('good', { good: [{ hero: 'gwaihir', opts: [], f: [{ uid: 'great_eagle', opt: '', n: a }, { uid: 'fledgeling', opt: '', n: b }] }] }, { good: 'EG' }, 900).err.length;
    return { gwaihir: u('gwaihir'), great: u('great_eagle'), fledge: u('fledgeling'), tier: ARMY.EG.heroes.gwaihir, ok: errs(2, 2), many: errs(1, 2) };
  });
  expect(r).toEqual({
    gwaihir: '200|12,8,4,6,8,3,3,3,3|60|Dominant (4),Fly,Large Target,Monstrous Charge,Terror,The Windlord',
    great: '100|12,7,4,6,8,2,3,4,4|60|Dominant (3),Fly,Large Target,Monstrous Charge,Terror',
    fledge: '75|12,6,4,5,7,2,3,5,5|60|Dominant (2),Fly,Large Target,Monstrous Charge,Terror',
    tier: 'legend', ok: 0, many: 1
  });
});

test('“The Eagles are Coming!”: +1 Strength on a turn in which they Charge, only in this army', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, all = () => ['gwaihir', 'great_eagle', 'fledgeling'].map(u => ENGINE.S(G.models.find(m => m.uid === u)).s), out = [all()];
    G.models.forEach(m => { m.st.charged = 1; }); out.push(all(), ENGINE.S(G.models.find(m => m.uid === 'orc_w')).s);
    G.sides.good.key = 'MOTW'; out.push(all()); G.sides.good.key = 'EG'; return out;
  });
  expect(r).toEqual([[6, 6, 5], [7, 7, 6], 3, [6, 6, 5]]);
});

test('Piercing Cry: enemies within 6" cannot Charge this turn, others and the next turn are free', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides });
  const ids = await page.evaluate(() => {
    const G = ENGINE.G, orcs = G.models.filter(m => m.uid === 'orc_w'), g = G.models.find(m => m.uid === 'gwaihir');
    G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; });
    g.x = 0; g.z = 15; orcs[0].x = 0; orcs[0].z = 15 - g.r - orcs[0].r - 4; orcs[1].x = 0; orcs[1].z = 15 - g.r - orcs[1].r - 7;
    G.phase = 'move'; G.active = G.priority = 'evil'; G.ver++; return [orcs[0].id, orcs[1].id, g.id];
  });
  const p = page.evaluate(() => ENGINE.piercingCry()); await page.locator('#box [data-v="y"]').click(); await p;
  const r = await page.evaluate(async ([near, far, g]) => {
    const G = ENGINE.G, cry = [near, far].map(i => G.models[i].noCharge === G.turn), before = [G.models[near].x, G.models[near].z];
    await ENGINE.doCharge(G.models[near], G.models[g], true);
    const stayed = G.models[near].x === before[0] && G.models[near].z === before[1] && !G.models[near].st.charged;
    G.turn++; return { cry, stayed, next: G.models[near].noCharge === G.turn, used: !!G.sides.good.cry };
  }, ids);
  expect(r).toEqual({ cry: [true, false], stayed: true, next: false, used: true });
  await page.evaluate(() => ENGINE.piercingCry());   // once per game: no second question
});
