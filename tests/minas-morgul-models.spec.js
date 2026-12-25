// Minas Morgul sculpted figures: every model file the list uses exists, is a GLB, and the Witch-King on his
// Armoured Fell Beast is drawn with the beast key (one sculpt for rider and beast), not the horse or foot key.
const { test, expect, openApp, SMALL } = require('./helpers');
const fs = require('fs');
const path = require('path');

const MODELS = path.join(__dirname, '..', 'models');
const FILES = ['mm_witchking_foot', 'mm_witchking_horse', 'mm_witchking_afb', 'mm_ringwraith_foot', 'mm_ringwraith_horse',
  'mm_kardush', 'mm_morannon_captain', 'mm_orc_captain', 'mm_taskmaster', 'mm_drummer', 'mm_morannon_warrior',
  'mm_orc_warrior', 'mm_mordor_troll', 'mm_morgul_stalker', 'mm_orc_tracker', 'mm_spectre'];

test('every Minas Morgul model file is a GLB with its source note', () => {
  const notes = fs.readFileSync(path.join(MODELS, 'SOURCES.md'), 'utf8');
  for (const f of FILES) {
    const file = path.join(MODELS, f + '.glb');
    expect(fs.existsSync(file), f).toBe(true);
    const b = fs.readFileSync(file);
    expect(b.toString('utf8', 0, 4), f).toBe('glTF');
    expect(notes, f).toContain(f + '.glb');
  }
});

test('the Witch-King on his Armoured Fell Beast is drawn with the beast key', async ({ page }) => {
  await openApp(page, { http: true });
  const sides = {
    good: SMALL.good,
    evil: { key: 'MM', gen: 'witchking', warbands: [{ hero: 'witchking', opts: ['afb'], f: [{ uid: 'spectre', n: 1 }] }] }
  };
  await page.evaluate(s => {
    window.startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides: s, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
    document.getElementById('modal').hidden = true;
  }, sides);
  await page.evaluate(() => FigModel.load(['witchking', 'spectre']));
  await page.waitForFunction(() => FigModel.ready('witchking') && FigModel.ready('spectre'), null, { timeout: 60000 });
  const key = await page.evaluate(() => {
    const m = ENGINE.G.models.find(o => o.uid === 'witchking');
    return { applies: FigModel.applies(m), mount: m.mount && m.mount.key };
  });
  expect(key.mount).toBe('armFellBeast');
  expect(key.applies).toBe(true);
});
