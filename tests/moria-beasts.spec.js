// Drúzhag's Beasts in the Moria list, as Tabletop Admiral lists them: Bat Swarms and Mirkwood Hunting Spiders, in his warband only.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Durbûrz, Goblin-King of Moria';
const BEASTS = [wb('durburz', [one('gob_w', 'sh', 6), one('gob_w', 'sp', 4)]), wb('druzhag', [one('bat_swarm', '', 2), one('hunting_spider', '', 4), one('gob_w', 'sh', 4)])];

test('only Drúzhag may bring Bat Swarms and Hunting Spiders, and no Giant Spiders or Venom-backs', async ({ app }) => {
  const r = await app.page.evaluate(beasts => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), f = (uid, opt = '') => ({ uid, opt, n: 1 });
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'MO' }, 900), D = w('durburz');
    const all = c(...beasts);
    return { ok: [all.err, all.pts], durburz: c(w('durburz', [f('bat_swarm'), f('hunting_spider')]), w('druzhag')).err, ashrak: c(D, w('ashrak', [f('hunting_spider')])).err,
      venom: c(D, w('druzhag', [f('hunting_spider', 'venom')])).err, giant: ARMY.MO.warriors.includes('giant_spider'), depths: ARMY.DM.warriors.filter(u => UNITS[u].kw.includes('Beast')),
      others: c(w('durburz', [f('gob_w'), f('prowler'), f('cave_troll')]), w('ashrak', [f('warg_marauder')])).err };
  }, BEASTS);
  const no = n => `${n} may only join Drúzhag’s warband.`;
  expect(r).toEqual({ ok: [[], 75 + 50 + 80 + 70 + 80 + 20], durburz: [no('Bat Swarm'), no('Mirkwood Hunting Spider')], ashrak: [no('Mirkwood Hunting Spider')],
    venom: ['Mirkwood Hunting Spider cannot take Venom-back outside the warband of Ashrak.'], giant: false, depths: [], others: [] });
});

test('the army builder offers the Beasts in the warband of Drúzhag and not in that of Durbûrz', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(() => { WTB.R.lists.evil = 'MO'; WTB.R.sides.evil = [{ hero: 'durburz', opts: [], f: [] }, { hero: 'druzhag', opts: [], f: [] }]; WTB.save(); window.showScreen('scrBuild'); document.querySelector('.build').dataset.tab = 'evil'; });
  const offered = async i => { await page.click(`[data-act="fold"][data-side="evil"][data-i="${i}"]`); return page.$$eval(`select[data-act="pickunit"][data-side="evil"][data-i="${i}"] option`, os => os.map(o => o.value).filter(v => ['bat_swarm', 'hunting_spider'].includes(v))); };
  expect([await offered(0), await offered(1)]).toEqual([[], ['bat_swarm', 'hunting_spider']]);
  await page.selectOption('select[data-act="pickunit"][data-i="1"][data-side="evil"]', 'hunting_spider');
  await page.fill('#addN_evil_1', '3'); await page.click('[data-act="addf"][data-side="evil"][data-i="1"]');
  expect(await page.evaluate(() => WTB.R.sides.evil[1].f.map(f => [f.uid, f.n]))).toEqual([['hunting_spider', 3]]);
  expect(errors).toEqual([]);
});

test('Master of the Dark Wild: the Beasts of Moria use the Courage and Intelligence of Drúzhag within 12"', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 2)])] }, evil: { key: 'MO', gen: GEN, warbands: BEASTS } } });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, d = G.models.find(m => m.uid === 'druzhag');
    return ['bat_swarm', 'hunting_spider', 'gob_w'].map(u => { const m = G.models.find(o => o.uid === u), ci = () => { const s = ENGINE.S(m); return [s.c, s.i]; };
      m.x = d.x; m.z = d.z + 5; G.ver++; const near = ci(); m.z = d.z + 40; G.ver++; return [near, ci()]; });
  });
  expect(r).toEqual([[[6, 6], [8, 9]], [[6, 6], [8, 8]], [[8, 8], [8, 8]]]);
  expect(errors).toEqual([]);
});

test('the NPC plays Moria with the Beasts of Drúzhag to the end', async ({ app }) => {
  test.setTimeout(180000);
  const { page, errors } = app;
  await seedNpc(page, seedOf('Moria beasts'));
  const r = await page.evaluate(([gen, warbands]) => new Promise(res => {
    const good = { key: 'LL', gen: WTB.check('good', { good: WTB.preset('LL') }, { good: 'LL' }, 500).gen, warbands: WTB.preset('LL') };
    startGame({ limit: 500, scenario: 'to_the_death', map: 'ruins', sides: { good, evil: { key: 'MO', gen, warbands } }, ctrl: { good: 'ai', evil: 'ai' } }, { fast: true, training: true, onOver: () => res([ENGINE.G.phase, ENGINE.G.turn > 1]) });
  }), [GEN, BEASTS]);
  expect(r).toEqual(['over', true]);
  expect(errors).toEqual([]);
});
