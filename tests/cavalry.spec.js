// Cavalry (Rules Manual, Cavalry section): the Thrown Rider chart, shooting at a rider or a Mount, and the rider's Courage.
// Every test puts a mounted Captain on the table and fixes the dice with WT_TEST_DICE.
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2, opt: 'bow' }, { uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2, opt: 'bow' }, { uid: 'orc_w', n: 3 }] }] }
};
const CAP = 0, BOW = 1;   // the Captain (ridden in these tests) and a Warrior of Minas Tirith with a bow

// put the Captain on a horse: a Cavalry model, with the Mount's Move, Fight and Strength (the rider keeps his Wounds)
async function mountCaptain(page, { x = 0, z = 4, key = 'horse' } = {}) {
  await page.evaluate(({ id, x, z, key }) => {
    const G = ENGINE.G, m = G.models[id];
    m.x = x; m.z = z; m.F = 0; m.freeF = 0;   // no Fate, so a Wound is not prevented by a roll
    m.mount = { key, w: 1, alive: 1, F: 0 };
    ENGINE.sizeModel(m); ENGINE.refigure(m); G.ver++;
  }, { id: CAP, x, z, key });
}
const state = page => page.evaluate(id => { const m = ENGINE.G.models[id]; return { mount: !!(m.mount && m.mount.alive), prone: !!m.prone, knocked: !!(m.st && m.st.knocked), alive: !!m.alive, w: m.w }; }, CAP);
const log = page => page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e));

test.beforeEach(async ({ app }) => {
  await startSmall(app.page, { sides: SIDES });
  await app.page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; G.ver++; });
});

test.describe('Thrown Rider chart (Rules Manual, Thrown Rider Table)', () => {
  test('1: Knocked Flying – a Strength 3 hit, Prone, and he cannot act this turn', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);
    await dice(page, 1, 6, 6, 6, 6, 6);                 // the chart, then the Strength 3 hit (a 6 wounds)
    await page.evaluate(() => ENGINE.thrown(ENGINE.G.models[0], []));
    const s = await state(page);
    expect(s.prone).toBe(true);
    expect(s.knocked).toBe(true);
    expect(await diceLeft(page)).toBe(4);               // one die for the chart, one for the Strength 3 hit (a 6 wounds)
    expect(s.w).toBeLessThan(await page.evaluate(() => ENGINE.G.models[0].wMax));
    expect(app.errors).toEqual([]);
  });

  test('2-5: Rises From the Dust – he is on his feet but cannot act this turn', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);
    await dice(page, 3);
    await page.evaluate(() => ENGINE.thrown(ENGINE.G.models[0], []));
    const s = await state(page);
    expect(s.prone).toBe(false);
    expect(s.knocked).toBe(true);
    expect(s.w).toBe((await page.evaluate(() => ENGINE.G.models[0].wMax)));   // no Wound
    expect(app.errors).toEqual([]);
  });

  test('6: Leaps into Action – he stays on his feet and can act as normal', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);
    await dice(page, 6);
    await page.evaluate(() => ENGINE.thrown(ENGINE.G.models[0], []));
    const s = await state(page);
    expect(s.prone).toBe(false);
    expect(s.knocked).toBe(false);
    expect(app.errors).toEqual([]);
  });
});

test.describe('Shooting at a Cavalry model (Rules Manual, Shooting at Cavalry)', () => {
  // the shot: a 6 to hit (no re-roll), then the rider-or-Mount roll: 1-3 hits the other part, 4+ the part targeted (the rider)
  test('a 2 on the In The Way roll hits the Mount, not the rider', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page, { z: 4 });
    await page.evaluate(b => { const G = ENGINE.G; G.models[b].x = 0; G.models[b].z = 14; G.ver++; }, BOW);
    await dice(page, 6, 2, 6, 6, 6, 6);
    await page.evaluate(async b => { const G = ENGINE.G; await ENGINE.doShoot(G.models[b], G.models[0]); }, BOW);
    const l = await log(page);
    expect(l.join(' | ')).toMatch(/the shot hits his Horse/);
    expect(app.errors).toEqual([]);
  });

  test('a 5 on the In The Way roll hits the rider', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page, { z: 4 });
    await page.evaluate(() => { const G = ENGINE.G; G.models[1].x = 0; G.models[1].z = 14; G.ver++; });
    await dice(page, 6, 5, 6, 6, 6, 6);
    await page.evaluate(async b => { const G = ENGINE.G; await ENGINE.doShoot(G.models[b], G.models[0]); }, BOW);
    const l = await log(page);
    expect(l.join(' | ')).toMatch(/the shot hits the rider/);
    expect(app.errors).toEqual([]);
  });
});

// test.fail: these two describe the Rules Manual; the game does not do it yet (see regelcontrole-gevecht.md C9-C12)
test.describe('A mounted rider knocked down or failing a Jump (Rules Manual, Thrown Rider and Jumping)', () => {
  test('a rider who rolls a 1 on a Jump is Knocked Flying and his horse (Attacks 0) flees', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);
    await dice(page, 6);                                       // the Strength 3 hit, which a 6 does not stop
    await page.evaluate(() => { const G = ENGINE.G; G.log.length = 0; ENGINE.afterObstacle(G.models[0], { failed: 1, fell: 0 }); });
    await page.waitForTimeout(300);
    const s = await state(page);
    expect(s.knocked).toBe(true);
    expect(s.mount).toBe(false);                               // Separated Mounts (p.70): a horse with Attacks 0 flees as soon as it has no rider
    expect(app.errors).toEqual([]);
  });

  test('a mounted rider knocked Prone rolls the Thrown Rider chart, and a horse (Attacks 0) flees once it has no rider', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);
    await dice(page, 3, 6);                                    // Thrown Rider chart roll (3 = rises from the dust)
    await page.evaluate(async () => { ENGINE.knockDown(ENGINE.G.models[0]); await ENGINE.flushThrown(); });
    await page.waitForTimeout(300);
    const l = (await log(page)).join(' | ');
    const s = await state(page);
    expect(l).toMatch(/Thrown Rider/);
    expect(s.mount).toBeFalsy();                               // Attacks 0 horse: flees as soon as it has no rider (Separated Mounts)
    expect(app.errors).toEqual([]);
  });
});

test.describe('A Mount with Attacks loses its rider (Rules Manual p.70, Separated Mounts)', () => {
  for (const [name, roll, outcome] of [['fails its Courage Test', [1, 2, 2], 'failed'], ['passes its Courage Test', [6, 6, 2], 'passed']]) {
    test(`a Warg whose rider is knocked Prone ${name}`, async ({ app }) => {
      const { page } = app;
      await mountCaptain(page, { key: 'warg' });                 // Warg: Attacks 1, Courage 8
      await dice(page, ...roll);                                  // Mount Courage 2d6, then the Thrown Rider chart (2 = rises)
      await page.evaluate(async () => { ENGINE.knockDown(ENGINE.G.models[0]); await ENGINE.flushThrown(); });
      await page.waitForTimeout(300);
      const l = (await log(page)).join(' | ');
      expect(l).toMatch(new RegExp(`Warg takes a Courage Test \\(\\d+ vs 8\\): ${outcome}`));
      expect((await state(page)).mount).toBe(false);             // no unridden Mount model on the table: removed either way
      expect(app.errors).toEqual([]);
    });
  }
});

test.describe('Courage of a mounted model (Rules Manual p.69, Cavalry and Courage Tests)', () => {
  test('a Cavalry model takes its Courage Test on the rider\u2019s Courage value, not the Mount\u2019s', async ({ app }) => {
    const { page } = app;
    await mountCaptain(page);                                     // Mount: horse, Courage 7
    await dice(page, 3, 4);                                       // 2d6 = 7
    const res = await page.evaluate(async () => {
      const G = ENGINE.G, m = G.models[0], groups = [];
      const pass = await ENGINE.courage(m, 'test', groups);
      return { pass, need: ENGINE.S(m).c, mountC: 7 };
    });
    expect(res.need).not.toBe(res.mountC);                        // the rider's own Courage differs from the horse's 7
    expect(res.pass).toBe(7 >= res.need);                         // tested against the rider's value
    expect(app.errors).toEqual([]);
  });
});
