// The files in models/: GitHub Pages serves at most 1 GB, and every army has to fit. So each file is packed, each file is used, and
// no file is there twice. Reads the files directly, so it needs no browser.
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PACKED } = require('./glb');

const ROOT = path.join(__dirname, '..');
const files = fs.readdirSync(path.join(ROOT, 'models'), { recursive: true }).filter(f => f.endsWith('.glb')).map(f => 'models/' + f.split(path.sep).join('/')).sort();

// the files that the game can load: the table that figmodel.js and all army files build together
function used() {
  const box = { THREE: { Vector3: class { } }, location: {} }; box.window = box; vm.createContext(box);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const [, f] of html.matchAll(/freshFile\('(js\/fig[^']+)'\)/g)) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f });
  const out = new Set();
  for (const unit of Object.values(box.FigFiles.table())) for (const k of Object.values(unit)) if (k && k.far) { out.add(k.far); out.add(k.close); }
  return [...out].sort();
}

test('every model file is used by a unit, and every unit has its files', () => {
  expect(files).toEqual(used());
});

test('every model file is packed with tools/pack_models.mjs, and none is there twice', () => {
  const seen = {}, loose = [], twice = [];
  for (const f of files) {
    const b = fs.readFileSync(path.join(ROOT, f));
    expect(b.toString('ascii', 0, 4), f).toBe('glTF');
    const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    if (!(j.extensionsRequired || []).includes(PACKED)) loose.push(f);
    const h = crypto.createHash('md5').update(b).digest('hex');
    if (seen[h]) twice.push([seen[h], f]); else seen[h] = f;
  }
  expect(loose, 'run node tools/pack_models.mjs').toEqual([]);
  expect(twice, 'let both units name one file').toEqual([]);
});

test('the models leave room under the 1 GB that GitHub Pages allows', () => {
  const mb = files.reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0) / 1e6;
  console.log(`${files.length} model files, ${Math.round(mb)} MB`);
  expect(mb).toBeLessThan(900);
});
