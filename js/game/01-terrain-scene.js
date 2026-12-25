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
const d6 = () => { const q = window.WT_TEST_DICE; return q && q.length ? q.shift() : 1 + Math.floor(roll01() * 6); };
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
/* the painted cloth of the battlefield: base colour, paths, paving, Difficult Terrain, grass and flowers */
function paintGround(x, S, th) {
  const px = v => (v + HALF) / BOARD * S, u = S / BOARD, R = Math.random;
  x.fillStyle = th.ground; x.fillRect(0, 0, S, S);
  const [bc, bv, ba] = th.blob;
  for (let i = 0; i < 60; i++) { const cx = R() * S, cy = R() * S, r = 40 + R() * 120;
    x.fillStyle = `rgba(${bc[0] + R() * bv[0] | 0},${bc[1] + R() * bv[1] | 0},${bc[2] + R() * bv[2] | 0},${ba})`; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  x.lineCap = 'round';
  for (const p of th.paths || []) { x.strokeStyle = p.col; x.lineWidth = p.w * u; x.beginPath(); const q = p.pts.map(([a, b]) => [px(a), px(b)]); x.moveTo(...q[0]); x.bezierCurveTo(...q[1], ...q[2], ...q[3]); x.stroke(); }
  for (const p of th.patches || []) { const g = x.createRadialGradient(px(p.x), px(p.z), 10, px(p.x), px(p.z), p.r * u); g.addColorStop(0, `rgba(${p.col},${p.a})`); g.addColorStop(1, `rgba(${p.col},0)`); x.fillStyle = g; x.fillRect(0, 0, S, S); }
  for (const p of th.paving || []) {   // flagstones, cracked and worn
    const st = .9 * u, w = p.len ? (p.dir === 'z' ? p.r : p.len / 2) : p.r, d = p.len ? (p.dir === 'z' ? p.len / 2 : p.r) : p.r;
    for (let a = -w; a < w; a += .9) for (let b = -d; b < d; b += .9) {
      const sx = p.x + a + ((Math.round(b / .9) % 2) ? .45 : 0), sz = p.z + b;
      if (!p.len && Math.hypot(sx - p.x, sz - p.z) > p.r) continue; if (R() < .12) continue;
      const v = 140 + R() * 40; x.fillStyle = `rgba(${v | 0},${v * .96 | 0},${v * .86 | 0},.75)`; x.fillRect(px(sx) + 1, px(sz) + 1, st - 2, st - 2);
    }
  }
  for (const a of AREAS) {   // Difficult Terrain shows on the cloth too
    const col = { wood: '52,44,26', marsh: '30,38,28', water: '44,74,86', rubble: '96,90,80' }[a.kind], k = a.kind === 'wood' ? 1.1 : 1.05;
    const g = x.createRadialGradient(px(a.x), px(a.z), 2, px(a.x), px(a.z), a.r * u * k); g.addColorStop(0, `rgba(${col},.85)`); g.addColorStop(.75, `rgba(${col},.7)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
  const [bk, blo, bhi, bA] = th.blade;
  for (let i = 0; i < (th.bladeN || 26000); i++) { const g = blo + R() * bhi; x.fillStyle = `rgba(${g * bk[0] | 0},${g * bk[1] | 0},${g * bk[2] | 0},${bA})`; const X = R() * S, Y = R() * S; if (areaAt(X / u - HALF, Y / u - HALF) && areaAt(X / u - HALF, Y / u - HALF).kind !== 'wood') continue; x.fillRect(X, Y, 1.2, 2 + R() * 3); }
  const fl = th.flowers || []; for (let i = 0; fl.length && i < (th.flowerN || 900); i++) { x.fillStyle = fl[i % fl.length]; x.fillRect(R() * S, R() * S, 2, 2); }
}
const stoneTex = canvasTex(256, (x, S) => {
  x.fillStyle = '#8e887b'; x.fillRect(0, 0, S, S);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 32 : 0, v = 120 + Math.random() * 40;
    x.fillStyle = `rgb(${v | 0},${v * .96 | 0},${v * .88 | 0})`; x.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28); }
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(40,36,30,${Math.random() * .25})`; x.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(70,95,50,.35)'; x.beginPath(); x.arc(Math.random() * S, Math.random() * 40, 4 + Math.random() * 8, 0, 7); x.fill(); }
});
const woodTex = canvasTex(512, (x, S) => {
  x.fillStyle = '#3b2616'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const y = Math.random() * S; x.strokeStyle = `rgba(${20 + Math.random() * 40 | 0},${12 + Math.random() * 20 | 0},6,.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 8; k++) x.lineTo(k * S / 8, y + Math.sin(k + y) * 4); x.stroke(); }
}, 3);

const gGeo = new THREE.PlaneGeometry(BOARD, BOARD, 120, 120); gGeo.rotateX(-Math.PI / 2);
gGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(gGeo.attributes.position.count * 3), 3));
const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
const ground = new THREE.Mesh(gGeo, groundMat); ground.receiveShadow = true; scene.add(ground);
scene.add(part(new THREE.BoxGeometry(BOARD + 1.6, 1, BOARD + 1.6), new THREE.MeshStandardMaterial({ map: woodTex, roughness: .6 }), 0, -.52, 0));
{ const t = part(new THREE.BoxGeometry(140, 2, 110), new THREE.MeshStandardMaterial({ map: woodTex, color: 0x9a8a7a, roughness: .7 }), 0, -2.05, 0); t.castShadow = false; scene.add(t); }
const hemi = new THREE.HemisphereLight(0xeae4d2, 0x3a2c20, .55); scene.add(hemi);

const losMeshes = [];
const addLos = (o, label, pid) => { o.userData.label = label; o.userData.pid = pid; losMeshes.push(o); };
const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: .9 });
const terrG = new THREE.Group(); scene.add(terrG);
const tAdd = o => { terrG.add(o); return o; };
function wallMeshes(list, kind, pre, th) {
  list.forEach(([x0, z0, x1, z1, h, look], i) => {
    const pid = pre + i, long = (x1 - x0) > (z1 - z0), len = long ? x1 - x0 : z1 - z0, thick = long ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / .45)), seg = len / n;
    for (let j = 0; j < n; j++) {
      const hh = kind === 'ruin' ? h * (.72 + .28 * Math.sin(j * .9 + i * 2)) * (.82 + .18 * terrRnd()) : h * (.85 + .3 * terrRnd());
      const cx = long ? x0 + seg * (j + .5) : (x0 + x1) / 2, cz = long ? (z0 + z1) / 2 : z0 + seg * (j + .5);
      // the blocks overlap a little: a hairline crack between two of them must not let a sight line through
      const m = part(new THREE.BoxGeometry(long ? seg * 1.06 : thick * 1.1, hh, long ? thick * 1.1 : seg * 1.06), look === 'hedge' ? M(th.bush, { flatShading: true, roughness: 1 }) : look === 'barricade' ? M(j % 2 ? 0x7a5a3a : 0x6a4c30, { flatShading: true, roughness: 1 }) : stoneMat, cx, heightAt(cx, cz) + hh / 2 - .05, cz);
      m.rotation.y = (terrRnd() - .5) * .06; tAdd(m); addLos(m, look || kind, pid);
      if (look === 'barricade') { const s = part(new THREE.CylinderGeometry(.035, .06, h * 1.5, 5), M(0x6b4a2e, { roughness: 1 }), cx, heightAt(cx, cz) + h * .55, cz); s.rotation.set(long ? (j % 2 ? .6 : -.6) : 0, 0, long ? 0 : (j % 2 ? .6 : -.6)); tAdd(s); }
      if (look === 'hedge') for (let k = 0; k < 5; k++) { const s = part(new THREE.IcosahedronGeometry(.17 + terrRnd() * .12, 0), M(k % 2 ? th.bush : th.moss, { flatShading: true, roughness: 1 }), cx + (terrRnd() - .5) * seg, heightAt(cx, cz) + h * (.25 + terrRnd() * .65), cz + (terrRnd() < .5 ? -1 : 1) * .14); s.rotation.set(terrRnd() * 3, terrRnd() * 3, 0); tAdd(s); }
      if (kind === 'ruin' && terrRnd() < .35) tAdd(part(new THREE.BoxGeometry(seg * .9, .06, thick * 1.2), M(th.moss, { roughness: 1 }), cx, heightAt(cx, cz) + hh - .02, cz));
    }
  });
}
/* a ledge: a block of rock or masonry with a flat top, its sides rough enough to climb */
const topMeshes = [];
function ledgeMeshes(th) {
  topMeshes.length = 0;
  for (const [x0, z0, x1, z1, h] of LEDGES) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = groundAt(cx, cz);
    tAdd(part(new THREE.BoxGeometry(w, h + .5, d), stoneMat, cx, y + h / 2 - .25, cz));
    const top = tAdd(part(new THREE.BoxGeometry(w + .06, .06, d + .06), M(th.ledgeTop || th.moss, { roughness: 1 }), cx, y + h - .02, cz)); top.castShadow = false; topMeshes.push(top);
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
function treeMeshes(th) {
  TREE_FADE.length = 0;
  TREES.forEach(([x, z, kind], i) => {
    const pid = 't' + i, y = heightAt(x, z), from = terrG.children.length;
    const done = () => {   // this tree gets its own materials, so it can fade without the others
      const parts = terrG.children.slice(from);
      for (const o of parts) { o.material = o.material.clone(); o.userData.ownMat = true; }
      TREE_FADE.push({ x, z, y, r: kind === 1 ? 1.8 : kind === 2 ? .6 : 1.6, top: kind === 2 ? 3 : kind === 1 ? 3.6 : 4.8, parts, faded: false });
    };
    if (kind === 2) {   // a dead tree: bare grey trunk and crooked branches
      const tm = M(0x4a443c, { roughness: 1, flatShading: true });
      const tr = part(new THREE.CylinderGeometry(.1, .28, 2.6, 7), tm, x, y + 1.3, z); tr.rotation.z = (terrRnd() - .5) * .2; tAdd(tr); addLos(tr, 'tree', pid);
      for (let k = 0; k < 4; k++) { const a = k * 1.7 + terrRnd(), L = .9 + terrRnd() * .7, b = part(new THREE.CylinderGeometry(.04, .09, L, 5), tm, x + Math.cos(a) * L * .35, y + 1.5 + k * .3, z + Math.sin(a) * L * .35);
        b.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); tAdd(b); addLos(b, 'tree', pid); }
      done(); return;
    }
    const tr = part(new THREE.CylinderGeometry(.16, .3, 2.1, 8), M(th.trunk, { roughness: 1 }), x, y + 1.05, z); tAdd(tr); addLos(tr, 'tree', pid);
    if (kind === 0 || kind === 3) [[1.5, 1.5, 1.6], [1.15, 1.35, 2.4], [.78, 1.15, 3.1], [.42, .8, 3.7]].forEach(([r, h, yy], k) => {
      const c = part(new THREE.ConeGeometry(r, h * 1.3, 9), M(th.leaves[0][(i + k) % 3], { flatShading: true, roughness: .9 }), x, y + yy + .3, z); c.rotation.y = terrRnd() * 3; tAdd(c); addLos(c, 'tree', pid);
      if (kind === 3) { const s = part(new THREE.ConeGeometry(r * .78, h * .55, 9), M(0xeef2f6, { flatShading: true, roughness: .8 }), x, y + yy + .3 + h * .42, z); s.rotation.y = c.rotation.y; tAdd(s); }
    });
    else for (let k = 0; k < 5; k++) { const r = .7 + terrRnd() * .5, a = k * 1.3; const b = part(new THREE.IcosahedronGeometry(r, 1), M(th.leaves[1][k % 3], { flatShading: true, roughness: .9 }), x + Math.cos(a) * .6, y + 2.3 + terrRnd() * .9, z + Math.sin(a) * .6); tAdd(b); addLos(b, 'tree', pid); }
    done();
  });
}
/* a tree that stands between the camera and a model is seen through, so the model behind it stays visible (only how it looks; sight and cover are unchanged) */
const TREE_SEE_THROUGH = .18, TREE_SEE_THROUGH_NEAR = .06;   // a tree in the way; one right by the camera nearly disappears, so it does not cover the whole view
function seeThroughTrees() {
  if (!TREE_FADE.length) return;
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
  const pts = G ? G.models.filter(m => m.alive && !hiddenM(m)).map(m => ({ x: m.x, z: m.z, y: heightAt(m.x, m.z) + m.height * .5 })) : [];
  for (const t of TREE_FADE) {
    let hide = false;
    for (const p of pts) {
      const dx = p.x - cx, dz = p.z - cz, hl = dx * dx + dz * dz;
      if (hl < 1) continue;   // right at the camera (eye view): nothing in between
      const s = ((t.x - cx) * dx + (t.z - cz) * dz) / hl;   // where the line of sight passes the tree
      if (s < 0 || s > .96) continue;                        // the tree must stand in front of the model
      const ox = cx + dx * s - t.x, oz = cz + dz * s - t.z, h = cy + (p.y - cy) * s;
      if (ox * ox + oz * oz < t.r * t.r && h > t.y - .2 && h < t.y + t.top) { hide = true; break; }
    }
    const op = hide ? (Math.hypot(t.x - cx, t.z - cz) < 8 ? TREE_SEE_THROUGH_NEAR : TREE_SEE_THROUGH) : 1;
    if (hide === t.faded && op === t.op) continue;
    const changed = hide !== t.faded;
    t.faded = hide; t.op = op;
    for (const o of t.parts) { const mt = o.material; mt.transparent = hide; mt.opacity = op; mt.depthWrite = !hide; if (changed) mt.needsUpdate = true; }
  }
}
function scatter(N, geo, mat, at, shadow) {   // many small things in one draw call; at() gives [x, y, z, scale] or null
  const im = new THREE.InstancedMesh(geo, mat, N), dd = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < N * 5 && n < N; i++) { const p = at(); if (!p) continue;
    dd.position.set(p[0], p[1], p[2]); dd.rotation.set((terrRnd() - .5) * (p[4] || 0), terrRnd() * 3, (terrRnd() - .5) * (p[4] || 0)); dd.scale.set(p[3], p[3] * (p[5] || 1), p[3]); dd.updateMatrix(); im.setMatrixAt(n++, dd.matrix); }
  im.count = n; im.castShadow = !!shadow; im.receiveShadow = true; return tAdd(im);
}
/* build the chosen map: ground, walls, trees, rocks, water and dressing, and the light that suits it */
function buildTerrain() {
  const th = MAP.theme;
  for (const c of [...terrG.children]) { terrG.remove(c); c.geometry && c.geometry.dispose(); if (c.userData.ownMat) c.material.dispose(); }
  losMeshes.length = 0; seed = 7;
  if (groundMat.map) groundMat.map.dispose();
  groundMat.map = canvasTex(1024, (x, S) => paintGround(x, S, th)); groundMat.needsUpdate = true;
  const p = gGeo.attributes.position, col = gGeo.attributes.color;
  for (let i = 0; i < p.count; i++) { const h = groundAt(p.getX(i), p.getZ(i)); p.setY(i, h); const k = .92 + h * .06; col.setXYZ(i, k, k, k * .97); }
  p.needsUpdate = col.needsUpdate = true; gGeo.computeVertexNormals(); gGeo.computeBoundingSphere(); gGeo.computeBoundingBox();
  stoneMat.color.set(th.stone);
  const L = th.light; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
  scene.background.set(L.fog[0]); scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2];
  wallMeshes(WALLS, 'ruin', 'w', th); wallMeshes(LOWWALLS, 'low wall', 'l', th); ledgeMeshes(th);
  for (const d of th.debris || []) for (let i = 0; i < d.n; i++) { const a = terrRnd() * 6.28, x = d.x + Math.cos(a) * (d.rx[0] + terrRnd() * (d.rx[1] - d.rx[0])), z = d.z + Math.sin(a) * (d.rz[0] + terrRnd() * (d.rz[1] - d.rz[0])), s = .12 + terrRnd() * .22;
    if (terrainBlock(x, z, .1)) continue; const r = part(new THREE.DodecahedronGeometry(s), stoneMat, x, heightAt(x, z) + s * .4, z); r.rotation.set(terrRnd() * 3, terrRnd() * 3, 0); tAdd(r); }
  treeMeshes(th);
  ROCKS.forEach(([x, z, r, tall], i) => { const k = part(new THREE.DodecahedronGeometry(r, 1), stoneMat, x, heightAt(x, z) + r * .4 * (tall ? tall / .72 : 1), z); k.scale.set(1, tall || .72, 1); k.rotation.y = terrRnd() * 3; tAdd(k); addLos(k, 'rock', 'r' + i);
    if (th.snowCaps && r > 1.2) { const s = part(new THREE.DodecahedronGeometry(r * .72, 1), M(0xeef2f6, { roughness: .8 }), x, k.position.y + r * (tall || .72) * .78, z); s.scale.set(1, .4, 1); s.rotation.y = k.rotation.y; tAdd(s); } });
  // water and marsh: a dark glossy skin over the pools, reeds round the edges
  for (const a of AREAS) {
    if (a.kind !== 'water' && a.kind !== 'marsh') continue;
    const m = new THREE.Mesh(new THREE.CircleGeometry(a.r * .92, 28), M(a.kind === 'water' ? th.water || 0x2c5a6e : th.marsh || 0x1f2a22, { roughness: .12, metalness: .1, transparent: true, opacity: a.kind === 'water' ? .55 : .7, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(a.x, heightAt(a.x, a.z) + .03, a.z); m.receiveShadow = true; m.renderOrder = 1; tAdd(m);
  }
  const wet = AREAS.filter(a => a.kind === 'water' || a.kind === 'marsh');
  if (wet.length) scatter(wet.length * 40, new THREE.ConeGeometry(.035, .7, 3), M(th.reeds || 0x6b8a3a, { flatShading: true }), () => {
    const a = wet[Math.floor(terrRnd() * wet.length)], ang = terrRnd() * 6.28, d = a.r * (.55 + terrRnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return Math.abs(x) > 23.6 || Math.abs(z) > 23.6 || terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) + .3, z, .7 + terrRnd() * .7, .4]; });
  if (th.wisps) wet.filter((a, i) => i % 2 === 0).forEach(a => { const w = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), M(0xd6f2c8, { emissive: 0x9fe8a0, emissiveIntensity: 1.6 })); w.position.set(a.x + (terrRnd() - .5) * a.r, heightAt(a.x, a.z) + .5 + terrRnd() * .4, a.z + (terrRnd() - .5) * a.r); tAdd(w); });
  const rub = AREAS.filter(a => a.kind === 'rubble');
  if (rub.length) scatter(rub.length * 34, new THREE.DodecahedronGeometry(.2, 0), stoneMat, () => {
    const a = rub[Math.floor(terrRnd() * rub.length)], ang = terrRnd() * 6.28, d = a.r * Math.sqrt(terrRnd()) * .95, x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .1, 1) ? null : [x, heightAt(x, z) + .05, z, .5 + terrRnd() * 1.1, 3, .6]; }, 1);
  const bare = th.bare || [];
  scatter(th.grassN, new THREE.ConeGeometry(.05, .26, 3), M(th.grass, { flatShading: true }), () => {
    const x = (terrRnd() - .5) * (BOARD - 1), z = (terrRnd() - .5) * (BOARD - 1), a = areaAt(x, z);
    if (bare.some(b => Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz) < 1) || terrainBlock(x, z, .2, 1) || (a && a.kind !== 'wood')) return null;
    return [x, heightAt(x, z) + .1, z, .6 + terrRnd() * .9, .5]; });
  const woods = AREAS.filter(a => a.kind === 'wood');
  if (woods.length) scatter(woods.reduce((s, a) => s + Math.round(a.r * 13.5), 0), new THREE.IcosahedronGeometry(.32, 0), M(th.bush, { flatShading: true }), () => {
    const a = woods[Math.floor(terrRnd() * woods.length)], ang = terrRnd() * 6.28, d = a.r * (.6 + terrRnd() * .5), x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
    return terrainBlock(x, z, .3, 1) || Math.abs(x) > 23 || Math.abs(z) > 23 ? null : [x, heightAt(x, z) + .15, z, .6 + terrRnd() * .8, 0, .7]; }, 1);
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

