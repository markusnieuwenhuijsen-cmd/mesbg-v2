/* Collects everything the apps carry with them, in app/out/bundle:
     game/…       the game's own files, as they are in this commit
     files.json   { at, files: { path: git blob sha } }; the updater compares it with the newest version on GitHub
     vendor/…     the libraries and fonts that the web page loads from elsewhere, so the app also works offline
     vendor.json  { web address: { file, type } }
     start.html   the opening screen
   Run from anywhere: node app/tools/prepare.mjs */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'app/out/bundle');
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
const OURS = /^(index\.html$|css\/|js\/|img\/|models\/)/;   // the same rule is in updater.js and Store.java

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });

/* ---------- the game ---------- */
const files = {};
for (const line of git('ls-tree', '-r', '-z', 'HEAD').split('\0')) {
  const m = /^\d+ blob ([0-9a-f]{40})\t(.+)$/.exec(line);
  if (!m || !OURS.test(m[2])) continue;
  files[m[2]] = m[1];
  const to = path.join(out, 'game', m[2]);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, execFileSync('git', ['cat-file', 'blob', m[1]], { cwd: root, maxBuffer: 1 << 28 }));
}
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify({ at: new Date(git('log', '-1', '--format=%cI').trim()).toISOString(), files }));
fs.copyFileSync(path.join(root, 'app/shell/start.html'), path.join(out, 'start.html'));

/* ---------- libraries and fonts from elsewhere ---------- */
const vendor = {};
const add = (url, data, ext, type) => {
  const file = `vendor/${Object.keys(vendor).length}.${ext}`;
  fs.writeFileSync(path.join(out, file), data);
  vendor[url] = { file, type };
};
const text = Object.keys(files).filter(f => /\.(html|js|css)$/.test(f)).map(f => fs.readFileSync(path.join(out, 'game', f), 'utf8')).join('\n');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-vendor-'));
const got = {};
for (const url of new Set(text.match(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^'"`\s)]+/g))) {
  const [, pkg, file] = /\/npm\/((?:@[^/]+\/)?[^/@]+@[^/]+)\/(.+)$/.exec(url);
  if (!got[pkg]) {
    const [info] = JSON.parse(execFileSync('npm', ['pack', pkg, '--json', '--pack-destination', tmp], { encoding: 'utf8', shell: process.platform === 'win32' }));
    got[pkg] = path.join(tmp, pkg.replace(/\W/g, '_'));
    fs.mkdirSync(got[pkg]);
    execFileSync('tar', ['-xzf', path.basename(info.filename), '-C', path.basename(got[pkg])], { cwd: tmp });
  }
  add(url, fs.readFileSync(path.join(got[pkg], 'package', file)), 'js', 'text/javascript');
}
fs.rmSync(tmp, { recursive: true, force: true });

const need = async r => { if (!r.ok) throw new Error(`${r.status} for ${r.url}`); return r; };
// Google Fonts picks the file format by browser: ask as a recent Chrome, so it gives woff2
const chrome = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' };
for (const url of new Set(text.match(/https:\/\/fonts\.googleapis\.com\/css2[^'"`\s)]+/g))) {
  const css = await (await need(await fetch(url, { headers: chrome }))).text();
  add(url, css, 'css', 'text/css');
  for (const font of new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^'")\s]+/g))) {
    if (!vendor[font]) add(font, Buffer.from(await (await need(await fetch(font))).arrayBuffer()), 'woff2', 'font/woff2');
  }
}
fs.writeFileSync(path.join(out, 'vendor.json'), JSON.stringify(vendor));
console.log(`${Object.keys(files).length} game files, ${Object.keys(vendor).length} files from elsewhere`);
