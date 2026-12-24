// Quantize a far-distance GLB: positions, normals and UVs stored as small integers (KHR_mesh_quantization). Normals are kept.
// Usage: node quantize_far.cjs in.glb out.glb   (needs @gltf-transform/core, extensions and functions; not in the game's package.json)
const { NodeIO } = require('@gltf-transform/core');
const { KHRONOS_EXTENSIONS, EXTTextureWebP } = require('@gltf-transform/extensions');
const { quantize } = require('@gltf-transform/functions');
(async () => {
  const [src, dst] = process.argv.slice(2);
  const io = new NodeIO().registerExtensions([...KHRONOS_EXTENSIONS, EXTTextureWebP]);
  const doc = await io.read(src);
  await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
  await io.write(dst, doc);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
