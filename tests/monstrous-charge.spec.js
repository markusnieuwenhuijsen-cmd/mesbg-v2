// Monstrous Charge (Rules Manual p.129): a model with it that Charges gets one more Attack in the Fight Phase.
// A Fell Beast rider has it through its mount. Tested through the Rend Strikes, which count the same Attacks.
const { test, expect, startSmall, put, dice } = require('./helpers');

const GOOD = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] };
const EVIL = { key: 'MM', gen: 'The Witch-king of Angmar', warbands: [
  { hero: 'witchking', opts: ['crown', 'mblade'], f: [{ uid: 'mordor_orc', n: 2, opt: 'sh' }] },
  { hero: 'wraith_b', opts: ['fb'], f: [{ uid: 'spectre', n: 1 }] },
  { hero: 'mordor_cap', opts: [], f: [{ uid: 'mordor_orc', n: 1, opt: 'sp' }] }] };

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: { good: GOOD, evil: EVIL } }); });

// the Strikes a Rend makes: one To Wound roll per Attack, all of them kept in the groups
async function strikes(page, w, charged) {
  // the target is brought back to full Wounds, so both counts face the same model
  await page.evaluate(({ w, charged }) => { const m = ENGINE.G.models[w], t = ENGINE.G.models[1]; m.st.charged = charged ? 1 : 0; t.alive = 1; t.w = ENGINE.U(t).w; ENGINE.G.ver++; }, { w, charged });
  return page.evaluate(async w => { const G = ENGINE.G, groups = []; await ENGINE.doRend(G.models[w], G.models[1], groups); return groups.filter(g => /Rend/.test(g.label)).length; }, w);
}

test('a Ringwraith on a Fell Beast gets one more Attack when it has charged', async ({ app }) => {
  const { page } = app;
  const w = await page.evaluate(() => ENGINE.G.models.findIndex(m => m.uid === 'wraith_b' && m.alive));
  expect(await page.evaluate(w => ENGINE.flag(ENGINE.G.models[w], 'monstrousCharge') ? 1 : 0, w)).toBe(1);
  // a Good Warrior to strike at; dice are rolled as needed (6s always wound)
  await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 0, 0);
  await dice(page, 6, 6, 6, 6, 6, 6, 6, 6);
  const idle = await strikes(page, w, false);
  await dice(page, 6, 6, 6, 6, 6, 6, 6, 6);
  const charged = await strikes(page, w, true);
  expect(charged).toBe(idle + 1);
  expect(app.errors).toEqual([]);
});
