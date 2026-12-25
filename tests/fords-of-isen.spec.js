// Fords of Isen as Tabletop Admiral lists it: units, options, limits and the three army rules. Dice are fixed in each test.
const { test, expect, startSmall, dice } = require('./helpers');

const wb = (h, opts = [], f = []) => ({ hero: h, opts, f });
const sides = good => ({
  good: { key: 'FI', gen: 'Théodred, Prince of Rohan', warbands: good },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
});
const clear = page => page.evaluate(() => { ENGINE.G.models.forEach((m, i) => { m.x = -21 + (i % 12) * 3; m.z = m.side === 'good' ? 44 : -44; }); ENGINE.G.ver++; });

test('units, Heroic tiers and options', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const o = {};
    for (const k of Object.keys(ARMY.FI.heroes).concat(ARMY.FI.warriors)) o[k] = [UNITS[k].pts, ARMY.FI.heroes[k] || '', UNITS[k].opts.filter(x => !x.onlyIn || x.onlyIn.includes('FI')).filter(x => !x.withHero).map(x => x.pts).sort((a, b) => a - b).join()].join('|');
    return o;
  });
  expect(r).toEqual({
    theodred: '85|valour|5,20', elfhelm: '60|fortitude|20', grimbold: '65|fortitude|', cap_rohan: '45|fortitude|5,5,20', king_huntsman: '55|minor|',
    w_rohan: '6||1,1,3,25,28', rider_rohan: '14||2,25', rohan_outrider: '8||5', rohan_guard: '11||2,5,7'
  });
});

test('Théodred is compulsory and the General; half of the warriors may carry throwing spears; Riders count as bows', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const c = (h, f, key = 'FI') => WTB.check('good', { good: [{ hero: h, opts: h === 'theodred' ? ['sh'] : [], f }] }, { good: key }, 500);
    const spears = n => [{ uid: 'w_rohan', opt: 'shts', n }, { uid: 'w_rohan', opt: 'sh', n: 10 - n }];
    return {
      without: c('elfhelm', []).err.length, gen: WTB.check('good', { good: [{ hero: 'elfhelm', opts: [], f: [] }, { hero: 'theodred', opts: ['sh'], f: [] }] }, { good: 'FI' }, 500).gen,
      bare: WTB.check('good', { good: [{ hero: 'theodred', opts: [], f: [] }] }, { good: 'FI' }, 500).err.length,
      five: c('theodred', spears(5)).err.length, six: c('theodred', spears(6)).err.length, rohan: c('theodred', spears(5), 'KR').err.length,
      riders: c('theodred', [{ uid: 'rider_rohan', opt: '', n: 3 }]).bows, riderSpears: c('theodred', [{ uid: 'rider_rohan', opt: 'ts', n: 3 }]).throws
    };
  });
  expect(r).toEqual({ without: 1, gen: 'Théodred, Prince of Rohan', bare: 1, five: 0, six: 1, rohan: 1, riders: 3, riderSpears: 3 });
});

test('Protect the Prince and Resolute Rohirrim', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { sides: sides([wb('theodred', [], [{ uid: 'w_rohan', opt: 'sh', n: 1 }])]) });
  const look = () => page.evaluate(() => { const w = ENGINE.G.models.find(m => m.uid === 'w_rohan'); return [ENGINE.courageAuto(w, 'broken'), ENGINE.dominance(w)]; });
  expect(await look()).toEqual(['Protect the Prince', 1]);
  await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; ENGINE.kill(ENGINE.G.models.find(m => m.uid === 'theodred')); });
  expect(await look()).toEqual(['', 2]);
});

/* Théodred and a Warrior against one orc that wins; Elfhelm stands near or far. Who is slain or wounded? */
const strikes = async (page, elfhelmZ) => {
  await clear(page);
  return page.evaluate(async z => {
    const G = ENGINE.G, g = u => G.models.find(m => m.uid === u), t = g('theodred'), w = g('w_rohan'), o = g('orc_w'), e = g('elfhelm');
    o.x = 0; o.z = 10; t.x = -(o.r + t.r + .01); t.z = 10; w.x = o.r + w.r + .01; w.z = 10; e.x = -3; e.z = z;
    t.w = 1; t.F = t.M = 0; w.w = 1;
    G.phase = 'fight'; G.priority = 'evil'; G.ver++; ENGINE.pairCombats(); G.ctrl.good = G.ctrl.evil = 'ai';
    const f = G.fights.find(f => f.evil.includes(o.id)), both = f.good.length;
    await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human';
    return { both, lost: f.lost, theodred: t.alive, warrior: w.alive };
  }, elfhelmZ);
};
for (const [name, z, slain] of [['within 6" of Elfhelm the Strike must go to the other model', 14, 'warrior'], ['a lone Elfhelm further away protects nobody', 40, 'either']]) {
  test(`The Courage of Elfhelm: ${name}`, async ({ app }) => {
    const { page } = app;
    await startSmall(page, { sides: sides([wb('theodred', [], [{ uid: 'w_rohan', opt: 'sh', n: 1 }]), wb('elfhelm')]) });
    await page.evaluate(() => { window.AI.strikeAim = list => Object.fromEntries(list.map(({ m, tg }) => [m.id, (tg.find(x => x.uid === 'theodred') || tg[0]).id])); });   // the enemy always wants Théodred
    await dice(page, 1, 1, 1, 1, 6, 6, 6, 6, 6, 6);
    const r = await strikes(page, z);
    expect(r.both).toBe(2); expect(r.lost).toBe('good');
    expect(!!r.theodred).toBe(slain === 'warrior');
  });
}

test('the Rohan Royal Guard only join the warband of Théodred', async ({ app }) => {
  const r = await app.page.evaluate(() => ['theodred', 'elfhelm', 'grimbold', 'cap_rohan'].filter(h => {
    const wbs = [{ hero: 'theodred', opts: ['sh'], f: [] }]; if (h !== 'theodred') wbs.push({ hero: h, opts: [], f: [] });
    wbs[wbs.length - 1].f = [{ uid: 'rohan_guard', opt: 'horse', n: 1 }];
    return !WTB.check('good', { good: wbs }, { good: 'FI' }, 500).err.length;
  }));
  expect(r).toEqual(['theodred']);
});
