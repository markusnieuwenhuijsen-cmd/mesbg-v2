/* War Table – rules engine, part 1 of 16: helpers, the dice, the battlefield and the Three.js scene. The parts share their names and load in this order (index.html). */
/* War Table – 3D table and rules engine (Middle-earth SBG, 2024 rules) */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V = THREE.Vector3;
const HALF = 24, BOARD = 48;
const SIDE = { good: { naam: 'Good', kleur: '#6d93d1', hex: 0x3c6bc0 }, evil: { naam: 'Evil', kleur: '#d0614f', hex: 0xb4342a } };
const other = s => s === 'good' ? 'evil' : 'good';
const fmt = n => n.toFixed(1) + '″';
/* tests can queue dice results in window.WT_TEST_DICE (see tests/); normal play never sets it */
/* The dice follow from a random number that belongs to the battle (G.rng) and is saved with it: after a
   refresh the same action rolls the same dice, so reloading the page is no way to roll again */
const roll01 = () => {
  if (!G || G.rng == null) return Math.random();
  const a = G.rng = G.rng + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
/* a lesson for new players (js/tutorial.js) may lay a few dice ready in G.lessonDice; a real battle never has them */
const d6 = () => { const t = window.WT_TEST_DICE, q = t && t.length ? t : G && G.lessonDice; return q && q.length ? q.shift() : 1 + Math.floor(roll01() * 6); };
const d3 = () => Math.ceil(d6() / 2);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let FAST = false;
let asleep = 0;   // steps of the game that are waiting for a moment (see quiet())
const sleep = ms => new Promise(r => { asleep++; setTimeout(() => { asleep--; r(); }, reduce || FAST ? 0 : ms); });
const isAI = s => !!(G && G.ctrl && G.ctrl[s] === 'ai');
const humanSide = () => NET ? NET.side : G && G.ctrl ? ['good', 'evil'].find(s => !isAI(s)) : null;
/* who may act for a side on this screen: in an online game each screen has one side */
const mine = s => !NET ? !isAI(s) : NET.role === 'guest' ? s === NET.side : s === (actor || NET.side);
const isGuest = () => !!NET && NET.role === 'guest';
const isHost = () => !!NET && NET.role === 'host';

/* ================= Terrain: the battlefield (the maps themselves are in js/maps.js) ================= */
// These arrays are filled in place by setMap, so everything that holds them sees the chosen map.
const HILLS = [], WALLS = [], LOWWALLS = [], AREAS = [], TREES = [], ROCKS = [], LEDGES = [], DOORS = [];
let MAP = null;
function groundAt(x, z) { let h = 0; for (const k of HILLS) h += k.h * Math.exp(-2.2 * ((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r)); return h; }
/* DOORS: the gaps in ruined walls that one model can hold, [x0, z0, x1, z1]
   LEDGES: flat-topped rocks and terraces with sheer sides, [x0, z0, x1, z1, height] */
const ledgeAt = (x, z) => { for (const l of LEDGES) if (x > l[0] && x < l[2] && z > l[1] && z < l[3]) return l; return null; };
const levelAt = (x, z) => { const l = LEDGES.length ? ledgeAt(x, z) : null; return l ? l[4] : 0; };
const heightAt = (x, z) => groundAt(x, z) + levelAt(x, z);
/* does a base of radius r hang over the edge of a ledge (or press into its side)? */
function ledgeEdge(x, z, r) {
  for (const l of LEDGES) {
    const dx = Math.max(l[0] - x, 0, x - l[2]), dz = Math.max(l[1] - z, 0, z - l[3]);
    if (dx || dz ? Math.hypot(dx, dz) < r - .005 : Math.min(x - l[0], l[2] - x, z - l[1], l[3] - z) < r - .005) return l;
  }
  return null;
}
/* Difficult Terrain areas, looked up through 2″ buckets so path finding stays quick on maps with many of them */
const AB = 2, ABN = BOARD / AB; let areaBuckets = [];
function bucketAreas() {
  areaBuckets = Array.from({ length: ABN * ABN }, () => []);
  for (const a of AREAS) for (let i = 0; i < ABN; i++) for (let j = 0; j < ABN; j++) {
    const cx = -HALF + (i + .5) * AB, cz = -HALF + (j + .5) * AB;
    if (Math.hypot(Math.max(0, Math.abs(a.x - cx) - AB / 2), Math.max(0, Math.abs(a.z - cz) - AB / 2)) < a.r) areaBuckets[i * ABN + j].push(a);
  }
}
function areaAt(x, z) {
  const i = Math.floor((x + HALF) / AB), j = Math.floor((z + HALF) / AB);
  const list = i >= 0 && j >= 0 && i < ABN && j < ABN ? areaBuckets[i * ABN + j] : AREAS;
  let hit = null; for (const a of list) if (Math.hypot(x - a.x, z - a.z) < a.r) { if (a.kind === 'wood') return a; hit = hit || a; }
  return hit;
}
const inWood = (x, z) => { const a = areaAt(x, z); return !!a && a.kind === 'wood'; };
const inDifficult = (x, z) => !!areaAt(x, z);
const TERRAIN_NAME = { wood: 'woods', marsh: 'marsh', water: 'water', rubble: 'rubble' };
let seed = 7; const terrRnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* ================= Three.js ================= */
THREE.ColorManagement.legacyMode = false;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
window.WT_RENDERER = renderer; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
$('view').appendChild(renderer.domElement); $('loading').hidden = true;
const cv = renderer.domElement;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x141517); scene.fog = new THREE.Fog(0x141517, 90, 180);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .05, 400); camera.position.set(0, 38, 37);
window.WT_CAMERA = camera;   // tests project a table point to the screen, to send a real click
const controls = new THREE.OrbitControls(camera, cv); controls.enableDamping = true; controls.maxPolarAngle = 1.45; controls.minDistance = 3; controls.maxDistance = 95; controls.target.set(0, 0, 2);
const sun = new THREE.DirectionalLight(0xffe2b5, 1.8); sun.position.set(-22, 38, 18); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fb4e0, .35); fill.position.set(25, 18, -20); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffc48a, .45); rim.position.set(10, 12, -40); scene.add(rim);

function canvasTex(size, draw, rep) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; }
/* the painted cloth of the battlefield: base colour, paths, paving, Difficult Terrain, grass and flowers.
   The fine grain and the look of the hills are added by the ground's own shader, see groundMat below. */
function paintGround(x, S, th) {
  const u = S / BOARD, px = v => (v + HALF) * u, k = S / 1024, R = Math.random;   // k: sizes below are for a cloth of 1024 pixels
  const rnd = paintRnd(11), look = GROUND_LOOK[th.cover] || GROUND_LOOK.grass;     // the extra dressing has its own dice, always the same per map
  const rgba = (c, a) => `rgba(${c},${a})`;
  /* a soft round spot, painted only where it falls */
  const spot = (cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); for (const [at, c] of stops) g.addColorStop(at, c); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  /* a small stone lying on the ground: its shadow, itself, and the light on it */
  const pebble = (cx, cy, r) => { const v = .75 + rnd() * .4, [a, b, c] = look.stone, t = rnd() * 3;
    x.fillStyle = 'rgba(20,16,10,.4)'; x.beginPath(); x.ellipse(cx + r * .35, cy - r * .25, r * 1.1, r * .85, t, 0, 7); x.fill();
    x.fillStyle = `rgb(${a * v | 0},${b * v | 0},${c * v | 0})`; x.beginPath(); x.ellipse(cx, cy, r, r * .75, t, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,250,235,.22)'; x.beginPath(); x.ellipse(cx - r * .25, cy + r * .2, r * .5, r * .35, t, 0, 7); x.fill(); };
  x.fillStyle = th.ground; x.fillRect(0, 0, S, S);
  const [bc, bv, ba] = th.blob;
  for (let i = 0; i < 60; i++) { const cx = R() * S, cy = R() * S, r = (40 + R() * 120) * k * 1.25, c = `${bc[0] + R() * bv[0] | 0},${bc[1] + R() * bv[1] | 0},${bc[2] + R() * bv[2] | 0}`;
    spot(cx, cy, r, [[0, rgba(c, ba)], [.55, rgba(c, ba * .8)], [1, rgba(c, 0)]]); }
  // bare and worn patches: clusters of small spots, so they get a ragged edge
  for (let i = 0; i < look.wornN; i++) { const cx = rnd() * S, cy = rnd() * S, w = (.5 + rnd() * 1.5) * u, c = look.worn[i % look.worn.length];
    for (let j = 0; j < 12; j++) { const a = rnd() * 6.28, d = rnd() * w, r = w * (.2 + rnd() * .35); spot(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .7, r, [[0, rgba(c, look.wornA)], [.6, rgba(c, look.wornA * .7)], [1, rgba(c, 0)]]); } }
  x.lineCap = 'round';
  for (const p of th.paths || []) {
    const q = p.pts.map(([a, b]) => [px(a), px(b)]);
    x.strokeStyle = p.col; x.lineWidth = p.w * u; x.beginPath(); x.moveTo(...q[0]); x.bezierCurveTo(...q[1], ...q[2], ...q[3]); x.stroke();
    // trodden earth: a ragged verge, two darker ruts and loose stones
    const n = 260, at = t => { const m = 1 - t; return [0, 1].map(c => m * m * m * q[0][c] + 3 * m * m * t * q[1][c] + 3 * m * t * t * q[2][c] + t * t * t * q[3][c]); };
    for (let i = 0; i < n; i++) {
      const t = i / n, [ax, ay] = at(t), [bx, by] = at(t + .01), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, half = p.w * u / 2;
      for (const s of [-1, 1]) {
        const v = half * (.85 + rnd() * .35); spot(ax + nx * v * s, ay + ny * v * s, (.12 + rnd() * .28) * u, [[0, p.col], [.5, p.col], [1, p.col.replace(/[\d.]+\)$/, '0)')]]);
        const w = half * (.42 + rnd() * .1); spot(ax + nx * w * s, ay + ny * w * s, (.16 + rnd() * .1) * u, [[0, rgba(look.rut, .28)], [1, rgba(look.rut, 0)]]);
      }
      if (rnd() < .55) { const w = (rnd() * 2 - 1) * half * 1.15; pebble(ax + nx * w, ay + ny * w, (.03 + rnd() * .06) * u); }
    }
  }
  for (const p of th.patches || []) spot(px(p.x), px(p.z), p.r * u, [[0, `rgba(${p.col},${p.a})`], [1, `rgba(${p.col},0)`]]);
  for (const p of th.paving || []) {   // flagstones, cracked and worn
    const st = .9 * u, w = p.len ? (p.dir === 'z' ? p.r : p.len / 2) : p.r, d = p.len ? (p.dir === 'z' ? p.len / 2 : p.r) : p.r;
    for (let a = -w; a < w; a += .9) for (let b = -d; b < d; b += .9) {
      const sx = p.x + a + ((Math.round(b / .9) % 2) ? .45 : 0), sz = p.z + b;
      if (!p.len && Math.hypot(sx - p.x, sz - p.z) > p.r) continue; if (R() < .12) continue;
      const v = 140 + R() * 40, X = px(sx) + k, Y = px(sz) + k, e = st - 2 * k;
      x.fillStyle = 'rgba(38,33,26,.5)'; x.fillRect(X - k, Y - k, e + 2 * k, e + 2 * k);
      x.fillStyle = `rgb(${v | 0},${v * .96 | 0},${v * .86 | 0})`; x.fillRect(X, Y, e, e);
      x.fillStyle = 'rgba(255,250,235,.16)'; x.fillRect(X, Y + e - 1.5 * k, e, 1.5 * k); x.fillRect(X, Y, 1.5 * k, e);
      x.fillStyle = 'rgba(30,25,18,.22)'; x.fillRect(X, Y, e, 1.5 * k); x.fillRect(X + e - 1.5 * k, Y, 1.5 * k, e);
      if (rnd() < .35) { x.strokeStyle = 'rgba(35,30,22,.55)'; x.lineWidth = k * .7; x.beginPath(); let cx = X + rnd() * e, cy = Y; x.moveTo(cx, cy); while (cy < Y + e) { cx = Math.min(X + e, Math.max(X, cx + (rnd() - .5) * e * .4)); cy = Math.min(Y + e, cy + e * .25); x.lineTo(cx, cy); } x.stroke(); }
      if (rnd() < .3) spot(X + rnd() * e, Y + rnd() * e, e * (.15 + rnd() * .2), [[0, 'rgba(78,92,48,.5)'], [1, 'rgba(78,92,48,0)']]);
    }
  }
  for (const a of AREAS) {   // Difficult Terrain shows on the cloth too
    const col = { wood: '52,44,26', marsh: '30,38,28', water: '44,74,86', rubble: '96,90,80' }[a.kind], cx = px(a.x), cy = px(a.z), r = a.r * u;
    if (a.kind === 'water' || a.kind === 'marsh') spot(cx, cy, r * 1.22, [[0, rgba(look.shore, .75)], [.8, rgba(look.shore, .65)], [1, rgba(look.shore, 0)]]);   // a muddy bank
    spot(cx, cy, r * (a.kind === 'wood' ? 1.1 : 1.05), [[0, rgba(col, .85)], [.75, rgba(col, .7)], [1, rgba(col, 0)]]);
  }
  for (const a of AREAS) {
    const n = a.r * a.r * (a.kind === 'wood' ? 26 : a.kind === 'rubble' ? 9 : 0);
    for (let i = 0; i < n; i++) { const t = rnd() * 6.28, d = Math.sqrt(rnd()) * a.r * u, X = px(a.x) + Math.cos(t) * d, Y = px(a.z) + Math.sin(t) * d;
      if (a.kind === 'rubble') { pebble(X, Y, (.04 + rnd() * .1) * u); continue; }
      x.fillStyle = rgba(look.leaf[i % look.leaf.length], .5 + rnd() * .4); x.beginPath(); x.ellipse(X, Y, (.05 + rnd() * .06) * u, .035 * u, rnd() * 3, 0, 7); x.fill(); }   // fallen leaves
  }
  const [bk, blo, bhi, bA] = th.blade;
  for (let i = 0; i < (th.bladeN || 26000); i++) { const g = blo + R() * bhi; x.fillStyle = `rgba(${g * bk[0] | 0},${g * bk[1] | 0},${g * bk[2] | 0},${bA})`; const X = R() * S, Y = R() * S, a = areaAt(X / u - HALF, Y / u - HALF); if (a && a.kind !== 'wood') continue; x.fillRect(X, Y, 1.2 * k, (2 + R() * 3) * k); }
  const fl = th.flowers || []; for (let i = 0; fl.length && i < (th.flowerN || 900) * .3; i++) { x.fillStyle = fl[i % fl.length]; x.beginPath(); x.arc(R() * S, R() * S, 1.1 * k, 0, 7); x.fill(); }
  // the ground is darker close under whatever stands on it
  x.save(); x.shadowColor = 'rgba(14,12,6,.62)'; x.fillStyle = 'rgba(14,12,6,.35)'; x.shadowBlur = .55 * u;
  for (const w of [...WALLS, ...LOWWALLS, ...LEDGES]) x.fillRect(px(w[0]), px(w[1]), (w[2] - w[0]) * u, (w[3] - w[1]) * u);
  for (const [a, b, r] of ROCKS) { x.beginPath(); x.arc(px(a), px(b), r * .92 * u, 0, 7); x.fill(); }
  x.restore();
  for (const [a, b, kind] of TREES) spot(px(a), px(b), (kind === 2 ? .9 : 1.7) * u, [[0, 'rgba(16,14,6,.6)'], [.3, 'rgba(16,14,6,.34)'], [1, 'rgba(16,14,6,0)']]);
  for (let i = 0; i < look.pebbles; i++) pebble(rnd() * S, rnd() * S, (.025 + rnd() * rnd() * .1) * u);
}
/* what the ground of a map is made of (theme.cover): worn patches, ruts, banks, fallen leaves, stones; and for the hills the
   colour of the top, the colour of the bare earth or rock on the slopes, and how strongly both show */
const GROUND_LOOK = {
  grass: { worn: ['112,92,58', '128,122,62', '62,84,36'], wornN: 60, wornA: .16, rut: '62,46,28', shore: '84,72,46', leaf: ['120,84,40', '92,70,36', '142,104,50', '70,74,34'], stone: [150, 144, 130], pebbles: 700, top: 0xb5a45a, slope: 0x5a4427, hill: .62 },
  city: { worn: ['88,80,64', '122,114,96', '84,90,58'], wornN: 110, wornA: .2, rut: '70,62,48', shore: '84,72,46', leaf: ['120,84,40', '92,70,36'], stone: [160, 152, 136], pebbles: 2200, top: 0xb5a45a, slope: 0x5a4427, hill: .62 },
  snow: { worn: ['132,142,158', '168,178,192', '120,116,110'], wornN: 80, wornA: .15, rut: '92,84,76', shore: '120,130,140', leaf: ['92,84,70'], stone: [122, 124, 130], pebbles: 900, top: 0xd9e4ee, slope: 0x3d4654, hill: .9, shade: 2.6 },
  mud: { worn: ['56,46,28', '84,76,42', '44,52,28'], wornN: 110, wornA: .26, rut: '40,32,20', shore: '44,36,22', leaf: ['80,62,34', '60,50,30'], stone: [112, 110, 96], pebbles: 700, top: 0xa39a5c, slope: 0x33281a, hill: .68 }
};
const paintRnd = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a small noise picture that repeats without a seam: red is fine grain, green is clumps, blue is broad patches */
const grainTex = (() => {
  const S = 256, data = new Uint8Array(S * S * 4), sum = [0, 1, 2].map(() => new Float32Array(S * S)), rnd = paintRnd(5);
  const add = (out, cells, amp) => {   // smooth noise with this many cells across
    const g = Float32Array.from({ length: cells * cells }, () => rnd() - .5), f = S / cells, ease = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) { const v = y / f, j = v | 0, b = ease(v - j), j0 = j * cells, j1 = (j + 1) % cells * cells;
      for (let x = 0; x < S; x++) { const w = x / f, i = w | 0, a = ease(w - i), i1 = (i + 1) % cells;
        out[y * S + x] += amp * ((g[j0 + i] * (1 - a) + g[j0 + i1] * a) * (1 - b) + (g[j1 + i] * (1 - a) + g[j1 + i1] * a) * b); } }
  };
  add(sum[0], 128, 1); add(sum[0], 64, .7); add(sum[0], 32, .5);
  add(sum[1], 32, 1); add(sum[1], 16, .8); add(sum[1], 64, .5);
  add(sum[2], 4, 1); add(sum[2], 8, .6); add(sum[2], 16, .35); add(sum[2], 32, .2);
  for (let i = 0; i < S * S; i++) { for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, Math.min(255, 128 + sum[c][i] * 170)); data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
})();
const stoneTex = canvasTex(256, (x, S) => {
  x.fillStyle = '#8e887b'; x.fillRect(0, 0, S, S);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 32 : 0, v = 120 + Math.random() * 40;
    x.fillStyle = `rgb(${v | 0},${v * .96 | 0},${v * .88 | 0})`; x.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28); }
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(40,36,30,${Math.random() * .25})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(70,95,50,.35)'; x.beginPath(); x.arc(Math.random() * S, Math.random() * 40, 4 + Math.random() * 8, 0, 7); x.fill(); }
});
/* the boulders and crags: weathered rock with cracks and lichen */
const rockTex = canvasTex(256, (x, S) => {
  const rnd = paintRnd(23);
  x.fillStyle = '#8f8a80'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const v = 95 + rnd() * 85, r = 5 + rnd() * 22; x.fillStyle = `rgba(${v | 0},${v * .97 | 0},${v * .9 | 0},.22)`; x.beginPath(); x.ellipse(rnd() * S, rnd() * S, r * 1.6, r * .7, rnd() * .6 - .3, 0, 7); x.fill(); }
  for (let i = 0; i < 26; i++) { let a = rnd() * S, b = rnd() * S; x.strokeStyle = `rgba(38,34,30,${.25 + rnd() * .35})`; x.lineWidth = .6 + rnd() * 1.4; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 6; j++) x.lineTo(a += (rnd() - .4) * 26, b += (rnd() - .5) * 16); x.stroke(); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < .5 ? 'rgba(30,28,24,.25)' : 'rgba(235,230,215,.18)'; x.fillRect(rnd() * S, rnd() * S, 1.5, 1.5); }
  for (let i = 0; i < 22; i++) { x.fillStyle = 'rgba(112,120,72,.25)'; x.beginPath(); x.arc(rnd() * S, rnd() * S, 3 + rnd() * 9, 0, 7); x.fill(); }
});
const woodTex = canvasTex(512, (x, S) => {
  x.fillStyle = '#3b2616'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const y = Math.random() * S; x.strokeStyle = `rgba(${20 + Math.random() * 40 | 0},${12 + Math.random() * 20 | 0},6,.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * S / 8, y + Math.sin(k + y) * 4); x.stroke(); }
}, 3);

const gGeo = new THREE.PlaneGeometry(BOARD, BOARD, 120, 120); gGeo.rotateX(-Math.PI / 2);
const groundMat = new THREE.MeshStandardMaterial({ roughness: 1 });
/* The cloth is one picture for the whole table, so close by it is blurred: the shader adds a fine grain that repeats.
   It also makes a hill readable from every side, which matters to archers. The slope gets steps of bare earth at fixed heights
   (HILL_STEP apart, like the layers of a wargaming hill), the first one marks the foot; higher ground is paler; and the side
   away from the sun is darker than the real light makes it. All of it follows the real height of the ground, so the picture
   never says anything else than the rules do. */
const HILL_FOOT = .12, HILL_STEP = .42;
const groundU = { grain: { value: grainTex }, hillTop: { value: new THREE.Color() }, hillSlope: { value: new THREE.Color() }, hillK: { value: 0 }, hillShade: { value: 1.5 } };
groundMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, groundU);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTablePos; varying vec3 vTableN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTablePos = position; vTableN = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vTablePos; varying vec3 vTableN;
    uniform sampler2D grain; uniform vec3 hillTop, hillSlope; uniform float hillK, hillShade; float groundRelief;`)
    .replace('#include <map_fragment>', `#include <map_fragment>
    {
      // one reading of the grain for flat ground, a second one only on a hill: the ground fills most of the screen, so this must stay cheap
      vec2 tp = vTablePos.xz; vec4 g0 = texture2D(grain, tp * .37);
      float fine = g0.g * .55 + g0.r * .45, h = vTablePos.y;
      groundRelief = fine;
      diffuseColor.rgb *= .45 + 1.1 * fine;
      if (h > .02) {
        float broad = textureLod(grain, tp * .045, 0.).b, slope = length(vTableN.xz) / max(vTableN.y, .01);
        diffuseColor.rgb = mix(diffuseColor.rgb, hillTop * (.55 + .9 * fine), hillK * smoothstep(.1, 1.5, h) * .6);
        diffuseColor.rgb *= 1. + smoothstep(.04, .3, h) * clamp(dot(vTableN.xz, vec2(-.77, .63)) * hillShade, -.5, .35);
        float lift = (h - ${HILL_FOOT} + (broad - .5) * .3 + (fine - .5) * .1) / ${HILL_STEP}, steep = smoothstep(.04, .14, slope) * hillK;
        float up = fract(lift) * ${HILL_STEP} / max(slope, .12), below = (1. - fract(lift)) * ${HILL_STEP} / max(slope, .12);   // inches along the slope to the step below and above
        if (lift > 0.) {
          diffuseColor.rgb = mix(diffuseColor.rgb, hillSlope * (.5 + fine), steep * (1. - smoothstep(.1, .34, up)));
          diffuseColor.rgb *= 1. + .3 * steep * (1. - smoothstep(0., .3, abs(up - .42)));
        }
        if (lift > -1.) diffuseColor.rgb *= 1. - .22 * steep * (1. - smoothstep(0., .5, below));
      }
    }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    {
      // the grain also catches the light, as a height map would (derivatives, so no extra texture reads)
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
      float det = dot(sx, r1);
      normal = normalize(abs(det) * normal - sign(det) * .05 * (dFdx(groundRelief) * r1 + dFdy(groundRelief) * r2));
    }`);
};
const ground = new THREE.Mesh(gGeo, groundMat); ground.receiveShadow = true; scene.add(ground);
scene.add(part(new THREE.BoxGeometry(BOARD + 1.6, 1, BOARD + 1.6), new THREE.MeshStandardMaterial({ map: woodTex, roughness: .6 }), 0, -.52, 0));
{ const t = part(new THREE.BoxGeometry(140, 2, 110), SCENERY.melt(new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a8a7a, roughness: 1 })), 0, -2.05, 0); t.castShadow = false; scene.add(t); }
const landDome = SCENERY.dome(); scene.add(landDome);   // the sky and the hills round the table
const hemi = new THREE.HemisphereLight(0xeae4d2, 0x3a2c20, .55); scene.add(hemi);

const losMeshes = [];
const addLos = (o, label, pid) => { o.userData.label = label; o.userData.pid = pid; losMeshes.push(o); };
const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: .9 }), rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: .95, flatShading: true }), cragMat = new THREE.MeshLambertMaterial({ map: rockTex, vertexColors: true, bumpMap: rockTex, bumpScale: .03 });
const terrG = new THREE.Group(); scene.add(terrG);
const tAdd = o => { terrG.add(o); return o; };
/* The plain shapes that block sight (addLos) are not drawn themselves: js/scenery.js draws stones, logs and leaves in the same
   outline. A shape that is not visible still counts for sight lines, because a Raycaster does not look at .visible. */
const undrawn = o => { o.visible = false; return o; };
function wallMeshes(list, kind, pre, th) {
  const blocks = [], logs = [], hedge = [];
  list.forEach(([x0, z0, x1, z1, h, look], i) => {
    const pid = pre + i, long = (x1 - x0) > (z1 - z0), len = long ? x1 - x0 : z1 - z0, thick = long ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / .45)), seg = len / n;
    for (let j = 0; j < n; j++) {
      const hh = kind === 'ruin' ? h * (.72 + .28 * Math.sin(j * .9 + i * 2)) * (.82 + .18 * terrRnd()) : h * (.85 + .3 * terrRnd());
      const cx = long ? x0 + seg * (j + .5) : (x0 + x1) / 2, cz = long ? (z0 + z1) / 2 : z0 + seg * (j + .5);
      // the blocks overlap a little: a hairline crack between two of them must not let a sight line through
      const m = part(new THREE.BoxGeometry(long ? seg * 1.06 : thick * 1.1, hh, long ? thick * 1.1 : seg * 1.06), look === 'hedge' ? M(th.bush, { flatShading: true, roughness: 1 }) : look === 'barricade' ? M(j % 2 ? 0x7a5a3a : 0x6a4c30, { flatShading: true, roughness: 1 }) : stoneMat, cx, heightAt(cx, cz) + hh / 2 - .05, cz);
      m.rotation.y = (terrRnd() - .5) * .06; tAdd(undrawn(m)); addLos(m, look || kind, pid);
      if (look === 'hedge') hedge.push([cx, heightAt(cx, cz) + hh * .5, cz, 1.05, 0, 1.15]);
      else if (look !== 'barricade') { const g = m.geometry.parameters; blocks.push({ x: cx, y: m.position.y, z: cz, w: g.width, h: g.height, d: g.depth, ry: m.rotation.y, long, i: j }); }
      if (look === 'hedge') for (let k = 0; k < 5; k++) { const r = .17 + terrRnd() * .12, x = cx + (terrRnd() - .5) * seg, y = heightAt(cx, cz) + h * (.25 + terrRnd() * .65), z = cz + (terrRnd() < .5 ? -1 : 1) * .14; terrRnd(); terrRnd(); hedge.push([x, y, z, r / .3, 0, 1]); }
      if (kind === 'ruin') terrRnd();   // the moss is part of the stones now; the roll keeps the heights of the walls after it as they were
    }
    if (look === 'barricade') logs.push({ x0, z0, x1, z1, h, y: heightAt });
  });
  if (blocks.length) tAdd(SCENERY.masonry(blocks, th.stone, th.moss, th.cover === 'snow' ? 5 : 1.8, kind === 'ruin' ? .24 : .2, kind === 'ruin' ? 3 : 4));
  if (logs.length) tAdd(SCENERY.barricade(logs, 5));
  // scatter rolls too: the seed is put back, so the trees that block sight come out the same with or without a hedge
  if (hedge.length) { const keep = seed; let i = 0; scatter(hedge.length, SCENERY.bushGeo(), SCENERY.bushMat(th.bush), () => hedge[i++] || null, 1); seed = keep; }
}
/* a ledge: a block of rock or masonry with a flat top, its sides rough enough to climb */
const topMeshes = [];
/* the flat top: flagstones in the city, snow in the mountains, turf elsewhere */
function ledgeTopMat(th, w, d) {
  const rnd = paintRnd(41), city = th.cover === 'city', snow = th.cover === 'snow', tex = canvasTex(512, (x, S) => {
    const base = new THREE.Color(th.ledgeTop || th.moss).convertLinearToSRGB(), tone = (v, a = 1) => `rgba(${[base.r, base.g, base.b].map(c => Math.min(255, c * 255 * v) | 0).join()},${a})`, ux = S / w, uz = S / d;
    x.fillStyle = tone(city ? .5 : 1); x.fillRect(0, 0, S, S);
    if (city) for (let j = 0, z = 0; z < d; j++, z += .62) for (let a = j % 2 ? -.45 : 0; a < w; a += .9) { x.fillStyle = tone(.92 + rnd() * .3); x.fillRect(a * ux + 2, z * uz + 2, .9 * ux - 4, .62 * uz - 4); x.fillStyle = 'rgba(255,250,235,.12)'; x.fillRect(a * ux + 2, z * uz + 2, .9 * ux - 4, 3); }
    for (let i = 0; i < 420; i++) { const r = 6 + rnd() * 34, a = rnd() * S, b = rnd() * S, g = x.createRadialGradient(a, b, 0, a, b, r), v = snow ? .86 + rnd() * .16 : .6 + rnd() * .7; g.addColorStop(0, tone(v, .3)); g.addColorStop(1, tone(v, 0)); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = tone(snow ? .85 + rnd() * .2 : .55 + rnd() * .85, .5); x.fillRect(rnd() * S, rnd() * S, 2, city || snow ? 2 : 2 + rnd() * 4); }
  });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }); m.addEventListener('dispose', () => tex.dispose()); return m;
}
function ledgeMeshes(th) {
  topMeshes.length = 0;
  for (const [x0, z0, x1, z1, h] of LEDGES) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = groundAt(cx, cz);
    tAdd(part(new THREE.BoxGeometry(w, h + .5, d), stoneMat, cx, y + h / 2 - .25, cz));
    const sides = [], nx = Math.round(w / .8), nz = Math.round(d / .8);   // dressed stones all round
    for (const s of [-1, 1]) { for (let i = 0; i < nx; i++) sides.push({ x: x0 + w * (i + .5) / nx, y: y + h / 2 - .06, z: cz + s * (d / 2 - .12), w: w / nx, h: h - .02, d: .3, ry: 0, long: true, i });
      for (let i = 0; i < nz; i++) sides.push({ x: cx + s * (w / 2 - .12), y: y + h / 2 - .06, z: z0 + d * (i + .5) / nz, w: .3, h: h - .02, d: d / nz, ry: 0, long: false, i }); }
    tAdd(SCENERY.masonry(sides, th.stone, th.moss, 1.8, .36, 8));
    const top = tAdd(part(new THREE.BoxGeometry(w + .06, .06, d + .06), ledgeTopMat(th, w, d), cx, y + h - .02, cz)); top.userData.ownMat = true; top.castShadow = false; topMeshes.push(top);
    // footholds: stones sticking out of the sides
    const n = Math.round((w + d) * 1.6);
    for (let i = 0; i < n; i++) {
      const alongX = terrRnd() < w / (w + d), sg = terrRnd() < .5 ? -1 : 1, a = (terrRnd() - .5) * .92, s = .1 + terrRnd() * .16;
      const b = part(new THREE.DodecahedronGeometry(s), stoneMat, alongX ? cx + a * w : cx + sg * w / 2, y + .1 + terrRnd() * (h - .25), alongX ? cz + sg * d / 2 : cz + a * d);
      b.rotation.set(terrRnd() * 3, terrRnd() * 3, 0); tAdd(b);
    }
  }
}
const TREE_FADE = [];   // per tree: its meshes and rough size, so a tree in the way can be seen through
const TREE_BALLS = [[[1.9, 1.75], [3.1, 1.2], [4.2, .75], [.7, .35]], [[2.75, 2.05], [.7, .35]], [[1.8, 1], [.7, .35]]];   // per kind of tree: height and radius of the balls that roughly fill it
function treeMeshes(th) {
  TREE_FADE.length = 0;
  const stumpBark = M(0x7a6448, { map: SCENERY.barkTex, roughness: 1 }), stumpTop = M(0xa98a5e, { roughness: 1 });
  TREES.forEach(([x, z, kind], i) => {
    const pid = 't' + i, y = heightAt(x, z), from = terrG.children.length, seedT = 100 + i;
    // the plain crown that blocks sight is only drawn while the tree is see-through; otherwise its leaves are (fair)
    const fair = list => { for (const o of list) tAdd(o).userData.fair = true; };
    const done = () => {   // this tree gets its own materials, so it can fade without the others
      const parts = terrG.children.slice(from).filter(o => !o.userData.fair); parts.fair = terrG.children.slice(from).filter(o => o.userData.fair);
      for (const o of parts) { o.material = o.material.clone(); o.userData.ownMat = true; }
      const stump = part(new THREE.CylinderGeometry(.27, .33, .5, 10), [stumpBark, stumpTop, stumpBark], x, y + .2, z); stump.visible = false; tAdd(stump);
      TREE_FADE.push({ x, z, y, balls: TREE_BALLS[kind === 3 ? 0 : kind], parts, stump, faded: false });
    };
    if (kind === 2) {   // a dead tree: bare grey trunk and crooked branches
      const tm = M(0x4a443c, { roughness: 1, flatShading: true });
      const tr = part(new THREE.CylinderGeometry(.1, .28, 2.6, 7), tm, x, y + 1.3, z); tr.rotation.z = (terrRnd() - .5) * .2; tAdd(tr); addLos(tr, 'tree', pid); const boughs = [];
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + terrRnd(), L = .9 + terrRnd() * .7, b = part(new THREE.CylinderGeometry(.04, .09, L, 5), tm, x + Math.cos(a) * L * .35, y + 1.5 + k * .3, z + Math.sin(a) * L * .35);
        b.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); tAdd(b); addLos(b, 'tree', pid);
        const dir = new V(0, 1, 0).applyEuler(b.rotation); boughs.push({ from: b.position.clone().addScaledVector(dir, L * .1), dir, len: L * .75 }); }
      fair([SCENERY.twigs(boughs, 0x4a443c, seedT), SCENERY.limbs(x, y, z, 2, 0x4a443c, seedT)]);
      done(); return;
    }
    const tr = part(new THREE.CylinderGeometry(.16, .3, 2.1, 8), M(new THREE.Color(th.trunk).lerp(new THREE.Color(0x6a5c4c), .35).multiplyScalar(1.7).getHex(), { map: SCENERY.barkTex, roughness: 1 }), x, y + 1.05, z), tiers = [], blobs = []; tAdd(tr); addLos(tr, 'tree', pid); fair([SCENERY.limbs(x, y, z, kind, th.trunk, seedT)]);
    if (kind === 0 || kind === 3) [[1.5, 1.5, 1.6], [1.15, 1.35, 2.4], [.78, 1.15, 3.1], [.42, .8, 3.7]].forEach(([r, h, yy], k) => {
      const c = part(new THREE.ConeGeometry(r, h * 1.3, 9), M(th.leaves[0][(i + k) % 3], { flatShading: true, roughness: .9 }), x, y + yy + .3, z); c.rotation.y = terrRnd() * 3; tAdd(undrawn(c)); addLos(c, 'tree', pid); tiers.push({ at: c.position, r, h: h * 1.3 });
    });
    else for (let k = 0; k < 5; k++) { const r = .7 + terrRnd() * .5, a = k * 1.3; const b = part(new THREE.IcosahedronGeometry(r, 1), M(th.leaves[1][k % 3], { flatShading: true, roughness: .9 }), x + Math.cos(a) * .6, y + 2.3 + terrRnd() * .9, z + Math.sin(a) * .6); tAdd(undrawn(b)); addLos(b, 'tree', pid); blobs.push({ at: b.position, r }); }
    fair(kind === 1 ? SCENERY.crown(blobs, th.leaves[1], seedT) : SCENERY.pine(tiers, th.leaves[0], kind === 3, seedT));
    done();
  });
}
/* a tree that stands between the camera and a model is seen through, so the model behind it stays visible (only how it looks; sight and cover are unchanged).
   In the model's eye view every tree stays solid: that view shows what the model can really see. */
const TREE_SEE_THROUGH = .06, TREE_SEE_THROUGH_NEAR = .03;   // the tree nearly goes (its parts overlap, so they add up); a stump keeps showing where it stands
function seeThroughTrees() {
  if (!TREE_FADE.length) return;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, pts = [];
  if (G && tool !== 'eye') for (const m of G.models) { if (!m.alive || hiddenM(m)) continue;   // look at the middle, the head, the feet and both sides of a model
    const y = heightAt(m.x, m.z), h = m.height, hl = Math.hypot(m.x - cx, m.z - cz) || 1, sx = -(m.z - cz) / hl * m.r, sz = (m.x - cx) / hl * m.r;
    pts.push([m.x, y + h * .5, m.z], [m.x, y + h, m.z], [m.x, y + .05, m.z], [m.x + sx, y + h * .4, m.z + sz], [m.x - sx, y + h * .4, m.z - sz]); }
  for (const t of TREE_FADE) {
    let hide = false;
    const tx = t.x - cx, tz = t.z - cz;
    for (const [px, py, pz] of pts) {
      const dx = px - cx, dy = py - cy, dz = pz - cz, side = tx * dz - tz * dx, hl = dx * dx + dz * dz;
      if (side * side > 4.5 * hl && hl > 4.5) continue;   // the line of sight passes well beside this tree
      const L = dx * dx + dy * dy + dz * dz;
      for (const [by, br] of t.balls) {   // does the line from the camera to the model go through this part of the tree?
        const ty = t.y + by - cy, s = Math.max(0, Math.min(1, (tx * dx + ty * dy + tz * dz) / L)), ox = dx * s - tx, oy = dy * s - ty, oz = dz * s - tz;
        if (ox * ox + oy * oy + oz * oz < br * br) { hide = true; break; }
      }
      if (hide) break;
    }
    const op = hide ? (Math.hypot(tx, tz) < 8 ? TREE_SEE_THROUGH_NEAR : TREE_SEE_THROUGH) : 1;
    if (hide === t.faded && op === t.op) continue;
    const changed = hide !== t.faded;
    t.faded = hide; t.op = op;
    if (changed) { t.stump.visible = hide; for (const o of t.parts.fair) o.visible = !hide; for (const o of t.parts) if (o.userData.label && o.geometry.type !== 'CylinderGeometry') o.visible = hide; }
    for (const o of t.parts) { const mt = o.material; mt.transparent = hide; mt.opacity = op; mt.depthWrite = !hide; if (changed) mt.needsUpdate = true; }
  }
}
function scatter(N, geo, mat, at, shadow, colour) {   // many small things in one draw call; at() gives [x, y, z, scale] or null
  const im = new THREE.InstancedMesh(geo, mat, N), dd = new THREE.Object3D(), own = paintRnd(N), tint = new THREE.Color(); let n = 0;
  for (let i = 0; i < N * 5 && n < N; i++) { const p = at(); if (!p) continue;
    dd.position.set(p[0], p[1], p[2]); dd.rotation.set((terrRnd() - .5) * (p[4] || 0), terrRnd() * 3, (terrRnd() - .5) * (p[4] || 0)); dd.scale.set(p[3], p[3] * (p[5] || 1), p[3]); dd.updateMatrix(); im.setMatrixAt(n, dd.matrix); im.setColorAt(n++, colour ? tint.set(colour[own() * colour.length | 0]) : tint.setRGB(1 + (own() - .5) * .1, 1, 1 + (own() - .5) * .1).multiplyScalar(.78 + own() * .4)); }
  im.count = n; im.castShadow = !!shadow; im.receiveShadow = !!shadow; return tAdd(im);   // reading shadows is slow, so only the larger things do
}
/* build the chosen map: ground, walls, trees, rocks, water and dressing, and the light that suits it */
function buildTerrain() {
  const th = MAP.theme;
  for (const c of [...terrG.children]) { terrG.remove(c); c.geometry && c.geometry.dispose(); if (c.userData.ownMat) c.material.dispose(); }
  losMeshes.length = 0; seed = 7; SCENERY.mown();
  if (groundMat.map) groundMat.map.dispose();
  groundMat.map = canvasTex(2048, (x, S) => paintGround(x, S, th)); groundMat.needsUpdate = true;
  const look = GROUND_LOOK[th.cover] || GROUND_LOOK.grass; groundU.hillTop.value.set(look.top); groundU.hillSlope.value.set(look.slope); groundU.hillK.value = look.hill; groundU.hillShade.value = look.shade || 1.5;
  const p = gGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = groundAt(p.getX(i), p.getZ(i)); p.setY(i, h); }
  p.needsUpdate = true; gGeo.computeVertexNormals(); gGeo.computeBoundingSphere(); gGeo.computeBoundingBox();
  stoneMat.color.set(th.stone); rockMat.color.set(th.stone); cragMat.color.set(th.stone);
  const L = th.light; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  SCENERY.land(landDome, th.cover); scene.background.set(L.fog[0]); scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2];
  wallMeshes(WALLS, 'ruin', 'w', th); wallMeshes(LOWWALLS, 'low wall', 'l', th); ledgeMeshes(th);
  for (const d of th.debris || []) for (let i = 0; i < d.n; i++) { const a = terrRnd() * 6.28, x = d.x + Math.cos(a) * (d.rx[0] + terrRnd() * (d.rx[1] - d.rx[0])), z = d.z + Math.sin(a) * (d.rz[0] + terrRnd() * (d.rz[1] - d.rz[0])), s = .12 + terrRnd() * .22;
    if (terrainBlock(x, z, .1)) continue; const r = part(new THREE.DodecahedronGeometry(s), stoneMat, x, heightAt(x, z) + s * .4, z); r.rotation.set(terrRnd() * 3, terrRnd() * 3, 0); tAdd(r); }
  treeMeshes(th);
  ROCKS.forEach(([x, z, r, tall], i) => { const k = part(new THREE.DodecahedronGeometry(r, 1), rockMat, x, heightAt(x, z) + r * .4 * (tall ? tall / .72 : 1), z); k.scale.set(1, tall || .72, 1); k.rotation.y = terrRnd() * 3; tAdd(undrawn(k)); addLos(k, 'rock', 'r' + i); });
  if (ROCKS.length) tAdd(SCENERY.rocks(losMeshes.filter(o => o.userData.label === 'rock').map(k => ({ x: k.position.x, y: k.position.y, z: k.position.z, r: k.geometry.parameters.radius, tall: k.scale.y, ry: k.rotation.y })), cragMat, th.cover === 'snow' ? 0xeef2f6 : th.moss, th.cover === 'snow' ? 7 : 1.6, 9));
  // water and marsh: a dark glossy skin over the pools, reeds round the edges
  const wet = AREAS.filter(a => a.kind === 'water' || a.kind === 'marsh');
  if (wet.length) tAdd(SCENERY.water(wet, a => a.kind === 'water' ? th.water || 0x2c5a6e : th.marsh || 0x1f2a22, heightAt, HALF));
  if (wet.length) scatter(wet.reduce((n, a) => n + Math.round(a.r * 13), 0), SCENERY.reedGeo(), SCENERY.grassMat(th.reeds || 0x6b8a3a), () => {
    const a = wet[Math.floor(terrRnd() * wet.length)], ang = terrRnd() * 6.28, d = a.r * (.55 + terrRnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return Math.abs(x) > 23.6 || Math.abs(z) > 23.6 || terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) - .03, z, .6 + terrRnd() * .55, .2]; });
  if (th.wisps) wet.filter((a, i) => i % 2 === 0).forEach(a => { const w = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), M(0xd6f2c8, { emissive: 0x9fe8a0, emissiveIntensity: 1.6 })); w.position.set(a.x + (terrRnd() - .5) * a.r, heightAt(a.x, a.z) + .5 + terrRnd() * .4, a.z + (terrRnd() - .5) * a.r); tAdd(w); });
  const rub = AREAS.filter(a => a.kind === 'rubble');
  if (rub.length) scatter(rub.length * 34, new THREE.DodecahedronGeometry(.2, 0), stoneMat, () => {
    const a = rub[Math.floor(terrRnd() * rub.length)], ang = terrRnd() * 6.28, d = a.r * Math.sqrt(terrRnd()) * .95, x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) + .05, z, .5 + terrRnd() * 1.1, 3, .6]; }, 1);
  const bare = th.bare || [];
  SCENERY.grows(scatter(th.grassN, SCENERY.tuftGeo(11, .34, .24, 5), SCENERY.grassMat(th.tuft || th.grass), () => {
    const x = (terrRnd() - .5) * (BOARD - 1), z = (terrRnd() - .5) * (BOARD - 1), a = areaAt(x, z);
    if (bare.some(b => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz) < 1) || terrainBlock(x, z, .2, 1) || (a && a.kind !== 'wood')) return null;
    return [x, heightAt(x, z) - .02, z, .6 + terrRnd() * .7, .2]; }));
  const woods = AREAS.filter(a => a.kind === 'wood');
  if (woods.length) SCENERY.grows(scatter(woods.reduce((s, a) => s + Math.round(a.r * 13.5), 0), SCENERY.bushGeo(), SCENERY.bushMat(th.bush), () => {
    const a = woods[Math.floor(terrRnd() * woods.length)], ang = terrRnd() * 6.28, d = a.r * (.6 + terrRnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .3, 1) || Math.abs(x) > 23 || Math.abs(z) > 23 ? null : [x, heightAt(x, z) + .15, z, .6 + terrRnd() * .8, 0, .7]; }, 1), .5);
  /* small dressing, no rules: tufts of grass on open ground, and stones, more of them on the slopes of the hills */
  const free = (x, z, r) => !terrainBlock(x, z, r, 1) && !levelAt(x, z);
  if (th.tuftN) SCENERY.grows(scatter(th.tuftN * 1.7 | 0, SCENERY.tuftGeo(8, .24, .17), SCENERY.grassMat(th.tuft || th.grass), () => {
    const x = (terrRnd() - .5) * (BOARD - 1), z = (terrRnd() - .5) * (BOARD - 1), a = areaAt(x, z);
    if (a || bare.some(b => b.rx < HALF && Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz) < 1) || !free(x, z, .2)) return null;
    return [x, groundAt(x, z) - .02, z, .6 + terrRnd() * .7, .2]; }));
  if ((th.flowers || []).length) SCENERY.grows(scatter((th.flowerN || 900) * .45 | 0, SCENERY.flowerGeo(), SCENERY.grassMat(0xffffff), () => {
    const x = (terrRnd() - .5) * (BOARD - 1), z = (terrRnd() - .5) * (BOARD - 1);
    return areaAt(x, z) || bare.some(b => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz) < 1) || !free(x, z, .2) ? null : [x, groundAt(x, z) - .01, z, .8 + terrRnd() * .6, .4]; }, 0, th.flowers));
  scatter(260, new THREE.DodecahedronGeometry(.1, 0), rockMat, () => {
    const x = (terrRnd() - .5) * (BOARD - 1), z = (terrRnd() - .5) * (BOARD - 1);
    return areaAt(x, z) || !free(x, z, .15) ? null : [x, groundAt(x, z) + .01, z, .4 + terrRnd() * .9, 3, .7]; });
  if (HILLS.length) scatter(HILLS.length * 45, new THREE.DodecahedronGeometry(.14, 0), rockMat, () => {
    const k = HILLS[Math.floor(terrRnd() * HILLS.length)], a = terrRnd() * 6.28, d = k.r * (.35 + terrRnd() * .75), x = k.x + Math.cos(a) * d, z = k.z + Math.sin(a) * d, h = groundAt(x, z);
    // they lie along the steps of the slope
    if (Math.abs(x) > 23.6 || Math.abs(z) > 23.6 || areaAt(x, z) || !free(x, z, .15) || h < HILL_FOOT * .8 || (h - HILL_FOOT) % HILL_STEP > .1) return null;
    return [x, h + .02, z, .5 + terrRnd() * 1.1, 3, .7]; }, 1);
  if (th.cover === 'snow' && !reduce) tAdd(SCENERY.snowfall(500, HALF));
  terrG.updateMatrixWorld(true);   // sight lines are traced against these meshes, also before the table is drawn again
}
/* choose the battlefield: fills the terrain arrays and rebuilds the table */
function setMap(key) {
  const mp = (window.MAPS || {})[key] || window.MAPS.classic;
  if (MAP === mp) return;
  MAP = mp;
  const fill = (arr, src) => { arr.length = 0; for (const s of src || []) arr.push(Array.isArray(s) ? s.slice() : Object.assign({}, s)); };
  fill(HILLS, mp.hills); fill(WALLS, mp.walls); fill(LOWWALLS, mp.lowWalls); fill(AREAS, mp.areas); fill(TREES, mp.trees); fill(ROCKS, mp.rocks); fill(LEDGES, mp.ledges); fill(DOORS, mp.doors);
  bucketAreas(); gridCache = gridBase = null;
  buildTerrain();
}
function terrainBlock(x, z, r, lowToo) {
  // a ruined wall is drawn a little thicker and slightly turned, so a base keeps 0.05″ clear of its drawn face
  for (const w of WALLS) if (x > w[0] - r - .05 && x < w[2] + r + .05 && z > w[1] - r - .05 && z < w[3] + r + .05) return 'wall';
  if (lowToo) for (const w of LOWWALLS) if (x > w[0] - r && x < w[2] + r && z > w[1] - r && z < w[3] + r) return 'low wall';
  if (lowToo && LEDGES.length && ledgeEdge(x, z, r)) return 'ledge';
  for (const [tx, tz] of TREES) if (Math.hypot(x - tx, z - tz) < .35 + r) return 'tree';
  for (const [rx, rz, rr] of ROCKS) if (Math.hypot(x - rx, z - rz) < rr + r * .9) return 'rock';
  return '';
}

