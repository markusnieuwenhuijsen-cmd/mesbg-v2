// Beast Warriors that only one Hero may bring, as Tabletop Admiral lists them: those of Drúzhag in Moria (and the Isengard Warg in Assault on Lothlórien),
// and those of Razgush in Army of the Great Eye.
const { test, expect, startSmall, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'Durbûrz, Goblin-King of Moria';
const BEASTS = [wb('durburz', [one('gob_w', 'sh', 6), one('gob_w', 'sp', 4)]), wb('druzhag', [one('bat_swarm', '', 2), one('hunting_spider', '', 4), one('fell_warg', '', 3), one('isengard_warg', '', 2), one('gob_w', 'sh', 1)])];
const RAZGUSH = [wb('khamul'), wb('razgush', [one('bat_swarm'), one('giant_spider'), one('hunting_spider'), one('fell_warg', '', 4), one('mordor_orc', 'sh', 4)])];

test('only Drúzhag may bring Bat Swarms, Hunting Spiders and Wargs, and no Giant Spiders or Venom-backs', async ({ app }) => {
  const r = await app.page.evaluate(beasts => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), f = (uid, opt = '') => ({ uid, opt, n: 1 });
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'MO' }, 900), D = w('durburz');
    const all = c(...beasts);
    return { ok: [all.err, all.pts], durburz: c(w('durburz', [f('bat_swarm'), f('hunting_spider'), f('fell_warg'), f('isengard_warg')]), w('druzhag')).err, ashrak: c(D, w('ashrak', [f('hunting_spider')])).err,
      venom: c(D, w('druzhag', [f('hunting_spider', 'venom')])).err, giant: ARMY.MO.warriors.includes('giant_spider'), depths: ARMY.DM.warriors.filter(u => UNITS[u].kw.includes('Beast')),
      others: c(w('durburz', [f('gob_w'), f('prowler'), f('cave_troll')]), w('ashrak', [f('warg_marauder')])).err };
  }, BEASTS);
  const no = n => `${n} may only join Drúzhag’s warband.`;
  expect(r).toEqual({ ok: [[], 75 + 50 + 80 + 70 + 80 + 24 + 14 + 5], durburz: [no('Bat Swarm'), no('Mirkwood Hunting Spider'), no('Fell Warg'), no('Isengard Warg')], ashrak: [no('Mirkwood Hunting Spider')],
    venom: ['Mirkwood Hunting Spider cannot take Venom-back outside the warband of Ashrak.'], giant: false, depths: [], others: [] });
});

test('the army builder offers the Beasts in the warband of Drúzhag and not in that of Durbûrz', async ({ app }) => {
  const { page, errors } = app;
  await page.evaluate(() => { WTB.R.lists.evil = 'MO'; WTB.R.sides.evil = [{ hero: 'durburz', opts: [], f: [] }, { hero: 'druzhag', opts: [], f: [] }]; WTB.save(); window.showScreen('scrBuild'); document.querySelector('.build').dataset.tab = 'evil'; });
  const offered = async i => { await page.click(`[data-act="fold"][data-side="evil"][data-i="${i}"]`); return page.$$eval(`select[data-act="pickunit"][data-side="evil"][data-i="${i}"] option`, os => os.map(o => o.value).filter(v => ['bat_swarm', 'hunting_spider', 'fell_warg', 'isengard_warg'].includes(v))); };
  expect([await offered(0), await offered(1)]).toEqual([[], ['bat_swarm', 'hunting_spider', 'fell_warg', 'isengard_warg']]);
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
    return ['bat_swarm', 'hunting_spider', 'fell_warg', 'isengard_warg', 'gob_w'].map(u => { const m = G.models.find(o => o.uid === u), ci = () => { const s = ENGINE.S(m); return [s.c, s.i]; };
      m.x = d.x; m.z = d.z + 5; G.ver++; const near = ci(); m.z = d.z + 40; G.ver++; return [near, ci()]; });
  });
  expect(r).toEqual([[[6, 6], [8, 9]], [[6, 6], [8, 8]], [[6, 6], [8, 7]], [[6, 6], [8, 8]], [[8, 8], [8, 8]]]);
  expect(errors).toEqual([]);
});

test('the Wargs have the profiles of Tabletop Admiral, and only the Fell Warg has Fell Sight', async ({ app }) => {
  const { page, errors } = app;
  expect(await page.evaluate(() => ['fell_warg', 'isengard_warg'].map(k => { const u = UNITS[k]; return [u.name, u.pts, u.base, u.stats, u.rules, u.opts.length, u.kw]; }))).toEqual([
    ['Fell Warg', 8, 40, [10, 3, 6, 4, 4, 1, 1, 8, 7], ['Fell Sight'], 0, ['Warg', 'Gundabad', 'Infantry', 'Beast']],
    ['Isengard Warg', 7, 40, [10, 3, 6, 4, 4, 1, 1, 8, 8], [], 0, ['Warg', 'Isengard', 'Infantry', 'Beast']]]);
  await startSmall(page, { sides: { good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 2)])] }, evil: { key: 'MO', gen: GEN, warbands: BEASTS } } });
  const flags = await page.evaluate(() => ['fell_warg', 'isengard_warg'].map(u => !!ENGINE.flag(ENGINE.G.models.find(m => m.uid === u), 'fellSight')));
  expect(flags).toEqual([true, false]);
  expect(errors).toEqual([]);
});

test('Assault on Lothlórien: the Isengard Warg joins Drúzhag and nobody else', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), f = (uid, n = 1, opt = '') => ({ uid, opt, n }), M = w('muzgur', [f('mordor_orc', 9, 'sh')]);
    const c = (...evil) => WTB.check('evil', { evil }, { evil: 'ASL' }, 900).err;
    return [c(M, w('druzhag', [f('isengard_warg', 3)])), c(M, w('ashrak', [f('isengard_warg')])), c(w('muzgur', [f('isengard_warg')]), w('druzhag')), ARMY.ASL.warriors.includes('fell_warg')];
  });
  const no = ['Isengard Warg may only join the warband of Drúzhag.'];
  expect(r).toEqual([[], no, no, false]);
});

test('The Beasts of Mirkwood: in Army of the Great Eye only Razgush may bring Bat Swarms, Spiders and Fell Wargs', async ({ app }) => {
  const r = await app.page.evaluate(raz => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), f = uid => ({ uid, opt: '', n: 1 }), all = ['bat_swarm', 'giant_spider', 'hunting_spider', 'fell_warg'];
    const c = evil => WTB.check('evil', { evil }, { evil: 'AGE' }, 900), ok = c(raz);
    return [ok.err, ok.pts, c([w('khamul', all.map(f)), w('razgush')]).err, ARMY.AGE.warriors.includes('isengard_warg')];
  }, RAZGUSH);
  const no = n => `${n} may only join Razgush’s warband.`;
  expect(r).toEqual([[], 130 + 120 + 35 + 20 + 20 + 32 + 24, ['Bat Swarm', 'Mirkwood Giant Spider', 'Mirkwood Hunting Spider', 'Fell Warg'].map(no), false]);
});

for (const [name, key, gen0, warbands0] of [['Moria with the Beasts of Drúzhag', 'MO', GEN, BEASTS], ['the Great Eye with the Beasts of Razgush', 'AGE', 'Khamûl the Easterling', RAZGUSH]]) test(`the NPC plays ${name} to the end`, async ({ app }) => {
  test.setTimeout(180000);
  const { page, errors } = app;
  await seedNpc(page, seedOf(key === 'MO' ? 'Moria beasts' : 'Razgush beasts'));
  const r = await page.evaluate(([key, gen, warbands]) => new Promise(res => {
    const good = { key: 'LL', gen: WTB.check('good', { good: WTB.preset('LL') }, { good: 'LL' }, 500).gen, warbands: WTB.preset('LL') };
    startGame({ limit: 500, scenario: 'to_the_death', map: 'ruins', sides: { good, evil: { key, gen, warbands } }, ctrl: { good: 'ai', evil: 'ai' } }, { fast: true, training: true, onOver: () => res([ENGINE.G.phase, ENGINE.G.turn > 1]) });
  }), [key, gen0, warbands0]);
  expect(r).toEqual(['over', true]);
  expect(errors).toEqual([]);
});
