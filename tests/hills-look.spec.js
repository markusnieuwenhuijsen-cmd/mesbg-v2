// Hills must be recognisable from above, because height matters to archers: their slopes and tops look different from flat ground.
const { test, expect, startSmall } = require('./helpers');

test.describe('the ground drawn', () => {
  test.use({ render: true, viewport: { width: 400, height: 300 } });

  test('seen straight from above, a hill has steps on its slope and a colour of its own on top', async ({ app }) => {
    const { page, errors } = app;
    for (const map of ['classic', 'forest', 'pass', 'marsh']) {
      await startSmall(page, { map });
      const r = await page.evaluate(() => {
        // only the ground, without shadows, in a small picture: 8 pixels per inch
        const S = 384, rt = new THREE.WebGLRenderTarget(S, S), px = new Uint8Array(S * S * 4), cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 100);
        cam.position.set(0, 50, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
        const shown = scene.children.map(o => o.visible), shadows = renderer.shadowMap.enabled;
        scene.children.forEach(o => { if (o !== ground && !o.isLight) o.visible = false; }); renderer.shadowMap.enabled = false;
        renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px); renderer.setRenderTarget(null);
        scene.children.forEach((o, i) => { o.visible = shown[i]; }); renderer.shadowMap.enabled = shadows; rt.dispose();
        const at = (x, z) => { const i = (Math.floor((HALF - z) * 8) * S + Math.floor((x + HALF) * 8)) * 4; return [px[i], px[i + 1], px[i + 2]]; };
        // the average colour of a ring, and how much the rings differ from each other going up the slope
        const ring = (h, d) => { const s = [0, 0, 0]; let n = 0; for (let a = 0; a < 6.28; a += .05) { const x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; if (Math.abs(x) > 23.5 || Math.abs(z) > 23.5 || areaAt(x, z)) continue; at(x, z).forEach((v, i) => { s[i] += v; }); n++; } return n ? s.map(v => v / n) : null; };
        const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
        const h = HILLS.slice().sort((a, b) => b.h - a.h).find(h => h.r < 8), rings = [];
        for (let d = .3; d < h.r * 1.1; d += .15) { const c = ring(h, d); if (c) rings.push(lum(c)); }
        let steps = 0; for (let i = 3; i < rings.length - 3; i++) if (rings[i] < rings[i - 3] - 3 && rings[i] < rings[i + 3] - 3) steps++;
        return { steps, spread: Math.max(...rings) - Math.min(...rings) };
      });
      expect(r.steps, `${map}: dark steps on the slope`).toBeGreaterThan(0);
      expect(r.spread, `${map}: contrast between the rings`).toBeGreaterThan(12);
    }
    expect(errors).toEqual([]);   // a mistake in the ground's shader is reported here
  });
});
