// Moria and Depths of Moria: the Heroes and warriors stand on their sculpted models (models/moria_*.glb).
const { test, expect, openApp, startSmall, put } = require('./helpers');
const fs = require('fs');
const path = require('path');
test.setTimeout(240000);

const UIDS = ['durburz', 'druzhag', 'groblog', 'gob_w', 'bs_w', 'prowler', 'dweller', 'cave_troll'];
const SIDES = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 2 }] }] },
  evil: { key: 'MO', gen: 'Durbûrz', warbands: [
    { hero: 'durburz', opts: [], f: [{ uid: 'gob_w', n: 3, opt: 'sh' }] },
    { hero: 'druzhag', opts: [], f: [] },
    { hero: 'groblog', opts: [], f: [{ uid: 'gob_w', n: 1 }, { uid: 'dweller', n: 1 }] }] }
};

test('the Moria model files are binary glTF 2.0', async () => {
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'models')).filter(f => f.startsWith('moria_'))) {
    const b = fs.readFileSync(path.join(__dirname, '..', 'models', f));
    expect(b.slice(0, 4).toString('ascii'), f).toBe('glTF');
    expect(b.readUInt32LE(4), f).toBe(2);
  }
});

test('Moria figures use their sculpted models once loaded', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  await startSmall(page, { sides: SIDES });
  await page.evaluate(uids => window.FigModel.load(uids), UIDS);
  await page.waitForFunction(uids => uids.every(u => window.FigModel.ready(u)), UIDS, { timeout: 200000 });
  const keys = await page.evaluate(() => ENGINE.G.models.filter(m => m.side === 'evil').map(m => [m.uid, window.FigModel.applies(m)]));
  for (const [uid, applies] of keys) if (UIDS.includes(uid)) expect(applies, uid).toBe(true);
  // Ashrak's only model reads as a heap of rock, so he stays code-built (The Beornings change)
  for (const [uid, applies] of keys) if (uid === 'ashrak') expect(applies, 'ashrak stays code-built').toBe(false);
  expect(errors).toEqual([]);
});

// Captains, shamans, drummers, the Balrog and the Watcher, the Warg Marauder: each stands on a sculpted model.
test('the rest of Moria and Depths of Moria stand on sculpted models', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const UIDS2 = ['gob_cap', 'bs_cap', 'gob_shaman', 'bs_shaman', 'drummer', 'bs_drummer', 'warg_marauder', 'balrog', 'watcher'];
  await startSmall(page, { sides: SIDES });
  await page.evaluate(uids => window.FigModel.load(uids), UIDS2);
  await page.waitForFunction(uids => uids.every(u => window.FigModel.ready(u)), UIDS2, { timeout: 200000 });
  for (const u of UIDS2) expect(await page.evaluate(u => window.FigModel.ready(u), u), u).toBe(true);
  expect(errors).toEqual([]);
});

// The Beornings: Beorn and Grimbeorn in Man and Bear form, and the Beorning Warriors (axe or great bow).
test('the Beornings stand on sculpted models in both forms', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  const UIDS3 = ['beorn', 'beorn_bear', 'grimbeorn', 'grimbeorn_bear', 'beorning'];
  const SIDES3 = {
    good: { key: 'BE', gen: 'Beorn', warbands: [{ hero: 'beorn', opts: [], f: [{ uid: 'beorning', n: 3 }] }, { hero: 'grimbeorn', opts: [], f: [{ uid: 'beorning', n: 1, opt: 'gbow' }] }] },
    evil: { key: 'MO', gen: 'Durbûrz', warbands: [{ hero: 'durburz', opts: [], f: [{ uid: 'gob_w', n: 1 }] }] }
  };
  await startSmall(page, { sides: SIDES3 });
  await page.evaluate(uids => window.FigModel.load(uids), UIDS3);
  await page.waitForFunction(uids => uids.every(u => window.FigModel.ready(u)), UIDS3, { timeout: 200000 });
  for (const u of UIDS3) expect(await page.evaluate(u => window.FigModel.ready(u), u), u).toBe(true);
  expect(errors).toEqual([]);
});

// A unit that appears during the battle needs its file too: the battle loads the other form of a Skin-changer
// and the Goblin Warriors of a Warg Marauder from the start, without anyone asking for them.
test('the Bear forms are sculpted as soon as Beorn and Grimbeorn change', async ({ page }) => {
  const errors = await openApp(page, { render: true, http: true });
  await startSmall(page, { sides: {
    good: { key: 'BE', gen: 'Beorn', warbands: [{ hero: 'beorn', opts: [], f: [] }, { hero: 'grimbeorn', opts: [], f: [] }] },
    evil: { key: 'MO', gen: 'Durbûrz', warbands: [{ hero: 'durburz', opts: [], f: [{ uid: 'warg_marauder', n: 1 }] }] }
  } });
  await page.waitForFunction(() => ['beorn_bear', 'grimbeorn_bear', 'gob_w'].every(u => window.FigModel.ready(u)), null, { timeout: 200000 });
  const keys = await page.evaluate(() => ['beorn', 'grimbeorn'].map(uid => {
    const m = ENGINE.G.models.find(o => o.uid === uid);
    m.uid = uid + '_bear'; delete m.gear.missile; ENGINE.refresh();
    return ENGINE.figure(m.id).userData.key;
  }));
  expect(keys).toEqual(['beorn_bear|hero', 'grimbeorn_bear|hero']);
  expect(errors).toEqual([]);
});
