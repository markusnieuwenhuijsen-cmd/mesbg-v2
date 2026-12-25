// Shields and poison (Rules Manual p.111, p.108). A shield gives +1 Defence, but not to a model that also carries a bow,
// crossbow, two-handed weapon or pike. A blowpipe always poisons its shots.
const { test, expect, startSmall, put } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'dun_war', n: 2 }] }] }
};
const WARRIOR = 1, DUN = 5;

test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: SIDES }); });

test('a shield gives +1 Defence, but not with a bow, crossbow, two-handed weapon or pike', async ({ app }) => {
  const { page } = app;
  const id = await put(page, { side: 'evil', uid: 'dun_war', n: 0 }, 21, 10);
  const r = await page.evaluate(id => {
    const m = ENGINE.G.models[id], out = {};
    const d = () => ENGINE.S(m).d;
    m.gear = {};                     out.plain = d();
    m.gear = { shield: 1 };          out.shield = d();
    m.gear = { shield: 1, missile: 'bow' };     out.shieldBow = d();
    m.gear = { shield: 1, missile: 'crossbow' }; out.shieldCrossbow = d();
    m.gear = { shield: 1, twoH: 1 };            out.shieldTwoH = d();
    m.gear = { shield: 1, pike: 1 };            out.shieldPike = d();
    m.gear = { missile: 'bow' };                out.bowOnly = d();
    m.gear = { shield: 1, missile: 'tweapon' }; out.shieldThrowingWeapons = d();
    return out;
  }, id);
  expect(r.shield).toBe(r.plain + 1);
  expect(r.shieldThrowingWeapons).toBe(r.plain + 1);
  expect(r.shieldBow).toBe(r.plain);
  expect(r.shieldCrossbow).toBe(r.plain);
  expect(r.shieldTwoH).toBe(r.plain);
  expect(r.shieldPike).toBe(r.plain);
  expect(r.bowOnly).toBe(r.plain);
  expect(app.errors).toEqual([]);
});

test('a blowpipe always poisons its shots; a bow only with the Poisoned Attacks rule', async ({ app }) => {
  const { page } = app;
  const id = await put(page, { side: 'good', uid: 'w_mt', n: 0 }, 21, 10);
  const r = await page.evaluate(id => {
    const m = ENGINE.G.models[id];
    m.gear = { missile: 'blowpipe' }; const blow = ENGINE.poisonNow({ src: m, shot: 1 });
    m.gear = { missile: 'bow' };      const bow = ENGINE.poisonNow({ src: m, shot: 1 });
    return { blow, bow };
  }, id);
  expect(r.blow).toBe(true);
  expect(r.bow).toBe(false);
  expect(app.errors).toEqual([]);
});
