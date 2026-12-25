// Legions of Mordor sculpted files: each file exists, is a GLB and is named in models/SOURCES.md.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const figs = fs.readFileSync(path.join(ROOT, 'js/figs/legions-of-mordor.js'), 'utf8');
const sources = fs.readFileSync(path.join(ROOT, 'models/SOURCES.md'), 'utf8');

test('every Legions of Mordor file is a GLB and has its source note', () => {
  const files = [...new Set([...figs.matchAll(/one\('(lom_[^']+)'\)/g)].map(m => 'models/' + m[1]))];
  expect(files.length).toBeGreaterThan(40);
  for (const rel of files) {
    const p = path.join(ROOT, rel + '.glb');
    expect(fs.existsSync(p), rel).toBeTruthy();
    expect(fs.readFileSync(p).slice(0, 4).toString(), rel).toBe('glTF');
    expect(sources.includes(path.basename(rel) + '.glb'), rel).toBeTruthy();
  }
});
