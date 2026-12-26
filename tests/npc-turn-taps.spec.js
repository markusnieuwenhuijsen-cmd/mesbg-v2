// The human's taps on the table are read while the NPC holds the priority (the board is locked for everything else).
// Each choice here is played with the NPC active and a real click on the 3D picture (Rules Manual p.33-35, p.89 etc).
const { test, expect, startSmall } = require('./helpers');
test.use({ render: true });
test.setTimeout(120000);
const SLOW = { timeout: 30000 };   // one picture can take seconds without a GPU, and a click is only handled between two pictures
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];

// the screen point of a table point; the test fails if the HUD covers it, so a real click is what is tested
async function clickTable(page, x, z) {
  const s = await page.evaluate(([x, z]) => {
    const cv = WT_RENDERER.domElement, r = cv.getBoundingClientRect(); WT_CAMERA.updateMatrixWorld();
    const v = new THREE.Vector3(x, 0, z).project(WT_CAMERA), sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height;
    return { sx, sy, hit: document.elementFromPoint(sx, sy) === cv };
  }, [x, z]);
  expect(s.hit, 'the table point is open to a click').toBe(true);
  await page.mouse.click(s.sx, s.sy);
}
async function openTable(page) {
  await page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; window.showScreen && window.showScreen(null); document.getElementById('modal').hidden = true; });
}
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z }; }, id);

test.beforeEach(async ({ app }) => { await startSmall(app.page); await openTable(app.page); });

test('Heroic Combat: the human moves the winner by a real click while the NPC has the priority', async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => { const G = ENGINE.G; G.models[1].x = 0; G.models[1].z = -10; G.models[6].x = 0; G.models[6].z = -30; G.ver++; G.ctrl.evil = 'ai'; G.phase = 'fight'; G.priority = 'evil'; G.active = 'evil'; ENGINE.startHcMove([1], 0, 'Heroic Combat'); });
  await expect.poll(() => page.evaluate(() => !!ENGINE.G.hcMove), SLOW).toBe(true);
  await clickTable(page, 0, -12);
  await expect.poll(() => page.evaluate(() => !ENGINE.G.hcMove), SLOW).toBe(true);
  const p = await pos(page, MT[0]);
  expect(p.z).toBeCloseTo(-12, 1);
  expect(app.errors).toEqual([]);
});

test('Temptation of Sauron: the caster\'s player places the enemy model by a real click while the NPC has the move', async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => { const G = ENGINE.G; G.models[1].x = 0; G.models[1].z = -10; G.models[6].x = 0; G.models[6].z = -20; G.ctrl.evil = 'ai'; G.phase = 'move'; G.priority = 'evil'; G.active = 'evil'; G.compel = { caster: 1, target: 6, full: 2, done: () => { window.__led = 1; } };   // as temptMove() leaves it
    G.ver++; });
  await expect.poll(() => page.evaluate(() => !!ENGINE.G.compel), SLOW).toBe(true);
  await clickTable(page, 0, -22);
  await expect.poll(() => page.evaluate(() => !ENGINE.G.compel), SLOW).toBe(true);
  const p = await pos(page, ORC[0]);
  expect(p.z).toBeCloseTo(-22, 1);
  expect(await page.evaluate(() => window.__led)).toBe(1);   // the NPC's turn goes on
  expect(app.errors).toEqual([]);
});

test('a tap on open table with no choice pending changes nothing while the NPC has the priority', async ({ app }) => {
  const { page } = app;
  await page.evaluate(() => { const G = ENGINE.G; G.models[1].x = 0; G.models[1].z = -10; G.ctrl.evil = 'ai'; G.phase = 'move'; G.priority = 'evil'; G.active = 'evil'; G.ver++; });
  const before = await pos(page, MT[0]);
  await clickTable(page, 0, -25);
  await page.waitForTimeout(300);
  expect(await pos(page, MT[0])).toEqual(before);
  expect(await page.evaluate(() => !!ENGINE.G.compel || !!ENGINE.G.backPick || !!ENGINE.G.hcMove)).toBe(false);
  expect(app.errors).toEqual([]);
});
