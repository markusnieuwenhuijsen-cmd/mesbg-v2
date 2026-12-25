// Every elf model's base must sit under its feet: no sculpt goes through the base top, and no sculpt
// sinks below the base bottom. Checked for each far and close GLB in models/ that the battle loads.
// Reads the files directly (node transforms and POSITION accessors), so it needs no browser.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const MODELS = path.join(__dirname, '..', 'models');
const ELF = /^(galadriel|celeborn|haldir|rumil|lor_|gal_|orophin|elrond|glorfindel|mirror|sword|spear|archer|sentinel|guard_gc)/;

function readGlb(file) {
  const b = fs.readFileSync(file);
  const jlen = b.readUInt32LE(12);
  const j = JSON.parse(b.slice(20, 20 + jlen).toString('utf8'));
  const binStart = 20 + jlen + 8;
  return { j, bin: b.slice(binStart) };
}

// world-space vertices of each node's mesh, as [name, x,y,z] triples in flat Float64Arrays
function worldVerts(file) {
  const { j, bin } = readGlb(file);
  const parent = {};
  j.nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
  const local = n => {
    if (n.matrix) return n.matrix.slice();
    const t = n.translation || [0, 0, 0], s = n.scale || [1, 1, 1];
    return [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, t[0], t[1], t[2], 1];   // column-major, no rotation in these files
  };
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const out = [];
  j.nodes.forEach((n, i) => {
    if (n.mesh === undefined) return;
    let W = local(n), k = i;
    while (parent[k] !== undefined) { k = parent[k]; W = mul(local(j.nodes[k]), W); }
    const name = n.name || '';
    for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], bv = j.bufferViews[a.bufferView];
      const off = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || (a.componentType === 5126 ? 12 : 6);
      const norm = a.normalized ? 1 / 32767 : 1;
      const cnt = a.count, v = new Float64Array(cnt * 3);
      for (let q = 0; q < cnt; q++) {
        const o = off + q * (stride < 6 ? 6 : stride);
        const x = a.componentType === 5126 ? bin.readFloatLE(o) : bin.readInt16LE(o) * norm;
        const y = a.componentType === 5126 ? bin.readFloatLE(o + 4) : bin.readInt16LE(o + 2) * norm;
        const z = a.componentType === 5126 ? bin.readFloatLE(o + 8) : bin.readInt16LE(o + 4) * norm;
        v[q * 3] = W[0] * x + W[4] * y + W[8] * z + W[12];
        v[q * 3 + 1] = W[1] * x + W[5] * y + W[9] * z + W[13];
        v[q * 3 + 2] = W[2] * x + W[6] * y + W[10] * z + W[14];
      }
      out.push({ name, v });
    }
  });
  return out;
}

test('every elf base sits under its feet, far and close', async () => {
  const files = fs.readdirSync(MODELS).filter(f => f.endsWith('.glb') && ELF.test(f)).sort();
  const rows = [];
  for (const f of files) {
    const parts = worldVerts(path.join(MODELS, f));
    const base = [], sculpt = [];
    for (const p of parts) (/^(shared_base|uniform_base|grass_top)$/.test(p.name) ? base : sculpt).push(p.v);
    if (!base.length) { rows.push({ name: f, error: 'no base' }); continue; }
    let baseTop = -Infinity, baseBot = Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const v of base) for (let i = 0; i < v.length; i += 3) {
      baseTop = Math.max(baseTop, v[i + 1]); baseBot = Math.min(baseBot, v[i + 1]);
      minX = Math.min(minX, v[i]); maxX = Math.max(maxX, v[i]); minZ = Math.min(minZ, v[i + 2]); maxZ = Math.max(maxZ, v[i + 2]);
    }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    let R = 0;
    for (const v of base) for (let i = 0; i < v.length; i += 3) R = Math.max(R, Math.hypot(v[i] - cx, v[i + 2] - cz));
    let inside = 0, through = 0, sculptMin = Infinity;
    for (const v of sculpt) for (let i = 0; i < v.length; i += 3) {
      sculptMin = Math.min(sculptMin, v[i + 1]);
      if (Math.hypot(v[i] - cx, v[i + 2] - cz) < R * 0.9) { inside++; if (v[i + 1] < baseTop - 0.03) through++; }
    }
    rows.push({ name: f, baseTop: +baseTop.toFixed(3), baseBot: +baseBot.toFixed(3), R: +R.toFixed(3), through, insideCount: inside, sculptMin: +sculptMin.toFixed(3) });
  }
  console.log(JSON.stringify(rows));
  const bad = rows.filter(r => r.error || r.sculptMin < r.baseBot - 0.02 || r.through > 0);
  expect(bad, 'bases that go through the model or sink under it: ' + JSON.stringify(bad)).toEqual([]);
});
