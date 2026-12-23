// Shared helpers: open the real index.html in headless Chromium, with the CDN files served
// from node_modules so the tests run offline, and with control over the dice.
const path = require('path');
const fs = require('fs');
const { test: base, expect } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
const THREE_DIR = path.join(ROOT, 'node_modules', 'three');
const APP_URL = 'file://' + path.join(ROOT, 'index.html');

async function openApp(page, opts = {}) {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e)));
  // the sculpted figure files (models/*.glb) are git-ignored, so a 404 for them is expected where they are missing
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const url = (m.location() && m.location().url) || '';
    if (/\/models\/.*\.glb$/.test(url) && /404/.test(m.text())) return;
    errors.push(m.text());
  });
  // three.js from the local npm package instead of jsDelivr
  await page.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**', route => {
    const rel = new URL(route.request().url()).pathname.replace('/npm/three@0.147.0/', '');
    const file = path.join(THREE_DIR, rel);
    if (!file.startsWith(THREE_DIR) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(file) });
  });
  // no fonts, no PeerJS, no outside calls at all
  await page.route(url => !url.href.startsWith('file:') && !url.href.startsWith('https://cdn.jsdelivr.net/npm/three@'), route => {
    const u = route.request().url();
    if (u.includes('fonts.googleapis.com')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    return route.abort();
  });
  // the save tests refresh the page: like the real site they need a web address, or the browser forgets the tab's own notes
  if (opts.http) await page.route('http://wartable.test/**', route => {
    const file = path.join(ROOT, new URL(route.request().url()).pathname);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, contentType: { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' }[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  // Fate is optional: by default the tests spend it without the prompt; tests of the prompt switch this off
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('WT_KEEP')) localStorage.clear(); } catch (e) { } window.WT_TEST_FATE = 'auto'; });
  await page.goto(opts.http ? 'http://wartable.test/index.html' : APP_URL);
  await page.waitForFunction(() => window.ENGINE && window.startGame && window.AI);
  // The rules do not need the 3D picture. Without a GPU (as on GitHub's test machines) drawing
  // it is slow, so the tests skip drawing unless they ask for it.
  if (!opts.render) await page.evaluate(() => { window.WT_RENDERER.render = () => { }; });
  return errors;
}

// A small battle: one Hero and some warriors per side. Pieces are placed by the tests.
const SMALL = {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [{ hero: 'cap_mt', opts: [], f: [{ uid: 'w_mt', n: 4 }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};

/* Start a game and clear the table: every model is parked off the board, far from objectives,
   until a test puts it down with put(). Both sides are played by hand, so the NPC never acts,
   and the game starts in the Move Phase of turn 1 with Good to act. */
async function startSmall(page, opts = {}) {
  await page.evaluate(({ sides, scenario, map }) => {
    window.startGame({ limit: 500, scenario, map, sides, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
    const G = ENGINE.G;
    G.models.forEach((m, i) => { m.x = -20 + i * 2; m.z = m.side === 'good' ? 40 : -40; });
    G.turn = 1; G.priority = 'good'; G.active = 'good'; G.phase = 'move'; G.mv = { sub: 'normal', queue: [], hero: null }; G.ver++;
    document.getElementById('modal').hidden = true;
  }, { sides: opts.sides || SMALL, scenario: opts.scenario || 'to_the_death', map: opts.map || 'classic' });
}

/* Queue dice results: the next d6 rolls return these values, in order. */
async function dice(page, ...values) { await page.evaluate(v => { window.WT_TEST_DICE = v; }, values); }
async function diceLeft(page) { return page.evaluate(() => (window.WT_TEST_DICE || []).length); }

/* Put a model on the table and return its id. which: { side, uid, n } picks the n-th model of that unit. */
async function put(page, which, x, z) {
  return page.evaluate(({ which, x, z }) => {
    const G = ENGINE.G;
    const m = G.models.filter(o => o.side === which.side && (!which.uid || o.uid === which.uid))[which.n || 0];
    m.x = x; m.z = z; m.alive = 1; G.ver++;
    return m.id;
  }, { which, x, z });
}

const test = base.extend({
  render: [false, { option: true }],
  http: [false, { option: true }],
  app: async ({ page, render, http }, use) => {
    const errors = await openApp(page, { render, http });
    await use({ page, errors });
  }
});

module.exports = { test, expect, openApp, startSmall, dice, diceLeft, put, SMALL };
