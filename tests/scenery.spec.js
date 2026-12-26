// The scenery that is drawn (js/scenery.js) is dressing: sight lines keep using the plain shapes behind it.
const { test, expect, startSmall } = require('./helpers');
const ALL = ['classic', 'forest', 'ruins', 'pass', 'marsh'];

test('the dressing does not change what blocks sight', async ({ app }) => {
  const r = await app.page.evaluate(maps => {
    // everything that blocks sight, with its place and size
    const shapes = key => { MAP = null; setMap(key); return JSON.stringify(losMeshes.map(o => [o.userData.label, o.userData.pid, o.matrixWorld.elements, o.geometry.type, o.geometry.parameters])); };
    const real = Object.assign({}, SCENERY), out = {};
    for (const key of maps) {
      Object.assign(SCENERY, real); const dressed = shapes(key);
      // the same battlefield with all dressing left out
      const none = () => new THREE.Group();
      Object.assign(SCENERY, { masonry: none, barricade: none, rocks: none, water: none, limbs: none, twigs: none, crown: () => [], pine: () => [] });
      out[key] = { same: shapes(key) === dressed, n: losMeshes.length };
    }
    Object.assign(SCENERY, real); return out;
  }, ALL);
  for (const key of ALL) { expect(r[key].n, key).toBeGreaterThan(20); expect(r[key].same, `${key}: sight lines with and without dressing`).toBe(true); }
});

test('grass is folded away under a base and comes back when the model has left', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  const r = await page.evaluate(() => {
    const tufts = terrG.children.filter(o => o.isInstancedMesh && o.count > 1000).sort((a, b) => b.count - a.count)[0], y = i => tufts.instanceMatrix.array[i * 16 + 13];
    const x = tufts.instanceMatrix.array[12], z = tufts.instanceMatrix.array[14], before = y(0);
    SCENERY.trample([{ x, z, r: .5 }]); const under = y(0);
    SCENERY.trample([]); return { before, under, after: y(0) };
  });
  expect(r.under).toBeLessThan(-1);
  expect(r.after).toBe(r.before);
});

test('a bush in the woods makes room for a model beside it, also when it does not touch the base', async ({ app }) => {
  const { page } = app;
  await startSmall(page, { map: 'forest' });
  const r = await page.evaluate(() => {
    const near = d => terrG.children.filter(o => o.isInstancedMesh && o.castShadow).map(o => {
      const a = o.instanceMatrix.array, x = a[12], z = a[14]; SCENERY.trample([{ x: x + d, z, r: .5 }]); const y = a[13]; SCENERY.trample([]); return y; });
    return { beside: Math.min(...near(.8)), away: Math.min(...near(1.2)) };
  });
  expect(r.beside).toBeLessThan(-1);
  expect(r.away).toBeGreaterThan(-1);
});

test.describe('drawn', () => {
  test.use({ render: true, viewport: { width: 320, height: 200 } });
  test('every battlefield draws without an error in a shader, and shadows follow a change of the battle', async ({ app }) => {
    const { page, errors } = app;
    for (const map of ALL) {
      await startSmall(page, { map });
      await page.evaluate(() => { SCENERY.tick(1234); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); });
    }
    const fresh = await page.evaluate(() => {
      tweens.length = 0; const at = 1e9; freshShadows(at); renderer.shadowMap.needsUpdate = false;
      freshShadows(at + 10); const idle = renderer.shadowMap.needsUpdate;
      ENGINE.G.ver++; freshShadows(at + 20); return { idle, changed: renderer.shadowMap.needsUpdate };
    });
    expect(fresh).toEqual({ idle: false, changed: true });
    expect(errors).toEqual([]);
  });
});
