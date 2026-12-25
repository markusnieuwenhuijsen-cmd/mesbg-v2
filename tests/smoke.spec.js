// Smoke tests: the page loads without script errors and whole games can be played.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { test, expect, seedOf, seedNpc } = require('./helpers');

function playableArmies() {
  // data-mordor.js, data-harad.js, data-harad-army.js and data-rohan.js add their armies to the lists of data.js
  // every data file, in the order index.html loads them, so a new army file is read here without editing this test
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const files = [...new Set([...html.matchAll(/js\/(data[\w-]*\.js)/g)].map(m => m[1]))];
  const src = files.map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
  return vm.runInNewContext(src + '\n;({ ARMY, OPEN_LISTS, LISTS })', {});
}

test('every unlocked army list has an army', () => {
  const { ARMY, OPEN_LISTS } = playableArmies();
  for (const key of Object.values(OPEN_LISTS)) expect(ARMY[key], key).toBeTruthy();
});

test('every unlocked army list can be picked: its key is the id of a list on the start screen', () => {
  const { LISTS, OPEN_LISTS } = playableArmies(), ids = LISTS.map(l => l.id);
  expect(Object.keys(OPEN_LISTS).filter(k => !ids.includes(k))).toEqual([]);
});

test.describe('with the 3D table drawn', () => {
  test.use({ render: true });

  test('index.html loads with no script errors', async ({ app }) => {
    const { page, errors } = app;
    await expect(page.locator('canvas').first()).toBeVisible();
    const globals = await page.evaluate(() => ['THREE', 'ENGINE', 'AI', 'WTGAME', 'WTB', 'WTNET', 'WTREC', 'startGame'].filter(k => !window[k]));
    expect(globals, 'missing globals').toEqual([]);
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });

  test('a new game draws its armies with no script errors', async ({ app }) => {
    const { page, errors } = app;
    const n = await page.evaluate(() => {
      window.startGame({ limit: 500, scenario: 'to_the_death', ctrl: { good: 'human', evil: 'human' }, sides: {
        good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
        evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] } } });
      return ENGINE.G.models.length;
    });
    expect(n).toBe(10);
    await expect(page.locator('#hud')).toBeVisible();
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });
});

// Every playable army against every playable army of the other side, NPC against NPC, a few turns long.
// The armies are read from js/data.js, js/data-mordor.js, js/data-harad.js and js/data-harad-army.js, js/data-rohan.js and js/data-gundabad.js, so a newly unlocked army is tested without changing this file.
const { ARMY, OPEN_LISTS } = playableArmies();
const open = Object.values(OPEN_LISTS);
const GOOD = open.filter(k => ARMY[k].side === 'good'), EVIL = open.filter(k => ARMY[k].side === 'evil');
for (const g of GOOD) for (const e of EVIL) for (const scenario of ['to_the_death', 'domination', 'destroy_supplies']) {
  test(`NPC game ${g} vs ${e}, ${scenario}, runs to the end without errors`, async ({ app }) => {
    // NPC games: CI runners are about 5x slower than a local run (a game takes 50-75 s under load locally), so the caps are per game and generous; the timer still ends a stuck game
    test.setTimeout(300000);
    const { page, errors } = app;
    // the same game in every run, so a failure can be played again; the seed comes from the test's title
    await seedNpc(page, seedOf(test.info().title));
    const over = await page.evaluate(({ g, e, scenario }) => new Promise((res, rej) => {
      // the first Hero of each army that is allowed, with up to 8 warriors of its first warrior type
      const side = key => {
        const A = ARMY[key], hero = Object.keys(A.heroes).find(h => UNITS[h] && !UNITS[h].unique && UNITS[h].hero) || Object.keys(A.heroes)[0];
        const w = A.warriors.find(u => UNITS[u] && !UNITS[u].hero && !UNITS[u].crew);
        return { key, gen: UNITS[hero].name, warbands: [{ hero, opts: [], f: w ? [{ uid: w, n: 8 }] : [] }] };
      };
      const t = setTimeout(() => rej(new Error('game did not finish in time, phase ' + (ENGINE.G && ENGINE.G.phase) + ', turn ' + (ENGINE.G && ENGINE.G.turn) + ', prompt ' + (document.getElementById('modal').hidden ? 'none' : 'open'))), 240000);
      window.startGame({ limit: 500, scenario, sides: { good: side(g), evil: side(e) }, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 3 },
        { fast: true, training: true, onOver: o => { clearTimeout(t); res(o); } });
    }), { g, e, scenario });
    expect(['good', 'evil', null]).toContain(over.win);
    expect(over.vp.good).toBeGreaterThanOrEqual(0);
    expect(over.vp.evil).toBeGreaterThanOrEqual(0);
    expect(over.vp.good).toBeLessThanOrEqual(20);
    expect(over.vp.evil).toBeLessThanOrEqual(20);
    expect(errors).toEqual([]);
  });
}
