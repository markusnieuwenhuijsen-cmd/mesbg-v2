// Stampede (Rules Manual p.98): each Wound a War Beast suffers is a Courage Test with the Courage of the model commanding it.
// With nobody commanding it, the War Beast's own Courage is used. A failed test means it Stampedes at its next Activation.
const { test, expect, startSmall, dice } = require('./helpers');

const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
const EVIL = { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: [
  { hero: 'war_mumak', opts: ['mahud', 'sigils', 'rappel'], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }] },
  { hero: 'suladan', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }, { hero: 'raza', opts: [], f: [] },
  { hero: 'amdur', opts: [], f: [{ uid: 'black_dragon', n: 1 }] }, { hero: 'golden_king', opts: [], f: [] },
  { hero: 'kata_captain', opts: [], f: [{ uid: 'east_kataphrakt', n: 1 }] }] };

test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: { good: GOOD, evil: EVIL } });
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0; });
});

const beast = page => page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'mumak' && m.alive));
const stampedeTest = (page, b) => page.evaluate(async b => { const G = ENGINE.G, groups = []; await ENGINE.stampedeTest(G.models[b], groups); return { stampede: !!G.models[b].stampede, labels: groups.map(g => g.label) }; }, b);

test('a Stampede test uses the Courage of the commander: a pass keeps the War Beast calm even though its own Courage would fail', async ({ app }) => {
  const { page } = app;
  const b = await beast(page);
  const c = await page.evaluate(b => ENGINE.G.models[b].cmd, b);
  expect(c).not.toBeNull();
  // 1 and 1 is 2 plus the commander's bonus of 3: a pass. The War Beast's own Courage of 8 would fail on the same roll
  await dice(page, 1, 1);
  const r = await stampedeTest(page, b);
  expect(r.labels.join('|')).toMatch(/Courage Mahud/);
  expect(r.stampede).toBe(false);
  expect(app.errors).toEqual([]);
});

test('with no commander, the War Beast takes its own Courage, and a failure makes it Stampede', async ({ app }) => {
  const { page } = app;
  const b = await beast(page);
  await page.evaluate(b => { ENGINE.G.models[b].cmd = null; }, b);
  await dice(page, 1, 1);   // 2 against the War Beast's own Courage of 8: a fail
  const r = await stampedeTest(page, b);
  expect(r.stampede).toBe(true);
  expect(app.errors).toEqual([]);
});
