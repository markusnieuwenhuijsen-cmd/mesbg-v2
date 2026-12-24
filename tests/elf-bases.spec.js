// Every elf model's base must sit under its feet: no sculpt goes through the base top, and no sculpt
// sinks below the base bottom. Checked for each far and close file in models/ (the files the battle loads).
const { test, expect, openApp } = require('./helpers');
const fs = require('fs');
const path = require('path');

const MODELS = path.join(__dirname, '..', 'models');
const ELF = /^(galadriel|celeborn|haldir|rumil|lor_|gal_|orophin|elrond|glorfindel|mirror|sword|spear|archer|sentinel|guard_gc)/;

test('every elf base sits under its feet, far and close', async ({ page }) => {
  test.setTimeout(300000);
  await openApp(page, { render: true, http: true });
  const files = fs.readdirSync(MODELS).filter(f => f.endsWith('.glb') && ELF.test(f)).sort();
  const rows = await page.evaluate(async (names) => {
    const out = [];
    for (const name of names) {
      const gl = await new Promise((ok, bad) => new THREE.GLTFLoader().load('http://wartable.test/models/' + name, ok, undefined, bad));
      const scene = gl.scene; scene.updateMatrixWorld(true);
      const base = [], sculpt = [];
      scene.traverse(o => {
        if (!o.isMesh) return;
        const isBase = /^(shared_base|grass_top|ground)$/.test(o.name);
        const pos = o.geometry.attributes.position; const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          (isBase && o.name !== 'ground' ? base : sculpt).push([v.x, v.y, v.z]);
        }
      });
      if (!base.length) { out.push({ name, error: 'no base' }); continue; }
      const minOf = (arr, f) => arr.reduce((a, p) => Math.min(a, f(p)), Infinity);
      const maxOf = (arr, f) => arr.reduce((a, p) => Math.max(a, f(p)), -Infinity);
      const baseTop = maxOf(base, p => p[1]);
      const baseBot = minOf(base, p => p[1]);
      const cx = (minOf(base, p => p[0]) + maxOf(base, p => p[0])) / 2;
      const cz = (minOf(base, p => p[2]) + maxOf(base, p => p[2])) / 2;
      const R = maxOf(base, p => Math.hypot(p[0] - cx, p[2] - cz));
      const inside = sculpt.filter(p => Math.hypot(p[0] - cx, p[2] - cz) < R * 0.9);
      const through = inside.filter(p => p[1] < baseTop - 0.03).length;
      const sculptMin = minOf(sculpt, p => p[1]);
      out.push({ name, baseTop: +baseTop.toFixed(3), baseBot: +baseBot.toFixed(3), R: +R.toFixed(3),
        through, insideCount: inside.length, sculptMin: +sculptMin.toFixed(3) });
    }
    return out;
  }, files);
  console.log(JSON.stringify(rows));
  const bad = rows.filter(r => r.error || r.sculptMin < r.baseBot - 0.02 || r.through > 0);
  expect(bad, 'bases that go through the model or sink under it: ' + JSON.stringify(bad)).toEqual([]);
});
