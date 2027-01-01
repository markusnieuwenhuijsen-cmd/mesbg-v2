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
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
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
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('WT_KEEP')) localStorage.clear(); } catch (e) { } window.WT_TEST_FATE = 'auto'; window.WT_TEST_BACKAWAY = 'auto'; window.WT_TEST_SHOUT = 'auto'; window.WT_TEST_ORDER = 'auto'; window.WT_TEST_AIMCAV = 'auto'; window.WT_TEST_ROLL = 'auto'; window.WT_TEST_SOUND = 'off'; });
  // The rules do not need the 3D picture. Without a GPU (as on GitHub's test machines) drawing
  // it is slow, so the tests skip drawing unless they ask for it: from the very first picture, the moment the app makes its renderer.
  if (!opts.render) await page.addInitScript(() => {
    let r; Object.defineProperty(window, 'WT_RENDERER', { configurable: true, get: () => r, set: v => { r = v; v.render = () => { }; } });
  });
  await page.goto(opts.http ? 'http://wartable.test/index.html' : APP_URL);
  await page.waitForFunction(() => window.ENGINE && window.startGame && window.AI);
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

// NPC games choose with Math.random, so a seeded generator lets a game repeat exactly. The seed is taken from the test title,
// so each test plays the same game in every run. The seed is also set for page loads after a refresh (addInitScript).
function seedOf(title) { return [...title].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0; }
async function seedNpc(page, seed) {
  const src = `(() => { let s = ${seed >>> 0}; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()`;
  await page.addInitScript({ content: src });
  await page.evaluate(src);
}
/* an empty table without terrain, everyone far off it and from each other. In the page: g(uid, n) finds a model, at(uid, x, z, n) puts one down,
   gap(a, b, d) stands a at d inches (edge to edge) from b, away() clears the table again */
async function emptyTable(page, sides) {
  await startSmall(page, { sides });
  await page.evaluate(() => {
    for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS', 'LEDGES']) ENGINE[k].length = 0;
    ENGINE.bucketAreas();
    window.away = () => ENGINE.G.models.forEach((m, i) => { m.x = 200 + i * 30; m.z = 200; m.st = {}; m.fx = {}; m.prone = 0; m.paralysed = 0; m.ablaze = 0; m.alive = 1; m.slain = 0; m.w = m.wMax; }); away(); ENGINE.G.ver++;
    window.g = (u, n = 0) => ENGINE.G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; ENGINE.G.ver++; return m; };
    window.gap = (a, b, d) => { a.x = b.x; a.z = b.z + a.r + b.r + d; ENGINE.G.ver++; };
  });
}
/* what the builder shows of one army list, for the comparison with Tabletop Admiral: "points|tier|options", the profiles of the units named in fresh, and rules without a text */
const listOf = (page, key, fresh) => page.evaluate(([key, fresh]) => {
  const A = ARMY[key], here = o => (!o.onlyIn || o.onlyIn.includes(key)) && !(o.notIn || []).includes(key), all = [...new Set(Object.keys(A.heroes).concat(A.warriors))];
  const show = k => { const u = UNITS[k]; return [u.pts, u.base, u.stats.join(), (u.mwf || []).join(), u.kw.join(), u.rules.join(), u.heroics.join()].join('|'); };
  return { heroes: Object.fromEntries(Object.keys(A.heroes).map(k => [k, [UNITS[k].pts, A.heroes[k], UNITS[k].opts.filter(here).map(o => o.id + o.pts).join()].join('|')])),
    warriors: Object.fromEntries(A.warriors.map(k => [k, [UNITS[k].pts, UNITS[k].opts.filter(here).map(o => o.id + o.pts).join()].join('|')])),
    rules: A.regels.map(r => r[0]), fresh: Object.fromEntries(fresh.map(k => [k, show(k)])), open: LISTS.filter(l => OPEN_LISTS[l.id] === key).map(l => [l.name, l.side, l.book].join()),
    untold: all.flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x])) };
}, [key, fresh]);
/* one Combat with fixed Duel dice that the side `win` wins; every other dice is a `rest`. good and evil: [uid, n, angle] round the first model of the smaller side.
   Returns the To Wound rolls that were made: [uid of the striker, uid of the target, Strength, bonus] */
const fight = (page, o) => page.evaluate(async ({ good, evil, win, rest = 1, hp = 9, ai = 'none' }) => {
  const G = ENGINE.G, x = ENGINE, keep = AI.combatOptions; AI.combatOptions = () => ({}); away();
  for (const m of G.models) { m.M = 0; m.F = 0; }
  const ready = m => { m.alive = 1; if (hp) m.w = m.wMax = hp; return m; }, solo = good.length <= evil.length ? good : evil, many = solo === good ? evil : good, c = ready(at(solo[0][0], 0, 0, solo[0][1]));
  for (const [u, n, a = 0] of many) { const m = ready(g(u, n)), r = c.r + m.r + .01; m.x = Math.sin(a) * r; m.z = Math.cos(a) * r; }
  const pre = window.beforeFight; if (pre) { window.beforeFight = null; pre(); }
  G.phase = 'fight'; G.active = G.priority = 'evil'; G.fights = []; G.ver++; x.pairCombats(); const f = G.fights[0];
  window.__wounds = []; G.ctrl.good = G.ctrl.evil = 'ai'; window.WT_TEST_DICE = Array(300).fill(rest);
  const D0 = window.resolveDuel; window.resolveDuel = async (...a) => { for (const s of ['good', 'evil']) for (const d of G.duel.dice[s]) d.v = d.nat = s === win ? 6 : 1; return D0(...a); };
  try { await x.openCombat(f); } finally { window.resolveDuel = D0; G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep; window.WT_TEST_DICE = []; busy = false; }
  const out = __wounds.map(w => [w.src == null ? null : G.models[w.src].uid, G.models[w.tgt].uid, w.str, w.mod]); window.__wounds = null; return out;
}, o);
/* two NPC armies play a whole battle; returns 'over' and whether it lasted more than a turn */
const npcBattle = (page, good, evil, scenario = 'to_the_death', map = 'forest') => page.evaluate(([good, evil, scenario, map]) => new Promise(res => {
  const army = (side, a) => typeof a === 'string' ? { key: a, gen: WTB.check(side, { [side]: WTB.preset(a) }, { [side]: a }, 500).gen, warbands: WTB.preset(a) } : a;
  startGame({ limit: 700, scenario, map, sides: { good: army('good', good), evil: army('evil', evil) }, ctrl: { good: 'ai', evil: 'ai' } }, { fast: true, training: true, onOver: () => res([ENGINE.G.phase, ENGINE.G.turn > 1]) });
}), [good, evil, scenario, map]);
/* the maps on which this Evil army finds no legal place for every model */
async function deployBad(page, good, key, gen, lists) {
  const bad = [];
  for (const [name, warbands] of Object.entries(lists)) for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) {
    const why = await page.evaluate(([map, good, evil]) => {
      window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
      ENGINE.G.models.forEach(m => { m.undeployed = 0; }); return ENGINE.deployProblems('evil');
    }, [map, good, { key, gen, warbands }]);
    if (why) bad.push(`${name} ${map}: ${why}`);
  }
  return bad;
}
module.exports = { emptyTable, listOf, fight, npcBattle, deployBad, test, expect, openApp, startSmall, dice, diceLeft, put, SMALL, seedOf, seedNpc };
