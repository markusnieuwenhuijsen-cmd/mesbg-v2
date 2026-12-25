// GitHub Pages lets a browser keep each file for 10 minutes. A plain refresh must still run the newest code: every page load
// asks for the app's own files under a new address, in the order of index.html.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('./helpers');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const files = [...html.matchAll(/<script>freshFile\('([^']+)'\)<\/script>/g)].map(m => m[1]);

test.describe('over the web', () => {
  test.use({ http: true });
  test('a normal refresh asks for every script and the style sheet again', async ({ app }) => {
    const { page } = app;
    expect(html).not.toMatch(/<(script|link)[^>]+(src|href)="(js|css)\//);   // no file slips past freshFile()
    expect(html).not.toMatch(/document\.write\(`<script/);   // that loads the scripts one by one: seconds slower
    const loaded = () => page.evaluate(() => [...document.querySelectorAll('script[src], link[rel=stylesheet]')].map(e => e.src || e.href).filter(u => u.startsWith(location.origin)));
    const first = await loaded();
    expect(first.map(u => new URL(u).pathname.slice(1))).toEqual(files);
    await page.reload();
    await page.waitForFunction(() => window.ENGINE && window.startGame && window.AI);
    const second = await loaded();
    expect(second.map(u => new URL(u).pathname.slice(1))).toEqual(files);
    for (const u of second) expect(first).not.toContain(u);
    expect(app.errors).toEqual([]);
  });
});

test('opened from disk the files load without a stamp', async ({ app }) => {
  const urls = await app.page.evaluate(() => [...document.scripts].map(s => s.src).filter(u => u.startsWith('file:')));
  expect(urls.length).toBeGreaterThan(20);
  expect(urls.filter(u => u.includes('?'))).toEqual([]);
  expect(app.errors).toEqual([]);
});
