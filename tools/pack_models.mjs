/* Makes the GLB files in models/ small without a visible difference. Every file in models/ must go through this as its LAST
   step (tests/model-files.spec.js checks it).

     npm install --no-save @gltf-transform/core@4.5.1 @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0 sharp
     node tools/pack_models.mjs models/dale/new_file.glb …     packs these files in place
     node tools/pack_models.mjs                                 packs every file in models/ that is not packed yet
     node tools/pack_models.mjs --unpack in.glb out.glb         a plain copy, for the Python tools in tools/base/ (they cannot read packed files)

   What it does: vertices that are exactly equal are stored once; positions get 16 bits (about 0.001 mm on a figure), normals 10 and
   texture coordinates 14; the result is stored with EXT_meshopt_compression, which js/figmodel.js unpacks. Pictures become WebP
   at the lowest quality that stays within PSNR_MIN of the original, at the same size in pixels. Triangles are never removed, and
   node names (uniform_base, grass_top) stay. A packed file is skipped, so that its pictures do not lose quality twice. */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, dequantize, prune, quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const PSNR_MIN = 40.5, QUALITIES = [86, 90, 94], WORTH = .85;   // a picture is only replaced when it becomes at least 15% smaller
sharp.concurrency(1);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

async function smaller(image) {
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
  if (info.channels === 4) return null;   // see-through pictures stay as they are
  for (const quality of QUALITIES) {
    const out = await sharp(image).webp({ quality, smartSubsample: true, effort: 6 }).toBuffer();
    if (out.length > image.byteLength * WORTH) return null;
    const back = await sharp(out).removeAlpha().toColourspace(info.channels === 1 ? 'b-w' : 'srgb').raw().toBuffer();
    let sum = 0; for (let i = 0; i < data.length; i++) { const d = data[i] - back[i]; sum += d * d; }
    if (10 * Math.log10(65025 * data.length / Math.max(sum, 1)) >= PSNR_MIN) return out;
  }
  return null;
}

async function pack(file) {
  const doc = await io.read(file), root = doc.getRoot();
  if (root.listExtensionsUsed().some(e => e.extensionName === 'EXT_meshopt_compression')) return null;
  await doc.transform(dedup(), weld(), prune({ keepAttributes: true, keepLeaves: true }));
  for (const tex of root.listTextures()) {
    const out = await smaller(tex.getImage());
    if (out) tex.setImage(out).setMimeType('image/webp');
  }
  if (root.listTextures().some(t => t.getMimeType() === 'image/webp')) doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const before = fs.statSync(file).size, out = await io.writeBinary(doc);
  fs.writeFileSync(file, out);
  return [before, out.byteLength];
}

const args = process.argv.slice(2);
if (args[0] === '--unpack') {
  const doc = await io.read(args[1]);
  await doc.transform(dequantize());
  doc.getRoot().listExtensionsUsed().filter(e => e.extensionName === 'EXT_meshopt_compression').forEach(e => e.dispose());
  fs.writeFileSync(args[2], await io.writeBinary(doc));
} else {
  const models = path.join(import.meta.dirname, '..', 'models');
  const files = args.length ? args : fs.readdirSync(models, { recursive: true }).filter(f => f.endsWith('.glb')).map(f => path.join(models, f));
  for (const file of files) {
    const r = await pack(file);
    console.log(r ? `${file}  ${Math.round(r[0] / 1000)} -> ${Math.round(r[1] / 1000)} KB` : `${file}  packed already`);
  }
}
