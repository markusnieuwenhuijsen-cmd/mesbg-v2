// What the player sees of a roll: the value on the die, success and failure, and the Duel on a phone.
const { test, expect, startSmall, dice } = require('./helpers');

/* the die lies with the rolled face towards the player: the face whose normal points most to the screen */
const front = page => page.evaluate(() => [...document.querySelectorAll('#diceBody .dw')].map(d => {
  const m = new DOMMatrix(getComputedStyle(d.querySelector('.cube')).transform);
  const z = [...d.querySelectorAll('.f')].map(f => { const t = m.multiply(new DOMMatrix(getComputedStyle(f).transform)); return { z: t.m33, pips: f.querySelectorAll('b').length }; });
  return { label: +d.getAttribute('aria-label'), pips: z.sort((a, b) => b.z - a.z)[0].pips };
}));

test('each die shows the pips of the number rolled, also the 6', async ({ app }) => {
  const { page, errors } = app;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await startSmall(page);
  await page.evaluate(() => tray('Test', [1, 2, 3, 4, 5, 6].map(v => ({ label: 'Roll ' + v, side: v % 2 ? 'good' : 'evil', dice: [v], ok: v > 3, res: '' }))));
  const seen = await front(page);
  expect(seen.map(s => s.label)).toEqual([1, 2, 3, 4, 5, 6]);
  for (const s of seen) expect(s.pips).toBe(s.label);
  await expect(page.locator('#diceBody .dw.ok')).toHaveCount(3);
  await expect(page.locator('#diceBody .dw.no')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('a result above 6 keeps its number, and the number needed is marked', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  await page.evaluate(() => tray('Test', [{ label: 'To hit (4+)', side: 'good', dice: [7], ok: true, res: 'hit' }]));
  await expect(page.locator('#diceBody .dv')).toHaveText('7');
  await expect(page.locator('#diceBody .need')).toHaveText('4+');
});

test('the Priority roll stands side by side with the higher die lit', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  await page.evaluate(() => tray('Priority', [{ label: 'Good', side: 'good', dice: [2] }, { label: 'Evil', side: 'evil', dice: [5] }, { label: 'Chooses priority', side: 'n', dice: [], ok: true, res: 'Evil' }]));
  await expect(page.locator('#diceBody .vh.evil.won .vn')).toHaveText('5');
  await expect(page.locator('#diceBody .vh.good.won')).toHaveCount(0);
  await expect(page.locator('#diceBody .vend')).toContainText('Evil');
});

/* one To Wound roll of model 0 at an Orc Warrior (D4), Strength 4 unless given: what the dice tray and the battle log show */
const wound = (page, o, rolls) => page.evaluate(async ({ o, rolls }) => {
  const M = ENGINE.G.models, t = M.find(m => m.side === 'evil' && m.uid === 'orc_w' && m.alive), groups = [];
  window.WT_TEST_DICE = rolls; await ENGINE.woundRoll(Object.assign({ src: M[0], str: 4, tgt: t, strike: 1, noMight: 1, groups, label: 'Strike' }, o));
  tray('Test', groups);
  return [...document.querySelectorAll('#diceBody .da')].map(d => ({ die: +d.querySelector('.dw').getAttribute('aria-label'), plus: d.querySelector('.plus') ? d.querySelector('.plus').textContent : '', ok: !!d.querySelector('.dw.ok') }));
}, { o, rolls });

test('a To Wound bonus stands beside the number rolled, in the tray and in the battle log', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page);
  expect(await wound(page, { str: 2, mod: 2 }, [4])).toEqual([{ die: 4, plus: '(+2)', ok: true }]);   // S2 against D4 needs a 5
  expect(await wound(page, { mod: 1 }, [2])).toEqual([{ die: 2, plus: '(+1)', ok: false }]);
  expect(await wound(page, { mod: 0 }, [3])).toEqual([{ die: 3, plus: '', ok: false }]);
  expect(await wound(page, { mod: 2 }, [6])).toEqual([{ die: 6, plus: '(+2)', ok: true }]);
  expect(await wound(page, { mod: -1 }, [4])).toEqual([{ die: 4, plus: '(−1)', ok: false }]);
  await page.evaluate(() => { document.getElementById('logView').hidden = false; document.getElementById('lvDice').checked = true; renderLogView(); });
  await expect(page.locator('#lvBody .plus', { hasText: '(+2)' })).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('rolls on one line each keep their own bonus, and Might spent stands apart', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  const seen = await page.evaluate(() => {
    const g = (nat, mod, might) => ({ label: 'Strike (6+)', side: 'good', dice: [Math.min(6, nat + mod) + might], add: [{ nat, mod, might }], ok: true, res: 'wound' });
    tray('Test', [g(4, 2, 0), g(5, 0, 1), g(3, 1, 2)]);
    return [...document.querySelectorAll('#diceBody .roll')].map(r => [...r.querySelectorAll('.da')].map(d => d.textContent));
  });
  expect(seen).toEqual([['(+2)', '(+1 Might)', '(+1) (+2 Might)']]);
});

test('the Might question shows the roll and its bonus', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  await page.evaluate(() => { const M = ENGINE.G.models; M[0].M = 2; window.WT_TEST_DICE = [2]; window.__w = []; window.__p = ENGINE.woundRoll({ src: M[0], str: 4, tgt: M.find(m => m.uid === 'orc_w'), strike: 1, mod: 1, groups: window.__w, label: 'Strike' }); });
  await expect(page.locator('#box .needline .plus')).toHaveText('(+1)');
  await expect(page.locator('#box .needline')).toContainText('makes 3');
  await page.locator('#box [data-v="y"]').click();
  expect(await page.evaluate(async () => { await window.__p; return window.__w[0].add; })).toEqual([{ nat: 2, mod: 1, might: 1 }]);
});

/* the dice of the last roll in the tray: the number on each die, what stands beside it, and the outcome */
const lastRoll = page => page.evaluate(() => {
  const r = [...document.querySelectorAll('#diceBody .roll')].pop();
  return { dice: [...r.querySelectorAll('.dw')].map(d => { const p = d.nextElementSibling; return [+d.getAttribute('aria-label'), p && p.classList.contains('plus') ? p.textContent : '']; }), res: r.querySelector('em') ? r.querySelector('em').textContent : '' };
});

test('Might spent on a Resist Test stands beside the die it raised', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page);
  const resist = async (rolls, M) => {
    await page.evaluate(({ rolls, M }) => {
      const t = ENGINE.G.models.find(m => m.uid === 'cap_mt'), c = ENGINE.G.models.find(m => m.uid === 'orc_cap'), groups = [];
      Object.assign(t, { W: 2, M }); window.WT_TEST_DICE = rolls; window.__p = ENGINE.resist(c, t, 5, groups, 'transfix').then(ok => { tray('Magic', groups); return ok; });
    }, { rolls, M });
    await page.locator('#box [data-v="2"]').click();   // two dice
    if (M) await page.locator('#box [data-v="y"]').click();
    return page.evaluate(() => window.__p);
  };
  expect(await resist([1, 4], 2)).toBe(true);
  expect(await lastRoll(page)).toEqual({ dice: [[1, ''], [4, '(+1 Might)']], res: 'resisted' });
  expect(await resist([1, 4], 0)).toBe(false);
  expect(await lastRoll(page)).toEqual({ dice: [[1, ''], [4, '']], res: 'failed' });
  expect(errors).toEqual([]);
});

test('Might spent on a Casting Test, a Fate roll and a shot stands beside the number rolled', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page);
  const roll = async (rolls, go) => {
    await page.evaluate(({ rolls, go }) => {
      const M = ENGINE.G.models, h = M.find(m => m.uid === 'cap_mt'), o = M.find(m => m.uid === 'orc_w'); Object.assign(h, { M: 3, W: 2, F: 1, w: 2, x: 0, z: 0, alive: 1 }); Object.assign(o, { x: 0, z: 8 }); ENGINE.G.ver++;
      window.WT_TEST_DICE = rolls; const g = [];
      if (go === 'cast') window.__p = ENGINE.castResolve(h, 'renew', 5, 2, h);
      if (go === 'fate') window.__p = ENGINE.wound(h, 'rider', null, g).then(() => tray('Test', g));
      if (go === 'shot') { ENGINE.G.phase = 'shoot'; h.gear.missile = 'bow'; window.__p = ENGINE.doShoot(h, o); }
    }, { rolls, go });
    await page.locator('#box [data-v="y"]').click(); await page.evaluate(() => window.__p);
  };
  await roll([3, 2], 'cast'); expect(await lastRoll(page)).toEqual({ dice: [[3, '(+2 Might)'], [2, '']], res: 'cast' });
  await roll([3], 'fate'); expect(await lastRoll(page)).toEqual({ dice: [[3, '(+1 Might)']], res: 'saved' });
  await roll([2, 1], 'shot'); await expect(page.locator('#diceBody .roll').first().locator('.da')).toContainText('Might)');
  expect(errors).toEqual([]);
});

test('Might spent in the Duel stands beside the die, and the score counts it', async ({ app }) => {
  const { page, errors } = app;
  await startSmall(page);
  await page.evaluate(() => { const G = ENGINE.G, M = G.models, e = M.find(m => m.uid === 'orc_w'); Object.assign(M[0], { x: 21, z: 10, M: 2 }); Object.assign(e, { x: 21, z: 9 }); G.phase = 'fight'; ENGINE.pairCombats(); window.WT_TEST_DICE = [3, 2, 4]; window.__fight = ENGINE.openCombat(G.fights[0]); });
  await page.locator('#box [data-v="go"]').click();
  await page.locator('#box [data-might="0"]').click(); await page.locator('#box [data-might="0"]').click();
  await expect(page.locator('.duel .good .score')).toHaveText('5');
  await expect(page.locator('.duel .good .plus')).toHaveText('(+2 Might)');
  expect(await page.locator('.duel .good .dw').first().getAttribute('aria-label')).toBe('3');
  await expect(page.locator('.duel .evil .plus')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 393, height: 852 } });
  test('the Duel shows the dice of both sides and its button at once', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page);
    await page.evaluate(() => { const G = ENGINE.G, M = G.models; for (const [id, x, z] of [[0, 21, 10], [5, 21, 9]]) { M[id].x = x; M[id].z = z; } G.phase = 'fight'; ENGINE.pairCombats(); });
    await dice(page, 5, 3, 4, 2);
    await page.evaluate(() => { window.__fight = ENGINE.openCombat(ENGINE.G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await expect(go).toBeVisible();
    const inBox = await page.evaluate(() => { const b = document.getElementById('box').getBoundingClientRect(), g = document.getElementById('duelGo').getBoundingClientRect();
      return [...document.querySelectorAll('.duel .dw')].every(d => { const r = d.getBoundingClientRect(); return r.top >= b.top && r.bottom <= g.top; }) && g.bottom <= b.bottom && b.bottom <= innerHeight; });
    expect(inBox).toBe(true);
    await expect(page.locator('.duel .good .score')).toHaveText('5');
    await expect(page.locator('.duel .evil .score')).toHaveText('4');
    expect(errors).toEqual([]);
  });
});
