// A real click on the table, with the NPC holding the priority in the Fight Phase (Rules Manual p.33-35): the losing
// player taps the 3D picture where the model backs away. This needs the 3D picture, so the renderer is not stubbed.
const { test, expect, startSmall, dice } = require('./helpers');
const MT = [1, 2, 3, 4], ORC = [6, 7, 8, 9];
test.use({ render: true });
test.setTimeout(120000);

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
const pos = (page, id) => page.evaluate(id => { const m = ENGINE.G.models[id]; return { x: m.x, z: m.z }; }, id);

for (const [name, size] of [['desktop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 844 }]]) {
  test(`${name}: a real click behind the loser backs it away while the NPC has the priority`, async ({ app }) => {
    const { page } = app;
    await startSmall(page);
    await page.evaluate(() => { window.WT_TEST_BACKAWAY = ''; });
    await page.setViewportSize(size);
    await place(page, [[MT[0], 0, -10], [ORC[0], 0, -9]]);   // up the screen, away from the HUD at the bottom
    await dice(page, 1, 6, 1, 1, 1, 1);     // Evil wins the Duel
    await page.evaluate(() => { const G = ENGINE.G; G.ctrl.evil = 'ai'; G.phase = 'fight'; G.priority = 'evil'; G.active = 'evil'; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
    const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
    await expect(go.or(roll)).toBeVisible();
    if (await roll.isVisible()) await roll.click();
    await go.click();
    await expect.poll(() => page.evaluate(() => !!ENGINE.G.backPick)).toBe(true);
    await page.evaluate(() => { document.getElementById('modal').hidden = true; window.showScreen && window.showScreen(null); });
    // a legal line whose tap point is open table (the HUD covers the bottom of the screen), 2" out along it
    const target = await page.evaluate(() => {
      const G = ENGINE.G, m = G.models[G.backPick.id], cv = WT_RENDERER.domElement;
      for (const c of G.backPick.all) {
        const dx = c.x - m.x, dz = c.z - m.z, L = Math.hypot(dx, dz), tx = m.x + dx / L * 2, tz = m.z + dz / L * 2;
        const cam = WT_CAMERA, r = cv.getBoundingClientRect(); cam.updateMatrixWorld();
        const v = new THREE.Vector3(tx, 0, tz).project(cam), x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height;
        if (document.elementFromPoint(x, y) === cv) return { x, y, cx: c.x, cz: c.z };
      }
      return null;
    });
    expect(target).not.toBeNull();
    await page.mouse.click(target.x, target.y);
    await page.evaluate(() => window.__fight);
    const p = await pos(page, MT[0]);
    expect(Math.hypot(p.x - target.cx, p.z - target.cz)).toBeLessThan(.02);
    expect(p.z).toBeLessThan(-10.5);   // it went back, away from the Orc
    expect(await page.evaluate(() => !!ENGINE.G.backPick)).toBe(false);
    expect(app.errors).toEqual([]);
  });
}
