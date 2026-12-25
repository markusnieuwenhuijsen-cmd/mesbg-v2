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
