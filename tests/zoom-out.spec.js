// Zoomed out, the dark wooden board under the cloth must not come through the grass in stripes (depth buffer too coarse).
const { test, expect, startSmall } = require('./helpers');

test.describe('zoomed out as far as it goes', () => {
  test.use({ render: true, viewport: { width: 390, height: 844 } });   // a phone held upright goes furthest back

  test('the wooden board does not come through the cloth', async ({ app }) => {
    const { page } = app;
    await startSmall(page);
    const r = await page.evaluate(() => {
      homeCam('good');
      const d = controls.maxDistance, out = [];
      // the board gets a colour that is nowhere else, and a small picture keeps this fast without a GPU
      const board = scene.children.find(o => o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width === BOARD + 1.6);
      const old = board.material; board.material = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false });
      const w = 195, h = 422, rt = new THREE.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4);
      const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
      for (const tilt of [1.2, .8]) {
        camera.position.set(0, d * Math.sin(tilt), d * Math.cos(tilt)); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); fitNear();
        renderer.setRenderTarget(rt); renderer.render(scene, camera);
        renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); renderer.setRenderTarget(null);
        let seen = 0, through = 0;
        const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4; if (!(px[i] > 200 && px[i + 1] < 60 && px[i + 2] > 200)) continue;
          seen++;
          ray.setFromCamera({ x: (x + .5) / w * 2 - 1, y: (y + .5) / h * 2 - 1 }, camera);
          if (ray.ray.intersectPlane(plane, hit) && Math.abs(hit.x) < HALF - 1 && Math.abs(hit.z) < HALF - 1) through++;
        }
        out.push({ seen, through });
      }
      renderer.shadowMap.enabled = shadows; board.material = old; rt.dispose();
      return out;
    });
    for (const v of r) { expect(v.seen, 'the edge of the board is in view').toBeGreaterThan(20); expect(v.through).toBe(0); }
  });

  test('close to the table nothing is cut off: the near plane comes back in', async ({ app }) => {
    const { page } = app;
    await startSmall(page);
    const near = await page.evaluate(() => {
      const at = (x, y, z) => { camera.position.set(x, y, z); fitNear(); return camera.near; };
      return { far: at(0, 120, 90), close: at(0, 3, 4), side: at(0, 2, 40) };
    });
    expect(near.far).toBeGreaterThan(20);
    expect(near.close).toBe(.05);
    expect(near.side).toBeCloseTo(1, 1);   // 2 inches above the table top, so 1
  });
});
