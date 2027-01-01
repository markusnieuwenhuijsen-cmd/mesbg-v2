// The gold band of a Back Away (Rules Manual p.33-35): every legal 1″ line is marked outside the model's own base, a tap on
// the band is taken, and a tap towards a blocked side says so. A mounted Elrond, hemmed in, against the NPC at normal speed.
const { test, expect, startSmall } = require('./helpers');
test.use({ render: true });
test.setTimeout(180000);
const sides = {
  good: { key: 'RIV', gen: 'Elrond, Master of Rivendell', warbands: [{ hero: 'elrond', opts: ['horse'], f: [{ uid: 'riv_knight', n: 3 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
// opts.hemmed: Knights and a low wall leave a few lines only; the flash texts only show at normal speed (not fast)
async function lose(page, hemmed) {
  return page.evaluate(async ({ sides, hemmed }) => {
    window.WT_TEST_BACKAWAY = '';
    window.startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', sides, ctrl: { good: 'human', evil: 'human' } }, {});
    const E = ENGINE, G = E.G;
    for (const k of ['WALLS', 'LEDGES', 'TREES', 'ROCKS', 'LOWWALLS']) E[k].length = 0;
    G.models.forEach((m, i) => { m.x = -20 + i * 2; m.z = m.side === 'good' ? 22 : -22; });
    const L = G.models.find(m => m.uid === 'elrond'), k = G.models.filter(m => m.uid === 'riv_knight'), e = G.models.filter(m => m.uid === 'orc_w');
    L.x = 0; L.z = 0; e[0].x = -1.2; e[0].z = -.47;
    if (hemmed) { E.LOWWALLS.push([-2, .84, 5, 1.24, .6]); k[0].x = -.35; k[0].z = -1.56; k[1].x = -2.6; k[1].z = -.1; }
    G.dep = null; G.turn = 5; G.phase = 'fight'; G.priority = G.active = 'evil'; G.fights = [{ good: [L.id], evil: [e[0].id], sup: { good: [], evil: [] } }]; G.ver++;
    window.showScreen(null); document.getElementById('modal').hidden = true;
    window.__r = 'wait'; E.pickBackAway(L, [e[0]]).then(r => { window.__r = r; });
    G.ctrl.evil = 'ai'; await new Promise(r => setTimeout(r, 50));
    return { id: L.id, r: L.r, all: G.backPick.all.map(c => [c.x, c.z]) };
  }, { sides, hemmed });
}
async function tap(page, x, z) {
  const s = await page.evaluate(([x, z]) => {
    const cv = WT_RENDERER.domElement, r = cv.getBoundingClientRect(); WT_CAMERA.updateMatrixWorld();
    const v = new THREE.Vector3(x, 0, z).project(WT_CAMERA), sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height;
    return { sx, sy, hit: document.elementFromPoint(sx, sy) === cv };
  }, [x, z]);
  expect(s.hit, 'the table point is open to a click').toBe(true);
  await page.mouse.click(s.sx, s.sy);
}

test('every legal line of a mounted Elrond is marked, outside his base', async ({ app }) => {
  const { page } = app;
  for (const hemmed of [false, true]) {
    const b = await lose(page, hemmed);
    expect(b.all.length).toBeGreaterThan(0);
    const marks = await page.evaluate(id => {
      const m = ENGINE.G.models[id];
      return ENGINE.backG.children.map(c => { const p = c.geometry.attributes.position; let near = 9; for (let i = 0; i < p.count; i++) near = Math.min(near, Math.hypot(p.getX(i) - m.x, p.getZ(i) - m.z)); return near; });
    }, b.id);
    expect(marks.length).toBe(b.all.length);
    expect(Math.min(...marks)).toBeGreaterThan(b.r);
  }
  expect(app.errors).toEqual([]);
});

test('hemmed in: a tap towards a blocked side says so, a tap on the band moves him', async ({ app }) => {
  const { page } = app;
  const b = await lose(page, true);
  await page.waitForTimeout(1500); await page.screenshot({ path: 'test-results/backaway-band.png' });
  // the message goes away by itself, and a slow machine that draws the table may look too late: keep every text of the hint
  await page.evaluate(() => { window.__hints = []; new MutationObserver(() => window.__hints.push(document.getElementById('hint').textContent)).observe(document.getElementById('hint'), { childList: true, characterData: true, subtree: true }); });
  await tap(page, -1.6, .5);   // towards the Orc and the Knights
  await expect.poll(() => page.evaluate(() => window.__hints.join('\n'))).toContain('cannot Back Away in that direction');
  expect(await page.evaluate(() => window.__r)).toBe('wait');
  const [x, z] = b.all[0], a = Math.atan2(x, z);
  await tap(page, Math.sin(a) * (b.r + .3), Math.cos(a) * (b.r + .3));
  await expect.poll(() => page.evaluate(() => window.__r)).toMatchObject({ x, z });
  expect(await page.evaluate(() => ENGINE.backG.children.length)).toBe(0);
  expect(app.errors).toEqual([]);
});
