// Sound and music (js/sound.js): what is played when, the switch and the volume, and that every file is there.
const fs = require('fs');
const path = require('path');
const { test, expect, openApp, startSmall, SMALL } = require('./helpers');
const ROOT = path.resolve(__dirname, '..');

/* a battle at normal speed, with sound */
async function battle(page, ctrl) {
  await page.evaluate(([sides, ctrl]) => {
    window.WT_TEST_SOUND = null;
    window.showScreen(null);
    startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides, ctrl }, {});
    document.getElementById('modal').hidden = true;
  }, [SMALL, ctrl]);
}
const heard = page => page.evaluate(() => WTSND.heard.splice(0));

test('every sound of the table is a file, and every file has its maker named', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/sound.js'), 'utf8'), credits = fs.readFileSync(path.join(ROOT, 'js/audio/CREDITS.txt'), 'utf8');
  const names = re => [...re.exec(src)[1].matchAll(/'([\w-]+)'/g)].map(m => m[1]).sort();
  const dir = d => fs.readdirSync(path.join(ROOT, 'js/audio', d)).map(f => f.replace('.mp3', '')).sort();
  expect(dir('fx')).toEqual(names(/const FX = \[(.*)\]/));
  expect(dir('music')).toEqual(names(/const TRACKS = \{([\s\S]*?)\n  \};/).concat('victory', 'defeat').sort());
  for (const f of dir('music')) expect(credits).toContain(f + '.mp3');
  for (const f of dir('fx')) if (!f.startsWith('dice')) expect(credits).toMatch(new RegExp(`\\b${f}\\b`));
});

test.describe('on a web address', () => {
  test.use({ http: true });
  test('the menu, a Good player and an Evil player each have their own music', async ({ app: { page, errors } }) => {
    await page.evaluate(() => { window.WT_TEST_SOUND = null; });
    expect(await page.evaluate(() => WTSND.state().playing)).toBe(false);   // silent until the first click
    await page.click('#mHow');
    await expect.poll(() => page.evaluate(() => WTSND.state().time), { timeout: 10000 }).toBeGreaterThan(0.1);   // it really plays
    expect(await page.evaluate(() => WTSND.state())).toMatchObject({ mode: 'menu', track: 'wanderer', ctx: 'running' });
    const lists = { good: ['traveling-minstrels', 'heroes-rite', 'silvan-sanctuary', 'breaking-the-chains'], evil: ['dangerous-symphony', 'siege-of-laurelmor', 'into-the-shadows', 'casualties-of-war'] };
    for (const [me, npc] of [['good', 'evil'], ['evil', 'good']]) {
      await battle(page, { [me]: 'human', [npc]: 'ai' });
      await expect.poll(() => page.evaluate(() => WTSND.state().track), { timeout: 10000 }).toMatch(new RegExp(lists[me].join('|')));
      expect(await page.evaluate(() => WTSND.state().mode)).toBe(me);
    }
    expect(await page.evaluate(() => WTSND.state().loaded)).toBe(24);   // all effects could be read
    expect(errors).toEqual([]);
  });
});

test('the switch silences everything and is remembered', async ({ app: { page } }) => {
  await page.evaluate(() => { window.WT_TEST_SOUND = null; });
  await page.click('#mSound');
  await expect.poll(() => page.evaluate(() => WTSND.state().playing)).toBe(true);
  await page.uncheck('#sndOn');
  expect(await page.evaluate(() => WTSND.state().playing)).toBe(false);
  await expect(page.locator('#mSound')).toHaveText('Sound off');
  await expect(page.locator('#sndMusic')).toBeDisabled();
  await page.keyboard.press('Escape');
  await heard(page);
  await battle(page, { good: 'human', evil: 'human' });
  await page.evaluate(() => tray('Duel', [{ label: 'Good', side: 'good', dice: [4] }]));
  expect(await heard(page)).toEqual([]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wartable-sound')).on)).toBe(false);
  // and on again from the table, with the music alone turned down to nothing
  await page.evaluate(() => { document.getElementById('modal').hidden = true; });
  await page.click('#tSound'); await page.check('#sndOn');
  await expect.poll(() => page.evaluate(() => WTSND.state().playing)).toBe(true);
  await page.evaluate(() => { const m = document.getElementById('sndMusic'); m.value = 0; m.dispatchEvent(new Event('input')); });
  expect(await page.evaluate(() => WTSND.state().playing)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#soundMenu')).toBeHidden();
});

test('dice, swords, arrows, horns, magic and the fallen are heard', async ({ app: { page, errors } }) => {
  await battle(page, { good: 'human', evil: 'human' }); await heard(page);
  const sounds = f => page.evaluate(async src => { WTSND.heard.length = 0; await new Promise(r => setTimeout(r, 200)); (0, eval)(`(${src})`)(); return WTSND.heard.slice(); }, f.toString());
  expect(await sounds(() => tray('Priority', [{ label: 'a', side: 'good', dice: [4] }, { label: 'b', side: 'evil', dice: [2] }]))).toEqual(['dice2']);
  expect(await sounds(() => tray('End', [{ label: 'a', side: 'good', dice: [] }]))).toEqual([]);
  const duel = await sounds(() => tray('Duel', [{ label: 'a', side: 'good', dice: [4] }]));
  expect(duel.map(s => s.slice(0, 4))).toEqual(['dice', 'swor', 'swor', 'swor']);
  expect(await sounds(() => arrowFx(G.models[0], G.models[6]))).toEqual(['bow']);
  expect(await sounds(() => visKill(G.models.find(m => m.uid === 'orc_w')))).toEqual([expect.stringMatching(/^orc/)]);
  expect(await sounds(() => visKill(G.models.find(m => m.uid === 'w_mt')))).toEqual([expect.stringMatching(/^man/)]);
  expect(await sounds(() => { log('Saruman casts Sorcerous Blast on Boromir.', 'evil'); refresh(); })).toEqual(['magicevil']);
  expect(await sounds(() => { log('Boromir declares Heroic Combat.', 'good'); refresh(); })).toEqual(['heroicgood']);
  expect(await sounds(() => { G.turn = 1; G.phase = 'move'; G.active = G.priority = 'good'; G.mv = { sub: 'normal', queue: [], hero: null }; refresh(); })).toEqual(['horngood']);
  expect(await sounds(() => { G.turn = 2; G.priority = 'evil'; refresh(); refresh(); })).toEqual(['hornevil', 'drums']);
  expect(errors).toEqual([]);
});

test('a fast game and a training game are silent', async ({ app: { page } }) => {
  await page.evaluate(() => { window.WT_TEST_SOUND = null; });
  await startSmall(page); await heard(page);
  await page.evaluate(() => { tray('Duel', [{ label: 'a', side: 'good', dice: [4] }]); G.turn = 3; refresh(); });
  expect(await heard(page)).toEqual([]);
});
