// War Beasts (Rules Manual p.96-98): Immovable Object. A War Beast cannot be Barged, and cannot be knocked Prone.
const { test, expect, startSmall } = require('./helpers');

const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] };
const EVIL = { key: 'LOM', gen: 'Suladân, the Serpent Lord', warbands: [
  { hero: 'war_mumak', opts: ['mahud', 'sigils', 'rappel'], f: [{ uid: 'harad_warrior', n: 3, opt: 'bow' }] },
  { hero: 'suladan', opts: [], f: [{ uid: 'harad_warrior', n: 2 }] }, { hero: 'raza', opts: [], f: [] },
  { hero: 'amdur', opts: [], f: [{ uid: 'black_dragon', n: 1 }] }, { hero: 'golden_king', opts: [], f: [] },
  { hero: 'kata_captain', opts: [], f: [{ uid: 'east_kataphrakt', n: 1 }] }] };

test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: { good: GOOD, evil: EVIL } });
  await app.page.evaluate(() => { for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0; });
});

const idOf = (page, uid) => page.evaluate(uid => ENGINE.G.models.findIndex(m => m.uid === uid && m.alive), uid);

test('Immovable Object: a War Beast is never Barged, so it stays where it stands', async ({ app }) => {
  const { page } = app;
  const MUMAK = await idOf(page, 'mumak'), W1 = await idOf(page, 'w_mt');
  await page.evaluate(({ MUMAK, W1 }) => {
    const G = ENGINE.G, b = G.models[MUMAK], w = G.models[W1];
    b.x = 0; b.z = 0; w.x = 0; w.z = 1.9; G.ver++;
    ENGINE.doBarge(w, [b], []);
  }, { MUMAK, W1 });
  const r = await page.evaluate(({ MUMAK }) => { const b = ENGINE.G.models[MUMAK]; return { x: b.x, z: b.z, prone: !!b.prone }; }, { MUMAK });
  expect(r.x).toBeCloseTo(0, 5);
  expect(r.z).toBeCloseTo(0, 5);
  expect(r.prone).toBe(false);
  expect(app.errors).toEqual([]);
});

test('Immovable Object: knocking it Prone does nothing', async ({ app }) => {
  const { page } = app;
  const MUMAK = await idOf(page, 'mumak');
  const prone = await page.evaluate(id => { const b = ENGINE.G.models[id]; ENGINE.knockDown(b); return !!b.prone; }, MUMAK);
  expect(prone).toBe(false);
  expect(app.errors).toEqual([]);
});
