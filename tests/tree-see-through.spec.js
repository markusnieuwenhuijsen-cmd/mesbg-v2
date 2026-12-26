// Trees in the way of a model are drawn see-through; a model not yet on the table does not make a tree fade.
const { test, expect, openApp, startSmall } = require('./helpers');

test.use({ viewport: { width: 1280, height: 800 } });

async function setupWithTree(page) {  // returns the tree's index and the Gondor figure's id
  await openApp(page, { render: true });
  // a copy of the classic map with one extra tree, 3 inches in front of the Gondor figure at (-12, 12)
  await page.evaluate(() => { MAPS.tt = Object.assign({}, MAPS.classic, { id: 'tt', trees: MAPS.classic.trees.concat([[-12, 15, 1]]) }); });
  await startSmall(page, { map: 'tt' });
  await page.evaluate(() => window.showScreen(null));
  await page.evaluate(() => { const h = document.getElementById('hud'); if (h) h.hidden = true; });
  return page.evaluate(() => {
    const G = ENGINE.G; const alive = G.models.filter(q => q.alive);
    alive.forEach((q, i) => { q.reserve = false; q.undeployed = 0; q.x = -12 + (i % 4) * 4; q.z = q.side === 'good' ? 12 : -12; ENGINE.snap(q); });
    G.ver++; ENGINE.refresh();
    const ctl = ENGINE.cam.controls, cam = ENGINE.camera;
    ctl.target.set(-12, 0.6, 12); cam.position.set(-12, 6, 24); ctl.update(); cam.updateMatrixWorld();
    return { ti: ENGINE.TREES.findIndex(([x, z]) => x === -12 && z === 15), gid: alive[0].id };
  });
}

test('a tree between the camera and a model fades; the model stays drawn', async ({ page }) => {
  const { ti } = await setupWithTree(page);
  await page.waitForTimeout(800);
  const st = await page.evaluate(ti => ({ faded: ENGINE.TREE_FADE[ti].faded, op: ENGINE.TREE_FADE[ti].op }), ti);
  expect(st.faded).toBe(true);
  expect(st.op).toBeLessThan(.3);
  expect(st.op).toBeGreaterThan(0);
});

test('a model not yet deployed does not make a tree fade', async ({ page }) => {
  const { ti, gid } = await setupWithTree(page);
  // every model still off the table: the only ones behind the tree are not drawn, so nothing should fade
  await page.evaluate(() => {
    const G = ENGINE.G; G.models.forEach(q => { q.undeployed = 1; });
    G.phase = 'deploy'; G.ver++; ENGINE.refresh();
  });
  await page.waitForTimeout(800);
  const faded = await page.evaluate(ti => ENGINE.TREE_FADE[ti].faded, ti);
  expect(faded).toBe(false);
});

test('zoomed out, a model under the leaves shows too, with a stump where the tree stands; the eye view keeps the tree', async ({ page }) => {
  const { ti } = await setupWithTree(page);
  const look = () => page.evaluate(ti => { const t = ENGINE.TREE_FADE[ti]; return { faded: t.faded, stump: t.stump.visible, leaves: t.parts.fair.every(o => o.visible) }; }, ti);
  // from high above only the leaves lie over the model, right beside the trunk
  await page.evaluate(() => {
    const m = ENGINE.G.models.find(q => q.alive && q.side === 'good'); m.x = -12; m.z = 14.2; ENGINE.snap(m); ENGINE.G.ver++; ENGINE.refresh();
    ENGINE.cam.controls.target.set(0, 0, 2); ENGINE.camera.position.set(0, 45, 40); ENGINE.cam.controls.update();
  });
  await expect.poll(look, { timeout: 25000 }).toEqual({ faded: true, stump: true, leaves: false });
  await page.evaluate(() => { ENGINE.select(ENGINE.G.models.find(q => q.alive && q.side === 'good').id); document.getElementById('tEye').click(); });
  await page.evaluate(() => { const c = ENGINE.camera; c.position.set(-12, 1.2, 22); c.lookAt(-12, 1, 12); });
  await expect.poll(look, { timeout: 25000 }).toEqual({ faded: false, stump: false, leaves: true });
});
