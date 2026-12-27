// Reads a model file for the tests that look inside one. The files in models/ are packed (tools/pack_models.mjs): the meshes
// are unpacked here with the same decoder as the game uses. Gives { j, bin }: the JSON part, and the bytes its bufferViews point into.
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'node_modules', 'three', 'examples', 'js', 'libs', 'meshopt_decoder.js');
// run as the script it is in the browser: it leaves its decoder under a global name
const MeshoptDecoder = new Function(fs.readFileSync(file, 'utf8') + '\nreturn MeshoptDecoder;')();

const PACKED = 'EXT_meshopt_compression';

async function readGlb(file) {
  await MeshoptDecoder.ready;
  const b = fs.readFileSync(file), jlen = b.readUInt32LE(12);
  const j = JSON.parse(b.slice(20, 20 + jlen).toString('utf8')), raw = b.slice(20 + jlen + 8);
  const parts = []; let at = 0;
  for (const v of j.bufferViews) {
    const x = v.extensions && v.extensions[PACKED];
    let data = raw.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    if (x) {
      data = Buffer.alloc(x.count * x.byteStride);
      const out = new Uint8Array(x.count * x.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, new Uint8Array(raw.slice(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength)), x.mode, x.filter);
      data.set(out);
    }
    v.byteOffset = at; parts.push(data); at += data.length;
    if (at % 4) { parts.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; }
  }
  return { j, bin: Buffer.concat(parts) };
}
module.exports = { readGlb, PACKED };
